# Requirement Builder UX/Architecture Analysis

## 1. Current Architecture

**Backend state:**
- `Project` schema: ownerType, name, status, brief fields. NO artifactType.
- `Requirement` schema: title, status, projectId, currentVersionId. NO custom fields.
- `RequirementVersion` schema: selectionsSnapshot (array), customContent, renderedOutput (userStoryTitle, description, acceptanceCriteria in Given/When/Then).
- `LibraryItem` schema: recursive tree (parentId), type (Feature/Flow/Template/GenerationRule), content (Mixed).
- Rendering: RenderingService deterministic, template + generation rule transform selections into fixed Given/When/Then acceptanceCriteria.
- Builders control: manual "Generate" button. Selection: Map<id, LibraryItemResponse>. No tree state.

**Frontend state:**
- BuilderLibraryPane: library tree with lazy-load children, checkbox selection per item, no parent-child semantics.
- BuilderLibraryNode: one item per node, expand/collapse, checkbox triggers onSelect callback, passed selected flag is scalar boolean (not hierarchical).
- RequirementBuilderPage: selectedItems Map, selectedTemplate, selectedGenerationRule. Button click generates version. Preview only after generation.
- BuilderItemSelector: flat list of items by type (TEMPLATE, GENERATION_RULE), radio-style single select.
- CreateRequirementDialog: title only, no artifact type choice.

**Seed data:**
- ECOMMERCE_TREE: hierarchical Features/Flows with acceptanceCriteria strings in metadata.
- TEMPLATES (8): userStory template string + fixed acceptanceCriteria shape (given/when/then).
- GENERATION_RULES (6): empty condition/action shapes, ready for logic but not wired.
- No acceptance criteria format variants (Gherkin vs Bullet Points) in seed.

---

## 2. Current Problems

1. **No artifact type**. Projects created without knowing what will be built. Builder assumes User Story only.
2. **Flat selection**. Parent selection = select one parent item. Does not cascade. Deselecting child not possible (no partial state).
3. **Manual preview**. User clicks "Generate," waits for server render. Every change requires re-click. Not live.
4. **Single AC format**. Only Given/When/Then rendered. Product asks for Gherkin *or* Bullet Points choice, not both always.
5. **Lazy-loaded children not addressed in selection**. Click parent, parent goes into Map. Children not loaded/selected if hidden.
6. **No outline view**. Selected items list shows flat items, not the hierarchy user actually selected from.
7. **Seed data has AC metadata in strings, not structured**. "Email is required" stored as plain text, can't granularly select it.
8. **Rendering doesn't know artifact type**. RenderingService always outputs Given/When/Then; no format polymorphism.

---

## 3. Target Architecture

**Separation of concerns:**
- LibraryItems (source content, reusable, immutable in use)
- SelectionState (what user chose from library, transient, hierarchical)
- ArtifactConfiguration (artifact type, format choices, ephemeral during build)
- Rendering (transforms selection + config into output)
- RequirementVersion (persisted immutable result)

**Selection model:**
Explicit tri-state tree: each node { id, selected (true/false/partial), children: [] }. Root-level selected items tracked; children loaded on demand. Partial = child deselected while parent selected.

**Live rendering:**
Client-side if deterministic and cheap (format change). Server-side if rule evaluation needed, debounced, cancels stale requests.

**Acceptance criteria:**
Structured in LibraryItem.content as { acceptanceCriteria: [ { id, text/given/when/then } ] }. Renderer outputs Gherkin or BulletPoints per config. Granular selection per criterion if architecture supports.

---

## 4. Selection State Design

**Current:** Map<string, LibraryItemResponse>. Flat, boolean (in or out).

**Problem:** Cannot represent "parent selected but child deselected." Cannot know which descendants of unloaded parent are selected.

**Recommended:** SelectionNode tree + SelectedIds set.

```
SelectionNode {
  nodeId: string
  type: 'selected' | 'partial' | 'unselected'
  children: SelectionNode[]
}

SelectedIds: Set<string>  // flat set of all selected leaf ids, for API payload
PartialIds: Set<string>   // ids with partial children
```

