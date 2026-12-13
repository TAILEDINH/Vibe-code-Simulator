import { RoomAuditReport } from '../core/office/semanticRoomEngine';
import { gridToScreen, pathIsoDiamond, tileCenterToScreen } from './isoMath';
import {
  URBAN_BUILDINGS,
  URBAN_INTERSECTIONS,
  URBAN_PARCELS,
  URBAN_PLANTING_ZONES,
  URBAN_ROAD_AXES_X,
  URBAN_ROAD_AXES_Y,
  URBAN_TREES,
  URBAN_WORLD_BOUNDS,
  validateUrbanCityLayout,
} from './urbanCityLayout';
import {
  GROUND_ELEVATION_Z,
  OFFICE_ELEVATION_Z,
  OFFICE_FLOOR_INDEX,
  PHYSICAL_APARTMENT_FLOOR_INDEX,
  PHYSICAL_FLOOR_HEIGHT_M,
  PHYSICAL_FLOOR_HEIGHT_PX,
  STANDARD_FLOOR_HEIGHT_M,
  STANDARD_FLOOR_HEIGHT_PX,
  floorsToWorldZ,
  pathWorldIsoRectAtZ,
  projectWorld3D,
  worldZToMeters,
} from './worldElevation';
import {
  getPhysicalNeighborhoodLayout,
  validatePhysicalNeighborhoodLayout,
} from './physicalNeighborhoodLayout';

/**
 * Renders non-gameplay QA / spatial-validation debug overlays onto a 2.5D canvas:
 * - Functional zone tinted footprints + labels
 * - Walkable / blocked / doorway / workstation access tile markers
 * - Object bounding footprints & semantic front-facing orientation arrows
 * - Room function identity & audit validity score header
 */
export function drawRoomDebugOverlay(
  ctx: CanvasRenderingContext2D,
  audit: RoomAuditReport,
  originX: number,
  originY: number,
  zoom: number,
  isVi: boolean
): void {
  const z = zoom;
  ctx.save();

  // 1. Construction grid coordinates & Walkability dots
  for (let lx = 0; lx < audit.walkableGrid.length; lx++) {
    const col = audit.walkableGrid[lx]!;
    for (let ly = 0; ly < col.length; ly++) {
      const gx = (audit.zones[0]?.x !== undefined ? 0 : 0) + lx;
      void gx;
    }
  }

  // 2. Functional Zones
  for (const zone of audit.zones) {
    ctx.save();
    pathIsoDiamond(ctx, zone.x, zone.y, zone.width, zone.height, originX, originY, z);
    ctx.fillStyle = `${zone.colorHex}1e`;
    ctx.fill();
    ctx.setLineDash([4 * z, 3 * z]);
    ctx.strokeStyle = zone.colorHex;
    ctx.lineWidth = Math.max(1.2, 1.5 * z);
    ctx.stroke();
    ctx.setLineDash([]);
    const pt = gridToScreen(
      zone.x + zone.width * 0.5,
      zone.y + zone.height * 0.5,
      originX,
      originY,
      z
    );
    ctx.fillStyle = zone.colorHex;
    ctx.font = `bold ${Math.max(8, Math.round(9 * z))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText((isVi ? zone.labelVi : zone.labelEn).toUpperCase(), pt.sx, pt.sy - 2 * z);
    ctx.restore();
  }

  // 3. Access tiles (Doorways, Workstations, Storage fronts, Meeting chairs)
  for (const acc of audit.accessTiles) {
    ctx.save();
    pathIsoDiamond(ctx, acc.x, acc.y, 1, 1, originX, originY, z);
    ctx.fillStyle =
      acc.kind === 'door'
        ? 'rgba(14, 165, 233, 0.25)'
        : acc.kind === 'workstation'
        ? 'rgba(16, 185, 129, 0.24)'
        : 'rgba(245, 158, 11, 0.20)';
    ctx.fill();
    ctx.strokeStyle =
      acc.kind === 'door'
        ? '#0284c7'
        : acc.kind === 'workstation'
        ? '#059669'
        : '#d97706';
    ctx.lineWidth = 1.4 * z;
    ctx.stroke();
    ctx.restore();
  }

  // 4. Semantic Object Ground Anchors, Shadow Rings, Support Stems, Depth Tags & Facing Orientation Arrows
  for (const vec of audit.anchorVectors) {
    ctx.save();
    pathIsoDiamond(ctx, vec.gridX, vec.gridY, vec.width, vec.height, originX, originY, z);
    ctx.strokeStyle = vec.hasIssue ? '#dc2626' : '#f97316';
    ctx.lineWidth = 1.5 * z;
    ctx.stroke();

    const c = tileCenterToScreen(
      vec.gridX + (vec.width - 1) * 0.5,
      vec.gridY + (vec.height - 1) * 0.5,
      originX,
      originY,
      z
    );
    // Ground & shadow anchor crosshair + ring
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.72)';
    ctx.lineWidth = 1 * z;
    ctx.beginPath();
    ctx.ellipse(c.cx, c.cy, 8 * z, 4 * z, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c.cx - 4 * z, c.cy);
    ctx.lineTo(c.cx + 4 * z, c.cy);
    ctx.moveTo(c.cx, c.cy - 2.5 * z);
    ctx.lineTo(c.cx, c.cy + 2.5 * z);
    ctx.stroke();

    // Support-surface elevation connector for desktop/computer props
    if (vec.role === 'computer' || vec.itemId === 'desk_books' || vec.itemId === 'phys_books' || vec.itemId === 'desk_lamp_kit') {
      ctx.setLineDash([2 * z, 2 * z]);
      ctx.strokeStyle = '#06b6d4';
      ctx.beginPath();
      ctx.moveTo(c.cx, c.cy);
      ctx.lineTo(c.cx, c.cy - 20 * z);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(c.cx, c.cy - 20 * z, 2.2 * z, 0, Math.PI * 2);
      ctx.fill();
    }

    const tip = tileCenterToScreen(
      vec.gridX + (vec.width - 1) * 0.5 + vec.frontDx * 0.48,
      vec.gridY + (vec.height - 1) * 0.5 + vec.frontDy * 0.48,
      originX,
      originY,
      z
    );
    ctx.strokeStyle = vec.hasIssue ? '#dc2626' : '#ea580c';
    ctx.lineWidth = 2.2 * z;
    ctx.beginPath();
    ctx.moveTo(c.cx, c.cy);
    ctx.lineTo(tip.cx, tip.cy);
    ctx.stroke();
    ctx.fillStyle = vec.hasIssue ? '#dc2626' : '#ea580c';
    ctx.beginPath();
    ctx.arc(tip.cx, tip.cy, 2.8 * z, 0, Math.PI * 2);
    ctx.fill();

    // Compact depth & rotation readout
    const dVal = (vec.gridX + vec.width * 0.5 + vec.gridY + vec.height * 0.5).toFixed(1);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.font = `bold ${Math.max(7, Math.round(7.5 * z))}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`d${dVal} r${vec.rotationDeg}`, c.cx, c.cy + 8 * z);
    ctx.restore();
  }

  // 5. Room Function & Spatial Audit Score Pill
  const topAnchor = gridToScreen(
    (audit.zones[0]?.x ?? 0) + 1.5,
    (audit.zones[0]?.y ?? 0) - 0.3,
    originX,
    originY,
    z
  );
  const label = `${isVi ? audit.labelVi : audit.labelEn} • ${audit.score}/100 ${
    audit.isValid ? 'VALID' : 'ISSUES'
  }`;
  ctx.font = 'bold 10.5px sans-serif';
  const tw = ctx.measureText(label).width + 16;
  ctx.fillStyle = audit.isValid ? 'rgba(6, 78, 59, 0.90)' : 'rgba(153, 27, 27, 0.92)';
  ctx.beginPath();
  ctx.roundRect(topAnchor.sx - tw * 0.5, topAnchor.sy - 36 * z, tw, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(label, topAnchor.sx, topAnchor.sy - 36 * z + 13.5);

  ctx.restore();
}

