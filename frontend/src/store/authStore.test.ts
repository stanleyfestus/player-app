import { describe, it, expect, afterEach } from 'vitest';
import { useAuthStore } from './authStore';

describe('authStore', () => {
  afterEach(() => {
    useAuthStore.setState({ token: null, role: null, email: null, sessionExpired: false });
    localStorage.clear();
  });

  it('starts logged out', () => {
    const state = useAuthStore.getState();
    expect(state.role).toBeNull();
    expect(state.token).toBeNull();
  });

  it('login() updates the store AND persists to localStorage', () => {
    useAuthStore.getState().login('abc123', 'player', 'alex@example.com');

    // The store itself:
    expect(useAuthStore.getState().role).toBe('player');
    expect(useAuthStore.getState().token).toBe('abc123');

    // The persistence layer underneath it — this is what survives a
    // page refresh, since the store re-reads these on module load.
    expect(localStorage.getItem('authToken')).toBe('abc123');
    expect(localStorage.getItem('authRole')).toBe('player');
    expect(localStorage.getItem('authEmail')).toBe('alex@example.com');
  });

  it('logout() clears both the store and localStorage', () => {
    useAuthStore.getState().login('abc123', 'admin', 'owner@example.com');

    useAuthStore.getState().logout();

    expect(useAuthStore.getState().role).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
    expect(localStorage.getItem('authToken')).toBeNull();
  });

  it('expireSession() logs out AND remembers that the session expired', () => {
    useAuthStore.getState().login('abc123', 'player', 'alex@example.com');

    useAuthStore.getState().expireSession();

    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().sessionExpired).toBe(true);
    expect(localStorage.getItem('authToken')).toBeNull();

    // Logging in again clears the notice.
    useAuthStore.getState().login('new-token', 'player', 'alex@example.com');
    expect(useAuthStore.getState().sessionExpired).toBe(false);
  });
});
