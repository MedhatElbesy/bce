from pathlib import Path

content = """# Module 32 — Library Item Builder & Nested Selection Engine

## 32.1 Objective

Define the dynamic engine used to build Library Items and their nested options.

Core idea:

> Library Items must be dynamic and configurable instead of hardcoded.

Technology:

```text
Frontend: React
Backend: NestJS
Database: MongoDB
32.2 Dynamic Library Item

A Library Item can contain:

Library Item
├── Basic Information
├── Sections
├── Options
├── Nested Options
├── Conditions
├── Rules
└── Preview
32.3 Basic Information

Every Item starts with:

Name
Description
Type
Category
Scope

Example:

Name:
User Authentication

Type:
Feature

Category:
Authentication
32.4 Item Type

Supported types:

Feature
Flow
Template
Rule

The Builder in this module focuses mainly on:

Feature
Flow
32.5 Feature Structure

Example:

Authentication
├── Authentication Method
├── Password
└── Security

Each section can contain Options.

32.6 Option

An Option is a selectable value inside a Feature or Flow.

Example:

Authentication Method
├── Email
├── Phone
└── Social Login
32.7 Nested Option

An Option can contain child Options.

Example:

Social Login
├── Google
├── Facebook
└── Apple

The resulting structure can be:

Feature
 ↓
Option
 ↓
Nested Option
 ↓
Nested Option
32.8 Unlimited Logical Nesting

The architecture should support multiple nesting levels:

Feature
 ↓
Option
   ↓
Option
      ↓
Option
         ↓
Option

The UI can introduce practical limits later if needed for better UX.

32.9 Selection Types

Each Option can define a selection type:

Single Select
Multi Select
Boolean
Text
Number
32.10 Single Select

The User selects one value:

Authentication Method

○ Email
○ Phone
○ Social Login
32.11 Multi Select

The User can select multiple values:

Supported Platforms

☑ Web
☑ Mobile
☐ Desktop
32.12 Boolean

Example:

Enable 2FA?

☑ Yes

or:

Enable 2FA?
[Toggle]
32.13 Text Input

Example:

Provider Name

[ Stripe ]
32.14 Number Input

Example:

Session Duration

[ 30 ] minutes
32.15 Option Configuration

Each Option can contain:

id
label
description
type
required
defaultValue
parentId
sortOrder
32.16 Required Option

Example:

Authentication Method *

The User must select a value.

32.17 Optional Option

Example:

Enable 2FA

The User can skip it.

32.18 Default Value

An Option can have a default value.

Example:

Session Duration
Default: 30
32.19 Conditional Options

An Option can appear only when another selection is made.

Example:

Authentication Method
├── Email
├── Phone
└── Social Login

When:

Social Login

is selected, show:

Social Providers
├── Google
├── Facebook
└── Apple
32.20 Condition

Basic condition structure:

IF
Selected Option
IS
Value
THEN
Show Option

Example:

IF Authentication Method = Social Login
THEN Show Social Providers
32.21 Conditional Tree
Authentication
│
├── Authentication Method
│   ├── Email
│   ├── Phone
│   └── Social Login
│       │
│       └── Social Providers
│           ├── Google
│           ├── Facebook
│           └── Apple
32.22 Multiple Conditions

An Option can depend on multiple conditions.

Example:

IF Authentication = Email
AND 2FA = Enabled
THEN Show Email OTP Settings
32.23 Condition Operators

Initial operators:

equals
notEquals
contains
in
notIn
greaterThan
lessThan

The engine should be extensible for additional operators later.

32.24 Selection Rules

Rules validate selections.

Examples:

At least one Payment Method is required.
Cannot select Cash and Online Payment together.
32.25 Dependency

An Option can depend on another Option.

Example:

Payment Method
 ↓
Stripe
 ↓
Currency

Currency configuration appears only when Stripe is selected.

32.26 Option Visibility

Each Option can have:

visibility

Initial values:

always
conditional
32.27 Option State

Possible UI states:

visible
hidden
disabled

Example:

Google
[Disabled]
32.28 Builder Structure
Library Item Builder
├── Item Information
├── Sections
├── Options
├── Nested Options
├── Conditions
├── Rules
└── Preview
32.29 Builder UI

Suggested UI:

┌──────────────────────────────────────────────┐
│ Feature Builder                              │
├──────────────────────────────────────────────┤
│ Name: Authentication                         │
│ Type: Feature                                │
│                                              │
│ Options                                      │
│                                              │
│ ├─ Authentication Method                     │
│ │   ├─ Email                                 │
│ │   ├─ Phone                                 │
│ │   └─ Social Login                          │
│ │       ├─ Google                            │
│ │       ├─ Facebook                          │
│ │       └─ Apple                             │
│                                              │
│ [+ Add Option]                               │
│                                              │
│ [Preview] [Save Draft] [Publish]             │
└──────────────────────────────────────────────┘
32.30 Add Option

Clicking:

+ Add Option

opens:

Option Name
Description
Selection Type
Required
Default Value
32.31 Add Child Option

An Option can expose:

⋮
 ↓
Add Child

Example:

Social Login
 ↓
Add Child
 ↓
Social Providers
32.32 Drag & Drop

The Builder should preferably support:

Drag & Drop

for reordering Options.

32.33 Sort Order

Each Option has:

sortOrder

Example:

Email        → 1
Phone        → 2
Social Login → 3
32.34 Sections

Large Features can be divided into Sections.

Example:

Authentication
├── Login Method
├── Security
└── Session
32.35 Section Structure
Section
├── id
├── title
├── description
├── sortOrder
└── options
32.36 Complete Feature Tree
Authentication
│
├── Login Method
│   ├── Email
│   ├── Phone
│   └── Social Login
│       ├── Google
│       ├── Facebook
│       └── Apple
│
├── Security
│   ├── Password
│   ├── 2FA
│   └── CAPTCHA
│
└── Session
    ├── Duration
    └── Remember Me
32.37 Requirement Builder Integration

After publishing:

Library Item
 ↓
Requirement Builder

The Requirement Builder displays the tree:

Authentication
├── Login Method
│   ├── ☑ Email
│   ├── ☐ Phone
│   └── ☐ Social Login
│
└── Security
    ├── ☑ Password
    └── ☐ 2FA
32.38 Selection Result

Selections become a Configuration.

Example:

{
  "feature": "authentication",
  "loginMethod": "email",
  "password": true,
  "twoFactor": false
}
32.39 Configuration vs Library Item

These are separate concepts.

Library Item

is the reusable definition.

Configuration

contains the User's selections for a specific Requirement.

The same Library Item can be reused with different configurations.

32.40 Example

Library:

Payment
├── Method
│   ├── Stripe
│   ├── PayPal
│   └── Cash

Requirement A:

Stripe

Requirement B:

PayPal

Both use the same Library Item.

Their configurations are different.

32.41 Configuration Snapshot

When a Requirement is saved:

Library Item
      ↓
Selection
      ↓
Configuration Snapshot
      ↓
Requirement

The snapshot preserves the selected/configured data.

32.42 Why Snapshot?

Suppose the Library currently contains:

Payment
├── Stripe
├── PayPal
└── Cash

A Requirement selects:

Stripe

Later the Library Item changes and Stripe is removed.

The old Requirement must still remain valid.

Therefore the Requirement keeps a snapshot of its configuration.

32.43 Validation

Before saving:

Validate Structure
 ↓
Validate Required Options
 ↓
Validate Conditions
 ↓
Validate Rules
 ↓
Save
32.44 Required Validation

If:

Authentication Method = Required

and no value is selected:

Authentication Method is required.
32.45 Conditional Validation

If:

Social Login

is selected and:

Social Provider

is required, the User must select a Provider.

32.46 Rule Validation

Example:

Stripe
+
Cash

is not allowed.

The engine returns:

These options cannot be selected together.
32.47 Builder Save States

The Builder supports:

Draft
Published

Flow:

Create
 ↓
Draft
 ↓
Edit
 ↓
Save
 ↓
Publish
32.48 Preview

Before publishing:

Preview

shows the BA how the Item will appear in the Requirement Builder.

Builder
 ↓
Preview
 ↓
Requirement Selection UI
32.49 Preview Example
Authentication

Authentication Method
○ Email
○ Phone
○ Social Login

Security
☐ 2FA

Session Duration
[30]
32.50 Builder APIs

Suggested endpoints:

POST   /library/items
GET    /library/items/:itemId
PATCH  /library/items/:itemId

POST   /library/items/:itemId/options
PATCH  /library/options/:optionId
DELETE /library/options/:optionId

POST   /library/options/:optionId/children

POST   /library/items/:itemId/publish

Company routes can include companyId according to the API convention.

32.51 MongoDB Structure

Example:

{
  "_id": "...",
  "name": "Authentication",
  "type": "feature",
  "scope": "company",
  "companyId": "...",
  "status": "draft",
  "sections": [
    {
      "title": "Login Method",
      "options": [
        {
          "label": "Email",
          "type": "single",
          "required": false
        },
        {
          "label": "Social Login",
          "type": "single",
          "children": [
            {
              "label": "Google",
              "type": "boolean"
            },
            {
              "label": "Facebook",
              "type": "boolean"
            }
          ]
        }
      ]
    }
  ]
}
32.52 Embedded vs Separate Collections

Two approaches are possible:

Option A

Store the complete Tree inside the Library Item document.

Option B

Store Options as separate documents.

For the MVP, use:

Embedded Structure

because a Library Item is normally loaded and edited as a complete Tree.

32.53 Why Embedded?

The natural structure is:

Feature
 ↓
Sections
 ↓
Options
 ↓
Children

These elements are usually read together.

MongoDB is well suited to this document structure.

32.54 Future Scalability

If the Library becomes extremely large or advanced collaboration/versioning is required, parts of the model can be separated later.

For MVP:

Embedded

is simpler and faster to implement.

32.55 Final Decisions
Dynamic Library Builder:
YES

Feature Builder:
YES

Flow Builder:
YES

Nested Options:
YES

Unlimited Logical Nesting:
YES

Single Select:
YES

Multi Select:
YES

Boolean:
YES

Text:
YES

Number:
YES

Required Options:
YES

Default Values:
YES

Conditional Options:
YES

Multiple Conditions:
YES

Dependencies:
YES

Rules:
YES

Drag & Drop:
YES

Sections:
YES

Preview:
YES

Draft:
YES

Publish:
YES

Configuration:
YES

Requirement Snapshot:
YES

AI:
NO — Phase 2

MongoDB:
YES

Embedded Tree:
YES — MVP

Complex RBAC:
NO — MVP
32.56 Complete Architecture
                     Library Item
                          │
                    ┌─────┴─────┐
                    ↓           ↓
                 Sections      Rules
                    │
                    ↓
                 Options
                    │
              ┌─────┴─────┐
              ↓           ↓
         Conditions     Children
              │           │
              └─────┬─────┘
                    ↓
              Selection Engine
                    │
                    ↓
              Configuration
                    │
                    ↓
            Configuration Snapshot
                    │
                    ↓
               Requirement
32.57 Module 32 Summary

Module 32 defines the engine that turns Library Items into dynamic, configurable structures.

The main principle is:

Do not hardcode every Feature. Store the Feature definition dynamically and let the engine render and validate it.

Instead of:

if feature == authentication
...

we use:

Library Item Definition
        ↓
Dynamic Tree
        ↓
Selection Rules
        ↓
Configuration

This allows the BA to build new Features without requiring a Developer to implement custom logic for every Feature.

Next Module

Module 33 — Requirement Builder & Requirement Generation

This module will define:

Project
 ↓
Select Library
 ↓
Select Feature
 ↓
Select Nested Options
 ↓
Configure
 ↓
Generate Requirement
 ↓
User Story
 ↓
Acceptance Criteria
 ↓
Save Requirement

It will also define how Requirements are generated from selections without AI in the MVP.
"""

path = Path("/mnt/data/module_32_library_item_builder_nested_selection_engine.md")
path.write_text(content, encoding="utf-8")

print(f"Created: {path}")
