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
import { resetTestDatabase } from './helpers.js'

describe('Families, tickets and RSVPs', () => {
  let app: INestApplication
  let http: ReturnType<typeof request>
  let cookie: string
  let db: DataSource

  before(resetTestDatabase)

  beforeEach(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = configureApp(mod.createNestApplication({ logger: false }))
    await app.init()
    http = request(app.getHttpServer())
    db = app.get(DataSource)
    await db.query('TRUNCATE rsvps, tickets, families RESTART IDENTITY CASCADE')
    const res = await http.post('/api/admin/login').send({ username: 'admin', password: 'secret' }).expect(204)
    cookie = ([] as string[]).concat(res.headers['set-cookie']!)[0].split(';')[0]
  })
  afterEach(() => app.close())

  const createFamily = (body: object) => http.post('/api/admin/families').set('Cookie', cookie).send(body)
  const rsvp = (body: object) => http.post('/api/rsvp').send(body)
  const guest = (familyId: number, phone: string, extra: object = {}) =>
    rsvp({ name: 'Ada Lovelace', phone, familyId, attending: true, ...extra })

  it('keeps family and RSVP admin endpoints behind the login', async () => {
    await http.get('/api/admin/families').expect(401)
    await http.post('/api/admin/families').send({ name: 'Adesanya', ticketCount: 2 }).expect(401)
    await http.get('/api/admin/rsvps').expect(401)
  })

  it('creates a family with exactly its tickets', async () => {
    const { body } = await createFamily({ name: '  Adesanya ', ticketCount: 3 }).expect(201)
    assert.equal(body.name, 'Adesanya')
    assert.equal(body.prefix, 'ADE')
    assert.deepEqual(body.tickets.map((t: { number: number }) => t.number), [1, 2, 3])
    for (const t of body.tickets) {
      assert.match(t.code, /^ADE-0[1-3]-[A-HJKMNP-Z2-9]{4}$/)
      assert.equal(t.claimed, false)
    }
  })

  it('makes prefixes from letters only, padded with X', async () => {
    assert.equal((await createFamily({ name: "O'Neil-2", ticketCount: 1 }).expect(201)).body.prefix, 'ONE')
    assert.equal((await createFamily({ name: 'Al', ticketCount: 1 }).expect(201)).body.prefix, 'ALX')
  })

  it('handles large families in chunks, with unique codes', async () => {
    const { body } = await createFamily({ name: 'Okeowo', ticketCount: 2500 }).expect(201)
    assert.equal(body.tickets.length, 2500)
    assert.equal(new Set(body.tickets.map((t: { code: string }) => t.code)).size, 2500)
    assert.match(body.tickets[2499].code, /^OKE-2500-/)
    assert.match(body.tickets[0].code, /^OKE-0001-/)
  })

  it('validates new families', async () => {
    assert.equal((await createFamily({ name: 'A', ticketCount: 0 }).expect(400)).body.message, 'A family needs at least 1 ticket.')
    assert.equal((await createFamily({ name: '', ticketCount: 2 }).expect(400)).body.message, 'Please enter the family name.')
    await createFamily({ name: 'A', ticketCount: 1.5 }).expect(400)
  })

  it('lists families publicly by name only', async () => {
    await createFamily({ name: 'Okeowo', ticketCount: 2 })
    await createFamily({ name: 'Adesanya', ticketCount: 2 })
    const { body } = await http.get('/api/families').expect(200)
    assert.deepEqual(body, [{ id: 2, name: 'Adesanya', full: false }, { id: 1, name: 'Okeowo', full: false }])
  })

  it('marks full families, and closes RSVPs once every ticket is claimed', async () => {
    const a = (await createFamily({ name: 'Adesanya', ticketCount: 1 })).body
    const o = (await createFamily({ name: 'Okeowo', ticketCount: 1 })).body
    await guest(a.id, '+2348000000001').expect(201)
    let families = (await http.get('/api/families').expect(200)).body
    assert.deepEqual(families.map((f: { full: boolean }) => f.full), [true, false])

    // Still open: a decline for the full family is fine, and Okeowo has a ticket left.
    await guest(a.id, '+2348000000002', { attending: false }).expect(201)
    await guest(o.id, '+2348000000003').expect(201)
    families = (await http.get('/api/families').expect(200)).body
    assert.deepEqual(families.map((f: { full: boolean }) => f.full), [true, true])

    // Every ticket claimed: nothing more is accepted, declines included.
    for (const extra of [{}, { attending: false }]) {
      const res = await guest(o.id, '+2348000000004', extra).expect(409)
      assert.match(res.body.message, /^RSVPs are now closed/)
    }
    const [{ n }] = await db.query('SELECT count(*)::int AS n FROM rsvps')
    assert.equal(n, 3)
  })

  it("gives accepting guests their family's next ticket", async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 3 })).body

    const first = await guest(family.id, '+234 802 123 4567', { email: 'ada@example.com' }).expect(201)
    assert.equal(first.body.code, family.tickets[0].code)
    const second = await guest(family.id, '+447700900123', { name: 'Bo' }).expect(201)
    assert.equal(second.body.code, family.tickets[1].code)

    const [t1] = await db.query('SELECT claimed, guest_name FROM tickets WHERE number = 1')
    assert.deepEqual(t1, { claimed: true, guest_name: 'Ada Lovelace' })

    const list = (await http.get('/api/admin/families').set('Cookie', cookie).expect(200)).body
    assert.deepEqual(list, [{ id: family.id, name: 'Adesanya', prefix: 'ADE', ticketCount: 3, claimed: 2 }])

    const rsvps = (await http.get('/api/admin/rsvps').set('Cookie', cookie).expect(200)).body
    assert.equal(rsvps.length, 2)
    assert.deepEqual(
      { ...rsvps[1], createdAt: undefined },
      {
        id: 1, name: 'Ada Lovelace', email: 'ada@example.com', phone: '+2348021234567', familyId: family.id, family: 'Adesanya',
        attending: true, code: family.tickets[0].code, createdAt: undefined,
      },
    )
  })

  it('records declines without using a ticket', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 1 })).body
    const res = await guest(family.id, '+2348000000001', { attending: false }).expect(201)
    assert.equal(res.body.code, null)
    const [{ claimed }] = await db.query('SELECT count(*)::int AS claimed FROM tickets WHERE claimed')
    assert.equal(claimed, 0)
  })

  it('allows one RSVP per phone number', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 5 })).body
    await guest(family.id, '+2348021234567').expect(201)
    const res = await guest(family.id, '+234 802-123-4567', { attending: false }).expect(409)
    assert.match(res.body.message, /already have an RSVP/)
  })

  it('says when a family has no tickets left, and saves nothing', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 1 })).body
    await createFamily({ name: 'Okeowo', ticketCount: 1 }) // keeps RSVPs open overall
    await guest(family.id, '+2348000000001').expect(201)
    const res = await guest(family.id, '+2348000000002').expect(409)
    assert.equal(res.body.message, 'Sorry, all places for the Adesanya family have been taken.')
    const [{ n }] = await db.query('SELECT count(*)::int AS n FROM rsvps')
    assert.equal(n, 1)
  })

  it('never gives the same ticket to two guests at once', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 5 })).body
    const results = await Promise.all(
      [1, 2, 3, 4, 5, 6].map((i) => guest(family.id, `+23480000000${i}0`, { name: `Guest ${i}` })),
    )
    const codes = results.filter((r) => r.status === 201).map((r) => r.body.code)
    assert.equal(codes.length, 5)
    assert.equal(new Set(codes).size, 5)
    assert.deepEqual(results.filter((r) => r.status !== 201).map((r) => r.status), [409])
  })

  it('unclaims a ticket: new code, RSVP removed, guest can RSVP again', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 2 })).body
    const oldCode = (await guest(family.id, '+2348000000001').expect(201)).body.code
    await guest(family.id, '+2348000000002', { name: 'Bo' }).expect(201)
    const ticketId = family.tickets[0].id

    const res = await http.post(`/api/admin/tickets/${ticketId}/unclaim`).set('Cookie', cookie).expect(200)
    assert.equal(res.body.claimed, false)
    assert.equal(res.body.guestName, null)
    assert.equal(res.body.number, 1)
    assert.notEqual(res.body.code, oldCode)
    assert.match(res.body.code, /^ADE-01-[A-HJKMNP-Z2-9]{4}$/)

    const rsvps = (await http.get('/api/admin/rsvps').set('Cookie', cookie)).body
    assert.deepEqual(rsvps.map((r: { name: string }) => r.name), ['Bo'])

    // Same guest RSVPs again and gets the freed ticket, with its new code.
    const again = await guest(family.id, '+2348000000001').expect(201)
    assert.equal(again.body.code, res.body.code)
  })

  it('reopens RSVPs when a ticket is unclaimed after all were taken', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 1 })).body
    await guest(family.id, '+2348000000001').expect(201)
    await guest(family.id, '+2348000000002').expect(409)
    await http.post(`/api/admin/tickets/${family.tickets[0].id}/unclaim`).set('Cookie', cookie).expect(200)
    assert.deepEqual((await http.get('/api/families')).body, [{ id: family.id, name: 'Adesanya', full: false }])
    await guest(family.id, '+2348000000002').expect(201)
  })

  it('refuses to unclaim free or unknown tickets, and needs the login', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 1 })).body
    const id = family.tickets[0].id
    await http.post(`/api/admin/tickets/${id}/unclaim`).expect(401)
    assert.equal(
      (await http.post(`/api/admin/tickets/${id}/unclaim`).set('Cookie', cookie).expect(409)).body.message,
      'This ticket isn’t claimed.',
    )
    await http.post('/api/admin/tickets/9999/unclaim').set('Cookie', cookie).expect(404)
  })

  it("shows the guest behind a claimed ticket", async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 2 })).body
    const code = (await guest(family.id, '+2348000000001', { email: 'ada@example.com' }).expect(201)).body.code
    const [claimed, free] = family.tickets

    await http.get(`/api/admin/tickets/${claimed.id}/guest`).expect(401)
    const res = await http.get(`/api/admin/tickets/${claimed.id}/guest`).set('Cookie', cookie).expect(200)
    assert.equal(res.body.name, 'Ada Lovelace')
    assert.equal(res.body.email, 'ada@example.com')
    assert.equal(res.body.phone, '+2348000000001')
    assert.equal(res.body.family, 'Adesanya')
    assert.equal(res.body.attending, true)
    assert.equal(res.body.code, code)
    assert.ok(res.body.createdAt)

    const none = await http.get(`/api/admin/tickets/${free.id}/guest`).set('Cookie', cookie).expect(404)
    assert.equal(none.body.message, 'Nobody has claimed this ticket.')
    await http.get('/api/admin/tickets/9999/guest').set('Cookie', cookie).expect(404)
  })

  it('shows one family and its tickets a page at a time', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 250 })).body
    await guest(family.id, '+2348000000001').expect(201)
    await guest(family.id, '+2348000000002').expect(201)
    const get = (path: string) => http.get(`/api/admin/families/${family.id}${path}`).set('Cookie', cookie)

    assert.deepEqual((await get('').expect(200)).body, { id: family.id, name: 'Adesanya', prefix: 'ADE', ticketCount: 250, claimed: 2 })

    const first = (await get('/tickets').expect(200)).body
    assert.deepEqual([first.total, first.page, first.limit, first.pages, first.items.length], [250, 1, 100, 3, 100])
    assert.equal(first.items[0].number, 1)
    const last = (await get('/tickets?page=3').expect(200)).body
    assert.deepEqual([last.items.length, last.items[0].number, last.items[49].number], [50, 201, 250])
    const beyond = (await get('/tickets?page=9').expect(200)).body
    assert.deepEqual([beyond.items.length, beyond.total], [0, 250])

    const claimed = (await get('/tickets?status=claimed').expect(200)).body
    assert.deepEqual([claimed.total, claimed.pages], [2, 1])
    assert.deepEqual(claimed.items.map((t: { guestName: string }) => t.guestName), ['Ada Lovelace', 'Ada Lovelace'])
    const free = (await get('/tickets?status=free&limit=10&page=2').expect(200)).body
    assert.deepEqual([free.total, free.pages, free.items[0].number], [248, 25, 13])

    assert.equal((await get('/tickets?status=gone').expect(400)).body.message, 'status must be all, claimed or free.')
    await get('/tickets?limit=501').expect(400)
    await get('/tickets?page=0').expect(400)
    await http.get('/api/admin/families/999').set('Cookie', cookie).expect(404)
    await http.get('/api/admin/families/999/tickets').set('Cookie', cookie).expect(404)
    await http.get(`/api/admin/families/${family.id}/tickets`).expect(401)
  })

  it('searches a family\'s tickets by code or guest name', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 30 })).body
    await guest(family.id, '+2348000000001', { name: 'Ada Lovelace' }).expect(201)
    await guest(family.id, '+2348000000002', { name: 'Bola 100%_Fun' }).expect(201)
    const search = async (q: string, extra = '') =>
      (await http.get(`/api/admin/families/${family.id}/tickets?q=${encodeURIComponent(q)}${extra}`).set('Cookie', cookie).expect(200)).body
    const numbers = (page: { items: { number: number }[] }) => page.items.map((t) => t.number)

    assert.deepEqual(numbers(await search('lovelace')), [1])            // part of a name, any case
    assert.deepEqual(numbers(await search('  ADA ')), [1])              // trimmed
    const code = family.tickets[11].code                                  // e.g. ADE-12-7KQ2
    assert.deepEqual(numbers(await search(code)), [12])                  // full code
    assert.deepEqual(numbers(await search(code.toLowerCase().replace(/-/g, ''))), [12]) // no dashes, lower case
    assert.deepEqual(numbers(await search('ade-2')), [20, 21, 22, 23, 24, 25, 26, 27, 28, 29])
    assert.deepEqual(numbers(await search('100%_')), [2])               // % and _ are literal
    assert.deepEqual(numbers(await search('%')), [2])                   // only the name with a real %
    assert.deepEqual(numbers(await search('ad', '&status=claimed')), [1, 2]) // both codes start ADE
    assert.deepEqual(numbers(await search('ada', '&status=free')), [])
    assert.equal((await search('')).total, 30)                           // blank = everything
    assert.deepEqual([(await search('ade', '&limit=10&page=2')).pages, (await search('ade', '&limit=10&page=2')).items[0].number], [3, 11])
    await http.get(`/api/admin/families/${family.id}/tickets?q=${'x'.repeat(101)}`).set('Cookie', cookie).expect(400)
  })

  it('deletes a family with its tickets and RSVPs, leaving other families alone', async () => {
    const a = (await createFamily({ name: 'Adesanya', ticketCount: 3 })).body
    const o = (await createFamily({ name: 'Okeowo', ticketCount: 2 })).body
    await guest(a.id, '+2348000000001').expect(201)
    await guest(a.id, '+2348000000002', { attending: false }).expect(201)
    await guest(o.id, '+2348000000003').expect(201)

    await http.delete(`/api/admin/families/${a.id}`).expect(401)
    await http.delete(`/api/admin/families/${a.id}`).set('Cookie', cookie).expect(204)
    await http.delete(`/api/admin/families/${a.id}`).set('Cookie', cookie).expect(404)

    const counts = async (familyId: number) =>
      (await db.query(
        `SELECT (SELECT count(*)::int FROM tickets WHERE family_id = $1) AS tickets,
                (SELECT count(*)::int FROM rsvps WHERE family_id = $1) AS rsvps`,
        [familyId],
      ))[0]
    assert.deepEqual(await counts(a.id), { tickets: 0, rsvps: 0 })
    assert.deepEqual(await counts(o.id), { tickets: 2, rsvps: 1 })
    assert.deepEqual((await http.get('/api/families')).body.map((f: { name: string }) => f.name), ['Okeowo'])
    // That guest's phone number can RSVP again.
    await guest(o.id, '+2348000000001').expect(201)
  })

  it('renames a family, keeping its ticket codes and RSVPs', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 2 })).body
    const { code } = (await guest(family.id, '+2348000000001').expect(201)).body
    const rename = (id: number, body: object) => http.patch(`/api/admin/families/${id}`).set('Cookie', cookie).send(body)

    await http.patch(`/api/admin/families/${family.id}`).send({ name: 'Okeowo' }).expect(401)
    const { body } = await rename(family.id, { name: '  Okeowo ' }).expect(200)
    assert.deepEqual(body, { id: family.id, name: 'Okeowo', prefix: 'ADE', ticketCount: 2, claimed: 1 })
    assert.deepEqual((await http.get('/api/families')).body.map((f: { name: string }) => f.name), ['Okeowo'])
    const tickets = (await http.get(`/api/admin/families/${family.id}/tickets`).set('Cookie', cookie)).body.items
    assert.deepEqual(tickets.map((t: { code: string }) => t.code), family.tickets.map((t: { code: string }) => t.code))
    assert.equal(tickets[0].code, code)

    assert.equal((await rename(family.id, { name: '   ' }).expect(400)).body.message, 'Please enter the family name.')
    await rename(family.id, {}).expect(400)
    await rename(family.id, { name: 'x'.repeat(101) }).expect(400)
    await rename(999, { name: 'Nobody' }).expect(404)
  })

  it('deletes single tickets: count goes down, claimed ones take their RSVP along', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 3 })).body
    const [t1, t2, t3] = family.tickets
    await guest(family.id, '+2348000000001').expect(201) // claims #1
    const del = (id: number) => http.delete(`/api/admin/tickets/${id}`).set('Cookie', cookie)

    await http.delete(`/api/admin/tickets/${t2.id}`).expect(401)
    await del(t2.id).expect(204) // free ticket
    await del(t2.id).expect(404)
    await del(t1.id).expect(204) // claimed: RSVP goes too
    const summary = (await http.get(`/api/admin/families/${family.id}`).set('Cookie', cookie)).body
    assert.deepEqual([summary.ticketCount, summary.claimed], [1, 0])
    assert.equal((await db.query('SELECT count(*)::int AS n FROM rsvps'))[0].n, 0)

    // Remaining ticket keeps its number and code.
    const left = (await http.get(`/api/admin/families/${family.id}/tickets`).set('Cookie', cookie)).body.items
    assert.deepEqual(left.map((t: { number: number; code: string }) => [t.number, t.code]), [[3, t3.code]])

    const res = await del(t3.id).expect(409)
    assert.match(res.body.message, /last ticket/)

    // The freed phone number gets the remaining ticket.
    assert.equal((await guest(family.id, '+2348000000001').expect(201)).body.code, t3.code)
  })

  it('validates RSVPs', async () => {
    const family = (await createFamily({ name: 'Adesanya', ticketCount: 5 })).body
    const message = async (body: object) => (await rsvp(body).expect(400)).body.message
    const ok = { name: 'Ada', phone: '+2348021234567', familyId: family.id, attending: true }
    assert.equal(await message({ ...ok, name: '  ' }), 'Please enter your full name.')
    assert.equal(await message({ ...ok, phone: '08021234567' }), 'Please enter a valid WhatsApp number.')
    assert.equal(await message({ ...ok, email: 'nope' }), 'Please enter a valid email address.')
    assert.equal(await message({ ...ok, attending: 'yes' }), 'Please let us know if you will attend.')
    assert.equal(await message({ ...ok, familyId: 999 }), 'Please select a family.')
    assert.equal(await message({ ...ok, familyId: undefined }), 'Please select a family.')
  })
})
