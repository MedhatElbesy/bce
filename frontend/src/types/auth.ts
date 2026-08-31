// Mirrors backend/src/users/interfaces/public-user.interface.ts verbatim.
export type UserStatus = 'active' | 'suspended';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  avatar?: string;
  status: UserStatus;
  /**
   * Server-derived, never trusted from a cached copy for an authorization
   * decision beyond simple UI hiding — the backend re-checks on every
   * SystemAdminGuard-protected call regardless of what this says.
   */
  isSystemAdmin: boolean;
}

// Mirrors backend/src/auth/interfaces/auth-response.interface.ts.
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse extends AuthTokens {
  user: PublicUser;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
