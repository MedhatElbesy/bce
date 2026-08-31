export interface ExportResponse {
  requirementId: string;
  requirementTitle: string;
  versionNumber: number;
  userStoryTitle: string;
  userStoryDescription: string;
  acceptanceCriteria: { given: string; when: string; then: string }[];
  /**
   * Computed at request time, never persisted — this is a response
   * timestamp, not an execution-history record. See the Module 48 doc,
   * "Persistence Decision".
   */
  exportedAt: Date;
}
