from pathlib import Path

content = """# Module 30 — Company Management & Invitations

## 30.1 Objective

Define Company creation, membership, invitations, member management, Company Projects, Company Library, and Company isolation.

Core rule:

> There is no Company Admin role and no complex Company RBAC in the MVP.

Technology:

```text
Frontend: React
Backend: NestJS
Database: MongoDB
30.2 Company Concept

A Company is a workspace where multiple Users can work together.

Company
│
├── Members
├── Projects
└── Company Library
30.3 Company Creation

Any User can create a Company from the Individual Context.

Individual Dashboard
        ↓
Create Company
        ↓
Company Information
        ↓
Create
        ↓
Company Created

The User who creates the Company automatically becomes a Member.

User
 ↓
Create Company
 ↓
Company
 ↓
User becomes Member

The User does not receive a Company Admin role.

30.4 Company Creator

The Company stores:

createdBy

This identifies who created the Company.

Important:

createdBy ≠ Company Admin

createdBy is ownership/metadata information and does not create special Company permissions.

30.5 Company Structure

Initial structure:

Company
├── id
├── name
├── description
├── logo
├── createdBy
├── status
├── createdAt
└── updatedAt
30.6 Company Membership

The relationship is:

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
├── Company A
├── Company B
└── Company C
30.7 Multiple Company Memberships

A single User can be an active Member in multiple Companies.

Example:

User
├── Company A → active
├── Company B → active
└── Company C → active

The active Company Context is selected through the Context Switcher.

30.8 Company Members

A Company contains Members:

Company
├── Member
├── Member
├── Member
└── Member

The MVP does not introduce:

Admin
Manager
Owner Role

inside the Company.

30.9 No Company Admin

There is no:

Company Admin

role.

There is also no:

Company Manager
Company Owner Role

as a permission role.

The Company Creator is only recorded through:

createdBy
30.10 Member Capabilities

Company Members can perform the operations available through the agreed Company workflow, including:

Create
Edit
Save Draft
Complete
Publish
Export

subject to the specific resource rules.

30.11 Publishing

Any Company Member can publish Company Library content.

Member
 ↓
Create Library Item
 ↓
Edit
 ↓
Save
 ↓
Publish
 ↓
Company Library

There is no:

Publish Permission

and no:

Admin Approval

workflow.

30.12 Invite Member

A Company Member can invite another person.

Company
 ↓
Members
 ↓
Invite Member
 ↓
Enter Email
 ↓
Send Invitation
30.13 Company Invitation Model

Initial structure:

CompanyInvitation
├── id
├── companyId
├── email
├── tokenHash
├── invitedBy
├── status
├── expiresAt
├── acceptedAt
├── createdAt
└── updatedAt
30.14 Invitation Status

Initial statuses:

pending
accepted
expired
cancelled
30.15 Invitation Flow
Company Member
 ↓
Invite User
 ↓
Invitation Created
 ↓
Email Sent
 ↓
User Opens Invitation
 ↓
Accept
 ↓
Membership Created

A person becomes a Company Member only after accepting the invitation.

30.16 Existing User Invitation

If the invited person already has an account:

Invitation
 ↓
Login
 ↓
Accept Invitation
 ↓
Company Membership

No new account is required.

30.17 New User Invitation

If the invited person does not have an account:

Invitation
 ↓
Register
 ↓
Verify Email
 ↓
Accept Invitation
 ↓
Company Membership
30.18 Invitation Validation

When accepting an invitation:

Token
 ↓
Find Invitation
 ↓
Check Status
 ↓
Check Expiration
 ↓
Check Email
 ↓
Create Membership

The backend performs the validation.

30.19 Invitation Expiration

Invitations must expire.

pending
 ↓
expiresAt reached
 ↓
expired

An expired invitation cannot be accepted.

30.20 Single-use Invitation

After acceptance:

Invitation
 ↓
accepted

The same invitation token cannot be used again.

30.21 Duplicate Membership

If the User is already a Member:

Invite User
 ↓
Check Membership
 ↓
Already Member

The system rejects the duplicate Membership.

30.22 Duplicate Invitation

If a pending invitation already exists for the same person:

Existing Pending Invitation
 ↓
Resend Invitation

The system should avoid unnecessary duplicate pending invitations.

30.23 Cancel Invitation

A pending invitation can be cancelled.

Pending
 ↓
Cancel
 ↓
Cancelled

A cancelled invitation cannot be accepted.

30.24 Resend Invitation

A pending invitation can be resent.

Pending Invitation
 ↓
Resend
 ↓
Email Sent Again

The implementation may refresh the expiration time or create a new token.

30.25 Company Members List

The Company Members page can display:

Members
────────────────────────────
Name       Email       Joined
Mohamed    ...         ...
Ahmed      ...         ...
Ali        ...         ...

The page can later support:

Search
Filter
30.26 Remove Member

A Company Member can be removed according to the agreed Company workflow.

Member
 ↓
Remove
 ↓
Membership = removed

The Membership record is retained rather than immediately hard-deleted.

30.27 Removed Member

After removal:

Company Context
 ↓
Access
 ↓
Denied

The User remains a normal system User.

Example:

Mohamed
├── Personal
└── Company B

if Mohamed was removed from Company A.

30.28 Leave Company

A Member can leave a Company.

Leave Company
 ↓
Membership = removed

For the MVP, the Membership status remains:

removed

rather than introducing another status such as left.

30.29 Company Without Active Members

If the last active Member leaves:

Company
 ↓
No Active Members

The Company is not automatically deleted.

Its historical data remains available according to the system's retention policy.

30.30 Company Deletion

For the MVP, avoid immediate hard deletion.

Instead, support:

Archive Company

rather than:

DELETE Company permanently
30.31 Company Status

Initial statuses:

active
archived

An archived Company should not allow normal new operations.

30.32 Company Profile

The Company Profile can contain:

Company Name
Description
Logo
Created At
Members Count
Projects Count
30.33 Company Library Relationship

The Company owns a Company Library.

Company
 ↓
Company Library

The Company Library is separate from the System Library.

Library
├── System Library
└── Company Library
30.34 Company Projects Relationship

Projects created inside Company Context belong to that Company.

Company
│
├── Project A
├── Project B
└── Project C
30.35 Company Resource Isolation

Each Company has isolated resources.

Company A
├── Projects
├── Requirements
└── Library

Company B
├── Projects
├── Requirements
└── Library

Company B cannot access Company A's resources unless a future explicit sharing mechanism is introduced.

30.36 Company Context Validation

For every Company-scoped request:

User
 ↓
JWT
 ↓
Company ID
 ↓
Membership Check
 ↓
Resource Check
 ↓
Allow / Deny

The backend is responsible for authorization.

30.37 Company Member Publishing Flow
Member
 ↓
Create Library Item
 ↓
Edit
 ↓
Save
 ↓
Publish
 ↓
Company Library

Any active Company Member can publish.

30.38 Company Member Project Flow
Company Context
 ↓
Create Project
 ↓
Project automatically belongs to Company
 ↓
Create Requirements
30.39 Company Creation Flow
Individual Dashboard
 ↓
Create Company
 ↓
Enter Company Information
 ↓
Create
 ↓
Company Created
 ↓
User becomes Member
 ↓
Company Dashboard
30.40 Invite Flow
Company Dashboard
 ↓
Members
 ↓
Invite Member
 ↓
Enter Email
 ↓
Invitation Created
 ↓
Email Sent
 ↓
User Accepts
 ↓
Membership Active
30.41 Company Management Architecture
                         Company
                            │
             ┌──────────────┼──────────────┐
             ↓              ↓              ↓
          Members        Projects        Library
             │              │              │
             ↓              ↓              ↓
       Memberships     Requirements    Features
       Invitations                      Flows
                                        Templates
                                        Rules
30.42 NestJS Structure

Suggested structure:

CompaniesModule
├── CompaniesController
├── CompaniesService
├── CompanyRepository
└── DTOs

MembershipsModule
├── MembershipsController
├── MembershipsService
├── MembershipRepository
└── DTOs

InvitationsModule
├── InvitationsController
├── InvitationsService
├── InvitationRepository
└── DTOs
30.43 Company Endpoints

Suggested:

POST   /companies
GET    /companies
GET    /companies/:companyId
PATCH  /companies/:companyId
POST   /companies/:companyId/archive
30.44 Membership Endpoints
GET    /companies/:companyId/members
POST   /companies/:companyId/members/invite
DELETE /companies/:companyId/members/:userId
POST   /companies/:companyId/leave
30.45 Invitation Endpoints
POST /invitations/:token/accept
POST /invitations/:invitationId/resend
POST /invitations/:invitationId/cancel
30.46 Company Authorization

There is no Role-Based Authorization inside Company in the MVP.

Authorization depends on:

Authenticated User
+
Active Company Membership
+
Resource Ownership / Access
30.47 Important Rule

Having:

createdBy

does not mean:

Admin

Example:

Company.createdBy = Mohamed

means Mohamed created the Company.

It does not mean Mohamed has special Company permissions.

30.48 Module 30 Final Decisions
Company:
YES

Company Creation:
YES

Company Creator:
YES

Company Admin:
NO

Company Roles:
NO — MVP

Company Membership:
YES

Multiple Company Memberships:
YES

Company Invitations:
YES

Invitation Expiration:
YES

Single-use Invitation:
YES

Duplicate Membership Prevention:
YES

Duplicate Invitation Handling:
YES

Cancel Invitation:
YES

Resend Invitation:
YES

Remove Member:
YES

Leave Company:
YES

Company Archive:
YES

Hard Delete Company:
NO — MVP

Company Library:
YES

Company Projects:
YES

Company Isolation:
YES

Any Member Can Publish:
YES

Separate Publish Permission:
NO

Approval Workflow:
NO
30.49 Complete Company Workflow
                    User
                     │
                     ↓
              Create Company
                     │
                     ↓
                  Company
                     │
              ┌──────┼──────┐
              ↓      ↓      ↓
           Members Projects Library
              │      │      │
              ↓      ↓      ↓
         Invitations Requirements Features
                              Flows
                              Templates
                              Rules
30.50 Module 30 Summary

Module 30 defines Company Management.

Key principles:

Any User can create a Company.
The Company Creator automatically becomes a Company Member.
There is no Company Admin role.
There are no Company Roles in the MVP.
A User can belong to multiple Companies.
Company Membership is represented separately from the User.
Members can invite other Users.
Invitations can be accepted only once.
Invitations expire.
Duplicate Memberships are prevented.
Pending Invitations can be resent or cancelled.
Members can be removed.
Members can leave a Company.
A Company is not automatically deleted when its last Member leaves.
Companies can be archived.
Company Projects belong to the Company.
Company Library belongs to the Company.
Company resources are isolated.
Any Company Member can publish Company Library content.
There is no Publish Permission.
There is no Approval Workflow.
Backend authorization validates Company Membership.
createdBy is metadata and does not represent an Admin role.
Next Module

Module 31 — Library Management Architecture

The next module will define:

System Library
Company Library
Features
Flows
Templates
Rules
Create / Edit / Save / Publish
Library visibility
System-to-Company relationship
Company Library ownership
"""
path = Path("/mnt/data/module_30_company_management_invitations.md")
path.write_text(content, encoding="utf-8")
print(f"Created: {path}")
