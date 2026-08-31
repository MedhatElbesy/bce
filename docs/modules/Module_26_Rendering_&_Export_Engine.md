from pathlib import Path

content = """# Module 26 — Rendering & Export Engine

## 26.1 Objective

Define the final rendering and export flow for completed Requirements.

The main flow is:

```text
Requirement Builder
        ↓
Live Preview
        ↓
Complete Requirement
        ↓
Final Render
        ↓
Export
        ↓
Download

There is no Admin Review / Approval step after rendering.

26.2 Rendering Types

The system supports two rendering modes:

Live Preview

Used while the user is building the Requirement.

User Selection
     ↓
React State
     ↓
Requirement Engine
     ↓
Renderer
     ↓
Live Preview
Final Render

Used after the Requirement is completed.

Complete
   ↓
Backend Validation
   ↓
Final Generation
   ↓
Final Render
   ↓
Export
26.3 Live Preview

The Preview should appear alongside the Builder.

┌──────────────────────┬──────────────────────────────┐
│ Requirement Builder  │ Live Preview                │
│                      │                              │
│ Authentication       │ User Story                   │
│  └ Login             │ As a customer...             │
│     ☑ Email          │                              │
│     ☑ Password       │ Acceptance Criteria          │
│     ☑ Remember Me    │ 1. Given...                  │
│                      │ 2. When...                   │
│                      │ Business Rules               │
│                      │ 1. ...                       │
└──────────────────────┴──────────────────────────────┘

Every selection should update the Preview immediately.

26.4 Preview Does Not Create a Requirement

The system should not create/update a backend Requirement for every selection.

Instead:

React State
    ↓
Local Requirement State
    ↓
Renderer

The backend is used for trusted operations such as Save, Complete, Validation, and Final Export.

26.5 Final Render

When the user clicks:

Complete Requirement

the system performs:

Client
 ↓
Send Requirement Data
 ↓
Backend
 ↓
Validate
 ↓
Load Library Snapshot
 ↓
Load Template Snapshot
 ↓
Evaluate Rules
 ↓
Generate Requirement
 ↓
Render

The result is the final Requirement representation.

26.6 Why Final Rendering Happens on the Backend

The final generated document must not depend solely on frontend-generated content.

The backend validates:

Library Version
Template Version
Rules
Selections
Permissions
Project
Company

Then it performs the trusted final generation.

26.7 Rendered Requirement Structure

The final Requirement can contain:

Requirement
│
├── Header
├── User Story
├── Acceptance Criteria
├── Business Rules
├── Preconditions
├── Postconditions
└── Notes

The actual sections depend on the selected Template.

26.8 Document Structure

Example:

USER STORY

Title:
User Login

User Story:
As a customer,
I want to login using email and password,
so that I can securely access my account.

Acceptance Criteria:

1. Given...
2. When...
3. Then...

Business Rules:

1. ...
2. ...
26.9 Render Model

The Renderer should not directly couple the Requirement Engine to a specific output format.

Use an intermediate Render Model:

Generated Requirement
        ↓
Render Model
        ↓
HTML Renderer
        ↓
PDF Renderer

Example:

{
  "title": "User Login",
  "sections": [
    {
      "type": "user_story",
      "content": "..."
    },
    {
      "type": "acceptance_criteria",
      "items": ["...", "..."]
    }
  ]
}
26.10 Renderer Pipeline
Requirement
     ↓
Generation Engine
     ↓
Render Model
     ↓
HTML Renderer
     ↓
Final Document

For PDF:

Render Model
     ↓
HTML
     ↓
PDF Generator
     ↓
PDF
26.11 HTML as the Base Format

HTML is the canonical render format for the MVP.

The flow is:

Requirement
   ↓
HTML

Then:

HTML → PDF

This also helps keep Preview and final document rendering visually consistent.

26.12 Preview Consistency

The system should minimize differences between:

Live Preview

and:

Final Render

Conceptually:

Preview ≈ Final Render

The final render is additionally validated by the backend.

26.13 Export Formats

Initial supported / planned formats:

PDF

Highest priority for the MVP.

PDF
DOCX

Planned as a later addition / MVP+.

DOCX
Markdown

Useful for developers and documentation workflows.

.md

Markdown can be added after the first MVP export flow.

26.14 MVP Export Recommendation

Start with:

PDF

Then add:

DOCX
Markdown

when required.

The goal is to keep the MVP focused.

26.15 Download Flow

The final flow is:

Requirement Completed
       ↓
Final Render
       ↓
Export
       ↓
Generate File
       ↓
Download

The user receives a direct Download action after the final render.

Example:

[Download PDF]
26.16 No Review / Approval Step

The final flow is intentionally:

Render
 ↓
Download

Not:

Render
 ↓
Admin Review
 ↓
Approval
 ↓
Download

There is no mandatory review or approval workflow after rendering.

26.17 File Generation

For PDF:

Requirement
 ↓
Render Model
 ↓
HTML
 ↓
PDF Generator
 ↓
PDF File

The backend returns a file reference suitable for download.

26.18 Temporary vs Persistent Files

The system distinguishes between Preview and Export.

Preview

Transient:

Generated
 ↓
Displayed
Export

Can be persisted:

Generated
 ↓
Stored
 ↓
Available for Download

The exact retention policy can be defined later.

26.19 Export Metadata

Each Export can contain:

Export
├── id
├── requirementId
├── format
├── requirementVersion
├── templateVersion
├── createdBy
├── createdAt
└── fileReference

This supports traceability and auditing.

26.20 Requirement Version + Export

Example:

Requirement v3
Template v5

Then:

PDF Export

The Export records:

Requirement v3
Template v5

Even if the Requirement later becomes v4.

26.21 Export Regeneration

A user can export an older Requirement again using its stored Snapshot.

Example:

Requirement v3
      ↓
Export Again
      ↓
Same Requirement Snapshot

This helps preserve consistent historical output.

26.22 Rendering Errors

If rendering fails:

Generation Error

the system must not generate or return an incomplete file.

Instead:

Render failed.
Please try again.

The Requirement itself should remain in a valid state.

26.23 Render Validation

Before Export:

Requirement
 ↓
Validation
 ↓
All Required Data?
 ↓
Template Available?
 ↓
Rules Valid?
 ↓
Snapshot Available?
 ↓
Render

If validation fails, Export should not proceed.

26.24 Rendering Security

All user-generated content must be sanitized before being inserted into HTML.

Potential sources include:

Notes
Descriptions
Custom Text

The system must protect against:

XSS
HTML Injection

especially because the Preview renders generated content.

26.25 Renderer Architecture
                   Requirement
                       │
                       ↓
              Requirement Engine
                       │
                       ↓
                  Render Model
                       │
             ┌─────────┴─────────┐
             ↓                   ↓
        HTML Renderer       Other Renderers
             │
             ↓
          Preview
             │
             ↓
        PDF Generator
             │
             ↓
          PDF File
26.26 Frontend Architecture

React handles the interactive Preview:

Builder State
      ↓
Requirement Preview Model
      ↓
Preview Renderer
      ↓
Preview UI

The Preview updates as the user changes selections.

26.27 Backend Architecture

NestJS handles trusted final generation:

Requirement Controller
        ↓
Requirement Service
        ↓
Generation Engine
        ↓
Render Service
        ↓
Export Service
        ↓
File Storage
26.28 Suggested Backend Services

The MVP can use modular services inside the same NestJS application:

RequirementService
GenerationService
TemplateService
RuleEngineService
RenderService
ExportService
FileStorageService

These do not need to be separate microservices.

26.29 Rendering Microservice

Do not create a separate Rendering Microservice in the MVP.

Recommended structure:

NestJS Application
│
├── Requirement Module
├── Library Module
├── Template Module
├── Rule Module
├── Rendering Module
└── Export Module

A dedicated Rendering Service can be extracted later if scale requires it.

26.30 Download Experience

The user experience is:

Complete Requirement
       ↓
Final Render
       ↓
[Download PDF]

No Admin Approval is required.

26.31 Final End-to-End Flow
                 Builder
                    ↓
             Client-side State
                    ↓
               Live Preview
                    ↓
              User clicks Complete
                    ↓
              Backend Validation
                    ↓
             Requirement Snapshot
                    ↓
             Final Generation
                    ↓
              Render Model
                    ↓
                 HTML
                    ↓
             Final Preview
                    ↓
              Export PDF
                    ↓
                Download
26.32 Module 26 — Final Decisions
Live Preview:
YES

Client-side Preview:
YES

Final Backend Render:
YES

HTML as Base Format:
YES

PDF:
YES — MVP Priority

DOCX:
Later / MVP+

Markdown:
Later

Export after Completion:
YES

Admin Review:
NO

Approval Workflow:
NO

Requirement Versioning:
YES

Template Snapshot:
YES

Export Metadata:
YES

File Storage:
YES

Rendering Microservice:
NO — MVP

AI:
Phase 2
26.33 Architecture Summary

The complete flow is:

System Library / Company Library
              ↓
        Library Items
              ↓
        Templates + Rules
              ↓
      Requirement Builder
              ↓
      React Local State
              ↓
        Live Rendering
              ↓
           Complete
              ↓
       NestJS Validation
              ↓
      Requirement Snapshot
              ↓
       Generation Engine
              ↓
         Render Model
              ↓
            HTML
              ↓
         PDF Generator
              ↓
        Download File
26.34 Module 26 Summary

Module 26 defines the final rendering and export architecture.

Key decisions:

Live Preview is client-side.
Preview does not create backend Requirements on every selection.
Final generation is validated and trusted on the backend.
HTML is the canonical rendering format for the MVP.
PDF is the first export format.
DOCX and Markdown can be added later.
There is no Admin Review or Approval workflow after rendering.
Requirement and Template versions are preserved.
Export metadata is stored for traceability.
User-generated content is sanitized before HTML rendering.
Rendering remains a module inside NestJS during the MVP.
AI remains a Phase 2 feature.
Next Module

Module 27 — Project & Requirement Management

The next module will connect the previous modules into the complete workflow by defining:

Projects
Requirements inside Projects
Drafts
Requirement Versions
Search and Filters
Project Dashboard
Requirement Dashboard
Requirement lifecycle
Relationship between Company / Owner / Project / Requirement
"""
path = Path("/mnt/data/module_26_rendering_export_engine.md")
path.write_text(content, encoding="utf-8")
print(path)
