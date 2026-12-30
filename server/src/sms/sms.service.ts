import { BadRequestException, ConflictException, Injectable, Logger, OnModuleDestroy } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { SaveSmsSettingsDto, toSmsNumber } from './dto/save-sms-settings.dto.js'
import { SmsMessage } from './entities/sms-message.entity.js'
import { SmsSettings } from './entities/sms-settings.entity.js'
import { getBalance, sendSms } from './supertextng.js'

const PAGE_SIZE = 50
const DEFAULT_SENDER = 'AAWedding'
const NOT_SET_UP = 'Please save your SuperTextNG username and password first.'

export interface RsvpNews {
  name: string
  phone: string
  family: string
  attending: boolean
  code: string | null
}

// Accents make a text cost more (70 characters per unit instead of 160), so drop them.
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim()

@Injectable()
export class SmsService implements OnModuleDestroy {
  private readonly logger = new Logger(SmsService.name)
  private readonly sending = new Set<Promise<void>>()

  constructor(
    @InjectRepository(SmsSettings) private readonly settings: Repository<SmsSettings>,
    @InjectRepository(SmsMessage) private readonly messages: Repository<SmsMessage>,
  ) {}

  /** The settings for the admin page. The password itself stays on the server. */
  async getSettings() {
    const s = await this.settings.findOneBy({ id: 1 })
    return {
      username: s?.username ?? '',
      hasPassword: !!s,
      sender: s?.sender ?? DEFAULT_SENDER,
      notifyNumbers: s?.notifyNumbers ?? [],
      textGuests: s?.textGuests ?? false,
    }
  }

  async saveSettings({ password, ...dto }: SaveSmsSettingsDto) {
    const saved = await this.settings.findOneBy({ id: 1 })
    if (!password && !saved) throw new BadRequestException('Please enter your SuperTextNG password.')
    await this.settings.save({ id: 1, ...dto, password: password || saved!.password })
    return this.getSettings()
  }

  async balance() {
    const account = await this.account()
    try {
      return { balance: await getBalance(account) }
    } catch (err) {
      throw new ConflictException((err as Error).message)
    }
  }

  /** One page of the message log, newest first. */
  async log(page: number) {
    const [items, total] = await this.messages.findAndCount({
      order: { id: 'DESC' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    })
    return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) }
  }

  /** Texts the saved numbers, to check that everything works. */
  async sendTest() {
    const s = await this.account()
    if (!s.notifyNumbers.length) throw new ConflictException('Please save a phone number to text first.')
    const results: SmsMessage[] = []
    for (const to of s.notifyNumbers) results.push(await this.send(s, to, 'Test message from your wedding website.'))
    return results
  }

  /**
   * Texts the news of an RSVP in the background: the guest doesn't wait for it, and
   * a problem with SMS never affects their RSVP. Does nothing until SMS is set up.
   */
  rsvpReceived(news: RsvpNews) {
    const job = this.textRsvp(news)
      .catch((err: Error) => this.logger.error(`Could not text about an RSVP: ${err.message}`))
      .finally(() => this.sending.delete(job))
    this.sending.add(job)
  }

  /** Lets texts being sent finish before the server stops. */
  async onModuleDestroy() {
    await Promise.all(this.sending)
  }

  private async textRsvp({ name, phone, family, attending, code }: RsvpNews) {
    const s = await this.settings.findOneBy({ id: 1 })
    if (!s) return
    // Shortened so it normally fits in one text.
    const who = `${plain(name).slice(0, 40).trim()} (${phone})`
    const answer = attending ? `accepts. Code: ${code}` : 'declines.'
    const notice = `New RSVP: ${who}, ${plain(family).slice(0, 40).trim()} family, ${answer}`
    const jobs = s.notifyNumbers.map((to) => this.send(s, to, notice))
    // No guest-typed text in this one: anyone can enter any phone number in the form.
    if (s.textGuests && code) {
      const confirmation = `Your RSVP for Adeyinka & Aderemi's wedding on 27 March 2027 is confirmed. Your entry code: ${code}. Please bring it with you.`
      jobs.push(this.send(s, toSmsNumber(phone), confirmation))
    }
    await Promise.all(jobs)
  }

  // Logged before sending, so a text is never sent without a trace.
  private async send(s: SmsSettings, destination: string, message: string): Promise<SmsMessage> {
    const row = await this.messages.save(this.messages.create({ destination, message }))
    return this.messages.save(Object.assign(row, await sendSms(s, s.sender, destination, message)))
  }

  private async account() {
    const s = await this.settings.findOneBy({ id: 1 })
    if (!s) throw new ConflictException(NOT_SET_UP)
    return s
  }
}
