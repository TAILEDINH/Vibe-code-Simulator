# Vibe Code Simulator — Demo Playtime & Economy Rebalancing Audit

**Target Playtime Band:** ~60 minutes real-world playtime for a first-time player completing the Demo (evaluation band: **50–70 minutes**, with no 60-minute countdown timer or artificial delays).  
**Branch:** `demo/final-edition` | **Audit Date:** 2026-12-17

> **Final Optimization Update:** The timing reconciliation discrepancy and artificial MVP/Standard stage-scale inflation identified in this initial audit have been resolved in [DEMO_FINAL_BALANCE_REPORT.md](./DEMO_FINAL_BALANCE_REPORT.md) using the authoritative `DemoTimingTracker` model (`reconciliationDeltaSec = 0`) and default `1x` calibration.

---

## A. Baseline (Unmodified Pre-Rebalance State)

### 1. GameClock Implementation
- **Authoritative Speeds (`src/config/balance.ts` `BALANCE.clockSpeeds`):**
  - `0x` (Paused): `0` sim-min / real-sec
  - `0.25x` (Very Slow+): `0.25` sim-min / real-sec (`1 sim hr = 240 real sec`)
  - `0.5x` (Very Slow): `0.50` sim-min / real-sec (`1 sim hr = 120 real sec`)
  - `1x` (Standard / New Game default): `1.00` sim-min / real-sec (`1 sim hr = 60 real sec`)
  - `2x` (Fast): `2.00` sim-min / real-sec (`1 sim hr = 30 real sec`)
  - `4x` (Ultra): `4.00` sim-min / real-sec (`1 sim hr = 15 real sec`)
- **Comment Discrepancy Resolved:** `src/core/clock/gameClock.ts` lines 72–78 previously carried an outdated comment citing `0.75 / 1.5 / 3.0 / 8.0 / 24.0` sim-min/real-sec. Runtime behavior already read `BALANCE.clockSpeeds` (`0.25 / 0.5 / 1.0 / 2.0 / 4.0`); the stale comment was updated to match runtime.
- **Daily Schedule & Fast-Forward:** Day runs `08:00`–`24:00` (`16h` active window), with idempotent daily recovery at `08:00` (`16h` + `100` energy). New work shifts are accepted `06:00`–`22:00`. Players also have `+1h`, `+2h`, `+5h` fast-forward buttons in Studio Projects and sleep-to-`08:00` on the Physical Space bed.

### 2. Baseline Economy, Jobs & Expenses
- **Starting Cash:** `$120` (`BALANCE.startingMoney`), `Reputation: 2`, `Skills: Lv. 10` across all 5 tracks.
- **Weekly Living Expenses:** `$235/week` (`rent: $140`, `food: $55`, `internet: $25`, `equipment: $15`).
- **Early Jobs (`src/data/jobs.ts`):**
  - `job_cafe`: 4h, 22 energy, `$68`
  - `job_courier`: 3h, 18 energy, `$56`
  - `gig_data_entry`: 2h, 12 energy, `$42`
  - `gig_site_maint`: 3h, 16 energy, `$78` (Note: `startWorkShiftAction` checks `requiredReputation`, not `requiredSkills`, so early players can run `gig_site_maint` directly)
  - `gig_ui_graphics`: 2h, 14 energy, `$68`

### 3. Baseline AI Subscriptions, Quotas & Token Costs (3 Demo-Playable Providers)
- **Starter Plans:**
  - `google_starter`: `$38/mo`, `220k/5h`, `2.6M/wk`
  - `openai_starter`: `$45/mo`, `150k/5h`, `2.0M/wk`
  - `anthropic_starter`: `$48/mo`, `150k/5h`, `2.0M/wk`
- **Pro Plans:**
  - `google_pro`: `$95/mo`, `700k/5h`, `8.0M/wk`
  - `openai_pro`: `$115/mo`, `500k/5h`, `8.0M/wk`
  - `anthropic_pro`: `$125/mo`, `900k/5h`, `12.0M/wk`
- **API Pay-As-You-Go:** `$180–$220` prepaid deposit (`google_api_payg`, `openai_api_payg`, `anthropic_api_payg`), far above early cash.

