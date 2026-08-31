import { BusinessStatus } from '../schemas/business.schema';

export interface BusinessResponse {
  id: string;
  companyId: string;
  name: string;
  description?: string;
  status: BusinessStatus;
  createdBy: string;
}
