import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { Throttle, ThrottlerGuard } from '@nestjs/throttler'
import { AdminGuard } from '../admin/admin.guard.js'
import { AsoebiService } from './asoebi.service.js'
import { MAX_PROOF_BYTES } from './catalogue.js'
import { CreateAsoebiOrderDto } from './dto/request/create-asoebi-order.dto.js'
import { UpdateAsoebiOrderDto } from './dto/request/update-asoebi-order.dto.js'
import type { UploadedProof } from './proof-file.js'

/** Used by the Aso Ebi page. */
@Controller('asoebi')
export class AsoebiController {
  constructor(private readonly asoebi: AsoebiService) {}

  @Post('orders')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('proof', { limits: { fileSize: MAX_PROOF_BYTES, files: 1, fields: 10 } }))
  create(@Body() dto: CreateAsoebiOrderDto, @UploadedFile() proof?: UploadedProof) {
    return this.asoebi.create(dto, proof)
  }
}

@Controller('admin/asoebi')
@UseGuards(AdminGuard)
export class AdminAsoebiController {
  constructor(private readonly asoebi: AsoebiService) {}

  @Get('orders')
  list() {
    return this.asoebi.list()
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
