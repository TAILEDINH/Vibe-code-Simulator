import {
  GROUND_ELEVATION_Z,
  PHYSICAL_APARTMENT_PLINTH_PX,
  PHYSICAL_FLOOR_HEIGHT_PX,
  drawGroundedBuildingShadow,
  drawWorldPrismZ,
  pathWorldIsoRectAtZ,
  projectWorld3D,
} from './worldElevation';
import {
  NeighborhoodFenceSegment,
  NeighborhoodProp,
  NeighborhoodTree,
  PhysicalNeighborhoodLayout,
  ResidentialBuilding,
  getPhysicalNeighborhoodLayout,
} from './physicalNeighborhoodLayout';
import type {
  AmbientRenderSnapshot,
  InterpolatedPedestrian,
  InterpolatedVehicle,
} from './physicalAmbientSim';
import {
  drawAmbientPedestrian,
  drawAmbientVehicle,
} from './physicalAmbientRenderer';

/**
 * Draws the pitched 3D isometric gable roof (triangular gable ends + sloped tiled roof planes + ridge + chimney)
 * anchored strictly at world elevation zEave.
 */
function drawPitchedGableRoof(
  ctx: CanvasRenderingContext2D,
  b: ResidentialBuilding,
  zEave: number,
  ridgeH: number,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number
): void {
  const { gx, gy, w, h, palette, roofStyle } = b;
  const zPeak = zEave + ridgeH;
  const ov = 0.14; // slight architectural roof eave overhang

  if (roofStyle === 'pitched_gable_x') {
    // Ridge runs along X axis (midY = gy + h / 2); visible gable triangle faces SE (x = gx + w)
    const midY = gy + h * 0.5;
    const pNW = projectWorld3D(gx - ov, gy - ov, zEave, originX, originY, zoom, anchorZ);
    const pNE = projectWorld3D(gx + w + ov, gy - ov, zEave, originX, originY, zoom, anchorZ);
    const pSE = projectWorld3D(gx + w + ov, gy + h + ov, zEave, originX, originY, zoom, anchorZ);
    const pSW = projectWorld3D(gx - ov, gy + h + ov, zEave, originX, originY, zoom, anchorZ);
    const rW = projectWorld3D(gx - ov, midY, zPeak, originX, originY, zoom, anchorZ);
    const rE = projectWorld3D(gx + w + ov, midY, zPeak, originX, originY, zoom, anchorZ);

    // Back-NE roof slope
    ctx.beginPath();
    ctx.moveTo(pNW.sx, pNW.sy);
    ctx.lineTo(pNE.sx, pNE.sy);
    ctx.lineTo(rE.sx, rE.sy);
    ctx.lineTo(rW.sx, rW.sy);
    ctx.closePath();
    ctx.fillStyle = palette.roofSlopeSe;
    ctx.fill();
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = Math.max(0.75, 1.05 * zoom);
    ctx.stroke();

    // Front-SW sunlit roof slope
    ctx.beginPath();
    ctx.moveTo(pSW.sx, pSW.sy);
    ctx.lineTo(pSE.sx, pSE.sy);
    ctx.lineTo(rE.sx, rE.sy);
    ctx.lineTo(rW.sx, rW.sy);
    ctx.closePath();
    ctx.fillStyle = palette.roofSlopeSw;
    ctx.fill();
    ctx.stroke();

    // Roof shingle/tile rib lines along SW slope
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.2)';
    ctx.lineWidth = Math.max(0.55, 0.8 * zoom);
    for (let t = 0.55; t < w; t += 0.6) {
      const a = projectWorld3D(gx + t, gy + h + ov, zEave, originX, originY, zoom, anchorZ);
      const c = projectWorld3D(gx + t, midY, zPeak, originX, originY, zoom, anchorZ);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(c.sx, c.sy);
      ctx.stroke();
    }

    // SE vertical gable wall triangle (x = gx + w)
    const gN = projectWorld3D(gx + w, gy, zEave, originX, originY, zoom, anchorZ);
    const gS = projectWorld3D(gx + w, gy + h, zEave, originX, originY, zoom, anchorZ);
    const gPeak = projectWorld3D(gx + w, midY, zPeak - 1.5, originX, originY, zoom, anchorZ);
    ctx.beginPath();
    ctx.moveTo(gN.sx, gN.sy);
    ctx.lineTo(gS.sx, gS.sy);
    ctx.lineTo(gPeak.sx, gPeak.sy);
    ctx.closePath();
    ctx.fillStyle = palette.wallSe;
    ctx.fill();
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = Math.max(0.75, 1.0 * zoom);
    ctx.stroke();

    // Tiny attic window centered in SE gable triangle
    const att = projectWorld3D(gx + w, midY, zEave + ridgeH * 0.44, originX, originY, zoom, anchorZ);
    ctx.fillStyle = '#537286';
    ctx.beginPath();
    ctx.arc(att.sx, att.sy, Math.max(2, 3.2 * zoom), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.trim;
    ctx.lineWidth = Math.max(0.7, 1.0 * zoom);
    ctx.stroke();

    // Ridge beam highlight
    ctx.strokeStyle = palette.trim;
    ctx.lineWidth = Math.max(1.1, 1.6 * zoom);
    ctx.beginPath();
    ctx.moveTo(rW.sx, rW.sy);
    ctx.lineTo(rE.sx, rE.sy);
    ctx.stroke();
  } else {
    // pitched_gable_y: Ridge runs along Y axis (midX = gx + w / 2); visible gable triangle faces SW (y = gy + h)
    const midX = gx + w * 0.5;
    const pNW = projectWorld3D(gx - ov, gy - ov, zEave, originX, originY, zoom, anchorZ);
    const pNE = projectWorld3D(gx + w + ov, gy - ov, zEave, originX, originY, zoom, anchorZ);
    const pSE = projectWorld3D(gx + w + ov, gy + h + ov, zEave, originX, originY, zoom, anchorZ);
    const pSW = projectWorld3D(gx - ov, gy + h + ov, zEave, originX, originY, zoom, anchorZ);
    const rN = projectWorld3D(midX, gy - ov, zPeak, originX, originY, zoom, anchorZ);
    const rS = projectWorld3D(midX, gy + h + ov, zPeak, originX, originY, zoom, anchorZ);

    // Back-NW roof slope
    ctx.beginPath();
    ctx.moveTo(pNW.sx, pNW.sy);
    ctx.lineTo(pSW.sx, pSW.sy);
    ctx.lineTo(rS.sx, rS.sy);
    ctx.lineTo(rN.sx, rN.sy);
    ctx.closePath();
    ctx.fillStyle = palette.roofSlopeSw;
    ctx.fill();
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = Math.max(0.75, 1.05 * zoom);
    ctx.stroke();

    // Front-SE shaded roof slope
    ctx.beginPath();
    ctx.moveTo(pNE.sx, pNE.sy);
    ctx.lineTo(pSE.sx, pSE.sy);
    ctx.lineTo(rS.sx, rS.sy);
    ctx.lineTo(rN.sx, rN.sy);
    ctx.closePath();
    ctx.fillStyle = palette.roofSlopeSe;
    ctx.fill();
    ctx.stroke();

    // Roof shingle lines along SE slope
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.2)';
    ctx.lineWidth = Math.max(0.55, 0.8 * zoom);
    for (let t = 0.55; t < h; t += 0.6) {
      const a = projectWorld3D(gx + w + ov, gy + t, zEave, originX, originY, zoom, anchorZ);
      const c = projectWorld3D(midX, gy + t, zPeak, originX, originY, zoom, anchorZ);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(c.sx, c.sy);
      ctx.stroke();
    }

    // SW vertical gable triangle (y = gy + h)
    const gW = projectWorld3D(gx, gy + h, zEave, originX, originY, zoom, anchorZ);
    const gE = projectWorld3D(gx + w, gy + h, zEave, originX, originY, zoom, anchorZ);
    const gPeak = projectWorld3D(midX, gy + h, zPeak - 1.5, originX, originY, zoom, anchorZ);
    ctx.beginPath();
    ctx.moveTo(gW.sx, gW.sy);
    ctx.lineTo(gE.sx, gE.sy);
    ctx.lineTo(gPeak.sx, gPeak.sy);
    ctx.closePath();
    ctx.fillStyle = palette.wallSw;
    ctx.fill();
    ctx.strokeStyle = palette.stroke;
    ctx.lineWidth = Math.max(0.75, 1.0 * zoom);
    ctx.stroke();

    // Ridge beam highlight
    ctx.strokeStyle = palette.trim;
    ctx.lineWidth = Math.max(1.1, 1.6 * zoom);
    ctx.beginPath();
    ctx.moveTo(rN.sx, rN.sy);
    ctx.lineTo(rS.sx, rS.sy);
    ctx.stroke();
  }

  // Cozy brick chimney near roof ridge
  drawWorldPrismZ(
    ctx,
    gx + w * 0.22,
    gy + h * 0.25,
    0.46,
    0.46,
    zEave + ridgeH * 0.45,
    ridgeH * 0.62,
    originX,
    originY,
    zoom,
    { top: '#8c695a', sw: '#b87659', se: '#945b43', stroke: palette.stroke },
    anchorZ
  );
}

/**
 * Renders one grounded residential building (Z = 0 foundation plinth, front stoop & doorway,
 * shopfront awning or residential windows/shutters/balconies, and pitched/parapet/terrace roof).
 */
