import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Business, BusinessSchema } from './schemas/business.schema';
import {
  CompanyMembership,
  CompanyMembershipSchema,
} from '../company-memberships/schemas/company-membership.schema';
import { BusinessesService } from './businesses.service';
import { BusinessesController } from './businesses.controller';
import { CompanyBusinessesController } from './company-businesses.controller';
import { BusinessAccessGuard } from './guards/business-access.guard';
import { AuthModule } from '../auth/auth.module';
import { CompanyMembershipsModule } from '../company-memberships/company-memberships.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Business.name, schema: BusinessSchema },
      // Registered here too (not only in CompanyMembershipsModule) so
      // BusinessAccessGuard's membership check has no dependency beyond
      // this module — same cross-registration pattern used throughout
      // Module 40 to avoid cycles.
      { name: CompanyMembership.name, schema: CompanyMembershipSchema },
    ]),
    AuthModule,
    // For CompanyMembershipGuard, reused unchanged by CompanyBusinessesController.
    CompanyMembershipsModule,
  ],
  controllers: [CompanyBusinessesController, BusinessesController],
  providers: [BusinessesService, BusinessAccessGuard],
  exports: [MongooseModule, BusinessesService, BusinessAccessGuard],
})
export class BusinessesModule {}
