from pathlib import Path

content = r"""# Module 17 — Library Architecture & Recursive Selection Engine

## 17.1 Core Concept

The Library is the core reusable knowledge base of the product.

The main product interaction is:

```text
Select → Select → Select → Select → ...

The Library is implemented as a recursive tree with unlimited depth.

Example:

Authentication
├── Login
│   ├── Email & Password
│   │   ├── Valid Credentials
│   │   └── Invalid Credentials
│   └── Social Login
│       ├── Google
│       └── Facebook
└── Registration
    ├── Email Registration
    └── Phone Registration

There is no fixed maximum number of levels.

17.2 Library Types

The MVP has two main Library types:

Library
├── System Library
└── Company Library
System Library

Owned by the platform and shared as reusable system knowledge.

Company Library

Owned by a specific Company and available to its Members.

17.3 Library Item

Every node in the Library Tree is a LibraryItem.

Example:

Authentication

is one Library Item.

Login

is another Library Item.

Their relationship is:

Authentication
      └── Login

using:

parentId
17.4 Why parentId?

The Library must not be limited to fixed levels such as:

featureId
flowId
subFlowId
scenarioId

Instead, every item uses:

parentId

Example:

Authentication
parentId = null
Login
parentId = Authentication.id
Email & Password
parentId = Login.id
Invalid Credentials
parentId = EmailPassword.id

This allows:

Unlimited Depth
17.5 Recursive Structure

Example:

Authentication
   ↓
Login
   ↓
Email & Password
   ↓
Invalid Credentials

MongoDB representation:

Authentication
parentId: null

Login
parentId: Authentication

Email & Password
parentId: Login

Invalid Credentials
parentId: Email & Password
17.6 Library Item Types

The type field describes the business meaning of an item.

Possible types:

feature
flow
subFlow
scenario
rule
behavior

The type does NOT determine the tree level.

For example:

Authentication
type = feature

Login
type = flow

Invalid Credentials
type = scenario

New types can be added later without changing the recursive architecture.

17.7 Selection UX

The user starts with a Library selection.

Example:

Select Feature
[ Authentication ▼ ]

After selecting:

Select Flow
[ Login ▼ ]

Then:

Select Scenario
[ Invalid Credentials ▼ ]

The next Select is generated dynamically based on the selected item's children.

17.8 Dynamic Selects

The frontend must NOT hard-code a fixed number of Select components.

Avoid:

Select Feature
Select Flow
Select SubFlow
Select Scenario

Instead use:

Selection 1
   ↓
Selection 2
   ↓
Selection 3
   ↓
Selection 4
   ↓
...

The React application generates the next selection dynamically.

17.9 Frontend Selection State

Suggested state:

{
  "selections": [
    {
      "itemId": "auth",
      "name": "Authentication"
    },
    {
      "itemId": "login",
      "name": "Login"
    },
    {
      "itemId": "invalid-password",
      "name": "Invalid Credentials"
    }
  ]
}

The array represents the complete selected path.

17.10 Selection Algorithm
Load Root Items
      ↓
User Selects Item
      ↓
Add Item To Selection Path
      ↓
Request Children
      ↓
Has Children?
   ┌──┴──┐
  Yes    No
   ↓      ↓
Show    Selection
Next    Complete
Select

If the selected item has children, the next selection level is displayed.

If it has no children, the current selection path is complete.

17.11 API — Load Root Items

Example:

GET /api/v1/libraries/{libraryId}/items?parentId=null

This returns only root-level items.

17.12 API — Load Children

Example:

GET /api/v1/library-items/{itemId}/children

The response contains only the direct children of the selected item.

17.13 Lazy Loading

The complete Library tree must NOT be loaded on the initial request.

Correct flow:

Load Root
   ↓
User Selects
   ↓
Load Children
   ↓
User Selects
   ↓
Load Children
   ↓
...

This is Lazy Loading.

17.14 Why Lazy Loading?

A Library can become very large.

For example:

10,000+ Library Items

Loading everything at once would increase:

Response size
Memory usage
Initial loading time
React rendering work

Lazy Loading keeps the initial request small and loads only what the user needs.

17.15 Removing a Selection

Selections are dependent on previous selections.

Example:

Authentication
 ↓
Login
 ↓
Email & Password
 ↓
Invalid Credentials

If the user changes Login, all selections after it must be removed.

Result:

Authentication
 ↓
New Login

This keeps the Selection Path consistent.

17.16 Selection Path

The complete path should be preserved:

[
  "Authentication",
  "Login",
  "Email & Password",
  "Invalid Credentials"
]

The path is useful for:

Rendering
Snapshot creation
Breadcrumbs
Editing
Auditing
Debugging
17.17 Breadcrumb

The UI can show:

Authentication
/
Login
/
Email & Password
/
Invalid Credentials

This helps the user understand their current location inside the Library.

17.18 Library Item Content

A Library Item is more than just a name.

It may contain reusable content such as:

Expected Behavior
User Story Fragment
Acceptance Criteria
Business Rules

Example:

Invalid Credentials

Expected Behavior:
The system should reject invalid credentials
and display an appropriate error message.
17.19 Selection vs Snapshot

Selecting a Library Item is not the same as permanently storing its current database record.

During Requirement creation:

Library Selection
       ↓
Requirement Snapshot

Example:

{
  "libraryItemId": "123",
  "versionId": "v2",
  "path": [
    "Authentication",
    "Login",
    "Invalid Credentials"
  ],
  "content": {
    "expectedBehavior": "...",
    "acceptanceCriteria": []
  }
}
17.20 Why Snapshot?

The Library can change over time.

Example:

Invalid Credentials
Version 1

Later:

Invalid Credentials
Version 2

Existing Requirements must not unexpectedly change.

Therefore:

Requirement
   ↓
Historical Library Snapshot

New Requirements can use the latest version.

17.21 System Library and Company Library

The same Recursive Selection Engine is used for both:

System Library
      ↓
Recursive Selection Engine

and:

Company Library
      ↓
Recursive Selection Engine

The difference is primarily:

Ownership
Access
Publishing Rules
17.22 React Components

Suggested reusable components:

LibrarySelector
├── SelectionLevel
├── LibrarySelect
├── SelectionPath
├── Breadcrumb
└── SelectedItems

SelectionLevel is reusable and generated dynamically.

17.23 React Selection Flow
LibrarySelector
       ↓
Load Root Items
       ↓
SelectionLevel #1
       ↓
User Selects
       ↓
SelectionLevel #2
       ↓
User Selects
       ↓
SelectionLevel #3
       ↓
...
17.24 Backend Flow

For a children request:

GET Children
      ↓
NestJS
      ↓
Validate Library Access
      ↓
Find Items by:
libraryId + parentId
      ↓
Return Children

MongoDB query concept:

{
  "libraryId": "...",
  "parentId": "..."
}

Recommended index:

{ libraryId: 1, parentId: 1 }
17.25 Ordering

Each Library level supports explicit ordering using:

displayOrder

Example:

Authentication
displayOrder: 1

Payment
displayOrder: 2

Booking
displayOrder: 3

Children:

Login
displayOrder: 1

Registration
displayOrder: 2
17.26 Publishing and Versions

When a Library Item is published:

Draft
 ↓
Publish
 ↓
Version Created
 ↓
Published

Example:

Login
├── v1
├── v2
└── v3

A Requirement can reference:

v2

even when the current Library version is:

v3
17.27 Core Architectural Rule

The Library is NOT a fixed hierarchy.

Incorrect assumption:

Feature
 → Flow
   → SubFlow
     → Scenario

Correct architecture:

Item
 → Child
   → Child
     → Child
       → ...

The business type is metadata only.

17.28 Complete User Flow
Create Requirement
        ↓
Select System Library
        ↓
Authentication
        ↓
Login
        ↓
Email & Password
        ↓
Invalid Credentials
        ↓
React generates Live Preview
        ↓
Add Custom Content
        ↓
Save Requirement
        ↓
NestJS validates access
        ↓
Create Library Snapshot
        ↓
Render Requirement
        ↓
Save MongoDB
17.29 Module 17 Final Decisions
Library:
Recursive Tree

Relationship:
parentId

Depth:
Unlimited

Selection:
Dynamic Select → Select → Select

Loading:
Lazy Loading

Frontend:
React Client-Side Selection

Backend:
NestJS REST API

Database:
MongoDB

Ordering:
displayOrder

History:
Library Item Versions

Requirement:
Library Snapshot

Rendering:
Deterministic

AI:
Phase 2
17.30 Module 17 Summary

The Library is the core of the product.

The complete concept is:

Library
   ↓
Recursive Tree
   ↓
Dynamic Selection
   ↓
Selection Path
   ↓
Requirement Builder
   ↓
Snapshot
   ↓
Rendering

This architecture allows the product to grow from a small Library into a very large reusable knowledge base without changing the fundamental selection model.
"""

path = Path("/mnt/data/module_17_library_architecture_recursive_selection_engine.md")
path.write_text(content, encoding="utf-8")
print(f"Created: {path}")
