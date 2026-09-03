export interface RequirementVersionResponse {
  id: string;
  requirementId: string;
  versionNumber: number;
  selectionsSnapshot: unknown[];
  customContent?: Record<string, unknown>;
  renderedOutput: unknown;
  templateSnapshot: unknown;
  generationSnapshot: unknown;
  acceptanceCriteriaFormat: string;
  createdBy: string;
  createdAt: Date;
}
