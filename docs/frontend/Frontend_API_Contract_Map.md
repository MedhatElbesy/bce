# Frontend API Contract Map

Every row is copied from an actually-read backend file (`@Controller()`/`@Get`/`@Post`/etc. decorators, DTOs, response interfaces) — none is inferred from module documentation alone. Paths are exact, character-for-character, including the current lack of any `/api/v1` prefix (`main.ts` calls no `setGlobalPrefix`). If ADR-029 is resolved later, only `client.ts`'s `API_BASE` constant changes (`Frontend_Architecture.md` §6) — this table would need republishing at that point, not the frontend service files.

Guard column lists guards in the order they run (class-level, then method-level). `JwtAuthGuard` is implied on every row below except registration/login/refresh/logout and is omitted from the guard column where it's the only guard, to keep the table scannable — every other row's guard list is additive on top of it.

## Auth (`backend/src/auth/auth.controller.ts`)

| Method | Path | Guard | Request body | Response |
|---|---|---|---|---|
| POST | `/auth/register` | none | `RegisterDto {name, email, password (min 8)}` | `AuthResponse {accessToken, refreshToken, user: PublicUser}` |
| POST | `/auth/login` | none | `LoginDto {email, password}` | `AuthResponse` (same shape); `401` on bad credentials |
| POST | `/auth/refresh` | none | `RefreshTokenDto {refreshToken}` | `{accessToken}` only — no rotation |
| POST | `/auth/logout` | none | `RefreshTokenDto {refreshToken}` | `{message}` |
| GET | `/auth/me` | JWT | — | `PublicUser {id, name, email, emailVerified, avatar?, status, isSystemAdmin}` |

## Dashboard (`backend/src/dashboard/dashboard.controller.ts`)

| Method | Path | Guard | Response |
|---|---|---|---|
| GET | `/dashboard/personal` | JWT | `PersonalDashboardResponse` — see `Frontend_Architecture.md` §5 |
| GET | `/dashboard/company/:companyId` | + `CompanyMembershipGuard` | `CompanyDashboardResponse` (no `business`/`businessMembership` fields) |
| GET | `/dashboard/company/:companyId/business/:businessId` | + `CompanyMembershipGuard` | `CompanyDashboardResponse` (with `business`/`businessMembership`; `projects`/`requirements` Business-scoped) |
| GET | `/dashboard/system` | + `SystemAdminGuard` | `SystemDashboardResponse` |
| GET | `/dashboard/context` | JWT | `NavigationContextResponse {user, personalWorkspaceAvailable: true, companies: [{id, name, role, businesses: [{id, name}]}]}` |

## Companies (`backend/src/companies/companies.controller.ts`)

