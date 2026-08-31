# Final Architecture Decisions v4

## Status

This is the authoritative architecture baseline. It supersedes `FINAL_ARCHITECTURE_DECISIONS_V3.md` ("V3") by closing the one blocker `FINAL_ARCHITECTURE_VALIDATION_V3.md` reported: V3's unqualified "every Project MUST belong to exactly one Business" made Personal/Individual Projects — a real, long-standing requirement (`business_analysis_platform_agreed_scope.md §2.1`, `MVP_Scope.md §2/§13`, `Module_20 §20.19`) — unrepresentable, since Business cannot exist without a Company. All other V3 decisions are carried forward unchanged; only ADR-002 and ADR-005 are updated, and one extension beyond what was explicitly specified is made and flagged (see "Extension Beyond Explicit Instruction" below).

No schemas, models, modules, components, endpoints, or application code are created by this document.

---

# ADR-002 — Business Architecture *(updated in V4)*

## Decision

The system has exactly two valid Project ownership modes: **Personal Project** and **Company Project**. Business applies to Company Projects only.

### Personal Project

Belongs to the user's Personal Workspace.

```
ownerType     = individual
ownerUserId   = required
companyId     = null
businessId    = null
```

A Personal Project must not require a Company. A Personal Project must not require a Business. Personal Projects are not part of Company tenancy — they are authorized through direct user ownership (`Project.ownerUserId === authenticatedUser.id`).

### Company Project

Belongs to exactly one Company **and** exactly one Business.

```
ownerType     = company
companyId     = required
businessId    = required
```

The referenced Business must belong to the same Company: `Business.companyId === Project.companyId`, backend-verified, never client-trusted.

```
Company
  ↓
Business
  ↓
Company Project
```

Every Company Project must belong to exactly one Business.

## Default Business (unchanged from V3)

When a Company is created, the system automatically creates a Default Business, so a new Company can immediately create Company Projects without first requiring the user to manually create a Business:

```
Company created
    ↓
Default Business created automatically
    ↓
User can immediately create Company Projects
```

The Default Business is a normal Business record — renamable and manageable like any other.

## Supersession

**V3 wording (superseded):** "Every Project MUST belong to exactly one Business."

**V4 wording (authoritative):** "Every **Company** Project MUST belong to exactly one Business. **Personal Projects are intentionally Company-less and Business-less.**"

Reason: V3's unqualified wording only considered the Company-Project case and, taken literally, made Personal Projects — an established requirement present since the original `business_analysis_platform_agreed_scope.md` — impossible to represent. This was not a pre-existing corpus contradiction; it was introduced by V3's wording and is closed here.

# ADR-005 — Multi-Tenant Isolation *(updated in V4)*

Company is the primary tenant boundary for Company-owned resources. Every Company-owned resource is isolated by Company; for Business-scoped resources the effective scope is `companyId + businessId`, both backend-derived and never trusted from the client.

**Extension beyond explicit instruction (flagged, not silent):** the final decision as given specifies `companyId`/`businessId` nullability for `Project` only. The same resolution necessarily extends one level down to `Requirement` and `RequirementVersion`, since a Requirement under a Personal Project has no Company or Business to inherit either — V3's ADR-005 stated `companyId + businessId` are "required, not optional" for every Business-scoped resource including Requirement and RequirementVersion, which would silently reintroduce the exact same contradiction ADR-002 just closed, one level deeper. This is resolved here by the same pattern already established for Project, not by inventing a new rule:

- `Requirement` and `RequirementVersion` do not need their own independently-required `companyId`/`businessId` fields — tenant scope is resolved via `Requirement.projectId → Project.companyId/businessId`.
- If `companyId`/`businessId` are denormalized onto `Requirement`/`RequirementVersion` for query convenience (a Module 38 implementation choice, not decided here), they must mirror the parent Project's values exactly: both null for a Requirement under a Personal Project, both required and matching for a Requirement under a Company Project.

For Company-scoped resources, the backend verifies `companyId` and `businessId` against the authenticated user's current CompanyMembership and BusinessMembership, and verifies `Business.companyId === Project.companyId`. For Personal resources, tenant scope checks are bypassed entirely in favor of direct ownership: `resource.ownerUserId === authenticatedUser.id` (via the owning Project, ultimately).

# ADR-001, 003, 004, 006–030 — unchanged from V3

Carried forward with no changes, per the explicit "do not change" list:

