# MODULE 71 — Requirement Builder Redesign Implementation Specification

## 1. Executive Summary

Project currently renders User Story only. No artifact type field. Selection model flat, no hierarchical state. Manual "Generate" button. Single acceptance criteria format (Given/When/Then). No granular AC selection support. No live preview.

Implementation must add: Project.artifactType (USER_STORY, MVP only), tri-state hierarchical selection, live preview endpoint with debounce and stale-request protection, acceptance criteria format choice (GHERKIN, BULLET_POINTS), granular AC selection (required in MVP, not deferred).

No AI. No external services. No new infrastructure. Reuse existing RenderingService, TemplateEngine, access controls.

---

## 2. Current Architecture Summary

**Backend schemas:**
- Project: no artifactType. ownerType (individual/company), name, status, brief fields. immutable after create per V4 ADR-002.
- Requirement: projectId, title, status, currentVersionId. companyId/businessId denormalized from parent Project, nullable, mirrors parent exactly.
- RequirementVersion: selectionsSnapshot (SelectedItemSnapshot array), customContent, renderedOutput (userStoryTitle, userStoryDescription, acceptanceCriteria as Given/When/Then array). Append-only, immutable per design.
- LibraryItem: recursive parentId tree. type (Feature/Flow/Template/GenerationRule). content (Mixed). Components (Template), condition/action (GenerationRule). No fixed AC schema in content.

**Backend services:**
- RenderingService: deterministic, no I/O. Takes RenderInput, resolves template + generation rule, builds context from selectionsSnapshot, evaluates rule, renders template via TemplateEngine, outputs RenderedOutput with fixed Given/When/Then structure.
- TemplateEngine: placeholder substitution, pattern `{{variable}}`, validates all variables resolvable, throws UnresolvedTemplateVariableError if missing.
- RequirementBuilderService: resolves bare selection IDs to SelectedItemSnapshot, validates Feature/Flow only (not Template/GenerationRule), delegates to RenderingService, persists via RequirementsService.createVersion.

**Backend routing:**
- GET `/projects/:projectId/requirements/:requirementId/builder` — getContext, returns Requirement + current version + accessible libraries.
- POST `/projects/:projectId/requirements/:requirementId/builder/selections` — saveSelections, takes BuildRequirementVersionDto, creates RequirementVersion.

**Frontend components:**
- RequirementBuilderPage: selectedItems Map<string, LibraryItemResponse>, selectedTemplate, selectedGenerationRule, preview state. Manual "Generate" button. Boolean selection state.
- BuilderLibraryPane: renders library roots by scope, delegates to BuilderLibraryNode.
- BuilderLibraryNode: recursive tree node, expand/collapse, checkbox (scalar boolean selected flag, not tri-state), onSelect callback. Lazy-loads children on expand.
- BuilderItemSelector: flat list of items by type, radio-style single select (TEMPLATE, GENERATION_RULE).

**Frontend types:**
- ProjectResponse: no artifactType. OwnerType, name, status, createdBy, optional brief fields.
- RequirementResponse: title, status, currentVersionId (optional), companyId/businessId nullable.
- AcceptanceCriterion: given/when/then strings (immutable schema structure).

**Seed data:**
- ECOMMERCE_TREE: hierarchical Features/Flows with acceptanceCriteria array of strings in TreeNode (metadata only, not persisted as structured data in MongoDB).
- TEMPLATES (8): each has components.userStory (template string) and components.acceptanceCriteria (array of {given, when, then} objects).
- GENERATION_RULES (6): empty condition/action objects, ready for expansion.

**Current limitations blocking MVP:**
1. No Project.artifactType.
2. Flat selection Map, no hierarchical/partial state.
3. Manual preview, not live.
4. Single AC format (Given/When/Then), no Gherkin/Bullet Points switch.
5. Lazy-loaded children not integrated into selection model.
6. No outline/structured view of selections.
7. Seed AC metadata as strings, not structured with IDs.
8. RenderingService hardcoded for Given/When/Then output.

---

## 3. Locked Product Requirements

**A. Project Artifact Type**

Project must have artifactType field. MVP value: USER_STORY only. Future types (ERD, etc.) deferred. Architecture must allow future renderers without coupling Builder to User Story logic. Do not implement ERD. Do not invent types.

**B. Acceptance Criteria Format**

For USER_STORY, user can choose GHERKIN or BULLET_POINTS. Not both simultaneously. Format is rendering/configuration concern, not LibraryItem type.

**C. Hierarchical Selection**

Library tree preserves hierarchy. Selecting parent selects all descendants. Deselecting child marks parent partial. Reselecting child removes partial state when all descendants reselected. Behavior required for MVP.

**D. Granular Acceptance Criteria**

Selection of individual AC (not parent item) is part of MVP, not deferred. Prefer structured AC in LibraryItem.content. Do not create new AcceptanceCriteria LibraryItem type. Do not create separate collection unless architecture proves absolutely necessary.

**E. Live Preview**

No manual "Generate Preview" button. Preview updates automatically on selection/format change. Debounce ~300ms acceptable. Stale-request protection required (cancellation, request ID, sequence number, AbortController, or equivalent based on existing architecture).

**F. Save vs Preview**

Preview read-only, no RequirementVersion created. Save persists current state, creates RequirementVersion. Separate concerns.

**G. MVP Scope**

IN: USER_STORY type, GHERKIN, BULLET_POINTS, hierarchical selection, parent cascade, partial state, child deselect/reselect, granular AC selection, live preview, debounce, stale-request protection, save.

OUT: ERD, multiple artifact types per Project, Epic hierarchy, AI generation, collaboration, comments, notifications, analytics, Jira export, new infrastructure, new services, new AcceptanceCriteria DB entity unless absolutely required.

---

## 4. Target Architecture

Five separation layers:

1. **Library Items** — source content, reusable, immutable in use.
2. **Selection State** — what user chose, transient, hierarchical tri-state tree.
3. **Artifact Configuration** — artifact type, format choice, ephemeral.
4. **Rendering** — transforms selection + config into output.
5. **RequirementVersion** — persisted immutable result.

No mixing. Selection state is not LibraryItem. AC format is not LibraryItem type. Rendering is not persistence.

---

## 5. Selection State Specification

**Current:** Map<string, LibraryItemResponse>. Flat, boolean (in/out).

