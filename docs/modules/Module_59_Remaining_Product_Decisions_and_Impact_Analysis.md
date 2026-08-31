# Module 59 — Remaining Product Decisions & Implementation Impact Analysis

Analysis/documentation only. No production code, schema, or route changes made. Rolls up every unresolved item surfaced by Modules 53–58 into one decision inventory for product sign-off, independently re-verified against the actual corpus and actual `.ts` source rather than taken on faith from prior module reports.

## 1. Source Review

Read: `FINAL_ARCHITECTURE_DECISIONS_V4.md`, `FINAL_ARCHITECTURE_DECISIONS_V3.md` (ADR-004/025/026/027/029 full text), `business_analysis_platform_agreed_scope.md`, `MVP_Scope.md`, `docs/modules/Module_38` through `Module_58` (all 22 files present). Verified against actual source: `backend/src/refresh-tokens/`, `backend/src/auth/auth.service.ts`, every `*.controller.ts` route decorator, `backend/src/system-admin/`.

## 2. Remaining Decision Inventory

| ID | Topic | Status | Source | Current backend behavior | Change required if decided | Affected files | MVP blocker? | Phase | Wrong-assumption risk |
|---|---|---|---|---|---|---|---|---|---|
| D1 | Plan catalog (names) | UNDEFINED | scope docs say "defined separately" | none exists | new config/collection + enforcement | subscriptions/ | No | Phase 2 | Low — nothing depends on it yet |
| D2 | Plan pricing | UNDEFINED | same | none | billing integration | subscriptions/ | No | Phase 2 | Low |
| D3 | Numeric plan limits (BA seats, Projects, AI gen, Storage) | DEFERRED-acknowledged | `business_analysis_platform_agreed_scope.md §7.1` names the 4 dimensions, no numbers | none enforced | limit-check middleware/service per dimension | subscriptions/, projects/, businesses/ | No | Phase 2 | Medium if enforcement ships silently defaulting to 0/unlimited |
| D4 | Business-count limit dimension | UNDEFINED (stronger than unset — dimension itself absent from every source's own limit-dimension list) | Module 58 finding, re-verified: §7.1's own 4-item list excludes Business count | none | requires first deciding the dimension exists, then a number | businesses/ | No | Undecided which phase | Medium — adding it silently would contradict the scope doc's own enumeration |
| D5 | Subscription creation authority | UNDEFINED | ADR-025 silent on who/when | none — no create path exists (`subscriptions.service.ts` has no `create`) | new service method + authorization rule | subscriptions/ | No | Blocks any mutation work | High if guessed — wrong owner model breaks tenant isolation |
| D6 | Subscription mutation authority | UNDEFINED | same | none | same | subscriptions/ | No | same | High |
| D7 | Subscription expiry/renewal/cancellation | UNDEFINED | not mentioned anywhere | none | lifecycle service + likely scheduled job | subscriptions/ | No | Phase 2 | Low now |
| D8 | Billing/payment integration | UNDEFINED | not mentioned | none | external provider integration | new module | No | Phase 2 | Low now |
| D9 | Refresh token rotation | DEFERRED-explicit | ADR-026: "Rotation strategy is deferred unless required... design must allow future rotation without redesign" | `auth.service.ts:66-67` — comment states no rotation, single token remains valid until logout/expiry; schema comment confirms shape supports adding it later without migration | new `issue`-on-refresh + revoke-old logic in `RefreshTokensService`/`auth.service.ts` | refresh-tokens/, auth/ | No — ADR explicitly non-blocking | Phase 2 (or "if required by final security review") | Low — schema already forward-compatible, confirmed by direct read |
| D10 | API namespace standardization | DEFERRED-explicit, but functionally low-risk | ADR-029: "standardized before endpoint implementation... no mixing of `/dashboard/*`, `/api/v1/system/*`, `/admin/*`, `/company/*`" | Verified via `grep '@Controller('` across all 16 controllers: consistently unprefixed, resource-nested (`companies`, `businesses/:businessId/memberships`, `projects/:projectId/requirements/:requirementId/export`, `system-admin`, `dashboard`). No global prefix set in `main.ts`. **No mixing of the exact anti-patterns ADR-029 names** — the corpus's own negative example never actually happened in this codebase | Formal decision (e.g. adopt `/api/v1` prefix) would require a one-line `app.setGlobalPrefix()` change plus updating any hardcoded frontend base paths — not a per-route migration | main.ts + all controllers (prefix only, no route body changes) | No | Should be decided before frontend integration begins, not before further backend work | Low for backend; Medium for frontend if decided after frontend hardcodes current paths |
| D11 | Personal Library sharing | DEFERRED-explicit | `FINAL_ARCHITECTURE_VALIDATION.md §8` + Module 52 doc line 102: "explicitly Phase 2" | Not implemented; `assertAccessible` is strictly owner-only, zero sharing hook | new grant/ACL model on LibraryItem or Library | libraries/, library-items/ | No | Phase 2 | Low — current owner-only model is a strict subset, safe to extend later |
| D12 | Business Admin resource permissions | ALREADY IMPLEMENTED as designed, not a gap | ADR-003 (V3 lines 93-105): Business Admin manages Business *resources*, not *membership* | Verified: zero references to `BUSINESS_ADMIN`/`BusinessRole` in `projects/guards`, `requirements/`, or `businesses/` access-control code — `ProjectAccessGuard` checks "any active BusinessMembership, any role," so Business Admin and BA-Member currently have *identical* resource access | If product wants Business Admin to have resource authority BA-Member lacks (e.g. archive-only-by-admin), a new role check would need to be added | projects/guards/, requirements/ | No | N/A — this is a design choice already matching ADR-003's actual text (which never asked for elevated *resource* authority, only distinguished on *membership* authority, which Business Admin also lacks per ADR-003) | Low — re-verified independently, not just repeated from Module 57 |
| D13 | System Admin capabilities beyond current scope | ALREADY IMPLEMENTED for decided scope; rest UNDEFINED | Modules 49-51 implement exactly: System Admin identification (`isSystemAdmin`), System Dashboard read, System Library write | `SystemAdminGuard` (`system-admin.guard.ts`) reads only `User.isSystemAdmin`, confirmed by guard's own spec explicitly testing it infers from nothing else | Any further capability (managing Companies/Users/platform settings) was never V4-mandated — would need a new ADR, not an extension of existing scope | system-admin/ | No | N/A | Low — scope is narrow and explicit, no ambiguity found |

## 3. Decision Dependency Map

```
D1 (plan catalog) ─┐
D2 (pricing)        ├─► D3 (numeric limits) ─► subscription limit enforcement ─► Business/Project/Storage limit checks
D5 (create auth) ───┘                                                              (blocked until D3 AND D4 both resolved)

D4 (Business-count dimension exists?) ─► [if yes] a number ─► businesses.service.ts create() gains a limit check
                                        ─► [if no]  D4 closes, no code ever needed

D5 (create authority) ─► D6 (mutation authority) ─► SubscriptionsService gains create/update methods
                                                   ─► D7 (expiry/renewal) only relevant once D5/D6 exist

D9 (refresh rotation) ─► RefreshTokensService.issue() called from auth.service.refresh() instead of only login()
                       ─► no schema change (already forward-compatible per schema comment)

D10 (API namespace) ─► main.ts global prefix ─► frontend base-URL config
                     ─► independent of every other item above — can be decided any time before frontend work starts

D11 (Personal Library sharing) ─► new grant model ─► LibraryAccessGuard gains a second allow-path alongside owner-check
                                (independent of all subscription items)
```

No item in this map blocks any *other* already-implemented Module 38-58 backend capability — every dependency chain terminates in new, additive code, never a rework of shipped behavior.

## 4. Frontend Impact

| Decision | Frontend impact | What depends on it | Frontend should wait? |
|---|---|---|---|
| D1-D3 (plan/limits) | Medium | Any UI showing plan tier, usage meters, upgrade prompts | No — can build UI with placeholder/hidden state, wire up later |
| D4 (Business-count limit) | Low | Only relevant if UI wants to warn before hitting a cap that doesn't exist yet | No |
| D5-D8 (subscription mutation/billing) | High for any billing UI | Checkout, plan-change, cancel flows | Yes, for those specific screens only — everything else can proceed |
| D9 (refresh rotation) | None | Rotation is transparent to the client; only the refresh-token value in storage would start changing | No |
| D10 (API namespace) | High | Every API client base URL/path | **Yes** — this is the one item worth resolving before frontend integration begins, since a later prefix change touches every frontend call site, while every backend controller change is a one-line `setGlobalPrefix` |
| D11 (Personal Library sharing) | Low now | Share button/UI only needed once sharing exists | No |
| D12/D13 | None | Already-decided, stable | No |

## 5. Final Classification

### 5.1 Safe to Implement Now
None. Every remaining item in this inventory is either UNDEFINED (blocks implementation by definition) or DEFERRED-explicit (implementing now would contradict the ADR that deferred it). This is consistent with Module 57's finding that the entire *already-decided* permission/authorization surface is already fully implemented — there is no leftover "decided but not built" item anywhere in this inventory.

### 5.2 Requires Product Decision
- D4 — does a Business-count limit dimension exist at all (prerequisite question, before any number)
- D5/D6 — subscription creation/mutation authority (who, when, under what trigger)
- D1-D3 — plan catalog, pricing, numeric limits
- D7/D8 — subscription lifecycle/billing (contingent on D5/D6 first)

### 5.3 Deferred to Phase 2 (explicitly, by existing scope — not a gap)
- D9 — refresh-token rotation (ADR-026 explicit)
- D11 — Personal Library sharing (V4/Module 52 explicit)
- D10 — API namespace (ADR-029 explicit "before endpoint implementation," but implementation already proceeded without it per the corpus's own permitted path — see finding below)

### 5.4 No Further Backend Gap
**Confirmed: none.** Every permission, guard, and service surface that the existing corpus has actually decided is already implemented (Module 57's independent full-matrix review, re-spot-checked here for D12/D13 with zero discrepancy found). Every remaining open item in this document is a genuine pending *product* decision, not an unimplemented *architecture* decision. There is no additional gap-analysis module that would surface anything new here — the next unblocking action is product sign-off on D1–D8, or a namespace call on D10, not further code investigation.

## Files Created
`docs/modules/Module_59_Remaining_Product_Decisions_and_Impact_Analysis.md`

## Files Modified
None.

## Decisions Classified
13 total items (D1-D13): 6 UNDEFINED (D1, D2, D5, D6, D7, D8), 1 UNDEFINED-stronger-than-unset (D4), 3 DEFERRED-explicit (D9, D10, D11), 3 ALREADY IMPLEMENTED / not a gap (D3 partial-acknowledged, D12, D13).

## MVP Blockers
None of D1-D13 block MVP as currently scoped — MVP does not require subscription enforcement, refresh rotation, namespace migration, or Library sharing to function; each is additive.

## Phase 2 Items
D9 (refresh rotation), D11 (Personal Library sharing), D7/D8 (subscription lifecycle/billing), D1/D2 (plan catalog/pricing) once D5/D6 are answered.

## Frontend-Impacting Decisions
D10 (API namespace) is the one item worth resolving before frontend integration starts — every other item can be built around or deferred without frontend rework.

## Build/Test/Lint
BLOCKED — `node_modules` absent, network unavailable, not retried. Static inspection performed against real source (`refresh-tokens/`, `auth/`, all controller files, `system-admin/`) in place of runtime verification.

## Git Status
One new untracked file (this document). Nothing staged, nothing committed, nothing else touched — pre-existing `M`/`??` entries in the repo predate this task.

## Recommended Next Step
Product sign-off on D1–D8 (subscription policy) and D10 (API namespace, specifically timed before frontend integration) — not another backend analysis or implementation module. No code-level next module is indicated; the backend has no remaining gap this document's own review could locate.
