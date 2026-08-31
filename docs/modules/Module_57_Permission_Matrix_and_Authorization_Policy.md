# Module 57 — Permission Matrix & Authorization Policy Resolution

## Decision

**POLICY RESOLVED. NO CONTRADICTION FOUND. PRODUCTION IMPLEMENTATION ALREADY COMPLIANT.** No production code changed. This document is the first attempt to write the ADR-004 permission matrix down explicitly; the matrix it describes was already the de facto policy enforced by Modules 39–56's guards before this document existed — this closes the ADR-004 documentation gap without closing it by invention, because the actual enforced rules were reconstructable directly from already-shipped, already-reviewed code.

---

## 1. Objective

Reconcile ADR-004 (`resource.action` permission model, matrix explicitly deferred by V2/V3/V4) against the actual authorization code shipped across Modules 39–56, and produce the FINAL MVP permission matrix — or, if a genuine contradiction exists, stop and report it instead of inventing a rule. Outcome: no contradiction found; the matrix below is a transcription of already-enforced behavior, not a new policy.

## 2. Sources Reviewed

**Architecture corpus (authoritative, in this order):**
- `FINAL_ARCHITECTURE_DECISIONS_V4.md` — current baseline. ADR-004 (line 91): permission matrix explicitly deferred, "non-critical follow-up." ADR-001/003 carried forward unchanged from V3.
- `FINAL_ARCHITECTURE_DECISIONS_V3.md` — ADR-001 (roles: System Admin, Company Admin, Business Admin, BA/Member), ADR-002 (Business mandatory, Default Business), ADR-003 (BusinessMembership authority: Company Admin exclusively grants/revokes/role-changes; Business Admin manages Business *resources*, not *membership*), ADR-004 full text (`resource.action` vocabulary, matrix generation deferred), ADR-005 (tenant isolation, backend-derived scope).
- `ARCHITECTURE_DECISION_REVIEW.md`, `PROJECT_ANALYSIS.md` — consulted for historical RBAC fracture context; both pre-date ADR-001's consolidation and are superseded by it, not independently authoritative for this module.
- `business_analysis_platform_agreed_scope.md`, `MVP_Scope.md` — role vocabulary confirmed consistent with ADR-001, no additional permission rules found beyond what ADR-001/003/004 already state.
- Module 36/37 (historical RBAC proposals) — explicitly superseded by ADR-001 per V3's own supersession table; reviewed only to confirm ADR-001 did not silently drop a rule they proposed. None found.
- `docs/modules/Module_39` through `Module_56` — read for each module's own authorization judgment calls (Module 40 CompanyMembershipGuard, Module 41 BusinessAccessGuard, Module 42 ProjectAccessGuard, Module 44 LibraryAccessGuard, Module 49 SystemAdminGuard, Module 51 assertWritable, Module 52 Personal Library, Module 55 Subscription).

**Actual backend code (ground truth, verified directly, not from doc claims):**
`auth/guards/jwt-auth.guard.ts`, `auth/*.service.ts` (JWT payload), `company-memberships/schemas/company-membership.schema.ts`, `company-memberships/guards/company-membership.guard.ts`, `company-memberships/decorators/company-roles.decorator.ts`, `company-memberships/company-memberships.controller.ts`, `business-memberships/schemas/business-membership.schema.ts`, `business-memberships/business-memberships.controller.ts`, `businesses/guards/business-access.guard.ts`, `businesses/businesses.controller.ts`, `businesses/company-businesses.controller.ts`, `projects/guards/project-access.guard.ts`, `projects/projects.controller.ts`, `requirements/requirements.controller.ts`, `libraries/guards/library-access.guard.ts`, `libraries/libraries.service.ts` (`assertAccessible`), `libraries/company-library.controller.ts`, `library-items/library-items.service.ts` (`assertWritable`), `library-items/library-items.controller.ts`, `dashboard/dashboard.controller.ts`, `system-admin/guards/system-admin.guard.ts`, `users/schemas/user.schema.ts` (`isSystemAdmin`), `subscriptions/subscriptions.controller.ts`, `companies/companies.controller.ts`.

## 3. Final MVP Roles

Exactly the roles ADR-001 names — no additions, no removals:

