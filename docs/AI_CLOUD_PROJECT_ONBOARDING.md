# Vibe Code Simulator Demo — AI Cloud Project Onboarding Report

> **Onboarding Policy:** Read-only repository inspection completed without modifying any existing source files, configurations, balance values, dependencies, or Git history. This file (`docs/AI_CLOUD_PROJECT_ONBOARDING.md`) is the sole new artifact created.

---

## Project Baseline

| Field | Value | Verification Level |
|---|---|---|
| **Repository** | `TAILEDINH/Vibe-Code-Simulator-Demo` (`https://github.com/TAILEDINH/Vibe-Code-Simulator-Demo.git`) | Verified by running command (`git remote -v`) |
| **Clone Path (Workspace)** | `vibe-code-simulator-demo/` | Verified by running command |
| **Default / Checked-Out Branch** | `main` (`origin/HEAD -> origin/main`) — no other branches or tags exist on remote | Verified by running command (`git branch -a`, `git tag -l`) |
| **Latest Commit** | `c048fb980a60ca25272174ea0d832fe4c866de3a` (`2026-12-17 20:44:57 +0700`, `Mr.Panda01`, `"demo steam"`) | Verified by running command (`git log`) |
| **Working Tree Status (Pre-Report)** | Clean (`782` tracked files; `node_modules/` installed via `npm ci` and gitignored) | Verified by running command (`git status`) |
| **Project / Save Version** | App `0.1.0` (`package.json`, `Cargo.toml`, `tauri*.conf.json`), Save Schema `GAME_VERSION = 14` | Verified from source code |
| **Demo App Identity** | `productName: "Vibe Code Simulator Demo"`, `identifier: "com.aifactory.simulator.demo"`, outDir `dist-demo/` | Verified from `src-tauri/tauri.demo.conf.json` & `vite.config.ts` |
| **Full Game App Identity** | `productName: "Vibe Code Simulator"`, `identifier: "com.aifactory.simulator"`, outDir `dist/` | Verified from `src-tauri/tauri.conf.json` & `vite.config.ts` |
| **Node / npm Runtime** | Node `v22.24.0`, npm `10.9.9`, Git `2.34.1` (Linux container) | Verified by running command |
| **Rust / Windows Tauri Toolchain** | **Not installed** (`cargo` / `rustc` / MSVC / WebView2 absent in this Linux container) | Verified by running command (`which cargo rustc`) |

---

## 1. Project Overview

**Vibe Code Simulator** is a desktop software-development and AI-business management simulation built with **React 19, TypeScript 5.7, Vite 6, HTML5 2.5D Canvas, and Tauri v2 (Rust)**. Players start in a rented room with limited capital, work part-time shifts, subscribe to simulated AI providers (fixed-quota Subscriptions or Pay-As-You-Go prepaid API accounts), orchestrate multi-stage AI agent pipelines with Human-in-the-Loop (HITL) approval gates, market launched products, study practical microlearning courses in 5 Skill Academies, and design a 2.5D Virtual Studio.

This repository is a standalone GitHub export of the **Demo Edition** branch (`demo/final-edition`, provenance noted in `README.md` as originating from commit `641721a963f51a58a353ccffb5999230afa5b542`). It contains the **shared Full Game + Demo codebase** separated at build/runtime via `VITE_APP_EDITION`, along with offline Academy video/audio/subtitle assets (`public/`, ~60 MB) and Tauri v2 Windows packaging configs (`src-tauri/`). All AI providers, accounts, and models are simulated locally—no external AI API keys are used.

---

## 2. Architecture

### Major Directories & Responsibilities

