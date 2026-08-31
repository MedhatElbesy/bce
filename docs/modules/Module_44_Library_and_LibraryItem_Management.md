# Module 44 — Library & LibraryItem Management

## Status

**IMPLEMENTATION: COMPLETE** (Library + LibraryItem management foundation only — Requirement Builder, selection engine, Rendering Engine, AI, export, contribution-approval all explicitly untouched).
**RUNTIME VERIFICATION: NOT EXECUTED** — same environment-level dependency/network unavailability documented for Modules 38–43. All statements below are static, not observed.

## Objective

Implement the three Library scopes (System/Company/Personal) and the recursive LibraryItem tree, with full parent/scope integrity enforced at the service layer, preparing the backend for the future Requirement Builder / Selection Engine without implementing it.

## Scope

In scope: `Library` get-or-create/read across all three scopes; `LibraryItem` create/read/update/move/archive/publish within a Library, with parent-child and cross-scope validation.

Explicitly out of scope, unchanged from the task's list: Requirement Builder, nested Select→Select→Select engine, Requirement generation, Rendering Engine, AI generation, RequirementVersion generation logic, export, contribution-approval workflow. None of these were touched.

## Library Ownership Model

Schema unchanged (Module 38, `backend/src/libraries/schemas/library.schema.ts`) — `scope` (`system`/`company`/`personal`, immutable), `companyId` (required iff `company`), `ownerUserId` (required iff `personal`), `name`, `description?`. The schema's own `pre('validate')` hook (unchanged) already enforces mutual exclusivity; this module adds no new validation at the schema level.

- **System**: `companyId=null`, `ownerUserId=null`. Platform-owned, not created by any user request in this module — see "Judgment Calls".
- **Company**: `companyId=<company>`, `ownerUserId=null`. One per Company (existing unique partial index, unchanged), shared by all of that Company's Businesses (Module 38's own note: Company Library is Company-scoped, not Business-scoped).
- **Personal**: `companyId=null`, `ownerUserId=<user>`. One per User-with-one (existing unique partial index, unchanged). Authorized by direct ownership only — never routed through CompanyMembership/BusinessMembership.

## LibraryItem Types

Unchanged (Module 38) — exactly `Feature | Flow | Template | GenerationRule`. No new type added; no legacy type (`Sub-Flow`/`Scenario`/`Behavior`/`ExpectedResult`/`AcceptanceCriteria`/`BusinessRule`) reintroduced — these remain content, not types, per the schema's own existing enum and comment. No separate `templates`/`generationrules` collection was created; both use the existing `libraryitems` collection with its `type` discriminator, unchanged.

## Recursive Tree Model

Unchanged (Module 38) — self-referencing `parentId`, no fixed hierarchy fields (`featureId`/`flowId`/`subFlowId`/`scenarioId` still do not exist). `parentId=null` is a root item. This module adds the enforcement the schema itself cannot: every parent reference is verified server-side to belong to the *same* Library as the item being created/moved (see "Parent Validation"), and moves are checked against creating a cycle (an obvious structural-integrity requirement for a recursive tree, not stated explicitly by V4 but necessary for the tree to remain a tree — a Module 44 judgment call, see below).

## API Endpoints

```
GET    /libraries                              — accessible libraries (System + own Personal + active-membership Companies)
GET    /libraries/system                        — the System Library (404 if unseeded)
GET    /libraries/personal                       — caller's Personal Library (get-or-create)
GET    /libraries/:libraryId                     — get one (any of the three scopes, access-checked)
GET    /companies/:companyId/library              — that Company's Library (get-or-create)

POST   /libraries/:libraryId/items                     — create (root or child via body.parentId)
GET    /libraries/:libraryId/items                     — list root items (parentId=null)
GET    /libraries/:libraryId/items/:itemId              — get one
GET    /libraries/:libraryId/items/:itemId/children      — list children
PATCH  /libraries/:libraryId/items/:itemId              — update (content/metadata fields only)
POST   /libraries/:libraryId/items/:itemId/move          — move (change parentId within the same Library)
POST   /libraries/:libraryId/items/:itemId/archive       — archive
POST   /libraries/:libraryId/items/:itemId/publish       — publish (draft → published)
```

`system`/`personal` are declared before the `:libraryId` catch-all in `LibrariesController` specifically so they match as literal route segments first — Nest/Express route resolution is registration-order-sensitive. Namespace unprefixed, consistent with every prior module's `/auth/*`/`/companies/*`/`/projects/*` convention — no ADR-029 reopening, no `/api/v1` introduced. Endpoint shape adapted from `module_31_library_management_architecture.md` §31.38 (`GET /libraries/system/items`, `/companies/:companyId/library/items`, publish/clone actions) but reworked to fit this codebase's established `:resourceId`-scoped-guard pattern (Modules 41–43) rather than copied verbatim — `clone` was not implemented (not required by V4, not requested by this task).

