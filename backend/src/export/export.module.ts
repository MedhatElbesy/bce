import { Module } from '@nestjs/common';
import { ExportController } from './export.controller';
import { ExportService } from './export.service';
import { AuthModule } from '../auth/auth.module';
import { ProjectsModule } from '../projects/projects.module';
import { RequirementsModule } from '../requirements/requirements.module';

/**
 * Export (Module 48, ADR-027) — a pure read layer, no persistence. No
 * Mongoose model is registered directly in this module at all: every
 * lookup goes through `RequirementsService` (imported from
 * `RequirementsModule`), which already owns the Requirement/
 * RequirementVersion models and their IDOR checks. See the Module 48 doc,
 * "Persistence Decision" for why no Export/RenderHistory collection was
 * created.
 */
@Module({
  imports: [
    AuthModule,
    ProjectsModule, // for ProjectAccessGuard, reused unchanged
    RequirementsModule, // for RequirementsService, reused unchanged
  ],
  controllers: [ExportController],
  providers: [ExportService],
})
export class ExportModule {}
