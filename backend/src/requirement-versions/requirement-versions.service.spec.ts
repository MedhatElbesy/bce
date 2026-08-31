import { ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import { RequirementVersionsService } from './requirement-versions.service';

function queryStub(result: unknown) {
  return {
    sort: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(result),
  };
}

describe('RequirementVersionsService', () => {
  let service: RequirementVersionsService;
  const versionModel = {
    create: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };

  const requirementId = new Types.ObjectId();
  const createdBy = new Types.ObjectId();
  const renderedOutput = {
    userStoryTitle: 't',
    userStoryDescription: 'd',
    acceptanceCriteria: [],
  };
  const templateSnapshot = {
    templateItemId: new Types.ObjectId(),
    version: 1,
    components: {},
  };
  const generationSnapshot = {
    generationRuleItemId: new Types.ObjectId(),
    version: 1,
    condition: {},
    action: {},
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RequirementVersionsService(versionModel as never);
  });

  describe('create — version numbering', () => {
    it('assigns version 1 when no prior version exists', async () => {
      versionModel.findOne.mockReturnValue(queryStub(null));
      versionModel.create.mockResolvedValue({ versionNumber: 1 });

      await service.create({
        requirementId,
        createdBy,
        renderedOutput,
        templateSnapshot,
        generationSnapshot,
      });

      expect(versionModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ versionNumber: 1, requirementId, createdBy }),
      );
    });

    it('assigns previous max + 1 when versions already exist', async () => {
      versionModel.findOne.mockReturnValue(queryStub({ versionNumber: 4 }));
      versionModel.create.mockResolvedValue({ versionNumber: 5 });

      await service.create({
        requirementId,
        createdBy,
        renderedOutput,
        templateSnapshot,
        generationSnapshot,
      });

      expect(versionModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ versionNumber: 5 }),
      );
    });

    it('never overwrites — defaults selectionsSnapshot to [] rather than accepting undefined silently', async () => {
      versionModel.findOne.mockReturnValue(queryStub(null));
      versionModel.create.mockResolvedValue({ versionNumber: 1 });

      await service.create({
        requirementId,
        createdBy,
        renderedOutput,
        templateSnapshot,
        generationSnapshot,
      });

      expect(versionModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ selectionsSnapshot: [] }),
      );
    });

    it('retries on a duplicate-key race and succeeds on the next attempt', async () => {
      versionModel.findOne
        .mockReturnValueOnce(queryStub(null))
        .mockReturnValueOnce(queryStub({ versionNumber: 1 }));
      const duplicateKeyError = Object.assign(new Error('E11000'), {
        code: 11000,
      });
      versionModel.create
        .mockRejectedValueOnce(duplicateKeyError)
        .mockResolvedValueOnce({ versionNumber: 2 });

      const result = await service.create({
        requirementId,
        createdBy,
        renderedOutput,
        templateSnapshot,
        generationSnapshot,
      });

      expect(versionModel.create).toHaveBeenCalledTimes(2);
      expect(result).toEqual({ versionNumber: 2 });
    });

    it('gives up with ConflictException after exhausting retries', async () => {
      versionModel.findOne.mockReturnValue(queryStub(null));
      const duplicateKeyError = Object.assign(new Error('E11000'), {
        code: 11000,
      });
      versionModel.create.mockRejectedValue(duplicateKeyError);

      await expect(
        service.create({
          requirementId,
          createdBy,
          renderedOutput,
          templateSnapshot,
          generationSnapshot,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('rethrows a non-duplicate-key error immediately, without retrying', async () => {
      versionModel.findOne.mockReturnValue(queryStub(null));
      const otherError = new Error('connection lost');
      versionModel.create.mockRejectedValue(otherError);

      await expect(
        service.create({
          requirementId,
          createdBy,
          renderedOutput,
          templateSnapshot,
          generationSnapshot,
        }),
      ).rejects.toBe(otherError);
      expect(versionModel.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('listForRequirement', () => {
    it('sorts ascending by versionNumber', async () => {
      const sortSpy = jest.fn().mockReturnThis();
      versionModel.find.mockReturnValue({
        sort: sortSpy,
        exec: jest.fn().mockResolvedValue([]),
      });

      await service.listForRequirement(requirementId);

      expect(versionModel.find).toHaveBeenCalledWith({ requirementId });
      expect(sortSpy).toHaveBeenCalledWith({ versionNumber: 1 });
    });
  });

  describe('findByVersionNumber', () => {
    it('returns null when the version does not exist', async () => {
      versionModel.findOne.mockReturnValue(queryStub(null));
      await expect(
        service.findByVersionNumber(requirementId, 99),
      ).resolves.toBeNull();
    });
  });
});