### 4. Baseline Project Durations & Token Consumption
- **Website MVP (`prototype` tier):** `stageDurationScale: 0.75`, `2` impl waves × `3` sub-agents, `5` turns/step → **~1.05M tokens**, `330` active exec sim-min (`5.5` sim hrs).
- **Website Standard (`website` tier):** `stageDurationScale: 1.25`, `3` impl waves × `5` sub-agents, `6` turns/step → **~5.25M–5.30M tokens**, `795–810` active exec sim-min (`~13.3` sim hrs).
- **Mobile App Standard (`web_app` tier):** `stageDurationScale: 1.80`, `4` impl waves × `6` sub-agents, `8` turns/step → **~24.8M–26.0M tokens**, `2,190–2,250` active exec sim-min (`~37` sim hrs).

### 5. Baseline Academy & Business Progression
- **Academy:** 10 curated Demo lessons (2 per track). Each anchor video clip in `src/core/academy/videoCatalog.ts` runs **~21–31 seconds**, plus concept notes and quiz (~2.0 min active time per lesson).
- **Business Loop:** Products launch at `$0/day` and `0` users. Early marketing (`mkt_community` `$0`, `mkt_social` `$12`) + `advanceDay` drives initial traffic and reviews.

### 6. Baseline Simulation Results (Unmodified Engine via `demoBalanceSimulator.ts`)
> **Methodology Note:** All numbers below are **deterministic simulation estimates** from running the real engine (`src/core/demo/demoBalanceSimulator.ts`), NOT human playtest recordings. Active decision time (`~18.8–19.9 min`) is itemized non-overlapping player time (onboarding, job selection, AI store comparison, 2× project setup, 8× HITL gates, marketing/product review, 2× Academy lessons, Demo ending). "Mixed Speed" models typical first-time play (`1x` early / `2x` mid-late / `4x` or `+5h` fast-forward on quota waits).

| Scenario | Completed? | Shifts | AI Plan | Total Tokens | P1 Sim (Exec + Wait) | P2 Sim (Exec + Wait) | Quota Pauses (Weekly) | Total Sim Time | End Cash | Pure 1x Real Est. | Mixed-Speed Real Est. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **A:** Website MVP → Website MVP | Yes | 1 | `google_starter` ($38) | 2,091,136 | 330m + 962m | 330m + 962m | 8 (0 wk) | 93.5h (4d) | $145.70 | **46.1 min** | **38.1 min** |
| **B:** Website Std → Website Std | Yes | 1 | `google_pro` ($95) | 10,554,884 | 810m + 1,757m | 795m + 4,322m | 17 (1 wk) | 181.3h (7d) | $0.00 | **79.2 min** | **60.2 min** |
| **C:** Mobile Std → Mobile Std | **No** (600-step cap) | 1 | `google_pro` ($95) | 38,020,687 | 2,250m + 28,260m | 1,110m + 162,322m | 69 (4 wk) | 3,275.9h (136d) | $0.00 | **876.1 min** | **482.6 min** |
| **D:** Website Std → Mobile Std | Yes | 1 | `google_pro` ($95) | 30,017,066 | 810m + 1,757m | 2,190m + 25,142m | 52 (1 wk) | 551.5h (23d) | $0.00 | **189.2 min** | **132.1 min** |
| **E:** Mobile Std → Website Std | Yes | 1 | `google_pro` ($95) | 31,205,973 | 2,250m + 28,260m | 810m + 1,757m | 55 (3 wk) | 594.8h (25d) | $0.00 | **203.2 min** | **140.4 min** |

**Baseline Root Causes Identified:**
1. **Severe Quota-to-Token Mismatch:** `web_app` (Mobile App Standard) needed ~25M tokens against an `8M/wk` (`700k/5h`) Pro cap, causing **44–47 quota pauses and 1–3 Monday weekly lockouts** per project — crashing Scenario C into a 136-day infinite-wait loop when `$235/wk` rent drained cash to `$0`.
2. **Short/Artificial MVP Run:** Scenario A finished too quickly on mixed speed (`38.1 min`) while still suffering **8** 5-hour quota pauses (`1,924m` waiting vs `660m` building).
3. **Weak Early Cash Cushion vs Rent:** `$235/wk` living expenses bankrupted every Standard/Mobile scenario (`$0` cash) whenever weekly quota resets pushed past Day 7.

---

## B. Revised Balance (Demo-Only Overrides in `src/core/demo/demoBalance.ts`)

All adjustments are strictly gated behind `isDemoEdition()`. **Full Game (`VITE_APP_EDITION=full`) values remain 100% unchanged.**

