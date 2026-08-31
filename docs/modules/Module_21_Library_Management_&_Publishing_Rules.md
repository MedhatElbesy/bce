from pathlib import Path

content = r"""# Module 21 — Library Management & Publishing Rules

## 21.1 Objective

Define how users create, edit, organize, publish, archive, and use Library Items.

The Library is the core of the platform and is based on an unlimited recursive tree.

```text
Create
   ↓
Edit
   ↓
Organize
   ↓
Publish
   ↓
Use in Requirements
21.2 Library Types

The platform has two primary Library types:

System Library
Company Library
System Library

A platform-level Library:

System
  ↓
System Library
  ↓
Library Items
Company Library

A Library belonging to a Company:

Company
  ↓
Company Library
  ↓
Library Items
21.3 Library Item Creation

A Library Item contains information such as:

name
type
parentId
content
displayOrder
status
createdBy

Root Item:

parentId = null

Child Item:

parentId = parentItemId
21.4 Unlimited Nesting

The Library must not be restricted to a fixed number of levels.

Instead of:

Feature
  ↓
Flow
  ↓
SubFlow
  ↓
Scenario

the platform supports:

Item
 ↓
Child
 ↓
Child
 ↓
Child
 ↓
...

Example:

Authentication
 ↓
Login
 ↓
Email
 ↓
Validation
 ↓
Password
 ↓
Policy
 ↓
...
21.5 Item Type

The type describes the business meaning of the item.

Examples:

feature
flow
scenario
rule
behavior

The type does not determine the item's position in the tree.

An item can have children regardless of its type if the business structure allows it.

21.6 Create Root Item

Example:

Name:
Authentication

Type:
Feature

Result:

Authentication
parentId = null
21.7 Create Child Item

If the user is inside:

Authentication

and creates:

Login

the result is:

Authentication
    ↓
Login

The Backend stores:

parentId = Authentication.id
21.8 Edit Item

A Member can edit an item according to the ownership and Company rules.

Example:

Authentication

becomes:

User Authentication

For published content, meaningful changes should create a new Library Item Version rather than breaking the existing version.

Edit
 ↓
New Library Version
21.9 Draft vs Published

Library Items support lifecycle states such as:

Draft
Published
Archived

Basic flow:

Create
 ↓
Draft
 ↓
Edit
 ↓
Publish
21.10 Company Publishing

Any Member of the Company can publish Company Library content.

There is no required:

Company Admin

role for publishing.

Example:

Company
 ├── Ahmed
 ├── Mohamed
 └── Ali

Any Company Member can perform publishing actions according to the agreed ownership rules.

Company Member
      ↓
Create / Edit
      ↓
Publish
21.11 System Library Publishing

The System Library is a platform-level resource.

Its management and publishing are handled through the System Dashboard and the platform-level System Library rules.

System Dashboard
      ↓
System Library
      ↓
Create / Edit / Publish
21.12 Ownership

Each Library Item records:

createdBy

The Library itself defines its scope:

System

or:

Company

Example:

Company Library
      ↓
Authentication
      ↓
createdBy = Mohamed
21.13 Creator vs Library Owner

These are different concepts.

Creator

The user who created the item:

createdBy
Library Owner

The entity that owns the Library:

System

or:

Company

Therefore:

Mohamed created the item

does not mean:

Mohamed owns the Company Library
21.14 Member Editing Rule

The Company permission model remains intentionally simple.

Core rule:

Member
   ↓
Can edit their own resources

If a user is invited and becomes a Company Member:

Invite
 ↓
User becomes Company Member
 ↓
User can access Company resources available to Members
21.15 Publishing Rule

Publishing does not require:

Admin Approval

or:

Owner Approval

for Company Library content.

Company Member
       ↓
Edit
       ↓
Publish
21.16 Archive Instead of Hard Delete

Library Items should not be permanently deleted by default.

Instead:

Active
 ↓
Archived

Example:

status = archived

This preserves historical references used by existing Requirements.

21.17 What Happens to Children?

Example:

Authentication
    ↓
Login
       ↓
Email Login

If Login is archived:

Login
 ↓
Archived

The children remain stored.

They become unavailable for new selections through the normal Library tree, while existing Requirements remain valid.

21.18 Published Item Versioning

Suppose:

Authentication
Version 1

is used by:

Requirement A
Requirement B
Requirement C

If the item is changed:

Authentication
Version 2

existing Requirements continue referencing:

Version 1

New Requirements can use:

Version 2
21.19 Reordering

Members can change the order of sibling items.

Before:

Authentication
Payment
Booking

After:

Booking
Authentication
Payment

Use:

displayOrder

to persist the order.

21.20 Moving Items

An item can be moved to another parent.

Before:

Authentication
   ↓
Login

After:

Security
   ↓
Login

The primary structural change is:

parentId

The Backend must validate the move before saving it.

21.21 Circular Reference Protection

The system must prevent circular trees.

Invalid example:

Authentication
 ↓
Login
 ↓
Authentication

Move validation:

New Parent
      ↓
Check descendants
      ↓
Is New Parent a descendant of Current Item?
      ↓
YES → Reject
NO  → Move
21.22 Duplicate Names

Duplicate names should not be allowed among siblings.

Invalid:

Authentication
 ├── Login
 └── Login

Rule:

Same Library
+
Same Parent
+
Same Name
=
Not Allowed

The same name can exist under different parents:

Authentication
   ↓
Login

Customer
   ↓
Login
21.23 Library Search

The Library should support search.

Example:

Search: Login

Possible results:

Authentication → Login
Security → Admin Login
Customer → Login

Search helps users locate an item without changing the underlying tree structure.

21.24 Library Item Details

An Item Details view can display:

Name
Type
Description
Parent
Children
Version
Status
Created By
Updated At
21.25 Library Tree API

Initial API examples:

Get Root Items
GET /api/v1/libraries/{libraryId}/items?parentId=null
Get Children
GET /api/v1/library-items/{itemId}/children
Create Item
POST /api/v1/libraries/{libraryId}/items
Update Item
PATCH /api/v1/library-items/{itemId}
Archive Item
POST /api/v1/library-items/{itemId}/archive
Publish Item
POST /api/v1/library-items/{itemId}/publish
21.26 Versioning API

When a meaningful Library change requires a new version:

POST /api/v1/library-items/{itemId}/versions

The Backend creates:

Version N + 1
21.27 Company Access Validation

Every Company Library request must validate membership.

Authenticated User
        ↓
Is Company Member?
        ↓
YES → Continue
NO  → 403 Forbidden
21.28 System Library Access

System Library access does not depend on Company Membership.

System Library
      ↓
Platform-level Access Rules
21.29 Publishing Flow

Company Library:

Create Item
      ↓
Draft
      ↓
Edit
      ↓
Publish
      ↓
Published Version

System Library:

Create
      ↓
Draft
      ↓
Edit
      ↓
Publish
      ↓
System Library Version
21.30 Library → Requirement

After publishing:

Library Item
      ↓
Available for Selection
      ↓
User selects it
      ↓
Requirement Builder
      ↓
Snapshot
21.31 Important Separation

The following must remain separate concepts:

Library Item

and:

Requirement Selection

The Library is reusable source content.

The Requirement stores a snapshot of what the user selected at the time the Requirement version was created.

21.32 Final Architecture
                    LIBRARY
                       │
            ┌──────────┴──────────┐
            ↓                     ↓
      System Library       Company Library
            │                     │
            ↓                     ↓
      Library Items         Library Items
            │                     │
            └──────────┬──────────┘
                       ↓
               Recursive Tree
                       ↓
             Dynamic Selection
                       ↓
              Requirement Builder
21.33 Module 21 Final Decisions
Library Types:
System
Company

Hierarchy:
Recursive

Depth:
Unlimited

Parent Relation:
parentId

Item Type:
Metadata

Company Admin:
NOT required

Company Publishing:
Any Member can publish

Company Membership:
Required for Company access

Ownership:
createdBy + Library ownership

Delete:
Archive

Versioning:
YES

Published Content:
Versioned

Reordering:
YES

Moving Items:
YES

Circular References:
Prevented

Duplicate Sibling Names:
Not allowed

Search:
YES

Lazy Loading:
YES

Requirement Snapshot:
YES

AI:
Phase 2
21.34 Module 21 Summary

The Library is the reusable knowledge structure of the platform:

System / Company Library
        ↓
Recursive Library Items
        ↓
Versions
        ↓
Publish
        ↓
Dynamic Selection
        ↓
Requirement Builder
        ↓
Requirement Snapshot

The next module is:

Module 22 — Authentication, Authorization & Account Architecture
"""
path = Path("/mnt/data/module_21_library_management_publishing_rules.md")
path.write_text(content, encoding="utf-8")
print(path)
