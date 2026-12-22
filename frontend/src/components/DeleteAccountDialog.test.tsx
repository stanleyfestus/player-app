import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ChakraProvider } from '@chakra-ui/react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import DeleteAccountDialog from './DeleteAccountDialog';
import { api } from '../api';
import { useAuthStore } from '../store/authStore';
import theme from '../theme';

vi.mock('../api', () => ({
  api: { deleteMyAccount: vi.fn() },
}));
const deleteMyAccount = api.deleteMyAccount as ReturnType<typeof vi.fn>;

function renderDialog() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <ChakraProvider theme={theme}>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <DeleteAccountDialog />
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>,
  );
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /delete my profile/i }));
  return screen.findByRole('alertdialog');
}

describe('DeleteAccountDialog', () => {
  beforeEach(() => {
    deleteMyAccount.mockReset();
    useAuthStore.getState().login('fake-token', 'player', 'alex@example.com');
  });
  afterEach(() => {
    useAuthStore.setState({ token: null, role: null, email: null });
  });

  it('does not delete until a password is typed', async () => {
    const user = userEvent.setup();
    renderDialog();
    const dialog = await openDialog(user);

    expect(
      within(dialog).getByRole('button', { name: /delete permanently/i }),
    ).toBeDisabled();
    expect(deleteMyAccount).not.toHaveBeenCalled();
  });

  it('sends the password, then logs the player out', async () => {
    const user = userEvent.setup();
    deleteMyAccount.mockResolvedValue({ deleted: true });
    renderDialog();
    const dialog = await openDialog(user);

    await user.type(within(dialog).getByLabelText(/^password$/i), 'correct-horse');
    await user.click(within(dialog).getByRole('button', { name: /delete permanently/i }));

    await vi.waitFor(() => expect(deleteMyAccount).toHaveBeenCalledWith('correct-horse'));
    await vi.waitFor(() => expect(useAuthStore.getState().token).toBeNull());
  });

  it('shows the error and stays logged in when the password is wrong', async () => {
    const user = userEvent.setup();
    deleteMyAccount.mockRejectedValue(new Error('Incorrect password'));
    renderDialog();
    const dialog = await openDialog(user);

    await user.type(within(dialog).getByLabelText(/^password$/i), 'wrong-guess');
    await user.click(within(dialog).getByRole('button', { name: /delete permanently/i }));

    expect(await within(dialog).findByText(/incorrect password/i)).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBe('fake-token');
  });
});