| Method | Path | Guard | Request body | Response |
|---|---|---|---|---|
| POST | `/companies` | JWT | `CreateCompanyDto {name, description?, logo?}` | Company |
| GET | `/companies` | JWT | — | Company[] (caller's memberships) |
| GET | `/companies/:companyId` | + `CompanyMembershipGuard` | — | Company |
| PATCH | `/companies/:companyId` | + `CompanyMembershipGuard`, `@CompanyRoles(company_admin)` | `UpdateCompanyDto {name?, description?, logo?}` | Company |
| POST | `/companies/:companyId/archive` | + `CompanyMembershipGuard`, `company_admin` | — | Company |
| POST | `/companies/:companyId/leave` | + `CompanyMembershipGuard` | — | — |

## Company Members (`backend/src/company-memberships/company-memberships.controller.ts`)

| Method | Path | Guard | Request body | Response |
|---|---|---|---|---|
| GET | `/companies/:companyId/members` | `CompanyMembershipGuard` | — | Member[] |
| POST | `/companies/:companyId/members/invite` | `CompanyMembershipGuard`, `company_admin` | `InviteMemberDto {email, role?}` | Member |
| PATCH | `/companies/:companyId/members/:userId/role` | `CompanyMembershipGuard`, `company_admin` | `UpdateMemberRoleDto {role}` | Member |
| DELETE | `/companies/:companyId/members/:userId` | `CompanyMembershipGuard`, `company_admin` | — | `204 No Content` |
| POST | `/companies/:companyId/members/accept` | JWT only (deliberately no `CompanyMembershipGuard` — caller isn't ACTIVE yet) | — | Member |

## Businesses (`backend/src/businesses/businesses.controller.ts`, `company-businesses.controller.ts`)

| Method | Path | Guard | Request body | Response |
|---|---|---|---|---|
| GET | `/companies/:companyId/businesses` | `CompanyMembershipGuard` | — | Business[] |
| POST | `/companies/:companyId/businesses` | `CompanyMembershipGuard`, `company_admin` | `CreateBusinessDto {name, description?}` | Business |
| GET | `/businesses/:businessId` | `BusinessAccessGuard` | — | Business |
| PATCH | `/businesses/:businessId` | `BusinessAccessGuard`, `company_admin` | `UpdateBusinessDto {name?, description?}` | Business |
| POST | `/businesses/:businessId/archive` | `BusinessAccessGuard`, `company_admin` | — | Business |

## Business Members (`backend/src/business-memberships/business-memberships.controller.ts`)

| Method | Path | Guard | Request body | Response |
|---|---|---|---|---|
| GET | `/businesses/:businessId/memberships` | `BusinessAccessGuard` | — | Membership[] |
| POST | `/businesses/:businessId/memberships/grant` | `BusinessAccessGuard`, `company_admin` | `GrantMembershipDto {email, role?}` | Membership |
| PATCH | `/businesses/:businessId/memberships/:userId/role` | `BusinessAccessGuard`, `company_admin` | `UpdateMembershipRoleDto {role}` | Membership |
| DELETE | `/businesses/:businessId/memberships/:userId` | `BusinessAccessGuard`, `company_admin` | — | `204 No Content` |
| POST | `/businesses/:businessId/memberships/leave` | `BusinessAccessGuard` | — | `204 No Content` |

**Note**: `company_admin` is required for every Business Membership mutation — `business_admin` has no elevated authority here (`Frontend_Architecture.md` §9). Do not build a Business-Admin-facing member-management affordance.

## Projects (`backend/src/projects/projects.controller.ts`)

| Method | Path | Guard | Request body | Response |
|---|---|---|---|---|
| POST | `/projects` | JWT | `CreateProjectDto {ownerType, businessId? (required if ownerType=company), name, businessProblem?, objective?, targetUsers?, businessContext?, highLevelScope?, outOfScope?, domain?, additionalNotes?}` | Project |
| GET | `/projects` | JWT | — | Project[] — **all** accessible Projects, unfiltered (see `Frontend_Architecture.md` §2) |
| GET | `/projects/:projectId` | `ProjectAccessGuard` | — | Project |
| PATCH | `/projects/:projectId` | `ProjectAccessGuard` | `UpdateProjectDto` (same brief fields, no `ownerType`/`businessId`/`companyId`) | Project |
| POST | `/projects/:projectId/archive` | `ProjectAccessGuard` | — | Project |

`ProjectResponse` fields (from schema + service): `id, ownerType, ownerUserId?, companyId?, businessId?, name, status, businessProblem?, objective?, targetUsers?, businessContext?, highLevelScope?, outOfScope?, domain?, additionalNotes?, createdBy` — the frontend's client-side project-list filter (§2) keys off `ownerType`/`companyId`/`businessId` here.

## Requirements (`backend/src/requirements/requirements.controller.ts`)

Base: `/projects/:projectId/requirements`, guard `ProjectAccessGuard` (class-level, every route below).

| Method | Path | Request body | Response |
|---|---|---|---|
| POST | `` | `CreateRequirementDto {title}` | Requirement |
| GET | `` | — | Requirement[] |
| GET | `/:requirementId` | — | Requirement |
| PATCH | `/:requirementId` | `UpdateRequirementDto {title?}` — **no `status` field, ever** | Requirement |
| POST | `/:requirementId/archive` | — | Requirement (status→`archived`, one-way) |
| POST | `/:requirementId/versions` | `CreateRequirementVersionDto {selectionsSnapshot?, customContent?, renderedOutput (required), templateSnapshot (required), generationSnapshot (required)}` | RequirementVersion — **not the Builder's entry point; see Builder below for the actual BA-facing create-version flow** |
| GET | `/:requirementId/versions` | — | RequirementVersion[] |
| GET | `/:requirementId/versions/:versionNumber` | — | RequirementVersion |
| POST | `/:requirementId/versions/:versionNumber/restore` | — | RequirementVersion (new version, verbatim copy of the target's snapshots; `currentVersionId` repointed; historical version never mutated) |

`RequirementResponse`: `{id, projectId, companyId?, businessId?, title, status, currentVersionId?, createdBy}`. `status` is one of `draft | in_progress | completed | archived`; only `draft`→`archived` is ever reachable through any endpoint (Module 56 §10 — no transition endpoint exists).

`RequirementVersionResponse`: `{id, requirementId, versionNumber, selectionsSnapshot, customContent, renderedOutput, templateSnapshot, generationSnapshot, createdBy, createdAt}`.

**`POST .../versions` is a low-level endpoint requiring pre-built `renderedOutput`/`templateSnapshot`/`generationSnapshot` — the frontend Builder UI must NOT call this directly.** It exists for `RequirementBuilderService` (below) to call internally. The Builder screen calls `POST .../builder/selections` instead, which computes those fields server-side and then calls this same endpoint on the BA's behalf.

## Requirement Builder (`backend/src/requirements/builder/requirement-builder.controller.ts`)

Base: `/projects/:projectId/requirements/:requirementId/builder`, guard `ProjectAccessGuard`.

| Method | Path | Request body | Response |
|---|---|---|---|
| GET | `` | — | `BuilderContextResponse {requirement, currentSnapshot: RequirementVersion \| null, accessibleLibraries}` |
| POST | `/selections` | `BuildRequirementVersionDto {selections: [{libraryItemId}], customContent?, templateItemId (Mongo id, required), generationRuleItemId (Mongo id, required)}` | `RequirementVersionResponse` (new version, `renderedOutput` computed server-side by `RenderingService`) |

Server-side rejections the frontend must render, not prevent silently: `400` on a duplicate `libraryItemId` within one submission; `404` if any `libraryItemId`/`templateItemId`/`generationRuleItemId` doesn't resolve or its owning Library isn't accessible; `409` if a selected `libraryItemId` resolves to a LibraryItem whose `type` is not `Feature`/`Flow`.

## Libraries (`backend/src/libraries/libraries.controller.ts`, `company-library.controller.ts`)

| Method | Path | Guard | Response |
|---|---|---|---|
| GET | `/libraries` | JWT | Library[] — every Library the caller can access (System + own Personal + every Company Library of a Company they belong to) |
| GET | `/libraries/system` | JWT | Library (the singleton) |
| GET | `/libraries/personal` | JWT | Library — **lazily created on first call** (side-effecting GET, by design — Module 52) |
| GET | `/libraries/:libraryId` | `LibraryAccessGuard` | Library |
| GET | `/companies/:companyId/library` | `CompanyMembershipGuard` | Library — lazily created on first call for that Company |

## Library Items (`backend/src/library-items/library-items.controller.ts`)

Base: `/libraries/:libraryId/items`, guard `LibraryAccessGuard` (read-access boundary; write rejection for System Library is service-level, not a second guard).

| Method | Path | Request body | Response |
|---|---|---|---|
| POST | `` | `CreateLibraryItemDto {type (Feature\|Flow\|Template\|GenerationRule), parentId?, appliesToItemId?, name, description?, displayOrder?, content?, components?, variables?, condition?, action?, priority?}` | LibraryItem (`status: draft`, `version: 1`, server-defaulted) |
| GET | `` | — | LibraryItem[] — root items only (`parentId: null`) |
| GET | `/:itemId` | — | LibraryItem |
| GET | `/:itemId/children` | — | LibraryItem[] — direct children only, **not** the full subtree; the frontend tree component must call this again per expanded node (lazy loading, not eager) |
| PATCH | `/:itemId` | `UpdateLibraryItemDto` (same content fields as create, minus `type`/`parentId`/`appliesToItemId`/`status`) | LibraryItem |
| POST | `/:itemId/move` | `MoveLibraryItemDto {parentId?}` (omit/null → move to root) | LibraryItem |
| POST | `/:itemId/archive` | — | LibraryItem |
| POST | `/:itemId/publish` | — | LibraryItem (`status: published`) |

## Subscriptions (`backend/src/subscriptions/subscriptions.controller.ts`)

| Method | Path | Guard | Response |
|---|---|---|---|
| GET | `/subscriptions/personal` | JWT | Subscription \| null |
| GET | `/companies/:companyId/subscription` | `CompanyMembershipGuard` | Subscription \| null |

**No mutation endpoint of any kind exists** — confirmed by reading the controller directly (only two `@Get` handlers, `@Controller()` has no other methods). `Subscription`: `{ownerType, ownerModel, ownerId, plan: string (free-form, no catalog/enum), status: active\|cancelled\|expired, ...}` (limits/pricing fields exist on the schema as an open-ended placeholder per its own doc comment, but are never populated by any code path read during this module).

## System Admin (`backend/src/system-admin/system-admin.controller.ts`)

| Method | Path | Guard | Response |
|---|---|---|---|
| GET | `/system-admin/status` | `SystemAdminGuard` | `{isSystemAdmin: true}` — a capability probe only; **the frontend should use `PublicUser.isSystemAdmin` from `/auth/me` for actual gating**, not this endpoint (calling it just to check status is redundant — it will `403` for anyone whose `/auth/me` already said `isSystemAdmin: false`, so there's no additional information gained by calling it speculatively) |

## Export (`backend/src/export/export.controller.ts`)

Base: `/projects/:projectId/requirements/:requirementId/export`, guard `ProjectAccessGuard`.

| Method | Path | Response |
|---|---|---|
| GET | `` | `ExportResponse` for the latest version — `{requirementId, requirementTitle, versionNumber, userStoryTitle, userStoryDescription, acceptanceCriteria, exportedAt}`; `404` if no version exists yet |
| GET | `/:versionNumber` | Same shape, for a specific historical version |

Pure read, no file generation observed in the service (no PDF/CSV/DOCX writer anywhere in `backend/src/export`) — treat this as a structured-data endpoint the frontend renders/copies/prints client-side, not a file-download trigger, unless a later backend module adds one.

## Global Notes

- **No pagination parameters exist on any list endpoint** in this table — every list method returns its full result set.
- **No search/filter query parameters exist** on any list endpoint — all filtering happens client-side over the full response.
- **Error shape, every non-2xx response**: Nest's default `{statusCode, message, error}` — no custom exception filter exists in `backend/src` (confirmed by absence of any file implementing `ExceptionFilter`). `message` is a string for most thrown exceptions, or a string array for `ValidationPipe` failures (one entry per failed field).
