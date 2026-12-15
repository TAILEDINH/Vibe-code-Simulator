"""
Bespoke Visual Storytelling Scenes — APIs, Load Balancing, UI/UX Before/After Transformation,
Responsive Design, MVP Scope & Unit Economics.
"""

from __future__ import annotations

import math
from PIL import Image, ImageDraw

from cinematic_engine import (
    BG_LIGHT,
    BG_SLATE,
    BORDER_DARK,
    BORDER_LIGHT,
    CARD_DARK,
    CARD_DARK_2,
    CARD_LIGHT,
    C_AMBER,
    C_BLUE,
    C_CYAN,
    C_GREEN,
    C_RED,
    C_TEAL,
    C_VIOLET,
    CameraKeyframe,
    F_BODY,
    F_BODY_B,
    F_CAP,
    F_CAP_B,
    F_H1,
    F_H2,
    F_H3,
    F_MONO,
    F_MONO_B,
    F_MONO_LG,
    INK_DARK,
    INK_LIGHT,
    INK_MUTED,
    INK_SLATE,
    SceneSpec,
    VideoStoryboardSpec,
    WORLD_W,
    clamp,
    draw_cursor,
    draw_studio_grid_bg,
    ease_in_out_cubic,
    ease_out_back,
    ease_out_cubic,
    flow_arrow,
    lerp,
    pill,
    rbox,
    scene_badge,
)


# ===========================================================================
# 10. WHAT IS AN API? (tech_api_flow) — Phase 4.6 Showcase!
# ===========================================================================


def _build_api_flow() -> VideoStoryboardSpec:
    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_TEAL)
        scene_badge(draw, "PHASE 4.6 • FRONTEND -> API -> SERVER", "Step 1: Click Triggers a Structured API Request", dark=True, accent=C_TEAL)

        # Left: Frontend App
        rbox(draw, (110, 210, 690, 775), fill=CARD_LIGHT, outline=C_BLUE, width=4, radius=22, shadow=True)
        pill(draw, 145, 240, "1. USER FRONTEND", bg=C_BLUE)
        draw.text((145, 315), "Coffee Menu Page", font=F_H3, fill=INK_DARK)
        clicked = t > 0.35
        rbox(draw, (150, 395, 580, 485), fill=C_TEAL if not clicked else C_BLUE, radius=14)
        draw.text((225, 420), "Load Today's Menu", font=F_BODY_B, fill=(255, 255, 255))
        draw.text((150, 540), "Sending GET /api/menu..." if clicked else "Waiting for click...", font=F_MONO_B, fill=C_TEAL if clicked else INK_MUTED)
        draw_cursor(draw, lerp(520, 360, clamp(t * 3.0)), lerp(610, 440, clamp(t * 3.0)), clicking=(0.30 <= t <= 0.48), click_t=(t - 0.30) / 0.18)

        # Traveling Packet -> API Endpoint -> Server + DB
        flow_arrow(draw, 695, 440, 1080, 440, C_CYAN, width=6, progress=clamp((t - 0.35) * 2.5), pulse_phase=gt * 1.4 if t > 0.35 else None)
        if t > 0.45:
            rbox(draw, (760, 290, 1030, 390), fill=(15, 23, 42), outline=C_CYAN, width=3, radius=12)
            draw.text((782, 316), "GET /api/menu", font=F_MONO_B, fill=C_CYAN)

        rbox(draw, (1090, 210, 1810, 775), fill=CARD_DARK, outline=C_TEAL, width=4, radius=22, shadow=True)
        pill(draw, 1130, 240, "2. API SERVER & DATABASE", bg=C_TEAL, fg=INK_DARK)
        draw.text((1130, 325), "Validates auth & queries DB:", font=F_BODY_B, fill=INK_LIGHT)
        rbox(draw, (1130, 395, 1770, 680), fill=(15, 23, 42), outline=BORDER_DARK, width=2, radius=14)
        draw.text((1160, 425), "TABLE: menu_items\n─────────────────────────\n1 | Iced Oat Latte | $4.50\n2 | Espresso Tonic | $5.00", font=F_MONO_B, fill=(167, 243, 208))

    def s2_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_GREEN)
        scene_badge(draw, "API RESPONSE", "Step 2: Server Returns JSON & Frontend Updates", dark=True, accent=C_GREEN)

        rbox(draw, (1100, 210, 1810, 775), fill=CARD_DARK, outline=C_GREEN, width=4, radius=22, shadow=True)
        pill(draw, 1140, 240, "3. 200 OK JSON RESPONSE", bg=C_GREEN, fg=INK_DARK)
        draw.text((1140, 330), '{\n  "status": 200,\n  "items": [\n    "Iced Oat Latte ($4.50)",\n    "Espresso Tonic ($5.00)"\n  ]\n}', font=F_MONO_B, fill=(187, 247, 208))

        flow_arrow(draw, 1090, 480, 710, 480, C_GREEN, width=6, progress=clamp(t * 2.2), pulse_phase=gt * 1.4)

        rbox(draw, (110, 210, 700, 775), fill=CARD_LIGHT, outline=C_GREEN, width=4, radius=22, shadow=True)
        pill(draw, 145, 240, "4. FRONTEND RENDERED!", bg=C_GREEN, fg=INK_DARK)
        if t > 0.35:
            for i, (nm, pr) in enumerate([("Iced Oat Latte", "$4.50"), ("Espresso Tonic", "$5.00")]):
                ry = 340 + i * 160
                rbox(draw, (145, ry, 660, ry + 130), fill=(240, 253, 244), outline=C_TEAL, width=3, radius=14)
                draw.text((175, ry + 26), nm, font=F_H3, fill=INK_DARK)
                draw.text((175, ry + 76), pr, font=F_MONO_B, fill=C_TEAL)

    def s3_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_BLUE)
        scene_badge(draw, "WHY APIS MATTER", "APIs Separate Safe Data Contracts from Your UI", dark=True, accent=C_BLUE)
        blocks = [
            ("WEB BROWSER", "Clicks & UI Display", C_BLUE, 130),
            ("REST / JSON API", "Auth + Validation Contract", C_TEAL, 725),
            ("DATABASE + KEYS", "Protected Secrets & State", C_VIOLET, 1320),
        ]
        for idx, (tit, sub, col, x) in enumerate(blocks):
            rbox(draw, (x, 260, x + 470, 720), fill=CARD_DARK, outline=col, width=4, radius=20, shadow=True)
            pill(draw, x + 30, 295, tit, bg=col, fg=INK_DARK if col == C_TEAL else (255, 255, 255))
            draw.text((x + 30, 405), sub, font=F_H3, fill=INK_LIGHT)
            if idx < 2:
                flow_arrow(draw, x + 475, 490, x + 590, 490, C_GREEN, width=5, progress=1.0, pulse_phase=gt + idx * 0.4)

    return VideoStoryboardSpec(
        slug="tech_api_flow",
        video_id="vid_tech_api_flow",
        lesson_id="lesson_tech_m4_backend",
        academy_id="technical",
        title_en="What Is an API? Tracking a Live Request & Response",
        title_vi="API là gì? Theo dõi Luồng Request & Response Thực tế",
        references=["MDN Client-Server Overview & REST"],
        scenes=[
            SceneSpec(
                id="s1_request",
                title_en="Click -> API Request -> Database",
                title_vi="Click -> Gửi API Request -> Truy vấn Database",
                learning_purpose_en="Track button click turning into GET /api/menu hitting server and database.",
                camera_style="Track from Frontend click across API packet right into DB table",
                key_concepts=["FRONTEND", "API", "REQUEST", "DATABASE"],
                narration_en="When a user clicks Load Menu, the frontend sends an HTTP request to an API endpoint, which safely queries the database.",
                subtitle_vi="Khi người dùng bấm Tải Menu, frontend gửi request tới API endpoint để máy chủ truy vấn cơ sở dữ liệu an toàn.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 540, 490, 1.24), CameraKeyframe(0.55, 960, 490, 1.0), CameraKeyframe(1.0, 1420, 490, 1.22)],
                render=s1_render,
            ),
            SceneSpec(
                id="s2_response",
                title_en="200 OK JSON -> UI Updates",
                title_vi="Server Trả JSON -> Giao diện Tự Cập nhật",
                learning_purpose_en="Show JSON response returning to hydrate frontend menu items.",
                camera_style="Pan right-to-left following JSON response back into updated UI cards",
                key_concepts=["SERVER", "RESPONSE", "FRONTEND"],
                narration_en="The server returns a structured JSON response, and the frontend immediately renders fresh coffee items on screen.",
                subtitle_vi="Máy chủ trả về phản hồi JSON chuẩn, và frontend lập tức hiển thị thực đơn cà phê mới trên màn hình.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 1380, 490, 1.22), CameraKeyframe(0.65, 520, 490, 1.24)],
                render=s2_render,
            ),
            SceneSpec(
                id="s3_contract",
                title_en="Clean Security Boundary",
                title_vi="Ranh giới Bảo mật & Hợp đồng Dữ liệu",
                learning_purpose_en="Summarize why secrets and database rules stay on the API backend.",
                camera_style="Wide zoom out showing 3-tier boundary",
                key_concepts=["API", "DATABASE"],
                narration_en="Separating frontend and database behind an API protects your secret keys while letting web and mobile share one backend.",
                subtitle_vi="Tách biệt frontend và database qua lớp API giúp bảo vệ khóa bí mật và dùng chung cho cả web lẫn di động.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.16), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=s3_render,
            ),
        ],
    )


