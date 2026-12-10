# Competitive UI & HUD Research — PC Management & Tycoon Simulators
## Idle Vibe Code Simulator

This research synthesizes direct visual inspection of in-game gameplay interfaces across seven benchmark PC management simulation games (+ genre peers) to establish the **full-screen studio world + edge-HUD** architecture.

---

## 1. Two Point Hospital
- **Reference Source:** https://playcraft.space/gallery/two-point-hospital/reception-hud-marketing-licence/ (and uploaded in-game gameplay captures of 1-Star & 2-Star Hospital operations)
- **Visual Presentation:** Full-bleed orthographic/perspective 3D campus filling **~90% of the viewport**. Outdoor greenery, parking lots, ambulances/cars, interior floor tiles, and cutaway room walls run edge-to-edge without any sidebars or outer web frames.
- **HUD Positioning:**
  - **Bottom-Left:** Compact pill-shaped management toolbar (*Rooms*, *Items*, *Hire*, plus expandable drawer tabs like *Staff*, *Patients*, *Illnesses*, finances).
  - **Bottom-Right:** Consolidated Finance & Time cluster (`$103,836`, Reputation/Kudosh meters, Pause / Play / Fast-Forward speed buttons, Calendar date pill `JAN 15`, Inbox shortcut).
  - **Top-Right:** Compact collapsible **Star Objective & Request Tracker** (`Train 3 Staff`, `Promote 3 Staff`, `Earn $100,000` with progress bars).
  - **World Overlays:** Crisp contextual world-space icons above rooms needing attention (broken equipment wrench, queue count, diagnosis %).
- **Interaction Patterns:** Clicking any room/object highlights it and opens a slim contextual inspector without obscuring the hospital simulation.
- **Strengths:** Crystal-clear corner zoning; zero web-app chrome; player immediately perceives the hospital as a living world.
- **Weaknesses:** Alert/icon clutter can stack over dense rooms during late-game rushes.
- **Adapted Principles:** Anchor our **Bottom-Left 6-Icon Toolbar**, **Bottom-Right Speed/Time Cluster**, **Top-Right Collapsible Objective Tracker**, and full-bleed courtyard/road framing around the studio.

---

## 2. Two Point Campus
- **Reference Source:** https://two-point-campus.fandom.com/wiki/Interface (and uploaded active campus HUD screenshot)
- **Visual Presentation:** Widescreen full-bleed 3D campus occupying nearly **92% of screen space**, letting players watch students, instructors, and futuristic lab props in motion simultaneously.
- **HUD Positioning:**
  - **Bottom-Left:** Clean slanted icon-only main dock (Build rooms, Place furniture, Hire staff, Course schedule, Finances, Overview) that opens compact flyouts or floating windows only on demand.
  - **Bottom-Right:** Academic year (`Year 007`), Money (`$2,285,690`), Kudosh, Campus Level, Happiness bar, and 4 speed controls (`Pause`, `1x`, `2x`, `3x`).
  - **Top-Right:** Compact milestone/event tracker (`Cheesy Gubbins Promotion`, `Virtual Normality Open Day`) with clean icon toggles above it.
  - **Bottom-Center:** Non-blocking contextual advisor notification bubble (dismissible).
- **Strengths:** Icon-first bottom-left dock stays ultra-compact while remaining unambiguous; management overlays float over the living campus rather than replacing it.
- **Weaknesses:** Icon-only docks rely on clear tooltips/short labels for unfamiliar domain concepts.
- **Adapted Principles:** Combine crisp custom Lucide icons with optional concise short labels on the Bottom-Left Toolbar and floating centered temporary windows with background studio visibility.

---

## 3. Software Inc.
- **Reference Source:** https://www.moddb.com/games/software-inc (and uploaded build-mode + live-company gameplay screenshots)
- **Visual Presentation:** Isometric/perspective 3D office building with outdoor roads, parking lot, parked cars, trees, and cutaway rooms spanning **100% of the canvas**.
- **HUD Positioning:**
  - **Top-Center Strip:** Ultra-slim translucent HUD strip displaying Cash (`$10,603,640`), Clock (`11:30`), Date (`February 2020`), Star Reputation, and Speed controls (`Pause / Play / FF`).
  - **Bottom-Left:** Categorized compact icon grid (*Development*, *HR*, *Finance*, *Market*) plus Build/Room tools.
  - **Right-Edge / Left-Edge:** Lightweight collapsible project/alert strips only when active tasks exist.
