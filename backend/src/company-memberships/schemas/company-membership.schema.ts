import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Company } from '../../companies/schemas/company.schema';

export type CompanyMembershipDocument = HydratedDocument<CompanyMembership>;

export enum CompanyRole {
  COMPANY_ADMIN = 'company_admin',
  BA_MEMBER = 'ba_member',
}

export enum CompanyMembershipStatus {
  INVITED = 'invited',
  ACTIVE = 'active',
  REMOVED = 'removed',
}

/**
 * Source of Company-level role/access (Module 38 §companymemberships,
 * V4 ADR-001: User → CompanyMembership → Company). Never removed from
 * the collection — status transitions to `removed` instead, preserving
 * the audit trail of who was in a Company, with what role, and when.
 */
@Schema({ timestamps: true, collection: 'companymemberships' })
export class CompanyMembership {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  userId: Types.ObjectId;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Company.name,
    required: true,
  })
  companyId: Types.ObjectId;

  @Prop({ type: String, enum: CompanyRole, required: true })
  role: CompanyRole;

  @Prop({
    type: String,
    enum: CompanyMembershipStatus,
    default: CompanyMembershipStatus.INVITED,
    required: true,
  })
  status: CompanyMembershipStatus;

  @Prop()
  joinedAt?: Date;
}

export const CompanyMembershipSchema =
  SchemaFactory.createForClass(CompanyMembership);

// One membership record per user per company — explicitly required by
// the architecture decision, preserved verbatim from the module corpus.
CompanyMembershipSchema.index({ companyId: 1, userId: 1 }, { unique: true });
// "which companies does this user belong to" — workspace selector query.
CompanyMembershipSchema.index({ userId: 1 });
// "list active members of this company" — company member list view.
CompanyMembershipSchema.index({ companyId: 1, status: 1 });
