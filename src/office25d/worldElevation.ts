import { ISO_TILE_H, ISO_TILE_W } from './isoMath';

/**
 * Canonical Architectural World-Space Elevation System (X, Y, Z)
 *
 * Separates:
 *  - Horizontal world coordinates (wx, wy) aligned with the 32x32 construction grid [0..32] x [0..32]
 *  - Vertical world elevation (wz) measured upward from street ground level (Z = 0)
 *  - Architectural floor index (Floor 0 = ground, Floor 42 = Virtual Studio interior)
 *
 * Projection invariant:
 *  When wz === OFFICE_ELEVATION_Z (Floor 42), projectWorld3D(gx, gy, OFFICE_ELEVATION_Z, ...)
 *  produces the EXACT same (sx, sy) screen pixels as 2D gridToScreen(gx, gy, ...),
 *  guaranteeing 100% compatibility with existing 32x32 office tiles, hit-testing,
 *  furniture footprints, collision, and A* pathfinding.
 */

export const STANDARD_FLOOR_HEIGHT_M = 3.8;
export const STANDARD_FLOOR_HEIGHT_PX = 24;
export const GROUND_ELEVATION_Z = 0;
export const OFFICE_FLOOR_INDEX = 42;
export const OFFICE_ELEVATION_Z = OFFICE_FLOOR_INDEX * STANDARD_FLOOR_HEIGHT_PX; // 1,008 world-Z px = 159.6m

/**
 * Physical Space (Urban Residential Apartment) World-Space Elevation Constants.
 * Uses the exact same world-space (X, Y, Z) projection engine anchored at Floor 4 (3 full residential stories
 * below the player's apartment floor slab, plus foundation plinth, descending continuously to ground Z = 0).
 */
export const PHYSICAL_FLOOR_HEIGHT_M = 3.2;
export const PHYSICAL_FLOOR_HEIGHT_PX = 44;
export const PHYSICAL_APARTMENT_FLOOR_INDEX = 4; // Floor 4 (Ground Floor 1 + Floor 2 + Floor 3 below)
export const PHYSICAL_APARTMENT_SLAB_PX = 13;
export const PHYSICAL_APARTMENT_PLINTH_PX = 9;
export const PHYSICAL_APARTMENT_LOWER_STORIES = 3;
export const PHYSICAL_APARTMENT_ELEVATION_Z =
  PHYSICAL_APARTMENT_LOWER_STORIES * PHYSICAL_FLOOR_HEIGHT_PX +
  PHYSICAL_APARTMENT_SLAB_PX +
  PHYSICAL_APARTMENT_PLINTH_PX; // 154 world-Z px (3 stories + slab + stone plinth)

export const PHYSICAL_HQ_FLOOR_HEIGHT_PX = 48;
export const PHYSICAL_HQ_SLAB_PX = 15;
export const PHYSICAL_HQ_ELEVATION_Z =
  PHYSICAL_APARTMENT_LOWER_STORIES * PHYSICAL_HQ_FLOOR_HEIGHT_PX +
  PHYSICAL_HQ_SLAB_PX +
  PHYSICAL_APARTMENT_PLINTH_PX; // 168 world-Z px

export function floorsToWorldZ(floors: number, floorHeightPx = STANDARD_FLOOR_HEIGHT_PX): number {
  return floors * floorHeightPx;
}

export function worldZToFloors(wz: number, floorHeightPx = STANDARD_FLOOR_HEIGHT_PX): number {
  return wz / floorHeightPx;
}

export function worldZToMeters(
  wz: number,
  floorHeightPx = STANDARD_FLOOR_HEIGHT_PX,
  floorHeightM = STANDARD_FLOOR_HEIGHT_M
): number {
  return (wz / floorHeightPx) * floorHeightM;
}

/**
 * Projects a 3D world point (wx, wy, wz) into isometric screen space anchored at anchorElevationZ
 * (defaults to Virtual Studio's Floor 42 OFFICE_ELEVATION_Z; pass PHYSICAL_APARTMENT_ELEVATION_Z for Physical Space).
 * Increasing wz moves upward on screen (-sy); street ground (wz = 0) sits anchorElevationZ * zoom pixels below anchor.
 */
