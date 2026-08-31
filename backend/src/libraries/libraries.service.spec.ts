import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { LibrariesService } from './libraries.service';
import { LibraryScope } from './schemas/library.schema';
import { CompanyMembershipStatus } from '../company-memberships/schemas/company-membership.schema';

function queryStub(result: unknown) {
  return {
    select: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(result),
  };
}

describe('LibrariesService', () => {
  let service: LibrariesService;
  const libraryModel = {
    findOne: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
    find: jest.fn(),
  };
  const companyMembershipModel = { find: jest.fn(), exists: jest.fn() };

  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new LibrariesService(
      libraryModel as never,
      companyMembershipModel as never,
    );
  });

  describe('getSystemLibrary', () => {
    it('throws NotFoundException when unseeded — never lazily creates one', async () => {
      libraryModel.findOne.mockReturnValue(queryStub(null));
      await expect(service.getSystemLibrary()).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(libraryModel.create).not.toHaveBeenCalled();
    });

    it('returns the existing System Library', async () => {
      libraryModel.findOne.mockReturnValue(
        queryStub({
          _id: new Types.ObjectId(),
          scope: LibraryScope.SYSTEM,
          name: 'System',
        }),
      );
      await expect(service.getSystemLibrary()).resolves.toMatchObject({
        scope: LibraryScope.SYSTEM,
      });
    });
  });

  describe('getOrCreatePersonalLibrary', () => {
    it('creates one when none exists', async () => {
      libraryModel.findOne.mockReturnValue(queryStub(null));
      libraryModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        scope: LibraryScope.PERSONAL,
        ownerUserId: new Types.ObjectId(userId),
        name: 'Personal Library',
      });

      await service.getOrCreatePersonalLibrary(userId);

      expect(libraryModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: LibraryScope.PERSONAL,
          name: 'Personal Library',
        }),
      );
    });

    it('returns the existing one without creating a duplicate', async () => {
      const existing = {
        _id: new Types.ObjectId(),
        scope: LibraryScope.PERSONAL,
        name: 'Personal Library',
      };
      libraryModel.findOne.mockReturnValue(queryStub(existing));

      await service.getOrCreatePersonalLibrary(userId);

      expect(libraryModel.create).not.toHaveBeenCalled();
    });

    it('on a create race (duplicate key), returns the winner instead of throwing', async () => {
      libraryModel.findOne
        .mockReturnValueOnce(queryStub(null))
        .mockReturnValueOnce(
          queryStub({
            _id: new Types.ObjectId(),
            scope: LibraryScope.PERSONAL,
            name: 'Personal Library',
          }),
        );
      const duplicateKeyError = Object.assign(new Error('E11000'), {
        code: 11000,
      });
      libraryModel.create.mockRejectedValue(duplicateKeyError);

      const result = await service.getOrCreatePersonalLibrary(userId);
      expect(result.scope).toBe(LibraryScope.PERSONAL);
    });
  });

  describe('getOrCreateCompanyLibrary', () => {
    it('creates one when none exists for the company', async () => {
      const companyId = new Types.ObjectId().toString();
      libraryModel.findOne.mockReturnValue(queryStub(null));
      libraryModel.create.mockResolvedValue({
        _id: new Types.ObjectId(),
        scope: LibraryScope.COMPANY,
        companyId: new Types.ObjectId(companyId),
        name: 'Company Library',
      });

      await service.getOrCreateCompanyLibrary(companyId);

      expect(libraryModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: LibraryScope.COMPANY,
          name: 'Company Library',
        }),
      );
    });
  });

  describe('listAccessible', () => {
    it('scopes to System + own Personal + active-membership Companies', async () => {
      companyMembershipModel.find.mockReturnValue(queryStub([]));
      libraryModel.find.mockReturnValue(queryStub([]));

      await service.listAccessible(userId);

      const filter = libraryModel.find.mock.calls[0][0];
      expect(filter.$or).toHaveLength(3);
      expect(filter.$or[0]).toEqual({ scope: LibraryScope.SYSTEM });
    });
  });

  describe('assertAccessible', () => {
    it('passes System Library for any user with no CompanyMembership lookup', async () => {
      await expect(
        service.assertAccessible(
          { scope: LibraryScope.SYSTEM } as never,
          userId,
        ),
      ).resolves.toBeUndefined();
      expect(companyMembershipModel.exists).not.toHaveBeenCalled();
    });

    it('rejects a Company Library for a non-member', async () => {
      const companyId = new Types.ObjectId();
      companyMembershipModel.exists.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      await expect(
        service.assertAccessible(
          { scope: LibraryScope.COMPANY, companyId } as never,
          userId,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('allows a Company Library for an active member, checked by companyId + active status', async () => {
      const companyId = new Types.ObjectId();
      companyMembershipModel.exists.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ _id: new Types.ObjectId() }),
      });

      await service.assertAccessible(
        { scope: LibraryScope.COMPANY, companyId } as never,
        userId,
      );

      expect(companyMembershipModel.exists).toHaveBeenCalledWith(
        expect.objectContaining({
          companyId,
          status: CompanyMembershipStatus.ACTIVE,
        }),
      );
    });

    it('rejects a Personal Library for a non-owner', async () => {
      await expect(
        service.assertAccessible(
          {
            scope: LibraryScope.PERSONAL,
            ownerUserId: new Types.ObjectId(),
          } as never,
          userId,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('allows a Personal Library for its owner', async () => {
      await expect(
        service.assertAccessible(
          {
            scope: LibraryScope.PERSONAL,
            ownerUserId: new Types.ObjectId(userId),
          } as never,
          userId,
        ),
      ).resolves.toBeUndefined();
    });
  });
});