- ADR-001 Account, Company Membership & RBAC
- ADR-003 Business Membership & Business Roles — Company Admin exclusively grants/revokes/changes BusinessMembership; Business Admin cannot; audit fields (`grantedBy/grantedAt/revokedBy/revokedAt`) required
- ADR-004 Permission Model (`resource.action`, matrix deferred)
- ADR-006 Requirement + RequirementVersion
- ADR-007 Requirement/User Story Cardinality
- ADR-008 Requirement Status
- ADR-009 Version Restore (restore creates a new version; historical versions immutable)
- ADR-010 Library Snapshot (mandatory)
- ADR-011 Recursive Library Tree (arbitrary depth)
- ADR-012 Library Scopes (System / Company / Personal)
- ADR-013 Library Item Type Taxonomy — exactly `Feature | Flow | Template | GenerationRule`; Sub-Flow / Scenario / Behavior / Expected Result / Acceptance Criteria / Business Rule are content, not types
- ADR-014 Template & GenerationRule
- ADR-015 Requirement Builder
- ADR-016 Deterministic Generation (AI is Phase 2)
- ADR-017 Dashboards (System / Company / Personal; no separate Business Dashboard)
- ADR-018 Company Context
- ADR-019 Business Context (subordinate to Company Context)
- ADR-020 Authentication (JWT + Refresh Token)
- ADR-021 Minimal JWT Payload
- ADR-022 Authorization Flow
- ADR-023 Backend Security Boundary
- ADR-024 Personal Workspace (first-class; resources user-owned, not Company-owned)
- ADR-025 Subscription & Points
- ADR-026 Refresh Token Strategy
- ADR-027 Export / Render History
- ADR-028 Redis / WebSocket / Queue
- ADR-029 API Architecture
- ADR-030 Documentation Source of Truth

Full text of each is unchanged from `FINAL_ARCHITECTURE_DECISIONS_V3.md` — see that document for the complete wording; it is not repeated here to avoid drift between two copies of identical text.

---

# Project Ownership & Scope Rules

| Project Type | ownerType | ownerUserId | companyId | businessId |
|---|---|---|---|---|
| Personal | `individual` | required | `null` | `null` |
| Company | `company` | creator/owner, per ADR-001/ADR-003 role rules | required | required |

Rules:

- **Company Projects:** `businessId` must reference a Business belonging to `companyId` (`Business.companyId === Project.companyId`, backend-verified).
- **Personal Projects:** `businessId` must be `null`. `companyId` must be `null`.
- **Requirement / RequirementVersion:** inherit tenant scope from their owning Project via `projectId`; if denormalized, must mirror the parent Project's `companyId`/`businessId` nullability exactly (see ADR-005 extension above).
- A Project's `ownerType` is immutable after creation — MVP does not support converting a Personal Project into a Company Project or vice versa (not previously specified by any module or ADR; stated here only to close an obvious adjacent question the ownership split raises, not to introduce new scope — if conversion is desired later, it is a Phase 2 decision).

---

# Final Domain Model

```
System
 └── System Library

User
 ├── Personal Workspace
 │      ├── Personal Dashboard
 │      ├── Personal Library
 │      └── Personal Projects           (ownerType=individual, companyId=null, businessId=null)
 │             └── Requirements
 │                   └── Requirement Versions
 │
 └── CompanyMembership(s)
        ↓
      Company
        ├── Company Library
        ├── Company Memberships
        │       └── Users
        │
        └── Business(es)                (≥1; Default Business auto-created at Company creation)
              ├── Business Memberships
              │       └── Users
              │
              └── Company Projects       (ownerType=company, companyId required, businessId required)
                    └── Requirements
                          └── Requirement Versions
```

# Superseded Decisions Log — additions in V4

| Older Decision | New Decision | Status | Reason |
|---|---|---|---|
| V3 ADR-002 — "Every Project MUST belong to exactly one Business" (unqualified) | V4 ADR-002 — "Every **Company** Project MUST belong to exactly one Business; Personal Projects are Company-less and Business-less" | SUPERSEDED | V3's unqualified wording made Personal Projects unrepresentable, contradicting `business_analysis_platform_agreed_scope.md §2.1`, `MVP_Scope.md §2/§13`, and `Module_20 §20.19`'s established `ownerType: individual\|company` model |
| V3 ADR-005 — `companyId`/`businessId` "required, not optional" on every Business-scoped resource including Requirement/RequirementVersion | V4 ADR-005 — Requirement/RequirementVersion tenant scope resolved via `projectId`; if denormalized, mirrors the parent Project's nullability | SUPERSEDED | Direct consequence of the ADR-002 fix — without this, the same Personal-Project contradiction reappears one level down at the Requirement level |

All rows from V3's Superseded Decisions Log remain in force and are not repeated here.

# Architecture Status Before Module 38

Everything listed as resolved in V3 remains resolved. Additionally now resolved:

- Personal Projects and Company Projects are both fully representable, with explicit `ownerType`/`companyId`/`businessId` rules for each
- The Business-mandatory rule is correctly scoped to Company Projects only
- Requirement/RequirementVersion tenant-scope nullability correctly mirrors their parent Project's ownership mode

# Non-Blocking Follow-Ups

Unchanged from V3: permission matrix finalization, Individual/Company subscription plan-limit details, Business-count subscription limit dimension, API URL namespace standardization, export/render-history persistence decision, refresh-token rotation strategy, physical `/docs` reorganization, Personal Library sharing mechanism (Phase 2). Newly noted, non-blocking: Project `ownerType` immutability / no Personal-to-Company conversion path in MVP (stated above; revisit only if a future requirement calls for conversion).