- **`src/main.tsx` & `src/App.tsx`** — Frontend entry point and root state/UI orchestrator. `main.tsx` hydrates desktop storage via `initDesktopPlatform()`, installs desktop interaction policies, mounts `<AppErrorBoundary><App /></AppErrorBoundary>`, reveals the hidden-at-boot Tauri window, and optionally runs `--tauri-audit` mode. `App.tsx` owns live React `GameState`, `stateRef`, the single `gameClockScheduler` subscription, autosave hooks, modal/window routing, and 2.5D canvas switching.
- **`src/engine/`** — Core simulation engine (`simulation.ts`, ~9.5k lines), math/formulas (`formulas.ts`), guided objectives (`objectives.ts`), audio SFX helper (`sound.ts`), persistence/migrations (`storage.ts`), and multi-slot save/export/import manager (`saveManager.ts`).
- **`src/core/`** — Modular pure-TypeScript domain subsystems:
  - `clock/` — Authoritative `GameClock` (`gameClock.ts`) and 1Hz Web Worker/fallback scheduler (`clockScheduler.ts`).
  - `ai/` — Provider & plan registry (`providers.ts`, 13 fictionalized providers), model catalog (`modelCatalog.ts`, `defaults.ts`), accounts & slots (`accountManager.ts`), 5h/weekly quota engine (`quotaEngine.ts`), 12-step preflight & token-streaming pipeline (`requestPipeline.ts`), cost/token estimators (`costCalculator.ts`, `tokenEstimator.ts`), and AI Router (`router.ts`).
  - `projects/` — Multi-stage project orchestrator (`projectOrchestrator.ts`, ~5.6k lines), idea catalog (`ideaCatalog.ts`), dynamic token economy (`tokenEconomy.ts`), and active project selector (`activeProjectSelector.ts`).
  - `products/` & `operations/` — Delivered product registry (`productRegistry.ts`), business funnel & revenue economics (`businessEconomy.ts`, `businessSimulator.ts`, `productStrategy.ts`, `userReviews.ts`), and autonomous post-launch ops (`productOperations.ts`).
  - `finance/` — Canonical financial ledger (`accountingService.ts`).
  - `office/` — Grid-based Virtual Studio room/furniture builder (`officeBuilder.ts`, `officeCatalog.ts`, `semanticRoomEngine.ts`, `officePathfinding.ts`, `factoryHierarchy.ts`, `officeMigration.ts`).
  - `academy/` & `skills/` — 5 Skill Academies (`curricula/*`, `curriculum.ts`, `quizEngine.ts`, `mediaCatalog.ts`, `videoCatalog.ts`, `glossaryVideoCatalog.ts`) and unified Skill XP ledger (`skillProgression.ts`).
  - `demo/` — Demo Edition gating (`demoConfig.ts`), Demo balance overrides (`demoBalance.ts`), authoritative timing tracker (`demoTimingTracker.ts`), and deterministic 5-scenario balance simulator (`demoBalanceSimulator.ts`).
  - `agents/`, `chat/`, `audio/`, `errors/`, `guide/`, `navigation/`, `settings/`, `desktop/` — Sub-agent delegation, company chat, audio manifest, error catalog, walkthroughs, deep links, app settings, and desktop input policies.
