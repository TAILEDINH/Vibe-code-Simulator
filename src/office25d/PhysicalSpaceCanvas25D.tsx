import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getWorldStageSpec } from '../data/worldProgression';
import { OFFICE_ITEMS_BY_ID } from '../core/office/officeCatalog';
import {
  FloorMaterialStyle,
  FreeformRoom,
  PlacedOfficeObject,
  RoomFunctionType,
  VirtualOfficeState,
  WallEdgeKind,
  WallMaterialStyle,
  getItemFacingRotation,
  getItemFrontOffset,
  getOppositeRotation,
  makeWallEdgeKey,
} from '../core/office/officeTypes';
import { getCachedRoomAudit } from '../core/office/semanticRoomEngine';
import { ISO_TILE_H, ISO_TILE_W, gridToScreen, pathIsoDiamond, screenToGridTile } from './isoMath';
import { StudioSceneState, StudioZoneKey } from './physicalTypes';
import {
  PhysicalOutdoorDebugMode,
  drawPhysicalGroundingCollisionDebugOverlay,
  drawPhysicalSpatialZonesDebugOverlay,
  drawRoomDebugOverlay,
} from './roomDebugOverlay';
import {
  DepthSortableObject,
  computeObjectRenderSort,
  drawIsoFloorTile,
  drawIsoFounder,
  drawIsoOfficeObject,
  drawIsoWallEdge,
  findSupportingFloorItem,
} from './spriteAtlas';
import { gameClockScheduler } from '../core/clock';
import {
  getAmbientPopulationForDensity,
  getAppSettings,
} from '../core/settings/appSettings';
import {
  type CharacterFacing4,
  type FounderAnimMode,
  velocityToFacing4,
} from './characterRenderer';
import {
  PHYSICAL_BAY_NOOK_START_Y,
  drawPhysicalApartmentCutawayMap,
  drawPhysicalApartmentForegroundCutaway,
  drawPhysicalElevatedSkyContext,
  drawPhysicalInteriorArchitecturalDetails,
  drawPhysicalNeighborhoodForeground,
  drawWindowDaylightBeams,
} from './physicalApartmentMap';
import { getPhysicalNeighborhoodLayout } from './physicalNeighborhoodLayout';
import {
  computeOutdoorWorkVisualState,
  getOrCreatePhysicalAmbientSim,
} from './physicalAmbientSim';
import { audioManager } from '../core/audio/audioManager';

export interface PhysicalSpaceCanvas25DProps {
  sceneState: StudioSceneState;
  locale: 'en' | 'vi';
  modalOpen: boolean;
  debugOverlay?: boolean;
  outdoorDebugMode?: PhysicalOutdoorDebugMode;
  onHoverZone: (zone: StudioZoneKey | null) => void;
  onSelectZone: (zone: StudioZoneKey) => void;
}

interface PhysicalProp {
  itemId: string;
  gx: number;
  gy: number;
  w: number;
  h: number;
  rot: 0 | 90 | 180 | 270;
  layer: 'rug' | 'floor' | 'desk_top' | 'wall';
  zone?: StudioZoneKey;
}

export interface PhysicalStageLayout {
  roomW: number;
  roomH: number;
  roomFunction: RoomFunctionType;
  floorStyle: FloorMaterialStyle;
  wallStyle: WallMaterialStyle;
  accentHex: string;
  founderVariant: 'founder_casual' | 'founder_suit';
  founderIdleTile: { x: number; y: number };
  founderDeskTile: { x: number; y: number };
  founderStudyTile: { x: number; y: number };
  props: PhysicalProp[];
  windowsNorth: number[];
  windowsWest: number[];
  doorSouthX: number;
}