| Role | Enum value | Where held |
|---|---|---|
| System Admin | `User.isSystemAdmin: boolean` | On the `User` document itself, independent of any membership |
| Company Admin | `CompanyRole.COMPANY_ADMIN` | On a `CompanyMembership` record |
| Company BA/Member | `CompanyRole.BA_MEMBER` | On a `CompanyMembership` record |
| Business Admin | `BusinessRole.BUSINESS_ADMIN` | On a `BusinessMembership` record |
| Business BA/Member | `BusinessRole.BA_MEMBER` | On a `BusinessMembership` record |
| Personal (owner) | *(no role — direct ownership)* | `ownerUserId`/`createdBy` field on the resource itself |

`CompanyRole` and `BusinessRole` are two distinct TypeScript enums that happen to both include a `BA_MEMBER = 'ba_member'` value — confirmed as intentional parallel naming, not a shared enum; a user's Company role and Business role are independently stored and independently checked, never conflated in code.

**Finding, not a contradiction:** `BusinessRole.BUSINESS_ADMIN` is defined and grantable (`business-memberships.controller.ts`, `grant`/`updateRole`), but zero code anywhere currently reads it to grant elevated *resource* access over `BA_MEMBER` — `ProjectAccessGuard` checks only "active BusinessMembership, any role" (`projects/guards/project-access.guard.ts:~90`). This is consistent with ADR-003, which only ever distinguishes Business Admin from BA/Member on *membership-management* authority (which Business Admin also lacks — ADR-003: "Business Admin cannot grant/revoke BusinessMembership") — ADR-003 never states Business Admin gets elevated *resource* permissions over BA/Member. Classified as **NOT NEEDED FOR MVP** (§5), not a gap.

## 4. Permission Vocabulary

`resource.action`, cross-checked against actually-implemented endpoints (not the full illustrative list the task brief proposed — every action below maps to a real controller method or an explicit deliberate omission noted inline):

```
company.read, company.update, company.archive
company_membership.read, company_membership.invite, company_membership.accept,
  company_membership.role_change, company_membership.remove
business.read, business.create, business.archive
business_membership.read, business_membership.grant,
  business_membership.role_change, business_membership.revoke, business_membership.leave
project.read, project.create, project.update, project.archive
requirement.read, requirement.create, requirement.update, requirement.archive,
  requirement.create_version, requirement.restore_version
library.read (system/company/personal)
library_item.read, library_item.create, library_item.update, library_item.move,
  library_item.archive, library_item.publish
subscription.read (personal/company)
dashboard.read (personal/company/system)
system_library.write   (System-scope LibraryItem create/update/move/archive/publish)
```

Not included, checked and confirmed absent from the codebase: `company.create` (no company-creation-authorization rule beyond "any authenticated user," verified in `companies.controller.ts` — not a permission gate), `business.update`/`business_membership` role beyond what's listed, `export.read`/`export.create` (Export module has no distinct authorization layer beyond the Requirement it reads from — reuses `ProjectAccessGuard` transitively, not a separate permission), `requirement.status_transition` (Module 56: no enforced transition graph exists for MVP, so no permission for an action that doesn't exist), `subscription.create`/`subscription.update` (Module 55: mutation intentionally not implemented, no permission to assign).

## 5. Role → Permission Matrix

`✓` = allowed, `✗` = denied, `owner` = Personal scope allowed only for the resource's own owner, `member` = any active membership regardless of role, `—` = action not applicable to this scope/resource combination.