**Why robust:**
- Parent select → mark node 'selected', add all current+future descendants to SelectedIds.
- Child deselect → move parent to 'partial', remove child from SelectedIds, keep parent node.
- Child reselect → add back to SelectedIds.
- Lazy load: if parent 'selected' and child newly loaded, child starts 'selected'.
- Rendering: SelectedIds sent to backend; backend mirrors immutably in RequirementVersion.selectionsSnapshot.
- Persistence: store SelectedIds (flat list), rebuild tree shape on load from library structure.

**API shape:** selections: [{ libraryItemId, nodeDepth?, parentPath? }] OR just libraryItemId list (backend reconstructs hierarchy for display).

---

## 5. Hierarchical Tree Design

**Current:** BuilderLibraryNode recursively renders children on expand, checkbox toggle calls onSelect(item).

**Target:**
- Node component receives selectionState (tri-state from SelectionNode tree).
- Clicking parent checkbox calls onSelectParent(nodeId) → propagates to all descendants in SelectionNode tree.
- Clicking child checkbox calls onSelectChild(nodeId) → toggles child, marks parent partial if needed.
- Expand/collapse toggles visibility; does not change selection.
- Children loaded on expand (current behavior preserved).

**Partial state visual:** parent row shows checkmark with indeterminate icon if any child unselected. Child rows show checkmark normally.

**Implementation:** extract tree building from lazy-load query into SelectionState slice (Redux, Zustand, or useState + reducer). Tree shape mirrors actual library structure (Feature → Feature → Flow).

---

## 6. Acceptance Criteria Design

**Current:** LibraryItem.content is Mixed, no fixed schema. Seed data stores acceptanceCriteria as string array in metadata, not structured. RenderingService outputs Given/When/Then from template only.

**Recommended:** Keep Mixed for backwards-compat, adopt convention:

```
LibraryItem.content: {
  ...other fields...
  acceptanceCriteria?: [
    {
      id: "ac-uuid",
      text: "Email is required"  // bullet-point text
    }
  ]
}
```

OR keep Gherkin in template, let TemplateEngine render to BulletPoints on demand.

**Why:** Avoids new AcceptanceCriteria LibraryItem type. AC data stays in Feature/Flow content. Rendering controls output format.

**Granular selection:** If user can select individual criteria, selections sent as:
```
selections: [
  { libraryItemId: "flow-id", acceptanceCriteriaIds: ["ac-1", "ac-3"] }
]
```
Backend's RenderingService filters AC before rendering.

**For MVP:** Assume all AC from selected items included. Granular selection is OPTIONAL, deferred.

---

## 7. Artifact Configuration Design

**Current:** None. Builder assumes User Story.

**Add to Project schema:** artifactType (enum: USER_STORY, ... others deferred to Phase 2).

**Add to Builder state:** acceptanceCriteriaFormat (enum: GHERKIN, BULLET_POINTS, only if artifactType === USER_STORY).

**UX placement:**
- Project creation: radio or dropdown to pick artifact type.
- Project details: show artifact type, allow edit (backend decision: mutable or immutable).
- Builder header: show artifact type, show format picker if USER_STORY.

**Data model:**
```
Project { artifactType: 'USER_STORY' }
BuilderState { acceptanceCriteriaFormat: 'GHERKIN' }
RequirementVersion { artifactType, acceptanceCriteriaFormat? } // optional, denorm for clarity
```

**Why:** User declares intent upfront. Builder respects it. Rendering is polymorphic per artifact type + format.

---

## 8. Live Preview / Rendering Design

**Current:** Manual "Generate" button calls saveSelectionsMutation, which renders server-side, persists RequirementVersion, returns preview.

**Target:** Auto-trigger rendering on selection/format change.

**Architecture:**
1. Client selection change → debounce 300ms.
2. Call new endpoint `/projects/:id/requirements/:rid/builder/preview` (POST, same payload as save, no mutation).
3. Returns { renderedOutput } without persisting.
4. User clicks "Save" → POST `/builder/selections` → same render but persists RequirementVersion.

**Alternative (client-side if deterministic):**
- TemplateEngine ported to TypeScript/JS.
- Client renders preview immediately after selection change.
- Only requires template.components + context built from selections.
- Avoids N requests if selection changes rapidly.

