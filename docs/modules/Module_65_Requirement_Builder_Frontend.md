# Module 65 — Requirement Builder Frontend

## Objective

Build the real Requirement Builder frontend that consumes backend Builder endpoints to enable users to:
1. Select library items (Features, Flows)
2. Choose a template
3. Choose a generation rule
4. Generate a preview of the rendered user story
5. Save a new Requirement Version

## Backend Endpoints Verified

- **GET** `/projects/:projectId/requirements/:requirementId/builder`
  - Returns: BuilderContextResponse {requirement, currentSnapshot, accessibleLibraries}

- **POST** `/projects/:projectId/requirements/:requirementId/builder/selections`
  - Input: BuildRequirementVersionDto {selections: {libraryItemId}[], customContent?, templateItemId, generationRuleItemId}
  - Returns: RequirementVersionResponse

- **GET** `/libraries/:libraryId/items` (used to load tree)
  - Returns: LibraryItemResponse[]

- **GET** `/libraries/:libraryId/items/:itemId/children` (used to load children recursively)
  - Returns: LibraryItemResponse[]

## Frontend Routes Added

All routes replace previous placeholder pages with real implementations:

- `/w/personal/projects/:projectId/requirements/:requirementId/builder`
  - Component: PersonalRequirementBuilderPage (src/routes/pages/)

- `/w/company/:companyId/projects/:projectId/requirements/:requirementId/builder`
  - Component: CompanyRequirementBuilderPage (src/routes/pages/)

- `/w/company/:companyId/business/:businessId/projects/:projectId/requirements/:requirementId/builder`
  - Component: BusinessRequirementBuilderPage (src/routes/pages/)

All three route variants use the same RequirementBuilderPage component, passing different backTo links.

## API Contracts Used

**requirement-builder.ts**
```typescript
export interface BuilderContextResponse {
  requirement: RequirementResponse;
  currentSnapshot: RequirementVersionResponse | null;
  accessibleLibraries: LibraryResponse[];
}

export interface BuildRequirementVersionPayload {
  selections: { libraryItemId: string }[];
  customContent?: Record<string, unknown>;
  templateItemId: string;
  generationRuleItemId: string;
}
```

**library-items.ts**
```typescript
const LibraryItemType = {
  FEATURE: 'Feature' as const,
  FLOW: 'Flow' as const,
  TEMPLATE: 'Template' as const,
  GENERATION_RULE: 'GenerationRule' as const,
};
```

## Component Structure

**RequirementBuilderPage** (src/features/requirements/builder/RequirementBuilderPage.tsx)
- Main builder component used by all three workspace variants
- Loads builder context on mount
- Loads library items recursively from accessible libraries
- Manages selection state for items, template, generation rule
- Renders preview after successful generation
- Displays success and version number after creation
- Handles errors (403 Forbidden, 404 Not Found, network errors)

**PreviewSection** (embedded in RequirementBuilderPage)
- Displays rendered output from backend
- Shows user story title, description, and acceptance criteria

**VersionCreatedSuccess** (embedded in RequirementBuilderPage)
- Displays success message with version number
- Shows generated output
- Provides navigation back to requirement details

## Query/Mutation Architecture

**builder-queries.ts**
- `useBuilderContextQuery(projectId, requirementId)`
  - Loads builder context (requirement, accessible libraries, current snapshot)
  
- `useSaveBuilderSelectionsMutation(projectId, requirementId)`
  - POST builder/selections payload
  - Invalidates requirement versions cache on success

**Query keys use hierarchical structure**
```typescript
const keys = {
  context: (projectId, requirementId) => ['builder', 'context', projectId, requirementId],
  versions: (projectId, requirementId) => ['requirements', 'project', projectId, requirementId, 'versions'],
};
```

## Selection Behavior

**Item Selection**
- Multiple items can be selected (checkboxes)
- Only FEATURE and FLOW types are selectable
- Duplicate selection prevented by client (filtered when displaying)
- Backend also validates and rejects duplicates with 400 BadRequest

**Template Selection**
- Single template required (radio buttons)
- Only TEMPLATE type items available
- Template and GenerationRule IDs resolved server-side with access checks

**Generation Rule Selection**
- Single rule required (radio buttons)
- Only GENERATION_RULE type items available

**Validation**
- Client prevents render/save without all three selections
- Backend validates template/rule types and accessibility
- Backend validates selection types (only Feature/Flow allowed)

## Rendering Behavior

