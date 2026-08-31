# Module 9 — Requirement Builder & Rendering

## 9.1 Purpose

The Requirement Builder is the core workspace where the Business Analyst creates a Requirement for a Project.

The BA should not be forced to write every User Story from scratch.

The main flow is:

```text
Project
    ↓
Add Requirement
    ↓
Requirement Builder
    ↓
Library Selection
    ↓
Selection Tree
    ↓
Custom Content
    ↓
Live Rendering
    ↓
User Story
    ↓
Acceptance Criteria
    ↓
Save / Complete
    ↓
Export
```

## 9.2 Creating a New Requirement

Inside a Project:

```text
Project
   ↓
Requirements
   ↓
+ Add Requirement
```

A new Requirement starts in:

```text
Draft
```

The Requirement can then be built and edited.

## 9.3 Requirement Builder Layout

The MVP Requirement Builder should provide three main areas:

```text
┌──────────────────────────────────────────────────────────────┐
│ Requirement Builder                         Save     Export │
├───────────────────────┬──────────────────────┬───────────────┤
│ Project Context       │ Library Selection    │ Live Preview  │
│                       │                      │               │
│ Actor                 │ Search Library       │ User Story    │
│ Action                │ System Library       │               │
│ Goal                  │ Company Library      │               │
│                       │                      │ Acceptance    │
│ Custom Content        │ Selection Tree       │ Criteria      │
│                       │                      │               │
└───────────────────────┴──────────────────────┴───────────────┘
```

The exact visual layout can change during UI implementation, but these capabilities should remain.

## 9.4 Project Context

The BA provides the context needed to build the User Story.

**Actor**

Example:

```text
Actor:
[ Customer ▼ ]
```

Possible values can come from existing data, but the BA should be able to provide a custom Actor when needed.

**Action**

Example:

```text
Action:
[ Log in using email and password ]
```

The selected Library Nodes can suggest/populate the Action, but the BA can modify it.

**Goal**

Example:

```text
Goal:
[ Access my account ]
```

The three values can produce:

```text
As a customer,
I want to log in using my email and password,
so that I can access my account.
```

## 9.5 Library Selection

Library Selection is the central part of the product.

The BA can select from:

```text
System Library
+
Company Library
```

for Company users.

An Individual user can access the System Library and their applicable personal content.

The BA can:

- Browse
- Search
- Select
- Unselect
- Select Multiple Nodes
- Navigate Nested Nodes

## 9.6 Recursive Library Selection

The Library is based on Recursive Nodes.

Example:

```text
Authentication
└── Login
    └── Email & Password
        ├── Valid Credentials
        └── Invalid Credentials
```

The BA can select nodes at different levels.

The number of levels is not fixed.

Example:

```text
Feature
 ↓
Flow
```

or:

```text
Feature
 ↓
Flow
 ↓
Sub-flow
 ↓
Scenario
 ↓
Option
```

Both are valid.

## 9.7 Multiple Selection

Multiple selections are supported at the same level.

Example:

```text
Payment
├── Credit Card ✓
├── Cash ✓
└── Wallet ✓
```

Nested multiple selections are also supported:

```text
Payment
├── Credit Card
│   ├── Successful Payment ✓
│   └── Failed Payment ✓
├── Cash ✓
└── Wallet ✓
```

## 9.8 Context Node vs Selected Node

The system must distinguish between:

**Selected Node**

A Node the BA explicitly selected.

**Context Node**

A Parent Node displayed only to show the hierarchy/path.

Example:

```text
Payment
└── Credit Card ✓
    └── 3D Secure ✓
```

The meaning is:

```text
Payment       → Context
Credit Card   → Selected
3D Secure     → Selected
```

If the BA explicitly selects Payment:

```text
Payment ✓
```

then Payment becomes a Selected Node.

This distinction is important for accurate rendering.

## 9.9 Selection Tree

The selected Library Nodes are represented as a structured Selection Tree.

Example:

```text
Authentication
├── Login
│   ├── Email & Password
│   │   ├── Valid Credentials
│   │   └── Invalid Credentials
│   │
│   └── Social Login
│       └── Google
│
└── Forgot Password
    └── Email
```

The Selection Tree is the structured input for the Rendering Engine.

It is not the final User Story.

## 9.10 Selection Does Not Modify the Library

Selecting a Node does not modify the original Library.

The flow is:

```text
Library
   ↓
Select
   ↓
Project Requirement
```

The Library remains unchanged.

## 9.11 Library Snapshot

When Library Content is used by a Requirement, the Requirement stores a Snapshot of the content used.

Example:

```text
System Library
└── Login
    Version 1
```

Project:

```text
Requirement
└── Login
    Version 1 Snapshot
```

If the System Library later changes:

```text
System Library
└── Login
    Version 2
```

the old Requirement remains based on:

```text
Login Version 1 Snapshot
```

This prevents future Library changes from unexpectedly changing historical Project Requirements.

## 9.12 Custom Content

The BA can add Project-specific information that does not exist in the Library.

