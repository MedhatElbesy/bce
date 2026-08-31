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
import { BusinessAccessGuard } from './guards/business-access.guard';
import { CompanyRoles } from '../company-memberships/decorators/company-roles.decorator';
import { CompanyRole } from '../company-memberships/schemas/company-membership.schema';
import { BusinessesService } from './businesses.service';
import { UpdateBusinessDto } from './dto/update-business.dto';

/**
 * Every route here is keyed only by `:businessId` — `companyId` is derived
 * server-side by BusinessAccessGuard from the Business document itself,
 * never taken from the client (V4: never trust a client-supplied tenant id).
 * Namespace is unprefixed, consistent with `/auth/*` and `/companies/*` —
 * still subject to the unresolved ADR-029 standardization.
 */
@Controller('businesses')
@UseGuards(JwtAuthGuard, BusinessAccessGuard)
export class BusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Get(':businessId')
  findOne(@Param('businessId') businessId: string) {
    return this.businessesService.findOne(businessId);
  }

  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @Patch(':businessId')
  update(
    @Param('businessId') businessId: string,
    @Body() dto: UpdateBusinessDto,
  ) {
    return this.businessesService.update(businessId, dto);
  }

  @CompanyRoles(CompanyRole.COMPANY_ADMIN)
  @Post(':businessId/archive')
  archive(@Param('businessId') businessId: string) {
    return this.businessesService.archive(businessId);
  }
}
