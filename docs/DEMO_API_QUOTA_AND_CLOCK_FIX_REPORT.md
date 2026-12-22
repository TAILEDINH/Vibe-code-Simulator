# Vibe Code Simulator — Demo Edition: API PAYG Quota, GameClock Synchronization & Sleep Fix Report

**Branch:** `demo/final-edition`  
**Date:** 2026-12-17  
**Scope:** Demo Edition API Pay-As-You-Go billing/quota separation (gated via `isDemoEdition()`), authoritative `advanceGameTime` synchronization & React closure fixes, and Sleep next-`08:00` date calculation fix. Full Game balance, saves, and existing behavior remain preserved.

---

## Section A — API Account Diagnosis

### Root Causes Identified
1. **Unconditional 5-Hour & Weekly Pool Checks in `src/core/ai/requestPipeline.ts`:**
   - `validatePreflight` unconditionally checked `sessionPool.remainingTokens < usage.totalTokens` (`session_quota_exhausted`) and `weeklyPool.remainingTokens < usage.totalTokens` (`weekly_quota_exhausted`) before evaluating Pay-As-You-Go (`pay_as_you_go_api`) prepaid credits.
   - `reserveRequest`, `completeReservation`, `releaseReservation`, `advanceStreamTurnConsumption`, and `abortActiveStream` unconditionally reserved, settled, and released tokens against `sessionPools` and `weeklyPools` for PAYG accounts, causing API accounts to hit 5-hour / weekly exhaustion blocks even with sufficient USD balance.
2. **Quota Engine & Canonical Account Status (`src/core/ai/quotaEngine.ts` & `src/core/ai/accountManager.ts`):**
   - `getAccountQuotaStatus` computed `isExhausted = fiveHour.quotaRemaining <= 0 || weekly.quotaRemaining <= 0` for all accounts regardless of billing model.
   - `getAccountCanonicalStatus` and `diagnoseSubscriptionQuota` computed `sessExhausted` / `wkExhausted` and emitted `session_quota_exhausted` / `weekly_quota_exhausted` blockers even when `isPaygApi === true`.
3. **Project Orchestrator (`src/core/projects/projectOrchestrator.ts`):**
   - `evaluateProjectPreflight` recorded `weekly_quota_insufficient` and `session_quota_insufficient` errors for PAYG accounts.
   - `switchProjectAccount` rejected switching to a funded PAYG account when its unused underlying pools were 0 before checking `prepaidCreditBalanceUsd`.
   - `progressActiveProjectTokenStreams` fell back to `'session_quota_exhausted'` when `res.rejectionReason` was absent.
4. **UI Presentation (`src/components/StudioProjectsPanel.tsx` & `src/components/AiAgentsPanel.tsx`):**
   - Both panels rendered 5-hour and weekly `<QuotaReservoir>` token bars and `Paused — Quota Exhausted` labels for Demo PAYG accounts, and `StudioProjectsPanel` gated `isEligibleNow` on `live5hRemaining >= requiredTokens`.

### Fixes Implemented (Demo-Isolated via `isDemoEdition()`)
- Added `isDemoPaygAccount(core, account)` in `src/core/ai/requestPipeline.ts`. When `true`, `validatePreflight`, `reserveRequest`, `completeReservation`, `releaseReservation`, `advanceStreamTurnConsumption`, and `abortActiveStream` bypass 5-hour/weekly token pools (`reservedSessionTokens: 0`, `reservedWeeklyTokens: 0`, `quotaDeduction: 0`, `quotaPoolIdsCharged: []`) while continuing to enforce `account_inactive`, `subscription_inactive`, `model_not_permitted_for_account`, `context_window_exceeded`, `max_output_exceeded`, `concurrency_limit_reached`, `rpm_limit_exceeded`, `tpm_limit_exceeded`, `insufficient_prepaid_credits`, and `budget_limit_exceeded`, and deducting exact USD request cost from `prepaidCreditBalanceUsd`.
- Updated `getAccountQuotaStatus` (`src/core/ai/quotaEngine.ts`), `getAccountCanonicalStatus` & `diagnoseSubscriptionQuota` (`src/core/ai/accountManager.ts`), and `evaluateProjectPreflight` / `switchProjectAccount` / `progressActiveProjectTokenStreams` (`src/core/projects/projectOrchestrator.ts`) so Demo PAYG accounts are evaluated by prepaid balance, monthly spending cap, and provider rate/concurrency limits rather than subscription 5h/weekly token pools.
- Updated `StudioProjectsPanel.tsx` and `AiAgentsPanel.tsx` so Demo PAYG accounts display **API Balance**, **Spent**, **Monthly Cap**, and truthful status/pause labels (`Insufficient API Balance` / `Rate Limited`) instead of 5h/weekly `<QuotaReservoir>` bars.
- Subscription accounts continue enforcing 5-hour and weekly token quotas normally, and Full Game (`isDemoEdition() === false`) remains untouched.

