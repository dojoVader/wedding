import { Transform, Type } from 'class-transformer'
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'

export const TICKET_STATUSES = ['all', 'claimed', 'free'] as const
export type TicketStatus = (typeof TICKET_STATUSES)[number]

/** ?page=2&limit=100&status=claimed&q=ada on a family's ticket list. */
export class ListTicketsQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be a whole number.' })
  @Min(1, { message: 'page must be at least 1.' })
  page: number = 1

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be a whole number.' })
  @Min(1, { message: 'limit must be between 1 and 500.' })
  @Max(500, { message: 'limit must be between 1 and 500.' })
  limit: number = 100

  @IsOptional()
  @IsIn(TICKET_STATUSES, { message: 'status must be all, claimed or free.' })
  status: TicketStatus = 'all'

  /** Part of a ticket code or guest name. Blank means no search. */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'q must be text.' })
  @MaxLength(100, { message: 'The search can be at most 100 characters.' })
  q: string = ''
}
