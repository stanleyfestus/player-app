import { useAuthStore } from './store/authStore';
import type {
  AccessTokenResponse,
  CreatePlayerInput,
  LoginInput,
  Player,
  PlayerStatus,
  UpdatePlayerInput,
} from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  // .getState() reads the store's current value directly, without
  // subscribing to it — exactly what a plain (non-component) function
  // like this needs. Using the useAuthStore() hook form is only for
  // React components that should re-render when the value changes.
  const token = useAuthStore.getState().token;
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    // A 401 while we were holding a token means the token is no longer
    // valid (it expired after 12 hours, or the account was deleted). Log
    // the user out so the protected pages send them to the login page.
    // The login calls themselves are left alone: there a 401 simply means
    // "wrong email or password".
    if (res.status === 401 && token && !path.endsWith('/login')) {
      useAuthStore.getState().expireSession();
      throw new Error('Your session has expired. Please log in again.');
    }
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || 'Request failed');
  }
  return res.json();
}

export const api = {
  registerPlayer: (data: CreatePlayerInput) =>
    request<Player>('/players', { method: 'POST', body: JSON.stringify(data) }),

  playerLogin: ({ email, password }: LoginInput) =>
    request<AccessTokenResponse>('/players/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getMyProfile: () => request<Player>('/players/me'),

  updateMyProfile: (data: UpdatePlayerInput) =>
    request<Player>('/players/me', { method: 'PATCH', body: JSON.stringify(data) }),

  // Permanently deletes the logged-in player's own account. The password is
  // sent again as confirmation; the backend refuses with 403 if it is wrong.
  deleteMyAccount: (password: string) =>
    request<{ deleted: boolean }>('/players/me', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    }),

  adminLogin: ({ email, password }: LoginInput) =>
    request<AccessTokenResponse>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  // Admin-only: the player directory (all players, any status). No
  // public equivalent exists — this always sends the admin token.
  adminListPlayers: (status?: PlayerStatus) =>
    request<Player[]>(`/admin/players${status ? `?status=${status}` : ''}`),

  // Just a number: how many profiles are waiting for review (nav badge).
  adminPendingCount: () => request<{ count: number }>('/admin/players/pending-count'),

  adminUpdateStatus: (id: string, status: PlayerStatus) =>
    request<Player>(`/admin/players/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
