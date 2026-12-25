# Vibe Code Simulator (Demo Edition) — Academy & Product Development Progression Integration Design

> **Phase 1 Implementation Map & Architecture Specification**  
> **Scope:** Vibe Code Simulator Demo Edition (`vibe-code-simulator-demo/`)  
> **Core Rule:** Players can build basic, working Website & Mobile App products without completing every Academy lesson. However, developing higher-quality (4★–5★) products, using advanced development/upgrade/marketing methods, and shipping V2.0/V3.0 quality leaps require acquiring and applying relevant Academy competencies.

---

## 1. Audit of Existing Systems & Root Causes of Disconnect

### 1.1 Existing Skill Tracks (`src/types/game.ts`, `src/core/skills/skillProgression.ts`)
The game already has a unified 5-skill foundation stored in `GameState.skills`:
- `design` — Design / UI/UX (starts at `Lv. 5`, `xp: 0`)
- `technical` — Technical / Engineering & QA (starts at `Lv. 5`, `xp: 0`)
- `product` — Product / Scope & User Research (starts at `Lv. 5`, `xp: 0`)
- `business` — Business / Monetization & Growth (starts at `Lv. 5`, `xp: 0`)
- `ai` — AI Prompting & Model Orchestration (starts at `Lv. 5`, `xp: 0`)

XP is tracked via the idempotent `SkillProgressionLedger` (`src/core/skills/skillProgression.ts`), separating `totalXpFromCourses` and `totalXpFromProjects`. **We build directly on this existing skill + Academy mastery foundation — no competing second skill or XP system is created.**

### 1.2 Curated Demo Academy Content (`src/core/demo/demoConfig.ts`)
Demo Edition curates exactly **10 playable lessons** (2 per track, zero missing prerequisites):

| Track (`SkillId`) | Lesson ID | Concept ID | Module | Core Learning Objective |
|---|---|---|---|---|
| `design` | `lesson_design_m1_foundations` | `design_foundations` | M1 | UI vs UX, affordances, consistency & feedback |
| `design` | `lesson_ui_hierarchy` | `ui_hierarchy` | M2 | Visual hierarchy, contrast, spacing & primary CTA clarity |
| `technical` | `lesson_tech_m1_programming` | `prog_foundations` | M1 | Variables, control flow, functions & edge-case error guards |
| `technical` | `lesson_tech_m2_web` | `web_dom_foundations` | M2 | HTML semantics, CSS layout, DOM events & modular web structure |
| `product` | `lesson_prod_m1_thinking` | `product_thinking` | M1 | Problem-first outcomes vs feature-list bloat & value proposition |
| `product` | `lesson_prod_m2_research` | `user_research` | M2 | Behavioral user interviews & avoiding confirmation bias |
| `business` | `lesson_biz_m1_foundations` | `business_foundations` | M1 | Gross revenue vs net profit, cash flow, fixed vs variable costs |
| `business` | `lesson_biz_m2_monetization` | `monetization_models` | M2 | Matching monetization models (Subscription, SaaS, One-Time, B2B) & value pricing |
| `ai` | `lesson_ai_l1_foundations` | `ai_foundations` | L1 | AI / ML / LLM hierarchy; separating Provider, Model & AI App |
| `ai` | `lesson_ai_l2_models` | `understanding_models` | L2 | Model capabilities, speed/cost trade-offs & task-to-model matching |

### 1.3 Root Causes Identified in Existing Product Development Pipeline
1. **Unconditional Project Setup (`StudioProjectsPanel.tsx`, `evaluateProjectPreflight`)**: A Day-1 player with `0/10` lessons can select `ambitious` scope, `qualityTarget: 98`, `priority: 'quality'`, `saas`/`b2b_service` monetization, and `autonomous` supervision without acquiring any relevant competency.
2. **Unconditional HITL Gate Quality Stacking (`projectOrchestrator.ts` lines 3499–3500 & 4055–4276)**:
   - Every new project starts at `qualityScore: 72`.
   - Every completed pipeline stage blindly adds `qualityGain = (capScore >= 90 ? 3 : capScore >= 80 ? 2 : 1) + promptBonus` across ~8 stages (`+16` to `+32`).
   - Every HITL gate option (`add_feature +2`, `design dir +4..5`, `revise_design +4`, `harden_arch +5`, `refactor_code +5`, `request_fixes +7`, `final_polish +4`) stacks directly up to `99/100` with zero competency check or ceiling.
   - Result: Ignoring the Academy completely still produces `90–99/100` quality products on Product 1!