- **`src/office25d/`** — Custom HTML5 2.5D isometric Canvas renderers for **Physical Space** (`PhysicalSpaceCanvas25D.tsx`, apartment & neighborhood maps, ambient sim) and **Virtual Studio** (`VirtualOfficeCanvas25D.tsx`, tower map, sprites, camera, elevation).
- **`src/components/`** — UI screens, panels, HUDs, and modals (`MainMenuScreen`, `TopBar`, `BottomToolbar`, `TimeStatusHud`, `WorkScreen`, `StudioProjectsPanel`, `ProjectDevWorkspace`, `ProductsScreen`, `AiAgentsPanel`, `SkillAcademy`, `OfficeBuildToolbar`, `SleepConfirmModal`, `DemoEndingModal`, etc.).
- **`src/platform/`** — Runtime bridge (`index.ts`, `tauriAdapter.ts`, `tauriAudit.ts`, `types.ts`). Hydrates Tauri Rust storage into an in-memory sync cache exposed on `window.desktopStorage`, `window.desktopSaveSlots`, `window.desktopSettings`, and `window.desktopSteam`, backed by a serialized async IPC write queue with close-request flushing.
- **`src-tauri/`** — Rust Tauri v2 backend:
  - `src/lib.rs` — App bootstrap, single-instance plugin (disabled in isolated/audit runs), 26 IPC commands, Steam callback thread, and 2.5s window-reveal safety fallback.
  - `src/storage.rs` — Atomic `.tmp` → `.bak` → rename JSON writes, 15 MB payload cap, slot-ID path-traversal sanitization, `rfd` native export/import dialogs, and non-destructive legacy Electron save migration (explicitly skipped for `.demo` identifiers).
  - `src/window_ops.rs` — Startup resolution/fullscreen restore, display commands, `app_quit`, and `http`/`https`-restricted `open_external_url`.
  - `src/steam.rs` — Dynamic `libloading` loader for `steam_api64.dll` with safe standalone fallback when absent.
  - `capabilities/default.json` — Least-privilege Tauri v2 window/opener permissions.
- **`src/config/`, `src/data/`, `src/i18n/`, `src/theme/`, `src/types/`** — Tunable balance constants (`balance.ts`), static catalogs (jobs, upgrades, world stages, marketing, ideas), 15-locale offline localization & 23-currency formatting (`locales.ts`, `currency.ts`, `en.ts`, `vi.ts`, `ui.ts`, `locales/*.ts`), design tokens, and shared TypeScript types (`game.ts`).
- **`scripts/`** — Demo command wrapper (`run-demo-cmd.mjs`), branding audit (`audit-branding.mjs`), offline Python media generators, and legacy standalone TS test runners.

---

## 3. Demo Edition Structure

Demo vs. Full Game separation is implemented cleanly without duplicating gameplay logic:

1. **Edition Flag & Build Configs:**
   - Controlled by `VITE_APP_EDITION=demo` (`src/core/demo/demoConfig.ts` → `isDemoEdition()`, plus `setDemoEditionOverrideForTests()` for Vitest).
   - `scripts/run-demo-cmd.mjs` injects `VITE_APP_EDITION=demo` and invokes Vite (`outDir: 'dist-demo'`) or Tauri with `--config src-tauri/tauri.demo.conf.json`.
   - Separate desktop identity: `productName: "Vibe Code Simulator Demo"`, `identifier: "com.aifactory.simulator.demo"` vs. Full Game `com.aifactory.simulator`.
2. **Demo-Only Balance Overrides (`src/core/demo/demoBalance.ts`):**
   - Gated exclusively behind `isDemoEdition()`: starting cash `$55` (Full: `$120`), weekly expenses `$160/wk` (Full: `$235/wk`), marketing reach `1.45x`, early conversion `1.35x`, Demo complexity bands for `prototype` / `website` / `web_app`, and Demo Starter/Pro/PAYG plan prices & quota allowances (`applyDemoPlanOverride`). Full Game constants in `src/config/balance.ts` remain untouched.
3. **Content & Progression Restrictions (`src/core/demo/demoConfig.ts`):**
   - **Categories:** Only `'website'` and `'mobile_app'` are playable; others display `UNAVAILABLE IN DEMO`.
   - **Product & Concurrency Caps:** Maximum **2** launched products (`DEMO_MAX_LAUNCHED_PRODUCTS = 2`) and **1** concurrent active project (`DEMO_MAX_CONCURRENT_PROJECTS = 1`).
   - **AI Providers & Models:** 3 playable providers (`openai` / AetherMind Labs, `anthropic` / Veridian Research, `google` / Solstice AI), 4 teaser-locked providers shown in store (`deepseek`, `xai`, `mistral`, `alibaba_qwen`), remaining 6 reserved for Full Game.
   - **AI Router:** Hard-locked (`unlocked: false, enabled: false`) in Demo, re-enforced on load via `normalizeDemoStateOnLoad` and in `projectOrchestrator.ts`.
   - **Curated Academy:** Exactly **10** lessons allowed (`DEMO_ALLOWED_LESSON_IDS`, 2 per academy) with zero missing prerequisites.
   - **World Stages:** Only `stage_0_rented_room` and `stage_1_improved_workspace` allowed; Stages 2–7 locked.
   - **Guided Objectives:** Dedicated 6-step Demo objective flow (`getDemoObjective` in `src/engine/objectives.ts`).
