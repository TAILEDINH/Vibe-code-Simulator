import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  VIRTUAL_OFFICE_GRID_HEIGHT,
  VIRTUAL_OFFICE_GRID_WIDTH,
} from '../../core/office/officeTypes';
import {
  ISO_TILE_H,
  ISO_TILE_W,
  gridToScreen,
  screenToGridTile,
  tileCenterToScreen,
} from '../isoMath';
import {
  PHYSICAL_BALCONY_DEPTH,
  PHYSICAL_CORRIDOR_DEPTH,
  getPhysicalMapMetrics,
} from '../physicalApartmentMap';
import {
  CITY_DISTRICT_BUILDINGS,
  CITY_STREET_BANDS_X,
  CITY_STREET_BANDS_Y,
  VIRTUAL_ENV_BOUNDS,
  VIRTUAL_TOWER_FLOOR_NUMBER,
  getVirtualTowerMapMetrics,
} from '../virtualOfficeTowerMap';
import { validateUrbanCityLayout } from '../urbanCityLayout';
import {
  getPhysicalNeighborhoodLayout,
  validatePhysicalNeighborhoodLayout,
} from '../physicalNeighborhoodLayout';
import {
  GROUND_ELEVATION_Z,
  OFFICE_ELEVATION_Z,
  PHYSICAL_APARTMENT_ELEVATION_Z,
} from '../worldElevation';

