# Module 38 — MongoDB Database Architecture & Mongoose Schemas

## Status

This document is the Phase 0–2 database architecture deliverable for Module 38: domain reconciliation, collection design, indexes, integrity rules, and transaction boundaries. It does **not** include implemented Mongoose/NestJS code — see "Why No Code Was Written" at the end, which is a hard prerequisite gap, not an architecture problem. `FINAL_ARCHITECTURE_DECISIONS_V4.md` is treated as authoritative throughout; nothing here reopens an already-approved V4 decision. Where this document makes a genuine new judgment call that V4 explicitly delegated to Module 38, it is flagged inline as such, not presented as if V4 had already decided it.

---

## Phase 1 — Reconciliation of Legacy Database Designs

V4's own Superseded Decisions Log already resolves the substantive conflicts. This table maps each historical conflict directly to the collection design used below, so the reconciliation is traceable rather than asserted:

| Historical conflict | Modules involved | Resolution used below |
|---|---|---|
| Requirement as single embedded document vs. Requirement+Version split | `Module_13/15` vs. `Module_20` | `Requirement` + `RequirementVersion`, per V4 ADR-006 (unchanged from V2/V3) |
| Project ownership shape (`companyId`+`ownerUserId` vs. polymorphic `ownerType`/`ownerId`) | `Module_13/15` vs. `Module_20` | Polymorphic `ownerType: individual\|company`, per V4 ADR-002 — this is also the shape that made the Personal/Company Project split representable at all |
| Company ownership field name (`ownerUserId` vs. `ownerId`) | `Module_13/15` vs. `Module_20` | `createdBy` used for the creating user; Company has no single "owner" field since Company Admin is a `CompanyMembership` role, not an owner pointer (per V4 ADR-001) |
| CompanyMembership vs. ProjectMembership as separate collections | `Module_15` (both) vs. `Module_20` (drops ProjectMembership) | Only `CompanyMembership` and `BusinessMembership` exist; Project access is derived from Company/Business membership plus resource ownership (Personal Projects), not a separate per-Project membership collection — no module or ADR ever specified fine-grained per-Project membership, so none is introduced here |
| Template/GenerationRule as standalone entities vs. bare LibraryItem type vs. embedded per-Option conditions | `module_25` vs. `module_31` vs. `module_32` | See "LibraryItem, Template & GenerationRule" below — this is the one place V4 explicitly left the final call to Module 38 (ADR-014: "Module 38 will determine... based on access patterns and versioning requirements") |
| `exports` as a persisted collection vs. stateless action | `Module_20` vs. `Module_13/14/15/23` | Not decided here — V4 ADR-027 explicitly defers this to "the relevant implementation/API module." No `exports` collection is introduced by Module 38 |
| Business absent from all pre-V2 DB designs | `Module_13/15/20` | `Business` and `BusinessMembership` introduced fresh, per V4 ADR-002/ADR-003 |

No old module is modified or deleted. Every collection below traces to a specific V4 ADR; where none applies, that is stated explicitly.

---

## Phase 2 — Collection Summary

