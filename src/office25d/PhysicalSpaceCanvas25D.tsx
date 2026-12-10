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
import { gridToScreen, pathIsoDiamond, screenToGridTile } from './isoMath';
import { StudioSceneState, StudioZoneKey } from './physicalTypes';
import { drawRoomDebugOverlay } from './roomDebugOverlay';
import {
  DepthSortableObject,
  computeObjectRenderSort,
  drawIsoFloorTile,
  drawIsoFounder,
  drawIsoOfficeObject,
  drawIsoWallEdge,
  findSupportingFloorItem,
} from './spriteAtlas';

export interface PhysicalSpaceCanvas25DProps {
  sceneState: StudioSceneState;
  locale: 'en' | 'vi';
  modalOpen: boolean;
  debugOverlay?: boolean;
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
      { itemId: 'phys_rug_round', gx: 2, gy: 1, w: 2, h: 2, rot: 0, layer: 'rug' },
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
      { itemId: 'phys_bed_single', gx: 5, gy: 0, w: 1, h: 2, rot: 90, layer: 'floor' },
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
      founderIdleTile: { x: 2, y: 2 },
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
      { itemId: 'phys_bed_double', gx: 6, gy: 0, w: 2, h: 2, rot: 90, layer: 'floor' },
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
  onHoverZone,
  onSelectZone,
}) => {
  const isVi = locale === 'vi';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [camera, setCamera] = useState({ panX: 0, panY: 0, zoom: 1.05 });
  const [hoverZoneLocal, setHoverZoneLocal] = useState<StudioZoneKey | null>(null);

  const dragPanRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    basePanX: 0,
    basePanY: 0,
    moved: false,
  });

  const maxSpec = getWorldStageSpec(sceneState.worldStage);
  const viewSpec = sceneState.viewingPhysicalStage
    ? getWorldStageSpec(sceneState.viewingPhysicalStage)
    : maxSpec;
  const effSpec = viewSpec.index <= maxSpec.index ? viewSpec : maxSpec;

  const layout = useMemo(
    () => buildPhysicalStageLayout(effSpec.index, sceneState),
    [effSpec.index, sceneState]
  );

  const latestRef = useRef({ layout, sceneState, camera, hoverZoneLocal, isVi, debugOverlay, effIndex: effSpec.index });
  latestRef.current = { layout, sceneState, camera, hoverZoneLocal, isVi, debugOverlay, effIndex: effSpec.index };

  const computeOrigin = useCallback(
    (w: number, h: number, cam: { panX: number; panY: number; zoom: number }, lyt: PhysicalStageLayout) => {
      // Center room vertically & horizontally
      const cxOffset = (lyt.roomW - lyt.roomH) * 0.5;
      const originX = w * 0.5 - cxOffset * 34 * cam.zoom + cam.panX;
      const originY = h * 0.5 - (lyt.roomW + lyt.roomH) * 0.5 * 17 * cam.zoom + 30 + cam.panY;
      return { originX, originY };
    },
    []
  );

  useEffect(() => {
    let rafId = 0;
    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (document.hidden || modalOpen) return;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const tw = Math.round(rect.width * dpr);
      const th = Math.round(rect.height * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const {
        layout: curLyt,
        sceneState: st,
        camera: cam,
        hoverZoneLocal: hz,
        debugOverlay: curDebug,
        effIndex: curStageIdx,
        isVi: curVi,
      } = latestRef.current;
      const w = rect.width;
      const h = rect.height;
      const z = cam.zoom;
      const tSec = now / 1000;
      const { originX, originY } = computeOrigin(w, h, cam, curLyt);

      // Cozy studio background matching cream-sage palette
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#dde4da');
      grad.addColorStop(0.55, '#d2dbcf');
      grad.addColorStop(1, '#c5d0c2');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle exterior floor slab rim under the home room
      ctx.save();
      pathIsoDiamond(ctx, -0.25, -0.25, curLyt.roomW + 0.5, curLyt.roomH + 0.5, originX, originY, z);
      ctx.fillStyle = '#bfb4a2';
      ctx.fill();
      ctx.restore();

      // Floor tiles
      for (let gy = 0; gy < curLyt.roomH; gy++) {
        for (let gx = 0; gx < curLyt.roomW; gx++) {
          drawIsoFloorTile(ctx, curLyt.floorStyle, gx, gy, originX, originY, z, curLyt.accentHex);
        }
      }

      // Door threshold indicator on South doorway tile so entrance & circulation read clearly
      {
        const entPt = gridToScreen(curLyt.doorSouthX + 0.5, curLyt.roomH - 0.15, originX, originY, z);
        ctx.save();
        pathIsoDiamond(ctx, curLyt.doorSouthX, curLyt.roomH - 1, 1, 1, originX, originY, z);
        ctx.fillStyle = 'rgba(15, 118, 110, 0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 118, 110, 0.42)';
        ctx.lineWidth = 1.1 * z;
        ctx.stroke();
        ctx.fillStyle = '#0f766e';
        ctx.font = `bold ${Math.max(7, Math.round(8 * z))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('DOOR', entPt.sx, entPt.sy + 4 * z);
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

      // Founder animated 2.5D character: stands on center rug when idle, works cleanly at workstation when active
      const founderTarget = st.isTraining
        ? curLyt.founderStudyTile
        : st.isBuilding
        ? curLyt.founderDeskTile
        : curLyt.founderIdleTile;
      const founderMode = st.isBuilding || st.isTraining ? 'working' : 'idle';
      ops.push({
        depth: founderTarget.x + 0.5 + (founderTarget.y + 0.5) + 0.04,
        tie: 5,
        draw: () => {
          const pt = gridToScreen(
            founderTarget.x + 0.5,
            founderTarget.y + 0.5,
            originX,
            originY,
            z
          );
          drawIsoFounder(ctx, {
            variant: curLyt.founderVariant,
            mode: founderMode,
            cx: pt.sx,
            cy: pt.sy,
            zoom: z,
            tSec,
          });
        },
      });

      ops.sort((a, b) => a.depth - b.depth || a.tie - b.tie);
      for (const op of ops) op.draw();

      // Optional QA Visual Room Audit Debug Overlay (never drawn in normal gameplay)
      if (curDebug) {
        const physModel = buildPhysicalStageAsVirtualOffice(curStageIdx, st);
        const audit = getCachedRoomAudit(physModel.office, physModel.room, physModel.roomFunction);
        drawRoomDebugOverlay(ctx, audit, originX, originY, z, curVi);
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
            const dx = e.clientX - dragPanRef.current.startX;
            const dy = e.clientY - dragPanRef.current.startY;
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
            zoom: Math.min(1.9, Math.max(0.6, Number((cam.zoom + delta).toFixed(2)))),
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
              zoom: Math.max(0.6, Number((cam.zoom - 0.14).toFixed(2))),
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
          onClick={() => setCamera({ panX: 0, panY: 0, zoom: 1.05 })}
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
