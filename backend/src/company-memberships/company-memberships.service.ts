import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import {
  CompanyMembership,
  CompanyMembershipDocument,
  CompanyMembershipStatus,
  CompanyRole,
} from './schemas/company-membership.schema';
import { UsersService } from '../users/users.service';
import { InviteMemberDto } from './dto/invite-member.dto';
import {
  CompanyMemberResponse,
  CompanyMembershipResponse,
} from './interfaces/company-membership-response.interface';

/**
 * Owns the CompanyMembership lifecycle (Module 38 §companymemberships, V4
 * ADR-001/ADR-002). `invited` and `active` are both live rows in this
 * collection — there is no separate Invitation entity (none exists in the
 * approved Module 38 schema set); "accepting an invite" is the status
 * transition `invited → active`, exactly as the schema's own status enum
 * anticipates. See Module_40 doc, "Deferred Decisions", for what this
 * deliberately does not cover (email delivery, invitation tokens/links,
 * resend/cancel).
 */
@Injectable()
export class CompanyMembershipsService {
  constructor(
    @InjectModel(CompanyMembership.name)
    private readonly membershipModel: Model<CompanyMembershipDocument>,
    private readonly usersService: UsersService,
  ) {}

  async createInitialAdmin(
    companyId: Types.ObjectId,
    userId: Types.ObjectId,
    session?: ClientSession,
  ): Promise<CompanyMembershipDocument> {
    const [membership] = await this.membershipModel.create(
      [
        {
          companyId,
          userId,
          role: CompanyRole.COMPANY_ADMIN,
          status: CompanyMembershipStatus.ACTIVE,
          joinedAt: new Date(),
        },
      ],
      { session },
    );
    return membership;
  }

  /** Companies the user has an ACTIVE membership in — powers "my companies". */
  async listActiveCompanyIdsForUser(userId: string): Promise<Types.ObjectId[]> {
    const memberships = await this.membershipModel
      .find({
        userId: new Types.ObjectId(userId),
        status: CompanyMembershipStatus.ACTIVE,
      })
      .select('companyId')
      .exec();
    return memberships.map((membership) => membership.companyId);
  }

  async listMembers(companyId: string): Promise<CompanyMemberResponse[]> {
    const memberships = await this.membershipModel
      .find({
        companyId: new Types.ObjectId(companyId),
        status: { $ne: CompanyMembershipStatus.REMOVED },
      })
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

  async invite(
    companyId: string,
    dto: InviteMemberDto,
  ): Promise<CompanyMembershipResponse> {
    const targetUser = await this.usersService.findByEmail(dto.email);
    if (!targetUser) {
      throw new NotFoundException('No user is registered with that email.');
    }

    const companyObjectId = new Types.ObjectId(companyId);
    const existing = await this.membershipModel
      .findOne({ companyId: companyObjectId, userId: targetUser._id })
      .exec();

    if (existing && existing.status !== CompanyMembershipStatus.REMOVED) {
      throw new ConflictException(
        'This user is already a member or has a pending invitation.',
      );
    }

    const role = dto.role ?? CompanyRole.BA_MEMBER;

    if (existing) {
      // Re-inviting a previously-removed member reuses their row — the
      // schema's unique (companyId, userId) index forbids a second document.
      existing.status = CompanyMembershipStatus.INVITED;
      existing.role = role;
      existing.joinedAt = undefined;
      await existing.save();
      return this.toResponse(existing);
    }

    const membership = await this.membershipModel.create({
      companyId: companyObjectId,
      userId: targetUser._id,
      role,
      status: CompanyMembershipStatus.INVITED,
    });
    return this.toResponse(membership);
  }

  async accept(
    companyId: string,
    userId: string,
  ): Promise<CompanyMembershipResponse> {
    const membership = await this.membershipModel
      .findOne({
        companyId: new Types.ObjectId(companyId),
        userId: new Types.ObjectId(userId),
        status: CompanyMembershipStatus.INVITED,
      })
      .exec();

    if (!membership) {
      throw new NotFoundException('No pending invitation for this company.');
    }

    membership.status = CompanyMembershipStatus.ACTIVE;
    membership.joinedAt = new Date();
    await membership.save();
    return this.toResponse(membership);
  }

  async updateRole(
    companyId: string,
    targetUserId: string,
    role: CompanyRole,
  ): Promise<CompanyMembershipResponse> {
    const membership = await this.findActiveMembership(companyId, targetUserId);

    if (
      membership.role === CompanyRole.COMPANY_ADMIN &&
      role !== CompanyRole.COMPANY_ADMIN
    ) {
      await this.assertNotLastAdmin(companyId, membership._id.toString());
    }

    membership.role = role;
    await membership.save();
    return this.toResponse(membership);
  }

  async remove(companyId: string, targetUserId: string): Promise<void> {
    const membership = await this.findActiveMembership(companyId, targetUserId);
    if (membership.role === CompanyRole.COMPANY_ADMIN) {
      await this.assertNotLastAdmin(companyId, membership._id.toString());
    }
    membership.status = CompanyMembershipStatus.REMOVED;
    await membership.save();
  }

  async leave(companyId: string, userId: string): Promise<void> {
    const membership = await this.findActiveMembership(companyId, userId);
    if (membership.role === CompanyRole.COMPANY_ADMIN) {
      const remaining = await this.countActiveAdmins(
        companyId,
        membership._id.toString(),
      );
      if (remaining === 0) {
        throw new ForbiddenException(
          'You are the last Company Admin. Promote another member before leaving.',
        );
      }
    }
    membership.status = CompanyMembershipStatus.REMOVED;
    await membership.save();
  }

  private async findActiveMembership(
    companyId: string,
    userId: string,
  ): Promise<CompanyMembershipDocument> {
    const membership = await this.membershipModel
      .findOne({
        companyId: new Types.ObjectId(companyId),
        userId: new Types.ObjectId(userId),
        status: CompanyMembershipStatus.ACTIVE,
      })
      .exec();

    if (!membership) {
      throw new NotFoundException(
        'This user is not an active member of the company.',
      );
    }
    return membership;
  }

  /** Throws if `excludingMembershipId` is (or would become) the company's only active admin. */
  private async assertNotLastAdmin(
    companyId: string,
    excludingMembershipId: string,
  ): Promise<void> {
    const remaining = await this.countActiveAdmins(
      companyId,
      excludingMembershipId,
    );
    if (remaining === 0) {
      throw new ConflictException(
        'A Company must always have at least one Company Admin.',
      );
    }
  }

  private countActiveAdmins(
    companyId: string,
    excludingMembershipId: string,
  ): Promise<number> {
    return this.membershipModel
      .countDocuments({
        companyId: new Types.ObjectId(companyId),
        role: CompanyRole.COMPANY_ADMIN,
        status: CompanyMembershipStatus.ACTIVE,
        _id: { $ne: new Types.ObjectId(excludingMembershipId) },
      })
      .exec();
  }

  private toResponse(
    membership: CompanyMembershipDocument | any,
  ): CompanyMembershipResponse {
    const userIdString =
      typeof membership.userId._id !== 'undefined'
        ? membership.userId._id.toString()
        : (membership.userId as Types.ObjectId).toString();
    return {
      id: membership._id.toString(),
      companyId: membership.companyId.toString(),
      userId: userIdString,
      role: membership.role,
      status: membership.status,
      joinedAt: membership.joinedAt,
    };
  }
}
