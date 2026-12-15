import { ISO_TILE_H, ISO_TILE_W, gridToScreen, pathIsoDiamond } from './isoMath';
import {
  GROUND_ELEVATION_Z,
  OFFICE_ELEVATION_Z,
  OFFICE_FLOOR_INDEX,
  STANDARD_FLOOR_HEIGHT_PX,
  drawGroundedBuildingShadow,
  drawWorldPrismZ,
  floorsToWorldZ,
  pathWorldIsoRectAtZ,
  projectWorld3D,
} from './worldElevation';
import {
  HQ_TOWER_PARCEL,
  URBAN_BUILDINGS,
  URBAN_INTERSECTIONS,
  URBAN_PARCELS,
  URBAN_PLANTING_ZONES,
  URBAN_ROAD_AXES_X,
  URBAN_ROAD_AXES_Y,
  URBAN_TREES,
  URBAN_WORLD_BOUNDS,
  UrbanBuilding,
  UrbanParcel,
  UrbanTree,
  WorldRect,
} from './urbanCityLayout';

export type FloorplateRect = WorldRect;

export interface VirtualTowerMapMetrics {
  gridW: number;
  gridH: number;
  gridCellCount: number;
  floorNumber: number;
  officeElevationZ: number;
  standardFloorHeightPx: number;
  diamondW: number;
  diamondH: number;
  environmentBounds: FloorplateRect;
  elevatorLobbyBounds: FloorplateRect;
  skyTerraceBounds: FloorplateRect;
  lowerCutawayDropPx: number;
}

export const VIRTUAL_ENV_BOUNDS: FloorplateRect = { ...URBAN_WORLD_BOUNDS };
export const VIRTUAL_TOWER_FLOOR_NUMBER = OFFICE_FLOOR_INDEX;

/**
 * Re-exported legacy-compatible road & building collections backed by the single-source-of-truth
 * Urban Masterplan (`urbanCityLayout.ts`).
 */
export const CITY_DISTRICT_BUILDINGS = URBAN_BUILDINGS;
export const CITY_STREET_BANDS_X = URBAN_ROAD_AXES_X.map((r) => ({
  min: r.asphaltMin,
  max: r.asphaltMax,
  kind: r.kind,
}));
export const CITY_STREET_BANDS_Y = URBAN_ROAD_AXES_Y.map((r) => ({
  min: r.asphaltMin,
  max: r.asphaltMax,
  kind: r.kind,
}));

export function getVirtualTowerMapMetrics(
  gridW: number,
  gridH: number,
  zoom: number
): VirtualTowerMapMetrics {
  return {
    gridW,
    gridH,
    gridCellCount: gridW * gridH,
    floorNumber: OFFICE_FLOOR_INDEX,
    officeElevationZ: OFFICE_ELEVATION_Z,
    standardFloorHeightPx: STANDARD_FLOOR_HEIGHT_PX,
    diamondW: (gridW + gridH) * (ISO_TILE_W * 0.5) * zoom,
    diamondH: (gridW + gridH) * (ISO_TILE_H * 0.5) * zoom,
    environmentBounds: { ...URBAN_WORLD_BOUNDS },
    elevatorLobbyBounds: {
      minX: Math.floor(gridW * 0.5) - 6,
      minY: gridH,
      maxX: Math.floor(gridW * 0.5) + 6,
      maxY: gridH + 4.2,
    },
    skyTerraceBounds: {
      minX: gridW,
      minY: 8,
      maxX: gridW + 2.8,
      maxY: 24,
    },
    lowerCutawayDropPx: OFFICE_ELEVATION_Z * zoom,
  };
}

// ============================================================================
// GROUNDED URBAN BUILDING & STREETSCAPE RENDERERS (ALL ANCHORED AT Z = 0)
// ============================================================================

/**
 * Draws horizontal architectural floor-by-floor glazing & mullion rhythms across
 * the SW and SE facades of a building prism spanning [zBottom .. zBottom + zHeight].
 */
