# Module 48 — Export & Render History

## Status

**IMPLEMENTATION: COMPLETE**, scoped to exactly what ADR-027's own delegation and the foundational scope documents actually support — no new collection, no file-generation, no execution-history persistence.
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–47. All statements below are static, not observed.

## Objective

Expose the already-persisted, already-deterministic `RequirementVersion.renderedOutput` as a purpose-built "export" read, and confirm — rather than duplicate — that `RequirementVersion` itself already serves as the render/execution history ADR-027 asks about.

## Critical Architecture Check — ADR-027, Read in Full Before Coding

The task framed ADR-027 as "still unresolved" and treated implementing persistence as a hard stop. Reading the **exact** ADR-027 text (not a paraphrase) changes that:

> "The application distinguishes RequirementVersion (authoritative historical content) from export/render execution history. Whether export/render executions get a dedicated persisted collection **is decided in the relevant implementation/API module based on actual MVP requirements**." (`FINAL_ARCHITECTURE_DECISIONS_V3.md`, carried into V4 unchanged)

This is not a blanket deferral — it is an **explicit delegation of the decision to this module**, conditioned on "actual MVP requirements," the same pattern V4 used for ADR-013/014 delegating the Template/GenerationRule storage mechanism to Module 38. So the actual task here was to determine, from real MVP requirements, whether a dedicated collection is needed — not to either invent one or refuse to decide.

**Finding**: `business_analysis_platform_agreed_scope.md` and `MVP_Scope.md` — the two foundational scope documents — were searched directly (`grep -n -i "export|download|PDF|DOCX"`) and contain **zero** mentions of export, download, or any file format, anywhere. The only corpus documents describing a file-download/PDF export flow (`Module_26_Rendering_&_Export_Engine.md`) predate V4 and are exactly the kind of proposal the task itself warned against reintroducing ("previously agreed scope explicitly did NOT require an admin download of the rendered file"). `Module_43`'s own established behavior — every save is an immutable `RequirementVersion`, timestamped (`createdAt`), attributed (`createdBy`), and holding the full `renderedOutput` — already satisfies everything "render execution history" would need: what was generated, when, by whom, reproducibly.