/**
 * Developer QA overlay verifying exact 1:1 mapping of the canonical 32x32 logical grid
 * (1,024 individual cells):
 * - Draws every single cell boundary (0..gridW, 0..gridH)
 * - Labels all column indices (C0..C31) & row indices (R0..R31) along perimeter edges
 * - Draws coordinate labels (x,y) inside cells
 * - Highlights and labels the 4 canonical grid corners: (0,0), (31,0), (31,31), (0,31)
 */
export function drawGrid32x32DebugOverlay(params: {
  ctx: CanvasRenderingContext2D;
  gridW: number;
  gridH: number;
  originX: number;
  originY: number;
  zoom: number;
  viewportW: number;
  viewportH: number;
  hoverTile: { x: number; y: number } | null;
}): void {
  const { ctx, gridW, gridH, originX, originY, zoom, viewportW, viewportH, hoverTile } = params;

  ctx.save();

  // 1. Crisp 1:1 logical cell boundary lines across all 32x32 cells
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
  ctx.lineWidth = Math.max(0.8, 1.0 * zoom);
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

  // 2. Column (0..31) & Row (0..31) perimeter coordinate rulers
  const rulerFontPx = Math.max(7, Math.min(12, Math.round(10 * zoom)));
  ctx.font = `700 ${rulerFontPx}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let gx = 0; gx < gridW; gx += 1) {
    const pt = gridToScreen(gx + 0.5, -0.45, originX, originY, zoom);
    if (pt.sx < -40 || pt.sx > viewportW + 40 || pt.sy < -20 || pt.sy > viewportH + 20) continue;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(pt.sx - 9, pt.sy - 6, 18, 12);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`C${gx}`, pt.sx, pt.sy);
  }

  for (let gy = 0; gy < gridH; gy += 1) {
    const pt = gridToScreen(-0.45, gy + 0.5, originX, originY, zoom);
    if (pt.sx < -40 || pt.sx > viewportW + 40 || pt.sy < -20 || pt.sy > viewportH + 20) continue;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(pt.sx - 9, pt.sy - 6, 18, 12);
    ctx.fillStyle = '#34d399';
    ctx.fillText(`R${gy}`, pt.sx, pt.sy);
  }

  // 3. Per-cell coordinate labels (x,y)
  const cellStride = zoom >= 0.72 ? 1 : zoom >= 0.45 ? 2 : 4;
  const cellFontPx = Math.max(6.5, Math.min(11, Math.round(8.5 * zoom)));
  ctx.font = `600 ${cellFontPx}px monospace`;
  ctx.fillStyle = 'rgba(127, 29, 29, 0.82)';
  for (let gy = 0; gy < gridH; gy += cellStride) {
    for (let gx = 0; gx < gridW; gx += cellStride) {
      const c = tileCenterToScreen(gx, gy, originX, originY, zoom);
      if (c.cx < -30 || c.cx > viewportW + 30 || c.cy < -20 || c.cy > viewportH + 20) continue;
      ctx.fillText(`${gx},${gy}`, c.cx, c.cy);
    }
  }

  // 4. Four canonical grid corners highlighted & labeled explicitly
  const corners = [
    { gx: 0, gy: 0, label: 'NW (0,0)', color: '#0284c7' },
    { gx: gridW - 1, gy: 0, label: `NE (${gridW - 1},0)`, color: '#7c3aed' },
    { gx: gridW - 1, gy: gridH - 1, label: `SE (${gridW - 1},${gridH - 1})`, color: '#dc2626' },
    { gx: 0, gy: gridH - 1, label: `SW (0,${gridH - 1})`, color: '#059669' },
  ];
  for (const corner of corners) {
    pathIsoDiamond(ctx, corner.gx, corner.gy, 1, 1, originX, originY, zoom);
    ctx.fillStyle = `${corner.color}44`;
    ctx.fill();
    ctx.strokeStyle = corner.color;
    ctx.lineWidth = Math.max(2, 2.5 * zoom);
    ctx.stroke();

    const pt = tileCenterToScreen(corner.gx, corner.gy, originX, originY, zoom);
    ctx.font = '700 11px monospace';
    const tw = ctx.measureText(corner.label).width + 12;
    ctx.fillStyle = corner.color;
    ctx.beginPath();
    ctx.roundRect(pt.cx - tw * 0.5, pt.cy - 24, tw, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(corner.label, pt.cx, pt.cy - 15);
  }

  // 5. Hovered tile highlight for mouse-to-cell verification
  if (hoverTile) {
    pathIsoDiamond(ctx, hoverTile.x, hoverTile.y, 1, 1, originX, originY, zoom);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 6. Developer verification telemetry banner (debug-only)
  const banner = `DEBUG 32×32 GRID VERIFICATION • ${gridW}×${gridH} = ${gridW * gridH} LOGICAL CELLS (1:1) • ZOOM ${Math.round(zoom * 100)}%${
    hoverTile ? ` • HOVER (${hoverTile.x},${hoverTile.y})` : ''
  }`;
  ctx.font = '700 12px monospace';
  const bw = ctx.measureText(banner).width + 24;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect((viewportW - bw) * 0.5, 14, bw, 28, 6);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(banner, viewportW * 0.5, 28);

  ctx.restore();
}

export type UrbanDebugOverlayMode = 'off' | 'spatial_topdown' | 'elevation';

/**
 * Developer QA Overlay #1 (Phase 10):
 * True Top-Down Spatial Layout Debug View showing Roads, Sidewalks, Intersections,
 * Building Parcels, Pocket Parks, Valid Planting Zones, Grounded Building Footprints (Z=0),
 * Anchored Trees, and the 32×32 Office Floor Walkable/Collision Map.
 */
export function drawUrbanSpatialTopDownDebugOverlay(params: {
  ctx: CanvasRenderingContext2D;
  viewportW: number;
  viewportH: number;
  gridW: number;
  gridH: number;
  rooms: Array<{ id: string; x: number; y: number; width: number; height: number }>;
  placedObjects: Array<{ gridX: number; gridY: number; width: number; height: number; blocksMovement: boolean }>;
}): void {
  const { ctx, viewportW, viewportH, gridW, gridH, rooms, placedObjects } = params;
  const env = URBAN_WORLD_BOUNDS;
  const worldW = env.maxX - env.minX;
  const worldH = env.maxY - env.minY;

  ctx.save();
  // Clean drafting slate backdrop
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, viewportW, viewportH);

  const padTop = 64;
  const padBottom = 56;
  const padSide = 44;
  const availW = viewportW - padSide * 2;
  const availH = viewportH - padTop - padBottom;
  const scale = Math.min(availW / worldW, availH / worldH);
  const mapW = worldW * scale;
  const mapH = worldH * scale;
  const ox = (viewportW - mapW) * 0.5;
  const oy = padTop + (availH - mapH) * 0.5;

  const toPx = (wx: number, wy: number) => ({
    x: ox + (wx - env.minX) * scale,
    y: oy + (wy - env.minY) * scale,
  });

  // World ground frame
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(ox, oy, mapW, mapH);

  // 1. Sidewalk bands (blue)
  ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
  for (const rx of URBAN_ROAD_AXES_X) {
    const p = toPx(rx.sidewalkMin, env.minY);
    ctx.fillRect(p.x, p.y, (rx.sidewalkMax - rx.sidewalkMin) * scale, worldH * scale);
  }
  for (const ry of URBAN_ROAD_AXES_Y) {
    const p = toPx(env.minX, ry.sidewalkMin);
    ctx.fillRect(p.x, p.y, worldW * scale, (ry.sidewalkMax - ry.sidewalkMin) * scale);
  }

  // 2. Road asphalt corridors (slate-red outline)
  for (const rx of URBAN_ROAD_AXES_X) {
    const p = toPx(rx.asphaltMin, env.minY);
    ctx.fillStyle = rx.kind === 'avenue' ? '#334155' : '#475569';
    ctx.fillRect(p.x, p.y, (rx.asphaltMax - rx.asphaltMin) * scale, worldH * scale);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x, p.y, (rx.asphaltMax - rx.asphaltMin) * scale, worldH * scale);
  }
  for (const ry of URBAN_ROAD_AXES_Y) {
    const p = toPx(env.minX, ry.asphaltMin);
    ctx.fillStyle = ry.kind === 'avenue' ? '#334155' : '#475569';
    ctx.fillRect(p.x, p.y, worldW * scale, (ry.asphaltMax - ry.asphaltMin) * scale);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x, p.y, worldW * scale, (ry.asphaltMax - ry.asphaltMin) * scale);
  }

  // 3. Intersections (amber highlight)
  for (const ix of URBAN_INTERSECTIONS) {
    const p = toPx(ix.minX, ix.minY);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.fillRect(p.x, p.y, (ix.maxX - ix.minX) * scale, (ix.maxY - ix.minY) * scale);
  }

  // 4. Parcels (violet for building parcels, emerald for pocket parks, cyan for HQ Tower parcel)
  for (const parcel of URBAN_PARCELS) {
    const p = toPx(parcel.bounds.minX, parcel.bounds.minY);
    const pw = (parcel.bounds.maxX - parcel.bounds.minX) * scale;
    const ph = (parcel.bounds.maxY - parcel.bounds.minY) * scale;
    if (parcel.kind === 'pocket_park') {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.strokeStyle = '#10b981';
    } else if (parcel.kind === 'hq_tower_parcel') {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
      ctx.strokeStyle = '#38bdf8';
    } else {
      ctx.fillStyle = 'rgba(139, 92, 246, 0.14)';
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.85)';
    }
    ctx.lineWidth = 1.2;
    ctx.fillRect(p.x, p.y, pw, ph);
    ctx.strokeRect(p.x, p.y, pw, ph);
  }

  // 5. Planting zones (bright emerald)
  for (const z of URBAN_PLANTING_ZONES) {
    const p = toPx(z.bounds.minX, z.bounds.minY);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.42)';
    ctx.fillRect(p.x, p.y, (z.bounds.maxX - z.bounds.minX) * scale, (z.bounds.maxY - z.bounds.minY) * scale);
  }

  // 6. Grounded Building Footprints (Z = 0) with floor-count badges
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const b of URBAN_BUILDINGS) {
    const p = toPx(b.gx, b.gy);
    const bw = b.w * scale;
    const bh = b.h * scale;
    ctx.fillStyle =
      b.distanceLayer === 'near'
        ? 'rgba(99, 102, 241, 0.58)'
        : b.distanceLayer === 'mid'
        ? 'rgba(129, 140, 248, 0.44)'
        : 'rgba(148, 163, 184, 0.34)';
    ctx.strokeStyle = '#e0e7ff';
    ctx.lineWidth = 1.1;
    ctx.fillRect(p.x, p.y, bw, bh);
    ctx.strokeRect(p.x, p.y, bw, bh);
    if (bw >= 22 && bh >= 16) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 9px monospace';
      ctx.fillText(`${b.floors}F`, p.x + bw * 0.5, p.y + bh * 0.5);
    }
  }

  // 7. Trees (strictly inside planting zones & pocket parks)
  for (const t of URBAN_TREES) {
    const p = toPx(t.gx, t.gy);
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(2.2, t.canopyRadiusTiles * scale * 0.75), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // 8. Central 32×32 Floor-42 Office Grid, Rooms & Collision Footprints inside HQ Tower Parcel
  const hqP = toPx(0, 0);
  const hqW = gridW * scale;
  const hqH = gridH * scale;
  ctx.fillStyle = 'rgba(248, 250, 252, 0.90)';
  ctx.fillRect(hqP.x, hqP.y, hqW, hqH);
  ctx.strokeStyle = 'rgba(14, 165, 233, 0.45)';
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= gridW; i += 4) {
    const x = hqP.x + i * scale;
    ctx.beginPath();
    ctx.moveTo(x, hqP.y);
    ctx.lineTo(x, hqP.y + hqH);
    ctx.stroke();
  }
  for (let j = 0; j <= gridH; j += 4) {
    const y = hqP.y + j * scale;
    ctx.beginPath();
    ctx.moveTo(hqP.x, y);
    ctx.lineTo(hqP.x + hqW, y);
    ctx.stroke();
  }
  for (const r of rooms) {
    const rp = toPx(r.x, r.y);
    ctx.fillStyle = 'rgba(217, 119, 6, 0.35)';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6;
    ctx.fillRect(rp.x, rp.y, r.width * scale, r.height * scale);
    ctx.strokeRect(rp.x, rp.y, r.width * scale, r.height * scale);
  }
  for (const o of placedObjects) {
    if (!o.blocksMovement) continue;
    const op = toPx(o.gridX, o.gridY);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(op.x, op.y, o.width * scale, o.height * scale);
  }
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2;
  ctx.strokeRect(hqP.x, hqP.y, hqW, hqH);
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 10px monospace';
  ctx.fillText('HQ TOWER (F42 • 32×32)', hqP.x + hqW * 0.5, hqP.y + 12);

  // Header & Legend
  const validation = validateUrbanCityLayout();
  const title = `DEBUG TOP-DOWN URBAN SPATIAL LAYOUT • ${validation.stats.roadCount} ROADS • ${validation.stats.parcelCount} PARCELS • ${validation.stats.buildingCount} BUILDINGS • ${validation.stats.parkCount} PARKS • ${validation.stats.treeCount} TREES • ${
    validation.valid ? '0 VIOLATIONS' : `${validation.errors.length} ERRORS`
  }`;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.fillRect(0, 0, viewportW, 48);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 12px monospace';
  ctx.fillText(title, viewportW * 0.5, 24);

  const legendItems: Array<[string, string]> = [
    ['#475569', 'Road Asphalt (Z=0)'],
    ['#38bdf8', 'Sidewalk Zones'],
    ['#f59e0b', 'Intersections'],
    ['#a78bfa', 'Building Parcels'],
    ['#6366f1', 'Building Footprints (Z=0)'],
    ['#22c55e', 'Parks & Valid Tree Zones'],
    ['#b45309', 'Office Rooms (F42)'],
    ['#dc2626', 'Blocked Collision Tiles'],
  ];
  const lxStep = viewportW / legendItems.length;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.fillRect(0, viewportH - 42, viewportW, 42);
  ctx.font = '600 10.5px monospace';
  ctx.textAlign = 'left';
  legendItems.forEach(([col, text], idx) => {
    const x = idx * lxStep + 14;
    const y = viewportH - 21;
    ctx.fillStyle = col;
    ctx.fillRect(x, y - 6, 12, 12);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(text, x + 18, y);
  });

  ctx.restore();
}

/**
 * Developer QA Overlay #2 (Phase 10):
 * World X/Y/Z Elevation Verification Overlay showing:
 *  - Office Floor 42 elevation (Z = 1,008px = 159.6m)
 *  - Graduated vertical elevation ruler from Ground (Z = 0, F0, 0.0m) up to Floor 42
 *  - Per-building base elevation (Z=0), roof elevation (Z=topZ), floor count & distance layer
 */
export function drawWorldElevationDebugOverlay(params: {
  ctx: CanvasRenderingContext2D;
  viewportW: number;
  viewportH: number;
  gridW: number;
  gridH: number;
  originX: number;
  originY: number;
  zoom: number;
}): void {
  const { ctx, viewportW, viewportH, gridW, gridH, originX, originY, zoom } = params;
  ctx.save();

  // 1. Vertical Master Elevation Ruler along HQ Tower's East Corner (gx = gridW + 1.5, gy = gridH)
  const rx = gridW + 1.2;
  const ry = gridH + 1.2;
  const pGround = projectWorld3D(rx, ry, GROUND_ELEVATION_Z, originX, originY, zoom);
  const pOffice = projectWorld3D(rx, ry, OFFICE_ELEVATION_Z, originX, originY, zoom);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(pGround.sx, pGround.sy);
  ctx.lineTo(pOffice.sx, pOffice.sy);
  ctx.stroke();

  // Elevation floor tick marks (F0, F10, F20, F30, F40, F42)
  ctx.font = '700 10px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const f of [0, 10, 20, 30, 40, OFFICE_FLOOR_INDEX]) {
    const wz = floorsToWorldZ(f);
    const pt = projectWorld3D(rx, ry, wz, originX, originY, zoom);
    ctx.strokeStyle = f === OFFICE_FLOOR_INDEX ? '#38bdf8' : f === 0 ? '#22c55e' : '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pt.sx - 8, pt.sy);
    ctx.lineTo(pt.sx + 8, pt.sy);
    ctx.stroke();

    const lbl = `F${f} • Z=${wz} (${worldZToMeters(wz).toFixed(0)}m)${f === OFFICE_FLOOR_INDEX ? ' [OFFICE]' : f === 0 ? ' [GROUND]' : ''}`;
    const tw = ctx.measureText(lbl).width + 10;
    ctx.fillStyle = f === OFFICE_FLOOR_INDEX ? 'rgba(2, 132, 199, 0.94)' : f === 0 ? 'rgba(21, 128, 61, 0.94)' : 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(pt.sx + 10, pt.sy - 8, tw, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(lbl, pt.sx + 15, pt.sy);
  }

  // 2. Per-building Z-plumb lines & World Elevation Badges (base Z=0 -> roof Z=topZ)
  const hqN = projectWorld3D(-1.5, -1.5, OFFICE_ELEVATION_Z, originX, originY, zoom);
  const hqS = projectWorld3D(gridW + 1, gridH + 1, OFFICE_ELEVATION_Z, originX, originY, zoom);
  const hqE = projectWorld3D(gridW + 1, -1.5, OFFICE_ELEVATION_Z, originX, originY, zoom);
  const hqW = projectWorld3D(-1.5, gridH + 1, OFFICE_ELEVATION_Z, originX, originY, zoom);
  const hqCx = (hqE.sx + hqW.sx) * 0.5;
  const hqCy = (hqN.sy + hqS.sy) * 0.5;
  const hqHalfW = Math.max(1, (hqE.sx - hqW.sx) * 0.5);
  const hqHalfH = Math.max(1, (hqS.sy - hqN.sy) * 0.5);
  const insideHqDiamond = (sx: number, sy: number) =>
    Math.abs(sx - hqCx) / hqHalfW + Math.abs(sy - hqCy) / hqHalfH < 1.02;

  ctx.textAlign = 'center';
  for (const b of URBAN_BUILDINGS) {
    const basePt = projectWorld3D(b.gx + b.w * 0.5, b.gy + b.h * 0.5, GROUND_ELEVATION_Z, originX, originY, zoom);
    const roofPt = projectWorld3D(b.gx + b.w * 0.5, b.gy + b.h * 0.5, b.topZ, originX, originY, zoom);
    if (roofPt.sx < 40 || roofPt.sx > viewportW - 40 || roofPt.sy < 54 || roofPt.sy > viewportH - 20) {
      continue;
    }
    if (insideHqDiamond(roofPt.sx, roofPt.sy)) {
      continue;
    }

    // Only draw full vertical Z-plumb line down to Z=0 when the base is not occluded behind Floor 42's diamond
    if (!insideHqDiamond(basePt.sx, basePt.sy)) {
      ctx.strokeStyle =
        b.distanceLayer === 'near'
          ? 'rgba(56, 189, 248, 0.85)'
          : b.distanceLayer === 'mid'
          ? 'rgba(167, 139, 250, 0.75)'
          : 'rgba(251, 191, 36, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(basePt.sx, basePt.sy);
      ctx.lineTo(roofPt.sx, roofPt.sy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ground anchor dot at Z=0
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(basePt.sx, basePt.sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Compact elevation tag on roof
    const tag = `F${b.floors} • Z:0→${b.topZ} (${worldZToMeters(b.topZ).toFixed(0)}m) • ${b.distanceLayer.toUpperCase()}`;
    ctx.font = '700 9px monospace';
    const tw = ctx.measureText(tag).width + 10;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.beginPath();
    ctx.roundRect(roofPt.sx - tw * 0.5, roofPt.sy - 16, tw, 15, 3);
    ctx.fill();
    ctx.strokeStyle =
      b.distanceLayer === 'near' ? '#38bdf8' : b.distanceLayer === 'mid' ? '#a78bfa' : '#fbbf24';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(tag, roofPt.sx, roofPt.sy - 8.5);
  }

  // 3. Top Elevation Telemetry Header
  const banner = `DEBUG WORLD X/Y/Z ELEVATION • OFFICE = FLOOR ${OFFICE_FLOOR_INDEX} (Z=${OFFICE_ELEVATION_Z}px / ${worldZToMeters(OFFICE_ELEVATION_Z).toFixed(1)}m) • STREET GROUND = Z=0 (0.0m) • 1 FLOOR = ${STANDARD_FLOOR_HEIGHT_PX}px (${STANDARD_FLOOR_HEIGHT_M}m)`;
  ctx.font = '700 11.5px monospace';
  const bw = ctx.measureText(banner).width + 24;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.beginPath();
  ctx.roundRect((viewportW - bw) * 0.5, 12, bw, 28, 6);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(banner, viewportW * 0.5, 26);

  ctx.restore();
}

export type PhysicalOutdoorDebugMode = 'off' | 'spatial_zones' | 'grounding_collision';

/**
 * Physical Space Developer QA Overlay #1:
 * Top-Down Neighborhood Spatial & Walkability Debug Map showing:
 *  - Narrow connected residential roads & intersections
 *  - Raised concrete sidewalks & crosswalks
 *  - Residential parcels, pocket parks, planting zones, & parking bays
 *  - Grounded building footprints (Z=0), entrances & pedestrian walkways
 *  - Grounded trees strictly inside valid planting zones
 *  - Central Player Apartment Parcel & Floor-4 Footprint
 */
export function drawPhysicalSpatialZonesDebugOverlay(params: {
  ctx: CanvasRenderingContext2D;
  viewportW: number;
  viewportH: number;
  roomW: number;
  roomH: number;
  isHighRiseStage: boolean;
}): void {
  const { ctx, viewportW, viewportH, roomW, roomH, isHighRiseStage } = params;
  const layout = getPhysicalNeighborhoodLayout(roomW, roomH, isHighRiseStage);
  const validation = validatePhysicalNeighborhoodLayout(roomW, roomH, isHighRiseStage);
  const wb = layout.worldBounds;
  const worldW = wb.maxX - wb.minX;
  const worldH = wb.maxY - wb.minY;

  ctx.save();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, viewportW, viewportH);

  const padTop = 60;
  const padBottom = 52;
  const padSide = 44;
  const availW = viewportW - padSide * 2;
  const availH = viewportH - padTop - padBottom;
  const scale = Math.min(availW / worldW, availH / worldH);
  const mapW = worldW * scale;
  const mapH = worldH * scale;
  const ox = (viewportW - mapW) * 0.5;
  const oy = padTop + (availH - mapH) * 0.5;

  const toPx = (wx: number, wy: number) => ({
    x: ox + (wx - wb.minX) * scale,
    y: oy + (wy - wb.minY) * scale,
  });

  // Ground background
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(ox, oy, mapW, mapH);

  // 1. Walkable Sidewalk Bands (sky blue)
  ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
  for (const rx of layout.roadsX) {
    const p = toPx(rx.sidewalkMin, wb.minY);
    ctx.fillRect(p.x, p.y, (rx.sidewalkMax - rx.sidewalkMin) * scale, worldH * scale);
  }
  for (const ry of layout.roadsY) {
    const p = toPx(wb.minX, ry.sidewalkMin);
    ctx.fillRect(p.x, p.y, worldW * scale, (ry.sidewalkMax - ry.sidewalkMin) * scale);
  }

  // 2. Narrow Asphalt Road Corridors (slate with red non-walkable border)
  for (const rx of layout.roadsX) {
    const p = toPx(rx.asphaltMin, wb.minY);
    ctx.fillStyle = '#334155';
    ctx.fillRect(p.x, p.y, (rx.asphaltMax - rx.asphaltMin) * scale, worldH * scale);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x, p.y, (rx.asphaltMax - rx.asphaltMin) * scale, worldH * scale);
  }
  for (const ry of layout.roadsY) {
    const p = toPx(wb.minX, ry.asphaltMin);
    ctx.fillStyle = '#334155';
    ctx.fillRect(p.x, p.y, worldW * scale, (ry.asphaltMax - ry.asphaltMin) * scale);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x, p.y, worldW * scale, (ry.asphaltMax - ry.asphaltMin) * scale);
  }

  // 3. Intersections & Crosswalk Walkable Zones (amber)
  for (const ix of layout.intersections) {
    const p = toPx(ix.minX, ix.minY);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.34)';
    ctx.fillRect(p.x, p.y, (ix.maxX - ix.minX) * scale, (ix.maxY - ix.minY) * scale);
  }

  // 4. Parcels (Residential blocks, Pocket Parks, Player Apartment Parcel)
  for (const parcel of layout.parcels) {
    const p = toPx(parcel.bounds.minX, parcel.bounds.minY);
    const pw = (parcel.bounds.maxX - parcel.bounds.minX) * scale;
    const ph = (parcel.bounds.maxY - parcel.bounds.minY) * scale;
    if (parcel.kind === 'pocket_park') {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.24)';
      ctx.strokeStyle = '#10b981';
    } else if (parcel.kind === 'player_apartment_parcel') {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.24)';
      ctx.strokeStyle = '#38bdf8';
    } else {
      ctx.fillStyle = 'rgba(139, 92, 246, 0.14)';
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.8)';
    }
    ctx.lineWidth = 1.2;
    ctx.fillRect(p.x, p.y, pw, ph);
    ctx.strokeRect(p.x, p.y, pw, ph);
  }

  // 5. Green Planting Zones (bright emerald)
  for (const pz of layout.plantingZones) {
    const p = toPx(pz.bounds.minX, pz.bounds.minY);
    ctx.fillStyle = pz.kind === 'sidewalk_verge' ? 'rgba(74, 222, 128, 0.72)' : 'rgba(34, 197, 94, 0.42)';
    ctx.fillRect(p.x, p.y, (pz.bounds.maxX - pz.bounds.minX) * scale, (pz.bounds.maxY - pz.bounds.minY) * scale);
  }

  // 6. Walkable Park Footpaths & Building Entrance Walkways (bright cyan)
  for (const wk of layout.walkableZones) {
    if (wk.kind !== 'park_path' && wk.kind !== 'building_walkway') continue;
    const p = toPx(wk.bounds.minX, wk.bounds.minY);
    ctx.fillStyle = wk.kind === 'park_path' ? 'rgba(56, 189, 248, 0.5)' : 'rgba(34, 211, 238, 0.78)';
    ctx.fillRect(p.x, p.y, (wk.bounds.maxX - wk.bounds.minX) * scale, (wk.bounds.maxY - wk.bounds.minY) * scale);
  }

  // 7. Off-street parking bays (slate-amber)
  for (const bay of layout.parkingBays) {
    const p = toPx(bay.bounds.minX, bay.bounds.minY);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.1;
    ctx.fillRect(p.x, p.y, (bay.bounds.maxX - bay.bounds.minX) * scale, (bay.bounds.maxY - bay.bounds.minY) * scale);
    ctx.strokeRect(p.x, p.y, (bay.bounds.maxX - bay.bounds.minX) * scale, (bay.bounds.maxY - bay.bounds.minY) * scale);
  }

  // 8. Grounded Residential Buildings (indigo) + Entrance Door Dots (yellow)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const b of layout.buildings) {
    const p = toPx(b.gx, b.gy);
    const bw = b.w * scale;
    const bh = b.h * scale;
    ctx.fillStyle = b.depthBucket === 'front_apt' ? 'rgba(99, 102, 241, 0.62)' : 'rgba(129, 140, 248, 0.5)';
    ctx.strokeStyle = '#e0e7ff';
    ctx.lineWidth = 1.1;
    ctx.fillRect(p.x, p.y, bw, bh);
    ctx.strokeRect(p.x, p.y, bw, bh);
    if (bw >= 24 && bh >= 18) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 9px monospace';
      ctx.fillText(`${b.floors}F`, p.x + bw * 0.5, p.y + bh * 0.5);
    }
    const dp = toPx(b.entrance.doorX, b.entrance.doorY);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(dp.x, dp.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 9. Player Apartment Building Footprint & Ground Entrance
  const pf = layout.playerBuildingFootprint;
  const pp = toPx(pf.minX, pf.minY);
  const ppw = (pf.maxX - pf.minX) * scale;
  const pph = (pf.maxY - pf.minY) * scale;
  ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.2;
  ctx.fillRect(pp.x, pp.y, ppw, pph);
  ctx.strokeRect(pp.x, pp.y, ppw, pph);
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 10px monospace';
  ctx.fillText(`PLAYER APT (F${PHYSICAL_APARTMENT_FLOOR_INDEX})`, pp.x + ppw * 0.5, pp.y + pph * 0.5);
  const pd = toPx(layout.playerBuildingEntrance.doorX, layout.playerBuildingEntrance.doorY);
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(pd.x, pd.y, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // 10. Grounded Trees (strictly inside planting zones!)
  for (const tr of layout.trees) {
    const p = toPx(tr.gx, tr.gy);
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(2.5, tr.canopyRadiusTiles * scale * 0.62), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  // Top Header & Bottom Legend
  const title = `DEBUG PHYSICAL SPACE SPATIAL & WALKABILITY MAP • ${validation.stats.worldWidthTiles}×${validation.stats.worldHeightTiles} TILES (${validation.stats.areaExpansionFactor}× AREA) • ${validation.stats.roadCount} ROADS • ${validation.stats.buildingCount} BLDGS • ${validation.stats.treeCount} TREES • ${
    validation.valid ? '0 VIOLATIONS' : `${validation.errors.length} ERRORS`
  }`;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.fillRect(0, 0, viewportW, 46);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 11.5px monospace';
  ctx.fillText(title, viewportW * 0.5, 23);

  const legendItems: Array<[string, string]> = [
    ['#334155', 'Roads (Z=0)'],
    ['#38bdf8', 'Walkable Sidewalks'],
    ['#22d3ee', 'Park Paths & Walkways'],
    ['#a78bfa', 'Residential Parcels'],
    ['#6366f1', 'Building Footprints'],
    ['#22c55e', 'Green & Tree Zones'],
    ['#f59e0b', 'Player Apartment (F4)'],
    ['#fde047', 'Building Entrances'],
  ];
  const lxStep = viewportW / legendItems.length;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.fillRect(0, viewportH - 40, viewportW, 40);
  ctx.font = '600 10px monospace';
  ctx.textAlign = 'left';
  legendItems.forEach(([col, text], idx) => {
    const x = idx * lxStep + 12;
    const y = viewportH - 20;
    ctx.fillStyle = col;
    ctx.fillRect(x, y - 6, 11, 11);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(text, x + 16, y);
  });

  ctx.restore();
}

/**
 * Physical Space Developer QA Overlay #2:
 * Isometric Object Footprints, World Elevation (Z=0 -> topZ), and Collision Boundaries Overlay.
 */
export function drawPhysicalGroundingCollisionDebugOverlay(params: {
  ctx: CanvasRenderingContext2D;
  viewportW: number;
  viewportH: number;
  roomW: number;
  roomH: number;
  originX: number;
  originY: number;
  zoom: number;
  isHighRiseStage: boolean;
}): void {
  const { ctx, viewportW, viewportH, roomW, roomH, originX, originY, zoom, isHighRiseStage } = params;
  const layout = getPhysicalNeighborhoodLayout(roomW, roomH, isHighRiseStage);
  const validation = validatePhysicalNeighborhoodLayout(roomW, roomH, isHighRiseStage);
  const anchorZ = layout.anchorElevationZ;

  ctx.save();

  // 1. Collision Footprint Outlines at Z = 0 for all buildings, tree trunks, props & player apartment
  for (const col of layout.collisionBoxes) {
    const b = col.bounds;
    pathWorldIsoRectAtZ(
      ctx,
      b.minX,
      b.minY,
      b.maxX - b.minX,
      b.maxY - b.minY,
      GROUND_ELEVATION_Z,
      originX,
      originY,
      zoom,
      anchorZ
    );
    if (col.sourceKind === 'player_apartment') {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
    } else if (col.sourceKind === 'building') {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6;
    } else if (col.sourceKind === 'tree_trunk') {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 1.3;
    } else {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
    }
    ctx.fill();
    ctx.stroke();
  }

  // 2. Player Apartment Master Vertical Elevation Ruler (Z=0 Ground -> Floor 4 Slab)
  const rx = layout.playerBuildingFootprint.maxX + 0.5;
  const ry = layout.playerBuildingFootprint.maxY + 0.2;
  const pGround = projectWorld3D(rx, ry, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
  const pApt = projectWorld3D(rx, ry, anchorZ, originX, originY, zoom, anchorZ);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(pGround.sx, pGround.sy);
  ctx.lineTo(pApt.sx, pApt.sy);
  ctx.stroke();

  ctx.font = '700 10px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const floorMarks = [
    { label: `F1 GROUND • Z=0 (0.0m)`, wz: 0, color: 'rgba(21, 128, 61, 0.94)' },
    { label: `F2 • Z=${PHYSICAL_FLOOR_HEIGHT_PX + 9} (${worldZToMeters(PHYSICAL_FLOOR_HEIGHT_PX, PHYSICAL_FLOOR_HEIGHT_PX, PHYSICAL_FLOOR_HEIGHT_M).toFixed(1)}m)`, wz: PHYSICAL_FLOOR_HEIGHT_PX + 9, color: 'rgba(15, 23, 42, 0.88)' },
    { label: `F3 • Z=${PHYSICAL_FLOOR_HEIGHT_PX * 2 + 9} (${worldZToMeters(PHYSICAL_FLOOR_HEIGHT_PX * 2, PHYSICAL_FLOOR_HEIGHT_PX, PHYSICAL_FLOOR_HEIGHT_M).toFixed(1)}m)`, wz: PHYSICAL_FLOOR_HEIGHT_PX * 2 + 9, color: 'rgba(15, 23, 42, 0.88)' },
    { label: `F${PHYSICAL_APARTMENT_FLOOR_INDEX} PLAYER APT • Z=${anchorZ} (${worldZToMeters(anchorZ, PHYSICAL_FLOOR_HEIGHT_PX, PHYSICAL_FLOOR_HEIGHT_M).toFixed(1)}m)`, wz: anchorZ, color: 'rgba(2, 132, 199, 0.95)' },
  ];
  for (const mk of floorMarks) {
    const pt = projectWorld3D(rx, ry, mk.wz, originX, originY, zoom, anchorZ);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pt.sx - 7, pt.sy);
    ctx.lineTo(pt.sx + 7, pt.sy);
    ctx.stroke();
    const tw = ctx.measureText(mk.label).width + 10;
    ctx.fillStyle = mk.color;
    ctx.fillRect(pt.sx + 9, pt.sy - 8, tw, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(mk.label, pt.sx + 14, pt.sy);
  }

  // 3. Per-Building Z-Elevation Plumb Lines (Z=0 -> topZ) & Badges
  ctx.textAlign = 'center';
  for (const b of layout.buildings) {
    const basePt = projectWorld3D(b.gx + b.w * 0.5, b.gy + b.h * 0.5, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    const roofPt = projectWorld3D(b.gx + b.w * 0.5, b.gy + b.h * 0.5, b.topZ, originX, originY, zoom, anchorZ);
    if (roofPt.sx < 40 || roofPt.sx > viewportW - 40 || roofPt.sy < 54 || roofPt.sy > viewportH - 20) continue;

    ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(basePt.sx, basePt.sy);
    ctx.lineTo(roofPt.sx, roofPt.sy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(basePt.sx, basePt.sy, 3.4, 0, Math.PI * 2);
    ctx.fill();

    const tag = `${b.floors}F • Z:0→${b.topZ} • COL`;
    ctx.font = '700 9px monospace';
    const tw = ctx.measureText(tag).width + 10;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(roofPt.sx - tw * 0.5, roofPt.sy - 16, tw, 15, 3);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(tag, roofPt.sx, roofPt.sy - 8.5);
  }

  // Top Header Banner
  const banner = `DEBUG FOOTPRINTS, ELEVATION & COLLISION • ${validation.stats.collisionBoxCount} COLLISION BOXES • ALL BASE Z=0 • PLAYER APT = FLOOR ${PHYSICAL_APARTMENT_FLOOR_INDEX} (Z=${anchorZ}) • ${
    validation.valid ? '0 VIOLATIONS' : `${validation.errors.length} ERRORS`
  }`;
  ctx.font = '700 11px monospace';
  const bw = ctx.measureText(banner).width + 24;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.beginPath();
  ctx.roundRect((viewportW - bw) * 0.5, 12, bw, 28, 6);
  ctx.fill();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fecaca';
  ctx.fillText(banner, viewportW * 0.5, 26);

  ctx.restore();
}


