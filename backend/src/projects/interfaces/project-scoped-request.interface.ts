import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { OwnerType } from '../../common/enums/owner-type.enum';

/**
 * Populated by ProjectAccessGuard once it has resolved the caller's access
 * to the `:projectId` route param — Personal Projects via direct
 * `ownerUserId` match, Company Projects via CompanyMembership/
 * BusinessMembership, never from anything the client supplies.
 */
export interface ProjectScopedRequest extends AuthenticatedRequest {
  project: {
    id: string;
    ownerType: OwnerType;
    companyId?: string;
    businessId?: string;
  };
}
