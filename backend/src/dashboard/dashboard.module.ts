import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Company, CompanySchema } from '../companies/schemas/company.schema';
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
import { Project, ProjectSchema } from '../projects/schemas/project.schema';
import {
  Requirement,
  RequirementSchema,
} from '../requirements/schemas/requirement.schema';
import { Library, LibrarySchema } from '../libraries/schemas/library.schema';
import {
  LibraryItem,
  LibraryItemSchema,
} from '../library-items/schemas/library-item.schema';
import {
  Subscription,
  SubscriptionSchema,
} from '../subscriptions/schemas/subscription.schema';
import { DashboardController } from './dashboard.controller';
import { PersonalDashboardService } from './personal-dashboard.service';
import { CompanyDashboardService } from './company-dashboard.service';
import { SystemDashboardService } from './system-dashboard.service';
import { NavigationContextService } from './navigation-context.service';
import { AuthModule } from '../auth/auth.module';
import { CompanyMembershipsModule } from '../company-memberships/company-memberships.module';
import { SystemAdminModule } from '../system-admin/system-admin.module';

/**
 * Dashboard is a computed read model only (V4) — no `Dashboard` schema, no
 * `dashboards` collection. Every model below is registered purely for
 * read/count queries against the existing 12 approved collections; none
 * are written to here. `GET /dashboard/system` (Module 50) closes the gap
 * Module 47 left open — see `SystemDashboardService`.
 */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Company.name, schema: CompanySchema },
      { name: Business.name, schema: BusinessSchema },
      { name: CompanyMembership.name, schema: CompanyMembershipSchema },
      { name: BusinessMembership.name, schema: BusinessMembershipSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: Requirement.name, schema: RequirementSchema },
      { name: Library.name, schema: LibrarySchema },
      { name: LibraryItem.name, schema: LibraryItemSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
    ]),
    AuthModule,
    CompanyMembershipsModule, // for CompanyMembershipGuard, reused unchanged
    SystemAdminModule, // for SystemAdminGuard, reused unchanged (Module 49)
  ],
  controllers: [DashboardController],
  providers: [
    PersonalDashboardService,
    CompanyDashboardService,
    SystemDashboardService,
    NavigationContextService,
  ],
})
export class DashboardModule {}
