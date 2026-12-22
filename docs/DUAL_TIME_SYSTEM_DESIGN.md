# Dual Time System & Animated Time-Lapse Design — Vibe Code Simulator (Demo Edition)

## 1. Executive Summary

Previously, **Vibe Code Simulator — Demo Edition** paired continuous normal simulation (`0x`, `0.5x`, `1x`, `2x`, `4x`) with **instant synchronous time jumps** for `+1h`, `+2h`, `+5h`, and **Sleep**. Pressing a skip button or confirming Sleep called `advanceGameTime(...)` or `sleepAndAdvanceDayAction(...)` in a single React render frame, teleporting `GameClock` straight to the destination timestamp without showing the world transition.

This design introduces a **Dual Time System** built strictly on top of the single authoritative `advanceGameTime(...)` engine:

1. **Normal Simulation Mode (Preserved Exactly)**:
   - Pause (`0x`), Slow (`0.5x`), Standard (`1x` = `1.0` sim-min/real-sec), Fast (`2x` = `2.0` sim-min/real-sec), Ultra (`4x` = `4.0` sim-min/real-sec).
   - Starting speed, normal economy balance, job durations, project stage durations, token quotas, API billing, and Demo Edition restrictions are **unchanged**.
2. **Accelerated Time-Lapse Mode (Replaces Instant Skips)**:
   - `+1h`, `+2h`, `+5h`, and **Sleep** (strictly next `08:00` boundary) now initiate a transient `TimeLapseSession` that advances the **real simulation clock incrementally** over a smooth, bounded real-time duration (`2–7` seconds).
   - Players see the clock, date, time-of-day lighting/labels, active tasks, project progress, and overnight transitions evolve continuously—with a compact, non-blocking HUD indicator and an instant **Cancel** control.

---

## 2. Architecture Audit of Existing GameClock

| File | Role | Audit Finding |
|---|---|---|
| `src/core/clock/gameClock.ts` | Authoritative `GameClockState`, speed rates (`SIM_MINUTES_PER_REAL_SECOND`), calendar views, `getNextDailyResetMs`, `stepGameClockChronologically` | Normal speeds (`0x`, `0.5x`, `1x`, `2x`, `4x`) and `getNextDailyResetMs(..., 8)` already compute strictly-next `08:00` boundaries accurately (including `00:45 -> 08:00`, `07:45 -> 08:00`, `08:00 -> next day 08:00`, and month/year transitions). |
| `src/core/clock/clockScheduler.ts` | Single authoritative `1000ms` real-time tick scheduler (Web Worker with `setInterval` fallback) | Drives normal simulation ticks in `App.tsx`. Must be cleanly suppressed while a Time-Lapse session is active to prevent concurrent double-advancement. |
| `src/engine/simulation.ts` | `advanceGameTime`, `tickGameSimulation`, `fastForwardGameSimulation`, `advanceDay`, `sleepAndAdvanceDayAction`, `applyDailyMorningRecovery` | `advanceGameTime` is already a single authoritative chronological stepper processing scheduled activities, `00:00` midnight settlements, `08:00` idempotent daily recoveries (`lastDailyResetDayKey`), 5h/weekly quota resets, monthly subscription renewals, and project/agent progress. |
| `src/App.tsx` | Connects `gameClockScheduler`, keyboard shortcuts (`Space`, `1`, `2`, `3`), `handleFastForward`, and `handleConfirmSleep` | Root cause of instant teleporting: `handleFastForward` and `handleConfirmSleep` executed the entire time delta synchronously in one call. |
| `src/components/TimeStatusHud.tsx` & `StudioProjectsPanel.tsx` | Bottom-right clock/speed HUD and project fast-forward controls | `TimeStatusHud` only exposed `+2h` and `Go to Sleep`; `+1h / +2h / +5h` lived inside `StudioProjectsPanel`. HUD lacked `+1h / +2h / +5h` quick controls and an active Time-Lapse progress & Cancel indicator. |

---

## 3. Dual Time Mode Specification

### 3.1 Normal Simulation Speeds (Unchanged)

| Control | Shortcut | Speed Multiplier | Sim Rate (`SIM_MINUTES_PER_REAL_SECOND`) |
|---|---|---:|---:|
| Pause | `Space` | `0x` | `0.0` sim-min/real-sec |
| Slow | `0` / Slow button | `0.5x` | `0.5` sim-min/real-sec |
| Normal (`1`) | `1` | `1x` | `1.0` sim-min/real-sec |
| Fast (`2`) | `2` | `2x` | `2.0` sim-min/real-sec |
| Ultra (`3`) | `3` | `4x` | `4.0` sim-min/real-sec |

- Normal `1x`, `2x`, `4x` definitions are untouched.
- Pause and Resume preserve `lastNonZeroSpeed` as before.

### 3.2 Accelerated Time-Lapse Actions & Real-Time Pacing

