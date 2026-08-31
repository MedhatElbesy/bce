# Module 11 — Project & Requirement Management

## 11.1 Objective

The Project & Requirement Management module manages the complete project lifecycle after the BA starts a new client project.

The BA can:

- Create a Project
- Define the Project Brief
- Create and manage Requirements
- Organize Requirements into Sections
- Search and filter Requirements
- Edit, duplicate, delete, and reorder Requirements
- Manage Project Members
- Export the complete Project Document

The Project is the main container for all Requirements and generated User Stories.

---

## 11.2 Project Creation

The BA can create a new Project using:

```text
+ New Project
```

The Project creation form contains:

### Required
- Project Name

### Optional
- Project Description
- Client Name
- Business
- Project Type

After creation:

```text
New Project
    ↓
Project Information
    ↓
Project Brief
    ↓
Requirements
```

## 11.3 Project Brief

Each Project can contain a Project Brief that provides overall business context.

Suggested fields:

```text
Project Brief

Project Overview:
____________________________

Business Problem:
____________________________

Project Objective:
____________________________

Target Users:
____________________________

Additional Notes:
____________________________
```

The Project Brief describes the Project as a whole and is different from an individual Requirement.

## 11.4 Project Structure

The Project structure is:

```text
Project
│
├── Project Information
│
├── Project Brief
│
├── Sections
│   └── Requirements
│
└── Project Output
```

Example:

```text
Restaurant Management System

Brief
    ↓
Requirements
    ├── Authentication
    ├── User Management
    ├── Orders
    ├── Payments
    ├── Inventory
    └── Reports
```

## 11.5 Project Ownership

### Individual Subscriber

If the BA is an Individual:

```text
User
└── Project
```

The Project belongs to the Individual user.

### Company Subscriber

If the BA works under a Company:

```text
Company
└── Project
```

The Project automatically belongs to the Company.

The Project is not treated as a personal Project owned only by the member who created it.

Example:

```text
Company
└── Project
    └── Created By: Mohamed
```

## 11.6 Company Members

There is no separate Company Admin role.

A Company consists of Members.

Example:

```text
Company
├── Ahmed
├── Mohamed
├── Ali
└── Sara
```

Company members can work on Projects according to the Project access they have.

## 11.7 Project Access

A Project can have:

```text
Project
│
├── Owner
│
└── Members
```

A member can work on a Project when:

- The Project belongs to the Company.
- The member is already a member of that Company.
- The member has been added or invited to the Project when Project-level access is required.

A member invited to a Project can work on it.

## 11.8 Project Member Invitation

Inside a Project:

```text
Members

Ahmed
Mohamed
Ali

[ + Invite Member ]
```

Only existing Company Members can be invited to a Company Project.

Example:

```text
Company Members
    ↓
Project Invitation
    ↓
Project Member
```

A user who is not a member of the Company cannot be directly added to the Company's Project.

## 11.9 Requirements List

Each Project contains a Requirements list.

Example:

```text
#    Requirement       Status
US-001  User Login      Draft
US-002  User Registration  Completed
US-003  Payment         Draft
US-004  Order Creation  Completed
```

The list provides a high-level overview of the Project Requirements.

## 11.10 Requirement Numbering

Requirements receive an automatic Project-specific identifier.

Example:

```text
US-001
US-002
US-003
US-004
```

The numbering belongs to the Project.

A different Project starts its own numbering:

```text
Project A
US-001
US-002

Project B
US-001
US-002
```

Reordering Requirements does not change their IDs.

## 11.11 Requirement Title

Every Requirement has a Title.

Example:

```text
US-001
Customer Login
```

The BA can enter the Title manually.

The system may also suggest a Title based on the selected Library nodes.

Example:

```text
Authentication
→ Login
→ Email & Password
```

Suggested Title:

```text
Customer Login
```

The BA can modify the suggested Title.

## 11.12 Create Requirement

Inside the Project:

```text
Requirements
    ↓
+ Add Requirement
```

