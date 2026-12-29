import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common'
import { Throttle, ThrottlerGuard } from '@nestjs/throttler'
import { AdminGuard } from '../admin/admin.guard.js'
import { CreateFamilyDto } from './dto/request/create-family.dto.js'
import { CreateRsvpDto } from './dto/request/create-rsvp.dto.js'
import { ListTicketsQuery } from './dto/request/list-tickets.query.js'
import { RenameFamilyDto } from './dto/request/rename-family.dto.js'
import { RsvpService } from './rsvp.service.js'
import { TicketsService } from './tickets.service.js'

/** Used by the RSVP form on the homepage. */
@Controller()
export class RsvpController {
  constructor(
    private readonly rsvps: RsvpService,
    private readonly tickets: TicketsService,
  ) {}

  /** The families guests can pick from (names only). */
  @Get('families')
  listFamilies() {
    return this.tickets.publicFamilies()
  }

  @Post('rsvp')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  submit(@Body() dto: CreateRsvpDto) {
    return this.rsvps.submit(dto)
  }
}

/** Managing families, tickets and RSVPs from the admin page. */
@Controller('admin')
@UseGuards(AdminGuard)
export class AdminTicketsController {
  constructor(
    private readonly tickets: TicketsService,
    private readonly rsvps: RsvpService,
  ) {}

  @Get('families')
  listFamilies() {
    return this.tickets.listFamilies()
  }

  @Post('families')
  createFamily(@Body() dto: CreateFamilyDto) {
    return this.tickets.createFamilyWithTickets(dto)
  }

  /** A family with its claimed count (no tickets: see the next route). */
  @Get('families/:id')
  async family(@Param('id', ParseIntPipe) id: number) {
    const family = await this.tickets.familySummary(id)
    if (!family) throw new NotFoundException('Family not found.')
    return family
  }

  /** One page of a family's tickets: ?page=1&limit=100&status=all|claimed|free */
  @Get('families/:id/tickets')
  async familyTickets(@Param('id', ParseIntPipe) id: number, @Query() query: ListTicketsQuery) {
    if (!(await this.tickets.familySummary(id))) throw new NotFoundException('Family not found.')
    return this.tickets.listTickets(id, query)
  }

  /** Changes a family's name; see TicketsService.renameFamily. */
  @Patch('families/:id')
  renameFamily(@Param('id', ParseIntPipe) id: number, @Body() dto: RenameFamilyDto) {
    return this.tickets.renameFamily(id, dto.name)
  }

  /** Deletes a family with all its tickets and RSVPs. */
  @Delete('families/:id')
  @HttpCode(204)
  deleteFamily(@Param('id', ParseIntPipe) id: number) {
    return this.tickets.deleteFamily(id)
  }

  /** The guest who claimed a ticket: their RSVP details. */
  @Get('tickets/:id/guest')
  ticketGuest(@Param('id', ParseIntPipe) id: number) {
    return this.tickets.ticketGuest(id)
  }

  /** Deletes one ticket (and its guest's RSVP); see TicketsService.deleteTicket. */
  @Delete('tickets/:id')
  @HttpCode(204)
  deleteTicket(@Param('id', ParseIntPipe) id: number) {
    return this.tickets.deleteTicket(id)
  }

  /** Frees a claimed ticket; see TicketsService.unclaimTicket. */
  @Post('tickets/:id/unclaim')
  @HttpCode(200)
  unclaimTicket(@Param('id', ParseIntPipe) id: number) {
    return this.tickets.unclaimTicket(id)
  }

  @Get('rsvps')
  listRsvps() {
    return this.rsvps.list()
  }
}
