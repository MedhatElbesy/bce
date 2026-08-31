import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Project, ProjectSchema } from './schemas/project.schema';
import {
  Business,
  BusinessSchema,
} from '../businesses/schemas/business.schema';
import {
  CompanyMembership,
  CompanyMembershipSchema,
} from '../company-memberships/schemas/company-membership.schema';
import {
  BusinessMembership,
  BusinessMembershipSchema,
} from '../business-memberships/schemas/business-membership.schema';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { ProjectAccessGuard } from './guards/project-access.guard';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Project.name, schema: ProjectSchema },
      // Cross-registered (not by importing BusinessesModule/
      // CompanyMembershipsModule/BusinessMembershipsModule) — this module
      // only needs the raw models for its own access checks, the same
      // no-cycle pattern used throughout Modules 40/41.
      { name: Business.name, schema: BusinessSchema },
      { name: CompanyMembership.name, schema: CompanyMembershipSchema },
      { name: BusinessMembership.name, schema: BusinessMembershipSchema },
    ]),
    AuthModule,
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService, ProjectAccessGuard],
  // ProjectAccessGuard exported so later modules (Module 43 Requirements)
  // can reuse it unchanged on their own `:projectId`-scoped routes instead
  // of duplicating Project authorization logic.
  exports: [MongooseModule, ProjectAccessGuard],
})
export class ProjectsModule {}
