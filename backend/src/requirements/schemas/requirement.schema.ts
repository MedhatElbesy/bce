import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Company } from '../../companies/schemas/company.schema';
import { Business } from '../../businesses/schemas/business.schema';
import { Project } from '../../projects/schemas/project.schema';

export type RequirementDocument = HydratedDocument<Requirement>;

export enum RequirementStatus {
  DRAFT = 'draft',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  ARCHIVED = 'archived',
}

/**
 * Logical Requirement container (Module 38 §requirements, V4 ADR-006/ADR-007/
 * ADR-008). companyId/businessId are intentionally denormalized from the
 * parent Project (V4 ADR-005 explicitly delegated this choice to Module 38)
 * so tenant-scoped queries don't need a join through Project. Kept in sync
 * with the parent Project is a service-layer responsibility — this schema
 * cannot see Project's fields to validate the match itself, and does not
 * pretend to (see Module 38 design doc, Data Integrity section). Nullness
 * mirrors the parent exactly: both null for a Requirement under a Personal
 * Project, both required/matching for one under a Company Project.
 */
@Schema({ timestamps: true, collection: 'requirements' })
export class Requirement {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Project.name,
    required: true,
  })
  projectId: Types.ObjectId;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Company.name,
    default: null,
  })
  companyId: Types.ObjectId | null;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Business.name,
    default: null,
  })
  businessId: Types.ObjectId | null;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({
    type: String,
    enum: RequirementStatus,
    default: RequirementStatus.DRAFT,
    required: true,
  })
  status: RequirementStatus;

  // Not `required: true` — absent until the first RequirementVersion is generated.
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'RequirementVersion' })
  currentVersionId?: Types.ObjectId;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  createdBy: Types.ObjectId;
}

export const RequirementSchema = SchemaFactory.createForClass(Requirement);

// "all Requirements in this Project" — Requirement Builder / backlog view.
RequirementSchema.index({ projectId: 1 });
// tenant-scoped list view, mirrors Project's own (companyId, businessId) index.
RequirementSchema.index({ companyId: 1, businessId: 1 });
RequirementSchema.index({ status: 1 });
