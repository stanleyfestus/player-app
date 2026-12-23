import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PlayersService } from './players.service';
import { PrismaService } from '../prisma/prisma.service';

// A unit test isolates ONE piece of logic from everything around it.
// PlayersService normally talks to a real Postgres database through
// PrismaService — but we don't want our tests to need a real database
// running, and we don't want them to be slow or flaky. So instead of a
// real PrismaService, we hand PlayersService a *fake* one: a plain object
// with jest.fn() in place of each method we use. jest.fn() creates a
// "mock function" — something that records how it was called and lets us
// tell it what to return, without doing any real work.
describe('PlayersService', () => {
  let service: PlayersService;
  let prisma: { player: Record<string, jest.Mock> };

  beforeEach(async () => {
    // beforeEach runs before every single test below, so each test starts
    // from a clean slate — nothing left over from the previous test.
    prisma = {
      player: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
    };

    // This is Nest's testing module — the same dependency injection
    // system the real app uses, just wired up with our fake PrismaService
    // (and a real, throwaway JwtService, since signing a token doesn't
    // touch anything external and is cheap to run for real).
    const moduleRef = await Test.createTestingModule({
      providers: [
        PlayersService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: JwtService,
          useValue: new JwtService({ secret: 'test-secret' }),
        },
      ],
    }).compile();

    service = moduleRef.get(PlayersService);
  });

  describe('create', () => {
    const validDto = {
      fullName: 'Alex Doe',
      email: 'alex@example.com',
      password: 'a-strong-password',
      dateOfBirth: '1999-05-01',
      nationality: 'Finnish',
      positions: ['Striker'],
      preferredFoot: 'RIGHT' as const,
      currentClub: { name: 'HJK' },
      videos: [{ url: 'https://youtu.be/abc' }],
      confirmAdult: true,
    };

    it('rejects a player who is under 18, before touching the database', async () => {
      prisma.player.findUnique.mockResolvedValue(null);
      const underage = new Date();
      underage.setFullYear(underage.getFullYear() - 16);

      await expect(
        service.create({
          ...validDto,
          dateOfBirth: underage.toISOString().slice(0, 10),
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.player.create).not.toHaveBeenCalled();
    });

    it('rejects an email that is already registered', async () => {
      prisma.player.findUnique.mockResolvedValue({ id: '1' });

      await expect(service.create(validDto)).rejects.toThrow(ConflictException);
    });

    it('saves an adult player, hashing the password and not storing confirmAdult', async () => {
      prisma.player.findUnique.mockResolvedValue(null);
      prisma.player.create.mockImplementation(async ({ data }) => ({
        id: '1',
        ...data,
      }));

      const result = await service.create(validDto);

      const saved = prisma.player.create.mock.calls[0][0].data;
      expect(saved.passwordHash).not.toBe('a-strong-password');
      expect(saved).not.toHaveProperty('password');
      expect(saved).not.toHaveProperty('confirmAdult');
      expect(saved.confirmedAdultAt).toBeInstanceOf(Date);
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('registers a player with no videos, storing an empty list, and keeps the photo', async () => {
      prisma.player.findUnique.mockResolvedValue(null);
      prisma.player.create.mockImplementation(async ({ data }) => ({ id: '1', ...data }));

      const { videos, ...withoutVideos } = validDto;
      await service.create({
        ...withoutVideos,
        avatarUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      });

      const saved = prisma.player.create.mock.calls[0][0].data;
      expect(saved.videos).toEqual([]);
      expect(saved.avatarUrl).toBe('data:image/jpeg;base64,/9j/4AAQSkZJRg==');
    });
  });

  describe('countByStatus', () => {
    it('counts the players with that status in the database', async () => {
      prisma.player.count.mockResolvedValue(3);

      await expect(service.countByStatus('PENDING')).resolves.toBe(3);
      expect(prisma.player.count).toHaveBeenCalledWith({ where: { status: 'PENDING' } });
    });
  });

  describe('findAll', () => {
    it('passes the status filter through to Prisma when given one', async () => {
      prisma.player.findMany.mockResolvedValue([]);

      await service.findAll('PENDING');

      expect(prisma.player.findMany).toHaveBeenCalledWith({
        where: { status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('fetches every player, of any status, when no filter is given', async () => {
      prisma.player.findMany.mockResolvedValue([]);

      await service.findAll();

      expect(prisma.player.findMany).toHaveBeenCalledWith({
        where: undefined,
        orderBy: { createdAt: 'desc' },
      });
    });

    it('never includes passwordHash in the results', async () => {
      prisma.player.findMany.mockResolvedValue([
        { id: '1', fullName: 'Alex', status: 'APPROVED', passwordHash: 'x' },
      ]);

      const result = await service.findAll();

      expect(result).toEqual([{ id: '1', fullName: 'Alex', status: 'APPROVED' }]);
    });
  });

  describe('updateOwnProfile', () => {
    it('changes only the fields that were sent', async () => {
      prisma.player.findUnique.mockResolvedValue({ id: '1' });
      prisma.player.update.mockImplementation(async ({ data }) => ({ id: '1', ...data }));

      await service.updateOwnProfile('1', { height: 182, bio: 'Quick winger' });

      const { where, data } = prisma.player.update.mock.calls[0][0];
      expect(where).toEqual({ id: '1' });
      expect(data.height).toBe(182);
      expect(data.bio).toBe('Quick winger');
      // Fields that were not sent are undefined, which Prisma ignores.
      expect(data.phone).toBeUndefined();
      expect(data.videos).toBeUndefined();
    });

    it('can clear an optional field with null', async () => {
      prisma.player.findUnique.mockResolvedValue({ id: '1' });
      prisma.player.update.mockImplementation(async ({ data }) => ({ id: '1', ...data }));

      await service.updateOwnProfile('1', { phone: null });

      expect(prisma.player.update.mock.calls[0][0].data.phone).toBeNull();
    });

    it('never touches status, email or dateOfBirth', async () => {
      prisma.player.findUnique.mockResolvedValue({ id: '1' });
      prisma.player.update.mockImplementation(async ({ data }) => ({ id: '1', ...data }));

      // Even if a client sneaks these in (the validation pipe strips them
      // before they get here), the service itself never copies them.
      await service.updateOwnProfile('1', {
        bio: 'x',
        status: 'APPROVED',
        email: 'evil@example.com',
        dateOfBirth: '2010-01-01',
      } as any);

      const data = prisma.player.update.mock.calls[0][0].data;
      expect(data).not.toHaveProperty('status');
      expect(data).not.toHaveProperty('email');
      expect(data).not.toHaveProperty('dateOfBirth');
    });

    it('throws NotFoundException when the player does not exist', async () => {
      prisma.player.findUnique.mockResolvedValue(null);

      await expect(service.updateOwnProfile('nope', { bio: 'x' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deleteOwnAccount', () => {
    it('deletes the player when the password is correct', async () => {
      const passwordHash = await bcrypt.hash('correct-horse', 10);
      prisma.player.findUnique.mockResolvedValue({ id: '1', passwordHash });
      prisma.player.delete.mockResolvedValue({ id: '1' });

      const result = await service.deleteOwnAccount('1', 'correct-horse');

      expect(result).toEqual({ deleted: true });
      expect(prisma.player.delete).toHaveBeenCalledWith({ where: { id: '1' } });
    });

    it('refuses a wrong password and deletes nothing', async () => {
      const passwordHash = await bcrypt.hash('correct-horse', 10);
      prisma.player.findUnique.mockResolvedValue({ id: '1', passwordHash });

      await expect(service.deleteOwnAccount('1', 'wrong-guess')).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.player.delete).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the player does not exist', async () => {
      prisma.player.findUnique.mockResolvedValue(null);

      await expect(service.deleteOwnAccount('nope', 'whatever')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.player.delete).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('updates the player when one exists with that id', async () => {
      const existing = {
        id: '1',
        fullName: 'Alex',
        status: 'PENDING',
        passwordHash: 'x',
      };
      const updated = { ...existing, status: 'APPROVED' };
      prisma.player.findUnique.mockResolvedValue(existing);
      prisma.player.update.mockResolvedValue(updated);

      const result = await service.updateStatus('1', 'APPROVED', 'eva@example.com');

      expect(result).toEqual({ id: '1', fullName: 'Alex', status: 'APPROVED' });
      // The decision is stored together with who made it and when.
      expect(prisma.player.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: {
          status: 'APPROVED',
          reviewedAt: expect.any(Date),
          reviewedByEmail: 'eva@example.com',
        },
      });
    });

    it('never returns the reviewer audit fields to the caller', async () => {
      prisma.player.findUnique.mockResolvedValue({ id: '1', passwordHash: 'x' });
      prisma.player.update.mockResolvedValue({
        id: '1',
        status: 'REJECTED',
        passwordHash: 'x',
        reviewedAt: new Date(),
        reviewedByEmail: 'eva@example.com',
      });

      const result = await service.updateStatus('1', 'REJECTED', 'eva@example.com');

      expect(result).not.toHaveProperty('reviewedAt');
      expect(result).not.toHaveProperty('reviewedByEmail');
    });

    it('throws NotFoundException when no player has that id', async () => {
      // This is the case we actually care most about catching with a
      // test: what happens on the "unhappy path". An admin clicking
      // approve on a profile that's already been deleted shouldn't crash
      // the server with a confusing error — it should return a clear
      // "not found".
      prisma.player.findUnique.mockResolvedValue(null);

      await expect(
        service.updateStatus('missing-id', 'APPROVED', 'eva@example.com'),
      ).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.player.update).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('returns an access token when the password is correct', async () => {
      const passwordHash = await bcrypt.hash('correct-horse', 10);
      prisma.player.findUnique.mockResolvedValue({
        id: '1',
        email: 'alex@example.com',
        passwordHash,
      });

      const result = await service.login('alex@example.com', 'correct-horse');

      expect(result.accessToken).toEqual(expect.any(String));
    });

    it('rejects a wrong password without saying so directly', async () => {
      const passwordHash = await bcrypt.hash('correct-horse', 10);
      prisma.player.findUnique.mockResolvedValue({
        id: '1',
        email: 'alex@example.com',
        passwordHash,
      });

      await expect(
        service.login('alex@example.com', 'wrong-guess'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects an email that was never registered, with the same error', async () => {
      prisma.player.findUnique.mockResolvedValue(null);

      await expect(
        service.login('nobody@example.com', 'whatever'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
