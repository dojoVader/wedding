import { Transform, Type, plainToInstance } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator'
import { ASOEBI_FORM_IDS, ASOEBI_ITEM_IDS, MAX_QTY, type AsoebiForm, type AsoebiItemId } from '../../catalogue.js'

function toInternational(raw: string): string {
  const s = raw.replace(/[^\d+]/g, '')
  if (s.startsWith('+')) return s
  if (s.startsWith('00')) return '+' + s.slice(2)
  if (/^0\d{10}$/.test(s)) return '+234' + s.slice(1) // Nigerian local number
  return s ? '+' + s : s
}

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value)
const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value

export class AsoebiItemDto {
  @IsIn(ASOEBI_ITEM_IDS, { message: 'One of the items isn’t on the list. Please refresh the page and try again.' })
  id!: AsoebiItemId

  @Type(() => Number)
  @IsInt({ message: 'Please choose how many of each item you want.' })
  @Min(1, { message: 'Please choose how many of each item you want.' })
  @Max(MAX_QTY, { message: `You can order up to ${MAX_QTY} of each item.` })
  qty!: number
}

/**
 * The Aso Ebi form. It arrives as multipart form data (it carries a file), so every
 * field is text; `items` is a JSON list like [{"id":"w","qty":2}].
 */
export class CreateAsoebiOrderDto {
  @IsOptional()
  @IsIn(ASOEBI_FORM_IDS, { message: 'Please refresh the page and try again.' })
  form: AsoebiForm = 'guest'

  @Transform(trim)
  @IsString({ message: 'Please enter your name.' })
  @IsNotEmpty({ message: 'Please enter your name.' })
  @MaxLength(200, { message: 'Please shorten your name to 200 characters.' })
  name!: string

  // To international format: "+234 802 123 4567", "00234…", "234…" and the local
  // "0802…" all become "+2348021234567".
  @Transform(({ value }) => (typeof value === 'string' ? toInternational(value) : value))
  @IsString({ message: 'Please enter a valid WhatsApp number, with the country code.' })
  @Matches(/^\+\d{8,15}$/, { message: 'Please enter a valid WhatsApp number, with the country code.' })
  phone!: string

  @Transform(blankToUndefined)
  @IsOptional()
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  @MaxLength(254, { message: 'Please enter a valid email address.' })
  email?: string

  @Transform(blankToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Please shorten the delivery address to 1000 characters.' })
  address?: string

  // Anything that isn't a readable list counts as no items.
  @Transform(({ value }) => {
    let parsed: unknown = value
    if (typeof value === 'string') {
      try {
        parsed = JSON.parse(value)
      } catch {
        parsed = []
      }
    }
    return Array.isArray(parsed) ? plainToInstance(AsoebiItemDto, parsed) : []
  })
  @IsArray({ message: 'Please select at least one item.' })
  @ArrayMinSize(1, { message: 'Please select at least one item.' })
  @ArrayMaxSize(ASOEBI_ITEM_IDS.length, { message: 'Please list each item once.' })
  @ValidateNested({ each: true })
  @Type(() => AsoebiItemDto)
  items!: AsoebiItemDto[]
}
