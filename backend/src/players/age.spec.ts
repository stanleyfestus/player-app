import { ageOn, isAdult } from './age';

describe('age helpers', () => {
  const today = new Date('2026-10-16T12:00:00Z');

  it('counts a birthday on the day itself', () => {
    expect(ageOn(new Date('2008-10-16'), today)).toBe(18);
    expect(isAdult(new Date('2008-10-16'), today)).toBe(true);
  });

  it('is still 17 the day before the 18th birthday', () => {
    expect(ageOn(new Date('2008-10-17'), today)).toBe(17);
    expect(isAdult(new Date('2008-10-17'), today)).toBe(false);
  });

  it('treats clearly older and younger players correctly', () => {
    expect(isAdult(new Date('1999-01-01'), today)).toBe(true);
    expect(isAdult(new Date('2015-06-01'), today)).toBe(false);
  });
});
