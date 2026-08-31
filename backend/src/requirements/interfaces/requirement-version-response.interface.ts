export interface RequirementVersionResponse {
  id: string;
  requirementId: string;
  versionNumber: number;
  selectionsSnapshot: unknown[];
  customContent?: Record<string, unknown>;
  renderedOutput: unknown;
  templateSnapshot: unknown;
  generationSnapshot: unknown;
  createdBy: string;
  createdAt: Date;
}
