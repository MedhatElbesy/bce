# Module 54 — Requirement Status Transitions & Version Restore

## Status

**IMPLEMENTATION: PARTIAL BY DESIGN.** Phase 2 (Version Restore, ADR-009) is complete. Phase 1 (Requirement status transitions) is **stopped, not implemented** — a genuine, multi-source architecture ambiguity was found and is reported below rather than resolved by invention, per this module's own Critical Stop Condition.
**RUNTIME VERIFICATION: NOT EXECUTED** — `node_modules` still absent, same environment constraint as every prior module. Build/Test/Lint: BLOCKED, not retried.

## Objective

Close two gaps identified by `Module_53_Remaining_MVP_Backend_Gap_Analysis.md`: Requirement status transitions beyond `archive`, and Requirement Version Restore (ADR-009). Investigation before implementation found only the second gap is actually implementable without inventing product decisions.

## Phase 1 — Requirement Status Transitions: STOPPED

### The conflict

The task brief assumes "the intended valid transitions" can be read off "the authoritative documents." They cannot. Checked directly:

- **`FINAL_ARCHITECTURE_DECISIONS_V4.md` ADR-008** states only the four-value vocabulary (`draft/in_progress/completed/archived`) and that `published`/`exported` are not lifecycle statuses. It never states a transition graph — no rule for which states can move to which, whether transitions are linear or allow reopening, or whether `archived` is terminal or reversible. Same in V2/V3 (`FINAL_ARCHITECTURE_VALIDATION.md` line 26, `FINAL_ARCHITECTURE_DECISIONS_V3.md` line 164) — every version of this ADR only ever adjudicated the *enum*, never the *graph*.
- **`docs/modules/Module_43_Requirement_and_RequirementVersion_Management.md`** (line 65), the module that actually built the `Requirement` schema's consumer code, explicitly declined this exact decision: *"Archive: dedicated `POST .../archive` endpoint, `status → archived`. No further transitions (e.g. draft→in_progress) are implemented — nothing in the corpus specifies one, and inventing one would be adding an unstated lifecycle rule."*
- **`PROJECT_ANALYSIS.md`** (line 240) independently flags "Requirement status lifecycle" as one of the corpus's fractured, mutually-exclusive-design areas: five different enumerations across the module lineage (`Draft/Ready`; `Draft/Completed`; `Draft/InProgress/Completed/Exported/Archived`; `draft/completed/archived`; `draft/Published/archived`).
- The **only** document in the entire corpus that states an actual transition graph is `Module_19_Requirement_Lifecycle_&_Versioning.md` §19.18–19.19: `Draft → In Progress → Completed → Exported`, archive reachable "from an active state," and an explicit reopening rule (`Completed --edit--> In Progress`). But Module 19's own five-value status enum (it includes `Exported`) is one of the six enumerations ADR-008 explicitly superseded (`FINAL_ARCHITECTURE_VALIDATION.md` §5, "six different Requirement status enumerations… Mark all six prior status enums superseded"). No V2/V3/V4 ADR ever separately evaluates or adopts Module 19's *transition graph* as distinct from its *enum* — `ARCHITECTURE_DECISION_REVIEW.md` line 40 cites Module 19 only as support for the Requirement/RequirementVersion *collection split*, not for its transition rules.

So: one legacy source proposes a graph, its own vocabulary was rejected by the ADR that would need to adopt that graph, and the module that already built this schema's API explicitly refused to guess. Picking a transition graph now — even a conservative linear `draft→in_progress→completed` — would be exactly the "inventing architecture" this task's Critical Stop Condition forbids, since three independent readings of the corpus (V4, Module 43, PROJECT_ANALYSIS) converge on "not decided," not "obviously X."

### What was NOT done

No status-transition endpoint, method, or DTO was added. `UpdateRequirementDto` is unchanged (`title` only). `RequirementsService`/`RequirementsController` have no new status-mutation surface beyond the pre-existing `archive()`. `Requirement.status` remains reachable only as `draft` (default) or `archived`, exactly as Module 53 found it.

