import { Check, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm'
import type { AsoebiForm, AsoebiItemId } from '../catalogue.js'

/** One line of an order, priced by the server when the order is placed. */
export interface AsoebiOrderItem {
  id: AsoebiItemId
  title: string
  qty: number
  price: number
}

export type AsoebiOrderStatus = 'new' | 'confirmed' | 'delivered'

/** An Aso Ebi order from the Aso Ebi page, with its proof of payment file. */
@Entity('asoebi_orders')
@Check('asoebi_orders_items_check', `jsonb_typeof(items) = 'array' AND jsonb_array_length(items) > 0`)
@Check('asoebi_orders_total_check', 'total > 0')
@Check('asoebi_orders_form_check', `form IN ('guest', 'men', 'women')`)
@Check('asoebi_orders_status_check', `status IN ('new', 'confirmed', 'delivered')`)
export class AsoebiOrder {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date

  // Which form it came from: everyone's, the groomsmen's (men) or the bridesmaids' (women).
  @Column({ length: 20, default: 'guest' })
  form!: AsoebiForm

  @Column({ length: 200 })
  name!: string

  // International format, e.g. +2348021234567.
  @Column({ length: 16 })
  phone!: string

  @Column({ type: 'varchar', length: 254, nullable: true })
  email!: string | null

  @Column({ name: 'delivery_address', type: 'varchar', length: 1000, nullable: true })
  deliveryAddress!: string | null

  @Column({ type: 'jsonb' })
  items!: AsoebiOrderItem[]

  // In naira.
  @Column()
  total!: number

  // File name of the proof of payment in the uploads folder, e.g. <id>.pdf
  @Column({ name: 'proof_path', length: 100 })
  proofPath!: string

  @Column({ name: 'proof_type', length: 40 })
  proofType!: string

  // For the coordinators.
  @Column({ length: 20, default: 'new' })
  status!: AsoebiOrderStatus
}
