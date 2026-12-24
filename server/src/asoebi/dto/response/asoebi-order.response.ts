import type { AsoebiForm } from '../../catalogue.js'
import type { AsoebiOrder, AsoebiOrderItem, AsoebiOrderStatus } from '../../entities/asoebi-order.entity.js'

/** What a guest gets back after ordering: the order as priced by the server. */
export class AsoebiOrderResultResponse {
  id!: string
  items!: AsoebiOrderItem[]
  total!: number

  static from(o: AsoebiOrder): AsoebiOrderResultResponse {
    return { id: o.id, items: o.items, total: o.total }
  }
}

/** An order in the admin list. */
export class AsoebiOrderResponse {
  id!: string
  createdAt!: Date
  form!: AsoebiForm
  name!: string
  phone!: string
  email!: string | null
  deliveryAddress!: string | null
  items!: AsoebiOrderItem[]
  total!: number
  status!: AsoebiOrderStatus
  proofType!: string

  static from(o: AsoebiOrder): AsoebiOrderResponse {
    return {
      id: o.id,
      createdAt: o.createdAt,
      form: o.form,
      name: o.name,
      phone: o.phone,
      email: o.email,
      deliveryAddress: o.deliveryAddress,
      items: o.items,
      total: o.total,
      status: o.status,
      proofType: o.proofType,
    }
  }
}
