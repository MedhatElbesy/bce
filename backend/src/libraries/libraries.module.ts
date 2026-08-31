import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Library, LibrarySchema } from './schemas/library.schema';
import {
  CompanyMembership,
  CompanyMembershipSchema,
} from '../company-memberships/schemas/company-membership.schema';
import { LibrariesService } from './libraries.service';
import { LibrariesController } from './libraries.controller';
import { CompanyLibraryController } from './company-library.controller';
import { LibraryAccessGuard } from './guards/library-access.guard';
import { AuthModule } from '../auth/auth.module';
import { CompanyMembershipsModule } from '../company-memberships/company-memberships.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Library.name, schema: LibrarySchema },
      // Cross-registered — LibrariesService/LibraryAccessGuard need the raw
      // CompanyMembership model for their own checks, same no-cycle pattern
      // used throughout Modules 40–43.
      { name: CompanyMembership.name, schema: CompanyMembershipSchema },
    ]),
    AuthModule,
    CompanyMembershipsModule, // for CompanyMembershipGuard, reused unchanged
  ],
  controllers: [LibrariesController, CompanyLibraryController],
  providers: [LibrariesService, LibraryAccessGuard],
  // LibraryAccessGuard exported so LibraryItemsModule can reuse it instead
  // of duplicating Library authorization logic.
  exports: [MongooseModule, LibrariesService, LibraryAccessGuard],
})
export class LibrariesModule {}