---

## Section B — GameClock Diagnosis

### Root Causes Identified
1. **Stale React `state` Closures & 1Hz Tick Race (`src/App.tsx`):**
   - `TimeStatusHud`, `StudioProjectsPanel`, `AiAgentsPanel`, and `SleepConfirmModal` previously read render-captured `state` inside `onFastForward` and `onConfirmSleep` instead of `stateRef.current`.
   - `gameClockScheduler.subscribe` updated state inside `setState((prev) => ...)` without synchronously updating `stateRef.current`, creating a window where rapid `+1h` / `+2h` / `+5h` clicks or Sleep could operate on stale state.
2. **Sub-Chunk Floating-Point Accumulation (`src/engine/simulation.ts`):**
   - `fastForwardGameSimulation` subtracted `chunkMin` from `remainingMin` across multiple boundaries, risking small drift across many intermediate boundaries.
3. **Demo Project ETA Scale Mismatch (`src/components/ProjectDevWorkspace.tsx`):**
   - `estimateRemainingSimHours` read `BALANCE.projectComplexity[tier].stageDurationScale` instead of `getEffectiveProjectComplexity(tier).stageDurationScale`, causing displayed Demo project remaining hours to diverge from actual simulated durations.

### Fixes Implemented
- Exported authoritative `advanceGameTime(state, simulatedMinutes, reason, realNowMs)` in `src/engine/simulation.ts` using exact `targetSimEpochMs = state.gameClock.simEpochMs + Math.round(simulatedMinutes * 60_000)` and delegated `fastForwardGameSimulation` and `tickGameSimulation` to it.
- Synchronized `stateRef.current = res.state` inside `gameClockScheduler.subscribe` and routed all fast-forward and sleep actions in `src/App.tsx` through centralized `handleFastForward` and `handleConfirmSleep` reading `stateRef.current`.
- Updated `estimateRemainingSimHours` in `src/components/ProjectDevWorkspace.tsx` to use `getEffectiveProjectComplexity(tier).stageDurationScale`.
- Verified active scheduled tasks, work shifts, midnight rollovers, `08:00` daily recoveries, quota resets, and streaming project turns advance chronologically without bypassing HITL approval gates or double-processing on subsequent 1Hz ticks.

---

## Section C — Sleep Bug Diagnosis

### Root Cause Identified
- `advanceDay` in `src/engine/simulation.ts` unconditionally computed `curDate.getUTCDate() + 1` at `08:00` and clamped `deltaMin = Math.max(60, ...)`.
- When the player crossed midnight (for example `08/07/2026 00:45`) and clicked Sleep, it skipped July 8 entirely and jumped 31h 15m to `09/07/2026 08:00`. Sleeping at `07:45` would similarly overshoot `08:00` due to the 60-minute floor.
- `SleepConfirmModal.tsx` duplicated the same `curDate.getUTCDate() + 1` logic in its wake-up date preview.

### Fix Implemented
- Updated `advanceDay` (`src/engine/simulation.ts`) and `SleepConfirmModal.tsx` to use `getNextDailyResetMs(simEpochMs, BALANCE.dailyResetHour)` with `deltaMin = Math.max(1, (nextMorning0800Ms - state.gameClock.simEpochMs) / 60_000)` routed through `advanceGameTime(state, deltaMin, 'sleep', now)`.

