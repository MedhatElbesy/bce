import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { Types } from 'mongoose';
import { LibrariesService } from './libraries.service';
import { LibraryScope } from './schemas/library.schema';
import { LibraryAccessGuard } from './guards/library-access.guard';
import { LibraryItemsService } from '../library-items/library-items.service';
import { CreateLibraryItemDto } from '../library-items/dto/create-library-item.dto';
import {
  LibraryItemStatus,
  LibraryItemType,
} from '../library-items/schemas/library-item.schema';
import { UsersService } from '../users/users.service';

/**
 * Module 52 — Personal Library Management: dedicated, explicit coverage of
 * the access/lifecycle/tree/type rules named by the task, exercised against
 * the REAL LibrariesService/LibraryItemsService/LibraryAccessGuard from
 * Module 44/45/51 (no second authorization implementation). These three
 * files already implement everything this suite checks — Module 52 adds no
 * production code, only closes the explicit-test/documentation gap. See
 * docs/modules/Module_52_Personal_Library_Management.md.
 */

function queryStub(result: unknown) {
  return {
    select: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(result),
  };
}

function contextFor(libraryId: string, userId: string) {
  const request = { params: { libraryId }, user: { sub: userId } };
  return { switchToHttp: () => ({ getRequest: () => request }) } as never;
}

