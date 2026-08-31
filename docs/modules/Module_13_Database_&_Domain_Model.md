# Module 13 — Database & Domain Model

## 13.1 Objective

This module defines the core Domain Model and Database structure for the MVP.

The approved technology stack is:

- Frontend: React + TypeScript
- Backend: NestJS + TypeScript
- Database: MongoDB

The data model is designed around the product's core concepts:

```text
User
  ↓
Subscription / Company
  ↓
Project
  ↓
Sections
  ↓
Requirements
  ↓
Library Selections
  ↓
Snapshots
  ↓
Rendered Output
```

The Library is a separate reusable knowledge domain:

```text
System Library
Company Library
      ↓
Library Items
      ↓
Recursive Parent / Children
      ↓
Versions + Content
```

## 13.2 Core Entities

The MVP needs the following main entities:

- User
- Plan
- Subscription
- Company
- Company Member
- Project
- Project Member
- Project Section
- Requirement
- Requirement Library Selection
- Requirement Custom Content
- Requirement Rendered Output
- Library
- Library Item
- Library Item Content
- Library Item Version
- Contribution

## 13.3 User

Represents any person using the system.

```text
User
├── _id
├── name
├── email
├── password
├── status
└── timestamps
```

A User can be:

- Individual Subscriber
- Company Member

We do not need a complex User Type system in the MVP.

## 13.4 Plan

Represents a subscription plan.

```text
Plan
├── _id
├── name
├── price
├── billingCycle
├── limits
└── status
```

Possible plans:

- Free
- Basic
- Professional
- Company

The exact plans and limits will be defined later in the Pricing/Billing module.

## 13.5 Subscription

Connects a User/Account with a Plan.

```text
Subscription
├── _id
├── userId
├── planId
├── status
├── startsAt
├── endsAt
└── timestamps
```

Billing details should remain separated from the core Project and Library domain.

## 13.6 Company

Represents a Company account.

```text
Company
├── _id
├── name
├── description
├── ownerUserId
└── timestamps
```

Important:

`ownerUserId` does NOT mean that we introduce a separate Company Admin role.

It only identifies the Company/Account owner.

## 13.7 Company Member

Connects Users to Companies.

```text
CompanyMember
├── _id
├── companyId
├── userId
├── joinedAt
└── status
```

Example:

```text
Company
├── Ahmed
├── Mohamed
├── Ali
└── Sara
```

There is no mandatory Company Admin role in the MVP.

## 13.8 Project

A Project is the main container for Requirements.

```text
Project
├── _id
├── companyId (nullable)
├── ownerUserId
├── name
├── description
├── clientName
├── projectType
├── status
├── brief
└── timestamps
```

### Individual Project

```text
companyId = null
ownerUserId = User
```

### Company Project

```text
companyId = Company
ownerUserId = Creator
```

The Project belongs to the Company from a business perspective.

## 13.9 Project Brief

For the MVP, the Project Brief can be embedded inside the Project document.

Suggested structure:

```text
brief
├── overview
├── businessProblem
├── objective
├── targetUsers
└── notes
```

This avoids unnecessary collections for simple project-level data.

## 13.10 Project Member

Connects Users to Projects.

```text
ProjectMember
├── _id
├── projectId
├── userId
├── invitedBy
├── joinedAt
└── status
```

Important business rule:

A user must already be a Company Member before becoming a member of a Company Project.

```text
Company
  ↓
Company Member
  ↓
Project Member
```

## 13.11 Project Section

Organizes Requirements inside a Project.

```text
ProjectSection
├── _id
├── projectId
├── name
├── displayOrder
└── timestamps
```

Structure:

```text
Project
└── Sections
    └── Requirements
```

## 13.12 Requirement

The Requirement is one of the most important entities.

```text
Requirement
├── _id
├── projectId
├── sectionId (nullable)
├── createdBy
├── requirementNumber
├── title
├── actor
├── action
├── goal
├── status
├── displayOrder
└── timestamps
```

Example:

```text
US-001
Customer Login
```

## 13.13 Requirement Number

Requirement numbers are Project-specific.

Example:

```text
Project A
US-001
US-002
US-003

Project B
US-001
US-002
```

The business rule is:

```text
(projectId + requirementNumber)
```

must be unique.

Reordering Requirements must NOT change their IDs or numbers.

## 13.14 Requirement Library Selection

Stores what the BA selected from the Library.

Conceptually:

```text
RequirementLibrarySelection
├── requirementId
├── libraryItemId
├── libraryItemVersionId
├── selectionOrder
└── snapshot
```

A selection should preserve enough information to reproduce the Requirement even if the Library changes later.

## 13.15 Requirement Library Snapshot

The Requirement must preserve a snapshot of the Library content used at creation/update time.

Example:

```text
Authentication
→ Login
→ Email & Password
→ Invalid Credentials
```

The snapshot can contain:

```text
snapshot
├── path
├── itemId
├── versionId
├── name
├── type
└── content
```

## 13.16 Why Snapshot?

Suppose the Library currently contains:

```text
Invalid Credentials
Version 1
Expected Result:
Display an error message.
```

A Requirement uses Version 1.

Later, the Library changes to:

```text
Invalid Credentials
Version 2
Expected Result:
Display a generic security-safe error message.
```

The old Requirement must remain based on Version 1.

Therefore:

```text
Library Update
      ↓
New Version
      ↓
Old Requirement remains unchanged
```

## 13.17 Requirement Custom Content

The BA can add content that does not come from the Library.

```text
RequirementCustomContent
├── requirementId
├── type
├── content
├── source
├── action
└── displayOrder
```

Possible types:

- businessRule
- behavior
- expectedResult
- acceptanceCriteria

Possible actions:

- additional
- override

Custom content belongs to the Requirement.

It does NOT automatically become part of the Library.

## 13.18 Requirement Rendered Output

The Requirement stores its generated output.

```text
RequirementRenderedOutput
├── requirementId
├── userStory
├── acceptanceCriteria
├── rendererVersion
└── timestamps
```

Example:

```text
Requirement
    ↓
Rendering Engine
    ↓
User Story
+
Acceptance Criteria
```

## 13.19 Renderer Version

The Rendering Engine may evolve.

Example:

```text
Renderer v1
Renderer v2
Renderer v3
```

The rendered output stores the Renderer Version used.

Example:

```text
US-001
rendererVersion = 1.0
```

This helps preserve historical output and makes future migrations possible.

## 13.20 Library

Represents either a System Library or Company Library.

```text
Library
├── _id
├── type
├── companyId (nullable)
├── name
├── status
└── timestamps
```

Types:

- system
- company

Example:

```text
System Library
companyId = null
Company Library
companyId = Company._id
```

## 13.21 Library Item

A Library Item represents a Node in the Library Tree.

```text
LibraryItem
├── _id
├── libraryId
├── parentId (nullable)
├── type
├── name
├── description
├── status
├── createdBy
├── currentVersionId
└── timestamps
```

The parentId creates the recursive hierarchy.

## 13.22 Recursive Library Structure

Example:

```text
Authentication
parentId = null

Login
parentId = Authentication._id

Email & Password
parentId = Login._id

Invalid Credentials
parentId = Email & Password._id
```

This allows unlimited levels:

```text
Node
└── Child
    └── Child
        └── Child
            └── ...
```

We should NOT hard-code a fixed number of levels.

## 13.23 Library Item Content

Stores the content associated with a Library Item.

```text
LibraryItemContent
├── libraryItemId
├── type
├── content
└── displayOrder
```

Possible types:

- businessRule
- behavior
- expectedResult
- acceptanceCriteria

This keeps the Library flexible without adding many columns.

## 13.24 Library Item Version

Every meaningful Library update can create a new version.

```text
LibraryItemVersion
├── libraryItemId
├── version
├── name
├── description
├── contentSnapshot
├── createdBy
└── timestamps
```

Example:

```text
Invalid Credentials
├── v1
└── v2
```

## 13.25 Contribution

Represents a contribution to the Library.

```text
Contribution
├── _id
├── userId
├── companyId (nullable)
├── libraryItemId
├── type
├── points
├── status
└── timestamps
```

Flow:

```text
User
 ↓
Create Library Content
 ↓
Publish
 ↓
Contribution
 ↓
Points
```

Important:

Library usage does NOT consume Points.

## 13.26 Points Business Rule

The BA does NOT lose Points when selecting or using Requirements/Library Items.

Incorrect:

```text
Select Requirement
 ↓
- Points
```

Correct:

```text
Select Requirement
 ↓
No Points Deduction
```

Points are related to contribution/publishing if the contribution rewards system is enabled.

## 13.27 Plan Limits

Plans can have limits such as:

```text
Plan
├── Projects Limit
├── Members Limit
├── Storage Limit
├── Export Limit
└── Library Contribution Limit
```

Exact numbers are intentionally postponed to the Pricing/Billing module.

## 13.28 MongoDB Design Philosophy

Because the approved database is MongoDB, we should use a hybrid document approach:

### Embed when:

- Data belongs tightly to one parent.
- Data is small.
- It is normally read together.

Examples:

- Project.brief
- Requirement.renderedOutput
- Requirement.customContent
- Requirement.snapshot

### Reference when:

- Data is shared.
- Data can grow independently.
- Data requires independent querying.
- Data is recursive.

Examples:

- User
- Company
- Project
- ProjectMember
- Library
- LibraryItem
- LibraryItemVersion

## 13.29 MongoDB Library Structure

The Library should NOT store the entire tree in one giant document.

Instead:

```text
Library
  ↓
LibraryItem
  ↓
parentId
  ↓
LibraryItem
  ↓
parentId
  ↓
...
```

This makes it easier to:

- Search
- Add Nodes
- Update Nodes
- Move Nodes
- Version Nodes
- Load only the required children

## 13.30 MongoDB Requirement Structure

A Requirement can be modeled as a document containing its project reference and embedded data:

```json
Requirement
{
  _id,
  projectId,
  sectionId,
  requirementNumber,
  title,
  actor,
  action,
  goal,
  status,
  displayOrder,

  librarySelections: [
    {
      libraryItemId,
      libraryItemVersionId,
      pathSnapshot,
      snapshot
    }
  ],

  customContent: [
    {
      type,
      content,
      source,
      action,
      displayOrder
    }
  ],

  renderedOutput: {
    userStory,
    acceptanceCriteria,
    rendererVersion
  },

  createdBy,
  timestamps
}
```

This is a good fit for MongoDB because the Requirement is normally loaded as one logical unit.

## 13.31 MongoDB Project Structure

A Project can contain its simple brief as an embedded object:

```json
Project
{
  _id,
  companyId,
  ownerUserId,
  name,
  description,
  clientName,
  projectType,
  status,

  brief: {
    overview,
    businessProblem,
    objective,
    targetUsers,
    notes
  },

  timestamps
}
```

Sections and Requirements remain separate collections because they can grow independently.

## 13.32 Domain Relationships

```text
User / Company
User
 ↓
CompanyMember
 ↓
Company
```

```text
Company / Project
Company
 ↓
Projects
```

```text
Project / Requirements
Project
 ↓
Sections
 ↓
Requirements
```

```text
Requirement / Library
Requirement
 ↓
Library Selections
 ↓
Library Item
 ↓
Snapshot
```

```text
Library
Library
 ↓
Library Items
 ↓
parentId
 ↓
Children
```

## 13.33 Complete Domain Map

```text
                         USER
                           │
             ┌─────────────┼─────────────┐
             ↓             ↓             ↓
       Subscription    Company       Projects
                           │
                           ↓
                    Company Members
                           │
                           ↓
                        PROJECT
                           │
             ┌─────────────┼─────────────┐
             ↓             ↓             ↓
          Members       Sections       Brief
                           │
                           ↓
                     REQUIREMENTS
                           │
        ┌──────────────────┼──────────────────┐
        ↓                  ↓                  ↓
     Context          Library Selection    Custom Content
                            │
                            ↓
                         Snapshot
                            │
                            ↓
                    Rendering Engine
                            │
                            ↓
                    Rendered Output
```

## 13.34 Library Domain Map

```text
                     LIBRARY
                    /                          /                   SYSTEM LIBRARY   COMPANY LIBRARY
                 │               │
                 │               │
                 └───────┬───────┘
                         ↓
                  LIBRARY ITEMS
                         │
                     parentId
                         │
                         ↓
                  Recursive Tree
                         │
              ┌──────────┴──────────┐
              ↓                     ↓
           Content              Versions
```

## 13.35 Core Business Rules

- Individual Projects can have companyId = null.
- Company Projects belong to a Company.
- A Company Member must belong to the Company before joining its Projects.
- There is no required Company Admin role.
- Requirement numbers are unique within a Project.
- Reordering does not change Requirement IDs or numbers.
- Library Items support unlimited recursive depth.
- A Library Item can have multiple children.
- A Requirement can select multiple Library Items.
- Requirement selections preserve Library snapshots.
- Library updates do not modify historical Requirement snapshots.
