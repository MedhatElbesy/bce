import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Requirement } from '../../requirements/schemas/requirement.schema';

export type RequirementVersionDocument = HydratedDocument<RequirementVersion>;

export enum AcceptanceCriteriaFormat {
  GHERKIN = 'GHERKIN',
  BULLET_POINTS = 'BULLET_POINTS',
}

/**
 * One selected Library node's content/version, captured at selection time —
 * this sub-document, repeated in `selectionsSnapshot`, IS the Library
 * Snapshot (V4 ADR-010). `content` is Mixed deliberately: a LibraryItem's
 * content shape varies by `type` (Feature/Flow content differs from a
 * GenerationRule's condition/action), and no module fixes one shared shape
 * across types — Mixed here is an honest reflection of that, not a shortcut.
 */
@Schema({ _id: false })
class SelectedItemSnapshot {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LibraryItem',
    required: true,
  })
  libraryItemId: Types.ObjectId;

  @Prop({ required: true })
  type: string;

  @Prop({ required: true })
  version: number;

  @Prop({ required: true })
  name: string;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  content: Record<string, unknown>;
}
const SelectedItemSnapshotSchema =
  SchemaFactory.createForClass(SelectedItemSnapshot);

/** Given/When/Then, per the corpus's consistently-used Acceptance Criteria structure. */
@Schema({ _id: false })
class AcceptanceCriterion {
  @Prop({ required: true })
  given: string;

  @Prop({ required: true })
  when: string;

  @Prop({ required: true })
  then: string;
}
const AcceptanceCriterionSchema =
  SchemaFactory.createForClass(AcceptanceCriterion);

/** The one generated User Story + AC set for this version (V4 ADR-007). */
@Schema({ _id: false })
class RenderedOutput {
  @Prop({ required: true })
  userStoryTitle: string;

  @Prop({ required: true })
  userStoryDescription: string;

  @Prop({ type: [AcceptanceCriterionSchema], default: [] })
  acceptanceCriteria: AcceptanceCriterion[];
}
const RenderedOutputSchema = SchemaFactory.createForClass(RenderedOutput);

/** The Template LibraryItem's content/version used to render this version. */
@Schema({ _id: false })
class TemplateSnapshot {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LibraryItem',
    required: true,
  })
  templateItemId: Types.ObjectId;

  @Prop({ required: true })
  version: number;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  components: Record<string, unknown>;
}
const TemplateSnapshotSchema = SchemaFactory.createForClass(TemplateSnapshot);

/** The GenerationRule LibraryItem's content/version applied for this version. */
@Schema({ _id: false })
class GenerationSnapshot {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LibraryItem',
    required: true,
  })
  generationRuleItemId: Types.ObjectId;

  @Prop({ required: true })
  version: number;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  condition: Record<string, unknown>;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  action: Record<string, unknown>;
}
const GenerationSnapshotSchema =
  SchemaFactory.createForClass(GenerationSnapshot);

/**
 * Immutable historical version (Module 38 §requirementversions, V4 ADR-006/
 * ADR-009/ADR-010). Append-only by design: no update service method is ever
 * exposed for this collection (see Module 38 design doc, Immutability
 * section) — there is deliberately no `updatedAt` field, since one was never
 * intended. Restoring an old version (ADR-009) creates a brand new document
 * here; it never touches an existing one.
 *
 * No companyId/businessId — tenant scope is resolved transitively via
 * `requirementId → Requirement.companyId/businessId`. RequirementVersion is
 * only ever queried by requirementId (version history, current-version
 * lookup), never directly by tenant scope, so denormalizing further would
 * add write-sync surface with no read benefit.
 */
@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'requirementversions',
})
export class RequirementVersion {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Requirement.name,
    required: true,
  })
  requirementId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  versionNumber: number;

  @Prop({ type: [SelectedItemSnapshotSchema], required: true, default: [] })
  selectionsSnapshot: SelectedItemSnapshot[];

  @Prop({ type: mongoose.Schema.Types.Mixed })
  customContent?: Record<string, unknown>;

  @Prop({ type: RenderedOutputSchema, required: true })
  renderedOutput: RenderedOutput;

  @Prop({ type: TemplateSnapshotSchema, required: true })
  templateSnapshot: TemplateSnapshot;

  @Prop({ type: GenerationSnapshotSchema, required: true })
  generationSnapshot: GenerationSnapshot;

  @Prop({
    type: String,
    enum: AcceptanceCriteriaFormat,
    default: AcceptanceCriteriaFormat.GHERKIN,
  })
  acceptanceCriteriaFormat?: AcceptanceCriteriaFormat;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  createdBy: Types.ObjectId;
}

export const RequirementVersionSchema =
  SchemaFactory.createForClass(RequirementVersion);

// Enforces sequential, non-duplicate version numbers per Requirement, and
// serves the version-history list / "get version N" lookup.
RequirementVersionSchema.index(
  { requirementId: 1, versionNumber: 1 },
  { unique: true },
);
// "get the latest version" / history ordered by time.
RequirementVersionSchema.index({ requirementId: 1, createdAt: -1 });
