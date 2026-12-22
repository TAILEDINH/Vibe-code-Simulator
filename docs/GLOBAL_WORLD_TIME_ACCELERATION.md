# Global World Time Acceleration — Vibe Code Simulator (Demo Edition)

## 1. Pre-Implementation Audit & Time-Dependency Map

Before modifying the simulation, every world update loop in `vibe-code-simulator-demo/` was audited to determine which clock each system relied upon:

| System | Source File | Prior Clock Source | Prior Behavior During Fast Forward / Sleep |
|---|---|---|---|
| Authoritative Simulation Clock | `src/core/clock/gameClock.ts`, `src/core/clock/timeLapse.ts`, `src/engine/simulation.ts` | `GameClock` (`simEpochMs`) via `advanceGameTime` | Stepped every 65ms during Time-Lapse; normal speeds `0x/0.5x/1x/2x/4x` preserved |
| Physical Space Vehicles | `src/office25d/physicalAmbientSim.ts` (`advanceFrame`) | `ambientSpeedScale[simSpeed]` (`0..1.95x`), 30 Hz fixed step | Ignored Time-Lapse acceleration; froze if started while paused |
| Physical Space Pedestrians | `src/office25d/physicalAmbientSim.ts` (`advanceFrame`) | Wall-clock `clampedRealDt` at fixed 60 Hz | Completely ignored `simSpeed` and Time-Lapse acceleration |
| Physical Space 24h Traffic Schedule | `src/office25d/physicalAmbientSim.ts` (`onClockTick`) | `gameClockScheduler` (1 Hz) | Skipped spawning if paused; only ran once per real second |
| Physical Space Founder & Interior Props | `src/office25d/PhysicalSpaceCanvas25D.tsx`, `src/office25d/characterRenderer.ts` | Wall-clock `now / 1000` for animations; `Math.min(2.2, simSpeed)` for walking | Did not accelerate above 2.2x; had no sleeping state on apartment bed |
| Physical Space Sky & Day/Night Lighting | `src/office25d/PhysicalSpaceCanvas25D.tsx`, `src/office25d/physicalApartmentMap.ts` | Static daylight | No continuous night → dawn → morning transition during Sleep or evening Fast Forward |
| Virtual Studio & Build Studio Bots | `src/office25d/VirtualOfficeCanvas25D.tsx` | Raw wall-clock `dtSec * 2.6` | Ignored Pause, `2x`/`4x`, and Time-Lapse acceleration |
| Virtual Studio & Build Studio Props/Monitors/Robots | `src/office25d/VirtualOfficeCanvas25D.tsx` | Raw wall-clock `now / 1000` | Ignored Pause, normal speed multipliers, and acceleration |
| Virtual Studio & Build Studio Sky/Lighting | `src/office25d/VirtualOfficeCanvas25D.tsx`, `src/office25d/virtualOfficeTowerMap.ts` | Static daylight | No continuous time-of-day atmospheric sync with `GameClock` |
| Camera Pan/Zoom, Build Ghosts, Menus & Inputs | `src/office25d/isoCamera.ts`, React UI | Wall-clock `frameDtSec` (1x real time) | Correctly real-time (must remain 1x) |
| Real Asynchronous Operations | Promises / timers / Tauri IPC | Real-time runtime | Decoupled from simulated clock (must remain unaffected) |

---

## 2. Centralized Global World Time-Scale Architecture

Implemented in `src/core/clock/worldTimeScale.ts` (exported via `src/core/clock/index.ts`), strictly separating four time domains:

1. **Authoritative Simulation Time (`simTimeScale`, `simMinutesPerRealSec`)**:
   - Normal speeds unchanged: `Pause (0x)`, `0.5x`, `1x (1 sim min / real sec)`, `2x`, `4x`.
   - Acceleration (`+1h`, `+2h`, `+5h`, `Sleep`): derived directly from `requestedSimSpan / plannedRealDuration`:
     - `+1h` (`60m` in `2.4s`): `25x` simulation rate (`worldMotionScale ≈ 8.05x`).
     - `+2h` (`120m` in `3.4s`): `35.3x` simulation rate (`worldMotionScale ≈ 9.1x`).
     - `+5h` (`300m` in `5.0s`): `60x` simulation rate (`worldMotionScale ≈ 10.7x`).
     - `Sleep` (`4.2s–6.5s` scaled by span to strictly next `08:00`): up to `~107x` simulation rate (`worldMotionScale ≈ 12.4x`, capped safely at `13.5x`).
