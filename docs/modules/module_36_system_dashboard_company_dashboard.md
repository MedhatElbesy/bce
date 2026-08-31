from pathlib import Path

content = """# Module 36 — System Dashboard & Company Dashboard

## 36.1 Objective

Define the dashboards for the SaaS platform at two distinct levels:

```text
System Dashboard
      ↓
System Admin

Company Dashboard
      ↓
Company Admin / Authorized Company Users

The dashboards must respect the multi-tenant hierarchy:

System
  ↓
Company
  ↓
Business
  ↓
Project
  ↓
Requirement
36.2 System Dashboard

The System Dashboard is available to System Admin users.

Suggested navigation:

System Dashboard
│
├── Overview
├── Companies
├── Users
├── Subscriptions
├── System Library
├── Activity
└── System Settings
36.3 System Overview

The System Dashboard provides platform-level metrics.

Example:

Companies        125
Active Users     842
Projects         1,430
Requirements     18,720
Active Plans     113

Additional metrics:

New Companies
New Users
Requirements Created
Active Subscriptions
36.4 System Dashboard vs Company Dashboard
System Dashboard	Company Dashboard
All Companies	One Company
All Users	Company Team
System Library	Company Library
Subscription Overview	Company Subscription
System Activity	Company Activity
Platform Statistics	Company Statistics
36.5 Company Dashboard

The Company Dashboard is scoped to one Company.

Suggested navigation:

Company Dashboard
│
├── Overview
├── Businesses
├── Projects
├── Requirements
├── Company Library
├── Team
└── Activity
36.6 Company Overview

Example:

My Company

Businesses       5
Projects         27
Requirements     642
Team Members     14

Only data belonging to the current Company should be displayed.

36.7 Business Management

A Company can have multiple Businesses.

Company
├── Business A
├── Business B
├── Business C
└── Business D

Each Business can contain:

Projects
Requirements
Library Usage
Activity
36.8 Business Overview

Inside a Business:

Business
│
├── Overview
├── Projects
├── Requirements
├── Library
└── Activity
36.9 System Companies

System Admin can view all Companies.

Example:

Companies
────────────────────────────
Company       Users   Status
Company A      12     Active
Company B       7     Active
Company C      21     Trial
Company D       0     Suspended
36.10 Company Details

System Admin can open a Company and view:

Company A
│
├── Overview
├── Users
├── Businesses
├── Projects
├── Subscription
├── Library Usage
└── Activity
36.11 System Users

System Admin can view platform users:

Users
────────────────────────────
Name       Company     Status
Ahmed      Company A   Active
Sara       Company B   Active
Omar       Company C   Suspended
36.12 Subscription Metrics

System Dashboard displays:

Total Subscriptions
Active Subscriptions
Trial Subscriptions
Expired Subscriptions
Cancelled Subscriptions
36.13 Company Subscription

Company Admin can view:

Current Plan
Billing Cycle
Start Date
Renewal Date
Usage
Limits

Example:

Plan: Business

Users:
12 / 20

Businesses:
4 / 6

Projects:
18 / 50
36.14 Usage Metrics

Separate:

Subscription Limits

from:

Actual Usage

Example:

Projects
18 / 50

Users
12 / 20
36.15 System Library Dashboard

System Admin can manage:

System Library
│
├── Features
├── Flows
├── Templates
├── Categories
└── Versions

This connects the System Dashboard to the System Library architecture.

36.16 Company Library Dashboard

Company Admin can manage:

Company Library
│
├── Features
├── Flows
├── Templates
└── Categories

Company-specific Library Items are isolated from other Companies.

36.17 Library Usage

System Admin can view aggregate Library usage.

Examples:

Most Used Features
Most Used Templates
Most Used Flows

Example:

Authentication      542 uses
Payment              421 uses
Notifications        318 uses
36.18 System Activity

System-level activity may include:

Company Created
User Registered
Subscription Started
Library Item Published
Requirement Created
36.19 Company Activity

Company-level activity may include:

User Joined
Project Created
Requirement Created
Requirement Published
Library Item Added
36.20 Recent Activity

System example:

Recent System Activity

Company A subscribed
Ahmed created an account
Authentication template updated
Company B upgraded plan

Company example:

Recent Activity

Medhat created Project A
Ahmed created Requirement REQ-0021
Sara published REQ-0019
36.21 System Health

System Admin may see high-level platform health:

API Status
Database Status
Queue Status
Storage Status
WebSocket Status

Example:

API             Healthy
MongoDB         Healthy
Redis           Healthy
Workers         Healthy
WebSocket       Healthy

This is a lightweight dashboard view, not a replacement for a dedicated observability platform.

36.22 System Dashboard Widgets

Suggested widgets:

Total Companies
Active Users
Active Subscriptions
Total Projects
Total Requirements
System Library Items
36.23 Company Dashboard Widgets

Suggested widgets:

Businesses
Projects
Requirements
Team Members
Library Items
Subscription Usage
36.24 Role-Based Dashboard

Dashboard visibility depends on the user's role.

System Admin
    ↓
System Dashboard
Company Admin
    ↓
Company Dashboard
Company Member
    ↓
Limited Company Workspace
36.25 Tenant Isolation

A Company user must never see data belonging to another Company.

Restricted data includes:

Other Companies
Other Companies' Users
Other Companies' Businesses
Other Companies' Projects
Other Companies' Requirements
Other Companies' Company Library

Tenant isolation must be enforced in the Backend, not only in React.

36.26 System Admin Access

System Admin has platform-level visibility:

All Companies
All Users
System Library
Subscriptions
System Activity
System Metrics
System Health
36.27 Company Admin Access

Company Admin can manage data within the Company:

Company
Businesses
Projects
Requirements
Company Library
Team
Company Activity
Subscription

Access is still controlled by permissions.

36.28 Dashboard APIs — System

Suggested endpoints:

GET /admin/dashboard
GET /admin/companies
GET /admin/users
GET /admin/subscriptions
GET /admin/library
GET /admin/activity
GET /admin/health
36.29 Dashboard APIs — Company

Suggested endpoints:

GET /company/dashboard
GET /company/businesses
GET /company/projects
GET /company/requirements
GET /company/library
GET /company/team
GET /company/activity
GET /company/subscription
36.30 NestJS Structure

Suggested backend structure:

DashboardModule
├── DashboardController
├── DashboardService
├── SystemDashboardService
├── CompanyDashboardService
├── MetricsService
├── ActivityService
└── DTOs
36.31 React Structure

Suggested frontend structure:

src/
└── features/
    └── dashboard/
        ├── system/
        │   ├── SystemDashboard.tsx
        │   ├── SystemStats.tsx
        │   ├── CompaniesWidget.tsx
        │   ├── UsersWidget.tsx
        │   └── SubscriptionWidget.tsx
        │
        └── company/
            ├── CompanyDashboard.tsx
            ├── CompanyStats.tsx
            ├── BusinessesWidget.tsx
            ├── ProjectsWidget.tsx
            └── UsageWidget.tsx
36.32 Dashboard Data Flow

System:

System Admin
      ↓
React System Dashboard
      ↓
NestJS Dashboard API
      ↓
System Metrics / Services
      ↓
MongoDB

Company:

Company Admin
      ↓
React Company Dashboard
      ↓
NestJS Dashboard API
      ↓
Company-scoped Services
      ↓
MongoDB
36.33 Dashboard Performance

Dashboard endpoints should avoid loading unnecessary detailed data.

Prefer:

Aggregations
Counters
Pagination
Cached Metrics

for large datasets.

Detailed records should be loaded only when the user navigates to the relevant section.

36.34 Dashboard Permissions

Dashboard access should be checked before returning data.

Example:

Authenticated User
        ↓
Role
        ↓
Permission
        ↓
Tenant Scope
        ↓
Dashboard Data
36.35 Important Architecture Rule

React controls the presentation.

NestJS controls:

Authentication
Authorization
Tenant Isolation
Data Access
Metrics
Business Rules

Never rely on React to enforce tenant security.

36.36 Complete Hierarchy
                         SaaS Platform
                              │
                 ┌────────────┴────────────┐
                 ↓                         ↓
          System Dashboard          Company Dashboard
                 │                         │
          System Admin              Company Admin
                 │                         │
       ┌─────────┼─────────┐       ┌───────┼────────┐
       ↓         ↓         ↓       ↓       ↓        ↓
   Companies   Users   Subscriptions Businesses Projects
       │         │         │               │       │
       └─────────┼─────────┘               │       │
                 ↓                         ↓       ↓
           System Library            Requirements  Library
                 │
                 ↓
          System Activity
36.37 Final Decisions
System Dashboard:
YES

Company Dashboard:
YES

Business Management:
YES

System Metrics:
YES

Company Metrics:
YES

System Library Dashboard:
YES

Company Library Dashboard:
YES

System Activity:
YES

Company Activity:
YES

Subscription Metrics:
YES

Usage Metrics:
YES

System Health:
YES

Role-Based Dashboard:
YES

Tenant Isolation:
YES

Backend Enforcement:
YES

Dashboard Pagination:
YES

Dashboard Aggregations:
YES

AI:
NO — Phase 2
36.38 Core Hierarchy Decision

The final platform hierarchy is:

SYSTEM
   ↓
COMPANY
   ↓
BUSINESS
   ↓
PROJECT
   ↓
REQUIREMENT

The dashboards follow the same hierarchy:

System Dashboard
       ↓
Company Dashboard
       ↓
Business / Project Workspace
       ↓
Requirement Builder
Module 36 Summary

Module 36 defines the two main dashboard levels.

System Dashboard

Used by System Admin to manage and monitor the entire SaaS platform:

Companies
Users
Subscriptions
System Library
Activity
Metrics
Health
Company Dashboard

Used by Company users to manage their own organization:

Businesses
Projects
Requirements
Company Library
Team
Activity
Subscription
Usage

The most important architectural rule is:

System Admin → System Scope
Company User → Company Scope

Tenant isolation must be enforced by NestJS and the data-access layer, not only by the React frontend.

Next Module

Module 37 — Authentication, Authorization & RBAC

This module will define:

System Admin
Company Admin
Business Admin
BA / Member

and:

JWT Authentication
Refresh Tokens
Roles
Permissions
Guards
Tenant Isolation
Route Protection
Resource Access

It will become the security foundation for all modules implemented afterward.
"""

path = Path("/mnt/data/module_36_system_dashboard_company_dashboard.md")
path.write_text(content, encoding="utf-8")
print(path)
