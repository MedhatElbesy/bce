# Module 42 — Project Management

## Status

**IMPLEMENTATION: COMPLETE** (Project lifecycle only — Requirement/RequirementVersion, Library, Rendering all remain untouched, next-module territory).
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–41. All statements below are static, not observed.

## Scope Determination (Read Before Coding)

Cross-checked `FINAL_ARCHITECTURE_DECISIONS_V4.md`'s Project Ownership & Scope Rules table, Module 38's `projects` collection design, and the corpus's `module_35_project_requirement_management.md` §35.35/§35.36 (`ProjectsModule`/`ProjectsController`/`ProjectsService`, suggested `POST/GET /projects`, `GET/PATCH /projects/:projectId`). `Project`/`ProjectStatus` schema already existed (Module 38, unused until now) with both ownership modes fully modeled. Module 41's own scope-restriction list named Project management as later-module territory; this is that module — the natural next step in `User → CompanyMembership → Company → Business → BusinessMembership → Project`. Requirement management stays out (module_35 nests it under `/projects/:projectId/requirements` as a separate concern — Module 43+).

## Objective

Implement Project create/list/get/update/archive across both V4 ownership modes — Personal (direct `ownerUserId` ownership, fully outside Company/Business tenancy) and Company (`companyId`+`businessId` required, access gated through Company/Business membership) — reusing Modules 39–41's authentication and authorization infrastructure unchanged.

## Dependencies

- **Module 38**: `Project`/`ProjectStatus` schema, `OwnerType` enum — used as-is, unmodified. `Business`, `CompanyMembership`, `BusinessMembership` schemas — read-only, cross-registered (not modified).
- **Module 39**: `JwtAuthGuard`, `CurrentUser`, `AuthenticatedRequest` — reused directly.
- **Module 40**: `CompanyRole`/`CompanyMembershipStatus` enums — reused directly for the Company Admin check. No new CompanyMembership logic added.
- **Module 41**: `BusinessMembershipStatus` enum — reused directly. This is the first module to actually check `BusinessMembership` for access to something, fulfilling the note in Module 41's own doc that Business Admin's "practical authority differential only appears once a later module defines Business-scoped resources."

No new collection, role, or authentication mechanism was introduced.

## Data Model Usage

`Project` unchanged: `ownerType` (immutable), `ownerUserId | null`, `companyId | null`, `businessId | null`, `name`, `status`, eight optional Project Brief fields, `createdBy`. This module is the first to read/write it. No schema change was made or needed.

## Endpoints / Use Cases

```
POST   /projects                    — create (ownerType decides Personal vs Company)
GET    /projects                    — list mine (Personal + accessible Company Projects)
GET    /projects/:projectId         — get one
PATCH  /projects/:projectId         — update (name + brief fields only)
POST   /projects/:projectId/archive — archive
```

Flat `/projects/*` namespace (no `/companies/:companyId/projects` nesting, unlike Businesses in Module 41) — deliberate: it matches the corpus's own suggested APIs (§35.36) exactly, and a Personal Project has no `companyId` to nest under in the first place, so a single flat collection is the only shape that fits both ownership modes. Still unprefixed/provisional pending ADR-029, same caveat as every prior module — no namespace migration performed.

No hard delete (archive only), matching the established Company/Business pattern; `ProjectStatus` already has no delete path.

## Authorization Model

New `ProjectAccessGuard` (`projects/guards/project-access.guard.ts`), used on every `:projectId` route:

- **Personal Project** (`ownerType=individual`): `project.ownerUserId === sub`, direct comparison, nothing else consulted. No Company/Business guard runs at all for a Personal Project — architecturally cannot, since there is no `companyId` on the document.
- **Company Project** (`ownerType=company`): `company_admin` on `project.companyId` (Company-level override — the same authority Company Admin already holds over Businesses/BusinessMembership, Module 41) **OR** an active `BusinessMembership` on `project.businessId` (any role). Both ids are read from the `Project` document itself, never from the request.

`POST /projects` has no `:projectId` yet, so the equivalent check is inlined in `ProjectsService.create()`: for a Company Project, the target `Business` is loaded by `businessId` first, `companyId` is derived from that document, and the same company_admin-or-BusinessMembership check runs before the `Project` is created.

No extra role restriction on update/archive beyond passing the access check — the corpus (§35.34) lists "Project Edit" as a permission independent of admin status and explicitly defers detailed RBAC to a later Authorization module. Inventing an admin-only edit restriction here would itself be adding an unstated rule.

## Tenant / Ownership Rules

