import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm'
import type { Family } from './family.entity.js'
import type { Ticket } from './ticket.entity.js'

/** One RSVP from the homepage form. Guests who accept get one of their family's tickets. */
@Entity('rsvps')
export class Rsvp {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ length: 100 })
  name!: string

  @Column({ type: 'varchar', length: 254, nullable: true })
  email!: string | null

  // International format, e.g. +2348021234567. One RSVP per phone number.
  @Column({ length: 16, unique: true })
  phone!: string

  @Column({ name: 'family_id' })
  familyId!: number

  @ManyToOne('Family', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'family_id' })
  family!: Relation<Family>

  @Column()
  attending!: boolean

  // The ticket this guest claimed; empty for guests who declined. The one-to-one
  // link below already makes it unique.
  @Column({ name: 'ticket_id', type: 'int', nullable: true })
  ticketId!: number | null

  @OneToOne('Ticket', { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'ticket_id' })
  ticket!: Relation<Ticket> | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date
}
