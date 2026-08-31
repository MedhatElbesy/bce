from pathlib import Path

content = """# Module 25 — Library & Template Engine

## 25.1 Objective

Define the structure and behavior of the Library, Templates, and Rules that power the Requirement Engine.

The goal is to allow Business Analysts to build reusable requirements from structured Library items without writing code.

---

## 25.2 Library Hierarchy

The Library uses a tree structure.

```text
Library
│
├── Authentication
│   │
│   ├── Login
│   │   ├── Email
│   │   ├── Password
│   │   ├── Remember Me
│   │   └── Forgot Password
│   │
│   └── Registration
│       ├── Email
│       ├── Password
│       └── Phone
│
├── Payment
│   │
│   ├── Card
│   │   ├── Visa
│   │   ├── Mastercard
│   │   └── 3DS
│   │
│   └── Wallet
│       ├── Vodafone Cash
│       └── Fawry

The hierarchy is generic and can support additional nesting levels when needed.

25.3 Generic Library Item

The system uses a generic LibraryItem concept rather than separate hard-coded models for Feature, Flow, and Option.

Example:

Feature
 └── Flow
      └── Sub-flow
           └── Option
                └── Sub-option

Every node can use the same basic structure.

This keeps the system flexible for future Library requirements.

25.4 Basic Library Item

A Library Item contains:

LibraryItem
├── id
├── libraryId
├── parentId
├── type
├── name
├── description
├── isSelectable
├── isRequired
├── displayOrder
├── conditions
├── templateId
├── status
├── version
├── createdBy
├── createdAt
└── updatedAt

Example:

{
  "id": "item_123",
  "name": "Login",
  "description": "User authentication login flow",
  "type": "flow",
  "parentId": "auth_123",
  "libraryId": "system_library",
  "status": "published",
  "displayOrder": 1
}
25.5 Parent / Child Relationship

The hierarchy is represented using parentId.

Root items:

parentId = null

Example:

Authentication
id = auth_1
parentId = null

Child:

Login
parentId = auth_1

Nested child:

Email
parentId = login_1

This allows the backend to retrieve children dynamically.

25.6 Root Items

Items without a parent are Root Items.

Example:

Authentication
Payment
Notification

Each one has:

parentId = null
25.7 Item Type

The initial types are:

feature
flow
option

The type helps the UI and Requirement Engine understand the semantic role of an item.

However, the hierarchy remains generic and is not strictly limited to three levels.

25.8 Required / Optional

Every Library Item can be:

Required

or:

Optional

Example:

Login
├── Email        required
├── Password     required
└── Remember Me  optional

Required selections are validated before the Requirement can be completed.

25.9 Selectable Items

Not every Library Item has to be directly selectable.

A parent may simply act as a container.

Example:

Authentication

can be a container, while:

Login
Email
Password

can be selectable.

Therefore:

isSelectable

is part of the Library Item configuration.

25.10 Conditional Logic

Library Items can depend on other selections.

Example:

Payment
 ├── Card
 │    └── Card Provider
 │
 └── Wallet
      └── Wallet Provider

If:

Payment Method = Card

then:

Card Provider

is shown.

If:

Payment Method = Wallet

then:

Wallet Provider

is shown instead.

Conditional behavior is represented using declarative conditions.

25.11 Templates

Templates are reusable structures used to generate Requirement content.

We do not create separate hard-coded templates such as:

LoginTemplate
PaymentTemplate
RegistrationTemplate

Instead, we have a generic:

Template

that can be reused by multiple Library Items.

25.12 Template Components

A Template may contain:

Template
│
├── User Story
├── Acceptance Criteria
├── Business Rules
├── Preconditions
└── Postconditions

Not every Template needs all components.

The Template configuration determines which components are generated.

25.13 Template Syntax

Templates use a simple variable syntax:

{{variable}}

Example:

As a {{actor}},
I want to {{action}},
so that {{benefit}}.

The Requirement Engine resolves the variables from the current Requirement context and selections.

25.14 Template Variables

Variables can come from:

Requirement
Library Selection
Project Context
Generated Values

Examples:

{{actor}}
{{feature}}
{{flow}}
{{authenticationMethod}}
{{benefit}}
25.15 Variable Mapping

Library Items can provide values used by Templates.

Example:

Library Item:
Email Login

can provide:

authenticationMethod = "email and password"

The Template:

I want to login using {{authenticationMethod}}

becomes:

I want to login using email and password.
25.16 User Story Template

Example:

As a {{actor}},
I want to {{action}},
so that {{benefit}}.

The Engine resolves all required variables before rendering.

25.17 Acceptance Criteria Templates

Acceptance Criteria can use templates such as:

Given {{precondition}}
When {{action}}
Then {{expectedResult}}

A Requirement may generate multiple Acceptance Criteria.

25.18 Business Rule Templates

Example:

The system must {{rule}}.

Multiple rules can be generated from multiple selections.

25.19 Generation Rules

A GenerationRule determines what happens when a condition is satisfied.

Conceptually:

WHEN
    Condition

THEN
    Action

Example:

WHEN
    Remember Me is selected

THEN
    Generate "Remember Me" Acceptance Criteria
25.20 Generation Rule Structure

A rule contains:

GenerationRule
├── id
├── libraryItemId
├── condition
├── action
├── priority
├── status
├── version
├── createdBy
├── createdAt
└── updatedAt

Example:

{
  "condition": {
    "type": "item_selected",
    "itemId": "remember-me"
  },
  "action": {
    "type": "generate_component",
    "component": "acceptance_criteria",
    "templateId": "remember-me-ac"
  },
  "priority": 10,
  "status": "active"
}
25.21 Condition Types

The initial MVP condition types are:

item_selected
item_not_selected
value_equals
value_not_equals
parent_selected
child_selected
25.22 Multiple Conditions

A rule can contain multiple conditions.

Example:

IF

Payment Method = Card

AND

3DS is selected

Then:

Generate 3DS Acceptance Criteria
25.23 AND / OR

The Rule Engine supports:

AND
OR

Example:

Visa selected
OR
Mastercard selected

or:

Card selected
AND
3DS selected
25.24 Condition Groups

Conditions can be grouped.

Example:

IF

(
    Card selected
    AND
    3DS selected
)

OR

(
    Wallet selected
)

For MVP, nesting depth should be limited to avoid unnecessary Rule complexity.

Proposed maximum:

Condition Depth = 3
25.25 Action Types

The initial actions are:

generate_component
show_item
hide_item
require_item
set_value

These actions are declarative and do not execute arbitrary code.

25.26 Generate Component

Example:

WHEN
Remember Me is selected

THEN
Generate Acceptance Criteria

The action references a Template.

25.27 Show Item

Example:

WHEN
Payment Method = Card

THEN
Show Card Provider

This can be evaluated client-side for immediate UI updates.

25.28 Hide Item

Example:

WHEN
Payment Method = Wallet

THEN
Hide Card Provider

This prevents irrelevant options from being displayed.

25.29 Require Item

Example:

WHEN
3DS is selected

THEN
Card Verification Method becomes Required
25.30 Set Value

Example:

WHEN
Login is selected

THEN
authenticationMethod = "email and password"

The value can then be used by a Template.

25.31 Rule Evaluation

The Rule Engine follows:

Current Selection
       ↓
Load Active Rules
       ↓
Evaluate Conditions
       ↓
Matching Rules
       ↓
Execute Actions
       ↓
Updated Requirement State
       ↓
Renderer
25.32 Client-side vs Backend Rules

UI-related rules can be evaluated client-side:

Show Item
Hide Item
Require Item

This keeps the Builder responsive.

Generation and final validation must also be trusted on the backend.

Example:

Client
 ↓
Preview

Backend
 ↓
Validate
 ↓
Generate Final Requirement
25.33 Rule Security

Rules must be declarative data only.

They must not contain:

JavaScript
TypeScript
MongoDB Queries
Shell Commands
Arbitrary Code

The system must never execute user-provided code as part of a Library Rule.

25.34 Rule Status

Rules can have:

draft
active
archived

When a Library is published, the relevant active Rules are used by the Requirement Engine.

25.35 Rule Versioning

Rules are versioned.

Example:

Rule v1
Rule v2

Requirements preserve the version they were generated with through their snapshot/version information.

25.36 Rule Priority

Rules may have a priority:

Rule A = 10
Rule B = 20

Priority determines evaluation/execution order where ordering is relevant.

Priority does not automatically allow one Rule to silently override another.

The Engine must remain deterministic.

25.37 Rule Conflicts

The system should detect conflicting Rules.

Example:

Rule A:
WHEN Card selected
THEN Show Card Provider

Rule B:
WHEN Card selected
THEN Hide Card Provider

The system should report:

Conflicting rules detected.

during validation.

25.38 Rule Builder UI

The BA should not need to write JSON.

Suggested UI:

┌──────────────────────────────────────────┐
│ Create Rule                              │
│                                          │
│ WHEN                                     │
│ [Remember Me] [is selected]              │
│                                          │
│ THEN                                     │
│ [Generate Component]                     │
│                                          │
│ Component:                               │
│ [Acceptance Criteria ▼]                  │
│                                          │
│ Template:                                │
│ [Remember Me AC ▼]                       │
│                                          │
│ Priority: [10]                           │
│                                          │
│              [Save Rule]                 │
└──────────────────────────────────────────┘
25.39 Rule Builder with AND / OR

Example:

WHEN

[Payment Method]
[equals]
[Card]

AND

[3DS]
[is selected]

THEN

[Generate Component]
[Acceptance Criteria]
25.40 Rule Engine Output

The Rule Engine should return state rather than directly manipulating the UI.

Example:

{
  "visibleItems": [
    "card-provider",
    "3ds"
  ],
  "requiredItems": [
    "card-provider"
  ],
  "generatedComponents": [
    "card-acceptance-criteria",
    "3ds-acceptance-criteria"
  ]
}

This makes the Engine easier to test and reuse.

25.41 Template Ownership

Templates can belong to:

System Library

or:

Company Library
System Template

Available from the System Library.

Company Template

Owned by a specific Company Library.

25.42 Company Template Customization

A Company can copy a System Template:

System Template
      ↓
Copy
      ↓
Company Template
      ↓
Customize

The Company version becomes independent from the original System Template.

The System Template itself is not modified.

25.43 Template Versioning

Templates have versions:

Template v1
Template v2
Template v3

Requirements preserve the Template version used to generate them.

25.44 Template Snapshot

When a Requirement is created:

Template v3
      ↓
Requirement
      ↓
Snapshot

If the Template later becomes v4, old Requirements remain tied to the snapshot/version used when they were generated.

25.45 System Library and Company Library

The platform has:

System Library

and:

Company Library

Company users can use System Library content.

If they need to customize it, they can copy it into their Company Library.

25.46 Publishing

For Company Library content:

Any member of the Company can publish.

There is no separate:

Company Admin

role required for publishing.

There is also no dedicated publish permission for ordinary Company Members.

The user must simply be a member of that Company.

25.47 System Publishing

System Library content is managed through the System side/dashboard.

This is separate from Company Library publishing.

25.48 Library + Template + Rule Architecture

The overall architecture is:

                 Library
                    │
                    ↓
              Library Items
                    │
          ┌─────────┴─────────┐
          ↓                   ↓
      Templates             Rules
          │                   │
          └─────────┬─────────┘
                    ↓
            Requirement Engine
                    ↓
                 Renderer
                    ↓
              Final Output
25.49 Complete Generation Flow
User
 ↓
Select Library Items
 ↓
Selection State
 ↓
Validation
 ↓
Load Template
 ↓
Load Rules
 ↓
Evaluate Rules
 ↓
Resolve Variables
 ↓
Generate Components
 ↓
Render
25.50 Example

Library:

Authentication
 └── Login
      ├── Email
      ├── Password
      └── Remember Me

Template:

As a {{actor}},
I want to {{action}},
so that {{benefit}}.

Values:

actor = customer
action = login using email and password
benefit = securely access the account

Generated User Story:

As a customer,
I want to login using email and password,
so that I can securely access the account.

If Remember Me is selected, its Rule can add a dedicated Acceptance Criterion.

25.51 Separation of Responsibilities

The Rule Engine and Renderer are separate.

Rule Engine

Answers:

What should happen?
Renderer

Answers:

How should it be displayed?

Example:

Rule Engine:
Generate Acceptance Criterion X

Then:

Renderer:
Render Acceptance Criterion X

This separation is required for maintainability and testing.

25.52 Data Model — Template

Initial structure:

Template
├── id
├── libraryId
├── name
├── description
├── type
├── version
├── components
├── variables
├── status
├── createdBy
├── createdAt
└── updatedAt
25.53 Data Model — Generation Rule

Initial structure:

GenerationRule
├── id
├── libraryItemId
├── condition
├── action
├── priority
├── status
├── version
├── createdBy
├── createdAt
└── updatedAt
25.54 MVP Decisions
Library Structure:
Generic Tree

Nested Items:
YES

Templates:
Reusable

Variables:
YES

Rules:
Declarative

Conditions:
YES

AND / OR:
YES

Rule Groups:
YES, with limited depth

Actions:
Generate / Show / Hide / Require / Set Value

Rule Versioning:
YES

Template Versioning:
YES

Rule Priority:
YES

Rule Conflict Detection:
YES

Rule Code Execution:
NO

Client-side UI Rules:
YES

Backend Validation:
YES

AI:
Phase 2
25.55 Core Architecture Decision

The system is:

Library
   ↓
Generic Library Items
   ↓
Structured Selection
   ↓
Templates + Rules
   ↓
Requirement Engine
   ↓
Generated Structure
   ↓
Renderer
   ↓
Final User Story

It is not:

Form → Text

The architecture is intentionally designed so AI can be added later without replacing the Core Requirement Engine.

25.56 Module 25 Summary

Module 25 defines the reusable Library, Template, and Rule architecture that powers Requirement generation.

The key principles are:

Generic hierarchical Library Items.
Reusable versioned Templates.
Declarative Generation Rules.
Client-side UI evaluation for fast interaction.
Backend validation and trusted final generation.
System and Company Library support.
Company Members can publish Company content.
No arbitrary code execution in Rules.
Versioning and snapshots protect historical Requirements.
AI remains a Phase 2 feature.
Next Module

Module 26 — Rendering & Export Engine

The next module will define:

Final Requirement rendering.
Live Preview vs Final Render.
Document structure.
Export formats.
Download flow.
Rendering consistency.
Document generation architecture.
How the final rendered file is produced after the Requirement is completed.
"""
path = Path("/mnt/data/module_25_library_template_engine.md")
path.write_text(content, encoding="utf-8")
print(f"Created: {path}")