- `companyId` is **never accepted from the client**, for creation or anything else. A Company Project's `companyId` is always read off the `Business` document located by the client-supplied `businessId` — this makes `Business.companyId === Project.companyId` true by construction, not by a check that could be forgotten or bypassed (directly satisfies the instruction to verify this at the service layer without attempting a Mongo-level foreign key).
- `ownerUserId` for a Personal Project is always the authenticated `sub`, never a client-supplied value — a caller cannot create a Project "for" another user.
- `GET /projects` scoping: Personal Projects the caller owns, UNION Company Projects where the caller is `company_admin` of that `companyId`, UNION Company Projects where the caller has active `BusinessMembership` on that `businessId` — three-armed `$or`, no cross-tenant leakage.
- `ownerType` is immutable — `UpdateProjectDto` structurally excludes `ownerType`/`ownerUserId`/`companyId`/`businessId`, and the global `ValidationPipe`'s `forbidNonWhitelisted` rejects any attempt to send them, rather than the service silently discarding them. No Personal ↔ Company conversion exists, matching V4's explicit statement that this is out of MVP scope.

## Validation Rules

- `CreateProjectDto` — `ownerType` required enum; `businessId` required-and-must-be-a-valid-Mongo-id **only when** `ownerType=company` (`@ValidateIf`); `name` required, ≤200 chars; eight optional Project Brief strings.
- `UpdateProjectDto` — same brief fields, all optional; no ownership fields present at all.
- Both validated by the existing global `ValidationPipe` (`whitelist`, `transform`, `forbidNonWhitelisted`) — unchanged.

## Error Handling

`400` malformed `:projectId`; `404` unknown Project (guard) or unknown Business (service, on Company-Project creation); `403` Personal-Project non-owner, or a Company Project caller with neither `company_admin` nor Business access. Same exception vocabulary as every prior module (`BadRequestException`/`NotFoundException`/`ForbiddenException`) — no new error shape introduced.

## Tests

Unit tests, mocked Mongoose models, no live MongoDB — same pattern as every prior module:

- `projects/guards/project-access.guard.spec.ts` — malformed id, unknown project, Personal-Project owner/non-owner paths (and that a non-owner's rejection never touches the Company/Business models at all), Company-Project company_admin path, Company-Project BusinessMembership path, Company-Project rejection when neither applies, and that the `company_admin` check is scoped by `companyId` + role + active status specifically.
- `projects/projects.service.spec.ts` — Personal creation forces `ownerUserId` and never calls the Business lookup; Company creation: unknown-Business rejection, unauthorized-caller rejection, and that `companyId` is read from the located `Business` document (asserted directly, not merely "creation succeeded"); `findOne`/`update`/`archive` standard behavior; `findMine`'s `$or` filter shape asserted directly (three arms, Personal arm matches exactly).

Not covered (would require a live MongoDB): actual index/query performance of the three-armed `findMine` `$or`, and full HTTP-layer guard-ordering.

## Judgment Calls (Reported, Not Silently Resolved)

1. **BusinessMembership now gates Company Project access** (in addition to `company_admin`) — not literal V4 text, but the natural, near-unavoidable extension once an actual Business-scoped resource exists; matches Module 41's own stated expectation.
2. **No role restriction on Project update/archive beyond the access guard** — matches the corpus's "detailed RBAC deferred" stance rather than inventing an admin-only rule.
3. **`GET /projects` "mine" scope = own Personal + admin-Company + member-Business** — a reasonable reading of "resources I have access to," not stated verbatim anywhere.

## Deferred Decisions

- ADR-029 API namespace — untouched, same provisional `/projects/*` choice as every prior module's own namespace.
- ADR-004 permission matrix — still deferred; this module uses only the coarse `company_admin` / active-`BusinessMembership` / direct-ownership checks already established, nothing finer-grained.
- Requirement/RequirementVersion endpoints (`/projects/:projectId/requirements/*`) — not implemented; next logical module.
- `Project.status` transitions beyond `draft → archived` (e.g. an explicit "activate" action) — nothing in the corpus specifies one; not invented here.

## Known Limitations

`findMine`'s three-armed `$or` issues two extra queries (admin company ids, member business ids) before the main Project query — acceptable for MVP scale, not optimized further (no caching, no aggregation pipeline) since nothing in the architecture calls for it yet.

## Superseded Decisions

None. No previous architecture or module decision was changed, reopened, or superseded by this module.

## Implementation Status

Project lifecycle implemented and statically reviewed against `FINAL_ARCHITECTURE_DECISIONS_V4.md` and Modules 38–41. No schema was modified; no existing module's code was changed. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
