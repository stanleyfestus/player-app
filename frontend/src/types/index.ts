// Hand-maintained for now. Once the backend is deployed with Swagger live,
// run:
//
//   npm run generate-types
//
// (pointing at your backend's /docs-json) to produce src/types/api.ts from
// the real OpenAPI spec, then this file switches to re-exporting from there
// instead of declaring these by hand — so nothing that imports from
// '../types' has to change, only this one file.
//
// Note: dates (createdAt, updatedAt, dateOfBirth, since, from, to) are
// typed as `string`, not `Date`. Once data crosses the network as JSON,
// dates arrive as ISO strings.
//
// Fields marked required below are the ones collected at registration, so
// every player has them; the optional ones are added later from the
// player's own profile.

export type PlayerStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type PreferredFoot = 'LEFT' | 'RIGHT' | 'BOTH';

export interface Player {
  id: string;
  email: string;
  fullName: string;
  status: PlayerStatus;

  // Identity (phone and dateOfBirth: visible to admin + the player only)
  avatarUrl?: string;
  phone?: string;
  nationality: string;
  dateOfBirth: string; // ISO date string

  // Physical + playing profile
  height?: number; // cm
  weight?: number; // kg
  positions: string[]; // first one = main position
  preferredFoot: PreferredFoot;

  // Career
  currentClub: {
    name: string;
    league?: string;
    country?: string;
    since?: string;
  };
  previousClubs?: { name: string; from: string; to: string }[];
  careerStats?: {
    appearances: number;
    goals: number;
    assists: number;
  };

  // Presentation
  bio?: string;
  videos: { title?: string; url: string }[];
  socialLinks?: {
    instagram?: string;
    transfermarkt?: string;
    website?: string;
  };
  isAvailableForTransfer?: boolean;

  createdAt: string;
  updatedAt: string;
}

// What a player must provide at registration: enough for an admin to judge
// whether they meet the required level, nothing more. Everything else
// (height, weight, stats, previous clubs, bio, social links, avatar, phone)
// is added later from the player's own profile via the Edit button.
// Players must be 18 or older: the form requires the confirmAdult checkbox
// and the backend rejects any dateOfBirth that makes the player younger
// than 18 (the backend check is the real enforcement).
export interface CreatePlayerInput {
  // Account
  fullName: string;
  email: string;
  password: string;

  // About you
  dateOfBirth: string; // ISO date string
  nationality: string;

  // Football
  positions: string[]; // at least one; first = main position
  preferredFoot: PreferredFoot;
  currentClub: { name: string }; // name 'Without a club' if none
  videos?: { title?: string; url: string }[]; // optional highlight videos
  avatarUrl?: string; // optional profile photo (already shrunk by the browser)

  // "I confirm I am 18 or older" — must be true
  confirmAdult: boolean;
}

// What PATCH /players/me accepts. Every field is optional: only the fields
// sent are changed, and `null` clears an optional field. Status, email,
// password and dateOfBirth can't be edited by the player.
export interface UpdatePlayerInput {
  fullName?: string;
  nationality?: string;
  positions?: string[];
  preferredFoot?: PreferredFoot;
  currentClub?: Player['currentClub'];
  videos?: Player['videos'];
  avatarUrl?: string | null;
  phone?: string | null;
  height?: number | null;
  weight?: number | null;
  previousClubs?: NonNullable<Player['previousClubs']>;
  careerStats?: Player['careerStats'] | null;
  bio?: string | null;
  socialLinks?: Player['socialLinks'] | null;
  isAvailableForTransfer?: boolean | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AccessTokenResponse {
  accessToken: string;
}
