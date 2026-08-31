import mongoose, { Types } from 'mongoose';
import { Library, LibrarySchema, LibraryScope } from './library.schema';

describe('LibrarySchema', () => {
  const LibraryModel = mongoose.model(Library.name, LibrarySchema);

  it('allows a System Library with no companyId/ownerUserId', () => {
    const doc = new LibraryModel({
      scope: LibraryScope.SYSTEM,
      name: 'System',
    });
    expect(doc.validateSync()).toBeUndefined();
  });

  it('rejects a System Library with a companyId', () => {
    const doc = new LibraryModel({
      scope: LibraryScope.SYSTEM,
      companyId: new Types.ObjectId(),
      name: 'Invalid',
    });
    expect(doc.validateSync()?.message).toMatch(/System Library must not have/);
  });

  it('requires companyId for a Company Library', () => {
    const doc = new LibraryModel({
      scope: LibraryScope.COMPANY,
      name: 'Co Library',
    });
    expect(doc.validateSync()?.errors.companyId).toBeDefined();
  });

  it('requires ownerUserId for a Personal Library', () => {
    const doc = new LibraryModel({
      scope: LibraryScope.PERSONAL,
      name: 'My Library',
    });
    expect(doc.validateSync()?.errors.ownerUserId).toBeDefined();
  });

  it('enforces one Company Library per Company via a unique partial index', () => {
    const indexes = LibrarySchema.indexes();
    const companyIndex = indexes.find(
      ([fields]) => fields.scope === 1 && fields.companyId === 1,
    );
    expect(companyIndex?.[1]).toMatchObject({ unique: true });
  });

  it('enforces one Personal Library per User via a unique partial index', () => {
    const indexes = LibrarySchema.indexes();
    const personalIndex = indexes.find(
      ([fields]) => fields.scope === 1 && fields.ownerUserId === 1,
    );
    expect(personalIndex?.[1]).toMatchObject({ unique: true });
  });
});
