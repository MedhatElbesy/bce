# Module 60 — Frontend Architecture & Planning

## Status

**PLANNING/DISCOVERY MODULE ONLY.** No frontend code written. No `package.json` created or modified. No dependency installed. No backend file touched. This module produces documentation exclusively, per its own Critical Rules.

## Objective

Move from the completed backend phase (Modules 38-59) into frontend planning: understand the actual backend contracts and existing architecture decisions, then produce a concrete, internally-consistent frontend architecture and implementation plan for the next phase of work to execute against.

## What Was Read

Not taken on faith from prior module docs — read directly for this module:

- All 22 files under `docs/modules/` (Module 38 through Module 59)
- Root architecture corpus: `FINAL_ARCHITECTURE_DECISIONS_V4.md`, `FINAL_ARCHITECTURE_VALIDATION.md`, `ARCHITECTURE_DECISION_REVIEW.md`, `MVP_Scope.md`, `business_analysis_platform_agreed_scope.md`
- 16 backend controllers (100% of `@Controller()` classes in `backend/src`)
- Every dashboard response interface and both dashboard-building services
- `Requirement`, `Project`, `LibraryItem`, `Library`, `Subscription`, `User` schemas
- Every relevant DTO (auth, project, requirement, requirement-version, library-item, company, business, membership)
- `backend/src/main.ts` (global pipes, absence of a global prefix, absence of a custom exception filter)
- `.agents/skills/architecture/*.md` and `.claude/skills/caveman/*` (existing repo tooling/config — confirmed neither constrains frontend framework choice)
- Confirmed no `frontend/` directory, no frontend `package.json`, no CSS/design-system file predates this module (greenfield)

## Deliverables Created

```
docs/frontend/Frontend_Architecture.md
docs/frontend/Frontend_Route_Map.md
docs/frontend/Frontend_Screen_Inventory.md
docs/frontend/Frontend_State_Architecture.md
docs/frontend/Frontend_API_Contract_Map.md
docs/frontend/Frontend_MVP_Priority.md
docs/modules/Module_60_Frontend_Architecture_and_Planning.md   (this file)
```

Nothing else was created or modified. `docs/frontend/` did not exist before this module.

## Summary Per Phase (full detail lives in the six documents above)

**Architecture & tech stack** (`Frontend_Architecture.md`): React 18 + TypeScript + Vite + React Router v6 + TanStack Query (server state) + React Context for the one genuinely global client-state value (current workspace) + React Hook Form + Zod + shadcn/ui (Radix + Tailwind). No package installed — recommendation only, since no frontend technology is fixed anywhere in the repository.

**Routes** (`Frontend_Route_Map.md`): a `/w/{personal|company/:companyId[/businesses/:businessId]}/...` prefix scheme, chosen specifically so Personal/Company/Business context is legible from the URL itself — a UX decision, not a backend mirror. Backend paths never change; every frontend route maps to one or more of the exact, unmodified backend endpoints in the contract map.

**Screens** (`Frontend_Screen_Inventory.md` / `Frontend_MVP_Priority.md`): ~25 screens classified P0/P1/P2, grounded in `MVP_Scope.md` §17's actual success-criteria workflow and verified backend capability.

**State** (`Frontend_State_Architecture.md`): TanStack Query per-resource, with cache policy tuned to actual backend mutability (immutable Requirement Versions cached forever; cheap dashboard reads always refetched; Library-tree invalidation scoped per-`libraryId`). One React Context for workspace selection. No single global API store — evaluated and explicitly rejected, reasoning documented.

**API layer** (`Frontend_API_Contract_Map.md`): every one of the ~45 backend endpoints across 16 controllers, documented with exact method/path/guard/request/response, read directly from source. Centralized in one `src/api/` layer so a future ADR-029 resolution is a one-line change, not a rewrite.

**Auth**: `POST /auth/{register,login,refresh,logout}` + `GET /auth/me`. `isSystemAdmin` comes from `/auth/me` directly — never inferred from Company/Business role, matching the schema's own explicit independence. JWT payload confirmed `{sub, tokenType}` only — frontend cannot and does not read authorization state out of the token.