export function buildPhysicalStageLayout(
  stageIdx: number,
  sceneState: StudioSceneState
): PhysicalStageLayout {
  const owned = new Set(sceneState.ownedUpgrades);
  const hasProducts = sceneState.publishedCount > 0;

  // Stage 0: Coherent Tiny Rented Room (6x5)
  // Zones: NW Study/Work Desk under Window H(1,0) | West Storage Wall | NE Sleeping Zone | Center Rug & Circulation
  if (stageIdx === 0) {
    const props: PhysicalProp[] = [
      // Center area rug uniting desk, shelf, and sleeping zones
      { itemId: 'phys_rug_round', gx: 2, gy: 2, w: 2, h: 2, rot: 0, layer: 'rug' },
      // 1. Work Zone (NW under window H(1,0)): desk faces SW (+Y), PC + KB/Mouse face SW, chair faces NE (270)
      { itemId: 'desk_simple', gx: 1, gy: 0, w: 1, h: 1, rot: 90, layer: 'floor', zone: 'computer' },
      {
        itemId: owned.has('dual_monitors') ? 'monitor_dual' : 'pc_desktop',
        gx: 1,
        gy: 0,
        w: 1,
        h: 1,
        rot: 90,
        layer: 'desk_top',
        zone: 'computer',
      },
      { itemId: 'chair_ergonomic', gx: 1, gy: 1, w: 1, h: 1, rot: 270, layer: 'floor', zone: 'computer' },
      // 2. Storage & Study Zone (West solid wall x=0, open toward +X interior)
      { itemId: 'phys_wardrobe', gx: 0, gy: 1, w: 1, h: 1, rot: 0, layer: 'floor' },
      { itemId: 'bookshelf_oak', gx: 0, gy: 2, w: 1, h: 1, rot: 0, layer: 'floor', zone: 'academy' },
      { itemId: 'desk_books', gx: 0, gy: 2, w: 1, h: 1, rot: 0, layer: 'desk_top', zone: 'academy' },
      { itemId: 'wall_art_frame', gx: 2, gy: 0, w: 1, h: 1, rot: 90, layer: 'wall', zone: 'notice_board' },
      // 3. Sleeping Zone (NE corner): bedside nightstand + warm lamp + single bed headboard flush on North wall
      { itemId: 'phys_nightstand', gx: 4, gy: 0, w: 1, h: 1, rot: 90, layer: 'floor' },
      { itemId: 'desk_lamp_kit', gx: 4, gy: 0, w: 1, h: 1, rot: 90, layer: 'desk_top' },
      { itemId: 'phys_bed_single', gx: 5, gy: 0, w: 1, h: 2, rot: 90, layer: 'floor', zone: 'bed' },
      // 4. Intentional corner plant accent in NW corner beside desk & wardrobe (clear of walkways/door)
      { itemId: 'plant_small', gx: 0, gy: 0, w: 1, h: 1, rot: 0, layer: 'floor' },
    ];
    if (hasProducts) {
      props.push({ itemId: 'phys_box_open', gx: 0, gy: 3, w: 1, h: 1, rot: 0, layer: 'floor', zone: 'products' });
    }
    return {
      roomW: 6,
      roomH: 5,
      roomFunction: 'tiny_rented_bedroom',
      floorStyle: 'warm_oak',
      wallStyle: 'warm_plaster',
      accentHex: '#758a85',
      founderVariant: 'founder_casual',
      founderIdleTile: { x: 2, y: 3 },
      founderDeskTile: { x: 1, y: 1 },
      founderStudyTile: { x: 1, y: 2 },
      props,
      windowsNorth: [1],
      windowsWest: [],
      doorSouthX: 2,
    };
  }

  // Stage 1-2: Personal Home Office / Indie Apartment Studio (8x6)
  // Zones: NW Desk + Chair | West Bookshelf | North Sprint Board | NE Double Bed + Nightstand | SW Lounge Sofa -> Coffee Table
  if (stageIdx <= 2) {
    const props: PhysicalProp[] = [
      { itemId: 'rug_geometric', gx: 1, gy: 3, w: 2, h: 2, rot: 0, layer: 'rug' },
      // Work Zone (under North Window H(1,0))
      { itemId: 'desk_executive', gx: 1, gy: 0, w: 2, h: 1, rot: 0, layer: 'floor', zone: 'computer' },
      {
        itemId: owned.has('dual_monitors') ? 'monitor_dual' : 'monitor_ultrawide',
        gx: 1,
        gy: 0,
        w: 1,
        h: 1,
        rot: 90,
        layer: 'desk_top',
        zone: 'computer',
      },
      { itemId: 'desk_lamp_kit', gx: 2, gy: 0, w: 1, h: 1, rot: 90, layer: 'desk_top', zone: 'computer' },
      { itemId: 'chair_ergonomic', gx: 1, gy: 1, w: 1, h: 1, rot: 270, layer: 'floor', zone: 'computer' },
      // Planning & Storage
      { itemId: 'lamp_floor', gx: 0, gy: 0, w: 1, h: 1, rot: 0, layer: 'floor' },
      { itemId: 'bookshelf_oak', gx: 0, gy: 1, w: 1, h: 1, rot: 0, layer: 'floor', zone: 'academy' },
      { itemId: 'desk_books', gx: 0, gy: 1, w: 1, h: 1, rot: 0, layer: 'desk_top', zone: 'academy' },
      { itemId: 'whiteboard_sprint', gx: 3, gy: 0, w: 1, h: 1, rot: 90, layer: 'wall', zone: 'notice_board' },
      // Sleeping Zone (NE corner: nightstand + lamp + double bed headboard on North wall)
      { itemId: 'phys_nightstand', gx: 5, gy: 0, w: 1, h: 1, rot: 90, layer: 'floor' },
      { itemId: 'desk_lamp_kit', gx: 5, gy: 0, w: 1, h: 1, rot: 90, layer: 'desk_top' },
      { itemId: 'phys_bed_double', gx: 6, gy: 0, w: 2, h: 2, rot: 90, layer: 'floor', zone: 'bed' },
      // Lounge Relaxation Zone (SW: sofa against West wall facing East toward coffee table!)
      { itemId: 'sofa_studio', gx: 0, gy: 3, w: 1, h: 2, rot: 0, layer: 'floor', zone: 'products' },
      { itemId: 'coffee_table', gx: 1, gy: 3, w: 1, h: 1, rot: 0, layer: 'floor', zone: 'products' },
      { itemId: 'phys_wardrobe', gx: 0, gy: 5, w: 1, h: 1, rot: 0, layer: 'floor' },
      // Dev Rack & Accent
      { itemId: 'server_rack_compute', gx: 7, gy: 3, w: 1, h: 1, rot: 180, layer: 'floor', zone: 'server_rack' },
      { itemId: 'espresso_bar', gx: 7, gy: 4, w: 1, h: 1, rot: 180, layer: 'floor' },
      { itemId: 'plant_monstera', gx: 7, gy: 5, w: 1, h: 1, rot: 0, layer: 'floor' },
    ];
    return {
      roomW: 8,
      roomH: 6,
      roomFunction: 'personal_home_office',
      floorStyle: stageIdx === 2 ? 'herringbone_wood' : 'warm_oak',
      wallStyle: stageIdx === 2 ? 'oak_slat' : 'warm_plaster',
      accentHex: '#0f766e',
      founderVariant: stageIdx === 2 ? 'founder_suit' : 'founder_casual',
      founderIdleTile: { x: 3, y: 2 },
      founderDeskTile: { x: 1, y: 1 },
      founderStudyTile: { x: 1, y: 2 },
      props,
      windowsNorth: [1, 4],
      windowsWest: [2],
      doorSouthX: 4,
    };
  }

  // Stage 3-7: Flagship Physical Studio HQ (10x8)
  // Zones: Executive Corner Desk | Engineering Bay + Server Corner | Meeting Table (4 inward chairs) | Lounge + Espresso Bar
  const props: PhysicalProp[] = [
    { itemId: 'rug_geometric', gx: 1, gy: 1, w: 2, h: 2, rot: 0, layer: 'rug' },
    { itemId: 'phys_rug_round', gx: 5, gy: 4, w: 2, h: 2, rot: 0, layer: 'rug' },
    // 1. Founder Executive Workstation (NW wall desk_executive + facing executive chair)
    { itemId: 'desk_executive', gx: 0, gy: 0, w: 2, h: 1, rot: 0, layer: 'floor', zone: 'computer' },
    { itemId: 'desk_books', gx: 0, gy: 0, w: 1, h: 1, rot: 90, layer: 'desk_top', zone: 'academy' },
    { itemId: 'monitor_ultrawide', gx: 1, gy: 0, w: 1, h: 1, rot: 90, layer: 'desk_top', zone: 'computer' },
    { itemId: 'chair_executive', gx: 1, gy: 1, w: 1, h: 1, rot: 270, layer: 'floor', zone: 'computer' },
    // 2. Reference Wall & Notice Board (clear of windowsNorth: [2, 3])
    { itemId: 'bookshelf_oak', gx: 0, gy: 2, w: 1, h: 1, rot: 0, layer: 'floor', zone: 'academy' },
    { itemId: 'bookshelf_oak', gx: 0, gy: 4, w: 1, h: 1, rot: 0, layer: 'floor', zone: 'academy' },
    { itemId: 'whiteboard_sprint', gx: 4, gy: 0, w: 2, h: 1, rot: 0, layer: 'floor', zone: 'notice_board' },
    // 3. Engineering Dev Pod + Compute Rack (NE corner)
    { itemId: 'workstation_dev_bundle', gx: 6, gy: 0, w: 2, h: 1, rot: 0, layer: 'floor', zone: 'ai_agents' },
    { itemId: 'tech_code_display', gx: 8, gy: 0, w: 1, h: 1, rot: 90, layer: 'wall', zone: 'ai_agents' },
    { itemId: 'server_rack_compute', gx: 9, gy: 1, w: 1, h: 1, rot: 180, layer: 'floor', zone: 'server_rack' },
    { itemId: 'network_switch_rack', gx: 9, gy: 2, w: 1, h: 1, rot: 180, layer: 'floor', zone: 'server_rack' },
    // 4. Center-East Meeting Area (2x2 Oval Table + 4 symmetric inward-facing chairs)
    { itemId: 'table_meeting', gx: 5, gy: 4, w: 2, h: 2, rot: 0, layer: 'floor', zone: 'products' },
    { itemId: 'chair_meeting', gx: 4, gy: 4, w: 1, h: 1, rot: 0, layer: 'floor', zone: 'products' },
    { itemId: 'chair_meeting', gx: 4, gy: 5, w: 1, h: 1, rot: 0, layer: 'floor', zone: 'products' },
    { itemId: 'chair_meeting', gx: 7, gy: 4, w: 1, h: 1, rot: 180, layer: 'floor', zone: 'products' },
    { itemId: 'chair_meeting', gx: 7, gy: 5, w: 1, h: 1, rot: 180, layer: 'floor', zone: 'products' },
    // 5. SW Lounge & Espresso Zone (Sofa against West wall facing East toward Coffee Table)
    { itemId: 'sofa_studio', gx: 0, gy: 5, w: 1, h: 2, rot: 0, layer: 'floor' },
    { itemId: 'coffee_table', gx: 1, gy: 5, w: 1, h: 1, rot: 0, layer: 'floor' },
    { itemId: 'espresso_bar', gx: 0, gy: 7, w: 1, h: 1, rot: 270, layer: 'floor' },
    { itemId: 'lamp_floor', gx: 2, gy: 6, w: 1, h: 1, rot: 0, layer: 'floor' },
    // 6. Botanical Corners
    { itemId: 'tree_fiddle_leaf', gx: 9, gy: 0, w: 1, h: 1, rot: 0, layer: 'floor' },
    { itemId: 'plant_monstera', gx: 9, gy: 7, w: 1, h: 1, rot: 0, layer: 'floor' },
  ];
  return {
    roomW: 10,
    roomH: 8,
    roomFunction: 'small_shared_office',
    floorStyle: stageIdx >= 5 ? 'marble_grid' : 'herringbone_wood',
    wallStyle: stageIdx >= 5 ? 'glass_partition' : 'oak_slat',
    accentHex: '#0f766e',
    founderVariant: 'founder_suit',
    founderIdleTile: { x: 3, y: 2 },
    founderDeskTile: { x: 1, y: 1 },
    founderStudyTile: { x: 1, y: 2 },
    props,
    windowsNorth: [2, 3],
    windowsWest: [3],
    doorSouthX: 5,
  };
}

