import { API_BASE_URL } from '@/lib/env';
import { tokenStore } from '@/lib/token-store';
import { ApiError, NetworkError, type RawApiErrorBody } from '@/types/api';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface RequestOptions {
  body?: unknown;
  /** Skips the Authorization header and the 401-refresh-retry cycle — used only by the two unauthenticated auth calls and by the refresh call itself (avoids refreshing-to-refresh recursion). */
  skipAuth?: boolean;
}

let refreshInFlight: Promise<string | null> | null = null;

async function doFetch(method: Method, path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (!opts.skipAuth) {
    const token = tokenStore.getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (cause) {
    throw new NetworkError(cause);
  }
}

/** One silent refresh attempt, shared across concurrent 401s so a burst of requests doesn't fire the refresh call more than once. */
async function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = tokenStore.getRefreshToken();
      if (!refreshToken) return null;
      try {
        const res = await doFetch('POST', '/auth/refresh', { body: { refreshToken }, skipAuth: true });
        if (!res.ok) return null;
        const data = (await res.json()) as { accessToken: string };
        tokenStore.setAccessToken(data.accessToken);
        return data.accessToken;
      } catch {
        return null;
      }
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function parseBody<T>(res: Response): Promise<T | undefined> {
  if (res.status === 204) return undefined;
  const text = await res.text();
  if (!text) return undefined;
  return JSON.parse(text) as T;
}

async function request<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  let res = await doFetch(method, path, options);

  // Global 401 handling (docs/frontend/Frontend_Architecture.md §8): one
  // silent refresh, retry once, else force logout. Login/register calls
  // pass skipAuth and never enter this branch — a bad-credentials 401 on
  // /auth/login must render inline, not trigger a logout cycle.
  if (res.status === 401 && !options.skipAuth) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      res = await doFetch(method, path, options);
    } else {
      tokenStore.clear();
      throw new ApiError(401, undefined, 'Session expired. Please sign in again.');
    }
  }

  if (!res.ok) {
    const body = await parseBody<RawApiErrorBody>(res).catch(() => undefined);
    throw new ApiError(res.status, body, res.statusText || 'Request failed');
  }

  return (await parseBody<T>(res)) as T;
}

/**
 * The only place in the app that knows the backend's base URL, method
 * verbs, and JSON convention. Every domain-specific service module in
 * src/api/ (auth.ts, navigation.ts, and future ones) is a thin typed
 * wrapper around this. No component or hook calls fetch()/this client
 * directly. Paths are exact backend routes — no /api/v1 prefix
 * (docs/frontend/Frontend_API_Contract_Map.md; ADR-029 still deferred).
 */
export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'body'>) => request<T>('GET', path, options),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body'>) =>
    request<T>('POST', path, { ...options, body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body'>) =>
    request<T>('PATCH', path, { ...options, body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, 'body'>) => request<T>('DELETE', path, options),
};