4. **Demo Completion & Wishlist Flow (`src/components/DemoEndingModal.tsx`):**
   - Triggered when 2 products have launched (`demoState.demoCompleted = true`), showing portfolio recap, Full Game preview, and `WISHLIST ON STEAM` button wired to `VITE_STEAM_STORE_URL` (currently unset; shows a clean inline notice if blank).
5. **Save-Data Isolation:**
   - **Tauri Desktop:** Separate `identifier` (`com.aifactory.simulator.demo`) yields a distinct OS AppData directory, and `src-tauri/src/storage.rs` (`is_demo_identifier`) skips legacy Electron save migration.
   - **Browser / `localStorage`:** `storage.ts` (`getStorageKey`) and `saveManager.ts` (`getSlotStorageKey`) prefix keys with `demo_`. *(Note one minor edge case in `saveManager.ts:334,341` documented in Section 6.)*

---

## 4. Important Game Systems (Source Map)

| System | Primary Authoritative Files |
|---|---|
| **App State & Tick Loop** | `src/App.tsx`, `src/types/game.ts`, `src/engine/simulation.ts` |
| **GameClock & Calendar** | `src/core/clock/gameClock.ts`, `src/core/clock/clockScheduler.ts`, `src/components/TimeStatusHud.tsx`, `src/components/SleepConfirmModal.tsx` |
| **Physical Space (2.5D)** | `src/office25d/PhysicalSpaceCanvas25D.tsx`, `physicalApartmentMap.ts`, `physicalNeighborhoodLayout.ts`, `physicalAmbientSim.ts` |
| **Virtual Studio & Build Studio** | `src/office25d/VirtualOfficeCanvas25D.tsx`, `src/core/office/officeBuilder.ts`, `officeCatalog.ts`, `semanticRoomEngine.ts`, `src/components/OfficeBuildToolbar.tsx`, *(missing `src/components/build/*`)* |
| **AI Providers, Accounts, Quotas & Billing** | `src/core/ai/providers.ts`, `modelCatalog.ts`, `accountManager.ts`, `quotaEngine.ts`, `requestPipeline.ts`, `costCalculator.ts`, `router.ts`, `displayFormat.ts`, `src/components/AiAgentsPanel.tsx` |
| **Product Pipeline, Agents & HITL Gates** | `src/core/projects/projectOrchestrator.ts`, `tokenEconomy.ts`, `ideaCatalog.ts`, `src/core/agents/delegationEngine.ts`, `src/components/StudioProjectsPanel.tsx`, `src/components/ProjectDevWorkspace.tsx` |
| **Products, Marketing & Business Economy** | `src/core/products/productRegistry.ts`, `businessEconomy.ts`, `businessSimulator.ts`, `userReviews.ts`, `src/core/finance/accountingService.ts`, `src/components/ProductsScreen.tsx` |
| **AI Academy & Skills** | `src/core/academy/curriculum.ts`, `curricula/*`, `quizEngine.ts`, `src/core/skills/skillProgression.ts`, `src/components/SkillAcademy.tsx` |
| **Guided Objectives & Walkthroughs** | `src/engine/objectives.ts`, `src/core/guide/walkthroughs.ts`, `src/components/ObjectiveTracker.tsx` |
| **Demo Edition & Playtime Telemetry** | `src/core/demo/demoConfig.ts`, `demoBalance.ts`, `demoTimingTracker.ts`, `demoBalanceSimulator.ts`, `src/components/DemoEndingModal.tsx` |
| **Save System, Slots & Tauri Storage** | `src/engine/storage.ts`, `src/engine/saveManager.ts`, `src/platform/tauriAdapter.ts`, `src-tauri/src/storage.rs` |

