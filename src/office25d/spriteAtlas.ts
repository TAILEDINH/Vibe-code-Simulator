import { AgentArchetypeOrAny } from './spriteTypes';
import {
  FloorMaterialStyle,
  WallEdgeKind,
  WallEdgeOrientation,
  WallMaterialStyle,
  getItemFacingRotation,
} from '../core/office/officeTypes';
import { ISO_TILE_H, ISO_TILE_W, gridToScreen } from './isoMath';
import {
  CHARACTER_SPRITE_MANIFEST,
  getDirectionalSpriteInfo,
  getSupportSurfaceHeightPx,
} from './assetManifest';
import { getCachedSpriteImage } from './spriteLoader';

// ---------------------------------------------------------------------------
// 1. PRE-BAKED FLOOR TILE CACHE (Offscreen Atlas Canvas per Material Style)
// ---------------------------------------------------------------------------

const floorTileCache = new Map<string, HTMLCanvasElement>();

function getFloorTileSprite(
  style: FloorMaterialStyle | 'empty_lot' | 'locked_lot',
  accentHex = '#0f766e'
): HTMLCanvasElement {
  const key = `${style}_${accentHex}`;
  const existing = floorTileCache.get(key);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = ISO_TILE_W + 2;
  c.height = ISO_TILE_H + 2;
  const ctx = c.getContext('2d')!;
  const hw = ISO_TILE_W * 0.5;
  const hh = ISO_TILE_H * 0.5;
  const ox = hw + 1;
  const oy = 1;

  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(ox + hw, oy + hh);
  ctx.lineTo(ox, oy + ISO_TILE_H);
  ctx.lineTo(ox - hw, oy + hh);
  ctx.closePath();

  if (style === 'warm_oak') {
    ctx.fillStyle = '#dcb98e';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(130, 86, 42, 0.25)';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(ox - hw + i * 14, oy);
      ctx.lineTo(ox + i * 14 + hw, oy + ISO_TILE_H);
      ctx.stroke();
    }
    ctx.restore();
  } else if (style === 'herringbone_wood') {
    ctx.fillStyle = '#c49363';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(110, 68, 30, 0.16)';
    ctx.fillRect(ox - 12, oy + 8, 12, 6);
    ctx.fillRect(ox + 2, oy + 16, 12, 6);
    ctx.restore();
  } else if (style === 'polished_concrete') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.stroke();
  } else if (style === 'slate_tile') {
    ctx.fillStyle = '#64748b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.4)';
    ctx.stroke();
  } else if (style === 'studio_carpet') {
    ctx.fillStyle = '#94a3b8';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.restore();
  } else if (style === 'marble_grid') {
    ctx.fillStyle = '#f1f5f9';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#94a3b8';
    ctx.globalAlpha = 0.28;
    ctx.fillRect(ox - 8, oy + 11, 2, 2);
    ctx.fillRect(ox + 6, oy + 18, 2, 2);
    ctx.fillRect(ox - 2, oy + 23, 2, 2);
    ctx.restore();
  } else if (style === 'empty_lot') {
    ctx.fillStyle = '#dfe5dd';
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#cad2c8';
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.14)';
    ctx.stroke();
  }

  // Crisp subtle isometric diamond border
  if (style !== 'locked_lot' && style !== 'empty_lot') {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.11)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  floorTileCache.set(key, c);
  return c;
}

export function drawIsoFloorTile(
  ctx: CanvasRenderingContext2D,
  style: FloorMaterialStyle | 'empty_lot' | 'locked_lot',
  gx: number,
  gy: number,
  originX: number,
  originY: number,
  zoom: number,
  accentHex = '#0f766e'
): void {
  const top = gridToScreen(gx, gy, originX, originY, zoom);
  const sprite = getFloorTileSprite(style, accentHex);
  const w = (ISO_TILE_W + 2) * zoom;
  const h = (ISO_TILE_H + 2) * zoom;
  ctx.drawImage(sprite, top.sx - w * 0.5, top.sy - zoom, w, h);
}

