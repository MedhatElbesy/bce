import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Company, CompanySchema } from './schemas/company.schema';
import { CompaniesService } from './companies.service';
import { CompaniesController } from './companies.controller';
import { AuthModule } from '../auth/auth.module';
import { CompanyMembershipsModule } from '../company-memberships/company-memberships.module';
import { BusinessesModule } from '../businesses/businesses.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Company.name, schema: CompanySchema }]),
    AuthModule,
    CompanyMembershipsModule,
    BusinessesModule,
  ],
  controllers: [CompaniesController],
  providers: [CompaniesService],
  exports: [MongooseModule],
})
export class CompaniesModule {}
