import { ALL_SEMANTIC_ITEMS_BY_ID } from './officeCatalog';
import {
  FreeformRoom,
  FunctionalZoneKind,
  OfficeItemSpec,
  PlacedOfficeObject,
  RoomFunctionType,
  SemanticObjectRole,
  VirtualOfficeState,
  WallEdgeOrientation,
  getFrontOffset,
  getItemFacingRotation,
  getItemFrontOffset,
  getOppositeRotation,
  makeWallEdgeKey,
  mapDepartmentToRoomFunction,
} from './officeTypes';

export interface RoomZoneRegion {
  zone: FunctionalZoneKind;
  labelEn: string;
  labelVi: string;
  x: number;
  y: number;
  width: number;
  height: number;
  colorHex: string;
}

export interface WorkstationAuditEntry {
  deskInstanceId: string;
  computerInstanceId: string | null;
  chairInstanceId: string | null;
  deskX: number;
  deskY: number;
  sitX: number;
  sitY: number;
  facingValid: boolean;
  reachableFromDoor: boolean;
}

export interface ObjectAnchorDebugVector {
  instanceId: string;
  itemId: string;
  role: SemanticObjectRole;
  gridX: number;
  gridY: number;
  width: number;
  height: number;
  rotationDeg: 0 | 90 | 180 | 270;
  frontDx: number;
  frontDy: number;
  hasIssue: boolean;
}

export interface RoomValidationViolation {
  code: string;
  severity: 'error' | 'warning';
  message: string;
  instanceId?: string;
}

export interface RoomAuditReport {
  roomId: string;
  roomFunction: RoomFunctionType;
  labelEn: string;
  labelVi: string;
  isValid: boolean;
  score: number;
  zones: RoomZoneRegion[];
  doorTiles: Array<{ x: number; y: number }>;
  windowEdges: Array<{ orientation: WallEdgeOrientation; x: number; y: number; insideX: number; insideY: number }>;
  workstations: WorkstationAuditEntry[];
  reachableTilesCount: number;
  walkableTilesCount: number;
  circulationRatio: number;
  anchorVectors: ObjectAnchorDebugVector[];
  accessTiles: Array<{ x: number; y: number; kind: 'workstation' | 'door' | 'storage' | 'meeting' }>;
  walkableGrid: boolean[][];
  violations: RoomValidationViolation[];
}

export interface RoomFunctionProfile {
  type: RoomFunctionType;
  labelEn: string;
  labelVi: string;
  minCirculationRatio: number;
  preferredRoles: SemanticObjectRole[];
  disallowedRoles: SemanticObjectRole[];
}