// ---------------------------------------------------------------------------
// 2. ISOMETRIC WALLS, DOORS & WINDOWS
// ---------------------------------------------------------------------------

export function drawIsoWallEdge(
  ctx: CanvasRenderingContext2D,
  ori: WallEdgeOrientation,
  gx: number,
  gy: number,
  kind: WallEdgeKind,
  wallStyle: WallMaterialStyle,
  originX: number,
  originY: number,
  zoom: number,
  highlighted?: 'valid' | 'invalid' | 'demolish' | null
): void {
  if (kind === 'open' && !highlighted) return;

  const p1 = gridToScreen(gx, gy, originX, originY, zoom);
  const p2 =
    ori === 'H'
      ? gridToScreen(gx + 1, gy, originX, originY, zoom)
      : gridToScreen(gx, gy + 1, originX, originY, zoom);

  const wallH = 38 * zoom;

  let fillColor = '#efe8db';
  let topColor = '#d8cec0';
  let strokeColor = '#334155';
  let isGlass = false;

  if (wallStyle === 'glass_partition') {
    fillColor = 'rgba(186, 230, 253, 0.42)';
    topColor = '#1e293b';
    strokeColor = '#0f172a';
    isGlass = true;
  } else if (wallStyle === 'charcoal_steel') {
    fillColor = '#475569';
    topColor = '#334155';
    strokeColor = '#1e293b';
  } else if (wallStyle === 'oak_slat') {
    fillColor = '#b78556';
    topColor = '#8f6036';
    strokeColor = '#5c3c1e';
  } else if (wallStyle === 'acoustic_panel') {
    fillColor = '#64748b';
    topColor = '#475569';
    strokeColor = '#1e293b';
  }

  if (highlighted === 'valid') {
    fillColor = 'rgba(16, 185, 129, 0.55)';
    strokeColor = '#059669';
  } else if (highlighted === 'invalid' || highlighted === 'demolish') {
    fillColor = 'rgba(239, 68, 68, 0.55)';
    strokeColor = '#dc2626';
  }

  if (kind === 'door') {
    // Frame pillars + sunlit doorway threshold
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.5, 2.2 * zoom);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p1.sx, p1.sy - wallH);
    ctx.lineTo(p2.sx, p2.sy - wallH);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();

    // Door leaf slightly ajar
    const mx = (p1.sx + p2.sx) * 0.5;
    const my = (p1.sy + p2.sy) * 0.5;
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(mx - 4 * zoom, my + 4 * zoom);
    ctx.lineTo(mx - 4 * zoom, my + 4 * zoom - wallH * 0.86);
    ctx.lineTo(p1.sx, p1.sy - wallH * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.2 * zoom;
    ctx.beginPath();
    ctx.arc(mx - 7 * zoom, my - wallH * 0.4, 1.5 * zoom, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p1.sx, p1.sy);
  ctx.lineTo(p1.sx, p1.sy - wallH);
  ctx.lineTo(p2.sx, p2.sy - wallH);
  ctx.lineTo(p2.sx, p2.sy);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(1, 1.4 * zoom);
  ctx.stroke();

  if (kind === 'window') {
    const wy1 = wallH * 0.25;
    const wy2 = wallH * 0.82;
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy - wy1);
    ctx.lineTo(p1.sx, p1.sy - wy2);
    ctx.lineTo(p2.sx, p2.sy - wy2);
    ctx.lineTo(p2.sx, p2.sy - wy1);
    ctx.closePath();
    ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();
  }

  // Top cap trim
  ctx.beginPath();
  ctx.moveTo(p1.sx, p1.sy - wallH);
  ctx.lineTo(p2.sx, p2.sy - wallH);
  ctx.strokeStyle = isGlass ? '#0f172a' : topColor;
  ctx.lineWidth = Math.max(1.5, 3 * zoom);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 3. VERIFIED KENNEY CC0 2.5D SPRITE RENDERER (GROUND-ANCHORED, ZERO CUBOIDS)
