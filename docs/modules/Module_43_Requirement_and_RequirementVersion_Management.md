# Module 43 — Requirement & RequirementVersion Management

## Status

**IMPLEMENTATION: COMPLETE** (Requirement + RequirementVersion lifecycle only — Requirement Builder, Library selection engine, Rendering Engine, AI, export all explicitly untouched).
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–42. All statements below are static, not observed.

## Objective

Implement Requirement create/list/get/update/archive and RequirementVersion create/list/get inside a Project, reusing Module 42's Project authorization unchanged, preserving the append-only/immutable RequirementVersion design and the snapshot principle, with no Requirement Builder, Library selection, or rendering logic.

## Scope

In scope: `Requirement` CRUD-minus-delete (archive only) scoped to a Project; `RequirementVersion` creation (as a persistence operation) and read access; deterministic, race-safe version numbering.

Explicitly out of scope, unchanged from the task's own list: React frontend, Requirement Builder UI, Library browsing/selection engine, deterministic rendering engine, User Story/Acceptance Criteria *generation* engine, AI, export/PDF/DOCX, notifications, email invitations, subscription enforcement, new RBAC/permission matrix, new collections. None of these were touched.

## Use Cases Implemented

1. Create a Requirement inside a Project.
2. List Requirements for a Project.
3. Get a single Requirement.
4. Update a Requirement (`title` only — see "Requirement Lifecycle").
5. Archive a Requirement (`status → archived`, matching the schema's existing enum).
6. Get RequirementVersion history for a Requirement.
7. Get a specific RequirementVersion by `versionNumber`.
8. Create a new RequirementVersion.

## API Endpoints

```
POST   /projects/:projectId/requirements
GET    /projects/:projectId/requirements
GET    /projects/:projectId/requirements/:requirementId
PATCH  /projects/:projectId/requirements/:requirementId
POST   /projects/:projectId/requirements/:requirementId/archive
POST   /projects/:projectId/requirements/:requirementId/versions
GET    /projects/:projectId/requirements/:requirementId/versions
GET    /projects/:projectId/requirements/:requirementId/versions/:versionNumber
```

Exactly the base the task specified, plus the explicit `POST .../versions` this task's own use case #8 requires (creating a version is a distinct action from updating a Requirement's metadata — see "Requirement Lifecycle" below for why these were kept separate). Namespace unchanged: nested under the existing `/projects/*` convention (Module 42), no ADR-029 reopening, no `/auth`-style prefix change.

## Authorization Model

**No new authorization system.** `RequirementsController` carries `@UseGuards(JwtAuthGuard, ProjectAccessGuard)` at the class level — the exact same `ProjectAccessGuard` Module 42 built for `ProjectsController`, imported and reused unmodified. It works unchanged here because it only ever reads `request.params.projectId`, and that param exists identically on every route in this controller (`/projects/:projectId/requirements/...`). The only code change to Module 42 was making `ProjectAccessGuard` exportable from `ProjectsModule` (it previously wasn't — a one-line addition to that module's `exports` array, nothing else in Module 42 touched).

This reuse gives Requirements the exact same rule Module 42 established:

- **Personal Project**: `Project.ownerUserId === sub`, no Company/Business check.
- **Company Project**: `company_admin` on `Project.companyId`, OR active `BusinessMembership` on `Project.businessId`.

`RequirementsService` adds the one thing the guard cannot: confirming `:requirementId` actually belongs to `:projectId` (see "Security / IDOR Protection").

## Tenant Behavior

