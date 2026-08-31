# Module 8 — Library Management

## 1. Purpose

The Library is the core knowledge base of the product.

Instead of writing every Requirement from scratch for every new project, the Business Analyst selects reusable Features, Flows, Scenarios, Rules, and other Requirement content from the Library.

The core interaction is:

```text
Select
  ↓
Select inside Select
  ↓
Select inside Select
  ↓
...
  ↓
Requirement Selection Tree
  ↓
User Story Rendering
```

The Library is based on a Recursive Node Structure.

## 2. Library Structure

The Library is divided into:

```text
Library
│
├── System Library
│
└── Company Library
```

**System Library**

Platform-owned reusable knowledge available to users.

Examples:

- Authentication
- Payment
- Notifications
- Orders
- Reservations

**Company Library**

Company-owned reusable knowledge created and maintained by Company Members.

Examples:

```text
Restaurant
└── Table Reservation
    └── Walk-in Reservation
```

## 3. Recursive Library Nodes

The Library does NOT enforce a fixed hierarchy such as:

```text
Category
  ↓
Feature
  ↓
Flow
  ↓
Sub-flow
```

Instead, every Library item is a Node that can contain other Nodes.

```text
Node
├── Node
│   ├── Node
│   └── Node
└── Node
```

This allows any number of nested levels.

Example:

```text
Authentication
└── Login
    └── Email & Password
        ├── Valid Credentials
        └── Invalid Credentials
```

Another example:

```text
Restaurant
└── Reservation
    └── Online
        └── Guest
            └── Without Account
```

There is no fixed maximum hierarchy depth.

## 4. Node Structure

Each Library Node can contain:

```text
Library Node
│
├── Basic Information
│   ├── Name
│   └── Description
│
├── Node Type
│
├── Requirement Content
│   ├── Business Context
│   ├── Behavior
│   ├── Expected Result
│   └── Business Rules
│
├── Parent
│
├── Children
│
└── Metadata
```

## 5. Node Types

For the MVP, the Library supports two main Node Types.

### 5.1 Group Node

A Group Node is primarily used as a container for organizing other Nodes.

Example:

```text
Authentication [Group]
├── Login
├── Registration
├── Logout
└── Forgot Password
```

A Group Node can still be selected.

### 5.2 Requirement Node

A Requirement Node contains reusable Requirement information that can be used when generating a Requirement/User Story.

Example:

```text
Invalid Credentials [Requirement]
```

Possible content:

```text
Description:
The user enters incorrect login credentials.

Behavior:
The system validates the submitted credentials
and rejects the login attempt when they are invalid.

Expected Result:
The user remains on the login screen and receives
an appropriate error message.

Business Rules:
- Credentials must be validated.
- Sensitive authentication information must not
  be exposed in error messages.
```

The Node Type describes the purpose of the Node; it does NOT determine its position in the hierarchy.

## 6. Requirement Content

A Node may contain reusable business knowledge such as:

- Business Context
- Description
- Behavior
- Expected Result
- Business Rules
- Acceptance Criteria
- Other structured Requirement information

Not every Node is required to contain all types of Requirement Content.

A Group Node may simply organize other Nodes.

## 7. Parent / Child Relationship

Every Node may have:

- Parent
- Children

Example:

```text
Authentication
└── Login
    └── Email & Password
        ├── Valid Credentials
        ├── Invalid Credentials
        └── Account Locked
```

The hierarchy is dynamic and recursive.

## 8. Dynamic Selection

The number of Select controls is NOT fixed.

The system generates the next Select dynamically based on the Children of the selected Node.

Example:

```text
Select Feature
      ↓
Authentication
      ↓
Select Children
      ↓
Login
      ↓
Select Children
      ↓
Email & Password
      ↓
Select Children
      ↓
Invalid Credentials
```

Another Feature may require fewer or more levels.

Example:

```text
Payment
  ↓
Credit Card
```

While another may have:

```text
Restaurant
  ↓
Reservation
  ↓
Online
  ↓
Guest
  ↓
Without Account
```

## 9. Multiple Selection

The system supports multiple selections at the same level.

Example:

```text
Payment
├── Credit Card ✓
├── Cash ✓
└── Wallet ✓
```

Another example:

```text
Login
└── Email & Password
    ├── Valid Credentials ✓
    ├── Invalid Credentials ✓
    └── Account Locked ✓
```

Multiple selections can exist at different levels of the same Selection Tree.

## 10. Selection Tree

The BA's choices are stored as a structured Requirement Selection Tree.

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

The Selection Tree is NOT the final User Story.

It is structured input for the Rendering Engine.

```text
Selection Tree
      ↓
Requirement Data
      ↓
Rendering Engine
      ↓
User Story
```

## 11. Selected Node vs Context Node

The system distinguishes between:

**Selected Node**

The Node that the BA explicitly selected.

Example:

```text
Payment
└── Credit Card ✓
```

Here:

```text
Payment       → Context Node
Credit Card   → Selected Node
```

**Context Node**

A Parent Node shown to explain where the selected Node exists in the Library.

It should not automatically be treated as an additional Requirement selection.

## 12. Selecting a Parent

A Parent can also be explicitly selected.

Example:

```text
Payment ✓
```

In this case:

```text
Payment → Selected Node
```

If the BA then selects:

```text
Payment
└── Credit Card ✓
```

the system knows:

```text
Payment       → Context
Credit Card   → Selected
```

unless Payment itself was explicitly selected.

This distinction is important for correct Rendering.

## 13. Removing a Selection

The BA can remove a selected Node.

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

Removing a Child does not remove its Parent.

## 14. Removing a Selected Parent

If a selected Parent is removed, its dependent selections are removed from that Selection Tree.

Example:

```text
Payment
├── Credit Card
│   └── 3D Secure
└── Cash
```

If Payment is removed from the Selection Tree:

```text
Selection Tree = Empty
```

## 15. Library Search

The Library must support Search because the Library can grow significantly.

Example:

```text
Search:
payment
```

Possible results:

- Payment
- Credit Card Payment
- Failed Payment
- Wallet Payment
- Refund Payment

Search results must display the Node's full hierarchy/path.

## 16. Search Result Context

The system must NOT display only the Node name.

Instead:

```text
Payment
└── Credit Card
    └── Failed Payment
```

Another result:

```text
Payment
└── Wallet
    └── Successful Payment
```

Another:

```text
Orders
└── Refund
```

This allows the BA to understand the Node's context before selecting it.

## 17. Library Search Sources

For an Individual Subscriber:

```text
System Library
```

For a Company User:

```text
System Library
+
Company Library
```

The system must respect the access and ownership rules defined in Module 7.

## 18. Company Library Content

Company Members can create reusable content inside the Company Library.

Example:

```text
Company Library
└── Restaurant
    └── Table Reservation
        └── Walk-in Reservation
```

Company Library content is owned by the Company while retaining creator/ownership information.

Example:

```text
Created By: Mohamed
Company: ABC
```

## 19. Editing Company Library Content

A Company Member can edit the Company Library content they own.

Example:

```text
Ahmed
└── Content A
    → Ahmed can edit

Mohamed
└── Content B
    → Mohamed can edit
```

A Member cannot edit another Member's independently owned Company Library content unless a separate access rule explicitly allows it.

The MVP does not introduce a general permission matrix.

## 20. Publishing to System Library

Any Company Member can publish eligible Company Library content to the System Library.

Flow:

```text
Company Library
      ↓
Select Node
      ↓
Publish
      ↓
System Library
```

Publishing does NOT require:

- Company Admin
- Company Owner approval
- Permission assignment
- Approval workflow

Any eligible Company Member can publish.

## 21. Publishing Creates an Independent Copy

When Company Library content is published to the System Library, the System Library receives an independent copy.

Example:

```text
Company Library
└── Custom Wallet
       │
       │ Publish
       ↓
System Library
└── Custom Wallet
```

The two copies are independent.

## 22. Independent Copy Behavior

If the Company modifies its copy:

```text
Company Copy → Changes
System Copy  → No Change
```

If the System Library copy changes:

```text
System Copy  → Changes
Company Copy → No Change
```

The relationship between the copies can be recorded for traceability.

Possible metadata:

- Published From Company
- Original Node
- Published Version
- Published By
- Published At

## 23. Editing Library Nodes

A Node owner can edit the content they are allowed to manage.

Editable information may include:

