import {
  ContributionStatus,
  ContributionType,
} from '../schemas/contribution.schema';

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
  reviewedAt?: Date;
  systemLibraryItemId?: string;
  pointsAwarded: boolean;
  createdAt: Date;
  updatedAt: Date;
}
