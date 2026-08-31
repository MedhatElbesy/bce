# Final Architecture Validation V3

Consistency validation of `FINAL_ARCHITECTURE_DECISIONS_V3.md` ("V3") against the full module corpus, `PROJECT_ANALYSIS.md`, `ARCHITECTURE_DECISION_REVIEW.md`, and `FINAL_ARCHITECTURE_VALIDATION.md`. No code, schema, or module was created.

V3 closes all three conditions left open by the prior validation. In closing them, however, applying Decision 1 ("every Project MUST belong to exactly one Business") literally creates a new conflict with a long-standing, repeatedly-confirmed requirement that was never in question before: Personal/Individual Projects, which exist with no Company involvement at all. This is reported explicitly below rather than silently resolved, per the standing instruction not to assume.

## Final Validation Questions

**1. Is Business mandatory/optional ambiguity completely resolved?**
Yes, for Company Projects. V3 ADR-002 states it plainly and adds the Default Business auto-creation rule, closing the UX gap the prior validation also flagged. Not resolved for Personal/Individual Projects — see Q11/Q12.

**2. Is BusinessMembership authority completely resolved?**
Yes. Company Admin exclusively grants/revokes/changes BusinessMembership; Business Admin is explicitly barred from all three. Audit fields (`grantedBy/grantedAt/revokedBy/revokedAt`) are specified. No prior module conflicts with this, since BusinessMembership has no precedent to conflict with.

**3. Is LibraryItem.type taxonomy completely resolved?**
Yes. Exactly four values (`Feature | Flow | Template | GenerationRule`), with an explicit list of what is *not* a type (Sub-Flow, Scenario, Behavior, Expected Result, Acceptance Criteria, Business Rule), and the superseded modules (`Module_12`, `Module_17`, `module_21`) are named in the Superseded Decisions Log.

**4. Is the domain model internally consistent?**
Mostly. The CompanyMembership/BusinessMembership layering is clean and non-circular (verified in the prior validation, unchanged in V3). Company Library correctly remains Company-scoped rather than Business-scoped, matching V3's own Final Domain Model diagram (Company Library sits as a sibling to Businesses, not nested under one) — consistent. The one inconsistency: the Final Domain Model diagram shows `Businesses → Projects` as the only path to a Project, with no path for a Company-less, Business-less Personal Project to exist inside this tree — see Q11.

**5. Is tenant isolation still consistent?**
Yes, and arguably stronger than V2: ADR-005 now states `companyId` and `businessId` are both required (not merely "the effective scope" as V2 ambiguously put it) for every Business-scoped resource. This removes an implementation ambiguity the prior validation didn't flag but is a genuine improvement.

**6. Is Personal Workspace still consistent?**
Internally, yes — ADR-024 is unchanged, and Personal resources remain explicitly stated as user-owned, not Company-owned. But Personal Workspace's Projects are exactly the case that Q11 exposes: Personal Workspace is consistent in isolation, but its interaction with the newly-mandatory Business rule is not addressed anywhere in V3.

**7. Is RequirementVersion still consistent?**
Yes, unchanged from V2, and the prior validation already confirmed its snapshot fields match `module_27`'s precedent.

**8. Is Library Snapshot still consistent?**
Yes, unchanged, still the most stable rule in the corpus.

**9. Is deterministic generation still consistent?**
Yes, unchanged.

**10. Is RBAC still consistent?**
Yes — more complete than V2, since Business-level authority is now fully specified alongside Company-level authority with no gap between them.

**11. Are there any remaining CRITICAL architecture conflicts?**
**Yes, one.** `business_analysis_platform_agreed_scope.md §2.1` and `MVP_Scope.md §2/§13` both establish, and `Module_20 §20.19` schematizes (`ownerType: "individual" | "company"`, "Individual Projects"), that a Project can exist entirely outside any Company — an Individual user's Personal Project. V3's ADR-002 states "Every Project MUST belong to exactly one Business" with no carve-out, and also states "Business is not a tenant independent from Company" (i.e. a Business cannot exist without a Company). Taken together, these two statements make a Personal Project impossible to represent: it has no Company, therefore cannot have a Business, therefore cannot satisfy the mandatory-Business rule. This was not a pre-existing corpus contradiction — it is newly introduced by V3's literal wording of Decision 1, which addressed only the Company-Project case. It needs one of two explicit resolutions, not an assumed one:
- (a) Scope ADR-002's mandatory rule to Company-owned Projects only, and state explicitly that Personal/Individual Projects have no `businessId` (by design, not by omission); or
- (b) State that Personal/Individual Projects are out of scope for this decision and will be modeled separately.

**12. Are there any remaining schema-defining blockers?**
Yes — directly downstream of Q11: whether `Project.businessId` is unconditionally required (as ADR-002 currently states) or required only when `Project.ownerType === "company"` is a schema-defining decision Module 38 cannot proceed past. Everything else previously identified as schema-defining (Business mandatory/optional, BusinessMembership authority, LibraryItem taxonomy) is now closed.

**13. Is Module 38 now READY?**
No — blocked specifically and only by Q11/Q12's Personal Project gap. This is a narrow, one-sentence-fix gap (an explicit carve-out in ADR-002), not a rework of anything else in V3.

## Non-Critical Follow-Ups (carried forward, unaffected by V3)

Unchanged from `FINAL_ARCHITECTURE_VALIDATION.md`: permission matrix finalization, Business subscription-limit dimension, API URL namespace standardization, export/render-history persistence decision, refresh-token rotation strategy, physical `/docs` reorganization, Personal Library sharing mechanism (correctly Phase 2). None of these block Module 38.

---

FINAL ARCHITECTURE STATUS:
NOT APPROVED

MODULE 38 STATUS:
NOT READY

CRITICAL BLOCKERS:
- ADR-002's mandatory-Business rule has no carve-out for Personal/Individual Projects, which `business_analysis_platform_agreed_scope.md §2.1`, `MVP_Scope.md §2/§13`, and `Module_20 §20.19` all establish as a real, Company-less Project type. As written, the rule makes Personal Projects unrepresentable. Needs an explicit decision: scope the mandatory-Business rule to Company Projects only (with Personal/Individual Projects explicitly stated as having no `businessId`), or otherwise state how Personal Projects are meant to be modeled under this rule.

SCHEMA-DEFINING BLOCKERS:
- Whether `Project.businessId` is unconditionally required or conditionally required based on `Project.ownerType` — cannot be settled until the blocker above is resolved.