**Problem:** Cannot represent "parent selected, child deselected." Cannot know descendants of unloaded parent.

**New model:**

```typescript
interface SelectionState {
  selectedNodeIds: Set<string>;      // all selected leaf + partial IDs
  excludedNodeIds: Set<string>;      // explicitly deselected children
  selectedAcceptanceCriteriaIds: {   // per-library-item AC selection
    [libraryItemId: string]: Set<string>;
  };
}

interface SelectionNode {
  nodeId: string;
  selectionState: 'selected' | 'partial' | 'unselected';
  children: SelectionNode[];
}
```

**Behavior:**

- Parent select: mark 'selected'. selectedNodeIds includes parent + all current children. Unloaded future children inherit 'selected' when loaded.
- Child deselect: remove child from selectedNodeIds. Mark parent 'partial'.
- Child reselect: add child back. Mark parent 'selected' when all children selected.
- Lazy load: if parent 'selected', newly-loaded child starts 'selected' unless explicitly excluded.
- AC select: selectedAcceptanceCriteriaIds[itemId] tracks which AC from that item are selected.

**API payload:**

```typescript
{
  selections: [
    { libraryItemId: string }  // flat list, backend reconstructs hierarchy for display
  ],
  selectedAcceptanceCriteriaIds?: {
    [libraryItemId: string]: string[]
  },
  acceptanceCriteriaFormat: 'GHERKIN' | 'BULLET_POINTS'
}
```

**Persistence:**

Flat list (selectedNodeIds) sent to backend. Backend stores SelectedItemSnapshot array in RequirementVersion.selectionsSnapshot unchanged. On reopening Builder, reconstruct tree shape from LibraryItem hierarchy using backend API.

---

## 6. Hierarchical Selection Specification

**Current UI:** BuilderLibraryNode recursively renders. Checkbox toggle calls onSelect. Expand/collapse separate from selection.

**New behavior:**

- SelectionNode tree built from LibraryItem parent/child relationships.
- Parent checkbox click: onSelectParent(nodeId) propagates to tree.
- Child checkbox click: onSelectChild(nodeId) toggles, marks parent partial if needed.
- Expand/collapse: visibility only, no selection change.
- Children lazy-loaded on expand (current behavior preserved).

**Tri-state visual:**

- Selected: checked ☑
- Partial: checked with indeterminate icon ◑
- Unselected: unchecked ☐

**Tree building:**

Query `/libraries/:libraryId/items?parentId=null` for roots. On expand, query `/libraries/:libraryId/items?parentId=:nodeId` for children. Build SelectionNode tree in state. React component receives tree, renders recursively.

**Edge cases:**

- Parent selected before children load: children inherit 'selected' when fetched.
- Parent selected, child explicitly deselected, tree collapses/reopens: explicit exclusion persists in excludedNodeIds.
- All children deselected: parent becomes 'unselected' (not just 'partial').
- Parent manually reselected after partial: clears exclusions, marks 'selected'.

---

## 7. Acceptance Criteria Specification

**Current:** LibraryItem.content is Mixed. Seed stores AC as string array in metadata. RenderingService reads from template only, ignores item AC.

**Required structure:**

Keep LibraryItem.content Mixed for backward-compat. Adopt convention:

```typescript
LibraryItem.content: {
  acceptanceCriteria?: Array<{
    id: string;  // UUID, stable across versions
    text?: string;  // for BULLET_POINTS rendering
    given?: string;  // for GHERKIN rendering
    when?: string;
    then?: string;
  }>,
  // other fields unchanged
}
```

Seed data AC strings must be converted to structured form with IDs. Each AC gets unique UUID. Text field used for Bullet Points, given/when/then for Gherkin.

**Granular selection:**

Frontend sends:

```typescript
{
  selections: [...],
  selectedAcceptanceCriteriaIds: {
    "flow-id-1": ["ac-uuid-1", "ac-uuid-3"],
    "flow-id-2": ["ac-uuid-2"]
  }
}
```

Backend RenderingService filters AC before rendering: only include selected criteria in output.

**Fallback (backward-compat):**

If LibraryItem.content has no structured AC field, treat entire item as selected (current behavior). No partial AC.

---

## 8. Artifact Type Specification

**Database change (REQUIRED):**

Add to Project schema:

```typescript
@Prop({ 
  type: String, 
  enum: ['USER_STORY'], 
  default: 'USER_STORY', 
  required: true 
})
artifactType: string;
```

Existing Projects: default to USER_STORY on migration/backfill.

**Immutability:**

artifactType immutable after creation (same as ownerType). Frontend may show in Project details but no edit control.

**Frontend types:**

```typescript
export type ArtifactType = 'USER_STORY';
export interface ProjectResponse {
  ...
  artifactType: ArtifactType;
}
```

**UX placement:**

- Project creation dialog: radio/select to pick artifact type. MVP shows USER_STORY only (no disabled ERD option, just one choice).
- Project details: display artifactType as informational badge.
- Builder header: show artifact type for context.

---

## 9. Acceptance Criteria Format Specification

**Data placement:**

Store in RequirementVersion only. Not Project-level, not Requirement-level. Each version can have different format (user choice at build time).

```typescript
// RequirementVersion schema
@Prop({ 
  type: String, 
  enum: ['GHERKIN', 'BULLET_POINTS'], 
  default: 'GHERKIN'
})
acceptanceCriteriaFormat?: string;
```

Existing versions: treat as GHERKIN if field missing.

**Builder state:**

```typescript
acceptanceCriteriaFormat: 'GHERKIN' | 'BULLET_POINTS'
```

Default GHERKIN. User can switch in Builder UI (dropdown, radio buttons, or tabs). Change triggers live preview refresh.

**UX:**

Builder header shows format selector alongside artifact type. Only displayed if artifactType === USER_STORY (future artifact types have own config).

---

## 10. Rendering Architecture

**Existing components:**

- TemplateEngine: `{{variable}}` placeholder substitution, validates all variables resolvable.
- GenerationRuleEngine: evaluates condition, applies action, appends extra AC.
- RenderingService: orchestrates, builds context, evaluates rule, renders template, outputs RenderedOutput.

**Changes required:**

1. RenderingService.render signature unchanged. Accept format choice in RenderInput (new field).
2. Output format based on acceptanceCriteriaFormat: GHERKIN stays current behavior. BULLET_POINTS transforms each Given/When/Then into bullets.
3. Filter AC by selectedAcceptanceCriteriaIds if provided.

