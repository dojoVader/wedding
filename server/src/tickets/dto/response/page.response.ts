import { TicketResponse } from './family.response.js'

/** One page of a family's tickets. */
export class TicketPageResponse {
  items!: TicketResponse[]
  /** Tickets matching the filter, across all pages. */
  total!: number
  page!: number
  limit!: number
  /** Number of pages; at least 1, so an empty list is "page 1 of 1". */
  pages!: number
}
