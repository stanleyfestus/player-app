// Small display helpers shared by the player pages.

// Whole years since a date of birth (ISO string like "2001-04-23").
export function ageFrom(dateOfBirth: string, now: Date = new Date()): number {
  const dob = new Date(dateOfBirth);
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const hadBirthday =
    now.getUTCMonth() > dob.getUTCMonth() ||
    (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() >= dob.getUTCDate());
  if (!hadBirthday) age -= 1;
  return age;
}

// The "18 or older" rule, also enforced by the backend (the real check).
export const MINIMUM_AGE = 18;

export function isAdult(dateOfBirth: string, now: Date = new Date()): boolean {
  return ageFrom(dateOfBirth, now) >= MINIMUM_AGE;
}

export const POSITIONS = [
  'Goalkeeper',
  'Centre-back',
  'Left-back',
  'Right-back',
  'Defensive midfielder',
  'Central midfielder',
  'Attacking midfielder',
  'Left winger',
  'Right winger',
  'Striker',
];
