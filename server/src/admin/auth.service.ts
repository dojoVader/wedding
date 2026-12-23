import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { ConfigService } from '@nestjs/config'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { LessThan, MoreThan, Repository } from 'typeorm'
import { Session } from './entities/session.entity.js'

export const SESSION_COOKIE = 'admin_session'
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000

const sha256 = (s: string) => createHash('sha256').update(s).digest()
const tokenHash = (token: string) => sha256(token).toString('hex')

// Checks the admin's credentials (ADMIN_USERNAME / ADMIN_PASSWORD, from ConfigService)
// and keeps signed-in sessions in the database, so they survive server restarts.
@Injectable()
export class AuthService {
  // Hashed so comparisons are fixed-length and constant-time.
  private readonly username: Buffer
  private readonly password: Buffer

  constructor(
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
    config: ConfigService,
  ) {
    // Both are required by validateEnv, so the server never starts without them.
    this.username = sha256(config.getOrThrow<string>('ADMIN_USERNAME'))
    this.password = sha256(config.getOrThrow<string>('ADMIN_PASSWORD'))
  }

  /** Returns a new session token, or null if the credentials are wrong. */
  async login(username: string, password: string): Promise<string | null> {
    // Check both before answering, so timing doesn't reveal a correct username.
    const userOk = timingSafeEqual(sha256(username), this.username)
    const passOk = timingSafeEqual(sha256(password), this.password)
    if (!(userOk && passOk)) return null

    await this.sessions.delete({ expiresAt: LessThan(new Date()) })
    const token = randomBytes(32).toString('base64url')
    await this.sessions.insert({ tokenHash: tokenHash(token), expiresAt: new Date(Date.now() + SESSION_TTL_MS) })
    return token
  }

  async logout(token: string | undefined) {
    if (token) await this.sessions.delete({ tokenHash: tokenHash(token) })
  }

  async isValid(token: string | undefined): Promise<boolean> {
    if (!token) return false
    return this.sessions.exists({ where: { tokenHash: tokenHash(token), expiresAt: MoreThan(new Date()) } })
  }

  /** For tests: make a session expire now. */
  async expire(token: string) {
    await this.sessions.update({ tokenHash: tokenHash(token) }, { expiresAt: new Date(Date.now() - 1000) })
  }
}
