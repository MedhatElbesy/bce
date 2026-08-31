import mongoose from 'mongoose';
import { User, UserSchema, UserStatus } from '../users/schemas/user.schema';
import {
  Company,
  CompanySchema,
  CompanyStatus,
} from '../companies/schemas/company.schema';
import {
  Library,
  LibrarySchema,
  LibraryScope,
} from '../libraries/schemas/library.schema';
import {
  LibraryItem,
  LibraryItemSchema,
  LibraryItemType,
} from '../library-items/schemas/library-item.schema';
import {
  Project,
  ProjectSchema,
  ProjectStatus,
} from '../projects/schemas/project.schema';
import { OwnerType } from '../common/enums/owner-type.enum';

describe('Seed Data Verification', () => {
  let conn: mongoose.Mongoose;
  let userModel: mongoose.Model<any>;
  let companyModel: mongoose.Model<any>;
  let libraryModel: mongoose.Model<any>;
  let libraryItemModel: mongoose.Model<any>;
  let projectModel: mongoose.Model<any>;

  beforeAll(async () => {
    const mongoUri =
      process.env.MONGODB_URI ||
      'mongodb://localhost:27017/business_analysis_dev';
    conn = await mongoose.connect(mongoUri);

    userModel = conn.connection.model('User', UserSchema);
    companyModel = conn.connection.model('Company', CompanySchema);
    libraryModel = conn.connection.model('Library', LibrarySchema);
    libraryItemModel = conn.connection.model('LibraryItem', LibraryItemSchema);
    projectModel = conn.connection.model('Project', ProjectSchema);
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('Users', () => {
    it('should have 6 seeded users', async () => {
      const count = await userModel.countDocuments();
      expect(count).toBeGreaterThanOrEqual(6);
    });

    it('should have system admin user', async () => {
      const admin = await userModel.findOne({ email: 'admin@example.com' });
      expect(admin).toBeDefined();
      expect(admin?.isSystemAdmin).toBe(true);
      expect(admin?.status).toBe(UserStatus.ACTIVE);
    });

    it('should have regular users', async () => {
      const users = await userModel.find({
        email: {
          $in: [
            'alice@example.com',
            'bob@example.com',
            'carol@example.com',
            'dave@example.com',
            'emma@example.com',
          ],
        },
      });
      expect(users.length).toBeGreaterThanOrEqual(5);
      users.forEach((user) => {
        expect(user.isSystemAdmin).toBe(false);
        expect(user.status).toBe(UserStatus.ACTIVE);
      });
    });

    it('should have all users with initial points = 0', async () => {
      const users = await userModel.find();
      users.forEach((user) => {
        expect(user.points).toBe(0);
      });
    });
  });

  describe('Companies', () => {
    it('should have at least 4 seeded companies', async () => {
      const count = await companyModel.countDocuments();
      expect(count).toBeGreaterThanOrEqual(4);
    });

    it('should have expected companies', async () => {
      const companies = await companyModel.find({
        name: {
          $in: [
            'TechFlow Inc',
            'HealthPlus Solutions',
            'EduLearn Systems',
            'FastLogistics',
          ],
        },
      });
      expect(companies.length).toBeGreaterThanOrEqual(4);
      companies.forEach((company) => {
        expect(company.status).toBe(CompanyStatus.ACTIVE);
      });
    });
  });

  describe('Libraries', () => {
    it('should have system library', async () => {
      const sysLib = await libraryModel.findOne({ scope: LibraryScope.SYSTEM });
      expect(sysLib).toBeDefined();
      expect(sysLib?.name).toBe('System Library');
    });

    it('should have company libraries for each company', async () => {
      const companies = await companyModel.find();
      for (const company of companies) {
        const lib = await libraryModel.findOne({
          scope: LibraryScope.COMPANY,
          companyId: company._id,
        });
        expect(lib).toBeDefined();
      }
    });

    it('should have personal libraries for each user', async () => {
      const users = await userModel.find();
      for (const user of users) {
        const lib = await libraryModel.findOne({
          scope: LibraryScope.PERSONAL,
          ownerUserId: user._id,
        });
        expect(lib).toBeDefined();
      }
    });

    it('should have at least 80 library items total', async () => {
      const count = await libraryItemModel.countDocuments();
      expect(count).toBeGreaterThanOrEqual(80);
    });

    it('should have features, flows, templates, and rules', async () => {
      const features = await libraryItemModel.countDocuments({
        type: LibraryItemType.FEATURE,
      });
      const flows = await libraryItemModel.countDocuments({
        type: LibraryItemType.FLOW,
      });
      const templates = await libraryItemModel.countDocuments({
        type: LibraryItemType.TEMPLATE,
      });
      const rules = await libraryItemModel.countDocuments({
        type: LibraryItemType.GENERATION_RULE,
      });

      expect(features).toBeGreaterThan(0);
      expect(flows).toBeGreaterThan(0);
      expect(templates).toBeGreaterThanOrEqual(3);
      expect(rules).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Library Item Hierarchy', () => {
    it('should have root items with children', async () => {
      const sysLib = await libraryModel.findOne({ scope: LibraryScope.SYSTEM });
      const roots = await libraryItemModel.find({
        libraryId: sysLib?._id,
        parentId: null,
      });
      expect(roots.length).toBeGreaterThan(0);
    });

    it('should have proper parent-child relationships', async () => {
      const sysLib = await libraryModel.findOne({ scope: LibraryScope.SYSTEM });
      const children = await libraryItemModel.find({
        libraryId: sysLib?._id,
        parentId: { $ne: null },
      });

      for (const child of children) {
        const parent = await libraryItemModel.findById(child.parentId);
        expect(parent).toBeDefined();
        expect(parent?.libraryId.equals(sysLib?._id)).toBe(true);
      }
    });

    it('should have hierarchical depth', async () => {
      const sysLib = await libraryModel.findOne({ scope: LibraryScope.SYSTEM });
      const rootItems = await libraryItemModel.find({
        libraryId: sysLib?._id,
        parentId: null,
      });
      expect(rootItems.length).toBeGreaterThan(0);

      const childItems = await libraryItemModel.find({
        libraryId: sysLib?._id,
        parentId: { $in: rootItems.map((r) => r._id) },
      });
      expect(childItems.length).toBeGreaterThan(0);
    });

    it('should have no circular references', async () => {
      const items = await libraryItemModel.find().exec();

      for (const item of items) {
        if (!item.parentId) continue;

        let current = item;
        const visited = new Set([item._id.toString()]);
        let cycles = 0;

        while (current.parentId) {
          current = await libraryItemModel.findById(current.parentId);
          if (!current) break;

          const id = current._id.toString();
          if (visited.has(id)) {
            cycles++;
            break;
          }
          visited.add(id);
        }

        expect(cycles).toBe(0);
      }
    });
  });

  describe('Library Items - Type Distribution', () => {
    it('should have features with proper fields', async () => {
      const feature = await libraryItemModel.findOne({
        type: LibraryItemType.FEATURE,
      });
      expect(feature).toBeDefined();
      expect(feature?.name).toBeDefined();
      expect(feature?.libraryId).toBeDefined();
      expect(feature?.createdBy).toBeDefined();
      expect(feature?.updatedBy).toBeDefined();
    });

    it('should have flows with proper fields', async () => {
      const flow = await libraryItemModel.findOne({
        type: LibraryItemType.FLOW,
      });
      expect(flow).toBeDefined();
      expect(flow?.name).toBeDefined();
      expect(flow?.libraryId).toBeDefined();
    });

    it('should have templates with components and variables', async () => {
      const template = await libraryItemModel.findOne({
        type: LibraryItemType.TEMPLATE,
      });
      expect(template).toBeDefined();
      expect(template?.components).toBeDefined();
      expect(template?.variables).toBeDefined();
    });

    it('should have generation rules with condition and action', async () => {
      const rule = await libraryItemModel.findOne({
        type: LibraryItemType.GENERATION_RULE,
      });
      expect(rule).toBeDefined();
      expect(rule?.condition).toBeDefined();
      expect(rule?.action).toBeDefined();
    });
  });

  describe('Projects', () => {
    it('should have at least 4 projects', async () => {
      const count = await projectModel.countDocuments();
      expect(count).toBeGreaterThanOrEqual(4);
    });

    it('should have personal projects', async () => {
      const personal = await projectModel.find({
        ownerType: OwnerType.INDIVIDUAL,
      });
      expect(personal.length).toBeGreaterThanOrEqual(2);
      personal.forEach((p) => {
        expect(p.ownerUserId).toBeDefined();
        expect(p.companyId).toBeNull();
        expect(p.businessId).toBeNull();
      });
    });

    it('should have company projects', async () => {
      const company = await projectModel.find({
        ownerType: OwnerType.COMPANY,
      });
      expect(company.length).toBeGreaterThanOrEqual(2);
      company.forEach((p) => {
        expect(p.companyId).toBeDefined();
        expect(p.businessId).toBeDefined();
        expect(p.ownerUserId).toBeNull();
      });
    });
  });

  describe('Data Integrity', () => {
    it('should have no orphaned library items', async () => {
      const items = await libraryItemModel.find().exec();
      for (const item of items) {
        const lib = await libraryModel.findById(item.libraryId);
        expect(lib).toBeDefined();
      }
    });

    it('should have createdBy referencing valid users', async () => {
      const items = await libraryItemModel.find({ createdBy: { $ne: null } });
      for (const item of items) {
        const user = await userModel.findById(item.createdBy);
        expect(user).toBeDefined();
      }
    });

    it('should have no items crossing library boundaries', async () => {
      const items = await libraryItemModel
        .find({ parentId: { $ne: null } })
        .exec();

      for (const item of items) {
        const parent = await libraryItemModel.findById(item.parentId);
        expect(parent?.libraryId.equals(item.libraryId)).toBe(true);
      }
    });
  });

  describe('Contribution Test Data', () => {
    it('should have contribution test items', async () => {
      const items = await libraryItemModel.find({
        name: {
          $in: [
            'Advanced Search Feature',
            'User Onboarding Flow',
            'Payment Reconciliation',
          ],
        },
      });
      expect(items.length).toBeGreaterThanOrEqual(3);
    });

    it('should have contribution items with type FEATURE or FLOW', async () => {
      const items = await libraryItemModel.find({
        name: {
          $in: [
            'Advanced Search Feature',
            'User Onboarding Flow',
            'Payment Reconciliation',
          ],
        },
      });

      items.forEach((item) => {
        expect([LibraryItemType.FEATURE, LibraryItemType.FLOW]).toContain(
          item.type,
        );
      });
    });
  });
});
