# Module 40 — Company & Membership Management

## Status

**IMPLEMENTATION: COMPLETE** (Company + CompanyMembership lifecycle only — Business/BusinessMembership explicitly out of scope, per this task's own Critical Rule).
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Module 38 and Module 39. All statements below are static, not observed.

## Objective

Implement the Company and CompanyMembership lifecycle on top of the existing Module 38 schemas and Module 39 authentication foundation: Company creation/retrieval/update/archive, member invitation/acceptance/role-management/removal, and server-side Company-level authorization (`company_admin` vs `ba_member`), per `FINAL_ARCHITECTURE_DECISIONS_V4.md` ADR-001.

## Responsibilities / Entities Involved

- `Company` (Module 38 §companies) — read/written by this module for the first time; no schema change.
- `CompanyMembership` (Module 38 §companymemberships) — read/written by this module for the first time; no schema change.
- `User` (Module 39) — looked up by email for invitations, via the existing `UsersService`.
- Nothing else. `Business`, `BusinessMembership`, `Project`, and every other Module 38 collection are untouched.

## Architecture Decisions Superseded (Reviving Them Would Be a Regression — Reported Per Instruction)

Two historical modules that inform Company/Membership behavior were written under a **flat-membership, no-Company-Admin** model, and are explicitly superseded by `FINAL_ARCHITECTURE_DECISIONS_V4.md`'s carried-forward ADR-001 (`FINAL_ARCHITECTURE_DECISIONS_V3.md`'s Superseded Decisions Log lists both by name):

- `Module_30_Company_Management_&_Invitations.md` §30.46/§30.48 — "There is no Role-Based Authorization inside Company in the MVP", "Company Admin: NO", "Company Roles: NO — MVP".
- `Module_7_User_Company_Membership_Management.md` — "There is no Company Admin role in the MVP. The Company Owner is the only person who can invite or remove Company Members."

This module follows V4/ADR-001 (`company_admin` / `ba_member` real RBAC), **not** these two documents' authorization model. Their endpoint shape and lifecycle vocabulary (invite → accept → active, remove, leave, archive, duplicate-membership prevention) is still a reasonable and reused reference — only their "no roles, creator-only" authorization stance was silently-supersedable and is not followed. `Module_30` §30.47's separate, still-valid rule — `Company.createdBy` does not imply Admin — is followed here: `createdBy` is audit-only, and the initial `company_admin` membership is created as an explicit, separate `CompanyMembership` row, never inferred from `createdBy` at authorization time.

## Company Lifecycle

- **Create** (`POST /companies`) — any authenticated user. Creates the `Company` document and the creator's `CompanyMembership` (`role: company_admin`, `status: active`, `joinedAt: now`) inside one Mongoose transaction (`session.withTransaction`) — the safest available consistency mechanism in this stack, so a Company can never exist without its initial admin membership, or vice versa.
- **Read** — `GET /companies` (companies the caller has an ACTIVE membership in), `GET /companies/:companyId` (any active member).
- **Update** — `PATCH /companies/:companyId` (`name`/`description`/`logo`), `company_admin` only.
- **Archive** — `POST /companies/:companyId/archive` (`status → archived`), `company_admin` only. No hard delete — `Module_30` §30.48 explicitly states "Hard Delete Company: NO — MVP", matching the `Company` schema (which has no delete path).

## Company Membership Lifecycle

`CompanyMembershipStatus` (`invited` / `active` / `removed`) already anticipates the full invite lifecycle without a separate entity — see "Invitation Model" below.