export const ROOM_FUNCTION_PROFILES: Record<RoomFunctionType, RoomFunctionProfile> = {
  tiny_rented_bedroom: {
    type: 'tiny_rented_bedroom',
    labelEn: 'Tiny Rented Room',
    labelVi: 'Phòng Trọ Nhỏ',
    minCirculationRatio: 0.25,
    preferredRoles: ['bed', 'bedside_table', 'desk', 'chair', 'computer', 'storage', 'lighting', 'plant', 'rug'],
    disallowedRoles: ['meeting_table', 'qa_testing' as unknown as SemanticObjectRole],
  },
  personal_home_office: {
    type: 'personal_home_office',
    labelEn: 'Personal Home Office',
    labelVi: 'Phòng Làm Việc Cá Nhân',
    minCirculationRatio: 0.28,
    preferredRoles: ['desk', 'chair', 'computer', 'storage', 'sofa', 'coffee_table', 'bed', 'bedside_table', 'lighting', 'plant'],
    disallowedRoles: [],
  },
  small_shared_office: {
    type: 'small_shared_office',
    labelEn: 'Small Shared Office',
    labelVi: 'Văn Phòng Khởi Nghiệp Nhỏ',
    minCirculationRatio: 0.3,
    preferredRoles: ['desk', 'chair', 'computer', 'workstation_bundle', 'storage', 'sofa', 'coffee_table', 'display_focal', 'plant'],
    disallowedRoles: ['bed', 'bedside_table'],
  },
  open_plan_office: {
    type: 'open_plan_office',
    labelEn: 'Open-Plan Office',
    labelVi: 'Văn Phòng Mở Đa Năng',
    minCirculationRatio: 0.3,
    preferredRoles: ['desk', 'chair', 'computer', 'workstation_bundle', 'storage', 'display_focal', 'meeting_table', 'plant'],
    disallowedRoles: ['bed', 'bedside_table'],
  },
  director_office: {
    type: 'director_office',
    labelEn: "Director's Office",
    labelVi: 'Văn Phòng Giám Đốc',
    minCirculationRatio: 0.32,
    preferredRoles: ['desk', 'chair', 'computer', 'meeting_table', 'sofa', 'coffee_table', 'storage', 'display_focal', 'plant', 'rug'],
    disallowedRoles: ['bed', 'bedside_table'],
  },
  engineering_dept: {
    type: 'engineering_dept',
    labelEn: 'Engineering Department',
    labelVi: 'Phòng Kỹ Thuật & Lập Trình',
    minCirculationRatio: 0.28,
    preferredRoles: ['desk', 'chair', 'computer', 'workstation_bundle', 'display_focal', 'storage', 'plant'],
    disallowedRoles: ['bed', 'bedside_table'],
  },
  design_studio: {
    type: 'design_studio',
    labelEn: 'Art & Design Studio',
    labelVi: 'Phòng Thiết Kế Sáng Tạo',
    minCirculationRatio: 0.3,
    preferredRoles: ['desk', 'chair', 'computer', 'workstation_bundle', 'display_focal', 'storage', 'sofa', 'coffee_table', 'rug', 'plant'],
    disallowedRoles: ['bed', 'bedside_table'],
  },
  meeting_room: {
    type: 'meeting_room',
    labelEn: 'Meeting Room',
    labelVi: 'Phòng Họp & Cộng Tác',
    minCirculationRatio: 0.35,
    preferredRoles: ['meeting_table', 'chair', 'display_focal', 'plant'],
    disallowedRoles: ['bed', 'bedside_table', 'sofa'],
  },
  qa_lab: {
    type: 'qa_lab',
    labelEn: 'QA Testing Laboratory',
    labelVi: 'Phòng Kiểm Thử QA',
    minCirculationRatio: 0.3,
    preferredRoles: ['workstation_bundle', 'desk', 'chair', 'computer', 'storage', 'display_focal', 'plant'],
    disallowedRoles: ['bed', 'bedside_table', 'sofa'],
  },
  research_office: {
    type: 'research_office',
    labelEn: 'Research Office',
    labelVi: 'Phòng Nghiên Cứu',
    minCirculationRatio: 0.3,
    preferredRoles: ['desk', 'chair', 'computer', 'storage', 'display_focal', 'plant'],
    disallowedRoles: ['bed', 'bedside_table'],
  },
  lounge_area: {
    type: 'lounge_area',
    labelEn: 'Lounge Area',
    labelVi: 'Khu Thư Giãn & Cà Phê',
    minCirculationRatio: 0.35,
    preferredRoles: ['sofa', 'coffee_table', 'chair', 'rug', 'lighting', 'plant', 'decoration', 'utility'],
    disallowedRoles: ['bed', 'bedside_table', 'workstation_bundle'],
  },
  operations_hub: {
    type: 'operations_hub',
    labelEn: 'Operations Hub',
    labelVi: 'Phòng Vận Hành & CSKH',
    minCirculationRatio: 0.3,
    preferredRoles: ['desk', 'chair', 'computer', 'workstation_bundle', 'display_focal', 'storage', 'plant'],
    disallowedRoles: ['bed', 'bedside_table'],
  },
  security_lab: {
    type: 'security_lab',
    labelEn: 'Security & Infrastructure Lab',
    labelVi: 'Phòng Bảo Mật & Server',
    minCirculationRatio: 0.3,
    preferredRoles: ['desk', 'chair', 'computer', 'storage', 'display_focal', 'utility'],
    disallowedRoles: ['bed', 'bedside_table', 'sofa'],
  },
};

export function getEffectiveObjectFootprint(
  itemId: string,
  rotationDeg: 0 | 90 | 180 | 270
): { width: number; height: number } {
  const spec = ALL_SEMANTIC_ITEMS_BY_ID[itemId];
  if (!spec) return { width: 1, height: 1 };
  if (rotationDeg === 90 || rotationDeg === 270) {
    return { width: spec.height, height: spec.width };
  }
  return { width: spec.width, height: spec.height };
}

