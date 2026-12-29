import './env.js'
import { after, before, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { AppModule } from '../src/app.module.js'
import { configureApp } from '../src/app.js'
import { resetTestDatabase } from './helpers.js'

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)])
const PDF = Buffer.from('%PDF-1.7\n%test\n')
const proofsDir = join(process.env.UPLOADS_DIR!, 'asoebi')

describe('Aso Ebi orders', () => {
  let app: INestApplication
  let http: ReturnType<typeof request>
  let cookie: string

  before(resetTestDatabase)

  const start = async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = configureApp(mod.createNestApplication({ logger: false }))
    await app.init()
    http = request(app.getHttpServer())
    const res = await http.post('/api/admin/login').send({ username: 'admin', password: 'secret' }).expect(204)
    cookie = ([] as string[]).concat(res.headers['set-cookie']!)[0].split(';')[0]
  }
  beforeEach(async () => {
    await start()
    await app.get(DataSource).query('TRUNCATE asoebi_orders')
  })
  after(() => app?.close())

  type Fields = Record<string, string>
  const order = (fields: Fields = {}, file: { data: Buffer; name: string } | null = { data: PNG, name: 'proof.png' }) => {
    const req = http.post('/api/asoebi/orders')
    const all: Fields = {
      name: 'Ada Lovelace',
      phone: '+234 802 123 4567',
      email: 'ada@example.com',
      address: '1 Marina, Lagos',
      items: JSON.stringify([{ id: 'w', qty: 2 }, { id: 'g', qty: 1 }]),
      ...fields,
    }
    for (const [k, v] of Object.entries(all)) req.field(k, v)
    if (file) req.attach('proof', file.data, file.name)
    return req
  }

  it('saves an order priced by the server, with its proof file', async () => {
    // A made-up price from the browser is ignored.
    const res = await order({ items: JSON.stringify([{ id: 'w', qty: 2, price: 1 }, { id: 'g', qty: 1 }]) }).expect(201)
    assert.equal(res.body.total, 2 * 150_000 + 35_000)
    assert.deepEqual(res.body.items, [
      { id: 'w', qty: 2, title: 'For Women', price: 150_000 },
      { id: 'g', qty: 1, title: 'Jacob Gele', price: 35_000 },
    ])

    const [saved] = (await http.get('/api/admin/asoebi/orders').set('Cookie', cookie).expect(200)).body
    assert.equal(saved.id, res.body.id)
    assert.equal(saved.phone, '+2348021234567')
    assert.equal(saved.deliveryAddress, '1 Marina, Lagos')
    assert.equal(saved.status, 'new')
    assert.equal(saved.proofType, 'image/png')
    assert.ok((await readdir(proofsDir)).includes(`${res.body.id}.png`))

    const proof = await http.get(`/api/admin/asoebi/orders/${saved.id}/proof`).set('Cookie', cookie).buffer(true).expect(200)
    assert.equal(proof.headers['content-type'], 'image/png')
    assert.deepEqual(Buffer.from(proof.body), PNG)
  })

  it('accepts phone numbers with or without the +', async () => {
    for (const phone of ['08021234567', '2348021234567', '00234 802 123 4567'])
      await order({ phone }, { data: PDF, name: 'r.pdf' }).expect(201)
    const saved = (await http.get('/api/admin/asoebi/orders').set('Cookie', cookie)).body
    assert.deepEqual(saved.map((o: { phone: string }) => o.phone), Array(3).fill('+2348021234567'))
  })

  it('accepts PDFs, and orders without email or address', async () => {
    const res = await order({ email: '', address: '  ' }, { data: PDF, name: 'receipt.pdf' }).expect(201)
    const [saved] = (await http.get('/api/admin/asoebi/orders').set('Cookie', cookie)).body
    assert.equal(saved.id, res.body.id)
    assert.equal(saved.email, null)
    assert.equal(saved.deliveryAddress, null)
    assert.equal(saved.proofType, 'application/pdf')
  })

  it('validates orders and saves nothing when they are wrong', async () => {
    const cases: [Fields, { data: Buffer; name: string } | null, string][] = [
      [{ name: ' ' }, undefined as never, 'Please enter your name.'],
      [{ phone: '123' }, undefined as never, 'Please enter a valid WhatsApp number, with the country code.'],
      [{ email: 'nope' }, undefined as never, 'Please enter a valid email address.'],
      [{ items: '[]' }, undefined as never, 'Please select at least one item.'],
      [{ items: 'not json' }, undefined as never, 'Please select at least one item.'],
      [{ items: JSON.stringify([{ id: 'x', qty: 1 }]) }, undefined as never, 'One of the items isn’t on the list. Please refresh the page and try again.'],
      [{ items: JSON.stringify([{ id: 'w', qty: 6 }]) }, undefined as never, 'You can order up to 5 of each item.'],
      [{ items: JSON.stringify([{ id: 'w', qty: 0 }]) }, undefined as never, 'Please choose how many of each item you want.'],
      [{ items: JSON.stringify([{ id: 'w', qty: 1 }, { id: 'w', qty: 1 }]) }, undefined as never, 'Please list each item once.'],
      [{}, null, 'Please upload your proof of payment.'],
      [{}, { data: Buffer.from('<html>'), name: 'proof.png' }, 'Proof of payment must be a JPG, PNG or PDF file.'],
    ]
    // Orders are limited to 10 a minute per visitor; a fresh app starts the count again.
    const restart = async () => {
      await app.close()
      await start()
    }
    for (const [n, [fields, file, message]] of cases.entries()) {
      if (n && n % 8 === 0) await restart()
      const res = await (file === undefined ? order(fields) : order(fields, file)).expect(400)
      assert.equal(res.body.message, message, JSON.stringify(fields))
    }
    await restart()
    // Over 1 MB
    await order({}, { data: Buffer.concat([PNG, Buffer.alloc(1024 * 1024)]), name: 'big.png' }).expect(413)
    assert.deepEqual((await http.get('/api/admin/asoebi/orders').set('Cookie', cookie)).body, [])
  })

  /** Enters a form's password and returns the cookie it earns. */
  const enter = async (form: string, password: string) => {
    const res = await http.post('/api/asoebi/access').send({ form, password }).expect(204)
    return ([] as string[]).concat(res.headers['set-cookie']!)[0].split(';')[0]
  }

  it('opens each protected form with its own password only', async () => {
    const access = async (c = '') => (await http.get('/api/asoebi/access').set('Cookie', c).expect(200)).body
    assert.deepEqual(await access(), { men: false, women: false })
    for (const body of [
      { form: 'men', password: 'brides' },
      { form: 'women', password: 'grooms' },
      { form: 'men', password: '' },
      { form: 'men', password: ['grooms'] },
      { form: 'men' },
    ])
      assert.equal((await http.post('/api/asoebi/access').send(body).expect(401)).body.message, 'Incorrect password.')
    await http.post('/api/asoebi/access').send({ password: 'grooms' }).expect(400)

    const men = await enter('men', 'grooms')
    const women = await enter('women', 'brides')
    assert.deepEqual(await access(men), { men: true, women: false })
    assert.deepEqual(await access(women), { men: false, women: true })
    assert.deepEqual(await access(`${men}; ${women}`), { men: true, women: true })

    // A made-up or altered cookie, or one form's token used for the other, doesn't work.
    const token = men.split('=')[1]
    const [expires, signature] = token.split('.')
    for (const c of [
      `asoebi_access_men=${Number(expires) + 1000}.${signature}`,
      `asoebi_access_men=${expires}`,
      `asoebi_access_women=${token}`,
    ])
      assert.deepEqual(await access(c), { men: false, women: false })
  })

  it('shows the groomsmen and bridesmaid forms only with their own password', async () => {
    const cookies = { men: await enter('men', 'grooms'), women: await enter('women', 'brides') }
    for (const [form, other] of [['men', 'women'], ['women', 'men']] as const) {
      const res = await http.get(`/api/asoebi/forms/${form}`).expect(401)
      assert.deepEqual(Object.keys(res.body).sort(), ['error', 'message', 'statusCode'])
      await http.get(`/api/asoebi/forms/${form}`).set('Cookie', cookies[other]).expect(401)
    }
    const get = async (form: 'men' | 'women') =>
      (await http.get(`/api/asoebi/forms/${form}`).set('Cookie', cookies[form]).expect(200)).body
    const men = await get('men')
    assert.deepEqual(men.items, [{ id: 'gm', title: 'Aso ebi + Fila', price: 150_000, desc: 'For groomsmen' }])
    assert.equal(men.account.number, '0041444577')
    assert.deepEqual((await get('women')).items.map((i: { id: string }) => i.id), ['bm'])
    await http.get('/api/asoebi/forms/other').set('Cookie', cookies.men).expect(400)
  })

  it('takes groomsmen and bridesmaid orders only with their own password, and lists them apart', async () => {
    const men = { form: 'men', items: JSON.stringify([{ id: 'gm', qty: 2 }]) }
    const women = { form: 'women', items: JSON.stringify([{ id: 'bm', qty: 1 }]) }
    const menCookie = await enter('men', 'grooms')
    const womenCookie = await enter('women', 'brides')
    await order(men).expect(401)
    await order(men).set('Cookie', womenCookie).expect(401)
    await order(women).set('Cookie', menCookie).expect(401)

    assert.equal((await order(men).set('Cookie', menCookie).expect(201)).body.total, 300_000)
    assert.equal((await order(women).set('Cookie', womenCookie).expect(201)).body.total, 100_000)
    await order().expect(201)

    // Each form sells only its own items.
    await order({ ...men, items: women.items }).set('Cookie', menCookie).expect(400)
    await order({ items: men.items }).expect(400)
    await order({ form: 'other' }).expect(400)

    const list = async (query = '') =>
      (await http.get(`/api/admin/asoebi/orders${query}`).set('Cookie', cookie).expect(200)).body.map((o: { form: string }) => o.form)
    assert.deepEqual(await list('?form=men'), ['men'])
    assert.deepEqual(await list('?form=women'), ['women'])
    assert.deepEqual(await list('?form=guest'), ['guest'])
    assert.equal((await list()).length, 3)
    await http.get('/api/admin/asoebi/orders?form=other').set('Cookie', cookie).expect(400)
  })

  it('refuses orders after the deadline', async () => {
    await app.close()
    process.env.ASOEBI_DEADLINE = '2020-01-01T00:00:00Z'
    try {
      await start()
      const res = await order().expect(403)
      assert.equal(res.body.message, 'Sorry, Aso Ebi orders are now closed.')
    } finally {
      delete process.env.ASOEBI_DEADLINE
    }
  })

  it('lets admins update and delete orders, and keeps all of it behind the login', async () => {
    const { id } = (await order().expect(201)).body
    await http.get('/api/admin/asoebi/orders').expect(401)
    await http.get(`/api/admin/asoebi/orders/${id}/proof`).expect(401)
    await http.patch(`/api/admin/asoebi/orders/${id}`).send({ status: 'confirmed' }).expect(401)

    const res = await http.patch(`/api/admin/asoebi/orders/${id}`).set('Cookie', cookie).send({ status: 'confirmed' }).expect(200)
    assert.equal(res.body.status, 'confirmed')
    await http.patch(`/api/admin/asoebi/orders/${id}`).set('Cookie', cookie).send({ status: 'lost' }).expect(400)

    await http.delete(`/api/admin/asoebi/orders/${id}`).set('Cookie', cookie).expect(204)
    assert.ok(!(await readdir(proofsDir)).includes(`${id}.png`))
    await http.delete(`/api/admin/asoebi/orders/${id}`).set('Cookie', cookie).expect(404)
    await http.get('/api/admin/asoebi/orders/not-a-uuid/proof').set('Cookie', cookie).expect(400)
  })
})