**Transformation rules (Gherkin to Bullet Points):**

Input:
```
Given: user is on login page
When: user enters valid credentials
Then: user is authenticated successfully
```

Output:
```
- User is on login page
- User enters valid credentials
- User is authenticated successfully
```

Simple rule: combine Given, When, Then into sentence fragments without "Given/When/Then" labels. Capitalize first letter of each. No AI. No LLM.

**New RenderInput field:**

```typescript
export interface RenderInput {
  requirementTitle: string;
  selectionsSnapshot: RenderSelectionInput[];
  customContent?: Record<string, unknown>;
  templateItemId: string;
  generationRuleItemId: string;
  acceptanceCriteriaFormat: 'GHERKIN' | 'BULLET_POINTS';
  selectedAcceptanceCriteriaIds?: {
    [libraryItemId: string]: string[]
  };
  userId: string;
}
```

**Output structure:**

RenderedOutput unchanged (userStoryTitle, userStoryDescription, acceptanceCriteria array). AC format reflected in how each criterion is shaped, not in separate field.

---

## 11. Live Preview Architecture

**Current flow:** user clicks "Generate" → POST /builder/selections → persist version + return rendered output.

**New flow:**

1. User selects item → setSelectedItems → debounce 300ms.
2. POST /projects/:projectId/requirements/:requirementId/builder/preview (new endpoint).
3. Returns { renderedOutput } only, no RequirementVersion created.
4. Update preview pane. Fully read-only.
5. User clicks "Save" → POST /builder/selections → persist version.

**Endpoint definition:**

```
POST /projects/:projectId/requirements/:requirementId/builder/preview
Request: BuildRequirementVersionDto (same as save)
Response: { renderedOutput: RenderedOutput }
Auth: JwtAuthGuard, ProjectAccessGuard, RequirementBuilderService IDOR checks
```

**Stale request protection:**

Use AbortController. Cancel pending request before issuing new one. Store requestId (timestamp or UUID). Backend ignores if requestId older than latest. Frontend compares response timestamp to check if stale.

```typescript
let previewAbortController: AbortController | null = null;
let lastPreviewRequestId = 0;

function triggerPreview() {
  previewAbortController?.abort();
  previewAbortController = new AbortController();
  const requestId = ++lastPreviewRequestId;
  
  fetch(previewUrl, {
    signal: previewAbortController.signal,
    headers: { 'X-Preview-Request-Id': requestId }
  })
  .then(resp => {
    if (parseInt(resp.headers.get('X-Preview-Request-Id')) === requestId) {
      setPreview(data);
    }
  });
}
```

**Debounce:**

Wrap triggerPreview in debounce(300ms). Reset timer on each selection change.

---

## 12. API Contracts

**New endpoint: BuilderPreview**

```typescript
// Request
POST /projects/:projectId/requirements/:requirementId/builder/preview
{
  selections: [
    { libraryItemId: string }
  ],
  customContent?: Record<string, unknown>,
  templateItemId: string,
  generationRuleItemId: string,
  acceptanceCriteriaFormat: 'GHERKIN' | 'BULLET_POINTS',
  selectedAcceptanceCriteriaIds?: {
    [libraryItemId: string]: string[]
  }
}

// Response (200 OK)
{
  renderedOutput: {
    userStoryTitle: string,
    userStoryDescription: string,
    acceptanceCriteria: Array<{
      given?: string,
      when?: string,
      then?: string,
      text?: string  // for BULLET_POINTS
    }>
  }
}

// Error (400 Bad Request)
{
  statusCode: 400,
  message: "Template variable X could not be resolved..."
}

// Error (403 Forbidden)
{
  statusCode: 403,
  message: "Access denied"
}
```

**Modified endpoint: Save Selections**

```typescript
// Request (unchanged signature, new optional fields)
POST /projects/:projectId/requirements/:requirementId/builder/selections
{
  selections: [...],
  customContent?: {...},
  templateItemId: string,
  generationRuleItemId: string,
  acceptanceCriteriaFormat?: 'GHERKIN' | 'BULLET_POINTS',  // NEW
  selectedAcceptanceCriteriaIds?: {...}  // NEW
}

// Response (unchanged)
{
  id: string,
  versionNumber: number,
  selectionsSnapshot: unknown[],
  renderedOutput: {...},
  templateSnapshot: {...},
  generationSnapshot: {...},
  createdBy: string,
  createdAt: string
}
```

**Validation:**

- selections array non-empty.
- templateItemId valid ObjectId, resolves to Template item, user has access.
- generationRuleItemId valid ObjectId, resolves to GenerationRule item, user has access.
- acceptanceCriteriaFormat must be valid enum value if provided.
- selectedAcceptanceCriteriaIds keys must match selection IDs if provided.

---

## 13. Persistence Model

**RequirementVersion changes:**

Add field:

```typescript
@Prop({ 
  type: String, 
  enum: ['GHERKIN', 'BULLET_POINTS'], 
  default: 'GHERKIN'
})
acceptanceCriteriaFormat?: string;
```

Store exact format used when version created. On retrieval, format defaults to GHERKIN if missing (backward-compat).

**What gets persisted:**

- selectionsSnapshot: array of SelectedItemSnapshot (unchanged, flat list of resolved items). Same structure as today.
- customContent: user edits (unchanged).
- renderedOutput: computed result (unchanged, Given/When/Then structure).
- templateSnapshot: template item version snapshot (unchanged).
- generationSnapshot: rule version snapshot (unchanged).
- acceptanceCriteriaFormat: NEW, format choice at save time.

Do NOT persist selectedAcceptanceCriteriaIds separately. Instead, AC filtering happens at render time, stored result already reflects selection (RenderingService filters before outputting).

**Rationale:**

RequirementVersion is immutable snapshot. No need to store "which AC were selected" separately if output already reflects selection. If user later views version, they see exactly what was saved. If they want to edit, they load library state and reconstruct selections from version's selectionsSnapshot (flat list of IDs).

---

## 14. Database Changes

**REQUIRED changes:**

1. Project.artifactType: add field, enum ['USER_STORY'], default 'USER_STORY', immutable.
   Migration: set all existing Projects to 'USER_STORY'.

