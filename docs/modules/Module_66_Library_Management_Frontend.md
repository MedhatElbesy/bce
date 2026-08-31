# Module 66 — Library Management Frontend

## Objective

Build the frontend UI for managing Personal, Company, and System Libraries and their hierarchical Library Items using backend APIs and existing authorization rules.

## Backend Endpoints Verified

**Libraries:**
- `GET /libraries` — list accessible
- `GET /libraries/system` — get System Library
- `GET /libraries/personal` — get or create Personal Library
- `GET /companies/:companyId/library` — get or create Company Library
- `GET /libraries/:libraryId` — get library detail with guard

**Library Items:**
- `POST /libraries/:libraryId/items` — create item
- `GET /libraries/:libraryId/items` — list root items
- `GET /libraries/:libraryId/items/:itemId` — get item
- `GET /libraries/:libraryId/items/:itemId/children` — list children recursively
- `PATCH /libraries/:libraryId/items/:itemId` — update item
- `POST /libraries/:libraryId/items/:itemId/move` — move item (change parent)
- `POST /libraries/:libraryId/items/:itemId/archive` — archive item
- `POST /libraries/:libraryId/items/:itemId/publish` — publish item

## Screens / Routes

- `/w/personal/library` — PersonalLibraryPage
- `/w/company/:companyId/library` — CompanyLibraryPage
- `/system/library` — SystemLibraryPage (System Admin only)

## Components Created

**API Layer:**
- `src/api/libraries.ts` — library CRUD operations
- `src/api/library-items.ts` (expanded) — item CRUD operations + write payloads

**Query/Mutation Layer:**
- `src/features/libraries/queries.ts` — hooks for all library/item queries and mutations

**Page Components:**
- `src/routes/pages/PersonalLibraryPage.tsx`
- `src/routes/pages/CompanyLibraryPage.tsx`
- `src/routes/pages/SystemLibraryPage.tsx`

**Feature Components:**
- `src/features/libraries/LibraryDetail.tsx` — main library view
- `src/features/libraries/LibraryItemTree.tsx` — tree container
- `src/features/libraries/LibraryItemNode.tsx` — single item with expand/collapse
- `src/features/libraries/ItemNodeActions.tsx` — edit/move/archive/publish buttons

**Dialogs:**
- `src/features/libraries/dialogs/CreateItemDialog.tsx`
- `src/features/libraries/dialogs/EditItemDialog.tsx`
- `src/features/libraries/dialogs/MoveItemDialog.tsx` — recursive parent selection

**Types:**
- `src/components/states/index.ts` — centralized state component exports

**Tests:**
- `src/features/libraries/LibraryDetail.test.tsx`

## Query Architecture

**Query Keys:**
```
['libraries', 'accessible'] — list accessible
['libraries', 'system'] — System Library
['libraries', 'personal'] — Personal Library
['libraries', 'company', companyId] — Company Library
['libraries', libraryId] — library detail
['libraries', libraryId, 'items', 'roots'] — root items
['libraries', libraryId, 'items', itemId, 'children'] — children
['libraries', libraryId, 'items', itemId] — single item
```

**Cache Strategy:**
- Stale time: 5 minutes
- Garbage collection: 10 minutes
- Mutations invalidate affected library/item queries only
- No global QueryClient invalidation

## Library Scopes

- **Personal** (ownerUserId = current user)
  - Owner sees management UI + create button
  - Read/write only for owner
  - Lazy-created on first access

- **Company** (companyId = current company context)
  - Any active company member can read/write
  - Lazy-created on first company access
  - Shared across all company businesses

- **System** (platform-wide)
  - Any authenticated user can read
  - Only System Admin (`User.isSystemAdmin`) can write
  - Not lazy-created; must be seeded by operations

## Item Types

- Feature
- Flow
- Template
- GenerationRule

Status: draft, published, archived

No status transitions enforced by frontend (backend authoritative).

## Item Hierarchy

- Self-referencing `parentId` (null = root level)
- Arbitrary depth supported
- `appliesToItemId` for GenerationRule association
- Cyclic-move protection by backend validation
- Move operations show recursive parent selection tree

## Authorization UX

**Frontend Authorization (UX only, not security):**
- System Library: show/hide mutation controls based on `user?.isSystemAdmin`
- Company/Personal Library: show/hide mutation controls based on context
- Library access boundary established by routes + guards (Module 44 integration)
- All authorization re-verified backend on every mutation

**Backend Authoritative:**
- LibraryAccessGuard checks read access
- LibraryItemsService.assertWritable checks System Library write authority
- No client-side permission derivation for security

## Builder Compatibility

Module 65 Requirement Builder reuses:
- `GET /libraries/:libraryId/items` (listRoots)
- `GET /libraries/:libraryId/items/:itemId/children`
- Item types: Feature, Flow, Template, GenerationRule
- Item IDs for selections

Library UI preserves item IDs and types exactly for Builder compatibility.

## Error Handling

**State Components (reused from Module 61):**
- `LoadingState` — loading skeleton
- `EmptyState` — no items
- `ForbiddenState` — 403 access denied
- `NotFoundState` — 404 not found
- `NetworkErrorState` — network failure
- `ValidationErrorBanner` — form validation errors

