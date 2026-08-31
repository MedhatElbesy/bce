import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Company, CompanyDocument } from '../companies/schemas/company.schema';
import {
  Business,
  BusinessDocument,
} from '../businesses/schemas/business.schema';
import {
  CompanyMembership,
  CompanyMembershipDocument,
  CompanyMembershipStatus,
  CompanyRole,
} from '../company-memberships/schemas/company-membership.schema';
import {
  BusinessMembership,
  BusinessMembershipDocument,
  BusinessMembershipStatus,
} from '../business-memberships/schemas/business-membership.schema';
import { NavigationContextResponse } from './interfaces/navigation-context-response.interface';

/**
 * Everything here is derived from server-side membership state — no
 * `companyId`/`businessId`/role is ever read from the client. The
 * Business list per Company only includes Businesses the caller can
 * actually enter (`company_admin` sees all; anyone else sees only
 * Businesses where they hold an active BusinessMembership) — showing a
 * switch-target the user cannot open would be misleading, not merely
 * unauthorized.
 */
@Injectable()
export class NavigationContextService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(CompanyMembership.name)
    private readonly companyMembershipModel: Model<CompanyMembershipDocument>,
    @InjectModel(BusinessMembership.name)
    private readonly businessMembershipModel: Model<BusinessMembershipDocument>,
  ) {}

  async getContext(userId: string): Promise<NavigationContextResponse> {
    const userObjectId = new Types.ObjectId(userId);

    const user = await this.userModel.findById(userObjectId).exec();
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const memberships = await this.companyMembershipModel
      .find({ userId: userObjectId, status: CompanyMembershipStatus.ACTIVE })
      .exec();

    const companyDocs = await this.companyModel
      .find({ _id: { $in: memberships.map((m) => m.companyId) } })
      .select('name')
      .exec();
    const companyNameById = new Map(
      companyDocs.map((c) => [c._id.toString(), c.name]),
    );

    const companies = await Promise.all(
      memberships.map(async (membership) => ({
        id: membership.companyId.toString(),
        name: companyNameById.get(membership.companyId.toString()) ?? '',
        role: membership.role,
        businesses: await this.getAccessibleBusinesses(
          membership.companyId,
          userObjectId,
          membership.role,
        ),
      })),
    );

    return {
      user: { id: user._id.toString(), name: user.name, email: user.email },
      personalWorkspaceAvailable: true,
      companies,
    };
  }

  private async getAccessibleBusinesses(
    companyId: Types.ObjectId,
    userId: Types.ObjectId,
    companyRole: CompanyRole,
  ): Promise<{ id: string; name: string }[]> {
    if (companyRole === CompanyRole.COMPANY_ADMIN) {
      const businesses = await this.businessModel
        .find({ companyId })
        .select('name')
        .exec();
      return businesses.map((b) => ({ id: b._id.toString(), name: b.name }));
    }

    const businessMemberships = await this.businessMembershipModel
      .find({ userId, status: BusinessMembershipStatus.ACTIVE })
      .select('businessId')
      .exec();
    const businessIds = businessMemberships.map((m) => m.businessId);

    const businesses = await this.businessModel
      .find({ _id: { $in: businessIds }, companyId })
      .select('name')
      .exec();
    return businesses.map((b) => ({ id: b._id.toString(), name: b.name }));
  }
}
