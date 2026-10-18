import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  Equals,
  IsArray,
  IsDateString,
  IsEmail,
  IsIn,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { ClubDto, PREFERRED_FEET, PreferredFoot, VideoDto } from './player-parts.dto';

// Everything an admin needs to judge a player is required here, so no
// profile reaches review half-empty. Anything else (height, weight, stats,
// bio, ...) is added later from the player's own profile.
export class CreatePlayerDto {
  // Account
  @IsString()
  @MaxLength(100)
  fullName: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  // About you. The 18+ rule itself is enforced in PlayersService (it needs
  // today's date); the checkbox below is the player's declaration.
  @IsDateString()
  dateOfBirth: string; // ISO date, e.g. "2001-04-23"

  @IsString()
  @MaxLength(60)
  nationality: string;

  // Football
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  positions: string[]; // first one = main position

  @IsIn(PREFERRED_FEET)
  preferredFoot: PreferredFoot;

  @ValidateNested()
  @Type(() => ClubDto)
  currentClub: ClubDto; // name "Without a club" if none

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => VideoDto)
  videos: VideoDto[];

  // "I confirm I am 18 or older" — must be literally true.
  @Equals(true, { message: 'You must confirm that you are 18 or older' })
  confirmAdult: boolean;
}
