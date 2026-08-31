import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ProjectAccessGuard } from '../projects/guards/project-access.guard';
import { RequirementsService } from './requirements.service';
import { CreateRequirementDto } from './dto/create-requirement.dto';
import { UpdateRequirementDto } from './dto/update-requirement.dto';
import { CreateRequirementVersionDto } from './dto/create-requirement-version.dto';

/**
 * Nested under `/projects/:projectId/requirements` — reuses Module 42's
 * `ProjectAccessGuard` unchanged for the whole controller (it only reads
 * `:projectId`, so it works here exactly as it does on ProjectsController;
 * no second authorization system was built). `RequirementsService` adds the
 * one check the guard cannot make on its own: that `:requirementId`
 * actually belongs to `:projectId` (IDOR protection).
 */
@Controller('projects/:projectId/requirements')
@UseGuards(JwtAuthGuard, ProjectAccessGuard)
export class RequirementsController {
  constructor(private readonly requirementsService: RequirementsService) {}

  @Post()
  create(
    @Param('projectId') projectId: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: CreateRequirementDto,
  ) {
    return this.requirementsService.create(projectId, user.sub, dto);
  }

  @Get()
  list(@Param('projectId') projectId: string) {
    return this.requirementsService.listForProject(projectId);
  }

  @Get(':requirementId')
  findOne(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
  ) {
    return this.requirementsService.findOne(projectId, requirementId);
  }

  @Patch(':requirementId')
  update(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Body() dto: UpdateRequirementDto,
  ) {
    return this.requirementsService.update(projectId, requirementId, dto);
  }

  @Post(':requirementId/archive')
  archive(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
  ) {
    return this.requirementsService.archive(projectId, requirementId);
  }

  @Post(':requirementId/versions')
  createVersion(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: CreateRequirementVersionDto,
  ) {
    return this.requirementsService.createVersion(
      projectId,
      requirementId,
      user.sub,
      dto,
    );
  }

  @Get(':requirementId/versions')
  listVersions(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
  ) {
    return this.requirementsService.listVersions(projectId, requirementId);
  }

  @Get(':requirementId/versions/:versionNumber')
  findVersion(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Param('versionNumber', ParseIntPipe) versionNumber: number,
  ) {
    return this.requirementsService.findVersion(
      projectId,
      requirementId,
      versionNumber,
    );
  }

  @Post(':requirementId/versions/:versionNumber/restore')
  restoreVersion(
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Param('versionNumber', ParseIntPipe) versionNumber: number,
    @CurrentUser() user: { sub: string },
  ) {
    return this.requirementsService.restoreVersion(
      projectId,
      requirementId,
      user.sub,
      versionNumber,
    );
  }
}