3. **Product Upgrades Always Display "Not Required" (`simulation.ts` lines 7261–7271)**:
   - `evaluateProductUpgradeEligibility` reads `setupOverrides.requiredLessonIds ?? []`, which no caller populates.
   - Consequently, EVERY upgrade — including `ui_ux` overhauls, `refactoring`, `security_reliability`, `content_business`, and `ambitious` V2.0 upgrades — displays `status: 'not_required'` ("No mandatory Academy lessons required for this upgrade").
4. **Disconnected Experience Dimensions & Star Rating Inflation (`productRegistry.ts` lines 337–344, `userReviews.ts` lines 205–332)**:
   - `registerDeliveredProductFromProject` calls `buildInitialExperienceDimensions` without passing player `design`/`product` skills or acquired competencies (defaulting to hardcoded `5`).
   - `applyUpgradeEffectToExperienceDimensions` adds large flat boosts (`+0.75` to `+1.15`) per selected upgrade category regardless of founder competency or execution quality, allowing click-all-categories 5★ inflation.
5. **Broken Demo Mistake Recommendations (`quizEngine.ts` lines 930–990)**:
   - `MISTAKE_TO_CONCEPT` points to Full-Game concepts (`prompt_engineering`, `context_window`, `debugging_qa`, `mvp_scope`, `unit_economics`, `agent_orchestration`) that are locked in Demo Edition (`UNAVAILABLE IN DEMO`), instead of routing Demo players to the 10 playable Demo lessons.
6. **Missing Contextual Return Flow**:
   - `UpgradeProductModal` only passes generic `onGoToAcademy` instead of deep-linking to the exact missing lesson, and `App.tsx` does not retain a contextual "Return to Project / Product" breadcrumb after finishing a linked lesson.

---

## 2. Competency-Based Progression Architecture

### 2.1 Core Gameplay Loop
```
Learn (Academy Lesson + Quiz)
  → Acquire Competency (Introduced → Competent → Applied/Mastered)
  → Unlock Intermediate & Advanced Methods (Setup / HITL / Upgrades / Marketing)
  → Apply Knowledge in Real Projects (Practical Applications + Skill XP)
  → Raise Achievable Quality & Star Rating (V1.0 ~3★ → V2.0 4★ → V3.0 5★)
  → Earn Stronger Market Results & Review Feedback
  → Guided Coaching Points to Next Relevant Lesson for Product 2 / V2.0
```

### 2.2 Distinction Between Lesson Exposure, Demonstrated Understanding & Practical Application
Using existing `PlayerAcademyState.lessonProgress` and `PlayerAcademyState.conceptMastery`:
- **`unlearned`**: Lesson not completed and concept untested.
- **`viewed`**: Lesson opened/draft saved (`viewedAtSimMs !== null`), does **not** unlock gated methods.
- **`competent`** (*Knowledge Acquired*): Lesson canonically completed with quiz mastery (`completedAtSimMs !== null` and quiz accuracy passed, or `conceptMastery[conceptId].status` is `'competent' | 'mastered'`). Unlocks the lesson's development/upgrade/marketing methods and raises the track's quality ceiling.
- **`applied`** (*Practically Verified*): `competent` **plus** `practicalApplications >= 1` recorded from genuinely applying that competency in a delivered project, HITL decision, clean QA pass, upgrade, or profitable campaign (never from repetitive button clicks). Unlocks top-tier execution consistency and contributes to 5★ mastery ceiling.

