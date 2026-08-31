import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { BusinessAccessGuard } from '../businesses/guards/business-access.guard';
import { CompanyRoles } from '../company-memberships/decorators/company-roles.decorator';
import { CompanyRole } from '../company-memberships/schemas/company-membership.schema';
import { BusinessMembershipsService } from './business-memberships.service';
import { GrantMembershipDto } from './dto/grant-membership.dto';
import { UpdateMembershipRoleDto } from './dto/update-membership-role.dto';

/**
 * Grant/role-change/revoke require `company_admin` (V4 ADR-003: Company
 * Admin exclusively controls BusinessMembership — Business Admin cannot).
 * Authority is checked via CompanyMembership.role, reusing Module 40's
 * `@CompanyRoles` metadata — there is no separate Business-level role check
 * here, because ADR-003 places this authority at the Company layer, not the
 * Business layer.
 */
@Controller('businesses/:businessId/memberships')
@UseGuards(JwtAuthGuard, BusinessAccessGuard)
export class BusinessMembershipsController {
  constructor(
    private readonly membershipsService: BusinessMembershipsService,
  ) {}

  @Get()
  list(@Param('businessId') businessId: string) {
    return this.membershipsService.listForBusiness(businessId);
  }

  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @Post('grant')
  grant(
    @Param('businessId') businessId: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: GrantMembershipDto,
  ) {
    return this.membershipsService.grant(businessId, user.sub, dto);
  }

  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @Patch(':userId/role')
  updateRole(
    @Param('businessId') businessId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateMembershipRoleDto,
  ) {
    return this.membershipsService.updateRole(businessId, userId, dto.role);
  }

  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':userId')
  revoke(
    @Param('businessId') businessId: string,
    @Param('userId') userId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.membershipsService.revoke(businessId, userId, user.sub);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('leave')
  leave(
    @Param('businessId') businessId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.membershipsService.leave(businessId, user.sub);
  }
}
