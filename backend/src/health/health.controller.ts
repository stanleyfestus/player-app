import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { PrismaService } from '../prisma/prisma.service';

// GET /health: the address Railway calls after each deploy (and keeps
// calling) to find out whether the app is really working. It answers 200
// only when the app is up AND the database answers a trivial query, so a new
// version that can't reach the database never replaces the working one.
//
// - It is public (no login), so it must not reveal anything: the reply is
//   just { status: 'ok' } or a plain 503.
// - @SkipThrottle: the health check is called often and must never be
//   rate-limited, or Railway could think a healthy app is down.
// - It is hidden from the Swagger docs; it is not part of the API.
@ApiExcludeController()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('Database not reachable');
    }
    return { status: 'ok' };
  }
}
