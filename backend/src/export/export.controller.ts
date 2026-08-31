import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ProjectAccessGuard } from '../projects/guards/project-access.guard';
import { ExportService } from './export.service';

/**
 * Nested under `/projects/:projectId/requirements/:requirementId/export` —
 * reuses Module 42's `ProjectAccessGuard` unchanged (exactly like
 * `RequirementsController` and `RequirementBuilderController`; no second
 * Project authorization mechanism was built). `ExportService` reuses
 * Module 43's own `findOne`/`findVersion`/`listVersions` for the
 * Requirement→Project IDOR check — not re-implemented here.
 */
@Controller('projects/:projectId/requirements/:requirementId/export')
@UseGuards(JwtAuthGuard, ProjectAccessGuard)
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Get()
  exportLatest(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
  ) {
    return this.exportService.exportLatest(projectId, requirementId);
  }

  @Get(':versionNumber')
  exportVersion(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Param('versionNumber', ParseIntPipe) versionNumber: number,
  ) {
    return this.exportService.exportVersion(
      projectId,
      requirementId,
      versionNumber,
    );
  }
}
