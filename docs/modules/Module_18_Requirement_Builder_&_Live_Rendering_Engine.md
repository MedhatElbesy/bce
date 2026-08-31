from pathlib import Path

module18 = r"""# Module 18 — Requirement Builder & Live Rendering Engine

## 18.1 Objective

Transform the user's Library selections into a complete Requirement / User Story with a live preview.

Core flow:

```text
System / Company Library
        ↓
Recursive Selection
        ↓
Selected Path
        ↓
Requirement Builder
        ↓
Live Client-Side Render
        ↓
User Story Preview
        ↓
Acceptance Criteria
        ↓
Save Requirement
        ↓
Backend Snapshot
18.2 Client-Side Rendering

The MVP uses Client-Side Rendering.

User Action
    ↓
React State
    ↓
Render
    ↓
Preview

The preview updates immediately without requiring a Backend request for every user action.

18.3 Backend Requests

Not every selection creates an API request.

Example:

Select Authentication
        ↓
Client Render

Select Login
        ↓
Client Render

Select Email & Password
        ↓
Client Render

After completing a meaningful section:

Section Completed
        ↓
API Request
        ↓
Save / Validate / Snapshot
18.4 Requirement Builder

The Builder contains:

Requirement Builder
├── Library Selection
├── User Story
├── Description
├── Acceptance Criteria
├── Business Rules
├── Additional Notes
└── Live Preview

Some content is generated from the Library and some can be customized by the user.

18.5 Generated vs Custom Content

A Requirement can contain:

Library Generated Content
+
User Custom Content

The final Requirement is:

Generated Content
+
Custom Content
18.6 User Story Template

The MVP supports a basic User Story structure:

As a [user]
I want to [action]
So that [benefit]

Library items provide the relevant values.

Example:

Role:
Customer

Action:
login using email and password

Benefit:
access the account

Result:

As a customer,
I want to login using my email and password,
so that I can access my account.
18.7 Acceptance Criteria

Library items can provide reusable Acceptance Criteria.

Example:

Given valid credentials
When the user submits the login form
Then the system should authenticate the user.

The user can also add custom Acceptance Criteria.

Generated Criteria
+
Custom Criteria
18.8 Live Preview

The Requirement Builder displays a Live Preview.

┌──────────────────────┬──────────────────────────┐
│ Requirement Builder  │ Live Preview             │
│                      │                          │
│ Authentication       │ User Story               │
│    ↓                 │                          │
│ Login                │ As a customer...         │
│    ↓                 │                          │
│ Email & Password     │                          │
│                      │ Acceptance Criteria      │
│ [Add Rule]           │ ✓ Given...               │
└──────────────────────┴──────────────────────────┘

Every meaningful change is reflected immediately.

18.9 No AI in MVP

The MVP uses deterministic rendering.

MVP
 ↓
Deterministic Rendering

AI-assisted generation is postponed to Phase 2.

18.10 Requirement Draft

While the user is working:

Requirement
Status = Draft

The user can:

Select Library items.
Change selections.
Add custom content.
Edit generated content where allowed.
Add Acceptance Criteria.
Add Business Rules.
Preview the final Requirement.
Save the Requirement.
18.11 Completion

When the user finishes:

Requirement
Status = Completed

Completed means the user considers the Requirement finished.

It does NOT mean:

Admin approval.
Company Owner approval.
QA approval.
Mandatory review workflow.
18.12 Export

After completion:

Completed
   ↓
Render Final Document
   ↓
Export

The final export is based on the completed Requirement.

18.13 Backend Responsibility

NestJS is responsible for:

Authentication
Authorization
Validation
Persistence
Snapshots
Versions
Business Rules

The Backend does not need to render every small UI change.

18.14 MongoDB Responsibility

MongoDB stores:

Requirement
Selection Path
Library Snapshots
Custom Content
Status
Version
Owner
Project
Timestamps
18.15 Architecture Decision

Responsibilities are separated:

React
 ↓
Interaction
 ↓
Local State
 ↓
Live Rendering
NestJS
 ↓
Validation
 ↓
Business Logic
 ↓
Persistence
MongoDB
 ↓
Persistent Data
18.16 Complete Flow
                  Library
                     ↓
            Recursive Selection
                     ↓
              Selection Path
                     ↓
           Requirement Builder
              ↙           ↘
      Custom Content     Generated Content
              ↘           ↙
                Live Render
                     ↓
                User Review
                     ↓
                  Save
                     ↓
              Backend Snapshot
                     ↓
                  MongoDB
                     ↓
                 Completed
                     ↓
                  Export
18.17 Module 18 Final Decisions
Rendering:
Client-Side

Preview:
Live

Backend Requests:
Meaningful actions / persistence points only

Generated Content:
YES

Custom Content:
YES

Acceptance Criteria:
Generated + Custom

AI:
Phase 2

Approval Workflow:
NOT required

Persistence:
NestJS + MongoDB

Export:
After Requirement completion

"""
