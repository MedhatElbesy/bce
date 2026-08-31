# Business Analysis Platform — Agreed MVP & Business Requirements

## 1. Product Core Idea

The platform is built around a large, reusable **Business Knowledge Library**.

A Business Analyst should not need to write every requirement from scratch for every new project.

Instead, the BA creates a new project, provides its business context, and then builds the project's requirements by navigating and selecting items from the available Library.

Core idea:

```text
New Project
    ↓
Project Brief
    ↓
Browse Knowledge Library
    ↓
Select
    ↓
Select inside the selected item
    ↓
Select again
    ↓
Continue through the hierarchy
    ↓
Reach the required business knowledge
    ↓
Add selected requirements to Project
    ↓
Generate User Stories
    ↓
Generate Acceptance Criteria
    ↓
Review / Edit
```

The central concept is therefore a **Hierarchical Business Knowledge Tree**, not simply a collection of ready-made User Stories.

## 2. Account & Workspace Model

A User is independent from any specific Company.

```text
User
│
├── Personal Workspace
│
└── Organization Membership(s)
        │
        ├── Company A
        └── Company B
```

The same user can:

- Have an Individual subscription.
- Belong to multiple Companies.
- Work independently in their Personal Workspace.
- Work inside one or more Company Workspaces.

### 2.1 Individual Workspace

An Individual user can access:

- System Library.
- Personal Library.
- Personal Projects.

### 2.2 Company Workspace

A Company can contain multiple Business Analysts.

Company workspace contains:

- Company Admin(s).
- Business Analysts.
- Company Library.
- Company Projects.

Company BAs can access:

- System Library.
- Company Library.
- Their Personal Library.
- Company Projects according to MVP permissions.

## 3. Organization Roles

For the MVP, the Company supports two roles:

```text
Company
├── Company Admin
└── Business Analyst
```

**Company Admin**

Responsible for:

- Managing the Company.
- Inviting Business Analysts.
- Managing Company members.
- Managing Company Library according to permissions.
- Accessing Company Projects.

**Business Analyst**

Can:

- Work on Company Projects.
- Use System Library.
- Use Company Library.
- Manage Personal Library.
- Create User Stories.
- Create Contributions.

## 4. Company Creation

Any User can create a Company after subscribing to a Company Plan.

The creator initially becomes:

```text
Company Creator
      ↓
Company Admin
```

## 5. Multiple Company Membership

A Business Analyst can belong to multiple Companies.

Example:

```text
User
├── Personal Workspace
├── Company A
└── Company B
```

Each Company has isolated data.

## 6. Workspace Context

A user who has multiple Workspaces can select the Workspace in which they are currently working.

Example:

```text
Workspace Selector

Personal
Company A
Company B
```

**Personal Workspace**

The user sees:

- System Library
- Personal Library
- Personal Projects

**Company Workspace**

The user sees:

- System Library
- Company Library
- Personal Library
- Company Projects

The Personal Library remains owned by the User and is not owned by the Company.

## 7. Subscription Model

Subscriptions are separate from Points.

**Subscription**

The subscription determines:

- Workspace type.
- Plan.
- Available features.
- Usage limits.

**Points**

Points are rewards for approved contributions.

Points are NOT consumed when the BA uses Library Requirements.

### 7.1 Plan Limits

The system shall enforce limits according to the active Subscription Plan.

Example:

```text
Individual Plan
├── Projects Limit
├── AI Generation Limit
├── Storage Limit
└── ...

Company Plan
├── Business Analysts Limit
├── Projects Limit
├── AI Generation Limit
├── Storage Limit
└── ...
```

The exact numbers are not defined yet.

When a Workspace reaches a plan limit, the system prevents the related operation and informs the user that the limit has been reached.

Limits are applied at the Workspace level.

## 8. Project Management

A Project belongs to exactly one Workspace.

**Project Creation**

The BA can create a Project inside the currently selected Workspace.

The Project contains:

- Project Name.
- Business Problem.
- Project Objective.
- Target Users.
- Business Context.
- High-Level Scope.
- Out of Scope.
- Additional Notes.
- Domain.
- Project Status.

### 8.1 Project Brief

The Project Brief is a structured source of Business Context.

Required:

- Project Name.
- Business Problem.
- Project Objective.
- Target Users.
- Business Context.
- High-Level Scope.
- Out of Scope.
- Domain.

Optional:

- Additional Notes.

The Project Brief is not just documentation.

It becomes contextual information that can be used later during:

```text
Project Brief
    ↓
Requirements Analysis
    ↓
Requirement Selection
    ↓
Requirement Customization
    ↓
User Story Generation
    ↓
Acceptance Criteria Generation
```

