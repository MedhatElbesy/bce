module19 = r"""# Module 19 — Requirement Lifecycle & Versioning

19.1 Objective

Define how a Requirement moves from creation to completion and export, while preserving its history through versioning.

19.2 Requirement Lifecycle

The basic lifecycle is:

Draft
  ↓
In Progress
  ↓
Completed
  ↓
Exported

There is no mandatory Approval / Review Workflow.

19.3 Draft

When a Requirement is first created:

Status = Draft

The user can:

Select Library items.
Change selections.
Add custom content.
Edit the User Story.
Edit Acceptance Criteria.
Preview the Requirement.
Save and continue later.
19.4 In Progress

A Requirement can move to:

Status = In Progress

when the user actively starts building/editing it.

If implementation does not need a separate Draft/In Progress distinction, both states can be simplified later.

19.5 Completed

When the user considers the Requirement complete:

In Progress
     ↓
Completed

Completed means the user finished the Requirement according to their needs.

It does NOT mean:

Admin approved it.
Company Owner reviewed it.
QA approved it.
19.6 Exported

After completion:

Completed
    ↓
Export
    ↓
Exported

Export does not modify the Requirement's content.

It produces an output representation of the Requirement.

19.7 Requirement Editing

Users can return to existing Requirements and edit them.

Example:

Requirement #100
Version 1

After meaningful changes:

Version 2

Then:

Version 3
19.8 Requirement Versioning

A Requirement can have multiple versions:

Requirement #100
├── Version 1
├── Version 2
└── Version 3

The Requirement keeps track of its current version.

currentVersion = 3
19.9 Why Versioning?

Versioning prevents the loss of historical Requirement content.

Example:

Version 1
Login with Email

Version 2
Login with Email + Phone

Version 3
Login with Email + Phone + Social Login

All previous versions remain available.

19.10 Immutable Versions

Once a version is created, it should not be modified directly.

V1 → Immutable
V2 → Immutable
V3 → Current

A new change creates a new version.

19.11 Requirement Snapshot

Each Requirement version contains a snapshot of the Library selection.

Example:

{
  "version": 3,
  "librarySelection": [
    {
      "itemId": "auth",
      "versionId": "v2"
    },
    {
      "itemId": "login",
      "versionId": "v4"
    }
  ]
}

It also stores:

Generated Content
+
Custom Content
19.12 Library Version + Requirement Version

There are two different histories:

Library Version
       ↓
Requirement Version

Example:

Library Item:
Login
   ↓
Library Version 4

Requirement:
   ↓
Requirement Version 3
   ↓
uses Login Version 4

If the Library later becomes Version 5, the existing Requirement remains based on Version 4.

19.13 Requirement Ownership

Every Requirement has an owner/creator.

For an Individual:

User
 ↓
Requirement

For a Company Project:

Company
 ↓
Project
 ↓
Requirement
 ↓
createdBy
19.14 Requirement + Project

When a Requirement is created inside a Project:

Company
   ↓
Project
   ↓
Requirement

This supports:

Project dashboard.
Requirements list.
Project statistics.
Project export.
Requirement search.
19.15 Requirement Deletion

Requirements should not be permanently deleted by default.

Use:

Active
 ↓
Archived

For example:

isArchived = true
19.16 Restore

Archived Requirements can be restored:

Archived
   ↓
Restore
   ↓
Active
19.17 Status vs Version

Status and Version are different concepts.

Status
Draft
In Progress
Completed
Exported
Archived
Version
V1
V2
V3
...

Example:

Requirement
Status: Completed
Current Version: V4
19.18 Status Transitions

Main flow:

Draft
  ↓
In Progress
  ↓
Completed
  ↓
Exported

Archiving can happen from an active state:

Active State
      ↓
   Archived

Restore:

Archived
   ↓
Active
19.19 Reopening a Requirement

A completed Requirement can be edited again.

Example:

V3 → Completed

Edit

V4 → In Progress

Complete

V4 → Completed

The status changes while the historical versions remain preserved.

19.20 Autosave

The MVP should support Draft Autosave.

Flow:

User changes content
       ↓
Debounce
       ↓
Autosave
       ↓
Backend

Autosave should not trigger a new immutable version for every small change.

19.21 Autosave API

Example:

PATCH /api/v1/requirements/{id}/draft

The Backend stores the current Draft state.

19.22 Version Creation

Meaningful saves/completion can create an immutable version.

Example:

Autosave
 → Update Draft

Complete / Meaningful Save
 → Create Immutable Version

This prevents excessive versions caused by normal typing.

19.23 Export Version

Export uses a specific Requirement version.

Requirement
   ↓
Current Version
   ↓
Render
   ↓
Export File

Example:

Requirement V4
      ↓
PDF

If the Requirement later changes to V5, the previous V4 export still represents V4.

19.24 Export History

The system can retain export history:

Requirement #100
├── V1
├── V2
├── V3
└── V4

Exports
├── V2 → PDF
├── V3 → DOCX
└── V4 → PDF
19.25 Requirement Domain Structure

A Requirement is not just text.

Conceptually:

Requirement
├── Metadata
├── Library Selection
├── Library Snapshots
├── Generated Content
├── Custom Content
├── Acceptance Criteria
├── Business Rules
├── Status
├── Versions
├── Ownership
└── Export History
19.26 Final Lifecycle
                    ┌─────────────┐
                    │    Draft    │
                    └──────┬──────┘
                           ↓
                    ┌─────────────┐
                    │ In Progress │
                    └──────┬──────┘
                           ↓
                    ┌─────────────┐
                    │  Completed  │
                    └──────┬──────┘
                           ↓
                    ┌─────────────┐
                    │   Exported  │
                    └─────────────┘

Any Active State
       ↓
   Archived
       ↓
    Restore
19.27 Module 19 Final Decisions
Requirement Lifecycle:
Draft
→ In Progress
→ Completed
→ Exported

Approval Workflow:
NOT required

Requirement Versioning:
YES

Versions:
Immutable

Library Snapshot:
YES

Requirement Ownership:
YES

Project Relationship:
YES

Delete:
Archive

Restore:
YES

Autosave:
YES

Autosave creates Version:
NO

Meaningful Save / Completion:
Creates Version

Export:
Uses a specific/current Version

AI:
Phase 2

"""

p = Path("/mnt/data")
(p / "module_18_requirement_builder_live_rendering_engine.md").write_text(module18, encoding="utf-8")
(p / "module_19_requirement_lifecycle_versioning.md").write_text(module19, encoding="utf-8")
print("created")