describe('Coherent 2.5D Architectural Cutaway Maps (Physical Space & Virtual Studio)', () => {
  it('removes all flat generic background raster images so environments render as coherent 2.5D maps', () => {
    const imagesDir = path.join(process.cwd(), 'src/assets/images');
    const files = fs.existsSync(imagesDir) ? fs.readdirSync(imagesDir) : [];
    const rasterBgs = files.filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
    expect(rasterBgs).toEqual([]);
  });

  it('constructs Physical Space Floor 3/4 apartment map with exact playable room, connected North balcony, and South hallway corridor', () => {
    // Stage 0: 6x5 rented room with articulated bay window nook, East kitchenette, North balcony, and South corridor
    const m0 = getPhysicalMapMetrics(6, 5, 1.0, false);
    expect(m0.roomW).toBe(6);
    expect(m0.roomH).toBe(5);
    expect(m0.balconyDepthTiles).toBe(PHYSICAL_BALCONY_DEPTH);
    expect(m0.corridorDepthTiles).toBe(PHYSICAL_CORRIDOR_DEPTH);
    expect(m0.bayNookWidthTiles).toBeGreaterThan(1);
    expect(m0.kitchenWingWidthTiles).toBeGreaterThan(2);
    expect(m0.totalMinX).toBeLessThan(0);
    expect(m0.totalMaxX).toBeGreaterThan(6);
    expect(m0.totalMinY).toBeCloseTo(-PHYSICAL_BALCONY_DEPTH, 5);
    expect(m0.totalMaxY).toBeCloseTo(5 + PHYSICAL_CORRIDOR_DEPTH, 5);
    expect(m0.lowerCutawayDropPx).toBeGreaterThan(100);

    // Verify exact playable diamond geometry remains 100% locked to canonical 68x48 projection
    const pN = gridToScreen(0, 0, 640, 200, 1.0);
    const pE = gridToScreen(6, 0, 640, 200, 1.0);
    const pS = gridToScreen(6, 5, 640, 200, 1.0);
    const pW = gridToScreen(0, 5, 640, 200, 1.0);
    expect(pE.sx - pW.sx).toBe((6 + 5) * (ISO_TILE_W * 0.5));
    expect(pS.sy - pN.sy).toBe((6 + 5) * (ISO_TILE_H * 0.5));

    // Stage 1-2: 8x6 indie apartment & Stage 3+: 10x8 HQ suite
    const m1 = getPhysicalMapMetrics(8, 6, 1.0, false);
    const m3 = getPhysicalMapMetrics(10, 8, 1.0, true);
    expect(m1.roomW).toBe(8);
    expect(m3.lowerCutawayDropPx).toBeGreaterThan(m1.lowerCutawayDropPx);
    expect(m0.lowerCutawayDropPx).toBe(PHYSICAL_APARTMENT_ELEVATION_Z);

    // Physical Space Outdoor Residential Neighborhood spatial validation across all room sizes (6x5, 8x6, 10x8)
    for (const [rw, rh, hq] of [
      [6, 5, false],
      [8, 6, false],
      [10, 8, true],
    ] as const) {
      const res = validatePhysicalNeighborhoodLayout(rw, rh, hq);
      expect(res.valid, res.errors.join('; ')).toBe(true);
      expect(res.stats.areaExpansionFactor).toBeGreaterThanOrEqual(2.0);
      expect(res.stats.roadCount).toBeGreaterThanOrEqual(8);
      expect(res.stats.intersectionCount).toBeGreaterThanOrEqual(16);
      expect(res.stats.buildingCount).toBeGreaterThanOrEqual(25);
      expect(res.stats.parkCount).toBeGreaterThanOrEqual(2);
      expect(res.stats.treeCount).toBeGreaterThanOrEqual(24);
      expect(res.stats.foregroundMaxTopZ).toBeLessThan(res.stats.apartmentElevationZ);
      const layout = getPhysicalNeighborhoodLayout(rw, rh, hq);
      for (const b of layout.buildings) {
        expect(b.baseZ).toBe(GROUND_ELEVATION_Z);
      }
      for (const t of layout.trees) {
        expect(t.baseZ).toBe(GROUND_ELEVATION_Z);
      }
    }
  });

  it('constructs Virtual Studio 32x32 Floor-42 high-rise office map with exact 1,024-cell 1:1 projection, expanded environment, and separated city towers & narrow streets', () => {
    const metrics = getVirtualTowerMapMetrics(
      VIRTUAL_OFFICE_GRID_WIDTH,
      VIRTUAL_OFFICE_GRID_HEIGHT,
      1.0
    );

    expect(metrics.gridW).toBe(32);
    expect(metrics.gridH).toBe(32);
    expect(metrics.gridCellCount).toBe(1024);
    expect(metrics.floorNumber).toBe(VIRTUAL_TOWER_FLOOR_NUMBER);
    expect(metrics.floorNumber).toBeGreaterThanOrEqual(40);
    expect(metrics.floorNumber).toBeLessThanOrEqual(45);
    expect(metrics.diamondW).toBe((32 + 32) * (ISO_TILE_W * 0.5)); // 2176 px
    expect(metrics.diamondH).toBe((32 + 32) * (ISO_TILE_H * 0.5)); // 1536 px
    expect(metrics.lowerCutawayDropPx).toBeGreaterThan(160);

    // Expanded environment extent (~2x wider & deeper than old 60x53 bounds)
    const envW = VIRTUAL_ENV_BOUNDS.maxX - VIRTUAL_ENV_BOUNDS.minX;
    const envH = VIRTUAL_ENV_BOUNDS.maxY - VIRTUAL_ENV_BOUNDS.minY;
    expect(envW).toBeGreaterThanOrEqual(110);
    expect(envH).toBeGreaterThanOrEqual(110);

    // Connected South Elevator Lobby sits strictly outside playable 0..32 grid along South edge (y >= 32)
    expect(metrics.elevatorLobbyBounds.minY).toBe(32);
    expect(metrics.elevatorLobbyBounds.maxY).toBeGreaterThan(32);
    expect(metrics.elevatorLobbyBounds.minX).toBeGreaterThanOrEqual(0);
    expect(metrics.elevatorLobbyBounds.maxX).toBeLessThanOrEqual(32);

    // Connected East Sky Terrace sits strictly outside playable 0..32 grid along East edge (x >= 32)
    expect(metrics.skyTerraceBounds.minX).toBe(32);
    expect(metrics.skyTerraceBounds.maxX).toBeGreaterThan(32);
    expect(metrics.skyTerraceBounds.minY).toBeGreaterThanOrEqual(0);
    expect(metrics.skyTerraceBounds.maxY).toBeLessThanOrEqual(32);

    // Exact 1:1 round-trip verification across ALL 1,024 logical cells at multiple zooms
    for (const zoom of [0.42, 0.62, 1.0, 1.6]) {
      let verified = 0;
      for (let gy = 0; gy < 32; gy++) {
        for (let gx = 0; gx < 32; gx++) {
          const center = tileCenterToScreen(gx, gy, 720, 120, zoom);
          const mapped = screenToGridTile(center.cx, center.cy, 720, 120, zoom);
          expect(mapped.x).toBe(gx);
          expect(mapped.y).toBe(gy);
          verified += 1;
        }
      }
      expect(verified).toBe(1024);
    }

    // Narrow believable streets (1.5..2.8 tiles wide)
    for (const s of [...CITY_STREET_BANDS_X, ...CITY_STREET_BANDS_Y]) {
      const width = s.max - s.min;
      expect(width).toBeGreaterThanOrEqual(1.5);
      expect(width).toBeLessThanOrEqual(2.8);
    }

    // Full urban masterplan validation: zero floating buildings, zero road overlaps, valid parks & trees
    const urban = validateUrbanCityLayout();
    expect(urban.valid, urban.errors.join('; ')).toBe(true);
    expect(urban.stats.nearMaxTopZ).toBeLessThan(OFFICE_ELEVATION_Z);

    // Distinct separated city towers: zero overlap with playable 32x32 HQ footprint and zero overlap with each other
    expect(CITY_DISTRICT_BUILDINGS.length).toBeGreaterThanOrEqual(40);
    const archetypes = new Set(CITY_DISTRICT_BUILDINGS.map((b) => b.archetype));
    expect(archetypes.size).toBeGreaterThanOrEqual(5);

    for (let i = 0; i < CITY_DISTRICT_BUILDINGS.length; i++) {
      const a = CITY_DISTRICT_BUILDINGS[i]!;
      expect(a.baseZ).toBe(GROUND_ELEVATION_Z);
      const overlapsHq = a.gx < 35 && a.gx + a.w > -2 && a.gy < 36 && a.gy + a.h > -2;
      expect(overlapsHq, `Building ${a.id} must not overlap HQ tower`).toBe(false);
      for (let j = i + 1; j < CITY_DISTRICT_BUILDINGS.length; j++) {
        const b = CITY_DISTRICT_BUILDINGS[j]!;
        const overlap =
          a.gx < b.gx + b.w &&
          a.gx + a.w > b.gx &&
          a.gy < b.gy + b.h &&
          a.gy + a.h > b.gy;
        expect(overlap, `Buildings ${a.id} and ${b.id} must have clear gap`).toBe(false);
      }
    }
  });
});
