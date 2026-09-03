import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Project,
  ProjectDocument,
  ProjectStatus,
} from './schemas/project.schema';
import { OwnerType } from '../common/enums/owner-type.enum';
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
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectResponse } from './interfaces/project-response.interface';

/**
 * Owns the Project lifecycle (Module 38 §projects, V4 ADR-002/ADR-004
 * [Project Ownership & Scope Rules]). `ownerType` decides everything: a
 * Personal Project is authorized by direct `ownerUserId` match and never
 * touches Company/Business tenancy (ADR-024); a Company Project's
 * `companyId` is always derived from its `businessId` server-side (never
 * accepted from the client), so `Business.companyId === Project.companyId`
 * holds by construction rather than by a check that could be skipped.
 */
@Injectable()
export class ProjectsService {
  constructor(
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(CompanyMembership.name)
    private readonly companyMembershipModel: Model<CompanyMembershipDocument>,
    @InjectModel(BusinessMembership.name)
    private readonly businessMembershipModel: Model<BusinessMembershipDocument>,
  ) {}

  async create(
    userId: string,
    dto: CreateProjectDto,
  ): Promise<ProjectResponse> {
    const userObjectId = new Types.ObjectId(userId);
    const brief = {
      businessProblem: dto.businessProblem,
      objective: dto.objective,
      targetUsers: dto.targetUsers,
      businessContext: dto.businessContext,
      highLevelScope: dto.highLevelScope,
      outOfScope: dto.outOfScope,
      domain: dto.domain,
      additionalNotes: dto.additionalNotes,
    };

    if (dto.ownerType === OwnerType.INDIVIDUAL) {
      const project = await this.projectModel.create({
        ownerType: OwnerType.INDIVIDUAL,
        ownerUserId: userObjectId,
        name: dto.name,
        createdBy: userObjectId,
        ...brief,
      });
      return this.toResponse(project);
    }

    // ownerType === COMPANY
    const business = await this.businessModel.findById(dto.businessId).exec();
    if (!business) {
      throw new NotFoundException('Business not found.');
    }

    await this.assertCanActInBusiness(business, userObjectId);

    const project = await this.projectModel.create({
      ownerType: OwnerType.COMPANY,
      companyId: business.companyId,
      businessId: business._id,
      name: dto.name,
      createdBy: userObjectId,
      ...brief,
    });
    return this.toResponse(project);
  }

  async findMine(userId: string): Promise<ProjectResponse[]> {
    const userObjectId = new Types.ObjectId(userId);

    const [adminCompanyIds, memberBusinessIds] = await Promise.all([
      this.companyMembershipModel
        .find({
          userId: userObjectId,
          role: CompanyRole.COMPANY_ADMIN,
          status: CompanyMembershipStatus.ACTIVE,
        })
        .select('companyId')
        .exec(),
      this.businessMembershipModel
        .find({ userId: userObjectId, status: BusinessMembershipStatus.ACTIVE })
        .select('businessId')
        .exec(),
    ]);

    const projects = await this.projectModel
      .find({
        $or: [
          { ownerType: OwnerType.INDIVIDUAL, ownerUserId: userObjectId },
          {
            ownerType: OwnerType.COMPANY,
            companyId: { $in: adminCompanyIds.map((m) => m.companyId) },
          },
          {
            ownerType: OwnerType.COMPANY,
            businessId: { $in: memberBusinessIds.map((m) => m.businessId) },
          },
        ],
      })
      .exec();

    return projects.map((project) => this.toResponse(project));
  }

  async findOne(projectId: string): Promise<ProjectResponse> {
    const project = await this.projectModel.findById(projectId).exec();
    if (!project) {
      throw new NotFoundException('Project not found.');
    }
    return this.toResponse(project);
  }

  async update(
    projectId: string,
    dto: UpdateProjectDto,
  ): Promise<ProjectResponse> {
    const project = await this.projectModel.findById(projectId).exec();
    if (!project) {
      throw new NotFoundException('Project not found.');
    }
    if (dto.name !== undefined) project.name = dto.name;
    if (dto.businessProblem !== undefined)
      project.businessProblem = dto.businessProblem;
    if (dto.objective !== undefined) project.objective = dto.objective;
    if (dto.targetUsers !== undefined) project.targetUsers = dto.targetUsers;
    if (dto.businessContext !== undefined)
      project.businessContext = dto.businessContext;
    if (dto.highLevelScope !== undefined)
      project.highLevelScope = dto.highLevelScope;
    if (dto.outOfScope !== undefined) project.outOfScope = dto.outOfScope;
    if (dto.domain !== undefined) project.domain = dto.domain;
    if (dto.additionalNotes !== undefined)
      project.additionalNotes = dto.additionalNotes;
    await project.save();
    return this.toResponse(project);
  }

  async archive(projectId: string): Promise<ProjectResponse> {
    const project = await this.projectModel.findById(projectId).exec();
    if (!project) {
      throw new NotFoundException('Project not found.');
    }
    project.status = ProjectStatus.ARCHIVED;
    await project.save();
    return this.toResponse(project);
  }

  /** Same rule ProjectAccessGuard applies to an existing Project — reused here for create, where there is no :projectId yet to guard. */
  private async assertCanActInBusiness(
    business: BusinessDocument,
    userId: Types.ObjectId,
  ): Promise<void> {
    const isCompanyAdmin = await this.companyMembershipModel
      .exists({
        companyId: business.companyId,
        userId,
        role: CompanyRole.COMPANY_ADMIN,
        status: CompanyMembershipStatus.ACTIVE,
      })
      .exec();
    if (isCompanyAdmin) {
      return;
    }

    const hasBusinessAccess = await this.businessMembershipModel
      .exists({
        businessId: business._id,
        userId,
        status: BusinessMembershipStatus.ACTIVE,
      })
      .exec();
    if (!hasBusinessAccess) {
      throw new ForbiddenException('You do not have access to this Business.');
    }
  }

  private toResponse(project: ProjectDocument): ProjectResponse {
    return {
      id: project._id.toString(),
      ownerType: project.ownerType,
      ownerUserId: project.ownerUserId?.toString(),
      companyId: project.companyId?.toString(),
      businessId: project.businessId?.toString(),
      name: project.name,
      status: project.status,
      artifactType: project.artifactType || 'USER_STORY',
      businessProblem: project.businessProblem,
      objective: project.objective,
      targetUsers: project.targetUsers,
      businessContext: project.businessContext,
      highLevelScope: project.highLevelScope,
      outOfScope: project.outOfScope,
      domain: project.domain,
      additionalNotes: project.additionalNotes,
      createdBy: project.createdBy.toString(),
    };
  }
}