**Recommendation:** Start server-side preview endpoint (less risk, reuses existing RenderingService logic). If perf acceptable, move template rendering client-side in Phase 2.

**Live behavior:**
- Select item → preview updates in 300ms.
- Deselect item → preview updates in 300ms.
- Change format → preview updates immediately (client-side template swap if possible).
- No "Generate Preview" button. User never waits for manual action.

---

## 9. API Changes

**New endpoints (REQUIRED):**

1. `POST /projects/:projectId/requirements/:requirementId/builder/preview`
   - Same payload as `POST /builder/selections`
   - Returns `{ renderedOutput: RenderedOutput }`
   - Does NOT persist RequirementVersion
   - Used for live preview feedback

2. `GET/PUT /projects/:projectId` artifact-type field in response/request
   - GET includes `artifactType`
   - PUT accepts `artifactType` update (or immutable, decide separately)

**Modified endpoints (REQUIRED):**

1. `POST /builder/selections` (build-requirement-version.dto.ts)
   - Add optional `acceptanceCriteriaFormat: 'GHERKIN' | 'BULLET_POINTS'`
   - Backend validates against Project.artifactType
   - RenderingService respects format in output

2. `GET /builder/context`
   - Include current `Project.artifactType` in response

**No breaking changes.** Existing endpoints remain. New/modified are backwards-compatible (format defaults to GHERKIN if absent).

---

## 10. Database Changes

**Project schema (REQUIRED):**
- Add `artifactType: enum('USER_STORY', ...) = 'USER_STORY'` default for MVP.

**RequirementVersion schema (OPTIONAL):**
- Add `acceptanceCriteriaFormat: enum('GHERKIN', 'BULLET_POINTS')` for denormalization clarity.
- Storing format allows re-render with different format later without losing original intent.

**LibraryItem schema (NOT NEEDED):**
- No schema change. Accept Mixed.content as-is. Convention-driven (metadata can include structured AC).

**Index changes (NOT NEEDED).**

**Migration:** Add artifactType to existing Projects, default to 'USER_STORY'. No data loss.

---

## 11. Frontend Changes

**Components (REQUIRED):**

1. **ProjectCreationDialog** (or existing form)
   - Add artifactType selector (radio/dropdown).
   - Only 'USER_STORY' for MVP. Others greyed out.

2. **RequirementBuilderPage refactor**
   - Replace `selectedItems: Map<string, LibraryItemResponse>` with SelectionState tree.
   - Replace manual `handleGenerate` button with auto-debounced preview refresh.
   - Add format selector (visible only if artifactType === USER_STORY).
   - Call preview endpoint on selection/format change, not just on Generate click.
   - "Save" button still exists; it persists RequirementVersion after preview looks correct.

3. **BuilderLibraryPane/Node refactor**
   - Pass tri-state selection down (selected/partial/unselected).
   - Implement parent-select → descendant-select logic.
   - Deselect child → parent becomes partial.
   - Reselect child → parent reverts to selected if all children now selected.

4. **BuilderItemSelector** (for Template/GenerationRule)
   - Keep as-is (single-select radio). No hierarchy needed.

5. **New AcceptanceCriteriaFormatSelector**
   - Toggle or radio: GHERKIN vs BULLET_POINTS.
   - Only shown if PROJECT.artifactType === USER_STORY.
   - Trigger preview refresh on toggle.

**State management (REQUIRED):**
- Move selection from local useState to reducer or Zustand store.
- SelectionState tree + SelectedIds set.
- Format state.
- Preview loading/error state.

**No breaking changes:** buildQuestionPathFor/detailsPathFor routes unchanged. ProjectId/RequirementId routes unchanged.

---

## 12. Backend Changes

**RenderingService (REQUIRED):**
- Add `acceptanceCriteriaFormat` parameter to RenderInput.
- TemplateEngine or GenerationRuleEngine applies format logic.
- Output AcceptanceCriteria as Given/When/Then (Gherkin) OR bullet-point text.

