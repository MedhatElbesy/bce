import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Business } from '../../businesses/schemas/business.schema';

export type BusinessMembershipDocument = HydratedDocument<BusinessMembership>;

export enum BusinessRole {
  BUSINESS_ADMIN = 'business_admin',
  BA_MEMBER = 'ba_member',
}

export enum BusinessMembershipStatus {
  ACTIVE = 'active',
  REVOKED = 'revoked',
}

/**
 * Business-level role/access, separate from CompanyMembership
 * (Module 38 §businessmemberships, V4 ADR-003). Only a user holding an
 * active `company_admin` CompanyMembership on the owning Company's Company
 * may write grantedBy/revokedBy here — Business Admin cannot grant, revoke,
 * or reassign BusinessMembership. That authorization rule is enforced by a
 * guard/service, not by this schema (see Module 38 design doc, Data
 * Integrity section) — the schema only carries the audit fields needed to
 * prove it happened correctly.
 */
@Schema({ timestamps: true, collection: 'businessmemberships' })
export class BusinessMembership {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  userId: Types.ObjectId;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Business.name,
    required: true,
  })
  businessId: Types.ObjectId;

  @Prop({ type: String, enum: BusinessRole, required: true })
  role: BusinessRole;

  @Prop({
    type: String,
    enum: BusinessMembershipStatus,
    default: BusinessMembershipStatus.ACTIVE,
    required: true,
  })
  status: BusinessMembershipStatus;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  grantedBy: Types.ObjectId;

  @Prop({ required: true })
  grantedAt: Date;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: User.name })
  revokedBy?: Types.ObjectId;

  @Prop()
  revokedAt?: Date;
}

export const BusinessMembershipSchema =
  SchemaFactory.createForClass(BusinessMembership);

// One membership record per user per business — added by direct analogy
// with CompanyMembership's explicitly-required (companyId, userId)
// uniqueness; not literally restated by V4 for BusinessMembership, flagged
// as an inference in the Module 38 design doc.
BusinessMembershipSchema.index({ businessId: 1, userId: 1 }, { unique: true });
// "which businesses does this user have access to" — business switcher query.
BusinessMembershipSchema.index({ userId: 1 });
// "list active members of this business".
BusinessMembershipSchema.index({ businessId: 1, status: 1 });
