import { DEPARTMENT_REQUIREMENTS_BY_ID, OFFICE_ITEMS_BY_ID, OFFICE_TEMPLATES } from './officeCatalog';
import { validatePlacementSemantics } from './semanticRoomEngine';
import {
  DOOR_SEGMENT_COST,
  FLOOR_REPAINT_PER_TILE_COST,
  FloorMaterialStyle,
  FreeformRoom,
  LAND_EXPANSION_COST_PER_TILE,
  PlacedOfficeObject,
  ProductWorkArea,
  ROOM_TILE_BUILD_COST,
  VIRTUAL_OFFICE_GRID_HEIGHT,
  VIRTUAL_OFFICE_GRID_WIDTH,
  VirtualDepartmentId,
  VirtualOfficeBonuses,
  VirtualOfficeSnapshot,
  VirtualOfficeState,
  WALL_SEGMENT_COST,
  WINDOW_SEGMENT_COST,
  WallEdgeKind,
  WallEdgeOrientation,
  WallMaterialStyle,
  getItemFacingRotation,
  getItemFrontOffset,
  getRotationToward,
  makeWallEdgeKey,
} from './officeTypes';

export interface UsableWorkstationSlot {
  id: string;
  roomId: string | null;
  departmentId: VirtualDepartmentId;
  objectId: string;
  deskX: number;
  deskY: number;
  sitX: number;
  sitY: number;
  kind: 'composite' | 'bundle';
  accessible: boolean;
}

const MAX_UNDO_HISTORY = 30;

function cloneSnapshot(
  office: VirtualOfficeState,
  label: string,
  costDeltaUsd: number
): VirtualOfficeSnapshot {
  return {
    label,
    unlockedBounds: { ...office.unlockedBounds },
    rooms: office.rooms.map((r) => ({ ...r })),
    wallEdges: { ...office.wallEdges },
    placedObjects: office.placedObjects.map((o) => ({ ...o })),
    productWorkAreas: office.productWorkAreas.map((p) => ({ ...p })),
    manualAgentAssignments: { ...office.manualAgentAssignments },
    costDeltaUsd,
  };
}

function pushUndo(
  prev: VirtualOfficeState,
  next: VirtualOfficeState,
  label: string,
  costDeltaUsd: number
): VirtualOfficeState {
  const snap = cloneSnapshot(prev, label, costDeltaUsd);
  return {
    ...next,
    undoStack: [...prev.undoStack, snap].slice(-MAX_UNDO_HISTORY),
    redoStack: [],
    structureVersion: prev.structureVersion + 1,
  };
}

export function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function getRoomAtTile(
  office: VirtualOfficeState,
  gx: number,
  gy: number
): FreeformRoom | null {
  for (const r of office.rooms) {
    if (gx >= r.x && gx < r.x + r.width && gy >= r.y && gy < r.y + r.height) {
      return r;
    }
  }
  return null;
}

function generateRoomPerimeterWalls(
  room: FreeformRoom,
  existingEdges: Record<string, WallEdgeKind>,
  otherRooms: FreeformRoom[],
  ensureEntranceDoor = true
): Record<string, WallEdgeKind> {
  const edges = { ...existingEdges };
  const isAdjacentToOtherRoom = (gx: number, gy: number): boolean =>
    otherRooms.some(
      (r) => gx >= r.x && gx < r.x + r.width && gy >= r.y && gy < r.y + r.height
    );

  // North & South horizontal edges
  for (let x = room.x; x < room.x + room.width; x++) {
    const northKey = makeWallEdgeKey('H', x, room.y);
    if (!edges[northKey]) {
      edges[northKey] = isAdjacentToOtherRoom(x, room.y - 1) ? 'wall' : 'wall';
    }
    const southKey = makeWallEdgeKey('H', x, room.y + room.height);
    if (!edges[southKey]) {
      edges[southKey] = 'wall';
    }
  }

  // West & East vertical edges
  for (let y = room.y; y < room.y + room.height; y++) {
    const westKey = makeWallEdgeKey('V', room.x, y);
    if (!edges[westKey]) {
      edges[westKey] = 'wall';
    }
    const eastKey = makeWallEdgeKey('V', room.x + room.width, y);
    if (!edges[eastKey]) {
      edges[eastKey] = 'wall';
    }
  }

  if (ensureEntranceDoor) {
    // Check if perimeter already has a door or open edge
    let hasPassage = false;
    for (let x = room.x; x < room.x + room.width; x++) {
      const n = edges[makeWallEdgeKey('H', x, room.y)];
      const s = edges[makeWallEdgeKey('H', x, room.y + room.height)];
      if (n === 'door' || n === 'open' || s === 'door' || s === 'open') {
        hasPassage = true;
        break;
      }
    }
    if (!hasPassage) {
      for (let y = room.y; y < room.y + room.height; y++) {
        const w = edges[makeWallEdgeKey('V', room.x, y)];
        const e = edges[makeWallEdgeKey('V', room.x + room.width, y)];
        if (w === 'door' || w === 'open' || e === 'door' || e === 'open') {
          hasPassage = true;
          break;
        }
      }
    }
    if (!hasPassage) {
      // Place door facing south or adjacent room center
      const doorX = room.x + Math.floor(room.width / 2);
      edges[makeWallEdgeKey('H', doorX, room.y + room.height)] = 'door';
    }
  }

  return edges;
}

/**
 * Initializes the new 2.5D Virtual Office with a compact starter workspace
 * (one 6x5 studio room, 1 starter desk + chair + desktop PC + small plant)
 * inside a 12x10 central buildable plot on a 24x18 campus grid.
 * Never auto-constructs a completed 9-room corporate headquarters.
 */
export function createInitialVirtualOfficeState(
  simEpochMs = 0
): VirtualOfficeState {
  const starterRoom: FreeformRoom = {
    id: 'room_starter_hq',
    departmentId: 'general',
    customName: null,
    x: 13,
    y: 13,
    width: 6,
    height: 5,
    floorStyle: 'warm_oak',
    wallStyle: 'glass_partition',
    accentColor: '#0f766e',
    unlockedAtSimMs: simEpochMs,
  };

  let wallEdges: Record<string, WallEdgeKind> = generateRoomPerimeterWalls(
    starterRoom,
    {},
    [],
    false
  );
  // Crisp glass windows on North wall + welcoming front entrance door on South wall
  wallEdges[makeWallEdgeKey('H', 14, 13)] = 'window';
  wallEdges[makeWallEdgeKey('H', 17, 13)] = 'window';
  wallEdges[makeWallEdgeKey('H', 16, 18)] = 'door';

  const placedObjects: PlacedOfficeObject[] = [
    // Work Zone beneath North-West window H(14,13): Desk faces SW (+Y), Monitor+KB+Mouse face SW, Chair faces NE (270°) into desk
    {
      instanceId: 'vo_init_desk',
      itemId: 'desk_simple',
      roomId: starterRoom.id,
      gridX: 14,
      gridY: 13,
      width: 1,
      height: 1,
      rotationDeg: 90,
      placementLayer: 'floor',
      placedAtSimMs: simEpochMs,
    },
    {
      instanceId: 'vo_init_pc',
      itemId: 'pc_desktop',
      roomId: starterRoom.id,
      gridX: 14,
      gridY: 13,
      width: 1,
      height: 1,
      rotationDeg: 90,
      placementLayer: 'desk_top',
      placedAtSimMs: simEpochMs,
    },
    {
      instanceId: 'vo_init_chair',
      itemId: 'chair_ergonomic',
      roomId: starterRoom.id,
      gridX: 14,
      gridY: 14,
      width: 1,
      height: 1,
      rotationDeg: 270,
      placementLayer: 'floor',
      placedAtSimMs: simEpochMs,
    },
    // Storage & Reference Zone aligned against West wall
    {
      instanceId: 'vo_init_shelf',
      itemId: 'bookshelf_oak',
      roomId: starterRoom.id,
      gridX: 13,
      gridY: 15,
      width: 1,
      height: 1,
      rotationDeg: 0,
      placementLayer: 'floor',
      placedAtSimMs: simEpochMs,
    },
    {
      instanceId: 'vo_init_art',
      itemId: 'wall_art_frame',
      roomId: starterRoom.id,
      gridX: 13,
      gridY: 13,
      width: 1,
      height: 1,
      rotationDeg: 0,
      placementLayer: 'wall',
      placedAtSimMs: simEpochMs,
    },
    // Corner accent plant leaving open walkways and build space
    {
      instanceId: 'vo_init_plant',
      itemId: 'plant_small',
      roomId: starterRoom.id,
      gridX: 18,
      gridY: 13,
      width: 1,
      height: 1,
      rotationDeg: 0,
      placementLayer: 'floor',
      placedAtSimMs: simEpochMs,
    },
  ];

  return {
    schemaVersion: 2,
    gridWidth: VIRTUAL_OFFICE_GRID_WIDTH,
    gridHeight: VIRTUAL_OFFICE_GRID_HEIGHT,
    unlockedBounds: {
      minX: 10,
      minY: 10,
      maxX: 22,
      maxY: 22,
    },
    mainEntrance: { x: 16, y: 18 },
    rooms: [starterRoom],
    wallEdges,
    placedObjects,
    productWorkAreas: [],
    manualAgentAssignments: {},
    unlockedDepartments: ['general', 'command_center'],
    undoStack: [],
    redoStack: [],
    selectedRoomId: starterRoom.id,
    nextSeq: 10,
    structureVersion: 1,
  };
}

