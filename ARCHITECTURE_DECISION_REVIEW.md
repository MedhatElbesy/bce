# Architecture Decision Review

Review of the proposed ADR-001 through ADR-016 against all 33 module Markdown files, the two foundational scope documents, and `PROJECT_ANALYSIS.md`. No source code, schemas, or modules were created. This document does not silently resolve anything — every place where the ADRs pick a side of a prior contradiction is called out explicitly, and every place a decision has no supporting spec anywhere is called out as net-new.

## 1. Executive Summary

**Mostly consistent, with two decisions that require new specification before Module 38 can start.**

The 16 ADRs are internally coherent as a set, and they resolve most of the cross-module contradictions already catalogued in `PROJECT_ANALYSIS.md` by explicitly picking a side — largely the side taken by the two most detailed, most recent modules (`module_37` for RBAC, `module_36` for the dashboard/tenant hierarchy, `Module_20` for Requirement persistence). That is a defensible and reasonable resolution path.

However, two of these choices — the **Business entity** (ADR-002, ADR-015) and the **Template/GenerationRule mechanism** (ADR-007, ADR-009) — are not just "pick the newer file" resolutions. No module in the entire 33-file corpus fully specifies a Business entity's schema, ownership, creation flow, or membership model; only two files even mention it, and both only in passing. Similarly, three incompatible Template/Rule mechanisms exist in the corpus and ADR-007 doesn't choose between them. These require genuine new design work, not reconciliation of existing text.

Everything else — snapshot-on-selection, deterministic generation, System/Company Library isolation, JWT+refresh mechanics, backend-as-security-boundary — is either already stable across the corpus or is a clean, low-risk resolution of a minor drift.

## 2. Decision-by-Decision Review

### ADR-001 — RBAC & Company Administration
**Status: APPROVED WITH CHANGES**

