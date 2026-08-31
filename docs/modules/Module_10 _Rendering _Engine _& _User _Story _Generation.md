# Module 10 — Rendering Engine & User Story Generation

## 10.1 Objective

The Rendering Engine converts a structured Requirement into:

- User Story
- Acceptance Criteria

The MVP uses a deterministic, Rule/Template-Based Rendering Engine.
AI is postponed to Phase 2.

---

## 10.2 Rendering Sources

The Rendering Engine receives four main sources:

1. **Project Context**
   - Actor
   - Action
   - Goal

2. **Library Selection**
   - Selected Nodes
   - Recursive Selection Tree

3. **Library Snapshot**
   - Snapshot of the selected Library content at the time the Requirement is saved

4. **Custom Content**
   - Business Rules
   - Behaviors
   - Expected Results
   - Custom Acceptance Criteria

Pipeline:

```text
Requirement
    |
    +-- Project Context
    +-- Library Selection
    +-- Library Snapshot
    +-- Custom Content
    |
    v
Rendering Engine
    |
    +-- User Story
    +-- Acceptance Criteria
```

## 10.3 User Story Template

The MVP starts with the standard User Story format:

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

## 10.4 Actor

The Actor is defined in the Requirement Context.

Example:

```text
Actor:
Customer
```

The Renderer uses it as:

```text
As a customer,
```

The BA can select an existing Actor or provide a new one.

## 10.5 Action

The Action can be:

### Manual

The BA writes the Action directly.

Example:

```text
Log in using email and password
```

### Library-Assisted

The Library Selection can suggest the Action.

Example:

```text
Authentication
    -> Login
        -> Email & Password
```

Possible suggested Action:

```text
Log in using email and password
```

The BA can modify the suggested Action.

## 10.6 Goal

The Goal is defined by the BA.

Example:

```text
Goal:
Access my account
```

Result:

```text
As a customer,
I want to log in using my email and password,
so that I can access my account.
```

## 10.7 Library Content → Acceptance Criteria

Library Nodes can contain structured content such as:

- Behavior
- Expected Result
- Business Rules

Example:

```text
Node:
Invalid Credentials

Behavior:
Reject invalid credentials.

Expected Result:
Display an error message.

Business Rule:
Do not expose sensitive authentication information.
```

Possible rendered Acceptance Criteria:

1. The system should reject invalid credentials.
2. The system should display an appropriate error message.
3. The system should not expose sensitive authentication information.

## 10.8 Structured Acceptance Criteria

Acceptance Criteria should not be stored only as plain text.

The internal structure is:

```text
Acceptance Criterion
    - Given
    - When
    - Then
    - Source
```

Example:

```text
Given:
The user is on the login page.

When:
The user enters invalid credentials.

Then:
The system rejects the login attempt
and displays an appropriate error message.
```

This keeps Acceptance Criteria structured and reusable.

## 10.9 MVP Acceptance Criteria Format

The MVP uses the Given / When / Then format.

Example:

```text
Given the user is on the login page

When the user enters valid credentials

Then the system should authenticate the user
and allow access to the account.
```

Another example:

```text
Given the user is on the login page

When the user enters invalid credentials

Then the system should reject the login attempt
and display an appropriate error message.
```

## 10.10 Business Rules

Business Rules can be converted into Acceptance Criteria.

Example:

```text
Business Rule:
After 5 consecutive failed login attempts,
lock the account for 15 minutes.
```

Rendered:

```text
Given the account has reached 5 consecutive
failed login attempts

When another login attempt is made

Then the system should lock the account
for 15 minutes.
```

## 10.11 Custom Acceptance Criteria

If the BA writes an Acceptance Criterion manually, the system does not have to rewrite it.

Example:

```text
Custom Acceptance Criteria:
User must receive an email after the account is locked.
```

It can be included directly in the final output.

## 10.12 Acceptance Criteria Ordering

The default ordering is:

1. Main / Happy Path
2. Alternative Scenarios
3. Error Scenarios
4. Business Rules
5. Custom Acceptance Criteria

Example:

```text
Acceptance Criteria

1. Successful Login
2. Invalid Credentials
3. Account Locked
4. Security Rules
5. Custom Client Rule
```

## 10.13 Multiple Selected Nodes

If the BA selects multiple nodes:

```text
Authentication
    -> Login
        -> Email & Password
            -> Valid Credentials
            -> Invalid Credentials
            -> Account Locked
```

The Renderer combines the relevant structured content and produces:

```text
User Story
+
Acceptance Criterion 1
+
Acceptance Criterion 2
+
Acceptance Criterion 3
```

## 10.14 Parent Nodes vs Context Nodes

The system distinguishes between:

### Selected Node

The BA explicitly selected the node.

```text
Payment [Selected]
```

Its own content can be rendered.

### Context Node

The node exists only to provide hierarchy/context.

```text
Payment
    -> Credit Card [Selected]
```

Here:

```text
Payment      = Context
Credit Card  = Selected
```

The Renderer must not render Payment-specific content merely because Payment is a parent.

## 10.15 Duplicate Content

Different Nodes may contain identical content.

The Renderer should perform deduplication.

Instead of:

1. Display error message.
2. Display error message.

The output should contain:

1. Display an appropriate error message.

## 10.16 Conflicting Rules

A Library rule may conflict with a Project-specific Custom Rule.

Example:

```text
Library:
Lock account after 5 attempts.

Custom:
Lock account after 3 attempts.
```

Decision:

Custom Project Requirement takes priority over the Library Default.

Therefore:

```text
Final:
Lock account after 3 attempts.
```

## 10.17 Override vs Additional Rule

Custom Rules have two possible behaviors:

### Override

The Custom Rule replaces the Library Rule.

```text
Library:
5 attempts

Custom:
3 attempts

Final:
3 attempts
```

### Additional

The Custom Rule is added without replacing the Library Rule.

```text
Library:
Lock after 5 attempts.

Custom:
Send email when account is locked.

Final:
Lock after 5 attempts.
+
Send email when locked.
```

The Requirement model should support distinguishing:

```text
Rule Type:
- Override
- Additional
```

## 10.18 Live Rendering

The Preview updates immediately when the BA changes:

- Actor
- Action
- Goal
- Library Selection
- Custom Content

Flow:

```text
Library Selection
        |
        v
Client State
        |
        v
Rendering Engine
        |
        v
Live Preview
```

No Backend request is required for every UI action.

## 10.19 Rendering Engine Is Not AI

For the MVP:

```text
NO AI
```

The Renderer depends on:

- Templates
- Structured Content
- Business Rules
- Ordering Rules
- Variables

## 10.20 Rendering Templates

Templates should be configurable.

User Story:

```text
As a {{actor}},
I want to {{action}},
so that {{goal}}.
```

Acceptance Criteria:

```text
Given {{given}}

When {{when}}

Then {{then}}
```

This allows future template customization.

## 10.21 Future Templates

Potential future output formats:

- Classic User Story
- BDD
- SRS
- Functional Requirement
- Use Case
- Technical Requirement

The MVP does not need to support all of these.

## 10.22 Rendering Output Model

The Generated Output should remain structured internally:

```text
Rendered Requirement
    |
    +-- User Story
    |     +-- Actor
    |     +-- Action
    |     +-- Goal
    |
    +-- Acceptance Criteria
          +-- Criterion 1
          +-- Criterion 2
          +-- Criterion 3
```

The UI can then display this as readable text.

## 10.23 Source Data vs Rendered Output

The system must clearly separate:

Source Data

from:

Rendered Output

The Rendered Output is not the source of truth.

The structured Requirement remains the source of truth:

```text
Requirement
    |
    +-- Source Data
    |
    +-- Rendered Output
```

If the BA changes the source data, the Renderer generates the updated output.

## 10.24 Client-Side Rendering Rules

Changes that should happen client-side:

- Select Node
- Unselect Node
- Change Selection
- Edit Actor
- Edit Action
- Edit Goal
- Add Custom Content
- Edit Custom Content
- Preview Rendering

These actions should update the UI immediately.

## 10.25 Backend Operations

Backend communication is required for important persistence operations:

- Create Requirement
- Update Requirement
- Auto Save Draft
- Load Requirement
- Export
- Synchronization / persistence

The MVP should avoid unnecessary Backend Requests for every selection action.

## 10.26 Final Rendering Pipeline

```text
Requirement
     |
     +--------------+--------------+
     |              |              |
     v              v              v
  Context      Selection Tree    Custom
     |              |            Content
     |              v              |
     |          Snapshots          |
     |              |              |
     +--------------+--------------+
                    |
                    v
            Normalize Data
                    |
                    v
            Apply Business Rules
                    |
                    v
           Resolve Overrides
                    |
                    v
           Remove Duplicates
                    |
                    v
          Apply Ordering Rules
                    |
                    v
            Apply Templates
                    |
                    v
            Generated Output
                    |
           +--------+--------+
           |                 |
           v                 v
      User Story    Acceptance Criteria
```

## 10.27 Core Architecture

The current MVP architecture is:

```text
System Library
       +
Company Library
       |
       v
Recursive Selection
       |
       v
Requirement Builder
       |
       +-- Project Context
       |
       +-- Custom Content
       |
       v
Library Snapshot
       |
       v
Rendering Engine
       |
       +-- User Story
       |
       +-- Acceptance Criteria
       |
       v
Live Preview
       |
       v
Export
```

## 10.28 Key Business Decisions

The following decisions are confirmed for Module 10:

- Rendering is Rule/Template-Based in the MVP.
- AI is postponed to Phase 2.
- Actor, Action, and Goal are part of the Requirement Context.
- Library Content can generate or support Acceptance Criteria.
- Acceptance Criteria are structured internally.
- Given / When / Then is the MVP Acceptance Criteria format.
- Custom Acceptance Criteria can be added directly.
- Parent Nodes can be Context Nodes and should not automatically contribute their own content.
- Duplicate generated content should be removed.
- Custom Project Rules override Library defaults when explicitly configured as overrides.
- Custom Rules can be either Override or Additional.
- Rendering happens client-side for immediate preview.
- Backend is used for persistence and important operations.
- Structured Requirement data is the source of truth.
- Generated output is derived from the Requirement data.