2. RequirementVersion.acceptanceCriteriaFormat: add field, enum ['GHERKIN', 'BULLET_POINTS'], default 'GHERKIN', optional on existing docs.
   No migration needed (field optional, defaults on read if absent).

**NOT NEEDED:**

- LibraryItem schema: content is already Mixed, supports structured AC. No schema change required.
- Requirement schema: no new fields needed.
- New AcceptanceCriteria collection: content Mixed is sufficient.

**Backward-compat:**

Existing Projects: artifactType defaulted to 'USER_STORY'. No breaking change.
Existing RequirementVersions: acceptanceCriteriaFormat field absent, treated as 'GHERKIN'. No breaking change.
Existing LibraryItems: content shape unchanged. Adopt convention for new AC structures; old string arrays still work (fallback to treating whole item as selected).

---

## 15. Frontend Changes

**Components:**

1. RequirementBuilderPage: Remove selectedItems Map. Add SelectionState. Remove "Generate" button, add debounced live preview. Add format selector. Handle stale preview responses.

2. BuilderLibraryPane: Pass SelectionState tree to nodes.

3. BuilderLibraryNode: Receive SelectionNode tri-state. Render tri-state checkbox. onSelectParent/onSelectChild callbacks.

4. NEW BuilderSelectionOutline: Show selected hierarchy (tree view of SelectionState). Optional, enhances UX.

5. NEW BuilderFormatSelector: Radio/dropdown for GHERKIN/BULLET_POINTS. Only shown if artifactType === USER_STORY.

6. NEW BuilderAcceptanceCriteriaPane: Render selectable AC for chosen item. Checkbox per AC. onSelectAC callback.

**Hooks:**

1. useBuilderSelection: manage SelectionState. Exports { selectedNodeIds, excludedNodeIds, selectedAcceptanceCriteriaIds, onSelectParent, onSelectChild, onSelectAC }.

2. useBuilderPreview: debounce + live preview. Exports { preview, isLoading, error, triggerPreview }. Cancels stale requests.

**State shape example (TypeScript):**

```typescript
interface BuilderState {
  selectionState: SelectionState;
  acceptanceCriteriaFormat: 'GHERKIN' | 'BULLET_POINTS';
  preview: RenderedOutput | null;
  isPreviewLoading: boolean;
  previewError: string | null;
}
```

**UI layout (target):**

```
┌─────────────────────┬──────────────────┬────────────────────┐
│ Library Tree        │ Selection        │ Live Preview       │
│ ☑ Login             │ Outline          │                    │
│   ☑ Successful      │ ☑ Login          │ User Story: Login  │
│   ☐ Invalid         │   ☑ Successful   │                    │
│   ◑ Empty Fields    │   ◑ Empty Fields │ As a user...       │
│      ☑ Email        │      ☑ Email     │                    │
│      ☐ Password     │      ☐ Password  │ Acceptance         │
│                     │                  │ Criteria:          │
│ Format:             │                  │ - ...              │
│ ○ Gherkin           │                  │ - ...              │
│ ○ Bullet Points     │                  │                    │
│                     │                  │ Save | Cancel      │
└─────────────────────┴──────────────────┴────────────────────┘
```

---

## 16. Backend Changes

**Services:**

1. RequirementBuilderService: Add acceptanceCriteriaFormat to preview logic. Pass format to RenderingService. Do NOT persist preview.

2. RenderingService: Accept format in RenderInput. Filter AC by selectedAcceptanceCriteriaIds. Transform output per format.

3. GenerationRuleEngine: unchanged. Outputs AC in Given/When/Then format. Transformation to Bullet Points happens in RenderingService post-process.

**Controllers:**

1. RequirementBuilderController: Add new POST route /builder/preview. Reuse BuildRequirementVersionDto for request. Return only RenderedOutput, no RequirementVersion.

**DTOs:**

BuildRequirementVersionDto: Add fields:
```typescript
acceptanceCriteriaFormat?: 'GHERKIN' | 'BULLET_POINTS';
selectedAcceptanceCriteriaIds?: Record<string, string[]>;
```

---

## 17. Seed Data Changes

**Current state:**

ECOMMERCE_TREE: TreeNode with acceptanceCriteria as string arrays (metadata only, not persisted).

TEMPLATES: 8 items with components.acceptanceCriteria as [{given, when, then}].

GENERATION_RULES: 6 empty items.

**Changes required:**

1. Structured AC in professional-library-data.ts TreeNode:

```typescript
interface TreeNode {
  name: string;
  type: LibraryItemType;
  acceptanceCriteria?: Array<{  // NEW
    id: string;  // UUID
    text?: string;
    given?: string;
    when?: string;
    then?: string;
  }>;
  children?: TreeNode[];
}
```

2. Seed generator (seed-database.ts) converts TreeNode AC to structured form with UUIDs when inserting into MongoDB.

3. Existing string AC converted to structured form:
   - `"Email is required"` becomes `{ id: uuid(), text: "Email is required" }`
   - Gherkin AC split across templates kept as given/when/then.

4. Do NOT rewrite entire dataset. Only AC shape changes. Feature/Flow/Template/GenerationRule content unchanged otherwise.

---

## 18. Testing Specification

**Selection state:**

- Parent select: all children selected.
- Parent deselect: all children unselected.
- Child deselect: parent becomes partial.
- Child reselect: parent selected when all children reselected.
- Partial parent: one child deselected.
- All children deselected: parent unselected (not partial).
- Lazy-loaded child inherits selected parent.
- Lazy-loaded child respects explicit exclusion.

**Acceptance criteria:**

- Select individual AC: selectedAcceptanceCriteriaIds updated.
- Deselect AC: removed from set.
- Reselect AC: added back.
- Partial AC selection: parent still selected, only chosen AC rendered.

**Rendering:**

- GHERKIN output: given/when/then per AC, unchanged.
- BULLET_POINTS output: text field used, no given/when/then labels.
- Selected AC only: excluded AC absent from output.
- Deselected parent: no AC rendered, even if AC explicitly selected.

**Preview:**

- Auto-trigger on selection change.
- Debounce prevents rapid requests.
- Stale response ignored.
- Preview does NOT create RequirementVersion.
- Preview error handled gracefully (toast).

**Save:**

- Saved version includes acceptanceCriteriaFormat.
- Format matches Builder choice.
- Backward-compat: missing format defaults to GHERKIN.
- Saved version has correct AC based on selection.

