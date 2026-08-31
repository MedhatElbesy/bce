from pathlib import Path

content = r"""# Module 20 — Data Model & MongoDB Schema Design

## 20.1 Objective

Define the core Domain Model and MongoDB Collections for the platform.

The main architecture is:

```text
User
 │
 ├──────────────┐
 │              │
 ↓              ↓
Company       Individual
 │
 ├── Members
 │
 ├── Company Library
 │
 └── Projects
        │
        └── Requirements
                │
                ├── Versions
                ├── Snapshots
                └── Exports

System side:

System Library
      │
      └── Library Items
              │
              └── Recursive Children
20.2 Main Collections

Initial MongoDB collections:

users
companies
company_members

libraries
library_items
library_item_versions

projects

requirements
requirement_versions

exports

subscriptions
plans

Additional collections may be introduced if required by later modules.

20.3 User

The User represents a person using the platform.

Example:

{
  "_id": "user_id",
  "name": "Mohamed",
  "email": "mohamed@example.com",
  "passwordHash": "...",
  "status": "active",
  "createdAt": "...",
  "updatedAt": "..."
}
20.4 Company

A Company represents a company subscription and its members.

Example:

{
  "_id": "company_id",
  "name": "ABC Company",
  "ownerId": "user_id",
  "status": "active",
  "createdAt": "...",
  "updatedAt": "..."
}

Important:

There is no separate Company Admin role as a required business role.

The Company has an owner, but the system does not require a complex Company Admin permission hierarchy.

20.5 Company Members

A separate membership relation connects Users to Companies.

Example:

{
  "_id": "membership_id",
  "companyId": "company_id",
  "userId": "user_id",
  "joinedAt": "..."
}

Relationship:

Company
   │
   └── Members
20.6 Company Membership Rule

A User must be a Member of the Company to perform Company-level actions.

Example:

Company A
 ├── Ahmed
 ├── Mohamed
 └── Ali

Mohamed can access Company A resources because he is a Member.

If Mohamed is not a member of Company B:

Mohamed
   ↓
Company B
   ↓
Access Denied
20.7 Library

The platform has two primary Library types:

System Library
Company Library

System Library example:

{
  "_id": "library_id",
  "type": "system",
  "name": "System Library",
  "ownerId": null,
  "companyId": null,
  "status": "active"
}

Company Library example:

{
  "_id": "library_id",
  "type": "company",
  "name": "ABC Company Library",
  "companyId": "company_id",
  "status": "active"
}
20.8 Library Item

A Library Item is the core node in the recursive Library tree.

Example:

{
  "_id": "item_id",
  "libraryId": "library_id",
  "parentId": null,
  "type": "feature",
  "name": "Authentication",
  "displayOrder": 1,
  "status": "published",
  "createdBy": "user_id",
  "createdAt": "...",
  "updatedAt": "..."
}

Child example:

{
  "_id": "item_id",
  "libraryId": "library_id",
  "parentId": "authentication_id",
  "type": "flow",
  "name": "Login",
  "displayOrder": 1
}
20.9 Recursive Library

Example:

Authentication
     │
     ├── Login
     │    ├── Email & Password
     │    │       ├── Valid Credentials
     │    │       └── Invalid Credentials
     │    │
     │    └── Social Login
     │
     └── Registration

All nodes can live in the same library_items collection.

The hierarchy is determined primarily by:

parentId
20.10 Important Library Index

The main children lookup is:

libraryId + parentId

Recommended MongoDB index:

{ libraryId: 1, parentId: 1 }

This supports efficient recursive selection and lazy loading.

20.11 Library Item Version

Library Items can have versions.

Collection:

library_item_versions

Example:

{
  "_id": "version_id",
  "libraryItemId": "item_id",
  "version": 2,
  "content": {
    "userStoryFragment": "...",
    "acceptanceCriteria": [],
    "businessRules": []
  },
  "createdBy": "user_id",
  "createdAt": "..."
}
20.12 Project

A Project belongs automatically to its relevant Owner.

Individual:

User
 ↓
Project

Company:

Company
 ↓
Project

Example:

{
  "_id": "project_id",
  "name": "Restaurant SaaS",
  "ownerType": "company",
  "ownerId": "company_id",
  "createdBy": "user_id",
  "status": "active"
}
20.13 Requirement

Requirements are connected to Projects.

Project
   ↓
Requirement

Example:

{
  "_id": "requirement_id",
  "projectId": "project_id",
  "createdBy": "user_id",
  "title": "User Login",
  "status": "in_progress",
  "currentVersion": 3,
  "createdAt": "...",
  "updatedAt": "..."
}
20.14 Requirement Version

Every meaningful Requirement version is stored independently.

Example:

{
  "_id": "requirement_version_id",
  "requirementId": "requirement_id",
  "version": 3,
  "librarySelections": [],
  "generatedContent": {},
  "customContent": {},
  "acceptanceCriteria": [],
  "businessRules": [],
  "createdBy": "user_id",
  "createdAt": "..."
}
20.15 Library Snapshot

A Requirement Version stores the selected Library references as snapshots.

Example:

{
  "libraryItemId": "login_id",
  "libraryVersionId": "login_v4",
  "path": [
    "Authentication",
    "Login",
    "Email & Password"
  ]
}

This prevents existing Requirements from unexpectedly changing when the Library is updated.

20.16 Export

Exports are connected to a Requirement Version.

Requirement
   ↓
Version
   ↓
Export

Example:

{
  "_id": "export_id",
  "requirementId": "requirement_id",
  "requirementVersionId": "version_id",
  "format": "pdf",
  "createdBy": "user_id",
  "createdAt": "..."
}
20.17 Subscription

The product uses a Subscription-based business model.

Subscriptions can belong to:

Individual User
Company

Example:

{
  "_id": "subscription_id",
  "ownerType": "company",
  "ownerId": "company_id",
  "planId": "plan_id",
  "status": "active",
  "startedAt": "...",
  "expiresAt": "..."
}

Important:

Subscription
YES

Points system
NO

Requirements do not consume Points.

20.18 Plans

Plans define platform limits.

Example:

Plan
├── maxProjects
├── maxRequirements
├── maxMembers
├── maxLibraryItems
└── ...

The exact limits will be defined in the Subscription/Billing modules.

20.19 Individual vs Company

The architecture supports both account models.

Individual:

User
 ↓
Subscription
 ↓
Projects
 ↓
Requirements

Company:

Company
 ↓
Subscription
 ↓
Members
 ↓
Projects
 ↓
Requirements
20.20 Access Model
Individual Subscriber

The Individual can access their own resources and the Libraries available to them.

Company Subscriber

Company Members can access Company resources according to the agreed ownership/membership rules.

Core rule:

User
 ↓
Must be Company Member
 ↓
Can access Company resources
20.21 Member Ownership Rules

The system keeps the Company permission model simple.

A Member can modify their own resources.

Example:

Member
 ↓
Own Resource
 ↓
Can Edit

If a User is invited and becomes a Company Member:

Company
 ↓
Invite Mohamed
 ↓
Mohamed becomes Member
 ↓
Mohamed can access Company resources available to Members
20.22 Company Library Publishing

There is no required Company Admin role for publishing.

Any Company Member can publish Company Library content according to the Company Library rules.

Company Member
      ↓
Create / Edit
      ↓
Publish
20.23 System Dashboard

The platform has a dedicated System Dashboard.

System Dashboard
├── Users
├── Companies
├── Subscriptions
├── System Library
├── Plans
├── Usage
└── Platform Statistics

This is separate from Company and Project dashboards.

20.24 Company Dashboard

The Company has its own Dashboard.

Company Dashboard
├── Projects
├── Requirements
├── Company Library
├── Members
├── Usage
└── Subscription
20.25 Project Dashboard

Each Project can have a dedicated Dashboard.

Project Dashboard
├── Requirements
├── Status Overview
├── Recent Activity
├── Library Usage
└── Exported Documents
20.26 Recommended Collection Structure
users
companies
company_members

libraries
library_items
library_item_versions

projects

requirements
requirement_versions

exports

subscriptions
plans
20.27 Relationship Overview
User
 │
 ├── CompanyMembership ──→ Company
 │                              │
 │                              ├── Company Library
 │                              │       └── Library Items
 │                              │
 │                              └── Projects
 │                                      └── Requirements
 │                                              └── Versions
 │
 └── Individual Projects

System side:

System
 │
 ├── System Library
 │      └── Library Items
 │              └── Versions
 │
 ├── Users
 ├── Companies
 ├── Plans
 └── Subscriptions
20.28 Module 20 Final Decisions
Database:
MongoDB

ODM:
Mongoose

Library:
Recursive

Hierarchy:
parentId

Library Loading:
Lazy Loading

Library History:
Versioning

Requirement History:
Versioning

Requirement Library Reference:
Snapshot

Requirement Ownership:
User / Company Project

Company Membership:
Explicit Membership

Company Admin Role:
NOT required

Company Member Permissions:
Simple ownership-based rules

Company Publishing:
Any Member can publish

Subscription:
YES

Points:
NO

System Dashboard:
YES

Company Dashboard:
YES

Project Dashboard:
YES
20.29 Module 20 Summary

The Domain Model is now centered around:

Users
   ↓
Companies / Individuals
   ↓
Libraries
   ↓
Recursive Library Items
   ↓
Projects
   ↓
Requirements
   ↓
Requirement Versions
   ↓
Exports

The next module should define the actual Library Management and Publishing rules before implementing the NestJS APIs.
"""

path = Path("/mnt/data/module_20_data_model_mongodb_schema_design.md")
path.write_text(content, encoding="utf-8")
print(path)
