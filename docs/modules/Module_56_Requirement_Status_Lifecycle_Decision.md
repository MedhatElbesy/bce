# Module 56 — Requirement Status Lifecycle Decision Review

## Decision

**RESOLVED — Option 1 adopted as the final MVP product decision (see §10).** Sections 1–9 below are the original decision-review record (graph found undefined, candidates presented for approval) and are kept as the evidentiary basis for §10's resolution — not superseded, since §10's answer is "Option 1," which is exactly this document's own recommendation in §7.

---

*Original review, prior to product decision:*

GRAPH STILL UNDEFINED (as of the review below). No production code changed by this review. This document independently re-verified and confirmed the same conclusion Module 54 already reached, against the primary sources directly.

## 1. Current Implementation State

Verified directly against `backend/src/requirements/` and `backend/src/requirement-versions/`:

- `RequirementStatus` enum (`requirement.schema.ts:10-15`): `draft | in_progress | completed | archived`. Matches V4 ADR-008 exactly.
- **Status is written in exactly two places:**
  - `RequirementsService.create()` — always `draft` (schema default), never set explicitly.
  - `RequirementsService.archive()` — unconditionally sets `archived`. One-way; no unarchive/reopen method exists anywhere in the service.
- **Status is read** only in `toResponse()` (pass-through to API response) and the schema's own index (`{ status: 1 }`).
- `in_progress` and `completed` are declared in the enum but **unreachable through any code path** — no service method sets either value.
- `UpdateRequirementDto` (`update-requirement.dto.ts`) accepts only `title`; deliberately excludes `status` (Module 43's own doc, line 64: "matching the established pattern... reserving lifecycle transitions for a dedicated action endpoint").
- `restoreVersion()` (Module 54) only ever touches `currentVersionId`; it never reads or writes `Requirement.status`. Restore and status are fully decoupled in the current implementation.
- No status-transition validation method, no transition table, no state-machine abstraction exists anywhere in the codebase.

This matches Module 54's account of the code exactly — independently re-read, not taken on faith.

## 2. Conflicting Status Models Found

| Model | Source | Enum | Has transition graph? |
|---|---|---|---|
| A | V4 ADR-008 (line 94, `FINAL_ARCHITECTURE_DECISIONS_V4.md`) | `draft/in_progress/completed/archived` | No — one-line ADR title, zero elaboration in V4 itself |
| B | `Module_19_Requirement_Lifecycle_&_Versioning.md` §19.18-19.19 | `Draft/In Progress/Completed/Exported/Archived` (5 values) | Yes — explicit graph (see §3) |
| C | `module_27` | `draft/completed/archived` (3 values) | No |
| D | `module_35` | `+Published` variant | No |
| E | Two more variants (`Draft/Ready`; `Draft/Completed`) | earlier modules | No |

`PROJECT_ANALYSIS.md:240` independently catalogs this as "**Requirement status lifecycle.** Five different enumerations across the Project/Requirement and Rendering lineages" — confirming the fracture from a source outside the Requirement module lineage entirely.

## 3. Evidence Per Model

**Model A (V4 ADR-008)** — Authoritative on the *enum*. `FINAL_ARCHITECTURE_DECISIONS_V4.md:85-94` lists ADR-008 under "carried forward unchanged from V3" with no elaboration; V4 contains exactly one line mentioning ADR-008, no transition text anywhere in the document. `FINAL_ARCHITECTURE_VALIDATION.md` (the V2 validation, ADR-008 row) states the ADR's content as "status = draft/in_progress/completed/archived; no published/exported" — an enum decision only, explicitly closing the Published/Exported variants (Models D and B's fifth value), but silent on transition rules between the four values it does keep.

**Model B (Module 19 §19.18)** — The only source in the entire corpus with an actual stated graph: `Draft → In Progress → Completed → Exported`, archive reachable from any active state, restore returns Archived → Active, and completed Requirements can be reopened back to `In Progress` (§19.19). But its enum includes `Exported`, which ADR-008 explicitly rejected by name. No ADR text anywhere adopts Module 19's *transition rules* independently of its *enum* — when ADR-008 superseded the enum, nothing in V2/V3/V4 says "keep the transition shape, just drop the Exported state." That is an inference, not a decision.

**Model C/D/E** — Superseded outright by ADR-008's enum choice; carry no transition information beyond their own now-obsolete enums.

## 4. Why No Model Is Authoritative

- V4, the authoritative baseline, decides the *vocabulary* (ADR-008) and says nothing about *edges* between those four values.
- Module 43's own implementation doc (`docs/modules/Module_43_Requirement_and_RequirementVersion_Management.md:65`) states this directly: *"No further transitions (e.g. draft→in_progress) are implemented — nothing in the corpus specifies one, and inventing one would be adding an unstated lifecycle rule."* And line 120: *"Whether `Requirement.status` should auto-transition... not specified anywhere in the corpus; not invented here."*
- Module 54's own review (`docs/modules/Module_54_Requirement_Status_Transitions_and_Version_Restore.md`) reached the identical conclusion for the same reason.
- The one candidate graph that exists (Module 19) is built on a five-value enum ADR-008 explicitly narrowed to four — reusing its edges while discarding its vocabulary requires a product call about which edges survive (does `Completed → Exported` collapse into `Completed → Archived`? does reopening still work the same way?), not a mechanical port.
- Three independent readings — this review, Module 43's original doc, Module 54's dedicated review — converge on the same gap from three different angles. This is not an artifact of one pass missing something.