### Recommended resolution (not performed here)

A product decision is needed: either (a) explicitly adopt a transition graph (e.g. `draft→in_progress→completed`, linear, with `archived` reachable from any non-archived state and no reopening), formalized as an ADR-008 addendum, or (b) explicitly state Requirement status is user-set/arbitrary among the four values with no enforced graph. Either is implementable in under an hour once decided; the blocker is the decision, not the code.

---

## Phase 2 — Requirement Version Restore (ADR-009): IMPLEMENTED

### Endpoint

```
POST /projects/:projectId/requirements/:requirementId/versions/:versionNumber/restore
```

Added to the existing nested-resource convention from Module 43 (same file, same controller, same guard). No new namespace; ADR-029 untouched.

### Behavior

`RequirementsService.restoreVersion(projectId, requirementId, userId, versionNumber)`:

1. `findRequirementInProject` — identical IDOR check every other method on this service already uses; a `:requirementId` belonging to a different `:projectId` gets the same 404 (`'Requirement not found.'`) as if it never existed.
2. `requirementVersionsService.findByVersionNumber(requirement._id, versionNumber)` — scoped to the now-verified `requirement._id`. A `versionNumber` that only exists under a different Requirement resolves to `null` here, producing the same `'RequirementVersion not found.'` 404 that `findVersion` already uses for this case — no new not-found message, no way to distinguish "wrong requirement," "wrong project," or "never existed" from the response.
3. `requirementVersionsService.create(...)` — the **same** helper `createVersion` already calls. No second version-numbering mechanism was written; the existing race-safe next-sequential-number logic (read max, insert, retry on `E11000` up to `MAX_VERSION_NUMBER_RETRIES`, then `ConflictException`) applies unchanged to a restore.
4. The historical version's `selectionsSnapshot`, `customContent`, `renderedOutput`, `templateSnapshot`, `generationSnapshot` are passed through **verbatim** — no re-fetch of current LibraryItem state, no re-render. `renderedOutput` is copied as-stored, not recomputed by the Rendering Engine (Module 46 is not invoked). This matches ADR-010 (snapshot principle: a version reproduces exactly what was selected/rendered at its own creation time) and the task brief's explicit instruction not to silently substitute today's Library state.
5. `requirement.currentVersionId` is updated to point at the newly created version — same mechanism `createVersion` uses to advance "current."
6. The historical `RequirementVersion` document is never written to. No `.save()`, no `.update...()`, no mutation call of any kind is made against it — `RequirementVersionsService` has no update method to call in the first place (confirmed by reading the file: only `create`, `listForRequirement`, `findByVersionNumber` exist).

### Concurrency

No new concurrency handling was needed or written — restore is a single `RequirementVersionsService.create()` call, so it inherits that service's existing unique-index-backed retry behavior exactly. A `ConflictException` from exhausted retries propagates unchanged; `requirement.currentVersionId` is only updated after a successful create, so a failed restore leaves the Requirement's current-version pointer untouched.

### Authorization

No new authorization code was written. `RequirementsController` already applies `@UseGuards(JwtAuthGuard, ProjectAccessGuard)` at the class level (Module 42/43), and the new `restoreVersion` method sits on that same controller — the restore endpoint is covered by the exact same guard chain as every sibling endpoint:

- Personal Project (`ownerType=individual`): `ProjectAccessGuard` requires `project.ownerUserId === sub` — no Company/Business membership path exists for a Personal Project (unchanged).
- Company Project: `company_admin` on `project.companyId`, OR an active `BusinessMembership` on `project.businessId` — unchanged.

No client-supplied `projectId`/`companyId`/`businessId`/owner field influences this decision anywhere in the new code; every id the guard checks is read from the persisted `Project` document, exactly as before this module.

### Schema changes

**NONE.** `RequirementVersion` schema untouched — no `updatedAt`, no mutable field, no new collection. Restore is fully representable with the existing append-only collection and its existing `(requirementId, versionNumber)` unique index.

