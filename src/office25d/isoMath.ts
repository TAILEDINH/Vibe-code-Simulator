import { WallEdgeOrientation } from '../core/office/officeTypes';

export const ISO_TILE_W = 68;
export const ISO_TILE_H = 48;

export interface IsoCamera {
  panX: number;
  panY: number;
  zoom: number;
}

/**
 * Projects continuous or integer grid coordinates (gx, gy) into 2D screen pixels.
 * Tile (gx, gy) spans [gx..gx+1] x [gy..gy+1]; pass (gx + 0.5, gy + 0.5) for tile center.
 */
export function gridToScreen(
  gx: number,
  gy: number,
  originX: number,
  originY: number,
  zoom: number
): { sx: number; sy: number } {
  const halfW = (ISO_TILE_W * 0.5) * zoom;
  const halfH = (ISO_TILE_H * 0.5) * zoom;
  return {
    sx: originX + (gx - gy) * halfW,
    sy: originY + (gx + gy) * halfH,
  };
}

export function tileCenterToScreen(
  gx: number,
  gy: number,
  originX: number,
  originY: number,
  zoom: number
): { cx: number; cy: number } {
  const pt = gridToScreen(gx + 0.5, gy + 0.5, originX, originY, zoom);
  return { cx: pt.sx, cy: pt.sy };
}

export function screenToGridFloat(
  sx: number,
  sy: number,
  originX: number,
  originY: number,
  zoom: number
): { gx: number; gy: number } {
  const halfW = (ISO_TILE_W * 0.5) * zoom;
  const halfH = (ISO_TILE_H * 0.5) * zoom;
  const dx = (sx - originX) / halfW;
  const dy = (sy - originY) / halfH;
  return {
    gx: (dx + dy) * 0.5,
    gy: (dy - dx) * 0.5,
  };
}

export function screenToGridTile(
  sx: number,
  sy: number,
  originX: number,
  originY: number,
  zoom: number
): { x: number; y: number } {
  const f = screenToGridFloat(sx, sy, originX, originY, zoom);
  return {
    x: Math.floor(f.gx),
    y: Math.floor(f.gy),
  };
}

/**
 * Finds the closest horizontal ('H') or vertical ('V') wall edge near cursor coordinates.
 */
export function screenToWallEdge(
  sx: number,
  sy: number,
  originX: number,
  originY: number,
  zoom: number
): { orientation: WallEdgeOrientation; x: number; y: number } {
  const f = screenToGridFloat(sx, sy, originX, originY, zoom);
  const tx = Math.floor(f.gx);
  const ty = Math.floor(f.gy);
  const fracX = f.gx - tx;
  const fracY = f.gy - ty;

  const distNorth = fracY;
  const distSouth = 1 - fracY;
  const distWest = fracX;
  const distEast = 1 - fracX;
  const minDist = Math.min(distNorth, distSouth, distWest, distEast);

  if (minDist === distNorth) return { orientation: 'H', x: tx, y: ty };
  if (minDist === distSouth) return { orientation: 'H', x: tx, y: ty + 1 };
  if (minDist === distWest) return { orientation: 'V', x: tx, y: ty };
  return { orientation: 'V', x: tx + 1, y: ty };
}

export function pathIsoDiamond(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  wTiles: number,
  hTiles: number,
  originX: number,
  originY: number,
  zoom: number
): void {
  const pTop = gridToScreen(gx, gy, originX, originY, zoom);
  const pRight = gridToScreen(gx + wTiles, gy, originX, originY, zoom);
  const pBottom = gridToScreen(gx + wTiles, gy + hTiles, originX, originY, zoom);
  const pLeft = gridToScreen(gx, gy + hTiles, originX, originY, zoom);
  ctx.beginPath();
  ctx.moveTo(pTop.sx, pTop.sy);
  ctx.lineTo(pRight.sx, pRight.sy);
  ctx.lineTo(pBottom.sx, pBottom.sy);
  ctx.lineTo(pLeft.sx, pLeft.sy);
  ctx.closePath();
}
