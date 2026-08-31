# Module 7 — User, Company & Membership Management

## 1. Purpose

This module defines how users, companies, company membership, project membership, ownership, and invitations work.

The MVP intentionally uses a simple ownership/membership model and does NOT introduce a traditional RBAC/permissions system.

Core model:

```text
User
 ├── Individual Workspace
 │
 └── Company Membership(s)
        ↓
     Projects
        ↓
  Project Membership
```

---

# 2. Account Types

The product supports two subscription/account models.

## 2.1 Individual Subscriber

An individual user can work independently.

```text
Individual
   ├── System Library
   ├── Own Projects
   └── Own Content
```

The user does not need a Company to use the platform.

---

## 2.2 Company Subscriber

A Company is a shared workspace containing multiple members.

```text
Company
├── Owner
├── Member
├── Member
└── Member
```

The Company has its own:

- Company Library
- Projects
- Members
- Subscription

---

# 3. One User Can Belong to Multiple Companies

The same User Account can belong to multiple Companies.

Example:

```text
Mohamed
│
├── Individual Workspace
│
├── Company A
│   └── Member
│
├── Company B
│   └── Member
│
└── Company C
    └── Member
```

Each Company is independent.

Being a member of Company A does NOT give the user access to Company B.

---

# 4. Workspace Concept

Because a User can belong to multiple Companies, the platform should support a Workspace concept.

Example:

```text
Mohamed
   ↓
Workspace Selector
   ├── Personal
   ├── Company A
   ├── Company B
   └── Company C
```

When the user selects a Company Workspace, they only operate within that Company's context.

---

# 5. Company Owner

The person who creates the Company becomes its Company Owner.

The Owner is responsible for Company-level ownership responsibilities such as:

- Company subscription/billing
- Inviting Company Members
- Removing Company Members

Important:

> Company Owner is NOT a `Company Admin`.

There is no Company Admin role in the MVP.

The Owner does not receive a general permissions matrix.

---

# 6. Roles & Permissions

The MVP intentionally does NOT use:

```text
Company Admin
Manager
Editor
Viewer
Permission Matrix
RBAC
```

There is no general member permission system.

The main access concepts are:

```text
Company Membership
        ↓
Project Membership
        ↓
Project Access
```

---

# 7. Company Membership

A User must be a member of a Company before they can access that Company's workspace.

Example:

```text
Company ABC
├── Ahmed ✓
├── Mohamed ✓
└── Ali ✓
```

A user who is not a Company Member cannot access the Company's workspace.

---

# 8. Company Member Capabilities

A Company Member can:

- Access the Company workspace.
- Use the System Library.
- Work with Company Library content according to ownership rules.
- Create/manage their own Company content.
- Create/manage Projects according to Project ownership/membership.
- Publish eligible Company Library content to the System Library.

There is no separate permission required for Publishing.

---

# 9. Invitation to Company

The Company Owner is the only person who can invite new members to the Company.

```text
Company Owner
      ↓
Invite Member
      ↓
Email
      ↓
Invitation
```

Regular Company Members cannot invite new Company Members.

---

# 10. Invitation for Existing User

If the invited email already belongs to an existing User:

```text
Invitation
    ↓
Existing User
    ↓
Accept
    ↓
Company Membership Created
```

No new account is created.

---

# 11. Invitation for New User

If the invited email does not have an account:

```text
Invitation
    ↓
Create Account
    ↓
Accept Invitation
    ↓
Company Membership Created
```

The invitation acts as the link between the new account and the Company.

---

# 12. Company Invitation Status

The MVP supports these invitation states:

```text
Pending
Accepted
Declined
Cancelled
Expired
```

## Pending

Invitation was sent and has not been resolved.

## Accepted

User accepted and became a Company Member.

## Declined

User rejected the invitation.

## Cancelled

The Company Owner cancelled the invitation before acceptance.

## Expired

The invitation passed its validity period.

---

# 13. Accepting an Invitation

When the invited User accepts:

```text
Pending
   ↓
Accepted
   ↓
Company Membership Created
```