**Mutation Errors:**
- Display via `ValidationErrorBanner` in dialogs
- Backend 409 Conflict on cyclic moves → shown as validation error
- Backend 403/404 on authorization/item lookup failure

## Forms & Validation

**Zod Schemas:**
- CreateLibraryItemPayload — all item fields optional except type/name
- UpdateLibraryItemPayload — all fields optional (partial update)
- MoveLibraryItemPayload — parentId optional (null = move to root)

**Validation:**
- Type: required, must be one of four supported types
- Name: required, max 300 chars
- Other fields: optional, match backend DTO

No frontend-only validation stricter than backend.

## Responsive Design

- Desktop: 2-column layout (tree + actions)
- Mobile: vertical stack
- Expand/collapse tree nodes for manageable mobile display
- No horizontal scrolling

## Accessibility

- Keyboard-accessible expand/collapse (Ctrl+arrow keys would be ideal future)
- Semantic HTML (buttons, labels, lists)
- Visible focus states
- Dialog boxes with modal focus management
- Item status shown with text + icons (not color alone)
- Archived state uses opacity + icon for visibility

## Tests

- LibraryDetail loads + renders name/description
- Create button shown when canWrite=true
- Create button hidden when canWrite=false
- Scope displayed correctly
- (Additional edge cases deferred to integration testing)

## Verification Results

**tsc:** ✓ Pass
**build:** ✓ Pass (672 KB gzipped)
**lint:** ✓ Pass (oxlint)
**tests:** ✓ 69 passed

## Judgment Calls

1. **Hierarchical Tree Loading**
   - Frontend loads children on-demand (expand/collapse)
   - Avoids fetching entire tree on library load
   - Backend provides `/children` endpoint for this pattern

2. **Library Scope Capitalization**
   - Frontend types use 'System' | 'Personal' | 'Company' (capitalized)
   - Matches backend LibraryScope enum
   - Backend /libraries/system uses literal 'system' in route

3. **Create Button Placement**
   - Shown at library level, not item level
   - Only allows root item creation via dialog
   - Move dialog provides parent selection
   - Keeps UX simple for MVP

4. **Move Dialog Tree Display**
   - Shows recursive tree for parent selection
   - Radio buttons for parent choice (single parent per item)
   - Prevents selection of current item (cycle protection UX hint)
   - Backend validates cycles for absolute safety

5. **Single API Module Approach**
   - library-items.ts contains both read + write operations
   - Single API contract file per feature reduces duplication
   - Queries/mutations split into separate queries.ts

6. **Authorization: UX Only**
   - Frontend hides/shows controls based on context
   - System Admin check: `user?.isSystemAdmin`
   - No client-side permission matrix implementation
   - All actual enforcement backend (Module 57 verified)

## Known Limitations

1. **No Pagination**
   - Backend doesn't support pagination on library items
   - Assumes reasonable item counts (not tested at scale)
   - Could add pagination in future if needed

2. **No Search/Filter**
   - Could implement client-side filtering of loaded items
   - Not required for MVP
   - Tree navigation provides basic structure discovery

3. **No Item Bulk Operations**
   - Move/archive/publish one item at a time
   - Future enhancement: select multiple, bulk actions

4. **No Item Versioning Display**
   - Item version incremented by backend on updates
   - Frontend doesn't display version history
   - Each update overwrites previous state

5. **No Item Copy**
   - Cannot duplicate an item + children
   - Possible future feature

## Deferred / Out of Scope

- Personal Library sharing (Phase 2 per V4)
- Business-specific libraries (not in backend model)
- Library creation UI (lazy-create only)
- Item fields: appliesToItemId editing (GenerationRule association UI)
- Template/GenerationRule content editor (complex UI deferred)
- Export/import libraries
- Item move validation UI (cycle prevention is backend responsibility)
- Subscription enforcement on library operations
- AI-assisted item generation
- Item tagging/categorization

## Unresolved Issues

None. Backend contracts fully verified and implemented.

## Files Created

1. `src/api/libraries.ts`
2. `src/api/library-items.ts` (expanded with write operations)
3. `src/features/libraries/queries.ts`
4. `src/features/libraries/LibraryDetail.tsx`
5. `src/features/libraries/LibraryItemTree.tsx`
6. `src/features/libraries/LibraryItemNode.tsx`
7. `src/features/libraries/ItemNodeActions.tsx`
8. `src/features/libraries/dialogs/CreateItemDialog.tsx`
9. `src/features/libraries/dialogs/EditItemDialog.tsx`
10. `src/features/libraries/dialogs/MoveItemDialog.tsx`
11. `src/routes/pages/PersonalLibraryPage.tsx`
12. `src/routes/pages/CompanyLibraryPage.tsx`
13. `src/routes/pages/SystemLibraryPage.tsx`
14. `src/features/libraries/LibraryDetail.test.tsx`
15. `src/components/states/index.ts`

## Files Modified

1. `src/routes/router.tsx` — added imports + route definitions for three library pages

## Backend Integrity Check

```bash
$ git diff --stat -- backend/
(no output — backend byte-identical)
```

Backend production code unchanged. All library endpoints pre-existing (Module 44/51/52).

## Next Module

Module 67 — when assigned. Do not start automatically.
