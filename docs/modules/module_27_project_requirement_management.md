# Module 27 — Project & Requirement Management

## 27.1 Objective

Define how Projects and Requirements are organized and managed.

The Project is the main container for the BA's work, while Requirements live inside Projects.

```text
Project
  ↓
Requirements
  ↓
Library Selection
  ↓
Templates + Rules
  ↓
Requirement Engine
  ↓
Rendering
  ↓
Export
```

---

## 27.2 Project Concept

A Project represents a software project.

Example:

```text
E-Commerce Platform
│
├── Authentication
├── Product Management
├── Shopping Cart
├── Checkout
├── Payment
├── Orders
└── Notifications
```

Each functional area can contain one or more Requirements.

---

## 27.3 Project Ownership

A Project automatically belongs to the current context.

### Individual Context

```text
Project
   ↓
User / Owner
```

### Company Context

```text
Project
   ↓
Company
```

The backend determines the ownership based on the context in which the Project is created.

---

## 27.4 Project Context

A user can work in:

```text
Individual Context
```

or:

```text
Company Context
```

Example:

```text
User
│
├── Personal Projects
│
└── Company
     │
     ├── Project A
     ├── Project B
     └── Project C
```

---

## 27.5 Project Structure

Initial Project structure:

```text
Project
├── id
├── ownerType
├── ownerId
├── name
├── description
├── status
├── createdBy
├── createdAt
└── updatedAt
```

`ownerType` can be:

```text
individual
company
```

---

## 27.6 Project Status

The MVP uses:

```text
active
archived
```

No complex Project lifecycle is required initially.

---

## 27.7 Requirements Inside Projects

A Project contains Requirements:

```text
Project
│
├── Requirement 1
├── Requirement 2
├── Requirement 3
└── Requirement 4
```

Example:

```text
E-Commerce Platform
│
├── User Registration
├── User Login
├── Product Search
├── Add To Cart
└── Checkout
```

---

## 27.8 Requirement Ownership

A Requirement belongs to a Project.

```text
Requirement
     ↓
Project
     ↓
User / Company
```

The Project therefore determines the Requirement's ownership context.

---

## 27.9 Requirement Structure

Initial Requirement structure:

```text
Requirement
├── id
├── projectId
├── title
├── description
├── status
├── version
├── createdBy
├── updatedBy
├── createdAt
└── updatedAt
```

---

## 27.10 Requirement Status

Requirement Status is separate from Project Status.

Initial statuses:

```text
draft
completed
archived
```

Important:

`completed` does **not** mean `approved`.

There is no Approval Workflow in the MVP.

---

## 27.11 Draft

While a Requirement is being built:

```text
status = draft
```

The user can save it and continue later.

Example:

```text
Project
│
├── Login          completed
├── Registration   completed
├── Checkout       draft
└── Payment        draft
```

---

## 27.12 Completing a Requirement

When the user selects:

```text
Complete Requirement
```

the system performs:

```text
Draft
 ↓
Validate
 ↓
Generate Final Requirement
 ↓
Create Snapshot
 ↓
completed
```

After completion, the Requirement can be exported.

---

## 27.13 Completed Does Not Mean Locked

A completed Requirement is not permanently locked.

The user can edit it.

Instead of modifying the old version:

```text
v1
 ↓
Edit
 ↓
v2
```

Versioning is used instead of permanent locking.

---

## 27.14 Requirement Versioning

Example:

```text
Login Requirement

v1
v2
v3
```

Each version represents a different state of the Requirement.

---

## 27.15 Version Snapshot

Each Requirement Version stores a snapshot of the information needed to reproduce that version.

```text
Requirement v3
│
├── Library Snapshot
├── Template Snapshot
├── Rule Snapshot
├── Selection Snapshot
└── Generated Content
```

This prevents future Library or Template changes from modifying historical Requirements.

---

## 27.16 Current Version

The Requirement has a current version.

Example:

```text
Requirement
currentVersion = 4
```

Versions:

```text
v1
v2
v3
v4 ← current
```

---

## 27.17 Version History

Users can view:

```text
Version History

v4 — Current
v3
v2
v1
```

Version metadata can include:

```text
Created By
Created At
Changes
```

---

## 27.18 Restore Version

A previous version can be restored.

Example:

```text
Current = v4

Restore v2
```

Do not delete v4.