- **Invite** — `POST /companies/:companyId/members/invite`, `company_admin` only. Body `{ email, role? }` (`role` defaults to `ba_member`). Target must already have a `User` account (`404` otherwise — no invite-by-email-to-a-stranger flow, since there is nowhere in the approved schema to persist an unregistered invitee). Rejects (`409`) if already an active or invited member. A previously-`removed` row is reactivated in place (`status → invited`, role updated) rather than inserting a second document — required by `CompanyMembership`'s existing unique `(companyId, userId)` index, and matches `module_37`'s "if a removed User is invited again" expectation.
- **Accept** — `POST /companies/:companyId/members/accept`, the invited user only (their own `sub`, from the JWT — never a token/link, see below). Transitions `invited → active`, sets `joinedAt`.
- **List** — `GET /companies/:companyId/members`, any active member. Returns every non-`removed` membership (so pending invites are visible to members too) joined with a safe `{id, name, email}` summary of the `User` — never `passwordHash`.
- **Change role** — `PATCH /companies/:companyId/members/:userId/role`, `company_admin` only.
- **Remove** — `DELETE /companies/:companyId/members/:userId`, `company_admin` only. Sets `status → removed`; the row is never deleted (Module 38's own comment on this schema: "Never removed from the collection — status transitions to `removed` instead").
- **Leave** — `POST /companies/:companyId/leave`, any active member, self only.

### Last-Admin Protection (a Module 40 judgment call — flagged, not literal V4/spec text)

Role-change (demotion), removal, and leave all reject with a clear error if the target is the company's only remaining active `company_admin`. Nothing in the corpus states this explicitly, but without it a Company could be permanently locked out of admin-gated operations (nobody left who can re-promote anyone, and no System Admin override exists in this module). This is the one place this module adds behavior beyond what was explicitly written down, and it is called out here rather than silently assumed.

## Authorization Rules

Enforced by `CompanyMembershipGuard` (`company-memberships/guards/company-membership.guard.ts`), reused across both `CompaniesController` and `CompanyMembershipsController` — not a new authentication mechanism, built entirely on Module 39's `JwtAuthGuard`/`CurrentUser`:

1. `JwtAuthGuard` runs first (Module 39, unchanged) — establishes `request.user.sub`.
2. `CompanyMembershipGuard` reads `companyId` **only from the route param**, never the body. Invalid ObjectId → `400`. Unknown Company → `404`.
3. Looks up `CompanyMembership` by `(companyId, sub)` — never by a client-supplied membership id — and requires `status: active`. No match → `403`. An `invited`-but-not-yet-accepted user has no access to anything company-scoped (this is exactly why `accept` cannot go through this guard — see below).
4. An optional `@CompanyRoles(CompanyRole.COMPANY_ADMIN)` handler decorator (read via `Reflector`) further restricts to that role. Its absence means "any active member", not "skip the check".
5. The resolved `{ id, role }` is attached to `request.companyMembership` so downstream code never re-derives it from anything client-supplied.

`POST /companies/:companyId/members/accept` is the one route under this controller that only carries `JwtAuthGuard`, not `CompanyMembershipGuard` — an invited user by definition has no `active` membership yet, so the full guard would reject the exact person who needs to call it. The service method (`accept`) independently re-derives `companyId` from the route param and `userId` from the verified JWT `sub`, and only operates on that exact user's own `invited` row — there is no way to accept on someone else's behalf.

No role, permission, or company context is ever read from the JWT (Module 39 already guarantees the token carries only `{sub, tokenType}`); every check here queries `CompanyMembership` fresh, per V4 ADR-022.

## Company Admin Behavior

The user who creates a Company is made `company_admin` via an explicit `CompanyMembership` row, created transactionally with the `Company` itself — not inferred from `Company.createdBy` at request time (`Module_30` §30.47's rule, followed literally). No separate "owner" concept exists, as instructed.

## Invitation Model — No Separate `Invitation` Entity (Reported, Not Silently Decided)

The approved Module 38 schema set has exactly 12 collections; there is no `Invitation`/`invitation` collection, and none was added here — adding one would be a schema change well beyond "smallest possible" and outside this task's explicit "do not redesign Module 38" instruction. Instead, "inviting" a member is represented entirely by `CompanyMembership.status = invited`, which the schema already supports (optional `joinedAt`, exactly matching "absent until accepted"). This is a deliberate, reported scope boundary, with real consequences:

- **No email is sent.** There is no email/notification infrastructure anywhere in this backend. An invited user only discovers their invitation by calling `GET /companies/:companyId/members` (if they already know the company) — there is no "my pending invitations across all companies" endpoint either, since answering it well would need either a `CompanyMembership` collection scan by `userId` (workable, but not requested) or new infrastructure. Not implemented; flagged as a real product gap, not invented around.
- **No invitation token/link.** `module_30`'s `POST /invitations/:token/accept` model (anonymous accept via a mailed link, potentially before the invitee even has an account) is not implemented — acceptance here is `POST /companies/:companyId/members/accept` by an already-authenticated, already-registered user.
- **No resend/cancel.** Both are meaningless without a token-based invitation to resend or cancel; not implemented.

If email-based invitations to not-yet-registered users are required later, that is a genuine Module 38 schema-extension decision (a new `Invitation` collection or equivalent) and should go through the same review process every other schema decision in this project has — not be added quietly inside a later module.

## API Namespace

Unprefixed `/companies/*`, matching Module 39's `/auth/*` choice, for internal consistency. This remains provisional pending a real ADR-029 resolution — same caveat as Module 39's doc; no project-wide namespace migration was performed here.

## Validation

- `CreateCompanyDto`/`UpdateCompanyDto`: `name` required (create) / optional (update), non-empty, ≤200 chars; `description`/`logo` optional strings.
- `InviteMemberDto`: `email` must be a valid email; `role` optional, restricted to the `CompanyRole` enum (`company_admin` | `ba_member`) — a client cannot submit an arbitrary role string.
- `UpdateMemberRoleDto`: `role` required, same enum restriction.
- All validated by the existing global `ValidationPipe` (`whitelist`, `transform`, `forbidNonWhitelisted` — unchanged from the scaffold).

## Security Considerations

- `companyId` and Company-level role are never taken from the request body for authorization purposes — always from the route param + a fresh `CompanyMembership` lookup.
- A client cannot self-assign `company_admin`: `InviteMemberDto.role` only affects the invitee's row, and only a caller who already passed the `CompanyMembershipGuard` + `@CompanyRoles(company_admin)` check can call `invite` or `updateRole` at all.
- Membership lookups are always scoped by `companyId` — a membership id is never trusted or looked up in isolation, closing the "arbitrary membership ID" cross-tenant risk named in the task brief.
- `passwordHash` never appears in any response — `listMembers` populates only `name email` off `User`, mirroring Module 39's `toPublic()` discipline.
- Personal Workspace is untouched: nothing in this module reads or writes `Project`/`Requirement`/anything Personal-scoped; a user with zero `CompanyMembership` rows is simply absent from every response here, never defaulted into a Company context.

## Test Coverage

Unit tests, mocked Mongoose models/services (no live MongoDB), matching the established pattern:

- `companies/companies.service.spec.ts` — transactional create wires the initial `company_admin` membership correctly; `findOne`/`update` handle missing companies; `update` only touches provided fields; `archive` sets `status`; `findMine` scopes strictly to the caller's active-membership company ids.
- `company-memberships/company-memberships.service.spec.ts` — invite: unknown email, duplicate active/invited rejection, removed-row reactivation (no duplicate insert), default role; accept: no-pending-invite rejection, correct activation; last-admin protection across `updateRole`/`remove`/`leave`; unknown-membership handling.
- `company-memberships/guards/company-membership.guard.spec.ts` — malformed id, unknown company, no active membership, role-metadata mismatch, and the success path attaching exactly `{id, role}` to the request.

Not covered by an automated test (would require an integration/e2e harness against a live MongoDB, out of this task's unit-test scope): the actual atomicity of the Mongoose transaction under a real replica-set connection, and full HTTP-layer routing/guard-ordering behavior.

## Dependencies

- **Module 38**: `Company`, `CompanyMembership`, `User` schemas — used as-is, unmodified.
- **Module 39**: `JwtAuthGuard`, `CurrentUser`, `AuthenticatedRequest`, `UsersService.findByEmail` — reused directly, no duplicate authentication logic added.

## Deferred / Explicitly Out of Scope

- Business Management / `BusinessMembership` — excluded by this task's own Critical Rule. Consequence: a newly created Company has **zero** Businesses until a future module creates one, temporarily inconsistent with V4 ADR-002's "Default Business auto-created at Company creation." Not silently resolved either way — flagged here as the direct, expected result of this task's explicit scope boundary.
- Email-based invitations, invitation tokens, resend/cancel — see "Invitation Model" above.
- A cross-company "my pending invitations" endpoint.
- ADR-029 API namespace finalization.

## Implementation Status

Company and CompanyMembership lifecycle implemented and statically reviewed against `FINAL_ARCHITECTURE_DECISIONS_V4.md`, Module 38, and Module 39. No Module 38 schema was modified. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
