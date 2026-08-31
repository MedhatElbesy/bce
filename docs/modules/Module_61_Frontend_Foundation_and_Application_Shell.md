# Module 61 — Frontend Foundation & Application Shell

## Status

**IMPLEMENTED.** `frontend/` scaffolded from scratch (no prior frontend existed). Foundation only, per this module's own Phase 18 — no Company/Business/Project/Requirement/Library CRUD, no Builder, no Rendering UI, no Dashboard metrics, no Subscription management, no System Library management. Build, type-check, lint, and a 22-test Vitest suite all run and pass. Backend production code, schemas, and routes are untouched — see "Backend Verification" below.

## Phase 1 — Source Verification

Re-read all 7 Module 60 docs plus the actual backend source directly (not taken on Module 60's word) for auth, dashboard, and the response shapes the foundation depends on:

- `backend/src/auth/auth.controller.ts`, `auth.service.ts`, `dto/{register,login,refresh-token}.dto.ts`, `interfaces/{auth-response,jwt-payload}.interface.ts`, `users/interfaces/public-user.interface.ts` — **matches Module 60's account exactly.** `PublicUser` is `{id, name, email, emailVerified, avatar?, status, isSystemAdmin}`; JWT payload is `{sub, tokenType}` only; `/auth/refresh` returns `{accessToken}` with no rotation (code comment on the controller itself independently confirms ADR-026 is deferred).
- `backend/src/dashboard/dashboard.controller.ts` + all 4 response interfaces — **matches Module 60's account exactly**, field-for-field.
- `backend/src/main.ts` — confirms `ValidationPipe({whitelist, transform, forbidNonWhitelisted})`, no `setGlobalPrefix`, no custom `ExceptionFilter`. **One thing Module 60's docs did not call out**: `main.ts` never calls `app.enableCors()`. See "New Finding — CORS" below; handled entirely frontend-side, no backend file touched.

No conflict between Module 60's documented contracts and the actual code was found for anything this module implements.

## New Finding — CORS (not in Module 60's docs)

`backend/src/main.ts` has no `app.enableCors()` call. A browser-based frontend calling the backend's origin directly from the Vite dev server's own origin (`localhost:5173` typically) would be blocked by the browser's CORS policy — the backend simply never sends `Access-Control-Allow-Origin`. This is a real gap in the current backend, but Critical Rule 1 ("do NOT modify backend production code") means it isn't fixed there.

**Resolution, frontend-only:** `vite.config.ts` configures `server.proxy` to forward every backend path prefix declared by an actual `@Controller()` (`/auth`, `/users`, `/dashboard`, `/companies`, `/businesses`, `/projects`, `/libraries`, `/subscriptions`, `/system-admin`) to `VITE_DEV_PROXY_TARGET` (default `http://localhost:3000`). The browser then sees only same-origin requests to the Vite dev server; Vite's own dev server (Node-side) makes the actual backend call, where CORS doesn't apply. This is dev-server-only — `server.proxy` has no effect on `vite build` output. `VITE_API_BASE_URL` stays empty by default (relative paths), so the same `client.ts` code works against the proxy in dev and against a same-origin production deployment (frontend and backend behind one reverse proxy) without a code change — only the env var changes if that assumption is ever wrong. Flagged as a genuinely unresolved item for whoever deploys this: CORS still needs a real answer (`enableCors()` in the backend, or a production reverse-proxy in front of both) before a frontend build calling a *different-origin* backend in production will work; this module's dev proxy does not solve that case.

## Phase 2-3 — Frontend Application & Structure

Created `frontend/` via `npm create vite@latest -- --template react-ts` (React 19.2, Vite 8.2, TypeScript 6.0 — current stable at scaffold time). Not Next.js.

```
frontend/src/
  api/            client.ts, auth.ts, navigation.ts
  components/
    ui/           button, input, label, card, badge, avatar, dropdown-menu,
                  dialog, sheet, tooltip, separator, skeleton, toast(+toaster,use-toast)
    states/       LoadingState, EmptyState, StatusStates (Forbidden/NotFound/NetworkError/Conflict/ValidationBanner)
  features/
    auth/         AuthProvider, useAuth, queries, schemas, pages/{Login,Register}
    workspace/    WorkspaceProvider, useWorkspace, queries, types
    navigation/   nav-config
  hooks/          use-media-query
  layouts/        AppShell, AuthLayout, Sidebar Nav, WorkspaceSwitcher, UserMenu
  lib/            env, utils (cn), token-store
  providers/      QueryProvider
  routes/         router, ProtectedRoute, RequireSystemAdmin, WorkspaceShellLayout, pages/*
  types/          api, auth, navigation
  test/           setup.ts (Vitest)
  App.tsx, main.tsx, index.css
```

No `companies/`, `projects/`, `requirements/`, `libraries/`, `builder/`, `subscriptions/` (domain) feature folders were created — Phase 18 excludes their screens, and Module 61 Phase 3 itself says not to create empty folders for undecided future features. `src/api/` likewise has only `client.ts` (shared) + `auth.ts` + `navigation.ts` — the other domain API modules Module 60's `Frontend_Architecture.md` §6 lists (`companies.ts`, `projects.ts`, etc.) belong to the module that builds each domain's screens.

## Dependencies Added

Runtime: `react`, `react-dom`, `react-router-dom` v7, `@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`, `@radix-ui/react-{dialog,dropdown-menu,avatar,tooltip,separator,slot,toast}`.
Dev: `@vitejs/plugin-react`, `tailwindcss` v4 + `@tailwindcss/vite`, `typescript`, `vite`, `oxlint` (Vite's own scaffolded default; kept — no ESLint config existed to migrate from), `vitest`, `@testing-library/{react,jest-dom,user-event}`, `jsdom`.

All installed via real `npm install` against the public registry — **network access was available this session** (`npm ping` succeeded), unlike the backend's earlier BLOCKED state. `npm audit`: 0 vulnerabilities across both install passes.

## Phase 4 — API Client Foundation

`src/api/client.ts`: one `apiClient` object (`get/post/patch/delete`), all going through a single `request()` — no component or hook calls `fetch` directly. `API_BASE_URL` (`src/lib/env.ts`) reads `VITE_API_BASE_URL`, defaulting to `''` (relative — works with the dev proxy above). Every path used anywhere in the app is copied character-for-character from `Frontend_API_Contract_Map.md` / the actual controllers — no `/api/v1`, ADR-029 untouched.

Error normalization: `RawApiErrorBody`/`ApiError` (`src/types/api.ts`) wrap Nest's actual `{statusCode, message, error?}` shape (verified, not the spec's generic example) into one typed class with `.isUnauthorized/.isForbidden/.isNotFound/.isConflict/.isValidation` getters and a joined message for `ValidationPipe`'s string-array case. `NetworkError` is thrown separately when `fetch` itself throws (offline/DNS/CORS), never confused with a real backend response.

## Phase 5-7 — Authentication Foundation

`src/api/auth.ts`: `register`, `login`, `logout`, `me` — exact paths/DTOs from `auth.controller.ts`. (`/auth/refresh` is not exposed as a standalone service call; it's only ever invoked internally by `client.ts`'s own 401-handling — see Phase 6.)

`src/features/auth/queries.ts` + `AuthProvider.tsx` + `useAuth.ts`: the current user lives in TanStack Query's cache (`useCurrentUserQuery`, key `['auth','me']`), not duplicated into Context state — `AuthProvider` only holds action functions (`login`/`register`/`logout`) and re-exposes the query's `data`/loading flag. `login`/`register` write the returned tokens to the token store and seed the query cache directly (`setQueryData`) rather than triggering a second round-trip to `/auth/me`.

Minimal `LoginPage`/`RegisterPage` (`src/features/auth/pages/`) — real, working forms (React Hook Form + Zod, matching `RegisterDto`/`LoginDto` field-for-field, including the backend's actual `@MinLength(8)` on password), not disconnected placeholders, since Phase 5 allows "if simple placeholder pages are required to verify routing, keep them minimal" and a working form was no more effort than a fake one here. A bad-login 401 renders inline on the form; it does not trigger the global forced-logout redirect (`client.ts` skips the refresh cycle for `skipAuth` calls).

## Phase 6 — Token Handling

`src/lib/token-store.ts`: access token in a module-level variable (memory only, cleared on reload — matches its 15m default lifetime); refresh token in `localStorage` (the backend returns it in the JSON body only, no httpOnly cookie — Module 60 `Frontend_Architecture.md` §3's own recommendation, implemented as described). No JWT decoding anywhere in the frontend — `PublicUser.isSystemAdmin` from `/auth/me` is the only source of that flag; nothing reads Company/Business role out of a token, because nothing is in the token to read (`{sub, tokenType}` only, confirmed directly against `jwt-payload.interface.ts` again in this module). No refresh-token rotation implemented — `client.ts` reuses the same stored refresh token indefinitely, matching the backend's actual (non-rotating) behavior.

## Phase 8-9 — Workspace Context

`GET /dashboard/context` is the only navigation-authority source (`src/api/navigation.ts`, `src/features/workspace/queries.ts`). `WorkspaceProvider` (`src/features/workspace/WorkspaceProvider.tsx`) derives the current workspace selection from the URL's `:companyId`/`:businessId` params, then **cross-checks it against the navigation context response** — a `companyId` the response doesn't list resolves to `{type:'unresolved'}`, never silently trusted from the URL alone. This is a real, tested behavior (see Tests below), not just a comment. Only `{type, companyId?, companyName?, role?, businessId?, businessName?}` is stored — no Projects/Requirements/Libraries/Dashboard data lives in this context, exactly as Phase 9 requires.

## Phase 10 — Routing Foundation

`src/routes/router.tsx`, built with `createBrowserRouter`. Implemented now: `/auth/login`, `/auth/register`, `/dashboard` (client-only redirect to last-visited workspace or `/w/personal`), `/w/personal`, `/w/company/:companyId`, `/w/company/:companyId/business/:businessId`, `/system` (gated), `/unauthorized`. Every link `nav-config.ts` produces for the current workspace also has a registered placeholder route (`/w/personal/projects`, `/w/personal/library`, `/w/company/:companyId/{businesses,projects,library,members,subscription}`, `/w/company/:companyId/business/:businessId/{projects,members}`) rendering a shared `PlaceholderPage` — so no sidebar link is dead, without building any of the screens behind them. `ProtectedRoute` blocks unauthenticated access (shows a loading skeleton while the session check is in flight, then redirects to `/auth/login` with a `from` path for post-login return). `RequireSystemAdmin` renders a Forbidden state (not a redirect) for `/system` when `PublicUser.isSystemAdmin` is falsy or absent.

## Phase 11 — Application Shell

`src/layouts/AppShell.tsx`: persistent sidebar (`>= md` breakpoint) containing `WorkspaceSwitcher` + `SidebarNav`; a `Sheet`-based mobile drawer with identical `SidebarNav` content below `md`; top bar with the mobile nav trigger and `UserMenu`. `WorkspaceSwitcher` lists Personal + every Company (with its Businesses nested) straight from `GET /dashboard/context` — no client-side role computation. `SidebarNav` calls `getNavItems(workspace)` (`nav-config.ts`) for the Personal/Company/Business item lists specified in Phase 11, and appends a "System Admin" link only when `user.isSystemAdmin` is true.

## Phase 12 — Design System Foundation

shadcn/ui-style primitives, hand-written (Radix + `class-variance-authority` + Tailwind, copy-in — not an npm-locked component library, matching Module 60 §13's recommendation) for exactly the set Phase 12 lists: Button, Input, Dropdown(Menu), Avatar, Badge, Card, Dialog, Sheet, Tooltip, Skeleton, Toast(+Toaster), Separator, plus `Label` (needed by the two real forms). Tailwind v4's CSS-first `@theme` tokens (`src/index.css`) define a light palette with a `prefers-color-scheme: dark` override — no dark-mode requirement exists anywhere in the corpus, so this is a low-cost default rather than a built feature.

## Phase 13 — Loading / Error / Empty Infrastructure

`src/components/states/`: `LoadingState` (skeleton rows), `EmptyState` (generic), `StatusStates.tsx` — `ForbiddenState` (403), `NotFoundState` (404), `NetworkErrorState`, `ConflictState` (409), `ValidationErrorBanner` (400 field-array). **No component was built for 422** — grepped `backend/src` again in this module, independently reconfirming Module 60's finding of zero `UnprocessableEntity` uses; a 422 branch would be dead code for a status this backend never emits. 401 has no in-place render component by design — it's handled globally in `client.ts` (silent refresh, then forced logout + redirect), per Phase 8's own error table.

## Phase 14 — Query Configuration

`src/providers/QueryProvider.tsx`: `staleTime: 30_000`, `refetchOnWindowFocus: false` (no real-time backend, Module 60 §7), `retry` skipped entirely for `ApiError` instances that are 401/403/404 (retrying re-runs an already-rejected request), otherwise capped at 2 attempts; mutations never auto-retry.

## Phase 15 — Forms / Validation Foundation

React Hook Form + `@hookform/resolvers/zod` wired and proven working in the two real auth forms; `src/features/auth/schemas.ts` holds the only two Zod schemas that exist right now (`loginSchema`, `registerSchema`), each traced 1:1 to the backend DTO's actual `class-validator` decorators, not a looser guess. No Company/Business/Project/Requirement schema was added — out of scope (Phase 15/18).

## Phase 16-17 — Responsive / Accessibility

Sidebar becomes a `Sheet` drawer (a real off-canvas panel, not overflow-scroll) below the `md` breakpoint; `AppShell`'s main content area is the only scrolling region. All interactive primitives are Radix-based (`Dialog`, `DropdownMenu`, `Tooltip`, `Avatar`, `Separator`, `Toast`), which supplies keyboard nav, focus trapping/return, and ARIA roles out of the box; forms use `<Label htmlFor>` pairing; `LoadingState` carries `role="status" aria-live="polite"`; toast close buttons and mobile-nav trigger carry explicit `aria-label`s.

## Verification

- **`npx tsc -b`**: 0 errors (two real issues found and fixed during this module: TS6's deprecated bare `baseUrl` — removed, kept `paths` alone per current `moduleResolution: "bundler"` rules; a `string | string[]` narrowing gap in `ApiError`'s constructor — fixed with an explicit cast at the one line that needed it).
- **`npm run build`** (`tsc -b && vite build`): succeeds. Output: `index.html` 0.47 kB, CSS 18.5 kB (gzip 4.4 kB), JS 584.5 kB (gzip 183.6 kB). Vite's chunk-size warning (>500 kB) is noted as a known limitation (see below), not fixed — code-splitting is a later-module concern once real domain screens exist to split along.
- **`npm run lint`** (`oxlint`, Vite's own scaffolded default — no separate ESLint config existed to migrate): 0 errors, exit 0.
- **`npx vitest run`**: **22/22 tests pass**, 5 files. Covers exactly the Phase 19 minimum list:
  - `src/types/api.test.ts` — API error normalization (401/403/404/409 classification, `ValidationPipe` string-array joining and `isValidation` gating, fallback message when no body).
  - `src/features/navigation/nav-config.test.ts` — workspace-scoped nav item lists for Personal/Company/Business/unresolved.
  - `src/routes/ProtectedRoute.test.tsx` — auth state behavior: loading skeleton while bootstrapping, redirect to `/auth/login` when unauthenticated, protected content rendered once authenticated.
  - `src/routes/RequireSystemAdmin.test.tsx` — System Admin nav/route visibility: Forbidden for `isSystemAdmin:false`, Forbidden for no user, System area rendered only for `isSystemAdmin:true`.
  - `src/features/workspace/WorkspaceProvider.test.tsx` — workspace context parsing: Personal resolves without waiting on the network call; Company/Business resolve once `GET /dashboard/context` confirms them; an unrecognized `companyId` (and a still-loading non-Personal URL) resolve to `unresolved`, never trusting the URL alone.
- **Dev server smoke test**: `npm run dev -- --port 5183 --strictPort` booted cleanly (Vite ready in 988ms), `curl` against `/` returned `200`, `/src/main.tsx` transformed correctly through Vite's module graph. Server was stopped after the check; confirmed down via a follow-up `curl` (`000`).
- **Not verified**: a live login against the real backend. `backend/node_modules` is absent (confirmed via `ls`, not installed — installing backend deps was out of scope for a frontend-only module and was not done). This is a pre-existing environment constraint from before this module, not something this module caused; it only means the dev-proxy path itself was exercised structurally (build/transform/routing), not against a running NestJS process.

## Backend Verification

`git status --short backend/` and `git diff --stat -- backend/` before and after this module's work are identical — every listed change/untracked file under `backend/` predates this module (Modules 38-59's own accumulated uncommitted work). No backend file was opened with a write tool during this module; the only backend reads were `Read`/`grep` (read-only) against `auth.controller.ts`, its DTOs/interfaces, `dashboard.controller.ts`, its response interfaces, and `main.ts`, to verify contracts before coding — matching Phase 1's own instruction to verify against real code, not just docs.

## Judgment Calls

1. **CORS solved via a frontend-only Vite dev proxy**, not a backend `enableCors()` call — the only option available under Critical Rule 1 that doesn't touch backend code. Flagged above as a real, unresolved production-deployment question (single-origin deploy vs. `enableCors()`), not silently assumed away.
2. **Real, working Login/Register forms** rather than disconnected placeholders — Phase 5 permits either; a working form using the foundation's own API client/validation stack was the more honest foundation-proving artifact and cost no extra scope.
3. **A placeholder route was registered for every current `nav-config.ts` link**, not only the Phase-10-minimum list — otherwise a legitimate, currently-visible nav item (e.g. "Projects" under Personal) would 404 instead of showing "not built yet." Interpreted as within Phase 10's own instruction ("create placeholder routes/pages where the actual domain implementation belongs to later modules") rather than as scope creep, since no domain logic, data fetching, or UI beyond the shared `PlaceholderPage` shell was added for any of them.
4. **`oxlint` kept over introducing ESLint** — it's Vite's own scaffolded default for this template version and passes cleanly; swapping linters wasn't requested and would be unrelated scope for a foundation module.
5. **Vitest + React Testing Library added** (not present in Module 60's stack table, which covered runtime deps only) — Phase 19 requires the five specific test areas *if dependencies are available*; since network access made real installs possible this session, a real test runner was installed rather than skipping tests outright.

## Known Limitations

- Production CORS/deployment topology for a different-origin backend is unresolved (see "New Finding — CORS").
- No live-backend integration test was possible (`backend/node_modules` absent, out of scope to install here).
- Vite's >500 kB chunk-size warning is unaddressed — reasonable at foundation size (one router, one query client, a dozen UI primitives), revisit once real domain screens exist to code-split along.
- Every genuinely unresolved frontend decision Module 60 already flagged (API namespace timing, pagination strategy, Subscription screen's ultimate shape pending Module 59 D1-D8) remains exactly as unresolved as Module 60 left it — this module didn't need to resolve any of them to build the foundation, and didn't.

## Git

Not committed (per this module's own instruction). `git status --short` after this module: new untracked `frontend/` directory (application code, config, `.env.local` — the latter is git-ignored by the scaffold's own `.gitignore`, confirmed present) and one new file, `docs/modules/Module_61_Frontend_Foundation_and_Application_Shell.md`. No file under `backend/` or any other `docs/` file was modified.

**STOP after Module 61. Module 62 not started.**