/**
 * Non-destructively repairs pre-overhaul saved object orientations (sideways chairs/monitors,
 * misaligned starter desk pairs) without removing player rooms or items.
 */
export function repairLegacySpatialLayouts(
  office: VirtualOfficeState
): VirtualOfficeState {
  if (!office.placedObjects || office.placedObjects.length === 0) return office;
  let changed = false;
  const floorDesks = office.placedObjects.filter((o) => {
    if (o.placementLayer !== 'floor') return false;
    const sp = OFFICE_ITEMS_BY_ID[o.itemId];
    return Boolean(sp?.isDeskSurface || sp?.isCompleteWorkstation);
  });
  const meetingTables = office.placedObjects.filter(
    (o) => o.placementLayer === 'floor' && o.itemId === 'table_meeting'
  );
  const deskTopComputers = office.placedObjects.filter(
    (o) => o.placementLayer === 'desk_top' && OFFICE_ITEMS_BY_ID[o.itemId]?.isComputer
  );

  // If starter HQ still has default vo_init_desk/pc/chair at pre-fix coords/rotations, snap cleanly
  const hasStarterBroken =
    office.placedObjects.some(
      (o) => o.instanceId === 'vo_init_desk' && o.gridX === 10 && o.gridY === 6 && o.rotationDeg !== 90
    ) ||
    office.placedObjects.some(
      (o) => o.instanceId === 'vo_init_chair' && o.gridX === 10 && o.gridY === 7 && o.rotationDeg !== 270
    );

  const nextObjects = office.placedObjects.map((obj) => {
    if (hasStarterBroken) {
      if (obj.instanceId === 'vo_init_desk' && obj.gridX === 10 && obj.gridY === 6) {
        changed = true;
        return { ...obj, rotationDeg: 90 as const };
      }
      if (obj.instanceId === 'vo_init_pc' && obj.gridX === 10 && obj.gridY === 6) {
        changed = true;
        return { ...obj, rotationDeg: 90 as const };
      }
      if (obj.instanceId === 'vo_init_chair' && obj.gridX === 10 && obj.gridY === 7) {
        changed = true;
        return { ...obj, rotationDeg: 270 as const };
      }
    }

    const spec = OFFICE_ITEMS_BY_ID[obj.itemId];
    if (!spec) return obj;

    // 1. Ensure desk_top computers align with supporting desk facing rotation
    if (obj.placementLayer === 'desk_top' && spec.isComputer) {
      const supDesk = floorDesks.find(
        (d) =>
          obj.gridX >= d.gridX &&
          obj.gridX < d.gridX + d.width &&
          obj.gridY >= d.gridY &&
          obj.gridY < d.gridY + d.height
      );
      if (supDesk) {
        const expected = getItemFacingRotation(supDesk.itemId, supDesk.rotationDeg);
        if (obj.rotationDeg !== expected) {
          changed = true;
          return { ...obj, rotationDeg: expected };
        }
      }
    }

    // 2. Ensure chairs adjacent to a workstation desk or meeting table face into it cleanly
    if (obj.placementLayer === 'floor' && spec.isChair) {
      if (obj.itemId === 'chair_meeting') {
        const nearTable = meetingTables.find(
          (t) =>
            obj.gridX >= t.gridX - 1 &&
            obj.gridX <= t.gridX + t.width &&
            obj.gridY >= t.gridY - 1 &&
            obj.gridY <= t.gridY + t.height
        );
        if (nearTable) {
          const cx = Math.min(nearTable.gridX + nearTable.width - 1, Math.max(nearTable.gridX, obj.gridX));
          const cy = Math.min(nearTable.gridY + nearTable.height - 1, Math.max(nearTable.gridY, obj.gridY));
          const targetRot = getRotationToward(obj.gridX, obj.gridY, cx, cy);
          if (obj.rotationDeg !== targetRot) {
            changed = true;
            return { ...obj, rotationDeg: targetRot };
          }
        }
      } else {
        // Orthogonal adjacent desk with computer
        const pairedDesk = floorDesks.find((d) => {
          const dxMatch =
            obj.gridX >= d.gridX &&
            obj.gridX < d.gridX + d.width &&
            (obj.gridY === d.gridY - 1 || obj.gridY === d.gridY + d.height);
          const dyMatch =
            obj.gridY >= d.gridY &&
            obj.gridY < d.gridY + d.height &&
            (obj.gridX === d.gridX - 1 || obj.gridX === d.gridX + d.width);
          if (!dxMatch && !dyMatch) return false;
          const hasComp = deskTopComputers.some(
            (c) =>
              c.gridX >= d.gridX &&
              c.gridX < d.gridX + d.width &&
              c.gridY >= d.gridY &&
              c.gridY < d.gridY + d.height
          );
          return hasComp || Boolean(OFFICE_ITEMS_BY_ID[d.itemId]?.isCompleteWorkstation);
        });
        if (pairedDesk) {
          const tx = Math.min(pairedDesk.gridX + pairedDesk.width - 1, Math.max(pairedDesk.gridX, obj.gridX));
          const ty = Math.min(pairedDesk.gridY + pairedDesk.height - 1, Math.max(pairedDesk.gridY, obj.gridY));
          const targetRot = getRotationToward(obj.gridX, obj.gridY, tx, ty);
          if (obj.rotationDeg !== targetRot) {
            changed = true;
            return { ...obj, rotationDeg: targetRot };
          }
        }
      }
    }

    return obj;
  });

  if (!changed) return office;
  return {
    ...office,
    placedObjects: nextObjects,
    structureVersion: office.structureVersion + 1,
  };
}

export function normalizeVirtualOfficeState(
  raw: unknown,
  simEpochMs = 0
): VirtualOfficeState {
  if (!raw || typeof raw !== 'object') {
    return createInitialVirtualOfficeState(simEpochMs);
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== 2 || !Array.isArray(obj.rooms)) {
    return createInitialVirtualOfficeState(simEpochMs);
  }
  const typed = obj as unknown as VirtualOfficeState;
  const nextGridW = Math.max(VIRTUAL_OFFICE_GRID_WIDTH, typed.gridWidth || VIRTUAL_OFFICE_GRID_WIDTH);
  const nextGridH = Math.max(VIRTUAL_OFFICE_GRID_HEIGHT, typed.gridHeight || VIRTUAL_OFFICE_GRID_HEIGHT);
  const normalized: VirtualOfficeState = {
    schemaVersion: 2,
    gridWidth: nextGridW,
    gridHeight: nextGridH,
    unlockedBounds: typed.unlockedBounds ?? { minX: 10, minY: 10, maxX: 22, maxY: 22 },
    mainEntrance: typed.mainEntrance ?? { x: 16, y: 18 },
    rooms: typed.rooms,
    wallEdges: typed.wallEdges ?? {},
    placedObjects: Array.isArray(typed.placedObjects) ? typed.placedObjects : [],
    productWorkAreas: Array.isArray(typed.productWorkAreas) ? typed.productWorkAreas : [],
    manualAgentAssignments: typed.manualAgentAssignments ?? {},
    unlockedDepartments: Array.isArray(typed.unlockedDepartments)
      ? typed.unlockedDepartments
      : ['general', 'command_center'],
    legacyMigrationCreditUsd:
      typeof typed.legacyMigrationCreditUsd === 'number'
        ? typed.legacyMigrationCreditUsd
        : undefined,
    undoStack: Array.isArray(typed.undoStack) ? typed.undoStack.slice(-MAX_UNDO_HISTORY) : [],
    redoStack: Array.isArray(typed.redoStack) ? typed.redoStack.slice(-MAX_UNDO_HISTORY) : [],
    selectedRoomId: typed.selectedRoomId ?? typed.rooms[0]?.id ?? null,
    nextSeq: typeof typed.nextSeq === 'number' && typed.nextSeq >= 1 ? typed.nextSeq : 10,
    structureVersion:
      typeof typed.structureVersion === 'number' && typed.structureVersion >= 1
        ? typed.structureVersion
        : 1,
  };
  return repairLegacySpatialLayouts(normalized);
}

