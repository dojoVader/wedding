import { Check, Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm'

/** The SuperTextNG account and what to send, set on the admin SMS page. Only ever one row (id 1). */
@Entity('sms_settings')
@Check('"id" = 1')
export class SmsSettings {
  @PrimaryColumn({ type: 'int' })
  id!: number

  @Column({ length: 100 })
  username!: string

  // Kept as typed, because SuperTextNG needs the password itself with every request.
  // It is never sent back to the browser.
  @Column({ length: 200 })
  password!: string

  // The name shown as the sender.
  @Column({ length: 11 })
  sender!: string

  // Who is told about each new RSVP, e.g. 2348021234567.
  @Column({ name: 'notify_numbers', type: 'text', array: true })
  notifyNumbers!: string[]

  // Also text guests who accept their entry code.
  @Column({ name: 'text_guests' })
  textGuests!: boolean

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date
}
