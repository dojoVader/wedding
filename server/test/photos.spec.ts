import './env.js'
import { after, before, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { AppModule } from '../src/app.module.js'
import { configureApp } from '../src/app.js'
import { resetTestDatabase } from './helpers.js'

const jpeg = (text: string) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(text)])
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)])
const photosDir = join(process.env.UPLOADS_DIR!, 'photos')

describe('Guest photos', () => {
  let app: INestApplication
  let http: ReturnType<typeof request>
  let cookie: string

  const start = async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = configureApp(mod.createNestApplication({ logger: false }))
    await app.init()
    http = request(app.getHttpServer())
  }
  before(async () => {
    await resetTestDatabase()
    await start()
    const res = await http.post('/api/admin/login').send({ username: 'admin', password: 'secret' }).expect(204)
    cookie = ([] as string[]).concat(res.headers['set-cookie']!)[0].split(';')[0]
  })
  beforeEach(async () => {
    await app.get(DataSource).query('TRUNCATE guest_photos')
    for (const f of await readdir(photosDir)) await rm(join(photosDir, f))
  })
  after(() => app?.close())

  const send = (photo?: Buffer, thumb?: Buffer) => {
    const req = http.post('/api/photos')
    if (photo) req.attach('photo', photo, 'photo.jpg')
    if (thumb) req.attach('thumb', thumb, 'thumb.jpg')
    return req
  }
  const admin = (path = '') => http.get(`/api/admin/photos${path}`).set('Cookie', cookie)

  it('saves guests’ photos and shows them to admins, newest first', async () => {
    await send(jpeg('first'), jpeg('first small')).expect(204)
    await send(jpeg('second'), jpeg('second small')).expect(204)

    const { body } = await admin().expect(200)
    assert.equal(body.length, 2)
    assert.deepEqual(Object.keys(body[0]).sort(), ['createdAt', 'id'])

    const full = await admin(`/${body[0].id}/full`).buffer(true).expect(200)
    assert.equal(full.headers['content-type'], 'image/jpeg')
    assert.deepEqual(Buffer.from(full.body), jpeg('second'))
    const thumb = await admin(`/${body[1].id}/thumb`).buffer(true).expect(200)
    assert.deepEqual(Buffer.from(thumb.body), jpeg('first small'))
  })

  it('lets only admins see or delete photos', async () => {
    await send(jpeg('a'), jpeg('b')).expect(204)
    const [{ id }] = (await admin()).body
    for (const path of ['', `/${id}/full`, `/${id}/thumb`]) await http.get(`/api/admin/photos${path}`).expect(401)
    await http.delete(`/api/admin/photos/${id}`).expect(401)
    assert.equal((await admin()).body.length, 1)
  })

  it('refuses files that aren’t photos, and saves nothing', async () => {
    await send().expect(400)
    await send(jpeg('a')).expect(400)
    await send(PNG, jpeg('b')).expect(400)
    await send(jpeg('a'), Buffer.from('<html>')).expect(400)
    await send(jpeg('a'), jpeg('x'.repeat(600 * 1024))).expect(400)
    await send(jpeg('x'.repeat(9 * 1024 * 1024)), jpeg('b')).expect(413)
    assert.deepEqual((await admin()).body, [])
    assert.deepEqual(await readdir(photosDir), [])
  })

  it('deletes a photo with its files', async () => {
    await send(jpeg('a'), jpeg('b')).expect(204)
    const [{ id }] = (await admin()).body
    assert.equal((await readdir(photosDir)).length, 2)
    await http.delete(`/api/admin/photos/${id}`).set('Cookie', cookie).expect(204)
    assert.deepEqual(await readdir(photosDir), [])
    await admin(`/${id}/full`).expect(404)
    await http.delete(`/api/admin/photos/${id}`).set('Cookie', cookie).expect(404)
  })

  it('stops taking photos when the album is full', async () => {
    await app.close()
    process.env.MAX_GUEST_PHOTOS = '1'
    try {
      await start()
      await send(jpeg('a'), jpeg('b')).expect(204)
      const res = await send(jpeg('c'), jpeg('d')).expect(403)
      assert.equal(res.body.message, 'Thank you, but the album is full.')
    } finally {
      delete process.env.MAX_GUEST_PHOTOS
    }
  })

  it('has a table that matches the entity', async () => {
    const { upQueries } = await app.get(DataSource).driver.createSchemaBuilder().log()
    assert.deepEqual(upQueries.map((q) => q.query).filter((q) => q.includes('guest_photos')), [])
  })
})
