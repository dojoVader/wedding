import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { randomInt } from 'node:crypto'
import { Brackets, DataSource, EntityManager, Repository } from 'typeorm'
import { CreateFamilyDto } from './dto/request/create-family.dto.js'
import { Family } from './entities/family.entity.js'
import { Ticket } from './entities/ticket.entity.js'
import { Rsvp } from './entities/rsvp.entity.js'
import { ListTicketsQuery } from './dto/request/list-tickets.query.js'
import { TicketPageResponse } from './dto/response/page.response.js'
import { FamilyResponse, FamilySummaryResponse, PublicFamilyResponse, TicketResponse } from './dto/response/family.response.js'
import { RsvpResponse } from './dto/response/rsvp.response.js'

// No 0/O or 1/I so codes are easy to read out loud.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CHUNK = 1000

@Injectable()
export class TicketsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Family) private readonly families: Repository<Family>,
  ) {}

  /** Create a family and exactly `ticketCount` tickets tied to it. */
  async createFamilyWithTickets(dto: CreateFamilyDto): Promise<FamilyResponse> {
    const letters = dto.name.toUpperCase().replace(/[^A-Z]/g, '')
    const prefix = (letters + 'XXX').slice(0, 3)

    // One transaction: if any ticket fails, the family isn't saved either.
    const id = await this.dataSource.transaction(async (manager) => {
      const family = await manager.save(
        manager.create(Family, { name: dto.name.trim(), ticketCount: dto.ticketCount, prefix }),
      )
      await this.insertTickets(manager, family)
      return family.id
    })

    return (await this.findFamily(id))!
  }

  /** A family with its tickets, in order. */
  async findFamily(id: number): Promise<FamilyResponse | null> {
    const family = await this.families.findOne({
      where: { id },
      relations: { tickets: true },
      order: { tickets: { number: 'ASC' } },
    })
    return family && FamilyResponse.from(family)
  }

  /** The families guests can pick from in the RSVP form, and whether each is full. */
  async publicFamilies(): Promise<PublicFamilyResponse[]> {
    return (await this.listFamilies()).map(PublicFamilyResponse.from)
  }

  /** Every family with how many of its tickets are claimed. */
  listFamilies(): Promise<FamilySummaryResponse[]> {
    return this.summaries().orderBy('f.name').getRawMany<FamilySummaryResponse>()
  }

  /** One family with how many of its tickets are claimed, or null. */
  async familySummary(id: number): Promise<FamilySummaryResponse | null> {
    return (await this.summaries().where('f.id = :id', { id }).getRawOne<FamilySummaryResponse>()) ?? null
  }

  /**
   * One page of a family's tickets, in order: optionally only claimed or free ones,
   * and only those whose code or guest name contains `q` (any case). Dashes and
   * spaces don't matter for codes, so "oke001" finds OKE-001-7KQ2.
   */
  async listTickets(familyId: number, q: ListTicketsQuery): Promise<TicketPageResponse> {
    const query = this.dataSource
      .getRepository(Ticket)
      .createQueryBuilder('t')
      .where('t.family_id = :familyId', { familyId })
      .orderBy('t.number', 'ASC')
      .skip((q.page - 1) * q.limit)
      .take(q.limit)
    if (q.status !== 'all') query.andWhere('t.claimed = :claimed', { claimed: q.status === 'claimed' })
    if (q.q) {
      // Escape LIKE's wildcards so "%" or "_" in the search match literally.
      const like = (s: string) => `%${s.replace(/[\\%_]/g, '\\$&')}%`
      const code = q.q.replace(/[-\s]/g, '')
      query.andWhere(
        new Brackets((w) => {
          w.where('t.guest_name ILIKE :name', { name: like(q.q) })
          if (code) w.orWhere("replace(t.code, '-', '') ILIKE :code", { code: like(code) })
        }),
      )
    }
    const [tickets, total] = await query.getManyAndCount()
    return {
      items: tickets.map(TicketResponse.from),
      total,
      page: q.page,
      limit: q.limit,
      pages: Math.max(1, Math.ceil(total / q.limit)),
    }
  }

  private summaries() {
    return this.families
      .createQueryBuilder('f')
      .leftJoin('f.tickets', 't', 't.claimed = true')
      .select(['f.id AS id', 'f.name AS name', 'f.prefix AS prefix', 'f.ticket_count AS "ticketCount"'])
      .addSelect('COUNT(t.id)::int', 'claimed')
      .groupBy('f.id')
  }

  private async insertTickets(manager: EntityManager, family: Family) {
    const total = family.ticketCount

    for (let start = 1; start <= total; start += CHUNK) {
      const end = Math.min(total, start + CHUNK - 1)
      let pending = Array.from({ length: end - start + 1 }, (_, i) => start + i)

      // A duplicate code (very unlikely) is skipped by ON CONFLICT DO NOTHING, and
      // only those tickets get new codes on the next try.
      for (let attempt = 0; pending.length; attempt++) {
        if (attempt >= 5) throw new Error('Could not generate unique ticket codes')
        const result = await manager
          .createQueryBuilder()
          .insert()
          .into(Ticket)
          .values(
            pending.map((n) => ({
              familyId: family.id,
              number: n,
              code: this.makeCode(family, n),
            })),
          )
          .orIgnore()
          .returning(['number'])
          .execute()
        const inserted = new Set((result.raw as { number: number }[]).map((r) => r.number))
        pending = pending.filter((n) => !inserted.has(n))
      }
    }
  }

  /**
   * Frees a claimed ticket: removes the RSVP that holds it (so that guest can RSVP
   * again) and gives the ticket a new code, so the old one can't be used.
   */
  async unclaimTicket(id: number): Promise<TicketResponse> {
    return this.dataSource.transaction(async (m) => {
      const ticket = await m.findOne(Ticket, {
        where: { id },
        relations: { family: true },
        lock: { mode: 'pessimistic_write', tables: ['tickets'] },
      })
      if (!ticket) throw new NotFoundException('Ticket not found.')
      if (!ticket.claimed) throw new ConflictException('This ticket isn’t claimed.')

      // Same prefix and number as before, new random ending.
      let code: string
      do code = ticket.code.replace(/-[^-]+$/, `-${this.random4()}`)
      while (await m.exists(Ticket, { where: { code } }))

      await m.delete(Rsvp, { ticketId: ticket.id })
      await m.update(Ticket, { id: ticket.id }, { claimed: false, guestName: null, code })
      return TicketResponse.from({ ...ticket, claimed: false, guestName: null, code })
    })
  }

  /** The RSVP of the guest who claimed a ticket. */
  async ticketGuest(id: number): Promise<RsvpResponse> {
    const ticket = await this.dataSource.getRepository(Ticket).findOneBy({ id })
    if (!ticket) throw new NotFoundException('Ticket not found.')
    const rsvp = await this.dataSource
      .getRepository(Rsvp)
      .findOne({ where: { ticketId: id }, relations: { family: true, ticket: true } })
    if (!rsvp) throw new NotFoundException('Nobody has claimed this ticket.')
    return RsvpResponse.from(rsvp)
  }

  /**
   * Changes a family's name. The prefix and ticket codes stay as they are, because
   * guests may already have been given theirs.
   */
  async renameFamily(id: number, name: string): Promise<FamilySummaryResponse> {
    const { affected } = await this.families.update({ id }, { name })
    if (!affected) throw new NotFoundException('Family not found.')
    return (await this.familySummary(id))!
  }

  /** Deletes a family with all its tickets and every RSVP made for it. */
  async deleteFamily(id: number): Promise<void> {
    // tickets and rsvps reference families with ON DELETE CASCADE.
    const { affected } = await this.families.delete({ id })
    if (!affected) throw new NotFoundException('Family not found.')
  }

  /**
   * Deletes one ticket, and the RSVP of the guest who claimed it, if any. The
   * family's ticket count goes down by one; other tickets keep their numbers.
   */
  async deleteTicket(id: number): Promise<void> {
    await this.dataSource.transaction(async (m) => {
      const ticket = await m.findOne(Ticket, { where: { id }, lock: { mode: 'pessimistic_write' } })
      if (!ticket) throw new NotFoundException('Ticket not found.')
      // Locked too, so two deletions at once count correctly.
      const family = await m.findOneOrFail(Family, { where: { id: ticket.familyId }, lock: { mode: 'pessimistic_write' } })
      if (family.ticketCount <= 1) {
        throw new ConflictException('This is the family’s last ticket. Delete the family instead.')
      }
      await m.delete(Rsvp, { ticketId: ticket.id })
      await m.delete(Ticket, { id: ticket.id })
      await m.update(Family, { id: family.id }, { ticketCount: family.ticketCount - 1 })
    })
  }

  /** e.g. OKA-02-7KQ2: family prefix, ticket number, 4 random characters. */
  private makeCode(family: Family, n: number) {
    const width = Math.max(2, String(family.ticketCount).length)
    return `${family.prefix}-${String(n).padStart(width, '0')}-${this.random4()}`
  }

  private random4() {
    let out = ''
    for (let i = 0; i < 4; i++) out += ALPHABET[randomInt(ALPHABET.length)]
    return out
  }
}
