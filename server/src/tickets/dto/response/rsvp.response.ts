import type { Rsvp } from '../../entities/rsvp.entity.js'

/** What a guest gets back after submitting the RSVP form. */
export class RsvpResultResponse {
  // Their ticket code if they accepted; null if they declined.
  code!: string | null
}

/** An RSVP in the admin list. */
export class RsvpResponse {
  id!: number
  name!: string
  email!: string | null
  phone!: string
  familyId!: number
  family!: string
  attending!: boolean
  code!: string | null
  createdAt!: Date

  static from(r: Rsvp): RsvpResponse {
    return {
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      familyId: r.familyId,
      family: r.family.name,
      attending: r.attending,
      code: r.ticket?.code ?? null,
      createdAt: r.createdAt,
    }
  }
}
