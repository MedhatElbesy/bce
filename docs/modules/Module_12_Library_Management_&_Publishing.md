# Module 12 — Library Management & Publishing

## 12.1 Objective

The Library is the core knowledge base of the product.

Instead of starting every project from scratch, the BA can reuse structured business knowledge:

```text
Library
   ↓
Features
   ↓
Flows
   ↓
Sub-Flows
   ↓
Scenarios / Rules / Behaviors / Results
   ↓
Requirement Builder
   ↓
User Story
```

## 12.2 Library Types

The system has two main Library types:

```text
Library
│
├── System Library
│
└── Company Library
```

### System Library

A shared Library provided by the system and available to subscribers according to their subscription type.

### Company Library

A private Library owned by a Company and used by its members.

## 12.3 Individual Subscriber

An Individual subscriber can use the System Library:

```text
Individual
   ↓
System Library
   ↓
Requirement Builder
```

The Individual can reuse System Library content while creating Requirements.

## 12.4 Company Subscriber

A Company subscriber can use both Libraries:

```text
Company
│
├── System Library
│
└── Company Library
```

Company members can use reusable content from both sources when building Requirements.

## 12.5 Recursive Library Structure

The Library is not a flat list.

It is a hierarchical, recursive structure.

Example:

```text
Authentication
│
├── Registration
│   ├── Email Registration
│   │   ├── Valid Data
│   │   ├── Invalid Data
│   │   └── Duplicate Email
│   │
│   └── Social Registration
│       ├── Google
│       └── Facebook
│
├── Login
│   ├── Email & Password
│   │   ├── Valid Credentials
│   │   ├── Invalid Credentials
│   │   └── Account Locked
│   │
│   └── Social Login
│       ├── Google
│       └── Facebook
│
└── Forgot Password
    ├── Email
    ├── OTP
    └── Reset Password
```

The structure supports:

```text
Select → Select → Select → Select
```

The depth is not hardcoded to only Feature → Flow → Sub-Flow.

## 12.6 Library Item

Every node in the Library is a Library Item.

Example:

```text
Authentication
Login
Email & Password
Invalid Credentials
```

Each is a Library Item with its own data and relationship to its parent.

## 12.7 Library Item Types

The MVP supports the following conceptual types:

- Feature
- Flow
- Sub-Flow
- Scenario
- Business Rule
- Behavior
- Expected Result
- Acceptance Criteria

Not every item must use every type.

Example:

```text
Feature
   ↓
Flow
   ↓
Scenario
```

A Scenario may contain:

- Business Rules
- Behaviors
- Expected Results
- Acceptance Criteria

## 12.8 Feature

A Feature represents a high-level business capability.

Examples:

- Authentication
- Payment
- Order Management
- Notifications
- User Management

A Feature can contain multiple Flows.

## 12.9 Flow

A Flow represents a business process inside a Feature.

Example:

```text
Authentication
├── Login
├── Registration
└── Forgot Password
```

Each of these can be represented as a Flow.

## 12.10 Sub-Flow

A Flow can contain additional levels when the business process requires them.

Example:

```text
Login
│
├── Email & Password
├── Social Login
└── OTP Login
```

The hierarchy is recursive and can continue when needed.

## 12.11 Library Item Content

A Library Item can contain structured content such as:

```text
Library Item
│
├── Name
├── Type
├── Description
├── Parent
├── Children
│
├── Business Rules
├── Behaviors
├── Expected Results
└── Acceptance Criteria
```

Different item types can have different content.

## 12.12 Parent / Child Relationship

Each child item references its parent.

Conceptually:

```text
Authentication
parent_id = null

Login
parent_id = Authentication.id

Email & Password
parent_id = Login.id
```

This allows the Library to support arbitrary nesting.

## 12.13 Example of Item Content

A Scenario can contain:

```text
Invalid Credentials

Behavior:
Reject the login attempt.

Expected Result:
Display an appropriate error message.

Business Rule:
Do not expose sensitive authentication information.
```

This structured content can later be consumed by the Rendering Engine.

## 12.14 Selection Behavior

The Requirement Builder exposes the Library progressively.

Example:

```text
Authentication
      ↓
Login
      ↓
Email & Password
      ↓
Invalid Credentials
```

At every level, the user selects from the available child items.

This is the core interaction model:

```text
Select
  ↓
Select
  ↓
Select
  ↓
Select
```

## 12.15 Progressive Disclosure

The system should not show the entire Library tree at once.

Instead, it should show the children of the current selection.

Example:

```text
Authentication
      ↓
Available Children

[ Login ]
[ Registration ]
[ Forgot Password ]
```

After selecting Login:

