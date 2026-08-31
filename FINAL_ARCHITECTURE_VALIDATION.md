# Final Architecture Validation

Validation of `Final_Architecture_Decisions_v2.md` ("V2") against the full 33-file module corpus, `PROJECT_ANALYSIS.md`, and `ARCHITECTURE_DECISION_REVIEW.md`. Key claims were re-verified directly against source module text (not summaries alone) — see citations below. No code, schema, or module was created. Note: the file is named `FINAL_ARCHITECTURE_DECISIONS_V2.md` in the request but exists on disk as `Final_Architecture_Decisions_v2.md` (different casing) — that is the file reviewed here.

## 1. Executive Summary

**YES, WITH MINOR CHANGES.**

V2 directly addresses every CRITICAL and HIGH item raised in `ARCHITECTURE_DECISION_REVIEW.md`: the Business entity now has a concrete schema shape and a `BusinessMembership` model (closing Conflict-002); role attachment is explicitly placed on `CompanyMembership` (closing the ADR-001 ambiguity from the prior review); the Template/GenerationRule three-way mechanism split is explicitly reconciled (per-Option conditions treated as "a rule capability, not a competing architecture" — closing Conflict-004); the JWT minimal-payload policy is now explicit and is stated as an override of `module_37`'s own embedded-claims design (closing Conflict-006); the dashboard set now includes a Personal Dashboard (closing Conflict-005); and the Requirement Builder wording no longer implies a fixed hierarchy (closing the ADR-005 wording risk).

V2 is also disciplined about **not** silently resolving things it can't yet resolve — it explicitly defers the API URL scheme (ADR-029), the export/render-history collection decision (ADR-027), the exact permission matrix (ADR-004), and refresh-token rotation (ADR-026), each with a stated reason, rather than picking an answer without saying so.

Three genuine gaps remain, all schema-defining and narrow in scope: **(1)** whether Business is mandatory or optional under Company — V2's owna Domain Model diagram nests Projects only under Businesses, implying mandatory, but no rule or default-business mechanism is stated; **(2)** who can grant `BusinessMembership` / assign Business Admin; **(3)** whether the older, wider Library Item type taxonomy (`Module_12/17/21`) is superseded by ADR-013's 4-type list or nested inside it as content fields. These should be closed before Module 38 begins, but they do not require reworking anything V2 has already decided.

## 2. ADR Validation Matrix