function drawResidentialBuilding(
  ctx: CanvasRenderingContext2D,
  b: ResidentialBuilding,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number
): void {
  const { gx, gy, w, h, floors, palette } = b;
  const plinthH = PHYSICAL_APARTMENT_PLINTH_PX;
  const bodyH = floors * PHYSICAL_FLOOR_HEIGHT_PX;
  const zBodyBot = GROUND_ELEVATION_Z + plinthH;
  const zRoof = zBodyBot + bodyH;

  // 1. Directional ground contact shadow + tight ambient occlusion skirt strictly at Z = 0
  drawGroundedBuildingShadow(
    ctx,
    gx,
    gy,
    w,
    h,
    GROUND_ELEVATION_Z,
    b.heightZ,
    originX,
    originY,
    zoom,
    0.2,
    anchorZ,
    PHYSICAL_FLOOR_HEIGHT_PX
  );

  // 2. Grounded stone foundation plinth (Z = 0..plinthH)
  drawWorldPrismZ(
    ctx,
    gx - 0.04,
    gy - 0.04,
    w + 0.08,
    h + 0.08,
    GROUND_ELEVATION_Z,
    plinthH,
    originX,
    originY,
    zoom,
    {
      top: palette.plinthSw,
      sw: palette.plinthSw,
      se: palette.plinthSe,
      stroke: palette.stroke,
    },
    anchorZ
  );

  // 3. Main multi-story architectural facade volume (Z = plinthH..zRoof)
  drawWorldPrismZ(
    ctx,
    gx,
    gy,
    w,
    h,
    zBodyBot,
    bodyH,
    originX,
    originY,
    zoom,
    {
      top: palette.roofTop,
      sw: palette.wallSw,
      se: palette.wallSe,
      stroke: palette.stroke,
    },
    anchorZ
  );

  // 4. Story cornice stringcourses & architectural windows/shutters/balconies on SW & SE visible facades
  const pWBot = projectWorld3D(gx, gy + h, zBodyBot, originX, originY, zoom, anchorZ);
  const pSBot = projectWorld3D(gx + w, gy + h, zBodyBot, originX, originY, zoom, anchorZ);
  const pEBot = projectWorld3D(gx + w, gy, zBodyBot, originX, originY, zoom, anchorZ);

  for (let fl = 0; fl < floors; fl++) {
    const flBaseZ = zBodyBot + fl * PHYSICAL_FLOOR_HEIGHT_PX;

    // Horizontal stone floor stringcourse between stories
    if (fl > 0) {
      const a = projectWorld3D(gx, gy + h, flBaseZ, originX, originY, zoom, anchorZ);
      const m = projectWorld3D(gx + w, gy + h, flBaseZ, originX, originY, zoom, anchorZ);
      const c = projectWorld3D(gx + w, gy, flBaseZ, originX, originY, zoom, anchorZ);
      ctx.strokeStyle = palette.trim;
      ctx.lineWidth = Math.max(1.0, 1.8 * zoom);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(m.sx, m.sy);
      ctx.lineTo(c.sx, c.sy);
      ctx.stroke();
    }

    const winBotZ = flBaseZ + 11;
    const winTopZ = flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 11;

    // Ground-floor shopfront band for corner_shophouse (fl === 0)
    if (fl === 0 && b.hasGroundShopfront) {
      // Rich dark timber storefront base along SW & SE ground story
      const swL = projectWorld3D(gx + 0.25, gy + h, flBaseZ + 2, originX, originY, zoom, anchorZ);
      const swR = projectWorld3D(gx + w - 0.25, gy + h, flBaseZ + 2, originX, originY, zoom, anchorZ);
      const swLT = projectWorld3D(gx + 0.25, gy + h, flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 6, originX, originY, zoom, anchorZ);
      const swRT = projectWorld3D(gx + w - 0.25, gy + h, flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 6, originX, originY, zoom, anchorZ);
      ctx.beginPath();
      ctx.moveTo(swL.sx, swL.sy);
      ctx.lineTo(swLT.sx, swLT.sy);
      ctx.lineTo(swRT.sx, swRT.sy);
      ctx.lineTo(swR.sx, swR.sy);
      ctx.closePath();
      ctx.fillStyle = '#5c4030';
      ctx.fill();
      ctx.strokeStyle = palette.stroke;
      ctx.lineWidth = Math.max(0.75, 1.0 * zoom);
      ctx.stroke();

      // Warm lit café display glass panes on SW face
      const gL = projectWorld3D(gx + 0.55, gy + h, flBaseZ + 7, originX, originY, zoom, anchorZ);
      const gR = projectWorld3D(gx + w - 0.55, gy + h, flBaseZ + 7, originX, originY, zoom, anchorZ);
      const gLT = projectWorld3D(gx + 0.55, gy + h, flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 11, originX, originY, zoom, anchorZ);
      const gRT = projectWorld3D(gx + w - 0.55, gy + h, flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 11, originX, originY, zoom, anchorZ);
      ctx.beginPath();
      ctx.moveTo(gL.sx, gL.sy);
      ctx.lineTo(gLT.sx, gLT.sy);
      ctx.lineTo(gRT.sx, gRT.sy);
      ctx.lineTo(gR.sx, gR.sy);
      ctx.closePath();
      ctx.fillStyle = '#9ec4d8';
      ctx.fill();
      ctx.stroke();

      // Striped café storefront awning projecting outward from SW facade
      const awA = projectWorld3D(gx + 0.25, gy + h, flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 5, originX, originY, zoom, anchorZ);
      const awB = projectWorld3D(gx + w - 0.25, gy + h, flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 5, originX, originY, zoom, anchorZ);
      const awC = projectWorld3D(gx + w - 0.25, gy + h + 0.55, flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 13, originX, originY, zoom, anchorZ);
      const awD = projectWorld3D(gx + 0.25, gy + h + 0.55, flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 13, originX, originY, zoom, anchorZ);
      ctx.beginPath();
      ctx.moveTo(awA.sx, awA.sy);
      ctx.lineTo(awB.sx, awB.sy);
      ctx.lineTo(awC.sx, awC.sy);
      ctx.lineTo(awD.sx, awD.sy);
      ctx.closePath();
      ctx.fillStyle = palette.awning;
      ctx.fill();
      ctx.strokeStyle = palette.stroke;
      ctx.lineWidth = Math.max(0.75, 1.0 * zoom);
      ctx.stroke();

      // Cream awning stripes
      ctx.strokeStyle = '#f8f2e6';
      ctx.lineWidth = Math.max(1.1, 1.8 * zoom);
      for (let s = 0.7; s < w - 0.5; s += 0.75) {
        const s1 = projectWorld3D(gx + s, gy + h, flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 5, originX, originY, zoom, anchorZ);
        const s2 = projectWorld3D(gx + s, gy + h + 0.55, flBaseZ + PHYSICAL_FLOOR_HEIGHT_PX - 13, originX, originY, zoom, anchorZ);
        ctx.beginPath();
        ctx.moveTo(s1.sx, s1.sy);
        ctx.lineTo(s2.sx, s2.sy);
        ctx.stroke();
      }
    } else {
      // SW facade residential windows (skip doorway slot on ground floor if entrance is on South face)
      const countX = Math.max(2, Math.floor((w - 0.4) / 1.45));
      const spanX = (w - 0.7) / countX;
      for (let wi = 0; wi < countX; wi++) {
        const wx0 = gx + 0.35 + wi * spanX + spanX * 0.16;
        const wx1 = wx0 + Math.min(0.78, spanX * 0.64);
        const midX = (wx0 + wx1) * 0.5;
        if (fl === 0 && b.entrance.side === 'S' && Math.abs(midX - b.entrance.doorX) < 0.72) {
          continue;
        }
        const a = projectWorld3D(wx0, gy + h, winTopZ, originX, originY, zoom, anchorZ);
        const bPt = projectWorld3D(wx1, gy + h, winTopZ, originX, originY, zoom, anchorZ);
        const c = projectWorld3D(wx1, gy + h, winBotZ, originX, originY, zoom, anchorZ);
        const d = projectWorld3D(wx0, gy + h, winBotZ, originX, originY, zoom, anchorZ);

        // Shutters flanking residential windows on non-shop floors
        const shW = 0.16;
        const sL1 = projectWorld3D(wx0 - shW, gy + h, winTopZ, originX, originY, zoom, anchorZ);
        const sL2 = projectWorld3D(wx0 - shW, gy + h, winBotZ, originX, originY, zoom, anchorZ);
        ctx.beginPath();
        ctx.moveTo(sL1.sx, sL1.sy);
        ctx.lineTo(a.sx, a.sy);
        ctx.lineTo(d.sx, d.sy);
        ctx.lineTo(sL2.sx, sL2.sy);
        ctx.closePath();
        ctx.fillStyle = palette.shutter;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(bPt.sx, bPt.sy);
        ctx.lineTo(c.sx, c.sy);
        ctx.lineTo(d.sx, d.sy);
        ctx.closePath();
        ctx.fillStyle = '#5f839a';
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = Math.max(0.7, 1.0 * zoom);
        ctx.stroke();

        // Crisp mullion cross & pale window sill
        const mx = (a.sx + bPt.sx) * 0.5;
        const myTop = (a.sy + bPt.sy) * 0.5;
        const myBot = (d.sy + c.sy) * 0.5;
        ctx.strokeStyle = 'rgba(244, 248, 252, 0.75)';
        ctx.lineWidth = Math.max(0.55, 0.85 * zoom);
        ctx.beginPath();
        ctx.moveTo(mx, myTop);
        ctx.lineTo(mx, myBot);
        ctx.stroke();

        ctx.strokeStyle = palette.trim;
        ctx.lineWidth = Math.max(1.0, 1.5 * zoom);
        ctx.beginPath();
        ctx.moveTo(d.sx - 1.5 * zoom, d.sy);
        ctx.lineTo(c.sx + 1.5 * zoom, c.sy);
        ctx.stroke();

        // Small iron Juliet balcony & flowerbox on upper stories of walkups/duplexes
        if (b.hasBalconies && fl >= 1 && wi % 2 === 0) {
          const r1 = projectWorld3D(wx0 - 0.08, gy + h + 0.16, winBotZ + 7, originX, originY, zoom, anchorZ);
          const r2 = projectWorld3D(wx1 + 0.08, gy + h + 0.16, winBotZ + 7, originX, originY, zoom, anchorZ);
          ctx.strokeStyle = '#293544';
          ctx.lineWidth = Math.max(0.9, 1.3 * zoom);
          ctx.beginPath();
          ctx.moveTo(r1.sx, r1.sy);
          ctx.lineTo(r2.sx, r2.sy);
          ctx.stroke();
          // Tiny windowbox greenery
          ctx.fillStyle = '#568d54';
          ctx.beginPath();
          ctx.ellipse(
            (r1.sx + r2.sx) * 0.5,
            (r1.sy + r2.sy) * 0.5 + 1.5 * zoom,
            Math.max(2.5, 4.8 * zoom),
            Math.max(1.4, 2.2 * zoom),
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
    }

    // SE facade residential windows (x = gx + w)
    const countY = Math.max(2, Math.floor((h - 0.4) / 1.45));
    const spanY = (h - 0.7) / countY;
    for (let wi = 0; wi < countY; wi++) {
      const wy0 = gy + 0.35 + wi * spanY + spanY * 0.16;
      const wy1 = wy0 + Math.min(0.78, spanY * 0.64);
      const midY = (wy0 + wy1) * 0.5;
      if (fl === 0 && b.entrance.side === 'E' && Math.abs(midY - b.entrance.doorY) < 0.72) {
        continue;
      }
      const a = projectWorld3D(gx + w, wy0, winTopZ, originX, originY, zoom, anchorZ);
      const bPt = projectWorld3D(gx + w, wy1, winTopZ, originX, originY, zoom, anchorZ);
      const c = projectWorld3D(gx + w, wy1, winBotZ, originX, originY, zoom, anchorZ);
      const d = projectWorld3D(gx + w, wy0, winBotZ, originX, originY, zoom, anchorZ);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(bPt.sx, bPt.sy);
      ctx.lineTo(c.sx, c.sy);
      ctx.lineTo(d.sx, d.sy);
      ctx.closePath();
      ctx.fillStyle = '#48687e';
      ctx.fill();
      ctx.strokeStyle = '#2c3a47';
      ctx.lineWidth = Math.max(0.7, 1.0 * zoom);
      ctx.stroke();

      ctx.strokeStyle = palette.trim;
      ctx.lineWidth = Math.max(0.85, 1.3 * zoom);
      ctx.beginPath();
      ctx.moveTo(d.sx, d.sy);
      ctx.lineTo(c.sx, c.sy);
      ctx.stroke();
    }
  }

  // 5. Visible Ground-Floor Entrance Doorway, Canopy Awning & Raised Front Stoop Steps!
  if (b.entrance.side === 'S') {
    const dx = b.entrance.doorX;
    // Recessed doorway on SW facade (y = gy + h)
    const dL = projectWorld3D(dx - 0.38, gy + h, GROUND_ELEVATION_Z + plinthH, originX, originY, zoom, anchorZ);
    const dR = projectWorld3D(dx + 0.38, gy + h, GROUND_ELEVATION_Z + plinthH, originX, originY, zoom, anchorZ);
    const dLT = projectWorld3D(dx - 0.38, gy + h, GROUND_ELEVATION_Z + plinthH + 28, originX, originY, zoom, anchorZ);
    const dRT = projectWorld3D(dx + 0.38, gy + h, GROUND_ELEVATION_Z + plinthH + 28, originX, originY, zoom, anchorZ);
    ctx.beginPath();
    ctx.moveTo(dL.sx, dL.sy);
    ctx.lineTo(dLT.sx, dLT.sy);
    ctx.lineTo(dRT.sx, dRT.sy);
    ctx.lineTo(dR.sx, dR.sy);
    ctx.closePath();
    ctx.fillStyle = palette.door;
    ctx.fill();
    ctx.strokeStyle = palette.trim;
    ctx.lineWidth = Math.max(1.0, 1.5 * zoom);
    ctx.stroke();

    // Small door portico awning
    if (!b.hasGroundShopfront) {
      const a1 = projectWorld3D(dx - 0.48, gy + h, GROUND_ELEVATION_Z + plinthH + 31, originX, originY, zoom, anchorZ);
      const a2 = projectWorld3D(dx + 0.48, gy + h, GROUND_ELEVATION_Z + plinthH + 31, originX, originY, zoom, anchorZ);
      const a3 = projectWorld3D(dx + 0.48, gy + h + 0.36, GROUND_ELEVATION_Z + plinthH + 26, originX, originY, zoom, anchorZ);
      const a4 = projectWorld3D(dx - 0.48, gy + h + 0.36, GROUND_ELEVATION_Z + plinthH + 26, originX, originY, zoom, anchorZ);
      ctx.beginPath();
      ctx.moveTo(a1.sx, a1.sy);
      ctx.lineTo(a2.sx, a2.sy);
      ctx.lineTo(a3.sx, a3.sy);
      ctx.lineTo(a4.sx, a4.sy);
      ctx.closePath();
      ctx.fillStyle = palette.awning;
      ctx.fill();
      ctx.strokeStyle = palette.stroke;
      ctx.lineWidth = Math.max(0.7, 1.0 * zoom);
      ctx.stroke();
    }

    // 2-tier concrete front stoop steps connecting doorway to front walkway
    const st = b.entrance.stoop;
    drawWorldPrismZ(
      ctx,
      st.minX,
      st.minY,
      st.maxX - st.minX,
      st.maxY - st.minY,
      GROUND_ELEVATION_Z,
      plinthH * 0.55,
      originX,
      originY,
      zoom,
      { top: '#e2dcd0', sw: '#c9c1b2', se: '#afa799', stroke: palette.stroke },
      anchorZ
    );
    drawWorldPrismZ(
      ctx,
      st.minX + 0.08,
      st.minY,
      st.maxX - st.minX - 0.16,
      (st.maxY - st.minY) * 0.55,
      GROUND_ELEVATION_Z + plinthH * 0.55,
      plinthH * 0.45,
      originX,
      originY,
      zoom,
      { top: '#eae4d8', sw: '#d1c9ba', se: '#b8b0a2', stroke: palette.stroke },
      anchorZ
    );
  } else if (b.entrance.side === 'E') {
    const dy = b.entrance.doorY;
    const dL = projectWorld3D(gx + w, dy - 0.38, GROUND_ELEVATION_Z + plinthH, originX, originY, zoom, anchorZ);
    const dR = projectWorld3D(gx + w, dy + 0.38, GROUND_ELEVATION_Z + plinthH, originX, originY, zoom, anchorZ);
    const dLT = projectWorld3D(gx + w, dy - 0.38, GROUND_ELEVATION_Z + plinthH + 28, originX, originY, zoom, anchorZ);
    const dRT = projectWorld3D(gx + w, dy + 0.38, GROUND_ELEVATION_Z + plinthH + 28, originX, originY, zoom, anchorZ);
    ctx.beginPath();
    ctx.moveTo(dL.sx, dL.sy);
    ctx.lineTo(dLT.sx, dLT.sy);
    ctx.lineTo(dRT.sx, dRT.sy);
    ctx.lineTo(dR.sx, dR.sy);
    ctx.closePath();
    ctx.fillStyle = palette.door;
    ctx.fill();
    ctx.strokeStyle = palette.trim;
    ctx.lineWidth = Math.max(1.0, 1.5 * zoom);
    ctx.stroke();

    const st = b.entrance.stoop;
    drawWorldPrismZ(
      ctx,
      st.minX,
      st.minY,
      st.maxX - st.minX,
      st.maxY - st.minY,
      GROUND_ELEVATION_Z,
      plinthH * 0.55,
      originX,
      originY,
      zoom,
      { top: '#e2dcd0', sw: '#c9c1b2', se: '#afa799', stroke: palette.stroke },
      anchorZ
    );
  }

  // 6. Roof Architectural Crowning (Pitched Gable, Flat Parapet, or Terrace Garden)
  if (b.roofStyle === 'pitched_gable_x' || b.roofStyle === 'pitched_gable_y') {
    drawPitchedGableRoof(ctx, b, zRoof, 24, originX, originY, zoom, anchorZ);
  } else {
    // Parapet cornice rim around flat / terrace roof
    const inset = 0.24;
    pathWorldIsoRectAtZ(ctx, gx + inset, gy + inset, w - inset * 2, h - inset * 2, zRoof, originX, originY, zoom, anchorZ);
    ctx.fillStyle = b.roofStyle === 'terrace_garden' ? '#c9b18d' : '#b7b0a2';
    ctx.fill();
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.36)';
    ctx.lineWidth = Math.max(0.7, 1.0 * zoom);
    ctx.stroke();

    // Stairhead bulkhead / rooftop HVAC penthouse
    drawWorldPrismZ(
      ctx,
      gx + w * 0.18,
      gy + h * 0.2,
      Math.min(1.15, w * 0.3),
      Math.min(0.95, h * 0.3),
      zRoof,
      11,
      originX,
      originY,
      zoom,
      { top: palette.trim, sw: palette.wallSw, se: palette.wallSe, stroke: palette.stroke },
      anchorZ
    );

    // Rooftop wooden planter boxes & greenery on terrace_garden roofs
    if (b.roofStyle === 'terrace_garden') {
      drawWorldPrismZ(
        ctx,
        gx + w * 0.56,
        gy + h * 0.58,
        Math.min(1.3, w * 0.32),
        0.48,
        zRoof,
        6,
        originX,
        originY,
        zoom,
        { top: '#6fa063', sw: '#b0865d', se: '#8f6a46', stroke: 'rgba(51, 65, 85, 0.35)' },
        anchorZ
      );
      drawWorldPrismZ(
        ctx,
        gx + w * 0.58,
        gy + h * 0.24,
        0.52,
        0.52,
        zRoof,
        6,
        originX,
        originY,
        zoom,
        { top: '#79ab6c', sw: '#b0865d', se: '#8f6a46', stroke: 'rgba(51, 65, 85, 0.35)' },
        anchorZ
      );
    }
  }

  // Subtle corner edge highlight anchoring vertical walls to plinth
  ctx.strokeStyle = 'rgba(255, 252, 245, 0.28)';
  ctx.lineWidth = Math.max(0.65, 0.9 * zoom);
  ctx.beginPath();
  ctx.moveTo(pWBot.sx, pWBot.sy);
  ctx.lineTo(pSBot.sx, pSBot.sy);
  ctx.lineTo(pEBot.sx, pEBot.sy);
  ctx.stroke();
}

/**
 * Renders a grounded layered 2.5D tree or ornamental shrub strictly anchored at Z = 0.
 */
function drawGroundedTree(
  ctx: CanvasRenderingContext2D,
  tr: NeighborhoodTree,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number
): void {
  const base = projectWorld3D(tr.gx, tr.gy, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
  const top = projectWorld3D(tr.gx, tr.gy, GROUND_ELEVATION_Z + tr.heightZ, originX, originY, zoom, anchorZ);
  const r = tr.canopyRadiusTiles * 25.5 * zoom;

  // Grounded directional shadow on lawn / tree pit
  ctx.fillStyle = 'rgba(24, 38, 30, 0.22)';
  ctx.beginPath();
  ctx.ellipse(base.sx + r * 0.42, base.sy - r * 0.08, r * 0.96, r * 0.5, -0.22, 0, Math.PI * 2);
  ctx.fill();

  if (tr.kind === 'ornamental_shrub') {
    const cy = base.sy - 6 * zoom;
    ctx.fillStyle = '#487d44';
    ctx.beginPath();
    ctx.arc(base.sx + r * 0.26, cy, r * 0.62, 0, Math.PI * 2);
    ctx.arc(base.sx - r * 0.26, cy + r * 0.06, r * 0.56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6da659';
    ctx.beginPath();
    ctx.arc(base.sx, cy - r * 0.22, r * 0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#97cc74';
    ctx.beginPath();
    ctx.arc(base.sx - r * 0.2, cy - r * 0.4, r * 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Subtle blossom dots
    ctx.fillStyle = '#f2b8a2';
    ctx.beginPath();
    ctx.arc(base.sx + r * 0.14, cy - r * 0.32, Math.max(1.2, 2.0 * zoom), 0, Math.PI * 2);
    ctx.arc(base.sx - r * 0.26, cy - r * 0.12, Math.max(1.2, 1.8 * zoom), 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Sturdy grounded trunk rising from base Z = 0 into the lower canopy
  const trunkTopY = top.sy + r * 0.54;
  ctx.strokeStyle = tr.kind === 'courtyard_birch' ? '#dad4c6' : '#6c4e38';
  ctx.lineWidth = Math.max(2.3, (tr.kind === 'park_oak' ? 4.6 : 3.6) * zoom);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(base.sx, base.sy - 1 * zoom);
  ctx.lineTo(base.sx, trunkTopY);
  ctx.stroke();

  if (tr.kind === 'courtyard_birch') {
    // Dark birch bark horizontal flecks
    ctx.strokeStyle = '#5b534a';
    ctx.lineWidth = Math.max(0.8, 1.1 * zoom);
    ctx.beginPath();
    ctx.moveTo(base.sx - 1.5 * zoom, base.sy - 7 * zoom);
    ctx.lineTo(base.sx + 1.5 * zoom, base.sy - 7 * zoom);
    ctx.moveTo(base.sx - 1.5 * zoom, base.sy - 15 * zoom);
    ctx.lineTo(base.sx + 1.5 * zoom, base.sy - 15 * zoom);
    ctx.stroke();
  }

  // Multi-lobed 3-tone leafy crown with crisp dark-green silhouette outline
  const cy = top.sy + r * 0.16;
  const darkLeaf = tr.kind === 'courtyard_birch' ? '#548748' : '#427640';
  const midLeaf = tr.kind === 'courtyard_birch' ? '#78ae5e' : '#639b51';
  const hiLeaf = tr.kind === 'courtyard_birch' ? '#a8d57e' : '#8fc66b';

  ctx.fillStyle = darkLeaf;
  ctx.strokeStyle = '#2b4b2a';
  ctx.lineWidth = Math.max(0.85, 1.2 * zoom);
  ctx.beginPath();
  ctx.arc(base.sx + r * 0.38, cy + r * 0.2, r * 0.66, 0, Math.PI * 2);
  ctx.arc(base.sx - r * 0.4, cy + r * 0.18, r * 0.64, 0, Math.PI * 2);
  ctx.arc(base.sx + r * 0.14, cy - r * 0.22, r * 0.72, 0, Math.PI * 2);
  ctx.arc(base.sx - r * 0.18, cy - r * 0.24, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = midLeaf;
  ctx.beginPath();
  ctx.arc(base.sx - r * 0.08, cy - r * 0.08, r * 0.74, 0, Math.PI * 2);
  ctx.arc(base.sx + r * 0.28, cy + r * 0.06, r * 0.56, 0, Math.PI * 2);
  ctx.arc(base.sx - r * 0.3, cy + r * 0.04, r * 0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hiLeaf;
  ctx.beginPath();
  ctx.arc(base.sx - r * 0.26, cy - r * 0.34, r * 0.46, 0, Math.PI * 2);
  ctx.arc(base.sx + r * 0.14, cy - r * 0.38, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Renders a grounded neighborhood street prop (streetlight, park bench, parked compact car,
 * bicycle rack, mailbox, café table, or utility box) strictly at Z = 0.
 */
function drawGroundedProp(
  ctx: CanvasRenderingContext2D,
  p: NeighborhoodProp,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number
): void {
  const cx = p.gx + p.w * 0.5;
  const cy = p.gy + p.h * 0.5;

  if (p.kind === 'streetlight') {
    const base = projectWorld3D(cx, cy, GROUND_ELEVATION_Z + 2, originX, originY, zoom, anchorZ);
    const head = projectWorld3D(cx, cy, GROUND_ELEVATION_Z + p.heightZ, originX, originY, zoom, anchorZ);

    // Subtle ground shadow
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.2)';
    ctx.lineWidth = Math.max(1.2, 2.0 * zoom);
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy);
    ctx.lineTo(base.sx + 12 * zoom, base.sy - 5 * zoom);
    ctx.stroke();

    // Cast-iron base plinth
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(base.sx, base.sy, 3.0 * zoom, 1.8 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pole
    ctx.strokeStyle = p.colorA;
    ctx.lineWidth = Math.max(1.4, 2.1 * zoom);
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy);
    ctx.lineTo(head.sx, head.sy);
    ctx.stroke();

    // Warm lantern globe & cap
    ctx.fillStyle = p.colorB;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(0.7, 1.0 * zoom);
    ctx.beginPath();
    ctx.arc(head.sx, head.sy - 1.5 * zoom, Math.max(2.2, 3.3 * zoom), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (p.kind === 'parked_car') {
    // Contact shadow on asphalt / parking bay
    pathWorldIsoRectAtZ(ctx, p.gx - 0.08, p.gy - 0.08, p.w + 0.16, p.h + 0.16, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.fill();

    // Car lower body prism
    drawWorldPrismZ(
      ctx,
      p.gx,
      p.gy,
      p.w,
      p.h,
      GROUND_ELEVATION_Z + 1.5,
      6.5,
      originX,
      originY,
      zoom,
      { top: p.colorA, sw: p.colorB, se: p.colorB, stroke: '#334155' },
      anchorZ
    );
    // Compact car cabin greenhouse
    const alongX = p.orientation === 'EW';
    const cabX = alongX ? p.gx + p.w * 0.22 : p.gx + p.w * 0.12;
    const cabY = alongX ? p.gy + p.h * 0.12 : p.gy + p.h * 0.22;
    const cabW = alongX ? p.w * 0.56 : p.w * 0.76;
    const cabH = alongX ? p.h * 0.76 : p.h * 0.56;
    drawWorldPrismZ(
      ctx,
      cabX,
      cabY,
      cabW,
      cabH,
      GROUND_ELEVATION_Z + 8,
      5.2,
      originX,
      originY,
      zoom,
      { top: p.colorA, sw: '#5c7d92', se: '#476478', stroke: '#334155' },
      anchorZ
    );
    return;
  }

  if (p.kind === 'park_bench') {
    pathWorldIsoRectAtZ(ctx, p.gx - 0.05, p.gy - 0.05, p.w + 0.1, p.h + 0.1, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.fill();
    drawWorldPrismZ(
      ctx,
      p.gx,
      p.gy,
      p.w,
      p.h,
      GROUND_ELEVATION_Z + 2,
      4.5,
      originX,
      originY,
      zoom,
      { top: p.colorA, sw: '#8f5f36', se: '#734b29', stroke: '#334155' },
      anchorZ
    );
    // Bench backrest slat
    drawWorldPrismZ(
      ctx,
      p.gx,
      p.gy,
      p.w,
      0.12,
      GROUND_ELEVATION_Z + 6.5,
      5.2,
      originX,
      originY,
      zoom,
      { top: '#c98e5b', sw: p.colorA, se: '#734b29', stroke: '#334155' },
      anchorZ
    );
    return;
  }

  if (p.kind === 'bicycle_rack') {
    pathWorldIsoRectAtZ(ctx, p.gx, p.gy, p.w, p.h, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    ctx.fillStyle = 'rgba(51, 65, 85, 0.16)';
    ctx.fill();
    // 2 metal rack hoops + tiny parked bicycle frames
    for (let i = 0; i < 2; i++) {
      const by = p.gy + 0.35 + i * 0.65;
      const wA = projectWorld3D(p.gx + 0.14, by, GROUND_ELEVATION_Z + 3, originX, originY, zoom, anchorZ);
      const wB = projectWorld3D(p.gx + 0.56, by, GROUND_ELEVATION_Z + 3, originX, originY, zoom, anchorZ);
      ctx.strokeStyle = i === 0 ? '#c8604a' : '#4a7fa3';
      ctx.lineWidth = Math.max(1.2, 1.7 * zoom);
      ctx.beginPath();
      ctx.arc(wA.sx, wA.sy, 2.8 * zoom, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wB.sx, wB.sy, 2.8 * zoom, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wA.sx, wA.sy);
      ctx.lineTo((wA.sx + wB.sx) * 0.5, (wA.sy + wB.sy) * 0.5 - 4.5 * zoom);
      ctx.lineTo(wB.sx, wB.sy);
      ctx.stroke();
    }
    return;
  }

  if (p.kind === 'cafe_table') {
    const pt = projectWorld3D(cx, cy, GROUND_ELEVATION_Z + 9, originX, originY, zoom, anchorZ);
    const bot = projectWorld3D(cx, cy, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.beginPath();
    ctx.ellipse(bot.sx, bot.sy, 6 * zoom, 3.5 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1.2, 1.8 * zoom);
    ctx.beginPath();
    ctx.moveTo(bot.sx, bot.sy);
    ctx.lineTo(pt.sx, pt.sy);
    ctx.stroke();
    ctx.fillStyle = p.colorA;
    ctx.beginPath();
    ctx.ellipse(pt.sx, pt.sy, 6.5 * zoom, 4 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Utility box or mailbox
  drawWorldPrismZ(
    ctx,
    p.gx,
    p.gy,
    p.w,
    p.h,
    GROUND_ELEVATION_Z,
    p.heightZ,
    originX,
    originY,
    zoom,
    { top: '#d2dae2', sw: p.colorA, se: p.colorB, stroke: '#334155' },
    anchorZ
  );
}

function drawFenceSegment(
  ctx: CanvasRenderingContext2D,
  f: NeighborhoodFenceSegment,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number
): void {
  const hZ = f.style === 'hedge_border' ? 11 : 10;
  const a0 = projectWorld3D(f.x1, f.y1, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
  const b0 = projectWorld3D(f.x2, f.y2, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
  const a1 = projectWorld3D(f.x1, f.y1, GROUND_ELEVATION_Z + hZ, originX, originY, zoom, anchorZ);
  const b1 = projectWorld3D(f.x2, f.y2, GROUND_ELEVATION_Z + hZ, originX, originY, zoom, anchorZ);

  ctx.beginPath();
  ctx.moveTo(a0.sx, a0.sy);
  ctx.lineTo(a1.sx, a1.sy);
  ctx.lineTo(b1.sx, b1.sy);
  ctx.lineTo(b0.sx, b0.sy);
  ctx.closePath();
  ctx.fillStyle = f.style === 'hedge_border' ? '#588c4d' : '#b7895c';
  ctx.fill();
  ctx.strokeStyle = f.style === 'hedge_border' ? '#365a31' : '#6c4d30';
  ctx.lineWidth = Math.max(0.75, 1.05 * zoom);
  ctx.stroke();

  if (f.style === 'hedge_border') {
    ctx.strokeStyle = '#7bb468';
    ctx.lineWidth = Math.max(1.2, 2.0 * zoom);
    ctx.beginPath();
    ctx.moveTo(a1.sx, a1.sy);
    ctx.lineTo(b1.sx, b1.sy);
    ctx.stroke();
  }
}

/**
 * Helper to draw all depth-sorted 3D outdoor entities (buildings, trees, props, fences)
 * belonging to a specific depth bucket ('behind_apt' or 'front_apt').
 */
interface PackedBuildingEntry {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  minX: number;
  minY: number;
  cssW: number;
  cssH: number;
}

interface BuildingAtlasCache {
  key: string;
  bakeZoom: number;
  canvas: HTMLCanvasElement;
  entries: Map<string, PackedBuildingEntry>;
}

interface TreeAtlasEntry {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  minX: number;
  minY: number;
  cssW: number;
  cssH: number;
  anchorZ: number;
}

interface TreeAtlasCache {
  key: string;
  bakeZoom: number;
  canvas: HTMLCanvasElement;
  entries: Map<string, TreeAtlasEntry>;
}

let buildingAtlasCache: BuildingAtlasCache | null = null;
let treeAtlasCache: TreeAtlasCache | null = null;
let groundRebuilds = 0;
let buildingAtlasRebuilds = 0;
let treeAtlasRebuilds = 0;

export function getPhysicalNeighborhoodRenderStats(): {
  groundRebuilds: number;
  buildingAtlasRebuilds: number;
  treeAtlasRebuilds: number;
} {
  return {
    groundRebuilds,
    buildingAtlasRebuilds,
    treeAtlasRebuilds,
  };
}

const BUILDING_ATLAS_BAKE_ZOOM = 1.0;
const TREE_ATLAS_BAKE_ZOOM = 1.0;

function treeTemplateKey(tr: NeighborhoodTree): string {
  return `${tr.kind}_${tr.canopyRadiusTiles.toFixed(2)}_${tr.heightZ}`;
}

function ensureBuildingAtlas(
  buildings: ResidentialBuilding[],
  anchorZ: number
): BuildingAtlasCache | null {
  const bakeZoom = BUILDING_ATLAS_BAKE_ZOOM;
  const dpr = Math.min(1.5, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  const dprKey = Math.round(dpr * 100);
  const key = `${anchorZ}_${dprKey}_${buildings.length}`;
  if (buildingAtlasCache && buildingAtlasCache.key === key) {
    return buildingAtlasCache;
  }

  const measured: Array<{
    b: ResidentialBuilding;
    minX: number;
    minY: number;
    cssW: number;
    cssH: number;
  }> = [];

  for (const b of buildings) {
    const zMax = GROUND_ELEVATION_Z + 2.6 + PHYSICAL_APARTMENT_PLINTH_PX + b.heightZ + 28;
    const pts = [
      projectWorld3D(b.gx, b.gy, GROUND_ELEVATION_Z, 0, 0, bakeZoom, anchorZ),
      projectWorld3D(b.gx + b.w, b.gy, GROUND_ELEVATION_Z, 0, 0, bakeZoom, anchorZ),
      projectWorld3D(b.gx + b.w, b.gy + b.h, GROUND_ELEVATION_Z, 0, 0, bakeZoom, anchorZ),
      projectWorld3D(b.gx, b.gy + b.h, GROUND_ELEVATION_Z, 0, 0, bakeZoom, anchorZ),
      projectWorld3D(b.gx, b.gy, zMax, 0, 0, bakeZoom, anchorZ),
      projectWorld3D(b.gx + b.w, b.gy, zMax, 0, 0, bakeZoom, anchorZ),
      projectWorld3D(b.gx + b.w, b.gy + b.h, zMax, 0, 0, bakeZoom, anchorZ),
      projectWorld3D(b.gx, b.gy + b.h, zMax, 0, 0, bakeZoom, anchorZ),
    ];
    let minSx = Infinity;
    let maxSx = -Infinity;
    let minSy = Infinity;
    let maxSy = -Infinity;
    for (const p of pts) {
      if (p.sx < minSx) minSx = p.sx;
      if (p.sx > maxSx) maxSx = p.sx;
      if (p.sy < minSy) minSy = p.sy;
      if (p.sy > maxSy) maxSy = p.sy;
    }
    const padX = Math.ceil(28 * bakeZoom + 12);
    const padY = Math.ceil(24 * bakeZoom + 12);
    const minX = Math.floor(minSx - padX);
    const minY = Math.floor(minSy - padY);
    const cssW = Math.max(8, Math.ceil(maxSx + padX) - minX);
    const cssH = Math.max(8, Math.ceil(maxSy + padY) - minY);
    measured.push({ b, minX, minY, cssW, cssH });
  }

  const maxRowW = 2048;
  let curX = 0;
  let curY = 0;
  let rowH = 0;
  let totalW = 0;
  const placements: Array<{
    item: (typeof measured)[number];
    ax: number;
    ay: number;
  }> = [];

  for (const item of measured) {
    if (curX > 0 && curX + item.cssW > maxRowW) {
      curX = 0;
      curY += rowH + 2;
      rowH = 0;
    }
    placements.push({ item, ax: curX, ay: curY });
    curX += item.cssW + 2;
    if (curX > totalW) totalW = curX;
    if (item.cssH > rowH) rowH = item.cssH;
  }
  const totalH = Math.max(8, curY + rowH);
  totalW = Math.max(8, totalW);

  const canvas = buildingAtlasCache?.canvas ?? document.createElement('canvas');
  canvas.width = Math.max(8, Math.round(totalW * dpr));
  canvas.height = Math.max(8, Math.round(totalH * dpr));
  const octx = canvas.getContext('2d');
  if (!octx) return null;

  const scaleX = canvas.width / totalW;
  const scaleY = canvas.height / totalH;
  octx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  octx.clearRect(0, 0, totalW, totalH);

  const entries = new Map<string, PackedBuildingEntry>();
  for (const { item, ax, ay } of placements) {
    octx.save();
    octx.beginPath();
    octx.rect(ax, ay, item.cssW, item.cssH);
    octx.clip();
    drawResidentialBuilding(
      octx,
      item.b,
      ax - item.minX,
      ay - item.minY,
      bakeZoom,
      anchorZ
    );
    octx.restore();
    entries.set(item.b.id, {
      sx: ax * scaleX,
      sy: ay * scaleY,
      sw: item.cssW * scaleX,
      sh: item.cssH * scaleY,
      minX: item.minX,
      minY: item.minY,
      cssW: item.cssW,
      cssH: item.cssH,
    });
  }

  buildingAtlasRebuilds += 1;
  buildingAtlasCache = { key, bakeZoom, canvas, entries };
  return buildingAtlasCache;
}

function ensureTreeAtlas(
  trees: NeighborhoodTree[],
  anchorZ: number
): TreeAtlasCache | null {
  const bakeZoom = TREE_ATLAS_BAKE_ZOOM;
  const dpr = Math.min(1.5, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  const dprKey = Math.round(dpr * 100);
  const templates = new Map<string, NeighborhoodTree>();
  for (const tr of trees) {
    const tk = treeTemplateKey(tr);
    if (!templates.has(tk)) templates.set(tk, tr);
  }
  const key = `${anchorZ}_${dprKey}_${templates.size}`;
  if (treeAtlasCache && treeAtlasCache.key === key) {
    return treeAtlasCache;
  }

  const measured: Array<{
    tk: string;
    tr: NeighborhoodTree;
    minX: number;
    minY: number;
    cssW: number;
    cssH: number;
  }> = [];

  for (const [tk, tr] of templates) {
    const base = projectWorld3D(0, 0, GROUND_ELEVATION_Z, 0, 0, bakeZoom, anchorZ);
    const top = projectWorld3D(0, 0, GROUND_ELEVATION_Z + tr.heightZ, 0, 0, bakeZoom, anchorZ);
    const r = tr.canopyRadiusTiles * 25.5 * bakeZoom;
    const minX = Math.floor(-r * 1.45 - 6);
    const maxX = Math.ceil(r * 1.45 + 6);
    const minY = Math.floor(top.sy - r * 1.15 - 6);
    const maxY = Math.ceil(base.sy + r * 0.65 + 6);
    measured.push({
      tk,
      tr,
      minX,
      minY,
      cssW: Math.max(8, maxX - minX),
      cssH: Math.max(8, maxY - minY),
    });
  }

  let curX = 0;
  let curY = 0;
  let rowH = 0;
  let totalW = 0;
  const maxRowW = 1024;
  const placements: Array<{ item: (typeof measured)[number]; ax: number; ay: number }> = [];
  for (const item of measured) {
    if (curX > 0 && curX + item.cssW > maxRowW) {
      curX = 0;
      curY += rowH + 2;
      rowH = 0;
    }
    placements.push({ item, ax: curX, ay: curY });
    curX += item.cssW + 2;
    if (curX > totalW) totalW = curX;
    if (item.cssH > rowH) rowH = item.cssH;
  }
  totalW = Math.max(8, totalW);
  const totalH = Math.max(8, curY + rowH);

  const canvas = treeAtlasCache?.canvas ?? document.createElement('canvas');
  canvas.width = Math.max(8, Math.round(totalW * dpr));
  canvas.height = Math.max(8, Math.round(totalH * dpr));
  const octx = canvas.getContext('2d');
  if (!octx) return null;

  const scaleX = canvas.width / totalW;
  const scaleY = canvas.height / totalH;
  octx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  octx.clearRect(0, 0, totalW, totalH);

  const entries = new Map<string, TreeAtlasEntry>();
  for (const { item, ax, ay } of placements) {
    const pseudo: NeighborhoodTree = { ...item.tr, gx: 0, gy: 0 };
    octx.save();
    octx.beginPath();
    octx.rect(ax, ay, item.cssW, item.cssH);
    octx.clip();
    drawGroundedTree(octx, pseudo, ax - item.minX, ay - item.minY, bakeZoom, anchorZ);
    octx.restore();
    entries.set(item.tk, {
      sx: ax * scaleX,
      sy: ay * scaleY,
      sw: item.cssW * scaleX,
      sh: item.cssH * scaleY,
      minX: item.minX,
      minY: item.minY,
      cssW: item.cssW,
      cssH: item.cssH,
      anchorZ,
    });
  }

  treeAtlasRebuilds += 1;
  treeAtlasCache = { key, bakeZoom, canvas, entries };
  return treeAtlasCache;
}

function drawCachedResidentialBuilding(
  ctx: CanvasRenderingContext2D,
  b: ResidentialBuilding,
  atlas: BuildingAtlasCache | null,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number,
  viewportW?: number,
  viewportH?: number
): void {
  const entry = atlas?.entries.get(b.id);
  if (!entry || !atlas) {
    drawResidentialBuilding(ctx, b, originX, originY, zoom, anchorZ);
    return;
  }
  const scale = zoom / atlas.bakeZoom;
  const dx = originX + entry.minX * scale;
  const dy = originY + entry.minY * scale;
  const dw = entry.cssW * scale;
  const dh = entry.cssH * scale;
  if (
    viewportW !== undefined &&
    viewportH !== undefined &&
    (dx + dw < -24 || dx > viewportW + 24 || dy + dh < -24 || dy > viewportH + 24)
  ) {
    return;
  }
  ctx.drawImage(
    atlas.canvas,
    entry.sx,
    entry.sy,
    entry.sw,
    entry.sh,
    dx,
    dy,
    dw,
    dh
  );
}

function drawCachedTree(
  ctx: CanvasRenderingContext2D,
  tr: NeighborhoodTree,
  atlas: TreeAtlasCache | null,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number,
  viewportW?: number,
  viewportH?: number
): void {
  const entry = atlas?.entries.get(treeTemplateKey(tr));
  if (!entry || !atlas) {
    drawGroundedTree(ctx, tr, originX, originY, zoom, anchorZ);
    return;
  }
  const scale = zoom / atlas.bakeZoom;
  const pt = projectWorld3D(tr.gx, tr.gy, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
  const dx = pt.sx + entry.minX * scale;
  const dy = pt.sy + (entry.minY - entry.anchorZ) * scale;
  const dw = entry.cssW * scale;
  const dh = entry.cssH * scale;
  if (
    viewportW !== undefined &&
    viewportH !== undefined &&
    (dx + dw < -24 || dx > viewportW + 24 || dy + dh < -24 || dy > viewportH + 24)
  ) {
    return;
  }
  ctx.drawImage(
    atlas.canvas,
    entry.sx,
    entry.sy,
    entry.sw,
    entry.sh,
    dx,
    dy,
    dw,
    dh
  );
}

type StaticOutdoorItem =
  | { kind: 'fence'; depth: number; tie: number; f: NeighborhoodFenceSegment }
  | { kind: 'building'; depth: number; tie: number; b: ResidentialBuilding }
  | { kind: 'prop'; depth: number; tie: number; p: NeighborhoodProp }
  | { kind: 'tree'; depth: number; tie: number; tr: NeighborhoodTree };

type DynamicOutdoorItem =
  | { kind: 'vehicle'; depth: number; tie: number; v: InterpolatedVehicle }
  | { kind: 'ped'; depth: number; tie: number; ped: InterpolatedPedestrian };

const staticOutdoorListCache = new Map<string, StaticOutdoorItem[]>();
const dynamicOutdoorScratch: DynamicOutdoorItem[] = [];

function getSortedStaticOutdoorItems(
  layout: PhysicalNeighborhoodLayout,
  bucket: 'behind_apt' | 'front_apt'
): StaticOutdoorItem[] {
  const key = `${layout.roomW}x${layout.roomH}_${layout.isHighRiseStage ? 'hq' : 'res'}_${bucket}`;
  const cached = staticOutdoorListCache.get(key);
  if (cached) return cached;

  const items: StaticOutdoorItem[] = [];
  for (const f of layout.fences) {
    if (f.depthBucket !== bucket) continue;
    items.push({
      kind: 'fence',
      depth: (f.x1 + f.x2) * 0.5 + (f.y1 + f.y2) * 0.5,
      tie: 0,
      f,
    });
  }
  for (const b of layout.buildings) {
    if (b.depthBucket !== bucket) continue;
    items.push({
      kind: 'building',
      depth: b.gx + b.w * 0.65 + (b.gy + b.h * 0.65),
      tie: 1,
      b,
    });
  }
  for (const p of layout.props) {
    if (p.depthBucket !== bucket) continue;
    items.push({
      kind: 'prop',
      depth: p.gx + p.w * 0.5 + (p.gy + p.h * 0.5),
      tie: 2,
      p,
    });
  }
  for (const tr of layout.trees) {
    if (tr.depthBucket !== bucket) continue;
    items.push({
      kind: 'tree',
      depth: tr.gx + tr.gy,
      tie: 3,
      tr,
    });
  }
  items.sort((a, b) => a.depth - b.depth || a.tie - b.tie);
  staticOutdoorListCache.set(key, items);
  return items;
}

function drawStaticOutdoorItem(
  ctx: CanvasRenderingContext2D,
  item: StaticOutdoorItem,
  bldgAtlas: BuildingAtlasCache | null,
  treeAtlas: TreeAtlasCache | null,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number,
  viewportW?: number,
  viewportH?: number
): void {
  if (item.kind === 'building') {
    drawCachedResidentialBuilding(ctx, item.b, bldgAtlas, originX, originY, zoom, anchorZ, viewportW, viewportH);
    return;
  }
  if (item.kind === 'tree') {
    drawCachedTree(ctx, item.tr, treeAtlas, originX, originY, zoom, anchorZ, viewportW, viewportH);
    return;
  }
  if (item.kind === 'prop') {
    if (viewportW !== undefined && viewportH !== undefined) {
      const pt = projectWorld3D(item.p.gx + item.p.w * 0.5, item.p.gy + item.p.h * 0.5, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
      const pad = 96 * zoom;
      if (pt.sx < -pad || pt.sx > viewportW + pad || pt.sy < -pad || pt.sy > viewportH + pad) {
        return;
      }
    }
    drawGroundedProp(ctx, item.p, originX, originY, zoom, anchorZ);
    return;
  }
  drawFenceSegment(ctx, item.f, originX, originY, zoom, anchorZ);
}

function drawDynamicOutdoorItem(
  ctx: CanvasRenderingContext2D,
  item: DynamicOutdoorItem,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number,
  viewportW?: number,
  viewportH?: number
): void {
  if (item.kind === 'vehicle') {
    if (viewportW !== undefined && viewportH !== undefined) {
      const pt = projectWorld3D(item.v.x, item.v.y, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
      const pad = 96 * zoom;
      if (pt.sx < -pad || pt.sx > viewportW + pad || pt.sy < -pad || pt.sy > viewportH + pad) {
        return;
      }
    }
    drawAmbientVehicle(ctx, item.v, originX, originY, zoom, anchorZ);
    return;
  }
  if (viewportW !== undefined && viewportH !== undefined) {
    const pt = projectWorld3D(item.ped.x, item.ped.y, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    const pad = 72 * zoom;
    if (pt.sx < -pad || pt.sx > viewportW + pad || pt.sy < -pad || pt.sy > viewportH + pad) {
      return;
    }
  }
  drawAmbientPedestrian(ctx, item.ped, originX, originY, zoom, anchorZ);
}

function drawOutdoorEntitiesForBucket(
  ctx: CanvasRenderingContext2D,
  layout: PhysicalNeighborhoodLayout,
  bucket: 'behind_apt' | 'front_apt',
  originX: number,
  originY: number,
  zoom: number,
  ambientSnapshot?: AmbientRenderSnapshot | null,
  viewportW?: number,
  viewportH?: number
): void {
  const anchorZ = layout.anchorElevationZ;
  const bldgAtlas = ensureBuildingAtlas(layout.buildings, anchorZ);
  const treeAtlas = ensureTreeAtlas(layout.trees, anchorZ);
  const staticItems = getSortedStaticOutdoorItems(layout, bucket);

  dynamicOutdoorScratch.length = 0;
  if (ambientSnapshot) {
    for (let i = 0; i < ambientSnapshot.vehicles.length; i++) {
      const v = ambientSnapshot.vehicles[i]!;
      if (v.depthBucket !== bucket) continue;
      dynamicOutdoorScratch.push({
        kind: 'vehicle',
        depth: v.x + v.y + 0.12,
        tie: 2.4,
        v,
      });
    }
    for (let i = 0; i < ambientSnapshot.pedestrians.length; i++) {
      const ped = ambientSnapshot.pedestrians[i]!;
      if (ped.depthBucket !== bucket) continue;
      dynamicOutdoorScratch.push({
        kind: 'ped',
        depth: ped.x + ped.y + 0.08,
        tie: 2.7,
        ped,
      });
    }
  }
  if (dynamicOutdoorScratch.length > 1) {
    dynamicOutdoorScratch.sort((a, b) => a.depth - b.depth || a.tie - b.tie);
  }

  // O(S + D) two-pointer merge of pre-sorted static items and dynamic traffic/pedestrians
  let si = 0;
  let di = 0;
  while (si < staticItems.length && di < dynamicOutdoorScratch.length) {
    const sItem = staticItems[si]!;
    const dItem = dynamicOutdoorScratch[di]!;
    if (sItem.depth < dItem.depth || (sItem.depth === dItem.depth && sItem.tie <= dItem.tie)) {
      drawStaticOutdoorItem(ctx, sItem, bldgAtlas, treeAtlas, originX, originY, zoom, anchorZ, viewportW, viewportH);
      si++;
    } else {
      drawDynamicOutdoorItem(ctx, dItem, originX, originY, zoom, anchorZ, viewportW, viewportH);
      di++;
    }
  }
  while (si < staticItems.length) {
    drawStaticOutdoorItem(ctx, staticItems[si]!, bldgAtlas, treeAtlas, originX, originY, zoom, anchorZ, viewportW, viewportH);
    si++;
  }
  while (di < dynamicOutdoorScratch.length) {
    drawDynamicOutdoorItem(ctx, dynamicOutdoorScratch[di]!, originX, originY, zoom, anchorZ, viewportW, viewportH);
    di++;
  }
}

/**
 * LAYER 1 (Background Pass): Permanent Full-World Ground-Plane Neighborhood Masterplan
 * + Back-Sorted Buildings, Parks & Trees.
 * Drawn BEFORE the player's 4-story apartment building shaft & cutaway interior.
 */
interface PhysWorldGroundCache {
  key: string;
  canvas: HTMLCanvasElement;
  bakeZoom: number;
  bakeOriginX: number;
  bakeOriginY: number;
  cssW: number;
  cssH: number;
}

let physWorldGroundCache: PhysWorldGroundCache | null = null;

function ensurePhysicalWorldGroundCache(
  layout: PhysicalNeighborhoodLayout
): PhysWorldGroundCache | null {
  const key = `${layout.roomW}_${layout.roomH}_${layout.isHighRiseStage ? 'hq' : 'res'}`;
  if (physWorldGroundCache && physWorldGroundCache.key === key) {
    return physWorldGroundCache;
  }

  const wb = layout.worldBounds;
  const anchorZ = layout.anchorElevationZ;
  const pts = [
    projectWorld3D(wb.minX, wb.minY, GROUND_ELEVATION_Z, 0, 0, 1.0, anchorZ),
    projectWorld3D(wb.maxX, wb.minY, GROUND_ELEVATION_Z, 0, 0, 1.0, anchorZ),
    projectWorld3D(wb.maxX, wb.maxY, GROUND_ELEVATION_Z, 0, 0, 1.0, anchorZ),
    projectWorld3D(wb.minX, wb.maxY, GROUND_ELEVATION_Z, 0, 0, 1.0, anchorZ),
    projectWorld3D(wb.minX, wb.minY, GROUND_ELEVATION_Z + 2.6, 0, 0, 1.0, anchorZ),
    projectWorld3D(wb.maxX, wb.minY, GROUND_ELEVATION_Z + 2.6, 0, 0, 1.0, anchorZ),
    projectWorld3D(wb.maxX, wb.maxY, GROUND_ELEVATION_Z + 2.6, 0, 0, 1.0, anchorZ),
    projectWorld3D(wb.minX, wb.maxY, GROUND_ELEVATION_Z + 2.6, 0, 0, 1.0, anchorZ),
  ];
  let minSx = Infinity;
  let maxSx = -Infinity;
  let minSy = Infinity;
  let maxSy = -Infinity;
  for (const p of pts) {
    if (p.sx < minSx) minSx = p.sx;
    if (p.sx > maxSx) maxSx = p.sx;
    if (p.sy < minSy) minSy = p.sy;
    if (p.sy > maxSy) maxSy = p.sy;
  }
  const pad = 96;
  const worldMinX = minSx - pad;
  const worldMinY = minSy - pad;
  const spanW = Math.max(16, maxSx + pad - worldMinX);
  const spanH = Math.max(16, maxSy + pad - worldMinY);

  const MAX_GROUND_CANVAS_PX = 4096;
  const bakeZoom = Math.min(0.85, MAX_GROUND_CANVAS_PX / Math.max(spanW, spanH));
  const cssW = Math.max(16, Math.ceil(spanW * bakeZoom));
  const cssH = Math.max(16, Math.ceil(spanH * bakeZoom));
  const bakeOriginX = -worldMinX * bakeZoom;
  const bakeOriginY = -worldMinY * bakeZoom;

  const canvas = physWorldGroundCache?.canvas ?? document.createElement('canvas');
  canvas.width = cssW;
  canvas.height = cssH;
  const octx = canvas.getContext('2d');
  if (!octx) return null;

  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, cssW, cssH);
  drawPhysicalNeighborhoodStaticGround({
    ctx: octx,
    roomW: layout.roomW,
    roomH: layout.roomH,
    originX: bakeOriginX,
    originY: bakeOriginY,
    zoom: bakeZoom,
    isHighRiseStage: layout.isHighRiseStage,
  });

  groundRebuilds += 1;
  physWorldGroundCache = {
    key,
    canvas,
    bakeZoom,
    bakeOriginX,
    bakeOriginY,
    cssW,
    cssH,
  };
  return physWorldGroundCache;
}

function drawPhysicalNeighborhoodStaticGround(params: {
  ctx: CanvasRenderingContext2D;
  roomW: number;
  roomH: number;
  originX: number;
  originY: number;
  zoom: number;
  isHighRiseStage: boolean;
}): void {
  const {
    ctx,
    roomW,
    roomH,
    originX,
    originY,
    zoom,
    isHighRiseStage,
  } = params;
  const layout = getPhysicalNeighborhoodLayout(roomW, roomH, isHighRiseStage);
  const anchorZ = layout.anchorElevationZ;
  const wb = layout.worldBounds;

  ctx.save();

  // 1. Continuous World Asphalt Base covering the expanded neighborhood (Z = 0)
  pathWorldIsoRectAtZ(
    ctx,
    wb.minX,
    wb.minY,
    wb.maxX - wb.minX,
    wb.maxY - wb.minY,
    GROUND_ELEVATION_Z,
    originX,
    originY,
    zoom,
    anchorZ
  );
  ctx.fillStyle = '#6c747d';
  ctx.fill();

  // 3. Narrow Connected Residential Street Markings (Lane Centerlines, Stop Bars & Zebra Crosswalks)
  // Subtle sidewalk curb shadows cast onto asphalt
  ctx.strokeStyle = 'rgba(246, 244, 236, 0.72)';
  ctx.lineWidth = Math.max(1.0, 1.55 * zoom);
  ctx.setLineDash([8 * zoom, 8 * zoom]);
  for (const rx of layout.roadsX) {
    const midX = (rx.asphaltMin + rx.asphaltMax) * 0.5;
    const a = projectWorld3D(midX, wb.minY + 1, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    const b = projectWorld3D(midX, wb.maxY - 1, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }
  for (const ry of layout.roadsY) {
    const midY = (ry.asphaltMin + ry.asphaltMax) * 0.5;
    const a = projectWorld3D(wb.minX + 1, midY, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    const b = projectWorld3D(wb.maxX - 1, midY, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Clean dark asphalt intersection boxes + crisp white pedestrian zebra crosswalk stripes
  for (const ix of layout.intersections) {
    const iw = ix.maxX - ix.minX;
    const ih = ix.maxY - ix.minY;
    pathWorldIsoRectAtZ(ctx, ix.minX, ix.minY, iw, ih, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
    ctx.fillStyle = '#636b74';
    ctx.fill();

    // 4-way crosswalk zebra stripes cleanly framing every intersection
    const stripes = 4;
    const stepX = iw / (stripes + 0.5);
    const stepY = ih / (stripes + 0.5);
    ctx.fillStyle = 'rgba(248, 246, 240, 0.84)';
    for (let s = 0; s < stripes; s++) {
      // North & South crosswalks across NS road
      const sx = ix.minX + 0.22 + s * stepX;
      pathWorldIsoRectAtZ(ctx, sx, ix.minY - 0.85, stepX * 0.52, 0.72, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
      ctx.fill();
      pathWorldIsoRectAtZ(ctx, sx, ix.maxY + 0.13, stepX * 0.52, 0.72, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
      ctx.fill();
      // West & East crosswalks across EW road
      const sy = ix.minY + 0.22 + s * stepY;
      pathWorldIsoRectAtZ(ctx, ix.minX - 0.85, sy, 0.72, stepY * 0.52, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
      ctx.fill();
      pathWorldIsoRectAtZ(ctx, ix.maxX + 0.13, sy, 0.72, stepY * 0.52, GROUND_ELEVATION_Z, originX, originY, zoom, anchorZ);
      ctx.fill();
    }
  }

  // 4. Raised Concrete Sidewalk Blocks & Beveled Curbs (Every block parcel + its surrounding sidewalk apron!)
  // Each city block's raised sidewalk island extends outward from parcel.bounds up to the adjacent road's asphalt edge!
  const xBlocks: Array<[number, number]> = [
    [wb.minX, layout.roadsX[0]!.asphaltMin],
    [layout.roadsX[0]!.asphaltMax, layout.roadsX[1]!.asphaltMin],
    [layout.roadsX[1]!.asphaltMax, layout.roadsX[2]!.asphaltMin],
    [layout.roadsX[2]!.asphaltMax, layout.roadsX[3]!.asphaltMin],
    [layout.roadsX[3]!.asphaltMax, wb.maxX],
  ];
  const yBlocks: Array<[number, number]> = [
    [wb.minY, layout.roadsY[0]!.asphaltMin],
    [layout.roadsY[0]!.asphaltMax, layout.roadsY[1]!.asphaltMin],
    [layout.roadsY[1]!.asphaltMax, layout.roadsY[2]!.asphaltMin],
    [layout.roadsY[2]!.asphaltMax, layout.roadsY[3]!.asphaltMin],
    [layout.roadsY[3]!.asphaltMax, wb.maxY],
  ];

  const curbH = 2.6;
  for (let row = 0; row < yBlocks.length; row++) {
    for (let col = 0; col < xBlocks.length; col++) {
      const [bx0, bx1] = xBlocks[col]!;
      const [by0, by1] = yBlocks[row]!;
      drawWorldPrismZ(
        ctx,
        bx0,
        by0,
        bx1 - bx0,
        by1 - by0,
        GROUND_ELEVATION_Z,
        curbH,
        originX,
        originY,
        zoom,
        {
          top: '#dcd6ca',
          sw: '#b8b1a3',
          se: '#9e978a',
          stroke: 'rgba(71, 85, 105, 0.38)',
        },
        anchorZ
      );
    }
  }

  // 5. Distinct Parcel Grounds (Residential Courtyard Pavers, Pocket Park Stone Paths & Off-Street Parking Bays)
  for (const parcel of layout.parcels) {
    const b = parcel.bounds;
    const pw = b.maxX - b.minX;
    const ph = b.maxY - b.minY;

    pathWorldIsoRectAtZ(ctx, b.minX, b.minY, pw, ph, GROUND_ELEVATION_Z + curbH, originX, originY, zoom, anchorZ);
    if (parcel.kind === 'pocket_park') {
      ctx.fillStyle = '#d3ccb9';
    } else if (parcel.kind === 'player_apartment_parcel') {
      ctx.fillStyle = '#d6cfc1';
    } else {
      ctx.fillStyle = '#cec6b7';
    }
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
    ctx.lineWidth = Math.max(0.6, 0.9 * zoom);
    ctx.stroke();

    // Subtle stone plaza circle in center of pocket parks
    if (parcel.kind === 'pocket_park') {
      const cx = (b.minX + b.maxX) * 0.5;
      const cy = (b.minY + b.maxY) * 0.5;
      const cpt = projectWorld3D(cx, cy, GROUND_ELEVATION_Z + curbH, originX, originY, zoom, anchorZ);
      ctx.fillStyle = '#e5ded0';
      ctx.strokeStyle = '#9e9585';
      ctx.lineWidth = Math.max(0.8, 1.2 * zoom);
      ctx.beginPath();
      ctx.ellipse(cpt.sx, cpt.sy, 46 * zoom, 32 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Off-street resident parking bays with painted white stall lines
  for (const bay of layout.parkingBays) {
    const b = bay.bounds;
    pathWorldIsoRectAtZ(
      ctx,
      b.minX,
      b.minY,
      b.maxX - b.minX,
      b.maxY - b.minY,
      GROUND_ELEVATION_Z + curbH,
      originX,
      originY,
      zoom,
      anchorZ
    );
    ctx.fillStyle = '#7b848e';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(0.7, 1.0 * zoom);
    ctx.stroke();

    // Stall divider lines
    const stallStep = (b.maxY - b.minY) / bay.stalls;
    ctx.strokeStyle = 'rgba(248, 246, 240, 0.72)';
    ctx.lineWidth = Math.max(0.75, 1.1 * zoom);
    for (let s = 1; s < bay.stalls; s++) {
      const sy = b.minY + s * stallStep;
      const p1 = projectWorld3D(b.minX + 0.15, sy, GROUND_ELEVATION_Z + curbH, originX, originY, zoom, anchorZ);
      const p2 = projectWorld3D(b.maxX - 0.15, sy, GROUND_ELEVATION_Z + curbH, originX, originY, zoom, anchorZ);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }
  }

  // 6. Validated Planting Zones (Lush Park Lawns, Residential Courtyard Gardens, Flowerbeds & Sidewalk Tree-Pit Verges)
  for (const pz of layout.plantingZones) {
    const r = pz.bounds;
    const rw = r.maxX - r.minX;
    const rh = r.maxY - r.minY;
    pathWorldIsoRectAtZ(ctx, r.minX, r.minY, rw, rh, GROUND_ELEVATION_Z + curbH, originX, originY, zoom, anchorZ);

    if (pz.kind === 'sidewalk_verge') {
      // Crisp stone-framed sidewalk tree pit with rich dark soil & grass collar
      ctx.fillStyle = '#7ea65e';
      ctx.fill();
      ctx.strokeStyle = '#6c757d';
      ctx.lineWidth = Math.max(0.85, 1.2 * zoom);
      ctx.stroke();

      // Inner mulch soil pit
      const inset = 0.12;
      if (rw > inset * 2.4 && rh > inset * 2.4) {
        pathWorldIsoRectAtZ(
          ctx,
          r.minX + inset,
          r.minY + inset,
          rw - inset * 2,
          rh - inset * 2,
          GROUND_ELEVATION_Z + curbH,
          originX,
          originY,
          zoom,
          anchorZ
        );
        ctx.fillStyle = '#755c47';
        ctx.fill();
      }
    } else if (pz.kind === 'park_lawn') {
      ctx.fillStyle = '#92bc6c';
      ctx.fill();
      ctx.strokeStyle = '#678d4a';
      ctx.lineWidth = Math.max(0.8, 1.15 * zoom);
      ctx.stroke();
    } else if (pz.kind === 'flowerbed') {
      ctx.fillStyle = '#89b465';
      ctx.fill();
      ctx.strokeStyle = '#6d8c52';
      ctx.lineWidth = Math.max(0.75, 1.0 * zoom);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#98be74';
      ctx.fill();
      ctx.strokeStyle = '#749655';
      ctx.lineWidth = Math.max(0.7, 1.0 * zoom);
      ctx.stroke();
    }
  }

  // 7. Paved Concrete Front Walkways Connecting Every Building Stoop Directly to Sidewalks!
  for (const wk of layout.walkableZones) {
    if (wk.kind !== 'building_walkway') continue;
    const r = wk.bounds;
    pathWorldIsoRectAtZ(
      ctx,
      r.minX,
      r.minY,
      r.maxX - r.minX,
      r.maxY - r.minY,
      GROUND_ELEVATION_Z + curbH,
      originX,
      originY,
      zoom,
      anchorZ
    );
    ctx.fillStyle = '#e7e1d5';
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = Math.max(0.65, 0.9 * zoom);
    ctx.stroke();
  }

  // 8. Grounded Directional Shadow Cast by the Player's 4-Story Apartment Building onto Its Z = 0 Parcel!
  const pf = layout.playerBuildingFootprint;
  drawGroundedBuildingShadow(
    ctx,
    pf.minX,
    pf.minY,
    pf.maxX - pf.minX,
    pf.maxY - pf.minY,
    GROUND_ELEVATION_Z + curbH,
    anchorZ,
    originX,
    originY,
    zoom,
    0.22,
    anchorZ,
    PHYSICAL_FLOOR_HEIGHT_PX
  );

  ctx.restore();
}

/**
 * LAYER 1 (Background Pass): Full Ground-Plane Neighborhood Masterplan + Back-Sorted Buildings, Parks & Trees.
 * Drawn BEFORE the player's 4-story apartment building shaft & cutaway interior.
 */
export function drawPhysicalNeighborhoodBackdrop(params: {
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
  const {
    ctx,
    viewportW,
    viewportH,
    roomW,
    roomH,
    originX,
    originY,
    zoom,
    isHighRiseStage,
    ambientSnapshot,
    isCameraMoving = false,
  } = params;
  const layout = getPhysicalNeighborhoodLayout(roomW, roomH, isHighRiseStage);
  const wb = layout.worldBounds;
  const anchorZ = layout.anchorElevationZ;

  // 1. Soft morning neighborhood sky fill + outer greenbelt verge skirt (always covers full viewport at any pan/zoom)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewportH);
  skyGrad.addColorStop(0, isHighRiseStage ? '#c4d8ea' : '#cfe0ea');
  skyGrad.addColorStop(0.55, isHighRiseStage ? '#dae7f2' : '#e4e7e2');
  skyGrad.addColorStop(1, isHighRiseStage ? '#cbd6e0' : '#d5dad1');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewportW, viewportH);

  pathWorldIsoRectAtZ(
    ctx,
    wb.minX - 24,
    wb.minY - 24,
    wb.maxX - wb.minX + 48,
    wb.maxY - wb.minY + 48,
    GROUND_ELEVATION_Z,
    originX,
    originY,
    zoom,
    anchorZ
  );
  ctx.fillStyle = '#c5ccba';
  ctx.fill();

  // 2. Blit permanent full-world ground cache (0 rebuilds on pan or zoom!)
  void isCameraMoving;
  const wg = ensurePhysicalWorldGroundCache(layout);
  if (wg) {
    const scale = zoom / wg.bakeZoom;
    ctx.drawImage(
      wg.canvas,
      originX - wg.bakeOriginX * scale,
      originY - wg.bakeOriginY * scale,
      wg.cssW * scale,
      wg.cssH * scale
    );
  } else {
    drawPhysicalNeighborhoodStaticGround({
      ctx,
      roomW,
      roomH,
      originX,
      originY,
      zoom,
      isHighRiseStage,
    });
  }

  ctx.save();
  // 9. Back-Sorted Grounded 3D Neighborhood Buildings, Trees, Fences, Props, Vehicles & Pedestrians ('behind_apt')
  drawOutdoorEntitiesForBucket(ctx, layout, 'behind_apt', originX, originY, zoom, ambientSnapshot, viewportW, viewportH);
  ctx.restore();
}

/**
 * LAYER 11 (Foreground Pass): Grounded South & East Neighborhood Buildings (strictly 2-story max so
 * they NEVER obstruct the Floor-4 apartment interior), Foreground Street Trees, Lamps, Props, Vehicles & Pedestrians.
 */
export function drawPhysicalNeighborhoodForeground(params: {
  ctx: CanvasRenderingContext2D;
  viewportW?: number;
  viewportH?: number;
  roomW: number;
  roomH: number;
  originX: number;
  originY: number;
  zoom: number;
  isHighRiseStage: boolean;
  ambientSnapshot?: AmbientRenderSnapshot | null;
}): void {
  const { ctx, viewportW, viewportH, roomW, roomH, originX, originY, zoom, isHighRiseStage, ambientSnapshot } = params;
  const layout = getPhysicalNeighborhoodLayout(roomW, roomH, isHighRiseStage);

  ctx.save();
  drawOutdoorEntitiesForBucket(ctx, layout, 'front_apt', originX, originY, zoom, ambientSnapshot, viewportW, viewportH);
  ctx.restore();
}

/**
 * Renders the Player Apartment Building's Ground-Floor (Floor 1) Residential Lobby Entrance,
 * Striped Entry Awning, Front Stone Steps (Stoop), Wall Sconces, and Potted Entry Planters
 * strictly anchored at Z = 0 so the player's building connects seamlessly to Willow Street S!
 */
export function drawPlayerBuildingGroundEntrance(params: {
  ctx: CanvasRenderingContext2D;
  roomW: number;
  roomH: number;
  originX: number;
  originY: number;
  zoom: number;
  isHighRiseStage: boolean;
}): void {
  const { ctx, roomW, roomH, originX, originY, zoom, isHighRiseStage } = params;
  const layout = getPhysicalNeighborhoodLayout(roomW, roomH, isHighRiseStage);
  const anchorZ = layout.anchorElevationZ;
  const ent = layout.playerBuildingEntrance;
  const plinthH = PHYSICAL_APARTMENT_PLINTH_PX;
  const curbH = 2.6;
  const doorX = ent.doorX;
  const wallY = ent.doorY;

  ctx.save();

  // Warm recessed apartment lobby vestibule frame & double timber/glass entry door on Ground Floor (Floor 1)
  const dL = projectWorld3D(doorX - 0.56, wallY, GROUND_ELEVATION_Z + plinthH, originX, originY, zoom, anchorZ);
  const dR = projectWorld3D(doorX + 0.56, wallY, GROUND_ELEVATION_Z + plinthH, originX, originY, zoom, anchorZ);
  const dLT = projectWorld3D(doorX - 0.56, wallY, GROUND_ELEVATION_Z + plinthH + 31, originX, originY, zoom, anchorZ);
  const dRT = projectWorld3D(doorX + 0.56, wallY, GROUND_ELEVATION_Z + plinthH + 31, originX, originY, zoom, anchorZ);

  ctx.beginPath();
  ctx.moveTo(dL.sx, dL.sy);
  ctx.lineTo(dLT.sx, dLT.sy);
  ctx.lineTo(dRT.sx, dRT.sy);
  ctx.lineTo(dR.sx, dR.sy);
  ctx.closePath();
  ctx.fillStyle = isHighRiseStage ? '#334155' : '#6c4932';
  ctx.fill();
  ctx.strokeStyle = '#efe8db';
  ctx.lineWidth = Math.max(1.2, 1.8 * zoom);
  ctx.stroke();

  // Glass door sidelights / transom pane
  const gL = projectWorld3D(doorX - 0.42, wallY, GROUND_ELEVATION_Z + plinthH + 10, originX, originY, zoom, anchorZ);
  const gR = projectWorld3D(doorX + 0.42, wallY, GROUND_ELEVATION_Z + plinthH + 10, originX, originY, zoom, anchorZ);
  const gLT = projectWorld3D(doorX - 0.42, wallY, GROUND_ELEVATION_Z + plinthH + 27, originX, originY, zoom, anchorZ);
  const gRT = projectWorld3D(doorX + 0.42, wallY, GROUND_ELEVATION_Z + plinthH + 27, originX, originY, zoom, anchorZ);
  ctx.beginPath();
  ctx.moveTo(gL.sx, gL.sy);
  ctx.lineTo(gLT.sx, gLT.sy);
  ctx.lineTo(gRT.sx, gRT.sy);
  ctx.lineTo(gR.sx, gR.sy);
  ctx.closePath();
  ctx.fillStyle = isHighRiseStage ? '#93c5e8' : '#f4d8a8';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(0.75, 1.0 * zoom);
  ctx.stroke();

  // Entry awning canopy sheltering the apartment lobby door
  const a1 = projectWorld3D(doorX - 0.74, wallY, GROUND_ELEVATION_Z + plinthH + 34, originX, originY, zoom, anchorZ);
  const a2 = projectWorld3D(doorX + 0.74, wallY, GROUND_ELEVATION_Z + plinthH + 34, originX, originY, zoom, anchorZ);
  const a3 = projectWorld3D(doorX + 0.74, wallY + 0.56, GROUND_ELEVATION_Z + plinthH + 28, originX, originY, zoom, anchorZ);
  const a4 = projectWorld3D(doorX - 0.74, wallY + 0.56, GROUND_ELEVATION_Z + plinthH + 28, originX, originY, zoom, anchorZ);
  ctx.beginPath();
  ctx.moveTo(a1.sx, a1.sy);
  ctx.lineTo(a2.sx, a2.sy);
  ctx.lineTo(a3.sx, a3.sy);
  ctx.lineTo(a4.sx, a4.sy);
  ctx.closePath();
  ctx.fillStyle = isHighRiseStage ? '#475569' : '#c97152';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(0.85, 1.2 * zoom);
  ctx.stroke();

  // Concrete front stoop steps descending from Ground Floor lobby door onto the front walkway
  const st = ent.stoop;
  drawWorldPrismZ(
    ctx,
    st.minX,
    st.minY,
    st.maxX - st.minX,
    st.maxY - st.minY,
    GROUND_ELEVATION_Z + curbH,
    plinthH * 0.48,
    originX,
    originY,
    zoom,
    { top: '#e7e1d5', sw: '#cdc5b6', se: '#b4ac9d', stroke: '#334155' },
    anchorZ
  );
  drawWorldPrismZ(
    ctx,
    st.minX + 0.1,
    st.minY,
    st.maxX - st.minX - 0.2,
    (st.maxY - st.minY) * 0.52,
    GROUND_ELEVATION_Z + curbH + plinthH * 0.48,
    plinthH * 0.42,
    originX,
    originY,
    zoom,
    { top: '#f0eae0', sw: '#d6cebf', se: '#bdb5a6', stroke: '#334155' },
    anchorZ
  );

  // Two terracotta potted entrance shrubs flanking the apartment front steps
  for (const px of [st.minX - 0.42, st.maxX + 0.08]) {
    drawWorldPrismZ(
      ctx,
      px,
      wallY + 0.12,
      0.34,
      0.34,
      GROUND_ELEVATION_Z + curbH,
      6.5,
      originX,
      originY,
      zoom,
      { top: '#b06445', sw: '#c87753', se: '#9c5537', stroke: '#4a291a' },
      anchorZ
    );
    const lp = projectWorld3D(px + 0.17, wallY + 0.29, GROUND_ELEVATION_Z + curbH + 10.5, originX, originY, zoom, anchorZ);
    ctx.fillStyle = '#4e8a4c';
    ctx.beginPath();
    ctx.arc(lp.sx, lp.sy, 5.2 * zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#79b468';
    ctx.beginPath();
    ctx.arc(lp.sx - 1.5 * zoom, lp.sy - 1.8 * zoom, 3.2 * zoom, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
