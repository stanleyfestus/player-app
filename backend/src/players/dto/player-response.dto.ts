import { ClubDto, PreferredFoot, VideoDto } from './player-parts.dto';

// What a player looks like once it's safe to send to a client — the
// sanitize()'d shape from PlayersService, deliberately WITHOUT
// passwordHash. Declaring it as its own class (rather than just letting
// callers return whatever Prisma gives them) is what lets Swagger — and
// therefore the generated frontend types — know the real response shape,
// not just the request shape.
export class PlayerResponseDto {
  id: string;
  email: string;
  fullName: string;
  status: string;

  dateOfBirth: Date;
  nationality: string;
  positions: string[];
  preferredFoot: PreferredFoot;
  currentClub: ClubDto;
  videos: VideoDto[];

  avatarUrl?: string;
  phone?: string;
  height?: number;
  weight?: number;
  previousClubs?: { name: string; from: string; to: string }[];
  careerStats?: { appearances: number; goals: number; assists: number };
  bio?: string;
  socialLinks?: { instagram?: string; transfermarkt?: string; website?: string };
  isAvailableForTransfer?: boolean;

  createdAt: Date;
  updatedAt: Date;
}
