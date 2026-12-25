import type { GameSpeedMultiplier } from '../core/clock/gameClock';
import type { PhysicalNeighborhoodLayout } from './physicalNeighborhoodLayout';
import type { WorldRect } from './urbanCityLayout';

export type CardinalDir = 'N' | 'S' | 'E' | 'W';
export type IsoFacingDir = 'NE' | 'SE' | 'SW' | 'NW';

export type VehicleArchetype =
  | 'compact_car'
  | 'compact_hatch'
  | 'sedan'
  | 'small_suv'
  | 'delivery_van'
  | 'scooter'
  | 'motorcycle'
  | 'bicycle';

export type VehicleMotionState =
  | 'cruising'
  | 'slowing'
  | 'stopped_vehicle'
  | 'stopped_crosswalk'
  | 'stopped_intersection';

export type PedestrianVariant =
  | 'commuter_backpack'
  | 'coffee_walker'
  | 'ochre_jacket'
  | 'tote_shopper'
  | 'casual_hoodie'
  | 'park_stroller';

export type PedestrianMotionState =
  | 'walking'
  | 'waiting_crosswalk'
  | 'crossing'
  | 'pausing';

export interface PhysicalAmbientConfig {
  /** Maximum simultaneous moving vehicles across the 83.6x78 neighborhood */
  maxVehicles: number;
  /** Maximum simultaneous walking pedestrians (including paired companions) */
  maxPedestrians: number;
  /** Probability [0..1] that a pedestrian spawn creates a paired walking duo */
  pairSpawnChance: number;
  /** Fixed simulation timestep in seconds (rendering interpolates between steps) */
  fixedStepSec: number;
  /** Minimum bumper-to-bumper following gap in world tiles */
  minVehicleFollowGapTiles: number;
  /** Lookahead distance for vehicles to detect & decelerate for a car ahead */
  vehicleLookaheadTiles: number;
  /** Distance before intersection center to stop for occupied crosswalks / cross-traffic */
  crosswalkStopDistanceTiles: number;
  /** Distance an oncoming moving vehicle must be away before a pedestrian starts crossing */
  pedestrianSafeVehicleGapTiles: number;
  /** Maximum wait before anti-deadlock intersection yield release (seconds) */
  intersectionDeadlockTimeoutSec: number;
  /** Clamped visual ambient time scale per authoritative GameClock speedMultiplier */
  ambientSpeedScale: Record<GameSpeedMultiplier, number>;
  /** Base cruising speeds (world tiles / sec) per vehicle archetype */
  vehicleSpeedByType: Record<VehicleArchetype, number>;
  /** Base walking speed range (world tiles / sec) for pedestrians */
  pedestrianSpeedRange: [number, number];
}

export const DEFAULT_PHYSICAL_AMBIENT_CONFIG: PhysicalAmbientConfig = {
  maxVehicles: 16,
  maxPedestrians: 32,
  pairSpawnChance: 0.30,
  fixedStepSec: 1 / 30,
  minVehicleFollowGapTiles: 1.45,
  vehicleLookaheadTiles: 4.2,
  crosswalkStopDistanceTiles: 1.05,
  pedestrianSafeVehicleGapTiles: 3.0,
  intersectionDeadlockTimeoutSec: 4.5,
  ambientSpeedScale: {
    0: 0,
    0.25: 0.55,
    0.5: 0.78,
    1: 1.0,
    2: 1.45,
    4: 1.95,
  },
  vehicleSpeedByType: {
    compact_car: 2.65,
    compact_hatch: 2.55,
    sedan: 2.75,
    small_suv: 2.45,
    delivery_van: 2.1,
    scooter: 2.85,
    motorcycle: 3.15,
    bicycle: 1.55,
  },
  pedestrianSpeedRange: [0.76, 1.08],
};

export interface VehicleStyleSpec {
  archetype: VehicleArchetype;
  halfLen: number;
  halfWid: number;
  bodyHeightZ: number;
  cabinHeightZ: number;
  colorA: string;
  colorB: string;
  colorAccent: string;
}

const VEHICLE_PALETTES: VehicleStyleSpec[] = [
  // Compact city car — soft ivory & warm navy roof
  {
    archetype: 'compact_car',
    halfLen: 0.58,
    halfWid: 0.30,
    bodyHeightZ: 5.9,
    cabinHeightZ: 5.3,
    colorA: '#e5dec9',
    colorB: '#bfb69e',
    colorAccent: '#48627a',
  },
  // Compact city car — dusty coral
  {
    archetype: 'compact_car',
    halfLen: 0.58,
    halfWid: 0.30,
    bodyHeightZ: 5.9,
    cabinHeightZ: 5.3,
    colorA: '#d4826a',
    colorB: '#a85f4a',
    colorAccent: '#f2e6d8',
  },
  // Sage green & cream hood compact hatchback
  {
    archetype: 'compact_hatch',
    halfLen: 0.64,
    halfWid: 0.31,
    bodyHeightZ: 6.2,
    cabinHeightZ: 5.6,
    colorA: '#8da889',
    colorB: '#6a8467',
    colorAccent: '#efe6c9',
  },
  // Warm cream & sky compact hatchback
  {
    archetype: 'compact_hatch',
    halfLen: 0.64,
    halfWid: 0.31,
    bodyHeightZ: 6.2,
    cabinHeightZ: 5.6,
    colorA: '#8db2c4',
    colorB: '#668b9e',
    colorAccent: '#e6edf0',
  },
  // Terracotta city sedan
  {
    archetype: 'sedan',
    halfLen: 0.76,
    halfWid: 0.33,
    bodyHeightZ: 5.8,
    cabinHeightZ: 5.0,
    colorA: '#c97c5b',
    colorB: '#9e5a3e',
    colorAccent: '#e09b79',
  },
  // Warm ochre city sedan
  {
    archetype: 'sedan',
    halfLen: 0.76,
    halfWid: 0.33,
    bodyHeightZ: 5.8,
    cabinHeightZ: 5.0,
    colorA: '#d4b375',
    colorB: '#ab8b4f',
    colorAccent: '#ead19c',
  },
  // Deep steel-blue sedan
  {
    archetype: 'sedan',
    halfLen: 0.76,
    halfWid: 0.33,
    bodyHeightZ: 5.8,
    cabinHeightZ: 5.0,
    colorA: '#5c7894',
    colorB: '#415970',
    colorAccent: '#86a2bd',
  },
  // Burgundy sedan
  {
    archetype: 'sedan',
    halfLen: 0.76,
    halfWid: 0.33,
    bodyHeightZ: 5.8,
    cabinHeightZ: 5.0,
    colorA: '#9a5458',
    colorB: '#733b3f',
    colorAccent: '#ba7a7d',
  },
  // Slate charcoal urban mini-SUV
  {
    archetype: 'small_suv',
    halfLen: 0.72,
    halfWid: 0.35,
    bodyHeightZ: 6.8,
    cabinHeightZ: 6.4,
    colorA: '#647382',
    colorB: '#495663',
    colorAccent: '#8292a3',
  },
  // Olive urban mini-SUV
  {
    archetype: 'small_suv',
    halfLen: 0.72,
    halfWid: 0.35,
    bodyHeightZ: 6.8,
    cabinHeightZ: 6.4,
    colorA: '#7a8a6c',
    colorB: '#59684d',
    colorAccent: '#9aa88c',
  },
  // Forest teal SUV
  {
    archetype: 'small_suv',
    halfLen: 0.72,
    halfWid: 0.35,
    bodyHeightZ: 6.8,
    cabinHeightZ: 6.4,
    colorA: '#4e7d7a',
    colorB: '#385e5c',
    colorAccent: '#78a8a4',
  },
  // Cream & teal neighborhood delivery van
  {
    archetype: 'delivery_van',
    halfLen: 0.86,
    halfWid: 0.36,
    bodyHeightZ: 7.4,
    cabinHeightZ: 7.8,
    colorA: '#f2ece0',
    colorB: '#d1cabd',
    colorAccent: '#3a827d',
  },
  // Warm sand & terracotta parcel van
  {
    archetype: 'delivery_van',
    halfLen: 0.86,
    halfWid: 0.36,
    bodyHeightZ: 7.4,
    cabinHeightZ: 7.8,
    colorA: '#ebe3d3',
    colorB: '#c8beac',
    colorAccent: '#c46a49',
  },
  // Mint urban scooter with rider
  {
    archetype: 'scooter',
    halfLen: 0.44,
    halfWid: 0.19,
    bodyHeightZ: 5.2,
    cabinHeightZ: 4.0,
    colorA: '#7cc2a5',
    colorB: '#4f9678',
    colorAccent: '#d97757',
  },
  // Warm mustard urban scooter with rider
  {
    archetype: 'scooter',
    halfLen: 0.44,
    halfWid: 0.19,
    bodyHeightZ: 5.2,
    cabinHeightZ: 4.0,
    colorA: '#d9b15f',
    colorB: '#ad893d',
    colorAccent: '#3e5e78',
  },
  // Crimson commuter motorcycle with rider
  {
    archetype: 'motorcycle',
    halfLen: 0.48,
    halfWid: 0.20,
    bodyHeightZ: 5.6,
    cabinHeightZ: 4.4,
    colorA: '#b84a45',
    colorB: '#87312d',
    colorAccent: '#364152',
  },
  // Slate cobalt motorcycle with rider
  {
    archetype: 'motorcycle',
    halfLen: 0.48,
    halfWid: 0.20,
    bodyHeightZ: 5.6,
    cabinHeightZ: 4.4,
    colorA: '#4b6c8f',
    colorB: '#334d69',
    colorAccent: '#c47b49',
  },
  // Teal commuter bicycle with cyclist
  {
    archetype: 'bicycle',
    halfLen: 0.38,
    halfWid: 0.16,
    bodyHeightZ: 4.6,
    cabinHeightZ: 3.6,
    colorA: '#4d918b',
    colorB: '#366b66',
    colorAccent: '#d99a4e',
  },
  // Terracotta commuter bicycle with cyclist
  {
    archetype: 'bicycle',
    halfLen: 0.38,
    halfWid: 0.16,
    bodyHeightZ: 4.6,
    cabinHeightZ: 3.6,
    colorA: '#c26d55',
    colorB: '#944d39',
    colorAccent: '#587894',
  },
];

export interface PedestrianAppearance {
  variant: PedestrianVariant;
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'beanie' | 'curly' | 'ponytail' | 'bob';
  topColor: string;
  topShade: string;
  bottomColor: string;
  accessory: 'none' | 'backpack' | 'coffee' | 'tote';
}

const PEDESTRIAN_APPEARANCES: PedestrianAppearance[] = [
  // Commuter with grey beanie, teal hoodie & brown backpack
  {
    variant: 'commuter_backpack',
    skinTone: '#f2c7a5',
    hairColor: '#4c382c',
    hairStyle: 'beanie',
    topColor: '#5c918e',
    topShade: '#426e6b',
    bottomColor: '#364556',
    accessory: 'backpack',
  },
  // Curly hair walker in olive sweater with coffee cup
  {
    variant: 'coffee_walker',
    skinTone: '#c68c63',
    hairColor: '#3c2a21',
    hairStyle: 'curly',
    topColor: '#81965f',
    topShade: '#607245',
    bottomColor: '#3e4249',
    accessory: 'coffee',
  },
  // Ponytail walker in warm ochre quilted jacket
  {
    variant: 'ochre_jacket',
    skinTone: '#f5cfb0',
    hairColor: '#d9b166',
    hairStyle: 'ponytail',
    topColor: '#d49d4f',
    topShade: '#ac7934',
    bottomColor: '#537391',
    accessory: 'none',
  },
  // Bob hair shopper in pale butter cardigan with canvas tote
  {
    variant: 'tote_shopper',
    skinTone: '#f3ccb0',
    hairColor: '#2c3542',
    hairStyle: 'bob',
    topColor: '#e8d78b',
    topShade: '#c4b164',
    bottomColor: '#3c4a61',
    accessory: 'tote',
  },
  // Casual blue hoodie walker
  {
    variant: 'casual_hoodie',
    skinTone: '#e8bc96',
    hairColor: '#694732',
    hairStyle: 'short',
    topColor: '#54789c',
    topShade: '#3d5a78',
    bottomColor: '#b5a282',
    accessory: 'none',
  },
  // Terracotta jacket park stroller
  {
    variant: 'park_stroller',
    skinTone: '#9e6a47',
    hairColor: '#241c19',
    hairStyle: 'curly',
    topColor: '#c77c72',
    topShade: '#9e5a52',
    bottomColor: '#435366',
    accessory: 'tote',
  },
  // Coral commuter with backpack
  {
    variant: 'commuter_backpack',
    skinTone: '#f0c4a0',
    hairColor: '#3b2b23',
    hairStyle: 'short',
    topColor: '#cf745b',
    topShade: '#a4543e',
    bottomColor: '#3f4957',
    accessory: 'backpack',
  },
  // Sage jacket coffee walker
  {
    variant: 'coffee_walker',
    skinTone: '#e6b892',
    hairColor: '#2d3138',
    hairStyle: 'bob',
    topColor: '#729c78',
    topShade: '#537858',
    bottomColor: '#4c515c',
    accessory: 'coffee',
  },
  // Burgundy knit sweater commuter
  {
    variant: 'commuter_backpack',
    skinTone: '#d9a47e',
    hairColor: '#231b18',
    hairStyle: 'ponytail',
    topColor: '#9c525e',
    topShade: '#753943',
    bottomColor: '#374151',
    accessory: 'backpack',
  },
  // Warm cream trench & tote walker
  {
    variant: 'tote_shopper',
    skinTone: '#f4cfb3',
    hairColor: '#6b4a33',
    hairStyle: 'bob',
    topColor: '#dfd3bc',
    topShade: '#b8aa91',
    bottomColor: '#4a5568',
    accessory: 'tote',
  },
  // Navy windbreaker coffee walker
  {
    variant: 'coffee_walker',
    skinTone: '#b07954',
    hairColor: '#1f1917',
    hairStyle: 'short',
    topColor: '#3e5c7a',
    topShade: '#2b4259',
    bottomColor: '#8c7d65',
    accessory: 'coffee',
  },
  // Mustard beanie casual walker
  {
    variant: 'casual_hoodie',
    skinTone: '#ecc29f',
    hairColor: '#52392b',
    hairStyle: 'beanie',
    topColor: '#cfa24a',
    topShade: '#a67e32',
    bottomColor: '#354354',
    accessory: 'none',
  },
  // Dusty lavender cardigan stroller
  {
    variant: 'park_stroller',
    skinTone: '#f2caa8',
    hairColor: '#3a2b24',
    hairStyle: 'ponytail',
    topColor: '#8d7ea6',
    topShade: '#6b5d82',
    bottomColor: '#465261',
    accessory: 'tote',
  },
  // Forest green parka backpacker
  {
    variant: 'commuter_backpack',
    skinTone: '#cf956b',
    hairColor: '#261e1a',
    hairStyle: 'curly',
    topColor: '#4a755b',
    topShade: '#355742',
    bottomColor: '#434b57',
    accessory: 'backpack',
  },
  // Sky-blue oxford shirt walker
  {
    variant: 'ochre_jacket',
    skinTone: '#f5d2b5',
    hairColor: '#8a6240',
    hairStyle: 'short',
    topColor: '#76a4c2',
    topShade: '#56819e',
    bottomColor: '#3e4756',
    accessory: 'coffee',
  },
  // Charcoal blazer urban commuter
  {
    variant: 'tote_shopper',
    skinTone: '#8f5e3e',
    hairColor: '#1d1715',
    hairStyle: 'bob',
    topColor: '#545d6b',
    topShade: '#3b434f',
    bottomColor: '#9c8c72',
    accessory: 'tote',
  },
];

// ============================================================================
// AUTHORITATIVE ROAD LANE NETWORK GRAPH (derived 100% from PhysicalNeighborhoodLayout)
// ============================================================================

export interface RoadIntersectionNode {
  id: string;
  col: number;
  row: number;
  bounds: WorldRect;
  cx: number;
  cy: number;
  /** Crosswalk IDs framing the 4 sides of this intersection */
  crosswalkIds: Record<CardinalDir, string>;
}

export interface RoadStraightSegment {
  id: string;
  axis: 'NS' | 'EW';
  roadIndex: number;
  dir: CardinalDir;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  length: number;
  headingRad: number;
  /** Intersection entered at end of this segment (null if exiting map perimeter) */
  toIntersectionId: string | null;
  /** Intersection left at start of this segment (null if entering from map perimeter) */
  fromIntersectionId: string | null;
  /** Crosswalk traversed right at the start (exiting fromIntersection) */
  startCrosswalkId: string | null;
  /** Crosswalk reached right at the end (approaching toIntersection) */
  endCrosswalkId: string | null;
  /** True if segment enters from outer map edge */
  isEntryPortal: boolean;
  /** True if segment exits off outer map edge */
  isExitPortal: boolean;
}

export interface RoadTurnArc {
  id: string;
  intersectionId: string;
  fromSegId: string;
  toSegId: string;
  fromDir: CardinalDir;
  toDir: CardinalDir;
  turnKind: 'straight' | 'right' | 'left';
  p0x: number;
  p0y: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  length: number;
  entryCrosswalkId: string;
  exitCrosswalkId: string;
}

export interface RoadCrosswalkZone {
  id: string;
  intersectionId: string;
  side: CardinalDir;
  axis: 'NS' | 'EW';
  bounds: WorldRect;
  cx: number;
  cy: number;
  /** Road index whose moving vehicles cross this zebra strip */
  roadAxis: 'NS' | 'EW';
  roadIndex: number;
}

export interface RoadNetworkGraph {
  intersections: RoadIntersectionNode[];
  intersectionById: Map<string, RoadIntersectionNode>;
  segments: RoadStraightSegment[];
  segmentById: Map<string, RoadStraightSegment>;
  entrySegmentIds: string[];
  turnsByFromSegment: Map<string, RoadTurnArc[]>;
  crosswalks: RoadCrosswalkZone[];
  crosswalkById: Map<string, RoadCrosswalkZone>;
}

// ============================================================================
// AUTHORITATIVE PEDESTRIAN WALKABLE GRAPH (derived 100% from PhysicalNeighborhoodLayout)
// ============================================================================

export type PedNodeKind =
  | 'sidewalk_corner'
  | 'crosswalk_curb'
  | 'sidewalk_mid'
  | 'building_entrance'
  | 'park_plaza'
  | 'perimeter_entry';

export interface PedGraphNode {
  id: string;
  x: number;
  y: number;
  kind: PedNodeKind;
  /** Whether standing here is on raised curb (Z = curbH) or crosswalk asphalt (Z = 0) */
  elevatedCurb: boolean;
  crosswalkId?: string;
  buildingId?: string;
  parcelId?: string;
}

export interface PedGraphEdge {
  to: string;
  cost: number;
  kind: 'sidewalk' | 'crosswalk' | 'walkway' | 'park_path';
  crosswalkId?: string;
}

export interface PedestrianNavGraph {
  nodes: PedGraphNode[];
  nodeById: Map<string, PedGraphNode>;
  adj: Map<string, PedGraphEdge[]>;
  edgeByPair: Map<string, PedGraphEdge>;
  perimeterEntryIds: string[];
  destinationIds: string[];
}

