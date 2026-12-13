import {
  GROUND_ELEVATION_Z,
  PHYSICAL_APARTMENT_ELEVATION_Z,
  PHYSICAL_APARTMENT_PLINTH_PX,
  PHYSICAL_FLOOR_HEIGHT_PX,
  PHYSICAL_HQ_ELEVATION_Z,
} from './worldElevation';
import type { WorldRect } from './urbanCityLayout';

export interface NeighborhoodRoadAxis {
  id: string;
  orientation: 'NS' | 'EW';
  kind: 'neighborhood_street' | 'side_lane';
  name: string;
  asphaltMin: number;
  asphaltMax: number;
  sidewalkMin: number;
  sidewalkMax: number;
}

export interface NeighborhoodIntersection {
  id: string;
  roadXId: string;
  roadYId: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  hasCrosswalk: boolean;
}

export type NeighborhoodParcelKind =
  | 'player_apartment_parcel'
  | 'residential_block'
  | 'pocket_park';

export interface NeighborhoodParcel {
  id: string;
  blockCol: number;
  blockRow: number;
  kind: NeighborhoodParcelKind;
  bounds: WorldRect;
  innerBounds: WorldRect;
  groundElevationZ: number;
}

export type ResidentialArchetype =
  | 'walkup_apartment'
  | 'gable_townhouse'
  | 'corner_shophouse'
  | 'courtyard_duplex'
  | 'garden_cottage'
  | 'terrace_flat';

export interface ResidentialPalette {
  name: string;
  wallSw: string;
  wallSe: string;
  plinthSw: string;
  plinthSe: string;
  roofTop: string;
  roofSlopeSw: string;
  roofSlopeSe: string;
  trim: string;
  awning: string;
  shutter: string;
  door: string;
  stroke: string;
}

export interface BuildingEntranceSpec {
  side: 'N' | 'S' | 'E' | 'W';
  /** Door anchor on building exterior wall */
  doorX: number;
  doorY: number;
  /** Front stoop / entry steps footprint at Z = 0 */
  stoop: WorldRect;
  /** Paved concrete walkway connecting stoop cleanly to adjacent sidewalk */
  walkway: WorldRect;
}

export interface ResidentialBuilding {
  id: string;
  parcelId: string;
  gx: number;
  gy: number;
  w: number;
  h: number;
  /** Strictly grounded at Z = 0 */
  baseZ: number;
  /** Architectural story count (2..4) */
  floors: number;
  /** World-Z height above ground (floors * PHYSICAL_FLOOR_HEIGHT_PX + plinth) */
  heightZ: number;
  /** Roof top world elevation (baseZ + heightZ) */
  topZ: number;
  archetype: ResidentialArchetype;
  roofStyle: 'flat_parapet' | 'pitched_gable_x' | 'pitched_gable_y' | 'terrace_garden';
  palette: ResidentialPalette;
  entrance: BuildingEntranceSpec;
  hasBalconies: boolean;
  hasGroundShopfront: boolean;
  /** True for foreground blocks south/east of player apartment */
  depthBucket: 'behind_apt' | 'front_apt';
}

export type PlantingZoneKind =
  | 'park_lawn'
  | 'sidewalk_verge'
  | 'courtyard_garden'
  | 'flowerbed';

export interface NeighborhoodPlantingZone {
  id: string;
  parcelId: string;
  kind: PlantingZoneKind;
  bounds: WorldRect;
  baseZ: number;
}

export interface NeighborhoodTree {
  id: string;
  zoneId: string;
  gx: number;
  gy: number;
  baseZ: number;
  trunkRadiusTiles: number;
  canopyRadiusTiles: number;
  heightZ: number;
  kind: 'street_maple' | 'park_oak' | 'courtyard_birch' | 'ornamental_shrub';
  depthBucket: 'behind_apt' | 'front_apt';
}

export type NeighborhoodPropKind =
  | 'streetlight'
  | 'park_bench'
  | 'parked_car'
  | 'bicycle_rack'
  | 'utility_box'
  | 'mailbox'
  | 'cafe_table';

export interface NeighborhoodProp {
  id: string;
  kind: NeighborhoodPropKind;
  gx: number;
  gy: number;
  w: number;
  h: number;
  baseZ: number;
  heightZ: number;
  orientation: 'NS' | 'EW';
  colorA: string;
  colorB: string;
  depthBucket: 'behind_apt' | 'front_apt';
}

export interface NeighborhoodParkingBay {
  id: string;
  parcelId: string;
  bounds: WorldRect;
  stalls: number;
  orientation: 'NS' | 'EW';
}

export interface NeighborhoodWalkableZone {
  id: string;
  kind: 'sidewalk' | 'crosswalk' | 'park_path' | 'building_walkway' | 'courtyard';
  bounds: WorldRect;
  elevationZ: number;
}

export interface NeighborhoodCollisionBox {
  id: string;
  sourceKind: 'player_apartment' | 'building' | 'tree_trunk' | 'prop';
  bounds: WorldRect;
  baseZ: number;
  topZ: number;
}

export interface NeighborhoodFenceSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  style: 'wood_picket' | 'hedge_border' | 'low_stone';
  depthBucket: 'behind_apt' | 'front_apt';
}

export interface PhysicalNeighborhoodLayout {
  roomW: number;
  roomH: number;
  isHighRiseStage: boolean;
  anchorElevationZ: number;
  worldBounds: WorldRect;
  /** Previous outdoor map populated extent for before/after comparison */
  legacyPopulatedBounds: WorldRect;
  playerBuildingFootprint: WorldRect;
  playerBuildingEntrance: BuildingEntranceSpec;
  playerParcelBounds: WorldRect;
  roadsX: NeighborhoodRoadAxis[];
  roadsY: NeighborhoodRoadAxis[];
  intersections: NeighborhoodIntersection[];
  parcels: NeighborhoodParcel[];
  buildings: ResidentialBuilding[];
  plantingZones: NeighborhoodPlantingZone[];
  trees: NeighborhoodTree[];
  props: NeighborhoodProp[];
  parkingBays: NeighborhoodParkingBay[];
  walkableZones: NeighborhoodWalkableZone[];
  fences: NeighborhoodFenceSegment[];
  collisionBoxes: NeighborhoodCollisionBox[];
}

export interface PhysicalNeighborhoodValidationResult {
  valid: boolean;
  errors: string[];
  stats: {
    worldWidthTiles: number;
    worldHeightTiles: number;
    worldAreaSqTiles: number;
    legacyAreaSqTiles: number;
    areaExpansionFactor: number;
    roadCount: number;
    intersectionCount: number;
    parcelCount: number;
    buildingCount: number;
    parkCount: number;
    plantingZoneCount: number;
    treeCount: number;
    propCount: number;
    walkableZoneCount: number;
    collisionBoxCount: number;
    foregroundMaxTopZ: number;
    apartmentElevationZ: number;
  };
}

/** Cozy daylight residential architectural palettes (inspired by urban neighborhood walk-ups & townhouses). */
const PAL_CREAM_WALKUP: ResidentialPalette = {
  name: 'cream_walkup',
  wallSw: '#ebe2d1',
  wallSe: '#cfc3ae',
  plinthSw: '#8b8378',
  plinthSe: '#6f685f',
  roofTop: '#cfc6b6',
  roofSlopeSw: '#b87659',
  roofSlopeSe: '#975c43',
  trim: '#f7f2e8',
  awning: '#c97152',
  shutter: '#5e7e6d',
  door: '#6c4932',
  stroke: '#334155',
};

const PAL_TERRACOTTA_BRICK: ResidentialPalette = {
  name: 'terracotta_brick',
  wallSw: '#cf8b6e',
  wallSe: '#ae6e53',
  plinthSw: '#857d75',
  plinthSe: '#68615b',
  roofTop: '#8f6b5a',
  roofSlopeSw: '#7f5e4f',
  roofSlopeSe: '#63483c',
  trim: '#f2e8d9',
  awning: '#4f7a68',
  shutter: '#475c6c',
  door: '#3e5e50',
  stroke: '#334155',
};

const PAL_SAGE_STUCCO: ResidentialPalette = {
  name: 'sage_stucco',
  wallSw: '#ccd6c7',
  wallSe: '#aebba8',
  plinthSw: '#82877f',
  plinthSe: '#666b64',
  roofTop: '#c4bfb5',
  roofSlopeSw: '#b57b5d',
  roofSlopeSe: '#946147',
  trim: '#f2efe6',
  awning: '#c77a58',
  shutter: '#566d62',
  door: '#7c4d36',
  stroke: '#334155',
};

const PAL_WARM_OCHRE_CAFE: ResidentialPalette = {
  name: 'warm_ochre_cafe',
  wallSw: '#e3c89e',
  wallSe: '#c5a97f',
  plinthSw: '#7c5d46',
  plinthSe: '#5f4634',
  roofTop: '#cbbda8',
  roofSlopeSw: '#ad6d50',
  roofSlopeSe: '#8c553c',
  trim: '#f6efe2',
  awning: '#b95840',
  shutter: '#4b6c5c',
  door: '#5a3a26',
  stroke: '#334155',
};

const PAL_SLATE_BLUE_COTTAGE: ResidentialPalette = {
  name: 'slate_blue_cottage',
  wallSw: '#b7cad4',
  wallSe: '#95aab6',
  plinthSw: '#7f848a',
  plinthSe: '#62676d',
  roofTop: '#7f8a94',
  roofSlopeSw: '#6f7b86',
  roofSlopeSe: '#55606a',
  trim: '#f3f6f8',
  awning: '#c67355',
  shutter: '#485b6a',
  door: '#8d4c38',
  stroke: '#334155',
};

const PAL_SANDSTONE_DUPLEX: ResidentialPalette = {
  name: 'sandstone_duplex',
  wallSw: '#dfcfb9',
  wallSe: '#c1b099',
  plinthSw: '#8a8177',
  plinthSe: '#6d655c',
  roofTop: '#c9bfb0',
  roofSlopeSw: '#a66b52',
  roofSlopeSe: '#87543e',
  trim: '#f5efe4',
  awning: '#5c8273',
  shutter: '#657a6c',
  door: '#6e4a35',
  stroke: '#334155',
};

function rectsOverlap(a: WorldRect, b: WorldRect, pad = 0): boolean {
  return (
    a.minX < b.maxX + pad &&
    a.maxX > b.minX - pad &&
    a.minY < b.maxY + pad &&
    a.maxY > b.minY - pad
  );
}

function pointInRect(x: number, y: number, r: WorldRect, inset = 0): boolean {
  return (
    x >= r.minX + inset &&
    x <= r.maxX - inset &&
    y >= r.minY + inset &&
    y <= r.maxY - inset
  );
}

