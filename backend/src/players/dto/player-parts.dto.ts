import { IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export const PREFERRED_FEET = ['LEFT', 'RIGHT', 'BOTH'] as const;
export type PreferredFoot = (typeof PREFERRED_FEET)[number];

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
