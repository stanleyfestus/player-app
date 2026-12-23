import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdatePlayerDto } from './update-player.dto';

async function errorsFor(body: object) {
  return validate(plainToInstance(UpdatePlayerDto, body));
}

describe('UpdatePlayerDto videos', () => {
  it('accepts an empty list: highlight videos are optional', async () => {
    expect(await errorsFor({ videos: [] })).toHaveLength(0);
  });
});

describe('UpdatePlayerDto avatarUrl', () => {
  it('accepts a normal https link', async () => {
    expect(await errorsFor({ avatarUrl: 'https://example.com/me.jpg' })).toHaveLength(0);
  });

  it('accepts a small uploaded image as a data URL', async () => {
    expect(await errorsFor({ avatarUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' })).toHaveLength(0);
  });

  it('accepts null (clearing the photo)', async () => {
    expect(await errorsFor({ avatarUrl: null })).toHaveLength(0);
  });

  it('rejects other kinds of data URLs and random text', async () => {
    expect(await errorsFor({ avatarUrl: 'data:text/html;base64,PHNjcmlwdD4=' })).not.toHaveLength(0);
    expect(await errorsFor({ avatarUrl: 'not a url' })).not.toHaveLength(0);
  });
});