export function projectWorld3D(
  wx: number,
  wy: number,
  wz: number,
  originX: number,
  originY: number,
  zoom: number,
  anchorElevationZ = OFFICE_ELEVATION_Z
): { sx: number; sy: number } {
  const halfW = ISO_TILE_W * 0.5 * zoom;
  const halfH = ISO_TILE_H * 0.5 * zoom;
  const zOffsetPx = (wz - anchorElevationZ) * zoom;
  return {
    sx: originX + (wx - wy) * halfW,
    sy: originY + (wx + wy) * halfH - zOffsetPx,
  };
}

/**
 * Inverse projection from screen (sx, sy) to horizontal world coordinates (wx, wy) on an arbitrary elevation plane wz.
 */
export function screenToWorldAtZ(
  sx: number,
  sy: number,
  wz: number,
  originX: number,
  originY: number,
  zoom: number,
  anchorElevationZ = OFFICE_ELEVATION_Z
): { wx: number; wy: number } {
  const halfW = ISO_TILE_W * 0.5 * zoom;
  const halfH = ISO_TILE_H * 0.5 * zoom;
  const zOffsetPx = (wz - anchorElevationZ) * zoom;
  const dx = (sx - originX) / halfW;
  const dy = (sy + zOffsetPx - originY) / halfH;
  return {
    wx: (dx + dy) * 0.5,
    wy: (dy - dx) * 0.5,
  };
}

/**
 * Traces an isometric rectangle [wx..wx+w] x [wy..wy+h] at exact world elevation wz.
 */
export function pathWorldIsoRectAtZ(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  w: number,
  h: number,
  wz: number,
  originX: number,
  originY: number,
  zoom: number,
  anchorElevationZ = OFFICE_ELEVATION_Z
): void {
  const pN = projectWorld3D(wx, wy, wz, originX, originY, zoom, anchorElevationZ);
  const pE = projectWorld3D(wx + w, wy, wz, originX, originY, zoom, anchorElevationZ);
  const pS = projectWorld3D(wx + w, wy + h, wz, originX, originY, zoom, anchorElevationZ);
  const pW = projectWorld3D(wx, wy + h, wz, originX, originY, zoom, anchorElevationZ);
  ctx.beginPath();
  ctx.moveTo(pN.sx, pN.sy);
  ctx.lineTo(pE.sx, pE.sy);
  ctx.lineTo(pS.sx, pS.sy);
  ctx.lineTo(pW.sx, pW.sy);
  ctx.closePath();
}

/**
 * Draws a solid 3D isometric box spanning [wx..wx+w] x [wy..wy+h] x [zBottom..zBottom+zHeight]
 * in true world-space coordinates.
 */
export function drawWorldPrismZ(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  w: number,
  h: number,
  zBottom: number,
  zHeight: number,
  originX: number,
  originY: number,
  zoom: number,
  colors: { top: string; sw: string; se: string; stroke?: string },
  anchorElevationZ = OFFICE_ELEVATION_Z
): void {
  const zTop = zBottom + zHeight;
  const nTop = projectWorld3D(wx, wy, zTop, originX, originY, zoom, anchorElevationZ);
  const eTop = projectWorld3D(wx + w, wy, zTop, originX, originY, zoom, anchorElevationZ);
  const sTop = projectWorld3D(wx + w, wy + h, zTop, originX, originY, zoom, anchorElevationZ);
  const wTop = projectWorld3D(wx, wy + h, zTop, originX, originY, zoom, anchorElevationZ);

  const eBot = projectWorld3D(wx + w, wy, zBottom, originX, originY, zoom, anchorElevationZ);
  const sBot = projectWorld3D(wx + w, wy + h, zBottom, originX, originY, zoom, anchorElevationZ);
  const wBot = projectWorld3D(wx, wy + h, zBottom, originX, originY, zoom, anchorElevationZ);

  // SW visible vertical facade (y = wy + h)
  ctx.beginPath();
  ctx.moveTo(wTop.sx, wTop.sy);
  ctx.lineTo(sTop.sx, sTop.sy);
  ctx.lineTo(sBot.sx, sBot.sy);
  ctx.lineTo(wBot.sx, wBot.sy);
  ctx.closePath();
  ctx.fillStyle = colors.sw;
  ctx.fill();
  if (colors.stroke) {
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = Math.max(0.65, 0.95 * zoom);
    ctx.stroke();
  }

  // SE visible vertical facade (x = wx + w)
  ctx.beginPath();
  ctx.moveTo(sTop.sx, sTop.sy);
  ctx.lineTo(eTop.sx, eTop.sy);
  ctx.lineTo(eBot.sx, eBot.sy);
  ctx.lineTo(sBot.sx, sBot.sy);
  ctx.closePath();
  ctx.fillStyle = colors.se;
  ctx.fill();
  if (colors.stroke) {
    ctx.stroke();
  }

  // Top horizontal face (z = zTop)
  ctx.beginPath();
  ctx.moveTo(nTop.sx, nTop.sy);
  ctx.lineTo(eTop.sx, eTop.sy);
  ctx.lineTo(sTop.sx, sTop.sy);
  ctx.lineTo(wTop.sx, wTop.sy);
  ctx.closePath();
  ctx.fillStyle = colors.top;
  ctx.fill();
  if (colors.stroke) {
    ctx.stroke();
  }
}

