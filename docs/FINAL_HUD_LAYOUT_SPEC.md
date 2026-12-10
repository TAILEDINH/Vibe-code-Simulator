# Final HUD Layout Specification — Idle Vibe Code Simulator
## Full-Screen 2.5D Isometric Management Simulation

---

## 1. Normal Gameplay Viewport Budget (>= 85% World Visibility)

```text
+---------------------------------------------------------------------------------------------------+
| [TOP-LEFT HUD PILL CLUSTER]                                      [TOP-RIGHT OBJECTIVE TRACKER v] |
| (Xưởng Nắng Mai • Cấp/Danh tiếng | 1.200.000 ₫ | HM AI: 5g | ⚡100)  | Mục tiêu • Bước 1/11      |
| (VI|EN) (🔊) (↺)                                                 | Làm ca đầu tiên -> [Mở]   |
|                                                                   +-----------------------------+ |
|                                                                                                   |
|                         FULL-SCREEN 2.5D COZY TECH STUDIO + COURTYARD                             |
|                             (>= 85% unobstructed landscape viewport)                              |
|                                                                                                   |
|     [Bảng tin việc làm]              [Bàn làm việc + Máy tính]          [Bàn AI & Bảng trắng]     |
|                                                                                                   |
|                        (Founder Character)             (AI Agent Rig)                             |
|                                                                                                   |
|     [Góc học tập & Kệ sách]          [Bảng trưng bày Sản phẩm]          [Tủ Server & Hạ tầng]    |
|                                                                                                   |
|                                                                                                   |
| +--------------------------------------------------+   +----------------------------------------+ |
| | [1.Công việc] [2.Phát triển] [3.Đào tạo]         |   | [- ⌖ +] | II ▶ ▶▶ | 01/06/2026 • 08:00  | |
| | [4.Sản phẩm]  [5.AI Agents]  [6.Xưởng]           |   |         | +0₫/ngày | [Kết thúc ngày]   | |
| +--------------------------------------------------+   +----------------------------------------+ |
+---------------------------------------------------------------------------------------------------+
  BOTTOM-LEFT MAIN TOOLBAR                                 BOTTOM-RIGHT TIME, SPEED & CAMERA CLUSTER
```

### Target Viewport Coverage Metrics
- **Canvas Size:** `100vw × 100vh` (`position: fixed; inset: 0;`). Zero permanent left/right sidebars, zero top full-bleed opaque headers, zero portrait frames.
- **Studio Footprint:** Expanded `10×8m` cozy low-poly interior surrounded by a `34×34m` sunlit courtyard, stone path, perimeter shrubs/trees, and sidewalk — ensuring no cropped box floating in empty flat cream at `1920×1080`, `1600×900`, or `1280×720`.
- **Edge HUD Footprint:** Compact floating pill clusters anchored strictly along the 4 screen corners/edges, leaving **>85% of pixels** cleanly showing the interactive 3D studio world.

---

## 2. Floating Temporary Management Window Layout

Clicking any of the **6 Interactive Studio Objects** OR any of the **6 Bottom-Left Toolbar Icons** opens ONE focused floating window layered over the studio (with soft backdrop dim keeping the surrounding 3D room visible):

```text
+---------------------------------------------------------------------------------------------------+
|  (Dimmed live 2.5D studio visible around all four sides)                                          |
|     +---------------------------------------------------------------------------------------+     |
|     | [Icon] WINDOW TITLE (e.g., Dự án hiện tại / Công việc / Sản phẩm)        [ × Đóng ]   |     |
|     |---------------------------------------------------------------------------------------|     |
|     |                                                                                       |     |
|     |  Clean Single-Purpose Content Area (or 2-Column Workspace / Portfolio Detail)          |     |
|     |  - Internal tabs where needed (never 5 overlapping popup windows)                     |     |
|     |  - Consistent back navigation (`← Tất cả sản phẩm`, `← Khám phá ý tưởng`)            |     |
|     |  - 1 Visually Dominant Primary CTA per stage/screen                                   |     |
|     |                                                                                       |     |
|     +---------------------------------------------------------------------------------------+     |
|  [Bottom-Left Toolbar stays synced with active window highlight]                                  |
+---------------------------------------------------------------------------------------------------+
```