This opens the Requirement Builder.

The Requirement Builder contains:

```text
Project Context
+
Library Selection
+
Custom Content
+
Live Preview
```

The detailed Requirement Builder and Rendering logic are defined in Module 9 and Module 10.

## 11.13 Edit Requirement

The BA can open an existing Requirement and return to the Requirement Builder.

The BA can modify:

- Title
- Actor
- Action
- Goal
- Library Selection
- Custom Content
- Business Rules
- Behaviors
- Expected Results
- Acceptance Criteria

The Rendered User Story updates based on the new Structured Requirement.

## 11.14 Duplicate Requirement

The BA can duplicate an existing Requirement.

Example:

```text
US-001 Customer Login
        ↓
     Duplicate
        ↓
US-002 Admin Login
```

The duplicated Requirement can preserve:

- Library Selection
- Library Snapshot
- Custom Content
- Rendering configuration

The BA can then change project-specific information such as the Actor.

Example:

```text
Customer
    ↓
Admin
```

## 11.15 Delete Requirement

The BA can delete a Requirement.

The system should require confirmation:

```text
Are you sure you want to delete US-004?

[Cancel] [Delete]
```

For the backend implementation, Soft Delete is recommended so the system can support restoration and auditing later.

## 11.16 Search Requirements

The Project provides Requirement Search.

Example:

```text
Search Requirements
[________________________]
```

Searching:

```text
login
```

may return:

```text
US-001 Customer Login
US-008 Admin Login
US-019 Social Login
```

## 11.17 Requirement Filters

The MVP can provide basic filters.

Recommended MVP filters:

- Status
- Created By

Additional filters can be added later.

## 11.18 Requirement Status

The MVP uses two Requirement statuses:

- Draft
- Completed

### Draft

The Requirement is still being created or edited.

### Completed

The BA has finished the Requirement and considers it ready for use/export.

There is no mandatory:

- Pending Approval
- Admin Review
- Approved by Admin

workflow.

The Project owner or authorized member can continue working without an administrative approval step.

## 11.19 Completing a Requirement

When the BA selects:

```text
Complete Requirement
```

the system validates the required Requirement data.

Example:

```text
Actor ✓
Action ✓
Goal ✓
```

If valid:

```text
Draft
  ↓
Completed
```

If required information is missing, the system displays a validation message.

Example:

```text
Please provide a Goal.
```

## 11.20 Library Selection Is Not Mandatory

A Requirement does not have to use the Library.

The BA can create a completely manual Requirement using:

- Actor
- Action
- Goal
- Custom Content

Example:

```text
Actor:
Company Manager

Action:
View company performance dashboard

Goal:
Monitor business performance
```

The Library is an accelerator and reusable knowledge source, not a mandatory Requirement source.

## 11.21 Requirement Sections

Requirements can be organized into Sections.

Example:

```text
Project
│
├── Authentication
│   ├── US-001 Login
│   ├── US-002 Registration
│   └── US-003 Forgot Password
│
├── Products
│   ├── US-004 Product List
│   └── US-005 Product Details
│
└── Payment
    ├── US-006 Credit Card
    └── US-007 Cash Payment
```

Sections provide organization without introducing a complex hierarchy such as:

- Epic
- Feature
- Sub-feature
- Story
- Sub-story

The MVP keeps the hierarchy simple:

```text
Section
    ↓
Requirement
```

## 11.22 Section Management

The BA can:

- Create a Section
- Rename a Section
- Reorder Sections
- Move Requirements between Sections
- Delete a Section

Deleting a Section should not automatically delete its Requirements unless the user explicitly confirms that behavior.

## 11.23 Requirement Reordering

The BA can reorder Requirements using Drag & Drop.

Example:

```text
1. Authentication
2. Products
3. Cart
4. Payment
5. Orders
```

The BA moves Payment before Cart:

```text
1. Authentication
2. Products
3. Payment
4. Cart
5. Orders
```

The Requirement ID does not change.

Only the display order changes.

Example:

