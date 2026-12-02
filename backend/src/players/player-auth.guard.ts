import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PlayerAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Accept only "Authorization: Bearer <token>".
    const [scheme, token] = (request.headers['authorization'] ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing token');
    }

    try {
      const payload = this.jwtService.verify(token);
      if (payload.role !== 'player') {
        throw new UnauthorizedException('Not a player token');
      }

      // A valid signature isn't enough: the player must still exist.
      const player = await this.prisma.player.findUnique({
        where: { id: payload.sub },
        select: { id: true },
      });
      if (!player) {
        throw new UnauthorizedException('Account no longer exists');
      }

      request.player = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}