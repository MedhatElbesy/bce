import {
  CompanyMembershipStatus,
  CompanyRole,
} from '../schemas/company-membership.schema';

export interface CompanyMembershipResponse {
  id: string;
  companyId: string;
  userId: string;
  role: CompanyRole;
  status: CompanyMembershipStatus;
  joinedAt?: Date;
}

/** Membership listing joins a thin, safe User summary — never passwordHash. */
export interface CompanyMemberResponse extends CompanyMembershipResponse {
  user: {
    id: string;
    name: string;
    email: string;
  };
}
