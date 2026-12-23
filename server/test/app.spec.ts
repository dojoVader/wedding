// Must be the first import: ConfigModule reads the environment as soon as
// AppModule is imported.
import './env.js'
import 'reflect-metadata'
import { describe, it, before, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { AppModule } from '../src/app.module.js'
import { configureApp } from '../src/app.js'
import { AuthService, SESSION_COOKIE } from '../src/admin/auth.service.js'
import { resetTestDatabase } from './helpers.js'

describe('API', () => {
  let app: INestApplication
  let http: ReturnType<typeof request>

  before(resetTestDatabase)

  beforeEach(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = configureApp(mod.createNestApplication({ logger: false }))
    await app.init()
    http = request(app.getHttpServer())
  })
  afterEach(() => app.close())

  const login = (body: object) => http.post('/api/admin/login').send(body)
  const good = { username: 'admin', password: 'secret' }
  const sessionCookie = (res: request.Response) =>
    ([] as string[]).concat(res.headers['set-cookie'] ?? []).find((c) => c.startsWith(SESSION_COOKIE + '='))!

  it('says hello', async () => {
    await http.get('/api/hello').expect(200, { message: 'hello' })
  })

  it('rejects wrong or missing credentials', async () => {
    await http.get('/api/admin/me').expect(401)
    await http.get('/api/admin/me').set('Cookie', `${SESSION_COOKIE}=made-up`).expect(401)
    const res = await login({ username: 'admin', password: 'no' }).expect(401)
    assert.equal(res.body.message, 'Incorrect username or password.')
    await login({ username: 'no', password: 'secret' }).expect(401)
    await login({}).expect(401)
  })

  it('signs in and out', async () => {
    const res = await login(good).expect(204)
    const cookie = sessionCookie(res)
    assert.match(cookie, /HttpOnly/)
    assert.match(cookie, /SameSite=Strict/)
    assert.match(cookie, /Path=\/api/)

    const pair = cookie.split(';')[0]
    await http.get('/api/admin/me').set('Cookie', pair).expect(204)
    await http.post('/api/admin/logout').set('Cookie', pair).expect(204)
    await http.get('/api/admin/me').set('Cookie', pair).expect(401)
  })

  it('keeps sessions across restarts', async () => {
    const pair = sessionCookie(await login(good).expect(204)).split(';')[0]
    await app.close()
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = configureApp(mod.createNestApplication({ logger: false }))
    await app.init()
    await request(app.getHttpServer()).get('/api/admin/me').set('Cookie', pair).expect(204)
  })

  it('stores only a hash of the session token', async () => {
    const token = sessionCookie(await login(good).expect(204)).split(';')[0].split('=')[1]
    const rows = await app.get(DataSource).query('SELECT token_hash FROM admin_sessions')
    assert.ok(rows.length > 0)
    assert.ok(rows.every((r: { token_hash: string }) => r.token_hash !== token && r.token_hash.length === 64))
  })

  it('expires sessions', async () => {
    const pair = sessionCookie(await login(good).expect(204)).split(';')[0]
    await app.get(AuthService).expire(pair.split('=')[1])
    await http.get('/api/admin/me').set('Cookie', pair).expect(401)
  })

  it('limits login attempts', async () => {
    for (let i = 0; i < 5; i++) await login({ username: 'admin', password: 'no' }).expect(401)
    const res = await login(good).expect(429)
    assert.match(res.body.message, /Too many attempts/)
  })

  it("doesn't let a faked X-Forwarded-For dodge the login limit", async () => {
    const fake = (i: number) =>
      login({ username: 'admin', password: 'no' }).set('X-Forwarded-For', `9.9.9.${i}, 10.0.0.1`)
    for (let i = 0; i < 5; i++) await fake(i).expect(401)
    await fake(99).expect(429)
  })
})
