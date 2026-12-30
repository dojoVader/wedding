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
import { SmsService } from '../src/sms/sms.service.js'
import { resetTestDatabase } from './helpers.js'

describe('SMS', () => {
  let app: INestApplication
  let http: ReturnType<typeof request>
  let cookie: string
  // Stands in for SuperTextNG: nothing here ever reaches the real one.
  let calls: URL[]
  let answer: (url: URL) => string | Promise<string>
  const realFetch = globalThis.fetch

  const settings = { username: 'couple', password: 'p&ss 1', sender: 'AAWedding', notifyNumbers: ['0802 123 4567'], textGuests: false }

  before(resetTestDatabase)

  beforeEach(async () => {
    calls = []
    answer = (url) => (url.pathname === '/getbalance.php' ? 'BALANCE:702' : 'SENT:1')
    globalThis.fetch = (async (input: string) => {
      const url = new URL(input)
      calls.push(url)
      return new Response(await answer(url))
    }) as typeof fetch
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = configureApp(mod.createNestApplication({ logger: false }))
    await app.init()
    http = request(app.getHttpServer())
    await app.get(DataSource).query('TRUNCATE rsvps, tickets, families, sms_settings, sms_messages RESTART IDENTITY CASCADE')
    const res = await http.post('/api/admin/login').send({ username: 'admin', password: 'secret' }).expect(204)
    cookie = ([] as string[]).concat(res.headers['set-cookie']!)[0].split(';')[0]
  })
  afterEach(async () => {
    await app.close()
    globalThis.fetch = realFetch
  })

  const get = (path: string) => http.get(`/api/admin/sms/${path}`).set('Cookie', cookie)
  const save = (body: object) => http.put('/api/admin/sms/settings').set('Cookie', cookie).send(body)
  const test = () => http.post('/api/admin/sms/test').set('Cookie', cookie)
  const log = async () => (await get('messages').expect(200)).body.items
  const settled = () => app.get(SmsService).onModuleDestroy() // waits for texts being sent
  const rsvp = async (extra: object = {}) => {
    const family = (
      await http.post('/api/admin/families').set('Cookie', cookie).send({ name: 'Adéṣànyà', ticketCount: 2 }).expect(201)
    ).body
    const res = await http
      .post('/api/rsvp')
      .send({ name: 'Ọlá Ade', phone: '+2348099999999', familyId: family.id, attending: true, ...extra })
    await settled()
    return res
  }

  it('keeps everything behind the admin login', async () => {
    for (const path of ['settings', 'balance', 'messages']) await http.get(`/api/admin/sms/${path}`).expect(401)
    await http.put('/api/admin/sms/settings').send(settings).expect(401)
    await http.post('/api/admin/sms/test').expect(401)
    assert.equal(calls.length, 0)
  })

  it('saves the settings without ever returning the password', async () => {
    assert.deepEqual((await get('settings').expect(200)).body, {
      username: '', hasPassword: false, sender: 'AAWedding', notifyNumbers: [], textGuests: false,
    })
    assert.match((await save({ ...settings, password: '' }).expect(400)).body.message, /password/)

    const res = await save({ ...settings, notifyNumbers: ['0802 123 4567', '+234 802 123 4567', '+44 7543 147582'] }).expect(200)
    assert.deepEqual(res.body.notifyNumbers, ['2348021234567', '447543147582'])
    assert.equal(res.body.hasPassword, true)
    assert.ok(!res.text.includes(settings.password))

    // Blank keeps the saved password.
    await save({ ...settings, username: 'other', password: '' }).expect(200)
    await get('balance').expect(200)
    assert.equal(calls.at(-1)!.searchParams.get('username'), 'other')
    assert.equal(calls.at(-1)!.searchParams.get('password'), settings.password)
  })

  it('validates the settings', async () => {
    await save({ ...settings, username: ' ' }).expect(400)
    await save({ ...settings, sender: 'TwelveLetter' }).expect(400)
    await save({ ...settings, notifyNumbers: ['12345'] }).expect(400)
    await save({ ...settings, notifyNumbers: Array.from({ length: 6 }, (_, i) => `0802123456${i}`) }).expect(400)
  })

  it('shows the balance, or why it can’t', async () => {
    assert.match((await get('balance').expect(409)).body.message, /save your SuperTextNG/)
    await save(settings).expect(200)
    assert.deepEqual((await get('balance').expect(200)).body, { balance: 702 })
    assert.equal(calls[0].origin, 'https://www.supertextng.com')
    answer = () => '200'
    assert.match((await get('balance').expect(409)).body.message, /Wrong SuperTextNG username or password/)
    answer = () => { throw new Error('offline') }
    assert.match((await get('balance').expect(409)).body.message, /Could not reach/)
  })

  it('texts the saved numbers about each RSVP', async () => {
    await save({ ...settings, notifyNumbers: ['08021234567', '08031234567'] }).expect(200)
    const { code } = (await rsvp()).body
    assert.deepEqual(calls.map((u) => u.searchParams.get('destination')).sort(), ['2348021234567', '2348031234567'])
    const p = calls[0].searchParams
    assert.equal(p.get('message'), `New RSVP: Ola Ade (+2348099999999), Adesanya family, accepts. Code: ${code}`)
    assert.deepEqual([p.get('sender'), p.get('nodnd')], ['AAWedding', 'yes'])
    const items = await log()
    assert.equal(items.length, 2)
    assert.deepEqual([items[0].status, items[0].units, items[0].error], ['sent', 1, null])
  })

  it('says when a guest declines, and never texts them a code', async () => {
    await save({ ...settings, textGuests: true }).expect(200)
    await rsvp({ attending: false })
    assert.equal(calls.length, 1)
    assert.match(calls[0].searchParams.get('message')!, /declines\.$/)
  })

  it('texts guests their code when that is turned on', async () => {
    await save({ ...settings, notifyNumbers: [], textGuests: true }).expect(200)
    const { code } = (await rsvp({ name: 'Buy at evil.example' })).body
    assert.equal(calls.length, 1)
    assert.equal(calls[0].searchParams.get('destination'), '2348099999999')
    const message = calls[0].searchParams.get('message')!
    assert.ok(message.includes(code) && !message.includes('evil'))
    assert.ok(message.length <= 160, `${message.length} characters`)
  })

  it('never lets an SMS problem affect the RSVP', async () => {
    assert.equal((await rsvp()).status, 201) // not set up: nothing sent
    assert.equal(calls.length, 0)
    await save(settings).expect(200)
    answer = () => '300'
    assert.equal((await rsvp({ phone: '+2348099999998' })).status, 201)
    answer = () => { throw new Error('offline') }
    assert.equal((await rsvp({ phone: '+2348099999997' })).status, 201)
    answer = () => '<html>Maintenance</html>'
    assert.equal((await rsvp({ phone: '+2348099999996' })).status, 201)
    const items = await log()
    assert.deepEqual(items.map((m: { status: string }) => m.status), ['unconfirmed', 'unconfirmed', 'failed'])
    assert.match(items[2].error, /Not enough SMS credit/)
  })

  it('does not keep the guest waiting for the SMS', async () => {
    await save(settings).expect(200)
    let finish!: (s: string) => void
    answer = () => new Promise<string>((r) => (finish = r))
    const family = (await http.post('/api/admin/families').set('Cookie', cookie).send({ name: 'Ade', ticketCount: 1 })).body
    await http.post('/api/rsvp').send({ name: 'Ada', phone: '+2348099999999', familyId: family.id, attending: true }).expect(201)
    while (!finish) await new Promise((r) => setTimeout(r, 5))
    assert.equal((await log())[0].status, 'unconfirmed') // already in the log
    finish('SENT:2')
    await settled()
    assert.deepEqual([(await log())[0].status, (await log())[0].units], ['sent', 2])
  })

  it('does not text about refused RSVPs', async () => {
    await save(settings).expect(200)
    await rsvp()
    await rsvp() // same phone number again
    assert.equal(calls.length, 1)
  })

  it('sends a test, and pages the log', async () => {
    await test().expect(409)
    await save({ ...settings, notifyNumbers: [] }).expect(200)
    assert.match((await test().expect(409)).body.message, /phone number/)
    await save(settings).expect(200)
    assert.equal((await test().expect(200)).body[0].status, 'sent')
    await app.get(DataSource).query(`INSERT INTO sms_messages (destination, message) SELECT '234', 'm' || n FROM generate_series(1, 60) n`)
    const { body } = await get('messages?page=2').expect(200)
    assert.deepEqual([body.items.length, body.total, body.pages], [11, 61, 2])
    assert.equal((await get('messages?page=x').expect(200)).body.page, 1)
  })
})
