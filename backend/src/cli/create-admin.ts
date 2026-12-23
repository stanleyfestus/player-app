// Creates an admin login, or (with --reset) changes an admin's password.
//
//   npm run admin:create -- eva@example.com           create a new admin
//   npm run admin:create -- eva@example.com --reset   new password for an existing admin
//
// The password is typed at a hidden prompt, never passed as an argument, so
// it does not end up in your shell history or in any file. Without --reset an
// email that already exists is refused, so a typo or a repeated command can
// never silently overwrite someone's password.
//
// In production (Railway) the project is already built, so there it is:
//   node dist/cli/create-admin.js eva@example.com
import * as readline from 'readline';
import * as bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const MIN_PASSWORD_LENGTH = 12;

// Asks a question and does not echo what is typed.
function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    // Let the question itself print, then swallow everything typed after it.
    let muted = false;
    (rl as any)._writeToOutput = (text: string) => {
      if (!muted) process.stdout.write(text);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
    muted = true;
  });
}

async function main() {
  const args = process.argv.slice(2);
  const reset = args.includes('--reset');
  const email = (args.find((a) => !a.startsWith('--')) ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Usage: npm run admin:create -- someone@example.com [--reset]');
    process.exit(1);
  }
  if (!process.stdin.isTTY) {
    console.error('Run this in an interactive terminal so the password can be typed hidden.');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    // Check first, before asking for any password.
    const existing = await prisma.admin.findUnique({ where: { email } });
    if (existing && !reset) {
      console.error(
        `An admin with ${email} already exists. Nothing was changed.\n` +
          `To set a new password for them, run it again with --reset:\n` +
          `  npm run admin:create -- ${email} --reset`,
      );
      process.exit(1);
    }
    if (!existing && reset) {
      console.error(`No admin with ${email} exists, so there is no password to reset.`);
      process.exit(1);
    }
    await saveAdmin(prisma, email, existing !== null);
  } finally {
    await prisma.$disconnect();
  }
}

async function saveAdmin(prisma: PrismaClient, email: string, isReset: boolean) {
  const password = await askHidden(`Password for ${email} (min ${MIN_PASSWORD_LENGTH} characters): `);
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    process.exit(1);
  }
  if (password.length > 72) {
    // bcrypt silently ignores everything after 72 bytes.
    console.error('Password must be at most 72 characters.');
    process.exit(1);
  }
  const again = await askHidden('Type it again to confirm: ');
  if (again !== password) {
    console.error('The two passwords do not match. Nothing was saved.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  if (isReset) {
    await prisma.admin.update({ where: { email }, data: { passwordHash } });
    console.log(`Password updated for ${email}.`);
  } else {
    await prisma.admin.create({ data: { email, passwordHash } });
    console.log(`Admin created: ${email}.`);
  }
}

main().catch((err) => {
  console.error('Could not save the admin:', err instanceof Error ? err.message : err);
  process.exit(1);
});
