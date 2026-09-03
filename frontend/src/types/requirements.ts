// Mirrors backend/src/requirements/{schemas/requirement.schema.ts,
// interfaces/requirement-response.interface.ts,
// interfaces/requirement-version-response.interface.ts} and
// backend/src/requirement-versions/schemas/requirement-version.schema.ts
// verbatim — no field invented beyond what those files actually declare.

// requirement.schema.ts RequirementStatus. Module 56 formally decided (Option
// 1, docs/modules/Module_56_Requirement_Status_Lifecycle_Decision.md §10)
// that no transition graph is enforced for MVP: the frontend must not offer
// any status-change control beyond the existing archive() action, and must
// not imply in_progress/completed are reachable through this UI.
export type RequirementStatus = 'draft' | 'in_progress' | 'completed' | 'archived';
export type AcceptanceCriteriaFormat = 'GHERKIN' | 'BULLET_POINTS';

export interface RequirementResponse {
  id: string;
  projectId: string;
  companyId?: string;
  businessId?: string;
  title: string;
  status: RequirementStatus;
  currentVersionId?: string;
  createdBy: string;
}

export interface AcceptanceCriterion {
  given: string;
  when: string;
  then: string;
}

export interface RenderedOutput {
  userStoryTitle: string;
  userStoryDescription: string;
  acceptanceCriteria: AcceptanceCriterion[];
}

// selectionsSnapshot/templateSnapshot/generationSnapshot are typed `unknown`
// on the backend's own RequirementVersionResponse interface — this module
// only ever displays renderedOutput/versionNumber/createdAt/createdBy from a
// version, so no narrower shape is invented for the fields the backend
// itself left as `unknown`.
export interface RequirementVersionResponse {
  id: string;
  requirementId: string;
  versionNumber: number;
  selectionsSnapshot: unknown[];
  customContent?: Record<string, unknown>;
  renderedOutput: RenderedOutput;
  templateSnapshot: unknown;
  generationSnapshot: unknown;
  acceptanceCriteriaFormat?: AcceptanceCriteriaFormat;
  createdBy: string;
  createdAt: string;
}
