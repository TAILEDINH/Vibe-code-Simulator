# AI Factory Simulator — Phase 0 Technical Audit & Target Architecture

**Project:** `d:\Vibe code Simulator` (`idle-vibe-code-simulator` v0.1.0)
**Date:** 2026-12-06
**Audit Scope:** Full codebase (`src/engine/*`, `src/data/*`, `src/types/*`, `src/components/*`, `src/scene/*`, `src/i18n/*`) prior to Phase 1 AI Core implementation.

---

## 1. Current System Architecture Overview

- **Tech Stack:** React 19, TypeScript ~5.7, Vite 6.1, Three.js ^0.187 (2.5D Orthographic Isometric studio world), Lucide icons, Vitest 3.
- **State & Simulation Loop:** Immutable Redux-like pure state reducers inside `src/engine/simulation.ts` (2,204 lines) paired with deterministic formulas in `src/engine/formulas.ts` (595 lines) and balance constants in `src/config/balance.ts`.
- **Persistence:** `src/engine/storage.ts` persists `GameState` (`version = 2`) under `localStorage` key `ivcs_life_sim_save_v2`, with legacy migration from `ivcs_prototype_save_v1` and offline daily product revenue calculation.
- **Presentation & World:** Full-screen Three.js 2.5D Isometric Cozy Tech Studio (`src/scene/StudioDiorama.ts`, `src/scene/studioFurniture.ts`) with 6 clickable 3D zones, 4 edge HUD overlays (`TopBar`, `ObjectiveTracker`, `BottomToolbar`, `TimeStatusHud`), and centered floating windows (`GameWindowModal`).
- **Localization:** Dictionary-based `vi` (default) and `en` in `src/i18n/` with compile-time parity (`DeepString<typeof VI_DICT>`).
- **Existing Automated Tests:** 3 suites (9 tests): `formulas.test.ts`, `i18n.test.ts`, and `acceptance.test.ts`.

---

## 2. Honest Technical Audit Table

