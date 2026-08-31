import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Contribution,
  ContributionDocument,
  ContributionStatus,
  ContributionType,
} from './schemas/contribution.schema';
import { CreateContributionDto } from './dto/create-contribution.dto';
import { ContributionResponse } from './interfaces/contribution-response.interface';
import { LibraryItemsService } from '../library-items/library-items.service';
import { LibrariesService } from '../libraries/libraries.service';
import {
  LibraryItem,
  LibraryItemType,
} from '../library-items/schemas/library-item.schema';
import { UsersService } from '../users/users.service';
import { Library, LibraryScope } from '../libraries/schemas/library.schema';

@Injectable()
export class ContributionsService {
  constructor(
    @InjectModel(Contribution.name)
    private readonly contributionModel: Model<ContributionDocument>,
    @InjectModel(LibraryItem.name)
    private readonly itemModel: Model<LibraryItem>,
    @InjectModel(Library.name) private readonly libraryModel: Model<Library>,
    private readonly libraryItemsService: LibraryItemsService,
    private readonly librariesService: LibrariesService,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Submit a Feature or Flow for System Library review.
   * - Verifies contributor access to source item
   * - Creates server-side snapshot
   * - Sets status to PENDING
   * Never trust contributor ID from client.
   */
  async submit(
    userId: string,
    dto: CreateContributionDto,
  ): Promise<ContributionResponse> {
    const userObjectId = new Types.ObjectId(userId);
    const sourceLibraryId = new Types.ObjectId(dto.sourceLibraryId);
    const sourceItemId = new Types.ObjectId(dto.sourceItemId);

    // Verify source library exists and is accessible
    const sourceLibrary = await this.libraryModel
      .findById(sourceLibraryId)
      .exec();
    if (!sourceLibrary) {
      throw new NotFoundException('Source library not found.');
    }

    await this.librariesService.assertAccessible(sourceLibrary, userId);

    // Verify source item exists and belongs to source library
    const sourceItem = await this.itemModel.findById(sourceItemId).exec();
    if (!sourceItem || !sourceItem.libraryId.equals(sourceLibraryId)) {
      throw new NotFoundException(
        'Source item not found in the specified library.',
      );
    }

    // Only Feature and Flow can be contributed
    if (
      sourceItem.type !== LibraryItemType.FEATURE &&
      sourceItem.type !== LibraryItemType.FLOW
    ) {
      throw new BadRequestException(
        `Only ${LibraryItemType.FEATURE} and ${LibraryItemType.FLOW} can be contributed.`,
      );
    }

    // Create contribution with snapshot
    const contribution = await this.contributionModel.create({
      contributorId: userObjectId,
      sourceItemId,
      sourceLibraryId,
      type:
        sourceItem.type === LibraryItemType.FEATURE
          ? ContributionType.FEATURE
          : ContributionType.FLOW,
      itemName: sourceItem.name,
      itemSnapshot: this.createSnapshot(sourceItem),
      status: ContributionStatus.PENDING,
      pointsAwarded: false,
    });

    return this.toResponse(contribution);
  }

  /**
   * List pending contributions (System Admin only endpoint will check authorization).
   */
  async listPending(): Promise<ContributionResponse[]> {
    const contributions = await this.contributionModel
      .find({ status: ContributionStatus.PENDING })
      .sort({ createdAt: -1 })
      .exec();
    return contributions.map((c) => this.toResponse(c));
  }

  /**
   * Get a specific contribution.
   */
  async getById(id: string): Promise<ContributionResponse> {
    const contribution = await this.contributionModel.findById(id).exec();
    if (!contribution) {
      throw new NotFoundException('Contribution not found.');
    }
    return this.toResponse(contribution);
  }

  /**
   * List contributions submitted by a specific user.
   */
  async listByContributor(userId: string): Promise<ContributionResponse[]> {
    const userObjectId = new Types.ObjectId(userId);
    const contributions = await this.contributionModel
      .find({ contributorId: userObjectId })
      .sort({ createdAt: -1 })
      .exec();
    return contributions.map((c) => this.toResponse(c));
  }

  /**
   * Approve a contribution (System Admin only, verified in controller guard).
   * Creates System Library item and awards +1 Point to contributor.
   * Idempotent: repeated approvals do not create additional items or Points.
   * Uses atomic updateOne to prevent race conditions.
   */
  async approve(
    contributionId: string,
    systemAdminId: string,
  ): Promise<ContributionResponse> {
    const objectId = new Types.ObjectId(contributionId);
    const adminObjectId = new Types.ObjectId(systemAdminId);

    // Fetch contribution for validation and snapshot
    const contribution = await this.contributionModel.findById(objectId).exec();
    if (!contribution) {
      throw new NotFoundException('Contribution not found.');
    }

    // If already approved/rejected, reject the approval attempt
    if (contribution.status !== ContributionStatus.PENDING) {
      throw new ConflictException(
        `Cannot approve a ${contribution.status} contribution.`,
      );
    }

    // Get System Library for item creation
    const systemLibrary = await this.libraryModel
      .findOne({ scope: LibraryScope.SYSTEM })
      .exec();
    if (!systemLibrary) {
      throw new NotFoundException('System Library not found.');
    }

    // Create System Library item from snapshot
    const libraryItem = await this.itemModel.create({
      libraryId: (systemLibrary as any)._id,
      type:
        contribution.type === ContributionType.FEATURE
          ? LibraryItemType.FEATURE
          : LibraryItemType.FLOW,
      name: contribution.itemName,
      description: `Contributed by ${(await this.usersService.findById(contribution.contributorId.toString()))?.name}`,
      content: contribution.itemSnapshot.content,
      components: contribution.itemSnapshot.components,
      variables: contribution.itemSnapshot.variables,
      condition: contribution.itemSnapshot.condition,
      action: contribution.itemSnapshot.action,
      priority: contribution.itemSnapshot.priority,
      createdBy: adminObjectId,
      updatedBy: adminObjectId,
      status: 'published',
      version: 1,
    });

    // Atomically update contribution to APPROVED state
    // Only succeeds if status is still PENDING (prevents concurrent double approval via upsert:false)
    const updated = await this.contributionModel.findOneAndUpdate(
      { _id: objectId, status: ContributionStatus.PENDING },
      {
        $set: {
          status: ContributionStatus.APPROVED,
          reviewedBy: adminObjectId,
          reviewedAt: new Date(),
          systemLibraryItemId: libraryItem._id,
        },
      },
      { new: true },
    );

    if (!updated) {
      // Contribution was not PENDING when update ran (already approved/rejected or deleted)
      throw new ConflictException(
        'Contribution is no longer pending for approval.',
      );
    }

    // Award points only once via atomic update
    // Update only if pointsAwarded is false (prevents concurrent double award)
    const pointsUpdated = await this.contributionModel.findOneAndUpdate(
      { _id: objectId, pointsAwarded: false },
      {
        $set: { pointsAwarded: true },
      },
      { new: true },
    );

    if (pointsUpdated) {
      // Points flag was false - we set it to true, safe to award points
      await this.usersService.incrementPoints(
        updated.contributorId.toString(),
        1,
      );
    }
    // If pointsUpdated is null, points were already awarded by concurrent request

    return this.toResponse(updated);
  }

  /**
   * Reject a contribution (System Admin only).
   * Sets status to REJECTED. No System Library item or Points awarded.
   * Uses atomic update to prevent race conditions.
   */
  async reject(
    contributionId: string,
    systemAdminId: string,
  ): Promise<ContributionResponse> {
    const objectId = new Types.ObjectId(contributionId);
    const adminObjectId = new Types.ObjectId(systemAdminId);

    // Atomically update to REJECTED only if currently PENDING
    const updated = await this.contributionModel.findOneAndUpdate(
      { _id: objectId, status: ContributionStatus.PENDING },
      {
        $set: {
          status: ContributionStatus.REJECTED,
          reviewedBy: adminObjectId,
          reviewedAt: new Date(),
        },
      },
      { new: true },
    );

    if (!updated) {
      // Check if it's because contribution doesn't exist or is not PENDING
      const existing = await this.contributionModel.findById(objectId).exec();
      if (!existing) {
        throw new NotFoundException('Contribution not found.');
      }
      throw new ConflictException(
        `Cannot reject a ${existing.status} contribution.`,
      );
    }

    return this.toResponse(updated);
  }

  /**
   * Create immutable snapshot of the source item.
   * Captures all relevant fields at submission time.
   */
  private createSnapshot(item: any): Record<string, unknown> {
    return {
      itemId: item._id.toString(),
      type: item.type,
      name: item.name,
      description: item.description,
      content: item.content,
      components: item.components,
      variables: item.variables,
      condition: item.condition,
      action: item.action,
      priority: item.priority,
      status: item.status,
      version: item.version,
    };
  }

  private toResponse(contribution: ContributionDocument): ContributionResponse {
    return {
      id: contribution._id.toString(),
      contributorId: contribution.contributorId.toString(),
      sourceItemId: contribution.sourceItemId.toString(),
      sourceLibraryId: contribution.sourceLibraryId.toString(),
      type: contribution.type,
      itemName: contribution.itemName,
      itemSnapshot: contribution.itemSnapshot,
      status: contribution.status,
      reviewedBy: contribution.reviewedBy?.toString(),
      reviewedAt: contribution.reviewedAt,
      systemLibraryItemId: contribution.systemLibraryItemId?.toString(),
      pointsAwarded: contribution.pointsAwarded,
      createdAt: (contribution as any).createdAt,
      updatedAt: (contribution as any).updatedAt,
    };
  }
}
