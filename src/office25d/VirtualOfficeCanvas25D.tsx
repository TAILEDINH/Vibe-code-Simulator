import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioManager } from '../core/audio/audioManager';
import {
  VirtualOfficeEmployee,
  VirtualOfficeWorkforce,
} from '../core/office/agentWorkplaceMapper';
import {
  getEffectiveFootprint,
  validateObjectPlacement,
  validateRoomRect,
} from '../core/office/officeBuilder';
import {
  DEPARTMENT_REQUIREMENTS_BY_ID,
  OFFICE_ITEMS_BY_ID,
  OFFICE_TEMPLATES_BY_ID,
} from '../core/office/officeCatalog';
import {
  evaluateRoomReadiness,
  findOfficePath,
} from '../core/office/officePathfinding';
import { getCachedRoomAudit } from '../core/office/semanticRoomEngine';
import {
  DOOR_SEGMENT_COST,
  FLOOR_REPAINT_PER_TILE_COST,
  FreeformRoom,
  PlacedOfficeObject,
  ROOM_TILE_BUILD_COST,
  VIRTUAL_OFFICE_GRID_HEIGHT,
  VIRTUAL_OFFICE_GRID_WIDTH,
  VirtualOfficeState,
  WALL_SEGMENT_COST,
  WINDOW_SEGMENT_COST,
  WallEdgeKind,
  WallEdgeOrientation,
  WallMaterialStyle,
  getItemFacingRotation,
  getItemFrontOffset,
  getOppositeRotation,
  makeWallEdgeKey,
  parseWallEdgeKey,
} from '../core/office/officeTypes';
import {
  ISO_TILE_H,
  ISO_TILE_W,
  IsoCamera,
  gridToScreen,
  pathIsoDiamond,
  screenToGridFloat,
  screenToGridTile,
  screenToWallEdge,
  tileCenterToScreen,
} from './isoMath';
import {
  SmoothCameraTarget,
  accumulateWheelZoom,
  computeIsoOrigin,
  computePlacementAnchorForCursor,
  stepSmoothCamera,
} from './isoCamera';
import {
  UrbanDebugOverlayMode,
  drawGrid32x32DebugOverlay,
  drawRoomDebugOverlay,
  drawUrbanSpatialTopDownDebugOverlay,
  drawWorldElevationDebugOverlay,
} from './roomDebugOverlay';
import {
  computeObjectRenderSort,
  drawIsoFloorTile,
  drawIsoOfficeObject,
  drawIsoRobot,
  drawIsoWallEdge,
  findSupportingFloorItem,
} from './spriteAtlas';
import { ActiveBuildTool, OfficeBuilderToolState } from './spriteTypes';
import {
  drawCachedVirtualTowerBackdrop,
  drawVirtualOfficeForegroundCutaway,
} from './virtualOfficeTowerMap';
import { formatCurrency } from '../i18n/format';

export interface VirtualOfficeCanvas25DProps {
  office: VirtualOfficeState;
  workforce: VirtualOfficeWorkforce;
  money: number;
  language: 'en' | 'vi';
  modalOpen: boolean;
  debugOverlay?: boolean;
  gridDebugOverlay?: boolean;
  urbanDebugMode?: UrbanDebugOverlayMode;
  toolState: OfficeBuilderToolState;
  onSelectRoom: (roomId: string | null) => void;
  onCreateRoom: (rect: { x: number; y: number; width: number; height: number }) => void;
  onToggleWallEdge: (edge: { orientation: WallEdgeOrientation; x: number; y: number }, kind: WallEdgeKind) => void;
  onPaintRoomFloor: (roomId: string) => void;
  onPlaceObject: (params: { itemId: string; gridX: number; gridY: number; rotationDeg: 0 | 90 | 180 | 270 }) => void;
  onMoveObject: (instanceId: string, patch: { gridX?: number; gridY?: number; rotationDeg?: 0 | 90 | 180 | 270 }) => void;
  onRemoveObject: (instanceId: string) => void;
  onDemolishRoom: (roomId: string) => void;
  onApplyTemplate: (params: { templateId: string; x: number; y: number }) => void;
  onRotatePreview: () => void;
  onSelectObject: (instanceId: string | null) => void;
  onSelectAgent: (agentKey: string | null) => void;
  onAssignAgentRoom: (agentKey: string, roomId: string | null) => void;
  onUndo: () => void;
  onRedo: () => void;
  onCancelTool: () => void;
}

interface BotAnimState {
  gx: number;
  gy: number;
  path: Array<{ x: number; y: number }>;
  pathIdx: number;
  targetX: number;
  targetY: number;
  structureVersion: number;
}

