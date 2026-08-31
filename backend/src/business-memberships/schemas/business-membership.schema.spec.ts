import mongoose, { Types } from 'mongoose';
import {
  BusinessMembership,
  BusinessMembershipSchema,
  BusinessRole,
} from './business-membership.schema';

describe('BusinessMembershipSchema', () => {
  const BusinessMembershipModel = mongoose.model(
    BusinessMembership.name,
    BusinessMembershipSchema,
  );

  it('requires grantedBy and grantedAt (V4 ADR-003 auditability)', () => {
    const doc = new BusinessMembershipModel({
      userId: new Types.ObjectId(),
      businessId: new Types.ObjectId(),
      role: BusinessRole.BUSINESS_ADMIN,
    });
    const error = doc.validateSync();
    expect(error?.errors.grantedBy).toBeDefined();
    expect(error?.errors.grantedAt).toBeDefined();
  });

  it('accepts a fully-formed grant with revokedBy/revokedAt left unset', () => {
    const doc = new BusinessMembershipModel({
      userId: new Types.ObjectId(),
      businessId: new Types.ObjectId(),
      role: BusinessRole.BA_MEMBER,
      grantedBy: new Types.ObjectId(),
      grantedAt: new Date(),
    });
    expect(doc.validateSync()).toBeUndefined();
    expect(doc.revokedBy).toBeUndefined();
    expect(doc.revokedAt).toBeUndefined();
  });

  it('enforces one membership per (businessId, userId) pair', () => {
    const uniqueIndex = BusinessMembershipSchema.indexes().find(
      ([fields]) => fields.businessId === 1 && fields.userId === 1,
    );
    expect(uniqueIndex?.[1]).toMatchObject({ unique: true });
  });

  it('only exposes business_admin and ba_member as roles', () => {
    expect(Object.values(BusinessRole)).toEqual([
      'business_admin',
      'ba_member',
    ]);
  });
});