- **Interaction Patterns:** Selecting desks, servers, or bookshelves shows targeted contextual controls; complex design/development windows float cleanly over the paused or running office.
- **Strengths:** Authentic software studio feel — servers, desks, bookshelves, and employees are all physically meaningful objects in the 3D room.
- **Weaknesses:** Spreadsheet-heavy floating windows and tiny icon clusters can feel utilitarian/dense to casual players.
- **Adapted Principles:** Make every studio zone/object (*Computer*, *Notice Board*, *Bookshelf*, *AI Pod*, *Server Rack*, *Product Showcase*) directly clickable and visually upgraded as the company grows, while keeping floating windows clean and cozy.

---

## 4. Startup Company
- **Reference Source:** https://store.steampowered.com/app/606800/Startup_Company/ (and uploaded isometric studio gameplay capture)
- **Visual Presentation:** Bright, approachable 2.5D/isometric open-plan office full of developers at dual-monitor desks, water coolers, vending machines, whiteboard/lounge zones, and floating live task tags (`RESEARCHING`, `CONTRACT #15`, `INPUT MODULE 85%`).
- **HUD Positioning:**
  - **Top-Center:** Dark-translucent pill housing Date (`Friday, Day 862`), Time (`10:50`), Speed buttons, Cash (`$3,478,202`), and quick company stats.
  - **Bottom-Center Dock:** Circular icon toolbar for core company pillars (Inventory/Market, Research, Finance, Projects, Staff, Upgrades).
  - **Top-Right:** Compact active product / milestone card (`Musive`, Next Milestone).
- **Strengths:** Clear visual connection between characters/agents at desks and software output; approachable lighting and readable progress pills.
- **Weaknesses:** Per-employee floating world labels overlap badly in crowded offices.
- **Adapted Principles:** Keep world-space hover labels **strictly hover-triggered** (`1 label at a time`) with glowing highlight rings so the studio stays uncluttered while feeling alive and tactile.

---

## 5. Big Ambitions
- **Reference Source:** https://store.steampowered.com/app/1331550/Big_Ambitions/ (and uploaded interior business office screenshot)
- **Visual Presentation:** Atmospheric 3D isometric/top-down business interior filling the entire screen.
- **HUD Positioning:**
  - **Top Edge Bar:** Clean translucent top HUD showing Player portrait + **Personal Well-being Bars** (Energy / Hunger / Happiness), Money (`$125,884`), Date & Time (`14:02`), Pause, Notification bell, Help, Settings.
  - **Left Edge:** Collapsed tiny `Goals` drawer tab (`ЦЕЛИ >>`) that stays tucked away until clicked.
  - **World Hover Tooltips:** Pointing at office furniture reveals clean hover cards identifying objects in the room.
- **Strengths:** Seamlessly merges **Personal Survival / Energy** HUD needs with **Business Tycoon** money/time controls along the top edge without shrinking the 3D world.
- **Weaknesses:** Darker corporate tones and small edge tabs can hide secondary features.
- **Adapted Principles:** Place our **Personal Energy**, **Money**, and **Weekly AI Quota** together cleanly in the floating translucent **Top Information Bar**, preserving our warm cozy studio palette instead of dark corporate tones.

---

## 6. Game Dev Tycoon
- **Reference Source:** https://store.steampowered.com/app/239820/Game_Dev_Tycoon/ (and uploaded garage/studio gameplay screenshot)
- **Visual Presentation:** Fixed-camera isometric studio room occupying **100% of the screen**, starting from a small single-person room and upgrading into a multi-desk studio with bookshelves, corkboard, server/dev gear, and posters.
- **HUD Positioning:**
  - **Top-Center (Contextual during Dev):** Compact floating progress bubbles (`Bugs`, `Design`, `Technology`, `Research`, Stage title, Hype) appear smoothly *only while building*, leaving 90%+ of the room clear.
  - **Top-Right:** Ultra-minimal Date & Cash pill (`Cash: 4.3M`, `Y10 M2 W1`).
  - **Action Access:** Clicking anywhere in the studio or on a workstation opens a clean floating context menu (*Develop New Game*, *Research*, *Train*, *Marketing*).
