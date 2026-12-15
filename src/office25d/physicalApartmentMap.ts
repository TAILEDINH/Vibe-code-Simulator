import { FloorMaterialStyle } from '../core/office/officeTypes';
import { ISO_TILE_H, ISO_TILE_W, gridToScreen, pathIsoDiamond } from './isoMath';
import { drawIsoFloorTile } from './spriteAtlas';
import {
  PHYSICAL_APARTMENT_LOWER_STORIES,
  PHYSICAL_APARTMENT_PLINTH_PX,
  PHYSICAL_APARTMENT_SLAB_PX,
  PHYSICAL_FLOOR_HEIGHT_PX,
  PHYSICAL_HQ_FLOOR_HEIGHT_PX,
  PHYSICAL_HQ_SLAB_PX,
} from './worldElevation';
import {
  drawPhysicalNeighborhoodBackdrop,
  drawPhysicalNeighborhoodForeground,
  drawPlayerBuildingGroundEntrance,
} from './physicalNeighborhoodRenderer';
import type { AmbientRenderSnapshot } from './physicalAmbientSim';

export { drawPhysicalNeighborhoodForeground };

export interface PhysicalMapMetrics {
  roomW: number;
  roomH: number;
  balconyDepthTiles: number;
  corridorDepthTiles: number;
  bayNookWidthTiles: number;
  kitchenWingWidthTiles: number;
  totalMinX: number;
  totalMaxX: number;
  totalMinY: number;
  totalMaxY: number;
  lowerCutawayDropPx: number;
}

export const PHYSICAL_BALCONY_DEPTH = 1.5;
export const PHYSICAL_CORRIDOR_DEPTH = 1.9;
export const PHYSICAL_BAY_NOOK_WIDTH = 1.55;
export const PHYSICAL_BAY_NOOK_START_Y = 3.0;
export const PHYSICAL_KITCHEN_WIDTH = 2.35;
export const PHYSICAL_KITCHEN_START_Y = 2.0;

/**
 * Pure measurement helper returning the exact articulated (non-rectangular) architectural bounds
 * of the Physical Space Floor 4 Urban Apartment cutaway map:
 *   - Main Playable Room: [0..roomW] x [0..roomH] (100% preserved interactive coords)
 *   - Stepped North Balcony Loggia: [0..roomW - 1.15] x [-1.5..0]
 *   - West Bay-Window Living Nook: [-1.55..0] x [3.0..roomH]
 *   - East Compact Kitchenette Wing: [roomW..roomW + 2.35] x [2.0..roomH]
 *   - South Recessed Entry Foyer & Stairwell: [0..roomW] x [roomH..roomH + 1.9]
 *   - Grounded 3-story lower building shaft descending continuously to Z = 0
 */
export function getPhysicalMapMetrics(
  roomW: number,
  roomH: number,
  zoom: number,
  isHighRiseStage: boolean
): PhysicalMapMetrics {
  const slabH = (isHighRiseStage ? PHYSICAL_HQ_SLAB_PX : PHYSICAL_APARTMENT_SLAB_PX) * zoom;
  const storyH = (isHighRiseStage ? PHYSICAL_HQ_FLOOR_HEIGHT_PX : PHYSICAL_FLOOR_HEIGHT_PX) * zoom;
  const stories = PHYSICAL_APARTMENT_LOWER_STORIES;
  const baseCapH = PHYSICAL_APARTMENT_PLINTH_PX * zoom;
  const hasResidentialWings = !isHighRiseStage;
  return {
    roomW,
    roomH,
    balconyDepthTiles: PHYSICAL_BALCONY_DEPTH,
    corridorDepthTiles: PHYSICAL_CORRIDOR_DEPTH,
    bayNookWidthTiles: hasResidentialWings ? PHYSICAL_BAY_NOOK_WIDTH : 0,
    kitchenWingWidthTiles: hasResidentialWings ? PHYSICAL_KITCHEN_WIDTH : 0,
    totalMinX: hasResidentialWings ? -PHYSICAL_BAY_NOOK_WIDTH : 0,
    totalMaxX: hasResidentialWings ? roomW + PHYSICAL_KITCHEN_WIDTH : roomW,
    totalMinY: -PHYSICAL_BALCONY_DEPTH,
    totalMaxY: roomH + PHYSICAL_CORRIDOR_DEPTH,
    lowerCutawayDropPx: slabH + storyH * stories + baseCapH,
  };
}

/** Draws a crisp cel-shaded isometric prism strictly in canonical 68x48 projection. */
function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  w: number,
  h: number,
  zBottomPx: number,
  heightPx: number,
  originX: number,
  originY: number,
  zoom: number,
  colors: { top: string; sw: string; se: string; stroke?: string }
): void {
  const pN = gridToScreen(gx, gy, originX, originY, zoom);
  const pE = gridToScreen(gx + w, gy, originX, originY, zoom);
  const pS = gridToScreen(gx + w, gy + h, originX, originY, zoom);
  const pW = gridToScreen(gx, gy + h, originX, originY, zoom);

  const yBot = -zBottomPx;
  const yTop = -(zBottomPx + heightPx);

  ctx.beginPath();
  ctx.moveTo(pW.sx, pW.sy + yTop);
  ctx.lineTo(pS.sx, pS.sy + yTop);
  ctx.lineTo(pS.sx, pS.sy + yBot);
  ctx.lineTo(pW.sx, pW.sy + yBot);
  ctx.closePath();
  ctx.fillStyle = colors.sw;
  ctx.fill();
  if (colors.stroke) {
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = Math.max(0.75, 1.05 * zoom);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(pS.sx, pS.sy + yTop);
  ctx.lineTo(pE.sx, pE.sy + yTop);
  ctx.lineTo(pE.sx, pE.sy + yBot);
  ctx.lineTo(pS.sx, pS.sy + yBot);
  ctx.closePath();
  ctx.fillStyle = colors.se;
  ctx.fill();
  if (colors.stroke) ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pN.sx, pN.sy + yTop);
  ctx.lineTo(pE.sx, pE.sy + yTop);
  ctx.lineTo(pS.sx, pS.sy + yTop);
  ctx.lineTo(pW.sx, pW.sy + yTop);
  ctx.closePath();
  ctx.fillStyle = colors.top;
  ctx.fill();
  if (colors.stroke) ctx.stroke();
}

