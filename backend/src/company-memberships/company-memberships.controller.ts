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
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';
import { CompanyMembershipGuard } from './guards/company-membership.guard';
import { CompanyRoles } from './decorators/company-roles.decorator';
import { CompanyRole } from './schemas/company-membership.schema';
import { CompanyMembershipsService } from './company-memberships.service';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';

/**
 * Namespace is `/companies/:companyId/members/*`, unprefixed like `/auth/*`
 * (Module 39) — still subject to the unresolved ADR-029 standardization; see
 * Module_40_Company_and_Membership_Management.md, "API Namespace".
 */
@Controller('companies/:companyId/members')
@UseGuards(JwtAuthGuard)
export class CompanyMembershipsController {
  constructor(private readonly membershipsService: CompanyMembershipsService) {}

  @UseGuards(CompanyMembershipGuard)
  @Get()
  list(@Param('companyId') companyId: string) {
    return this.membershipsService.listMembers(companyId);
  }

  @UseGuards(CompanyMembershipGuard)
  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @Post('invite')
  invite(@Param('companyId') companyId: string, @Body() dto: InviteMemberDto) {
    return this.membershipsService.invite(companyId, dto);
  }

  @UseGuards(CompanyMembershipGuard)
  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @Patch(':userId/role')
  updateRole(
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.membershipsService.updateRole(companyId, userId, dto.role);
  }

  @UseGuards(CompanyMembershipGuard)
  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':userId')
  remove(
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
  ) {
    return this.membershipsService.remove(companyId, userId);
  }

  /**
   * Accepting your own invitation happens before you have an ACTIVE
   * membership, so this route only carries JwtAuthGuard (class-level) —
   * CompanyMembershipGuard would reject the exact user who needs to call
   * this, since `invited` does not count as active membership.
   */
  @Post('accept')
  accept(
    @Param('companyId') companyId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membershipsService.accept(companyId, request.user.sub);
  }
}
