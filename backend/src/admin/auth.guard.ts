import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminAuthGuard implements CanActivate {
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
      // Checking the role here, not just that the signature is valid, is
      // what stops a normal player's own (perfectly legitimate) token
      // from being replayed against admin-only routes.
      if (payload.role !== 'admin' || !payload.sub) {
        throw new UnauthorizedException('Not an admin token');
      }

      // A valid signature isn't enough: the admin must still exist. This is
      // what makes "delete the row" lock someone out immediately, instead
      // of waiting up to 12 hours for their token to expire.
      const admin = await this.prisma.admin.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true },
      });
      if (!admin) {
        throw new UnauthorizedException('Admin no longer exists');
      }

      // Use the email from the database, not from the token.
      request.admin = { id: admin.id, email: admin.email };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