export function getRoomInteriorDoorsAndWindows(
  office: VirtualOfficeState,
  room: FreeformRoom
): {
  doorTiles: Array<{ x: number; y: number }>;
  windowEdges: Array<{
    orientation: WallEdgeOrientation;
    x: number;
    y: number;
    insideX: number;
    insideY: number;
  }>;
} {
  const doorTiles: Array<{ x: number; y: number }> = [];
  const windowEdges: Array<{
    orientation: WallEdgeOrientation;
    x: number;
    y: number;
    insideX: number;
    insideY: number;
  }> = [];

  for (let x = room.x; x < room.x + room.width; x++) {
    const nk = office.wallEdges[makeWallEdgeKey('H', x, room.y)];
    if (nk === 'door' || nk === 'open') doorTiles.push({ x, y: room.y });
    if (nk === 'window') windowEdges.push({ orientation: 'H', x, y: room.y, insideX: x, insideY: room.y });

    const sk = office.wallEdges[makeWallEdgeKey('H', x, room.y + room.height)];
    if (sk === 'door' || sk === 'open') doorTiles.push({ x, y: room.y + room.height - 1 });
    if (sk === 'window') {
      windowEdges.push({ orientation: 'H', x, y: room.y + room.height, insideX: x, insideY: room.y + room.height - 1 });
    }
  }
  for (let y = room.y; y < room.y + room.height; y++) {
    const wk = office.wallEdges[makeWallEdgeKey('V', room.x, y)];
    if (wk === 'door' || wk === 'open') doorTiles.push({ x: room.x, y });
    if (wk === 'window') windowEdges.push({ orientation: 'V', x: room.x, y, insideX: room.x, insideY: y });

    const ek = office.wallEdges[makeWallEdgeKey('V', room.x + room.width, y)];
    if (ek === 'door' || ek === 'open') doorTiles.push({ x: room.x + room.width - 1, y });
    if (ek === 'window') {
      windowEdges.push({ orientation: 'V', x: room.x + room.width, y, insideX: room.x + room.width - 1, insideY: y });
    }
  }

  return { doorTiles, windowEdges };
}

export function isWallEdgeBlockedAtTile(
  office: VirtualOfficeState,
  room: FreeformRoom,
  gx: number,
  gy: number,
  edgeType: 'door' | 'window'
): boolean {
  const isNorth = gy === room.y;
  const isSouth = gy === room.y + room.height - 1;
  const isWest = gx === room.x;
  const isEast = gx === room.x + room.width - 1;
  if (isNorth && office.wallEdges[makeWallEdgeKey('H', gx, room.y)] === edgeType) return true;
  if (isSouth && office.wallEdges[makeWallEdgeKey('H', gx, room.y + room.height)] === edgeType) return true;
  if (isWest && office.wallEdges[makeWallEdgeKey('V', room.x, gy)] === edgeType) return true;
  if (isEast && office.wallEdges[makeWallEdgeKey('V', room.x + room.width, gy)] === edgeType) return true;
  return false;
}