### 2.3 Capability Tiers per Track (`Basic` / `Intermediate` / `Advanced`)
Every one of the 5 tracks derives its Capability Tier from real Demo/Full-Game competencies + existing skill levels:
- **Basic Tier (Always Unlocked at Start)**:
  - Build functional Website & Mobile App MVPs (`scope: 'mvp'` or `'standard'`, `priority: 'speed' | 'balanced'`, `qualityTarget <= 80`).
  - Basic monetization (`none`, `advertising`, `one_time`, `subscription`), basic HITL approvals (`approve`, primary design direction, mandatory `request_fixes`, `approve_qa`, `approve_final`).
  - Basic `bug_fixes` MVP patch upgrade (`v1.0.1`).
  - Basic launch marketing (`mkt_community`, `mkt_social`, `mkt_outreach`).
- **Intermediate Tier** (1 foundational lesson in track completed):
  - **Design (`lesson_design_m1_foundations`)**: Unlocks `revise_design` (UX Refinement Pass) in Design Approval gate, `ui_ux` scoped patch upgrades, and raises Design quality cap (`72 → 84`).
  - **Technical (`lesson_tech_m1_programming`)**: Unlocks `harden_arch` (Architecture Reliability Hardening) gate, `performance` upgrades, and raises Technical/QA quality cap (`72 → 84`).
  - **Product (`lesson_prod_m1_thinking`)**: Unlocks `add_feature` (Structured Value Expansion) in Requirements gate, `new_features` upgrades, and raises Product Usefulness quality cap (`72 → 84`).
  - **Business (`lesson_biz_m1_foundations`)**: Unlocks `content_business` upgrades, `mkt_seo` / `mkt_content` / `mkt_email` / `mkt_research` growth campaigns, and improves cost/margin clarity.
  - **AI (`lesson_ai_l1_foundations`)**: Unlocks `focused` AI workflow efficiency bonus & raises AI Execution quality cap (`72 → 84`).
- **Advanced Tier** (both Module 1 & Module 2 in track completed):
  - **Design (`lesson_ui_hierarchy`)**: Unlocks Visual Hierarchy Polish (`polish_hierarchy` / high-UX refinement), `ui_ux` Minor/Major overhauls, `priority: 'quality'` (with Technical M1), and raises Design quality cap (`84 → 96+`).
  - **Technical (`lesson_tech_m2_web`)**: Unlocks `refactor_code` (Structured Refactor), `deep_qa_audit` (Deep Regression Audit in QA gate), `refactoring` & `security_reliability` upgrades, and raises Technical/QA quality cap (`84 → 96+`).
  - **Product (`lesson_prod_m2_research`)**: Unlocks `scope: 'ambitious'` (with Technical M1), `new_features` Minor/Major upgrades, and raises Product Fit quality cap (`84 → 96+`).
  - **Business (`lesson_biz_m2_monetization`)**: Unlocks `saas` & `b2b_service` advanced monetization models in Setup, `mkt_landing` / `mkt_launch` / `mkt_ads` / `mkt_creator` scaling campaigns, and `content_business` Minor/Major upgrades.
  - **AI (`lesson_ai_l2_models`)**: Unlocks `autonomyMode: 'autonomous'`, `final_polish` (Release Optimization Pass), `qualityTarget >= 92` (with Design M2 + Technical M2), and raises AI Execution quality cap (`84 → 96+`).

### 2.4 Complete Lesson-to-Gameplay Matrix (All 10 Curated Demo Lessons)

