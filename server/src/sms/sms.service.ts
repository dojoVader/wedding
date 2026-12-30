import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, OnModuleDestroy } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { Not, Repository } from 'typeorm'
import { NIGERIAN, SaveSmsSettingsDto, toSmsNumber } from './dto/save-sms-settings.dto.js'
import { SmsMessage } from './entities/sms-message.entity.js'
import { SmsSettings } from './entities/sms-settings.entity.js'
import { getBalance, readDeliveryReport, registerCallback, sendSms, type SendResult } from './kudisms.js'

const PAGE_SIZE = 50
const DEFAULT_SENDER = 'AAWedding'
const NOT_SET_UP = 'Please save your KudiSMS token first.'

type Account = SmsSettings & { token: string }

export interface RsvpNews {
  name: string
  phone: string
  family: string
  attending: boolean
  code: string | null
}

// Accents make a text cost more (70 characters per page instead of 160), so drop them.
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim()

// KudiSMS refused this text when it said "confirmed" and "entry code" (error 104, blocked
// word). It doesn't say which word it was, so "code" is avoided in every text.
const guestText = (pass: string) =>
  `Your RSVP for Adeyinka & Aderemi's wedding on 27 March 2027 is received. Your entry pass: ${pass}. Please bring it with you.`

function sameSecret(a: string, b: string) {
  const [x, y] = [Buffer.from(a), Buffer.from(b)]
  return x.length === y.length && timingSafeEqual(x, y)
}

@Injectable()
export class SmsService implements OnModuleDestroy {
  private readonly logger = new Logger(SmsService.name)
  private readonly working = new Set<Promise<unknown>>()

  constructor(
    @InjectRepository(SmsSettings) private readonly settings: Repository<SmsSettings>,
    @InjectRepository(SmsMessage) private readonly messages: Repository<SmsMessage>,
  ) {}

  /** The settings for the admin page. The token itself stays on the server. */
  async getSettings() {
    const s = await this.settings.findOneBy({ id: 1 })
    return {
      hasToken: !!s?.token,
      sender: s?.sender ?? DEFAULT_SENDER,
      senderType: s?.senderType ?? 'promotional',
      notifyNumbers: s?.notifyNumbers ?? [],
      textGuests: s?.textGuests ?? false,
      deliveryReports: s?.webhookSite ?? null,
    }
  }

  async saveSettings({ token, ...dto }: SaveSmsSettingsDto) {
    const saved = await this.settings.findOneBy({ id: 1 })
    if (!token && !saved?.token) throw new BadRequestException('Please enter your KudiSMS token.')
    await this.settings.save({
      id: 1,
      ...dto,
      token: token || saved!.token,
      // Another token may be another account, which doesn't know our address yet.
      ...(token && token !== saved?.token && { webhookSite: null }),
    })
    return this.getSettings()
  }

  async balance() {
    const { token } = await this.account()
    return { balance: await this.orConflict(getBalance(token)) }
  }

  /** Asks KudiSMS to report deliveries to this website. */
  async enableDeliveryReports(site: string) {
    const { token, webhookSecret } = await this.account()
    const secret = webhookSecret ?? randomBytes(24).toString('hex')
    // Saved first, in case KudiSMS tries the address straight away.
    await this.settings.update({ id: 1 }, { webhookSecret: secret })
    const { origin } = new URL(site)
    await this.orConflict(registerCallback(token, `${origin}/api/sms/webhook/${secret}`))
    await this.settings.update({ id: 1 }, { webhookSite: origin })
    return this.getSettings()
  }

  /** Handles what KudiSMS posts to the webhook. */
  async deliveryReport(secret: string, body: unknown): Promise<void> {
    const s = await this.settings.findOneBy({ id: 1 })
    if (!s?.webhookSecret || !sameSecret(secret, s.webhookSecret)) throw new NotFoundException()
    const report = typeof body === 'string' ? readDeliveryReport(body) : null
    if (!report) return this.logger.warn('Ignored a KudiSMS report that is not about an SMS.')

    // Never undo "delivered" if reports arrive twice or out of order.
    const { reference, status, error } = report
    const update = () =>
      this.messages.update({ reference, status: Not('delivered') }, { status, error, reportedAt: new Date() })
    if ((await update()).affected) return
    // The report can beat us to saving the reference, so let any sending finish first.
    await Promise.allSettled(this.working)
    await update()
  }

  /** One page of the message log, newest first. */
  async log(page: number) {
    const [items, total] = await this.messages.findAndCount({
      select: { id: true, destination: true, message: true, status: true, cost: true, error: true, createdAt: true, reportedAt: true },
      order: { id: 'DESC' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    })
    return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) }
  }

  /** Texts the saved numbers what guests get, with a made-up pass, so its wording is tested too. */
  async sendTest() {
    const s = await this.account()
    if (!s.notifyNumbers.length) throw new ConflictException('Please save a phone number to text first.')
    const results: { destination: string; status: string; error: string | null }[] = []
    for (const to of s.notifyNumbers) {
      const { destination, status, error } = await this.send(s, to, guestText('TEST-01-ABCD'))
      results.push({ destination, status, error })
    }
    return results
  }

  /**
   * Texts the news of an RSVP in the background: the guest doesn't wait for it, and
   * a problem with SMS never affects their RSVP. Does nothing until SMS is set up.
   */
  rsvpReceived(news: RsvpNews) {
    void this.track(
      this.textRsvp(news).catch((err: Error) => this.logger.error(`Could not text about an RSVP: ${err.message}`)),
    )
  }

  /** Lets texts being sent finish before the server stops. */
  async onModuleDestroy() {
    await Promise.allSettled(this.working)
  }

  private async textRsvp({ name, phone, family, attending, code }: RsvpNews) {
    const s = await this.settings.findOneBy({ id: 1 })
    if (!s?.token) return
    const account = s as Account
    // Shortened so it normally fits in one text.
    const who = `${plain(name).slice(0, 40).trim()} (${phone})`
    const answer = attending ? `accepts. Pass: ${code}` : 'declines.'
    const notice = `New RSVP: ${who}, ${plain(family).slice(0, 40).trim()} family, ${answer}`
    const jobs = s.notifyNumbers.map((to) => this.send(account, to, notice))
    // No guest-typed text in this one: anyone can enter any phone number in the form.
    if (s.textGuests && code) {
      jobs.push(this.send(account, toSmsNumber(phone), guestText(code)))
    }
    await Promise.all(jobs)
  }

  private send(s: Account, destination: string, message: string): Promise<SmsMessage> {
    return this.track(this.sendAndLog(s, destination, message))
  }

  // Logged before sending, so a text is never sent without a trace.
  private async sendAndLog(s: Account, destination: string, message: string): Promise<SmsMessage> {
    const row = await this.messages.save(this.messages.create({ destination, message }))
    const result: SendResult = NIGERIAN.test(destination)
      ? await sendSms(s, destination, message)
      : { status: 'failed', reference: null, cost: null, error: 'Not sent: only Nigerian mobile numbers can be texted.' }
    return this.messages.save(Object.assign(row, result))
  }

  private track<T>(job: Promise<T>): Promise<T> {
    this.working.add(job)
    const done = () => this.working.delete(job)
    job.then(done, done)
    return job
  }

  private async account(): Promise<Account> {
    const s = await this.settings.findOneBy({ id: 1 })
    if (!s?.token) throw new ConflictException(NOT_SET_UP)
    return s as Account
  }

  private async orConflict<T>(request: Promise<T>): Promise<T> {
    try {
      return await request
    } catch (err) {
      throw new ConflictException((err as Error).message)
    }
  }
}
