import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  LibraryItem,
  LibraryItemDocument,
  LibraryItemStatus,
} from './schemas/library-item.schema';
import {
  Library,
  LibraryDocument,
  LibraryScope,
} from '../libraries/schemas/library.schema';
import { UsersService } from '../users/users.service';
import { CreateLibraryItemDto } from './dto/create-library-item.dto';
import { UpdateLibraryItemDto } from './dto/update-library-item.dto';
import { LibraryItemResponse } from './interfaces/library-item-response.interface';

const MAX_CYCLE_CHECK_DEPTH = 100;

/**
 * Owns the LibraryItem lifecycle (Module 38 §libraryitems, V4 ADR-011/
 * ADR-013/ADR-014). `LibraryAccessGuard` already established the caller
 * may READ the `:libraryId` in the route; this service is where every
 * parent/library relationship invariant this task named actually lives —
 * "the database schema cannot enforce these relationships, so enforce
 * them at the service layer" (per the task's own instruction).
 *
 * System Library write authority (Module 51): `assertWritable` requires
 * `User.isSystemAdmin === true` (Module 49) for `scope === system` — never
 * inferred from `CompanyMembership`/`BusinessMembership`/JWT, only a fresh
 * `UsersService.findById()` lookup, the exact same authority source
 * `SystemAdminGuard` itself uses. Company/Personal Library writes are
 * completely unaffected — this only changes what used to be an
 * unconditional rejection for System scope.
 *
 * No delete method exists anywhere in this service — nothing in the
 * corpus or V4 establishes hard-delete semantics for LibraryItem, only
 * archive (matches the schema's own `status` enum, which has no deleted
 * state).
 */
@Injectable()
export class LibraryItemsService {
  constructor(
    @InjectModel(LibraryItem.name)
    private readonly itemModel: Model<LibraryItemDocument>,
    @InjectModel(Library.name)
    private readonly libraryModel: Model<LibraryDocument>,
    private readonly usersService: UsersService,
  ) {}

  async create(
    libraryId: string,
    userId: string,
    dto: CreateLibraryItemDto,
  ): Promise<LibraryItemResponse> {
    await this.assertWritable(libraryId, userId);
    const libraryObjectId = new Types.ObjectId(libraryId);

    if (dto.parentId) {
      await this.assertBelongsToLibrary(dto.parentId, libraryId, 'Parent item');
    }
    if (dto.appliesToItemId) {
      await this.assertBelongsToLibrary(
        dto.appliesToItemId,
        libraryId,
        'appliesToItemId item',
      );
    }

    const userObjectId = new Types.ObjectId(userId);
    const item = await this.itemModel.create({
      libraryId: libraryObjectId,
      parentId: dto.parentId ? new Types.ObjectId(dto.parentId) : null,
      type: dto.type,
      appliesToItemId: dto.appliesToItemId
        ? new Types.ObjectId(dto.appliesToItemId)
        : undefined,
      name: dto.name,
      description: dto.description,
      displayOrder: dto.displayOrder ?? 0,
      content: dto.content,
      components: dto.components,
      variables: dto.variables,
      condition: dto.condition,
      action: dto.action,
      priority: dto.priority,
      createdBy: userObjectId,
      updatedBy: userObjectId,
    });
    return this.toResponse(item);
  }

  async listRoots(libraryId: string): Promise<LibraryItemResponse[]> {
    const items = await this.itemModel
      .find({ libraryId: new Types.ObjectId(libraryId), parentId: null })
      .sort({ displayOrder: 1 })
      .exec();
    return items.map((item) => this.toResponse(item));
  }

  async listChildren(
    libraryId: string,
    itemId: string,
  ): Promise<LibraryItemResponse[]> {
    await this.findItemInLibrary(libraryId, itemId);
    const items = await this.itemModel
      .find({
        libraryId: new Types.ObjectId(libraryId),
        parentId: new Types.ObjectId(itemId),
      })
      .sort({ displayOrder: 1 })
      .exec();
    return items.map((item) => this.toResponse(item));
  }

  async findOne(
    libraryId: string,
    itemId: string,
  ): Promise<LibraryItemResponse> {
    const item = await this.findItemInLibrary(libraryId, itemId);
    return this.toResponse(item);
  }

  async update(
    libraryId: string,
    itemId: string,
    userId: string,
    dto: UpdateLibraryItemDto,
  ): Promise<LibraryItemResponse> {
    await this.assertWritable(libraryId, userId);
    const item = await this.findItemInLibrary(libraryId, itemId);

    if (dto.name !== undefined) item.name = dto.name;
    if (dto.description !== undefined) item.description = dto.description;
    if (dto.displayOrder !== undefined) item.displayOrder = dto.displayOrder;
    if (dto.content !== undefined) item.content = dto.content;
    if (dto.components !== undefined) item.components = dto.components;
    if (dto.variables !== undefined) item.variables = dto.variables;
    if (dto.condition !== undefined) item.condition = dto.condition;
    if (dto.action !== undefined) item.action = dto.action;
    if (dto.priority !== undefined) item.priority = dto.priority;
    item.updatedBy = new Types.ObjectId(userId);

    await item.save();
    return this.toResponse(item);
  }

