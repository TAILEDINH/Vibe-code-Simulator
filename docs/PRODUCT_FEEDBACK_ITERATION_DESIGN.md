# Vibe Code Simulator (Demo Edition) — Product Feedback & Iteration System Design

## 1. Phase 1 Audit: Existing Product Lifecycle & Systems

### 1.1 Existing Product-Quality Formula
In Demo Edition, product quality is calculated through `evaluateGroundedProjectQuality` (`src/core/academy/competencySystem.ts`), invoked by `recomputeGroundedDemoQuality` in `src/core/projects/projectOrchestrator.ts` across active project milestones, HITL decisions, and QA completion:
- **5 Weighted Dimensions (0–100)**:
  - **Product Clarity & Fit (20%)** — capped by `product` track competencies (`comp_prod_thinking`, `comp_prod_research`) + PMF alignment + stretch scope decisions.
  - **Design & UX Craft (25%)** — capped by `design` track competencies (`comp_design_foundations`, `comp_ui_hierarchy`) + UX design revisions (`revise_design`, `polish_hierarchy`).
  - **Technical & Architecture Stability (25%)** — capped by `technical` track competencies (`comp_tech_foundations`, `comp_tech_web`) + model capability + hardening/refactoring decisions (`harden_arch`, `refactor_code`).
  - **Testing & Reliability (15%)** — capped by `technical` + `ai` track ceilings, penalized by open defects (`-8` each), critical defects (`-14` each), and accepted known limitations (`-7` each), boosted by `request_fixes` and `deep_qa_audit`.
  - **AI Execution Efficiency (15%)** — capped by `ai` track competencies (`comp_ai_foundations`, `comp_ai_models`) + context discipline (`focused` vs `bloated`) + `final_polish`.
- **Integrity Caps**: Critical defects cap overall quality at `<= 64`, open defects at `<= 75`, and accepted limitations at `<= 80` regardless of founder skills.
- **Star Rating Band Mapping**: `>= 90` unlocks up to `5.0★`, `>= 80` caps at `4.4★`, `>= 74` caps at `3.8★`, `< 74` caps at `3.4★`.

### 1.2 Existing Customer Feedback, Reviews & Business Simulation
- `buildInitialExperienceDimensions` (`src/core/products/userReviews.ts`) derives 12 real-world customer experience dimensions (`1.0–5.0`) from `qualityBreakdown`, `knownIssues`, `monetizationModel`, and `pricingUsd`.
- `generateReviewsForUserCohort` generates version-tagged `UserReview` entries (`productVersionId`, `versionNumber`, `rating`, `complaintTopic`, `praiseTopic`) when marketing campaigns complete (`simulation.ts:3872`) or daily organic traffic reaches `dailyVisitors >= 8` (`simulation.ts:1465`).
- `summarizeProductReviews` computes `rawAverageRating`, `bayesianRating`, star distribution, per-version rating averages (`byVersion`), and `recurringComplaints`.
- `simulateProductBusinessDay` (`src/core/products/businessEconomy.ts`) links `qualityScore`, `knownIssuesCount`, `publicUserRating`, and `productStrategy` (PMF) to daily retention, organic discovery, conversion rate, maintenance cost, and revenue.

### 1.3 Existing Versioning & Upgrade Pipeline
- `startProductVersionProjectAction` (`src/engine/simulation.ts:7899`) validates eligibility via `evaluateProductUpgradeEligibility` and launches a real `StudioProject` with `targetProductId = product.productId` and `upgradeMeta`.
- The upgrade executes through the real multi-stage Agent pipeline (consuming real AI tokens, API credits/quota, sim time, and HITL/QA gates) and is published via `registerDeliveredProductFromProject` (`src/core/products/productRegistry.ts`).
- `submitProjectHumanGateAction` (`simulation.ts:6585-6615`) already excludes upgrade projects (`!upgradeMeta && !targetProductId`) from incrementing `demoState.launchedProductIds`, preserving the Demo 2-new-product restriction.