## 5. Exact Product Decision Required

Someone with product authority must answer:

1. Is a transition graph required for MVP at all, or is `draft`(default) → `archived`(one-way, already implemented) sufficient, with `in_progress`/`completed` reserved for a later phase?
2. If a graph is required now: which edges are valid? (E.g., is `draft → in_progress → completed` linear-only, or can any active state jump to any other active state?)
3. Can `completed` be reopened back to `in_progress` or `draft` (Module 19's model), or is `completed` a one-way gate like `archived`?
4. Does creating a new `RequirementVersion` auto-advance status (e.g. `draft → in_progress` on first version), or is status always an explicit, separate user action? (Module 43 flagged this as unspecified too.)
5. Can `archived` be reopened (Module 19 says yes, back to "Active" — but doesn't say which active state), or is `archived` terminal, matching the current one-way implementation?

## 6. Candidate Transition Graphs (for approval — not a decision)

**Option 1 — No graph, status is a flat set (minimal, matches current code exactly).**
`draft` and `archived` are reachable exactly as today. `in_progress`/`completed` stay in the enum but unused until a future module defines their entry/exit rules. Zero new code.

**Option 2 — Linear, one-way, matches Module 19's shape minus `Exported`.**
`draft → in_progress → completed`, each edge one-way and irreversible; `archived` reachable from any of the three active states; `archived` terminal (no restore-to-active, keeping current one-way `archive()` behavior unchanged).

**Option 3 — Linear with reopen, full Module 19 port minus `Exported`.**
Same as Option 2, plus: `completed → in_progress` (reopen, per Module 19 §19.19) and `archived → draft` (restore, per Module 19 §19.18's Archived→Active edge — mapped to `draft` since Module 19's "Active" is ambiguous among 3 states here).

## 7. Recommended Option (recommendation only, not an architectural decision)

**Option 1.** It requires zero new product judgment calls, matches every line of code and documentation already shipped (Modules 43, 54), and defers the only genuinely contested question — reopen/restore semantics — to whenever product actually needs `in_progress`/`completed` to be reachable. Options 2 and 3 both require guessing at edges (especially reopen behavior) that no source states with confidence; picking either now risks building the wrong graph and having to migrate real data through it later.

## 8. Exact Backend Changes Required After Decision

Once a graph is chosen (Option 1, 2, or 3, or a product-specified alternative):

- New `RequirementsService.transitionStatus(projectId, requirementId, targetStatus)` method, validating the requested edge against the chosen graph and throwing the project's existing `BadRequestException`/`ConflictException` convention on an invalid edge.
- New `POST /projects/:projectId/requirements/:requirementId/status` (or similar) controller action, behind the existing `JwtAuthGuard` + `ProjectAccessGuard` (unchanged, no new authorization mechanism needed — confirmed in this review).
- A dedicated DTO (e.g. `TransitionRequirementStatusDto { status: RequirementStatus }`) — `UpdateRequirementDto` must not gain a raw `status` field, preserving Module 43's existing pattern.
- If reopen/restore-adjacent edges are chosen (Options 2/3): unit tests for every edge, every rejected non-edge, and interaction with `archive()`/`restoreVersion()` (confirm restore still never touches status, per Option's chosen semantics).
- No schema change in any option — the enum already covers every candidate graph's vocabulary.

## 9. Explicit Statement

No status-transition production code was added in this review. `requirements.service.ts`, `requirements.controller.ts`, `update-requirement.dto.ts`, and the `Requirement` schema are unmodified — verified unchanged from the state Module 54 left them in. This document exists solely to independently confirm the gap and hand a bounded decision, with concrete options, to whoever holds product authority.

## 10. Final MVP Decision — Option 1 Adopted

**Product decision (authoritative for MVP):** **Option 1 — No enforced Requirement status transition graph.**

- The `RequirementStatus` enum (`draft | in_progress | completed | archived`, `requirement.schema.ts:10-15`) is retained exactly as-is, unchanged, for representation and future use.
- Status lifecycle enforcement — which transitions are valid, whether `completed`/`archived` are reopenable, whether version creation auto-advances status — is **deferred to a future product decision**. Nothing in the current codebase depends on that decision being made now.
- No transition graph, state-machine service, transition table, or transition-validation logic is implemented.
- No new status values (e.g. `exported`) are added.
- No automatic status transitions are triggered by version creation, rendering, export, restore, or Library selection.
- No reopen/restore-to-status behavior is added. `restoreVersion()` (Module 54, ADR-009) continues to touch only `Requirement.currentVersionId` — it does not read or write `Requirement.status`, confirmed unchanged in `requirements.service.ts:139-170`.
- No new endpoint is added for status transitions. `archive()` remains the only status-mutating method (`draft`/`in_progress`/`completed` → `archived`, one-way, unconditional); `UpdateRequirementDto` continues to accept only `title`.

**Verification performed:** the current implementation (`requirement.schema.ts`, `requirements.service.ts`, `requirements.controller.ts`) already satisfies this decision exactly as shipped by Modules 43 and 54 — no production code changes were required. This is a **documentation-only closure**: the decision retroactively ratifies the already-shipped behavior as the intended MVP behavior, rather than requiring new code to reach it.

**Module 56 is formally closed.** The product-decision blocker identified in §5 is resolved for the MVP scope; §5's open questions (2)-(5), which only apply if a graph were later required, remain deferred, not answered — they become relevant again only if/when a future module reopens Requirement status lifecycle work.