| Parameter | Original (Full Game) | Revised (Demo-Only) | Why It Changed | Expected Impact on Playtime & Quality |
|---|---|---|---|---|
| `startingMoney` | `$120` | **`$75`** | Encourages 2 meaningful early work shifts before buying Pro (`$85–$105`) instead of 1 shift | Adds ~2–3 min of real early-game work loop; keeps Starter (`$38–$48`) accessible in 1–2 shifts |
| `weeklyExpenses` | `$235/wk` (`140/55/25/15`) | **`$160/wk`** (`95/35/20/10`) | Prevents Demo players from going bankrupt (`$0`) on multi-day builds | Preserves rent pressure without punishing Standard/Mobile exploration |
| `prototype` (MVP) Complexity | `scale 0.75`, `5` turns, `3` sub-agents × `2` waves | **`scale 2.35`**, `4` turns, `3` sub-agents × `2` waves, `contextScale 0.9` | Stretches active building across stages instead of brief bursts interrupted by quota pauses | ~`810` sim-min (`13.5h`) & `~810k` tokens per MVP; eliminates artificial waits |
| `website` (Standard) Complexity | `scale 1.25`, `6` turns, `5` sub-agents × `3` waves | **`scale 2.60`**, `5` turns, `4` sub-agents × `2` waves, `contextScale 1.4` | Keeps all 10 stages & multi-wave sub-agents while cutting token bloat (`5.25M → 2.73M`) | ~`1,125` sim-min (`18.8h`) per Website Standard; smooth pacing without weekly lockout |
| `web_app` (Mobile Std) Complexity | `scale 1.80`, `8` turns, `6` sub-agents × `4` waves | **`scale 2.80`**, `5` turns, `4` sub-agents × `3` waves, `contextScale 1.75` | Fixes the 26M-token / 47-pause bottleneck while keeping Mobile Standard larger than Website Standard | ~`1,440` sim-min (`24h`) & `~5.74M` tokens per Mobile App Standard |
| Starter Plans (`google` / `openai` / `anthropic`) | `$38–$48`, `150k–220k/5h`, `2.0M–2.6M/wk` | **`$38–$48`, `700k–750k/5h`, `7.5M–8.5M/wk`** | Allows 2 MVPs (or Product 1 Standard) without 8–17 forced 5h resets | Keeps quota meaningful without stalling the Demo |
| Pro Plans (`google` / `openai` / `anthropic`) | `$95–$125`, `500k–900k/5h`, `8M–12M/wk` | **`$85–$105`, `2.0M–2.4M/5h`, `20M–22M/wk`** | Funds 2 Standard/Mobile products cleanly with 0–2 natural 5h pauses | Eliminates multi-week Monday deadlocks |
| API PAYG Deposits | `$180–$220` | **`$110–$130`** | Makes PAYG testable inside a 60-min Demo without excessive job grinding | Preserves real per-token $/1M billing |
| Early Business Multipliers | `1.0x` reach / `1.0x` conv | **`1.45x` reach / `1.35x` conv** | Ensures Product 1 shows real users (`16–30`) & initial revenue within 2 days | Gives immediate business feedback before starting Product 2 |

---

## C. Post-Rebalance Scenario Results (A–E)

Verified by `npx.cmd vitest run src/core/demo/__tests__/demoBalanceSimulation.test.ts`:

| Scenario | Completed? | Shifts (Pay) | AI Plan | Total Tokens | P1 (Exec + Wait) | P2 (Exec + Wait) | Quota Pauses (Weekly) | P1 Users / 2d Rev | Sim Time | End Cash | Active Decision | Pure 1x Est. | Mixed-Speed Est. |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **A:** Website MVP × 2 | Yes | 1 (`$78`) | `google_starter` ($38) | 1,619,416 | 810m + 0m | 810m + 0m | 0 (0 wk) | 16 / $0.34 | 85.5h (3d) | $101.44 | 19.9m | **54.1 min** | **40.9 min** |
| **B:** Website Std × 2 | Yes | 2 (`$156`) | `google_pro` ($85) | 5,450,440 | 1,125m + 0m | 1,125m + 0m | 0 (0 wk) | 28 / $0.57 | 90.8h (4d) | $131.53 | 20.4m | **68.1 min** | **50.0 min** |
| **C:** Mobile Std × 2 | Yes | 2 (`$156`) | `google_pro` ($85) | 11,470,782 | 1,440m + 92m | 1,440m + 92m | 4 (0 wk) | 30 / $11.82 | 97.5h (4d) | $140.68 | 20.4m | **79.4 min** | **58.5 min** |
| **D:** Website Std → Mobile Std | Yes | 2 (`$156`) | `google_pro` ($85) | 8,460,611 | 1,125m + 0m | 1,440m + 92m | 2 (0 wk) | 28 / $0.57 | 97.5h (4d) | $131.52 | 20.4m | **73.8 min** | **54.2 min** |
| **E:** Mobile Std → Website Std | Yes | 2 (`$156`) | `google_pro` ($85) | 8,460,611 | 1,440m + 92m | 1,125m + 0m | 2 (0 wk) | 30 / $11.82 | 90.8h (4d) | $140.68 | 20.4m | **73.8 min** | **54.2 min** |