| Collection | Scope | Ownership | Key References | Mutable? | Versioned? | Key Indexes |
|---|---|---|---|---|---|---|
| `users` | System | Self | — | Yes (profile fields) | No | `email` (unique) |
| `companies` | System | `createdBy` (User) | `createdBy` | Yes | No | `createdBy`; `status` |
| `companymemberships` | Company | Company | `userId`, `companyId` | Yes (role/status) | No | `(companyId, userId)` unique; `userId`; `(companyId, status)` |
| `businesses` | Company | Company | `companyId`, `createdBy` | Yes | No | `companyId` |
| `businessmemberships` | Business | Business | `userId`, `businessId`, `grantedBy`, `revokedBy` | Yes (role/status) | No | `(businessId, userId)` unique; `userId`; `(businessId, status)` |
| `projects` | Personal or Company+Business | User or Company | `ownerUserId` \| (`companyId`+`businessId`), `createdBy` | Yes | No | `ownerUserId`; `(companyId, businessId)`; `status` |
| `requirements` | Inherits parent Project's scope | Project | `projectId`, `currentVersionId`, `companyId`?, `businessId`? | Yes (status/currentVersionId only) | Via `RequirementVersion` | `projectId`; `(companyId, businessId)`; `status` |
| `requirementversions` | Inherits parent Requirement's scope | Requirement | `requirementId`, `createdBy` | **No — append-only** | Yes (is the version) | `(requirementId, versionNumber)` unique; `(requirementId, createdAt)` |
| `libraries` | System, Company, or Personal | System/Company/User | `companyId`?, `ownerUserId`? | Yes (name/description) | No | `(scope, companyId)` unique where company-scoped; `(scope, ownerUserId)` unique where personal-scoped |
| `libraryitems` | Inherits parent Library's scope | Library | `libraryId`, `parentId`, `appliesToItemId`? (GenerationRule only) | Yes (draft state); published versions immutable at application level | Yes (`version` field, Library-style publish versioning) | `(libraryId, parentId)`; `(libraryId, type)`; `(libraryId, status)` |
| `subscriptions` | Individual or Company | User or Company | `ownerId` | Yes | No | `(ownerType, ownerId)` |
| `refreshtokens` | User | User | `userId` | No (revoke-only via `revokedAt`) | No | `userId`; `tokenHash` unique; TTL on `expiresAt` |

No `templates`, `generationrules`, `exports`, or `dashboards` collections are introduced — reasoning below.

---

## Collection Definitions

### `users`

**Purpose:** Platform-wide identity. **Scope:** System — not tenant-scoped; a User exists independent of any Company (per V4 ADR-024, Personal Workspace is first-class).

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `name` | string | Yes | |
| `email` | string | Yes | Unique |
| `passwordHash` | string | Yes | Never `password` plaintext — per universal corpus agreement |
| `emailVerified` | boolean | Yes | default `false` |
| `avatar` | string | No | |
| `status` | enum(`active`,`suspended`) | Yes | default `active` |
| `createdAt` / `updatedAt` | Date | Yes | timestamps |

**Explicitly not present:** `role`, `companyId` — per V4 ADR-001, correcting `module_37`'s flawed draft shape (role lives on `CompanyMembership`, not `User`).

**Indexes:** unique `email`.
**Delete strategy:** soft (`status: suspended`) — a User is referenced by `createdBy`/`ownerUserId` across many collections; hard delete would orphan history. No module specifies hard User deletion.

---

### `companies`

**Purpose:** Company tenant root. **Scope:** System-level document, but each Company instance is a tenant boundary for everything beneath it.

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `name` | string | Yes | |
| `description` | string | No | |
| `logo` | string | No | |
| `createdBy` | ObjectId → User | Yes | |
| `status` | enum(`active`,`archived`) | Yes | default `active` |
| `createdAt` / `updatedAt` | Date | Yes | |

**No `ownerId`/`ownerUserId` field** — per V4 ADR-001, Company Admin is a `CompanyMembership` role, not a document-level owner pointer. `createdBy` records who created it for audit purposes only, and carries no special ongoing authority beyond what their `CompanyMembership` role grants.

**Indexes:** `createdBy`, `status`.
**Delete strategy:** soft (`status: archived`) — matches the Project archive-not-delete principle applied consistently across the corpus.

---

### `companymemberships`

**Purpose:** Source of Company-level role and access, per V4 ADR-001 (`User → CompanyMembership → Company`).

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `userId` | ObjectId → User | Yes | |
| `companyId` | ObjectId → Company | Yes | |
| `role` | enum(`company_admin`,`ba_member`) | Yes | Per V4 ADR-001/ADR-003 role vocabulary |
| `status` | enum(`invited`,`active`,`removed`) | Yes | default `invited`; most-detailed precedent (`Module_7`/`Module_29`) |
| `joinedAt` | Date | No | set when status becomes `active` |
| `createdAt` / `updatedAt` | Date | Yes | |

