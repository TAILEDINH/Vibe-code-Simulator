import { computeUsableWorkstations, getRoomAtTile } from './officeBuilder';
import { DEPARTMENT_REQUIREMENTS_BY_ID, OFFICE_ITEMS_BY_ID } from './officeCatalog';
import { FreeformRoom, VirtualOfficeState, makeWallEdgeKey } from './officeTypes';

export interface RoomReadinessReport {
  roomId: string;
  departmentId: FreeformRoom['departmentId'];
  usableWorkstations: number;
  requiredWorkstations: number;
  hasAccessibleEntrance: boolean;
  requirementsSatisfied: boolean;
  missingItemsEn: string[];
  missingItemsVi: string[];
}

function buildBlockedFloorSet(office: VirtualOfficeState): Set<string> {
  const blocked = new Set<string>();
  for (const obj of office.placedObjects) {
    if (obj.placementLayer !== 'floor') continue;
    const spec = OFFICE_ITEMS_BY_ID[obj.itemId];
    if (!spec?.blocksWalking) continue;
    for (let dx = 0; dx < obj.width; dx++) {
      for (let dy = 0; dy < obj.height; dy++) {
        blocked.add(`${obj.gridX + dx},${obj.gridY + dy}`);
      }
    }
  }
  return blocked;
}

export function isEdgePassable(
  office: VirtualOfficeState,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return false;

  const b = office.unlockedBounds;
  if (x2 < b.minX || y2 < b.minY || x2 >= b.maxX || y2 >= b.maxY) {
    return false;
  }

  let edgeKey: string;
  if (dx === 1) edgeKey = makeWallEdgeKey('V', x2, y1);
  else if (dx === -1) edgeKey = makeWallEdgeKey('V', x1, y1);
  else if (dy === 1) edgeKey = makeWallEdgeKey('H', x1, y2);
  else edgeKey = makeWallEdgeKey('H', x1, y1);

  const kind = office.wallEdges[edgeKey];
  if (kind === 'wall' || kind === 'window') {
    return false;
  }
  return true;
}

export function canStepBetween(
  office: VirtualOfficeState,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  blockedTiles?: Set<string>
): boolean {
  if (!isEdgePassable(office, x1, y1, x2, y2)) return false;
  const blk = blockedTiles ?? buildBlockedFloorSet(office);
  if (blk.has(`${x2},${y2}`)) return false;
  return true;
}

/**
 * Computes a grid A* path across walkable tiles and open/door edges.
 * Returns null when obstructed by walls, windows, or furniture.
 */
export function findOfficePath(
  office: VirtualOfficeState,
  from: { x: number; y: number },
  to: { x: number; y: number }
): Array<{ x: number; y: number }> | null {
  const startX = Math.round(from.x);
  const startY = Math.round(from.y);
  const goalX = Math.round(to.x);
  const goalY = Math.round(to.y);

  if (startX === goalX && startY === goalY) {
    return [{ x: goalX, y: goalY }];
  }

  const b = office.unlockedBounds;
  if (
    startX < b.minX ||
    startY < b.minY ||
    startX >= b.maxX ||
    startY >= b.maxY ||
    goalX < b.minX ||
    goalY < b.minY ||
    goalX >= b.maxX ||
    goalY >= b.maxY
  ) {
    return null;
  }

  const blocked = buildBlockedFloorSet(office);
  // Allow destination even if occupied by target chair (chairs don't block, desks do)
  if (blocked.has(`${goalX},${goalY}`)) {
    return null;
  }

  const keyOf = (x: number, y: number) => `${x},${y}`;
  const open: Array<{ x: number; y: number; g: number; f: number }> = [
    {
      x: startX,
      y: startY,
      g: 0,
      f: Math.abs(goalX - startX) + Math.abs(goalY - startY),
    },
  ];
  const gScore = new Map<string, number>([[keyOf(startX, startY), 0]]);
  const cameFrom = new Map<string, { x: number; y: number }>();
  const closed = new Set<string>();
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let iter = 0;
  while (open.length > 0 && iter < 1500) {
    iter += 1;
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i]!.f < open[bestIdx]!.f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0]!;
    const curKey = keyOf(cur.x, cur.y);
    if (cur.x === goalX && cur.y === goalY) {
      const path: Array<{ x: number; y: number }> = [];
      let trace: { x: number; y: number } | undefined = { x: goalX, y: goalY };
      while (trace) {
        path.push(trace);
        const tk = keyOf(trace.x, trace.y);
        trace = cameFrom.get(tk);
      }
      return path.reverse();
    }
    if (closed.has(curKey)) continue;
    closed.add(curKey);

    for (const [ox, oy] of dirs) {
      const nx = cur.x + ox;
      const ny = cur.y + oy;
      const nk = keyOf(nx, ny);
      if (closed.has(nk)) continue;
      if (!canStepBetween(office, cur.x, cur.y, nx, ny, blocked)) continue;

      const tentG = cur.g + 1;
      const prevG = gScore.get(nk);
      if (prevG === undefined || tentG < prevG) {
        gScore.set(nk, tentG);
        cameFrom.set(nk, { x: cur.x, y: cur.y });
        open.push({
          x: nx,
          y: ny,
          g: tentG,
          f: tentG + Math.abs(goalX - nx) + Math.abs(goalY - ny),
        });
      }
    }
  }

  return null;
}