| System | Current status | Actual implementation | Problems | Required changes |
|---|---|---|---|---|
| **Token accounting** | **Missing** | AI consumption is tracked purely as an abstract float `weeklyQuotaRemaining` ("AI Hours") decremented in `researchIdea`, `workOnProject`, `resolveIncident`, and `shipProductUpdate`. | Zero input/output/cached/cache-write/reasoning token tracking; zero token estimator; zero immutable usage ledger; measurement method is completely absent. | Build `src/core/ai/tokenEstimator.ts` + immutable `UsageRecord[]` ledger with explicit `measurementMethod` (`provider_reported`, `model_tokenizer_exact`, `estimated`, `simulated`), cached subset handling, and atomic reservation reconciliation. |
| **Session quota** | **Missing** | No 5-hour session window or timer exists anywhere in `GameState` or `simulation.ts`. | Players never hit or manage 5-hour rolling session allowances; closing the browser has no timer reconciliation behavior. | Build independent `FiveHourSessionPool` in `src/core/ai/quotaEngine.ts` using injected `Clock` timestamps (`sessionStartedAt`, `sessionResetAt = started + 5h`), wall-clock expiry on load/tick, and zero carry-over. |
| **Weekly quota** | **Partial / Broken** | `weeklyQuotaRemaining` & `weeklyQuotaMax` exist in `GameState`, but are measured in hours and reset only when clicking `End Day` past `dayOfWeek > 7` inside `advanceDay`. | Coupled to in-game day clicks rather than wall-clock Monday `00:00` in player timezone; mixes subscription billing with quota exhaustion; shares single concept with "AI Hours". | Build independent `WeeklyQuotaPool` (`nextResetAt` = next local Monday `00:00:00.000` via IANA timezone & DST-safe `Intl` math) completely decoupled from 5-hour resets and subscription billing. |
| **Model catalog** | **Partial** | `src/data/agents.ts` hard-codes 4 fictional bots (`sparky_basic`, `muse_design`, `sentinel_qa`, `nova_advanced`) combining character persona, role, and model into one object. | Mixes AI Agent personas with underlying Models; lacks provider/developer origins, serving platforms, context window, max output, real capability matrices, lifecycle status, or per-million pricing. | Separate `CoreModelSpec`, `ProviderOrigin`, `ServingPlatform`, and `Agent` definitions in Phase 2 (`src/core/ai/` registry foundation in Phase 1). |
| **Provider system** | **Missing** | No distinction between model developers (OpenAI, Anthropic, Google, DeepSeek, etc.), inference platforms (Bedrock, Vertex, Groq, etc.), aggregators, or AI clients. | Cannot represent shared vs independent provider policies, endpoints, outages, or endpoint compatibility. | Add explicit `providerId` & `servingPlatformId` + shared quota pool references in Phase 1 types; expand full Provider Registry in Phase 2. |
| **Accounts** | **Partial** | `GameState` has a single scalar `aiPlanId: 'none' \| 'starter' \| 'pro' \| 'studio'` in `src/data/aiPlans.ts`. | Single account only; no account states (`active`, `expired`, `rate_limited`, `suspended`), spending budget caps, or shared organization pool enforcement. | Add `AiAccountState` & multi-pool account bindings in `AiCoreState` (Phase 1), followed by full multi-account UI & switching in Phase 2 / Phase 6. |
| **Router** | **Missing** | Player picks one static `selectedAgentId` on `ActivePersonalProject` inside `DevWorkspace.tsx`. | No unified router layer, aliases, routing strategies (cost, task, round-robin, weighted, fallback), provider health, or routing decision logs. | Implement `RouterEngine` in Phase 6 cleanly layered atop `RequestValidator` + `RequestExecutor` from Phase 1. |
| **Prompt engineering** | **Broken / Minimal** | `prepareProjectSpec(state, 'prompt')` is a single 1-hour boolean toggle (`promptPrepared: true`) giving a flat clarity bonus in `formulas.ts`. | No structured prompt components (Role, Goal, Context, Constraints, Examples, Output format), no iterative testing/revision loop, no token efficiency penalty for bloated prompts. | Build `PromptEngine` (components, quality score, test sandbox, templates, revision history) in Phase 3 atop Phase 1 token estimation & execution pipeline. |
| **Agents** | **Partial** | `AI_AGENTS` in `src/data/agents.ts` acts solely as speed/specialty stat modifiers inside `DevWorkspace` + 3D visual rigs. | Agents are not configurable operational units; no system instructions, tools, knowledge, memory, budgets, iteration caps, or evaluation tests. | Build `AgentWorkshop` (`AgentManager` + `AgentRuntime`) in Phase 4 atop Phase 1/3 modules. |
| **Multi-agent workflows** | **Missing** | Stages progress sequentially (`scope → ui_ux → development → testing_debug → deployment`) driven by manual button clicks using 1 Agent. `src/types/roadmap.ts` has unimplemented interfaces only. | No workflow DAG, dependencies, parallel branches, sub-agents, context handoffs, review gates, or aggregated per-Agent usage from actual records. | Build `WorkflowEngine` & `Orchestrator` (DAG + bounded sub-agents + review gates) in Phase 5, deriving workflow totals strictly from `UsageRecord[]`. |
| **Progression** | **Working (Early Loop)** | 11 guided steps in `objectives.ts` & 4 `studioTier` states (`struggling_indie` → `micro_studio`) in `simulation.ts`. | Stops at solo/micro studio software launches; lacks the full 9-stage AI Factory arc (Poor Student → Multi-Department AI Business) and multi-department operations. | Preserve early indie survival & product loop while extending into Prompt Engineer, Agent Builder, Workflow Designer, Router Operator, and Multi-Department Factory (Phases 3–7). |
| **Save/load** | **Working (needs v3)** | `storage.ts` saves JSON v2 to `localStorage`, migrates v1, and simulates offline product days (`elapsedSec >= 120`). | Does not persist `UsageRecord[]` ledger, active 5-hour session timestamps, weekly local-timezone reset boundaries, pricing snapshots, or active reservations. | Upgrade cleanly to `GAME_VERSION = 3` (`save_v3` / auto-migrate v2 & v1) and run `reconcileAllPools(aiCore, now)` immediately upon hydration. |
| **UI/UX** | **Working (Studio Shell)** | Recently upgraded to full-screen 2.5D Isometric Studio (`100vw × 100vh`) with 4-corner HUD, 6 clickable 3D props, and floating `GameWindowModal`. | `TopBar` and `AiAgentsPanel` currently display abstract `Hạn mức tuần (g/g)` hours rather than real tokens, 5-hour session timers, weekly reset timestamps, or immutable usage ledger rows. | Bind `TopBar` and `AiAgentsPanel` strictly to `state.aiCore` domain selectors (`reconcileAllPools`, `aggregateUsageRecords`, immutable `UsageRecord[]`) without any duplicate math in React components. |

