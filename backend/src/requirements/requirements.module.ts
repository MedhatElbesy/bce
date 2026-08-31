import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Requirement, RequirementSchema } from './schemas/requirement.schema';
import { Project, ProjectSchema } from '../projects/schemas/project.schema';
import {
  LibraryItem,
  LibraryItemSchema,
} from '../library-items/schemas/library-item.schema';
import { Library, LibrarySchema } from '../libraries/schemas/library.schema';
import { RequirementsService } from './requirements.service';
import { RequirementsController } from './requirements.controller';
import { RequirementBuilderService } from './builder/requirement-builder.service';
import { RequirementBuilderController } from './builder/requirement-builder.controller';
import { AuthModule } from '../auth/auth.module';
import { ProjectsModule } from '../projects/projects.module';
import { RequirementVersionsModule } from '../requirement-versions/requirement-versions.module';
import { LibrariesModule } from '../libraries/libraries.module';
import { RenderingModule } from '../rendering/rendering.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Requirement.name, schema: RequirementSchema },
      // Cross-registered — RequirementsService derives companyId/businessId
      // from the Project document itself. ProjectAccessGuard is imported
      // (not re-implemented) via ProjectsModule below, so its own
      // CompanyMembership/BusinessMembership dependencies are already
      // bound in ProjectsModule's DI context — nothing further needed here.
      { name: Project.name, schema: ProjectSchema },
      // Module 45 (RequirementBuilderService) resolves selected LibraryItems
      // and their owning Library directly — cross-registered here rather
      // than importing LibraryItemsModule, same no-cycle pattern used
      // throughout Modules 40–44.
      { name: LibraryItem.name, schema: LibraryItemSchema },
      { name: Library.name, schema: LibrarySchema },
    ]),
    AuthModule,
    ProjectsModule, // for ProjectAccessGuard, reused unchanged
    RequirementVersionsModule,
    LibrariesModule, // for LibrariesService (listAccessible/assertAccessible), reused unchanged
    RenderingModule, // for RenderingService.render(), reused unchanged (Module 46)
  ],
  controllers: [RequirementsController, RequirementBuilderController],
  providers: [RequirementsService, RequirementBuilderService],
  // RequirementsService exported so later modules (Module 48 Export) can
  // reuse its existing IDOR-checked findOne/findVersion/listVersions
  // instead of duplicating the Requirement→Project check.
  exports: [MongooseModule, RequirementsService],
})
export class RequirementsModule {}