**Project:**

- artifactType set on creation.
- Defaults to USER_STORY if not provided.
- Only USER_STORY accepted in MVP.
- Immutable after creation.

---

## 19. Edge Cases

1. **Parent selected before children load:** Children fetch from API. SelectionState marks all as 'selected' if parent 'selected'.

2. **Parent selected, child excluded, tree collapses/reopens:** Exclusion persists in excludedNodeIds.

3. **Child reselected after exclusion:** Child removed from excludedNodeIds, marked 'selected', parent re-evaluated.

4. **All children deselected:** Parent becomes 'unselected', not 'partial'.

5. **Parent manually reselected after partial:** Clears all exclusions, marks 'selected'.

6. **AC selected but parent Flow deselected:** AC selection has no effect (parent not included in render context). No error.

7. **Flow selected but some AC excluded:** Only selected AC rendered.

8. **User rapidly changes selections:** Debounce collapses requests. Stale responses discarded.

9. **Preview request finishes after newer request:** Older response ignored via requestId check.

10. **User leaves Builder during preview request:** AbortController cancels request. No state update.

11. **Existing RequirementVersion has no acceptanceCriteriaFormat:** Treated as 'GHERKIN' on display/reopening.

12. **Existing Project has no artifactType:** Treated as 'USER_STORY'.

13. **Template missing expected AC data:** RenderingService throws BadRequestException. UI shows error toast. User can edit/save later.

14. **LibraryItem has malformed content:** Render succeeds if structure is valid enough (content Mixed). If template references missing AC, TemplateEngine throws UnresolvedTemplateVariableError.

15. **LibraryItem has no children:** Expand/collapse button hidden. Render includes only that item.

16. **Library tree deeply nested:** No depth limit enforced. Performance depends on tree size + lazy loading strategy. Expected ~100+ items, no optimization needed for MVP.

17. **Duplicate AC IDs:** Seed data generator must produce unique UUIDs. Backend validation rejects if duplicates in request. Frontend prevents UI selection of same AC twice (already prevented by Set).

18. **Duplicate library item IDs:** Should be impossible (MongoDB _id unique). If somehow true, query returns first match. Frontend selection Map/Set handles by ID uniqueness (backend enforced).

19. **Unauthorized Project/Requirement access:** ProjectAccessGuard + RequirementBuilderService.findOne both IDOR-check. Returns 403.

20. **Empty selection:** No selections, no template/rule chosen. Cannot save (validation fails). Preview shows error.

---

## 20. Performance Considerations

**Tree size:** Seed library ~100+ items. Lazy loading (existing implementation) avoids loading entire tree at once.

**Live preview:** Debounce 300ms acceptable. Server-side rendering cost (TemplateEngine, GenerationRuleEngine) minimal for typical context/template size.

**API requests:** Debounce prevents N requests on rapid changes. Preview endpoint separate from save, read-only, no side effects.

**React re-rendering:** SelectionState + preview state in component. Only nodes affected by selection change re-render (efficient if tree component memoized). Format change triggers full preview pane re-render (acceptable, small component).

**Unnecessary requests:** Debounce + request ID eliminates redundant preview calls. Stale responses ignored.

**No premature optimization required for MVP.** If performance issues arise post-launch, identify bottleneck (tree rendering vs API latency vs template engine) and optimize accordingly (memoization, client-side rendering, caching, etc.).

---

## 21. Backward Compatibility

**Projects:**

Existing Projects lack artifactType. Migration: set all to 'USER_STORY'. Backend query checks field at read time, defaults if missing (defensive). No breaking change to API.

**RequirementVersions:**

Existing versions lack acceptanceCriteriaFormat. On retrieval, default to 'GHERKIN'. Rendering logic unchanged (always outputs Given/When/Then structure). No breaking change.

**LibraryItems:**

Existing content shapes unchanged. AC as strings still work (fallback: treat item as single selection unit, no granular AC). New structured AC coexists with old strings in different items.

**API clients:**

BuildRequirementVersionDto accepts new fields but does not require them. If client omits acceptanceCriteriaFormat, backend defaults to GHERKIN. If client omits selectedAcceptanceCriteriaIds, all AC included (current behavior). No breaking change.

**Frontend:**

Old Builder (if any cached version) receives new API response format (same RenderedOutput, just possibly different AC structure based on format choice). Old UI may not show format selector, but Preview still renders correctly.

---

## 22. File-by-File Implementation Plan

**Backend:**

1. **backend/src/projects/schemas/project.schema.ts**
   - Add artifactType field: enum ['USER_STORY'], default, required, immutable.
   - Reason: Foundation for artifact polymorphism.
   - Dependencies: none (self-contained schema).
   - Risk: low (additive, default covers existing Projects).

2. **backend/src/projects/interfaces/project-response.interface.ts**
   - Add artifactType to ProjectResponse.
   - Reason: API contract.
   - Dependencies: schema change.
   - Risk: low.

3. **backend/src/requirement-versions/schemas/requirement-version.schema.ts**
   - Add acceptanceCriteriaFormat field: enum ['GHERKIN', 'BULLET_POINTS'], default 'GHERKIN', optional.
   - Reason: Persist format choice.
   - Dependencies: none.
   - Risk: low (optional field, backward-compat).

4. **backend/src/rendering/interfaces/render-input.interface.ts**
   - Add acceptanceCriteriaFormat and selectedAcceptanceCriteriaIds fields.
   - Reason: Rendering configuration.
   - Dependencies: none.
   - Risk: low.

5. **backend/src/rendering/rendering.service.ts**
   - Modify render() to accept acceptanceCriteriaFormat.
   - Add AC filtering logic: if selectedAcceptanceCriteriaIds provided, filter SelectedItemSnapshot before building context.
   - Add format transformation: after rendering template, transform AC per format (Bullet Points logic).
   - Reason: Implement format polymorphism and granular AC selection.
   - Dependencies: RenderInput.
   - Risk: medium (core logic change, must test thoroughly).

6. **backend/src/rendering/engines/generation-rule-engine.ts**
   - Unchanged. Continue outputting Given/When/Then.
   - Reason: Generation rule logic separate from format choice.

7. **backend/src/rendering/engines/template-engine.ts**
   - Unchanged. No changes needed.
   - Reason: Placeholder substitution works for all formats.

