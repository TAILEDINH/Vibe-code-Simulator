# AI Factory Simulator — 2.5D Isometric Architectural Map Reference & Specification

## 1. Exact Engine Projection & Measured Playable Map Geometry

All map layers share one canonical isometric projection defined in `src/office25d/isoMath.ts`:

- **Tile Dimensions**: `ISO_TILE_W = 68 px`, `ISO_TILE_H = 48 px` (`H/W = 0.7059`, slope `35.22°`)
- **Basis Vectors**:
  - `+X`: `(+34 * zoom, +24 * zoom)`
  - `+Y`: `(-34 * zoom, +24 * zoom)`
- **Interior Wall Heights** (`spriteAtlas.ts`):
  - Full back wall: `38 * zoom` px
  - Front cutaway wall: `12 * zoom` px
- **Preserved Systems (Unmodified)**:
  - All furniture pivots, ground anchors, rotations, footprints, depth sorting, pathfinding, and placement coordinates remain 100% intact.

### Measured Playable Environments

| Environment | Grid Bounds | Playable Diamond (`zoom = 1.0`) | Default Camera Zoom | Doors / Windows |
| --- | --- | --- | --- | --- |
| **Physical Space — Stage 0** (Rented Room, Floor 4) | `6 × 5` (`0..6 × 0..5`) | `374 × 264 px` | `1.10` | North Window `x=1`; South Door `x=2` |
| **Physical Space — Stages 1–2** (Indie Apt, Floor 4) | `8 × 6` (`0..8 × 0..6`) | `476 × 336 px` | `1.02` | North Windows `x=1,4`; West Window `y=2`; South Door `x=4` |
| **Physical Space — Stages 3–7** (Studio HQ Suite) | `10 × 8` (`0..10 × 0..8`) | `612 × 432 px` | `0.95` | North Windows `x=2,3`; West Window `y=3`; South Door `x=5` |
| **Virtual Studio — AI Factory HQ** (Tower Floor 25) | `32 × 32` (`0..32 × 0..32`), active `unlockedBounds` (`10..22 × 10..22` expandable to `32×32`) | `2176 × 1536 px` | `0.78` (min `0.38`, max `2.0`) | Starter Room `13..19 × 13..18`, Main Entrance `(16, 18)` |

---

## 2. Architectural Reference Board & Adopted Characteristics

Researched professional 2.5D isometric architectural cutaway games & interior section designs (such as *Unpacking*, *The Sims* architectural cutaway mode, *Two Point Hospital*, and *Software Inc.*):

1. **Dollhouse / Architectural Section Cutaway (No Flat Background Wallpapers)**:
   - Back walls (`North` & `West`) render full-height with true structural concrete thickness (`8–10 px * zoom`), dark-slate section caps, and recessed window frames.
   - Front walls (`South` & `East`) slice cleanly to low cutaway curbs (`10–12 px * zoom`) so characters and furniture are never occluded.
2. **Connected Architectural Context (Not Floating Rooms)**:
   - **Residential Apartment (Floor 3/4)**: Real rooms always connect to an exterior loggia/balcony on the window side and a shared hallway corridor + stairwell on the entrance side. Showing a solid 1.5–2 story architectural cutaway section below the concrete floor slab (with neighbor windows, awnings, and drainpipe) plus subtle hazy distant rooftop silhouettes outside the North/West windows communicates Floor 3/4 elevation naturally.
   - **High-Rise Tech Office Floor (Floor 25)**: Real office floors have a full structural floorplate (`32×32`), perimeter floor-to-ceiling aluminum-mullioned glass curtain walls, concrete structural core columns at regular structural bays (`8` tiles), a connected elevator lobby vestibule (`F25` lift doors) feeding a central circulation spine, a compact exterior sky terrace, and subtle hazy high-rise tower silhouettes visible *through* the curtain glass.
3. **Coherent Rendering Language**:
   - Every architectural layer uses the exact same `gridToScreen` (`68×48`) math, crisp slate outlines (`#334155`), cel-shaded daylight lighting (sunlit SW face, shaded SE face), warm wood/terrazzo/plaster residential tones for Physical Space, and cool brushed-aluminum/glass/concrete tones for Virtual Studio.

---

## 3. Coherent 12-Layer Map Architecture

### Physical Space (`src/office25d/physicalApartmentMap.ts`)
1. Elevated daylight sky/haze canvas + distant low-contrast isometric Vietnamese rooftop silhouettes (Floor 4 elevation cue)
2. Solid 2-story weathered Vietnamese apartment cutaway section beneath the concrete floorplate (neighbor windows, metal grilles, rain awnings, vertical rainwater pipe, AC bracket)
3. Structural floor concrete slab rim spanning apartment + rear balcony + front hallway corridor
4. **North Exterior Balcony / Loggia** (`gy ∈ [-1.35..0]`): ceramic tiles, iron safety railing balustrade, outdoor AC condenser, terracotta plants, laundry rail
5. **South Shared Apartment Hallway & Stairwell** (`gy ∈ [roomH..roomH+1.85]`): cream/terrazzo corridor tiles, welcome mat aligned to `doorSouthX`, room plaque (`P.402` / `P.405`), descending concrete stairwell steps (`Floor 4 -> Floor 3`) with painted steel handrail, low cutaway corridor guardrail
6. Playable room floor tiles (`warm_oak` / `herringbone_wood` / `marble_grid`) + interior baseboard perimeter shadow
7. Morning daylight shafts streaming through actual North/West window openings
8. Thick structural back cutaway walls (`North` & `West`) + recessed window reveals
9. Existing rug layer, depth-sorted walls, interactive furniture, and animated Founder (100% unmodified placement)
10. Foreground low cutaway South/East wall rims with clean doorway jambs framing `doorSouthX`

### Virtual Studio (`src/office25d/virtualOfficeTowerMap.ts`)
1. Elevated Floor-25 daylight sky/mist canvas + subtle distant high-rise tower silhouettes strictly in `68×48` isometric projection
2. Solid 2-story modern glass curtain-wall tower cutaway section beneath the full `32×32` floorplate (reflective sky-blue glass, aluminum mullions, light-concrete spandrel beams)
3. **South Elevator Lobby Core** (`gx ∈ [13..19], gy ∈ [32..34.8]`): polished terrazzo elevator hall, 3 brushed-steel lift doors, `F25` indicator, glass security entry doors feeding the central circulation spine
4. **East Architectural Sky Terrace** (`gx ∈ [32..33.6], gy ∈ [11..21]`): slatted timber decking, clear glass safety balustrade, architectural planter boxes
5. Full `32×32` high-rise office floorplate:
   - Structural concrete perimeter columns every `8` tiles
   - Floor-to-ceiling **North & West perimeter glass curtain walls** (`44 * zoom` px) with aluminum mullions & inward perimeter daylight glow
   - Expansion shell-space wings (raised-access concrete bay panels outside `unlockedBounds`) + central terrazzo walkway spine connecting South Elevator Lobby to active studio
   - Bright active `unlockedBounds` office deck with sleek translucent architectural zone border
6. Existing player-built rooms, glass partitions, doors, windows, furniture, and animated AI Robot Employees (100% unmodified placement)
7. Foreground low cutaway perimeter slab & glass balustrade curb along South (`y=32`) & East (`x=32`)
