# Module 6 — Project Requirements & Backlog Management

## 1. Purpose

After the BA creates a Project, defines the Project Brief, selects reusable knowledge from the Library, customizes the selected Requirements, and generates User Stories, the Project needs a central workspace where all Project Requirements are managed.

This workspace is the **Project Backlog**.

Core flow:

```text
Project
   ↓
Project Brief
   ↓
Library Selection
   ↓
Project Requirements
   ↓
Customization
   ↓
User Story Generation
   ↓
Project Backlog
```

## 2. Library vs Project Backlog

**System Library**

The System Library contains reusable business knowledge:

- Authentication
- Payment
- Notifications
- Orders
- Reservations
- ...

It may contain:

- Flows
- Business Rules
- Templates
- Acceptance Criteria
- Requirements
- ...

The System Library is reusable knowledge and is not specific to one Project.

**Project Backlog**

The Project Backlog contains the Requirements that the BA selected for a specific Project.

Example:

```text
Project: Restaurant Management System

Authentication
├── Login
│   ├── Valid Login
│   └── Invalid Credentials
│
Payment
├── Credit Card
│   ├── Successful Payment
│   └── Failed Payment
```

Core relationship:

```text
Library
   ↓
Selection
   ↓
Project Backlog
```

## 3. Project Requirement Snapshot

When a Requirement is selected from the Library and added to a Project, the Project should receive a Snapshot of that Requirement.

Example:

```text
System Library
└── Login
    └── Invalid Credentials
        └── Rule: 5 attempts
```

After selection:

```text
Project A
└── Login
    └── Invalid Credentials
        └── Rule: 5 attempts
```

If the System Library later changes:

```text
System Library
└── Login
    └── Invalid Credentials
        └── Rule: 3 attempts
```

Project A should continue using:

```text
Rule: 5 attempts
```

unless the BA explicitly chooses to update the Project from the Library.

This preserves Project stability and traceability.

## 4. Project Requirement

A selected Library Requirement becomes a Project Requirement.

Conceptually it may contain:

```text
Project Requirement
├── Project Reference
├── Source Library Node
├── Snapshot Data
├── Project Customization
├── Status
├── Priority
├── User Story References
└── Timestamps
```

The detailed database model will be defined later.

## 5. Project Backlog Structure

The Backlog should preserve the hierarchical structure selected from the Library.

Example:

```text
Project Backlog
│
├── Authentication
│   │
│   ├── Login
│   │   ├── Valid Login
│   │   └── Invalid Credentials
│   │
│   └── Registration
│       └── Email Registration
│
├── Payment
│   │
│   └── Credit Card
│       ├── Successful Payment
│       └── Failed Payment
│
└── Notifications
    └── Email
```

The Product should not flatten the hierarchy because hierarchical selection is a core concept of the system.

## 6. Requirement Details

When the BA opens a Project Requirement, the system should display its details.

Example:

```text
Invalid Credentials

Description
...

Business Rules
...

Main Flow
...

Alternative Flows
...

Exception Flows
...

Project Customization
...
```

The Live Preview can be displayed beside the Requirement Editor:

```text
Requirement Editor
        │
        ├──────────────→ Live Preview
        │
        ↓
Project State
```

The Preview can contain:

- User Story
- Acceptance Criteria

## 7. Library Content vs Project Customization

The system must clearly separate reusable Library Knowledge from Project-specific customization.

**Library Content**

Examples:

- Description
- Flows
- Business Rules
- Templates

**Project Customization**

The BA may customize the selected Requirement for the current Project.

Example:

```text
Library Rule:
Password must contain 8 characters.

Project Rule:
Password must contain 12 characters.
```

The Project uses the customized value:

```text
12 characters
```

The original Library value remains unchanged.

## 8. Requirement Status

The MVP uses two Requirement statuses:

- Draft
- Ready

**Draft**

The BA is still building or customizing the Requirement.

**Ready**

The BA has finished preparing the Requirement and it is ready for Generation or Project Output.

Important:

Ready does NOT mean Admin Approval or Company Owner Approval.

There is no mandatory Admin/Owner Review workflow in the MVP.

## 9. User Story Generation State

The MVP does not require a complex User Story approval workflow.

The system only needs to know whether a User Story has been generated.

- Not Generated
- Generated

Example:

```text
Invalid Credentials

Requirement Status:
Ready

User Story:
Generated ✓
```

The BA remains responsible for checking and editing the generated output.

## 10. Priority

Each Project Requirement may have a Business Priority:

- Low
- Medium
- High
- Critical

Example:

```text
Payment Failure
Priority: Critical
```

Priority is a business-level priority in the MVP. It is not yet Sprint Priority or Development Priority.

## 11. Requirement → User Story Relationship

One Requirement does not necessarily equal one User Story.

A Requirement may produce multiple User Stories.

Example:

```text
Online Payment
│
├── Successful Payment
│   └── US-001
│
├── Failed Payment
│   └── US-002
│
└── Payment Retry
    └── US-003
```

The system must support:

```text
Requirement
     ↓
Multiple User Stories
```

## 12. Requirement Selection Inside the Backlog

Selection remains a core concept of the Product.

The BA can select multiple Requirements:

```text
☑ Valid Login
☑ Invalid Credentials
☐ Email Registration
☑ Successful Payment
```

Then:

