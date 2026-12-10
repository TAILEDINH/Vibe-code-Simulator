# Phase 0 Technical Audit — Game Balance, Clock, Recovery, Token Sync & Revenue

**Date:** 2026-12-07
**Scope:** End-to-end audit prior to Major Game System Rebalancing & Simulation Rework.

---

## Root Causes by Audited Subsystem

1. **Global Token Desynchronization (`src/components/TopBar.tsx:67`)**
   - **Root Cause:** UI synchronization mismatch. `TopBar` called `getAggregateQuotaSummary(state.aiCore)` without passing `quotaNowMs` (`getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs)`). `reconcileAllPools` inside `getAggregateQuotaSummary` defaulted `now` to real-world `Date.now()` (~Dec 2026), which exceeded simulation reset timestamps (`2026-06-01`), falsely showing 100% refilled `150k/150k` & `2M/2M` in the top bar while `StudioProjectsPanel` deducted quota on `simEpochMs`. Furthermore, unrelated accounts were summed together instead of clearly displaying the selected account.
   - **Source of Truth:** `state.aiCore` evaluated strictly at `getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs)`.

2. **Broken Daily Reset & Energy / Work-Hour Recovery (`src/core/clock/gameClock.ts:289`, `src/engine/simulation.ts:2748-2784`)**
   - **Root Cause:** Two compound bugs:
     a) `fastForwardGameSimulation` subtracted `chunkMin / 60` from `calendar.hoursRemaining` during *every* passive simulation tick — meaning leaving time running overnight drained `hoursRemaining` down to `0`!
     b) `stepGameClockChronologically` rolled days over at `00:00` midnight instead of `08:00` workday start, with no per-day idempotency guard (`lastDailyResetDayKey`), causing morning (`08:00–09:00`) gameplay to retain yesterday's exhausted hours/energy or suffer timing drift.
   - **Source of Truth:** `state.gameClock.simEpochMs` daily boundary `08:00` + `calendar.lastDailyResetDayKey`.

3. **Simulation Progresses Too Quickly (`src/core/clock/gameClock.ts:72-77`)**
   - **Root Cause:** `SIM_MINUTES_PER_REAL_SECOND` used `1: 6` (1 sim hour per 10 real sec), `2: 18`, `4: 45`. At `1x`, an entire 150-minute project finished in ~25 real seconds. There was no `0.25x` (`Very Slow+`) or `0.5x` (`Very Slow`) option.
   - **Fix:** Centralize `BALANCE.clockSpeeds` with `0.25x` (`0.75 sim-min/s`), `0.5x` (`1.5 sim-min/s`), `1x` (`3.0 sim-min/s`), `2x` (`8.0 sim-min/s`), `4x` (`24.0 sim-min/s`) and scale project task durations genuinely.

4. **Projects Stay Stuck After Quota Reset (`src/core/projects/projectOrchestrator.ts:1862-1869`)**
   - **Root Cause:** `resumeWaitingProjectsOnQuotaReset` skipped any paused project unless `proj.pauseInfo.waitingForReset === true`, whereas pausing on quota exhaustion initialized `waitingForReset: false`. Projects therefore stalled permanently after quota reset until the player manually clicked "Wait for reset".
   - **Fix:** Distinguish explicit `waitingReason` states (`'quota_reset'`, `'human_approval'`, `'manual_account_selection'`, etc.), default quota exhaustion to automatic `waitingReason: 'quota_reset'` (with manual switch still available), respect Router rules (no unauthorized switching before Router unlock), and track concurrent reservations across waiting projects fairly.

5. **Bottom GameClock Covered by Modals (`src/index.css:373` vs `402`)**
   - **Root Cause:** `.hud-bottom-right` sat at `z-index: 30` underneath `.game-window-backdrop` (`z-index: 45`), obscuring the date, `HH:MM`, speed controls, and pause status whenever any panel opened.

6. **Obsolete Instant Time-Jump "Work with AI (2g)" Mechanics (`DevelopmentScreen.tsx`, `DevWorkspace.tsx`, `WorkScreen.tsx`, `ProductsScreen.tsx`)**
   - **Root Cause:** Legacy `ideas` & `project` views coexisted alongside `StudioProjectsPanel`, offering `Làm việc cùng AI (2g)` / `Tự làm thủ công (2g)` instant 2-hour jumps without real `GameClock` activities or AI Core token accounting. `doJob` and `runMarketingCampaign` also resolved instantaneously rather than scheduling real clock activities.

7. **Token Economy Too Cheap (~102k–266k, ~$0.12–$0.26) (`src/core/projects/tokenEconomy.ts`, `projectOrchestrator.ts`)**
   - **Root Cause:** Each stage only emitted a single small call (or 3/5/7 small implementation calls), lacked dedicated Architecture/DB/Frontend/Backend/Integration/CodeReview/Responsive/Regression/Security waves, and had modest context/output sizes. Fixed subscriptions also billed per-request API cost directly alongside API usage.

8. **Unrealistic Product Revenue (`src/engine/formulas.ts:490`, `simulation.ts:3316`, `productRegistry.ts`)**
   - **Root Cause:** `submitProjectHumanGateAction` paid large lump sums immediately on completion regardless of market traction, and `publishedProducts` used uniform flat `revenuePerActiveUserPerDay: 0.24` without proper monetization models (`advertising`, `subscription`, `one_time`, `saas`, `b2b_service`, `none`), traffic/conversion funnels, churn, marketing uncertainty, or hosting/infra/DB/support expenses.

9. **Lack of Multi-Project Global Monitoring (`App.tsx`)**
   - **Root Cause:** No global **Project Activity Center** existed in the main HUD to track active, approval-blocked, quota-waiting, QA-failed, and completed projects simultaneously across screens.
