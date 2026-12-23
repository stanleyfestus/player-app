import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { CreatePlayerDto } from './dto/create-player.dto';
import { UpdatePlayerDto } from './dto/update-player.dto';
import { PlayerResponseDto } from './dto/player-response.dto';
import { isAdult, MINIMUM_AGE } from './age';

// Fields we NEVER want to send back to the browser, even by accident
// (the password hash, and the internal adult-confirmation timestamp).
// Every method below runs its result through this before returning.
// The cast is needed because Prisma types JSON columns as a generic
// "any JSON value"; the response DTO describes their real shape.
function sanitize(player: {
  passwordHash?: string;
  confirmedAdultAt?: Date;
  reviewedAt?: Date | null;
  reviewedByEmail?: string | null;
}): PlayerResponseDto {
  // reviewedAt / reviewedByEmail are the admin audit trail. A player must
  // not learn which admin reviewed them, so they are stripped here too.
  const { passwordHash, confirmedAdultAt, reviewedAt, reviewedByEmail, ...rest } = player;
  return rest as unknown as PlayerResponseDto;
}

@Injectable()
export class PlayersService {
  private readonly logger = new Logger(PlayersService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async create(dto: CreatePlayerDto) {
    const existing = await this.prisma.player.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    // The real enforcement of the 18+ rule. The checkbox (confirmAdult) is
    // only a declaration — this is what actually stops a minor, because it
    // can't be skipped by editing the frontend.
    const dateOfBirth = new Date(dto.dateOfBirth);
    if (!isAdult(dateOfBirth)) {
      throw new BadRequestException(
        `You must be at least ${MINIMUM_AGE} years old to register`,
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Fields are listed explicitly (not `...dto`) so confirmAdult and the
    // plain-text password can never end up in the database by accident.
    const player = await this.prisma.player.create({
      data: {
        fullName: dto.fullName,
        email: dto.email,
        passwordHash,
        dateOfBirth,
        nationality: dto.nationality,
        positions: dto.positions,
        preferredFoot: dto.preferredFoot,
        currentClub: { name: dto.currentClub.name },
        videos: (dto.videos ?? []).map((v) => ({ title: v.title, url: v.url })),
        avatarUrl: dto.avatarUrl,
        // Everyone starts with zeroed stats; players update them later.
        careerStats: { appearances: 0, goals: 0, assists: 0 },
        confirmedAdultAt: new Date(),
      },
    });
    return sanitize(player);
  }

  // Used by the admin-only GET /admin/players route (AdminController).
  // There is no public equivalent — the player directory is admin-only.
  async findAll(status?: string) {
    const players = await this.prisma.player.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return players.map(sanitize);
  }

  // How many players have this status. Used for the admin's "waiting for
  // review" badge, which is polled every minute, so it counts in the database
  // and does not load (and send) whole profiles with their photos.
  countByStatus(status: string) {
    return this.prisma.player.count({ where: { status } });
  }

  async findOwnProfile(id: string) {
    const player = await this.prisma.player.findUnique({ where: { id } });
    if (!player) throw new NotFoundException('Player not found');
    return sanitize(player);
  }

  // A player editing their OWN profile (PATCH /players/me). `id` comes from
  // the verified token, never from the request body. Only fields that were
  // actually sent are changed: undefined = leave alone, null = clear.
  async updateOwnProfile(id: string, dto: UpdatePlayerDto) {
    const existing = await this.prisma.player.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Player not found');

    // Prisma wants a special marker (not plain null) to clear a JSON column.
    // JSON round-trip also turns the DTO class instances into plain objects.
    const json = (v: unknown) => (v === null ? Prisma.DbNull : JSON.parse(JSON.stringify(v)));

    const data: Prisma.PlayerUpdateInput = {
      fullName: dto.fullName,
      nationality: dto.nationality,
      positions: dto.positions,
      preferredFoot: dto.preferredFoot,
      avatarUrl: dto.avatarUrl,
      phone: dto.phone,
      height: dto.height,
      weight: dto.weight,
      bio: dto.bio,
      isAvailableForTransfer: dto.isAvailableForTransfer,
    };
    if (dto.currentClub !== undefined) data.currentClub = json(dto.currentClub);
    if (dto.videos !== undefined) data.videos = json(dto.videos);
    if (dto.previousClubs !== undefined) data.previousClubs = json(dto.previousClubs);
    if (dto.careerStats !== undefined) data.careerStats = json(dto.careerStats);
    if (dto.socialLinks !== undefined) data.socialLinks = json(dto.socialLinks);

    const updated = await this.prisma.player.update({ where: { id }, data });
    return sanitize(updated);
  }

  // A player erasing their OWN account (DELETE /players/me). `id` comes from
  // the verified token. The password is checked again here, so a stolen
  // token alone can't delete anyone. A wrong password is a 403, not a 401:
  // the token is fine, the confirmation is what failed, and the frontend
  // treats 401 as "your session expired".
  //
  // The row is deleted for real (not just flagged): this is the erasure
  // GDPR asks for. Nothing else in the database points at a player, so
  // there is nothing to clean up. Only the id is logged, never name/email.
  async deleteOwnAccount(id: string, password: string) {
    const player = await this.prisma.player.findUnique({ where: { id } });
    if (!player) throw new NotFoundException('Player not found');

    const valid = await bcrypt.compare(password, player.passwordHash);
    if (!valid) throw new ForbiddenException('Incorrect password');

    await this.prisma.player.delete({ where: { id } });
    this.logger.log(`Player account deleted: ${id}`);
    return { deleted: true };
  }

  // An admin approving/rejecting a profile. `reviewerEmail` comes from the
  // verified admin session (never from the request body) and is stored with
  // the time, so you can tell who made each decision.
  async updateStatus(id: string, status: string, reviewerEmail: string) {
    const player = await this.prisma.player.findUnique({ where: { id } });
    if (!player) throw new NotFoundException('Player not found');
    const updated = await this.prisma.player.update({
      where: { id },
      data: { status, reviewedAt: new Date(), reviewedByEmail: reviewerEmail },
    });
    this.logger.log(`Player ${id} set to ${status}`);
    return sanitize(updated);
  }

  // Deliberately the SAME error for "no such email" and "wrong password" —
  // telling an attacker which one was wrong is a small but real information
  // leak (it confirms whether an email is registered at all).
  async login(email: string, password: string) {
    const player = await this.prisma.player.findUnique({ where: { email } });
    if (!player) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(password, player.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const accessToken = this.jwtService.sign({
      role: 'player',
      sub: player.id,
      email: player.email,
    });
    return { accessToken };
  }
}
