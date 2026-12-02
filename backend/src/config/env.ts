export function validateEnv() {

    const requiredEnvVars = [
        'DATABASE_URL',
        'JWT_SECRET',
        'PORT',
        'FRONTEND_URL',
        'ADMIN_EMAIL',
        'ADMIN_PASSWORD_HASH',
    ];
   
    const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);

    if (missingEnvVars.length > 0) {
        throw new Error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
    }

    if (process.env.JWT_SECRET!.length < 32) {
        throw new Error('JWT_SECRET must be at least 32 characters long');
    }

    // A real bcrypt hash starts with $2a$, $2b$ or $2y$. This catches the
  // plain-text-password mistake we hit earlier.
  if (!/^\$2[aby]\$/.test(process.env.ADMIN_PASSWORD_HASH!)) {
    throw new Error('ADMIN_PASSWORD_HASH is not a bcrypt hash');
  }
}