Supported Custom Content includes:

- Business Rules
- Behaviors
- Expected Results
- Acceptance Criteria
- Notes

Example:

Custom Business Rule:

```text
After 5 consecutive failed login attempts,
lock the account for 15 minutes.
```

The final Requirement can therefore combine:

```text
Library Content
+
Custom Content
```

## 9.13 Custom Content Is Not Automatically Added to the Library

Custom Content belongs to the Project/Requirement by default.

Example:

```text
Project
└── Requirement
    └── Custom Business Rule
```

It does not automatically become:

- System Library
- Company Library

## 9.14 Saving Custom Content to Company Library

A Company user can optionally save reusable Custom Content to the Company Library.

Example:

```text
Custom Business Rule
        ↓
Save to Company Library
        ↓
Company Library
└── Checkout Lock Rule
```

This allows Project-specific knowledge to become reusable Company knowledge when appropriate.

## 9.15 Live Rendering

The Requirement Builder provides Live Rendering.

Any meaningful change can immediately update the Preview:

- Actor
- Action
- Goal
- Library Selection
- Custom Content

The Preview is generated client-side during editing.

Example:

```text
As a customer,
I want to log in using my email and password,
so that I can access my account.
```

Acceptance Criteria can also update immediately.

## 9.16 Client-Side Rendering

The MVP uses Client-Side Rendering for the live preview.

Conceptually:

```text
Requirement State
       ↓
Rendering Engine
       ↓
Live Preview
```

The Frontend maintains the current Requirement state.

The Preview does not require a Backend Request after every user action.

## 9.17 Frontend State

The Requirement Builder state contains:

```text
Requirement State
│
├── Actor
├── Action
├── Goal
├── Selected Nodes
├── Selection Tree
└── Custom Content
```

The state is transformed into the rendered User Story and Acceptance Criteria.

## 9.18 Backend Usage

The Backend is used for persistent operations such as:

- Create Requirement
- Load Requirement
- Update Requirement
- Save Draft
- Export

The following actions can remain Client-Side:

- Select Node
- Unselect Node
- Change Selection
- Preview Rendering
- Edit Custom Content

This reduces unnecessary API calls and improves the User Experience.

## 9.19 Auto-Save

The Requirement Builder should support Auto-Save for Draft Requirements.

Suggested flow:

```text
User changes Requirement
        ↓
Frontend State
        ↓
Debounce
        ↓
Save Draft
```

The UI can show:

```text
Saving...
```

then:

```text
✓ Saved
```

If saving fails:

```text
⚠ Unable to save
Retry
```

The current Frontend state should not be lost because of a temporary save failure.

## 9.20 Requirement Status

The MVP uses simple Requirement Status values:

- Draft
- Completed

**Draft**

The Requirement is still being created or edited.

**Completed**

The BA considers the Requirement ready for use/export.

There is no mandatory approval workflow.

The MVP does not require:

- Pending Review
- Admin Review
- Approved
- Rejected

## 9.21 Completing a Requirement

When the BA chooses:

```text
Complete Requirement
```

the system validates the required data.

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

If required information is missing, the system displays the relevant validation message.

Example:

```text
Please provide a Goal.
```

## 9.22 Library Selection Is Not Mandatory

A Requirement can be created without using the Library.

Example:

```text
Actor:
Company Manager

Action:
View company performance dashboard

Goal:
Monitor business performance
```

The BA can create the Requirement entirely from custom input.

Therefore:

```text
Library = Accelerator
```

not:

```text
Library = Mandatory Requirement Source
```

## 9.23 Requirement With Library

When reusable functionality exists, the BA can use the Library.

Example:

```text
Library
└── Authentication
    └── Login
        └── Email & Password
```

The BA selects the relevant Nodes and customizes the Project-specific information.

## 9.24 User Story Structure

The default MVP User Story format is:

```text
As a [Actor],
I want to [Action],
so that [Goal].
```

Example:

```text
As a customer,
I want to log in using my email and password,
so that I can access my account.
```

The Rendering Engine uses the structured Requirement data to produce this output.

## 9.25 Acceptance Criteria

Acceptance Criteria are generated from the selected Library Content and Custom Content.

Example:

```text
Given the user is on the login page

When the user enters valid credentials

Then the system should authenticate the user
and redirect them to the appropriate page.
```

Multiple Acceptance Criteria can be generated for one Requirement.

## 9.26 Rendering Engine Is Not AI in the MVP

The MVP Rendering Engine is deterministic and rule/template-based.

Conceptually:

```text
Selection Tree
+
Project Context
+
Custom Content
        ↓
Structured Requirement
        ↓
Rendering Rules
        ↓
User Story
+
Acceptance Criteria
```

AI is intentionally postponed to a future Phase.

## 9.27 Generated Output Should Not Be Directly Editable

The MVP should not treat the rendered User Story as the primary editable source.

Instead, the BA edits:

- Actor
- Action
- Goal
- Library Selection
- Custom Content

Then:

```text
Requirement Data
      ↓
Rendering Engine
      ↓
Generated User Story
```