/** Helper to draw a solid multi-story weathered residential facade block below a footprint rect. */
function drawLowerResidentialMassing(
  ctx: CanvasRenderingContext2D,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  slabH: number,
  storyH: number,
  stories: number,
  baseCapH: number,
  originX: number,
  originY: number,
  zoom: number,
  opts: {
    isHighRise: boolean;
    drawSWWindows?: boolean;
    drawSEWindows?: boolean;
    drawDrainpipe?: boolean;
    groundDoorSkipX?: number;
  }
): void {
  const pE = gridToScreen(maxX, minY, originX, originY, zoom);
  const pS = gridToScreen(maxX, maxY, originX, originY, zoom);
  const pW = gridToScreen(minX, maxY, originX, originY, zoom);

  const lowerH = storyH * stories;
  const totalDropH = slabH + lowerH + baseCapH;
  const wTiles = maxX - minX;
  const hTiles = maxY - minY;

  // SW Lower Facade (sunlit cream plaster / slate glass)
  ctx.beginPath();
  ctx.moveTo(pW.sx, pW.sy + slabH);
  ctx.lineTo(pS.sx, pS.sy + slabH);
  ctx.lineTo(pS.sx, pS.sy + slabH + lowerH);
  ctx.lineTo(pW.sx, pW.sy + slabH + lowerH);
  ctx.closePath();
  ctx.fillStyle = opts.isHighRise ? '#4e6882' : '#e4dac7';
  ctx.fill();

  // SE Lower Facade (shaded warm plaster / deep glass)
  ctx.beginPath();
  ctx.moveTo(pS.sx, pS.sy + slabH);
  ctx.lineTo(pE.sx, pE.sy + slabH);
  ctx.lineTo(pE.sx, pE.sy + slabH + lowerH);
  ctx.lineTo(pS.sx, pS.sy + slabH + lowerH);
  ctx.closePath();
  ctx.fillStyle = opts.isHighRise ? '#384f66' : '#c7baa3';
  ctx.fill();

  if (opts.isHighRise) {
    for (let st = 0; st < stories; st++) {
      const bandTop = slabH + st * storyH + 6 * zoom;
      const bandH = storyH - 13 * zoom;
      ctx.beginPath();
      ctx.moveTo(pW.sx, pW.sy + bandTop);
      ctx.lineTo(pS.sx, pS.sy + bandTop);
      ctx.lineTo(pS.sx, pS.sy + bandTop + bandH);
      ctx.lineTo(pW.sx, pW.sy + bandTop + bandH);
      ctx.closePath();
      ctx.fillStyle = '#82b2cf';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(pS.sx, pS.sy + bandTop);
      ctx.lineTo(pE.sx, pE.sy + bandTop);
      ctx.lineTo(pE.sx, pE.sy + bandTop + bandH);
      ctx.lineTo(pS.sx, pS.sy + bandTop + bandH);
      ctx.closePath();
      ctx.fillStyle = '#5c87a4';
      ctx.fill();

      const spY = slabH + (st + 1) * storyH;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = Math.max(2, 4.2 * zoom);
      ctx.beginPath();
      ctx.moveTo(pW.sx, pW.sy + spY - 2 * zoom);
      ctx.lineTo(pS.sx, pS.sy + spY - 2 * zoom);
      ctx.lineTo(pE.sx, pE.sy + spY - 2 * zoom);
      ctx.stroke();
    }
  } else {
    // Horizontal concrete floor stringcourse cornice separating Floor 3 & Floor 2
    for (let st = 1; st < stories; st++) {
      const ledgeY = slabH + st * storyH;
      ctx.strokeStyle = '#6f6659';
      ctx.lineWidth = Math.max(1.4, 2.4 * zoom);
      ctx.beginPath();
      ctx.moveTo(pW.sx, pW.sy + ledgeY);
      ctx.lineTo(pS.sx, pS.sy + ledgeY);
      ctx.lineTo(pE.sx, pE.sy + ledgeY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(252, 248, 240, 0.82)';
      ctx.lineWidth = Math.max(0.8, 1.2 * zoom);
      ctx.beginPath();
      ctx.moveTo(pW.sx, pW.sy + ledgeY - 1.8 * zoom);
      ctx.lineTo(pS.sx, pS.sy + ledgeY - 1.8 * zoom);
      ctx.lineTo(pE.sx, pE.sy + ledgeY - 1.8 * zoom);
      ctx.stroke();
    }

    // Neighbor windows + striped terracotta/cream fabric awnings + wrought-iron Juliet railings
    for (let st = 0; st < stories; st++) {
      const baseOff = slabH + st * storyH + 8 * zoom;
      const winH = 22 * zoom;

      if (opts.drawSWWindows && wTiles >= 1.4) {
        const startX = minX + 0.45;
        const stepX = wTiles >= 4 ? 2.0 : 1.5;
        for (let x = startX; x < maxX - 0.75; x += stepX) {
          const midWinX = x + 0.4;
          if (
            st === stories - 1 &&
            typeof opts.groundDoorSkipX === 'number' &&
            Math.abs(midWinX - opts.groundDoorSkipX) < 1.15
          ) {
            continue;
          }
          const a = gridToScreen(x, maxY, originX, originY, zoom);
          const b = gridToScreen(Math.min(maxX - 0.25, x + 0.8), maxY, originX, originY, zoom);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy + baseOff);
          ctx.lineTo(b.sx, b.sy + baseOff);
          ctx.lineTo(b.sx, b.sy + baseOff + winH);
          ctx.lineTo(a.sx, a.sy + baseOff + winH);
          ctx.closePath();
          ctx.fillStyle = st === 0 ? '#5c7c91' : '#4f6d81';
          ctx.fill();
          ctx.strokeStyle = '#3b444e';
          ctx.lineWidth = Math.max(0.85, 1.15 * zoom);
          ctx.stroke();

          // Mullion cross
          const mx = (a.sx + b.sx) * 0.5;
          const my = (a.sy + b.sy) * 0.5;
          ctx.beginPath();
          ctx.moveTo(mx, my + baseOff);
          ctx.lineTo(mx, my + baseOff + winH);
          ctx.strokeStyle = 'rgba(236, 242, 246, 0.75)';
          ctx.stroke();

          // Striped terracotta awning on Floor 3 windows
          if (st === 0) {
            ctx.beginPath();
            ctx.moveTo(a.sx - 2 * zoom, a.sy + baseOff - 1 * zoom);
            ctx.lineTo(b.sx + 2 * zoom, b.sy + baseOff - 1 * zoom);
            ctx.lineTo(b.sx, b.sy + baseOff + 5 * zoom);
            ctx.lineTo(a.sx - 4 * zoom, a.sy + baseOff + 5 * zoom);
            ctx.closePath();
            ctx.fillStyle = '#c97152';
            ctx.fill();
            ctx.strokeStyle = '#7c3f2a';
            ctx.lineWidth = Math.max(0.7, 1 * zoom);
            ctx.stroke();
          } else {
            // Simple concrete rain ledge
            ctx.beginPath();
            ctx.moveTo(a.sx - 2 * zoom, a.sy + baseOff - 1.5 * zoom);
            ctx.lineTo(b.sx + 2 * zoom, b.sy + baseOff - 1.5 * zoom);
            ctx.strokeStyle = '#5f737d';
            ctx.lineWidth = Math.max(1.8, 2.5 * zoom);
            ctx.stroke();
          }
        }
      }

      if (opts.drawSEWindows && hTiles >= 1.5) {
        const startY = minY + 0.45;
        const stepY = hTiles >= 4 ? 2.0 : 1.6;
        for (let y = startY; y < maxY - 0.75; y += stepY) {
          const a = gridToScreen(maxX, y, originX, originY, zoom);
          const b = gridToScreen(maxX, Math.min(maxY - 0.25, y + 0.8), originX, originY, zoom);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy + baseOff);
          ctx.lineTo(b.sx, b.sy + baseOff);
          ctx.lineTo(b.sx, b.sy + baseOff + winH);
          ctx.lineTo(a.sx, a.sy + baseOff + winH);
          ctx.closePath();
          ctx.fillStyle = st === 0 ? '#446377' : '#395568';
          ctx.fill();
          ctx.strokeStyle = '#2d3742';
          ctx.lineWidth = Math.max(0.85, 1.15 * zoom);
          ctx.stroke();

          // Tiny iron Juliet railing & flowerbox on Floor 3 SE window
          if (st === 0) {
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = Math.max(0.9, 1.2 * zoom);
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy + baseOff + winH - 6 * zoom);
            ctx.lineTo(b.sx, b.sy + baseOff + winH - 6 * zoom);
            ctx.stroke();
            ctx.fillStyle = '#4e8a57';
            ctx.beginPath();
            ctx.ellipse(
              (a.sx + b.sx) * 0.5,
              (a.sy + b.sy) * 0.5 + baseOff + winH - 7 * zoom,
              5.5 * zoom,
              2.6 * zoom,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        }
      }
    }

    if (opts.drawDrainpipe) {
      const pipePt = gridToScreen(maxX, maxY - 0.2, originX, originY, zoom);
      ctx.strokeStyle = '#9aa6b2';
      ctx.lineWidth = Math.max(1.6, 2.5 * zoom);
      ctx.beginPath();
      ctx.moveTo(pipePt.sx, pipePt.sy + slabH);
      ctx.lineTo(pipePt.sx, pipePt.sy + slabH + lowerH);
      ctx.stroke();
    }
  }

  // Solid architectural cutaway base footing
  ctx.beginPath();
  ctx.moveTo(pW.sx, pW.sy + slabH + lowerH);
  ctx.lineTo(pS.sx, pS.sy + slabH + lowerH);
  ctx.lineTo(pS.sx, pS.sy + totalDropH);
  ctx.lineTo(pW.sx, pW.sy + totalDropH);
  ctx.closePath();
  ctx.fillStyle = opts.isHighRise ? '#64748b' : '#9c9589';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(pS.sx, pS.sy + slabH + lowerH);
  ctx.lineTo(pE.sx, pE.sy + slabH + lowerH);
  ctx.lineTo(pE.sx, pE.sy + totalDropH);
  ctx.lineTo(pS.sx, pS.sy + totalDropH);
  ctx.closePath();
  ctx.fillStyle = opts.isHighRise ? '#475569' : '#7d776c';
  ctx.fill();

  // Floor Slab Rim
  ctx.beginPath();
  ctx.moveTo(pW.sx, pW.sy);
  ctx.lineTo(pS.sx, pS.sy);
  ctx.lineTo(pS.sx, pS.sy + slabH);
  ctx.lineTo(pW.sx, pW.sy + slabH);
  ctx.closePath();
  ctx.fillStyle = opts.isHighRise ? '#dde5ee' : '#d2c8b7';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(pS.sx, pS.sy);
  ctx.lineTo(pE.sx, pE.sy);
  ctx.lineTo(pE.sx, pE.sy + slabH);
  ctx.lineTo(pS.sx, pS.sy + slabH);
  ctx.closePath();
  ctx.fillStyle = opts.isHighRise ? '#b6c4d4' : '#b5aa97';
  ctx.fill();

  // Crisp architectural outline
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(1, 1.4 * zoom);
  ctx.beginPath();
  ctx.moveTo(pW.sx, pW.sy);
  ctx.lineTo(pW.sx, pW.sy + totalDropH);
  ctx.lineTo(pS.sx, pS.sy + totalDropH);
  ctx.lineTo(pE.sx, pE.sy + totalDropH);
  ctx.lineTo(pE.sx, pE.sy);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pS.sx, pS.sy);
  ctx.lineTo(pS.sx, pS.sy + totalDropH);
  ctx.stroke();
}

/**
 * LAYER 1: Grounded Floor-4 Residential Neighborhood Environment.
 * Delegates to the single-source-of-truth neighborhood masterplan & world-space 3D renderer
 * (narrow connected streets, raised sidewalks, crosswalks, pocket parks, grounded 2-4 story
 * residential buildings with stoops & walkways, and validated planting-zone trees).
 */
export function drawPhysicalElevatedSkyContext(params: {
  ctx: CanvasRenderingContext2D;
  viewportW: number;
  viewportH: number;
  roomW: number;
  roomH: number;
  originX: number;
  originY: number;
  zoom: number;
  isHighRiseStage: boolean;
  ambientSnapshot?: AmbientRenderSnapshot | null;
  isCameraMoving?: boolean;
}): void {
  drawPhysicalNeighborhoodBackdrop(params);
}

/**
 * LAYER 2-5: Articulated Non-Rectangular Floor 3/4 Urban Apartment Cutaway Base.
 * Combines:
 *   1. Articulated multi-story lower building facades following every wing step
 *   2. Stepped North Exterior Balcony Loggia (tiles, iron railing, AC condenser, bistro stool, plants)
 *   3. Articulated West Bay-Window Living/Reading Nook (tall mullioned windows, cushioned window bench, rug)
 *   4. Recessed South Entry Foyer, Terrazzo Hallway & Descending 6-Step Concrete Stairwell to Floor 3
 *   5. Thick Architectural Back Structural Walls (North & West) with clean section caps
 * Playable core [0..roomW] x [0..roomH] and all existing furniture coordinates remain 100% untouched.
 */
