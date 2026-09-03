export interface RenderSelectionInput {
  libraryItemId: string;
  type: string;
  version: number;
  name: string;
  content?: Record<string, unknown>;
}

export interface RenderInput {
  /** Becomes `renderedOutput.userStoryTitle` — the Requirement's own title (Module 46 judgment call; see the doc). */
  requirementTitle: string;
  selectionsSnapshot: RenderSelectionInput[];
  /** User customization — merged over Library-provided variables, never the reverse (see the doc, "Customization"). */
  customContent?: Record<string, unknown>;
  templateItemId: string;
  generationRuleItemId: string;
  acceptanceCriteriaFormat?: 'GHERKIN' | 'BULLET_POINTS';
  selectedAcceptanceCriteriaIds?: Record<string, string[]>;
  userId: string;
}
