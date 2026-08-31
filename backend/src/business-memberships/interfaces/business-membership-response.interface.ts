import {
  BusinessMembershipStatus,
  BusinessRole,
} from '../schemas/business-membership.schema';

export interface BusinessMembershipResponse {
  id: string;
  businessId: string;
  userId: string;
  role: BusinessRole;
  status: BusinessMembershipStatus;
  grantedBy: string;
  grantedAt: Date;
  revokedBy?: string;
  revokedAt?: Date;
}

export interface BusinessMemberResponse extends BusinessMembershipResponse {
  user: {
    id: string;
    name: string;
    email: string;
  };
}
