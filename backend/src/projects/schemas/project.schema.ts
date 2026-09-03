import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Company } from '../../companies/schemas/company.schema';
import { Business } from '../../businesses/schemas/business.schema';
import { OwnerType } from '../../common/enums/owner-type.enum';

export type ProjectDocument = HydratedDocument<Project>;

export enum ProjectStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  ARCHIVED = 'archived',
}

export enum ArtifactType {
  USER_STORY = 'USER_STORY',
}

/**
 * Two ownership modes (Module 38 §projects, V4 ADR-002/ADR-004 [V4]):
 *
 *  - Personal:  ownerType=individual, ownerUserId required, companyId/businessId null.
 *               Authorized by ownerUserId === authenticatedUser.id; never touches
 *               Company/Business tenancy at all.
 *  - Company:   ownerType=company, companyId + businessId both required.
 *               Business.companyId === Project.companyId is a cross-collection
 *               invariant MongoDB cannot enforce — it is checked at the service
 *               layer (see Module 38 design doc, Data Integrity section).
 *
 * ownerType is immutable after creation — V4 does not support converting a
 * Personal Project into a Company Project (or back) in MVP.
 */
@Schema({ timestamps: true, collection: 'projects' })
export class Project {
  @Prop({ type: String, enum: OwnerType, required: true, immutable: true })
  ownerType: OwnerType;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: function (this: Project) {
      return this.ownerType === OwnerType.INDIVIDUAL;
    },
    default: null,
  })
  ownerUserId: Types.ObjectId | null;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Company.name,
    required: function (this: Project) {
      return this.ownerType === OwnerType.COMPANY;
    },
    default: null,
  })
  companyId: Types.ObjectId | null;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Business.name,
    required: function (this: Project) {
      return this.ownerType === OwnerType.COMPANY;
    },
    default: null,
  })
  businessId: Types.ObjectId | null;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({
    type: String,
    enum: ProjectStatus,
    default: ProjectStatus.DRAFT,
    required: true,
  })
  status: ProjectStatus;

  // Project Brief fields — carried unchanged from
  // business_analysis_platform_agreed_scope.md §8.1, not a Module 38 decision.
  @Prop({ trim: true })
  businessProblem?: string;

  @Prop({ trim: true })
  objective?: string;

  @Prop({ trim: true })
  targetUsers?: string;

  @Prop({ trim: true })
  businessContext?: string;

  @Prop({ trim: true })
  highLevelScope?: string;

  @Prop({ trim: true })
  outOfScope?: string;

  @Prop({ trim: true })
  domain?: string;

  @Prop({ trim: true })
  additionalNotes?: string;

  @Prop({
    type: String,
    enum: ArtifactType,
    default: ArtifactType.USER_STORY,
    required: true,
    immutable: true,
  })
  artifactType: ArtifactType;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  createdBy: Types.ObjectId;
}

export const ProjectSchema = SchemaFactory.createForClass(Project);

// Belt-and-suspenders on top of the per-field `required` functions above:
// guarantees the *other* pair of fields is actually null, not merely
// "not required" (Mongoose `required` alone would allow a stray value to
// slip through on the unused side). Documented in Module 38 as a
// schema-level invariant that still needs a service-level check behind it.
ProjectSchema.pre('validate', function (next) {
  if (this.ownerType === OwnerType.INDIVIDUAL) {
    if (this.companyId || this.businessId) {
      return next(
        new Error('Personal Project must not have companyId or businessId.'),
      );
    }
  } else if (this.ownerType === OwnerType.COMPANY) {
    if (this.ownerUserId) {
      return next(new Error('Company Project must not have ownerUserId.'));
    }
  }
  next();
});

// Personal Workspace "my projects" lookup.
ProjectSchema.index({ ownerUserId: 1 });
// Company-scoped, tenant-isolated project list — the primary Company/Business query.
ProjectSchema.index({ companyId: 1, businessId: 1 });
// filter by lifecycle status within either lookup above.
ProjectSchema.index({ status: 1 });
