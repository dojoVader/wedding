import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
  UnauthorizedException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { Throttle, ThrottlerGuard } from '@nestjs/throttler'
import type { Request, Response } from 'express'
import { AdminGuard } from '../admin/admin.guard.js'
import { ASOEBI_ACCESS_TTL_MS, AsoebiAccessService, asoebiCookie } from './asoebi-access.service.js'
import { AsoebiService } from './asoebi.service.js'
import { ASOEBI_FORM_IDS, type AsoebiForm, MAX_PROOF_BYTES, PARTY_FORMS, type PartyForm } from './catalogue.js'
import { CreateAsoebiOrderDto } from './dto/request/create-asoebi-order.dto.js'
import { UpdateAsoebiOrderDto } from './dto/request/update-asoebi-order.dto.js'
import type { UploadedProof } from './proof-file.js'

/** Used by the Aso Ebi page. */
@Controller('asoebi')
export class AsoebiController {
  constructor(
    private readonly asoebi: AsoebiService,
    private readonly access: AsoebiAccessService,
  ) {}

  /** Which of the password-protected forms this visitor has already opened. */
  @Get('access')
  status(@Req() req: Request) {
    return { men: this.access.isOpen('men', req.cookies), women: this.access.isOpen('women', req.cookies) }
  }

  @Post('access')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  unlock(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { form, password } = (body ?? {}) as Record<string, unknown>
    if (form !== 'men' && form !== 'women') throw new BadRequestException('Please refresh the page and try again.')
    const token = typeof password === 'string' ? this.access.unlock(form, password) : null
    if (!token) throw new UnauthorizedException('Incorrect password.')
    res.cookie(asoebiCookie(form), token, {
      path: '/api/asoebi',
      httpOnly: true,
      sameSite: 'strict',
      secure: req.secure,
      maxAge: ASOEBI_ACCESS_TTL_MS,
    })
  }

  /** The groomsmen's or bridesmaids' form: its items, prices and where to pay. */
  @Get('forms/:form')
  @Header('Cache-Control', 'no-store')
  form(@Param('form', new ParseEnumPipe(Object.keys(PARTY_FORMS))) form: PartyForm, @Req() req: Request) {
    if (!this.access.isOpen(form, req.cookies)) throw new UnauthorizedException('Please enter the password.')
    return PARTY_FORMS[form]
  }

  @Post('orders')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('proof', { limits: { fileSize: MAX_PROOF_BYTES, files: 1, fields: 10 } }))
  create(@Body() dto: CreateAsoebiOrderDto, @Req() req: Request, @UploadedFile() proof?: UploadedProof) {
    if (dto.form !== 'guest' && !this.access.isOpen(dto.form, req.cookies))
      throw new UnauthorizedException('Please refresh the page and enter the password again.')
    return this.asoebi.create(dto, proof)
  }
}

@Controller('admin/asoebi')
@UseGuards(AdminGuard)
export class AdminAsoebiController {
  constructor(private readonly asoebi: AsoebiService) {}

  @Get('orders')
  list(@Query('form', new ParseEnumPipe(ASOEBI_FORM_IDS, { optional: true })) form?: AsoebiForm) {
    return this.asoebi.list(form)
  }

  /** The proof of payment, shown in the browser (image or PDF). */
  @Get('orders/:id/proof')
  async proof(@Param('id', ParseUUIDPipe) id: string) {
    const file = await this.asoebi.proof(id)
    return new StreamableFile(file.data, {
      type: file.type,
      disposition: `inline; filename="${file.name}"`,
      length: file.data.length,
    })
  }

  @Patch('orders/:id')
  setStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAsoebiOrderDto) {
    return this.asoebi.setStatus(id, dto.status)
  }

  @Delete('orders/:id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.asoebi.remove(id)
  }
}