export function getEdgeDoorBlockedTiles(
  office: VirtualOfficeState
): Set<string> {
  const blocked = new Set<string>();
  for (const [key, kind] of Object.entries(office.wallEdges)) {
    if (kind !== 'door') continue;
    const m = /^(H|V):(-?\d+),(-?\d+)$/.exec(key);
    if (!m) continue;
    const ori = m[1];
    const x = Number(m[2]);
    const y = Number(m[3]);
    if (ori === 'H') {
      blocked.add(`${x},${y - 1}`);
      blocked.add(`${x},${y}`);
    } else {
      blocked.add(`${x - 1},${y}`);
      blocked.add(`${x},${y}`);
    }
  }
  return blocked;
}

export function getEffectiveFootprint(
  itemId: string,
  rotationDeg: 0 | 90 | 180 | 270
): { width: number; height: number } {
  const spec = OFFICE_ITEMS_BY_ID[itemId];
  if (!spec) return { width: 1, height: 1 };
  const swap = rotationDeg === 90 || rotationDeg === 270;
  return {
    width: swap ? spec.height : spec.width,
    height: swap ? spec.width : spec.height,
  };
}

export function validateRoomRect(
  office: VirtualOfficeState,
  rect: { x: number; y: number; width: number; height: number },
  params: {
    money: number;
    ignoreRoomId?: string;
    costUsd?: number;
  }
): { ok: true; costUsd: number } | { ok: false; error: string } {
  if (rect.width < 3 || rect.height < 3) {
    return { ok: false, error: 'min_room_size_3x3' };
  }
  const b = office.unlockedBounds;
  if (
    rect.x < b.minX ||
    rect.y < b.minY ||
    rect.x + rect.width > b.maxX ||
    rect.y + rect.height > b.maxY
  ) {
    return { ok: false, error: 'outside_unlocked_plot' };
  }
  for (const r of office.rooms) {
    if (params.ignoreRoomId && r.id === params.ignoreRoomId) continue;
    if (rectsOverlap(rect, r)) {
      return { ok: false, error: 'room_collision' };
    }
  }
  const costUsd =
    params.costUsd ?? rect.width * rect.height * ROOM_TILE_BUILD_COST;
  if (params.money < costUsd) {
    return { ok: false, error: 'insufficient_money' };
  }
  return { ok: true, costUsd };
}

export function createFreeformRoom(
  office: VirtualOfficeState,
  params: {
    x: number;
    y: number;
    width: number;
    height: number;
    departmentId?: VirtualDepartmentId;
    floorStyle?: FloorMaterialStyle;
    wallStyle?: WallMaterialStyle;
    customName?: string;
    money: number;
    simEpochMs: number;
  }
):
  | { ok: true; nextOffice: VirtualOfficeState; costPaid: number; room: FreeformRoom }
  | { ok: false; error: string } {
  const val = validateRoomRect(office, params, { money: params.money });
  if (!val.ok) return val;

  const deptId: VirtualDepartmentId = params.departmentId ?? 'general';
  const req = DEPARTMENT_REQUIREMENTS_BY_ID[deptId];
  const room: FreeformRoom = {
    id: `room_${office.nextSeq}`,
    departmentId: deptId,
    customName: params.customName?.trim().slice(0, 32) || null,
    x: params.x,
    y: params.y,
    width: params.width,
    height: params.height,
    floorStyle: params.floorStyle ?? 'warm_oak',
    wallStyle: params.wallStyle ?? 'glass_partition',
    accentColor: req?.accentColor ?? '#0d9488',
    unlockedAtSimMs: params.simEpochMs,
  };

  const nextEdges = generateRoomPerimeterWalls(
    room,
    office.wallEdges,
    office.rooms,
    true
  );

  const nextBase: VirtualOfficeState = {
    ...office,
    rooms: [...office.rooms, room],
    wallEdges: nextEdges,
    unlockedDepartments: office.unlockedDepartments.includes(deptId)
      ? office.unlockedDepartments
      : [...office.unlockedDepartments, deptId],
    selectedRoomId: room.id,
    nextSeq: office.nextSeq + 1,
  };

  return {
    ok: true,
    costPaid: val.costUsd,
    room,
    nextOffice: pushUndo(office, nextBase, `build_room_${room.id}`, -val.costUsd),
  };
}

export function resizeFreeformRoom(
  office: VirtualOfficeState,
  roomId: string,
  nextRect: { x: number; y: number; width: number; height: number },
  money: number
):
  | {
      ok: true;
      nextOffice: VirtualOfficeState;
      costPaid: number;
      refundUsd: number;
      warningCode?: string;
    }
  | { ok: false; error: string } {
  const room = office.rooms.find((r) => r.id === roomId);
  if (!room) return { ok: false, error: 'room_not_found' };

  const curArea = room.width * room.height;
  const nextArea = nextRect.width * nextRect.height;
  const deltaTiles = nextArea - curArea;
  const costUsd = deltaTiles > 0 ? deltaTiles * ROOM_TILE_BUILD_COST : 0;
  const refundUsd =
    deltaTiles < 0 ? Math.round(Math.abs(deltaTiles) * ROOM_TILE_BUILD_COST * 0.7) : 0;

  const val = validateRoomRect(office, nextRect, {
    money,
    ignoreRoomId: roomId,
    costUsd,
  });
  if (!val.ok) return val;

  // Reject if an existing placed floor object would sit outside the shrunken room
  const orphaned = office.placedObjects.filter((obj) => {
    if (obj.roomId !== roomId) return false;
    return (
      obj.gridX < nextRect.x ||
      obj.gridY < nextRect.y ||
      obj.gridX + obj.width > nextRect.x + nextRect.width ||
      obj.gridY + obj.height > nextRect.y + nextRect.height
    );
  });
  if (orphaned.length > 0) {
    return { ok: false, error: 'shrink_would_invalidate_furniture' };
  }

  // Strip old room-only edges on non-shared sides, then generate fresh perimeter walls
  const remainingRooms = office.rooms.filter((r) => r.id !== roomId);
  const cleanedEdges = { ...office.wallEdges };
  for (let x = room.x; x < room.x + room.width; x++) {
    const nk = makeWallEdgeKey('H', x, room.y);
    const sk = makeWallEdgeKey('H', x, room.y + room.height);
    if (!remainingRooms.some((r) => x >= r.x && x < r.x + r.width && (r.y + r.height === room.y))) {
      delete cleanedEdges[nk];
    }
    if (!remainingRooms.some((r) => x >= r.x && x < r.x + r.width && (r.y === room.y + room.height))) {
      delete cleanedEdges[sk];
    }
  }
  for (let y = room.y; y < room.y + room.height; y++) {
    const wk = makeWallEdgeKey('V', room.x, y);
    const ek = makeWallEdgeKey('V', room.x + room.width, y);
    if (!remainingRooms.some((r) => y >= r.y && y < r.y + r.height && (r.x + r.width === room.x))) {
      delete cleanedEdges[wk];
    }
    if (!remainingRooms.some((r) => y >= r.y && y < r.y + r.height && (r.x === room.x + room.width))) {
      delete cleanedEdges[ek];
    }
  }

  const updatedRoom: FreeformRoom = { ...room, ...nextRect };
  const rebuiltEdges = generateRoomPerimeterWalls(
    updatedRoom,
    cleanedEdges,
    remainingRooms,
    true
  );

  const nextBase: VirtualOfficeState = {
    ...office,
    rooms: office.rooms.map((r) => (r.id === roomId ? updatedRoom : r)),
    wallEdges: rebuiltEdges,
  };
  const netDelta = refundUsd - costUsd;
  return {
    ok: true,
    costPaid: costUsd,
    refundUsd,
    nextOffice: pushUndo(office, nextBase, `resize_room_${roomId}`, netDelta),
  };
}

