import { useEffect, useRef } from 'react';
import {
  getAmbientPopulationForDensity,
  getAppSettings,
  subscribeAppSettings,
  type AppSettings,
} from '../core/settings/appSettings';
import { drawRedesignedFounder } from '../office25d/characterRenderer';
import { gridToScreen, ISO_TILE_H, ISO_TILE_W } from '../office25d/isoMath';
import {
  drawPhysicalApartmentCutawayMap,
  drawPhysicalApartmentForegroundCutaway,
  drawPhysicalElevatedSkyContext,
  drawPhysicalInteriorArchitecturalDetails,
  drawPhysicalNeighborhoodForeground,
  drawWindowDaylightBeams,
} from '../office25d/physicalApartmentMap';
import { getOrCreatePhysicalAmbientSim } from '../office25d/physicalAmbientSim';
import { getPhysicalNeighborhoodLayout } from '../office25d/physicalNeighborhoodLayout';
import {
  drawIsoFloorTile,
  drawIsoOfficeObject,
  drawIsoWallEdge,
} from '../office25d/spriteAtlas';

interface MainMenuSceneCanvasProps {
  /** Pauses canvas ticking when heavy overlay modal is open or during static captures */
  paused?: boolean;
}

/**
 * Live animated 2.5D Main Menu backdrop built directly from the real Physical Space
 * neighborhood map, moving traffic, redesigned pedestrian cast, and the redesigned
 * Founder protagonist inside the sunlit starter studio.
 *
 * Strictly visual-only: does NOT start or subscribe to the gameplay GameClock.
 */