export function inferRoomFunctionalZones(
  room: FreeformRoom,
  doorTiles: Array<{ x: number; y: number }>,
  roomFunc: RoomFunctionType
): RoomZoneRegion[] {
  const zones: RoomZoneRegion[] = [];
  const mainDoor = doorTiles[0] ?? {
    x: room.x + Math.floor(room.width / 2),
    y: room.y + room.height - 1,
  };

  // Circulation corridor around doorway
  zones.push({
    zone: 'circulation',
    labelEn: 'Circulation',
    labelVi: 'Lối đi',
    x: Math.max(room.x, mainDoor.x - 1),
    y: Math.max(room.y, mainDoor.y - 1),
    width: Math.min(room.width, 3),
    height: Math.min(room.height, 2),
    colorHex: '#0ea5e9',
  });

  if (roomFunc === 'tiny_rented_bedroom') {
    const workW = Math.max(2, Math.floor(room.width * 0.55));
    zones.push({
      zone: 'workstations',
      labelEn: 'Work & Study Zone',
      labelVi: 'Khu Làm Việc',
      x: room.x + 1,
      y: room.y,
      width: workW,
      height: 2,
      colorHex: '#2563eb',
    });
    zones.push({
      zone: 'storage',
      labelEn: 'Storage Wall',
      labelVi: 'Kệ Lưu Trữ',
      x: room.x,
      y: room.y,
      width: 1,
      height: Math.max(2, room.height - 1),
      colorHex: '#d97706',
    });
    zones.push({
      zone: 'sleeping',
      labelEn: 'Sleeping Zone',
      labelVi: 'Khu Nghỉ Ngơi',
      x: room.x + Math.max(3, room.width - 2),
      y: room.y,
      width: 2,
      height: Math.min(3, room.height),
      colorHex: '#8b5cf6',
    });
    return zones;
  }

  if (roomFunc === 'meeting_room') {
    zones.push({
      zone: 'technical_display',
      labelEn: 'Presentation Wall',
      labelVi: 'Màn Hình Trình Chiếu',
      x: room.x,
      y: room.y,
      width: room.width,
      height: 1,
      colorHex: '#7c3aed',
    });
    zones.push({
      zone: 'meeting',
      labelEn: 'Conference Table',
      labelVi: 'Khu Họp Nhóm',
      x: room.x + 1,
      y: room.y + 1,
      width: Math.max(2, room.width - 2),
      height: Math.max(2, room.height - 2),
      colorHex: '#0284c7',
    });
    return zones;
  }

  if (roomFunc === 'lounge_area') {
    zones.push({
      zone: 'relaxation',
      labelEn: 'Lounge & Coffee',
      labelVi: 'Khu Thư Giãn',
      x: room.x,
      y: room.y,
      width: room.width,
      height: Math.max(2, room.height - 1),
      colorHex: '#ec4899',
    });
    return zones;
  }

  if (roomFunc === 'qa_lab') {
    zones.push({
      zone: 'qa_testing',
      labelEn: 'QA Test Benches',
      labelVi: 'Bệ Kiểm Thử QA',
      x: room.x + 1,
      y: room.y,
      width: Math.max(2, room.width - 1),
      height: 2,
      colorHex: '#059669',
    });
    zones.push({
      zone: 'storage',
      labelEn: 'Device Vault',
      labelVi: 'Tủ Thiết Bị',
      x: room.x,
      y: room.y + 1,
      width: 1,
      height: Math.max(2, room.height - 2),
      colorHex: '#d97706',
    });
    return zones;
  }

  // Standard studio / engineering / design / director office
  zones.push({
    zone: 'workstations',
    labelEn: 'Workstations',
    labelVi: 'Trạm Làm Việc',
    x: room.x + 1,
    y: room.y,
    width: Math.max(2, room.width - 1),
    height: Math.max(2, Math.min(3, room.height - 1)),
    colorHex: '#2563eb',
  });
  zones.push({
    zone: 'storage',
    labelEn: 'Storage & Reference',
    labelVi: 'Lưu Trữ & Tài Liệu',
    x: room.x,
    y: room.y + 1,
    width: 1,
    height: Math.max(2, room.height - 2),
    colorHex: '#d97706',
  });
  if (roomFunc === 'director_office' || room.height >= 6 || room.width >= 7) {
    zones.push({
      zone: 'relaxation',
      labelEn: 'Meeting / Lounge',
      labelVi: 'Khu Tiếp Khách',
      x: room.x + 1,
      y: room.y + room.height - 2,
      width: Math.min(3, room.width - 1),
      height: 2,
      colorHex: '#10b981',
    });
  }
  return zones;
}

/**
 * Validates room-level semantic compatibility & edge rules during player placement/rotation.
 * Strict physical invariants block invalid placements; directional hints stay in RoomAuditReport.
 */
export function validatePlacementSemantics(params: {
  office: VirtualOfficeState;
  room: FreeformRoom;
  spec: OfficeItemSpec;
  gridX: number;
  gridY: number;
  width: number;
  height: number;
  rotationDeg: 0 | 90 | 180 | 270;
  roomFunc?: RoomFunctionType;
}): { ok: true } | { ok: false; error: string } {
  const { office, room, spec, gridX, gridY, width, height, roomFunc } = params;
  const resolvedFunc = roomFunc ?? mapDepartmentToRoomFunction(room.departmentId, room.width * room.height);

  // Room-function compatibility check (e.g., disallow bedroom beds inside Engineering/QA/Meeting rooms)
  if (spec.compatibleRoomTypes && !spec.compatibleRoomTypes.includes(resolvedFunc)) {
    return { ok: false, error: 'incompatible_room_function' };
  }

  // Tall shelves / server racks / wall panels must not obstruct window openings
  if (spec.blocksWindow && spec.placementLayer !== 'rug') {
    for (let dx = 0; dx < width; dx++) {
      for (let dy = 0; dy < height; dy++) {
        if (isWallEdgeBlockedAtTile(office, room, gridX + dx, gridY + dy, 'window')) {
          return { ok: false, error: 'cannot_block_window' };
        }
      }
    }
  }

  return { ok: true };
}

