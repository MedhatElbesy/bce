# Module 58 — Subscription Plan Limits & Business Count Policy Resolution

## Decision

**PRODUCTION IMPLEMENTATION: STOPPED.** Phase 6's implementation gate fails on all four conditions — the corpus does not contain an authoritative, sufficiently-specified decision for plan limits, Business-count limits, or subscription mutation authority. This document is documentation-only, confirming and formalizing what Modules 55 and 57 already found independently, verified again here directly against primary sources.

## 1. Objective

Determine exactly what ADR-025 requires for the MVP regarding subscription plan limits and the Business-count limit dimension, and whether any backend implementation (limit enforcement, subscription mutation) is currently authorized by the corpus. Resolve by documentation, not invention.

## 2. Sources Inspected

- `FINAL_ARCHITECTURE_DECISIONS_V4.md:91,111` — ADR-004, ADR-025 listed as "unchanged from V3," full text not repeated in V4.
- `FINAL_ARCHITECTURE_DECISIONS_V3.md:265-267` — ADR-025 full text (the actual authoritative wording).
- `FINAL_ARCHITECTURE_DECISIONS_V3.md:273-283` — ADR-027, ADR-029 full text (for Phase 4/6 boundary checks).
- `business_analysis_platform_agreed_scope.md:180-224` — §7 Subscription Model, §7.1 Plan Limits.
- `MVP_Scope.md:160-188` — §13 Subscription Model (Individual/Company).
- `docs/modules/Module_55_Subscription_Management.md` — read-only implementation, explicit no-create/no-update, deferred-authority finding.
- `docs/modules/Module_57_Permission_Matrix_and_Authorization_Policy.md` — permission matrix; confirms no `subscription.create`/`subscription.update` permission exists; confirms Business-count limit listed as deferred, untouched.
- `backend/src/subscriptions/schemas/subscription.schema.ts` — actual schema, read in full.
- `backend/src/subscriptions/subscriptions.service.ts`, `subscriptions.controller.ts` — actual implementation, confirmed read-only (no create/update method exists).
- Repository-wide search: `subscription|plan|limit|maxBusiness|billing|renewal|price|quota|seats|usage` across `backend/src/businesses/*.ts` and `backend/src/companies/*.ts` — zero matches. No code outside `backend/src/subscriptions/` references `Subscription` at all.

## 3. Existing Subscription Architecture

