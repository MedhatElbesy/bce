import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Requirement,
  RequirementDocument,
  RequirementStatus,
} from './schemas/requirement.schema';
import { Project, ProjectDocument } from '../projects/schemas/project.schema';
import { RequirementVersionsService } from '../requirement-versions/requirement-versions.service';
import { RequirementVersionDocument } from '../requirement-versions/schemas/requirement-version.schema';
import { CreateRequirementDto } from './dto/create-requirement.dto';
import { UpdateRequirementDto } from './dto/update-requirement.dto';
import { CreateRequirementVersionDto } from './dto/create-requirement-version.dto';
import { RequirementResponse } from './interfaces/requirement-response.interface';
import { RequirementVersionResponse } from './interfaces/requirement-version-response.interface';

/**
 * Owns the Requirement lifecycle and is the sole caller of
 * RequirementVersionsService (Module 38 §requirements/§requirementversions).
 * `ProjectAccessGuard` (Module 42, reused unchanged) already established
 * the caller may act on `:projectId` before any method here runs — this
 * service's own job is the second half of the boundary: confirming the
 * specific `:requirementId` in the route actually belongs to that Project
 * (IDOR protection), and deriving `companyId`/`businessId` from the Project
 * itself rather than trusting anything the client sent.
 */
@Injectable()
export class RequirementsService {
  constructor(
    @InjectModel(Requirement.name)
    private readonly requirementModel: Model<RequirementDocument>,
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    private readonly requirementVersionsService: RequirementVersionsService,
  ) {}

  async create(
    projectId: string,
    userId: string,
    dto: CreateRequirementDto,
  ): Promise<RequirementResponse> {
    const project = await this.projectModel.findById(projectId).exec();
    if (!project) {
      throw new NotFoundException('Project not found.');
    }

    const requirement = await this.requirementModel.create({
      projectId: project._id,
      companyId: project.companyId ?? null,
      businessId: project.businessId ?? null,
      title: dto.title,
      createdBy: new Types.ObjectId(userId),
    });
    return this.toResponse(requirement);
  }

  async listForProject(projectId: string): Promise<RequirementResponse[]> {
    const requirements = await this.requirementModel
      .find({ projectId: new Types.ObjectId(projectId) })
      .sort({ createdAt: 1 })
      .exec();
    return requirements.map((requirement) => this.toResponse(requirement));
  }

  async findOne(
    projectId: string,
    requirementId: string,
  ): Promise<RequirementResponse> {
    const requirement = await this.findRequirementInProject(
      projectId,
      requirementId,
    );
    return this.toResponse(requirement);
  }

  async update(
    projectId: string,
    requirementId: string,
    dto: UpdateRequirementDto,
  ): Promise<RequirementResponse> {
    const requirement = await this.findRequirementInProject(
      projectId,
      requirementId,
    );
    if (dto.title !== undefined) {
      requirement.title = dto.title;
    }
    await requirement.save();
    return this.toResponse(requirement);
  }

  async archive(
    projectId: string,
    requirementId: string,
  ): Promise<RequirementResponse> {
    const requirement = await this.findRequirementInProject(
      projectId,
      requirementId,
    );
    requirement.status = RequirementStatus.ARCHIVED;
    await requirement.save();
    return this.toResponse(requirement);
  }

  async createVersion(
    projectId: string,
    requirementId: string,
    userId: string,
    dto: CreateRequirementVersionDto,
  ): Promise<RequirementVersionResponse> {
    const requirement = await this.findRequirementInProject(
      projectId,
      requirementId,
    );

    const version = await this.requirementVersionsService.create({
      requirementId: requirement._id,
      createdBy: new Types.ObjectId(userId),
      selectionsSnapshot: dto.selectionsSnapshot,
      customContent: dto.customContent,
      renderedOutput: dto.renderedOutput,
      templateSnapshot: dto.templateSnapshot,
      generationSnapshot: dto.generationSnapshot,
      acceptanceCriteriaFormat: dto.acceptanceCriteriaFormat,
    });

    requirement.currentVersionId = version._id;
    await requirement.save();

    return this.toVersionResponse(version);
  }