// ---------------------------------------------------------------------------

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + ry * 0.15, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawManifestSprite(
  ctx: CanvasRenderingContext2D,
  itemId: string,
  cx: number,
  drawY: number,
  zoom: number,
  rotDeg: number
): boolean {
  const info = getDirectionalSpriteInfo(itemId, rotDeg);
  if (!info) return false;
  const img = getCachedSpriteImage(info.dir.path);
  if (!img) return false;
  const s = info.entry.scale * zoom;
  ctx.drawImage(
    img,
    cx - info.dir.ax * s,
    drawY - info.dir.ay * s,
    info.dir.w * s,
    info.dir.h * s
  );
  return true;
}

function drawDeskPeripherals(
  ctx: CanvasRenderingContext2D,
  cx: number,
  drawY: number,
  zoom: number,
  normRot: 0 | 90 | 180 | 270
): void {
  let kbOffX = 0;
  let kbOffY = 0;
  let msOffX = 0;
  let msOffY = 0;
  if (normRot === 0) {
    kbOffX = 4.5 * zoom;
    kbOffY = 2.4 * zoom;
    msOffX = 10.5 * zoom;
    msOffY = -0.8 * zoom;
  } else if (normRot === 90) {
    kbOffX = -4.5 * zoom;
    kbOffY = 2.4 * zoom;
    msOffX = 4.2 * zoom;
    msOffY = 5.4 * zoom;
  } else if (normRot === 180) {
    kbOffX = -4.5 * zoom;
    kbOffY = -2.2 * zoom;
    msOffX = -10.0 * zoom;
    msOffY = 0.8 * zoom;
  } else {
    kbOffX = 4.5 * zoom;
    kbOffY = -2.2 * zoom;
    msOffX = -3.8 * zoom;
    msOffY = -5.2 * zoom;
  }
  const kbInfo = getDirectionalSpriteInfo('keyboard_setup', normRot);
  if (kbInfo) {
    const kbImg = getCachedSpriteImage(kbInfo.dir.path);
    if (kbImg) {
      const ks = kbInfo.entry.scale * zoom;
      ctx.drawImage(
        kbImg,
        cx + kbOffX - kbInfo.dir.ax * ks,
        drawY + kbOffY - kbInfo.dir.ay * ks,
        kbInfo.dir.w * ks,
        kbInfo.dir.h * ks
      );
    }
  }
  const msInfo = getDirectionalSpriteInfo('mouse_setup', normRot);
  if (msInfo) {
    const msImg = getCachedSpriteImage(msInfo.dir.path);
    if (msImg) {
      const ms = msInfo.entry.scale * zoom;
      ctx.drawImage(
        msImg,
        cx + msOffX - msInfo.dir.ax * ms,
        drawY + msOffY - msInfo.dir.ay * ms,
        msInfo.dir.w * ms,
        msInfo.dir.h * ms
      );
    }
  }
}

export interface DepthSortableObject {
  itemId: string;
  gridX: number;
  gridY: number;
  width: number;
  height: number;
  placementLayer: string;
}

export function findSupportingFloorItem<T extends DepthSortableObject>(
  items: readonly T[],
  gx: number,
  gy: number
): T | undefined {
  return items.find(
    (o) =>
      o.placementLayer === 'floor' &&
      !o.itemId.startsWith('chair_') &&
      gx >= o.gridX &&
      gx < o.gridX + o.width &&
      gy >= o.gridY &&
      gy < o.gridY + o.height
  );
}

export function computeObjectRenderSort(
  obj: DepthSortableObject,
  supportObj?: DepthSortableObject
): { depth: number; orderTie: number; surfaceLiftPx?: number } {
  const centerGX = obj.gridX + obj.width * 0.5;
  const centerGY = obj.gridY + obj.height * 0.5;
  const ownDepth = centerGX + centerGY;

  if (obj.placementLayer === 'rug') {
    return { depth: ownDepth, orderTie: 0 };
  }
  if (obj.placementLayer === 'desk_top') {
    const supDepth = supportObj
      ? supportObj.gridX + supportObj.width * 0.5 + (supportObj.gridY + supportObj.height * 0.5) + 0.02
      : ownDepth;
    return {
      depth: Math.max(ownDepth + 0.06, supDepth + 0.05),
      orderTie: 4,
      surfaceLiftPx: supportObj ? getSupportSurfaceHeightPx(supportObj.itemId) : undefined,
    };
  }
  if (obj.itemId.startsWith('chair_')) {
    return { depth: ownDepth, orderTie: 2 };
  }
  return { depth: ownDepth + 0.02, orderTie: 3 };
}

