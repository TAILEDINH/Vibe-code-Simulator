# Smooth Game Clock, True 2x/4x Speed & Synchronized Simulation — Engineering Report

**Scope:** Vibe Code Simulator — Demo Edition (`vibe-code-simulator-demo/`) only.  
**Preserved Demo Constraints:** 2-new-product cap, Demo provider/category/stage restrictions, save isolation, Full Game separation, and native bottom-right Game Clock HUD (no separate time-lapse panel or progress card).

---

## 1. Old Timing Architecture & Root Causes

A full source-code audit identified five coupled root causes behind the jumpy normal clock and progress desynchronization:

1. **1 Hz (1000 ms) Discrete Scheduler (`src/core/clock/clockScheduler.ts`)**:
   - Both the Web Worker and fallback `setInterval` fired once every **1000 ms** (with a hard clamp of `Math.max(250, intervalMs)` inside the worker).
   - Every 1000 ms tick called `tickGameSimulation(prev, now)` → `computeRealDeltaSimMinutes(clock, now)`:
     - At `1x`: `+1.0 sim min` per 1000 ms (`10:00 → 10:01 → 10:02`)
     - At `2x`: `+2.0 sim min` in ONE single 1000 ms jump (`10:00 → 10:02 → 10:04`)
     - At `4x`: `+4.0 sim min` in ONE single 1000 ms jump (`10:00 → 10:04 → 10:08`)
2. **Dropped Fractional Time on Speed/Pause/Acceleration Transitions (`src/core/clock/gameClock.ts`, `src/engine/simulation.ts`, `src/App.tsx`)**:
   - `setGameClockSpeed` and `toggleGamePause` overwrote `lastRealTickMs = realNowMs` without flushing elapsed simulated time at the previous speed, silently discarding up to 999 ms of simulated progress on every speed change.
   - `startTimeLapse` similarly entered Fast Forward / Sleep without flushing pending normal-speed fractional elapsed time.
3. **Sub-0.01-Minute Drop Threshold (`src/engine/simulation.ts`)**:
   - `tickGameSimulation` skipped `advanceGameTime` whenever `deltaMin <= 0.01`, which would drop short slices at high tick rates or slow speeds (`0.25x` / `0.5x`).
4. **Stored vs. Displayed Product Development Progress Desync (`src/core/projects/projectOrchestrator.ts`, `src/components/ProjectDevWorkspace.tsx`, `src/components/ProjectActivityCenter.tsx`)**:
   - `ProjectDevWorkspace` displayed a live interpolated percentage (`computeHonestProjectCompletionPct`), while stored `StudioProject.progressPct` was only updated statically at stage completion (`4% → 12% → 22% → 35% → 42% → 78% → 90% → 95% → 100%`).
   - As a result, `ProjectActivityCenter`, the 2.5D studio HUD (`sceneState.buildProgress`), `factoryHierarchy`, and `companyChat` stayed frozen throughout each stage and disagreed with `ProjectDevWorkspace`.
5. **Coarse Fast Forward Cadence (`src/core/clock/timeLapse.ts`)**:
   - `TIME_LAPSE_STEP_INTERVAL_MS` was `33 ms` (~30 Hz), causing `+2h` (`~1.16 sim min/step`) and `+5h` (`~1.98 sim min/step`) to skip individual minutes on the displayed digital clock.

---

## 2. New Timing Architecture

1. **Single Authoritative High-Resolution Scheduler (`src/core/clock/clockScheduler.ts`)**:
   - Upgraded the single Web Worker / fallback interval pulse from `1000 ms` to **`CLOCK_PULSE_INTERVAL_MS = 50` ms (20 Hz)** with worker clamp lowered to `16 ms`.
   - Added **`subscribeMacro1Hz`** on the same single scheduler (`getActiveSchedulerCount() === 1`) so `PhysicalSpaceCanvas25D.tsx` keeps its 1-second ambient traffic/pedestrian spawn lifecycle without creating a second timer or over-spawning entities.
