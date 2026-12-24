import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

export const ASOEBI_COOKIE = 'asoebi_access'
export const ASOEBI_ACCESS_TTL_MS = 30 * 24 * 60 * 60 * 1000

const sha256 = (s: string) => createHash('sha256').update(s).digest()

/**
 * The Groomsmen and Bridesmaid Aso Ebi pages share one guest password (ASOEBI_PASSWORD). A correct password earns
 * a cookie holding its expiry time, signed with the password, so nothing is stored and
 * changing the password locks everyone out again.
 */
@Injectable()
export class AsoebiAccessService {
  private readonly password: string

  constructor(config: ConfigService) {
    // Required by validateEnv, so the server never starts without it.
    this.password = config.getOrThrow<string>('ASOEBI_PASSWORD')
  }

  /** Returns a new access token, or null if the password is wrong. */
  unlock(password: string): string | null {
    // Hashed so the comparison is fixed-length and constant-time.
    if (!timingSafeEqual(sha256(password), sha256(this.password))) return null
    const expires = String(Date.now() + ASOEBI_ACCESS_TTL_MS)
    return `${expires}.${this.sign(expires)}`
  }

  isValid(token: unknown): boolean {
    if (typeof token !== 'string') return false
    const [expires, signature = ''] = token.split('.')
    return timingSafeEqual(sha256(signature), sha256(this.sign(expires))) && Number(expires) > Date.now()
  }

  private sign(expires: string) {
    return createHmac('sha256', this.password).update(`${ASOEBI_COOKIE}:${expires}`).digest('base64url')
  }
}