---

## 5. Current Development State

### Implemented & Working (Verified in Code + Tests)
- Full Demo vertical slice (part-time jobs, AI subscription & PAYG API accounts, 2-product Website/Mobile App development pipeline with HITL gates, marketing, daily business simulation, curated 10-lesson Academy, 2.5D spaces, Demo Ending/Wishlist modal, 15-locale i18n with independent 23-currency display, multi-slot saves, Tauri v2 + Steam fallback architecture).
- All Demo API PAYG billing/quota fixes, `advanceGameTime` synchronization, Sleep `08:00` date calculation, and deterministic Demo timing/balance tuning are present in source and pass their automated test suites.
- Branding audit (`npm run audit:branding`) passes cleanly across all 13 fictionalized providers.

### Incomplete / Broken on Clean GitHub Clone
- **Missing Build Studio UI Module (`src/components/build/`):** Unanchored `build/` in `.gitignore` (line 7) excluded `src/components/build/` when the repo was committed. Three files imported by `src/App.tsx` and `src/components/OfficeBuildToolbar.tsx` are absent from Git (`BuildStudioInspector`, `BuildItemThumbnail`, `buildStudioConfig`), breaking `npx tsc --noEmit`, `npm run build`, and `npm run build:demo`.
- **Steam Store URL Unconfigured:** `VITE_STEAM_STORE_URL` is blank in `.env.example` (expected until the Steam page is live).
- **Human Playtest Pending:** Per `docs/DEMO_FINAL_BALANCE_REPORT.md`, Demo playtime (`45.6m–67.5m` at `1x`) is verified via deterministic simulation, not a live end-to-end human playthrough.

### Legacy, Duplicated, or Unused Systems
- **Dual Project/Product Lineages:** Legacy personal-project structures (`activeProject`, `publishedProducts`, `DevWorkspace.tsx`, `DevelopmentScreen.tsx`) coexist alongside the primary `studioProjects` / `productRegistry` / `StudioProjectsPanel.tsx` / `ProjectDevWorkspace.tsx` system for backward save compatibility.
- **Unused Dependency:** `three` and `@types/three` remain in `package.json`, though zero files under `src/` import `'three'` (2.5D scenes render via HTML5 Canvas).
- **Dual Test Runners:** Legacy `scripts/run*.ts` scripts sit alongside the active Vitest suite (`src/**/*.test.ts`).
- **Full-Game Subsystems Present in Shared Repo:** `ProductOperationsPanel` (`src/core/operations/`), `AiFactoryHierarchyView`, `CompanyChatDrawer`, and Stages 2–7 remain in the codebase (gated or unreachable in Demo).

---

## 6. Known Issues & Verified Status

