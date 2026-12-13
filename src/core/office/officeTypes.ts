export type VirtualDepartmentId =
  | 'general'
  | 'command_center'
  | 'planning'
  | 'research'
  | 'design'
  | 'engineering'
  | 'qa'
  | 'security'
  | 'marketing'
  | 'operations'
  | 'meeting';

export type RoomFunctionType =
  | 'tiny_rented_bedroom'
  | 'personal_home_office'
  | 'small_shared_office'
  | 'open_plan_office'
  | 'director_office'
  | 'engineering_dept'
  | 'design_studio'
  | 'meeting_room'
  | 'qa_lab'
  | 'research_office'
  | 'lounge_area'
  | 'operations_hub'
  | 'security_lab';

export type FunctionalZoneKind =
  | 'workstations'
  | 'sleeping'
  | 'storage'
  | 'meeting'
  | 'relaxation'
  | 'technical_display'
  | 'qa_testing'
  | 'circulation';

export type SemanticObjectRole =
  | 'desk'
  | 'chair'
  | 'computer'
  | 'workstation_bundle'
  | 'meeting_table'
  | 'sofa'
  | 'coffee_table'
  | 'bed'
  | 'bedside_table'
  | 'storage'
  | 'display_focal'
  | 'decoration'
  | 'plant'
  | 'lighting'
  | 'utility'
  | 'rug';

export interface ObjectSemanticRelationships {
  requiresSurface?: 'floor' | 'desk_surface' | 'wall';
  pairsWith?: string[];
  shouldFace?: 'desk' | 'table' | 'focal' | 'room_interior' | 'away_from_wall';
}

export type BuildToolCategory =
  | 'room'
  | 'walls'
  | 'doors'
  | 'windows'
  | 'flooring'
  | 'furniture'
  | 'workstations'
  | 'equipment'
  | 'plants_decor'
  | 'lighting'
  | 'utilities'
  | 'demolish'
  | 'inspect_move';

export type FloorMaterialStyle =
  | 'warm_oak'
  | 'herringbone_wood'
  | 'polished_concrete'
  | 'slate_tile'
  | 'studio_carpet'
  | 'marble_grid';

export type WallMaterialStyle =
  | 'warm_plaster'
  | 'glass_partition'
  | 'charcoal_steel'
  | 'oak_slat'
  | 'acoustic_panel';

export type WallEdgeOrientation = 'H' | 'V';
export type WallEdgeKind = 'wall' | 'door' | 'window' | 'open';

export type PlacementLayer = 'floor' | 'desk_top' | 'wall' | 'rug';

export type OfficeItemKind = 'functional' | 'equipment' | 'decoration';

export interface OfficeItemEffects {
  workstationSlots?: number;
  speedBonusPct?: number;
  qualityBonus?: number;
  reworkReductionPct?: number;
  quotaEfficiencyPct?: number;
  opsEfficiencyPct?: number;
  revenueBonusPct?: number;
  maxConcurrentBonus?: number;
}

export interface OfficeItemSpec {
  id: string;
  category:
    | 'furniture'
    | 'workstations'
    | 'equipment'
    | 'plants_decor'
    | 'lighting'
    | 'utilities';
  subGroup:
    | 'desks'
    | 'chairs'
    | 'computers'
    | 'workstations'
    | 'storage'
    | 'collaborative'
    | 'plants_decor'
    | 'lighting'
    | 'utilities'
    | 'department_equipment';
  kind: OfficeItemKind;
  placementLayer: PlacementLayer;
  nameEn: string;
  nameVi: string;
  descriptionEn: string;
  descriptionVi: string;
  cost: number;
  width: number;
  height: number;
  rotatable: boolean;
  /** Offset in local rotated space where an Agent stands/sits to operate this item. */
  requiresAccessTile?: boolean;
  isDeskSurface?: boolean;
  isChair?: boolean;
  isComputer?: boolean;
  isCompleteWorkstation?: boolean;
  blocksWalking?: boolean;
  blocksWindow?: boolean;
  minClearanceTiles?: number;
  supportedRotations?: Array<0 | 90 | 180 | 270>;
  supportSurfaceHeightPx?: number;
  requiresSupportSurface?: boolean;
  allowBookcaseSupport?: boolean;
  semanticRole?: SemanticObjectRole;
  compatibleRoomTypes?: RoomFunctionType[];
  relationships?: ObjectSemanticRelationships;
  preferredDepartments?: VirtualDepartmentId[];
  effects: OfficeItemEffects;
}