## Tests

Added to `backend/src/requirements/requirements.service.spec.ts`, `describe('restoreVersion (ADR-009)', ...)`:

1. Restoring an existing historical version succeeds and copies its `selectionsSnapshot`/`customContent`/`renderedOutput`/`templateSnapshot`/`generationSnapshot` verbatim into the `RequirementVersionsService.create()` call.
2. The restored version's number comes entirely from `RequirementVersionsService`'s own numbering (asserted as `2`, distinct from the source's `1`) — never computed in `RequirementsService`.
3. `requirement.currentVersionId` is updated to the new version's id; `requirement.save()` is called.
4. No `.save()`/mutation call is possible against the historical version mock (it defines no such method — a code path that tried would throw inside the test).
5. Requesting a non-existent version number throws `NotFoundException`, and `create()` is never called.
6. A version number that resolves to `null` (i.e., belongs to a different Requirement) produces the identical not-found message as case 5 — same IDOR-safe behavior as `findVersion`.
7. A Requirement resolved from a different Project than `:projectId` is rejected before `findByVersionNumber` is ever called (mirrors the existing `findVersion` cross-project test already in this file).
8. A `ConflictException` (or any error) thrown by `RequirementVersionsService.create()` after exhausting its own retries propagates unchanged, and `requirement.save()` is never called in that failure path.

Authorization-path tests (owner allowed / non-owner rejected / Company-admin allowed / Business-member allowed) were **not duplicated** here — `restoreVersion` sits behind the exact same `ProjectAccessGuard` already exhaustively tested in `backend/src/projects/guards/project-access.guard.spec.ts` (Module 42), and no new authorization branch was introduced for this feature to test. Duplicating those cases against a mocked guard would test the mock, not new behavior — consistent with this task's own instruction not to duplicate coverage Modules 42/43 already provide.

## IDOR Protection

Version → Requirement → Project is verified in that order on every call, reusing exactly the two checks Module 43 already established (`findRequirementInProject`, then a requirement-scoped `findByVersionNumber`) — no third check was invented, and no new failure-mode message was introduced; restore's 404s are indistinguishable in wording from the pre-existing `findVersion`/`findOne` 404s.

## Judgment Calls

1. **Stopped Phase 1 rather than implementing a guessed transition graph.** See "The conflict" above — three independent sources (V4, Module 43's own doc, PROJECT_ANALYSIS) converge on "undecided," and the one source with an actual graph has a superseded vocabulary. Implementing anyway would satisfy the literal task text ("determine the intended valid transitions") at the cost of violating its own Critical Stop Condition.
2. **Restore route shape:** `POST .../versions/:versionNumber/restore`, mirroring the existing `GET .../versions/:versionNumber` path exactly plus an action suffix — matches the `POST :requirementId/archive` action-suffix precedent already in this controller, rather than inventing a body-based `PATCH` on the version resource.
3. **`renderedOutput` is copied, not re-rendered.** Module 46's rendering engines were not invoked. This follows directly from the task brief's own instruction ("must use the historical version's stored snapshots/content… do not re-read the current LibraryItem") and ADR-010's snapshot principle — not treated as a separately open judgment call, but noted since a different, equally-defensible reading (re-render from the historical snapshots through the current engine) was considered and rejected as unrequested scope.

## Unresolved Issues

Phase 1 (Requirement status transitions, ADR-008 transition graph) — **resolved.** Module 56 records the product decision: no enforced transition graph for MVP (Option 1). No code change was required; the implementation left by this module already matches that decision. See `Module_56_Requirement_Status_Lifecycle_Decision.md` §10.

## Build / Test / Lint

- Build: BLOCKED — `node_modules` absent.
- Tests: BLOCKED — same reason; not executed, not retried.
- Lint: BLOCKED — same reason.

Static review only: both edited files (`requirements.service.ts`, `requirements.controller.ts`) were re-read after editing to confirm the diff matches this document; no syntax errors visible on inspection, but this is not a substitute for `tsc`/`jest` actually running.
