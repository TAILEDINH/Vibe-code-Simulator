import { describe, expect, it } from 'vitest';
import { getPhysicalNeighborhoodLayout } from '../physicalNeighborhoodLayout';
import {
  DEFAULT_PHYSICAL_AMBIENT_CONFIG,
  PhysicalAmbientSimulation,
  computeDailyTrafficTargets,
  computeOutdoorWorkVisualState,
  findPedestrianPath,
  getPhysicalPedestrianNavGraph,
  getPhysicalRoadNetworkGraph,
} from '../physicalAmbientSim';

describe('Physical Space Ambient Vehicle Traffic & Pedestrian Simulation', () => {
  it('builds authoritative road lanes, smooth turns, crosswalks, and pedestrian A* graph from PhysicalNeighborhoodLayout', () => {
    const layout = getPhysicalNeighborhoodLayout(6, 5, false);
    const roadGraph = getPhysicalRoadNetworkGraph(layout);
    const pedGraph = getPhysicalPedestrianNavGraph(layout);

    expect(roadGraph.intersections.length).toBe(16);
    expect(roadGraph.crosswalks.length).toBe(64);
    expect(roadGraph.entrySegmentIds.length).toBe(16);

    const routeToPark = findPedestrianPath(
      pedGraph,
      'dest_player_apartment_entry',
      'dest_park_parcel_3_1'
    );
    expect(routeToPark.length).toBeGreaterThanOrEqual(6);
  });

  it('obeys GameClock pause & speed multiplier policy without teleporting', () => {
    const layout = getPhysicalNeighborhoodLayout(6, 5, false);
    const sim = new PhysicalAmbientSimulation(layout, {}, 4242);

    const before = sim.getRenderSnapshot().vehicles.map((v) => ({ id: v.id, x: v.x, y: v.y }));
    sim.advanceFrame(0.08, 1, true);
    sim.advanceFrame(0.08, 0, false);
    sim.onClockTick(1, true);
    const afterPause = sim.getRenderSnapshot().vehicles;
    expect(afterPause.length).toBe(before.length);
    for (let i = 0; i < before.length; i++) {
      expect(afterPause[i]!.x).toBe(before[i]!.x);
      expect(afterPause[i]!.y).toBe(before[i]!.y);
    }

    // Running at 4x speed advances smoothly using clamped ambient speed scale
    sim.advanceFrame(0.05, 4, false);
    const afterFast = sim.getRenderSnapshot().vehicles;
    const movedCount = afterFast.filter((v, idx) => Math.hypot(v.x - before[idx]!.x, v.y - before[idx]!.y) > 0.01).length;
    expect(movedCount).toBeGreaterThan(0);
  });

  it('maintains zero spatial or collision violations across an extended 60-second neighborhood session', () => {
    const layout = getPhysicalNeighborhoodLayout(6, 5, false);
    const sim = new PhysicalAmbientSimulation(layout, DEFAULT_PHYSICAL_AMBIENT_CONFIG, 9001);

    let sawTurn = false;
    let sawCrosswalk = false;
    const dt = 1 / 30;
    for (let step = 1; step <= 1800; step++) {
      sim.stepSimulation(dt);
      if (step % 30 === 0) sim.onClockTick(1, false);
      if (sim.getVehicles().some((v) => v.phase === 'turn')) sawTurn = true;
      if (sim.getPedestrians().some((p) => p.state === 'crossing')) sawCrosswalk = true;
      if (step % 20 === 0) {
        const report = sim.validateSimulationState();
        expect(report.errors).toEqual([]);
        expect(report.valid).toBe(true);
        expect(report.metrics.vehicleCount).toBeLessThanOrEqual(sim.config.maxVehicles);
        expect(report.metrics.pedestrianCount).toBeLessThanOrEqual(sim.config.maxPedestrians);
      }
    }

    expect(sawTurn).toBe(true);
    expect(sawCrosswalk).toBe(true);
  });

  it('keeps pedestrian locomotion free of backward snaps, jumps, and animation desync across 60 FPS, 30 FPS, irregular dt, crowds, and replans', () => {
    const layout = getPhysicalNeighborhoodLayout(6, 5, false);
    const pedGraph = getPhysicalPedestrianNavGraph(layout);

    const runScenario = (
      frameDts: number[],
      opts: { maxPedestrians?: number; targetPedestrians?: number; triggerReplan?: boolean } = {}
    ) => {
      const sim = new PhysicalAmbientSimulation(
        layout,
        {
          ...(opts.maxPedestrians ? { maxPedestrians: opts.maxPedestrians } : {}),
          ...(opts.targetPedestrians ? { targetPedestrians: opts.targetPedestrians } : {}),
        },
        20260611
      );
      sim.onClockTick(1, false, Date.UTC(2026, 5, 1, 10, 0));

      const prev = new Map<string, { x: number; y: number; dx: number; dy: number; walkPhase: number }>();
      let backwardSnaps = 0;
      let largeJumps = 0;
      let walkPhaseStalls = 0;
      let strideFreezes = 0;
      let maxReplanJump = 0;

      for (let i = 0; i < frameDts.length; i++) {
        const dt = frameDts[i]!;
        if (i % 30 === 0) sim.onClockTick(1, false, Date.UTC(2026, 5, 1, 10, 0) + i * 1000);
        if (opts.triggerReplan && i === Math.floor(frameDts.length * 0.5)) {
          const peds = sim.getPedestrians();
          for (let k = 0; k < Math.min(8, peds.length); k++) {
            const p = peds[k]!;
            const bx = p.x;
            const by = p.y;
            const goal = pedGraph.destinationIds[(k * 7 + 3) % pedGraph.destinationIds.length]!;
            sim.replanPedestrianPath(p.id, goal);
            maxReplanJump = Math.max(maxReplanJump, Math.hypot(p.x - bx, p.y - by));
          }
        }
        sim.advanceFrame(dt, 1, false);
        const snap = sim.getRenderSnapshot();
        for (const p of snap.pedestrians) {
          const pr = prev.get(p.id);
          if (pr) {
            const dx = p.x - pr.x;
            const dy = p.y - pr.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0.12) largeJumps++;
            const prevDist = Math.hypot(pr.dx, pr.dy);
            if (prevDist > 0.004 && dist > 0.008) {
              const dot = (dx * pr.dx + dy * pr.dy) / (dist * prevDist);
              if (dot < -0.5 && dist > 0.04) backwardSnaps++;
            }
            if (dist > 0.004 && Math.abs(p.walkPhase - pr.walkPhase) < 1e-6) {
              walkPhaseStalls++;
            }
            const strideGain = Math.min(1, Math.max(0, p.moveSpeed / 0.32));
            if (dist < 0.0005 && strideGain > 0.25 && Math.abs(Math.sin(p.walkPhase)) > 0.2) {
              strideFreezes++;
            }
            prev.set(p.id, { x: p.x, y: p.y, dx, dy, walkPhase: p.walkPhase });
          } else {
            prev.set(p.id, { x: p.x, y: p.y, dx: 0, dy: 0, walkPhase: p.walkPhase });
          }
        }
        if (i % 60 === 0) {
          const report = sim.validateSimulationState();
          expect(report.errors).toEqual([]);
          expect(report.valid).toBe(true);
        }
      }

      expect(backwardSnaps).toBe(0);
      expect(largeJumps).toBe(0);
      expect(walkPhaseStalls).toBe(0);
      expect(strideFreezes).toBe(0);
      expect(maxReplanJump).toBe(0);
    };

    runScenario(Array(1200).fill(1 / 60));
    runScenario(Array(600).fill(1 / 30));
    runScenario(Array.from({ length: 480 }, (_, i) => [0.012, 0.033, 0.016, 0.055, 0.008, 0.042][i % 6]!));
    runScenario(Array(600).fill(1 / 60), { triggerReplan: true });
    runScenario(Array(600).fill(1 / 60), { maxPedestrians: 48, targetPedestrians: 42 });
  });

  it('decouples pedestrian locomotion velocity from GameClock speed multipliers (0.25x to 4x)', () => {
    const layout = getPhysicalNeighborhoodLayout(6, 5, false);
    const baseEpoch = Date.UTC(2026, 5, 1, 10, 0);
    const distances: number[] = [];

    for (const sp of [0.25, 0.5, 1, 2, 4] as const) {
      const sim = new PhysicalAmbientSimulation(layout, {}, 20260611);
      sim.onClockTick(1, false, baseEpoch);
      for (let i = 0; i < 60; i++) sim.advanceFrame(1 / 60, 1, false);

      const startSnap = sim.getRenderSnapshot();
      const prevMap = new Map(startSnap.pedestrians.map((p) => [p.id, { x: p.x, y: p.y }]));
      let totalDist = 0;
      for (let i = 0; i < 60; i++) {
        sim.advanceFrame(1 / 60, sp, false);
        for (const p of sim.getRenderSnapshot().pedestrians) {
          const pr = prevMap.get(p.id);
          if (pr) totalDist += Math.hypot(p.x - pr.x, p.y - pr.y);
          prevMap.set(p.id, { x: p.x, y: p.y });
        }
      }
      distances.push(totalDist / Math.max(1, startSnap.pedestrians.length));
    }

    const baseDist = distances[2]!; // 1x reference
    for (const d of distances) {
      expect(Math.abs(d - baseDist)).toBeLessThan(0.03);
    }
  });

  it('follows the 24-hour day/evening/night/dawn schedule, handles sleep jumps, and trims night-load startup', () => {
    const layout = getPhysicalNeighborhoodLayout(6, 5, false);

    // 1. Schedule target curve checks
    const day = computeDailyTrafficTargets(11, 12, 22);
    const eve = computeDailyTrafficTargets(19.5, 12, 22);
    const windDown = computeDailyTrafficTargets(23, 12, 22);
    const night = computeDailyTrafficTargets(2.5, 12, 22);
    const dawn = computeDailyTrafficTargets(7.5, 12, 22);
    expect(day.phase).toBe('daytime_peak');
    expect(eve.phase).toBe('evening_taper');
    expect(eve.targetPedestrians).toBeLessThan(day.targetPedestrians);
    expect(windDown.phase).toBe('late_wind_down');
    expect(windDown.allowNewSpawns).toBe(false);
    expect(night.phase).toBe('overnight_quiet');
    expect(night.targetVehicles).toBeLessThanOrEqual(1);
    expect(night.targetPedestrians).toBeLessThanOrEqual(1);
    expect(dawn.phase).toBe('morning_ramp');
    expect(dawn.targetPedestrians).toBeGreaterThan(night.targetPedestrians);

    // 2. Loading directly into 02:30 AM syncs initial seeded population down cleanly
    const simNightStart = new PhysicalAmbientSimulation(layout, DEFAULT_PHYSICAL_AMBIENT_CONFIG, 777);
    simNightStart.onClockTick(1, false, Date.UTC(2026, 5, 1, 2, 30));
    expect(simNightStart.getVehicles().length).toBeLessThanOrEqual(1);
    expect(simNightStart.getPedestrians().length).toBeLessThanOrEqual(1);

    // 3. Sleep jump 23:30 -> 08:00 next morning wakes streets back up
    simNightStart.onClockTick(1, false, Date.UTC(2026, 5, 1, 23, 30));
    simNightStart.onClockTick(1, false, Date.UTC(2026, 5, 2, 8, 0));
    expect(simNightStart.getVehicles().length).toBeGreaterThanOrEqual(4);
    expect(simNightStart.getPedestrians().length).toBeGreaterThanOrEqual(6);
    expect(simNightStart.validateSimulationState().valid).toBe(true);
  });

  it('caches the Corner Cafe outdoor work route cleanly without per-frame A* allocation', () => {
    const layout = getPhysicalNeighborhoodLayout(6, 5, false);
    const sim = new PhysicalAmbientSimulation(layout, DEFAULT_PHYSICAL_AMBIENT_CONFIG, 1234);
    const pts1 = sim.getOrBuildCafeRoutePts();
    const pts2 = sim.getOrBuildCafeRoutePts();
    expect(pts1.length).toBeGreaterThanOrEqual(2);
    expect(pts2).toBe(pts1);
    const out = computeOutdoorWorkVisualState(sim, 'cafe', 0.1, 1.5);
    expect(out.mode).toBe('cafe');
    expect(out.phase).toBe('commuting_out');
    expect(Number.isFinite(out.x)).toBe(true);
    expect(Number.isFinite(out.y)).toBe(true);
  });

  it('prevents permanent intersection deadlocks under heavy traffic, 2x/4x speeds, Fast Forward, and Sleep jumps', () => {
    const layout = getPhysicalNeighborhoodLayout(6, 5, false);
    const sim = new PhysicalAmbientSimulation(
      layout,
      {
        ...DEFAULT_PHYSICAL_AMBIENT_CONFIG,
        maxVehicles: 19,
        maxPedestrians: 40,
      },
      20261220
    );

    let simEpoch = Date.UTC(2026, 5, 1, 10, 0, 0);
    sim.onClockTick(1, false, simEpoch);

    const lastPos = new Map<string, { x: number; y: number; stationarySec: number }>();
    let maxStationarySec = 0;

    // Simulate 90 seconds of heavy mixed 1x / 2x / 4x traffic plus Fast Forward (+1h, +2h, +5h) & Sleep (+8h) jumps
    const speeds = [1, 2, 4] as const;
    for (let sec = 0; sec < 90; sec++) {
      const speed = speeds[sec % speeds.length]!;

      // Inject Fast Forward & Sleep jumps mid-session
      if (sec === 25) simEpoch += 1 * 3600_000;
      else if (sec === 45) simEpoch += 2 * 3600_000;
      else if (sec === 60) simEpoch += 5 * 3600_000;
      else if (sec === 75) simEpoch += 8 * 3600_000;
      else simEpoch += 60_000;

      sim.onClockTick(speed, false, simEpoch);

      for (let f = 0; f < 30; f++) {
        sim.advanceFrame(1 / 30, speed, false);
      }

      const report = sim.validateSimulationState();
      expect(report.errors).toEqual([]);
      expect(report.valid).toBe(true);

      // Track if any vehicle ever permanently freezes in place
      for (const v of sim.getVehicles()) {
        const prev = lastPos.get(v.id);
        if (prev) {
          const moved = Math.hypot(v.x - prev.x, v.y - prev.y);
          const nextStat = moved < 0.05 ? prev.stationarySec + 1 : 0;
          maxStationarySec = Math.max(maxStationarySec, nextStat);
          lastPos.set(v.id, { x: v.x, y: v.y, stationarySec: nextStat });
        } else {
          lastPos.set(v.id, { x: v.x, y: v.y, stationarySec: 0 });
        }
      }
    }

    // No vehicle should ever be permanently deadlocked at an intersection
    expect(maxStationarySec).toBeLessThan(15);
  });

  it('spawns varied urban vehicle archetypes (including scooter, motorcycle, bicycle, compact_car) and lively pedestrians', () => {
    const layout = getPhysicalNeighborhoodLayout(6, 5, false);
    const seenArchetypes = new Set<string>();
    const seenPedTopColors = new Set<string>();

    for (let seed = 100; seed < 120; seed++) {
      const sim = new PhysicalAmbientSimulation(
        layout,
        { maxVehicles: 19, maxPedestrians: 40 },
        seed
      );
      for (const v of sim.getVehicles()) seenArchetypes.add(v.style.archetype);
      for (const p of sim.getPedestrians()) seenPedTopColors.add(p.appearance.topColor);
    }

    expect(seenArchetypes.has('compact_car')).toBe(true);
    expect(seenArchetypes.has('compact_hatch')).toBe(true);
    expect(seenArchetypes.has('sedan')).toBe(true);
    expect(seenArchetypes.has('small_suv')).toBe(true);
    expect(seenArchetypes.has('delivery_van')).toBe(true);
    expect(seenArchetypes.has('scooter')).toBe(true);
    expect(seenArchetypes.has('motorcycle')).toBe(true);
    expect(seenArchetypes.has('bicycle')).toBe(true);
    expect(seenPedTopColors.size).toBeGreaterThanOrEqual(12);
  });
});


