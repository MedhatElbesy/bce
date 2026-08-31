import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Company } from '../../companies/schemas/company.schema';

export type BusinessDocument = HydratedDocument<Business>;

export enum BusinessStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
}

/**
 * Company-scoped organizational boundary (Module 38 §businesses, V4 ADR-002).
 * A Business cannot exist without a Company — companyId is always required,
 * there is no independent-tenant mode. No `isDefault` flag: the Default
 * Business created alongside a new Company (V4 ADR-002) is explicitly a
 * normal, unmarked Business record — nothing downstream needs to
 * distinguish it from any other.
 */
@Schema({ timestamps: true, collection: 'businesses' })
export class Business {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Company.name,
    required: true,
  })
  companyId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true })
  description?: string;

  // Status enum inferred by analogy with Company/Project's archive-not-delete
  // pattern — no module or ADR explicitly defines Business archive semantics;
  // flagged here rather than silently assumed (see Module 38 design doc).
  @Prop({
    type: String,
    enum: BusinessStatus,
    default: BusinessStatus.ACTIVE,
    required: true,
  })
  status: BusinessStatus;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  createdBy: Types.ObjectId;
}

export const BusinessSchema = SchemaFactory.createForClass(Business);

// "list this company's businesses" — the business switcher / company dashboard query.
BusinessSchema.index({ companyId: 1 });