The User becomes a member of that Company.

---

# 14. Declining an Invitation

When the invited User declines:

```text
Pending
   ↓
Declined
```

No Company Membership is created.

---

# 15. Cancelling an Invitation

The Company Owner can cancel a pending invitation.

```text
Pending
   ↓
Cancelled
```

A cancelled invitation cannot be accepted.

---

# 16. Invitation Expiration

Invitations should have a validity period.

Example:

```text
Created
   ↓
Pending
   ↓
Expiration Date
   ↓
Expired
```

An expired invitation cannot be accepted.

The Company Owner can send a new invitation if the person still needs access.

---

# 17. Resending an Invitation

If an invitation is still Pending, the Company Owner can resend it.

Resending does not create another Company Membership.

The system should prevent duplicate active invitations for the same Company and User/email.

---

# 18. Duplicate Membership

A User can only have one active membership in a specific Company.

Invalid:

```text
Company ABC
├── Mohamed
└── Mohamed   ❌
```

Valid:

```text
Company ABC
└── Mohamed ✓
```

---

# 19. Removing a Company Member

The Company Owner can remove a member from the Company.

```text
Company ABC
├── Ahmed
└── Mohamed

        ↓ Remove Mohamed

Company ABC
└── Ahmed
```

After removal, Mohamed loses access to the Company Workspace.

---

# 20. Removing a Member From a Company vs Project

These are different actions.

### Remove From Project

```text
Project A
├── Ahmed
└── Mohamed

        ↓ Remove Mohamed

Project A
└── Ahmed
```

Mohamed loses access to Project A but remains a Company Member.

### Remove From Company

```text
Company ABC
├── Ahmed
└── Mohamed

        ↓ Remove Mohamed

Company ABC
└── Ahmed
```

Mohamed loses access to the Company and therefore loses access to its Company Projects.

---

# 21. Project Ownership

Every Project has an Owner.

Example:

```text
Project A
Owner: Ahmed
Members:
- Mohamed
- Ali
```

The person who creates the Project becomes its initial Owner.

---

# 22. Project Membership

A Project can have multiple Members.

```text
Project A
│
├── Owner: Ahmed
│
└── Members
    ├── Mohamed
    └── Ali
```

A Project Member can work on that Project.

---

# 23. Company Membership Is Required Before Project Membership

A User cannot become a Project Member unless they are already a Member of the same Company.

Invalid:

```text
Company ABC
│
└── Project A
      ↓
Invite Mohamed
      ↓
Mohamed is NOT a Company Member ❌
```

Valid:

```text
Company ABC
   ↓
Invite Mohamed
   ↓
Mohamed becomes Company Member
   ↓
Invite Mohamed to Project A
   ↓
Mohamed becomes Project Member
```

This is a fundamental access rule.

---

# 24. Project Collaboration

A Company Member can be invited to collaborate on a specific Project.

Example:

```text
Company ABC
│
├── Ahmed
└── Mohamed

Project A
Owner: Ahmed
Members:
└── Mohamed
```

Ahmed and Mohamed can work on Project A.

A Company Member who is not a Project Member does not automatically gain access to every Project.

---

# 25. Example of Project Access

```text
Company ABC
│
├── Ahmed
├── Mohamed
└── Ali
```

Projects:

```text
Project A
Owner: Ahmed
Members:
- Mohamed

Project B
Owner: Ali
Members:
- Ahmed
```

Access:

```text
Ahmed   → Project A ✓
Mohamed → Project A ✓
Ali     → Project A ✗

Ali     → Project B ✓
Ahmed   → Project B ✓
Mohamed → Project B ✗
```

---

# 26. Project Owner Leaving the Company

If a Project Owner leaves the Company:

```text
Company ABC
│
├── Ahmed
└── Mohamed

Project A
Owner: Mohamed
```

When Mohamed leaves:

```text
Company ABC
└── Ahmed

Project A
Owner: Company ABC
```

The Project automatically becomes Company-owned.

The Project is NOT deleted.

Existing valid Project Members remain able to work on the Project as long as they remain Company Members and Project Members.