function rectInsideRect(inner: WorldRect, outer: WorldRect, eps = 0.001): boolean {
  return (
    inner.minX >= outer.minX - eps &&
    inner.maxX <= outer.maxX + eps &&
    inner.minY >= outer.minY - eps &&
    inner.maxY <= outer.maxY + eps
  );
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function computeDepthBucket(
  minX: number,
  minY: number,
  maxY: number,
  playerParcel: WorldRect
): 'behind_apt' | 'front_apt' {
  // In isometric projection (+X = SE, +Y = SW), anything strictly south of the player parcel
  // OR south-east of the player parcel renders in front of the player's lower apartment shaft.
  // Anything north or west (including NE park/blocks where maxY <= playerParcel.minY) renders behind.
  if (minY >= playerParcel.maxY - 0.1) return 'front_apt';
  if (minX >= playerParcel.maxX - 0.1 && maxY > playerParcel.minY + 1.5) return 'front_apt';
  return 'behind_apt';
}

function buildEntranceToSidewalk(
  bRect: WorldRect,
  parcelBounds: WorldRect,
  side: 'N' | 'S' | 'E' | 'W',
  offsetFrac = 0.5
): BuildingEntranceSpec {
  const stoopDepth = 0.45;
  const walkHalfW = 0.42;

  if (side === 'S') {
    const cx = bRect.minX + (bRect.maxX - bRect.minX) * offsetFrac;
    const stoopMaxY = Math.min(parcelBounds.maxY, bRect.maxY + stoopDepth);
    return {
      side,
      doorX: cx,
      doorY: bRect.maxY,
      stoop: {
        minX: cx - 0.55,
        maxX: cx + 0.55,
        minY: bRect.maxY,
        maxY: stoopMaxY,
      },
      walkway: {
        minX: cx - walkHalfW,
        maxX: cx + walkHalfW,
        minY: bRect.maxY,
        maxY: parcelBounds.maxY + 0.12,
      },
    };
  }
  if (side === 'N') {
    const cx = bRect.minX + (bRect.maxX - bRect.minX) * offsetFrac;
    const stoopMinY = Math.max(parcelBounds.minY, bRect.minY - stoopDepth);
    return {
      side,
      doorX: cx,
      doorY: bRect.minY,
      stoop: {
        minX: cx - 0.55,
        maxX: cx + 0.55,
        minY: stoopMinY,
        maxY: bRect.minY,
      },
      walkway: {
        minX: cx - walkHalfW,
        maxX: cx + walkHalfW,
        minY: parcelBounds.minY - 0.12,
        maxY: bRect.minY,
      },
    };
  }
  if (side === 'E') {
    const cy = bRect.minY + (bRect.maxY - bRect.minY) * offsetFrac;
    const stoopMaxX = Math.min(parcelBounds.maxX, bRect.maxX + stoopDepth);
    return {
      side,
      doorX: bRect.maxX,
      doorY: cy,
      stoop: {
        minX: bRect.maxX,
        maxX: stoopMaxX,
        minY: cy - 0.55,
        maxY: cy + 0.55,
      },
      walkway: {
        minX: bRect.maxX,
        maxX: parcelBounds.maxX + 0.12,
        minY: cy - walkHalfW,
        maxY: cy + walkHalfW,
      },
    };
  }
  // West
  const cy = bRect.minY + (bRect.maxY - bRect.minY) * offsetFrac;
  const stoopMinX = Math.max(parcelBounds.minX, bRect.minX - stoopDepth);
  return {
    side: 'W',
    doorX: bRect.minX,
    doorY: cy,
    stoop: {
      minX: stoopMinX,
      maxX: bRect.minX,
      minY: cy - 0.55,
      maxY: cy + 0.55,
    },
    walkway: {
      minX: parcelBounds.minX - 0.12,
      maxX: bRect.minX,
      minY: cy - walkHalfW,
      maxY: cy + walkHalfW,
    },
  };
}

const layoutCache = new Map<string, PhysicalNeighborhoodLayout>();

/**
 * Generates (and caches) the canonical single-source-of-truth Physical Space residential neighborhood
 * surrounding the player's Floor-4 apartment.
 *
 * Construction order strictly enforces urban spatial logic:
 *   1. Narrow connected neighborhood street network & intersections FIRST
 *   2. Raised concrete sidewalks & curb verges
 *   3. Distinct residential blocks, pocket parks, & central player apartment parcel strictly between sidewalks
 *   4. Grounded residential buildings (Z = 0) with stoops & walkways connecting directly to sidewalks
 *   5. Validated planting zones (lawns, pocket parks, sidewalk verges, gardens) -> grounded trees & street props
 *   6. Unified walkable zones & collision boxes derived from the exact same coordinates
 */
export function getPhysicalNeighborhoodLayout(
  roomW: number,
  roomH: number,
  isHighRiseStage = false
): PhysicalNeighborhoodLayout {
  const cacheKey = `${roomW}x${roomH}_${isHighRiseStage ? 'hq' : 'res'}`;
  const cached = layoutCache.get(cacheKey);
  if (cached) return cached;

  const anchorElevationZ = isHighRiseStage
    ? PHYSICAL_HQ_ELEVATION_Z
    : PHYSICAL_APARTMENT_ELEVATION_Z;

  // Player apartment outer architectural footprint (must stay 100% locked to physicalApartmentMap.ts)
  const playerBuildingFootprint: WorldRect = isHighRiseStage
    ? { minX: 0, minY: -1.5, maxX: roomW, maxY: roomH + 1.9 }
    : { minX: -1.55, minY: -1.5, maxX: roomW + 2.35, maxY: roomH + 1.9 };

  // Player's residential parcel leaves a neat front stoop yard (S), side garden (W), bike/service apron (E), and rear garden (N)
  const playerParcelBounds: WorldRect = {
    minX: playerBuildingFootprint.minX - 2.05,
    maxX: playerBuildingFootprint.maxX + 2.05,
    minY: playerBuildingFootprint.minY - 1.9,
    maxY: playerBuildingFootprint.maxY + 2.1,
  };

  // STEP 1: CONNECTED NARROW RESIDENTIAL STREET NETWORK
  // Inner streets around the player block: 2.4-tile asphalt + 1.15-tile sidewalk each side (4.7 tiles total)
  // Outer neighborhood lanes: 2.1-tile asphalt + 1.0-tile sidewalk each side (4.1 tiles total)
  const innerAsphaltW = 2.4;
  const innerSidewalkW = 1.15;
  const innerCorridorW = innerAsphaltW + innerSidewalkW * 2; // 4.7

  const outerAsphaltW = 2.1;
  const outerSidewalkW = 1.0;
  const outerCorridorW = outerAsphaltW + outerSidewalkW * 2; // 4.1

  const innerBlockSpanX = 14.8;
  const innerBlockSpanY = 13.6;
  const outerEdgePadX = 11.2;
  const outerEdgePadY = 10.4;

  const nsW1Max = playerParcelBounds.minX;
  const nsW1Min = nsW1Max - innerCorridorW;
  const nsW2Max = nsW1Min - innerBlockSpanX;
  const nsW2Min = nsW2Max - outerCorridorW;

  const nsE1Min = playerParcelBounds.maxX;
  const nsE1Max = nsE1Min + innerCorridorW;
  const nsE2Min = nsE1Max + innerBlockSpanX;
  const nsE2Max = nsE2Min + outerCorridorW;

  const ewN1Max = playerParcelBounds.minY;
  const ewN1Min = ewN1Max - innerCorridorW;
  const ewN2Max = ewN1Min - innerBlockSpanY;
  const ewN2Min = ewN2Max - outerCorridorW;

  const ewS1Min = playerParcelBounds.maxY;
  const ewS1Max = ewS1Min + innerCorridorW;
  const ewS2Min = ewS1Max + innerBlockSpanY;
  const ewS2Max = ewS2Min + outerCorridorW;

  const roadsX: NeighborhoodRoadAxis[] = [
    {
      id: 'ns_w2',
      orientation: 'NS',
      kind: 'side_lane',
      name: 'Birch Lane W',
      sidewalkMin: nsW2Min,
      sidewalkMax: nsW2Max,
      asphaltMin: nsW2Min + outerSidewalkW,
      asphaltMax: nsW2Max - outerSidewalkW,
    },
    {
      id: 'ns_w1',
      orientation: 'NS',
      kind: 'neighborhood_street',
      name: 'Maple Street W',
      sidewalkMin: nsW1Min,
      sidewalkMax: nsW1Max,
      asphaltMin: nsW1Min + innerSidewalkW,
      asphaltMax: nsW1Max - innerSidewalkW,
    },
    {
      id: 'ns_e1',
      orientation: 'NS',
      kind: 'neighborhood_street',
      name: 'Cedar Street E',
      sidewalkMin: nsE1Min,
      sidewalkMax: nsE1Max,
      asphaltMin: nsE1Min + innerSidewalkW,
      asphaltMax: nsE1Max - innerSidewalkW,
    },
    {
      id: 'ns_e2',
      orientation: 'NS',
      kind: 'side_lane',
      name: 'Alder Lane E',
      sidewalkMin: nsE2Min,
      sidewalkMax: nsE2Max,
      asphaltMin: nsE2Min + outerSidewalkW,
      asphaltMax: nsE2Max - outerSidewalkW,
    },
  ];

  const roadsY: NeighborhoodRoadAxis[] = [
    {
      id: 'ew_n2',
      orientation: 'EW',
      kind: 'side_lane',
      name: 'Oak Terrace N',
      sidewalkMin: ewN2Min,
      sidewalkMax: ewN2Max,
      asphaltMin: ewN2Min + outerSidewalkW,
      asphaltMax: ewN2Max - outerSidewalkW,
    },
    {
      id: 'ew_n1',
      orientation: 'EW',
      kind: 'neighborhood_street',
      name: 'Elm Street N',
      sidewalkMin: ewN1Min,
      sidewalkMax: ewN1Max,
      asphaltMin: ewN1Min + innerSidewalkW,
      asphaltMax: ewN1Max - innerSidewalkW,
    },
    {
      id: 'ew_s1',
      orientation: 'EW',
      kind: 'neighborhood_street',
      name: 'Willow Street S',
      sidewalkMin: ewS1Min,
      sidewalkMax: ewS1Max,
      asphaltMin: ewS1Min + innerSidewalkW,
      asphaltMax: ewS1Max - innerSidewalkW,
    },
    {
      id: 'ew_s2',
      orientation: 'EW',
      kind: 'side_lane',
      name: 'Linden Lane S',
      sidewalkMin: ewS2Min,
      sidewalkMax: ewS2Max,
      asphaltMin: ewS2Min + outerSidewalkW,
      asphaltMax: ewS2Max - outerSidewalkW,
    },
  ];

  const worldBounds: WorldRect = {
    minX: nsW2Min - outerEdgePadX,
    maxX: nsE2Max + outerEdgePadX,
    minY: ewN2Min - outerEdgePadY,
    maxY: ewS2Max + outerEdgePadY,
  };

  // Documented legacy populated extent before redesign ([-12.6..roomW+11.6] x [-12.4..9.6])
  const legacyPopulatedBounds: WorldRect = {
    minX: -12.6,
    maxX: roomW + 11.6,
    minY: -12.4,
    maxY: 9.6,
  };

  // STEP 2: INTERSECTIONS
  const intersections: NeighborhoodIntersection[] = [];
  for (const rx of roadsX) {
    for (const ry of roadsY) {
      intersections.push({
        id: `ix_${rx.id}_${ry.id}`,
        roadXId: rx.id,
        roadYId: ry.id,
        minX: rx.asphaltMin,
        maxX: rx.asphaltMax,
        minY: ry.asphaltMin,
        maxY: ry.asphaltMax,
        hasCrosswalk: true,
      });
    }
  }

  // STEP 3: DERIVE ALL 5x5 PARCELS STRICTLY BETWEEN SIDEWALK BOUNDARIES
  const xBands: Array<[number, number]> = [
    [worldBounds.minX, roadsX[0]!.sidewalkMin],
    [roadsX[0]!.sidewalkMax, roadsX[1]!.sidewalkMin],
    [roadsX[1]!.sidewalkMax, roadsX[2]!.sidewalkMin],
    [roadsX[2]!.sidewalkMax, roadsX[3]!.sidewalkMin],
    [roadsX[3]!.sidewalkMax, worldBounds.maxX],
  ];
  const yBands: Array<[number, number]> = [
    [worldBounds.minY, roadsY[0]!.sidewalkMin],
    [roadsY[0]!.sidewalkMax, roadsY[1]!.sidewalkMin],
    [roadsY[1]!.sidewalkMax, roadsY[2]!.sidewalkMin],
    [roadsY[2]!.sidewalkMax, roadsY[3]!.sidewalkMin],
    [roadsY[3]!.sidewalkMax, worldBounds.maxY],
  ];

  const parkCells = new Set(['3,1', '0,3', '4,0']);
  const parcels: NeighborhoodParcel[] = [];
  for (let row = 0; row < yBands.length; row++) {
    for (let col = 0; col < xBands.length; col++) {
      const [minX, maxX] = xBands[col]!;
      const [minY, maxY] = yBands[row]!;
      let kind: NeighborhoodParcelKind = 'residential_block';
      if (col === 2 && row === 2) kind = 'player_apartment_parcel';
      else if (parkCells.has(`${col},${row}`)) kind = 'pocket_park';
      const inset = 0.55;
      parcels.push({
        id: `parcel_${col}_${row}`,
        blockCol: col,
        blockRow: row,
        kind,
        bounds: { minX, minY, maxX, maxY },
        innerBounds: {
          minX: minX + inset,
          minY: minY + inset,
          maxX: maxX - inset,
          maxY: maxY - inset,
        },
        groundElevationZ: GROUND_ELEVATION_Z,
      });
    }
  }

  // STEP 4: POPULATE BUILDINGS, COURTYARDS, POCKET PARKS, PLANTING ZONES, WALKWAYS, AND PROPS
  const buildings: ResidentialBuilding[] = [];
  const plantingZones: NeighborhoodPlantingZone[] = [];
  const trees: NeighborhoodTree[] = [];
  const props: NeighborhoodProp[] = [];
  const parkingBays: NeighborhoodParkingBay[] = [];
  const walkableZones: NeighborhoodWalkableZone[] = [];
  const fences: NeighborhoodFenceSegment[] = [];

  // Player Apartment Building front ground-floor entrance & walkway connecting straight to Willow Street S sidewalk!
  const playerDoorX = clamp(roomW * 0.45, 1.4, roomW - 1.4);
  const playerBuildingEntrance: BuildingEntranceSpec = {
    side: 'S',
    doorX: playerDoorX,
    doorY: playerBuildingFootprint.maxY,
    stoop: {
      minX: playerDoorX - 0.72,
      maxX: playerDoorX + 0.72,
      minY: playerBuildingFootprint.maxY,
      maxY: playerBuildingFootprint.maxY + 0.65,
    },
    walkway: {
      minX: playerDoorX - 0.62,
      maxX: playerDoorX + 0.62,
      minY: playerBuildingFootprint.maxY,
      maxY: playerParcelBounds.maxY + 0.12,
    },
  };
  walkableZones.push({
    id: 'walk_player_entry',
    kind: 'building_walkway',
    bounds: playerBuildingEntrance.walkway,
    elevationZ: GROUND_ELEVATION_Z,
  });

  // Player Parcel: Tidy side courtyard lawns, rear garden bed, bike rack & utility meter box
  {
    const westLawn: WorldRect = {
      minX: playerParcelBounds.minX + 0.35,
      maxX: playerBuildingFootprint.minX - 0.32,
      minY: playerBuildingFootprint.minY + 0.4,
      maxY: playerBuildingFootprint.maxY - 0.3,
    };
    const northLawn: WorldRect = {
      minX: playerBuildingFootprint.minX + 0.4,
      maxX: playerBuildingFootprint.maxX - 0.4,
      minY: playerParcelBounds.minY + 0.35,
      maxY: playerBuildingFootprint.minY - 0.3,
    };
    const southFrontLawnW: WorldRect = {
      minX: playerParcelBounds.minX + 0.45,
      maxX: playerBuildingEntrance.walkway.minX - 0.35,
      minY: playerBuildingFootprint.maxY + 0.45,
      maxY: playerParcelBounds.maxY - 0.35,
    };
    const southFrontLawnE: WorldRect = {
      minX: playerBuildingEntrance.walkway.maxX + 0.35,
      maxX: playerParcelBounds.maxX - 0.45,
      minY: playerBuildingFootprint.maxY + 0.45,
      maxY: playerParcelBounds.maxY - 0.35,
    };
    const eastApron: WorldRect = {
      minX: playerBuildingFootprint.maxX + 0.2,
      maxX: playerParcelBounds.maxX - 0.25,
      minY: playerBuildingFootprint.minY + 0.8,
      maxY: playerBuildingFootprint.maxY - 0.2,
    };
    walkableZones.push({
      id: 'walk_player_east_apron',
      kind: 'courtyard',
      bounds: eastApron,
      elevationZ: GROUND_ELEVATION_Z,
    });

    plantingZones.push(
      { id: 'pz_player_west', parcelId: 'parcel_2_2', kind: 'courtyard_garden', bounds: westLawn, baseZ: GROUND_ELEVATION_Z },
      { id: 'pz_player_north', parcelId: 'parcel_2_2', kind: 'courtyard_garden', bounds: northLawn, baseZ: GROUND_ELEVATION_Z },
      { id: 'pz_player_south_w', parcelId: 'parcel_2_2', kind: 'flowerbed', bounds: southFrontLawnW, baseZ: GROUND_ELEVATION_Z },
      { id: 'pz_player_south_e', parcelId: 'parcel_2_2', kind: 'flowerbed', bounds: southFrontLawnE, baseZ: GROUND_ELEVATION_Z }
    );

    // Two courtyard birch trees strictly in the player's west & north garden strips
    trees.push(
      {
        id: 'tree_player_west_1',
        zoneId: 'pz_player_west',
        gx: (westLawn.minX + westLawn.maxX) * 0.5,
        gy: westLawn.minY + 1.35,
        baseZ: GROUND_ELEVATION_Z,
        trunkRadiusTiles: 0.22,
        canopyRadiusTiles: 0.95,
        heightZ: 54,
        kind: 'courtyard_birch',
        depthBucket: 'behind_apt',
      },
      {
        id: 'tree_player_north_1',
        zoneId: 'pz_player_north',
        gx: northLawn.minX + 1.4,
        gy: (northLawn.minY + northLawn.maxY) * 0.5,
        baseZ: GROUND_ELEVATION_Z,
        trunkRadiusTiles: 0.22,
        canopyRadiusTiles: 0.92,
        heightZ: 52,
        kind: 'courtyard_birch',
        depthBucket: 'behind_apt',
      },
      {
        id: 'shrub_player_sw',
        zoneId: 'pz_player_south_w',
        gx: (southFrontLawnW.minX + southFrontLawnW.maxX) * 0.5,
        gy: (southFrontLawnW.minY + southFrontLawnW.maxY) * 0.5,
        baseZ: GROUND_ELEVATION_Z,
        trunkRadiusTiles: 0.16,
        canopyRadiusTiles: 0.52,
        heightZ: 20,
        kind: 'ornamental_shrub',
        depthBucket: 'front_apt',
      },
      {
        id: 'shrub_player_se',
        zoneId: 'pz_player_south_e',
        gx: (southFrontLawnE.minX + southFrontLawnE.maxX) * 0.5,
        gy: (southFrontLawnE.minY + southFrontLawnE.maxY) * 0.5,
        baseZ: GROUND_ELEVATION_Z,
        trunkRadiusTiles: 0.16,
        canopyRadiusTiles: 0.52,
        heightZ: 20,
        kind: 'ornamental_shrub',
        depthBucket: 'front_apt',
      }
    );

    // Low wooden yard fence along West and North edges of player parcel
    fences.push(
      {
        x1: playerParcelBounds.minX + 0.15,
        y1: playerParcelBounds.minY + 0.15,
        x2: playerParcelBounds.maxX - 0.15,
        y2: playerParcelBounds.minY + 0.15,
        style: 'wood_picket',
        depthBucket: 'behind_apt',
      },
      {
        x1: playerParcelBounds.minX + 0.15,
        y1: playerParcelBounds.minY + 0.15,
        x2: playerParcelBounds.minX + 0.15,
        y2: playerParcelBounds.maxY - 0.15,
        style: 'wood_picket',
        depthBucket: 'behind_apt',
      }
    );

    // Resident bicycle rack, mailbox, and utility box on East service apron / South front entry
    props.push(
      {
        id: 'prop_player_bikerack',
        kind: 'bicycle_rack',
        gx: playerBuildingFootprint.maxX + 0.55,
        gy: playerBuildingFootprint.maxY - 2.2,
        w: 0.72,
        h: 1.35,
        baseZ: GROUND_ELEVATION_Z,
        heightZ: 14,
        orientation: 'NS',
        colorA: '#5b6b7a',
        colorB: '#c8604a',
        depthBucket: 'front_apt',
      },
      {
        id: 'prop_player_utility',
        kind: 'utility_box',
        gx: playerBuildingFootprint.maxX + 0.14,
        gy: playerBuildingFootprint.maxY - 3.55,
        w: 0.48,
        h: 0.62,
        baseZ: GROUND_ELEVATION_Z,
        heightZ: 18,
        orientation: 'NS',
        colorA: '#9ea8b2',
        colorB: '#6e7884',
        depthBucket: 'front_apt',
      },
      {
        id: 'prop_player_mailbox',
        kind: 'mailbox',
        gx: playerBuildingEntrance.walkway.maxX + 0.18,
        gy: playerParcelBounds.maxY - 0.45,
        w: 0.34,
        h: 0.34,
        baseZ: GROUND_ELEVATION_Z,
        heightZ: 15,
        orientation: 'EW',
        colorA: '#4d728a',
        colorB: '#334d5e',
        depthBucket: 'front_apt',
      }
    );
  }

  // Helper to register a building cleanly inside a parcel
  let bSeq = 0;
  const addBuilding = (
    parcel: NeighborhoodParcel,
    spec: {
      gx: number;
      gy: number;
      w: number;
      h: number;
      floors: number;
      archetype: ResidentialArchetype;
      roofStyle: ResidentialBuilding['roofStyle'];
      palette: ResidentialPalette;
      entranceSide: 'N' | 'S' | 'E' | 'W';
      entranceOffset?: number;
      hasBalconies?: boolean;
      hasGroundShopfront?: boolean;
    }
  ) => {
    const bRect: WorldRect = {
      minX: spec.gx,
      minY: spec.gy,
      maxX: spec.gx + spec.w,
      maxY: spec.gy + spec.h,
    };
    const bucket = computeDepthBucket(bRect.minX, bRect.minY, bRect.maxY, playerParcelBounds);
    // Guarantee foreground buildings NEVER exceed Floor 4 elevation so interior apartment stays 100% unobstructed
    const safeFloors = bucket === 'front_apt' ? Math.min(2, spec.floors) : spec.floors;
    const heightZ = safeFloors * PHYSICAL_FLOOR_HEIGHT_PX + PHYSICAL_APARTMENT_PLINTH_PX;
    const entrance = buildEntranceToSidewalk(
      bRect,
      parcel.bounds,
      spec.entranceSide,
      spec.entranceOffset ?? 0.5
    );
    bSeq += 1;
    const b: ResidentialBuilding = {
      id: `res_bldg_${parcel.blockCol}_${parcel.blockRow}_${bSeq}`,
      parcelId: parcel.id,
      gx: spec.gx,
      gy: spec.gy,
      w: spec.w,
      h: spec.h,
      baseZ: GROUND_ELEVATION_Z,
      floors: safeFloors,
      heightZ,
      topZ: GROUND_ELEVATION_Z + heightZ,
      archetype: spec.archetype,
      roofStyle: spec.roofStyle,
      palette: spec.palette,
      entrance,
      hasBalconies: spec.hasBalconies ?? false,
      hasGroundShopfront: spec.hasGroundShopfront ?? false,
      depthBucket: bucket,
    };
    buildings.push(b);
    walkableZones.push({
      id: `walk_${b.id}`,
      kind: 'building_walkway',
      bounds: entrance.walkway,
      elevationZ: GROUND_ELEVATION_Z,
    });
    return b;
  };

  // Populate every non-player parcel based on its block (col, row)
  const palettes = [
    PAL_CREAM_WALKUP,
    PAL_TERRACOTTA_BRICK,
    PAL_SAGE_STUCCO,
    PAL_WARM_OCHRE_CAFE,
    PAL_SLATE_BLUE_COTTAGE,
    PAL_SANDSTONE_DUPLEX,
  ];

  let parkTreeSeq = 0;
  let propSeq = 0;

  for (const parcel of parcels) {
    if (parcel.kind === 'player_apartment_parcel') continue;

    const { bounds, innerBounds, blockCol: col, blockRow: row } = parcel;
    const pw = bounds.maxX - bounds.minX;
    const ph = bounds.maxY - bounds.minY;
    const ib = innerBounds;
    const iw = ib.maxX - ib.minX;
    const ih = ib.maxY - ib.minY;
    const bucket = computeDepthBucket(bounds.minX, bounds.minY, bounds.maxY, playerParcelBounds);

    // -----------------------------------------------------------------------
    // A. DEDICATED NEIGHBORHOOD POCKET PARKS (e.g. Willow Green NE Block 3,1)
    // -----------------------------------------------------------------------
    if (parcel.kind === 'pocket_park') {
      const cx = (bounds.minX + bounds.maxX) * 0.5;
      const cy = (bounds.minY + bounds.maxY) * 0.5;
      const pathW = 1.65;

      // Connected stone park footpaths reaching all 4 surrounding sidewalks!
      walkableZones.push(
        {
          id: `park_path_ew_${parcel.id}`,
          kind: 'park_path',
          bounds: { minX: bounds.minX, maxX: bounds.maxX, minY: cy - pathW * 0.5, maxY: cy + pathW * 0.5 },
          elevationZ: GROUND_ELEVATION_Z,
        },
        {
          id: `park_path_ns_${parcel.id}`,
          kind: 'park_path',
          bounds: { minX: cx - pathW * 0.5, maxX: cx + pathW * 0.5, minY: bounds.minY, maxY: bounds.maxY },
          elevationZ: GROUND_ELEVATION_Z,
        },
        {
          id: `park_plaza_${parcel.id}`,
          kind: 'park_path',
          bounds: { minX: cx - 1.85, maxX: cx + 1.85, minY: cy - 1.85, maxY: cy + 1.85 },
          elevationZ: GROUND_ELEVATION_Z,
        }
      );

      // 4 sunlit lawn quadrants framed by low trimmed hedges
      const quads: Array<{ tag: string; rect: WorldRect }> = [
        { tag: 'nw', rect: { minX: ib.minX + 0.15, maxX: cx - pathW * 0.5 - 0.25, minY: ib.minY + 0.15, maxY: cy - pathW * 0.5 - 0.25 } },
        { tag: 'ne', rect: { minX: cx + pathW * 0.5 + 0.25, maxX: ib.maxX - 0.15, minY: ib.minY + 0.15, maxY: cy - pathW * 0.5 - 0.25 } },
        { tag: 'sw', rect: { minX: ib.minX + 0.15, maxX: cx - pathW * 0.5 - 0.25, minY: cy + pathW * 0.5 + 0.25, maxY: ib.maxY - 0.15 } },
        { tag: 'se', rect: { minX: cx + pathW * 0.5 + 0.25, maxX: ib.maxX - 0.15, minY: cy + pathW * 0.5 + 0.25, maxY: ib.maxY - 0.15 } },
      ];

      for (const q of quads) {
        const qw = q.rect.maxX - q.rect.minX;
        const qh = q.rect.maxY - q.rect.minY;
        if (qw < 1.6 || qh < 1.6) continue;
        const zId = `pz_park_${parcel.id}_${q.tag}`;
        plantingZones.push({
          id: zId,
          parcelId: parcel.id,
          kind: 'park_lawn',
          bounds: q.rect,
          baseZ: GROUND_ELEVATION_Z,
        });

        // 1-2 layered shade trees per lawn quadrant strictly inside the lawn
        parkTreeSeq += 1;
        trees.push({
          id: `tree_park_${parkTreeSeq}`,
          zoneId: zId,
          gx: q.rect.minX + qw * 0.42,
          gy: q.rect.minY + qh * 0.46,
          baseZ: GROUND_ELEVATION_Z,
          trunkRadiusTiles: 0.26,
          canopyRadiusTiles: 1.25,
          heightZ: 64,
          kind: parkTreeSeq % 2 === 0 ? 'courtyard_birch' : 'park_oak',
          depthBucket: bucket,
        });
        if (qw > 3.6 && qh > 3.2) {
          parkTreeSeq += 1;
          trees.push({
            id: `tree_park_${parkTreeSeq}`,
            zoneId: zId,
            gx: q.rect.maxX - 1.05,
            gy: q.rect.maxY - 1.0,
            baseZ: GROUND_ELEVATION_Z,
            trunkRadiusTiles: 0.2,
            canopyRadiusTiles: 0.88,
            heightZ: 46,
            kind: 'ornamental_shrub',
            depthBucket: bucket,
          });
        }
      }

      // Park benches facing the central stone plaza
      propSeq += 1;
      props.push(
        {
          id: `prop_bench_${propSeq++}`,
          kind: 'park_bench',
          gx: cx - 1.55,
          gy: cy - 1.65,
          w: 1.15,
          h: 0.45,
          baseZ: GROUND_ELEVATION_Z,
          heightZ: 12,
          orientation: 'EW',
          colorA: '#b87d4b',
          colorB: '#475569',
          depthBucket: bucket,
        },
        {
          id: `prop_bench_${propSeq++}`,
          kind: 'park_bench',
          gx: cx + 0.45,
          gy: cy + 1.25,
          w: 1.15,
          h: 0.45,
          baseZ: GROUND_ELEVATION_Z,
          heightZ: 12,
          orientation: 'EW',
          colorA: '#b87d4b',
          colorB: '#475569',
          depthBucket: bucket,
        },
        {
          id: `prop_lamp_park_${propSeq++}`,
          kind: 'streetlight',
          gx: cx - 1.5,
          gy: cy + 1.25,
          w: 0.28,
          h: 0.28,
          baseZ: GROUND_ELEVATION_Z,
          heightZ: 34,
          orientation: 'NS',
          colorA: '#334155',
          colorB: '#fde68a',
          depthBucket: bucket,
        }
      );

      // Low hedge border segments framing the pocket park perimeter (leaving path openings!)
      fences.push(
        { x1: ib.minX, y1: ib.minY, x2: cx - pathW * 0.5 - 0.15, y2: ib.minY, style: 'hedge_border', depthBucket: bucket },
        { x1: cx + pathW * 0.5 + 0.15, y1: ib.minY, x2: ib.maxX, y2: ib.minY, style: 'hedge_border', depthBucket: bucket },
        { x1: ib.minX, y1: ib.maxY, x2: cx - pathW * 0.5 - 0.15, y2: ib.maxY, style: 'hedge_border', depthBucket: bucket },
        { x1: cx + pathW * 0.5 + 0.15, y1: ib.maxY, x2: ib.maxX, y2: ib.maxY, style: 'hedge_border', depthBucket: bucket }
      );
      continue;
    }

    // -----------------------------------------------------------------------
    // B. CURATED INNER-RING NEIGHBORHOOD BLOCKS AROUND PLAYER'S APARTMENT
    // -----------------------------------------------------------------------
    // 1. NW Block (col=1, row=1): Corner Café Shophouse + Brick Gable Townhouse + Rear Garden
    if (col === 1 && row === 1) {
      // Corner café facing Elm St South & Maple St East
      addBuilding(parcel, {
        gx: ib.maxX - 5.2,
        gy: ib.maxY - 4.4,
        w: 4.8,
        h: 4.1,
        floors: 3,
        archetype: 'corner_shophouse',
        roofStyle: 'flat_parapet',
        palette: PAL_WARM_OCHRE_CAFE,
        entranceSide: 'S',
        entranceOffset: 0.45,
        hasBalconies: true,
        hasGroundShopfront: true,
      });
      // Adjacent brick townhouse facing Elm St South
      addBuilding(parcel, {
        gx: ib.minX + 0.35,
        gy: ib.maxY - 4.3,
        w: 4.6,
        h: 4.0,
        floors: 2,
        archetype: 'gable_townhouse',
        roofStyle: 'pitched_gable_x',
        palette: PAL_TERRACOTTA_BRICK,
        entranceSide: 'S',
        entranceOffset: 0.5,
      });
      // Rear sage duplex facing North Oak Terrace
      addBuilding(parcel, {
        gx: ib.minX + 0.6,
        gy: ib.minY + 0.35,
        w: 5.4,
        h: 3.6,
        floors: 3,
        archetype: 'courtyard_duplex',
        roofStyle: 'terrace_garden',
        palette: PAL_SAGE_STUCCO,
        entranceSide: 'N',
        entranceOffset: 0.5,
        hasBalconies: true,
      });
      // Fenced rear courtyard lawn in NE pocket of block
      const yard: WorldRect = {
        minX: ib.minX + 6.9,
        maxX: ib.maxX - 0.4,
        minY: ib.minY + 0.4,
        maxY: ib.maxY - 5.1,
      };
      plantingZones.push({
        id: `pz_yard_${parcel.id}`,
        parcelId: parcel.id,
        kind: 'courtyard_garden',
        bounds: yard,
        baseZ: GROUND_ELEVATION_Z,
      });
      parkTreeSeq += 1;
      trees.push({
        id: `tree_yard_${parkTreeSeq}`,
        zoneId: `pz_yard_${parcel.id}`,
        gx: (yard.minX + yard.maxX) * 0.5,
        gy: (yard.minY + yard.maxY) * 0.5,
        baseZ: GROUND_ELEVATION_Z,
        trunkRadiusTiles: 0.22,
        canopyRadiusTiles: 1.05,
        heightZ: 56,
        kind: 'park_oak',
        depthBucket: bucket,
      });
      // Outdoor café bistro table on open SE patio apron beside corner café (strictly clear of building wall at ib.maxX - 0.4)
      props.push({
        id: `prop_cafe_${propSeq++}`,
        kind: 'cafe_table',
        gx: ib.maxX - 0.28,
        gy: ib.maxY - 1.35,
        w: 0.48,
        h: 0.48,
        baseZ: GROUND_ELEVATION_Z,
        heightZ: 11,
        orientation: 'EW',
        colorA: '#e8dfcf',
        colorB: '#b95840',
        depthBucket: bucket,
      });
      continue;
    }

    // 2. North Block (col=2, row=1): Directly across Elm Street from player's North balcony!
    if (col === 2 && row === 1) {
      const unitW = Math.min(4.4, (iw - 2.0) / 3);
      const southY = ib.maxY - 4.15;
      addBuilding(parcel, {
        gx: ib.minX + 0.25,
        gy: southY,
        w: unitW,
        h: 3.9,
        floors: 3,
        archetype: 'walkup_apartment',
        roofStyle: 'flat_parapet',
        palette: PAL_CREAM_WALKUP,
        entranceSide: 'S',
        hasBalconies: true,
      });
      addBuilding(parcel, {
        gx: ib.minX + 0.25 + unitW + 0.75,
        gy: southY + 0.1,
        w: unitW,
        h: 3.8,
        floors: 2,
        archetype: 'gable_townhouse',
        roofStyle: 'pitched_gable_x',
        palette: PAL_TERRACOTTA_BRICK,
        entranceSide: 'S',
      });
      addBuilding(parcel, {
        gx: ib.minX + 0.25 + (unitW + 0.75) * 2,
        gy: southY,
        w: Math.min(unitW, ib.maxX - (ib.minX + 0.25 + (unitW + 0.75) * 2) - 0.2),
        h: 3.9,
        floors: 3,
        archetype: 'terrace_flat',
        roofStyle: 'terrace_garden',
        palette: PAL_SAGE_STUCCO,
        entranceSide: 'S',
        hasBalconies: true,
      });

      // North-facing building + lush central residential courtyard garden between the rows
      addBuilding(parcel, {
        gx: ib.minX + 0.5,
        gy: ib.minY + 0.3,
        w: Math.min(5.2, iw * 0.42),
        h: 3.5,
        floors: 3,
        archetype: 'courtyard_duplex',
        roofStyle: 'flat_parapet',
        palette: PAL_SANDSTONE_DUPLEX,
        entranceSide: 'N',
      });
      const northGarden: WorldRect = {
        minX: ib.minX + Math.min(5.2, iw * 0.42) + 1.35,
        maxX: ib.maxX - 0.45,
        minY: ib.minY + 0.45,
        maxY: southY - 0.85,
      };
      if (northGarden.maxX - northGarden.minX > 2.2 && northGarden.maxY - northGarden.minY > 2.2) {
        const zId = `pz_yard_${parcel.id}`;
        plantingZones.push({
          id: zId,
          parcelId: parcel.id,
          kind: 'courtyard_garden',
          bounds: northGarden,
          baseZ: GROUND_ELEVATION_Z,
        });
        parkTreeSeq += 1;
        trees.push({
          id: `tree_yard_${parkTreeSeq}`,
          zoneId: zId,
          gx: northGarden.minX + (northGarden.maxX - northGarden.minX) * 0.35,
          gy: (northGarden.minY + northGarden.maxY) * 0.5,
          baseZ: GROUND_ELEVATION_Z,
          trunkRadiusTiles: 0.22,
          canopyRadiusTiles: 1.0,
          heightZ: 54,
          kind: 'courtyard_birch',
          depthBucket: bucket,
        });
        parkTreeSeq += 1;
        trees.push({
          id: `tree_yard_${parkTreeSeq}`,
          zoneId: zId,
          gx: northGarden.maxX - 1.25,
          gy: northGarden.minY + (northGarden.maxY - northGarden.minY) * 0.48,
          baseZ: GROUND_ELEVATION_Z,
          trunkRadiusTiles: 0.24,
          canopyRadiusTiles: 1.08,
          heightZ: 58,
          kind: 'park_oak',
          depthBucket: bucket,
        });
      }
      continue;
    }

    // 3. West Block (col=1, row=2): Residential Walk-Up + Brick Townhouse + Paved Side Parking Bay
    if (col === 1 && row === 2) {
      addBuilding(parcel, {
        gx: ib.maxX - 5.1,
        gy: ib.minY + 0.35,
        w: 4.8,
        h: 4.3,
        floors: 3,
        archetype: 'walkup_apartment',
        roofStyle: 'flat_parapet',
        palette: PAL_SANDSTONE_DUPLEX,
        entranceSide: 'E',
        hasBalconies: true,
      });
      addBuilding(parcel, {
        gx: ib.maxX - 4.9,
        gy: ib.maxY - 4.5,
        w: 4.6,
        h: 4.2,
        floors: 2,
        archetype: 'gable_townhouse',
        roofStyle: 'pitched_gable_y',
        palette: PAL_SLATE_BLUE_COTTAGE,
        entranceSide: 'E',
      });
      // West-side cottage facing Birch Lane
      addBuilding(parcel, {
        gx: ib.minX + 0.35,
        gy: ib.minY + 0.45,
        w: 4.2,
        h: 4.0,
        floors: 2,
        archetype: 'garden_cottage',
        roofStyle: 'pitched_gable_y',
        palette: PAL_TERRACOTTA_BRICK,
        entranceSide: 'W',
      });

      // Dedicated Off-Street Resident Parking Bay (SW corner of West Block, clear of all buildings & roads!)
      const bay: WorldRect = {
        minX: ib.minX + 0.2,
        maxX: ib.minX + 4.8,
        minY: ib.maxY - 4.3,
        maxY: ib.maxY - 0.25,
      };
      parkingBays.push({
        id: 'parking_bay_west',
        parcelId: parcel.id,
        bounds: bay,
        stalls: 3,
        orientation: 'EW',
      });
      // Two compact pastel neighborhood cars parked neatly inside bay stalls
      props.push(
        {
          id: `prop_car_bay_${propSeq++}`,
          kind: 'parked_car',
          gx: bay.minX + 0.45,
          gy: bay.minY + 0.6,
          w: 1.55,
          h: 0.85,
          baseZ: GROUND_ELEVATION_Z,
          heightZ: 11,
          orientation: 'EW',
          colorA: '#8fb9c9',
          colorB: '#6a96a8',
          depthBucket: bucket,
        },
        {
          id: `prop_car_bay_${propSeq++}`,
          kind: 'parked_car',
          gx: bay.minX + 0.45,
          gy: bay.minY + 2.15,
          w: 1.55,
          h: 0.85,
          baseZ: GROUND_ELEVATION_Z,
          heightZ: 11,
          orientation: 'EW',
          colorA: '#d99a7e',
          colorB: '#b5775c',
          depthBucket: bucket,
        },
        // Parked neighborhood delivery van cleanly inside the designated off-street bay
        {
          id: `prop_van_bay_${propSeq++}`,
          kind: 'parked_car',
          gx: bay.minX + 2.45,
          gy: bay.minY + 1.45,
          w: 1.78,
          h: 0.92,
          baseZ: GROUND_ELEVATION_Z,
          heightZ: 15,
          orientation: 'EW',
          colorA: '#efe8d8',
          colorB: '#3b827d',
          depthBucket: bucket,
        }
      );

      // Central courtyard planting strip
      const westYard: WorldRect = {
        minX: ib.minX + 5.4,
        maxX: ib.maxX - 5.65,
        minY: ib.minY + 0.6,
        maxY: ib.maxY - 0.6,
      };
      if (westYard.maxX - westYard.minX > 1.6) {
        const zId = `pz_yard_${parcel.id}`;
        plantingZones.push({
          id: zId,
          parcelId: parcel.id,
          kind: 'courtyard_garden',
          bounds: westYard,
          baseZ: GROUND_ELEVATION_Z,
        });
        parkTreeSeq += 1;
        trees.push({
          id: `tree_yard_${parkTreeSeq}`,
          zoneId: zId,
          gx: (westYard.minX + westYard.maxX) * 0.5,
          gy: (westYard.minY + westYard.maxY) * 0.5,
          baseZ: GROUND_ELEVATION_Z,
          trunkRadiusTiles: 0.22,
          canopyRadiusTiles: 0.95,
          heightZ: 52,
          kind: 'courtyard_birch',
          depthBucket: bucket,
        });
      }
      continue;
    }

    // 4. East Block (col=3, row=2): Corner Bakery Shophouse + Terraced Walk-Up + Courtyard Lawn
    if (col === 3 && row === 2) {
      addBuilding(parcel, {
        gx: ib.minX + 0.3,
        gy: ib.minY + 0.35,
        w: 4.8,
        h: 4.3,
        floors: 3,
        archetype: 'corner_shophouse',
        roofStyle: 'flat_parapet',
        palette: PAL_WARM_OCHRE_CAFE,
        entranceSide: 'W',
        hasGroundShopfront: true,
        hasBalconies: true,
      });
      addBuilding(parcel, {
        gx: ib.minX + 0.35,
        gy: ib.maxY - 4.4,
        w: 4.6,
        h: 4.1,
        floors: 2,
        archetype: 'terrace_flat',
        roofStyle: 'terrace_garden',
        palette: PAL_CREAM_WALKUP,
        entranceSide: 'W',
        hasBalconies: true,
      });
      addBuilding(parcel, {
        gx: ib.maxX - 4.8,
        gy: ib.minY + 0.5,
        w: 4.4,
        h: 4.4,
        floors: 2,
        archetype: 'gable_townhouse',
        roofStyle: 'pitched_gable_y',
        palette: PAL_TERRACOTTA_BRICK,
        entranceSide: 'E',
      });
      const eastGarden: WorldRect = {
        minX: ib.maxX - 4.8,
        maxX: ib.maxX - 0.4,
        minY: ib.minY + 5.7,
        maxY: ib.maxY - 0.5,
      };
      if (eastGarden.maxY - eastGarden.minY > 2.0) {
        const zId = `pz_yard_${parcel.id}`;
        plantingZones.push({
          id: zId,
          parcelId: parcel.id,
          kind: 'courtyard_garden',
          bounds: eastGarden,
          baseZ: GROUND_ELEVATION_Z,
        });
        parkTreeSeq += 1;
        trees.push({
          id: `tree_yard_${parkTreeSeq}`,
          zoneId: zId,
          gx: (eastGarden.minX + eastGarden.maxX) * 0.5,
          gy: (eastGarden.minY + eastGarden.maxY) * 0.5,
          baseZ: GROUND_ELEVATION_Z,
          trunkRadiusTiles: 0.22,
          canopyRadiusTiles: 1.0,
          heightZ: 50,
          kind: 'park_oak',
          depthBucket: bucket,
        });
      }
      continue;
    }

    // 5. South Block (col=2, row=3): Directly across Willow St South from Player's Entrance!
    //    Two low 2-story townhouses flanking a sunlit central pocket courtyard so player's entrance is framed cleanly!
    if (col === 2 && row === 3) {
      const unitW = Math.min(4.6, (iw - 3.6) * 0.5);
      addBuilding(parcel, {
        gx: ib.minX + 0.3,
        gy: ib.minY + 0.45,
        w: unitW,
        h: 4.0,
        floors: 2,
        archetype: 'gable_townhouse',
        roofStyle: 'pitched_gable_x',
        palette: PAL_TERRACOTTA_BRICK,
        entranceSide: 'N',
      });
      addBuilding(parcel, {
        gx: ib.maxX - unitW - 0.3,
        gy: ib.minY + 0.45,
        w: unitW,
        h: 4.0,
        floors: 2,
        archetype: 'garden_cottage',
        roofStyle: 'pitched_gable_x',
        palette: PAL_SLATE_BLUE_COTTAGE,
        entranceSide: 'N',
      });
      // South row cottages facing Linden Lane
      addBuilding(parcel, {
        gx: ib.minX + 0.4,
        gy: ib.maxY - 4.1,
        w: unitW,
        h: 3.7,
        floors: 2,
        archetype: 'courtyard_duplex',
        roofStyle: 'flat_parapet',
        palette: PAL_CREAM_WALKUP,
        entranceSide: 'S',
      });
      addBuilding(parcel, {
        gx: ib.maxX - unitW - 0.4,
        gy: ib.maxY - 4.1,
        w: unitW,
        h: 3.7,
        floors: 2,
        archetype: 'terrace_flat',
        roofStyle: 'terrace_garden',
        palette: PAL_SAGE_STUCCO,
        entranceSide: 'S',
      });

      // Central sunlit pocket garden strip between the two townhouse pairs
      const midGarden: WorldRect = {
        minX: ib.minX + unitW + 0.85,
        maxX: ib.maxX - unitW - 0.85,
        minY: ib.minY + 0.65,
        maxY: ib.maxY - 0.65,
      };
      if (midGarden.maxX - midGarden.minX > 1.8) {
        const zId = `pz_south_courtyard_${parcel.id}`;
        plantingZones.push({
          id: zId,
          parcelId: parcel.id,
          kind: 'park_lawn',
          bounds: midGarden,
          baseZ: GROUND_ELEVATION_Z,
        });
        parkTreeSeq += 1;
        trees.push({
          id: `tree_yard_${parkTreeSeq}`,
          zoneId: zId,
          gx: (midGarden.minX + midGarden.maxX) * 0.5,
          gy: midGarden.minY + 2.2,
          baseZ: GROUND_ELEVATION_Z,
          trunkRadiusTiles: 0.22,
          canopyRadiusTiles: 0.96,
          heightZ: 48,
          kind: 'courtyard_birch',
          depthBucket: bucket,
        });
        parkTreeSeq += 1;
        trees.push({
          id: `tree_yard_${parkTreeSeq}`,
          zoneId: zId,
          gx: (midGarden.minX + midGarden.maxX) * 0.5,
          gy: midGarden.maxY - 2.2,
          baseZ: GROUND_ELEVATION_Z,
          trunkRadiusTiles: 0.22,
          canopyRadiusTiles: 0.98,
          heightZ: 50,
          kind: 'park_oak',
          depthBucket: bucket,
        });
      }
      continue;
    }

    // 6. SW Block (col=1, row=3) & SE Block (col=3, row=3): Low 2-story foreground corner blocks
    if ((col === 1 || col === 3) && row === 3) {
      const isSW = col === 1;
      addBuilding(parcel, {
        gx: isSW ? ib.maxX - 4.9 : ib.minX + 0.35,
        gy: ib.minY + 0.4,
        w: 4.5,
        h: 4.0,
        floors: 2,
        archetype: isSW ? 'garden_cottage' : 'corner_shophouse',
        roofStyle: isSW ? 'pitched_gable_x' : 'flat_parapet',
        palette: isSW ? PAL_SAGE_STUCCO : PAL_WARM_OCHRE_CAFE,
        entranceSide: 'N',
        hasGroundShopfront: !isSW,
      });
      addBuilding(parcel, {
        gx: isSW ? ib.minX + 0.35 : ib.maxX - 4.85,
        gy: ib.minY + 0.5,
        w: 4.4,
        h: 3.9,
        floors: 2,
        archetype: 'gable_townhouse',
        roofStyle: 'pitched_gable_x',
        palette: isSW ? PAL_CREAM_WALKUP : PAL_SANDSTONE_DUPLEX,
        entranceSide: 'N',
      });
      addBuilding(parcel, {
        gx: ib.minX + 0.55,
        gy: ib.maxY - 4.1,
        w: 4.8,
        h: 3.7,
        floors: 2,
        archetype: 'courtyard_duplex',
        roofStyle: 'terrace_garden',
        palette: isSW ? PAL_TERRACOTTA_BRICK : PAL_SLATE_BLUE_COTTAGE,
        entranceSide: 'S',
      });
      const garden: WorldRect = {
        minX: ib.minX + 6.1,
        maxX: ib.maxX - 0.5,
        minY: ib.maxY - 4.3,
        maxY: ib.maxY - 0.45,
      };
      if (garden.maxX - garden.minX > 2.0 && garden.maxY - garden.minY > 2.0) {
        const zId = `pz_yard_${parcel.id}`;
        plantingZones.push({
          id: zId,
          parcelId: parcel.id,
          kind: 'courtyard_garden',
          bounds: garden,
          baseZ: GROUND_ELEVATION_Z,
        });
        parkTreeSeq += 1;
        trees.push({
          id: `tree_yard_${parkTreeSeq}`,
          zoneId: zId,
          gx: (garden.minX + garden.maxX) * 0.5,
          gy: (garden.minY + garden.maxY) * 0.5,
          baseZ: GROUND_ELEVATION_Z,
          trunkRadiusTiles: 0.22,
          canopyRadiusTiles: 0.98,
          heightZ: 48,
          kind: 'park_oak',
          depthBucket: bucket,
        });
      }
      continue;
    }

    // -----------------------------------------------------------------------
    // C. OUTER RING RESIDENTIAL BLOCKS (Frame expanded neighborhood cleanly)
    // -----------------------------------------------------------------------
    const seed = (col * 7 + row * 13) % palettes.length;
    const palA = palettes[seed]!;
    const palB = palettes[(seed + 2) % palettes.length]!;

    // Choose entrance side facing the nearest inner street so every building connects cleanly to a sidewalk
    const primarySide: 'N' | 'S' | 'E' | 'W' =
      row === 0 ? 'S' : row === 4 ? 'N' : col === 0 ? 'E' : 'W';

    if (pw >= 9.0 && ph >= 8.5) {
      const bw = Math.min(4.6, (iw - 1.2) * 0.5);
      const bh = Math.min(4.1, (ih - 1.2) * 0.5);
      const bx1 = primarySide === 'E' ? ib.maxX - bw - 0.2 : ib.minX + 0.25;
      const by1 = primarySide === 'S' ? ib.maxY - bh - 0.2 : ib.minY + 0.25;

      addBuilding(parcel, {
        gx: bx1,
        gy: by1,
        w: bw,
        h: bh,
        floors: bucket === 'front_apt' ? 2 : 2 + ((col + row) % 2),
        archetype: (col + row) % 2 === 0 ? 'walkup_apartment' : 'gable_townhouse',
        roofStyle: (col + row) % 2 === 0 ? 'flat_parapet' : 'pitched_gable_x',
        palette: palA,
        entranceSide: primarySide,
        hasBalconies: (col + row) % 2 === 0,
      });

      // Second building spaced cleanly across the parcel
      const bx2 =
        primarySide === 'N' || primarySide === 'S'
          ? ib.maxX - bw - 0.25
          : bx1;
      const by2 =
        primarySide === 'E' || primarySide === 'W'
          ? ib.maxY - bh - 0.25
          : by1;

      if (Math.hypot(bx2 - bx1, by2 - by1) > bw + 0.6) {
        addBuilding(parcel, {
          gx: bx2,
          gy: by2,
          w: bw,
          h: bh,
          floors: bucket === 'front_apt' ? 2 : 2 + ((col + row + 1) % 2),
          archetype: (col + row) % 2 === 0 ? 'gable_townhouse' : 'courtyard_duplex',
          roofStyle: (col + row) % 2 === 0 ? 'pitched_gable_y' : 'terrace_garden',
          palette: palB,
          entranceSide: primarySide,
        });
      }

      // Rear green strip behind outer buildings
      const yardRect: WorldRect =
        primarySide === 'S'
          ? { minX: ib.minX + 0.5, maxX: ib.maxX - 0.5, minY: ib.minY + 0.4, maxY: by1 - 0.7 }
          : primarySide === 'N'
          ? { minX: ib.minX + 0.5, maxX: ib.maxX - 0.5, minY: by1 + bh + 0.7, maxY: ib.maxY - 0.4 }
          : primarySide === 'E'
          ? { minX: ib.minX + 0.4, maxX: bx1 - 0.7, minY: ib.minY + 0.5, maxY: ib.maxY - 0.5 }
          : { minX: bx1 + bw + 0.7, maxX: ib.maxX - 0.4, minY: ib.minY + 0.5, maxY: ib.maxY - 0.5 };

      if (yardRect.maxX - yardRect.minX > 1.8 && yardRect.maxY - yardRect.minY > 1.8) {
        const zId = `pz_outer_${parcel.id}`;
        plantingZones.push({
          id: zId,
          parcelId: parcel.id,
          kind: 'courtyard_garden',
          bounds: yardRect,
          baseZ: GROUND_ELEVATION_Z,
        });
        parkTreeSeq += 1;
        trees.push({
          id: `tree_outer_${parkTreeSeq}`,
          zoneId: zId,
          gx: (yardRect.minX + yardRect.maxX) * 0.5,
          gy: (yardRect.minY + yardRect.maxY) * 0.5,
          baseZ: GROUND_ELEVATION_Z,
          trunkRadiusTiles: 0.22,
          canopyRadiusTiles: 1.0,
          heightZ: 50,
          kind: parkTreeSeq % 2 === 0 ? 'park_oak' : 'courtyard_birch',
          depthBucket: bucket,
        });
      }
    }
  }

  // STEP 5: SIDEWALK WALKABLE ZONES, CROSSWALKS, CURB VERGE PLANTING STRIPS, STREET TREES & STREETLIGHTS
  // Collect all building walkways + player walkway so no verge tree or lamp EVER blocks an entrance!
  const allWalkways: WorldRect[] = [
    playerBuildingEntrance.walkway,
    ...buildings.map((b) => b.entrance.walkway),
  ];

  // Register sidewalk walkable strips along every road segment between intersections
  for (const rx of roadsX) {
    walkableZones.push(
      {
        id: `sw_${rx.id}_w`,
        kind: 'sidewalk',
        bounds: { minX: rx.sidewalkMin, maxX: rx.asphaltMin, minY: worldBounds.minY, maxY: worldBounds.maxY },
        elevationZ: GROUND_ELEVATION_Z,
      },
      {
        id: `sw_${rx.id}_e`,
        kind: 'sidewalk',
        bounds: { minX: rx.asphaltMax, maxX: rx.sidewalkMax, minY: worldBounds.minY, maxY: worldBounds.maxY },
        elevationZ: GROUND_ELEVATION_Z,
      }
    );
  }
  for (const ry of roadsY) {
    walkableZones.push(
      {
        id: `sw_${ry.id}_n`,
        kind: 'sidewalk',
        bounds: { minX: worldBounds.minX, maxX: worldBounds.maxX, minY: ry.sidewalkMin, maxY: ry.asphaltMin },
        elevationZ: GROUND_ELEVATION_Z,
      },
      {
        id: `sw_${ry.id}_s`,
        kind: 'sidewalk',
        bounds: { minX: worldBounds.minX, maxX: worldBounds.maxX, minY: ry.asphaltMax, maxY: ry.sidewalkMax },
        elevationZ: GROUND_ELEVATION_Z,
      }
    );
  }

  // Register crosswalk walkable bands on all 4 sides of each intersection
  for (const ix of intersections) {
    walkableZones.push(
      { id: `cw_${ix.id}_n`, kind: 'crosswalk', bounds: { minX: ix.minX, maxX: ix.maxX, minY: ix.minY - 0.95, maxY: ix.minY }, elevationZ: GROUND_ELEVATION_Z },
      { id: `cw_${ix.id}_s`, kind: 'crosswalk', bounds: { minX: ix.minX, maxX: ix.maxX, minY: ix.maxY, maxY: ix.maxY + 0.95 }, elevationZ: GROUND_ELEVATION_Z },
      { id: `cw_${ix.id}_w`, kind: 'crosswalk', bounds: { minX: ix.minX - 0.95, maxX: ix.minX, minY: ix.minY, maxY: ix.maxY }, elevationZ: GROUND_ELEVATION_Z },
      { id: `cw_${ix.id}_e`, kind: 'crosswalk', bounds: { minX: ix.maxX, maxX: ix.maxX + 0.95, minY: ix.minY, maxY: ix.maxY }, elevationZ: GROUND_ELEVATION_Z }
    );
  }

  // Helper: check if a candidate sidewalk verge tree/lamp point is strictly clear of all roads, intersections, buildings & walkways
  const isClearForVergeItem = (gx: number, gy: number, pad = 0.55): boolean => {
    const ptRect: WorldRect = { minX: gx - pad, maxX: gx + pad, minY: gy - pad, maxY: gy + pad };
    for (const rx of roadsX) {
      if (gx + 0.12 > rx.asphaltMin && gx - 0.12 < rx.asphaltMax) return false;
    }
    for (const ry of roadsY) {
      if (gy + 0.12 > ry.asphaltMin && gy - 0.12 < ry.asphaltMax) return false;
    }
    for (const ix of intersections) {
      if (rectsOverlap(ptRect, ix, 1.35)) return false;
    }
    if (rectsOverlap(ptRect, playerBuildingFootprint, 0.45)) return false;
    for (const b of buildings) {
      if (rectsOverlap(ptRect, { minX: b.gx, maxX: b.gx + b.w, minY: b.gy, maxY: b.gy + b.h }, 0.35)) {
        return false;
      }
    }
    for (const wk of allWalkways) {
      if (rectsOverlap(ptRect, wk, 0.35)) return false;
    }
    for (const tr of trees) {
      if (Math.hypot(tr.gx - gx, tr.gy - gy) < 2.1) return false;
    }
    return true;
  };

  // Place tidy planted tree-pit verges + street maple trees + warm cast-iron streetlights along the inner neighborhood sidewalks!
  let vergeSeq = 0;
  let streetTreeSeq = 0;

  // Along inner EW streets (Elm St N and Willow St S)
  for (const ry of [roadsY[1]!, roadsY[2]!]) {
    const vergeSides = [
      { minY: ry.asphaltMin - 0.52, maxY: ry.asphaltMin - 0.08, cy: ry.asphaltMin - 0.3 },
      { minY: ry.asphaltMax + 0.08, maxY: ry.asphaltMax + 0.52, cy: ry.asphaltMax + 0.3 },
    ];
    for (const vs of vergeSides) {
      for (let col = 1; col <= 3; col++) {
        const [segMinX, segMaxX] = xBands[col]!;
        const span = segMaxX - segMinX;
        const sampleFracs = [0.22, 0.52, 0.8];
        for (let fi = 0; fi < sampleFracs.length; fi++) {
          const tx = segMinX + span * sampleFracs[fi]!;
          const ty = vs.cy;
          if (!isClearForVergeItem(tx, ty, 0.55)) continue;
          const bucket = computeDepthBucket(tx - 0.3, ty - 0.3, ty + 0.3, playerParcelBounds);
          if (fi === 1) {
            // Place a warm neighborhood cast-iron streetlight midway along the block
            props.push({
              id: `prop_lamp_ew_${propSeq++}`,
              kind: 'streetlight',
              gx: tx - 0.14,
              gy: ty - 0.14,
              w: 0.28,
              h: 0.28,
              baseZ: GROUND_ELEVATION_Z,
              heightZ: 34,
              orientation: 'EW',
              colorA: '#334155',
              colorB: '#fef08a',
              depthBucket: bucket,
            });
          } else {
            // Place a square planted curb verge tree pit + tidy street maple tree
            vergeSeq += 1;
            const zoneId = `pz_verge_${vergeSeq}`;
            plantingZones.push({
              id: zoneId,
              parcelId: `verge_${ry.id}`,
              kind: 'sidewalk_verge',
              bounds: { minX: tx - 0.42, maxX: tx + 0.42, minY: vs.minY, maxY: vs.maxY },
              baseZ: GROUND_ELEVATION_Z,
            });
            streetTreeSeq += 1;
            trees.push({
              id: `tree_street_ew_${streetTreeSeq}`,
              zoneId,
              gx: tx,
              gy: ty,
              baseZ: GROUND_ELEVATION_Z,
              trunkRadiusTiles: 0.18,
              canopyRadiusTiles: 0.86,
              heightZ: 46,
              kind: 'street_maple',
              depthBucket: bucket,
            });
          }
        }
      }
    }
  }

  // Along inner NS streets (Maple St W and Cedar St E)
  for (const rx of [roadsX[1]!, roadsX[2]!]) {
    const vergeSides = [
      { minX: rx.asphaltMin - 0.52, maxX: rx.asphaltMin - 0.08, cx: rx.asphaltMin - 0.3 },
      { minX: rx.asphaltMax + 0.08, maxX: rx.asphaltMax + 0.52, cx: rx.asphaltMax + 0.3 },
    ];
    for (const vs of vergeSides) {
      for (let row = 1; row <= 3; row++) {
        const [segMinY, segMaxY] = yBands[row]!;
        const span = segMaxY - segMinY;
        const sampleFracs = [0.24, 0.54, 0.8];
        for (let fi = 0; fi < sampleFracs.length; fi++) {
          const tx = vs.cx;
          const ty = segMinY + span * sampleFracs[fi]!;
          if (!isClearForVergeItem(tx, ty, 0.55)) continue;
          const bucket = computeDepthBucket(tx - 0.3, ty - 0.3, ty + 0.3, playerParcelBounds);
          if (fi === 1) {
            props.push({
              id: `prop_lamp_ns_${propSeq++}`,
              kind: 'streetlight',
              gx: tx - 0.14,
              gy: ty - 0.14,
              w: 0.28,
              h: 0.28,
              baseZ: GROUND_ELEVATION_Z,
              heightZ: 34,
              orientation: 'NS',
              colorA: '#334155',
              colorB: '#fef08a',
              depthBucket: bucket,
            });
          } else {
            vergeSeq += 1;
            const zoneId = `pz_verge_${vergeSeq}`;
            plantingZones.push({
              id: zoneId,
              parcelId: `verge_${rx.id}`,
              kind: 'sidewalk_verge',
              bounds: { minX: vs.minX, maxX: vs.maxX, minY: ty - 0.42, maxY: ty + 0.42 },
              baseZ: GROUND_ELEVATION_Z,
            });
            streetTreeSeq += 1;
            trees.push({
              id: `tree_street_ns_${streetTreeSeq}`,
              zoneId,
              gx: tx,
              gy: ty,
              baseZ: GROUND_ELEVATION_Z,
              trunkRadiusTiles: 0.18,
              canopyRadiusTiles: 0.86,
              heightZ: 46,
              kind: 'street_maple',
              depthBucket: bucket,
            });
          }
        }
      }
    }
  }

  // Active street travel lanes remain 100% clear for two-way moving vehicle traffic;
  // parked resident cars and the neighborhood delivery van occupy the designated West off-street parking bay.

  // STEP 6: UNIFIED COLLISION GEOMETRY DERIVED FROM THE EXACT SAME ENTITIES
  const collisionBoxes: NeighborhoodCollisionBox[] = [
    {
      id: 'col_player_apartment',
      sourceKind: 'player_apartment',
      bounds: playerBuildingFootprint,
      baseZ: GROUND_ELEVATION_Z,
      topZ: anchorElevationZ,
    },
    ...buildings.map((b) => ({
      id: `col_${b.id}`,
      sourceKind: 'building' as const,
      bounds: { minX: b.gx, maxX: b.gx + b.w, minY: b.gy, maxY: b.gy + b.h },
      baseZ: b.baseZ,
      topZ: b.topZ,
    })),
    ...trees.map((t) => ({
      id: `col_${t.id}`,
      sourceKind: 'tree_trunk' as const,
      bounds: {
        minX: t.gx - t.trunkRadiusTiles,
        maxX: t.gx + t.trunkRadiusTiles,
        minY: t.gy - t.trunkRadiusTiles,
        maxY: t.gy + t.trunkRadiusTiles,
      },
      baseZ: t.baseZ,
      topZ: t.baseZ + t.heightZ,
    })),
    ...props.map((p) => ({
      id: `col_${p.id}`,
      sourceKind: 'prop' as const,
      bounds: { minX: p.gx, maxX: p.gx + p.w, minY: p.gy, maxY: p.gy + p.h },
      baseZ: p.baseZ,
      topZ: p.baseZ + p.heightZ,
    })),
  ];

  const layout: PhysicalNeighborhoodLayout = {
    roomW,
    roomH,
    isHighRiseStage,
    anchorElevationZ,
    worldBounds,
    legacyPopulatedBounds,
    playerBuildingFootprint,
    playerBuildingEntrance,
    playerParcelBounds,
    roadsX,
    roadsY,
    intersections,
    parcels,
    buildings,
    plantingZones,
    trees,
    props,
    parkingBays,
    walkableZones,
    fences,
    collisionBoxes,
  };

  layoutCache.set(cacheKey, layout);
  return layout;
}

/**
 * Automated spatial, grounding, walkability, and collision integrity validator
 * for Physical Space's outdoor neighborhood.
 */
export function validatePhysicalNeighborhoodLayout(
  roomW = 6,
  roomH = 5,
  isHighRiseStage = false
): PhysicalNeighborhoodValidationResult {
  const layout = getPhysicalNeighborhoodLayout(roomW, roomH, isHighRiseStage);
  const errors: string[] = [];

  const parcelById = new Map(layout.parcels.map((p) => [p.id, p]));
  const zoneById = new Map(layout.plantingZones.map((z) => [z.id, z]));

  // 1. Validate roads & intersections connectivity
  if (layout.roadsX.length < 4 || layout.roadsY.length < 4) {
    errors.push(`Expected at least 4 NS and 4 EW streets, got ${layout.roadsX.length}x${layout.roadsY.length}`);
  }
  if (layout.intersections.length !== layout.roadsX.length * layout.roadsY.length) {
    errors.push('Road network intersections are incomplete.');
  }

  // 2. Validate every building: grounded at Z=0, inside parcel, zero road/sidewalk overlap, zero overlap with other buildings or player building, foreground height < Floor 4
  let foregroundMaxTopZ = 0;
  for (let i = 0; i < layout.buildings.length; i++) {
    const b = layout.buildings[i]!;
    const bRect: WorldRect = { minX: b.gx, maxX: b.gx + b.w, minY: b.gy, maxY: b.gy + b.h };
    if (b.baseZ !== GROUND_ELEVATION_Z) {
      errors.push(`Building ${b.id} is not grounded at Z=0 (baseZ=${b.baseZ})`);
    }
    const parcel = parcelById.get(b.parcelId);
    if (!parcel) {
      errors.push(`Building ${b.id} references unknown parcel ${b.parcelId}`);
    } else if (!rectInsideRect(bRect, parcel.bounds, 0.01)) {
      errors.push(`Building ${b.id} extends outside parcel ${parcel.id}`);
    }

    // Must not touch any road sidewalk or asphalt
    for (const rx of layout.roadsX) {
      if (bRect.minX < rx.sidewalkMax - 0.001 && bRect.maxX > rx.sidewalkMin + 0.001) {
        errors.push(`Building ${b.id} overlaps NS road/sidewalk ${rx.id}`);
      }
    }
    for (const ry of layout.roadsY) {
      if (bRect.minY < ry.sidewalkMax - 0.001 && bRect.maxY > ry.sidewalkMin + 0.001) {
        errors.push(`Building ${b.id} overlaps EW road/sidewalk ${ry.id}`);
      }
    }

    // Must not overlap player apartment building
    if (rectsOverlap(bRect, layout.playerBuildingFootprint, 0.1)) {
      errors.push(`Building ${b.id} overlaps player apartment footprint`);
    }

    // Must not overlap another building
    for (let j = i + 1; j < layout.buildings.length; j++) {
      const other = layout.buildings[j]!;
      const oRect: WorldRect = { minX: other.gx, maxX: other.gx + other.w, minY: other.gy, maxY: other.gy + other.h };
      if (rectsOverlap(bRect, oRect, 0.05)) {
        errors.push(`Buildings ${b.id} and ${other.id} overlap`);
      }
    }

    // Foreground height cap so player's Floor-4 apartment interior is NEVER occluded
    if (b.depthBucket === 'front_apt') {
      foregroundMaxTopZ = Math.max(foregroundMaxTopZ, b.topZ);
      if (b.topZ >= layout.anchorElevationZ) {
        errors.push(`Foreground building ${b.id} (topZ=${b.topZ}) reaches or exceeds apartment Floor 4 (${layout.anchorElevationZ})`);
      }
    }
  }

  // 3. Validate every tree: grounded at Z=0, inside valid planting zone, zero road/intersection/building/entrance overlap
  const allWalkways: WorldRect[] = [
    layout.playerBuildingEntrance.walkway,
    ...layout.buildings.map((b) => b.entrance.walkway),
  ];
  for (const tr of layout.trees) {
    if (tr.baseZ !== GROUND_ELEVATION_Z) {
      errors.push(`Tree ${tr.id} is not grounded at Z=0`);
    }
    const zone = zoneById.get(tr.zoneId);
    if (!zone) {
      errors.push(`Tree ${tr.id} references unknown planting zone ${tr.zoneId}`);
    } else if (!pointInRect(tr.gx, tr.gy, zone.bounds, -0.02)) {
      errors.push(`Tree ${tr.id} stands outside its planting zone ${zone.id}`);
    }

    // Never on road asphalt
    for (const rx of layout.roadsX) {
      if (tr.gx > rx.asphaltMin - 0.05 && tr.gx < rx.asphaltMax + 0.05) {
        errors.push(`Tree ${tr.id} is placed on NS road asphalt ${rx.id}`);
      }
    }
    for (const ry of layout.roadsY) {
      if (tr.gy > ry.asphaltMin - 0.05 && tr.gy < ry.asphaltMax + 0.05) {
        errors.push(`Tree ${tr.id} is placed on EW road asphalt ${ry.id}`);
      }
    }

    // Never in intersections
    for (const ix of layout.intersections) {
      if (pointInRect(tr.gx, tr.gy, ix, -0.6)) {
        errors.push(`Tree ${tr.id} encroaches on intersection ${ix.id}`);
      }
    }

    // Never inside building footprint or player apartment
    if (pointInRect(tr.gx, tr.gy, layout.playerBuildingFootprint, -0.2)) {
      errors.push(`Tree ${tr.id} overlaps player apartment footprint`);
    }
    for (const b of layout.buildings) {
      const bRect: WorldRect = { minX: b.gx, maxX: b.gx + b.w, minY: b.gy, maxY: b.gy + b.h };
      if (pointInRect(tr.gx, tr.gy, bRect, -0.15)) {
        errors.push(`Tree ${tr.id} overlaps building ${b.id}`);
      }
    }

    // Never blocking building walkways or entrances
    for (const wk of allWalkways) {
      if (pointInRect(tr.gx, tr.gy, wk, -0.15)) {
        errors.push(`Tree ${tr.id} blocks building entrance walkway`);
      }
    }
  }

  // 4. Validate every prop is grounded at Z = 0 and never inside a building or intersection
  for (const p of layout.props) {
    if (p.baseZ !== GROUND_ELEVATION_Z) {
      errors.push(`Prop ${p.id} is not grounded at Z=0`);
    }
    const pRect: WorldRect = { minX: p.gx, maxX: p.gx + p.w, minY: p.gy, maxY: p.gy + p.h };
    for (const ix of layout.intersections) {
      if (rectsOverlap(pRect, ix, 0.25)) {
        errors.push(`Prop ${p.id} overlaps intersection ${ix.id}`);
      }
    }
    if (rectsOverlap(pRect, layout.playerBuildingFootprint, 0.02)) {
      errors.push(`Prop ${p.id} overlaps player apartment footprint`);
    }
    for (const b of layout.buildings) {
      const bRect: WorldRect = { minX: b.gx, maxX: b.gx + b.w, minY: b.gy, maxY: b.gy + b.h };
      if (rectsOverlap(pRect, bRect, 0.01)) {
        errors.push(`Prop ${p.id} overlaps building ${b.id}`);
      }
    }
  }

  const worldWidthTiles = layout.worldBounds.maxX - layout.worldBounds.minX;
  const worldHeightTiles = layout.worldBounds.maxY - layout.worldBounds.minY;
  const worldAreaSqTiles = worldWidthTiles * worldHeightTiles;
  const legacyW = layout.legacyPopulatedBounds.maxX - layout.legacyPopulatedBounds.minX;
  const legacyH = layout.legacyPopulatedBounds.maxY - layout.legacyPopulatedBounds.minY;
  const legacyAreaSqTiles = legacyW * legacyH;

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      worldWidthTiles: Number(worldWidthTiles.toFixed(1)),
      worldHeightTiles: Number(worldHeightTiles.toFixed(1)),
      worldAreaSqTiles: Math.round(worldAreaSqTiles),
      legacyAreaSqTiles: Math.round(legacyAreaSqTiles),
      areaExpansionFactor: Number((worldAreaSqTiles / legacyAreaSqTiles).toFixed(2)),
      roadCount: layout.roadsX.length + layout.roadsY.length,
      intersectionCount: layout.intersections.length,
      parcelCount: layout.parcels.length,
      buildingCount: layout.buildings.length,
      parkCount: layout.parcels.filter((p) => p.kind === 'pocket_park').length,
      plantingZoneCount: layout.plantingZones.length,
      treeCount: layout.trees.length,
      propCount: layout.props.length,
      walkableZoneCount: layout.walkableZones.length,
      collisionBoxCount: layout.collisionBoxes.length,
      foregroundMaxTopZ,
      apartmentElevationZ: layout.anchorElevationZ,
    },
  };
}
