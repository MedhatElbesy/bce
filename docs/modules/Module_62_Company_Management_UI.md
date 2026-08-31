# Module 62 — Company Management UI

## Status

**Implemented.** Company Dashboard (Overview) and Company Members screens are real, working code integrated into the Module 61 shell. TypeScript, build, lint, and the full test suite (36/36) pass. No backend code, schema, or route was touched.

## Backend Endpoints Verified

Read directly from `backend/src/companies/`, `backend/src/company-memberships/`, and `backend/src/dashboard/` before writing any frontend code — not assumed from `docs/frontend/Frontend_API_Contract_Map.md` (that document was re-verified against source, not trusted).

| Endpoint | Guard | Used in this module | Notes |
|---|---|---|---|
| `POST /companies` | `JwtAuthGuard` | Yes | Create Company (dialog in `WorkspaceSwitcher`) |
| `GET /companies` (findMine) | `JwtAuthGuard` | **No, intentionally** | Duplicates `GET /dashboard/context`, which already drives the switcher — Phase 2 forbids a second Company source |
| `GET /companies/:companyId` | `CompanyMembershipGuard` | Yes | Company Dashboard header (name/description/logo/status) |
| `PATCH /companies/:companyId` | `CompanyMembershipGuard` + `@CompanyRoles(COMPANY_ADMIN)` | Yes | Edit Company dialog |
| `POST /companies/:companyId/archive` | `CompanyMembershipGuard` + `@CompanyRoles(COMPANY_ADMIN)` | Yes | Archive action on Company Dashboard |
| `POST /companies/:companyId/leave` | `CompanyMembershipGuard` | Yes | Leave action, any active member |
| `GET /companies/:companyId/members` | `CompanyMembershipGuard` | Yes | Members list |
| `POST /companies/:companyId/members/invite` | `CompanyMembershipGuard` + `@CompanyRoles(COMPANY_ADMIN)` | Yes | Invite dialog |
| `PATCH /companies/:companyId/members/:userId/role` | `CompanyMembershipGuard` + `@CompanyRoles(COMPANY_ADMIN)` | Yes | Role-change action (row dropdown) |
| `DELETE /companies/:companyId/members/:userId` | `CompanyMembershipGuard` + `@CompanyRoles(COMPANY_ADMIN)` | Yes | Remove action (row dropdown) |
| `POST /companies/:companyId/members/accept` | `JwtAuthGuard` only | **No, intentionally** | Activates an `invited`→`active` membership. `GET /dashboard/context` (and so `WorkspaceProvider`) only ever lists **active** memberships — an invited user has no route in this module's scope from which they could reach this call. It belongs to a Personal-workspace "pending invitations" surface, which is a different module. See Deferred/Unresolved. |
| `GET /dashboard/company/:companyId` | `CompanyMembershipGuard` | Yes | Membership/business/project/requirement counts on Company Dashboard |

## Screens Implemented

