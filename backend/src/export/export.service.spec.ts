import { NotFoundException } from '@nestjs/common';
import { ExportService } from './export.service';
import { RequirementsService } from '../requirements/requirements.service';

describe('ExportService', () => {
  let service: ExportService;
  const requirementsService = {
    findOne: jest.fn(),
    findVersion: jest.fn(),
    listVersions: jest.fn(),
    update: jest.fn(),
    archive: jest.fn(),
    create: jest.fn(),
    createVersion: jest.fn(),
  } as unknown as RequirementsService;

  const requirement = { id: 'req-1', title: 'Login Requirement' };
  const renderedOutput = {
    userStoryTitle: 'As a user',
    userStoryDescription: 'I want to log in',
    acceptanceCriteria: [
      { given: 'valid creds', when: 'submit', then: 'access granted' },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ExportService(requirementsService);
    (requirementsService.findOne as jest.Mock).mockResolvedValue(requirement);
  });

  describe('exportVersion', () => {
    it('reuses RequirementsService.findVersion (already IDOR-checked) rather than re-implementing the check', async () => {
      (requirementsService.findVersion as jest.Mock).mockResolvedValue({
        versionNumber: 3,
        renderedOutput,
      });

      const result = await service.exportVersion('project-1', 'req-1', 3);

      expect(requirementsService.findVersion).toHaveBeenCalledWith(
        'project-1',
        'req-1',
        3,
      );
      expect(result).toEqual({
        requirementId: 'req-1',
        requirementTitle: 'Login Requirement',
        versionNumber: 3,
        userStoryTitle: renderedOutput.userStoryTitle,
        userStoryDescription: renderedOutput.userStoryDescription,
        acceptanceCriteria: renderedOutput.acceptanceCriteria,
        exportedAt: expect.any(Date),
      });
    });

    it('propagates the IDOR/not-found rejection from RequirementsService unchanged', async () => {
      (requirementsService.findVersion as jest.Mock).mockRejectedValue(
        new NotFoundException('RequirementVersion not found.'),
      );
      await expect(
        service.exportVersion('project-1', 'req-1', 99),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('never calls a write method on RequirementsService — export is read-only', async () => {
      (requirementsService.findVersion as jest.Mock).mockResolvedValue({
        versionNumber: 1,
        renderedOutput,
      });
      await service.exportVersion('project-1', 'req-1', 1);

      expect(requirementsService.update).not.toHaveBeenCalled();
      expect(requirementsService.archive).not.toHaveBeenCalled();
      expect(requirementsService.create).not.toHaveBeenCalled();
      expect(requirementsService.createVersion).not.toHaveBeenCalled();
    });
  });

  describe('exportLatest', () => {
    it('throws NotFoundException when the Requirement has no versions yet', async () => {
      (requirementsService.listVersions as jest.Mock).mockResolvedValue([]);
      await expect(
        service.exportLatest('project-1', 'req-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('exports the highest versionNumber entry (last in the ascending list), not an arbitrary one', async () => {
      const v1 = {
        versionNumber: 1,
        renderedOutput: { ...renderedOutput, userStoryTitle: 'old' },
      };
      const v2 = { versionNumber: 2, renderedOutput };
      (requirementsService.listVersions as jest.Mock).mockResolvedValue([
        v1,
        v2,
      ]);

      const result = await service.exportLatest('project-1', 'req-1');

      expect(result.versionNumber).toBe(2);
      expect(result.userStoryTitle).toBe(renderedOutput.userStoryTitle);
    });
  });
});