```text
US-004
display_order = 3
```

## 11.24 Project Dashboard

Each Project should provide a simple Dashboard.

Example:

```text
Restaurant Management System

Requirements: 24
Completed:    18
Draft:         6
Sections:       5

[+ Add Requirement]
```

The Dashboard gives the BA a quick overview of the Project.

## 11.25 Project Output

The Project Output is generated from:

- Project Brief
- Sections
- Requirements
- Rendered User Stories
- Acceptance Criteria

Example:

```text
Restaurant Management System

1. Authentication

   US-001 Customer Login
   US-002 Registration
   US-003 Forgot Password

2. Orders

   US-004 Create Order
   US-005 Update Order

3. Payment

   US-006 Credit Card Payment
   US-007 Cash Payment
```

## 11.26 Project Export

The BA can export the complete Project.

The export can contain:

- Project Brief
- Sections
- All Requirements
- User Stories
- Acceptance Criteria

The result is a complete Project Document.

Possible export formats can include:

- Markdown
- PDF
- DOCX

The exact formats can be finalized during the technical implementation phase.

## 11.27 Project Management Flow

The complete Project Management flow is:

```text
Create Project
      ↓
Project Brief
      ↓
Create Section
      ↓
Add Requirement
      ↓
Requirement Builder
      ↓
Library Selection
      +
Custom Content
      ↓
Rendering Engine
      ↓
User Story
      +
Acceptance Criteria
      ↓
Save
      ↓
Project Requirements
      ↓
Organize
      ↓
Search / Filter / Edit
      ↓
Complete Project
      ↓
Export
```

## 11.28 Module 11 MVP Scope

- Project
- Create Project
- Edit Project
- Project Brief
- Project Ownership
- Project Members
- Invite Existing Company Members
- Requirements
- Create Requirement
- Edit Requirement
- Delete Requirement
- Duplicate Requirement
- Search Requirements
- Basic Filtering
- Requirement Status
- Reorder Requirements
- Sections
- Output
- Project Dashboard
- Project Preview
- Project Export

## 11.29 Core Business Rules

- Individual subscribers own their Projects.
- Company subscriber Projects automatically belong to the Company.
- There is no separate Company Admin role.
- Company Members can work on Projects they have access to.
- A Project invitation can only target an existing Company Member.
- Requirement IDs are unique within the Project.
- Reordering does not change Requirement IDs.
- Requirements can exist without Library selections.
- Library selections are stored as snapshots inside Requirements.
- Custom Content can be added to any Requirement.
- Custom Content does not automatically enter the Library.
- A Requirement can be duplicated.
- Requirements can be grouped into simple Sections.
- Requirement status is limited to Draft and Completed in the MVP.
- There is no mandatory Admin Review workflow.
- Project Export combines the Project Brief, Sections, Requirements, User Stories, and Acceptance Criteria.

## 11.30 Module 11 Final Architecture

```text
                    PROJECT
                       │
        ┌──────────────┼──────────────┐
        ↓              ↓              ↓
 Project Info      Project Brief    Members
                       │
                       ↓
                    Sections
                       │
                       ↓
                 Requirements
                       │
        ┌──────────────┼──────────────┐
        ↓              ↓              ↓
     Context       Library          Custom
                    Selection        Content
        │              │              │
        └──────────────┼──────────────┘
                       ↓
                Rendering Engine
                       ↓
                User Story
                       +
             Acceptance Criteria
                       ↓
                 Project Output
                       ↓
                    Export
```

## 11.31 Module 11 Conclusion

Module 11 completes the Project-level management layer.

The product now supports the complete flow from:

```text
Client Project
    ↓
Project Brief
    ↓
Requirements
    ↓
Library Selection
    ↓
Custom Requirements
    ↓
Rendering
    ↓
User Stories
    ↓
Acceptance Criteria
    ↓
Complete Project Document
```

The next major module should focus on Library Management & Publishing, because the Library is the core reusable knowledge asset that powers the entire Requirement Builder.
