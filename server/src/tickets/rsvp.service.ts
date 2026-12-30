import { BadRequestException, ConflictException, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { DataSource, QueryFailedError, Repository } from 'typeorm'
import { CreateRsvpDto } from './dto/request/create-rsvp.dto.js'
import { Family } from './entities/family.entity.js'
import { Rsvp } from './entities/rsvp.entity.js'
import { SmsService } from '../sms/sms.service.js'
import { RsvpResponse, RsvpResultResponse } from './dto/response/rsvp.response.js'

export const CLOSED = 'RSVPs are now closed: all places have been taken. Thank you so much for your interest.'
const ALREADY = 'We already have an RSVP for this phone number. To change it, please contact the couple.'

@Injectable()
export class RsvpService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Rsvp) private readonly rsvps: Repository<Rsvp>,
    private readonly sms: SmsService,
  ) {}

  /**
   * Saves an RSVP. A guest who accepts gets their family's next unclaimed ticket;
   * its code is returned so they can keep it.
   */
  async submit(dto: CreateRsvpDto): Promise<RsvpResultResponse> {
    const { code, family } = await this.save(dto)
    // Only once it is safely stored.
    this.sms.rsvpReceived({ name: dto.name, phone: dto.phone, attending: dto.attending, family, code })
    return { code }
  }

  private async save(dto: CreateRsvpDto): Promise<{ code: string | null; family: string }> {
    try {
      return await this.dataSource.transaction(async (m) => {
        // Once every ticket is claimed, RSVPs close completely, declines included.
        const [{ closed }] = await m.query(
          `SELECT EXISTS (SELECT 1 FROM tickets) AND NOT EXISTS (SELECT 1 FROM tickets WHERE NOT claimed) AS closed`,
        )
        if (closed) throw new ConflictException(CLOSED)
        if (await m.exists(Rsvp, { where: { phone: dto.phone } })) throw new ConflictException(ALREADY)
        const family = await m.findOne(Family, { where: { id: dto.familyId } })
        if (!family) throw new BadRequestException('Please select a family.')

        let ticket: { id: number; code: string } | null = null
        if (dto.attending) {
          // Claim the lowest-numbered free ticket. SKIP LOCKED lets two guests
          // RSVP at the same moment without getting the same ticket.
          const [rows] = await m.query(
            `UPDATE tickets SET claimed = true, guest_name = $2, updated_at = now()
             WHERE id = (SELECT id FROM tickets WHERE family_id = $1 AND NOT claimed
                         ORDER BY number LIMIT 1 FOR UPDATE SKIP LOCKED)
             RETURNING id, code`,
            [family.id, dto.name],
          )
          ticket = rows[0] ?? null
          if (!ticket) throw new ConflictException(`Sorry, all places for the ${family.name} family have been taken.`)
        }

        await m.insert(Rsvp, {
          name: dto.name,
          email: dto.email ?? null,
          phone: dto.phone,
          familyId: family.id,
          attending: dto.attending,
          ticketId: ticket?.id ?? null,
        })
        return { code: ticket?.code ?? null, family: family.name }
      })
    } catch (err) {
      // Same phone number sent twice at once: the unique index catches the second.
      if (err instanceof QueryFailedError && (err.driverError as { code?: string })?.code === '23505') {
        throw new ConflictException(ALREADY)
      }
      throw err
    }
  }

  /** Every RSVP, newest first, for the admin page. */
  async list(): Promise<RsvpResponse[]> {
    const rows = await this.rsvps.find({ relations: { family: true, ticket: true }, order: { createdAt: 'DESC' } })
    return rows.map(RsvpResponse.from)
  }
}
