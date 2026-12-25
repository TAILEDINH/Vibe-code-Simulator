# Vibe Code Simulator — Developer Reference Guide

This guide documents the actual implemented architecture, modules, source-of-truth files, data flows, and build/test workflows of **Vibe Code Simulator**.

---

## A. Architecture Overview

Vibe Code Simulator is a client-side React + TypeScript desktop simulation game packaged with **Tauri v2 + Rust** (Microsoft Edge WebView2 on Windows). All simulation state, AI provider routing, token accounting, and asset loading run deterministically offline.

### Main Entry Points
- **Web / Renderer Entry:** [index.html](file:///d:/Vibe%20code%20Simulator/index.html) → [src/main.tsx](file:///d:/Vibe%20code%20Simulator/src/main.tsx) → [src/App.tsx](file:///d:/Vibe%20code%20Simulator/src/App.tsx)
- **Tauri Rust Backend:** [src-tauri/src/lib.rs](file:///d:/Vibe%20code%20Simulator/src-tauri/src/lib.rs) ([storage.rs](file:///d:/Vibe%20code%20Simulator/src-tauri/src/storage.rs), [window_ops.rs](file:///d:/Vibe%20code%20Simulator/src-tauri/src/window_ops.rs), [steam.rs](file:///d:/Vibe%20code%20Simulator/src-tauri/src/steam.rs))
- **Platform Bridge Adapter:** [src/platform/tauriAdapter.ts](file:///d:/Vibe%20code%20Simulator/src/platform/tauriAdapter.ts) & [src/platform/index.ts](file:///d:/Vibe%20code%20Simulator/src/platform/index.ts) (hydrates storage cache before React mount and exposes `window.desktopStorage`, `window.desktopSaveSlots`, `window.desktopSettings`, `window.desktopInfo`, and `window.desktopSteam`)

### High-Level Layering
1. **UI Layer (`src/components/`, `src/theme/`, `src/i18n/`):** 59 React `.tsx` components, CSS design tokens (`Light Mode` + `Dark Mode`), and bilingual `EN`/`VI` dictionaries.
2. **2.5D World Layer (`src/office25d/`):** Custom HTML5 2D Canvas isometric engine for both **Physical Space** (`PhysicalSpaceCanvas25D.tsx`) and **Virtual Studio / Build Studio** (`VirtualOfficeCanvas25D.tsx`).
3. **Simulation & Engine Layer (`src/engine/`):** Authoritative tick orchestration (`simulation.ts`), guided objectives (`objectives.ts`), state hydration/migration (`storage.ts`), and multi-slot persistence (`saveManager.ts`).
4. **Domain Core Layer (`src/core/`):** Pure TypeScript domain engines (`ai`, `academy`, `agents`, `chat`, `clock`, `errors`, `finance`, `guide`, `office`, `operations`, `products`, `projects`, `skills`, etc.).
5. **Static Data & Config (`src/config/balance.ts`, `src/data/`):** Tunable economy constants, jobs, upgrades, world stages, and course definitions.

---

## B. Feature & System Map

### 1. Game Clock & Scheduler (`src/core/clock/`)
- Single authoritative simulation clock (`GameClockState`, `simEpochMs`, timezone `Asia/Ho_Chi_Minh`, `08:00`–`24:00` active day window).
- Drives daily/weekly quota resets, subscription renewals, project ticks, marketing campaigns, and ambient simulation without competing `setInterval` clocks.

### 2. Player Progression & Skill XP (`src/core/skills/`)
- Five core skills (`design`, `technical`, `product`, `business`, `ai`) tracked in `SkillState` + `skillLedger` (`reconcileSkillProgressionOnLoad`).
- XP is earned from practical gameplay actions (building projects, fixing defects, shipping products) and Academy lesson completions, granting cumulative gameplay modifiers (`computeAcademyGameplayModifiers`).

### 3. Fictional AI Providers, Accounts, Plans, Models & Quotas (`src/core/ai/`)
- **Separation of Identity:** Internal technical keys (`providerId` like `'openai'`, `model.id` like `'openai/gpt-5'`, `planId` like `'openai_pro'`) are preserved for save compatibility and routing, while player-facing identities are resolved through `PROVIDER_REGISTRY`, `MODEL_DEVELOPERS`, `SERVING_PLATFORMS`, `EXTENDED_CATALOG_MODELS`, and `displayFormat.ts` (`getProviderDisplayName`, `getModelDisplayName`, `getPlanDisplayName`, `getAccountDisplayName`).
- **13 Selectable Providers, 14 Developers, 19 Serving Platforms, 22 Plans, 74 Models:** Covers fixed monthly subscriptions (5-hour rolling session pools + Monday `00:00` weekly pools) and prepaid pay-as-you-go API accounts (credit balance + monthly spending cap + optional auto-recharge).
- **AI Router (`router.ts`):** Supports `manual`, `priority`, `quota_aware`, `round_robin`, `cost_aware`, `task_based`, `same_provider_first`, and `fallback` policies with per-decision audit logs.

### 4. Token Accounting & Cost Calculation (`src/core/ai/`)
- `tokenEstimator.ts`, `costCalculator.ts`, and `requestPipeline.ts` compute input, cached input, output, and tool-definition tokens, reserve quota before execution, settle actual usage on completion, and record `UsageRecord` entries into `aiCore.ledger`.

### 5. AI Agents & 10-Stage Project Lifecycle (`src/core/projects/`, `src/core/agents/`)
- Projects progress through 10 structured stages (`ProjectStage`) with specialized agent roles (`planner`, `researcher`, `designer`, `architect`, `coder`, `qa`, `reviewer`), sub-agent delegation (`delegationEngine.ts`, `toolRegistry.ts`), human-in-the-loop approval gates, defect generation/fixing, and pause/resume on quota or credit exhaustion.

### 6. Physical Space (`src/office25d/`, `src/data/worldProgression.ts`)
- 7 progressive physical stages (`stage_0_rented_room` through `stage_7_ai_factory_campus`) rendered on a 2.5D isometric neighborhood (`physicalApartmentMap.ts`, `physicalNeighborhoodRenderer.ts`) with pedestrian & vehicle simulation (`physicalAmbientSim.ts`).

### 7. Virtual Studio & Build Studio (`src/core/office/`, `src/office25d/`)
- **3-Level Hierarchy (`factoryHierarchy.ts`):** Level 1 Organization Root → Level 2 Industry Divisions → Level 3 per-product 2.5D Product Studios.
- **Build Studio (`officeBuilder.ts`, `officeCatalog.ts`, `semanticRoomEngine.ts`):** 32×32 isometric grid supporting room drawing, walls/doors/windows, floor materials, 4-direction furniture placement, semantic room validation, and robot employee assignment (`agentWorkplaceMapper.ts`).

### 8. Products, Business Strategy Simulator & Autonomous Operations (`src/core/products/`, `src/core/operations/`)
- Delivered projects register in `productRegistry.ts` with version history, user cohorts, and generated user reviews (`userReviews.ts`).
- `businessEconomy.ts` and `businessSimulator.ts` model daily active users, conversion, churn, MRR, and side-by-side monetization strategy simulations (Subscription, One-Time Purchase, Advertising, Freemium, SaaS/B2B).
- `productOperations.ts` runs post-launch operational teams (`ops_manager`, `growth_marketer`, `support_specialist`, `qa_monitor`) with configurable autonomy and daily/monthly caps.

### 9. Company Group Chat (`src/core/chat/`)
- Per-product chat groups (`companyChatEngine.ts`, `agentDirectory.ts`) surface agent handoffs, blockers, approval prompts, and proposals, and allow the player to issue natural-language CEO directives.

### 10. Finance Center & Ledger (`src/core/finance/`)
- `accountingService.ts` records double-checked financial events (`recordCanonicalFinancialEvent`) separating actual cash inflows/outflows from MRR and prepaid API usage memos.

### 11. Five Practical Skill Academies (`src/core/academy/`)
- 5 tracks (`design`, `technical`, `product`, `business`, `ai`), 42 modules (`curriculum.ts` + `curricula/*.ts`), `quizEngine.ts`, 6 interactive labs (`InteractiveAiLabs.tsx`), and 15 offline MP4 explainer videos (`videoCatalog.ts`, `glossaryVideoCatalog.ts`, `public/academy/videos/`).

### 12. Save/Load & Persistence (`src/engine/storage.ts`, `src/engine/saveManager.ts`, `src-tauri/src/storage.rs`)
- Multi-slot atomic saves (`save_v2.json` + `.bak` + FNV-1a checksums) stored in `%APPDATA%\com.aifactory.simulator\saves\` (with `localStorage` fallback in web dev/preview).
- Portable `.aifs.json` export/import via native Win32 dialogs (`rfd::AsyncFileDialog`).
- Automatic non-destructive startup migration in `src-tauri/src/storage.rs` imports legacy Electron saves from `%APPDATA%\Vibe Code Simulator` or `%APPDATA%\AI Factory Simulator` on first Tauri launch (with `.electron_migration_v1.json` marker and backup snapshot), and `storage.ts` / `accountManager.ts` sanitize legacy brand/model strings on load.

---

## C. Source-of-Truth File Reference

| System | Core Logic / Engine | Data / Config | Primary UI |
| :--- | :--- | :--- | :--- |
| **App & Simulation Loop** | [simulation.ts](file:///d:/Vibe%20code%20Simulator/src/engine/simulation.ts), [objectives.ts](file:///d:/Vibe%20code%20Simulator/src/engine/objectives.ts) | [balance.ts](file:///d:/Vibe%20code%20Simulator/src/config/balance.ts), [game.ts](file:///d:/Vibe%20code%20Simulator/src/types/game.ts) | [App.tsx](file:///d:/Vibe%20code%20Simulator/src/App.tsx), [TopBar.tsx](file:///d:/Vibe%20code%20Simulator/src/components/TopBar.tsx) |
| **GameClock** | [gameClock.ts](file:///d:/Vibe%20code%20Simulator/src/core/clock/gameClock.ts), [clockScheduler.ts](file:///d:/Vibe%20code%20Simulator/src/core/clock/clockScheduler.ts) | — | [BottomToolbar.tsx](file:///d:/Vibe%20code%20Simulator/src/components/BottomToolbar.tsx) |
| **AI Providers & Models** | [providers.ts](file:///d:/Vibe%20code%20Simulator/src/core/ai/providers.ts), [modelCatalog.ts](file:///d:/Vibe%20code%20Simulator/src/core/ai/modelCatalog.ts), [displayFormat.ts](file:///d:/Vibe%20code%20Simulator/src/core/ai/displayFormat.ts) | [aiPlans.ts](file:///d:/Vibe%20code%20Simulator/src/data/aiPlans.ts) | [AiAgentsPanel.tsx](file:///d:/Vibe%20code%20Simulator/src/components/AiAgentsPanel.tsx), [ProviderEmblem.tsx](file:///d:/Vibe%20code%20Simulator/src/components/visuals/ProviderEmblem.tsx) |
| **Quotas, Billing & Router** | [quotaEngine.ts](file:///d:/Vibe%20code%20Simulator/src/core/ai/quotaEngine.ts), [accountManager.ts](file:///d:/Vibe%20code%20Simulator/src/core/ai/accountManager.ts), [router.ts](file:///d:/Vibe%20code%20Simulator/src/core/ai/router.ts) | [types.ts](file:///d:/Vibe%20code%20Simulator/src/core/ai/types.ts) | [CompactAiSelectionBar.tsx](file:///d:/Vibe%20code%20Simulator/src/components/CompactAiSelectionBar.tsx), [RouterNetworkDiagram.tsx](file:///d:/Vibe%20code%20Simulator/src/components/visuals/RouterNetworkDiagram.tsx) |
| **Token & Cost Accounting** | [tokenEstimator.ts](file:///d:/Vibe%20code%20Simulator/src/core/ai/tokenEstimator.ts), [costCalculator.ts](file:///d:/Vibe%20code%20Simulator/src/core/ai/costCalculator.ts), [requestPipeline.ts](file:///d:/Vibe%20code%20Simulator/src/core/ai/requestPipeline.ts) | — | [ModelSpecCard.tsx](file:///d:/Vibe%20code%20Simulator/src/components/visuals/ModelSpecCard.tsx) |
| **Projects & Agents** | [projectOrchestrator.ts](file:///d:/Vibe%20code%20Simulator/src/core/projects/projectOrchestrator.ts), [tokenEconomy.ts](file:///d:/Vibe%20code%20Simulator/src/core/projects/tokenEconomy.ts), [delegationEngine.ts](file:///d:/Vibe%20code%20Simulator/src/core/agents/delegationEngine.ts) | [ideas.ts](file:///d:/Vibe%20code%20Simulator/src/data/ideas.ts), [agents.ts](file:///d:/Vibe%20code%20Simulator/src/data/agents.ts) | [StudioProjectsPanel.tsx](file:///d:/Vibe%20code%20Simulator/src/components/StudioProjectsPanel.tsx), [ProjectActivityCenter.tsx](file:///d:/Vibe%20code%20Simulator/src/components/ProjectActivityCenter.tsx) |
| **Products & Operations** | [productRegistry.ts](file:///d:/Vibe%20code%20Simulator/src/core/products/productRegistry.ts), [businessSimulator.ts](file:///d:/Vibe%20code%20Simulator/src/core/products/businessSimulator.ts), [productOperations.ts](file:///d:/Vibe%20code%20Simulator/src/core/operations/productOperations.ts) | [marketing.ts](file:///d:/Vibe%20code%20Simulator/src/data/marketing.ts) | [ProductsScreen.tsx](file:///d:/Vibe%20code%20Simulator/src/components/ProductsScreen.tsx), [ProductOperationsPanel.tsx](file:///d:/Vibe%20code%20Simulator/src/components/ProductOperationsPanel.tsx), [BusinessStrategySimulatorPanel.tsx](file:///d:/Vibe%20code%20Simulator/src/components/BusinessStrategySimulatorPanel.tsx) |
| **Company Group Chat** | [companyChatEngine.ts](file:///d:/Vibe%20code%20Simulator/src/core/chat/companyChatEngine.ts), [agentDirectory.ts](file:///d:/Vibe%20code%20Simulator/src/core/chat/agentDirectory.ts) | [chatTypes.ts](file:///d:/Vibe%20code%20Simulator/src/core/chat/chatTypes.ts) | [CompanyChatDrawer.tsx](file:///d:/Vibe%20code%20Simulator/src/components/CompanyChatDrawer.tsx) |
| **2.5D World & Build Studio** | [officeBuilder.ts](file:///d:/Vibe%20code%20Simulator/src/core/office/officeBuilder.ts), [factoryHierarchy.ts](file:///d:/Vibe%20code%20Simulator/src/core/office/factoryHierarchy.ts), [physicalAmbientSim.ts](file:///d:/Vibe%20code%20Simulator/src/office25d/physicalAmbientSim.ts) | [officeCatalog.ts](file:///d:/Vibe%20code%20Simulator/src/core/office/officeCatalog.ts), [worldProgression.ts](file:///d:/Vibe%20code%20Simulator/src/data/worldProgression.ts) | [PhysicalSpaceCanvas25D.tsx](file:///d:/Vibe%20code%20Simulator/src/office25d/PhysicalSpaceCanvas25D.tsx), [VirtualOfficeCanvas25D.tsx](file:///d:/Vibe%20code%20Simulator/src/office25d/VirtualOfficeCanvas25D.tsx), [OfficeBuildToolbar.tsx](file:///d:/Vibe%20code%20Simulator/src/components/OfficeBuildToolbar.tsx) |
| **Finance & Ledger** | [accountingService.ts](file:///d:/Vibe%20code%20Simulator/src/core/finance/accountingService.ts) | — | [FinancialLedgerModal.tsx](file:///d:/Vibe%20code%20Simulator/src/components/FinancialLedgerModal.tsx) |
| **Academy & Skills** | [curriculum.ts](file:///d:/Vibe%20code%20Simulator/src/core/academy/curriculum.ts), [quizEngine.ts](file:///d:/Vibe%20code%20Simulator/src/core/academy/quizEngine.ts), [skillProgression.ts](file:///d:/Vibe%20code%20Simulator/src/core/skills/skillProgression.ts) | `src/core/academy/curricula/*.ts`, [skills.ts](file:///d:/Vibe%20code%20Simulator/src/data/skills.ts) | [SkillAcademy.tsx](file:///d:/Vibe%20code%20Simulator/src/components/SkillAcademy.tsx), [AcademyVideoPlayer.tsx](file:///d:/Vibe%20code%20Simulator/src/components/AcademyVideoPlayer.tsx) |
| **Persistence & Desktop Runtime** | [storage.ts](file:///d:/Vibe%20code%20Simulator/src/engine/storage.ts), [saveManager.ts](file:///d:/Vibe%20code%20Simulator/src/engine/saveManager.ts) | [storage.rs](file:///d:/Vibe%20code%20Simulator/src-tauri/src/storage.rs), [tauriAdapter.ts](file:///d:/Vibe%20code%20Simulator/src/platform/tauriAdapter.ts) | [SaveManagerModal.tsx](file:///d:/Vibe%20code%20Simulator/src/components/SaveManagerModal.tsx) |
| **Localization & Errors** | [errorCatalog.ts](file:///d:/Vibe%20code%20Simulator/src/core/errors/errorCatalog.ts) | [en.ts](file:///d:/Vibe%20code%20Simulator/src/i18n/en.ts), [vi.ts](file:///d:/Vibe%20code%20Simulator/src/i18n/vi.ts) | [MainMenuScreen.tsx](file:///d:/Vibe%20code%20Simulator/src/components/MainMenuScreen.tsx), [SettingsModal.tsx](file:///d:/Vibe%20code%20Simulator/src/components/SettingsModal.tsx) |

---

## D. Important Data Flows

### 1. Provider → Plan → Account → Quota / Credits → Model → Display
```text
PROVIDER_REGISTRY[providerId]
  └─▶ SUBSCRIPTION_PLAN_REGISTRY[planId] (monthlyPrice, 5h/weekly allowance OR prepaid credits)
        └─▶ AiAccountState (sessionPoolId, weeklyPoolId, budget, allowedModelIds)
              └─▶ CoreModelSpec (id, officialName, displaySlug, contextWindow, pricing, capabilities)
                    └─▶ displayFormat.ts (getProviderDisplayName / getModelDisplayName) ──▶ UI
```

### 2. Project → AI Execution → Token Consumption
```text
ProjectSetupConfig (StudioProjectsPanel)
  └─▶ evaluateProjectPreflight() ──▶ createAndStartStudioProject()
        └─▶ 10-stage loop (projectOrchestrator.ts)
              └─▶ selectAndExecuteRoute() (router.ts)
                    └─▶ reserveRouteForStream() ─▶ finishStreamTurn() ─▶ UsageRecord + aiCore.ledger
```

### 3. Agent Workflow & Academy → Skill Progression
```text
Completed Project Stage / Defect Fix / Academy Quiz Submission
  └─▶ SkillLedgerEvent ──▶ skillProgression.ts (XP curve & level calculation)
        └─▶ computeAcademyGameplayModifiers() (UI, Debug, Scope, Business, AI Prompt bonuses)
```

### 4. Product → Customers → Revenue → Business Reports
```text
Completed Project ──▶ createDeliveredProductRecord() (productRegistry.ts)
  ├─▶ Marketing Campaigns + Churn/Conversion (businessEconomy.ts)
  ├─▶ Daily Revenue & Hosting/Ops Spend ──▶ recordCanonicalFinancialEvent() (accountingService.ts)
  └─▶ BusinessStrategySimulator (businessSimulator.ts) + userReviews.ts ──▶ ProductsScreen
```

### 5. GameState → Save → Load & Legacy Migration
```text
GameState (v14)
  ├─▶ Tauri Desktop: window.desktopStorage / desktopSaveSlots (%APPDATA%\com.aifactory.simulator\saves\*.json + .bak + FNV-1a)
  └─▶ Web: localStorage (ivcs_life_sim_save_v2 + ai_factory_save_index_v1)
        └─▶ Load: parseAndApplyOffline() (storage.ts)
              ├─▶ migrateAndDeduplicateAiCore() + rebrandLegacyAccountDisplayName()
              ├─▶ sanitizeLegacyBrandText() on project/product summaries
              └─▶ reconcileSkillProgressionOnLoad() + normalizeAiFactoryHierarchy()
```

---

## E. Build, Test, and Audit Instructions

### Environment
- **Node.js & npm** (for Vite, TypeScript, Vitest, Tauri CLI)
- **Rust (`x86_64-pc-windows-msvc`) & Visual Studio C++ Build Tools** (for compiling `src-tauri/` and Steamworks FFI)
- **Windows x64** with Microsoft Edge WebView2 Runtime (embedded bootstrapper bundled in NSIS installer)
- *(Optional, media regeneration only)* **Python 3.10+**, `Pillow`, and `imageio-ffmpeg` for `scripts/generate_*.py`

### Commands
```bash
npm install                              # Install dependencies
npm run dev                              # Start Vite dev server (localhost:5173)
npm run tauri:dev                        # Launch Tauri v2 desktop app against Vite dev server
npm run build                            # TypeScript project build + Vite production bundle (dist/)
npm run preview                          # Preview dist/ locally
npm test                                 # Run Vitest suite
npm run test:rust                        # Run Rust storage & Steamworks unit tests
npm run audit:branding                   # Automated check for real-world brand & raw-ID leaks
npm run audit:branding -- --check-dist   # Same check including built dist/ HTML/JSON/VTT assets
npm run tauri:build                      # Build Windows x64 Full Game EXE & NSIS Setup
npm run build:demo                       # Build Demo Edition frontend (dist-demo/)
npm run tauri:build:demo                 # Build Windows x64 Demo Edition EXE & NSIS Setup
```

### Windows Release Output
- **Full Game (`migration/tauri-v2`):** `release/Vibe-Code-Simulator-Tauri-Windows/` (`steam-depot/Vibe Code Simulator.exe` and `Vibe-Code-Simulator-Tauri-Setup.exe`, identifier `com.aifactory.simulator`).
- **Demo Edition (`demo/final-edition`):** `release/Vibe-Code-Simulator-Demo-Windows/` (`steam-depot/Vibe Code Simulator Demo.exe` and `Vibe-Code-Simulator-Demo-Setup.exe`, identifier `com.aifactory.simulator.demo`, `VITE_APP_EDITION=demo`, `src-tauri/tauri.demo.conf.json`).
- **Demo Isolation:** `src/core/demo/demoConfig.ts` gates all Demo rules, `storage.ts` / `saveManager.ts` prefix web keys with `demo_`, and `src-tauri/src/storage.rs` skips Electron save auto-migration whenever the identifier ends with `.demo`.

### Known Limitations & Technical Notes
- **Internal IDs vs. Display Names:** Internal technical keys (`openai`, `anthropic`, `openai/gpt-5`, `appId: com.aifactory.simulator`, `app://aifactory/`, `save_v2.json`) are intentionally retained internally to preserve backward save compatibility and router behavior; never render raw internal IDs directly in UI components—always use `displayFormat.ts`.
- **Legacy Test Drift:** A subset of older unit tests in `src/i18n/__tests__/` and `src/office25d/__tests__/worldBackdropAlignment.test.ts` (referencing earlier balance numbers or removed `upgrade_sheet_*.jpg` sheets) predate the current rebalanced build and are not updated by documentation tasks.
- **Desktop Aspect Ratio:** UI layout is built for landscape desktop resolutions (`1280×720` to `2560×1440`).