- Name
- Description
- Requirement Content
- Business Rules
- Expected Result
- Other Node Content

Editing a Company Copy after publishing does not modify the System Copy.

## 24. Deleting Nodes

**Company Library**

An owner can delete a Company Library Node they own.

**System Library**

System Library content is Platform-owned.

Company Members cannot directly delete or modify System Library content as if they owned it.

## 25. Deleting a Parent Node

Deleting a Parent Node also deletes its Child Nodes.

Example:

```text
Payment
└── Credit Card
    ├── Successful Payment
    └── Failed Payment
```

Deleting Credit Card results in:

```text
Credit Card           → Deleted
Successful Payment    → Deleted
Failed Payment        → Deleted
```

The UI must show a confirmation warning before deleting a Parent with Children.

Example:

```text
Are you sure?

Deleting this node will also delete
all child nodes.

[Cancel] [Delete]
```

## 26. Moving Nodes

A Node can be moved to another valid Parent.

Example:

```text
Authentication
└── Login
    └── OTP
```

Move OTP:

```text
Authentication
└── Registration
    └── OTP
```

The Node keeps its Children when moved.

## 27. Moving a Node With Children

Example:

```text
Payment
└── Credit Card
    ├── Successful
    └── Failed
```

Moving Credit Card moves the complete subtree:

```text
New Parent
└── Credit Card
    ├── Successful
    └── Failed
```

## 28. Invalid Tree Operations

The system must prevent circular relationships.

Invalid:

```text
Payment
  ↓
Payment
```

Also invalid:

```text
Payment
└── Credit Card
    └── 3D Secure
```

Moving Payment inside 3D Secure would create a circular tree and must be prevented.

## 29. Move vs Duplicate

The MVP supports both operations.

**Move**

Moves the existing Node and its subtree.

```text
A
└── Payment

      ↓ Move

B
└── Payment
```

**Duplicate**

Creates a new independent copy.

```text
A
├── Payment
└── Payment Copy
```

Duplicated Nodes become independent from the original.

## 30. Client-Specific / Custom Requirement Content

The BA can add custom Requirement Content in addition to Library selections.

Example:

```text
Payment
└── Credit Card
    └── Failed Payment
```

Client-specific rule:

```text
If payment fails 3 consecutive times,
the checkout session is locked for 10 minutes.
```

The final Requirement contains:

```text
Library Content
+
Custom Content
```

## 31. Custom Content Is Project-Specific by Default

Custom Content does NOT automatically become part of the Library.

Example:

```text
Project
└── Requirement
    ├── Library Content
    └── Custom Content
```

The BA can later choose to save reusable Custom Content to the Company Library.

## 32. Save Custom Content to Company Library

A reusable Custom Content item can be promoted into Company knowledge.

Example:

```text
Custom Business Rule
        ↓
Save to Company Library
        ↓
Company Library
└── Checkout Lock Rule
```

This creates reusable Company Library content.

## 33. Requirement Sources

A Requirement can therefore contain two sources:

```text
Requirement
│
├── Library Content
│
└── Custom Content
```

Both sources are combined by the Rendering Engine.

```text
Library Content
       +
Custom Content
       ↓
Rendering Engine
       ↓
User Story
```

## 34. Snapshot Behavior

When Library content is used in a Project Requirement, the Requirement keeps a snapshot of the content used.

Example:

```text
System Library
└── Login
    Version 1
```

BA creates a Requirement using Login:

```text
Project A
└── Requirement 1
    └── Login V1 Snapshot
```

Later the System Library changes:

```text
System Library
└── Login
    Version 2
```

The existing Project Requirement remains based on Version 1.

## 35. Why Snapshot Is Required

Without a snapshot:

```text
Project Requirement
      ↓
Library Reference
      ↓
Library changes
      ↓
Old Requirement changes automatically
```

This is undesirable for Business Analysis documentation.

With a snapshot:

```text
Library
   ↓
Selection
   ↓
Snapshot
   ↓
Project Requirement
```

The Project Requirement remains stable.

## 36. Requirement Editing

The BA can edit a Requirement after creating it.

Example:

Current:

```text
Payment
└── Credit Card
    └── Successful Payment
```

Add:

```text
Failed Payment
```

New Selection:

