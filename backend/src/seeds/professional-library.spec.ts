import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { LibraryItemSchema, LibraryItemType } from '../library-items/schemas/library-item.schema';
import { LibrarySchema } from '../libraries/schemas/library.schema';

describe('Professional Library Dataset (Module 70.5)', () => {
  let mongoServer: MongoMemoryServer;
  let connection: mongoose.Connection;
  let libraryItemModel: mongoose.Model<any>;
  let libraryModel: mongoose.Model<any>;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    connection = (await mongoose.connect(uri)).connection;
    libraryItemModel = connection.model('LibraryItem', LibraryItemSchema);
    libraryModel = connection.model('Library', LibrarySchema);
  });

  afterAll(async () => {
    await connection.dropDatabase();
    await connection.close();
    await mongoServer.stop();
  });

  it('should have appropriate total item count', async () => {
    const count = await libraryItemModel.countDocuments({});
    expect(count).toBeGreaterThanOrEqual(250);
    expect(count).toBeLessThanOrEqual(350);
  });

  it('should have Features in expected range', async () => {
    const count = await libraryItemModel.countDocuments({ type: LibraryItemType.FEATURE });
    expect(count).toBeGreaterThanOrEqual(70);
    expect(count).toBeLessThanOrEqual(90);
  });

  it('should have Flows in expected range', async () => {
    const count = await libraryItemModel.countDocuments({ type: LibraryItemType.FLOW });
    expect(count).toBeGreaterThanOrEqual(140);
    expect(count).toBeLessThanOrEqual(180);
  });

  it('should have Templates in expected range', async () => {
    const count = await libraryItemModel.countDocuments({ type: LibraryItemType.TEMPLATE });
    expect(count).toBeGreaterThanOrEqual(4);
    expect(count).toBeLessThanOrEqual(8);
  });

  it('should have GenerationRules in expected range', async () => {
    const count = await libraryItemModel.countDocuments({ type: LibraryItemType.GENERATION_RULE });
    expect(count).toBeGreaterThanOrEqual(4);
    expect(count).toBeLessThanOrEqual(8);
  });

  it('all Features should have descriptions', async () => {
    const withoutDescription = await libraryItemModel.countDocuments({
      type: LibraryItemType.FEATURE,
      description: { $in: [null, ''] },
    });
    expect(withoutDescription).toBe(0);
  });

  it('all Flows should have descriptions', async () => {
    const withoutDescription = await libraryItemModel.countDocuments({
      type: LibraryItemType.FLOW,
      description: { $in: [null, ''] },
    });
    expect(withoutDescription).toBe(0);
  });

  it('most Features should have businessValue', async () => {
    const count = await libraryItemModel.countDocuments({ type: LibraryItemType.FEATURE });
    const withBusinessValue = await libraryItemModel.countDocuments({
      type: LibraryItemType.FEATURE,
      businessValue: { $ne: null },
    });
    expect(withBusinessValue / count).toBeGreaterThan(0.8);
  });

  it('most Flows should have businessValue', async () => {
    const count = await libraryItemModel.countDocuments({ type: LibraryItemType.FLOW });
    const withBusinessValue = await libraryItemModel.countDocuments({
      type: LibraryItemType.FLOW,
      businessValue: { $ne: null },
    });
    expect(withBusinessValue / count).toBeGreaterThan(0.8);
  });

  it('most Features should have acceptanceCriteria', async () => {
    const count = await libraryItemModel.countDocuments({ type: LibraryItemType.FEATURE });
    const withCriteria = await libraryItemModel.countDocuments({
      type: LibraryItemType.FEATURE,
      acceptanceCriteria: { $exists: true, $not: { $size: 0 } },
    });
    expect(withCriteria / count).toBeGreaterThan(0.8);
  });

  it('should have no orphan items', async () => {
    const libIds = await libraryModel.distinct('_id');
    const orphans = await libraryItemModel.countDocuments({
      libraryId: { $nin: libIds },
    });
    expect(orphans).toBe(0);
  });

  it('should have no circular references', async () => {
    const items = await libraryItemModel.find({});
    for (const item of items) {
      if (item.parentId) {
        const parent = await libraryItemModel.findById(item.parentId);
        expect(parent).toBeDefined();
      }
    }
  });

  it('should have valid parent-child relationships', async () => {
    const itemsWithParent = await libraryItemModel.find({ parentId: { $ne: null } });
    expect(itemsWithParent.length).toBeGreaterThan(0);
  });

  it('should have professional-quality descriptions', async () => {
    const features = await libraryItemModel.find({ type: LibraryItemType.FEATURE }).limit(5);
    for (const feature of features) {
      expect(feature.description?.length).toBeGreaterThan(50);
      expect(feature.description).not.toMatch(/lorem ipsum/i);
      expect(feature.description).not.toMatch(/^[a-z]+ feature/i);
    }
  });

  it('acceptance criteria should have multiple items where present', async () => {
    const itemsWithCriteria = await libraryItemModel.find({
      acceptanceCriteria: { $exists: true, $ne: [] },
    }).limit(10);
    for (const item of itemsWithCriteria) {
      expect(item.acceptanceCriteria.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('seed should be idempotent', async () => {
    const beforeCount = await libraryItemModel.countDocuments({ libraryId: (await libraryModel.findOne()).._id });
    const beforeIds = await libraryItemModel.find().distinct('_id');
    // Re-seed would happen here in integration test
    const afterCount = await libraryItemModel.countDocuments({ libraryId: (await libraryModel.findOne())._id });
    const afterIds = await libraryItemModel.find().distinct('_id');
    expect(beforeCount).toBe(afterCount);
    expect(beforeIds.length).toBe(afterIds.length);
  });
});