Instead create:

```text
v5
```

based on v2.

```text
v1
v2
v3
v4
v5 ← restored from v2
```

---

## 27.19 Requirement Search

Projects may contain many Requirements, so Search is required.

Example:

```text
Search: login
```

Results:

```text
User Login
Admin Login
Social Login
Login With OTP
```

---

## 27.20 Requirement Filters

Initial filters:

```text
Status
Created By
Updated By
Date
```

Additional filters can be added later.

---

## 27.21 Project Dashboard

Each Project has a Dashboard.

Example:

```text
E-Commerce Platform

Requirements: 42

Completed: 30
Draft: 12
```

The Dashboard can also show:

```text
Recent Requirements
Recently Updated
```

---

## 27.22 Project Dashboard Structure

```text
┌──────────────────────────────────────────────┐
│ E-Commerce Platform                          │
│                                              │
│ Requirements: 42                            │
│                                              │
│ Completed     Draft      Archived            │
│    30           12           0               │
│                                              │
│ Recent Requirements                          │
│                                              │
│ User Login                     Updated 2h ago │
│ Checkout                       Updated 4h ago │
│ Payment                        Updated 1d ago │
└──────────────────────────────────────────────┘
```

---

## 27.23 Requirement Details Page

A Requirement has a Details page containing:

```text
Title
Status
Version
Created By
Last Updated
```

It also provides:

```text
Preview
Version History
Export
```

---

## 27.24 Project → Requirement → Export

The relationship is:

```text
Project
   ↓
Requirement
   ↓
Requirement Version
   ↓
Render
   ↓
Export
```

Every Export is therefore associated with a specific Requirement Version.

---

## 27.25 Requirement + Library

A Requirement stores its selected Library Items.

Example:

```text
Authentication
 └── Login
      ├── Email
      ├── Password
      └── Remember Me
```

The final Requirement is not only a text document; it is based on structured selections.

---

## 27.26 Requirement + Template

The Requirement stores the Template Snapshot/Version used to generate it.

Example:

```text
Template v5
```

---

## 27.27 Requirement + Rules

The Requirement also preserves the Rules used during generation.

Example:

```text
Rule v3
Rule v7
Rule v2
```

This allows historical Requirements to remain reproducible.

---

## 27.28 Reproducibility

An old Requirement Version can be regenerated using:

```text
Selection Snapshot
+
Template Snapshot
+
Rule Snapshot
```

without depending on the current state of the Library.

---

## 27.29 Project Members

Company Projects can be used by Company Members.

For the MVP, do not introduce complex Project-level permission systems.

Company membership remains the primary access context.

---

## 27.30 Member Editing

Company Members can edit their own work.

If a member is invited into the relevant work context, that member can also edit according to the agreed Company workflow.

Publishing Company Library content is not a separate permission.

---

## 27.31 Company Context

Example:

```text
Company
│
├── Ahmed
├── Mohamed
├── Ali
│
└── Projects
     ├── ERP
     ├── POS
     └── E-Commerce
```

A user must be a member of the Company to access its Company resources.

---

## 27.32 Individual Context

An Individual user can have:

```text
User
│
├── Project A
├── Project B
└── Project C
```

The user can use the System Library normally.

---

## 27.33 Company Context + Libraries

Company users can access:

```text
System Library
+
Company Library
```

Company Library content is available within the Company context.

---

## 27.34 Project Creation

When a user selects:

```text
Create Project
```

the backend determines the current context.

```text
Individual → owner = User
Company    → owner = Company
```

This ownership is assigned automatically.

---

## 27.35 Project Isolation

Company Projects must be isolated.

```text
Company A
 ├── Project 1
 └── Project 2

Company B
 ├── Project 3
 └── Project 4
```

Company B cannot access Company A's Projects.

---

## 27.36 Requirement Isolation

The same isolation applies to Requirements.

```text
Company A
   ↓
Project A
   ↓
Requirement A
```

Company B cannot access Requirement A.

---

## 27.37 Archive Instead of Permanent Delete

For important resources, the MVP should prefer:

```text
archived
```

over immediate permanent deletion.

Example:

```text
Requirement
 ↓
Archive
```

The Requirement disappears from the default active lists but remains available according to the system's retention policy.

---

## 27.38 Project Archive

Projects can also be archived:

```text
active
 ↓
archived
```

