import { render, screen } from '@testing-library/react';
import { ChakraProvider } from '@chakra-ui/react';
import { describe, it, expect } from 'vitest';
import PlayerProfileView from './PlayerProfileView';
import theme from '../theme';
import type { Player } from '../types';

const basePlayer: Player = {
  id: '1',
  email: 'alex@example.com',
  fullName: 'Alex Doe',
  status: 'PENDING',
  nationality: 'Finnish',
  dateOfBirth: '1999-05-01T00:00:00.000Z',
  positions: ['Striker'],
  preferredFoot: 'RIGHT',
  currentClub: { name: 'HJK' },
  videos: [{ url: 'https://youtu.be/abc' }],
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
};

function renderView(player: Player) {
  return render(
    <ChakraProvider theme={theme}>
      <PlayerProfileView player={player} />
    </ChakraProvider>,
  );
}

describe('PlayerProfileView', () => {
  it('shows the registration fields and hides optional sections that are empty', () => {
    renderView(basePlayer);

    expect(screen.getByText('Alex Doe')).toBeInTheDocument();
    expect(screen.getByText('alex@example.com')).toBeInTheDocument();
    expect(screen.getByText('HJK')).toBeInTheDocument();
    // Stats are always shown, as zeros until the player fills them in.
    expect(screen.getByText(/career stats/i)).toBeInTheDocument();
    expect(screen.getAllByText('0')).toHaveLength(3);
    expect(screen.queryByText(/other information/i)).not.toBeInTheDocument();
  });

  it('shows optional fields once a player has filled them in', () => {
    renderView({
      ...basePlayer,
      height: 182,
      careerStats: { appearances: 40, goals: 12, assists: 7 },
      phone: '+358 40 123 4567',
    });

    expect(screen.getByText('182 cm')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('+358 40 123 4567')).toBeInTheDocument();
  });

  it('shows the Videos section only when the player has added a video', () => {
    const { unmount } = renderView(basePlayer);
    expect(screen.getByText('Videos')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /highlight video 1/i })).toBeInTheDocument();
    unmount();

    renderView({ ...basePlayer, videos: [] });
    expect(screen.queryByText('Videos')).not.toBeInTheDocument();
  });

  it('lists a field the frontend does not know about under "Other information"', () => {
    // Simulates the backend adding a new field later, before the
    // frontend has a dedicated place for it.
    const withNewField = { ...basePlayer, agentNotes: 'Fast on the wing' } as Player;
    renderView(withNewField);

    expect(screen.getByText(/other information/i)).toBeInTheDocument();
    expect(screen.getByText('Agent notes')).toBeInTheDocument();
    expect(screen.getByText('Fast on the wing')).toBeInTheDocument();
  });
});