2. **Exact Integer Millisecond Elapsed-Time Accumulator & Minute-Boundary Commit Gate (`src/core/clock/gameClock.ts`, `src/App.tsx`)**:
   - Added `computeRealDeltaSimMs(clock, realNowMs)` (`Math.round(elapsedRealMs * rate * 60)` sim ms, clamped safely at `MAX_NORMAL_TICK_REAL_MS = 30_000` ms against tab throttling/sleep spikes). Because `1 real ms` at `1x` equals `60` integer simulated milliseconds (`1/60,000` minute precision), fractional simulated time is preserved natively inside `simEpochMs` with zero floating-point drift.
   - Added `shouldCommitSmoothClockTick(clock, realNowMs, options)` so `App.tsx` commits a React state update immediately when:
     - A new displayed simulated minute (`HH:MM`) is crossed (`~1000 ms` at `1x`, `~500 ms` at `2x`, `~250 ms` at `4x`, `~2000 ms` at `0.5x`),
     - Any scheduled activity reaches `completesAtSimMs`,
     - Midnight (`00:00`) or daily recovery (`08:00`) is crossed, or
     - Active jobs/projects/marketing tasks need fluid `>= 4 Hz` (`250 ms`) progress-bar updates.
   - Uncommitted pulses leave `lastRealTickMs` untouched, so **0 ms of real or simulated time is ever lost** and OS timer jitter self-corrects on the next minute boundary.
3. **Seamless Speed/Pause/Time-Lapse Flushing (`src/engine/simulation.ts`, `src/App.tsx`)**:
   - `tickGameSimulation` now uses `computeRealDeltaSimMs` directly with zero `<= 0.01` drop threshold.
   - `setGameClockSpeed`, `toggleGamePause`, and `startTimeLapse` flush accumulated elapsed simulated time up to `realNowMs` before changing speed, pausing, or starting Fast Forward / Sleep.
4. **Unified Stored & Displayed Product Development Progress (`src/core/projects/projectOrchestrator.ts`, `src/components/ProjectDevWorkspace.tsx`)**:
   - Exported `computeAuthoritativeProjectProgressPct(project, liveTasks)` as the single source of truth.
   - `syncLiveProjectWorkspaceActivity` updates stored `StudioProject.progressPct` on every authoritative tick, and `ProjectDevWorkspace.computeHonestProjectCompletionPct` delegates directly to it. Stored progress and all UI surfaces are strictly identical (`0` mismatch).
5. **60 Hz Smooth Fast Forward & Sleep (`src/core/clock/timeLapse.ts`)**:
   - Upgraded `TIME_LAPSE_STEP_INTERVAL_MS` to **`16` ms (~60 Hz)** so `+1h` (`~0.40 m/step`), `+2h` (`~0.56 m/step`), and `+5h` (`~0.96 m/step`) visibly advance **every individual minute** (`maxJump = 1`) through the exact same `advanceGameTime` engine while advancing jobs, product development, world motion (`worldTimeBus`), daily recovery, expenses, and quota resets in lockstep.

---

## 3. Normal Speed Controlled Test Results (`1x`, `2x`, `4x` — 10 Real Seconds)

Verified in `src/core/clock/__tests__/smoothClockAndSync.test.ts` through the full 50 ms pulse → `shouldCommitSmoothClockTick` → `tickGameSimulation` runtime pipeline:

| Speed | Real Duration | Sim Minutes Elapsed | Displayed Clock | Visible Minute Updates | Mean Interval | Max Minute Jump | Jittered (±15 ms) Elapsed |
|---|---:|---:|---|---:|---:|---:|---:|
| **1x** | 10.00 s | **10.00 min** | `10:00 → 10:10` | 10 (`10:01..10:10`) | **1000.0 ms** | **1** | **10.0000 min** (max jump 1) |
| **2x** | 10.00 s | **20.00 min** | `10:00 → 10:20` | 20 (`10:01..10:20`) | **500.0 ms** | **1** | **20.0000 min** (max jump 1) |
| **4x** | 10.00 s | **40.00 min** | `10:00 → 10:40` | 40 (`10:01..10:40`) | **250.0 ms** | **1** | **40.0000 min** (max jump 1) |

