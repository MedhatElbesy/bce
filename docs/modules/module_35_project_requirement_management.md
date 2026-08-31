module35 = """# Module 35 — Project & Requirement Management

35.1 Objective

Define how Projects and their Requirements are managed after Requirements are generated from the Library.

Core structure:

Company
   ↓
Project
   ↓
Requirements
   ↓
Requirement Details
35.2 Project Structure
Company
├── Project A
│   ├── Requirements
│   ├── Library Usage
│   └── Activity
│
├── Project B
│   └── Requirements
│
└── Project C
    └── Requirements
35.3 Project Information

A Project contains:

Name
Description
Code
Status
Owner
Company
Created By
Created At
Updated At

Example:

E-Commerce Platform

Code:
ECOM

Status:
Active
35.4 Project Status

MVP statuses:

Draft
Active
Archived

Flow:

Draft
 ↓
Active
 ↓
Archived
35.5 Requirement Organization

Inside a Project:

Requirements
│
├── Authentication
│   ├── Login
│   ├── Registration
│   └── Password Reset
│
├── Products
│   ├── Product List
│   └── Product Details
│
└── Orders
    ├── Create Order
    └── Cancel Order

This introduces Requirement Groups.

35.6 Requirement Groups

The BA can organize Requirements into Groups:

Authentication
Products
Orders
Payments
Notifications
35.7 Group Hierarchy

Possible structure:

Authentication
├── Login
├── Registration
└── Password
    ├── Reset
    └── Change

For MVP, keep Group hierarchy limited to avoid unnecessary UI complexity.

35.8 Requirement List

Project Requirements list:

REQ-0001  User Login
REQ-0002  User Registration
REQ-0003  Password Reset
REQ-0004  Product Search

Display:

Status
Priority
Group
Created By
Updated At
35.9 Requirement Details

Example:

┌──────────────────────────────────────┐
│ REQ-0001 — User Login               │
├──────────────────────────────────────┤
│ Status: Published                    │
│ Priority: High                       │
│                                      │
│ User Story                           │
│ As a user...                         │
│                                      │
│ Acceptance Criteria                  │
│ AC-01 ...                            │
│ AC-02 ...                            │
│                                      │
│ Library: Authentication              │
│ Version: 3                           │
└──────────────────────────────────────┘
35.10 Requirement Metadata

Store:

Requirement ID
Title
Status
Priority
Group
Project
Library Item
Library Version
Created By
Updated By
Created At
Updated At
35.11 Search

The BA can search Requirements.

Example:

login

Results:

REQ-0001 User Login
REQ-0017 Admin Login
REQ-0032 Social Login
35.12 Filters

Supported filters:

Status
Priority
Group
Created By
Library Item
35.13 Sorting

Supported sorting:

Created Date
Updated Date
Priority
Requirement Number
Title
35.14 Requirement Numbering

Each Project has its own Requirement sequence.

Example:

Project A
REQ-0001
REQ-0002
REQ-0003

Project B
REQ-0001
REQ-0002

The Requirement Number is unique within the Project.

35.15 Requirement Priority

Supported values:

Low
Medium
High
Critical
35.16 Bulk Actions

The BA can select multiple Requirements:

☑ REQ-001
☑ REQ-002
☑ REQ-003

Available actions:

Change Status
Change Priority
Move Group
Archive
35.17 Requirement History

Track important events:

Requirement Created
Requirement Updated
Priority Changed
Status Changed
Moved To Group
Published
Archived

Example:

REQ-0001

10:30 — Created by Ahmed
10:42 — Priority changed to High
11:15 — User Story updated
11:30 — Published
35.18 Audit Trail

History should be structured data:

action
actor
timestamp
oldValue
newValue

Example:

{
  "action": "priority_changed",
  "actorId": "...",
  "oldValue": "medium",
  "newValue": "high"
}
35.19 Requirement Versioning

Separate:

Library Version

from:

Requirement Version

Example:

Library:
Authentication v3

Requirement:
REQ-0001 v5
35.20 Version Snapshot

A Requirement Version can store:

Title
Description
User Story
Acceptance Criteria
Priority
Configuration Snapshot
35.21 Restore Version

Version restore is proposed for Phase 2.

MVP:

Version History

can be recorded without implementing full restore.

35.22 Duplicate Requirement

The BA can duplicate an existing Requirement.

Example:

REQ-0001 User Login
        ↓
Duplicate
        ↓
REQ-0007 Admin Login

The duplicate is a new Requirement.

35.23 Requirement Dependencies

Future dependency management:

REQ-001
User Registration
      ↓
REQ-002
User Login

Advanced dependency management is:

Phase 2
35.24 Requirement Tags

Requirements can have Tags:

Authentication
Security
MVP
Backend
Frontend

Example:

REQ-0001
Tags:
[Authentication] [Security] [MVP]
35.25 Tag Search

The BA can search or filter by Tag.

Example:

tag:authentication
35.26 Project Dashboard

The Project Dashboard provides a summary:

┌──────────────────────────────────────────┐
│ E-Commerce Platform                      │
├──────────────────────────────────────────┤
│                                          │
│ Requirements      128                    │
│ Draft              23                    │
│ Published          97                    │
│ Archived            8                    │
│                                          │
│ High Priority      31                    │
│ Critical            7                    │
│                                          │
├──────────────────────────────────────────┤
│ Recent Requirements                      │
│                                          │
│ REQ-0128 Payment                         │
│ REQ-0127 Product Search                  │
│ REQ-0126 User Login                      │
└──────────────────────────────────────────┘
35.27 Project Statistics

Dashboard metrics:

Total Requirements
Draft Requirements
Published Requirements
Archived Requirements
Critical Requirements
High Priority Requirements
35.28 Recent Activity

Example:

Recent Activity

Medhat created REQ-0128
Ahmed published REQ-0127
Sara changed priority of REQ-0126
35.29 Project Navigation

Suggested navigation:

Project
├── Overview
├── Requirements
├── Groups
├── Library
└── Activity
35.30 Project Library

From inside a Project:

Project
 ↓
Library

The BA sees available Library Items according to:

System Library
Company Library
Permissions
35.31 Requirement Creation Flow
Project
 ↓
Requirements
 ↓
Create
 ↓
Select Library Item
 ↓
Configure
 ↓
Generate
 ↓
Preview
 ↓
Edit
 ↓
Save
35.32 Requirement Update Flow
Open Requirement
 ↓
Edit
 ↓
Validate
 ↓
Create New Version
 ↓
Save
35.33 Authorization

Every Project/Requirement request must validate:

Authenticated User
        ↓
Company Membership
        ↓
Project Access
        ↓
Permission
35.34 Project Permissions

Initial permissions:

Project View
Project Edit
Requirement Create
Requirement Edit
Requirement Publish
Requirement Archive

Detailed RBAC will be handled by the Authorization module.

35.35 NestJS Structure
ProjectsModule
├── ProjectsController
├── ProjectsService
├── ProjectRepository
├── ProjectStatsService
└── DTOs

RequirementsModule
├── RequirementsController
├── RequirementsService
├── RequirementRepository
├── RequirementVersionService
├── RequirementHistoryService
└── DTOs
35.36 Suggested APIs
POST   /projects
GET    /projects
GET    /projects/:projectId
PATCH  /projects/:projectId

GET    /projects/:projectId/requirements
POST   /projects/:projectId/requirements
GET    /projects/:projectId/requirements/:requirementId
PATCH  /projects/:projectId/requirements/:requirementId

GET    /projects/:projectId/requirements/:requirementId/history
GET    /projects/:projectId/requirements/:requirementId/versions

POST   /projects/:projectId/requirements/:requirementId/duplicate
POST   /projects/:projectId/requirements/:requirementId/archive
35.37 Final Decisions
Project Management:
YES

Project Dashboard:
YES

Requirements inside Project:
YES

Requirement Groups:
YES

Nested Groups:
LIMITED — MVP

Search:
YES

Filters:
YES

Sorting:
YES

Bulk Actions:
YES

Requirement History:
YES

Audit Trail:
YES

Requirement Versioning:
YES

Version Restore:
NO — Phase 2

Duplicate Requirement:
YES

Requirement Dependencies:
NO — Phase 2

Tags:
YES

Project Statistics:
YES

Recent Activity:
YES

Project Library:
YES

System Library:
YES

Company Library:
YES

AI:
NO — Phase 2
35.38 Complete Architecture
                         Company
                            │
                            ↓
                         Project
                            │
          ┌─────────────────┼─────────────────┐
          ↓                 ↓                 ↓
       Overview        Requirements        Library
          │                 │
          ↓                 ↓
      Statistics         Groups
          │                 │
          ↓                 ↓
      Activity        Requirement
                            │
                 ┌──────────┼──────────┐
                 ↓          ↓          ↓
              Content    History    Versions
                 │
                 ↓
          Configuration Snapshot
                 │
                 ↓
            Library Reference
Module 35 Summary

Module 35 turns Requirements from generated content into a complete Project management experience.

The BA can:

Create
Edit
Search
Filter
Sort
Group
Tag
Publish
Archive
Duplicate
Track History

The Project Dashboard provides visibility into the Project and its Requirements.

Next Module

Module 36 — System Dashboard & Company Dashboard

This module will define:

System Admin Dashboard
        ↓
System Metrics
        ↓
Companies
        ↓
Users
        ↓
Subscriptions
        ↓
System Library
        ↓
Activity
        ↓
System Health

and:

Company Dashboard
        ↓
Businesses
        ↓
Projects
        ↓
Requirements
        ↓
Company Library
        ↓
Team Activity

"""

base = Path("/mnt/data")
p34 = base / "module_34_user_story_acceptance_criteria_template_engine.md"
p35 = base / "module_35_project_requirement_management.md"
p34.write_text(module34, encoding="utf-8")
p35.write_text(module35, encoding="utf-8")
print(p34)
print(p35)