| Action | Kind | Destination Timestamp | Simulated Span | Target Real Duration | Effective Avg Cadence |
|---|---|---|---:|---:|---:|
| `+1h` | `plus_1h` | `start + 60 min` | `60 min` | `2.4s` (`2400ms`, within `2–3s`) | `~25 sim-min/s` (~37 steps @ 65ms) |
| `+2h` | `plus_2h` | `start + 120 min` | `120 min` | `3.4s` (`3400ms`, within `3–4s`) | `~35.3 sim-min/s` (~52 steps @ 65ms) |
| `+5h` | `plus_5h` | `start + 300 min` | `300 min` | `5.0s` (`5000ms`, within `4–6s`) | `~60 sim-min/s` (~77 steps @ 65ms) |
| `Sleep` | `sleep` | Strictly next `08:00` via `getNextDailyResetMs(start, 8)` | `1 min – 24h` | `4.2s – 6.5s` (`4200–6500ms`, within `4–7s`) | Scaled smoothly by hours slept (~65–100 steps @ 65ms) |

**Sleep Duration Scaling Formula**:
```ts
const hours = totalSimMinutes / 60;
const normalized = Math.max(0, Math.min(1, (hours - 1) / 23));
const durationMs = Math.round(4200 + normalized * 2300); // 4200ms (<=1h) .. 6500ms (24h)
```

Examples:
- `07:45 -> 08:00` (`15m`): `4200ms` (`4.2s`)
- `00:45 -> 08:00` (`7h 15m`): `~4825ms` (`4.8s`)
- `23:00 -> 08:00` (`9h`): `~5000ms` (`5.0s`)
- `08:00 -> next day 08:00` (`24h`): `6500ms` (`6.5s`)

---

## 4. Single Authoritative Time-Advancement Contract

All Time-Lapse progression lives in `src/core/clock/timeLapse.ts` and obeys strict invariants:

1. **Single Authoritative Engine**: Every Time-Lapse step calls `advanceGameTime(state, stepSimMinutes, session.reason, realNowMs)`. Display timestamps are derived strictly from `state.gameClock.simEpochMs`—never from a fake display-only interpolation timer.
2. **Zero Cumulative Rounding Drift**: On every tick `realNowMs`, `stepTimeLapseSession(...)` computes:
   ```ts
   const progress01 = Math.max(0, Math.min(1, (realNowMs - session.startedRealMs) / session.plannedDurationRealMs));
   const desiredEpochMs =
     progress01 >= 1
       ? session.targetSimEpochMs
       : Math.min(
           session.targetSimEpochMs,
           Math.round(session.startSimEpochMs + (session.targetSimEpochMs - session.startSimEpochMs) * progress01)
         );
   const stepMs = Math.max(0, desiredEpochMs - state.gameClock.simEpochMs);
   ```
   When `progress01 >= 1`, the final step advances the exact remaining milliseconds so `nextState.gameClock.simEpochMs === session.targetSimEpochMs` with **zero overshoot** and **zero underflow**.
3. **No Concurrent Normal Ticking**: While `timeLapseRef.current !== null`, `App.tsx`'s `gameClockScheduler` subscriber returns immediately without calling `tickGameSimulation`. Only the Time-Lapse loop advances `GameClock`.
4. **No Overlapping Time-Lapse Requests**: While a `TimeLapseSession` is active, additional `+1h`, `+2h`, `+5h`, or `Sleep` triggers are safely ignored until the active session completes or is cancelled.
5. **Exact Event & Project Synchronization**:
   - Because each chunk goes through `advanceGameTime`, scheduled activities (part-time jobs, study modules, marketing campaigns, ops tasks, agent/subagent tasks, multi-project stages) split at their exact `completesAtSimMs` timestamps and complete **exactly once** (protected by `processedActivityIds`).
   - A `180`-minute simulated project stage advanced by `+2h` (`120 min`) completes `120` simulated minutes of work and leaves `60` simulated minutes remaining.
   - Human-in-the-loop review gates (`activeGate`) remain strictly enforced: when a project stage hits a gate, it pauses awaiting explicit player approval and does not skip past the gate during Time-Lapse.
   - Real asynchronous AI or external operations are decoupled from `GameClock` and are never falsely resolved by advancing simulated time.
   - Midnight (`00:00`) day rollovers update the calendar date and run daily business settlement once per day; `08:00` morning recoveries run strictly once per day via `calendar.lastDailyResetDayKey`.

---

## 5. Sleep Rules & Cancellation Semantics

### 5.1 Strictly Next `08:00` Boundary

`computeTimeLapseTarget(currentSimEpochMs, 'sleep')` delegates directly to `getNextDailyResetMs(currentSimEpochMs, BALANCE.dailyResetHour)`:

| Start Time | Sleep Target | Midnight Crossed? | `08:00` Recovery Fires? |
|---|---|---|---|
| `July 7, 23:00` | `July 8, 08:00` | Yes (`July 8 00:00`) | Yes (once on `July 8 08:00`) |
| `July 8, 00:45` | `July 8, 08:00` | No | Yes (once on `July 8 08:00`) |
| `July 8, 01:45` | `July 8, 08:00` | No | Yes (once on `July 8 08:00`) |
| `July 8, 07:45` | `July 8, 08:00` | No | Yes (once on `July 8 08:00`) |
| `July 8, 08:00` | `July 9, 08:00` | Yes (`July 9 00:00`) | Yes (once on `July 9 08:00`) |
| `July 8, 23:30` | `July 9, 08:00` | Yes (`July 9 00:00`) | Yes (once on `July 9 08:00`) |
| `Dec 31, 23:00` | `Jan 1 (next year), 08:00` | Yes (year rollover) | Yes (once on `Jan 1 08:00`) |