```text
Generate User Stories
```

Only the selected Requirements are sent to Generation.

## 13. Bulk Actions

The MVP should support the most important bulk action:

```text
Select Multiple Requirements
        ↓
Generate User Stories
```

Future bulk actions may include:

- Set Priority
- Change Status
- Archive
- Export
- Assign

These are not required for the initial MVP.

## 14. Archive Instead of Hard Delete

For the MVP, Requirements should preferably be archived instead of permanently deleted.

Reason:

A Requirement may be connected to:

- User Stories
- Acceptance Criteria
- Generated Outputs
- Future Documents
- Traceability

Therefore:

```text
Archive
```

is safer than hard deletion.

## 15. Live Rendering

The Project Backlog must support the Live Rendering behavior agreed for the MVP.

When the BA changes the Project state:

```text
Select / Edit
      ↓
Client State
      ↓
Immediate UI Update
      ↓
Live Preview
```

The UI should not wait for a backend request before showing the change.

## 16. Persistence Strategy

The frontend can update immediately and persist changes asynchronously.

Conceptually:

```text
Client State
     ↓
Live UI
     ↓
Auto Save
     ↓
Backend
     ↓
Database
```

The UI may display:

```text
Saving...
```

and then:

```text
Saved ✓
```

The persistence process should not block the BA's interaction with the editor.

## 17. Final Download Flow

The MVP does not include an Admin or Company Owner approval stage.

The BA owns the workflow:

```text
Generate
   ↓
Live Render
   ↓
BA Final Check
   ↓
Download
```

Download is the final step of the MVP's core workflow.

## 18. Main Project Backlog UI

A possible MVP workspace:

```text
┌───────────────────┬───────────────────────┬──────────────────────┐
│                   │                       │                      │
│  LIBRARY /        │   PROJECT BACKLOG     │    LIVE PREVIEW      │
│  PROJECT TREE     │                       │                      │
│                   │ Authentication        │  User Story          │
│ Authentication    │ ├─ Login              │                      │
│ ├─ Login          │ │ ├─ Valid ✓         │  As a customer,      │
│ │ ├─ Valid        │ │ └─ Invalid ✓       │  I want to login...  │
│ │ └─ Invalid      │                       │                      │
│                   │ Payment               │  Acceptance Criteria │
│ Payment           │ └─ Credit Card        │                      │
│ └─ Credit Card    │    ├─ Success ✓      │  AC-01               │
│                   │    └─ Failed ✓       │  AC-02               │
│                   │                       │                      │
│                   │ [Generate Selected]   │ [Download]           │
└───────────────────┴───────────────────────┴──────────────────────┘
```

The exact UI layout is subject to UX design later.

## 19. Traceability

Every Project Requirement should retain traceability to its original Library source.

Example:

```text
US-001
   ↓
Project Requirement PR-021
   ↓
Library Node LIB-104
   ↓
Authentication
   ↓
Login
   ↓
Invalid Credentials
```

If the BA customizes the Requirement, the system should be able to distinguish:

```text
Original Library Knowledge
        +
Project Customization
```

This becomes important for future SRS, Test Cases, Estimation, Pricing, and Reporting.

## 20. MVP Backlog Scope

**Must Have**

- ✓ Project Backlog
- ✓ Hierarchical Requirements
- ✓ Project Requirement Snapshot
- ✓ Project Customization
- ✓ Requirement Status
- ✓ Priority
- ✓ Requirement → User Story relationship
- ✓ Open / Edit / Generate
- ✓ Bulk User Story Generation
- ✓ Live Preview
- ✓ Download

**Future Scope**

- ○ Advanced Filters
- ○ List View
- ○ Kanban / Board View
- ○ Advanced Dashboard
- ○ Dependency Management
- ○ Requirement Version Comparison
- ○ Sprint Planning
- ○ Estimation
- ○ Pricing

## 21. Core Module 6 Workflow

```text
Project
   ↓
Project Backlog
   ↓
Select Requirement
   ↓
Open Requirement
   ↓
Customize
   ↓
Live Preview
   ↓
Save / Auto Save
   ↓
Generate User Story
   ↓
Review by BA
   ↓
Edit if needed
   ↓
Download
```

Bulk Generation:

```text
Project Backlog
   ↓
Select Multiple Requirements
   ↓
Generate User Stories
   ↓
Live Render
   ↓
BA Final Check
   ↓
Download
```

## 22. Core Business Principles Confirmed

- The System Library contains reusable business knowledge.
- The Project Backlog contains knowledge selected for a specific Project.
- A selected Requirement is represented in the Project through a Snapshot.
- Changes to the Library do not silently modify existing Project Requirements.
- Project-specific customization does not modify the original Library content.
- The Project Backlog preserves the hierarchical selection structure.
- Requirement Status in the MVP is Draft or Ready.
- Ready does not mean Admin/Owner approval.
- There is no mandatory Admin/Owner review workflow in the MVP.
- User Story generation state is simply Not Generated or Generated.
- One Requirement may generate multiple User Stories.
- The BA explicitly selects which Requirements to generate.
- Live Rendering is client-side and immediate.
- Backend persistence happens asynchronously.
- AI is not part of the MVP generation flow.
- The final MVP workflow ends with the BA downloading the rendered output.
- The Product's core interaction remains based on hierarchical Selection.
