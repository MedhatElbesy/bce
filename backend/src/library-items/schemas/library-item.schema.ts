import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Library } from '../../libraries/schemas/library.schema';

export type LibraryItemDocument = HydratedDocument<LibraryItem>;

/**
 * Exactly the four values approved by V4 ADR-013. Sub-Flow, Scenario,
 * Behavior, Expected Result, Acceptance Criteria, and Business Rule are
 * deliberately NOT here — they are content fields on a Feature/Flow item
 * (see `content`, per Module_4's node-content model), not LibraryItem types.
 */
export enum LibraryItemType {
  FEATURE = 'Feature',
  FLOW = 'Flow',
  TEMPLATE = 'Template',
  GENERATION_RULE = 'GenerationRule',
}

export enum LibraryItemStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

/**
 * The recursive tree node (Module 38 §libraryitems, V4 ADR-011/ADR-013/
 * ADR-014). Self-referencing `parentId` supports arbitrary depth — there is
 * deliberately no `featureId`/`flowId`/`subFlowId`/`scenarioId`, the fixed-
 * hierarchy shape the corpus repeatedly rejects.
 *
 * Template and GenerationRule are represented as LibraryItem documents
 * (discriminated by `type`), not as separate collections — a Module 38
 * judgment call: V4 ADR-013 states the tree is "the common navigation
 * structure" for all four types, and ADR-014 explicitly delegated the
 * storage-mechanism choice to Module 38. This keeps that statement literally
 * true and reuses LibraryItem's existing version/status/publishing machinery
 * for Template and GenerationRule instead of duplicating it. Flagged as a
 * judgment call, not asserted as something V4 already settled — see the
 * Module 38 design doc.
 */
@Schema({ timestamps: true, collection: 'libraryitems' })
export class LibraryItem {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Library.name,
    required: true,
  })
  libraryId: Types.ObjectId;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LibraryItem',
    default: null,
  })
  parentId: Types.ObjectId | null;

  @Prop({ type: String, enum: LibraryItemType, required: true })
  type: LibraryItemType;

  // Only meaningful when type=GenerationRule: which Feature/Flow item this
  // rule evaluates, preserving module_25's rule-attachment precedent
  // (its GenerationRule.libraryItemId) without a second collection.
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'LibraryItem' })
  appliesToItemId?: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true })
  description?: string;

  @Prop({ default: 0 })
  displayOrder: number;

  @Prop({
    type: String,
    enum: LibraryItemStatus,
    default: LibraryItemStatus.DRAFT,
    required: true,
  })
  status: LibraryItemStatus;

  @Prop({ default: 1, min: 1 })
  version: number;

  // Feature/Flow content — Business Rules, Scenarios, Expected Results,
  // Acceptance Criteria, User Story fragments (Module_4's node-content
  // model). Mixed: shape varies per Feature/Flow and is never fixed to one
  // schema by any module.
  @Prop({ type: mongoose.Schema.Types.Mixed })
  content?: Record<string, unknown>;

  // Template-only (type=Template): output structure definition (V4 ADR-014).
  @Prop({ type: mongoose.Schema.Types.Mixed })
  components?: Record<string, unknown>;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  variables?: Record<string, unknown>;

  // GenerationRule-only (type=GenerationRule): transformation/selection logic.
  @Prop({ type: mongoose.Schema.Types.Mixed })
  condition?: Record<string, unknown>;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  action?: Record<string, unknown>;

  @Prop()
  priority?: number;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  createdBy: Types.ObjectId;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  updatedBy: Types.ObjectId;
}

export const LibraryItemSchema = SchemaFactory.createForClass(LibraryItem);

// The primary child-lookup index — every tree navigation view runs this.
LibraryItemSchema.index({ libraryId: 1, parentId: 1 });
// filter by Feature/Flow/Template/GenerationRule within a Library.
LibraryItemSchema.index({ libraryId: 1, type: 1 });
// filter published vs. draft/archived within a Library.
LibraryItemSchema.index({ libraryId: 1, status: 1 });
