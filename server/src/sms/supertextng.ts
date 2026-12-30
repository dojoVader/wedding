import type { SmsStatus } from './entities/sms-message.entity.js'

// Their documentation gives http:// addresses, but those only redirect here. The
// username and password are part of the address, so never log it.
const BASE = 'https://www.supertextng.com'
const TIMEOUT_MS = 20_000

export interface Account {
  username: string
  password: string
}
export interface SendResult {
  status: SmsStatus
  units: number | null
  error: string | null
}

const ERRORS: Record<string, string> = {
  100: 'SuperTextNG says some details are missing.',
  101: 'The SuperTextNG username is blank.',
  102: 'The SuperTextNG password is blank.',
  103: 'The phone number is blank.',
  104: 'The message is blank.',
  105: 'The sender name is blank.',
  200: 'Wrong SuperTextNG username or password.',
  201: 'The SuperTextNG account has not been activated.',
  202: 'The SuperTextNG account is inactive.',
  300: 'Not enough SMS credit. Please top up your SuperTextNG account.',
  400: 'The message could not be delivered. No credit was used.',
}
const describe = (answer: string) => ERRORS[answer.slice(0, 3)] ?? 'SuperTextNG gave an answer we don’t recognise.'

async function get(path: string, params: Record<string, string>): Promise<string> {
  const res = await fetch(`${BASE}/${path}?${new URLSearchParams(params)}`, {
    // Never pass the password on to another address.
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`Status ${res.status}`)
  return (await res.text()).trim()
}

/** Sends one text. Problems are returned, not thrown. */
export async function sendSms(account: Account, sender: string, destination: string, message: string): Promise<SendResult> {
  let answer: string
  try {
    // nodnd: also reach numbers on Nigeria's Do-Not-Disturb list.
    const { username, password } = account
    answer = await get('api.php', { username, password, destination, message, sender, nodnd: 'yes' })
  } catch {
    return { status: 'unconfirmed', units: null, error: 'No answer from SuperTextNG, so this may not have been sent.' }
  }
  const sent = /^SENT:\s*(\d+(?:\.\d+)?)/.exec(answer)
  if (sent) return { status: 'sent', units: Number(sent[1]), error: null }
  const known = answer.slice(0, 3) in ERRORS
  return { status: known ? 'failed' : 'unconfirmed', units: null, error: describe(answer) }
}

/** SMS units left. Throws an Error with a readable message. */
export async function getBalance({ username, password }: Account): Promise<number> {
  let answer: string
  try {
    answer = await get('getbalance.php', { username, password })
  } catch {
    throw new Error('Could not reach SuperTextNG. Please try again.')
  }
  const balance = /^BALANCE:\s*(-?\d+(?:\.\d+)?)/.exec(answer)
  if (!balance) throw new Error(describe(answer))
  return Number(balance[1])
}
