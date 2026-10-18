// Whole years between a date of birth and `now`. Birthdays count on the
// day itself: someone born 2008-10-16 turns 18 on 2026-10-16.
export function ageOn(dateOfBirth: Date, now: Date = new Date()): number {
  let age = now.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  const hadBirthdayThisYear =
    now.getUTCMonth() > dateOfBirth.getUTCMonth() ||
    (now.getUTCMonth() === dateOfBirth.getUTCMonth() &&
      now.getUTCDate() >= dateOfBirth.getUTCDate());
  if (!hadBirthdayThisYear) age -= 1;
  return age;
}

export const MINIMUM_AGE = 18;

export function isAdult(dateOfBirth: Date, now: Date = new Date()): boolean {
  return ageOn(dateOfBirth, now) >= MINIMUM_AGE;
}
