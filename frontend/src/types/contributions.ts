export type ContributionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type ContributionType = 'FEATURE' | 'FLOW';

export interface ContributionResponse {
  id: string;
  contributorId: string;
  sourceItemId: string;
  sourceLibraryId: string;
  type: ContributionType;
  itemName: string;
  itemSnapshot: Record<string, unknown>;
  status: ContributionStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  systemLibraryItemId?: string;
  pointsAwarded: boolean;
  createdAt: string;
  updatedAt: string;
}