```text
Login
      ↓
Available Children

[ Email & Password ]
[ Social Login ]
[ OTP Login ]
```

This keeps the UI manageable even when the Library becomes very large.

## 12.16 Breadcrumb

The BA should always know the current Library path.

Example:

```text
Authentication
  / Login
  / Email & Password
```

At a deeper level:

```text
Authentication
  / Login
  / Email & Password
  / Invalid Credentials
```

## 12.17 Library Search

Because the Library can become very large, Search is required.

Example:

```text
Search Library
[ invalid credentials ]
```

The result should show the complete path:

```text
Authentication
→ Login
→ Email & Password
→ Invalid Credentials
```

The system should not display only:

```text
Invalid Credentials
```

The Full Path provides context and helps the BA identify the correct item.

## 12.18 Library Selection Snapshot

When a BA uses Library content inside a Requirement, the Requirement should store a Snapshot of the selected Library content.

Flow:

```text
Library
   ↓
Selected Node
   ↓
Snapshot
   ↓
Requirement
```

The Requirement should not depend indefinitely on the current state of the Library.

## 12.19 Why Snapshot Is Required

Example:

Today:

```text
Invalid Credentials

Expected Result:
Display an error message.
```

A BA creates a Requirement.

Later, the Library is changed:

```text
Invalid Credentials

Expected Result:
Display a generic security-safe error message.
```

The old Requirement must not automatically change.

It continues using the content captured when it was created.

## 12.20 Library Versioning

Library Items should support versions.

Example:

```text
Invalid Credentials
Version: 1
```

After an update:

```text
Invalid Credentials
Version: 2
```

A Requirement can store:

```text
Source Node:
Invalid Credentials

Source Version:
1
```

This preserves historical Requirement accuracy.

## 12.21 System Library Publishing

System Library content follows a publishing lifecycle:

```text
Create / Edit Library Content
        ↓
Validate
        ↓
Publish
        ↓
System Library
```

The System Library is the shared reusable knowledge base of the platform.

## 12.22 Company Library

Each Company has its own Library:

```text
Company
└── Company Library
    ├── Features
    ├── Flows
    └── Scenarios
```

Company Library content can represent business knowledge specific to the Company or its domain.

Example:

```text
Restaurant Management
├── Table Management
├── Kitchen Orders
├── POS
├── Inventory
└── Delivery
```

## 12.23 Company Publishing

Any Company Member can create and publish Library content according to the Company's available functionality.

There is no separate:

```text
Company Admin Only
```

publishing role.

The product does not introduce a dedicated Company Admin role.

## 12.24 Publishing to System Library

Company content may be published to the System Library according to the platform's publishing rules.

Conceptually:

```text
Company Library
       ↓
Publish to System
       ↓
System Library
```

Publishing does not remove the original Company Library content.

## 12.25 Points

Library usage does not consume Points.

Example:

```text
Select Requirement
    ↓
No Points Deduction
```

The BA can use available Library content according to the subscription plan.

If the Points/Contribution model is enabled, Points are related to contribution or publishing rather than normal Requirement usage.

Conceptually:

```text
Create useful Library content
        ↓
Publish
        ↓
Contribution
        ↓
Earn Points
```

The exact Points rules are handled by the Subscription/Pricing module.

## 12.26 Subscription Plan Limits

Plans can have limits such as:

```text
Plan
├── Projects Limit
├── Members Limit
├── Storage Limit
├── Export Limit
└── Library Contribution Limit
```

The exact limits are defined later in the Pricing/Subscription module.

Important:

```text
Library Usage ≠ Points Consumption
```

## 12.27 Library Permissions

```text
Individual Subscriber
System Library
   ↓
Use

Company Subscriber
System Library
   ↓
Use

Company Library
   ↓
Use + Contribute
```

There is no separate Company Admin role.

## 12.28 Company Library Ownership

If Mohamed creates:

```text
Restaurant Reservation
```

inside the Company Library:

```text
Company
└── Restaurant Reservation
     Created By: Mohamed
```

The Library Item belongs to the Company.

The creator is stored separately for tracking and ownership history.

## 12.29 Editing Company Library Items

Company Library Items belong to the Company, while the creator is recorded.

A member can edit their own Company Library content according to the access rules established for the Company.

The system should distinguish between:

- Company Ownership
- Created By

## 12.30 Publishing Does Not Delete the Original

If a Company publishes an item to the System Library:

```text
Company Library
    └── Restaurant Reservation

System Library
    └── Restaurant Reservation
```

The original Company Library item remains available.

The published System version is treated as a separate Library representation with its own ownership, version, and source information.

## 12.31 Using System Content as a Company Base

A Company can customize System Library knowledge without modifying the System Library itself.

