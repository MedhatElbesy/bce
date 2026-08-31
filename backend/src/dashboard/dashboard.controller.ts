import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CompanyMembershipGuard } from '../company-memberships/guards/company-membership.guard';
import { SystemAdminGuard } from '../system-admin/guards/system-admin.guard';
import { PersonalDashboardService } from './personal-dashboard.service';
import { CompanyDashboardService } from './company-dashboard.service';
import { SystemDashboardService } from './system-dashboard.service';
import { NavigationContextService } from './navigation-context.service';

/**
 * `/dashboard/*` is a temporary, smallest-risk convention — consistent
 * with every prior module's unprefixed namespace choice (`/auth/*`,
 * `/companies/*`, `/projects/*`, ...). ADR-029 remains unresolved; this is
 * not a claim that `/dashboard` is the final API namespace.
 *
 * `GET /dashboard/system` (Module 50) is gated by `SystemAdminGuard`
 * (Module 49) alone — not `CompanyMembershipGuard`, not any Business
 * authorization — since it is a platform-level capability with no
 * Company/Business context in its route at all. No separate Business
 * Dashboard route exists (V4: Business has no independent dashboard
 * shell) — `GET .../business/:businessId` re-shapes the same Company
 * Dashboard response, it does not introduce a second dashboard type.
 */
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(
    private readonly personalDashboardService: PersonalDashboardService,
    private readonly companyDashboardService: CompanyDashboardService,
    private readonly systemDashboardService: SystemDashboardService,
    private readonly navigationContextService: NavigationContextService,
  ) {}

  @Get('personal')
  getPersonalDashboard(@CurrentUser() user: { sub: string }) {
    return this.personalDashboardService.getDashboard(user.sub);
  }

  @UseGuards(CompanyMembershipGuard)
  @Get('company/:companyId')
  getCompanyDashboard(@Param('companyId') companyId: string) {
    return this.companyDashboardService.getDashboard(companyId);
  }

  @UseGuards(CompanyMembershipGuard)
  @Get('company/:companyId/business/:businessId')
  getBusinessDashboard(
    @Param('companyId') companyId: string,
    @Param('businessId') businessId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.companyDashboardService.getBusinessDashboard(
      companyId,
      businessId,
      user.sub,
    );
  }

  @UseGuards(SystemAdminGuard)
  @Get('system')
  getSystemDashboard() {
    return this.systemDashboardService.getDashboard();
  }

  @Get('context')
  getNavigationContext(@CurrentUser() user: { sub: string }) {
    return this.navigationContextService.getContext(user.sub);
  }
}
