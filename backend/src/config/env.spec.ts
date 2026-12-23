import { validateEnv } from './env';

describe('validateEnv', () => {
  const original = { ...process.env };

  // A random-looking 96-character hex secret, like the generator command makes.
  const goodSecret = 'a1b2c3d4e5f60718293a4b5c6d7e8f90'.repeat(3);

  beforeEach(() => {
    process.env.DATABASE_URL = 'postgresql://x';
    process.env.PORT = '3000';
    process.env.FRONTEND_URL = 'http://localhost:5173';
    process.env.JWT_SECRET = goodSecret;
  });

  afterEach(() => {
    process.env = { ...original };
  });

  it('accepts a complete, sensible configuration', () => {
    expect(() => validateEnv()).not.toThrow();
  });

  it('names the missing variables', () => {
    delete process.env.FRONTEND_URL;
    expect(() => validateEnv()).toThrow(/FRONTEND_URL/);
  });

  it('no longer needs ADMIN_EMAIL or ADMIN_PASSWORD_HASH', () => {
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD_HASH;
    expect(() => validateEnv()).not.toThrow();
  });

  it('rejects a short secret', () => {
    process.env.JWT_SECRET = 'short';
    expect(() => validateEnv()).toThrow(/at least 32/);
  });

  it('rejects a long but famous placeholder secret', () => {
    process.env.JWT_SECRET = 'change-this-to-a-long-random-string';
    expect(() => validateEnv()).toThrow(/placeholder/);
  });
});
