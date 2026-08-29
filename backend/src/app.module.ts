import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { UsersModule } from './users/users.module';
import { CompaniesModule } from './companies/companies.module';
import { CompanyMembershipsModule } from './company-memberships/company-memberships.module';
import { BusinessesModule } from './businesses/businesses.module';
import { BusinessMembershipsModule } from './business-memberships/business-memberships.module';
import { ProjectsModule } from './projects/projects.module';
import { RequirementsModule } from './requirements/requirements.module';
import { RequirementVersionsModule } from './requirement-versions/requirement-versions.module';
import { LibrariesModule } from './libraries/libraries.module';
import { LibraryItemsModule } from './library-items/library-items.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { RefreshTokensModule } from './refresh-tokens/refresh-tokens.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGODB_URI'),
      }),
    }),

    // Module 38 — database/schema layer only. No auth, RBAC, or domain
    // controllers/services beyond schema registration are implemented here
    // (see FINAL_ARCHITECTURE_DECISIONS_V4.md, Module_38_MongoDB_Database_
    // Architecture_and_Mongoose_Schemas.md).
    UsersModule,
    CompaniesModule,
    CompanyMembershipsModule,
    BusinessesModule,
    BusinessMembershipsModule,
    ProjectsModule,
    RequirementsModule,
    RequirementVersionsModule,
    LibrariesModule,
    LibraryItemsModule,
    SubscriptionsModule,
    RefreshTokensModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