export function drawIsoOfficeObject(
  ctx: CanvasRenderingContext2D,
  itemId: string,
  cx: number,
  cy: number,
  zoom: number,
  rotDeg: number,
  tSec: number,
  accentHex = '#0f766e',
  ghostMode?: 'valid' | 'invalid' | null,
  surfaceLiftPx?: number
): void {
  ctx.save();
  if (ghostMode === 'valid') ctx.globalAlpha = 0.72;
  else if (ghostMode === 'invalid') ctx.globalAlpha = 0.55;

  const z = zoom;
  const normRot = (((rotDeg % 360) + 360) % 360) as 0 | 90 | 180 | 270;
  const oppRot = (((normRot + 180) % 360) as 0 | 90 | 180 | 270);

  // Cohesive multi-part Kenney compositions for compound office stations (directional in 0/90/180/270)
  if (itemId === 'espresso_bar') {
    drawGroundShadow(ctx, cx, cy, 20 * z, 10 * z);
    drawManifestSprite(ctx, 'phys_nightstand', cx, cy, z, normRot);
    drawManifestSprite(ctx, 'espresso_bar', cx, cy - 18 * z, z, normRot);
    ctx.restore();
    return;
  }

  if (
    itemId === 'workstation_dev_bundle' ||
    itemId === 'workstation_creative_bundle'
  ) {
    const monRot = getItemFacingRotation(itemId, normRot);
    drawGroundShadow(ctx, cx, cy, 26 * z, 13 * z);
    drawManifestSprite(ctx, 'desk_executive', cx, cy, z, normRot);
    drawManifestSprite(ctx, 'pc_desktop', cx - 6 * z, cy - 18 * z, z, monRot);
    drawDeskPeripherals(ctx, cx - 6 * z, cy - 18 * z, z, monRot);
    if (itemId === 'workstation_creative_bundle') {
      drawManifestSprite(ctx, 'laptop_station', cx + 10 * z, cy - 15 * z, z, monRot);
    } else {
      drawManifestSprite(ctx, 'pc_desktop', cx + 8 * z, cy - 14 * z, z, monRot);
    }
    ctx.restore();
    return;
  }

  if (itemId === 'qa_test_bench') {
    const monRot = getItemFacingRotation(itemId, normRot);
    drawGroundShadow(ctx, cx, cy, 26 * z, 13 * z);
    drawManifestSprite(ctx, 'table_shared_bench', cx, cy, z, normRot);
    drawManifestSprite(ctx, 'pc_desktop', cx - 7 * z, cy - 18 * z, z, monRot);
    drawManifestSprite(ctx, 'laptop_station', cx + 8 * z, cy - 14 * z, z, monRot);
    ctx.restore();
    return;
  }

  if (itemId === 'qa_mobile_rack') {
    drawGroundShadow(ctx, cx, cy, 18 * z, 9 * z);
    drawManifestSprite(ctx, 'phys_nightstand', cx, cy, z, normRot);
    drawManifestSprite(ctx, 'laptop_station', cx, cy - 18 * z, z, normRot);
    ctx.restore();
    return;
  }

  if (itemId === 'design_pen_station' || itemId === 'ops_telemetry_wall') {
    const monRot = getItemFacingRotation(itemId, normRot);
    drawGroundShadow(ctx, cx, cy, 26 * z, 13 * z);
    drawManifestSprite(ctx, 'desk_executive', cx, cy, z, normRot);
    drawManifestSprite(ctx, 'pc_desktop', cx - 5 * z, cy - 18 * z, z, monRot);
    drawDeskPeripherals(ctx, cx - 5 * z, cy - 18 * z, z, monRot);
    drawManifestSprite(
      ctx,
      itemId === 'design_pen_station' ? 'desk_lamp_kit' : 'pc_desktop',
      cx + 10 * z,
      cy - 14 * z,
      z,
      monRot
    );
    ctx.restore();
    return;
  }

  if (itemId === 'server_rack_compute' || itemId === 'network_switch_rack') {
    drawGroundShadow(ctx, cx, cy, 18 * z, 9 * z);
    drawManifestSprite(ctx, 'phys_wardrobe', cx, cy, z, normRot);
    // Clean modern charcoal server rack bay lines + subtle status LEDs
    ctx.fillStyle = itemId === 'server_rack_compute' ? 'rgba(15, 23, 42, 0.72)' : 'rgba(30, 41, 59, 0.65)';
    ctx.beginPath();
    ctx.roundRect(cx - 8 * z, cy - 46 * z, 16 * z, 32 * z, 2 * z);
    ctx.fill();
    for (let b = 0; b < 4; b++) {
      const ly = cy - 42 * z + b * 7 * z;
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 6 * z, ly, 12 * z, 3.5 * z);
      const pulse = 0.5 + 0.5 * Math.sin(tSec * 4 + b * 1.3 + cx);
      ctx.fillStyle =
        itemId === 'server_rack_compute'
          ? `rgba(56, 189, 248, ${pulse})`
          : `rgba(52, 211, 153, ${pulse})`;
      ctx.beginPath();
      ctx.arc(cx + 3.5 * z, ly + 1.8 * z, 1.3 * z, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Crisp architectural 2.5D wall-mounted panels (replaces remaining bulky sci-fi/lamp sprites)
  if (
    itemId === 'whiteboard_sprint' ||
    itemId === 'planning_board' ||
    itemId === 'presentation_display' ||
    itemId === 'tech_code_display' ||
    itemId === 'wall_sign_plaque' ||
    itemId === 'wall_art_frame'
  ) {
    const halfW = ISO_TILE_W * 0.5 * z;
    const halfH = ISO_TILE_H * 0.5 * z;
    const onNorthWall =
      normRot === 90 || (itemId === 'whiteboard_sprint' && normRot === 0);
    // Align millimeter-flush to North H-wall or West V-wall plane
    const wx = cx + (onNorthWall ? 0.44 * halfW : -0.44 * halfW);
    const wy = cy - 0.44 * halfH;
    const span =
      itemId === 'whiteboard_sprint'
        ? 0.62
        : itemId === 'presentation_display' || itemId === 'planning_board'
        ? 0.42
        : 0.34;
    const ex = (onNorthWall ? halfW : -halfW) * span;
    const ey = halfH * span;
    const topLift =
      itemId === 'wall_art_frame' || itemId === 'wall_sign_plaque' ? 30 * z : 34 * z;
    const botLift =
      itemId === 'wall_art_frame' || itemId === 'wall_sign_plaque' ? 14 * z : 12 * z;

    const p0x = wx - ex;
    const p0y = wy - ey;
    const p1x = wx + ex;
    const p1y = wy + ey;

    // Subtle floor contact shadow along wall base
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.lineWidth = Math.max(1.5, 2.5 * z);
    ctx.beginPath();
    ctx.moveTo(p0x, p0y - 2 * z);
    ctx.lineTo(p1x, p1y - 2 * z);
    ctx.stroke();

    const frameColor =
      itemId === 'wall_art_frame'
        ? '#b45309'
        : itemId === 'wall_sign_plaque'
        ? '#d97706'
        : itemId === 'presentation_display' || itemId === 'tech_code_display'
        ? '#1e293b'
        : '#94a3b8';
    const fillColor =
      itemId === 'presentation_display' || itemId === 'tech_code_display'
        ? '#0f172a'
        : itemId === 'wall_sign_plaque'
        ? '#1e293b'
        : itemId === 'wall_art_frame'
        ? '#fef3c7'
        : '#f8fafc';

    // Outer frame parallelogram
    ctx.beginPath();
    ctx.moveTo(p0x, p0y - topLift);
    ctx.lineTo(p1x, p1y - topLift);
    ctx.lineTo(p1x, p1y - botLift);
    ctx.lineTo(p0x, p0y - botLift);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1.5, 2.4 * z);
    ctx.stroke();

    // Inner graphical details aligned along same isometric plane
    const drawStrip = (
      u0: number,
      u1: number,
      v0: number,
      v1: number,
      color: string
    ) => {
      const ix0 = p0x + (p1x - p0x) * u0;
      const iy0 = p0y + (p1y - p0y) * u0;
      const ix1 = p0x + (p1x - p0x) * u1;
      const iy1 = p0y + (p1y - p0y) * u1;
      const h0 = topLift + (botLift - topLift) * v0;
      const h1 = topLift + (botLift - topLift) * v1;
      ctx.beginPath();
      ctx.moveTo(ix0, iy0 - h0);
      ctx.lineTo(ix1, iy1 - h0);
      ctx.lineTo(ix1, iy1 - h1);
      ctx.lineTo(ix0, iy0 - h1);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    if (itemId === 'whiteboard_sprint' || itemId === 'planning_board') {
      drawStrip(0.1, 0.34, 0.2, 0.45, '#bfdbfe');
      drawStrip(0.38, 0.62, 0.2, 0.55, '#fde68a');
      drawStrip(0.66, 0.9, 0.2, 0.4, '#a7f3d0');
      drawStrip(0.1, 0.34, 0.54, 0.78, '#fecaca');
      drawStrip(0.38, 0.62, 0.62, 0.82, '#c7d2fe');
      drawStrip(0.05, 0.95, 0.94, 1.0, '#64748b'); // aluminum marker tray
    } else if (itemId === 'presentation_display') {
      drawStrip(0.1, 0.9, 0.16, 0.28, '#38bdf8');
      drawStrip(0.12, 0.32, 0.42, 0.82, '#10b981');
      drawStrip(0.38, 0.58, 0.55, 0.82, '#6366f1');
      drawStrip(0.64, 0.86, 0.36, 0.82, '#f59e0b');
    } else if (itemId === 'tech_code_display') {
      drawStrip(0.1, 0.72, 0.2, 0.3, '#38bdf8');
      drawStrip(0.15, 0.86, 0.4, 0.5, '#34d399');
      drawStrip(0.15, 0.62, 0.6, 0.7, '#a78bfa');
      drawStrip(0.1, 0.8, 0.78, 0.88, '#94a3b8');
    } else if (itemId === 'wall_sign_plaque') {
      drawStrip(0.16, 0.84, 0.28, 0.46, '#fbbf24');
      drawStrip(0.24, 0.76, 0.58, 0.72, '#e2e8f0');
    } else {
      // wall_art_frame: warm gallery matte + geometric hills & sun
      drawStrip(0.14, 0.86, 0.18, 0.84, '#e0f2fe');
      drawStrip(0.14, 0.56, 0.48, 0.84, '#0f766e');
      drawStrip(0.46, 0.86, 0.56, 0.84, '#14b8a6');
      drawStrip(0.64, 0.78, 0.24, 0.42, '#f59e0b');
    }

    ctx.restore();
    return;
  }

  if (itemId === 'monitor_dual') {
    const monInfo = getDirectionalSpriteInfo('pc_desktop', normRot);
    const drawY = cy - (surfaceLiftPx ?? 20) * z;
    if (monInfo) {
      const monImg = getCachedSpriteImage(monInfo.dir.path);
      if (monImg) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
        ctx.beginPath();
        ctx.ellipse(cx, drawY, 15 * z, 6.5 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        const ms = monInfo.entry.scale * 0.92 * z;
        const spreadX = normRot === 0 || normRot === 180 ? 5.5 * z : 6.0 * z;
        const spreadY = normRot === 0 || normRot === 180 ? -2.8 * z : 2.8 * z;
        ctx.drawImage(
          monImg,
          cx - spreadX - monInfo.dir.ax * ms,
          drawY - spreadY - monInfo.dir.ay * ms,
          monInfo.dir.w * ms,
          monInfo.dir.h * ms
        );
        ctx.drawImage(
          monImg,
          cx + spreadX - monInfo.dir.ax * ms,
          drawY + spreadY - monInfo.dir.ay * ms,
          monInfo.dir.w * ms,
          monInfo.dir.h * ms
        );
        drawDeskPeripherals(ctx, cx, drawY, z, normRot);
        ctx.restore();
        return;
      }
    }
  }

  // Use clean directional Kenney monitor instead of fixed-angle orange computer-wide
  const effectiveItemId = itemId === 'monitor_ultrawide' ? 'pc_desktop' : itemId;
  const info = getDirectionalSpriteInfo(effectiveItemId, normRot);

  if (info) {
    const { entry, dir } = info;
    const isRug = entry.layer === 'rug';
    const isDeskTop = entry.layer === 'desk_top';
    const isWall = entry.layer === 'wall';

    // Grounded soft contact shadow strictly underneath floor-resting objects
    if (!isRug && !isDeskTop && !isWall) {
      const rxFactor = entry.shadowRxFactor ?? 0.34;
      const shadowRx = Math.min(30, Math.max(8, dir.w * entry.scale * rxFactor)) * z;
      const shadowCy = cy + (entry.shadowOffsetY ?? 0) * z;
      drawGroundShadow(ctx, cx, shadowCy, shadowRx, shadowRx * 0.5);
    }

    const isMonitorSetup =
      itemId === 'pc_desktop' ||
      itemId === 'monitor_single' ||
      itemId === 'monitor_ultrawide';

    let monShiftX = 0;
    let monShiftY = 0;
    if (isMonitorSetup) {
      if (normRot === 0) {
        monShiftX = -3.5 * z;
        monShiftY = -1.8 * z;
      } else if (normRot === 90) {
        monShiftX = 3.5 * z;
        monShiftY = -1.8 * z;
      } else if (normRot === 180) {
        monShiftX = 3.5 * z;
        monShiftY = 1.6 * z;
      } else {
        monShiftX = -3.5 * z;
        monShiftY = 1.6 * z;
      }
    }

    const img = getCachedSpriteImage(dir.path);
    const lift = isDeskTop
      ? surfaceLiftPx !== undefined
        ? surfaceLiftPx
        : entry.deskOffsetY
      : entry.deskOffsetY + (isWall ? 22 : 0);
    const drawY = cy - lift * z;
    const scaleMult = itemId === 'monitor_ultrawide' ? 1.14 : 1.0;

    if (isDeskTop && (surfaceLiftPx === undefined || surfaceLiftPx > 0)) {
      const topShadowRx = Math.min(13, Math.max(5, dir.w * entry.scale * 0.26)) * z;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(cx + monShiftX * 0.5, drawY, topShadowRx, topShadowRx * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (img) {
      const s = entry.scale * scaleMult * z;
      const drawW = dir.w * s;
      const drawH = dir.h * s;
      const dx = cx + monShiftX - dir.ax * s;
      const dy = drawY + monShiftY - dir.ay * s;
      ctx.drawImage(img, dx, dy, drawW, drawH);

      if (isMonitorSetup) {
        drawDeskPeripherals(ctx, cx, drawY, z, normRot);
      }
    } else {
      // Subtle translucent footprint placeholder strictly while PNG finishes initial decode
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1.4 * z;
      ctx.beginPath();
      ctx.ellipse(cx, drawY, 14 * z, 7 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Unknown item fallback footprint ring
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2 * z;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 12 * z, 6 * z, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  void oppRot;

  if (ghostMode) {
    ctx.strokeStyle = ghostMode === 'valid' ? '#10b981' : '#ef4444';
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 20 * z, 10 * z, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 4. COHESIVE KENNEY MINI-CHARACTERS 8-ARCHETYPE ROBOTS & FOUNDER SPRITES
// ---------------------------------------------------------------------------

const ARCHETYPE_COLORS: Record<AgentArchetypeOrAny, string> = {
  planner: '#0284c7',
  researcher: '#7c3aed',
  designer: '#db2777',
  coder: '#2563eb',
  qa: '#059669',
  marketing: '#d97706',
  operations: '#4f46e5',
  manager: '#0f766e',
};

export function drawIsoRobot(
  ctx: CanvasRenderingContext2D,
  params: {
    archetype: AgentArchetypeOrAny;
    animState: string;
    status: string;
    isManager: boolean;
    name: string;
    cx: number;
    cy: number;
    zoom: number;
    tSec: number;
    selected?: boolean;
  }
): void {
  const { archetype, animState, status, isManager, cx, cy, zoom: z, tSec, selected } = params;
  const accent = ARCHETYPE_COLORS[archetype] ?? '#0f766e';

  const isWalking = animState === 'walking';
  const isWorking =
    animState === 'typing' ||
    animState === 'working_desk' ||
    animState === 'testing_device' ||
    animState === 'inspecting_screen' ||
    animState === 'reviewing_board' ||
    animState === 'presenting' ||
    animState === 'meeting';

  const bob = isWalking
    ? Math.abs(Math.sin(tSec * 9)) * 3.2 * z
    : isWorking
    ? Math.sin(tSec * 6) * 1.1 * z
    : Math.sin(tSec * 2.2) * 0.6 * z;

  const tilt = isWalking ? Math.sin(tSec * 9) * 0.045 : 0;

  ctx.save();

  // Ground contact shadow directly underneath robot feet
  ctx.fillStyle = 'rgba(15, 23, 42, 0.20)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1 * z, 11 * z, 5.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  if (selected) {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2 * z;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1 * z, 15 * z, 7.5 * z, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const charMeta =
    CHARACTER_SPRITE_MANIFEST[archetype] ?? CHARACTER_SPRITE_MANIFEST['coder'];
  const img = charMeta ? getCachedSpriteImage(charMeta.path) : null;

  ctx.save();
  ctx.translate(cx, cy - bob);
  if (tilt !== 0) ctx.rotate(tilt);

  if (img && charMeta) {
    const s = charMeta.scale * z;
    const dw = charMeta.w * s;
    const dh = charMeta.h * s;
    ctx.drawImage(img, -charMeta.ax * s, -charMeta.ay * s, dw, dh);
  } else {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -14 * z, 8 * z, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const headTopY = cy - bob - 40 * z;

  if (isWorking) {
    const pulse = 0.55 + 0.45 * Math.sin(tSec * 7);
    ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.beginPath();
    ctx.arc(cx, headTopY - 2 * z, 2.4 * z, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isManager) {
    // Golden floating Department Manager crown ring
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8 * z;
    ctx.beginPath();
    ctx.ellipse(cx, headTopY - 4 * z, 7 * z, 2.8 * z, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (status === 'unassigned') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx + 11 * z, headTopY + 4 * z, 5 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(8, Math.round(7.5 * z))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', cx + 11 * z, headTopY + 4.5 * z);
  }

  ctx.restore();
}

export function drawIsoFounder(
  ctx: CanvasRenderingContext2D,
  params: {
    variant: 'founder_casual' | 'founder_suit';
    mode: 'idle' | 'working' | 'walking';
    cx: number;
    cy: number;
    zoom: number;
    tSec: number;
  }
): void {
  const { variant, mode, cx, cy, zoom: z, tSec } = params;
  const bob =
    mode === 'walking'
      ? Math.abs(Math.sin(tSec * 8)) * 3 * z
      : mode === 'working'
      ? Math.sin(tSec * 5) * 1.1 * z
      : Math.sin(tSec * 2) * 0.6 * z;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1 * z, 12 * z, 6 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  const meta =
    CHARACTER_SPRITE_MANIFEST[variant] ?? CHARACTER_SPRITE_MANIFEST['founder_casual'];
  const img = meta ? getCachedSpriteImage(meta.path) : null;
  if (img && meta) {
    const s = meta.scale * z;
    ctx.drawImage(
      img,
      cx - meta.ax * s,
      cy - bob - meta.ay * s,
      meta.w * s,
      meta.h * s
    );
  }
  ctx.restore();
}
