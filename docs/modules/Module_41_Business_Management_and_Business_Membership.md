# Module 41 — Business Management & Business Membership

## Status

**IMPLEMENTATION: COMPLETE** (Business + BusinessMembership lifecycle, Default Business creation — Project/Requirement/Library and every other later-module concern explicitly untouched).
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–40. All statements below are static, not observed.

## Objective

Complete the tenancy hierarchy `User → CompanyMembership → Company → Business → BusinessMembership` on top of Module 38's schemas and Modules 39/40's authentication/Company foundation: Business CRUD-minus-delete, BusinessMembership grant/role-change/revoke/leave, Default Business auto-creation on Company creation (V4 ADR-002), and Company-scoped tenant isolation for every Business/BusinessMembership operation.

## Scope

In scope: `Business` create/list/get/update/archive; `BusinessMembership` grant/list/role-change/revoke/leave; integrating Default Business creation into Module 40's existing Company-creation transaction.

Explicitly out of scope (per this task's own restriction list, unchanged): Project, Requirement, Requirement Builder, Library, Rendering, AI, Subscriptions, Dashboards, frontend, WebSockets, queues, notifications, export history, refresh-token rotation. None of these were touched.

## Architecture Alignment

- **Business belongs to exactly one Company** — `Business.companyId` is required and immutable-in-practice (never reassigned by any operation here); no independent Business tenant model was introduced.
- **Company Projects' `Business.companyId === Project.companyId` invariant** — not this module's concern to enforce (Project doesn't exist yet), but nothing here weakens it: `Business` still cannot exist without a `companyId`, so a future Project module has a valid `Business` to check against.
- **Personal Projects** — untouched. Nothing in this module reads, writes, or reasons about `Project` at all; `ownerType`, `ownerUserId` semantics are exactly as Module 38 left them.
- **BusinessMembership authority (V4 ADR-003)** — grant/role-change/revoke are gated by `CompanyMembership.role === company_admin`, never by any Business-level role. `business_admin` exists as an assignable `BusinessRole` value but carries no elevated authority over BusinessMembership itself, exactly as ADR-003 requires ("Business Admin cannot").

## Business Model

Schema unchanged (Module 38, `backend/src/businesses/schemas/business.schema.ts`) — `companyId`, `name`, `description?`, `status` (`active`/`archived`), `createdBy`. No new field added.

- **Create** — `POST /companies/:companyId/businesses`, `company_admin` only (Company-scoped route, reuses Module 40's `CompanyMembershipGuard` unchanged).
- **List** — `GET /companies/:companyId/businesses`, any active Company member.
- **Get / Update / Archive** — `GET|PATCH /businesses/:businessId`, `POST /businesses/:businessId/archive`. These are Business-scoped routes (flat `/businesses/:businessId`, not nested under `:companyId`) — see "Tenant Isolation" below for why. Update/archive require `company_admin`; get requires only active Company membership. No hard delete (`Company` has none either — consistent MVP pattern).

## Default Business Rule

`CompaniesService.create()` (Module 40) now performs three creates inside its existing single Mongoose transaction, not two: `Company`, the creator's `company_admin` `CompanyMembership` (Module 40, unchanged), and now a `Business` named `"Default Business"` via the new `BusinessesService.createDefault(companyId, createdBy, session)`. All three commit or roll back together — if any step throws, `session.withTransaction` discards the whole operation, so a Company can never end up without its Default Business (or vice versa).

No `isDefault` marker was added — `Business`'s own schema comment (Module 38) already states this explicitly: *"the Default Business created alongside a new Company is explicitly a normal, unmarked Business record — nothing downstream needs to distinguish it from any other."* This module's `createDefault()` is simply `create()` called with a fixed name, from inside the Company-creation transaction instead of from a controller — no second onboarding mechanism, no schema change.

**No BusinessMembership is granted on the Default Business** (a Module 41 judgment call — flagged, not literal V4 text). Reasoning: V4 ADR-003 gives Company Admin exclusive authority over Businesses and BusinessMembership *derived from `CompanyMembership`*, not contingent on holding a `BusinessMembership`. Nothing in V4 states the Company creator should additionally receive a `business_admin` row on the Default Business, and this task's own "Company Admin can manage: Businesses within the Company, Business memberships" list does not condition that on membership either. If a future module (Project creation, most likely) turns out to require an active `BusinessMembership` even for a Company Admin to act within a Business, that is a decision for that module — or a V4 clarification — not one to silently make here.

## Business Membership Model

Schema unchanged (Module 38) — `businessId`, `userId`, `role` (`business_admin`/`ba_member`), `status` (`active`/`revoked`), `grantedBy`/`grantedAt` (required), `revokedBy?`/`revokedAt?`.

- **Grant** — `POST /businesses/:businessId/memberships/grant`, `company_admin` only. Body `{ email, role? }` (`role` defaults to `ba_member`). Target must already have a `User` account and an **active `CompanyMembership` on the Business's own Company** — a Module 41 judgment call, directly implied by the stated hierarchy (`CompanyMembership → Company → Business → BusinessMembership`): a user cannot hold Business-level access in a Company they are not a member of. Rejects (`409`) if already active. A previously-`revoked` row is reactivated (`grantedBy`/`grantedAt` refreshed, `revokedBy`/`revokedAt` cleared) rather than duplicated — required by the schema's unique `(businessId, userId)` index.
- **List** — `GET /businesses/:businessId/memberships`, any active Company member (same visibility stance as Module 40's member list — see "Unresolved / Judgment Calls" below).
- **Role change** — `PATCH /businesses/:businessId/memberships/:userId/role`, `company_admin` only.
- **Revoke** — `DELETE /businesses/:businessId/memberships/:userId`, `company_admin` only. Sets `status → revoked`, stamps `revokedBy`/`revokedAt`; the row is never deleted.
- **Leave** — `POST /businesses/:businessId/memberships/leave`, self-service, any member. A carve-out from ADR-003's "Company Admin exclusively revokes", read as governing *third-party* revocation — a member ending their own access is not the same act. Not literal V4 text; flagged as a judgment call, directly mirroring how Module 40 handled Company "leave" the same way.

**No last-`business_admin` protection** — unlike Module 40's Company case. Reasoning: Company Admin's authority over a Business does not depend on holding a `BusinessMembership` (see "Default Business Rule" above), so revoking the last `business_admin` cannot orphan a Business the way removing the last `company_admin` could orphan a Company (nobody left with authority) — a Company Admin can always re-grant one later regardless.

## Authorization Model

Two guards, both built entirely on Module 39's `JwtAuthGuard`/`CurrentUser` — no new authentication mechanism, no duplicated JWT logic:

1. **`CompanyMembershipGuard`** (Module 40, unchanged) — reused as-is for the two `/companies/:companyId/businesses` routes (create, list), exactly like every other Module 40 Company-scoped route.
2. **`BusinessAccessGuard`** (new, `businesses/guards/business-access.guard.ts`) — for every `/businesses/:businessId/*` route. Reads `businessId` from the route param, loads the `Business`, and derives `companyId` **from that document**, never from the request. Looks up the caller's `CompanyMembership` by `(derivedCompanyId, sub)`, requires `active`. An optional `@CompanyRoles(company_admin)` (Module 40's decorator, reused unchanged — same metadata key, same semantics) further restricts specific handlers. Attaches `{business: {id, companyId}, companyMembership: {id, role}}` to the request so services never re-derive it from anything client-supplied.

Full chain as implemented: `JwtAuthGuard → BusinessAccessGuard (derives Company from Business → CompanyMembership lookup → optional role check) → Controller → Service (re-derives companyId independently again for defense-in-depth) → Mongoose`. `BusinessMembershipsService.grant()` in particular re-looks-up the `Business` itself rather than trusting anything passed down, per the explicit "never query a Business only by businessId without validating Company context" instruction.

No Business-level `Permission`/`Resource Ownership` layer exists yet, because Module 41 has no Business-scoped mutable *resource* beyond `Business`/`BusinessMembership` themselves — Projects, Library, etc. are Module 42+.

## Company Admin vs Business Admin — What Was Actually Implemented

Company Admin's implemented authority in this module: create/update/archive Business, grant/role-change/revoke BusinessMembership — all gated purely by `CompanyMembership.role`, never by a `BusinessMembership` row.

Business Admin's implemented authority: **none beyond what any active Company member already has** (viewing a Business and its membership list). This is not an oversight — Module 41 simply has no Business-scoped mutable resource for an elevated Business role to gate yet. `business_admin` is a fully real, assignable, auditable role (grant/revoke/role-change all work), but its practical authority differential only appears once a later module (most likely Project/Library) defines Business-scoped resources for it to administer. Stated plainly here rather than inventing a resource for it to justify existing.

## Tenant Isolation

Every Business-scoped route derives `companyId` from the `Business` document itself (`BusinessAccessGuard`), never from a client-supplied value anywhere in the request — closing exactly the cross-company access path this task named as a risk (a client cannot pair a `businessId` from Company B with any URL/body claim about Company A and have it accepted). `BusinessMembershipsService` independently re-derives the same `companyId` again at the service layer rather than trusting the guard's attached request data, and additionally verifies the *grant target* has active `CompanyMembership` on that same derived `companyId` before allowing `BusinessMembership` to be created — so a Company Admin cannot grant Business access to a user from an entirely different Company.

## API Endpoints

```
POST   /companies/:companyId/businesses
GET    /companies/:companyId/businesses
GET    /businesses/:businessId
PATCH  /businesses/:businessId
POST   /businesses/:businessId/archive
GET    /businesses/:businessId/memberships
POST   /businesses/:businessId/memberships/grant
PATCH  /businesses/:businessId/memberships/:userId/role
DELETE /businesses/:businessId/memberships/:userId
POST   /businesses/:businessId/memberships/leave
```

Namespace is unprefixed (`/companies/*`, `/businesses/*`), consistent with Modules 39/40's `/auth/*`/`/companies/*` choice — still provisional pending a real ADR-029 resolution. No project-wide namespace migration was performed.

## DTO Responsibilities

- `CreateBusinessDto`/`UpdateBusinessDto` — `name` (create: required; update: optional, ≤200 chars), `description?`.
- `GrantMembershipDto` — `email` (valid email), `role?` restricted to `BusinessRole` enum.
- `UpdateMembershipRoleDto` — `role` required, same enum restriction.

All validated by the existing global `ValidationPipe` — unchanged.

## Service Responsibilities

- `BusinessesService` — Business CRUD-minus-delete, plus `createDefault()` for the transactional Company-creation path.
- `BusinessMembershipsService` — grant/list/role-change/revoke/leave, independent tenant-context re-derivation, duplicate/reactivation handling.
- `CompaniesService` (Module 40, modified) — now also calls `BusinessesService.createDefault()` inside its existing transaction. No other change to its logic.

## Transaction Behavior

`CompaniesService.create()`'s single `session.withTransaction()` block now wraps three writes (`Company`, initial `CompanyMembership`, Default `Business`) instead of two. `BusinessesService.createDefault()` accepts and threads through the same `ClientSession` Module 40 already established — no second transaction, no new consistency mechanism introduced. Every other write in this module (`Business` create/update/archive, `BusinessMembership` grant/revoke/leave) is a single-document operation and does not need a transaction.

## Audit Behavior

`BusinessMembership.grantedBy`/`grantedAt` are set on every grant (initial or reactivation-after-revoke); `revokedBy`/`revokedAt` are set on every revoke/leave. Rows are never deleted — `status` transitions between `active`/`revoked`, preserving full history, matching the schema's existing design and Module 40's identical pattern for `CompanyMembership`.

## Test Strategy

Unit tests, mocked Mongoose models/services, no live MongoDB — same pattern as every prior module:

- `businesses/businesses.service.spec.ts` — `createDefault` creates exactly one Business named `"Default Business"`, scoped to the given company, using the given session; `listForCompany` scopes strictly by `companyId`; `findOne`/`update`/`archive` behavior.
- `businesses/guards/business-access.guard.spec.ts` — malformed id, unknown business, companyId derived from the Business document (asserted directly against the `CompanyMembership` lookup call), non-member rejection, role-metadata mismatch, success path attaching `{business, companyMembership}`.
- `business-memberships/business-memberships.service.spec.ts` — unregistered-email rejection, non-Company-member target rejection, duplicate-active rejection, revoked-row reactivation with refreshed audit fields, default-role creation, revoke audit stamping, leave self-stamping, unknown-membership handling.
- `companies/companies.service.spec.ts` (Module 40 file, updated) — `create()` test now also asserts `BusinessesService.createDefault` is called with the correct `companyId`/`createdBy`/`session`, alongside the pre-existing `CompanyMembershipsService.createInitialAdmin` assertion — both inside the one transaction.

Not covered (would require a live MongoDB/replica-set): actual atomic rollback behavior of the three-way transaction under a real failure mid-transaction, and full HTTP-layer guard-ordering.

## Explicit Non-Goals

Everything in this task's own "Scope Restrictions" list (Project, Requirement, Library, Rendering, AI, Subscriptions, Dashboards, frontend, WebSockets, queues, notifications, export history, refresh-token rotation) — none touched. `Company` archive/hard-delete behavior, `CompanyMembership` invite/accept flow, `Module 39` auth flows — all Module 40/39, unmodified except the one `CompaniesService.create()` extension described above.

## Unresolved / Judgment Calls (Reported, Not Silently Resolved)

1. **No BusinessMembership auto-granted on Default Business creation** — see "Default Business Rule" above.
2. **Grant target must already be an active `CompanyMembership` holder on the same Company** — a reasonable hierarchy-consistency inference, not literal V4 text.
3. **"Leave Business" implemented as a self-revoke carve-out** — the task's own instructions flagged this as "where architecturally valid"; implemented, with the reasoning stated above, not asserted as settled V4 text.
4. **No last-`business_admin` protection** — deliberate omission, reasoned above, not an oversight.
5. **Business/BusinessMembership list visibility** — any active Company member can view, not gated to Business members only; no V4 text restricts this further, and over-restricting would itself be inventing an unstated permission boundary.

None of these contradict V4; all are additions V4 leaves unstated, and all are called out here exactly as the task instructed rather than being asserted as already-decided.

## Implementation Status

Business and BusinessMembership lifecycle, plus Default Business auto-creation, implemented and statically reviewed against `FINAL_ARCHITECTURE_DECISIONS_V4.md`, Module 38, Module 39, and Module 40. No Module 38 schema was modified. Module 40's `CompaniesService.create()` was extended (not rewritten) to add the Default Business step inside its existing transaction. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