export function drawPhysicalApartmentCutawayMap(params: {
  ctx: CanvasRenderingContext2D;
  roomW: number;
  roomH: number;
  doorSouthX: number;
  windowsNorth: number[];
  windowsWest: number[];
  originX: number;
  originY: number;
  zoom: number;
  stageIdx: number;
}): void {
  const { ctx, roomW, roomH, doorSouthX, originX, originY, zoom, stageIdx } = params;
  const isHighRise = stageIdx >= 3;
  const minY = -PHYSICAL_BALCONY_DEPTH;
  const maxY = roomH + PHYSICAL_CORRIDOR_DEPTH;
  const balMaxX = isHighRise ? roomW : Math.max(3, roomW - 1.15);

  const slabH = (isHighRise ? PHYSICAL_HQ_SLAB_PX : PHYSICAL_APARTMENT_SLAB_PX) * zoom;
  const storyH = (isHighRise ? PHYSICAL_HQ_FLOOR_HEIGHT_PX : PHYSICAL_FLOOR_HEIGHT_PX) * zoom;
  const stories = PHYSICAL_APARTMENT_LOWER_STORIES;
  const baseCapH = PHYSICAL_APARTMENT_PLINTH_PX * zoom;
  const groundDoorSkipX = Math.max(1.4, Math.min(roomW - 1.4, roomW * 0.45));

  ctx.save();

  // -------------------------------------------------------------------------
  // 1. ARTICULATED MULTI-STORY LOWER BUILDING MASSING (Grounded 3 stories to Z = 0!)
  // -------------------------------------------------------------------------
  if (!isHighRise) {
    // 1a. West Bay-Window Wing lower facade ([-1.55..0] x [3.0..roomH])
    drawLowerResidentialMassing(
      ctx,
      -PHYSICAL_BAY_NOOK_WIDTH,
      PHYSICAL_BAY_NOOK_START_Y,
      0,
      roomH,
      slabH,
      storyH,
      stories,
      baseCapH,
      originX,
      originY,
      zoom,
      { isHighRise: false, drawSWWindows: true, drawSEWindows: false }
    );

    // 1b. Main Apartment + Balcony Core lower facade ([0..roomW] x [0..roomH])
    drawLowerResidentialMassing(
      ctx,
      0,
      0,
      roomW,
      roomH,
      slabH,
      storyH,
      stories,
      baseCapH,
      originX,
      originY,
      zoom,
      { isHighRise: false, drawSWWindows: false, drawSEWindows: true }
    );

    // 1c. Articulated East Kitchenette Wing lower facade ([roomW..roomW+2.35] x [2.0..roomH])
    drawLowerResidentialMassing(
      ctx,
      roomW,
      PHYSICAL_KITCHEN_START_Y,
      roomW + PHYSICAL_KITCHEN_WIDTH,
      roomH,
      slabH,
      storyH,
      stories,
      baseCapH,
      originX,
      originY,
      zoom,
      { isHighRise: false, drawSWWindows: true, drawSEWindows: true, drawDrainpipe: true }
    );

    // 1d. Recessed South Entry Hallway & Stairwell lower facade ([0..roomW] x [roomH..maxY])
    drawLowerResidentialMassing(
      ctx,
      0,
      roomH,
      roomW,
      maxY,
      slabH,
      storyH,
      stories,
      baseCapH,
      originX,
      originY,
      zoom,
      { isHighRise: false, drawSWWindows: true, drawSEWindows: true, groundDoorSkipX }
    );
  } else {
    drawLowerResidentialMassing(
      ctx,
      0,
      minY,
      roomW,
      maxY,
      slabH,
      storyH,
      stories,
      baseCapH,
      originX,
      originY,
      zoom,
      { isHighRise: true }
    );
  }

  // Ground-Floor (Floor 1) Residential Lobby Entrance, Canopy & Front Stoop Steps anchored at Z = 0
  drawPlayerBuildingGroundEntrance({
    ctx,
    roomW,
    roomH,
    originX,
    originY,
    zoom,
    isHighRiseStage: isHighRise,
  });

  // -------------------------------------------------------------------------
  // 2. STEPPED NORTH EXTERIOR BALCONY LOGGIA ([0..balMaxX] x [-1.5..0])
  // -------------------------------------------------------------------------
  pathIsoDiamond(ctx, 0, minY, balMaxX, PHYSICAL_BALCONY_DEPTH, originX, originY, zoom);
  ctx.fillStyle = isHighRise ? '#cfd8e3' : '#d5cdc0';
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = Math.max(0.8, 1.1 * zoom);
  ctx.stroke();

  // Warm ceramic balcony tiles & grout
  ctx.strokeStyle = isHighRise ? 'rgba(71, 85, 105, 0.25)' : 'rgba(104, 92, 74, 0.24)';
  ctx.lineWidth = Math.max(0.6, 0.85 * zoom);
  for (let gx = 0.5; gx < balMaxX; gx += 0.5) {
    const a = gridToScreen(gx, minY, originX, originY, zoom);
    const b = gridToScreen(gx, 0, originX, originY, zoom);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }
  for (const gy of [minY * 0.66, minY * 0.33]) {
    const a = gridToScreen(0, gy, originX, originY, zoom);
    const b = gridToScreen(balMaxX, gy, originX, originY, zoom);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }

  // Balcony perimeter curb & dark-slate iron railing balustrade
  const railH = (isHighRise ? 24 : 22) * zoom;
  const bNW = gridToScreen(0, minY, originX, originY, zoom);
  const bNE = gridToScreen(balMaxX, minY, originX, originY, zoom);
  const bSW = gridToScreen(0, 0, originX, originY, zoom);
  const bSE = gridToScreen(balMaxX, 0, originX, originY, zoom);

  if (isHighRise) {
    ctx.beginPath();
    ctx.moveTo(bSW.sx, bSW.sy);
    ctx.lineTo(bSW.sx, bSW.sy - railH);
    ctx.lineTo(bNW.sx, bNW.sy - railH);
    ctx.lineTo(bNE.sx, bNE.sy - railH);
    ctx.lineTo(bNE.sx, bNE.sy);
    ctx.lineTo(bNW.sx, bNW.sy);
    ctx.closePath();
    ctx.fillStyle = 'rgba(186, 224, 245, 0.38)';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1.2, 1.8 * zoom);
    ctx.beginPath();
    ctx.moveTo(bSW.sx, bSW.sy - railH);
    ctx.lineTo(bNW.sx, bNW.sy - railH);
    ctx.lineTo(bNE.sx, bNE.sy - railH);
    ctx.lineTo(bSE.sx, bSE.sy - railH);
    ctx.stroke();
  } else {
    const curbH = 6 * zoom;
    ctx.beginPath();
    ctx.moveTo(bNW.sx, bNW.sy);
    ctx.lineTo(bNE.sx, bNE.sy);
    ctx.lineTo(bNE.sx, bNE.sy - curbH);
    ctx.lineTo(bNW.sx, bNW.sy - curbH);
    ctx.closePath();
    ctx.fillStyle = '#ddd5c5';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(0.9, 1.1 * zoom);
    ctx.stroke();

    // Iron vertical bars along North, West, and stepped East return
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(0.8, 1.1 * zoom);
    for (let x = 0; x <= balMaxX; x += 0.35) {
      const pt = gridToScreen(Math.min(balMaxX, x), minY, originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(pt.sx, pt.sy - curbH);
      ctx.lineTo(pt.sx, pt.sy - railH);
      ctx.stroke();
    }
    for (let y = minY; y <= 0; y += 0.35) {
      const ptL = gridToScreen(0, Math.min(0, y), originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(ptL.sx, ptL.sy);
      ctx.lineTo(ptL.sx, ptL.sy - railH);
      ctx.stroke();
      const ptR = gridToScreen(balMaxX, Math.min(0, y), originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(ptR.sx, ptR.sy);
      ctx.lineTo(ptR.sx, ptR.sy - railH);
      ctx.stroke();
    }

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(1.4, 2.2 * zoom);
    ctx.beginPath();
    ctx.moveTo(bSW.sx, bSW.sy - railH);
    ctx.lineTo(bNW.sx, bNW.sy - railH);
    ctx.lineTo(bNE.sx, bNE.sy - railH);
    ctx.lineTo(bSE.sx, bSE.sy - railH);
    ctx.stroke();
  }

  // Lived-in Balcony Details: Split-AC outdoor unit, wooden stool, terracotta plants
  const acX = Math.max(2.35, balMaxX - 1.15);
  drawIsoBox(ctx, acX, minY + 0.38, 0.78, 0.46, 0, 15 * zoom, originX, originY, zoom, {
    top: '#f1f5f9',
    sw: '#d7dfe8',
    se: '#b7c3d0',
    stroke: '#475569',
  });
  // AC fan grille circle on SW face
  {
    const fanPt = gridToScreen(acX + 0.3, minY + 0.84, originX, originY, zoom);
    ctx.beginPath();
    ctx.arc(fanPt.sx, fanPt.sy - 7.5 * zoom, 4 * zoom, 0, Math.PI * 2);
    ctx.fillStyle = '#64748b';
    ctx.fill();
  }
  // Small wooden balcony bistro stool on NW side
  if (!isHighRise) {
    drawIsoBox(ctx, 0.75, minY + 0.45, 0.44, 0.44, 0, 8 * zoom, originX, originY, zoom, {
      top: '#cfa06e',
      sw: '#b07d4b',
      se: '#916337',
      stroke: '#5c3c1e',
    });
  }
  // Terracotta potted plants
  for (const px of [0.22, balMaxX - 0.58]) {
    drawIsoBox(ctx, px, minY + 0.25, 0.38, 0.38, 0, 7 * zoom, originX, originY, zoom, {
      top: '#ae6142',
      sw: '#c87753',
      se: '#9c5537',
      stroke: '#5e311d',
    });
    const lp = gridToScreen(px + 0.19, minY + 0.44, originX, originY, zoom);
    ctx.fillStyle = '#488851';
    ctx.beginPath();
    ctx.arc(lp.sx, lp.sy - 11.5 * zoom, 6.8 * zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#66ab6a';
    ctx.beginPath();
    ctx.arc(lp.sx - 2.4 * zoom, lp.sy - 14.5 * zoom, 4.6 * zoom, 0, Math.PI * 2);
    ctx.fill();
  }

  // -------------------------------------------------------------------------
  // 3. ARTICULATED WEST BAY-WINDOW LIVING / READING NOOK ([-1.55..0] x [2.25..roomH])
  //    Breaks the plain square silhouette with tall sunlit mullioned bay windows & bench!
  // -------------------------------------------------------------------------
  if (!isHighRise) {
    const bw = PHYSICAL_BAY_NOOK_WIDTH;
    const by0 = PHYSICAL_BAY_NOOK_START_Y;
    const bh = roomH - by0;
    const bayWallH = 38 * zoom;
    const wallThick = 8 * zoom;

    // Warm oak floor matching main apartment
    pathIsoDiamond(ctx, -bw, by0, bw, bh, originX, originY, zoom);
    ctx.fillStyle = '#c89b6e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(92, 58, 28, 0.28)';
    ctx.lineWidth = Math.max(0.7, 1 * zoom);
    ctx.stroke();

    // Subtle oak plank lines inside bay nook
    ctx.strokeStyle = 'rgba(92, 58, 28, 0.22)';
    for (let x = -bw + 0.35; x < 0; x += 0.35) {
      const a = gridToScreen(x, by0, originX, originY, zoom);
      const b = gridToScreen(x, roomH, originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }

    // Cozy terracotta-and-cream woven runner rug inside bay reading nook
    pathIsoDiamond(ctx, -bw + 0.55, by0 + 0.32, bw - 0.72, bh - 0.62, originX, originY, zoom);
    ctx.fillStyle = '#d98a6c';
    ctx.fill();
    ctx.strokeStyle = '#f3e7d4';
    ctx.lineWidth = Math.max(1.2, 1.8 * zoom);
    ctx.stroke();

    // Back exterior bay walls: North return (y = by0) & West tall bay-window facade (x = -bw)
    const nW = gridToScreen(-bw, by0, originX, originY, zoom);
    const nE = gridToScreen(0, by0, originX, originY, zoom);
    const sW = gridToScreen(-bw, roomH, originX, originY, zoom);

    // Thick cutaway top structural cap around bay nook back walls
    ctx.beginPath();
    ctx.moveTo(nW.sx, nW.sy - bayWallH);
    ctx.lineTo(nE.sx, nE.sy - bayWallH);
    ctx.lineTo(nE.sx, nE.sy - bayWallH - wallThick * 0.65);
    ctx.lineTo(nW.sx, nW.sy - bayWallH - wallThick * 0.92);
    ctx.lineTo(sW.sx - wallThick * 0.72, sW.sy - bayWallH - wallThick * 0.52);
    ctx.lineTo(sW.sx, sW.sy - bayWallH);
    ctx.closePath();
    ctx.fillStyle = '#efe9dc';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1, 1.4 * zoom);
    ctx.stroke();

    // Bay West outer end-cap
    ctx.beginPath();
    ctx.moveTo(sW.sx, sW.sy);
    ctx.lineTo(sW.sx - wallThick * 0.72, sW.sy - wallThick * 0.52);
    ctx.lineTo(sW.sx - wallThick * 0.72, sW.sy - bayWallH - wallThick * 0.52);
    ctx.lineTo(sW.sx, sW.sy - bayWallH);
    ctx.closePath();
    ctx.fillStyle = '#cdc3b1';
    ctx.fill();
    ctx.stroke();

    // Interior plaster faces of bay walls
    // North bay return wall
    ctx.beginPath();
    ctx.moveTo(nW.sx, nW.sy);
    ctx.lineTo(nW.sx, nW.sy - bayWallH);
    ctx.lineTo(nE.sx, nE.sy - bayWallH);
    ctx.lineTo(nE.sx, nE.sy);
    ctx.closePath();
    ctx.fillStyle = '#efe8db';
    ctx.fill();
    ctx.stroke();

    // West bay facade wall with TWO tall sunlit mullioned windows!
    ctx.beginPath();
    ctx.moveTo(nW.sx, nW.sy);
    ctx.lineTo(nW.sx, nW.sy - bayWallH);
    ctx.lineTo(sW.sx, sW.sy - bayWallH);
    ctx.lineTo(sW.sx, sW.sy);
    ctx.closePath();
    ctx.fillStyle = '#e7dfd0';
    ctx.fill();
    ctx.stroke();

    // Two tall mullioned bay windows on West wall (x = -bw)
    const winCount = 2;
    const winSpan = (bh - 0.45) / winCount;
    for (let wi = 0; wi < winCount; wi++) {
      const wyA = by0 + 0.22 + wi * winSpan;
      const wyB = wyA + winSpan - 0.14;
      const pA = gridToScreen(-bw, wyA, originX, originY, zoom);
      const pB = gridToScreen(-bw, wyB, originX, originY, zoom);
      const sillY = 12 * zoom;
      const topY = bayWallH - 5 * zoom;

      ctx.beginPath();
      ctx.moveTo(pA.sx, pA.sy - sillY);
      ctx.lineTo(pA.sx, pA.sy - topY);
      ctx.lineTo(pB.sx, pB.sy - topY);
      ctx.lineTo(pB.sx, pB.sy - sillY);
      ctx.closePath();
      const wg = ctx.createLinearGradient(pA.sx, pA.sy - topY, pB.sx, pB.sy - sillY);
      wg.addColorStop(0, '#c8e9fb');
      wg.addColorStop(0.55, '#e8f5fd');
      wg.addColorStop(1, '#9fd5f4');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(0.9, 1.3 * zoom);
      ctx.stroke();

      // Mullion grid
      const mx = (pA.sx + pB.sx) * 0.5;
      const my = (pA.sy + pB.sy) * 0.5;
      ctx.beginPath();
      ctx.moveTo(mx, my - sillY);
      ctx.lineTo(mx, my - topY);
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
      ctx.stroke();
    }

    // Soft daylight beam pouring from bay windows onto the reading nook floor
    {
      const da = gridToScreen(-bw + 0.05, by0 + 0.25, originX, originY, zoom);
      const db = gridToScreen(-bw + 0.05, roomH - 0.25, originX, originY, zoom);
      const dc = gridToScreen(-0.08, roomH - 0.1, originX, originY, zoom);
      const dd = gridToScreen(-0.08, by0 + 0.45, originX, originY, zoom);
      const bg = ctx.createLinearGradient(da.sx, da.sy, dc.sx, dc.sy);
      bg.addColorStop(0, 'rgba(255, 251, 232, 0.34)');
      bg.addColorStop(1, 'rgba(255, 251, 232, 0)');
      ctx.beginPath();
      ctx.moveTo(da.sx, da.sy);
      ctx.lineTo(db.sx, db.sy);
      ctx.lineTo(dc.sx, dc.sy);
      ctx.lineTo(dd.sx, dd.sy);
      ctx.closePath();
      ctx.fillStyle = bg;
      ctx.fill();
    }

    // Built-In Cushioned Bay Window Reading Bench + Warm Coral Cushion & Pillows
    drawIsoBox(ctx, -bw + 0.06, by0 + 0.16, 0.64, bh - 0.34, 0, 9 * zoom, originX, originY, zoom, {
      top: '#d4a373',
      sw: '#b88656',
      se: '#9a6d43',
      stroke: '#5c3c1e',
    });
    drawIsoBox(ctx, -bw + 0.08, by0 + 0.2, 0.58, bh - 0.42, 9 * zoom, 3.8 * zoom, originX, originY, zoom, {
      top: '#e07a5f',
      sw: '#c8644a',
      se: '#ad5038',
      stroke: '#703222',
    });
    // Two cozy throw pillows tucked at ends of bay bench
    drawIsoBox(ctx, -bw + 0.12, by0 + 0.26, 0.36, 0.42, 12.5 * zoom, 4.5 * zoom, originX, originY, zoom, {
      top: '#f4ece1',
      sw: '#e0d4c3',
      se: '#c9bca9',
      stroke: '#7c6f60',
    });
    drawIsoBox(ctx, -bw + 0.12, roomH - 0.72, 0.36, 0.42, 12.5 * zoom, 4.5 * zoom, originX, originY, zoom, {
      top: '#81b29a',
      sw: '#689881',
      se: '#527d68',
      stroke: '#365647',
    });
  }

  // -------------------------------------------------------------------------
  // 4. RECESSED SOUTH ENTRY FOYER, SHARED TERRAZZO HALLWAY & DESCENDING STAIRWELL
  // -------------------------------------------------------------------------
  const hallMinX = 0;
  const hallW = roomW;
  pathIsoDiamond(ctx, hallMinX, roomH, hallW, PHYSICAL_CORRIDOR_DEPTH, originX, originY, zoom);
  ctx.fillStyle = isHighRise ? '#dbe3ec' : '#dbd3c4';
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = Math.max(0.8, 1.1 * zoom);
  ctx.stroke();

  // Terrazzo hallway tile grid
  for (let gx = 0; gx < hallW; gx++) {
    for (let row = 0; row < 2; row++) {
      const y0 = roomH + row * (PHYSICAL_CORRIDOR_DEPTH * 0.5);
      const hRow = PHYSICAL_CORRIDOR_DEPTH * 0.5;
      pathIsoDiamond(ctx, gx, y0, 1, hRow, originX, originY, zoom);
      if ((gx + row) % 2 === 0) {
        ctx.fillStyle = isHighRise ? 'rgba(148, 163, 184, 0.14)' : 'rgba(142, 128, 108, 0.13)';
        ctx.fill();
      }
      ctx.strokeStyle = isHighRise ? 'rgba(71, 85, 105, 0.18)' : 'rgba(100, 90, 74, 0.19)';
      ctx.lineWidth = Math.max(0.5, 0.8 * zoom);
      ctx.stroke();
    }
  }

  // Woven terracotta welcome doormat aligned cleanly outside doorSouthX
  pathIsoDiamond(ctx, doorSouthX + 0.1, roomH + 0.18, 0.8, 0.54, originX, originY, zoom);
  ctx.fillStyle = isHighRise ? '#334155' : '#b86448';
  ctx.fill();
  ctx.strokeStyle = isHighRise ? '#0f172a' : '#733a27';
  ctx.lineWidth = Math.max(0.8, 1.1 * zoom);
  ctx.stroke();
  pathIsoDiamond(ctx, doorSouthX + 0.2, roomH + 0.26, 0.6, 0.38, originX, originY, zoom);
  ctx.strokeStyle = isHighRise ? 'rgba(148, 163, 184, 0.45)' : 'rgba(244, 224, 198, 0.5)';
  ctx.lineWidth = Math.max(0.6, 0.85 * zoom);
  ctx.stroke();

  if (!isHighRise) {
    // 6-Step Descending Concrete Stairwell going down to Floor 3 at SW end of corridor
    // Strictly inside [0.16..1.72] so it NEVER overlaps the West Bay-Window Nook cutaway wall!
    const stairX0 = 0.16;
    const stairW = 1.56;
    const stairY0 = roomH + 0.24;
    const stairD = PHYSICAL_CORRIDOR_DEPTH - 0.42;

    pathIsoDiamond(ctx, stairX0, stairY0, stairW, stairD, originX, originY, zoom);
    ctx.fillStyle = '#47505c';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1, 1.3 * zoom);
    ctx.stroke();

    const steps = 6;
    const stepW = stairW / steps;
    for (let s = 0; s < steps; s++) {
      const sx0 = stairX0 + s * stepW;
      const shade = 216 - s * 17;
      pathIsoDiamond(ctx, sx0, stairY0 + 0.04, stepW * 0.94, stairD - 0.08, originX, originY, zoom);
      ctx.fillStyle = `rgb(${shade}, ${shade - 6}, ${shade - 14})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
      ctx.lineWidth = Math.max(0.6, 0.85 * zoom);
      ctx.stroke();
    }

    // Dark-slate iron stairwell guardrail & balusters along North edge of stairwell
    const hrA = gridToScreen(stairX0, stairY0, originX, originY, zoom);
    const hrB = gridToScreen(stairX0 + stairW, stairY0, originX, originY, zoom);
    const hrH = 15 * zoom;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1.3, 2 * zoom);
    ctx.beginPath();
    ctx.moveTo(hrA.sx, hrA.sy);
    ctx.lineTo(hrA.sx, hrA.sy - hrH);
    ctx.lineTo(hrB.sx, hrB.sy - hrH);
    ctx.lineTo(hrB.sx, hrB.sy);
    ctx.stroke();
    for (let bi = 1; bi < 5; bi++) {
      const bp = gridToScreen(stairX0 + (stairW * bi) / 5, stairY0, originX, originY, zoom);
      ctx.lineWidth = Math.max(0.7, 1 * zoom);
      ctx.beginPath();
      ctx.moveTo(bp.sx, bp.sy);
      ctx.lineTo(bp.sx, bp.sy - hrH);
      ctx.stroke();
    }

    // Compact Wooden Hallway Shoe Bench tucked cleanly beside entrance
    if (doorSouthX + 2.1 < roomW) {
      drawIsoBox(ctx, doorSouthX + 1.35, roomH + 0.16, 0.95, 0.42, 0, 10 * zoom, originX, originY, zoom, {
        top: '#d4a373',
        sw: '#b88656',
        se: '#9a6d43',
        stroke: '#5c3c1e',
      });
    }

    // Potted Ceramic Foyer Plant in East hallway corner (replaces artificial floating text pill)
    {
      const fx = roomW - 0.62;
      const fy = roomH + 0.22;
      drawIsoBox(ctx, fx, fy, 0.42, 0.42, 0, 8 * zoom, originX, originY, zoom, {
        top: '#b76b4b',
        sw: '#cc7c59',
        se: '#a35d40',
        stroke: '#5e311d',
      });
      const fp = gridToScreen(fx + 0.21, fy + 0.21, originX, originY, zoom);
      ctx.fillStyle = '#488851';
      ctx.beginPath();
      ctx.arc(fp.sx, fp.sy - 13 * zoom, 6.5 * zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#68ad6c';
      ctx.beginPath();
      ctx.arc(fp.sx - 2 * zoom, fp.sy - 16 * zoom, 4.4 * zoom, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // -------------------------------------------------------------------------
  // 5. THICK ARCHITECTURAL BACK STRUCTURAL WALLS (North y=0 & West x=0..by0)
  //    Notice West wall cleanly opens into the West Bay-Window Nook below y = 3.0!
  // -------------------------------------------------------------------------
  const rN = gridToScreen(0, 0, originX, originY, zoom);
  const rE = gridToScreen(roomW, 0, originX, originY, zoom);
  const rWestEnd = gridToScreen(0, isHighRise ? roomH : PHYSICAL_BAY_NOOK_START_Y, originX, originY, zoom);
  const backWallH = 38 * zoom;
  const wallThick = 8.5 * zoom;

  ctx.beginPath();
  ctx.moveTo(rN.sx, rN.sy - backWallH);
  ctx.lineTo(rE.sx, rE.sy - backWallH);
  ctx.lineTo(rE.sx + wallThick * 0.72, rE.sy - backWallH - wallThick * 0.52);
  ctx.lineTo(rN.sx, rN.sy - backWallH - wallThick * 0.92);
  ctx.lineTo(rWestEnd.sx - wallThick * 0.72, rWestEnd.sy - backWallH - wallThick * 0.52);
  ctx.lineTo(rWestEnd.sx, rWestEnd.sy - backWallH);
  ctx.closePath();
  ctx.fillStyle = isHighRise ? '#e2e8f0' : '#efe9dc';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(1.1, 1.5 * zoom);
  ctx.stroke();

  // Seamless interior vertical plaster corner seam where West wall turns into Bay-Window Nook
  if (!isHighRise) {
    ctx.strokeStyle = '#9e9584';
    ctx.lineWidth = Math.max(0.9, 1.3 * zoom);
    ctx.beginPath();
    ctx.moveTo(rWestEnd.sx, rWestEnd.sy);
    ctx.lineTo(rWestEnd.sx, rWestEnd.sy - backWallH);
    ctx.stroke();
  }

  // Outer East cutaway end-cap of North structural wall
  ctx.beginPath();
  ctx.moveTo(rE.sx, rE.sy);
  ctx.lineTo(rE.sx + wallThick * 0.72, rE.sy - wallThick * 0.52);
  ctx.lineTo(rE.sx + wallThick * 0.72, rE.sy - backWallH - wallThick * 0.52);
  ctx.lineTo(rE.sx, rE.sy - backWallH);
  ctx.closePath();
  ctx.fillStyle = isHighRise ? '#94a3b8' : '#b8ae9b';
  ctx.fill();
  ctx.stroke();

  if (isHighRise) {
    ctx.beginPath();
    ctx.moveTo(rWestEnd.sx, rWestEnd.sy);
    ctx.lineTo(rWestEnd.sx - wallThick * 0.72, rWestEnd.sy - wallThick * 0.52);
    ctx.lineTo(rWestEnd.sx - wallThick * 0.72, rWestEnd.sy - backWallH - wallThick * 0.52);
    ctx.lineTo(rWestEnd.sx, rWestEnd.sy - backWallH);
    ctx.closePath();
    ctx.fillStyle = '#cbd5e1';
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * LAYER 6c: Subtle Interior Wall Baseboard AO Shadow & Slatted Oak Sleep-Alcove Accent.
 * Enhances material warmth and zone separation inside the playable room without altering
 * any tile coordinates, collision, or furniture placement.
 */
export function drawPhysicalInteriorArchitecturalDetails(params: {
  ctx: CanvasRenderingContext2D;
  roomW: number;
  roomH: number;
  originX: number;
  originY: number;
  zoom: number;
  isHighRiseStage: boolean;
}): void {
  const { ctx, roomW, roomH, originX, originY, zoom, isHighRiseStage } = params;
  ctx.save();

  // Soft interior ambient occlusion shadow strip along North (y=0) & West (x=0) baseboard junctions
  const n0 = gridToScreen(0, 0, originX, originY, zoom);
  const n1 = gridToScreen(roomW, 0, originX, originY, zoom);
  const n2 = gridToScreen(roomW, 0.32, originX, originY, zoom);
  const n3 = gridToScreen(0, 0.32, originX, originY, zoom);
  const aoN = ctx.createLinearGradient(n0.sx, n0.sy, n3.sx, n3.sy);
  aoN.addColorStop(0, 'rgba(30, 41, 59, 0.16)');
  aoN.addColorStop(1, 'rgba(30, 41, 59, 0)');
  ctx.beginPath();
  ctx.moveTo(n0.sx, n0.sy);
  ctx.lineTo(n1.sx, n1.sy);
  ctx.lineTo(n2.sx, n2.sy);
  ctx.lineTo(n3.sx, n3.sy);
  ctx.closePath();
  ctx.fillStyle = aoN;
  ctx.fill();

  const wMaxY = isHighRiseStage ? roomH : PHYSICAL_BAY_NOOK_START_Y;
  const w1 = gridToScreen(0, wMaxY, originX, originY, zoom);
  const w2 = gridToScreen(0.32, wMaxY, originX, originY, zoom);
  const w3 = gridToScreen(0.32, 0, originX, originY, zoom);
  const aoW = ctx.createLinearGradient(n0.sx, n0.sy, w3.sx, w3.sy);
  aoW.addColorStop(0, 'rgba(30, 41, 59, 0.14)');
  aoW.addColorStop(1, 'rgba(30, 41, 59, 0)');
  ctx.beginPath();
  ctx.moveTo(n0.sx, n0.sy);
  ctx.lineTo(w1.sx, w1.sy);
  ctx.lineTo(w2.sx, w2.sy);
  ctx.lineTo(w3.sx, w3.sy);
  ctx.closePath();
  ctx.fillStyle = aoW;
  ctx.fill();

  // Warm wooden baseboard molding line along North & upper West walls
  ctx.strokeStyle = isHighRiseStage ? '#64748b' : '#8d633d';
  ctx.lineWidth = Math.max(1.2, 2.2 * zoom);
  ctx.beginPath();
  ctx.moveTo(w1.sx, w1.sy);
  ctx.lineTo(n0.sx, n0.sy);
  ctx.lineTo(n1.sx, n1.sy);
  ctx.stroke();

  // Subtle vertical slatted-oak privacy screen accent framing the NE sleeping alcove
  // Positioned cleanly between wall art & nightstand — zero collision!
  if (!isHighRiseStage) {
    const slatX = roomW - 2.35;
    const slatH = 33 * zoom;
    for (let s = 0; s < 4; s++) {
      const sy = 0.06 + s * 0.15;
      const pt = gridToScreen(slatX, sy, originX, originY, zoom);
      ctx.strokeStyle = s % 2 === 0 ? '#a87443' : '#bd8956';
      ctx.lineWidth = Math.max(1.4, 2.3 * zoom);
      ctx.beginPath();
      ctx.moveTo(pt.sx, pt.sy);
      ctx.lineTo(pt.sx, pt.sy - slatH);
      ctx.stroke();
    }
    const topA = gridToScreen(slatX, 0.04, originX, originY, zoom);
    const topB = gridToScreen(slatX, 0.54, originX, originY, zoom);
    ctx.strokeStyle = '#6f4824';
    ctx.lineWidth = Math.max(1.5, 2.4 * zoom);
    ctx.beginPath();
    ctx.moveTo(topA.sx, topA.sy - slatH);
    ctx.lineTo(topB.sx, topB.sy - slatH);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * LAYER 10: Articulated East Compact Kitchenette Wing + Foreground Architectural Cutaway Rims.
 * Drawn AFTER the playable room's interior sprites so the East kitchenette (x >= roomW, y >= 1.65)
 * and low cutaway perimeter walls frame the lived-in apartment cleanly with zero interior obstruction.
 */
export function drawPhysicalApartmentForegroundCutaway(params: {
  ctx: CanvasRenderingContext2D;
  roomW: number;
  roomH: number;
  doorSouthX: number;
  originX: number;
  originY: number;
  zoom: number;
  isHighRiseStage: boolean;
}): void {
  const { ctx, roomW, roomH, doorSouthX, originX, originY, zoom, isHighRiseStage } = params;
  const cutH = 10 * zoom;
  const wallFillSW = isHighRiseStage ? '#cbd5e1' : '#e2d9c8';
  const wallFillSE = isHighRiseStage ? '#94a3b8' : '#c8bda8';
  const capColor = isHighRiseStage ? '#f1f5f9' : '#f4eee2';

  const drawCutSegment = (x1: number, y1: number, x2: number, y2: number, fill: string, h = cutH) => {
    const a = gridToScreen(x1, y1, originX, originY, zoom);
    const b = gridToScreen(x2, y2, originX, originY, zoom);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(a.sx, a.sy - h);
    ctx.lineTo(b.sx, b.sy - h);
    ctx.lineTo(b.sx, b.sy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(0.9, 1.3 * zoom);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy - h);
    ctx.lineTo(b.sx, b.sy - h);
    ctx.strokeStyle = capColor;
    ctx.lineWidth = Math.max(1.3, 2.1 * zoom);
    ctx.stroke();
  };

  ctx.save();

  // -------------------------------------------------------------------------
  // A. ARTICULATED EAST COMPACT URBAN KITCHENETTE WING ([roomW..roomW+2.35] x [2.0..roomH])
  //    Flush after bed foot (y >= 2.0), checkered ceramic tiles, vintage sage fridge,
  //    butcher-block L-counter, sink + faucet, induction hob + kettle, mugs, & breakfast bar!
  // -------------------------------------------------------------------------
  if (!isHighRiseStage) {
    const kx0 = roomW;
    const kw = PHYSICAL_KITCHEN_WIDTH;
    const ky0 = PHYSICAL_KITCHEN_START_Y;
    const kh = roomH - ky0;
    const kWallH = 38 * zoom;
    const wallThick = 8 * zoom;

    // 1. Checkered Cream & Warm-Slate Ceramic Kitchen Floor Tiles
    pathIsoDiamond(ctx, kx0, ky0, kw, kh, originX, originY, zoom);
    ctx.fillStyle = '#ece6d8';
    ctx.fill();

    const tileStep = 0.47;
    const cols = Math.ceil(kw / tileStep);
    const rows = Math.ceil(kh / tileStep);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = kx0 + c * tileStep;
        const ty = ky0 + r * tileStep;
        const tw = Math.min(tileStep, kx0 + kw - tx);
        const th = Math.min(tileStep, ky0 + kh - ty);
        if (tw <= 0.02 || th <= 0.02) continue;
        pathIsoDiamond(ctx, tx, ty, tw, th, originX, originY, zoom);
        if ((r + c) % 2 === 1) {
          ctx.fillStyle = '#53606e';
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.2)';
        ctx.lineWidth = Math.max(0.4, 0.65 * zoom);
        ctx.stroke();
      }
    }

    // 2. North Exterior Kitchen Wall (y = ky0, x in [kx0..kx0+kw]) with subway backsplash & window
    const kNW = gridToScreen(kx0, ky0, originX, originY, zoom);
    const kNE = gridToScreen(kx0 + kw, ky0, originX, originY, zoom);

    // Wall interior plaster face
    ctx.beginPath();
    ctx.moveTo(kNW.sx, kNW.sy);
    ctx.lineTo(kNW.sx, kNW.sy - kWallH);
    ctx.lineTo(kNE.sx, kNE.sy - kWallH);
    ctx.lineTo(kNE.sx, kNE.sy);
    ctx.closePath();
    ctx.fillStyle = '#efe9dc';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1, 1.4 * zoom);
    ctx.stroke();

    // Subtle cream subway tile backsplash band on North kitchen wall behind counter
    {
      const ba = gridToScreen(kx0 + 0.78, ky0, originX, originY, zoom);
      const bb = gridToScreen(kx0 + kw - 0.04, ky0, originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(ba.sx, ba.sy - 14 * zoom);
      ctx.lineTo(ba.sx, ba.sy - 25 * zoom);
      ctx.lineTo(bb.sx, bb.sy - 25 * zoom);
      ctx.lineTo(bb.sx, bb.sy - 14 * zoom);
      ctx.closePath();
      ctx.fillStyle = '#f8f5ee';
      ctx.fill();
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
      ctx.lineWidth = Math.max(0.5, 0.75 * zoom);
      ctx.stroke();
    }

    // Thick cutaway concrete top cap on North kitchen wall (flush with main East corner at kNW)
    ctx.beginPath();
    ctx.moveTo(kNW.sx, kNW.sy - kWallH);
    ctx.lineTo(kNE.sx, kNE.sy - kWallH);
    ctx.lineTo(kNE.sx + wallThick * 0.72, kNE.sy - kWallH - wallThick * 0.52);
    ctx.lineTo(kNW.sx + wallThick * 0.72, kNW.sy - kWallH - wallThick * 0.52);
    ctx.closePath();
    ctx.fillStyle = '#f2ede2';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1, 1.35 * zoom);
    ctx.stroke();

    // Solid left cutaway end-cap of North kitchen wall at kNW so it terminates cleanly against upper-East cutaway wall
    ctx.beginPath();
    ctx.moveTo(kNW.sx, kNW.sy);
    ctx.lineTo(kNW.sx + wallThick * 0.72, kNW.sy - wallThick * 0.52);
    ctx.lineTo(kNW.sx + wallThick * 0.72, kNW.sy - kWallH - wallThick * 0.52);
    ctx.lineTo(kNW.sx, kNW.sy - kWallH);
    ctx.closePath();
    ctx.fillStyle = '#d8cfc0';
    ctx.fill();
    ctx.stroke();

    // Outer East end-cap of North kitchen wall
    ctx.beginPath();
    ctx.moveTo(kNE.sx, kNE.sy);
    ctx.lineTo(kNE.sx + wallThick * 0.72, kNE.sy - wallThick * 0.52);
    ctx.lineTo(kNE.sx + wallThick * 0.72, kNE.sy - kWallH - wallThick * 0.52);
    ctx.lineTo(kNE.sx, kNE.sy - kWallH);
    ctx.closePath();
    ctx.fillStyle = '#b9af9c';
    ctx.fill();
    ctx.stroke();

    // Kitchen window above sink on North kitchen wall
    {
      const wa = gridToScreen(kx0 + 1.05, ky0, originX, originY, zoom);
      const wb = gridToScreen(kx0 + 1.98, ky0, originX, originY, zoom);
      const wyBot = 20 * zoom;
      const wyTop = kWallH - 5 * zoom;
      ctx.beginPath();
      ctx.moveTo(wa.sx, wa.sy - wyBot);
      ctx.lineTo(wa.sx, wa.sy - wyTop);
      ctx.lineTo(wb.sx, wb.sy - wyTop);
      ctx.lineTo(wb.sx, wb.sy - wyBot);
      ctx.closePath();
      ctx.fillStyle = '#cdeafb';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(0.85, 1.15 * zoom);
      ctx.stroke();
      // Window mullion divider
      const mx = (wa.sx + wb.sx) * 0.5;
      const my = (wa.sy + wb.sy) * 0.5;
      ctx.beginPath();
      ctx.moveTo(mx, my - wyBot);
      ctx.lineTo(mx, my - wyTop);
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
      ctx.stroke();
    }

    // Floating oak wall shelf + ceramic mug & spice canister accents
    {
      const sa = gridToScreen(kx0 + 0.84, ky0 + 0.04, originX, originY, zoom);
      const sb = gridToScreen(kx0 + 2.2, ky0 + 0.04, originX, originY, zoom);
      ctx.strokeStyle = '#a47141';
      ctx.lineWidth = Math.max(1.8, 2.8 * zoom);
      ctx.beginPath();
      ctx.moveTo(sa.sx, sa.sy - 26 * zoom);
      ctx.lineTo(sb.sx, sb.sy - 26 * zoom);
      ctx.stroke();
      // Tiny coral & cream ceramic mugs resting on shelf
      const mug1 = gridToScreen(kx0 + 0.94, ky0 + 0.05, originX, originY, zoom);
      ctx.fillStyle = '#e07a5f';
      ctx.fillRect(mug1.sx - 2 * zoom, mug1.sy - 30 * zoom, 4 * zoom, 4 * zoom);
      const mug2 = gridToScreen(kx0 + 2.08, ky0 + 0.05, originX, originY, zoom);
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(mug2.sx - 2 * zoom, mug2.sy - 30.5 * zoom, 4 * zoom, 4.5 * zoom);
    }

    // 3. Vintage Compact Counter-Depth Sage Refrigerator tucked cleanly inside NW kitchen corner
    //    Height 24*zoom stays cleanly beneath North wall cap (38*zoom) with zero bed or cap overlap!
    drawIsoBox(ctx, kx0 + 0.1, ky0 + 0.12, 0.62, 0.56, 0, 24 * zoom, originX, originY, zoom, {
      top: '#a9c6b1',
      sw: '#8cb096',
      se: '#72977d',
      stroke: '#3c5443',
    });
    // Fridge freezer seam & brushed chrome handles
    {
      const fa = gridToScreen(kx0 + 0.1, ky0 + 0.68, originX, originY, zoom);
      const fb = gridToScreen(kx0 + 0.72, ky0 + 0.68, originX, originY, zoom);
      ctx.strokeStyle = '#3c5443';
      ctx.lineWidth = Math.max(0.75, 1 * zoom);
      ctx.beginPath();
      ctx.moveTo(fa.sx, fa.sy - 16 * zoom);
      ctx.lineTo(fb.sx, fb.sy - 16 * zoom);
      ctx.stroke();
      const fh = gridToScreen(kx0 + 0.58, ky0 + 0.68, originX, originY, zoom);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = Math.max(1.1, 1.6 * zoom);
      ctx.beginPath();
      ctx.moveTo(fh.sx, fh.sy - 14 * zoom);
      ctx.lineTo(fh.sx, fh.sy - 9.5 * zoom);
      ctx.stroke();
    }

    // 4. Butcher-Block Kitchen Countertop + Cream Cabinets along North & East kitchen walls
    drawIsoBox(ctx, kx0 + 0.78, ky0 + 0.08, 1.5, 0.64, 0, 15 * zoom, originX, originY, zoom, {
      top: '#d9ad7c',
      sw: '#e7e1d4',
      se: '#cfc7b8',
      stroke: '#475569',
    });
    // Recessed stainless-steel sink basin + arched chrome faucet
    {
      const sA = gridToScreen(kx0 + 1.2, ky0 + 0.18, originX, originY, zoom);
      const sB = gridToScreen(kx0 + 1.74, ky0 + 0.18, originX, originY, zoom);
      const sC = gridToScreen(kx0 + 1.74, ky0 + 0.54, originX, originY, zoom);
      const sD = gridToScreen(kx0 + 1.2, ky0 + 0.54, originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(sA.sx, sA.sy - 15 * zoom);
      ctx.lineTo(sB.sx, sB.sy - 15 * zoom);
      ctx.lineTo(sC.sx, sC.sy - 15 * zoom);
      ctx.lineTo(sD.sx, sD.sy - 15 * zoom);
      ctx.closePath();
      ctx.fillStyle = '#94a3b8';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = Math.max(0.7, 1 * zoom);
      ctx.stroke();
      // Gooseneck faucet arch
      const fBase = gridToScreen(kx0 + 1.47, ky0 + 0.16, originX, originY, zoom);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = Math.max(1.1, 1.6 * zoom);
      ctx.beginPath();
      ctx.moveTo(fBase.sx, fBase.sy - 15 * zoom);
      ctx.quadraticCurveTo(fBase.sx, fBase.sy - 23 * zoom, fBase.sx - 2.5 * zoom, fBase.sy - 19 * zoom);
      ctx.stroke();
    }

    // East L-return counter (with 2-burner induction hob + red enamel kettle!)
    const eastCounterH = Math.max(1.15, kh - 0.85);
    drawIsoBox(ctx, kx0 + 1.62, ky0 + 0.72, 0.66, eastCounterH, 0, 15 * zoom, originX, originY, zoom, {
      top: '#d9ad7c',
      sw: '#e5dfd1',
      se: '#c9c0b0',
      stroke: '#475569',
    });
    // Black glass 2-burner induction hob on East counter + red kettle
    {
      const hA = gridToScreen(kx0 + 1.72, ky0 + 0.92, originX, originY, zoom);
      const hB = gridToScreen(kx0 + 2.18, ky0 + 0.92, originX, originY, zoom);
      const hC = gridToScreen(kx0 + 2.18, ky0 + 1.54, originX, originY, zoom);
      const hD = gridToScreen(kx0 + 1.72, ky0 + 1.54, originX, originY, zoom);
      ctx.beginPath();
      ctx.moveTo(hA.sx, hA.sy - 15 * zoom);
      ctx.lineTo(hB.sx, hB.sy - 15 * zoom);
      ctx.lineTo(hC.sx, hC.sy - 15 * zoom);
      ctx.lineTo(hD.sx, hD.sy - 15 * zoom);
      ctx.closePath();
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      const mid = gridToScreen(kx0 + 1.95, ky0 + 1.24, originX, originY, zoom);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = Math.max(0.7, 1 * zoom);
      ctx.beginPath();
      ctx.arc(mid.sx, mid.sy - 15 * zoom, 3 * zoom, 0, Math.PI * 2);
      ctx.stroke();
      // Cute red enamel stovetop kettle
      const kp = gridToScreen(kx0 + 1.95, ky0 + 1.06, originX, originY, zoom);
      ctx.fillStyle = '#d95d47';
      ctx.strokeStyle = '#7c2d1e';
      ctx.lineWidth = Math.max(0.7, 0.9 * zoom);
      ctx.beginPath();
      ctx.arc(kp.sx, kp.sy - 17.5 * zoom, 3.6 * zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 5. Compact Breakfast Bar Peninsula + 2 Round Wooden Barstools near South kitchen edge
    const barY = roomH - 0.66;
    drawIsoBox(ctx, kx0 + 0.24, barY, 1.28, 0.54, 0, 15 * zoom, originX, originY, zoom, {
      top: '#d9ad7c',
      sw: '#e7e1d4',
      se: '#cbc2b1',
      stroke: '#475569',
    });
    for (const sx of [kx0 + 0.48, kx0 + 1.04]) {
      const sp = gridToScreen(sx, barY - 0.28, originX, originY, zoom);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = Math.max(0.9, 1.3 * zoom);
      ctx.beginPath();
      ctx.moveTo(sp.sx - 3 * zoom, sp.sy);
      ctx.lineTo(sp.sx - 2 * zoom, sp.sy - 9 * zoom);
      ctx.moveTo(sp.sx + 3 * zoom, sp.sy);
      ctx.lineTo(sp.sx + 2 * zoom, sp.sy - 9 * zoom);
      ctx.stroke();
      ctx.fillStyle = '#cf9c68';
      ctx.strokeStyle = '#5c3c1e';
      ctx.lineWidth = Math.max(0.8, 1 * zoom);
      ctx.beginPath();
      ctx.ellipse(sp.sx, sp.sy - 9.5 * zoom, 5 * zoom, 3.2 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 6. Low Cutaway Walls framing East Kitchenette Wing (South & East outer edges)
    drawCutSegment(kx0, roomH, kx0 + kw, roomH, wallFillSW);
    drawCutSegment(kx0 + kw, ky0, kx0 + kw, roomH, wallFillSE);
  }

  // -------------------------------------------------------------------------
  // B. FOREGROUND CUTAWAY ROOM WALLS & DOORWAY JAMBS (West Bay South + Main South + Upper East)
  // -------------------------------------------------------------------------
  if (!isHighRiseStage) {
    // Low cutaway South return of West Bay-Window Nook
    drawCutSegment(-PHYSICAL_BAY_NOOK_WIDTH, roomH, 0, roomH, wallFillSW);
    // Upper East cutaway wall beside sleeping alcove (y in [0..2.0], flush with bed foot!)
    drawCutSegment(roomW, 0, roomW, PHYSICAL_KITCHEN_START_Y, wallFillSE);
  } else {
    drawCutSegment(roomW, 0, roomW, roomH, wallFillSE);
  }

  // South cutaway room wall separating playable room from shared corridor (crisp doorway opening at doorSouthX!)
  if (doorSouthX > 0) {
    drawCutSegment(0, roomH, doorSouthX, roomH, wallFillSW);
  }
  if (doorSouthX + 1 < roomW) {
    drawCutSegment(doorSouthX + 1, roomH, roomW, roomH, wallFillSW);
  }

  // Warm timber doorway jamb posts at doorSouthX
  for (const dx of [doorSouthX, doorSouthX + 1]) {
    const pt = gridToScreen(dx, roomH, originX, originY, zoom);
    ctx.fillStyle = isHighRiseStage ? '#475569' : '#8d633d';
    ctx.beginPath();
    ctx.arc(pt.sx, pt.sy - cutH, 2.3 * zoom, 0, Math.PI * 2);
    ctx.fill();
  }

  // Low outer corridor guardrail curb along South outer hallway edge ([0..roomW])
  const hallMinX = 0;
  const hallMaxX = roomW;
  const outerY = roomH + PHYSICAL_CORRIDOR_DEPTH;
  const gA = gridToScreen(hallMinX, outerY, originX, originY, zoom);
  const gB = gridToScreen(hallMaxX, outerY, originX, originY, zoom);
  const gC = gridToScreen(hallMaxX, roomH, originX, originY, zoom);
  const curbH = 7 * zoom;

  ctx.beginPath();
  ctx.moveTo(gA.sx, gA.sy);
  ctx.lineTo(gA.sx, gA.sy - curbH);
  ctx.lineTo(gB.sx, gB.sy - curbH);
  ctx.lineTo(gB.sx, gB.sy);
  ctx.closePath();
  ctx.fillStyle = isHighRiseStage ? 'rgba(186, 224, 245, 0.45)' : 'rgba(218, 210, 196, 0.9)';
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = Math.max(0.9, 1.2 * zoom);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(gB.sx, gB.sy);
  ctx.lineTo(gB.sx, gB.sy - curbH);
  ctx.lineTo(gC.sx, gC.sy - curbH);
  ctx.lineTo(gC.sx, gC.sy);
  ctx.closePath();
  ctx.fillStyle = isHighRiseStage ? 'rgba(148, 194, 222, 0.45)' : 'rgba(194, 184, 168, 0.9)';
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * LAYER 6b: Soft Morning Daylight Cast Beams falling from North/West windows onto the room floor.
 */
export function drawWindowDaylightBeams(params: {
  ctx: CanvasRenderingContext2D;
  windowsNorth: number[];
  windowsWest: number[];
  originX: number;
  originY: number;
  zoom: number;
}): void {
  const { ctx, windowsNorth, windowsWest, originX, originY, zoom } = params;
  ctx.save();
  for (const wx of windowsNorth) {
    const a = gridToScreen(wx + 0.08, 0.04, originX, originY, zoom);
    const b = gridToScreen(wx + 0.92, 0.04, originX, originY, zoom);
    const c = gridToScreen(wx + 0.98, 1.55, originX, originY, zoom);
    const d = gridToScreen(wx + 0.02, 1.55, originX, originY, zoom);
    const g = ctx.createLinearGradient(a.sx, a.sy, d.sx, d.sy);
    g.addColorStop(0, 'rgba(255, 250, 228, 0.36)');
    g.addColorStop(1, 'rgba(255, 250, 228, 0)');
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.lineTo(c.sx, c.sy);
    ctx.lineTo(d.sx, d.sy);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
  }
  for (const wy of windowsWest) {
    const a = gridToScreen(0.04, wy + 0.08, originX, originY, zoom);
    const b = gridToScreen(0.04, wy + 0.92, originX, originY, zoom);
    const c = gridToScreen(1.55, wy + 0.98, originX, originY, zoom);
    const d = gridToScreen(1.55, wy + 0.02, originX, originY, zoom);
    const g = ctx.createLinearGradient(a.sx, a.sy, d.sx, d.sy);
    g.addColorStop(0, 'rgba(255, 250, 228, 0.32)');
    g.addColorStop(1, 'rgba(255, 250, 228, 0)');
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.lineTo(c.sx, c.sy);
    ctx.lineTo(d.sx, d.sy);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.restore();
}

interface PhysApartmentWorldCache {
  key: string;
  bakeZoom: number;
  canvas: HTMLCanvasElement;
  minX: number;
  minY: number;
  cssW: number;
  cssH: number;
}

let physApartmentWorldBaseCache: PhysApartmentWorldCache | null = null;
let physApartmentWorldFgCache: PhysApartmentWorldCache | null = null;
let aptBaseRebuilds = 0;
let aptFgRebuilds = 0;

export function getPhysicalApartmentCacheStats(): {
  aptBaseRebuilds: number;
  aptFgRebuilds: number;
} {
  return { aptBaseRebuilds, aptFgRebuilds };
}

const APT_BAKE_ZOOM = 1.0;

function computeApartmentWorldBox(
  roomW: number,
  roomH: number,
  isHighRiseStage: boolean
): { minX: number; minY: number; cssW: number; cssH: number } {
  const m = getPhysicalMapMetrics(roomW, roomH, APT_BAKE_ZOOM, isHighRiseStage);
  const corners = [
    gridToScreen(m.totalMinX - 1.2, m.totalMinY - 1.2, 0, 0, APT_BAKE_ZOOM),
    gridToScreen(m.totalMaxX + 1.2, m.totalMinY - 1.2, 0, 0, APT_BAKE_ZOOM),
    gridToScreen(m.totalMaxX + 1.2, m.totalMaxY + 1.5, 0, 0, APT_BAKE_ZOOM),
    gridToScreen(m.totalMinX - 1.2, m.totalMaxY + 1.5, 0, 0, APT_BAKE_ZOOM),
  ];
  let minSx = Infinity;
  let maxSx = -Infinity;
  let minSy = Infinity;
  let maxSy = -Infinity;
  for (const p of corners) {
    if (p.sx < minSx) minSx = p.sx;
    if (p.sx > maxSx) maxSx = p.sx;
    if (p.sy < minSy) minSy = p.sy;
    if (p.sy > maxSy) maxSy = p.sy;
  }
  const minX = Math.floor(minSx - 64);
  const minY = Math.floor(minSy - 115);
  const maxX = Math.ceil(maxSx + 64);
  const maxY = Math.ceil(maxSy + m.lowerCutawayDropPx + 78);
  return {
    minX,
    minY,
    cssW: Math.max(16, maxX - minX),
    cssH: Math.max(16, maxY - minY),
  };
}

/**
 * Permanent World-Space Cached Physical Apartment cutaway shell + oak/wood floor tiles +
 * architectural details + daylight beams. Baked ONCE per stage/layout at 1.0x and blitted
 * in ~0.2ms with ZERO rebuilds or edge clipping on pan or zoom.
 */
export function drawCachedPhysicalApartmentBase(params: {
  ctx: CanvasRenderingContext2D;
  canvasW: number;
  canvasH: number;
  cssW: number;
  cssH: number;
  roomW: number;
  roomH: number;
  doorSouthX: number;
  windowsNorth: number[];
  windowsWest: number[];
  originX: number;
  originY: number;
  zoom: number;
  stageIdx: number;
  floorStyle: FloorMaterialStyle;
  accentHex: string;
  showBeams: boolean;
  isCameraMoving: boolean;
}): void {
  const {
    ctx,
    roomW,
    roomH,
    doorSouthX,
    windowsNorth,
    windowsWest,
    originX,
    originY,
    zoom,
    stageIdx,
    floorStyle,
    accentHex,
    showBeams,
    isCameraMoving,
  } = params;
  void isCameraMoving;

  const dpr = Math.min(1.5, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  const dprKey = Math.round(dpr * 100);
  const key = `${stageIdx}_${roomW}_${roomH}_${doorSouthX}_${windowsNorth.join(',')}_${windowsWest.join(',')}_${floorStyle}_${accentHex}_${showBeams ? 1 : 0}_${dprKey}`;

  let c = physApartmentWorldBaseCache;
  if (!c || c.key !== key) {
    const isHighRiseStage = stageIdx >= 3;
    const box = computeApartmentWorldBox(roomW, roomH, isHighRiseStage);
    const off = c?.canvas ?? document.createElement('canvas');
    off.width = Math.max(16, Math.round(box.cssW * dpr));
    off.height = Math.max(16, Math.round(box.cssH * dpr));
    const octx = off.getContext('2d');
    if (octx) {
      const scaleX = off.width / box.cssW;
      const scaleY = off.height / box.cssH;
      octx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      octx.clearRect(0, 0, box.cssW, box.cssH);

      const bakeOriginX = -box.minX;
      const bakeOriginY = -box.minY;

      drawPhysicalApartmentCutawayMap({
        ctx: octx,
        roomW,
        roomH,
        doorSouthX,
        windowsNorth,
        windowsWest,
        originX: bakeOriginX,
        originY: bakeOriginY,
        zoom: APT_BAKE_ZOOM,
        stageIdx,
      });

      for (let gy = 0; gy < roomH; gy++) {
        for (let gx = 0; gx < roomW; gx++) {
          drawIsoFloorTile(octx, floorStyle, gx, gy, bakeOriginX, bakeOriginY, APT_BAKE_ZOOM, accentHex);
        }
      }

      if (showBeams) {
        drawWindowDaylightBeams({
          ctx: octx,
          windowsNorth,
          windowsWest,
          originX: bakeOriginX,
          originY: bakeOriginY,
          zoom: APT_BAKE_ZOOM,
        });
      }

      drawPhysicalInteriorArchitecturalDetails({
        ctx: octx,
        roomW,
        roomH,
        originX: bakeOriginX,
        originY: bakeOriginY,
        zoom: APT_BAKE_ZOOM,
        isHighRiseStage,
      });

      aptBaseRebuilds += 1;
      c = {
        key,
        bakeZoom: APT_BAKE_ZOOM,
        canvas: off,
        minX: box.minX,
        minY: box.minY,
        cssW: box.cssW,
        cssH: box.cssH,
      };
      physApartmentWorldBaseCache = c;
    } else {
      drawPhysicalApartmentCutawayMap({
        ctx,
        roomW,
        roomH,
        doorSouthX,
        windowsNorth,
        windowsWest,
        originX,
        originY,
        zoom,
        stageIdx,
      });
      return;
    }
  }

  const scale = zoom / c.bakeZoom;
  ctx.drawImage(
    c.canvas,
    originX + c.minX * scale,
    originY + c.minY * scale,
    c.cssW * scale,
    c.cssH * scale
  );
}

/**
 * Permanent World-Space Cached East Kitchenette Wing + Foreground Architectural Cutaway Rims.
 * Baked ONCE per stage/layout at 1.0x and blitted in ~0.15ms per frame.
 */
export function drawCachedPhysicalApartmentForeground(params: {
  ctx: CanvasRenderingContext2D;
  roomW: number;
  roomH: number;
  doorSouthX: number;
  originX: number;
  originY: number;
  zoom: number;
  isHighRiseStage: boolean;
}): void {
  const { ctx, roomW, roomH, doorSouthX, originX, originY, zoom, isHighRiseStage } = params;
  const dpr = Math.min(1.5, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  const dprKey = Math.round(dpr * 100);
  const key = `${roomW}_${roomH}_${doorSouthX}_${isHighRiseStage ? 1 : 0}_${dprKey}`;

  let c = physApartmentWorldFgCache;
  if (!c || c.key !== key) {
    const box = computeApartmentWorldBox(roomW, roomH, isHighRiseStage);
    const off = c?.canvas ?? document.createElement('canvas');
    off.width = Math.max(16, Math.round(box.cssW * dpr));
    off.height = Math.max(16, Math.round(box.cssH * dpr));
    const octx = off.getContext('2d');
    if (octx) {
      const scaleX = off.width / box.cssW;
      const scaleY = off.height / box.cssH;
      octx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      octx.clearRect(0, 0, box.cssW, box.cssH);

      drawPhysicalApartmentForegroundCutaway({
        ctx: octx,
        roomW,
        roomH,
        doorSouthX,
        originX: -box.minX,
        originY: -box.minY,
        zoom: APT_BAKE_ZOOM,
        isHighRiseStage,
      });

      aptFgRebuilds += 1;
      c = {
        key,
        bakeZoom: APT_BAKE_ZOOM,
        canvas: off,
        minX: box.minX,
        minY: box.minY,
        cssW: box.cssW,
        cssH: box.cssH,
      };
      physApartmentWorldFgCache = c;
    } else {
      drawPhysicalApartmentForegroundCutaway(params);
      return;
    }
  }

  const scale = zoom / c.bakeZoom;
  ctx.drawImage(
    c.canvas,
    originX + c.minX * scale,
    originY + c.minY * scale,
    c.cssW * scale,
    c.cssH * scale
  );
}

export { ISO_TILE_H, ISO_TILE_W };