  async listVersions(
    projectId: string,
    requirementId: string,
  ): Promise<RequirementVersionResponse[]> {
    const requirement = await this.findRequirementInProject(
      projectId,
      requirementId,
    );
    const versions = await this.requirementVersionsService.listForRequirement(
      requirement._id,
    );
    return versions.map((version) => this.toVersionResponse(version));
  }

  async findVersion(
    projectId: string,
    requirementId: string,
    versionNumber: number,
  ): Promise<RequirementVersionResponse> {
    const requirement = await this.findRequirementInProject(
      projectId,
      requirementId,
    );
    const version = await this.requirementVersionsService.findByVersionNumber(
      requirement._id,
      versionNumber,
    );
    if (!version) {
      throw new NotFoundException('RequirementVersion not found.');
    }
    return this.toVersionResponse(version);
  }

  /**
   * ADR-009: restore creates a NEW version copying the target historical
   * version's stored content; the historical version itself is never
   * touched (no update method exists on RequirementVersionsService at all).
   * IDOR is enforced the same way `findVersion` enforces it: the source
   * version is looked up scoped to `requirement._id`, which itself was
   * already scoped to `:projectId` by `findRequirementInProject` — a
   * versionNumber belonging to another Requirement or Project can never
   * resolve here, and reuses the identical "not found" response so a
   * caller cannot distinguish "wrong project" from "wrong requirement"
   * from "never existed".
   */
  async restoreVersion(
    projectId: string,
    requirementId: string,
    userId: string,
    versionNumber: number,
  ): Promise<RequirementVersionResponse> {
    const requirement = await this.findRequirementInProject(
      projectId,
      requirementId,
    );
    const sourceVersion =
      await this.requirementVersionsService.findByVersionNumber(
        requirement._id,
        versionNumber,
      );
    if (!sourceVersion) {
      throw new NotFoundException('RequirementVersion not found.');
    }

    const restoredVersion = await this.requirementVersionsService.create({
      requirementId: requirement._id,
      createdBy: new Types.ObjectId(userId),
      // Verbatim copy of the historical version's stored snapshots — never
      // re-derived from the current Library state (V4 ADR-010).
      selectionsSnapshot: sourceVersion.selectionsSnapshot,
      customContent: sourceVersion.customContent,
      renderedOutput: sourceVersion.renderedOutput,
      templateSnapshot: sourceVersion.templateSnapshot,
      generationSnapshot: sourceVersion.generationSnapshot,
    });

    requirement.currentVersionId = restoredVersion._id;
    await requirement.save();

    return this.toVersionResponse(restoredVersion);
  }

  /**
   * The IDOR boundary: a Requirement that exists but belongs to a
   * different Project than the one in the route is treated identically to
   * a Requirement that does not exist at all — same 404, same message,
   * so a caller cannot use this to probe which Requirement ids exist
   * under someone else's Project.
   */
  private async findRequirementInProject(
    projectId: string,
    requirementId: string,
  ): Promise<RequirementDocument> {
    const requirement = await this.requirementModel
      .findById(requirementId)
      .exec();
    if (!requirement || requirement.projectId.toString() !== projectId) {
      throw new NotFoundException('Requirement not found.');
    }
    return requirement;
  }

  private toResponse(requirement: RequirementDocument): RequirementResponse {
    return {
      id: requirement._id.toString(),
      projectId: requirement.projectId.toString(),
      companyId: requirement.companyId?.toString(),
      businessId: requirement.businessId?.toString(),
      title: requirement.title,
      status: requirement.status,
      currentVersionId: requirement.currentVersionId?.toString(),
      createdBy: requirement.createdBy.toString(),
    };
  }

  private toVersionResponse(
    version: RequirementVersionDocument,
  ): RequirementVersionResponse {
    return {
      id: version._id.toString(),
      requirementId: version.requirementId.toString(),
      versionNumber: version.versionNumber,
      selectionsSnapshot: version.selectionsSnapshot,
      customContent: version.customContent,
      renderedOutput: version.renderedOutput,
      templateSnapshot: version.templateSnapshot,
      generationSnapshot: version.generationSnapshot,
      acceptanceCriteriaFormat: version.acceptanceCriteriaFormat || 'GHERKIN',
      createdBy: version.createdBy.toString(),
      createdAt: (version as unknown as { createdAt: Date }).createdAt,
    };
  }
}