## Authorization Model

**No new authorization mechanism.** Two guards, both built entirely on Module 39's `JwtAuthGuard`:

1. **`LibraryAccessGuard`** (new) — the read-access boundary for every `/libraries/:libraryId/*` route (both `LibrariesController`'s single-library `GET` and all of `LibraryItemsController`). Reads `companyId`/`ownerUserId` only from the `Library` document itself, dispatches by `scope`:
   - `system` → any authenticated user.
   - `company` → active `CompanyMembership` on `library.companyId`, any role — matches `module_31`'s explicit "any active Company Member can Publish" stance (no admin-only gate invented).
   - `personal` → `library.ownerUserId === sub`, direct ownership only.
2. **`CompanyMembershipGuard`** (Module 40, reused unchanged) — for `GET /companies/:companyId/library`, since that route is Company-scoped by `:companyId`, not `:libraryId`.

Neither guard distinguishes read from write routes. **System Library write authority is a genuine, reported gap**: no System Admin role, field, or mechanism exists anywhere in Modules 38–43 (`User` has no `role` field at all; `CompanyRole`/`BusinessRole` are Company/Business-scoped only). Rather than inventing a new RBAC concept to fill this gap (explicitly forbidden by this task), `LibraryItemsService` itself rejects every mutation (`create`/`update`/`move`/`archive`/`publish`) when the owning Library's `scope === system`, with a clear message stating why. **Reads remain open to any authenticated user; writes to System Library are blocked entirely until a System-level authority mechanism is designed** — see "Judgment Calls."

## IDOR Protection

- **Library level**: `LibraryAccessGuard` rejects Company A's member reading Company B's Library, and any user other than the owner reading a Personal Library — both via the checks above, not by pattern-matching ids.
- **Item level**: `LibraryItemsService.findItemInLibrary(libraryId, itemId)` — the same pattern as `Requirement→Project` (Module 43): an item that exists but belongs to a different Library gets the identical `404 "Library item not found."` as one that doesn't exist at all. Every read/write method funnels through this check.
- **Parent/reference level**: `assertBelongsToLibrary(referencedId, libraryId, label)` — used for both `parentId` (on create and move) and `appliesToItemId` (on create). A referenced item that exists but belongs to a different Library is rejected with the same `404`, never revealing that the id exists elsewhere.

This one check (`referenced.libraryId === libraryId`) is deliberately the *only* rule needed to close every specific IDOR variant this task listed (cross-library parent, cross-company parent, cross-personal-library parent, cross-scope parent) — they are all the same underlying violation, because the Library is the authoritative scope boundary. No per-variant special-casing was written.

## Parent Validation

On `create` (when `parentId` is supplied) and on `move` (the new `parentId`):

1. The parent must exist (`404` otherwise).
2. The parent must belong to the exact same `libraryId` as the item (`404` otherwise, same message as "doesn't exist" — see IDOR above).
3. On `move` specifically: the new parent must not be the item itself, and must not be one of the item's own descendants — enforced by `assertNotCyclic`, which walks up the `parentId` chain from the proposed new parent (bounded to 100 hops) checking whether it ever reaches the item being moved. Not literal V4/corpus text — a Module 44 judgment call, since nothing in the corpus explicitly discusses tree-cycle prevention, but without it a "move" could silently break the tree's own recursive-traversal invariant.

`appliesToItemId` (GenerationRule-only in practice) goes through the identical same-Library check as `parentId` when present — the same rule, not a separate one.

## Service-Layer Invariants

- `LibraryItemsService.assertWritable(libraryId)` — the System-scope write block described above; called first by every mutating method.
- `LibraryItemsService.findItemInLibrary` — the IDOR/tenant check described above; called by every read/write method that takes an `itemId`.
- No delete method exists anywhere in `LibraryItemsService` — not merely unexposed via the controller, genuinely absent from the service. Nothing in the corpus or V4 establishes hard-delete semantics for `LibraryItem`; only `archive` (matching the existing `LibraryItemStatus` enum, which has no deleted state).
- `LibrariesService`'s get-or-create methods (`getOrCreatePersonalLibrary`/`getOrCreateCompanyLibrary`) handle a concurrent-create race the same way Module 43 handles version-number races: attempt `findOne` first, attempt `create` if absent, and on a duplicate-key error (`code: 11000` — the schema's own unique partial index firing), re-`findOne` and return the winner rather than failing the request. `getSystemLibrary` has no such logic — it never creates, only reads.

## Index / Query Usage

`listRoots` and `listChildren` both filter by `(libraryId, parentId)` — the existing compound index (Module 38, unchanged), no speculative index added. Neither method recursively loads a subtree; each call returns exactly one level (root items, or the direct children of one item), matching the task's explicit instruction not to load the entire tree by default. A future Requirement Builder/Selection Engine module can compose these one-level calls as needed.

