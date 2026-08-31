import type { WorkspaceSelection } from '@/features/workspace/types';

export interface NavItem {
  label: string;
  to: string;
}

/**
 * Nav item lists per Module 60 Phase 11 / Phase 9 of the current-module
 * spec. Only routes actually wired in this module's router resolve to a
 * real screen; the rest point at placeholder pages until their owning
 * later module lands (they still belong in the nav — hiding a whole
 * section because its screen isn't built yet would misrepresent what the
 * backend already supports).
 */
export function getNavItems(workspace: WorkspaceSelection): NavItem[] {
  if (workspace.type === 'personal') {
    return [
      { label: 'Dashboard', to: '/w/personal' },
      { label: 'Projects', to: '/w/personal/projects' },
      { label: 'Library', to: '/w/personal/library' },
      { label: 'Contributions', to: '/w/personal/contributions' },
    ];
  }
  if (workspace.type === 'company') {
    const base = `/w/company/${workspace.companyId}`;
    return [
      { label: 'Dashboard', to: base },
      { label: 'Businesses', to: `${base}/businesses` },
      { label: 'Projects', to: `${base}/projects` },
      { label: 'Library', to: `${base}/library` },
      { label: 'Members', to: `${base}/members` },
      { label: 'Subscription', to: `${base}/subscription` },
    ];
  }
  if (workspace.type === 'business') {
    const base = `/w/company/${workspace.companyId}/business/${workspace.businessId}`;
    return [
      { label: 'Dashboard', to: base },
      { label: 'Projects', to: `${base}/projects` },
      { label: 'Members', to: `${base}/members` },
    ];
  }
  return [];
}
