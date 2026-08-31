from pathlib import Path

module34 = """# Module 34 — User Story & Acceptance Criteria Template Engine

## 34.1 Objective

Define the deterministic template engine responsible for converting Requirement Configuration into structured User Stories and Acceptance Criteria.

Core flow:

```text
Library Item
      ↓
Configuration
      ↓
Template Resolver
      ↓
Variable Resolver
      ↓
User Story / Acceptance Criteria

The MVP must not depend on AI.

34.2 User Story Template

Default template:

As a [actor],
I want to [action],
so that [benefit].

Internally:

As a {actor},
I want to {action},
so that {benefit}.
34.3 Dynamic Variables

Supported initial variables:

{actor}
{action}
{benefit}
{feature}
{object}
{context}

Example:

actor  = user
action = login using email and password
benefit = access the account

Result:

As a user,
I want to login using email and password,
so that I can access the account.
34.4 Variable Resolution

The engine resolves variables from:

Requirement Configuration
        ↓
Library Option Mapping
        ↓
Template Variables

Example:

Email

can contribute:

authenticationMethod = email

which can resolve:

{action} = login using email
34.5 Template Mapping

A Library Item or Template can define mappings between selections and variables.

Example:

Option:
Email

Mapping:
action → login using email

Another:

Option:
Phone

Mapping:
action → login using phone number
34.6 Acceptance Criteria Template

The MVP supports:

Given
When
Then

Template:

Given {precondition}
When {action}
Then {expectedResult}

Example:

Given the user has a valid account
When the user enters valid email and password
Then the user should be authenticated
34.7 Multiple Acceptance Criteria

A Requirement can have multiple templates:

Acceptance Criteria
├── AC-01
├── AC-02
├── AC-03
└── AC-04

Each criterion can resolve different variables.

34.8 Criteria Sources

Acceptance Criteria can come from:

Library Option
Library Rule
Feature Template
Flow Template
Default Template
34.9 Example Mapping

For:

Authentication
├── Email
└── Password

generated criteria could be:

AC-01:
Given the user is on the login page
When the user enters a valid email
Then the email should be accepted

AC-02:
Given the user is on the login page
When the user enters a valid password
Then the password should be accepted

AC-03:
Given the user entered valid credentials
When the user submits the login form
Then the system should authenticate the user
34.10 Template Ownership

Templates can belong to:

System
Company

System Templates are reusable according to System Library permissions.

Company Templates are available inside the Company.

34.11 Template Scope

Suggested scope values:

system
company

A Company must not be able to modify a System Template directly.

34.12 Template Structure

A Template contains:

id
name
description
type
scope
version
content
variables
status
createdBy
updatedBy
createdAt
updatedAt
34.13 Template Types

Initial types:

user_story
acceptance_criteria
description
title
34.14 Template Status
draft
published
archived
34.15 Template Versioning

Templates are versioned.

Example:

User Story Template
├── v1
├── v2
└── v3

Existing Requirements continue using the version that generated them.

34.16 Why Versioning?

If Template v1 generates:

As a user, I want to login so that I can access my account.

and later the template changes, old Requirements must not change automatically.

Therefore:

Requirement
 ↓
templateId
templateVersion

are stored with the generated content metadata.

34.17 Template Variables Definition

Each Template declares its variables.

Example:

{
  "name": "Default User Story",
  "variables": [
    "actor",
    "action",
    "benefit"
  ]
}
34.18 Variable Validation

Before generation:

Resolve Variables
 ↓
Check Required Variables
 ↓
Validate Values
 ↓
Render Template

If a required variable is missing:

Cannot generate requirement:
"benefit" is required.
34.19 Optional Variables

Templates can support optional variables.

Example:

As a {actor},
I want to {action}
{benefitClause}

If benefitClause is empty, the engine can omit it.

34.20 Template Syntax

MVP should use a simple placeholder syntax:

{variable}

Avoid introducing a complex template language in the MVP.

34.21 Template Rendering

Example:

Template:
As a {actor}, I want to {action}, so that {benefit}.

Input:

actor = customer
action = reset my password
benefit = regain access to my account

Output:

As a customer, I want to reset my password,
so that I can regain access to my account.
34.22 Template Preview

Template Builder should provide:

Template Editor
+
Variables
+
Sample Values
+
Preview

Example:

Template:
As a {actor}, I want to {action}, so that {benefit}.

Sample:
actor = customer
action = place an order
benefit = purchase products

Preview:
As a customer, I want to place an order,
so that I can purchase products.
34.23 BA Customization

The BA can manually edit generated Requirement content.

Important:

Generated Content ≠ Template

Editing one Requirement must not modify the Template.

34.24 Regeneration

When regenerating:

Requirement
 ↓
Current Configuration
 ↓
Stored Template Version
 ↓
Generate

If the BA has manual changes, show a warning before replacing generated content.

34.25 Template Validation

Before publishing a Template:

Check Syntax
 ↓
Extract Variables
 ↓
Validate Variables
 ↓
Check Duplicate Variables
 ↓
Preview
 ↓
Publish
34.26 Invalid Template Example

Invalid:

As a {actor}, I want to {unknownVariable}.

if unknownVariable is not defined.

The system should reject publishing.

34.27 Template Dependencies

A Template may depend on variables produced by:

Library Item
Option
Rule
Configuration

Dependencies should be explicit.

34.28 Deterministic Generation

For the MVP:

Same Configuration
+
Same Template Version
=
Same Output

This makes generation predictable and testable.

34.29 AI Boundary

AI is not part of the MVP Template Engine.

Future AI can be added after deterministic generation:

Deterministic Output
        ↓
AI Enhancement
        ↓
Improved Output

AI remains Phase 2.

34.30 NestJS Architecture

Suggested:

TemplatesModule
├── TemplatesController
├── TemplatesService
├── TemplateRepository
├── TemplateValidator
├── TemplateRenderer
├── VariableResolver
├── TemplateVersionService
└── DTOs
34.31 Suggested APIs
POST   /templates
GET    /templates
GET    /templates/:templateId
PATCH  /templates/:templateId

POST   /templates/:templateId/versions
POST   /templates/:templateId/preview
POST   /templates/:templateId/publish
POST   /templates/:templateId/archive
34.32 Rendering Pipeline
Configuration
      ↓
Resolve Template
      ↓
Resolve Variables
      ↓
Validate Variables
      ↓
Render Text
      ↓
Validate Output
      ↓
Generated Content
34.33 Generated Content Validation

After rendering:

Check Missing Placeholders
Check Empty Required Sections
Check Invalid Syntax
Normalize Formatting
34.34 Template and Requirement Relationship
Template
   ↓
Template Version
   ↓
Generation
   ↓
Requirement

Requirement stores enough metadata to identify how its generated content was produced.

34.35 Final Decisions
Template Engine:
YES

User Story Templates:
YES

Acceptance Criteria Templates:
YES

Dynamic Variables:
YES

Given / When / Then:
YES

Library-to-Template Mapping:
YES

System Templates:
YES

Company Templates:
YES

Template Versioning:
YES

Template Preview:
YES

Template Validation:
YES

Manual Requirement Editing:
YES

Deterministic Generation:
YES

AI:
NO — Phase 2

Complex Template Language:
NO — MVP

Template Scope:
System + Company
34.36 Complete Architecture
                    Configuration
                          │
                          ↓
                  Template Resolver
                          │
                          ↓
                   Variable Resolver
                          │
                    ┌─────┴─────┐
                    ↓           ↓
             User Story       AC Engine
                    │           │
                    └─────┬─────┘
                          ↓
                  Template Renderer
                          │
                          ↓
                 Generated Content
                          │
                          ↓
                    BA Editing
                          │
                          ↓
                     Requirement
Module 34 Summary

Module 34 defines how the system converts structured configuration into readable Requirement content using deterministic templates.

The core rule is:

Configuration
+
Template Version
=
Deterministic Generated Content

The BA can customize the generated Requirement without changing the underlying Template.

AI remains a Phase 2 enhancement.
