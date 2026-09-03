import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Project, ProjectDocument } from '../schemas/project.schema';
import { OwnerType } from '../../common/enums/owner-type.enum';
import {
  CompanyMembership,
  CompanyMembershipDocument,
  CompanyMembershipStatus,
  CompanyRole,
} from '../../company-memberships/schemas/company-membership.schema';
import {
  BusinessMembership,
  BusinessMembershipDocument,
  BusinessMembershipStatus,
} from '../../business-memberships/schemas/business-membership.schema';
import { ProjectScopedRequest } from '../interfaces/project-scoped-request.interface';

/**
 * Access boundary for `/projects/:projectId/*` (V4 ADR-005/ADR-024).
 * `ownerType` decides the whole check, and every id used is read from the
 * Project document itself — never from the client:
 *
 * - Personal (`ownerType=individual`): direct ownership only —
 *   `project.ownerUserId === sub`. No Company/Business path exists for a
 *   Personal Project, by design (ADR-024).
 * - Company (`ownerType=company`): `company_admin` on `project.companyId`
 *   (Company-level override, same authority Company Admin already has over
 *   Businesses/BusinessMembership — Module 41), OR an active
 *   `BusinessMembership` on `project.businessId` (any role) — this is the
 *   first resource where BusinessMembership actually gates access, per
 *   Module 41's own note that its authority differential would appear once
 *   a Business-scoped resource existed. Not literal V4 text; see the
 *   Module 42 doc's "Judgment Calls".
 */
@Injectable()
export class ProjectAccessGuard implements CanActivate {
  constructor(
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(CompanyMembership.name)
    private readonly companyMembershipModel: Model<CompanyMembershipDocument>,
    @InjectModel(BusinessMembership.name)
    private readonly businessMembershipModel: Model<BusinessMembershipDocument>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ProjectScopedRequest>();
    const projectId = request.params.projectId;

    if (
      !projectId ||
      typeof projectId !== 'string' ||
      !Types.ObjectId.isValid(projectId)
    ) {
      throw new BadRequestException('Invalid project id.');
    }

    const project = await this.projectModel.findById(projectId).exec();
    if (!project) {
      throw new NotFoundException('Project not found.');
    }

    const userId = new Types.ObjectId(request.user.sub);

    if (project.ownerType === OwnerType.INDIVIDUAL) {
      if (!project.ownerUserId || !project.ownerUserId.equals(userId)) {
        throw new ForbiddenException('You do not own this Project.');
      }
      request.project = {
        id: project._id.toString(),
        ownerType: project.ownerType,
      };
      return true;
    }

    // ownerType === COMPANY
    const isCompanyAdmin = await this.companyMembershipModel
      .exists({
        companyId: project.companyId,
        userId,
        role: CompanyRole.COMPANY_ADMIN,
        status: CompanyMembershipStatus.ACTIVE,
      })
      .exec();

    if (!isCompanyAdmin) {
      const hasBusinessAccess = await this.businessMembershipModel
        .exists({
          businessId: project.businessId,
          userId,
          status: BusinessMembershipStatus.ACTIVE,
        })
        .exec();
      if (!hasBusinessAccess) {
        throw new ForbiddenException(
          'You do not have access to this Company Project.',
        );
      }
    }

    request.project = {
      id: project._id.toString(),
      ownerType: project.ownerType,
      companyId: project.companyId?.toString(),
      businessId: project.businessId?.toString(),
    };
    return true;
  }
}
