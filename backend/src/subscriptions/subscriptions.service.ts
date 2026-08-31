import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Subscription,
  SubscriptionDocument,
} from './schemas/subscription.schema';
import { OwnerType } from '../common/enums/owner-type.enum';
import { SubscriptionResponse } from './interfaces/subscription-response.interface';

/**
 * Read-only query layer over the Subscription collection (Module 38
 * §subscriptions, V4 ADR-025). Creation/mutation authority is not defined
 * anywhere in the corpus — no module states who may create or change a
 * subscription, and no existing module creates one as a side effect of
 * Company or User creation — so this service deliberately implements only
 * lookup. See Module 55 doc, "Deferred Decisions".
 */
@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<SubscriptionDocument>,
  ) {}

  async findPersonalSubscription(
    userId: string,
  ): Promise<SubscriptionResponse> {
    const subscription = await this.subscriptionModel
      .findOne({
        ownerType: OwnerType.INDIVIDUAL,
        ownerId: new Types.ObjectId(userId),
      })
      .exec();
    if (!subscription) {
      throw new NotFoundException('No subscription found for this account.');
    }
    return this.toResponse(subscription);
  }

  async findCompanySubscription(
    companyId: string,
  ): Promise<SubscriptionResponse> {
    const subscription = await this.subscriptionModel
      .findOne({
        ownerType: OwnerType.COMPANY,
        ownerId: new Types.ObjectId(companyId),
      })
      .exec();
    if (!subscription) {
      throw new NotFoundException('No subscription found for this company.');
    }
    return this.toResponse(subscription);
  }

  private toResponse(subscription: SubscriptionDocument): SubscriptionResponse {
    return {
      id: subscription._id.toString(),
      ownerType: subscription.ownerType,
      ownerId: subscription.ownerId.toString(),
      plan: subscription.plan,
      status: subscription.status,
      limits: subscription.limits,
    };
  }
}
