import {
  GROUND_ELEVATION_Z,
  OFFICE_ELEVATION_Z,
  STANDARD_FLOOR_HEIGHT_PX,
  floorsToWorldZ,
} from './worldElevation';

export interface WorldRect {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface UrbanRoadAxis {
  id: string;
  orientation: 'NS' | 'EW';
  kind: 'avenue' | 'street';
  name: string;
  asphaltMin: number;
  asphaltMax: number;
  sidewalkMin: number;
  sidewalkMax: number;
}

export interface UrbanIntersection {
  id: string;
  roadXId: string;
  roadYId: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  hasCrosswalk: boolean;
}

export type UrbanParcelKind = 'hq_tower_parcel' | 'building_parcel' | 'pocket_park' | 'urban_plaza';

export interface UrbanParcel {
  id: string;
  blockCol: number;
  blockRow: number;
  kind: UrbanParcelKind;
  bounds: WorldRect;
  /** Inner buildable/usable footprint strictly inside sidewalk/curb setback */
  innerBounds: WorldRect;
  groundElevationZ: number;
}

export type BuildingArchetype =
  | 'corporate_glass_tower'
  | 'stepped_art_deco'
  | 'podium_tower'
  | 'masonry_midrise'
  | 'residential_terrace'
  | 'slender_landmark';

export type BuildingRooftopType =
  | 'mechanical_penthouse'
  | 'rooftop_garden'
  | 'helipad'
  | 'atrium_skylight'
  | 'twin_spire'
  | 'cooling_plant';

export interface BuildingMaterialPalette {
  name: string;
  roof: string;
  sw: string;
  se: string;
  podiumSw: string;
  podiumSe: string;
  podiumTop: string;
  glassSw: string;
  glassSe: string;
  mullion: string;
  stroke: string;
}

export interface UrbanBuilding {
  id: string;
  parcelId: string;
  gx: number;
  gy: number;
  w: number;
  h: number;
  /** Strictly grounded at Z = 0 (street/parcel elevation) */
  baseZ: number;
  /** Explicit architectural floor count */
  floors: number;
  /** Ground-floor commercial / lobby podium stories (2..4) */
  podiumFloors: number;
  /** Exact world-space height in world-Z pixels (floors * STANDARD_FLOOR_HEIGHT_PX) */
  heightZ: number;
  /** Exact world-space roof elevation (baseZ + heightZ) */
  topZ: number;
  archetype: BuildingArchetype;
  rooftopType: BuildingRooftopType;
  palette: BuildingMaterialPalette;
  entranceSide: 'S' | 'E' | 'W' | 'N';
  distanceLayer: 'near' | 'mid' | 'far';
  /** Determines whether building is depth-sorted behind or in front of the central HQ tower shaft */
  depthBucket: 'behind_hq' | 'front_hq';
}

export interface UrbanPlantingZone {
  id: string;
  parcelId: string;
  kind: 'park_lawn' | 'sidewalk_strip' | 'plaza_bed';
  bounds: WorldRect;
  baseZ: number;
}

export interface UrbanTree {
  id: string;
  zoneId: string;
  gx: number;
  gy: number;
  baseZ: number;
  canopyRadiusTiles: number;
  heightZ: number;
  kind: 'street_tree' | 'park_oak' | 'plaza_cypress';
}

export interface UrbanLayoutValidationResult {
  valid: boolean;
  errors: string[];
  stats: {
    roadCount: number;
    intersectionCount: number;
    parcelCount: number;
    buildingCount: number;
    parkCount: number;
    treeCount: number;
    minFloors: number;
    maxFloors: number;
    nearMaxTopZ: number;
    officeElevationZ: number;
  };
}

/**
 * Expanded Metropolitan World Extent (140 x 138 world tiles centered around the 32x32 Floor-42 HQ Tower).
 */
export const URBAN_WORLD_BOUNDS: WorldRect = {
  minX: -54,
  minY: -54,
  maxX: 86,
  maxY: 84,
};

/**
 * STEP 1: CONNECTED URBAN ROAD NETWORK (DEFINED FIRST — BEFORE BLOCKS, PARCELS, BUILDINGS, OR TREES)
 *
 * Narrow urban street proportions viewed from Floor 42:
 *  - Avenues bordering the HQ Tower block: 2.4-tile asphalt roadbed + 0.8-tile raised concrete sidewalks each side
 *  - Secondary downtown streets: 1.8-tile asphalt roadbed + 0.7-tile raised concrete sidewalks each side
 */
export const URBAN_ROAD_AXES_X: UrbanRoadAxis[] = [
  { id: 'road_ns_w2', orientation: 'NS', kind: 'street', name: 'West 2nd St', asphaltMin: -38.4, asphaltMax: -36.6, sidewalkMin: -39.1, sidewalkMax: -35.9 },
  { id: 'road_ns_w1', orientation: 'NS', kind: 'street', name: 'West 1st St', asphaltMin: -21.4, asphaltMax: -19.6, sidewalkMin: -22.1, sidewalkMax: -18.9 },
  { id: 'road_ns_hq_w', orientation: 'NS', kind: 'avenue', name: 'Innovation Ave W', asphaltMin: -6.7, asphaltMax: -4.3, sidewalkMin: -7.5, sidewalkMax: -3.5 },
  { id: 'road_ns_hq_e', orientation: 'NS', kind: 'avenue', name: 'Skyline Ave E', asphaltMin: 38.3, asphaltMax: 40.7, sidewalkMin: 37.5, sidewalkMax: 41.5 },
  { id: 'road_ns_e1', orientation: 'NS', kind: 'street', name: 'East 1st St', asphaltMin: 54.6, asphaltMax: 56.4, sidewalkMin: 53.9, sidewalkMax: 57.1 },
  { id: 'road_ns_e2', orientation: 'NS', kind: 'street', name: 'East 2nd St', asphaltMin: 70.6, asphaltMax: 72.4, sidewalkMin: 69.9, sidewalkMax: 73.1 },
];

export const URBAN_ROAD_AXES_Y: UrbanRoadAxis[] = [
  { id: 'road_ew_n2', orientation: 'EW', kind: 'street', name: 'North 2nd St', asphaltMin: -38.4, asphaltMax: -36.6, sidewalkMin: -39.1, sidewalkMax: -35.9 },
  { id: 'road_ew_n1', orientation: 'EW', kind: 'street', name: 'North 1st St', asphaltMin: -21.4, asphaltMax: -19.6, sidewalkMin: -22.1, sidewalkMax: -18.9 },
  { id: 'road_ew_hq_n', orientation: 'EW', kind: 'avenue', name: 'Founders Blvd N', asphaltMin: -6.7, asphaltMax: -4.3, sidewalkMin: -7.5, sidewalkMax: -3.5 },
  { id: 'road_ew_hq_s', orientation: 'EW', kind: 'avenue', name: 'Tech Plaza Blvd S', asphaltMin: 39.3, asphaltMax: 41.7, sidewalkMin: 38.5, sidewalkMax: 42.5 },
  { id: 'road_ew_s1', orientation: 'EW', kind: 'street', name: 'South 1st St', asphaltMin: 55.6, asphaltMax: 57.4, sidewalkMin: 54.9, sidewalkMax: 58.1 },
  { id: 'road_ew_s2', orientation: 'EW', kind: 'street', name: 'South 2nd St', asphaltMin: 71.6, asphaltMax: 73.4, sidewalkMin: 70.9, sidewalkMax: 74.1 },
];

export const URBAN_INTERSECTIONS: UrbanIntersection[] = (() => {
  const list: UrbanIntersection[] = [];
  for (const rx of URBAN_ROAD_AXES_X) {
    for (const ry of URBAN_ROAD_AXES_Y) {
      list.push({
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
  return list;
})();

/**
 * Curated architectural material palettes inspired by real downtown commercial & mixed-use towers
 * (granite retail podiums, curtain-wall glass, warm limestone, terracotta masonry, bronze-tinted towers).
 */
const MAT_CURTAIN_SKY: BuildingMaterialPalette = {
  name: 'curtain_sky',
  roof: '#c6d4e0',
  sw: '#7fa4c2',
  se: '#5d81a1',
  podiumSw: '#b8b2a6',
  podiumSe: '#948e82',
  podiumTop: '#cdc8be',
  glassSw: 'rgba(210, 234, 250, 0.45)',
  glassSe: 'rgba(176, 208, 232, 0.36)',
  mullion: 'rgba(42, 58, 76, 0.34)',
  stroke: 'rgba(30, 41, 59, 0.38)',
};

const MAT_CURTAIN_EMERALD: BuildingMaterialPalette = {
  name: 'curtain_emerald',
  roof: '#bcced4',
  sw: '#6d99a5',
  se: '#4e7985',
  podiumSw: '#a6acb4',
  podiumSe: '#828a94',
  podiumTop: '#c2c8d0',
  glassSw: 'rgba(198, 236, 240, 0.42)',
  glassSe: 'rgba(156, 204, 212, 0.34)',
  mullion: 'rgba(28, 52, 62, 0.35)',
  stroke: 'rgba(26, 46, 56, 0.38)',
};

const MAT_LIMESTONE_WARM: BuildingMaterialPalette = {
  name: 'limestone_warm',
  roof: '#dad3c5',
  sw: '#c8bcab',
  se: '#a69987',
  podiumSw: '#a89c8c',
  podiumSe: '#887c6d',
  podiumTop: '#d2c8b8',
  glassSw: 'rgba(72, 98, 122, 0.68)',
  glassSe: 'rgba(52, 74, 96, 0.72)',
  mullion: 'rgba(82, 72, 60, 0.36)',
  stroke: 'rgba(66, 58, 48, 0.38)',
};

const MAT_BRICK_TERRACOTTA: BuildingMaterialPalette = {
  name: 'brick_terracotta',
  roof: '#cfc9c0',
  sw: '#b8836c',
  se: '#966550',
  podiumSw: '#8b7f76',
  podiumSe: '#6c625b',
  podiumTop: '#bfb7ae',
  glassSw: 'rgba(62, 86, 108, 0.72)',
  glassSe: 'rgba(46, 66, 84, 0.76)',
  mullion: 'rgba(68, 46, 38, 0.38)',
  stroke: 'rgba(58, 40, 34, 0.40)',
};

const MAT_SLATE_GRAPHITE: BuildingMaterialPalette = {
  name: 'slate_graphite',
  roof: '#b8c3cf',
  sw: '#728499',
  se: '#55677c',
  podiumSw: '#969da6',
  podiumSe: '#767e88',
  podiumTop: '#b4bcc6',
  glassSw: 'rgba(186, 214, 238, 0.38)',
  glassSe: 'rgba(148, 178, 206, 0.30)',
  mullion: 'rgba(24, 34, 48, 0.38)',
  stroke: 'rgba(22, 32, 46, 0.40)',
};

const MAT_CHAMPAGNE_TOWER: BuildingMaterialPalette = {
  name: 'champagne_tower',
  roof: '#d4d0c7',
  sw: '#b4afa4',
  se: '#918c81',
  podiumSw: '#9c9286',
  podiumSe: '#7d746a',
  podiumTop: '#c4bcb0',
  glassSw: 'rgba(154, 188, 212, 0.52)',
  glassSe: 'rgba(116, 152, 178, 0.48)',
  mullion: 'rgba(64, 60, 54, 0.34)',
  stroke: 'rgba(54, 50, 46, 0.36)',
};

const MAT_FAR_SKYLINE: BuildingMaterialPalette = {
  name: 'far_skyline',
  roof: '#bccdde',
  sw: '#92adc6',
  se: '#7693b0',
  podiumSw: '#95a8bc',
  podiumSe: '#7d92a8',
  podiumTop: '#aec0d2',
  glassSw: 'rgba(206, 228, 246, 0.28)',
  glassSe: 'rgba(178, 204, 228, 0.22)',
  mullion: 'rgba(64, 86, 110, 0.22)',
  stroke: 'rgba(64, 86, 110, 0.26)',
};

function rectOverlap(a: WorldRect, b: WorldRect, eps = 0.01): boolean {
  return (
    a.minX < b.maxX - eps &&
    a.maxX > b.minX + eps &&
    a.minY < b.maxY - eps &&
    a.maxY > b.minY + eps
  );
}

/**
 * Deterministic hash helper for rich, repeatable architectural variety across blocks.
 */
function blockHash(col: number, row: number, sub: number): number {
  const n = Math.sin(col * 127.1 + row * 311.7 + sub * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

interface BuiltUrbanMasterplan {
  parcels: UrbanParcel[];
  buildings: UrbanBuilding[];
  plantingZones: UrbanPlantingZone[];
  trees: UrbanTree[];
  hqTowerParcel: UrbanParcel;
}

/**
 * STEP 2–5: DERIVE CITY BLOCKS -> PARCELS -> GROUNDED BUILDINGS -> PLANTING ZONES & TREES
 * STRICTLY FROM THE CONNECTED ROAD NETWORK.
 */
function buildUrbanMasterplan(): BuiltUrbanMasterplan {
  const xSpans: Array<{ min: number; max: number }> = [];
  let prevX = URBAN_WORLD_BOUNDS.minX + 1.5;
  for (const rx of URBAN_ROAD_AXES_X) {
    xSpans.push({ min: prevX, max: rx.sidewalkMin });
    prevX = rx.sidewalkMax;
  }
  xSpans.push({ min: prevX, max: URBAN_WORLD_BOUNDS.maxX - 1.5 });

  const ySpans: Array<{ min: number; max: number }> = [];
  let prevY = URBAN_WORLD_BOUNDS.minY + 1.5;
  for (const ry of URBAN_ROAD_AXES_Y) {
    ySpans.push({ min: prevY, max: ry.sidewalkMin });
    prevY = ry.sidewalkMax;
  }
  ySpans.push({ min: prevY, max: URBAN_WORLD_BOUNDS.maxY - 1.5 });

  const parcels: UrbanParcel[] = [];
  const buildings: UrbanBuilding[] = [];
  const plantingZones: UrbanPlantingZone[] = [];
  const trees: UrbanTree[] = [];
  let hqTowerParcel!: UrbanParcel;

  // Dedicated Pocket Park coordinates (col, row, subIdx) for authentic green urban breathing room
  const parkKeys = new Set([
    '2,2,0',   // Near NW Civic Pocket Park (visible directly out the Floor-42 NW windows!)
    '3,2,1',   // Near North Center Green Square (directly across Founders Blvd from HQ!)
    '4,3,1',   // Near East Sky-Loggia Promenade Park (visible right from the East Sky Terrace!)
    '2,3,2',   // Near West Courtyard Park
    '3,4,1',   // Near South Plaza Park (across Tech Plaza Blvd from HQ Lobby!)
    '5,2,0',   // Mid NE District Park
    '1,3,0',   // Mid West District Park
  ]);

  const palettesNearMid = [
    MAT_LIMESTONE_WARM,
    MAT_CURTAIN_SKY,
    MAT_BRICK_TERRACOTTA,
    MAT_CURTAIN_EMERALD,
    MAT_CHAMPAGNE_TOWER,
    MAT_SLATE_GRAPHITE,
  ];
  const archetypes: BuildingArchetype[] = [
    'corporate_glass_tower',
    'stepped_art_deco',
    'podium_tower',
    'masonry_midrise',
    'residential_terrace',
    'slender_landmark',
  ];
  const rooftops: BuildingRooftopType[] = [
    'mechanical_penthouse',
    'rooftop_garden',
    'atrium_skylight',
    'cooling_plant',
    'helipad',
    'twin_spire',
  ];

  // Iterate all city blocks mathematically bounded by sidewalk edges
  for (let row = 0; row < ySpans.length; row++) {
    for (let col = 0; col < xSpans.length; col++) {
      const bx = xSpans[col]!;
      const by = ySpans[row]!;

      // Central Block [col=3, row=3] is the canonical HQ Tower Parcel (Z = 0 ground plaza)
      if (col === 3 && row === 3) {
        hqTowerParcel = {
          id: 'parcel_hq_tower',
          blockCol: col,
          blockRow: row,
          kind: 'hq_tower_parcel',
          bounds: { minX: bx.min, minY: by.min, maxX: bx.max, maxY: by.max },
          innerBounds: { minX: bx.min + 1.0, minY: by.min + 1.0, maxX: bx.max - 1.0, maxY: by.max - 1.0 },
          groundElevationZ: GROUND_ELEVATION_Z,
        };
        parcels.push(hqTowerParcel);

        // Ground-level landscaped plaza beds & street trees framing the HQ Tower base at Z = 0
        const hqBeds: Array<{ id: string; b: WorldRect; count: number; axis: 'x' | 'y' }> = [
          { id: 'hq_bed_south_w', b: { minX: -2.6, minY: 36.8, maxX: 9.0, maxY: 38.0 }, count: 3, axis: 'x' },
          { id: 'hq_bed_south_e', b: { minX: 23.0, minY: 36.8, maxX: 35.8, maxY: 38.0 }, count: 3, axis: 'x' },
          { id: 'hq_bed_east_n', b: { minX: 35.6, minY: -2.2, maxX: 36.8, maxY: 7.0 }, count: 2, axis: 'y' },
          { id: 'hq_bed_east_s', b: { minX: 35.6, minY: 25.0, maxX: 36.8, maxY: 35.8 }, count: 2, axis: 'y' },
        ];
        for (const hb of hqBeds) {
          plantingZones.push({
            id: hb.id,
            parcelId: hqTowerParcel.id,
            kind: 'plaza_bed',
            bounds: hb.b,
            baseZ: GROUND_ELEVATION_Z,
          });
          for (let k = 0; k < hb.count; k++) {
            const t = (k + 0.5) / hb.count;
            const tx = hb.axis === 'x' ? hb.b.minX + (hb.b.maxX - hb.b.minX) * t : (hb.b.minX + hb.b.maxX) * 0.5;
            const ty = hb.axis === 'y' ? hb.b.minY + (hb.b.maxY - hb.b.minY) * t : (hb.b.minY + hb.b.maxY) * 0.5;
            trees.push({
              id: `tree_${hb.id}_${k}`,
              zoneId: hb.id,
              gx: tx,
              gy: ty,
              baseZ: GROUND_ELEVATION_Z,
              canopyRadiusTiles: 0.65,
              heightZ: 18,
              kind: 'plaza_cypress',
            });
          }
        }
        continue;
      }

      // Subdivide wide blocks (column 3 or row 3) into 3 crisp urban parcels separated by 1.4-tile pedestrian paseos
      const subRects: WorldRect[] = [];
      const blockW = bx.max - bx.min;
      const blockH = by.max - by.min;
      const paseoGap = 1.4;

      if (blockW > 24 && blockH <= 20) {
        const subW = (blockW - paseoGap * 2) / 3;
        for (let s = 0; s < 3; s++) {
          const x0 = bx.min + s * (subW + paseoGap);
          subRects.push({ minX: x0, minY: by.min, maxX: x0 + subW, maxY: by.max });
        }
      } else if (blockH > 24 && blockW <= 20) {
        const subH = (blockH - paseoGap * 2) / 3;
        for (let s = 0; s < 3; s++) {
          const y0 = by.min + s * (subH + paseoGap);
          subRects.push({ minX: bx.min, minY: y0, maxX: bx.max, maxY: y0 + subH });
        }
      } else {
        subRects.push({ minX: bx.min, minY: by.min, maxX: bx.max, maxY: by.max });
      }

      // Compute distance tier relative to central HQ block (col=3, row=3)
      const distRing = Math.max(Math.abs(col - 3), Math.abs(row - 3));
      const distanceLayer: 'near' | 'mid' | 'far' =
        distRing <= 1 ? 'near' : distRing === 2 ? 'mid' : 'far';

      // Depth bucket relative to HQ Tower shaft:
      // Buildings strictly in front of HQ's south or east front faces occlude the lower HQ shaft cleanly
      const depthBucket: 'behind_hq' | 'front_hq' =
        row >= 4 || (col >= 4 && row >= 3) ? 'front_hq' : 'behind_hq';

      for (let s = 0; s < subRects.length; s++) {
        const r = subRects[s]!;
        const key = `${col},${row},${s}`;
        const h1 = blockHash(col, row, s + 1);
        const h2 = blockHash(col, row, s + 7);
        const h3 = blockHash(col, row, s + 19);

        const isPark = parkKeys.has(key);
        const parcelId = `parcel_c${col}_r${row}_s${s}`;
        const curbInset = 0.7;

        const parcel: UrbanParcel = {
          id: parcelId,
          blockCol: col,
          blockRow: row,
          kind: isPark ? 'pocket_park' : 'building_parcel',
          bounds: r,
          innerBounds: {
            minX: r.minX + curbInset,
            minY: r.minY + curbInset,
            maxX: r.maxX - curbInset,
            maxY: r.maxY - curbInset,
          },
          groundElevationZ: GROUND_ELEVATION_Z,
        };
        parcels.push(parcel);

        if (isPark) {
          // Dedicated landscaped pocket park with 4 lawn quadrants & clustered oak trees
          const pW = parcel.innerBounds.maxX - parcel.innerBounds.minX;
          const pH = parcel.innerBounds.maxY - parcel.innerBounds.minY;
          const cx = (parcel.innerBounds.minX + parcel.innerBounds.maxX) * 0.5;
          const cy = (parcel.innerBounds.minY + parcel.innerBounds.maxY) * 0.5;
          const pathHalf = 0.8;

          const quads: WorldRect[] = [
            { minX: parcel.innerBounds.minX + 0.3, minY: parcel.innerBounds.minY + 0.3, maxX: cx - pathHalf, maxY: cy - pathHalf },
            { minX: cx + pathHalf, minY: parcel.innerBounds.minY + 0.3, maxX: parcel.innerBounds.maxX - 0.3, maxY: cy - pathHalf },
            { minX: parcel.innerBounds.minX + 0.3, minY: cy + pathHalf, maxX: cx - pathHalf, maxY: parcel.innerBounds.maxY - 0.3 },
            { minX: cx + pathHalf, minY: cy + pathHalf, maxX: parcel.innerBounds.maxX - 0.3, maxY: parcel.innerBounds.maxY - 0.3 },
          ];
          quads.forEach((q, qi) => {
            if (q.maxX - q.minX < 1.2 || q.maxY - q.minY < 1.2) return;
            const zoneId = `${parcelId}_lawn_${qi}`;
            plantingZones.push({
              id: zoneId,
              parcelId,
              kind: 'park_lawn',
              bounds: q,
              baseZ: GROUND_ELEVATION_Z,
            });
            // Place 2–3 anchored park oak trees strictly inside each lawn quadrant
            const qCx = (q.minX + q.maxX) * 0.5;
            const qCy = (q.minY + q.maxY) * 0.5;
            const offsets =
              pW > 8 && pH > 8
                ? [
                    [-0.22, -0.18],
                    [0.22, 0.16],
                  ]
                : [[0, 0]];
            offsets.forEach(([ox, oy], ti) => {
              trees.push({
                id: `tree_${zoneId}_${ti}`,
                zoneId,
                gx: qCx + (q.maxX - q.minX) * ox,
                gy: qCy + (q.maxY - q.minY) * oy,
                baseZ: GROUND_ELEVATION_Z,
                canopyRadiusTiles: 0.72 + blockHash(col + qi, row + ti, s) * 0.25,
                heightZ: 20 + Math.round(blockHash(col, row + qi, ti) * 8),
                kind: 'park_oak',
              });
            });
          });
          continue;
        }

        // Building footprint inset cleanly inside parcel (leaving real sidewalk + plaza + planting apron!)
        const padX = 1.05 + h1 * 0.75;
        const padY = 1.05 + h2 * 0.75;
        const bw = Math.max(4.4, r.maxX - r.minX - padX * 2);
        const bh = Math.max(4.4, r.maxY - r.minY - padY * 2);
        const gx = r.minX + (r.maxX - r.minX - bw) * 0.5;
        const gy = r.minY + (r.maxY - r.minY - bh) * 0.5;

        // Authentic Floor-42 Elevation Distribution:
        //  - Near Ring (immediately around Floor 42 HQ): 10..24 floors (18..32 floors BELOW Floor 42!)
        //  - South Foreground: 9..20 floors (so they never obstruct the playable Floor 42 view!)
        //  - Mid Ring: 16..34 floors (mostly below Floor 42, 1-2 taller 32-36F neighbors)
        //  - Far Skyline: 24..49 floors (selected slender skyline landmarks reach/exceed Floor 42!)
        let floors: number;
        if (depthBucket === 'front_hq') {
          if (distanceLayer === 'near') {
            floors = Math.round(9 + h3 * 11); // 9..20 floors
          } else if (distanceLayer === 'mid') {
            floors = Math.round(12 + h3 * 12); // 12..24 floors
          } else {
            floors = Math.round(14 + h3 * 12); // 14..26 floors
          }
        } else if (distanceLayer === 'near') {
          floors = Math.round(11 + h3 * 13); // 11..24 floors (well below 42F!)
        } else if (distanceLayer === 'mid') {
          floors = Math.round(18 + h3 * 17); // 18..35 floors
        } else {
          // Far skyline — varied heights including a few iconic 44-49F distant spires
          floors = h3 > 0.72 ? Math.round(42 + (h3 - 0.72) * 28) : Math.round(24 + h3 * 18);
        }

        const podiumFloors = floors >= 22 ? 3 : 2;
        const heightZ = floorsToWorldZ(floors);

        let archetype = archetypes[Math.floor(h1 * archetypes.length) % archetypes.length]!;
        if (floors <= 14 && (archetype === 'slender_landmark' || archetype === 'corporate_glass_tower')) {
          archetype = h2 > 0.5 ? 'masonry_midrise' : 'residential_terrace';
        }
        if (floors >= 40) {
          archetype = h2 > 0.45 ? 'slender_landmark' : 'corporate_glass_tower';
        }

        const palette =
          distanceLayer === 'far'
            ? MAT_FAR_SKYLINE
            : archetype === 'masonry_midrise'
            ? MAT_BRICK_TERRACOTTA
            : archetype === 'stepped_art_deco'
            ? MAT_LIMESTONE_WARM
            : palettesNearMid[Math.floor(h2 * palettesNearMid.length) % palettesNearMid.length]!;

        let rooftopType = rooftops[Math.floor((h1 + h2) * 3) % rooftops.length]!;
        if (archetype === 'slender_landmark') rooftopType = 'twin_spire';
        else if (archetype === 'masonry_midrise') rooftopType = 'atrium_skylight';
        else if (archetype === 'stepped_art_deco') rooftopType = 'rooftop_garden';
        else if (floors >= 28 && h3 > 0.62) rooftopType = 'helipad';

        // Orient building entrance directly toward nearest bordering street
        const entranceSide: 'S' | 'E' | 'W' | 'N' =
          row < 3 ? 'S' : col < 3 ? 'E' : row > 3 ? 'N' : 'W';

        const bldgId = `bldg_c${col}_r${row}_s${s}`;
        buildings.push({
          id: bldgId,
          parcelId,
          gx,
          gy,
          w: bw,
          h: bh,
          baseZ: GROUND_ELEVATION_Z,
          floors,
          podiumFloors,
          heightZ,
          topZ: GROUND_ELEVATION_Z + heightZ,
          archetype,
          rooftopType,
          palette,
          entranceSide,
          distanceLayer,
          depthBucket,
        });

        // Sidewalk street-tree planting strip along the parcel's non-entrance front edge (near & mid layers only)
        if (distanceLayer !== 'far') {
          const stripZoneId = `${parcelId}_sw_strip`;
          // Place trees strictly inside the south-west or south-east parcel apron away from the center entrance
          const stripY = r.maxY - 0.52;
          const stripBounds: WorldRect = {
            minX: r.minX + 0.5,
            minY: stripY - 0.35,
            maxX: r.maxX - 0.5,
            maxY: stripY + 0.35,
          };
          // Ensure strip does not overlap the building footprint
          if (stripBounds.minY > gy + bh + 0.12) {
            plantingZones.push({
              id: stripZoneId,
              parcelId,
              kind: 'sidewalk_strip',
              bounds: stripBounds,
              baseZ: GROUND_ELEVATION_Z,
            });
            // Place two corner street trees flanking the center entrance (never blocking the entrance!)
            for (const frac of [0.16, 0.84]) {
              const tx = stripBounds.minX + (stripBounds.maxX - stripBounds.minX) * frac;
              trees.push({
                id: `tree_${stripZoneId}_${frac > 0.5 ? 'e' : 'w'}`,
                zoneId: stripZoneId,
                gx: tx,
                gy: stripY,
                baseZ: GROUND_ELEVATION_Z,
                canopyRadiusTiles: 0.55,
                heightZ: 15,
                kind: 'street_tree',
              });
            }
          }
        }
      }
    }
  }

  return { parcels, buildings, plantingZones, trees, hqTowerParcel };
}

const MASTERPLAN = buildUrbanMasterplan();

export const URBAN_PARCELS: UrbanParcel[] = MASTERPLAN.parcels;
export const URBAN_BUILDINGS: UrbanBuilding[] = MASTERPLAN.buildings;
export const URBAN_PLANTING_ZONES: UrbanPlantingZone[] = MASTERPLAN.plantingZones;
export const URBAN_TREES: UrbanTree[] = MASTERPLAN.trees;
export const HQ_TOWER_PARCEL: UrbanParcel = MASTERPLAN.hqTowerParcel;

/**
 * Automated spatial-integrity validator ensuring zero floating structures, zero road/building overlaps,
 * zero trees in roads or buildings, and realistic Floor-42 elevation hierarchy.
 */
export function validateUrbanCityLayout(): UrbanLayoutValidationResult {
  const errors: string[] = [];

  // 1. Validate every building is grounded at Z=0, inside its parcel, and never overlaps any road/sidewalk
  const parcelById = new Map(URBAN_PARCELS.map((p) => [p.id, p]));

  for (const b of URBAN_BUILDINGS) {
    if (b.baseZ !== GROUND_ELEVATION_Z) {
      errors.push(`${b.id}: baseZ=${b.baseZ} != GROUND_ELEVATION_Z(0)`);
    }
    if (b.topZ !== b.baseZ + b.floors * STANDARD_FLOOR_HEIGHT_PX) {
      errors.push(`${b.id}: topZ mismatch (${b.topZ} vs ${b.floors * STANDARD_FLOOR_HEIGHT_PX})`);
    }
    const bRect: WorldRect = { minX: b.gx, minY: b.gy, maxX: b.gx + b.w, maxY: b.gy + b.h };
    const parcel = parcelById.get(b.parcelId);
    if (!parcel) {
      errors.push(`${b.id}: missing parcel ${b.parcelId}`);
    } else if (
      bRect.minX < parcel.bounds.minX - 0.01 ||
      bRect.maxX > parcel.bounds.maxX + 0.01 ||
      bRect.minY < parcel.bounds.minY - 0.01 ||
      bRect.maxY > parcel.bounds.maxY + 0.01
    ) {
      errors.push(`${b.id}: footprint exceeds parcel bounds`);
    }

    for (const rx of URBAN_ROAD_AXES_X) {
      if (bRect.minX < rx.sidewalkMax - 0.01 && bRect.maxX > rx.sidewalkMin + 0.01) {
        errors.push(`${b.id}: overlaps NS road/sidewalk ${rx.id}`);
      }
    }
    for (const ry of URBAN_ROAD_AXES_Y) {
      if (bRect.minY < ry.sidewalkMax - 0.01 && bRect.maxY > ry.sidewalkMin + 0.01) {
        errors.push(`${b.id}: overlaps EW road/sidewalk ${ry.id}`);
      }
    }
  }

  // 2. Pairwise building non-overlap check
  for (let i = 0; i < URBAN_BUILDINGS.length; i++) {
    const a = URBAN_BUILDINGS[i]!;
    const ar: WorldRect = { minX: a.gx, minY: a.gy, maxX: a.gx + a.w, maxY: a.gy + a.h };
    for (let j = i + 1; j < URBAN_BUILDINGS.length; j++) {
      const b = URBAN_BUILDINGS[j]!;
      const br: WorldRect = { minX: b.gx, minY: b.gy, maxX: b.gx + b.w, maxY: b.gy + b.h };
      if (rectOverlap(ar, br)) {
        errors.push(`Overlap between ${a.id} and ${b.id}`);
      }
    }
  }

  // 3. Tree placement validation: never in asphalt road, intersection, or inside a building footprint
  for (const t of URBAN_TREES) {
    if (t.baseZ !== GROUND_ELEVATION_Z) {
      errors.push(`${t.id}: floating tree baseZ=${t.baseZ}`);
    }
    for (const rx of URBAN_ROAD_AXES_X) {
      if (t.gx >= rx.asphaltMin && t.gx <= rx.asphaltMax) {
        errors.push(`${t.id}: placed in NS road asphalt ${rx.id}`);
      }
    }
    for (const ry of URBAN_ROAD_AXES_Y) {
      if (t.gy >= ry.asphaltMin && t.gy <= ry.asphaltMax) {
        errors.push(`${t.id}: placed in EW road asphalt ${ry.id}`);
      }
    }
    for (const b of URBAN_BUILDINGS) {
      if (t.gx > b.gx && t.gx < b.gx + b.w && t.gy > b.gy && t.gy < b.gy + b.h) {
        errors.push(`${t.id}: placed inside building ${b.id}`);
      }
    }
  }

  // 4. Verify near-layer buildings sit strictly below Floor 42
  let nearMaxTopZ = 0;
  let minFloors = Infinity;
  let maxFloors = 0;
  for (const b of URBAN_BUILDINGS) {
    if (b.floors < minFloors) minFloors = b.floors;
    if (b.floors > maxFloors) maxFloors = b.floors;
    if (b.distanceLayer === 'near') {
      if (b.topZ > nearMaxTopZ) nearMaxTopZ = b.topZ;
      if (b.topZ >= OFFICE_ELEVATION_Z) {
        errors.push(`${b.id}: near building (${b.floors}F, Z=${b.topZ}) reaches/exceeds Floor 42 (Z=${OFFICE_ELEVATION_Z})`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      roadCount: URBAN_ROAD_AXES_X.length + URBAN_ROAD_AXES_Y.length,
      intersectionCount: URBAN_INTERSECTIONS.length,
      parcelCount: URBAN_PARCELS.length,
      buildingCount: URBAN_BUILDINGS.length,
      parkCount: URBAN_PARCELS.filter((p) => p.kind === 'pocket_park').length,
      treeCount: URBAN_TREES.length,
      minFloors: minFloors === Infinity ? 0 : minFloors,
      maxFloors,
      nearMaxTopZ,
      officeElevationZ: OFFICE_ELEVATION_Z,
    },
  };
}
