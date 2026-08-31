# Frontend Architecture — Business Analysis Platform

## Status

**PLANNING ONLY.** No frontend code, no `package.json`, no dependency installed. No `frontend/` directory existed before this module; none was created except this documentation set under `docs/frontend/`. Backend production code, schemas, and routes are untouched — verified by reading `backend/src/**/*.controller.ts`, `*.schema.ts`, and `main.ts` directly (not by trusting prior module docs), listed per-endpoint in `Frontend_API_Contract_Map.md`.

## 1. Source Verification

This document is grounded in the actual backend implementation, read directly for this module:

- All 16 `@Controller()` classes under `backend/src/` (auth, companies, company-memberships, businesses×2, business-memberships, projects, requirements, requirement-builder, libraries×2, library-items, dashboard, subscriptions, system-admin, export).
- Every dashboard response interface (`backend/src/dashboard/interfaces/*.ts`) and the two dashboard services that build them.
- `Requirement`/`Project`/`LibraryItem`/`Subscription`/`User` schemas.
- `backend/src/main.ts` — confirms `ValidationPipe({whitelist, transform, forbidNonWhitelisted})` globally, **no** custom exception filter, **no** global prefix (`setGlobalPrefix` is not called — routes are exactly what each controller declares).
- `AuthResponse`/`PublicUser`/`JwtPayload` interfaces.
- No `frontend/` directory, no root `package.json` frontend deps, no CI/build config referencing a frontend — this is a greenfield frontend decision, not a continuation of prior work.
- `.agents/skills/architecture/{state-ownership,coordinator-pattern}.md` exist in this repo's tooling but describe a vanilla-JS Web Component library (`ln-ashlar`) pattern, not a React convention — **not applicable** to a React/TypeScript frontend directly. The *state-ownership taxonomy* (external / internal / persistent state) is a useful vendor-neutral lens and is reused conceptually in `Frontend_State_Architecture.md`; the coordinator/event-attribute mechanism is not, since it assumes no component framework.

Where a module doc (e.g. Module 47) and the actual code agreed, the code is cited as the source of truth. No discrepancy was found between `docs/modules/Module_47_Dashboard_and_Navigation_Backend.md`'s account and the dashboard services' actual code during this pass.

## 2. Product Shape (from actual backend capability, not invented)

Three ownership contexts, all server-authorized, none client-declared:

- **Personal** — `Project.ownerType=individual`, authorized by `ownerUserId === caller`. No Company/Business path exists for a Personal Project (`ProjectAccessGuard`).
- **Company** — `Project.ownerType=company`, requires `company_admin` OR active `BusinessMembership` on the Project's `businessId`.
- **Business** — not an independent ownership tier; every Company Project **must** carry both `companyId` and `businessId` (`Project` schema `pre('validate')` hook enforces this pair). There is no Business-only Project. The dashboard has no independent Business Dashboard type either — `GET /dashboard/company/:companyId/business/:businessId` re-shapes the same `CompanyDashboardResponse`, gated by `company_admin` OR active `BusinessMembership` on that specific Business.

`GET /projects` (`ProjectsService.findMine`) returns **all** accessible Projects in one flat array — Personal (owned) + every Company Project where the caller is `company_admin` of that Company + every Company Project under any Business the caller has active `BusinessMembership` on. There is **no** server-side "list projects for company X" or "list projects for business Y" endpoint. The frontend must filter this one response client-side by `ownerType`/`companyId`/`businessId` to render a workspace-scoped project list. This is a real API shape, not a frontend limitation to design around — documented here so `Frontend_API_Contract_Map.md` and `Frontend_State_Architecture.md` do not silently assume a filtered endpoint exists.

## 3. Authentication

Backend contract (`backend/src/auth/auth.controller.ts`, `auth.service.ts`):

| Endpoint | Behavior |
|---|---|
| `POST /auth/register` | Creates user, returns `{accessToken, refreshToken, user: PublicUser}` |
| `POST /auth/login` | Same shape; `401` on bad credentials (identical message for wrong email or wrong password — enumeration-safe) |
| `POST /auth/refresh` | Body `{refreshToken}` → `{accessToken}` only. **No rotation** (ADR-026 deferred, confirmed in code comment) — the same refresh token stays valid indefinitely until logout/expiry |
| `POST /auth/logout` | Body `{refreshToken}` → revokes it server-side |
| `GET /auth/me` | `JwtAuthGuard`-protected → `PublicUser` |