export function setWallEdgeFeature(
  office: VirtualOfficeState,
  edge: { orientation: WallEdgeOrientation; x: number; y: number },
  kind: WallEdgeKind,
  money: number
):
  | { ok: true; nextOffice: VirtualOfficeState; costPaid: number }
  | { ok: false; error: string } {
  const b = office.unlockedBounds;
  if (
    edge.x < b.minX ||
    edge.y < b.minY ||
    edge.x > b.maxX ||
    edge.y > b.maxY
  ) {
    return { ok: false, error: 'outside_unlocked_plot' };
  }

  const key = makeWallEdgeKey(edge.orientation, edge.x, edge.y);
  const existing = office.wallEdges[key];
  if (existing === kind) return { ok: true, nextOffice: office, costPaid: 0 };

  if (kind === 'door') {
    // Validate door clearance: neither flanking tile should be blocked by tall storage/desk directly blocking doorway
    const tA =
      edge.orientation === 'H'
        ? { x: edge.x, y: edge.y - 1 }
        : { x: edge.x - 1, y: edge.y };
    const tB = { x: edge.x, y: edge.y };
    const blocksDoor = office.placedObjects.some((obj) => {
      if (obj.placementLayer !== 'floor') return false;
      const spec = OFFICE_ITEMS_BY_ID[obj.itemId];
      if (!spec?.blocksWalking) return false;
      const hitsA =
        tA.x >= obj.gridX &&
        tA.x < obj.gridX + obj.width &&
        tA.y >= obj.gridY &&
        tA.y < obj.gridY + obj.height;
      const hitsB =
        tB.x >= obj.gridX &&
        tB.x < obj.gridX + obj.width &&
        tB.y >= obj.gridY &&
        tB.y < obj.gridY + obj.height;
      return hitsA || hitsB;
    });
    if (blocksDoor) {
      return { ok: false, error: 'furniture_blocks_doorway' };
    }
  }

  const cost =
    kind === 'door'
      ? DOOR_SEGMENT_COST
      : kind === 'window'
      ? WINDOW_SEGMENT_COST
      : kind === 'wall'
      ? WALL_SEGMENT_COST
      : 0;
  if (money < cost) {
    return { ok: false, error: 'insufficient_money' };
  }

  const nextEdges = { ...office.wallEdges };
  if (kind === 'open') {
    nextEdges[key] = 'open';
  } else {
    nextEdges[key] = kind;
  }

  const nextBase: VirtualOfficeState = {
    ...office,
    wallEdges: nextEdges,
  };
  return {
    ok: true,
    costPaid: cost,
    nextOffice: pushUndo(office, nextBase, `edge_${key}_${kind}`, -cost),
  };
}

export function splitFreeformRoom(
  office: VirtualOfficeState,
  roomId: string,
  axis: 'vertical' | 'horizontal',
  offset: number,
  money: number
):
  | { ok: true; nextOffice: VirtualOfficeState; costPaid: number; newRoom: FreeformRoom }
  | { ok: false; error: string } {
  const room = office.rooms.find((r) => r.id === roomId);
  if (!room) return { ok: false, error: 'room_not_found' };
  if (axis === 'vertical') {
    if (offset < 3 || room.width - offset < 3) {
      return { ok: false, error: 'split_leaves_room_too_small' };
    }
  } else {
    if (offset < 3 || room.height - offset < 3) {
      return { ok: false, error: 'split_leaves_room_too_small' };
    }
  }

  const partitionLen = axis === 'vertical' ? room.height : room.width;
  const cost = partitionLen * WALL_SEGMENT_COST + DOOR_SEGMENT_COST;
  if (money < cost) return { ok: false, error: 'insufficient_money' };

  const roomA: FreeformRoom =
    axis === 'vertical'
      ? { ...room, width: offset }
      : { ...room, height: offset };
  const roomB: FreeformRoom =
    axis === 'vertical'
      ? {
          ...room,
          id: `room_${office.nextSeq}`,
          x: room.x + offset,
          width: room.width - offset,
          customName: room.customName ? `${room.customName} B` : null,
        }
      : {
          ...room,
          id: `room_${office.nextSeq}`,
          y: room.y + offset,
          height: room.height - offset,
          customName: room.customName ? `${room.customName} B` : null,
        };

  const nextEdges = { ...office.wallEdges };
  if (axis === 'vertical') {
    const wx = room.x + offset;
    for (let y = room.y; y < room.y + room.height; y++) {
      nextEdges[makeWallEdgeKey('V', wx, y)] =
        y === room.y + Math.floor(room.height / 2) ? 'door' : 'wall';
    }
  } else {
    const hy = room.y + offset;
    for (let x = room.x; x < room.x + room.width; x++) {
      nextEdges[makeWallEdgeKey('H', x, hy)] =
        x === room.x + Math.floor(room.width / 2) ? 'door' : 'wall';
    }
  }

  const nextObjects = office.placedObjects.map((obj) => {
    if (obj.roomId !== roomId) return obj;
    const inB =
      obj.gridX >= roomB.x &&
      obj.gridX < roomB.x + roomB.width &&
      obj.gridY >= roomB.y &&
      obj.gridY < roomB.y + roomB.height;
    return inB ? { ...obj, roomId: roomB.id } : obj;
  });

  const nextBase: VirtualOfficeState = {
    ...office,
    rooms: [...office.rooms.map((r) => (r.id === roomId ? roomA : r)), roomB],
    wallEdges: nextEdges,
    placedObjects: nextObjects,
    nextSeq: office.nextSeq + 1,
  };
  return {
    ok: true,
    costPaid: cost,
    newRoom: roomB,
    nextOffice: pushUndo(office, nextBase, `split_${roomId}`, -cost),
  };
}

