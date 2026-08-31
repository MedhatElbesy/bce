# Frontend State Architecture

Full rationale for the split is in `Frontend_Architecture.md` §7; this document is the per-domain breakdown.

## Server State (TanStack Query)

One query-key namespace per API module (`Frontend_API_Contract_Map.md` lists exact endpoints). Cache/staleness policy varies by how mutable each resource actually is on the backend:

| Domain | Query key prefix | Staleness policy | Why |
|---|---|---|---|
| Auth / current user | `['me']` | Refetch on mount, short stale time (~1 min) | `isSystemAdmin`/`status` could change between sessions; cheap call |
| Navigation context | `['dashboard','context']` | Refetch on workspace switch, short stale time | Drives the switcher itself; membership can change from another tab/device |
| Dashboards (personal/company/business/system) | `['dashboard', scope, id?]` | Refetch on mount, no long cache | Pure aggregate reads, cheap, always-fresh is more valuable than cached |
| Companies | `['companies']`, `['company', id]` | Medium stale time; invalidate on update/archive | Changes infrequently |
| Company/Business Members | `['company-members', companyId]`, `['business-members', businessId]` | Invalidate on invite/accept/role-change/remove/leave | Mutated directly by the same screen viewing it |
| Businesses | `['businesses', companyId]`, `['business', id]` | Invalidate on create/update/archive | — |
| Projects | `['projects']` (single flat list — see note below), `['project', id]` | Invalidate on create/update/archive | Note: there is exactly **one** query key for the whole accessible-projects list (`GET /projects` has no server-side filter param); Personal/Company/Business project screens all read from this one cached query and filter client-side by `ownerType`/`companyId`/`businessId` in a `select` transform — never three separate fetches for what is one backend response |
| Requirements | `['requirements', projectId]`, `['requirement', projectId, requirementId]` | Invalidate on create/update/archive | — |
| Requirement Versions | `['requirement-versions', requirementId]`, `['requirement-version', requirementId, versionNumber]` | **Individual versions are immutable — cache indefinitely once fetched** (`staleTime: Infinity`); the list itself invalidates on `createVersion`/`restoreVersion` | A version, once created, is never mutated server-side (verified: `RequirementVersionsService` has no update method at all) |
| Builder context | `['builder-context', requirementId]` | Refetch on mount; invalidate after `saveSelections` | Reflects `currentSnapshot`, which changes every save |
| Libraries (accessible list, system, personal, company) | `['libraries']`, `['library', id]` | Medium stale time; invalidate on any item mutation within it | — |
| Library Items (tree nodes) | `['library-items', libraryId, parentId]` (root or children) | Invalidate on create/update/move/publish/archive **scoped to the affected `libraryId`** | Tree shape changes are the most frequent mutation in the product; over-invalidating the whole `libraries` cache on every item edit would be wasteful |
| Subscriptions | `['subscription', 'personal']`, `['subscription', 'company', companyId]` | Long stale time | Read-only, rarely changes (§11 of `Frontend_Architecture.md` — no mutation endpoint exists) |
| Export | not cached — export is fetched on-demand per view, never prefetched | — | Cheap, deterministic re-derivation of already-fetched version data; no reason to persist a second copy |

Mutations (`useMutation`) invalidate the query keys listed above; no manual cache-writing beyond standard TanStack Query `invalidateQueries` calls — optimistic updates are not recommended for MVP given every mutation is a simple CRUD/action call with no latency-sensitive UX requirement stated anywhere in the corpus.

## Client / UI State

| State | Scope | Mechanism | Why not server state |
|---|---|---|---|
| Current workspace context (`personal` \| `{companyId}` \| `{companyId, businessId}`) | App-wide | React Context (`WorkspaceContext`) | Never sent to the backend as such — it's a lens over already-fetched data (`/projects` filtering, which dashboard/library endpoint to call), not a resource the backend tracks |
| Sidebar collapsed/expanded | App-wide, cosmetic | Local state in the layout component, persisted to `localStorage` for convenience | Pure UI convenience, no backend concept |
| Open modal / drawer (which one, with what record) | Per-screen | Local `useState` in the screen/coordinator component | Ephemeral, resets on navigation |
| Library tree expand/collapse per node | Per Library-tree instance | Local `useState`/`useReducer` in the tree component, keyed by node id; optionally persisted to `localStorage` per `libraryId` as a UX convenience | The backend has no concept of "expanded" — `listChildren` is just a lazy fetch trigger |
| Builder in-progress selection set (before `saveSelections`) | Per Builder screen instance | Local `useReducer` (add/remove/clear selection, set template/generation-rule choice) | Not persisted anywhere server-side until submit — confirmed no draft-save endpoint exists (`Frontend_Architecture.md` §10); losing it on reload before submit is the actual backend-imposed behavior, not a frontend gap |
| List filters / search text (project list, member list, library search) | Per-screen | Local `useState`, optionally mirrored into the URL query string for shareable/back-button-friendly filtered views | No backend filter/search param exists on any list endpoint read during this module (`list()`/`findMine()` etc. take no query params) — filtering happens entirely client-side over the already-fetched array; this is a real constraint, not a design choice, and doesn't scale indefinitely (see `Frontend_Architecture.md` §12's pagination note) |
| Form field values before submit | Per-form | React Hook Form's internal state | Standard; no reason to lift to global state |

## Persistent Client State (survives reload, outside the server)

| Item | Storage | Notes |
|---|---|---|
| Refresh token | `localStorage` (see `Frontend_Architecture.md` §3 for the alternative-and-why-not) | The only credential the frontend must persist across reloads; access token is deliberately **not** persisted (kept in memory only, re-derived via refresh on load) |
| Last-selected workspace | `localStorage`, single key | Convenience only — if absent or now-inaccessible (e.g., removed from a Company), fall back to the workspace picker; never trusted as an authorization signal, purely a "where did I last look" hint |
| Library tree expand/collapse | `localStorage`, keyed per `libraryId` | Optional; a pure convenience improvement over always-collapsed-on-load, not required for MVP |

## Explicit Non-Pattern: No Single Global API Store

Rejected because the resources above have materially different cache lifetimes (immutable Versions vs. cheap-to-refetch Dashboards vs. frequently-mutated Library trees) and different invalidation scopes (a Library Item mutation should only invalidate that one `libraryId`'s tree query, not every Library everywhere). A single undifferentiated store would need per-resource logic bolted on anyway — TanStack Query already provides that per-query-key granularity natively, so building a second layer on top of it would be pure duplication.
