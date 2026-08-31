# Module 39 — Authentication & Identity Foundation

## Status

**IMPLEMENTATION: COMPLETE (backend authentication foundation only).**
**RUNTIME VERIFICATION: NOT EXECUTED** — no npm registry access in this environment (see "Testing Strategy" below). All statements about behavior below are based on static code review, not an observed test run.

## Objective

Implement the backend authentication and identity foundation approved by `FINAL_ARCHITECTURE_DECISIONS_V4.md` (ADR-020 through ADR-024, ADR-026): JWT access tokens with a minimal payload, revocable refresh tokens persisted via the Module 38 `RefreshToken` collection, and a NestJS guard that is the actual security boundary. This module does not implement Company/Business context resolution, RBAC, or permission checks — only the identity layer those depend on.

## Scope

In scope: registration, login, refresh, logout, a JWT authentication guard, `GET /auth/me`.

Out of scope (deliberately not touched): Company/Business membership resolution, RBAC/permission checks, invitations, password reset, email verification flow, refresh-token rotation, rate limiting, session listing/management UI. None of these were requested by this task and none are implied by V4 as required for Module 39 specifically.

## Authentication Architecture

```
backend/src/auth/
  auth.module.ts
  auth.controller.ts        — POST /auth/register, /login, /refresh, /logout, GET /auth/me
  auth.service.ts           — registration/login/refresh/logout/getMe orchestration
  dto/
    register.dto.ts
    login.dto.ts
    refresh-token.dto.ts    — shared by /refresh and /logout (both take only { refreshToken })
  interfaces/
    jwt-payload.interface.ts
    auth-response.interface.ts
    authenticated-request.interface.ts
  guards/
    jwt-auth.guard.ts       — the security boundary (V4 ADR-023)
  decorators/
    current-user.decorator.ts
```

Two existing Module 38 domain modules gained a thin service layer, since Auth needs to read/write User and RefreshToken documents and no such layer previously existed:

- `backend/src/users/users.service.ts` — `findByEmail`, `findById`, `create`, and `toPublic()` (the one place a `User` is stripped of `passwordHash` before leaving the API boundary).
- `backend/src/refresh-tokens/refresh-tokens.service.ts` — `issue`, `findValid`, `revoke`, all keyed by the SHA-256 hash of the raw token, never the raw token itself.

Both are exported from their existing modules (`UsersModule`, `RefreshTokensModule`) so `AuthModule` consumes them the same way any future module (invitations, account settings, etc.) will.

## Registration Flow

`POST /auth/register` — `{ name, email, password }` (password ≥ 8 chars, validated via `class-validator`).

1. Reject if a `User` with that email already exists (`409 Conflict`).
2. Hash the password with bcrypt (cost factor 10).
3. Create the `User` document (no Company/Business is created — V4 does not require this at registration; the Default Business auto-creation ADR-002 describes is triggered by *Company* creation, not user registration).
4. Issue an access token and a refresh token, persist the refresh token, return `{ accessToken, refreshToken, user }`.

## Login Flow

`POST /auth/login` — `{ email, password }`.

1. Look up the user by email; if not found, or if `bcrypt.compare` fails, return the **same** `401 Unauthorized — "Invalid email or password."`. Not distinguishing "unknown email" from "wrong password" is a deliberate anti-enumeration measure, not an oversight.
2. On success: issue and persist tokens exactly as in registration.

## JWT Payload Policy

```ts
interface JwtPayload {
  sub: string;
  tokenType: 'access' | 'refresh';
}
```

This is the entire payload for both token types — no `role`, `companyId`, `businessId`, `permissions`, or membership state, per ADR-021. Verified statically: `signAsync` is only ever called with an object literal `{ sub, tokenType }`; there is no code path that adds fields to it. `auth.service.spec.ts` asserts this directly (`Object.keys(payload).sort()` equals `['sub', 'tokenType']` on every `signAsync` call observed during registration).

## Refresh-Token Design (a Module 39 judgment call — flagged, not asserted as literal V4 text)

The refresh token is **also a signed JWT** (`tokenType: 'refresh'`, signed with a separate `JWT_REFRESH_SECRET`/`JWT_REFRESH_EXPIRES_IN`), not an opaque random string. This follows the existing `backend/.env.example` (committed in the Module 38 scaffold, before this task started), which already declared both `JWT_ACCESS_SECRET`/`JWT_ACCESS_EXPIRES_IN` and `JWT_REFRESH_SECRET`/`JWT_REFRESH_EXPIRES_IN` as separate pairs — a strong signal of the intended design this module completes rather than reinvents.

