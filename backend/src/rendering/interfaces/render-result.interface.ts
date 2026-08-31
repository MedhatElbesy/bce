import { AcceptanceCriterionText } from '../engines/generation-rule-engine';

export interface RenderedOutputResult {
  userStoryTitle: string;
  userStoryDescription: string;
  acceptanceCriteria: AcceptanceCriterionText[];
}

export interface TemplateSnapshotResult {
  templateItemId: string;
  version: number;
  components?: Record<string, unknown>;
}

export interface GenerationSnapshotResult {
  generationRuleItemId: string;
  version: number;
  condition?: Record<string, unknown>;
  action?: Record<string, unknown>;
}

export interface RenderResult {
  renderedOutput: RenderedOutputResult;
  templateSnapshot: TemplateSnapshotResult;
  generationSnapshot: GenerationSnapshotResult;
}
