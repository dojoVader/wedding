import { Check, Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm'
import type { SenderType } from '../kudisms.js'

/** The KudiSMS account and what to send, set on the admin SMS page. Only ever one row (id 1). */
@Entity('sms_settings')
@Check('"id" = 1')
export class SmsSettings {
  @PrimaryColumn({ type: 'int' })
  id!: number

  // The API key. Kept as it is, because KudiSMS needs it with every request, but never
  // sent back to the browser. Nothing is sent until there is one.
  @Column({ type: 'varchar', length: 255, nullable: true })
  token!: string | null

  // The sender ID approved by KudiSMS, shown as the sender.
  @Column({ length: 11 })
  sender!: string

  @Column({ name: 'sender_type', type: 'varchar', length: 12, default: 'promotional' })
  senderType!: SenderType

  // Who is told about each new RSVP, e.g. 2348021234567.
  @Column({ name: 'notify_numbers', type: 'text', array: true })
  notifyNumbers!: string[]

  // Also text guests who accept their entry code.
  @Column({ name: 'text_guests' })
  textGuests!: boolean

  // Last part of the address KudiSMS reports deliveries to. It doesn't sign its
  // reports, so knowing this is what proves they are real.
  @Column({ name: 'webhook_secret', type: 'varchar', length: 64, nullable: true })
  webhookSecret!: string | null

  // The website address deliveries are reported to; empty until that is turned on.
  @Column({ name: 'webhook_site', type: 'varchar', length: 255, nullable: true })
  webhookSite!: string | null

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date
}
