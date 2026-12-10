import { describe, expect, it } from 'vitest';
import { GAME_CLOCK_TIMEZONE } from '../../ai';
import {
  gameClockScheduler,
  getActiveSchedulerCount,
} from '../../clock';
import {
  canStepBetween,
  computeUsableWorkstations,
  computeVirtualOfficeBonuses,
  createInitialVirtualOfficeState,
  deriveVirtualOfficeWorkforce,
  evaluateRoomReadiness,
  findOfficePath,
  makeWallEdgeKey,
} from '../index';
import { getWorldGameplayBonuses } from '../../../data/worldProgression';
import {
  GAME_VERSION,
  applyOfficeTemplateAction,
  assignRoomFunctionAction,
  buyProviderSubscriptionAction,
  createFreeformRoomAction,
  createInitialState,
  demolishFreeformRoomAction,
  expandBuildablePlotAction,
  mergeFreeformRoomsAction,
  moveOrRotateOfficeObjectAction,
  paintRoomFloorAction,
  placeOfficeObjectAction,
  redoVirtualOfficeAction,
  removeOfficeObjectAction,
  resizeFreeformRoomAction,
  setGameClockSpeed,
  setWallEdgeFeatureAction,
  splitFreeformRoomAction,
  tickGameSimulation,
  toggleGamePause,
  undoVirtualOfficeAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { createInitialProjectContextState } from '../../projects/tokenEconomy';
import { StudioProject } from '../../projects/projectOrchestrator';

describe('2.5D Virtual Office System, Acceptance Tests A–G & Performance Benchmarks', () => {
  it('enforces single authoritative GameClock scheduler and exact 1 real sec = 1 sim min at 1x', () => {
    const startCount = getActiveSchedulerCount();
    const unsub1 = gameClockScheduler.subscribe(() => {});
    const unsub2 = gameClockScheduler.subscribe(() => {});
    expect(getActiveSchedulerCount()).toBe(1);
    expect(gameClockScheduler.getSubscriberCount()).toBeGreaterThanOrEqual(2);
    unsub1();
    expect(getActiveSchedulerCount()).toBe(1);
    unsub2();
    expect(getActiveSchedulerCount()).toBe(startCount);

    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    const startSim = state.gameClock.simEpochMs;

    state = tickGameSimulation(state, t0 + 5_000).state;
    expect(state.gameClock.simEpochMs - startSim).toBe(5 * 60_000);

    state = toggleGamePause(state, t0 + 5_000);
    const pausedTick = tickGameSimulation(state, t0 + 9_000);
    expect(pausedTick.state).toBe(state);

    state = setGameClockSpeed(state, 2, t0 + 9_000);
    state = tickGameSimulation(state, t0 + 14_000).state;
    expect(state.gameClock.simEpochMs - startSim).toBe(15 * 60_000);

    state = setGameClockSpeed(state, 4, t0 + 14_000);
    state = tickGameSimulation(state, t0 + 19_000).state;
    expect(state.gameClock.simEpochMs - startSim).toBe(35 * 60_000);
  });

  it('starts strictly in Stage 0 Physical Space with only ONE 6x5 starter Virtual Office room inside a 12x10 plot', () => {
    const state = createInitialState(Date.UTC(2026, 5, 1, 9, 0, 0), 'en');
    expect(state.activeSpace).toBe('physical');
    expect(state.worldStage).toBe('stage_0_rented_room');
    expect(state.virtualOffice?.schemaVersion).toBe(2);
    expect(state.virtualOffice?.rooms).toHaveLength(1);
    const starter = state.virtualOffice?.rooms[0]!;
    expect(starter.departmentId).toBe('general');
    expect(starter.width).toBe(6);
    expect(starter.height).toBe(5);
    const ub = state.virtualOffice?.unlockedBounds!;
    expect(ub.maxX - ub.minX).toBe(12);
    expect(ub.maxY - ub.minY).toBe(10);
    // Starter workstation: 1 desk + 1 chair + 1 desktop PC + 1 plant
    expect(computeUsableWorkstations(state.virtualOffice!)).toHaveLength(1);
  });

  it('Test A — draws rooms, resizes, splits/merges, modifies walls/doors/windows, rejects overlaps & reconciles Undo/Redo cash', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    state.money = 12_000;
    const initialMoney = state.money;

    // Expand north so we have plenty of buildable plot room
    const expRes = expandBuildablePlotAction(state, 'north', t0);
    expect(expRes.error).toBeUndefined();
    state = expRes.state;
    const afterExpandMoney = state.money;

    // Draw custom 4x4 room inside unlocked plot at (6, 2)
    const r1 = createFreeformRoomAction(
      state,
      { x: 6, y: 2, width: 4, height: 4, floorStyle: 'polished_concrete' },
      t0
    );
    expect(r1.error).toBeUndefined();
    state = r1.state;
    const afterRoom1Money = state.money;
    expect(afterRoom1Money).toBeLessThan(afterExpandMoney);
    expect(state.virtualOffice?.rooms).toHaveLength(2);
    const room1Id = state.virtualOffice!.rooms[1]!.id;

    // Reject colliding room overlap
    const overlap = createFreeformRoomAction(
      state,
      { x: 8, y: 3, width: 3, height: 3 },
      t0
    );
    expect(overlap.error).toContain('overlap');

    // Draw adjacent 4x4 room right next to room 1 at (10, 2)
    const r2 = createFreeformRoomAction(
      state,
      { x: 10, y: 2, width: 4, height: 4 },
      t0
    );
    expect(r2.error).toBeUndefined();
    state = r2.state;
    const room2Id = state.virtualOffice!.rooms[2]!.id;

    // Resize room2 width +1 -> 5x4
    const resized = resizeFreeformRoomAction(state, room2Id, {
      x: 10,
      y: 2,
      width: 5,
      height: 4,
    });
    expect(resized.error).toBeUndefined();
    state = resized.state;
    expect(state.virtualOffice!.rooms.find((r) => r.id === room2Id)?.width).toBe(5);

    // Add interior wall + door + window
    const wRes = setWallEdgeFeatureAction(state, { orientation: 'V', x: 12, y: 3 }, 'wall');
    expect(wRes.error).toBeUndefined();
    state = wRes.state;
    const dRes = setWallEdgeFeatureAction(state, { orientation: 'H', x: 10, y: 4 }, 'door');
    expect(dRes.error).toBeUndefined();
    state = dRes.state;
    const winRes = setWallEdgeFeatureAction(state, { orientation: 'H', x: 11, y: 2 }, 'window');
    expect(winRes.error).toBeUndefined();
    state = winRes.state;

    // Paint floor
    const flrRes = paintRoomFloorAction(state, room1Id, 'marble_grid');
    expect(flrRes.error).toBeUndefined();
    state = flrRes.state;
    expect(state.virtualOffice!.rooms.find((r) => r.id === room1Id)?.floorStyle).toBe('marble_grid');

    // Undo back step by step until back at initial state and exact cash
    let undoSteps = 0;
    while ((state.virtualOffice?.undoStack.length ?? 0) > 0) {
      const u = undoVirtualOfficeAction(state);
      expect(u.error).toBeUndefined();
      state = u.state;
      undoSteps += 1;
    }
    expect(undoSteps).toBeGreaterThanOrEqual(7);
    expect(state.virtualOffice?.rooms).toHaveLength(1);
    expect(state.money).toBeCloseTo(initialMoney, 2);

    // Redo restores everything cleanly
    while ((state.virtualOffice?.redoStack.length ?? 0) > 0) {
      const rd = redoVirtualOfficeAction(state);
      expect(rd.error).toBeUndefined();
      state = rd.state;
    }
    expect(state.virtualOffice?.rooms).toHaveLength(3);
    expect(state.virtualOffice!.rooms.find((r) => r.id === room1Id)?.floorStyle).toBe('marble_grid');

    // Expand east twice and verify Split & Merge
    state = expandBuildablePlotAction(state, 'east', t0).state;
    state = expandBuildablePlotAction(state, 'east', t0).state;
    const bigRoomRes = createFreeformRoomAction(state, { x: 15, y: 6, width: 6, height: 4 }, t0);
    expect(bigRoomRes.error).toBeUndefined();
    state = bigRoomRes.state;
    const bigId = state.virtualOffice!.rooms[state.virtualOffice!.rooms.length - 1]!.id;
    const splitRes = splitFreeformRoomAction(state, bigId, 'vertical', 3);
    expect(splitRes.error).toBeUndefined();
    state = splitRes.state;
    const splitRooms = state.virtualOffice!.rooms.slice(-2);
    expect(splitRooms[0]!.width).toBe(3);
    expect(splitRooms[1]!.width).toBe(3);

    const mergeRes = mergeFreeformRoomsAction(state, splitRooms[0]!.id, splitRooms[1]!.id);
    expect(mergeRes.error).toBeUndefined();
    state = mergeRes.state;
    const merged = state.virtualOffice!.rooms[state.virtualOffice!.rooms.length - 1]!;
    expect(merged.width).toBe(6);

    // Demolish room grants 70% refund
    const beforeDemolishMoney = state.money;
    const demRes = demolishFreeformRoomAction(state, merged.id);
    expect(demRes.error).toBeUndefined();
    state = demRes.state;
    expect(state.money).toBeGreaterThan(beforeDemolishMoney);
  });

  it('Test B — independently places, rotates, moves, removes furniture with desk-top/clearance checks and save persistence', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    state.money = 10_000;

    // Placing desk-top PC on empty floor (not on a desk) must fail
    const badPc = placeOfficeObjectAction(state, {
      itemId: 'pc_desktop',
      gridX: 10,
      gridY: 7,
    });
    expect(badPc.error).toContain('desk');

    // Place a desk inside starter room at (13, 7), chair in front (13, 8), dual monitor on desk (13, 7), plant (14, 9)
    const d1 = placeOfficeObjectAction(state, {
      itemId: 'desk_simple',
      gridX: 13,
      gridY: 7,
      rotationDeg: 0,
    }, t0);
    expect(d1.error).toBeUndefined();
    state = d1.state;

    const c1 = placeOfficeObjectAction(state, {
      itemId: 'chair_ergonomic',
      gridX: 13,
      gridY: 8,
      rotationDeg: 0,
    }, t0);
    expect(c1.error).toBeUndefined();
    state = c1.state;

    const m1 = placeOfficeObjectAction(state, {
      itemId: 'monitor_dual',
      gridX: 13,
      gridY: 7,
      rotationDeg: 0,
    }, t0);
    expect(m1.error).toBeUndefined();
    state = m1.state;
    const monId = state.virtualOffice!.placedObjects[state.virtualOffice!.placedObjects.length - 1]!.instanceId;

    const plantRes = placeOfficeObjectAction(state, {
      itemId: 'plant_monstera',
      gridX: 14,
      gridY: 9,
    }, t0);
    expect(plantRes.error).toBeUndefined();
    state = plantRes.state;

    // Usable workstations grew from 1 -> 2 because desk + chair + computer assembled independently!
    expect(computeUsableWorkstations(state.virtualOffice!)).toHaveLength(2);

    // Move & rotate the desk inside room
    const deskObj = state.virtualOffice!.placedObjects.find(
      (o) => o.itemId === 'desk_simple' && o.gridX === 13 && o.gridY === 7
    )!;
    const rotDesk = moveOrRotateOfficeObjectAction(state, deskObj.instanceId, {
      rotationDeg: 90,
    });
    expect(rotDesk.error).toBeUndefined();
    state = rotDesk.state;

    // Blocking a doorway directly must fail when setting a door behind a blocking cabinet
    const cab = placeOfficeObjectAction(state, {
      itemId: 'file_cabinet',
      gridX: 10,
      gridY: 10,
    }, t0);
    expect(cab.error).toBeUndefined();
    state = cab.state;
    const badDoor = setWallEdgeFeatureAction(state, { orientation: 'H', x: 10, y: 11 }, 'door');
    expect(badDoor.error).toContain('doorway');

    // Remove monitor refunds 70%
    const moneyBeforeDel = state.money;
    const remMon = removeOfficeObjectAction(state, monId);
    expect(remMon.error).toBeUndefined();
    state = remMon.state;
    expect(state.money).toBeGreaterThan(moneyBeforeDel);

    // Save/reload JSON persistence
    const raw = JSON.stringify(state);
    const reloaded = parseAndApplyOffline(raw, t0 + 60_000);
    expect(reloaded.state.virtualOffice?.placedObjects.length).toBe(
      state.virtualOffice?.placedObjects.length
    );
    expect(reloaded.state.virtualOffice?.rooms.length).toBe(1);
  });

  it('Test C — assigns departments, supports templates & open-plan, and enforces ZERO stat inflation from cosmetic items', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    state.money = 15_000;

    // Expand and apply template 'tpl_small_dev' at (6, 2)
    state = expandBuildablePlotAction(state, 'north', t0).state;
    const tplRes = applyOfficeTemplateAction(state, {
      templateId: 'tpl_small_dev',
      x: 6,
      y: 2,
    }, t0);
    expect(tplRes.error).toBeUndefined();
    state = tplRes.state;
    expect(state.virtualOffice?.rooms).toHaveLength(2);
    const devRoom = state.virtualOffice!.rooms[1]!;
    expect(devRoom.departmentId).toBe('engineering');
    const readiness = evaluateRoomReadiness(state.virtualOffice!, devRoom);
    expect(readiness.usableWorkstations).toBeGreaterThanOrEqual(2);
    expect(readiness.requirementsSatisfied).toBe(true);

    // Reassign starter open-plan room to Planning
    const starterId = state.virtualOffice!.rooms[0]!.id;
    const assignRes = assignRoomFunctionAction(state, starterId, 'planning');
    expect(assignRes.error).toBeUndefined();
    state = assignRes.state;
    expect(state.virtualOffice!.rooms[0]!.departmentId).toBe('planning');

    // Verify cosmetic / decorative objects yield ZERO stat impact
    const bonusesBeforeDecor = computeVirtualOfficeBonuses(state.virtualOffice!);
    const worldBeforeDecor = getWorldGameplayBonuses(state);

    for (const [idx, decorId] of ['plant_monstera', 'tree_fiddle_leaf', 'rug_geometric', 'coffee_table'].entries()) {
      const p = placeOfficeObjectAction(state, {
        itemId: decorId,
        gridX: 9 + idx,
        gridY: 9,
      }, t0);
      expect(p.error).toBeUndefined();
      state = p.state;
    }

    const bonusesAfterDecor = computeVirtualOfficeBonuses(state.virtualOffice!);
    const worldAfterDecor = getWorldGameplayBonuses(state);

    expect(bonusesAfterDecor.decorationCount).toBeGreaterThan(bonusesBeforeDecor.decorationCount);
    expect(bonusesAfterDecor.speedBonusPct).toBe(bonusesBeforeDecor.speedBonusPct);
    expect(bonusesAfterDecor.qualityBonus).toBe(bonusesBeforeDecor.qualityBonus);
    expect(bonusesAfterDecor.reworkReductionPct).toBe(bonusesBeforeDecor.reworkReductionPct);
    expect(bonusesAfterDecor.quotaEfficiencyPct).toBe(bonusesBeforeDecor.quotaEfficiencyPct);
    expect(bonusesAfterDecor.opsEfficiencyPct).toBe(bonusesBeforeDecor.opsEfficiencyPct);
    expect(bonusesAfterDecor.revenueBonusPct).toBe(bonusesBeforeDecor.revenueBonusPct);
    expect(worldAfterDecor.reworkReductionPct).toBe(worldBeforeDecor.reworkReductionPct);
    expect(worldAfterDecor.revenueMultiplier).toBe(worldBeforeDecor.revenueMultiplier);
  });

  it('Test D & Test F — maps canonical live Agents 1:1 to accessible workstations via A* door routing and flags excess unassigned workers', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    state.money = 15_000;

    // Build an Engineering room right north of starter room, separated by interior wall at y = 6
    state = expandBuildablePlotAction(state, 'north', t0).state;
    const r2 = createFreeformRoomAction(
      state,
      { x: 9, y: 2, width: 5, height: 4, departmentId: 'engineering' },
      t0
    );
    expect(r2.error).toBeUndefined();
    state = r2.state;
    const engRoom = state.virtualOffice!.rooms[1]!;

    // Place 1 complete engineering workstation inside engRoom
    state = placeOfficeObjectAction(state, {
      itemId: 'workstation_dev_bundle',
      gridX: 10,
      gridY: 3,
      rotationDeg: 0,
    }, t0).state;

    // Make sure door connects starter room -> engRoom through y = 6 at x = 11
    state = setWallEdgeFeatureAction(state, { orientation: 'H', x: 11, y: 6 }, 'door').state;

    // Test F: Valid A* route from main entrance (12, 11) through starter room & interior door (11, 6) into engRoom (10, 4)
    const path = findOfficePath(
      state.virtualOffice!,
      { x: 12, y: 11 },
      { x: 10, y: 4 }
    );
    expect(path).not.toBeNull();
    expect(path!.length).toBeGreaterThan(5);
    // Verify EVERY single step respects wall/window collisions and furniture
    for (let i = 1; i < path!.length; i++) {
      expect(
        canStepBetween(
          state.virtualOffice!,
          path![i - 1]!.x,
          path![i - 1]!.y,
          path![i]!.x,
          path![i]!.y
        )
      ).toBe(true);
    }

    // Close off interior door & exterior doors of engRoom -> path becomes null and readiness detects blocked entrance!
    state.virtualOffice!.wallEdges[makeWallEdgeKey('H', 11, 6)] = 'wall';
    const engSouthDoor = makeWallEdgeKey('H', 11, 6);
    expect(state.virtualOffice!.wallEdges[engSouthDoor]).toBe('wall');
    const blockedPath = findOfficePath(
      state.virtualOffice!,
      { x: 12, y: 11 },
      { x: 10, y: 4 }
    );
    expect(blockedPath).toBeNull();
    const blockedReady = evaluateRoomReadiness(state.virtualOffice!, engRoom);
    expect(blockedReady.hasAccessibleEntrance).toBe(false);

    // Re-open interior doorway
    state.virtualOffice!.wallEdges[makeWallEdgeKey('H', 11, 6)] = 'door';

    // Test D: Canonical live project + 3 active workers when office has 2 usable workstations total (1 starter + 1 dev bundle)
    const liveProj: StudioProject = {
      id: 'proj_live_25d',
      ideaId: 'idea_custom',
      title: 'Live 2.5D Platform',
      category: 'website',
      taskCategory: 'coding',
      vision: 'Test',
      targetAudience: 'Teams',
      mainProblem: 'Coordination',
      coreFeatures: ['Planner', 'Coder', 'QA'],
      visualDirection: 'Clean',
      priority: 'balanced',
      scope: 'standard',
      qualityTarget: 85,
      deadlineSimMs: t0 + 5 * 86_400_000,
      budgetUsd: 400,
      providerId: 'openai',
      accountId: 'acc_dummy',
      subscriptionInstanceId: 'sub_dummy',
      mainModelId: 'openai/gpt-5',
      fallbackModelId: null,
      useRouterPolicy: true,
      autonomyMode: 'autonomous',
      teamRoles: ['planner', 'coder', 'qa'],
      state: 'implementation',
      progressPct: 40,
      activeGate: null,
      pauseInfo: null,
      revisionCount: 0,
      openDefects: 0,
      knownLimitations: 0,
      contextState: createInitialProjectContextState('standard'),
      qualityScore: 80,
      estimatedRewardMoney: 1000,
      revenueEarned: 0,
      netProfit: 0,
      totalTokensUsed: 5000,
      totalCostUsd: 0.4,
      requestIds: [],
      timeline: [],
      subTasksTotal: 6,
      subTasksDone: 2,
      createdAtSimMs: t0,
      settledToEconomy: false,
    };
    state.studioProjects = [liveProj];
    state.gameClock.scheduledActivities = [
      {
        id: 'act_coder',
        type: 'subagent_task',
        lane: 'agent',
        title: 'API Core',
        startedAtSimMs: t0,
        durationSimMinutes: 60,
        completesAtSimMs: t0 + 60 * 60_000,
        progress: 0.5,
        status: 'in_progress',
        payload: {
          studioProjectId: 'proj_live_25d',
          agentRole: 'coder',
          subKey: 'be',
          subAgentName: 'Coder-01',
          taskName: 'API Core',
        },
      },
      {
        id: 'act_planner',
        type: 'subagent_task',
        lane: 'agent',
        title: 'Sprint Plan',
        startedAtSimMs: t0,
        durationSimMinutes: 60,
        completesAtSimMs: t0 + 60 * 60_000,
        progress: 0.5,
        status: 'in_progress',
        payload: {
          studioProjectId: 'proj_live_25d',
          agentRole: 'planner',
          subKey: 'pl',
          subAgentName: 'Planner-01',
          taskName: 'Sprint Plan',
        },
      },
      {
        id: 'act_qa',
        type: 'subagent_task',
        lane: 'agent',
        title: 'E2E Suite',
        startedAtSimMs: t0,
        durationSimMinutes: 60,
        completesAtSimMs: t0 + 60 * 60_000,
        progress: 0.5,
        status: 'in_progress',
        payload: {
          studioProjectId: 'proj_live_25d',
          agentRole: 'qa',
          subKey: 'qa',
          subAgentName: 'QA-01',
          taskName: 'E2E Suite',
        },
      },
    ];

    const wf = deriveVirtualOfficeWorkforce({
      office: state.virtualOffice!,
      studioProjects: state.studioProjects,
      scheduledActivities: state.gameClock.scheduledActivities,
      productOperations: state.productOperations,
      locale: 'en',
    });
    expect(wf.totalWorkstations).toBe(2);
    expect(wf.assignedCount).toBe(2);
    // 3rd worker has no free station -> flagged unassigned with capacityWarning!
    expect(wf.unassignedCount).toBeGreaterThanOrEqual(1);
    expect(wf.capacityWarning).toBe(true);
    const unassignedBot = wf.employees.find((e) => e.status === 'unassigned');
    expect(unassignedBot?.unassignedReason).toBe('insufficient_workstations');
  });

  it('Test G1 — migrates legacy v11 save cleanly to v12 without auto-building 9 corporate rooms and credits legacy compensation', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const legacyV11 = {
      ...createInitialState(t0, 'vi'),
      version: 11,
      money: 2000,
      reputation: 35,
      virtualOffice: {
        schemaVersion: 1,
        gridWidth: 18,
        gridHeight: 14,
        rooms: [
          {
            id: 'room_command_center',
            departmentId: 'command_center',
            customName: 'Boss Room',
            x: 7,
            y: 5,
            width: 4,
            height: 4,
            unlockedAtSimMs: t0,
            accentColor: '#0f766e',
          },
          {
            id: 'room_engineering',
            departmentId: 'engineering',
            x: 11,
            y: 5,
            width: 4,
            height: 4,
            unlockedAtSimMs: t0,
            accentColor: '#2563eb',
          },
        ],
        placedItems: [
          {
            instanceId: 'old_item_1',
            itemId: 'tech_server_cluster',
            roomId: 'room_engineering',
            gridX: 12,
            gridY: 6,
            placedAtSimMs: t0,
          },
        ],
        productWorkAreas: [
          {
            id: 'area_1',
            sourceType: 'product',
            targetId: 'prod_1',
            title: 'Legacy SaaS',
            departmentId: 'engineering',
            roomId: 'room_engineering',
            customLabel: 'Legacy Pod',
            createdAtSimMs: t0,
          },
        ],
        unlockedDepartments: ['command_center', 'engineering'],
        selectedRoomId: 'room_command_center',
        structureVersion: 3,
      },
    };

    const raw = JSON.stringify(legacyV11);
    const migrated = parseAndApplyOffline(raw, t0 + 3 * 3_600_000);
    expect(migrated.state.version).toBe(GAME_VERSION);
    expect(migrated.state.version).toBe(13);
    expect(migrated.state.reputation).toBe(35);
    expect(migrated.state.gameClock.simEpochMs).toBe(legacyV11.gameClock.simEpochMs);
    expect(migrated.state.aiCore.timeZone).toBe(GAME_CLOCK_TIMEZONE);
    expect(migrated.state.virtualOffice?.schemaVersion).toBe(2);
    // Must not auto-construct 9 rooms on migration
    expect(migrated.state.virtualOffice?.rooms).toHaveLength(1);
    expect(migrated.state.virtualOffice?.unlockedDepartments).toContain('engineering');
    expect(migrated.state.virtualOffice?.productWorkAreas).toHaveLength(1);
    expect(migrated.state.money).toBeGreaterThan(2000);
  });

  it('Test G2 — passes 10/25/50/100 Agents + 220 furniture stress benchmark and payload size targets', () => {
    const startNow = Date.UTC(2026, 5, 1, 9, 0, 0);

    const runLoad = (label: string, config: {
      projects: number;
      activeAgents: number;
      furnitureCount: number;
    }) => {
      let state = createInitialState(startNow, 'en');
      state.money = 100_000;
      state.reputation = 50;
      state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, startNow).state;
      const subId = Object.keys(state.aiCore.subscriptions ?? {})[0]!;
      const sub = state.aiCore.subscriptions![subId]!;
      const accId = sub.accountId;
      state.aiCore.accounts[accId]!.maxConcurrency = 500;
      if (sub.entitlements) {
        sub.entitlements.concurrencyLimit = 500;
        sub.entitlements.rpmLimit = 5000;
        sub.entitlements.tpmLimit = 500_000_000;
      }
      const targetModelId = sub.selectedModelId ?? 'openai/gpt-5';
      if (state.aiCore.models[targetModelId]) {
        state.aiCore.models[targetModelId]!.rpmLimit = 5000;
        state.aiCore.models[targetModelId]!.tpmLimit = 500_000_000;
      }
      if (state.aiCore.sessionPools[sub.sessionPoolId]) {
        state.aiCore.sessionPools[sub.sessionPoolId]!.limitTokens = 50_000_000;
        state.aiCore.sessionPools[sub.sessionPoolId]!.maxTokens = 50_000_000;
        state.aiCore.sessionPools[sub.sessionPoolId]!.remainingTokens = 50_000_000;
      }
      if (state.aiCore.weeklyPools[sub.weeklyPoolId]) {
        state.aiCore.weeklyPools[sub.weeklyPoolId]!.limitTokens = 500_000_000;
        state.aiCore.weeklyPools[sub.weeklyPoolId]!.maxTokens = 500_000_000;
        state.aiCore.weeklyPools[sub.weeklyPoolId]!.remainingTokens = 500_000_000;
      }

      // Build expanded 24x18 office populated up to config.furnitureCount objects
      const office = createInitialVirtualOfficeState(state.gameClock.simEpochMs);
      office.unlockedBounds = { minX: 0, minY: 0, maxX: 24, maxY: 18 };
      office.rooms.push({
        id: 'room_mega_floor',
        departmentId: 'engineering',
        customName: 'Mega Engineering Floor',
        x: 0,
        y: 0,
        width: 24,
        height: 6,
        floorStyle: 'warm_oak',
        wallStyle: 'glass_partition',
        accentColor: '#2563eb',
        unlockedAtSimMs: startNow,
      });
      for (let f = 0; f < config.furnitureCount; f++) {
        const gx = f % 24;
        const gy = Math.floor(f / 24) % 6;
        office.placedObjects.push({
          instanceId: `stress_obj_${f}`,
          itemId: f % 3 === 0 ? 'workstation_dev_bundle' : f % 3 === 1 ? 'plant_small' : 'monitor_dual',
          roomId: 'room_mega_floor',
          gridX: gx,
          gridY: gy,
          width: 1,
          height: 1,
          rotationDeg: 0,
          placementLayer: f % 3 === 2 ? 'desk_top' : 'floor',
          placedAtSimMs: startNow,
        });
      }
      state.virtualOffice = office;

      const projects: StudioProject[] = [];
      for (let p = 0; p < config.projects; p++) {
        projects.push({
          id: `proj_stress_${p}`,
          ideaId: 'idea_custom',
          title: `Stress App ${p}`,
          category: 'website',
          taskCategory: 'coding',
          vision: 'Stress test',
          targetAudience: 'Devs',
          mainProblem: 'Scale',
          coreFeatures: ['API'],
          visualDirection: 'Clean',
          priority: 'balanced',
          scope: 'standard',
          qualityTarget: 80,
          deadlineSimMs: state.gameClock.simEpochMs + 7 * 86_400_000,
          budgetUsd: 500,
          providerId: 'openai',
          accountId: accId,
          subscriptionInstanceId: subId,
          mainModelId: sub.selectedModelId ?? 'openai/gpt-5',
          fallbackModelId: null,
          useRouterPolicy: true,
          autonomyMode: 'autonomous',
          teamRoles: ['coder', 'qa'],
          state: 'implementation',
          progressPct: 45,
          activeGate: null,
          pauseInfo: null,
          revisionCount: 0,
          openDefects: 0,
          knownLimitations: 0,
          contextState: createInitialProjectContextState('standard'),
          qualityScore: 80,
          estimatedRewardMoney: 1200,
          revenueEarned: 0,
          netProfit: 0,
          totalTokensUsed: 12000,
          totalCostUsd: 1.0,
          requestIds: [],
          timeline: [],
          subTasksTotal: 10,
          subTasksDone: 4,
          createdAtSimMs: state.gameClock.simEpochMs,
          settledToEconomy: false,
        });
      }
      state.studioProjects = projects;
      state.gameClock.scheduledActivities = Array.from({ length: config.activeAgents }, (_, a) => ({
        id: `sch_stress_${a}`,
        type: 'subagent_task' as const,
        lane: 'agent' as const,
        title: `Stress task ${a}`,
        startedAtSimMs: state.gameClock.simEpochMs,
        durationSimMinutes: 180,
        completesAtSimMs: state.gameClock.simEpochMs + 180 * 60_000,
        progress: 0.25,
        status: 'in_progress' as const,
        payload: {
          studioProjectId: projects[a % Math.max(1, projects.length)]!.id,
          agentRole: (['planner', 'researcher', 'designer', 'coder', 'qa'] as const)[a % 5],
          subKey: `slice_${a}`,
          subAgentName: `Bot-${a + 1}`,
          taskName: `Slice ${a}`,
        },
      }));
      state.gameClock.lastRealTickMs = startNow;
      state.gameClock.paused = false;
      state.gameClock.speedMultiplier = 1;

      const startSimMs = state.gameClock.simEpochMs;
      const tickTimes: number[] = [];
      for (let i = 1; i <= 50; i++) {
        const t0Perf = performance.now();
        state = tickGameSimulation(state, startNow + i * 1000).state;
        tickTimes.push(performance.now() - t0Perf);
      }
      const wfStart = performance.now();
      const workforce = deriveVirtualOfficeWorkforce({
        office: state.virtualOffice!,
        studioProjects: state.studioProjects,
        scheduledActivities: state.gameClock.scheduledActivities,
        productOperations: state.productOperations,
        locale: 'en',
      });
      const bonuses = computeVirtualOfficeBonuses(state.virtualOffice!);
      const routeTest = findOfficePath(
        state.virtualOffice!,
        { x: 12, y: 11 },
        { x: 1, y: 2 }
      );
      const officeMs = Number((performance.now() - wfStart).toFixed(3));

      const serialized = JSON.stringify(state);
      const payloadKb = Number((Buffer.byteLength(serialized, 'utf8') / 1024).toFixed(2));
      const sorted = [...tickTimes].sort((a, b) => a - b);
      const meanMs = Number((tickTimes.reduce((a, b) => a + b, 0) / tickTimes.length).toFixed(3));
      const p95Ms = Number(sorted[Math.floor(sorted.length * 0.95)]!.toFixed(3));
      const simAdv = Number(((state.gameClock.simEpochMs - startSimMs) / 60_000).toFixed(1));
      const heapMb = Number((process.memoryUsage().heapUsed / (1024 * 1024)).toFixed(2));
      console.log(
        `[2.5D-BENCH] ${label}: simAdv=${simAdv}m robots=${workforce.totalRobotCount} furniture=${state.virtualOffice!.placedObjects.length} officeEval=${officeMs}ms payload=${payloadKb}KB tickMean=${meanMs}ms tickP95=${p95Ms}ms heap=${heapMb}MB bonusesStations=${bonuses.workstationCapacity} route=${routeTest?.length ?? 0}`
      );
      return { payloadKb, meanMs, p95Ms, officeMs, simAdv, robots: workforce.totalRobotCount };
    };

    const s10 = runLoad('10 Agents + 40 items', { projects: 3, activeAgents: 10, furnitureCount: 40 });
    const s25 = runLoad('25 Agents + 100 items', { projects: 5, activeAgents: 25, furnitureCount: 100 });
    const s50 = runLoad('50 Agents + 160 items', { projects: 8, activeAgents: 50, furnitureCount: 160 });
    const s100 = runLoad('100 Agents + 220 items', { projects: 12, activeAgents: 100, furnitureCount: 220 });

    expect(s10.simAdv).toBe(50);
    expect(s100.simAdv).toBe(50);
    expect(s100.robots).toBeGreaterThanOrEqual(100);
    expect(s10.p95Ms).toBeLessThan(25);
    expect(s25.p95Ms).toBeLessThan(40);
    expect(s50.p95Ms).toBeLessThan(75);
    expect(s100.p95Ms).toBeLessThan(125);
    expect(s100.officeMs).toBeLessThan(50);
    expect(s100.payloadKb).toBeLessThan(1000);
  });
});
