import { IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export const PREFERRED_FEET = ['LEFT', 'RIGHT', 'BOTH'] as const;
export type PreferredFoot = (typeof PREFERRED_FEET)[number];

// A profile photo is either a normal https link, or a small image uploaded
// from the player's device: the browser shrinks it to ~256px and sends it as
// a "data URL". SVG is deliberately not allowed. The length cap keeps the
// request under Express's default 100 kB body limit.
export const AVATAR_PATTERN =
  /^(https?:\/\/\S+|data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)$/;
export const AVATAR_MAX_LENGTH = 90000;
export const AVATAR_MESSAGE = 'avatarUrl must be an https link or a small png/jpeg/webp image';

// Small nested shapes, shared by the request DTO (what a player sends at
// registration) and the response DTO (what the API sends back).

export class ClubDto {
  @IsString()
  @MaxLength(100)
  name: string;
}

export class VideoDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  title?: string;

  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  url: string;
}
