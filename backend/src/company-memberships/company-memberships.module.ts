import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  CompanyMembership,
  CompanyMembershipSchema,
} from './schemas/company-membership.schema';
import { Company, CompanySchema } from '../companies/schemas/company.schema';
import { CompanyMembershipsService } from './company-memberships.service';
import { CompanyMembershipsController } from './company-memberships.controller';
import { CompanyMembershipGuard } from './guards/company-membership.guard';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CompanyMembership.name, schema: CompanyMembershipSchema },
      // Registered here too (not only in CompaniesModule) so
      // CompanyMembershipGuard's existence check has no dependency on
      // CompaniesModule — avoids a cross-module cycle since CompaniesModule
      // itself depends on this module for admin-membership creation.
      { name: Company.name, schema: CompanySchema },
    ]),
    UsersModule,
    AuthModule,
  ],
  controllers: [CompanyMembershipsController],
  providers: [CompanyMembershipsService, CompanyMembershipGuard],
  exports: [MongooseModule, CompanyMembershipsService, CompanyMembershipGuard],
})
export class CompanyMembershipsModule {}
