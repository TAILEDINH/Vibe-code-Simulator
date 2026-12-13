# AI Factory Simulator — 2.5D Elevated Background Scene Specification

## 1. Canonical Isometric Projection & Camera Measurements
- **Tile Dimensions (`src/office25d/isoMath.ts`)**: `ISO_TILE_W = 68 px`, `ISO_TILE_H = 48 px` (`H/W = 0.70588 ≈ sin(45°)`, matching Kenney Furniture Kit v2.0).
- **Basis Vectors at `zoom = 1.0`**:
  - `+X` step (NE → SE): `(+34, +24) px`
  - `+Y` step (NW → SW): `(-34, +24) px`
- **Wall Heights (`src/office25d/spriteAtlas.ts`)**:
  - Back walls (North `H`, West `V`): `38 * zoom` px
  - Cutaway front walls: `12 * zoom` px
  - Window aperture: `[24% .. 84%]` of wall height (`9.12 .. 31.92 px` at `zoom = 1.0`)
- **Default Camera Zoom**: `1.0` (user zoom range `0.55 .. 1.9`, interactive pan `(panX, panY)`).

## 2. Physical Space Measurements (`PhysicalSpaceCanvas25D.tsx`)
| Stage | Concept | Grid | Floor Diamond (`zoom = 1.0`) | Back Windows | Door | Exterior Theme |
|---|---|---|---|---|---|---|
| Stage 0 | Rented Room (Floor 4 Urban Vietnam) | `6 × 5` | `374 × 264 px` | North `[1]` | South `x = 2` | `physical_floor4` |
| Stage 1–2 | Home Office / Indie Apartment (Floor 5) | `8 × 6` | `476 × 336 px` | North `[1, 4]`, West `[2]` | South `x = 4` | `physical_floor4` |
| Stage 3–7 | Flagship Physical Studio HQ (High-Rise) | `10 × 8` | `612 × 432 px` | North `[2, 3]`, West `[3]` | South `x = 5` | `virtual_tower` |

## 3. Virtual Studio Measurements (`VirtualOfficeCanvas25D.tsx`)
- **Total Grid**: `32 × 32` tiles (`VIRTUAL_OFFICE_GRID_WIDTH × VIRTUAL_OFFICE_GRID_HEIGHT`).
- **Initial Unlocked Floorplate (`unlockedBounds`)**: `[10..22] × [10..22]` (`12 × 12` tiles = `816 × 576 px` at `zoom = 1.0`), expandable dynamically up to `24 × 18` / `32 × 32`.
- **Starter Room**: `x = 13, y = 13, width = 6, height = 5` (`374 × 264 px`), Main Entrance `(16, 18)`.
- **Camera Center**: `(16, 15.5)`.

## 4. Layer Stack (Shared `(originX, originY, zoom)` Coordinate Origin)
1. **Layers 1–2 — Distant Elevated Exterior Skyline**: Uniform aspect-preserving cover fit with subtle high-altitude parallax (`physical_floor4_exterior_1796898102950.jpg` `1376×768`, `virtual_tower_skyline_1796898104713.jpg` `1376×768`) + soft aerial perspective veil.
2. **Layer 3 — Elevated Architectural Building Cutaway Shell**:
   - *Physical Space (Stages 0–2)*: Concrete floor slab rim (`14px`), descending 2.3 lower stories of weathered Vietnamese residential concrete facade (neighbor windows, rain awnings, floor ledges, AC unit box), stairwell doorway landing, and solid back-wall concrete cross-section thickness (`5.5px`).
   - *Virtual Studio & High-Rise Stages*: Brushed-slate steel structural floorplate slab (`18px`) with subtle cyan bevel, descending 2.5 stories of reflective high-rise curtain-wall glass & mullions fading into altitude haze, low back glass parapet around `unlockedBounds`, and architectural raised-floor deck.
3. **Layer 6 / 6b — Floor Tiles & Window Daylight Beams**: Exact tile grid + soft morning sunlight cast beneath North/West windows.
4. **Layers 7–11 — Independent Interactive/Editable Layers**: Rugs, depth-sorted back walls & framed translucent windows, editable furniture & desk-top props, Founder / Robot Agents, cutaway front walls, room badges, and UI overlays.