- **Tier Differentiation Preserved:** `MVP (810k tok / 810m)` < `Website Standard (2.73M tok / 1,125m)` < `Mobile App Standard (5.74M tok / 1,440m)`.
- **Zero Soft-Locks:** All 5 scenarios end with `$101–$141` cash, `0` weekly lockouts, `demoCompleted: true`, and visible Product 1 traction.

---

## D. Final Recommendation

**Verdict: Meets the 50–70 minute target band** for standard first-time play across all Standard/Mixed paths (**50.0–58.5 min** at typical mixed `1x`/`2x` speed, and **54.1–68.1 min** at pure `1x` for MVP & Website Standard).

- **What produces shorter sessions (~40–48 min):**
  - Choosing two MVP-scope Websites (`Scenario A`: `40.9 min` mixed / `54.1 min` at `1x`)
  - Keeping `2x` or `4x` speed enabled continuously and using `+2h`/`+5h` fast-forward buttons aggressively
  - Choosing `autonomous` mode (1 HITL gate per project instead of 4) or skipping optional Academy lessons
- **What produces longer sessions (~68–85 min):**
  - Staying on `1x` (`0.5x` is slower) for two Mobile App Standard builds (`Scenario C`: `79.4 min` at `1x`)
  - Completing all 10 curated Academy lessons instead of 2 (~`+12–16 min`)
  - Using `manual` 6-gate supervision or `ambitious` scope

---

## E. Validation

### 1. Automated Checks & Builds (Observed Results)
- `npx.cmd tsc --noEmit`: **Passed** (`0` TypeScript errors).
- `npx.cmd vitest run` (5 targeted suites, **19/19 passed**):
  - `src/core/demo/__tests__/demoBalanceSimulation.test.ts` (2/2 passed: Scenarios A–E + Full Game isolation assertions)
  - `src/core/demo/__tests__/demoEdition.test.ts` (8/8 passed)
  - `src/core/projects/__tests__/rebalancingAndSimulation.test.ts` (6/6 passed: Full Game Phase 14 unchanged)
  - `src/platform/__tests__/tauriAdapter.test.ts` (1/1 passed)
  - `src/engine/__tests__/desktopStorage.test.ts` (2/2 passed)
- `npm.cmd run tauri:build:demo`: **Passed** (`4m 17s`), packaged to `release/Vibe-Code-Simulator-Demo-Windows/steam-depot/Vibe Code Simulator Demo.exe` and `Vibe-Code-Simulator-Demo-Setup.exe` (`65.63 MiB`).
- Full Game independent verification:
  - `npm.cmd run build`: **Passed** (`13.00s`)
  - `npm.cmd run audit:branding -- --check-dist`: **Passed** (13 providers checked, `checkDist: true`)
  - `npm.cmd run test:rust`: **Passed** (`5/5` Rust unit tests)

### 2. Measured Live Packaged `.exe` Audit (vs. Deterministic Simulation Estimates)
- **Live `Vibe Code Simulator Demo.exe --tauri-audit=<report_path>` (isolated `VIBE_CODE_USER_DATA_DIR`):**
  - Exit code: `0`, total launch-to-exit wall-clock time: **`10,147 ms`**
  - `ok: true`, `appEdition: "demo"`, `demoBadgeFound: true`, `errors: []`
  - Frame pacing: `60 FPS` across Physical Space (`16.67 ms` avg), Virtual Studio (`16.66 ms` avg), and Build Studio (`16.67 ms` avg)
  - Offline Academy media: `videoOk: true` (`22.434s`), `vttOk: true`, `audioOk: true`
  - Isolated save verified: `saves/save_v2.json` written inside temporary directory (`%APPDATA%` untouched)
- **Important Distinction & Remaining Uncertainty:**
  - The 40.9–58.5 min (mixed) / 54.1–79.4 min (1x) session durations are **deterministic simulation estimates** computed from the real engine's GameClock, quota pools, stage durations, and itemized active-decision allowances — **not** timed end-to-end human playthroughs.
  - **Human Playtest Status:** A live 60-minute human playtest session is still recommended to validate subjective reading speed, UI navigation friction, and whether first-time players naturally discover `2x` speed and `+5h` fast-forward when waiting on a 5-hour quota pause.
