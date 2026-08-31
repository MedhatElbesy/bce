# Module 47 — Dashboard & Navigation Backend

## Status

**IMPLEMENTATION: PARTIAL, BY DESIGN.** Personal Dashboard, Company Dashboard (+ Business context), and Navigation/Context are complete. **System Dashboard is explicitly NOT implemented** — a genuine architecture gap, hit as one of this task's own named Critical Stop Conditions, reported rather than worked around. See "System Dashboard — Blocked, Reported" below.
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–46. All statements below are static, not observed.

## Objective

Expose Personal, Company, and (where authorizable) System dashboard data as computed read models over the existing 12 collections — no persisted `Dashboard` entity, no new collection, no schema change — plus a minimal navigation/context read model so a future frontend can build a workspace switcher from real server-side membership state.

## Supported Dashboard Types

- **Personal Dashboard** — implemented.
- **Company Dashboard** — implemented, including a Business-filtered variant (V4: Business has no independent dashboard shell; the same Company Dashboard shape is simply re-scoped, not a second dashboard type).
- **System Dashboard** — **not implemented**. See below.

## System Dashboard — Blocked, Reported (Critical Stop Condition #2)

Before writing any code, the backend was searched for any existing System Admin representation: `grep -rn -i "systemadmin|system_admin|isAdmin|SYSTEM_ADMIN"` across `backend/src` and `.env.example` — **zero matches**. `User` (Module 38, unchanged) has exactly `name, email, passwordHash, emailVerified, avatar?, status`. No role field, no admin flag, no separate System Admin collection, no environment-variable-based admin list — nothing. `FINAL_ARCHITECTURE_DECISIONS_V4.md`/V3 name "System Admin" as a conceptual role (ADR-001's role list, the Final Domain Model's tree diagram) but never specify *how* a `User` becomes or is identified as one — no bootstrap process, no field, no mechanism, anywhere in the corpus or the implementation.

This is exactly this task's own Critical Stop Condition #2 ("System Admin authorization is not actually representable... STOP and report the blocker instead of inventing one") and was already flagged as a known gap in Module 44's own doc ("no System Admin mechanism exists anywhere in Modules 38–43"). Per the explicit instruction not to invent a new role field or authorization claim to fill this gap, **no `GET /dashboard/system` route, no `SystemDashboardService`, and no System-level aggregation code were written.** This is a reported blocker, not a silent omission — implementing System Dashboard requires a prior architecture decision (how System Admin is identified) that does not yet exist.

## Personal Dashboard

`PersonalDashboardService.getDashboard(userId)` — no CompanyMembership or BusinessMembership check anywhere; the query shape itself is the authorization boundary:

- **Projects**: `{ ownerType: individual, ownerUserId: userId }` only — a Company Project can never appear here regardless of the caller's CompanyMembership, because the filter never references `companyId`/`businessId` at all. Counts by `status` (draft/active/archived) plus total.
- **Requirements**: `Requirement` has no `ownerUserId` of its own, so it is reached only via the caller's own Personal Project ids (`projectId: { $in: personalProjectIds }`) — never via `companyId`/`businessId` (which are `null` for a Personal Project's Requirements anyway). Counts by `status` plus total.
- **Personal Library**: reports `{ exists, itemCount }`. **Judgment call**: this method does *not* call `LibrariesService.getOrCreatePersonalLibrary()` — viewing a dashboard is a `GET`, and a read should not have the side effect of provisioning a Library. If none exists yet, it reports `{ exists: false, itemCount: 0 }` rather than creating one. (Module 44's own `GET /libraries/personal` *does* lazy-create — that remains its own, separate, explicitly-requested action; this dashboard read deliberately does not piggyback on it.)

## Company Dashboard

`CompanyDashboardService.getDashboard(companyId)` — Company access itself is established by `CompanyMembershipGuard` (Module 40, reused unchanged on the controller route) *before* this method runs; the service does not re-check membership, the same layering every other Module 40+ service uses with its own guard.

Aggregates, all scoped to `companyId`:
- Company info (`name`, `status`).
- Membership counts: active + invited (from `CompanyMembership.status`).
- Business counts: total, active, archived (derived: `archived = total - active`, since `BusinessStatus` only has those two values).
- Project counts: `{ ownerType: company, companyId }`, by status.
- Requirement counts: `{ companyId }` directly (no join needed — `Requirement.companyId` is already denormalized per Module 38's own design), by status.

## Business Context

`CompanyDashboardService.getBusinessDashboard(companyId, businessId, userId)` — re-shapes the *same* `CompanyDashboardResponse`, not a second response type, matching V4's "no independent dashboard shell" instruction literally.

1. Loads the `Business`; if it doesn't exist **or** `business.companyId !== companyId`, the identical `404 "Business not found in this Company."` is thrown either way — a caller cannot use this to distinguish "wrong company" from "doesn't exist" (closes the explicit "Business belongs to requested Company" / cross-company test case).
2. **Judgment call** — `assertBusinessAccess`: requires `company_admin` on the Company **OR** an active `BusinessMembership` on that specific Business. Not literal V4 text, but the same authority rule `ProjectAccessGuard` (Module 42) already applies to Company-Project access, applied here for the identical reason: without it, `BusinessMembership` would have zero effect on Business-scoped *reads* either, and a plain Company member with no `BusinessMembership` could see every Business's internal numbers just by knowing its id.
3. Company-wide fields (`membership`, `businesses`) stay Company-wide even in Business context — they describe the Company, not the Business. `projects`/`requirements` are re-scoped to `businessId` instead of `companyId`. `businessMembership.activeCount` (active `BusinessMembership` count for that Business) is added.

## System Dashboard

Not implemented — see above.

## Navigation / Context

`NavigationContextService.getContext(userId)` — one endpoint, not several, per the "do not invent unnecessary APIs" instruction. Returns:
- `user` summary.
- `personalWorkspaceAvailable: true` — always, unconditionally; a Personal Workspace is never gated by any membership.
- `companies[]` — every Company with an ACTIVE `CompanyMembership`, each with the caller's own server-derived `role` and a `businesses[]` list.

**Judgment call** on the `businesses[]` list per Company: a `company_admin` sees every Business in that Company; anyone else sees only Businesses where they hold an active `BusinessMembership`. Reasoning: this is a navigation/switcher list — showing a Business the caller cannot actually open (per the same authority rule Business Context above uses) would be misleading, not merely a stricter-than-necessary filter.

## API Endpoints

```
GET /dashboard/personal
GET /dashboard/company/:companyId
GET /dashboard/company/:companyId/business/:businessId
GET /dashboard/context
```

`/dashboard/*` is unprefixed, consistent with every prior module's own temporary namespace choice (`/auth/*`, `/companies/*`, `/projects/*`, ...) — **not** a claim that ADR-029 is now resolved or that `/dashboard` is a final global convention. No `GET /dashboard/company` (no-param variant) was added — with no `:companyId`, there is nothing to disambiguate which Company's data to return, and `GET /dashboard/context` already lists every Company the caller belongs to; adding an ambiguous no-param route would be exactly the "unnecessary duplicate endpoint" this task warns against. No `GET /dashboard/system` — see above.

## Authorization / IDOR

| Route | Guard | Additional check |
|---|---|---|
| `GET /dashboard/personal` | `JwtAuthGuard` | Query-shape-only — `ownerUserId: sub` is structural, never a separate check |
| `GET /dashboard/company/:companyId` | `JwtAuthGuard`, `CompanyMembershipGuard` (Module 40, reused) | none needed — guard is sufficient |
| `GET /dashboard/company/:companyId/business/:businessId` | `JwtAuthGuard`, `CompanyMembershipGuard` (base Company check) | `assertBusinessAccess` (service-layer, above) |
| `GET /dashboard/context` | `JwtAuthGuard` | none — every returned field is derived from the caller's own membership rows |

No `companyId`/`businessId`/role is ever accepted from a request body anywhere in this module — every dashboard route takes its tenant context only from the route param (itself guard-verified) or, for Personal/Navigation, from the JWT `sub` alone.

## Query / Read-Model Strategy

Every number is a fresh `countDocuments`/`find` query — nothing cached, nothing materialized, no `dashboards` collection, no Redis. Independent counts within one dashboard call run via `Promise.all` (e.g. membership + business + project + requirement counts fetched concurrently, not sequentially) to avoid the obvious N+1/serial-latency pattern this task warned against, without introducing any actual caching infrastructure.

## Tests

Unit tests, mocked Mongoose models, no live MongoDB — same pattern as every prior module:

- `dashboard/personal-dashboard.service.spec.ts` — user-not-found; every Project count query is asserted to carry `ownerType=individual` + the caller's own `ownerUserId` and never `companyId`/`businessId`; Requirement counts are asserted to be scoped via `projectId: {$in: [...]}` from the caller's own Personal Projects, never `companyId`; Personal Library reports correctly for both the exists and does-not-exist cases.
- `dashboard/company-dashboard.service.spec.ts` — company-not-found; Company Dashboard's Project/Requirement filters asserted to use `companyId` with no `businessId`; Business Dashboard: unknown Business, cross-company Business (different `companyId`) both rejected identically; access rejected for a caller with neither `company_admin` nor `BusinessMembership`; a `company_admin` is allowed without any `BusinessMembership` lookup ever running; Business Dashboard's Project/Requirement filters asserted to use `businessId` with no `companyId`.
- `dashboard/navigation-context.service.spec.ts` — user-not-found; `personalWorkspaceAvailable` always `true`; Company list scoped to `status=active` membership only; a `company_admin` sees all Businesses with zero `BusinessMembership` lookups; a plain member sees only their own active-`BusinessMembership` Businesses, filter asserted directly.

Not covered (would require a live MongoDB): actual aggregate query performance at scale, and full HTTP-layer guard-ordering.

## Architectural Decisions Reused

- `JwtAuthGuard`, `CurrentUser` (Module 39) — unchanged.
- `CompanyMembershipGuard` (Module 40) — unchanged, reused on both Company-scoped routes.
- The `company_admin` OR active-`BusinessMembership` authority pattern (first established by `ProjectAccessGuard`, Module 42; reused again by Module 45's Builder and Module 46's Rendering Engine) — applied here for the third time, to Business-scoped dashboard reads.

No new authorization mechanism, no new guard class, was introduced by this module.

## Judgment Calls (Summary — Each Also Called Out Inline Above)

1. Personal Library dashboard summary never lazily creates a Library (unlike Module 44's own `GET /libraries/personal`).
2. Business-context dashboard access requires `company_admin` OR active `BusinessMembership`, not bare `CompanyMembership`.
3. Navigation's per-Company Business list is filtered to what the caller can actually enter, not "every Business in the Company" for everyone.
4. No no-param `GET /dashboard/company` route — avoided as an unnecessary/ambiguous duplicate of `GET /dashboard/context`.

None of these contradict V4; each fills a gap V4 leaves unstated, and is labeled as a judgment call here rather than presented as settled architecture.

## Deferred Decisions

- System Dashboard — blocked pending a System Admin identification mechanism (see above); this is the single largest open item from this module.
- ADR-029 API namespace — untouched, same provisional stance as every prior module.
- Any dashboard "recent activity" / time-series metric — not implemented; nothing in the current schema set (no audit-log/event collection) supports it without inventing new persistence, which this task explicitly forbids.

## Deviations from V4 / Modules 38–46

None. No schema was modified. No existing module's file was changed except the two purely-additive wiring edits (`app.module.ts`, adding `DashboardModule`) needed to register a genuinely new top-level module — no existing route, guard, or service behavior was altered.

## Files Changed

**Created**: `backend/src/dashboard/{dashboard.module.ts, dashboard.controller.ts, personal-dashboard.service.ts + .spec.ts, company-dashboard.service.ts + .spec.ts, navigation-context.service.ts + .spec.ts, interfaces/{personal-dashboard-response,company-dashboard-response,navigation-context-response}.interface.ts}`, this doc.

**Modified**: `backend/src/app.module.ts` — one import + one entry in the `imports` array, registering `DashboardModule`.

**Not touched**: every other file in `backend/src`; every root markdown specification file.

## Verification Status

```text
Build: BLOCKED
Tests: BLOCKED
Lint: BLOCKED
```
`node_modules` still absent — consistent with every check this entire session; not re-run repeatedly. Static review performed instead: no `any` (grepped, only an English-word false-positive in a comment), no circular module imports (grepped, confirmed), route params never trusted for tenant/role claims (read directly from each file above), no schema modified, no secrets/`.env`/`node_modules` in git status, no root markdown file modified.

## Implementation Status

Personal Dashboard, Company Dashboard (+ Business context), and Navigation/Context implemented and statically reviewed against `FINAL_ARCHITECTURE_DECISIONS_V4.md` and Modules 38–46. System Dashboard explicitly deferred/blocked and reported, not implemented. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
