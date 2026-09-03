import type { AcceptanceCriterionText } from './generation-rule-engine';

export interface RenderSelectionInput {
  libraryItemId: string;
  type: string;
  version: number;
  name: string;
  content?: Record<string, unknown>;
}

export interface RenderInput {
  requirementTitle: string;
  selectionsSnapshot: RenderSelectionInput[];
  customContent?: Record<string, unknown>;
  templateItem: TemplateItem | null;
  generationRuleItem: GenerationRuleItem | null;
  acceptanceCriteriaFormat?: 'GHERKIN' | 'BULLET_POINTS';
}

export interface TemplateItem {
  id: string;
  components?: TemplateComponents;
}

export interface TemplateComponents {
  userStory?: string;
  acceptanceCriteria?: { given: string; when: string; then: string }[];
}

export interface GenerationRuleItem {
  condition?: unknown;
  action?: unknown;
}

export interface RenderedOutput {
  userStoryTitle: string;
  userStoryDescription: string;
  acceptanceCriteria: AcceptanceCriterionText[];
}

export interface RenderResult {
  renderedOutput: RenderedOutput;
}
