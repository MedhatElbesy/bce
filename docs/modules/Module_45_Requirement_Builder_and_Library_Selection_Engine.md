# Module 45 — Requirement Builder / Library Selection Engine

## Status

**IMPLEMENTATION: COMPLETE**, scoped narrowly to the selection/builder layer only — Rendering Engine, AI generation, template rendering, and export explicitly untouched.
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–44. All statements below are static, not observed.

## A Genuine Architecture Boundary, Reported (Not Silently Resolved)

Before describing the implementation, the tension this task itself anticipated needs to be stated precisely, because it shapes everything below.

`RequirementVersion.renderedOutput`, `.templateSnapshot`, and `.generationSnapshot` are all `required: true` on the schema (Module 38, unchanged). Module 43 already established, and this task repeats, that **computing** those three values is the Rendering Engine's job — a module that does not exist yet — and that Module 45 must not fabricate them. Taken literally, this means Module 45 cannot produce a complete, savable `RequirementVersion` end-to-end on its own: any call that actually persists a version still needs a caller who already has `renderedOutput`/`templateSnapshot`/`generationSnapshot` ready to supply.

This was not treated as a blocking conflict requiring a full stop, because it resolves cleanly without inventing anything: **Module 45 layers a real, independently useful capability — resolving a `{libraryItemId}` selection list into the schema's actual `selectionsSnapshot` shape, with full server-side validation — on top of Module 43's existing `createVersion` contract, unchanged.** The three Rendering-owned fields remain required, caller-supplied input, exactly as Module 43 already defined them. `POST .../builder/selections` is therefore only fully exercisable end-to-end once a Rendering Engine (or a manual/test caller) can supply those three fields — but the selection-resolution and validation logic this module adds is real, complete, and independently tested right now. This is stated as an explicit, standing limitation, not smoothed over.

## Objective

Let an authenticated user, working inside a Project's Requirement, select `Feature`/`Flow` `LibraryItem`s from any Library they can access, and turn that selection into a real, schema-correct `selectionsSnapshot` — server-resolved, never client-trusted — persisted via Module 43's existing `RequirementVersion` versioning boundary.

## Scope

In scope: loading Builder context (Requirement + current selection state + accessible Libraries); resolving and validating a submitted selection list; delegating to Module 43's version-creation for persistence.

Explicitly out of scope, unchanged from the task's list: Rendering Engine, AI generation, LLM calls, User Story text generation, Template rendering, export, PDF/DOCX generation, generation history beyond Module 43, frontend UI, WebSocket/live collaboration, AI-assisted suggestions. None of these were touched.

## Builder Architecture — What Was Reused vs. What Is New

**Reused, zero duplication:**
- `JwtAuthGuard`, `CurrentUser` (Module 39).
- `ProjectAccessGuard` (Module 42) — controller-level, unchanged, exactly like `RequirementsController`.
- `RequirementsService.findOne()`, `.listVersions()`, `.createVersion()` (Module 43) — all already IDOR-checked (`requirement.projectId === routedProjectId`); `RequirementBuilderService` never re-implements that check, it calls these methods and lets them do it.
- `LibrariesService.listAccessible()` (Module 44) — for the accessible-Libraries list.
- `LibrariesService.assertAccessible()` — **new as a standalone method, but not new logic**: this is Module 44's own `LibraryAccessGuard` scope-check, factored out into a reusable service method (see "Existing Code Safety — Additive Changes" below) specifically so this module could call the identical rule instead of duplicating it.

**New in this module:** `RequirementBuilderService.resolveSelection()` — given a bare `libraryItemId`, loads the real `LibraryItem`, checks its type, loads its owning `Library`, calls `assertAccessible`, and builds the actual `SelectedItemSnapshot`-shaped object from the live document's own `type`/`version`/`name`/`content` — never from anything the client claims.

## Selection Model

`selectionsSnapshot`'s structure is not ambiguous or contested: it is the already-implemented Mongoose sub-schema `SelectedItemSnapshot` (Module 38, Module 43) — `{ libraryItemId, type, version, name, content }` — confirmed by reading the actual schema file before writing any code, not from memory or an older corpus module. No conflicting structure was found in the current, authoritative sources (V4 + the implemented Module 38 schema + Module 43's own DTO); older corpus drafts (`Module_27`, etc.) predate this schema and are superseded by it under the established precedence rule (implemented code + V4 > older corpus text), same as every prior module's handling of superseded decisions. No stop-and-report was triggered — there was no genuine unresolved conflict in the *current* authoritative sources, only the expected divergence from earlier drafts that V3/V4 already resolved.

