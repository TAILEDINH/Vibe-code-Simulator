# UX/UI Redesign Architecture — Idle Vibe Code Simulator
## Information Architecture, Navigation, Wireframes & Interaction Flows

---

## 1. UX Audit Findings (Pre-Redesign UI)

Inspecting the earlier floating-overlay UI (`TopBar` + `BottomDock` + right-side `680px ManagementDrawer` + `LifePanel` + `StudioHubPanel` + `DevWorkspace` + `IdeaBoardPanel` + `PortfolioView`) revealed seven structural usability defects:

1. **Overloaded & Wrapping Top HUD**:
   - The top bar attempted to show brand identity, Studio Tier, date, weekday, 24h clock, hours remaining, energy, `Kết thúc ngày`, cash balance + daily net, weekly AI quota, reputation, `VI | EN` toggle, 3 zoom buttons, sound toggle, and reset button simultaneously. On standard desktop viewports (`1024px–1366px`), this wrapped onto 2–3 rows and crowded the screen.
2. **Cramped Slide-Over Drawer Over Full-Screen 3D Canvas**:
   - Every working screen (`Cuộc sống`, `Xưởng phát triển`, `Sản phẩm`) was squeezed into a floating `680px` drawer over the 3D scene, leaving ~50% of the screen partially occluded while forcing long vertical scrolling inside forms, multi-card planners, and comparison tables.
3. **Unclear Separation Between `Cuộc sống` and Studio Progression**:
   - `Nâng cấp xưởng` (Studio Upgrades like *Góc học tập*, *Sandbox QA*, *Tăng cấp Micro Studio*) lived inside `Cuộc sống -> Lịch, Chi phí & Nâng cấp` alongside Rent and Food, forcing players to hunt inside a life-bills tab to upgrade their software studio.
4. **Disconnected Sub-Navigation Inside `Xưởng phát triển`**:
   - Clicking `Xưởng phát triển` defaulted to `Dự án đang thực hiện` (an empty card when idle), requiring an extra bounce to `Khám phá ý tưởng`, while 4 equal-weight buttons (`Dự án đang thực hiện`, `Khám phá ý tưởng`, `Mô hình & Hạn mức AI`, `Trung tâm đào tạo`) competed equally at the top.
5. **Wall of Competing Buttons & Cards-Inside-Cards**:
   - `Khám phá ý tưởng` displayed up to 6 full cards × 3 action buttons (`Tự nghiên cứu`, `AI Nghiên cứu`, `Lập kế hoạch & Phát triển`) = up to 18 buttons visible at once, with zero progressive filtering between Complexity 1 starter ideas and Complexity 2–3 projects.
   - Stage 1 (`scope`) in `DevWorkspace` stacked 4 bordered cards (`Step A`, `Step B`, `Step C`, `Step D`) with multiple equal-looking buttons, blurring what the immediate next action was.
6. **Missing Dedicated Product Details View**:
   - `PortfolioView` dumped live KPIs, product summary, inline expandable Marketing campaigns, inline expandable Quality Report, Update buttons, Retire confirmation, and Project History table into one long vertical list.
7. **Weak First-Time Progressive Disclosure**:
   - All jobs (including locked Freelance gigs requiring high skills/reputation) and all complex Stage 2–3 ideas were displayed upfront at full visual parity instead of highlighting starter options first and gating advanced items behind clear unlock sections.

---

## 2. New Information Architecture & Navigation Map

The redesigned interface separates global frame, 4 single-purpose primary destinations, and contextual sub-views:

```text
+-----------------------------------------------------------------------------+
| GLOBAL TOP HUD (58px, single row)                                           |
| [Brand] | [Date • Clock] [Money] [AI Quota (clickable)] [Energy] | [Actions]|
+-----------------------+-----------------------------------------------------+
| PRIMARY SIDEBAR       | MAIN STAGE                                          |
|                       |                                                     |
| 1. Tổng quan          | 2.5D Studio Viewport (left) + Today Briefing (right)|
|    (Overview)         | - Mục tiêu hiện tại (1 CTA)                         |
|                       | - Đang diễn ra (active project/course if any)       |
|                       | - Lịch hôm nay & 3 thông báo mới nhất             |
|                       | - Studio Zone Click -> Deep links into 2 / 3 / 4    |
|                       | - Upgrades Trigger -> [Nâng cấp xưởng Modal]        |
|                       |                                                     |
| 2. Công việc          | Personal Work & Bills (2-col)                       |
|    (Work)             | - Main: Filter + Available Jobs + Collapsible Locked|
|                       | - Right: Schedule, Weekly Bills, Income History     |
|                       |                                                     |
| 3. Phát triển         | Contextual Development Header + Utility Actions       |
|    (Development)      | - Default idle -> Idea Discovery (Master-Detail)    |
|                       | - Active build -> Project Workspace (6 Stages + Side|
|                       |   Contextual Panel + 1 Dominant Primary CTA)        |
|                       | - Utility View -> Mô hình & Hạn mức AI (← Quay lại) |
|                       | - Utility View -> Học viện kỹ năng (← Quay lại)     |
|                       |                                                     |
| 4. Sản phẩm           | Post-Launch Portfolio ↔ Product Details Page        |
|    (Products)         | - Portfolio List: KPI Strip + Product Cards + Hist. |
|                       | - Product Details (← Tất cả sản phẩm):              |
|                       |   Tabs (Tiếp thị | Cập nhật | Báo cáo & Phản hồi)   |
|                       |   + Right Performance & Retention Sidebar           |
+-----------------------+-----------------------------------------------------+
| Sidebar Footer: Studio Tier • Danh tiếng • [Nâng cấp xưởng (X/6)]           |
+-----------------------------------------------------------------------------+
```

---

## 3. Main-Screen Wireframes

### A. Overview (`Tổng quan`)
```text
+------------------------------------------+----------------------------------+
| 2.5D ISOMETRIC COZY TECH STUDIO          | HÔM NAY                          |
| [Tier Pill] [Status: Sẵn sàng/Đang build]| +------------------------------+ |
|                                          | | [Bước X/11] Mục tiêu hiện tại| |
|       Interactive 3D Studio Diorama      | | Short guidance (1-2 lines)   | |
|   (Click Zones: Desk/Pod/Shelf/Books)    | | [ PRIMARY CTA -> ]           | |
|                                          | +------------------------------+ |
|                                          | | ĐANG DIỄN RA (if active)     | |
|                                          | | Project/Course progress bar  | |
| [-][Reset][+]   [Nâng cấp xưởng 0/6]     | +------------------------------+ |
+------------------------------------------+ | LỊCH HÔM NAY & THÔNG BÁO       |
                                             | Giờ còn: 16g | Năng lượng: 100 |
                                             | [Nghỉ ngắn 2g] | 3 alerts      |
                                             +--------------------------------+
```

### B. Work (`Công việc`)
```text
+----------------------------------------------------+------------------------+
| CÔNG VIỆC & THU NHẬP                               | LỊCH HÔM NAY           |
| [Tất cả] [Bán thời gian] [Việc online] [Freelance] | 01/06/2026 • Thứ 2     |
|                                                    | [Giờ còn] [Năng lượng] |
| CÓ THỂ NHẬN NGAY (Unlocked starter/eligible jobs)  | [Nghỉ 2g] [Kết thúc]   |
| +----------------------+ +----------------------+  +------------------------+
| | Pha chế cà phê +720k | | Trực co-working +880k|  | CHI PHÍ HÀNG TUẦN      |
| | 4g • -24⚡ • +XP     | | 4g • -22⚡ • +XP     |  | Nhà, Ăn, Net, AI, Host |
| | [ Làm ca (4g) ]      | | [ Làm ca (4g) ]      |  | Tổng: -2.350.000 ₫/tuần|
| +----------------------+ +----------------------+  +------------------------+
|                                                    | LỊCH SỬ THU NHẬP       |
| [v] Công việc yêu cầu cao hơn (N chưa mở khóa)     | Recent job/bill items  |
+----------------------------------------------------+------------------------+
```

### C. Development (`Phát triển`)

