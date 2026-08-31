import mongoose, { Types } from 'mongoose';
import {
  RequirementVersion,
  RequirementVersionSchema,
} from './requirement-version.schema';

describe('RequirementVersionSchema', () => {
  const RequirementVersionModel = mongoose.model(
    RequirementVersion.name,
    RequirementVersionSchema,
  );

  const validPayload = () => ({
    requirementId: new Types.ObjectId(),
    versionNumber: 1,
    selectionsSnapshot: [
      {
        libraryItemId: new Types.ObjectId(),
        type: 'Feature',
        version: 3,
        name: 'Authentication',
        content: { businessRules: ['Password min 8 chars'] },
      },
    ],
    renderedOutput: {
      userStoryTitle: 'As a customer, I want to log in',
      userStoryDescription: 'So that I can access my account',
      acceptanceCriteria: [
        {
          given: 'valid credentials',
          when: 'submitting login',
          then: 'access is granted',
        },
      ],
    },
    templateSnapshot: {
      templateItemId: new Types.ObjectId(),
      version: 2,
      components: { sections: ['problem', 'objective'] },
    },
    generationSnapshot: {
      generationRuleItemId: new Types.ObjectId(),
      version: 1,
      condition: { itemSelected: true },
      action: { generateComponent: 'acceptanceCriteria' },
    },
    createdBy: new Types.ObjectId(),
  });

  it('accepts a fully-formed version with all required snapshots', () => {
    const doc = new RequirementVersionModel(validPayload());
    expect(doc.validateSync()).toBeUndefined();
  });

  it('requires renderedOutput, templateSnapshot and generationSnapshot', () => {
    const doc = new RequirementVersionModel({
      requirementId: new Types.ObjectId(),
      versionNumber: 1,
      createdBy: new Types.ObjectId(),
    });
    const error = doc.validateSync();
    expect(error?.errors.renderedOutput).toBeDefined();
    expect(error?.errors.templateSnapshot).toBeDefined();
    expect(error?.errors.generationSnapshot).toBeDefined();
  });

  it('has no updatedAt path — immutable/append-only by design, not just by convention', () => {
    expect(RequirementVersionSchema.path('updatedAt')).toBeUndefined();
    expect(RequirementVersionSchema.path('createdAt')).toBeDefined();
  });

  it('has no companyId/businessId — tenant scope resolves via requirementId → Requirement', () => {
    expect(RequirementVersionSchema.path('companyId')).toBeUndefined();
    expect(RequirementVersionSchema.path('businessId')).toBeUndefined();
  });

  it('enforces sequential, non-duplicate version numbers per Requirement', () => {
    const uniqueIndex = RequirementVersionSchema.indexes().find(
      ([fields]) => fields.requirementId === 1 && fields.versionNumber === 1,
    );
    expect(uniqueIndex?.[1]).toMatchObject({ unique: true });
  });
});
