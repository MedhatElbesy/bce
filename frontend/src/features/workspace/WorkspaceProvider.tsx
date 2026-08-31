import { createContext, useMemo, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import type { NavigationContextResponse } from '@/types/navigation';
import type { WorkspaceSelection } from './types';
import { useNavigationContextQuery } from './queries';

export interface WorkspaceContextValue {
  /** Derived from the URL, cross-checked against `navigationContext` below — the URL selects, the backend confirms (Frontend_Route_Map.md design principle). */
  current: WorkspaceSelection;
  navigationContext: NavigationContextResponse | undefined;
  isLoading: boolean;
}

// eslint-disable-next-line react-refresh/only-export-components
export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

/**
 * Lightweight by design (Module 61 Phase 9): holds only the current
 * workspace selection and the raw navigation-context response it was
 * derived from. Projects/Requirements/Libraries/Dashboard data are never
 * stored here — those stay TanStack Query, fetched by the screens that
 * need them (later modules).
 */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const params = useParams<{ companyId?: string; businessId?: string }>();
  const { data: navigationContext, isLoading } = useNavigationContextQuery();

  const current: WorkspaceSelection = useMemo(() => {
    if (!params.companyId) return { type: 'personal' };
    if (!navigationContext) return { type: 'unresolved' };

    const company = navigationContext.companies.find((c) => c.id === params.companyId);
    if (!company) return { type: 'unresolved' };

    if (!params.businessId) {
      return { type: 'company', companyId: company.id, companyName: company.name, role: company.role };
    }

    const business = company.businesses.find((b) => b.id === params.businessId);
    if (!business) return { type: 'unresolved' };

    return {
      type: 'business',
      companyId: company.id,
      companyName: company.name,
      role: company.role,
      businessId: business.id,
      businessName: business.name,
    };
  }, [params.companyId, params.businessId, navigationContext]);

  return (
    <WorkspaceContext.Provider value={{ current, navigationContext, isLoading }}>
      {children}
    </WorkspaceContext.Provider>
  );
}
