import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ChakraProvider } from '@chakra-ui/react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import EditProfileForm from './EditProfileForm';
import { api } from '../api';
import theme from '../theme';
import type { Player } from '../types';

vi.mock('../api', () => ({
  api: { updateMyProfile: vi.fn() },
}));
const updateMyProfile = api.updateMyProfile as ReturnType<typeof vi.fn>;

const player: Player = {
  id: '1',
  email: 'alex@example.com',
  fullName: 'Alex Doe',
  status: 'APPROVED',
  nationality: 'Finnish',
  dateOfBirth: '1999-05-01T00:00:00.000Z',
  positions: ['Striker'],
  preferredFoot: 'RIGHT',
  currentClub: { name: 'HJK' },
  videos: [{ url: 'https://youtu.be/abc' }],
  phone: '+358 40 111',
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
};

function renderForm(onSaved = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <ChakraProvider theme={theme}>
      <QueryClientProvider client={client}>
        <EditProfileForm player={player} onCancel={vi.fn()} onSaved={onSaved} />
      </QueryClientProvider>
    </ChakraProvider>,
  );
  return onSaved;
}

describe('EditProfileForm', () => {
  beforeEach(() => updateMyProfile.mockReset());

  it('starts with the player\'s current values', () => {
    renderForm();
    expect(screen.getByLabelText(/full name/i)).toHaveValue('Alex Doe');
    expect(screen.getByLabelText(/^club$/i)).toHaveValue('HJK');
    expect(screen.getByLabelText(/phone/i)).toHaveValue('+358 40 111');
  });

  it('saves added details and sends null for fields that were left empty', async () => {
    const user = userEvent.setup();
    updateMyProfile.mockResolvedValue({});
    const onSaved = renderForm();

    await user.type(screen.getByLabelText(/height/i), '182');
    await user.clear(screen.getByLabelText(/goals/i));
    await user.type(screen.getByLabelText(/goals/i), '12');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await vi.waitFor(() => updateMyProfile.mock.calls[0][0])).toMatchObject({
      height: 182,
      weight: null, // left empty -> cleared
      bio: null,
      socialLinks: null,
      careerStats: { appearances: 0, goals: 12, assists: 0 },
      positions: ['Striker'],
      currentClub: { name: 'HJK' },
    });
    // Fields the player can't edit are never sent.
    const sent = updateMyProfile.mock.calls[0][0];
    expect(sent).not.toHaveProperty('status');
    expect(sent).not.toHaveProperty('email');
    expect(sent).not.toHaveProperty('dateOfBirth');
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
  });

  it('lets the player remove their only video: highlight videos are optional', async () => {
    const user = userEvent.setup();
    updateMyProfile.mockResolvedValue({});
    renderForm();

    await user.click(screen.getByRole('button', { name: /^remove$/i }));
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await vi.waitFor(() => expect(updateMyProfile).toHaveBeenCalled());
    expect(updateMyProfile.mock.calls[0][0].videos).toEqual([]);
  });

  it('does not save an invalid height', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText(/height/i), '20');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText(/between 100 and 250 cm/i)).toBeInTheDocument();
    expect(updateMyProfile).not.toHaveBeenCalled();
  });
});