- Full Sleep energy restoration (`energy = BALANCE.maxEnergy`, `hoursRemaining >= BALANCE.hoursPerDay`) is applied **only** upon reaching the `08:00` destination (never prematurely if Sleep is cancelled early before `08:00`).
- Direct engine helper `sleepAndAdvanceDayAction(...)` remains preserved for backward compatibility with existing tests and programmatic callers.

### 5.2 Cancellation & Speed Restoration

When a Time-Lapse session is created, it snapshots:
- `previousPaused: state.gameClock.paused`
- `previousSpeed: state.gameClock.speedMultiplier`
- `previousLastNonZeroSpeed: state.gameClock.lastNonZeroSpeed`

When **Time-Lapse completes naturally**:
- Simulation stops at exact `targetSimEpochMs`.
- `gameClock` restores `previousPaused`, `previousSpeed`, `previousLastNonZeroSpeed`, and refreshes `lastRealTickMs = realNowMs` so subsequent normal ticks do not experience a catch-up burst.
- If the game was paused before `+2h`, it returns to paused at the destination timestamp. If it was running at `2x`, it resumes at `2x`.

When **Time-Lapse is cancelled** (via HUD Cancel button, `Space`, `1/2/3`, or speed button):
- Stops immediately at the current committed `state.gameClock.simEpochMs`.
- **Never rolls back** already-processed events, payments, XP, jobs, or project progress.
- **Never silently completes** the remaining Time-Lapse duration.
- **Speed semantics on cancel**:
  - HUD **Cancel** button: restores `previousPaused` / `previousSpeed` (exact pre-Time-Lapse state) and sets `lastRealTickMs = realNowMs`.
  - `Space` (`clock.toggle_pause`) or Pause button (`0x`): cancels Time-Lapse and **pauses** (`speed = 0x`).
  - `1` / `2` / `3` / `0.5x` speed controls: cancels Time-Lapse and switches directly to that normal speed (`1x` / `2x` / `4x` / `0.5x`).

---

## 6. HUD Integration & UX Design

- **Compact, Non-Blocking Placement**: Built directly into `TimeStatusHud` (`hud-bottom-right`), keeping the 3D/2.5D studio visible so players can watch day/night transitions and workspace animations unfold during Time-Lapse.
- **Normal Controls Preserved**: `Pause`, `0.5x`, `1x`, `2x`, `4x` remain in `speed-group`. Clicking any speed button during Time-Lapse cancels Time-Lapse and switches to that speed.
- **Time-Lapse Quick Controls**: `+1h`, `+2h`, `+5h`, and `Sleep` are directly accessible in the time cluster (disabled cleanly while Time-Lapse is active so overlapping requests cannot occur). `StudioProjectsPanel` `+1h / +2h / +5h` buttons trigger the exact same animated Time-Lapse handler and disable while active.
- **Active Time-Lapse Progress Strip**: While active, a compact frosted HUD strip docks right above `hud-time-cluster` displaying:
  - Action label (e.g. `Time-Lapse +2h` / `Sleeping until 08:00`, localized across all 15 supported locales with zero real-world AI brand names).
  - Live `currentClock24 → targetClock24` with tabular monospace numerals (`tabular-nums`).
  - Slim progress bar reflecting true committed simulation progress (`(simEpochMs - startSimEpochMs) / (targetSimEpochMs - startSimEpochMs)`).
  - Explicit **Cancel** button (`data-testid="hud-timelapse-cancel"`).
- **Theme & Accessibility**: Uses existing semantic CSS tokens (`--bg-surface`, `--ink-primary`, `--border-default`, `--cyan`, `--amber-dark`) so both Light and Dark themes maintain WCAG AA contrast.

---

## 7. Save, Load & Demo Edition Compatibility

- **Transient Presentation State Excluded from Saves**: `TimeLapseSession` lives exclusively in runtime React state/ref (`App.tsx`) and is **never serialized** into `GameState`.
- **Safe Mid-Time-Lapse Save/Reload**: Because every incremental step commits authoritative simulation state to `stateRef.current` (including `simEpochMs`, `processedActivityIds`, `lastDailyResetDayKey`, financial ledger keys, and quota timestamps):
  - Saving or closing mid-Time-Lapse saves the exact last committed simulation timestamp and state.
  - Reloading restores that exact committed timestamp—never auto-completing the unfinished Time-Lapse and never re-running already-processed events.
- **Existing Save Compatibility**: Zero schema changes to `GameState` or `SaveSlotRecord`. All existing Demo saves load cleanly without migration risk.
- **Demo Edition Rules**: All Demo boundaries (Website & Mobile App only, 2-product cap, AI Router locked, curated Demo catalog & economy, Demo save isolation) remain completely intact.
