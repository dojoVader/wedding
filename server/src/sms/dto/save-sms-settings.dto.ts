import { Transform } from 'class-transformer'
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator'
import { SENDER_TYPES, type SenderType } from '../kudisms.js'

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value)

/** "0802 123 4567" and "+234 802 123 4567" -> "2348021234567" */
export function toSmsNumber(value: string) {
  const digits = value.replace(/[^\d]/g, '').replace(/^00/, '')
  return /^0\d{10}$/.test(digits) ? '234' + digits.slice(1) : digits
}
/** KudiSMS sends abroad through a separate service, with its own sender IDs. */
export const NIGERIAN = /^234[789]\d{9}$/

export class SaveSmsSettingsDto {
  // Blank keeps the one already saved.
  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'Please enter your KudiSMS token.' })
  @MaxLength(255, { message: 'The token can be at most 255 characters.' })
  token?: string

  @Transform(trim)
  @IsString({ message: 'Please enter your sender ID.' })
  @Matches(/^[A-Za-z0-9 &.-]{1,11}$/, { message: 'The sender ID can be at most 11 letters, numbers or spaces.' })
  sender!: string

  @IsIn(SENDER_TYPES, { message: 'Please choose the kind of sender ID.' })
  senderType!: SenderType

  @Transform(({ value }) =>
    Array.isArray(value) ? [...new Set(value.map((v) => (typeof v === 'string' ? toSmsNumber(v) : v)))] : value,
  )
  @IsArray({ message: 'Please check the phone numbers.' })
  @ArrayMaxSize(5, { message: 'Please enter at most 5 phone numbers.' })
  @Matches(NIGERIAN, { each: true, message: 'Please enter Nigerian mobile numbers, e.g. 0802 123 4567.' })
  notifyNumbers!: string[]

  @IsBoolean({ message: 'Please choose whether to text guests.' })
  textGuests!: boolean
}
