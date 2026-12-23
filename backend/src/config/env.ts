export function validateEnv() {
  // Admin logins live in the database now (see the Admin table and
  // `npm run admin:create`), so there is no admin email/password here.
  const requiredEnvVars = ['DATABASE_URL', 'JWT_SECRET', 'PORT', 'FRONTEND_URL'];

  const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);

  if (missingEnvVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
  }

  const secret = process.env.JWT_SECRET!;
  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  // Length alone can't tell a random secret from a famous placeholder such
  // as "change-this-to-a-long-random-string". A random hex secret can never
  // contain these words, so this only ever rejects copied examples.
  if (/change|secret|example|password/i.test(secret)) {
    throw new Error('JWT_SECRET looks like a placeholder: generate a random one');
  }
}
