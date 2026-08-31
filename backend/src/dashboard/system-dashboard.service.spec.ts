import { Types } from 'mongoose';
import { SystemDashboardService } from './system-dashboard.service';
import { UserStatus } from '../users/schemas/user.schema';
import { CompanyStatus } from '../companies/schemas/company.schema';
import { BusinessStatus } from '../businesses/schemas/business.schema';
import { ProjectStatus } from '../projects/schemas/project.schema';
import { RequirementStatus } from '../requirements/schemas/requirement.schema';
import { SubscriptionStatus } from '../subscriptions/schemas/subscription.schema';

function queryStub(result: unknown) {
  return { exec: jest.fn().mockResolvedValue(result) };
}

describe('SystemDashboardService', () => {
  let service: SystemDashboardService;
  const userModel = { countDocuments: jest.fn() };
  const companyModel = { countDocuments: jest.fn() };
  const businessModel = { countDocuments: jest.fn() };
  const projectModel = { countDocuments: jest.fn() };
  const requirementModel = { countDocuments: jest.fn() };
  const subscriptionModel = { countDocuments: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SystemDashboardService(
      userModel as never,
      companyModel as never,
      businessModel as never,
      projectModel as never,
      requirementModel as never,
      subscriptionModel as never,
    );
    for (const model of [
      userModel,
      companyModel,
      businessModel,
      projectModel,
      requirementModel,
      subscriptionModel,
    ]) {
      model.countDocuments.mockReturnValue(queryStub(0));
    }
  });

  it('queries every declared collection with no filter beyond status — platform-wide, not scoped to any Company', async () => {
    await service.getDashboard();

    for (const model of [
      userModel,
      companyModel,
      businessModel,
      projectModel,
      requirementModel,
      subscriptionModel,
    ]) {
      for (const call of model.countDocuments.mock.calls) {
        const filter = call[0];
        expect(filter.companyId).toBeUndefined();
        expect(filter.ownerType).toBeUndefined();
      }
    }
  });

  it('uses countDocuments (aggregate counts) rather than loading full documents', async () => {
    await service.getDashboard();

    for (const model of [
      userModel,
      companyModel,
      businessModel,
      projectModel,
      requirementModel,
      subscriptionModel,
    ]) {
      expect(model.countDocuments).toHaveBeenCalled();
    }
  });

  it('maps each status count into the documented response shape correctly', async () => {
    userModel.countDocuments.mockImplementation((f: { status?: string }) =>
      queryStub(
        f.status === UserStatus.ACTIVE
          ? 7
          : f.status === UserStatus.SUSPENDED
            ? 2
            : 0,
      ),
    );
    companyModel.countDocuments.mockImplementation((f: { status?: string }) =>
      queryStub(
        f.status === CompanyStatus.ACTIVE
          ? 3
          : f.status === CompanyStatus.ARCHIVED
            ? 1
            : 0,
      ),
    );
    businessModel.countDocuments.mockImplementation((f: { status?: string }) =>
      queryStub(f.status === BusinessStatus.ACTIVE ? 5 : 0),
    );
    projectModel.countDocuments.mockImplementation((f: { status?: string }) =>
      queryStub(f.status === ProjectStatus.DRAFT ? 4 : 0),
    );
    requirementModel.countDocuments.mockImplementation(
      (f: { status?: string }) =>
        queryStub(f.status === RequirementStatus.COMPLETED ? 6 : 0),
    );
    subscriptionModel.countDocuments.mockImplementation(
      (f: { status?: string }) =>
        queryStub(f.status === SubscriptionStatus.ACTIVE ? 9 : 0),
    );

    const result = await service.getDashboard();

    expect(result.users).toEqual({ total: 9, active: 7, suspended: 2 });
    expect(result.companies).toEqual({ total: 4, active: 3, archived: 1 });
    expect(result.businesses.active).toBe(5);
    expect(result.projects.draft).toBe(4);
    expect(result.requirements.completed).toBe(6);
    expect(result.subscriptions.active).toBe(9);
  });

  it('queries independent counts in parallel (Promise.all), not one-by-one', async () => {
    const callOrder: string[] = [];
    userModel.countDocuments.mockImplementation(() => {
      callOrder.push('user-start');
      return {
        exec: () =>
          new Promise((resolve) =>
            setTimeout(() => {
              callOrder.push('user-end');
              resolve(0);
            }, 5),
          ),
      };
    });
    subscriptionModel.countDocuments.mockImplementation(() => {
      callOrder.push('subscription-start');
      return {
        exec: () =>
          new Promise((resolve) =>
            setTimeout(() => {
              callOrder.push('subscription-end');
              resolve(0);
            }, 5),
          ),
      };
    });

    await service.getDashboard();

    // Both "start" markers appear before either "end" marker only if the
    // underlying per-status queries were fired concurrently, not awaited
    // sequentially — a loose but real proxy for the Promise.all claim.
    const firstEndIndex = callOrder.findIndex((entry) =>
      entry.endsWith('-end'),
    );
    const startsBeforeFirstEnd = callOrder
      .slice(0, firstEndIndex)
      .filter((entry) => entry.endsWith('-start'));
    expect(startsBeforeFirstEnd.length).toBeGreaterThan(1);
  });
});