Archived Projects do not appear in the default active Project Dashboard.

---

## 27.39 Project Navigation

Suggested UX:

```text
Dashboard
   ↓
Projects
   ↓
Project Details
   ↓
Requirements
   ↓
Requirement Builder / Details
```

---

## 27.40 Requirement Creation Flow

```text
Project
 ↓
Create Requirement
 ↓
Select Library
 ↓
Select Features / Flows / Options
 ↓
Live Preview
 ↓
Save Draft
```

When complete:

```text
Complete
 ↓
Validate
 ↓
Generate
 ↓
Final Render
 ↓
Export / Download
```

---

## 27.41 Save Draft

The user can save at any time:

```text
Save Draft
```

and continue later.

This is important because Requirements can be large.

---

## 27.42 Auto Save

The frontend should support Auto-save.

However, the system should not send a request for every selection.

Suggested behavior:

```text
User Changes
 ↓
Debounce
 ↓
Save Draft
```

---

## 27.43 Draft State

A Draft can contain:

```text
Current Selections
Current Variables
Current Builder State
```

This allows the user to resume from the same point later.

---

## 27.44 Complete Requirement Transaction

Completion should be treated as a reliable backend operation:

```text
Draft
 ↓
Validate
 ↓
Snapshot
 ↓
Generate
 ↓
Complete
```

If generation fails:

```text
Draft
```

remains the valid state.

---

## 27.45 Requirement Lifecycle

Initial lifecycle:

```text
draft
  ↓
completed
  ↓
archived
```

Editing a completed Requirement creates a new version:

```text
completed
  ↓
edit
  ↓
new version
```

This does not require a new status.

---

## 27.46 Module 27 Architecture

```text
                    Company / User
                         │
                         ↓
                      Project
                         │
                         ↓
                   Requirements
                         │
                ┌────────┴────────┐
                ↓                 ↓
             Drafts           Versions
                │                 │
                └────────┬────────┘
                         ↓
                Library + Templates
                         +
                       Rules
                         ↓
                Requirement Engine
                         ↓
                     Renderer
                         ↓
                      Export
```

---

## 27.47 Module 27 — Final Decisions

```text
Project:
YES

Project Owner:
User or Company based on current context

Requirement belongs to Project:
YES

Project Status:
active / archived

Requirement Status:
draft / completed / archived

Draft:
YES

Auto-save:
YES

Requirement Versioning:
YES

Snapshot:
YES

Version Restore:
YES — creates a new version

Search:
YES

Filters:
YES

Project Dashboard:
YES

Requirement Dashboard:
YES

Approval Workflow:
NO

Project-level complex permissions:
NO — MVP

Company Isolation:
YES

Requirement Isolation:
YES

AI:
Phase 2
```

---

## 27.48 Complete Project Workflow

```text
User / Company
      ↓
    Project
      ↓
  Requirement
      ↓
 Library Selection
      ↓
Templates + Rules
      ↓
Requirement Engine
      ↓
  Live Preview
      ↓
   Save Draft
      ↓
   Complete
      ↓
Backend Validation
      ↓
   Snapshot
      ↓
 Final Render
      ↓
    Export
      ↓
   Download
```

---

## 27.49 Module 27 Summary

Module 27 defines Project and Requirement Management.

Key principles:

1. Projects are the main containers for BA work.
2. Projects automatically belong to the current Individual or Company context.
3. Requirements belong to Projects.
4. Requirements support Draft, Completed, and Archived states.
5. Completed Requirements are not permanently locked.
6. Editing creates a new Requirement Version.
7. Historical versions preserve Library, Template, Rule, Selection, and Generated Content snapshots.
8. Version Restore creates a new version instead of deleting history.
9. Search and Filters are supported.
10. Project and Requirement Dashboards are supported.
11. Company resources are isolated between Companies.
12. Complex Project-level permissions are not part of the MVP.
13. There is no Approval Workflow.
14. Auto-save is supported for Drafts.
15. AI remains a Phase 2 feature.

---

## Next Module

**Module 28 — Dashboard & Navigation Architecture**

The next module will define:

- System Dashboard
- Individual Dashboard
- Company Dashboard
- Project Dashboard
- Navigation structure
- Sidebar / Header
- Context switching
- What each type of user can see
- System Library access
- Company Library access
- Project navigation
- Requirement navigation
