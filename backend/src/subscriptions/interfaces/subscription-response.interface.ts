import { OwnerType } from '../../common/enums/owner-type.enum';
import { SubscriptionStatus } from '../schemas/subscription.schema';

/**
 * `ownerModel` (Mongoose's polymorphic refPath discriminator) is internal
 * wiring, not API surface — omitted here the same way LibraryResponse
 * omits Mongoose-only fields.
 */
export interface SubscriptionResponse {
  id: string;
  ownerType: OwnerType;
  ownerId: string;
  plan: string;
  status: SubscriptionStatus;
  limits?: Record<string, unknown>;
}
