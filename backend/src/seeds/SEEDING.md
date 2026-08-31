# Database Seeding Guide

## Overview

Business Analysis Platform includes a comprehensive, realistic seed dataset for development and testing.

Seed dataset contains:
- 6 users (1 system admin, 5 regular users)
- 4 companies with realistic business domains
- 6 businesses across companies
- 11 libraries (1 System, 4 Company, 6 Personal)
- 91+ library items across 4 domains (E-Commerce, Healthcare, Education, Logistics)
- Realistic hierarchical tree structure for each domain
- 3 templates + 2 generation rules for Module 65 Requirement Builder
- 4 projects (2 personal, 2 company)
- Contribution test data for workflow validation

## Running the Seed

### Prerequisites

1. Ensure MongoDB is running:
   ```bash
   # Option 1: Docker (if configured)
   docker-compose up -d mongo

   # Option 2: Local MongoDB
   mongod
   ```

2. Set environment variable (optional, defaults to development DB):
   ```bash
   export MONGODB_URI="mongodb://localhost:27017/business_analysis_dev"
   ```

### Seeding Command

```bash
# From backend directory
cd backend
npm run seed
```

### Idempotent Seeding

Running the seed multiple times is safe. Script:
- Checks for existing records before creating
- Uses deterministic identifiers to avoid duplicates
- Reports existing records on re-runs

```bash
# First run: Creates all data
npm run seed

# Second run: Detects existing data, creates nothing new
npm run seed
# Output: "✓ [Entity type] exists: [name]" for each existing record
```

## Dataset Structure

### Users

| Email | Name | Role |
|-------|------|------|
| admin@example.com | System Admin | System Administrator |
| alice@example.com | Alice Johnson | Regular User |
| bob@example.com | Bob Smith | Regular User |
| carol@example.com | Carol Davis | Regular User |
| dave@example.com | Dave Wilson | Regular User |
| emma@example.com | Emma Brown | Regular User |

All users have password: `password123`

### Companies & Businesses

| Company | Business | Domain |
|---------|----------|--------|
| TechFlow Inc | Web Platform | E-Commerce |
| TechFlow Inc | Mobile App | E-Commerce |
| HealthPlus Solutions | Clinic Management | Healthcare |
| HealthPlus Solutions | Telemedicine | Healthcare |
| EduLearn Systems | Learning Management | Education |
| EduLearn Systems | Analytics | Education |
| FastLogistics | (root level) | Logistics |

### Library Hierarchy

System Library contains realistic hierarchical trees:

#### E-Commerce Domain
```
Authentication
├── User Registration
├── Email Login
├── Social Login
├── Two-Factor Authentication
└── Password Reset

Product Catalog
├── Product Search
├── Advanced Filtering
├── Category Navigation
├── Product Details Page
└── Product Reviews

Shopping Cart
├── Add to Cart
├── Update Quantity
├── Remove from Cart
├── Cart Persistence
└── Wishlist Management

Checkout
├── Address Selection
├── Shipping Options
├── Payment Processing
├── Order Review
└── Coupon Application

Order Management
├── Order Tracking
├── Order Cancellation
├── Return Requests
└── Refund Processing

Common Flows
├── Customer Registration Flow
├── Checkout Flow
├── Payment Failure Recovery Flow
├── Return & Refund Flow
└── Customer Support Flow
```

Similarly structured trees exist for:
- **Healthcare**: Patient Management, Doctor Management, Clinic Operations, Healthcare Workflows
- **Education**: Course Management, Student Management, Assessment, Educational Flows
- **Logistics**: Delivery Management, Warehouse Management, Logistics Workflows

### Library Items

Total: 91+ items distributed across types:

| Type | Count | Purpose |
|------|-------|---------|
| Feature | 67 | Reusable capabilities |
| Flow | 19 | Reusable business/user flows |
| Template | 3 | User Story, Feature, Flow templates |
| GenerationRule | 2 | Feature→UserStory, Flow→Scenario rules |

### Templates

Templates compatible with Module 65 Requirement Builder:

1. **User Story Template**
   - Sections: Title, Description, Acceptance Criteria
   - Variables: user, action, outcome

2. **Feature Specification Template**
   - Sections: Overview, Requirements, Acceptance Criteria, Notes
   - Variables: feature, scope

3. **Flow Scenario Template**
   - Sections: Precondition, Steps, Expected Result
   - Variables: actor, context

### Generation Rules

Rules for Module 65 deterministic rendering:

1. **Feature to User Story Rule**
   - Condition: itemType = Feature
   - Action: Generate User Story Template

2. **Flow to Scenario Rule**
   - Condition: itemType = Flow
   - Action: Generate Flow Scenario Template

### Projects

| Project | Type | Owner | Status |
|---------|------|-------|--------|
| E-Commerce Platform Redesign | Personal | alice@example.com | Active |
| Clinic Management System | Personal | bob@example.com | Active |
| Web Platform Modernization | Company | TechFlow Inc | Active |
| Clinic Platform Upgrade | Company | HealthPlus Solutions | Active |

### Contribution Test Data

Items available for contribution testing:

1. **Advanced Search Feature** (Personal Library - alice)
   - Type: Feature
   - Status: Draft
   - Can be submitted to System Library

2. **User Onboarding Flow** (Personal Library - alice)
   - Type: Flow
   - Status: Draft
   - Can be submitted to System Library

3. **Payment Reconciliation** (Company Library - techflow)
   - Type: Feature
   - Status: Draft
   - Can be submitted to System Library

**Note**: Templates and GenerationRules are auto-rejected by Contribution MVP (Feature/Flow only)

## Testing the Seed

### Smoke Test

Verify seed created correct data:

```bash
# Check document counts
npm run seed  # Last output shows counts

# Expected output:
# Users:              6
# Companies:          4
# Businesses:         6
# Libraries:          11
# Library Items:      91
#   - Features:       67
#   - Flows:          19
#   - Templates:      3
#   - Rules:          2
# Projects:           4
# Requirements:       0
```

### Manual Testing

1. **Login & Library Access**
   - Log in as different users
   - Verify personal libraries exist
   - Navigate system/company libraries

2. **Module 65 - Requirement Builder**
   - Create requirement
   - Select Feature/Flow from system library
   - Select Template
   - Verify generation rules apply correctly

3. **Module 70 - Contributions**
   - Log in as alice@example.com
   - Navigate Personal Library
   - Submit "Advanced Search Feature" contribution
   - Log in as admin@example.com (system admin)
   - Review pending contributions
   - Approve/Reject

## Resetting the Database

To reset and re-seed:

```bash
# Delete development database (MongoDB shell)
# WARNING: Only for development!
mongo
> use business_analysis_dev
> db.dropDatabase()
> exit

# Re-run seed
npm run seed
```

## Extending the Seed

To add more data:

1. Edit `src/seeds/seed-database.ts`
2. Add new tree nodes to DOMAIN_TREE constants
3. Add new users/companies/projects in seedX() functions
4. Use deterministic seeding pattern (check for existing before create)
5. Run `npm run seed`

Example: Adding E-Commerce domain items

```typescript
const ECOMMERCE_TREE = [
  {
    name: 'New Category',
    type: LibraryItemType.FEATURE,
    children: [
      { name: 'Sub-item', type: LibraryItemType.FEATURE },
    ],
  },
];
```

## Architecture Notes

Seed script:
- Connects directly to MongoDB using Mongoose schemas
- Uses same schemas as production code (source of truth)
- Deterministic: checks for existing records by email/name
- Idempotent: safe to run multiple times
- No modifications to production schemas
- No side effects beyond data insertion

## Troubleshooting

**MongoDB Connection Error**
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
Solution: Start MongoDB service

**Duplicate Key Error on First Run**
```
E11000 duplicate key error
```
Solution: Database partially seeded; re-run seed or reset database

**Missing Import Error**
```
Cannot find module '@/...'
```
Solution: Ensure `tsconfig-paths/register` is loaded (see npm script)