2. **World Motion & Animation Time (`worldMotionScale`, `worldAnimScale`, `advanceWorldAnimTime`)**:
   - Derived smoothly via a bounded logarithmic curve from `simTimeScale` (`deriveWorldMotionScale` / `deriveWorldAnimScale`) so all visible world entities accelerate noticeably and monotonically (`1x < 2x < 4x < +1h < +2h < +5h < Sleep`) while staying physics-safe.
   - Freezes cleanly to `0` on Pause.
3. **Rendering & UI Time (`uiTimeScale: 1`)**:
   - Camera pan/zoom (`stepSmoothCamera`), Build Studio hover/placement ghosts, menus, tooltips, and text inputs remain strictly at `1.0x` real time.
4. **Zero-Overhead Live World Time Bus (`worldTimeBus`)**:
   - Synchronized by `src/App.tsx` whenever `GameClock` or transient acceleration sessions start, step, complete, or cancel.
   - Sampled at 60 FPS inside both 2.5D canvases (`worldTimeBus.sampleFrame(now)`) providing live `WorldTimeScaleSnapshot`, strictly bounded monotonic `visualSimEpochMs`, and continuous `DayNightAtmosphere` without extra React re-renders.

---

## 3. World Systems Connected to Global Time Acceleration

- **Physical Space (`src/office25d/PhysicalSpaceCanvas25D.tsx`, `src/office25d/physicalAmbientSim.ts`, `src/office25d/characterRenderer.ts`)**:
  - **Vehicles & Pedestrians**: Both now advance via `worldTime.worldMotionScale` using safe fixed-timestep substeps (`1/30s` vehicles, `1/60s` pedestrians) and dynamic substep caps (`substepConfig`). Even if acceleration begins while paused, vehicles and pedestrians smoothly accelerate and 24-hour population density updates every 15 simulated minutes (quiet overnight streets → lively 08:00 morning ramp).
  - **Founder Character & Sleep State**: Founder idle wandering, walking, prop animations, and outdoor Café/Delivery shifts advance using `worldAnimTimeSec` and `worldMotionScale`. During **Sleep**, the Founder enters the new `'sleeping'` pose tucked on the apartment bed (`phys_bed_single` / `phys_bed_double`, or Stage 3+ lounge sofa fallback) with rhythmic breathing and animated `Zzz` bubbles while the night passes around them.
  - **Continuous 24-Hour Day/Night Atmosphere**: `computeDayNightAtmosphere(visualSimEpochMs)` drives sky horizon tint, sunset/sunrise warmth, twinkling night stars, moon/sun arc, warm apartment interior illumination, bedside nightlight glow during Sleep, and nighttime vehicle headlights.
- **Virtual Studio & Build Studio (`src/office25d/VirtualOfficeCanvas25D.tsx`)**:
  - **AI Bot Agents**: Movement along discrete A* paths now uses `stepBotAlongPath(...)` scaled by `worldTime.worldMotionScale` with max per-substep tile cap (`0.4` tiles), visibly racing along hallways without corner-cutting, wall clipping, or destination overshoot. Freezes cleanly when paused.
  - **Workstations, Monitors, Server Racks & Robots**: Driven by simulation-scaled `worldAnimTimeSec` instead of raw wall-clock `now / 1000`.
  - **Day/Night Sync**: `drawWorldDayNightOverlay(...)` renders synchronized time-of-day atmospheric lighting and warm office floorplate illumination prior to Build Studio ghost overlays so construction previews stay crisp even at night.
  - **Background Visibility**: Both canvases continue rendering during active acceleration even if triggered from an open floating window (e.g., Projects panel).

---

## 4. Safety, Stability & Big Ambitions-Style Clock UX