8. **backend/src/requirements/builder/dto/build-requirement-version.dto.ts**
   - Add fields: acceptanceCriteriaFormat (optional enum), selectedAcceptanceCriteriaIds (optional Record).
   - Add validation: acceptanceCriteriaFormat must be valid enum if provided.
   - Reason: API contract for new parameters.
   - Dependencies: none.
   - Risk: low.

9. **backend/src/requirements/builder/requirement-builder.service.ts**
   - Add savePreview() method: same logic as saveSelections(), but do NOT call createVersion(). Return only { renderedOutput }.
   - Pass acceptanceCriteriaFormat and selectedAcceptanceCriteriaIds to RenderingService.
   - Reason: Live preview without persistence.
   - Dependencies: RenderingService.
   - Risk: low (new method, no changes to existing saveSelections).

10. **backend/src/requirements/builder/requirement-builder.controller.ts**
    - Add POST /builder/preview route, calls savePreview().
    - Reason: New live preview endpoint.
    - Dependencies: RequirementBuilderService.
    - Risk: low.

11. **backend/src/seeds/professional-library-data.ts**
    - Modify TreeNode interface: acceptanceCriteria array with id/text/given/when/then structure.
    - Update ECOMMERCE_TREE data: convert string AC to structured format with UUIDs.
    - Reason: Structured AC seed data.
    - Dependencies: none.
    - Risk: medium (large file, careful testing of structure).

12. **backend/src/seeds/seed-database.ts**
    - Modify TreeNode→LibraryItem conversion: when inserting, generate UUID for each AC if not present.
    - Reason: Persist structured AC with stable IDs.
    - Dependencies: professional-library-data.ts.
    - Risk: medium (migration logic, must test seed output).

**Frontend:**

13. **frontend/src/types/projects.ts**
    - Add artifactType to ProjectResponse.
    - Reason: Type contract.
    - Dependencies: backend schema.
    - Risk: low.

14. **frontend/src/types/requirements.ts**
    - Add acceptanceCriteriaFormat to RequirementVersionResponse (optional).
    - Reason: Type contract.
    - Dependencies: backend schema.
    - Risk: low.

15. **frontend/src/features/requirements/builder/useBuilderSelection.ts** (NEW)
    - State management for SelectionState (tri-state tree, exclusions, AC selections).
    - Exports: { selectedState, onSelectParent, onSelectChild, onSelectAC, onDeselectAC }.
    - Hook-based or custom reducer.
    - Reason: Hierarchical selection logic.
    - Dependencies: none.
    - Risk: high (new, complex state logic, must test all edge cases).

16. **frontend/src/features/requirements/builder/useBuilderPreview.ts** (NEW)
    - Debounced live preview fetching.
    - AbortController for stale request protection.
    - Exports: { preview, isLoading, error, isPreviewValid }.
    - Reason: Live preview implementation.
    - Dependencies: API client.
    - Risk: medium (async logic, debounce/abort controller patterns).

17. **frontend/src/features/requirements/builder/RequirementBuilderPage.tsx**
    - Remove selectedItems Map, "Generate" button.
    - Add useBuilderSelection hook.
    - Add useBuilderPreview hook.
    - Add acceptanceCriteriaFormat state + format selector UI.
    - Render Library pane + Outline pane + Preview pane.
    - Add "Save" button (calls existing saveSelectionsMutation, passes new params).
    - Reason: Main UI overhaul.
    - Dependencies: useBuilderSelection, useBuilderPreview, new components.
    - Risk: high (major UI change, must test user flows).

18. **frontend/src/features/requirements/builder/BuilderLibraryPane.tsx**
    - Pass SelectionState tree to BuilderLibraryNode children.
    - Reason: Hierarchical selection support.
    - Dependencies: BuilderLibraryNode.
    - Risk: low (minimal change).

19. **frontend/src/features/requirements/builder/BuilderLibraryNode.tsx**
    - Receive SelectionNode (tri-state) instead of boolean selected.
    - Render tri-state checkbox (checked/partial/unchecked).
    - Handle onSelectParent / onSelectChild callbacks.
    - Reason: Tri-state selection.
    - Dependencies: useBuilderSelection.
    - Risk: medium (checkbox logic change).

20. **frontend/src/features/requirements/builder/BuilderSelectionOutline.tsx** (NEW)
    - Display selected hierarchy as tree.
    - Shows tri-state checkboxes for context.
    - Optional UX enhancement.
    - Reason: Show user what they've selected.
    - Dependencies: SelectionState.
    - Risk: low (optional, new component).

21. **frontend/src/features/requirements/builder/BuilderFormatSelector.tsx** (NEW)
    - Radio buttons / dropdown for GHERKIN | BULLET_POINTS.
    - Visible only if artifactType === USER_STORY.
    - onFormatChange triggers preview refresh.
    - Reason: Format choice UI.
    - Dependencies: none.
    - Risk: low.

22. **frontend/src/features/requirements/builder/BuilderAcceptanceCriteriaPane.tsx** (NEW)
    - For selected Flow/Feature, render individual AC with checkboxes.
    - onSelect/onDeselect updates selectedAcceptanceCriteriaIds.
    - Reason: Granular AC selection.
    - Dependencies: useBuilderSelection.
    - Risk: medium (AC-specific logic).

23. **frontend/src/api/requirement-builder.ts** (or existing API file)
    - Add previewRequirement() function: POST /projects/:projectId/requirements/:requirementId/builder/preview.
    - Accepts BuildRequirementVersionPayload, returns RenderedOutput.
    - Reason: API client for new endpoint.
    - Dependencies: API infrastructure.
    - Risk: low.

**Shared/Types:**

24. **shared types for SelectionState** (if shared across backend/frontend, or frontend-only)
    - SelectionState interface.
    - SelectionNode interface.
    - Reason: Type safety.
    - Dependencies: none.
    - Risk: low.

**Tests:**

25. **backend/src/rendering/rendering.service.spec.ts**
    - Add tests: format transformation (GHERKIN → BULLET_POINTS), AC filtering, selectedAcceptanceCriteriaIds behavior.
    - Reason: Rendering changes.
    - Dependencies: RenderingService.
    - Risk: medium.

