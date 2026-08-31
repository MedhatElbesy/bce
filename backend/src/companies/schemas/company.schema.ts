import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';

export type CompanyDocument = HydratedDocument<Company>;

export enum CompanyStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
}

/**
 * Company tenant root (Module 38 §companies). No ownerId/ownerUserId field —
 * per V4 ADR-001, Company Admin is a CompanyMembership role, not a
 * document-level owner pointer. createdBy is audit-only.
 */
@Schema({ timestamps: true, collection: 'companies' })
export class Company {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true })
  description?: string;

  @Prop()
  logo?: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  createdBy: Types.ObjectId;

  @Prop({
    type: String,
    enum: CompanyStatus,
    default: CompanyStatus.ACTIVE,
    required: true,
  })
  status: CompanyStatus;
}

export const CompanySchema = SchemaFactory.createForClass(Company);

// "companies I created" / admin listing.
CompanySchema.index({ createdBy: 1 });
// filter active vs archived companies.
CompanySchema.index({ status: 1 });
