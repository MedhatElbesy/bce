import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { OwnerType } from '../../common/enums/owner-type.enum';

export type SubscriptionDocument = HydratedDocument<Subscription>;

export enum SubscriptionStatus {
  ACTIVE = 'active',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
}

/**
 * Individual and Company subscriptions share one collection, discriminated
 * by ownerType (Module 38 §subscriptions, V4 ADR-025) — no module proposes
 * separate collections, and their fields are otherwise identical.
 * `ownerModel` backs Mongoose's polymorphic `refPath` (ownerId points at
 * User when ownerType=individual, Company when ownerType=company) and is
 * derived automatically from ownerType, not set independently.
 *
 * `limits` is a deliberately open-ended placeholder: exact plan limit
 * numbers/dimensions are explicitly not finalized
 * (business_analysis_platform_agreed_scope.md §7.1, and still listed as a
 * non-blocking follow-up in FINAL_ARCHITECTURE_DECISIONS_V4.md) — this field
 * exists so the collection can hold whatever limits are decided later
 * without a schema migration, not to assert final limit values.
 */
@Schema({ timestamps: true, collection: 'subscriptions' })
export class Subscription {
  @Prop({ type: String, enum: OwnerType, required: true, immutable: true })
  ownerType: OwnerType;

  @Prop({
    type: String,
    enum: ['User', 'Company'],
    required: true,
  })
  ownerModel: 'User' | 'Company';

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'ownerModel',
  })
  ownerId: Types.ObjectId;

  // Plan catalog is not finalized (deferred product decision) — a plain
  // identifier string, not an enum, so it doesn't need a schema change
  // when the catalog is defined.
  @Prop({ required: true })
  plan: string;

  @Prop({
    type: String,
    enum: SubscriptionStatus,
    default: SubscriptionStatus.ACTIVE,
    required: true,
  })
  status: SubscriptionStatus;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  limits?: Record<string, unknown>;
}

export const SubscriptionSchema = SchemaFactory.createForClass(Subscription);

SubscriptionSchema.pre('validate', function (next) {
  this.ownerModel =
    this.ownerType === OwnerType.INDIVIDUAL ? 'User' : 'Company';
  next();
});

// "what subscription does this User/Company have" — the one query this
// collection exists to serve.
SubscriptionSchema.index({ ownerType: 1, ownerId: 1 });