# ===========================================================================
# 11. LOAD BALANCING (tech_load_balancing) — Outage Crash -> Auto Failover
# ===========================================================================


def _build_load_balancing() -> VideoStoryboardSpec:
    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_RED)
        scene_badge(draw, "SINGLE SERVER FAILURE", "1 Server Alone = 1 Point of Total Failure", dark=True, accent=C_RED)

        for cy, lbl in [(250, "User 1"), (460, "User 2"), (670, "User 3")]:
            rbox(draw, (110, cy - 45, 410, cy + 45), fill=CARD_DARK, outline=C_BLUE, width=3, radius=12)
            draw.text((150, cy - 18), lbl, font=F_BODY_B, fill=INK_LIGHT)
            flow_arrow(draw, 415, cy, 895, 465, C_RED if t > 0.55 else C_AMBER, width=5, progress=clamp(t * 2.2), pulse_phase=gt * 1.8)

        crashed = t > 0.62
        rbox(draw, (910, 230, 1790, 740), fill=(48, 20, 26) if crashed else CARD_DARK, outline=C_RED, width=5, radius=24, shadow=True)
        pill(draw, 955, 265, "SINGLE SERVER NODE", bg=C_RED)
        cpu = int(lerp(52, 100, clamp(t * 1.4)))
        draw.text((955, 360), f"CPU Load: {cpu}%", font=F_H1, fill=C_RED if cpu >= 95 else C_AMBER)
        draw.text((955, 485), "503 SERVICE DOWN! All users dropped!" if crashed else "Traffic spike flooding single process...", font=F_BODY_B, fill=(254, 202, 202) if crashed else INK_LIGHT)

    def s2_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_TEAL)
        scene_badge(draw, "LOAD BALANCER + HEALTH CHECKS", "Node C Crashes -> Traffic Reroutes in Milliseconds", dark=True, accent=C_TEAL)

        rbox(draw, (95, 355, 420, 625), fill=CARD_DARK, outline=C_BLUE, width=4, radius=18, shadow=True)
        pill(draw, 130, 385, "CLIENT TRAFFIC", bg=C_BLUE)
        draw.text((130, 465), "1,200 req/s\nincoming", font=F_BODY_B, fill=INK_LIGHT)
        flow_arrow(draw, 425, 490, 610, 490, C_CYAN, width=6, progress=1.0, pulse_phase=gt * 1.5)

        rbox(draw, (615, 310, 1045, 675), fill=(15, 23, 42), outline=C_TEAL, width=5, radius=22, shadow=True)
        pill(draw, 650, 345, "LOAD BALANCER", bg=C_TEAL, fg=INK_DARK)
        draw.text((650, 430), "/healthz every 2s", font=F_MONO_B, fill=C_CYAN)
        node_c_down = t > 0.38
        draw.text((650, 505), "2/3 Nodes UP\nFailover Active!" if node_c_down else "3/3 Nodes UP\nBalanced 33%", font=F_BODY_B, fill=C_AMBER if node_c_down else C_GREEN)

        nodes = [
            ("Server A", "200 OK • 50%" if node_c_down else "200 OK • 33%", True, 205),
            ("Server B", "200 OK • 50%" if node_c_down else "200 OK • 33%", True, 425),
            ("Server C", "503 DOWN • 0%" if node_c_down else "200 OK • 34%", not node_c_down, 645),
        ]
        for nm, st, ok, ny in nodes:
            col = C_GREEN if ok else C_RED
            flow_arrow(draw, 1050, 490, 1235, ny + 75, col, width=5, progress=1.0 if ok else 0.35, pulse_phase=gt * 1.6 if ok else None)
            rbox(draw, (1240, ny, 1815, ny + 150), fill=(17, 42, 39) if ok else (48, 20, 26), outline=col, width=4, radius=18, shadow=True)
            draw.text((1275, ny + 26), nm, font=F_H3, fill=INK_LIGHT)
            draw.text((1275, ny + 82), st, font=F_MONO_B, fill=(134, 239, 172) if ok else (252, 165, 165))

    def s3_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_BLUE)
        scene_badge(draw, "VIBE STUDIO PARALLEL", "Same Principle: AI Router Reroutes Exhausted Accounts", dark=True, accent=C_BLUE)
        rbox(draw, (150, 260, 1770, 740), fill=CARD_DARK, outline=C_TEAL, width=4, radius=22, shadow=True)
        draw.text((210, 320), "Infrastructure Load Balancer     ↔     AI Account Router", font=F_H2, fill=C_CYAN)
        draw.text((210, 430), "• Watches health checks (/healthz)      • Watches 5-Hour & Weekly Quotas", font=F_BODY_B, fill=INK_LIGHT)
        draw.text((210, 520), "• Drains traffic from crashed nodes     • Shifts builds to ready backup accounts", font=F_BODY_B, fill=C_GREEN)

    return VideoStoryboardSpec(
        slug="tech_load_balancing",
        video_id="vid_tech_load_balancing",
        lesson_id="lesson_tech_m6_architecture",
        academy_id="technical",
        title_en="Load Balancing & Failover: Zero-Downtime Routing",
        title_vi="Cân bằng Tải (Load Balancing): Tự động Chuyển hướng Khi Server Sập",
        references=["Modular Architecture & High-Availability Routing"],
        scenes=[
            SceneSpec(
                id="s1_single_crash",
                title_en="Single Server Crash",
                title_vi="Sập Hệ thống Khi Chỉ Có 1 Máy chủ",
                learning_purpose_en="Show CPU hitting 100% and dropping all users when no load balancer exists.",
                camera_style="Zoom in onto overloaded server CPU & 503 outage",
                key_concepts=["SERVER", "CRASH", "OVERLOADED"],
                narration_en="Running on a single server leaves every customer vulnerable. One heavy spike drives CPU to one hundred percent and crashes the app.",
                subtitle_vi="Chạy trên một máy chủ đơn lẻ khiến mọi khách hàng gặp rủi ro. Chỉ một đợt tăng tải sẽ đẩy CPU lên một trăm phần trăm và làm sập app.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.0), CameraKeyframe(0.75, 1340, 490, 1.28)],
                render=s1_render,
            ),
            SceneSpec(
                id="s2_failover",
                title_en="Health Check Failover in Action",
                title_vi="Health Check Phát hiện Lỗi & Chuyển tải Tự động",
                learning_purpose_en="Demonstrate Server C dropping to 0% while Load Balancer splits 50%/50% across A and B.",
                camera_style="Zoom out across 3-node fleet -> push in onto failing Server C & healthy A/B",
                key_concepts=["BALANCER", "SERVER", "FAILOVER"],
                narration_en="A load balancer spreads requests across multiple servers. When Server C goes down, health checks immediately shift traffic to Servers A and B with zero downtime.",
                subtitle_vi="Load balancer chia tải qua nhiều máy chủ. Khi Server C sập, health check lập tức chuyển lưu lượng sang A và B không gián đoạn.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.0), CameraKeyframe(0.55, 1340, 560, 1.24), CameraKeyframe(1.0, 1180, 470, 1.1)],
                render=s2_render,
            ),
            SceneSpec(
                id="s3_studio_router",
                title_en="Connection to Vibe Studio Router",
                title_vi="Ứng dụng Vào AI Router trong Xưởng",
                learning_purpose_en="Connect infrastructure failover directly to multi-account AI quota routing.",
                camera_style="Calm wide frame",
                key_concepts=["BALANCER", "FAILOVER"],
                narration_en="In your studio, AI routing uses the exact same idea to move jobs away from exhausted accounts.",
                subtitle_vi="Trong xưởng của bạn, AI Router áp dụng đúng nguyên lý đó để chuyển việc sang tài khoản còn hạn mức.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.12), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=s3_render,
            ),
        ],
    )