## Tests

Unit tests, mocked Mongoose models, no live MongoDB — same pattern as every prior module:

- `libraries/libraries.service.spec.ts` — System Library 404-when-unseeded (and never lazily creates one); Personal/Company get-or-create both creating-when-absent and returning-existing; a duplicate-key race on create returns the winner instead of throwing; `listAccessible`'s `$or` filter shape asserted directly.
- `libraries/guards/library-access.guard.spec.ts` — malformed id, unknown library, System scope open to any user, Company scope requires active membership (any role) with `companyId` asserted as coming from the Library document, Personal scope requires exact ownership match.
- `library-items/library-items.service.spec.ts` — System-scope write rejection; root vs. child creation; parent-must-exist and parent-must-be-same-Library rejections; item-level IDOR (wrong-Library item treated as not-found); `listRoots` query shape; move: to-root, cross-Library-parent rejection, self-move rejection, move-under-own-descendant rejection (cycle), and a valid move to an unrelated same-Library item; archive; publish (including rejecting publish of an already-archived item).

Not duplicated here, per the task's own instruction: JWT authentication itself (Module 39), and `CompanyMembershipGuard`'s own behavior (Module 40, reused unchanged for the `/companies/:companyId/library` route) — both already covered by their own modules' specs.

Not covered (would require a live MongoDB): actual `E11000` behavior under real concurrent writes, and full HTTP-layer guard-ordering/route-precedence (the `system`/`personal`-before-`:libraryId` ordering is asserted only by code inspection, not an executed HTTP request).

## Judgment Calls (Reported, Not Silently Resolved)

1. **Library get-or-create on first access, for Company and Personal scope** — V4 never states a creation trigger for these two (unlike the Default Business's explicit ADR-002 rule); this module picks lazy get-or-create, backstopped by the existing unique indexes, as the smallest-risk choice that cannot produce a duplicate.
2. **System Library is never created by this module, under any circumstance** — it must be seeded/provisioned outside the API (matching Module 38's own "enforced at the service/seed level" comment); `GET /libraries/system` 404s rather than creating one.
3. **System Library mutation is blocked entirely, not gated by a new role** — no System Admin mechanism exists anywhere in Modules 38–43; inventing one was explicitly forbidden, so the conservative default (no write path at all until that mechanism is designed elsewhere) was chosen over either fabricating an authority check or silently allowing any authenticated user to mutate platform-wide content.
4. **Company Library has no admin-only restriction** — `module_31`'s explicit "any active Company Member can Publish" was followed as the closest available signal; no `@CompanyRoles(company_admin)` gate was added anywhere in this module.
5. **Cycle prevention on move** — not stated anywhere in the corpus; added because a recursive tree that can form a cycle is a correctness bug, not a product decision being second-guessed.
6. **`publish` action added** (`draft → published`) — the schema's own `LibraryItemStatus` enum already has `published` as a value; not exercising it anywhere would leave it structurally unreachable. Justified directly by the existing schema plus `module_31`'s explicit Create→Draft→Edit→Publish workflow description, not invented from nothing.

None of these contradict V4 or Modules 38–43; all are additions V4 leaves genuinely unstated, called out here exactly as instructed rather than asserted as settled.

## Deferred Decisions

- System Library write-authority mechanism (System Admin role/field) — a real, reported gap; whichever future module defines System-level authority should wire it into `LibraryItemsService.assertWritable`'s existing single check point.
- Library update/rename (`PATCH /libraries/:libraryId` for name/description) — not implemented; nothing in this task's required use cases asked for it, and none of System/Company/Personal Library naming is stated as user-editable anywhere.
- `clone` action (present in `module_31`'s suggested endpoints) — not implemented; not required by V4, not requested by this task's explicit use-case list.
- ADR-029 API namespace — untouched, same provisional stance as every prior module.

## Explicit Out-of-Scope Items

Requirement Builder; nested Select→Select→Select selection engine; deterministic Requirement generation/Rendering Engine; AI generation; RequirementVersion generation logic (Module 43 already established this boundary; Module 44 does not cross it either); export; contribution-approval workflow. None of these were touched. `Library`/`LibraryItem` schemas were not modified.

## Deviations from V4 / Modules 38–43

None. No schema was modified. The two integration points into prior modules — reusing `CompanyMembershipGuard` (Module 40) and, transitively, `JwtAuthGuard`/`CurrentUser` (Module 39) — are imports, not rewrites; no existing module's own file was edited to build Module 44.

## Implementation Status

Library and LibraryItem management implemented and statically reviewed against `FINAL_ARCHITECTURE_DECISIONS_V4.md` and Module 38. Runtime verification (build/test/lint) blocked by the same environment-level dependency/network unavailability as every prior module.
