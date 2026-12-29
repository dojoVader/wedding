import { BadRequestException, ForbiddenException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectRepository } from '@nestjs/typeorm'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { Repository } from 'typeorm'
import { detectProofType } from '../asoebi/proof-file.js'
import { GuestPhoto } from './entities/guest-photo.entity.js'

/** The page shrinks photos before sending them (usually 1 to 3 MB), so this is generous. */
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024
const MAX_THUMB_BYTES = 512 * 1024
/** Anyone can upload, so this stops the server's disk from being filled. */
const DEFAULT_MAX_PHOTOS = 3000

export type PhotoSize = 'full' | 'thumb'

@Injectable()
export class PhotosService implements OnModuleInit {
  private readonly dir: string
  private readonly maxPhotos: number

  constructor(
    @InjectRepository(GuestPhoto) private readonly photos: Repository<GuestPhoto>,
    config: ConfigService,
  ) {
    // Private, like the proofs of payment: only signed-in admins can open them.
    this.dir = join(resolve(config.get<string>('UPLOADS_DIR') || 'uploads'), 'photos')
    this.maxPhotos = Number(config.get<string>('MAX_GUEST_PHOTOS')) || DEFAULT_MAX_PHOTOS
  }

  async onModuleInit() {
    await mkdir(this.dir, { recursive: true })
  }

  /** Saves a photo and its thumbnail, both made as JPEGs by the guest's browser. */
  async create(photo: Buffer | undefined, thumb: Buffer | undefined): Promise<void> {
    if (!photo?.length || !thumb?.length) throw new BadRequestException('Please choose a photo.')
    if (detectProofType(photo)?.ext !== 'jpg' || detectProofType(thumb)?.ext !== 'jpg' || thumb.length > MAX_THUMB_BYTES)
      throw new BadRequestException('This file isn’t a photo we can use.')
    if ((await this.photos.count()) >= this.maxPhotos)
      throw new ForbiddenException('Thank you, but the album is full.')

    const id = randomUUID()
    try {
      await writeFile(this.path(id, 'full'), photo, { flag: 'wx' })
      await writeFile(this.path(id, 'thumb'), thumb, { flag: 'wx' })
      await this.photos.insert({ id })
    } catch (err) {
      await this.removeFiles(id)
      throw err
    }
  }

  /** Newest first. */
  list(): Promise<GuestPhoto[]> {
    return this.photos.find({ order: { createdAt: 'DESC', id: 'ASC' } })
  }

  async file(id: string, size: PhotoSize): Promise<Buffer> {
    if (!(await this.photos.existsBy({ id }))) throw new NotFoundException('Photo not found.')
    try {
      return await readFile(this.path(id, size))
    } catch {
      throw new NotFoundException('The photo file is missing.')
    }
  }

  async remove(id: string): Promise<void> {
    const { affected } = await this.photos.delete({ id })
    if (!affected) throw new NotFoundException('Photo not found.')
    await this.removeFiles(id)
  }

  private path(id: string, size: PhotoSize) {
    return join(this.dir, size === 'thumb' ? `${id}-thumb.jpg` : `${id}.jpg`)
  }

  private async removeFiles(id: string) {
    for (const size of ['full', 'thumb'] as const) await unlink(this.path(id, size)).catch(() => {})
  }
}
