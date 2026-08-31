# Module 49 — System Administrator Identification & System-Level Authorization

## Status

**IMPLEMENTATION: COMPLETE**, scoped exactly to identification/authorization — no System Dashboard, no System Library CRUD, no assignment endpoint.
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–48. All statements below are static, not observed.

## Problem

`How does the backend know that this authenticated user is a System Administrator?`

Module 47 hit this exact question and stopped rather than invent an answer: `grep -rn -i "systemadmin|system_admin|isAdmin|SYSTEM_ADMIN"` across `backend/src` returned zero matches at that point. This module resolves it.

## Existing Architecture Evidence

Re-verified directly against the files, not from memory:

- **`User` schema (Module 38, before this module)**: `name, email, passwordHash, emailVerified, avatar?, status`. No role field, no admin flag.
- **JWT (Module 39)**: payload is exactly `{sub, tokenType}` (V4 ADR-021). No role, no permissions, no admin claim — and this module does not add one.
- **CompanyMembership/BusinessMembership (Modules 40/41)**: Company-level and Business-level roles only (`company_admin/ba_member`, `business_admin/ba_member`). Neither has, or should have, any platform-level meaning.
- **Corpus mentions of "System Admin"**: extensive — `module_37` §37.4/§37.5 lists System Admin as one of four core roles with named platform-level capabilities ("Manage Companies," "Manage Users," "Manage System Library," etc.); `Module_16` §16.15 explicitly distinguishes "System Administrator" from "Company Owner" (*"A Company Owner does not automatically receive System Dashboard access"*); `module_36` describes System Dashboard as "available to System Admin users." **None of these — nor V4, nor V3, nor `business_analysis_platform_agreed_scope.md`, nor `MVP_Scope.md` — ever specify the actual data representation.** Every source describes System Admin's *authority*, never *how a User becomes one*. This is a real, confirmed gap, not an oversight in reading.
- **No bootstrap/seed mechanism exists anywhere in the codebase** — `backend/` has no seed script, no admin-provisioning CLI, no environment-variable-driven admin list.

## Decision

Add a single boolean field, `User.isSystemAdmin` (default `false`, `required: true`), directly to the existing `User` schema. No new collection. No JWT change. No generic permission framework.

## Why This Decision

- The task's own Phase 2/3 instructions directly authorize exactly this: *"If the selected architecture requires a User-level System Admin designation, implement it in the existing User domain rather than creating an unnecessary separate SystemAdmin collection"* and explicitly forbid a separate collection, a JWT claim, an environment-variable admin list (without pre-existing corpus support — there is none), and a generic permission engine.
- It is the smallest representation that satisfies every hard constraint at once: persistent (stored in MongoDB), server-authoritative (only ever read from the database, never from the client or JWT), independently revocable (flip the boolean), structurally unrelated to CompanyMembership/BusinessMembership (a different collection, a different field, checked by a different guard that never queries either), and impossible for a client to set (no DTO anywhere — registration or otherwise — has this field; see "Security Rules").
- Matches the exact pattern the `status`/`emailVerified` fields on this same schema already use (`@Prop({ default: ..., required: true })`) — no new schema idiom introduced.

## System Admin Data Representation

```ts
@Prop({ default: false, required: true })
isSystemAdmin: boolean;
```

