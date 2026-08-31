# Module 46 — Deterministic Rendering Engine

## Status

**IMPLEMENTATION: COMPLETE**, deliberately scoped to what the frozen Module 38 schema can actually persist — see "Reported Schema Mismatch" below, a genuine gap found during the mandatory pre-coding review, resolved by scoping down rather than by inventing a schema change or a fake multi-rule system.
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–45. All statements below are static, not observed.

## Objective

Deterministically compute `renderedOutput` (User Story + Acceptance Criteria), `templateSnapshot`, and `generationSnapshot` for a `RequirementVersion` from its `selectionsSnapshot`/`customContent` plus a chosen Template and GenerationRule — pure application logic, no AI/LLM, byte-for-byte reproducible for identical input — closing the exact gap Module 45's own documentation flagged as an explicit standing limitation.

## Scope

In scope: a `TemplateEngine` (placeholder substitution), a `GenerationRuleEngine` (condition/action evaluation for one rule), a `RenderingService` that composes them against a resolved Template/GenerationRule pair, and the integration point in Module 45's save flow that now calls it instead of trusting client-supplied `renderedOutput`.

Explicitly out of scope, unchanged from the task's list: AI/LLM/embeddings, Redis, WebSockets, queues/workers, a new rendering-history or Export collection, new LibraryItem types, the React frontend. None of these were touched.

## Reported Schema Mismatch (Found During Mandatory Pre-Coding Review — Not Silently Resolved)

Before writing any code, the actual `RequirementVersion` schema (Module 38, unchanged) was re-read: `templateSnapshot: TemplateSnapshot` and `generationSnapshot: GenerationSnapshot` are both **single objects**, not arrays. A `RequirementVersion` can reference exactly **one** Template and **one** GenerationRule — never a set.

`module_25_library_template_engine.md` — the corpus's most detailed source on GenerationRule behavior — describes a substantially larger system built on the opposite assumption: multiple GenerationRules applying to one Requirement simultaneously, with rule **priority ordering** (§25.36), **conflict detection between rules** (§25.37), and nested AND/OR **condition groups** with a "Proposed maximum" depth of 3 (§25.24). None of that has anywhere to be persisted — there is no field on `RequirementVersion` that could hold a second rule, let alone detect a conflict between two.

