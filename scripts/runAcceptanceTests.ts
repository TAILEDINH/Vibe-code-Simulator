/**
 * Comprehensive Automated Acceptance Test Suite (Phase 22 — Categories A through J)
 * Run via: npx tsx scripts/runAcceptanceTests.ts
 */
import assert from 'node:assert/strict';
import {
  USD_TO_VND_RATE,
  convertUSDToVND,
  convertVNDToUSD,
  formatCurrency,
  parseLocalizedCurrency,
} from '../src/i18n/format';
import {
  createInitialVirtualOfficeState,
  normalizeVirtualOfficeState,
  placeOfficeObject,
  createFreeformRoom,
} from '../src/core/office/officeBuilder';
import { findOfficePath } from '../src/core/office/officePathfinding';
import {
  CITY_DISTRICT_BUILDINGS,
  CITY_STREET_BANDS_X,
  CITY_STREET_BANDS_Y,
  VIRTUAL_ENV_BOUNDS,
  getVirtualTowerMapMetrics,
} from '../src/office25d/virtualOfficeTowerMap';
import { gridToScreen, screenToGridTile, tileCenterToScreen } from '../src/office25d/isoMath';
import {
  GROUND_ELEVATION_Z,
  OFFICE_ELEVATION_Z,
  OFFICE_FLOOR_INDEX,
  PHYSICAL_APARTMENT_ELEVATION_Z,
  STANDARD_FLOOR_HEIGHT_PX,
  projectWorld3D,
  screenToWorldAtZ,
} from '../src/office25d/worldElevation';
import { validateUrbanCityLayout } from '../src/office25d/urbanCityLayout';
import { getPhysicalMapMetrics } from '../src/office25d/physicalApartmentMap';
import {
  getPhysicalNeighborhoodLayout,
  validatePhysicalNeighborhoodLayout,
} from '../src/office25d/physicalNeighborhoodLayout';
import {
  PhysicalAmbientSimulation,
  findPedestrianPath,
  getPhysicalPedestrianNavGraph,
  getPhysicalRoadNetworkGraph,
} from '../src/office25d/physicalAmbientSim';
import {
  computeConversionBreakdown,
  settleSubscriptionBillingDay,
  validateMonetizationCombination,
} from '../src/core/products/businessEconomy';
import {
  buildFeatureSpecifications,
  computeDynamicProjectTokenBudget,
  computeFeatureUpdateTokenWorkload,
  evaluateProductQualityFromFeatures,
} from '../src/core/projects/tokenEconomy';
import {
  buildProductTeamsForProduct,
  computeDesignTeamHeadcount,
  computeSupportTeamHeadcount,
} from '../src/core/agents/productTeamArchitecture';
import {
  ACADEMY_LESSONS,
  completeAcademyLesson,
  createInitialAcademyState,
  getAcademyTrackSummary,
  getCanonicalAcademyProgress,
} from '../src/core/academy';
import {
  createInitialState,
  deleteAiAccountWithReassignmentAction,
  inspectAccountDependencies,
  sleepAndAdvanceDayAction,
  startMarketingActivityAction,
  switchActiveSpaceAction,
} from '../src/engine/simulation';
import { parseAndApplyOffline } from '../src/engine/storage';
import type { ProductBusinessMetrics, ProductRecord } from '../src/core/products';
import type { StudioProject } from '../src/core/projects';