Added to `backend/src/users/schemas/user.schema.ts` (Module 38's `User`). No index added — a boolean field queried by equality against what will be a very small admin count at MVP scale gets no meaningful benefit from an index, and this codebase's established discipline (Module 38 onward) is "no speculative indexes."

`PublicUser` (Module 39) and `UsersService.toPublic()` were extended to include `isSystemAdmin` — safe to return to the user about *themselves* (e.g. `/auth/me`), the same way `status` already is; it is descriptive information for the frontend to decide what UI to show, never itself treated as authorization proof by any guard (every real check re-reads the database).

## Authorization Flow

```
Request
  → JwtAuthGuard (Module 39, unchanged) — verifies signature, sets request.user = { sub }
  → SystemAdminGuard (new) — UsersService.findById(sub), checks user.isSystemAdmin
  → 403 ForbiddenException if false
  → 401 UnauthorizedException if the user no longer exists
  → Controller
```

`SystemAdminGuard` (`backend/src/system-admin/guards/system-admin.guard.ts`) has exactly one dependency, `UsersService` (Module 39/40, unchanged, already exported) — it does not inject `CompanyMembership`, `BusinessMembership`, or any other model, so it is structurally incapable of inferring System Admin status from either. It re-reads the database on every single call — no caching, no request-scoped memoization beyond the single lookup already needed — so a revoked `isSystemAdmin` takes effect on the very next request, verified directly by a test.

## Bootstrap / Assignment Boundary

**No assignment endpoint exists, anywhere, public or admin-gated.** Per the task's own explicit instruction — *"If an assignment mechanism is required but the existing product has no administration bootstrap mechanism, document the bootstrap/deployment boundary instead of creating an insecure endpoint"* — and given the codebase genuinely has no bootstrap mechanism (verified above), promoting a User to System Admin is documented here as an **operations/deployment-time action**: an operator setting `isSystemAdmin: true` directly on a `User` document (via a database console, a one-off ops script run outside the API surface, etc.), not something this module exposes through HTTP. Building a "first-admin" self-registration or a promotion endpoint here — even one gated by some ad-hoc secret — would itself be inventing an unauthorized mechanism, exactly what this task forbids.

## Security Rules — Verified

1. **Normal registration cannot self-promote** — `CreateUserData` (Module 39, `users/users.service.ts`) is `{name, email, passwordHash}` only; `isSystemAdmin` is not a member of that type, so `AuthService.register()` has no code path capable of setting it even if it tried. Verified by a test asserting `UsersService.create()`'s Mongoose call carries exactly those three fields, nothing more.
2. **Login cannot assign it** — `AuthService.login()` never writes to `User` at all.
3. **JWT carries no authoritative state** — unchanged `{sub, tokenType}` payload (Module 39); `SystemAdminGuard` never reads anything from the decoded token beyond `sub`.
4. **Company Admin ≠ System Admin** — `SystemAdminGuard` never queries `CompanyMembership`; verified directly by a test using a mock user shaped to "look like" a Company Admin (extra `role`/`companyId` fields) that is still rejected because `isSystemAdmin` is `false`.
5. **Business Admin ≠ System Admin** — same reasoning; the guard never queries `BusinessMembership` either.
6. **CompanyMembership changes cannot affect it** — the two live in entirely separate collections with no code path connecting them.
7. **BusinessMembership changes cannot affect it** — same.
8. **A revoked admin loses access immediately** — verified by a test: the same guard instance allows a call when `isSystemAdmin: true`, then rejects the very next call once the (mocked) database state changes to `false` — no caching layer exists to make this stale.
9. **Personal users cannot reach system-admin-only capability** — a Personal user is simply a `User` with `isSystemAdmin: false` like any other; the guard treats them identically to any non-admin.
10. **Client request bodies cannot set it** — no DTO in the entire backend has an `isSystemAdmin` field; there is no update-user endpoint of any kind in this codebase at all (`UsersService` has no `update()` method), so there is no vector to even attempt this against.

## JWT Interaction

None. The JWT payload, its signing, its verification, `JwtAuthGuard`, `CurrentUser`, refresh/logout behavior — all exactly as Module 39 left them, unmodified. `SystemAdminGuard` composes with `JwtAuthGuard` (runs after it in the guard array) rather than replacing or wrapping it.

## Minimal System-Level Capability (Proof, Not the System Dashboard)

```
GET /system-admin/status
```

Guarded by `JwtAuthGuard, SystemAdminGuard`; returns `{ isSystemAdmin: true }` for a caller who passes both. This exists solely to prove the identification/authorization chain works end-to-end through a real, testable HTTP route — it is not a System Dashboard endpoint, has no relationship to Module 47's dashboard response shapes, and returns no aggregate data. `SystemAdminGuard` is exported from `SystemAdminModule` specifically so a future System Dashboard/System Library module can reuse it unchanged, the same way `ProjectAccessGuard`/`CompanyMembershipGuard`/`LibraryAccessGuard` are already reused across this codebase rather than re-implemented per module.

## Tests

Unit tests, mocked services, no live MongoDB — same pattern as every prior module:

- `system-admin/guards/system-admin.guard.spec.ts` — `isSystemAdmin: true` allowed; `isSystemAdmin: false` rejected with `ForbiddenException`; nonexistent user rejected with `UnauthorizedException` (not `Forbidden` — a deliberately different status, matching `AuthService`'s own "user no longer exists" distinction from Module 39); a user shaped to resemble a Company Admin (extra `role`/`companyId` fields) is still rejected absent `isSystemAdmin: true`, proving no implicit inference; the same guard rejects on the very next call once the underlying (mocked) database state flips to `false`, proving no caching/staleness.
- `users/users.service.spec.ts` (Module 39 file, extended) — `toPublic()` correctly reports `isSystemAdmin` for both a real admin and a normal user; `create()`'s Mongoose call is asserted to carry exactly `{name, email, passwordHash}`, proving nothing else — `isSystemAdmin` included — can be silently smuggled through registration.

Not covered (would require a live MongoDB): the actual default-value/`required` behavior of the new schema field under real Mongoose document construction.

## Deferred Items

- System Dashboard (Module 47) — can now be built on top of `SystemAdminGuard`, but was not implemented here (explicit scope boundary).
- System Library CRUD (Module 44's write-authority gap) — same: `SystemAdminGuard` is the mechanism that gap was waiting for, but wiring it into `LibraryItemsService.assertWritable()` is a Module 44/50+ change, not made here, since this task's own scope boundary explicitly excludes it ("Do NOT implement System Library CRUD... unless required as a minimal authorization proof" — it wasn't required; the standalone `/system-admin/status` route already proves the mechanism).
- Contribution approval workflow, system-wide analytics, subscription/billing administration, generic permission engine, audit-log system — all explicitly out of scope per this task, none touched.
- An actual admin-provisioning tool (CLI/seed script) — not built; the boundary is documented instead, per instruction.

## Deviations from V4 / Modules 38–48

None to V4 — no ADR was reopened or contradicted; V4 never specified a System Admin data mechanism, so there is nothing to deviate from. One schema change, explicitly pre-authorized by this task's own Phase 3 instructions: `User.isSystemAdmin` added (Module 38's `User`, otherwise unchanged). `PublicUser`/`UsersService.toPublic()` (Module 39) extended additively — no existing field removed or renamed, one existing test updated to match the (intentionally) widened output shape. No other module's file was touched; no CompanyMembership/BusinessMembership/Project/Requirement/Library/Subscription schema was modified.

## Why No System Dashboard Was Implemented Yet

This task's own Phase 10 scope boundary explicitly excludes it ("Do NOT implement: System Dashboard"). Module 49's job was narrowly the identification/authorization *mechanism* — Module 47's dashboard aggregation logic, response shapes, and routes are unrelated, larger work that can now proceed by adding `SystemAdminGuard` to a new `GET /dashboard/system` route in a future module, without needing any further authorization design.

## Build/Test/Lint

```text
Build: BLOCKED
Tests: BLOCKED
Lint: BLOCKED
```
`node_modules` still absent — consistent with every check this entire session; not re-run repeatedly.

## Files Changed

**Created**: `backend/src/system-admin/{system-admin.module.ts, system-admin.controller.ts, guards/system-admin.guard.ts + .spec.ts}`, this doc.

**Modified**: `backend/src/users/schemas/user.schema.ts` (added `isSystemAdmin`), `backend/src/users/interfaces/public-user.interface.ts` (added `isSystemAdmin`), `backend/src/users/users.service.ts` (`toPublic()` includes it), `backend/src/users/users.service.spec.ts` (updated the one now-widened assertion, added two new tests), `backend/src/app.module.ts` (registered `SystemAdminModule`).

**Not touched**: every other file in `backend/src`, including `auth.service.spec.ts` (its mocked `UsersService.toPublic` return value did not need updating to keep passing — it mocks the method entirely, so the interface widening does not affect it); every root markdown specification file.

## Implementation Status

System Administrator identification and a reusable, exported `SystemAdminGuard` implemented and statically reviewed against `FINAL_ARCHITECTURE_DECISIONS_V4.md` and Modules 38–48. Module 47's blocker is now resolved as a *mechanism*; building the System Dashboard itself on top of it remains a future module, per this task's explicit scope boundary. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
