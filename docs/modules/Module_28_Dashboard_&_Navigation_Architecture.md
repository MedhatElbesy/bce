from pathlib import Path

content = """# Module 28 — Dashboard & Navigation Architecture

## 28.1 Objective

Define the Dashboard and Navigation architecture for all application contexts.

The system has three main user contexts plus the Project level:

```text
System Context
Individual Context
Company Context
Project Context

Each context has its own dashboard and navigation while following the same application architecture.

28.2 Dashboard Types
System Dashboard
      │
      ├── System Library
      └── System Management

Individual Dashboard
      │
      ├── Personal Projects
      └── Personal Requirements

Company Dashboard
      │
      ├── Company Projects
      ├── Company Library
      └── Company Members

Project Dashboard
      │
      └── Project Requirements
28.3 System Dashboard

The System Dashboard is separate from Individual and Company Dashboards.

System Dashboard
│
├── Overview
├── System Library
├── Templates
├── Rules
├── Users
├── Companies
├── Subscriptions
└── System Settings

The System Dashboard is available only to System-level users.

28.4 System Dashboard Overview

Example:

┌──────────────────────────────────────────────┐
│ System Dashboard                             │
│                                              │
│ Users              Companies                 │
│ 1,250              85                        │
│                                              │
│ Active Subscriptions                         │
│ 640                                          │
│                                              │
│ System Library Items                         │
│ 2,430                                        │
│                                              │
│ Recent Activity                              │
│ ...                                          │
└──────────────────────────────────────────────┘
28.5 System Library

The System Dashboard provides access to the System Library.

Examples:

Authentication
Payment
Orders
Notifications

System-level Library management can include:

Features
Flows
Templates
Rules
28.6 Individual Dashboard

When the user is not working inside a Company Context:

Individual Dashboard

The user can see:

My Projects
Recent Requirements
Recent Activity

Example:

┌──────────────────────────────────────────────┐
│ Welcome                                      │
│                                              │
│ My Projects                                  │
│                                              │
│ E-Commerce         24 Requirements           │
│ Clinic System      12 Requirements           │
│ POS System         18 Requirements           │
│                                              │
│ Recent Requirements                          │
│ Login                                        │
│ Checkout                                     │
└──────────────────────────────────────────────┘
28.7 Company Dashboard

When the user is working inside a Company Context:

Company Dashboard

The Dashboard can show:

Company Projects
Company Library
Recent Requirements
Company Activity
Members

Example:

┌──────────────────────────────────────────────┐
│ Acme Company                                 │
│                                              │
│ Projects          Requirements               │
│ 12                240                        │
│                                              │
│ Active Projects   8                          │
│                                              │
│ Company Library Items                        │
│ 420                                           │
│                                              │
│ Recent Requirements                           │
│ Login                                         │
│ Checkout                                      │
│ Payment                                       │
└──────────────────────────────────────────────┘
28.8 No Company Admin Role

There is no separate Company Admin role.

Company members are regular Company Members.

Company
├── Member
├── Member
├── Member
└── Member

There is no:

Company Admin

role in the MVP.

28.9 Company Members

All Company Members operate under the Company Context.

Members can work with the resources available to them according to the agreed Company workflow.

The system does not introduce a complex Company RBAC model in the MVP.

28.10 Company Member Editing

A Company Member can:

Create
Edit
Save Draft
Complete
Export

for resources they own or have access to through the agreed Company workflow.

28.11 Publishing

Any Company Member can publish Company Library content.

There is no separate:

Publish Permission

and no:

Company Admin Approval

workflow.

Publishing is available to Company Members.

28.12 Company Library

Company Library is available inside Company Context.

Company
 ↓
Company Library

It can contain:

Features
Flows
Templates
Rules

created or managed within the Company.

28.13 System Library Inside Company Context

Company Members can access:

System Library
+
Company Library

Therefore:

Library
├── System Library
└── Company Library
28.14 Individual Library

An Individual user has access to:

System Library

The Individual context does not include Company Library.

28.15 Context Switcher

If a user belongs to one or more Companies, the application provides a Context Switcher.

Example:

┌────────────────────┐
│ Medhat             │
│                    │
│ ✓ Personal         │
│   Acme Company     │
└────────────────────┘

The user can switch between:

Personal
Company

contexts.

28.16 Context Switching Flow
Current Context
      ↓
User Selects Context
      ↓
Validate Membership
      ↓
Load Context
      ↓
Update Dashboard
      ↓
Update Navigation
28.17 Context Switching Security

The frontend must not be trusted to determine authorization.

If a user attempts to access a Company where they are not a member:

403 Forbidden

The backend must validate Company membership.

28.18 Individual Sidebar

Suggested navigation:

Dashboard

Projects

Library
  └── System Library

Settings
28.19 Company Sidebar

Suggested navigation:

Dashboard

Projects

Library
  ├── System Library
  └── Company Library

Members

Settings
28.20 System Sidebar

Suggested navigation:

Dashboard

System Library
Templates
Rules

Users
Companies
Subscriptions

Settings
28.21 Header

The main Header can contain:

Logo
Context Switcher
Search
Notifications
Profile

Example:

┌────────────────────────────────────────────────────┐
│ Logo   [Acme Company ▼]   Search   🔔   Profile   │
└────────────────────────────────────────────────────┘
28.22 Project Navigation

Inside a Project:

Project
│
├── Overview
├── Requirements
├── Library
└── Settings
28.23 Project Overview

The Project Overview can contain:

Project Name
Description
Requirement Statistics
Recent Requirements
Recent Activity
28.24 Requirements Page

Inside a Project:

Requirements

The page provides:

Search
Filter
Sort
Create Requirement

Example:

┌──────────────────────────────────────────────┐
│ Requirements              [+ Create]         │
│                                              │
│ [ Search requirements... ]                   │
│                                              │
│ Filter: [Status ▼] [Created By ▼]            │
│                                              │
│ User Login            Completed              │
│ Checkout              Draft                  │
│ Payment               Completed              │
└──────────────────────────────────────────────┘
28.25 Requirement Navigation

Inside a Requirement:

Requirement
│
├── Overview
├── Builder
├── Preview
├── Versions
└── Export
28.26 Requirement Builder

The Builder contains:

Library Selection
+
Configuration
+
Live Preview

Example:

┌──────────────────────┬─────────────────────────┐
│ Library              │ Preview                 │
│                      │                         │
│ Authentication       │ User Story              │
│  └ Login             │                         │
│     ☑ Email          │ Acceptance Criteria     │
│     ☑ Password       │                         │
│     ☑ Remember Me    │ Business Rules         │
│                      │                         │
└──────────────────────┴─────────────────────────┘
28.27 Breadcrumbs

Breadcrumbs help the user understand the current location.

Example:

Dashboard
/
Acme Company
/
E-Commerce
/
Requirements
/
User Login
28.28 System vs Company Navigation

There must be a clear separation between System and Company contexts.

System
System Dashboard
 ↓
System Library
 ↓
System Management
Company
Company Dashboard
 ↓
Company Library
 ↓
Company Projects

A Company Member cannot access System Management.

28.29 System Dashboard Access

System management features are available only to authorized System-level users.

Examples:

Users
Companies
Subscriptions
System Settings

Company Members cannot access these areas.

28.30 Company Members Page

The Company can have a Members page:

Members

It can show Company Members and their basic information.

There is no:

Promote to Company Admin

functionality.

28.31 Company Member Invitation

The Company workflow supports inviting members:

Members
 ↓
Invite Member
 ↓
Enter Email
 ↓
Send Invitation
 ↓
User Accepts
 ↓
Join Company

After joining:

Company Member
28.32 Member Ownership

Resources can record their creator:

createdBy

Example:

Requirement
createdBy = Mohamed

This supports:

My Requirements
Created By Filter
Activity
28.33 My Work

A useful shortcut is:

My Work

It can show:

My Projects
My Requirements
Recent Drafts
Recently Updated

This is especially useful inside Company Context.

28.34 Recent Activity

Dashboards can show Recent Activity.

Example:

Mohamed created "Checkout"
Ahmed updated "Login"
Ali published "Payment Flow"

Activity is informational and does not represent an approval process.

28.35 Search

The Header can eventually support global Search across:

Projects
Requirements
Library Items

For the MVP, Search can initially be scoped to the current Context or current resource.

28.36 Notifications

Notifications can include:

Invitation
Project Activity
Requirement Updates

There are no:

Approval Requests

because there is no Approval Workflow.

28.37 Responsive Navigation

The application must support responsive layouts.

Desktop
Sidebar + Content
Mobile
Top Bar
+
Navigation Drawer
28.38 Route Architecture

Suggested routes:

/dashboard

/projects
/projects/:projectId

/projects/:projectId/requirements
/projects/:projectId/requirements/:requirementId

/projects/:projectId/requirements/:requirementId/builder
/projects/:projectId/requirements/:requirementId/versions
/projects/:projectId/requirements/:requirementId/export

Company:

/company
/company/library
/company/members

System:

/system
/system/library
/system/templates
/system/rules
/system/users
/system/companies
/system/subscriptions
28.39 Active Context

The frontend maintains an active context.

Example:

{
  "type": "company",
  "id": "company_123"
}

Possible context types:

individual
company
system

The backend must always validate access to the selected context.

28.40 Authorization Flow

For every protected request:

Request
 ↓
Authentication
 ↓
Identify User
 ↓
Identify Context
 ↓
Check Membership / Ownership
 ↓
Authorization
 ↓
Controller

The frontend is responsible for UX visibility, while the backend is responsible for actual security.

28.41 Dashboard Data

Dashboards should not necessarily load every piece of information in one request.

Possible sections:

Dashboard
├── Statistics
├── Recent Projects
├── Recent Requirements
└── Recent Activity

These can be handled through separate internal services/queries.

28.42 Company Dashboard Data

Company Dashboard is scoped by:

Company ID

and can contain:

Company Projects
Company Requirements
Company Library
Company Members
Company Activity
28.43 Individual Dashboard Data

Individual Dashboard is scoped by:

User ID

and can contain:

Personal Projects
Personal Requirements
Recent Activity
28.44 System Dashboard Data

System Dashboard can contain aggregated System data:

Users
Companies
Subscriptions
Library Items
System Activity
28.45 Module 28 Architecture
                         Application
                              │
                ┌─────────────┼─────────────┐
                ↓             ↓             ↓
             System       Individual      Company
            Context         Context        Context
                │             │             │
                ↓             ↓             ↓
          System Dashboard  Dashboard  Company Dashboard
                │             │             │
                ↓             ↓             ↓
        System Library     Projects   Company Library
                │             │             │
                └─────────────┼─────────────┘
                              ↓
                         Project
                              ↓
                        Requirement
                              ↓
                           Builder
28.46 Module 28 — Final Decisions
System Dashboard:
YES

Individual Dashboard:
YES

Company Dashboard:
YES

Project Dashboard:
YES

Company Admin Role:
NO

Company Member:
YES

Company Member Publishing:
YES

Separate Publish Permission:
NO

Context Switcher:
YES

System Library:
YES

Company Library:
YES

Individual System Library Access:
YES

Company Member System Library Access:
YES

Project Navigation:
YES

Requirement Navigation:
YES

Version Navigation:
YES

Export Navigation:
YES

Company Isolation:
YES

Backend Authorization:
YES

Complex Company RBAC:
NO — MVP

Approval Workflow:
NO

AI:
Phase 2
28.47 Complete Navigation
                    Application
                         │
             ┌───────────┼───────────┐
             ↓           ↓           ↓
          System     Individual    Company
          Context      Context      Context
             │           │           │
             ↓           ↓           ↓
        Dashboard    Dashboard    Dashboard
             │           │           │
             ↓           ↓           ↓
       System Lib    Projects    Projects
       Templates         │           │
       Rules             ↓           ↓
                     Requirements Requirements
                          │           │
                          ↓           ↓
                       Builder     Builder
                          │           │
                          ↓           ↓
                        Preview     Preview
                          │           │
                          ↓           ↓
                        Render      Render
                          │           │
                          ↓           ↓
                        Export      Export
28.48 Module 28 Summary

Module 28 defines the Dashboard and Navigation architecture.

Key principles:

The System has its own independent Dashboard.
Individual users have an Individual Dashboard.
Company users have a Company Dashboard.
Projects have their own Dashboard.
There is no Company Admin role.
Company Members can publish without a separate Publish Permission.
Company Members can access the System Library and Company Library.
Individual users can access the System Library.
Context Switching is supported.
Backend authorization validates every protected context.
Company resources are isolated.
Project and Requirement navigation are explicit.
Search and Notifications are supported.
There is no Approval Workflow.
Complex Company RBAC is outside the MVP.
AI remains a Phase 2 feature.
Next Module

Module 29 — Authentication & User Account Management

The next module will define:

Registration
Login
Logout
Forgot Password
Reset Password
Email Verification
User Profile
Company Invitations
Company Membership
Context after Login
Authentication architecture using NestJS + MongoDB
"""
path = Path("/mnt/data/module_28_dashboard_navigation_architecture.md")
path.write_text(content, encoding="utf-8")
print(path)