function buildRoomWalkableGrid(
  office: VirtualOfficeState,
  room: FreeformRoom,
  objectsInRoom: PlacedOfficeObject[]
): boolean[][] {
  const grid: boolean[][] = Array.from({ length: room.width }, () =>
    Array.from({ length: room.height }, () => true)
  );
  for (const obj of objectsInRoom) {
    if (obj.placementLayer !== 'floor') continue;
    const spec = ALL_SEMANTIC_ITEMS_BY_ID[obj.itemId];
    if (!spec?.blocksWalking) continue;
    for (let dx = 0; dx < obj.width; dx++) {
      for (let dy = 0; dy < obj.height; dy++) {
        const lx = obj.gridX + dx - room.x;
        const ly = obj.gridY + dy - room.y;
        if (lx >= 0 && lx < room.width && ly >= 0 && ly < room.height) {
          grid[lx]![ly] = false;
        }
      }
    }
  }
  void office;
  return grid;
}

function computeReachableLocalTiles(
  grid: boolean[][],
  room: FreeformRoom,
  doorTiles: Array<{ x: number; y: number }>
): Set<string> {
  const reached = new Set<string>();
  const queue: Array<[number, number]> = [];
  for (const d of doorTiles) {
    const lx = d.x - room.x;
    const ly = d.y - room.y;
    if (lx >= 0 && lx < room.width && ly >= 0 && ly < room.height && grid[lx]![ly]) {
      const k = `${lx},${ly}`;
      if (!reached.has(k)) {
        reached.add(k);
        queue.push([lx, ly]);
      }
    }
  }
  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    for (const [ox, oy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cx + ox;
      const ny = cy + oy;
      if (nx < 0 || ny < 0 || nx >= room.width || ny >= room.height) continue;
      if (!grid[nx]![ny]) continue;
      const k = `${nx},${ny}`;
      if (!reached.has(k)) {
        reached.add(k);
        queue.push([nx, ny]);
      }
    }
  }
  return reached;
}

/**
 * Computes full semantic & spatial audit for one room:
 * zones, workstation facing, chair/door accessibility, bed headboards, storage alignment,
 * sofa focus, meeting table clearance, and debug overlay anchors.
 */
