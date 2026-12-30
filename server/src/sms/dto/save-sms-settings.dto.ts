import { Transform } from 'class-transformer'
import { ArrayMaxSize, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator'

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value)

/** "0802 123 4567" and "+234 802 123 4567" -> "2348021234567" */
export function toSmsNumber(value: string) {
  const digits = value.replace(/[^\d]/g, '').replace(/^00/, '')
  return /^0\d{10}$/.test(digits) ? '234' + digits.slice(1) : digits
}

export class SaveSmsSettingsDto {
  @Transform(trim)
  @IsString({ message: 'Please enter your SuperTextNG username.' })
  @IsNotEmpty({ message: 'Please enter your SuperTextNG username.' })
  @MaxLength(100, { message: 'The username can be at most 100 characters.' })
  username!: string

  // Blank keeps the one already saved.
  @IsOptional()
  @IsString({ message: 'Please enter your SuperTextNG password.' })
  @MaxLength(200, { message: 'The password can be at most 200 characters.' })
  password?: string

  @Transform(trim)
  @IsString({ message: 'Please enter a sender name.' })
  @Matches(/^[A-Za-z0-9 &.-]{1,11}$/, { message: 'The sender name can be at most 11 letters, numbers or spaces.' })
  sender!: string

  @Transform(({ value }) =>
    Array.isArray(value) ? [...new Set(value.map((v) => (typeof v === 'string' ? toSmsNumber(v) : v)))] : value,
  )
  @IsArray({ message: 'Please check the phone numbers.' })
  @ArrayMaxSize(5, { message: 'Please enter at most 5 phone numbers.' })
  @Matches(/^[1-9]\d{9,14}$/, { each: true, message: 'Please check the phone numbers, e.g. 0802 123 4567.' })
  notifyNumbers!: string[]

  @IsBoolean({ message: 'Please choose whether to text guests.' })
  textGuests!: boolean
}