---

## 3. Missing-Feature Inventory (Mapped to Phases 1–8)

1. **AI Core Metering & Quota (Phase 1 — Immediate):** `Clock` abstraction, deterministic `TokenEstimator`, component `CostCalculator` + pricing snapshots, immutable `UsageRecord` ledger, independent `FiveHourSessionPool` & timezone/DST-safe `WeeklyQuotaPool`, 12-step preflight `RequestValidator`, atomic `reserve → execute → reconcile / release` lifecycle.
2. **Model Registry & Accounts (Phase 2):** Multi-provider origins, serving platforms, real researched model families (GPT, Claude, Gemini, DeepSeek, Grok, Mistral, Qwen, Llama, etc.), explicit `unknown`/`not_supported` statuses, multi-account & subscription tier management.
3. **Prompt Engineering (Phase 3):** Multi-part prompt editor, clarity/structure/constraint scoring (penalizing bloated irrelevant context), sandbox testing, iteration comparison, reusable templates.
4. **Agent Workshop (Phase 4):** Configurable Agents (model, instructions, tools, knowledge, memory, budgets, approval gates) + evaluation test runs.
5. **Agentic Workflows & Sub-Agents (Phase 5):** DAG workflow builder, sequential & parallel execution, context handoff, bounded sub-agent delegation, retry & review gates, real per-Agent aggregated usage.
6. **AI Router & Multi-Account Gateway (Phase 6):** Unified endpoint resolution, aliases, task/cost/performance/round-robin/weighted/fallback routing, shared pool enforcement, health monitoring.
7. **AI Factory & Departments (Phase 7):** Department expansion (Software, Marketing, Content, Social, SEO, Data/Research, Support, Operations), recurring B2B contracts, facility scaling.
8. **Polish & Content Depth (Phase 8):** Enhanced animations, audio/visual feedback synced to domain execution, balancing.

---

## 4. Proposed Target Domain Architecture

All AI simulation logic lives in pure TypeScript under `src/core/ai/`, cleanly isolated from React components and browser globals:

```text
src/core/ai/
  clock.ts            # Clock interface, SystemClock, FakeClock, DST/timezone Monday 00:00 calculator
  types.ts            # UsageRecord, PromptPayload, PricingSnapshot, QuotaPools, Validation & Lifecycle types
  tokenEstimator.ts   # Deterministic token estimator + non-double-counting cache/reasoning rules + aggregators
  costCalculator.ts   # Component-based billing engine + unknown pricing guard + pricing snapshot preservation
  quotaEngine.ts      # Independent 5h session pool, weekly pool, RPM/TPM rolling windows, shared pool checks
  requestPipeline.ts  # 12-step preflight validator + atomic reserve -> execute -> reconcile / release + immutable ledger
  defaults.ts         # Data-driven starter plans, quota pool policies, and simulated reference model catalog
  index.ts            # Clean public barrel exports
```

**Single Source of Truth Rule:** React components (`TopBar.tsx`, `AiAgentsPanel.tsx`, etc.) never compute token counts, reset windows, or costs independently — they invoke pure selectors/executors exported from `src/core/ai/` and `src/engine/simulation.ts`.

---

## 5. Data Model Changes & Migration Strategy

