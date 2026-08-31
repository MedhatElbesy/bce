from pathlib import Path

content = """# Module 37 — Authentication, Authorization & RBAC

## 37.1 Objective

Define the authentication and authorization foundation for the SaaS platform.

This module covers:

- Authentication
- Authorization
- Roles
- Permissions
- JWT
- Refresh Tokens
- Guards
- Tenant Isolation
- Resource Access
- Role-based Dashboard Access

Core hierarchy:

```text
SYSTEM
   │
   ├── System Admin
   │
   └── Companies
          │
          ├── Company Admin
          ├── Business Admin
          └── BA / Member
37.2 Authentication

Authentication answers:

Who are you?

Flow:

Login
  ↓
Validate Credentials
  ↓
Generate Access Token
  ↓
Generate Refresh Token
  ↓
Authenticated Session
37.3 Authorization

Authorization answers:

What are you allowed to do?

Example:

User authenticated
        ↓
Can user create Requirement?
        ↓
Check Permission
        ↓
Allow / Deny
37.4 User Types

Core roles:

System Admin
Company Admin
Business Admin
BA / Member
37.5 System Admin

System Admin manages the SaaS platform.

Capabilities:

Manage Companies
Manage Users
Manage System Library
Manage System Templates
View Subscriptions
View System Activity
View System Metrics
Manage System Settings
37.6 Company Admin

Company Admin manages one Company.

Capabilities:

Manage Company Users
Manage Businesses
Manage Projects
Manage Requirements
Manage Company Library
Manage Company Templates
View Company Activity
View Subscription

Company Admin has no access to other Companies.

37.7 Business Admin

Business Admin manages a specific Business.

Capabilities:

Manage Business
Manage Projects
Manage Requirements
View Business Activity

Business Admin cannot manage:

Other Businesses
Company Subscription
System Library
Other Companies

unless explicit permissions are later introduced.

37.8 BA / Member

The BA / Member uses the platform to build and manage Requirements according to assigned permissions.

Possible capabilities:

View Projects
Create Requirements
Edit Requirements
Generate Requirements
Use Library
View Allowed Requirements
37.9 Role vs Permission

A Role is a collection of Permissions.

Example:

Company Admin
      ↓
Permissions
├── project.create
├── project.edit
├── requirement.create
├── requirement.edit
└── company.user.manage

Business logic should depend primarily on Permissions rather than hardcoding Roles everywhere.

37.10 Permission Naming

Use:

resource.action

Examples:

company.view
company.edit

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
37.11 System Permissions

Examples:

system.dashboard.view
system.settings.manage
system.company.view
system.company.manage
system.user.view
system.user.manage
system.library.manage
system.subscription.view
system.activity.view
37.12 Company Permissions

Examples:

company.dashboard.view
company.edit

company.user.view
company.user.invite
company.user.manage

company.business.view
company.business.create
company.business.edit
company.business.archive

company.project.view
company.project.create
company.project.edit

company.requirement.view
company.requirement.create
company.requirement.edit
company.requirement.publish
company.requirement.archive

company.library.view
company.library.create
company.library.edit
company.library.publish
37.13 Role-Permission Matrix
Permission	System Admin	Company Admin	Business Admin	BA
System Dashboard	✅	❌	❌	❌
Company Dashboard	❌	✅	Limited	Limited
Manage Companies	✅	❌	❌	❌
Manage Company Users	✅	✅	❌	❌
Manage Businesses	✅	✅	Own	❌
Create Projects	✅	✅	✅	According to permission
Create Requirements	✅	✅	✅	✅
Publish Requirements	✅	✅	According to permission	According to permission
Manage System Library	✅	❌	❌	❌
Manage Company Library	✅	✅	According to permission	According to permission
37.14 JWT Authentication

Use JWT for API authentication.

Flow:

POST /auth/login
        ↓
Validate User
        ↓
Access Token
+
Refresh Token
37.15 Access Token

Access Token should have a short lifetime.

Example:

15 minutes

It is used to access protected APIs.

Authorization: Bearer <access_token>
37.16 Refresh Token

Refresh Token is used to obtain a new Access Token.

Access Token Expired
        ↓
Refresh Token
        ↓
New Access Token

Refresh Tokens should be revocable.

37.17 JWT Payload

Suggested payload:

{
  "sub": "userId",
  "role": "company_admin",
  "companyId": "companyId"
}

Avoid putting a very large and frequently changing permission list inside the JWT.

37.18 NestJS Guards

Recommended Guards:

JwtAuthGuard
RolesGuard
PermissionsGuard
TenantGuard

Request flow:

Request
 ↓
JWT Guard
 ↓
Roles Guard
 ↓
Permission Guard
 ↓
Tenant Guard
 ↓
Controller
37.19 JWT Guard

Validates:

Token Exists
Token Valid
Token Not Expired
User Exists
37.20 Roles Guard

Used where access is explicitly role-based.

Example:

@Roles('company_admin')

Example behavior:

Company Admin
      ↓
Allowed

BA
 ↓
Denied
37.21 Permission Guard

Prefer permission-based authorization for most application operations.

Example:

@RequirePermission('requirement.create')

This makes the authorization system more flexible.

37.22 Tenant Guard

Tenant isolation is one of the most important security requirements.

Example:

User
companyId = A

tries to access:

Project
companyId = B

Result:

403 Forbidden

or, where appropriate:

404 Not Found

to avoid exposing whether the resource exists.

37.23 Tenant Isolation

Each Company has an isolated data scope.

Company A
├── Users
├── Businesses
├── Projects
├── Requirements
└── Library
Company B
├── Users
├── Businesses
├── Projects
├── Requirements
└── Library

Cross-tenant access is prohibited.

37.24 Backend Enforcement

Tenant security must not depend on React.

Incorrect:

React hides Company B

Correct:

NestJS
 ↓
Company Scope
 ↓
MongoDB Query

The backend must enforce tenant boundaries.

37.25 Company-Scoped Query

Conceptually:

find({
  companyId: currentUser.companyId
})

The backend should derive the Company scope from authenticated context rather than trusting a client-provided companyId.

37.26 Resource Ownership

A Requirement belongs to a Project.

Requirement
 ↓
Project
 ↓
Business
 ↓
Company

Before allowing access:

User
 ↓
Company
 ↓
Business
 ↓
Project
 ↓
Requirement

Every relevant ownership level must be valid.

37.27 System Scope

System Library is different from Company Library.

System Library
     ↓
Platform Scope

Company Library:

Company Library
     ↓
Company Scope
37.28 Library Access

A Company user may access:

System Library
+
Company Library

according to permissions.

A Company must never access another Company's private Library.

37.29 Authentication APIs

Suggested endpoints:

POST /auth/register
POST /auth/login
POST /auth/refresh
POST /auth/logout
GET  /auth/me
37.30 Logout

Logout should invalidate the Refresh Token.

Client
 ↓
Logout API
 ↓
Invalidate Refresh Token

Access Tokens are short-lived and expire automatically.

37.31 Password Security

Passwords must never be stored as plaintext.

Password
 ↓
Hash
 ↓
MongoDB

During login:

Password
 ↓
Compare Hash
 ↓
Valid / Invalid

Use a modern password hashing algorithm supported by the application stack.

37.32 Login Flow
React
 ↓
POST /auth/login
 ↓
NestJS
 ↓
Validate Credentials
 ↓
Generate JWT
 ↓
Return Authentication Result
 ↓
React Stores Session State
37.33 React Authentication Structure

Suggested:

features/
└── auth/
    ├── Login.tsx
    ├── Register.tsx
    ├── auth.api.ts
    ├── auth.store.ts
    └── auth.types.ts
37.34 Protected Routes

Public:

/login
/register

Protected:

/dashboard
/projects
/requirements
/library
37.35 Frontend Route Guard
User
 ↓
Authenticated?
 ├── No → /login
 └── Yes
       ↓
     Check Role/Permission
       ↓
     Render Page

Frontend protection is for UX.

Backend authorization is the actual security boundary.

37.36 Session Initialization

When React starts:

Application Start
 ↓
Check Authentication
 ↓
GET /auth/me
 ↓
Load Current User
 ↓
Load Company Context
 ↓
Load Permissions
37.37 Current User

Frontend may need:

userId
name
email
role
companyId
businessIds
permissions

Only expose what the frontend actually needs.

37.38 Company Context

For a Company user:

Current Company

If the user has access to multiple Businesses:

Current Business

The UI may allow switching Business Context where appropriate.

37.39 Business Context

Example:

Company
   ↓
Business A
   ↓
Projects

User switches to:

Business B

The frontend loads Business B data, while NestJS independently validates access to Business B.

37.40 Permission Checking in React

A helper can improve UX:

hasPermission('requirement.create')

Example:

if (hasPermission('requirement.create')) {
    showCreateButton();
}

This does not replace backend authorization.

37.41 Authorization Error

If the user lacks permission:

403 Forbidden

Frontend message:

You don't have permission to perform this action.
37.42 Authentication Error

Invalid or expired Access Token:

401 Unauthorized

Flow:

401
 ↓
Try Refresh Token
 ↓
Success → Retry Request

If refresh fails:

Logout
 ↓
/login
37.43 RBAC Data Model

Suggested collections:

users
roles
permissions
refresh_tokens
37.44 User Model

Conceptual:

{
  "_id": "...",
  "name": "Ahmed",
  "email": "ahmed@example.com",
  "passwordHash": "...",
  "role": "company_admin",
  "companyId": "...",
  "status": "active"
}
37.45 Role Model

Conceptual:

{
  "_id": "...",
  "name": "company_admin",
  "scope": "company",
  "permissions": [
    "company.dashboard.view",
    "company.user.manage",
    "requirement.create"
  ]
}
37.46 Permission Model

Conceptual:

{
  "_id": "...",
  "key": "requirement.create",
  "resource": "requirement",
  "action": "create"
}
37.47 Refresh Token Model

Store Refresh Tokens securely.

Conceptually:

userId
tokenHash
expiresAt
revokedAt
createdAt
37.48 Account Status

User statuses:

invited
active
suspended
disabled

Example flow:

Invited
 ↓
Active
 ↓
Suspended
37.49 Company User Invitation

Company Admin can invite a User:

Invite User
 ↓
Email
 ↓
Role
 ↓
Invitation
 ↓
User Accepts
 ↓
Account Activated

The detailed Invitation System can be expanded in a later module.

37.50 Security Rules

Critical rules:

Never trust client-provided companyId
Never trust client-provided role
Never trust client-provided permissions
Never expose passwords
Never store plaintext passwords
Always validate resource ownership
Always enforce authorization on backend
37.51 Complete Authorization Flow
                    Request
                       │
                       ↓
                  JWT Guard
                       │
                       ↓
                  User Found
                       │
                       ↓
                 Role / Permission
                       │
                       ↓
                  Tenant Guard
                       │
                       ↓
                Resource Access
                       │
                       ↓
                   Service
                       │
                       ↓
                   MongoDB
37.52 Final Decisions
Authentication:
JWT

Refresh Tokens:
YES

Authorization:
RBAC + Permissions

System Admin:
YES

Company Admin:
YES

Business Admin:
YES

BA / Member:
YES

JWT Guard:
YES

Roles Guard:
YES

Permission Guard:
YES

Tenant Guard:
YES

Tenant Isolation:
YES

Backend Enforcement:
YES

System Scope:
YES

Company Scope:
YES

Business Scope:
YES

Resource Ownership:
YES

Password Hashing:
YES

Refresh Token Revocation:
YES

AI:
NO — Phase 2
37.53 Final Security Hierarchy
SYSTEM
   │
   └── System Admin
          │
          └── All Companies
                 │
                 ├── Company Admin
                 │      │
                 │      └── Company
                 │             │
                 │             ├── Businesses
                 │             │      └── Business Admin
                 │             │
                 │             ├── Projects
                 │             │
                 │             ├── Requirements
                 │             │
                 │             └── Company Library
                 │
                 └── BA / Members
Module 37 Summary

Module 37 provides the security foundation for the entire platform.

Core concepts:

Authentication
    ↓
Who are you?

Authorization
    ↓
What can you do?

Tenant Isolation
    ↓
Which Company's data can you access?

The backend is the real security boundary:

React
  ↓
UX / Route Protection

NestJS
  ↓
Real Security
  ↓
MongoDB
Next Module

Module 38 — MongoDB Database Architecture & Mongoose Schemas

This module will translate the agreed business architecture into a real MongoDB design using:

MongoDB
Mongoose
NestJS

It will define:

Collections
Documents
Relationships
Tenant Scoping
Indexes
Embedded vs Referenced Data
Schema Design
Audit Data
Versioning Data
"""
path = Path("/mnt/data/module_37_authentication_authorization_rbac.md")
path.write_text(content, encoding="utf-8")
print(f"Download the Module 37 MD file")
