# Module 5 — User Story Generation / Rendering

## 1. Purpose

The BA should not write every User Story from scratch.

After the BA:

```text
Project Brief
     +
Select
  ↓
Select
  ↓
Select
  ↓
Requirement
  ↓
Customize
```

The system uses the available Business Context and Requirement Knowledge to generate:

```text
Project Context
      +
Selected Requirement
      +
Project Customization
      ↓
Generation Engine
      ↓
User Story
      +
Acceptance Criteria
```

## 2. Generation Inputs

The Generation Engine uses three main sources.

### 2.1 Project Brief

- Business Problem
- Project Objective
- Target Users
- Business Context
- High-Level Scope
- Out of Scope
- Additional Notes

### 2.2 Library Knowledge

Example:

```text
Authentication
 → Login
   → Email & Password
     → Invalid Credentials
```

The Requirement may contain:

- Description
- Preconditions
- Main Flow
- Alternative Flows
- Exception Flows
- Business Rules
- User Story Template
- Acceptance Criteria
- Dependencies

### 2.3 Project Customization

The BA may modify or add:

- Business Rules
- Flows
- Description
- Client-specific Requirements
- Notes

## 3. Generation Input Model

Conceptually:

```text
Project Brief
      +
Requirement Context
      +
Requirement Knowledge
      +
Project Customization
      ↓
Generation Engine
```

## 4. User Story Structure

The basic User Story structure is:

```text
As a [persona],
I want to [action],
so that [business value].
```

The system should support reusable templates rather than relying on one hard-coded template.

Example:

```text
As a customer,
I want to reset my password,
so that I can regain access to my account.
```

## 5. Persona

The system needs to identify the Actor / Persona relevant to the Requirement.

Example Project Brief:

```text
Target Users:
- Customer
- Restaurant Owner
- Delivery Driver
- Admin
```

Requirement:

```text
Place Order
```

Actor:

```text
Customer
```

Generated Story:

```text
As a customer, I want to place an order...
```

The BA may need to specify or override the Persona during Requirement customization or generation.

## 6. AI Is Not the Only Source

The generation process should not depend entirely on AI-generated text.

The system should combine:

```text
Structured Knowledge
        +
Templates
        +
Business Rules
        +
Project Context
        +
AI (where useful)
```

AI is an assistance/generation layer, not the single source of truth.

This improves:

- Predictability
- Validation
- Traceability
- Consistency

## 7. Acceptance Criteria

Every generated User Story in the MVP should include Acceptance Criteria.

Example:

User Story:

```text
As a customer,
I want to log in using my email and password,
so that I can access my account.
```

Acceptance Criteria:

```text
AC-01
Given the customer has a valid account
When the customer enters valid credentials
Then the system should authenticate the customer.

AC-02
Given the customer enters invalid credentials
When the customer submits the login form
Then the system should reject the login attempt.

AC-03
Given the customer has exceeded the allowed failed attempts
When the customer tries to log in
Then the system should prevent authentication.
```

## 8. Business Rules → Acceptance Criteria

Business Rules must influence the generated Acceptance Criteria.

Example:

Business Rule:

```text
Account is locked after 5 failed attempts.
```

The generated Acceptance Criteria should reflect that rule.

The system should not generate only generic criteria while silently ignoring important Business Rules.

## 9. Main Flow → Acceptance Criteria

Example Main Flow:

1. User enters email.
2. User enters password.
3. User submits login.
4. System validates credentials.
5. System authenticates user.

Possible Acceptance Criteria:

```text
Given the user has valid credentials
When the user submits the login form
Then the system should authenticate the user.
```

## 10. Alternative Flow → Acceptance Criteria

Example:

Alternative Flow:

1. User selects "Remember Me".
2. System keeps the session active.

Possible Acceptance Criteria:

```text
Given the user has entered valid credentials
When the user selects Remember Me
Then the system should maintain the authenticated session.
```

