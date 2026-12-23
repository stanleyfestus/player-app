import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AdminService } from './admin.service';

describe('AdminService.login', () => {
  const jwt = new JwtService({ secret: 'test-secret' });
  const prisma = { admin: { findUnique: jest.fn() } };
  const service = new AdminService(prisma as any, jwt);

  beforeEach(() => jest.clearAllMocks());

  it('returns a token carrying role, id and email for the right password', async () => {
    const passwordHash = await bcrypt.hash('a-long-passphrase', 10);
    prisma.admin.findUnique.mockResolvedValue({ id: 'a1', email: 'eva@example.com', passwordHash });

    const { accessToken } = await service.login('eva@example.com', 'a-long-passphrase');

    const payload = jwt.verify(accessToken);
    expect(payload).toMatchObject({ role: 'admin', sub: 'a1', email: 'eva@example.com' });
  });

  it('finds the admin whatever the capitalisation or spaces of the typed email', async () => {
    const passwordHash = await bcrypt.hash('a-long-passphrase', 10);
    prisma.admin.findUnique.mockResolvedValue({ id: 'a1', email: 'eva@example.com', passwordHash });

    await service.login('  Eva@Example.COM ', 'a-long-passphrase');

    expect(prisma.admin.findUnique).toHaveBeenCalledWith({ where: { email: 'eva@example.com' } });
  });

  it('rejects a wrong password', async () => {
    const passwordHash = await bcrypt.hash('a-long-passphrase', 10);
    prisma.admin.findUnique.mockResolvedValue({ id: 'a1', email: 'eva@example.com', passwordHash });

    await expect(service.login('eva@example.com', 'wrong')).rejects.toThrow(UnauthorizedException);
  });

  it('rejects an unknown email with the very same error as a wrong password', async () => {
    prisma.admin.findUnique.mockResolvedValue(null);

    await expect(service.login('nobody@example.com', 'whatever-123')).rejects.toThrow(
      new UnauthorizedException('Invalid credentials'),
    );
  });
});
