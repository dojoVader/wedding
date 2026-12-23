import type { Family } from '../../entities/family.entity.js'
import type { Ticket } from '../../entities/ticket.entity.js'

/** A family in the admin list, with how many of its tickets are claimed. */
export class FamilySummaryResponse {
  id!: number
  name!: string
  prefix!: string
  ticketCount!: number
  claimed!: number
}

/**
 * A family as guests see it in the RSVP form. `full` means all its tickets are
 * claimed; when every family is full, RSVPs are closed. Counts stay private.
 */
export class PublicFamilyResponse {
  id!: number
  name!: string
  full!: boolean

  static from(f: FamilySummaryResponse): PublicFamilyResponse {
    return { id: f.id, name: f.name, full: f.claimed >= f.ticketCount }
  }
}

export class TicketResponse {
  id!: number
  number!: number
  code!: string
  guestName!: string | null
  claimed!: boolean

  static from(t: Ticket): TicketResponse {
    return { id: t.id, number: t.number, code: t.code, guestName: t.guestName, claimed: t.claimed }
  }
}

/** A family with all its tickets, in order. */
export class FamilyResponse {
  id!: number
  name!: string
  prefix!: string
  ticketCount!: number
  createdAt!: Date
  tickets!: TicketResponse[]

  static from(f: Family): FamilyResponse {
    return {
      id: f.id,
      name: f.name,
      prefix: f.prefix,
      ticketCount: f.ticketCount,
      createdAt: f.createdAt,
      tickets: (f.tickets ?? []).map(TicketResponse.from),
    }
  }
}
