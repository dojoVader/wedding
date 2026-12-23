import { Type } from 'class-transformer'
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator'

export class CreateFamilyDto {
  @IsString({ message: 'Please enter the family name.' })
  @IsNotEmpty({ message: 'Please enter the family name.' })
  @MaxLength(100, { message: 'The family name can be at most 100 characters.' })
  name!: string

  // Whatever number is typed in; only requirement is at least 1.
  @Type(() => Number)
  @IsInt({ message: 'The number of tickets must be a whole number.' })
  @Min(1, { message: 'A family needs at least 1 ticket.' })
  ticketCount!: number
}