| Issue / Area | Verified Status | Evidence |
|---|---|---|
| **1. Clean-Clone TypeScript & Build Failure (`src/components/build/` missing)** | **ACTIVE BLOCKER (New Finding)** | `.gitignore:7` (`build/`) matched `src/components/build/`. Verified via `git check-ignore -v` and `npx tsc --noEmit` (3 `TS2307` missing modules + 22 cascading `TS7006` errors). Must restore the 3 files from local source and anchor `.gitignore` to `/build/`. |
| **2. Demo API PAYG vs. Subscription Quota Separation** | **Verified Fixed** | `isDemoPaygAccount()` in `src/core/ai/requestPipeline.ts` bypasses 5h/weekly token pools for Demo PAYG while enforcing prepaid USD balance, monthly cap, concurrency, and RPM/TPM. Matching logic verified in `quotaEngine.ts`, `accountManager.ts`, and `projectOrchestrator.ts`. `demoApiClockSleep.test.ts` passes `39/39`. |
| **3. GameClock, Fast-Forward (`+1h`/`+2h`/`+5h`), Project Sync & Stale Closures** | **Verified Fixed** | Authoritative `advanceGameTime()` in `src/engine/simulation.ts` uses exact `targetSimEpochMs`; `fastForwardGameSimulation` and `tickGameSimulation` delegate to it. `App.tsx` updates `stateRef.current` synchronously inside `gameClockScheduler.subscribe` and routes fast-forward/sleep via `stateRef.current`. `ProjectDevWorkspace.tsx` `estimateRemainingSimHours` uses `getEffectiveProjectComplexity`. Verified by `gameClock.test.ts` (`6/6`) and `demoApiClockSleep.test.ts` (`39/39`). |
| **4. Sleep Next-`08:00` Transition (Post-Midnight / Month / Year / Leap-Year)** | **Verified Fixed** | Both `advanceDay()` (`simulation.ts:1765`) and `SleepConfirmModal.tsx:28` use `getNextDailyResetMs(simEpochMs, BALANCE.dailyResetHour)` routed through `advanceGameTime(..., 'sleep')`. Verified by `demoApiClockSleep.test.ts` (`39/39`). |
| **5. Demo Playtime & Economy Curve** | **Verified via Deterministic Sim** | `demoBalanceSimulation.test.ts` (`2/2` passed) confirmed all 5 two-product scenarios × 3 speed profiles complete cleanly with `reconciliationDeltaSec === 0`: `45.6m–67.5m` at `1x` (`35.6m–45.2m` mixed, `26.4m–31.4m` aggressive FF), ending cash `$71.35–$102.52`, zero weekly lockouts. Live human playtest remains unverified. |
| **6. Unfiltered Legacy Vitest Failures** | **Active (Pre-Existing)** | Running full `npm test` executed all 42 test files: **32 passed / 10 failed (`231/248` tests passing, `17` failing)** due to pre-existing legacy assertions (e.g., `GAME_VERSION` 13 vs 14 in `virtualOfficeAndPerf.test.ts`, renamed pause reason / localized QA error string / updated token band expectations). |
| **7. Browser-Mode `ensureLegacySaveMigrated` Key Prefixing** | **Minor Unfixed Edge Case** | In `src/engine/saveManager.ts:334,341`, if no `demo_` slots exist yet in browser `localStorage`, fallback reads unprefixed `SAVE_STORAGE_KEY` / `LEGACY_SAVE_KEY` instead of `getSlotStorageKey(...)`. Does not affect Tauri desktop builds (isolated AppData directory per `identifier`). |
| **8. Security & Repository Hygiene** | **Clean (Minor Doc Paths)** | **0 real secrets, API keys, `.env`, `.pem`, `.key`, `steam_appid.txt`, or local save files committed.** Only regex hit is a fictional educational snippet (`sk-proj-secret-live-99182` for fictional `AetherMind`) in `src/core/academy/curricula/technicalCurriculum.ts:724`. Minor hygiene note: `docs/GITHUB_WORKSPACE_PREPARATION_REPORT.md` (lines 3, 4, 38, 40) retains developer Windows paths (`d:\...` / `D:/...`), and offline Python video scripts (`scripts/cinematic_engine.py`, `scripts/generate_academy_videos.py`) reference `C:\Windows\Fonts\...`. |

---

## 7. Build and Test Instructions

Run all commands inside `vibe-code-simulator-demo/`:

| Task | Command | Result in This Environment |
|---|---|---|
| **Install dependencies** | `npm ci` | **Passed** (`122` packages installed from `package-lock.json`; tracked files untouched) |
| **Web dev server** | `npm run dev` | Identified from `package.json` (not started; dev servers managed externally) |
| **TypeScript typecheck** | `npx tsc --noEmit` | **Failed (exit 2)** — missing `src/components/build/{BuildStudioInspector,BuildItemThumbnail,buildStudioConfig}` caused by `.gitignore:7:build/` |
| **Demo frontend build (`dist-demo/`)** | `npm run build:demo` | Not executed — runs `tsc -b && vite build`, blocked by the same missing `src/components/build/` files |
| **Full Game frontend build (`dist/`)** | `npm run build` | Supported in `package.json`; blocked by the same missing `src/components/build/` files |
| **Branding audit** | `npm run audit:branding` | **Passed** (`BRANDING AUDIT PASSED`, 13 providers checked) |
| **Demo & Platform Vitest suites** | `npx vitest run src/core/demo/__tests__/demoApiClockSleep.test.ts src/core/demo/__tests__/demoEdition.test.ts src/core/demo/__tests__/demoBalanceSimulation.test.ts src/platform/__tests__/tauriAdapter.test.ts` | **Passed (4/4 files, 50/50 tests)** |
| **Additional Core AI/Clock/Storage suites** | `npx vitest run src/core/ai/__tests__/quotaEngine.test.ts src/core/clock/__tests__/gameClock.test.ts src/core/ai/__tests__/routerAutomaticFailover.test.ts src/core/ai/__tests__/accountAndRouter.test.ts src/core/errors/__tests__/budgetUpgradeAndErrorValidation.test.ts src/core/projects/__tests__/rebalancingAndSimulation.test.ts src/engine/__tests__/desktopStorage.test.ts` | **Passed (7/7 files, 47/47 tests)** |
| **Full Vitest suite** | `npm test` | **Partial (32/42 files passed, 231/248 tests passed; 10 legacy files / 17 assertions failed)** |
| **Rust backend unit tests** | `npm run test:rust` (`cargo test --manifest-path src-tauri/Cargo.toml`) | **Not verified** — `cargo` / `rustc` are not installed in this Linux cloud container |
| **Demo Tauri dev / Windows NSIS build** | `npm run tauri:dev:demo` / `npm run tauri:build:demo` | **Not verified** — requires Windows x64 + Rust MSVC + WebView2 (unavailable in Linux AI Cloud) |
| **Full Game Tauri build** | `npm run tauri:build` / `npm run dist:win` | **Not verified** — requires Windows x64 + Rust MSVC + WebView2 |

**Optional Environment Variables (`.env.example`):** `VITE_APP_EDITION` (`demo` or `full`), `VITE_STEAM_STORE_URL`, `VIBE_CODE_USER_DATA_DIR`, `VIBE_CODE_ELECTRON_MIGRATION_SOURCE`.

---

## 8. Important Constraints

1. **Full Game Isolation:** Never alter Full Game constants in `src/config/balance.ts`, Full Game AI pool rules, or Full Game progression when tuning the Demo. Gate all Demo-specific overrides strictly behind `isDemoEdition()` in `src/core/demo/` and verify `rebalancingAndSimulation.test.ts` + `demoEdition.test.ts` stay green.
2. **Fictional Branding Discipline:** Never expose real-world AI company/model names (`OpenAI`, `Anthropic`, `Gemini`, `Claude`, `GPT`, `DeepSeek`, etc.) or the legacy title (`AI Factory Simulator`) in player-facing UI, copy, or assets. Internal keys (`openai`, `com.aifactory.simulator`, `save_v2.json`) are intentionally preserved for save compatibility—always format display strings via `src/core/ai/displayFormat.ts` and validate with `npm run audit:branding`.
3. **Single Authoritative GameClock:** All time progression (`tick`, fast-forward, Sleep) must flow through `advanceGameTime()` in `src/engine/simulation.ts`, and all quota clocks use `simEpochMs` (never real wall-clock drift across save reloads). Avoid capturing stale React `state` inside callbacks—read `stateRef.current` in `App.tsx`.
4. **Atomic Save Compatibility (`GAME_VERSION = 14`):** Preserve non-destructive v2..v14 migrations in `src/engine/storage.ts`, backup rotation in `src-tauri/src/storage.rs`, and `.demo` AppData isolation.
5. **Do Not Casually Rewrite Large Orchestrators:** `src/engine/simulation.ts` (~9.5k lines), `src/core/projects/projectOrchestrator.ts` (~5.6k lines), `src/core/ai/accountManager.ts` (~2.3k lines), and `src/App.tsx` (~3.1k lines) encode extensive invariants tested across dozens of suites—make surgical, test-backed edits.

