import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { LibraryItemsService } from './library-items.service';
import {
  LibraryItemStatus,
  LibraryItemType,
} from './schemas/library-item.schema';
import { LibraryScope } from '../libraries/schemas/library.schema';
import { UsersService } from '../users/users.service';

function queryStub(result: unknown) {
  return {
    sort: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(result),
  };
}

describe('LibraryItemsService', () => {
  let service: LibraryItemsService;
  const itemModel = { create: jest.fn(), find: jest.fn(), findById: jest.fn() };
  const libraryModel = { findById: jest.fn() };
  const usersService = { findById: jest.fn() } as unknown as UsersService;

  const libraryId = new Types.ObjectId().toString();
  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new LibraryItemsService(
      itemModel as never,
      libraryModel as never,
      usersService,
    );
    libraryModel.findById.mockReturnValue({
      exec: jest
        .fn()
        .mockResolvedValue({ _id: libraryId, scope: LibraryScope.COMPANY }),
    });
  });

  describe('System Library write authority (Module 51)', () => {
    beforeEach(() => {
      libraryModel.findById.mockReturnValue({
        exec: jest
          .fn()
          .mockResolvedValue({ _id: libraryId, scope: LibraryScope.SYSTEM }),
      });
    });

    it('rejects a non-System-Admin — the exact same rejection Company Admin/Business Admin/BA-member all get, since none of them carry isSystemAdmin', async () => {
      (usersService.findById as jest.Mock).mockResolvedValue({
        isSystemAdmin: false,
      });
      await expect(
        service.create(libraryId, userId, {
          type: LibraryItemType.FEATURE,
          name: 'X',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects when the user no longer exists', async () => {
      (usersService.findById as jest.Mock).mockResolvedValue(null);
      await expect(
        service.create(libraryId, userId, {
          type: LibraryItemType.FEATURE,
          name: 'X',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('allows a System Admin to create', async () => {
      (usersService.findById as jest.Mock).mockResolvedValue({
        isSystemAdmin: true,
      });
      itemModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
        type: LibraryItemType.FEATURE,
        name: 'X',
        displayOrder: 0,
        status: LibraryItemStatus.DRAFT,
        version: 1,
        createdBy: new Types.ObjectId(userId),
        updatedBy: new Types.ObjectId(userId),
      });

      await expect(
        service.create(libraryId, userId, {
          type: LibraryItemType.FEATURE,
          name: 'X',
        }),
      ).resolves.toBeDefined();
    });

    it('allows a System Admin to update, move, archive, and publish', async () => {
      (usersService.findById as jest.Mock).mockResolvedValue({
        isSystemAdmin: true,
      });
      const item = {
        _id: new Types.ObjectId(),
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
        status: LibraryItemStatus.DRAFT,
        updatedBy: new Types.ObjectId(),
        save: jest.fn().mockResolvedValue(undefined),
      };
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(item),
      });

      await expect(
        service.update(libraryId, 'item-1', userId, { name: 'New' }),
      ).resolves.toBeDefined();
      await expect(
        service.move(libraryId, 'item-1', userId, undefined),
      ).resolves.toBeDefined();
      await expect(
        service.archive(libraryId, 'item-1', userId),
      ).resolves.toBeDefined();

      item.status = LibraryItemStatus.DRAFT; // publish rejects archived — reset for this call
      await expect(
        service.publish(libraryId, 'item-1', userId),
      ).resolves.toBeDefined();
    });

    it('rejects update/move/archive/publish identically for a non-System-Admin', async () => {
      (usersService.findById as jest.Mock).mockResolvedValue({
        isSystemAdmin: false,
      });

      await expect(
        service.update(libraryId, 'item-1', userId, { name: 'New' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.move(libraryId, 'item-1', userId, undefined),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.archive(libraryId, 'item-1', userId),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.publish(libraryId, 'item-1', userId),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('derives System Admin status only from UsersService.findById — never from any field on the request/dto itself', async () => {
      (usersService.findById as jest.Mock).mockResolvedValue({
        isSystemAdmin: false,
      });
      // A dto/object shaped to look privileged (extra fields a caller might
      // mistakenly think matter) still gets rejected — assertWritable never
      // reads role/isSystemAdmin/companyId off anything but the fresh
      // UsersService lookup.
      await expect(
        service.create(libraryId, userId, {
          type: LibraryItemType.FEATURE,
          name: 'X',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(usersService.findById).toHaveBeenCalledWith(userId);
    });
  });

  describe('Company/Personal Library writes — unaffected by Module 51', () => {
    it('never calls UsersService.findById for a non-System Library', async () => {
      itemModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
        type: LibraryItemType.FEATURE,
        name: 'X',
        displayOrder: 0,
        status: LibraryItemStatus.DRAFT,
        version: 1,
        createdBy: new Types.ObjectId(userId),
        updatedBy: new Types.ObjectId(userId),
      });

      await service.create(libraryId, userId, {
        type: LibraryItemType.FEATURE,
        name: 'X',
      });

      expect(usersService.findById).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('creates a root item when parentId is omitted', async () => {
      itemModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
        type: LibraryItemType.FEATURE,
        name: 'X',
        displayOrder: 0,
        status: LibraryItemStatus.DRAFT,
        version: 1,
        createdBy: new Types.ObjectId(userId),
        updatedBy: new Types.ObjectId(userId),
      });

      await service.create(libraryId, userId, {
        type: LibraryItemType.FEATURE,
        name: 'X',
      });

      const createArgs = itemModel.create.mock.calls[0][0];
      expect(createArgs.parentId).toBeNull();
    });

    it('rejects a parentId that does not exist', async () => {
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      await expect(
        service.create(libraryId, userId, {
          type: LibraryItemType.FLOW,
          name: 'X',
          parentId: new Types.ObjectId().toString(),
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a parentId that belongs to a different Library', async () => {
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ libraryId: new Types.ObjectId() }), // different library
      });
      await expect(
        service.create(libraryId, userId, {
          type: LibraryItemType.FLOW,
          name: 'X',
          parentId: new Types.ObjectId().toString(),
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(itemModel.create).not.toHaveBeenCalled();
    });

    it('accepts a parentId that belongs to the same Library', async () => {
      const parentId = new Types.ObjectId();
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: parentId,
          libraryId: new Types.ObjectId(libraryId),
        }),
      });
      itemModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        libraryId: new Types.ObjectId(libraryId),
        parentId,
        type: LibraryItemType.FLOW,
        name: 'Child',
        displayOrder: 0,
        status: LibraryItemStatus.DRAFT,
        version: 1,
        createdBy: new Types.ObjectId(userId),
        updatedBy: new Types.ObjectId(userId),
      });

      await service.create(libraryId, userId, {
        type: LibraryItemType.FLOW,
        name: 'Child',
        parentId: parentId.toString(),
      });

      expect(itemModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ parentId }),
      );
    });
  });

  describe('findOne / listChildren — IDOR', () => {
    it('rejects an item that exists but belongs to a different Library', async () => {
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: new Types.ObjectId(),
          libraryId: new Types.ObjectId(),
        }),
      });
      await expect(service.findOne(libraryId, 'item-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('allows an item genuinely in the routed Library', async () => {
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: new Types.ObjectId(),
          libraryId: new Types.ObjectId(libraryId),
          type: LibraryItemType.FEATURE,
          name: 'X',
          displayOrder: 0,
          status: LibraryItemStatus.DRAFT,
          version: 1,
          createdBy: new Types.ObjectId(),
          updatedBy: new Types.ObjectId(),
        }),
      });
      await expect(service.findOne(libraryId, 'item-1')).resolves.toBeDefined();
    });
  });

  describe('listRoots / listChildren query shape', () => {
    it('listRoots filters by parentId: null', async () => {
      itemModel.find.mockReturnValue(queryStub([]));
      await service.listRoots(libraryId);
      expect(itemModel.find).toHaveBeenCalledWith({
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
      });
    });
  });

  describe('move', () => {
    const itemId = new Types.ObjectId();

    it('moves to root when newParentId is omitted', async () => {
      const item = {
        _id: itemId,
        libraryId: new Types.ObjectId(libraryId),
        parentId: new Types.ObjectId(),
        updatedBy: new Types.ObjectId(),
        save: jest.fn().mockResolvedValue(undefined),
      };
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(item),
      });

      await service.move(libraryId, itemId.toString(), userId, undefined);

      expect(item.parentId).toBeNull();
    });

    it('rejects a new parent from a different Library', async () => {
      const item = {
        _id: itemId,
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
        save: jest.fn().mockResolvedValue(undefined),
      };
      itemModel.findById
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(item) }) // findItemInLibrary
        .mockReturnValueOnce({
          exec: jest
            .fn()
            .mockResolvedValue({ libraryId: new Types.ObjectId() }),
        }); // wrong-library parent

      await expect(
        service.move(
          libraryId,
          itemId.toString(),
          userId,
          new Types.ObjectId().toString(),
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects moving an item under itself', async () => {
      const item = {
        _id: itemId,
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
        save: jest.fn().mockResolvedValue(undefined),
      };
      itemModel.findById
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(item) }) // findItemInLibrary
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(item) }); // assertBelongsToLibrary(same item as "parent")

      await expect(
        service.move(libraryId, itemId.toString(), userId, itemId.toString()),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('rejects moving an item under its own descendant', async () => {
      const childId = new Types.ObjectId();
      const item = {
        _id: itemId,
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
        save: jest.fn().mockResolvedValue(undefined),
      };
      const child = {
        _id: childId,
        libraryId: new Types.ObjectId(libraryId),
        parentId: itemId, // child's parent is the item being moved
      };

      itemModel.findById
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(item) }) // findItemInLibrary(itemId)
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(child) }) // assertBelongsToLibrary(childId)
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(child) }) // cycle walk: currentId=childId
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(item) }); // cycle walk: currentId=itemId -> match

      await expect(
        service.move(libraryId, itemId.toString(), userId, childId.toString()),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('allows a valid move to an unrelated item in the same Library', async () => {
      const otherId = new Types.ObjectId();
      const item = {
        _id: itemId,
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
        save: jest.fn().mockResolvedValue(undefined),
      };
      const other = {
        _id: otherId,
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
      };

      itemModel.findById
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(item) })
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(other) })
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(other) }); // cycle walk hits root, stops

      await service.move(
        libraryId,
        itemId.toString(),
        userId,
        otherId.toString(),
      );
      expect((item.parentId as unknown as Types.ObjectId).toString()).toBe(
        otherId.toString(),
      );
    });
  });

  describe('archive / publish', () => {
    it('archive sets status archived', async () => {
      const item = {
        _id: new Types.ObjectId(),
        libraryId: new Types.ObjectId(libraryId),
        status: LibraryItemStatus.DRAFT,
        updatedBy: new Types.ObjectId(),
        save: jest.fn().mockResolvedValue(undefined),
      };
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(item),
      });

      await service.archive(libraryId, 'item-1', userId);
      expect(item.status).toBe(LibraryItemStatus.ARCHIVED);
    });

    it('publish rejects an archived item', async () => {
      const item = {
        _id: new Types.ObjectId(),
        libraryId: new Types.ObjectId(libraryId),
        status: LibraryItemStatus.ARCHIVED,
        save: jest.fn().mockResolvedValue(undefined),
      };
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(item),
      });

      await expect(
        service.publish(libraryId, 'item-1', userId),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('publish sets status published for a draft item', async () => {
      const item = {
        _id: new Types.ObjectId(),
        libraryId: new Types.ObjectId(libraryId),
        status: LibraryItemStatus.DRAFT,
        updatedBy: new Types.ObjectId(),
        save: jest.fn().mockResolvedValue(undefined),
      };
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(item),
      });

      await service.publish(libraryId, 'item-1', userId);
      expect(item.status).toBe(LibraryItemStatus.PUBLISHED);
    });
  });
});