### 1.4 Academy & Skill Integration Status
- Already implemented in `src/core/academy/competencySystem.ts`: 10 curated Demo lessons map 1-to-1 to competencies across the 5 skill tracks (`design`, `technical`, `product`, `business`, `ai`), gating advanced setup options, HITL passes, non-bug-fix upgrades, and Growth/Scaling marketing while keeping basic Website & Mobile App development accessible.

---

## 2. Critical Gaps & Exploits Identified During Audit

1. **PMF Scale Mismatch Bug in Review Generation (`productRegistry.ts:539-568`)**:
   - `applyUserCohortReviewsToProduct` blended `norm.experienceDimensions` (scale `1.0–5.0`) directly with `pmfForReviews.factors` (scale `0–100`) and clamped to `12..98`. Any product with `productStrategy.configured === true` had `expectationFit`, `valueForMoney`, and `featureCompleteness` inflated above `12`, forcing virtually all customer reviews to `5★` regardless of actual quality!
2. **Unconditional Retention Boost Exploit (`productRegistry.ts:314-317`)**:
   - Every delivered upgrade unconditionally added `+0.04` to `retentionRate` (and left `churnRate` unsynchronized) even when quality did not improve or defects remained open.
3. **Repeated Empty Upgrade Farming (`simulation.ts:6479-6525` & `evaluateProductUpgradeEligibility`)**:
   - Players could launch consecutive identical `bug_fixes` patches with `0` open defects and `0` quality improvement, repeatedly earning delivery milestone cash, reputation, and skill XP without changing the product.
4. **No Persisted Before/After Snapshot Metrics (`ProductVersionSnapshot`)**:
   - `ProductVersionSnapshot` did not persist `experienceDimensions`, `improvementCategories`, `appliedCompetencies`, or `businessSnapshot` / `preUpgradeSnapshot` metrics, making honest before-vs-after release comparison impossible once a new version overwrote live `ProductRecord` fields.
5. **Version-Blind Daily Business Feedback (`simulation.ts:1460`)**:
   - After shipping an improved V1.1/V2.0, `simulateProductBusinessDay` relied exclusively on the lifetime cumulative `publicUserRating`, slowing down customer business response to real version improvements even after new reviews arrived for the updated version.
6. **Marketing Retention Distortion on Buggy Products (`businessEconomy.ts:847-853`)**:
   - Running marketing campaigns with positive `retentionModifier` could slightly increase `retentionRate` even when a product had `>= 2` open bugs or `< 65` quality, partially masking product quality weaknesses.
7. **Fragmented Feedback → Learn → Improve → Measure UX (`ProductsScreen.tsx`)**:
   - Recurring complaints on the Reviews tab had no direct link to the relevant Academy lesson.
   - Product Overview lacked a concise **Improvement Priorities** selector and a **Before vs After Update Comparison** card.
   - Version History rows omitted development cost, improvement categories, quality deltas, and per-version customer ratings.

---

## 3. Proposed Feedback & Iteration Architecture

### 3.1 Core Loop
`BUILD → LAUNCH → OBSERVE → DIAGNOSE → LEARN → IMPROVE → TEST → RELEASE UPDATE → MEASURE RESULTS`

Reusing existing canonical systems (`ProductRecord`, `StudioProject`, `evaluateGroundedProjectQuality`, `COMPETENCY_REGISTRY`, `UserReview`, `ProductBusinessMetrics`, `financialLedger`) with a single focused coordination module: `src/core/products/productIteration.ts`.

### 3.2 Data Model Extensions (Backward-Compatible)
Extend `ProductVersionSnapshot` (`src/core/products/productRegistry.ts`) with optional persisted fields:
- `improvementCategories?: UpgradeImprovementCategory[]`
- `experienceDimensions?: ExperienceDimensions`
- `appliedCompetencies?: string[]`
- `businessSnapshot?: ProductVersionBusinessSnapshot` (`activeUsers`, `payingCustomers`, `retentionRate`, `churnRate`, `dailyRevenue`, `lifetimeRevenue`, `publicUserRating`, `totalReviewCount`)
- `preUpgradeSnapshot?: ProductPreUpgradeBaseline` (captures pre-update quality, 5 dimensions, experience dimensions, open issues, retention, active users, daily revenue, and rating right before the upgrade lands)

