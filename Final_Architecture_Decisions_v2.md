from pathlib import Path

content = """# Final Architecture Decisions v2

## Status

This document resolves the architecture conflicts identified in `PROJECT_ANALYSIS.md` and `ARCHITECTURE_DECISION_REVIEW.md`.

It is the proposed final architecture baseline to be validated by Claude Code before Module 38.

---

# ADR-001 — Account, Company Membership & RBAC

## Decision

The platform uses:

- System Admin
- Company Admin
- Business Admin
- BA / Member

Authorization uses:

- Roles
- Permissions

The `User` entity does NOT contain a single global `companyId` or company-specific role.

Instead:

```text
User
  ↓
CompanyMembership
  ↓
Company

A user may belong to multiple Companies.

A CompanyMembership contains the user's Company-level role.

Example:

User
 ├── CompanyMembership → Company A → company_admin
 └── CompanyMembership → Company B → ba_member
ADR-002 — Business Architecture
Decision

Business is a real domain entity inside a Company.

Hierarchy:

System
  ↓
Company
  ↓
Business
  ↓
Project
  ↓
Requirement

A Company may contain multiple Businesses.

Business is NOT a tenant independent from Company.

Business is a Company-scoped organizational/workspace boundary.

ADR-003 — Business Membership & Business Roles
Decision

Business-level access is represented separately from CompanyMembership.

Conceptually:

User
  ↓
CompanyMembership
  ↓
BusinessMembership
  ↓
Business

A CompanyMembership answers:

What can this user do at the Company level?

A BusinessMembership answers:

What can this user do inside this Business?

Business Admin is a Business-level role.

Example:

User
 └── Company A
       ├── CompanyMembership → company_member
       │
       ├── Business A
       │     └── BusinessMembership → business_admin
       │
       └── Business B
             └── BusinessMembership → ba_member

This allows the same user to have different Business access within the same Company.

ADR-004 — Permission Model

Permissions use:

resource.action

Examples:

company.view
company.manage

business.view
business.create
business.edit
business.archive

project.view
project.create
project.edit
project.archive

requirement.view
requirement.create
requirement.edit
requirement.publish
requirement.archive

library.view
library.create
library.edit
library.publish

Permissions are evaluated according to:

System scope
Company membership
Business membership
Resource ownership/access

The exact final permission matrix must be generated from these scope rules rather than relying only on role names.

ADR-005 — Multi-Tenant Isolation

Company is the primary tenant boundary.

Every Company-owned resource must be isolated by Company.

For Business-scoped resources, the effective scope is:

companyId
+
businessId

The backend MUST NOT trust a client-provided companyId or businessId.

NestJS derives and validates scope from authenticated context and memberships.

ADR-006 — Requirement Persistence
Decision

Use:

Requirement
  ↓
RequirementVersion

Requirement represents the logical Requirement.

RequirementVersion represents an immutable historical version.

Conceptually:

Requirement
├── title
├── projectId
├── status
├── currentVersionId
├── createdBy
├── createdAt
└── updatedAt
RequirementVersion
├── requirementId
├── versionNumber
├── selectionsSnapshot
├── customContent
├── renderedOutput
├── templateSnapshot
├── generationSnapshot
├── createdBy
└── createdAt
ADR-007 — Requirement/User Story Cardinality

A Requirement is the container for one generated User Story + Acceptance Criteria set per RequirementVersion.

The old model:

Requirement
  ↓
Many independent User Stories

is considered superseded for MVP.

The authoritative model is:

Requirement
  ↓
RequirementVersion
  ↓
Generated User Story
+
Acceptance Criteria
ADR-008 — Requirement Status

MVP Requirement statuses are:

draft
in_progress
completed
archived

published and exported are NOT Requirement lifecycle statuses in MVP.

If publication/export tracking is needed, it should be modeled as a separate concern.

ADR-009 — Version Restore

Version history is part of MVP.

Version Restore is also part of MVP.

Restore does NOT mutate historical versions.

Flow:

Version 1
Version 2
Version 3
   ↓
Restore Version 1
   ↓
Create Version 4

Version 1, 2, and 3 remain immutable.

Version 4 becomes the current version.

ADR-010 — Library Snapshot

Library Snapshot is a mandatory rule.

When a Library Item is selected:

Library Item
  ↓
Selection
  ↓
Snapshot
  ↓
RequirementVersion

The snapshot preserves the content/version/metadata required to reproduce the Requirement.

Later Library changes MUST NOT mutate existing RequirementVersions.

ADR-011 — Recursive Library Tree

The Library is an arbitrary-depth recursive tree.

It is NOT restricted to:

Domain
  ↓
Feature
  ↓
Flow

The system supports:

Node
  ↓
Child
  ↓
Child
  ↓
Child
  ↓
...

The Requirement Builder must therefore use depth-agnostic terminology such as:

Navigate Tree
Select Node
Select Child Node

and must NOT imply a fixed Domain → Feature → Flow hierarchy.

ADR-012 — Library Scopes

There are three Library scopes:

System Library
Company Library
Personal Library
System Library

Platform-wide.

Owned by the system.

Accessible according to permissions.

Company Library

Owned by a Company.

Accessible only to authorized members of that Company.

Personal Library

Owned by an individual User.

Accessible only to that User unless an explicit future sharing mechanism is introduced.

ADR-013 — Library Item Types

The Library supports these logical item types:

Feature
Flow
Template
GenerationRule

The recursive tree remains the common navigation structure.

The exact MongoDB representation is intentionally deferred to Module 38.

Module 38 must preserve the logical distinction between content nodes and generation configuration.

ADR-014 — Template & GenerationRule

Template and GenerationRule are separate logical concepts.

Template

Defines output structure.

Example:

User Story Template
├── Problem
├── Objective
├── Actors
├── Flow
├── Acceptance Criteria
└── Notes
GenerationRule

Defines transformation/selection logic used during generation.

GenerationRule may evaluate:

input
condition
priority
action
variables

The old per-Option conditions concept is treated as a rule capability, not as a competing generation architecture.

Module 38 will determine whether rules are persisted as embedded configuration or separate referenced documents based on access patterns and versioning requirements.

ADR-015 — Requirement Builder

Requirement Builder is a UI + orchestration layer.

Authoritative flow:

Project
  ↓
Create Requirement
  ↓
Requirement Builder
  ↓
Navigate / Select Library Nodes
  ↓
Configure Selections
  ↓
Add Custom Content
  ↓
Generate
  ↓
RequirementVersion

The Builder supports:

Recursive navigation
Selection
Custom content
Live client-side rendering
Server-side generation/validation when required
Debounced autosave

Backend calls should happen on meaningful actions, not on every UI click.

ADR-016 — Deterministic Generation

MVP generation is deterministic.

Inputs
  ↓
Generation Rules
  ↓
Template
  ↓
Rendered Requirement

AI is NOT part of Phase 1.

AI is Phase 2.

The earliest AI-oriented rendering specification is superseded by the later deterministic-generation decision.

ADR-017 — Dashboards

The platform has:

System Dashboard
Company Dashboard
Personal Dashboard
System Dashboard

System Admin only.

Platform-level metrics and administration.

Company Dashboard

Company-scoped.

Shows Company/business/project/requirement information according to permissions.

Personal Dashboard

Landing workspace for an individual user when there is no active Company context or when personal workspace is selected.

Business does NOT require a separate dashboard shell in MVP.

Business-scoped information is presented inside the Company Dashboard / Business context.

ADR-018 — Company Context

A user may belong to multiple Companies.

The application maintains:

Current Company Context

Example:

Company A
Company B
Company C

The user can switch between authorized Companies.

Backend MUST verify CompanyMembership before accepting the context.

A user can also operate in Personal Workspace without an active Company context.

ADR-019 — Business Context

Inside the active Company:

Company
  ↓
Businesses

The user may switch between Businesses they are authorized to access.

Business context is subordinate to Company context.

Therefore:

Current Company
      ↓
Current Business

A Business can never be selected outside the active Company.

ADR-020 — Authentication

Authentication uses:

JWT Access Token
+
Refresh Token

Access Token is short-lived.

Refresh Token is revocable.

ADR-021 — Minimal JWT Payload

JWT MUST contain only stable authentication identity information required for token validation.

Recommended conceptual payload:

{
  "sub": "userId",
  "tokenType": "access"
}

Do NOT rely on JWT payload for:

companyId
role
permissions
businessIds

Those values may change and must be resolved from current server-side state.

ADR-022 — Authorization Flow

Protected request:

Request
  ↓
JWT Authentication
  ↓
User
  ↓
Current Company Context
  ↓
Company Membership
  ↓
Business Membership (if required)
  ↓
Permission
  ↓
Resource Ownership
  ↓
Service
  ↓
MongoDB

React permission checks are for UX only.

NestJS is the actual security boundary.

ADR-023 — Backend Security Boundary

React handles:

Route Protection
Permission-aware UI
UX

NestJS handles:

Authentication
Authorization
Tenant Isolation
Resource Ownership
Business Rules

MongoDB persists data.

No security rule may depend exclusively on React.

ADR-024 — Personal Workspace

Personal Workspace is a first-class user context.

Personal Workspace
    ↓
Personal Dashboard
    ↓
Personal Library

Personal resources are owned by the User.

They are not Company resources.

ADR-025 — Subscription & Points

Subscription is Company-level for Company subscriptions.

Exact plan limits are NOT yet finalized and remain a separate product decision.

Points are NOT consumed when using Requirements or Library Items.

Points monetization/usage is deferred.

No database design should assume a Points deduction workflow for MVP.

ADR-026 — Refresh Token Strategy

MVP uses revocable Refresh Tokens.

Refresh Token rotation strategy is deferred unless required by the final security implementation.

The implementation must allow future rotation without redesigning the entire authentication domain.

ADR-027 — Export / Render History

The application must distinguish between:

RequirementVersion

and:

Export / Render execution history

RequirementVersion is the authoritative historical content.

Whether export/render executions require a dedicated persisted collection will be decided in the relevant implementation/API module based on actual MVP requirements.

ADR-028 — Redis / WebSocket / Queue

Redis, WebSockets, and background workers are NOT automatically mandatory MVP infrastructure.

They must only be introduced where an approved MVP feature requires them.

A System Health dashboard widget must not be treated as proof that these infrastructures are mandatory.

ADR-029 — API Architecture

The API structure will be standardized before endpoint implementation.

The final API namespace should follow one consistent convention.

No implementation should mix:

/dashboard/*
/api/v1/system/*
/admin/*
/company/*

without an explicit architecture decision.

The exact REST route structure will be finalized before API implementation.

ADR-030 — Documentation Source of Truth

Project documentation is organized as:

/docs
  /modules
  /architecture

Architecture decisions belong under:

/docs/architecture/

Recommended files:

ARCHITECTURE_DECISIONS.md
DOMAIN_MODEL.md
SECURITY_MODEL.md

Existing module files should not be silently rewritten or deleted.

Superseded decisions must be explicitly marked as superseded.

Final Domain Model

The authoritative conceptual model is:

System
 │
 ├── System Admin
 │
 ├── System Library
 │
 └── Companies
       │
       ├── Company Memberships
       │       └── Users
       │
       ├── Businesses
       │       ├── Business Memberships
       │       │       └── Users
       │       │
       │       └── Projects
       │             └── Requirements
       │                   └── Requirement Versions
       │
       └── Company Library

Separately:

User
  ↓
Personal Workspace
  ├── Personal Dashboard
  └── Personal Library
Final Security Model
                 REQUEST
                    │
                    ↓
              JWT Authentication
                    │
                    ↓
                  USER
                    │
          ┌─────────┴─────────┐
          ↓                   ↓
 Personal Context       Company Context
                              │
                              ↓
                    Company Membership
                              │
                              ↓
                    Business Context
                              │
                              ↓
                    Business Membership
                              │
                              ↓
                        Permission
                              │
                              ↓
                    Resource Ownership
                              │
                              ↓
                          SERVICE
                              │
                              ↓
                         MONGODB
Architecture Status Before Module 38

The following are considered resolved:

Company Admin exists
Business exists
Business Membership exists
Business Admin is Business-scoped
Company Membership carries Company-level role
Requirement is versioned
RequirementVersion is immutable
Requirement contains one generated User Story + AC set per version
Library snapshots are mandatory
Recursive Library tree is mandatory
System / Company / Personal Libraries exist
Deterministic generation is MVP
AI is Phase 2
Template and GenerationRule are separate logical concepts
System / Company / Personal Dashboards exist
JWT + Refresh Token is the authentication model
JWT remains minimal
Backend is the security boundary
Company is the primary tenant
Business is subordinate to Company
Remaining Decisions That Must Be Validated Before Implementation

Claude Code must specifically validate:

Whether the proposed BusinessMembership model is compatible with all existing modules.
Whether the Template/GenerationRule resolution correctly supersedes the conflicting older mechanisms.
Whether RequirementVersion snapshot fields are sufficient for deterministic reproduction.
Whether Personal Library needs any sharing mechanism in MVP.
Whether the selected Requirement status enum conflicts with any mandatory workflow.
Whether Version Restore can safely be implemented as "create a new version from an old version".
Whether any existing module contains a requirement that this document accidentally removes.
Whether the final domain model creates any circular ownership or authorization ambiguity.
Implementation Gate

Module 38 MUST NOT begin until Claude Code confirms:

No CRITICAL architecture conflicts
No unresolved domain ownership conflicts
No unresolved RBAC scope conflicts
No unresolved Requirement persistence conflicts
No unresolved Template/GenerationRule mechanism conflicts

Once validated:

Architecture Decisions v2
        ↓
FINAL VALIDATION
        ↓
FREEZE ARCHITECTURE
        ↓
Module 38
        ↓
MongoDB Database Architecture
        ↓
Mongoose Schemas

"""

path = Path("/mnt/data/FINAL_ARCHITECTURE_DECISIONS_V2.md")
path.write_text(content, encoding="utf-8")
print(path)