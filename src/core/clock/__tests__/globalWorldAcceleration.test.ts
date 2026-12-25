import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../../config/balance';
import { createInitialState, advanceGameTime, startWorkShiftAction } from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  advanceWorldAnimTime,
  cancelTimeLapseSession,
  computeDayNightAtmosphere,
  computeWorldTimeScale,
  createTimeLapseSession,
  ONE_MINUTE_MS,
  setClockSpeed,
  simClockToCalendarView,
  stepBotAlongPath,
  stepTimeLapseSession,
  TIME_LAPSE_STEP_INTERVAL_MS,
  worldTimeBus,
} from '../index';
import { getPhysicalNeighborhoodLayout } from '../../../office25d/physicalNeighborhoodLayout';
import { PhysicalAmbientSimulation } from '../../../office25d/physicalAmbientSim';
import type { GameState } from '../../../types/game';

function makeStateAt(
  year: number,
  month1Based: number,
  day: number,
  hour: number,
  minute: number,
  speed: 0 | 0.5 | 1 | 2 | 4 = 1,
  paused = false
): GameState {
  const base = createInitialState('en-US');
  const epoch = Date.UTC(year, month1Based - 1, day, hour, minute, 0);
  return {
    ...base,
    gameClock: {
      ...base.gameClock,
      simEpochMs: epoch,
      paused,
      speedMultiplier: paused ? 0 : speed,
      lastNonZeroSpeed: speed === 0 ? 1 : speed,
      lastRealTickMs: 1_000_000,
    },
  };
}

function runSessionToCompletion(
  initialState: GameState,
  kind: 'plus_1h' | 'plus_2h' | 'plus_5h' | 'sleep',
  startRealMs = 2_000_000,
  stepMs = 65
) {
  let state = initialState;
  let session = createTimeLapseSession(state, kind, startRealMs);
  expect(session).not.toBeNull();
  let now = startRealMs;
  let steps = 0;
  let guard = 0;

  while (session && guard < 400) {
    guard++;
    now += stepMs;
    const res = stepTimeLapseSession(state, session, now, advanceGameTime);
    state = res.nextState;
    session = res.nextSession;
    steps++;
    if (res.completed) break;
  }

  return { state, steps, finalRealMs: now };
}

