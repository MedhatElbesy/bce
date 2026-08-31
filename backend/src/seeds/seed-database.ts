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

  // System Library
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

  // Company Libraries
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

  // Personal Libraries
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

const ECOMMERCE_TREE = [
  {
    name: 'Authentication',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'User Registration',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Email Login',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Social Login',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Two-Factor Authentication',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Password Reset',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Product Catalog',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Product Search',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Advanced Filtering',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Category Navigation',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Product Details Page',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Product Reviews',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Shopping Cart',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Add to Cart',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Update Quantity',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Remove from Cart',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Cart Persistence',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Wishlist Management',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Checkout',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Address Selection',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Shipping Options',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Payment Processing',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Order Review',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Coupon Application',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Order Management',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Order Tracking',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Order Cancellation',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Return Requests',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Refund Processing',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Common Flows',
    type: LibraryItemType.FLOW,
    children: [
      {
        name: 'Customer Registration Flow',
        type: LibraryItemType.FLOW,
      },
      {
        name: 'Checkout Flow',
        type: LibraryItemType.FLOW,
      },
      {
        name: 'Payment Failure Recovery Flow',
        type: LibraryItemType.FLOW,
      },
      {
        name: 'Return & Refund Flow',
        type: LibraryItemType.FLOW,
      },
      {
        name: 'Customer Support Flow',
        type: LibraryItemType.FLOW,
      },
    ],
  },
];

const HEALTHCARE_TREE = [
  {
    name: 'Patient Management',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Patient Registration',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Medical History',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Appointment Booking',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Prescription Management',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Doctor Management',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Doctor Profile',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Availability Scheduling',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Consultation Notes',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Clinic Operations',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Queue Management',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Billing Integration',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Inventory (Medicines)',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Healthcare Workflows',
    type: LibraryItemType.FLOW,
    children: [
      {
        name: 'Appointment Booking Flow',
        type: LibraryItemType.FLOW,
      },
      {
        name: 'Telemedicine Consultation Flow',
        type: LibraryItemType.FLOW,
      },
      {
        name: 'Prescription Fulfillment Flow',
        type: LibraryItemType.FLOW,
      },
    ],
  },
];

const EDUCATION_TREE = [
  {
    name: 'Course Management',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Course Creation',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Lesson Organization',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Resource Library',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Course Enrollment',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Student Management',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Student Profile',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Progress Tracking',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Assignment Submission',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Grade Management',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Assessment',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Quiz Creation',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Quiz Administration',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Automatic Grading',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Educational Flows',
    type: LibraryItemType.FLOW,
    children: [
      {
        name: 'Course Enrollment Flow',
        type: LibraryItemType.FLOW,
      },
      {
        name: 'Assignment Completion Flow',
        type: LibraryItemType.FLOW,
      },
      {
        name: 'Quiz Taking Flow',
        type: LibraryItemType.FLOW,
      },
    ],
  },
];

const LOGISTICS_TREE = [
  {
    name: 'Delivery Management',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Order Pickup',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Route Optimization',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Driver Assignment',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Real-time Tracking',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Warehouse Management',
    type: LibraryItemType.FEATURE,
    children: [
      {
        name: 'Inventory Tracking',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Stock Management',
        type: LibraryItemType.FEATURE,
      },
      {
        name: 'Shipment Organization',
        type: LibraryItemType.FEATURE,
      },
    ],
  },
  {
    name: 'Logistics Workflows',
    type: LibraryItemType.FLOW,
    children: [
      {
        name: 'Order Fulfillment Flow',
        type: LibraryItemType.FLOW,
      },
      {
        name: 'Delivery Execution Flow',
        type: LibraryItemType.FLOW,
      },
      {
        name: 'Return Logistics Flow',
        type: LibraryItemType.FLOW,
      },
    ],
  },
];

interface TreeNode {
  name: string;
  type: LibraryItemType;
  children?: TreeNode[];
}