# ===========================================================================
# 12. UI VS UX BEFORE/AFTER (design_ui_hierarchy) — Phase 4.4 & 5 Showcase!
# ===========================================================================


def _build_ui_hierarchy() -> VideoStoryboardSpec:
    def s1_bad_ui(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=False, accent=C_RED)
        scene_badge(draw, "PHASE 4.4 • STEP 1: PROBLEM", "Flawed Checkout Page: Low Contrast & Competing Buttons", dark=False, accent=C_RED)

        # Cluttered bad website card
        rbox(draw, (140, 185, 1320, 815), fill=(232, 232, 235), outline=C_RED, width=4, radius=20, shadow=True, shadow_col=(190, 185, 175))
        draw.text((185, 220), "checkout_v0_draft  |  Home  Menu  Promo  About  Help  Login", font=F_CAP, fill=(140, 145, 155))
        draw.text((185, 285), "Order Summary Item Detail Confirmation Form", font=F_BODY, fill=(135, 140, 150))
        draw.text((185, 340), "Total: $12.50  (Tax: included maybe)", font=F_CAP, fill=(150, 155, 165))

        # Two identical gray buttons side-by-side causing misclick!
        rbox(draw, (185, 450, 520, 520), fill=(195, 200, 208), radius=8)
        draw.text((285, 468), "Cancel Order", font=F_CAP, fill=(120, 125, 135))
        rbox(draw, (550, 450, 885, 520), fill=(195, 200, 208), radius=8)
        draw.text((665, 468), "Submit", font=F_CAP, fill=(120, 125, 135))

        # Callout boxes pointing at real flaws
        if t > 0.35:
            rbox(draw, (1375, 230, 1835, 760), fill=(48, 20, 26), outline=C_RED, width=4, radius=18, shadow=True)
            pill(draw, 1410, 265, "WHY USERS FAIL HERE", bg=C_RED)
            draw.text((1410, 345), "1. Grey-on-grey text\n   (Poor contrast)\n\n2. No size hierarchy\n   (Eye scans blindly)\n\n3. Cancel & Submit look\n   identical!", font=F_BODY_B, fill=(254, 202, 202))

        # Hesitating cursor hovering wrong button then misclicking Cancel!
        if t < 0.55:
            cx = lerp(420, 340, math.sin(t * 9.0) * 0.5 + 0.5)
            cy = lerp(360, 480, clamp(t * 2))
            draw_cursor(draw, cx, cy, clicking=False)
        else:
            draw_cursor(draw, 340, 485, clicking=True, click_t=(t - 0.55) / 0.25)
            rbox(draw, (185, 580, 920, 665), fill=(254, 226, 226), outline=C_RED, width=3, radius=12)
            draw.text((215, 606), "Oops! User accidentally clicked Cancel! (4 confused steps)", font=F_BODY_B, fill=(153, 27, 27))

    def s2_wipe_good(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=False, accent=C_GREEN)
        scene_badge(draw, "STEP 2: REDESIGNED UX", "Clear Hierarchy, 4.5:1+ Contrast & Unmistakable Primary CTA", dark=False, accent=C_GREEN)

        # Clean high-contrast redesigned UI
        rbox(draw, (140, 185, 1280, 815), fill=CARD_LIGHT, outline=C_TEAL, width=4, radius=24, shadow=True, shadow_col=(185, 180, 168))
        pill(draw, 195, 225, "CHECKOUT • STEP 2 OF 2", bg=C_TEAL, fg=INK_DARK)
        draw.text((195, 295), "Sunrise Coffee Subscription", font=F_H2, fill=INK_DARK)
        draw.text((195, 375), "$12.50 / month", font=F_H1, fill=C_TEAL)
        draw.text((195, 470), "Cancel anytime • Instant confirmation receipt", font=F_BODY, fill=INK_MUTED)

        # Clear single primary CTA + quiet ghost back link
        rbox(draw, (195, 565, 675, 660), fill=C_TEAL, radius=16)
        draw.text((290, 592), "Confirm & Pay $12.50", font=F_BODY_B, fill=(255, 255, 255))
        draw.text((740, 594), "Back to cart", font=F_BODY, fill=INK_MUTED)

        # Animated cursor clicks directly in 1 clean step!
        cx = lerp(920, 420, clamp(t * 2.4))
        cy = lerp(380, 610, clamp(t * 2.4))
        clicked = t > 0.55
        draw_cursor(draw, cx, cy, clicking=(0.52 <= t <= 0.72), click_t=(t - 0.52) / 0.2)
        if clicked:
            rbox(draw, (195, 695, 920, 770), fill=(220, 252, 231), outline=C_GREEN, width=3, radius=12)
            draw.text((225, 716), "✓ Completed in 1 direct click! Zero hesitation.", font=F_BODY_B, fill=(22, 101, 52))

        # Inspection highlights panel
        rbox(draw, (1330, 220, 1820, 775), fill=(17, 42, 39), outline=C_GREEN, width=4, radius=20, shadow=True)
        pill(draw, 1365, 255, "WHY THIS WORKS", bg=C_GREEN, fg=INK_DARK)
        draw.text((1365, 335), "1. 12:1 Title Contrast\n\n2. Biggest Focal Number\n   guides the eye first\n\n3. One Bold Primary CTA\n   vs subtle back action", font=F_BODY_B, fill=(220, 252, 231))

    def s3_compare(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_VIOLET)
        scene_badge(draw, "MEASURED OUTCOME", "Visual Hierarchy Directly Reduces User Errors", dark=True, accent=C_VIOLET)

        rbox(draw, (140, 240, 910, 750), fill=(48, 20, 26), outline=C_RED, width=4, radius=20, shadow=True)
        pill(draw, 185, 280, "BEFORE: CLUTTERED UI", bg=C_RED)
        draw.text((185, 390), "4 Confused Steps", font=F_H1, fill=(254, 202, 202))
        draw.text((185, 510), "User misclicks Cancel & abandons", font=F_BODY_B, fill=INK_LIGHT)

        rbox(draw, (1010, 240, 1780, 750), fill=(17, 42, 39), outline=C_GREEN, width=4, radius=20, shadow=True)
        pill(draw, 1055, 280, "AFTER: HIERARCHY & CONTRAST", bg=C_GREEN, fg=INK_DARK)
        draw.text((1055, 390), "1 Direct Click", font=F_H1, fill=(134, 239, 172))
        draw.text((1055, 510), "Higher completion & trust immediately", font=F_BODY_B, fill=INK_LIGHT)

    return VideoStoryboardSpec(
        slug="design_ui_hierarchy",
        video_id="vid_design_ui_hierarchy",
        lesson_id="lesson_ui_hierarchy",
        academy_id="design",
        title_en="UI vs UX: Before/After Transformation & Visual Hierarchy",
        title_vi="UI vs UX: Chuyển đổi Trước/Sau & Phân cấp Thị giác",
        references=["WCAG 2.2 Contrast & Visual Hierarchy"],
        scenes=[
            SceneSpec(
                id="s1_flawed",
                title_en="Examining the Flawed Interface",
                title_vi="Kiểm tra Giao diện Rối & Khách bấm nhầm",
                learning_purpose_en="Zoom into poor contrast and equal-weight buttons causing accidental Cancel click.",
                camera_style="Zoom toward weak contrast buttons & misclick",
                key_concepts=["UI", "UX", "CONTRAST"],
                narration_en="Look at this cluttered checkout screen. Weak contrast and two identical gray buttons confuse the user into clicking Cancel by mistake.",
                subtitle_vi="Hãy nhìn màn hình thanh toán rối này. Tương phản kém và hai nút xám giống hệt khiến người dùng bấm nhầm nút Hủy.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.0), CameraKeyframe(0.55, 560, 490, 1.32), CameraKeyframe(1.0, 1340, 490, 1.15)],
                render=s1_bad_ui,
            ),
            SceneSpec(
                id="s2_redesign",
                title_en="Applying Hierarchy & Clear CTA",
                title_vi="Áp dụng Phân cấp Thị giác & Nút CTA Chính",
                learning_purpose_en="Show redesigned checkout leading eye smoothly to single bright primary action.",
                camera_style="Glide across price focal point to primary teal button click",
                key_concepts=["HIERARCHY", "CONTRAST", "UX"],
                narration_en="By adding strong contrast, clear size hierarchy, and one unmistakable primary button, the exact same task finishes in a single confident click.",
                subtitle_vi="Khi tăng tương phản, phân cấp kích thước rõ và giữ một nút hành động chính nổi bật, tác vụ hoàn tất chỉ trong một cú click.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 780, 490, 1.15), CameraKeyframe(0.65, 560, 520, 1.24), CameraKeyframe(1.0, 960, 490, 1.02)],
                render=s2_wipe_good,
            ),
            SceneSpec(
                id="s3_outcome",
                title_en="Comparing Real UX Outcomes",
                title_vi="So sánh Kết quả Trải nghiệm Thực tế",
                learning_purpose_en="Contrast 4 confused steps vs 1 direct click cleanly.",
                camera_style="Balanced pull-back comparison",
                key_concepts=["UI", "UX"],
                narration_en="Good design is not just prettier decoration — it removes hesitation so users succeed without thinking twice.",
                subtitle_vi="Thiết kế tốt không chỉ để đẹp mắt mà giúp loại bỏ ngập ngừng để người dùng hoàn thành mục tiêu ngay.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.14), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=s3_compare,
            ),
        ],
    )