### Verified Sleep Transition Table
| Current Time | Expected Wake-Up | Verified Result |
|---|---|---|
| `07/07/2026 23:00` | `08/07/2026 08:00` | Pass |
| `08/07/2026 00:45` | `08/07/2026 08:00` | Pass |
| `08/07/2026 01:45` | `08/07/2026 08:00` | Pass |
| `08/07/2026 06:30` | `08/07/2026 08:00` | Pass |
| `08/07/2026 07:45` | `08/07/2026 08:00` | Pass |
| `08/07/2026 07:59` | `08/07/2026 08:00` | Pass |
| `08/07/2026 08:00` | `09/07/2026 08:00` | Pass |
| `08/07/2026 14:00` | `09/07/2026 08:00` | Pass |
| `08/07/2026 23:30` | `09/07/2026 08:00` | Pass |
| `31/07/2026 23:00` (month-end) | `01/08/2026 08:00` | Pass |
| `31/12/2026 23:15` (year-end) | `01/01/2027 08:00` | Pass |
| `28/02/2028 23:00` (leap year) | `29/02/2028 08:00` | Pass |
| `07/07 23:30` + `+2h` -> Sleep | `08/07/2026 08:00` | Pass (single `2026-07-08` recovery) |

---

## Section D — Test Results

| Suite / Command | Result | Scope / Notes |
|---|---|---|
| `npx.cmd tsc --noEmit` | **Pass (0 errors)** | Full TypeScript typecheck after all fixes |
| `src/core/demo/__tests__/demoApiClockSleep.test.ts` | **39 / 39 passed** | 11 API PAYG vs Subscription & Full Game isolation tests, 10 Fast-Forward & Project sync tests, 18 Sleep date/boundary/save-reload tests |
| `src/core/demo/__tests__/demoEdition.test.ts` | **8 / 8 passed** | Demo edition restrictions, 2-product limit, Full Game isolation |
| `src/core/demo/__tests__/demoBalanceSimulation.test.ts` | **2 / 2 passed** | 5 scenarios × 3 speed profiles (`reconciliationDeltaSec === 0`) |
| `src/platform/__tests__/tauriAdapter.test.ts` | **1 / 1 passed** | Tauri adapter verification |
| `src/core/ai/__tests__/quotaEngine.test.ts` | **9 / 9 passed** | Quota engine invariants |
| `src/core/clock/__tests__/gameClock.test.ts` | **6 / 6 passed** | GameClock chronological step tests |
| `src/core/ai/__tests__/routerAutomaticFailover.test.ts` | **8 / 8 passed** | AI Router failover behavior |
| `src/core/ai/__tests__/accountAndRouter.test.ts` | **3 / 3 passed** | Account & router unit checks |
| `src/core/errors/__tests__/budgetUpgradeAndErrorValidation.test.ts` | **13 / 13 passed** | Budget, upgrade & error handling |
| `npm.cmd run test:rust` (`cargo test`) | **5 / 5 passed** | Rust Tauri backend & atomic save storage tests |

*(Note: Running the full unfiltered Vitest suite across all 42 files showed 32 files / 231 tests passing and 10 legacy pre-existing test files with 17 failures unrelated to this task, such as v13->v14 save version expectations and 2.5D sprite manifest assertions.)*

---

## Section E — Build Results

1. **Demo Edition Windows x64 Build (`npm.cmd run tauri:build:demo`):**
   - Portable executable: `release/Vibe-Code-Simulator-Demo-Windows/Vibe Code Simulator Demo.exe` (**73,197,568 bytes**)
   - NSIS installer: `release/Vibe-Code-Simulator-Demo-Windows/Vibe-Code-Simulator-Demo-Setup.exe` (**68,822,107 bytes**)
2. **Live Compiled Demo EXE Audit (`Vibe Code Simulator Demo.exe --tauri-audit=<temp_json>` with isolated `VIBE_CODE_USER_DATA_DIR`):**
   - Exit code: `0` (`ok: true`, `errors: []`)
   - `appEdition`: `"demo"`, `demoBadgeFound`: `true`
   - `desktopInfo`: `{ isTauri: true, runtime: "tauri", platform: "win32", version: "0.1.0" }`
   - Rendering FPS: **60 FPS** across Physical Space (`1366x860`, `16.67 ms` avg), Virtual Studio (`16.67 ms` avg), and Build Studio (`16.66 ms` avg)
   - `mediaOffline`: `{ videoOk: true, videoDuration: 22.434, vttOk: true, audioOk: true }`
   - `storage.hasSaveData`: `true`
   - `demoTiming.summary.reconciliationDeltaSec`: `0` (`8` sim-min in `7.87s` at `1x`)
3. **Full Game Verification:**
   - `npm.cmd run build` (`tsc -b && vite build`): **Pass**
   - `npm.cmd run audit:branding -- --check-dist`: **BRANDING AUDIT PASSED (providers checked: 13, checkDist: true)**