async function seedLibraryItems(
  ctx: SeedContext,
  libraries: { [key: string]: any },
  users: { [key: string]: any },
): Promise<{ [key: string]: any }> {
  console.log('\n=== Seeding Library Items ===');

  const libraryItems: { [key: string]: any } = {};

  const trees = [
    { lib: 'system', domain: 'E-Commerce', tree: ECOMMERCE_TREE },
    { lib: 'system', domain: 'Healthcare', tree: HEALTHCARE_TREE },
    { lib: 'system', domain: 'Education', tree: EDUCATION_TREE },
    { lib: 'system', domain: 'Logistics', tree: LOGISTICS_TREE },
  ];

  const createdBy = users['admin@example.com']._id;

  for (const { lib, domain, tree } of trees) {
    console.log(`Creating tree for: ${domain}`);
    await createTreeBranch(
      ctx,
      libraries[lib],
      tree,
      createdBy,
      null,
      domain,
      libraryItems,
    );
  }

  // Add Templates and GenerationRules to system library
  console.log('Creating Templates...');
  const templates = [
    {
      name: 'User Story Template',
      type: LibraryItemType.TEMPLATE,
      components: {
        sections: ['Title', 'Description', 'Acceptance Criteria'],
      },
      variables: { user: 'string', action: 'string', outcome: 'string' },
    },
    {
      name: 'Feature Specification Template',
      type: LibraryItemType.TEMPLATE,
      components: {
        sections: ['Overview', 'Requirements', 'Acceptance Criteria', 'Notes'],
      },
      variables: { feature: 'string', scope: 'string' },
    },
    {
      name: 'Flow Scenario Template',
      type: LibraryItemType.TEMPLATE,
      components: {
        sections: ['Precondition', 'Steps', 'Expected Result'],
      },
      variables: { actor: 'string', context: 'string' },
    },
  ];

  for (const tmpl of templates) {
    const key = `template-${tmpl.name}`;
    const existing = await ctx.libraryItemModel.findOne({
      libraryId: libraries['system']._id,
      name: tmpl.name,
      type: tmpl.type,
    });
    if (existing) {
      libraryItems[key] = existing;
      console.log(`✓ Template exists: ${tmpl.name}`);
      continue;
    }

    const item = await ctx.libraryItemModel.create({
      libraryId: libraries['system']._id,
      type: tmpl.type,
      name: tmpl.name,
      description: `Standard ${tmpl.name} for requirement generation`,
      components: tmpl.components,
      variables: tmpl.variables,
      status: LibraryItemStatus.PUBLISHED,
      version: 1,
      createdBy,
      updatedBy: createdBy,
    });
    libraryItems[key] = item;
    console.log(`✓ Created Template: ${tmpl.name}`);
  }

  // Add GenerationRules
  console.log('Creating GenerationRules...');
  const rules = [
    {
      name: 'Feature to User Story Rule',
      condition: { itemType: 'Feature' },
      action: { generateTemplate: 'User Story Template', fields: [] },
    },
    {
      name: 'Flow to Scenario Rule',
      condition: { itemType: 'Flow' },
      action: { generateTemplate: 'Flow Scenario Template', fields: [] },
    },
  ];

  for (const rule of rules) {
    const key = `rule-${rule.name}`;
    const existing = await ctx.libraryItemModel.findOne({
      libraryId: libraries['system']._id,
      name: rule.name,
      type: LibraryItemType.GENERATION_RULE,
    });
    if (existing) {
      libraryItems[key] = existing;
      console.log(`✓ Rule exists: ${rule.name}`);
      continue;
    }

    const item = await ctx.libraryItemModel.create({
      libraryId: libraries['system']._id,
      type: LibraryItemType.GENERATION_RULE,
      name: rule.name,
      condition: rule.condition,
      action: rule.action,
      status: LibraryItemStatus.PUBLISHED,
      version: 1,
      priority: 1,
      createdBy,
      updatedBy: createdBy,
    });
    libraryItems[key] = item;
    console.log(`✓ Created Rule: ${rule.name}`);
  }

  return libraryItems;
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
        description: `${node.name} for ${domain} domain`,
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

  // Create items in personal/company libraries for contribution testing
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
    const projects = await seedProjects(ctx, users, companies, businesses);
    await seedContributionTestData(ctx, libraries, libraryItems, users);

    // Report statistics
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
