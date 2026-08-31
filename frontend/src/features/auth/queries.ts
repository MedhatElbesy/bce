import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/api/auth';
import { ApiError } from '@/types/api';

export const CURRENT_USER_QUERY_KEY = ['auth', 'me'] as const;

/**
 * The one source of the current user — no component duplicates this into
 * local state (Module 61 Phase 7). Runs unconditionally on mount: if no
 * refresh token is stored, the request 401s immediately and the query
 * settles into an error/null state (treated as "not authenticated"); if one
 * is stored, the API client's own 401→refresh→retry cycle (src/api/client.ts)
 * transparently exchanges it for an access token before this resolves — no
 * separate bootstrap/refresh call is written here.
 */
export function useCurrentUserQuery() {
  return useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: authApi.me,
    retry: false,
    staleTime: 60_000,
  });
}

export function useInvalidateCurrentUser() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
}

export function isUnauthenticatedError(error: unknown): boolean {
  return error instanceof ApiError && error.isUnauthorized;
}