Its raw value is never stored. On issuance, `RefreshTokensService.issue()` stores only `sha256(rawToken)` in `RefreshToken.tokenHash`, plus `expiresAt` (read directly from the JWT's own `exp` claim, so the two can never drift). SHA-256 rather than bcrypt is intentional: the refresh token is already high-entropy (a signed JWT), unlike a human password, and `findValid()` needs a deterministic hash it can query by — bcrypt's per-call random salt makes it unusable for an equality lookup here.

`POST /auth/refresh` — `{ refreshToken }`:

1. Verify the JWT signature and expiry against `JWT_REFRESH_SECRET`. Fails → `401`.
2. Confirm `tokenType === 'refresh'` (rejects an access token presented here). Fails → `401`.
3. Look up the stored record by hash; must exist, be unrevoked, and unexpired. Fails → `401 — "Refresh token has been revoked or is unknown."` This is the actual revocation check — a stateless JWT alone cannot be revoked before its `exp`, which is exactly why the hash is also persisted.
4. Confirm the `User` referenced by `sub` still exists. Fails → `401`.
5. Issue and return a **new access token only**. **No rotation** — the same refresh token remains valid until it expires or is explicitly revoked, per ADR-026's explicit deferral. Rotation is not implemented and not presented as implemented.

## Logout Flow

`POST /auth/logout` — `{ refreshToken }`. Hashes the token, finds the matching record, and sets `revokedAt` if it exists and is not already revoked. An unknown or already-revoked token returns `401` rather than a silent no-op success, so a caller can distinguish "logout worked" from "that token was never valid here."

No new session-tracking infrastructure was introduced beyond the existing `RefreshToken` collection.

## Authentication Guard

`JwtAuthGuard` (`backend/src/auth/guards/jwt-auth.guard.ts`) is the only thing standing between a request and a protected route. It:

1. Extracts a `Bearer <token>` from the `Authorization` header; missing/malformed → `401`.
2. Verifies signature and expiry against `JWT_ACCESS_SECRET`; fails → `401`.
3. Confirms `tokenType === 'access'` (rejects a refresh token presented as an access token); fails → `401`.
4. Attaches `request.user = { sub: payload.sub }` — **only** `sub`. Nothing else is ever read from the payload because nothing else is ever in it. Any future authorization logic (Company context, permissions) must resolve those from MongoDB using `sub`, never from the token.

Applied today only to `GET /auth/me`, via `@UseGuards(JwtAuthGuard)`. `CurrentUser()` is a small param decorator that reads `request.user` back out for the controller.

## `GET /auth/me`

Protected by `JwtAuthGuard`. Resolves the `User` by `sub`, returns `UsersService.toPublic(user)` — `id, name, email, emailVerified, avatar, status`. `passwordHash` is structurally impossible to leak here: `toPublic()` builds a new object literal field-by-field rather than omitting fields from the source document, so there is no field-list to forget to exclude.

## Security Rules Applied

- Passwords: bcrypt hash only, cost 10; plaintext never persisted, never logged.
- `passwordHash` never appears in any response (registration, login, or `/me`) — enforced structurally via `toPublic()`.
- JWT payload: `{ sub, tokenType }` only, on both token types — never role/company/business/permissions.
- Refresh tokens: raw value never persisted, only its SHA-256 hash; revocation and expiry both checked on every refresh/logout.
- Login/register failures never reveal whether an email is registered beyond the generic "Invalid email or password." message on login (registration necessarily reveals duplicate emails — `409 Conflict` — since that is the whole point of the endpoint; this is a standard, accepted trade-off, not an oversight).
- Guard trusts only `sub` from a verified token; all authorization/context resolution is left for later modules to build on top of that identity, from MongoDB, server-side (ADR-022/ADR-023).

## API Namespace — Unresolved Conflict (ADR-029), Reported Per Instruction

ADR-029 requires the exact REST namespace to be standardized *before* endpoint implementation, and explicitly forbids silently inventing a final answer. The corpus does not agree on one for auth specifically:

| Source | Auth route form |
|---|---|
| `module_22_authentication_authorization_account_architecture.md:108` | `POST /api/v1/auth/login` |
| `Module_23_API_Architecture_&_Endpoint_Design.md:47-48` | `POST /auth/register`, `POST /auth/login` |
| `Module_23_API_Architecture_&_Endpoint_Design.md:226-230` (same file, different section) | `POST /api/v1/auth/register`, `/login`, `/logout` |
| `module_37_authentication_authorization_rbac.md:471-475` | `POST /auth/register`, `/login`, `/logout`, `GET /auth/me` |
| `Module_29_Authentication_&_User_Account_Management.md:368-371` | `POST /auth/register`, `/login`, `/logout` |

`Module_23` is internally inconsistent (uses both forms in different sections). This is exactly the "mixing" ADR-029 warns against, and V4 does not resolve it — ADR-029's carried-forward text only states the *rule* (standardize, don't mix), not the chosen prefix.

