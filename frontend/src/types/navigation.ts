// Mirrors backend/src/dashboard/interfaces/navigation-context-response.interface.ts verbatim.
export interface NavigationBusinessEntry {
  id: string;
  name: string;
}

export interface NavigationCompanyEntry {
  id: string;
  name: string;
  /** Caller's own Company-level role, server-derived from CompanyMembership. */
  role: string;
  businesses: NavigationBusinessEntry[];
}

export interface NavigationContextResponse {
  user: { id: string; name: string; email: string };
  personalWorkspaceAvailable: true;
  companies: NavigationCompanyEntry[];
}