export function buildPhysicalStageAsVirtualOffice(
  stageIdx: number,
  sceneState: StudioSceneState
): { office: VirtualOfficeState; room: FreeformRoom; roomFunction: RoomFunctionType } {
  const lyt = buildPhysicalStageLayout(stageIdx, sceneState);
  const room: FreeformRoom = {
    id: `phys_stage_${stageIdx}`,
    departmentId: 'general',
    customName: null,
    x: 0,
    y: 0,
    width: lyt.roomW,
    height: lyt.roomH,
    floorStyle: lyt.floorStyle,
    wallStyle: lyt.wallStyle,
    accentColor: lyt.accentHex,
    unlockedAtSimMs: 0,
  };
  const wallEdges: Record<string, WallEdgeKind> = {};
  for (let x = 0; x < lyt.roomW; x++) {
    wallEdges[makeWallEdgeKey('H', x, 0)] = lyt.windowsNorth.includes(x) ? 'window' : 'wall';
    wallEdges[makeWallEdgeKey('H', x, lyt.roomH)] = x === lyt.doorSouthX ? 'door' : 'wall';
  }
  for (let y = 0; y < lyt.roomH; y++) {
    wallEdges[makeWallEdgeKey('V', 0, y)] = lyt.windowsWest.includes(y) ? 'window' : 'wall';
    wallEdges[makeWallEdgeKey('V', lyt.roomW, y)] = 'wall';
  }
  const placedObjects: PlacedOfficeObject[] = lyt.props.map((p, idx) => ({
    instanceId: `phys_prop_${idx}`,
    itemId: p.itemId,
    roomId: room.id,
    gridX: p.gx,
    gridY: p.gy,
    width: p.w,
    height: p.h,
    rotationDeg: p.rot,
    placementLayer: p.layer,
    placedAtSimMs: 0,
  }));
  const office: VirtualOfficeState = {
    schemaVersion: 2,
    gridWidth: lyt.roomW,
    gridHeight: lyt.roomH,
    unlockedBounds: { minX: 0, minY: 0, maxX: lyt.roomW, maxY: lyt.roomH },
    mainEntrance: { x: lyt.doorSouthX, y: lyt.roomH },
    rooms: [room],
    wallEdges,
    placedObjects,
    productWorkAreas: [],
    manualAgentAssignments: {},
    unlockedDepartments: ['general'],
    undoStack: [],
    redoStack: [],
    selectedRoomId: room.id,
    nextSeq: lyt.props.length + 1,
    structureVersion: stageIdx + 1,
  };
  return { office, room, roomFunction: lyt.roomFunction };
}