---

# 27. Company-Owned Projects

A Project can therefore have two ownership states:

```text
Member-owned Project
        OR
Company-owned Project
```

Example:

```text
Project A
Owner: Mohamed
Company: ABC
```

After Mohamed leaves:

```text
Project A
Owner: ABC Company
```

This prevents Company data from being lost when a Member leaves.

---

# 28. Company Library Ownership

Company Library content should retain information about its creator/owner.

Example:

```text
Company Library
│
├── Login
│   Owner: Ahmed
│
└── Stripe Payment
    Owner: Mohamed
```

The Member can modify the content they own.

Company content remains within the Company's workspace.

---

# 29. Company Member Leaving

If a Member leaves or is removed:

```text
Member
   ↓
Removed From Company
   ↓
Lose Company Workspace Access
```

Their Company-related Projects and content are not automatically deleted.

If they own a Project:

```text
Project Owner Leaves
        ↓
Project → Company-owned
```

---

# 30. Rejoining a Company

If a removed User is invited again:

```text
New Invitation
      ↓
Accept
      ↓
New Active Company Membership
```

Rejoining the Company does not automatically restore previous Project Memberships.

Project access must be determined by the current Project Membership.

---

# 31. Company Library Publishing

Any Company Member can publish eligible Company Library content to the System Library.

```text
Company Member
      ↓
Create Feature / Flow
      ↓
Company Library
      ↓
Publish
      ↓
System Library
```

There is:

```text
NO Admin-only Publishing
NO Permission Required
NO Approval Workflow
```

---

# 32. Company Subscription and Membership Limits

The Company's subscription Plan can define limits such as:

```text
Maximum Members
Maximum Projects
Storage
Exports
Other Plan Limits
```

The exact limits are part of the Subscription module.

Important:

> Requirements are not consumed using Points.

Selecting or using Requirements does not deduct Points.

---

# 33. Module 7 Core Business Rules

### BR-7.1
A User may have an Individual Workspace.

### BR-7.2
A User may belong to multiple Companies.

### BR-7.3
Company memberships are independent from one another.

### BR-7.4
A User must be a Company Member to access that Company.

### BR-7.5
There is no Company Admin role in the MVP.

### BR-7.6
There is no general Company Member permission matrix in the MVP.

### BR-7.7
The Company Owner is the only person who can invite or remove Company Members.

### BR-7.8
A Project has an Owner.

### BR-7.9
A Project can have multiple Members.

### BR-7.10
A Project Member must already be a Company Member.

### BR-7.11
A Company Member does not automatically have access to every Project.

### BR-7.12
A Project Member can work on the Project they were added to.

### BR-7.13
Removing a User from a Project does not remove them from the Company.

### BR-7.14
Removing a User from a Company removes their Company access.

### BR-7.15
If a Project Owner leaves the Company, the Project automatically becomes Company-owned.

### BR-7.16
A Project is not deleted when its Owner leaves the Company.

### BR-7.17
Company Library content is not deleted when its creator leaves the Company.

### BR-7.18
Any Company Member can publish eligible Company Library content to the System Library.

### BR-7.19
Publishing does not require Admin or Owner approval.

### BR-7.20
Requirement usage does not consume Points.

### BR-7.21
Subscription Plans may impose limits on Company resources.

---

# 34. Final Module 7 Model

```text
                           USER
                            │
             ┌──────────────┼──────────────┐
             │              │              │
        Personal         Company A      Company B
        Workspace        Membership     Membership
             │              │              │
          Projects       Projects       Projects
                            │
                       Project Owner
                            │
                       Project Members
                            │
                    Project Access Rules
```

Core access principle:

```text
Company Membership
        ↓
Project Membership
        ↓
Project Access
```

Core ownership principle:

```text
User-owned Project
        ↓
Owner leaves Company
        ↓
Company-owned Project
```

Core collaboration principle:

```text
Company Member
        ↓
Can be added to Project
        ↓
Can work on Project
```

Core publishing principle:

```text
Any Company Member
        ↓
Publish Company Library Content
        ↓
System Library
```