## 11. Exception Flow → Acceptance Criteria

Example:

Exception Flow:

```text
Account is locked.
```

Possible Acceptance Criteria:

```text
Given the user's account is locked
When the user attempts to log in
Then the system should reject the login attempt.
```

## 12. BA Review

Generation does not mean the result is final.

The workflow is:

```text
Generate
   ↓
Result
   ↓
Review
   ├── Accept
   ├── Edit
   └── Regenerate
```

The BA remains responsible for reviewing the generated result.

## 13. Regeneration

The BA can regenerate a User Story if the generated result is not satisfactory.

Example:

```text
Generate
   ↓
User Story
   ↓
Regenerate
```

Future versions may support instructions such as:

- Make it more specific
- Use business language
- Add missing edge cases

For MVP, simple regeneration is sufficient.

## 14. User Story Status

Recommended MVP statuses:

- Draft
- Reviewed
- Approved

Lifecycle:

```text
Generated
   ↓
Draft
   ↓
Reviewed
   ↓
Approved
```

## 15. Generated Output Is Project-Specific

If the BA edits a generated User Story inside a Project:

```text
Project A
└── User Story
```

it must NOT modify the Library Template.

Concept:

```text
Library User Story Template
        ↓
Generated User Story
        ↓
BA Review
        ↓
Final Project User Story
```

## 16. One Requirement Can Produce Multiple User Stories

The system must not assume:

```text
1 Requirement = 1 User Story
```

A complex Requirement may produce multiple User Stories.

Example:

```text
Online Payment
     ↓
     ├── Successful Payment
     ├── Failed Payment
     ├── Payment Retry
     └── Payment Confirmation
```

The system should support:

```text
Requirement
     ↓
Multiple User Stories
```

## 17. User Story ↔ Requirement Traceability

Every User Story should retain its source Requirement.

Example:

```text
US-001
   ↓
Project Requirement
   ↓
Invalid Credentials
   ↓
System Library
   ↓
Authentication → Login → Email & Password
```

This supports future:

- SRS
- Test Cases
- Estimation
- Pricing
- Reporting

## 18. Generated Result

Example:

User Story

```text
Title:
Customer Login with Invalid Credentials

Story:
As a customer,
I want the system to reject invalid credentials,
so that unauthorized users cannot access my account.
```

Acceptance Criteria:

```text
AC-01
Given the customer has an existing account
When the customer enters invalid credentials
Then the system should reject the login attempt.

AC-02
Given the customer has failed login attempts
When the customer reaches the allowed limit
Then the system should lock the account.
```

The UI may also display:

```text
Source Requirement:
Authentication → Login → Email & Password → Invalid Credentials

Business Rules:
2

Acceptance Criteria:
3
```

## 19. No Silent Information Loss

If a Requirement contains:

- 5 Business Rules
- 3 Alternative Flows
- 2 Exception Flows

the generation process should not silently ignore them.

The system should either:

- Represent them in the generated output.
- Or warn the BA that some information was not represented.

Example:

```text
⚠ 2 Business Rules were not represented
   in the generated Acceptance Criteria.
```

This gives the BA visibility and maintains trust in the generated output.

## 20. BR-US-001 — Explicit Generation Selection

The system shall allow the Business Analyst to explicitly select which Project Requirements should be used to generate User Stories.

After Project Requirements are selected:

```text
Selected Requirements
        ↓
Choose Requirements for Generation
        ↓
Generate
```

The system must not automatically generate User Stories for every selected Project Requirement.

## 21. Requirement Selection vs Generation Selection

There are two different selection states.

**Selected for Project**

Means the Requirement belongs to the Project.

```text
☑ Invalid Credentials
```

**Selected for Generation**

Means the BA wants to generate a User Story for it.

```text
☑ Invalid Credentials
```

Example:

```text
Project Requirements

├── Valid Login
│   └── Generate: ✓
│
├── Invalid Credentials
│   └── Generate: ✓
│
├── Email Registration
│   └── Generate: ✗
│
└── Failed Payment
    └── Generate: ✗
```

