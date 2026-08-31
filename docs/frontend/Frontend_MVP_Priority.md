# Frontend MVP Priority

Classification rationale for every screen listed in `Frontend_Screen_Inventory.md`. Grounded in `MVP_Scope.md` §17 ("MVP Success Criteria" — the 13-point BA workflow) and actual backend capability (`Frontend_API_Contract_Map.md`) — not invented scope.

## P0 — Required for a usable MVP

The minimum path that lets a BA complete `MVP_Scope.md` §17's success-criteria workflow end to end: register → log in → create a project → browse a library → select requirements → build a version → review generated output → see it in history.

| Screen | Why P0 |
|---|---|
| Login, Register | No workflow is reachable without auth |
| Personal Dashboard | Default landing screen post-login |
| Personal Projects list | Entry point to the core workflow for an Individual user (`MVP_Scope.md` §2's primary persona) |
| Personal Library | System Library alone is not the full story — `MVP_Scope.md` §2 explicitly grants Individual users a Personal Library too |
| Company List/Create, Company Dashboard, Company Members, Company Businesses, Company Library | The Company workflow is a first-class, equally-detailed path in both scope documents (not an afterthought) — a Company BA needs to reach a Company Project exactly as directly as a solo BA reaches a Personal one |
| Business Members | `ADR-003`/Module 40: Business Membership is how a BA gets access to Company Projects on a specific Business at all — without this screen, a Company Admin has no way to grant that access through the UI |
| Project List, Project Details, Project Requirements | The backbone of `MVP_Scope.md` §17 items 1-2 |
| Requirement Detail, Requirement Version History, Requirement Builder | The backbone of §17 items 3-9 — this is literally the product's core value proposition (`business_analysis_platform_agreed_scope.md` §1) |
| Library Tree Browser, Library Item Create/Edit, Publish/Archive actions | Without these, there is no library to select from — §17 items 3-4, 11-12 depend on a BA being able to both consume and contribute tree content |
| Workspace Switcher | Structural — every other P0 screen depends on knowing which workspace context is active |
| Unauthorized/Not Found panels, Toasts, Loading skeletons | Baseline UX floor for a "serious professional SaaS platform" (Phase 13's own framing) — not optional polish |

## P1 — Important, not required for first usable MVP

| Screen | Why P1, not P0 |
|---|---|
| Company Settings | A Company Admin can operate with defaults; renaming/logo/description is not on the critical workflow path |
| Company Subscription (read-only) | Informational only — no mutation exists to act on (`Frontend_Architecture.md` §11), so this screen has no decision the BA needs to make through it at launch |
| Business Dashboard | `CompanyDashboardService` itself frames this as a re-shaped Company Dashboard, not an independently critical view — Business Members (P0) is the actually load-bearing Business-scoped screen |
| Business Projects (filtered view) | Same underlying data as the Company Project list (`Frontend_Architecture.md` §2) — a convenience filter, not new capability |
| Library Item Move | The tree is usable without reorganization on day one; moving nodes matters once a library has grown, not at first use |
| System Dashboard | Valuable for platform operators, but zero Business Analysts are blocked by its absence — it's an ops view, not a BA-facing workflow screen |
| System Library Management | Same reasoning — System Library content can be seeded/managed out-of-band (e.g., a seed script, per how `LibrariesService` already treats it as "well-known singleton, enforced at the service/seed level") for an initial MVP launch without a dedicated admin UI, though a real admin screen is clearly needed soon after |

## P2 — Later / not currently buildable

| Item | Why P2 |
|---|---|
| Subscription plan selection / upgrade / billing UI | No backend authority exists for any subscription mutation (Module 55/58/59, re-verified in `Frontend_API_Contract_Map.md`) — literally nothing to build against yet |
| Personal Library sharing | Explicit Phase 2 per Module 59 §D |
| Contribution submission / review / Points | **Not merely P2 — no backend implementation exists at all** (`Frontend_Screen_Inventory.md`'s "Explicitly Not Inventoried" section). Both foundational scope documents list this as MVP-core (`MVP_Scope.md` §14 items 13-15; `business_analysis_platform_agreed_scope.md` §23-24), which means this is a genuine scope-vs-implementation gap, not a frontend prioritization choice — flagged for product/backend planning, not silently downgraded here |
| Pagination-aware list UIs | No backend list endpoint paginates yet; premature to build against a contract that doesn't exist |
| Any status-transition UI beyond Draft→Archived | No transition endpoint exists (Module 56 §10, final MVP decision — not an oversight to fix, a decision to respect) |

## Note on the Contribution System Gap

This is the single most consequential finding of this module for MVP planning, and is repeated here deliberately (also in `Frontend_Screen_Inventory.md` and `Module_60_Frontend_Architecture_and_Planning.md`) because it affects scope, not just this document's classification: two separate foundational scope documents both describe Contribution Submission/Review/Points as part of MVP, with no later document marking it deferred. Yet no backend module (38 through 59) implements any part of it — no schema, no service, no controller. This module does not resolve that discrepancy (out of scope — no frontend or backend code was touched, per this module's own rules); it is reported here as a fact the product owner needs, exactly as Module 59's own "report contradictions instead of silently choosing" rule requires.
