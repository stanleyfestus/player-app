import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ChakraProvider } from '@chakra-ui/react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import RegisterPage from './RegisterPage';
import { api } from '../api';
import theme from '../theme';

// We don't want these tests to make real network requests to a backend
// that may not even be running. vi.mock replaces the whole '../api'
// module with a fake version for this test file only.
vi.mock('../api', () => ({
  api: {
    registerPlayer: vi.fn(),
  },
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
  { confirmAdult, acceptPrivacy = true }: { confirmAdult: boolean; acceptPrivacy?: boolean },
) {
  await user.selectOptions(screen.getByLabelText(/main position/i), 'Striker');
  await user.click(screen.getByLabelText('Right'));
  await user.type(screen.getByLabelText(/current club/i), 'HJK');
  await user.type(
    screen.getByLabelText(/highlight video link/i),
    'https://youtu.be/abc123',
  );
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
