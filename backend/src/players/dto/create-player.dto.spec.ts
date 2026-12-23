import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreatePlayerDto } from './create-player.dto';

// The smallest registration the API accepts: no video link, no photo.
const base = {
  fullName: 'Alex Doe',
  email: 'alex@example.com',
  password: 'a-strong-password',
  dateOfBirth: '1999-05-01',
  nationality: 'Finnish',
  positions: ['Striker'],
  preferredFoot: 'RIGHT',
  currentClub: { name: 'HJK' },
  confirmAdult: true,
};

async function errorsFor(extra: object = {}) {
  return validate(plainToInstance(CreatePlayerDto, { ...base, ...extra }));
}

describe('CreatePlayerDto', () => {
  it('accepts a registration without videos and without a photo', async () => {
    expect(await errorsFor()).toHaveLength(0);
  });

  it('accepts an empty videos list', async () => {
    expect(await errorsFor({ videos: [] })).toHaveLength(0);
  });

  it('still checks the videos that are sent', async () => {
    expect(await errorsFor({ videos: [{ url: 'https://youtu.be/abc' }] })).toHaveLength(0);
    expect(await errorsFor({ videos: [{ url: 'not a link' }] })).not.toHaveLength(0);
  });

  it('accepts a small uploaded photo', async () => {
    expect(
      await errorsFor({ avatarUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' }),
    ).toHaveLength(0);
  });

  it('rejects an SVG, other data URLs and random text as the photo', async () => {
    expect(await errorsFor({ avatarUrl: 'data:image/svg+xml;base64,PHN2Zz4=' })).not.toHaveLength(0);
    expect(await errorsFor({ avatarUrl: 'data:text/html;base64,PHNjcmlwdD4=' })).not.toHaveLength(0);
    expect(await errorsFor({ avatarUrl: 'not a url' })).not.toHaveLength(0);
  });

  it('rejects a photo that is too large', async () => {
    const huge = 'data:image/jpeg;base64,' + 'A'.repeat(90_000);
    expect(await errorsFor({ avatarUrl: huge })).not.toHaveLength(0);
  });
});
