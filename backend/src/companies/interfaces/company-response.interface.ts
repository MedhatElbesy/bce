import { CompanyStatus } from '../schemas/company.schema';

export interface CompanyResponse {
  id: string;
  name: string;
  description?: string;
  logo?: string;
  status: CompanyStatus;
  createdBy: string;
}
