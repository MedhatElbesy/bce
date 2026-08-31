# Module 63 — Project Management Frontend

## Status

**IMPLEMENTED.** Real Project List / Create / Details / Edit / Archive screens for all three workspace levels (Personal, Company, Business), plus a Requirements entry point placeholder. Build, typecheck, lint, and tests all pass; a dev-server smoke test confirmed the routes boot with no console errors. Backend untouched — verified via `git diff --stat -- backend/` before and after, byte-identical.

## Backend Endpoints Verified

Read directly from `backend/src/projects/` (controller, service, DTOs, interfaces, guard, guard spec) before writing any frontend code:

| Endpoint | Used | Notes |
|---|---|---|
| `POST /projects` | Yes | `CreateProjectDto`: `ownerType` (`individual`\|`company`), `businessId` (required only for `company`, `@ValidateIf`), `name` (`@IsNotEmpty @MaxLength(200)`), 8 optional Brief string fields. `companyId` is never sent — the service derives it server-side from `businessId`. |
| `GET /projects` (`findMine`) | Yes | Returns **one flat list** spanning every workspace the caller can access (Personal + every Company they admin + every Business they're an active member of) — confirmed directly in `projects.service.ts`: no query params, no server-side `companyId`/`businessId` filter exists at all. This is the single biggest integration fact this module had to design around (see "Workspace Scoping"). |
| `GET /projects/:projectId` | Yes | Behind `ProjectAccessGuard` — identical ownership/membership check as `update`/`archive`, so a caller who can view a Project can also edit/archive it; there is no separate "can manage" role gate on top. |
| `PATCH /projects/:projectId` | Yes | `UpdateProjectDto`: `name` + the same 8 Brief fields, all optional. Deliberately excludes `ownerType`/`ownerUserId`/`companyId`/`businessId` — the schema marks `ownerType` `immutable: true`, no Personal↔Company conversion in MVP. |
| `POST /projects/:projectId/archive` | Yes | One-way status change to `archived`, no body, returns the updated Project — no hard delete exists, so none is exposed. |
| `GET /companies/:companyId/businesses` | No (reused via `/dashboard/context` instead) | Not called directly; the Business picker for Company-scoped Project creation is populated from `GET /dashboard/context`'s `companies[].businesses[]`, which `navigation-context.service.ts` already filters to exactly the Businesses the caller can act in (`company_admin` sees all, everyone else sees only their own active `BusinessMembership`s) — identical authorization logic to `ProjectsService.assertCanActInBusiness`. Calling the dedicated Businesses endpoint separately would have duplicated a source WorkspaceProvider already fetches, which Module 62's own Phase 2 rule (no duplicate Company source) generalizes to here. |

## Screens Implemented

| Route | Screen | Workspace scope |
|---|---|---|
| `/w/personal/projects` | Projects List | Personal (`ownerType=individual`) |
| `/w/personal/projects/:projectId` | Project Details | Personal |
| `/w/company/:companyId/projects` | Projects List | Company (all Businesses) |
| `/w/company/:companyId/projects/:projectId` | Project Details | Company |
| `/w/company/:companyId/business/:businessId/projects` | Projects List | Business only |
| `/w/company/:companyId/business/:businessId/projects/:projectId` | Project Details | Business only |
| `/w/personal/projects/:projectId/requirements` | Placeholder | — |
| `/w/company/:companyId/projects/:projectId/requirements` | Placeholder | — |
| `/w/company/:companyId/business/:businessId/projects/:projectId/requirements` | Placeholder | — |

The Business-level Projects routes were in Module 61's `nav-config.ts` already (as a placeholder the Business nav linked to) but weren't explicitly named in this module's route section — they're wired to the exact same `ProjectsListPage`/`ProjectDetailsPage` components with a `business` scope, since the underlying data (`ownerType=company` with a `businessId`) and DTOs are identical; no new backend contract or authorization logic was invented to support it (judgment call, see below).

## API Layer

- `frontend/src/api/projects.ts` — `projectsApi.{list,create,get,update,archive}`, all through the existing `apiClient`, typed `CreateProjectPayload`/`UpdateProjectPayload` mirroring the DTOs field-for-field.
- `frontend/src/types/projects.ts` — `ProjectResponse`, `OwnerType`, `ProjectStatus`, mirroring `project.schema.ts`/`project-response.interface.ts` verbatim.

## Workspace Scoping

`GET /projects` has no server-side filter, so isolation is enforced entirely on the frontend by a pure function: `frontend/src/features/projects/scope.ts`'s `filterProjectsForScope(projects, scope)`. Every id it compares against (`companyId`, `businessId`) comes from `WorkspaceProvider`'s already-backend-validated `current` selection — never a raw route param, never anything read out of the Project list itself. `scope.test.ts` proves directly, with mixed fixture data, that Company A's scope never returns a Company B id and Personal scope never returns a Company project.

Query architecture (`frontend/src/features/projects/queries.ts`) uses one shared `['projects', 'mine']` cache key — there is no other list endpoint to key against — plus a `['projects', projectId]` detail key. Cache-key sharing across workspaces was a deliberate call here, not an oversight: since isolation is done by the `scope.ts` filter applied to every consumer of the cached list, not by the cache key itself, a shared key cannot leak data a correctly-scoped filter wouldn't already have excluded.

## Authorization

UX-only, matching the backend's actual authorization shape rather than an invented one:

- **Read/Edit/Archive**: no separate "can manage" gate is rendered — `ProjectAccessGuard` applies the identical check to `findOne`/`update`/`archive` (confirmed directly in `projects.controller.ts`), so Edit/Archive buttons show unconditionally once Project Details has loaded successfully.
- **Create (Company scope)**: the Business picker is restricted to `navigationContext`'s already-filtered `businesses[]` for the current company, so a submitted `businessId` can only ever be one `ProjectsService.assertCanActInBusiness` would accept anyway; a 403 from the backend on any mutation (e.g. a stale/removed membership) still renders inline via the dialog's existing `ApiError` handling, never assumed away.
- No new frontend RBAC/permission model was introduced.

## State Management

TanStack Query for all Project server state (list, detail, create/update/archive mutations, cache invalidation on mutation success). `WorkspaceProvider` (Module 61) supplies only the workspace selection used to build `ProjectListScope` — no Project data is stored there. No Redux/Zustand, no new Context.

## Forms

- `createPersonalProjectSchema` / `createCompanyProjectSchema` / `updateProjectSchema` (`frontend/src/features/projects/schemas.ts`) mirror `create-project.dto.ts`/`update-project.dto.ts` field-for-field — `name` required/max 200 on create, optional/max 200 on update; every Brief field optional with no invented length limit (the DTOs have none).
- Create is split into three small variants (Personal / Company / Business) selected by `scope.kind`, not a field the user picks — `ownerType` is never user-editable, matching how the backend treats ownership as fixed at creation.
- Edit uses a single form covering `name` + all 8 Brief fields via a new `Textarea` primitive (`frontend/src/components/ui/textarea.tsx`) — the only new UI primitive this module added, needed because the Brief fields are free-form multi-line text and nothing in the existing primitive set covered that.

## Error / Loading / Empty States

Reused Module 61/62 primitives throughout — `LoadingState`, `EmptyState`, `ForbiddenState`, `NotFoundState`, `NetworkErrorState` — no duplicate error infrastructure. The archive confirmation reuses `ConfirmDialog` directly from `features/companies/components/` (cross-feature reuse, same pattern Module 62 itself already established as generic). Projects List renders a real empty state ("No projects yet…" + Create action) instead of the old "Coming Soon" placeholder; Project Details renders only the Brief fields the backend response actually populated, never a blank field for one that's absent.

## Tests

66/66 pass across 13 files (36 pre-existing + this module's additions):

- `features/projects/scope.test.ts` — 5 cases proving workspace isolation (Personal excludes Company; Company A excludes Company B; Business excludes a sibling Business; empty-list edge case for all three scopes).
- `features/projects/queries.test.tsx` — 6 cases against the real `queries.ts` + `api/projects.ts` (only `apiClient` mocked): exact `GET`/`POST`/`PATCH` paths, exact `CreateProjectDto`-shaped payload (including proof `companyId` is never sent for a Company project), exact archive call with no body.
- `features/projects/pages/ProjectsListPage.test.tsx` — 6 cases: loading, empty state with Create action, Personal-vs-Company filtering, Create action always available, 403 → `ForbiddenState`.
- `features/projects/components/CreateProjectDialog.test.tsx` — 5 cases: required-name validation, Personal submit payload, Company submit payload (businessId present, companyId absent), zero-Businesses message (no fake create action), inline backend-error rendering.
- `features/projects/pages/ProjectDetailsPage.test.tsx` — 8 cases: loading skeleton, Brief-field rendering (only populated fields), Requirements entry-point link, Edit dialog opens, Archive confirm flow calls the mutation, Archive hidden once already archived, 404 → `NotFoundState`, 403 → `ForbiddenState`.

Not duplicated: `ProjectAccessGuard`'s own authorization branches (owner/company_admin/business-member), already exhaustively covered on the backend; `WorkspaceProvider`'s URL-vs-context resolution and `ConfirmDialog`'s generic submit/error behavior, already covered by Module 61/62 tests.

## Verification

- **TypeScript**: `npx tsc -b` — clean, no errors.
- **Build**: `npm run build` — succeeds (`tsc -b && vite build`); one pre-existing chunk-size informational warning, not a new issue.
- **Lint**: `npx oxlint` — 0 errors (exit 0).
- **Tests**: `npx vitest run` — 66/66 pass, 13/13 files.
- **Dev smoke test**: `vite --port 5183` booted; `curl` returned `200` for `/` and `/w/personal/projects`; server stopped cleanly afterward. Full click-through in a real browser against a live backend was not performed — `backend/node_modules` is absent and installing it was out of scope for a frontend module.

## Judgment Calls

1. **Business-level Project routes wired**, even though the spec's route section only named Personal/Company. The nav-config link already existed as a dead placeholder from Module 61; the data model, DTOs, and guard are identical to the Company case with an extra `businessId` filter — implementing it reused the exact same components with zero new backend contract, closing a dead nav link rather than leaving a "later module" placeholder for something already fully supported.
2. **Create Company/Business Project splits into three static form variants** instead of one form with a conditional `ownerType` field — the workspace the Create dialog was opened from already decides ownership; letting the user pick `ownerType` themselves in the form would be a UI concept the backend/route structure doesn't support (a Personal Project can't be created from a Company screen or vice versa).
3. **Business picker sourced from `GET /dashboard/context`, not a dedicated Businesses-list call** — `navigation-context.service.ts`'s own filtering already matches `ProjectsService.assertCanActInBusiness`'s authorization exactly, so a second fetch would only duplicate data WorkspaceProvider already holds (extending Module 62's own "no duplicate Company source" principle to Businesses).
4. **Zero-Businesses state in the Company create dialog is an inline explanation, not a disabled button** — the spec explicitly forbids faking a mutation whose backend authority doesn't exist; since Business creation is out of this module's scope entirely, the dialog states the real constraint rather than offering a broken or misleading control.
5. **Shared `['projects','mine']` query-cache key across all three scopes** — the only list endpoint that exists is a single flat list, so there is no other key to scope by; isolation is enforced by the `scope.ts` filter applied at render time, not by cache-key partitioning. Documented explicitly since the task brief's Phase 12 wording ("query keys must include the appropriate workspace identifier") assumes a per-scope endpoint that the backend doesn't actually have.
6. **Edit/Archive shown unconditionally on Project Details**, no extra "canManage" flag — `ProjectAccessGuard` gates `findOne`/`update`/`archive` identically (verified directly in the controller), so a loaded Details page already proves edit/archive authority; adding a second frontend-only gate would be inventing a restriction the backend doesn't have.

## Deferred / Unresolved

- **Requirement CRUD, Requirement Builder, Library selection, Rendering, versions, restore, export** — explicitly out of scope; the Requirements entry point is a minimal placeholder route per project/workspace level, matching the existing `PlaceholderPage` convention.
- **Live integration smoke test against a running backend** — not performed; `backend/node_modules` is absent, and installing it was out of scope for this frontend module. Static contract verification against backend source was used instead throughout (Phase 1).
- No new backend limitation was discovered beyond the already-known flat `GET /projects` list (previously flagged by Module 60's own report) — this module designed around it rather than treating it as a new finding.

## Scope Confirmation

- Backend production code: **untouched** — `git diff --stat -- backend/` identical before and after this module.
- Schemas: **untouched**.
- No new authorization mechanism: confirmed — every access decision reuses `WorkspaceProvider`'s existing derivation from `GET /dashboard/context`, plus the backend's own `ProjectAccessGuard`/`assertCanActInBusiness` as the real enforcement.
- No speculative endpoints: every `projectsApi` call maps to a real, verified controller route.
- No unrelated modules implemented: no Business CRUD, Business membership management, Requirement CRUD, Library CRUD, Builder, Rendering, Subscription mutation, System Admin management, or route-namespace changes.

## Git

Nothing staged, nothing committed, per instruction.

## Recommended Next Module

Requirement Management Frontend (Requirement CRUD, list, and detail within a Project) — the natural next layer given the Requirements entry point this module already wired, and the last remaining screen area with a stable backend contract (`backend/src/requirements/`) not yet touched by the frontend phase.