This preserves the relationship between the structured Requirement and the generated output.

## 9.28 Updating a Requirement

The BA can return to a Draft Requirement and modify it.

Example:

```text
Payment
└── Credit Card
    └── Successful Payment
```

The BA adds:

```text
Failed Payment
```

The Selection becomes:

```text
Payment
└── Credit Card
    ├── Successful Payment
    └── Failed Payment
```

The Preview updates accordingly.

## 9.29 Removing a Selection

The BA can remove selected Nodes.

Example:

```text
Payment
├── Credit Card ✓
├── Cash ✓
└── Wallet ✓
```

After removing Cash:

```text
Payment
├── Credit Card ✓
└── Wallet ✓
```

## 9.30 Parent Removal

If a selected Parent is removed, its dependent selections under that branch are removed from the Requirement Selection.

Example:

```text
Payment
├── Credit Card
│   └── 3D Secure
└── Cash
```

Removing the selected Payment branch results in:

```text
Selection = Empty
```

## 9.31 Child Removal

Removing a Child does not remove its Parent.

Example:

```text
Payment
└── Credit Card
    ├── Successful ✓
    └── Failed ✓
```

Remove Failed:

```text
Payment
└── Credit Card
    └── Successful
```

## 9.32 Export

After the Requirement is completed, the BA can export the generated output.

Conceptually:

```text
Requirement
      ↓
Rendered Output
      ↓
Export
```

The exact export formats can be finalized as part of the MVP implementation scope.

Possible formats include:

- Markdown
- DOCX
- PDF

## 9.33 Complete Requirement Model

```text
Requirement
│
├── Project Context
│   ├── Actor
│   ├── Action
│   └── Goal
│
├── Library Selection
│   └── Selection Tree
│
├── Library Snapshot
│   └── Snapshot Content
│
├── Custom Content
│   ├── Business Rules
│   ├── Behaviors
│   ├── Expected Results
│   ├── Acceptance Criteria
│   └── Notes
│
├── Generated Output
│   ├── User Story
│   └── Acceptance Criteria
│
└── Status
    ├── Draft
    └── Completed
```

## 9.34 Complete MVP Flow

```text
                         PROJECT
                            │
                            ↓
                   Add Requirement
                            │
                            ↓
                  Requirement Builder
                            │
              ┌─────────────┼─────────────┐
              ↓             ↓             ↓
          Context        Library        Custom
              │          Selection       Content
              │             │             │
              └─────────────┼─────────────┘
                            ↓
                     Selection Tree
                            ↓
                         Snapshot
                            ↓
                    Rendering Engine
                            ↓
                     Live User Story
                            ↓
                  Acceptance Criteria
                            ↓
                        Auto-Save
                            ↓
                   Complete Requirement
                            ↓
                          Export
```

## 9.35 Core Business Rules

**BR-9.1**
A Requirement belongs to a Project.

**BR-9.2**
A new Requirement starts as Draft.

**BR-9.3**
The BA can create a Requirement using Library Content.

**BR-9.4**
The BA can create a Requirement without Library Content.

**BR-9.5**
Company users can use System Library and Company Library according to their access.

**BR-9.6**
Library Selection supports Recursive Nodes.

**BR-9.7**
Multiple Nodes can be selected at the same level.

**BR-9.8**
Selected Nodes and Context Nodes must be distinguishable.

**BR-9.9**
Library Selection does not modify the source Library.

**BR-9.10**
Requirement stores a Snapshot of Library Content used by it.

**BR-9.11**
Later Library changes do not automatically change existing Requirement Snapshots.

**BR-9.12**
The BA can add Custom Content to a Requirement.

**BR-9.13**
Custom Content is Project/Requirement-specific by default.

**BR-9.14**
Reusable Custom Content can optionally be saved to Company Library.

**BR-9.15**
Live Rendering happens Client-Side in the MVP.

**BR-9.16**
The MVP Rendering Engine is deterministic and does not depend on AI.

**BR-9.17**
The BA edits structured Requirement data rather than directly editing generated output.

**BR-9.18**
Requirement Preview updates when relevant input changes.

**BR-9.19**
The system supports Draft Auto-Save.

**BR-9.20**
Requirement Status is Draft or Completed in the MVP.

**BR-9.21**
There is no mandatory Admin Review workflow.

**BR-9.22**
A Completed Requirement can be exported.

## 9.36 Module 9 Summary

The Requirement Builder is the bridge between the Library and the final User Story.

The core product behavior is:

```text
Reusable Library Knowledge
          +
Project-Specific Context
          +
Custom Requirements
          ↓
   Structured Requirement
          ↓
    Rendering Engine
          ↓
      User Story
          +
  Acceptance Criteria
```

The MVP therefore focuses on:

```text
Library
+
Recursive Selection
+
Requirement Builder
+
Custom Content
+
Client-Side Live Rendering
+
Deterministic Rendering
+
Auto-Save
+
Export
```

AI remains outside the MVP and can be introduced in a future Phase.