| Lesson ID | Track | Competency ID | Unlocked / Improved Decisions | Product Stages Improved | Weaknesses Addressed |
|---|---|---|---|---|---|
| `lesson_design_m1_foundations` | `design` | `comp_design_foundations` | `revise_design` gate, `ui_ux` patch upgrade, `priority: 'quality'` (w/ Tech M1) | Design, Implementation | Poor usability, onboarding confusion, low UI rating |
| `lesson_ui_hierarchy` | `design` | `comp_ui_hierarchy` | `ui_ux` Minor/Major upgrade, `final_polish` alt, `qualityTarget >= 92` (w/ Tech+AI) | Design, Final Review, Upgrades | Cramped navigation, mobile layout complaints, weak contrast |
| `lesson_tech_m1_programming` | `technical` | `comp_tech_foundations` | `harden_arch` gate, `performance` upgrade, `scope: 'ambitious'` (w/ Prod M1), `priority: 'quality'` | Architecture, Coding, QA | Intermittent bugs, edge-case crashes, slow performance |
| `lesson_tech_m2_web` | `technical` | `comp_tech_web` | `refactor_code` gate, `deep_qa_audit` QA gate, `refactoring` & `security_reliability` upgrades | Implementation, QA, Bug Fixing | Regression defects, weak technical stability, layout/DOM issues |
| `lesson_prod_m1_thinking` | `product` | `comp_prod_thinking` | `add_feature` gate, `new_features` patch upgrade, `scope: 'ambitious'` (w/ Tech M1) | Planning, Requirements, Delivery | Missing core utility, unfocused feature bloat, low expectation fit |
| `lesson_prod_m2_research` | `product` | `comp_prod_research` | `new_features` Minor/Major upgrade, `standard`/`ambitious` upgrade scopes | Research, Requirements, Upgrades | Weak user-problem fit, customer expectation mismatch |
| `lesson_biz_m1_foundations` | `business` | `comp_biz_foundations` | `content_business` patch upgrade, `mkt_seo`/`mkt_content`/`mkt_email`/`mkt_research` | Marketing, Post-Launch Ops | Unclear messaging, weak unit-economics discipline |
| `lesson_biz_m2_monetization` | `business` | `comp_biz_monetization` | `saas` & `b2b_service` setup models, `mkt_landing`/`mkt_launch`/`mkt_ads`/`mkt_creator`, Major Business upgrades | Monetization, Launch Growth | Pricing-value complaints, weak revenue conversion |
| `lesson_ai_l1_foundations` | `ai` | `comp_ai_foundations` | Foundation for `autonomous` mode & AI workflow efficiency | Planning, Implementation | Bloated prompt specs, inefficient AI execution |
| `lesson_ai_l2_models` | `ai` | `comp_ai_models` | `autonomyMode: 'autonomous'`, `final_polish` gate, `qualityTarget >= 92`, Major v2.0/v3.0 upgrades | Architecture, QA, Packaging | Model mismatch, high token waste, release polish gaps |

---

## 3. Grounded Product Quality & Star Rating Model

### 3.1 Five-Dimension Quality Evaluation (`StudioProject.qualityBreakdown`)
Instead of unbounded flat additive stacking (`72 + 2 + 4 + 5 + 7 = 99`), Demo Edition evaluates each project across 5 weighted dimensions (`0..100` each):
1. **Product Clarity & Fit (20%)** — anchored in `product` competencies (`comp_prod_thinking`, `comp_prod_research`), scope discipline, and PMF alignment.
2. **Design & UX Craft (25%)** — anchored in `design` competencies (`comp_design_foundations`, `comp_ui_hierarchy`), visual direction choices, and applied UX refinement passes.
3. **Technical & Architecture Stability (25%)** — anchored in `technical` competencies (`comp_tech_foundations`, `comp_tech_web`), model capability, architecture hardening, and refactoring.
4. **Testing & Reliability (15%)** — anchored in QA pass outcome, open defect penalties (`-8` per open minor, `-18` per open critical), `deep_qa_audit` execution, and Technical competencies.
5. **AI Execution Efficiency (15%)** — anchored in `ai` competencies (`comp_ai_foundations`, `comp_ai_models`), context focus discipline, and model tier fit.

