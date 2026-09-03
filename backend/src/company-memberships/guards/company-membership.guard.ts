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
import {
  Company,
  CompanyDocument,
} from '../../companies/schemas/company.schema';
import {
  CompanyMembership,
  CompanyMembershipDocument,
  CompanyMembershipStatus,
} from '../schemas/company-membership.schema';
import { CompanyScopedRequest } from '../interfaces/company-scoped-request.interface';
import { COMPANY_ROLES_KEY } from '../decorators/company-roles.decorator';

/**
 * Tenant + role boundary for every `/companies/:companyId/*` route (V4
 * ADR-022: authorization is resolved from persisted membership state, never
 * from the JWT or the request body). Must run after JwtAuthGuard, so
 * `request.user.sub` is already set.
 *
 * - `companyId` is read only from the route param, never trusted from body.
 * - Membership is looked up by (companyId, userId) — never by a client-
 *   supplied membership id — and must be ACTIVE. `invited` does not count:
 *   an invited-but-not-yet-accepted user has no access.
 * - `@CompanyRoles(...)` on the handler, if present, further restricts by
 *   `CompanyMembership.role`; its absence means "any active member", not
 *   "skip the membership check".
 */
@Injectable()
export class CompanyMembershipGuard implements CanActivate {
  constructor(
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
    @InjectModel(CompanyMembership.name)
    private readonly companyMembershipModel: Model<CompanyMembershipDocument>,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CompanyScopedRequest>();
    const companyId = request.params.companyId;

    if (
      !companyId ||
      typeof companyId !== 'string' ||
      !Types.ObjectId.isValid(companyId)
    ) {
      throw new BadRequestException('Invalid company id.');
    }

    const company = await this.companyModel.findById(companyId).exec();
    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    const membership = await this.companyMembershipModel
      .findOne({
        companyId: new Types.ObjectId(companyId),
        userId: new Types.ObjectId(request.user.sub),
        status: CompanyMembershipStatus.ACTIVE,
      })
      .exec();

    if (!membership) {
      throw new ForbiddenException(
        'You are not an active member of this company.',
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

    request.companyMembership = {
      id: membership._id.toString(),
      role: membership.role,
    };
    return true;
  }
}
