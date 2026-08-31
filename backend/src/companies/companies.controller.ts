import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CompanyMembershipGuard } from '../company-memberships/guards/company-membership.guard';
import { CompanyRoles } from '../company-memberships/decorators/company-roles.decorator';
import { CompanyRole } from '../company-memberships/schemas/company-membership.schema';
import { CompanyMembershipsService } from '../company-memberships/company-memberships.service';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

/**
 * Namespace is `/companies/*`, unprefixed like `/auth/*` (Module 39) —
 * still subject to the unresolved ADR-029 standardization; see
 * Module_40_Company_and_Membership_Management.md, "API Namespace".
 */
@Controller('companies')
@UseGuards(JwtAuthGuard)
export class CompaniesController {
  constructor(
    private readonly companiesService: CompaniesService,
    private readonly membershipsService: CompanyMembershipsService,
  ) {}

  @Post()
  create(@CurrentUser() user: { sub: string }, @Body() dto: CreateCompanyDto) {
    return this.companiesService.create(user.sub, dto);
  }

  @Get()
  findMine(@CurrentUser() user: { sub: string }) {
    return this.companiesService.findMine(user.sub);
  }

  @UseGuards(CompanyMembershipGuard)
  @Get(':companyId')
  findOne(@Param('companyId') companyId: string) {
    return this.companiesService.findOne(companyId);
  }

  @UseGuards(CompanyMembershipGuard)
  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @Patch(':companyId')
  update(@Param('companyId') companyId: string, @Body() dto: UpdateCompanyDto) {
    return this.companiesService.update(companyId, dto);
  }

  @UseGuards(CompanyMembershipGuard)
  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @Post(':companyId/archive')
  archive(@Param('companyId') companyId: string) {
    return this.companiesService.archive(companyId);
  }

  @UseGuards(CompanyMembershipGuard)
  @Post(':companyId/leave')
  leave(
    @Param('companyId') companyId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.membershipsService.leave(companyId, user.sub);
  }
}
