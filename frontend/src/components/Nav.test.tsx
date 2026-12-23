import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import Nav from './Nav';
import { api } from '../api';
import { useAuthStore } from '../store/authStore';
import { useLangStore } from '../i18n';

// Only a logged-in admin's nav asks the server for the "waiting for review"
// number, so that one call is faked here.
vi.mock('../api', () => ({
  api: { adminPendingCount: vi.fn() },
}));
const adminPendingCount = api.adminPendingCount as ReturnType<typeof vi.fn>;

function renderNav() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Nav />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Nav', () => {
  beforeEach(() => {
    adminPendingCount.mockReset();
    adminPendingCount.mockResolvedValue({ count: 0 });
  });

  afterEach(() => {
    // Reset the store directly, the same way the real logout() does —
    // now that state lives in Zustand rather than being re-read from
    // localStorage on every render, tests set it up the same way the app
    // itself does: through the store's own API, not by poking
    // localStorage and hoping something re-reads it.
    useAuthStore.setState({ token: null, role: null, email: null });
    // Back to English, so a language test can't leak into the next test.
    useLangStore.getState().setLang('en');
    localStorage.removeItem('lang');
  });

  it('shows the logged-out links and no logout button when nobody is signed in', () => {
    renderNav();

    expect(screen.getByText('Register as a Player')).toBeInTheDocument();
    expect(screen.getByText('Player Login')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /log out/i })).not.toBeInTheDocument();
    // A player who isn't logged in shouldn't see admin-only links either.
    expect(screen.queryByText('Player Directory')).not.toBeInTheDocument();
    expect(adminPendingCount).not.toHaveBeenCalled();
  });

  it('shows My Profile and an avatar for a logged-in player, but no admin links', () => {
    useAuthStore.getState().login('fake-token', 'player', 'alex.doe@example.com');

    renderNav();

    expect(screen.getByText('My Profile')).toBeInTheDocument();
    expect(screen.getByText('AD')).toBeInTheDocument(); // initials from the email
    expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument();
    expect(screen.queryByText('Player Directory')).not.toBeInTheDocument();
    expect(screen.queryByText('Register as a Player')).not.toBeInTheDocument();
    expect(adminPendingCount).not.toHaveBeenCalled();
  });

  it('shows Player Directory and Admin Dashboard for a logged-in admin', () => {
    useAuthStore.getState().login('fake-token', 'admin', 'owner@example.com');

    renderNav();

    expect(screen.getByText('Player Directory')).toBeInTheDocument();
    expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('My Profile')).not.toBeInTheDocument();
  });

  it('switches the nav to Dutch and back with the NL / EN buttons', async () => {
    const user = userEvent.setup();
    renderNav();

    expect(screen.getByText('Register as a Player')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Nederlands' }));
    expect(screen.getByText('Registreer als speler')).toBeInTheDocument();
    expect(screen.queryByText('Register as a Player')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nederlands' })).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('lang')).toBe('nl');

    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByText('Register as a Player')).toBeInTheDocument();
  });

  it('shows how many profiles are waiting next to Admin Dashboard', async () => {
    adminPendingCount.mockResolvedValue({ count: 3 });
    useAuthStore.getState().login('fake-token', 'admin', 'owner@example.com');

    renderNav();

    expect(await screen.findByLabelText('3 waiting for review')).toHaveTextContent('3');
  });

  it('shows no badge when nothing is waiting', async () => {
    useAuthStore.getState().login('fake-token', 'admin', 'owner@example.com');

    renderNav();

    await vi.waitFor(() => expect(adminPendingCount).toHaveBeenCalled());
    expect(screen.queryByLabelText(/waiting for review/i)).not.toBeInTheDocument();
  });
});
