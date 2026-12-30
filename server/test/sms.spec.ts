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
  // Stands in for KudiSMS: nothing here ever reaches the real one.
  let calls: { path: string; body: Record<string, string> }[]
  let answer: (call: (typeof calls)[number]) => unknown
  const realFetch = globalThis.fetch

  const REF = 'fd2913aa-4db0-24ec-8fc7-f46cd397153c'
  const ok = { status: 'success', error_code: '000' }
  const error = (code: string) => ({ status: 'error', error_code: code, msg: 'Something in English.' })
  const settings = {
    token: 'tok-123', sender: 'AAWedding', senderType: 'promotional', notifyNumbers: ['0802 123 4567'], textGuests: false,
  }

  before(resetTestDatabase)

  beforeEach(async () => {
    calls = []
    answer = ({ path, body }) =>
      path === 'balance'
        ? { ...ok, balance: '15,585.41' }
        : { ...ok, cost: '5.60', data: [`${body.recipients}|${REF}`], balance: '15,585.41' }
    globalThis.fetch = (async (input: string, init: RequestInit) => {
      assert.ok(input.startsWith('https://my.kudisms.net/api/'), input)
      assert.equal(init.method, 'POST')
      const call = { path: input.slice('https://my.kudisms.net/api/'.length), body: JSON.parse(String(init.body)) }
      calls.push(call)
      const reply = await answer(call)
      return new Response(typeof reply === 'string' ? reply : JSON.stringify(reply))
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

  const enable = (site: string) => http.post('/api/admin/sms/delivery-reports').set('Cookie', cookie).send({ site })
  // Turns delivery reports on and returns the address KudiSMS was given.
  const webhook = async () => {
    await enable('https://wedding.example').expect(200)
    return new URL(calls.at(-1)!.body.url).pathname
  }
  const report = (status: string, code: string, reference = REF) => ({
    status, api_reference: reference, vendor: 'Kudisms',
    data: { code, cost: '1.50', recipient: '2348021234567', time: '2026-06-09 12:30:45', network: 'MTN', description: '…' },
  })

  it('keeps everything but the webhook behind the admin login', async () => {
    for (const path of ['settings', 'balance', 'messages']) await http.get(`/api/admin/sms/${path}`).expect(401)
    await http.put('/api/admin/sms/settings').send(settings).expect(401)
    for (const path of ['test', 'delivery-reports']) await http.post(`/api/admin/sms/${path}`).expect(401)
    assert.equal(calls.length, 0)
  })

  it('saves the settings without ever returning the token', async () => {
    const empty = { hasToken: false, sender: 'AAWedding', senderType: 'promotional', notifyNumbers: [], textGuests: false, deliveryReports: null }
    assert.deepEqual((await get('settings').expect(200)).body, empty)
    assert.match((await save({ ...settings, token: ' ' }).expect(400)).body.message, /token/)

    const res = await save({ ...settings, notifyNumbers: ['0802 123 4567', '+234 802 123 4567'] }).expect(200)
    assert.deepEqual(res.body, { ...empty, hasToken: true, notifyNumbers: ['2348021234567'] })
    assert.ok(!(await get('settings')).text.includes(settings.token))

    // Blank keeps the saved token.
    await save({ ...settings, token: '' }).expect(200)
    await get('balance').expect(200)
    assert.equal(calls.at(-1)!.body.token, settings.token)
  })

  it('validates the settings', async () => {
    await save({ ...settings, sender: 'TwelveLetter' }).expect(400)
    await save({ ...settings, senderType: 'other' }).expect(400)
    await save({ ...settings, notifyNumbers: ['12345'] }).expect(400)
    assert.match((await save({ ...settings, notifyNumbers: ['+44 7543 147582'] }).expect(400)).body.message, /Nigerian/)
    await save({ ...settings, notifyNumbers: Array.from({ length: 6 }, (_, i) => `0802123456${i}`) }).expect(400)
  })

  it('shows the balance, or why it can’t', async () => {
    assert.match((await get('balance').expect(409)).body.message, /save your KudiSMS token/)
    await save(settings).expect(200)
    for (const reply of [{ balance: '15,585.41' }, { data: { balance: 15585.41 } }, { data: '₦15,585.41' }, { msg: '15585.41' }]) {
      answer = () => ({ ...ok, ...reply })
      assert.deepEqual((await get('balance').expect(200)).body, { balance: 15585.41 })
    }
    answer = () => error('100')
    assert.match((await get('balance').expect(409)).body.message, /does not accept this token/)
    answer = () => ({ ...ok, msg: 'Hello' })
    assert.match((await get('balance').expect(409)).body.message, /recognise/)
    answer = () => { throw new Error('offline') }
    assert.match((await get('balance').expect(409)).body.message, /Could not reach/)
  })

  it('texts the saved numbers about each RSVP', async () => {
    await save({ ...settings, notifyNumbers: ['08021234567', '08031234567'] }).expect(200)
    const { code } = (await rsvp()).body
    assert.deepEqual(calls.map((x) => x.body.recipients).sort(), ['2348021234567', '2348031234567'])
    const { path, body } = calls[0]
    assert.equal(path, 'sms')
    assert.equal(body.message, `New RSVP: Ola Ade (+2348099999999), Adesanya family, accepts. Pass: ${code}`)
    assert.deepEqual([body.token, body.senderID, body.gateway], ['tok-123', 'AAWedding', '2'])
    const items = await log()
    assert.equal(items.length, 2)
    assert.deepEqual([items[0].status, items[0].cost, items[0].error], ['sent', 5.6, null])
  })

  it('uses the corporate address for corporate sender IDs', async () => {
    await save({ ...settings, senderType: 'corporate' }).expect(200)
    answer = ({ body }) => ({ ...ok, cost: '3.50', data: `${body.recipients}|${REF}` }) // not a list here
    await rsvp()
    assert.equal(calls[0].path, 'corporate')
    assert.equal(calls[0].body.gateway, undefined)
    const [row] = await app.get(DataSource).query('SELECT reference, cost FROM sms_messages')
    assert.deepEqual(row, { reference: REF, cost: 3.5 })
  })

  it('says when a guest declines, and never texts them a code', async () => {
    await save({ ...settings, textGuests: true }).expect(200)
    await rsvp({ attending: false })
    assert.equal(calls.length, 1)
    assert.match(calls[0].body.message, /declines\.$/)
  })

  it('texts guests their code when that is turned on, in Nigeria only', async () => {
    await save({ ...settings, notifyNumbers: [], textGuests: true }).expect(200)
    const { code } = (await rsvp({ name: 'Buy at evil.example' })).body
    assert.equal(calls.length, 1)
    assert.equal(calls[0].body.recipients, '2348099999999')
    const { message } = calls[0].body
    assert.ok(message.includes(code) && !message.includes('evil'))
    assert.doesNotMatch(message, /code|confirm/i) // KudiSMS blocks one of these
    assert.ok(message.length <= 160, `${message.length} characters`)

    assert.equal((await rsvp({ phone: '+447543147582' })).status, 201)
    assert.equal(calls.length, 1)
    const [abroad] = await log()
    assert.deepEqual([abroad.destination, abroad.status], ['447543147582', 'failed'])
    assert.match(abroad.error, /only Nigerian/)
  })

  it('never lets an SMS problem affect the RSVP', async () => {
    assert.equal((await rsvp()).status, 201) // not set up: nothing sent
    assert.equal(calls.length, 0)
    await save(settings).expect(200)
    answer = () => error('109')
    assert.equal((await rsvp({ phone: '+2348099999998' })).status, 201)
    answer = () => { throw new Error('offline') }
    assert.equal((await rsvp({ phone: '+2348099999997' })).status, 201)
    answer = () => '<html>Maintenance</html>'
    assert.equal((await rsvp({ phone: '+2348099999996' })).status, 201)
    const items = await log()
    assert.deepEqual(items.map((m: { status: string }) => m.status), ['unconfirmed', 'unconfirmed', 'failed'])
    assert.match(items[2].error, /Not enough credit/)
  })

  it('does not keep the guest waiting, and copes with a report that arrives first', async () => {
    await save(settings).expect(200)
    const path = await webhook()
    let finish!: (reply: unknown) => void
    answer = () => new Promise((r) => (finish = r))
    const family = (await http.post('/api/admin/families').set('Cookie', cookie).send({ name: 'Ade', ticketCount: 1 })).body
    await http.post('/api/rsvp').send({ name: 'Ada', phone: '+2348099999999', familyId: family.id, attending: true }).expect(201)
    while (!finish) await new Promise((r) => setTimeout(r, 5))
    assert.equal((await log())[0].status, 'unconfirmed') // already in the log
    const early = http.post(path).send(report('DELIVRD', '000')).expect(200).then((r) => r)
    await new Promise((r) => setTimeout(r, 50))
    finish({ ...ok, cost: '5.60', data: [`2348021234567|${REF}`] })
    await early
    assert.deepEqual([(await log())[0].status, (await log())[0].cost], ['delivered', 5.6])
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
    assert.match(calls.at(-1)!.body.message, /entry pass: TEST-01-ABCD/)
    await app.get(DataSource).query(`INSERT INTO sms_messages (destination, message) SELECT '234', 'm' || n FROM generate_series(1, 60) n`)
    const { body } = await get('messages?page=2').expect(200)
    assert.deepEqual([body.items.length, body.total, body.pages], [11, 61, 2])
    assert.equal((await get('messages?page=x').expect(200)).body.page, 1)
  })

  it('registers the webhook with KudiSMS', async () => {
    await enable('https://wedding.example').expect(409) // no token yet
    await save(settings).expect(200)
    for (const site of ['http://localhost:5173', 'nonsense', '']) await enable(site).expect(400)

    answer = () => error('401')
    await enable('https://wedding.example').expect(409)
    assert.equal((await get('settings')).body.deliveryReports, null)

    answer = () => ok
    const res = await enable('https://wedding.example').expect(200)
    assert.equal(res.body.deliveryReports, 'https://wedding.example')
    const { path, body } = calls.at(-1)!
    assert.equal(path, 'callback')
    assert.match(body.url, /^https:\/\/wedding\.example\/api\/sms\/webhook\/[0-9a-f]{48}$/)
    assert.ok(!res.text.includes(body.url.split('/').pop()!))

    // Another token may be another account, so it has to be turned on again.
    assert.equal((await save({ ...settings, token: '' })).body.deliveryReports, 'https://wedding.example')
    assert.equal((await save({ ...settings, token: 'tok-456' })).body.deliveryReports, null)
  })

  it('records delivery reports', async () => {
    await save(settings).expect(200)
    const path = await webhook()
    const cases: [string, string, string, RegExp | null][] = [
      ['UNKNOWN', '150', 'sent', /did not say/],
      ['UNDELIVRD', '99', 'undelivered', /Do-Not-Disturb/],
      ['EXPIRED', '101', 'undelivered', /gave up/],
      ['REJECTD', '102', 'undelivered', /rejected/],
      ['DELIVRD', '000', 'delivered', null],
      ['UNDELIVRD', '100', 'delivered', null], // late: stays delivered
    ]
    await test().expect(200)
    for (const [status, code, expected, why] of cases) {
      await http.post(path).send(report(status, code)).expect(200)
      const [m] = await log()
      assert.equal(m.status, expected)
      if (why) assert.match(m.error, why)
      else assert.equal(m.error, null)
      assert.ok(m.reportedAt)
    }
  })

  it('reads reports however they are labelled, and ignores anything else', async () => {
    await save(settings).expect(200)
    const path = await webhook()
    await test().expect(200)
    const post = (body: string, type: string) => http.post(path).set('Content-Type', type).send(body).expect(200)
    await post('not json', 'text/plain')
    await post('null', 'application/json')
    await http.post(path).expect(200)
    await post(JSON.stringify({ ...report('DELIVRD', '000'), type: 'voice' }), 'application/json')
    await post(JSON.stringify(report('DELIVRD', '000', 'someone-else')), 'application/json')
    assert.equal((await log())[0].status, 'sent')
    await post(JSON.stringify(report('DELIVRD', '000')), 'application/x-www-form-urlencoded')
    assert.equal((await log())[0].status, 'delivered')
  })

  it('refuses reports without the right secret', async () => {
    const forged = (secret: string) => http.post(`/api/sms/webhook/${secret}`).send(report('DELIVRD', '000'))
    await forged('null').expect(404)
    await save(settings).expect(200)
    await forged('null').expect(404)
    await webhook()
    await test().expect(200)
    await forged('0'.repeat(48)).expect(404)
    assert.equal((await log())[0].status, 'sent')
  })
})