#### C1. Idea Discovery (Master-Detail when idle)
```text
+-----------------------------------------------------------------------------+
| Header: Khám phá ý tưởng           [Mô hình & Hạn mức AI] [Học viện kỹ năng] |
+------------------------------+----------------------------------------------+
| Ý TƯỞNG PHÙ HỢP HIỆN TẠI     | CalmSprint — Quản lý công việc tập trung     |
| > LinkBio Creator (1/2)      | Tagline + Target Audience + Market Signals   |
| > CalmSprint (0/2) [Selected]| (Nhu cầu / Cạnh tranh / Doanh thu / Rủi ro) |
| [v] Ý tưởng nâng cao (N)     | Kỹ năng liên quan + Thời lượng ước tính     |
|                              | [ PRIMARY CTA: Nghiên cứu / Bắt đầu dự án ]  |
+------------------------------+----------------------------------------------+
```

#### C2. Active Project Workspace (`Dự án hiện tại`)
```text
+-----------------------------------------------------------------------------+
| Header: CalmSprint [Tiến độ 45%] [Tạm dừng]   [Mô hình AI] [Học viện]       |
| Pipeline (Giai đoạn dự án):                                                 |
| [1.Nghiên cứu ✓] [2.Kế hoạch ✓] [3.UI/UX ●] [4.Phát triển] [5.Kiểm thử] [6] |
+----------------------------------------------------+------------------------+
| GIAI ĐOẠN HIỆN TẠI: 3. Thiết kế UI/UX              | TÀI NGUYÊN & BỐI CẢNH  |
| Progress bar (2.0 / 3.0g)                          | Giờ còn • Năng lượng   |
| Active stage instructions + result summary         | Hạn mức AI tuần        |
|                                                    | Kỹ năng liên quan      |
| [ ONE DOMINANT PRIMARY ACTION ]                    | Vấn đề & Rủi ro        |
| (Secondary outline: Tự làm thủ công / Nghỉ)        | Dự kiến thời gian      |
+----------------------------------------------------+------------------------+
```

### D. Products (`Sản phẩm`)
```text
LIST VIEW: KPI Strip (3) + Portfolio Product Cards ([Xem chi tiết ->]) + History Table
  |
  v (Click "Xem chi tiết")
PRODUCT DETAILS PAGE:
+-----------------------------------------------------------------------------+
| [← Tất cả sản phẩm] Product Name (v1.0) • IndieHost • ★ 3.8                 |
+----------------------------------------------------+------------------------+
| Tabs: [Tiếp thị & Tăng trưởng] [Cập nhật] [Báo cáo]| CHỈ SỐ VẬN HÀNH        |
|                                                    | Người dùng: X / Y tổng |
| Contextual guidance + Focused tab content          | Giữ chân % / Rời bỏ %  |
| (Zero competing cards from unfinished projects)    | Doanh thu - Chi = Ròng |
|                                                    | Tổng thu / Tổng chi    |
+----------------------------------------------------+------------------------+
```

---

## 4. Updated Interaction Flows & Progressive Disclosure

1. **First-Time Player Flow (Day 1–Week 1)**:
   - Starts on **Tổng quan** with concise onboarding card pointing directly to **Công việc** (Step 1).
   - **Công việc** highlights *Làm ca quán cà phê* / *Trực không gian làm việc* upfront while collapsing locked Freelance contracts under `Mở khóa ở cấp cao hơn`.
   - **Phát triển** opens to **Khám phá ý tưởng** with Complexity 1 ideas selected first and Complexity 2–3 ideas cleanly grouped below; once a project starts, **Phát triển** opens directly to **Dự án hiện tại**.
   - **Sản phẩm** stays out of the way (`0` badge hidden until first launch) with an intuitive empty-state CTA routing back to **Phát triển**.
2. **Global Navigation & Context Recovery**:
   - Top HUD stays strictly single-row (`Ngày/Giờ`, `Tiền mặt`, `Hạn mức AI`, `Năng lượng` + `Kết thúc ngày`, `VI/EN`, Sound, Reset).
   - Clicking `Hạn mức AI` in Top HUD or `Mô hình AI` / `Học viện kỹ năng` inside `Phát triển` always displays `← Quay lại` to restore the active project or idea board in 1 click.
   - Launching `v1.0` from `Phát triển` transitions straight into `Sản phẩm` with the newly launched product pre-selected so marketing can run immediately without hunting.