## 22. BR-US-002 — Generate Multiple User Stories

The BA can select multiple Requirements and generate User Stories in one action.

Example:

```text
☑ Requirement A
☑ Requirement B
☑ Requirement C

        ↓

Generate

        ↓

US-001
US-002
US-003
```

## 23. BR-US-003 — Generate Individual User Story

The BA can generate a User Story for a single Requirement.

Example:

```text
Invalid Credentials
        ↓
Generate User Story
```

## 24. BR-US-004 — Existing Generated User Story

If a Requirement already has a generated User Story, the system should not accidentally create a duplicate every time the BA clicks Generate.

Example:

```text
Invalid Credentials
│
├── User Story
│   └── US-014
│
└── Status: Draft
```

The system may show:

```text
User Story already exists.

[Open Existing]
[Regenerate]
[Create Another]
```

## 25. BR-US-005 — Regeneration

If the BA chooses Regenerate, the system generates a new version/result.

For MVP, the simplest behavior is:

```text
Current Story
     ↓
Regenerate
     ↓
Replace Draft
```

The architecture should remain compatible with future version history.

## 26. BR-US-006 — BA Review

After generation:

```text
Generated
    ↓
Draft
    ↓
BA Review
    ↓
Approved
```

The BA can:

- Edit User Story
- Edit Acceptance Criteria
- Add Acceptance Criteria
- Remove Acceptance Criteria
- Regenerate

## 27. BR-US-007 — MVP Generation Output

In the MVP, generating a selected Requirement shall produce a User Story + Acceptance Criteria.

The BA does not need to choose an Output Type in the MVP.

```text
Select Requirements
        ↓
Generate
        ↓
┌──────────────────────┐
│ User Story           │
│                      │
│ Acceptance Criteria  │
└──────────────────────┘
```

## 28. Future Output Types

The architecture should allow future outputs such as:

```text
Requirement
    │
    ├── User Story
    ├── Acceptance Criteria
    ├── SRS
    ├── Use Case
    ├── Test Scenarios
    ├── Estimation
    ├── Development Tasks
    └── Proposal / Pricing
```

These are outside the MVP.

## 29. Final Module 5 Workflow

```text
Project
   ↓
Project Brief
   ↓
Library
   ↓
Select → Select → Select
   ↓
Project Requirement
   ↓
Customize
   ↓
Select Requirements for Generation
   ↓
Generate
   ↓
User Story
+
Acceptance Criteria
   ↓
BA Review
   ↓
Edit / Regenerate
   ↓
Approve
```

## 30. Core Product Principle

The central concept of the platform remains:

**Everything is explicit selection.**

Selection exists at multiple stages:

1. Select Library Branch
2. Select Child Nodes
3. Select Requirements for Project
4. Select Requirements for Generation

The BA remains in control of what enters the Project and what gets transformed into User Stories.

## 31. Module 5 Decisions Confirmed

- User Stories are generated from Project Context + Requirement Knowledge + Project Customization.
- Acceptance Criteria are generated alongside User Stories in the MVP.
- Structured Knowledge and Templates are primary inputs; AI is an assisting layer.
- Business Rules, Main Flows, Alternative Flows, and Exception Flows should influence generation.
- Generated output must not silently lose important Requirement information.
- The BA can review, edit, and regenerate generated content.
- One Requirement may produce multiple User Stories.
- Every User Story must retain traceability to its source Requirement.
- The BA explicitly chooses which Requirements should be generated.
- A Requirement can exist in the Project without having a User Story generated for it.
- The BA can generate one or multiple User Stories.
- Existing generated Stories should not be duplicated accidentally.
- In the MVP, the only Generation Output is User Story + Acceptance Criteria.
- SRS, Use Cases, Test Scenarios, Estimation, Pricing, and other outputs are Future Scope.
