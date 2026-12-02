import { Injectable,  Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private jwtService: JwtService) {}

  async login(email: string, password: string) {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

    if (!adminEmail || !adminPasswordHash) {
      
      this.logger.error('ADMIN_EMAIL or ADMIN_PASSWORD_HASH is not set');
      throw new UnauthorizedException('Invalid credentials');
    }

    const emailOk = email === adminEmail;
    const passwordOk = await bcrypt.compare(password, adminPasswordHash);

    if (process.env.NODE_ENV !== 'production' && !emailOk) {
      this.logger.debug('Admin email does not match', `${email}`);
    }

    if (!emailOk || !passwordOk) {
      this.logger.warn('Admin login failed');
      throw new UnauthorizedException('Invalid credentials');
    }

    this.logger.log('Admin login succeeded');
    return { accessToken: this.jwtService.sign({ role: 'admin', email }) };
  }
}
