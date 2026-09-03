import mongoose from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserSchema, UserStatus } from '../users/schemas/user.schema';
import {
  Company,
  CompanySchema,
  CompanyStatus,
} from '../companies/schemas/company.schema';
import {
  Business,
  BusinessSchema,
  BusinessStatus,
} from '../businesses/schemas/business.schema';
import {
  Library,
  LibrarySchema,
  LibraryScope,
} from '../libraries/schemas/library.schema';
import {
  LibraryItem,
  LibraryItemSchema,
  LibraryItemType,
  LibraryItemStatus,
} from '../library-items/schemas/library-item.schema';
import {
  Project,
  ProjectSchema,
  ProjectStatus,
  ArtifactType,
} from '../projects/schemas/project.schema';
import {
  Requirement,
  RequirementSchema,
  RequirementStatus,
} from '../requirements/schemas/requirement.schema';
import {
  RequirementVersion,
  RequirementVersionSchema,
} from '../requirement-versions/schemas/requirement-version.schema';
import {
  Contribution,
  ContributionSchema,
  ContributionStatus,
} from '../contributions/schemas/contribution.schema';
import { OwnerType } from '../common/enums/owner-type.enum';
import {
  PROFESSIONAL_DOMAINS,
  ECOMMERCE_TREE,
  HEALTHCARE_TREE,
  EDUCATION_TREE,
  BANKING_TREE,
  LOGISTICS_TREE,
  HOSPITALITY_TREE,
  HUMAN_RESOURCES_TREE,
  SAAS_TREE,
  INSURANCE_TREE,
  REAL_ESTATE_TREE,
  TEMPLATES,
  GENERATION_RULES,
} from './professional-library-data';

interface SeedContext {
  userModel: mongoose.Model<any>;
  companyModel: mongoose.Model<any>;
  businessModel: mongoose.Model<any>;
  libraryModel: mongoose.Model<any>;
  libraryItemModel: mongoose.Model<any>;
  projectModel: mongoose.Model<any>;
  requirementModel: mongoose.Model<any>;
  requirementVersionModel: mongoose.Model<any>;
  contributionModel: mongoose.Model<any>;
}

interface TreeNode {
  name: string;
  type: LibraryItemType;
  description?: string;
  businessValue?: string;
  acceptanceCriteria?: string[];
  children?: TreeNode[];
}

interface CreatedIds {
  users: { [key: string]: mongoose.Types.ObjectId };
  companies: { [key: string]: mongoose.Types.ObjectId };
  businesses: { [key: string]: mongoose.Types.ObjectId };
  libraries: { [key: string]: mongoose.Types.ObjectId };
  libraryItems: { [key: string]: mongoose.Types.ObjectId };
  projects: { [key: string]: mongoose.Types.ObjectId };
}

async function connectDB(): Promise<mongoose.Connection> {
  const mongoUri =
    process.env.MONGODB_URI ||
    'mongodb://localhost:27017/business_analysis_dev';

  const conn = await mongoose.connect(mongoUri);
  console.log(`Connected to MongoDB: ${mongoUri}`);
  return conn.connection;
}

function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

async function seedUsers(ctx: SeedContext): Promise<{ [key: string]: any }> {
  console.log('\n=== Seeding Users ===');

  const users: { [key: string]: any } = {};

  const seedUsers = [
    {
      email: 'admin@example.com',
      name: 'System Admin',
      isSystemAdmin: true,
    },
    { email: 'alice@example.com', name: 'Alice Johnson', isSystemAdmin: false },
    { email: 'bob@example.com', name: 'Bob Smith', isSystemAdmin: false },
    { email: 'carol@example.com', name: 'Carol Davis', isSystemAdmin: false },
    { email: 'dave@example.com', name: 'Dave Wilson', isSystemAdmin: false },
    { email: 'emma@example.com', name: 'Emma Brown', isSystemAdmin: false },
  ];

  for (const userData of seedUsers) {
    const existing = await ctx.userModel.findOne({ email: userData.email });
    if (existing) {
      users[userData.email] = existing;
      console.log(`✓ User exists: ${userData.email}`);
      continue;
    }

    const user = await ctx.userModel.create({
      email: userData.email,
      name: userData.name,
      passwordHash: hashPassword('password123'),
      emailVerified: true,
      status: UserStatus.ACTIVE,
      isSystemAdmin: userData.isSystemAdmin,
      points: 0,
    });
    users[userData.email] = user;
    console.log(`✓ Created user: ${userData.email}`);
  }

  return users;
}