export interface AmbientVehicle {
  id: string;
  style: VehicleStyleSpec;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  headingRad: number;
  prevHeadingRad: number;
  speed: number;
  maxSpeed: number;
  state: VehicleMotionState;
  braking: boolean;
  /** Currently driving along a straight lane segment OR executing a smooth Bezier intersection turn */
  phase: 'segment' | 'turn';
  segmentId: string;
  segmentDist: number;
  activeTurn: RoadTurnArc | null;
  plannedTurn: RoadTurnArc | null;
  turnDist: number;
  waitTimerSec: number;
  /** Tracks continuous stationary duration for controlled deadlock detection */
  stuckSec: number;
  /** Tracks which intersection this vehicle currently holds occupancy on */
  occupiedIntersectionId: string | null;
  depthBucket: 'behind_apt' | 'front_apt';
}

export interface AmbientPedestrian {
  id: string;
  appearance: PedestrianAppearance;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  desiredVx: number;
  desiredVy: number;
  headingRad: number;
  prevHeadingRad: number;
  facingDir: IsoFacingDir;
  walkPhase: number;
  prevWalkPhase: number;
  speed: number;
  prevSpeed: number;
  baseSpeed: number;
  state: PedestrianMotionState;
  pauseTimerSec: number;
  waitTimerSec: number;
  path: string[];
  pathIdx: number;
  pathVersion: number;
  segProgress: number;
  activeCrosswalkId: string | null;
  /** Subtle lateral offset along sidewalk for passing & walking pairs */
  lateralOffset: number;
  targetLateralOffset: number;
  /** Continuous world-space lateral displacement vector (eliminates corner/turnaround snapping) */
  latWorldX: number;
  latWorldY: number;
  /** Smoothly decaying residual offset used to preserve exact world position on mid-route replan */
  rejoinOffsetX: number;
  rejoinOffsetY: number;
  /** Hysteresis timer & direction for oscillation-free pedestrian-to-pedestrian passing */
  avoidanceHoldSec: number;
  avoidanceDir: -1 | 0 | 1;
  pairGroupId: string | null;
  pairRole: 'solo' | 'leader' | 'companion';
  leaderId: string | null;
  elevatedCurb: boolean;
  tripsCompleted: number;
  depthBucket: 'behind_apt' | 'front_apt';
}

export interface InterpolatedVehicle {
  id: string;
  style: VehicleStyleSpec;
  x: number;
  y: number;
  headingRad: number;
  speed: number;
  braking: boolean;
  state: VehicleMotionState;
  phase: 'segment' | 'turn';
  depthBucket: 'behind_apt' | 'front_apt';
}

export interface InterpolatedPedestrian {
  id: string;
  appearance: PedestrianAppearance;
  x: number;
  y: number;
  vx: number;
  vy: number;
  moveSpeed: number;
  headingRad: number;
  facingDir: IsoFacingDir;
  walkPhase: number;
  state: PedestrianMotionState;
  elevatedCurb: boolean;
  depthBucket: 'behind_apt' | 'front_apt';
}

export interface AmbientRenderSnapshot {
  vehicles: InterpolatedVehicle[];
  pedestrians: InterpolatedPedestrian[];
}

export interface AmbientValidationReport {
  valid: boolean;
  errors: string[];
  metrics: {
    vehicleCount: number;
    pedestrianCount: number;
    turningVehicles: number;
    stoppedVehicles: number;
    crossingPedestrians: number;
    waitingPedestrians: number;
    simTimeSec: number;
  };
}

// ============================================================================
// DETERMINISTIC PRNG (so ambient tests & initial world seeding are reproducible)
// ============================================================================

class SeededRng {
  private s: number;
  constructor(seed = 20260601) {
    this.s = seed >>> 0;
    if (this.s === 0) this.s = 1337;
  }
  next(): number {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)]!;
  }
}

function dirToHeadingRad(dir: CardinalDir): number {
  switch (dir) {
    case 'E':
      return 0;
    case 'S':
      return Math.PI * 0.5;
    case 'W':
      return Math.PI;
    case 'N':
      return -Math.PI * 0.5;
  }
}

function oppositeDir(dir: CardinalDir): CardinalDir {
  switch (dir) {
    case 'E':
      return 'W';
    case 'W':
      return 'E';
    case 'S':
      return 'N';
    case 'N':
      return 'S';
  }
}

function classifyTurn(fromDir: CardinalDir, toDir: CardinalDir): 'straight' | 'right' | 'left' {
  if (fromDir === toDir) return 'straight';
  if (
    (fromDir === 'N' && toDir === 'E') ||
    (fromDir === 'E' && toDir === 'S') ||
    (fromDir === 'S' && toDir === 'W') ||
    (fromDir === 'W' && toDir === 'N')
  ) {
    return 'right';
  }
  return 'left';
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function evalQuadBezier(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  t: number
): { x: number; y: number; headingRad: number } {
  const u = 1 - t;
  const x = u * u * p0x + 2 * u * t * p1x + t * t * p2x;
  const y = u * u * p0y + 2 * u * t * p1y + t * t * p2y;
  const dx = 2 * u * (p1x - p0x) + 2 * t * (p2x - p1x);
  const dy = 2 * u * (p1y - p0y) + 2 * t * (p2y - p1y);
  const headingRad = Math.atan2(dy, dx);
  return { x, y, headingRad };
}

function approxQuadBezierLength(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number
): number {
  let len = 0;
  let lx = p0x;
  let ly = p0y;
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    const pt = evalQuadBezier(p0x, p0y, p1x, p1y, p2x, p2y, i / steps);
    len += Math.hypot(pt.x - lx, pt.y - ly);
    lx = pt.x;
    ly = pt.y;
  }
  return Math.max(0.2, len);
}

/**
 * Classifies whether a ground-plane entity at (x, y) belongs behind or in front of
 * the player's Floor-4 apartment shaft for consistent isometric depth sorting.
 */
function computeEntityDepthBucket(
  x: number,
  y: number,
  playerParcelBounds: WorldRect
): 'behind_apt' | 'front_apt' {
  // Entities strictly South or East of the player's building parcel render in front pass
  if (y > playerParcelBounds.maxY - 0.1 || x > playerParcelBounds.maxX - 0.1) {
    // Only if they are not simultaneously strictly behind the NW/NE upper horizon
    if (x + y > playerParcelBounds.minX + playerParcelBounds.maxY - 1.2) {
      return 'front_apt';
    }
  }
  return 'behind_apt';
}

/**
 * Maps world velocity (vx, vy) into one of the 4 crisp isometric facing directions
 * matching the canonical projection (sx ~ x - y, sy ~ x + y).
 */
export function worldVelToIsoFacing(vx: number, vy: number, fallback: IsoFacingDir = 'SE'): IsoFacingDir {
  if (Math.hypot(vx, vy) < 1e-4) return fallback;
  if (Math.abs(vx) >= Math.abs(vy)) {
    return vx > 0 ? 'SE' : 'NW';
  }
  return vy > 0 ? 'SW' : 'NE';
}

