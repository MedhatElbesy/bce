# Module 4 — Knowledge Node / Requirement Content

## 1. Purpose

This module defines what information is stored inside the reusable Business Knowledge Library and how selected knowledge becomes a project-specific Requirement.

Core flow:

```text
Library Knowledge
      ↓
Select
      ↓
Project Requirement Snapshot
      ↓
Customize
      ↓
Final Project Requirement
      ↓
User Story + Acceptance Criteria
```

## 2. Node Types

The Library uses hierarchical Nodes.

### 2.1 Container Node

A Container Node is mainly used for organization and navigation.

Example:

```text
Authentication
    ↓
Login
    ↓
Email & Password
```

A Container Node does not necessarily represent a final Requirement.

### 2.2 Requirement / Scenario Node

A Requirement Node contains actual reusable Business Knowledge and can become a Project Requirement.

Example:

```text
Invalid Credentials
```

## 3. Requirement Node Structure

A Requirement Node may contain:

```text
Requirement
│
├── Basic Information
├── Business Description
├── Preconditions
├── Main Flow
├── Alternative Flows
├── Exception Flows
├── Business Rules
├── User Story Template
├── Acceptance Criteria
├── Dependencies
└── Metadata
```

Not every Node must contain every field.

## 4. Basic Information

A Requirement Node may contain:

**Name**

Example:

```text
Invalid Login Credentials
```

**Short Description**

A concise description of the business behavior.

**Detailed Description**

A more detailed explanation of the Requirement.

## 5. Preconditions

Defines what must be true before the Requirement/Flow can happen.

Example:

- User has an existing account.
- User is on the Login page.

## 6. Main Flow

Defines the normal / happy-path business flow.

Example:

1. User enters email.
2. User enters password.
3. User submits the login form.
4. System validates credentials.
5. System authenticates the user.
6. System redirects the user to the dashboard.

## 7. Alternative Flows

Defines valid alternative paths.

Example:

1. User selects "Remember Me".
2. System keeps the session active.

Alternative flows represent valid variations of the business process.

## 8. Exception Flows

Defines error or exceptional scenarios.

Example:

1. User enters invalid password.
2. System rejects authentication.
3. System displays an appropriate error message.
4. Failed attempt is recorded.

## 9. Business Rules

Business Rules define constraints or business behavior.

Example:

- User can make a maximum of 5 failed attempts.
- Account is locked after the fifth failed attempt.
- Account remains locked for 15 minutes.

Business Rules are an important source for User Story and Acceptance Criteria generation.

## 10. User Story Template

A Requirement may contain a reusable User Story Template.

Example:

```text
As a [user],
I want to [action],
so that [business value].
```

Templates can contain variables/placeholders that are later resolved using Project Context and Project-specific information.

## 11. Acceptance Criteria

A Requirement may contain reusable Acceptance Criteria templates.

Example:

```text
Given the user has an existing account
When the user enters invalid credentials
Then the system should reject the login attempt
```

A Requirement may contain multiple Acceptance Criteria.

## 12. Dependencies

Requirements may depend on other Knowledge Nodes or Requirements.

Example:

```text
Place Order
    ↓
Depends On
    ├── User Authentication
    ├── Cart
    └── Payment
```

Dependencies can be used later to warn the BA or support intelligent requirement analysis.

## 13. Metadata

Nodes can contain metadata used for organization and search.

Possible metadata:

- Tags
- Priority
- Status
- Version
- Source
- Created By
- Updated By

Example:

```text
Tags:
- Authentication
- Security
- Login

Priority:
High

Status:
Published

Version:
1.0

Source:
System Library
```

## 14. Rendering Concept

The Library Requirement is the reusable source of Business Knowledge.

The Project provides additional context.

Conceptually:

```text
Project Brief
      +
Selected Knowledge
      +
Project-specific Customization
      ↓
Rendering / Generation
      ↓
User Story
      +
Acceptance Criteria
```

The User Story is an output/representation of the underlying Business Requirement.

It is not the master source of the business knowledge.

## 15. BR-REQ-001 — Project Requirement Snapshot

When a Business Analyst selects a Requirement from any Library, the system shall create a project-specific snapshot of that Requirement.

Concept:

```text
System Library
      │
      │ Select
      ↓
Project Requirement Snapshot
      │
      ├── Customize
      ├── Add Project Context
      └── Generate User Story
```