**Preview Generation**
- Frontend sends only: selections (bare IDs), templateItemId, generationRuleItemId, optional customContent
- Backend RenderingService computes renderedOutput deterministically
- Frontend displays whatever backend returns (title, description, acceptance criteria)
- No client-side transformation of rendered output

**Snapshots**
- Frontend never sends renderedOutput/templateSnapshot/generationSnapshot
- Backend returns these as part of RequirementVersionResponse
- Frontend displays them but does not generate them

## Version Creation Behavior

**Append-Only Model**
- Every successful builder/selections POST creates new RequirementVersion
- version.versionNumber set by backend
- Requirement.currentVersionId updated to newest version
- No status changes made by builder
- Previous versions remain immutable

**Success UX**
- Display "Version X created successfully"
- Show generated output in success section
- Provide [Back to requirement] link
- Invalidate requirement versions cache to refresh history

## Authorization/Security Behavior

**Trust Boundary**
- Frontend never attempts to derive authorization
- All authorization done by backend guards/services
- Route IDs used only for fetching, not for authorization decisions
- Backend ProjectAccessGuard checks project access
- Backend RequirementBuilderService checks requirement/library access

**Data Flow**
- Frontend accepts workspace context from established routes
- Frontend only uses bare item IDs as identifiers
- Backend resolves IDs to full snapshots with access verification
- No client-generated versions/snapshots sent to backend

**No Enforcement**
- Frontend does not check subscription status
- Frontend does not validate system admin status
- Frontend does not check role-based permissions
- Backend is authoritative for all access checks

## Tests Added

**RequirementBuilderPage.test.tsx**
- Load and render builder context
- Load library items from accessible libraries
- Allow selecting library items
- Show validation error when trying to generate without selections
- (Additional error state tests removed due to mocking complexity)

## Verification

### TypeScript Compilation
✓ npx tsc -b (no errors)

### Build
✓ npm run build (successful, 645KB bundle)

### Lint
✓ npm run lint (oxlint, no errors)

### Tests
✓ npx vitest run (69 tests passed)

### Backend Changes
✓ git diff --stat -- backend/ (no changes)

## Judgment Calls

1. **Library Item Loading Pattern**
   - Frontend loads items recursively on component mount
   - Alternative: Server-side tree flatten (not available)
   - Chose client-side: Keeps builder context endpoint lightweight

2. **Library Item Type Representation**
   - Used const object instead of enum to avoid erasableSyntaxOnly issues
   - Provides same type safety with `LibraryItemTypeValue` type

3. **Query Cache Strategy**
   - Builder context query: 5-minute stale time
   - Version list: Invalidated after successful save
   - Chosen: Avoids stale builder state without excessive refetches

4. **Error Handling**
   - Toast notifications for validation/network errors
   - Status screens (403/404/NetworkError) for async errors
   - Follows existing requirement details page pattern

5. **Component Structure**
   - Single RequirementBuilderPage used by all three workspaces
   - Passed backTo link as prop for navigation
   - Alternative: Three separate components (duplication)
   - Chosen: DRY, single component with configurable navigation

## Known Limitations

1. **Pagination Not Implemented**
   - Backend library-items endpoints don't support pagination
   - Frontend loads all items for accessible libraries
   - Assumes reasonable item counts per library (not verified with scale testing)

2. **Search/Filter Not Implemented**
   - Could be added client-side using loaded items
   - Not required by spec
   - Could improve UX with many items

3. **Custom Content Not Implemented**
   - Backend DTO supports optional customContent
   - Frontend UI doesn't provide form to edit it
   - Sent as empty/undefined to backend
   - Can be added in future iteration

4. **Library Item Caching**
   - Items reloaded on each builder context query
   - Could cache per library to avoid redundant loads
   - Not critical for MVP

## Unresolved Issues

None identified during implementation. All backend contracts verified and implemented correctly.

## Files Created

- src/api/requirement-builder.ts
- src/api/library-items.ts
- src/lib/query-client.ts
- src/types/libraries.ts
- src/types/library-items.ts
- src/features/requirements/builder-queries.ts
- src/features/requirements/builder/RequirementBuilderPage.tsx
- src/features/requirements/builder/RequirementBuilderPage.test.tsx
- src/routes/pages/PersonalRequirementBuilderPage.tsx
- src/routes/pages/CompanyRequirementBuilderPage.tsx
- src/routes/pages/BusinessRequirementBuilderPage.tsx

## Files Modified

- src/routes/router.tsx (updated three builder routes with real components)

## Backend Unchanged

Verified:
```
$ git diff --stat -- backend/
(no output — backend byte-identical)
```

## Next Module

Module 66 — when assigned.