export function getRoomAccessTile(
  office: VirtualOfficeState,
  room: FreeformRoom
): { x: number; y: number } {
  const blocked = buildBlockedFloorSet(office);
  for (let y = room.y; y < room.y + room.height; y++) {
    for (let x = room.x; x < room.x + room.width; x++) {
      if (!blocked.has(`${x},${y}`)) return { x, y };
    }
  }
  return { x: room.x, y: room.y };
}

export function evaluateRoomReadiness(
  office: VirtualOfficeState,
  room: FreeformRoom
): RoomReadinessReport {
  const req = DEPARTMENT_REQUIREMENTS_BY_ID[room.departmentId];
  const minWs = req?.minWorkstations ?? 0;
  const usable = computeUsableWorkstations(office, room.id).filter(
    (w) => w.accessible
  ).length;

  // Check if room has at least one door/open perimeter tile
  let hasDoorOrOpening = false;
  for (let x = room.x; x < room.x + room.width && !hasDoorOrOpening; x++) {
    const n = office.wallEdges[makeWallEdgeKey('H', x, room.y)];
    const s = office.wallEdges[makeWallEdgeKey('H', x, room.y + room.height)];
    if (n === 'door' || n === 'open' || s === 'door' || s === 'open') {
      hasDoorOrOpening = true;
    }
  }
  for (let y = room.y; y < room.y + room.height && !hasDoorOrOpening; y++) {
    const w = office.wallEdges[makeWallEdgeKey('V', room.x, y)];
    const e = office.wallEdges[makeWallEdgeKey('V', room.x + room.width, y)];
    if (w === 'door' || w === 'open' || e === 'door' || e === 'open') {
      hasDoorOrOpening = true;
    }
  }

  // Also check doorway isn't sealed inside by blocking objects
  let hasAccessibleEntrance = hasDoorOrOpening;
  if (hasDoorOrOpening && office.rooms.length > 1) {
    const firstRoom = office.rooms[0]!;
    if (firstRoom.id !== room.id) {
      const startTile = getRoomAccessTile(office, firstRoom);
      const endTile = getRoomAccessTile(office, room);
      const startRoomCheck = getRoomAtTile(office, startTile.x, startTile.y);
      if (startRoomCheck) {
        const route = findOfficePath(office, startTile, endTile);
        hasAccessibleEntrance = route !== null;
      }
    }
  }

  const missingEn: string[] = [];
  const missingVi: string[] = [];
  if (usable < minWs) {
    missingEn.push(`Need ${minWs - usable} more usable workstation(s) (Desk + PC + Chair)`);
    missingVi.push(`Cần thêm ${minWs - usable} trạm làm việc hợp lệ (Bàn + Máy tính + Ghế)`);
  }
  if (!hasAccessibleEntrance) {
    missingEn.push('Blocked or missing walkable door route');
    missingVi.push('Thiếu cửa ra vào hoặc lối đi bị chặn');
  }

  return {
    roomId: room.id,
    departmentId: room.departmentId,
    usableWorkstations: usable,
    requiredWorkstations: minWs,
    hasAccessibleEntrance,
    requirementsSatisfied: usable >= minWs && hasAccessibleEntrance,
    missingItemsEn: missingEn,
    missingItemsVi: missingVi,
  };
}