- **Mid-minute speed switching** (`350 ms @ 1x` + `325 ms @ 2x` + `250 ms @ 4x`): exact `2.00 sim min` (`10:00 → 10:02`), zero fractional loss.
- **Pause / Resume**: `0` simulated advance over 10 real seconds while paused; resumes at remembered `4x` speed from exact timestamp.

---

## 4. Job Acceleration Test Results (60 Simulated Minutes)

Verified in `smoothClockAndSync.test.ts` using `startWorkShiftAction` (`gig_data_entry`, normalized to exact 60 simulated minutes):

| Speed | Real Time to Completion | Simulated Elapsed | Wage Credited | Double-Pay After Extra Ticks? | Intermediate Progress Samples |
|---|---:|---:|---|---|---:|
| **1x** | **60.0 s** (60,000 ms) | 60.0 min | Credited once (identical) | No (`processedActivityIds` guarded) | ≥ 20 monotonic samples |
| **2x** | **30.0 s** (30,000 ms) | 60.0 min | Credited once (identical) | No (`processedActivityIds` guarded) | ≥ 20 monotonic samples |
| **4x** | **15.0 s** (15,000 ms) | 60.0 min | Credited once (identical) | No (`processedActivityIds` guarded) | ≥ 20 monotonic samples |

---

## 5. Product Development Acceleration & Sync Test Results (60 Simulated Minutes)

Verified in `smoothClockAndSync.test.ts` using `launchStudioProjectAction` (active Studio Project stage normalized to exact 60 simulated minutes, plus a 90-minute Fast Forward integrity test):

| Speed | Real Time to Stage Completion | Stage Transitioned | Stored vs. Displayed `progressPct` Max Mismatch | Mid-Stage Stored Progress Increased? |
|---|---:|---|---:|---|
| **1x** | **60.0 s** (60,000 ms) | Yes (`planning` → next stage) | **0%** | Yes (smoothly incremented every tick) |
| **2x** | **30.0 s** (30,000 ms) | Yes (`planning` → next stage) | **0%** | Yes (smoothly incremented every tick) |
| **4x** | **15.0 s** (15,000 ms) | Yes (`planning` → next stage) | **0%** | Yes (smoothly incremented every tick) |

- **No False Completion on Fast Forward End**: A 90-simulated-minute stage after `+1h` Fast Forward remains honestly `in_progress` at `60 / 90 ≈ 66.7%` with `30` simulated minutes remaining (`progressPct` strictly matching displayed UI).

---

## 6. Fast Forward (`+1h`, `+2h`, `+5h`) & Sleep Test Results

- **`+1h`, `+2h`, `+5h` (`TIME_LAPSE_STEP_INTERVAL_MS = 16 ms`)**:
  - `+1h` (`23:30 → 00:30`): exact `60` visible `+1 min` updates (`maxJump = 1`), midnight rollover settled cleanly once.
  - `+2h` (`23:30 → 01:30`): exact `120` visible `+1 min` updates (`maxJump = 1`), midnight rollover settled cleanly once.
  - `+5h` (`23:30 → 04:30`): exact `300` visible `+1 min` updates (`maxJump = 1`), midnight rollover settled cleanly once.
- **Jobs + Projects + Cancellation during `+1h`**:
  - Mid-skip cancellation preserves exact elapsed simulated minutes (`~30 min`), keeps unfinished jobs/projects `in_progress` without rollback or silent completion, and restores normal speed cleanly.
  - Full `+1h` completes both the 60-sim-min job (paying once) and the 60-sim-min development stage in lockstep.
- **All 5 Canonical Sleep Edge Cases (Next `08:00`)**:
  1. `Jul 7 23:00 → Jul 8 08:00` — PASS (`energy = 100`)
  2. `Jul 8 00:45 → Jul 8 08:00` — PASS (`energy = 100`)
  3. `Jul 8 07:45 → Jul 8 08:00` — PASS (`energy = 100`)
  4. `Jul 8 08:00 → Jul 9 08:00` — PASS (`energy = 100`)
  5. `Jul 8 23:30 → Jul 9 08:00` — PASS (`energy = 100`)

---

## 7. Build, Automated Tests & Tauri Environment Verification

