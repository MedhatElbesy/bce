import { createContext, useCallback, useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/api/auth';
import { tokenStore } from '@/lib/token-store';
import type { LoginPayload, PublicUser, RegisterPayload } from '@/types/auth';
import { CURRENT_USER_QUERY_KEY, useCurrentUserQuery } from './queries';

export interface AuthContextValue {
  user: PublicUser | null;
  /** True only while the initial current-user check is in flight — not true again on background refetches. */
  isBootstrapping: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<PublicUser>;
  register: (payload: RegisterPayload) => Promise<PublicUser>;
  logout: () => Promise<void>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Owns auth *actions* (login/register/logout) and token-store wiring. The
 * user object itself lives in TanStack Query's cache (useCurrentUserQuery),
 * not duplicated into this context's own state — Module 61 Phase 7's "avoid
 * putting server data into React Context unnecessarily."
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: user, isLoading, isFetching } = useCurrentUserQuery();

  // If the API client force-clears tokens (failed silent refresh on any
  // 401'd request, not just /auth/me), drop the cached user immediately
  // instead of waiting for the next query to naturally fail.
  useEffect(
    () =>
      tokenStore.onClear(() => {
        queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);
      }),
    [queryClient],
  );

  const login = useCallback(
    async (payload: LoginPayload) => {
      const res = await authApi.login(payload);
      tokenStore.setTokens(res);
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, res.user);
      return res.user;
    },
    [queryClient],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const res = await authApi.register(payload);
      tokenStore.setTokens(res);
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, res.user);
      return res.user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    const refreshToken = tokenStore.getRefreshToken();
    tokenStore.clear();
    queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);
    if (refreshToken) {
      // Best-effort server-side revocation — logout must still succeed
      // client-side even if this call fails (offline, already-expired token).
      await authApi.logout(refreshToken).catch(() => undefined);
    }
  }, [queryClient]);

  const value: AuthContextValue = {
    user: user ?? null,
    isBootstrapping: isLoading && isFetching,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