- **No Separate Time-Lapse Panel or Progress Card**: Completely removed the separate floating `.hud-timelapse-bar` and progress track from `src/components/TimeStatusHud.tsx` and `src/index.css`. The existing bottom-right Game Clock (`.hud-time-cluster`) remains in its exact original position, visual identity, and proportions, with only a subtle inline border/text accent while fast-forwarding.
- **Native Rapid Clock Stepping (~30 Hz)**: Upgraded `TIME_LAPSE_STEP_INTERVAL_MS` to `33ms` in `src/core/clock/timeLapse.ts` so the existing `<span data-testid="hud-clock-time">` and `<div data-testid="hud-clock-date">` visibly tick smoothly through individual intermediate minutes and roll cleanly across midnight (`23:59 → 00:00`) in lockstep with actual simulation commits.
- **Zero Mid-Skip Notification Spam**: Intermediate toast notifications produced during fast-forward are deferred in `src/App.tsx` so popups do not interrupt or clutter the screen while time accelerates.
- **No Teleporting / Clipping / Path Breakage**: Fixed substeps (`1/30s` vehicles, `1/60s` pedestrians, `0.4`-tile bot substeps) preserve every spatial invariant (validated by `PhysicalAmbientSimulation.validateSimulationState()` returning 0 errors under full `+5h` acceleration).
- **Sleep UX**: Confirming Sleep immediately dismisses the modal and reveals the Founder sleeping on bed while the existing Game Clock races through night → dawn → strictly next `08:00`.
- **Native Cancellation, Concurrency & Save/Load**:
  - Clicking the active `+1h` / `+2h` / `+5h` / `Sleep` button again, clicking `Pause` / `0.5x` / `1x` / `2x` / `4x`, or pressing `Space` or `Escape` immediately cancels at the exact committed `simEpochMs`, restores prior speed/pause state, syncs `worldTimeBus`, preserves all processed events, and never rolls back.
  - Normal `1s` GameClock loop explicitly yields while an acceleration session is active (`timeLapseRef.current !== null`), preventing double-ticking.
  - Transient acceleration state is never serialized into `GameState` or save files.

---

## 5. Verification Results

### Automated Test Suites (Vitest)
Executed:
```bash
npm --prefix vibe-code-simulator-demo run test -- --run \
  src/core/clock/__tests__/ \
  src/office25d/__tests__/physicalAmbientSim.test.ts \
  src/office25d/__tests__/buildStudioCameraAndAlignment.test.ts \
  src/core/demo/__tests__/ \
  src/core/academy/__tests__/academyProgression.test.ts \
  src/core/products/__tests__/productFeedbackIteration.test.ts
```
**Result**: **9 test files passed, 117 / 117 tests passed**, including:
- `src/core/clock/__tests__/globalWorldAcceleration.test.ts` (**14 tests** covering normal `1x/2x/4x`, `+1h/+2h/+5h` scaling, Physical Space vehicle/pedestrian acceleration + 0 collision/boundary violations, Virtual Studio L-corner bot pathing acceleration, world animation scaling vs `uiTimeScale === 1`, 24h day/night lighting sync, job/payment completion once, all 5 Sleep edge cases to strictly next `08:00`, cancellation & `worldTimeBus` sync, save/load isolation, real async op isolation, pause override, ~30 Hz minute-by-minute midnight clock sweep, and zero separate time-lapse panel/progress card in `TimeStatusHud.tsx`).
- `src/core/clock/__tests__/dualTimeLapse.test.ts` (**29 tests** verifying project timers, provider quota/subscription resets, daily recovery once, Sleep edge cases, cancellation, and Demo restrictions).
- `src/office25d/__tests__/physicalAmbientSim.test.ts` (**7 tests** verifying 60-second neighborhood traffic/pedestrian safety invariants).
- `src/office25d/__tests__/buildStudioCameraAndAlignment.test.ts` (**5 tests**).
- `src/core/demo/__tests__/` + `academyProgression.test.ts` + `productFeedbackIteration.test.ts` (**62 tests**).

### Production Demo Build & Branding Audit
Executed:
```bash
npm --prefix vibe-code-simulator-demo run build:demo
npm --prefix vibe-code-simulator-demo run audit:branding -- --check-dist
```
- `build:demo`: **PASSED** (`dist-demo/` built in 9.81s, 1,859 modules transformed).
- `audit:branding -- --check-dist`: **PASSED** (`providers checked: 13, checkDist: true`, zero real-world AI brand leaks).

### Honest Environment Limitation Note
- This workspace runs in a Linux container without a local Chromium/Playwright binary or Rust/Windows Tauri toolchain (`which chromium google-chrome playwright cargo rustc` returned none installed). Therefore, interactive GUI screenshot capture and native Windows Tauri `.exe` packaging/launch were **not** executed in this container and should be run on a Windows dev machine with Tauri + WebView2 to visually capture the running clock and canvas frames.

---

## 6. Demo Edition Scope Compliance

All changes were strictly scoped to `vibe-code-simulator-demo/`. The Demo Edition two-product launch cap, Website & Mobile App category restrictions, locked AI Router, curated Demo Academy/catalog content, and isolated Demo save slots remain intact and verified by automated tests.
