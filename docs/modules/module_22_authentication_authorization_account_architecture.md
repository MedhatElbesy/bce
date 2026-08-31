from pathlib import Path

content = r"""# Module 22 — Authentication, Authorization & Account Architecture

## 22.1 Objective

Define the authentication and authorization architecture for the platform.

This module covers:

- User Account
- Registration
- Login
- JWT
- Individual Account
- Company Membership
- Invitations
- Access Control
- Company Context
- NestJS Guards

The architecture is intentionally simple for the MVP.

---

## 22.2 User is the Core Account

There is one User account model.

```text
User
 │
 ├── Individual Resources
 │
 └── Company Memberships
          ├── Company A
          ├── Company B
          └── ...

The same User can work as an Individual and be a Member of multiple Companies at the same time.

22.3 Registration

Registration flow:

Register
   ↓
Create User
   ↓
Account Active
   ↓
Login

Basic fields:

name
email
password
status
createdAt
updatedAt
22.4 Email Uniqueness

Email must be unique across the platform.

User A
email = mohamed@example.com

Another User cannot register using the same email.

MongoDB:

unique index on email
22.5 Password Security

Passwords must never be stored as plain text.

Password
   ↓
Hash
   ↓
MongoDB

Use a secure password hashing algorithm such as:

Argon2

or:

bcrypt

The original password is never stored.

22.6 Login

Login flow:

Email + Password
       ↓
Validate Credentials
       ↓
Generate JWT
       ↓
Return Token

Example:

POST /api/v1/auth/login

Example response:

{
  "accessToken": "...",
  "user": {
    "id": "...",
    "name": "Mohamed",
    "email": "mohamed@example.com"
  }
}
22.7 JWT Authentication

The MVP uses JWT authentication.

React
  ↓
Login
  ↓
NestJS
  ↓
JWT
  ↓
React

Authenticated requests use:

Authorization: Bearer <token>
22.8 JWT Payload

Keep the JWT payload minimal.

Example:

{
  "sub": "user_id",
  "email": "mohamed@example.com"
}

Do not store large permission structures or Company memberships inside the JWT.

Company membership can change while a token is still valid, so access should be validated against the database.

22.9 Authentication Guard

Protected endpoints use a JWT Authentication Guard.

Flow:

Request
  ↓
JWT Guard
  ↓
Valid Token?
  ├── NO  → 401 Unauthorized
  └── YES
        ↓
      User

In NestJS this can be implemented using:

JwtAuthGuard
22.10 Authentication vs Authorization

These are separate concepts.

Authentication
Who are you?

Example:

JWT
 ↓
User #123
Authorization
Are you allowed to perform this action?

Example:

User #123
 ↓
Company #10
 ↓
Is Member?
 ↓
YES
22.11 Individual Context

When the User works as an Individual:

User
 ↓
Individual Context
 ↓
Projects
 ↓
Requirements

The Backend must ensure that personal resources belong to the authenticated User.

22.12 Company Context

A User may belong to multiple Companies.

Example:

Mohamed
 ├── Company A
 ├── Company B
 └── Company C

Requests that operate inside a Company must identify the Company context.

Example:

GET /api/v1/companies/{companyId}/projects

The Backend validates:

JWT User
   ↓
Company ID
   ↓
Membership?
   ↓
YES → Continue
NO  → 403 Forbidden
22.13 Company Membership

Membership represents the relationship:

User
+
Company

Example:

Company A
 ├── Ahmed
 ├── Mohamed
 └── Ali

MongoDB collection:

company_members

Example:

{
  "_id": "membership_id",
  "companyId": "company_id",
  "userId": "user_id",
  "status": "active",
  "joinedAt": "..."
}
22.14 Membership Uniqueness

A User cannot have duplicate Memberships in the same Company.

Recommended MongoDB compound unique index:

{
  companyId: 1,
  userId: 1
}
22.15 Company Owner

Every Company has an Owner:

Company
   ↓
ownerId

Important:

Company Owner
≠
Company Admin Role

We do not need a separate company_admin role for the MVP.

The Owner is a business concept, not a complex Company RBAC role.

22.16 Invitation

Company Members can invite users.

Flow:

Company Member
 ↓
Enter Email
 ↓
Create Invitation
 ↓
Send Invitation
 ↓
User Accepts
 ↓
Create Membership
22.17 Invitation for Existing User

If the invited person already has an account:

Mohamed
 ↓
Invitation
 ↓
Accept
 ↓
Company Membership

No new account is required.

22.18 Invitation for New User

If the invited person does not have an account:

Invite Email
      ↓
Invitation
      ↓
Register
      ↓
Accept Invitation
      ↓
Company Membership
22.19 Invitation Status

Invitation lifecycle:

Pending
   ↓
Accepted

or:

Pending
   ↓
Rejected

or:

Pending
   ↓
Expired

Example:

{
  "_id": "invitation_id",
  "companyId": "company_id",
  "email": "mohamed@example.com",
  "invitedBy": "user_id",
  "status": "pending",
  "expiresAt": "..."
}
22.20 Invitation Security

An invitation must use a secure random token.

Invitation
 ↓
Secure Token
 ↓
Email
 ↓
Accept

The token must be:

Random
Single-use
Expirable
22.21 Accept Invitation

Flow:

Validate Token
      ↓
Not Expired?
      ↓
Not Used?
      ↓
User matches invitation?
      ↓
Create Membership
      ↓
Invitation = Accepted
22.22 Company Membership Requirement

A User cannot access Company resources without being a Member.

User
 ↓
Company Request
 ↓
Membership Check

If no active Membership exists:

403 Forbidden
22.23 Company Resource Access

Example:

GET /companies/{companyId}/projects

Backend flow:

JWT
 ↓
User
 ↓
Company
 ↓
Check Membership
 ↓
Allowed
22.24 Resource Ownership

For personal resources:

User
 ↓
Project
 ↓
Requirement

The Backend verifies:

resource.ownerId === currentUser.id

For Company resources, it verifies the Company scope and active Membership.

22.25 Company Member Editing

The Company does not use a complex permission matrix for the MVP.

Core rule:

Member
 ↓
Own Resource
 ↓
Can Edit

For shared Company resources, access is determined by the Company membership and resource-scope rules.

22.26 Publishing

Any Company Member can publish Company Library content.

Company Member
       ↓
Company Library
       ↓
Publish

No separate:

Company Admin

role is required.

No mandatory:

Owner Approval

is required for Company publishing.

22.27 System Resources

System Library is different from Company Library.

System Library
      ↓
System-level Access

System Library access does not depend on Company Membership.

System resources are managed through the System Dashboard and platform-level rules.

22.28 Guards Architecture

NestJS should separate Authentication from Company access checks.

Example Guards:

JwtAuthGuard

Responsible for:

Authentication

And:

CompanyMemberGuard

Responsible for:

Is User an active Member of this Company?

Example:

@UseGuards(
  JwtAuthGuard,
  CompanyMemberGuard
)
22.29 Company Member Guard

The Guard performs:

Request
 ↓
Get User from JWT
 ↓
Get companyId
 ↓
Query Membership
 ↓
Active?
 ├── NO → 403 Forbidden
 └── YES → Continue
22.30 Resource Ownership Guard

Some resources may require an ownership check.

Example:

PATCH /requirements/{id}

The Backend can verify:

Requirement
 ↓
createdBy
 ↓
Current User?

or apply the appropriate Company/resource scope rules.

22.31 No Global Role System for MVP

We will not start the MVP with a complex Company RBAC system such as:

Roles
Permissions
Policies
Scopes
RBAC Matrix
ABAC

Instead, access is based on:

Authentication
+
Membership
+
Ownership
+
Resource Scope

This keeps the MVP simpler and easier to maintain.

22.32 Account Architecture

Final structure:

                         User
                          │
             ┌────────────┴────────────┐
             ↓                         ↓
      Individual Context        Company Memberships
             │                         │
             ↓                    ┌────┴────┐
         Projects                 ↓         ↓
             │                Company A  Company B
             ↓                    │
       Requirements               ↓
                              Projects
                                  │
                                  ↓
                             Requirements
22.33 Authentication Flow
Register
   ↓
User Created
   ↓
Login
   ↓
JWT
   ↓
Authenticated Requests
22.34 Company Invitation Flow
Company Member
      ↓
Invite Email
      ↓
Invitation Created
      ↓
Email Sent
      ↓
User Accepts
      ↓
Membership Created
      ↓
Company Access
22.35 Authorization Flow
Request
   ↓
JWT Authentication
   ↓
Identify User
   ↓
Identify Resource
   ↓
Check Scope
   ↓
Check Membership / Ownership
   ↓
Allow / Deny
22.36 API Structure

Initial Authentication endpoints:

/api/v1/auth
POST /register
POST /login
POST /logout
GET  /me

Company endpoints:

/api/v1/companies

Examples:

POST /companies
GET  /companies
GET  /companies/:companyId

Membership / Invitation:

POST /companies/:companyId/invitations
GET  /companies/:companyId/members

POST /invitations/:token/accept
POST /invitations/:token/reject

These are initial API directions and will be finalized in the API Architecture module.

22.37 Logout

For the simplest MVP:

Logout
 ↓
Remove Token from Client

A more advanced token revocation strategy can be added later.

22.38 Refresh Token

Production-ready JWT authentication may use:

Access Token
Short-lived

Refresh Token
Long-lived

Refresh Token rotation and revocation should be finalized before implementation.

22.39 Password Reset

Authentication must support:

Forgot Password

Flow:

Forgot Password
      ↓
Email
      ↓
Reset Token
      ↓
New Password
      ↓
Password Updated

Reset tokens must be:

Single-use
+
Expirable
22.40 Email Verification

Account verification can follow:

Register
 ↓
Email Verification
 ↓
Active Account

Email Verification is part of the Authentication module.

For the MVP, the implementation should remain simple and avoid unnecessary complexity.

22.41 Module 22 Final Decisions
Authentication:
JWT

User:
Single Account Model

Individual:
YES

Company Membership:
YES

Multiple Companies per User:
YES

Company Admin Role:
NO

Company Owner:
YES

Company Permission Matrix:
NO

Membership Check:
YES

Ownership Check:
YES

Company Publishing:
Any Member

Invitation:
YES

Invitation Token:
Secure + Single-use + Expirable

Password Hash:
Argon2 / bcrypt

Email:
Unique

System Library:
Platform-level

Company Library:
Company-level

NestJS Guards:
YES

Refresh Token:
To be finalized before implementation

Password Reset:
YES

Email Verification:
YES

AI:
Phase 2
22.42 Core Authorization Model

The final MVP authorization model is:

              Authentication
                     ↓
                  User
                     ↓
          ┌──────────┴──────────┐
          ↓                     ↓
    Individual             Company
                                ↓
                           Membership
                                ↓
                         Resource Ownership
                                ↓
                         Allow / Deny

This intentionally avoids a complex Company RBAC system in the MVP.

22.43 Module 22 Summary

The authentication architecture is centered around one User Account that can operate independently or through Company Memberships.

User
 ↓
Authentication
 ↓
JWT
 ↓
Individual / Company Context
 ↓
Membership + Ownership
 ↓
Authorization
 ↓
Resources

The next module is:

Module 23 — API Architecture & Endpoint Design
"""

path = Path("/mnt/data/module_22_authentication_authorization_account_architecture.md")
path.write_text(content, encoding="utf-8")
print(f"Created: {path}")