### 3.3 Feedback, Diagnosis & Academy Link Mapping
`diagnoseProductIteration(product, academy, skills)` synthesizes:
- **Working Well**: strongest quality dimensions (`>= 75`) + positive customer highlights.
- **Needs Improvement**: weakest quality dimensions + open defects + recurring complaints sorted by customer impact.
- **Improvement Priorities** (compact 4–5 actionable choices mapped to real `UpgradeImprovementCategory` values):
  - **Bug Fixes & Stability (`bug_fixes`)** — basic patch open to all; addresses open bugs & `bugs_reliability`.
  - **UI/UX Refinement (`ui_ux`)** — linked to `lesson_design_m1_foundations` / `lesson_ui_hierarchy`; addresses usability, navigation, mobile layout, contrast.
  - **Performance Optimization (`performance`)** — linked to `lesson_tech_m1_programming`; addresses slow load & technical lag.
  - **Feature Expansion (`new_features`)** — linked to `lesson_prod_m1_thinking` / `lesson_prod_m2_research`; addresses missing features & product completeness.
  - **Value & Messaging (`content_business`)** — linked to `lesson_biz_m1_foundations` / `lesson_biz_m2_monetization`; addresses pricing value & copy clarity.
- Every complaint topic in `UserReview` maps to its real existing Demo lesson via `mapComplaintToAcademyLesson`, preserving product context (`academyReturnContext`) when navigating to the Academy and returning to the product.

### 3.4 Real Business & Anti-Exploit Mechanics
1. **Normalized PMF-to-Review Blending**: Convert `0..100` PMF factors to `1.0–5.0` before blending with `experienceDimensions`.
2. **Quality-Grounded Upgrade Retention**: Recompute `retentionRate` and `churnRate` on upgrade delivery from actual `qualityScore`, `knownIssuesCount`, and `qualityDelta` — never an unconditional `+0.04` boost.
3. **Active-Version Rating Responsiveness**: When the current version has `>= 2` reviews, blend active-version customer rating (`70%`) with overall history (`30%`) when feeding `simulateProductBusinessDay` so genuine improvements measurably lift retention, organic discovery, and revenue without erasing historical reviews.
4. **Buggy-Product Marketing Integrity**: Marketing on a product with `>= 2` open issues or `qualityScore < 65` cannot raise retention; it exposes defects to incoming users who leave authentic weakness-aligned feedback.
5. **Redundant Upgrade Guard (`redundant_upgrade_no_change`)**:
   - Blocks consecutive identical empty upgrades when `knownIssues.length === 0`, no new features are added, categories/scope repeat the last shipped version, and no new relevant Academy competency was learned since that version.
   - Even if invoked directly, upgrades yielding `qualityDelta <= 0 && bugsResolved === 0 && addedFeatures === 0` award `0` milestone cash, `0` reputation, and `0` skill XP.
6. **Failed/Cancelled Update Safety**:
   - Failed QA (`qaStatus === 'failed'` or unresolved critical defects) strictly blocks delivery (`qa_failed_blocking_delivery`) and never increments version.
   - Demo 2-product cap strictly counts unique new products (`!upgradeMeta && !targetProductId`). Updates V1.1 / V2.0 never consume a new-product slot and cannot bypass Demo completion after Product 2 launches.

### 3.5 Concise Before/After Reporting & 15-Locale UI
- `buildVersionReleaseComparison(product)` produces an honest, data-backed diff between the previous version and current version: Quality score, 5 dimensions, UI/UX & Reliability & Performance & Completeness (1–5), Customer Rating, Retention %, Active Users, Daily Revenue, Development Cost, What Changed, What Improved, What Did Not Improve, and Next Priority.
- All new player-facing strings are localized across all 15 supported locales in `src/i18n/competencyCopy.ts` (zero real-world AI brand names).
