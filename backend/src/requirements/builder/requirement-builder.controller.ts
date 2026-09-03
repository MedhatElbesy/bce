import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { ProjectAccessGuard } from '../../projects/guards/project-access.guard';
import { RequirementBuilderService } from './requirement-builder.service';
import { BuildRequirementVersionDto } from './dto/build-requirement-version.dto';

/**
 * Nested under `/projects/:projectId/requirements/:requirementId/builder`
 * — reuses Module 42's `ProjectAccessGuard` unchanged, exactly like
 * `RequirementsController` (Module 43); no second Project authorization
 * mechanism was built. `RequirementBuilderService` adds the Requirement/
 * Library IDOR checks the guard cannot see, by delegating to Module 43/44's
 * own already-IDOR-checked methods.
 */
@Controller('projects/:projectId/requirements/:requirementId/builder')
@UseGuards(JwtAuthGuard, ProjectAccessGuard)
export class RequirementBuilderController {
  constructor(private readonly builderService: RequirementBuilderService) {}

  @Get()
  getContext(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.builderService.getContext(projectId, requirementId, user.sub);
  }

  @Post('preview')
  renderPreview(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: BuildRequirementVersionDto,
  ) {
    return this.builderService.renderPreview(
      projectId,
      requirementId,
      user.sub,
      dto,
    );
  }

  @Post('selections')
  saveSelections(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: BuildRequirementVersionDto,
  ) {
    return this.builderService.saveSelections(
      projectId,
      requirementId,
      user.sub,
      dto,
    );
  }
}