`Subscription` (`subscription.schema.ts`) is one polymorphic collection for both Individual and Company subscriptions, discriminated by `ownerType` (`individual | company`), with `ownerId` refPath-resolved to `User` or `Company`. Fields: `plan` (plain string, not an enum — catalog undefined), `status` (`active|cancelled|expired`), `limits` (`Mixed`, explicitly a placeholder — the schema's own comment states plan-limit numbers are "explicitly not finalized"). No field ties a Subscription to a Business count. No `createdBy`/authority field. `SubscriptionsService` (Module 55) exposes only `findPersonalSubscription`/`findCompanySubscription`; no create/update method exists anywhere in the codebase — confirmed by direct read, not by trusting Module 55's report.

## 4. Subscription Ownership/Authority Findings

- **Who creates a subscription:** undefined anywhere in the corpus. No document states whether a Subscription is created at registration, at Company creation, by an admin action, or by a billing-system webhook. No code path creates one.
- **Who modifies a subscription (plan change, cancel, renew):** undefined. No document names an actor or trigger.
- **ADR-025's actual scope:** states Subscription is "Company-level for Company subscriptions" (an ownership/scope statement, not a creation-authority statement) and that Individual subscriptions "continue to exist alongside them." It says nothing about who creates, updates, or transitions a subscription's lifecycle.

## 5. Plan Policy Findings

- `business_analysis_platform_agreed_scope.md:199-220` (§7.1): "The exact numbers are not defined yet," explicit, direct quote. Example limit dimensions given (Projects, AI Generation, Storage, Business Analysts for Company plans) are illustrative (`Example:` heading), not a final catalog.
- `MVP_Scope.md:187`: "Exact plans, pricing, limits, and billing rules will be defined separately." Direct quote, explicit deferral.
- No plan names are stated anywhere (no "Free/Pro/Enterprise" or equivalent). `Subscription.plan` is a free-text string precisely because no catalog exists to constrain it against.
- Billing provider, renewal behavior, cancellation behavior: not mentioned in any source beyond the `status` enum's bare `cancelled`/`expired` values (state names only, no transition rules, no trigger conditions).

## 6. Business-Count Limit Findings

Investigated the Company → Business → Subscription relationship directly:

- **Every Company must have a subscription:** not stated anywhere. No source says a Company cannot exist, or cannot create a Business, without an active Subscription.
- **Company subscription controls Business count:** not stated. `business_analysis_platform_agreed_scope.md`'s own example limit-dimension list (§7.1, `Business Analysts Limit / Projects Limit / AI Generation Limit / Storage Limit`) does not include a Business-count dimension at all — this is a corpus omission, not an unspecified number for an acknowledged dimension.
- **Active-only vs. archived Businesses counting toward a limit:** not applicable — no limit exists to apply this distinction to.
- **Default Business counting toward a limit:** not applicable, same reason.
- **Business creation checking subscription limits:** confirmed absent in code — `businesses/*.ts` and `companies/*.ts` contain zero references to `subscription`, `limit`, or any plan-check logic.
- **System Admin / Company Admin bypass:** moot — no limit exists to bypass.
- **Subscription expiry consequences, plan-change overage handling:** not addressed anywhere in the corpus.

**Conclusion: the Business-count limit is not merely "number undecided" — the dimension itself is absent from every source that lists candidate limit dimensions.** This is a stronger gap than "ADR-025 defers the number"; it's a dimension that has never been named as required.

## 7. Explicitly Decided Rules (DECIDED)

1. Subscription is Company-level for Company subscriptions, and Individual/Personal subscriptions exist alongside Company subscriptions (ADR-025, V3 text, restated by `business_analysis_platform_agreed_scope.md` §7 and `MVP_Scope.md` §13 independently — three-source agreement).
2. Points are not consumed when using Requirements or Library Items; Points monetization is deferred (ADR-025, second half).
3. `Subscription` is one polymorphic collection for both owner types, not two (Module 38 design, uncontested).
4. A Subscription document, once it exists, is queryable read-only by its owner (Module 55, already implemented, matches ADR-005/ADR-023 tenant-derivation rules).

## 8. Deferred Rules (DEFERRED — explicitly acknowledged elsewhere as "later," not silent)

1. ADR-025 plan-limit exact numbers (`business_analysis_platform_agreed_scope.md` §7.1: "not defined yet"; `MVP_Scope.md` §13: "will be defined separately").
2. Plan catalog/names, pricing, billing provider, renewal/cancellation mechanics (`MVP_Scope.md` §13, same sentence).

## 9. Undefined Rules (UNDEFINED — never named as a future decision point by any source, a true gap not an acknowledged deferral)

1. Business-count as a limit dimension at all (§6 above — absent from the example dimension list, not just numerically unset).
2. Subscription creation trigger/authority (§4 — no source even frames this as a pending decision).
3. Subscription mutation authority (plan change, cancel, renew) — same, never framed as pending.
4. Subscription-expiry consequences and overage handling after a plan downgrade.

## 10. Implementation Authorization

Phase 6 gate, evaluated against all four conditions:

1. *Repository contains an explicit authoritative decision* — **FAILS.** No plan-limit numbers, no Business-count dimension, no mutation-authority rule exists anywhere.
2. *Decision specifies behavior sufficiently* — **FAILS** (moot, since condition 1 already fails).
3. *Implementation does not require inventing additional product rules* — **FAILS.** Any enforcement code would require inventing a limit number, a dimension, or an authority rule not present in the corpus.
4. *Implementation does not contradict V4/ADR decisions* — not reached; gate already failed above.

**Result: production implementation is not authorized. No code changes made.**

## 11. Security Implications

None — no new attack surface introduced (no code changed). Noted for completeness: if Business-count enforcement is added in a future module, the check must be server-derived from the persisted Subscription document (never a client-supplied limit or count), consistent with ADR-023/ADR-005's existing tenant-derivation pattern already enforced everywhere else in this codebase (confirmed in Module 57's review).

