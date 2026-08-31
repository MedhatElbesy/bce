# Module 38 Validation

Validation of the database architecture in `Module_38_MongoDB_Database_Architecture_and_Mongoose_Schemas.md` ("the Module 38 design") against `FINAL_ARCHITECTURE_DECISIONS_V4.md`. No Mongoose/NestJS code exists to validate — see that document's "Why No Code Was Written" section; this pass validates the design itself, which is what currently exists to check.

## Validation Checklist

**1. Every authoritative V4 domain entity has a database representation.**
Yes. `users`, `companies`, `companymemberships`, `businesses`, `businessmemberships`, `projects`, `requirements`, `requirementversions`, `libraries`, `libraryitems`, `subscriptions`, `refreshtokens` — twelve collections covering every entity V4 names. Template and GenerationRule are represented as `libraryitems` documents discriminated by `type`, a documented Module 38 judgment call rather than separate collections — see item 16.

**2. Personal Project ownership correctly represented.**
Yes. `ownerType=individual`, `ownerUserId` required, `companyId`/`businessId` both `null`, authorization via `ownerUserId === authenticatedUser.id`.

**3. Company Project ownership correctly represented.**
Yes. `ownerType=company`, `companyId` and `businessId` both required, cross-checked against `Business.companyId` at the service level (schema alone cannot enforce a cross-collection match — documented in Data Integrity).

**4. Business correctly subordinate to Company.**
Yes. `businesses.companyId` is required with no alternate path — a Business cannot exist without a Company, matching V4 ADR-002's "Business is not a tenant independent from Company."

**5. Company Project requires Business.**
Yes. `businessId` is required whenever `ownerType=company`, with no nullable path for that case.

**6. Personal Project has no Company/Business scope.**
Yes. Confirmed in item 2.

**7. Requirement inherits the correct scope.**
Yes, by denormalization — `requirements.companyId`/`businessId` mirror the parent Project's values exactly, `null` for Personal, required for Company. This was one of the two judgment calls the design flags explicitly (V4 ADR-005 left the denormalization choice to Module 38).

**8. RequirementVersion inherits the correct scope.**
Yes, but by a different mechanism than Requirement: `requirementversions` carries no `companyId`/`businessId` fields at all — tenant scope is resolved transitively via `requirementId → Requirement.companyId/businessId`. This is intentional, not an oversight: RequirementVersion is only ever queried by `requirementId` (version history, current-version lookup), never directly by tenant scope, so denormalizing tenant fields onto it would add write-sync surface with no corresponding read benefit. Stated explicitly here since the main design document's judgment-call note focused on Requirement and didn't spell out this distinction as sharply.

**9. RequirementVersion is append-only/immutable by design.**
Yes. No update service method is specified for this collection; the only operations are create and read. `RequirementVersion.createdAt` exists but no `updatedAt` — the field's absence is itself a signal that update was never intended, not merely unenforced.

**10. Library scopes are correct.**
Yes. `system` / `company` / `personal`, matching V4 ADR-012 exactly, with the isolation rule (Company Library never cross-company-accessible) expressed via the unique `(scope, companyId)` index.

**11. Library tree supports arbitrary depth.**
Yes. Self-referencing `parentId`, no fixed-level fields (`featureId`/`flowId`/etc. explicitly absent, called out in the design).

**12. LibraryItem types are exactly the four approved types.**
Yes. `Feature | Flow | Template | GenerationRule`, matching V4 ADR-013 verbatim.

**13. CompanyMembership carries Company role.**
Yes. `role` field on `companymemberships`, nothing on `users`.

**14. BusinessMembership is separate.**
Yes. Distinct collection, distinct role vocabulary (`business_admin`/`ba_member`), distinct authority model (grant/revoke restricted to Company Admin, enforced at the authorization-guard level per the Data Integrity table).

**15. BusinessMembership auditability exists.**
Yes. `grantedBy`, `grantedAt`, `revokedBy`, `revokedAt` all present, matching V4 ADR-003's field list exactly.