function shortestAngleDiff(a: number, b: number): number {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Derives stable 4-way isometric facing from a continuous world heading angle with
 * ~10° hysteresis around quadrant diagonals so gentle passing maneuvers never flicker facing.
 */
function headingRadToIsoFacing(headingRad: number, current: IsoFacingDir): IsoFacingDir {
  const centers: Record<IsoFacingDir, number> = {
    SE: 0,
    SW: Math.PI * 0.5,
    NW: Math.PI,
    NE: -Math.PI * 0.5,
  };
  const currentDist = Math.abs(shortestAngleDiff(headingRad, centers[current]));
  if (currentDist <= Math.PI * 0.25 + 0.18) {
    return current;
  }
  return worldVelToIsoFacing(Math.cos(headingRad), Math.sin(headingRad), current);
}

// ============================================================================
// GRAPH BUILDERS (CACHED PER PHYSICAL SPACE LAYOUT)
// ============================================================================

const roadGraphCache = new Map<string, RoadNetworkGraph>();
const pedGraphCache = new Map<string, PedestrianNavGraph>();

function layoutKey(layout: PhysicalNeighborhoodLayout): string {
  return `${layout.roomW}x${layout.roomH}_${layout.isHighRiseStage ? 'hq' : 'res'}`;
}

/**
 * Builds the authoritative two-way right-hand road lane & smooth Bezier intersection graph
 * strictly from `PhysicalNeighborhoodLayout.roadsX`, `roadsY`, `intersections`, and `worldBounds`.
 */
export function getPhysicalRoadNetworkGraph(
  layout: PhysicalNeighborhoodLayout
): RoadNetworkGraph {
  const key = layoutKey(layout);
  const cached = roadGraphCache.get(key);
  if (cached) return cached;

  const wb = layout.worldBounds;
  const intersections: RoadIntersectionNode[] = [];
  const intersectionById = new Map<string, RoadIntersectionNode>();
  const crosswalks: RoadCrosswalkZone[] = [];
  const crosswalkById = new Map<string, RoadCrosswalkZone>();

  // Lane centerlines (right-hand drive)
  const laneXSouth = layout.roadsX.map((rx) => {
    const mid = (rx.asphaltMin + rx.asphaltMax) * 0.5;
    const off = rx.kind === 'neighborhood_street' ? 0.54 : 0.46;
    return mid - off; // Heading +Y (S) uses west half
  });
  const laneXNorth = layout.roadsX.map((rx) => {
    const mid = (rx.asphaltMin + rx.asphaltMax) * 0.5;
    const off = rx.kind === 'neighborhood_street' ? 0.54 : 0.46;
    return mid + off; // Heading -Y (N) uses east half
  });
  const laneYEast = layout.roadsY.map((ry) => {
    const mid = (ry.asphaltMin + ry.asphaltMax) * 0.5;
    const off = ry.kind === 'neighborhood_street' ? 0.54 : 0.46;
    return mid + off; // Heading +X (E) uses south half
  });
  const laneYWest = layout.roadsY.map((ry) => {
    const mid = (ry.asphaltMin + ry.asphaltMax) * 0.5;
    const off = ry.kind === 'neighborhood_street' ? 0.54 : 0.46;
    return mid - off; // Heading -X (W) uses north half
  });

  // 1. Register all 16 intersections and their 4 exact painted zebra crosswalk bands
  for (let r = 0; r < layout.roadsY.length; r++) {
    for (let c = 0; c < layout.roadsX.length; c++) {
      const rx = layout.roadsX[c]!;
      const ry = layout.roadsY[r]!;
      const id = `ix_${c}_${r}`;
      const bounds: WorldRect = {
        minX: rx.asphaltMin,
        maxX: rx.asphaltMax,
        minY: ry.asphaltMin,
        maxY: ry.asphaltMax,
      };
      const cwNId = `cw_${id}_N`;
      const cwSId = `cw_${id}_S`;
      const cwWId = `cw_${id}_W`;
      const cwEId = `cw_${id}_E`;

      const node: RoadIntersectionNode = {
        id,
        col: c,
        row: r,
        bounds,
        cx: (bounds.minX + bounds.maxX) * 0.5,
        cy: (bounds.minY + bounds.maxY) * 0.5,
        crosswalkIds: { N: cwNId, S: cwSId, W: cwWId, E: cwEId },
      };
      intersections.push(node);
      intersectionById.set(id, node);

      // Crosswalk bands match physicalNeighborhoodRenderer.ts zebra stripes pixel-for-pixel!
      const cwSpecs: RoadCrosswalkZone[] = [
        {
          id: cwNId,
          intersectionId: id,
          side: 'N',
          axis: 'EW',
          bounds: { minX: bounds.minX, maxX: bounds.maxX, minY: bounds.minY - 0.88, maxY: bounds.minY - 0.08 },
          cx: (bounds.minX + bounds.maxX) * 0.5,
          cy: bounds.minY - 0.49,
          roadAxis: 'NS',
          roadIndex: c,
        },
        {
          id: cwSId,
          intersectionId: id,
          side: 'S',
          axis: 'EW',
          bounds: { minX: bounds.minX, maxX: bounds.maxX, minY: bounds.maxY + 0.08, maxY: bounds.maxY + 0.88 },
          cx: (bounds.minX + bounds.maxX) * 0.5,
          cy: bounds.maxY + 0.49,
          roadAxis: 'NS',
          roadIndex: c,
        },
        {
          id: cwWId,
          intersectionId: id,
          side: 'W',
          axis: 'NS',
          bounds: { minX: bounds.minX - 0.88, maxX: bounds.minX - 0.08, minY: bounds.minY, maxY: bounds.maxY },
          cx: bounds.minX - 0.49,
          cy: (bounds.minY + bounds.maxY) * 0.5,
          roadAxis: 'EW',
          roadIndex: r,
        },
        {
          id: cwEId,
          intersectionId: id,
          side: 'E',
          axis: 'NS',
          bounds: { minX: bounds.maxX + 0.08, maxX: bounds.maxX + 0.88, minY: bounds.minY, maxY: bounds.maxY },
          cx: bounds.maxX + 0.49,
          cy: (bounds.minY + bounds.maxY) * 0.5,
          roadAxis: 'EW',
          roadIndex: r,
        },
      ];
      for (const cw of cwSpecs) {
        crosswalks.push(cw);
        crosswalkById.set(cw.id, cw);
      }
    }
  }

  const segments: RoadStraightSegment[] = [];
  const segmentById = new Map<string, RoadStraightSegment>();
  const entrySegmentIds: string[] = [];

  const registerSegment = (seg: RoadStraightSegment) => {
    segments.push(seg);
    segmentById.set(seg.id, seg);
    if (seg.isEntryPortal) entrySegmentIds.push(seg.id);
  };

  // Helper to fetch intersection node
  const getIx = (c: number, r: number) => intersectionById.get(`ix_${c}_${r}`)!;

  // 2. Build NS straight lane segments (Southbound & Northbound) between perimeter & intersections
  const edgePad = 1.4; // Spawn/despawn slightly inside outer road ends so cars stay within worldBounds
  for (let c = 0; c < layout.roadsX.length; c++) {
    const xS = laneXSouth[c]!;
    const xN = laneXNorth[c]!;
    const nRows = layout.roadsY.length;

    // Southbound (+Y): [wb.minY -> ix(c,0).minY], [ix(c,r).maxY -> ix(c,r+1).minY], [ix(c,nRows-1).maxY -> wb.maxY]
    for (let k = 0; k <= nRows; k++) {
      const fromIx = k === 0 ? null : getIx(c, k - 1);
      const toIx = k === nRows ? null : getIx(c, k);
      const y0 = fromIx ? fromIx.bounds.maxY : wb.minY + edgePad;
      const y1 = toIx ? toIx.bounds.minY : wb.maxY - edgePad;
      const id = `seg_NS_${c}_S_${k}`;
      registerSegment({
        id,
        axis: 'NS',
        roadIndex: c,
        dir: 'S',
        startX: xS,
        startY: y0,
        endX: xS,
        endY: y1,
        length: Math.max(0.5, Math.abs(y1 - y0)),
        headingRad: dirToHeadingRad('S'),
        fromIntersectionId: fromIx?.id ?? null,
        toIntersectionId: toIx?.id ?? null,
        startCrosswalkId: fromIx ? fromIx.crosswalkIds.S : null,
        endCrosswalkId: toIx ? toIx.crosswalkIds.N : null,
        isEntryPortal: k === 0,
        isExitPortal: k === nRows,
      });
    }

    // Northbound (-Y): [wb.maxY -> ix(c,nRows-1).maxY], ..., [ix(c,0).minY -> wb.minY]
    for (let k = nRows; k >= 0; k--) {
      const fromIx = k === nRows ? null : getIx(c, k);
      const toIx = k === 0 ? null : getIx(c, k - 1);
      const y0 = fromIx ? fromIx.bounds.minY : wb.maxY - edgePad;
      const y1 = toIx ? toIx.bounds.maxY : wb.minY + edgePad;
      const id = `seg_NS_${c}_N_${k}`;
      registerSegment({
        id,
        axis: 'NS',
        roadIndex: c,
        dir: 'N',
        startX: xN,
        startY: y0,
        endX: xN,
        endY: y1,
        length: Math.max(0.5, Math.abs(y1 - y0)),
        headingRad: dirToHeadingRad('N'),
        fromIntersectionId: fromIx?.id ?? null,
        toIntersectionId: toIx?.id ?? null,
        startCrosswalkId: fromIx ? fromIx.crosswalkIds.N : null,
        endCrosswalkId: toIx ? toIx.crosswalkIds.S : null,
        isEntryPortal: k === nRows,
        isExitPortal: k === 0,
      });
    }
  }

  // 3. Build EW straight lane segments (Eastbound & Westbound)
  for (let r = 0; r < layout.roadsY.length; r++) {
    const yE = laneYEast[r]!;
    const yW = laneYWest[r]!;
    const nCols = layout.roadsX.length;

    // Eastbound (+X)
    for (let k = 0; k <= nCols; k++) {
      const fromIx = k === 0 ? null : getIx(k - 1, r);
      const toIx = k === nCols ? null : getIx(k, r);
      const x0 = fromIx ? fromIx.bounds.maxX : wb.minX + edgePad;
      const x1 = toIx ? toIx.bounds.minX : wb.maxX - edgePad;
      const id = `seg_EW_${r}_E_${k}`;
      registerSegment({
        id,
        axis: 'EW',
        roadIndex: r,
        dir: 'E',
        startX: x0,
        startY: yE,
        endX: x1,
        endY: yE,
        length: Math.max(0.5, Math.abs(x1 - x0)),
        headingRad: dirToHeadingRad('E'),
        fromIntersectionId: fromIx?.id ?? null,
        toIntersectionId: toIx?.id ?? null,
        startCrosswalkId: fromIx ? fromIx.crosswalkIds.E : null,
        endCrosswalkId: toIx ? toIx.crosswalkIds.W : null,
        isEntryPortal: k === 0,
        isExitPortal: k === nCols,
      });
    }

    // Westbound (-X)
    for (let k = nCols; k >= 0; k--) {
      const fromIx = k === nCols ? null : getIx(k, r);
      const toIx = k === 0 ? null : getIx(k - 1, r);
      const x0 = fromIx ? fromIx.bounds.minX : wb.maxX - edgePad;
      const x1 = toIx ? toIx.bounds.maxX : wb.minX + edgePad;
      const id = `seg_EW_${r}_W_${k}`;
      registerSegment({
        id,
        axis: 'EW',
        roadIndex: r,
        dir: 'W',
        startX: x0,
        startY: yW,
        endX: x1,
        endY: yW,
        length: Math.max(0.5, Math.abs(x1 - x0)),
        headingRad: dirToHeadingRad('W'),
        fromIntersectionId: fromIx?.id ?? null,
        toIntersectionId: toIx?.id ?? null,
        startCrosswalkId: fromIx ? fromIx.crosswalkIds.W : null,
        endCrosswalkId: toIx ? toIx.crosswalkIds.E : null,
        isEntryPortal: k === nCols,
        isExitPortal: k === 0,
      });
    }
  }

  // 4. Connect every incoming segment to valid outgoing segments (straight, right, left; NO U-turns) via smooth Bezier curves strictly inside the intersection asphalt box!
  const turnsByFromSegment = new Map<string, RoadTurnArc[]>();
  for (const inSeg of segments) {
    if (!inSeg.toIntersectionId) continue;
    const ix = intersectionById.get(inSeg.toIntersectionId)!;
    const outgoing = segments.filter(
      (s) => s.fromIntersectionId === ix.id && s.dir !== oppositeDir(inSeg.dir)
    );
    const arcs: RoadTurnArc[] = [];
    for (const outSeg of outgoing) {
      const turnKind = classifyTurn(inSeg.dir, outSeg.dir);
      const p0x = inSeg.endX;
      const p0y = inSeg.endY;
      const p2x = outSeg.startX;
      const p2y = outSeg.startY;
      // Exact intersection of incoming lane line and outgoing lane line!
      const p1x =
        turnKind === 'straight'
          ? (p0x + p2x) * 0.5
          : inSeg.axis === 'NS'
          ? p0x
          : p2x;
      const p1y =
        turnKind === 'straight'
          ? (p0y + p2y) * 0.5
          : inSeg.axis === 'NS'
          ? p2y
          : p0y;

      const length = approxQuadBezierLength(p0x, p0y, p1x, p1y, p2x, p2y);
      arcs.push({
        id: `turn_${inSeg.id}__${outSeg.id}`,
        intersectionId: ix.id,
        fromSegId: inSeg.id,
        toSegId: outSeg.id,
        fromDir: inSeg.dir,
        toDir: outSeg.dir,
        turnKind,
        p0x,
        p0y,
        p1x,
        p1y,
        p2x,
        p2y,
        length,
        entryCrosswalkId: inSeg.endCrosswalkId!,
        exitCrosswalkId: outSeg.startCrosswalkId!,
      });
    }
    turnsByFromSegment.set(inSeg.id, arcs);
  }

  const graph: RoadNetworkGraph = {
    intersections,
    intersectionById,
    segments,
    segmentById,
    entrySegmentIds,
    turnsByFromSegment,
    crosswalks,
    crosswalkById,
  };
  roadGraphCache.set(key, graph);
  return graph;
}

/**
 * Builds the authoritative pedestrian sidewalk, zebra crosswalk, building entrance walkway,
 * and pocket park path navigation graph strictly from `PhysicalNeighborhoodLayout`.
 */
export function getPhysicalPedestrianNavGraph(
  layout: PhysicalNeighborhoodLayout
): PedestrianNavGraph {
  const key = layoutKey(layout);
  const cached = pedGraphCache.get(key);
  if (cached) return cached;

  const wb = layout.worldBounds;
  const nodes: PedGraphNode[] = [];
  const nodeById = new Map<string, PedGraphNode>();
  const adj = new Map<string, PedGraphEdge[]>();
  const edgeByPair = new Map<string, PedGraphEdge>();
  const perimeterEntryIds: string[] = [];
  const destinationIds: string[] = [];

  const addNode = (n: PedGraphNode): PedGraphNode => {
    if (!nodeById.has(n.id)) {
      nodes.push(n);
      nodeById.set(n.id, n);
      adj.set(n.id, []);
      if (n.kind === 'perimeter_entry') perimeterEntryIds.push(n.id);
      if (n.kind === 'building_entrance' || n.kind === 'park_plaza') destinationIds.push(n.id);
    }
    return nodeById.get(n.id)!;
  };

  const addUndirectedEdge = (
    aId: string,
    bId: string,
    kind: PedGraphEdge['kind'],
    crosswalkId?: string
  ) => {
    const a = nodeById.get(aId);
    const b = nodeById.get(bId);
    if (!a || !b || aId === bId) return;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    // Slight cost preference for sidewalks over crosswalks so pedestrians only cross when needed
    const mult = kind === 'crosswalk' ? 1.35 : 1.0;
    const cost = Math.max(0.1, dist * mult);
    const listA = adj.get(aId)!;
    if (!listA.some((e) => e.to === bId)) {
      const edgeA: PedGraphEdge = { to: bId, cost, kind, crosswalkId };
      listA.push(edgeA);
      edgeByPair.set(`${aId}|${bId}`, edgeA);
    }
    const listB = adj.get(bId)!;
    if (!listB.some((e) => e.to === aId)) {
      const edgeB: PedGraphEdge = { to: aId, cost, kind, crosswalkId };
      listB.push(edgeB);
      edgeByPair.set(`${bId}|${aId}`, edgeB);
    }
  };

  // Clear concrete sidewalk spine coordinates (strictly clear of curb verge tree pits & streetlights!)
  // Inner streets: sidewalk width 1.15, tree pits occupy 0.08..0.52 from asphalt -> spine at 0.84 from asphalt!
  // Outer lanes: sidewalk width 1.00, no tree pits -> spine at 0.56 from asphalt!
  const swXW = layout.roadsX.map((rx) =>
    rx.kind === 'neighborhood_street' ? rx.asphaltMin - 0.84 : rx.asphaltMin - 0.56
  );
  const swXE = layout.roadsX.map((rx) =>
    rx.kind === 'neighborhood_street' ? rx.asphaltMax + 0.84 : rx.asphaltMax + 0.56
  );
  const swYN = layout.roadsY.map((ry) =>
    ry.kind === 'neighborhood_street' ? ry.asphaltMin - 0.84 : ry.asphaltMin - 0.56
  );
  const swYS = layout.roadsY.map((ry) =>
    ry.kind === 'neighborhood_street' ? ry.asphaltMax + 0.84 : ry.asphaltMax + 0.56
  );

  // 1. Create 4 sidewalk corner nodes + 8 zebra crosswalk curb nodes around each of the 16 intersections
  for (let r = 0; r < layout.roadsY.length; r++) {
    for (let c = 0; c < layout.roadsX.length; c++) {
      const rx = layout.roadsX[c]!;
      const ry = layout.roadsY[r]!;
      const ixId = `ix_${c}_${r}`;

      const nwId = `corn_${c}_${r}_NW`;
      const neId = `corn_${c}_${r}_NE`;
      const swId = `corn_${c}_${r}_SW`;
      const seId = `corn_${c}_${r}_SE`;

      addNode({ id: nwId, x: swXW[c]!, y: swYN[r]!, kind: 'sidewalk_corner', elevatedCurb: true });
      addNode({ id: neId, x: swXE[c]!, y: swYN[r]!, kind: 'sidewalk_corner', elevatedCurb: true });
      addNode({ id: swId, x: swXW[c]!, y: swYS[r]!, kind: 'sidewalk_corner', elevatedCurb: true });
      addNode({ id: seId, x: swXE[c]!, y: swYS[r]!, kind: 'sidewalk_corner', elevatedCurb: true });

      // Exact painted zebra crosswalk centerline coordinates
      const cwN_Y = ry.asphaltMin - 0.49;
      const cwS_Y = ry.asphaltMax + 0.49;
      const cwW_X = rx.asphaltMin - 0.49;
      const cwE_X = rx.asphaltMax + 0.49;
      const curbMargin = 0.16;

      // North crosswalk (across NS road c, between NW & NE corners)
      const cwNId = `cw_${ixId}_N`;
      const cwN_W = addNode({
        id: `curb_${cwNId}_W`,
        x: rx.asphaltMin - curbMargin,
        y: cwN_Y,
        kind: 'crosswalk_curb',
        elevatedCurb: true,
        crosswalkId: cwNId,
      });
      const cwN_E = addNode({
        id: `curb_${cwNId}_E`,
        x: rx.asphaltMax + curbMargin,
        y: cwN_Y,
        kind: 'crosswalk_curb',
        elevatedCurb: true,
        crosswalkId: cwNId,
      });
      addUndirectedEdge(nwId, cwN_W.id, 'sidewalk');
      addUndirectedEdge(cwN_W.id, cwN_E.id, 'crosswalk', cwNId);
      addUndirectedEdge(cwN_E.id, neId, 'sidewalk');

      // South crosswalk (across NS road c, between SW & SE corners)
      const cwSId = `cw_${ixId}_S`;
      const cwS_W = addNode({
        id: `curb_${cwSId}_W`,
        x: rx.asphaltMin - curbMargin,
        y: cwS_Y,
        kind: 'crosswalk_curb',
        elevatedCurb: true,
        crosswalkId: cwSId,
      });
      const cwS_E = addNode({
        id: `curb_${cwSId}_E`,
        x: rx.asphaltMax + curbMargin,
        y: cwS_Y,
        kind: 'crosswalk_curb',
        elevatedCurb: true,
        crosswalkId: cwSId,
      });
      addUndirectedEdge(swId, cwS_W.id, 'sidewalk');
      addUndirectedEdge(cwS_W.id, cwS_E.id, 'crosswalk', cwSId);
      addUndirectedEdge(cwS_E.id, seId, 'sidewalk');

      // West crosswalk (across EW road r, between NW & SW corners)
      const cwWId = `cw_${ixId}_W`;
      const cwW_N = addNode({
        id: `curb_${cwWId}_N`,
        x: cwW_X,
        y: ry.asphaltMin - curbMargin,
        kind: 'crosswalk_curb',
        elevatedCurb: true,
        crosswalkId: cwWId,
      });
      const cwW_S = addNode({
        id: `curb_${cwWId}_S`,
        x: cwW_X,
        y: ry.asphaltMax + curbMargin,
        kind: 'crosswalk_curb',
        elevatedCurb: true,
        crosswalkId: cwWId,
      });
      addUndirectedEdge(nwId, cwW_N.id, 'sidewalk');
      addUndirectedEdge(cwW_N.id, cwW_S.id, 'crosswalk', cwWId);
      addUndirectedEdge(cwW_S.id, swId, 'sidewalk');

      // East crosswalk (across EW road r, between NE & SE corners)
      const cwEId = `cw_${ixId}_E`;
      const cwE_N = addNode({
        id: `curb_${cwEId}_N`,
        x: cwE_X,
        y: ry.asphaltMin - curbMargin,
        kind: 'crosswalk_curb',
        elevatedCurb: true,
        crosswalkId: cwEId,
      });
      const cwE_S = addNode({
        id: `curb_${cwEId}_S`,
        x: cwE_X,
        y: ry.asphaltMax + curbMargin,
        kind: 'crosswalk_curb',
        elevatedCurb: true,
        crosswalkId: cwEId,
      });
      addUndirectedEdge(neId, cwE_N.id, 'sidewalk');
      addUndirectedEdge(cwE_N.id, cwE_S.id, 'crosswalk', cwEId);
      addUndirectedEdge(cwE_S.id, seId, 'sidewalk');
    }
  }

  // Helper: collect ordered points along a sidewalk segment so building walkways & park paths splice cleanly in-order!
  interface SidewalkChain {
    axis: 'NS' | 'EW';
    fixedCoord: number;
    startNodeId: string;
    endNodeId: string;
    minT: number;
    maxT: number;
    splices: Array<{ t: number; nodeId: string }>;
  }
  const chains: SidewalkChain[] = [];

  // Perimeter sidewalk entry portals + block-face sidewalk chains along NS roads
  const nCols = layout.roadsX.length;
  const nRows = layout.roadsY.length;
  const edgePad = 1.6;

  for (let c = 0; c < nCols; c++) {
    for (const side of ['W', 'E'] as const) {
      const fx = side === 'W' ? swXW[c]! : swXE[c]!;
      const topEntry = addNode({
        id: `perim_NS_${c}_${side}_N`,
        x: fx,
        y: wb.minY + edgePad,
        kind: 'perimeter_entry',
        elevatedCurb: true,
      });
      const botEntry = addNode({
        id: `perim_NS_${c}_${side}_S`,
        x: fx,
        y: wb.maxY - edgePad,
        kind: 'perimeter_entry',
        elevatedCurb: true,
      });
      const firstCornerId = `corn_${c}_0_N${side}`;
      const lastCornerId = `corn_${c}_${nRows - 1}_S${side}`;

      chains.push({
        axis: 'NS',
        fixedCoord: fx,
        startNodeId: topEntry.id,
        endNodeId: firstCornerId,
        minT: topEntry.y,
        maxT: nodeById.get(firstCornerId)!.y,
        splices: [],
      });
      for (let r = 0; r < nRows - 1; r++) {
        const aId = `corn_${c}_${r}_S${side}`;
        const bId = `corn_${c}_${r + 1}_N${side}`;
        chains.push({
          axis: 'NS',
          fixedCoord: fx,
          startNodeId: aId,
          endNodeId: bId,
          minT: nodeById.get(aId)!.y,
          maxT: nodeById.get(bId)!.y,
          splices: [],
        });
      }
      chains.push({
        axis: 'NS',
        fixedCoord: fx,
        startNodeId: lastCornerId,
        endNodeId: botEntry.id,
        minT: nodeById.get(lastCornerId)!.y,
        maxT: botEntry.y,
        splices: [],
      });
    }
  }

  // Perimeter sidewalk entry portals + block-face sidewalk chains along EW roads
  for (let r = 0; r < nRows; r++) {
    for (const side of ['N', 'S'] as const) {
      const fy = side === 'N' ? swYN[r]! : swYS[r]!;
      const leftEntry = addNode({
        id: `perim_EW_${r}_${side}_W`,
        x: wb.minX + edgePad,
        y: fy,
        kind: 'perimeter_entry',
        elevatedCurb: true,
      });
      const rightEntry = addNode({
        id: `perim_EW_${r}_${side}_E`,
        x: wb.maxX - edgePad,
        y: fy,
        kind: 'perimeter_entry',
        elevatedCurb: true,
      });
      const firstCornerId = `corn_0_${r}_${side}W`;
      const lastCornerId = `corn_${nCols - 1}_${r}_${side}E`;

      chains.push({
        axis: 'EW',
        fixedCoord: fy,
        startNodeId: leftEntry.id,
        endNodeId: firstCornerId,
        minT: leftEntry.x,
        maxT: nodeById.get(firstCornerId)!.x,
        splices: [],
      });
      for (let c = 0; c < nCols - 1; c++) {
        const aId = `corn_${c}_${r}_${side}E`;
        const bId = `corn_${c + 1}_${r}_${side}W`;
        chains.push({
          axis: 'EW',
          fixedCoord: fy,
          startNodeId: aId,
          endNodeId: bId,
          minT: nodeById.get(aId)!.x,
          maxT: nodeById.get(bId)!.x,
          splices: [],
        });
      }
      chains.push({
        axis: 'EW',
        fixedCoord: fy,
        startNodeId: lastCornerId,
        endNodeId: rightEntry.id,
        minT: nodeById.get(lastCornerId)!.x,
        maxT: rightEntry.x,
        splices: [],
      });
    }
  }

  // Helper to splice a sidewalk junction onto the nearest matching sidewalk chain
  const spliceToNearestChain = (
    targetAxis: 'NS' | 'EW',
    x: number,
    y: number,
    junctionId: string
  ): PedGraphNode | null => {
    let best: SidewalkChain | null = null;
    let bestDist = Infinity;
    for (const ch of chains) {
      if (ch.axis !== targetAxis) continue;
      const t = targetAxis === 'EW' ? x : y;
      if (t < ch.minT - 0.1 || t > ch.maxT + 0.1) continue;
      const perp = Math.abs((targetAxis === 'EW' ? y : x) - ch.fixedCoord);
      if (perp < bestDist && perp < 4.5) {
        bestDist = perp;
        best = ch;
      }
    }
    if (!best) return null;
    const tClamped = Math.max(best.minT + 0.15, Math.min(best.maxT - 0.15, targetAxis === 'EW' ? x : y));
    const jNode = addNode({
      id: junctionId,
      x: targetAxis === 'EW' ? tClamped : best.fixedCoord,
      y: targetAxis === 'EW' ? best.fixedCoord : tClamped,
      kind: 'sidewalk_mid',
      elevatedCurb: true,
    });
    best.splices.push({ t: tClamped, nodeId: jNode.id });
    return jNode;
  };

  // 2. Connect Player Apartment Ground-Floor Entrance Walkway directly to Willow Street S sidewalk!
  {
    const pe = layout.playerBuildingEntrance;
    const entNode = addNode({
      id: 'dest_player_apartment_entry',
      x: pe.doorX,
      y: pe.stoop.maxY + 0.25,
      kind: 'building_entrance',
      elevatedCurb: true,
      buildingId: 'player_apartment',
    });
    const jNode = spliceToNearestChain('EW', pe.doorX, layout.playerParcelBounds.maxY + 0.3, 'junc_player_entry');
    if (jNode) {
      addUndirectedEdge(jNode.id, entNode.id, 'walkway');
    }
  }

  // 3. Connect inner-ring Residential Building Entrances & Corner Cafés directly to their adjacent sidewalks!
  for (const b of layout.buildings) {
    // Include inner-ring & visible residential entrances as real pedestrian destinations
    const ent = b.entrance;
    const isEW = ent.side === 'N' || ent.side === 'S';
    const standX =
      ent.side === 'W'
        ? ent.stoop.minX - 0.22
        : ent.side === 'E'
        ? ent.stoop.maxX + 0.22
        : ent.doorX;
    const standY =
      ent.side === 'N'
        ? ent.stoop.minY - 0.22
        : ent.side === 'S'
        ? ent.stoop.maxY + 0.22
        : ent.doorY;

    const jNode = spliceToNearestChain(
      isEW ? 'EW' : 'NS',
      standX,
      standY,
      `junc_ent_${b.id}`
    );
    if (jNode) {
      const entNode = addNode({
        id: `dest_ent_${b.id}`,
        x: standX,
        y: standY,
        kind: 'building_entrance',
        elevatedCurb: true,
        buildingId: b.id,
        parcelId: b.parcelId,
      });
      addUndirectedEdge(jNode.id, entNode.id, 'walkway');
    }
  }

  // 4. Connect all Pocket Parks (e.g. Willow Green NE Block) with stone footpaths from all 4 sidewalks into the central stone plaza!
  for (const parcel of layout.parcels) {
    if (parcel.kind !== 'pocket_park') continue;
    const b = parcel.bounds;
    const cx = (b.minX + b.maxX) * 0.5;
    const cy = (b.minY + b.maxY) * 0.5;
    const plaza = addNode({
      id: `dest_park_${parcel.id}`,
      x: cx,
      y: cy,
      kind: 'park_plaza',
      elevatedCurb: true,
      parcelId: parcel.id,
    });
    const jN = spliceToNearestChain('EW', cx, b.minY - 0.3, `junc_park_${parcel.id}_N`);
    const jS = spliceToNearestChain('EW', cx, b.maxY + 0.3, `junc_park_${parcel.id}_S`);
    const jW = spliceToNearestChain('NS', b.minX - 0.3, cy, `junc_park_${parcel.id}_W`);
    const jE = spliceToNearestChain('NS', b.maxX + 0.3, cy, `junc_park_${parcel.id}_E`);
    if (jN) addUndirectedEdge(jN.id, plaza.id, 'park_path');
    if (jS) addUndirectedEdge(jS.id, plaza.id, 'park_path');
    if (jW) addUndirectedEdge(jW.id, plaza.id, 'park_path');
    if (jE) addUndirectedEdge(jE.id, plaza.id, 'park_path');
  }

  // 5. Stitch every sidewalk chain in sorted order through all spliced walkway/park junctions!
  for (const ch of chains) {
    ch.splices.sort((a, b) => a.t - b.t);
    let prevId = ch.startNodeId;
    for (const sp of ch.splices) {
      if (sp.nodeId === prevId) continue;
      addUndirectedEdge(prevId, sp.nodeId, 'sidewalk');
      prevId = sp.nodeId;
    }
    addUndirectedEdge(prevId, ch.endNodeId, 'sidewalk');
  }

  const graph: PedestrianNavGraph = {
    nodes,
    nodeById,
    adj,
    edgeByPair,
    perimeterEntryIds,
    destinationIds,
  };
  pedGraphCache.set(key, graph);
  return graph;
}

/**
 * Fast A* shortest-path search over the authoritative PedestrianNavGraph.
 * Called ONLY on spawn or destination selection — NEVER every render frame.
 */
export function findPedestrianPath(
  graph: PedestrianNavGraph,
  startId: string,
  goalId: string
): string[] {
  if (startId === goalId) return [startId];
  const startNode = graph.nodeById.get(startId);
  const goalNode = graph.nodeById.get(goalId);
  if (!startNode || !goalNode) return [];

  const open: string[] = [startId];
  const inOpen = new Set<string>([startId]);
  const closed = new Set<string>();
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startId, 0]]);
  const fScore = new Map<string, number>([
    [startId, Math.hypot(goalNode.x - startNode.x, goalNode.y - startNode.y)],
  ]);

  while (open.length > 0) {
    let bestIdx = 0;
    let bestF = fScore.get(open[0]!) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(open[i]!) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }
    const current = open[bestIdx]!;
    open.splice(bestIdx, 1);
    inOpen.delete(current);

    if (current === goalId) {
      const path: string[] = [current];
      let cur = current;
      while (cameFrom.has(cur)) {
        cur = cameFrom.get(cur)!;
        path.push(cur);
      }
      path.reverse();
      return path;
    }

    closed.add(current);
    const curG = gScore.get(current) ?? Infinity;
    const edges = graph.adj.get(current) ?? [];
    for (const edge of edges) {
      if (closed.has(edge.to)) continue;
      const tentativeG = curG + edge.cost;
      if (tentativeG < (gScore.get(edge.to) ?? Infinity)) {
        cameFrom.set(edge.to, current);
        gScore.set(edge.to, tentativeG);
        const nb = graph.nodeById.get(edge.to)!;
        fScore.set(edge.to, tentativeG + Math.hypot(goalNode.x - nb.x, goalNode.y - nb.y));
        if (!inOpen.has(edge.to)) {
          open.push(edge.to);
          inOpen.add(edge.to);
        }
      }
    }
  }

  return [];
}

