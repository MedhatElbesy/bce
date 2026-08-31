from pathlib import Path

content = """# Module 29 — Authentication & User Account Management

## 29.1 Objective

Define authentication, user accounts, company membership, invitations, and context handling.

Technology:

```text
Frontend: React
Backend: NestJS
Database: MongoDB
Authentication: JWT
29.2 Registration
Register
 ↓
Name
Email
Password
 ↓
Create Account
 ↓
Email Verification
 ↓
Login
29.3 Login
Email
Password
 ↓
Authentication
 ↓
User
 ↓
Determine Context
 ↓
Dashboard

A user without any Company Membership goes to the Individual Dashboard.

29.4 Authentication Technology
React
  ↓
NestJS Auth Module
  ↓
MongoDB
29.5 Access Token

Use a JWT Access Token.

Request
 ↓
JWT
 ↓
Authentication Guard
 ↓
Current User
29.6 Refresh Token

Use:

Access Token
+
Refresh Token

The Access Token is short-lived while the Refresh Token is long-lived and can be used to obtain a new Access Token.

29.7 Password Security

Passwords must never be stored as plain text.

Password
 ↓
Hash
 ↓
MongoDB

Recommended hashing algorithm:

Argon2
29.8 Email Verification

After registration:

Account Created
 ↓
Verification Email
 ↓
User Clicks Link
 ↓
Email Verified
29.9 Forgot Password
Forgot Password
 ↓
Enter Email
 ↓
Send Reset Link
 ↓
Open Link
 ↓
New Password
 ↓
Password Updated
29.10 Reset Password Token

The reset token should be:

Short-lived
Single-use

The raw token should not be stored directly when avoidable.

29.11 Logout
Logout
 ↓
Invalidate Refresh Token
 ↓
Clear Client Authentication State

Access Tokens are short-lived and eventually expire.

29.12 User Profile
Profile
├── Name
├── Email
├── Avatar
├── Password
└── Settings
29.13 User Account Structure

Initial structure:

User
├── id
├── name
├── email
├── passwordHash
├── emailVerified
├── avatar
├── status
├── createdAt
└── updatedAt
29.14 User Status

Initial statuses:

active
suspended

If a User is suspended:

Login
 ↓
Account Suspended
29.15 Company Membership

A User is connected to a Company through Membership.

User
 ↓
Company Membership
 ↓
Company

A User can belong to multiple Companies.

Example:

Mohamed
│
├── Personal Context
│
├── Company A
│
└── Company B
29.16 Membership Structure

Initial structure:

CompanyMembership
├── id
├── userId
├── companyId
├── status
├── joinedAt
└── createdAt

Statuses:

invited
active
removed
29.17 Company Invitation

Invitation flow:

Company Member
 ↓
Invite User
 ↓
Email Invitation
 ↓
User Accepts
 ↓
Membership Created
 ↓
User Joins Company

A person becomes a Company Member only after accepting the invitation.

29.18 Existing User Invitation

If the invited person already has an account:

Existing User
 ↓
Invitation
 ↓
Accept
 ↓
Company Membership

No new account is required.

29.19 New User Invitation

If the invited person does not have an account:

Invitation
 ↓
Register
 ↓
Accept Invitation
 ↓
Company Membership
29.20 Company Membership Security

When a User accesses a Company:

User
 ↓
Company ID
 ↓
Check Membership

If:

active

access is allowed.

If:

invited

the User must accept the invitation.

If:

removed

access is denied.

29.21 Context After Login
Case 1 — No Company
Login
 ↓
Individual Dashboard
Case 2 — One Company

The User can still start in the Individual Context and use the Context Switcher to enter the Company.

Case 3 — Multiple Companies
Login
 ↓
Individual Dashboard
 ↓
Context Switcher
 ↓
Select Company

This keeps Login behavior consistent.

29.22 Default Context

The default context after Login is:

Individual Context

The User can then switch to a Company Context.

29.23 Context Switching
Personal
 ↓
Company A

or:

Company A
 ↓
Company B

Every switch must be validated by the backend.

29.24 Authentication vs Authorization

Authentication answers:

Who are you?

Authorization answers:

What can you access?

Example:

JWT
 ↓
User = Mohamed

is Authentication.

Checking:

Can Mohamed access Company A?

is Authorization.

29.25 Auth Architecture
React
  │
  ↓
Auth API
  │
  ↓
NestJS Auth Module
  │
  ├── User Service
  ├── Token Service
  ├── Invitation Service
  └── Email Service
  │
  ↓
MongoDB
29.26 NestJS Auth Modules

Suggested structure:

AuthModule
├── AuthController
├── AuthService
├── TokenService
├── PasswordService
├── InvitationService
└── EmailService

Users:

UsersModule
├── UsersController
├── UsersService
└── UserRepository
29.27 Auth Endpoints

Initial endpoints:

POST /auth/register
POST /auth/login
POST /auth/refresh
POST /auth/logout

POST /auth/verify-email
POST /auth/resend-verification

POST /auth/forgot-password
POST /auth/reset-password

User profile:

GET   /users/me
PATCH /users/me
PATCH /users/me/password
29.28 Protected Routes

Protected routes require authentication.

Example:

GET /projects

requires:

Authenticated User

using the JWT Guard.

29.29 Company Protected Routes

Example:

GET /companies/:companyId/projects

Authorization flow:

JWT
 ↓
User
 ↓
Company Membership
 ↓
Authorization
 ↓
Allow / Deny
29.30 Invitation Token

An invitation can contain:

Invitation
├── token
├── email
├── companyId
├── expiresAt
└── status

The invitation token should be:

Single-use
29.31 Invitation Expiration

Invitations must expire.

Invitation
 ↓
Expires
 ↓
Accept
 ↓
Invalid / Expired
29.32 Duplicate Invitation

If a pending invitation already exists for the same User/Email:

Existing Pending Invitation
 ↓
Resend

Avoid unnecessary duplicate invitations.

29.33 User Already a Member

If the User is already a Company Member:

Invite
 ↓
Already Member

The system should reject the duplicate Membership.

29.34 Account Deactivation

For the MVP, prefer account deactivation instead of immediate hard deletion.

Deactivate Account

This helps preserve relationships with Requirements, Projects, Activity, and Exports.

29.35 Audit Information

Important resources can record:

createdBy
updatedBy

This allows the system to determine:

Who created it?
Who updated it?

without introducing a complex audit system initially.

29.36 Security Principles

Authentication should include:

Password Hashing
JWT Validation
Refresh Token Security
Email Verification
Rate Limiting
Invitation Expiration
Authorization Checks
Input Validation
29.37 Rate Limiting

Rate limiting should especially protect:

Login
Register
Forgot Password
Resend Verification
29.38 React Auth State

React needs an Authentication State.

Example:

AuthProvider
│
├── user
├── isAuthenticated
├── accessToken
├── loading
└── logout()

Avoid storing sensitive authentication data in insecure client-side storage when a safer mechanism is available.

29.39 Recommended Token Storage

Recommended approach:

Access Token
→ Memory / Secure mechanism

Refresh Token
→ HttpOnly Secure Cookie

Cookie security should include appropriate:

Secure
HttpOnly
SameSite

settings according to the deployment architecture.

29.40 Authentication Flow
Register
   ↓
Verify Email
   ↓
Login
   ↓
Access Token
   +
Refresh Token
   ↓
Individual Dashboard
   ↓
Context Switcher
   ↓
Company Context
29.41 Final Authentication Architecture
                         React
                           │
                           ↓
                     Auth Provider
                           │
                           ↓
                       NestJS API
                           │
                 ┌─────────┴─────────┐
                 ↓                   ↓
            Auth Module          Users Module
                 │                   │
        ┌────────┼────────┐          │
        ↓        ↓        ↓          ↓
     Login    Tokens  Invitations   User
        │        │        │          │
        └────────┴────────┴──────────┘
                           │
                           ↓
                        MongoDB
29.42 Final Decisions
Authentication:
YES

NestJS:
YES

MongoDB:
YES

React:
YES

JWT:
YES

Refresh Token:
YES

Password Hashing:
YES

Argon2:
Recommended

Email Verification:
YES

Forgot Password:
YES

Reset Password:
YES

User Profile:
YES

Company Membership:
YES

Company Invitation:
YES

Company Admin:
NO

Company Roles:
NO — MVP

Complex RBAC:
NO — MVP

Context Switcher:
YES

Default Context:
Individual

Company Membership Validation:
Backend

Invitation Expiration:
YES

Rate Limiting:
YES

Hard Delete User:
NO — MVP

AI:
Phase 2
29.43 Complete User Journey
                  Register
                     ↓
              Email Verification
                     ↓
                   Login
                     ↓
            Individual Dashboard
                     ↓
              Context Switcher
                 ↙       ↘
          Personal      Company
             ↓             ↓
          Projects      Dashboard
                           ↓
                       Projects
                           ↓
                      Requirements
29.44 Module 29 Summary

Module 29 defines Authentication and User Account Management.

Key principles:

Authentication uses NestJS, MongoDB, React, and JWT.
Passwords are securely hashed.
Email Verification is supported.
Forgot Password and Reset Password are supported.
Refresh Tokens are supported.
Users can belong to multiple Companies.
Company Membership is created after invitation acceptance.
There is no Company Admin role.
There is no complex Company RBAC in the MVP.
Users start in Individual Context by default.
Users can switch between Personal and Company Contexts.
Backend authorization validates Company Membership.
Invitations are single-use and expire.
Duplicate invitations and duplicate memberships are prevented.
Account deactivation is preferred over hard deletion.
Rate limiting protects authentication endpoints.
AI remains a Phase 2 feature.
Next Module

Module 30 — Company Management & Invitations

The next module will define:

Company Creation
Company Profile
Company Membership
Member Invitations
Accepting Invitations
Removing Members
Leaving a Company
Company Library relationship
Company Projects relationship
Company Members workflow
No Company Admin role
"""
path = Path("/mnt/data/module_29_authentication_user_account_management.md")
path.write_text(content, encoding="utf-8")
print(path)
