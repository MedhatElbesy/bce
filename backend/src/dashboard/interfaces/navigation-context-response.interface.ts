export interface NavigationCompanyEntry {
  id: string;
  name: string;
  /** The caller's own Company-level role — server-derived from CompanyMembership, never client-supplied. */
  role: string;
  businesses: { id: string; name: string }[];
}

export interface NavigationContextResponse {
  user: { id: string; name: string; email: string };
  /** Every authenticated user has an implicit Personal Workspace — never gated by membership. */
  personalWorkspaceAvailable: true;
  companies: NavigationCompanyEntry[];
}