# ===========================================================================
# 13. RESPONSIVE DESIGN (design_responsive_a11y) — Phase 4.5 Showcase!
# ===========================================================================


def _build_responsive_a11y() -> VideoStoryboardSpec:
    def s1_morph(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=False, accent=C_VIOLET)
        # Continuous smoothly resizing viewport across 1200px Desktop -> 768px Tablet -> 375px Mobile!
        if t < 0.38:
            mode = "DESKTOP (1200px)"
            u = ease_in_out_cubic(t / 0.38)
            vw = int(lerp(1560, 1380, u * 0.2))
            cols = 3
        elif t < 0.72:
            mode = "TABLET (768px)"
            u = ease_in_out_cubic((t - 0.38) / 0.34)
            vw = int(lerp(1380, 960, u))
            cols = 2
        else:
            mode = "MOBILE (375px)"
            u = ease_in_out_cubic((t - 0.72) / 0.28)
            vw = int(lerp(960, 520, u))
            cols = 1

        scene_badge(draw, f"PHASE 4.5 • LIVE BREAKPOINT: {mode}", "Layout Reflows Smoothly Instead of Clipping", dark=False, accent=C_VIOLET)

        vx0 = int((WORLD_W - vw) / 2)
        vx1 = vx0 + vw
        rbox(draw, (vx0, 185, vx1, 835), fill=CARD_LIGHT, outline=C_VIOLET, width=5, radius=24, shadow=True, shadow_col=(185, 178, 168))
        # Header bar: full nav on Desktop -> compact hamburger on Mobile!
        rbox(draw, (vx0, 185, vx1, 265), fill=INK_DARK, radius=24)
        draw.text((vx0 + 28, 208), "Coffee Studio", font=F_BODY_B, fill=INK_LIGHT)
        if cols >= 2:
            draw.text((vx1 - 360, 212), "Shop   Menu   Account", font=F_CAP_B, fill=C_CYAN)
        else:
            pill(draw, vx1 - 125, 206, "☰ MENU", bg=C_TEAL, fg=INK_DARK, font=F_CAP_B)

        # Product Cards reflow smoothly from 3-col -> 2-col -> 1-col!
        pad = 28
        gap = 20
        card_w = int((vw - pad * 2 - gap * (cols - 1)) / cols)
        card_h = 460 if cols == 3 else 225 if cols == 2 else 148
        items = [("Iced Latte", "$4.50", C_TEAL), ("Espresso", "$3.20", C_BLUE), ("Cold Brew", "$4.80", C_AMBER)]
        for i, (nm, pr, col) in enumerate(items):
            r_idx = i // cols
            c_idx = i % cols
            cx0 = vx0 + pad + c_idx * (card_w + gap)
            cy0 = 295 + r_idx * (card_h + 18)
            rbox(draw, (cx0, cy0, cx0 + card_w, cy0 + card_h), fill=BG_LIGHT, outline=col, width=3, radius=14)
            draw.text((cx0 + 20, cy0 + 18), nm, font=F_BODY_B, fill=INK_DARK)
            draw.text((cx0 + 20, cy0 + 62), pr, font=F_MONO_B, fill=col)

    def s2_touch(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_TEAL)
        scene_badge(draw, "MOBILE ACCESSIBILITY", "Big 44px Touch Targets Prevent Mis-Taps", dark=True, accent=C_TEAL)
        rbox(draw, (140, 230, 910, 750), fill=(48, 20, 26), outline=C_RED, width=4, radius=22, shadow=True)
        pill(draw, 185, 265, "TOO SMALL (18px)", bg=C_RED)
        rbox(draw, (220, 420, 350, 455), fill=C_RED, radius=6)
        draw.text((225, 424), "Buy", font=F_CAP, fill=(255, 255, 255))
        draw.text((185, 535), "Fingers miss tiny links on phones!", font=F_BODY_B, fill=(254, 202, 202))

        rbox(draw, (1010, 230, 1780, 750), fill=(17, 42, 39), outline=C_GREEN, width=4, radius=22, shadow=True)
        pill(draw, 1055, 265, "ACCESSIBLE (48px+ TARGET)", bg=C_GREEN, fg=INK_DARK)
        rbox(draw, (1060, 405, 1690, 505), fill=C_TEAL, radius=16)
        draw.text((1250, 434), "Add Coffee — $4.50", font=F_H3, fill=(255, 255, 255))
        draw.text((1055, 560), "Easy tap, clear focus & WCAG compliant!", font=F_BODY_B, fill=(134, 239, 172))

    def s3_recap(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_BLUE)
        scene_badge(draw, "3 VIEWPORT CHECKS", "Always Test Desktop, Tablet & Mobile Before Ship", dark=True, accent=C_BLUE)
        for idx, (tit, w_px, col, x) in enumerate([("Desktop 1200px", "3 Columns", C_BLUE, 150), ("Tablet 768px", "2 Columns", C_VIOLET, 730), ("Mobile 375px", "1 Stack + Menu", C_TEAL, 1310)]):
            rbox(draw, (x, 265, x + 460, 710), fill=CARD_DARK, outline=col, width=4, radius=20, shadow=True)
            pill(draw, x + 30, 305, tit, bg=col, fg=INK_DARK if col == C_TEAL else (255, 255, 255))
            draw.text((x + 30, 425), w_px, font=F_H2, fill=INK_LIGHT)

    return VideoStoryboardSpec(
        slug="design_responsive_a11y",
        video_id="vid_design_responsive_a11y",
        lesson_id="lesson_design_m6_responsive",
        academy_id="design",
        title_en="Responsive Design: Smooth Morph Across Desktop, Tablet & Mobile",
        title_vi="Responsive Design: Bố cục Tự Thích ứng Từ Desktop tới Mobile",
        references=["MDN Responsive Design & WCAG 2.2"],
        scenes=[
            SceneSpec(
                id="s1_viewport_morph",
                title_en="Desktop -> Tablet -> Mobile Morph",
                title_vi="Biến đổi Bố cục Desktop -> Tablet -> Mobile",
                learning_purpose_en="Continuously morph grid columns and navigation from desktop down to 375px phone.",
                camera_style="Center zoom following responsive viewport contraction",
                key_concepts=["RESPONSIVE", "DESKTOP", "UI"],
                narration_en="Watch how a responsive layout adapts live: three wide columns on desktop smoothly collapse to two on tablet and a single readable stack with a hamburger menu on mobile.",
                subtitle_vi="Hãy xem bố cục responsive tự thích ứng: ba cột trên desktop tự co thành hai cột trên tablet và xếp dọc gọn kèm menu trên di động.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 500, 1.0), CameraKeyframe(0.55, 960, 500, 1.08), CameraKeyframe(1.0, 960, 500, 1.24)],
                render=s1_morph,
            ),
            SceneSpec(
                id="s2_touch_targets",
                title_en="44px+ Accessible Touch Targets",
                title_vi="Kích thước Nút Chạm & Trợ năng Chuẩn",
                learning_purpose_en="Compare clipped tiny links against accessible mobile button sizing.",
                camera_style="Pan left-to-right across bad vs accessible targets",
                key_concepts=["UX", "RESPONSIVE"],
                narration_en="On phones, tiny buttons cause frustrating mis-taps. Generous forty-four pixel touch targets make mobile interaction effortless.",
                subtitle_vi="Trên điện thoại, nút quá nhỏ dễ gây bấm trượt. Nút chạm rộng tối thiểu 44 pixel giúp thao tác thoải mái.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 580, 490, 1.18), CameraKeyframe(0.75, 1340, 490, 1.18)],
                render=s2_touch,
            ),
            SceneSpec(
                id="s3_verify_all",
                title_en="Three-Breakpoint Verification",
                title_vi="Kiểm tra Đủ 3 Kích thước Trước Khi Bàn giao",
                learning_purpose_en="Summarize verifying all three breakpoints cleanly.",
                camera_style="Wide zoom out",
                key_concepts=["RESPONSIVE", "DESKTOP"],
                narration_en="Always inspect your product across desktop, tablet, and mobile so zero users ever face clipped screens.",
                subtitle_vi="Luôn kiểm tra sản phẩm trên cả desktop, tablet và mobile để mọi người dùng đều thao tác mượt mà.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.12), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=s3_recap,
            ),
        ],
    )