describe('Global World Time Acceleration (Big Ambitions-style)', () => {
  it('1. preserves normal 1x, 2x, 4x speeds & pause semantics unchanged', () => {
    const pausedSnap = computeWorldTimeScale({
      gameClock: { paused: true, speedMultiplier: 0 },
      activeSession: null,
    });
    const s1 = computeWorldTimeScale({
      gameClock: { paused: false, speedMultiplier: 1 },
      activeSession: null,
    });
    const s2 = computeWorldTimeScale({
      gameClock: { paused: false, speedMultiplier: 2 },
      activeSession: null,
    });
    const s4 = computeWorldTimeScale({
      gameClock: { paused: false, speedMultiplier: 4 },
      activeSession: null,
    });

    expect(pausedSnap.mode).toBe('paused');
    expect(pausedSnap.simTimeScale).toBe(0);
    expect(pausedSnap.worldMotionScale).toBe(0);
    expect(pausedSnap.worldAnimScale).toBe(0);
    expect(pausedSnap.uiTimeScale).toBe(1);

    expect(s1.mode).toBe('normal');
    expect(s1.simTimeScale).toBe(1);
    expect(s1.simMinutesPerRealSec).toBe(BALANCE.clockSpeeds[1]);
    expect(s1.worldMotionScale).toBe(1);
    expect(s1.uiTimeScale).toBe(1);

    expect(s2.simTimeScale).toBe(2);
    expect(s4.simTimeScale).toBe(4);
    expect(s1.worldMotionScale).toBeLessThan(s2.worldMotionScale);
    expect(s2.worldMotionScale).toBeLessThan(s4.worldMotionScale);
  });

  it('2. derives smooth, bounded global acceleration scales for +1h, +2h, +5h, and Sleep', () => {
    const eveningState = makeStateAt(2026, 7, 7, 23, 0, 1, false);
    const s1h = createTimeLapseSession(eveningState, 'plus_1h', 10_000)!;
    const s2h = createTimeLapseSession(eveningState, 'plus_2h', 10_000)!;
    const s5h = createTimeLapseSession(eveningState, 'plus_5h', 10_000)!;
    const sSleep = createTimeLapseSession(eveningState, 'sleep', 10_000)!;

    const w1h = computeWorldTimeScale({ gameClock: eveningState.gameClock, activeSession: s1h });
    const w2h = computeWorldTimeScale({ gameClock: eveningState.gameClock, activeSession: s2h });
    const w5h = computeWorldTimeScale({ gameClock: eveningState.gameClock, activeSession: s5h });
    const wSleep = computeWorldTimeScale({ gameClock: eveningState.gameClock, activeSession: sSleep });

    expect(w1h.mode).toBe('accelerating');
    expect(w1h.isSleeping).toBe(false);
    expect(wSleep.isSleeping).toBe(true);

    // Authoritative simulation time scales rise strictly with requested span / duration
    expect(w1h.simTimeScale).toBeGreaterThan(20);
    expect(w2h.simTimeScale).toBeGreaterThan(w1h.simTimeScale);
    expect(w5h.simTimeScale).toBeGreaterThan(w2h.simTimeScale);
    expect(wSleep.simTimeScale).toBeGreaterThan(w5h.simTimeScale);

    // Physics-safe world motion scales increase monotonically and remain safely bounded
    expect(w1h.worldMotionScale).toBeGreaterThan(4.5);
    expect(w2h.worldMotionScale).toBeGreaterThan(w1h.worldMotionScale);
    expect(w5h.worldMotionScale).toBeGreaterThan(w2h.worldMotionScale);
    expect(wSleep.worldMotionScale).toBeGreaterThan(w5h.worldMotionScale);
    expect(wSleep.worldMotionScale).toBeLessThanOrEqual(13.5);

    // UI time scale NEVER accelerates
    expect(w1h.uiTimeScale).toBe(1);
    expect(w5h.uiTimeScale).toBe(1);
    expect(wSleep.uiTimeScale).toBe(1);
  });

  it('3. visibly accelerates Physical Space vehicles & pedestrians safely with zero spatial/collision violations', () => {
    const layout = getPhysicalNeighborhoodLayout(6, 5, false);
    const normalSim = new PhysicalAmbientSimulation(layout, {}, 20260601);
    const accelSim = new PhysicalAmbientSimulation(layout, {}, 20260601);

    const state = makeStateAt(2026, 7, 7, 10, 0, 1, false);
    const s5h = createTimeLapseSession(state, 'plus_5h', 10_000)!;
    const accelScale = computeWorldTimeScale({
      gameClock: state.gameClock,
      activeSession: s5h,
    });

    // Track initial positions of vehicles & pedestrians by id
    const initVeh = new Map(normalSim.getVehicles().map((v) => [v.id, { x: v.x, y: v.y }]));
    const initPed = new Map(normalSim.getPedestrians().map((p) => [p.id, { x: p.x, y: p.y }]));

    // Simulate 1.0 real second at 60 FPS (60 frames of 1/60s)
    const dt = 1 / 60;
    for (let f = 0; f < 60; f++) {
      normalSim.advanceFrame(dt, 1, false, {
        worldMotionScale: 1.0,
        maxVehicleSubsteps: 8,
        maxPedSubsteps: 10,
        isAccelerating: false,
      });
      accelSim.advanceFrame(dt, 1, false, {
        worldMotionScale: accelScale.worldMotionScale,
        maxVehicleSubsteps: accelScale.substepConfig.maxVehicleSubsteps,
        maxPedSubsteps: accelScale.substepConfig.maxPedSubsteps,
        isAccelerating: true,
      });
    }

    // Accelerated simulation must advance dramatically more simulated motion time
    expect(accelSim.getSimTimeSec()).toBeGreaterThan(normalSim.getSimTimeSec() * 6);

    // Verify zero teleporting, zero sidewalk/building clipping, zero vehicle-pedestrian collisions
    const normalReport = normalSim.validateSimulationState();
    const accelReport = accelSim.validateSimulationState();
    expect(normalReport.valid).toBe(true);
    expect(accelReport.valid).toBe(true);
    expect(accelReport.errors).toEqual([]);

    // Sanity check: vehicles actually moved substantially more under acceleration
    let normalMoved = 0;
    for (const v of normalSim.getVehicles()) {
      const start = initVeh.get(v.id);
      if (start) normalMoved += Math.hypot(v.x - start.x, v.y - start.y);
    }
    let accelMoved = 0;
    for (const v of accelSim.getVehicles()) {
      const start = initVeh.get(v.id);
      if (start) accelMoved += Math.hypot(v.x - start.x, v.y - start.y);
    }
    expect(initVeh.size).toBeGreaterThan(0);
    expect(initPed.size).toBeGreaterThan(0);
    expect(accelMoved).toBeGreaterThan(normalMoved * 2.5);
  });

  it('3b. visibly accelerates Virtual Studio agent pathing along corners without teleporting or overshooting', () => {
    // L-shaped corridor path: (0,0) -> (6,0) -> (6,6)
    const makePath = () => [
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
      { x: 4, y: 0 },
      { x: 5, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 1 },
      { x: 6, y: 2 },
      { x: 6, y: 3 },
      { x: 6, y: 4 },
      { x: 6, y: 5 },
      { x: 6, y: 6 },
    ];

    const pausedBot = { gx: 0, gy: 0, path: makePath(), pathIdx: 0 };
    const normalBot = { gx: 0, gy: 0, path: makePath(), pathIdx: 0 };
    const accelBot = { gx: 0, gy: 0, path: makePath(), pathIdx: 0 };

    const dt = 1 / 60;
    let normalDist = 0;
    let accelDist = 0;

    // 0.35s real time at 60fps
    for (let f = 0; f < 21; f++) {
      stepBotAlongPath(pausedBot, 2.6, dt, 0);
      normalDist += stepBotAlongPath(normalBot, 2.6, dt, 1.0);
      accelDist += stepBotAlongPath(accelBot, 2.6, dt, 10.5);

      // Must NEVER cut diagonally inside the L-corner (always either gy===0 or gx===6!)
      const onCorridor = Math.abs(accelBot.gy) < 1e-4 || Math.abs(accelBot.gx - 6) < 1e-4;
      expect(onCorridor).toBe(true);
    }

    expect(pausedBot.gx).toBe(0);
    expect(pausedBot.gy).toBe(0);
    expect(accelDist).toBeGreaterThan(normalDist * 6);
    // Accelerated bot arrives cleanly around the corner without overshooting (6,6)
    expect(accelBot.gx).toBeLessThanOrEqual(6);
    expect(accelBot.gy).toBeLessThanOrEqual(6);
  });

  it('4. scales world animations with worldAnimScale, freezes on Pause, and preserves UI time at 1x', () => {
    const dt = 0.016;
    let pausedAnim = 5.0;
    let normalAnim = 5.0;
    let accelAnim = 5.0;

    for (let i = 0; i < 60; i++) {
      pausedAnim = advanceWorldAnimTime(pausedAnim, dt, 0);
      normalAnim = advanceWorldAnimTime(normalAnim, dt, 1.0);
      accelAnim = advanceWorldAnimTime(accelAnim, dt, 9.0);
    }

    expect(pausedAnim).toBe(5.0);
    expect(normalAnim - 5.0).toBeCloseTo(60 * dt, 3);
    expect(accelAnim - 5.0).toBeCloseTo(60 * dt * 9.0, 2);
  });

  it('5. synchronizes continuous 24-hour day/night lighting & sky strictly with GameClock simEpochMs', () => {
    const midday = computeDayNightAtmosphere(Date.UTC(2026, 6, 7, 12, 30));
    const sunset = computeDayNightAtmosphere(Date.UTC(2026, 6, 7, 18, 15));
    const midnight = computeDayNightAtmosphere(Date.UTC(2026, 6, 8, 1, 30));
    const dawn = computeDayNightAtmosphere(Date.UTC(2026, 6, 8, 5, 45));
    const wake0800 = computeDayNightAtmosphere(Date.UTC(2026, 6, 8, 8, 0));

    expect(midday.phase).toBe('day');
    expect(midday.daylightFactor).toBeGreaterThan(0.95);
    expect(midday.starAlpha).toBe(0);
    expect(midday.windowGlowAlpha).toBe(0);

    expect(sunset.phase).toBe('golden');
    expect(sunset.warmthFactor).toBeGreaterThan(0.8);

    expect(midnight.phase).toBe('night');
    expect(midnight.nightFactor).toBeGreaterThan(0.9);
    expect(midnight.starAlpha).toBeGreaterThan(0.6);
    expect(midnight.windowGlowAlpha).toBeGreaterThan(0.7);
    expect(midnight.streetLampAlpha).toBeGreaterThan(0.75);

    expect(dawn.phase).toBe('dawn');
    expect(dawn.warmthFactor).toBeGreaterThan(0.7);
    expect(dawn.daylightFactor).toBeGreaterThan(midnight.daylightFactor);

    expect(wake0800.phase).toBe('morning');
    expect(wake0800.daylightFactor).toBeGreaterThan(0.85);
    expect(wake0800.starAlpha).toBe(0);
  });

  it('6-9. advances jobs/payments, daily recovery, and simulation timers accurately once during acceleration', () => {
    let state = makeStateAt(2026, 7, 7, 9, 0, 1, false);
    const cashBefore = state.money;
    const jobRes = startWorkShiftAction(state, 'job_cafe');
    expect(jobRes.error).toBeUndefined();
    state = jobRes.state;

    // Run +5h global acceleration so the part-time job finishes naturally along the timeline
    const completed = runSessionToCompletion(state, 'plus_5h');
    expect(completed.steps).toBeGreaterThan(20);
    expect(completed.state.gameClock.simEpochMs).toBe(
      Date.UTC(2026, 6, 7, 14, 0, 0)
    );
    // Payment credited once and shift marked completed
    expect(completed.state.money).toBeGreaterThan(cashBefore);
    const activeShifts = completed.state.gameClock.scheduledActivities.filter(
      (a) => a.type === 'work_shift' && a.status === 'in_progress'
    );
    expect(activeShifts).toHaveLength(0);
  });

  it('10. handles all 5 Sleep edge cases with exact next-08:00 arrival and full energy recovery', () => {
    const cases = [
      { from: [2026, 7, 7, 23, 0], expected: [2026, 7, 8, 8, 0] },
      { from: [2026, 7, 8, 0, 45], expected: [2026, 7, 8, 8, 0] },
      { from: [2026, 7, 8, 7, 45], expected: [2026, 7, 8, 8, 0] },
      { from: [2026, 7, 8, 8, 0], expected: [2026, 7, 9, 8, 0] },
      { from: [2026, 7, 8, 23, 30], expected: [2026, 7, 9, 8, 0] },
    ] as const;

    for (const c of cases) {
      const init = makeStateAt(c.from[0], c.from[1], c.from[2], c.from[3], c.from[4], 1, false);
      init.calendar.energy = 25;
      const done = runSessionToCompletion(init, 'sleep');
      const expectedMs = Date.UTC(
        c.expected[0],
        c.expected[1] - 1,
        c.expected[2],
        c.expected[3],
        c.expected[4],
        0
      );
      expect(done.state.gameClock.simEpochMs).toBe(expectedMs);
      expect(done.state.calendar.energy).toBe(BALANCE.maxEnergy);
      const view = simClockToCalendarView(done.state.gameClock.simEpochMs);
      expect(view.formattedClock24).toBe('08:00');
    }
  });

  it('11-12. cancellation stops cleanly at exact committed simEpochMs, preserves progress, and syncs worldTimeBus with zero concurrent ticking', () => {
    const init = makeStateAt(2026, 7, 7, 23, 0, 2, false);
    const startReal = 500_000;
    const session = createTimeLapseSession(init, 'sleep', startReal)!;
    worldTimeBus.sync({ gameClock: init.gameClock, activeSession: session, perfNowMs: 1000 });

    expect(worldTimeBus.sampleFrame(1500).worldTime.isSleeping).toBe(true);
    expect(worldTimeBus.sampleFrame(1500).worldTime.isAccelerating).toBe(true);
    expect(worldTimeBus.sampleFrame(1500).visualSimEpochMs).toBeGreaterThan(
      init.gameClock.simEpochMs
    );

    // Advance halfway (~2.0s real)
    let curState = init;
    let curSession = session;
    let now = startReal;
    for (let i = 0; i < 30; i++) {
      now += 65;
      const res = stepTimeLapseSession(curState, curSession, now, advanceGameTime);
      curState = res.nextState;
      if (!res.nextSession) break;
      curSession = res.nextSession;
    }

    const midEpoch = curState.gameClock.simEpochMs;
    expect(midEpoch).toBeGreaterThan(init.gameClock.simEpochMs);
    expect(midEpoch).toBeLessThan(session.targetSimEpochMs);

    // Cancel mid-Sleep
    const cancelled = cancelTimeLapseSession(curState, curSession, now);
    worldTimeBus.sync({
      gameClock: cancelled.nextState.gameClock,
      activeSession: null,
      perfNowMs: 3000,
    });

    expect(cancelled.nextState.gameClock.simEpochMs).toBe(midEpoch);
    // Restores pre-sleep normal 2x speed cleanly
    expect(cancelled.nextState.gameClock.speedMultiplier).toBe(2);
    expect(cancelled.nextState.gameClock.paused).toBe(false);
    expect(worldTimeBus.sampleFrame(3100).worldTime.isAccelerating).toBe(false);
    expect(worldTimeBus.sampleFrame(3100).worldTime.isSleeping).toBe(false);
    expect(worldTimeBus.sampleFrame(3100).visualSimEpochMs).toBe(midEpoch);
  });

  it('13. save/load never persists transient acceleration state and preserves exact committed timestamp without duplicating events', () => {
    const init = makeStateAt(2026, 7, 7, 10, 0, 1, false);
    const startReal = 900_000;
    const session = createTimeLapseSession(init, 'plus_5h', startReal)!;
    const mid = stepTimeLapseSession(init, session, startReal + 2000, advanceGameTime);
    const committedEpoch = mid.nextState.gameClock.simEpochMs;

    const raw = JSON.stringify(mid.nextState);
    expect(raw).not.toContain('plannedDurationRealMs');
    expect(raw).not.toContain('worldMotionScale');

    const loaded = parseAndApplyOffline(raw);
    expect(loaded).not.toBeNull();
    expect(loaded!.state.gameClock.simEpochMs).toBe(committedEpoch);
    expect(loaded!.state.gameClock.simEpochMs).toBeGreaterThan(init.gameClock.simEpochMs);
    expect(loaded!.state.gameClock.simEpochMs).toBeLessThan(session.targetSimEpochMs);
  });

  it('14. real-world async operations stay decoupled from simulated time scale', async () => {
    // Verify that starting/stepping accelerated simulation never mutates real Promise timing or uiTimeScale
    const init = makeStateAt(2026, 7, 7, 10, 0, 1, false);
    const session = createTimeLapseSession(init, 'plus_5h', Date.now())!;
    const snap = computeWorldTimeScale({ gameClock: init.gameClock, activeSession: session });
    expect(snap.uiTimeScale).toBe(1);

    let resolved = false;
    const asyncOp = new Promise<string>((resolve) => {
      setTimeout(() => {
        resolved = true;
        resolve('real_async_done');
      }, 15);
    });

    // Advancing 5 simulated hours synchronously must NOT falsely complete a pending real-time async Promise
    runSessionToCompletion(init, 'plus_5h');
    expect(resolved).toBe(false);
    const result = await asyncOp;
    expect(result).toBe('real_async_done');
    expect(resolved).toBe(true);
  });

  it('15. Pause speed override while accelerating stops immediately and freezes worldMotionScale to 0', () => {
    const init = makeStateAt(2026, 7, 7, 10, 0, 1, false);
    const session = createTimeLapseSession(init, 'plus_2h', 100_000)!;
    const stepped = stepTimeLapseSession(init, session, 101_000, advanceGameTime);
    const paused = cancelTimeLapseSession(stepped.nextState, stepped.nextSession!, 101_000, 0);

    expect(paused.nextState.gameClock.paused).toBe(true);
    expect(paused.nextState.gameClock.speedMultiplier).toBe(0);
    const afterSnap = computeWorldTimeScale({
      gameClock: paused.nextState.gameClock,
      activeSession: null,
    });
    expect(afterSnap.mode).toBe('paused');
    expect(afterSnap.worldMotionScale).toBe(0);
    expect(afterSnap.worldAnimScale).toBe(0);

    // Resuming 4x works cleanly afterward
    const resumedClock = setClockSpeed(paused.nextState.gameClock, 4, 102_000);
    const resumedSnap = computeWorldTimeScale({
      gameClock: resumedClock,
      activeSession: null,
    });
    expect(resumedSnap.mode).toBe('normal');
    expect(resumedSnap.simTimeScale).toBe(4);
    expect(resumedSnap.simMinutesPerRealSec).toBe(4 * BALANCE.clockSpeeds[1]);
    expect(ONE_MINUTE_MS).toBe(60_000);
  });

  it('16. ticks the existing Game Clock smoothly through intermediate minutes & crosses midnight cleanly at ~30 Hz', () => {
    expect(TIME_LAPSE_STEP_INTERVAL_MS).toBeLessThanOrEqual(40);

    const init = makeStateAt(2026, 7, 7, 23, 0, 1, false);
    let state = init;
    let session = createTimeLapseSession(state, 'sleep', 1_000_000)!;
    let now = 1_000_000;

    const seenClockStrings: string[] = [];
    const seenDates = new Set<string>();
    let guard = 0;

    while (session && guard < 400) {
      guard++;
      now += TIME_LAPSE_STEP_INTERVAL_MS;
      const res = stepTimeLapseSession(state, session, now, advanceGameTime);
      state = res.nextState;
      const v = simClockToCalendarView(state.gameClock.simEpochMs);
      if (seenClockStrings[seenClockStrings.length - 1] !== v.formattedClock24) {
        seenClockStrings.push(v.formattedClock24);
      }
      seenDates.add(v.formattedDateDdMmYyyy);
      session = res.nextSession!;
      if (res.completed) break;
    }

    // Must visibly sweep through > 80 distinct HH:MM readings rather than jumping directly
    expect(seenClockStrings.length).toBeGreaterThan(80);
    expect(seenClockStrings[seenClockStrings.length - 1]).toBe('08:00');
    // Must cross midnight from 07/07/2026 -> 08/07/2026
    expect(seenDates.has('07/07/2026')).toBe(true);
    expect(seenDates.has('08/07/2026')).toBe(true);
  });

  it('17. renders fast-forward directly on the existing Game Clock with zero separate time-lapse panel or progress card', () => {
    const hudPath = path.resolve(
      __dirname,
      '../../../components/TimeStatusHud.tsx'
    );
    const hudSrc = fs.readFileSync(hudPath, 'utf8');
    expect(hudSrc).toContain('data-testid="hud-time-cluster"');
    expect(hudSrc).toContain('data-testid="hud-clock-time"');
    expect(hudSrc).toContain('data-testid="hud-clock-date"');
    expect(hudSrc).not.toContain('hud-timelapse-bar');
    expect(hudSrc).not.toContain('hud-timelapse-indicator');
    expect(hudSrc).not.toContain('hud-timelapse-track');
    expect(hudSrc).not.toContain('hud-timelapse-fill');
  });
});
