import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AdminAuthGuard } from './auth.guard';

describe('AdminAuthGuard', () => {
  const jwt = new JwtService({ secret: 'test-secret' });
  const prisma = { admin: { findUnique: jest.fn() } };
  const guard = new AdminAuthGuard(jwt, prisma as any);

  // Returns the fake request too, so tests can see what the guard attached.
  const ctx = (authorization?: string) => {
    const request: any = { headers: authorization ? { authorization } : {} };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    return { context, request };
  };

  const adminToken = () => jwt.sign({ role: 'admin', sub: 'a1', email: 'old@example.com' });

  beforeEach(() => jest.clearAllMocks());

  it('accepts a valid token for an admin that still exists', async () => {
    prisma.admin.findUnique.mockResolvedValue({ id: 'a1', email: 'eva@example.com' });
    const { context, request } = ctx(`Bearer ${adminToken()}`);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    // The email comes from the database, not from the token.
    expect(request.admin).toEqual({ id: 'a1', email: 'eva@example.com' });
  });

  it('rejects a valid token once the admin row has been deleted', async () => {
    prisma.admin.findUnique.mockResolvedValue(null);

    await expect(guard.canActivate(ctx(`Bearer ${adminToken()}`).context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a token sent without the Bearer word', async () => {
    await expect(guard.canActivate(ctx(adminToken()).context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a missing header', async () => {
    await expect(guard.canActivate(ctx().context)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a player token', async () => {
    const playerToken = jwt.sign({ role: 'player', sub: 'p1' });
    await expect(guard.canActivate(ctx(`Bearer ${playerToken}`).context)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(prisma.admin.findUnique).not.toHaveBeenCalled();
  });

  it('rejects an old-style admin token that has no id', async () => {
    const oldToken = jwt.sign({ role: 'admin', email: 'admin@example.com' });
    await expect(guard.canActivate(ctx(`Bearer ${oldToken}`).context)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