| ADR | Decision | Status | Conflicts | Required Action |
|---|---|---|---|---|
| ADR-001 | Account, Company Membership & RBAC (4 roles, `User→CompanyMembership→Company`) | APPROVED WITH CHANGE | `Module_16/22/29/30/7/11/12/21/25/31/28` (11 files reject Company Admin/RBAC) | Explicitly mark these 11 modules as superseded on this point (see §5) |
| ADR-002 | Business is a real, Company-scoped entity | APPROVED WITH CHANGE | None textual; ambiguity is internal to V2's own diagram | State whether Business is mandatory or optional per Company (see Critical Conflicts C-1) |
| ADR-003 | BusinessMembership separate from CompanyMembership | NEEDS CLARIFICATION | None (net-new, no prior module to conflict with) | State who can grant/revoke BusinessMembership |
| ADR-004 | `resource.action` permission model, matrix deferred | NEEDS CLARIFICATION | None — self-deferred | Finalize matrix before/alongside Module 38 |
| ADR-005 | `companyId + businessId` tenant scope, backend-derived | APPROVED WITH CHANGE | `Module_13/15/20` schemas have no `businessId` field anywhere | Add `businessId` to every Business-scoped collection at Module 38 |
| ADR-006 | Requirement + RequirementVersion split | APPROVED | `Module_13/15` (embedded single-doc model) | Mark `Module_13/15`'s Requirement schema superseded |
| ADR-007 | Requirement = container for one User Story+AC set per version | APPROVED WITH CHANGE | `Module_6` (one Requirement → many independent User Stories) | Mark `Module_6 §11` superseded |
| ADR-008 | Status = draft/in_progress/completed/archived; no published/exported | APPROVED WITH CHANGE | `Module_6, 9, 18, 19 (§19.6 Exported), 24, 27, module_35 (§ Published)` | Mark all six prior status enums superseded |
| ADR-009 | Version Restore in MVP; restore creates new version | APPROVED WITH CHANGE | `module_35` (explicitly deferred restore to Phase 2) | Mark `module_35`'s deferral superseded |
| ADR-010 | Library Snapshot mandatory | APPROVED | None | None |
| ADR-011 | Recursive, arbitrary-depth Library tree; depth-agnostic Builder language | APPROVED | None (fixes prior "Select Flows" wording risk) | None |
| ADR-012 | System / Company / Personal Library scopes | APPROVED WITH CHANGE | None textual | Personal Library still has no CRUD/isolation detail in any Library module — carry forward as a Module 38 input, not a new problem |
| ADR-013 | 4 logical item types: Feature, Flow, Template, GenerationRule | NEEDS CLARIFICATION | `Module_12` (8-type enum), `Module_17/21` (6-type enum incl. Sub-Flow/Scenario/Behavior/Expected Result/Acceptance Criteria as types) | State whether these become content fields (per `Module_4`) or remain types |
| ADR-014 | Template/GenerationRule reconciled; per-Option conditions = rule capability | APPROVED WITH CHANGE | `module_25` (standalone entities), `module_31` (bare tree-node types), `module_32` (embedded per-Option conditions) | Conceptually resolved; Module 38 must confirm the unification is mechanically buildable from these three prior shapes |
| ADR-015 | Requirement Builder flow, depth-agnostic | APPROVED | None | None |
| ADR-016 | Deterministic generation, AI = Phase 2 | APPROVED | `Module_5` (AI as MVP-assisting layer) | Mark `Module_5` superseded on this point |
| ADR-017 | System / Company / Personal Dashboard; no separate Business Dashboard | APPROVED WITH CHANGE | `Module_28` names it "Individual Dashboard," not "Personal" | Note the rename explicitly so `Module_28 §28.6` isn't read as a fourth, different dashboard |
| ADR-018 | Current Company Context + Personal Workspace fallback | APPROVED | None | None |
| ADR-019 | Business Context subordinate to Company Context | APPROVED | None | None |
| ADR-020 | JWT access + refresh token | APPROVED | None | None |
| ADR-021 | Minimal JWT payload (`sub`, `tokenType` only) | APPROVED WITH CHANGE | `module_37 §37.17` (explicit suggested payload embeds `role` and `companyId`) | Mark `module_37 §37.17`'s payload example superseded |
| ADR-022 | Authorization flow incl. Business Membership step | APPROVED | None | None |
| ADR-023 | Backend (NestJS) is the security boundary | APPROVED | None | None |
| ADR-024 | Personal Workspace first-class, resources user-owned not Company-owned | APPROVED | None | None |
| ADR-025 | Company-level subscription; Points not consumed | APPROVED WITH CHANGE | `business_analysis_platform_agreed_scope.md §7`, `MVP_Scope.md §13` (both define a separate Individual Subscription) | Restate explicitly that Individual/Personal subscriptions still exist alongside Company subscriptions |
| ADR-026 | Refresh token rotation deferred | APPROVED | None (matches `module_22`'s own prior deferral) | None beyond eventual resolution |
| ADR-027 | RequirementVersion vs. export/render history kept distinct; persistence deferred | APPROVED | None — resolves `Module_13/14/15` (stateless) vs `Module_20` (`exports` collection) by explicit deferral | None beyond eventual resolution |
| ADR-028 | Redis/WebSocket/Queue not automatically MVP-mandatory | APPROVED | `module_36` (System Health widget implies this infra) — correctly downgraded to non-proof | None |
| ADR-029 | API URL scheme to be standardized before implementation | APPROVED | `Module_14`, `Module_23`, `module_36` (3 incompatible namespaces) — correctly named, not silently picked | Standardize before endpoint implementation, not before Module 38 |
| ADR-030 | `/docs/modules` + `/docs/architecture` structure; supersession must be explicit | APPROVED WITH CHANGE | None textual | This document + `ARCHITECTURE_DECISION_REVIEW.md` are the explicit-supersession artifacts ADR-030 requires; still need the `/docs` physical reorganization confirmed and executed |

## 3. Critical Conflicts

Only genuine, currently-unresolved conflicts are listed — everything V2 already resolves explicitly (with a stated reason) is in §5 instead, not here.

**C-1 — Is Business mandatory under Company?**
- Modules involved: V2's own "Final Domain Model" diagram vs. `Module_6/11/19/27/35` (every Project/Requirement module, all written before Business existed, with no `businessId` concept at all).
- Decision involved: ADR-002/ADR-005/Final Domain Model.
- Why it matters: V2's diagram nests `Projects` only under `Businesses` (`Company → Businesses → Projects → Requirements`), which reads as "every Company Project must belong to a Business." No rule states whether this is required, or whether a Company can have Projects with no Business, or whether a "default Business" is auto-created per Company for simple/single-business tenants. This directly decides whether `Project.businessId` is a required or nullable field — a schema-defining decision Module 38 cannot proceed without.
- Recommended resolution: State explicitly whether Business is mandatory; if mandatory, define a default-business bootstrap rule so single-business companies aren't forced through extra setup UX.

**C-2 — Library Item type taxonomy not reconciled**
- Modules involved: `Module_12` (8 types), `Module_17`/`module_21` (6 types, treating Sub-Flow/Scenario/Behavior/Expected Result/Acceptance Criteria as first-class LibraryItem types) vs. ADR-013 (4 types: Feature, Flow, Template, GenerationRule) and `Module_4` (treats those same concepts as content *fields* of a node, not types).
- Decision involved: ADR-013.
- Why it matters: Determines LibraryItem's `type` enum and whether the tree gets deeper (more node types) or content gets richer per node (fewer types, more fields). Both are viable; ADR-013 doesn't say which prior modules it supersedes.
- Recommended resolution: State explicitly that ADR-013's 4-type list supersedes `Module_12/17/21`'s wider enum, consistent with `Module_4`'s field-based framing — or state the opposite if that's not the intent.

**C-3 — Individual/Personal Subscription existence understated**
- Modules involved: `business_analysis_platform_agreed_scope.md §7`, `MVP_Scope.md §13` (both define a distinct Individual Subscription) vs. ADR-025 ("Subscription is Company-level for Company subscriptions" — technically doesn't deny Individual Subscription, but doesn't affirm it either).
- Decision involved: ADR-025.
- Why it matters: Personal Workspace (ADR-024) is a first-class context; if Individual Subscription silently drops out of the final architecture, Personal Workspace access/limits enforcement has no subscription to check against.
- Recommended resolution: Restate explicitly that Individual Subscriptions remain part of the model alongside Company Subscriptions, matching both foundational documents.

**C-4 — Business subscription limit dimension undefined**
- Modules involved: `business_analysis_platform_agreed_scope.md §7` (Company Plan limits: Business Analysts, Projects, AI Generation, Storage) — no module anywhere, including V2, defines a "max Businesses per Company" limit, since Business is new.
- Decision involved: ADR-002 + ADR-025 interaction.
- Why it matters: If Business is a real, potentially-unlimited entity a Company Admin can create, plan enforcement needs a limit dimension for it, or an explicit statement that Businesses are unlimited.
- Recommended resolution: Add "Businesses per Company" (or explicitly "unlimited") to the plan-limit concept when subscription limits are eventually finalized. Not a Module 38 blocker on its own, but should be tracked alongside C-3.

## 4. Missing Requirements

Schema-defining blockers only — matched to the Critical Conflicts above where applicable:

1. Business mandatory-vs-optional rule + default-business bootstrap behavior (C-1) — blocks `Project.businessId` nullability.
2. BusinessMembership grant/revoke authority (ADR-003) — blocks the membership schema and the guard logic that depends on it.
3. Library Item type taxonomy resolution (C-2) — blocks `LibraryItem.type` enum design.
4. Explicit supersession marking of the 11 anti-RBAC modules, the 6 superseded Requirement-status enums, `module_35`'s Version Restore deferral, and `module_37 §37.17`'s JWT payload example (all listed in §5) — a documentation action required by V2's own ADR-030, not yet executed anywhere in the corpus.

Not blockers, but should be finalized in parallel with Module 38 rather than left open indefinitely: the permission matrix (ADR-004, self-deferred), Individual/Personal Subscription restatement (C-3), Business subscription limit dimension (C-4).

## 5. Superseded Decisions

**Old:** `Module_16`, `module_22`, `Module_29`, `Module_30`, `Module_7`, `Module_11 §11.6`, `Module_12`, `module_21`, `module_25`, `module_31`, `Module_28 §28.8` — "no Company Admin role, flat membership-only access."
**New:** V2 ADR-001 — System Admin / Company Admin / Business Admin / BA-Member, full RBAC.
**Reason:** Matches `module_37`, `module_36`, and both foundational scope documents; the flat-membership model was the minority position once all 33 files are weighed.

**Old:** `Module_6 §11` — "One Requirement does not necessarily equal one User Story" (one-to-many, independent User Story records).
**New:** V2 ADR-007 — Requirement is the container for exactly one generated User Story + AC set per RequirementVersion.
**Reason:** Explicit MVP simplification stated directly in V2; matches the majority model in `Module_11/27/35`.

**Old:** `Module_6` (Draft/Ready), `Module_9/18` (Draft/Completed), `module_24/27` (+Archived, no In Progress), `Module_19 §19.6` (+Exported), `module_35` (+Published) — six different Requirement status enumerations.
**New:** V2 ADR-008 — `draft / in_progress / completed / archived`; published and exported are explicitly not lifecycle statuses.
**Reason:** V2 states this explicitly, including the reasoning that publish/export tracking is a separate concern (see ADR-027).

**Old:** `module_35` — "Version Restore explicitly deferred to Phase 2."
**New:** V2 ADR-009 — Version Restore is in MVP; restore creates a new version, historical versions stay immutable.
**Reason:** V2 explicitly commits to the fuller MVP scope already present in `module_27`, reversing `module_35`'s later scope reduction.

**Old:** `module_37 §37.17` — suggested JWT payload: `{sub, role: "company_admin", companyId}`.
**New:** V2 ADR-021 — minimal payload: `{sub, tokenType}` only; role/company/permissions always resolved server-side.
**Reason:** Avoids stale-claim bugs when role or membership changes mid-token-lifetime; matches `module_22`'s original minimal-JWT position over `module_37`'s own design.

**Old:** `Module_13`, `Module_15` — Requirement as a single embedded, mutable document with no version collection.
**New:** V2 ADR-006 — `Requirement` + `RequirementVersion`, append-only, immutable versions.
**Reason:** Matches `Module_20`'s later, cleaner design; no production data exists to migrate, so this is a clean adoption, not a costly reversal.

**Old:** `Module_5` — AI framed as an active MVP-assisting generation layer.
**New:** V2 ADR-016 — deterministic-only generation in Phase 1; AI is Phase 2.
**Reason:** Six of the seven other rendering-focused modules (`9, 10, 18, 24, 26, 32, 34`) agree AI is out of MVP scope; `Module_5` is the outlier and the earliest of the set.

## 6. Domain Model Validation

**`System → Company → Business → Project → Requirement → RequirementVersion`:** Structurally sound and internally non-circular. The one open point is C-1 (mandatory vs. optional Business) — everything below Business in the chain is consistent once that's answered. `RequirementVersion`'s snapshot fields (`selectionsSnapshot`, `customContent`, `renderedOutput`, `templateSnapshot`, `generationSnapshot`) map closely, field-for-field, onto `module_27`'s most detailed prior snapshot model (Library Snapshot + Template Snapshot + Rule Snapshot + Selection Snapshot + Generated Content) — this directly answers one of V2's own open validation questions ("are the snapshot fields sufficient for deterministic reproduction?"): yes, they match the most detailed precedent in the corpus.

**`User → CompanyMembership → BusinessMembership`:** Layering is clean — CompanyMembership answers company-level authority, BusinessMembership answers business-level authority, and Business is explicitly stated as subordinate to Company (ADR-019), so there's no path for a BusinessMembership to exist without a corresponding CompanyMembership and no circular authorization dependency. The only gap is procedural, not structural: who is permitted to create a BusinessMembership record (§4, item 2).

**`System Library / Company Library / Personal Library`:** Consistent with both foundational documents and the Library module lineage on isolation rules (Company Library never cross-company-accessible; System Library read-eligible, admin-managed; Personal Library user-owned, portable). Personal Library's detailed CRUD/isolation rules are still thin at the Library-module level — a pre-existing gap (already flagged in `PROJECT_ANALYSIS.md`), not something V2 introduced or needs to re-solve itself; it's an input to Module 38's design work.

## 7. Security Validation

- **Authentication:** JWT + refresh token, sound, matches every module that discusses it.
- **Authorization:** Flow (`JWT → User → Company Context → CompanyMembership → BusinessMembership → Permission → Resource Ownership → Service → MongoDB`) is a correct extension of `Module_23`'s and `module_37`'s guard chains for the added Business layer, and correctly orders Company checks before Business checks (consistent with Business being subordinate to Company).
- **Tenant Isolation:** Principle sound (backend-derived scope, never trust client `companyId`/`businessId`). Implementation risk carried over from the prior review still applies: adding Business as a second scope dimension means every tenant-isolation guard needs a two-part check instead of one, which is a real place for a missed-check bug if guards aren't uniformly built for the new depth — track this at Module 38, not a V2 defect.
- **Company Membership / Business Membership:** Model is sound; BusinessMembership grant authority is the one open item (§4).
- **Resource Ownership:** The specific gap flagged in the prior review — that a tenant-isolation guard scoped only to Company/Business could incorrectly block a user's access to their own Personal Library — is now resolved by ADR-024's explicit statement that Personal resources "are not Company resources," which is sufficient to establish that Personal Library access must be checked by direct ownership (`userId`), bypassing Company/Business tenant checks entirely. Mark this specific gap **RESOLVED**.
- **Remaining gap:** Refresh token client storage mechanism and rotation strategy remain undecided (ADR-026 self-acknowledges this) — low priority, not blocking, but shouldn't stay open indefinitely once implementation starts.

## 8. MongoDB Readiness

**Not yet — three specific gaps, all narrow.** The domain is close to sufficiently defined: the core entity chain, the Requirement/RequirementVersion split, the CompanyMembership/BusinessMembership layering, and the Library scope model are all coherent and ready to be turned into schemas. What's missing is not architectural rework but three concrete decisions that directly shape field definitions:

1. Whether `Project.businessId` (and everywhere else `businessId` would appear) is required or nullable (C-1).
2. `LibraryItem.type` enum contents (C-2).
3. Who holds authority to write a `BusinessMembership` record (needed to know what the membership schema's audit/authorization fields must capture, e.g. `grantedBy`).

Once these three are answered, the domain is sufficiently defined to begin MongoDB architecture — everything else outstanding (permission matrix, subscription limit dimensions, API namespace, export-history persistence) is either explicitly deferred by V2 itself to a later stage or doesn't change collection shapes.

## 9. Module 38 Readiness

**READY WITH CONDITIONS.**

Conditions (must be resolved before Module 38 starts):
1. Resolve C-1 — Business mandatory/optional + default-business rule.
2. Resolve the BusinessMembership grant-authority question (§4, item 2).
3. Resolve C-2 — Library Item type taxonomy (types vs. content fields).

Everything else identified in this review (permission matrix, Individual Subscription restatement, Business subscription limit, API namespace standardization, export-history collection decision, refresh-token rotation, `/docs` reorganization, explicit supersession marking of the modules listed in §5) can proceed in parallel with or immediately after Module 38 begins — none of them change the shape of the core collections Module 38 needs to design first.

## 10. Final Recommendation

FINAL ARCHITECTURE STATUS:
YES WITH MINOR CHANGES

MODULE 38 STATUS:
READY WITH CONDITIONS

CRITICAL BLOCKERS:
- Business mandatory-vs-optional under Company, and default-business bootstrap rule if mandatory (C-1)
- BusinessMembership grant/revoke authority not defined (ADR-003 gap)
- Library Item type taxonomy not reconciled between ADR-013 and `Module_12/17/21` (C-2)

NON-CRITICAL FOLLOW-UPS:
- Finalize the resource.action permission matrix (ADR-004, self-deferred)
- Restate Individual/Personal Subscription's continued existence explicitly (C-3)
- Define a Business-count subscription limit dimension, or state Businesses are unlimited (C-4)
- Standardize the API URL namespace before endpoint implementation (ADR-029, self-deferred)
- Decide whether export/render execution history is a persisted collection (ADR-027, self-deferred)
- Decide refresh-token client storage and rotation strategy (ADR-026, self-deferred)
- Execute the `/docs/modules` + `/docs/architecture` reorganization and produce the explicit-supersession artifact ADR-030 requires (this document plus `ARCHITECTURE_DECISION_REVIEW.md` currently serve that purpose but haven't been filed under `/docs/architecture/` yet)
- Personal Library sharing mechanism — already correctly scoped as Phase 2 by V2, no action needed now
