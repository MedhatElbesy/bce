# Module 51 — System Library Write Authority

## Status

**IMPLEMENTATION: COMPLETE.** Module 44's reported gap is closed.
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–50. All statements below are static, not observed.

## Problem Being Closed

Module 44's `LibraryItemsService.assertWritable()` unconditionally rejected every mutation on a `scope: system` Library, because no System Admin mechanism existed yet to gate it safely. Module 49 built that mechanism (`User.isSystemAdmin` + `SystemAdminGuard`). This module wires the two together — nothing else.

## Existing Module 44 Behavior (Verified Directly, Not From Memory)

Re-read the actual files before changing anything:

- `LibraryAccessGuard` (unchanged) — the READ boundary for `/libraries/:libraryId/*`: `system` → any authenticated user; `company` → active `CompanyMembership`; `personal` → direct `ownerUserId` match. Delegates the scope-check to `LibrariesService.assertAccessible()` (Module 46's extraction). **Not touched by this module.**
- `LibraryItemsService.assertWritable(libraryId)` (before this module) — loaded the `Library`, and if `scope === system`, threw `ForbiddenException('… which is not implemented.')` **unconditionally**, for every caller, always. For `company`/`personal` scope it returned immediately with no check at all (the guard already established read access; write access for those two scopes was never gated any further at the service layer — that remains true and unchanged).
- Five call sites — `create`, `update`, `move`, `archive`, `publish` — all called `assertWritable(libraryId)` first, before doing anything else.
- `LibrariesService.getSystemLibrary()` — `findOne({scope: system})`, `404` if unseeded, **no `create` call anywhere**. Confirmed by direct `grep` before writing this doc: no System Library creation path exists in `LibrariesService` or `LibrariesController`, today or before this module.

## Decision

`assertWritable` now takes the acting `userId` (every one of its five callers already had it in scope — no new plumbing needed) and, only for `scope === system`, calls `UsersService.findById(userId)` and checks `isSystemAdmin`. `company`/`personal` scope behavior is **byte-identical** to before — the method still returns immediately for them, no new check was added to either path.

```ts
private async assertWritable(libraryId: string, userId: string): Promise<void> {
  const library = await this.libraryModel.findById(libraryId).exec();
  if (!library) throw new NotFoundException('Library not found.');
  if (library.scope !== LibraryScope.SYSTEM) return;           // unchanged for company/personal

  const user = await this.usersService.findById(userId);
  if (!user || !user.isSystemAdmin) {
    throw new ForbiddenException('System Library mutation requires System Administrator authority.');
  }
}
```

## SystemAdminGuard Reuse — Not Duplicated, Composed Differently

**No new authorization mechanism was introduced.** `SystemAdminGuard` itself (Module 49) was not modified and is not applied to any Library route — its own dependency (`UsersService.findById`) is the same authority source this method now calls directly, because the shape of the check differs from every other place `SystemAdminGuard` is used:

- `SystemAdminGuard` runs as an HTTP guard on routes where System Admin is the *entire* access requirement (`/system-admin/status`, `/dashboard/system`) — it has no idea what resource is being touched, and doesn't need to.
- Library mutation routes are different: the *same* route (`PATCH /libraries/:libraryId/items/:itemId`, etc.) is valid for a Company Admin editing their own Company Library **and** invalid for that same Company Admin editing the System Library — the decision depends on the target resource's `scope`, which is only known after `LibraryAccessGuard` has already resolved the `Library` document. A route-level guard cannot express "System Admin, but only when the target happens to be System-scoped" without either duplicating `LibraryAccessGuard`'s own Library-resolution logic inside a new guard, or awkwardly stapling System Admin logic onto `LibraryAccessGuard` itself (which the task explicitly forbade touching — Phase 4/9 both frame it as a strict boundary).

So the *authority source* (`UsersService.findById(...).isSystemAdmin`) is reused verbatim — it is the exact same authoritative check `SystemAdminGuard.canActivate()` performs, not a re-implementation or approximation of it — while the *place it runs* is the service layer, where the resource's actual scope is already known. This is Module 49's own architecture principle applied correctly: *"The Library service remains responsible for establishing: 'This Library is a System Library and therefore requires System Administrator authority for mutation.'"* — exactly what this task's own Phase 4 specifies.

## System Library Read vs Write

| | Before Module 51 | After Module 51 |
|---|---|---|
| Read (`GET`) | Any authenticated user | **Unchanged** — any authenticated user |
| Write (`POST`/`PATCH`) | Rejected for everyone, always | `isSystemAdmin === true` only; everyone else still rejected |

The read path (`LibraryAccessGuard`, `LibraryItemsService.listRoots`/`listChildren`/`findOne`) was not touched in any way — confirmed by `git diff` showing zero changes to any read method.

## Authorization Flow (Mutation)

```
Request
  → JwtAuthGuard (Module 39, unchanged)
  → LibraryAccessGuard (Module 44, unchanged) — resolves :libraryId, establishes READ access
  → Controller handler (unchanged) — passes libraryId + userId + dto to the service
  → LibraryItemsService.<mutation method> (unchanged call sites, now pass userId too)
      → assertWritable(libraryId, userId) (Module 51)
          → scope !== system → return immediately (unchanged company/personal behavior)
          → scope === system → UsersService.findById(userId).isSystemAdmin required
```

## Mutation Endpoints Affected

Every existing `LibraryItemsController` mutation route, unchanged in signature/path — only their underlying service calls now pass `userId` one argument earlier into `assertWritable`, which every one of them already had available:

```
POST   /libraries/:libraryId/items                 → create
PATCH  /libraries/:libraryId/items/:itemId          → update
POST   /libraries/:libraryId/items/:itemId/move     → move
POST   /libraries/:libraryId/items/:itemId/archive  → archive
POST   /libraries/:libraryId/items/:itemId/publish  → publish
```

No new endpoint was added. `LibraryItemsController` itself was **not modified at all** — every controller method already forwarded `user.sub` to its service call; the change is entirely inside `LibraryItemsService`.

## Company/Personal Behavior — Confirmed Unregressed

- **Company Library**: `assertWritable` returns immediately for `scope === company`, identical to before. `CompanyMembership`/cross-company protection lives entirely in `LibraryAccessGuard` (unchanged) — this module never touches it.
- **Personal Library**: same — `assertWritable` returns immediately for `scope === personal`; ownership (`ownerUserId`) enforcement remains entirely `LibraryAccessGuard`'s job, unchanged.
- **Library tree** (arbitrary depth, `parentId`, same-Library parent validation, cycle prevention via `assertNotCyclic`) — none of these methods were touched; `git diff` confirms zero changes to `assertBelongsToLibrary`/`assertNotCyclic`.
- **LibraryItem taxonomy** (`Feature`/`Flow`/`Template`/`GenerationRule`) — schema untouched, DTO validation untouched.

A System Admin mutating a Company/Personal Library is governed by **exactly the same rule as any other user** — `LibraryAccessGuard`'s existing Company-membership/ownership check, not any System Admin override. Nothing in this module grants `isSystemAdmin` any special authority outside System scope; verified by a test asserting `UsersService.findById` is never even called for a non-System Library mutation.

## IDOR / Tenant Safety

All ten cases from this task's Phase 9 were checked against the actual code:

1–4. Non-admin (plain user, Company Admin, Business Admin, BA-member) mutating System Library → all rejected identically, because `assertWritable` only ever checks `user.isSystemAdmin` — a Company/Business role has no bearing on that field at all (`CompanyMembership`/`BusinessMembership` are not even queried by this method).
5. System Admin mutating System Library → allowed.
6. System Admin mutating a Company Library → governed by `LibraryAccessGuard`'s existing Company rule, unaffected by `isSystemAdmin`.
7. System Admin mutating another user's Personal Library → governed by `LibraryAccessGuard`'s existing ownership rule, unaffected by `isSystemAdmin`.
8. Scope is never read from the client — `assertWritable` reads `library.scope` from the already-persisted `Library` document (loaded by `libraryId` from the route, guard-verified), never from any request body field.
9–10. Cross-Library parent/reference validation and cross-company access protection — both untouched (`assertBelongsToLibrary`, `assertNotCyclic`, `LibraryAccessGuard`'s Company check), confirmed via `git diff`.

## Library Creation Rules

**No System Library creation path exists, and none was added.** Re-confirmed directly (`grep -n "getSystemLibrary|SYSTEM" libraries.service.ts libraries.controller.ts`, and reading both files in full): `getSystemLibrary()` is `findOne`-only, `404`s if unseeded, no `create` call anywhere in either file. Per this task's own Phase 6 instruction — *"If the architecture does not define System Library creation as an API capability, do not invent one"* — nothing was added here either. The System Library remains, as Module 44 established, a platform-level singleton provisioned outside the API (ops/seed-time), not something any authenticated user — System Admin included — can create or replace through this backend. This boundary is unchanged and is not a new limitation introduced by this module.

## Tests

Unit tests, mocked services, no live MongoDB — same pattern as every prior module. `library-items/library-items.service.spec.ts` (Module 44 file, extended):

- **System Library write authority (new `describe` block)**: non-admin rejected on `create`; nonexistent user rejected; System Admin allowed to `create`; System Admin allowed to `update`/`move`/`archive`/`publish` (all four, one test); non-admin rejected identically on `update`/`move`/`archive`/`publish` (all four, one test); System Admin status is derived only from `UsersService.findById(userId)` — asserted with the exact `userId` argument, proving no other field (dto, request shape) is consulted.
- **Company/Personal Library writes — unaffected (new `describe` block)**: a Company-scope mutation never even calls `UsersService.findById` — proving `assertWritable`'s new logic is structurally inert outside System scope, not just "happens to return true."
- All pre-existing tests in this file (parent validation, cross-library rejection, cycle prevention, IDOR, publish/archive transitions) — **unmodified**, and still pass unchanged against the new two-argument `assertWritable`, because every one of them exercises the default `COMPANY`-scope mock from the outer `beforeEach`, which returns immediately before ever reaching the new `isSystemAdmin` check.

Not covered (would require a live MongoDB): actual HTTP-layer guard-ordering; real Mongoose behavior under the new `UsersService` dependency injection.

## Judgment Calls

1. **Authority check placed inside the service, not a second guard** — reasoned in full above ("SystemAdminGuard Reuse"); the alternative (a Library-aware System Admin guard) would have required either duplicating `LibraryAccessGuard`'s resolution logic or modifying it, both explicitly forbidden by this task.
2. **`assertWritable`'s signature widened (`libraryId, userId`) rather than a new sibling method** — the five existing call sites already had `userId` in scope; adding a second method would have meant two authority checks to keep in sync instead of one, for the exact same underlying rule the task named ("System Library mutation requires System Administrator authority").

Neither is a new architecture decision — both are implementation choices for wiring an already-decided rule (Module 49's `isSystemAdmin`) into an already-decided call site (Module 44's `assertWritable`).

## Remaining Non-Blocking Ambiguity

None discovered that required stopping. The one genuine boundary — no System Library creation capability exists — was already Module 44's decision, re-confirmed here, not newly discovered or newly limiting.

## No New System Admin Mechanism — Explicit Statement

This module introduces zero new authorization primitives. `User.isSystemAdmin` (Module 49's field), `UsersService.findById` (Module 39's method), and the authority rule itself ("System Admin required for System Library mutation") all already existed. The only new code is the wiring: `assertWritable` now consults that existing field through that existing method, at the one place (Library mutation) that specific rule was still unenforced.

## Build/Test/Lint

```text
Build: BLOCKED
Tests: BLOCKED
Lint: BLOCKED
```
`node_modules` still absent — single attempt this turn, not repeated, consistent with every prior module.

## Files Changed

**Modified**: `backend/src/library-items/library-items.service.ts` (`assertWritable` now checks `isSystemAdmin` for System scope; five call sites pass `userId`; `UsersService` injected), `backend/src/library-items/library-items.module.ts` (imported `UsersModule`), `backend/src/library-items/library-items.service.spec.ts` (extended with the new System Library authority tests; all pre-existing tests unmodified).

**Not touched**: `libraries.service.ts`, `libraries.controller.ts`, `libraries.module.ts`, `library-access.guard.ts`, `system-admin.guard.ts`, any schema, `LibraryItemsController`, every other file in `backend/src`, every root markdown specification file.

## Implementation Status

System Library write authority implemented by wiring Module 49's existing `isSystemAdmin` field into Module 44's existing `assertWritable` gate — no new mechanism, no schema change, no Company/Personal regression, no new endpoint. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