export function MainMenuSceneCanvas({ paused = false }: MainMenuSceneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const settingsRef = useRef<AppSettings>(getAppSettings());

  useEffect(() => {
    return subscribeAppSettings((next) => {
      settingsRef.current = next;
    });
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastFrameMs = performance.now();
    let lastRenderMs = 0;
    let animClockSec = 0;

    const roomW = 6;
    const roomH = 5;
    const windowsNorth = [1, 4];
    const windowsWest = [1];
    const doorSouthX = 3;

    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame);
      const settings = settingsRef.current;

      const minIntervalMs =
        settings.fpsLimit === 30 ? 33 : settings.fpsLimit === 60 ? 16 : 0;
      if (minIntervalMs > 0 && now - lastRenderMs < minIntervalMs * 0.92) {
        return;
      }
      lastRenderMs = now;

      const rawDt = Math.min(0.1, Math.max(0, (now - lastFrameMs) / 1000));
      lastFrameMs = now;

      const freeze = pausedRef.current || settings.reducedMotion;
      if (!freeze) {
        animClockSec += rawDt;
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 16 || rect.height < 16) return;

      const maxDpr =
        settings.qualityPreset === 'low'
          ? 1.0
          : settings.qualityPreset === 'medium'
          ? 1.25
          : 1.5;
      const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      const tw = Math.round(rect.width * dpr);
      const th = Math.round(rect.height * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = settings.antiAliasing;

      const w = rect.width;
      const h = rect.height;

      // Composition: Frame the studio apartment & Founder cleanly in the right 62% of the
      // viewport so the left Main Menu rail never obscures the Founder or primary room.
      const baseZoom = Math.min(w / 1080, h / 680);
      const z = Math.max(0.85, Math.min(1.38, baseZoom * 1.06));

      // Gentle ambient breathing camera drift (disabled under reducedMotion)
      const driftX = settings.reducedMotion ? 0 : Math.sin(animClockSec * 0.16) * 10;
      const driftY = settings.reducedMotion ? 0 : Math.cos(animClockSec * 0.12) * 5;

      const cx = roomW * 0.5;
      const cy = roomH * 0.5;
      const centerIsoX = (cx - cy) * (ISO_TILE_W * 0.5) * z;
      const centerIsoY = (cx + cy) * (ISO_TILE_H * 0.5) * z;

      const anchorRatioX = w < 860 ? 0.54 : 0.635;
      const originX = w * anchorRatioX - centerIsoX + driftX;
      const originY = h * 0.54 - centerIsoY + driftY;

      // Step ambient neighborhood traffic & pedestrians smoothly
      const neighLayout = getPhysicalNeighborhoodLayout(roomW, roomH, false);
      const ambientSim = getOrCreatePhysicalAmbientSim(neighLayout);
      const pop = getAmbientPopulationForDensity(settings.ambientDensity);
      ambientSim.config.maxVehicles = pop.maxVehicles;
      ambientSim.config.maxPedestrians = pop.maxPedestrians;
      ambientSim.advanceFrame(rawDt, 1, freeze);
      const ambientSnapshot = ambientSim.getRenderSnapshot();

      // 1. Sunlit daylight sky, grounded neighborhood & back-sorted traffic/pedestrians
      drawPhysicalElevatedSkyContext({
        ctx,
        viewportW: w,
        viewportH: h,
        roomW,
        roomH,
        originX,
        originY,
        zoom: z,
        isHighRiseStage: false,
        ambientSnapshot,
      });

      // 2. Architectural apartment cutaway block
      drawPhysicalApartmentCutawayMap({
        ctx,
        roomW,
        roomH,
        doorSouthX,
        windowsNorth,
        windowsWest,
        originX,
        originY,
        zoom: z,
        stageIdx: 0,
      });

      // 3. Warm oak floor tiles
      for (let gy = 0; gy < roomH; gy++) {
        for (let gx = 0; gx < roomW; gx++) {
          drawIsoFloorTile(ctx, 'warm_oak', gx, gy, originX, originY, z, '#0f766e');
        }
      }

      // 4. Morning daylight beams
      if (settings.effectsQuality !== 'minimal') {
        drawWindowDaylightBeams({
          ctx,
          windowsNorth,
          windowsWest,
          originX,
          originY,
          zoom: z,
        });
      }

      drawPhysicalInteriorArchitecturalDetails({
        ctx,
        roomW,
        roomH,
        originX,
        originY,
        zoom: z,
        isHighRiseStage: false,
      });

      // 5. Center rug
      const rugPt = gridToScreen(3.0, 3.0, originX, originY, z);
      drawIsoOfficeObject(ctx, 'phys_rug_round', rugPt.sx, rugPt.sy, z, 0, animClockSec, '#0f766e');

      // 6. North & West architectural back walls
      for (let x = 0; x < roomW; x++) {
        drawIsoWallEdge(
          ctx,
          'H',
          x,
          0,
          windowsNorth.includes(x) ? 'window' : 'wall',
          'warm_plaster',
          originX,
          originY,
          z
        );
      }
      for (let y = 0; y < 3; y++) {
        drawIsoWallEdge(
          ctx,
          'V',
          0,
          y,
          windowsWest.includes(y) ? 'window' : 'wall',
          'warm_plaster',
          originX,
          originY,
          z
        );
      }

      // 7. Curated starter studio furniture + Redesigned Founder hero showcase
      const deskPt = gridToScreen(1.5, 0.5, originX, originY, z);
      drawIsoOfficeObject(ctx, 'desk_simple', deskPt.sx, deskPt.sy, z, 90, animClockSec, '#0f766e');
      drawIsoOfficeObject(ctx, 'monitor_dual', deskPt.sx, deskPt.sy, z, 90, animClockSec, '#0f766e', null, 13 * z);

      const shelfPt = gridToScreen(0.5, 2.5, originX, originY, z);
      drawIsoOfficeObject(ctx, 'bookshelf_oak', shelfPt.sx, shelfPt.sy, z, 0, animClockSec, '#0f766e');

      const bedPt = gridToScreen(5.0, 0.85, originX, originY, z);
      drawIsoOfficeObject(ctx, 'phys_bed_single', bedPt.sx, bedPt.sy, z, 90, animClockSec, '#0f766e');

      const chairPt = gridToScreen(1.5, 1.5, originX, originY, z);
      drawIsoOfficeObject(ctx, 'chair_ergonomic', chairPt.sx, chairPt.sy, z, 270, animClockSec, '#0f766e');

      // Redesigned Founder protagonist standing near center rug in welcoming animated pose
      const founderPt = gridToScreen(2.95, 2.85, originX, originY, z);
      const cycle = animClockSec % 10;
      const founderMode =
        !settings.reducedMotion && cycle >= 6.4 && cycle <= 8.6
          ? 'interacting'
          : 'idle';
      drawRedesignedFounder(ctx, {
        variant: 'founder_casual',
        mode: founderMode,
        facing: 'SE',
        cx: founderPt.sx,
        cy: founderPt.sy,
        zoom: z,
        tSec: animClockSec,
        seated: false,
        scaleBoost: 1.18,
      });

      const plantPt = gridToScreen(5.35, 3.65, originX, originY, z);
      drawIsoOfficeObject(ctx, 'plant_monstera', plantPt.sx, plantPt.sy, z, 0, animClockSec, '#0f766e');

      // 8. Foreground cutaway lips & front-sorted street traffic/pedestrians
      drawPhysicalApartmentForegroundCutaway({
        ctx,
        roomW,
        roomH,
        doorSouthX,
        originX,
        originY,
        zoom: z,
        isHighRiseStage: false,
      });

      drawPhysicalNeighborhoodForeground({
        ctx,
        roomW,
        roomH,
        originX,
        originY,
        zoom: z,
        isHighRiseStage: false,
        ambientSnapshot,
      });
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="menu-live-canvas"
      aria-label="Live AI Factory Simulator 2.5D studio neighborhood scene"
    />
  );
}