// ============================================================================
// AUTHORITATIVE AMBIENT NEIGHBORHOOD SIMULATION CONTROLLER
// ============================================================================

export interface DailyTrafficTargets {
  hourOfDay: number;
  phase: 'overnight_quiet' | 'morning_ramp' | 'daytime_peak' | 'evening_taper' | 'late_wind_down';
  targetVehicles: number;
  targetPedestrians: number;
  allowNewSpawns: boolean;
  preferBoundaryExit: boolean;
}

/**
 * Authoritative 24-hour neighborhood vehicle & pedestrian population schedule
 * driven strictly by GameClock (`simEpochMs`):
 * - 00:00 – 05:59: Very quiet late-night streets (0–1 vehicle, 1 pedestrian max)
 * - 06:00 – 08:59: Gradual morning ramp-up as the neighborhood wakes up
 * - 09:00 – 16:59: Full normal daytime density
 * - 17:00 – 21:59: Gradual evening taper
 * - 22:00 – 23:59: Quiet wind-down — stop spawning, let existing traffic exit smoothly at map boundaries
 */
export function computeDailyTrafficTargets(
  hourOfDay: number,
  maxVehicles: number,
  maxPedestrians: number
): DailyTrafficTargets {
  const h = ((hourOfDay % 24) + 24) % 24;
  const capV = Math.max(0, Math.round(maxVehicles));
  const capP = Math.max(0, Math.round(maxPedestrians));

  if (h < 6) {
    return {
      hourOfDay: h,
      phase: 'overnight_quiet',
      targetVehicles: capV > 0 ? 1 : 0,
      targetPedestrians: capP > 0 ? 1 : 0,
      allowNewSpawns: true,
      preferBoundaryExit: true,
    };
  }
  if (h < 9) {
    const t = (h - 6) / 3; // 0..1 across 06:00 -> 09:00
    const density = 0.25 + t * 0.7;
    return {
      hourOfDay: h,
      phase: 'morning_ramp',
      targetVehicles: capV > 0 ? Math.max(2, Math.round(capV * density)) : 0,
      targetPedestrians: capP > 0 ? Math.max(3, Math.round(capP * density)) : 0,
      allowNewSpawns: true,
      preferBoundaryExit: false,
    };
  }
  if (h < 17) {
    return {
      hourOfDay: h,
      phase: 'daytime_peak',
      targetVehicles: capV,
      targetPedestrians: capP,
      allowNewSpawns: true,
      preferBoundaryExit: false,
    };
  }
  if (h < 22) {
    const t = (h - 17) / 5; // 0..1 across 17:00 -> 22:00
    const density = 0.92 - t * 0.67; // 0.92 -> 0.25
    return {
      hourOfDay: h,
      phase: 'evening_taper',
      targetVehicles: capV > 0 ? Math.max(2, Math.round(capV * density)) : 0,
      targetPedestrians: capP > 0 ? Math.max(3, Math.round(capP * density)) : 0,
      allowNewSpawns: true,
      preferBoundaryExit: t > 0.55,
    };
  }
  // 22:00 – 23:59: Wind down cleanly without popping entities out of existence
  return {
    hourOfDay: h,
    phase: 'late_wind_down',
    targetVehicles: 0,
    targetPedestrians: 0,
    allowNewSpawns: false,
    preferBoundaryExit: true,
  };
}

export class PhysicalAmbientSimulation {
  readonly layout: PhysicalNeighborhoodLayout;
  readonly roadGraph: RoadNetworkGraph;
  readonly pedGraph: PedestrianNavGraph;
  readonly config: PhysicalAmbientConfig;

  private rng: SeededRng;
  private vehicles: AmbientVehicle[] = [];
  private pedestrians: AmbientPedestrian[] = [];
  private nextVehSeq = 1;
  private nextPedSeq = 1;
  private nextPairSeq = 1;
  private accumulatorSec = 0;
  private pedAccumulatorSec = 0;
  /** Independent 60 Hz real-time fixed timestep for smooth pedestrian locomotion */
  private readonly pedFixedStepSec = 1 / 60;
  private simTimeSec = 0;
  private currentHourOfDay = 9.5;
  private lastSimEpochMs: number | null = null;
  private currentTargets: DailyTrafficTargets = computeDailyTrafficTargets(
    9.5,
    DEFAULT_PHYSICAL_AMBIENT_CONFIG.maxVehicles,
    DEFAULT_PHYSICAL_AMBIENT_CONFIG.maxPedestrians
  );

  /** Map of intersectionId -> array of vehicle IDs currently occupying the intersection box */
  private intersectionOccupants = new Map<string, Set<string>>();
  /** Set of crosswalkIds currently occupied by at least one crossing pedestrian */
  private activeCrosswalks = new Set<string>();

  /** Pre-allocated render snapshot arrays & reusable collections to eliminate GC churn */
  private renderVehicles: InterpolatedVehicle[] = [];
  private renderPedestrians: InterpolatedPedestrian[] = [];
  private readonly renderSnapshotWrapper: AmbientRenderSnapshot = {
    vehicles: this.renderVehicles,
    pedestrians: this.renderPedestrians,
  };
  private readonly pedToRemove = new Set<string>();
  private readonly vehToRemove = new Set<string>();
  private readonly pedById = new Map<string, AmbientPedestrian>();
  private readonly pedSpatialBuckets = new Map<number, AmbientPedestrian[]>();
  private readonly pedSpatialPool: AmbientPedestrian[][] = [];
  private readonly pedSpatialUsedKeys: number[] = [];
  private cafeRoutePtsCache: Array<{ x: number; y: number }> | null = null;

  constructor(
    layout: PhysicalNeighborhoodLayout,
    config: Partial<PhysicalAmbientConfig> = {},
    seed = 20260601
  ) {
    this.layout = layout;
    this.roadGraph = getPhysicalRoadNetworkGraph(layout);
    this.pedGraph = getPhysicalPedestrianNavGraph(layout);
    this.config = {
      ...DEFAULT_PHYSICAL_AMBIENT_CONFIG,
      ...config,
      ambientSpeedScale: {
        ...DEFAULT_PHYSICAL_AMBIENT_CONFIG.ambientSpeedScale,
        ...(config.ambientSpeedScale ?? {}),
      },
      vehicleSpeedByType: {
        ...DEFAULT_PHYSICAL_AMBIENT_CONFIG.vehicleSpeedByType,
        ...(config.vehicleSpeedByType ?? {}),
      },
    };
    this.rng = new SeededRng(seed);
    for (const ix of this.roadGraph.intersections) {
      this.intersectionOccupants.set(ix.id, new Set());
    }
    this.seedInitialPopulation();
  }

  getVehicles(): readonly AmbientVehicle[] {
    return this.vehicles;
  }

  getPedestrians(): readonly AmbientPedestrian[] {
    return this.pedestrians;
  }

  getSimTimeSec(): number {
    return this.simTimeSec;
  }

  /**
   * Populates a natural, well-spaced initial distribution of moving vehicles on inner & outer streets
   * and pedestrians with active A* routes on sidewalks, crosswalks, and pocket parks.
   */
  private seedInitialPopulation(): void {
    // 1. Seed initial vehicles distributed across straight non-exit inner & mid segments
    const candidateSegs = this.roadGraph.segments.filter(
      (s) => !s.isExitPortal && s.length >= 6.5
    );
    const shuffledSegs = [...candidateSegs].sort(() => this.rng.next() - 0.5);
    const targetInitialVehicles = Math.min(this.config.maxVehicles - 2, 10);

    for (const seg of shuffledSegs) {
      if (this.vehicles.length >= targetInitialVehicles) break;
      const dist = this.rng.range(1.6, Math.max(2.0, seg.length - 2.6));
      const pos = this.evalSegmentPos(seg, dist);
      if (this.isVehiclePositionCrowded(pos.x, pos.y, 4.2)) continue;
      this.createVehicleOnSegment(seg, dist);
    }

    // 2. Seed initial pedestrians distributed across inner sidewalks, building walkways & Willow Green Park
    const innerDestinations = this.pedGraph.destinationIds.filter((id) => {
      const n = this.pedGraph.nodeById.get(id)!;
      const pb = this.layout.playerParcelBounds;
      return (
        n.x > pb.minX - 24 &&
        n.x < pb.maxX + 24 &&
        n.y > pb.minY - 22 &&
        n.y < pb.maxY + 22
      );
    });
    const pool = innerDestinations.length >= 8 ? innerDestinations : this.pedGraph.destinationIds;
    const targetInitialPeds = Math.min(this.config.maxPedestrians - 2, 19);

    let guard = 0;
    while (this.pedestrians.length < targetInitialPeds && guard < 120) {
      guard++;
      const startId = this.rng.pick(pool);
      const goalId = this.rng.pick(pool);
      if (startId === goalId) continue;
      const path = findPedestrianPath(this.pedGraph, startId, goalId);
      if (path.length < 4) continue;
      // Place pedestrian mid-route on a non-crosswalk sidewalk edge so initial frame looks naturally mid-stroll!
      const candidateIdx = Math.min(
        path.length - 2,
        Math.max(1, Math.floor(this.rng.range(1, path.length - 1)))
      );
      const nA = this.pedGraph.nodeById.get(path[candidateIdx]!)!;
      const nB = this.pedGraph.nodeById.get(path[candidateIdx + 1]!)!;
      const edge = (this.pedGraph.adj.get(nA.id) ?? []).find((e) => e.to === nB.id);
      if (!edge || edge.kind === 'crosswalk') continue;

      const t = this.rng.range(0.15, 0.85);
      const px = nA.x + (nB.x - nA.x) * t;
      const py = nA.y + (nB.y - nA.y) * t;
      if (this.isPedestrianPositionCrowded(px, py, 2.2)) continue;

      const makePair =
        this.rng.next() < this.config.pairSpawnChance &&
        this.pedestrians.length + 2 <= targetInitialPeds;
      this.spawnPedestrianWithPath(path, candidateIdx, t, makePair);
    }
  }

  private createVehicleOnSegment(seg: RoadStraightSegment, dist: number): AmbientVehicle {
    const style = this.rng.pick(VEHICLE_PALETTES);
    const speedJitter = this.rng.range(0.92, 1.08);
    const maxSpeed = this.config.vehicleSpeedByType[style.archetype] * speedJitter;
    const pos = this.evalSegmentPos(seg, dist);
    const plannedTurn = this.pickNextTurnForSegment(seg);

    const veh: AmbientVehicle = {
      id: `veh_${this.nextVehSeq++}`,
      style,
      x: pos.x,
      y: pos.y,
      prevX: pos.x,
      prevY: pos.y,
      headingRad: seg.headingRad,
      prevHeadingRad: seg.headingRad,
      speed: maxSpeed * 0.85,
      maxSpeed,
      state: 'cruising',
      braking: false,
      phase: 'segment',
      segmentId: seg.id,
      segmentDist: dist,
      activeTurn: null,
      plannedTurn,
      turnDist: 0,
      waitTimerSec: 0,
      stuckSec: 0,
      occupiedIntersectionId: null,
      depthBucket: computeEntityDepthBucket(pos.x, pos.y, this.layout.playerParcelBounds),
    };
    this.vehicles.push(veh);
    return veh;
  }

  private spawnPedestrianWithPath(
    path: string[],
    pathIdx: number,
    segProgress: number,
    asPair: boolean
  ): void {
    const nA = this.pedGraph.nodeById.get(path[pathIdx]!)!;
    const nB = this.pedGraph.nodeById.get(path[pathIdx + 1]!) ?? nA;
    const segDx = nB.x - nA.x;
    const segDy = nB.y - nA.y;
    const segLen = Math.max(0.08, Math.hypot(segDx, segDy));
    const ux = segDx / segLen;
    const uy = segDy / segLen;
    const rx = -uy;
    const ry = ux;
    const headingRad = Math.atan2(uy, ux);
    const facingDir = worldVelToIsoFacing(ux, uy, 'SE');
    const [minSp, maxSp] = this.config.pedestrianSpeedRange;
    const baseSpeed = asPair ? this.rng.range(minSp + 0.04, maxSp - 0.08) : this.rng.range(minSp, maxSp);
    const pairGroupId = asPair ? `pair_${this.nextPairSeq++}` : null;

    const leaderLat = asPair ? -0.13 : 0;
    const leaderLatX = rx * leaderLat;
    const leaderLatY = ry * leaderLat;
    const lx = nA.x + segDx * segProgress + leaderLatX;
    const ly = nA.y + segDy * segProgress + leaderLatY;
    const initialWalkPhase = this.rng.range(0, Math.PI * 2);

    const app1 = this.rng.pick(PEDESTRIAN_APPEARANCES);
    const leaderId = `ped_${this.nextPedSeq++}`;
    const leader: AmbientPedestrian = {
      id: leaderId,
      appearance: app1,
      x: lx,
      y: ly,
      prevX: lx,
      prevY: ly,
      vx: ux * baseSpeed,
      vy: uy * baseSpeed,
      desiredVx: ux * baseSpeed,
      desiredVy: uy * baseSpeed,
      headingRad,
      prevHeadingRad: headingRad,
      facingDir,
      walkPhase: initialWalkPhase,
      prevWalkPhase: initialWalkPhase,
      speed: baseSpeed,
      prevSpeed: baseSpeed,
      baseSpeed,
      state: 'walking',
      pauseTimerSec: 0,
      waitTimerSec: 0,
      path,
      pathIdx,
      pathVersion: 1,
      segProgress,
      activeCrosswalkId: null,
      lateralOffset: leaderLat,
      targetLateralOffset: leaderLat,
      latWorldX: leaderLatX,
      latWorldY: leaderLatY,
      rejoinOffsetX: 0,
      rejoinOffsetY: 0,
      avoidanceHoldSec: 0,
      avoidanceDir: 0,
      pairGroupId,
      pairRole: asPair ? 'leader' : 'solo',
      leaderId: null,
      elevatedCurb: true,
      tripsCompleted: 0,
      depthBucket: computeEntityDepthBucket(lx, ly, this.layout.playerParcelBounds),
    };
    this.pedestrians.push(leader);

    if (asPair) {
      let app2 = this.rng.pick(PEDESTRIAN_APPEARANCES);
      if (app2 === app1) {
        app2 = PEDESTRIAN_APPEARANCES[(PEDESTRIAN_APPEARANCES.indexOf(app1) + 2) % PEDESTRIAN_APPEARANCES.length]!;
      }
      const compProg = Math.max(0, segProgress - Math.min(0.15, 0.22 / segLen));
      const compLat = 0.14;
      const compLatX = rx * compLat;
      const compLatY = ry * compLat;
      const cx = nA.x + segDx * compProg + compLatX;
      const cy = nA.y + segDy * compProg + compLatY;
      const compPhase = initialWalkPhase + 0.65;
      const companion: AmbientPedestrian = {
        id: `ped_${this.nextPedSeq++}`,
        appearance: app2,
        x: cx,
        y: cy,
        prevX: cx,
        prevY: cy,
        vx: ux * baseSpeed,
        vy: uy * baseSpeed,
        desiredVx: ux * baseSpeed,
        desiredVy: uy * baseSpeed,
        headingRad,
        prevHeadingRad: headingRad,
        facingDir,
        walkPhase: compPhase,
        prevWalkPhase: compPhase,
        speed: baseSpeed,
        prevSpeed: baseSpeed,
        baseSpeed,
        state: 'walking',
        pauseTimerSec: 0,
        waitTimerSec: 0,
        path: [...path],
        pathIdx,
        pathVersion: 1,
        segProgress: compProg,
        activeCrosswalkId: null,
        lateralOffset: compLat,
        targetLateralOffset: compLat,
        latWorldX: compLatX,
        latWorldY: compLatY,
        rejoinOffsetX: 0,
        rejoinOffsetY: 0,
        avoidanceHoldSec: 0,
        avoidanceDir: 0,
        pairGroupId,
        pairRole: 'companion',
        leaderId,
        elevatedCurb: true,
        tripsCompleted: 0,
        depthBucket: computeEntityDepthBucket(cx, cy, this.layout.playerParcelBounds),
      };
      this.pedestrians.push(companion);
    }
  }

  private evalSegmentPos(seg: RoadStraightSegment, dist: number): { x: number; y: number } {
    const t = Math.max(0, Math.min(1, dist / seg.length));
    return {
      x: seg.startX + (seg.endX - seg.startX) * t,
      y: seg.startY + (seg.endY - seg.startY) * t,
    };
  }

  private pickNextTurnForSegment(seg: RoadStraightSegment): RoadTurnArc | null {
    const arcs = this.roadGraph.turnsByFromSegment.get(seg.id);
    if (!arcs || arcs.length === 0) return null;

    const shouldWindDown =
      this.currentTargets.preferBoundaryExit ||
      this.vehicles.length > this.currentTargets.targetVehicles;

    // Weight inner-neighborhood exploration during daytime, and perimeter exits smoothly during wind-down!
    const weights = arcs.map((a) => {
      const nextSeg = this.roadGraph.segmentById.get(a.toSegId);
      const exitsImmediately = nextSeg?.isExitPortal ?? false;
      let w = a.turnKind === 'straight' ? 2.4 : a.turnKind === 'right' ? 1.55 : 1.15;
      if (shouldWindDown) {
        w *= exitsImmediately ? 4.5 : 0.6;
      } else if (exitsImmediately) {
        w *= 0.45;
      }
      return w;
    });
    const total = weights.reduce((s, v) => s + v, 0);
    let r = this.rng.next() * total;
    for (let i = 0; i < arcs.length; i++) {
      r -= weights[i]!;
      if (r <= 0) return arcs[i]!;
    }
    return arcs[0]!;
  }

