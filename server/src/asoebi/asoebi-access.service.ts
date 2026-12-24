import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { PartyForm } from './catalogue.js'

export const ASOEBI_ACCESS_TTL_MS = 30 * 24 * 60 * 60 * 1000

/** Each form has its own cookie, so someone with both passwords can keep both open. */
export const asoebiCookie = (form: PartyForm) => `asoebi_access_${form}`

const sha256 = (s: string) => createHash('sha256').update(s).digest()

/**
 * The groomsmen and bridesmaid forms each have their own password. A correct one earns a
 * cookie for that form, holding its expiry time and signed with the password, so nothing
 * is stored and changing a password locks that form again for everyone.
 */
@Injectable()
export class AsoebiAccessService {
  private readonly passwords: Record<PartyForm, string>

  constructor(config: ConfigService) {
    // Required by validateEnv, so the server never starts without them.
    this.passwords = {
      men: config.getOrThrow<string>('ASOEBI_GROOMSMEN_PASSWORD'),
      women: config.getOrThrow<string>('ASOEBI_BRIDESMAID_PASSWORD'),
    }
  }

  /** Returns a new access token for the form, or null if the password is wrong. */
  unlock(form: PartyForm, password: string): string | null {
    // Hashed so the comparison is fixed-length and constant-time.
    if (!timingSafeEqual(sha256(password), sha256(this.passwords[form]))) return null
    const expires = String(Date.now() + ASOEBI_ACCESS_TTL_MS)
    return `${expires}.${this.sign(form, expires)}`
  }

  /** Whether the request's cookies open this form. */
  isOpen(form: PartyForm, cookies: Record<string, unknown> | undefined): boolean {
    const token = cookies?.[asoebiCookie(form)]
    if (typeof token !== 'string') return false
    const [expires, signature = ''] = token.split('.')
    return timingSafeEqual(sha256(signature), sha256(this.sign(form, expires))) && Number(expires) > Date.now()
  }

  // The form is part of what is signed, so one form's cookie never opens the other.
  private sign(form: PartyForm, expires: string) {
    return createHmac('sha256', this.passwords[form]).update(`${asoebiCookie(form)}:${expires}`).digest('base64url')
  }
}
