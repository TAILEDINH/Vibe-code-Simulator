# Vibe Code Simulator — Final Demo Balance & Timing Report

**Branch:** `demo/final-edition` (on top of `641721a feat: migrate desktop runtime from Electron to Tauri v2`)  
**Primary Target:** ~60 minutes real-world playtime for a first-time player at **default `1x` GameClock speed** (no 60-minute countdown timer, no artificial delays, Full Game 100% unchanged).  
**Report Date:** 2026-12-17

---

## A. Corrected Timing Model

### 1. Exact GameClock Conversion (`src/config/balance.ts` & `src/core/clock/gameClock.ts`)
- `0x` (Paused): `0` sim-min/real-sec
- `0.25x`: `0.25` sim-min/real-sec (`1 sim hr = 240 real sec`)
- `0.5x`: `0.50` sim-min/real-sec (`1 sim hr = 120 real sec`)
- **`1x` (Default New Game speed):** **`1.00` sim-min/real-sec** (`1 sim hr = 60 real sec`)
- `2x`: `2.00` sim-min/real-sec (`1 sim hr = 30 real sec`)
- `4x`: `4.00` sim-min/real-sec (`1 sim hr = 15 real sec`)

### 2. How Pauses, Fast-Forward, and AI Execution Overlap with GameClock
- **Menu/Modal Pauses (`src/App.tsx`):** `GameClock` pauses on Main Menu, Pause Menu, Save/Settings modals, or explicit `0x` pause (`pausedWallClockMinutes`). Opening in-game windows (`work`, `development`, `products`, `ai_agents`, `academy`) keeps `GameClock` running continuously.
- **Overlapping Player Interaction & Clock:** Reading job cards, configuring a project, resolving HITL gates, and watching Academy videos (~21–31s clips + quiz) occur **while `GameClock` is running at `1x`**. They are never added on top of `GameClock` time.
- **Instant Time Jumps:** Clicking `+1h`/`+2h`/`+5h` fast-forward or Bed Sleep (`sleepAndAdvanceDayAction` to `08:00`) advances `simEpochMs` immediately in `< 1.5s` real-world time (`instantJumpSimMinutes`), separated from `continuousClockSimMinutes`.
- **Wall-Clock Formula (`src/core/demo/demoTimingTracker.ts`):**
  - Continuous interval: `wallClockSec = simMinutesDelta / SIM_MINUTES_PER_REAL_SECOND[speedMultiplier]`
  - Instant jump: `wallClockSec = actual measured/modeled click latency` (`1.5s` in simulator; monotonic `performance.now()` in live runtime)
  - Invariant: `totalSimMinutes === continuousClockSimMinutes + instantJumpSimMinutes` and `reconciliationDeltaSec === 0`.

### 3. Explanation of the Previous `90.8h` vs `68.1m` Discrepancy
The previous audit's `90.8h` (`5,448` sim-min) vs `68.1m` failed to reconcile for four reasons:
1. It called `advanceDay()` twice after Product 1 marketing (`~43.3` sim-hours jumped instantaneously), included those hours in `totalGameClockSimHours`, and silently omitted them from `pure1xExecMinutes`.
2. It divided quota-wait minutes by `240` (`4x` speed) inside `pure1xExecMinutes`.
3. It stepped projects in rounded `15m` chunks instead of exact scheduled completion timestamps.
4. It added a hardcoded `20.4m` `activeDecisionMinutes` allowance outside `GameClock` rather than advancing `GameClock` during active interactions.

With `DemoTimingTracker`, every simulated minute and wall-clock second reconciles with `reconciliationDeltaSec = 0.00`.

---

## B. Before / After Balance (Full Game → Previous Demo Audit → Final Optimized Demo)