- **Company Dashboard** — `/w/company/:companyId` (replaces the Module 61 placeholder; route unchanged). Name/description/status header, Edit action (Company Admin only), stat cards for members/businesses/projects/requirements from `GET /dashboard/company/:companyId`, Archive action (Company Admin only, active companies only), Leave action (any member).
- **Company Members** — `/w/company/:companyId/members` (replaces the Module 61 placeholder; route unchanged). Member list with avatar/name/email/role/status, Invite action (Company Admin only), per-row role-change and remove actions (Company Admin only, hidden on the caller's own row).
- **Create Company** — not a route; a dialog reachable from the existing `WorkspaceSwitcher`'s dropdown (`POST /companies`). Added because zero UI path to create a Company existed anywhere before this module, and `Frontend_API_Contract_Map.md`/Phase 9 both treat Company create as in-scope when a real endpoint exists — it does.

Businesses/Projects/Library/Subscription remain the Module 61 placeholders, untouched (Phase 5/19).

## API Layer

- `frontend/src/api/companies.ts` — `companiesApi` (create/get/update/archive/leave/getDashboard) and `companyMembersApi` (list/invite/updateRole/remove). Every call goes through the existing `apiClient`; no component calls `fetch()` directly.
- `frontend/src/types/companies.ts` — `CompanyResponse`, `CompanyMembershipResponse`, `CompanyMemberResponse`, `CompanyDashboardResponse`, mirrored field-for-field from the backend interfaces/schemas read in Phase 1.

## Authorization

Frontend authorization is UX-only. `canManage` (gates Edit/Archive/Invite/role-change/remove buttons) is `current.role === 'company_admin'`, read from `WorkspaceProvider`'s `current` — itself derived from `GET /dashboard/context`, never from the URL or a decoded JWT. Every gated action still hits a `CompanyMembershipGuard` + `@CompanyRoles(COMPANY_ADMIN)`-protected endpoint server-side regardless of what the UI shows; a stale/wrong client-side gate degrades to a toast'd `ApiError`, not a security hole. No new authorization mechanism, permission matrix, or role system was introduced.

## State Management

- Server state: TanStack Query exclusively, in `frontend/src/features/companies/queries.ts`. Query keys are `['companies', companyId]`, `['companies', companyId, 'dashboard']`, `['companies', companyId, 'members']` — every key includes `companyId`, so no cache entry can leak across a workspace switch. Mutations that change a Company's name or membership invalidate `['navigation', 'context']` too, since the switcher/sidebar label is sourced from that query, not duplicated.
- Client/UI state: local `useState` for dialog open/closed and the "remove this member" confirm target — nothing Company-specific was added to `WorkspaceProvider`, per Phase 9 of Module 61 and this module's own Phase 2/8.

## Forms

`frontend/src/features/companies/schemas.ts` — Zod schemas traced 1:1 to the backend DTOs read in Phase 1:
- `createCompanySchema`/`updateCompanySchema` mirror `create-company.dto.ts`/`update-company.dto.ts`: `name` required + `MaxLength(200)` on create (reused for edit too, since a Company can never legitimately have an empty name), `description`/`logo` optional with no length rule — none invented.
- `inviteMemberSchema` mirrors `invite-member.dto.ts`: `email` must be a valid address; `role` is a fixed two-value enum matching `CompanyRole`.

Role-change and remove are single-click actions on an already-known enum value, not free-text forms — no schema needed for those.

## Error / Loading / Empty States

Every screen reuses the Module 61 primitives exclusively — no duplicate error components:
- Loading: `LoadingState`.
- Empty: `EmptyState` ("No members yet") on the Members list.
- 403 / 404 / network: `ForbiddenState` / `NotFoundState` / `NetworkErrorState`, keyed off `ApiError.isForbidden` / `isNotFound` / a thrown `NetworkError`.
- 409 and other write failures (role-change last-admin guard, invite conflict, leave-as-last-admin): surfaced inline via a form error banner (`CompanyFormDialog`, `InviteMemberDialog`) or a toast (`MembersPage`, `CompanyDashboardPage`) using the real `ApiError.message` from the backend — no message is invented client-side.

## Tests

`npx vitest run`: **36/36 pass** (22 pre-existing from Module 61 + 14 new).

New test files:
- `frontend/src/features/companies/pages/CompanyDashboardPage.test.tsx` (5): loading state, successful render of name/description/stats, Edit/Archive hidden when `canManage=false` (Leave still shown), `ForbiddenState` on 403, `NotFoundState` on 404.
- `frontend/src/features/companies/pages/MembersPage.test.tsx` (6): loading state, member rows render name/email/role/status, row actions hidden on the caller's own membership, all management actions hidden when `canManage=false`, `EmptyState` on zero members, `ForbiddenState` on 403.
- `frontend/src/features/companies/components/InviteMemberDialog.test.tsx` (3): client-side email validation blocks submission before any backend call, successful submit sends `{email, role}` and closes the dialog, a backend 409 conflict renders inline instead of closing.

## Verification

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc -b` | Clean, 0 errors |
| Build | `npm run build` | Succeeds (`vite build`); pre-existing >500kB single-chunk warning, unrelated to this module |
| Lint | `npx oxlint` | 0 errors, exit 0 |
| Tests | `npx vitest run` | 36/36 pass |
| Dev smoke test | `npm run dev` (port 5183) + `curl localhost:5183/` | `HTTP 200`, correct `index.html` returned; server stopped cleanly afterward |

`backend/node_modules` was not installed — not required for a frontend-only module; backend contracts were verified by static reading of source.

## Judgment Calls

1. **Company Dashboard content = `GET /companies/:companyId` + `GET /dashboard/company/:companyId`, not just the smaller endpoint.** Module 61's own `nav-config.ts` already labels this route "Dashboard" (not "Overview"), and `GET /dashboard/company/:companyId` is the real, already-implemented endpoint built for exactly this screen — using only the thinner Company endpoint would under-serve a route already named and positioned as a dashboard.
2. **Row actions (role-change, remove) hidden on the caller's own membership row**, even for a Company Admin. Managing your own membership from the members table would duplicate the dedicated "Leave company" action and risks a Company Admin locking themselves out mid-edit. Not stated in the backend (which permits it), but kept as one entry point per operation.
3. **Added a "Create Company" dialog to `WorkspaceSwitcher`**, even though the spec's phases don't name it explicitly. `POST /companies` is a real, fully-implemented endpoint, and before this module there was no way to create a Company anywhere in the UI — Phase 9 conditions form implementation on "if supported by real backend endpoints," which this is.
4. **Role-change is a single dropdown action, not a form.** `UpdateMemberRoleDto` is a bare `{role}` enum with no free text — a Zod schema/RHF form would add ceremony with no validation to perform.
5. **Reused `createCompanySchema`'s stricter `name` rule for the Edit dialog too**, rather than writing a second near-identical schema — `update-company.dto.ts`'s `name` is optional only because PATCH omits unchanged fields, not because an empty name is ever valid.

## Deferred / Unresolved

- **`POST /companies/:companyId/members/accept`** — real endpoint, not used. It only makes sense for a user whose membership is `invited`, and `GET /dashboard/context` — the only source `WorkspaceProvider` trusts — never lists a Company for such a user, so no route in this module's scope can reach them. Belongs on a Personal-workspace "pending invitations" surface, not Company Management UI.
- **`GET /companies` (findMine)** — real endpoint, deliberately unused; would duplicate the switcher's existing Company source.
- Company Settings (`Frontend_Screen_Inventory.md`'s separate P1 screen) was folded into the Dashboard's Edit dialog rather than built as its own route — the actual Module 61 router has no `/settings` path, and the two screens would show/edit the identical three fields.
- Business count shown on the Dashboard comes straight from `dashboard.businesses.total` (real field) — no independent count was computed.

## Scope Confirmation

- **Backend untouched.** No file under `backend/` was created, edited, or deleted by this module. `git status --short backend/` and `git diff --stat backend/` were checked before finishing; every backend delta present predates this module (module-38-through-59 era work already uncommitted at session start).
- **Schemas untouched.** No Mongoose schema, DTO, or interface file was modified.
- **No new authorization mechanism.** `canManage` reads the existing `WorkspaceProvider`/`GET /dashboard/context` role string; no permission matrix, RBAC library, or client-side role system was added.
- **No speculative endpoints.** Every `apiClient` call in `frontend/src/api/companies.ts` corresponds to a controller method read directly from `backend/src/companies/companies.controller.ts` and `backend/src/company-memberships/company-memberships.controller.ts` in Phase 1.
- **No unrelated modules implemented.** Business CRUD, Business memberships, Project/Requirement/Library CRUD, the Requirement Builder, Rendering UI, Subscription mutation, System Admin management, Personal Library sharing, API namespace migration (`/api/v1`), and refresh-token rotation were not touched.

## Files Created

- `frontend/src/types/companies.ts`
- `frontend/src/api/companies.ts`
- `frontend/src/features/companies/schemas.ts`
- `frontend/src/features/companies/queries.ts`
- `frontend/src/features/companies/components/CompanyFormDialog.tsx`
- `frontend/src/features/companies/components/ConfirmDialog.tsx`
- `frontend/src/features/companies/components/InviteMemberDialog.tsx`
- `frontend/src/features/companies/components/InviteMemberDialog.test.tsx`
- `frontend/src/features/companies/components/MemberRow.tsx`
- `frontend/src/features/companies/pages/CompanyDashboardPage.tsx`
- `frontend/src/features/companies/pages/CompanyDashboardPage.test.tsx`
- `frontend/src/features/companies/pages/MembersPage.tsx`
- `frontend/src/features/companies/pages/MembersPage.test.tsx`
- `frontend/src/routes/pages/CompanyMembersPage.tsx`
- `docs/modules/Module_62_Company_Management_UI.md` (this file)

## Files Modified

- `frontend/src/routes/pages/CompanyWorkspacePage.tsx` — delegates to the real `CompanyDashboardPage` instead of `PlaceholderPage`.
- `frontend/src/routes/router.tsx` — `/w/company/:companyId/members` now renders `CompanyMembersPage` instead of a placeholder; no other route changed.
- `frontend/src/layouts/WorkspaceSwitcher.tsx` — added the "Create company" dialog trigger.

No file outside `frontend/` and this one new `docs/modules/` entry was modified.

## Git

Nothing staged, nothing committed — per instruction. `frontend/` and `docs/` remain untracked at the directory level (as left by Modules 60/61); the files above are new/modified inside them.

## Recommended Next Module

Module 63 — Business Management UI, per the user's own stated sequencing. Not started automatically.