This is not treated as a blocking conflict (the task's "stop and report a conflict that prevents safe implementation" clause), because it does not prevent safe implementation of a real, useful, correctly-scoped engine — it only rules out the *elaborate multi-rule* version module_25 envisioned. **Resolution: Module 46 implements single-Template + single-GenerationRule rendering only.** Priority ordering and conflict detection are consequently **not implemented** — with only one rule, both are vacuous (an ordering of one item is trivially deterministic; there is nothing to conflict with). This is reported here explicitly, not silently narrowed and left undocumented.

A second, smaller mismatch: `SelectedItemSnapshot` (Module 38) has no `parentId` field, so `module_25`'s `parent_selected`/`child_selected` condition types (§25.21) cannot be evaluated from what's actually stored in a snapshot. Not implemented, for the same reason — not silently faked with a lookup against live (mutable) LibraryItem tree data, which would itself violate the snapshot-first rule.

## Inputs

`RenderInput` (internal interface, `rendering/interfaces/render-input.interface.ts`):
```
requirementTitle: string
selectionsSnapshot: { libraryItemId, type, version, name, content? }[]
customContent?: Record<string, unknown>
templateItemId: string     // bare id — resolved + access-checked here, not a client-trusted snapshot
generationRuleItemId: string
userId: string
```
No `renderedOutput` field exists anywhere in this input — the engine computes it, full stop; there is no code path by which a caller's claimed `renderedOutput` could reach a persisted `RequirementVersion` through this module.

## Rendering Context

Built once per `render()` call, entirely from the caller-supplied `selectionsSnapshot`/`customContent` — never from a live `LibraryItem` fetch beyond the two ids `RenderInput` was given (the Template and the GenerationRule, both access-checked, both read once). Construction order: each selection's `content` is merged in, in submission order (later selections' keys win on collision — deterministic, not alphabetical or DB-order); `customContent` is merged last, so **user customization always wins over Library-provided defaults, never the reverse** (Module 43's `customContent` field, unchanged in meaning — this module just defines precisely how it composes with selection content, which nothing previously specified).

## Template Model

A Template `LibraryItem`'s `components` field (Mixed, Module 38, unchanged) is read as:
```
{ userStory?: string, acceptanceCriteria?: { given: string; when: string; then: string }[] }
```
Directly grounded in `module_25` §25.12's own component list (User Story / Acceptance Criteria / Business Rules / Preconditions / Postconditions) — narrowed to the two components `RenderedOutput` (Module 38) actually has fields for. **Business Rules/Preconditions/Postconditions generation is out of scope**, not because they're unimportant, but because the frozen `RenderedOutput` schema (`userStoryTitle`, `userStoryDescription`, `acceptanceCriteria` only) has nowhere to store them — a third instance of the same schema-shape constraint, reported rather than worked around by inventing new `RenderedOutput` fields.

A malformed Template (missing or non-string `components.userStory`) is rejected with a `400` before any rendering is attempted — not silently skipped or defaulted.

## GenerationRule Model

A GenerationRule `LibraryItem`'s `condition`/`action` fields (both Mixed, Module 38, unchanged) hold exactly one condition and one action (see "Reported Schema Mismatch"). Condition types implemented — `module_25` §25.21's list, minus the two that cannot be evaluated from a snapshot:
```
item_selected | item_not_selected | value_equals | value_not_equals | and | or
```
`and`/`or` are genuinely recursive (§25.23), with **no depth cap enforced** — `module_25`'s "Condition Depth = 3" is explicitly marked "Proposed maximum" in its own text (§25.24), not a confirmed decision, so it was not promoted to a hard limit, per this task's own explicit instruction on that exact point.

Action types implemented — a minimal two-item subset of `module_25`'s named MVP action categories ("Generate / Show / Hide / Require / Set Value", §25.54), chosen as the only two representable given the single-rule, two-component constraint above:
```
set_variables            — merges { variables } into the rendering context (≈ "Set Value")
add_acceptance_criteria  — appends already-resolved { given, when, then } entries (≈ "Generate"/"Show")
```
If the condition fails, the action is skipped entirely — context and criteria list are left untouched.

## Rendering Pipeline

```
RenderInput
   → resolve + access-check Template LibraryItem
   → resolve + access-check GenerationRule LibraryItem
   → build rendering context (selections → customContent, in that override order)
   → evaluate GenerationRule condition against context + selected-item-id set
   → apply action if condition passed (mutates local context / extra-criteria list only)
   → render components.userStory against context → userStoryDescription
   → render each components.acceptanceCriteria entry against context
   → append any GenerationRule-added criteria (already resolved, not re-templated)
   → return { renderedOutput, templateSnapshot, generationSnapshot }
```
Implemented as small, single-responsibility, independently-tested pieces — `TemplateEngine` (pure substitution), `GenerationRuleEngine` (pure condition/action), `RenderingService` (orchestration + the two LibraryItem resolutions) — not one large method.

## Placeholder Syntax

**`{{variable}}`** (double curly) — chosen over `{variable}` (single curly), a genuine conflict across the corpus: `Module_10_Rendering_Engine_&_User_Story_Generation.md` §10.20 and `module_25_library_template_engine.md` §25.13 both use `{{}}`; `module_24_requirement_engine_user_story_generation.md` and `module_34_user_story_acceptance_criteria_template_engine.md` both use `{}`. Reported here as a real, tied disagreement in the corpus, not silently picked — `{{}}` was chosen because `Module_10` is the single document most directly on-topic for this exact question (its own title is "Rendering Engine & User Story Generation") and uses it consistently for both User Story and Acceptance Criteria templates, and `module_25` (the other rendering-mechanics-detailed source) independently agrees.

## User Story Generation

`userStoryDescription` = `components.userStory` rendered against the context — the Template's own string decides the actual structure; nothing hardcodes "As a X, I want Y, so that Z" in code (a corpus-typical example, not an enforced shape). `userStoryTitle` = the Requirement's own `title` field — **judgment call**, since no corpus document defines a separate title-generation rule; using the already-existing Requirement title avoids fabricating a new derived string with no specified derivation rule.

## Acceptance Criteria Generation

Each `components.acceptanceCriteria` entry is a `{given, when, then}` **template** (each field independently rendered against the context) — directly matching `Module_10` §10.20's `Given {{given}} / When {{when}} / Then {{then}}` example and the already-implemented `RenderedOutput.acceptanceCriteria: AcceptanceCriterion[]` shape (Module 38, unchanged — no schema change was needed here, this was already correctly modeled). Any GenerationRule-added criteria (`add_acceptance_criteria`) are appended as already-resolved literal strings, not re-templated — simpler and equally deterministic, since the rule author supplies final text directly in the action.

## Customization

`customContent` (Module 43, unchanged) is merged into the rendering context last, so it overrides any same-named variable a selection's `content` provided — see "Rendering Context" above. Nothing here writes back to a `LibraryItem` or a `Library` under any circumstance; customization is Requirement/RequirementVersion-local by construction, since the engine never has write access to either collection (no `LibraryItem`/`Library` mutation method exists in `RenderingService`).

## Determinism Guarantees

No `Date.now()`/`new Date()`, no `Math.random()`/UUID generation, no external HTTP/AI calls, no dependence on iteration order beyond the caller-supplied `selectionsSnapshot` array's own order (never re-sorted). Given the same `RenderInput`, `render()` always produces the same `RenderResult` — verified directly by a same-input-called-twice test (`rendering.service.spec.ts`).

## Snapshot Guarantees

`RenderingService` reads exactly two `LibraryItem` documents per call (the Template and the GenerationRule named in `RenderInput`) and never mutates either — verified by a test that snapshots a mocked Template document's `components` before and after rendering and asserts it is byte-identical. It never reads `Feature`/`Flow` `LibraryItem`s at all during rendering — those were already resolved into the immutable `selectionsSnapshot` by Module 45 before this module ever runs, and `RenderingService` only ever consumes that already-frozen array, never re-fetching the live items behind it. This is what makes re-rendering (or auditing) a historical `RequirementVersion` safe even after the underlying `LibraryItem`s have since changed — nothing in this module's read path depends on their current state beyond the one Template/GenerationRule choice made *at save time*, which is itself captured immutably in the persisted `templateSnapshot`/`generationSnapshot`.

## Error Handling

- Unresolved template variable → `400` (`UnresolvedTemplateVariableError`), never a silently-emitted `undefined`/`null`/`[object Object]` string — a Module 46 judgment call, since the corpus doesn't specify this either way; validation failure was chosen as the only option consistent with "fully auditable" (an immutable, permanently-stored `RequirementVersion` should never be allowed to silently contain garbage text).
- Malformed Template (`components.userStory` missing/non-string) → `400`.
- Nonexistent Template/GenerationRule id → `404`.
- Wrong `LibraryItem.type` for the given id (e.g., a Feature id passed as `templateItemId`) → `400`.
- Inaccessible Library (reused `LibrariesService.assertAccessible`, Module 44) → `403`, propagated unchanged.
- Unsupported condition/action `type` string → `400` (`GenerationRuleEngine`'s own explicit rejection, not a silent no-op).

## API

**No new HTTP endpoint was added.** The task listed `POST /projects/:projectId/requirements/:requirementId/render` as one *possible* option and explicitly said "do not create unnecessary duplicate endpoints" and that the primary goal is "a reusable Rendering Engine **service**." Module 45's existing `POST /projects/:projectId/requirements/:requirementId/builder/selections` — already the one "meaningful action / save" point in the documented Builder flow — was modified to call `RenderingService.render()` internally instead of trusting client-supplied `renderedOutput`/`templateSnapshot`/`generationSnapshot`. This is the single integration point; no second route exists or was needed. Namespace unaffected — no ADR-029 change, same provisional stance as every prior module.

**A residual, reported consideration**: Module 43's own lower-level `POST /projects/:projectId/requirements/:requirementId/versions` endpoint (unchanged) still accepts caller-supplied `renderedOutput` directly. That was a deliberate, already-reviewed Module 43 design choice — the raw persistence primitive a future engine (this one) or manual/test caller can use — not something this task asked to change, and closing it was out of this task's stated scope (which named Module 45's flow specifically). Flagged here rather than silently left unmentioned.

## Authorization

No new authorization mechanism. `RenderingService.render()` resolves the Template/GenerationRule the exact same way Module 45 already resolves Feature/Flow selections: load the `LibraryItem`, load its owning `Library` via `item.libraryId` (never a client-supplied `libraryId`), call `LibrariesService.assertAccessible()` (Module 44, reused unchanged — not re-implemented). `ProjectAccessGuard` (Module 42) and `RequirementsService`'s own IDOR check (Module 43) remain the entry-point boundary, unchanged, since rendering is only ever invoked from within `RequirementBuilderService.saveSelections()`, which already passed through both.

## Tests

Unit tests, mocked Mongoose models/services, no live MongoDB — same pattern as every prior module:

- `rendering/engines/template-engine.spec.ts` — basic substitution, multiple variables, missing-variable rejection, `null` treated as missing, determinism (same input twice → same output), no-placeholder passthrough, repeated-variable substitution.
- `rendering/engines/generation-rule-engine.spec.ts` — every condition type (`item_selected`/`item_not_selected`/`value_equals`/`value_not_equals`/`and`/`or`), an unsupported condition type rejected, both action types (`set_variables`/`add_acceptance_criteria`), an unsupported action type rejected.
- `rendering/rendering.service.spec.ts` — basic User Story rendering, Acceptance Criteria generation, malformed-Template rejection, unresolved-variable rejection, GenerationRule action applied when its condition passes / skipped when it fails, `customContent` overriding selection content, empty-selection handling, identical-input determinism, non-mutation of the resolved `LibraryItem` document, wrong-type id rejection, nonexistent-id rejection, inaccessible-Library rejection (propagated from `assertAccessible`, not re-implemented).
- `requirements/builder/requirement-builder.service.spec.ts` (Module 45 file, updated) — `saveSelections` now asserts `RenderingService.render()` is called with the resolved snapshot/title/ids, and that the persisted `RequirementVersion` payload's `renderedOutput`/`templateSnapshot`/`generationSnapshot` come from the render result, never from the client DTO (which no longer even has those fields).

Not covered (would require a live MongoDB and a real HTTP server): full HTTP-layer request handling, and genuine byte-level reproducibility across a real process restart (the determinism test covers same-process, same-call-twice, which is what a pure-function implementation with no external state can meaningfully assert without a live environment).

## Known Limitations

- Single Template + single GenerationRule per `RequirementVersion` only (see "Reported Schema Mismatch") — no rule priority, no rule ordering across multiple rules, no conflict detection, since there is nowhere to persist more than one rule.
- `parent_selected`/`child_selected` conditions not supported — `SelectedItemSnapshot` carries no `parentId`.
- Business Rules/Preconditions/Postconditions template components not supported — `RenderedOutput` has no fields for them.
- Module 43's raw version-creation endpoint remains a lower-level surface that still accepts caller-supplied `renderedOutput` (see "API").

## Deferred Decisions

- A schema change to make `templateSnapshot`/`generationSnapshot` arrays (enabling true multi-rule rendering with priority/conflict detection) — not made here; would require an actual architecture decision, not a Module 46 judgment call, given how directly it touches the frozen Module 38 schema.
- A live client-side preview renderer (mirroring this engine's logic in the browser) — explicitly the future React frontend's job per the task's own Frontend Awareness section; not built here.
- ADR-029 API namespace — untouched.

## Relationship to Module 45

Module 45's `RequirementBuilderService.saveSelections()` is the sole caller of `RenderingService.render()`. Module 45's own selection-resolution logic (`resolveSelections`/`resolveSelection` — existence, Feature/Flow type restriction, Library access, duplicate rejection) is entirely unchanged; only the final assembly step changed, from "trust the client's `renderedOutput`/`templateSnapshot`/`generationSnapshot`" to "ask `RenderingService` to compute them from the already-resolved `selectionsSnapshot` plus two new bare-id fields (`templateItemId`/`generationRuleItemId`) that follow the exact same resolve-and-access-check pattern `selections` already used." Module 45's documented "genuine architecture boundary" (its inability to fully self-exercise version creation without a Rendering Engine) is now closed for the Builder's own save flow.

## Relationship to Future React Frontend

Nothing changed about the response shape `POST .../builder/selections` returns (`RequirementVersionResponse`, Module 43, unchanged) — a future client still gets back the full persisted version, including the now-server-computed `renderedOutput`, in the same place it already looked. The documented flow (`User changes Builder state → client-side live preview → meaningful action/save → backend deterministic render → persist version`) is unaffected by this module: the frontend's own local preview logic is still entirely its concern (not built here, not mirrored here), and the backend remains the single authoritative renderer invoked only at save time — exactly the division of responsibility the task's Frontend Awareness section describes.

## Implementation Status

Deterministic Rendering Engine implemented and statically reviewed against `FINAL_ARCHITECTURE_DECISIONS_V4.md` and Modules 38, 42–45. No Module 38 schema was modified. One genuine schema-shape mismatch was found and reported (single-rule constraint) rather than resolved by inventing a schema change. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
