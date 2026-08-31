import { Outlet } from 'react-router-dom';
import { useAuth } from '@/features/auth/useAuth';
import { ForbiddenState } from '@/components/states/StatusStates';

/**
 * Gated on PublicUser.isSystemAdmin from GET /auth/me only — never derived
 * from any Company/Business role (Module 61 Phase 6/11; the JWT itself
 * carries no role claims to derive from even if this tried to).
 */
export function RequireSystemAdmin() {
  const { user } = useAuth();
  if (!user?.isSystemAdmin) return <ForbiddenState />;
  return <Outlet />;
}