The Library remains the Master Knowledge source.

## 16. Project Snapshot Independence

The Project Requirement Snapshot is independent from future modifications to the original Library Node.

Example:

```text
System Library
      │
      │ Select
      ↓
Project Snapshot
```

If the System Library changes later:

```text
System Library v2
      ✕
      │
      │ No automatic modification
      ↓
Existing Project Snapshot
      ✓
```

Historical Projects must not silently change.

## 17. BR-REQ-002 — Project-Specific Customization

The Business Analyst shall be able to modify the selected Requirement Snapshot and add project-specific information without affecting the original Library Node.

The BA may customize:

- Name
- Description
- Preconditions
- Main Flow
- Alternative Flows
- Exception Flows
- Business Rules
- Notes

## 18. Project-Specific Knowledge

The BA can add information that does not exist in the Library.

Example:

Library:

```text
Invalid Login

Business Rule:
- Record failed attempt.
```

Client-specific requirement:

- Account is locked after 5 failed attempts.
- Account remains locked for 15 minutes.

Final Project Requirement:

```text
Library Knowledge
        +
Project-specific Knowledge
        ↓
Final Project Requirement
```

## 19. Original vs Customized Content

The system should preserve the distinction between:

- Original Library Content

and:

- Project Customizations

The original Library content must remain unchanged.

This supports traceability and future comparison/versioning.

## 20. User Story Editing

Generated User Stories are project outputs.

The BA can:

- Review
- Edit
- Refine
- Save

Editing a generated User Story inside a Project must not modify the Library Template.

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

## 21. Acceptance Criteria Editing

Generated Acceptance Criteria are also project outputs.

The BA can:

- Edit existing criteria.
- Add new criteria.
- Delete unnecessary criteria.

Changes affect only the Project.

## 22. Custom Requirement Creation

The BA is not forced to use existing Library Knowledge.

If the required business behavior does not exist:

```text
Browse Library
      ↓
Not Found
      ↓
Create Custom Requirement
```

The BA can create a Project-specific Requirement from scratch.

## 23. Two Ways to Build Project Requirements

```text
                    Project
                       │
             ┌─────────┴─────────┐
             ↓                   ↓
      Select from Library    Create Custom
             │                   │
             ↓                   ↓
     Project Snapshot      Project Requirement
             └─────────┬─────────┘
                       ↓
                Final Requirements
```

This ensures the Library accelerates the BA's work without restricting the BA.

## 24. Knowledge Layers

The platform has two major knowledge layers:

**Reusable Knowledge**

Located in:

- System Library
- Company Library
- Personal Library

**Project-specific Knowledge**

Located inside:

- Project

The final Project Requirement can combine both:

```text
Reusable Knowledge
        +
Project-specific Knowledge
        ↓
Complete Project Requirement
```

## 25. Traceability

The system should be able to identify where a Project Requirement originated.

Possible source information:

```text
Source Library:
System / Company / Personal

Source Node ID:
8472

Source Version:
1.4

Selected At:
[Timestamp]
```

Example:

```text
Project Requirement
└── Source:
    System Library
    → Authentication
    → Login
    → Email & Password
    → Invalid Credentials
```

## 26. Final Module 4 Flow

```text
Business Knowledge Library
          ↓
Hierarchical Node
          ↓
Requirement / Scenario Node
          ↓
Select
          ↓
Project Requirement Snapshot
          ↓
Project-specific Customization
          ↓
Complete Project Requirement
          ↓
User Story Generation
          ↓
Acceptance Criteria Generation
          ↓
BA Review & Editing
```

## 27. Key Decisions Confirmed

- Library content is reusable Business Knowledge.
- Nodes can be Container Nodes or Requirement/Scenario Nodes.
- Requirement Nodes can contain structured business information.
- User Stories are outputs/representations, not the master source.
- Selecting a Library Requirement creates a Project-specific Snapshot.
- The BA can modify the Snapshot.
- The BA can add completely new Project-specific information.
- Library content remains unchanged by Project customization.
- Generated User Stories can be edited within the Project.
- Generated Acceptance Criteria can be edited within the Project.
- The BA can create a Custom Requirement from scratch.
- Project Requirements retain source/traceability information.
- Existing Projects should not silently change when Library content changes.
- Reusable Knowledge and Project-specific Knowledge remain conceptually separate.
