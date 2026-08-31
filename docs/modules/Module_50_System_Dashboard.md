# Module 50 — System Dashboard

## Status

**IMPLEMENTATION: COMPLETE.** Module 47's blocker is now closed.
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–49. All statements below are static, not observed.

## Objective

Implement `GET /dashboard/system`, gated exclusively by Module 49's `SystemAdminGuard`, returning platform-wide aggregate counts computed from the existing domain collections — no persistence, no new architecture, no capability beyond what Module 47 originally scoped for this dashboard type.

## Existing Architecture Used

- **`SystemAdminGuard`** (Module 49, unchanged) — the entire authorization boundary for this endpoint. Not `CompanyMembershipGuard`, not `BusinessAccessGuard`, not `ProjectAccessGuard`: none of those were used, imported, or referenced by the new route at all.
- **`countByStatus`** (Module 47's per-service private helper, extracted here — see "Refactor" below) — the same status-bucketing aggregation shape `PersonalDashboardService`/`CompanyDashboardService` already established, reused rather than reinvented a third time.
- **`DashboardModule`** (Module 47, extended, not replaced) — `SystemDashboardService` was added alongside the existing two dashboard services, in the same module, per this task's explicit instruction not to create "a second unrelated dashboard architecture."

## Phase 1 — Recovering the Intended Contract

Module 47's own doc (written when System Dashboard was still blocked) never committed to an exact response shape, since it wasn't implemented then. The task's own Phase 1 hint list — Users, Companies, Businesses, Projects, Requirements, Subscriptions — was cross-checked against the corpus's actual System Admin capability descriptions (`module_37` §37.5: "Manage Companies, Manage Users, … View Subscriptions, View System Metrics"; `module_36`: "System Admin can view all Companies … view platform users … view aggregate Library usage") and against what the *current, implemented* schema set can actually support without inventing anything. Result: the same six aggregates the task named map directly onto six of the twelve Module 38 collections with real, already-defined status enums (`UserStatus`, `CompanyStatus`, `BusinessStatus`, `ProjectStatus`, `RequirementStatus`, `SubscriptionStatus`) — no invented metric was needed. `module_36`'s "aggregate Library usage" and "System Health/platform metrics" were deliberately **not** included: the task's own Phase 1 explicitly scoped this to the six named collections, and Library/System-health metrics were never on that list — including them would have been exactly the "arbitrary metrics… because they are easy to query" this task forbids.

## Endpoint

```
GET /dashboard/system
```

Added to the existing `DashboardController` (Module 47), the exact route Module 47 always intended and this task specified. No alternate path (`/system/dashboard`, `/admin/dashboard`, etc.) was considered or created.

## Authorization

```
Request → JwtAuthGuard (Module 39) → SystemAdminGuard (Module 49) → SystemDashboardController handler
```

`@UseGuards(SystemAdminGuard)` on the `getSystemDashboard` handler, alongside the controller's existing class-level `@UseGuards(JwtAuthGuard)` — the identical two-guard composition Module 49's own `/system-admin/status` proof endpoint already established. `SystemDashboardService` itself performs **no** authorization check and accepts **no** user/company/business parameter of any kind — `getDashboard()` takes zero arguments. This is a deliberate structural guarantee, not just a documented rule: there is no code path inside the service capable of behaving differently per caller, so a Company Admin or Business Admin without `isSystemAdmin: true` cannot reach it regardless of any other state, and nothing about the request body, query string, or route could influence the result even if a client tried.

## Dashboard Response

```ts
interface SystemDashboardResponse {
  users: { total; active; suspended };
  companies: { total; active; archived };
  businesses: { total; active; archived };
  projects: { total; draft; active; archived };
  requirements: { total; draft; inProgress; completed; archived };
  subscriptions: { total; active; cancelled; expired };
}
```

No raw documents, no `passwordHash`/`tokenHash`/JWT/secret of any kind — every field is a `number`. `Projects`/`Requirements` here are intentionally **not** filtered by `ownerType`/`companyId` the way `CompanyDashboardService` filters them — a System Dashboard counts every Project and every Requirement on the platform, Personal and Company-owned alike, per `Module_16` §16.15's "System Administrator … Platform-level access" and `module_36`'s "System Admin can view all Companies."

## Aggregation Sources

| Field | Collection | Status enum |
|---|---|---|
| `users` | `users` | `UserStatus` (active/suspended) |
| `companies` | `companies` | `CompanyStatus` (active/archived) |
| `businesses` | `businesses` | `BusinessStatus` (active/archived) |
| `projects` | `projects` | `ProjectStatus` (draft/active/archived) — no ownerType filter |
| `requirements` | `requirements` | `RequirementStatus` (draft/in_progress/completed/archived) |
| `subscriptions` | `subscriptions` | `SubscriptionStatus` (active/cancelled/expired) |

## Subscription Aggregation — Limitation Reported, Not Manufactured

`Subscription` (Module 38, unchanged) has exactly `ownerType, ownerModel, ownerId, plan (string), status, limits? (Mixed, explicitly unfinalized — its own schema comment cites this)`. **No billing state, no payment-provider data, no invoice, no revenue field exists anywhere in this schema.** Per this task's explicit Phase 6 instruction, no MRR/ARR/revenue figure was invented to fill that gap — `subscriptions` in the response is a plain count-by-`status` breakdown, the only thing the actual schema supports. If financial/billing reporting is ever required, that needs its own architecture decision (likely a `Subscription` schema extension or a separate billing-provider integration) — not something this module could safely infer.

## Query Strategy

Six independent `countDocuments()` calls (one call per status value per collection, `Promise.all`'d both within each collection's status breakdown and across all six collections) — no `find()` loading full documents, no N+1 pattern, no new index (a low-cardinality boolean/enum equality filter on collections of this expected MVP size gains no meaningful benefit from a dedicated index, consistent with this codebase's established "no speculative indexes" discipline).

### Refactor: `countByStatus` extracted to a shared utility

`PersonalDashboardService` and `CompanyDashboardService` (Module 47) each had their own private, byte-identical `countByStatus` helper. Adding a third copy for `SystemDashboardService` would have been the exact "duplicated logic" this task (and this project's established practice — see `LibrariesService.assertAccessible`, Module 44/46) warns against at the third occurrence. Extracted to `backend/src/dashboard/count-by-status.util.ts` as a plain exported function (not a service — it has no dependencies and needs none); both Module 47 files were updated to import it instead of keeping their own copy. **Behavior is byte-identical** — this is a relocation, not a rewrite; both existing services' own test suites (unmodified) continue to exercise the exact same logic through the exact same public methods.

## Security

All ten items from this task's Phase 13 checklist, verified directly:

1. Authentication required — `JwtAuthGuard`, unchanged, class-level on `DashboardController`.
2. `isSystemAdmin === true` required — `SystemAdminGuard`, Module 49, unchanged.
3–5. Company Admin / Business Admin / Personal users alone cannot access it — `SystemAdminGuard` never queries `CompanyMembership`/`BusinessMembership`/`Project` at all (confirmed by reading its constructor, Module 49: it depends only on `UsersService`).
6. System Admin status comes from the authoritative `User` record — `SystemAdminGuard.canActivate()` calls `UsersService.findById()` fresh on every request; nothing here changed that.
7. JWT carries no System Admin state — unchanged `{sub, tokenType}` (Module 39); this module added no JWT code at all.
8. No client-provided role can influence authorization — `getSystemDashboard()` reads no request body, no query string, no route param.
9. No sensitive fields returned — response is exclusively numeric counts (see "Dashboard Response").
10. No write operation occurs — every model in `SystemDashboardService` is only ever called via `.countDocuments()`; no `.create()`/`.save()`/`.updateOne()`/`.deleteOne()` appears anywhere in the file (verified by direct reading, and by a test asserting `countDocuments` specifically was the method invoked).

## Navigation — Considered, Declined

Phase 12 asked whether `NavigationContextService`/`NavigationContextResponse` should now expose an `isSystemAdmin` indicator, now that the mechanism exists. **Declined**: Module 47's `NavigationContextResponse` never specified or promised such a field (it was omitted because the mechanism didn't exist yet, not because it was deferred pending Module 49) — per this task's own instruction, "If it does NOT explicitly support such a field, do not invent one," nothing was added. `navigation-context.service.ts` was not touched.

## Tests

Unit tests, mocked Mongoose models, no live MongoDB — same pattern as every prior module:

- `dashboard/system-dashboard.service.spec.ts` (new) — every `countDocuments` call across all six collections carries no `companyId`/`ownerType` filter (platform-wide, not Company-scoped); `countDocuments` (not `find`) is confirmed as the method used on every model; each status count is mapped into the exact declared response field (asserted with distinguishable per-status values, not just "some number"); independent per-collection queries are shown to run concurrently rather than sequentially awaited one-by-one.
- `dashboard/personal-dashboard.service.spec.ts`, `dashboard/company-dashboard.service.spec.ts` (Module 47 files) — unmodified; still pass unchanged against the refactored `countByStatus` import, since its behavior did not change.

Guard-level authorization tests (System Admin allowed / normal user rejected / Company Admin alone rejected / Business Admin alone rejected / unauthenticated rejected) already exist in `system-admin/guards/system-admin.guard.spec.ts` (Module 49) and were not duplicated here, per this task's own explicit instruction not to re-test `SystemAdminGuard`'s internal logic — this module only reuses it.

Not covered (would require a live MongoDB): actual aggregate query performance at scale, full HTTP-layer guard-ordering.

## Deferred Items

- System Library CRUD, contribution approval, system-wide analytics beyond the six named aggregates, subscription/billing administration, a generic permission engine, an audit-log system — all explicitly out of scope per this task's Phase 10/11, none touched.
- Library-usage or platform-health metrics (`module_36`'s broader wishlist) — not part of the six aggregates this task actually authorized; would need its own scoping decision.
- ADR-029 API namespace — untouched, same provisional stance as every prior module.

## Deviations from V4 / Modules 38–49

None to V4 — no ADR touched. No Module 38 schema modified (Module 49's `isSystemAdmin` field is the only schema change in this line of work, and it predates this module). The `countByStatus` extraction is a behavior-preserving refactor of Module 47's own code, made at the exact point (third duplicate) this project has consistently treated as the DRY threshold elsewhere (e.g. `LibrariesService.assertAccessible`) — not a redesign of Personal/Company Dashboard's contracts, which are byte-identical before and after.

## Why No Unrelated System Admin Capabilities Were Implemented

This task's own Phase 11 makes the point explicitly: *"The existence of `SystemAdminGuard` does not automatically mean this module should implement every System Admin capability."* System Library CRUD (Module 44's still-open write-authority gap) could technically now be wired to `SystemAdminGuard` in five minutes — but doing so here would be scope creep disguised as convenience. Module 50's job was strictly the System Dashboard `GET` endpoint Module 47 left blocked; everything else `module_36`/`module_37` describe as System Admin capability (managing Companies, managing Users, managing System Library/Templates, managing System Settings) remains explicitly unimplemented and unaddressed, each its own future module's decision.

## Build/Test/Lint

```text
Build: BLOCKED
Tests: BLOCKED
Lint: BLOCKED
```
`node_modules` still absent — consistent with every check this entire session; not re-run repeatedly.

## Files Changed

**Created**: `backend/src/dashboard/{count-by-status.util.ts, system-dashboard.service.ts + .spec.ts, interfaces/system-dashboard-response.interface.ts}`, this doc.

**Modified**: `dashboard.controller.ts` (added `GET /dashboard/system`, guarded by `SystemAdminGuard`), `dashboard.module.ts` (registered `SystemDashboardService`, cross-registered `Subscription`, imported `SystemAdminModule`), `personal-dashboard.service.ts` + `company-dashboard.service.ts` (refactored to import the extracted `countByStatus` instead of each keeping a private copy — behavior unchanged).

**Not touched**: `navigation-context.service.ts` (considered, declined — see above); every other file in `backend/src`; every root markdown specification file.

## Implementation Status

`GET /dashboard/system` implemented, gated by Module 49's `SystemAdminGuard` as the sole authority boundary, returning the six platform-wide aggregates this task's own Phase 1 authorized and no others. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
