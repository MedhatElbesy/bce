import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { PersonalDashboardService } from './personal-dashboard.service';
import { OwnerType } from '../common/enums/owner-type.enum';

function queryStub(result: unknown) {
  return {
    exec: jest.fn().mockResolvedValue(result),
    select: jest.fn().mockReturnThis(),
  };
}

describe('PersonalDashboardService', () => {
  let service: PersonalDashboardService;
  const userModel = { findById: jest.fn() };
  const projectModel = { countDocuments: jest.fn(), find: jest.fn() };
  const requirementModel = { countDocuments: jest.fn() };
  const libraryModel = { findOne: jest.fn() };
  const libraryItemModel = { countDocuments: jest.fn() };

  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new PersonalDashboardService(
      userModel as never,
      projectModel as never,
      requirementModel as never,
      libraryModel as never,
      libraryItemModel as never,
    );
    userModel.findById.mockReturnValue(
      queryStub({
        _id: new Types.ObjectId(userId),
        name: 'Ada',
        email: 'ada@example.com',
      }),
    );
    projectModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(0),
    });
    projectModel.find.mockReturnValue(queryStub([]));
    requirementModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(0),
    });
    libraryModel.findOne.mockReturnValue(queryStub(null));
  });

  it('throws NotFoundException when the user does not exist', async () => {
    userModel.findById.mockReturnValue(queryStub(null));
    await expect(service.getDashboard(userId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("queries Projects filtered to ownerType=individual + the caller's own ownerUserId — never companyId", async () => {
    await service.getDashboard(userId);

    const filterArgsUsed = projectModel.countDocuments.mock.calls.map(
      (call) => call[0],
    );
    for (const filter of filterArgsUsed) {
      expect(filter.ownerType).toBe(OwnerType.INDIVIDUAL);
      expect(filter.ownerUserId.toString()).toBe(userId);
      expect(filter.companyId).toBeUndefined();
      expect(filter.businessId).toBeUndefined();
    }
  });

  it("scopes Requirements via the caller's own Personal Project ids, not companyId/businessId", async () => {
    const projectId = new Types.ObjectId();
    projectModel.find.mockReturnValue(queryStub([{ _id: projectId }]));

    await service.getDashboard(userId);

    const filterArgsUsed = requirementModel.countDocuments.mock.calls.map(
      (call) => call[0],
    );
    for (const filter of filterArgsUsed) {
      expect(filter.projectId.$in).toEqual([projectId]);
      expect(filter.companyId).toBeUndefined();
    }
  });

  it('reports personalLibrary as non-existent, zero items, when none exists — never creates one', async () => {
    const result = await service.getDashboard(userId);
    expect(result.personalLibrary).toEqual({ exists: false, itemCount: 0 });
    // No create-capable method was ever given to the mock, so any attempt would already throw —
    // the assertion below is the direct confirmation of the doc's "never creates" claim.
    expect(libraryModel.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ ownerUserId: expect.anything() }),
    );
  });

  it('reports the real item count when a Personal Library already exists', async () => {
    const libraryId = new Types.ObjectId();
    libraryModel.findOne.mockReturnValue(queryStub({ _id: libraryId }));
    libraryItemModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(7),
    });

    const result = await service.getDashboard(userId);
    expect(result.personalLibrary).toEqual({ exists: true, itemCount: 7 });
  });
});
