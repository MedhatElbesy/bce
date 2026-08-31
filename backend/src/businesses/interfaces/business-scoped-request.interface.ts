import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { CompanyRole } from '../../company-memberships/schemas/company-membership.schema';

/**
 * Populated by BusinessAccessGuard once it has derived the owning Company
 * from the `:businessId` route param and resolved the caller's ACTIVE
 * CompanyMembership on that Company — `companyId` is never read from the
 * request itself, only from the Business document (V4: "never query a
 * Business only by businessId without validating its Company context").
 */
export interface BusinessScopedRequest extends AuthenticatedRequest {
  business: {
    id: string;
    companyId: string;
  };
  companyMembership: {
    id: string;
    role: CompanyRole;
  };
}