**Decision (exercising ADR-027's delegated authority, not silently resolving an unrelated ambiguity)**: no dedicated Export/RenderHistory collection is created. `RequirementVersion` is confirmed as the authoritative historical record; "export" is implemented as a read over it, computing nothing new and persisting nothing new.

## Scope

In scope: two read-only endpoints returning a `RequirementVersion`'s persisted `renderedOutput` in a purpose-built response shape.

Out of scope, matching the finding above: any Export/RenderHistory collection; any file format (PDF/DOCX/Markdown); any "export metadata" persistence; anything beyond what Modules 42/43 already provide for version history browsing (`GET .../versions`, `GET .../versions/:versionNumber` — unchanged, not duplicated here).

## Implemented Endpoints

```
GET /projects/:projectId/requirements/:requirementId/export
GET /projects/:projectId/requirements/:requirementId/export/:versionNumber
```

The first exports the latest version (`Requirement.currentVersionId`'s target, read the same way Module 45's Builder reads "current state" — the last entry of the ascending `listVersions` result); the second exports a specific historical version. Namespace nested under the existing `/projects/:projectId/requirements/:requirementId` convention (Modules 43/45), unprefixed, no ADR-029 involvement.

**No new "history" endpoint was added.** `GET /projects/:projectId/requirements/:requirementId/versions` and `.../versions/:versionNumber` (Module 43, unchanged) already are the render history — listing every immutable `RequirementVersion` in order, each one a complete historical render. Adding a second "history" route here would be exactly the duplicate functionality the task warned against.

## Authorization Behavior

**No new authorization code.** `ExportController` carries `@UseGuards(JwtAuthGuard, ProjectAccessGuard)` — the identical guard pair `RequirementsController` and `RequirementBuilderController` already use, imported from `ProjectsModule`/`AuthModule` unchanged. `ExportService` never touches the `Requirement`/`RequirementVersion`/`Project` Mongoose models directly — it has none injected — every lookup goes through `RequirementsService.findOne()`/`findVersion()`/`listVersions()` (Module 43, imported via a newly-exported `RequirementsService`, unchanged internally), which already perform the full Requirement→Project IDOR check (`requirement.projectId === routedProjectId`) established in Module 43. Personal Project (`ownerUserId` match) and Company Project (`company_admin` OR active `BusinessMembership`) authorization both flow from `ProjectAccessGuard` exactly as before — nothing here re-implements, weakens, or bypasses either path.

## Export Behavior

Returns `{requirementId, requirementTitle, versionNumber, userStoryTitle, userStoryDescription, acceptanceCriteria, exportedAt}` as JSON — "returning generated content directly," the exact permitted interpretation this task's own Part 1 named when export format is otherwise unresolved by the corpus. `userStoryTitle`/`userStoryDescription`/`acceptanceCriteria` are read verbatim from the target `RequirementVersion.renderedOutput` — never recomputed, never re-rendered against current `LibraryItem`/Template/GenerationRule state. `exportedAt` is a `new Date()` computed at response time only — explicitly documented in the interface as *not* a stored value, so returning it can never be mistaken for execution-history persistence.

## Render-History Behavior

Not re-implemented — see "Implemented Endpoints" above. `RequirementVersion`'s own append-only design (Module 38, immutable, `createdAt`-only timestamps, unique `(requirementId, versionNumber)`) already is the complete history; Module 48 adds a *view* of one entry (export), not a new history mechanism.

## Relationship to RequirementVersion

Strict read-only consumer. `ExportService` has no `save()`/`create()`/`update()` call anywhere in its own code (confirmed by direct reading, and by a test asserting `RequirementsService`'s write methods are never invoked during an export). A historical version's `renderedOutput` is returned exactly as stored — Module 46's determinism guarantee (same snapshot → same output, forever) is preserved by construction: this module never re-enters the Rendering Engine at all.

## Persistence Decision

**No new collection.** See "Critical Architecture Check" above for the full reasoning. `Requirement`/`RequirementVersion`/`Project`/all 12 Module 38 collections are unmodified.

## ADR-027 Status

**Resolved by this module**, exercising the authority ADR-027 itself grants ("decided in the relevant implementation/API module based on actual MVP requirements"): no dedicated export/render-execution-history collection is needed for MVP — `RequirementVersion` already serves that role. This is a decision made *with* delegated authority and cited evidence (the two foundational scope documents' silence on export/download), not an invented resolution of an unrelated unresolved ADR.

## Security / IDOR Considerations

- `versionNumber` is validated as an integer (`ParseIntPipe`) before reaching the service; a non-numeric value never reaches `RequirementsService.findVersion()`.
- A `requirementId` that exists but belongs to a different `projectId` is rejected by `RequirementsService.findOne()`/`findVersion()`'s existing IDOR check — the identical `404` Module 43 already produces for the same case, not a separately-worded one.
- No `companyId`/`businessId`/`ownerUserId` is accepted anywhere in this module — there is no request body on any of its two `GET` routes at all.

## Tests

Unit tests, mocked `RequirementsService`, no live MongoDB — same pattern as every prior module:

- `export/export.service.spec.ts` — `exportVersion` calls `RequirementsService.findVersion` with the exact given arguments and maps its `renderedOutput` correctly; a rejection from `findVersion` (the existing IDOR/not-found path) propagates unchanged; no write method on `RequirementsService` is ever called during an export (asserted directly against a mock exposing `update`/`archive`/`create`/`createVersion`); `exportLatest` throws `NotFoundException` when no version exists yet, and exports the highest-`versionNumber` entry specifically (not just "the first" or "the last found"), verified against a two-version list with distinguishable content.

Not covered (per the task's own instruction not to test invented behavior): any Export/RenderHistory collection persistence (none exists), any file-format generation (none exists). Not covered otherwise: full HTTP-layer guard-ordering (would require a live server).

## Build/Test/Lint

```text
Build: BLOCKED
Tests: BLOCKED
Lint: BLOCKED
```
`node_modules` still absent — consistent with every check this entire session; not re-run repeatedly.

## Judgment Calls

1. **ADR-027 resolved as "no dedicated collection"** — exercising the ADR's own delegated authority, grounded in the two foundational scope documents' complete silence on export/download/file-format, not asserted as a pre-existing settled decision.
2. **Export response shape** = flattened `renderedOutput` fields + `requirementTitle`/`versionNumber`/`exportedAt` — a purpose-built read model, not a raw document passthrough, matching every other module's response-DTO discipline.
3. **"Latest" export reuses the same `versions[versions.length - 1]` idiom Module 45's Builder already established** for "current state," rather than introducing a second way to determine "current."

None of these contradict V4; the first is a decision this task's own reading of ADR-027 authorizes making, and it is labeled and reasoned here rather than presented as something V4 already said outright.

## Deferred Decisions

- Any future file-format export (PDF/DOCX/Markdown) — genuinely out of current MVP scope per the foundational documents; if ever requested, it is new scope, not a gap in this module.
- ADR-029 API namespace — untouched, same provisional stance as every prior module.

## Deviations from V4 / Modules 38–47

None to V4 itself — ADR-027 was exercised, not violated (its own text explicitly authorizes exactly this kind of module-level decision). No schema modified. The two integration edits — `requirements.module.ts` (added `RequirementsService` to `exports`) and `app.module.ts` (registered `ExportModule`) — are both single-line, purely additive; no existing route, guard, or service behavior in Modules 38–47 was altered.

## Remaining Blockers

None for the scope actually authorized by ADR-027 and the foundational MVP documents. If a future requirement genuinely calls for persisted export execution history (e.g., audit/compliance needs beyond what `RequirementVersion` already provides) or a specific file format, that is new product scope requiring its own decision — not a blocker in the current implementation.

## Files Changed

**Created**: `backend/src/export/{export.module.ts, export.controller.ts, export.service.ts + .spec.ts, interfaces/export-response.interface.ts}`, this doc.

**Modified**: `backend/src/requirements/requirements.module.ts` (added `RequirementsService` to `exports`), `backend/src/app.module.ts` (registered `ExportModule`) — both single-line additive changes.

**Not touched**: every other file in `backend/src`; every root markdown specification file.

## Implementation Status

Export capability implemented as a read-only layer over Module 43's existing `RequirementVersion` data, and render history confirmed as already fully served by Module 43's existing endpoints. ADR-027 resolved for MVP per its own delegated authority. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
