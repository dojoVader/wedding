import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm'

/**
 * sent: SuperTextNG accepted it. failed: it refused, and `error` says why.
 * unconfirmed: no answer (yet), so it may or may not have gone out.
 */
export type SmsStatus = 'sent' | 'failed' | 'unconfirmed'

/** One text message sent, or tried, for the admin message log. */
@Entity('sms_messages')
export class SmsMessage {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ length: 16 })
  destination!: string

  @Column({ type: 'text' })
  message!: string

  @Column({ type: 'varchar', length: 12, default: 'unconfirmed' })
  status!: SmsStatus

  // SMS units SuperTextNG charged.
  @Column({ type: 'double precision', nullable: true })
  units!: number | null

  @Column({ type: 'varchar', length: 200, nullable: true })
  error!: string | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date
}
