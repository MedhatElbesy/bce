from pathlib import Path

content = """# Module 24 — Requirement Engine & User Story Generation

## 24.1 Objective

Define how Library selections are transformed into a structured Requirement and then rendered into a complete User Story.

The MVP uses deterministic, template-based generation and does **not** depend on AI.

---

## 24.2 Core Concept

The user does not need to write the entire User Story from scratch.

Instead:

```text
Library
   ↓
Feature
   ↓
Flow
   ↓
Sub-flow
   ↓
Options
   ↓
Requirement

Example:

Authentication
 └── Login
      ├── Email
      ├── Password
      ├── Remember Me
      └── Forgot Password

The user selects the required items and the system generates the Requirement structure.

24.3 Requirement is Structured Data

A Requirement is not just a text string.

It contains structured information such as:

Requirement
 ├── Project
 ├── Title
 ├── Actor
 ├── Feature
 ├── Flow
 ├── Selected Options
 ├── User Story
 ├── Acceptance Criteria
 ├── Business Rules
 └── Metadata

The Renderer converts this structured data into the final readable output.

24.4 Requirement Builder

The Builder works as follows:

Library
   ↓
Select Feature
   ↓
Select Flow
   ↓
Select Nested Options
   ↓
Update Local State
   ↓
Immediate Render
   ↓
Save Draft
   ↓
Complete
24.5 Client-side State

React maintains the current Builder state.

Example:

{
  "featureId": "auth",
  "flowId": "login",
  "selectedOptions": [
    "email",
    "password",
    "remember-me"
  ]
}

Every selection updates local state:

User Action
    ↓
React State
    ↓
Renderer
    ↓
UI Update

No API request is required after every selection.

24.6 Requirement Template

The system uses templates to generate User Stories.

A common template is:

As a {actor},
I want to {action},
so that {benefit}.

Templates can vary depending on the Library item or Requirement type.

24.7 User Story Example

Given:

Actor:
Customer

Feature:
Authentication

Flow:
Login

Options:
Email
Password
Remember Me

The generated User Story can be:

As a customer,
I want to log in using my email and password,
so that I can securely access my account.
24.8 Acceptance Criteria

Acceptance Criteria are generated from the selected Library items and rules.

Example:

Given the user has a registered account
When the user enters a valid email and password
Then the user should be authenticated

If Remember Me is selected, an additional criterion may be generated:

Given the user enables Remember Me
When the login succeeds
Then the session should remain active according to the configured policy
24.9 Business Rules

The same selections can produce Business Rules.

Example:

Business Rules

1. Email must be registered.
2. Password must match the account.
3. Invalid credentials must not authenticate the user.
4. Account status must allow login.
24.10 Requirement Components

A Requirement may contain:

Requirement
│
├── User Story
├── Acceptance Criteria
├── Business Rules
├── Preconditions
├── Postconditions
└── Notes

Not every Requirement must contain every component.

The Library/template configuration determines which components are required.

24.11 Dynamic Components

Different Library items may require different Requirement components.

Example:

Authentication
    ↓
User Story
Acceptance Criteria
Business Rules

Another Feature may require:

User Story
Acceptance Criteria
Validation Rules

Therefore, the Requirement Engine must be dynamic.

24.12 Nested Selection

Nested selection is a core feature.

Example:

Payment
 └── Method
      ├── Card
      │    ├── Visa
      │    ├── Mastercard
      │    └── 3DS
      │
      └── Wallet
           ├── Vodafone Cash
           └── Fawry

The user can select:

Payment
→ Card
→ Visa
→ 3DS

The Engine must preserve the hierarchy between selections.

24.13 Selection Tree

Selections should preserve hierarchy rather than being treated only as a flat array.

Example:

{
  "feature": "payment",
  "selection": {
    "method": {
      "type": "card",
      "provider": "visa",
      "security": "3ds"
    }
  }
}

This allows the Renderer to understand relationships between selections.

24.14 Conditional Options

Some options appear only after a parent option is selected.

Example:

Payment Method
 ├── Card
 │     ↓
 │   Card Provider
 │
 └── Wallet
       ↓
     Wallet Provider

If the user selects:

Wallet

the Builder should show:

Wallet Provider

and not:

Card Provider

This logic runs on the Client side.

24.15 Required vs Optional

Every Library item/option can be configured as:

Required

or:

Optional

Example:

Login
 ├── Email       [Required]
 ├── Password    [Required]
 └── Remember Me [Optional]

The user cannot Complete the Requirement while required selections are missing.

24.16 Validation Before Complete

Before completion:

Requirement
 ↓
Validate Structure
 ↓
Required selections?
 ↓
Required components?
 ↓
Valid?
 ├── NO  → Show Errors
 └── YES → Complete

Example validation messages:

Email is required.
Password is required.
24.17 Requirement Status

MVP statuses:

Draft
Completed
Archived

The MVP does not include:

Pending Review
Approved
Rejected

There is no Admin Approval Workflow.

24.18 Requirement Versioning

Requirements support versioning.

Example:

Requirement v1

After modification:

Requirement v2

Versioning is important when Library content changes.

24.19 Library Snapshot

When a Requirement is created:

Library Item
   ↓
Version 5
   ↓
Requirement
   ↓
Snapshot

If the Library later becomes Version 6, the old Requirement continues to use its original snapshot.

This prevents historical Requirements from unexpectedly changing.

24.20 Renderer Architecture

The Renderer receives structured Requirement data:

Requirement State
      ↓
Template Engine
      ↓
User Story
      ↓
Acceptance Criteria
      ↓
Business Rules
      ↓
Final Document
24.21 Deterministic Rendering

For the MVP:

Same Input
    ↓
Same Output

The same selections and template version should produce the same generated content.

This is important for:

Testing
Versioning
Reproducibility
Debugging
24.22 AI is Not Part of the MVP

The MVP uses:

Library
 ↓
Rules
 ↓
Templates
 ↓
Renderer

AI belongs to:

Phase 2

Future AI capabilities may include:

Improve User Story
Generate Alternative Acceptance Criteria
Detect Missing Requirements
Suggest Edge Cases

These are outside the MVP scope.

24.23 Requirement Generation Engine

The Engine can be logically divided into:

Selection Engine
        ↓
Validation Engine
        ↓
Generation Engine
        ↓
Rendering Engine
Selection Engine

Understands:

What did the user select?
Validation Engine

Determines:

Is the selection valid?
Generation Engine

Determines:

What Requirement components should be generated?
Rendering Engine

Determines:

How should those components be displayed?
24.24 Full Generation Flow
User
 ↓
Select Authentication
 ↓
Select Login
 ↓
Select Email
 ↓
Select Password
 ↓
Select Remember Me
 ↓
React State
 ↓
Validation
 ↓
Generation
 ↓
Renderer
 ↓
Immediate Preview

Then:

Save
 ↓
NestJS
 ↓
MongoDB
24.25 Requirement Data Example

Initial structure:

{
  "projectId": "project_123",
  "title": "User Login",
  "status": "draft",
  "context": {
    "type": "company",
    "companyId": "company_123"
  },
  "selection": {
    "featureId": "auth",
    "flowId": "login",
    "options": [
      "email",
      "password",
      "remember-me"
    ]
  },
  "snapshot": {
    "libraryVersion": 5
  },
  "generated": {
    "userStory": "...",
    "acceptanceCriteria": [],
    "businessRules": []
  }
}
24.26 Source Data vs Generated Data

Keep a clear distinction between:

Source / Selection Data

and:

Generated Data

For example:

selection

represents the original user choices.

While:

generated.userStory

represents the output of the Generation Engine.

This allows regeneration when templates change.

24.27 Requirement Regeneration

If the user changes a selection:

Old Selection
 ↓
Change Option
 ↓
New Selection
 ↓
Regenerate
 ↓
New Preview

The existing Requirement can be updated rather than creating a completely new Requirement.

24.28 Auto-save

Auto-save can be supported without sending a request for every selection.

Possible MVP approach:

User Changes
 ↓
Local State
 ↓
Debounced Auto-save

Alternatively:

User clicks Save

The exact UX decision can be finalized in the Frontend UX module.

24.29 Requirement Builder UX

Suggested layout:

┌──────────────────────┬──────────────────────────────┐
│ Library              │ Requirement Preview          │
│                      │                              │
│ Authentication       │ User Story                   │
│  └ Login             │ As a customer...             │
│     ├ Email          │                              │
│     ├ Password       │ Acceptance Criteria          │
│     └ Remember Me    │ 1. Given...                  │
│                      │ 2. When...                   │
│ Payment              │                              │
│  └ Card              │ Business Rules               │
│                      │ 1. ...                        │
└──────────────────────┴──────────────────────────────┘

This supports the FlowCV-like immediate rendering experience discussed earlier.

24.30 Final Requirement Flow
Project
   ↓
Requirement Builder
   ↓
Select Library Items
   ↓
Nested Selections
   ↓
Client-side State
   ↓
Immediate Render
   ↓
Validation
   ↓
Save Draft
   ↓
Complete
   ↓
Final Render
   ↓
Export / Download
24.31 Module 24 Final Decisions
Requirement is Structured Data:
YES

Client-side Rendering:
YES

Immediate Preview:
YES

Nested Selections:
YES

Conditional Options:
YES

Required / Optional:
YES

Validation:
YES

Requirement Status:
Draft / Completed / Archived

Approval Workflow:
NO

Admin Review:
NO

Library Snapshot:
YES

Requirement Versioning:
YES

Deterministic Rendering:
YES

Template-based Generation:
YES

AI:
Phase 2

Backend Persistence:
YES

Client-side Builder State:
YES
24.32 Core Architecture Decision

The system is not:

Form → Text

Instead:

Library
   ↓
Structured Selection
   ↓
Requirement Engine
   ↓
Generated Structure
   ↓
Renderer
   ↓
Final User Story

This architecture allows AI to be added later without replacing the Core Requirement Engine.

24.33 Module 24 Summary

The Requirement Engine provides a deterministic, structured, template-driven way to transform Library selections into complete Requirements.

Library
 ↓
Selection
 ↓
Validation
 ↓
Generation
 ↓
Rendering
 ↓
Preview
 ↓
Save
 ↓
Complete
 ↓
Export

AI remains outside the MVP and will be introduced in Phase 2.

Next Module

Module 25 — Library & Template Engine

This module will define the exact structure of:

Feature
Flow
Sub-flow
Option
Nested Option
Conditions
Templates
Generation Rules
Rendering Rules
"""
path = Path("/mnt/data/module_24_requirement_engine_user_story_generation.md")
path.write_text(content, encoding="utf-8")
print(path)
