import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  BusinessMembership,
  BusinessMembershipSchema,
} from './schemas/business-membership.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BusinessMembership.name, schema: BusinessMembershipSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class BusinessMembershipsModule {}
