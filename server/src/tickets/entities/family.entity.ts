import { Check, Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn, type Relation } from 'typeorm'
import type { Ticket } from './ticket.entity.js'

@Entity('families')
@Check('"ticket_count" >= 1')
export class Family {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ length: 100 })
  name!: string

  // Number of tickets this family was given (no upper limit).
  @Column({ name: 'ticket_count', type: 'int' })
  ticketCount!: number

  // First 3 letters of the family name, used at the start of every ticket code.
  @Column({ type: 'char', length: 3 })
  prefix!: string

  // Every ticket tied to this family. Entities are named as strings here and in
  // the other files to avoid circular imports between them.
  @OneToMany('Ticket', 'family')
  tickets!: Relation<Ticket[]>

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date
}