### 8.2 Project Status

MVP statuses:

- Draft
- Active
- Archived

Lifecycle:

```text
Create
  ↓
Draft
  ↓
Active
  ↓
Archived
```

Archive is not Delete.

Archived projects retain their requirements, User Stories, Acceptance Criteria, and history.

### 8.3 Company Project Visibility

For the MVP, all active members of a Company can access the Company's Projects.

Example:

```text
Company A
├── BA 1
├── BA 2
├── BA 3
│
├── Project A ← Created by BA 1
├── Project B ← Created by BA 2
└── Project C ← Created by BA 3
```

BA 2 can see Company A's Projects even if BA 2 did not create them.

The MVP keeps Company Project permissions simple.

## 9. Business Knowledge Library

The Library is the core of the product.

It is a large, structured collection of reusable Business Analysis knowledge.

The BA does not start from an empty page for every project.

Instead, the BA navigates through the Library and selects the exact information needed for the new project.

## 10. Library Types

The platform has three Library sources.

**System Library**

Owned and managed by the platform.

Available to eligible subscribers.

Users can:

- Browse.
- Search.
- Filter.
- Navigate.
- Select.

Normal users cannot directly modify the System Library.

**Company Library**

Owned by a Company.

Authorized Company users can:

- Create.
- Edit.
- Delete.
- Use Company Library items.

Company data is isolated from other Companies.

**Personal Library**

Owned by the User.

The BA can:

- Create.
- Edit.
- Delete.
- Reuse.

The Personal Library remains available to the User across their Workspaces.

## 11. Hierarchical Knowledge Tree

The Library is not limited to a fixed structure such as:

```text
Domain → Feature → Flow → Requirement
```

Instead, it supports a flexible hierarchy.

Conceptually:

```text
Node
 ↓
Child Nodes
 ↓
Child Nodes
 ↓
...
 ↓
Requirement / Final Knowledge Item
```

Example:

```text
Authentication
│
├── Login
│   ├── Email & Password
│   │   ├── Valid Login
│   │   ├── Invalid Credentials
│   │   ├── Account Locked
│   │   └── Remember Me
│   │
│   ├── Phone & OTP
│   │   ├── Send OTP
│   │   ├── Verify OTP
│   │   ├── Expired OTP
│   │   └── Resend OTP
│   │
│   └── Social Login
│
├── Registration
│   ├── Email Registration
│   ├── Phone Registration
│   └── Social Registration
│
└── Password Management
    ├── Forgot Password
    ├── Reset Password
    └── Change Password
```

Another example:

```text
Payment
│
├── Credit Card
│   ├── Successful Payment
│   ├── Failed Payment
│   ├── 3D Secure
│   └── Refund
│
└── Wallet
```

The system does not assume that every domain has the same number of levels.

## 12. Library Node

Every item in the Library is a Node.

A Node can contain:

- Name.
- Description.
- Business Rules.
- Scenarios.
- User Story Template.
- Acceptance Criteria Template.
- Dependencies.
- Notes.

Not every Node must contain all of these fields.

Nodes can be organizational/container Nodes or final Requirement/Knowledge Nodes.

Example:

```text
Authentication       → Container
Login                → Container
Email & Password     → Container
Invalid Credentials  → Requirement
Valid Login          → Requirement
```

## 13. Selection-Based Workflow

The main interaction of the platform is:

```text
Select → Select → Select → Select
```

The BA navigates deeper into the Library until reaching the exact business knowledge needed for the Project.

Example:

```text
Select Authentication
        ↓
Select Login
        ↓
Select Email & Password
        ↓
Select Valid Login
        ↓
Select Invalid Credentials
```

This selection becomes the Project's selected Requirements.

## 14. Parent Selection Rule

A critical business rule:

**Selecting a Parent Node does NOT automatically select its children.**

Example:

```text
Authentication ☑
│
├── Login ☐
├── Registration ☐
└── Password Management ☐
```

Selecting Authentication only means that the BA selected or entered that category/scope.

The BA must explicitly select the required children.

## 15. Child Selection Rule

A BA can explicitly select a child Node.

Example:

```text
Authentication
    ↓
Login
    ↓
Email & Password
        ↓
Valid Login        ☑
Invalid Credentials ☑
```

Only explicitly selected final Requirements are included as Project Requirements.

## 16. Navigation vs Selection

The system must distinguish between:

**Navigation**

The BA opens a Node to see what exists inside it.

```text
Authentication
    ↓
Login
    ↓
Email & Password
```

This does NOT mean those Nodes were selected.

**Selection**

The BA explicitly selects a Node.

```text
☑ Valid Login
☑ Invalid Credentials
```

