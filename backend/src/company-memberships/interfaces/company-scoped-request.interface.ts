import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { CompanyRole } from '../schemas/company-membership.schema';

/**
 * Populated by CompanyMembershipGuard once it has resolved the authenticated
 * user's ACTIVE membership for the `:companyId` route param — a plain,
 * detached summary, not the Mongoose document, so controllers/services never
 * touch a stray hydrated doc from the guard layer.
 */
export interface CompanyScopedRequest extends AuthenticatedRequest {
  companyMembership: {
    id: string;
    role: CompanyRole;
  };
}