**Temporary strategy adopted (smallest safe choice, not a final decision):** unprefixed `/auth/*`, matching the majority of independent sources (`module_37`, `Module_29`, and one of the two conflicting sections in `Module_23`). This is reversible with zero controller changes — a global prefix like `api/v1` can be added later via `app.setGlobalPrefix('api/v1')` in `main.ts` without touching route decorators. It is not adopted as the final namespace; a real ADR-029 resolution is still needed before more controllers are added, or every future module inherits the same ambiguity.

## Error Handling / API Contract

Standard NestJS defaults are used as-is — no custom exception filter was added (would be an abstraction beyond what this module needs). Every thrown exception is a built-in NestJS HTTP exception (`ConflictException`, `UnauthorizedException`, plus `class-validator`'s automatic `400` on DTO validation failure via the existing global `ValidationPipe`). Response shape in all cases: `{ statusCode, message, error }`, with `message` an array of strings for validation failures. This is already predictable and consistent — a future React client can treat all four auth endpoints' error shapes identically.

Success shapes:

- `POST /auth/register`, `POST /auth/login` → `200`/`201` `{ accessToken, refreshToken, user: { id, name, email, emailVerified, avatar?, status } }`
- `POST /auth/refresh` → `200` `{ accessToken }`
- `POST /auth/logout` → `200` `{ message: string }`
- `GET /auth/me` → `200` `{ id, name, email, emailVerified, avatar?, status }`

## Frontend Integration Expectations

Not implemented now, but the contract above was shaped for it: predictable success/error shapes, a clearly bounded access-token lifecycle (`JWT_ACCESS_EXPIRES_IN`, default `15m`) that a client refreshes proactively or reactively against `/auth/refresh`, and a `/auth/me` call to hydrate identity state after a refresh or on app load. `refreshToken` is returned in the JSON body (not a cookie) — a future client is responsible for its own storage strategy; this module does not make that choice.

## Testing Strategy

Focused unit tests were written using mocked collaborators (`jest.fn()`), not a live MongoDB connection, matching the pattern already established by the Module 38 schema specs:

- `users/users.service.spec.ts` — email normalization on lookup; `toPublic()` excludes `passwordHash`.
- `refresh-tokens/refresh-tokens.service.spec.ts` — token stored as SHA-256 hash, never raw; `findValid` rejects unknown/revoked/expired tokens and accepts a live one; `revoke` sets `revokedAt` once and returns `false` on a second call or an unknown token.
- `auth/auth.service.spec.ts` — duplicate-email rejection; password gets bcrypt-hashed before persistence (round-tripped with a real `bcrypt.compare` call); every `signAsync` payload observed is exactly `{ sub, tokenType }`; login rejects unknown email and wrong password with the same message; refresh rejects bad signature, wrong `tokenType`, and revoked/unknown tokens, and succeeds only when all three checks pass; logout revokes or rejects correctly; `getMe` never returns `passwordHash` and rejects a since-deleted user.
- `auth/guards/jwt-auth.guard.spec.ts` — missing header, non-Bearer scheme, failed verification, wrong `tokenType`, and the success path attaching exactly `{ sub }` to the request.

**What could not be executed, and why:** `npm install` was attempted once this task (`timeout 20 npm install`, no retry per instruction) and confirmed still blocked — no npm registry access in this sandbox, consistent with every prior Module 38 verification attempt. `node_modules` does not exist. Consequently:

```text
Build: BLOCKED
Tests: BLOCKED
Lint: BLOCKED
```

Every claim above about test coverage describes what the test files assert, based on static reading — not an observed pass. The `bcrypt`-round-trip assertion in particular needs the real `bcrypt` package to actually run; until dependencies install, it is unverified code, not a verified guarantee.

## Deferred Decisions

- **Refresh-token rotation** — explicitly deferred by ADR-026; not implemented; the persisted-hash design does not block adding it later.
- **API namespace (ADR-029)** — genuinely unresolved in the corpus for auth specifically; `/auth/*` used as a temporary, easily-migrated choice (see above). Needs a real decision before Module 40+ adds more controllers.
- **Password reset / email verification** — `emailVerified` field exists on `User` (Module 38) but no flow sets it; out of Module 39's requested scope.
- **Account status gating at login** (`UserStatus.SUSPENDED`) — the field exists but login does not check it; not requested by this task, and adding an unrequested authorization rule here would be scope creep beyond what V4 asks Module 39 to do. Flagged for whichever module owns account-status enforcement.
- **`bcrypt` vs `Argon2`** — both are listed as acceptable by the corpus (`module_22`, `Module_29`) with neither mandated by an ADR; `bcrypt` was chosen for its simpler, zero-config Node API. Not a V4 decision being second-guessed — no V4 decision exists on this point.

## Implementation Status

Backend authentication foundation implemented and statically reviewed. Runtime verification (build/test/lint/actual token round-trip against a live MongoDB) blocked by the same environment-level dependency/network unavailability documented for Module 38. No architectural conflict was found with `FINAL_ARCHITECTURE_DECISIONS_V4.md` or the Module 38 schemas; no Module 38 schema was modified.
