import { useQuery } from '@tanstack/react-query';
import { navigationApi } from '@/api/navigation';
import { useAuth } from '@/features/auth/useAuth';

/**
 * Single source of truth for what the workspace switcher / sidebar can show
 * (Module 61 Phase 8/9 — GET /dashboard/context, never a second frontend
 * authorization computation). Disabled until a user is known so it never
 * fires alongside the initial unauthenticated 401 from the current-user
 * check.
 */
export function useNavigationContextQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['navigation', 'context'],
    queryFn: navigationApi.getContext,
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
}
