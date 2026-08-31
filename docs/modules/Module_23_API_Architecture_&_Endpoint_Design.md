from pathlib import Path

content = r"""# Module 23 — API Architecture & Endpoint Design

## 23.1 API Architecture Goals

The API must be:

- RESTful
- Versioned
- Consistent
- Secure
- Easy to consume from React
- Suitable for NestJS
- Suitable for MongoDB
- Scalable for future phases

Base URL:

```text
/api/v1
23.2 API Versioning

Use URL-based API versioning:

/api/v1

Example:

GET /api/v1/projects

Future breaking changes can use:

/api/v2
23.3 Authentication Header

Protected APIs use:

Authorization: Bearer <access_token>

Example:

GET /api/v1/me
Authorization: Bearer eyJ...
23.4 Public vs Protected Endpoints
Public
POST /auth/register
POST /auth/login
POST /auth/forgot-password
POST /auth/reset-password
Protected
GET /me
GET /companies
POST /companies
GET /projects

Protected endpoints use:

JwtAuthGuard
23.5 HTTP Methods

Use HTTP methods according to their standard meaning:

GET

Read resources.

POST

Create resources or execute business actions.

PATCH

Partially update resources.

PUT

Full replacement, only when needed.

DELETE

Use sparingly for business resources that have a lifecycle.

Prefer explicit actions such as:

POST /resource/:id/archive

when appropriate.

23.6 Resource Naming

Use plural nouns:

/users
/companies
/projects
/requirements
/libraries

Avoid action-based route names such as:

/getUsers
/createCompany
/updateProject

The HTTP method already communicates the action.

23.7 Standard Success Response

Use a consistent response structure:

{
  "success": true,
  "data": {}
}

Example:

{
  "success": true,
  "data": {
    "id": "123",
    "name": "Authentication"
  }
}
23.8 Collection Response

For lists:

{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
23.9 Error Response

Use a standardized error structure:

{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Project not found"
  }
}

Validation errors may include details:

{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": {}
  }
}
23.10 HTTP Status Codes

Use:

200 OK
201 Created
204 No Content
400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
409 Conflict
422 Unprocessable Entity
429 Too Many Requests
500 Internal Server Error
23.11 Validation

Every incoming request must be validated.

NestJS:

DTO
+
ValidationPipe

Examples:

CreateProjectDto
UpdateProjectDto
CreateLibraryItemDto
CreateRequirementDto
23.12 DTO Rule

The Frontend must not control the Database structure.

Do not accept full MongoDB documents from React.

Avoid:

{
  "_id": "...",
  "createdAt": "...",
  "updatedAt": "...",
  "ownerId": "..."
}

Instead, React sends only the fields it is allowed to provide:

{
  "name": "Restaurant Management"
}

The Backend determines protected fields such as:

ownerId
createdBy
createdAt
updatedAt
23.13 Authentication Module API

Base:

/api/v1/auth
Register
POST /api/v1/auth/register
Login
POST /api/v1/auth/login
Logout
POST /api/v1/auth/logout
Forgot Password
POST /api/v1/auth/forgot-password
Reset Password
POST /api/v1/auth/reset-password
Verify Email
POST /api/v1/auth/verify-email
23.14 User API

Current user:

/api/v1/me
Get Current User
GET /api/v1/me
Update Profile
PATCH /api/v1/me
Change Password
POST /api/v1/me/change-password
23.15 Company API

Base:

/api/v1/companies
Create Company
POST /api/v1/companies
List User Companies
GET /api/v1/companies
Get Company
GET /api/v1/companies/:companyId
Update Company
PATCH /api/v1/companies/:companyId
23.16 Company Membership API
Get Members
GET /api/v1/companies/:companyId/members
Remove Member
POST /api/v1/companies/:companyId/members/:userId/remove
Leave Company
POST /api/v1/companies/:companyId/leave

Operations must respect the business rules defined in the Authentication and Company modules.

23.17 Invitation API
Create Invitation
POST /api/v1/companies/:companyId/invitations

Request:

{
  "email": "mohamed@example.com"
}
List Invitations
GET /api/v1/companies/:companyId/invitations
Accept Invitation
POST /api/v1/invitations/:token/accept
Reject Invitation
POST /api/v1/invitations/:token/reject
23.18 Library API

Company Library:

/api/v1/companies/:companyId/library

System Library:

/api/v1/system/library
23.19 Library Items API
Get Root Items
GET /api/v1/companies/:companyId/library/items

Example:

?parentId=null
Get Children
GET /api/v1/library/items/:itemId/children
Create Item
POST /api/v1/companies/:companyId/library/items
Update Item
PATCH /api/v1/library/items/:itemId
Archive
POST /api/v1/library/items/:itemId/archive
Publish
POST /api/v1/library/items/:itemId/publish
23.20 Library Search

Example:

GET /api/v1/companies/:companyId/library/search?q=login

Example response:

{
  "success": true,
  "data": [
    {
      "id": "1",
      "name": "Login",
      "path": [
        "Authentication",
        "Login"
      ]
    }
  ]
}

The path helps the Frontend show the user where the item exists in the Library hierarchy.

23.21 Library Ordering

Single item ordering:

PATCH /api/v1/library/items/:itemId/order

Request:

{
  "displayOrder": 2
}

A batch reorder endpoint can also be introduced:

POST /api/v1/library/items/reorder

Request:

{
  "items": [
    {
      "id": "1",
      "displayOrder": 1
    },
    {
      "id": "2",
      "displayOrder": 2
    }
  ]
}
23.22 Move Library Item
POST /api/v1/library/items/:itemId/move

Request:

{
  "parentId": "new-parent-id"
}

Backend validates:

Parent Exists
+
Same Library
+
No Circular Reference
+
No Duplicate Sibling
23.23 Publish Library Item
POST /api/v1/library/items/:itemId/publish

Example response:

{
  "success": true,
  "data": {
    "id": "123",
    "status": "published",
    "version": 2
  }
}

Any Company Member can publish Company Library content, according to the agreed business rules.

23.24 Project API

Base:

/api/v1/projects
Create Project
POST /api/v1/projects
List Projects
GET /api/v1/projects
Get Project
GET /api/v1/projects/:projectId
Update Project
PATCH /api/v1/projects/:projectId
Archive Project
POST /api/v1/projects/:projectId/archive
23.25 Project Ownership and Context

When a Project is created:

Current User
      ↓
Create Project
      ↓
Determine Context
      ↓
Individual / Company

For a Company Project:

project.companyId = currentCompanyId

For an Individual Project:

project.ownerId = currentUserId

The Project is automatically associated with the current Company or Owner according to the active context.

23.26 Requirement API
Create Requirement
POST /api/v1/projects/:projectId/requirements
List Requirements
GET /api/v1/projects/:projectId/requirements
Get Requirement
GET /api/v1/requirements/:requirementId
Update Requirement
PATCH /api/v1/requirements/:requirementId
Archive Requirement
POST /api/v1/requirements/:requirementId/archive
23.27 Requirement Builder

The Requirement Builder is primarily a Client-side Rendering experience.

Flow:

React
 ↓
Load Library
 ↓
Select Item
 ↓
Select Child
 ↓
Select Child
 ↓
Render Requirement

Not every selection requires an API request.

23.28 Client-side Rendering

Example:

User selects:
Authentication
      ↓
Login
      ↓
Email
      ↓
Password

React updates local state:

Local State
 ↓
Render Requirement

The user sees the result immediately.

23.29 Backend Save

After completing a logical section or explicitly saving:

React
 ↓
Requirement State
 ↓
POST /requirements
 ↓
NestJS
 ↓
Validate
 ↓
Store

This reduces unnecessary requests and improves UX.

23.30 Requirement Snapshot

When saving a Requirement, the Backend should preserve the required Library information as a snapshot.

Library Item Version
       ↓
User Selection
       ↓
Requirement Snapshot

This prevents old Requirements from changing unexpectedly when Library content is updated later.

23.31 Requirement Rendering Responsibilities

Frontend:

Library Selection
      ↓
React State
      ↓
Renderer
      ↓
Immediate Preview

Backend:

Persistence
Validation
Versioning
Authorization
23.32 Complete Requirement

After the Requirement is finished:

Draft
 ↓
Complete

Potential endpoint:

POST /api/v1/requirements/:requirementId/complete

Important:

Complete does not mean:

Admin Review

The MVP does not include an approval workflow.

23.33 Rendered Output

Final flow:

Requirement
 ↓
Renderer
 ↓
Rendered Output

The user can:

Preview

and then:

Export / Download

The supported export formats will be finalized in the Rendering/Export module.

23.34 System Dashboard API

System APIs are separated from normal Company APIs.

Base:

/api/v1/system

System Library examples:

GET    /api/v1/system/library
POST   /api/v1/system/library/items
PATCH  /api/v1/system/library/items/:itemId
POST   /api/v1/system/library/items/:itemId/publish

The System Dashboard will also cover platform-level management such as:

Users
Companies
System Library
Subscriptions
Platform Metrics

Detailed System Dashboard rules will be finalized in the relevant modules.

23.35 Pagination

Collection endpoints use pagination.

Example:

GET /api/v1/projects?page=1&limit=20

Response:

{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 120,
    "totalPages": 6
  }
}
23.36 Filtering

Example:

GET /api/v1/projects?status=active

or:

GET /api/v1/requirements?status=draft
23.37 Sorting

Example:

GET /api/v1/projects?sortBy=createdAt&sortOrder=desc
23.38 Search

Generic example:

GET /api/v1/projects?search=restaurant

Library Search can use a dedicated endpoint because it supports hierarchical paths and tree-based results.

23.39 API Security

The API should use:

JWT Authentication
+
Authorization
+
DTO Validation
+
Rate Limiting
+
Input Sanitization
+
Secure Headers

The Backend must not trust protected values coming from the Frontend, including:

userId
companyId
ownerId
createdBy

These should be derived or validated server-side.

23.40 Controller → Service → Repository

Recommended NestJS structure:

Controller
    ↓
DTO Validation
    ↓
Service
    ↓
Repository / Model
    ↓
MongoDB

Example:

ProjectsController
       ↓
ProjectsService
       ↓
ProjectsRepository
       ↓
MongoDB

Controllers should not contain heavy Business Logic.

23.41 NestJS Module Structure

Initial structure:

src/
├── auth/
├── users/
├── companies/
├── memberships/
├── invitations/
├── libraries/
├── library-items/
├── projects/
├── requirements/
├── rendering/
├── subscriptions/
└── system/

Shared functionality:

common/
├── guards/
├── decorators/
├── filters/
├── interceptors/
├── pipes/
└── dto/
23.42 Example API Flow — Create Requirement
React
  ↓
POST /projects/:id/requirements
  ↓
JWT Guard
  ↓
Authorization
  ↓
DTO Validation
  ↓
RequirementsController
  ↓
RequirementsService
  ↓
Project Access Check
  ↓
Library Version Validation
  ↓
Create Snapshot
  ↓
MongoDB
  ↓
Response
23.43 Global Error Handling

Use a NestJS Global Exception Filter:

GlobalExceptionFilter

It converts exceptions into the standard API response.

Example:

{
  "success": false,
  "error": {
    "code": "COMPANY_ACCESS_DENIED",
    "message": "You are not a member of this company"
  }
}
23.44 API Documentation

Use OpenAPI / Swagger during development.

Flow:

NestJS
 ↓
Swagger
 ↓
API Documentation

This makes Backend and React integration easier.

23.45 Final API Architecture
                    React
                      │
                      ↓
                /api/v1
                      │
        ┌─────────────┼─────────────┐
        ↓             ↓             ↓
       Auth       Companies      Libraries
        │             │             │
        ↓             ↓             ↓
      Users      Memberships    Library Items
                      │
                      ↓
                  Projects
                      │
                      ↓
                 Requirements
                      │
                      ↓
                   Rendering
                      │
                      ↓
                   MongoDB
23.46 Module 23 Final Decisions
API Style:
REST

Versioning:
URL Based

Current Version:
v1

Authentication:
JWT Bearer

Validation:
DTO + ValidationPipe

Response:
Standardized

Errors:
Standardized

Pagination:
YES

Filtering:
YES

Sorting:
YES

Search:
YES

Company Context:
YES

Membership Validation:
YES

Ownership Validation:
YES

Soft Delete / Archive:
YES

Swagger:
YES

AI:
Phase 2
23.47 Important Architecture Decision

Not every User Action requires an API request.

Especially in the Requirement Builder:

User Action
    ↓
React Local State
    ↓
Immediate Render

After a logical checkpoint:

Save
 ↓
API Request
 ↓
NestJS
 ↓
MongoDB

This matches the agreed FlowCV-like immediate rendering experience.

23.48 Module 23 Summary

The API architecture is based on:

REST
+
/api/v1
+
JWT
+
DTO Validation
+
Guards
+
Membership
+
Ownership
+
Standard Responses
+
Pagination
+
Filtering
+
Swagger

The Backend is responsible for:

Security
Business Rules
Validation
Persistence
Authorization
Versioning

React is responsible for:

UX
Immediate Rendering
Local Builder State
Preview

AI remains outside the MVP and will be introduced in Phase 2.


path = Path("/mnt/data/module_23_api_architecture_endpoint_design.md")
path.write_text(content, encoding="utf-8")
print(path)