Only explicit selections become Project selections.

## 17. Project Requirement Context

When a Requirement is selected, the system should preserve its original hierarchical context.

Instead of storing only:

```text
Invalid Credentials
```

the Project keeps the context:

```text
Authentication
  ↓
Login
    ↓
Email & Password
        ↓
Invalid Credentials
```

This context is important for generating accurate User Stories and Acceptance Criteria.

## 18. Multiple Library Sources in One Project

A Project can use knowledge from multiple Libraries.

Example:

```text
Project
│
├── System Library
│   ├── Authentication
│   └── Payment
│
├── Company Library
│   └── Custom Order Flow
│
└── Personal Library
    └── Special Notification Flow
```

## 19. Library Reusability

The same Library Node can be reused across multiple Projects.

Example:

```text
System Library
└── Authentication
    └── Login
        └── Email & Password
```

Can be used in:

- Project A
- Project B
- Project C
- Project D

The BA does not need to recreate the same knowledge for every Project.

## 20. Project Snapshot / Historical Stability

When Library knowledge is added to a Project, the Project must preserve the version/context used at that time.

If the System Library is changed later, an existing Project should not unexpectedly change.

Conceptually:

```text
System Library
      │
      │ Select
      ↓
Project Requirement
      ↓
Project-specific Context
```

This preserves Project history and stability.

## 21. Library Search & Navigation

Because the Library is expected to become very large, the BA should be able to:

- Search.
- Browse.
- Expand.
- Collapse.
- Filter.
- Navigate through the hierarchy.

## 22. User Story Generation

After the BA has selected the required knowledge for the Project, the system can use:

- Project Brief
- Selected Knowledge
- Hierarchical Context
- Project-specific Customization

to generate:

- User Stories
- Acceptance Criteria

The generated content remains editable by the BA.

## 23. Contribution System

Users can contribute reusable Features, Flows, or other Knowledge Nodes to the System Library.

Workflow:

```text
Create Knowledge
      ↓
Submit for Review
      ↓
Pending Review
      ↓
System Admin
   ┌────┴────┐
   ↓         ↓
Approve    Reject
   ↓
System Library
```

Approved contributions can be published to the System Library.

## 24. Contribution Points

Points are rewards for approved contributions.

Important rule:

**Points are NOT consumed when using Library knowledge.**

Example:

```text
Create Contribution
      ↓
Submit
      ↓
Admin Approval
      ↓
Published
      ↓
Contributor receives Points
```

The exact future use/monetization of Points is not part of the current MVP definition.

## 25. Core Product Flow

The overall MVP flow is:

```text
User
 ↓
Login / Register
 ↓
Choose Workspace
 ↓
Create Project
 ↓
Fill Project Brief
 ↓
Browse Library
 ↓
Select Parent
 ↓
Navigate into Children
 ↓
Select Required Nodes
 ↓
Build Project Requirement Tree
 ↓
Customize Project Requirements
 ↓
Generate User Stories
 ↓
Generate Acceptance Criteria
 ↓
Review / Edit
 ↓
Save to Project Backlog
```

## 26. Core Product Philosophy

The platform is based on one main principle:

**A BA should not repeatedly create common Business Analysis knowledge from scratch for every project.**

Instead:

```text
Build Knowledge Once
        ↓
Organize It Hierarchically
        ↓
Reuse It Across Projects
        ↓
Select What Each Project Needs
        ↓
Generate Project-specific Requirements
        ↓
Generate User Stories
```

The value of the platform comes primarily from the quality, depth, structure, and reusability of its Business Knowledge Library.

## 27. Current Agreed Decisions

- The same User can have a Personal Workspace and belong to multiple Companies.
- Individual users access System + Personal Library.
- Company users access System + Company + Personal Library.
- Company creation requires a Company Plan.
- Company creator becomes Company Admin.
- MVP Company roles are Company Admin and Business Analyst.
- A BA can belong to multiple Companies.
- Subscription Plans have limits.
- Limits apply to the Workspace.
- Points are not consumed when using Requirements.
- Points are earned through approved contributions.
- A Project belongs to exactly one Workspace.
- Company members can view Company Projects in the MVP.
- Project Brief contains detailed Business Context information.
- The Library is hierarchical.
- The hierarchy does not have a fixed number of levels.
- The core interaction is Select → Select → Select.
- Selecting a Parent does NOT automatically select its children.
- Child selections must be explicit.
- Navigation is different from Selection.
- Project Requirements preserve their hierarchical context.
- A Project can use System, Company, and Personal Library knowledge together.
- Library knowledge is reusable across multiple Projects.
- Existing Projects should remain stable when the source Library changes.
