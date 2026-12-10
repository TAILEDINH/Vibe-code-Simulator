# Technical Audit — Token Economy, Product Delivery & AI Academy

**Date:** 2026-12-07
**Scope:** End-to-end audit prior to Gameplay & Education Rework (`projectOrchestrator.ts`, `tokenEstimator.ts`, `requestPipeline.ts`, `simulation.ts`, `ProductsScreen.tsx`, `SkillAcademy.tsx`).

---

## 1. Root Causes of Unrealistically Low Token Consumption

Inspected `src/core/projects/projectOrchestrator.ts` (lines 614–1330), `src/core/ai/tokenEstimator.ts`, and `src/core/ai/requestPipeline.ts`:

1. **Minimal Non-Context-Aware Payloads (`projectOrchestrator.ts:662–667`):**
   - `executeProjectRequestOnCore` constructed a flat 2-line prompt (`systemInstructions` ~20 words, `userPrompt` ~18 words) with **zero** `developerInstructions`, **zero** `contextDocuments` (specs, design brief, architecture docs, existing source files), **zero** `conversationHistory`, and **zero** `toolDefinitions`. Every AI stage started with amnesia (~55–80 input tokens total).
2. **Negligible Fixed Output Sizes (`projectOrchestrator.ts:906–907`):**
   - Output tokens were hardcoded to `900` (planning/design/QA) or `1,400` (implementation), meaning an entire 6-stage website (`planning -> research -> design -> 3 implementation sub-agents -> QA`) consumed only **~8,800 tokens total** (~0.1% of an 8M weekly quota, allowing ~900 full projects per week on a single account).
3. **Free Revisions (`projectOrchestrator.ts:1217–1309`):**
   - `revise_design`, `refactor_code`, and `final_polish` incremented `revisionCount` and boosted `qualityScore` instantaneously without scheduling any AI request or consuming tokens/quota.
4. **Missing Genuine Architecture & Packaging Stages:**
   - Architecture jumped straight to a passive HITL gate without an Architect request producing architecture artifacts, and Final Delivery had no Packaging/Release request.
5. **Lack of Typed Defects, Regressions & Skill-Linked Rework:**
   - `qa` assigned an integer `openDefects` heuristic without typed defect records, category tracking (visual, responsive, logic, security, accessibility, etc.), QA re-verification after fixes, regression risk, or critical-bug delivery blocking.
   - Player skills (`promptEngineering`, `uiux`, `technical`, `testing`, `architecture`) and Academy mastery did not reduce context bloat, ambiguous rework, defect volume, or regression likelihood.

---

## 2. Broken Connection Between Project Delivery and My Products

Inspected `src/engine/simulation.ts:3235–3293`, `src/types/game.ts:325–425`, and `src/components/ProductsScreen.tsx`:

1. **`submitProjectHumanGateAction` settled cash & reputation only:**
   - Completing a Studio Project at `final_review` set `project.state = 'completed'` inside `state.studioProjects` and awarded `revenueEarned` + `reputation`, but **never registered any Product entity** into `state.publishedProducts` or a canonical Product Registry.
2. **My Products (`ProductsScreen.tsx`) read only `state.publishedProducts`:**
   - Consequently, Studio Projects handed over through `StudioProjectsPanel` never appeared in My Products, lacked `sourceProjectId`, lacked version history (`v1.0.0 -> v1.1.0`), lacked QA summaries/known issues, and could not be reopened for subsequent version cycles.

---

## 3. Passive Learning & Disconnected Assessment (`SkillAcademy.tsx`)

Inspected `src/components/SkillAcademy.tsx` and `src/data/courses.ts`:

1. Courses only charged money/energy/GameClock hours and read static objectives (`Modules Completed`), without testing player comprehension, revealing mistakes with explanations, offering spaced review, or triggering contextual recommendations when the player made real mistakes during development (e.g., bloated context, poor UI hierarchy, recurring bugs).
2. Existing 6 visual labs (`InteractiveAiLabs.tsx`) allowed exploration but were not integrated into an 8-level assessment & mastery curriculum connected to project execution efficiency and UI/UX quality.
