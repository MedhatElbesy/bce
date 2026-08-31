# Module 53 — Remaining MVP Backend Gap Analysis & Next-Module Planning

**IMPLEMENTATION: N/A** — this module is analysis/planning only. No production code, schema, controller, service, or guard was created or modified.
**RUNTIME VERIFICATION: NOT EXECUTED** — `node_modules` still absent, same environment constraint as every prior module. Build/Test/Lint: BLOCKED, not retried.

## 1. Objective

Perform a repository-grounded gap analysis of the backend built across Modules 38–52 against `FINAL_ARCHITECTURE_DECISIONS_V4.md` (authoritative baseline) and the foundational MVP scope documents, then recommend exactly one next implementation module, in correct dependency order. Findings below are verified against actual TypeScript source (`backend/src`), not against prior modules' own doc claims — each finding cites the file/line checked.

## 2. Repository State

- `git status --short`: all `backend/src` module code, `docs/`, and every root architecture/module markdown file are untracked (`??`) or modified (`M`) — nothing has ever been committed in this working tree. No staged changes.
- `backend/src/app.module.ts` registers 17 feature modules: Users, Companies, CompanyMemberships, Businesses, BusinessMemberships, Projects, Requirements, RequirementVersions, Libraries, LibraryItems, Subscriptions, RefreshTokens, Auth, Rendering, Dashboard, Export, SystemAdmin.
- 12 Mongoose schemas exist (Module 38): User, Company, CompanyMembership, Business, BusinessMembership, Project, Requirement, RequirementVersion, Library, LibraryItem, RefreshToken, Subscription. None modified since Module 38 except `User.isSystemAdmin` (Module 49) — confirmed by reading each `*.schema.ts`.
- 16 controllers exist across Auth, Company, CompanyMembership, Business (x2), BusinessMembership, Project, Requirement, RequirementBuilder, Library (x2), LibraryItem, Dashboard, Export, SystemAdmin. **No controller exists for Subscription** — confirmed: `backend/src/subscriptions/` contains only `subscriptions.module.ts` (schema registration, `exports: [MongooseModule]` only) and the schema file — no service, no controller, no DTO.
- 33 `*.spec.ts` files exist across the tree, all built on mocked collaborators (`jest.fn()`), no live MongoDB dependency — matches the pattern every prior module doc claims. `node_modules` absent, so none have been executed this session or in any prior module.
- `docs/modules/` holds Module_38 through Module_52 (including `Module_38_VALIDATION.md` and the just-completed `Module_52_Personal_Library_Management.md`).

## 3. Implemented Module Coverage

| Module | Area | Verified State |
|---|---|---|
| 38 | Schemas | 12 collections, all present, unmodified except `isSystemAdmin` (M49) |
| 39 | Auth/Identity | `/auth/register,login,refresh,logout,me` — present in `auth.controller.ts` |
| 40 | Company/Membership | Company CRUD + membership lifecycle — present; Default Business auto-creation, flagged as a gap in Module 40's own doc, is **now wired** (see §5) |
| 41 | Business/BusinessMembership | Grant/list/role-change/revoke/leave — present in `business-memberships.controller.ts` |
| 42 | Projects | Personal + Company project CRUD/access — present in `projects.controller.ts` |
| 43 | Requirement/RequirementVersion | CRUD, archive, version create/list/get — present; **status transitions beyond archive and Restore are absent** (see §5) |
| 44 | Library/LibraryItem | Tree CRUD, move, archive, IDOR checks — present |
| 45 | Requirement Builder | Selection → snapshot → version — present in `requirement-builder.controller.ts` |
| 46 | Rendering | Template + GenerationRule engines — present in `rendering/engines/` |
| 47 | Dashboard/Nav | Personal/Company dashboards + nav context — present |
| 48 | Export | Two read-only export endpoints over `RequirementVersion.renderedOutput` — present, ADR-027 self-resolved (no new collection) |
| 49 | System Admin ID | `isSystemAdmin` field + `SystemAdminGuard` + `/system-admin/status` — present |
| 50 | System Dashboard | `GET /dashboard/system` — present, guarded |
| 51 | System Library Write Authority | `assertWritable` now checks `isSystemAdmin` for System scope — present |
| 52 | Personal Library | Confirmed already fully covered by 44/45/51 — no new production code required |

## 4. MVP Feature Coverage Matrix