**Indexes:** unique compound `(companyId, userId)` — explicitly preserved per instruction; `userId` (list a user's companies); `(companyId, status)` (list active members).
**Delete strategy:** soft (`status: removed`) — never hard-deleted, since historical audit trail (who was in a company, with what role, when) is a reasonable retained record and no module specifies otherwise.

---

### `businesses`

**Purpose:** Company-scoped organizational boundary under which Company Projects live. **Scope:** Company (always has exactly one `companyId`).

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `companyId` | ObjectId → Company | Yes | |
| `name` | string | Yes | |
| `description` | string | No | |
| `status` | enum(`active`,`archived`) | Yes | default `active` — inferred by analogy with Company/Project archive pattern; no module defines Business archive semantics explicitly, flagged here rather than silently assumed |
| `createdBy` | ObjectId → User | Yes | |
| `createdAt` / `updatedAt` | Date | Yes | |

**No `isDefault` flag.** The Default Business (V4 ADR-002) is created as a side effect of Company creation and is otherwise a completely normal Business record — per V4's explicit instruction that it "must not be treated as a fake or special schema," no marker field is added; nothing downstream needs to distinguish it from any other Business.

**Indexes:** `companyId` (list a company's businesses).
**Delete strategy:** soft (`status: archived`) — a Business owns Projects; hard delete would orphan them.

---

### `businessmemberships`

**Purpose:** Business-level role and access, separate from `CompanyMembership`, per V4 ADR-003.

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `userId` | ObjectId → User | Yes | |
| `businessId` | ObjectId → Business | Yes | |
| `role` | enum(`business_admin`,`ba_member`) | Yes | |
| `status` | enum(`active`,`revoked`) | Yes | default `active` |
| `grantedBy` | ObjectId → User | Yes | must be a `company_admin` on the same Company — enforced at service level, not by MongoDB (see Data Integrity) |
| `grantedAt` | Date | Yes | |
| `revokedBy` | ObjectId → User | No | |
| `revokedAt` | Date | No | |
| `createdAt` / `updatedAt` | Date | Yes | |

**Judgment call flagged:** V4 lists these exact fields but does not restate the `(companyId, userId)`-style uniqueness constraint for this collection. A unique compound index on `(businessId, userId)` is added here by direct analogy with `CompanyMembership`'s explicitly-required uniqueness — the same rationale (one membership record per user per scope) applies identically one level down. This is an inference, not a literal V4 requirement, and is called out rather than silently assumed.

**Indexes:** unique compound `(businessId, userId)`; `userId`; `(businessId, status)`.
**Delete strategy:** soft (`status: revoked`) — preserves the audit trail the `grantedBy`/`revokedBy` fields exist to support.

---

### `projects`

**Purpose:** The two ownership modes established in V4 ADR-002.

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `ownerType` | enum(`individual`,`company`) | Yes | |
| `ownerUserId` | ObjectId → User | Required iff `ownerType=individual`; else `null` | |
| `companyId` | ObjectId → Company | Required iff `ownerType=company`; else `null` | |
| `businessId` | ObjectId → Business | Required iff `ownerType=company`; else `null` | Must reference a Business where `Business.companyId === this.companyId` — service-level check, see Data Integrity |
| `name` | string | Yes | |
| `status` | enum(`draft`,`active`,`archived`) | Yes | 3-state, per `module_35` + both foundational scope documents — the canonical enum identified in `PROJECT_ANALYSIS.md` |
| `createdBy` | ObjectId → User | Yes | |
| `createdAt` / `updatedAt` | Date | Yes | |

**Project Brief fields** (`businessProblem`, `objective`, `targetUsers`, `businessContext`, `highLevelScope`, `outOfScope`, `domain`, `additionalNotes`) are carried unchanged from `business_analysis_platform_agreed_scope.md §8.1` — no V4 ADR touches their shape, so they are not re-litigated here; they're listed for completeness of the collection but are a content concern, not a Module 38 architecture decision.

**Indexes:** `ownerUserId` (Personal Projects lookup); `(companyId, businessId)` (Company Projects, tenant-scoped list); `status`.
**Delete strategy:** soft (`status: archived`) — explicit, repeated corpus rule: "Archive is not Delete."

---

### `requirements`

**Purpose:** Logical Requirement container, per V4 ADR-006/ADR-007.

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `projectId` | ObjectId → Project | Yes | |
| `companyId` | ObjectId → Company | Nullable | Denormalized from parent Project — see judgment call below |
| `businessId` | ObjectId → Business | Nullable | Denormalized from parent Project |
| `title` | string | Yes | |
| `status` | enum(`draft`,`in_progress`,`completed`,`archived`) | Yes | Per V4 ADR-008 |
| `currentVersionId` | ObjectId → RequirementVersion | Yes (after first generation) | |
| `createdBy` | ObjectId → User | Yes | |
| `createdAt` / `updatedAt` | Date | Yes | |

**Judgment call:** V4 ADR-005 explicitly left "whether `companyId`/`businessId` are denormalized onto Requirement" as a Module 38 implementation choice. Decision made here: **denormalize**, mirroring the parent Project's values exactly (both `null` for a Requirement under a Personal Project; both required/matching for one under a Company Project). Reasoning: without denormalization, every tenant-scoped Requirement query (e.g., "list all Requirements in Business X") requires a join/lookup through Project; denormalizing avoids that at the cost of keeping two fields in sync on Project reassignment — which never happens, since `Project.ownerType` is stated immutable in V4. This makes the sync-risk theoretical, not practical.

**Indexes:** `projectId`; `(companyId, businessId)`; `status`.
**Delete strategy:** soft (`status: archived`) — matches Project.

---

### `requirementversions`

**Purpose:** Immutable historical snapshot, per V4 ADR-006/ADR-009/ADR-010.

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `requirementId` | ObjectId → Requirement | Yes | |
| `versionNumber` | integer | Yes | Sequential per Requirement, starting at 1 |
| `selectionsSnapshot` | embedded document/array | Yes | Which Library Items were selected, with their content/version at selection time — the Library Snapshot (ADR-010) lives here |
| `customContent` | embedded document | No | BA's project-specific overrides/additions |
| `renderedOutput` | embedded document | Yes | Generated User Story + Acceptance Criteria (ADR-007: exactly one set per version) |
| `templateSnapshot` | embedded document | Yes | The Template LibraryItem's content/version used for this render |
| `generationSnapshot` | embedded document | Yes | The GenerationRule LibraryItem's content/version applied |
| `createdBy` | ObjectId → User | Yes | |
| `createdAt` | Date | Yes | No `updatedAt` — see Immutability |

All five snapshot fields are **embedded documents, never references** — a direct, explicit instruction from the final decision text ("do not convert these into references that would destroy historical reproducibility"), and consistent with `module_27`'s precedent (the closest prior match to this exact field set, confirmed in earlier validation passes).

**Indexes:** unique compound `(requirementId, versionNumber)`; `(requirementId, createdAt)` for "latest version" queries.
**Delete strategy:** none — RequirementVersions are never deleted, only superseded by a newer `currentVersionId` pointer on the parent Requirement. Restoring an old version (ADR-009) creates a new RequirementVersion document; it never touches an existing one.

---

### `libraries`

**Purpose:** Top-level scope container for the recursive tree, per V4 ADR-012. One System Library, one per Company, one per User-with-a-Personal-Library.

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `scope` | enum(`system`,`company`,`personal`) | Yes | |
| `companyId` | ObjectId → Company | Required iff `scope=company`; else `null` | |
| `ownerUserId` | ObjectId → User | Required iff `scope=personal`; else `null` | |
| `name` | string | Yes | |
| `description` | string | No | |
| `createdAt` / `updatedAt` | Date | Yes | |

**Indexes:** unique `(scope, companyId)` where `scope=company`; unique `(scope, ownerUserId)` where `scope=personal`; the System Library is a well-known singleton document, enforced at the service/seed level (MongoDB has no native "exactly one document" constraint).

---

### `libraryitems`

**Purpose:** The recursive tree node, per V4 ADR-011/ADR-013.

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `libraryId` | ObjectId → Library | Yes | |
| `parentId` | ObjectId → LibraryItem | No (`null` for root nodes) | Self-reference; arbitrary depth |
| `type` | enum(`Feature`,`Flow`,`Template`,`GenerationRule`) | Yes | Per V4 ADR-013 — exactly these four |
| `appliesToItemId` | ObjectId → LibraryItem | Only meaningful when `type=GenerationRule` | Which Feature/Flow this rule evaluates — see judgment call below |
| `name` | string | Yes | |
| `description` | string | No | |
| `displayOrder` | integer | Yes | default `0` |
| `status` | enum(`draft`,`published`,`archived`) | Yes | Per `module_21`'s precedent — the most detailed and not contradicted by V4 |
| `version` | integer | Yes | Increments on publish, per Library versioning pattern |
| `content` | embedded document | No | Business Rules, Scenarios, Expected Results, Acceptance Criteria, User Story fragments — per `Module_4`'s node-content model, explicitly content fields, not types (ADR-013) |
| `components` / `variables` | embedded document | Only meaningful when `type=Template` | Output structure definition, per ADR-014 |
| `condition` / `action` / `priority` | embedded document | Only meaningful when `type=GenerationRule` | Transformation logic, per ADR-014 |
| `createdBy` / `updatedBy` | ObjectId → User | Yes | |
| `createdAt` / `updatedAt` | Date | Yes | |

**Explicitly not present:** `featureId`, `flowId`, `subFlowId`, `scenarioId` — the fixed-hierarchy fields the corpus repeatedly and explicitly rejects.

**Judgment call — the one Module 38 was explicitly asked to resolve:** V4 ADR-013 states Template and GenerationRule are `LibraryItem.type` values sharing "the recursive tree... as the common navigation structure," while ADR-014 separately frames them as distinct concepts and defers "whether rules are persisted as embedded configuration or separate referenced documents" to Module 38. Two readings were possible: (a) `templates`/`generationrules` as standalone collections referencing `LibraryItem`, matching `module_25`'s precedent, or (b) Template/GenerationRule as `LibraryItem` documents like any other, distinguished by `type`. **Decision: (b), single collection.** This keeps ADR-013's literal statement — that all four types share one tree/collection — true without qualification, avoids a redundant parallel collection, and reuses `LibraryItem`'s existing `version`/`status`/publishing machinery for Template and GenerationRule instead of duplicating it. `module_25`'s useful precedent (a GenerationRule attaching to a specific Feature/Flow) is preserved via the `appliesToItemId` field rather than via a second collection. This is the specific decision ADR-014 asked Module 38 to make — it is flagged here, not asserted as something V4 already settled, so it can be revisited if the reasoning doesn't hold.

**Indexes:** `(libraryId, parentId)` — the primary child-lookup index, per `Module_15 §15.33`'s precedent; `(libraryId, type)` — filter by Feature/Flow/Template/GenerationRule; `(libraryId, status)` — filter published vs. draft.

---

### `subscriptions`

**Purpose:** Individual and Company subscription tracking, per V4 ADR-025.

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `ownerType` | enum(`individual`,`company`) | Yes | |
| `ownerId` | ObjectId → User or Company | Yes | |
| `plan` | string | Yes | Plan identifier — exact plan catalog not finalized (deferred product decision) |
| `status` | enum(`active`,`cancelled`,`expired`) | Yes | |
| `limits` | embedded document, open-ended | No | Placeholder shape only — exact limit numbers/dimensions are explicitly not finalized per `business_analysis_platform_agreed_scope.md §7.1` and V4's own non-blocking follow-ups list; this field exists so the collection can hold whatever limits are decided later without a schema migration, not to assert final limit values |
| `createdAt` / `updatedAt` | Date | Yes | |

Both Individual and Company subscriptions use this one collection (`ownerType` discriminates) rather than two — no module ever proposed separate collections for them, and their fields are otherwise identical.

**Indexes:** `(ownerType, ownerId)`.

---

### `refreshtokens`

**Purpose:** Revocable refresh tokens, per V4 ADR-020/ADR-026.

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | — | |
| `userId` | ObjectId → User | Yes | |
| `tokenHash` | string | Yes | Hash only, never the raw token — consistent with the corpus's password-hashing discipline |
| `expiresAt` | Date | Yes | |
| `revokedAt` | Date | No | |
| `createdAt` | Date | Yes | |

Rotation strategy is explicitly deferred by V4 ADR-026 — this shape supports rotation being added later (a new token row per issuance, old one revoked) without a schema change, but does not implement rotation logic itself.

**Indexes:** `userId`; unique `tokenHash`; TTL index on `expiresAt` (auto-purge expired tokens — a standard, low-risk MongoDB pattern, not an architecture decision).

---

## Collections Deliberately Not Created

- **`templates` / `generationrules`** — folded into `libraryitems` by `type`, see judgment call above.
- **`exports`** — V4 ADR-027 explicitly defers this to "the relevant implementation/API module based on actual MVP requirements." Creating it now would be inventing a decision V4 deliberately left open.
- **`dashboards`** — no module or ADR ever proposes a persisted dashboard collection. System/Company/Personal Dashboards (ADR-017) are read-models computed from existing collections (`Project`, `Requirement`, `CompanyMembership`, `BusinessMembership`, `Subscription`), not their own stored documents.
- **A separate `projectmemberships` collection** — no module or ADR specifies per-Project membership; Company Project access is derived from `CompanyMembership`/`BusinessMembership` plus the resource's `companyId`/`businessId`; Personal Project access is derived from `ownerUserId`. `Module_15`'s `project_members` collection was already dropped by `Module_20` and never reinstated by any later module.

## Company Library / Company Dashboard / Company Subscription — scope confirmation

Answering the specific question the final decision asked to verify, not assumed:

- **Company Library is Company-scoped, not Business-scoped.** `libraries` collection: `scope=company` keys on `companyId` alone. This matches V3/V4's Final Domain Model diagram, which places Company Library as a direct sibling of Businesses under Company, not nested inside one — i.e., all Businesses within a Company share the same Company Library.
- **Company Subscription is Company-scoped, not Business-scoped.** V4 ADR-025 states "Subscription is Company-level"; no module or ADR proposes a per-Business subscription or limit.
- **Company Dashboard is Company-scoped as a shell**, per V4 ADR-017 ("Business does NOT require a separate dashboard shell... Business-scoped information is presented inside the Company Dashboard / Business context"). It is not its own collection (see above) — it queries Company-scoped and, when a Business context is active, Business-filtered data from the collections that already exist.

---

## Data Integrity (application-level, not enforceable by MongoDB)

| Rule | Enforced by |
|---|---|
| `Business.companyId === Project.companyId` for every Company Project | Service-level validation on Project create/update; MongoDB has no cross-collection foreign key |
| `BusinessMembership.businessId` must belong to a Business whose Company the user already has an active `CompanyMembership` in | Service-level validation on membership grant |
| `CompanyMembership` must exist (and be `active`) before a `BusinessMembership` can be granted for that Company | Service-level validation — mirrors V4 ADR-003's authority rule that BusinessMembership administration is a Company-level responsibility |
| `BusinessMembership.grantedBy` must reference a user with an active `company_admin` `CompanyMembership` on the same Company | Authorization guard, not schema — enforces V4 ADR-003's "Business Admin cannot grant/revoke" rule at the point of the write, not just at read time |
| Personal Project (`ownerType=individual`) must have `companyId=null` and `businessId=null`; Company Project must have both required and cross-checked | Schema-level conditional validation (Mongoose custom validator) plus service-level double-check before persistence |
| `RequirementVersion` documents are never updated after creation | No update path exposed at the service layer — see Immutability |
| `LibraryItem.type=GenerationRule` with `appliesToItemId` set must point to a `LibraryItem` in the same `libraryId` | Service-level validation |

MongoDB does not enforce foreign keys; every rule above needs an explicit service-level or Mongoose-schema-level (conditional required/validator) check, not a database constraint.

## Transaction Boundaries

| Operation | Why it needs a transaction |
|---|---|
| Company creation + Default Business creation | Two document writes (`companies`, `businesses`) that must both succeed or both fail — a Company must never exist without its Default Business, per V4 ADR-002's onboarding guarantee |
| Requirement generation (create `RequirementVersion` + update `Requirement.currentVersionId`) | The new version must exist before the pointer is updated to reference it; a partial write must not leave `currentVersionId` pointing at a non-existent document |
| Version Restore (create new `RequirementVersion` from an old one's content + update `Requirement.currentVersionId`) | Same reasoning as generation — this is a generation event that happens to source its input from a prior version rather than fresh selections |
| BusinessMembership grant (validate CompanyMembership exists + insert BusinessMembership) | Not strictly a multi-document write, but the validation-then-write must be atomic against concurrent revocation of the underlying CompanyMembership — a session-level check is sufficient here, a full transaction is not required since only one document is written |

Not used blindly elsewhere — e.g., ordinary Project or LibraryItem edits are single-document writes and don't need a transaction.

## Immutability

`RequirementVersion` is the one collection requiring true immutability. Enforcement approach: no update endpoint/service method is ever exposed for this collection — the only operations are `create` (new version) and `read`. Mongoose-level `immutable: true` on individual fields is a secondary guard (protects against an accidental internal `findOneAndUpdate` call reaching this collection) but is not the primary enforcement — the primary enforcement is architectural: nothing in the service layer ever calls update on `requirementversions`.

## Soft Delete Summary

| Entity | Strategy | Reason |
|---|---|---|
| User | Soft (`status: suspended`) | Referenced too broadly to hard-delete |
| Company | Soft (`status: archived`) | Owns Businesses/Projects |
| CompanyMembership | Soft (`status: removed`) | Audit trail |
| Business | Soft (`status: archived`) | Owns Projects |
| BusinessMembership | Soft (`status: revoked`) | Audit trail (`grantedBy`/`revokedBy` exist specifically to support this) |
| Project | Soft (`status: archived`) | Explicit, repeated corpus rule: "Archive is not Delete" |
| Requirement | Soft (`status: archived`) | Same rule, inherited from Project |
| RequirementVersion | Never deleted | Immutable historical record |
| LibraryItem | Soft (`status: archived`) | Preserves referential integrity for existing RequirementVersion snapshots that selected it |
| RefreshToken | Hard delete via TTL index, or soft via `revokedAt` before expiry | Tokens carry no history value once expired; revocation needs to be immediate (soft) while natural expiry can be a hard cleanup |

No entity gets a blanket `deletedAt` field by default — each row above is a specific, reasoned choice.

## Audit Fields Summary

| Field | Where | Why |
|---|---|---|
| `createdBy` | Company, Business, Project, Requirement, LibraryItem, RequirementVersion | Who created the record — needed for ownership display and dispute resolution, present on every module that discusses these entities |
| `updatedBy` | LibraryItem | Library content is collaboratively edited by multiple authorized Company members; knowing who made the last change matters for a shared, edited resource in a way it doesn't for e.g. a Project's top-level fields |
| `grantedBy` / `revokedBy` | BusinessMembership | Explicitly required by the final decision, to prove Company Admin (not Business Admin) performed the action |

Not added elsewhere merely for decoration — e.g., `RequirementVersion.createdBy` exists (who generated this version) but there's no `updatedBy` since the document is never updated.

## Index Design Justification

Every index above is tied to a specific query pattern already established in the module corpus or the V4 architecture:

- `(companyId, userId)` / `(businessId, userId)` unique — enforce "one membership per user per scope," explicitly required for CompanyMembership, extended by direct analogy to BusinessMembership.
- `(libraryId, parentId)` — the child-lookup query every tree navigation view runs, per `Module_15 §15.33`.
- `(companyId, businessId)` on Project/Requirement — the tenant-isolation query every Company-scoped list view runs.
- `ownerUserId` on Project — the Personal Workspace "my projects" query.
- `(requirementId, versionNumber)` unique — enforces sequential, non-duplicate version numbers and serves the version-history list view.
- TTL on `RefreshToken.expiresAt` — standard expiry cleanup, not tied to a specific business query but a well-established MongoDB pattern for token collections.

No index is added without a corresponding query already implied by the approved architecture or the corpus.

---

## Why No Code Was Written

Before writing any Mongoose/NestJS code, the Implementation Safety checklist this task specified was run:

```
$ ls -la  →  only Markdown files, .agents/, .claude/ (skill config directories)
$ find . -iname package.json -o -iname nest-cli.json -o -iname tsconfig.json -o -type d -iname src
  →  no results
$ git status  →  fatal: not a git repository
```

There is no existing NestJS project, no `package.json`, no `src/` directory, and this directory isn't even a git repository — only the specification and architecture documents produced so far. The task instructions repeatedly assume "the existing project structure" and "the existing repository conventions" (Mongoose decorator style, folder layout, etc.) — none of that exists to follow.

This isn't an architecture conflict (nothing here contradicts a V4 decision), so it doesn't trigger the Critical Stop Condition — but scaffolding a brand-new NestJS application from nothing (choosing a Nest version, package manager, monorepo-vs-single-app layout, base config) is a substantially different and more consequential action than "implement schemas in the existing structure," and isn't something this document's scope covers or should decide unilaterally. The database architecture above is implementation-ready — every collection, field, index, and integrity rule is specified precisely enough to write directly into Mongoose schemas as soon as there's a project to put them in.

---

MODULE 38 STATUS:

BLOCKED

ARCHITECTURE COMPLIANCE:

PASS

CRITICAL ISSUES:

NONE (architecturally) — one non-architectural blocker: no NestJS/Mongoose project exists in this repository to implement schemas into.

NON-CRITICAL ISSUES:

- Business archive/status semantics inferred by analogy with Company/Project, not explicitly specified by any module (flagged in the `businesses` collection definition).
- `BusinessMembership` uniqueness constraint `(businessId, userId)` added by analogy with `CompanyMembership`, not explicitly restated by V4 (flagged in the `businessmemberships` collection definition).
- Template/GenerationRule storage mechanism (single `libraryitems` collection with `type` discriminator, vs. separate collections) was Module 38's explicit judgment call per ADR-014 — documented with reasoning, may be revisited.
- `Requirement.companyId`/`businessId` denormalization was Module 38's explicit judgment call per ADR-005 — documented with reasoning.

DEFERRED DECISIONS:

Permission matrix (ADR-004), Individual/Company subscription plan-limit numbers (ADR-025), Business-count subscription limit dimension, API URL namespace (ADR-029), export/render execution history persistence (ADR-027), refresh-token rotation strategy (ADR-026) — none of these affect the collection shapes defined above; all are carried forward unresolved, per instruction not to invent final answers to explicitly deferred product decisions.

NEXT RECOMMENDED MODULE:

Resolve the project-scaffolding gap (either scaffold a new NestJS + Mongoose project now, or point to where the intended codebase lives) before attempting Mongoose schema implementation. See `docs/modules/Module_38_VALIDATION.md` for the full validation pass against this design.
