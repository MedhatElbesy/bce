# Final Architecture Decisions v3

## Status

This is the authoritative architecture baseline. It supersedes `Final_Architecture_Decisions_v2.md` ("V2") by resolving the three conditions `FINAL_ARCHITECTURE_VALIDATION.md` left open for Module 38 readiness: Business mandatory/optional, BusinessMembership authority, and LibraryItem type taxonomy. Every other decision approved in V2 is carried forward unchanged. No V2 decision is silently dropped — carried-forward ADRs are marked **(unchanged from V2)**; changed ones are marked **(updated in V3)**; brand-new ones are marked **(new in V3)**.

This document does not create schemas, models, modules, components, endpoints, or any application code. It is architecture documentation only.

---

# ADR-001 — Account, Company Membership & RBAC *(unchanged from V2)*

The platform uses: System Admin, Company Admin, Business Admin, BA/Member.

Authorization uses Roles + Permissions.

The `User` entity does not contain a global `companyId` or company-specific role. Instead:

```
User
  ↓
CompanyMembership
  ↓
Company
```

A user may belong to multiple Companies. A CompanyMembership contains the user's Company-level role.

# ADR-002 — Business Architecture *(updated in V3)*

## Decision

Business is a real, **mandatory** domain entity inside a Company.

Final hierarchy:

```
System
  ↓
Company
  ↓
Business
  ↓
Project
  ↓
Requirement
  ↓
RequirementVersion
```

Every Project **must** belong to exactly one Business. `Project.businessId` is **required / NOT NULL** for MVP — nullable `businessId` is explicitly rejected.

Business is not a tenant independent from Company — it is a Company-scoped organizational/workspace boundary.

## Default Business Rule

To avoid forcing every new Company through extra setup before its first Project, Company creation **must** automatically create a Default Business:

```
Company created
    ↓
Default Business created automatically
    ↓
User can immediately create Projects
```

The Default Business is a normal Business record — it can be renamed and managed like any other Business once created. It carries no special type flag or protected status beyond being the one that exists automatically at Company-creation time.

## Resolution note

This closes Critical Conflict C-1 from `FINAL_ARCHITECTURE_VALIDATION.md`: the prior V2 domain-model diagram implied Business was mandatory but never said so, and defined no default-business mechanism. Both gaps are closed here.

# ADR-003 — Business Membership & Business Roles *(updated in V3)*

## Decision

Business-level access is represented separately from CompanyMembership:

```
User
  ↓
CompanyMembership
  ↓
BusinessMembership
  ↓
Business
```

CompanyMembership answers "what can this user do at the Company level?" BusinessMembership answers "what can this user do inside this Business?"

BusinessMembership roles include, at minimum: `business_admin`, `ba_member`.

## Business Membership Authority (final)

**Company Admin can:**
- Create a BusinessMembership (add a user to a Business)
- Change a BusinessMembership's role
- Revoke a BusinessMembership

**Business Admin cannot:**
- Grant a BusinessMembership to anyone
- Revoke another user's BusinessMembership
- Assign Business Admin to another user

