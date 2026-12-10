import { describe, expect, it } from 'vitest';
import {
  ALL_SEMANTIC_ITEMS_BY_ID,
  OFFICE_ITEM_CATALOG,
  OFFICE_TEMPLATES,
  applyOfficeTemplate,
  auditRoomSemantics,
  clearRoomAuditCache,
  computeUsableWorkstations,
  createFreeformRoom,
  createInitialVirtualOfficeState,
  deriveVirtualOfficeWorkforce,
  findOfficePath,
  getCachedRoomAudit,
  getFrontOffset,
  getOppositeRotation,
  makeWallEdgeKey,
  placeOfficeObject,
  repairLegacySpatialLayouts,
} from '../index';
import { getDirectionalSpriteInfo } from '../../../office25d/assetManifest';
import { computeObjectRenderSort, findSupportingFloorItem } from '../../../office25d/spriteAtlas';
import { buildPhysicalStageAsVirtualOffice } from '../../../office25d/PhysicalSpaceCanvas25D';
import { StudioSceneState } from '../../../office25d/physicalTypes';
import {
  applyOfficeTemplateAction,
  createInitialState,
  expandBuildablePlotAction,
  resizeFreeformRoomAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';

const BASE_SCENE: StudioSceneState = {
  locale: 'en',
  ownedUpgrades: [],
  studioTier: createInitialState(0, 'en').studioTier,
  worldStage: 'stage_0_rented_room',
  activeSpace: 'physical',
  virtualStudioStage: 'virtual_stage_0_command_pod',
  isBuilding: false,
  buildStage: 'idle',
  buildProgress: 0,
  isTraining: false,
  activeAgentId: 'sparky_basic',
  publishedCount: 0,
  celebrationNonce: 0,
  simSpeed: 1,
};

describe('Semantic Room Design, Spatial Validation & Realistic Furniture Arrangement', () => {
  it('enforces complete semantic metadata on every furniture/equipment/physical item', () => {
    for (const item of OFFICE_ITEM_CATALOG) {
      expect(item.semanticRole, `Missing semanticRole on ${item.id}`).toBeDefined();
      expect(item.compatibleRoomTypes?.length, `Missing compatibleRoomTypes on ${item.id}`).toBeGreaterThan(0);
      expect(typeof item.blocksWindow).toBe('boolean');
      expect(item.relationships?.requiresSurface).toBeDefined();
    }
    expect(ALL_SEMANTIC_ITEMS_BY_ID['phys_bed_single']?.compatibleRoomTypes).toContain('tiny_rented_bedroom');
    expect(ALL_SEMANTIC_ITEMS_BY_ID['phys_bed_single']?.compatibleRoomTypes).not.toContain('engineering_dept');
  });

  it('rejects broken/random room arrangements (facing-away chairs, doorway blocks, window blocks, beds in Engineering)', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const office = createInitialVirtualOfficeState(t0);
    const starter = office.rooms[0]!;

    // 1. Placing a tall bookshelf directly across North window edge H(13,6) must fail
    const badWin = placeOfficeObject(office, {
      itemId: 'bookshelf_oak',
      gridX: 13,
      gridY: 6,
      rotationDeg: 90,
      money: 5_000,
      simEpochMs: t0,
    });
    expect(badWin.ok).toBe(false);
    if (!badWin.ok) expect(badWin.error).toBe('cannot_block_window');

    // 2. Placing a bed inside an Engineering room must fail semantic compatibility
    const engCreate = createFreeformRoom(
      { ...office, unlockedBounds: { minX: 0, minY: 0, maxX: 24, maxY: 18 } },
      {
        x: 2,
        y: 2,
        width: 5,
        height: 4,
        departmentId: 'engineering',
        money: 5_000,
        simEpochMs: t0,
      }
    );
    expect(engCreate.ok).toBe(true);
    if (engCreate.ok) {
      const brokenRoom = { ...engCreate.room };
      const brokenOffice = {
        ...engCreate.nextOffice,
        placedObjects: [
          ...engCreate.nextOffice.placedObjects,
          {
            instanceId: 'bad_bed',
            itemId: 'phys_bed_single',
            roomId: brokenRoom.id,
            gridX: 2,
            gridY: 2,
            width: 2,
            height: 1,
            rotationDeg: 0 as const,
            placementLayer: 'floor' as const,
            placedAtSimMs: t0,
          },
          // Misoriented chair facing AWAY from desk at (5, 2)
          {
            instanceId: 'bad_desk',
            itemId: 'desk_simple',
            roomId: brokenRoom.id,
            gridX: 5,
            gridY: 2,
            width: 1,
            height: 1,
            rotationDeg: 90 as const,
            placementLayer: 'floor' as const,
            placedAtSimMs: t0,
          },
          {
            instanceId: 'bad_pc',
            itemId: 'pc_desktop',
            roomId: brokenRoom.id,
            gridX: 5,
            gridY: 2,
            width: 1,
            height: 1,
            rotationDeg: 90 as const,
            placementLayer: 'desk_top' as const,
            placedAtSimMs: t0,
          },
          {
            instanceId: 'bad_chair',
            itemId: 'chair_ergonomic',
            roomId: brokenRoom.id,
            gridX: 5,
            gridY: 3,
            width: 1,
            height: 1,
            rotationDeg: 90 as const, // facing AWAY (+Y) instead of 270 (-Y)!
            placementLayer: 'floor' as const,
            placedAtSimMs: t0,
          },
        ],
      };
      const brokenAudit = auditRoomSemantics(brokenOffice, brokenRoom);
      expect(brokenAudit.isValid).toBe(false);
      expect(brokenAudit.violations.some((v) => v.code === 'incompatible_item_for_room')).toBe(true);
      expect(brokenAudit.violations.some((v) => v.code === 'workstation_orientation_mismatch')).toBe(true);
    }
    expect(starter.id).toBe('room_starter_hq');
  });

  it('validates Redesigned Physical Space Stage 0 (Tiny Rented Room), Stage 1-2 (Personal Home Office), and Stage 3-7 (Shared Studio)', () => {
    for (const stageIdx of [0, 1, 2, 3, 5, 7]) {
      const { office, room, roomFunction } = buildPhysicalStageAsVirtualOffice(stageIdx, BASE_SCENE);
      const audit = auditRoomSemantics(office, room, roomFunction);

      expect(audit.isValid, `Stage ${stageIdx} violations: ${JSON.stringify(audit.violations)}`).toBe(true);
      expect(audit.score).toBeGreaterThanOrEqual(92);
      expect(audit.doorTiles.length).toBeGreaterThanOrEqual(1);
      expect(audit.workstations.length).toBeGreaterThanOrEqual(1);
      for (const ws of audit.workstations) {
        expect(ws.facingValid).toBe(true);
        expect(ws.reachableFromDoor).toBe(true);
      }
      expect(audit.circulationRatio).toBeGreaterThanOrEqual(0.28);
    }
  });

  it('validates Virtual Office Starter HQ and ALL 9 Designed Room Templates with aligned facing & accessible Agent workstations', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const starterOffice = createInitialVirtualOfficeState(t0);
    const starterAudit = auditRoomSemantics(starterOffice, starterOffice.rooms[0]!);
    expect(starterAudit.isValid, JSON.stringify(starterAudit.violations)).toBe(true);
    expect(starterAudit.score).toBe(100);
    expect(starterAudit.workstations).toHaveLength(1);
    expect(starterAudit.workstations[0]!.facingValid).toBe(true);
    expect(starterAudit.workstations[0]!.reachableFromDoor).toBe(true);

    // Ensure Robot targets sit right on accessible facing chair
    const workforce = deriveVirtualOfficeWorkforce({
      office: starterOffice,
      studioProjects: [],
      scheduledActivities: [],
      locale: 'en',
    });
    expect(workforce.employees[0]!.targetTileX).toBe(starterAudit.workstations[0]!.sitX);
    expect(workforce.employees[0]!.targetTileY).toBe(starterAudit.workstations[0]!.sitY);

    // Validate EVERY template in OFFICE_TEMPLATES
    expect(OFFICE_TEMPLATES.length).toBeGreaterThanOrEqual(8);
    for (const tpl of OFFICE_TEMPLATES) {
      const cleanOffice: ReturnType<typeof createInitialVirtualOfficeState> = {
        ...createInitialVirtualOfficeState(t0),
        unlockedBounds: { minX: 0, minY: 0, maxX: 24, maxY: 18 },
        rooms: [],
        wallEdges: {},
        placedObjects: [],
      };
      const applied = applyOfficeTemplate(cleanOffice, {
        templateId: tpl.id,
        x: 2,
        y: 2,
        money: 20_000,
        simEpochMs: t0,
      });
      expect(applied.ok, `Template ${tpl.id} failed to apply`).toBe(true);
      if (!applied.ok) continue;

      expect(
        applied.nextOffice.placedObjects.length,
        `Template ${tpl.id} dropped objects on collision/validation!`
      ).toBe(tpl.objects.length);

      const audit = auditRoomSemantics(applied.nextOffice, applied.room);
      expect(
        audit.isValid,
        `Template ${tpl.id} invalid: ${JSON.stringify(audit.violations)}`
      ).toBe(true);
      expect(audit.score).toBeGreaterThanOrEqual(92);

      // Verify A* doorway accessibility into the room interior
      const door = audit.doorTiles[0]!;
      const route = findOfficePath(applied.nextOffice, door, door);
      expect(route).not.toBeNull();
    }
  });

  it('persists redesigned rooms across JSON save/reload, keeps construction editing safe, and caches room audits per structureVersion', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    state = { ...state, money: 25_000 };
    state = expandBuildablePlotAction(state, 'west', t0).state;
    state = expandBuildablePlotAction(state, 'west', t0).state;

    const tplApplied = applyOfficeTemplateAction(
      state,
      { templateId: 'tpl_meeting_room', x: 3, y: 4 },
      t0
    );
    expect(tplApplied.error).toBeUndefined();
    state = tplApplied.state;
    const meetingRoom = state.virtualOffice!.rooms[state.virtualOffice!.rooms.length - 1]!;

    // Audit cache returns exact same object reference for identical structureVersion
    clearRoomAuditCache();
    const audit1 = getCachedRoomAudit(state.virtualOffice!, meetingRoom);
    const audit2 = getCachedRoomAudit(state.virtualOffice!, meetingRoom);
    expect(audit1).toBe(audit2);
    expect(audit1.isValid).toBe(true);

    // Expanding room by +1 width keeps all existing objects valid (x:3..8 avoids room_starter_hq at x:9..15)
    const resized = resizeFreeformRoomAction(state, meetingRoom.id, {
      x: 3,
      y: 4,
      width: 6,
      height: 5,
    });
    expect(resized.error).toBeUndefined();
    state = resized.state;

    // Save -> Reload persistence preserves semantic layout & workstations
    const reloaded = parseAndApplyOffline(JSON.stringify(state), t0 + 60_000);
    const reloadedMeeting = reloaded.state.virtualOffice!.rooms.find(
      (r) => r.id === meetingRoom.id
    )!;
    const postReloadAudit = auditRoomSemantics(reloaded.state.virtualOffice!, reloadedMeeting);
    expect(postReloadAudit.isValid).toBe(true);
    expect(computeUsableWorkstations(reloaded.state.virtualOffice!).length).toBeGreaterThanOrEqual(1);

    // Verify frontOffset / oppositeRotation consistency
    expect(getFrontOffset(0)).toEqual({ dx: 1, dy: 0 });
    expect(getFrontOffset(90)).toEqual({ dx: 0, dy: 1 });
    expect(getOppositeRotation(90)).toBe(270);
    expect(makeWallEdgeKey('H', 1, 2)).toBe('H:1,2');
  });

  it('calibrates Kenney _NW/_NE orientations, enforces support surfaces & depth sort, and repairs legacy sideways chairs', () => {
    // 1. Directional _NW <-> _NE verification across furniture assets
    expect(getDirectionalSpriteInfo('chair_ergonomic', 0)?.dir.path).toBe('furniture/chairDesk_SE.png');
    expect(getDirectionalSpriteInfo('chair_ergonomic', 90)?.dir.path).toBe('furniture/chairDesk_SW.png');
    expect(getDirectionalSpriteInfo('chair_ergonomic', 180)?.dir.path).toBe('furniture/chairDesk_NE.png');
    expect(getDirectionalSpriteInfo('chair_ergonomic', 270)?.dir.path).toBe('furniture/chairDesk_NW.png');
    expect(getDirectionalSpriteInfo('desk_executive', 180)?.dir.path).toBe('furniture/table_NW.png');
    expect(getDirectionalSpriteInfo('desk_executive', 270)?.dir.path).toBe('furniture/table_NE.png');
    expect(getDirectionalSpriteInfo('desk_books', 0)?.dir.path).toBe('furniture/books_SE.png');
    expect(getDirectionalSpriteInfo('desk_books', 270)?.dir.path).toBe('furniture/books_NW.png');

    // 2. Support-surface validation: desk_books rejected on empty floor, allowed on desk & oak bookshelf
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const base = createInitialVirtualOfficeState(t0);
    const floatingBook = placeOfficeObject(base, {
      itemId: 'desk_books',
      gridX: 12,
      gridY: 8,
      rotationDeg: 0,
      money: 5000,
      simEpochMs: t0,
    });
    expect(floatingBook.ok).toBe(false);
    if (!floatingBook.ok) expect(floatingBook.error).toBe('requires_desk_surface');

    const shelfBook = placeOfficeObject(base, {
      itemId: 'desk_books',
      gridX: 9,
      gridY: 8,
      rotationDeg: 0,
      money: 5000,
      simEpochMs: t0,
    });
    expect(shelfBook.ok).toBe(true);

    // 3. Support-surface depth sort: monitor on 2x1 desk_executive sorts strictly above desk; chair behind desk sorts behind desk
    const desk2x1 = { itemId: 'desk_executive', gridX: 1, gridY: 1, width: 2, height: 1, placementLayer: 'floor' };
    const monOnLeftWing = { itemId: 'monitor_ultrawide', gridX: 1, gridY: 1, width: 1, height: 1, placementLayer: 'desk_top' };
    const chairBehindDesk = { itemId: 'chair_ergonomic', gridX: 1, gridY: 0, width: 1, height: 1, placementLayer: 'floor' };
    const chairInFront = { itemId: 'chair_ergonomic', gridX: 1, gridY: 2, width: 1, height: 1, placementLayer: 'floor' };

    const sup = findSupportingFloorItem([desk2x1, chairBehindDesk, chairInFront], monOnLeftWing.gridX, monOnLeftWing.gridY);
    expect(sup?.itemId).toBe('desk_executive');
    const deskSort = computeObjectRenderSort(desk2x1);
    const monSort = computeObjectRenderSort(monOnLeftWing, sup);
    const backChairSort = computeObjectRenderSort(chairBehindDesk);
    const frontChairSort = computeObjectRenderSort(chairInFront);

    expect(monSort.depth).toBeGreaterThan(deskSort.depth);
    expect(monSort.surfaceLiftPx).toBe(22);
    expect(backChairSort.depth).toBeLessThan(deskSort.depth);
    expect(frontChairSort.depth).toBeGreaterThan(deskSort.depth);

    // 4. Legacy save auto-repair: sideways chair gets rotated cleanly into desk without deleting objects
    const brokenLegacy = {
      ...base,
      placedObjects: base.placedObjects.map((o) =>
        o.instanceId === 'vo_init_chair' ? { ...o, rotationDeg: 0 as const } : o
      ),
    };
    const repaired = repairLegacySpatialLayouts(brokenLegacy);
    expect(repaired.placedObjects.length).toBe(base.placedObjects.length);
    const fixedChair = repaired.placedObjects.find((o) => o.instanceId === 'vo_init_chair')!;
    expect(fixedChair.rotationDeg).toBe(270);
  });
});