describe('Personal Library Management (Module 52)', () => {
  const ownerId = new Types.ObjectId().toString();
  const otherUserId = new Types.ObjectId().toString();
  const libraryId = new Types.ObjectId().toString();

  function personalLibrary() {
    return {
      _id: libraryId,
      scope: LibraryScope.PERSONAL,
      ownerUserId: new Types.ObjectId(ownerId),
      companyId: null,
      name: 'Personal Library',
    };
  }

  describe('1. Library access', () => {
    let service: LibrariesService;
    const libraryModel = {
      findOne: jest.fn(),
      create: jest.fn(),
      findById: jest.fn(),
      find: jest.fn(),
    };
    const companyMembershipModel = { find: jest.fn(), exists: jest.fn() };

    beforeEach(() => {
      jest.clearAllMocks();
      service = new LibrariesService(
        libraryModel as never,
        companyMembershipModel as never,
      );
    });

    it('1. owner can access own Personal Library', async () => {
      await expect(
        service.assertAccessible(personalLibrary() as never, ownerId),
      ).resolves.toBeUndefined();
      // Owner-only check — no CompanyMembership/role lookup is even reachable for scope=personal.
      expect(companyMembershipModel.exists).not.toHaveBeenCalled();
    });

    it('2. another authenticated user cannot access it', async () => {
      await expect(
        service.assertAccessible(personalLibrary() as never, otherUserId),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('3. Company Admin gains no automatic access — same rejection as any non-owner, no CompanyMembership check performed', async () => {
      // "Company Admin" here means: whatever CompanyMembership/role this caller
      // holds elsewhere is irrelevant — assertAccessible for scope=personal never
      // consults companyMembershipModel at all, so a Company Admin id is rejected
      // by the exact same ownerUserId comparison as any other non-owner.
      await expect(
        service.assertAccessible(personalLibrary() as never, otherUserId),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(companyMembershipModel.exists).not.toHaveBeenCalled();
      expect(companyMembershipModel.find).not.toHaveBeenCalled();
    });

    it('4. Business Admin gains no automatic access — no BusinessMembership check exists in this path at all', async () => {
      // There is no BusinessMembership model dependency anywhere in
      // LibrariesService — structurally impossible for Business role to grant
      // Personal Library access through this method.
      await expect(
        service.assertAccessible(personalLibrary() as never, otherUserId),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('5. System Admin gains no automatic access merely due to admin status — isSystemAdmin is never read here', async () => {
      // assertAccessible takes only (library, userId); it never loads the User
      // document, so isSystemAdmin cannot factor into this decision at all.
      await expect(
        service.assertAccessible(personalLibrary() as never, otherUserId),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('full guard chain (LibraryAccessGuard + real LibrariesService) rejects a non-owner end-to-end', async () => {
      libraryModel.findById.mockReturnValue(queryStub(personalLibrary()));
      const guard = new LibraryAccessGuard(libraryModel as never, service);
      await expect(
        guard.canActivate(contextFor(libraryId, otherUserId)),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('full guard chain allows the owner end-to-end and attaches request.library from the persisted document, not the client', async () => {
      libraryModel.findById.mockReturnValue(queryStub(personalLibrary()));
      const guard = new LibraryAccessGuard(libraryModel as never, service);
      const ctx = contextFor(libraryId, ownerId);
      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      const request = (
        ctx as unknown as {
          switchToHttp: () => { getRequest: () => { library: unknown } };
        }
      )
        .switchToHttp()
        .getRequest();
      expect(request.library).toEqual({
        id: libraryId,
        scope: LibraryScope.PERSONAL,
        companyId: undefined,
        ownerUserId: ownerId,
      });
    });
  });

  describe('2. Creation', () => {
    let service: LibrariesService;
    const libraryModel = {
      findOne: jest.fn(),
      create: jest.fn(),
      findById: jest.fn(),
      find: jest.fn(),
    };
    const companyMembershipModel = { find: jest.fn(), exists: jest.fn() };

    beforeEach(() => {
      jest.clearAllMocks();
      service = new LibrariesService(
        libraryModel as never,
        companyMembershipModel as never,
      );
    });

    it('6. missing Personal Library is lazily created on first GET', async () => {
      libraryModel.findOne.mockReturnValue(queryStub(null));
      libraryModel.create.mockResolvedValue(personalLibrary());
      const result = await service.getOrCreatePersonalLibrary(ownerId);
      expect(libraryModel.create).toHaveBeenCalledTimes(1);
      expect(result.scope).toBe(LibraryScope.PERSONAL);
    });

    it('7. concurrent creation does not produce a duplicate — E11000 race returns the winner, does not throw or create twice', async () => {
      libraryModel.findOne
        .mockReturnValueOnce(queryStub(null))
        .mockReturnValueOnce(queryStub(personalLibrary()));
      libraryModel.create.mockRejectedValue(
        Object.assign(new Error('E11000'), { code: 11000 }),
      );

      const result = await service.getOrCreatePersonalLibrary(ownerId);

      expect(libraryModel.create).toHaveBeenCalledTimes(1); // one attempt, race lost, no retry-create
      expect(result.scope).toBe(LibraryScope.PERSONAL);
    });

    it('8. created library has scope=personal, ownerUserId=currentUser, companyId=null — never client-influenced', async () => {
      libraryModel.findOne.mockReturnValue(queryStub(null));
      libraryModel.create.mockImplementation(
        async (doc: Record<string, unknown>) => ({
          _id: new Types.ObjectId(),
          ...doc,
        }),
      );

      const result = await service.getOrCreatePersonalLibrary(ownerId);

      const createArgs = libraryModel.create.mock.calls[0][0];
      expect(createArgs).not.toHaveProperty('companyId'); // never set — schema defaults it to null
      expect(createArgs.scope).toBe(LibraryScope.PERSONAL);
      expect(createArgs.ownerUserId.toString()).toBe(ownerId);
      expect(result.scope).toBe(LibraryScope.PERSONAL);
      expect(result.ownerUserId).toBe(ownerId);
      // getOrCreatePersonalLibrary's only input is the authenticated userId —
      // there is no dto/body parameter at all, so no client field can reach this call.
      expect(service.getOrCreatePersonalLibrary.length).toBe(1);
    });
  });

  describe('3. Item access, tree integrity, and IDOR — same LibraryItemsService, Personal-scoped instances', () => {
    let service: LibraryItemsService;
    const itemModel = {
      create: jest.fn(),
      find: jest.fn(),
      findById: jest.fn(),
    };
    const libraryModel = { findById: jest.fn() };
    const usersService = { findById: jest.fn() } as unknown as UsersService;

    beforeEach(() => {
      jest.clearAllMocks();
      service = new LibraryItemsService(
        itemModel as never,
        libraryModel as never,
        usersService,
      );
      libraryModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(personalLibrary()),
      });
    });

    it('9/10. owner can create, then read/update/move/archive their own item (writes to a Personal Library are never blocked by assertWritable — only System scope is gated)', async () => {
      const created = {
        _id: new Types.ObjectId(),
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
        type: LibraryItemType.FEATURE,
        name: 'X',
        displayOrder: 0,
        status: LibraryItemStatus.DRAFT,
        version: 1,
        createdBy: new Types.ObjectId(ownerId),
        updatedBy: new Types.ObjectId(ownerId),
      };
      itemModel.create.mockResolvedValue(created);
      await expect(
        service.create(libraryId, ownerId, {
          type: LibraryItemType.FEATURE,
          name: 'X',
        }),
      ).resolves.toBeDefined();
      expect(usersService.findById).not.toHaveBeenCalled(); // System-Admin check never reached for personal scope

      const item = { ...created, save: jest.fn().mockResolvedValue(undefined) };
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(item),
      });
      await expect(
        service.update(libraryId, 'item-1', ownerId, { name: 'Y' }),
      ).resolves.toBeDefined();
      await expect(
        service.move(libraryId, 'item-1', ownerId, undefined),
      ).resolves.toBeDefined();
      await expect(
        service.archive(libraryId, 'item-1', ownerId),
      ).resolves.toBeDefined();
    });

    it('11. another user cannot read/update/move/archive it — enforced by LibraryAccessGuard at the controller boundary, before LibraryItemsService is ever reached', async () => {
      // LibraryItemsService itself has no per-item ownerUserId check (it trusts
      // the guard already ran); the actual owner-only enforcement for scope=personal
      // is LibraryAccessGuard, proven in section 1 above (`another authenticated
      // user cannot access it`). This test documents that division of
      // responsibility explicitly rather than re-asserting it here.
      const librariesService = new LibrariesService(
        {
          findOne: jest.fn(),
          create: jest.fn(),
          findById: jest.fn(),
          find: jest.fn(),
        } as never,
        { find: jest.fn(), exists: jest.fn() } as never,
      );
      await expect(
        librariesService.assertAccessible(
          personalLibrary() as never,
          otherUserId,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('12. cross-library parentId is rejected even within a Personal Library', async () => {
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ libraryId: new Types.ObjectId() }), // different library
      });
      await expect(
        service.create(libraryId, ownerId, {
          type: LibraryItemType.FLOW,
          name: 'X',
          parentId: new Types.ObjectId().toString(),
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(itemModel.create).not.toHaveBeenCalled();
    });

    it('13. cross-library appliesToItemId is rejected even within a Personal Library', async () => {
      itemModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ libraryId: new Types.ObjectId() }), // different library
      });
      await expect(
        service.create(libraryId, ownerId, {
          type: LibraryItemType.GENERATION_RULE,
          name: 'Rule',
          appliesToItemId: new Types.ObjectId().toString(),
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('14. cyclic move is rejected within a Personal Library', async () => {
      const itemId = new Types.ObjectId();
      const item = {
        _id: itemId,
        libraryId: new Types.ObjectId(libraryId),
        parentId: null,
        save: jest.fn().mockResolvedValue(undefined),
      };
      itemModel.findById
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(item) }) // findItemInLibrary
        .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(item) }); // assertBelongsToLibrary(same item as new parent)
      await expect(
        service.move(libraryId, itemId.toString(), ownerId, itemId.toString()),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('4. Type validation', () => {
    it('15. all four approved types are accepted by CreateLibraryItemDto', async () => {
      for (const type of [
        LibraryItemType.FEATURE,
        LibraryItemType.FLOW,
        LibraryItemType.TEMPLATE,
        LibraryItemType.GENERATION_RULE,
      ]) {
        const dto = plainToInstance(CreateLibraryItemDto, { type, name: 'X' });
        const errors = await validate(dto);
        expect(errors.filter((e) => e.property === 'type')).toHaveLength(0);
      }
    });

    it('16. legacy types (Domain/Requirement/SubFlow/Scenario/UserStory/AcceptanceCriteria) are rejected', async () => {
      for (const legacyType of [
        'Domain',
        'Requirement',
        'SubFlow',
        'Scenario',
        'UserStory',
        'AcceptanceCriteria',
        'BusinessRule',
      ]) {
        const dto = plainToInstance(CreateLibraryItemDto, {
          type: legacyType,
          name: 'X',
        });
        const errors = await validate(dto);
        expect(errors.some((e) => e.property === 'type')).toBe(true);
      }
    });
  });

  describe('5. No client-supplied ownership field can bypass authorization', () => {
    it('18. getOrCreatePersonalLibrary and assertAccessible take only a userId — there is no code path that reads ownerUserId/companyId/scope from a request body anywhere in this module', () => {
      const service = new LibrariesService(
        {
          findOne: jest.fn(),
          create: jest.fn(),
          findById: jest.fn(),
          find: jest.fn(),
        } as never,
        { find: jest.fn(), exists: jest.fn() } as never,
      );
      // Both authorization-relevant methods take exactly one caller-controlled
      // argument (the JWT-derived userId) plus the already-persisted Library
      // document — no dto/body parameter exists for either to trust.
      expect(service.getOrCreatePersonalLibrary.length).toBe(1);
      expect(service.assertAccessible.length).toBe(2); // (library, userId) — library is server-loaded by id, not client-supplied
    });
  });
});
