# Phase 2 Development Roadmap — Idle Vibe Code Simulator

> **Consolidation Status (2026-12-22):** `d:\Vibe code Simulator` (branch `integration/demo-to-full-game`) is now the primary consolidated Full Game baseline, incorporating all verified Demo Edition improvements (dual-time clock, AI billing/overages, financial distress, product iteration loops, 15 locales/multi-currency, visual guide, and Tauri v2 hardening). The standalone Demo repository (`Vibe-Code-Simulator-Demo-GitHub`) is frozen/archived.

This roadmap details the four approved Phase 2 expansions, including data structures (`src/types/roadmap.ts`), engine extension points, dependencies, and implementation order.

---

## System A — Multi-Agent Teams & Workflow Pipelines

**Goal:** Evolve from selecting one solo Agent per contract to orchestrating complementary roles (**Researcher → Designer → Builder → QA Agent**).

- **Types Defined (`src/types/roadmap.ts`):** `WorkflowStage`, `AgentTeamSlot`, `RoleSynergyBonus`, `ReviewGatePolicy`, `TeamPipelineConfig`.
- **Engine Extension Points:**
  - `src/engine/formulas.ts`: Extend `evaluateProductQuality()` to aggregate `AgentTeamSlot[]` across stages instead of a single `AIAgentDef`, adding `RoleSynergyBonus` modifiers (e.g., `Researcher + Designer` boosts `marketFit` & `userExperience`; `Builder + QA` boosts `stability` while managing `speedMultiplier`).
  - `src/engine/simulation.ts`: Replace scalar `progress` stages with explicit `WorkflowStage` transitions gated by `ReviewGatePolicy` (manual approval checkpoints or automated rework controlled by `skills.ai`).
- **3D Studio Integration:** Render all assigned team agents simultaneously at their respective zones (Researcher & Designer at Co-Working Pod, Builder at Main Desk, QA at QA Bench).
- **Dependencies:** Requires adding selectable `researcher` agents to `src/data/agents.ts` and a team-slot selector in `DevWorkspace.tsx`.

---

## System B — Sub-Skill Specialization & Certifications

**Goal:** Give mid-game players meaningful specialization paths beyond the `0–100` domain meters, unlocking high-stakes SaaS and Enterprise contracts.

- **Types Defined (`src/types/roadmap.ts`):** `SubSkillProgress`, `CertificationDef`, `EarnedCertification`.
- **Engine Extension Points:**
  - `src/types/game.ts` / `src/engine/simulation.ts`: Attach `subSkills: Record<string, SubSkillProgress>` and `certifications: EarnedCertification[]` to `GameState` (version 2 migration in `src/engine/storage.ts`).
  - `src/data/projects.ts`: Gate new `saas_platform` and `enterprise_suite` contract categories behind `EarnedCertification` checks (e.g., *QA Reliability Cert* requiring Technical ≥ 40 + shipping ≥ 2 products with Stability ≥ 72).
- **Dependencies:** Builds cleanly on existing `completedProjects` history and `SkillAcademy.tsx` domain tabs.

---

## System C — Live Product Updates & Dynamic Market Trends

**Goal:** Turn published products from static passive-income generators into living assets that respond to market shifts and deliberate updates.

- **Types Defined (`src/types/roadmap.ts`):** `ProductReleaseVersion`, `ProductUpdatePlan`, `CategoryMarketTrend`, `MarketCycleState`.
- **Engine Extension Points:**
  - `src/engine/simulation.ts`: Add a periodic `MarketCycleState` timer shifting `demandMultiplier` (`0.75x–1.35x`) across `landing_page`, `task_app`, `mobile_game`, and `online_store`.
  - `src/engine/formulas.ts`: Feed `CategoryMarketTrend.demandMultiplier` into `computeProductEconomics()`, and add `startProductUpdate(productId, 'patch_update' | 'major_redesign')` with cost, duration, upside, and QA-mitigated regression risk.
- **Dependencies:** Depends on the Phase 1 `PublishedProduct` lifecycle (`PortfolioView.tsx`) and `DevWorkspace.tsx` build pipeline.

---

## System D — Startup & Scale-Up Room Expansion

**Goal:** Visually expand the 2.5D isometric diorama from a single cozy studio into a multi-room startup headquarters with parallel contract execution.

- **Types Defined (`src/types/roadmap.ts`):** `StudioRoomId` (`qa_room`, `server_room`, `marketing_office`, `research_lab`, `design_studio`), `StudioRoomBlueprint`, `MultiRoomStudioState`.
- **Engine & Scene Extension Points:**
  - `src/scene/studioFurniture.ts`: Expand beyond the existing `microStudio` wing and front blueprint pad by snapping pre-authored `StudioRoomBlueprint` room modules onto `gridAnchor` coordinates around the main 8×8m plinth.
  - `src/engine/simulation.ts`: Upgrade `activeProject: ActiveProject | null` to `activeProjects: ActiveProject[]` capped by `MultiRoomStudioState.maxConcurrentProjects`.
- **Dependencies:** Requires **System A** (enough agent roles to staff multiple rooms) and **System B** (higher-tier SaaS/Enterprise contracts to fund room leases).

---

## Recommended Phase 2 Implementation Sequence

1. **Milestone 2.1 — Dynamic Market Trends & Product Updates (System C):** Highest immediate replayability on top of the existing Portfolio loop.
2. **Milestone 2.2 — Sub-Skill Specialization & Certifications (System B):** Deepens Skill Academy and unlocks SaaS/Enterprise contracts.
3. **Milestone 2.3 — Multi-Agent Teams & Pipelines (System A):** Unlocks full 4-role studio teamwork in both mechanics and the 3D diorama.
4. **Milestone 2.4 — Multi-Room Startup Expansion (System D):** Ties together parallel builds, multi-agent staffing, and isometric architectural growth.