- **Supporting modules:** `module_37` (defines the identical 4-role set: System Admin, Company Admin, Business Admin, BA/Member; permission-string model; RolesGuard/PermissionsGuard/TenantGuard), `module_36` (assumes Company Admin as real), `business_analysis_platform_agreed_scope.md` §3–4 (Company Admin + BA), `MVP_Scope.md` §2 (Company Admin).
- **Conflicting modules:** `Module_16`, `module_22`, `Module_29`, `Module_30`, `Module_7`, `Module_11` (§11.6 explicitly: "There is no separate Company Admin role. A Company consists of Members."), `Module_12`, `module_21`, `module_25`, `module_31`, `Module_28` (§28.8 "no Company Admin role") — 11 files across three lineages explicitly reject this model.
- **Explanation:** This ADR resolves the single largest contradiction in `PROJECT_ANALYSIS.md` (Contradiction #1) in favor of the RBAC camp. The role set and general shape match `module_37` closely. The `User → CompanyMembership → Company` model explicitly corrects a real defect the auth-lineage fork identified in `module_37` itself: that module put `role` and `companyId` directly on the `User` document, which is structurally incompatible with multi-company membership. ADR-001 fixes that by keeping role resolution off the `User` document — good.
- **Required changes:**
  1. The 11 conflicting modules need to be explicitly marked superseded/deprecated in the doc set (not silently ignored) — several contain business rules (e.g., "any Company Member can invite," "any Company Member can publish to System Library") that were written *because* no Company Admin existed, and those rules now need re-evaluation under the new role model (see Conflicts #1 and #4 below).
  2. ADR-001 does not state **where** the per-company role actually attaches — on the `CompanyMembership` document itself, or a separate join table. Given the "different roles per company" example, it almost certainly means `CompanyMembership.role`, but this should be stated explicitly since it's a schema-defining decision.
  3. The exact permission list in ADR-001 (e.g., "Manage Companies," "View System Metrics") is new, more granular text not previously verified against `module_37 §37.13`'s Role-Permission Matrix. Recommend a direct diff pass against that section specifically before treating ADR-001's list as final.
  4. Business Admin role assumes a Business-level membership concept (who is a Business Admin *of*?) that doesn't exist in any schema yet — tied to ADR-015, see below.

### ADR-002 — Multi-Tenant Scope
**Status: CONFLICT**

- **Supporting modules:** `module_36` (SYSTEM → COMPANY → BUSINESS → PROJECT → REQUIREMENT), `module_37` (4-level ownership chain Requirement → Project → Business → Company).
- **Conflicting modules:** `Module_13`, `Module_15`, `Module_20`, `Module_23`, `Module_28`, `Module_6`, `Module_11`, `module_27`, `module_35` — every Project/Requirement/DB/API/Dashboard module outside the `module_36`/`module_37` pair uses a direct `Company → Project` relationship with no Business layer. That is roughly 30 of 33 files.
- **Explanation:** "Cross-company access prohibited" and "backend must not trust client companyId" are already universal agreement across the corpus — no issue there. The conflict is specifically the **Business** layer. It is asserted as a core tenant scope with no supporting schema (`Project`/`Requirement` documents in every DB module use `companyId`, not `businessId`), no API surface (`Module_14`/`Module_23` never mention a Business endpoint), no creation flow, and no ownership rule (who can create a Business — Company Admin, per ADR-001's permission list, is the only clue).
- **Required changes:** Business needs to be treated as net-new design work, not an existing concept being formalized. At minimum needs: schema (id, companyId, name, status, createdBy, timestamps), creation/deletion flow, membership model (see ADR-015), and a decision on whether Company Library / Company Dashboard are further scoped by Business or remain Company-wide with Business only scoping Projects/Requirements.

### ADR-003 — Requirement Persistence
**Status: APPROVED WITH CHANGES**

- **Supporting modules:** `Module_20` (defines the `requirements` + `requirement_versions` collection split this ADR adopts), `Module_19` (`Draft → In Progress → Completed → Exported` lifecycle + immutable versioning on "meaningful save," matches the intent), `module_27` (snapshot fields — Library Snapshot + Template Snapshot + Rule Snapshot + Selection Snapshot + Generated Content — map closely onto ADR-003's `selectionsSnapshot` / `templateSnapshot` / `generationSnapshot` / `renderedOutput`).
- **Conflicting modules:** `Module_13`/`Module_15` (embedded single-document Requirement with no version collection at all — structurally different, not just a naming gap), `module_35` (simplifies snapshot to a single Library Item/Version pair and explicitly **defers Version Restore to Phase 2** — ADR-003's snapshot richness and implicit "restore is possible since versions are preserved" framing conflicts with that deferral if restore functionality is intended for MVP).
- **Explanation:** This resolves Contradiction #3 (`PROJECT_ANALYSIS.md`) in favor of `Module_20`'s versioned model — a reasonable and clean choice since no production data exists yet to migrate. It also implicitly resolves Contradiction #5 (Requirement↔UserStory cardinality) toward the "Requirement is the container, `renderedOutput` holds the generated story" model (`Module_11/27/35`), away from `Module_6`'s one-Requirement-to-many-independent-UserStory model. That resolution should be stated explicitly, since it wasn't named as a decision.
- **Required changes:**
  1. ADR-003's `Requirement.status` field has no defined enum. `PROJECT_ANALYSIS.md` found **five** different candidate enums across the corpus (Draft/Ready; Draft/Completed; Draft/InProgress/Completed/Exported/Archived; draft/completed/archived; draft/Published/archived). This needs an explicit pick, not inheritance-by-omission.
  2. State explicitly whether Version Restore is in MVP scope (module_27: yes) or Phase 2 (module_35: deferred) — ADR-003 implies versions are restorable by existing, but doesn't say so.
  3. State explicitly that a Requirement now maps to exactly one generated User Story + AC set per version (resolving the Module_6 one-to-many model as superseded).

### ADR-004 — Library Snapshot
**Status: APPROVED**

- **Supporting modules:** Universal — this is the single most consistently repeated rule in the entire corpus (repeated near-verbatim in at least 8 files across Library, Rendering, and both foundational scope documents; `business_analysis_platform_agreed_scope.md` §20 uses the identical Authentication v3/v4 example).
- **Conflicting modules:** None.
- **Explanation:** No changes needed. This is the most stable piece of the entire spec.
- **Required changes:** None.

### ADR-005 — Requirement Builder
**Status: APPROVED WITH CHANGES**

- **Supporting modules:** `Module_9` (3-pane UI, client-side live render, backend called only on meaningful actions, autosave via debounce), `Module_18` (same architecture, adds explicit React/NestJS/MongoDB responsibility split).
- **Conflicting modules:** None directly, but see explanation.
- **Explanation:** The flow is consistent with the Builder mechanics described in `Module_9`/`Module_18`. One wording risk: the step **"Select Flows"** as distinct from "Select Library Items" implies the old fixed `Domain → Feature → Flow → Requirement` hierarchy that the corpus explicitly and repeatedly rejects in favor of an arbitrary-depth recursive tree (stated as a core business rule in both foundational docs and at least 6 Library modules). If "Select Flows" just means "continue selecting deeper nodes," it should be worded to avoid implying a fixed level.
- **Required changes:** Reword "Select Flows" to something depth-agnostic (e.g., "Navigate/Select Child Nodes") to avoid reintroducing the fixed-hierarchy assumption the rest of the spec explicitly rejects. Also worth restating explicitly (it's implied but not written) that backend calls happen only after "meaningful" actions, not per click — this is a specific, previously-stated performance/architecture rule (`Module_18`) that a reader of ADR-005 alone would miss.

### ADR-006 — Requirement Generation
**Status: APPROVED**

- **Supporting modules:** `Module_9`, `Module_10`, `module_24`, `Module_26`, `module_32`, `module_34` — 6 of 7 rendering-focused modules state flatly that MVP generation is deterministic and AI is Phase 2.
- **Conflicting modules:** `Module_5` (earliest rendering file, frames AI as an active MVP-assisting layer) — already identified in `PROJECT_ANALYSIS.md` as the outlier, superseded by the 6-file majority.
- **Explanation:** Correct, majority-supported resolution of Contradiction #9. No further action needed beyond formally noting `Module_5` as superseded on this specific point.
- **Required changes:** None beyond the supersession note.

### ADR-007 — Template Architecture
**Status: CONFLICT**

- **Supporting modules:** `module_25` (defines Template and GenerationRule as separate, richly-structured entities — `components`/`variables` on Template; `condition`/`action`/`priority` on GenerationRule — matching ADR-007's conceptual split).
- **Conflicting modules:** `module_31` (Template and Rule are just `type` values on a bare LibraryItem tree node — no `components`, `variables`, `condition`, or `action` fields at all), `module_32` (a third mechanism: per-Option `conditions` — IF/THEN visibility rules scoped inside one embedded Feature document, with no relationship stated to `module_25`'s GenerationRule engine).
- **Explanation:** ADR-007 correctly states the *logical* separation (Template = output structure, GenerationRule = input transformation) and explicitly defers the MongoDB representation to Module 38 — that part is fine. But it does not resolve which of the three **mechanisms** already described in the corpus is the one being formalized. This matters even before schema design: `module_25`'s model implies one rule engine operating across the whole Library tree by `libraryItemId`; `module_32`'s model implies conditional logic scoped per-Option inside a single document. These are different runtime behaviors, not just different storage choices — Module 38 cannot "decide the Mongo representation" of a mechanism that hasn't been chosen yet.
- **Required changes:** Explicitly state whether GenerationRule operates as `module_25` describes (standalone entity referencing a `libraryItemId`, condition/action DSL, priority + conflict detection) or as `module_32` describes (embedded per-Option conditions), or both as separate concerns at different layers. Recommend treating this as a required pre-Module-38 decision, not a deferred one.

### ADR-008 — System Library vs Company Library
**Status: APPROVED**

- **Supporting modules:** Universal agreement — every Library-lineage module and both foundational docs.
- **Conflicting modules:** None.
- **Explanation:** No changes needed.
- **Required changes:** None.

### ADR-009 — Library Item Identity
**Status: APPROVED WITH CHANGES**

- **Supporting modules:** `module_31` (closest match to ADR-009's 4-concept list: Feature, Flow, Template, Rule).
- **Conflicting modules:** `Module_8` (2 types: Group/Requirement), `Module_12` (8 types, mixing hierarchy levels and content fields: Feature/Flow/Sub-Flow/Scenario/Business Rule/Behavior/Expected Result/Acceptance Criteria), `Module_17`/`module_21` (6 types: feature/flow/subFlow/scenario/rule/behavior), `Module_4` (defines Sub-Flow, Scenario, Business Rule, Behavior, Expected Result, Acceptance Criteria as **content fields on a node**, not separate item types).
- **Explanation:** ADR-009's simplified 4-concept type list is a real narrowing versus at least 3 earlier type taxonomies. That narrowing may be exactly correct — `Module_4`'s framing (these are content *fields* of a Requirement node, not separate node *types*) actually supports ADR-009's simplification — but it should be stated as an explicit decision, not left implicit, since two other modules (`Module_12`, `Module_17`) built their entire type enum around treating Sub-Flow/Scenario/Behavior/etc. as first-class item types.
- **Required changes:** State explicitly that Sub-Flow, Scenario, Behavior, Expected Result, and Acceptance Criteria are content fields within a Feature/Flow node (per `Module_4`), not separate LibraryItem types, formally superseding `Module_12`/`Module_17`/`module_21`'s wider type enums.

### ADR-010 — Dashboard Scope
**Status: CONFLICT**

- **Supporting modules:** `module_36` (Company Dashboard section) partially; the ADR's 2-dashboard framing is not fully supported by any single module.
- **Conflicting modules:** `Module_28` (defines **4** dashboards: System, Individual, Company, Project — explicitly including an Individual Dashboard for Personal Workspace users), `module_36` (defines a 5-level scoped hierarchy System→Company→Business→Project→Requirement, not a flat 2-dashboard model), `business_analysis_platform_agreed_scope.md` §2 (Individual/Personal Workspace is a first-class, non-Company account mode that needs *some* home view).
- **Explanation:** Reducing to exactly "System Dashboard + Company Dashboard" drops the Individual Dashboard that `Module_28` specifies and that the product's core account model requires — an Individual user has no Company at all, so a Company-scoped dashboard cannot be their landing view. This is a real gap, not a naming drift. Separately, if Business is adopted as a real tenant layer (ADR-002/015), it's inconsistent not to also have a Business-scoped dashboard view, since Business Admin (ADR-001) needs *something* to land on that isn't the full Company Dashboard.
- **Required changes:** Add an Individual/Personal Dashboard back in (or explicitly state it's a reduced view of "Company Dashboard" with `companyId = null`, which would need its own explanation). Decide whether Business gets its own dashboard shell or is a filtered view within Company Dashboard.

### ADR-011 — Backend Security Boundary
**Status: APPROVED**

- **Supporting modules:** Universal — matches `Module_23`'s and `module_37`'s guard architecture and every architecture module's Controller→Service→Repository layering with "no business rules in controllers."
- **Conflicting modules:** None.
- **Required changes:** None.

### ADR-012 — Authentication
**Status: APPROVED WITH CHANGES**

- **Supporting modules:** Universal on the JWT + refresh mechanism itself — no file disagrees with the basic shape.
- **Conflicting modules:** None on the core mechanism; open items only.
- **Explanation:** The high-level decision is sound and uncontested. Several sub-details remain unresolved in the underlying modules and are not addressed by this ADR: exact access-token lifetime (only `module_37` gives a number, 15 minutes — not stated as final anywhere), client-side token storage strategy (only `Module_29` specifies memory + HttpOnly cookie; not confirmed elsewhere), and refresh-token rotation strategy (`module_22` explicitly deferred this "to be finalized before implementation" and no later file ever finalized it).
- **Required changes:** Pin down token lifetime, client storage strategy, and rotation strategy explicitly — these are exactly the kind of detail that's cheap to decide now and expensive to discover mid-implementation.

### ADR-013 — Authorization Flow
**Status: APPROVED WITH CHANGES**

- **Supporting modules:** `Module_23` (near-identical example flow: JWT Guard → Authorization → DTO Validation → Controller → Service → Project Access Check → Library Version Validation → Create Snapshot → MongoDB → Response), `module_37` (RolesGuard + PermissionsGuard + TenantGuard chain).
- **Conflicting modules:** None structurally; the JWT-payload question overlaps with the Security Review below.
- **Explanation:** This flow's ordering (JWT → User → Membership/Role → Permission → Tenant Scope → Resource Ownership) implicitly answers a previously open question: it means Membership/Role/Permission are looked up **after** authentication, from the database, not decoded from the JWT — which sides with `module_22`'s "minimal JWT payload" position over `module_37`'s own "role + companyId embedded in JWT" position (`module_37 §37.17`). That's good and should be a hard requirement, but the ADR itself doesn't say so explicitly, and `module_37`'s own JWT design contradicts the flow this ADR proposes even though ADR-001 otherwise draws heavily on `module_37`.
- **Required changes:** State explicitly that the JWT payload carries only `userId` (and perhaps a token type), and that role/permission/tenant context is always resolved server-side per request from `CompanyMembership` — this directly overrides `module_37 §37.17`'s embedded-claims design, which should be recorded as a deliberate override, not left as an unstated inconsistency. Also note `Module_23`'s DTO Validation step is missing from ADR-013's flow — minor, but worth adding for completeness.

### ADR-014 — Company Context
**Status: APPROVED WITH CHANGES**

- **Supporting modules:** `business_analysis_platform_agreed_scope.md` §6 (Workspace Selector: Personal / Company A / Company B), `module_37` (TenantGuard re-validates membership server-side).
- **Conflicting modules:** None directly.
- **Explanation:** The Company-switching mechanism itself is sound and matches the existing Workspace Selector concept. What's missing is how this framework accommodates the **Personal Workspace** case — the ADR's example only shows "Company A / Company B / Company C," with no companyId-null / Personal case represented. Since Individual users are a first-class, non-Company account mode across the entire corpus, this needs to be explicit.
- **Required changes:** State how "current context" is represented when the user is in their Personal Workspace (no active company) — e.g., `currentCompanyId: null` — and confirm that all the same tenant-isolation guards degrade correctly to "operate on the user's own personal-scoped resources only" in that state.

### ADR-015 — Business Context
**Status: CONFLICT**

- **Supporting modules:** `module_36`, `module_37` (both mention Business only in passing, as a hierarchy label, not a designed entity).
- **Conflicting modules:** Every other module (Company → Project directly, no Business layer) — same conflict set as ADR-002.
- **Explanation:** Same underlying gap as ADR-002, specifically on the membership side: ADR-015 says "a user may have access to one or multiple Businesses" and that the backend must verify Business-level access, but there is no `BusinessMembership` concept defined anywhere (paralleling `CompanyMembership`), no Business-switching UI concept (paralleling the Company Workspace Selector), and no rule for how a Business Admin (ADR-001) is assigned to a specific Business.
- **Required changes:** Define a `BusinessMembership`-equivalent concept (even if conceptually only, before Module 38), a Business-switching UX concept, and an assignment flow for Business Admin. This is one of the two CRITICAL net-new design gaps in this review (see Architecture Risks).

### ADR-016 — Source of Truth
**Status: APPROVED WITH CHANGES**

- **Supporting modules:** N/A — this is a documentation-organization decision, not a domain decision. No conflicts with any module content.
- **Conflicting modules:** None (structural, not substantive).
- **Explanation:** Verified: no `/docs` directory currently exists; all 37 Markdown files sit flat at the repository root. The proposed structure is a reasonable one, but adopting it means physically moving 33+ files, which is a real repository action (not just a documentation statement) and should be confirmed before executing, per the standing rule of confirming actions with broader blast radius.
- **Required changes:** Confirm explicitly whether the file moves should happen now (a filesystem reorganization task) or only apply to net-new documents going forward (leaving the existing flat Module_*.md files in place). Not implemented in this review either way.

---

## 3. Conflicts

**Conflict-001**
- Module A: `module_37`, `module_36` (support Company Admin / RBAC)
- Module B: `Module_16`, `module_22`, `Module_29`, `Module_30`, `Module_7`, `Module_11`, `Module_12`, `module_21`, `module_25`, `module_31`, `Module_28` (explicitly reject Company Admin / any RBAC beyond flat membership)
- Conflicting concepts: Whether a Company Admin role and general RBAC/permission model exist at all.
- Why it matters: This is the highest-blast-radius decision in the whole corpus — it determines the User/Membership schema, JWT design, Guard architecture, and every "who can do X" rule.
- Recommended resolution: ADR-001 resolves this in favor of RBAC. Recommendation: formally mark the 11 conflicting modules as superseded on this specific point in the documentation set (not deleted — they may still hold other valid content), so future readers don't rebuild the flat-membership model by accident.

**Conflict-002**
- Module A: `module_36`, `module_37` (Business entity exists)
- Module B: `Module_13`, `Module_15`, `Module_20`, `Module_23`, `Module_28`, `Module_6`, `Module_11`, `module_27`, `module_35` (Company → Project directly, no Business layer)
- Conflicting concepts: Whether a Business entity exists between Company and Project.
- Why it matters: Affects the ownership chain on every Project/Requirement/Library-scoped resource, tenant-isolation guard depth, dashboard structure, and role assignment (Business Admin needs something to administer).
- Recommended resolution: ADR-002/ADR-015 adopt Business as real. Since no module fully specifies it, this needs net-new design (schema, API, membership, UI) before Module 38 — not a reconciliation.

**Conflict-003**
- Module A: `Module_20` (Requirement + `requirement_versions` collection, append-only)
- Module B: `Module_13`, `Module_15` (Requirement as single embedded mutable document, no version collection)
- Conflicting concepts: Structural database design for Requirement persistence.
- Why it matters: A schema decision that becomes expensive to reverse once real Project data exists.
- Recommended resolution: ADR-003 adopts `Module_20`'s model — reasonable given no production data exists yet. Recommend formally marking `Module_13`/`Module_15`'s Requirement schema section superseded.

**Conflict-004**
- Module A: `module_25` (Template + GenerationRule as standalone, richly-structured entities)
- Module B: `module_31` (Template/Rule as bare LibraryItem tree-node types with no structured fields); `module_32` (per-Option embedded conditions, a third mechanism)
- Conflicting concepts: The actual runtime mechanism for conditional content generation — not just storage shape.
- Why it matters: These imply different rule-evaluation engines, different data entry UX, and different validation logic. Cannot be deferred to "Module 38 decides the Mongo shape" because the shape follows from the mechanism, not the other way around.
- Recommended resolution: Not resolved by ADR-007. Needs an explicit choice before Module 38.

**Conflict-005**
- Module A: `Module_28` (System / Individual / Company / Project Dashboards — 4 dashboards)
- Module B: ADR-010 (System Dashboard + Company Dashboard only — 2 dashboards)
- Conflicting concepts: Whether Individual/Personal Workspace users have a dedicated dashboard.
- Why it matters: Individual users are a first-class account mode throughout the corpus; without an Individual Dashboard concept, their landing experience is undefined.
- Recommended resolution: Not resolved by ADR-010 — recommend adding Individual Dashboard back, or explicitly defining it as a companyId-null variant of Company Dashboard.

**Conflict-006**
- Module A: `module_37 §37.17` (JWT payload embeds `role` and `companyId`)
- Module B: `module_22 §22.8` (JWT payload should be minimal, no role/company embedded); ADR-013's authorization flow (implies DB lookup after JWT, not JWT decode)
- Conflicting concepts: What the JWT access token payload contains.
- Why it matters: Directly affects whether role changes take effect immediately (DB-lookup model) or only after token refresh (embedded-claims model) — a real security/consistency tradeoff.
- Recommended resolution: ADR-013's flow implies the minimal-JWT position. Recommend stating this explicitly as an override of `module_37`'s own JWT design, since ADR-001 otherwise draws heavily on `module_37`.

**Conflict-007**
- Module A: `module_27` (Version Restore supported now, creates a new version)
- Module B: `module_35` (Version Restore explicitly deferred to Phase 2)
- Conflicting concepts: Whether Requirement Version Restore ships in MVP.
- Why it matters: Affects RequirementVersion API surface and UI scope for the initial release.
- Recommended resolution: Not addressed by ADR-003. Needs an explicit MVP-scope decision.

**Conflict-008**
- Module A: `Module_12`, `Module_17`, `module_21` (Sub-Flow, Scenario, Behavior, Expected Result, Acceptance Criteria as first-class LibraryItem *types*)
- Module B: `Module_4` (same concepts as content *fields* on a Requirement node); ADR-009 (4-type list: Feature, Flow, Template, GenerationRule, implying the same field-not-type treatment)
- Conflicting concepts: Whether these are LibraryItem types or content fields.
- Why it matters: Changes the tree structure depth and the query patterns for a Library node.
- Recommended resolution: ADR-009 implicitly sides with `Module_4`. Recommend stating this explicitly.

---

## 4. Missing Requirements

Only items genuinely absent or insufficiently defined even after the ADRs — not re-listing items the ADRs already settle.

- **Business membership lifecycle** — no `BusinessMembership`-equivalent concept exists anywhere (invited/active/removed states, who can add/remove a user from a Business). Required by ADR-015's "user may have access to one or multiple Businesses."
- **Role assignment workflow** — no module or ADR states *how* a Company Admin role gets assigned (is the Company creator automatically Company Admin, per the foundational scope docs? Can an existing Company Admin promote another member? Can there be more than one Company Admin?). Business Admin assignment has the same gap.
- **Permission management** — ADR-001 gives a fixed permission list per role but never states whether these are hardcoded platform constants or admin-configurable. If hardcoded (most likely for MVP), that should be stated explicitly to close off a scope question.
- **Business switching UX** — no concept parallel to the Workspace/Company Selector exists for choosing among multiple Businesses within a Company.
- **Requirement status enum** — ADR-003 introduces `Requirement.status` with no defined values; five incompatible candidates exist in the corpus.
- **Requirement Version Restore MVP scope** — directly contradictory between `module_27` (yes) and `module_35` (Phase 2), not addressed by ADR-003.
- **Library Item versioning trigger** — `version` fields exist on LibraryItem/Template/GenerationRule in multiple modules, but no module states whether version increments on every edit, only on publish, or only on a status transition.
- **Template versioning workflow** — same gap as above, specific to `module_25`'s Template entity: is an edit to a published Template a new version (immutable), or an in-place edit?
- **GenerationRule versioning workflow** — same gap, specific to GenerationRule.
- **Subscription enforcement mechanics** — unaffected by these ADRs; both foundational docs still say "exact numbers are not defined yet," and no module ever defines them. Still open, flagged again here since ADR-001 references "View Subscriptions" permissions without the underlying limits being defined.
- **Invitation status vocabulary** — three different enumerations still exist (`module_22`, `Module_30`, `Module_7`); not touched by any ADR.
- **Current company/business context persistence** — ADR-014/015 require re-validating context server-side per request (correct), but never state where "current company" and "current business" selection is persisted between requests (cookie, session, client-sent header re-validated each time). Needs a decision, however small.
- **Personal Library interaction with tenant isolation** — Personal Library is user-owned and portable across workspaces (both foundational docs), but no ADR addresses how tenant-isolation guards (scoped by companyId/businessId) correctly allow a user's own Personal Library access while operating inside a Company context. Not previously specified anywhere in the corpus either (`PROJECT_ANALYSIS.md` already flagged Personal Library as entirely unspecified in the Library modules).

## 5. Database Impact

- **User ↔ CompanyMembership:** No new conflict, but ADR-001's fix (role lives off the User document) needs the `CompanyMembership` collection to carry the role field, with the existing compound unique index on `(companyId, userId)` preserved. `module_37`'s draft `User.role`/`User.companyId` fields should not be carried forward.
- **Company ↔ Business:** Entirely new collection relationship with no precedent in any existing schema draft (`Module_13`/`15`/`20` never mention Business). This is net-new schema design, not an extension.
- **Requirement ↔ RequirementVersion:** Confirmed adoption of `Module_20`'s split. Because this is a clean adoption with no existing production data, there's no migration cost — but the snapshot fields (`selectionsSnapshot`, `templateSnapshot`, `generationSnapshot`, `renderedOutput`) mean every saved version stores a **full copy** of all referenced content, not a diff. Worth a deliberate note (not a blocker) that this trades storage growth for reproducibility guarantees, consistent with the corpus's repeated snapshot-stability requirement.
- **Library Item snapshots:** Consistent with the existing recursive `parentId` tree model; no new conflict.
- **Template ↔ GenerationRule:** Cannot be finalized until Conflict-004 is resolved — the relationship (standalone entities referencing `libraryItemId`, vs. bare tree-node types, vs. embedded per-Option conditions) determines whether this is one collection pair, or content embedded inside LibraryItem, or both.
- **Tenant-scoped resources:** If Business is adopted, every tenant-scoped collection (Project, Requirement, LibraryItem where company-scoped, Template, GenerationRule) needs a `businessId` field added on top of `companyId` — none of the existing schema drafts (`Module_13`/`15`/`20`) have this field, since Business didn't exist when those were written. This is a schema-wide addition, not a single-collection change.

## 6. API Impact

- Auth endpoints (login/refresh/logout) are stable and largely unaffected.
- Company Membership & Invitation endpoints need a `role` field added to invite/membership payloads and responses.
- **New API surface required:** Business CRUD, Business membership, Business switching — none of this exists in `Module_14` or `Module_23`.
- Permission-check middleware/guards (resource.action strings per `module_37`) affect essentially every protected endpoint — this is the widest-reaching API change of the set, though mechanically straightforward once the permission list is finalized (see ADR-001 required changes).
- Requirement endpoints need version-aware routes (create version, list version history, restore version — contingent on Conflict-007 being resolved) not present in `Module_14`/`Module_23`, both of which predate the versioned Requirement model.
- Dashboard endpoints need re-scoping to whatever dashboard set is finally decided (see Conflict-005) — this is on top of the already-open, ADR-independent contradiction that `Module_14`, `Module_23`, and `module_36` propose three incompatible URL namespaces (`/dashboard/*`, `/api/v1/system/*`, `/admin/*` + `/company/*`), which none of these 16 ADRs address.

## 7. Frontend Impact

- **Authentication:** token storage and refresh flow per ADR-012, pending the storage-strategy decision flagged above.
- **Company switching:** existing Workspace Selector concept extends cleanly; needs a Personal-Workspace-null state (Conflict/ADR-014 gap) and, if Business is adopted, a second-level Business switcher nested under the active Company.
- **RBAC/Permissions:** UI needs a permission-aware rendering helper driven by permissions resolved from the backend per the current company/business context — must not derive permissions by decoding the JWT client-side, consistent with the minimal-JWT resolution in Conflict-006.
- **Dashboards:** Two dashboard shells are specified (System, Company); Individual/Personal users currently have no defined landing view under this ADR set (Conflict-005) — needs a decision before frontend dashboard routing can be built.
- **Requirement Builder:** UI flow matches ADR-005's orchestration steps (pending the "Select Flows" wording fix); needs new UI surface for version history / restore if Conflict-007 resolves in favor of MVP-scope restore.

## 8. Security Review

- **JWT:** Recommend explicit minimal-payload policy (`userId` only), overriding `module_37`'s embedded role/companyId design — see Conflict-006. This is the one place where following ADR-001's primary supporting module (`module_37`) verbatim would reintroduce a security/consistency tradeoff the ADRs elsewhere (ADR-013's flow) implicitly reject.
- **Refresh Tokens:** "Revocable, securely stored" is stated correctly at the principle level; storage mechanism and rotation strategy remain undecided in the underlying corpus (`module_22` deferred this and no file ever closed it out) — should be closed before implementation, not carried forward as an open item indefinitely.
- **RBAC/Permissions:** Sound in principle; risk is drift between the ADR-001 permission list and whatever `module_37 §37.13`'s matrix actually contains, since the two were never directly diffed in this review (the source fork could not fully extract the matrix contents). Recommend a dedicated, single-source-of-truth permission table as its own artifact rather than text embedded in an ADR, to prevent this drift from recurring.
- **Tenant Isolation:** Backend-must-not-trust-client-companyId is universal and correctly retained. Adding Business as a fourth chain level (Requirement → Project → Business → Company) means every tenant-isolation guard needs a two-level check (company AND business) instead of one — this doubles the surface for a missed-check bug if guards aren't uniformly updated for the new chain depth. Flag as a specific implementation risk, not just a design note.
- **Resource Ownership:** Personal Library's cross-workspace ownership model (owned by user, not by any Company) is not addressed by any ADR and was already unspecified in the underlying Library modules — a tenant-isolation guard built only around Company/Business scope could incorrectly block a user's legitimate access to their own Personal Library while operating inside a Company context. Needs an explicit rule (e.g., Personal Library access checks ownership by userId directly, bypassing company/business tenant checks entirely).
- **Company Membership:** Multi-company, per-company role model is sound and matches the existing `CompanyMembership` entity used consistently across `Module_7`/`29`/`30`. No security concerns beyond the role-attachment clarification already requested in ADR-001.
- **Business Scope:** Same open questions as Company Membership, but with zero existing design to build from (see Conflict-002/Missing Requirements) — currently the weakest point in the security model simply because nothing has been specified yet, not because anything specified is wrong.

## 9. Architecture Risks

**CRITICAL**
1. Business entity has no existing schema, API, membership model, or creation flow anywhere in the 33-file corpus, yet ADR-002/ADR-015 make it a core tenant layer. Building it incorrectly on the first pass touches every tenant-scoped collection and guard.
2. Role-attachment point (`CompanyMembership.role` vs. some other shape) and the Company-role/Business-role interaction (does Business Admin need a separate Business-level role record, or is it derived from Company role?) is unstated. Getting this wrong means reworking every Guard.

**HIGH**
3. Template/GenerationRule mechanism (Conflict-004) — three incompatible designs exist in the corpus; only one should be built, and ADR-007 doesn't choose.
4. Dashboard scope reduction to 2 dashboards drops the Individual/Personal Dashboard that the core account model (Individual users, no Company) requires (Conflict-005).
5. JWT payload design conflict (Conflict-006) between `module_37`'s embedded-claims approach (which ADR-001 otherwise draws from) and the minimal-JWT approach implied by ADR-013's own authorization flow — needs an explicit, recorded override.

**MEDIUM**
6. Requirement status enum still unresolved (5 historical candidates; ADR-003 doesn't pick one).
7. Version Restore MVP-scope conflict (Conflict-007) between `module_27` and `module_35`.
8. RequirementVersion snapshot growth strategy (full copy per version) — not wrong, but worth a deliberate acknowledgment before high-volume usage.
9. Library Item type taxonomy simplification (ADR-009) needs to be stated as an explicit supersession of the wider type enums in `Module_12`/`Module_17`/`module_21`, or those modules will keep reading as current.

**LOW**
10. API URL scheme is still 3-way unresolved across `Module_14`/`Module_23`/`module_36` — pre-existing, unaffected by these ADRs, but still blocking before endpoint implementation.
11. Invitation status vocabulary still has 3 different enumerations — cosmetic, easy fix.
12. `/docs` restructuring (ADR-016) — pure repository reorganization, low risk, just needs an explicit go/no-go before moving 33+ files.

## 10. Final Recommendation

**A. Decisions that can be considered FINAL**
- ADR-004 (Library Snapshot) — fully consistent, most stable rule in the corpus.
- ADR-006 (Deterministic generation, no AI in Phase 1) — majority-supported, no unresolved conflict.
- ADR-008 (System vs. Company Library isolation) — universal agreement.
- ADR-011 (Backend security boundary) — universal agreement.
- The core mechanism of ADR-012 (JWT + refresh token) — universal agreement, though sub-details remain open (see B).

**B. Decisions that require clarification**
- ADR-001: where role attaches (CompanyMembership), exact permission matrix cross-check against `module_37 §37.13`.
- ADR-003: Requirement status enum, Version Restore MVP-scope decision.
- ADR-007 / ADR-009: which Template/GenerationRule mechanism, explicit type-taxonomy supersession statement.
- ADR-012: token lifetime, client storage strategy, refresh rotation strategy.
- ADR-013: explicit minimal-JWT-payload policy recorded as an override of `module_37`.
- ADR-014: Personal Workspace (no active company) representation in the context model.
- ADR-016: whether existing files get physically moved into `/docs`, or the structure applies only going forward.

**C. Decisions that should be changed**
- ADR-002 / ADR-015: Business entity needs to be treated as net-new design work (schema, membership, switching UX, creation flow) before being written into architecture as settled — currently stated as if formalizing an existing concept, when no module actually defines one.
- ADR-005: reword "Select Flows" to avoid implying the rejected fixed-hierarchy model.
- ADR-010: add back an Individual/Personal Dashboard (or explicitly define it as a null-company variant of Company Dashboard); decide whether Business gets its own dashboard shell.

**D. Ready to start Module 38?**

**Not yet.** Two CRITICAL items block schema design: the Business entity has no specification to build from, and the role-attachment/Company-role-vs-Business-role interaction is undefined. Both directly determine the shape of the User, CompanyMembership, Company, Business, Project, and Requirement collections that Module 38 would need to design. Recommend resolving Conflict-002 (Business entity), the role-attachment question from ADR-001, and Conflict-004 (Template/GenerationRule mechanism) explicitly before proceeding — everything else in section B/C can reasonably be decided in parallel with early Module 38 work without blocking it.