export const PhysicalSpaceCanvas25D: React.FC<PhysicalSpaceCanvas25DProps> = ({
  sceneState,
  locale,
  modalOpen,
  debugOverlay = false,
  outdoorDebugMode = 'off',
  onHoverZone,
  onSelectZone,
}) => {
  const isVi = locale === 'vi';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [camera, setCamera] = useState({ panX: 0, panY: 0, zoom: 0.98 });
  const [hoverZoneLocal, setHoverZoneLocal] = useState<StudioZoneKey | null>(null);

  // QA camera control hook active strictly under ?roomAudit=1
  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search.includes('roomAudit=1')) {
      return;
    }
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ panX?: number; panY?: number; zoom?: number }>).detail;
      if (!detail) return;
      setCamera((prev) => ({
        panX: typeof detail.panX === 'number' ? detail.panX : prev.panX,
        panY: typeof detail.panY === 'number' ? detail.panY : prev.panY,
        zoom: typeof detail.zoom === 'number' ? Math.min(2.1, Math.max(0.42, detail.zoom)) : prev.zoom,
      }));
    };
    window.addEventListener('physical-space-set-camera', handler);
    return () => window.removeEventListener('physical-space-set-camera', handler);
  }, []);

  const dragPanRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    basePanX: 0,
    basePanY: 0,
    moved: false,
  });

  // Smooth Founder animation & in-room walking state (zero teleporting, strictly obeys GameClock pause)
  const founderAnimRef = useRef<{
    gx: number;
    gy: number;
    facing: CharacterFacing4;
    walkPhase: number;
    lastCelebrationNonce: number;
    celebrateTimerSec: number;
    idleWanderTimerSec: number;
    wanderTarget: { x: number; y: number } | null;
    overrideMode: FounderAnimMode | null;
    overrideFacing: CharacterFacing4 | null;
    stageIdx: number;
  }>({
    gx: 2,
    gy: 3,
    facing: 'SE',
    walkPhase: 0,
    lastCelebrationNonce: sceneState.celebrationNonce,
    celebrateTimerSec: 0,
    idleWanderTimerSec: 5.5,
    wanderTarget: null,
    overrideMode: null,
    overrideFacing: null,
    stageIdx: -1,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search.includes('roomAudit=1')) {
      return;
    }
    const handler = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{
          mode?: FounderAnimMode | null;
          facing?: CharacterFacing4 | null;
          gx?: number;
          gy?: number;
        }>
      ).detail;
      if (!detail) return;
      const fa = founderAnimRef.current;
      if (detail.mode !== undefined) fa.overrideMode = detail.mode;
      if (detail.facing !== undefined) fa.overrideFacing = detail.facing;
      if (typeof detail.gx === 'number') fa.gx = detail.gx;
      if (typeof detail.gy === 'number') fa.gy = detail.gy;
    };
    window.addEventListener('physical-space-founder-pose', handler);
    return () => window.removeEventListener('physical-space-founder-pose', handler);
  }, []);

  const maxSpec = getWorldStageSpec(sceneState.worldStage);
  const viewSpec = sceneState.viewingPhysicalStage
    ? getWorldStageSpec(sceneState.viewingPhysicalStage)
    : maxSpec;
  const effSpec = viewSpec.index <= maxSpec.index ? viewSpec : maxSpec;

  const layout = useMemo(
    () => buildPhysicalStageLayout(effSpec.index, sceneState),
    [effSpec.index, sceneState]
  );

  const latestRef = useRef({
    layout,
    sceneState,
    camera,
    hoverZoneLocal,
    isVi,
    debugOverlay,
    outdoorDebugMode,
    effIndex: effSpec.index,
  });
  latestRef.current = {
    layout,
    sceneState,
    camera,
    hoverZoneLocal,
    isVi,
    debugOverlay,
    outdoorDebugMode,
    effIndex: effSpec.index,
  };

  const computeOrigin = useCallback(
    (w: number, h: number, cam: { panX: number; panY: number; zoom: number }, lyt: PhysicalStageLayout) => {
      // Center articulated Floor 3/4 apartment silhouette (bay nook + main room + kitchenette + hallway)
      const cxOffset = (lyt.roomW + 0.45 - lyt.roomH) * 0.5;
      const originX = w * 0.5 - cxOffset * (ISO_TILE_W * 0.5) * cam.zoom + cam.panX;
      const originY = h * 0.5 - (lyt.roomW + lyt.roomH + 0.6) * 0.5 * (ISO_TILE_H * 0.5) * cam.zoom - 14 * cam.zoom + cam.panY;
      return { originX, originY };
    },
    []
  );

  // Subscribe once to the single authoritative GameClock 1-second scheduler for macro ambient spawn/despawn ticks
  // Keep updating even when modals (like SleepConfirmModal) open so sleep/day-rollover morning recovery runs immediately
  useEffect(() => {
    return gameClockScheduler.subscribe(() => {
      if (document.hidden) return;
      const { layout: curLyt, sceneState: st, effIndex: curStageIdx } = latestRef.current;
      const isHighRiseStage = curStageIdx >= 3;
      const neighLayout = getPhysicalNeighborhoodLayout(curLyt.roomW, curLyt.roomH, isHighRiseStage);
      const ambientSim = getOrCreatePhysicalAmbientSim(neighLayout);
      ambientSim.onClockTick(st.simSpeed, Boolean(st.isPaused), st.simEpochMs);
    });
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastFrameMs = 0;
    let lastRenderMs = 0;
    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const settings = getAppSettings();
      if (settings.fpsLimit > 0 && lastRenderMs > 0) {
        const minInterval = 1000 / settings.fpsLimit - 1.5;
        if (now - lastRenderMs < minInterval) return;
      }
      lastRenderMs = now;
      const frameDtSec = lastFrameMs > 0 ? Math.min(0.1, Math.max(0, (now - lastFrameMs) / 1000)) : 0;
      lastFrameMs = now;
      if (document.hidden || modalOpen) return;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const maxDpr = settings.qualityPreset === 'low' ? 1.0 : settings.qualityPreset === 'medium' ? 1.25 : 1.5;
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

      const {
        layout: curLyt,
        sceneState: st,
        camera: cam,
        hoverZoneLocal: hz,
        debugOverlay: curDebug,
        outdoorDebugMode: curOutdoorDebug,
        effIndex: curStageIdx,
        isVi: curVi,
      } = latestRef.current;
      const w = rect.width;
      const h = rect.height;
      const z = cam.zoom;
      const tSec = now / 1000;
      const { originX, originY } = computeOrigin(w, h, cam, curLyt);

      // Step centralized ambient traffic & pedestrian simulation (respects density setting & pause)
      const isHighRiseStage = curStageIdx >= 3;
      const neighLayout = getPhysicalNeighborhoodLayout(curLyt.roomW, curLyt.roomH, isHighRiseStage);
      const ambientSim = getOrCreatePhysicalAmbientSim(neighLayout);
      const targetPop = getAmbientPopulationForDensity(settings.ambientDensity);
      ambientSim.config.maxVehicles = targetPop.maxVehicles;
      ambientSim.config.maxPedestrians = targetPop.maxPedestrians;
      ambientSim.advanceFrame(frameDtSec, st.simSpeed, Boolean(st.isPaused));
      const ambientSnapshot = ambientSim.getRenderSnapshot();

      // LAYER 1: Elevated Daylight Sky, Grounded Neighborhood Streets/Buildings & Back-Sorted Ambient Traffic/Pedestrians
      drawPhysicalElevatedSkyContext({
        ctx,
        viewportW: w,
        viewportH: h,
        roomW: curLyt.roomW,
        roomH: curLyt.roomH,
        originX,
        originY,
        zoom: z,
        isHighRiseStage,
        ambientSnapshot,
      });

      // LAYER 2-5: Complete Architectural Cutaway Map Base (Lower 2-Story Cutaway + North Balcony + South Hallway/Stairwell + Thick Structural Walls)
      drawPhysicalApartmentCutawayMap({
        ctx,
        roomW: curLyt.roomW,
        roomH: curLyt.roomH,
        doorSouthX: curLyt.doorSouthX,
        windowsNorth: curLyt.windowsNorth,
        windowsWest: curLyt.windowsWest,
        originX,
        originY,
        zoom: z,
        stageIdx: curStageIdx,
      });

      // LAYER 6: Main Floor Surface Tiles (exact 6x5 / 8x6 / 10x8 room grid)
      for (let gy = 0; gy < curLyt.roomH; gy++) {
        for (let gx = 0; gx < curLyt.roomW; gx++) {
          drawIsoFloorTile(ctx, curLyt.floorStyle, gx, gy, originX, originY, z, curLyt.accentHex);
        }
      }

      // LAYER 6b: Soft Morning Daylight Cast from North/West Windows onto Floor (obeys Effects quality)
      if (settings.effectsQuality !== 'minimal') {
        drawWindowDaylightBeams({
          ctx,
          windowsNorth: curLyt.windowsNorth,
          windowsWest: curLyt.windowsWest,
          originX,
          originY,
          zoom: z,
        });
      }

      // LAYER 6c: Interior Wall Baseboard Ambient Occlusion, Oak Molding & Slatted Bedroom Divider Accent
      drawPhysicalInteriorArchitecturalDetails({
        ctx,
        roomW: curLyt.roomW,
        roomH: curLyt.roomH,
        originX,
        originY,
        zoom: z,
        isHighRiseStage,
      });

      // Architectural warm-oak doorway threshold sill flush at the South entrance opening
      {
        ctx.save();
        pathIsoDiamond(ctx, curLyt.doorSouthX + 0.04, curLyt.roomH - 0.16, 0.92, 0.16, originX, originY, z);
        ctx.fillStyle = isHighRiseStage ? '#94a3b8' : '#a87443';
        ctx.fill();
        ctx.strokeStyle = isHighRiseStage ? '#475569' : '#6f4824';
        ctx.lineWidth = Math.max(0.75, 1.0 * z);
        ctx.stroke();
        ctx.restore();
      }

      // Rug layer
      for (const prop of curLyt.props) {
        if (prop.layer !== 'rug') continue;
        const pt = gridToScreen(prop.gx + prop.w * 0.5, prop.gy + prop.h * 0.5, originX, originY, z);
        drawIsoOfficeObject(ctx, prop.itemId, pt.sx, pt.sy, z, prop.rot, tSec, curLyt.accentHex);
      }

      // Zone highlight ring when hovered
      if (hz) {
        for (const prop of curLyt.props) {
          if (prop.zone !== hz) continue;
          ctx.save();
          pathIsoDiamond(ctx, prop.gx, prop.gy, prop.w, prop.h, originX, originY, z);
          ctx.fillStyle = 'rgba(15, 118, 110, 0.18)';
          ctx.fill();
          ctx.strokeStyle = '#0f766e';
          ctx.lineWidth = 2 * z;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Depth-sorted walls (back NW walls first) + furniture + desk_top + Founder
      const ops: Array<{ depth: number; tie: number; draw: () => void }> = [];

      // North & West architectural back walls (leave SE facing camera cleanly cutaway!)
      for (let x = 0; x < curLyt.roomW; x++) {
        const isWin = curLyt.windowsNorth.includes(x);
        ops.push({
          depth: x + 0.4,
          tie: 1,
          draw: () =>
            drawIsoWallEdge(
              ctx,
              'H',
              x,
              0,
              isWin ? 'window' : 'wall',
              curLyt.wallStyle,
              originX,
              originY,
              z
            ),
        });
      }
      for (let y = 0; y < curLyt.roomH; y++) {
        // Open West interior wall cleanly into the articulated West Bay-Window Nook on residential stages (y >= 3)
        if (!isHighRiseStage && y >= PHYSICAL_BAY_NOOK_START_Y) {
          continue;
        }
        const isWin = curLyt.windowsWest.includes(y);
        ops.push({
          depth: y + 0.4,
          tie: 1,
          draw: () =>
            drawIsoWallEdge(
              ctx,
              'V',
              0,
              y,
              isWin ? 'window' : 'wall',
              curLyt.wallStyle,
              originX,
              originY,
              z
            ),
        });
      }

      // Props
      const sortableProps: DepthSortableObject[] = curLyt.props.map((p) => ({
        itemId: p.itemId,
        gridX: p.gx,
        gridY: p.gy,
        width: p.w,
        height: p.h,
        placementLayer: p.layer,
      }));
      for (let i = 0; i < curLyt.props.length; i++) {
        const prop = curLyt.props[i]!;
        if (prop.layer === 'rug') continue;
        const sortable = sortableProps[i]!;
        const supportObj =
          prop.layer === 'desk_top'
            ? findSupportingFloorItem(sortableProps, prop.gx, prop.gy)
            : undefined;
        const sortInfo = computeObjectRenderSort(sortable, supportObj);
        const cx = prop.gx + prop.w * 0.5;
        const cy = prop.gy + prop.h * 0.5;
        ops.push({
          depth: sortInfo.depth,
          tie: sortInfo.orderTie,
          draw: () => {
            const pt = gridToScreen(cx, cy, originX, originY, z);
            drawIsoOfficeObject(
              ctx,
              prop.itemId,
              pt.sx,
              pt.sy,
              z,
              prop.rot,
              tSec,
              curLyt.accentHex,
              null,
              sortInfo.surfaceLiftPx
            );
          },
        });

        const propSpec = OFFICE_ITEMS_BY_ID[prop.itemId];
        if (propSpec?.isCompleteWorkstation && prop.layer === 'floor') {
          const front = getItemFrontOffset(prop.itemId, prop.rot);
          const seatX = prop.gx + front.dx;
          const seatY = prop.gy + front.dy;
          const hasChair = curLyt.props.some(
            (ch) =>
              ch.layer === 'floor' &&
              ch.gx === seatX &&
              ch.gy === seatY &&
              OFFICE_ITEMS_BY_ID[ch.itemId]?.isChair
          );
          if (!hasChair) {
            const chairRot = getOppositeRotation(
              getItemFacingRotation(prop.itemId, prop.rot)
            );
            ops.push({
              depth: seatX + 0.5 + (seatY + 0.5),
              tie: 2,
              draw: () => {
                const cpt = gridToScreen(seatX + 0.5, seatY + 0.5, originX, originY, z);
                drawIsoOfficeObject(
                  ctx,
                  'chair_ergonomic',
                  cpt.sx,
                  cpt.sy,
                  z,
                  chairRot,
                  tSec,
                  curLyt.accentHex
                );
              },
            });
          }
        }
      }

      // Founder redesigned animated 2.5D character: smoothly walks across floor, sits to type,
      // studies/interacts with tablet, celebrates milestones, and obeys GameClock pause strictly.
      const fa = founderAnimRef.current;
      if (fa.stageIdx !== curStageIdx) {
        fa.stageIdx = curStageIdx;
        fa.gx = curLyt.founderIdleTile.x;
        fa.gy = curLyt.founderIdleTile.y;
        fa.wanderTarget = null;
      }
      if (st.celebrationNonce !== fa.lastCelebrationNonce) {
        fa.lastCelebrationNonce = st.celebrationNonce;
        fa.celebrateTimerSec = 2.6;
      }

      const simActive = !st.isPaused && st.simSpeed > 0;
      const speedScale = Math.min(2.2, Math.max(0.4, st.simSpeed || 1));
      const stepDt = simActive ? frameDtSec * speedScale : 0;

      if (fa.celebrateTimerSec > 0 && simActive) {
        fa.celebrateTimerSec = Math.max(0, fa.celebrateTimerSec - frameDtSec);
      }

      let desiredTile = st.isTraining
        ? curLyt.founderStudyTile
        : st.isBuilding
        ? curLyt.founderDeskTile
        : curLyt.founderIdleTile;

      // Subtle natural idle room circulation between clear floor tiles when unpaused & idle
      if (!st.isTraining && !st.isBuilding && !fa.overrideMode && simActive) {
        fa.idleWanderTimerSec -= frameDtSec;
        if (fa.idleWanderTimerSec <= 0) {
          fa.idleWanderTimerSec = 6.5 + ((Math.floor(now / 997) % 5) * 0.9);
          const safeSpots = [
            curLyt.founderIdleTile,
            { x: curLyt.founderIdleTile.x + 1, y: curLyt.founderIdleTile.y },
            { x: curLyt.founderIdleTile.x, y: Math.max(1, curLyt.founderIdleTile.y - 1) },
            curLyt.founderStudyTile,
          ].filter((pt) => pt.x >= 1 && pt.x < curLyt.roomW - 1 && pt.y >= 1 && pt.y < curLyt.roomH - 1);
          const pick = safeSpots[Math.floor((now / 131) % safeSpots.length)] ?? curLyt.founderIdleTile;
          fa.wanderTarget = pick;
        }
        if (fa.wanderTarget) desiredTile = fa.wanderTarget;
      } else if (st.isTraining || st.isBuilding) {
        fa.wanderTarget = null;
      }

      const dx = desiredTile.x - fa.gx;
      const dy = desiredTile.y - fa.gy;
      const dist = Math.hypot(dx, dy);
      let isWalking = false;

      if (dist > 0.04 && stepDt > 0 && !fa.overrideMode) {
        isWalking = true;
        const walkSpeedTiles = 2.15;
        const move = Math.min(dist, walkSpeedTiles * stepDt);
        const mx = (dx / dist) * move;
        const my = (dy / dist) * move;
        fa.gx += mx;
        fa.gy += my;
        fa.facing = velocityToFacing4(mx, my, fa.facing);
        fa.walkPhase = (fa.walkPhase + move * 7.8) % (Math.PI * 2);
      } else if (dist <= 0.04 && !fa.overrideMode) {
        fa.gx = desiredTile.x;
        fa.gy = desiredTile.y;
        if (st.isBuilding) {
          fa.facing = 'NW'; // Face desk monitor cleanly
        } else if (st.isTraining) {
          fa.facing = 'NW'; // Face bookshelf/study zone
        } else if (fa.celebrateTimerSec > 0) {
          fa.facing = 'SE'; // Face camera joyfully on milestone
        } else {
          fa.facing = 'SE';
        }
      }

      const roundedGx = Math.round(fa.gx);
      const roundedGy = Math.round(fa.gy);
      const isFounderSeated =
        !isWalking &&
        fa.celebrateTimerSec <= 0 &&
        (fa.overrideMode ? fa.overrideMode === 'working' || fa.overrideMode === 'sitting' : true) &&
        curLyt.props.some((p) => {
          if (p.layer !== 'floor') return false;
          const spec = OFFICE_ITEMS_BY_ID[p.itemId];
          if (spec?.isChair && p.gx === roundedGx && p.gy === roundedGy) {
            return true;
          }
          if (spec?.isCompleteWorkstation) {
            const f = getItemFrontOffset(p.itemId, p.rot);
            return p.gx + f.dx === roundedGx && p.gy + f.dy === roundedGy;
          }
          return false;
        });

      const outdoorWorkMode =
        st.activeWorkShift?.locationMode === 'cafe' ||
        st.activeWorkShift?.locationMode === 'delivery'
          ? st.activeWorkShift.locationMode
          : null;
      const isHomeWorkShift = st.activeWorkShift?.locationMode === 'home';

      const founderMode: FounderAnimMode = fa.overrideMode
        ? fa.overrideMode
        : fa.celebrateTimerSec > 0
        ? 'celebrating'
        : isWalking
        ? 'walking'
        : st.isTraining
        ? 'interacting'
        : st.isBuilding || isHomeWorkShift
        ? 'working'
        : isFounderSeated
        ? 'sitting'
        : 'idle';
      const founderFacing: CharacterFacing4 = fa.overrideFacing ?? fa.facing;

      if (!outdoorWorkMode) {
        ops.push({
          depth: fa.gx + 0.5 + (fa.gy + 0.5) + 0.05,
          tie: 5,
          draw: () => {
            const pt = gridToScreen(fa.gx + 0.5, fa.gy + 0.5, originX, originY, z);
            drawIsoFounder(ctx, {
              variant: curLyt.founderVariant,
              mode: founderMode,
              facing: founderFacing,
              cx: pt.sx,
              cy: pt.sy,
              zoom: z,
              tSec: simActive ? tSec : 0,
              walkPhase: fa.walkPhase,
              seated: isFounderSeated,
            });
          },
        });
      }

      ops.sort((a, b) => a.depth - b.depth || a.tie - b.tie);
      for (const op of ops) op.draw();

      // LAYER 10: Foreground Architectural Cutaway Wall Rims & Doorway Jambs (frames South/East without obstructing interior)
      drawPhysicalApartmentForegroundCutaway({
        ctx,
        roomW: curLyt.roomW,
        roomH: curLyt.roomH,
        doorSouthX: curLyt.doorSouthX,
        originX,
        originY,
        zoom: z,
        isHighRiseStage,
      });

      // LAYER 11: Foreground Grounded Residential Neighborhood Buildings (2-story max, strictly below Floor 4), Street Trees & Ambient Traffic/Pedestrians
      drawPhysicalNeighborhoodForeground({
        ctx,
        roomW: curLyt.roomW,
        roomH: curLyt.roomH,
        originX,
        originY,
        zoom: z,
        isHighRiseStage,
        ambientSnapshot,
      });

      // LAYER 11B: Real Location-Based Outdoor Work Shift (Corner Café walk/barista & Neighborhood Scooter Delivery)
      if (outdoorWorkMode && st.activeWorkShift) {
        const ow = computeOutdoorWorkVisualState(
          ambientSim,
          outdoorWorkMode,
          st.activeWorkShift.progress,
          simActive ? tSec : 0
        );
        const owPt = gridToScreen(ow.x, ow.y, originX, originY, z);

        if (ow.mode === 'cafe') {
          drawIsoFounder(ctx, {
            variant: curLyt.founderVariant,
            mode: ow.phase === 'working' ? 'interacting' : 'walking',
            facing: ow.facingDir,
            cx: owPt.sx,
            cy: owPt.sy,
            zoom: z * 0.92,
            tSec: simActive ? tSec : 0,
            walkPhase: ow.walkPhase,
            seated: false,
          });
        } else {
          // Isometric Delivery Scooter with emerald/mint chassis, delivery cargo box, and seated Founder rider
          const vx = Math.cos(ow.headingRad);
          const vy = Math.sin(ow.headingRad);
          const sdx = (vx - vy) * 0.5;
          const sdy = (vx + vy) * 0.25;
          const len = Math.hypot(sdx, sdy) || 1;
          const ux = sdx / len;
          const uy = sdy / len;
          const px = -uy;

          ctx.save();
          ctx.translate(owPt.sx, owPt.sy);
          // Ground contact shadow
          ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
          ctx.beginPath();
          ctx.ellipse(0, 2 * z, 11 * z, 5.2 * z, Math.atan2(uy, ux), 0, Math.PI * 2);
          ctx.fill();

          // Rear & front tires
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(-ux * 6 * z, -uy * 6 * z + 1 * z, 2.7 * z, 0, Math.PI * 2);
          ctx.arc(ux * 6.5 * z, uy * 6.5 * z + 1 * z, 2.5 * z, 0, Math.PI * 2);
          ctx.fill();

          // Scooter chassis (emerald delivery livery)
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 4.2 * z;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-ux * 6 * z, -uy * 6 * z - 1.5 * z);
          ctx.lineTo(ux * 5.8 * z, uy * 5.8 * z - 2.5 * z);
          ctx.stroke();

          // Front shield & warm headlight
          ctx.strokeStyle = '#ecfdf5';
          ctx.lineWidth = 2.1 * z;
          ctx.beginPath();
          ctx.moveTo(ux * 5.2 * z, uy * 5.2 * z - 2.2 * z);
          ctx.lineTo(ux * 4.2 * z + px * 0.5 * z, uy * 4.2 * z - 8.5 * z);
          ctx.stroke();
          ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
          ctx.beginPath();
          ctx.arc(ux * 7.2 * z, uy * 7.2 * z - 4.5 * z, 2.2 * z, 0, Math.PI * 2);
          ctx.fill();

          // Rear insulated thermal delivery box
          const bx = -ux * 6.5 * z;
          const by = -uy * 6.5 * z - 7.5 * z;
          ctx.fillStyle = '#16a34a';
          ctx.strokeStyle = '#064e3b';
          ctx.lineWidth = Math.max(1, 0.9 * z);
          ctx.beginPath();
          ctx.roundRect(bx - 4.8 * z, by - 4.2 * z, 9.6 * z, 7.6 * z, 1.8 * z);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#dcfce7';
          ctx.fillRect(bx - 3.1 * z, by - 1.2 * z, 6.2 * z, 1.6 * z);

          // Seated Founder rider torso & helmet
          ctx.fillStyle = '#1d4ed8';
          ctx.beginPath();
          ctx.roundRect(-2.8 * z, -12.5 * z, 5.6 * z, 7.2 * z, 2 * z);
          ctx.fill();
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(ux * 0.8 * z, -15.5 * z, 3.6 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0f766e';
          ctx.lineWidth = 1.1 * z;
          ctx.stroke();
          ctx.restore();
        }

        // Crisp floating status badge above outdoor Founder
        const badgeText =
          st.locale === 'en' ? ow.destinationLabelEn : ow.destinationLabelVi;
        ctx.save();
        ctx.font = `700 ${Math.max(9.5, 10.5 * Math.min(1.2, z))}px system-ui, -apple-system, sans-serif`;
        const twText = ctx.measureText(badgeText).width;
        const padX = 7;
        const bh = 18;
        const bx = owPt.sx - (twText + padX * 2) * 0.5;
        const by = owPt.sy - (ow.mode === 'delivery' ? 36 : 44) * z;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = ow.mode === 'delivery' ? '#22c55e' : '#f59e0b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bx, by, twText + padX * 2, bh, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, owPt.sx, by + bh * 0.5 + 0.5);
        ctx.restore();
      }

      // Live spatial audio sync strictly driven by moving vehicles, walking pedestrians & Founder animation
      if (!st.isPaused) {
        const fPt = gridToScreen(fa.gx + 0.5, fa.gy + 0.5, originX, originY, z);
        audioManager.updatePhysicalWorldAudio({
          nowMs: Date.now(),
          paused: Boolean(st.isPaused),
          cameraCenterX: w * 0.5,
          cameraCenterY: h * 0.5,
          viewportWidth: w,
          viewportHeight: h,
          zoom: z,
          founder: {
            screenX: fPt.sx,
            screenY: fPt.sy,
            isWalking,
            isWorking: founderMode === 'working',
            isSeated: isFounderSeated,
          },
          vehicles: ambientSnapshot.vehicles.map((v) => {
            const vp = gridToScreen(v.x, v.y, originX, originY, z);
            return {
              id: v.id,
              kind:
                v.style.archetype === 'compact_hatch'
                  ? 'hatchback'
                  : v.style.archetype === 'small_suv'
                  ? 'suv'
                  : v.style.archetype,
              screenX: vp.sx,
              screenY: vp.sy,
              speed: v.speed,
            };
          }),
          pedestrians: ambientSnapshot.pedestrians.map((p) => {
            const pp = gridToScreen(p.x, p.y, originX, originY, z);
            return {
              id: p.id,
              screenX: pp.sx,
              screenY: pp.sy,
              isWalking: p.moveSpeed > 0.15 && (p.state === 'walking' || p.state === 'crossing'),
            };
          }),
        });
      }

      // Optional QA Visual Room Audit Debug Overlay (never drawn in normal gameplay)
      if (curDebug) {
        const physModel = buildPhysicalStageAsVirtualOffice(curStageIdx, st);
        const audit = getCachedRoomAudit(physModel.office, physModel.room, physModel.roomFunction);
        drawRoomDebugOverlay(ctx, audit, originX, originY, z, curVi);
      }

      // Optional QA Outdoor Spatial & Grounding Debug Overlays (strictly OFF by default in normal gameplay)
      if (curOutdoorDebug === 'spatial_zones') {
        drawPhysicalSpatialZonesDebugOverlay({
          ctx,
          viewportW: w,
          viewportH: h,
          roomW: curLyt.roomW,
          roomH: curLyt.roomH,
          isHighRiseStage,
        });
      } else if (curOutdoorDebug === 'grounding_collision') {
        drawPhysicalGroundingCollisionDebugOverlay({
          ctx,
          viewportW: w,
          viewportH: h,
          roomW: curLyt.roomW,
          roomH: curLyt.roomH,
          originX,
          originY,
          zoom: z,
          isHighRiseStage,
        });
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [modalOpen, computeOrigin]);

  const findZoneAtScreen = (lx: number, ly: number, w: number, h: number): StudioZoneKey | null => {
    const { originX, originY } = computeOrigin(w, h, camera, layout);
    const tile = screenToGridTile(lx, ly, originX, originY, camera.zoom);
    for (const prop of layout.props) {
      if (!prop.zone) continue;
      if (
        tile.x >= prop.gx &&
        tile.x < prop.gx + prop.w &&
        tile.y >= prop.gy &&
        tile.y < prop.gy + prop.h
      ) {
        return prop.zone;
      }
    }
    return null;
  };

  return (
    <div
      ref={containerRef}
      data-testid="physical-space-25d-stage"
      className="office25d-stage"
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        data-testid="physical-space-25d-canvas"
        className="office25d-canvas"
        style={{ cursor: hoverZoneLocal ? 'pointer' : 'grab' }}
        onMouseMove={(e) => {
          const c = canvasRef.current;
          if (!c) return;
          const rect = c.getBoundingClientRect();
          if (dragPanRef.current.active) {
            const sens = getAppSettings().cameraSensitivity || 1.0;
            const dx = (e.clientX - dragPanRef.current.startX) * sens;
            const dy = (e.clientY - dragPanRef.current.startY) * sens;
            if (Math.hypot(dx, dy) > 4) dragPanRef.current.moved = true;
            setCamera((cam) => ({
              ...cam,
              panX: dragPanRef.current.basePanX + dx,
              panY: dragPanRef.current.basePanY + dy,
            }));
            return;
          }
          const hit = findZoneAtScreen(
            e.clientX - rect.left,
            e.clientY - rect.top,
            rect.width,
            rect.height
          );
          if (hit !== hoverZoneLocal) {
            setHoverZoneLocal(hit);
            onHoverZone(hit);
          }
        }}
        onMouseDown={(e) => {
          dragPanRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            basePanX: camera.panX,
            basePanY: camera.panY,
            moved: false,
          };
        }}
        onMouseUp={(e) => {
          const moved = dragPanRef.current.moved;
          dragPanRef.current.active = false;
          dragPanRef.current.moved = false;
          if (moved || e.button !== 0) return;
          const c = canvasRef.current;
          if (!c) return;
          const rect = c.getBoundingClientRect();
          const hit = findZoneAtScreen(
            e.clientX - rect.left,
            e.clientY - rect.top,
            rect.width,
            rect.height
          );
          if (hit) onSelectZone(hit);
        }}
        onWheel={(e) => {
          const delta = e.deltaY < 0 ? 0.08 : -0.08;
          setCamera((cam) => ({
            ...cam,
            zoom: Math.min(1.9, Math.max(0.48, Number((cam.zoom + delta).toFixed(2)))),
          }));
        }}
        onMouseLeave={() => {
          dragPanRef.current.active = false;
          if (hoverZoneLocal) {
            setHoverZoneLocal(null);
            onHoverZone(null);
          }
        }}
      />

      {/* Physical Space 2.5D Zoom Controls */}
      <div className="office25d-zoom-hud">
        <button
          type="button"
          onClick={() =>
            setCamera((cam) => ({
              ...cam,
              zoom: Math.max(0.48, Number((cam.zoom - 0.14).toFixed(2))),
            }))
          }
          className="office-action-btn"
          style={{ padding: '2px 7px' }}
          title={isVi ? 'Thu nhỏ' : 'Zoom Out'}
        >
          -
        </button>
        <button
          type="button"
          onClick={() => setCamera({ panX: 0, panY: 0, zoom: 0.98 })}
          className="office-action-btn"
          style={{ padding: '2px 7px' }}
          title={isVi ? 'Đặt lại góc nhìn' : 'Reset Camera'}
        >
          {Math.round(camera.zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() =>
            setCamera((cam) => ({
              ...cam,
              zoom: Math.min(1.9, Number((cam.zoom + 0.14).toFixed(2))),
            }))
          }
          className="office-action-btn"
          style={{ padding: '2px 7px' }}
          title={isVi ? 'Phóng to' : 'Zoom In'}
        >
          +
        </button>
      </div>
    </div>
  );
};