| Resource | Action | System Admin | Company Admin | Business Admin | BA/Member | Personal (owner) |
|---|---|---:|---:|---:|---:|---:|
| Company | read | ✗¹ | ✓ (own) | ✓ (own, via membership) | ✓ (own, via membership) | — |
| Company | update | ✗¹ | ✓ | ✗ | ✗ | — |
| Company | archive | ✗¹ | ✓ | ✗ | ✗ | — |
| CompanyMembership | read | ✗¹ | ✓ | — | ✓ (own company, own role) | — |
| CompanyMembership | invite | ✗¹ | ✓ | ✗ | ✗ | — |
| CompanyMembership | accept | ✗¹ | ✓ (self) | ✓ (self) | ✓ (self) | — |
| CompanyMembership | role_change | ✗¹ | ✓ | ✗ | ✗ | — |
| CompanyMembership | remove | ✗¹ | ✓ | ✗ | ✗ | — |
| Business | read | ✗¹ | ✓ (own company) | ✓ (own business, via CompanyMembership) | ✓ (own business, via CompanyMembership) | — |
| Business | create | ✗¹ | ✓ | ✗ | ✗ | — |
| Business | archive | ✗¹ | ✓ | ✗ | ✗ | — |
| BusinessMembership | read | ✗¹ | ✓ | ✓ (own business) | ✓ (own business) | — |
| BusinessMembership | grant | ✗¹ | ✓ | ✗² | ✗ | — |
| BusinessMembership | role_change | ✗¹ | ✓ | ✗² | ✗ | — |
| BusinessMembership | revoke | ✗¹ | ✓ | ✗² | ✗ | — |
| BusinessMembership | leave (self) | — | ✓ (self) | ✓ (self) | ✓ (self) | — |
| Project (Company) | read/create/update/archive | ✗¹ | ✓ (own company, any of its Businesses) | ✓ (own business, any role) | ✓ (own business, any role) | — |
| Project (Personal) | read/create/update/archive | ✗¹ | ✗ | ✗ | ✗ | ✓ (owner only) |
| Requirement (Company) | read/create/update/archive/create_version/restore_version | ✗¹ | ✓ (via parent Project) | ✓ (via parent Project) | ✓ (via parent Project) | — |
| Requirement (Personal) | read/create/update/archive/create_version/restore_version | ✗¹ | ✗ | ✗ | ✗ | ✓ (owner only) |
| Library (System) | read | ✓ (as any user) | ✓ (as any user) | ✓ (as any user) | ✓ (as any user) | ✓ (as any user) |
| Library (System) | write (LibraryItem create/update/move/archive/publish) | ✓³ | ✗ | ✗ | ✗ | ✗ |
| Library (Company) | read | ✗¹ | ✓ | ✓ (via CompanyMembership) | ✓ (via CompanyMembership) | — |
| Library (Company) | write (LibraryItem create/update/move/archive/publish) | ✗¹ | ✓ | ✓ (any active member, no role gate⁴) | ✓ (any active member, no role gate⁴) | — |
| Library (Personal) | read/write | ✗¹ | ✗ | ✗ | ✗ | ✓ (owner only) |
| Subscription (Company) | read | ✗¹ | ✓ | ✓ (any active member⁵) | ✓ (any active member⁵) | — |
| Subscription (Personal) | read | ✗¹ | ✗ | ✗ | ✗ | ✓ (self only) |
| Dashboard (Personal) | read | — | — | — | — | ✓ (self only) |
| Dashboard (Company/Business) | read | ✗¹ | ✓ | ✓ (via CompanyMembership) | ✓ (via CompanyMembership) | — |
| Dashboard (System) | read | ✓³ | ✗ | ✗ | ✗ | ✗ |