```typescript
// Gherkin (current)
acceptanceCriteria: [
  { given: '...', when: '...', then: '...' }
]

// Bullet Points (new)
acceptanceCriteria: [
  { text: 'Email is required' },
  { text: 'Password must be 8+ chars' }
]
```

**Backwards compat:** RenderedOutput schema must accept both shapes (union type or keep Mixed).

**RequirementBuilderService (REQUIRED):**
- Accept and validate `acceptanceCriteriaFormat` in BuildRequirementVersionDto.
- Pass to RenderingService.render().
- Store in RequirementVersion (optional denorm).

**RenderingService: preview endpoint (REQUIRED):**
- Extract render logic into `previewSelections(input)` method.
- New endpoint calls this, returns preview without persistence.

**GenerationRuleEngine (OPTIONAL):**
- Currently empty condition/action. No logic to implement yet.
- Condition/action shapes ready for future rules. Skip for MVP.

**Template format variants (OPTIONAL):**
- Templates currently have one userStory + one acceptanceCriteria shape.
- Could add format variants to Template.components (e.g., components.acceptanceCriteria.gherkin vs. .bulletPoints).
- For MVP: render template's given/when/then and transform to bullet points if format requested.

**ProjectService (REQUIRED):**
- Validate artifactType in create/update.
- Only allow USER_STORY for MVP.

---

## 13. Seed Data Impact

**ECOMMERCE_TREE changes (OPTIONAL):**
- Current: acceptanceCriteria as string arrays in metadata.
- Adopt convention: move structured AC to LibraryItem.content.acceptanceCriteria array.
- Example:
  ```
  {
    name: 'Register with Email',
    type: Flow,
    content: {
      acceptanceCriteria: [
        { id: 'ac-001', text: 'Email validation must comply with RFC 5321' },
        { id: 'ac-002', text: 'Password strength requirements must be visible' }
      ]
    }
  }
  ```
- **NOT required** for MVP if templates always provide AC format. Optional if granular selection needed later.

**TEMPLATES changes (OPTIONAL):**
- Add bulletPoint format variant to Template.components:
  ```
  components: {
    userStory: '...',
    acceptanceCriteria: {
      gherkin: [ { given: '...', when: '...', then: '...' } ],
      bulletPoints: [ { text: '...' } ]
    }
  }
  ```
- Or keep single format in template, render client/server transforms on demand.
- For MVP: assume Gherkin in template, transform to BulletPoints in RenderingService if requested.

**GENERATION_RULES:** No changes needed. Already placeholder.

---

## 14. Testing Strategy

**Unit tests (REQUIRED):**
1. SelectionState reducer: parent select/deselect, child select/deselect, partial state.
2. RenderingService: accept acceptanceCriteriaFormat, output correct shape.
3. TemplateEngine: transform given/when/then to bullet points.

**Integration tests (REQUIRED):**
1. Builder flow: select parent → children auto-selected → preview matches.
2. Format toggle: switch format → preview updates correctly.
3. Preview endpoint: POST /preview returns preview without persisting RequirementVersion.
4. Save after preview: preview state matches persisted RequirementVersion.

**Component tests (REQUIRED):**
1. BuilderLibraryNode: tri-state checkbox visual.
2. FormatSelector: visible only for USER_STORY, toggle updates preview.
3. RequirementBuilderPage: selection changes trigger preview, not manual button.

**E2E tests (OPTIONAL):**
1. Create project with USER_STORY artifact type.
2. Build requirement: select parent, deselect child, preview live updates.
3. Switch format, preview updates.
4. Save requirement, verify RequirementVersion has correct selections + format.

---

## 15. Files That Would Need Changes

**Backend (REQUIRED):**
- `backend/src/projects/schemas/project.schema.ts` — add artifactType enum
- `backend/src/projects/dto/create-project.dto.ts` — add artifactType field
- `backend/src/projects/dto/update-project.dto.ts` — add artifactType field
- `backend/src/requirements/builder/requirement-builder.service.ts` — add preview method
- `backend/src/requirements/builder/requirement-builder.controller.ts` — add preview endpoint
- `backend/src/requirements/builder/dto/build-requirement-version.dto.ts` — add acceptanceCriteriaFormat field
- `backend/src/rendering/rendering.service.ts` — accept acceptanceCriteriaFormat, output both shapes
- `backend/src/rendering/engines/template-engine.ts` — add bullet-point transform logic
- `backend/src/projects/projects.service.ts` — validate artifactType
- `backend/src/requirement-versions/schemas/requirement-version.schema.ts` — optional denorm field

