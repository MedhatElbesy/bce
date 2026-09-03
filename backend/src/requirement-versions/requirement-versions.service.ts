import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  RequirementVersion,
  RequirementVersionDocument,
  AcceptanceCriteriaFormat,
} from './schemas/requirement-version.schema';

const MAX_VERSION_NUMBER_RETRIES = 5;
const MONGO_DUPLICATE_KEY_ERROR_CODE = 11000;

export interface CreateRequirementVersionInput {
  requirementId: Types.ObjectId;
  createdBy: Types.ObjectId;
  selectionsSnapshot?: unknown[];
  customContent?: Record<string, unknown>;
  renderedOutput: unknown;
  templateSnapshot: unknown;
  generationSnapshot: unknown;
  acceptanceCriteriaFormat?: AcceptanceCriteriaFormat;
}

/**
 * Pure persistence layer for the append-only RequirementVersion collection
 * (Module 38 §requirementversions) — no Project/Requirement authorization
 * knowledge lives here; that belongs to RequirementsService, which is the
 * only caller. This service never computes `renderedOutput`/
 * `templateSnapshot`/`generationSnapshot` — those arrive as already-computed
 * input (see CreateRequirementVersionDto's comment for why).
 *
 * No update method exists — RequirementVersion is immutable by design.
 *
 * Versioning uses no Mongo transaction/session: this is a single insert
 * into one collection, so the schema's own unique `(requirementId,
 * versionNumber)` index is the atomicity guarantee, not application code.
 * Two concurrent creates racing for the same `versionNumber` will have
 * exactly one succeed and one hit a duplicate-key error (E11000); the
 * loser re-reads the new max and retries, bounded to
 * `MAX_VERSION_NUMBER_RETRIES` attempts before surfacing a 409. A
 * multi-document transaction (as Company creation uses) would be the
 * wrong tool here — there is only ever one document being written.
 */
@Injectable()
export class RequirementVersionsService {
  constructor(
    @InjectModel(RequirementVersion.name)
    private readonly versionModel: Model<RequirementVersionDocument>,
  ) {}

  async create(
    input: CreateRequirementVersionInput,
  ): Promise<RequirementVersionDocument> {
    for (let attempt = 0; attempt < MAX_VERSION_NUMBER_RETRIES; attempt++) {
      const versionNumber = await this.nextVersionNumber(input.requirementId);
      try {
        return await this.versionModel.create({
          requirementId: input.requirementId,
          versionNumber,
          selectionsSnapshot: input.selectionsSnapshot ?? [],
          customContent: input.customContent,
          renderedOutput: input.renderedOutput,
          templateSnapshot: input.templateSnapshot,
          generationSnapshot: input.generationSnapshot,
          acceptanceCriteriaFormat: input.acceptanceCriteriaFormat,
          createdBy: input.createdBy,
        });
      } catch (error) {
        if (!this.isDuplicateVersionNumber(error)) {
          throw error;
        }
        // Lost the race for this versionNumber — retry with a freshly read max.
      }
    }
    throw new ConflictException(
      'Could not allocate a RequirementVersion number after concurrent writes — please retry.',
    );
  }

  listForRequirement(
    requirementId: Types.ObjectId,
  ): Promise<RequirementVersionDocument[]> {
    return this.versionModel
      .find({ requirementId })
      .sort({ versionNumber: 1 })
      .exec();
  }

  findByVersionNumber(
    requirementId: Types.ObjectId,
    versionNumber: number,
  ): Promise<RequirementVersionDocument | null> {
    return this.versionModel.findOne({ requirementId, versionNumber }).exec();
  }

  private async nextVersionNumber(
    requirementId: Types.ObjectId,
  ): Promise<number> {
    const latest = await this.versionModel
      .findOne({ requirementId })
      .sort({ versionNumber: -1 })
      .select('versionNumber')
      .exec();
    return (latest?.versionNumber ?? 0) + 1;
  }

  private isDuplicateVersionNumber(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: number }).code === MONGO_DUPLICATE_KEY_ERROR_CODE
    );
  }
}