**16. Template and GenerationRule are correctly represented.**
Represented, with one documented judgment call: both live in `libraryitems` (discriminated by `type`) rather than as standalone collections. This is a defensible reading of V4 ADR-013/ADR-014 (ADR-013 states the tree is "the common navigation structure" for all four types; ADR-014 explicitly delegates the storage-mechanism decision to Module 38), but it is a reading, not the only possible one — flagged as non-critical in the main document precisely so it can be revisited if the reasoning doesn't hold once real access patterns are observed.

**17. Deterministic generation is supported.**
Yes. `RequirementVersion` stores complete `selectionsSnapshot`/`templateSnapshot`/`generationSnapshot`/`renderedOutput` — enough to reproduce or audit a past generation without depending on the current state of the Library, matching V4 ADR-016's deterministic-generation requirement and ADR-010's snapshot mandate.

**18. JWT does not become the source of authorization state.**
Yes, by omission — no collection in this design caches role/permission/company/business state in a way that could leak into or be conflated with a JWT payload. `refreshtokens` stores only `tokenHash`/`expiresAt`/`revokedAt`, nothing authorization-related, consistent with V4 ADR-021.

**19. Indexes support expected query patterns.**
Yes, each index in the design is tied to a named, corpus-grounded or architecture-grounded query pattern (tenant list views, tree child lookup, personal-project lookup, version-history lookup) — none added speculatively.

**20. No accidental cross-tenant access is enabled by schema design.**
The schema introduces no structural bypass — every Company/Business-scoped collection carries the fields needed to check tenant membership. However, the schema alone cannot *guarantee* isolation (MongoDB has no cross-collection foreign key to enforce `Business.companyId === Project.companyId`); that guarantee depends on the service-level checks listed in the Data Integrity table. This is expected, not a gap — it matches V4 ADR-023's own position that NestJS, not the schema or MongoDB, is the security boundary.

**21. Personal resources are not forced through Company tenancy.**
Confirmed — Personal Project and (by inheritance) its Requirements carry `null` `companyId`/`businessId` and are authorized purely by `ownerUserId`, with no Company/Business membership check in their path at all.

**22. No V4 decision has been silently changed.**
Confirmed. Two genuine judgment calls were made (Requirement/RequirementVersion tenant-field denormalization; Template/GenerationRule storage mechanism) — both were explicitly delegated to Module 38 by V4 itself (ADR-005, ADR-014) and both are flagged in the design document, not asserted as settled fact. Two minor analogical inferences (Business archive-status enum; BusinessMembership uniqueness constraint) were also flagged rather than silently assumed. Nothing else in the design deviates from V4's text.

## Summary

The design is architecturally sound and fully traceable to V4. Nothing here blocks proceeding — the only reason implementation hasn't happened is the absence of a project to implement into, which is a prerequisite/tooling gap, not an architecture defect.

---

MODULE 38 STATUS:

BLOCKED

ARCHITECTURE COMPLIANCE:

PASS

CRITICAL ISSUES:

NONE

NON-CRITICAL ISSUES:

- Template/GenerationRule storage mechanism (single `libraryitems` collection vs. separate collections) is a judgment call, not an explicit V4 mandate — revisit if real access patterns argue otherwise.
- `Requirement.companyId`/`businessId` denormalization is a judgment call under the same V4-delegated decision (ADR-005).
- `Business` archive/status enum and `BusinessMembership` `(businessId, userId)` uniqueness were inferred by analogy, not explicitly stated by any module or ADR.

DEFERRED DECISIONS:

Permission matrix (ADR-004), Individual/Company subscription plan-limit numbers (ADR-025), Business-count subscription limit dimension, API URL namespace (ADR-029), export/render execution history persistence (ADR-027), refresh-token rotation strategy (ADR-026) — none affect the collection shapes above; correctly left unresolved.

NEXT RECOMMENDED MODULE:

Resolve the project-scaffolding gap — no NestJS/Mongoose project exists in this repository (no `package.json`, no `src/`, not a git repository). Decide whether to scaffold a new project now or point to an existing intended codebase, before Module 38's schemas can be turned into actual Mongoose code.