---

## 9. Recommended Starting Points

- **Fix Clean-Clone Build Blocker First:** `.gitignore` (line 7: `build/` → `/build/`) + restoring `src/components/build/{BuildStudioInspector.tsx,BuildItemThumbnail.tsx,buildStudioConfig.ts}` (referenced by `src/App.tsx:55` and `src/components/OfficeBuildToolbar.tsx:51,60`).
- **Demo Balance, Caps & Restrictions:** `src/core/demo/demoConfig.ts`, `src/core/demo/demoBalance.ts`, `src/core/demo/demoBalanceSimulator.ts`, and `src/core/demo/__tests__/`.
- **AI Accounts, Quotas & PAYG Billing:** `src/core/ai/requestPipeline.ts` (`isDemoPaygAccount`, `validatePreflight`), `src/core/ai/quotaEngine.ts` (`getAccountQuotaStatus`), `src/core/ai/accountManager.ts`, and `src/core/ai/providers.ts`.
- **GameClock, Fast-Forward & Sleep:** `src/core/clock/gameClock.ts`, `src/engine/simulation.ts` (`advanceGameTime`, `advanceDay`, `sleepAndAdvanceDayAction`), `src/components/SleepConfirmModal.tsx`, and `src/App.tsx` (`handleFastForward`, `handleConfirmSleep`).
- **Project Execution & HITL Gates:** `src/core/projects/projectOrchestrator.ts`, `src/components/StudioProjectsPanel.tsx`, and `src/components/ProjectDevWorkspace.tsx`.
- **Desktop Packaging, Saves & Steam:** `src/platform/tauriAdapter.ts`, `src/engine/saveManager.ts`, `src-tauri/src/storage.rs`, `src-tauri/src/steam.rs`, and `src-tauri/tauri.demo.conf.json`.

---

## 10. Readiness Assessment

- **Verified from Source Code:** Repository layout, Tauri v2 + Rust backend (`lib.rs`, `storage.rs`, `window_ops.rs`, `steam.rs`), platform adapter, Demo Edition flags/overrides/caps/ending modal, AI PAYG pipeline separation, GameClock/fast-forward/Sleep fixes, save schema v14 & isolation logic, branding audit rules, and read-only security/hygiene scan.
- **Verified by Running Commands:** `git clone` / branch / commit / clean status, `npm ci`, `npm run audit:branding` (PASS), 4 Demo/Platform Vitest suites (`50/50` PASS), 7 Core AI/Clock/Storage/Balance Vitest suites (`47/47` PASS), full `npm test` (`32/42` files / `231/248` tests PASS), `npx tsc --noEmit` (FAIL due to missing `src/components/build/*` ignored by `.gitignore:7:build/`), and full relative-import resolution audit across `src/`.
- **Inferred from Architecture:** Runtime UI rendering behavior of 2.5D canvases, modals, audio/video playback, and Steamworks DLL hooks (not interactively launched in a headless Linux browser/desktop session).
- **Not Verified Due to Environment Limitations:** `npm run test:rust` (`cargo test`), `npm run tauri:dev:demo`, `npm run tauri:build:demo`, Windows NSIS installer generation, and live `--tauri-audit` `.exe` execution (require Windows x64 + Rust/Cargo + MSVC + WebView2).