Business Admin manages Business **resources** (Projects, Requirements within that Business, per ADR-004's permission list). Business Admin does **not** manage Business **membership** — that authority stays at the Company level, held exclusively by Company Admin. This mirrors the existing corpus-wide pattern that resource management and membership/access administration are separate concerns (the same split already exists between "any Company Member can create content" and "only Company Admin manages Company membership").

## Auditability

BusinessMembership must support auditability. At minimum, the conceptual record should carry:

```
userId
businessId
role
status
grantedBy
grantedAt
revokedBy
revokedAt
createdAt
updatedAt
```

This is an architecture decision, not a schema — the Mongoose shape is deferred to Module 38, consistent with ADR-013 below.

## Resolution note

This closes the BusinessMembership authority gap identified in `FINAL_ARCHITECTURE_VALIDATION.md` §3/§4/§9 (a required condition for Module 38 readiness). No prior module conflicts with this decision — BusinessMembership is a net-new concept with no precedent to reconcile.

# ADR-004 — Permission Model *(unchanged from V2)*

Permissions use `resource.action` (e.g. `company.view`, `business.create`, `project.edit`, `requirement.publish`, `library.publish`). Permissions are evaluated according to System scope, Company membership, Business membership, and resource ownership/access. The exact final permission matrix is still generated from these scope rules rather than relying on role names alone — this remains a non-critical follow-up, not a Module 38 blocker (see `FINAL_ARCHITECTURE_VALIDATION.md` §9).

# ADR-005 — Multi-Tenant Isolation *(updated in V3)*

Company is the primary tenant boundary. Every Company-owned resource must be isolated by Company.

Because Business is now mandatory (ADR-002), the effective scope for every Business-scoped resource (Project, Requirement, RequirementVersion) is:

```
companyId + businessId
```

Both fields are required, not optional, on every such resource — this was the prior V2 ambiguity ("effective scope is companyId + businessId" without stating whether businessId is always present); ADR-002 now makes it always present.

The backend must not trust a client-provided `companyId` or `businessId`. NestJS derives and validates scope from authenticated context and memberships (CompanyMembership, then BusinessMembership).

# ADR-006 — Requirement Persistence *(unchanged from V2)*

```
Requirement
  ↓
RequirementVersion
```

Requirement is the logical requirement (`title, projectId, status, currentVersionId, createdBy, createdAt, updatedAt`). RequirementVersion is an immutable historical version (`requirementId, versionNumber, selectionsSnapshot, customContent, renderedOutput, templateSnapshot, generationSnapshot, createdBy, createdAt`).

# ADR-007 — Requirement/User Story Cardinality *(unchanged from V2)*

A Requirement is the container for one generated User Story + Acceptance Criteria set per RequirementVersion. The old one-Requirement-to-many-independent-User-Stories model is superseded for MVP.

# ADR-008 — Requirement Status *(unchanged from V2)*

MVP Requirement statuses: `draft`, `in_progress`, `completed`, `archived`. `published` and `exported` are not Requirement lifecycle statuses in MVP; if publication/export tracking is needed, it is modeled as a separate concern (see ADR-027).

# ADR-009 — Version Restore *(unchanged from V2)*

Version history and Version Restore are both part of MVP. Restore does not mutate historical versions — it creates a new current version (e.g. restoring Version 1 while at Version 3 creates Version 4; Versions 1–3 remain immutable).

# ADR-010 — Library Snapshot *(unchanged from V2)*

Mandatory rule. Selecting a Library Item snapshots the content/version/metadata needed to reproduce the Requirement into the RequirementVersion. Later Library changes must not mutate existing RequirementVersions.

# ADR-011 — Recursive Library Tree *(unchanged from V2)*

The Library is an arbitrary-depth recursive tree — not restricted to `Domain → Feature → Flow`. The Requirement Builder uses depth-agnostic terminology ("Navigate Tree," "Select Node," "Select Child Node") and must not imply a fixed hierarchy.

# ADR-012 — Library Scopes *(unchanged from V2)*

Three Library scopes: System Library (platform-wide, system-owned), Company Library (Company-owned, accessible only to authorized members of that Company), Personal Library (owned by an individual User, accessible only to that User unless an explicit future sharing mechanism is introduced).

# ADR-013 — Library Item Type Taxonomy *(updated in V3 — final)*

## Decision

The authoritative, final LibraryItem logical types for MVP are exactly:

```
Feature
Flow
Template
GenerationRule
```

These four values are the **only** `LibraryItem.type` values. The following are explicitly **not** LibraryItem types:

```
Sub-Flow
Scenario
Behavior
Expected Result
Acceptance Criteria
Business Rule
```

These are content/structure concepts that live inside a node's content model (a Feature or Flow's Business Rules, Scenarios, Expected Results, etc. — matching `Module_4`'s node-content framing) and/or inside the Requirement/RequirementVersion snapshot model — not separate tree-node types.

Do **not** build an 8- or 6-value type enum (the shape used in `Module_12` and `Module_17`/`module_21`). `LibraryItem.type` is exactly `Feature | Flow | Template | GenerationRule`.

The recursive tree (ADR-011) remains the common navigation structure regardless of type — a Template or GenerationRule node can still nest under a Feature/Flow node at arbitrary depth. The exact MongoDB representation (embedded vs. referenced, how Template/GenerationRule attach to the tree) remains deferred to Module 38, per ADR-014; what's now fixed is the type vocabulary itself, not its storage shape.

## Resolution note

This closes Critical Conflict C-2 from `FINAL_ARCHITECTURE_VALIDATION.md`. `Module_12`'s 8-type enum and `Module_17`/`module_21`'s 6-type enum are explicitly superseded (see Superseded Decisions Log below) — they treated Sub-Flow, Scenario, Behavior, Expected Result, and Acceptance Criteria as first-class LibraryItem types; this architecture treats them as content fields instead, consistent with `Module_4`'s original node-content model.

# ADR-014 — Template & GenerationRule *(unchanged from V2)*

Template and GenerationRule are separate logical concepts. Template defines output structure; GenerationRule defines transformation/selection logic (input, condition, priority, action, variables). The older per-Option conditions concept (`module_32`) is treated as a rule capability, not a competing generation architecture. Module 38 determines whether rules are persisted as embedded configuration or separate referenced documents.

# ADR-015 — Requirement Builder *(unchanged from V2)*

UI + orchestration layer: `Project → Create Requirement → Requirement Builder → Navigate/Select Library Nodes → Configure Selections → Add Custom Content → Generate → RequirementVersion`. Supports recursive navigation, selection, custom content, live client-side rendering, server-side generation/validation when required, debounced autosave. Backend calls happen on meaningful actions, not every UI click.

# ADR-016 — Deterministic Generation *(unchanged from V2)*

MVP generation is deterministic: `Inputs → Generation Rules → Template → Rendered Requirement`. AI is not part of Phase 1; AI is Phase 2. The earliest AI-oriented rendering specification (`Module_5`) is superseded.

# ADR-017 — Dashboards *(unchanged from V2)*

System Dashboard (System Admin only), Company Dashboard (Company-scoped, per permissions), Personal Dashboard (landing workspace for a user with no active Company context, or Personal Workspace selected). Business does not require a separate dashboard shell in MVP — Business-scoped information is presented inside the Company Dashboard / Business context.

# ADR-018 — Company Context *(unchanged from V2)*

A user may belong to multiple Companies; the application maintains a Current Company Context and lets the user switch between authorized Companies (backend verifies CompanyMembership before accepting the context). A user can also operate in Personal Workspace without an active Company context.

# ADR-019 — Business Context *(unchanged from V2)*

Inside the active Company, the user may switch between Businesses they're authorized to access. Business context is subordinate to Company context — a Business can never be selected outside the active Company.

# ADR-020 — Authentication *(unchanged from V2)*

JWT Access Token (short-lived) + Refresh Token (revocable).

# ADR-021 — Minimal JWT Payload *(unchanged from V2)*

JWT contains only stable authentication identity information: `{"sub": "userId", "tokenType": "access"}`. Company, role, permissions, and businessIds are never embedded — they are resolved from server-side state on every request, since they can change mid-token-lifetime.

# ADR-022 — Authorization Flow *(unchanged from V2)*

```
Request → JWT Authentication → User → Current Company Context → Company Membership
  → Business Membership (if required) → Permission → Resource Ownership → Service → MongoDB
```

React permission checks are UX only; NestJS is the actual security boundary.

# ADR-023 — Backend Security Boundary *(unchanged from V2)*

React: route protection, permission-aware UI, UX. NestJS: authentication, authorization, tenant isolation, resource ownership, business rules. MongoDB: persistence. No security rule may depend exclusively on React.

# ADR-024 — Personal Workspace *(unchanged from V2)*

Personal Workspace is a first-class user context: `Personal Workspace → Personal Dashboard → Personal Library`. Personal resources are owned by the User, not by any Company — and, by extension, not scoped by any Business.

# ADR-025 — Subscription & Points *(unchanged from V2)*

Subscription is Company-level for Company subscriptions (Individual/Personal subscriptions continue to exist alongside them, per `business_analysis_platform_agreed_scope.md §7` and `MVP_Scope.md §13` — plan limits for both remain a separate, not-yet-finalized product decision). Points are not consumed when using Requirements or Library Items; Points monetization/usage is deferred. No database design should assume a Points-deduction workflow for MVP.

# ADR-026 — Refresh Token Strategy *(unchanged from V2)*

MVP uses revocable Refresh Tokens. Rotation strategy is deferred unless required by the final security implementation; the design must allow future rotation without redesigning the authentication domain.

# ADR-027 — Export / Render History *(unchanged from V2)*

The application distinguishes RequirementVersion (authoritative historical content) from export/render execution history. Whether export/render executions get a dedicated persisted collection is decided in the relevant implementation/API module based on actual MVP requirements.

# ADR-028 — Redis / WebSocket / Queue *(unchanged from V2)*

Not automatically mandatory MVP infrastructure. Introduced only where an approved MVP feature requires them. A System Health dashboard widget is not proof they're mandatory.

# ADR-029 — API Architecture *(unchanged from V2)*

API structure standardized before endpoint implementation, following one consistent convention. No implementation mixes `/dashboard/*`, `/api/v1/system/*`, `/admin/*`, `/company/*` without an explicit architecture decision. Exact REST route structure finalized before API implementation.

# ADR-030 — Documentation Source of Truth *(unchanged from V2)*

Project documentation organized as `/docs/modules` + `/docs/architecture`. Architecture decisions belong under `/docs/architecture/` (`ARCHITECTURE_DECISIONS.md`, `DOMAIN_MODEL.md`, `SECURITY_MODEL.md`). Existing module files are not silently rewritten or deleted. Superseded decisions must be explicitly marked as superseded — see the log below, which is the artifact this ADR requires.

---

# Superseded Decisions Log

Every older decision that conflicts with this V3 baseline, made explicit per ADR-030.

| Older Decision | New Decision | Status | Reason |
|---|---|---|---|
| `Module_16`, `module_22`, `Module_29`, `Module_30`, `Module_7`, `Module_11 §11.6`, `Module_12`, `module_21`, `module_25`, `module_31`, `Module_28 §28.8` — "no Company Admin role, flat membership-only access" | ADR-001 — System Admin / Company Admin / Business Admin / BA-Member, full RBAC | SUPERSEDED | Matches `module_37`, `module_36`, and both foundational scope documents; the flat-membership model was the minority position across the corpus |
| `Module_6`, `Module_11`, `Module_19`, `module_27`, `module_35` — `Company → Project` directly, no Business layer | ADR-002 — `Company → Business → Project`, Business mandatory | SUPERSEDED | Business is now a mandatory, Company-scoped domain entity; every Project belongs to exactly one Business, with a Default Business auto-created per Company |
| `Module_6 §11` — "One Requirement does not necessarily equal one User Story" (one-to-many, independent User Story records) | ADR-007 — Requirement is the container for exactly one generated User Story + AC set per RequirementVersion | SUPERSEDED | Explicit MVP simplification; matches the majority model in `Module_11/27/35` |
| `Module_6` (Draft/Ready), `Module_9/18` (Draft/Completed), `module_24/27` (+Archived, no In Progress), `Module_19 §19.6` (+Exported), `module_35` (+Published) | ADR-008 — `draft / in_progress / completed / archived`; published/exported are not lifecycle statuses | SUPERSEDED | Publish/export tracking is a separate concern (ADR-027); this consolidates six prior enumerations into one |
| `module_35` — "Version Restore explicitly deferred to Phase 2" | ADR-009 — Version Restore is in MVP; restore creates a new version | SUPERSEDED | Reverts `module_35`'s later scope reduction in favor of `module_27`'s fuller MVP model |
| `Module_13`, `Module_15` — Requirement as a single embedded, mutable document, no version collection | ADR-006 — `Requirement` + `RequirementVersion`, append-only, immutable versions | SUPERSEDED | Matches `Module_20`'s later, cleaner design; no production data exists to migrate |
| `Module_12` (8-type LibraryItem enum: Feature/Flow/Sub-Flow/Scenario/Business Rule/Behavior/Expected Result/Acceptance Criteria), `Module_17`/`module_21` (6-type enum: feature/flow/subFlow/scenario/rule/behavior) | ADR-013 — `LibraryItem.type` is exactly `Feature \| Flow \| Template \| GenerationRule`; the rest are content fields | SUPERSEDED | Separates LibraryItem identity/type from content structure, consistent with `Module_4`'s node-content model |
| `module_37 §37.17` — suggested JWT payload `{sub, role: "company_admin", companyId}` | ADR-021 — minimal payload `{sub, tokenType}` only | SUPERSEDED | Avoids stale-claim bugs when role or membership changes mid-token-lifetime; matches `module_22`'s original minimal-JWT position |
| `Module_5` — AI framed as an active MVP-assisting generation layer | ADR-016 — deterministic-only generation in Phase 1; AI is Phase 2 | SUPERSEDED | Six of the seven other rendering-focused modules (`9, 10, 18, 24, 26, 32, 34`) agree AI is out of MVP scope |
| `Module_28 §28.6` — "Individual Dashboard" | ADR-017 — "Personal Dashboard" | SUPERSEDED (naming only) | Same concept, renamed for consistency with "Personal Workspace" (ADR-024) — not a functional change |

No module content is deleted. Each row's "Older Decision" module remains on disk as historical record; this table is the authoritative pointer to what's current.

---

# Final Domain Model

```
System
 │
 ├── System Admin
 │
 ├── System Library
 │
 └── Companies
       │
       ├── Company Memberships
       │       └── Users
       │
       ├── Businesses  (≥1 per Company; Default Business auto-created at Company creation)
       │       ├── Business Memberships
       │       │       └── Users
       │       │
       │       └── Projects  (every Project.businessId required)
       │             └── Requirements
       │                   └── Requirement Versions
       │
       └── Company Library

Separately:

User
  ↓
Personal Workspace
  ├── Personal Dashboard
  └── Personal Library
```

# Final Security Model *(unchanged from V2)*

```
                 REQUEST
                    │
                    ↓
              JWT Authentication
                    │
                    ↓
                  USER
                    │
          ┌─────────┴─────────┐
          ↓                   ↓
 Personal Context       Company Context
                              │
                              ↓
                    Company Membership
                              │
                              ↓
                    Business Context
                              │
                              ↓
                    Business Membership
                              │
                              ↓
                        Permission
                              │
                              ↓
                    Resource Ownership
                              │
                              ↓
                          SERVICE
                              │
                              ↓
                         MONGODB
```

# Architecture Status Before Module 38

The following are now considered fully resolved:

- Company Admin exists
- Business exists and is mandatory under Company
- Default Business is auto-created with every Company
- `Project.businessId` is required
- BusinessMembership exists; only Company Admin can grant/revoke it
- Business Admin manages Business resources, not Business membership
- Company Membership carries Company-level role
- `LibraryItem.type` is exactly Feature / Flow / Template / GenerationRule
- Sub-Flow / Scenario / Behavior / Expected Result / Acceptance Criteria / Business Rule are content concepts, not LibraryItem types
- Requirement is versioned; RequirementVersion is immutable
- Requirement contains one generated User Story + AC set per version
- Version Restore is MVP scope; restore creates a new version
- Library snapshots are mandatory
- Recursive Library tree is mandatory (arbitrary depth)
- System / Company / Personal Libraries exist
- Deterministic generation is MVP; AI is Phase 2
- Template and GenerationRule are separate logical concepts
- System / Company / Personal Dashboards exist; Business has no separate dashboard shell
- JWT + Refresh Token is the authentication model; JWT remains minimal
- Backend is the security boundary
- Company is the primary tenant; Business is subordinate to Company

# Non-Blocking Follow-Ups (do not block Module 38)

- Finalize the `resource.action` permission matrix (ADR-004)
- Restate/confirm Individual Subscription plan-limit details alongside Company plan limits (ADR-025)
- Define a Business-count subscription limit dimension, or confirm Businesses are unlimited per Company
- Standardize the API URL namespace before endpoint implementation (ADR-029)
- Decide whether export/render execution history is a persisted collection (ADR-027)
- Decide refresh-token client storage and rotation strategy (ADR-026)
- Execute the physical `/docs/modules` + `/docs/architecture` reorganization (ADR-030)
- Personal Library sharing mechanism — correctly scoped as Phase 2, no MVP action needed

# Implementation Gate

Module 38 must not begin until validation confirms: no CRITICAL architecture conflicts, no unresolved domain ownership conflicts, no unresolved RBAC scope conflicts, no unresolved Requirement persistence conflicts, no unresolved Template/GenerationRule mechanism conflicts, no unresolved Business mandatory/optional conflict, no unresolved BusinessMembership authority conflict, no unresolved LibraryItem type taxonomy conflict.

```
Architecture Decisions v3
        ↓
FINAL VALIDATION (v3)
        ↓
FREEZE ARCHITECTURE
        ↓
Module 38
        ↓
MongoDB Database Architecture
        ↓
Mongoose Schemas
```
