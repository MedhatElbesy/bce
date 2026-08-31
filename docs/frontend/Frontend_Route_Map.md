# Frontend Route Map

These are conceptual, UX-oriented frontend routes — not a mirror of backend paths. Backend paths (used only inside `src/api/`) are documented separately in `Frontend_API_Contract_Map.md` and are never changed to match these.

Design principle (Phase 8): the URL itself should make Personal vs. Company vs. Business context unambiguous, since the backend's own `GET /projects` returns one flat cross-context list (`Frontend_Architecture.md` §2) that the frontend alone is responsible for presenting in context. A `/w/{context}/...` prefix encodes that context directly in the URL, in browser history, and in any shared link.

## Route Tree

```
/auth/login
/auth/register

/dashboard                              → redirects to last-used workspace's dashboard, or a
                                           workspace picker if none is remembered (client-side
                                           only convenience; not a backend concept)

/w/personal/dashboard                   → GET /dashboard/personal
/w/personal/projects                    → GET /projects, filtered client-side to ownerType=individual
/w/personal/projects/:projectId
/w/personal/projects/:projectId/requirements
/w/personal/projects/:projectId/requirements/:requirementId
/w/personal/projects/:projectId/requirements/:requirementId/versions
/w/personal/projects/:projectId/requirements/:requirementId/builder
/w/personal/library                     → GET /libraries/personal (lazy-creates on first visit)

/w/company/:companyId/dashboard         → GET /dashboard/company/:companyId
/w/company/:companyId/settings          → company_admin only (PATCH /companies/:companyId)
/w/company/:companyId/members           → GET/POST /companies/:companyId/members/*
/w/company/:companyId/businesses        → GET /companies/:companyId/businesses
/w/company/:companyId/businesses/:businessId/dashboard
                                         → GET /dashboard/company/:companyId/business/:businessId
/w/company/:companyId/businesses/:businessId/members
                                         → GET/POST/PATCH/DELETE /businesses/:businessId/memberships/*
/w/company/:companyId/library           → GET /companies/:companyId/library
/w/company/:companyId/subscription      → GET /companies/:companyId/subscription (read-only)
/w/company/:companyId/projects          → GET /projects, filtered client-side to
                                           companyId===:companyId (all Businesses)
/w/company/:companyId/projects/:projectId
/w/company/:companyId/projects/:projectId/requirements
/w/company/:companyId/projects/:projectId/requirements/:requirementId
/w/company/:companyId/projects/:projectId/requirements/:requirementId/versions
/w/company/:companyId/projects/:projectId/requirements/:requirementId/builder

/w/company/:companyId/businesses/:businessId/projects
                                         → same GET /projects response, filtered client-side to
                                           businessId===:businessId — a narrower view of the same
                                           list shown at the Company level, not a separate fetch

/companies                              → GET /companies (companies the caller belongs to) +
                                           "Create Company" action (POST /companies)
/subscriptions/personal                 → GET /subscriptions/personal (read-only; also reachable
                                           from /w/personal/dashboard as a summary card)

/system/dashboard                       → GET /dashboard/system — isSystemAdmin only
/system/library                         → System Library management (GET /libraries/system +
                                           /libraries/:id/items/* — write authority per
                                           Module 51/Module 57, System Admin only)

/unauthorized                           → rendered in-place on 403, not a redirect target with
                                           its own back-button trap
/not-found                              → rendered in-place on 404, same reasoning
```

## Route ↔ Backend Endpoint Notes

- **No route ever embeds `/api/v1`** — frontend routes are independent of the backend's own (currently unprefixed) namespace; see `Frontend_Architecture.md` §6.
- **`:projectId` routes are identical in shape** whether reached via `/w/personal/...` or `/w/company/:companyId/...` — the same `GET /projects/:projectId` call (`ProjectAccessGuard` decides access server-side regardless of which frontend route led there). The prefix is purely a navigation/breadcrumb aid, not a different data-fetching path.
- **`/w/company/:companyId/businesses/:businessId/projects` and `/w/company/:companyId/projects` are the same underlying `GET /projects` response**, filtered to different subsets client-side — not two backend calls. Documented explicitly so a future implementer doesn't assume a business-scoped project endpoint exists (`Frontend_Architecture.md` §2 — it doesn't).
- **`/system/library`** is scoped to whatever `docs/modules/Module_51_System_Library_Write_Authority.md` and `Module_57`'s matrix actually grant System Admins over the System Library — this route reuses the same `/libraries/:libraryId/items/*` endpoints as any other Library, not a separate System-only API surface (none exists).
- **Company creation (`POST /companies`) has no dedicated route of its own** beyond a modal/form on `/companies` — creating a Company does not require an existing Company context, so it doesn't belong under `/w/company/:companyId/...`.

## Deferred / Not Routed in MVP

- Contribution submission/review/points (`business_analysis_platform_agreed_scope.md` §23-24, `MVP_Scope.md` §11-12) — **no backend endpoint exists for any part of this workflow** (confirmed: no `contribution` anything anywhere in `backend/src`). No route is planned for it; it is out of scope for this frontend planning pass entirely, not merely deprioritized — see `Frontend_MVP_Priority.md`.
- Subscription mutation routes (`/w/.../subscription/upgrade`, `/checkout`, etc.) — no backend authority exists (`Frontend_Architecture.md` §11). Not routed.
- Personal Library sharing — explicitly Phase 2 (Module 59 §D). Not routed.
