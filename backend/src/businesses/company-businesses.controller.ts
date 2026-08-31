import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CompanyMembershipGuard } from '../company-memberships/guards/company-membership.guard';
import { CompanyRoles } from '../company-memberships/decorators/company-roles.decorator';
import { CompanyRole } from '../company-memberships/schemas/company-membership.schema';
import { BusinessesService } from './businesses.service';
import { CreateBusinessDto } from './dto/create-business.dto';

/**
 * Creation and company-wide listing are Company-scoped operations, so they
 * reuse Module 40's CompanyMembershipGuard unchanged (companyId from the
 * route param, verified membership) — everything else about a specific
 * Business lives under `/businesses/:businessId` in businesses.controller.ts,
 * which derives its Company context from the Business itself instead.
 */
@Controller('companies/:companyId/businesses')
@UseGuards(JwtAuthGuard, CompanyMembershipGuard)
export class CompanyBusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Get()
  list(@Param('companyId') companyId: string) {
    return this.businessesService.listForCompany(companyId);
  }

  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @Post()
  create(
    @Param('companyId') companyId: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: CreateBusinessDto,
  ) {
    return this.businessesService.create(companyId, user.sub, dto);
  }
}