async function seedCompanies(
  ctx: SeedContext,
  users: { [key: string]: any },
): Promise<{ [key: string]: any }> {
  console.log('\n=== Seeding Companies ===');

  const companies: { [key: string]: any } = {};

  const seedCompanies = [
    {
      key: 'techflow',
      name: 'TechFlow Inc',
      description: 'E-Commerce Platform Provider',
    },
    {
      key: 'healthplus',
      name: 'HealthPlus Solutions',
      description: 'Healthcare Management Systems',
    },
    {
      key: 'edulearn',
      name: 'EduLearn Systems',
      description: 'Education Technology Platform',
    },
    {
      key: 'logistics',
      name: 'FastLogistics',
      description: 'Logistics and Delivery Management',
    },
  ];

  for (const companyData of seedCompanies) {
    const existing = await ctx.companyModel.findOne({ name: companyData.name });
    if (existing) {
      companies[companyData.key] = existing;
      console.log(`✓ Company exists: ${companyData.name}`);
      continue;
    }

    const company = await ctx.companyModel.create({
      name: companyData.name,
      description: companyData.description,
      createdBy: users['alice@example.com']._id,
      status: CompanyStatus.ACTIVE,
    });
    companies[companyData.key] = company;
    console.log(`✓ Created company: ${companyData.name}`);
  }

  return companies;
}

async function seedBusinesses(
  ctx: SeedContext,
  companies: { [key: string]: any },
): Promise<{ [key: string]: any }> {
  console.log('\n=== Seeding Businesses ===');

  const businesses: { [key: string]: any } = {};

  const seedBusinesses = [
    { key: 'tf-web', company: 'techflow', name: 'Web Platform' },
    { key: 'tf-mobile', company: 'techflow', name: 'Mobile App' },
    { key: 'hp-clinic', company: 'healthplus', name: 'Clinic Management' },
    { key: 'hp-telemedicine', company: 'healthplus', name: 'Telemedicine' },
    { key: 'el-lms', company: 'edulearn', name: 'Learning Management' },
    { key: 'el-analytics', company: 'edulearn', name: 'Analytics' },
  ];

  for (const businessData of seedBusinesses) {
    const existing = await ctx.businessModel.findOne({
      name: businessData.name,
    });
    if (existing) {
      businesses[businessData.key] = existing;
      console.log(`✓ Business exists: ${businessData.name}`);
      continue;
    }

    const business = await ctx.businessModel.create({
      companyId: companies[businessData.company]._id,
      name: businessData.name,
      createdBy: new mongoose.Types.ObjectId(),
      status: BusinessStatus.ACTIVE,
    });
    businesses[businessData.key] = business;
    console.log(`✓ Created business: ${businessData.name}`);
  }

  return businesses;
}

async function seedLibraries(
  ctx: SeedContext,
  companies: { [key: string]: any },
  users: { [key: string]: any },
): Promise<{ [key: string]: any }> {
  console.log('\n=== Seeding Libraries ===');

  const libraries: { [key: string]: any } = {};

  const systemLibExisting = await ctx.libraryModel.findOne({
    scope: LibraryScope.SYSTEM,
  });
  if (systemLibExisting) {
    libraries['system'] = systemLibExisting;
    console.log('✓ System Library exists');
  } else {
    const systemLib = await ctx.libraryModel.create({
      scope: LibraryScope.SYSTEM,
      name: 'System Library',
      description: 'Centralized repository of approved BA artifacts',
    });
    libraries['system'] = systemLib;
    console.log('✓ Created System Library');
  }

  for (const key of Object.keys(companies)) {
    const existing = await ctx.libraryModel.findOne({
      scope: LibraryScope.COMPANY,
      companyId: companies[key]._id,
    });
    if (existing) {
      libraries[`company-${key}`] = existing;
      console.log(`✓ Company Library exists: ${key}`);
      continue;
    }

    const lib = await ctx.libraryModel.create({
      scope: LibraryScope.COMPANY,
      companyId: companies[key]._id,
      name: `${companies[key].name} Library`,
      description: `Shared library for ${companies[key].name}`,
    });
    libraries[`company-${key}`] = lib;
    console.log(`✓ Created Company Library: ${key}`);
  }

  for (const email of Object.keys(users)) {
    const existing = await ctx.libraryModel.findOne({
      scope: LibraryScope.PERSONAL,
      ownerUserId: users[email]._id,
    });
    if (existing) {
      libraries[`personal-${email}`] = existing;
      console.log(`✓ Personal Library exists: ${email}`);
      continue;
    }

    const lib = await ctx.libraryModel.create({
      scope: LibraryScope.PERSONAL,
      ownerUserId: users[email]._id,
      name: 'Personal Library',
      description: `Personal library for ${users[email].name}`,
    });
    libraries[`personal-${email}`] = lib;
    console.log(`✓ Created Personal Library: ${email}`);
  }

  return libraries;
}