- **Strengths:** Unmatched emotional connection between the player's room growth, quality bubble feedback, and product milestones; minimal HUD overhead.
- **Weaknesses:** Clicking empty space for the main menu has lower discoverability than having a visible bottom-left game toolbar alongside direct object clicks.
- **Adapted Principles:** Support **both paths seamlessly**: direct clicking on interactive 3D studio props (*Personal Computer*, *Notice Board*, *Bookshelf*, *AI Pod*, *Server Rack*, *Product Board*) **plus** the always-accessible Bottom-Left 6-Icon Toolbar.

---

## 7. Supermarket Simulator
- **Reference Source:** https://store.steampowered.com/app/2670630/Supermarket_Simulator/
- **Visual Presentation:** Full-viewport 3D business space with diegetic interaction prompts (`Open / Restock / Use Computer`) and minimal corner HUD (`Money`, `Day & Time`, `Store Level`).
- **HUD Positioning & Diegetic Computer:** Walking/clicking up to the **back-office Computer** opens a focused temporary management OS window layered directly over the game world (*Market Orders*, *Pricing*, *Bills*, *Store Upgrades*), closing cleanly with `Esc` or `×` right back into the 3D space.
- **Strengths:** Using the **in-world Computer / Desk** as the natural portal for deep management tasks makes simulation mechanics feel grounded rather than abstract web menus.
- **Weaknesses:** Without a quick toolbar, players must physically pan/turn back to specific objects for frequent tasks.
- **Adapted Principles:** Clicking the **Personal Computer** opens Project/Vibe-Coding Management directly; clicking the **Notice Board** opens Jobs; clicking the **Bookshelf** opens Skill Academy; clicking the **Server Rack** opens Studio Infrastructure & Upgrades — backed by the Bottom-Left Toolbar.

---

## 8. Cross-Game Synthesis for Idle Vibe Code Simulator

| HUD Zone | Reference Consensus | Idle Vibe Code Simulator Design |
|---|---|---|
| **Game Viewport** | Full-bleed isometric 3D office + outdoor context (>= 85% visible world) | `100vw × 100vh` Three.js isometric `10×8m` Cozy Tech Studio set inside a sunlit outdoor courtyard, stone walkway & low-poly trees |
| **Top Information Bar** | Slim translucent top pill (`Money`, `Quota/Resources`, `Energy`, `Identity`) | Compact floating pill cluster at `top-left` (Studio Tier/Rep, Money, Weekly AI Quota, Energy + VI/EN, Sound, Reset) |
| **Top-Right Tracker** | Collapsible Objective & Alert tracker (*Two Point / Software Inc.*) | Compact collapsible **Mục tiêu hiện tại** card (`Bước X/11`, 1 CTA, active project/course status chip) |
| **Bottom-Left Toolbar** | Primary horizontal management dock (*Two Point / Software Inc.*) | 6-icon horizontal dock: **Công việc**, **Phát triển**, **Đào tạo**, **Sản phẩm**, **AI Agents**, **Xưởng** |
| **Bottom-Right Controls** | Time, Date, Speed (`Pause / 1x / 2x`), Camera Zoom | Compact cluster: Camera (`- / Reset / +`) + Speed (`Pause / 1x / 2x`) + Date/Clock (`DD/MM/YYYY • 08:00`) + `Kết thúc ngày` |
| **Management Windows** | Temporary centered floating windows keeping studio visible behind | Floating modal window (`GameWindowModal`) with subtle backdrop dim, tabs inside instead of nested modals, `Esc` / `×` closes back to studio |
| **Interactive World Props** | Diegetic clicking (*Game Dev Tycoon / Supermarket Sim / Software Inc.*) | 6 clickable 3D props with subtle hover rings + concise tooltip labels |
