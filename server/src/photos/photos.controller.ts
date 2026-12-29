import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common'
import { FileFieldsInterceptor } from '@nestjs/platform-express'
import { Throttle, ThrottlerGuard } from '@nestjs/throttler'
import { AdminGuard } from '../admin/admin.guard.js'
import { MAX_PHOTO_BYTES, PhotosService, type PhotoSize } from './photos.service.js'

type Files = Partial<Record<'photo' | 'thumb', { buffer: Buffer }[]>>

/** Used by the "Add your photos" section of the homepage. One photo per request. */
@Controller('photos')
export class PhotosController {
  constructor(private readonly photos: PhotosService) {}

  // High, because guests at the venue may all share one Wi-Fi address.
  @Post()
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 300, ttl: 60_000 } })
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'photo', maxCount: 1 }, { name: 'thumb', maxCount: 1 }], {
      limits: { fileSize: MAX_PHOTO_BYTES, files: 2, fields: 0 },
    }),
  )
  create(@UploadedFiles() files?: Files) {
    return this.photos.create(files?.photo?.[0]?.buffer, files?.thumb?.[0]?.buffer)
  }
}

@Controller('admin/photos')
@UseGuards(AdminGuard)
export class AdminPhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Get()
  list() {
    return this.photos.list()
  }

  @Get(':id/full')
  @Header('Cache-Control', 'private, max-age=86400')
  full(@Param('id', ParseUUIDPipe) id: string) {
    return this.send(id, 'full')
  }

  @Get(':id/thumb')
  @Header('Cache-Control', 'private, max-age=86400')
  thumb(@Param('id', ParseUUIDPipe) id: string) {
    return this.send(id, 'thumb')
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.photos.remove(id)
  }

  private async send(id: string, size: PhotoSize) {
    const data = await this.photos.file(id, size)
    return new StreamableFile(data, { type: 'image/jpeg', disposition: 'inline', length: data.length })
  }
}