- **Automated Test Suites**: **127 / 127 tests passed** across 9 suites (`smoothClockAndSync.test.ts` [12], `globalWorldAcceleration.test.ts` [14], `dualTimeLapse.test.ts` [29], `gameClock.test.ts` [6], `demoEdition.test.ts` [9], `demoApiClockSleep.test.ts` [39], `productFeedbackIteration.test.ts` [6], `physicalAmbientSim.test.ts` [7], `buildStudioCameraAndAlignment.test.ts` [5]).
- **Demo Production Bundle**: `npm --prefix vibe-code-simulator-demo run build:demo` succeeded cleanly (`dist-demo/`, 1859 modules, 10.32 s).
- **Demo Branding Audit**: `npm --prefix vibe-code-simulator-demo run audit:branding -- --check-dist` PASSED (13 providers checked, `checkDist: true`).
- **Tauri / Rust Desktop Build Verification**: Verified via `which cargo rustc tauri` → **Rust/Cargo/Tauri toolchain is NOT installed in this Linux container (`NO_RUST_TAURI_TOOLCHAIN`)**, so a native Tauri `.exe` / desktop binary build could not be compiled in this environment. The Web Worker 50 ms clock scheduler and `advanceGameTime` runtime are webview-compatible for Tauri once compiled on a machine with Rust/Tauri installed.

---

## 8. Remaining Independent Timers (Real-World / UI Only)

Audit of every remaining `setInterval` / `setTimeout` / `requestAnimationFrame` in `vibe-code-simulator-demo/src/` confirms **zero simulation-critical systems (jobs, product development, AI quotas, subscriptions, expenses, daily recovery) use independent wall-clock timers**. The remaining timers are strictly UI, rendering, audio, or persistence utilities:

| File | Mechanism | Purpose (Non-Simulation) |
|---|---|---|
| `src/App.tsx:567` | `setInterval(1000)` | Real-world player playtime counter (displayed only in Pause/Save menus) |
| `src/App.tsx:583` | `setInterval(autosaveSec)` | Periodic real-time autosave interval |
| `src/App.tsx:618, 621, 2063, 2647` | `setTimeout` | Toast / daily summary / status banner auto-dismiss animations |
| `src/engine/storage.ts:189` | `setTimeout` | Save write debounce |
| `src/engine/saveManager.ts:742` | `setTimeout(1500)` | Blob URL revocation after save export download |
| `src/core/audio/audioManager.ts:399` | `setTimeout` | Real-time audio ducking restore |
| `src/components/AcademyVisualDemo.tsx:346` | `setInterval` | Interactive Academy lesson visual animation step |
| `src/components/AcademyVideoPlayer.tsx:107, 129` | `setTimeout` / `rAF` | HTML5 video subtitle/playback sync |
| `src/components/GuidedWalkthroughOverlay.tsx:94, 121` | `setInterval` / `setTimeout` | DOM spotlight bounding-rect measurement |
| `src/components/TopBar.tsx`, `AiAgentsPanel.tsx`, `OfficeBuildToolbar.tsx`, `SettingsModal.tsx`, `LanguageSelector.tsx` | `setTimeout` / `rAF` | UI focus/animation micro-delays |
| `src/office25d/PhysicalSpaceCanvas25D.tsx`, `VirtualOfficeCanvas25D.tsx`, `MainMenuSceneCanvas.tsx` | `requestAnimationFrame` | 60 FPS canvas render loops (entity motion & lighting scaled exclusively by `worldTimeBus`) |
| `src/platform/tauriAdapter.ts`, `tauriAudit.ts` | `setTimeout` / `rAF` | Tauri IPC timeouts & diagnostic harness |

---

## 9. Note on Visual Screenshots & Recordings

This Linux container environment does not have a headless Chromium browser, Playwright, or native Tauri desktop runtime installed, so live GUI video recordings or screenshots could not be captured here. All clock timing, minute-by-minute transition intervals (`1000 ms / 500 ms / 250 ms`), job completions (`60 s / 30 s / 15 s`), product development stage sync (`0%` mismatch), and Fast Forward / Sleep edge cases were verified deterministically through the actual runtime simulation code and automated test suites.