let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`✅ PASS: ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`❌ FAIL: ${name}`);
    console.error(err);
  }
}

console.log('=== AI Factory Simulator — Acceptance Test Suite ===\n');

// A. Currency & Localization Integrity
runTest('A1. Exchange rate 1 USD = 26,000 VND and $140 -> 3.640.000 ₫', () => {
  assert.equal(USD_TO_VND_RATE, 26_000);
  assert.equal(convertUSDToVND(140), 3_640_000);
  assert.equal(convertVNDToUSD(3_640_000), 140);
  const viFormatted = formatCurrency(140, 'vi');
  assert.ok(!viFormatted.includes('$'), `Vietnamese currency must not contain $: ${viFormatted}`);
  assert.ok(viFormatted.includes('3.640.000') && viFormatted.includes('₫'), `Unexpected VI format: ${viFormatted}`);
  assert.equal(parseLocalizedCurrency('3.640.000 ₫', 'vi'), 140);
  assert.equal(parseLocalizedCurrency('$140', 'en'), 140);
});

// B. 32x32 Virtual Office, Legacy Migration & HQ Navigation Reset
runTest('B1. Virtual office defaults to 32x32 and migrates legacy 24x18 non-destructively', () => {
  const freshOffice = createInitialVirtualOfficeState(Date.UTC(2026, 5, 1, 8, 0));
  assert.equal(freshOffice.gridWidth, 32);
  assert.equal(freshOffice.gridHeight, 32);

  const legacy24x18 = {
    ...freshOffice,
    gridWidth: 24,
    gridHeight: 18,
    buildableBounds: { minX: 4, minY: 4, maxX: 18, maxY: 14 },
  };
  const migrated = normalizeVirtualOfficeState(legacy24x18, Date.UTC(2026, 5, 1, 8, 0));
  assert.equal(migrated.gridWidth, 32);
  assert.equal(migrated.gridHeight, 32);
  assert.ok(migrated.rooms.length >= 1, 'Starter room must be preserved');
});

runTest('B2. Switching back to Virtual HQ resets hierarchy view to root', () => {
  let state = createInitialState(Date.UTC(2026, 5, 1, 8, 0), 'vi');
  state = {
    ...state,
    activeSpace: 'physical',
    aiFactory: {
      ...(state.aiFactory!),
      activeView: 'product_studio',
      activeIndustryId: 'ind_1',
      activeProductId: 'prod_1',
    },
  };
  const switched = switchActiveSpaceAction(state, 'virtual');
  assert.equal(switched.activeSpace, 'virtual');
  assert.equal(switched.aiFactory?.activeView, 'root');
  assert.equal(switched.aiFactory?.activeIndustryId, null);
  assert.equal(switched.aiFactory?.activeProductId, null);
});

runTest('B3. 32x32 grid 1:1 projection, Floor-42 world XYZ elevation, grounded urban masterplan & placement/pathing', () => {
  const m = getVirtualTowerMapMetrics(32, 32, 1.0);
  assert.equal(m.gridW, 32);
  assert.equal(m.gridH, 32);
  assert.equal(m.gridCellCount, 1024);
  assert.equal(m.floorNumber, OFFICE_FLOOR_INDEX);
  assert.equal(m.officeElevationZ, OFFICE_FLOOR_INDEX * STANDARD_FLOOR_HEIGHT_PX);
  assert.ok(m.floorNumber >= 40 && m.floorNumber <= 45, `Expected floor 40-45, got ${m.floorNumber}`);
  assert.ok(VIRTUAL_ENV_BOUNDS.maxX - VIRTUAL_ENV_BOUNDS.minX >= 130);
  assert.ok(VIRTUAL_ENV_BOUNDS.maxY - VIRTUAL_ENV_BOUNDS.minY >= 130);

  // Verify world 3D projection at Floor 42 matches canonical 2D gridToScreen bit-for-bit, and Z=0 drops by OFFICE_ELEVATION_Z
  for (const zoom of [0.35, 0.62, 1.0, 1.8]) {
    const p2d = gridToScreen(14, 18, 720, 120, zoom);
    const p3dOffice = projectWorld3D(14, 18, OFFICE_ELEVATION_Z, 720, 120, zoom);
    const p3dGround = projectWorld3D(14, 18, GROUND_ELEVATION_Z, 720, 120, zoom);
    assert.equal(Math.abs(p2d.sx - p3dOffice.sx) < 1e-6, true);
    assert.equal(Math.abs(p2d.sy - p3dOffice.sy) < 1e-6, true);
    assert.equal(Math.abs((p3dGround.sy - p3dOffice.sy) - OFFICE_ELEVATION_Z * zoom) < 1e-5, true);

    const invGround = screenToWorldAtZ(p3dGround.sx, p3dGround.sy, GROUND_ELEVATION_Z, 720, 120, zoom);
    assert.equal(Math.abs(invGround.wx - 14) < 1e-5, true);
    assert.equal(Math.abs(invGround.wy - 18) < 1e-5, true);
  }

  // Verify every single cell (0..31, 0..31) maps 1:1 screen <-> logical tile across multiple zoom levels
  for (const zoom of [0.35, 0.62, 1.0, 1.8]) {
    let cellCount = 0;
    for (let gy = 0; gy < 32; gy++) {
      for (let gx = 0; gx < 32; gx++) {
        const pt = tileCenterToScreen(gx, gy, 720, 120, zoom);
        const mapped = screenToGridTile(pt.cx, pt.cy, 720, 120, zoom);
        assert.equal(mapped.x, gx);
        assert.equal(mapped.y, gy);
        cellCount += 1;
      }
    }
    assert.equal(cellCount, 1024);
  }

  // Run full Urban Masterplan spatial-integrity validator (roads, parcels, grounded Z=0 buildings, parks, trees)
  const urban = validateUrbanCityLayout();
  assert.equal(urban.valid, true, `Urban spatial violations: ${urban.errors.join('; ')}`);
  assert.ok(urban.stats.roadCount >= 12);
  assert.ok(urban.stats.intersectionCount >= 36);
  assert.ok(urban.stats.buildingCount >= 40);
  assert.ok(urban.stats.parkCount >= 5);
  assert.ok(urban.stats.treeCount >= 40);
  assert.ok(urban.stats.nearMaxTopZ < OFFICE_ELEVATION_Z, 'Near buildings must sit strictly below Floor 42');

  // Verify narrow street widths (1.5..2.8 tiles) and zero building overlaps
  for (const s of [...CITY_STREET_BANDS_X, ...CITY_STREET_BANDS_Y]) {
    assert.ok(s.max - s.min >= 1.5 && s.max - s.min <= 2.8, `Street width out of narrow range: ${s.max - s.min}`);
  }
  assert.ok(CITY_DISTRICT_BUILDINGS.length >= 40);
  for (let i = 0; i < CITY_DISTRICT_BUILDINGS.length; i++) {
    const a = CITY_DISTRICT_BUILDINGS[i]!;
    assert.equal(a.baseZ, GROUND_ELEVATION_Z, `Building ${a.id} must be grounded at Z=0`);
    const hitsHq = a.gx < 35 && a.gx + a.w > -2 && a.gy < 36 && a.gy + a.h > -2;
    assert.equal(hitsHq, false, `Building ${a.id} overlaps HQ`);
    for (let j = i + 1; j < CITY_DISTRICT_BUILDINGS.length; j++) {
      const b = CITY_DISTRICT_BUILDINGS[j]!;
      const overlaps =
        a.gx < b.gx + b.w &&
        a.gx + a.w > b.gx &&
        a.gy < b.gy + b.h &&
        a.gy + a.h > b.gy;
      assert.equal(overlaps, false, `Buildings ${a.id} & ${b.id} overlap`);
    }
  }

  // Gameplay verification: room creation, furniture placement, collision & A* navigation on 32x32 grid
  const t0 = Date.UTC(2026, 5, 1, 9, 0);
  const office0 = createInitialVirtualOfficeState(t0);
  const roomRes = createFreeformRoom(office0, {
    x: 19,
    y: 13,
    width: 3,
    height: 4,
    departmentId: 'engineering',
    money: 5000,
    simEpochMs: t0,
  });
  assert.equal(roomRes.ok, true);
  if (roomRes.ok) {
    const deskRes = placeOfficeObject(roomRes.nextOffice, {
      itemId: 'desk_simple',
      gridX: 20,
      gridY: 14,
      rotationDeg: 90,
      money: 5000,
      simEpochMs: t0,
    });
    assert.equal(deskRes.ok, true);
    if (deskRes.ok) {
      // Collision check: placing another floor desk on same tile (20,14) must fail
      const collideRes = placeOfficeObject(deskRes.nextOffice, {
        itemId: 'desk_simple',
        gridX: 20,
        gridY: 14,
        rotationDeg: 90,
        money: 5000,
        simEpochMs: t0,
      });
      assert.equal(collideRes.ok, false);
      // Navigation check: A* path from main entrance (16,18) into starter workstation chair (14,14)
      const path = findOfficePath(deskRes.nextOffice, { x: 16, y: 18 }, { x: 14, y: 14 });
      assert.ok(path && path.length > 2, 'A* path inside 32x32 office must succeed');
    }
  }
});

runTest('B4. Physical Space outdoor residential neighborhood spatial logic, Floor-4 grounding, expansion & zero overlaps', () => {
  // Verify player apartment building drops continuously down to Z = 0 (exact match with PHYSICAL_APARTMENT_ELEVATION_Z)
  const m0 = getPhysicalMapMetrics(6, 5, 1.0, false);
  assert.equal(m0.roomW, 6);
  assert.equal(m0.roomH, 5);
  assert.equal(m0.lowerCutawayDropPx, PHYSICAL_APARTMENT_ELEVATION_Z);

  // Verify shared worldElevation projection anchored at Physical Space Floor 4 matches canonical 2D gridToScreen
  for (const zoom of [0.55, 0.98, 1.4]) {
    const p2d = gridToScreen(3, 2, 720, 260, zoom);
    const p3dApt = projectWorld3D(3, 2, PHYSICAL_APARTMENT_ELEVATION_Z, 720, 260, zoom, PHYSICAL_APARTMENT_ELEVATION_Z);
    const p3dGround = projectWorld3D(3, 2, GROUND_ELEVATION_Z, 720, 260, zoom, PHYSICAL_APARTMENT_ELEVATION_Z);
    assert.ok(Math.abs(p2d.sx - p3dApt.sx) < 1e-6);
    assert.ok(Math.abs(p2d.sy - p3dApt.sy) < 1e-6);
    assert.ok(Math.abs((p3dGround.sy - p3dApt.sy) - PHYSICAL_APARTMENT_ELEVATION_Z * zoom) < 1e-5);
  }

  // Validate all three Physical Space stages (6x5, 8x6, 10x8)
  for (const [rw, rh, isHq] of [
    [6, 5, false],
    [8, 6, false],
    [10, 8, true],
  ] as const) {
    const res = validatePhysicalNeighborhoodLayout(rw, rh, isHq);
    assert.equal(res.valid, true, `Physical neighborhood violations (${rw}x${rh}): ${res.errors.join('; ')}`);
    assert.ok(res.stats.areaExpansionFactor >= 2.0, `Expected >=2x area expansion, got ${res.stats.areaExpansionFactor}`);
    assert.ok(res.stats.roadCount >= 8);
    assert.ok(res.stats.intersectionCount >= 16);
    assert.ok(res.stats.buildingCount >= 25);
    assert.ok(res.stats.parkCount >= 2);
    assert.ok(res.stats.treeCount >= 24);
    assert.ok(res.stats.foregroundMaxTopZ < res.stats.apartmentElevationZ, 'Foreground houses must stay strictly below Floor 4');

    const layout = getPhysicalNeighborhoodLayout(rw, rh, isHq);
    assert.ok(layout.walkableZones.length >= 25);
    assert.ok(layout.collisionBoxes.length >= 40);
  }
});

runTest('B5. Physical Space ambient vehicle traffic, pedestrian A* pathing, crosswalk yielding, pause policy & zero collisions', () => {
  const layout = getPhysicalNeighborhoodLayout(6, 5, false);
  const roadGraph = getPhysicalRoadNetworkGraph(layout);
  const pedGraph = getPhysicalPedestrianNavGraph(layout);

  assert.equal(roadGraph.intersections.length, 16);
  assert.ok(roadGraph.entrySegmentIds.length >= 16);
  assert.ok(roadGraph.crosswalks.length === 64);
  assert.ok(pedGraph.destinationIds.length >= 30);

  // Verify A* pedestrian pathfinding connects perimeter entries, player apartment entrance & pocket park
  const samplePath = findPedestrianPath(
    pedGraph,
    'dest_player_apartment_entry',
    'dest_park_parcel_3_1'
  );
  assert.ok(samplePath.length >= 6, 'A* must route from player apartment entrance to Willow Green Pocket Park');

  const sim = new PhysicalAmbientSimulation(layout, {}, 20260611);
  assert.ok(sim.getVehicles().length >= 6);
  assert.ok(sim.getPedestrians().length >= 10);

  // Verify GameClock Pause Policy freezes every vehicle & pedestrian bit-for-bit
  const beforePause = sim.getRenderSnapshot();
  const snapVehBefore = beforePause.vehicles.map((v) => ({ id: v.id, x: v.x, y: v.y }));
  const snapPedBefore = beforePause.pedestrians.map((p) => ({ id: p.id, x: p.x, y: p.y }));
  sim.advanceFrame(0.05, 1, true);
  sim.onClockTick(1, true);
  sim.advanceFrame(0.05, 0, false);
  const afterPause = sim.getRenderSnapshot();
  for (let i = 0; i < snapVehBefore.length; i++) {
    assert.equal(afterPause.vehicles[i]!.x, snapVehBefore[i]!.x);
    assert.equal(afterPause.vehicles[i]!.y, snapVehBefore[i]!.y);
  }
  for (let i = 0; i < snapPedBefore.length; i++) {
    assert.equal(afterPause.pedestrians[i]!.x, snapPedBefore[i]!.x);
    assert.equal(afterPause.pedestrians[i]!.y, snapPedBefore[i]!.y);
  }

  // Simulate 90 full seconds (2,700 fixed steps + 90 GameClock ticks) verifying zero violations, turns, crossings & no teleporting
  let sawVehicleTurn = false;
  let sawPedCrosswalk = false;
  let maxStepMove = 0;
  const dt = 1 / 30;
  for (let tick = 1; tick <= 2700; tick++) {
    const prevVehPos = new Map(sim.getVehicles().map((v) => [v.id, { x: v.x, y: v.y }]));
    sim.stepSimulation(dt);
    if (tick % 30 === 0) {
      sim.onClockTick(1, false);
    }

    for (const v of sim.getVehicles()) {
      const prev = prevVehPos.get(v.id);
      if (prev) {
        const d = Math.hypot(v.x - prev.x, v.y - prev.y);
        if (d > maxStepMove) maxStepMove = d;
        assert.ok(d < 0.35, `Vehicle ${v.id} teleported ${d.toFixed(3)} tiles in one 1/30s step`);
      }
      if (v.phase === 'turn') sawVehicleTurn = true;
    }
    for (const p of sim.getPedestrians()) {
      if (p.state === 'crossing') sawPedCrosswalk = true;
    }

    if (tick % 15 === 0) {
      const report = sim.validateSimulationState();
      assert.equal(
        report.valid,
        true,
        `Ambient simulation violations at t=${report.metrics.simTimeSec}s: ${report.errors.slice(0, 5).join('; ')}`
      );
      assert.ok(report.metrics.vehicleCount <= sim.config.maxVehicles);
      assert.ok(report.metrics.pedestrianCount <= sim.config.maxPedestrians);
    }
  }

  assert.ok(maxStepMove > 0.05 && maxStepMove < 0.25, `Expected realistic vehicle step motion, got ${maxStepMove}`);
  assert.equal(sawVehicleTurn, true, 'Expected vehicles to execute smooth intersection turns during 90s session');
  assert.equal(sawPedCrosswalk, true, 'Expected pedestrians to traverse designated zebra crosswalks during 90s session');
});

runTest('B6. Pedestrian locomotion stability: zero backward snaps, frame-rate independence, replanning, crowds & GameClock decoupling', () => {
  const layout = getPhysicalNeighborhoodLayout(6, 5, false);
  const pedGraph = getPhysicalPedestrianNavGraph(layout);
  const baseEpoch = Date.UTC(2026, 5, 1, 10, 0);

  const checkRun = (
    label: string,
    dts: number[],
    speedFn: (i: number) => 0.25 | 0.5 | 1 | 2 | 4,
    opts: { maxPedestrians?: number; targetPedestrians?: number; replan?: boolean } = {}
  ) => {
    const sim = new PhysicalAmbientSimulation(
      layout,
      {
        ...(opts.maxPedestrians ? { maxPedestrians: opts.maxPedestrians } : {}),
        ...(opts.targetPedestrians ? { targetPedestrians: opts.targetPedestrians } : {}),
      },
      20260611
    );
    sim.onClockTick(1, false, baseEpoch);
    const prev = new Map<string, { x: number; y: number; dx: number; dy: number; walkPhase: number }>();
    let backwardSnaps = 0;
    let largeJumps = 0;
    let walkPhaseStalls = 0;
    let strideFreezes = 0;

    for (let i = 0; i < dts.length; i++) {
      const dt = dts[i]!;
      const sp = speedFn(i);
      if (i % 30 === 0) sim.onClockTick(sp, false, baseEpoch + i * 60_000);
      if (opts.replan && i === Math.floor(dts.length * 0.5)) {
        const peds = sim.getPedestrians();
        for (let k = 0; k < Math.min(8, peds.length); k++) {
          const p = peds[k]!;
          const bx = p.x;
          const by = p.y;
          const goal = pedGraph.destinationIds[(k * 7 + 3) % pedGraph.destinationIds.length]!;
          sim.replanPedestrianPath(p.id, goal);
          assert.equal(Math.hypot(p.x - bx, p.y - by), 0, `${label}: replan must preserve exact world position`);
        }
      }
      sim.advanceFrame(dt, sp, false);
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
          if (dist > 0.004 && Math.abs(p.walkPhase - pr.walkPhase) < 1e-6) walkPhaseStalls++;
          const strideGain = Math.min(1, Math.max(0, p.moveSpeed / 0.32));
          if (dist < 0.0005 && strideGain > 0.25 && Math.abs(Math.sin(p.walkPhase)) > 0.2) strideFreezes++;
          prev.set(p.id, { x: p.x, y: p.y, dx, dy, walkPhase: p.walkPhase });
        } else {
          prev.set(p.id, { x: p.x, y: p.y, dx: 0, dy: 0, walkPhase: p.walkPhase });
        }
      }
      if (i % 60 === 0) {
        const v = sim.validateSimulationState();
        assert.equal(v.valid, true, `${label} validation failed: ${v.errors.join('; ')}`);
      }
    }

    assert.equal(backwardSnaps, 0, `${label}: detected ${backwardSnaps} backward snaps`);
    assert.equal(largeJumps, 0, `${label}: detected ${largeJumps} large jumps (>0.12 tiles/frame)`);
    assert.equal(walkPhaseStalls, 0, `${label}: detected ${walkPhaseStalls} non-interpolated walkPhase frames`);
    assert.equal(strideFreezes, 0, `${label}: detected ${strideFreezes} mid-stride freeze frames`);
  };

  checkRun('60fps_20s', Array(1200).fill(1 / 60), () => 1);
  checkRun('30fps_20s', Array(600).fill(1 / 30), () => 1);
  checkRun(
    'irregular_dt',
    Array.from({ length: 600 }, (_, i) => [0.012, 0.033, 0.016, 0.055, 0.008, 0.042, 0.019, 0.075][i % 8]!),
    () => 1
  );
  checkRun('mid_route_replan', Array(600).fill(1 / 60), () => 1, { replan: true });
  checkRun('crowded_sidewalks', Array(600).fill(1 / 60), () => 1, { maxPedestrians: 48, targetPedestrians: 42 });
  const speeds: (0.25 | 0.5 | 1 | 2 | 4)[] = [0.25, 0.5, 1, 2, 4];
  checkRun('dynamic_gameclock_day_night', Array(1200).fill(1 / 60), (i) => speeds[Math.floor(i / 240) % speeds.length]!);

  // Verify GameClock speed invariance (0.25x..4x produce identical pedestrian walking speeds)
  const travelBySpeed: number[] = [];
  for (const sp of speeds) {
    const sim = new PhysicalAmbientSimulation(layout, {}, 20260611);
    sim.onClockTick(1, false, baseEpoch);
    for (let i = 0; i < 60; i++) sim.advanceFrame(1 / 60, 1, false);
    const startSnap = sim.getRenderSnapshot();
    const prevMap = new Map(startSnap.pedestrians.map((p) => [p.id, { x: p.x, y: p.y }]));
    let dist = 0;
    for (let i = 0; i < 60; i++) {
      sim.advanceFrame(1 / 60, sp, false);
      for (const p of sim.getRenderSnapshot().pedestrians) {
        const pr = prevMap.get(p.id);
        if (pr) dist += Math.hypot(p.x - pr.x, p.y - pr.y);
        prevMap.set(p.id, { x: p.x, y: p.y });
      }
    }
    travelBySpeed.push(dist / Math.max(1, startSnap.pedestrians.length));
  }
  const ref1x = travelBySpeed[2]!;
  for (let i = 0; i < speeds.length; i++) {
    assert.ok(
      Math.abs(travelBySpeed[i]! - ref1x) < 0.03,
      `Pedestrian travel at ${speeds[i]}x (${travelBySpeed[i]!.toFixed(4)}) diverged from 1x (${ref1x.toFixed(4)})`
    );
  }
});

// C. Subscription Billing Math, Conversion Breakdown & Multi-Monetization
runTest('C1. Subscription cash collected strictly follows billing cycle (1,000 subs @ $12/mo != $12k/day)', () => {
  const existingCohorts = [
    {
      cohortId: 'c1',
      startDay: 1,
      nextRenewalDay: 31,
      billingPeriodDays: 30,
      subscriberCount: 1000,
      unitPriceUsd: 12,
      status: 'active' as const,
      failedRenewalCount: 0,
    },
  ];
  // Day 10: 0 new subscribers, 0 due renewals -> $0 cash collected today, MRR = $12,000!
  const day10Zero = settleSubscriptionBillingDay({
    cohorts: existingCohorts,
    currentDay: 10,
    newSubscribersToday: 0,
    monthlyChurnRate: 0,
    paymentFailureRate: 0,
    unitPriceUsd: 12,
    billingPeriodDays: 30,
  });
  assert.equal(day10Zero.cashCollectedSubscriptionUsd, 0);
  assert.equal(day10Zero.mrrUsd, 12_000);
  assert.equal(day10Zero.dailyRecognizedRevenueUsd, 400);

  // Day 10: 10 new subscribers @ $12 -> $120 cash collected today!
  const day10New = settleSubscriptionBillingDay({
    cohorts: existingCohorts,
    currentDay: 10,
    newSubscribersToday: 10,
    monthlyChurnRate: 0,
    paymentFailureRate: 0,
    unitPriceUsd: 12,
    billingPeriodDays: 30,
  });
  assert.equal(day10New.cashCollectedSubscriptionUsd, 120);
  assert.equal(day10New.mrrUsd, 12_120);

  // Day 31: Renewal cohort due -> collects $12,000 on renewal day
  const day31Renewal = settleSubscriptionBillingDay({
    cohorts: existingCohorts,
    currentDay: 31,
    newSubscribersToday: 0,
    monthlyChurnRate: 0,
    paymentFailureRate: 0,
    unitPriceUsd: 12,
    billingPeriodDays: 30,
  });
  assert.equal(day31Renewal.cashCollectedSubscriptionUsd, 12_000);
});

runTest('C2. Active-to-Paid ratio exact math (11,593 / 24,688 = 46.96%) and monetization validation', () => {
  const breakdown = computeConversionBreakdown({
    dailyVisitors: 5000,
    dailySignups: 1200,
    newPaidToday: 60,
    activeUsers: 24_688,
    payingCustomers: 11_593,
  });
  assert.equal(Math.round(breakdown.activeToPaidRate * 10_000) / 100, 46.96);

  const conflictCheck = validateMonetizationCombination(['none', 'subscription']);
  assert.equal(conflictCheck.valid, false);
  const validCombo = validateMonetizationCombination(['subscription', 'advertising', 'marketplace_commission']);
  assert.equal(validCombo.valid, true);
});

// D. Custom Marketing Budget & Duration
runTest('D1. Custom marketing campaign ($1,400, 120m) deducts exact custom budget and schedules exact duration', () => {
  let state = createInitialState(Date.UTC(2026, 5, 1, 8, 0), 'vi');
  state = {
    ...state,
    money: 5000,
    reputation: 10,
    productRegistry: [
      {
        productId: 'prod_mkt_test',
        sourceProjectId: 'proj_1',
        title: 'NovaCRM',
        description: 'CRM',
        category: 'saas',
        visualDirection: 'clean',
        productType: 'saas',
        version: 'v1.0.0',
        currentVersionId: 'v1',
        creationDate: Date.UTC(2026, 5, 1, 8, 0),
        currentStatus: 'live',
        qualityScore: 84,
        totalEstimatedCost: 40,
        activeUsers: 120,
        knownIssues: [],
        versions: [],
        businessMetrics: {
          monetizationModel: 'subscription',
          monetizationModels: ['subscription'],
          pricingUsd: 15,
          awarenessScore: 20,
          dailyVisitors: 50,
          activeUsers: 120,
          payingCustomers: 20,
          leads: 10,
          qualifiedLeads: 4,
          conversionRate: 0.05,
          retentionRate: 0.85,
          churnRate: 0.15,
          dailyRevenue: 0,
          dailyHostingCost: 2,
          dailyInfraCost: 1,
          dailyMaintenanceCost: 1,
          dailyMarketingSpent: 0,
          dailyNetProfit: -4,
          developmentAiCost: 40,
          lifetimeRevenue: 300,
          lifetimeOperatingCost: 50,
          lifetimeMarketingCost: 0,
          netLifetimeProfit: 210,
          breakEvenPct: 100,
          daysLive: 5,
          dailyHistory: [],
        },
      } as unknown as ProductRecord,
    ],
  };

  const res = startMarketingActivityAction(
    state,
    'prod_mkt_test',
    'mkt_ads',
    false,
    Date.now(),
    {
      budgetUsd: 1400,
      durationSimMinutes: 120,
    }
  );
  assert.ok(!res.error, `Unexpected marketing error: ${res.error}`);
  assert.equal(res.state.money, 3600);
  const scheduled = res.state.gameClock.scheduledActivities.find(
    (a) => a.type === 'marketing' && a.payload?.productId === 'prod_mkt_test'
  );
  assert.ok(scheduled, 'Marketing activity should be scheduled');
  assert.equal(scheduled.durationSimMinutes, 120);
  assert.equal(scheduled.payload?.customBudgetUsd ?? scheduled.payload?.moneyCost, 1400);
});

// E. Feature Quality & Dynamic Token Economy + Technical Debt
runTest('E1. Feature-driven quality penalizes unfinished/broken features; token budget scales > 150M', () => {
  const healthySpecs = buildFeatureSpecifications(
    ['Core Auth', 'Billing Engine', 'Analytics', 'Exports'],
    'saas',
    'ambitious'
  );
  const fullEval = evaluateProductQualityFromFeatures({
    features: healthySpecs.map((f) => ({
      ...f,
      status: 'implemented',
      implementedCompletenessPct: 100,
    })),
    openDefects: 0,
    technicalDebtScore: 10,
    basePolishScore: 86,
  });

  const brokenEval = evaluateProductQualityFromFeatures({
    features: healthySpecs.map((f, idx) => ({
      ...f,
      status: idx === 0 ? 'broken' : idx === 1 ? 'in_progress' : 'implemented',
      implementedCompletenessPct: idx === 1 ? 35 : 100,
    })),
    openDefects: 4,
    technicalDebtScore: 70,
    basePolishScore: 86,
  });

  assert.ok(fullEval.overallSatisfaction > brokenEval.overallSatisfaction + 15);
  assert.ok(fullEval.completeness > brokenEval.completeness);
  assert.ok(fullEval.reliability > brokenEval.reliability);

  const largeBudget = computeDynamicProjectTokenBudget({
    features: healthySpecs,
    technicalDebtScore: 15,
  });
  assert.ok(
    largeBudget.totalEstimatedTokens > 150_000_000,
    `Large project must exceed 150M cap, got ${largeBudget.totalEstimatedTokens}`
  );

  const sampleFeature = { ...healthySpecs[0]!, baseTokens: 100_000_000 };
  const healthyUpdate = computeFeatureUpdateTokenWorkload({
    feature: sampleFeature,
    changeType: 'healthy_update',
    technicalDebtScore: 10,
  });
  const rewriteUpdate = computeFeatureUpdateTokenWorkload({
    feature: sampleFeature,
    changeType: 'debt_rewrite',
    technicalDebtScore: 85,
  });
  assert.equal(healthyUpdate.changeType, 'healthy_update');
  assert.ok(healthyUpdate.totalTokens <= 15_000_000);
  assert.equal(rewriteUpdate.changeType, 'debt_rewrite');
  assert.ok(rewriteUpdate.totalTokens >= 150_000_000);
});

// F. 8 Product-Specific Agent Teams & Headcount Scaling
runTest('F1. 8 Product Departments scale accurately with embedded Subagents & Tools', () => {
  assert.equal(computeSupportTeamHeadcount(450), 1);
  assert.ok(computeSupportTeamHeadcount(5_000) >= 2 && computeSupportTeamHeadcount(5_000) <= 3);
  assert.ok(computeSupportTeamHeadcount(150_000) <= 15 && computeSupportTeamHeadcount(150_000) >= 8);
  const designCount = computeDesignTeamHeadcount({
    featureCount: 8,
    scope: 'ambitious',
    category: 'mobile_app',
  });
  assert.ok(designCount >= 2 && designCount <= 10);

  const baseState = createInitialState(Date.UTC(2026, 5, 1, 8, 0), 'vi');
  const sampleProduct = {
    productId: 'prod_alpha',
    title: 'Alpha Suite',
    category: 'saas',
    knownIssues: [],
    versions: [],
    businessMetrics: {
      activeUsers: 5_000,
    },
  } as unknown as ProductRecord;

  const summary = buildProductTeamsForProduct({
    product: sampleProduct,
    project: null,
    state: baseState,
  });

  assert.equal(summary.departments.length, 8, 'Every product must have all 8 departments');
  const mkt = summary.departments.find((t) => t.departmentId === 'marketing_growth');
  assert.ok(mkt);
  assert.equal(mkt.agents.length, 11);
  assert.equal(mkt.authorizedToRun, false, 'Marketing must remain idle until explicitly authorized');
  for (const dept of summary.departments) {
    assert.ok(dept.agents.length > 0, `${dept.departmentId} must have agents`);
    for (const ag of dept.agents) {
      assert.ok(ag.subagents.length > 0, `${ag.name} must embed subagents`);
      assert.ok(ag.tools.length > 0, `${ag.name} must embed tools`);
      assert.equal(ag.productId, 'prod_alpha');
    }
  }
});

// G. Safe Account Deletion & Ledger Preservation
runTest('G1. Safe account deletion detects dependencies, transfers projects, and preserves ledger history', () => {
  let state = createInitialState(Date.UTC(2026, 5, 1, 8, 0), 'vi');
  const baseAcc = Object.values(state.aiCore.accounts)[0]!;
  const removableAccId = 'acc_extra_remove';
  const targetAccId = 'acc_backup_target';
  const targetSubId = 'sub_backup_target';
  const removableSubId = 'sub_extra_remove';

  state = {
    ...state,
    aiCore: {
      ...state.aiCore,
      subscriptions: {
        ...state.aiCore.subscriptions,
        [removableSubId]: {
          id: removableSubId,
          providerId: 'openai',
          accountId: removableAccId,
          planId: 'openai_plus',
          status: 'active',
          subscriptionStatus: 'active',
          selectedModelId: 'openai/gpt-4o',
          monthlyPrice: 20,
          entitlements: {
            allowedModelIds: ['openai/gpt-4o'],
            maxConcurrency: 3,
          },
        } as unknown as (typeof state.aiCore.subscriptions)[string],
        [targetSubId]: {
          id: targetSubId,
          providerId: 'openai',
          accountId: targetAccId,
          planId: 'openai_plus',
          status: 'active',
          subscriptionStatus: 'active',
          selectedModelId: 'openai/gpt-4o',
          monthlyPrice: 20,
          entitlements: {
            allowedModelIds: ['openai/gpt-4o'],
            maxConcurrency: 3,
          },
        } as unknown as (typeof state.aiCore.subscriptions)[string],
      },
      accounts: {
        ...state.aiCore.accounts,
        [removableAccId]: {
          ...baseAcc,
          id: removableAccId,
          displayName: 'Extra OpenAI',
          status: 'active',
          removedAt: null,
          subscriptionActive: true,
          subscriptionInstanceId: removableSubId,
        },
        [targetAccId]: {
          ...baseAcc,
          id: targetAccId,
          displayName: 'Backup OpenAI',
          status: 'active',
          removedAt: null,
          subscriptionActive: true,
          subscriptionInstanceId: targetSubId,
        },
      },
      ledger: [
        {
          id: 'led_keep_1',
          requestId: 'req_1',
          timestamp: Date.UTC(2026, 5, 1, 8, 5),
          accountId: removableAccId,
          providerId: 'openai',
          modelId: 'openai/gpt-4o',
          taskCategory: 'coding',
          inputTokens: 1000,
          outputTokens: 500,
          cachedInputTokens: 0,
          totalTokens: 1500,
          estimatedCostUsd: 0.05,
        } as unknown as (typeof state.aiCore.ledger)[number],
      ],
    },
    studioProjects: [
      {
        id: 'proj_dep_1',
        title: 'AI Docs',
        state: 'running',
        accountId: removableAccId,
        subscriptionInstanceId: removableSubId,
        mainModelId: 'openai/gpt-4o',
      } as unknown as StudioProject,
    ],
  };

  const deps = inspectAccountDependencies(state, removableAccId);
  assert.equal(deps.hasDependencies, true);
  assert.equal(deps.activeProjects.length, 1);

  const transferRes = deleteAiAccountWithReassignmentAction(state, removableAccId, {
    mode: 'transfer',
    targetAccountId: targetAccId,
  });
  assert.ok(!transferRes.error, `Unexpected transfer error: ${transferRes.error}`);
  assert.equal(transferRes.state.studioProjects[0]?.accountId, targetAccId);
  assert.equal(transferRes.state.aiCore.ledger.length, 1, 'Ledger history must NEVER be deleted');
  assert.ok(transferRes.state.aiCore.accounts[removableAccId]?.removedAt != null);
});

// H. Sleep Rollover, Progressive Bug Impact & Deduplicated Daily Summary
runTest('H1. Sleep rollover restores energy, applies progressive bug penalty, and deduplicates daily summaries', () => {
  let state = createInitialState(Date.UTC(2026, 5, 1, 19, 0), 'vi');
  state = {
    ...state,
    calendar: { ...state.calendar, energy: 20 },
    productRegistry: [
      {
        productId: 'prod_buggy',
        sourceProjectId: 'proj_b',
        title: 'BuggyApp',
        description: 'App',
        category: 'saas',
        visualDirection: 'clean',
        productType: 'saas',
        version: 'v1.0.0',
        currentVersionId: 'v1',
        creationDate: Date.UTC(2026, 5, 1, 8, 0),
        currentStatus: 'live',
        qualityScore: 70,
        totalEstimatedCost: 25,
        activeUsers: 300,
        publicUserRating: 4.5,
        knownIssues: [
          { id: 'bug_1', title: 'Crash on save', severity: 'high', resolved: false },
          { id: 'bug_2', title: 'Login timeout', severity: 'medium', resolved: false },
        ],
        versions: [],
        businessMetrics: {
          monetizationModel: 'subscription',
          monetizationModels: ['subscription'],
          pricingUsd: 10,
          awarenessScore: 30,
          dailyVisitors: 40,
          activeUsers: 300,
          payingCustomers: 40,
          leads: 10,
          qualifiedLeads: 3,
          conversionRate: 0.05,
          retentionRate: 0.85,
          churnRate: 0.15,
          dailyRevenue: 0,
          dailyHostingCost: 3,
          dailyInfraCost: 1,
          dailyMaintenanceCost: 1,
          dailyMarketingSpent: 0,
          dailyNetProfit: -5,
          developmentAiCost: 25,
          lifetimeRevenue: 400,
          lifetimeOperatingCost: 50,
          lifetimeMarketingCost: 0,
          netLifetimeProfit: 325,
          breakEvenPct: 100,
          daysLive: 10,
          dailyHistory: [],
        } as ProductBusinessMetrics,
      } as unknown as ProductRecord,
    ],
  };

  const slept = sleepAndAdvanceDayAction(state);
  assert.equal(slept.state.calendar.energy, 100);
  const updatedProd = slept.state.productRegistry[0]!;
  assert.ok((updatedProd.publicUserRating ?? 5) < 4.5, 'Unresolved bugs must degrade user rating overnight');
  const summaries = slept.state.financialLedger?.dailySummaries ?? [];
  assert.equal(summaries.length, 1, 'Exactly one DailyFinancialSummary emitted for the day');
  assert.ok(slept.state.pendingDailySummary != null);
});

// I. Academy Canonical Counter Parity & Idempotency
runTest('I1. Academy canonical progress counter matches across all surfaces and is strictly idempotent', () => {
  const academy0 = createInitialAcademyState();
  const lesson0 = ACADEMY_LESSONS[0]!;
  const res1 = completeAcademyLesson(academy0, lesson0.id, Date.UTC(2026, 5, 1, 10, 0));
  assert.equal(res1.newlyCompleted, true);
  const res2 = completeAcademyLesson(res1.nextAcademy, lesson0.id, Date.UTC(2026, 5, 1, 11, 0));
  assert.equal(res2.newlyCompleted, false, 'Re-completing the same lesson must be idempotent');

  const canon = getCanonicalAcademyProgress(res2.nextAcademy);
  const trackSum = getAcademyTrackSummary(res2.nextAcademy, lesson0.academyId);
  assert.equal(canon.completedCount, 1);
  assert.equal(canon.byTrack[lesson0.academyId].completedLessons, trackSum.completedLessons);
});

// J. Non-Destructive Save Migration Preservation
runTest('J1. Legacy v13 save migrates cleanly to v14 preserving money, products, 32x32 office & Academy', () => {
  const base = createInitialState(Date.UTC(2026, 5, 1, 8, 0), 'vi');
  const lesson0 = ACADEMY_LESSONS[0]!;
  const completedAcad = completeAcademyLesson(base.academy, lesson0.id, Date.UTC(2026, 5, 1, 9, 0)).nextAcademy;
  const legacyV13 = {
    ...base,
    version: 13,
    money: 1234.56,
    academy: completedAcad,
    virtualOffice: {
      ...(base.virtualOffice!),
      gridWidth: 24,
      gridHeight: 18,
    },
  };
  delete (legacyV13 as Record<string, unknown>).financialLedger;

  const { state: migrated } = parseAndApplyOffline(JSON.stringify(legacyV13), Date.UTC(2026, 5, 2, 8, 0));
  assert.equal(migrated.version, 14);
  assert.ok(migrated.money >= 1234.56);
  assert.equal(migrated.virtualOffice?.gridWidth, 32);
  assert.equal(migrated.virtualOffice?.gridHeight, 32);
  assert.equal(getCanonicalAcademyProgress(migrated.academy).completedCount, 1);
  assert.ok(Array.isArray(migrated.financialLedger?.transactions));
});

console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
if (failed > 0) {
  process.exit(1);
}
