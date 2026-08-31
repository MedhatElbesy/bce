import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/useAuth';
import { LoadingState } from '@/components/states/LoadingState';

/**
 * Backend remains the actual authorization boundary (every guarded call
 * still enforces itself server-side) — this only prevents rendering
 * protected screens before a session is confirmed, and sends an
 * unauthenticated visitor to sign in with a return path (Module 61 Phase 10).
 */
export function ProtectedRoute() {
  const { isAuthenticated, isBootstrapping } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="w-64">
          <LoadingState rows={2} />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
