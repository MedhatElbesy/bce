import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  BusinessMembership,
  BusinessMembershipSchema,
} from './schemas/business-membership.schema';
import {
  Business,
  BusinessSchema,
} from '../businesses/schemas/business.schema';
import {
  CompanyMembership,
  CompanyMembershipSchema,
} from '../company-memberships/schemas/company-membership.schema';
import { BusinessMembershipsService } from './business-memberships.service';
import { BusinessMembershipsController } from './business-memberships.controller';
import { AuthModule } from '../auth/auth.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BusinessMembership.name, schema: BusinessMembershipSchema },
      // Cross-registered (not only in their own modules) so this module's
      // service can independently re-derive tenant context from businessId
      // rather than trusting anything passed from the controller layer.
      { name: Business.name, schema: BusinessSchema },
      { name: CompanyMembership.name, schema: CompanyMembershipSchema },
    ]),
    AuthModule,
    BusinessesModule, // for BusinessAccessGuard
    UsersModule,
  ],
  controllers: [BusinessMembershipsController],
  providers: [BusinessMembershipsService],
  exports: [MongooseModule, BusinessMembershipsService],
})
export class BusinessMembershipsModule {}
