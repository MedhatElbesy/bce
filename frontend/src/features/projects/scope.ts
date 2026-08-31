import type { ProjectResponse } from '@/types/projects';

/**
 * A Project List/Create screen's workspace scope. Derived only from
 * WorkspaceProvider's already-validated `current` selection (never a raw
 * route param) — see WorkspaceShellLayout/WorkspaceProvider (Module 61).
 */
export type ProjectListScope =
  | { kind: 'personal' }
  | {
      kind: 'company';
      companyId: string;
      /** Businesses available for the Create-Project business picker (from GET /dashboard/context, not invented). */
      businesses: { id: string; name: string }[];
    }
  | { kind: 'business'; companyId: string; businessId: string };

/**
 * The single source of workspace isolation for Projects: GET /projects
 * returns one flat list across every workspace the caller can access, so
 * this pure filter — never the query cache key — is what stops a Personal
 * screen from showing Company projects or Company A's screen from showing
 * Company B's projects. Every id compared here comes from the caller's own
 * already-authorized WorkspaceProvider selection, never from the project
 * list itself or from a raw URL param.
 */
export function filterProjectsForScope(projects: ProjectResponse[], scope: ProjectListScope): ProjectResponse[] {
  if (scope.kind === 'personal') {
    return projects.filter((p) => p.ownerType === 'individual');
  }
  if (scope.kind === 'company') {
    return projects.filter((p) => p.ownerType === 'company' && p.companyId === scope.companyId);
  }
  return projects.filter((p) => p.ownerType === 'company' && p.businessId === scope.businessId);
}