# ===========================================================================
# 14. MVP SCOPE (product_mvp_discovery) — Cutting 18 Features -> Core 3
# ===========================================================================


def _build_mvp_discovery() -> VideoStoryboardSpec:
    def s1_bloat(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_RED)
        scene_badge(draw, "FEATURE CREEP TRAP", "Building 18 Unvalidated Features Delays Launch Months", dark=True, accent=C_RED)
        rbox(draw, (140, 210, 1780, 775), fill=CARD_DARK, outline=C_RED, width=4, radius=22, shadow=True)
        pill(draw, 180, 245, "OVER-SCOPED V1 BACKLOG (18 FEATURES)", bg=C_RED)
        feats = ["AI Avatar", "3D Theme", "Crypto Pay", "Dark Mode", "Live Chat", "PDF Export", "VR Tour", "Custom Fonts", "Webhooks", "Referral Tree", "Gamification", "Voice Input"]
        for i, ft in enumerate(feats):
            r = i // 4
            c = i % 4
            fx = 185 + c * 385
            fy = 335 + r * 115
            rbox(draw, (fx, fy, fx + 355, fy + 86), fill=(48, 22, 26), outline=C_RED, width=2, radius=12)
            draw.text((fx + 22, fy + 24), ft, font=F_BODY_B, fill=(254, 202, 202))
        if t > 0.5:
            draw.text((185, 700), "Cost: 6x Token Burn & Zero Real User Feedback Yet!", font=F_BODY_B, fill=C_AMBER)

    def s2_filter_mvp(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_GREEN)
        scene_badge(draw, "DISCIPLINED MVP V1", "Ship Core Pain-Solving Loop First -> Learn Real Demand", dark=True, accent=C_GREEN)
        for idx, (tit, sub, x) in enumerate([("1. Core Booking", "Solves #1 user pain", 140), ("2. Clear Pricing", "Tests willingness to pay", 720), ("3. Fast Checkout", "Measures conversion", 1300)]):
            pop = ease_out_back(clamp((t - idx * 0.14) * 2.4))
            y = int(lerp(340, 250, pop))
            rbox(draw, (x, y, x + 480, y + 480), fill=(17, 42, 39), outline=C_GREEN, width=4, radius=20, shadow=True)
            pill(draw, x + 30, y + 32, "MVP MUST-HAVE", bg=C_GREEN, fg=INK_DARK)
            draw.text((x + 30, y + 130), tit, font=F_H2, fill=INK_LIGHT)
            draw.text((x + 30, y + 230), sub, font=F_BODY_B, fill=(187, 247, 208))

    def s3_iterate(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_TEAL)
        scene_badge(draw, "ITERATIVE LOOP", "Ship Lean MVP -> Read Real Reviews -> Upgrade to v2", dark=True, accent=C_TEAL)
        steps = [("MVP v1 Shipped", C_GREEN, 150), ("Real User Reviews", C_BLUE, 730), ("Targeted v2 Upgrade", C_TEAL, 1310)]
        for i, (nm, col, x) in enumerate(steps):
            rbox(draw, (x, 280, x + 460, 680), fill=CARD_DARK, outline=col, width=4, radius=20, shadow=True)
            draw.text((x + 35, 430), nm, font=F_H3, fill=INK_LIGHT)
            if i < 2:
                flow_arrow(draw, x + 465, 480, x + 575, 480, col, width=5, progress=1.0, pulse_phase=gt + i * 0.3)

    return VideoStoryboardSpec(
        slug="product_mvp_discovery",
        video_id="vid_product_mvp_discovery",
        lesson_id="lesson_prod_m5_mvp",
        academy_id="product",
        title_en="MVP Scope: Cutting Bloat to Ship Real Value Fast",
        title_vi="Phạm vi MVP: Cắt Dư thừa để Ra mắt Nhanh Đúng Nỗi đau",
        references=["Lean MVP Discovery & Product Management"],
        scenes=[
            SceneSpec(
                id="s1_bloat",
                title_en="The 18-Feature Bloat Trap",
                title_vi="Cái bẫy Tham Tính năng (Feature Creep)",
                learning_purpose_en="Illustrate bloated v1 scope burning tokens and delaying validation.",
                camera_style="Pan across crowded backlog cards",
                key_concepts=["MVP", "COST"],
                narration_en="Cramming eighteen extra features into version one burns weeks of time and tokens before a single customer ever tests your core idea.",
                subtitle_vi="Nhồi nhét mười tám tính năng phụ vào bản đầu làm cháy hàng tuần và tốn token trước khi khách thật dùng thử.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.0), CameraKeyframe(0.8, 1120, 500, 1.18)],
                render=s1_bloat,
            ),
            SceneSpec(
                id="s2_mvp_core",
                title_en="Keeping Only Core Pain Solvers",
                title_vi="Giữ Lại Đúng 3 Tính năng Cốt lõi",
                learning_purpose_en="Select the 3 essential steps forming a complete working MVP.",
                camera_style="Sequential pop-in across 3 MVP pillars",
                key_concepts=["MVP", "UX"],
                narration_en="A disciplined MVP strips away nice-to-haves and keeps only the essential loop needed to solve the real user problem.",
                subtitle_vi="Một MVP kỷ luật loại bỏ phần rườm rà và giữ đúng luồng cốt lõi giải quyết trọn vẹn nỗi đau người dùng.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 560, 480, 1.18), CameraKeyframe(1.0, 960, 480, 1.0)],
                render=s2_filter_mvp,
            ),
            SceneSpec(
                id="s3_loop",
                title_en="Launch -> Feedback -> Version 2",
                title_vi="Ra mắt -> Đo lường -> Nâng cấp v2",
                learning_purpose_en="Connect lean launch to real user reviews and v2 upgrades.",
                camera_style="Left-to-right loop pan",
                key_concepts=["MVP"],
                narration_en="Ship lean version one early, watch what real users ask for, and let real evidence guide version two.",
                subtitle_vi="Phát hành sớm bản v1 tinh gọn, theo dõi phản hồi thật và dùng dữ liệu đó dẫn đường cho bản v2.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.14), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=s3_iterate,
            ),
        ],
    )