## 12. Impact on Company/Business Creation

None. `businesses.service.ts`/`companies.service.ts` are unmodified and unreferenced by this review — no subscription check exists before or after this module, by design (§10).

## 13. Impact on Module 55

None. Module 55's read-only `SubscriptionsService` is confirmed still the correct and complete implementation for the currently-decided scope — this review found no basis to add `createSubscription`/`updateSubscription`, so Module 55's own explicit choice to omit them stands, now with independent confirmation rather than resting on Module 55's report alone.

## 14. Impact on Future Billing/Subscription Modules

When product defines plan numbers, a Business-count dimension (if wanted), and creation/mutation authority, a future module can implement all three additively: `Subscription.limits` (already `Mixed`, no schema migration needed), a `createSubscription`/`updateSubscription` service method pair (schema and route conventions already established by Module 55), and a Business-count check inside `BusinessesService.create()` reading the Company's Subscription server-side. None of this requires revisiting this document's findings — it only requires the missing product decision.

## 15. Final Recommendation

No production change. Treat §9's four items as an explicit backlog for product/business decision-making, distinct from §8's items (which are already acknowledged as "coming later" by the source documents themselves). Recommend that whoever owns product decisions be asked, specifically: (a) is a Business-count limit wanted at all, since no source currently asks for one; (b) what triggers Subscription creation for a new User/Company.

## 16. Next Actionable Module

None from the subscription/limits track — it is blocked entirely on product decisions, not code gaps (matches Module 53/57's prior conclusion). No other MVP backend gap is currently open per Module 57's permission-matrix review.

---

## Final Report Summary

**Scope Determination:** documentation-only; Phase 6 gate failed on all 4 conditions.
**Sources Inspected:** listed in §2 (V3 ADR-025/027/029 full text, V4 pointer, both scope docs, Module 55/57 docs, actual Subscription schema/service/controller, repo-wide grep).
**Decisions Found:** §7 (4 items, DECIDED); §8 (2 items, DEFERRED-with-acknowledgment); §9 (4 items, UNDEFINED/never-acknowledged).
**Subscription Authority:** creation and mutation authority undefined anywhere in corpus — confirmed independently, matches Module 55's finding exactly.
**Plan Policy:** no plan names, pricing, or numeric limits exist anywhere; both foundational scope docs explicitly state these are deferred to a separate decision.
**Business Count Limit:** not merely unnumbered — the dimension itself is absent from every source's own list of candidate limit dimensions. No code path checks it.
**Production Changes:** NONE.
**Tests Added:** NONE — no code changed, nothing to test.
**Build/Test/Lint:** BLOCKED — `node_modules` absent, network unavailable, not retried.
**Deviations:** none from V4/Modules 38-57.
**Unresolved Decisions:** §9's four items — Business-count-as-a-dimension, subscription creation trigger, subscription mutation authority, expiry/overage handling.
**Git Status:** one new untracked file (`docs/modules/Module_58_Subscription_Plan_Limits_and_Business_Count_Policy.md`); nothing staged, nothing committed; no other files touched by this task.
**Recommended Next Module:** none — remaining gaps are product decisions, not implementable modules, until product input arrives (matches ADR-026 refresh-token rotation and ADR-029 API namespace in kind — decision-blocked, not code-blocked).