export function mergeFreeformRooms(
  office: VirtualOfficeState,
  roomAId: string,
  roomBId: string
):
  | { ok: true; nextOffice: VirtualOfficeState; mergedRoom: FreeformRoom }
  | { ok: false; error: string } {
  const a = office.rooms.find((r) => r.id === roomAId);
  const b = office.rooms.find((r) => r.id === roomBId);
  if (!a || !b || a.id === b.id) return { ok: false, error: 'room_not_found' };

  const horizontalAdjacent =
    a.y === b.y &&
    a.height === b.height &&
    (a.x + a.width === b.x || b.x + b.width === a.x);
  const verticalAdjacent =
    a.x === b.x &&
    a.width === b.width &&
    (a.y + a.height === b.y || b.y + b.height === a.y);

  if (!horizontalAdjacent && !verticalAdjacent) {
    return { ok: false, error: 'rooms_must_share_full_aligned_edge' };
  }

  const minX = Math.min(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxX = Math.max(a.x + a.width, b.x + b.width);
  const maxY = Math.max(a.y + a.height, b.y + b.height);

  const mergedRoom: FreeformRoom = {
    ...a,
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };

  const nextEdges = { ...office.wallEdges };
  if (horizontalAdjacent) {
    const seamX = Math.max(a.x, b.x);
    for (let y = minY; y < maxY; y++) {
      nextEdges[makeWallEdgeKey('V', seamX, y)] = 'open';
    }
  } else {
    const seamY = Math.max(a.y, b.y);
    for (let x = minX; x < maxX; x++) {
      nextEdges[makeWallEdgeKey('H', x, seamY)] = 'open';
    }
  }

  const nextObjects = office.placedObjects.map((o) =>
    o.roomId === b.id ? { ...o, roomId: a.id } : o
  );
  const nextAreas = office.productWorkAreas.map((p) =>
    p.roomId === b.id ? { ...p, roomId: a.id, departmentId: mergedRoom.departmentId } : p
  );

  const nextBase: VirtualOfficeState = {
    ...office,
    rooms: office.rooms.filter((r) => r.id !== b.id).map((r) => (r.id === a.id ? mergedRoom : r)),
    wallEdges: nextEdges,
    placedObjects: nextObjects,
    productWorkAreas: nextAreas,
    selectedRoomId: mergedRoom.id,
  };
  return {
    ok: true,
    mergedRoom,
    nextOffice: pushUndo(office, nextBase, `merge_${a.id}_${b.id}`, 0),
  };
}

export function demolishFreeformRoom(
  office: VirtualOfficeState,
  roomId: string
):
  | { ok: true; nextOffice: VirtualOfficeState; refundUsd: number }
  | { ok: false; error: string } {
  if (office.rooms.length <= 1) {
    return { ok: false, error: 'cannot_demolish_last_room' };
  }
  const room = office.rooms.find((r) => r.id === roomId);
  if (!room) return { ok: false, error: 'room_not_found' };

  const roomRefund = Math.round(room.width * room.height * ROOM_TILE_BUILD_COST * 0.7);
  let itemRefund = 0;
  const keptObjects = office.placedObjects.filter((o) => {
    if (o.roomId === roomId) {
      const spec = OFFICE_ITEMS_BY_ID[o.itemId];
      itemRefund += spec ? Math.round(spec.cost * 0.7) : 0;
      return false;
    }
    return true;
  });
  const totalRefund = roomRefund + itemRefund;

  const remainingRooms = office.rooms.filter((r) => r.id !== roomId);
  const cleanedEdges = { ...office.wallEdges };
  for (let x = room.x; x < room.x + room.width; x++) {
    const nk = makeWallEdgeKey('H', x, room.y);
    const sk = makeWallEdgeKey('H', x, room.y + room.height);
    if (!remainingRooms.some((r) => x >= r.x && x < r.x + r.width && r.y + r.height === room.y)) {
      delete cleanedEdges[nk];
    }
    if (!remainingRooms.some((r) => x >= r.x && x < r.x + r.width && r.y === room.y + room.height)) {
      delete cleanedEdges[sk];
    }
  }
  for (let y = room.y; y < room.y + room.height; y++) {
    const wk = makeWallEdgeKey('V', room.x, y);
    const ek = makeWallEdgeKey('V', room.x + room.width, y);
    if (!remainingRooms.some((r) => y >= r.y && y < r.y + r.height && r.x + r.width === room.x)) {
      delete cleanedEdges[wk];
    }
    if (!remainingRooms.some((r) => y >= r.y && y < r.y + r.height && r.x === room.x + room.width)) {
      delete cleanedEdges[ek];
    }
  }

  const nextBase: VirtualOfficeState = {
    ...office,
    rooms: remainingRooms,
    wallEdges: cleanedEdges,
    placedObjects: keptObjects,
    productWorkAreas: office.productWorkAreas.filter((p) => p.roomId !== roomId),
    selectedRoomId: remainingRooms[0]?.id ?? null,
  };

  return {
    ok: true,
    refundUsd: totalRefund,
    nextOffice: pushUndo(office, nextBase, `demolish_${roomId}`, totalRefund),
  };
}

export function paintRoomFloor(
  office: VirtualOfficeState,
  roomId: string,
  floorStyle: FloorMaterialStyle,
  money: number
):
  | { ok: true; nextOffice: VirtualOfficeState; costPaid: number }
  | { ok: false; error: string } {
  const room = office.rooms.find((r) => r.id === roomId);
  if (!room) return { ok: false, error: 'room_not_found' };
  if (room.floorStyle === floorStyle) return { ok: true, nextOffice: office, costPaid: 0 };
  const cost = room.width * room.height * FLOOR_REPAINT_PER_TILE_COST;
  if (money < cost) return { ok: false, error: 'insufficient_money' };
  const nextBase: VirtualOfficeState = {
    ...office,
    rooms: office.rooms.map((r) => (r.id === roomId ? { ...r, floorStyle } : r)),
  };
  return {
    ok: true,
    costPaid: cost,
    nextOffice: pushUndo(office, nextBase, `floor_${roomId}_${floorStyle}`, -cost),
  };
}

export function restyleFreeformRoom(
  office: VirtualOfficeState,
  roomId: string,
  patch: {
    floorStyle?: FloorMaterialStyle;
    wallStyle?: WallMaterialStyle;
    accentColor?: string;
    customName?: string;
  }
): VirtualOfficeState {
  const nextBase: VirtualOfficeState = {
    ...office,
    rooms: office.rooms.map((r) =>
      r.id === roomId
        ? {
            ...r,
            floorStyle: patch.floorStyle ?? r.floorStyle,
            wallStyle: patch.wallStyle ?? r.wallStyle,
            accentColor: patch.accentColor ?? r.accentColor,
            customName:
              patch.customName !== undefined
                ? patch.customName.trim().slice(0, 32) || null
                : r.customName,
          }
        : r
    ),
  };
  return pushUndo(office, nextBase, `restyle_${roomId}`, 0);
}

export function assignRoomFunction(
  office: VirtualOfficeState,
  roomId: string,
  departmentId: VirtualDepartmentId
):
  | { ok: true; nextOffice: VirtualOfficeState }
  | { ok: false; error: string } {
  const room = office.rooms.find((r) => r.id === roomId);
  if (!room) return { ok: false, error: 'room_not_found' };
  const req = DEPARTMENT_REQUIREMENTS_BY_ID[departmentId];
  const nextBase: VirtualOfficeState = {
    ...office,
    rooms: office.rooms.map((r) =>
      r.id === roomId
        ? { ...r, departmentId, accentColor: req?.accentColor ?? r.accentColor }
        : r
    ),
    unlockedDepartments: office.unlockedDepartments.includes(departmentId)
      ? office.unlockedDepartments
      : [...office.unlockedDepartments, departmentId],
  };
  return {
    ok: true,
    nextOffice: pushUndo(office, nextBase, `assign_dept_${roomId}_${departmentId}`, 0),
  };
}

export function validateObjectPlacement(
  office: VirtualOfficeState,
  params: {
    itemId: string;
    gridX: number;
    gridY: number;
    rotationDeg: 0 | 90 | 180 | 270;
    money: number;
    ignoreInstanceId?: string;
    costOverride?: number;
  }
):
  | { ok: true; roomId: string; width: number; height: number; costUsd: number }
  | { ok: false; error: string } {
  const spec = OFFICE_ITEMS_BY_ID[params.itemId];
  if (!spec) return { ok: false, error: 'unknown_item' };

  if (spec.supportedRotations && !spec.supportedRotations.includes(params.rotationDeg)) {
    return { ok: false, error: 'invalid_rotation' };
  }

  const costUsd = params.costOverride ?? spec.cost;
  if (params.money < costUsd) return { ok: false, error: 'insufficient_money' };

  const { width, height } = getEffectiveFootprint(params.itemId, params.rotationDeg);
  const b = office.unlockedBounds;
  if (
    params.gridX < b.minX ||
    params.gridY < b.minY ||
    params.gridX + width > b.maxX ||
    params.gridY + height > b.maxY
  ) {
    return { ok: false, error: 'outside_unlocked_plot' };
  }

  // Must sit cleanly inside ONE constructed room (no spanning across walls)
  const room = getRoomAtTile(office, params.gridX, params.gridY);
  if (!room) return { ok: false, error: 'must_place_inside_room' };
  if (
    params.gridX < room.x ||
    params.gridY < room.y ||
    params.gridX + width > room.x + room.width ||
    params.gridY + height > room.y + room.height
  ) {
    return { ok: false, error: 'crosses_room_boundary' };
  }

  // Check placementLayer rules
  if (spec.placementLayer === 'desk_top') {
    // Must sit completely on top of a valid support surface and not collide with other desk_top items
    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < height; dy++) {
        const tx = params.gridX + dx;
        const ty = params.gridY + dy;
        const hasSupport = office.placedObjects.some((obj) => {
          if (obj.placementLayer !== 'floor') return false;
          const ospec = OFFICE_ITEMS_BY_ID[obj.itemId];
          if (!ospec) return false;
          const canSupport =
            Boolean(ospec.isDeskSurface) ||
            Boolean(spec.allowBookcaseSupport && ospec.semanticRole === 'storage') ||
            (ospec.supportSurfaceHeightPx ?? 0) > 0;
          return (
            canSupport &&
            tx >= obj.gridX &&
            tx < obj.gridX + obj.width &&
            ty >= obj.gridY &&
            ty < obj.gridY + obj.height
          );
        });
        if (!hasSupport) return { ok: false, error: 'requires_desk_surface' };
      }
    }
    const desktopOverlap = office.placedObjects.some(
      (o) =>
        o.instanceId !== params.ignoreInstanceId &&
        o.placementLayer === 'desk_top' &&
        rectsOverlap(
          { x: params.gridX, y: params.gridY, width, height },
          { x: o.gridX, y: o.gridY, width: o.width, height: o.height }
        )
    );
    if (desktopOverlap) return { ok: false, error: 'desktop_slot_occupied' };
    return { ok: true, roomId: room.id, width, height, costUsd };
  }

  if (spec.placementLayer === 'rug') {
    const rugOverlap = office.placedObjects.some(
      (o) =>
        o.instanceId !== params.ignoreInstanceId &&
        o.placementLayer === 'rug' &&
        rectsOverlap(
          { x: params.gridX, y: params.gridY, width, height },
          { x: o.gridX, y: o.gridY, width: o.width, height: o.height }
        )
    );
    if (rugOverlap) return { ok: false, error: 'rug_overlap' };
    return { ok: true, roomId: room.id, width, height, costUsd };
  }

  if (spec.placementLayer === 'wall') {
    // Must sit on a room perimeter tile adjacent to a wall/window (never blocking a door)
    const onPerimeter =
      params.gridX === room.x ||
      params.gridY === room.y ||
      params.gridX + width === room.x + room.width ||
      params.gridY + height === room.y + room.height;
    if (!onPerimeter) return { ok: false, error: 'wall_item_must_hug_wall' };

    const wallOverlap = office.placedObjects.some(
      (o) =>
        o.instanceId !== params.ignoreInstanceId &&
        o.placementLayer === 'wall' &&
        rectsOverlap(
          { x: params.gridX, y: params.gridY, width, height },
          { x: o.gridX, y: o.gridY, width: o.width, height: o.height }
        )
    );
    if (wallOverlap) return { ok: false, error: 'wall_slot_occupied' };
    return { ok: true, roomId: room.id, width, height, costUsd };
  }

  // 'floor' layer: collision check against existing floor items + doorway clearance
  const floorOverlap = office.placedObjects.some(
    (o) =>
      o.instanceId !== params.ignoreInstanceId &&
      o.placementLayer === 'floor' &&
      rectsOverlap(
        { x: params.gridX, y: params.gridY, width, height },
        { x: o.gridX, y: o.gridY, width: o.width, height: o.height }
      )
  );
  if (floorOverlap) return { ok: false, error: 'item_collision' };

  if (spec.blocksWalking) {
    const doorTiles = getEdgeDoorBlockedTiles(office);
    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < height; dy++) {
        if (doorTiles.has(`${params.gridX + dx},${params.gridY + dy}`)) {
          return { ok: false, error: 'cannot_block_doorway' };
        }
      }
    }
  }

  if (spec.requiresAccessTile) {
    // At least one adjacent tile inside the same room must be walkable (not solid floor obstacle)
    const dirs = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ];
    let hasAccess = false;
    for (let dx = 0; dx < width && !hasAccess; dx++) {
      for (let dy = 0; dy < height && !hasAccess; dy++) {
        for (const [ox, oy] of dirs) {
          const ax = params.gridX + dx + ox;
          const ay = params.gridY + dy + oy;
          if (
            ax < room.x ||
            ay < room.y ||
            ax >= room.x + room.width ||
            ay >= room.y + room.height
          ) {
            continue;
          }
          if (
            ax >= params.gridX &&
            ax < params.gridX + width &&
            ay >= params.gridY &&
            ay < params.gridY + height
          ) {
            continue;
          }
          const solidBlocking = office.placedObjects.some((o) => {
            if (o.instanceId === params.ignoreInstanceId || o.placementLayer !== 'floor') {
              return false;
            }
            const os = OFFICE_ITEMS_BY_ID[o.itemId];
            return (
              os?.blocksWalking &&
              ax >= o.gridX &&
              ax < o.gridX + o.width &&
              ay >= o.gridY &&
              ay < o.gridY + o.height
            );
          });
          if (!solidBlocking) {
            hasAccess = true;
            break;
          }
        }
      }
    }
    if (!hasAccess) return { ok: false, error: 'missing_access_clearance' };
  }

  const semanticCheck = validatePlacementSemantics({
    office,
    room,
    spec,
    gridX: params.gridX,
    gridY: params.gridY,
    width,
    height,
    rotationDeg: params.rotationDeg,
  });
  if (!semanticCheck.ok) return semanticCheck;

  return { ok: true, roomId: room.id, width, height, costUsd };
}