| Feature | Spec Requirement | Existing Implementation | Status | Blocking? |
|---|---|---|---|---|
| Registration/Login/Refresh/Logout/`me` | ADR-020/023/024 | `auth.controller.ts` all five present | A | No |
| JWT minimal payload | ADR-021 (`sub`,`tokenType` only) | Confirmed in `auth.service.ts` payload construction | A | No |
| Refresh token persistence/revocation | ADR-026 | `RefreshToken` collection, hash-stored, revoke-on-logout | A | No |
| Refresh token rotation | ADR-026 | Explicitly deferred by ADR-026 itself | B | No |
| Company creation/CRUD | ADR-001 | `companies.controller.ts` | A | No |
| CompanyMembership invite/accept/role/remove/leave | ADR-001/003 | `company-memberships.controller.ts` | A | No |
| Company Admin, last-admin protection | Module 40 judgment call | Present in `companies.service.ts` | A | No |
| Multiple companies per user | ADR-001 (no cardinality limit stated) | `CompanyMembership` is a join collection, no uniqueness constraint blocking multiple rows per user | A | No |
| Business creation, Default Business | ADR-002 | `businesses.service.ts` `createDefault()`, called from `companies.service.ts` on Company creation (transactional, same session) | A | No |
| BusinessMembership grant/role/revoke/leave | ADR-003 | `business-memberships.controller.ts` | A | No |
| Business switching/context | ADR-018/019 | Stateless — backend derives Company/Business context per-request from URL + membership rows; `dashboard`'s nav-context endpoint lists switchable Businesses; no server-side "current context" state needed under this design | A | No |
| Personal Projects | ADR-002 (V4) | `ownerType=individual`, `companyId=null`, `businessId=null` — present in `project.schema.ts` + `projects.service.ts` | A | No |
| Company Projects | ADR-002 (V4) | `ownerType=company`, Business-scoped, cross-check `Business.companyId===Project.companyId` | A | No |
| Project Brief fields | Foundational scope docs | Present in `project.schema.ts` (comment-marked "Project Brief fields") | A | No |
| Project access (owner/admin/business-member) | Module 42 | `ProjectAccessGuard` | A | No |
| Requirement CRUD | ADR-006 | `requirements.controller.ts` | A | No |
| RequirementVersion create/list/get, immutability | ADR-006/010 | `requirement-versions.service.ts`, append-only, no update/delete method exists | A | No |
| Requirement status: `draft`(default)→`archived` | ADR-008 | `RequirementStatus` enum has all 4 values; only `archive()` endpoint exists (`POST :requirementId/archive`) | **D** | No (non-critical but real) |
| Requirement status: `in_progress`, `completed` | ADR-008 | **No endpoint or service method sets either value** — `UpdateRequirementDto` only accepts `title`; enum values exist in schema but are dead code from the API's perspective | **D** | No |
| Version Restore | ADR-009 ("Version Restore in MVP; restore creates a new version") | **Not implemented anywhere** — no route, no service method, in either `requirements.controller.ts` or `requirement-versions.service.ts` | **D** | No |
| Library System/Company/Personal | ADR-012 | All three scopes present, `libraries.service.ts` + `personal-library.spec.ts` (M52) | A | No |
| Recursive tree, move, cycle protection | ADR-011 | `library-items.service.ts` | A | No |
| Four LibraryItem types | ADR-013 | Enum enforced, legacy types rejected (confirmed M44/M52 tests) | A | No |
| System Library write authority | Module 44 gap | Resolved by Module 51 (`isSystemAdmin` gate) | A | No |
| Personal Library isolation | Module 52 gap | Resolved by Module 52 (owner-only, no admin bypass) | A | No |
| Requirement Builder selection → snapshot | ADR-015 | `requirement-builder.service.ts` | A | No |
| Deterministic rendering (Template + GenerationRule) | ADR-014/016 | `rendering/engines/template-engine.ts`, `generation-rule-engine.ts` | A | No |
| Snapshot-based rendering, no live references | ADR-010 | Confirmed — `RequirementVersion` stores `*Snapshot` fields, not live IDs, per Module 46 | A | No |
| Personal/Company/System Dashboard | ADR-017 | All three present (`personal-`, `company-`, `system-dashboard.service.ts`) | A | No |
| Navigation context | Module 47 | `navigation-context.service.ts` | A | No |
| Export (read-only, no new collection) | ADR-027 | `export.controller.ts` — ADR-027 self-resolved by Module 48, "no dedicated collection needed" | A | No |
| System Admin identification/dashboard/library-write | This section | Modules 49/50/51 | A | No |
| System Admin: manage Companies/Users/System Settings | `module_36`/`module_37` wishlist, not V4-mandated | Not implemented; explicitly out of scope in every module doc that touched System Admin | B | No |
| Individual Subscription | ADR-025, C-3 in `FINAL_ARCHITECTURE_VALIDATION*.md` | `Subscription` schema exists (polymorphic `ownerType`), **zero service, zero controller, zero creation path anywhere in the codebase** | **D** (see §5 — MVP-relevant but explicitly non-blocking per V4) | No |
| Company Subscription | ADR-025 | Same schema, same total absence of service/controller | **D** (same caveat) | No |
| Subscription plan limits / enforcement | ADR-025 follow-up | `limits` field is an open `Mixed` placeholder, no values defined, no enforcement code anywhere | C | No |
| Business-count subscription limit | V4 non-blocking follow-up | Not defined | C | No |
| Permission matrix (`resource.action`) | ADR-004 | Coarse role/ownership checks only (`company_admin`, active `BusinessMembership`, direct ownership) — no fine-grained matrix exists anywhere | C | No |
| API namespace standardization | ADR-029 | 12+ modules deep, every controller uses its own provisional unprefixed path (`/auth`, `/companies`, `/projects`, etc.) — never standardized | **E** (see §7) | No |

