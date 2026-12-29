import { CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm'

/** A photo sent in by a guest. Its files are named after the id (see PhotosService). */
@Entity('guest_photos')
export class GuestPhoto {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date
}