  private isVehiclePositionCrowded(x: number, y: number, minDist: number): boolean {
    for (const v of this.vehicles) {
      if (Math.hypot(v.x - x, v.y - y) < minDist) return true;
    }
    return false;
  }

  private isPedestrianPositionCrowded(x: number, y: number, minDist: number): boolean {
    for (const p of this.pedestrians) {
      if (Math.hypot(p.x - x, p.y - y) < minDist) return true;
    }
    return false;
  }

  getDailyTrafficTargets(): DailyTrafficTargets {
    return this.currentTargets;
  }

  private spawnOneVehicleAtClearPortal(): boolean {
    const portals = [...this.roadGraph.entrySegmentIds].sort(() => this.rng.next() - 0.5);
    for (const segId of portals) {
      const seg = this.roadGraph.segmentById.get(segId);
      if (!seg) continue;
      const spawnDist = 0.6;
      const pos = this.evalSegmentPos(seg, spawnDist);
      if (!this.isVehiclePositionCrowded(pos.x, pos.y, 4.0)) {
        this.createVehicleOnSegment(seg, spawnDist);
        return true;
      }
    }
    return false;
  }

  private spawnOnePedestrianAtClearEntry(targetCap: number): boolean {
    const primaryPool =
      this.rng.next() < 0.55
        ? this.pedGraph.perimeterEntryIds
        : this.pedGraph.destinationIds;
    const secondaryPool =
      primaryPool === this.pedGraph.perimeterEntryIds
        ? this.pedGraph.destinationIds
        : this.pedGraph.perimeterEntryIds;

    for (let tries = 0; tries < 14; tries++) {
      const pool = tries < 8 ? primaryPool : secondaryPool;
      if (pool.length === 0) continue;
      const startId = this.rng.pick(pool);
      const startNode = this.pedGraph.nodeById.get(startId);
      if (!startNode) continue;
      if (this.isPedestrianPositionCrowded(startNode.x, startNode.y, 1.8)) continue;
      const goalId = this.rng.pick(this.pedGraph.destinationIds);
      if (goalId === startId) continue;
      const path = findPedestrianPath(this.pedGraph, startId, goalId);
      if (path.length < 3) continue;
      const asPair =
        this.rng.next() < this.config.pairSpawnChance &&
        this.pedestrians.length + 2 <= targetCap;
      this.spawnPedestrianWithPath(path, 0, 0, asPair);
      return true;
    }
    return false;
  }

  /**
   * Authoritative 1-second GameClock macro lifecycle hook (subscribed to `gameClockScheduler`).
   * Manages 24-hour time-of-day population schedule, morning ramp-up recovery across multi-day
   * cycles and sleep jumps, and smooth late-night boundary wind-down.
   */
  onClockTick(
    simSpeed: GameSpeedMultiplier,
    isPaused: boolean,
    simEpochMs?: number,
    isAccelerating = false
  ): void {
    if (typeof simEpochMs === 'number' && Number.isFinite(simEpochMs)) {
      const d = new Date(simEpochMs);
      this.currentHourOfDay = d.getUTCHours() + d.getUTCMinutes() / 60;
      const jumpedForwardMs =
        this.lastSimEpochMs !== null ? simEpochMs - this.lastSimEpochMs : 0;
      const isInitialEpochSync = this.lastSimEpochMs === null;
      this.lastSimEpochMs = simEpochMs;

      this.currentTargets = computeDailyTrafficTargets(
        this.currentHourOfDay,
        this.config.maxVehicles,
        this.config.maxPedestrians
      );

      // Sync initial seeded population if a late-night save is loaded at startup
      if (
        isInitialEpochSync &&
        (!this.currentTargets.allowNewSpawns || this.currentTargets.phase === 'overnight_quiet')
      ) {
        this.trimVehiclesToCount(this.currentTargets.targetVehicles);
        this.pedestrians = this.pedestrians.slice(0, this.currentTargets.targetPedestrians);
      }

      // Clean population re-sync on large time-skip jumps (30+ sim min in a single tick)
      if (!isAccelerating && jumpedForwardMs >= 30 * 60_000) {
        if (!this.currentTargets.allowNewSpawns || this.currentTargets.phase === 'overnight_quiet') {
          this.trimVehiclesToCount(this.currentTargets.targetVehicles);
          this.pedestrians = this.pedestrians.slice(0, this.currentTargets.targetPedestrians);
        } else {
          // Ensure morning/daytime immediately wakes with lively streets rather than empty roads!
          const desiredStartV = Math.min(this.currentTargets.targetVehicles, Math.max(4, Math.round(this.currentTargets.targetVehicles * 0.65)));
          const desiredStartP = Math.min(this.currentTargets.targetPedestrians, Math.max(6, Math.round(this.currentTargets.targetPedestrians * 0.65)));
          let guard = 0;
          while (this.vehicles.length < desiredStartV && guard < 12) {
            guard++;
            if (!this.spawnOneVehicleAtClearPortal()) break;
          }
          guard = 0;
          while (this.pedestrians.length < desiredStartP && guard < 16) {
            guard++;
            if (!this.spawnOnePedestrianAtClearEntry(this.currentTargets.targetPedestrians)) break;
          }
        }
        this.reconcileIntersectionLocks();
      }
    } else {
      this.currentTargets = computeDailyTrafficTargets(
        this.currentHourOfDay,
        this.config.maxVehicles,
        this.config.maxPedestrians
      );
    }

    if (!isAccelerating && (isPaused || simSpeed === 0)) return;
    if (!this.currentTargets.allowNewSpawns) return;

    // 1. Spawn vehicles smoothly up to the current hour's target (up to 2 per tick during morning ramp recovery)
    const vehDeficit = this.currentTargets.targetVehicles - this.vehicles.length;
    if (vehDeficit > 0) {
      const batchV = vehDeficit >= 4 ? 2 : 1;
      for (let i = 0; i < batchV; i++) {
        if (this.vehicles.length >= this.currentTargets.targetVehicles) break;
        if (!this.spawnOneVehicleAtClearPortal()) break;
      }
    }

    // 2. Spawn solo pedestrians or walking pairs smoothly up to the current hour's target
    const pedDeficit = this.currentTargets.targetPedestrians - this.pedestrians.length;
    if (pedDeficit > 0) {
      const batchP = pedDeficit >= 6 ? 2 : 1;
      for (let i = 0; i < batchP; i++) {
        if (this.pedestrians.length >= this.currentTargets.targetPedestrians) break;
        if (!this.spawnOnePedestrianAtClearEntry(this.currentTargets.targetPedestrians)) break;
      }
    }
  }

  /**
   * Advances the centralized simulation using fixed-timestep stepping.
   * - Supports global world time acceleration (`worldMotionScale`) with safe fixed substeps
   *   so vehicles and pedestrians visibly speed up without teleporting, clipping, or skipping
   *   intersections/crosswalks.
   * - Preserves normal 0.25x..4x speed behavior and pause freezing when not accelerating.
   */
  advanceFrame(
    realDtSec: number,
    simSpeed: GameSpeedMultiplier,
    isPaused: boolean,
    options?: {
      worldMotionScale?: number;
      maxVehicleSubsteps?: number;
      maxPedSubsteps?: number;
      isAccelerating?: boolean;
    }
  ): void {
    const isAccelerating = Boolean(options?.isAccelerating);
    if (!isAccelerating && (isPaused || simSpeed === 0)) return;
    const clampedRealDt = Math.min(0.1, Math.max(0, realDtSec));
    if (clampedRealDt <= 0) return;

    const customMotionScale = options?.worldMotionScale;

    // 1. Pedestrian locomotion: fixed 60 Hz substeps scaled smoothly by global world motion scale
    const pedScale =
      customMotionScale !== undefined
        ? Math.max(0, customMotionScale)
        : 1.0;
    if (pedScale > 0) {
      const pedStep = this.pedFixedStepSec;
      this.pedAccumulatorSec += clampedRealDt * pedScale;
      let maxPedSubSteps = options?.maxPedSubsteps ?? (isAccelerating ? 28 : 8);
      while (this.pedAccumulatorSec >= pedStep && maxPedSubSteps > 0) {
        this.simTimeSec += pedStep;
        this.stepPedestrianTick(pedStep);
        this.pedAccumulatorSec -= pedStep;
        maxPedSubSteps--;
      }
      if (this.pedAccumulatorSec > pedStep) {
        this.pedAccumulatorSec = pedStep * 0.99;
      }
    }

    // 2. Road vehicles: fixed 30 Hz substeps scaled by global world motion scale
    const speedScale =
      customMotionScale !== undefined
        ? Math.max(0, customMotionScale)
        : this.config.ambientSpeedScale[simSpeed] ?? 1.0;
    if (speedScale > 0) {
      const scaledDt = clampedRealDt * speedScale;
      this.accumulatorSec += scaledDt;
      const vehStep = this.config.fixedStepSec;
      let maxVehSubSteps = options?.maxVehicleSubsteps ?? (isAccelerating ? 24 : 6);
      while (this.accumulatorSec >= vehStep && maxVehSubSteps > 0) {
        this.stepVehicleTick(vehStep);
        this.accumulatorSec -= vehStep;
        maxVehSubSteps--;
      }
      if (this.accumulatorSec > vehStep) {
        this.accumulatorSec = vehStep * 0.99;
      }
    }
  }

  /** Deterministic single fixed-timestep update (also directly callable from unit/acceptance tests!) */
  stepSimulation(dt: number): void {
    if (dt <= 0) return;
    const subSteps = dt > 0.04 ? Math.ceil(dt / (1 / 30)) : 1;
    const subDt = dt / subSteps;
    for (let i = 0; i < subSteps; i++) {
      this.simTimeSec += subDt;
      this.stepPedestrianTick(subDt);
      this.stepVehicleTick(subDt);
    }
  }

  private refreshActiveCrosswalks(): void {
    this.activeCrosswalks.clear();
    for (const p of this.pedestrians) {
      if (p.state === 'crossing' && p.activeCrosswalkId) {
        this.activeCrosswalks.add(p.activeCrosswalkId);
      }
    }
  }

  private stepPedestrianTick(dt: number): void {
    this.refreshActiveCrosswalks();
    this.stepPedestrians(dt);
    this.refreshActiveCrosswalks();
  }

  private stepVehicleTick(dt: number): void {
    this.refreshActiveCrosswalks();
    this.stepVehicles(dt);
  }

  /**
   * Smoothly replaces a pedestrian's active route from their current world position
   * without teleporting or snapping backward to an earlier waypoint.
   */
  replanPedestrianPath(pedId: string, goalNodeId: string): boolean {
    const p = this.pedestrians.find((cand) => cand.id === pedId);
    if (!p || !this.pedGraph.nodeById.has(goalNodeId)) return false;

    // Anchor new path to the nearest forward/current graph node to preserve continuity
    let startNodeId = p.path[Math.min(p.pathIdx, Math.max(0, p.path.length - 1))];
    if (!startNodeId || !this.pedGraph.nodeById.has(startNodeId)) {
      let bestDist = Infinity;
      for (const n of this.pedGraph.nodes) {
        const d = Math.hypot(n.x - p.x, n.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          startNodeId = n.id;
        }
      }
    } else if (p.pathIdx + 1 < p.path.length && p.segProgress > 0.5) {
      startNodeId = p.path[p.pathIdx + 1]!;
    }
    if (!startNodeId || startNodeId === goalNodeId) return false;

    const nextPath = findPedestrianPath(this.pedGraph, startNodeId, goalNodeId);
    if (nextPath.length < 2) return false;

    const startNode = this.pedGraph.nodeById.get(startNodeId)!;
    // Preserve the pedestrian's exact world position by absorbing the delta into rejoinOffset
    p.rejoinOffsetX = p.x - (startNode.x + p.latWorldX);
    p.rejoinOffsetY = p.y - (startNode.y + p.latWorldY);
    p.path = nextPath;
    p.pathIdx = 0;
    p.pathVersion += 1;
    p.segProgress = 0;
    p.state = 'walking';
    p.activeCrosswalkId = null;
    p.waitTimerSec = 0;
    return true;
  }