/**
 * Draws a crisp directional cast shadow + tight ambient-occlusion contact skirt anchored
 * to the building footprint on its ground parcel (zGround).
 * Sun direction comes from upper-west/south-west, casting grounded shadows toward +X / -Y (east-northeast).
 */
export function drawGroundedBuildingShadow(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  w: number,
  h: number,
  zGround: number,
  buildingHeightZ: number,
  originX: number,
  originY: number,
  zoom: number,
  alpha = 0.24,
  anchorElevationZ = OFFICE_ELEVATION_Z,
  floorHeightPx = STANDARD_FLOOR_HEIGHT_PX
): void {
  // Subtle directional shadow length capped cleanly so it grounds the base without flooding streets
  const shadowLenTiles = Math.min(3.6, Math.max(0.85, (buildingHeightZ / floorHeightPx) * 0.42));
  const dx = shadowLenTiles * 0.85;
  const dy = -shadowLenTiles * 0.35;

  const pN = projectWorld3D(wx, wy, zGround, originX, originY, zoom, anchorElevationZ);
  const pS = projectWorld3D(wx + w, wy + h, zGround, originX, originY, zoom, anchorElevationZ);
  const pW = projectWorld3D(wx, wy + h, zGround, originX, originY, zoom, anchorElevationZ);

  const pN2 = projectWorld3D(wx + dx, wy + dy, zGround, originX, originY, zoom, anchorElevationZ);
  const pE2 = projectWorld3D(wx + w + dx, wy + dy, zGround, originX, originY, zoom, anchorElevationZ);
  const pS2 = projectWorld3D(wx + w + dx, wy + h + dy, zGround, originX, originY, zoom, anchorElevationZ);

  // Directional cast shadow polygon on the parcel ground plane
  ctx.beginPath();
  ctx.moveTo(pN.sx, pN.sy);
  ctx.lineTo(pN2.sx, pN2.sy);
  ctx.lineTo(pE2.sx, pE2.sy);
  ctx.lineTo(pS2.sx, pS2.sy);
  ctx.lineTo(pS.sx, pS.sy);
  ctx.lineTo(pW.sx, pW.sy);
  ctx.closePath();
  ctx.fillStyle = `rgba(15, 23, 42, ${alpha})`;
  ctx.fill();

  // Tight ambient-occlusion contact skirt right along the building's base perimeter at zGround
  const aoPad = 0.18;
  pathWorldIsoRectAtZ(
    ctx,
    wx - aoPad,
    wy - aoPad,
    w + aoPad * 2,
    h + aoPad * 2,
    zGround,
    originX,
    originY,
    zoom,
    anchorElevationZ
  );
  ctx.fillStyle = `rgba(15, 23, 42, ${Math.min(0.42, alpha * 1.45)})`;
  ctx.fill();
}
