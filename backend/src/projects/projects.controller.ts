import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ProjectAccessGuard } from './guards/project-access.guard';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

/**
 * Flat `/projects/*` namespace regardless of ownerType — matches the
 * corpus's own suggested APIs (`module_35_project_requirement_management.md`
 * §35.36) and the schema's own single-collection, discriminated-by-
 * `ownerType` design; there is no `/companies/:companyId/projects` nesting
 * (unlike Businesses in Module 41), since a Personal Project has no
 * companyId to nest under in the first place. Still unprefixed/provisional
 * pending ADR-029, consistent with every prior module.
 *
 * No extra role restriction beyond ProjectAccessGuard's access check on
 * update/archive — the corpus (§35.34) lists "Project Edit" as a permission
 * separate from admin-only concerns and explicitly defers detailed RBAC to
 * a later Authorization module; inventing an admin-only edit restriction
 * here would be adding a rule V4/the corpus does not state.
 */
@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  create(@CurrentUser() user: { sub: string }, @Body() dto: CreateProjectDto) {
    return this.projectsService.create(user.sub, dto);
  }

  @Get()
  findMine(@CurrentUser() user: { sub: string }) {
    return this.projectsService.findMine(user.sub);
  }

  @UseGuards(ProjectAccessGuard)
  @Get(':projectId')
  findOne(@Param('projectId') projectId: string) {
    return this.projectsService.findOne(projectId);
  }

  @UseGuards(ProjectAccessGuard)
  @Patch(':projectId')
  update(@Param('projectId') projectId: string, @Body() dto: UpdateProjectDto) {
    return this.projectsService.update(projectId, dto);
  }

  @UseGuards(ProjectAccessGuard)
  @Post(':projectId/archive')
  archive(@Param('projectId') projectId: string) {
    return this.projectsService.archive(projectId);
  }
}
