import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AddressInfo } from 'net';
import { PlayersController } from './players/players.controller';
import { PlayersService } from './players/players.service';
import { PlayerAuthGuard } from './players/player-auth.guard';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';
import { AdminAuthGuard } from './admin/auth.guard';
import { PrismaService } from './prisma/prisma.service';

// Boots a real (in-memory) Nest app with the real controllers and the same
// throttler setup as AppModule, but fake services, then fires real HTTP
// requests at it to prove the rate limits actually kick in.
describe('login rate limiting', () => {
  let app: INestApplication;
  let baseUrl: string;
  const playersService = { login: jest.fn(), create: jest.fn() };
  const adminService = { login: jest.fn() };

  beforeEach(async () => {
    playersService.login.mockRejectedValue(new Error('should not matter'));
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }])],
      controllers: [PlayersController, AdminController],
      providers: [
        { provide: PlayersService, useValue: playersService },
        { provide: AdminService, useValue: adminService },
        { provide: JwtService, useValue: new JwtService({ secret: 't' }) },
          { provide: PrismaService, useValue: { player: { findUnique: jest.fn() } } }, 
        PlayerAuthGuard,
        AdminAuthGuard,
        { provide: APP_GUARD, useClass: ThrottlerGuard },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0);
    baseUrl = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await app.close();
    jest.clearAllMocks();
  });

  const post = (path: string) =>
    fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@b.co', password: 'whatever-123' }),
    });

  it('blocks the 6th admin login attempt within a minute with 429', async () => {
    adminService.login.mockResolvedValue({ accessToken: 'x' });

    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await post('/admin/login')).status);

    expect(statuses.slice(0, 5).every((s) => s === 201)).toBe(true);
    expect(statuses[5]).toBe(429);
    // The 6th request never reached the login logic at all.
    expect(adminService.login).toHaveBeenCalledTimes(5);
  });

  it('blocks the 6th player login attempt within a minute with 429', async () => {
    playersService.login.mockResolvedValue({ accessToken: 'x' });

    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await post('/players/login')).status);

    expect(statuses[5]).toBe(429);
  });

  it('limits delete-account attempts too: the 6th within a minute is 429', async () => {
    // No token is sent, so the guard answers 401 each time. The throttler
    // runs BEFORE the route guard, so the limit still counts these.
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await fetch(`${baseUrl}/players/me`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'whatever-123' }),
      });
      statuses.push(res.status);
    }

    expect(statuses.slice(0, 5).every((s) => s === 401)).toBe(true);
    expect(statuses[5]).toBe(429);
  });

  it('counts each route separately (admin attempts do not use up player logins)', async () => {
    adminService.login.mockResolvedValue({ accessToken: 'x' });
    playersService.login.mockResolvedValue({ accessToken: 'x' });

    for (let i = 0; i < 5; i++) await post('/admin/login');

    expect((await post('/players/login')).status).toBe(201);
  });
});
