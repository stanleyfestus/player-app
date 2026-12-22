import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { PlayersModule } from './players/players.module';
import { AdminModule } from './admin/admin.module';
import { HealthController } from './health/health.controller';

@Module({
  controllers: [HealthController],
  imports: [
    // Rate limiting. Every route gets this default budget per IP address:
    // 100 requests per minute. That is generous for normal use, and it
    // stops floods. The login and registration routes override it with much
    // stricter limits (see the @Throttle decorators on those routes).
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
    PrismaModule,
    PlayersModule,
    AdminModule,
  ],
  providers: [
    // Registering the guard as APP_GUARD applies it to EVERY route, so a
    // new route can't be added by accident without rate limiting.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