function drawArchitecturalFacadeWindows(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  w: number,
  h: number,
  zBottom: number,
  zHeight: number,
  originX: number,
  originY: number,
  zoom: number,
  glassSw: string,
  glassSe: string,
  mullionColor: string,
  punched: boolean
): void {
  if (zHeight < STANDARD_FLOOR_HEIGHT_PX * 1.1 || zoom < 0.24) return;
  const floorStepZ = STANDARD_FLOOR_HEIGHT_PX;
  const windowBandZ = punched ? floorStepZ * 0.52 : floorStepZ * 0.62;
  const pW = projectWorld3D(gx, gy + h, 0, originX, originY, zoom);
  const pS = projectWorld3D(gx + w, gy + h, 0, originX, originY, zoom);
  const pE = projectWorld3D(gx + w, gy, 0, originX, originY, zoom);

  const zToDy = (wz: number) => -wz * zoom;

  // SW Face glass bands
  ctx.fillStyle = glassSw;
  for (let z = zBottom + floorStepZ * 0.22; z < zBottom + zHeight - floorStepZ * 0.45; z += floorStepZ) {
    const dyTop = zToDy(z + windowBandZ);
    const dyBot = zToDy(z);
    if (punched) {
      const bays = Math.max(2, Math.min(6, Math.floor(w * 0.72)));
      for (let i = 0; i < bays; i++) {
        const t0 = (i + 0.16) / bays;
        const t1 = (i + 0.84) / bays;
        ctx.beginPath();
        ctx.moveTo(pW.sx + (pS.sx - pW.sx) * t0, pW.sy + (pS.sy - pW.sy) * t0 + dyTop);
        ctx.lineTo(pW.sx + (pS.sx - pW.sx) * t1, pW.sy + (pS.sy - pW.sy) * t1 + dyTop);
        ctx.lineTo(pW.sx + (pS.sx - pW.sx) * t1, pW.sy + (pS.sy - pW.sy) * t1 + dyBot);
        ctx.lineTo(pW.sx + (pS.sx - pW.sx) * t0, pW.sy + (pS.sy - pW.sy) * t0 + dyBot);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(pW.sx + (pS.sx - pW.sx) * 0.03, pW.sy + (pS.sy - pW.sy) * 0.03 + dyTop);
      ctx.lineTo(pW.sx + (pS.sx - pW.sx) * 0.97, pW.sy + (pS.sy - pW.sy) * 0.97 + dyTop);
      ctx.lineTo(pW.sx + (pS.sx - pW.sx) * 0.97, pW.sy + (pS.sy - pW.sy) * 0.97 + dyBot);
      ctx.lineTo(pW.sx + (pS.sx - pW.sx) * 0.03, pW.sy + (pS.sy - pW.sy) * 0.03 + dyBot);
      ctx.closePath();
      ctx.fill();
    }
  }

  // SE Face glass bands
  ctx.fillStyle = glassSe;
  for (let z = zBottom + floorStepZ * 0.22; z < zBottom + zHeight - floorStepZ * 0.45; z += floorStepZ) {
    const dyTop = zToDy(z + windowBandZ);
    const dyBot = zToDy(z);
    if (punched) {
      const bays = Math.max(2, Math.min(6, Math.floor(h * 0.72)));
      for (let i = 0; i < bays; i++) {
        const t0 = (i + 0.16) / bays;
        const t1 = (i + 0.84) / bays;
        ctx.beginPath();
        ctx.moveTo(pS.sx + (pE.sx - pS.sx) * t0, pS.sy + (pE.sy - pS.sy) * t0 + dyTop);
        ctx.lineTo(pS.sx + (pE.sx - pS.sx) * t1, pS.sy + (pE.sy - pS.sy) * t1 + dyTop);
        ctx.lineTo(pS.sx + (pE.sx - pS.sx) * t1, pS.sy + (pE.sy - pS.sy) * t1 + dyBot);
        ctx.lineTo(pS.sx + (pE.sx - pS.sx) * t0, pS.sy + (pE.sy - pS.sy) * t0 + dyBot);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(pS.sx + (pE.sx - pS.sx) * 0.03, pS.sy + (pE.sy - pS.sy) * 0.03 + dyTop);
      ctx.lineTo(pS.sx + (pE.sx - pS.sx) * 0.97, pS.sy + (pE.sy - pS.sy) * 0.97 + dyTop);
      ctx.lineTo(pS.sx + (pE.sx - pS.sx) * 0.97, pS.sy + (pE.sy - pS.sy) * 0.97 + dyBot);
      ctx.lineTo(pS.sx + (pE.sx - pS.sx) * 0.03, pS.sy + (pE.sy - pS.sy) * 0.03 + dyBot);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Vertical curtain-wall mullions for glass towers (adds genuine architectural scale)
  if (!punched) {
    ctx.strokeStyle = mullionColor;
    ctx.lineWidth = Math.max(0.55, 0.8 * zoom);
    const swCols = Math.max(3, Math.min(8, Math.round(w * 0.85)));
    for (let i = 1; i < swCols; i++) {
      const t = i / swCols;
      const x = pW.sx + (pS.sx - pW.sx) * t;
      const y = pW.sy + (pS.sy - pW.sy) * t;
      ctx.beginPath();
      ctx.moveTo(x, y + zToDy(zBottom));
      ctx.lineTo(x, y + zToDy(zBottom + zHeight));
      ctx.stroke();
    }
    const seCols = Math.max(3, Math.min(8, Math.round(h * 0.85)));
    for (let i = 1; i < seCols; i++) {
      const t = i / seCols;
      const x = pS.sx + (pE.sx - pS.sx) * t;
      const y = pS.sy + (pE.sy - pS.sy) * t;
      ctx.beginPath();
      ctx.moveTo(x, y + zToDy(zBottom));
      ctx.lineTo(x, y + zToDy(zBottom + zHeight));
      ctx.stroke();
    }
  }
}

/**
 * Draws the grounded street-level commercial/lobby podium base (foundation plinth,
 * dark recessed retail storefronts, stone pilasters, and entrance canopy connecting to the parcel).
 */
function drawGroundedPodiumBase(
  ctx: CanvasRenderingContext2D,
  b: UrbanBuilding,
  zCurbTop: number,
  podiumZ: number,
  originX: number,
  originY: number,
  zoom: number
): void {
  const pal = b.palette;

  // 1. Stone foundation plinth directly contacting the parcel surface (eliminates any floating seam!)
  drawWorldPrismZ(ctx, b.gx - 0.14, b.gy - 0.14, b.w + 0.28, b.h + 0.28, zCurbTop, 7, originX, originY, zoom, {
    top: pal.podiumTop,
    sw: '#7d858f',
    se: '#616a74',
    stroke: pal.stroke,
  });

  // 2. Commercial / Lobby Podium body rising from foundation plinth
  drawWorldPrismZ(ctx, b.gx, b.gy, b.w, b.h, zCurbTop + 6, podiumZ - 6, originX, originY, zoom, {
    top: pal.podiumTop,
    sw: pal.podiumSw,
    se: pal.podiumSe,
    stroke: pal.stroke,
  });

  // 3. Dark recessed ground-floor retail storefronts & stone colonnade bays
  if (zoom >= 0.28 && b.distanceLayer !== 'far') {
    const pW = projectWorld3D(b.gx, b.gy + b.h, zCurbTop + 6, originX, originY, zoom);
    const pS = projectWorld3D(b.gx + b.w, b.gy + b.h, zCurbTop + 6, originX, originY, zoom);
    const pE = projectWorld3D(b.gx + b.w, b.gy, zCurbTop + 6, originX, originY, zoom);
    const storeH = Math.min(podiumZ * 0.56, STANDARD_FLOOR_HEIGHT_PX * 1.15) * zoom;

    const drawStorefrontBays = (
      a: { sx: number; sy: number },
      c: { sx: number; sy: number },
      bays: number,
      fill: string
    ) => {
      ctx.fillStyle = fill;
      for (let i = 0; i < bays; i++) {
        const t0 = (i + 0.14) / bays;
        const t1 = (i + 0.86) / bays;
        const x0 = a.sx + (c.sx - a.sx) * t0;
        const y0 = a.sy + (c.sy - a.sy) * t0;
        const x1 = a.sx + (c.sx - a.sx) * t1;
        const y1 = a.sy + (c.sy - a.sy) * t1;
        ctx.beginPath();
        ctx.moveTo(x0, y0 - storeH);
        ctx.lineTo(x1, y1 - storeH);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x0, y0);
        ctx.closePath();
        ctx.fill();
      }
    };

    drawStorefrontBays(pW, pS, Math.max(3, Math.floor(b.w * 0.65)), 'rgba(26, 38, 52, 0.78)');
    drawStorefrontBays(pS, pE, Math.max(3, Math.floor(b.h * 0.65)), 'rgba(20, 30, 42, 0.82)');

    // Ground-floor cantilevered glass & steel entrance canopy + paved access apron
    if (b.entranceSide === 'S' || b.entranceSide === 'W') {
      const cx = b.gx + b.w * 0.34;
      const cw = b.w * 0.32;
      drawWorldPrismZ(ctx, cx, b.gy + b.h, cw, 0.75, zCurbTop + 18, 4, originX, originY, zoom, {
        top: '#cbd5e1',
        sw: '#64748b',
        se: '#475569',
        stroke: '#334155',
      });
    } else {
      const cy = b.gy + b.h * 0.34;
      const ch = b.h * 0.32;
      drawWorldPrismZ(ctx, b.gx + b.w, cy, 0.75, ch, zCurbTop + 18, 4, originX, originY, zoom, {
        top: '#cbd5e1',
        sw: '#64748b',
        se: '#475569',
        stroke: '#334155',
      });
    }
  }
}

/**
 * Draws detailed rooftop structures clearly legible when looking DOWN from Floor 42.
 */
function drawBuildingRooftopDetail(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  w: number,
  h: number,
  roofZ: number,
  rooftopType: UrbanBuilding['rooftopType'],
  strokeColor: string,
  distanceLayer: UrbanBuilding['distanceLayer'],
  originX: number,
  originY: number,
  zoom: number
): void {
  // Subtle rooftop parapet inner recess border
  const pad = Math.min(0.45, Math.min(w, h) * 0.12);
  pathWorldIsoRectAtZ(ctx, gx + pad, gy + pad, w - pad * 2, h - pad * 2, roofZ + 0.5, originX, originY, zoom);
  ctx.fillStyle = 'rgba(71, 85, 105, 0.14)';
  ctx.fill();

  if (rooftopType === 'mechanical_penthouse' || rooftopType === 'cooling_plant') {
    drawWorldPrismZ(ctx, gx + w * 0.2, gy + h * 0.22, w * 0.42, h * 0.38, roofZ, 16, originX, originY, zoom, {
      top: '#d4dde6',
      sw: '#99aab9',
      se: '#7b8d9e',
      stroke: strokeColor,
    });
    drawWorldPrismZ(ctx, gx + w * 0.66, gy + h * 0.54, w * 0.2, h * 0.2, roofZ, 10, originX, originY, zoom, {
      top: '#cbd5e1',
      sw: '#8e9fae',
      se: '#718394',
      stroke: strokeColor,
    });
    // Subtle dark-blue photovoltaic solar panel strip on corporate roofs
    if (rooftopType === 'mechanical_penthouse' && distanceLayer !== 'far') {
      pathWorldIsoRectAtZ(ctx, gx + w * 0.16, gy + h * 0.68, w * 0.36, h * 0.18, roofZ + 1, originX, originY, zoom);
      ctx.fillStyle = '#3b6488';
      ctx.fill();
    }
  } else if (rooftopType === 'rooftop_garden') {
    pathWorldIsoRectAtZ(ctx, gx + pad * 1.3, gy + pad * 1.3, w - pad * 2.6, h - pad * 2.6, roofZ + 1, originX, originY, zoom);
    ctx.fillStyle = distanceLayer === 'far' ? 'rgba(92, 146, 104, 0.45)' : '#5f9c68';
    ctx.fill();
    // Rooftop timber path & glass stairwell bulkhead
    pathWorldIsoRectAtZ(ctx, gx + w * 0.22, gy + h * 0.46, w * 0.56, h * 0.14, roofZ + 1.5, originX, originY, zoom);
    ctx.fillStyle = '#d4c8b6';
    ctx.fill();
    drawWorldPrismZ(ctx, gx + w * 0.6, gy + h * 0.2, w * 0.22, h * 0.22, roofZ, 12, originX, originY, zoom, {
      top: '#e2e8f0',
      sw: '#a7b6c4',
      se: '#8696a6',
      stroke: strokeColor,
    });
  } else if (rooftopType === 'helipad') {
    const c = projectWorld3D(gx + w * 0.5, gy + h * 0.5, roofZ + 1, originX, originY, zoom);
    const rx = Math.min(w, h) * 14 * zoom;
    ctx.save();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.58)';
    ctx.beginPath();
    ctx.ellipse(c.sx, c.sy, rx, rx * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.82)';
    ctx.lineWidth = Math.max(1, 1.4 * zoom);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.max(7, Math.round(12 * zoom))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', c.sx, c.sy);
    ctx.restore();
  } else if (rooftopType === 'atrium_skylight') {
    drawWorldPrismZ(ctx, gx + w * 0.2, gy + h * 0.2, w * 0.6, h * 0.58, roofZ, 9, originX, originY, zoom, {
      top: 'rgba(176, 220, 246, 0.82)',
      sw: '#7d9cb4',
      se: '#607f98',
      stroke: strokeColor,
    });
    // Skylight ridge frame
    const a = projectWorld3D(gx + w * 0.2, gy + h * 0.49, roofZ + 10, originX, originY, zoom);
    const c = projectWorld3D(gx + w * 0.8, gy + h * 0.49, roofZ + 10, originX, originY, zoom);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(0.8, 1.2 * zoom);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(c.sx, c.sy);
    ctx.stroke();
  } else if (rooftopType === 'twin_spire') {
    drawWorldPrismZ(ctx, gx + w * 0.28, gy + h * 0.28, w * 0.44, h * 0.44, roofZ, 18, originX, originY, zoom, {
      top: '#d4e2ee',
      sw: '#8ea8bf',
      se: '#6e89a2',
      stroke: strokeColor,
    });
    const apex = projectWorld3D(gx + w * 0.5, gy + h * 0.5, roofZ + 18, originX, originY, zoom);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(1.1, 2.0 * zoom);
    ctx.beginPath();
    ctx.moveTo(apex.sx, apex.sy);
    ctx.lineTo(apex.sx, apex.sy - 56 * zoom);
    ctx.stroke();
  }
}

/**
 * Draws a single grounded city building strictly anchored onto its parcel slab at Z = 0.
 */
function drawGroundedUrbanBuilding(
  ctx: CanvasRenderingContext2D,
  b: UrbanBuilding,
  originX: number,
  originY: number,
  zoom: number,
  viewportW: number,
  viewportH: number
): void {
  const zCurbTop = GROUND_ELEVATION_Z + 3; // Flush on top of raised 3px concrete parcel curb
  const baseCenter = projectWorld3D(b.gx + b.w * 0.5, b.gy + b.h * 0.5, zCurbTop, originX, originY, zoom);
  const topCenter = projectWorld3D(b.gx + b.w * 0.5, b.gy + b.h * 0.5, b.topZ, originX, originY, zoom);
  const margin = Math.max(b.w, b.h) * ISO_TILE_W * zoom + 160;
  if (
    baseCenter.sx < -margin ||
    baseCenter.sx > viewportW + margin ||
    topCenter.sy > viewportH + margin ||
    baseCenter.sy < -margin
  ) {
    return;
  }

  const pal = b.palette;
  const podiumZ = floorsToWorldZ(b.podiumFloors);
  const shaftZ = Math.max(STANDARD_FLOOR_HEIGHT_PX, b.heightZ - podiumZ);

  // 1. Directional cast shadow + base contact ambient occlusion directly onto the parcel at Z = 3
  drawGroundedBuildingShadow(
    ctx,
    b.gx,
    b.gy,
    b.w,
    b.h,
    zCurbTop,
    b.heightZ,
    originX,
    originY,
    zoom,
    b.distanceLayer === 'far' ? 0.14 : 0.26
  );

  // 2. Grounded street-level granite/stone commercial podium (with foundation plinth, storefronts, canopy)
  drawGroundedPodiumBase(ctx, b, zCurbTop, podiumZ, originX, originY, zoom);

  const shaftBaseZ = zCurbTop + podiumZ;

  // 3. Archetype-specific upper tower massing & facade articulation
  if (b.archetype === 'podium_tower') {
    // Landscaped greenery terrace on the podium roof!
    pathWorldIsoRectAtZ(ctx, b.gx + 0.35, b.gy + 0.35, b.w - 0.7, b.h - 0.7, shaftBaseZ + 0.5, originX, originY, zoom);
    ctx.fillStyle = b.distanceLayer === 'far' ? 'rgba(92, 146, 104, 0.42)' : '#609b68';
    ctx.fill();

    // Offset slender mixed-use tower rising from podium
    const tw = b.w * 0.64;
    const th = b.h * 0.64;
    const tx = b.gx + b.w * 0.18;
    const ty = b.gy + b.h * 0.14;
    drawWorldPrismZ(ctx, tx, ty, tw, th, shaftBaseZ, shaftZ, originX, originY, zoom, {
      top: pal.roof,
      sw: pal.sw,
      se: pal.se,
      stroke: pal.stroke,
    });
    if (b.distanceLayer !== 'far') {
      drawArchitecturalFacadeWindows(ctx, tx, ty, tw, th, shaftBaseZ, shaftZ, originX, originY, zoom, pal.glassSw, pal.glassSe, pal.mullion, false);
    }
    drawBuildingRooftopDetail(ctx, tx, ty, tw, th, shaftBaseZ + shaftZ, b.rooftopType, pal.stroke, b.distanceLayer, originX, originY, zoom);
    return;
  }

  if (b.archetype === 'stepped_art_deco') {
    const t1 = shaftZ * 0.48;
    const t2 = shaftZ * 0.32;
    const t3 = shaftZ * 0.20;
    const inset1 = 0.25;
    const inset2 = Math.min(b.w, b.h) * 0.16;
    const inset3 = Math.min(b.w, b.h) * 0.28;

    drawWorldPrismZ(ctx, b.gx + inset1, b.gy + inset1, b.w - inset1 * 2, b.h - inset1 * 2, shaftBaseZ, t1, originX, originY, zoom, {
      top: pal.roof,
      sw: pal.sw,
      se: pal.se,
      stroke: pal.stroke,
    });
    if (b.distanceLayer !== 'far') {
      drawArchitecturalFacadeWindows(ctx, b.gx + inset1, b.gy + inset1, b.w - inset1 * 2, b.h - inset1 * 2, shaftBaseZ, t1, originX, originY, zoom, pal.glassSw, pal.glassSe, pal.mullion, true);
      // Green setback ledge on Tier 1 roof
      pathWorldIsoRectAtZ(ctx, b.gx + inset1 + 0.2, b.gy + inset1 + 0.2, b.w - (inset1 + 0.2) * 2, b.h - (inset1 + 0.2) * 2, shaftBaseZ + t1 + 0.5, originX, originY, zoom);
      ctx.fillStyle = 'rgba(92, 152, 102, 0.78)';
      ctx.fill();
    }

    drawWorldPrismZ(ctx, b.gx + inset2, b.gy + inset2, b.w - inset2 * 2, b.h - inset2 * 2, shaftBaseZ + t1, t2, originX, originY, zoom, {
      top: pal.roof,
      sw: pal.sw,
      se: pal.se,
      stroke: pal.stroke,
    });
    if (b.distanceLayer !== 'far') {
      drawArchitecturalFacadeWindows(ctx, b.gx + inset2, b.gy + inset2, b.w - inset2 * 2, b.h - inset2 * 2, shaftBaseZ + t1, t2, originX, originY, zoom, pal.glassSw, pal.glassSe, pal.mullion, true);
    }

    drawWorldPrismZ(ctx, b.gx + inset3, b.gy + inset3, b.w - inset3 * 2, b.h - inset3 * 2, shaftBaseZ + t1 + t2, t3, originX, originY, zoom, {
      top: pal.roof,
      sw: pal.sw,
      se: pal.se,
      stroke: pal.stroke,
    });
    drawBuildingRooftopDetail(ctx, b.gx + inset3, b.gy + inset3, b.w - inset3 * 2, b.h - inset3 * 2, shaftBaseZ + shaftZ, b.rooftopType, pal.stroke, b.distanceLayer, originX, originY, zoom);
    return;
  }

  if (b.archetype === 'residential_terrace') {
    // Non-overlapping L-shaped courtyard block drawn strictly back-to-front
    const wing1X = b.gx + 0.2;
    const wing1W = b.w * 0.48;
    const wing2X = wing1X + wing1W;
    const wing2W = Math.max(1.2, b.w - 0.4 - wing1W);
    const wing2Z = shaftZ * 0.72;

    // Landscaped podium courtyard in SE cutout
    pathWorldIsoRectAtZ(ctx, wing2X + 0.15, b.gy + b.h * 0.52, wing2W - 0.3, b.h * 0.42, shaftBaseZ + 0.5, originX, originY, zoom);
    ctx.fillStyle = '#5e9b66';
    ctx.fill();

    // Wing 1 (West / longer leg)
    drawWorldPrismZ(ctx, wing1X, b.gy + 0.2, wing1W, b.h - 0.4, shaftBaseZ, shaftZ, originX, originY, zoom, {
      top: pal.roof,
      sw: pal.sw,
      se: pal.se,
      stroke: pal.stroke,
    });
    if (b.distanceLayer !== 'far') {
      drawArchitecturalFacadeWindows(ctx, wing1X, b.gy + 0.2, wing1W, b.h - 0.4, shaftBaseZ, shaftZ, originX, originY, zoom, pal.glassSw, pal.glassSe, pal.mullion, true);
    }

    // Wing 2 (East / shorter leg — drawn AFTER Wing 1 so it cleanly occludes Wing 1's SE face!)
    drawWorldPrismZ(ctx, wing2X, b.gy + 0.2, wing2W, b.h * 0.48, shaftBaseZ, wing2Z, originX, originY, zoom, {
      top: pal.roof,
      sw: pal.sw,
      se: pal.se,
      stroke: pal.stroke,
    });
    if (b.distanceLayer !== 'far') {
      drawArchitecturalFacadeWindows(ctx, wing2X, b.gy + 0.2, wing2W, b.h * 0.48, shaftBaseZ, wing2Z, originX, originY, zoom, pal.glassSw, pal.glassSe, pal.mullion, true);
    }
    return;
  }

  if (b.archetype === 'slender_landmark') {
    const inset = Math.min(b.w, b.h) * 0.16;
    const sw = b.w - inset * 2;
    const sh = b.h - inset * 2;
    drawWorldPrismZ(ctx, b.gx + inset, b.gy + inset, sw, sh, shaftBaseZ, shaftZ, originX, originY, zoom, {
      top: pal.roof,
      sw: pal.sw,
      se: pal.se,
      stroke: pal.stroke,
    });
    if (b.distanceLayer !== 'far') {
      drawArchitecturalFacadeWindows(ctx, b.gx + inset, b.gy + inset, sw, sh, shaftBaseZ, shaftZ, originX, originY, zoom, pal.glassSw, pal.glassSe, pal.mullion, false);
    }
    drawBuildingRooftopDetail(ctx, b.gx + inset, b.gy + inset, sw, sh, shaftBaseZ + shaftZ, 'twin_spire', pal.stroke, b.distanceLayer, originX, originY, zoom);
    return;
  }

  // corporate_glass_tower or masonry_midrise
  const inset = b.archetype === 'corporate_glass_tower' ? 0.32 : 0.12;
  const sw = b.w - inset * 2;
  const sh = b.h - inset * 2;
  drawWorldPrismZ(ctx, b.gx + inset, b.gy + inset, sw, sh, shaftBaseZ, shaftZ, originX, originY, zoom, {
    top: pal.roof,
    sw: pal.sw,
    se: pal.se,
    stroke: pal.stroke,
  });
  if (b.distanceLayer !== 'far') {
    drawArchitecturalFacadeWindows(
      ctx,
      b.gx + inset,
      b.gy + inset,
      sw,
      sh,
      shaftBaseZ,
      shaftZ,
      originX,
      originY,
      zoom,
      pal.glassSw,
      pal.glassSe,
      pal.mullion,
      b.archetype === 'masonry_midrise'
    );
  }
  drawBuildingRooftopDetail(
    ctx,
    b.gx + inset,
    b.gy + inset,
    sw,
    sh,
    shaftBaseZ + shaftZ,
    b.rooftopType,
    pal.stroke,
    b.distanceLayer,
    originX,
    originY,
    zoom
  );
}

/**
 * Draws an urban tree strictly grounded at Z = 0 inside a valid planting zone / pocket park.
 */
function drawGroundedTree(
  ctx: CanvasRenderingContext2D,
  t: UrbanTree,
  originX: number,
  originY: number,
  zoom: number,
  viewportW: number,
  viewportH: number
): void {
  const base = projectWorld3D(t.gx, t.gy, t.baseZ + 3, originX, originY, zoom);
  if (base.sx < -40 || base.sx > viewportW + 40 || base.sy < -40 || base.sy > viewportH + 40) {
    return;
  }
  const r = Math.max(3, t.canopyRadiusTiles * 22 * zoom);
  const h = t.heightZ * zoom;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(base.sx + r * 0.28, base.sy + r * 0.1, r * 0.95, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Anchored tree trunk
  ctx.strokeStyle = '#5c4636';
  ctx.lineWidth = Math.max(1.2, 2.2 * zoom);
  ctx.beginPath();
  ctx.moveTo(base.sx, base.sy);
  ctx.lineTo(base.sx, base.sy - h * 0.55);
  ctx.stroke();

  // Layered shaded + sunlit canopy foliage
  ctx.fillStyle = t.kind === 'plaza_cypress' ? '#2e6f4a' : '#357a49';
  ctx.beginPath();
  ctx.ellipse(base.sx, base.sy - h * 0.72, r, r * 0.74, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = t.kind === 'plaza_cypress' ? '#469364' : '#4fa362';
  ctx.beginPath();
  ctx.ellipse(base.sx - r * 0.22, base.sy - h * 0.88, r * 0.68, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draws a raised concrete urban parcel block (with sidewalk curb, park lawns, or granite lot surface) at Z = 0.
 */
function drawUrbanParcelBlock(
  ctx: CanvasRenderingContext2D,
  parcel: UrbanParcel,
  originX: number,
  originY: number,
  zoom: number,
  viewportW: number,
  viewportH: number
): void {
  const b = parcel.bounds;
  const c = projectWorld3D((b.minX + b.maxX) * 0.5, (b.minY + b.maxY) * 0.5, GROUND_ELEVATION_Z, originX, originY, zoom);
  const margin = Math.max(b.maxX - b.minX, b.maxY - b.minY) * ISO_TILE_W * zoom + 120;
  if (c.sx < -margin || c.sx > viewportW + margin || c.sy < -margin || c.sy > viewportH + margin) {
    return;
  }

  // Raised concrete sidewalk slab with real 3px curb drop onto the dark asphalt road!
  const topColor =
    parcel.kind === 'hq_tower_parcel'
      ? '#dcd7ce'
      : parcel.kind === 'pocket_park'
      ? '#d5dbe2'
      : '#cfd6de';

  drawWorldPrismZ(ctx, b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY, GROUND_ELEVATION_Z, 3, originX, originY, zoom, {
    top: topColor,
    sw: '#9aa5b2',
    se: '#7e8b99',
    stroke: 'rgba(51, 65, 85, 0.34)',
  });

  // Inner parcel lot paving (visually separates sidewalk perimeter from building lot / park interior!)
  const ib = parcel.innerBounds;
  if (parcel.kind === 'hq_tower_parcel') {
    // Grand granite civic plaza paving at the base of the 42-story HQ Tower
    pathWorldIsoRectAtZ(ctx, ib.minX, ib.minY, ib.maxX - ib.minX, ib.maxY - ib.minY, GROUND_ELEVATION_Z + 3.2, originX, originY, zoom);
    ctx.fillStyle = '#c8c3ba';
    ctx.fill();
  } else if (parcel.kind === 'pocket_park') {
    // Stone plaza walkways + central circular civic square inside the pocket park
    pathWorldIsoRectAtZ(ctx, ib.minX, ib.minY, ib.maxX - ib.minX, ib.maxY - ib.minY, GROUND_ELEVATION_Z + 3.2, originX, originY, zoom);
    ctx.fillStyle = '#d4cec2';
    ctx.fill();

    // Render park lawn beds belonging to this parcel
    for (const z of URBAN_PLANTING_ZONES) {
      if (z.parcelId !== parcel.id) continue;
      pathWorldIsoRectAtZ(
        ctx,
        z.bounds.minX,
        z.bounds.minY,
        z.bounds.maxX - z.bounds.minX,
        z.bounds.maxY - z.bounds.minY,
        GROUND_ELEVATION_Z + 3.5,
        originX,
        originY,
        zoom
      );
      ctx.fillStyle = '#62a266';
      ctx.fill();
      ctx.strokeStyle = 'rgba(42, 92, 52, 0.4)';
      ctx.lineWidth = Math.max(0.6, 0.9 * zoom);
      ctx.stroke();
    }

    // Central park fountain / paved circle
    const pc = projectWorld3D((ib.minX + ib.maxX) * 0.5, (ib.minY + ib.maxY) * 0.5, GROUND_ELEVATION_Z + 3.6, originX, originY, zoom);
    ctx.fillStyle = '#8cc2de';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(0.8, 1.4 * zoom);
    ctx.beginPath();
    ctx.ellipse(pc.sx, pc.sy, 14 * zoom, 9.5 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Building development lot granite apron inset inside the concrete sidewalk border
    pathWorldIsoRectAtZ(ctx, ib.minX, ib.minY, ib.maxX - ib.minX, ib.maxY - ib.minY, GROUND_ELEVATION_Z + 3.2, originX, originY, zoom);
    ctx.fillStyle = '#bec7d1';
    ctx.fill();
  }
}

/**
 * LAYER 1: High-Altitude Daylight Sky, Distant Horizon Skyline, Connected Street Network at Z = 0,
 * Raised Urban Parcels, Pocket Parks, and Depth-Sorted Behind-HQ Grounded City Towers.
 */
export function drawVirtualTowerSkyBackdropOnly(params: {
  ctx: CanvasRenderingContext2D;
  viewportW: number;
  viewportH: number;
  originX: number;
  originY: number;
  zoom: number;
}): void {
  const { ctx, viewportW, viewportH, originX, originY, zoom } = params;
  ctx.save();
  // 1A. Open High-Altitude Daylight Sky & Atmospheric Horizon
  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewportH);
  skyGrad.addColorStop(0, '#85b8e3');
  skyGrad.addColorStop(0.26, '#b4d6f0');
  skyGrad.addColorStop(0.58, '#d6e7f5');
  skyGrad.addColorStop(1, '#bcceda');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewportW, viewportH);

  // Soft sunlit high-altitude cirrus cloud bands
  ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.beginPath();
  ctx.ellipse(viewportW * 0.2, viewportH * 0.08, viewportW * 0.25, 16, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(viewportW * 0.76, viewportH * 0.06, viewportW * 0.28, 18, 0.03, 0, Math.PI * 2);
  ctx.fill();

  // Distant metropolitan horizon silhouette along the far northern rim (atmospheric perspective)
  const horizonPt = projectWorld3D(-10, -54, 180, originX, originY, zoom);
  const horizonY = Math.max(viewportH * 0.12, Math.min(viewportH * 0.4, horizonPt.sy));
  const hGrad = ctx.createLinearGradient(0, horizonY - 80, 0, horizonY + 80);
  hGrad.addColorStop(0, 'rgba(136, 168, 198, 0.46)');
  hGrad.addColorStop(0.6, 'rgba(166, 194, 218, 0.30)');
  hGrad.addColorStop(1, 'rgba(196, 216, 232, 0)');
  ctx.fillStyle = hGrad;
  const specs = [
    [0.02, 22, 36], [0.05, 16, 58], [0.09, 26, 32], [0.13, 18, 72], [0.17, 24, 44],
    [0.22, 16, 54], [0.27, 26, 40], [0.32, 20, 82], [0.37, 18, 48], [0.42, 28, 36],
    [0.47, 18, 66], [0.52, 22, 88], [0.57, 18, 50], [0.62, 26, 42], [0.67, 18, 70],
    [0.72, 22, 54], [0.78, 28, 38], [0.83, 18, 76], [0.88, 24, 46], [0.93, 18, 62],
  ];
  for (const [fx, wPx, hPx] of specs) {
    ctx.fillRect(viewportW * fx, horizonY - hPx, wPx, hPx + 65);
  }
  ctx.restore();
}

export function drawVirtualTowerSkyContext(params: {
  ctx: CanvasRenderingContext2D;
  viewportW: number;
  viewportH: number;
  gridW: number;
  gridH: number;
  originX: number;
  originY: number;
  zoom: number;
}): void {
  const { ctx, viewportW, viewportH, originX, originY, zoom } = params;
  const env = URBAN_WORLD_BOUNDS;
  const envW = env.maxX - env.minX;
  const envH = env.maxY - env.minY;

  ctx.save();

  // 1A. Open High-Altitude Daylight Sky & Atmospheric Horizon
  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewportH);
  skyGrad.addColorStop(0, '#85b8e3');
  skyGrad.addColorStop(0.26, '#b4d6f0');
  skyGrad.addColorStop(0.58, '#d6e7f5');
  skyGrad.addColorStop(1, '#bcceda');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewportW, viewportH);

  // Soft sunlit high-altitude cirrus cloud bands
  ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.beginPath();
  ctx.ellipse(viewportW * 0.2, viewportH * 0.08, viewportW * 0.25, 16, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(viewportW * 0.76, viewportH * 0.06, viewportW * 0.28, 18, 0.03, 0, Math.PI * 2);
  ctx.fill();

  // Distant metropolitan horizon silhouette along the far northern rim (atmospheric perspective)
  {
    const horizonPt = projectWorld3D(-10, -54, 180, originX, originY, zoom);
    const horizonY = Math.max(viewportH * 0.12, Math.min(viewportH * 0.4, horizonPt.sy));
    const hGrad = ctx.createLinearGradient(0, horizonY - 80, 0, horizonY + 80);
    hGrad.addColorStop(0, 'rgba(136, 168, 198, 0.46)');
    hGrad.addColorStop(0.6, 'rgba(166, 194, 218, 0.30)');
    hGrad.addColorStop(1, 'rgba(196, 216, 232, 0)');
    ctx.fillStyle = hGrad;
    const specs = [
      [0.02, 22, 36], [0.05, 16, 58], [0.09, 26, 32], [0.13, 18, 72], [0.17, 24, 44],
      [0.22, 16, 54], [0.27, 26, 40], [0.32, 20, 82], [0.37, 18, 48], [0.42, 28, 36],
      [0.47, 18, 66], [0.52, 22, 88], [0.57, 18, 50], [0.62, 26, 42], [0.67, 18, 70],
      [0.72, 22, 54], [0.78, 28, 38], [0.83, 18, 76], [0.88, 24, 46], [0.93, 18, 62],
    ];
    for (const [fx, wPx, hPx] of specs) {
      ctx.fillRect(viewportW * fx, horizonY - hPx, wPx, hPx + 65);
    }
  }

  // 1B. Urban Ground Plane at Z = 0 (Asphalt Base Under Connected Narrow Street Network)
  pathWorldIsoRectAtZ(ctx, env.minX, env.minY, envW, envH, GROUND_ELEVATION_Z, originX, originY, zoom);
  ctx.fillStyle = '#535f6d'; // Dark urban asphalt base; raised concrete parcels sit cleanly above this!
  ctx.fill();

  // Draw crisp street lane markings & avenue shading on the asphalt road corridors BEFORE drawing raised parcels
  for (const rx of URBAN_ROAD_AXES_X) {
    pathWorldIsoRectAtZ(
      ctx,
      rx.asphaltMin,
      env.minY,
      rx.asphaltMax - rx.asphaltMin,
      envH,
      GROUND_ELEVATION_Z + 0.3,
      originX,
      originY,
      zoom
    );
    ctx.fillStyle = rx.kind === 'avenue' ? '#495564' : '#556270';
    ctx.fill();

    if (zoom >= 0.28) {
      const cx = (rx.asphaltMin + rx.asphaltMax) * 0.5;
      const a = projectWorld3D(cx, env.minY, GROUND_ELEVATION_Z + 0.5, originX, originY, zoom);
      const b = projectWorld3D(cx, env.maxY, GROUND_ELEVATION_Z + 0.5, originX, originY, zoom);
      ctx.save();
      ctx.strokeStyle = rx.kind === 'avenue' ? 'rgba(250, 204, 21, 0.52)' : 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = Math.max(0.7, 1.0 * zoom);
      ctx.setLineDash([7 * zoom, 8 * zoom]);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const ry of URBAN_ROAD_AXES_Y) {
    pathWorldIsoRectAtZ(
      ctx,
      env.minX,
      ry.asphaltMin,
      envW,
      ry.asphaltMax - ry.asphaltMin,
      GROUND_ELEVATION_Z + 0.3,
      originX,
      originY,
      zoom
    );
    ctx.fillStyle = ry.kind === 'avenue' ? '#495564' : '#556270';
    ctx.fill();

    if (zoom >= 0.28) {
      const cy = (ry.asphaltMin + ry.asphaltMax) * 0.5;
      const a = projectWorld3D(env.minX, cy, GROUND_ELEVATION_Z + 0.5, originX, originY, zoom);
      const b = projectWorld3D(env.maxX, cy, GROUND_ELEVATION_Z + 0.5, originX, originY, zoom);
      ctx.save();
      ctx.strokeStyle = ry.kind === 'avenue' ? 'rgba(250, 204, 21, 0.52)' : 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = Math.max(0.7, 1.0 * zoom);
      ctx.setLineDash([7 * zoom, 8 * zoom]);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Crisp Intersections & Zebra Crosswalks at Z = 0
  if (zoom >= 0.28) {
    for (const ix of URBAN_INTERSECTIONS) {
      const center = projectWorld3D((ix.minX + ix.maxX) * 0.5, (ix.minY + ix.maxY) * 0.5, GROUND_ELEVATION_Z, originX, originY, zoom);
      if (center.sx < -90 || center.sx > viewportW + 90 || center.sy < -90 || center.sy > viewportH + 90) continue;

      pathWorldIsoRectAtZ(ctx, ix.minX, ix.minY, ix.maxX - ix.minX, ix.maxY - ix.minY, GROUND_ELEVATION_Z + 0.6, originX, originY, zoom);
      ctx.fillStyle = '#434f5d';
      ctx.fill();

      // Zebra crosswalk stripes on all 4 approaches
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
      ctx.lineWidth = Math.max(0.8, 1.35 * zoom);
      const w = ix.maxX - ix.minX;
      const h = ix.maxY - ix.minY;
      for (let k = 0.18; k <= 0.82; k += 0.21) {
        // North & South approaches
        const xPos = ix.minX + w * k;
        for (const [y0, y1] of [
          [ix.minY - 0.55, ix.minY - 0.08],
          [ix.maxY + 0.08, ix.maxY + 0.55],
        ]) {
          const a = projectWorld3D(xPos, y0, GROUND_ELEVATION_Z + 0.7, originX, originY, zoom);
          const b = projectWorld3D(xPos, y1, GROUND_ELEVATION_Z + 0.7, originX, originY, zoom);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
        // West & East approaches
        const yPos = ix.minY + h * k;
        for (const [x0, x1] of [
          [ix.minX - 0.55, ix.minX - 0.08],
          [ix.maxX + 0.08, ix.maxX + 0.55],
        ]) {
          const a = projectWorld3D(x0, yPos, GROUND_ELEVATION_Z + 0.7, originX, originY, zoom);
          const b = projectWorld3D(x1, yPos, GROUND_ELEVATION_Z + 0.7, originX, originY, zoom);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();
        }
      }
    }
  }

  // 1C. Raised Concrete City Block Parcels, Sidewalks & Pocket Parks (sorted back-to-front)
  const sortedParcels = [...URBAN_PARCELS].sort(
    (a, b) =>
      (a.bounds.minX + a.bounds.maxX + a.bounds.minY + a.bounds.maxY) -
      (b.bounds.minX + b.bounds.maxX + b.bounds.minY + b.bounds.maxY)
  );
  for (const parcel of sortedParcels) {
    drawUrbanParcelBlock(ctx, parcel, originX, originY, zoom, viewportW, viewportH);
  }

  // 1D. Depth-Sorted Back/Mid City Buildings & Trees (strictly behind HQ Tower shaft)
  const backOps: Array<{ depth: number; draw: () => void }> = [];
  for (const b of URBAN_BUILDINGS) {
    if (b.depthBucket !== 'behind_hq') continue;
    backOps.push({
      depth: b.gx + b.w * 0.5 + b.gy + b.h * 0.5,
      draw: () => drawGroundedUrbanBuilding(ctx, b, originX, originY, zoom, viewportW, viewportH),
    });
  }
  for (const t of URBAN_TREES) {
    // Trees strictly behind HQ Tower (north/west parcels)
    if (t.gy >= 36.5 || (t.gx >= 35.5 && t.gy >= -3.5)) continue;
    backOps.push({
      depth: t.gx + t.gy,
      draw: () => drawGroundedTree(ctx, t, originX, originY, zoom, viewportW, viewportH),
    });
  }
  backOps.sort((a, b) => a.depth - b.depth);
  for (const op of backOps) op.draw();

  // 1E. Subtle High-Altitude Atmospheric Depth Wash (reinforces 160m elevation drop to the city below!)
  const atmosGrad = ctx.createLinearGradient(0, 0, 0, viewportH);
  atmosGrad.addColorStop(0, 'rgba(186, 214, 240, 0.22)');
  atmosGrad.addColorStop(0.55, 'rgba(210, 228, 244, 0.14)');
  atmosGrad.addColorStop(1, 'rgba(196, 214, 232, 0.16)');
  ctx.fillStyle = atmosGrad;
  ctx.fillRect(0, 0, viewportW, viewportH);

  ctx.restore();
}

/**
 * Draws the Foreground City Buildings & Trees (`front_hq`) AFTER the HQ Tower's lower shaft
 * so buildings in front of the HQ Tower naturally occlude its lower stories while sitting far below Floor 42!
 */
function drawForegroundCityInFrontOfTowerShaft(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  zoom: number,
  viewportW: number,
  viewportH: number
): void {
  const frontOps: Array<{ depth: number; draw: () => void }> = [];
  for (const b of URBAN_BUILDINGS) {
    if (b.depthBucket !== 'front_hq') continue;
    frontOps.push({
      depth: b.gx + b.w * 0.5 + b.gy + b.h * 0.5,
      draw: () => drawGroundedUrbanBuilding(ctx, b, originX, originY, zoom, viewportW, viewportH),
    });
  }
  for (const t of URBAN_TREES) {
    if (!(t.gy >= 36.5 || (t.gx >= 35.5 && t.gy >= -3.5))) continue;
    frontOps.push({
      depth: t.gx + t.gy,
      draw: () => drawGroundedTree(ctx, t, originX, originY, zoom, viewportW, viewportH),
    });
  }
  frontOps.sort((a, b) => a.depth - b.depth);
  for (const op of frontOps) op.draw();
}

// ============================================================================
// LAYER 2–5: CONTINUOUS 42-STORY HQ TOWER SHAFT + AUTHENTIC FLOOR-42 INTERIOR
// ============================================================================

/**
 * Renders the structural HQ Tower shaft descending continuously from Floor 42 (Z = 1,008)
 * ALL THE WAY DOWN to its ground-level granite plaza parcel (Z = 0) with reusable floor modules & LOD.
 * Eliminates any floating slab or mid-air cutoff!
 */
function drawContinuousHQTowerShaft(
  ctx: CanvasRenderingContext2D,
  gridW: number,
  gridH: number,
  apron: number,
  lb: FloorplateRect,
  originX: number,
  originY: number,
  zoom: number,
  viewportHOverride?: number
): void {
  const zGround = GROUND_ELEVATION_Z + 3; // Flush on top of HQ_TOWER_PARCEL raised granite plaza
  const zFloor42 = OFFICE_ELEVATION_Z;
  const slabH = 14; // Concrete floor-plate structural slab thickness in world Z

  // 1. Directional cast shadow & AO contact skirt anchoring the 42-story HQ Tower onto its Z = 0 plaza!
  drawGroundedBuildingShadow(
    ctx,
    -apron,
    -apron,
    gridW + apron,
    gridH + apron,
    zGround,
    zFloor42,
    originX,
    originY,
    zoom,
    0.30
  );

  // 2. Ground-level 3-story Grand Granite Podium & Colonnade Base (Floors 0..3, Z = 3..72)
  const groundPodiumZ = floorsToWorldZ(3);
  drawWorldPrismZ(ctx, -apron - 0.4, -apron - 0.4, gridW + apron + 0.8, gridH + apron + 0.8, zGround, groundPodiumZ, originX, originY, zoom, {
    top: '#cbd5e1',
    sw: '#7d8a98',
    se: '#5e6b79',
    stroke: '#1e293b',
  });

  // 3. Continuous Main Structural Tower Shaft (Floors 3..41, Z = 72..994)
  const shaftBotZ = zGround + groundPodiumZ;
  const shaftTopZ = zFloor42 - slabH;
  const pOuterWTop = projectWorld3D(-apron, gridH, shaftTopZ, originX, originY, zoom);
  const pSTop = projectWorld3D(gridW, gridH, shaftTopZ, originX, originY, zoom);
  const pOuterETop = projectWorld3D(gridW, -apron, shaftTopZ, originX, originY, zoom);

  const pOuterWBot = projectWorld3D(-apron, gridH, shaftBotZ, originX, originY, zoom);
  const pSBot = projectWorld3D(gridW, gridH, shaftBotZ, originX, originY, zoom);
  const pOuterEBot = projectWorld3D(gridW, -apron, shaftBotZ, originX, originY, zoom);

  // SW Tower Curtain-Wall Shaft Body (gradient darkens slightly into atmospheric depth far below)
  const swShaftGrad = ctx.createLinearGradient(0, pSTop.sy, 0, pSBot.sy);
  swShaftGrad.addColorStop(0, '#44627e');
  swShaftGrad.addColorStop(0.35, '#4b6884');
  swShaftGrad.addColorStop(1, '#68829a');
  ctx.beginPath();
  ctx.moveTo(pOuterWTop.sx, pOuterWTop.sy);
  ctx.lineTo(pSTop.sx, pSTop.sy);
  ctx.lineTo(pSBot.sx, pSBot.sy);
  ctx.lineTo(pOuterWBot.sx, pOuterWBot.sy);
  ctx.closePath();
  ctx.fillStyle = swShaftGrad;
  ctx.fill();

  // SE Tower Curtain-Wall Shaft Body
  const seShaftGrad = ctx.createLinearGradient(0, pSTop.sy, 0, pSBot.sy);
  seShaftGrad.addColorStop(0, '#314a63');
  seShaftGrad.addColorStop(0.35, '#3b5670');
  seShaftGrad.addColorStop(1, '#587189');
  ctx.beginPath();
  ctx.moveTo(pSTop.sx, pSTop.sy);
  ctx.lineTo(pOuterETop.sx, pOuterETop.sy);
  ctx.lineTo(pOuterEBot.sx, pOuterEBot.sy);
  ctx.lineTo(pSBot.sx, pSBot.sy);
  ctx.closePath();
  ctx.fillStyle = seShaftGrad;
  ctx.fill();

  // 4. Reusable Repeating Curtain-Wall Floor Modules (Floor 41 down to Floor 4)
  //    Upper floors (F41..F34): crisp detailed glass + subtle warm interior office glow + F35 mechanical sky-deck
  //    Lower floors (F33..F4): clean LOD repeating spandrel + glass modules fading naturally with altitude
  const viewportH = viewportHOverride ?? ctx.canvas.height / (window.devicePixelRatio || 1);
  for (let floorIdx = OFFICE_FLOOR_INDEX - 1; floorIdx >= 3; floorIdx--) {
    const fBotZ = floorsToWorldZ(floorIdx);
    const fTopZ = floorsToWorldZ(floorIdx + 1);
    const sampleS = projectWorld3D(gridW, gridH, fTopZ, originX, originY, zoom);
    const sampleW = projectWorld3D(-apron, gridH, fBotZ, originX, originY, zoom);
    if (sampleS.sy > viewportH + 220 && sampleW.sy > viewportH + 220) {
      // Below visible screen — skip drawing remaining offscreen lower bands for fast 60fps performance
      break;
    }

    const isMechFloor = floorIdx === 35 || floorIdx === 20;
    const isUpperDetail = floorIdx >= 34;
    const spandrelZ = isUpperDetail ? 5.5 : 4.5;
    const glassBotZ = fBotZ + spandrelZ;
    const glassTopZ = Math.min(shaftTopZ, fTopZ - 1.5);
    if (glassTopZ <= glassBotZ) continue;

    const wTop = projectWorld3D(-apron, gridH, glassTopZ, originX, originY, zoom);
    const sTop = projectWorld3D(gridW, gridH, glassTopZ, originX, originY, zoom);
    const eTop = projectWorld3D(gridW, -apron, glassTopZ, originX, originY, zoom);

    const wBot = projectWorld3D(-apron, gridH, glassBotZ, originX, originY, zoom);
    const sBot = projectWorld3D(gridW, gridH, glassBotZ, originX, originY, zoom);
    const eBot = projectWorld3D(gridW, -apron, glassBotZ, originX, originY, zoom);

    // SW Glazing / Mechanical Louver Band
    ctx.beginPath();
    ctx.moveTo(wTop.sx, wTop.sy);
    ctx.lineTo(sTop.sx, sTop.sy);
    ctx.lineTo(sBot.sx, sBot.sy);
    ctx.lineTo(wBot.sx, wBot.sy);
    ctx.closePath();
    ctx.fillStyle = isMechFloor
      ? '#41556a'
      : isUpperDetail
      ? floorIdx % 2 === 0
        ? '#8cb9d6'
        : '#7faec9'
      : 'rgba(138, 178, 206, 0.72)';
    ctx.fill();

    // Subtle warm sunlit interior office ceiling gleam on upper visible stories (F41..F36)
    if (isUpperDetail && !isMechFloor) {
      const wMid = projectWorld3D(-apron, gridH, glassBotZ + (glassTopZ - glassBotZ) * 0.48, originX, originY, zoom);
      const sMid = projectWorld3D(gridW, gridH, glassBotZ + (glassTopZ - glassBotZ) * 0.48, originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(wMid.sx, wMid.sy);
      ctx.lineTo(sMid.sx, sMid.sy);
      ctx.lineTo(sBot.sx, sBot.sy);
      ctx.lineTo(wBot.sx, wBot.sy);
      ctx.closePath();
      ctx.fillStyle = 'rgba(248, 224, 186, 0.24)';
      ctx.fill();
    }

    // SE Glazing / Mechanical Louver Band
    ctx.beginPath();
    ctx.moveTo(sTop.sx, sTop.sy);
    ctx.lineTo(eTop.sx, eTop.sy);
    ctx.lineTo(eBot.sx, eBot.sy);
    ctx.lineTo(sBot.sx, sBot.sy);
    ctx.closePath();
    ctx.fillStyle = isMechFloor
      ? '#314254'
      : isUpperDetail
      ? floorIdx % 2 === 0
        ? '#648fae'
        : '#5982a0'
      : 'rgba(104, 142, 172, 0.72)';
    ctx.fill();

    // Crisp architectural concrete horizontal floor spandrel separating each story
    const spBotW = projectWorld3D(-apron, gridH, fBotZ, originX, originY, zoom);
    const spBotS = projectWorld3D(gridW, gridH, fBotZ, originX, originY, zoom);
    const spBotE = projectWorld3D(gridW, -apron, fBotZ, originX, originY, zoom);

    ctx.beginPath();
    ctx.moveTo(wBot.sx, wBot.sy);
    ctx.lineTo(sBot.sx, sBot.sy);
    ctx.lineTo(spBotS.sx, spBotS.sy);
    ctx.lineTo(spBotW.sx, spBotW.sy);
    ctx.closePath();
    ctx.fillStyle = isMechFloor ? '#cbd5e1' : '#e2e9f0';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(sBot.sx, sBot.sy);
    ctx.lineTo(eBot.sx, eBot.sy);
    ctx.lineTo(spBotE.sx, spBotE.sy);
    ctx.lineTo(spBotS.sx, spBotS.sy);
    ctx.closePath();
    ctx.fillStyle = isMechFloor ? '#9fb0c2' : '#b8c6d4';
    ctx.fill();
  }

  // 5. Continuous Vertical Structural Columns & Curtain-Wall Mullions descending down the shaft
  for (let i = 0; i <= gridW; i += 1) {
    const isPier = i === 0 || i === gridW || i % 8 === 0;
    const topPt = projectWorld3D(i, gridH, shaftTopZ, originX, originY, zoom);
    const botPt = projectWorld3D(i, gridH, shaftBotZ, originX, originY, zoom);
    ctx.strokeStyle = isPier ? '#e2e9f0' : 'rgba(30, 41, 59, 0.36)';
    ctx.lineWidth = isPier ? Math.max(2.2, 4.0 * zoom) : Math.max(0.55, 0.85 * zoom);
    ctx.beginPath();
    ctx.moveTo(topPt.sx, topPt.sy);
    ctx.lineTo(botPt.sx, botPt.sy);
    ctx.stroke();
  }
  for (let j = 0; j <= gridH; j += 1) {
    const isPier = j === 0 || j === gridH || j % 8 === 0;
    const topPt = projectWorld3D(gridW, j, shaftTopZ, originX, originY, zoom);
    const botPt = projectWorld3D(gridW, j, shaftBotZ, originX, originY, zoom);
    ctx.strokeStyle = isPier ? '#b8c6d4' : 'rgba(20, 32, 46, 0.38)';
    ctx.lineWidth = isPier ? Math.max(2.2, 4.0 * zoom) : Math.max(0.55, 0.85 * zoom);
    ctx.beginPath();
    ctx.moveTo(topPt.sx, topPt.sy);
    ctx.lineTo(botPt.sx, botPt.sy);
    ctx.stroke();
  }

  // 6. Continuous Architectural Core Elevator & Stairwell Spine descending along South-Center all the way to Z = 0!
  const lW = lb.maxX - lb.minX;
  const lH = lb.maxY - lb.minY;
  drawWorldPrismZ(ctx, lb.minX, lb.minY, lW, lH, zGround, zFloor42 - zGround, originX, originY, zoom, {
    top: '#e7e2d9',
    sw: '#62768b',
    se: '#475a6e',
    stroke: '#1e293b',
  });
  // Vertical express-lift architectural shadow reveals along the descending elevator core
  {
    for (let k = 1; k <= 4; k++) {
      const gx = lb.minX + (lW * k) / 5;
      const a = projectWorld3D(gx, lb.maxY, zFloor42 - 14, originX, originY, zoom);
      const b = projectWorld3D(gx, lb.maxY, zGround + 24, originX, originY, zoom);
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.42)';
      ctx.lineWidth = Math.max(0.9, 1.5 * zoom);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
    // Horizontal floor-spandrel ribs wrapping the elevator core shaft
    for (let f = OFFICE_FLOOR_INDEX - 1; f >= 4; f -= 2) {
      const fz = floorsToWorldZ(f);
      const a = projectWorld3D(lb.minX, lb.maxY, fz, originX, originY, zoom);
      const b = projectWorld3D(lb.maxX, lb.maxY, fz, originX, originY, zoom);
      const c = projectWorld3D(lb.maxX, lb.minY, fz, originX, originY, zoom);
      if (a.sy > viewportH + 140) break;
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.42)';
      ctx.lineWidth = Math.max(0.7, 1.1 * zoom);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.lineTo(c.sx, c.sy);
      ctx.stroke();
    }
  }

  // Crisp vertical outer structural corner edges of the main HQ Tower shaft
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = Math.max(1.0, 1.5 * zoom);
  ctx.beginPath();
  ctx.moveTo(pOuterWTop.sx, pOuterWTop.sy);
  ctx.lineTo(pOuterWBot.sx, pOuterWBot.sy);
  ctx.moveTo(pSTop.sx, pSTop.sy);
  ctx.lineTo(pSBot.sx, pSBot.sy);
  ctx.moveTo(pOuterETop.sx, pOuterETop.sy);
  ctx.lineTo(pOuterEBot.sx, pOuterEBot.sy);
  ctx.stroke();
}

/**
 * LAYER 2–5: Full Virtual Studio 32×32 Floor-42 High-Rise Corporate Office Interior & Continuous Tower Shaft.
 */
export function drawVirtualOfficeFloorMap(params: {
  ctx: CanvasRenderingContext2D;
  gridW: number;
  gridH: number;
  unlockedBounds: FloorplateRect;
  originX: number;
  originY: number;
  zoom: number;
  buildMode?: boolean;
  viewportW?: number;
  viewportH?: number;
}): void {
  const { ctx, gridW, gridH, unlockedBounds, originX, originY, zoom, buildMode = false } = params;
  const metrics = getVirtualTowerMapMetrics(gridW, gridH, zoom);
  const lb = metrics.elevatorLobbyBounds;
  const tb = metrics.skyTerraceBounds;

  const viewportW = params.viewportW ?? ctx.canvas.width / (window.devicePixelRatio || 1);
  const viewportH = params.viewportH ?? ctx.canvas.height / (window.devicePixelRatio || 1);

  // Exterior structural envelope extends 1.25 tiles outside North & West for perimeter gallery,
  // structural columns & ceiling soffits while keeping the canonical playable 0..32 x 0..32 grid 100% exact!
  const apron = 1.25;
  const pOuterN = gridToScreen(-apron, -apron, originX, originY, zoom);
  const pOuterE = gridToScreen(gridW, -apron, originX, originY, zoom);
  const pOuterW = gridToScreen(-apron, gridH, originX, originY, zoom);
  const pN = gridToScreen(0, 0, originX, originY, zoom);
  const pS = gridToScreen(gridW, gridH, originX, originY, zoom);

  const slabH = 14 * zoom;
  const backCurtainH = 98 * zoom; // Full-height Class-A skyscraper glazing (taller than interior room walls!)
  const soffitDepth = 16 * zoom;

  ctx.save();

  // -------------------------------------------------------------------------
  // 1. CONTINUOUS 42-STORY HQ TOWER STRUCTURAL SHAFT (FLOOR 42 DOWN TO Z = 0!)
  // -------------------------------------------------------------------------
  drawContinuousHQTowerShaft(ctx, gridW, gridH, apron, lb, originX, originY, zoom);

  // -------------------------------------------------------------------------
  // 2. FOREGROUND CITY LAYER (Strictly in front of HQ's lower shaft, far below Floor 42!)
  //    Provides authentic 3D depth occlusion: lower stories of our 42F tower pass behind
  //    nearby 10–22F foreground buildings, while Floor 42 rises high above them!
  // -------------------------------------------------------------------------
  drawForegroundCityInFrontOfTowerShaft(ctx, originX, originY, zoom, viewportW, viewportH);

  // -------------------------------------------------------------------------
  // 3. RECESSED EAST ARCHITECTURAL SKY-LOGGIA & WINTERGARDEN (gx ∈ [32..34.8], gy ∈ [8..24])
  // -------------------------------------------------------------------------
  {
    const tW = tb.maxX - tb.minX;
    const tH = tb.maxY - tb.minY;
    drawWorldPrismZ(ctx, tb.minX, tb.minY, tW, tH, OFFICE_ELEVATION_Z - 14, 14, originX, originY, zoom, {
      top: '#d4b894',
      sw: '#94a3b8',
      se: '#64748b',
      stroke: '#334155',
    });
    // Warm slatted teak deck planks
    ctx.strokeStyle = 'rgba(104, 68, 36, 0.28)';
    ctx.lineWidth = Math.max(0.55, 0.85 * zoom);
    for (let y = tb.minY + 0.5; y < tb.maxY; y += 0.5) {
      const a = gridToScreen(tb.minX, y, originX, originY, zoom);
      const b = gridToScreen(tb.maxX, y, originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
    // Architectural planters & outdoor timber lounge bench
    for (const py of [tb.minY + 0.8, tb.minY + 4.8, tb.minY + 10.2, tb.maxY - 2.2]) {
      drawWorldPrismZ(ctx, tb.maxX - 0.88, py, 0.65, 1.5, OFFICE_ELEVATION_Z, 9, originX, originY, zoom, {
        top: '#e2e8f0',
        sw: '#cbd5e1',
        se: '#94a3b8',
        stroke: '#475569',
      });
      const bush = gridToScreen(tb.maxX - 0.55, py + 0.75, originX, originY, zoom);
      ctx.fillStyle = '#337a4e';
      ctx.beginPath();
      ctx.ellipse(bush.sx, bush.sy - 12 * zoom, 11 * zoom, 6.5 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4da16a';
      ctx.beginPath();
      ctx.ellipse(bush.sx - 2 * zoom, bush.sy - 14.5 * zoom, 6.5 * zoom, 4.2 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawWorldPrismZ(ctx, tb.minX + 0.65, 14.8, 0.72, 2.4, OFFICE_ELEVATION_Z, 7, originX, originY, zoom, {
      top: '#f1f5f9',
      sw: '#cbd5e1',
      se: '#94a3b8',
      stroke: '#475569',
    });
  }

  // -------------------------------------------------------------------------
  // 4. INTEGRATED SOUTH ARCHITECTURAL CORE: EXPRESS ELEVATORS, FIRE STAIRWELL & CONCIERGE LOBBY
  // -------------------------------------------------------------------------
  {
    const lW = lb.maxX - lb.minX;
    const lH = lb.maxY - lb.minY;

    // Warm travertine/marble lobby floorplate flush with Floor 42
    pathIsoDiamond(ctx, lb.minX, lb.minY, lW, lH, originX, originY, zoom);
    ctx.fillStyle = '#ece6dc';
    ctx.fill();

    // Aligned 1:1 marble floor tile grid
    ctx.strokeStyle = 'rgba(100, 92, 82, 0.22)';
    ctx.lineWidth = Math.max(0.55, 0.85 * zoom);
    for (let gx = lb.minX + 1; gx < lb.maxX; gx += 1) {
      const a = gridToScreen(gx, lb.minY, originX, originY, zoom);
      const b = gridToScreen(gx, lb.maxY, originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
    for (let gy = lb.minY + 1; gy < lb.maxY; gy += 1) {
      const a = gridToScreen(lb.minX, gy, originX, originY, zoom);
      const b = gridToScreen(lb.maxX, gy, originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }

    // 4 Recessed Dark Brushed-Steel Express Elevator Banks (left 8 tiles of core)
    const liftXs = [lb.minX + 0.5, lb.minX + 2.35, lb.minX + 4.2, lb.minX + 6.05];
    for (const lx of liftXs) {
      drawWorldPrismZ(ctx, lx, lb.maxY - 0.95, 1.55, 0.85, OFFICE_ELEVATION_Z, 26, originX, originY, zoom, {
        top: '#334155',
        sw: '#475569',
        se: '#1e293b',
        stroke: '#0f172a',
      });
      // Center brushed-steel elevator door seam & warm floor indicator bar
      const dTop = projectWorld3D(lx + 0.77, lb.maxY - 0.95, OFFICE_ELEVATION_Z + 22, originX, originY, zoom);
      const dBot = projectWorld3D(lx + 0.77, lb.maxY - 0.95, OFFICE_ELEVATION_Z + 2, originX, originY, zoom);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = Math.max(0.8, 1.2 * zoom);
      ctx.beginPath();
      ctx.moveTo(dTop.sx, dTop.sy);
      ctx.lineTo(dBot.sx, dBot.sy);
      ctx.stroke();
    }

    // Enclosed Fire Stairwell Core (right 3.2 tiles of service core, visible interior steps!)
    const stX = lb.maxX - 3.35;
    drawWorldPrismZ(ctx, stX, lb.maxY - 2.35, 3.0, 2.15, OFFICE_ELEVATION_Z, 22, originX, originY, zoom, {
      top: '#cbd5e1',
      sw: '#94a3b8',
      se: '#64748b',
      stroke: '#334155',
    });
    // Interior concrete stair flights drawn on stairwell cutaway top
    for (let step = 0; step < 5; step++) {
      const sy = lb.maxY - 2.15 + step * 0.34;
      const a = projectWorld3D(stX + 0.35, sy, OFFICE_ELEVATION_Z + 22.5, originX, originY, zoom);
      const b = projectWorld3D(stX + 2.65, sy, OFFICE_ELEVATION_Z + 22.5, originX, originY, zoom);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = Math.max(0.8, 1.2 * zoom);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }

    // Warm Oak & Brass "42" Executive Reception Concierge Desk facing the arrival corridor
    drawWorldPrismZ(ctx, lb.minX + 1.0, lb.minY + 0.65, 2.8, 0.85, OFFICE_ELEVATION_Z, 13, originX, originY, zoom, {
      top: '#f8f5f0',
      sw: '#c89e6c',
      se: '#a47d4e',
      stroke: '#334155',
    });
    // Visitor waiting bench opposite reception
    drawWorldPrismZ(ctx, lb.minX + 5.2, lb.minY + 0.75, 2.2, 0.75, OFFICE_ELEVATION_Z, 8, originX, originY, zoom, {
      top: '#64748b',
      sw: '#475569',
      se: '#334155',
      stroke: '#1e293b',
    });

    // Twin sculptural indoor lobby planters flanking the double-leaf glass entrance portal
    for (const px of [lb.minX + 0.2, lb.maxX - 4.1]) {
      drawWorldPrismZ(ctx, px, lb.minY + 0.35, 0.72, 0.72, OFFICE_ELEVATION_Z, 9, originX, originY, zoom, {
        top: '#e2e8f0',
        sw: '#cbd5e1',
        se: '#94a3b8',
        stroke: '#475569',
      });
      const pt = gridToScreen(px + 0.36, lb.minY + 0.71, originX, originY, zoom);
      ctx.fillStyle = '#387e52';
      ctx.beginPath();
      ctx.ellipse(pt.sx, pt.sy - 12 * zoom, 8.5 * zoom, 5.2 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Refined Architectural Brass/Slate Floor-42 Lobby Signage
    const badgePt = gridToScreen((lb.minX + lb.maxX) * 0.5 - 0.6, lb.minY + 2.15, originX, originY, zoom);
    ctx.save();
    const label = 'FLOOR 42 • LIFT & STAIR CORE';
    ctx.font = `700 ${Math.max(8, Math.round(9.2 * zoom))}px sans-serif`;
    const tw = ctx.measureText(label).width + 14 * zoom;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(badgePt.sx - tw * 0.5, badgePt.sy - 8 * zoom, tw, 16 * zoom, 4 * zoom);
    ctx.fill();
    ctx.strokeStyle = '#d4a96a';
    ctx.lineWidth = Math.max(0.8, 1.1 * zoom);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, badgePt.sx, badgePt.sy);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 5. FULL-HEIGHT PANORAMIC CURTAIN WALLS, STRUCTURAL COLUMNS & CEILING SOFFIT
  //    (Transforms the North & West edges into an unmistakable high-rise INTERIOR!)
  // -------------------------------------------------------------------------
  // Warm architectural perimeter structural apron outside x=0 & y=0
  pathIsoDiamond(ctx, -apron, -apron, gridW + apron, gridH + apron, originX, originY, zoom);
  ctx.fillStyle = '#d9cfc2';
  ctx.fill();

  // Floor-to-ceiling low-iron glass curtain walls along North (y = -apron) & West (x = -apron)
  ctx.beginPath();
  ctx.moveTo(pOuterW.sx, pOuterW.sy);
  ctx.lineTo(pOuterW.sx, pOuterW.sy - backCurtainH);
  ctx.lineTo(pOuterN.sx, pOuterN.sy - backCurtainH);
  ctx.lineTo(pOuterE.sx, pOuterE.sy - backCurtainH);
  ctx.lineTo(pOuterE.sx, pOuterE.sy);
  ctx.lineTo(pOuterN.sx, pOuterN.sy);
  ctx.closePath();
  const glassGrad = ctx.createLinearGradient(0, pOuterN.sy - backCurtainH, 0, pOuterW.sy);
  glassGrad.addColorStop(0, 'rgba(186, 224, 248, 0.36)');
  glassGrad.addColorStop(0.55, 'rgba(214, 238, 252, 0.22)');
  glassGrad.addColorStop(1, 'rgba(176, 214, 240, 0.32)');
  ctx.fillStyle = glassGrad;
  ctx.fill();

  // Architectural mid-height & upper horizontal dark-anodized aluminum transoms
  for (const frac of [0.32, 0.76]) {
    const th = backCurtainH * frac;
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.48)';
    ctx.lineWidth = Math.max(0.85, 1.45 * zoom);
    ctx.beginPath();
    ctx.moveTo(pOuterW.sx, pOuterW.sy - th);
    ctx.lineTo(pOuterN.sx, pOuterN.sy - th);
    ctx.lineTo(pOuterE.sx, pOuterE.sy - th);
    ctx.stroke();
  }

  // Floor-to-ceiling 1:1 vertical aluminum mullions + heavy architectural concrete structural columns every 8 tiles
  for (let i = 0; i <= gridW; i += 1) {
    const pt = gridToScreen(i, -apron, originX, originY, zoom);
    const isCol = i === 0 || i === gridW || i % 8 === 0;
    ctx.strokeStyle = isCol ? '#1e293b' : 'rgba(51, 65, 85, 0.36)';
    ctx.lineWidth = isCol ? Math.max(2.2, 3.6 * zoom) : Math.max(0.65, 1.0 * zoom);
    ctx.beginPath();
    ctx.moveTo(pt.sx, pt.sy);
    ctx.lineTo(pt.sx, pt.sy - backCurtainH);
    ctx.stroke();

    if (isCol && i > 0 && i < gridW) {
      drawWorldPrismZ(ctx, i - 0.42, -apron + 0.14, 0.84, 0.84, OFFICE_ELEVATION_Z, 98, originX, originY, zoom, {
        top: '#f1f5f9',
        sw: '#d4dbe4',
        se: '#aeb9c7',
        stroke: '#334155',
      });
    }
  }
  for (let j = 0; j <= gridH; j += 1) {
    const pt = gridToScreen(-apron, j, originX, originY, zoom);
    const isCol = j === 0 || j === gridH || j % 8 === 0;
    ctx.strokeStyle = isCol ? '#1e293b' : 'rgba(51, 65, 85, 0.36)';
    ctx.lineWidth = isCol ? Math.max(2.2, 3.6 * zoom) : Math.max(0.65, 1.0 * zoom);
    ctx.beginPath();
    ctx.moveTo(pt.sx, pt.sy);
    ctx.lineTo(pt.sx, pt.sy - backCurtainH);
    ctx.stroke();

    if (isCol && j > 0 && j < gridH) {
      drawWorldPrismZ(ctx, -apron + 0.14, j - 0.42, 0.84, 0.84, OFFICE_ELEVATION_Z, 98, originX, originY, zoom, {
        top: '#f1f5f9',
        sw: '#d4dbe4',
        se: '#aeb9c7',
        stroke: '#334155',
      });
    }
  }

  // Deep Overhead Interior Architectural Ceiling Soffit Beam & Dark Section-Cut Cap!
  // (Immediately signals an ENCLOSED 42nd-floor interior cutaway, never an open-air rooftop!)
  ctx.beginPath();
  ctx.moveTo(pOuterN.sx, pOuterN.sy - backCurtainH);
  ctx.lineTo(pOuterE.sx, pOuterE.sy - backCurtainH);
  ctx.lineTo(pOuterE.sx + soffitDepth * 0.9, pOuterE.sy - backCurtainH - soffitDepth * 0.62);
  ctx.lineTo(pOuterN.sx, pOuterN.sy - backCurtainH - soffitDepth * 1.15);
  ctx.lineTo(pOuterW.sx - soffitDepth * 0.9, pOuterW.sy - backCurtainH - soffitDepth * 0.62);
  ctx.lineTo(pOuterW.sx, pOuterW.sy - backCurtainH);
  ctx.closePath();
  ctx.fillStyle = '#334155'; // Architectural dark section-cut ceiling slab
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1.1, 1.6 * zoom);
  ctx.stroke();

  // Warm recessed linear LED ceiling soffit cove running along the underside of the ceiling beam
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.85)';
  ctx.lineWidth = Math.max(1.2, 2.2 * zoom);
  ctx.beginPath();
  ctx.moveTo(pOuterW.sx, pOuterW.sy - backCurtainH + 2.5 * zoom);
  ctx.lineTo(pOuterN.sx, pOuterN.sy - backCurtainH + 2.5 * zoom);
  ctx.lineTo(pOuterE.sx, pOuterE.sy - backCurtainH + 2.5 * zoom);
  ctx.stroke();

  // Vertical outer structural end-walls at West & East corners
  ctx.beginPath();
  ctx.moveTo(pOuterW.sx, pOuterW.sy);
  ctx.lineTo(pOuterW.sx - soffitDepth * 0.9, pOuterW.sy - soffitDepth * 0.62);
  ctx.lineTo(pOuterW.sx - soffitDepth * 0.9, pOuterW.sy - backCurtainH - soffitDepth * 0.62);
  ctx.lineTo(pOuterW.sx, pOuterW.sy - backCurtainH);
  ctx.closePath();
  ctx.fillStyle = '#cbd5e1';
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pOuterE.sx, pOuterE.sy);
  ctx.lineTo(pOuterE.sx + soffitDepth * 0.9, pOuterE.sy - soffitDepth * 0.62);
  ctx.lineTo(pOuterE.sx + soffitDepth * 0.9, pOuterE.sy - backCurtainH - soffitDepth * 0.62);
  ctx.lineTo(pOuterE.sx, pOuterE.sy - backCurtainH);
  ctx.closePath();
  ctx.fillStyle = '#94a3b8';
  ctx.fill();
  ctx.stroke();

  // Perimeter linear floor HVAC diffuser grille along North & West window sill
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  ctx.lineWidth = Math.max(1.0, 2.0 * zoom);
  const gN = gridToScreen(-0.38, -0.38, originX, originY, zoom);
  const gE = gridToScreen(gridW, -0.38, originX, originY, zoom);
  const gW = gridToScreen(-0.38, gridH, originX, originY, zoom);
  ctx.beginPath();
  ctx.moveTo(gW.sx, gW.sy);
  ctx.lineTo(gN.sx, gN.sy);
  ctx.lineTo(gE.sx, gE.sy);
  ctx.stroke();

  // -------------------------------------------------------------------------
  // 6. CLASS-A TECH HQ 32×32 INTERIOR FLOORPLATE (Exact 1:1 32×32 Logical Grid!)
  //    Warm oak perimeter gallery, travertine circulation corridors, woven acoustic
  //    office lease zones — ZERO bare concrete rooftop look!
  // -------------------------------------------------------------------------
  pathIsoDiamond(ctx, 0, 0, gridW, gridH, originX, originY, zoom);
  const baseGrad = ctx.createLinearGradient(pN.sx, pN.sy, pS.sx, pS.sy);
  baseGrad.addColorStop(0, '#ebe6de');
  baseGrad.addColorStop(0.5, '#e3ddd4');
  baseGrad.addColorStop(1, '#dad4ca');
  ctx.fillStyle = baseGrad;
  ctx.fill();

  // Warm Golden-Oak Perimeter Window Gallery Promenade (1.5 tiles inside North & West panoramic glass!)
  pathIsoDiamond(ctx, 0, 0, gridW, 1.5, originX, originY, zoom);
  ctx.fillStyle = '#d9be98';
  ctx.fill();
  pathIsoDiamond(ctx, 0, 0, 1.5, gridH, originX, originY, zoom);
  ctx.fillStyle = '#d3b68e';
  ctx.fill();

  // Four Grade-A Corporate Acoustic Carpet-Tile Lease Quadrants (NW, NE, SW, SE)
  const wingInlays: Array<{ x: number; y: number; w: number; h: number; fill: string }> = [
    { x: 2, y: 2, w: 12, h: 12, fill: '#d6dde3' },
    { x: 18, y: 2, w: 12, h: 12, fill: '#d4dfe0' },
    { x: 2, y: 18, w: 12, h: 12, fill: '#dadde2' },
    { x: 18, y: 18, w: 12, h: 12, fill: '#d5dde3' },
  ];
  for (const inlay of wingInlays) {
    pathIsoDiamond(ctx, inlay.x, inlay.y, inlay.w, inlay.h, originX, originY, zoom);
    ctx.fillStyle = inlay.fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 113, 102, 0.34)';
    ctx.lineWidth = Math.max(0.9, 1.3 * zoom);
    ctx.stroke();
  }

  // Polished Warm-Terrazzo Main Circulation Boulevards (connecting Lift Core -> North Window & West Window -> Sky Loggia)
  const spineMinX = Math.floor(gridW * 0.5) - 1;
  const spineMinY = Math.floor(gridH * 0.5) - 1;
  pathIsoDiamond(ctx, spineMinX, 0, 2, gridH, originX, originY, zoom);
  ctx.fillStyle = '#f4efe7';
  ctx.fill();

  pathIsoDiamond(ctx, 0, spineMinY, gridW, 2, originX, originY, zoom);
  ctx.fillStyle = '#f4efe7';
  ctx.fill();

  // Subtle architectural brass trim lines edging the main terrazzo circulation axes
  ctx.strokeStyle = 'rgba(180, 140, 84, 0.42)';
  ctx.lineWidth = Math.max(0.75, 1.1 * zoom);
  for (const xEdge of [spineMinX, spineMinX + 2]) {
    const a = gridToScreen(xEdge, 1.5, originX, originY, zoom);
    const b = gridToScreen(xEdge, gridH, originX, originY, zoom);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }
  for (const yEdge of [spineMinY, spineMinY + 2]) {
    const a = gridToScreen(1.5, yEdge, originX, originY, zoom);
    const b = gridToScreen(gridW, yEdge, originX, originY, zoom);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }

  // Recessed floor power/data architectural service hubs at interior 8×8 bay centers
  for (const [hx, hy] of [
    [8, 8],
    [24, 8],
    [8, 24],
    [24, 24],
  ]) {
    const hp = gridToScreen(hx, hy, originX, originY, zoom);
    ctx.fillStyle = 'rgba(71, 85, 105, 0.34)';
    ctx.beginPath();
    ctx.ellipse(hp.sx, hp.sy, 4.5 * zoom, 3.0 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm sunlit floor rays streaming inward across the oak promenade from the North & West glass curtain walls
  {
    const nInA = gridToScreen(0, 0, originX, originY, zoom);
    const nInB = gridToScreen(gridW, 0, originX, originY, zoom);
    const nInC = gridToScreen(gridW, 3.6, originX, originY, zoom);
    const nInD = gridToScreen(0, 3.6, originX, originY, zoom);
    const ng = ctx.createLinearGradient(nInA.sx, nInA.sy, nInD.sx, nInD.sy);
    ng.addColorStop(0, 'rgba(255, 250, 235, 0.46)');
    ng.addColorStop(1, 'rgba(255, 250, 235, 0)');
    ctx.beginPath();
    ctx.moveTo(nInA.sx, nInA.sy);
    ctx.lineTo(nInB.sx, nInB.sy);
    ctx.lineTo(nInC.sx, nInC.sy);
    ctx.lineTo(nInD.sx, nInD.sy);
    ctx.closePath();
    ctx.fillStyle = ng;
    ctx.fill();

    const wInA = gridToScreen(0, 0, originX, originY, zoom);
    const wInB = gridToScreen(3.6, 0, originX, originY, zoom);
    const wInC = gridToScreen(3.6, gridH, originX, originY, zoom);
    const wInD = gridToScreen(0, gridH, originX, originY, zoom);
    const wg = ctx.createLinearGradient(wInA.sx, wInA.sy, wInB.sx, wInB.sy);
    wg.addColorStop(0, 'rgba(255, 250, 235, 0.34)');
    wg.addColorStop(1, 'rgba(255, 250, 235, 0)');
    ctx.beginPath();
    ctx.moveTo(wInA.sx, wInA.sy);
    ctx.lineTo(wInB.sx, wInB.sy);
    ctx.lineTo(wInC.sx, wInC.sy);
    ctx.lineTo(wInD.sx, wInD.sy);
    ctx.closePath();
    ctx.fillStyle = wg;
    ctx.fill();
  }

  // Active Unlocked Core Lease Floor Highlight (warm sunlit architectural deck)
  const ubW = unlockedBounds.maxX - unlockedBounds.minX;
  const ubH = unlockedBounds.maxY - unlockedBounds.minY;
  const ubN = gridToScreen(unlockedBounds.minX, unlockedBounds.minY, originX, originY, zoom);
  const ubS = gridToScreen(unlockedBounds.maxX, unlockedBounds.maxY, originX, originY, zoom);
  pathIsoDiamond(ctx, unlockedBounds.minX, unlockedBounds.minY, ubW, ubH, originX, originY, zoom);
  const activeGrad = ctx.createLinearGradient(ubN.sx, ubN.sy, ubS.sx, ubS.sy);
  activeGrad.addColorStop(0, '#faf8f4');
  activeGrad.addColorStop(0.5, '#f5f2ec');
  activeGrad.addColorStop(1, '#eee9e0');
  ctx.fillStyle = activeGrad;
  ctx.fill();

  // =========================================================================
  // EXACT 1:1 32×32 CONSTRUCTION GRID RENDERING (1,024 INDIVIDUAL LOGICAL CELLS)
  // =========================================================================
  {
    ctx.fillStyle = buildMode ? 'rgba(15, 118, 110, 0.05)' : 'rgba(71, 62, 52, 0.028)';
    ctx.beginPath();
    for (let gy = 0; gy < gridH; gy += 1) {
      for (let gx = 0; gx < gridW; gx += 1) {
        if ((gx + gy) % 2 !== 0) continue;
        const tN = gridToScreen(gx, gy, originX, originY, zoom);
        const tE = gridToScreen(gx + 1, gy, originX, originY, zoom);
        const tS = gridToScreen(gx + 1, gy + 1, originX, originY, zoom);
        const tW = gridToScreen(gx, gy + 1, originX, originY, zoom);
        ctx.moveTo(tN.sx, tN.sy);
        ctx.lineTo(tE.sx, tE.sy);
        ctx.lineTo(tS.sx, tS.sy);
        ctx.lineTo(tW.sx, tW.sy);
        ctx.closePath();
      }
    }
    ctx.fill();
  }

  // Crisp 1×1 logical cell boundaries for ALL 32 columns & 32 rows (step = 1)
  ctx.strokeStyle = buildMode
    ? 'rgba(15, 118, 110, 0.32)'
    : zoom >= 0.9
    ? 'rgba(87, 83, 78, 0.28)'
    : 'rgba(87, 83, 78, 0.24)';
  ctx.lineWidth = Math.max(0.6, 0.85 * zoom);
  ctx.beginPath();
  for (let gx = 0; gx <= gridW; gx += 1) {
    const a = gridToScreen(gx, 0, originX, originY, zoom);
    const b = gridToScreen(gx, gridH, originX, originY, zoom);
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
  }
  for (let gy = 0; gy <= gridH; gy += 1) {
    const a = gridToScreen(0, gy, originX, originY, zoom);
    const b = gridToScreen(gridW, gy, originX, originY, zoom);
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
  }
  ctx.stroke();

  // Architectural 8-tile structural bay accents aligned with perimeter columns
  ctx.strokeStyle = buildMode ? 'rgba(15, 118, 110, 0.42)' : 'rgba(68, 64, 60, 0.32)';
  ctx.lineWidth = Math.max(1.0, 1.35 * zoom);
  ctx.beginPath();
  for (let gx = 0; gx <= gridW; gx += 8) {
    const a = gridToScreen(gx, 0, originX, originY, zoom);
    const b = gridToScreen(gx, gridH, originX, originY, zoom);
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
  }
  for (let gy = 0; gy <= gridH; gy += 8) {
    const a = gridToScreen(0, gy, originX, originY, zoom);
    const b = gridToScreen(gridW, gy, originX, originY, zoom);
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
  }
  ctx.stroke();

  // Raised-floor corner pins at close zoom
  if (zoom >= 1.05) {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.34)';
    const r = Math.max(1.1, 1.35 * zoom);
    for (let gy = 0; gy <= gridH; gy += 1) {
      for (let gx = 0; gx <= gridW; gx += 1) {
        const pt = gridToScreen(gx, gy, originX, originY, zoom);
        ctx.fillRect(pt.sx - r * 0.5, pt.sy - r * 0.5, r, r);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 7. STRUCTURAL CONCRETE FLOOR SLAB RIM AT FLOOR 42 PERIMETER
  // -------------------------------------------------------------------------
  ctx.beginPath();
  ctx.moveTo(pOuterW.sx, pOuterW.sy);
  ctx.lineTo(pS.sx, pS.sy);
  ctx.lineTo(pS.sx, pS.sy + slabH);
  ctx.lineTo(pOuterW.sx, pOuterW.sy + slabH);
  ctx.closePath();
  ctx.fillStyle = '#e5e9ee';
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = Math.max(1, 1.4 * zoom);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pS.sx, pS.sy);
  ctx.lineTo(pOuterE.sx, pOuterE.sy);
  ctx.lineTo(pOuterE.sx, pOuterE.sy + slabH);
  ctx.lineTo(pS.sx, pS.sy + slabH);
  ctx.closePath();
  ctx.fillStyle = '#bcc6d2';
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * LAYER 12: Architectural Cutaway Wall-Section Cap & Glazing Sill along South & East Perimeter.
 * Clearly frames Floor 42 as an architectural cutaway interior (with openings at the South Core
 * automatic glass entrance portal & East Sky Loggia) while keeping every buildable tile unobstructed.
 */
export function drawVirtualOfficeForegroundCutaway(params: {
  ctx: CanvasRenderingContext2D;
  gridW: number;
  gridH: number;
  originX: number;
  originY: number;
  zoom: number;
}): void {
  const { ctx, gridW, gridH, originX, originY, zoom } = params;
  const metrics = getVirtualTowerMapMetrics(gridW, gridH, zoom);
  const lb = metrics.elevatorLobbyBounds;
  const tb = metrics.skyTerraceBounds;
  const curbH = 12 * zoom;

  const drawCutawayCurtainSection = (x1: number, y1: number, x2: number, y2: number, tint: string) => {
    const a = gridToScreen(x1, y1, originX, originY, zoom);
    const b = gridToScreen(x2, y2, originX, originY, zoom);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(a.sx, a.sy - curbH);
    ctx.lineTo(b.sx, b.sy - curbH);
    ctx.lineTo(b.sx, b.sy);
    ctx.closePath();
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(0.9, 1.3 * zoom);
    ctx.stroke();

    // Dark architectural section-cut top mullion cap (reads unmistakably as a cut wall, not a terrace fence!)
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy - curbH);
    ctx.lineTo(b.sx, b.sy - curbH);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(1.8, 3.0 * zoom);
    ctx.stroke();
  };

  ctx.save();
  // South cutaway curtain-wall section (opening cleanly into the Floor-42 Lift & Stair Core glass double doors)
  drawCutawayCurtainSection(-1.25, gridH, lb.minX + 3.5, gridH, 'rgba(186, 224, 245, 0.44)');
  drawCutawayCurtainSection(lb.maxX - 4.0, gridH, gridW, gridH, 'rgba(186, 224, 245, 0.44)');

  // Double-leaf automatic glass lobby portal threshold frame at South Core entrance
  const doorL = gridToScreen(lb.minX + 3.5, gridH, originX, originY, zoom);
  const doorR = gridToScreen(lb.maxX - 4.0, gridH, originX, originY, zoom);
  ctx.strokeStyle = '#d4a96a';
  ctx.lineWidth = Math.max(1.4, 2.2 * zoom);
  ctx.beginPath();
  ctx.moveTo(doorL.sx, doorL.sy);
  ctx.lineTo(doorR.sx, doorR.sy);
  ctx.stroke();

  // East cutaway curtain-wall section (opening cleanly onto East Sky Loggia)
  drawCutawayCurtainSection(gridW, -1.25, gridW, tb.minY + 1.5, 'rgba(148, 196, 226, 0.40)');
  drawCutawayCurtainSection(gridW, tb.maxY - 1.5, gridW, gridH, 'rgba(148, 196, 226, 0.40)');

  // Outer Sky Loggia architectural glass wind-screen railing
  drawCutawayCurtainSection(tb.maxX, tb.minY, tb.maxX, tb.maxY, 'rgba(186, 224, 245, 0.48)');
  drawCutawayCurtainSection(tb.minX, tb.maxY, tb.maxX, tb.maxY, 'rgba(186, 224, 245, 0.48)');

  // Structural cutaway column section caps along South & East edges (every 8 tiles)
  for (let i = 0; i <= gridW; i += 8) {
    if (i > lb.minX + 3 && i < lb.maxX - 3.5) continue;
    const pt = gridToScreen(i, gridH, originX, originY, zoom);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.8, 1.2 * zoom);
    ctx.fillRect(pt.sx - 4 * zoom, pt.sy - curbH - 2 * zoom, 8 * zoom, curbH + 2 * zoom);
    ctx.strokeRect(pt.sx - 4 * zoom, pt.sy - curbH - 2 * zoom, 8 * zoom, curbH + 2 * zoom);
  }
  for (let j = 0; j <= gridH; j += 8) {
    if (j > tb.minY + 1 && j < tb.maxY - 1) continue;
    const pt = gridToScreen(gridW, j, originX, originY, zoom);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(0.8, 1.2 * zoom);
    ctx.fillRect(pt.sx - 4 * zoom, pt.sy - curbH - 2 * zoom, 8 * zoom, curbH + 2 * zoom);
    ctx.strokeRect(pt.sx - 4 * zoom, pt.sy - curbH - 2 * zoom, 8 * zoom, curbH + 2 * zoom);
  }

  ctx.restore();
}

interface VirtualCityWorldCache {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  bakeOriginX: number;
  bakeOriginY: number;
  bakeZoom: number;
  gridW: number;
  gridH: number;
}

interface VirtualFloor42WorldCache {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  bakeOriginX: number;
  bakeOriginY: number;
  bakeZoom: number;
  gridW: number;
  gridH: number;
  ubKey: string;
  buildMode: boolean;
}

let virtualCityWorldCache: VirtualCityWorldCache | null = null;
let virtualFloor42WorldCache: VirtualFloor42WorldCache | null = null;

function ensureVirtualCityWorldCache(gridW: number, gridH: number): VirtualCityWorldCache | null {
  if (
    virtualCityWorldCache &&
    virtualCityWorldCache.gridW === gridW &&
    virtualCityWorldCache.gridH === gridH
  ) {
    return virtualCityWorldCache;
  }

  const bakeZoom = 0.36;
  const width = 3276;
  const height = 2110;
  const bakeOriginX = 4550 * bakeZoom;
  const bakeOriginY = 2020 * bakeZoom;

  const canvas = virtualCityWorldCache?.canvas ?? document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const octx = canvas.getContext('2d');
  if (!octx) return null;

  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, width, height);

  const env = URBAN_WORLD_BOUNDS;
  const envW = env.maxX - env.minX;
  const envH = env.maxY - env.minY;
  const noClipW = 100_000;
  const noClipH = 100_000;

  // Urban ground plane at Z = 0
  pathWorldIsoRectAtZ(octx, env.minX, env.minY, envW, envH, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
  octx.fillStyle = '#535f6d';
  octx.fill();

  // Road corridors & lane markings
  for (const rx of URBAN_ROAD_AXES_X) {
    pathWorldIsoRectAtZ(octx, rx.asphaltMin, env.minY, rx.asphaltMax - rx.asphaltMin, envH, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
    octx.fillStyle = rx.kind === 'avenue' ? '#3f4b57' : '#4a5765';
    octx.fill();
    const midX = (rx.asphaltMin + rx.asphaltMax) * 0.5;
    const a = projectWorld3D(midX, env.minY + 1, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
    const b = projectWorld3D(midX, env.maxY - 1, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
    octx.save();
    octx.strokeStyle = rx.kind === 'avenue' ? 'rgba(250, 204, 21, 0.55)' : 'rgba(226, 232, 240, 0.35)';
    octx.lineWidth = Math.max(0.8, (rx.kind === 'avenue' ? 1.4 : 0.9) * bakeZoom);
    octx.setLineDash([7 * bakeZoom, 7 * bakeZoom]);
    octx.beginPath();
    octx.moveTo(a.sx, a.sy);
    octx.lineTo(b.sx, b.sy);
    octx.stroke();
    octx.restore();
  }
  for (const ry of URBAN_ROAD_AXES_Y) {
    pathWorldIsoRectAtZ(octx, env.minX, ry.asphaltMin, envW, ry.asphaltMax - ry.asphaltMin, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
    octx.fillStyle = ry.kind === 'avenue' ? '#3f4b57' : '#4a5765';
    octx.fill();
    const midY = (ry.asphaltMin + ry.asphaltMax) * 0.5;
    const a = projectWorld3D(env.minX + 1, midY, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
    const b = projectWorld3D(env.maxX - 1, midY, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
    octx.save();
    octx.strokeStyle = ry.kind === 'avenue' ? 'rgba(250, 204, 21, 0.55)' : 'rgba(226, 232, 240, 0.35)';
    octx.lineWidth = Math.max(0.8, (ry.kind === 'avenue' ? 1.4 : 0.9) * bakeZoom);
    octx.setLineDash([7 * bakeZoom, 7 * bakeZoom]);
    octx.beginPath();
    octx.moveTo(a.sx, a.sy);
    octx.lineTo(b.sx, b.sy);
    octx.stroke();
    octx.restore();
  }

  // Intersection crosswalks
  for (const ix of URBAN_INTERSECTIONS) {
    const iw = ix.maxX - ix.minX;
    const ih = ix.maxY - ix.minY;
    pathWorldIsoRectAtZ(octx, ix.minX, ix.minY, iw, ih, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
    octx.fillStyle = '#38434f';
    octx.fill();
    if (ix.hasCrosswalk) {
      octx.strokeStyle = 'rgba(241, 245, 249, 0.52)';
      octx.lineWidth = Math.max(0.8, 1.3 * bakeZoom);
      for (let k = 0.18; k <= 0.82; k += 0.21) {
        const cx = ix.minX + iw * k;
        const cy = ix.minY + ih * k;
        for (const [y0, y1] of [[ix.minY + 0.15, ix.minY + 1.05], [ix.maxY - 1.05, ix.maxY - 0.15]]) {
          const p0 = projectWorld3D(cx, y0, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
          const p1 = projectWorld3D(cx, y1, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
          octx.beginPath();
          octx.moveTo(p0.sx, p0.sy);
          octx.lineTo(p1.sx, p1.sy);
          octx.stroke();
        }
        for (const [x0, x1] of [[ix.minX + 0.15, ix.minX + 1.05], [ix.maxX - 1.05, ix.maxX - 0.15]]) {
          const p0 = projectWorld3D(x0, cy, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
          const p1 = projectWorld3D(x1, cy, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
          octx.beginPath();
          octx.moveTo(p0.sx, p0.sy);
          octx.lineTo(p1.sx, p1.sy);
          octx.stroke();
        }
      }
    }
  }

  // City block parcels
  const sortedParcels = [...URBAN_PARCELS].sort(
    (a, b) =>
      (a.bounds.minX + a.bounds.maxX + a.bounds.minY + a.bounds.maxY) -
      (b.bounds.minX + b.bounds.maxX + b.bounds.minY + b.bounds.maxY)
  );
  for (const parcel of sortedParcels) {
    drawUrbanParcelBlock(octx, parcel, bakeOriginX, bakeOriginY, bakeZoom, noClipW, noClipH);
  }

  // Back/Mid city buildings & trees
  const backOps: Array<{ depth: number; draw: () => void }> = [];
  for (const b of URBAN_BUILDINGS) {
    if (b.depthBucket !== 'behind_hq') continue;
    backOps.push({
      depth: b.gx + b.w * 0.5 + b.gy + b.h * 0.5,
      draw: () => drawGroundedUrbanBuilding(octx, b, bakeOriginX, bakeOriginY, bakeZoom, noClipW, noClipH),
    });
  }
  for (const t of URBAN_TREES) {
    if (t.gy >= 36.5 || (t.gx >= 35.5 && t.gy >= -3.5)) continue;
    backOps.push({
      depth: t.gx + t.gy,
      draw: () => drawGroundedTree(octx, t, bakeOriginX, bakeOriginY, bakeZoom, noClipW, noClipH),
    });
  }
  backOps.sort((a, b) => a.depth - b.depth);
  for (const op of backOps) op.draw();

  // Subtle world-space atmospheric tint over the distant urban district
  octx.save();
  pathWorldIsoRectAtZ(octx, env.minX, env.minY, envW, envH, GROUND_ELEVATION_Z, bakeOriginX, bakeOriginY, bakeZoom);
  octx.fillStyle = 'rgba(196, 218, 236, 0.14)';
  octx.fill();
  octx.restore();

  // Full 42-story HQ Tower structural shaft + foreground city
  const metrics = getVirtualTowerMapMetrics(gridW, gridH, bakeZoom);
  drawContinuousHQTowerShaft(octx, gridW, gridH, 1.25, metrics.elevatorLobbyBounds, bakeOriginX, bakeOriginY, bakeZoom, noClipH);
  drawForegroundCityInFrontOfTowerShaft(octx, bakeOriginX, bakeOriginY, bakeZoom, noClipW, noClipH);

  virtualCityWorldCache = {
    canvas,
    width,
    height,
    bakeOriginX,
    bakeOriginY,
    bakeZoom,
    gridW,
    gridH,
  };
  return virtualCityWorldCache;
}

function ensureVirtualFloor42WorldCache(params: {
  gridW: number;
  gridH: number;
  unlockedBounds: FloorplateRect;
  buildMode: boolean;
}): VirtualFloor42WorldCache | null {
  const { gridW, gridH, unlockedBounds, buildMode } = params;
  const ubKey = `${unlockedBounds.minX},${unlockedBounds.minY},${unlockedBounds.maxX},${unlockedBounds.maxY}`;
  if (
    virtualFloor42WorldCache &&
    virtualFloor42WorldCache.gridW === gridW &&
    virtualFloor42WorldCache.gridH === gridH &&
    virtualFloor42WorldCache.ubKey === ubKey &&
    virtualFloor42WorldCache.buildMode === buildMode
  ) {
    return virtualFloor42WorldCache;
  }

  const bakeZoom = 1.0;
  const metrics = getVirtualTowerMapMetrics(gridW, gridH, bakeZoom);
  const lb = metrics.elevatorLobbyBounds;
  const tb = metrics.skyTerraceBounds;
  const apron = 1.25;

  const corners = [
    gridToScreen(-apron, -apron, 0, 0, bakeZoom),
    gridToScreen(gridW + apron, -apron, 0, 0, bakeZoom),
    gridToScreen(gridW + apron, gridH + apron, 0, 0, bakeZoom),
    gridToScreen(-apron, gridH + apron, 0, 0, bakeZoom),
    gridToScreen(lb.minX, lb.maxY, 0, 0, bakeZoom),
    gridToScreen(lb.maxX, lb.maxY, 0, 0, bakeZoom),
    gridToScreen(tb.maxX, tb.minY, 0, 0, bakeZoom),
    gridToScreen(tb.maxX, tb.maxY, 0, 0, bakeZoom),
  ];
  let minSx = Infinity;
  let maxSx = -Infinity;
  let minSy = Infinity;
  let maxSy = -Infinity;
  for (const pt of corners) {
    if (pt.sx < minSx) minSx = pt.sx;
    if (pt.sx > maxSx) maxSx = pt.sx;
    if (pt.sy < minSy) minSy = pt.sy;
    if (pt.sy > maxSy) maxSy = pt.sy;
  }
  const sidePad = 96;
  const topPad = 180;
  const bottomPad = 96;
  const minX = Math.floor(minSx - sidePad);
  const minY = Math.floor(minSy - topPad);
  const width = Math.max(16, Math.ceil(maxSx + sidePad) - minX);
  const height = Math.max(16, Math.ceil(maxSy + bottomPad) - minY);
  const bakeOriginX = -minX;
  const bakeOriginY = -minY;

  const canvas = virtualFloor42WorldCache?.canvas ?? document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const octx = canvas.getContext('2d');
  if (!octx) return null;

  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, width, height);

  const pOuterN = gridToScreen(-apron, -apron, bakeOriginX, bakeOriginY, bakeZoom);
  const pOuterE = gridToScreen(gridW, -apron, bakeOriginX, bakeOriginY, bakeZoom);
  const pOuterW = gridToScreen(-apron, gridH, bakeOriginX, bakeOriginY, bakeZoom);
  const pN = gridToScreen(0, 0, bakeOriginX, bakeOriginY, bakeZoom);
  const pS = gridToScreen(gridW, gridH, bakeOriginX, bakeOriginY, bakeZoom);
  const slabH = 14 * bakeZoom;
  const backCurtainH = 98 * bakeZoom;
  const soffitDepth = 16 * bakeZoom;

  octx.save();

  // Sky Loggia
  {
    const tW = tb.maxX - tb.minX;
    const tH = tb.maxY - tb.minY;
    drawWorldPrismZ(octx, tb.minX, tb.minY, tW, tH, OFFICE_ELEVATION_Z - 14, 14, bakeOriginX, bakeOriginY, bakeZoom, {
      top: '#d4b894',
      sw: '#94a3b8',
      se: '#64748b',
      stroke: '#334155',
    });
    octx.strokeStyle = 'rgba(104, 68, 36, 0.28)';
    octx.lineWidth = Math.max(0.55, 0.85 * bakeZoom);
    for (let y = tb.minY + 0.5; y < tb.maxY; y += 0.5) {
      const a = gridToScreen(tb.minX, y, bakeOriginX, bakeOriginY, bakeZoom);
      const b = gridToScreen(tb.maxX, y, bakeOriginX, bakeOriginY, bakeZoom);
      octx.beginPath();
      octx.moveTo(a.sx, a.sy);
      octx.lineTo(b.sx, b.sy);
      octx.stroke();
    }
    for (const py of [tb.minY + 0.8, tb.minY + 4.8, tb.minY + 10.2, tb.maxY - 2.2]) {
      drawWorldPrismZ(octx, tb.maxX - 1.1, py, 0.85, 1.35, OFFICE_ELEVATION_Z, 8, bakeOriginX, bakeOriginY, bakeZoom, {
        top: '#84cc16',
        sw: '#4d7c0f',
        se: '#3f6212',
        stroke: '#1e293b',
      });
    }
  }

  // Elevator Lobby & Stair Core
  {
    const lW = lb.maxX - lb.minX;
    const lH = lb.maxY - lb.minY;
    drawWorldPrismZ(octx, lb.minX, lb.minY, lW, lH, OFFICE_ELEVATION_Z - 14, 14, bakeOriginX, bakeOriginY, bakeZoom, {
      top: '#ede8df',
      sw: '#94a3b8',
      se: '#64748b',
      stroke: '#334155',
    });
    const lobbyWallH = 44 * bakeZoom;
    const lbNW = gridToScreen(lb.minX, lb.minY, bakeOriginX, bakeOriginY, bakeZoom);
    const lbSW = gridToScreen(lb.minX, lb.maxY, bakeOriginX, bakeOriginY, bakeZoom);
    octx.beginPath();
    octx.moveTo(lbNW.sx, lbNW.sy);
    octx.lineTo(lbSW.sx, lbSW.sy);
    octx.lineTo(lbSW.sx, lbSW.sy - lobbyWallH);
    octx.lineTo(lbNW.sx, lbNW.sy - lobbyWallH);
    octx.closePath();
    octx.fillStyle = 'rgba(203, 213, 225, 0.9)';
    octx.fill();
    octx.strokeStyle = '#334155';
    octx.lineWidth = Math.max(0.9, 1.2 * bakeZoom);
    octx.stroke();

    const liftXs = [lb.minX + 1.4, lb.minX + 3.4, lb.minX + 5.6, lb.minX + 7.6];
    for (const lx of liftXs) {
      drawWorldPrismZ(octx, lx, lb.maxY - 1.35, 1.4, 1.0, OFFICE_ELEVATION_Z, 38, bakeOriginX, bakeOriginY, bakeZoom, {
        top: '#cbd5e1',
        sw: '#64748b',
        se: '#334155',
        stroke: '#0f172a',
      });
      const doorBase = gridToScreen(lx + 0.7, lb.maxY - 1.35, bakeOriginX, bakeOriginY, bakeZoom);
      octx.fillStyle = '#94a3b8';
      octx.fillRect(doorBase.sx - 10 * bakeZoom, doorBase.sy - 28 * bakeZoom, 20 * bakeZoom, 26 * bakeZoom);
      octx.strokeStyle = '#1e293b';
      octx.lineWidth = Math.max(0.8, 1.1 * bakeZoom);
      octx.strokeRect(doorBase.sx - 10 * bakeZoom, doorBase.sy - 28 * bakeZoom, 20 * bakeZoom, 26 * bakeZoom);
    }

    const stairX = lb.maxX - 2.4;
    for (let step = 0; step < 5; step++) {
      drawWorldPrismZ(octx, stairX, lb.minY + 0.7 + step * 0.5, 1.8, 0.45, OFFICE_ELEVATION_Z, 2 + step * 2.5, bakeOriginX, bakeOriginY, bakeZoom, {
        top: '#cbd5e1',
        sw: '#94a3b8',
        se: '#64748b',
        stroke: '#475569',
      });
    }
    for (const px of [lb.minX + 0.2, lb.maxX - 4.1]) {
      drawWorldPrismZ(octx, px, lb.minY + 0.2, 0.9, 0.9, OFFICE_ELEVATION_Z, 9, bakeOriginX, bakeOriginY, bakeZoom, {
        top: '#4ade80',
        sw: '#15803d',
        se: '#166534',
        stroke: '#1e293b',
      });
    }
  }

  // Back Curtain Wall & Mullions
  {
    octx.beginPath();
    octx.moveTo(pOuterW.sx, pOuterW.sy);
    octx.lineTo(pOuterN.sx, pOuterN.sy);
    octx.lineTo(pOuterN.sx, pOuterN.sy - backCurtainH);
    octx.lineTo(pOuterW.sx, pOuterW.sy - backCurtainH);
    octx.closePath();
    octx.fillStyle = 'rgba(219, 238, 250, 0.56)';
    octx.fill();
    octx.strokeStyle = '#1e293b';
    octx.lineWidth = Math.max(1.2, 1.8 * bakeZoom);
    octx.stroke();

    octx.beginPath();
    octx.moveTo(pOuterN.sx, pOuterN.sy);
    octx.lineTo(pOuterE.sx, pOuterE.sy);
    octx.lineTo(pOuterE.sx, pOuterE.sy - backCurtainH);
    octx.lineTo(pOuterN.sx, pOuterN.sy - backCurtainH);
    octx.closePath();
    octx.fillStyle = 'rgba(186, 224, 245, 0.46)';
    octx.fill();
    octx.stroke();

    const glassGrad = octx.createLinearGradient(0, pOuterN.sy - backCurtainH, 0, pOuterW.sy);
    glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    glassGrad.addColorStop(0.6, 'rgba(255, 255, 255, 0.08)');
    glassGrad.addColorStop(1, 'rgba(148, 163, 184, 0.14)');
    octx.fillStyle = glassGrad;
    octx.fill();

    for (const frac of [0.32, 0.76]) {
      const th = backCurtainH * frac;
      octx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
      octx.lineWidth = Math.max(0.8, 1.3 * bakeZoom);
      octx.beginPath();
      octx.moveTo(pOuterW.sx, pOuterW.sy - th);
      octx.lineTo(pOuterN.sx, pOuterN.sy - th);
      octx.lineTo(pOuterE.sx, pOuterE.sy - th);
      octx.stroke();
    }

    for (let i = 0; i <= gridW; i += 1) {
      const pt = gridToScreen(i, -apron, bakeOriginX, bakeOriginY, bakeZoom);
      const isCol = i === 0 || i === gridW || i % 8 === 0;
      octx.strokeStyle = isCol ? '#1e293b' : 'rgba(51, 65, 85, 0.36)';
      octx.lineWidth = isCol ? Math.max(2.2, 3.6 * bakeZoom) : Math.max(0.65, 1.0 * bakeZoom);
      octx.beginPath();
      octx.moveTo(pt.sx, pt.sy);
      octx.lineTo(pt.sx, pt.sy - backCurtainH);
      octx.stroke();
      if (isCol && i > 0 && i < gridW) {
        drawWorldPrismZ(octx, i - 0.42, -apron + 0.14, 0.84, 0.84, OFFICE_ELEVATION_Z, 98, bakeOriginX, bakeOriginY, bakeZoom, {
          top: '#f1f5f9',
          sw: '#d4dbe4',
          se: '#aeb9c7',
          stroke: '#334155',
        });
      }
    }
    for (let j = 0; j <= gridH; j += 1) {
      const pt = gridToScreen(-apron, j, bakeOriginX, bakeOriginY, bakeZoom);
      const isCol = j === 0 || j === gridH || j % 8 === 0;
      octx.strokeStyle = isCol ? '#1e293b' : 'rgba(51, 65, 85, 0.36)';
      octx.lineWidth = isCol ? Math.max(2.2, 3.6 * bakeZoom) : Math.max(0.65, 1.0 * bakeZoom);
      octx.beginPath();
      octx.moveTo(pt.sx, pt.sy);
      octx.lineTo(pt.sx, pt.sy - backCurtainH);
      octx.stroke();
      if (isCol && j > 0 && j < gridH) {
        drawWorldPrismZ(octx, -apron + 0.14, j - 0.42, 0.84, 0.84, OFFICE_ELEVATION_Z, 98, bakeOriginX, bakeOriginY, bakeZoom, {
          top: '#f1f5f9',
          sw: '#d4dbe4',
          se: '#aeb9c7',
          stroke: '#334155',
        });
      }
    }

    const pSoffitInN = gridToScreen(0, 0, bakeOriginX, bakeOriginY, bakeZoom);
    const pSoffitInW = gridToScreen(0, gridH, bakeOriginX, bakeOriginY, bakeZoom);
    const pSoffitInE = gridToScreen(gridW, 0, bakeOriginX, bakeOriginY, bakeZoom);
    octx.beginPath();
    octx.moveTo(pOuterW.sx, pOuterW.sy - backCurtainH);
    octx.lineTo(pOuterN.sx, pOuterN.sy - backCurtainH);
    octx.lineTo(pOuterE.sx, pOuterE.sy - backCurtainH);
    octx.lineTo(pSoffitInE.sx, pSoffitInE.sy - backCurtainH + soffitDepth);
    octx.lineTo(pSoffitInN.sx, pSoffitInN.sy - backCurtainH + soffitDepth);
    octx.lineTo(pSoffitInW.sx, pSoffitInW.sy - backCurtainH + soffitDepth);
    octx.closePath();
    octx.fillStyle = '#e2e8f0';
    octx.fill();
    octx.strokeStyle = '#1e293b';
    octx.lineWidth = Math.max(1.2, 1.7 * bakeZoom);
    octx.stroke();
  }

  // Perimeter Gallery & Main Floorplate Slab
  {
    octx.beginPath();
    octx.moveTo(pOuterN.sx, pOuterN.sy);
    octx.lineTo(pOuterE.sx, pOuterE.sy);
    octx.lineTo(pS.sx, pS.sy);
    octx.lineTo(pOuterW.sx, pOuterW.sy);
    octx.closePath();
    octx.fillStyle = '#d7cfc2';
    octx.fill();
    octx.strokeStyle = '#64748b';
    octx.lineWidth = Math.max(1, 1.3 * bakeZoom);
    octx.stroke();

    pathIsoDiamond(octx, 0, 0, gridW, gridH, bakeOriginX, bakeOriginY, bakeZoom);
    const baseGrad = octx.createLinearGradient(pN.sx, pN.sy, pS.sx, pS.sy);
    baseGrad.addColorStop(0, '#eeeae2');
    baseGrad.addColorStop(0.5, '#e6e1d7');
    baseGrad.addColorStop(1, '#ddd7cb');
    octx.fillStyle = baseGrad;
    octx.fill();
    octx.strokeStyle = '#475569';
    octx.lineWidth = Math.max(1.0, 1.4 * bakeZoom);
    octx.stroke();

    const wingInlays: Array<{ x: number; y: number; w: number; h: number; fill: string }> = [
      { x: 1, y: 1, w: 13, h: 13, fill: 'rgba(203, 213, 225, 0.22)' },
      { x: 18, y: 1, w: 13, h: 13, fill: 'rgba(186, 230, 253, 0.18)' },
      { x: 1, y: 18, w: 13, h: 13, fill: 'rgba(253, 230, 138, 0.16)' },
      { x: 18, y: 18, w: 13, h: 13, fill: 'rgba(167, 243, 208, 0.18)' },
    ];
    for (const inlay of wingInlays) {
      pathIsoDiamond(octx, inlay.x, inlay.y, inlay.w, inlay.h, bakeOriginX, bakeOriginY, bakeZoom);
      octx.fillStyle = inlay.fill;
      octx.fill();
    }

    const spineMinX = Math.floor(gridW * 0.5) - 1;
    const spineMinY = Math.floor(gridH * 0.5) - 1;
    pathIsoDiamond(octx, spineMinX, 0, 2, gridH, bakeOriginX, bakeOriginY, bakeZoom);
    octx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    octx.fill();
    pathIsoDiamond(octx, 0, spineMinY, gridW, 2, bakeOriginX, bakeOriginY, bakeZoom);
    octx.fill();

    octx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
    octx.lineWidth = Math.max(0.7, 1.0 * bakeZoom);
    for (const xEdge of [spineMinX, spineMinX + 2]) {
      const a = gridToScreen(xEdge, 0, bakeOriginX, bakeOriginY, bakeZoom);
      const b = gridToScreen(xEdge, gridH, bakeOriginX, bakeOriginY, bakeZoom);
      octx.beginPath();
      octx.moveTo(a.sx, a.sy);
      octx.lineTo(b.sx, b.sy);
      octx.stroke();
    }
    for (const yEdge of [spineMinY, spineMinY + 2]) {
      const a = gridToScreen(0, yEdge, bakeOriginX, bakeOriginY, bakeZoom);
      const b = gridToScreen(gridW, yEdge, bakeOriginX, bakeOriginY, bakeZoom);
      octx.beginPath();
      octx.moveTo(a.sx, a.sy);
      octx.lineTo(b.sx, b.sy);
      octx.stroke();
    }

    for (const [hx, hy] of [
      [Math.floor(gridW * 0.5), Math.floor(gridH * 0.5)],
      [8, 8],
      [24, 8],
      [8, 24],
      [24, 24],
    ]) {
      const pt = gridToScreen(hx, hy, bakeOriginX, bakeOriginY, bakeZoom);
      octx.fillStyle = 'rgba(15, 118, 110, 0.14)';
      octx.beginPath();
      octx.ellipse(pt.sx, pt.sy, 14 * bakeZoom, 7 * bakeZoom, 0, 0, Math.PI * 2);
      octx.fill();
    }

    const ubW = unlockedBounds.maxX - unlockedBounds.minX;
    const ubH = unlockedBounds.maxY - unlockedBounds.minY;
    const ubN = gridToScreen(unlockedBounds.minX, unlockedBounds.minY, bakeOriginX, bakeOriginY, bakeZoom);
    const ubS = gridToScreen(unlockedBounds.maxX, unlockedBounds.maxY, bakeOriginX, bakeOriginY, bakeZoom);
    pathIsoDiamond(octx, unlockedBounds.minX, unlockedBounds.minY, ubW, ubH, bakeOriginX, bakeOriginY, bakeZoom);
    const activeGrad = octx.createLinearGradient(ubN.sx, ubN.sy, ubS.sx, ubS.sy);
    activeGrad.addColorStop(0, '#faf8f4');
    activeGrad.addColorStop(0.5, '#f5f2ec');
    activeGrad.addColorStop(1, '#eee9e0');
    octx.fillStyle = activeGrad;
    octx.fill();

    // 32x32 checkerboard & crisp grid lines
    octx.fillStyle = buildMode ? 'rgba(15, 118, 110, 0.05)' : 'rgba(71, 62, 52, 0.028)';
    octx.beginPath();
    for (let gy = 0; gy < gridH; gy += 1) {
      for (let gx = 0; gx < gridW; gx += 1) {
        if ((gx + gy) % 2 !== 0) continue;
        const tN = gridToScreen(gx, gy, bakeOriginX, bakeOriginY, bakeZoom);
        const tE = gridToScreen(gx + 1, gy, bakeOriginX, bakeOriginY, bakeZoom);
        const tS = gridToScreen(gx + 1, gy + 1, bakeOriginX, bakeOriginY, bakeZoom);
        const tW = gridToScreen(gx, gy + 1, bakeOriginX, bakeOriginY, bakeZoom);
        octx.moveTo(tN.sx, tN.sy);
        octx.lineTo(tE.sx, tE.sy);
        octx.lineTo(tS.sx, tS.sy);
        octx.lineTo(tW.sx, tW.sy);
        octx.closePath();
      }
    }
    octx.fill();

    octx.strokeStyle = buildMode ? 'rgba(15, 118, 110, 0.32)' : 'rgba(87, 83, 78, 0.26)';
    octx.lineWidth = Math.max(0.6, 0.85 * bakeZoom);
    octx.beginPath();
    for (let gx = 0; gx <= gridW; gx += 1) {
      const a = gridToScreen(gx, 0, bakeOriginX, bakeOriginY, bakeZoom);
      const b = gridToScreen(gx, gridH, bakeOriginX, bakeOriginY, bakeZoom);
      octx.moveTo(a.sx, a.sy);
      octx.lineTo(b.sx, b.sy);
    }
    for (let gy = 0; gy <= gridH; gy += 1) {
      const a = gridToScreen(0, gy, bakeOriginX, bakeOriginY, bakeZoom);
      const b = gridToScreen(gridW, gy, bakeOriginX, bakeOriginY, bakeZoom);
      octx.moveTo(a.sx, a.sy);
      octx.lineTo(b.sx, b.sy);
    }
    octx.stroke();

    octx.strokeStyle = buildMode ? 'rgba(15, 118, 110, 0.42)' : 'rgba(68, 64, 60, 0.32)';
    octx.lineWidth = Math.max(1.0, 1.35 * bakeZoom);
    octx.beginPath();
    for (let gx = 0; gx <= gridW; gx += 8) {
      const a = gridToScreen(gx, 0, bakeOriginX, bakeOriginY, bakeZoom);
      const b = gridToScreen(gx, gridH, bakeOriginX, bakeOriginY, bakeZoom);
      octx.moveTo(a.sx, a.sy);
      octx.lineTo(b.sx, b.sy);
    }
    for (let gy = 0; gy <= gridH; gy += 8) {
      const a = gridToScreen(0, gy, bakeOriginX, bakeOriginY, bakeZoom);
      const b = gridToScreen(gridW, gy, bakeOriginX, bakeOriginY, bakeZoom);
      octx.moveTo(a.sx, a.sy);
      octx.lineTo(b.sx, b.sy);
    }
    octx.stroke();

    // Structural Concrete Floor Slab Rim
    octx.beginPath();
    octx.moveTo(pOuterW.sx, pOuterW.sy);
    octx.lineTo(pS.sx, pS.sy);
    octx.lineTo(pS.sx, pS.sy + slabH);
    octx.lineTo(pOuterW.sx, pOuterW.sy + slabH);
    octx.closePath();
    octx.fillStyle = '#e5e9ee';
    octx.fill();
    octx.strokeStyle = '#1e293b';
    octx.lineWidth = Math.max(1, 1.4 * bakeZoom);
    octx.stroke();

    octx.beginPath();
    octx.moveTo(pS.sx, pS.sy);
    octx.lineTo(pOuterE.sx, pOuterE.sy);
    octx.lineTo(pOuterE.sx, pOuterE.sy + slabH);
    octx.lineTo(pS.sx, pS.sy + slabH);
    octx.closePath();
    octx.fillStyle = '#bcc6d2';
    octx.fill();
    octx.stroke();
  }

  octx.restore();

  virtualFloor42WorldCache = {
    canvas,
    width,
    height,
    bakeOriginX,
    bakeOriginY,
    bakeZoom,
    gridW,
    gridH,
    ubKey,
    buildMode,
  };
  return virtualFloor42WorldCache;
}

/**
 * Draws the complete Virtual Studio sky, surrounding city towers, and Floor-42 floorplate
 * using permanent full-world static caches (zero viewport clipping, zero progressive loading,
 * zero cache rebuilds during zoom or pan).
 */
export function drawCachedVirtualTowerBackdrop(params: {
  ctx: CanvasRenderingContext2D;
  canvasW: number;
  canvasH: number;
  cssW: number;
  cssH: number;
  gridW: number;
  gridH: number;
  unlockedBounds: FloorplateRect;
  originX: number;
  originY: number;
  zoom: number;
  buildMode: boolean;
  isCameraMoving: boolean;
}): void {
  const {
    ctx,
    cssW,
    cssH,
    gridW,
    gridH,
    unlockedBounds,
    originX,
    originY,
    zoom,
    buildMode,
  } = params;

  // 1. Live full-viewport daylight sky & horizon gradient
  drawVirtualTowerSkyBackdropOnly({
    ctx,
    viewportW: cssW,
    viewportH: cssH,
    originX,
    originY,
    zoom,
  });

  // 2. Complete full-world City + 42F HQ Shaft (single drawImage, zero rebuilds on zoom/pan)
  const cityCache = ensureVirtualCityWorldCache(gridW, gridH);
  if (cityCache) {
    const cityScale = zoom / cityCache.bakeZoom;
    const cityDx = originX - cityCache.bakeOriginX * cityScale;
    const cityDy = originY - cityCache.bakeOriginY * cityScale;
    ctx.drawImage(
      cityCache.canvas,
      cityDx,
      cityDy,
      cityCache.width * cityScale,
      cityCache.height * cityScale
    );
  } else {
    drawVirtualTowerSkyContext({
      ctx,
      viewportW: cssW,
      viewportH: cssH,
      gridW,
      gridH,
      originX,
      originY,
      zoom,
    });
  }

  // 3. Complete full-world Floor-42 Architectural Deck & 32x32 Grid (single drawImage)
  const floorCache = ensureVirtualFloor42WorldCache({
    gridW,
    gridH,
    unlockedBounds,
    buildMode,
  });
  if (floorCache) {
    const floorScale = zoom / floorCache.bakeZoom;
    const floorDx = originX - floorCache.bakeOriginX * floorScale;
    const floorDy = originY - floorCache.bakeOriginY * floorScale;
    ctx.drawImage(
      floorCache.canvas,
      floorDx,
      floorDy,
      floorCache.width * floorScale,
      floorCache.height * floorScale
    );

    // Keep 32x32 grid lines razor-sharp when zoomed in past 1.0x
    if (zoom > 1.02) {
      ctx.save();
      ctx.strokeStyle = buildMode ? 'rgba(15, 118, 110, 0.32)' : 'rgba(87, 83, 78, 0.28)';
      ctx.lineWidth = Math.max(0.7, 0.85 * zoom);
      ctx.beginPath();
      for (let gx = 0; gx <= gridW; gx += 1) {
        const a = gridToScreen(gx, 0, originX, originY, zoom);
        const b = gridToScreen(gx, gridH, originX, originY, zoom);
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
      }
      for (let gy = 0; gy <= gridH; gy += 1) {
        const a = gridToScreen(0, gy, originX, originY, zoom);
        const b = gridToScreen(gridW, gy, originX, originY, zoom);
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
      }
      ctx.stroke();
      ctx.restore();
    }
  } else {
    drawVirtualOfficeFloorMap({
      ctx,
      gridW,
      gridH,
      unlockedBounds,
      originX,
      originY,
      zoom,
      buildMode,
      viewportW: cssW,
      viewportH: cssH,
    });
  }
}

export { HQ_TOWER_PARCEL, ISO_TILE_H, ISO_TILE_W };
