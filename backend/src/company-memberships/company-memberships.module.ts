import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  CompanyMembership,
  CompanyMembershipSchema,
} from './schemas/company-membership.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CompanyMembership.name, schema: CompanyMembershipSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class CompanyMembershipsModule {}