async function createTreeBranch(
  ctx: SeedContext,
  library: any,
  nodes: TreeNode[],
  createdBy: any,
  parentId: any,
  domain: string,
  libraryItems: any,
  level: number = 0,
): Promise<void> {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const key = `${domain}-${parentId || 'root'}-${node.name}`;

    const existing = await ctx.libraryItemModel.findOne({
      libraryId: library._id,
      name: node.name,
      parentId,
    });

    if (existing) {
      libraryItems[key] = existing;
    } else {
      const item = await ctx.libraryItemModel.create({
        libraryId: library._id,
        type: node.type,
        name: node.name,
        description: node.description || `${node.name} for ${domain} domain`,
        businessValue: node.businessValue,
        acceptanceCriteria: node.acceptanceCriteria,
        parentId,
        status: LibraryItemStatus.PUBLISHED,
        version: 1,
        displayOrder: i,
        createdBy,
        updatedBy: createdBy,
      });
      libraryItems[key] = item;
    }

    if (node.children && node.children.length > 0) {
      await createTreeBranch(
        ctx,
        library,
        node.children,
        createdBy,
        libraryItems[key]._id,
        domain,
        libraryItems,
        level + 1,
      );
    }
  }
}

async function seedProfessionalLibrary(
  ctx: SeedContext,
  libraries: { [key: string]: any },
  users: { [key: string]: any },
): Promise<{ [key: string]: any }> {
  console.log('\n=== Seeding Professional System Library (Module 70.5) ===');

  const createdBy = users['admin@example.com']._id;
  const libraryItems: { [key: string]: any } = {};

  const systemLib = libraries['system'];

  console.log('Clearing existing system library items for clean replacement...');
  await ctx.libraryItemModel.deleteMany({ libraryId: systemLib._id });
  console.log('✓ System library cleared');

  const domainTreeMap: { [key: string]: TreeNode[] } = {
    [PROFESSIONAL_DOMAINS.ECOMMERCE]: ECOMMERCE_TREE as TreeNode[],
    [PROFESSIONAL_DOMAINS.HEALTHCARE]: HEALTHCARE_TREE as TreeNode[],
    [PROFESSIONAL_DOMAINS.EDUCATION]: EDUCATION_TREE as TreeNode[],
    [PROFESSIONAL_DOMAINS.BANKING]: BANKING_TREE as TreeNode[],
    [PROFESSIONAL_DOMAINS.LOGISTICS]: LOGISTICS_TREE as TreeNode[],
    [PROFESSIONAL_DOMAINS.HOSPITALITY]: HOSPITALITY_TREE as TreeNode[],
    [PROFESSIONAL_DOMAINS.HUMAN_RESOURCES]: HUMAN_RESOURCES_TREE as TreeNode[],
    [PROFESSIONAL_DOMAINS.SAAS]: SAAS_TREE as TreeNode[],
    [PROFESSIONAL_DOMAINS.INSURANCE]: INSURANCE_TREE as TreeNode[],
    [PROFESSIONAL_DOMAINS.REAL_ESTATE]: REAL_ESTATE_TREE as TreeNode[],
  };

  console.log('\nSeeding domain hierarchies...');
  for (const [domain, trees] of Object.entries(domainTreeMap)) {
    console.log(`  → ${domain}`);
    await createTreeBranch(ctx, systemLib, trees, createdBy, null, domain, libraryItems);
  }
  console.log('✓ Domain hierarchies created');

  console.log('\nSeeding templates...');
  for (let i = 0; i < TEMPLATES.length; i++) {
    const tmpl = TEMPLATES[i];
    const item = await ctx.libraryItemModel.create({
      libraryId: systemLib._id,
      type: LibraryItemType.TEMPLATE,
      name: tmpl.name,
      description: tmpl.description,
      components: tmpl.components,
      status: LibraryItemStatus.PUBLISHED,
      version: 1,
      displayOrder: i,
      createdBy,
      updatedBy: createdBy,
    });
    libraryItems[`template-${tmpl.name}`] = item;
  }
  console.log(`✓ ${TEMPLATES.length} templates created`);

  console.log('\nSeeding generation rules...');
  for (let i = 0; i < GENERATION_RULES.length; i++) {
    const rule = GENERATION_RULES[i];
    const item = await ctx.libraryItemModel.create({
      libraryId: systemLib._id,
      type: LibraryItemType.GENERATION_RULE,
      name: rule.name,
      description: rule.description,
      condition: rule.condition,
      action: rule.action,
      status: LibraryItemStatus.PUBLISHED,
      version: 1,
      displayOrder: i,
      priority: 1,
      createdBy,
      updatedBy: createdBy,
    });
    libraryItems[`rule-${rule.name}`] = item;
  }
  console.log(`✓ ${GENERATION_RULES.length} generation rules created`);

  return libraryItems;
}