export interface PlacedOfficeObject {
  instanceId: string;
  itemId: string;
  roomId: string | null;
  gridX: number;
  gridY: number;
  width: number;
  height: number;
  rotationDeg: 0 | 90 | 180 | 270;
  placementLayer: PlacementLayer;
  placedAtSimMs: number;
}

export interface FreeformRoom {
  id: string;
  departmentId: VirtualDepartmentId;
  customName: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  floorStyle: FloorMaterialStyle;
  wallStyle: WallMaterialStyle;
  accentColor: string;
  unlockedAtSimMs: number;
}

export interface GridBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface ProductWorkArea {
  id: string;
  sourceType: 'product' | 'project';
  targetId: string;
  title: string;
  departmentId: VirtualDepartmentId;
  roomId: string;
  customLabel: string | null;
  createdAtSimMs: number;
}

export interface OfficeTemplateObjectPlacement {
  itemId: string;
  localX: number;
  localY: number;
  rotationDeg: 0 | 90 | 180 | 270;
}

export interface OfficeTemplateSpec {
  id: string;
  departmentId: VirtualDepartmentId;
  nameEn: string;
  nameVi: string;
  descriptionEn: string;
  descriptionVi: string;
  width: number;
  height: number;
  floorStyle: FloorMaterialStyle;
  wallStyle: WallMaterialStyle;
  objects: OfficeTemplateObjectPlacement[];
}

export interface VirtualOfficeSnapshot {
  label: string;
  unlockedBounds: GridBounds;
  rooms: FreeformRoom[];
  wallEdges: Record<string, WallEdgeKind>;
  placedObjects: PlacedOfficeObject[];
  productWorkAreas: ProductWorkArea[];
  manualAgentAssignments: Record<string, string>;
  costDeltaUsd: number;
}

export interface VirtualOfficeState {
  schemaVersion: 2;
  gridWidth: number;
  gridHeight: number;
  unlockedBounds: GridBounds;
  mainEntrance: { x: number; y: number };
  rooms: FreeformRoom[];
  wallEdges: Record<string, WallEdgeKind>;
  placedObjects: PlacedOfficeObject[];
  productWorkAreas: ProductWorkArea[];
  /** Optional player override mapping canonical agentKey -> target roomId */
  manualAgentAssignments: Record<string, string>;
  unlockedDepartments: VirtualDepartmentId[];
  legacyMigrationCreditUsd?: number;
  undoStack: VirtualOfficeSnapshot[];
  redoStack: VirtualOfficeSnapshot[];
  selectedRoomId: string | null;
  nextSeq: number;
  structureVersion: number;
}

export interface VirtualOfficeBonuses {
  workstationCapacity: number;
  speedBonusPct: number;
  qualityBonus: number;
  reworkReductionPct: number;
  quotaEfficiencyPct: number;
  opsEfficiencyPct: number;
  revenueBonusPct: number;
  maxConcurrentBonus: number;
  roomCount: number;
  equipmentCount: number;
  decorationCount: number;
}

export interface DepartmentRequirementSpec {
  id: VirtualDepartmentId;
  nameEn: string;
  nameVi: string;
  descriptionEn: string;
  descriptionVi: string;
  accentColor: string;
  minWorkstations: number;
  recommendedItemIds: string[];
  requiredEquipmentNoteEn: string;
  requiredEquipmentNoteVi: string;
}

