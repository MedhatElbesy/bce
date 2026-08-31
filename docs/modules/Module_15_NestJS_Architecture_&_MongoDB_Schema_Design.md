module15 = r"""# Module 15 — NestJS Architecture & MongoDB Schema Design

15.1 Objective

Define the technical architecture for the approved stack:

Frontend
React + TypeScript

Backend
NestJS + TypeScript

Database
MongoDB

The MVP architecture is a Modular Monolith.

15.2 High-Level Architecture
                    React
                 TypeScript
                     │
                     │ REST API
                     ↓
              NestJS Modular
                 Monolith
                     │
        ┌────────────┼────────────┐
        ↓            ↓            ↓
      Domain      Rendering    Dashboard
      Modules       Engine       APIs
        │
        ↓
      MongoDB
15.3 NestJS Modules
src/
├── auth/
├── users/
├── subscriptions/
├── companies/
├── projects/
├── requirements/
├── libraries/
├── rendering/
├── contributions/
├── dashboard/
└── exports/
15.4 Auth Module

Responsibilities:

Register
Login
Logout
Refresh Token
Password Management
Authentication Guards
15.5 Users Module

Responsibilities:

User Profile
User Settings
User Status
15.6 Subscription Module

Responsibilities:

Plans
Subscriptions
Plan Limits
Subscription Status

Plan limits can include:

Projects Limit
Members Limit
Storage Limit
Export Limit
Library Contribution Limit

Exact limits are defined later in the Pricing/Billing module.

15.7 Companies Module

Responsibilities:

Create Company
Company Members
Invitations
Join Company
Leave Company

There is no required:

Company Admin Role

Company ownership is represented by:

ownerUserId

Membership is represented separately.

15.8 Projects Module

Responsibilities:

Create Project
Update Project
Delete Project
Project Members
Sections
Project Access
Project Brief
15.9 Requirements Module

Responsibilities:

Create Requirement
Update Requirement
Delete Requirement
Reorder Requirements
Library Selections
Custom Content
Requirement Snapshot
Requirement Status
15.10 Libraries Module

Responsibilities:

System Library
Company Library
Library Items
Recursive Children
Versions
Publishing

Core structure:

Library
 ↓
Library Item
 ↓
parentId
 ↓
Children
 ↓
Children
 ↓
...
15.11 Rendering Module

The MVP Rendering Engine is deterministic.

Structured Requirement
        ↓
Rendering Rules / Templates
        ↓
User Story
        +
Acceptance Criteria

AI is not part of the MVP.

AI will be introduced in Phase 2.

15.12 Contributions Module

Responsibilities:

Create Contribution
Publish
Contribution History
Points

Library usage does not consume Points.

15.13 Dashboard Module

The Dashboard module provides:

System Dashboard
Company Dashboard
Individual Dashboard
System Dashboard
Users
Companies
Subscriptions
Plans
System Library
Contributions
Points
Platform Statistics
Company Dashboard
Projects
Members
Company Library
Requirements
Contributions
Individual Dashboard
My Projects
My Requirements
System Library
Subscription
15.14 Export Module

Responsibilities:

Generate Export
Prepare Rendered Requirement
Return File

The user can download the rendered file after rendering.

15.15 MongoDB Collections

Initial collections:

users
plans
subscriptions

companies
company_members
company_invitations

projects
project_members
project_sections

requirements

libraries
library_items
library_item_versions

contributions

Not every domain object must be a separate collection.

Small, tightly coupled data can be embedded.

15.16 MongoDB Design Philosophy
Embed when:
Data belongs tightly to one parent.
Data is small.
Data is normally read together.

Examples:

Project.brief
Requirement.renderedOutput
Requirement.customContent
Requirement.librarySelections snapshots
Reference when:
Data is shared.
Data can grow independently.
Data requires independent queries.
Data is recursive.

Examples:

User
Company
Project
ProjectMember
Library
LibraryItem
LibraryItemVersion
15.17 Requirement Document

Suggested MongoDB document:

{
  "_id": "requirement-id",
  "projectId": "project-id",
  "sectionId": "section-id",
  "requirementNumber": "US-001",

  "title": "Customer Login",
  "actor": "Customer",
  "action": "login",
  "goal": "access the system",

  "status": "draft",
  "displayOrder": 1,

  "librarySelections": [
    {
      "libraryItemId": "login-id",
      "libraryItemVersionId": "version-id",

      "pathSnapshot": [
        "Authentication",
        "Login",
        "Email & Password"
      ],

      "snapshot": {
        "name": "Email & Password",
        "type": "scenario",
        "content": []
      }
    }
  ],

  "customContent": [],

  "renderedOutput": {
    "userStory": "...",
    "acceptanceCriteria": [],
    "rendererVersion": "1.0"
  },

  "createdBy": "user-id",

  "createdAt": "...",
  "updatedAt": "..."
}
15.18 Library Document
{
  "_id": "library-id",
  "type": "system",
  "companyId": null,
  "name": "System Library",
  "status": "active"
}

Company Library:

{
  "_id": "library-id",
  "type": "company",
  "companyId": "company-id",
  "name": "Company Library",
  "status": "active"
}
15.19 Library Item Document
{
  "_id": "item-id",
  "libraryId": "library-id",
  "parentId": null,
  "type": "feature",
  "name": "Authentication",
  "description": "...",
  "status": "published",
  "currentVersionId": "version-id",
  "createdBy": "user-id",
  "createdAt": "...",
  "updatedAt": "..."
}

Child item:

{
  "_id": "login-id",
  "libraryId": "library-id",
  "parentId": "item-id",
  "type": "flow",
  "name": "Login"
}
15.20 Recursive Library Structure

The Library must support unlimited levels.

Example:

Authentication
 └── Login
      └── Email & Password
           └── Invalid Credentials
                └── ...

The recursive relationship is represented using:

parentId

We should NOT create fixed fields such as:

featureId
flowId
subFlowId
scenarioId

because the product is fundamentally based on:

Select
 → Select
   → Select
     → ...
15.21 Library Item Content

Suggested structure:

LibraryItemContent
├── libraryItemId
├── type
├── content
└── displayOrder

Possible types:

businessRule
behavior
expectedResult
acceptanceCriteria
15.22 Library Item Version

Suggested structure:

LibraryItemVersion
├── libraryItemId
├── version
├── name
├── description
├── contentSnapshot
├── createdBy
└── timestamps

Example:

Invalid Credentials
├── v1
└── v2
15.23 Why Versions?

If the Library changes:

Version 1
     ↓
Version 2

Existing Requirements must continue using their historical Snapshot.

Library Version 2
       ↓
New Requirements

Library Version 1 Snapshot
       ↓
Existing Requirements

This prevents Library updates from unexpectedly changing old project documentation.

15.24 Project Document

Suggested structure:

{
  "_id": "project-id",
  "companyId": null,
  "ownerUserId": "user-id",

  "name": "Example Project",
  "description": "...",
  "clientName": "...",
  "projectType": "...",
  "status": "active",

  "brief": {
    "overview": "...",
    "businessProblem": "...",
    "objective": "...",
    "targetUsers": [],
    "notes": "..."
  },

  "createdAt": "...",
  "updatedAt": "..."
}

For a Company Project:

companyId = Company._id

For an Individual Project:

companyId = null
15.25 Access Model
Individual Subscriber

Can access:

System Library
My Projects
My Requirements
Company Member

Can access:

System Library
Company Library
Company Projects according to membership

Company Members do not require individual permission levels in the MVP.

A Member can modify their own content.

If another Member is explicitly added/invited to a Project, that Member receives access to that Project according to the Project membership rules.

Any Company Member can publish.

15.26 Company Library Ownership

A Company Library Item belongs to the Company even if a specific Member created it.

Company
   ↓
Company Library
   ↓
Library Item
   ↑
Created By Member

The creator is stored as createdBy, but ownership remains with the Company.

15.27 System Library Ownership

System Library Items belong to the platform/system.

System Library
   ↓
Library Items

They are not Company-owned.

15.28 NestJS Layering

Recommended application flow:

Controller
    ↓
Service
    ↓
Repository / Data Access
    ↓
MongoDB

Example:

RequirementController
        ↓
RequirementService
        ↓
RequirementRepository
        ↓
MongoDB

Business rules should not be placed directly inside Controllers.

15.29 React Architecture

Suggested frontend structure:

src/
├── app/
├── components/
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── companies/
│   ├── projects/
│   ├── requirements/
│   ├── library/
│   └── subscriptions/
│
├── pages/
├── services/
├── hooks/
├── stores/
├── types/
└── utils/
15.30 Requirement Builder Frontend

The Requirement Builder is a dedicated feature.

Requirement Builder
├── Selection Tree
├── Selected Items
├── Custom Content
├── Live Preview
└── Save

Suggested state:

RequirementBuilderState
├── project
├── title
├── selections[]
├── customContent[]
├── generatedUserStory
└── acceptanceCriteria[]
15.31 Client Renderer + Server Renderer

The MVP can use both:

React Client Renderer
        ↓
Instant Preview

and:

NestJS Server Renderer
        ↓
Persisted Output

Both must use the same deterministic rendering rules.

15.32 System Dashboard Technical Structure

Suggested frontend:

features/dashboard/system/
├── overview/
├── users/
├── companies/
├── subscriptions/
├── plans/
├── system-library/
├── contributions/
└── statistics/

Suggested backend:

dashboard/
├── dashboard.controller.ts
├── dashboard.service.ts
└── dto/

The System Dashboard has platform-level access and is separate from Company-level membership.

15.33 Initial MongoDB Indexes
Users
{ email: 1 } unique
Company Members
{ companyId: 1, userId: 1 } unique
Project Members
{ projectId: 1, userId: 1 } unique
Project Sections
{ projectId: 1, displayOrder: 1 }
Requirements
{ projectId: 1, requirementNumber: 1 } unique
{ projectId: 1, displayOrder: 1 }
{ projectId: 1, status: 1 }
Library Items
{ libraryId: 1, parentId: 1, displayOrder: 1 }
{ libraryId: 1, status: 1 }
{ libraryId: 1, type: 1 }

Search indexes can be added later based on the selected MongoDB search strategy.

15.34 Why Modular Monolith for MVP?

We intentionally do NOT start with Microservices.

MVP:

React
   ↓
NestJS Modular Monolith
   ↓
MongoDB

Advantages:

Faster development
Easier debugging
Lower infrastructure complexity
Easier transactions/workflows
Clear module boundaries
Can be extracted into services later

Possible future services:

Rendering Service
Export Service
Library Service
Notification Service

But these are not required for the MVP.

15.35 Module 15 Final Architecture
                         React
                           │
                           │ REST
                           ↓
                    NestJS Application
                           │
        ┌──────────────────┼──────────────────┐
        ↓                  ↓                  ↓
      Auth             Projects          Libraries
        │                  │                  │
        ↓                  ↓                  ↓
   Subscriptions      Requirements       Rendering
        │                  │                  │
        └──────────────────┼──────────────────┘
                           ↓
                        MongoDB
                           │
                    ┌──────┴──────┐
                    ↓             ↓
                System         Company
                Library        Library
15.36 Module 15 Final Decisions

The official MVP technical decisions are:

Frontend:
React + TypeScript

Backend:
NestJS + TypeScript

Database:
MongoDB

Architecture:
Modular Monolith

API:
REST

Rendering:
Deterministic / Template-Based

AI:
Phase 2

Library:
Recursive Tree using parentId

Requirement:
Embedded selections + snapshots + custom content + rendered output

System Dashboard:
Included in MVP

The system's central technical flow is:

Library
   ↓
Recursive Selection
   ↓
Requirement Builder
   ↓
Client-Side Live Render
   ↓
NestJS Validation
   ↓
Library Snapshot
   ↓
Server Rendering
   ↓
MongoDB
   ↓
Export

"""

base = Path("/mnt/data")
p14 = base / "module_14_api_and_application_flow.md"
p15 = base / "module_15_nestjs_mongodb_architecture.md"
p14.write_text(module14, encoding="utf-8")
p15.write_text(module15, encoding="utf-8")
print(p14)
print(p15)