async function seedLibraryItems(
  ctx: SeedContext,
  libraries: { [key: string]: any },
  users: { [key: string]: any },
): Promise<{ [key: string]: any }> {
  console.log('\n=== Seeding Legacy Library Items ===');
  console.log('✓ Professional library items will be seeded separately');
  return {};
}

async function seedProjects(
  ctx: SeedContext,
  users: { [key: string]: any },
  companies: { [key: string]: any },
  businesses: { [key: string]: any },
): Promise<{ [key: string]: any }> {
  console.log('\n=== Seeding Projects ===');

  const projects: { [key: string]: any } = {};

  const personalProjects = [
    {
      key: 'alice-ecommerce',
      owner: 'alice@example.com',
      name: 'E-Commerce Platform Redesign',
      ownerType: OwnerType.INDIVIDUAL,
      status: ProjectStatus.ACTIVE,
    },
    {
      key: 'bob-healthcare',
      owner: 'bob@example.com',
      name: 'Clinic Management System',
      ownerType: OwnerType.INDIVIDUAL,
      status: ProjectStatus.ACTIVE,
    },
  ];

  for (const proj of personalProjects) {
    const existing = await ctx.projectModel.findOne({ name: proj.name });
    if (existing) {
      projects[proj.key] = existing;
      console.log(`✓ Personal Project exists: ${proj.name}`);
      continue;
    }

    const project = await ctx.projectModel.create({
      ownerType: proj.ownerType,
      ownerUserId: users[proj.owner]._id,
      name: proj.name,
      status: proj.status,
      artifactType: ArtifactType.USER_STORY,
      businessProblem: `Strategic initiative for ${proj.name}`,
      objective: `Complete implementation of ${proj.name}`,
      targetUsers: 'End users and administrators',
      businessContext: 'Market expansion and feature enhancement',
      createdBy: users[proj.owner]._id,
    });
    projects[proj.key] = project;
    console.log(`✓ Created Personal Project: ${proj.name}`);
  }

  const companyProjects = [
    {
      key: 'tf-web-modernization',
      company: 'techflow',
      business: 'tf-web',
      name: 'Web Platform Modernization',
    },
    {
      key: 'hp-clinic-upgrade',
      company: 'healthplus',
      business: 'hp-clinic',
      name: 'Clinic Platform Upgrade',
    },
  ];

  for (const proj of companyProjects) {
    const existing = await ctx.projectModel.findOne({ name: proj.name });
    if (existing) {
      projects[proj.key] = existing;
      console.log(`✓ Company Project exists: ${proj.name}`);
      continue;
    }

    const project = await ctx.projectModel.create({
      ownerType: OwnerType.COMPANY,
      companyId: companies[proj.company]._id,
      businessId: businesses[proj.business]._id,
      name: proj.name,
      status: ProjectStatus.ACTIVE,
      artifactType: ArtifactType.USER_STORY,
      businessProblem: `Strategic initiative for ${proj.name}`,
      objective: `Complete implementation of ${proj.name}`,
      createdBy: users['alice@example.com']._id,
    });
    projects[proj.key] = project;
    console.log(`✓ Created Company Project: ${proj.name}`);
  }

  return projects;
}

