import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CompanyMembershipGuard } from '../company-memberships/guards/company-membership.guard';
import { LibrariesService } from './libraries.service';

/**
 * Reuses Module 40's `CompanyMembershipGuard` unchanged (any active
 * member, no `@CompanyRoles` restriction — matches `module_31`'s "any
 * active Company Member can Publish" stance for Company Library).
 */
@Controller('companies/:companyId/library')
@UseGuards(JwtAuthGuard, CompanyMembershipGuard)
export class CompanyLibraryController {
  constructor(private readonly librariesService: LibrariesService) {}

  @Get()
  getCompanyLibrary(@Param('companyId') companyId: string) {
    return this.librariesService.getOrCreateCompanyLibrary(companyId);
  }
}
