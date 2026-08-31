import type { AuthTokens } from '@/types/auth';

/**
 * Access token: in-memory only (module-level variable, not localStorage) —
 * short-lived (JWT_ACCESS_EXPIRES_IN, default 15m backend-side), never
 * persisted across a reload. Refresh token: localStorage — the backend
 * returns it in the JSON body only (no httpOnly cookie is set), so this is
 * the only place the frontend can hold it. See
 * docs/frontend/Frontend_Architecture.md §3 "Token storage" — a
 * recommendation, not a backend-mandated contract.
 */
const REFRESH_TOKEN_STORAGE_KEY = 'bap.refreshToken';

let accessToken: string | null = null;

type Listener = () => void;
const clearListeners = new Set<Listener>();

export const tokenStore = {
  getAccessToken(): string | null {
    return accessToken;
  },

  getRefreshToken(): string | null {
    try {
      return localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  },

  setTokens(tokens: AuthTokens): void {
    accessToken = tokens.accessToken;
    try {
      localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, tokens.refreshToken);
    } catch {
      // localStorage unavailable (private mode, disabled) — refresh token
      // simply won't survive a reload; access token still works this session.
    }
  },

  setAccessToken(token: string): void {
    accessToken = token;
  },

  clear(): void {
    accessToken = null;
    try {
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    } catch {
      // ignore
    }
    clearListeners.forEach((listener) => listener());
  },

  /** Notified when clear() runs — lets AuthProvider react to a forced logout from the API client itself. */
  onClear(listener: Listener): () => void {
    clearListeners.add(listener);
    return () => clearListeners.delete(listener);
  },
};