```text
Payment
└── Credit Card
    ├── Successful Payment
    └── Failed Payment
```

The Requirement and rendered User Story are updated based on the new Selection.

## 37. Core Library Flow

```text
Project
   ↓
Add Requirement
   ↓
Library Builder
   ↓
Browse / Search
   ↓
Select Node(s)
   ↓
Recursive Selection
   ↓
Multiple Selection
   ↓
Selection Tree
   ↓
Snapshot
   ↓
Add Custom Content
   ↓
Project Requirement
   ↓
Render User Story
```

## 38. Library Architecture Summary

```text
                         LIBRARY
                            │
              ┌─────────────┴─────────────┐
              │                           │
       SYSTEM LIBRARY              COMPANY LIBRARY
              │                           │
        Recursive Nodes              Recursive Nodes
              │                           │
              └─────────────┬─────────────┘
                            ↓
                       Search / Browse
                            ↓
                       Select Nodes
                            ↓
                   Multiple + Nested Selection
                            ↓
                     Selection Tree
                            ↓
                         Snapshot
                            ↓
                  + Custom Requirement Content
                            ↓
                      Project Requirement
                            ↓
                     Rendering Engine
                            ↓
                       User Story
```

## 39. Module 8 Core Business Rules

**BR-8.1**
The Library consists of System Library and Company Library.

**BR-8.2**
The Library uses a Recursive Node structure.

**BR-8.3**
There is no fixed maximum hierarchy depth.

**BR-8.4**
Node Type does not determine the Node's position in the hierarchy.

**BR-8.5**
The MVP supports Group and Requirement Node Types.

**BR-8.6**
A Group Node can contain Child Nodes.

**BR-8.7**
A Group Node can also be explicitly selected.

**BR-8.8**
Requirement Nodes can contain reusable Requirement Content.

**BR-8.9**
The number of Select controls is dynamically determined by the Node hierarchy.

**BR-8.10**
Multiple Nodes can be selected at the same level.

**BR-8.11**
Multiple selections can exist across different hierarchy levels.

**BR-8.12**
The system maintains a Requirement Selection Tree.

**BR-8.13**
Selected Nodes and Context Nodes are treated differently.

**BR-8.14**
A Parent is a Context Node when the BA has only selected one of its Children.

**BR-8.15**
Removing a Parent selection removes dependent Child selections.

**BR-8.16**
Removing a Child selection does not automatically remove its Parent.

**BR-8.17**
Library Search displays the full hierarchy/path of each result.

**BR-8.18**
Company Users can search System Library and Company Library.

**BR-8.19**
Company Members can create Company Library content.

**BR-8.20**
Company Members can edit content they own according to the ownership rules.

**BR-8.21**
Any eligible Company Member can publish Company Library content to System Library.

**BR-8.22**
Publishing does not require Admin or Owner approval.

**BR-8.23**
Publishing creates an independent copy in System Library.

**BR-8.24**
Changes to a published Company copy do not affect the System copy.

**BR-8.25**
Changes to the System copy do not affect the Company copy.

**BR-8.26**
Deleting a Parent Node deletes its Child Nodes.

**BR-8.27**
The system must prevent circular Tree relationships.

**BR-8.28**
The MVP supports Move and Duplicate operations.

**BR-8.29**
Custom Requirement Content can be added alongside Library Content.

**BR-8.30**
Custom Requirement Content is Project-specific by default.

**BR-8.31**
Custom Content can be saved to Company Library when the BA chooses to reuse it.

**BR-8.32**
Library Content used by a Project Requirement is captured as a Snapshot.

**BR-8.33**
Later Library changes do not automatically modify existing Project Requirements.

**BR-8.34**
The Requirement Selection Tree is input to the Rendering Engine.

**BR-8.35**
The Library itself is not modified when a BA selects Nodes for a Project Requirement.

## 40. MVP Principle

The MVP should focus on:

```text
Reusable Library
+
Recursive Nodes
+
Dynamic Selects
+
Multiple Selection
+
Selection Tree
+
Search
+
Company Library
+
Publishing
+
Snapshot
+
Custom Requirement Content
+
Deterministic Rendering
```

AI-powered generation is intentionally deferred to a later Phase.

The MVP should first provide predictable and structured User Story generation from the BA's explicit selections.
