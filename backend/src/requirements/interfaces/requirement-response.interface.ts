import { RequirementStatus } from '../schemas/requirement.schema';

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