26. **backend/src/requirements/builder/requirement-builder.service.spec.ts**
    - Add tests: preview endpoint does not persist, format passed through correctly.
    - Reason: New preview logic.
    - Dependencies: RequirementBuilderService.
    - Risk: medium.

27. **frontend/src/features/requirements/builder/useBuilderSelection.test.ts** (NEW)
    - Test parent select/deselect, child interactions, partial state, lazy loading, AC selection.
    - Reason: Core selection logic.
    - Dependencies: useBuilderSelection.
    - Risk: high.

28. **frontend/src/features/requirements/builder/useBuilderPreview.test.ts** (NEW)
    - Test debounce, stale request handling, abort on new request.
    - Reason: Preview logic.
    - Dependencies: useBuilderPreview.
    - Risk: medium.

---

## 23. Implementation Phases

**Phase 1: Project Artifact Type Foundation**

- Add Project.artifactType field (schema, migration, types).
- Update ProjectResponse interface.
- Update Project creation UI to allow artifactType selection (MVP: USER_STORY only, no select control needed, just show constant).
- Risk: low. Blocking for all other work.

**Phase 2: Structured AC Data Contract**

- Update TreeNode interface.
- Update ECOMMERCE_TREE with structured AC + UUIDs.
- Update seed-database.ts to handle new AC shape.
- Test seed output structure.
- Risk: medium. Affects all library items.

**Phase 3: Selection State Management (Frontend)**

- Implement useBuilderSelection hook.
- Test all edge cases (parent/child interactions, lazy loading, AC selection).
- Integrate with existing library pane structure.
- Risk: high. Core to new UX.

**Phase 4: Hierarchical Tree Selection (Frontend)**

- Modify BuilderLibraryNode to render tri-state checkbox.
- Integrate with useBuilderSelection.
- Test node interactions.
- Risk: medium. Builds on Phase 3.

**Phase 5: Granular AC Selection (Frontend)**

- Create BuilderAcceptanceCriteriaPane component.
- Integrate AC selection into useBuilderSelection.
- Display selectable AC for chosen item.
- Risk: medium.

**Phase 6: Rendering Format Support (Backend)**

- Modify RenderInput interface.
- Implement AC filtering + format transformation in RenderingService.
- Add BULLET_POINTS output logic.
- Test both formats.
- Risk: medium. Affects RenderingService (critical service).

**Phase 7: Live Preview Endpoint (Backend)**

- Add savePreview() to RequirementBuilderService.
- Add POST /builder/preview route.
- Test endpoint returns RenderedOutput only, no RequirementVersion.
- Risk: low. New method, reuses existing logic.

**Phase 8: Live Preview Frontend Integration**

- Implement useBuilderPreview hook.
- Add debounce + stale request protection.
- Integrate with RequirementBuilderPage.
- Test preview updates on selection changes.
- Risk: medium. Async/cancel logic.

**Phase 9: Builder UI Redesign**

- Overhaul RequirementBuilderPage: remove "Generate" button, add format selector, add selection outline pane.
- Integrate all new components (BuilderSelectionOutline, BuilderFormatSelector, BuilderAcceptanceCriteriaPane).
- Update API calls to use new BuildRequirementVersionDto fields.
- Risk: high. Major UI change.

**Phase 10: Save/Persistence Integration**

- Modify RequirementBuilderService.saveSelections() to pass acceptanceCriteriaFormat to backend.
- Update RequirementVersionResponse to include format field.
- Persist format in RequirementVersion.
- Test saved version has correct format + AC.
- Risk: low. Existing flow, additive changes.

**Phase 11: Testing & Regression**

- Comprehensive test suite for all new components/hooks/services.
- End-to-end test of full Builder flow (select, preview, save).
- Backward-compat testing (old Projects/Requirements/Versions work unchanged).
- Regression testing of unchanged features (project list, requirement list, version history, etc.).
- Risk: medium. Large test surface area.

---

## 24. MVP Scope Verification

**IN MVP (implemented):**

✓ USER_STORY artifact type (Project.artifactType).
✓ GHERKIN format (default, existing TemplateEngine).
✓ BULLET_POINTS format (new transformation logic).
✓ Hierarchical selection (tri-state tree, parent cascade, partial state).
✓ Parent cascade (select parent, all descendants selected).
✓ Partial/indeterminate state (child deselected, parent partial).
✓ Child deselection (explicit exclusion from parent selection).
✓ Child reselection (re-add after exclusion, remove from excludedNodeIds).
✓ Granular AC selection (selectedAcceptanceCriteriaIds model).
✓ Live preview (debounced, no "Generate" button).
✓ Debounce (~300ms).
✓ Stale-request protection (AbortController + requestId).
✓ Save/persistence (RequirementVersion with format field).

**OUT OF MVP (deferred, not implemented):**

✗ ERD artifact type (future phase, not built).
✗ Multiple artifact types per Project (design allows, but only USER_STORY implemented).
✗ Epic hierarchy (out of scope, not in Library schema).
✗ AI generation (out of scope, violates MVP principle of deterministic/auditable logic).
✗ Collaboration features (out of scope).
✗ Comments on versions (out of scope).
✗ Notifications (out of scope).
✗ Analytics (out of scope).
✗ Jira export (out of scope).
✗ New infrastructure (AWS Lambda, message queues, etc.) — not needed, deterministic rendering only.
✗ New external services (LLMs, APIs) — not needed.
✗ New AcceptanceCriteria DB entity — not needed, Mixed content sufficient.

---

## 25. Risks

**High risk:**

1. **Selection state complexity:** Tri-state tree with lazy loading + exclusions is intricate. Bug in parent/child propagation affects entire selection model. Mitigation: comprehensive unit tests before integration. Test matrix: selected/partial/unselected states × lazy-load scenarios × AC granularity.

2. **Stale request race condition:** If preview request finishes out-of-order, UI shows old data. Mitigation: AbortController + requestId checks. Test with artificial delays.

3. **Rendering logic change:** RenderingService is critical path. AC filtering + format transformation could break existing User Story output. Mitigation: extensive RenderingService.spec tests. Regression test against seed library output.

4. **Backward-compat on old versions:** Existing RequirementVersions lack acceptanceCriteriaFormat. Default to GHERKIN may not match original intent. Mitigation: add migration note in docs. Accept as known limitation (user can re-save to capture format intent).

**Medium risk:**

