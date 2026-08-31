import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Company, CompanyDocument } from '../companies/schemas/company.schema';
import {
  Business,
  BusinessDocument,
  BusinessStatus,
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
import {
  Project,
  ProjectDocument,
  ProjectStatus,
} from '../projects/schemas/project.schema';
import {
  Requirement,
  RequirementDocument,
  RequirementStatus,
} from '../requirements/schemas/requirement.schema';
import { OwnerType } from '../common/enums/owner-type.enum';
import { CompanyDashboardResponse } from './interfaces/company-dashboard-response.interface';
import { countByStatus } from './count-by-status.util';

/**
 * Computed read model only (V4: dashboards are never persisted). Company
 * access itself is already established by `CompanyMembershipGuard`
 * (Module 40, reused unchanged on the controller route) before this
 * service runs — this service does not re-check active membership, the
 * same layering `RequirementsService`/`ProjectsService` already use with
 * their own guards.
 *
 * A Business context (`businessId` argument) additionally requires
 * `company_admin` OR active `BusinessMembership` on that Business — the
 * same authority rule `ProjectAccessGuard` (Module 42) already applies to
 * Company-Project access, applied here to Business-scoped dashboard data
 * for the identical reason: without it, BusinessMembership would have no
 * effect on Business-scoped *reads* either. A Module 47 judgment call, not
 * literal V4 text — see the module doc.
 */
@Injectable()
export class CompanyDashboardService {
  constructor(
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(CompanyMembership.name)
    private readonly companyMembershipModel: Model<CompanyMembershipDocument>,
    @InjectModel(BusinessMembership.name)
    private readonly businessMembershipModel: Model<BusinessMembershipDocument>,
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Requirement.name)
    private readonly requirementModel: Model<RequirementDocument>,
  ) {}

  async getDashboard(companyId: string): Promise<CompanyDashboardResponse> {
    const companyObjectId = new Types.ObjectId(companyId);

    const company = await this.companyModel.findById(companyObjectId).exec();
    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    const [membership, businesses, projects, requirements] = await Promise.all([
      this.getMembershipCounts(companyObjectId),
      this.getBusinessCounts(companyObjectId),
      countByStatus(
        (f) => this.projectModel.countDocuments(f).exec(),
        { ownerType: OwnerType.COMPANY, companyId: companyObjectId },
        Object.values(ProjectStatus),
      ),
      countByStatus(
        (f) => this.requirementModel.countDocuments(f).exec(),
        { companyId: companyObjectId },
        Object.values(RequirementStatus),
      ),
    ]);

    return {
      company: {
        id: company._id.toString(),
        name: company.name,
        status: company.status,
      },
      membership,
      businesses,
      projects: {
        total: projects.total,
        draft: projects[ProjectStatus.DRAFT],
        active: projects[ProjectStatus.ACTIVE],
        archived: projects[ProjectStatus.ARCHIVED],
      },
      requirements: {
        total: requirements.total,
        draft: requirements[RequirementStatus.DRAFT],
        inProgress: requirements[RequirementStatus.IN_PROGRESS],
        completed: requirements[RequirementStatus.COMPLETED],
        archived: requirements[RequirementStatus.ARCHIVED],
      },
    };
  }

  async getBusinessDashboard(
    companyId: string,
    businessId: string,
    userId: string,
  ): Promise<CompanyDashboardResponse> {
    const companyObjectId = new Types.ObjectId(companyId);
    const businessObjectId = new Types.ObjectId(businessId);

    const business = await this.businessModel.findById(businessObjectId).exec();
    if (!business || !business.companyId.equals(companyObjectId)) {
      // Same rejection whether the Business doesn't exist or belongs to a
      // different Company — never confirms cross-company existence.
      throw new NotFoundException('Business not found in this Company.');
    }

    await this.assertBusinessAccess(companyObjectId, businessObjectId, userId);

    const company = await this.companyModel.findById(companyObjectId).exec();
    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    const [
      membership,
      businesses,
      businessMembershipCount,
      projects,
      requirements,
    ] = await Promise.all([
      this.getMembershipCounts(companyObjectId),
      this.getBusinessCounts(companyObjectId),
      this.businessMembershipModel
        .countDocuments({
          businessId: businessObjectId,
          status: BusinessMembershipStatus.ACTIVE,
        })
        .exec(),
      countByStatus(
        (f) => this.projectModel.countDocuments(f).exec(),
        { ownerType: OwnerType.COMPANY, businessId: businessObjectId },
        Object.values(ProjectStatus),
      ),
      countByStatus(
        (f) => this.requirementModel.countDocuments(f).exec(),
        { businessId: businessObjectId },
        Object.values(RequirementStatus),
      ),
    ]);

    return {
      company: {
        id: company._id.toString(),
        name: company.name,
        status: company.status,
      },
      business: {
        id: business._id.toString(),
        name: business.name,
        status: business.status,
      },
      membership,
      businesses,
      businessMembership: { activeCount: businessMembershipCount },
      projects: {
        total: projects.total,
        draft: projects[ProjectStatus.DRAFT],
        active: projects[ProjectStatus.ACTIVE],
        archived: projects[ProjectStatus.ARCHIVED],
      },
      requirements: {
        total: requirements.total,
        draft: requirements[RequirementStatus.DRAFT],
        inProgress: requirements[RequirementStatus.IN_PROGRESS],
        completed: requirements[RequirementStatus.COMPLETED],
        archived: requirements[RequirementStatus.ARCHIVED],
      },
    };
  }

  private async assertBusinessAccess(
    companyId: Types.ObjectId,
    businessId: Types.ObjectId,
    userId: string,
  ): Promise<void> {
    const userObjectId = new Types.ObjectId(userId);

    const isCompanyAdmin = await this.companyMembershipModel
      .exists({
        companyId,
        userId: userObjectId,
        role: CompanyRole.COMPANY_ADMIN,
        status: CompanyMembershipStatus.ACTIVE,
      })
      .exec();
    if (isCompanyAdmin) {
      return;
    }

    const hasBusinessAccess = await this.businessMembershipModel
      .exists({
        businessId,
        userId: userObjectId,
        status: BusinessMembershipStatus.ACTIVE,
      })
      .exec();
    if (!hasBusinessAccess) {
      throw new ForbiddenException('You do not have access to this Business.');
    }
  }

  private async getMembershipCounts(
    companyId: Types.ObjectId,
  ): Promise<{ activeCount: number; invitedCount: number }> {
    const [activeCount, invitedCount] = await Promise.all([
      this.companyMembershipModel
        .countDocuments({ companyId, status: CompanyMembershipStatus.ACTIVE })
        .exec(),
      this.companyMembershipModel
        .countDocuments({ companyId, status: CompanyMembershipStatus.INVITED })
        .exec(),
    ]);
    return { activeCount, invitedCount };
  }

  private async getBusinessCounts(
    companyId: Types.ObjectId,
  ): Promise<{ total: number; active: number; archived: number }> {
    const [total, active] = await Promise.all([
      this.businessModel.countDocuments({ companyId }).exec(),
      this.businessModel
        .countDocuments({ companyId, status: BusinessStatus.ACTIVE })
        .exec(),
    ]);
    return { total, active, archived: total - active };
  }
}
