import { IsIn } from 'class-validator'
import type { AsoebiOrderStatus } from '../../entities/asoebi-order.entity.js'

export const STATUSES: AsoebiOrderStatus[] = ['new', 'confirmed', 'delivered']

export class UpdateAsoebiOrderDto {
  @IsIn(STATUSES, { message: 'Status must be new, confirmed or delivered.' })
  status!: AsoebiOrderStatus
}