5. **Seed data migration:** Restructuring AC from strings to objects with UUIDs could fail if seed-database.ts logic wrong. Mitigation: test seed output structure before deploying.

6. **Performance with large library:** 100+ items + lazy loading + recursive tree rendering could be slow. Mitigation: profile in dev. If slow, defer client-side rendering optimization to Phase 2 (memoization, virtualization).

7. **API contract changes:** New endpoint + new DTOs. Old clients may break if validation strict. Mitigation: new fields optional in DTO. Old clients omit them, server defaults apply.

8. **Format transformation accuracy:** Gherkin-to-Bullet Points transformation is deterministic but needs review by product. Mitigation: show examples to product before implementation. Adjust transformation rules if needed.

**Low risk:**

9. **Project.artifactType migration:** Simple, one-time operation. Default to USER_STORY covers all existing Projects. No backward-compat issue.

10. **RequirementVersion.acceptanceCriteriaFormat optional field:** Field optional on MongoDB, defaults on read. Safe.

11. **Component composition:** New components (BuilderSelectionOutline, BuilderFormatSelector, BuilderAcceptanceCriteriaPane) are isolated. Failures contained.

---

## 26. Final Recommended Architecture

**Separation of concerns (strictly enforced):**

```
User selects item
  ↓
SelectionState.onSelectParent/onSelectChild/onSelectAC
  ↓
SelectionState tri-state tree + selectedAcceptanceCriteriaIds updated
  ↓
Preview trigger (debounced)
  ↓
Render request payload: { selections (flat IDs), selectedAcceptanceCriteriaIds, acceptanceCriteriaFormat, ... }
  ↓
Backend RequirementBuilderService.savePreview() or saveSelections()
  ↓
RenderingService.render():
  1. Filter selections by selectedAcceptanceCriteriaIds
  2. Build context from filtered selections
  3. Evaluate generation rule (unchanged)
  4. Render template (unchanged)
  5. Transform AC per acceptanceCriteriaFormat (NEW)
  6. Return RenderedOutput
  ↓
Response: { renderedOutput } (preview) or persist RequirementVersion (save)
  ↓
Frontend renders preview pane OR success toast + version created
```

**Data flow (strictly layered):**

| Layer | Responsibility | Isolation |
|-------|---|---|
| LibraryItem | Source content, immutable, reusable | No selection logic, no rendering |
| SelectionState | What user chose, transient, tri-state | No LibraryItem queries, no rendering |
| AC Configuration | Format choice (GHERKIN/BULLET_POINTS), ephemeral | No selection logic |
| Rendering | Transform selection + config to output, deterministic | No persistence, no state mutation |
| RequirementVersion | Persisted immutable result | No selection or rendering logic |

**API design (minimal, focused):**

- POST /builder (exists): save full version, persist.
- POST /builder/preview (new): render preview only, no persist.
- Both: same request shape, same validation, same rendering logic. Differ only in output destination.

**Frontend state (co-located):**

- SelectionState: manage in useBuilderSelection hook. Rebuild from library structure on page load.
- Preview: manage in useBuilderPreview hook. Auto-refresh on SelectionState change.
- Format: manage in RequirementBuilderPage (simple enum, triggers preview refresh).

**Testing strategy (comprehensive):**

- Unit tests: SelectionState reducer, format transformation, AC filtering.
- Integration tests: RenderingService with new parameters.
- E2E tests: full Builder flow from selection to save.
- Regression tests: unchanged features still work.

---

## 27. Implementation Checklist

**Database & Schema**

- [ ] Add Project.artifactType (schema, immutable, default USER_STORY).
- [ ] Add RequirementVersion.acceptanceCriteriaFormat (optional, default GHERKIN).
- [ ] Create migration: backfill existing Projects with USER_STORY.
- [ ] Update frontend types (ProjectResponse, RequirementVersionResponse).

**Seed Data**

- [ ] Update TreeNode interface for structured AC with UUIDs.
- [ ] Restructure ECOMMERCE_TREE AC data.
- [ ] Test seed-database.ts generates correct MongoDB structure.

**Backend Services**

- [ ] Update RenderInput interface.
- [ ] Implement AC filtering in RenderingService.
- [ ] Implement Bullet Points transformation in RenderingService.
- [ ] Add savePreview() method to RequirementBuilderService.
- [ ] Add /builder/preview route to RequirementBuilderController.
- [ ] Update BuildRequirementVersionDto validation.

**Backend Tests**

- [ ] RenderingService: test both formats, AC filtering, missing variables.
- [ ] RequirementBuilderService: test preview does not persist.

**Frontend Selection State**

- [ ] Implement useBuilderSelection hook.
- [ ] Test parent/child select/deselect.
- [ ] Test partial state transitions.
- [ ] Test lazy-loaded child inheritance.
- [ ] Test AC selection/deselection.

**Frontend Preview**

- [ ] Implement useBuilderPreview hook.
- [ ] Test debounce prevents rapid requests.
- [ ] Test stale response discarded.
- [ ] Test AbortController cancels on new request.

**Frontend Components**

- [ ] Update RequirementBuilderPage (remove button, add live preview, add format selector).
- [ ] Update BuilderLibraryNode (tri-state checkbox).
- [ ] Create BuilderSelectionOutline (optional, shows selected tree).
- [ ] Create BuilderFormatSelector (radio/dropdown GHERKIN/BULLET_POINTS).
- [ ] Create BuilderAcceptanceCriteriaPane (individual AC checkboxes).

**Frontend Integration**

- [ ] Wire all new components into RequirementBuilderPage.
- [ ] Update API client (add previewRequirement function).
- [ ] Test full flow: select → preview updates → save creates version with format.

**Testing**

- [ ] Unit tests: all new hooks, services, transformation logic.
- [ ] Integration tests: RenderingService with new config.
- [ ] E2E tests: Builder flow (select, preview, format change, save).
- [ ] Regression tests: existing features unchanged (project list, requirement list, version history, etc.).
- [ ] Backward-compat tests: old Projects/Requirements/Versions work unchanged.

**Documentation**

- [ ] Update API docs: new /builder/preview endpoint.
- [ ] Update seed data docs: new AC structure.
- [ ] Add ADR: Module 71 decisions (selection state model, format transformation rules, etc.).

---

## End of Specification

STOP. Specification complete. No implementation performed. No files modified. No migrations created. No code written. Specification ready for implementation phase.
