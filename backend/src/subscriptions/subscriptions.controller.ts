import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CompanyMembershipGuard } from '../company-memberships/guards/company-membership.guard';
import { SubscriptionsService } from './subscriptions.service';

/**
 * Personal route is unprefixed like `/libraries/personal` (Module 44);
 * Company route nests under `/companies/:companyId/subscription` like
 * `/companies/:companyId/members` (Module 40) — both still subject to the
 * unresolved ADR-029 namespace standardization.
 */
@Controller()
@UseGuards(JwtAuthGuard)
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('subscriptions/personal')
  getPersonalSubscription(@CurrentUser() user: { sub: string }) {
    return this.subscriptionsService.findPersonalSubscription(user.sub);
  }

  @UseGuards(CompanyMembershipGuard)
  @Get('companies/:companyId/subscription')
  getCompanySubscription(@Param('companyId') companyId: string) {
    return this.subscriptionsService.findCompanySubscription(companyId);
  }
}
