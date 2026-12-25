import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ChakraProvider } from '@chakra-ui/react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import RegisterPage from './RegisterPage';
import { api } from '../api';
import theme from '../theme';
import { useLangStore } from '../i18n';

// We don't want these tests to make real network requests to a backend
// that may not even be running. vi.mock replaces the whole '../api'
// module with a fake version for this test file only.
vi.mock('../api', () => ({
  api: {
    registerPlayer: vi.fn(),
  },
}));

// jsdom cannot decode or draw images, so opening and cutting the photo are
// faked: the "loaded" photo is 800x600 and the cut-out is a small data URL.
// The crop maths stays real. (The real functions are in lib/avatar.ts.)
vi.mock('../lib/avatar', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/avatar')>()),
  loadImageFromFile: vi.fn().mockResolvedValue({
    element: { src: 'blob:fake' },
    width: 800,
    height: 600,
    release: () => {},
  }),
  cropToDataUrl: vi.fn().mockReturnValue('data:image/jpeg;base64,/9j/4AAQ'),
}));

const registerPlayer = api.registerPlayer as ReturnType<typeof vi.fn>;

function renderPage() {
  return render(
    <ChakraProvider theme={theme}>
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    </ChakraProvider>,
  );
}

// These tests walk through the form the way a player on a phone would:
// one step at a time, pressing Next. (On a big screen all three steps are
// visible at once, but the fields and validation are identical.)
async function fillAccountStep(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/full name/i), 'Alex Doe');
  await user.type(screen.getByLabelText(/^email$/i), 'alex@example.com');
  await user.type(screen.getByLabelText(/^password$/i), 'a-strong-password');
  await user.click(screen.getByRole('button', { name: /next/i }));
}

async function fillAboutStep(
  user: ReturnType<typeof userEvent.setup>,
  dateOfBirth: string,
) {
  await user.type(screen.getByLabelText(/date of birth/i), dateOfBirth);
  await user.type(screen.getByLabelText(/nationality/i), 'Finnish');
  await user.click(screen.getByRole('button', { name: /next/i }));
}

async function fillFootballStep(
  user: ReturnType<typeof userEvent.setup>,
  {
    confirmAdult,
    acceptPrivacy = true,
    video = 'https://youtu.be/abc123',
  }: { confirmAdult: boolean; acceptPrivacy?: boolean; video?: string },
) {
  await user.selectOptions(screen.getByLabelText(/main position/i), 'Striker');
  await user.click(screen.getByLabelText('Right'));
  await user.type(screen.getByLabelText(/current club/i), 'HJK');
  if (video) {
    await user.type(screen.getByLabelText(/highlight video link/i), video);
  }
  if (confirmAdult) {
    await user.click(screen.getByLabelText(/i confirm that i am/i));
  }
  if (acceptPrivacy) {
    await user.click(screen.getByLabelText(/i have read the privacy policy/i));
  }
  await user.click(screen.getByRole('button', { name: /submit profile/i }));
}