  private rebuildPedSpatialGrid(): void {
    for (let i = 0; i < this.pedSpatialUsedKeys.length; i++) {
      const k = this.pedSpatialUsedKeys[i]!;
      const bucket = this.pedSpatialBuckets.get(k);
      if (bucket) {
        bucket.length = 0;
        this.pedSpatialPool.push(bucket);
      }
    }
    this.pedSpatialBuckets.clear();
    this.pedSpatialUsedKeys.length = 0;

    const invCell = 1 / 2.5;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i]!;
      const cx = Math.floor(p.x * invCell);
      const cy = Math.floor(p.y * invCell);
      const key = ((cx + 512) << 12) | (cy + 512);
      let bucket = this.pedSpatialBuckets.get(key);
      if (!bucket) {
        bucket = this.pedSpatialPool.pop() ?? [];
        this.pedSpatialBuckets.set(key, bucket);
        this.pedSpatialUsedKeys.push(key);
      }
      bucket.push(p);
    }
  }

  private stepPedestrians(dt: number): void {
    const PED_ACCEL = 2.6;
    const PED_DECEL = 3.8;
    const PED_EMERGENCY_DECEL = 11.0;
    const STRIDE_RAD_PER_TILE = 7.8;

    this.pedToRemove.clear();
    this.pedById.clear();
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i]!;
      this.pedById.set(p.id, p);
    }
    this.rebuildPedSpatialGrid();
    const toRemove = this.pedToRemove;
    const pedById = this.pedById;
    const invCell = 1 / 2.5;

    for (const p of this.pedestrians) {
      // Keep unwrapped walkPhase bounded without creating any interpolation discontinuity
      if (p.prevWalkPhase > Math.PI * 200 && p.walkPhase > Math.PI * 200) {
        p.prevWalkPhase -= Math.PI * 200;
        p.walkPhase -= Math.PI * 200;
      }

      p.prevX = p.x;
      p.prevY = p.y;
      p.prevWalkPhase = p.walkPhase;
      p.prevSpeed = p.speed;
      p.prevHeadingRad = p.headingRad;

      // Resolve paired companion link; cleanly detach if leader exited or diverged far
      let leader = p.leaderId ? pedById.get(p.leaderId) ?? null : null;
      if (p.pairRole === 'companion' && (!leader || Math.hypot(leader.x - p.x, leader.y - p.y) > 4.5)) {
        p.pairRole = 'solo';
        p.leaderId = null;
        p.pairGroupId = null;
        leader = null;
      }

      if (p.state === 'pausing') {
        p.pauseTimerSec -= dt;
        p.speed = Math.max(0, p.speed - PED_DECEL * dt);
        p.vx = 0;
        p.vy = 0;
        p.desiredVx = 0;
        p.desiredVy = 0;
        if (p.pauseTimerSec <= 0) {
          if (p.pairRole === 'companion' && leader && leader.state === 'pausing' && leader.pauseTimerSec > 0) {
            // Stay synced with leader's pause until leader departs
            p.pauseTimerSec = Math.min(0.25, leader.pauseTimerSec);
          } else {
            this.assignNextPedestrianRoute(p, toRemove, pedById);
          }
        }
        continue;
      }

      if (p.path.length < 2 || p.pathIdx >= p.path.length - 1) {
        const curNode = this.pedGraph.nodeById.get(p.path[p.path.length - 1]!);
        if (curNode?.kind === 'perimeter_entry' && p.tripsCompleted > 0) {
          toRemove.add(p.id);
          continue;
        }
        p.tripsCompleted += 1;
        p.state = 'pausing';
        p.activeCrosswalkId = null;
        p.speed = 0;
        p.vx = 0;
        p.vy = 0;
        p.desiredVx = 0;
        p.desiredVy = 0;
        p.pauseTimerSec = this.rng.range(1.4, 3.8);
        continue;
      }

      const fromId = p.path[p.pathIdx]!;
      const toId = p.path[p.pathIdx + 1]!;
      const nA = this.pedGraph.nodeById.get(fromId)!;
      const nB = this.pedGraph.nodeById.get(toId)!;
      const edge = this.pedGraph.edgeByPair.get(`${fromId}|${toId}`);
      const isCrosswalkEdge = edge?.kind === 'crosswalk' && Boolean(edge.crosswalkId);

      const segDx = nB.x - nA.x;
      const segDy = nB.y - nA.y;
      const segLen = Math.max(0.08, Math.hypot(segDx, segDy));
      const ux = segDx / segLen;
      const uy = segDy / segLen;
      const rx = -uy;
      const ry = ux;

      // Before stepping into a zebra crosswalk, check approaching vehicles for safety
      if (isCrosswalkEdge && p.segProgress <= 0.02) {
        const cwId = edge!.crosswalkId!;
        const safe = this.isCrosswalkSafeForPedestrian(cwId, p.waitTimerSec >= 4.5);
        if (!safe) {
          p.state = 'waiting_crosswalk';
          p.waitTimerSec += dt;
          // Controlled anti-deadlock replan: if a crosswalk remains blocked for too long,
          // smoothly route along another walkable sidewalk path instead of standing frozen forever.
          if (p.waitTimerSec >= 8.5 && this.pedGraph.destinationIds.length > 1) {
            const altGoal = this.rng.pick(this.pedGraph.destinationIds);
            if (altGoal && altGoal !== fromId && this.replanPedestrianPath(p.id, altGoal)) {
              continue;
            }
          }
          p.speed = Math.max(0, p.speed - PED_DECEL * dt);
          p.vx = 0;
          p.vy = 0;
          p.desiredVx = 0;
          p.desiredVy = 0;
          p.activeCrosswalkId = null;
          const curbHeading = Math.atan2(uy, ux);
          p.headingRad = lerpAngle(p.headingRad, curbHeading, Math.min(1, dt * 10));
          p.facingDir = headingRadToIsoFacing(p.headingRad, p.facingDir);
          continue;
        }
        p.waitTimerSec = 0;
        p.state = 'crossing';
        p.activeCrosswalkId = cwId;
      } else if (isCrosswalkEdge) {
        p.state = 'crossing';
        p.activeCrosswalkId = edge!.crosswalkId!;
      } else {
        p.state = 'walking';
        p.activeCrosswalkId = null;
        p.waitTimerSec = 0;
      }

      // Compute desired target speed with gentle destination & unsafe-crosswalk approach deceleration
      let targetSpeed = p.state === 'crossing' ? p.baseSpeed * 1.15 : p.baseSpeed;
      const distLeftCur = Math.max(0, (1 - p.segProgress) * segLen);

      if (p.pathIdx === p.path.length - 2 && distLeftCur < 0.45) {
        targetSpeed = Math.min(targetSpeed, Math.max(0.28, p.baseSpeed * (distLeftCur / 0.45)));
      } else if (!isCrosswalkEdge && p.pathIdx + 2 < p.path.length && distLeftCur < 0.5) {
        const nextEdge = this.pedGraph.edgeByPair.get(`${toId}|${p.path[p.pathIdx + 2]}`);
        if (nextEdge?.kind === 'crosswalk' && nextEdge.crosswalkId) {
          if (!this.isCrosswalkSafeForPedestrian(nextEdge.crosswalkId, false)) {
            targetSpeed = Math.min(targetSpeed, Math.max(0.22, p.baseSpeed * (distLeftCur / 0.5)));
          }
        }
      }

      // Paired companion pace synchronization (path-continuous across 90° corners without rubber-banding)
      if (p.pairRole === 'companion' && leader && p.state !== 'crossing') {
        if (leader.state === 'waiting_crosswalk' || leader.state === 'pausing') {
          if (Math.hypot(leader.x - p.x, leader.y - p.y) < 0.72) {
            targetSpeed = 0;
          }
        } else {
          let ahead = (leader.x - p.x) * ux + (leader.y - p.y) * uy;
          if (
            leader.pathVersion === p.pathVersion &&
            leader.pathIdx === p.pathIdx + 1 &&
            leader.pathIdx + 1 < leader.path.length
          ) {
            const lA = this.pedGraph.nodeById.get(leader.path[leader.pathIdx]!);
            const lB = this.pedGraph.nodeById.get(leader.path[leader.pathIdx + 1]!);
            if (lA && lB) {
              const lLen = Math.max(0.08, Math.hypot(lB.x - lA.x, lB.y - lA.y));
              ahead = distLeftCur + leader.segProgress * lLen;
            }
          }
          const gapError = ahead - 0.22;
          targetSpeed = Math.max(0.35, Math.min(leader.baseSpeed * 1.18, leader.baseSpeed + gapError * 0.6));
        }
      }

      // Oscillation-free pedestrian-to-pedestrian steering & passing avoidance (O(1) spatial hash query)
      let wantLat = 0;
      if (p.pairRole === 'leader') {
        wantLat = isCrosswalkEdge ? -0.14 : edge?.kind === 'walkway' ? -0.07 : -0.13;
      } else if (p.pairRole === 'companion') {
        wantLat = isCrosswalkEdge ? 0.14 : edge?.kind === 'walkway' ? 0.07 : 0.14;
      } else if (!isCrosswalkEdge && (edge?.kind === 'sidewalk' || edge?.kind === 'park_path')) {
        let oncomingAhead = false;
        let blockingOther: AmbientPedestrian | null = null;
        let blockingFwd = Infinity;
        let blockingLat = 0;
        let crossingYield = false;

        const baseCx = Math.floor(p.x * invCell);
        const baseCy = Math.floor(p.y * invCell);
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            const bucket = this.pedSpatialBuckets.get(((baseCx + ox + 512) << 12) | (baseCy + oy + 512));
            if (!bucket) continue;
            for (let bi = 0; bi < bucket.length; bi++) {
              const other = bucket[bi]!;
              if (other.id === p.id) continue;
              const odx = other.x - p.x;
              const ody = other.y - p.y;
              if (Math.abs(odx) > 1.95 || Math.abs(ody) > 1.95) continue;
              const dist = Math.hypot(odx, ody);
              if (dist > 1.9) continue;

              const fwd = odx * ux + ody * uy;
              const lat = odx * rx + ody * ry;
              if (fwd < -0.25 || Math.abs(lat) > 0.55) continue;

              const oux = Math.cos(other.headingRad);
              const ouy = Math.sin(other.headingRad);
              const dirDot = ux * oux + uy * ouy;

              if (dirDot < -0.35 && fwd < 1.85) {
                oncomingAhead = true;
              } else if (dirDot > 0.35 && fwd > 0.05 && fwd < 1.25 && Math.abs(lat) < 0.28) {
                if (fwd < blockingFwd) {
                  blockingFwd = fwd;
                  blockingOther = other;
                  blockingLat = lat;
                }
              } else if (Math.abs(dirDot) <= 0.35 && fwd > 0.05 && fwd < 0.75 && Math.abs(lat) < 0.45) {
                // Deterministic tie-breaker avoids mutual hesitation at sidewalk intersections
                if (p.id > other.id) crossingYield = true;
              }
            }
          }
        }

        if (oncomingAhead) {
          // Both oncoming pedestrians shift gently to their own right -> clean shoulder-to-shoulder pass
          p.avoidanceDir = 1;
          p.avoidanceHoldSec = 0.5;
        } else if (blockingOther) {
          if (p.baseSpeed > blockingOther.baseSpeed + 0.05 || blockingOther.speed < 0.15) {
            p.avoidanceDir = blockingLat >= 0 ? -1 : 1;
            p.avoidanceHoldSec = 0.6;
          }
          if (blockingFwd < 0.58) {
            const minFollow =
              blockingFwd < 0.4 && Math.abs(blockingLat) < 0.18 && blockingOther.speed < 0.15
                ? 0
                : 0.25;
            targetSpeed = Math.min(targetSpeed, Math.max(minFollow, blockingOther.speed * 0.92));
          }
        } else {
          p.avoidanceHoldSec = Math.max(0, p.avoidanceHoldSec - dt);
          if (p.avoidanceHoldSec <= 0) {
            p.avoidanceDir = 0;
          }
        }

        if (crossingYield) {
          targetSpeed = Math.min(targetSpeed, p.baseSpeed * 0.65);
        }

        wantLat = p.avoidanceDir * 0.14;
      }

      p.targetLateralOffset = wantLat;
      p.lateralOffset += (p.targetLateralOffset - p.lateralOffset) * Math.min(1, dt * 5.0);

      // Guard against stepping physically into any vehicle while on/entering a crosswalk
      let emergencyStop = false;
      let criticalStop = false;
      if (isCrosswalkEdge && targetSpeed > 0) {
        const probeDist = Math.min(segLen, targetSpeed * dt + 0.35);
        const probeT = Math.min(1, p.segProgress + probeDist / segLen);
        const probeX = nA.x + segDx * probeT + p.latWorldX;
        const probeY = nA.y + segDy * probeT + p.latWorldY;
        if (this.wouldCollideWithAnyVehicle(probeX, probeY, p.x, p.y)) {
          targetSpeed = 0;
          emergencyStop = true;
          if (this.wouldCollideWithAnyVehicle(p.x, p.y, p.x, p.y)) {
            criticalStop = true;
          }
        }
      }

      // Smooth acceleration & deceleration (no abrupt speed discontinuities)
      p.desiredVx = ux * targetSpeed;
      p.desiredVy = uy * targetSpeed;
      if (criticalStop) {
        p.speed = 0;
      } else if (emergencyStop) {
        p.speed = Math.max(0, p.speed - PED_EMERGENCY_DECEL * dt);
      } else if (targetSpeed > p.speed) {
        p.speed = Math.min(targetSpeed, p.speed + PED_ACCEL * dt);
      } else {
        p.speed = Math.max(targetSpeed, p.speed - PED_DECEL * dt);
      }

      // Continuous multi-segment rail advancement:
      // Immediately refreshes (curNodeA, curNodeB) on waypoint arrival and preserves overshoot,
      // eliminating backward snapping to the previous segment's start node!
      let remainingDist = p.speed * dt;
      let curNodeA = nA;
      let curNodeB = nB;
      let curSegDx = segDx;
      let curSegDy = segDy;
      let curSegLen = segLen;
      let curRx = rx;
      let curRy = ry;
      let curIsCrosswalk = isCrosswalkEdge;
      let reachedFinalEnd = false;

      let safetyGuard = 0;
      while (remainingDist > 1e-6 && safetyGuard < 6) {
        safetyGuard++;
        const distLeftOnSeg = Math.max(0, (1 - p.segProgress) * curSegLen);
        if (remainingDist < distLeftOnSeg) {
          p.segProgress += remainingDist / curSegLen;
          remainingDist = 0;
          break;
        }

        // Arrived at curNodeB — carry remainingDist cleanly into the next edge
        remainingDist -= distLeftOnSeg;
        p.pathIdx += 1;
        p.segProgress = 0;
        p.activeCrosswalkId = null;

        if (p.pathIdx >= p.path.length - 1) {
          reachedFinalEnd = true;
          remainingDist = 0;
          break;
        }

        const nextFromId = p.path[p.pathIdx]!;
        const nextToId = p.path[p.pathIdx + 1]!;
        const nextA = this.pedGraph.nodeById.get(nextFromId);
        const nextB = this.pedGraph.nodeById.get(nextToId);
        if (!nextA || !nextB) {
          reachedFinalEnd = true;
          remainingDist = 0;
          break;
        }
        const nextEdge = this.pedGraph.edgeByPair.get(`${nextFromId}|${nextToId}`);
        const nextIsCrosswalk = nextEdge?.kind === 'crosswalk' && Boolean(nextEdge.crosswalkId);

        curNodeA = nextA;
        curNodeB = nextB;
        curSegDx = curNodeB.x - curNodeA.x;
        curSegDy = curNodeB.y - curNodeA.y;
        curSegLen = Math.max(0.08, Math.hypot(curSegDx, curSegDy));
        curRx = -curSegDy / curSegLen;
        curRy = curSegDx / curSegLen;
        curIsCrosswalk = nextIsCrosswalk;

        if (nextIsCrosswalk) {
          const cwId = nextEdge!.crosswalkId!;
          if (!this.isCrosswalkSafeForPedestrian(cwId, false)) {
            // Stop cleanly on the curb waiting for oncoming vehicles to clear
            p.state = 'waiting_crosswalk';
            p.activeCrosswalkId = null;
            p.speed = 0;
            remainingDist = 0;
            break;
          }
          p.state = 'crossing';
          p.activeCrosswalkId = cwId;
          p.waitTimerSec = 0;
        }
      }

      const endNode = reachedFinalEnd
        ? this.pedGraph.nodeById.get(p.path[p.path.length - 1]!)!
        : null;
      const clampedT = Math.max(0, Math.min(1, p.segProgress));
      const railX = endNode ? endNode.x : curNodeA.x + curSegDx * clampedT;
      const railY = endNode ? endNode.y : curNodeA.y + curSegDy * clampedT;

      // Smooth 2D world-space lateral displacement bounded proportionally to forward motion
      // so corners, lateral passing, and turnarounds NEVER overpower forward travel or slide while stopped
      const clampedLatTarget = Math.max(-0.15, Math.min(0.15, p.targetLateralOffset));
      const targetLatX = curRx * clampedLatTarget;
      const targetLatY = curRy * clampedLatTarget;
      const dLatX = targetLatX - p.latWorldX;
      const dLatY = targetLatY - p.latWorldY;
      const dLatMag = Math.hypot(dLatX, dLatY);
      const maxLatStep = p.speed > 0.02 ? Math.min(0.32, p.speed * 0.36) * dt : 0;
      if (dLatMag > 1e-5 && maxLatStep > 0) {
        const stepLat = Math.min(dLatMag, maxLatStep);
        p.latWorldX += (dLatX / dLatMag) * stepLat;
        p.latWorldY += (dLatY / dLatMag) * stepLat;
      }
      const latMag = Math.hypot(p.latWorldX, p.latWorldY);
      if (latMag > 0.16) {
        p.latWorldX = (p.latWorldX / latMag) * 0.16;
        p.latWorldY = (p.latWorldY / latMag) * 0.16;
      }

      // Smoothly bleed off any mid-route replan rejoin offset proportionally to movement
      const rejoinMag = Math.hypot(p.rejoinOffsetX, p.rejoinOffsetY);
      if (rejoinMag > 1e-5 && p.speed > 0.02) {
        const decayStep = Math.min(rejoinMag, Math.max(0.25, p.speed * 0.45) * dt);
        p.rejoinOffsetX -= (p.rejoinOffsetX / rejoinMag) * decayStep;
        p.rejoinOffsetY -= (p.rejoinOffsetY / rejoinMag) * decayStep;
      }

      p.x = railX + p.latWorldX + p.rejoinOffsetX;
      p.y = railY + p.latWorldY + p.rejoinOffsetY;

      // Derive authoritative velocity, smooth heading turn, and velocity-locked walk phase
      const actualDx = p.x - p.prevX;
      const actualDy = p.y - p.prevY;
      const actualDist = Math.hypot(actualDx, actualDy);
      p.vx = dt > 1e-6 ? actualDx / dt : 0;
      p.vy = dt > 1e-6 ? actualDy / dt : 0;

      if (actualDist > 1e-4) {
        const desiredHeading = Math.atan2(actualDy, actualDx);
        p.headingRad = lerpAngle(p.headingRad, desiredHeading, Math.min(1, dt * 11));
        p.facingDir = headingRadToIsoFacing(p.headingRad, p.facingDir);
        p.walkPhase += actualDist * STRIDE_RAD_PER_TILE;
      }

      p.elevatedCurb = endNode ? endNode.elevatedCurb : !curIsCrosswalk;
      p.depthBucket = computeEntityDepthBucket(p.x, p.y, this.layout.playerParcelBounds);
    }

    if (toRemove.size > 0) {
      this.pedestrians = this.pedestrians.filter((p) => !toRemove.has(p.id));
    }
  }

  private assignNextPedestrianRoute(
    p: AmbientPedestrian,
    toRemove: Set<string>,
    pedById?: Map<string, AmbientPedestrian>
  ): void {
    const curNodeId = p.path[p.path.length - 1]!;
    const shouldWindDown =
      this.currentTargets.preferBoundaryExit ||
      this.pedestrians.length > this.currentTargets.targetPedestrians;
    // During late-night wind-down, smoothly walk out to a perimeter exit portal rather than popping away!
    const shouldExit =
      shouldWindDown || (p.tripsCompleted >= 3 && this.rng.next() < 0.55);
    const targetPool = shouldExit ? this.pedGraph.perimeterEntryIds : this.pedGraph.destinationIds;

    for (let tries = 0; tries < 8; tries++) {
      const goalId = this.rng.pick(targetPool);
      if (goalId === curNodeId) continue;
      const nextPath = findPedestrianPath(this.pedGraph, curNodeId, goalId);
      if (nextPath.length >= 3) {
        const startNode = this.pedGraph.nodeById.get(curNodeId);
        if (startNode) {
          // Preserve exact current world position when starting the new route
          p.rejoinOffsetX = p.x - (startNode.x + p.latWorldX);
          p.rejoinOffsetY = p.y - (startNode.y + p.latWorldY);
        }
        p.path = nextPath;
        p.pathIdx = 0;
        p.pathVersion += 1;
        p.segProgress = 0;
        p.state = 'walking';
        p.activeCrosswalkId = null;

        // Keep paired companion synchronized onto the same new route smoothly
        if (p.pairRole === 'leader' && p.pairGroupId && pedById) {
          for (const other of pedById.values()) {
            if (
              other.pairRole === 'companion' &&
              other.leaderId === p.id &&
              Math.hypot(other.x - p.x, other.y - p.y) < 3.0 &&
              (other.state === 'pausing' || other.pathIdx >= other.path.length - 1)
            ) {
              if (startNode) {
                other.rejoinOffsetX = other.x - (startNode.x + other.latWorldX);
                other.rejoinOffsetY = other.y - (startNode.y + other.latWorldY);
              }
              other.path = [...nextPath];
              other.pathIdx = 0;
              other.pathVersion += 1;
              other.segProgress = 0;
              other.state = 'walking';
              other.pauseTimerSec = 0;
              other.activeCrosswalkId = null;
            }
          }
        }
        return;
      }
    }
    toRemove.add(p.id);
  }

  private trimVehiclesToCount(maxCount: number): void {
    const keep = Math.max(0, maxCount);
    if (this.vehicles.length <= keep) return;
    const dropped = this.vehicles.slice(keep);
    for (const v of dropped) {
      for (const set of this.intersectionOccupants.values()) {
        set.delete(v.id);
      }
    }
    this.vehicles = this.vehicles.slice(0, keep);
  }

  /**
   * Guarantees intersection lock hygiene on every simulation tick:
   * - Removes stale locks for despawned/trimmed vehicles or vehicles no longer at that intersection.
   * - Ensures every vehicle currently executing a turn is properly registered in its intersection lock.
   */
  private reconcileIntersectionLocks(): void {
    const activeVehById = new Map<string, AmbientVehicle>();
    for (const v of this.vehicles) {
      activeVehById.set(v.id, v);
      if (v.phase === 'turn' && v.activeTurn) {
        v.occupiedIntersectionId = v.activeTurn.intersectionId;
        this.intersectionOccupants.get(v.activeTurn.intersectionId)?.add(v.id);
      }
    }
    for (const [ixId, occSet] of this.intersectionOccupants.entries()) {
      for (const id of occSet) {
        const v = activeVehById.get(id);
        if (!v) {
          occSet.delete(id);
          continue;
        }
        if (v.phase === 'turn') {
          if (v.activeTurn?.intersectionId !== ixId) {
            occSet.delete(id);
          }
        } else {
          const seg = this.roadGraph.segmentById.get(v.segmentId);
          if (
            v.occupiedIntersectionId !== ixId ||
            !seg ||
            seg.toIntersectionId !== ixId
          ) {
            occSet.delete(id);
            if (v.occupiedIntersectionId === ixId) {
              v.occupiedIntersectionId = null;
            }
          }
        }
      }
    }
  }

  private pickUnblockedTurnForSegment(
    seg: RoadStraightSegment,
    selfId: string,
    excludeTurnId?: string
  ): RoadTurnArc | null {
    const arcs = this.roadGraph.turnsByFromSegment.get(seg.id);
    if (!arcs || arcs.length === 0) return null;
    const candidates = arcs.filter(
      (a) =>
        a.id !== excludeTurnId &&
        !this.isOutgoingSegmentEntranceBlocked(a.toSegId, selfId) &&
        !this.activeCrosswalks.has(a.exitCrosswalkId)
    );
    if (candidates.length > 0) {
      return candidates[Math.floor(this.rng.next() * candidates.length)]!;
    }
    const exitClearOnly = arcs.filter(
      (a) => a.id !== excludeTurnId && !this.isOutgoingSegmentEntranceBlocked(a.toSegId, selfId)
    );
    if (exitClearOnly.length > 0) {
      return exitClearOnly[0]!;
    }
    return null;
  }

  /**
   * Checks whether it is safe for a pedestrian at the curb to step onto crosswalk `cwId`.
   * Returns false if a vehicle physically occupies the crosswalk (NEVER overridden) or if a moving
   * vehicle is approaching too closely to stop comfortably.
   */
  private isCrosswalkSafeForPedestrian(cwId: string, allowApproachingOverride = false): boolean {
    const cw = this.roadGraph.crosswalkById.get(cwId);
    if (!cw) return true;

    const halfBandX = (cw.bounds.maxX - cw.bounds.minX) * 0.5;
    const halfBandY = (cw.bounds.maxY - cw.bounds.minY) * 0.5;

    for (const v of this.vehicles) {
      // NEVER step into a vehicle physically occupying the crosswalk strip itself!
      const dx = v.x - cw.cx;
      const dy = v.y - cw.cy;
      const vHalfX =
        Math.abs(Math.cos(v.headingRad)) * v.style.halfLen +
        Math.abs(Math.sin(v.headingRad)) * v.style.halfWid;
      const vHalfY =
        Math.abs(Math.sin(v.headingRad)) * v.style.halfLen +
        Math.abs(Math.cos(v.headingRad)) * v.style.halfWid;
      if (
        Math.abs(dx) < halfBandX + vHalfX + 0.22 &&
        Math.abs(dy) < halfBandY + vHalfY + 0.22
      ) {
        return false;
      }

      if (v.phase === 'turn' && v.activeTurn?.exitCrosswalkId === cwId) {
        return false;
      }

      // Check approaching vehicles heading directly toward this crosswalk
      if (v.phase === 'segment') {
        const seg = this.roadGraph.segmentById.get(v.segmentId)!;
        if (seg.endCrosswalkId === cwId) {
          const distToEnd = seg.length - v.segmentDist - v.style.halfLen;
          // If the car is stopped behind the zebra strip, it's SAFE to cross!
          if (v.speed < 0.25 && distToEnd >= 0.45) continue;
          // Even with approaching override, NEVER step in front of a fast vehicle right at the strip
          if (allowApproachingOverride) {
            if (v.speed > 0.55 && distToEnd > -0.3 && distToEnd < 1.8) {
              return false;
            }
            continue;
          }
          if (distToEnd > -0.35 && distToEnd < this.config.pedestrianSafeVehicleGapTiles) {
            return false;
          }
        }
        if (allowApproachingOverride) continue;
        if (seg.startCrosswalkId === cwId && v.segmentDist < v.style.halfLen + 0.85) {
          return false;
        }
        if (
          v.plannedTurn?.exitCrosswalkId === cwId &&
          seg.length - v.segmentDist < 2.0 &&
          v.speed > 0.45
        ) {
          return false;
        }
      }
    }
    return true;
  }

  private wouldCollideWithAnyVehicle(
    nextX: number,
    nextY: number,
    curX: number,
    curY: number
  ): boolean {
    for (const v of this.vehicles) {
      const fx = Math.cos(v.headingRad);
      const fy = Math.sin(v.headingRad);
      const rx = -fy;
      const ry = fx;

      const ndx = nextX - v.x;
      const ndy = nextY - v.y;
      const nfwd = ndx * fx + ndy * fy;
      const nlat = Math.abs(ndx * rx + ndy * ry);

      const leadPad = v.speed > 0.2 ? 0.44 : 0.05;
      const rearPad = v.speed > 0.2 ? 0.16 : 0.04;
      const latPad = v.speed > 0.2 ? 0.26 : 0.08;

      const nextDist = Math.hypot(ndx, ndy);
      const curDist = Math.hypot(curX - v.x, curY - v.y);
      const minSafeCenterDist = v.style.halfWid + 0.22;

      const insideNext =
        (nfwd > -(v.style.halfLen + rearPad) &&
          nfwd < v.style.halfLen + leadPad &&
          nlat < v.style.halfWid + latPad) ||
        nextDist < minSafeCenterDist;

      if (!insideNext) continue;

      // Allow a pedestrian already past/beside a stopped yielding vehicle to finish clearing the crosswalk
      if (v.speed < 0.15 && nextDist > curDist + 0.005 && nextDist >= minSafeCenterDist) {
        continue;
      }
      if (nextDist <= curDist + 0.04) {
        return true;
      }
    }
    return false;
  }

  private stepVehicles(dt: number): void {
    this.reconcileIntersectionLocks();
    this.vehToRemove.clear();
    const toRemove = this.vehToRemove;

    for (const v of this.vehicles) {
      v.prevX = v.x;
      v.prevY = v.y;
      v.prevHeadingRad = v.headingRad;

      if (v.phase === 'segment') {
        this.stepVehicleOnSegment(v, dt, toRemove);
      } else {
        this.stepVehicleOnTurn(v, dt);
      }
      v.depthBucket = computeEntityDepthBucket(v.x, v.y, this.layout.playerParcelBounds);
    }

    if (toRemove.size > 0) {
      for (const id of toRemove) {
        for (const set of this.intersectionOccupants.values()) {
          set.delete(id);
        }
      }
      this.vehicles = this.vehicles.filter((v) => !toRemove.has(v.id));
    }
  }

  private stepVehicleOnSegment(
    v: AmbientVehicle,
    dt: number,
    toRemove: Set<string>
  ): void {
    const seg = this.roadGraph.segmentById.get(v.segmentId)!;
    const distToSegEnd = seg.length - v.segmentDist;

    let targetSpeed = v.maxSpeed;
    let nextState: VehicleMotionState = 'cruising';

    // 1. Same-lane car-following spacing check (never rear-end or overlap vehicle ahead!)
    const leadGap = this.findNearestLeadVehicleGap(v, seg);
    if (leadGap !== null) {
      if (leadGap <= this.config.minVehicleFollowGapTiles) {
        targetSpeed = 0;
        nextState = 'stopped_vehicle';
      } else if (leadGap < this.config.vehicleLookaheadTiles) {
        const frac =
          (leadGap - this.config.minVehicleFollowGapTiles) /
          Math.max(0.2, this.config.vehicleLookaheadTiles - this.config.minVehicleFollowGapTiles);
        targetSpeed = Math.min(targetSpeed, v.maxSpeed * Math.max(0.12, frac));
        nextState = 'slowing';
      }
    }

    // 2. Approaching intersection: yield for pedestrians on entry/exit crosswalks AND cross-traffic inside intersection!
    if (seg.toIntersectionId && v.plannedTurn) {
      const stopLineDist = this.config.crosswalkStopDistanceTiles + v.style.halfLen;
      const distToStopLine = distToSegEnd - stopLineDist;

      // Check intersection occupancy & downstream congestion (reserve BEFORE crossing stop line!)
      const ixOccupants = this.intersectionOccupants.get(seg.toIntersectionId);
      const alreadyReserved = v.occupiedIntersectionId === seg.toIntersectionId;
      const hasConflictingOccupant =
        ixOccupants !== undefined &&
        ixOccupants.size > 0 &&
        !ixOccupants.has(v.id);
      let exitBlocked = this.isOutgoingSegmentEntranceBlocked(v.plannedTurn.toSegId, v.id);

      // Smart anti-deadlock exit rerouting: if waiting at stop line because our planned exit is congested,
      // smoothly choose an unblocked outgoing arc at this intersection instead of blocking traffic behind us!
      if (
        !alreadyReserved &&
        exitBlocked &&
        distToStopLine <= 0.65 &&
        v.waitTimerSec >= 1.4
      ) {
        const altTurn = this.pickUnblockedTurnForSegment(seg, v.id, v.plannedTurn.id);
        if (altTurn) {
          v.plannedTurn = altTurn;
          exitBlocked = false;
        }
      }

      // Check pedestrian on entry crosswalk OR our planned turn's exit crosswalk
      const pedBlockingCrosswalk =
        (seg.endCrosswalkId !== null && this.activeCrosswalks.has(seg.endCrosswalkId)) ||
        this.activeCrosswalks.has(v.plannedTurn.exitCrosswalkId) ||
        this.isAnyPedestrianNearCrosswalkAhead(seg);

      if (pedBlockingCrosswalk && distToStopLine < 3.6 && distToSegEnd > 0.65) {
        if (distToStopLine <= 0.4) {
          targetSpeed = 0;
          nextState = 'stopped_crosswalk';
          // If we reserved early while still behind the stop line, release the lock so cross-traffic isn't starved
          if (alreadyReserved && distToStopLine > 0.05) {
            ixOccupants?.delete(v.id);
            v.occupiedIntersectionId = null;
          }
        } else {
          const frac = Math.max(0.15, distToStopLine / 3.6);
          targetSpeed = Math.min(targetSpeed, v.maxSpeed * frac);
          if (nextState === 'cruising') nextState = 'slowing';
        }
      }

      // NEVER bypass `hasConflictingOccupant` into an already-occupied intersection box!
      const stillReserved = v.occupiedIntersectionId === seg.toIntersectionId;
      if (!stillReserved && distToStopLine < 2.8 && distToSegEnd > 0.05) {
        if (hasConflictingOccupant || exitBlocked) {
          if (distToStopLine <= 0.48) {
            targetSpeed = 0;
            nextState = 'stopped_intersection';
            v.waitTimerSec += dt;
          } else {
            targetSpeed = Math.min(targetSpeed, v.maxSpeed * Math.max(0.14, distToStopLine / 2.8));
            if (nextState === 'cruising') nextState = 'slowing';
          }
        } else if (
          distToStopLine <= 0.48 &&
          !pedBlockingCrosswalk &&
          !hasConflictingOccupant &&
          !exitBlocked
        ) {
          // Atomically claim the intersection as soon as we commit past the stop line
          v.occupiedIntersectionId = seg.toIntersectionId;
          ixOccupants?.add(v.id);
        }
      }

      // Gently slow down into turns so corners feel weighty & realistic
      if (v.plannedTurn.turnKind !== 'straight' && distToSegEnd < 2.5) {
        targetSpeed = Math.min(targetSpeed, v.maxSpeed * 0.68);
      }
    }

    // 3. Universal forward vehicle & pedestrian bumper safety checks (zero collisions ever!)
    let immediateStop = false;
    const frontVehicleCheck = this.checkVehicleInFrontSafetyBox(v, false);
    if (frontVehicleCheck !== 'clear') {
      targetSpeed = 0;
      nextState = 'stopped_vehicle';
      if (frontVehicleCheck === 'critical') immediateStop = true;
    }
    const frontPedCheck = this.checkPedestrianInFrontSafetyBox(v);
    if (frontPedCheck !== 'clear') {
      targetSpeed = 0;
      nextState = 'stopped_crosswalk';
      if (frontPedCheck === 'critical') immediateStop = true;
    }

    // 4. Smooth acceleration / braking physics
    const accel = 2.6;
    const decel = 5.6;
    if (immediateStop) {
      v.speed = 0;
      v.braking = true;
    } else if (targetSpeed < v.speed) {
      v.speed = Math.max(targetSpeed, v.speed - decel * dt);
      v.braking = true;
    } else {
      v.speed = Math.min(targetSpeed, v.speed + accel * dt);
      v.braking = v.speed < 0.15 && targetSpeed === 0;
    }
    v.state = nextState;
    if (v.speed > 0.35) {
      v.waitTimerSec = 0;
      v.stuckSec = 0;
    } else if (v.speed < 0.15) {
      v.stuckSec += dt;
    }

    // 5. Advance position along lane centerline
    v.segmentDist += v.speed * dt;

    if (v.segmentDist >= seg.length) {
      if (seg.isExitPortal || !seg.toIntersectionId || !v.plannedTurn) {
        // Vehicle cleanly exited the neighborhood perimeter!
        toRemove.add(v.id);
        return;
      }
      // Enter smooth Bezier intersection turn!
      const overshoot = v.segmentDist - seg.length;
      const turn = v.plannedTurn;
      v.phase = 'turn';
      v.activeTurn = turn;
      v.turnDist = Math.min(turn.length * 0.5, overshoot);
      v.occupiedIntersectionId = turn.intersectionId;
      v.waitTimerSec = 0;
      this.intersectionOccupants.get(turn.intersectionId)?.add(v.id);

      const pt = evalQuadBezier(
        turn.p0x,
        turn.p0y,
        turn.p1x,
        turn.p1y,
        turn.p2x,
        turn.p2y,
        v.turnDist / turn.length
      );
      v.x = pt.x;
      v.y = pt.y;
      v.headingRad = pt.headingRad;
      return;
    }

    const pos = this.evalSegmentPos(seg, v.segmentDist);
    v.x = pos.x;
    v.y = pos.y;
    v.headingRad = seg.headingRad;
  }

  private stepVehicleOnTurn(v: AmbientVehicle, dt: number): void {
    const turn = v.activeTurn;
    if (!turn) {
      v.phase = 'segment';
      return;
    }

    let targetSpeed =
      turn.turnKind === 'straight' ? v.maxSpeed : v.maxSpeed * 0.68;
    let nextState: VehicleMotionState = 'cruising';
    let immediateStop = false;

    // A vehicle already inside an intersection turn has right-of-way to clear the box.
    // Use tight clearance checks against non-conflicting stopped vehicles behind perpendicular stop lines.
    const relaxBrakeBuffer = v.stuckSec >= 2.2;
    const frontVehicleCheck = this.checkVehicleInFrontSafetyBox(v, relaxBrakeBuffer);
    if (frontVehicleCheck === 'critical') {
      targetSpeed = 0;
      nextState = 'stopped_vehicle';
      immediateStop = true;
    } else if (frontVehicleCheck === 'brake') {
      if (relaxBrakeBuffer) {
        // Controlled smooth creep to clear the intersection without overlapping or teleporting
        targetSpeed = Math.min(targetSpeed, 0.95);
        nextState = 'slowing';
      } else {
        targetSpeed = 0;
        nextState = 'stopped_vehicle';
      }
    }

    // Pedestrian yield if a crossing pedestrian is directly ahead of bumper or still crossing ahead on exit crosswalk
    const frontPedCheck = this.checkPedestrianInFrontSafetyBox(v);
    let exitCrosswalkAheadOccupied = false;
    if (
      frontPedCheck === 'clear' &&
      this.activeCrosswalks.has(turn.exitCrosswalkId) &&
      turn.length - v.turnDist < 1.05
    ) {
      const fx = Math.cos(v.headingRad);
      const fy = Math.sin(v.headingRad);
      const rx = -fy;
      const ry = fx;
      for (const p of this.pedestrians) {
        if (p.state !== 'crossing' || p.activeCrosswalkId !== turn.exitCrosswalkId) continue;
        const dx = p.x - v.x;
        const dy = p.y - v.y;
        const fwd = dx * fx + dy * fy;
        const lat = Math.abs(dx * rx + dy * ry);
        // Only hold inside the intersection if the pedestrian is still ahead & near our lane path
        if (fwd > 0.15 && fwd < v.style.halfLen + 1.75 && lat < v.style.halfWid + 0.95) {
          exitCrosswalkAheadOccupied = true;
          break;
        }
      }
    }
    if (frontPedCheck !== 'clear' || exitCrosswalkAheadOccupied) {
      targetSpeed = 0;
      nextState = 'stopped_crosswalk';
      if (frontPedCheck === 'critical') immediateStop = true;
    }

    const accel = 2.8;
    const decel = 6.2;
    if (immediateStop) {
      v.speed = 0;
      v.braking = true;
    } else if (targetSpeed < v.speed) {
      v.speed = Math.max(targetSpeed, v.speed - decel * dt);
      v.braking = true;
    } else {
      v.speed = Math.min(targetSpeed, v.speed + accel * dt);
      v.braking = v.speed < 0.15 && targetSpeed === 0;
    }
    v.state = nextState;
    if (v.speed < 0.15) {
      v.stuckSec += dt;
    } else if (v.speed > 0.35) {
      v.stuckSec = 0;
    }

    v.turnDist += v.speed * dt;
    if (v.turnDist >= turn.length) {
      // Completed intersection turn -> transition smoothly onto outgoing lane segment!
      const overshoot = v.turnDist - turn.length;
      if (v.occupiedIntersectionId) {
        this.intersectionOccupants.get(v.occupiedIntersectionId)?.delete(v.id);
        v.occupiedIntersectionId = null;
      }
      const nextSeg = this.roadGraph.segmentById.get(turn.toSegId)!;
      v.phase = 'segment';
      v.segmentId = nextSeg.id;
      v.segmentDist = Math.min(nextSeg.length * 0.5, overshoot);
      v.activeTurn = null;
      v.plannedTurn = this.pickNextTurnForSegment(nextSeg);
      v.stuckSec = 0;
      const pos = this.evalSegmentPos(nextSeg, v.segmentDist);
      v.x = pos.x;
      v.y = pos.y;
      v.headingRad = nextSeg.headingRad;
      return;
    }

    const t = Math.max(0, Math.min(1, v.turnDist / turn.length));
    const pt = evalQuadBezier(
      turn.p0x,
      turn.p0y,
      turn.p1x,
      turn.p1y,
      turn.p2x,
      turn.p2y,
      t
    );
    v.x = pt.x;
    v.y = pt.y;
    v.headingRad = pt.headingRad;
  }

  /**
   * Returns bumper-to-bumper gap in tiles to the closest vehicle ahead in the same lane (or entering the next lane).
   */
  private findNearestLeadVehicleGap(
    v: AmbientVehicle,
    seg: RoadStraightSegment
  ): number | null {
    let minGap = Infinity;
    for (const other of this.vehicles) {
      if (other.id === v.id) continue;
      if (other.phase === 'segment' && other.segmentId === seg.id) {
        const delta = other.segmentDist - v.segmentDist;
        if (delta > 0) {
          const gap = delta - v.style.halfLen - other.style.halfLen;
          if (gap < minGap) minGap = gap;
        }
      } else if (
        other.phase === 'turn' &&
        other.activeTurn &&
        other.activeTurn.fromSegId === seg.id
      ) {
        const delta = seg.length - v.segmentDist + other.turnDist;
        const gap = delta - v.style.halfLen - other.style.halfLen;
        if (gap < minGap) minGap = gap;
      }
    }
    return Number.isFinite(minGap) ? minGap : null;
  }

  private isOutgoingSegmentEntranceBlocked(toSegId: string, selfId: string): boolean {
    for (const other of this.vehicles) {
      if (other.id === selfId) continue;
      if (other.phase === 'segment' && other.segmentId === toSegId && other.segmentDist < 2.35) {
        return true;
      }
      if (other.phase === 'turn' && other.activeTurn?.toSegId === toSegId) {
        return true;
      }
    }
    return false;
  }

  private isAnyPedestrianNearCrosswalkAhead(seg: RoadStraightSegment): boolean {
    if (!seg.endCrosswalkId) return false;
    const cw = this.roadGraph.crosswalkById.get(seg.endCrosswalkId);
    if (!cw) return false;
    const pad = 0.25;
    for (const p of this.pedestrians) {
      if (p.state !== 'crossing') continue;
      if (
        p.x >= cw.bounds.minX - pad &&
        p.x <= cw.bounds.maxX + pad &&
        p.y >= cw.bounds.minY - pad &&
        p.y <= cw.bounds.maxY + pad
      ) {
        return true;
      }
    }
    return false;
  }

  private checkVehicleInFrontSafetyBox(
    v: AmbientVehicle,
    tightForTurnClearance = false
  ): 'clear' | 'brake' | 'critical' {
    const fx = Math.cos(v.headingRad);
    const fy = Math.sin(v.headingRad);
    const rx = -fy;
    const ry = fx;
    let status: 'clear' | 'brake' | 'critical' = 'clear';
    for (const o of this.vehicles) {
      if (o.id === v.id) continue;
      const dx = o.x - v.x;
      const dy = o.y - v.y;
      const fwd = dx * fx + dy * fy;
      if (fwd <= 0.05) continue;
      const lat = Math.abs(dx * rx + dy * ry);

      // Ignore vehicles passing safely in the opposing lane (prevents opposite-direction false freezes!)
      const headingDot = fx * Math.cos(o.headingRad) + fy * Math.sin(o.headingRad);
      if (headingDot < -0.62 && lat > v.style.halfWid + o.style.halfWid + 0.14) {
        continue;
      }

      // While executing a turn inside the intersection, do not false-freeze on perpendicular vehicles
      // properly stopped behind their own stop lines outside our actual swept corridor.
      const isNonConflictingStoppedWaiter =
        v.phase === 'turn' &&
        o.phase === 'segment' &&
        o.speed < 0.15 &&
        o.segmentId !== v.activeTurn?.toSegId &&
        o.occupiedIntersectionId !== v.occupiedIntersectionId;

      const minCenterDist = v.style.halfLen + o.style.halfLen;
      const critFwdPad = tightForTurnClearance || isNonConflictingStoppedWaiter ? 0.16 : 0.42;
      const critLatLimit =
        v.style.halfWid + o.style.halfWid + (tightForTurnClearance || isNonConflictingStoppedWaiter ? 0.08 : 0.22);

      if (fwd < minCenterDist + critFwdPad && lat < critLatLimit) {
        return 'critical';
      }
      if (
        !isNonConflictingStoppedWaiter &&
        fwd < minCenterDist + (tightForTurnClearance ? 0.55 : 0.98) &&
        lat < critLatLimit + 0.10
      ) {
        status = 'brake';
      }
    }
    return status;
  }

  private checkPedestrianInFrontSafetyBox(v: AmbientVehicle): 'clear' | 'brake' | 'critical' {
    const fx = Math.cos(v.headingRad);
    const fy = Math.sin(v.headingRad);
    const rx = -fy;
    const ry = fx;
    let status: 'clear' | 'brake' | 'critical' = 'clear';
    for (const p of this.pedestrians) {
      // Only yield to pedestrians actually crossing road asphalt — never stop inside an intersection
      // for pedestrians standing safely on sidewalks or waiting at the curb (`waiting_crosswalk`).
      if (p.state !== 'crossing') continue;
      const dx = p.x - v.x;
      const dy = p.y - v.y;
      const fwd = dx * fx + dy * fy;
      const lat = Math.abs(dx * rx + dy * ry);
      if (fwd > v.style.halfLen * 0.3 && fwd < v.style.halfLen + 0.68 && lat < v.style.halfWid + 0.38) {
        return 'critical';
      }
      if (fwd > v.style.halfLen * 0.4 && fwd < v.style.halfLen + 1.18 && lat < v.style.halfWid + 0.45) {
        status = 'brake';
      }
    }
    return status;
  }

  /**
   * Produces a smoothly interpolated render snapshot using each subsystem's independent
   * fixed-step accumulator fraction (`vehAlpha` for vehicles, `pedAlpha` for pedestrians),
   * reusing pre-allocated arrays to avoid GC churn.
   */
  getRenderSnapshot(): AmbientRenderSnapshot {
    const vehAlpha = Math.max(0, Math.min(1, this.accumulatorSec / this.config.fixedStepSec));
    const pedAlpha = Math.max(0, Math.min(1, this.pedAccumulatorSec / this.pedFixedStepSec));

    const vLen = this.vehicles.length;
    for (let i = 0; i < vLen; i++) {
      const v = this.vehicles[i]!;
      const x = v.prevX + (v.x - v.prevX) * vehAlpha;
      const y = v.prevY + (v.y - v.prevY) * vehAlpha;
      const headingRad = lerpAngle(v.prevHeadingRad, v.headingRad, vehAlpha);
      const slot = this.renderVehicles[i];
      if (slot) {
        slot.id = v.id;
        slot.style = v.style;
        slot.x = x;
        slot.y = y;
        slot.headingRad = headingRad;
        slot.speed = v.speed;
        slot.braking = v.braking;
        slot.state = v.state;
        slot.phase = v.phase;
        slot.depthBucket = v.depthBucket;
      } else {
        this.renderVehicles.push({
          id: v.id,
          style: v.style,
          x,
          y,
          headingRad,
          speed: v.speed,
          braking: v.braking,
          state: v.state,
          phase: v.phase,
          depthBucket: v.depthBucket,
        });
      }
    }
    this.renderVehicles.length = vLen;

    const pLen = this.pedestrians.length;
    for (let i = 0; i < pLen; i++) {
      const p = this.pedestrians[i]!;
      const interpSpeed = p.prevSpeed + (p.speed - p.prevSpeed) * pedAlpha;
      const actualVelMag = Math.hypot(p.vx, p.vy);
      const moveSpeed =
        p.state === 'pausing' || p.state === 'waiting_crosswalk'
          ? Math.min(interpSpeed, actualVelMag)
          : interpSpeed;
      const x = p.prevX + (p.x - p.prevX) * pedAlpha;
      const y = p.prevY + (p.y - p.prevY) * pedAlpha;
      const headingRad = lerpAngle(p.prevHeadingRad, p.headingRad, pedAlpha);
      const walkPhase = p.prevWalkPhase + (p.walkPhase - p.prevWalkPhase) * pedAlpha;
      const slot = this.renderPedestrians[i];
      if (slot) {
        slot.id = p.id;
        slot.appearance = p.appearance;
        slot.x = x;
        slot.y = y;
        slot.vx = p.vx;
        slot.vy = p.vy;
        slot.moveSpeed = moveSpeed;
        slot.headingRad = headingRad;
        slot.facingDir = p.facingDir;
        slot.walkPhase = walkPhase;
        slot.state = p.state;
        slot.elevatedCurb = p.elevatedCurb;
        slot.depthBucket = p.depthBucket;
      } else {
        this.renderPedestrians.push({
          id: p.id,
          appearance: p.appearance,
          x,
          y,
          vx: p.vx,
          vy: p.vy,
          moveSpeed,
          headingRad,
          facingDir: p.facingDir,
          walkPhase,
          state: p.state,
          elevatedCurb: p.elevatedCurb,
          depthBucket: p.depthBucket,
        });
      }
    }
    this.renderPedestrians.length = pLen;

    return this.renderSnapshotWrapper;
  }

  /**
   * Returns the cached Corner Café walk polyline (computed once lazily via A* rather than every frame).
   */
  getOrBuildCafeRoutePts(): Array<{ x: number; y: number }> {
    if (this.cafeRoutePtsCache) return this.cafeRoutePtsCache;
    const pb = this.layout.playerParcelBounds;
    const playerCx = (pb.minX + pb.maxX) * 0.5;
    const playerCy = (pb.minY + pb.maxY) * 0.5;
    const cafeBldg =
      this.layout.buildings
        .filter((b) => b.archetype === 'corner_shophouse' && b.palette.name === 'warm_ochre_cafe')
        .sort(
          (a, b) =>
            Math.hypot(a.gx + a.w * 0.5 - playerCx, a.gy + a.h * 0.5 - playerCy) -
            Math.hypot(b.gx + b.w * 0.5 - playerCx, b.gy + b.h * 0.5 - playerCy)
        )[0] ?? this.layout.buildings[0];

    const homeStartId = this.pedGraph.nodeById.has('dest_player_apartment_entry')
      ? 'dest_player_apartment_entry'
      : this.pedGraph.destinationIds[0]!;
    const cafeEntranceX = cafeBldg ? cafeBldg.entrance.doorX : pb.minX - 4;
    const cafeEntranceY = cafeBldg ? cafeBldg.entrance.doorY : pb.minY - 4;

    let cafeNodeId = this.pedGraph.destinationIds[0]!;
    let bestDist = Infinity;
    for (const id of this.pedGraph.destinationIds) {
      const n = this.pedGraph.nodeById.get(id);
      if (!n) continue;
      const d = Math.hypot(n.x - cafeEntranceX, n.y - cafeEntranceY);
      if (d < bestDist) {
        bestDist = d;
        cafeNodeId = id;
      }
    }

    const pathIds = findPedestrianPath(this.pedGraph, homeStartId, cafeNodeId);
    this.cafeRoutePtsCache =
      pathIds.length >= 2
        ? pathIds.map((id) => {
            const n = this.pedGraph.nodeById.get(id)!;
            return { x: n.x, y: n.y };
          })
        : [
            { x: pb.minX + (pb.maxX - pb.minX) * 0.5, y: pb.maxY + 0.8 },
            { x: cafeEntranceX, y: cafeEntranceY + 0.6 },
          ];
    return this.cafeRoutePtsCache;
  }

  /**
   * Automated simulation spatial & safety invariant validator (used by acceptance & unit tests):
   * Verifies ZERO vehicles on sidewalks/buildings/trees, ZERO pedestrians inside buildings/trees or
   * illegal asphalt, ZERO vehicle-vehicle overlaps, and ZERO vehicle-pedestrian collisions.
   */
  validateSimulationState(): AmbientValidationReport {
    const errors: string[] = [];

    const isInsideAsphalt = (x: number, y: number, margin = 0): boolean => {
      for (const rx of this.layout.roadsX) {
        if (x >= rx.asphaltMin + margin && x <= rx.asphaltMax - margin) return true;
      }
      for (const ry of this.layout.roadsY) {
        if (y >= ry.asphaltMin + margin && y <= ry.asphaltMax - margin) return true;
      }
      return false;
    };

    const isInsideAnyBuilding = (x: number, y: number, pad = 0): string | null => {
      const pf = this.layout.playerBuildingFootprint;
      if (x > pf.minX - pad && x < pf.maxX + pad && y > pf.minY - pad && y < pf.maxY + pad) {
        return 'player_apartment';
      }
      for (const b of this.layout.buildings) {
        if (x > b.gx - pad && x < b.gx + b.w + pad && y > b.gy - pad && y < b.gy + b.h + pad) {
          return b.id;
        }
      }
      return null;
    };

    // 1. Validate every vehicle stays strictly inside road asphalt, clear of buildings/trees/other vehicles
    let turningVehicles = 0;
    let stoppedVehicles = 0;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i]!;
      if (v.phase === 'turn') turningVehicles++;
      if (v.speed < 0.15) stoppedVehicles++;

      if (!isInsideAsphalt(v.x, v.y, 0.05)) {
        errors.push(`Vehicle ${v.id} left road asphalt at (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`);
      }
      const hitBldg = isInsideAnyBuilding(v.x, v.y, v.style.halfWid);
      if (hitBldg) {
        errors.push(`Vehicle ${v.id} overlaps building ${hitBldg}`);
      }
      for (const tr of this.layout.trees) {
        if (Math.hypot(tr.gx - v.x, tr.gy - v.y) < tr.trunkRadiusTiles + v.style.halfWid) {
          errors.push(`Vehicle ${v.id} overlaps tree ${tr.id}`);
        }
      }
      for (let j = i + 1; j < this.vehicles.length; j++) {
        const o = this.vehicles[j]!;
        const minCenterDist = Math.min(v.style.halfWid, o.style.halfWid) * 1.45;
        if (Math.hypot(v.x - o.x, v.y - o.y) < minCenterDist) {
          errors.push(`Vehicles ${v.id} and ${o.id} collided at (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`);
        }
      }
    }

    // 2. Validate every pedestrian stays clear of buildings, tree trunks, non-crosswalk asphalt & vehicles
    let crossingPedestrians = 0;
    let waitingPedestrians = 0;
    for (const p of this.pedestrians) {
      if (p.state === 'crossing') crossingPedestrians++;
      if (p.state === 'waiting_crosswalk') waitingPedestrians++;

      const hitBldg = isInsideAnyBuilding(p.x, p.y, -0.05);
      if (hitBldg) {
        errors.push(`Pedestrian ${p.id} inside building ${hitBldg} at (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
      }
      for (const tr of this.layout.trees) {
        if (Math.hypot(tr.gx - p.x, tr.gy - p.y) < tr.trunkRadiusTiles) {
          errors.push(`Pedestrian ${p.id} inside tree trunk ${tr.id}`);
        }
      }
      // If standing on asphalt, must be on a designated crosswalk!
      if (isInsideAsphalt(p.x, p.y, 0.12)) {
        const onValidCrosswalk = this.roadGraph.crosswalks.some(
          (cw) =>
            p.x >= cw.bounds.minX - 0.35 &&
            p.x <= cw.bounds.maxX + 0.35 &&
            p.y >= cw.bounds.minY - 0.35 &&
            p.y <= cw.bounds.maxY + 0.35
        );
        if (!onValidCrosswalk) {
          errors.push(
            `Pedestrian ${p.id} walked onto non-crosswalk road asphalt at (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`
          );
        }
      }
      // Never collide with a moving vehicle!
      for (const v of this.vehicles) {
        const dist = Math.hypot(v.x - p.x, v.y - p.y);
        if (dist < v.style.halfWid + 0.14) {
          errors.push(
            `Pedestrian ${p.id} collided with vehicle ${v.id} (dist=${dist.toFixed(2)})`
          );
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      metrics: {
        vehicleCount: this.vehicles.length,
        pedestrianCount: this.pedestrians.length,
        turningVehicles,
        stoppedVehicles,
        crossingPedestrians,
        waitingPedestrians,
        simTimeSec: Number(this.simTimeSec.toFixed(2)),
      },
    };
  }
}

// ============================================================================
// SINGLE SHARED AMBIENT SIMULATION MANAGER (NO DUPLICATE INTERVALS)
// ============================================================================

let sharedAmbientSim: PhysicalAmbientSimulation | null = null;
let sharedAmbientKey = '';

export function getOrCreatePhysicalAmbientSim(
  layout: PhysicalNeighborhoodLayout
): PhysicalAmbientSimulation {
  const key = layoutKey(layout);
  if (!sharedAmbientSim || sharedAmbientKey !== key) {
    sharedAmbientSim = new PhysicalAmbientSimulation(layout);
    sharedAmbientKey = key;
  }
  return sharedAmbientSim;
}

export function resetPhysicalAmbientSimForTesting(): void {
  sharedAmbientSim = null;
  sharedAmbientKey = '';
}

// ============================================================================
// REAL LOCATION-BASED PHYSICAL JOBS: CORNER CAFÉ WALK & DELIVERY SCOOTER ROUTE
// ============================================================================

export interface OutdoorWorkVisualState {
  mode: 'cafe' | 'delivery';
  phase: 'commuting_out' | 'working' | 'returning';
  x: number;
  y: number;
  headingRad: number;
  facingDir: IsoFacingDir;
  walkPhase: number;
  destinationLabelEn: string;
  destinationLabelVi: string;
}

function samplePolyline(
  pts: Array<{ x: number; y: number }>,
  tRaw: number
): { x: number; y: number; dx: number; dy: number } {
  if (pts.length === 0) return { x: 0, y: 0, dx: 1, dy: 0 };
  if (pts.length === 1) return { x: pts[0]!.x, y: pts[0]!.y, dx: 1, dy: 0 };
  const t = Math.max(0, Math.min(1, tRaw));
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.max(0.001, Math.hypot(pts[i + 1]!.x - pts[i]!.x, pts[i + 1]!.y - pts[i]!.y));
    segLens.push(len);
    totalLen += len;
  }
  let targetDist = t * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    if (targetDist <= segLens[i]! || i === segLens.length - 1) {
      const localT = Math.max(0, Math.min(1, targetDist / segLens[i]!));
      const a = pts[i]!;
      const b = pts[i + 1]!;
      return {
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
        dx: b.x - a.x,
        dy: b.y - a.y,
      };
    }
    targetDist -= segLens[i]!;
  }
  const last = pts[pts.length - 1]!;
  return { x: last.x, y: last.y, dx: 1, dy: 0 };
}

/**
 * Computes the Founder's authoritative outdoor world-space position during active
 * physical neighborhood jobs (`job_cafe` at the real Corner Café building or
 * `job_courier` riding a delivery scooter along valid road lanes).
 */
export function computeOutdoorWorkVisualState(
  sim: PhysicalAmbientSimulation,
  mode: 'cafe' | 'delivery',
  progressRaw: number,
  tSec: number
): OutdoorWorkVisualState {
  const progress = Math.max(0, Math.min(1, progressRaw));
  const layout = sim.layout;

  if (mode === 'cafe') {
    const pts = sim.getOrBuildCafeRoutePts();

    if (progress < 0.16) {
      const s = samplePolyline(pts, progress / 0.16);
      return {
        mode: 'cafe',
        phase: 'commuting_out',
        x: s.x,
        y: s.y,
        headingRad: Math.atan2(s.dy, s.dx),
        facingDir: worldVelToIsoFacing(s.dx, s.dy, 'NW'),
        walkPhase: (tSec * 7.2) % (Math.PI * 2),
        destinationLabelEn: 'Walking to Corner Café',
        destinationLabelVi: 'Đi bộ tới Quán Cà phê',
      };
    }
    if (progress <= 0.86) {
      const endPt = pts[pts.length - 1]!;
      return {
        mode: 'cafe',
        phase: 'working',
        x: endPt.x,
        y: endPt.y,
        headingRad: Math.PI * 0.5,
        facingDir: 'SE',
        walkPhase: 0,
        destinationLabelEn: 'Working @ Corner Café',
        destinationLabelVi: 'Đang pha chế @ Quán Cà phê',
      };
    }
    const revPts = [...pts].reverse();
    const s = samplePolyline(revPts, (progress - 0.86) / 0.14);
    return {
      mode: 'cafe',
      phase: 'returning',
      x: s.x,
      y: s.y,
      headingRad: Math.atan2(s.dy, s.dx),
      facingDir: worldVelToIsoFacing(s.dx, s.dy, 'SE'),
      walkPhase: (tSec * 7.2) % (Math.PI * 2),
      destinationLabelEn: 'Returning Home',
      destinationLabelVi: 'Đi bộ về căn hộ',
    };
  }

  // Delivery scooter route strictly following the neighborhood inner road ring around the player parcel
  const rx = layout.roadsX;
  const ry = layout.roadsY;
  const westRoad = rx[1] ?? rx[0]!;
  const eastRoad = rx[2] ?? rx[rx.length - 1]!;
  const northRoad = ry[1] ?? ry[0]!;
  const southRoad = ry[2] ?? ry[ry.length - 1]!;

  const westCenter = (westRoad.asphaltMin + westRoad.asphaltMax) * 0.5;
  const eastCenter = (eastRoad.asphaltMin + eastRoad.asphaltMax) * 0.5;
  const northCenter = (northRoad.asphaltMin + northRoad.asphaltMax) * 0.5;
  const southCenter = (southRoad.asphaltMin + southRoad.asphaltMax) * 0.5;

  // Right-hand lane offsets along the 4-road neighborhood loop
  const loopPts = [
    { x: westCenter + 0.55, y: southCenter + 0.55 }, // Start near player apartment south curb
    { x: eastCenter + 0.55, y: southCenter + 0.55 }, // Drive East along South Ave
    { x: eastCenter + 0.55, y: northCenter - 0.55 }, // Turn North up East Ave (dropoff zone)
    { x: westCenter - 0.55, y: northCenter - 0.55 }, // Drive West past Corner Café pickup
    { x: westCenter - 0.55, y: southCenter + 0.55 }, // Return South along West Ave
    { x: westCenter + 0.55, y: southCenter + 0.55 },
  ];
  const loops = 2;
  const loopT = (progress * loops) % 1;
  const s = samplePolyline(loopPts, loopT);
  const phase: OutdoorWorkVisualState['phase'] =
    progress < 0.2 ? 'commuting_out' : progress > 0.85 ? 'returning' : 'working';

  return {
    mode: 'delivery',
    phase,
    x: s.x,
    y: s.y,
    headingRad: Math.atan2(s.dy, s.dx),
    facingDir: worldVelToIsoFacing(s.dx, s.dy, 'SE'),
    walkPhase: 0,
    destinationLabelEn:
      phase === 'commuting_out'
        ? 'Scooter Pickup'
        : phase === 'returning'
        ? 'Returning Home'
        : 'Delivering Orders',
    destinationLabelVi:
      phase === 'commuting_out'
        ? 'Xe máy nhận đơn'
        : phase === 'returning'
        ? 'Đang về nhà'
        : 'Đang giao hàng',
  };
}