async function seedContributionTestData(
  ctx: SeedContext,
  libraries: { [key: string]: any },
  libraryItems: { [key: string]: any },
  users: { [key: string]: any },
): Promise<void> {
  console.log('\n=== Seeding Contribution Test Data ===');

  const createdBy = users['alice@example.com']._id;

  const contributionTestItems = [
    {
      library: 'personal-alice@example.com',
      name: 'Advanced Search Feature',
      type: LibraryItemType.FEATURE,
      description: 'Search with filters and sorting capabilities',
    },
    {
      library: 'personal-alice@example.com',
      name: 'User Onboarding Flow',
      type: LibraryItemType.FLOW,
      description: 'Complete onboarding flow for new users',
    },
    {
      library: 'company-techflow',
      name: 'Payment Reconciliation',
      type: LibraryItemType.FEATURE,
      description: 'Automated payment reconciliation system',
    },
  ];

  for (const item of contributionTestItems) {
    const existing = await ctx.libraryItemModel.findOne({
      libraryId: libraries[item.library]._id,
      name: item.name,
    });
    if (existing) {
      console.log(`✓ Contribution test item exists: ${item.name}`);
      continue;
    }

    await ctx.libraryItemModel.create({
      libraryId: libraries[item.library]._id,
      type: item.type,
      name: item.name,
      description: item.description,
      status: LibraryItemStatus.DRAFT,
      version: 1,
      createdBy,
      updatedBy: createdBy,
    });
    console.log(`✓ Created contribution test item: ${item.name}`);
  }
}

async function main() {
  let connection: mongoose.Connection | null = null;

  try {
    connection = await connectDB();

    const ctx: SeedContext = {
      userModel: connection.model('User', UserSchema),
      companyModel: connection.model('Company', CompanySchema),
      businessModel: connection.model('Business', BusinessSchema),
      libraryModel: connection.model('Library', LibrarySchema),
      libraryItemModel: connection.model('LibraryItem', LibraryItemSchema),
      projectModel: connection.model('Project', ProjectSchema),
      requirementModel: connection.model('Requirement', RequirementSchema),
      requirementVersionModel: connection.model(
        'RequirementVersion',
        RequirementVersionSchema,
      ),
      contributionModel: connection.model('Contribution', ContributionSchema),
    };

    console.log('\n╔════════════════════════════════════╗');
    console.log('║    Business Analysis Platform       ║');
    console.log('║         Database Seeding            ║');
    console.log('╚════════════════════════════════════╝');

    const users = await seedUsers(ctx);
    const companies = await seedCompanies(ctx, users);
    const businesses = await seedBusinesses(ctx, companies);
    const libraries = await seedLibraries(ctx, companies, users);
    const libraryItems = await seedLibraryItems(ctx, libraries, users);
    const professionalItems = await seedProfessionalLibrary(ctx, libraries, users);
    const projects = await seedProjects(ctx, users, companies, businesses);
    await seedContributionTestData(ctx, libraries, libraryItems, users);

    console.log('\n╔════════════════════════════════════╗');
    console.log('║        Seed Summary                 ║');
    console.log('╚════════════════════════════════════╝');

    const userCount = await ctx.userModel.countDocuments();
    const companyCount = await ctx.companyModel.countDocuments();
    const businessCount = await ctx.businessModel.countDocuments();
    const libraryCount = await ctx.libraryModel.countDocuments();
    const itemCount = await ctx.libraryItemModel.countDocuments();
    const featureCount = await ctx.libraryItemModel.countDocuments({
      type: LibraryItemType.FEATURE,
    });
    const flowCount = await ctx.libraryItemModel.countDocuments({
      type: LibraryItemType.FLOW,
    });
    const templateCount = await ctx.libraryItemModel.countDocuments({
      type: LibraryItemType.TEMPLATE,
    });
    const ruleCount = await ctx.libraryItemModel.countDocuments({
      type: LibraryItemType.GENERATION_RULE,
    });
    const projectCount = await ctx.projectModel.countDocuments();
    const requirementCount = await ctx.requirementModel.countDocuments();

    console.log(`Users:              ${userCount}`);
    console.log(`Companies:          ${companyCount}`);
    console.log(`Businesses:         ${businessCount}`);
    console.log(`Libraries:          ${libraryCount}`);
    console.log(`Library Items:      ${itemCount}`);
    console.log(`  - Features:       ${featureCount}`);
    console.log(`  - Flows:          ${flowCount}`);
    console.log(`  - Templates:      ${templateCount}`);
    console.log(`  - Rules:          ${ruleCount}`);
    console.log(`Projects:           ${projectCount}`);
    console.log(`Requirements:       ${requirementCount}`);

    console.log('\n✓ Seeding completed successfully!');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.close();
      console.log('Database connection closed.');
    }
  }
}

main();