All Demo overrides live in [src/core/demo/demoBalance.ts](file:///d:/Vibe%20code%20Simulator/src/core/demo/demoBalance.ts) and are gated behind `isDemoEdition()`. **Full Game (`VITE_APP_EDITION=full`) values remain 100% unchanged.**

| Parameter | Full Game (Unchanged) | Previous Demo Audit | Final Optimized Demo | Actual Problem & Reason for Change | Expected Gameplay Impact & Validating Test |
|---|---|---|---|---|---|
| `startingMoney` | `$120` | `$75` | **`$55`** | At `$75`, 1 `job_cafe` shift (`$68`) reached `$143` and skipped a 2nd early shift on Standard runs | Encourages 2 shifts (`job_cafe` × 2 = `$136`) before buying Pro (`$85`), teaching the work→AI loop without grinding (`demoBalanceSimulation.test.ts`) |
| `weeklyExpenses` | `$235/wk` | `$160/wk` | **`$160/wk`** (retained) | Prevents `$0` rent bankruptcy during multi-day Demo sessions | Keeps living costs meaningful without punishing Standard/Mobile runs (`demoBalanceSimulation.test.ts`) |
| `prototype` (Website MVP) | `scale 0.75`, `2` waves × `3` agents, `5` turns | `scale 2.35`, `2` waves × `3` agents, `4` turns | **`scale 1.55`**, `2` waves × `3` agents, `4` turns, `ctx 0.9` | `2.35` artificially padded MVP timers (`898m` exec) without adding agent work | Cuts artificial wait (`898m → 610m`), landing MVP × 2 at `45.6m` (`1x`) (`demoBalanceSimulation.test.ts`) |
| `website` (Website Std) | `scale 1.25`, `3` waves × `5` agents, `6` turns | `scale 2.60`, `2` waves × `4` agents, `5` turns | **`scale 1.45`**, **`3` waves** × `4` agents, `4` turns, `ctx 1.25` | `2.60` padded 2 waves instead of keeping 3 real implementation waves | Restores 3 genuine waves (`12` sub-agent tasks) with natural `1.45` pacing (`738m`, `2.74M` tok) (`demoBalanceSimulation.test.ts`) |
| `web_app` (Mobile Std) | `scale 1.80`, `4` waves × `6` agents, `8` turns | `scale 2.80`, `3` waves × `4` agents, `5` turns | **`scale 1.65`**, `3` waves × **`5` agents**, `4` turns, `ctx 1.55` | `2.80` padded timers while reducing sub-agents to 4/wave; pushed Mobile × 2 to `76.0m` (`1x`) | Restores `5` sub-agents/wave (`15` tasks) at `1.65` scale (`945m`, `5.38M` tok), landing Mobile × 2 at `67.5m` (`demoBalanceSimulation.test.ts`) |
| Starter / Pro AI Plans | `$38–$125`, `150k–900k/5h`, `2M–12M/wk` | `$38–$105`, `700k–2.4M/5h`, `7.5M–22M/wk` | **Retained** | Eliminated weekly lockouts while keeping 5h quota pauses on Mobile/Starter | 0 weekly lockouts across all 5 scenarios; Pro remains clearly superior to Starter (`demoBalanceSimulation.test.ts`) |
| Early Business Multipliers | `1.0x` reach / `1.0x` conv | `1.45x` reach / `1.35x` conv | **Retained** | Ensures Product 1 shows real users (`22–29`) & feedback after 1 night | Immediate post-launch feedback before Product 2 (`demoBalanceSimulation.test.ts`) |

---

## C. Scenario Results (All 5 Combinations × 3 Speed Profiles)

All figures below are **deterministic simulation estimates** from [demoBalanceSimulator.ts](file:///d:/Vibe%20code%20Simulator/src/core/demo/demoBalanceSimulator.ts) with `reconciliationDeltaSec = 0.00`.

### 1. Primary Target: Default `1x` Speed (`1.0 sim-min / real-sec`)

| Metric | A: Web MVP × 2 | B: Web Std × 2 | C: Mobile Std × 2 | D: Web Std → Mob Std | E: Mob Std → Web Std |
|---|---:|---:|---:|---:|---:|
| **Target Band** | **45–55m** | **50–65m** | **60–75m** | **55–70m** | **55–70m** |
| **Total Real-World Time** | **45.6 min** | **54.1 min** | **67.5 min** | **60.8 min** | **60.8 min** |
| **Total GameClock Time** | `67.1h` (`4,023m`) | `69.2h` (`4,149m`) | `75.8h` (`4,549m`) | `75.8h` (`4,549m`) | `69.2h` (`4,149m`) |
| Continuous Clock Sim-Min | `2,732m` | `3,246m` | `4,046m` | `3,646m` | `3,646m` |
| Instant Jump (Sleep) Sim-Min | `1,291m` (`0.03m` real) | `903m` (`0.03m` real) | `503m` (`0.03m` real) | `903m` (`0.03m` real) | `503m` (`0.03m` real) |
| Active Interaction Time | `17.1 min` | `17.4 min` | `17.4 min` | `17.4 min` | `17.4 min` |
| AI Execution Wait Time | `20.3 min` | `24.6 min` | `31.5 min` | `28.1 min` | `28.1 min` |
| Quota Wait Time | `0.1 min` (`2` pauses) | `0.0 min` (`0` pauses) | `6.4 min` (`4` pauses) | `3.2 min` (`2` pauses) | `3.2 min` (`2` pauses) |
| Part-Time Shifts & Pay | `1` (`$68`) | `2` (`$136`) | `2` (`$136`) | `2` (`$136`) | `2` (`$136`) |
| AI Subscription Expense | `$38` (`google_starter`) | `$85` (`google_pro`) | `$85` (`google_pro`) | `$85` (`google_pro`) | `$85` (`google_pro`) |
| Total Token Consumption | `1,666,770` | `5,486,280` | `10,750,952` | `8,118,616` | `8,118,616` |
| P1 Dev Sim-Min (Exec) | `610m` | `738m` | `945m` | `738m` | `945m` |
| P2 Dev Sim-Min (Exec) | `610m` | `738m` | `945m` | `945m` | `738m` |
| Time to 1st Release | `21.2 min` | `27.6 min` | `34.3 min` | `27.6 min` | `34.3 min` |
| Time Between Releases | `23.6 min` | `25.7 min` | `32.4 min` | `32.4 min` | `25.7 min` |
| Final Cash / Demo Done | `$71.35` / Yes | `$92.37` / Yes | `$102.52` / Yes | `$92.37` / Yes | `$90.67` / Yes |

### 2. Accelerated Speed Profiles (`typical_mixed` and `aggressive_ff`)

| Scenario | `typical_mixed` Real Time | `typical_mixed` AI Exec | `aggressive_ff` Real Time | `aggressive_ff` AI Exec |
|---|---:|---:|---:|---:|
| **A:** Website MVP × 2 | **35.6 min** | `14.5 min` | **26.4 min** | `7.2 min` |
| **B:** Website Std × 2 | **41.0 min** | `17.5 min` | **29.2 min** | `8.8 min` |
| **C:** Mobile Std × 2 | **45.2 min** | `21.6 min` | **31.4 min** | `10.8 min` |
| **D:** Website Std → Mobile Std | **43.1 min** | `19.6 min` | **30.3 min** | `9.8 min` |
| **E:** Mobile Std → Website Std | **43.1 min** | `19.6 min` | **30.3 min** | `9.8 min` |

---

## D. Economy Breakdown

- **Starting Cash:** `$55` (enough to explore, insufficient for AI plans without working).
- **Day-1 Unlocked Work (`WorkScreen.tsx`):** `job_cafe` (`4h`, `22` energy, `$68`), `job_courier` (`3h`, `18` energy, `$56`), `gig_data_entry` (`2h`, `12` energy, `$42`).
  - **Starter Path (Scenario A):** 1 `job_cafe` shift (`$68`, `4.0m` at `1x`) → `$123` cash → buys `google_starter` (`$38`) → `$85` remaining.
  - **Pro Path (Scenarios B–E):** 2 `job_cafe` shifts (`$136`, `8.0m` at `1x`) → `$191` cash → buys `google_pro` (`$85`) → `$106` remaining.
- **Product 1 Early Business Results (After Marketing + 1 Bed Sleep):**
  - **Website (`advertising` default):** `22–29` active users, `$0.17–$0.31` Day-1 ad revenue (`$3.20` eCPM across initial ad impressions).
  - **Mobile App (`subscription` default):** `27` active users, `$0` on Day 1 if the probabilistic first subscriber converts on Day 2 (`$11.82` on Day 2 at `$12/mo`). This category difference is intentional and teaches ad-volume vs. subscription-conversion unit economics.
- **Ending Cash:** `$71.35–$102.52` across all 5 scenarios (healthy, zero bankruptcy).

---

## E. Development Breakdown (Per Project)

Every project executes the full pipeline (`planning` → `research` → `design` → `architecture` → `implementation` waves → `qa` → `packaging` → `final_review`) with `balanced` supervision (4 HITL gates: `requirements_review`, `design_approval`, `qa_review`, `final_review`):

| Tier | Sub-Agent Waves | Parallel Agents / Wave | Total Impl Tasks | Active Exec Sim-Min | Real Exec @ 1x | Tokens / Project |
|---|---:|---:|---:|---:|---:|---:|
| **Website MVP (`prototype`)** | `2` | `3` | `6` | `610m` | `10.2 min` | `~833k` |
| **Website Standard (`website`)** | `3` | `4` | `12` | `738m` | `12.3 min` | `~2.74M` |
| **Mobile App Standard (`web_app`)** | `3` | `5` | `15` | `945m` | `15.8 min` | `~5.38M` |

---

## F. Final Recommendation

**Verdict: Yes — the Demo naturally achieves the ~60-minute target at default `1x` speed** (`45.6m`–`67.5m` across all 5 combinations, with Standard & Mixed Standard/Mobile paths at **`54.1m–60.8m`**).
- **Shortest Combination:** `Website MVP → Website MVP` (`45.6 min` at `1x`, `35.6 min` at mixed speed).
- **Longest Combination:** `Mobile App Standard → Mobile App Standard` (`67.5 min` at `1x`, `45.2 min` at mixed speed).
- Fast-forward (`2x`/`4x`/`+5h`) acts strictly as an optional convenience (`35.6m–45.2m` mixed) rather than a requirement.

---

## G. Validation

### 1. Automated Tests (Observed Results)
- `npx.cmd tsc --noEmit`: **Passed** (`0` errors).
- `npx.cmd vitest run` (**5 suites, 19/19 passed**):
  - `src/core/demo/__tests__/demoBalanceSimulation.test.ts` (2/2 passed: Scenarios A–E × 3 speed profiles + Full Game isolation)
  - `src/core/demo/__tests__/demoEdition.test.ts` (8/8 passed)
  - `src/core/projects/__tests__/rebalancingAndSimulation.test.ts` (6/6 passed: Full Game unchanged)
  - `src/platform/__tests__/tauriAdapter.test.ts` (1/1 passed)
  - `src/engine/__tests__/desktopStorage.test.ts` (2/2 passed)
- `npm.cmd run test:rust`: **Passed** (`5/5` Rust unit tests).
- `npm.cmd run build` + `npm.cmd run audit:branding -- --check-dist`: **Passed** (`13` providers checked, `checkDist: true`).

### 2. Packaged Demo Build & Live Runtime Measurements
- **Demo Tauri Build (`npm.cmd run tauri:build:demo`):** **Passed** (`4m 26s`).
  - Portable executable: `release/Vibe-Code-Simulator-Demo-Windows/steam-depot/Vibe Code Simulator Demo.exe` (**`73,197,056` bytes** / `69.81 MiB`)
  - Installer: `release/Vibe-Code-Simulator-Demo-Windows/Vibe-Code-Simulator-Demo-Setup.exe` (**`68,827,107` bytes** / `65.64 MiB`)
- **Live `--tauri-audit` on Packaged `Vibe Code Simulator Demo.exe` (isolated `VIBE_CODE_USER_DATA_DIR`):**
  - Exit code: `0`, total wall-clock elapsed: **`13,437 ms`**, `ok: true`, `appEdition: "demo"`, `demoBadgeFound: true`, `errors: []`.
  - Frame pacing: `60 FPS` across Physical Space (`16.66 ms` avg), Virtual Studio (`16.67 ms` avg), Build Studio (`16.67 ms` avg).
  - Offline Academy media: `videoOk: true` (`22.434s`), `vttOk: true`, `audioOk: true`.
  - Live `DemoRuntimeTimingRecorder` telemetry: `totalWallClockSec: 7.82`, `totalSimMinutes: 8`, `continuousClockSimMinutes: 8`, `instantJumpSimMinutes: 0`, `reconciliationDeltaSec: 0` (verifying `~1.0 sim-min/real-sec` at `1x`).

### 3. Deterministic Simulation vs. Human Playtest Honesty Note
- The `45.6m–67.5m` (`1x`) and `35.6m–45.2m` (mixed) figures are **deterministic simulation estimates** driven by the real engine and authoritative `DemoTimingTracker` (`reconciliationDeltaSec = 0`).
- **Human Playtest Status:** A full end-to-end 60-minute human playthrough of the packaged `.exe` was **not** performed in this automated environment and remains recommended to validate subjective reading pace and UI discoverability.
