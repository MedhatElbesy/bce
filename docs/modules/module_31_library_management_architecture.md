from pathlib import Path

content = """# Module 31 — Library Management Architecture

## 31.1 Objective

Define the Library architecture for the System Library and Company Library.

Core concepts:

```text
Library
│
├── System Library
└── Company Library

Technology:

Frontend: React
Backend: NestJS
Database: MongoDB
31.2 Library Structure

There are two main Library scopes:

System Library
Company Library

The System Library is shared according to system access rules.

The Company Library belongs to a specific Company.

31.3 System Library

The System Library contains reusable, general-purpose building blocks.

Examples:

Authentication
├── Login
├── Register
└── Forgot Password

Payment
├── Stripe
├── PayPal
└── Cash

Notifications
├── Email
├── SMS
└── Push Notification
31.4 Company Library

Each Company has its own isolated Library.

Company A
└── Company Library

Company B
└── Company Library

Company A cannot access Company B's Library in the MVP.

31.5 Library Item Types

The Library supports:

Feature
Flow
Template
Rule

These types can be expanded later without changing the overall Library architecture.

31.6 Feature

A Feature represents a functionality or capability.

Example:

Authentication

with:

Login
Register
Forgot Password
Email Verification
31.7 Flow

A Flow represents a sequence of business or system steps.

Example:

Checkout Flow
Cart
 ↓
Address
 ↓
Payment
 ↓
Order Creation
 ↓
Confirmation
31.8 Template

Templates provide reusable structures.

Examples:

User Story Template
SRS Template
API Requirement Template
31.9 Rule

Rules represent business rules or constraints.

Examples:

User cannot checkout without an address.
Payment must be completed before order confirmation.
31.10 Library Item Scope

Each Library Item has a scope:

system
company

If:

scope = system

then:

companyId = null

If:

scope = company

then:

companyId = valid Company
31.11 System Library Visibility
Individual Context
Individual
 ↓
System Library
Company Context
Company Context
 ↓
System Library
+
Company Library
31.12 Company Library Visibility

A Company Member can access the Company Library of the active Company.

Company A Context
 ↓
Company A Library

Company B's Library is not accessible.

31.13 Company Library Isolation
Company A
└── Library A

Company B
└── Library B

Cross-Company Library access is not supported in the MVP.

31.14 Who Can Create Library Items?
System Library

System-level management is responsible for creating and managing System Library content.

Company Library

Any active Company Member can create Company Library Items.

Company Member
 ↓
Create
 ↓
Company Library
31.15 Editing

Company Members can edit Company Library Items they own according to the agreed ownership workflow.

Example:

Member A creates Item A
Member B creates Item B

Member A can edit Item A.

Member B can edit Item B.

31.16 Publishing

Any active Company Member can publish Company Library content.

Draft
 ↓
Publish

There is no:

Publish Permission

and no:

Admin Approval

workflow.

31.17 Library Item Lifecycle

Basic lifecycle:

Draft
 ↓
Published
 ↓
Updated
 ↓
Published

An archived state may be added later.

31.18 Draft

A newly created Library Item starts as:

status = draft

Example:

Feature
Name: Login
Status: Draft
31.19 Publish

When the Item is ready:

Draft
 ↓
Publish

it becomes:

Published

and can be used by the Requirement Builder according to its scope.

31.20 Editing Published Items

Published Items should not simply be overwritten without preserving history.

Recommended flow:

Published
 ↓
Edit
 ↓
New Version / Updated Draft
 ↓
Publish

This supports later Version Management.

31.21 Library Item Versioning

A Library Item can have versions:

Feature
├── Version 1
├── Version 2
└── Version 3

Versioning details can be expanded in a later module.

31.22 Library Item Structure

Initial structure:

LibraryItem
├── id
├── name
├── description
├── type
├── scope
├── companyId
├── parentId
├── createdBy
├── updatedBy
├── status
├── version
├── createdAt
└── updatedAt
31.23 Parent / Child Relationship

Library Items can have a parent:

parentId

Example:

Authentication
parentId = null

Login
parentId = Authentication

Email Login
parentId = Login
31.24 Nested Library Items

Nested structures are a core Product requirement.

Example:

Authentication
 ↓
Login
 ↓
Authentication Method
 ├── Email
 ├── Phone
 └── Social Login

This supports the nested selection experience in the Requirement Builder.

31.25 Library Tree

The React frontend can render the Library as a Tree:

Authentication
├── Login
│   ├── Email
│   ├── Phone
│   └── Social Login
├── Register
└── Forgot Password
31.26 Selection

The User can select a Library Item:

☑ Login

Then its nested options can appear:

Login
├── ☑ Email
├── ☐ Phone
└── ☐ Social Login

The complete selection behavior will be defined in the Library Item Builder module.

31.27 Library Search

The Library should support:

Search
Filter
Category
Type
Status

Example:

Search: payment

Possible results:

Stripe Payment
PayPal Payment
Cash Payment
Checkout Payment Flow
31.28 Library Filters

Possible filters:

Type
Category
Status
Created By

Inside Company Context, the User can also filter by:

Source
├── System
└── Company
31.29 System + Company Library View

Inside Company Context:

┌─────────────────────────────────────┐
│ Library                             │
│                                     │
│ [System] [Company]                  │
│                                     │
│ Authentication                      │
│ Payment                             │
│ Orders                              │
└─────────────────────────────────────┘
31.30 System Library Reuse

Company Members can use System Library Items in Requirements.

System Library
       ↓
Requirement Builder
       ↓
Company Project

A System Library Item does not automatically become a Company Item.

31.31 Company Library Reuse

Company Library Items can be used inside Projects belonging to the same Company.

Company Library
       ↓
Requirement Builder
       ↓
Company Project
31.32 Cross-Company Reuse

The MVP does not support:

Company A Library
        X
Company B

Cross-Company reuse.

31.33 System Library Modification

Company Members cannot directly modify System Library Items.

Example:

System:
Login

A Company Member cannot directly edit the System version.

31.34 Clone System Item

A Company can create its own version by cloning a System Item:

System Library Item
 ↓
Clone
 ↓
Company Library

Example:

System:
Login

Company:
Custom Login

The cloned Item becomes an independent Company Library Item.

31.35 Clone Ownership

After cloning:

scope = company
companyId = currentCompany
createdBy = currentUser

The cloned Item belongs to the Company.

31.36 Company Library Publishing
Create
 ↓
Draft
 ↓
Edit
 ↓
Publish

Any active Company Member can perform Publish.

31.37 System Publishing

System Library publishing follows the System-level management workflow.

System-level rules are separate from Company Member rules.

31.38 Library API Architecture

Suggested endpoints:

GET    /libraries/system/items
GET    /companies/:companyId/library/items

POST   /companies/:companyId/library/items
GET    /companies/:companyId/library/items/:itemId
PATCH  /companies/:companyId/library/items/:itemId

POST   /companies/:companyId/library/items/:itemId/publish
POST   /companies/:companyId/library/items/:itemId/clone
31.39 NestJS Structure

Suggested:

LibraryModule
├── LibraryController
├── LibraryService
├── LibraryRepository
├── LibraryItem
├── LibraryCategory
└── DTOs
31.40 MongoDB Model

Example:

{
  "_id": "...",
  "name": "Login",
  "description": "User authentication login",
  "type": "feature",
  "scope": "company",
  "companyId": "...",
  "parentId": null,
  "createdBy": "...",
  "updatedBy": "...",
  "status": "published",
  "version": 1
}
31.41 Library Security

Every Company Library request must validate:

Authenticated User
+
Active Company Membership
+
Company ID
+
Item Ownership / Access
31.42 Library and Projects

Projects do not own the original Library Items.

The relationship is:

Library
 ↓
Requirement Builder
 ↓
Requirement

The Requirement stores the selected/configured data needed to reproduce its result.

31.43 Library Item vs Requirement

These concepts must remain separate.

Library Item

Reusable building block.

Requirement

A specific business requirement created for a Project.

31.44 Library → Requirement

Example:

System Library
   ↓
Login Feature
   ↓
Select Email
   ↓
Select Password
   ↓
Requirement Builder
   ↓
User Login Requirement
31.45 Final Library Architecture
                         Library
                            │
                ┌───────────┴───────────┐
                ↓                       ↓
         System Library          Company Library
                │                       │
        ┌───────┼───────┐       ┌───────┼───────┐
        ↓       ↓       ↓       ↓       ↓       ↓
     Feature   Flow   Template Feature  Flow   Rule
        │
        ↓
    Nested Items
        │
        ↓
Requirement Builder
        │
        ↓
    Requirement
31.46 Final Decisions
System Library:
YES

Company Library:
YES

Individual Access to System Library:
YES

Company Access to System Library:
YES

Company Access to Company Library:
YES

Cross-Company Library Access:
NO

Library Item Types:
Feature
Flow
Template
Rule

Nested Library Items:
YES

Parent / Child:
YES

Search:
YES

Filtering:
YES

Draft:
YES

Publish:
YES

Any Company Member Can Publish:
YES

Publish Permission:
NO

Company Admin:
NO

Complex RBAC:
NO — MVP

createdBy:
YES

updatedBy:
YES

Company Isolation:
YES

System Item Direct Editing by Company Member:
NO

Clone System Item to Company:
YES

Library Item Versioning:
YES

Requirement and Library Item:
Separate Concepts

AI:
Phase 2
31.47 Module 31 Summary

Module 31 establishes the Library architecture.

Key principles:

The system has a System Library.
Every Company can have its own Company Library.
Individual Users can use the System Library.
Company Members can use both System and Company Libraries.
Company Libraries are isolated from each other.
Library Items can be Features, Flows, Templates, or Rules.
Library Items support nested parent/child structures.
Nested structures are essential for the Requirement Builder.
Company Members can create and edit their own Company Library Items.
Any active Company Member can publish.
There is no separate Publish Permission.
There is no Company Admin.
System Library Items cannot be directly modified by Company Members.
System Items can be cloned into a Company Library.
Library Items support Draft and Published states.
Versioning is supported.
createdBy and updatedBy are tracked.
Library Items and Requirements are separate concepts.
The Requirement Builder consumes Library Items to construct Requirements.
AI remains a Phase 2 feature.
Next Module

Module 32 — Library Item Builder & Nested Selection Engine

This module will define:

Feature structure
Options
Nested Options
Conditional Options
Selection Rules
Configuration
Dependencies
Validation
Requirement Builder integration
"""
path = Path("/mnt/data/module_31_library_management_architecture.md")
path.write_text(content, encoding="utf-8")
print(path)
