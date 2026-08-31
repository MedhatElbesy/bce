import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument, UserStatus } from '../users/schemas/user.schema';
import {
  Company,
  CompanyDocument,
  CompanyStatus,
} from '../companies/schemas/company.schema';
import {
  Business,
  BusinessDocument,
  BusinessStatus,
} from '../businesses/schemas/business.schema';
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
import {
  Subscription,
  SubscriptionDocument,
  SubscriptionStatus,
} from '../subscriptions/schemas/subscription.schema';
import { countByStatus } from './count-by-status.util';
import { SystemDashboardResponse } from './interfaces/system-dashboard-response.interface';

/**
 * Computed read model only (V4: dashboards are never persisted), kept
 * entirely separate from `PersonalDashboardService`/`CompanyDashboardService`
 * (Module 47) — a different aggregation scope (platform-wide, not
 * per-user/per-Company) deserves its own service rather than a
 * conditional branch bolted onto either. Access is decided exclusively by
 * `SystemAdminGuard` (Module 49) at the controller route; this service
 * performs no authorization check of its own and accepts no user/company
 * context at all — every call returns the same platform-wide numbers.
 *
 * Every count is intentionally cross-tenant (Projects/Requirements here
 * include Personal *and* Company-owned records, unlike
 * `CompanyDashboardService`, which only ever counts one Company's own) —
 * that is the entire point of a System-level view, per `module_36`
 * ("System Admin can view all Companies") and `Module_16` §16.15
 * ("System Administrator … Platform-level access").
 */
@Injectable()
export class SystemDashboardService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Requirement.name)
    private readonly requirementModel: Model<RequirementDocument>,
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<SubscriptionDocument>,
  ) {}

  async getDashboard(): Promise<SystemDashboardResponse> {
    const [
      users,
      companies,
      businesses,
      projects,
      requirements,
      subscriptions,
    ] = await Promise.all([
      countByStatus(
        (f) => this.userModel.countDocuments(f).exec(),
        {},
        Object.values(UserStatus),
      ),
      countByStatus(
        (f) => this.companyModel.countDocuments(f).exec(),
        {},
        Object.values(CompanyStatus),
      ),
      countByStatus(
        (f) => this.businessModel.countDocuments(f).exec(),
        {},
        Object.values(BusinessStatus),
      ),
      // No ownerType filter — a System Dashboard is platform-wide by
      // definition, unlike Company Dashboard's ownerType=company scoping.
      countByStatus(
        (f) => this.projectModel.countDocuments(f).exec(),
        {},
        Object.values(ProjectStatus),
      ),
      countByStatus(
        (f) => this.requirementModel.countDocuments(f).exec(),
        {},
        Object.values(RequirementStatus),
      ),
      countByStatus(
        (f) => this.subscriptionModel.countDocuments(f).exec(),
        {},
        Object.values(SubscriptionStatus),
      ),
    ]);

    return {
      users: {
        total: users.total,
        active: users[UserStatus.ACTIVE],
        suspended: users[UserStatus.SUSPENDED],
      },
      companies: {
        total: companies.total,
        active: companies[CompanyStatus.ACTIVE],
        archived: companies[CompanyStatus.ARCHIVED],
      },
      businesses: {
        total: businesses.total,
        active: businesses[BusinessStatus.ACTIVE],
        archived: businesses[BusinessStatus.ARCHIVED],
      },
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
      subscriptions: {
        total: subscriptions.total,
        active: subscriptions[SubscriptionStatus.ACTIVE],
        cancelled: subscriptions[SubscriptionStatus.CANCELLED],
        expired: subscriptions[SubscriptionStatus.EXPIRED],
      },
    };
  }
}
