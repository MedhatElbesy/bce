// Mirrors backend/src/companies/{schemas/company.schema.ts,interfaces/company-response.interface.ts}
// and backend/src/company-memberships/{schemas/company-membership.schema.ts,interfaces/company-membership-response.interface.ts} verbatim.

export type CompanyStatus = 'active' | 'archived';

export interface CompanyResponse {
  id: string;
  name: string;
  description?: string;
  logo?: string;
  status: CompanyStatus;
  createdBy: string;
}

export type CompanyRole = 'company_admin' | 'ba_member';
export type CompanyMembershipStatus = 'invited' | 'active' | 'removed';

export interface CompanyMembershipResponse {
  id: string;
  companyId: string;
  userId: string;
  role: CompanyRole;
  status: CompanyMembershipStatus;
  joinedAt?: string;
}

/** Membership listing joins a thin, safe User summary — never passwordHash. */
export interface CompanyMemberResponse extends CompanyMembershipResponse {
  user: {
    id: string;
    name: string;
    email: string;
  };
}

// Mirrors backend/src/dashboard/interfaces/company-dashboard-response.interface.ts.
// GET /dashboard/company/:companyId with no :businessId in the route never
// returns `business`/`businessMembership` — both stay undefined here.
export interface CompanyDashboardResponse {
  company: { id: string; name: string; status: string };
  membership: { activeCount: number; invitedCount: number };
  businesses: { total: number; active: number; archived: number };
  projects: { total: number; draft: number; active: number; archived: number };
  requirements: { total: number; draft: number; inProgress: number; completed: number; archived: number };
}
