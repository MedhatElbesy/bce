import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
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
  Library,
  LibraryDocument,
  LibraryScope,
} from '../libraries/schemas/library.schema';
import {
  LibraryItem,
  LibraryItemDocument,
  LibraryItemStatus,
} from '../library-items/schemas/library-item.schema';
import { OwnerType } from '../common/enums/owner-type.enum';
import { PersonalDashboardResponse } from './interfaces/personal-dashboard-response.interface';
import { countByStatus } from './count-by-status.util';

/**
 * Computed read model only (V4: dashboards are never persisted) — every
 * number here is a fresh aggregate query, nothing is cached or
 * materialized. Authorization is trivial and structural: every query is
 * filtered by `ownerUserId: userId` (Project) or transitively by the
 * caller's own Personal Projects (Requirement, which has no `ownerUserId`
 * of its own) — there is no Company/Business path a Personal Project could
 * leak through, so no separate guard is needed beyond `JwtAuthGuard`.
 */
@Injectable()
export class PersonalDashboardService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Requirement.name)
    private readonly requirementModel: Model<RequirementDocument>,
    @InjectModel(Library.name)
    private readonly libraryModel: Model<LibraryDocument>,
    @InjectModel(LibraryItem.name)
    private readonly libraryItemModel: Model<LibraryItemDocument>,
  ) {}

  async getDashboard(userId: string): Promise<PersonalDashboardResponse> {
    const userObjectId = new Types.ObjectId(userId);

    const user = await this.userModel.findById(userObjectId).exec();
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    // Personal Projects only — ownerType=individual, ownerUserId=caller.
    // Never derived from any Company/Business membership.
    const personalProjectFilter = {
      ownerType: OwnerType.INDIVIDUAL,
      ownerUserId: userObjectId,
    };
    const [projectCounts, personalProjects] = await Promise.all([
      countByStatus(
        (filter) => this.projectModel.countDocuments(filter).exec(),
        personalProjectFilter,
        Object.values(ProjectStatus),
      ),
      this.projectModel.find(personalProjectFilter).select('_id').exec(),
    ]);

    // Requirement has no ownerUserId of its own — reached only via the
    // caller's own Personal Project ids, never by companyId/businessId
    // (both null for a Personal Project's Requirements anyway).
    const personalProjectIds = personalProjects.map((p) => p._id);
    const requirementCounts = await countByStatus(
      (filter) => this.requirementModel.countDocuments(filter).exec(),
      { projectId: { $in: personalProjectIds } },
      Object.values(RequirementStatus),
    );

    const personalLibrary = await this.getPersonalLibrarySummary(userObjectId);

    return {
      user: { id: user._id.toString(), name: user.name, email: user.email },
      projects: {
        total: projectCounts.total,
        draft: projectCounts[ProjectStatus.DRAFT],
        active: projectCounts[ProjectStatus.ACTIVE],
        archived: projectCounts[ProjectStatus.ARCHIVED],
      },
      requirements: {
        total: requirementCounts.total,
        draft: requirementCounts[RequirementStatus.DRAFT],
        inProgress: requirementCounts[RequirementStatus.IN_PROGRESS],
        completed: requirementCounts[RequirementStatus.COMPLETED],
        archived: requirementCounts[RequirementStatus.ARCHIVED],
      },
      personalLibrary,
    };
  }

  /**
   * Does NOT call `LibrariesService.getOrCreatePersonalLibrary()` —
   * viewing a dashboard is a read, and a GET request should not have the
   * side effect of creating a Library. If none exists yet, this reports
   * zero rather than provisioning one. A Module 47 judgment call.
   */
  private async getPersonalLibrarySummary(
    userId: Types.ObjectId,
  ): Promise<{ exists: boolean; itemCount: number }> {
    const library = await this.libraryModel
      .findOne({ scope: LibraryScope.PERSONAL, ownerUserId: userId })
      .exec();
    if (!library) {
      return { exists: false, itemCount: 0 };
    }
    const itemCount = await this.libraryItemModel
      .countDocuments({
        libraryId: library._id,
        status: { $ne: LibraryItemStatus.ARCHIVED },
      })
      .exec();
    return { exists: true, itemCount };
  }
}