- `GameState.version` increments from `2` to `3` (`src/engine/simulation.ts`).
- `GameState` adds `aiCore: AiCoreState` containing:
  - `timeZone: string` (defaults to browser timezone or `'Asia/Ho_Chi_Minh'`, safely normalized)
  - `accounts: Record<string, AiAccountState>`
  - `sessionPools: Record<string, FiveHourSessionPool>`
  - `weeklyPools: Record<string, WeeklyQuotaPool>`
  - `models: Record<string, CoreModelSpec>`
  - `activeReservations: Record<string, ReservationRecord>`
  - `rateEvents: Record<string, RateWindowEvent[]>`
  - `ledger: UsageRecord[]` (newest first, capped safely for storage or preserved cleanly with no duplicate IDs)
  - `recordedRequestIds: string[]`
- **Migration (`v1` / `v2` → `v3` in `src/engine/storage.ts`):**
  - Existing v2 saves retain `money`, `reputation`, `calendar`, `skills`, `activeProject`, `publishedProducts`, `ownedUpgrades`, `completedCourseIds`, `aiPlanId`, and `activityLog`.
  - Any missing `aiCore` triggers `createDefaultAiCoreState(now)` synchronized to `parsed.aiPlanId` (`syncAccountWithPlan`), then runs `reconcileAllPools(aiCore, now)`.
  - On every v3 load, `reconcileAllPools(aiCore, now)` reconciles any 5-hour or weekly resets that elapsed while the app was closed.

---

## 6. Implementation Dependency Map

1. **Phase 1 (AI Core Foundation)** ← Dependency root for all AI features.
2. **Phase 2 (Model Catalog, Providers & Accounts)** ← Built directly on Phase 1 `CoreModelSpec`, `ModelPricingSnapshot`, `AiAccountState`, and `QuotaPool` primitives.
3. **Phase 3 (Prompt Engineering)** ← Built on Phase 1 `PromptPayload`, `TokenEstimator`, and `executeSimulatedAiRequest`.
4. **Phase 4 (Agent Workshop)** ← Combines Phase 2 Models/Accounts + Phase 3 Prompt Templates + Phase 1 Budgets/Ledger.
5. **Phase 5 (Agentic Workflows & Sub-Agents)** ← Orchestrates Phase 4 Agents and aggregates real Phase 1 `UsageRecord`s.
6. **Phase 6 (AI Router & Gateway)** ← Routes across Phase 2 Accounts/Endpoints while enforcing Phase 1 shared pools and limits.
7. **Phase 7–8 (AI Factory Departments, Visual Scaling & Polish)** ← Expands business contracts, 3D rooms, and content over Phases 4–6.

---

## 7. Automated Test Plan (Phase 1 Acceptance Gate)

- `src/core/ai/__tests__/tokenAccounting.test.ts` (Part 20.1): Input/output/cached subset (`12k + 3k = 15k`), reasoning inclusion vs separate flags, tool metadata isolation, deterministic estimator, explicit measurement labels, provider-reported overrides, multi-agent workflow aggregation (`31k + 9k = 40k`), duplicate `requestId` guard, ledger immutability.
- `src/core/ai/__tests__/quotaEngine.test.ts` (Parts 20.2 & 20.3): First request starts 5h window, persisted start/reset timestamps, boundary tests (`reset - 1s`, `=== reset`, `reset + 1s`), offline/closed-app reset, no carry-over, independence between 5h & weekly resets, weekly exhaustion blocking, Monday `00:00` across multiple timezones + DST transitions (`America/New_York`), corrupted timestamp recovery, shared quota pool enforcement across two accounts, save/load round-trip fidelity.
- `src/core/ai/__tests__/costAndValidation.test.ts` (Parts 20.4 & 20.5): Component-based pricing (standard input, cached input, cache-write, output, reasoning, tools), `unknown` pricing status, historical pricing snapshot immutability on price change, RPM, TPM, context window, max output, concurrency, spending budget, account/subscription/model availability rejections, reserve→fail refund, overrun reconciliation.