**Authorization UX**: exactly four backend-sourced inputs (`isSystemAdmin`, per-Company `role`, presence in a Company's `businesses[]`, and any `403`/`404` response) — no second permission matrix, no client-side reimplementation of Module 57's nine security invariants. Confirmed `BUSINESS_ADMIN` carries no elevated authority over `BA_MEMBER` (re-verified directly against `business-memberships.controller.ts`, not just cited from Module 57) — the frontend must not build affordances implying otherwise.

**Builder UX**: `GET .../builder` → `POST .../builder/selections`, the latter computing `renderedOutput` server-side via the Rendering Engine — the frontend never renders. Key architectural consequence surfaced by reading the actual service: **there is no preview-before-save** — every `saveSelections` call is a real, persisted, immutable `RequirementVersion`, which the Builder UX must communicate explicitly rather than presenting as a live preview.

## Judgment Calls

See `Frontend_Architecture.md` §14 for the full list with reasoning. Summary: (1) workspace-prefixed route scheme, (2) TanStack Query + Context over a heavier global store, (3) `GET /projects`-must-be-filtered-client-side flagged prominently since the endpoint shape is easy to misassume, (4) no-preview Builder UX as a direct consequence of verified backend behavior, (5) shadcn/ui/Tailwind flagged as the one recommendation with genuinely equal alternatives, since nothing in the corpus constrains component-library choice.

## Genuinely Unresolved Frontend Decisions

See `Frontend_Architecture.md` §15: API namespace timing (D10, deferred to product/sequencing), token storage mechanism (recommended, not backend-mandated), pagination strategy (no backend endpoint paginates yet), and the Subscription screen's ultimate shape (blocked on Module 59 D1-D8, all UNDEFINED).

## Scope Discrepancy Found (reported, not resolved)

Both foundational scope documents (`MVP_Scope.md` §14 items 13-15, `business_analysis_platform_agreed_scope.md` §23-24) list Contribution Submission/Review/Points as MVP-core. **No backend module (38-59) implements any part of it** — confirmed by grep, zero matches for "contribution" anywhere in `backend/src`. This module does not implement it (out of scope for a planning-only module; no backend work was authorized or performed) and does not silently reclassify it as Phase 2 — it is reported as an open scope-vs-implementation gap for product/backend planning, consistent with this module's own "verify against actual code, report contradictions" rules. Documented in `Frontend_MVP_Priority.md`'s dedicated section and `Frontend_Screen_Inventory.md`.

## Confirmations

- **Backend production code: untouched.** No file under `backend/src/` was created, edited, or deleted by this module. Verified via `git status`.
- **Backend schemas: untouched.** No `.schema.ts` file was modified.
- **API routes: unchanged.** No controller, no `main.ts`, no `setGlobalPrefix` call was added.
- **No `/api/v1` introduced anywhere** — not in backend code, not in the frontend contract map (paths documented exactly as they exist today).
- **No frontend implementation started.** No `frontend/` directory, no `package.json`, no `.tsx`/`.jsx` file, no dependency install. `docs/frontend/` contains only the six Markdown planning documents.
- **No permissions, business rules, or subscription rules invented.** Every authorization/state claim in the six documents cites a specific guard, schema field, or service check actually read from `backend/src`.

## Build / Test / Lint

BLOCKED — `node_modules` absent (unchanged environment constraint from every prior module). Not retried. Not applicable in any case, since no code was written this module.

## Git Status

New files only: the six `docs/frontend/*.md` files and this `docs/modules/Module_60_*.md`. Nothing staged, nothing committed, per this module's own instruction and every prior module's convention in this session.

## Recommended Next Step

Product/engineering sign-off on the technology recommendation (`Frontend_Architecture.md` §13) and the P0 screen list (`Frontend_MVP_Priority.md`), plus a decision on the Contribution System scope gap surfaced above — not an automatic Module 61. Once technology is confirmed, the next module should scaffold the actual `frontend/` project (Vite + React + TypeScript init, routing shell, API client skeleton) against this plan, not invent a different architecture.

**STOP after Module 60. Module 61 was not started.**
