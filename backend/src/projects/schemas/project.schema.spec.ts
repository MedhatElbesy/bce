import mongoose, { Types } from 'mongoose';
import { OwnerType } from '../../common/enums/owner-type.enum';
import { Project, ProjectSchema, ProjectStatus } from './project.schema';

// Structural validation only — no MongoDB connection required.
// validateSync() runs Mongoose's pre('validate') hooks and path validators
// without touching a database, so the ownerType-conditional-nullability
// rules (the core of V4 ADR-002/ADR-004[V4]) are testable here.
describe('ProjectSchema', () => {
  const ProjectModel = mongoose.model(Project.name, ProjectSchema);

  it('allows a Personal Project with ownerUserId set and companyId/businessId null', () => {
    const doc = new ProjectModel({
      ownerType: OwnerType.INDIVIDUAL,
      ownerUserId: new Types.ObjectId(),
      name: 'My personal project',
      createdBy: new Types.ObjectId(),
    });
    expect(doc.validateSync()).toBeUndefined();
  });

  it('rejects a Personal Project that also sets companyId', () => {
    const doc = new ProjectModel({
      ownerType: OwnerType.INDIVIDUAL,
      ownerUserId: new Types.ObjectId(),
      companyId: new Types.ObjectId(),
      name: 'Should fail',
      createdBy: new Types.ObjectId(),
    });
    expect(doc.validateSync()?.message).toMatch(
      /Personal Project must not have companyId or businessId/,
    );
  });

  it('requires companyId and businessId for a Company Project', () => {
    const doc = new ProjectModel({
      ownerType: OwnerType.COMPANY,
      name: 'Missing business',
      createdBy: new Types.ObjectId(),
    });
    const error = doc.validateSync();
    expect(error?.errors.companyId).toBeDefined();
    expect(error?.errors.businessId).toBeDefined();
  });

  it('allows a Company Project with companyId and businessId set', () => {
    const doc = new ProjectModel({
      ownerType: OwnerType.COMPANY,
      companyId: new Types.ObjectId(),
      businessId: new Types.ObjectId(),
      name: 'Valid company project',
      createdBy: new Types.ObjectId(),
    });
    expect(doc.validateSync()).toBeUndefined();
  });

  it('rejects a Company Project that also sets ownerUserId', () => {
    const doc = new ProjectModel({
      ownerType: OwnerType.COMPANY,
      companyId: new Types.ObjectId(),
      businessId: new Types.ObjectId(),
      ownerUserId: new Types.ObjectId(),
      name: 'Should fail',
      createdBy: new Types.ObjectId(),
    });
    expect(doc.validateSync()?.message).toMatch(
      /Company Project must not have ownerUserId/,
    );
  });

  it('defaults status to draft and only accepts the three approved statuses', () => {
    const doc = new ProjectModel({
      ownerType: OwnerType.INDIVIDUAL,
      ownerUserId: new Types.ObjectId(),
      name: 'Status check',
      createdBy: new Types.ObjectId(),
    });
    expect(doc.status).toBe(ProjectStatus.DRAFT);
    expect(Object.values(ProjectStatus)).toEqual([
      'draft',
      'active',
      'archived',
    ]);
  });

  it('marks ownerType as immutable', () => {
    expect(ProjectSchema.path('ownerType').options.immutable).toBe(true);
  });

  it('defines the tenant-isolation and ownership indexes', () => {
    const indexes = ProjectSchema.indexes().map(([fields]) => fields);
    expect(indexes).toContainEqual({ ownerUserId: 1 });
    expect(indexes).toContainEqual({ companyId: 1, businessId: 1 });
    expect(indexes).toContainEqual({ status: 1 });
  });
});
