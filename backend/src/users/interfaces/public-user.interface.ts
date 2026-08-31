import { UserStatus } from '../schemas/user.schema';

/**
 * The safe, external view of a User — used everywhere a User is returned
 * over the API (auth responses, `/auth/me`). Never includes `passwordHash`.
 */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  avatar?: string;
  status: UserStatus;
  /** Safe to expose to the user themselves (e.g. /auth/me) — it is never trusted as authorization proof; every real check re-reads it server-side (Module 49). */
  isSystemAdmin: boolean;
  /** Points awarded through approved contributions (Module 70). */
  points: number;
}
