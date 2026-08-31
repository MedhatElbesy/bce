# Module 16 — Authentication & Authorization

## 16.1 Objective

Define authentication and authorization rules for the MVP.

The goal is to clearly determine:

- Who can access the system.
- Who can access System Library.
- Who can access Company Library.
- Who can access Projects.
- Who can modify content.
- Who can publish.
- Who can access the System Dashboard.

---

## 16.2 Authentication

The MVP uses JWT-based authentication.

```text
React
  ↓
NestJS Auth API
  ↓
JWT Access Token
+
Refresh Token
  ↓
Authenticated Requests

Core flows:

Register
Login
Logout
Refresh Token
Password Management
16.3 User Account Types

The system has three main account contexts:

Individual User
Company Member
System Administrator

There is no mandatory Company Admin role.

16.4 Individual User

A user who is not a member of a Company can:

Subscribe to a Plan.
Access the System Library.
Create Projects.
Create Requirements.
Edit their own Projects and content.
Publish according to Contribution rules.
Export their Requirements.

An Individual User cannot access another Company's Library or Projects.

16.5 Company Member

A Company Member can access:

System Library
+
Their Company Library

A Company Member can also work on Company Projects for which they have Project access.

16.6 Company Membership

Membership is represented explicitly.

Company
  ↓
Company Member

Example:

Company A
├── Ahmed
├── Mohamed
└── Ali

If Mohamed is not a member of Company A:

Mohamed
   ↓
Not a Company Member
   ↓
No Company A access
16.7 Invitations

A Company Member can invite another user.

Member
   ↓
Invite User
   ↓
Invitation
   ↓
Accept Invitation
   ↓
Company Member

Example:

Ahmed
  ↓
Invite Mohamed
  ↓
Mohamed Accepts
  ↓
Mohamed becomes Company Member

A user must become a Company Member before accessing that Company's resources.

16.8 Project Membership

Company membership and Project membership are separate concepts.

Company
   ↓
Company Member
   ↓
Project Member
   ↓
Project Access

Example:

Company A
├── Ahmed
├── Mohamed
└── Ali

Project X
├── Ahmed
└── Mohamed

Ali is a Company Member but does not automatically have access to Project X.

16.9 Project Access

A Project Member can access the Project.

The MVP does not require a complex Project Role system.

The basic model is:

Project Member
      ↓
Project Access

Content ownership is still tracked separately.

16.10 Content Ownership

Members can modify their own content.

Example:

Mohamed
   ↓
Requirement created by Mohamed
   ↓
Mohamed can edit it

If another Member is explicitly added/invited to the Project, that Member gets Project access according to the Project membership rules.

16.11 Publishing

Any Company Member can publish.

There is no required:

Company Admin Approval
Manager Approval
Publisher Role

Publishing flow:

Company Member
      ↓
Create Library Content
      ↓
Publish
      ↓
Published Content

The same principle applies to Individual users according to the Contribution rules.

16.12 System Library Access
Individual
Individual
    ↓
System Library
    ↓
Read / Select
Company Member
Company Member
    ↓
System Library
    ↓
Read / Select

The System Library is platform-level reusable knowledge.

16.13 Company Library Access

Access is based on Company Membership.

Company Member
      ↓
Company Membership
      ↓
Company Library

A member of Company A cannot access Company B's Library.

Company A Member
      ↓
Company A Library ✅

Company B Library ❌
16.14 System Dashboard Authorization

The System Dashboard is a platform-level area.

System Administrator
        ↓
System Dashboard

It provides access to:

Users
Companies
Subscriptions
Plans
System Library
Contributions
Points
Platform Statistics

The System Dashboard is NOT a Company Admin dashboard.

16.15 System Administrator vs Company Owner

These are different concepts.

System Administrator
        ↓
Platform-level access
Company Owner
        ↓
Company-level ownership
Company Member
        ↓
Company membership

A Company Owner does not automatically receive System Dashboard access.

16.16 Authorization Flow

Every protected backend request follows:

React
  ↓
JWT
  ↓
NestJS Auth Guard
  ↓
Authenticated User
  ↓
Authorization Check
  ↓
Business Rules
  ↓
MongoDB

Example:

GET /companies/{companyId}/library

Backend checks:

Is authenticated?
      ↓
     Yes
      ↓
Is user a member of the Company?
      ↓
     Yes
      ↓
Return Company Library

If not:

403 Forbidden
16.17 Project Authorization

Example:

GET /projects/{projectId}

Flow:

JWT
 ↓
User
 ↓
Project
 ↓
Check Ownership / Membership
 ↓
Allow or Deny
16.18 Requirement Authorization

Example:

PUT /requirements/{requirementId}

Backend checks:

Authenticated?
     ↓
Project Access?
     ↓
Requirement belongs to Project?
     ↓
User allowed to modify content?
     ↓
Update
16.19 Library Authorization

For:

POST /library-items

the backend determines the Library type.

System Library
OR
Company Library

For Company Library:

User
 ↓
Company Membership
 ↓
Allowed

For System Library:

System-level business rules
16.20 Points Rule

Using Library items or creating Requirements does NOT consume Points.

Select Library Item
       ↓
Create Requirement
       ↓
No Point Deduction

Contribution/publishing can trigger Point logic according to the Contribution rules.

Publish Contribution
       ↓
Contribution Logic
       ↓
Possible Points
16.21 NestJS Authorization Components

Recommended components:

JwtAuthGuard

Additional authorization can be handled through:

Company Membership Checks
Project Membership Checks
Resource Ownership Checks
System Administrator Checks

Not every business rule needs a dedicated Guard.

Complex business rules should remain in Services/domain logic.

16.22 Access Model

The MVP uses:

Authentication
     +
Company Membership
     +
Project Membership
     +
Ownership

Instead of a large role/permission matrix.

16.23 Access Matrix
Action	Individual	Company Member	System Admin
System Library	✅	✅	✅
Company Library	❌	✅ Own Company	✅
Own Projects	✅	✅	✅
Company Projects	❌	According to Project Membership	✅
Create Requirement	✅	✅	✅
Edit Own Content	✅	✅	✅
Publish	✅*	✅	✅
System Dashboard	❌	❌	✅
Company Dashboard	❌	✅	✅
Individual Dashboard	✅	✅	✅
Use Requirement	No points	No points	No points

* Subject to the approved Contribution rules.

16.24 No Company Admin Role

The MVP explicitly does NOT introduce:

Company Admin
Company Editor
Company Viewer
Company Publisher

Instead, the system relies on:

User
 ↓
Company Membership
 ↓
Project Membership
 ↓
Ownership

This keeps the authorization model simple and aligned with the product decisions.

16.25 Final Authentication & Authorization Model
                         User
                           │
             ┌─────────────┼─────────────┐
             ↓             ↓             ↓
        Individual   Company Member   System Admin
             │             │             │
             ↓             ↓             ↓
       Own Projects    Company       System Dashboard
       System Library  Library
                       Projects
                       System Library

The MVP authorization model is based on membership, project access, ownership, and platform-level administration.
