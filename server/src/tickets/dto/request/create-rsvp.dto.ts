import { Transform, Type } from 'class-transformer'
import { IsBoolean, IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator'

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value)

export class CreateRsvpDto {
  @Transform(trim)
  @IsString({ message: 'Please enter your full name.' })
  @IsNotEmpty({ message: 'Please enter your full name.' })
  @MaxLength(100, { message: 'Please shorten your name to 100 characters.' })
  name!: string

  // Blank means none.
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value))
  @IsOptional()
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  @MaxLength(254, { message: 'Please enter a valid email address.' })
  email?: string

  // "+234 802 123 4567" -> "+2348021234567"
  @Transform(({ value }) => (typeof value === 'string' ? value.replace(/[^\d+]/g, '') : value))
  @IsString({ message: 'Please enter a valid WhatsApp number.' })
  @Matches(/^\+\d{8,15}$/, { message: 'Please enter a valid WhatsApp number.' })
  phone!: string

  @Type(() => Number)
  @IsInt({ message: 'Please select a family.' })
  familyId!: number

  @IsBoolean({ message: 'Please let us know if you will attend.' })
  attending!: boolean
}