`Requirement.companyId`/`businessId` are set once, at creation, by reading them straight off the parent `Project` document (re-fetched independently in `RequirementsService.create()`, not trusted from the guard's attached request data or from any client input — `CreateRequirementDto` has no `companyId`/`businessId`/`projectId` field at all, so there is nothing for a client to override even in principle). Personal Project → both `null`; Company Project → both copied from the Project. `Business.companyId === Project.companyId` was already guaranteed by construction in Module 42; this module inherits that guarantee by copying from the Project, not by re-deriving it a second, independently-fallible way.

## Requirement Lifecycle

`Requirement` fields (Module 38, unchanged): `projectId`, `companyId`, `businessId`, `title`, `status` (`draft/in_progress/completed/archived`), `currentVersionId?`, `createdBy`.

- **Create**: `title` only from the client; everything else derived (see above). No `RequirementVersion` is created at creation time — the schema's own comment on `currentVersionId` (*"absent until the first RequirementVersion is generated"*) already states a Requirement can exist with zero versions, matching how this module works.
- **Update** (`PATCH`): `title` only. Deliberately does **not** accept `status` — matching the established pattern from every prior module (Company/Business/Project) of not exposing a raw status field via generic update, reserving lifecycle transitions for a dedicated action endpoint.
- **Archive**: dedicated `POST .../archive` endpoint, `status → archived`. No further transitions (e.g. draft→in_progress) are implemented — nothing in the corpus specifies one, and inventing one would be adding an unstated lifecycle rule.
- **Update vs. new Version — kept as two separate operations.** `Requirement` itself has no content/snapshot fields (title/status/pointer only); all substantive content lives on `RequirementVersion`. So "customize a Requirement" (metadata) and "create a new RequirementVersion" (content) are genuinely different operations on different documents, not one action with two names — implemented as such.

## RequirementVersion Lifecycle

Schema unchanged (Module 38): `requirementId`, `versionNumber`, `selectionsSnapshot`, `customContent?`, `renderedOutput`, `templateSnapshot`, `generationSnapshot`, `createdBy`, `createdAt` only (`updatedAt: false` in the schema's own `timestamps` option — untouched). No `companyId`/`businessId` — tenant scope still resolves transitively `RequirementVersion → Requirement → Project`, exactly as designed; nothing here adds a shortcut around that.

**No update endpoint exists for RequirementVersion, anywhere** — `RequirementVersionsService` has no `update`/`patch` method at all, not merely an unexposed one. Every version is a new document.

**A genuine scope boundary, reported rather than silently invented around:** `renderedOutput`, `templateSnapshot`, and `generationSnapshot` are all `required: true` on the schema, but *computing* them is explicitly the Requirement Builder / Rendering Engine's job — out of this module's scope by the task's own instruction. Module 43 is the **persistence and versioning layer**, not the generation layer: `POST .../versions` accepts these three objects as already-computed input from the caller (validated for shape via nested DTOs — `RenderedOutputDto`, `TemplateSnapshotDto`, `GenerationSnapshotDto`), the same way it will eventually be called by that future engine. This is not a workaround or a stub; it is the correct division of responsibility given the schema was designed (in Module 38) with exactly this separation in mind. Stated explicitly here rather than either (a) fabricating placeholder generation logic that doesn't belong in this module, or (b) silently making these fields optional against the schema's own `required: true`.

`sourceLibraryItemId` — the task's own text asked for an "optional source LibraryItem reference" on Requirement. **The actual `Requirement` schema has no such field**, and none was added (`Requirement` was not touched). This is not a contradiction requiring a schema change: `RequirementVersion.selectionsSnapshot[].libraryItemId` already carries exactly this information, at the version level rather than the Requirement level — which is the more correct location anyway, since which LibraryItems a Requirement draws from can legitimately differ across versions (re-selection, restore-to-new-version per ADR-009). Confirmed by inspecting the actual schema file before writing any code, per this task's own instruction not to redesign it without a concrete contradiction — none was found.

## Snapshot Behavior

`selectionsSnapshot`, `customContent`, `renderedOutput`, `templateSnapshot`, and `generationSnapshot` are stored and returned exactly as provided at version-creation time — `RequirementVersionsService.create()` never reads a `LibraryItem` document, never has a `LibraryItem` model injected, and has no code path that could re-fetch "live" content and substitute it for the stored snapshot. There is structurally no way for this module to violate the snapshot principle, because it never touches the Library collection at all.

## Versioning Rules

Deterministic, race-safe numbering without a Mongo transaction:

1. First version for a Requirement = `1`.
2. Next version = `(current max versionNumber for that requirementId) + 1`.
3. **No transaction/session is used or needed.** This is a single insert into one collection (`requirementversions`), unlike Company creation (Module 40), which genuinely spans three different collections. The schema's existing unique compound index `(requirementId, versionNumber)` is the actual atomicity guarantee: if two requests race for the same number, exactly one insert succeeds and the other fails with a MongoDB duplicate-key error (`code: 11000`). `RequirementVersionsService.create()` catches specifically that error code, re-reads the new max, and retries — bounded to 5 attempts before surfacing a `409 Conflict`. Documented explicitly here per the task's instruction not to pretend transactions are available without considering deployment requirements: this design works correctly on a standalone MongoDB (no replica set needed), unlike a `session.withTransaction()` call would.
4. Versions are never overwritten or updated — only ever inserted.

## Validation Rules

- `CreateRequirementDto` — `title` only, required, ≤300 chars.
- `UpdateRequirementDto` — `title` only, optional, non-empty when present, ≤300 chars.
- `CreateRequirementVersionDto` — `selectionsSnapshot?` (array of `SelectedItemSnapshotDto`), `customContent?` (object), `renderedOutput`/`templateSnapshot`/`generationSnapshot` (required, nested-validated via `class-validator`'s `@ValidateNested` + `class-transformer`'s `@Type`). None of `companyId`, `businessId`, `ownerType`, `ownerUserId`, `projectId`, `requirementId`, RequirementVersion id, `versionNumber`, `createdAt`, `updatedAt` appear in any DTO — there is nothing for a client to send that would be accepted for any of them; the global `ValidationPipe`'s `forbidNonWhitelisted` rejects an attempt to include them regardless.

## Security / IDOR Protection

Every Requirement- and Version-scoped method routes through a single private helper, `RequirementsService.findRequirementInProject(projectId, requirementId)`: it loads the `Requirement` by id, then requires `requirement.projectId.toString() === projectId` — if either the Requirement doesn't exist, or it exists but belongs to a different Project than the one in the route, the **same** `404 "Requirement not found."` is thrown. A caller who has legitimate access to Project B cannot probe or reach a Requirement that actually belongs to Project A by guessing/reusing its id under Project B's URL — this is the literal IDOR case the task named, and it is closed structurally (every read/write path funnels through this one check) rather than per-endpoint.

`RequirementVersion` inherits the same protection transitively: `listVersions`/`findVersion`/`createVersion` all call `findRequirementInProject` first and only reach `RequirementVersionsService` if it passes — a version can never be fetched by walking in through the wrong Requirement/Project pairing.

## Tests

Unit tests, mocked Mongoose models/services, no live MongoDB — same pattern as every prior module:

- `requirement-versions/requirement-versions.service.spec.ts` — version 1 on first create, max+1 on subsequent, `selectionsSnapshot` defaults to `[]`, duplicate-key retry-then-succeed, retry exhaustion → `ConflictException`, a non-duplicate-key error rethrows immediately without retrying, `listForRequirement` sorts ascending, `findByVersionNumber` returns `null` (not throws) when absent.
- `requirements/requirements.service.spec.ts` — Project-not-found on create; Personal Requirement gets `null`/`null`; Company Requirement inherits `companyId`/`businessId` from the Project (asserted directly against the created document, not just "it worked"); IDOR: unknown Requirement and wrong-Project Requirement both rejected with the identical error, a genuinely-matching Requirement is allowed; update applies only `title`; archive sets `status`; `createVersion` delegates correctly and updates `currentVersionId`, and the returned `selectionsSnapshot` is asserted to be the *same reference* passed in (proving no live-data substitution); `findVersion` under a mismatched Project is rejected before `RequirementVersionsService` is even called.

**Not duplicated here, and explicitly not needed:** Personal-owner/non-owner and Company-admin/Business-member/unauthorized authorization paths — these are `ProjectAccessGuard`'s existing behavior, already covered by `projects/guards/project-access.guard.spec.ts` (Module 42), reused unchanged with zero new guard code in this module. Re-testing it here would be testing Module 42, not Module 43.

Not covered (would require a live MongoDB): the actual `E11000` behavior under real concurrent writes, and full HTTP-layer guard-ordering.

## Known Limitations

`RequirementVersionsService.create()`'s retry loop does one extra read-then-write round trip per collision; under heavy concurrent version creation for the *same* Requirement this could retry several times, but 5 attempts is a generous bound for realistic contention (a single Requirement being versioned by many simultaneous requests is not an expected access pattern). Not optimized further (no `findOneAndUpdate`-based counter document) since nothing in the architecture calls for that added complexity at MVP scale.

## Deferred Decisions

- Whether `Requirement.status` should auto-transition (e.g. `draft → in_progress`) when a version is created — not specified anywhere in the corpus; not invented here.
- ADR-029 API namespace — untouched, same provisional stance as every prior module.
- The actual Requirement Builder / Rendering Engine that computes `renderedOutput`/`templateSnapshot`/`generationSnapshot` — this module only persists their output; a future module owns producing it.
- Library selection workflow that would populate `selectionsSnapshot` from real `LibraryItem` picks — explicitly out of scope per this task.

## Deviations / Superseded Decisions

None. No Module 38 schema was modified (`Requirement`/`RequirementVersion`/`Project` all unchanged). The one non-Module-43 file touched, `projects/projects.module.ts`, had a single additive line (`ProjectAccessGuard` added to its `exports`) — Module 42's own logic and behavior are otherwise untouched, and this was a genuine integration requirement (reuse, not duplicate, Project authorization), not a redesign.

## What Was NOT Implemented (Explicit)

React frontend; Requirement Builder UI; Library browsing/selection engine (including any nested Select→Select→Select mechanism); deterministic rendering engine; User Story/Acceptance Criteria generation logic; AI; export/PDF/DOCX generation; notifications; email invitations; subscription enforcement; any new RBAC/permission matrix; any new database collection. `Requirement`/`RequirementVersion`/`Project` schemas were not modified.

## Implementation Status

Requirement and RequirementVersion management implemented and statically reviewed against `FINAL_ARCHITECTURE_DECISIONS_V4.md` and Modules 38, 42. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