export function auditRoomSemantics(
  office: VirtualOfficeState,
  room: FreeformRoom,
  roomFuncOverride?: RoomFunctionType
): RoomAuditReport {
  const roomFunc =
    roomFuncOverride ??
    mapDepartmentToRoomFunction(room.departmentId, room.width * room.height);
  const profile = ROOM_FUNCTION_PROFILES[roomFunc];
  const { doorTiles, windowEdges } = getRoomInteriorDoorsAndWindows(office, room);
  const zones = inferRoomFunctionalZones(room, doorTiles, roomFunc);

  const objectsInRoom = office.placedObjects.filter(
    (o) =>
      o.roomId === room.id ||
      (o.gridX >= room.x &&
        o.gridX < room.x + room.width &&
        o.gridY >= room.y &&
        o.gridY < room.y + room.height)
  );

  const walkableGrid = buildRoomWalkableGrid(office, room, objectsInRoom);
  const reachableLocal = computeReachableLocalTiles(walkableGrid, room, doorTiles);

  let walkableTilesCount = 0;
  for (let lx = 0; lx < room.width; lx++) {
    for (let ly = 0; ly < room.height; ly++) {
      if (walkableGrid[lx]![ly]) walkableTilesCount += 1;
    }
  }
  const totalTiles = Math.max(1, room.width * room.height);
  const circulationRatio = Math.round((walkableTilesCount / totalTiles) * 100) / 100;

  const violations: RoomValidationViolation[] = [];
  const workstations: WorkstationAuditEntry[] = [];
  const anchorVectors: ObjectAnchorDebugVector[] = [];
  const accessTiles: RoomAuditReport['accessTiles'] = doorTiles.map((d) => ({
    x: d.x,
    y: d.y,
    kind: 'door',
  }));

  if (doorTiles.length === 0) {
    violations.push({
      code: 'missing_door',
      severity: 'error',
      message: 'Room has no accessible door opening.',
    });
  } else if (reachableLocal.size === 0) {
    violations.push({
      code: 'door_blocked_immediately',
      severity: 'error',
      message: 'All doorway entry tiles are blocked by solid furniture.',
    });
  }

  if (circulationRatio < profile.minCirculationRatio * 0.75) {
    violations.push({
      code: 'overcrowded_circulation',
      severity: 'warning',
      message: `Walkable circulation ratio (${Math.round(circulationRatio * 100)}%) is below target.`,
    });
  }

  const issueObjectIds = new Set<string>();
  const usedChairIds = new Set<string>();

  for (const obj of objectsInRoom) {
    const spec = ALL_SEMANTIC_ITEMS_BY_ID[obj.itemId];
    if (!spec) continue;
    const role = spec.semanticRole ?? 'decoration';

    if (spec.compatibleRoomTypes && !spec.compatibleRoomTypes.includes(roomFunc)) {
      issueObjectIds.add(obj.instanceId);
      violations.push({
        code: 'incompatible_item_for_room',
        severity: 'error',
        message: `${spec.nameEn} does not belong in ${profile.labelEn}.`,
        instanceId: obj.instanceId,
      });
    }

    if (spec.blocksWindow && obj.placementLayer !== 'rug') {
      for (let dx = 0; dx < obj.width; dx++) {
        for (let dy = 0; dy < obj.height; dy++) {
          if (isWallEdgeBlockedAtTile(office, room, obj.gridX + dx, obj.gridY + dy, 'window')) {
            issueObjectIds.add(obj.instanceId);
            violations.push({
              code: 'blocks_window',
              severity: 'warning',
              message: `${spec.nameEn} blocks natural window opening.`,
              instanceId: obj.instanceId,
            });
          }
        }
      }
    }

    // Complete Workstation Bundles
    if (spec.isCompleteWorkstation) {
      const f = getItemFrontOffset(obj.itemId, obj.rotationDeg);
      const prefX = obj.gridX + f.dx;
      const prefY = obj.gridY + f.dy;
      const lx = prefX - room.x;
      const ly = prefY - room.y;
      const frontOpen =
        lx >= 0 && lx < room.width && ly >= 0 && ly < room.height && Boolean(walkableGrid[lx]?.[ly]);
      const reachable = frontOpen && reachableLocal.has(`${lx},${ly}`);

      if (!frontOpen) {
        issueObjectIds.add(obj.instanceId);
        violations.push({
          code: 'workstation_blocked_front',
          severity: 'error',
          message: `${spec.nameEn} front working side is blocked or faces a wall.`,
          instanceId: obj.instanceId,
        });
      } else if (!reachable && doorTiles.length > 0) {
        issueObjectIds.add(obj.instanceId);
        violations.push({
          code: 'workstation_unreachable',
          severity: 'error',
          message: `${spec.nameEn} is not reachable by Agents from the door.`,
          instanceId: obj.instanceId,
        });
      }
      workstations.push({
        deskInstanceId: obj.instanceId,
        computerInstanceId: obj.instanceId,
        chairInstanceId: null,
        deskX: obj.gridX,
        deskY: obj.gridY,
        sitX: prefX,
        sitY: prefY,
        facingValid: frontOpen,
        reachableFromDoor: reachable,
      });
      if (frontOpen) accessTiles.push({ x: prefX, y: prefY, kind: 'workstation' });
    }

    // Standard Desk + Computer + Chair Workstation Verification
    if (spec.isDeskSurface && obj.placementLayer === 'floor' && !spec.isCompleteWorkstation) {
      const f = getItemFrontOffset(obj.itemId, obj.rotationDeg);
      const facingRot = getItemFacingRotation(obj.itemId, obj.rotationDeg);
      for (let dx = 0; dx < obj.width; dx++) {
        for (let dy = 0; dy < obj.height; dy++) {
          const tx = obj.gridX + dx;
          const ty = obj.gridY + dy;
          const comp = objectsInRoom.find(
            (c) =>
              c.placementLayer === 'desk_top' &&
              ALL_SEMANTIC_ITEMS_BY_ID[c.itemId]?.isComputer &&
              c.gridX === tx &&
              c.gridY === ty
          );
          if (!comp) continue;

          // Expect monitor aligned to desk front or sitting front
          const frontX = tx + f.dx;
          const frontY = ty + f.dy;
          const expectedChairRot = getOppositeRotation(facingRot);

          const idealChair = objectsInRoom.find(
            (ch) =>
              !usedChairIds.has(ch.instanceId) &&
              ch.placementLayer === 'floor' &&
              ALL_SEMANTIC_ITEMS_BY_ID[ch.itemId]?.isChair &&
              ch.gridX === frontX &&
              ch.gridY === frontY
          );
          const fallbackChair =
            idealChair ??
            objectsInRoom.find(
              (ch) =>
                !usedChairIds.has(ch.instanceId) &&
                ch.placementLayer === 'floor' &&
                ALL_SEMANTIC_ITEMS_BY_ID[ch.itemId]?.isChair &&
                Math.abs(ch.gridX - tx) + Math.abs(ch.gridY - ty) === 1
            );

          if (!fallbackChair) {
            issueObjectIds.add(obj.instanceId);
            violations.push({
              code: 'desk_missing_chair',
              severity: 'warning',
              message: `Desk with computer at (${tx},${ty}) has no accessible chair.`,
              instanceId: obj.instanceId,
            });
            continue;
          }

          usedChairIds.add(fallbackChair.instanceId);
          const chairFacingOk =
            fallbackChair.gridX === frontX &&
            fallbackChair.gridY === frontY &&
            fallbackChair.rotationDeg === expectedChairRot &&
            (comp.rotationDeg === facingRot || comp.rotationDeg === obj.rotationDeg);

          if (!chairFacingOk) {
            issueObjectIds.add(fallbackChair.instanceId);
            violations.push({
              code: 'workstation_orientation_mismatch',
              severity: 'error',
              message: `Chair/monitor alignment mismatch for desk at (${tx},${ty}).`,
              instanceId: fallbackChair.instanceId,
            });
          }

          const clx = fallbackChair.gridX - room.x;
          const cly = fallbackChair.gridY - room.y;
          const reachable = reachableLocal.has(`${clx},${cly}`);
          if (!reachable && doorTiles.length > 0) {
            issueObjectIds.add(fallbackChair.instanceId);
            violations.push({
              code: 'chair_unreachable',
              severity: 'error',
              message: `Workstation chair at (${fallbackChair.gridX},${fallbackChair.gridY}) is unreachable from door.`,
              instanceId: fallbackChair.instanceId,
            });
          }

          workstations.push({
            deskInstanceId: obj.instanceId,
            computerInstanceId: comp.instanceId,
            chairInstanceId: fallbackChair.instanceId,
            deskX: tx,
            deskY: ty,
            sitX: fallbackChair.gridX,
            sitY: fallbackChair.gridY,
            facingValid: chairFacingOk,
            reachableFromDoor: reachable,
          });
          accessTiles.push({ x: fallbackChair.gridX, y: fallbackChair.gridY, kind: 'workstation' });
        }
      }
    }

    // Bed alignment: headboard must rest against a room wall
    if (role === 'bed') {
      const opp = getFrontOffset(getOppositeRotation(obj.rotationDeg));
      const headBackX = obj.gridX + opp.dx;
      const headBackY = obj.gridY + opp.dy;
      const backTouchesWall =
        headBackX < room.x ||
        headBackX >= room.x + room.width ||
        headBackY < room.y ||
        headBackY >= room.y + room.height;
      if (!backTouchesWall) {
        issueObjectIds.add(obj.instanceId);
        violations.push({
          code: 'bed_headboard_not_on_wall',
          severity: 'warning',
          message: 'Bed headboard should rest against a perimeter wall.',
          instanceId: obj.instanceId,
        });
      }
    }

    // Storage access front check
    if (role === 'storage' && obj.itemId !== 'phys_box_closed' && obj.itemId !== 'phys_box_open') {
      const f = getFrontOffset(obj.rotationDeg);
      const ax = obj.gridX + f.dx;
      const ay = obj.gridY + f.dy;
      const lx = ax - room.x;
      const ly = ay - room.y;
      const openFront =
        lx >= 0 && lx < room.width && ly >= 0 && ly < room.height && Boolean(walkableGrid[lx]?.[ly]);
      if (!openFront) {
        issueObjectIds.add(obj.instanceId);
        violations.push({
          code: 'storage_front_blocked',
          severity: 'warning',
          message: `${spec.nameEn} front access side faces into a wall or obstacle.`,
          instanceId: obj.instanceId,
        });
      } else {
        accessTiles.push({ x: ax, y: ay, kind: 'storage' });
      }
    }

    // Meeting table chairs check
    if (role === 'meeting_table') {
      const tableCx = obj.gridX + (obj.width - 1) * 0.5;
      const tableCy = obj.gridY + (obj.height - 1) * 0.5;
      const adjacentChairs = objectsInRoom.filter((ch) => {
        if (ch.placementLayer !== 'floor' || !ALL_SEMANTIC_ITEMS_BY_ID[ch.itemId]?.isChair) return false;
        const nearX = ch.gridX >= obj.gridX - 1 && ch.gridX <= obj.gridX + obj.width;
        const nearY = ch.gridY >= obj.gridY - 1 && ch.gridY <= obj.gridY + obj.height;
        const inside =
          ch.gridX >= obj.gridX &&
          ch.gridX < obj.gridX + obj.width &&
          ch.gridY >= obj.gridY &&
          ch.gridY < obj.gridY + obj.height;
        return nearX && nearY && !inside;
      });
      for (const ch of adjacentChairs) {
        const cf = getFrontOffset(ch.rotationDeg);
        const toTableX = Math.sign(Math.round(tableCx - ch.gridX));
        const toTableY = Math.sign(Math.round(tableCy - ch.gridY));
        const facesInward =
          (cf.dx !== 0 && cf.dx === toTableX) || (cf.dy !== 0 && cf.dy === toTableY);
        if (!facesInward) {
          issueObjectIds.add(ch.instanceId);
          violations.push({
            code: 'meeting_chair_not_facing_table',
            severity: 'error',
            message: `Meeting chair at (${ch.gridX},${ch.gridY}) does not face inward toward meeting table.`,
            instanceId: ch.instanceId,
          });
        } else {
          accessTiles.push({ x: ch.gridX, y: ch.gridY, kind: 'meeting' });
        }
      }
    }

    const fVec = getItemFrontOffset(obj.itemId, obj.rotationDeg);
    anchorVectors.push({
      instanceId: obj.instanceId,
      itemId: obj.itemId,
      role,
      gridX: obj.gridX,
      gridY: obj.gridY,
      width: obj.width,
      height: obj.height,
      rotationDeg: obj.rotationDeg,
      frontDx: fVec.dx,
      frontDy: fVec.dy,
      hasIssue: issueObjectIds.has(obj.instanceId),
    });
  }

  const errorCount = violations.filter((v) => v.severity === 'error').length;
  const warningCount = violations.filter((v) => v.severity === 'warning').length;
  const score = Math.max(0, 100 - errorCount * 22 - warningCount * 8);

  return {
    roomId: room.id,
    roomFunction: roomFunc,
    labelEn: profile.labelEn,
    labelVi: profile.labelVi,
    isValid: errorCount === 0,
    score,
    zones,
    doorTiles,
    windowEdges,
    workstations,
    reachableTilesCount: reachableLocal.size,
    walkableTilesCount,
    circulationRatio,
    anchorVectors,
    accessTiles,
    walkableGrid,
    violations,
  };
}

// Per-office structureVersion audit cache (never recomputed on GameClock ticks!)
let cachedOfficeWeakMap = new WeakMap<
  VirtualOfficeState,
  Map<string, RoomAuditReport>
>();

export function getCachedRoomAudit(
  office: VirtualOfficeState,
  room: FreeformRoom,
  roomFuncOverride?: RoomFunctionType
): RoomAuditReport {
  let byRoom = cachedOfficeWeakMap.get(office);
  if (!byRoom) {
    byRoom = new Map();
    cachedOfficeWeakMap.set(office, byRoom);
  }
  const cacheKey = `${office.structureVersion}:${room.id}:${roomFuncOverride ?? ''}`;
  const hit = byRoom.get(cacheKey);
  if (hit) return hit;

  const computed = auditRoomSemantics(office, room, roomFuncOverride);
  byRoom.set(cacheKey, computed);
  return computed;
}

export function clearRoomAuditCache(): void {
  cachedOfficeWeakMap = new WeakMap();
}
