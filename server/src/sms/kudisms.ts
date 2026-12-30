import type { SmsStatus } from './entities/sms-message.entity.js'

// The KudiSMS API: https://kudisms.net/docs
// The token goes in the JSON body, never the address, so it can't end up in logs.
// (Their API ignores ordinary url-encoded form posts.)
const BASE = 'https://my.kudisms.net/api'
const TIMEOUT_MS = 20_000

/** Promotional and corporate sender IDs are approved separately, and each has its own address. */
export const SENDER_TYPES = ['promotional', 'corporate'] as const
export type SenderType = (typeof SENDER_TYPES)[number]

export interface SendResult {
  status: SmsStatus
  reference: string | null
  cost: number | null
  error: string | null
}
type Answer = Record<string, unknown>

const ERRORS: Record<string, string> = {
  '009': 'The message is too long.',
  '100': 'KudiSMS does not accept this token.',
  '101': 'The KudiSMS account has been deactivated. Please contact KudiSMS.',
  '103': 'KudiSMS could not use the chosen route.',
  '104': 'KudiSMS blocked a word in the message.',
  '105': 'This sender ID has been blocked.',
  '106': 'This sender ID does not exist on your KudiSMS account.',
  '107': 'KudiSMS says this is not a valid phone number.',
  '109': 'Not enough credit. Please top up your KudiSMS account.',
  '111': 'This sender ID is not approved as a promotional one.',
  '114': 'Your KudiSMS account has no package for this kind of SMS.',
  '185': 'Your KudiSMS package has no route for this SMS.',
  '188': 'This sender ID has not been approved yet.',
}
const UNKNOWN = 'KudiSMS gave an answer we don’t recognise.'
const isOk = (a: Answer) => String(a.error_code) === '000'
function describe(a: Answer) {
  return ERRORS[String(a.error_code)] ?? (typeof a.msg === 'string' && a.msg ? `KudiSMS: ${a.msg}`.slice(0, 200) : UNKNOWN)
}

/** Reads "15,585.41" or 15585.41; null for anything else. */
function toNumber(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  const text = typeof v === 'string' ? v.replace(/[₦,\s]|NGN/g, '') : ''
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null
}

async function post(path: string, body: Record<string, string>): Promise<Answer> {
  const res = await fetch(`${BASE}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    redirect: 'error', // never pass the token on to another address
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  // Errors come with a normal answer too, whatever the status.
  const answer: unknown = await res.json()
  if (typeof answer !== 'object' || answer === null) throw new Error(UNKNOWN)
  return answer as Answer
}

/** Sends one text to a Nigerian number (234...). Problems are returned, not thrown. */
export async function sendSms(
  { token, sender, senderType }: { token: string; sender: string; senderType: SenderType },
  recipient: string,
  message: string,
): Promise<SendResult> {
  const none = { reference: null, cost: null }
  let answer: Answer
  try {
    const body = { token, senderID: sender, recipients: recipient, message }
    // Gateway 2 refunds the charge when a number is on the Do-Not-Disturb list.
    answer = senderType === 'corporate' ? await post('corporate', body) : await post('sms', { ...body, gateway: '2' })
  } catch {
    return { status: 'unconfirmed', ...none, error: 'No clear answer from KudiSMS, so this may not have been sent.' }
  }
  if (!isOk(answer)) {
    return { status: answer.error_code ? 'failed' : 'unconfirmed', ...none, error: describe(answer) }
  }
  // data is "2347031234567|<reference>", on its own or in a list.
  const reference = /\|([\w-]{1,64})/.exec(String(answer.data))?.[1] ?? null
  return { status: 'sent', reference, cost: toNumber(answer.cost), error: null }
}

async function ask(path: string, body: Record<string, string>): Promise<Answer> {
  let answer: Answer
  try {
    answer = await post(path, body)
  } catch {
    throw new Error('Could not reach KudiSMS. Please try again.')
  }
  if (!isOk(answer) && answer.error_code) throw new Error(describe(answer))
  return answer
}

/** Credit left. Throws an Error with a readable message. */
export async function getBalance(token: string): Promise<number> {
  const a = await ask('balance', { token })
  // Their documentation doesn't show this answer, so look everywhere it could be.
  const data = a.data as Answer | undefined
  for (const v of [a.balance, a.current_balance, data?.balance, data, a.msg]) {
    const n = toNumber(v)
    if (n !== null) return n
  }
  throw new Error(UNKNOWN)
}

/** Tells KudiSMS where to report deliveries. There is one address per account. */
export async function registerCallback(token: string, url: string): Promise<void> {
  if (!isOk(await ask('callback', { token, url }))) throw new Error(UNKNOWN)
}

export interface DeliveryReport {
  reference: string
  status: Extract<SmsStatus, 'delivered' | 'undelivered' | 'sent'>
  error: string | null
}

const UNDELIVERED: Record<string, string> = {
  '99': 'This number is on the Do-Not-Disturb list.',
  '100': 'The message could not be delivered.',
  '101': 'The network gave up trying to deliver this.',
  '102': 'The network rejected the message.',
}

/** Reads what KudiSMS posts to the callback address; null if it isn't about an SMS. */
export function readDeliveryReport(body: string): DeliveryReport | null {
  let report: { type?: unknown; status?: unknown; api_reference?: unknown; data?: { code?: unknown } } | null
  try {
    report = JSON.parse(body)
  } catch {
    return null
  }
  // Voice, email and WhatsApp reports go to the same address, marked with a type.
  if (typeof report?.api_reference !== 'string' || (report.type && report.type !== 'sms')) return null
  const reference = report.api_reference
  const code = String(report.data?.code ?? '')
  if (report.status === 'DELIVRD' || report.status === 'DELIVERED') return { reference, status: 'delivered', error: null }
  if (['UNDELIVRD', 'EXPIRED', 'REJECTD'].includes(String(report.status))) {
    return { reference, status: 'undelivered', error: UNDELIVERED[code] ?? UNDELIVERED['100'] }
  }
  return { reference, status: 'sent', error: 'The network did not say whether this was delivered.' }
}
