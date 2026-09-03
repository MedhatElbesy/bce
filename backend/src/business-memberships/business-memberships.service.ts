import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  BusinessMembership,
  BusinessMembershipDocument,
  BusinessMembershipStatus,
  BusinessRole,
} from './schemas/business-membership.schema';
import {
  Business,
  BusinessDocument,
} from '../businesses/schemas/business.schema';
import {
  CompanyMembership,
  CompanyMembershipDocument,
  CompanyMembershipStatus,
} from '../company-memberships/schemas/company-membership.schema';
import { UsersService } from '../users/users.service';
import { GrantMembershipDto } from './dto/grant-membership.dto';
import {
  BusinessMemberResponse,
  BusinessMembershipResponse,
} from './interfaces/business-membership-response.interface';

/**
 * Owns the BusinessMembership lifecycle (Module 38 §businessmemberships, V4
 * ADR-003). Grant/role-change/revoke are Company-Admin-exclusive at the
 * route layer (CompanyRoles(company_admin), enforced by BusinessAccessGuard)
 * — this service does not re-check role, only re-derives tenant context
 * independently of the guard, per the "never trust businessId alone"
 * instruction. No last-active-admin protection here, unlike
 * CompanyMembership: Company Admin's authority over a Business is derived
 * from CompanyMembership directly (ADR-003), not from holding a
 * BusinessMembership, so revoking the last business_admin cannot orphan a
 * Business the way removing the last company_admin could orphan a Company.
 */
@Injectable()
export class BusinessMembershipsService {
  constructor(
    @InjectModel(BusinessMembership.name)
    private readonly membershipModel: Model<BusinessMembershipDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(CompanyMembership.name)
    private readonly companyMembershipModel: Model<CompanyMembershipDocument>,
    private readonly usersService: UsersService,
  ) {}

  async grant(
    businessId: string,
    grantedByUserId: string,
    dto: GrantMembershipDto,
  ): Promise<BusinessMembershipResponse> {
    const business = await this.businessModel.findById(businessId).exec();
    if (!business) {
      throw new NotFoundException('Business not found.');
    }

    const targetUser = await this.usersService.findByEmail(dto.email);
    if (!targetUser) {
      throw new NotFoundException('No user is registered with that email.');
    }

    const isCompanyMember = await this.companyMembershipModel
      .exists({
        companyId: business.companyId,
        userId: targetUser._id,
        status: CompanyMembershipStatus.ACTIVE,
      })
      .exec();
    if (!isCompanyMember) {
      throw new ConflictException(
        'This user must be an active member of the Business’s Company before receiving Business access.',
      );
    }

    const businessObjectId = new Types.ObjectId(businessId);
    const existing = await this.membershipModel
      .findOne({ businessId: businessObjectId, userId: targetUser._id })
      .exec();

    const role = dto.role ?? BusinessRole.BA_MEMBER;
    const grantedByObjectId = new Types.ObjectId(grantedByUserId);

    if (existing && existing.status === BusinessMembershipStatus.ACTIVE) {
      throw new ConflictException(
        'This user already has active Business access.',
      );
    }

    if (existing) {
      // Re-granting a previously-revoked membership reuses the row — the
      // schema's unique (businessId, userId) index forbids a second document.
      existing.status = BusinessMembershipStatus.ACTIVE;
      existing.role = role;
      existing.grantedBy = grantedByObjectId;
      existing.grantedAt = new Date();
      existing.revokedBy = undefined;
      existing.revokedAt = undefined;
      await existing.save();
      return this.toResponse(existing);
    }

    const membership = await this.membershipModel.create({
      businessId: businessObjectId,
      userId: targetUser._id,
      role,
      status: BusinessMembershipStatus.ACTIVE,
      grantedBy: grantedByObjectId,
      grantedAt: new Date(),
    });
    return this.toResponse(membership);
  }

  async listForBusiness(businessId: string): Promise<BusinessMemberResponse[]> {
    const memberships = await this.membershipModel
      .find({ businessId: new Types.ObjectId(businessId) })
      .populate<{
        userId: { _id: Types.ObjectId; name: string; email: string };
      }>('userId', 'name email')
      .exec();

    return memberships.map((membership) => ({
      ...this.toResponse(membership),
      user: {
        id: membership.userId._id.toString(),
        name: membership.userId.name,
        email: membership.userId.email,
      },
    }));
  }

  async updateRole(
    businessId: string,
    targetUserId: string,
    role: BusinessRole,
  ): Promise<BusinessMembershipResponse> {
    const membership = await this.findActiveMembership(
      businessId,
      targetUserId,
    );
    membership.role = role;
    await membership.save();
    return this.toResponse(membership);
  }

  async revoke(
    businessId: string,
    targetUserId: string,
    revokedByUserId: string,
  ): Promise<void> {
    const membership = await this.findActiveMembership(
      businessId,
      targetUserId,
    );
    membership.status = BusinessMembershipStatus.REVOKED;
    membership.revokedBy = new Types.ObjectId(revokedByUserId);
    membership.revokedAt = new Date();
    await membership.save();
  }

  /**
   * Self-service leave — a carve-out from ADR-003's "Company Admin
   * exclusively revokes", read as governing third-party revocation, not a
   * member's own agency over their own row (a Module 41 judgment call, not
   * literal V4 text; see the module doc).
   */
  async leave(businessId: string, userId: string): Promise<void> {
    const membership = await this.findActiveMembership(businessId, userId);
    membership.status = BusinessMembershipStatus.REVOKED;
    membership.revokedBy = new Types.ObjectId(userId);
    membership.revokedAt = new Date();
    await membership.save();
  }

  private async findActiveMembership(
    businessId: string,
    userId: string,
  ): Promise<BusinessMembershipDocument> {
    const membership = await this.membershipModel
      .findOne({
        businessId: new Types.ObjectId(businessId),
        userId: new Types.ObjectId(userId),
        status: BusinessMembershipStatus.ACTIVE,
      })
      .exec();
    if (!membership) {
      throw new NotFoundException(
        'This user does not have active Business access.',
      );
    }
    return membership;
  }

  private toResponse(
    membership: BusinessMembershipDocument | any,
  ): BusinessMembershipResponse {
    const userIdString =
      typeof membership.userId._id !== 'undefined'
        ? membership.userId._id.toString()
        : (membership.userId as Types.ObjectId).toString();
    return {
      id: membership._id.toString(),
      businessId: membership.businessId.toString(),
      userId: userIdString,
      role: membership.role,
      status: membership.status,
      grantedBy: membership.grantedBy.toString(),
      grantedAt: membership.grantedAt,
      revokedBy: membership.revokedBy?.toString(),
      revokedAt: membership.revokedAt,
    };
  }
}