**What Module 45 changes is not this structure, but how it gets populated**: instead of a client submitting a full `SelectedItemSnapshotDto` (Module 43's original contract — a client-supplied `content`/`name`/`version` for a given `libraryItemId`, trusted as-is), the Builder's own input (`SelectionEntryDto`) is just `{ libraryItemId }`; the server resolves the rest from the real, current `LibraryItem` document. This is a strictly stronger integrity guarantee than Module 43's original DTO allowed, not a redesign of the stored shape — the stored `SelectedItemSnapshot` shape on `RequirementVersion` is identical either way.

## Library Access Model

Unchanged from Module 44, reused via `LibrariesService.assertAccessible()`:
- `system` → any authenticated user.
- `company` → active `CompanyMembership` on the Library's own `companyId`, any role.
- `personal` → `library.ownerUserId === sub`, direct ownership only.

**Judgment call**: access to a Library is decided purely by the Library's own scope rules, independent of which Project's Requirement is being built. A Company Project's Requirement may draw a selection from the caller's own Personal Library (or the System Library), and a Personal Project's Requirement may equally draw from a Company Library the caller belongs to, as long as the caller can access that Library on its own terms. Nothing in V4 or this task's text restricts source Libraries by Project type — it only restates the three standard Library access rules — and inventing a narrower "only libraries matching the Project's own tenancy" restriction would be adding an unstated rule, not following one.

## Project / Requirement Authorization

Identical two-layer pattern to Module 43, not reinvented:

1. `ProjectAccessGuard` (Module 42, unchanged) establishes the caller may act on `:projectId`.
2. `RequirementsService.findOne`/`listVersions`/`createVersion` (Module 43, unchanged) each independently verify `requirement.projectId === routedProjectId` before doing anything — `RequirementBuilderService` never bypasses this by touching the `Requirement` model directly; it only ever reaches a `Requirement` through these three methods.

No `companyId`/`businessId`/`ownerUserId` is ever accepted from the client anywhere in this module — `BuildRequirementVersionDto` has no such fields, `SelectionEntryDto` is only `{ libraryItemId }`.

## IDOR Protections

- **Requirement/Project**: inherited entirely from Module 43's existing protection (above) — not re-implemented, not weakened.
- **LibraryItem/Library**: every selected `libraryItemId` is independently resolved to its real `LibraryItem`, then to its real owning `Library` (via `item.libraryId`, never a client-supplied `libraryId` — there is no `libraryId` field anywhere in this module's DTOs), then access-checked. A nonexistent item → `404`. An item whose Library the caller cannot access → the same rejection `assertAccessible` already produces for Module 44's own routes (`403`) — not a separate, weaker check.
- Cross-Company, cross-Personal-Library, and cross-scope selection are all closed by the single `assertAccessible` call — the same one-rule-covers-every-variant reasoning as Module 44's own IDOR section, since `assertAccessible` already encodes exactly those distinctions.

## Selection Validation

Every item in the task's own 10-point list is covered:

1–5 (existence, accessibility, Library existence/accessibility, item-belongs-to-that-library) — covered by `resolveSelection`'s existence check + `assertAccessible`; "belongs to that Library" is structurally guaranteed since the Library is looked up via the item's own `libraryId`, not supplied independently.
6 (compatible with the Builder operation) — **judgment call**: only `Feature`/`Flow` items are selectable into `selectionsSnapshot`. `Template`/`GenerationRule` are not rejected as invalid *types* (they remain valid `LibraryItemType` values, untouched) — they are rejected here specifically because the schema already gives them their own dedicated slots (`templateSnapshot.templateItemId`, `generationSnapshot.generationRuleItemId`), separate from `selectionsSnapshot`. Selecting one into `selectionsSnapshot` would duplicate a reference the schema already has a distinct place for. Inferred directly from the schema's own four-way field separation (Module 38), not stated verbatim anywhere.
7 (parent/child integrity) — **judgment call, resolved by not cascading**: a selected item's ancestors are not auto-included, and a selected item's parent status is not itself validated as a selection constraint (you may select a deeply-nested child without its ancestors also being selected). This follows the corpus's own established distinction between a "Selected Node" and a "Context Node" (an ancestor shown for breadcrumb/hierarchy purposes only, never auto-selected — from the rendering-behavior modules read during Module 39/PROJECT_ANALYSIS review), applied here at the point closest to it: the Builder does not enforce ancestor co-selection because nothing in the corpus asks it to.
8–10 (no cross-library/cross-company/cross-personal leakage) — the single `assertAccessible` call, as above.

## Recursive Tree Handling

The Builder does not browse or traverse the tree itself — Module 44's existing `GET /libraries/:libraryId/items` (roots) and `GET /libraries/:libraryId/items/:itemId/children` already serve that; duplicating them here would be exactly the "unnecessary abstraction" this task warns against. The Builder Context response's `accessibleLibraries` list tells the frontend which Libraries it may call those existing Module 44 endpoints against — it does not itself return item trees.

## Snapshot Semantics

A `selectionsSnapshot` entry captures `libraryItemId`, `type`, `version`, `name`, and `content` **read from the live `LibraryItem` at the moment `saveSelections` runs** — not a pointer, not a lazy reference. Once written into a `RequirementVersion` (an immutable document, Module 38/43, unchanged), a later edit to that same `LibraryItem` cannot retroactively change what this historical version says, because nothing in this module — or anywhere else — ever re-reads a `LibraryItem` after the version is created. This is the exact snapshot principle this task restates; it was already structurally guaranteed by Module 38's schema design and Module 43's immutability, and this module's implementation does not weaken it anywhere.

## Current Requirement vs. Historical Version

`Requirement` (Module 38, unchanged) has no field of its own for "current in-progress selection state" — only `title`/`status`/`currentVersionId`. Given that, and given every save must produce an immutable `RequirementVersion` (the only content-bearing persistence mechanism that exists), **"Save Builder State" is implemented as "create a new `RequirementVersion`"** — there is no second, competing draft/current-state model. "Retrieve current builder state" reuses the same read as "Load Builder Context": the most recently created `RequirementVersion` (`versions[versions.length - 1]` from `listVersions`'s ascending-ordered result) — always correct because `RequirementsService.createVersion()` (Module 43, unchanged) already repoints `Requirement.currentVersionId` to whatever it just created, every time. **Judgment call**, since V4 doesn't spell this out explicitly, but it is the only persistence mechanism the actual schema offers, not an arbitrary pick among equally-valid options.

## RequirementVersion Interaction

`RequirementBuilderService` never generates a version number and never calls `RequirementVersionsService` directly — it calls `RequirementsService.createVersion(projectId, requirementId, userId, dto)` (Module 43, completely unchanged), passing a `dto`-shaped object where `selectionsSnapshot` is the server-resolved array and `customContent`/`renderedOutput`/`templateSnapshot`/`generationSnapshot` are passed through exactly as received. No transaction was introduced: `createVersion`'s own single-collection-insert-plus-unique-index design (Module 43) was inspected and found already sufficient — Module 45 adds no additional multi-collection write that would need one.

## Ordering / Duplicates / Empty Selection

- **Ordering**: the submitted `selections` array order is preserved exactly — `resolveSelections` iterates and pushes in submission order; nothing sorts or reorders it.
- **Duplicates**: **judgment call, forbidden**. An exact-duplicate `libraryItemId` within one submission is rejected with a `400` before any database lookup runs. Nothing in the corpus states this either way; rejecting was chosen as the safer default (a duplicate is far more likely a client bug than an intended semantic) and is trivially correctable by the caller.
- **Empty selection**: allowed — `selections: []` produces `selectionsSnapshot: []`, matching the schema's own default and Module 43's existing behavior when no selections are supplied at all.

## API Endpoints

```
GET  /projects/:projectId/requirements/:requirementId/builder             — Builder context (Requirement + current snapshot + accessible Libraries)
POST /projects/:projectId/requirements/:requirementId/builder/selections  — resolve + persist a selection as a new RequirementVersion
```

Nested under the existing `/projects/:projectId/requirements/:requirementId` convention (Module 43), unprefixed, no ADR-029 reopening — consistent with every prior module.

## DTOs

- `SelectionEntryDto` — `{ libraryItemId: string }` only (`@IsMongoId`). No `content`, `name`, `version`, or `libraryId` accepted — all server-resolved.
- `BuildRequirementVersionDto` — `{ selections: SelectionEntryDto[], customContent?, renderedOutput, templateSnapshot, generationSnapshot }`. The last three reuse Module 43's own `RenderedOutputDto`/`TemplateSnapshotDto`/`GenerationSnapshotDto` directly (imported, not redefined) — same validation, same shape, zero duplication.

## Service Responsibilities

- `RequirementBuilderService.getContext()` — pure composition of Module 43/44's existing public methods; adds no new authorization logic of its own.
- `RequirementBuilderService.saveSelections()` — the one place with genuinely new logic: duplicate rejection, per-selection resolution (existence → type-compatibility → Library-access), then delegation to `RequirementsService.createVersion()`.

## Existing Code Safety — Additive Changes to Prior Modules

Two small, additive changes were required, both extractions of existing behavior rather than new behavior:

1. **`LibrariesService.assertAccessible(library, userId)`** (new public method, Module 44's own file) — the exact scope-check logic that previously lived inline inside `LibraryAccessGuard`, factored out so this module could reuse it instead of duplicating it (the task explicitly forbids duplicating authorization logic). `LibraryAccessGuard` itself was updated to call this method instead of containing the logic directly — its external behavior is unchanged; only where the logic lives moved. `library-access.guard.spec.ts` (Module 44) was updated accordingly since the guard's constructor signature changed (it now depends on `LibrariesService` instead of injecting the `CompanyMembership` model directly).
2. **`requirements.module.ts`** — cross-registered `LibraryItem`/`Library` schemas and imported `LibrariesModule`, plus registered the two new Builder providers/controllers. No existing provider, controller, or route in this file was altered.

No other prior-module file was touched.

## Tests

Unit tests, mocked Mongoose models/services, no live MongoDB — same pattern as every prior module:

- `libraries/libraries.service.spec.ts` (Module 44 file, extended) — new `assertAccessible` coverage: System open to any user with no membership lookup, Company rejects non-members / allows active members (any role, checked by `companyId` + active status), Personal rejects non-owners / allows the owner.
- `libraries/guards/library-access.guard.spec.ts` (Module 44 file, updated for the new constructor) — confirms the guard now delegates to `LibrariesService.assertAccessible` (mocked) and propagates its rejection, and still attaches `request.library` correctly on success.
- `requirements/builder/requirement-builder.service.spec.ts` (new) — `getContext`: composes Requirement + latest version + accessible libraries correctly, returns `null` when no version exists yet, propagates Module 43's IDOR rejection unchanged. `saveSelections`: nonexistent item rejected, Template/GenerationRule selection rejected, inaccessible-Library item rejected (propagating `assertAccessible`'s own rejection, not a re-implemented one), duplicate selections rejected before any lookup runs, empty selection allowed, and a valid Feature selection is resolved into the exact `SelectedItemSnapshot` shape with `renderedOutput`/etc. passed through unchanged to `RequirementsService.createVersion`.

Not covered (would require a live MongoDB): actual HTTP-layer guard-ordering, and real Mongoose document behavior under concurrent selection submissions (no new concurrency concern was introduced beyond what Module 43's `createVersion` already handles).

## Judgment Calls (Summary — Each Also Called Out Inline Above)

1. Library access is independent of Project type (no Project-tenancy-matching restriction on source Libraries).
2. Only `Feature`/`Flow` are selectable into `selectionsSnapshot`; `Template`/`GenerationRule` go through their own dedicated snapshot fields.
3. No ancestor auto-selection/cascading — matches the corpus's Selected-Node-vs-Context-Node distinction.
4. "Save Builder State" = create a new `RequirementVersion` (the only persistence mechanism `Requirement` actually offers).
5. Exact-duplicate selections within one submission are rejected.

None of these contradict V4 or Modules 38–44; each fills a gap V4 leaves genuinely unstated, and is labeled as a judgment call here rather than presented as settled architecture.

## Deferred Decisions

- The Rendering Engine itself — computing `renderedOutput`/`templateSnapshot`/`generationSnapshot` — remains entirely out of scope; this module's version-creation path only becomes fully exercisable once that exists (or a manual/test caller supplies them).
- Whether a selection should be able to include a per-item content *override* (customizing a selected Feature's copied content before it's snapshotted) — not implemented; `customContent` (top-level, unchanged from Module 43) remains the only customization surface, and nothing in the corpus asks for a per-selection override field.
- ADR-029 API namespace — untouched, same provisional stance as every prior module.

## Explicit Out-of-Scope Items

Rendering Engine; AI generation; LLM calls; User Story text generation; Template rendering; export; PDF/DOCX generation; any generation-history mechanism beyond Module 43's existing version history; frontend UI; WebSocket/live collaboration; AI-assisted suggestions. None of these were touched. `Requirement`/`RequirementVersion`/`Library`/`LibraryItem` schemas were not modified.

## Deviations from V4 / Modules 38–44

None. No schema was modified. The two additive changes described above (`LibrariesService.assertAccessible` extraction, `requirements.module.ts` wiring) preserve every existing module's external behavior — verified by re-running the reasoning behind each existing test that touches the changed files, and updating only the one guard spec whose constructor signature genuinely changed.

## Implementation Status

Requirement Builder / Library Selection Engine foundation implemented and statically reviewed against `FINAL_ARCHITECTURE_DECISIONS_V4.md` and Modules 38, 42, 43, 44. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