---

## 3. Interactive Object ↔ Toolbar Parity Map

Every core gameplay system is reachable **both** spatially inside the 3D world and via the Bottom-Left Toolbar:

| # | 3D Interactive Studio Object | Hover Label (`vi`) | Toolbar Button | Floating Window Opened |
|---|---|---|---|---|
| 1 | **Bảng tin việc làm** (`notice_board`) | Bảng tin việc làm — Công việc & Thu nhập | **Công việc** | Jobs (`part_time`, `online_gig`, `freelance`), Today's Schedule & Weekly Bills |
| 2 | **Máy tính cá nhân** (`computer`) | Máy tính cá nhân — Dự án & Phát triển | **Phát triển** | Idea Discovery (Master-Detail) ↔ Active Project Workspace (6 Stages + Contextual Panel) |
| 3 | **Góc học tập & Kệ sách** (`academy`) | Góc học tập — Trung tâm đào tạo | **Đào tạo** | Skill Academy (5 Skill Domains, XP Breakdown, Enrolled Course & Tier 1/2 Catalog) |
| 4 | **Bảng trưng bày Sản phẩm** (`products`) | Bảng trưng bày — Sản phẩm & Hiệu suất | **Sản phẩm** | Product Portfolio List ↔ Dedicated Product Details Page (Marketing, Updates, Feedback) |
| 5 | **Bàn AI cộng tác** (`ai_agents`) | Bàn AI cộng tác — Mô hình & Hạn mức AI | **AI Agents** | AI Weekly Quota Status, Plan Selection, Top-up & AI Agents Catalog |
| 6 | **Tủ Server & Hạ tầng** (`server_rack`) | Tủ Server & Hạ tầng — Nâng cấp Xưởng | **Xưởng** | Tab 1: Nâng cấp xưởng (6 Visual Workspace Upgrades) • Tab 2: Hạ tầng & Server Costs |

---

## 4. HUD Anchor Specifications Across Target Resolutions (`1920×1080`, `1600×900`, `1280×720`)

1. **Top Information Bar (`top: 12px; left: 16px;`)**:
   - Compact frosted cream glass pill (`rgba(252, 250, 245, 0.90)` + `backdrop-filter: blur(10px)`):
     - Studio identity + Tier pill + Reputation
     - Money (`₫`)
     - Weekly AI Quota (`g/g`, clickable -> `AI Agents`)
     - Energy (`N/100`)
     - Language (`VI/EN`), Sound, Reset
2. **Top-Right Objective & Notifications (`top: 12px; right: 16px;`)**:
   - Width `272px` when expanded, collapsible to a compact `1-line` pill at user's click so players wanting maximum room view can minimize it anytime.
   - Displays current objective (`Bước X/11`), 1 primary action button, active project/course chip (if running), and latest non-intrusive toast/activity cue.
3. **Bottom-Left Main Toolbar (`bottom: 14px; left: 16px;`)**:
   - Compact 6-button dock (`max-height: 58px`) with crisp icons + short Vietnamese labels + status badges (`1`, `5/5g`, stage progress).
4. **Bottom-Right Time, Speed & Camera (`bottom: 14px; right: 16px;`)**:
   - Camera Zoom (`-`, `Reset`, `+`) + Pause (`||`), Play (`▶`), Fast-Forward (`▶▶`) + In-Game Date & 24h Clock + Daily Net + `Kết thúc ngày`.
   - Speed state (`0 = Tạm dừng`, `1 = 1×`, `2 = 2×`) directly governs studio character animations, monitor typing speed, server LED pulsing, steam wisps, and displays a subtle `Tạm dừng` status when paused.
