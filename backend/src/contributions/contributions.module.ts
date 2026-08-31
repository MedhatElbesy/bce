import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Contribution,
  ContributionSchema,
} from './schemas/contribution.schema';
import {
  LibraryItem,
  LibraryItemSchema,
} from '../library-items/schemas/library-item.schema';
import { Library, LibrarySchema } from '../libraries/schemas/library.schema';
import { ContributionsService } from './contributions.service';
import { ContributionsController } from './contributions.controller';
import { LibraryItemsService } from '../library-items/library-items.service';
import { LibrariesService } from '../libraries/libraries.service';
import { UsersService } from '../users/users.service';
import { User, UserSchema } from '../users/schemas/user.schema';
import { AuthModule } from '../auth/auth.module';
import { SystemAdminModule } from '../system-admin/system-admin.module';
import {
  CompanyMembership,
  CompanyMembershipSchema,
} from '../company-memberships/schemas/company-membership.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Contribution.name, schema: ContributionSchema },
      { name: LibraryItem.name, schema: LibraryItemSchema },
      { name: Library.name, schema: LibrarySchema },
      { name: User.name, schema: UserSchema },
      { name: CompanyMembership.name, schema: CompanyMembershipSchema },
    ]),
    AuthModule,
    SystemAdminModule,
  ],
  providers: [
    ContributionsService,
    LibraryItemsService,
    LibrariesService,
    UsersService,
  ],
  controllers: [ContributionsController],
  exports: [ContributionsService],
})
export class ContributionsModule {}
