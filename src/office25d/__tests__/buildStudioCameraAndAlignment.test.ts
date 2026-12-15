import { describe, expect, it } from 'vitest';
import {
  accumulateWheelZoom,
  applyPointerCenteredZoom,
  computeIsoOrigin,
  computePlacementAnchorForCursor,
  normalizeWheelDelta,
  solvePanForAnchor,
  stepSmoothCamera,
} from '../isoCamera';
import { gridToScreen, screenToGridFloat } from '../isoMath';

describe('Build Studio Camera, Pointer-Centered Zoom & Cursor Alignment', () => {
  it('centers 1x1, 2x1, 1x2, 2x2, and 5x5 object footprints under continuous cursor coordinates', () => {
    // 1x1 always floors to the hovered tile
    expect(computePlacementAnchorForCursor(12.2, 14.8, 1, 1)).toEqual({ x: 12, y: 14 });

    // 2x1 desk hovered near (13.0, 15.5) centers on [12..14) x [15..16)
    expect(computePlacementAnchorForCursor(13.0, 15.5, 2, 1)).toEqual({ x: 12, y: 15 });

    // Rotated 1x2 desk hovered near (13.5, 15.0) centers on [13..14) x [14..16)
    expect(computePlacementAnchorForCursor(13.5, 15.0, 1, 2)).toEqual({ x: 13, y: 14 });

    // 2x2 meeting table hovered near intersection (14.1, 14.9) centers on [13..15) x [14..16)
    expect(computePlacementAnchorForCursor(14.1, 14.9, 2, 2)).toEqual({ x: 13, y: 14 });

    // 5x5 room template hovered near (16.5, 16.5) centers on [14..19) x [14..19)
    expect(computePlacementAnchorForCursor(16.5, 16.5, 5, 5)).toEqual({ x: 14, y: 14 });
  });

  it('keeps the world point beneath the cursor invariant across pointer-centered zoom and smooth interpolation', () => {
    const viewports = [
      { w: 1350, h: 821, px: 960, py: 280 },
      { w: 1920, h: 1080, px: 320, py: 840 },
      { w: 1280, h: 720, px: 640, py: 360 },
    ];

    for (const vp of viewports) {
      const cam = { panX: 48, panY: -36, zoom: 0.62 };
      const origBefore = computeIsoOrigin(vp.w, vp.h, 16, 15.5, cam, 16);
      const worldBefore = screenToGridFloat(vp.px, vp.py, origBefore.originX, origBefore.originY, cam.zoom);

      const target = applyPointerCenteredZoom({
        widthPx: vp.w,
        heightPx: vp.h,
        centerGX: 16,
        centerGY: 15.5,
        yBiasPx: 16,
        pointerX: vp.px,
        pointerY: vp.py,
        currentCam: cam,
        targetZoom: 1.38,
        minZoom: 0.24,
        maxZoom: 2.2,
      });

      // Step through smooth rAF frames and verify zero drift at EVERY frame
      for (let i = 0; i < 40; i++) {
        stepSmoothCamera(
          cam,
          target,
          { widthPx: vp.w, heightPx: vp.h, centerGX: 16, centerGY: 15.5, yBiasPx: 16 },
          0.016
        );
        const origMid = computeIsoOrigin(vp.w, vp.h, 16, 15.5, cam, 16);
        const screenMid = gridToScreen(
          worldBefore.gx,
          worldBefore.gy,
          origMid.originX,
          origMid.originY,
          cam.zoom
        );
        expect(Math.abs(screenMid.sx - vp.px)).toBeLessThan(0.01);
        expect(Math.abs(screenMid.sy - vp.py)).toBeLessThan(0.01);
      }
      expect(cam.zoom).toBeCloseTo(1.38, 4);
    }
  });

  it('normalizes WheelEvent deltaY across pixel, line, and page modes and clamps zoom bounds', () => {
    expect(normalizeWheelDelta(-120, 0)).toBe(-120);
    expect(normalizeWheelDelta(3, 1)).toBe(96);
    expect(normalizeWheelDelta(-1, 2)).toBe(-220);
    expect(normalizeWheelDelta(1500, 0)).toBe(220);

    const clampedIn = applyPointerCenteredZoom({
      widthPx: 1366,
      heightPx: 860,
      centerGX: 16,
      centerGY: 15.5,
      yBiasPx: 16,
      pointerX: 700,
      pointerY: 400,
      currentCam: { panX: 0, panY: 0, zoom: 2.0 },
      targetZoom: 9.0,
      minZoom: 0.24,
      maxZoom: 2.2,
    });
    expect(clampedIn.zoom).toBe(2.2);

    const solved = solvePanForAnchor({
      widthPx: 1366,
      heightPx: 860,
      centerGX: 16,
      centerGY: 15.5,
      yBiasPx: 16,
      pointerX: 700,
      pointerY: 400,
      anchorGX: 16,
      anchorGY: 15.5,
      zoom: 1.0,
    });
    const orig = computeIsoOrigin(1366, 860, 16, 15.5, { ...solved, zoom: 1.0 }, 16);
    const back = screenToGridFloat(700, 400, orig.originX, orig.originY, 1.0);
    expect(back.gx).toBeCloseTo(16, 6);
    expect(back.gy).toBeCloseTo(15.5, 6);
  });

  it('preserves exact CSS-to-canvas transform round-trip at 100%, 125%, and 150% DPI scaling', () => {
    for (const dpr of [1.0, 1.25, 1.5]) {
      const cssW = 1350;
      const cssH = 821;
      const backingW = Math.round(cssW * dpr);
      const backingH = Math.round(cssH * dpr);
      const scaleX = backingW / cssW;
      const scaleY = backingH / cssH;

      const cam = { panX: -25, panY: 18, zoom: 0.92 };
      const orig = computeIsoOrigin(cssW, cssH, 16, 15.5, cam, 16);
      const worldPt = { gx: 14.35, gy: 16.75 };
      const cssPt = gridToScreen(worldPt.gx, worldPt.gy, orig.originX, orig.originY, cam.zoom);

      // Backing pixel -> CSS logical -> grid float must match identically
      const cssFromBackingX = (cssPt.sx * scaleX) / scaleX;
      const cssFromBackingY = (cssPt.sy * scaleY) / scaleY;
      const roundTrip = screenToGridFloat(cssFromBackingX, cssFromBackingY, orig.originX, orig.originY, cam.zoom);
      expect(roundTrip.gx).toBeCloseTo(worldPt.gx, 8);
      expect(roundTrip.gy).toBeCloseTo(worldPt.gy, 8);
    }
  });

  it('implements Cities: Skylines continuous log-space zoom with 1st-frame response, momentum accumulation, zero overshoot, and optional Zoom-to-Cursor', () => {
    const vp = { widthPx: 1350, heightPx: 821, centerGX: 16, centerGY: 15.5, yBiasPx: 16 };
    const cam = { panX: 75, panY: -42, zoom: 0.62 };
    let target = {
      panX: 75,
      panY: -42,
      zoom: 0.62,
      anchorGX: null as number | null,
      anchorGY: null as number | null,
      pointerX: 0,
      pointerY: 0,
      zoomVelocity: 0,
      zoomToCursor: true,
    };

    // Edge pointer near right/top of viewport
    const px = 1120;
    const py = 180;
    const orig0 = computeIsoOrigin(vp.widthPx, vp.heightPx, vp.centerGX, vp.centerGY, cam, vp.yBiasPx);
    const worldAnchor = screenToGridFloat(px, py, orig0.originX, orig0.originY, cam.zoom);

    // 1. Slow single wheel tick produces immediate 1st-frame movement
    target = accumulateWheelZoom({
      widthPx: vp.widthPx,
      heightPx: vp.heightPx,
      centerGX: vp.centerGX,
      centerGY: vp.centerGY,
      yBiasPx: vp.yBiasPx,
      pointerX: px,
      pointerY: py,
      currentCam: cam,
      target,
      deltaY: -120,
      deltaMode: 0,
      minZoom: 0.24,
      maxZoom: 2.2,
      zoomToCursor: true,
    });
    const zoomAfter1Tick = target.zoom;
    expect(zoomAfter1Tick).toBeGreaterThan(0.62);

    stepSmoothCamera(cam, target, vp, 0.016);
    expect(cam.zoom).toBeGreaterThan(0.62);
    expect(cam.zoom).toBeLessThanOrEqual(zoomAfter1Tick);

    // 2. Rapid consecutive wheel ticks accumulate smoothly without resetting animation or drifting anchor
    for (let i = 0; i < 6; i++) {
      target = accumulateWheelZoom({
        widthPx: vp.widthPx,
        heightPx: vp.heightPx,
        centerGX: vp.centerGX,
        centerGY: vp.centerGY,
        yBiasPx: vp.yBiasPx,
        pointerX: px,
        pointerY: py,
        currentCam: cam,
        target,
        deltaY: -120,
        deltaMode: 0,
        minZoom: 0.24,
        maxZoom: 2.2,
        zoomToCursor: true,
      });
      stepSmoothCamera(cam, target, vp, 0.016);
    }
    const finalTargetZoom = target.zoom;
    expect(finalTargetZoom).toBeGreaterThan(zoomAfter1Tick);

    // Let critically damped spring settle and verify zero overshoot & <0.01px cursor drift
    let maxZoomSeen = cam.zoom;
    for (let f = 0; f < 90; f++) {
      stepSmoothCamera(cam, target, vp, 0.016);
      maxZoomSeen = Math.max(maxZoomSeen, cam.zoom);
      const origNow = computeIsoOrigin(vp.widthPx, vp.heightPx, vp.centerGX, vp.centerGY, cam, vp.yBiasPx);
      const gridNow = screenToGridFloat(px, py, origNow.originX, origNow.originY, cam.zoom);
      expect(Math.abs(gridNow.gx - worldAnchor.gx)).toBeLessThan(0.001);
      expect(Math.abs(gridNow.gy - worldAnchor.gy)).toBeLessThan(0.001);
    }
    expect(maxZoomSeen).toBeLessThanOrEqual(finalTargetZoom + 1e-4);
    expect(cam.zoom).toBeCloseTo(finalTargetZoom, 4);

    // 3. Optional Center-Zoom mode (zoomToCursor: false) pins viewport center instead of cursor
    const camCenter = { panX: 0, panY: 0, zoom: 0.62 };
    let targetCenter = {
      panX: 0,
      panY: 0,
      zoom: 0.62,
      anchorGX: null as number | null,
      anchorGY: null as number | null,
      pointerX: 0,
      pointerY: 0,
      zoomVelocity: 0,
      zoomToCursor: false,
    };
    targetCenter = accumulateWheelZoom({
      widthPx: vp.widthPx,
      heightPx: vp.heightPx,
      centerGX: vp.centerGX,
      centerGY: vp.centerGY,
      yBiasPx: vp.yBiasPx,
      pointerX: 150,
      pointerY: 120,
      currentCam: camCenter,
      target: targetCenter,
      deltaY: -120,
      deltaMode: 0,
      minZoom: 0.24,
      maxZoom: 2.2,
      zoomToCursor: false,
    });
    expect(targetCenter.pointerX).toBe(vp.widthPx * 0.5);
    expect(targetCenter.pointerY).toBe(vp.heightPx * 0.5);
  });
});
