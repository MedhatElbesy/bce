import { Navigate } from 'react-router-dom';

const LAST_WORKSPACE_STORAGE_KEY = 'bap.lastWorkspacePath';

/**
 * /dashboard is a client-side convenience only, not a backend concept
 * (Frontend_Route_Map.md) — it redirects to whichever workspace was last
 * visited, or Personal by default. Read once per mount; the actual
 * remembering happens in AppShell as the user navigates.
 */
export function DashboardRedirectPage() {
  let last: string | null = null;
  try {
    last = localStorage.getItem(LAST_WORKSPACE_STORAGE_KEY);
  } catch {
    // ignore — falls through to the Personal default below
  }
  return <Navigate to={last ?? '/w/personal'} replace />;
}

export { LAST_WORKSPACE_STORAGE_KEY };