## 5. Remaining Gaps

Classified per the spec's A–E scheme:

**A — Already implemented (no new work):** everything in §4 marked A. Notably: Default Business auto-creation (flagged as a gap in Module 40's own doc text, but the actual code in `companies.service.ts` already calls `businessesService.createDefault()` transactionally — the doc text is stale relative to the code, a case of "don't trust previous reports" paying off), Business switching/context (resolved by design, not by a missing feature — stateless per-request derivation needs no "switch" endpoint), Export/render history (ADR-027 self-resolved by Module 48).

**B — Explicitly deferred / Phase 2 (do not implement now):** refresh-token rotation (ADR-026), Personal Library sharing (Phase 2, per V4), System Admin managing Companies/Users/System Settings beyond what 49–51 built (explicitly out-of-scope per every module doc that touched it, not V4-mandated for MVP).

**C — Architecture decision still required (do not implement until resolved):** permission matrix (ADR-004, self-deferred, no matrix values decided anywhere in the corpus), subscription plan-limit values and Business-count limit dimension (V4 non-blocking follow-up, no numbers exist to implement against).

**D — MVP implementation missing (valid next-module candidates):**
1. **Requirement Version Restore (ADR-009).** V4 states plainly: "Version Restore in MVP; restore creates a new version; historical versions stay immutable." This is not deferred anywhere in the corpus — it is a decided, in-scope MVP feature with zero ambiguity left to resolve, and it has no implementation: no route, no service method. Every prior gap-review document (`ARCHITECTURE_DECISION_REVIEW.md`, `FINAL_ARCHITECTURE_VALIDATION*.md`) treated ADR-009 as resolved at the *decision* level; none of them checked whether it was ever *built* — this gap analysis is the first to catch that it wasn't.
2. **Requirement status lifecycle (`in_progress`, `completed`).** `RequirementStatus` enum (ADR-008) has all four values in the schema, but the API can only ever produce `draft` (default) or `archived`. Two of four states are unreachable. Module 43's own "Deferred Decisions" note only addresses *auto*-transition ("should `status` auto-transition when a version is created — not specified, not invented") — it does not address the absence of a *manual* transition endpoint, which is a different and narrower gap.
3. **Subscription service/controller.** The schema (Module 38) has sat with zero service or controller through 14 subsequent modules. This is listed as D rather than B/C because *creating and reading* a Subscription record (status=active, plan=placeholder string, no enforcement) requires no undecided architecture — the schema already supports it and ADR-025's core decision (Company-level subscription; Individual subscription coexists) is settled. What's genuinely deferred (C, not D) is *plan-limit values and enforcement logic* — those need numbers nobody has decided. A minimal Subscription CRUD module is buildable today without touching C-territory, but is lower priority than #1/#2 since nothing else in the built system currently depends on a Subscription existing (no code path reads or enforces `Subscription` anywhere).

**E — Spec inconsistency (not silently resolved):** ADR-029 originally read "API URL scheme to be standardized before implementation" with the required action stated as "standardize before endpoint implementation, not before Module 38" (`FINAL_ARCHITECTURE_VALIDATION.md` ADR-029 row). Thirteen modules (39–51) have each implemented endpoints under their own provisional unprefixed namespace instead, each individually flagging it as "provisional, pending ADR-029." The original instruction ("before endpoint implementation") has been overtaken by events — endpoint implementation is now essentially complete for MVP scope. **No authoritative resolution exists in V4** for this specific conflict (V4 lists ADR-029 as "unchanged from V3," and V3/V4 both still say "standardize before implementation" without acknowledging it already didn't happen). This is reported, not resolved: the de facto state is that a namespace migration, if ADR-029 is ever formally closed, will now touch every existing controller retroactively rather than prevent the need in the first place.

## 6. Deferred Decisions

(Consolidated from §5, category B) Refresh-token rotation strategy (ADR-026); Personal Library sharing (Phase 2); System Admin capabilities beyond identification/dashboard/library-write-authority (Company/User/System-Settings management) — none of these block any MVP capability currently missing.

## 7. Architecture Decisions Still Required

- **ADR-004 permission matrix** — no values exist; current coarse checks (role + ownership) have been sufficient for every module built so far, so this is not yet blocking anything, but a fine-grained feature (e.g. per-action delegation within a role) cannot be built without it.
- **Subscription plan-limit values, Business-count limit dimension** — blocks *enforcement* only, not record creation/CRUD (see D-3 above).
- **ADR-029 API namespace** — see §5 category E. Recommendation: formally close ADR-029 as "provisional per-module namespaces stand for MVP; a single retroactive migration is a post-MVP decision," rather than continuing to carry it as "still pending" module after module. This is a documentation/decision action, not a code gap — flagged here, not resolved unilaterally by this analysis.

## 8. Dependency Analysis

- Version Restore (D-1) depends only on already-built `RequirementVersionsService`/`RequirementsController` — no architecture blocker, no other module's output required.
- Requirement status transitions (D-2) depends only on the already-built `Requirement` schema and controller — same, no blocker.
- Subscription CRUD (D-3) depends on nothing architecturally blocking, but *nothing downstream currently depends on it either* — no Project/Business/Library code path checks `Subscription` today, so building it now yields no unblocking effect for any other module, unlike D-1/D-2 which close a named, MVP-decided ADR gap directly.
- Permission matrix and subscription-limit values (category C) cannot be implemented without new product decisions outside this codebase's authority to make — correctly excluded from candidacy.
- ADR-029 resolution is a documentation decision, not an implementation module — excluded from candidacy for the same reason Module 53 itself is analysis-only.

## 9. Recommended Next Module

**Module 54 — Requirement Lifecycle Completion: Status Transitions + Version Restore.**

Scope: (a) a status-transition endpoint/method enforcing valid `draft→in_progress→completed` transitions (archive already exists and should be left as-is), and (b) a `POST .../versions/:versionNumber/restore` endpoint per ADR-009, creating a new version whose content mirrors the target historical version, leaving all existing versions untouched and immutable.

## 10. Why This Module Comes Next

1. Both sub-features resolve ADRs (008, 009) that V4 marks as **fully decided, in-MVP, not deferred** — unlike every other remaining gap, there is no product decision left to make, only code to write.
2. Both were named as literal "Required Action" items in the original `FINAL_ARCHITECTURE_VALIDATION.md`/`_V3`/`_V4` review chain (ADR-008, ADR-009 rows) and never subsequently implemented across Modules 38–52 — this closes a gap that has been open, unaddressed, since before Module 38 began.
3. Zero dependency on any unresolved architecture decision (ADR-004 permission matrix, subscription limits, ADR-029) — can proceed immediately.
4. Touches only `requirements`/`requirement-versions`, both already-complete modules — no cross-module schema change, no new collection (Restore is representable entirely with the existing append-only `RequirementVersion` collection: a restore is just "create a new version copying an old one's content").
5. Higher value than Subscription CRUD (D-3): D-1/D-2 close named MVP-required behavior with real user-facing consequence (a Requirement stuck in `draft` forever, no way to undo a bad version); D-3 has no current consumer anywhere in the built system.

## 11. What Must NOT Be Implemented Yet

- Subscription plan-limit values or enforcement logic (needs product decision, category C).
- A generic Subscription CRUD module (category D-3, lower priority — no current consumer; may be scheduled after Module 54, not before).
- Any permission-matrix rule beyond existing coarse role/ownership checks.
- Refresh-token rotation.
- Any ADR-029 namespace migration.
- Any System Admin capability beyond what Modules 49–51 built.
- Personal Library sharing.

## 12. Stop Conditions

None triggered by this analysis. No contradiction required silently choosing a side (§5 category E is reported, not resolved); no missing schema was found (Restore needs no new collection or field — `RequirementVersion.versionNumber` already provides the immutable sequence to copy from and append to); no dependency ordering conflict exists for the recommended module.

---

This document does not implement Module 54. Per this task's own Critical Rules, Module 54 (or any other candidate) is not started here.
