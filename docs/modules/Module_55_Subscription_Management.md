# Module 55 — Subscription Management

## Objective

Close the confirmed MVP gap identified in Module 53: the `Subscription` collection (Module 38) has existed since the schema layer with no service/controller/application layer above it. This module adds the smallest backend management layer the corpus unambiguously supports.

## Scope

**Implemented:** read-only lookup of the Individual subscription belonging to the authenticated user, and the Company subscription belonging to a routed Company (subject to active membership).

**Not implemented:** creation, update, cancellation, plan changes, billing, or any other mutation. See "Deferred Decisions" below — this is not an oversight, it is the Critical Stop Condition in the module brief applied to a genuinely undefined area of the corpus.

## Existing Subscription Schema Used

`backend/src/subscriptions/schemas/subscription.schema.ts` (Module 38, unchanged):

- `ownerType: OwnerType` (`individual` | `company`)
- `ownerModel: 'User' | 'Company'` — derived automatically from `ownerType` via a pre-validate hook; internal Mongoose `refPath` wiring, never client-set, never exposed in responses
- `ownerId: ObjectId` — polymorphic ref
- `plan: string` — free-text identifier, catalog not finalized
- `status: SubscriptionStatus` (`active` | `cancelled` | `expired`)
- `limits?: Record<string, unknown>` — deliberately open-ended placeholder, no fields assumed

No schema change was made. The existing shape is sufficient for the read layer implemented here.

## Endpoints

```
GET /subscriptions/personal
GET /companies/:companyId/subscription
```

Namespace choice: `/subscriptions/personal` mirrors the existing `/libraries/personal` (Module 44) unprefixed-personal-route convention; `/companies/:companyId/subscription` mirrors the existing `/companies/:companyId/members` (Module 40) nested convention. No new namespace pattern introduced — both remain subject to the still-unresolved ADR-029 standardization, which this module does not attempt to resolve.

## Authorization

- **Personal:** `JwtAuthGuard` only. `ownerId` for the lookup is always `request.user.sub` (from the verified JWT), never a client-supplied value — there is no route param or body field that could carry a different user id into this path.
- **Company:** `JwtAuthGuard` + `CompanyMembershipGuard`, reused unchanged from Module 40. `companyId` is read only from the route param; the guard independently verifies the company exists and the caller has an `ACTIVE` `CompanyMembership` before the controller method runs. No `@CompanyRoles` restriction — any active member (not just Company Admin) can view the Company's own subscription, consistent with the guard's documented default ("its absence means 'any active member'").
- No subscription-based authorization was introduced. No Business Admin, Business Member, or System Admin exception exists for subscription access — none is defined anywhere in the corpus, so none was added.

Both lookups reject cross-tenant access structurally, not by a checked condition: the Mongoose query is always `{ ownerType, ownerId: <server-derived id> }`, so there is no code path through which a request can retrieve another user's or another company's subscription document.

## Service

`SubscriptionsService` (`backend/src/subscriptions/subscriptions.service.ts`):

- `findPersonalSubscription(userId: string): Promise<SubscriptionResponse>`
- `findCompanySubscription(companyId: string): Promise<SubscriptionResponse>`

Both throw `NotFoundException` (the project's standard convention, same as `LibrariesService.getSystemLibrary`) when no matching subscription document exists. Neither method has a lazy-create fallback — unlike `LibrariesService.getOrCreatePersonalLibrary`, creation authority for a Subscription is not established anywhere in the corpus (see below), so a 404 is the correct and only honest response when one doesn't exist yet.

No `createSubscription` or `updateSubscription` method exists.

## DTOs / Response Shape

`SubscriptionResponse` (`backend/src/subscriptions/interfaces/subscription-response.interface.ts`) exposes `id`, `ownerType`, `ownerId`, `plan`, `status`, `limits`. `ownerModel` (Mongoose-internal `refPath` discriminator) is omitted — it carries no information beyond what `ownerType` already conveys and was never meant to be API-facing.

No request DTOs exist, since both endpoints are parameterless `GET`s (all four Nest verbs — body — are absent by construction, not by validation).

## Tests

`backend/src/subscriptions/subscriptions.service.spec.ts`:

- personal lookup returns the caller's subscription; query is scoped to the caller's id
- personal lookup for one user cannot surface another user's data (mock asserts the exact `ownerId` used)
- missing personal subscription → `NotFoundException`
- company lookup returns the routed company's subscription; query is scoped to that company's id
- company lookup does not leak a different company's data
- missing company subscription → `NotFoundException`
- explicit assertion that `createSubscription`/`updateSubscription` do not exist on the service

Guard-level authorization (JWT validity, active-membership requirement, role gating) is not re-tested here — `JwtAuthGuard` and `CompanyMembershipGuard` are reused unchanged and already have their own specs (`jwt-auth.guard.spec.ts`, `company-membership.guard.spec.ts`); this module introduces no new authorization branch to cover.

## Deferred Decisions

**Subscription creation/mutation authority is undefined in the corpus.** Checked directly:

- ADR-025 (V3/V4, full text identical) states Subscription is Company-level for Company subscriptions and that Individual subscriptions continue to exist alongside them — it never states who creates a Subscription record, when, or under what trigger.
- No existing service (`CompaniesService`, `UsersService`, `BusinessesService`, auth registration flow) creates a `Subscription` document as a side effect. Confirmed by inspecting `companies.service.ts` and the auth registration path directly — neither references `Subscription` at all.
- `FINAL_ARCHITECTURE_DECISIONS_V4.md` §"Unchanged from V3" and V3's own "Non-Critical Follow-Ups" both still list "Individual/Company subscription plan-limit details" as an open, non-blocking item.

Per the module brief's Critical Stop Condition, this was not guessed. If a subscription needs to exist for a given User or Company today, one must be inserted out-of-band (seed/ops); no MVP flow creates it.

**Plan-limit numbers, plan catalog/pricing, billing/renewal behavior, Business-count limit dimension:** all explicitly out of scope per ADR-025/ADR-004 non-resolution — not touched, not invented, not enforced. `limits` is returned exactly as stored (possibly `undefined`); nothing reads or acts on its contents.

**System Admin subscription authority:** not defined anywhere in the corpus. `isSystemAdmin` grants no special access to this module's endpoints — a System Admin views their own personal subscription and any company subscription only via the same active-membership path as anyone else.

## Deviations

None from the module brief. Read layer only, by design, per the Critical Stop Condition — not a partial implementation of a larger intended scope.

## Build/Test/Lint Status

- Build: BLOCKED — `node_modules` absent, no npm registry access, not retried.
- Tests: BLOCKED — same reason. New spec file was written against the same manual-mock style as `libraries.service.spec.ts` and is structurally consistent with it, but was not executed.
- Lint: BLOCKED — same reason.
