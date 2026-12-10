import { RoomAuditReport } from '../core/office/semanticRoomEngine';
import { gridToScreen, pathIsoDiamond, tileCenterToScreen } from './isoMath';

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