interface RenderOp {
  depth: number;
  orderTie: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

function resolveWallStyleForEdge(
  office: VirtualOfficeState,
  ori: WallEdgeOrientation,
  x: number,
  y: number
): WallMaterialStyle {
  for (const r of office.rooms) {
    if (ori === 'H') {
      const touchesX = x >= r.x && x < r.x + r.width;
      if (touchesX && (y === r.y || y === r.y + r.height)) {
        return r.wallStyle;
      }
    } else {
      const touchesY = y >= r.y && y < r.y + r.height;
      if (touchesY && (x === r.x || x === r.x + r.width)) {
        return r.wallStyle;
      }
    }
  }
  return 'warm_plaster';
}

function getRoomAt(
  office: VirtualOfficeState,
  tx: number,
  ty: number
): FreeformRoom | null {
  return (
    office.rooms.find(
      (r) => tx >= r.x && tx < r.x + r.width && ty >= r.y && ty < r.y + r.height
    ) ?? null
  );
}

function findTopObjectAt(
  office: VirtualOfficeState,
  tx: number,
  ty: number
): PlacedOfficeObject | null {
  // Prefer desk_top first, then floor/wall, then rug
  const matches = office.placedObjects.filter(
    (o) =>
      tx >= o.gridX &&
      tx < o.gridX + o.width &&
      ty >= o.gridY &&
      ty < o.gridY + o.height
  );
  if (matches.length === 0) return null;
  const priority = (layer: string) =>
    layer === 'desk_top' ? 3 : layer === 'floor' || layer === 'wall' ? 2 : 1;
  matches.sort((a, b) => priority(b.placementLayer) - priority(a.placementLayer));
  return matches[0];
}

export const VirtualOfficeCanvas25D: React.FC<VirtualOfficeCanvas25DProps> = ({
  office,
  workforce,
  money,
  language,
  modalOpen,
  debugOverlay = false,
  gridDebugOverlay = false,
  urbanDebugMode = 'off',
  toolState,
  onSelectRoom,
  onCreateRoom,
  onToggleWallEdge,
  onPaintRoomFloor,
  onPlaceObject,
  onMoveObject,
  onRemoveObject,
  onDemolishRoom,
  onApplyTemplate,
  onRotatePreview,
  onSelectObject,
  onSelectAgent,
  onAssignAgentRoom,
  onUndo,
  onRedo,
  onCancelTool,
}) => {
  const isVi = language === 'vi';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const zoomLabelRef = useRef<HTMLButtonElement | null>(null);

  const cameraRef = useRef<IsoCamera>({ panX: 0, panY: 0, zoom: 0.62 });
  const cameraTargetRef = useRef<SmoothCameraTarget>({
    panX: 0,
    panY: 0,
    zoom: 0.62,
    anchorGX: null,
    anchorGY: null,
    pointerX: 0,
    pointerY: 0,
  });
  const viewportRef = useRef<{ width: number; height: number; left: number; top: number }>({
    width: 1280,
    height: 760,
    left: 0,
    top: 0,
  });
  const pointerRef = useRef<{ lx: number; ly: number; inside: boolean }>({
    lx: 0,
    ly: 0,
    inside: false,
  });
  const hoverFloatRef = useRef<{ gx: number; gy: number } | null>(null);
  const hoverTileRef = useRef<{ x: number; y: number } | null>(null);
  const hoverEdgeRef = useRef<{
    orientation: WallEdgeOrientation;
    x: number;
    y: number;
  } | null>(null);
  const dragRoomStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastZoomPctRef = useRef<number>(62);
  const placementCacheRef = useRef<{
    key: string;
    result: ReturnType<typeof validateObjectPlacement>;
  } | null>(null);
  const debugTelemetryRef = useRef<{
    anchorX: number | null;
    anchorY: number | null;
    previewScreenX: number | null;
    previewScreenY: number | null;
  }>({
    anchorX: null,
    anchorY: null,
    previewScreenX: null,
    previewScreenY: null,
  });

  const [contextMenu, setContextMenu] = useState<{
    objectId: string;
    x: number;
    y: number;
    confirmSell: boolean;
  } | null>(null);
  const [relocatingObjectId, setRelocatingObjectId] = useState<string | null>(null);
  const [zoomToCursor, setZoomToCursor] = useState<boolean>(true);
  const zoomToCursorRef = useRef<boolean>(true);
  useEffect(() => {
    zoomToCursorRef.current = zoomToCursor;
  }, [zoomToCursor]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const syncRect = () => {
      const r = el.getBoundingClientRect();
      viewportRef.current = { width: r.width, height: r.height, left: r.left, top: r.top };
    };
    syncRect();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncRect);
      ro.observe(el);
    }
    window.addEventListener('resize', syncRect);
    window.addEventListener('scroll', syncRect, true);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', syncRect);
      window.removeEventListener('scroll', syncRect, true);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setContextMenu(null);
        setRelocatingObjectId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const dragPanRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    basePanX: number;
    basePanY: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    basePanX: 0,
    basePanY: 0,
    moved: false,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search.includes('roomAudit=1')) {
      return;
    }
    const onSetCamera = (ev: Event) => {
      const detail = (ev as CustomEvent<{ panX?: number; panY?: number; zoom?: number }>).detail;
      if (!detail) return;
      const cur = cameraRef.current;
      const nextPanX = typeof detail.panX === 'number' ? detail.panX : cur.panX;
      const nextPanY = typeof detail.panY === 'number' ? detail.panY : cur.panY;
      const nextZoom =
        typeof detail.zoom === 'number' ? Math.min(2.2, Math.max(0.24, detail.zoom)) : cur.zoom;
      cameraRef.current = { panX: nextPanX, panY: nextPanY, zoom: nextZoom };
      cameraTargetRef.current = {
        panX: nextPanX,
        panY: nextPanY,
        zoom: nextZoom,
        anchorGX: null,
        anchorGY: null,
        pointerX: 0,
        pointerY: 0,
      };
    };
    window.addEventListener('virtual-office-set-camera', onSetCamera);
    return () => window.removeEventListener('virtual-office-set-camera', onSetCamera);
  }, []);

  const roomReadinessById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateRoomReadiness>>();
    for (const r of office.rooms) {
      map.set(r.id, evaluateRoomReadiness(office, r));
    }
    return map;
  }, [office]);

  const tileRoomLookup = useMemo(() => {
    const gw = office.gridWidth || VIRTUAL_OFFICE_GRID_WIDTH;
    const gh = office.gridHeight || VIRTUAL_OFFICE_GRID_HEIGHT;
    const arr: Array<FreeformRoom | null> = new Array(gw * gh).fill(null);
    for (const room of office.rooms) {
      const x0 = Math.max(0, room.x);
      const x1 = Math.min(gw, room.x + room.width);
      const y0 = Math.max(0, room.y);
      const y1 = Math.min(gh, room.y + room.height);
      for (let ry = y0; ry < y1; ry++) {
        const rowOff = ry * gw;
        for (let rx = x0; rx < x1; rx++) {
          arr[rowOff + rx] = room;
        }
      }
    }
    return arr;
  }, [office.rooms, office.gridWidth, office.gridHeight]);

  const botAnimsRef = useRef<Map<string, BotAnimState>>(new Map());
  const latestPropsRef = useRef({
    office,
    workforce,
    money,
    language,
    modalOpen,
    toolState,
    relocatingObjectId,
    roomReadinessById,
    tileRoomLookup,
    debugOverlay,
    gridDebugOverlay,
    urbanDebugMode,
  });
  latestPropsRef.current = {
    office,
    workforce,
    money,
    language,
    modalOpen,
    toolState,
    relocatingObjectId,
    roomReadinessById,
    tileRoomLookup,
    debugOverlay,
    gridDebugOverlay,
    urbanDebugMode,
  };

  // Sync bot animation targets + compute valid A* paths when targets/structure change
  useEffect(() => {
    const map = botAnimsRef.current;
    const activeIds = new Set<string>();

    for (const emp of workforce.employees) {
      activeIds.add(emp.id);
      const existing = map.get(emp.id);
      const tx = emp.targetTileX;
      const ty = emp.targetTileY;

      if (!existing) {
        map.set(emp.id, {
          gx: tx,
          gy: ty,
          path: [{ x: tx, y: ty }],
          pathIdx: 0,
          targetX: tx,
          targetY: ty,
          structureVersion: office.structureVersion,
        });
      } else if (
        existing.targetX !== tx ||
        existing.targetY !== ty ||
        existing.structureVersion !== office.structureVersion
      ) {
        const curTile = {
          x: Math.round(existing.gx),
          y: Math.round(existing.gy),
        };
        const path = findOfficePath(office, curTile, { x: tx, y: ty });
        if (path && path.length > 0) {
          existing.path = path;
          existing.pathIdx = path.length > 1 ? 1 : 0;
        } else {
          // If no valid unobstructed route exists right now, teleport cleanly only if isolated, else stay at door entrance
          existing.path = [{ x: tx, y: ty }];
          existing.pathIdx = 0;
          existing.gx = tx;
          existing.gy = ty;
        }
        existing.targetX = tx;
        existing.targetY = ty;
        existing.structureVersion = office.structureVersion;
      }
    }

    for (const key of map.keys()) {
      if (!activeIds.has(key)) {
        map.delete(key);
      }
    }
  }, [workforce.employees, office]);

  // Keyboard shortcuts for Build Mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (modalOpen) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        onRedo();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (toolState.selectedObjectId) {
          const obj = office.placedObjects.find(
            (o) => o.instanceId === toolState.selectedObjectId
          );
          if (obj) {
            const nextRot = ((obj.rotationDeg + 90) % 360) as 0 | 90 | 180 | 270;
            onMoveObject(obj.instanceId, { rotationDeg: nextRot });
            return;
          }
        }
        onRotatePreview();
        return;
      }
      if (e.key === 'Escape') {
        dragRoomStartRef.current = null;
        onCancelTool();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    modalOpen,
    onUndo,
    onRedo,
    onRotatePreview,
    onMoveObject,
    onCancelTool,
    toolState.selectedObjectId,
    office.placedObjects,
  ]);

  const computeOrigin = useCallback(
    (widthPx: number, heightPx: number, cam: { panX: number; panY: number; zoom: number }) =>
      computeIsoOrigin(widthPx, heightPx, 16, 15.5, cam, 16),
    []
  );

  // Native non-passive wheel listener for smooth pointer-centered zoom (zero React re-renders)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const vp = viewportRef.current;
      if (vp.width < 10 || vp.height < 10) return;
      const lx = e.clientX - vp.left;
      const ly = e.clientY - vp.top;
      pointerRef.current.lx = lx;
      pointerRef.current.ly = ly;
      pointerRef.current.inside = true;
      cameraTargetRef.current = accumulateWheelZoom({
        widthPx: vp.width,
        heightPx: vp.height,
        centerGX: 16,
        centerGY: 15.5,
        yBiasPx: 16,
        pointerX: lx,
        pointerY: ly,
        currentCam: cameraRef.current,
        target: cameraTargetRef.current,
        deltaY: e.deltaY,
        deltaMode: e.deltaMode,
        minZoom: 0.24,
        maxZoom: 2.2,
        zoomToCursor: zoomToCursorRef.current,
      });
    };
    canvas.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onNativeWheel);
  }, []);

  // Expose read-only alignment & camera telemetry for automated QA verification
  useEffect(() => {
    if (typeof window === 'undefined') return;
    (window as unknown as Record<string, unknown>).__virtualOfficeDebug = () => {
      const vp = viewportRef.current;
      const cam = cameraRef.current;
      const orig = computeOrigin(vp.width, vp.height, cam);
      const p = pointerRef.current;
      const f = screenToGridFloat(p.lx, p.ly, orig.originX, orig.originY, cam.zoom);
      return {
        camera: { ...cam },
        cameraTarget: { ...cameraTargetRef.current },
        viewport: { ...vp },
        pointerScreen: { lx: p.lx, ly: p.ly, inside: p.inside },
        pointerGridFloat: f,
        placementAnchor: {
          x: debugTelemetryRef.current.anchorX,
          y: debugTelemetryRef.current.anchorY,
        },
        previewScreenCenter: {
          sx: debugTelemetryRef.current.previewScreenX,
          sy: debugTelemetryRef.current.previewScreenY,
        },
      };
    };
    return () => {
      delete (window as unknown as Record<string, unknown>).__virtualOfficeDebug;
    };
  }, [computeOrigin]);

  // Main RequestAnimationFrame loop (pauses cleanly when hidden or modal open)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastAudioSyncMs = 0;

    const drawFrame = (now: number) => {
      rafId = requestAnimationFrame(drawFrame);
      if (document.hidden || modalOpen) {
        lastTs = now;
        return;
      }

      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const tSec = now / 1000;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const vp = viewportRef.current;
      const w = vp.width;
      const h = vp.height;
      if (w < 10 || h < 10) return;

      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const targetW = Math.max(1, Math.round(w * dpr));
      const targetH = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(targetW / w, 0, 0, targetH / h, 0, 0);

      // Step smooth pointer-centered camera interpolation
      const camMoved = stepSmoothCamera(
        cameraRef.current,
        cameraTargetRef.current,
        { widthPx: w, heightPx: h, centerGX: 16, centerGY: 15.5, yBiasPx: 16 },
        dtSec
      );
      const isCameraMoving = dragPanRef.current.active || camMoved;
      const curCam = cameraRef.current;
      const zoomPct = Math.round(curCam.zoom * 100);
      if (zoomPct !== lastZoomPctRef.current) {
        lastZoomPctRef.current = zoomPct;
        if (zoomLabelRef.current) {
          zoomLabelRef.current.textContent = `${zoomPct}%`;
        }
      }

      const {
        office: curOffice,
        workforce: curWorkforce,
        money: curMoney,
        language: curLang,
        toolState: curTool,
        relocatingObjectId: curRelocId,
        roomReadinessById: curReadinessMap,
        tileRoomLookup: curTileLookup,
        debugOverlay: curDebug,
        gridDebugOverlay: curGridDebug,
        urbanDebugMode: curUrbanDebug,
      } = latestPropsRef.current;
      const curIsVi = curLang === 'vi';

      const { originX, originY } = computeOrigin(w, h, curCam);
      const zoom = curCam.zoom;

      const gridW = curOffice.gridWidth || VIRTUAL_OFFICE_GRID_WIDTH;
      const gridH = curOffice.gridHeight || VIRTUAL_OFFICE_GRID_HEIGHT;
      const ub = curOffice.unlockedBounds;

      // Keep hover coordinates continuously synchronized with pointer during zoom & pan
      if (pointerRef.current.inside) {
        const pf = screenToGridFloat(
          pointerRef.current.lx,
          pointerRef.current.ly,
          originX,
          originY,
          zoom
        );
        const tx = Math.floor(pf.gx);
        const ty = Math.floor(pf.gy);
        if (tx >= 0 && ty >= 0 && tx < gridW && ty < gridH) {
          hoverFloatRef.current = pf;
          hoverTileRef.current = { x: tx, y: ty };
          hoverEdgeRef.current = screenToWallEdge(
            pointerRef.current.lx,
            pointerRef.current.ly,
            originX,
            originY,
            zoom
          );
        } else {
          hoverFloatRef.current = null;
          hoverTileRef.current = null;
          hoverEdgeRef.current = null;
        }
      }
      const curHover = hoverTileRef.current;
      const curHoverFloat = hoverFloatRef.current;
      const curEdge = hoverEdgeRef.current;
      const curDragStart = dragRoomStartRef.current;

      // Advance bot positions along A* paths
      const botSpeed = 2.6; // tiles per second
      const botAnims = botAnimsRef.current;
      for (const anim of botAnims.values()) {
        if (anim.pathIdx < anim.path.length) {
          const wp = anim.path[anim.pathIdx];
          const dx = wp.x - anim.gx;
          const dy = wp.y - anim.gy;
          const dist = Math.hypot(dx, dy);
          if (dist <= botSpeed * dtSec) {
            anim.gx = wp.x;
            anim.gy = wp.y;
            anim.pathIdx += 1;
          } else {
            anim.gx += (dx / dist) * botSpeed * dtSec;
            anim.gy += (dy / dist) * botSpeed * dtSec;
          }
        }
      }

      // LAYER 1–5: Offscreen-Cached Floor-25 Daylight Sky, City Towers & 32x32 Floorplate
      drawCachedVirtualTowerBackdrop({
        ctx,
        canvasW: targetW,
        canvasH: targetH,
        cssW: w,
        cssH: h,
        gridW,
        gridH,
        unlockedBounds: ub,
        originX,
        originY,
        zoom,
        buildMode: curTool.buildMode,
        isCameraMoving,
      });

      // LAYER 6: Main Floor Surface — Complete Opaque Room Floors + Batched Build-Mode Cell Tint
      let hasUnlockedBuildTiles = false;
      for (let gy = 0; gy < gridH; gy++) {
        const rowOff = gy * gridW;
        for (let gx = 0; gx < gridW; gx++) {
          const room = curTileLookup[rowOff + gx];
          if (room) {
            drawIsoFloorTile(
              ctx,
              room.floorStyle,
              gx,
              gy,
              originX,
              originY,
              zoom,
              room.accentColor
            );
          } else if (
            curTool.buildMode &&
            gx >= ub.minX &&
            gx < ub.maxX &&
            gy >= ub.minY &&
            gy < ub.maxY
          ) {
            hasUnlockedBuildTiles = true;
          }
        }
      }
      if (hasUnlockedBuildTiles) {
        const hw = ISO_TILE_W * 0.5 * zoom;
        const hh = ISO_TILE_H * 0.5 * zoom;
        ctx.save();
        ctx.beginPath();
        for (let gy = Math.max(0, ub.minY); gy < Math.min(gridH, ub.maxY); gy++) {
          const rowOff = gy * gridW;
          for (let gx = Math.max(0, ub.minX); gx < Math.min(gridW, ub.maxX); gx++) {
            if (curTileLookup[rowOff + gx]) continue;
            const pt = gridToScreen(gx, gy, originX, originY, zoom);
            ctx.moveTo(pt.sx, pt.sy);
            ctx.lineTo(pt.sx + hw, pt.sy + hh);
            ctx.lineTo(pt.sx, pt.sy + hh * 2);
            ctx.lineTo(pt.sx - hw, pt.sy + hh);
            ctx.closePath();
          }
        }
        ctx.fillStyle = 'rgba(20, 184, 166, 0.10)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 118, 110, 0.34)';
        ctx.lineWidth = Math.max(0.65, 0.9 * zoom);
        ctx.stroke();
        ctx.restore();
      }

      // Unlocked buildable plot architectural inlay border
      {
        const pNW = gridToScreen(ub.minX, ub.minY, originX, originY, zoom);
        const pNE = gridToScreen(ub.maxX, ub.minY, originX, originY, zoom);
        const pSE = gridToScreen(ub.maxX, ub.maxY, originX, originY, zoom);
        const pSW = gridToScreen(ub.minX, ub.maxY, originX, originY, zoom);
        ctx.save();
        ctx.strokeStyle = curTool.buildMode
          ? 'rgba(15, 118, 110, 0.68)'
          : 'rgba(15, 118, 110, 0.44)';
        ctx.lineWidth = Math.max(1.2, 1.8 * zoom);
        ctx.setLineDash([6 * zoom, 4 * zoom]);
        ctx.beginPath();
        ctx.moveTo(pNW.sx, pNW.sy);
        ctx.lineTo(pNE.sx, pNE.sy);
        ctx.lineTo(pSE.sx, pSE.sy);
        ctx.lineTo(pSW.sx, pSW.sy);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Main Entrance Doormat Indicator
      {
        const ent = curOffice.mainEntrance;
        const c = tileCenterToScreen(ent.x, ent.y, originX, originY, zoom);
        ctx.save();
        pathIsoDiamond(ctx, ent.x, ent.y, 1, 1, originX, originY, zoom);
        ctx.fillStyle = 'rgba(15, 118, 110, 0.18)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 118, 110, 0.55)';
        ctx.lineWidth = 1.2 * zoom;
        ctx.stroke();
        ctx.fillStyle = '#0f766e';
        ctx.font = `bold ${Math.max(8, Math.round(9 * zoom))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('HQ DOOR', c.cx, c.cy + 3 * zoom);
        ctx.restore();
      }

      // Selected / Demolish Room highlight overlay
      for (const room of curOffice.rooms) {
        const isSelected = curOffice.selectedRoomId === room.id;
        const isDemolishHover =
          curTool.buildMode &&
          curTool.activeTool === 'demolish' &&
          curHover &&
          !findTopObjectAt(curOffice, curHover.x, curHover.y) &&
          curHover.x >= room.x &&
          curHover.x < room.x + room.width &&
          curHover.y >= room.y &&
          curHover.y < room.y + room.height;

        if (isSelected || isDemolishHover) {
          ctx.save();
          pathIsoDiamond(
            ctx,
            room.x,
            room.y,
            room.width,
            room.height,
            originX,
            originY,
            zoom
          );
          ctx.fillStyle = isDemolishHover
            ? 'rgba(239, 68, 68, 0.16)'
            : 'rgba(15, 118, 110, 0.08)';
          ctx.fill();
          ctx.strokeStyle = isDemolishHover ? '#dc2626' : '#0f766e';
          ctx.lineWidth = Math.max(1.6, 2.4 * zoom);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 3. Rug Layer (flat on floor before furniture/walls/bots)
      for (const obj of curOffice.placedObjects) {
        if (obj.placementLayer !== 'rug') continue;
        const room = obj.roomId
          ? curOffice.rooms.find((r) => r.id === obj.roomId)
          : null;
        const cxPt = gridToScreen(
          obj.gridX + obj.width * 0.5,
          obj.gridY + obj.height * 0.5,
          originX,
          originY,
          zoom
        );
        drawIsoOfficeObject(
          ctx,
          obj.itemId,
          cxPt.sx,
          cxPt.sy,
          zoom,
          obj.rotationDeg,
          tSec,
          room?.accentColor ?? '#0f766e'
        );
      }

      // 4. Depth-Sorted 2.5D Occlusion Pass: Walls, Furniture, Desk-Top Items, Animated Robots
      const renderOps: RenderOp[] = [];

      // 4a. Wall edges (cut away front-facing exterior non-door walls so interior furniture is never bisected)
      const hasRoomAtTile = (tx: number, ty: number) =>
        curOffice.rooms.some(
          (r) => tx >= r.x && tx < r.x + r.width && ty >= r.y && ty < r.y + r.height
        );

      for (const [edgeKey, kind] of Object.entries(curOffice.wallEdges)) {
        const parsed = parseWallEdgeKey(edgeKey);
        if (!parsed) continue;
        const { orientation, x, y } = parsed;
        if (kind === 'open') continue;
        const wallStyle = resolveWallStyleForEdge(curOffice, orientation, x, y);
        const depth =
          orientation === 'H' ? x + 0.5 + y - 0.05 : x + y + 0.5 - 0.05;
        const isEdgeDemolishHover =
          curTool.buildMode &&
          curTool.activeTool === 'demolish' &&
          curEdge &&
          curEdge.orientation === orientation &&
          curEdge.x === x &&
          curEdge.y === y;
        const isFrontExterior =
          orientation === 'H'
            ? hasRoomAtTile(x, y - 1) && !hasRoomAtTile(x, y)
            : hasRoomAtTile(x - 1, y) && !hasRoomAtTile(x, y);
        renderOps.push({
          depth,
          orderTie: 1,
          draw: (c) =>
            drawIsoWallEdge(
              c,
              orientation,
              x,
              y,
              kind,
              wallStyle,
              originX,
              originY,
              zoom,
              isEdgeDemolishHover ? 'demolish' : null,
              isFrontExterior
            ),
        });
      }

      // Hovered wall/door/window preview edge
      if (
        curTool.buildMode &&
        curEdge &&
        (curTool.activeTool === 'walls' ||
          curTool.activeTool === 'doors' ||
          curTool.activeTool === 'windows')
      ) {
        const previewKind: WallEdgeKind =
          curTool.activeTool === 'doors'
            ? 'door'
            : curTool.activeTool === 'windows'
            ? 'window'
            : 'wall';
        const depth = curEdge.x + curEdge.y + 0.46;
        renderOps.push({
          depth,
          orderTie: 2,
          draw: (c) =>
            drawIsoWallEdge(
              c,
              curEdge.orientation,
              curEdge.x,
              curEdge.y,
              previewKind,
              curTool.selectedWallStyle,
              originX,
              originY,
              zoom,
              'valid'
            ),
        });
      }

      // 4b. Placed Floor, Wall & Desk-Top Objects
      for (const obj of curOffice.placedObjects) {
        if (obj.placementLayer === 'rug') continue;
        const room = obj.roomId
          ? curOffice.rooms.find((r) => r.id === obj.roomId)
          : null;
        const centerGX = obj.gridX + obj.width * 0.5;
        const centerGY = obj.gridY + obj.height * 0.5;
        const isDeskTop = obj.placementLayer === 'desk_top';
        const supportObj = isDeskTop
          ? findSupportingFloorItem(curOffice.placedObjects, obj.gridX, obj.gridY)
          : undefined;
        const sortInfo = computeObjectRenderSort(obj, supportObj);
        const isSelectedObj = curTool.selectedObjectId === obj.instanceId;
        const isDemolishObjHover =
          curTool.buildMode &&
          curTool.activeTool === 'demolish' &&
          curHover &&
          findTopObjectAt(curOffice, curHover.x, curHover.y)?.instanceId ===
            obj.instanceId;

        renderOps.push({
          depth: sortInfo.depth,
          orderTie: sortInfo.orderTie,
          draw: (c) => {
            const pt = gridToScreen(centerGX, centerGY, originX, originY, zoom);
            if (isSelectedObj || isDemolishObjHover) {
              c.save();
              pathIsoDiamond(
                c,
                obj.gridX,
                obj.gridY,
                obj.width,
                obj.height,
                originX,
                originY,
                zoom
              );
              c.strokeStyle = isDemolishObjHover ? '#dc2626' : '#f59e0b';
              c.lineWidth = 2 * zoom;
              c.stroke();
              c.restore();
            }
            drawIsoOfficeObject(
              c,
              obj.itemId,
              pt.sx,
              pt.sy,
              zoom,
              obj.rotationDeg,
              tSec,
              room?.accentColor ?? '#0f766e',
              isDemolishObjHover ? 'invalid' : null,
              sortInfo.surfaceLiftPx
            );
          },
        });

        // Complete workstation bundles include an integrated front ergonomic chair (unless a custom chair sits there)
        const objSpec = OFFICE_ITEMS_BY_ID[obj.itemId];
        if (objSpec?.isCompleteWorkstation && obj.placementLayer === 'floor') {
          const front = getItemFrontOffset(obj.itemId, obj.rotationDeg);
          const seatX = obj.gridX + front.dx;
          const seatY = obj.gridY + front.dy;
          const hasExplicitChair = curOffice.placedObjects.some(
            (ch) =>
              ch.placementLayer === 'floor' &&
              ch.gridX === seatX &&
              ch.gridY === seatY &&
              OFFICE_ITEMS_BY_ID[ch.itemId]?.isChair
          );
          if (!hasExplicitChair) {
            const chairRot = getOppositeRotation(
              getItemFacingRotation(obj.itemId, obj.rotationDeg)
            );
            renderOps.push({
              depth: seatX + 0.5 + (seatY + 0.5),
              orderTie: 2,
              draw: (c) => {
                const cpt = gridToScreen(seatX + 0.5, seatY + 0.5, originX, originY, zoom);
                drawIsoOfficeObject(
                  c,
                  'chair_ergonomic',
                  cpt.sx,
                  cpt.sy,
                  zoom,
                  chairRot,
                  tSec,
                  room?.accentColor ?? '#0f766e',
                  null
                );
              },
            });
          }
        }
      }

      // 4c. Animated 2.5D Robot Employees
      const workingAgentsForAudio: Array<{ id: string; screenX: number }> = [];
      const walkingAgentsForAudio: Array<{ id: string; screenX: number }> = [];
      for (const emp of curWorkforce.employees) {
        const anim = botAnims.get(emp.id);
        const rawGx = anim ? anim.gx : emp.targetTileX;
        const rawGy = anim ? anim.gy : emp.targetTileY;
        const isMoving =
          anim !== undefined && anim.pathIdx < anim.path.length;
        const effectiveAnimState = isMoving ? 'walking' : emp.animState;
        const isSelectedBot = curTool.selectedAgentKey === emp.agentKey;

        // If seated at an ergonomic chair or complete workstation bundle, center cleanly on seat cushion above chair base
        let renderGx = rawGx;
        let renderGy = rawGy;
        let chairFloorDepth: number | null = null;
        let isSeated = false;
        let seatedFacingRot: 0 | 90 | 180 | 270 | undefined = undefined;
        let seatShiftX = 0;
        let seatShiftY = 0;
        if (!isMoving) {
          const rx = Math.round(rawGx);
          const ry = Math.round(rawGy);
          const chairObj = curOffice.placedObjects.find(
            (o) =>
              o.placementLayer === 'floor' &&
              o.gridX === rx &&
              o.gridY === ry &&
              OFFICE_ITEMS_BY_ID[o.itemId]?.isChair
          );
          if (chairObj) {
            isSeated = true;
            renderGx = rx;
            renderGy = ry;
            const normRot = (((chairObj.rotationDeg % 360) + 360) % 360) as 0 | 90 | 180 | 270;
            seatedFacingRot = normRot;
            chairFloorDepth = rx + 0.5 + (ry + 0.5);
          } else {
            const bundleObj = curOffice.placedObjects.find((o) => {
              const s = OFFICE_ITEMS_BY_ID[o.itemId];
              if (!s?.isCompleteWorkstation) return false;
              const f = getItemFrontOffset(o.itemId, o.rotationDeg);
              return o.gridX + f.dx === rx && o.gridY + f.dy === ry;
            });
            if (bundleObj) {
              isSeated = true;
              renderGx = rx;
              renderGy = ry;
              const facingRot = getItemFacingRotation(bundleObj.itemId, bundleObj.rotationDeg);
              seatedFacingRot = getOppositeRotation(facingRot);
              chairFloorDepth = rx + 0.5 + (ry + 0.5);
            }
          }
          if (isSeated && seatedFacingRot !== undefined) {
            if (seatedFacingRot === 270) {
              seatShiftX = 1.5 * zoom;
              seatShiftY = -1.0 * zoom;
            } else if (seatedFacingRot === 180) {
              seatShiftX = -1.5 * zoom;
              seatShiftY = -1.0 * zoom;
            } else if (seatedFacingRot === 0) {
              seatShiftX = 1.5 * zoom;
              seatShiftY = 0.5 * zoom;
            } else {
              seatShiftX = -1.5 * zoom;
              seatShiftY = 0.5 * zoom;
            }
          }
        }

        const audioPt = gridToScreen(renderGx + 0.5, renderGy + 0.5, originX, originY, zoom);
        if (isMoving) {
          walkingAgentsForAudio.push({ id: emp.id, screenX: audioPt.sx });
        } else if (emp.status === 'working' || effectiveAnimState === 'typing') {
          workingAgentsForAudio.push({ id: emp.id, screenX: audioPt.sx });
        }

        const charRawDepth = renderGx + 0.5 + (renderGy + 0.5);
        renderOps.push({
          depth:
            chairFloorDepth !== null
              ? chairFloorDepth + 0.05
              : charRawDepth + 0.04,
          orderTie: 5,
          draw: (c) => {
            const pt = gridToScreen(renderGx + 0.5, renderGy + 0.5, originX, originY, zoom);
            drawIsoRobot(c, {
              archetype: emp.archetype,
              animState: effectiveAnimState,
              status: emp.status,
              isManager: emp.isManager,
              name: emp.name,
              cx: pt.sx + seatShiftX,
              cy: pt.sy + seatShiftY,
              zoom,
              tSec,
              selected: isSelectedBot,
              seated: isSeated,
              facingRot: seatedFacingRot,
            });
          },
        });
      }

      if (now - lastAudioSyncMs >= 100) {
        lastAudioSyncMs = now;
        audioManager.updateVirtualStudioAudio({
          nowMs: Date.now(),
          paused: Boolean(latestPropsRef.current.modalOpen),
          viewportWidth: w,
          workingAgents: workingAgentsForAudio,
          walkingAgents: walkingAgentsForAudio,
        });
      }

      renderOps.sort((a, b) => a.depth - b.depth || a.orderTie - b.orderTie);
      for (const op of renderOps) {
        op.draw(ctx);
      }

      // LAYER 12: Foreground Low Cutaway Glass & Aluminum Perimeter Curb for 32x32 Office Floor
      drawVirtualOfficeForegroundCutaway({
        ctx,
        gridW,
        gridH,
        originX,
        originY,
        zoom,
      });

      // 4d. Optional QA Spatial Validation Overlay (only drawn when debugOverlay === true)
      if (curDebug) {
        for (const room of curOffice.rooms) {
          const audit = getCachedRoomAudit(curOffice, room);
          drawRoomDebugOverlay(ctx, audit, originX, originY, zoom, curIsVi);
        }
      }

      // 4e. Optional Developer 32x32 Grid Verification Overlay (only drawn when gridDebugOverlay === true)
      if (curGridDebug) {
        drawGrid32x32DebugOverlay({
          ctx,
          gridW,
          gridH,
          originX,
          originY,
          zoom,
          viewportW: w,
          viewportH: h,
          hoverTile: curHover,
        });
      }

      // 5. Construction Ghost Previews (Rooms, Furniture, Templates, Relocations)
      debugTelemetryRef.current.anchorX = null;
      debugTelemetryRef.current.anchorY = null;
      debugTelemetryRef.current.previewScreenX = null;
      debugTelemetryRef.current.previewScreenY = null;

      if (curHover && curHoverFloat) {
        const activeMoveObjId =
          curRelocId ??
          (curTool.buildMode &&
          curTool.activeTool === 'inspect_move' &&
          curTool.selectedObjectId
            ? curTool.selectedObjectId
            : null);
        const moveObj = activeMoveObjId
          ? curOffice.placedObjects.find((o) => o.instanceId === activeMoveObjId) ?? null
          : null;

        if (moveObj) {
          const fp = getEffectiveFootprint(moveObj.itemId, moveObj.rotationDeg);
          const anchor = computePlacementAnchorForCursor(
            curHoverFloat.gx,
            curHoverFloat.gy,
            fp.width,
            fp.height
          );
          const pt = gridToScreen(
            anchor.x + fp.width * 0.5,
            anchor.y + fp.height * 0.5,
            originX,
            originY,
            zoom
          );
          debugTelemetryRef.current = {
            anchorX: anchor.x,
            anchorY: anchor.y,
            previewScreenX: pt.sx,
            previewScreenY: pt.sy,
          };
          ctx.save();
          pathIsoDiamond(
            ctx,
            anchor.x,
            anchor.y,
            fp.width,
            fp.height,
            originX,
            originY,
            zoom
          );
          ctx.fillStyle = 'rgba(44, 234, 163, 0.22)';
          ctx.fill();
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2 * zoom;
          ctx.stroke();

          let liftPx = 0;
          if (moveObj.placementLayer === 'desk_top') {
            const sup = findSupportingFloorItem(
              curOffice.placedObjects,
              anchor.x,
              anchor.y
            );
            liftPx =
              computeObjectRenderSort(
                { ...moveObj, gridX: anchor.x, gridY: anchor.y },
                sup
              ).surfaceLiftPx ?? 0;
          }
          drawIsoOfficeObject(
            ctx,
            moveObj.itemId,
            pt.sx,
            pt.sy,
            zoom,
            moveObj.rotationDeg,
            tSec,
            '#0f766e',
            'valid',
            liftPx
          );
          ctx.restore();
        } else if (curTool.buildMode) {
          // 5a. Room rectangle draw preview
          if (curTool.activeTool === 'room') {
            const sx = curDragStart ? Math.min(curDragStart.x, curHover.x) : curHover.x;
            const sy = curDragStart ? Math.min(curDragStart.y, curHover.y) : curHover.y;
            const sw = curDragStart ? Math.abs(curHover.x - curDragStart.x) + 1 : 1;
            const sh = curDragStart ? Math.abs(curHover.y - curDragStart.y) + 1 : 1;
            const check = curDragStart
              ? validateRoomRect(curOffice, { x: sx, y: sy, width: sw, height: sh }, { money: curMoney })
              : { ok: true as const, costUsd: ROOM_TILE_BUILD_COST };

            ctx.save();
            pathIsoDiamond(ctx, sx, sy, sw, sh, originX, originY, zoom);
            ctx.fillStyle = check.ok
              ? 'rgba(16, 185, 129, 0.28)'
              : 'rgba(239, 68, 68, 0.28)';
            ctx.fill();
            ctx.strokeStyle = check.ok ? '#059669' : '#dc2626';
            ctx.lineWidth = Math.max(2, 2.5 * zoom);
            ctx.stroke();

            const labelPt = gridToScreen(sx + sw * 0.5, sy + sh * 0.5, originX, originY, zoom);
            const costEst = sw * sh * ROOM_TILE_BUILD_COST;
            const pillText = curDragStart
              ? `${sw}×${sh} • $${costEst}${!check.ok ? ` (${check.error})` : ''}`
              : curIsVi
              ? 'Kéo để vẽ phòng (tối thiểu 3×3)'
              : 'Drag to draw room (min 3×3)';
            ctx.font = 'bold 11px sans-serif';
            const tw = ctx.measureText(pillText).width + 18;
            ctx.fillStyle = check.ok ? 'rgba(6, 78, 59, 0.9)' : 'rgba(127, 29, 29, 0.9)';
            ctx.beginPath();
            ctx.roundRect(labelPt.sx - tw * 0.5, labelPt.sy - 26, tw, 22, 6);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.fillText(pillText, labelPt.sx, labelPt.sy - 11);
            ctx.restore();
          }

          // 5b. Furniture / Equipment placement preview (centered under cursor) + access clearance tile
          if (curTool.activeTool === 'place_item' && curTool.selectedItemId) {
            const spec = OFFICE_ITEMS_BY_ID[curTool.selectedItemId];
            if (spec) {
              const fp = getEffectiveFootprint(spec.id, curTool.previewRotationDeg);
              const anchor = computePlacementAnchorForCursor(
                curHoverFloat.gx,
                curHoverFloat.gy,
                fp.width,
                fp.height
              );
              const cacheKey = `${anchor.x},${anchor.y},${spec.id},${curTool.previewRotationDeg},${curMoney},${curOffice.structureVersion}`;
              let check: ReturnType<typeof validateObjectPlacement>;
              if (placementCacheRef.current?.key === cacheKey) {
                check = placementCacheRef.current.result;
              } else {
                check = validateObjectPlacement(curOffice, {
                  itemId: spec.id,
                  gridX: anchor.x,
                  gridY: anchor.y,
                  rotationDeg: curTool.previewRotationDeg,
                  money: curMoney,
                });
                placementCacheRef.current = { key: cacheKey, result: check };
              }

              const pt = gridToScreen(
                anchor.x + fp.width * 0.5,
                anchor.y + fp.height * 0.5,
                originX,
                originY,
                zoom
              );
              debugTelemetryRef.current = {
                anchorX: anchor.x,
                anchorY: anchor.y,
                previewScreenX: pt.sx,
                previewScreenY: pt.sy,
              };

              ctx.save();
              pathIsoDiamond(
                ctx,
                anchor.x,
                anchor.y,
                fp.width,
                fp.height,
                originX,
                originY,
                zoom
              );
              ctx.fillStyle = check.ok
                ? 'rgba(16, 185, 129, 0.25)'
                : 'rgba(239, 68, 68, 0.28)';
              ctx.fill();
              ctx.strokeStyle = check.ok ? '#059669' : '#dc2626';
              ctx.lineWidth = 2 * zoom;
              ctx.stroke();

              // White access-clearance indicator tile
              if (spec.requiresAccessTile || spec.isDeskSurface || spec.isCompleteWorkstation) {
                const offset = getItemFrontOffset(spec.id, curTool.previewRotationDeg);
                const ax = anchor.x + offset.dx;
                const ay = anchor.y + offset.dy;
                pathIsoDiamond(ctx, ax, ay, 1, 1, originX, originY, zoom);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
                ctx.setLineDash([4 * zoom, 3 * zoom]);
                ctx.lineWidth = 1.6 * zoom;
                ctx.stroke();
                ctx.setLineDash([]);
              }

              let liftPx = 0;
              if (spec.placementLayer === 'desk_top') {
                const sup = findSupportingFloorItem(
                  curOffice.placedObjects,
                  anchor.x,
                  anchor.y
                );
                liftPx =
                  computeObjectRenderSort(
                    {
                      itemId: spec.id,
                      gridX: anchor.x,
                      gridY: anchor.y,
                      width: fp.width,
                      height: fp.height,
                      placementLayer: spec.placementLayer,
                    },
                    sup
                  ).surfaceLiftPx ?? 0;
              }
              const drawY = spec.placementLayer === 'desk_top' ? pt.sy - liftPx * zoom : pt.sy;
              drawIsoOfficeObject(
                ctx,
                spec.id,
                pt.sx,
                pt.sy,
                zoom,
                curTool.previewRotationDeg,
                tSec,
                '#0f766e',
                check.ok ? 'valid' : 'invalid',
                liftPx
              );

              const hint = check.ok
                ? `${curIsVi ? spec.nameVi : spec.nameEn} • $${spec.cost} (R)`
                : check.error;
              ctx.font = 'bold 11px sans-serif';
              const tw = ctx.measureText(hint).width + 16;
              ctx.fillStyle = check.ok ? 'rgba(15, 23, 42, 0.86)' : 'rgba(153, 27, 27, 0.9)';
              ctx.beginPath();
              ctx.roundRect(pt.sx - tw * 0.5, drawY - 46 * zoom, tw, 20, 5);
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.textAlign = 'center';
              ctx.fillText(hint, pt.sx, drawY - 46 * zoom + 14);
              ctx.restore();
            }
          }

          // 5c. Template bounding box preview (centered under cursor)
          if (curTool.activeTool === 'apply_template' && curTool.selectedTemplateId) {
            const tpl = OFFICE_TEMPLATES_BY_ID[curTool.selectedTemplateId];
            if (tpl) {
              const anchor = computePlacementAnchorForCursor(
                curHoverFloat.gx,
                curHoverFloat.gy,
                tpl.width,
                tpl.height
              );
              const check = validateRoomRect(
                curOffice,
                { x: anchor.x, y: anchor.y, width: tpl.width, height: tpl.height },
                { money: curMoney }
              );
              const pt = gridToScreen(
                anchor.x + tpl.width * 0.5,
                anchor.y + tpl.height * 0.5,
                originX,
                originY,
                zoom
              );
              debugTelemetryRef.current = {
                anchorX: anchor.x,
                anchorY: anchor.y,
                previewScreenX: pt.sx,
                previewScreenY: pt.sy,
              };
              ctx.save();
              pathIsoDiamond(
                ctx,
                anchor.x,
                anchor.y,
                tpl.width,
                tpl.height,
                originX,
                originY,
                zoom
              );
              ctx.fillStyle = check.ok
                ? 'rgba(14, 165, 233, 0.25)'
                : 'rgba(239, 68, 68, 0.25)';
              ctx.fill();
              ctx.strokeStyle = check.ok ? '#0284c7' : '#dc2626';
              ctx.lineWidth = 2.2 * zoom;
              ctx.stroke();

              const label = `${curIsVi ? tpl.nameVi : tpl.nameEn} (${tpl.width}×${tpl.height})`;
              ctx.font = 'bold 11px sans-serif';
              const tw = ctx.measureText(label).width + 16;
              ctx.fillStyle = check.ok ? 'rgba(12, 74, 110, 0.9)' : 'rgba(127, 29, 29, 0.9)';
              ctx.beginPath();
              ctx.roundRect(pt.sx - tw * 0.5, pt.sy - 14, tw, 22, 6);
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.textAlign = 'center';
              ctx.fillText(label, pt.sx, pt.sy + 1);
              ctx.restore();
            }
          }
        }
      }

      // 6. Clean Architectural Room Labels (using pre-memoized readiness map)
      for (const room of curOffice.rooms) {
        const apexPt = gridToScreen(
          room.x,
          room.y,
          originX,
          originY,
          zoom
        );
        const anchorPt = gridToScreen(
          room.x + Math.min(2.2, room.width * 0.4),
          room.y,
          originX,
          originY,
          zoom
        );
        const dept = DEPARTMENT_REQUIREMENTS_BY_ID[room.departmentId];
        const title =
          room.customName ||
          (curIsVi ? dept?.nameVi : dept?.nameEn) ||
          room.departmentId;
        const readiness = curReadinessMap.get(room.id) ?? evaluateRoomReadiness(curOffice, room);
        const badgeText = `${title} • ${readiness.usableWorkstations}`;
        ctx.save();
        ctx.font = `600 ${Math.max(9, Math.round(10 * Math.min(1.15, zoom)))}px sans-serif`;
        const tw = ctx.measureText(badgeText).width + 18;
        const px = anchorPt.sx - tw * 0.5;
        const py = apexPt.sy - 64 * zoom;

        ctx.fillStyle =
          curOffice.selectedRoomId === room.id
            ? 'rgba(15, 23, 42, 0.92)'
            : 'rgba(255, 255, 255, 0.88)';
        ctx.strokeStyle = readiness.hasAccessibleEntrance
          ? room.accentColor
          : '#dc2626';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(px, py, tw, 20, 10);
        ctx.fill();
        ctx.stroke();

        // Status dot
        ctx.fillStyle = !readiness.hasAccessibleEntrance
          ? '#ef4444'
          : readiness.requirementsSatisfied
          ? '#10b981'
          : '#f59e0b';
        ctx.beginPath();
        ctx.arc(px + 9, py + 10, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = curOffice.selectedRoomId === room.id ? '#f8fafc' : '#0f172a';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, px + 15, py + 10.5);
        ctx.restore();
      }

      // 7. Optional Developer Urban Spatial / World-Elevation Debug Overlays (strictly off in normal gameplay)
      if (curUrbanDebug === 'elevation') {
        drawWorldElevationDebugOverlay({
          ctx,
          viewportW: w,
          viewportH: h,
          gridW,
          gridH,
          originX,
          originY,
          zoom,
        });
      } else if (curUrbanDebug === 'spatial_topdown') {
        drawUrbanSpatialTopDownDebugOverlay({
          ctx,
          viewportW: w,
          viewportH: h,
          gridW,
          gridH,
          rooms: curOffice.rooms,
          placedObjects: curOffice.placedObjects.map((o) => ({
            gridX: o.gridX,
            gridY: o.gridY,
            width: o.width,
            height: o.height,
            blocksMovement: o.placementLayer === 'floor',
          })),
        });
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [modalOpen, computeOrigin]);

  const toCanvasLocalCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    viewportRef.current = { width: rect.width, height: rect.height, left: rect.left, top: rect.top };
    return {
      lx: e.clientX - rect.left,
      ly: e.clientY - rect.top,
      w: rect.width,
      h: rect.height,
    };
  };

  const findEmployeeAt = (tx: number, ty: number): VirtualOfficeEmployee | null => {
    for (const emp of workforce.employees) {
      const anim = botAnimsRef.current.get(emp.id);
      const gx = Math.round(anim ? anim.gx : emp.targetTileX);
      const gy = Math.round(anim ? anim.gy : emp.targetTileY);
      if (Math.abs(gx - tx) <= 0 && Math.abs(gy - ty) <= 0) {
        return emp;
      }
    }
    return null;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const vp = viewportRef.current;
    const lx = e.clientX - vp.left;
    const ly = e.clientY - vp.top;
    pointerRef.current.lx = lx;
    pointerRef.current.ly = ly;
    pointerRef.current.inside = true;

    if (dragPanRef.current.active) {
      const dx = e.clientX - dragPanRef.current.startX;
      const dy = e.clientY - dragPanRef.current.startY;
      if (Math.hypot(dx, dy) > 4) {
        dragPanRef.current.moved = true;
      }
      const nextPanX = dragPanRef.current.basePanX + dx;
      const nextPanY = dragPanRef.current.basePanY + dy;
      cameraRef.current.panX = nextPanX;
      cameraRef.current.panY = nextPanY;
      cameraTargetRef.current.panX = nextPanX;
      cameraTargetRef.current.panY = nextPanY;
      cameraTargetRef.current.anchorGX = null;
      cameraTargetRef.current.anchorGY = null;
      return;
    }

    const cam = cameraRef.current;
    const { originX, originY } = computeOrigin(vp.width, vp.height, cam);
    const f = screenToGridFloat(lx, ly, originX, originY, cam.zoom);
    const tx = Math.floor(f.gx);
    const ty = Math.floor(f.gy);
    const gridW = office.gridWidth || VIRTUAL_OFFICE_GRID_WIDTH;
    const gridH = office.gridHeight || VIRTUAL_OFFICE_GRID_HEIGHT;
    if (tx >= 0 && ty >= 0 && tx < gridW && ty < gridH) {
      hoverFloatRef.current = f;
      hoverTileRef.current = { x: tx, y: ty };
      hoverEdgeRef.current = screenToWallEdge(lx, ly, originX, originY, cam.zoom);
    } else {
      hoverFloatRef.current = null;
      hoverTileRef.current = null;
      hoverEdgeRef.current = null;
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = toCanvasLocalCoords(e);
    if (!coords) return;
    const cam = cameraRef.current;
    const { originX, originY } = computeOrigin(coords.w, coords.h, cam);
    const tile = screenToGridTile(coords.lx, coords.ly, originX, originY, cam.zoom);

    // Middle/right button or non-build/inspect mode starts pan drag
    if (
      e.button === 1 ||
      e.button === 2 ||
      !toolState.buildMode ||
      toolState.activeTool === null ||
      toolState.activeTool === 'inspect_move'
    ) {
      dragPanRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        basePanX: cam.panX,
        basePanY: cam.panY,
        moved: false,
      };
      return;
    }

    if (toolState.activeTool === 'room' && e.button === 0) {
      dragRoomStartRef.current = tile;
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const wasPanDrag = dragPanRef.current.active && dragPanRef.current.moved;
    dragPanRef.current.active = false;
    dragPanRef.current.moved = false;

    const coords = toCanvasLocalCoords(e);
    if (!coords) return;
    const cam = cameraRef.current;
    const { originX, originY } = computeOrigin(coords.w, coords.h, cam);
    const f = screenToGridFloat(coords.lx, coords.ly, originX, originY, cam.zoom);
    const tile = { x: Math.floor(f.gx), y: Math.floor(f.gy) };
    const edge = screenToWallEdge(coords.lx, coords.ly, originX, originY, cam.zoom);

    // Phase 5.2: Right-click context menu on placed objects (cancels relocation if active)
    if (e.button === 2) {
      if (wasPanDrag) return;
      if (relocatingObjectId) {
        setRelocatingObjectId(null);
        return;
      }
      const hitObj = findTopObjectAt(office, tile.x, tile.y);
      if (hitObj) {
        const clampedX = Math.min(window.innerWidth - 235, Math.max(12, e.clientX));
        const clampedY = Math.min(window.innerHeight - 210, Math.max(12, e.clientY));
        setContextMenu({
          objectId: hitObj.instanceId,
          x: clampedX,
          y: clampedY,
          confirmSell: false,
        });
      } else {
        setContextMenu(null);
      }
      return;
    }

    if (wasPanDrag || e.button !== 0) return;
    if (contextMenu) {
      setContextMenu(null);
    }

    // Active relocation from right-click context menu (centered anchor matching preview)
    if (relocatingObjectId) {
      const moveObj = office.placedObjects.find((o) => o.instanceId === relocatingObjectId);
      const fp = moveObj
        ? getEffectiveFootprint(moveObj.itemId, moveObj.rotationDeg)
        : { width: 1, height: 1 };
      const anchor = computePlacementAnchorForCursor(f.gx, f.gy, fp.width, fp.height);
      onMoveObject(relocatingObjectId, { gridX: anchor.x, gridY: anchor.y });
      setRelocatingObjectId(null);
      onSelectObject(null);
      return;
    }

    // Non-build mode or inspect/move click handling
    if (
      !toolState.buildMode ||
      toolState.activeTool === null ||
      toolState.activeTool === 'inspect_move'
    ) {
      // If inspecting/moving and an object is already selected, clicking another valid tile moves it (centered anchor)
      if (toolState.buildMode && toolState.activeTool === 'inspect_move' && toolState.selectedObjectId) {
        const hitSame = findTopObjectAt(office, tile.x, tile.y);
        if (!hitSame || hitSame.instanceId !== toolState.selectedObjectId) {
          const moveObj = office.placedObjects.find(
            (o) => o.instanceId === toolState.selectedObjectId
          );
          const fp = moveObj
            ? getEffectiveFootprint(moveObj.itemId, moveObj.rotationDeg)
            : { width: 1, height: 1 };
          const anchor = computePlacementAnchorForCursor(f.gx, f.gy, fp.width, fp.height);
          onMoveObject(toolState.selectedObjectId, {
            gridX: anchor.x,
            gridY: anchor.y,
          });
          onSelectObject(null);
          return;
        }
      }

      const bot = findEmployeeAt(tile.x, tile.y);
      if (bot) {
        onSelectAgent(bot.agentKey);
        onSelectObject(null);
        return;
      }

      if (toolState.buildMode && toolState.activeTool === 'inspect_move') {
        const obj = findTopObjectAt(office, tile.x, tile.y);
        if (obj) {
          onSelectObject(obj.instanceId);
          onSelectAgent(null);
          return;
        }
      }

      const room = getRoomAt(office, tile.x, tile.y);
      onSelectObject(null);
      onSelectAgent(null);
      onSelectRoom(room ? room.id : null);
      return;
    }

    const tool: ActiveBuildTool = toolState.activeTool;

    if (tool === 'room' && dragRoomStartRef.current) {
      const start = dragRoomStartRef.current;
      const sx = Math.min(start.x, tile.x);
      const sy = Math.min(start.y, tile.y);
      const sw = Math.abs(tile.x - start.x) + 1;
      const sh = Math.abs(tile.y - start.y) + 1;
      dragRoomStartRef.current = null;
      onCreateRoom({ x: sx, y: sy, width: sw, height: sh });
      return;
    }

    if (tool === 'walls' || tool === 'doors' || tool === 'windows') {
      const desiredKind: WallEdgeKind =
        tool === 'doors' ? 'door' : tool === 'windows' ? 'window' : 'wall';
      const curEdgeKind =
        office.wallEdges[makeWallEdgeKey(edge.orientation, edge.x, edge.y)];
      const nextKind: WallEdgeKind =
        curEdgeKind === desiredKind ? 'open' : desiredKind;
      onToggleWallEdge(edge, nextKind);
      return;
    }

    if (tool === 'flooring') {
      const room = getRoomAt(office, tile.x, tile.y);
      if (room) {
        onPaintRoomFloor(room.id);
      }
      return;
    }

    if (tool === 'place_item' && toolState.selectedItemId) {
      const fp = getEffectiveFootprint(toolState.selectedItemId, toolState.previewRotationDeg);
      const anchor = computePlacementAnchorForCursor(f.gx, f.gy, fp.width, fp.height);
      onPlaceObject({
        itemId: toolState.selectedItemId,
        gridX: anchor.x,
        gridY: anchor.y,
        rotationDeg: toolState.previewRotationDeg,
      });
      return;
    }

    if (tool === 'apply_template' && toolState.selectedTemplateId) {
      const tpl = OFFICE_TEMPLATES_BY_ID[toolState.selectedTemplateId];
      const anchor = tpl
        ? computePlacementAnchorForCursor(f.gx, f.gy, tpl.width, tpl.height)
        : tile;
      onApplyTemplate({
        templateId: toolState.selectedTemplateId,
        x: anchor.x,
        y: anchor.y,
      });
      return;
    }

    if (tool === 'demolish') {
      const obj = findTopObjectAt(office, tile.x, tile.y);
      if (obj) {
        onRemoveObject(obj.instanceId);
        return;
      }
      const ek = makeWallEdgeKey(edge.orientation, edge.x, edge.y);
      if (office.wallEdges[ek] && office.wallEdges[ek] !== 'open') {
        onToggleWallEdge(edge, 'open');
        return;
      }
      const room = getRoomAt(office, tile.x, tile.y);
      if (room) {
        onDemolishRoom(room.id);
      }
    }
  };

  const selectedAgent = useMemo(
    () =>
      toolState.selectedAgentKey
        ? workforce.employees.find((e) => e.agentKey === toolState.selectedAgentKey) ??
          null
        : null,
    [toolState.selectedAgentKey, workforce.employees]
  );

  const selectedObject = useMemo(
    () =>
      toolState.selectedObjectId
        ? office.placedObjects.find(
            (o) => o.instanceId === toolState.selectedObjectId
          ) ?? null
        : null,
    [toolState.selectedObjectId, office.placedObjects]
  );

  const contextObject = useMemo(
    () =>
      contextMenu
        ? office.placedObjects.find((o) => o.instanceId === contextMenu.objectId) ?? null
        : null,
    [contextMenu, office.placedObjects]
  );

  const relocatingObject = useMemo(
    () =>
      relocatingObjectId
        ? office.placedObjects.find((o) => o.instanceId === relocatingObjectId) ?? null
        : null,
    [relocatingObjectId, office.placedObjects]
  );

  const activeEdgeCostHint = useMemo(() => {
    if (!toolState.buildMode) return null;
    if (toolState.activeTool === 'walls') return formatCurrency(WALL_SEGMENT_COST, language);
    if (toolState.activeTool === 'doors') return formatCurrency(DOOR_SEGMENT_COST, language);
    if (toolState.activeTool === 'windows') return formatCurrency(WINDOW_SEGMENT_COST, language);
    if (toolState.activeTool === 'flooring')
      return `${formatCurrency(FLOOR_REPAINT_PER_TILE_COST, language)}/${isVi ? 'ô' : 'tile'}`;
    return null;
  }, [toolState.buildMode, toolState.activeTool, language, isVi]);

  return (
    <div
      ref={containerRef}
      data-testid="virtual-office-25d-stage"
      className="office25d-stage"
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        data-testid="virtual-office-25d-canvas"
        className="office25d-canvas"
        style={{
          cursor:
            relocatingObjectId ||
            (toolState.buildMode &&
              toolState.activeTool &&
              toolState.activeTool !== 'inspect_move')
              ? 'crosshair'
              : 'grab',
        }}
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          pointerRef.current.inside = false;
          hoverFloatRef.current = null;
          hoverTileRef.current = null;
          hoverEdgeRef.current = null;
          dragPanRef.current.active = false;
        }}
      />

      {/* Camera Zoom & Reset HUD */}
      <div className="office25d-zoom-hud" style={{ left: toolState.buildMode ? 396 : 16 }}>
        <button
          type="button"
          onClick={() => {
            const vp = viewportRef.current;
            cameraTargetRef.current = accumulateWheelZoom({
              widthPx: vp.width,
              heightPx: vp.height,
              centerGX: 16,
              centerGY: 15.5,
              yBiasPx: 16,
              pointerX: vp.width * 0.5,
              pointerY: vp.height * 0.5,
              currentCam: cameraRef.current,
              target: cameraTargetRef.current,
              deltaY: 140,
              deltaMode: 0,
              minZoom: 0.24,
              maxZoom: 2.2,
              zoomToCursor: false,
            });
          }}
          className="office-action-btn"
          style={{ padding: '2px 7px' }}
          title={isVi ? 'Thu nhỏ' : 'Zoom Out'}
        >
          -
        </button>
        <button
          ref={zoomLabelRef}
          type="button"
          onClick={() => {
            cameraTargetRef.current = {
              panX: 0,
              panY: 0,
              zoom: 0.62,
              anchorGX: null,
              anchorGY: null,
              pointerX: 0,
              pointerY: 0,
              zoomVelocity: 0,
              zoomToCursor: zoomToCursorRef.current,
            };
          }}
          className="office-action-btn"
          style={{ padding: '2px 7px' }}
          title={isVi ? 'Đặt lại góc nhìn' : 'Reset Camera'}
        >
          {Math.round(cameraRef.current.zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => {
            const vp = viewportRef.current;
            cameraTargetRef.current = accumulateWheelZoom({
              widthPx: vp.width,
              heightPx: vp.height,
              centerGX: 16,
              centerGY: 15.5,
              yBiasPx: 16,
              pointerX: vp.width * 0.5,
              pointerY: vp.height * 0.5,
              currentCam: cameraRef.current,
              target: cameraTargetRef.current,
              deltaY: -140,
              deltaMode: 0,
              minZoom: 0.24,
              maxZoom: 2.2,
              zoomToCursor: false,
            });
          }}
          className="office-action-btn"
          style={{ padding: '2px 7px' }}
          title={isVi ? 'Phóng to' : 'Zoom In'}
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setZoomToCursor((v) => !v)}
          className="office-action-btn"
          style={{
            padding: '2px 6px',
            opacity: zoomToCursor ? 1 : 0.65,
            borderColor: zoomToCursor ? 'var(--teal-dark)' : undefined,
          }}
          title={
            isVi
              ? zoomToCursor
                ? 'Thu phóng theo con trỏ (Bật)'
                : 'Thu phóng vào tâm (Theo con trỏ: Tắt)'
              : zoomToCursor
              ? 'Zoom to Cursor (Enabled)'
              : 'Center Zoom (Zoom to Cursor: Off)'
          }
        >
          {zoomToCursor ? '🎯' : '⌖'}
        </button>
      </div>

      {/* Relocation Banner (Phase 5.2) */}
      {relocatingObject && (
        <div className="office25d-object-bar" data-testid="relocate-mode-banner">
          <span style={{ fontWeight: 800, color: '#2CEAA3' }}>
            ↔ {isVi ? 'Đang di chuyển:' : 'Moving:'}{' '}
            {isVi
              ? OFFICE_ITEMS_BY_ID[relocatingObject.itemId]?.nameVi
              : OFFICE_ITEMS_BY_ID[relocatingObject.itemId]?.nameEn}
          </span>
          <span style={{ fontSize: 11, color: '#CBD5E1' }}>
            {isVi
              ? 'Nhấn chuột trái vào vị trí mới • Esc / Chuột phải để hủy'
              : 'Left-click new tile to place • Esc / Right-click to cancel'}
          </span>
          <button
            type="button"
            className="btn-secondary btn-xs"
            onClick={() => setRelocatingObjectId(null)}
          >
            {isVi ? 'Hủy' : 'Cancel'}
          </button>
        </div>
      )}

      {/* Right-Click Object Context Menu (Phase 5.2) */}
      {contextMenu && contextObject && (
        <div
          className="office-context-menu"
          data-testid="office-object-context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="office-context-menu-head">
            <div style={{ fontSize: 12.5, fontWeight: 800, color: '#F8FAFC' }}>
              {isVi
                ? OFFICE_ITEMS_BY_ID[contextObject.itemId]?.nameVi ?? contextObject.itemId
                : OFFICE_ITEMS_BY_ID[contextObject.itemId]?.nameEn ?? contextObject.itemId}
            </div>
            <div style={{ fontSize: 10.5, color: '#94A3B8' }}>
              ({contextObject.gridX}, {contextObject.gridY}) • {contextObject.width}×{contextObject.height}
            </div>
          </div>

          <button
            type="button"
            className="office-context-menu-btn"
            data-testid="ctx-move-object"
            onClick={() => {
              setRelocatingObjectId(contextObject.instanceId);
              setContextMenu(null);
            }}
          >
            <span>↔ {isVi ? 'Di chuyển (Move)' : 'Move / Relocate'}</span>
          </button>

          <button
            type="button"
            className="office-context-menu-btn"
            data-testid="ctx-rotate-object"
            onClick={() => {
              onMoveObject(contextObject.instanceId, {
                rotationDeg: ((contextObject.rotationDeg + 90) % 360) as 0 | 90 | 180 | 270,
              });
              setContextMenu(null);
            }}
          >
            <span>↻ {isVi ? 'Xoay 90°' : 'Rotate 90°'}</span>
          </button>

          <button
            type="button"
            className="office-context-menu-btn"
            data-testid="ctx-inspect-object"
            onClick={() => {
              onSelectObject(contextObject.instanceId);
              setContextMenu(null);
            }}
          >
            <span>🔍 {isVi ? 'Xem chi tiết' : 'Inspect'}</span>
          </button>

          {!contextMenu.confirmSell ? (
            <button
              type="button"
              className="office-context-menu-btn danger"
              data-testid="ctx-sell-object"
              onClick={() => setContextMenu({ ...contextMenu, confirmSell: true })}
            >
              <span>🗑️ {isVi ? 'Bán vật phẩm' : 'Sell Item'}</span>
              <span className="mono" style={{ fontSize: 11, color: '#2CEAA3' }}>
                +{formatCurrency(Math.round((OFFICE_ITEMS_BY_ID[contextObject.itemId]?.cost ?? 0) * 0.7), language)}
              </span>
            </button>
          ) : (
            <div
              style={{
                padding: '6px 8px',
                borderRadius: 8,
                background: 'rgba(244, 63, 94, 0.16)',
                border: '1px solid #F43F5E',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, color: '#FDA4AF' }}>
                {isVi
                  ? `Xác nhận bán (+${formatCurrency(Math.round((OFFICE_ITEMS_BY_ID[contextObject.itemId]?.cost ?? 0) * 0.7), language)})?`
                  : `Confirm sell (+${formatCurrency(Math.round((OFFICE_ITEMS_BY_ID[contextObject.itemId]?.cost ?? 0) * 0.7), language)})?`}
              </span>
              <div style={{ display: 'flex', gap: 5 }}>
                <button
                  type="button"
                  className="btn-danger-outline btn-xs"
                  style={{ flex: 1 }}
                  data-testid="ctx-confirm-sell-object"
                  onClick={() => {
                    onRemoveObject(contextObject.instanceId);
                    onSelectObject(null);
                    setContextMenu(null);
                  }}
                >
                  {isVi ? 'Bán ngay' : 'Confirm Sell'}
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-xs"
                  onClick={() => setContextMenu(null)}
                >
                  {isVi ? 'Hủy' : 'Cancel'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Selected Object Inline Quick Bar (shown only outside Build Mode; Build Mode uses the Right Contextual Inspector) */}
      {selectedObject && !relocatingObject && !toolState.buildMode && (
        <div className="office25d-object-bar">
          <span style={{ fontWeight: 700, color: '#F8FAFC' }}>
            {isVi
              ? OFFICE_ITEMS_BY_ID[selectedObject.itemId]?.nameVi
              : OFFICE_ITEMS_BY_ID[selectedObject.itemId]?.nameEn}
          </span>
          <span style={{ fontSize: 11, color: '#94A3B8' }}>
            {isVi ? 'Nhấn ô khác để dời' : 'Click another tile to move'}
          </span>
          <button
            type="button"
            onClick={() =>
              onMoveObject(selectedObject.instanceId, {
                rotationDeg: ((selectedObject.rotationDeg + 90) % 360) as
                  | 0
                  | 90
                  | 180
                  | 270,
              })
            }
            className="btn-secondary btn-xs"
          >
            {isVi ? 'Xoay (R)' : 'Rotate (R)'}
          </button>
          <button
            type="button"
            onClick={() => {
              onRemoveObject(selectedObject.instanceId);
              onSelectObject(null);
            }}
            className="btn-danger-outline btn-xs"
          >
            {isVi ? 'Bán/Xóa' : 'Sell/Remove'}
          </button>
          <button
            type="button"
            onClick={() => onSelectObject(null)}
            className="btn-secondary btn-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Selected Robot Employee Card */}
      {selectedAgent && (
        <div
          data-testid="selected-agent-card"
          className="office25d-agent-card"
          style={{ top: 152, left: toolState.buildMode ? 390 : 16 }}
        >
          <div className="office-inspector-head" style={{ paddingBottom: 6 }}>
            <div>
              <div style={{ fontWeight: 800, color: '#F8FAFC', fontSize: 13 }}>
                {selectedAgent.name}
              </div>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#4ADE80' }}>
                {selectedAgent.roleLabel}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectAgent(null)}
              className="office-action-btn"
            >
              ✕
            </button>
          </div>
          <div className="office-inspector-box" style={{ marginTop: 6 }}>
            <div style={{ fontWeight: 700, fontSize: 11, color: '#F8FAFC' }}>
              {isVi ? 'Nhiệm vụ hiện tại:' : 'Current Task:'}
            </div>
            <div style={{ fontSize: 11, color: '#CBD5E1' }}>
              {selectedAgent.taskLabel}
            </div>
            <div className="office-inspector-row" style={{ marginTop: 4, color: '#CBD5E1' }}>
              <span>
                {isVi ? 'Trạng thái:' : 'Status:'}{' '}
                <strong style={{ textTransform: 'uppercase', color: '#F8FAFC' }}>
                  {selectedAgent.status}
                </strong>
              </span>
              <span>
                {selectedAgent.assignedWorkstationId
                  ? isVi
                    ? 'Có bàn làm việc'
                    : 'Station Assigned'
                  : isVi
                  ? 'Thiếu bàn làm việc!'
                  : 'Needs Workstation!'}
              </span>
            </div>
          </div>
          <div style={{ marginTop: 8 }}>
            <div className="office-inspector-label" style={{ marginBottom: 4 }}>
              {isVi ? 'Phân công phòng ưu tiên' : 'Preferred Room Override'}
            </div>
            <select
              value={office.manualAgentAssignments[selectedAgent.agentKey] ?? ''}
              onChange={(e) =>
                onAssignAgentRoom(
                  selectedAgent.agentKey,
                  e.target.value ? e.target.value : null
                )
              }
              className="office-inspector-select"
            >
              <option value="">
                {isVi ? 'Tự động theo bộ phận' : 'Auto by Department'}
              </option>
              {office.rooms.map((r) => {
                const d = DEPARTMENT_REQUIREMENTS_BY_ID[r.departmentId];
                return (
                  <option key={r.id} value={r.id}>
                    {r.customName || (isVi ? d?.nameVi : d?.nameEn) || r.departmentId}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      )}

      {/* Subtle Active Tool Cost Hint Pill */}
      {toolState.buildMode && toolState.activeTool && activeEdgeCostHint && (
        <div className="office25d-cost-pill">
          {toolState.activeTool.toUpperCase()} • {activeEdgeCostHint}
        </div>
      )}
    </div>
  );
};