`PublicUser` shape: `{id, name, email, emailVerified, avatar?, status, isSystemAdmin}`. **`isSystemAdmin` is present directly on `/auth/me`** — the frontend does not need a separate call to know System Admin status; it must never be cached past the current session/token refresh and never inferred from Company/Business role (verified: `User` schema keeps it fully independent of `CompanyMembership`/`BusinessMembership`, and the JWT payload itself is `{sub, tokenType}` only — no role/permission claims ever appear in the token, so the frontend cannot read authorization state out of the JWT even if it wanted to).

**Token storage.** Access token: short-lived (`JWT_ACCESS_EXPIRES_IN`, default `15m`), used as `Authorization: Bearer` on every guarded call. Refresh token: long-lived (default `30d`), used only against `POST /auth/refresh`. Recommendation: hold the access token in memory (module-level variable in the API layer, not `localStorage`) and the refresh token in `localStorage` (or an httpOnly cookie if the backend is later changed to set one — it currently is not; refresh token is returned in the JSON body only, so the frontend is the only place it can be held). This is a frontend implementation detail with no backend dependency; flagged as a recommendation, not a backend-verified requirement, since no ADR addresses frontend token storage.

## 4. Navigation Architecture

`GET /dashboard/context` (`NavigationContextService`) is the single source of truth for what the sidebar/workspace-switcher can show:

```
NavigationContextResponse {
  user: {id, name, email}
  personalWorkspaceAvailable: true   // always true, every authenticated user
  companies: [{
    id, name,
    role: string                     // caller's own CompanyRole, server-derived
    businesses: [{id, name}]         // only Businesses the caller can actually enter
  }]
}
```

The frontend renders a workspace switcher (Personal always present, one entry per `companies[]`, one sub-entry per `businesses[]`) directly off this response. It never computes membership/role itself and never shows a Business the caller cannot open (the backend already filters `businesses[]` to `company_admin`-sees-all / member-sees-own, so there is nothing left for the frontend to filter). This satisfies Phase 4/Phase 11's "no second authorization system" constraint directly — there is no candidate second system to build; one call answers navigation entirely.

`isSystemAdmin` (from `/auth/me`) independently gates the System Admin nav entry — it is not part of `/dashboard/context` at all (confirmed: `NavigationContextResponse` has no such field).

## 5. Dashboard UI → Actual Response Contracts

Four dashboard reads, all under `GET /dashboard/*`, all `JwtAuthGuard`-protected, each additionally gated per row below. Response field names below are copied verbatim from the actual TypeScript interfaces, not paraphrased:

| Route | Extra guard | Response shape |
|---|---|---|
| `GET /dashboard/personal` | none beyond JWT | `{user:{id,name,email}, projects:{total,draft,active,archived}, requirements:{total,draft,inProgress,completed,archived}, personalLibrary:{exists,itemCount}}` |
| `GET /dashboard/company/:companyId` | `CompanyMembershipGuard` | `{company:{id,name,status}, membership:{activeCount,invitedCount}, businesses:{total,active,archived}, projects:{total,draft,active,archived}, requirements:{total,draft,inProgress,completed,archived}}` |
| `GET /dashboard/company/:companyId/business/:businessId` | `CompanyMembershipGuard` + service-level `company_admin`-or-active-`BusinessMembership` check | same shape as above, **plus** `business:{id,name,status}` and `businessMembership:{activeCount}`; `projects`/`requirements` are Business-filtered instead of Company-wide |
| `GET /dashboard/system` | `SystemAdminGuard` | `{users:{total,active,suspended}, companies:{total,active,archived}, businesses:{total,active,archived}, projects:{total,draft,active,archived}, requirements:{total,draft,inProgress,completed,archived}, subscriptions:{total,active,cancelled,expired}}` |

