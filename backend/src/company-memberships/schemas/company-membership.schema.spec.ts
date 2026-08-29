import mongoose, { Types } from 'mongoose';
import {
  CompanyMembership,
  CompanyMembershipSchema,
  CompanyRole,
} from './company-membership.schema';

describe('CompanyMembershipSchema', () => {
  const CompanyMembershipModel = mongoose.model(
    CompanyMembership.name,
    CompanyMembershipSchema,
  );

  it('requires userId, companyId and role', () => {
    const doc = new CompanyMembershipModel({});
    const error = doc.validateSync();
    expect(error?.errors.userId).toBeDefined();
    expect(error?.errors.companyId).toBeDefined();
    expect(error?.errors.role).toBeDefined();
  });

  it('carries the company-level role (V4 ADR-001: role lives here, not on User)', () => {
    const doc = new CompanyMembershipModel({
      userId: new Types.ObjectId(),
      companyId: new Types.ObjectId(),
      role: CompanyRole.COMPANY_ADMIN,
    });
    expect(doc.validateSync()).toBeUndefined();
    expect(doc.role).toBe('company_admin');
  });

  it('defaults status to invited', () => {
    const doc = new CompanyMembershipModel({
      userId: new Types.ObjectId(),
      companyId: new Types.ObjectId(),
      role: CompanyRole.BA_MEMBER,
    });
    expect(doc.status).toBe('invited');
  });

  it('enforces one membership per (companyId, userId) pair', () => {
    const uniqueIndex = CompanyMembershipSchema.indexes().find(
      ([fields]) => fields.companyId === 1 && fields.userId === 1,
    );
    expect(uniqueIndex?.[1]).toMatchObject({ unique: true });
  });
});