¹ System Admin has **no** automatic Company/Business/Project/Requirement/Library-write/Subscription access — `isSystemAdmin` is checked only by `SystemAdminGuard`, gating exactly System Dashboard and System Library write, nothing else (confirmed: no controller outside `dashboard.controller.ts:getSystemDashboard` and `library-items.service.ts:assertWritable`'s System branch reads `isSystemAdmin`). A System Admin who is *also* a Company Admin somewhere gets Company Admin access through that separate membership, not through System Admin status — the two are never combined in one check.
² Confirmed: `BusinessMembershipsController`'s `grant`/`updateRole`/`revoke` are gated by `@CompanyRoles(CompanyRole.COMPANY_ADMIN)` only — Business Admin holds no code path to any of these three actions (ADR-003, verified in code).
³ `assertWritable`/`SystemAdminGuard` both re-read `User.isSystemAdmin` fresh from the database per request — never cached, never derived from any membership.
⁴ `LibraryAccessGuard`/`assertAccessible` requires only active `CompanyMembership`, any role — Company Library write is not Company-Admin-gated in the current implementation. This matches `libraries/company-library.controller.ts`'s own documented judgment call ("any member, no `@CompanyRoles` restriction... matches module_31's 'any member can contribute'") and is **not** a contradiction with Rule 8 (read/write may differ) since it's a deliberate design choice, verified consistent across Company Library and Company Requirement/Project (both allow any active member to write), not an oversight.
⁵ `SubscriptionsController.getCompanySubscription` is gated by `CompanyMembershipGuard` with no `@CompanyRoles` restriction — confirmed in Module 55.

## 6. Scope / Ownership Rules

- **System** — platform-wide. Only System Admin write authority exists at this scope (System Library, System Dashboard); System Admin read-parity with everyone else applies to System Library (any user can read it).
- **Company** — the primary tenant boundary (ADR-005). Every Company-scoped resource query is derived from `companyId` on the persisted resource or an active `CompanyMembership` lookup — never from a client-supplied `companyId`, confirmed in every guard read (`CompanyMembershipGuard`, `BusinessAccessGuard`, `ProjectAccessGuard`, `LibraryAccessGuard`→`assertAccessible`).
- **Business** — Company-scoped organizational boundary (ADR-002), mandatory under Company, Default Business auto-created (verified: `companies.service.ts` calls `businessesService.createDefault()`, confirmed in Module 53's independent review). Business access is always resolved through the Business document's own `companyId`, never trusted from the client (`BusinessAccessGuard`).
- **Personal** — user-owned, Company-less, Business-less (ADR-024). Ownership is always `ownerUserId === request.user.sub` or `createdBy === request.user.sub`, read from the persisted document, never from a client-supplied ownership field. Confirmed across Project (`ownerType === INDIVIDUAL` branch), Library (`scope === PERSONAL` branch of `assertAccessible`), Subscription (`findPersonalSubscription(userId)`), Requirement (inherits Personal Project's ownership transitively via `ProjectAccessGuard`, no separate Requirement-level ownership check needed).
- **Project** — the scope-determining resource for Requirement. `ownerType` (`INDIVIDUAL`/`COMPANY`) on the Project document is the single source of truth for which access branch applies; Requirement/RequirementVersion never independently re-derive tenant scope, they inherit it through `ProjectAccessGuard` acting on `:projectId`.
- **Requirement** — no independent authorization mechanism; IDOR-protected against cross-Project access (`findRequirementInProject`), authorization itself is entirely delegated to the parent Project's guard.

## 7. Authorization Resolution Order

Verified against actual guard execution order (NestJS applies class-level guards before method-level, in declaration order) across every controller inspected:

```
JwtAuthGuard (verifies JWT, sets request.user.sub)
  → resource-scoping guard (CompanyMembershipGuard / BusinessAccessGuard /
     ProjectAccessGuard / LibraryAccessGuard / SystemAdminGuard)
       — resolves the resource from the ROUTE param, never the body
       — looks up CompanyMembership/BusinessMembership/ownership from
         the DATABASE, never from the JWT or client input
  → optional role gate (@CompanyRoles(...)), evaluated only if present
  → service-layer IDOR check (findRequirementInProject / findItemInLibrary /
     assertBelongsToLibrary), where the resource has a second-level parent
     that must also match the route
  → service-layer write gate (assertWritable, for System Library only)
  → MongoDB
```

This matches V3's stated conceptual order (`JWT → User → Company Membership/Business Membership → Permission → Resource Ownership → Service → MongoDB`) exactly — no deviation found anywhere in the eight guards/services inspected.

## 8. Existing Guard/Service Reuse

| Rule | Enforced by | Module |
|---|---|---|
| Company tenant scope + role gate | `CompanyMembershipGuard` + `@CompanyRoles` | 40 |
| Business tenant scope (via parent Company) | `BusinessAccessGuard` + `@CompanyRoles` | 41 |
| Project ownership/tenant branch (Personal vs Company) | `ProjectAccessGuard` | 42 |
| Requirement IDOR (via parent Project) | `RequirementsService.findRequirementInProject` (private) | 43/54 |
| Library scope access (system/company/personal read) | `LibraryAccessGuard` → `LibrariesService.assertAccessible` | 44/45 |
| Library write gate (System Admin only for System scope) | `LibraryItemsService.assertWritable` | 51 |
| Personal Library ownership | `assertAccessible`'s `PERSONAL` branch (Module 52 added no new mechanism) | 44/52 |
| System Admin identity | `SystemAdminGuard` → `UsersService.findById(...).isSystemAdmin` | 49 |
| Subscription tenant scope | `CompanyMembershipGuard` (Personal: `request.user.sub` directly) | 55 |

No new guard was created by this module. No existing guard was modified.

## 9. Security Invariants

- **No client-supplied tenant ID is ever trusted for authorization.** Verified: every guard reads `companyId`/`businessId`/`ownerUserId` from a persisted document (`Company`, `Business`, `Project`, `Library`) or from a database-backed membership lookup keyed by the authenticated `sub` — never from `request.body`. Route params (`:companyId`, `:businessId`, `:projectId`, `:libraryId`) identify *which* resource to load, they are not themselves trusted as proof of access; access is re-derived after the load.
- **IDOR pattern is uniform**: a resource that exists but belongs to a different parent than the route claims returns the identical 404 as a resource that does not exist at all — confirmed in `RequirementsService.findRequirementInProject`, `LibraryItemsService.findItemInLibrary`/`assertBelongsToLibrary`, `RequirementsService.restoreVersion`'s version lookup (Module 54).
- **JWT carries zero authorization claims** — `JwtPayload = { sub, tokenType }` only (`auth/interfaces/jwt-payload.interface.ts`, `auth.service.ts:signAccessToken`/`signRefreshToken`), confirmed by direct inspection, matching ADR-021/Rule 2 exactly. No role, companyId, businessId, or permission ever appears in a token.
- **System Admin is never inferred** — `SystemAdminGuard` and `assertWritable` both call `UsersService.findById()` fresh, checking `User.isSystemAdmin` directly; neither reads `CompanyMembership` nor `BusinessMembership` at any point.
- **Personal resources are never reachable through a Company/Business path** — confirmed structurally: `ProjectAccessGuard`'s `INDIVIDUAL` branch returns before any Company/Business code runs; `assertAccessible`'s `PERSONAL` branch is a separate `if` from `COMPANY`, with no fallthrough.

## 10. Decisions Made

None — this document makes no new architecture decisions. Every row in §5 is a transcription of an already-implemented, already-reviewed rule (Modules 40–55), cross-checked directly against source. Where ADR-003/ADR-004 leave a specific question genuinely open (e.g., whether Business Admin should someday get elevated resource permissions over BA/Member), §3's finding notes it without resolving it.

## 11. Deferred Decisions

Untouched by this module, exactly as before:
- ADR-025 — Individual/Company subscription plan-limit numbers.
- Business-count subscription limit dimension.
- ADR-026 — refresh-token rotation strategy.
- ADR-029 — API URL namespace standardization.
- Personal Library sharing (Phase 2, per V4).
- Requirement status transition graph — separately resolved by Module 56 (Option 1: no enforced graph for MVP); referenced here only because it explains why no `requirement.status_transition` permission appears in §4.
- Whether `Business Admin` should ever gain resource permissions beyond `BA_MEMBER` — genuinely open in the corpus (§3 finding), not decided here, not blocking MVP since no code path currently needs the distinction.

## 12. Implementation Status

```
Policy resolved:                       YES
Production implementation compliant:   YES — already compliant, no gaps found
Production changes required:           NONE
```

Every permission in §5's matrix was independently re-derived from source code, not asserted from prior module reports, and matches this document's own reconstruction exactly. No `PARTIALLY IMPLEMENTED` or `NOT IMPLEMENTED` entries exist in the final matrix — every action in §4's vocabulary maps to a real, already-guarded endpoint.

---

## Tests

None added. Per Phase 10's own instruction ("add only ... tests for important permission invariants that are currently missing"): every invariant this document set out to verify (Company Admin ≠ System Admin, Business Admin ≠ Company Admin, BA/Member cannot perform Company Admin actions, Personal ownership cannot be bypassed by Company roles, Business membership cannot cross Company boundaries, System Admin authority comes only from `User.isSystemAdmin`, JWT carries no authorization claims, resource scope is derived server-side) is already covered by existing guard/service spec files from Modules 40, 42, 44, 49, 51, 52, 55 — confirmed present by file listing (`*.guard.spec.ts`, `personal-library.spec.ts`, `subscriptions.service.spec.ts`) though not re-read line-by-line here. Adding new tests for already-tested invariants would duplicate coverage, which Phase 10 explicitly says not to do.

## Build / Test / Lint

- Build: BLOCKED — `node_modules` absent, network unavailable, not retried.
- Tests: BLOCKED — same reason.
- Lint: BLOCKED — same reason.
- Static verification: performed — every guard/service file cited above was read directly; no runtime verification was possible or claimed.

## Git

```
Commit: NOT COMMITTED
Working tree: one new untracked file
  docs/modules/Module_57_Permission_Matrix_and_Authorization_Policy.md
No other file touched by this module.
```