Example:

```text
System Library

Payment
└── Credit Card
```

The Company can use it as a base:

```text
Company Library

Payment
└── Credit Card
    └── Company Custom Rules
```

The System Library remains unchanged.

## 12.32 System Library Isolation

Company customization must not modify the original System Library item.

Example:

```text
System:
Credit Card

Company changes:

Credit Card
+ Company-specific rules
```

The System version remains unchanged.

## 12.33 Library Lifecycle

A Library Item can have a simple MVP lifecycle:

```text
Draft
   ↓
Published
   ↓
Updated
   ↓
New Version
```

The MVP can primarily expose:

- Draft
- Published

while versioning maintains historical versions.

## 12.34 Complete Library Example

```text
Payment
│
├── Cash
│   ├── Payment Successful
│   └── Payment Failed
│
├── Credit Card
│   ├── Card Validation
│   │   ├── Valid Card
│   │   └── Invalid Card
│   │
│   ├── 3D Secure
│   │   ├── OTP Success
│   │   └── OTP Failed
│   │
│   └── Payment Result
│       ├── Success
│       └── Failure
│
└── Wallet
    ├── Balance Validation
    └── Payment Result
```

A BA can select:

```text
Payment
→ Credit Card
→ 3D Secure
→ OTP Failed
```

The selected content is then passed to the Requirement Builder and Rendering Engine.

## 12.35 Core Library Data Model

Conceptually:

```text
Library
│
├── id
├── type
├── owner_type
├── owner_id
└── ...

Library Item:

LibraryItem
│
├── id
├── library_id
├── parent_id
├── type
├── name
├── description
├── version
├── status
├── created_by
└── ...

Library Item Content:

LibraryItemContent
│
├── id
├── library_item_id
├── type
└── content
```

This is a conceptual domain model. The final database schema is defined in the Database & Domain Model module.

## 12.36 Why Content Is Separate

A Library Item can contain multiple content types:

```text
Node
│
├── Business Rules
├── Behaviors
├── Expected Results
└── Acceptance Criteria
```

Separating the content allows the system to remain flexible without creating a large number of fixed columns on the Library Item table.

## 12.37 Final Library Architecture

```text
                         LIBRARY
                            │
               ┌────────────┴────────────┐
               ↓                         ↓
        System Library            Company Library
               │                         │
               │                         │
         Library Items             Library Items
               │                         │
               └────────────┬────────────┘
                            ↓
                     Recursive Tree
                            │
                ┌───────────┴───────────┐
                ↓                       ↓
             Children                Content
                                      │
                         ┌────────────┼────────────┐
                         ↓            ↓            ↓
                      Rules       Behaviors    Results
```

## 12.38 Core Product Flow

```text
                    LIBRARY
                       ↓
              Browse / Search
                       ↓
                Select Node
                       ↓
                Select Child
                       ↓
                Select Child
                       ↓
                    ...
                       ↓
              Final Selection
                       ↓
              Requirement Builder
                       ↓
              Library Snapshot
                       +
              Project Context
                       +
               Custom Content
                       ↓
              Rendering Engine
                       ↓
                 User Story
                       +
              Acceptance Criteria
```

## 12.39 Core Business Decisions

The following decisions are confirmed for the MVP:

- The Library is a hierarchical recursive tree.
- The BA interacts with the Library through a Select → Select → Select flow.
- The system provides a System Library.
- Companies have their own Company Library.
- Individual subscribers can use the System Library.
- Company subscribers can use both System and Company Libraries.
- Company Members can create and publish Company Library content.
- There is no dedicated Company Admin role.
- Library usage does not consume Points.
- Points, if enabled, are related to contribution/publishing rather than Requirement usage.
- Requirements store a Snapshot of Library content used at creation/edit time.
- Updating the Library does not automatically change existing Requirements.
- Library Items support versioning.
- Companies can customize System Library content without modifying the System library source.
- Library search shows the full path to the matching item.
- Library Items can contain Business Rules, Behaviors, Expected Results, and Acceptance Criteria.
- Library Items have Draft/Published states in the MVP.
- Publishing a Company item to the System Library does not delete the Company original.

## 12.40 Module 12 Conclusion

Module 12 defines the reusable knowledge layer that powers the Requirement Builder.

The complete concept is:

```text
System / Company Library
        ↓
Recursive Knowledge Tree
        ↓
Select → Select → Select
        ↓
Library Snapshot
        ↓
Requirement Builder
        ↓
Rendering Engine
        ↓
User Story
+
Acceptance Criteria
```

The Library is therefore not simply a collection of predefined Requirements.

It is a structured, reusable knowledge base from which the BA constructs Project-specific Requirements.
