import { Transform } from 'class-transformer'
import { IsNotEmpty, IsString, MaxLength } from 'class-validator'

export class RenameFamilyDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Please enter the family name.' })
  @IsNotEmpty({ message: 'Please enter the family name.' })
  @MaxLength(100, { message: 'The family name can be at most 100 characters.' })
  name!: string
}
