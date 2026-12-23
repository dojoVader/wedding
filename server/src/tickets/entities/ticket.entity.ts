import {
  Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn,
  type Relation,
} from 'typeorm'
import type { Family } from './family.entity.js'

@Entity('tickets')
// A family can't have two tickets with the same number.
@Unique(['familyId', 'number'])
@Check('"number" >= 1')
export class Ticket {
  @PrimaryGeneratedColumn()
  id!: number

  // The family this ticket belongs to.
  @Index()
  @Column({ name: 'family_id' })
  familyId!: number

  @ManyToOne('Family', 'tickets', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'family_id' })
  family!: Relation<Family>

  // Position within the family: 1 .. ticketCount  ("2 of 4").
  @Column({ type: 'int' })
  number!: number

  // e.g. OKA-02-7KQ2 — unique across all families.
  @Column({ length: 32, unique: true })
  code!: string

  // Filled in when a guest claims the ticket (RSVP).
  @Column({ name: 'guest_name', type: 'varchar', length: 100, nullable: true })
  guestName!: string | null

  @Column({ default: false })
  claimed!: boolean

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date
}