### 3.2 Competency-Grounded Quality Ceilings & Anti-Star-Inflation Rules
Each dimension has an execution ceiling determined by real acquired & applied competencies in that domain:
- **0 relevant lessons in track (Basic)**: Dimension ceiling `71–74` (functional, honest MVP quality).
- **1 relevant lesson completed (Intermediate)**: Dimension ceiling `84–86` (solid 4★ craftsmanship).
- **2 relevant lessons completed (Advanced)**: Dimension ceiling `93–95` (near-5★ excellence).
- **Advanced + Practical Application (`practicalApplications >= 1`) + Clean QA (0 open defects)**: Dimension ceiling `98–100` (true 5★ mastery).

**Consequences (Validating Anti-Star-Inflation & V1→V2→V3 Progression):**
- **No Academy lessons completed (Basic V1.0)**: Weighted quality lands around `64–73/100` → Customer Experience dimensions around `2.9–3.4 / 5.0` → **~3.0★–3.4★** realistic functioning first product.
- **Unrelated lesson only (e.g., Business only)**: Does **not** raise Design/Technical/Product dimension ceilings; product quality & technical/UX ratings stay at basic tier (Business helps monetization & marketing conversion, not UI/code quality!).
- **Targeted Design + Technical + Product lessons applied (V2.0 Upgrade or Product 2)**: Quality rises to `80–88/100` → Experience dimensions `3.9–4.3 / 5.0` → **~4.0★–4.4★**.
- **Multi-track Advanced competencies + Practical application + Clean QA + Release Polish (V3.0 Upgrade or Mastered Product 2)**: Quality reaches `91–97/100` → Experience dimensions `4.6–4.9 / 5.0` → **~4.6★–5.0★**.
- **Open defects / skipped QA fixes**: Actively penalize Testing & Reliability and cap ratings below `4.0★` even if lessons were completed!

---

## 4. Contextual Learning Links & First-to-Second Product Coaching

### 4.1 Direct Deep-Linking with Preserved Return Context
Whenever a gated option, upgrade prerequisite, HITL decision, or post-release weakness references an Academy lesson:
1. Clicking **"Learn in Academy"** passes `{ lessonId, conceptId, returnTo: { window, subMode, productId?, projectId? } }` to `App.tsx`.
2. `SkillAcademy` / `AcademyQuizPanel` opens directly on that exact lesson (never a generic Academy root screen).
3. Unsaved Project Setup state and active background projects continue uninterrupted.
4. A compact contextual header bar inside Academy provides **"Return to Project / Product"** immediately (and highlights readiness once the lesson is completed).

### 4.2 Post-Release Product Assessment & Second-Product Progression
After delivering Product 1 (or any version), a concise **Founder Quality & Growth Assessment** card in `ProductsScreen` / `QualityReportView` displays:
- Observed dimension scores (Design, Technical, Product, Reliability, AI Execution).
- **Strongest dimension** (backed by real score).
- **Specific metric-backed weaknesses** (e.g., Design capped at Basic tier, unresolved defects, low UX/navigation rating, basic monetization model).
- **1–3 direct lesson recommendations** (strictly within the 10 playable Demo lessons) with one-click deep-links, guiding the player to learn targeted skills before upgrading to V2.0 or building Product 2 — while keeping the 2-product Demo cap (`DEMO_MAX_LAUNCHED_PRODUCTS = 2`) and ending flow intact.

---

## 5. Strict Demo Edition Scope & Regression Guarantees
- **Demo Boundaries Preserved**: Only `website` and `mobile_app` categories; 2-product Demo cap; 10 curated Demo lessons; 3 playable AI providers; AI Router locked; Stage 0–1 only.
- **Full Game Isolation Preserved**: `src/config/balance.ts`, AI provider billing/quota logic, and Steam identity remain completely untouched.
- **Save Compatibility**: New optional fields on `StudioProject` (`qualityBreakdown`, `appliedCompetencies`) and `ProductRecord` (`qualityBreakdown`) default gracefully on legacy save load with zero destructive migration.
- **15-Locale Localization & Brand Safety**: All new player-facing copy is localized across all 15 supported locales with zero real-world AI brand leaks (`npm run audit:branding -- --check-dist`).
