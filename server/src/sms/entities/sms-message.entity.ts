import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm'

/**
 * unconfirmed: no answer from KudiSMS (yet), so it may or may not have gone out.
 * failed: KudiSMS refused it. sent: KudiSMS accepted it.
 * delivered / undelivered: reported later by the network, through the webhook.
 * `error` explains anything that went wrong.
 */
export type SmsStatus = 'unconfirmed' | 'failed' | 'sent' | 'delivered' | 'undelivered'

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

  // KudiSMS's id for the message; its delivery reports quote it.
  @Index()
  @Column({ type: 'varchar', length: 64, nullable: true })
  reference!: string | null

  // Credit KudiSMS charged.
  @Column({ type: 'double precision', nullable: true })
  cost!: number | null

  @Column({ type: 'varchar', length: 200, nullable: true })
  error!: string | null

  // When the network's delivery report came in.
  @Column({ name: 'reported_at', type: 'timestamptz', nullable: true })
  reportedAt!: Date | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date
}
