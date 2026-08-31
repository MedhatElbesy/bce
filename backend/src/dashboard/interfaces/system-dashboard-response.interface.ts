/**
 * Platform-wide aggregate counts only — no raw documents, no
 * password/token/secret fields, no billing/revenue figures (the
 * `Subscription` schema has no such data to report; see the Module 50
 * doc, "Subscription Aggregation"). Every count spans all Companies —
 * this is the one dashboard type that is intentionally cross-tenant,
 * gated entirely by `SystemAdminGuard` at the route, not by any
 * per-record scoping in this response shape.
 */
export interface SystemDashboardResponse {
  users: { total: number; active: number; suspended: number };
  companies: { total: number; active: number; archived: number };
  businesses: { total: number; active: number; archived: number };
  projects: { total: number; draft: number; active: number; archived: number };
  requirements: {
    total: number;
    draft: number;
    inProgress: number;
    completed: number;
    archived: number;
  };
  subscriptions: {
    total: number;
    active: number;
    cancelled: number;
    expired: number;
  };
}
