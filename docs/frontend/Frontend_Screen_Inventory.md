# Frontend Screen Inventory

Screen names and grouping match `Frontend_Route_Map.md` exactly. Priority (P0/P1/P2) is assigned here; full rationale lives in `Frontend_MVP_Priority.md` — this file is the inventory, that file is the argument.

## Authentication

| Screen | Route | Priority |
|---|---|---|
| Login | `/auth/login` | P0 |
| Register | `/auth/register` | P0 |

## Personal Workspace

| Screen | Route | Priority |
|---|---|---|
| Personal Dashboard | `/w/personal/dashboard` | P0 |
| Personal Projects (list) | `/w/personal/projects` | P0 |
| Personal Library | `/w/personal/library` | P0 |

## Company

| Screen | Route | Priority |
|---|---|---|
| Company List / Create | `/companies` | P0 |
| Company Dashboard | `/w/company/:companyId/dashboard` | P0 |
| Company Settings | `/w/company/:companyId/settings` | P1 |
| Company Members | `/w/company/:companyId/members` | P0 |
| Company Businesses (list/create) | `/w/company/:companyId/businesses` | P0 |
| Company Library | `/w/company/:companyId/library` | P0 |
| Company Subscription (read-only) | `/w/company/:companyId/subscription` | P1 |

## Business

| Screen | Route | Priority |
|---|---|---|
| Business Dashboard | `/w/company/:companyId/businesses/:businessId/dashboard` | P1 |
| Business Members | `/w/company/:companyId/businesses/:businessId/members` | P0 |
| Business Projects (filtered view) | `/w/company/:companyId/businesses/:businessId/projects` | P1 |

## Projects

| Screen | Route(s) | Priority |
|---|---|---|
| Project List | `/w/personal/projects`, `/w/company/:companyId/projects` | P0 |
| Project Details (Brief) | `.../projects/:projectId` | P0 |
| Project Requirements (backlog) | `.../projects/:projectId/requirements` | P0 |

## Requirements

| Screen | Route | Priority |
|---|---|---|
| Requirement Detail | `.../requirements/:requirementId` | P0 |
| Requirement Version History | `.../requirements/:requirementId/versions` | P0 |
| Requirement Builder | `.../requirements/:requirementId/builder` | P0 |

## Libraries

| Screen | Route | Priority |
|---|---|---|
| Library Tree Browser (System/Company/Personal, shared component) | embedded in `/w/personal/library`, `/w/company/:companyId/library`, `/system/library`, and the Builder's Library-selection step | P0 |
| Library Item Create/Edit (Feature/Flow/Template/GenerationRule) | drawer, not a route | P0 |
| Library Item Move | modal/drag-drop within the tree, not a route | P1 |
| Library Item Publish/Archive actions | inline actions within the tree/detail, not a route | P0 (publish is required for Company/Personal items to become selectable in the Builder; System Library publish gate is System-Admin-only per Module 51) |

## System Admin

| Screen | Route | Priority |
|---|---|---|
| System Dashboard | `/system/dashboard` | P1 |
| System Library Management | `/system/library` | P1 |

## Cross-Cutting (not independent routes)

| Component | Used by | Priority |
|---|---|---|
| Workspace Switcher | global sidebar, every screen | P0 |
| Unauthorized / Not Found panels | rendered in-place on 403/404, any route | P0 |
| Toast / notification system | mutation feedback (create/update/archive/publish/etc.) | P0 |
| Loading skeletons | every data-fetching screen | P0 |

## Explicitly Not Inventoried (no backend capability exists)

Per `Frontend_Route_Map.md`'s "Deferred / Not Routed in MVP" section:

- Contribution submission / review / approval / Points — **flagged as a scope discrepancy, not merely deferred**: `MVP_Scope.md` §14 lists Contribution Submission, Contribution Review/Approval, and Contribution Points as MVP Core Modules #13-15, and `business_analysis_platform_agreed_scope.md` §23-24 describes the full workflow — but zero backend implementation exists anywhere (`grep -ri contribution backend/src` — no matches). This is a genuine gap between the two foundational scope documents and the actual shipped backend, surfaced here per this module's own "when documentation and code differ, report it" instruction. No screen can be built for it until a backend module implements it; not a frontend decision.
- Subscription plan selection / upgrade / billing / checkout — no backend authority (Module 55/58/59).
- Personal Library sharing — explicit Phase 2 (Module 59 §D).
- User Story / Acceptance Criteria review as separate screens from Requirement Builder — the actual backend has no separate "User Story" or "Epic" entity; `renderedOutput` is a field on `RequirementVersion` (Module 46), not a distinct resource. `MVP_Scope.md` §10's "Project → Epic → User Story" conceptual structure is explicitly marked in that same document as "will be refined during detailed requirements analysis" — not yet a schema, so no dedicated screen is inventoried for it beyond the rendered-output display already covered by Requirement Detail/Builder.
