import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PREFERRED_FEET, PreferredFoot, VideoDto } from './player-parts.dto';

// Everything below is OPTIONAL: PATCH /players/me only changes the fields
// that are sent. `null` means "clear this field"; leaving a field out
// means "leave it as it is".
//
// Deliberately NOT editable here: email, password, status, dateOfBirth and
// the adult confirmation. Status is the admin's decision; the date of
// birth is what the 18+ rule was checked against. (The global
// ValidationPipe runs with `whitelist: true`, so if someone sends those
// fields anyway they are silently dropped.)

export class CurrentClubUpdateDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  league?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  since?: string | null;
}

export class PreviousClubDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsString()
  @MaxLength(20)
  from: string;

  @IsString()
  @MaxLength(20)
  to: string;
}

export class CareerStatsDto {
  @IsInt()
  @Min(0)
  @Max(2000)
  appearances: number;

  @IsInt()
  @Min(0)
  @Max(2000)
  goals: number;

  @IsInt()
  @Min(0)
  @Max(2000)
  assists: number;
}

export class SocialLinksDto {
  @IsOptional()
  @IsUrl({ require_protocol: true })
  instagram?: string | null;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  transfermarkt?: string | null;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  website?: string | null;
}

export class UpdatePlayerDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  nationality?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  positions?: string[];

  @IsOptional()
  @IsIn(PREFERRED_FEET)
  preferredFoot?: PreferredFoot;

  @IsOptional()
  @ValidateNested()
  @Type(() => CurrentClubUpdateDto)
  currentClub?: CurrentClubUpdateDto;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => VideoDto)
  videos?: VideoDto[];

  // Either a normal https link, or a small image uploaded from the player's
  // device (the browser shrinks it to ~256px and sends it as a data URL).
  // The length cap keeps it under Express's default 100 kB body limit.
  @IsOptional()
  @Matches(/^(https?:\/\/\S+|data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)$/, {
    message: 'avatarUrl must be an https link or a small png/jpeg/webp image',
  })
  @MaxLength(90000)
  avatarUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(250)
  height?: number | null;

  @IsOptional()
  @IsInt()
  @Min(30)
  @Max(200)
  weight?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => PreviousClubDto)
  previousClubs?: PreviousClubDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => CareerStatsDto)
  careerStats?: CareerStatsDto | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bio?: string | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => SocialLinksDto)
  socialLinks?: SocialLinksDto | null;

  @IsOptional()
  @IsBoolean()
  isAvailableForTransfer?: boolean | null;
}