**Frontend (REQUIRED):**
- `frontend/src/features/requirements/builder/RequirementBuilderPage.tsx` — refactor selection state, live preview, remove manual Generate button
- `frontend/src/features/requirements/builder/BuilderLibraryPane.tsx` — pass tri-state selection
- `frontend/src/features/requirements/builder/BuilderLibraryNode.tsx` — handle tri-state, parent/child cascading
- `frontend/src/features/requirements/components/CreateRequirementDialog.tsx` — no change (artifact type set at project level, not requirement)
- `frontend/src/routes/pages/ProjectDetailsPage.tsx` or equivalent — show artifact type in project view
- `frontend/src/types/library-items.ts` or types — define SelectionState, tri-state enum
- New: `frontend/src/features/requirements/builder/BuilderAcceptanceCriteriaFormatSelector.tsx` — new component
- New: `frontend/src/features/requirements/builder/useBuilderSelection.ts` — custom hook/reducer for SelectionState

**Optional (OPTIONAL):**
- `backend/src/seeds/professional-library-data.ts` — structure AC in content (not required if template-only)
- Type definitions for SelectionState, PartialState.

**No changes needed:**
- Library-item endpoints (they already serve tree).
- Template/GenerationRule endpoints (use existing shape).
- RequirementVersion response types (extend, don't break).
- Test files (create new, don't modify existing unless adding assertions).

---

## 16. Migration / Backward Compatibility

**Schema migration (simple):**
```javascript
// Pseudo-code
db.projects.updateMany(
  {},
  { $set: { artifactType: 'USER_STORY' } }
)
```

**API backwards-compat:**
- Old client (no acceptanceCriteriaFormat) → backend defaults to GHERKIN.
- New client (with format) → backend respects it.
- RenderedOutput.acceptanceCriteria always Given/When/Then shape for now; add union type if bullet points added.

**Data compat:**
- Existing RequirementVersion documents have no format field; assume GHERKIN.
- New versions include format denorm.
- No re-render of old versions needed unless explicitly requested.

**Feature flags (NOT needed for MVP).**
- Format is user-chosen, not feature-flagged.
- artifactType defaults to USER_STORY; no toggle needed.

---

## 17. Risks and Edge Cases

**Lazy load + parent select:**
- User selects parent before children loaded.
- Children eventually load; must check if parent selected and auto-select them.
- **Mitigation:** SelectionState reducer checks ancestry; loaded children inherit parent state.

**Circular descendants:**
- LibraryItem parentId can create cycles (MongoDB doesn't enforce FK).
- Backend API should already reject; builder assumes valid tree.
- **Mitigation:** Query layer includes cycle detection or frontend assumes queries return valid trees.

**Partial state + rendering:**
- User deselects child from partially-selected parent.
- Both remain in SelectedIds (child deselected in UI but ID still sent).
- **Mitigation:** SelectedIds set is single source of truth; after deselect, removed from set before API call.

**Format not persisted in old RequirementVersion:**
- Re-render old version → what format to use?
- **Mitigation:** Default to GHERKIN if not stored. Or require format on re-render request.

**Multiple artifact types in tree:**
- Parent Feature has Feature child and Flow child.
- User selects parent → should both be selected even though types differ?
- **Assumption:** Yes, hierarchy is primary. Type-filtering only at builder level (e.g., "select only Flows").
- **Mitigation:** SelectionState is type-agnostic. Builder passes selectableTypes to LibraryPane to grey out non-matching items.

**Performance: large tree + live preview:**
- Every selection change → API call → render.
- Debounce 300ms mitigates rapid clicks.
- **Mitigation:** Preview endpoint is read-only; no lock contention.

---

## 18. MVP Scope Check

**In MVP:**
- Project.artifactType = 'USER_STORY' only. Others deferred.
- Acceptance Criteria Format: GHERKIN and BULLET_POINTS supported (user chooses).
- Hierarchical selection: supported (parent select cascades).
- Live preview: supported (debounced auto-trigger).
- Granular AC selection: NOT supported (all AC from selected items included). Deferred Phase 2.
- Template variants: NOT needed (single template per type, format transform in renderer).

**Out of MVP:**
- Multi-artifact projects (one project, multiple artifact types).
- AI-generated AC or templates.
- Collaboration / comments on builder.
- Export to Jira.
- Nested artifact types (e.g., Epic → User Story).
- ProjectType choice beyond USER_STORY.

**Scope preserved:** MVP_Scope.md unchanged. Builder is a refinement of "Requirement Customization" and "User Story Generation", not an expansion.

---

## 19. Recommended Implementation Order

1. **Database + Backend Foundation**
   - Add `Project.artifactType` enum field.
   - Add endpoint validation in ProjectService.
   - Migrate existing projects to 'USER_STORY'.

2. **Rendering Polymorphism**
   - Extend RenderingService to accept acceptanceCriteriaFormat.
   - Implement bullet-point transform in TemplateEngine or new formatter.
   - Add preview endpoint (POST /builder/preview).

3. **Frontend Selection State**
   - Build SelectionState reducer/hook (tri-state tree, SelectedIds set).
   - Update BuilderLibraryPane and BuilderLibraryNode to use new state.
   - Add cascading select/deselect logic.

4. **Live Preview Integration**
   - Replace manual Generate button with auto-trigger on selection change.
   - Add format selector component.
   - Debounce preview requests.

5. **Artifact Configuration UI**
   - Add artifactType selector to project creation.
   - Show artifact type in project details.
   - Show format selector in builder (visible for USER_STORY only).

6. **Testing & Refinement**
   - Unit tests for selection state.
   - Integration tests for preview flow.
   - E2E test for full builder workflow.

7. **Seed Data (Optional)**
   - Structure AC in LibraryItem.content if granular selection desired in Phase 2.
   - For MVP, can leave as-is; template is source of truth.

---

## 20. Final Recommendation

**Proceed with full redesign. All product decisions are implementable within MVP scope.**

**Key architectural wins:**
- Clear separation: artifact type → format selection → live render.
- Hierarchical selection without new database entities (pure client-side state).
- Acceptance criteria format polymorphism (no new DB fields, purely rendering-side).
- Live preview (preview endpoint + debounce, no persistence overhead).
- Backwards-compatible (default format, default artifact type).

**Effort estimate (rough):**
- Database: 2-3 hours (schema, migration).
- Backend rendering: 4-6 hours (format logic, preview endpoint).
- Frontend state: 6-8 hours (SelectionState reducer, tree cascading).
- Frontend UI: 4-6 hours (format selector, live trigger, component updates).
- Testing: 6-8 hours (unit + integration + E2E).
- **Total: ~30-40 hours (1-2 weeks, 1-2 eng).**

**No blockers. No new infrastructure. All existing APIs can be extended incrementally.**

**Decision: APPROVED for implementation. Proceed to Module X detailed design.**

---

## Classification Summary

| Change | Type | Requirement |
|--------|------|-------------|
| Project.artifactType field | Schema | REQUIRED |
| Live preview endpoint | API | REQUIRED |
| acceptanceCriteriaFormat in DTO | API | REQUIRED |
| RenderingService format logic | Backend logic | REQUIRED |
| SelectionState tri-state reducer | Frontend state | REQUIRED |
| BuilderLibraryNode tri-state UI | Frontend UI | REQUIRED |
| Format selector component | Frontend UI | REQUIRED |
| Auto-trigger preview | Frontend behavior | REQUIRED |
| RequirementVersion.acceptanceCriteriaFormat denorm | Schema | OPTIONAL |
| Structured AC in LibraryItem.content | Seed data | OPTIONAL |
| Template format variants | Seed data | OPTIONAL |
| Granular AC selection UI | Frontend | NOT NEEDED (Phase 2) |
| Multi-artifact projects | Architecture | NOT NEEDED (Phase 2) |
| AI templates/rules | Backend | NOT NEEDED (Phase 2) |