# ===========================================================================
# 15. UNIT ECONOMICS (business_unit_economics) — Funnel, LTV:CAC & Break-Even
# ===========================================================================


def _build_unit_economics() -> VideoStoryboardSpec:
    def s1_funnel(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_BLUE)
        scene_badge(draw, "CONVERSION FUNNEL", "Visitors -> Free Trials -> Paying Customers", dark=True, accent=C_BLUE)

        stages = [
            ("2,000 Monthly Visitors", 1360, C_BLUE, 210),
            ("240 Free Signups (12%)", 940, C_TEAL, 390),
            ("48 Paying Subscribers (20%)", 560, C_GREEN, 570),
        ]
        for idx, (lbl, w, col, y) in enumerate(stages):
            anim_w = int(w * ease_out_cubic(clamp((t - idx * 0.14) * 2.2)))
            x0 = int((WORLD_W - max(120, anim_w)) / 2)
            rbox(draw, (x0, y, x0 + max(120, anim_w), y + 125), fill=col, outline=(255, 255, 255), width=2, radius=18)
            if anim_w > 260:
                draw.text((x0 + 42, y + 38), lbl, font=F_H3, fill=INK_DARK if col == C_GREEN else (255, 255, 255))

    def s2_ltv_cac(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_AMBER)
        scene_badge(draw, "LTV VS CAC & AI TOKEN COST", "Every Paid User Must Return More Than They Cost", dark=True, accent=C_AMBER)

        rbox(draw, (140, 230, 880, 770), fill=(48, 22, 26), outline=C_AMBER, width=4, radius=22, shadow=True)
        pill(draw, 180, 265, "COSTS PER CUSTOMER", bg=C_AMBER, fg=INK_DARK)
        draw.text((180, 355), "Ad / Acquisition (CAC): $28", font=F_H3, fill=INK_LIGHT)
        draw.text((180, 445), "Monthly AI Token Cost: $2.50", font=F_H3, fill=(254, 202, 202))
        rbox(draw, (180, 560, 180 + int(380 * clamp(t * 2)), 635), fill=C_RED, radius=12)

        rbox(draw, (1010, 230, 1780, 770), fill=(17, 42, 39), outline=C_GREEN, width=4, radius=22, shadow=True)
        pill(draw, 1050, 265, "LIFETIME VALUE (LTV)", bg=C_GREEN, fg=INK_DARK)
        draw.text((1050, 355), "$15/mo × 8 months = $120", font=F_H3, fill=INK_LIGHT)
        draw.text((1050, 445), "LTV : CAC Ratio = 3.6x Healthy!", font=F_H3, fill=(134, 239, 172))
        rbox(draw, (1050, 560, 1050 + int(680 * clamp((t - 0.15) * 1.8)), 635), fill=C_GREEN, radius=12)

    def s3_breakeven(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_GREEN)
        scene_badge(draw, "BREAK-EVEN CHECKPOINT", "When Monthly Margin Pays Back Studio Overhead", dark=True, accent=C_GREEN)

        rbox(draw, (160, 220, 1760, 775), fill=CARD_DARK, outline=C_GREEN, width=4, radius=22, shadow=True)
        # Animated profit curve rising past $0 break-even line
        draw.line([(240, 550), (1680, 550)], fill=INK_SLATE, width=3)
        draw.text((250, 560), "Break-Even Line ($0 Net)", font=F_CAP_B, fill=INK_SLATE)
        pts = [(240, 690), (540, 640), (840, 550), (1180, 420), (1640, 285)]
        max_pts = max(2, int(lerp(2, len(pts) + 0.99, clamp(t * 1.5))))
        for i in range(max_pts - 1):
            col = C_RED if pts[i + 1][1] > 550 else C_GREEN
            draw.line([pts[i], pts[i + 1]], fill=col, width=8)
            draw.ellipse((pts[i + 1][0] - 11, pts[i + 1][1] - 11, pts[i + 1][0] + 11, pts[i + 1][1] + 11), fill=col, outline=(255, 255, 255), width=2)
        if t > 0.6:
            draw.text((1120, 295), "Sustainable Profit Zone!", font=F_H2, fill=C_GREEN)

    return VideoStoryboardSpec(
        slug="business_unit_economics",
        video_id="vid_business_unit_economics",
        lesson_id="lesson_biz_m4_unit_economics",
        academy_id="business",
        title_en="Unit Economics: Funnel, LTV:CAC & Break-Even Profit",
        title_vi="Kinh tế Đơn vị: Phễu Khách hàng, LTV:CAC & Điểm Hòa vốn",
        references=["SaaS Unit Economics & Break-Even Analysis"],
        scenes=[
            SceneSpec(
                id="s1_funnel",
                title_en="Traffic -> Paid Conversion Funnel",
                title_vi="Phễu Chuyển đổi Từ Khách Tham quan Tới Trả phí",
                learning_purpose_en="Visualize narrowing percentages down a 3-stage customer funnel.",
                camera_style="Zoom smoothly down the funnel",
                key_concepts=["FUNNEL", "COST"],
                narration_en="Only a fraction of visitors become paying subscribers. Modeling the funnel prevents unrealistic revenue expectations.",
                subtitle_vi="Chỉ một tỷ lệ nhỏ khách truy cập trở thành người trả phí. Mô phỏng phễu giúp dự báo doanh thu sát thực tế.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.0), CameraKeyframe(0.8, 960, 550, 1.18)],
                render=s1_funnel,
            ),
            SceneSpec(
                id="s2_ltv_cac",
                title_en="LTV vs. CAC & Token Margin",
                title_vi="So sánh Giá trị Vòng đời (LTV) & Chi phí (CAC + Token)",
                learning_purpose_en="Show healthy LTV exceeding CAC + variable AI token burn.",
                camera_style="Pan left cost card -> pan right LTV profit bar",
                key_concepts=["LTV", "CAC", "COST", "PROFIT"],
                narration_en="Compare acquisition cost plus monthly AI token cost against customer lifetime value. A healthy business earns at least three times what it spends to acquire a user.",
                subtitle_vi="So sánh chi phí tìm khách cùng tiền AI token hàng tháng với giá trị vòng đời. Kinh doanh bền vững cần LTV gấp từ ba lần CAC.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 560, 490, 1.18), CameraKeyframe(0.75, 1340, 490, 1.18)],
                render=s2_ltv_cac,
            ),
            SceneSpec(
                id="s3_breakeven",
                title_en="Crossing the Break-Even Line",
                title_vi="Vượt Điểm Hòa vốn Tiến Vào Lãi Bền vững",
                learning_purpose_en="Trace cumulative cash flow crossing break-even into green profit.",
                camera_style="Tracking zoom out along rising profit curve",
                key_concepts=["PROFIT", "COST"],
                narration_en="Once net subscriber margin covers fixed hosting and subscriptions, your studio crosses break-even into sustainable profit.",
                subtitle_vi="Khi biên lợi nhuận từ người trả phí vượt chi phí cố định, xưởng của bạn vượt điểm hòa vốn sang tăng trưởng lãi thật.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 740, 540, 1.2), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=s3_breakeven,
            ),
        ],
    )


SYS_DESIGN_BIZ_STORYBOARDS: list[VideoStoryboardSpec] = [
    _build_api_flow(),
    _build_load_balancing(),
    _build_ui_hierarchy(),
    _build_responsive_a11y(),
    _build_mvp_discovery(),
    _build_unit_economics(),
]
