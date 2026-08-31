import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { LibraryItem } from '../../library-items/schemas/library-item.schema';
import { Library } from '../../libraries/schemas/library.schema';

export type ContributionDocument = HydratedDocument<Contribution>;

export enum ContributionStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum ContributionType {
  FEATURE = 'Feature',
  FLOW = 'Flow',
}

/**
 * Contribution System for MVP (Module 70). A user submits a Feature or Flow
 * for System Library review. System Admin approves/rejects. Approved
 * contributions are added to System Library and contributor receives +1 Point.
 */
@Schema({ timestamps: true, collection: 'contributions' })
export class Contribution {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  contributorId: Types.ObjectId;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: LibraryItem.name,
    required: true,
  })
  sourceItemId: Types.ObjectId;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Library.name,
    required: true,
  })
  sourceLibraryId: Types.ObjectId;

  @Prop({ type: String, enum: ContributionType, required: true })
  type: ContributionType;

  @Prop({ required: true, trim: true })
  itemName: string;

  @Prop({ type: mongoose.Schema.Types.Mixed, required: true })
  itemSnapshot: Record<string, unknown>;

  @Prop({
    type: String,
    enum: ContributionStatus,
    default: ContributionStatus.PENDING,
    required: true,
  })
  status: ContributionStatus;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: User.name })
  reviewedBy?: Types.ObjectId;

  @Prop()
  reviewedAt?: Date;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: LibraryItem.name })
  systemLibraryItemId?: Types.ObjectId;

  @Prop({ default: false })
  pointsAwarded: boolean;
}

export const ContributionSchema = SchemaFactory.createForClass(Contribution);

ContributionSchema.index({ contributorId: 1, status: 1 });
ContributionSchema.index({ status: 1 });
ContributionSchema.index({ sourceItemId: 1, sourceLibraryId: 1 });