No metric beyond these fields exists anywhere in the dashboard services — no revenue, no billing figures (`SystemDashboardResponse`'s own doc comment states this explicitly: "no billing/revenue figures — the Subscription schema has no such data to report"), no per-user activity feed, no time-series. The frontend UI must not invent chart types implying data the backend doesn't return (e.g., a trend line needs a time series the backend does not compute).

`personalLibrary.exists` can be `false` — dashboard reads never provision a Personal Library as a side effect (`PersonalDashboardService` deliberately does not call `getOrCreatePersonalLibrary()`). The frontend must handle `exists:false` as a normal empty-state, not an error, and the actual Personal Library is lazily created only by visiting `GET /libraries/personal` itself.

## 6. API Layer

One centralized module, `src/api/`, is the only place that knows endpoint paths, methods, and response shapes. No component performs `fetch`/`axios` directly.

```
src/api/
  client.ts            — base fetch wrapper: base URL, Authorization header injection,
                          401 → attempt one silent refresh → retry once → else force logout
  auth.ts               — register, login, refresh, logout, me
  navigation.ts         — dashboard/context
  dashboard.ts          — personal, company, business, system
  companies.ts          — CRUD + members + leave
  businesses.ts         — CRUD + memberships
  projects.ts           — CRUD + archive
  requirements.ts       — CRUD + archive + versions + restore
  builder.ts            — getContext, saveSelections
  libraries.ts          — accessible list, system, personal, company, items (CRUD/move/publish/archive)
  subscriptions.ts      — personal, company (read-only — see §11)
  export.ts             — exportLatest, exportVersion
  systemAdmin.ts        — status probe
```

Each module is a thin, typed wrapper: one exported function per backend endpoint, request/response types matching the actual DTOs/interfaces in `backend/src/**`. **No endpoint gets an `/api/v1` prefix and no route path is altered** — every path in `Frontend_API_Contract_Map.md` is copied character-for-character from the controller's `@Controller()`/method decorators. If ADR-029 is resolved later, exactly one constant (`API_BASE`) in `client.ts` changes; no service or component file changes.

Error handling is centralized in `client.ts`: every non-2xx response is normalized into one `ApiError { status, message, error? }` shape (Nest's default `HttpException` JSON body is `{statusCode, message, error}` — there is no custom exception filter in `main.ts`, confirmed by absence of any `ExceptionFilter` file in `backend/src`, so this is the actual, only error shape the backend ever returns). See §8 for how each status is surfaced.

## 7. State Management

Split by the state-ownership lens (external/internal/persistent), applied to a React app:

**Server state** — anything the backend owns: Users, Companies, Businesses, Memberships, Projects, Requirements, Requirement Versions, Libraries, Library Items, Dashboard reads, Subscriptions. Recommendation: **TanStack Query** (`@tanstack/react-query`). Justification: this backend is entirely REST/JSON with no real-time push (no websocket/SSE controller exists anywhere in `backend/src`), so a request/cache/invalidate library is the correct fit over a heavier real-time-capable store; TanStack Query's query-key-per-resource model maps directly onto the API layer's per-resource modules above, and its built-in loading/error/stale states directly satisfy Phase 12 without hand-rolled state machines per screen.

**Client/UI state** — never sent to or derived from the server: current workspace/context selection (Personal vs. `companyId` vs. `companyId+businessId` — see §4), sidebar collapsed/expanded, open modal/drawer, Library tree expand/collapse per node, Builder in-progress selection set (before `saveSelections` is called), list filters/search text, form field values before submit. Recommendation: local component state (`useState`/`useReducer`) for anything scoped to one screen; a small dedicated context (`WorkspaceContext`) for the one piece of state that is genuinely global and cross-cutting — the current workspace selection — since nearly every screen and every API call's implicit scope depends on it.

**Persistent client state** — survives reload, never touched by the server: the refresh token (§3), and optionally the last-selected workspace (a `localStorage` convenience so a reload doesn't dump the user back to a workspace picker) and Library tree expand/collapse state per Library (pure UX convenience, not correctness-bearing — the backend never depends on it).

No single global store holds all API data — this was evaluated and rejected: Requirement Versions, Library trees, and dashboard counts have very different fetch/cache/invalidate lifecycles (a version is immutable once created — cache forever; a dashboard count is cheap and should refetch on every visit; a Library tree node can be moved/archived by another user and should have a short stale time). A single undifferentiated store would force one caching policy onto all of them. See `Frontend_State_Architecture.md` for the full per-domain breakdown.

## 8. Error / Empty / Loading States

Verified against actual thrown exceptions across the read controllers/services (not the full spec's example list — only statuses actually observed in code are asserted as real):

| Status | Actually thrown where | Frontend treatment |
|---|---|---|
| `401 Unauthorized` | Missing/invalid/expired JWT (`JwtAuthGuard`); bad login credentials; invalid/revoked/expired refresh token | Global: attempt one silent refresh via `POST /auth/refresh`; on second failure, clear session and redirect to `/auth/login`. Login-form-specific 401s render inline, do not trigger the global redirect |
| `403 Forbidden` | `CompanyMembershipGuard`/`BusinessAccessGuard`/`ProjectAccessGuard`/`SystemAdminGuard`/`@CompanyRoles` role checks; `CompanyDashboardService.assertBusinessAccess` | Render a dedicated "you don't have access" panel, not a blank list — distinct from 404 so the user understands *why* nothing loaded |
| `404 Not Found` | Every IDOR boundary (`findRequirementInProject`, cross-project/cross-company/cross-business lookups all return `404`, deliberately identical wording to a genuinely nonexistent resource — this is intentional backend behavior, not a bug: the frontend must not try to distinguish "wrong tenant" from "doesn't exist" since the backend guarantees it cannot) | Standard "not found" empty state; never attempt to infer or display a more specific reason than the backend gives |
| `409 Conflict` | `ConflictException` on duplicate email registration; version-number retry exhaustion (`RequirementVersionsService.create`) | Inline error near the triggering action (e.g., register form email field; "try again" on version creation) — not a full-page error |
| `400 Bad Request` | The global `ValidationPipe` (`whitelist`, `transform`, `forbidNonWhitelisted`) rejects malformed/extra DTO fields with `400`, not `422` | Field-level validation error mapping where the response carries per-field messages (Nest's default `class-validator` message array); generic banner otherwise |
| `422 Unprocessable Entity` | **Not used anywhere** — grepped `backend/src` for `UnprocessableEntity`, zero matches | The spec's own error taxonomy lists 422 as a state to design for; actual backend behavior never emits it. Documented as a **genuinely unresolved-by-absence** item: design the empty/error-state component to handle it generically (folds into the 400 case) rather than building dead-code branches for a status the API never returns. Not invented as a "future" contract — simply not present. |

Loading and empty states are TanStack Query's `isLoading`/`data.length === 0` per query, rendered per-screen (skeleton on load, empty-state illustration/message on zero results) — no separate state machine needed given the query library handles the loading/error/success triad already.

## 9. Authorization UX

The frontend has exactly four authorization inputs, all backend-sourced, none re-derived:

1. `PublicUser.isSystemAdmin` (from `/auth/me`)
2. `NavigationCompanyEntry.role` (from `/dashboard/context`, per Company)
3. Presence/absence of a Business entry inside a Company's `businesses[]` (implies active `BusinessMembership` or `company_admin`, from `/dashboard/context`)
4. Any `403`/`404` a specific API call returns (the ultimate authority — UI-level hiding is a convenience, not the enforcement boundary)

No second permission matrix, no `resource.action` table client-side, no re-implementation of the nine security invariants documented in `Module_57_Permission_Matrix_and_Authorization_Policy.md` — that matrix stays backend-only. The frontend's job is narrower: hide actions the four inputs above already say are unavailable (e.g., hide "Invite Member" unless `role === 'company_admin'`), and gracefully render whatever `403`/`404` comes back on the rare case a hidden action is somehow still reached (stale cache, direct URL entry) — the backend remains authoritative per Phase 11's own instruction, this is UX polish only.

`BUSINESS_ADMIN` is confirmed (via `Module_57` and re-verified in `business-memberships.controller.ts`) to carry **no additional resource authority over BA_MEMBER** — grant/revoke/role-change on `BusinessMembership` is `company_admin`-only, not `business_admin`-eligible. The frontend must not build a "Business Admin can manage Business members" UI affordance — it would hit `403` on every attempt. This is an actual, verified backend behavior, not a frontend guess.

## 10. Requirement Builder UX

Grounded directly in `RequirementBuilderController`/`RequirementBuilderService`:

```
GET  .../requirements/:id/builder            → BuilderContextResponse {requirement, currentSnapshot, accessibleLibraries}
POST .../requirements/:id/builder/selections → BuildRequirementVersionDto → RequirementVersionResponse (= new version)
```

`BuildRequirementVersionDto`:
```
{
  selections: [{libraryItemId}],   // bare ids only — Feature/Flow items
  customContent?: {...},            // free-form BA edits, passed through verbatim
  templateItemId: string,           // required, Mongo id
  generationRuleItemId: string,     // required, Mongo id
}
```

Flow the UI must present, matching what the backend actually does with this payload — no rendering logic client-side:

```
Open Requirement
   ↓
GET .../builder  → shows accessibleLibraries (from GET /libraries, i.e. system + personal + every Company Library the caller belongs to)
   ↓
Navigate recursive tree per Library (GET /libraries/:id/items, GET .../items/:itemId/children)
   ↓
Select Feature/Flow items only — the backend rejects (409 Conflict) any non-Feature/Flow libraryItemId
   at POST time; duplicate ids in one submission are rejected with 400 before any DB write
   ↓
Selection summary — client-side only until submit; nothing is persisted mid-selection
   ↓
Choose one Template item + one GenerationRule item (both required, both resolved server-side)
   ↓
POST .../builder/selections
   ↓
Backend resolves every id (LibraryAccessGuard's own rule per item), computes renderedOutput via
   RenderingService (Module 46) — the frontend NEVER computes or previews rendered content itself
   ↓
Response = new RequirementVersion, including renderedOutput/templateSnapshot/generationSnapshot
   ↓
Display generated output; append to Version History (GET .../versions)
```

Critical UX implication: **there is no "preview before save" endpoint.** `saveSelections` is the only way to see rendered output, and every call creates a new immutable `RequirementVersion` (confirmed: `RequirementsService.createVersion`/`restoreVersion` are the only two ways `currentVersionId` changes, and neither has a dry-run mode). The Builder UI must make this explicit to the BA — e.g., a "Build Version" action that is clearly understood as creating permanent history, not a live preview — since every click is a real, persisted, numbered version. This is a genuine UX-architecture consequence of verified backend behavior, not a stylistic choice.

Version Restore (`POST .../versions/:versionNumber/restore`) creates a **new** version copying a historical one verbatim — it does not "revert" in place and does not touch `Requirement.status` (confirmed unchanged per Module 56 §10). The Version History UI must show Restore as "create a new version from this snapshot," not "roll back."

## 11. Subscription UI

Both subscription endpoints are strictly read-only (`SubscriptionsController` has no `POST`/`PATCH`/`DELETE` at all — confirmed by direct read). The frontend must not present any "Change Plan," "Cancel," "Upgrade," or "Manage Billing" affordance — there is no backend endpoint for any of it (Module 55/58/59 all independently confirm this; re-verified here against the controller directly, not taken on their word). `Subscription.plan` is a free-form string (no enum, no catalog) — render it as opaque text, not as a selectable/known value. `docs/modules/Module_59_...md` §D1-D8 (plan catalog, pricing, mutation authority, expiry/renewal, billing) remain UNDEFINED backend decisions; the Subscription screen is display-only for MVP by necessity, not by frontend choice.

## 12. UI Design Direction

No existing frontend design system, component library, or style guide was found anywhere in the repository (`find . -iname "*.css" -o -iname "tailwind.config*" -o -iname "*.figma*"` — none, and no `frontend/`/`ui/`/`design/` directory predates this module). This is a from-scratch proposal.

Recommended direction: a clean, information-dense SaaS admin aesthetic (closer to Linear/Notion than a marketing site) — appropriate for a BA doing structured, repetitive selection work across a deep tree, not a consumer app. Concretely:

- **Layout**: persistent left sidebar (workspace switcher at top, section nav below, collapsible) + top bar (breadcrumb showing current workspace/context, user menu). Content area is the only part that scrolls.
- **Workspace switcher**: dropdown at the top of the sidebar, driven directly by `/dashboard/context` (Personal, then each Company with its Businesses nested one level in).
- **Tree component**: the single most load-bearing component in the product — used for the Library browser, the Builder's Library selection step, and any future System Library admin view. Must support lazy child-loading (matches `GET .../items/:itemId/children` being a separate call, not an eagerly-nested response), explicit checkbox selection distinct from expand/collapse (per the corpus's own Parent-Selection-Does-Not-Select-Children rule — the checkbox and the disclosure triangle must be visually and behaviorally separate controls), and a breadcrumb/path trail per node (the backend preserves selection hierarchy context — Module 45 — so the UI should too).
- **Status badges**: small set, directly from schema enums — Project (`draft`/`active`/`archived`), Requirement (`draft`/`in_progress`/`completed`/`archived` — render `in_progress`/`completed` even though nothing currently sets them via any transition UI, since `UpdateRequirementDto` doesn't expose status and Module 56 confirms no transition endpoint exists; they are visible but not interactively settable in MVP), LibraryItem (`draft`/`published`/`archived`), Company/Business (`active`/`archived`).
- **Forms**: Project Brief and Library Item forms are the two longest forms in the product — multi-section within one form, not multi-step wizards, since the backend accepts the whole DTO in one call.
- **Tables**: member lists, project lists, version history — standard data table, no virtualization needed at MVP data volumes (no pagination exists on any list endpoint read during this module — `list()`/`findMine()`/`listForCompany()` etc. all return full arrays, unbounded; flagged as a scaling note, not an MVP blocker).
- **Modals vs. drawers**: modals for short, single-field confirmations (archive, leave, revoke); drawers for anything showing a full record (Library item detail/edit, member invite form).
- Do not over-design for v1 — no theming system, no dark mode requirement stated anywhere in the corpus, no animation library. A working, consistent, accessible component set beats a polished but slow-to-build one for MVP.

## 13. Frontend Technology Recommendation

No frontend technology is fixed anywhere in the repository (no `frontend/package.json`, no build config, no CI step referencing a frontend framework — confirmed by directory listing). Recommendation:

| Concern | Choice | Why |
|---|---|---|
| Framework | React 18 + TypeScript | Matches the backend's own TypeScript discipline; largest ecosystem for the tree/table/form-heavy UI this product needs |
| Build tool | Vite | Fast dev server, native TS/JSX, no framework lock-in beyond React itself |
| Routing | React Router v6 | Nested routes map directly onto the workspace/context route tree in `Frontend_Route_Map.md`; supports the loader/action patterns TanStack Query integrates with cleanly |
| Server state | TanStack Query | See §7 |
| Client/UI state | React Context (workspace) + local `useState`/`useReducer` | See §7 — no Redux/Zustand/Jotai needed; the app has one genuinely global piece of client state |
| Forms | React Hook Form | Uncontrolled-by-default performance fits the longer forms (Project Brief, Library Item); integrates with any validation library |
| Validation | Zod, with a schema per DTO mirrored from the backend's `class-validator` DTOs | Keeps frontend validation rules traceable 1:1 to the actual backend DTO fields (e.g. `BuildRequirementVersionDto` requires `templateItemId`/`generationRuleItemId` as Mongo ids — the Zod schema should assert exactly that, not a looser rule) |
| UI components | Headless (Radix UI primitives) + hand-styled, OR a pre-styled kit (shadcn/ui, which is Radix + Tailwind) | Avoids building modal/dropdown/tree-primitive accessibility from scratch; shadcn/ui specifically is copy-in (not an npm dependency lock-in), which keeps the component layer fully owned and editable |
| Styling | Tailwind CSS | Pairs naturally with shadcn/ui; avoids a separate CSS architecture decision for a team this size |

This is a recommendation for the next module to install and scaffold — no package was installed, no config file was written, per this module's own constraints.

## 14. Judgment Calls Made In This Module

1. **Workspace-prefixed route scheme** (`Frontend_Route_Map.md`) chosen over a flat backend-mirroring scheme specifically to satisfy Phase 8's "Personal vs Company vs Business context should be understandable from the UI" instruction — not stated anywhere in the backend corpus, a frontend-only UX decision.
2. **TanStack Query + React Context** over a heavier global store (Redux/Zustand) — justified in §7 by the absence of any real-time/push mechanism in the backend and the small size of genuinely global client state.
3. **`GET /projects` must be filtered client-side per workspace** — not a judgment call so much as a direct, verified consequence of the actual endpoint shape (§2); flagged prominently since it is easy to design around incorrectly (assuming a scoped list endpoint that does not exist).
4. **No preview-before-save Builder step** — direct consequence of `saveSelections` being the only rendering trigger; the UX must communicate "this creates a version," not imply a cheap preview.
5. **shadcn/ui + Tailwind recommendation** is the one area with genuine equally-valid alternatives (e.g., MUI, Ant Design) — called out as a recommendation, not a decision, since no source in the corpus constrains component-library choice at all.

## 15. Genuinely Unresolved Frontend Decisions

These are not resolved here, per this module's own "report, don't guess" rule:

- **API namespace timing (D10, Module 59)** — if `/api/v1` is adopted later, every path in `Frontend_API_Contract_Map.md` needs a one-line `API_BASE` change (already isolated to `client.ts`, §6) — but *when* that happens relative to frontend build start is a product/sequencing call this module cannot make.
- **Token storage mechanism** (§3) — recommended, not mandated by any backend contract; the backend returns tokens in a JSON body only and expresses no opinion on client storage.
- **Pagination** — no list endpoint in the current backend paginates. Whether the frontend should pre-build pagination UI against a contract that doesn't exist yet, or ship unpaginated tables and revisit later, is a product/perf call, not a code fact — recommend the latter, flagged as a recommendation.
- **Subscription screen's ultimate fate** — entirely dependent on Module 59 D1-D8 (plan catalog, mutation authority, billing), all UNDEFINED. The read-only screen described in §11 is the only thing buildable today; anything beyond it needs those product decisions first.