export function placeOfficeObject(
  office: VirtualOfficeState,
  params: {
    itemId: string;
    gridX: number;
    gridY: number;
    rotationDeg?: 0 | 90 | 180 | 270;
    money: number;
    simEpochMs: number;
  }
):
  | { ok: true; nextOffice: VirtualOfficeState; costPaid: number; object: PlacedOfficeObject }
  | { ok: false; error: string } {
  const rot = params.rotationDeg ?? 0;
  const val = validateObjectPlacement(office, {
    itemId: params.itemId,
    gridX: params.gridX,
    gridY: params.gridY,
    rotationDeg: rot,
    money: params.money,
  });
  if (!val.ok) return val;

  const spec = OFFICE_ITEMS_BY_ID[params.itemId]!;
  const obj: PlacedOfficeObject = {
    instanceId: `vo_obj_${office.nextSeq}`,
    itemId: params.itemId,
    roomId: val.roomId,
    gridX: params.gridX,
    gridY: params.gridY,
    width: val.width,
    height: val.height,
    rotationDeg: rot,
    placementLayer: spec.placementLayer,
    placedAtSimMs: params.simEpochMs,
  };

  const nextBase: VirtualOfficeState = {
    ...office,
    placedObjects: [...office.placedObjects, obj],
    nextSeq: office.nextSeq + 1,
  };

  return {
    ok: true,
    costPaid: val.costUsd,
    object: obj,
    nextOffice: pushUndo(office, nextBase, `place_${params.itemId}`, -val.costUsd),
  };
}

export function moveOrRotateOfficeObject(
  office: VirtualOfficeState,
  instanceId: string,
  patch: { gridX?: number; gridY?: number; rotationDeg?: 0 | 90 | 180 | 270 }
): { ok: true; nextOffice: VirtualOfficeState } | { ok: false; error: string } {
  const target = office.placedObjects.find((o) => o.instanceId === instanceId);
  if (!target) return { ok: false, error: 'object_not_found' };
  const nextX = patch.gridX ?? target.gridX;
  const nextY = patch.gridY ?? target.gridY;
  const nextRot = patch.rotationDeg ?? target.rotationDeg;

  const val = validateObjectPlacement(office, {
    itemId: target.itemId,
    gridX: nextX,
    gridY: nextY,
    rotationDeg: nextRot,
    money: 0,
    ignoreInstanceId: instanceId,
    costOverride: 0,
  });
  if (!val.ok) return val;

  const nextBase: VirtualOfficeState = {
    ...office,
    placedObjects: office.placedObjects.map((o) =>
      o.instanceId === instanceId
        ? {
            ...o,
            roomId: val.roomId,
            gridX: nextX,
            gridY: nextY,
            width: val.width,
            height: val.height,
            rotationDeg: nextRot,
          }
        : o
    ),
  };
  return {
    ok: true,
    nextOffice: pushUndo(office, nextBase, `move_${instanceId}`, 0),
  };
}

export function removeOfficeObject(
  office: VirtualOfficeState,
  instanceId: string
): { nextOffice: VirtualOfficeState; refundUsd: number } {
  const target = office.placedObjects.find((o) => o.instanceId === instanceId);
  if (!target) return { nextOffice: office, refundUsd: 0 };
  const spec = OFFICE_ITEMS_BY_ID[target.itemId];
  const refundUsd = spec ? Math.round(spec.cost * 0.7) : 0;

  // Also remove desk_top items if removing a floor desk leaves them unsupported
  const remainingAfterFloor = office.placedObjects.filter((o) => o.instanceId !== instanceId);
  let extraRefund = 0;
  const cleaned = remainingAfterFloor.filter((o) => {
    if (o.placementLayer !== 'desk_top') return true;
    const supported = remainingAfterFloor.some((f) => {
      if (f.placementLayer !== 'floor') return false;
      const fs = OFFICE_ITEMS_BY_ID[f.itemId];
      return (
        fs?.isDeskSurface &&
        o.gridX >= f.gridX &&
        o.gridX < f.gridX + f.width &&
        o.gridY >= f.gridY &&
        o.gridY < f.gridY + f.height
      );
    });
    if (!supported) {
      const os = OFFICE_ITEMS_BY_ID[o.itemId];
      extraRefund += os ? Math.round(os.cost * 0.7) : 0;
    }
    return supported;
  });

  const totalRefund = refundUsd + extraRefund;
  const nextBase: VirtualOfficeState = {
    ...office,
    placedObjects: cleaned,
  };
  return {
    refundUsd: totalRefund,
    nextOffice: pushUndo(office, nextBase, `remove_${instanceId}`, totalRefund),
  };
}

