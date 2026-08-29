import mongoose, { Types } from 'mongoose';
import {
  LibraryItem,
  LibraryItemSchema,
  LibraryItemType,
} from './library-item.schema';

describe('LibraryItemSchema', () => {
  const LibraryItemModel = mongoose.model(LibraryItem.name, LibraryItemSchema);

  it('accepts exactly the four approved type values', () => {
    expect(Object.values(LibraryItemType)).toEqual([
      'Feature',
      'Flow',
      'Template',
      'GenerationRule',
    ]);
  });

  it.each(Object.values(LibraryItemType))('accepts type=%s', (type) => {
    const doc = new LibraryItemModel({
      libraryId: new Types.ObjectId(),
      type,
      name: 'Node',
      createdBy: new Types.ObjectId(),
      updatedBy: new Types.ObjectId(),
    });
    expect(doc.validateSync()).toBeUndefined();
  });

  it.each(['Sub-Flow', 'Scenario', 'Behavior', 'Expected Result', 'Acceptance Criteria', 'Business Rule'])(
    'rejects the legacy type value "%s"',
    (legacyType) => {
      const doc = new LibraryItemModel({
        libraryId: new Types.ObjectId(),
        type: legacyType,
        name: 'Node',
        createdBy: new Types.ObjectId(),
        updatedBy: new Types.ObjectId(),
      });
      expect(doc.validateSync()?.errors.type).toBeDefined();
    },
  );

  it('supports arbitrary tree depth via self-referencing parentId, no fixed hierarchy fields', () => {
    expect(LibraryItemSchema.path('parentId')).toBeDefined();
    expect(LibraryItemSchema.path('featureId')).toBeUndefined();
    expect(LibraryItemSchema.path('flowId')).toBeUndefined();
    expect(LibraryItemSchema.path('subFlowId')).toBeUndefined();
    expect(LibraryItemSchema.path('scenarioId')).toBeUndefined();
  });

  it('defines the primary child-lookup and scope-filter indexes', () => {
    const indexes = LibraryItemSchema.indexes().map(([fields]) => fields);
    expect(indexes).toContainEqual({ libraryId: 1, parentId: 1 });
    expect(indexes).toContainEqual({ libraryId: 1, type: 1 });
    expect(indexes).toContainEqual({ libraryId: 1, status: 1 });
  });
});
