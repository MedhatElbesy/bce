import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { LibraryAccessGuard } from './library-access.guard';
import { LibraryScope } from '../schemas/library.schema';
import { LibrariesService } from '../libraries.service';

function queryStub(result: unknown) {
  return { exec: jest.fn().mockResolvedValue(result) };
}

function contextFor(libraryId: string, userId: string) {
  const request = { params: { libraryId }, user: { sub: userId } };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('LibraryAccessGuard', () => {
  const libraryModel = { findById: jest.fn() };
  const librariesService = {
    assertAccessible: jest.fn(),
  } as unknown as LibrariesService;
  let guard: LibraryAccessGuard;

  const libraryId = new Types.ObjectId().toString();
  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new LibraryAccessGuard(libraryModel as never, librariesService);
  });

  it('rejects a malformed library id', async () => {
    await expect(
      guard.canActivate(contextFor('bad-id', userId)),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown library', async () => {
    libraryModel.findById.mockReturnValue(queryStub(null));
    await expect(
      guard.canActivate(contextFor(libraryId, userId)),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('delegates the actual scope check to LibrariesService.assertAccessible and propagates its rejection', async () => {
    const library = {
      _id: libraryId,
      scope: LibraryScope.COMPANY,
      companyId: new Types.ObjectId(),
    };
    libraryModel.findById.mockReturnValue(queryStub(library));
    (librariesService.assertAccessible as jest.Mock).mockRejectedValue(
      new ForbiddenException('nope'),
    );

    await expect(
      guard.canActivate(contextFor(libraryId, userId)),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(librariesService.assertAccessible).toHaveBeenCalledWith(
      library,
      userId,
    );
  });

  it('attaches request.library from the resolved document when assertAccessible passes', async () => {
    const companyId = new Types.ObjectId();
    const library = { _id: libraryId, scope: LibraryScope.COMPANY, companyId };
    libraryModel.findById.mockReturnValue(queryStub(library));
    (librariesService.assertAccessible as jest.Mock).mockResolvedValue(
      undefined,
    );

    const context = contextFor(libraryId, userId);
    await expect(guard.canActivate(context)).resolves.toBe(true);

    const request = context.switchToHttp().getRequest<{ library: unknown }>();
    expect(request.library).toEqual({
      id: libraryId,
      scope: LibraryScope.COMPANY,
      companyId: companyId.toString(),
      ownerUserId: undefined,
    });
  });
});