export function applyOfficeTemplate(
  office: VirtualOfficeState,
  params: {
    templateId: string;
    x: number;
    y: number;
    money: number;
    simEpochMs: number;
  }
):
  | { ok: true; nextOffice: VirtualOfficeState; costPaid: number; room: FreeformRoom }
  | { ok: false; error: string } {
  const tpl = OFFICE_TEMPLATES.find((t) => t.id === params.templateId);
  if (!tpl) return { ok: false, error: 'unknown_template' };
  const roomCost = tpl.width * tpl.height * ROOM_TILE_BUILD_COST;
  const objsCost = tpl.objects.reduce(
    (sum, o) => sum + (OFFICE_ITEMS_BY_ID[o.itemId]?.cost ?? 0),
    0
  );
  const totalCost = roomCost + objsCost;
  if (params.money < totalCost) return { ok: false, error: 'insufficient_money' };

  const roomRes = createFreeformRoom(office, {
    x: params.x,
    y: params.y,
    width: tpl.width,
    height: tpl.height,
    departmentId: tpl.departmentId,
    floorStyle: tpl.floorStyle,
    wallStyle: tpl.wallStyle,
    money: params.money,
    simEpochMs: params.simEpochMs,
  });
  if (!roomRes.ok) return roomRes;

  let curOffice = roomRes.nextOffice;
  let remMoney = params.money - roomRes.costPaid;
  for (const tplObj of tpl.objects) {
    const placeRes = placeOfficeObject(curOffice, {
      itemId: tplObj.itemId,
      gridX: params.x + tplObj.localX,
      gridY: params.y + tplObj.localY,
      rotationDeg: tplObj.rotationDeg,
      money: remMoney,
      simEpochMs: params.simEpochMs,
    });
    if (placeRes.ok) {
      curOffice = placeRes.nextOffice;
      remMoney -= placeRes.costPaid;
    }
  }

  // Collapse intermediate undo entries into 1 atomic template snapshot
  const atomicNext: VirtualOfficeState = {
    ...curOffice,
    undoStack: [
      ...office.undoStack,
      cloneSnapshot(office, `template_${tpl.id}`, -totalCost),
    ].slice(-MAX_UNDO_HISTORY),
    redoStack: [],
  };

  return {
    ok: true,
    nextOffice: atomicNext,
    costPaid: totalCost,
    room: roomRes.room,
  };
}

export function expandBuildablePlot(
  office: VirtualOfficeState,
  direction: 'north' | 'south' | 'east' | 'west',
  money: number
):
  | { ok: true; nextOffice: VirtualOfficeState; costPaid: number }
  | { ok: false; error: string } {
  const b = { ...office.unlockedBounds };
  let addedTiles = 0;
  if (direction === 'north') {
    if (b.minY <= 0) return { ok: false, error: 'max_grid_reached' };
    const step = Math.min(2, b.minY);
    b.minY -= step;
    addedTiles = (b.maxX - b.minX) * step;
  } else if (direction === 'south') {
    if (b.maxY >= office.gridHeight) return { ok: false, error: 'max_grid_reached' };
    const step = Math.min(2, office.gridHeight - b.maxY);
    b.maxY += step;
    addedTiles = (b.maxX - b.minX) * step;
  } else if (direction === 'west') {
    if (b.minX <= 0) return { ok: false, error: 'max_grid_reached' };
    const step = Math.min(2, b.minX);
    b.minX -= step;
    addedTiles = (b.maxY - b.minY) * step;
  } else {
    if (b.maxX >= office.gridWidth) return { ok: false, error: 'max_grid_reached' };
    const step = Math.min(2, office.gridWidth - b.maxX);
    b.maxX += step;
    addedTiles = (b.maxY - b.minY) * step;
  }

  const cost = addedTiles * LAND_EXPANSION_COST_PER_TILE;
  if (money < cost) return { ok: false, error: 'insufficient_money' };

  const nextBase: VirtualOfficeState = {
    ...office,
    unlockedBounds: b,
  };
  return {
    ok: true,
    costPaid: cost,
    nextOffice: pushUndo(office, nextBase, `expand_land_${direction}`, -cost),
  };
}

export function undoVirtualOffice(
  office: VirtualOfficeState,
  currentMoney: number
):
  | { ok: true; nextOffice: VirtualOfficeState; nextMoney: number; label: string }
  | { ok: false; error: string } {
  if (office.undoStack.length === 0) return { ok: false, error: 'nothing_to_undo' };
  const snap = office.undoStack[office.undoStack.length - 1]!;
  // If undoing a demolish refund, require player has sufficient money to restore
  const moneyChange = -snap.costDeltaUsd;
  if (currentMoney + moneyChange < -1e-6) {
    return { ok: false, error: 'insufficient_money_to_undo_refund' };
  }

  const redoEntry = cloneSnapshot(office, snap.label, moneyChange);
  return {
    ok: true,
    nextMoney: Math.round((currentMoney + moneyChange) * 100) / 100,
    label: snap.label,
    nextOffice: {
      ...office,
      unlockedBounds: { ...snap.unlockedBounds },
      rooms: snap.rooms.map((r) => ({ ...r })),
      wallEdges: { ...snap.wallEdges },
      placedObjects: snap.placedObjects.map((o) => ({ ...o })),
      productWorkAreas: snap.productWorkAreas.map((p) => ({ ...p })),
      manualAgentAssignments: { ...snap.manualAgentAssignments },
      undoStack: office.undoStack.slice(0, -1),
      redoStack: [...office.redoStack, redoEntry].slice(-MAX_UNDO_HISTORY),
      selectedRoomId: snap.rooms[0]?.id ?? null,
      structureVersion: office.structureVersion + 1,
    },
  };
}

export function redoVirtualOffice(
  office: VirtualOfficeState,
  currentMoney: number
):
  | { ok: true; nextOffice: VirtualOfficeState; nextMoney: number; label: string }
  | { ok: false; error: string } {
  if (office.redoStack.length === 0) return { ok: false, error: 'nothing_to_redo' };
  const snap = office.redoStack[office.redoStack.length - 1]!;
  const moneyChange = -snap.costDeltaUsd;
  if (currentMoney + moneyChange < -1e-6) {
    return { ok: false, error: 'insufficient_money_to_redo' };
  }

  const undoEntry = cloneSnapshot(office, snap.label, moneyChange);
  return {
    ok: true,
    nextMoney: Math.round((currentMoney + moneyChange) * 100) / 100,
    label: snap.label,
    nextOffice: {
      ...office,
      unlockedBounds: { ...snap.unlockedBounds },
      rooms: snap.rooms.map((r) => ({ ...r })),
      wallEdges: { ...snap.wallEdges },
      placedObjects: snap.placedObjects.map((o) => ({ ...o })),
      productWorkAreas: snap.productWorkAreas.map((p) => ({ ...p })),
      manualAgentAssignments: { ...snap.manualAgentAssignments },
      undoStack: [...office.undoStack, undoEntry].slice(-MAX_UNDO_HISTORY),
      redoStack: office.redoStack.slice(0, -1),
      selectedRoomId: snap.rooms[0]?.id ?? null,
      structureVersion: office.structureVersion + 1,
    },
  };
}

export function assignProductWorkArea(
  office: VirtualOfficeState,
  params: {
    sourceType: 'product' | 'project';
    targetId: string;
    title: string;
    roomId: string;
    customLabel?: string;
    simEpochMs: number;
  }
): { ok: true; nextOffice: VirtualOfficeState } | { ok: false; error: string } {
  const room = office.rooms.find((r) => r.id === params.roomId);
  if (!room) return { ok: false, error: 'room_not_found' };

  const existing = office.productWorkAreas.find(
    (area) => area.sourceType === params.sourceType && area.targetId === params.targetId
  );
  const label = params.customLabel?.trim().slice(0, 32) || null;
  const nextAreas: ProductWorkArea[] = existing
    ? office.productWorkAreas.map((area) =>
        area.id === existing.id
          ? {
              ...area,
              title: params.title,
              roomId: room.id,
              departmentId: room.departmentId,
              customLabel: label ?? area.customLabel,
            }
          : area
      )
    : [
        ...office.productWorkAreas,
        {
          id: `pwa_${office.nextSeq}`,
          sourceType: params.sourceType,
          targetId: params.targetId,
          title: params.title,
          departmentId: room.departmentId,
          roomId: room.id,
          customLabel: label,
          createdAtSimMs: params.simEpochMs,
        },
      ];

  return {
    ok: true,
    nextOffice: {
      ...office,
      productWorkAreas: nextAreas,
      nextSeq: existing ? office.nextSeq : office.nextSeq + 1,
      structureVersion: office.structureVersion + 1,
    },
  };
}