export const VIRTUAL_OFFICE_GRID_WIDTH = 32;
export const VIRTUAL_OFFICE_GRID_HEIGHT = 32;
export const ROOM_TILE_BUILD_COST = 18;
export const WALL_SEGMENT_COST = 12;
export const DOOR_SEGMENT_COST = 35;
export const WINDOW_SEGMENT_COST = 28;
export const FLOOR_REPAINT_PER_TILE_COST = 5;
export const LAND_EXPANSION_COST_PER_TILE = 25;

export function makeWallEdgeKey(
  orientation: WallEdgeOrientation,
  x: number,
  y: number
): string {
  return `${orientation}:${x},${y}`;
}

export function parseWallEdgeKey(key: string): {
  orientation: WallEdgeOrientation;
  x: number;
  y: number;
} | null {
  const m = /^(H|V):(-?\d+),(-?\d+)$/.exec(key);
  if (!m) return null;
  return {
    orientation: m[1] as WallEdgeOrientation,
    x: Number(m[2]),
    y: Number(m[3]),
  };
}

/**
 * Unified isometric directional front vector matching Kenney sprite orientations:
 * - 0° (_SE): +X (down-right on screen)
 * - 90° (_SW): +Y (down-left on screen)
 * - 180° (_NW): -X (up-left on screen)
 * - 270° (_NE): -Y (up-right on screen)
 */
export function getFrontOffset(rotationDeg: number): { dx: number; dy: number } {
  const norm = (((rotationDeg % 360) + 360) % 360);
  if (norm === 90) return { dx: 0, dy: 1 };
  if (norm === 180) return { dx: -1, dy: 0 };
  if (norm === 270) return { dx: 0, dy: -1 };
  return { dx: 1, dy: 0 };
}

const WIDE_BENCH_2X1_IDS = new Set([
  'desk_executive',
  'table_shared_bench',
  'table_collab',
  'workstation_dev_bundle',
  'workstation_creative_bundle',
  'qa_test_bench',
  'ops_telemetry_wall',
  'design_pen_station',
  'whiteboard_sprint',
]);

/**
 * Wide 2x1 horizontal benches/tables face +Y (SW) at 0° across their long side;
 * single-tile desks/chairs/shelves face +X (SE) at 0°.
 */
export function getItemFrontOffset(
  itemId: string,
  rotationDeg: number
): { dx: number; dy: number } {
  if (WIDE_BENCH_2X1_IDS.has(itemId)) {
    return getFrontOffset((rotationDeg + 90) % 360);
  }
  return getFrontOffset(rotationDeg);
}

export function getItemFacingRotation(
  itemId: string,
  rotationDeg: number
): 0 | 90 | 180 | 270 {
  const eff = WIDE_BENCH_2X1_IDS.has(itemId)
    ? (rotationDeg + 90) % 360
    : rotationDeg;
  const norm = (((eff % 360) + 360) % 360);
  return (norm === 90 ? 90 : norm === 180 ? 180 : norm === 270 ? 270 : 0);
}

export function getOppositeRotation(rotationDeg: number): 0 | 90 | 180 | 270 {
  const norm = (((rotationDeg % 360) + 360) % 360);
  const opp = (norm + 180) % 360;
  return (opp === 90 ? 90 : opp === 180 ? 180 : opp === 270 ? 270 : 0);
}

export function getRotationToward(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): 0 | 90 | 180 | 270 {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 0 : 180;
  }
  return dy >= 0 ? 90 : 270;
}

export function mapDepartmentToRoomFunction(
  deptId: VirtualDepartmentId,
  roomArea = 30
): RoomFunctionType {
  switch (deptId) {
    case 'command_center':
      return 'director_office';
    case 'engineering':
      return roomArea >= 36 ? 'open_plan_office' : 'engineering_dept';
    case 'design':
      return 'design_studio';
    case 'meeting':
      return 'meeting_room';
    case 'qa':
      return 'qa_lab';
    case 'research':
      return 'research_office';
    case 'operations':
      return 'operations_hub';
    case 'security':
      return 'security_lab';
    case 'planning':
    case 'marketing':
      return 'small_shared_office';
    case 'general':
    default:
      return roomArea >= 40 ? 'open_plan_office' : 'small_shared_office';
  }
}
