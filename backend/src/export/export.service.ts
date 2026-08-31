import { Injectable, NotFoundException } from '@nestjs/common';
import { RequirementsService } from '../requirements/requirements.service';
import { RequirementResponse } from '../requirements/interfaces/requirement-response.interface';
import { RequirementVersionResponse } from '../requirements/interfaces/requirement-version-response.interface';
import { RenderedOutputResult } from '../rendering/interfaces/render-result.interface';
import { ExportResponse } from './interfaces/export-response.interface';

/**
 * Export (Module 48, ADR-027) is a pure read over already-persisted data —
 * it never renders, never touches a LibraryItem, and never writes
 * anything. Every lookup delegates to `RequirementsService` (Module 43,
 * reused unchanged) — `findOne`/`findVersion`/`listVersions` already carry
 * the full Requirement→Project IDOR check; this service does not
 * re-implement any part of it.
 */
@Injectable()
export class ExportService {
  constructor(private readonly requirementsService: RequirementsService) {}

  async exportVersion(
    projectId: string,
    requirementId: string,
    versionNumber: number,
  ): Promise<ExportResponse> {
    const requirement = await this.requirementsService.findOne(
      projectId,
      requirementId,
    );
    const version = await this.requirementsService.findVersion(
      projectId,
      requirementId,
      versionNumber,
    );
    return this.toExportResponse(requirement, version);
  }

  async exportLatest(
    projectId: string,
    requirementId: string,
  ): Promise<ExportResponse> {
    const requirement = await this.requirementsService.findOne(
      projectId,
      requirementId,
    );
    const versions = await this.requirementsService.listVersions(
      projectId,
      requirementId,
    );
    if (versions.length === 0) {
      throw new NotFoundException(
        'No RequirementVersion exists yet for this Requirement.',
      );
    }
    // Latest = highest versionNumber = last entry (listVersions is ascending, Module 43, unchanged).
    return this.toExportResponse(requirement, versions[versions.length - 1]);
  }

  private toExportResponse(
    requirement: RequirementResponse,
    version: RequirementVersionResponse,
  ): ExportResponse {
    // `renderedOutput` is `unknown` on RequirementVersionResponse (Module 43
    // predates Module 46's typed shape) — this cast reads Module 46's own
    // RenderedOutputResult shape, it does not compute or alter it.
    const renderedOutput = version.renderedOutput as RenderedOutputResult;

    return {
      requirementId: requirement.id,
      requirementTitle: requirement.title,
      versionNumber: version.versionNumber,
      userStoryTitle: renderedOutput.userStoryTitle,
      userStoryDescription: renderedOutput.userStoryDescription,
      acceptanceCriteria: renderedOutput.acceptanceCriteria,
      exportedAt: new Date(),
    };
  }
}