export function removeProductWorkArea(
  office: VirtualOfficeState,
  areaId: string
): VirtualOfficeState {
  return {
    ...office,
    productWorkAreas: office.productWorkAreas.filter((a) => a.id !== areaId),
    structureVersion: office.structureVersion + 1,
  };
}

/**
 * Derives usable workstations across rooms:
 * 1) Complete workstation/test bench bundles ('isCompleteWorkstation') with clear access tile.
 * 2) Composite player-built stations: Desk ('isDeskSurface') + Computer ('isComputer' on 'desk_top')
 *    + nearby unobstructed Chair ('isChair' within Manhattan distance 1 of desk).
 */
export function computeUsableWorkstations(
  office: VirtualOfficeState,
  filterRoomId?: string
): UsableWorkstationSlot[] {
  const slots: UsableWorkstationSlot[] = [];
  const roomsById = new Map(office.rooms.map((r) => [r.id, r]));
  const usedChairIds = new Set<string>();

  for (const obj of office.placedObjects) {
    if (filterRoomId && obj.roomId !== filterRoomId) continue;
    const spec = OFFICE_ITEMS_BY_ID[obj.itemId];
    if (!spec) continue;
    const room = obj.roomId ? roomsById.get(obj.roomId) : undefined;
    const deptId: VirtualDepartmentId = room?.departmentId ?? 'general';

    if (spec.isCompleteWorkstation) {
      // Check preferred front working tile first before scanning other adjacent tiles
      const front = getItemFrontOffset(obj.itemId, obj.rotationDeg);
      let sitX = obj.gridX + front.dx;
      let sitY = obj.gridY + front.dy;
      let accessible = false;
      const dirs: Array<[number, number]> = [
        [front.dx, front.dy],
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ];
      for (const [ox, oy] of dirs) {
        const cx = obj.gridX + ox;
        const cy = obj.gridY + oy;
        if (
          room &&
          (cx < room.x || cy < room.y || cx >= room.x + room.width || cy >= room.y + room.height)
        ) {
          continue;
        }
        const blocked = office.placedObjects.some((other) => {
          if (other.instanceId === obj.instanceId || other.placementLayer !== 'floor') {
            return false;
          }
          const os = OFFICE_ITEMS_BY_ID[other.itemId];
          return (
            os?.blocksWalking &&
            cx >= other.gridX &&
            cx < other.gridX + other.width &&
            cy >= other.gridY &&
            cy < other.gridY + other.height
          );
        });
        if (!blocked) {
          sitX = cx;
          sitY = cy;
          accessible = true;
          break;
        }
      }

      slots.push({
        id: `ws_${obj.instanceId}`,
        roomId: obj.roomId,
        departmentId: deptId,
        objectId: obj.instanceId,
        deskX: obj.gridX,
        deskY: obj.gridY,
        sitX,
        sitY,
        kind: 'bundle',
        accessible,
      });
      continue;
    }

    if (spec.isDeskSurface && obj.placementLayer === 'floor') {
      // Check each tile of this desk for a computer on desk_top
      for (let dx = 0; dx < obj.width; dx++) {
        for (let dy = 0; dy < obj.height; dy++) {
          const tx = obj.gridX + dx;
          const ty = obj.gridY + dy;
          const hasComputer = office.placedObjects.some((comp) => {
            if (comp.placementLayer !== 'desk_top') return false;
            const cs = OFFICE_ITEMS_BY_ID[comp.itemId];
            return cs?.isComputer && comp.gridX === tx && comp.gridY === ty;
          });
          if (!hasComputer) continue;

          // Match facing chair on front side first, else any adjacent chair in the same room
          const front = getItemFrontOffset(obj.itemId, obj.rotationDeg);
          const frontChair = office.placedObjects.find((ch) => {
            if (usedChairIds.has(ch.instanceId) || ch.placementLayer !== 'floor') {
              return false;
            }
            const chs = OFFICE_ITEMS_BY_ID[ch.itemId];
            if (!chs?.isChair) return false;
            if (room && ch.roomId !== room.id) return false;
            return ch.gridX === tx + front.dx && ch.gridY === ty + front.dy;
          });
          const chair =
            frontChair ??
            office.placedObjects.find((ch) => {
              if (usedChairIds.has(ch.instanceId) || ch.placementLayer !== 'floor') {
                return false;
              }
              const chs = OFFICE_ITEMS_BY_ID[ch.itemId];
              if (!chs?.isChair) return false;
              if (room && ch.roomId !== room.id) return false;
              const manhattan = Math.abs(ch.gridX - tx) + Math.abs(ch.gridY - ty);
              return manhattan === 1;
            });
          if (!chair) continue;

          usedChairIds.add(chair.instanceId);
          slots.push({
            id: `ws_${obj.instanceId}_${tx}_${ty}`,
            roomId: obj.roomId,
            departmentId: deptId,
            objectId: obj.instanceId,
            deskX: tx,
            deskY: ty,
            sitX: chair.gridX,
            sitY: chair.gridY,
            kind: 'composite',
            accessible: true,
          });
        }
      }
    }
  }

  return slots;
}

/**
 * Computes functional bonuses strictly from usable workstations and functional/equipment items.
 * Pure 'decoration' objects never modify any numerical stat.
 */
export function computeVirtualOfficeBonuses(
  office: VirtualOfficeState | null | undefined
): VirtualOfficeBonuses {
  if (!office) {
    return {
      workstationCapacity: 1,
      speedBonusPct: 0,
      qualityBonus: 0,
      reworkReductionPct: 0,
      quotaEfficiencyPct: 0,
      opsEfficiencyPct: 0,
      revenueBonusPct: 0,
      maxConcurrentBonus: 0,
      roomCount: 1,
      equipmentCount: 1,
      decorationCount: 0,
    };
  }

  const workstations = computeUsableWorkstations(office);
  let speedBonusPct = 0;
  let qualityBonus = 0;
  let reworkReductionPct = 0;
  let quotaEfficiencyPct = 0;
  let opsEfficiencyPct = 0;
  let revenueBonusPct = 0;
  let maxConcurrentBonus = 0;
  let equipmentCount = 0;
  let decorationCount = 0;

  for (const placed of office.placedObjects) {
    const spec = OFFICE_ITEMS_BY_ID[placed.itemId];
    if (!spec || spec.kind === 'decoration') {
      decorationCount += 1;
      continue;
    }
    equipmentCount += 1;
    const fx = spec.effects;
    speedBonusPct += fx.speedBonusPct ?? 0;
    qualityBonus += fx.qualityBonus ?? 0;
    reworkReductionPct += fx.reworkReductionPct ?? 0;
    quotaEfficiencyPct += fx.quotaEfficiencyPct ?? 0;
    opsEfficiencyPct += fx.opsEfficiencyPct ?? 0;
    revenueBonusPct += fx.revenueBonusPct ?? 0;
    maxConcurrentBonus += fx.maxConcurrentBonus ?? 0;
  }

  return {
    workstationCapacity: Math.max(0, workstations.filter((w) => w.accessible).length),
    speedBonusPct: Math.min(60, Math.round(speedBonusPct * 10) / 10),
    qualityBonus: Math.min(20, Math.round(qualityBonus * 10) / 10),
    reworkReductionPct: Math.min(35, Math.round(reworkReductionPct * 10) / 10),
    quotaEfficiencyPct: Math.min(30, Math.round(quotaEfficiencyPct * 10) / 10),
    opsEfficiencyPct: Math.min(50, Math.round(opsEfficiencyPct * 10) / 10),
    revenueBonusPct: Math.min(25, Math.round(revenueBonusPct * 10) / 10),
    maxConcurrentBonus: Math.min(6, maxConcurrentBonus),
    roomCount: office.rooms.length,
    equipmentCount,
    decorationCount,
  };
}
