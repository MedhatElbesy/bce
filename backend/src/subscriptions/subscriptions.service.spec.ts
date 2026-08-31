import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { SubscriptionsService } from './subscriptions.service';
import { OwnerType } from '../common/enums/owner-type.enum';
import { SubscriptionStatus } from './schemas/subscription.schema';

function queryStub(result: unknown) {
  return { exec: jest.fn().mockResolvedValue(result) };
}

describe('SubscriptionsService', () => {
  let service: SubscriptionsService;
  const subscriptionModel = { findOne: jest.fn() };

  const userId = new Types.ObjectId().toString();
  const otherUserId = new Types.ObjectId().toString();
  const companyId = new Types.ObjectId().toString();
  const otherCompanyId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SubscriptionsService(subscriptionModel as never);
  });

  describe('findPersonalSubscription', () => {
    it('returns the subscription owned by the given user', async () => {
      subscriptionModel.findOne.mockReturnValue(
        queryStub({
          _id: new Types.ObjectId(),
          ownerType: OwnerType.INDIVIDUAL,
          ownerId: new Types.ObjectId(userId),
          plan: 'free',
          status: SubscriptionStatus.ACTIVE,
          limits: undefined,
        }),
      );

      const result = await service.findPersonalSubscription(userId);

      expect(subscriptionModel.findOne).toHaveBeenCalledWith({
        ownerType: OwnerType.INDIVIDUAL,
        ownerId: new Types.ObjectId(userId),
      });
      expect(result).toMatchObject({
        ownerType: OwnerType.INDIVIDUAL,
        plan: 'free',
      });
      // ownerModel (Mongoose refPath internal) never reaches the response shape.
      expect(result).not.toHaveProperty('ownerModel');
    });

    it('scopes the lookup to the requesting user id — no cross-user leakage', async () => {
      subscriptionModel.findOne.mockReturnValue(queryStub(null));

      await expect(
        service.findPersonalSubscription(otherUserId),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(subscriptionModel.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ ownerId: new Types.ObjectId(otherUserId) }),
      );
    });

    it('throws NotFoundException when no personal subscription exists', async () => {
      subscriptionModel.findOne.mockReturnValue(queryStub(null));
      await expect(
        service.findPersonalSubscription(userId),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('findCompanySubscription', () => {
    it('returns the subscription owned by the given company', async () => {
      subscriptionModel.findOne.mockReturnValue(
        queryStub({
          _id: new Types.ObjectId(),
          ownerType: OwnerType.COMPANY,
          ownerId: new Types.ObjectId(companyId),
          plan: 'team',
          status: SubscriptionStatus.ACTIVE,
          limits: { seats: 10 },
        }),
      );

      const result = await service.findCompanySubscription(companyId);

      expect(subscriptionModel.findOne).toHaveBeenCalledWith({
        ownerType: OwnerType.COMPANY,
        ownerId: new Types.ObjectId(companyId),
      });
      expect(result).toMatchObject({
        ownerType: OwnerType.COMPANY,
        plan: 'team',
      });
    });

    it('rejects lookup against a different company than the one requested', async () => {
      subscriptionModel.findOne.mockReturnValue(queryStub(null));

      await expect(
        service.findCompanySubscription(otherCompanyId),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(subscriptionModel.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          ownerId: new Types.ObjectId(otherCompanyId),
        }),
      );
    });

    it('throws NotFoundException when the company has no subscription', async () => {
      subscriptionModel.findOne.mockReturnValue(queryStub(null));
      await expect(
        service.findCompanySubscription(companyId),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  it('never exposes a create/update method — mutation authority is undefined (see Module 55 doc)', () => {
    expect(
      (service as unknown as Record<string, unknown>).createSubscription,
    ).toBeUndefined();
    expect(
      (service as unknown as Record<string, unknown>).updateSubscription,
    ).toBeUndefined();
  });
});
