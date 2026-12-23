import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm'

/** A signed-in admin. Only a hash of the cookie's token is stored. */
@Entity('admin_sessions')
export class Session {
  @PrimaryColumn({ name: 'token_hash', type: 'char', length: 64 })
  tokenHash!: string

  @Index()
  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date
}