  async move(
    libraryId: string,
    itemId: string,
    userId: string,
    newParentId: string | null | undefined,
  ): Promise<LibraryItemResponse> {
    await this.assertWritable(libraryId, userId);
    const item = await this.findItemInLibrary(libraryId, itemId);

    if (newParentId) {
      await this.assertBelongsToLibrary(newParentId, libraryId, 'Parent item');
      await this.assertNotCyclic(itemId, newParentId, libraryId);
      item.parentId = new Types.ObjectId(newParentId);
    } else {
      item.parentId = null;
    }
    item.updatedBy = new Types.ObjectId(userId);

    await item.save();
    return this.toResponse(item);
  }

  async archive(
    libraryId: string,
    itemId: string,
    userId: string,
  ): Promise<LibraryItemResponse> {
    await this.assertWritable(libraryId, userId);
    const item = await this.findItemInLibrary(libraryId, itemId);
    item.status = LibraryItemStatus.ARCHIVED;
    item.updatedBy = new Types.ObjectId(userId);
    await item.save();
    return this.toResponse(item);
  }

  async publish(
    libraryId: string,
    itemId: string,
    userId: string,
  ): Promise<LibraryItemResponse> {
    await this.assertWritable(libraryId, userId);
    const item = await this.findItemInLibrary(libraryId, itemId);
    if (item.status === LibraryItemStatus.ARCHIVED) {
      throw new ConflictException('Cannot publish an archived item.');
    }
    item.status = LibraryItemStatus.PUBLISHED;
    item.updatedBy = new Types.ObjectId(userId);
    await item.save();
    return this.toResponse(item);
  }

  /**
   * System Library mutation requires `User.isSystemAdmin === true` (Module
   * 49/51) — checked fresh from the database via `UsersService`, never
   * inferred from `CompanyMembership`/`BusinessMembership`/JWT. Company
   * and Personal Library writes are unconditionally allowed here, exactly
   * as before this module — this method only ever gates System scope.
   * Every mutation method calls this first.
   */
  private async assertWritable(
    libraryId: string,
    userId: string,
  ): Promise<void> {
    const library = await this.libraryModel.findById(libraryId).exec();
    if (!library) {
      throw new NotFoundException('Library not found.');
    }
    if (library.scope !== LibraryScope.SYSTEM) {
      return;
    }

    const user = await this.usersService.findById(userId);
    if (!user || !user.isSystemAdmin) {
      throw new ForbiddenException(
        'System Library mutation requires System Administrator authority.',
      );
    }
  }

  /**
   * The IDOR boundary for items: same pattern as Requirement→Project
   * (Module 43) — a genuinely-existing item under a different Library is
   * treated identically to a non-existent one.
   */
  private async findItemInLibrary(
    libraryId: string,
    itemId: string,
  ): Promise<LibraryItemDocument> {
    const item = await this.itemModel.findById(itemId).exec();
    if (!item || item.libraryId.toString() !== libraryId) {
      throw new NotFoundException('Library item not found.');
    }
    return item;
  }

  /**
   * Closes every cross-library/cross-company/cross-personal/cross-scope
   * parent variant this task named — they are all instances of one rule:
   * a referenced item (parent or appliesToItemId) must belong to the SAME
   * Library as the item being created/moved. The Library is the
   * authoritative scope boundary, so this one check is sufficient.
   */
  private async assertBelongsToLibrary(
    itemId: string,
    libraryId: string,
    label: string,
  ): Promise<void> {
    const referenced = await this.itemModel.findById(itemId).exec();
    if (!referenced || referenced.libraryId.toString() !== libraryId) {
      throw new NotFoundException(`${label} not found in this Library.`);
    }
  }

  /** Walks up from `newParentId` toward the root; rejects if it ever reaches `itemId` (would create a cycle). */
  private async assertNotCyclic(
    itemId: string,
    newParentId: string,
    libraryId: string,
  ): Promise<void> {
    let currentId: string | null = newParentId;
    for (let depth = 0; depth < MAX_CYCLE_CHECK_DEPTH && currentId; depth++) {
      if (currentId === itemId) {
        throw new ConflictException(
          'Cannot move an item under itself or one of its own descendants.',
        );
      }
      const current: LibraryItemDocument | null = await this.itemModel
        .findById(currentId)
        .exec();
      if (!current || current.libraryId.toString() !== libraryId) {
        break;
      }
      currentId = current.parentId ? current.parentId.toString() : null;
    }
  }

  private toResponse(item: LibraryItemDocument): LibraryItemResponse {
    return {
      id: item._id.toString(),
      libraryId: item.libraryId.toString(),
      parentId: item.parentId?.toString(),
      type: item.type,
      appliesToItemId: item.appliesToItemId?.toString(),
      name: item.name,
      description: item.description,
      displayOrder: item.displayOrder,
      status: item.status,
      version: item.version,
      content: item.content,
      components: item.components,
      variables: item.variables,
      condition: item.condition,
      action: item.action,
      priority: item.priority,
      createdBy: item.createdBy.toString(),
      updatedBy: item.updatedBy.toString(),
    };
  }
}
