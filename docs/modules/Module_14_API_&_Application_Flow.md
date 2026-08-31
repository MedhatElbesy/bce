from pathlib import Path

module14 = r"""# Module 14 — API & Application Flow

## 14.1 Objective

Define how the React frontend, NestJS backend, MongoDB database, Library, Requirement Builder, Rendering Engine, and Dashboards communicate.

Approved stack:

- React + TypeScript
- NestJS + TypeScript
- MongoDB

The MVP uses a REST API and a NestJS Modular Monolith.

---

## 14.2 Authentication Flow

Core flows:

```text
Register
Login
Logout
Refresh Token
Password Management
14.3 Company Flow
Create Company
      ↓
Invite Member
      ↓
Accept Invitation
      ↓
Company Membership

Business rules:

A Company contains Members.
There is no mandatory Company Admin role.
Any Company Member can publish.
A user must be a Company Member before joining a Company Project.
14.4 Project Flow
Create Project
      ↓
Project Brief
      ↓
Add Project Members
      ↓
Create Sections
      ↓
Create Requirements

Individual Project:

companyId = null
ownerUserId = User

Company Project:

companyId = Company
ownerUserId = Creator
14.5 Library Flow

The Library is the core reusable knowledge base.

System Library
Company Library
      ↓
Library Items
      ↓
Parent / Children

The Library supports unlimited recursive levels.

Example:

Authentication
 └── Login
      └── Email & Password
           └── Invalid Credentials

The frontend should load children on demand instead of loading the complete Library tree.

Example:

GET /libraries/system/items

Then:

GET /libraries/items/{itemId}/children

This supports large Libraries and improves performance.

14.6 Requirement Builder Flow

The Requirement Builder is the core user experience.

Project
   ↓
New Requirement
   ↓
Select Library
   ↓
Select Feature
   ↓
Select Flow
   ↓
Select Sub-Flow
   ↓
Select Scenario
   ↓
Add Custom Content
   ↓
Live Render
   ↓
Save

The selection process is intentionally recursive:

Select
  ↓
Select Child
  ↓
Select Child
  ↓
Select Child
  ↓
...
14.7 Client-Side Rendering

The MVP supports instant preview on the frontend.

User Action
    ↓
React State
    ↓
Client Rendering Engine
    ↓
Live Preview

The frontend should not make a backend request for every selection.

The user can continue building the Requirement locally and see the result immediately.

14.8 Save Requirement Flow

When the user saves:

React
  ↓
POST /requirements
  ↓
NestJS
  ↓
Validate Request
  ↓
Verify Project Access
  ↓
Verify Library Access
  ↓
Create Library Snapshot
  ↓
Render Requirement
  ↓
Save MongoDB

The backend becomes the source of truth for the persisted Requirement.

14.9 Rendering Flow

The MVP uses a deterministic, template/rule-based Rendering Engine.

Structured Requirement
        ↓
Rendering Rules
        ↓
User Story
        +
Acceptance Criteria

The frontend can render the preview locally.

The backend renders again when saving to ensure the persisted output follows the same rules.

Client Renderer
       +
Server Renderer
       ↓
Same Rendering Rules

AI is postponed to Phase 2.

14.10 System Dashboard

The System Dashboard is part of the MVP.

It is for platform-level administration and monitoring.

System Dashboard
├── Users
├── Companies
├── Subscriptions
├── Plans
├── System Library
├── Contributions
├── Points
├── Published Content
└── Platform Statistics

Example:

System Dashboard

Users                 1,245
Companies                86
Active Subscriptions    742
System Library          538 Items
Contributions             12
Published Items          421

The System Dashboard is NOT a Company Admin dashboard.

14.11 System Library Management

From the System Dashboard:

System Dashboard
      ↓
System Library
      ↓
Features
      ↓
Flows
      ↓
Sub-Flows
      ↓
Scenarios

The System Library represents the platform's reusable knowledge base.

14.12 Contributions

Company and individual users can contribute/publish Library content according to the approved business rules.

Flow:

Create Library Content
        ↓
Publish
        ↓
Contribution
        ↓
Points

System Dashboard can monitor Contributions and Published Content.

14.13 Points

Using Library items or Requirements does NOT consume Points.

Correct:

Select Requirement
      ↓
No Point Deduction

Contribution/publishing may generate Points.

Contribution / Publishing
      ↓
Points
14.14 Company Dashboard
Company Dashboard
├── Projects
├── Members
├── Company Library
├── Requirements
└── Contributions
14.15 Individual Dashboard
Individual Dashboard
├── My Projects
├── My Requirements
├── System Library
└── Subscription
14.16 API Structure

Base path:

/api/v1

Core API groups:

/api/v1/auth
/api/v1/users
/api/v1/companies
/api/v1/subscriptions
/api/v1/projects
/api/v1/sections
/api/v1/requirements
/api/v1/libraries
/api/v1/library-items
/api/v1/contributions
/api/v1/dashboard
/api/v1/exports
14.17 Example Requirement APIs
POST   /api/v1/requirements
GET    /api/v1/requirements/{id}
PUT    /api/v1/requirements/{id}
DELETE /api/v1/requirements/{id}
14.18 Example Library APIs
GET  /api/v1/libraries
GET  /api/v1/libraries/{id}/items
GET  /api/v1/library-items/{id}/children

POST /api/v1/library-items
PUT  /api/v1/library-items/{id}

POST /api/v1/library-items/{id}/publish
14.19 Example Project APIs
POST   /api/v1/projects
GET    /api/v1/projects
GET    /api/v1/projects/{id}
PUT    /api/v1/projects/{id}
DELETE /api/v1/projects/{id}
14.20 Example Dashboard APIs

System:

GET /api/v1/dashboard/system

Company:

GET /api/v1/dashboard/company

Individual:

GET /api/v1/dashboard/me
14.21 Export Flow

Export is the final step after rendering.

Requirement
      ↓
Rendered Output
      ↓
Export
      ↓
Generated File

The user can download the rendered file.

The MVP does not require an additional review/approval workflow before export.

14.22 React Application Flow
React
│
├── Auth
├── Dashboard
│   ├── System Dashboard
│   ├── Company Dashboard
│   └── Individual Dashboard
│
├── Projects
├── Requirement Builder
├── Library Explorer
├── Subscription
└── Export
14.23 Requirement Builder State

Suggested client state:

RequirementBuilderState
├── project
├── title
├── selections[]
├── customContent[]
├── generatedUserStory
└── acceptanceCriteria[]

The state is updated locally during the selection process.

14.24 Application Architecture
React
   ↓
REST API
   ↓
NestJS Modular Monolith
   ↓
MongoDB

The MVP intentionally avoids Microservices.

This reduces development and operational complexity while keeping NestJS modules separated enough for future extraction.

14.25 Module 14 Final Flow
User
 ↓
React
 ↓
Select Library Item
 ↓
Select Child
 ↓
Select Child
 ↓
Live Render
 ↓
Complete Requirement
 ↓
Save
 ↓
NestJS
 ↓
Validate
 ↓
Create Snapshot
 ↓
Render
 ↓
MongoDB
 ↓
Export

The AI layer is postponed to Phase 2.
"""
