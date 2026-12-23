import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

// A real bcrypt hash of a throwaway string. When the email is unknown we
// still compare the typed password against this, so an unknown email takes
// as long as a wrong password and the response time doesn't reveal which
// emails are admins.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    // Emails are stored lower-case, so "Eva@Example.com" still finds her.
    const admin = await this.prisma.admin.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    // Always run bcrypt exactly once, found or not (see DUMMY_HASH).
    const passwordOk = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);

    if (!admin || !passwordOk) {
      // Same message for "no such admin" and "wrong password", and the
      // attempted email is never logged (it is user-supplied text).
      if (process.env.NODE_ENV !== 'production' && !admin) {
        this.logger.debug('No admin account with that email');
      }
      this.logger.warn('Admin login failed');
      throw new UnauthorizedException('Invalid credentials');
    }

    // The id (not the email) goes in the log, so you can still tell WHICH
    // admin logged in without writing personal data into the logs.
    this.logger.log(`Admin login succeeded: ${admin.id}`);
    return {
      accessToken: this.jwtService.sign({ role: 'admin', sub: admin.id, email: admin.email }),
    };
  }
}