describe('RegisterPage', () => {
  beforeEach(() => {
    // Start every test with a clean mock — otherwise calls from one test
    // are still recorded in the next one.
    registerPlayer.mockReset();
    useLangStore.getState().setLang('en'); // every test starts in English
  });

  it('submits everything the player entered, across all three steps', async () => {
    const user = userEvent.setup();
    registerPlayer.mockResolvedValue({});
    renderPage();

    await fillAccountStep(user);
    await fillAboutStep(user, '1999-05-01');
    await fillFootballStep(user, { confirmAdult: true });

    expect(registerPlayer).toHaveBeenCalledWith({
      fullName: 'Alex Doe',
      email: 'alex@example.com',
      password: 'a-strong-password',
      dateOfBirth: '1999-05-01',
      nationality: 'Finnish',
      positions: ['Striker'],
      preferredFoot: 'RIGHT',
      currentClub: { name: 'HJK' },
      videos: [{ url: 'https://youtu.be/abc123' }],
      confirmAdult: true,
    });
    expect(await screen.findByText(/pending review/i)).toBeInTheDocument();
  });

  it('registers without a highlight video link and sends no videos', async () => {
    const user = userEvent.setup();
    registerPlayer.mockResolvedValue({});
    renderPage();

    await fillAccountStep(user);
    await fillAboutStep(user, '1999-05-01');
    await fillFootballStep(user, { confirmAdult: true, video: '' });

    expect(await screen.findByText(/pending review/i)).toBeInTheDocument();
    const sent = registerPlayer.mock.calls[0][0];
    expect(sent).not.toHaveProperty('videos');
    expect(sent).not.toHaveProperty('avatarUrl');
  });

  it('still rejects a highlight link that is typed but is not a link', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillAccountStep(user);
    await fillAboutStep(user, '1999-05-01');
    await fillFootballStep(user, { confirmAdult: true, video: 'not a link' });

    expect(await screen.findByText(/link starting with https/i)).toBeInTheDocument();
    expect(registerPlayer).not.toHaveBeenCalled();
  });

  it('sends the photo the player positioned, already shrunk, with the registration', async () => {
    const user = userEvent.setup();
    registerPlayer.mockResolvedValue({});
    renderPage();

    await fillAccountStep(user);
    await user.type(screen.getByLabelText(/date of birth/i), '1999-05-01');
    await user.type(screen.getByLabelText(/nationality/i), 'Finnish');
    await user.upload(
      screen.getByLabelText(/upload photo/i),
      new File(['x'], 'me.jpg', { type: 'image/jpeg' }),
    );
    // The cropper window opens; the photo is accepted as it is positioned.
    const usePhoto = await screen.findByRole('button', { name: /use photo/i });
    await waitFor(() => expect(usePhoto).toBeEnabled());
    await user.click(usePhoto);
    // "Change photo" is a <label> styled as a button, so find it by its text.
    expect(await screen.findByText(/change photo/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /next/i }));
    await fillFootballStep(user, { confirmAdult: true, video: '' });

    expect(registerPlayer.mock.calls[0][0].avatarUrl).toBe('data:image/jpeg;base64,/9j/4AAQ');
  });

  it('shows the form in Dutch, with Dutch error messages', async () => {
    useLangStore.getState().setLang('nl');
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByText(/stap 1 van 3: account/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/volledige naam/i), 'Alex Doe');
    await user.type(screen.getByLabelText(/^e-mail$/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^wachtwoord$/i), 'kort');
    await user.click(screen.getByRole('button', { name: /volgende/i }));

    expect(await screen.findByText(/gebruik minimaal 8 tekens/i)).toBeInTheDocument();
    expect(registerPlayer).not.toHaveBeenCalled();
  });

  it('does not move past step 1 when the password is too short', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/full name/i), 'Alex Doe');
    await user.type(screen.getByLabelText(/^email$/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(await screen.findByText(/use at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/step 1 of 3/i)).toBeInTheDocument();
    expect(registerPlayer).not.toHaveBeenCalled();
  });

  it('blocks anyone under 18', async () => {
    const user = userEvent.setup();
    renderPage();

    const year = new Date().getFullYear() - 16;
    await fillAccountStep(user);
    await user.type(screen.getByLabelText(/date of birth/i), `${year}-01-01`);
    await user.type(screen.getByLabelText(/nationality/i), 'Finnish');
    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(
      await screen.findByText(/at least 18 years old to register/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/step 2 of 3/i)).toBeInTheDocument();
    expect(registerPlayer).not.toHaveBeenCalled();
  });

  it('requires the "I am 18 or older" box to be ticked', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillAccountStep(user);
    await fillAboutStep(user, '1999-05-01');
    await fillFootballStep(user, { confirmAdult: false });

    expect(
      await screen.findByText(/please confirm that you are 18 or older/i),
    ).toBeInTheDocument();
    expect(registerPlayer).not.toHaveBeenCalled();
  });

  it('requires the privacy policy box to be ticked, and sends nothing without it', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillAccountStep(user);
    await fillAboutStep(user, '1999-05-01');
    await fillFootballStep(user, { confirmAdult: true, acceptPrivacy: false });

    expect(
      await screen.findByText(/please confirm that you have read the privacy policy/i),
    ).toBeInTheDocument();
    expect(registerPlayer).not.toHaveBeenCalled();
  });

  it('links to the privacy policy in a new tab', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillAccountStep(user);
    await fillAboutStep(user, '1999-05-01');

    const link = screen.getByRole('link', { name: /privacy policy/i });
    expect(link).toHaveAttribute('href', '/privacy');
    expect(link).toHaveAttribute('target', '_blank');
  });
});
