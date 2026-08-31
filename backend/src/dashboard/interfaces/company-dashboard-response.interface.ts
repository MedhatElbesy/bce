export interface CompanyDashboardResponse {
  company: { id: string; name: string; status: string };
  /** Present only when a Business context is selected (`:businessId` in the route). */
  business?: { id: string; name: string; status: string };
  /** Always Company-wide, regardless of Business context. */
  membership: { activeCount: number; invitedCount: number };
  /** Always Company-wide, regardless of Business context. */
  businesses: { total: number; active: number; archived: number };
  /** Present only alongside `business` — active BusinessMembership count for that Business. */
  businessMembership?: { activeCount: number };
  /** Company-wide, or filtered to `business` when a Business context is selected. */
  projects: { total: number; draft: number; active: number; archived: number };
  /** Company-wide, or filtered to `business` when a Business context is selected. */
  requirements: {
    total: number;
    draft: number;
    inProgress: number;
    completed: number;
    archived: number;
  };
}
