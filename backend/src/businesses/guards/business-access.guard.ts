import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Reflector } from '@nestjs/core';
import { Model, Types } from 'mongoose';
import { Business, BusinessDocument } from '../schemas/business.schema';
import {
  CompanyMembership,
  CompanyMembershipDocument,
  CompanyMembershipStatus,
} from '../../company-memberships/schemas/company-membership.schema';
import { COMPANY_ROLES_KEY } from '../../company-memberships/decorators/company-roles.decorator';
import { BusinessScopedRequest } from '../interfaces/business-scoped-request.interface';

/**
 * Tenant boundary for every `/businesses/:businessId/*` route (V4: "never
 * query a Business only by businessId without validating its Company
 * context"). `companyId` is never taken from the client — it is derived
 * here from the Business document itself, then used to look up the
 * caller's CompanyMembership. Reuses `@CompanyRoles(...)` (Module 40) for
 * role gating, since Business-level admin authority over BusinessMembership
 * belongs to Company Admin, not a Business-level role (V4 ADR-003).
 */
@Injectable()
export class BusinessAccessGuard implements CanActivate {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(CompanyMembership.name)
    private readonly companyMembershipModel: Model<CompanyMembershipDocument>,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<BusinessScopedRequest>();
    const businessId = request.params.businessId;

    if (
      !businessId ||
      typeof businessId !== 'string' ||
      !Types.ObjectId.isValid(businessId)
    ) {
      throw new BadRequestException('Invalid business id.');
    }

    const business = await this.businessModel.findById(businessId).exec();
    if (!business) {
      throw new NotFoundException('Business not found.');
    }

    const membership = await this.companyMembershipModel
      .findOne({
        companyId: business.companyId,
        userId: new Types.ObjectId(request.user.sub),
        status: CompanyMembershipStatus.ACTIVE,
      })
      .exec();

    if (!membership) {
      throw new ForbiddenException(
        'You are not an active member of this Business’s Company.',
      );
    }

    const requiredRoles = this.reflector.get<string[] | undefined>(
      COMPANY_ROLES_KEY,
      context.getHandler(),
    );
    if (
      requiredRoles &&
      requiredRoles.length > 0 &&
      !requiredRoles.includes(membership.role)
    ) {
      throw new ForbiddenException(
        'Insufficient Company role for this operation.',
      );
    }

    request.business = {
      id: business._id.toString(),
      companyId: business.companyId.toString(),
    };
    request.companyMembership = {
      id: membership._id.toString(),
      role: membership.role,
    };
    return true;
  }
}
