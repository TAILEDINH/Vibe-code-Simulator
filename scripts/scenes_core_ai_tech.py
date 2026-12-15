"""
Bespoke Visual Storytelling Scenes — AI Academy & Core Technical Coding/File Foundations.
Each video uses real animated objects, camera pan/zoom keyframes, cursor interactions, and
concrete Coffee-Shop / Studio software scenarios instead of static text slides.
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
# 1. WHAT IS AI? (ai_what_is_ai) — Rule Tree Crash vs Learned Pattern Weights
# ===========================================================================


def _build_what_is_ai() -> VideoStoryboardSpec:
    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_VIOLET)
        scene_badge(draw, "AI FOUNDATIONS", "Rigid Code vs. Messy Real Inputs", dark=True, accent=C_VIOLET, alpha_t=t * 2)

        # Left: Chat bubble coming in
        rbox(draw, (100, 190, 740, 440), fill=CARD_DARK, outline=C_BLUE, width=3, radius=18, shadow=True)
        pill(draw, 130, 214, "COFFEE SHOP CUSTOMER MESSAGE", bg=C_BLUE, font=F_CAP_B)
        draw.text((130, 286), '"Hey, can I grab two iced', font=F_H3, fill=INK_LIGHT)
        draw.text((130, 336), 'lattes, half oat milk pls?"', font=F_H3, fill=INK_LIGHT)

        # Animated arrow -> Rigid IF/ELSE code card
        flow_arrow(draw, 745, 315, 920, 315, C_AMBER, width=6, progress=t * 2.2, pulse_phase=gt * 0.9)

        # Right: Rigid rule tree failing cleanly in real time
        fail_col = C_RED if t > 0.45 else BORDER_DARK
        rbox(draw, (930, 175, 1820, 760), fill=CARD_DARK_2, outline=fail_col, width=4, radius=18, shadow=True)
        pill(draw, 965, 204, "TRADITIONAL RULE CODE (IF / ELSE)", bg=C_AMBER, fg=INK_DARK)

        lines = [
            ('if text == "2 iced latte":', t > 0.15, False),
            ('    create_order(2, "latte")', t > 0.25, False),
            ('elif text == "order coffee":', t > 0.35, False),
            ('    create_order(1, "coffee")', t > 0.40, False),
            ('else: return ERROR_UNKNOWN  # FAIL!', t > 0.50, True),
        ]
        for i, (ln, vis, is_err) in enumerate(lines):
            if not vis:
                continue
            ly = 285 + i * 74
            col = C_RED if is_err else (148, 226, 213)
            rbox(draw, (965, ly - 10, 1785, ly + 48), fill=(48, 20, 26) if is_err else (15, 23, 42), radius=10)
            draw.text((985, ly + 2), ln, font=F_MONO_B, fill=col)

        if t > 0.58:
            pop = ease_out_back((t - 0.58) / 0.25)
            pw = int(580 * pop)
            rbox(draw, (965, 650, 965 + pw, 725), fill=(127, 29, 29), outline=C_RED, width=3, radius=12)
            if pop > 0.6:
                draw.text((995, 668), "CRASH: Didn't match exact phrasing!", font=F_BODY_B, fill=(254, 202, 202))

    def s2_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_TEAL)
        scene_badge(draw, "HOW AI LEARNS", "AI Learns Patterns from Millions of Examples", dark=True, accent=C_TEAL)

        # Left: Training examples stream
        rbox(draw, (90, 195, 580, 770), fill=CARD_DARK, outline=C_BLUE, width=3, radius=18, shadow=True)
        pill(draw, 120, 222, "TRAINING EXAMPLES", bg=C_BLUE)
        ex = [
            "two lattes please",
            "2x iced oat latte",
            "grab a pair of coffees",
            "double espresso + oat",
            "can we get 2 lattes",
        ]
        for i, txt in enumerate(ex):
            oy = 296 + i * 88
            slide = ease_out_cubic(clamp((t - i * 0.08) * 2.5))
            ox = int(lerp(-80, 120, slide))
            rbox(draw, (ox, oy, ox + 430, oy + 62), fill=(15, 23, 42), outline=BORDER_DARK, radius=10)
            draw.text((ox + 18, oy + 14), txt, font=F_CAP, fill=INK_LIGHT)
            flow_arrow(draw, 585, oy + 31, 740, 480, C_TEAL, width=3, progress=clamp(t * 2 - i * 0.1), pulse_phase=gt * 1.1 + i * 0.2)

        # Center: Animated Neural Pattern Matrix
        rbox(draw, (745, 220, 1230, 750), fill=(19, 30, 52), outline=C_VIOLET, width=4, radius=22, shadow=True)
        pill(draw, 845, 248, "AI NEURAL WEIGHTS", bg=C_VIOLET)
        cols_x = [830, 990, 1145]
        nodes_y = [[360, 485, 610], [340, 445, 550, 655], [405, 565]]
        for ci in range(len(cols_x) - 1):
            for y1 in nodes_y[ci]:
                for y2 in nodes_y[ci + 1]:
                    w_val = 0.5 + 0.5 * math.sin(gt * 3.5 + y1 * 0.03 + y2 * 0.02)
                    line_col = (56 + int(120 * w_val), 130, 246)
                    draw.line([(cols_x[ci], y1), (cols_x[ci + 1], y2)], fill=line_col, width=max(1, int(4 * w_val)))
        for ci, x in enumerate(cols_x):
            for y in nodes_y[ci]:
                pulse = 22 + 4 * math.sin(gt * 5 + y)
                n_col = C_BLUE if ci == 0 else C_VIOLET if ci == 1 else C_GREEN
                draw.ellipse((x - pulse, y - pulse, x + pulse, y + pulse), fill=n_col, outline=(255, 255, 255), width=3)

        # Right: Reliable structured output
        flow_arrow(draw, 1235, 485, 1365, 485, C_GREEN, width=6, progress=clamp((t - 0.3) * 2.5), pulse_phase=gt)
        rbox(draw, (1370, 290, 1830, 680), fill=(17, 42, 39), outline=C_GREEN, width=4, radius=18, shadow=True)
        pill(draw, 1405, 322, "CLEAN OUTPUT", bg=C_GREEN, fg=INK_DARK)
        draw.text((1405, 404), '{\n  "qty": 2,\n  "item": "iced_latte",\n  "milk": "oat"\n}', font=F_MONO_B, fill=(187, 247, 208))

    def s3_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_BLUE)
        scene_badge(draw, "IN VIBE STUDIO", "AI Is One General Pattern Engine Used Everywhere", dark=True, accent=C_BLUE)
        apps = [
            ("DESIGNER AGENT", "UI Layout & Copy", C_VIOLET, 130),
            ("CODER AGENT", "Write & Debug Code", C_BLUE, 730),
            ("QA & ANALYST", "Catch Bugs & Insights", C_TEAL, 1330),
        ]
        for idx, (title, sub, col, ax) in enumerate(apps):
            pop = ease_out_back(clamp((t - idx * 0.14) * 2.4))
            y0 = int(lerp(360, 255, pop))
            rbox(draw, (ax, y0, ax + 460, y0 + 470), fill=CARD_DARK, outline=col, width=4, radius=20, shadow=True)
            pill(draw, ax + 32, y0 + 34, title, bg=col)
            draw.text((ax + 32, y0 + 115), sub, font=F_H3, fill=INK_LIGHT)
            bar_w = int(390 * clamp((t - 0.25 - idx * 0.12) * 2.0))
            rbox(draw, (ax + 32, y0 + 210, ax + 422, y0 + 244), fill=BG_SLATE, radius=8)
            if bar_w > 12:
                rbox(draw, (ax + 32, y0 + 210, ax + 32 + bar_w, y0 + 244), fill=col, radius=8)
            draw.text((ax + 32, y0 + 286), "Same core idea:", font=F_CAP, fill=INK_SLATE)
            draw.text((ax + 32, y0 + 328), "Input -> Pattern -> Output", font=F_MONO_B, fill=C_GREEN)

    return VideoStoryboardSpec(
        slug="ai_what_is_ai",
        video_id="vid_ai_what_is_ai",
        lesson_id="lesson_ai_l1_foundations",
        academy_id="ai",
        title_en="What Is AI? Pattern Learning vs. Rigid Rules",
        title_vi="AI là gì? Học Quy luật thay cho Luật Cứng",
        references=["Vibe Studio AI Curriculum — Level 1 Foundations"],
        scenes=[
            SceneSpec(
                id="s1_hook_rules",
                title_en="Why Rigid Rules Break",
                title_vi="Vì sao Code Luật cứng Dễ Vỡ",
                learning_purpose_en="Contrast brittle string-matching code with real messy user language.",
                camera_style="Wide establish -> Zoom onto failing else error",
                key_concepts=["AI", "ERROR", "CODE"],
                narration_en="Traditional code relies on rigid rules. One unexpected phrase causes an immediate crash.",
                subtitle_vi="Code truyền thống dựa vào luật cứng. Chỉ một câu hỏi lệch mẫu là hệ thống báo lỗi ngay.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.0), CameraKeyframe(0.55, 1340, 500, 1.32), CameraKeyframe(1.0, 1340, 530, 1.36)],
                render=s1_render,
            ),
            SceneSpec(
                id="s2_pattern_weights",
                title_en="How AI Learns Patterns",
                title_vi="Cách AI Học Quy luật từ Dữ liệu",
                learning_purpose_en="Visualize examples adjusting neural weights to map messy input to structured output.",
                camera_style="Pan left-to-right from training examples across neural weights to output",
                key_concepts=["INPUT", "NEURAL", "OUTPUT"],
                narration_en="Artificial Intelligence learns patterns across examples, turning messy human input into clean structured output.",
                subtitle_vi="Trí tuệ Nhân tạo học quy luật từ dữ liệu, biến đầu vào tự nhiên thành kết quả có cấu trúc.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 620, 480, 1.18), CameraKeyframe(0.55, 1020, 490, 1.24), CameraKeyframe(1.0, 1460, 485, 1.18)],
                render=s2_render,
            ),
            SceneSpec(
                id="s3_studio_impact",
                title_en="From One Model to Studio Agents",
                title_vi="Một Nền tảng cho Toàn Vibe Studio",
                learning_purpose_en="Connect foundational AI pattern matching to Designer, Coder, and QA roles in game.",
                camera_style="Zoom out across 3 specialized studio roles",
                key_concepts=["MODEL", "AGENT"],
                narration_en="Inside your studio, that single pattern engine powers your Designer, Coder, and QA Agents.",
                subtitle_vi="Trong Vibe Studio, cùng một cơ chế học quy luật vận hành cả Agent Thiết kế, Lập trình và Kiểm thử.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 500, 1.22), CameraKeyframe(1.0, 960, 480, 1.0)],
                render=s3_render,
            ),
        ],
    )


# ===========================================================================
# 2. WHAT IS A MODEL? (ai_what_is_model) — Live Model Race Track
# ===========================================================================


def _build_what_is_model() -> VideoStoryboardSpec:
    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_BLUE)
        scene_badge(draw, "PROVIDER VS MODEL", "A Provider Hosts Engines; Each Model Has Tradeoffs", dark=True, accent=C_BLUE)

        # Provider cabinet hosting 3 distinct model chips
        rbox(draw, (110, 185, 1810, 810), fill=CARD_DARK, outline=BORDER_DARK, width=3, radius=22, shadow=True)
        pill(draw, 150, 215, "ONE AI PROVIDER (e.g. AetherMind / Veridian / Solstice)", bg=C_TEAL, fg=INK_DARK)

        cards = [
            ("MINI / FAST MODEL", "Quick Drafts & Chat", "$0.25 / 1M tok", C_GREEN, 0.94, 0.72, 160),
            ("PRO CODER MODEL", "Architecture & Apps", "$3.00 / 1M tok", C_BLUE, 0.65, 0.92, 705),
            ("DEEP REASONING", "Hard Bugs & Strategy", "$15.00 / 1M tok", C_VIOLET, 0.38, 0.98, 1250),
        ]
        for idx, (mname, role, price, col, spd, acc, x) in enumerate(cards):
            rise = ease_out_back(clamp((t - idx * 0.12) * 2.2))
            cy = int(lerp(360, 305, rise))
            rbox(draw, (x, cy, x + 500, cy + 450), fill=(15, 23, 42), outline=col, width=4, radius=16)
            pill(draw, x + 28, cy + 28, mname, bg=col, fg=INK_DARK if col == C_GREEN else (255, 255, 255))
            draw.text((x + 28, cy + 96), role, font=F_H3, fill=INK_LIGHT)
            draw.text((x + 28, cy + 150), price, font=F_MONO_LG, fill=C_AMBER)

            # Animated speed bar
            draw.text((x + 28, cy + 230), "SPEED", font=F_CAP_B, fill=INK_SLATE)
            rbox(draw, (x + 155, cy + 234, x + 465, cy + 260), fill=CARD_DARK, radius=6)
            rbox(draw, (x + 155, cy + 234, x + 155 + int(310 * spd * clamp(t * 1.8)), cy + 260), fill=C_GREEN, radius=6)

            # Animated reasoning bar
            draw.text((x + 28, cy + 300), "DEPTH", font=F_CAP_B, fill=INK_SLATE)
            rbox(draw, (x + 155, cy + 304, x + 465, cy + 330), fill=CARD_DARK, radius=6)
            rbox(draw, (x + 155, cy + 304, x + 155 + int(310 * acc * clamp(t * 1.8)), cy + 330), fill=col, radius=6)

    def s2_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_AMBER)
        scene_badge(draw, "LIVE WORKLOAD TEST", "What Happens When You Pick the Wrong Model?", dark=True, accent=C_RED)

        # Top track: Cheap Mini on complex multi-file refactor -> Fast but hits bug!
        rbox(draw, (110, 200, 1810, 470), fill=CARD_DARK, outline=C_RED if t > 0.65 else C_GREEN, width=3, radius=18, shadow=True)
        draw.text((150, 228), "Hard Task: Fix Race Condition in Billing Engine", font=F_BODY_B, fill=INK_LIGHT)
        pill(draw, 150, 286, "TINY MODEL (FAST & CHEAP)", bg=C_AMBER, fg=INK_DARK)
        prog1 = clamp(t * 1.6)
        rbox(draw, (150, 360, 1740, 412), fill=BG_SLATE, radius=10)
        bar_col = C_RED if prog1 > 0.72 else C_GREEN
        rbox(draw, (150, 360, 150 + int(1590 * min(0.76, prog1)), 412), fill=bar_col, radius=10)
        if prog1 > 0.72:
            draw.text((1120, 290), "ERROR: Missed edge case -> 3x Rework!", font=F_BODY_B, fill=(252, 165, 165))

        # Bottom track: Right-sized Pro model finishes smoothly
        rbox(draw, (110, 520, 1810, 795), fill=CARD_DARK, outline=C_GREEN if t > 0.8 else C_BLUE, width=3, radius=18, shadow=True)
        pill(draw, 150, 556, "PRO MODEL (BALANCED REASONING)", bg=C_BLUE)
        prog2 = clamp((t - 0.1) * 1.15)
        rbox(draw, (150, 640, 1740, 692), fill=BG_SLATE, radius=10)
        rbox(draw, (150, 640, 150 + int(1590 * prog2), 692), fill=C_GREEN if prog2 > 0.92 else C_BLUE, radius=10)
        if prog2 > 0.88:
            draw.text((1200, 562), "PASS: Clean architecture on 1st try!", font=F_BODY_B, fill=(134, 239, 172))

    def s3_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_TEAL)
        scene_badge(draw, "ROUTING RULE", "Match Model Strength to Each Stage", dark=True, accent=C_TEAL)
        steps = [
            ("IDEA & SUMMARY", "Use Fast Mini Model", "$ Low Cost", C_GREEN, 160),
            ("CORE FEATURE CODE", "Use Balanced Coder", "$$ Best Value", C_BLUE, 730),
            ("HARD DEBUG / PLAN", "Use Deep Reasoning", "$$$ Precision", C_VIOLET, 1300),
        ]
        for idx, (st, rec, tag, col, x) in enumerate(steps):
            pop = ease_out_back(clamp((t - idx * 0.16) * 2.4))
            y = int(lerp(330, 260, pop))
            rbox(draw, (x, y, x + 460, y + 480), fill=CARD_DARK, outline=col, width=4, radius=18, shadow=True)
            pill(draw, x + 30, y + 36, st, bg=col, fg=INK_DARK if col == C_GREEN else (255, 255, 255))
            draw.text((x + 30, y + 140), rec, font=F_H3, fill=INK_LIGHT)
            draw.text((x + 30, y + 230), tag, font=F_H2, fill=C_AMBER)
            if idx < 2:
                flow_arrow(draw, x + 465, y + 230, x + 565, y + 230, C_TEAL, width=5, progress=t * 2, pulse_phase=gt)

    return VideoStoryboardSpec(
        slug="ai_what_is_model",
        video_id="vid_ai_what_is_model",
        lesson_id="lesson_ai_l2_models",
        academy_id="ai",
        title_en="What Is an AI Model? Speed vs. Reasoning",
        title_vi="AI Model là gì? Tốc độ, Suy luận & Chọn đúng Công cụ",
        references=["Vibe Studio Catalog — Model Capabilities & Pricing"],
        scenes=[
            SceneSpec(
                id="s1_model_types",
                title_en="Provider vs. Model Engines",
                title_vi="Nhà cung cấp và Từng Lõi Model",
                learning_purpose_en="Distinguish a Provider account from specialized models inside it.",
                camera_style="Overview -> pan across Mini, Coder, and Reasoning cards",
                key_concepts=["PROVIDER", "MODEL"],
                narration_en="A provider hosts your account, while each model inside is a distinct engine tuned for speed or deep reasoning.",
                subtitle_vi="Provider là tài khoản nhà cung cấp, còn mỗi model bên trong là một cỗ máy tốc độ hay suy luận riêng.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 500, 1.0), CameraKeyframe(0.5, 480, 480, 1.28), CameraKeyframe(1.0, 1380, 480, 1.24)],
                render=s1_render,
            ),
            SceneSpec(
                id="s2_wrong_model_cost",
                title_en="Wrong Model = Buggy Rework",
                title_vi="Chọn Nhầm Model Gây Sửa Lỗi Lặp",
                learning_purpose_en="Show why tiny models on hard bugs cause costly rework compared to balanced models.",
                camera_style="Track progress bars top-to-bottom",
                key_concepts=["ERROR", "MODEL", "COST"],
                narration_en="Using a tiny model on complex logic triggers errors and rework, while the right model passes cleanly.",
                subtitle_vi="Dùng model nhỏ cho tác vụ phức tạp dễ gây lỗi lặp tốn chi phí, còn đúng model sẽ vượt qua ngay.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 360, 1.15), CameraKeyframe(0.6, 960, 560, 1.15), CameraKeyframe(1.0, 960, 500, 1.0)],
                render=s2_render,
            ),
            SceneSpec(
                id="s3_stage_matching",
                title_en="Right-Sizing Models by Stage",
                title_vi="Chọn Đúng Model Theo Từng Giai đoạn",
                learning_purpose_en="Establish practical stage-based model selection rule.",
                camera_style="Smooth pull-back showing 3-stage pipeline",
                key_concepts=["COST", "MODEL"],
                narration_en="Pair fast models with summaries, coder models with features, and reasoning models with hard plans.",
                subtitle_vi="Dùng model nhanh cho tóm tắt, model lập trình cho tính năng, và suy luận sâu cho kiến trúc khó.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 760, 500, 1.2), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=s3_render,
            ),
        ],
    )


# ===========================================================================
# 3. WHAT IS A TOKEN? (ai_tokens_context) — Phase 4.1 Showcase!
# ===========================================================================


def _build_tokens_context() -> VideoStoryboardSpec:
    TOKENS = [
        ("Build", C_BLUE, (30, 58, 138)),
        (" a", C_TEAL, (19, 78, 74)),
        (" simple", C_VIOLET, (76, 29, 149)),
        (" web", C_AMBER, (120, 53, 15)),
        ("site", C_AMBER, (146, 64, 14)),
        (" for", C_CYAN, (22, 78, 99)),
        (" my", C_BLUE, (30, 64, 175)),
        (" coffee", C_GREEN, (20, 83, 45)),
        (" shop", C_TEAL, (17, 94, 89)),
        (".", C_RED, (127, 29, 29)),
    ]

    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_AMBER)
        scene_badge(draw, "PHASE 4.1 • TOKENIZATION", "How a Sentence Splits Into Tokens", dark=True, accent=C_AMBER)

        if t < 0.35:
            # Complete intact sentence before splitting
            scale_in = ease_out_back(t / 0.25)
            pad = int((1.0 - scale_in) * 80)
            rbox(draw, (190 + pad, 340, 1730 - pad, 560), fill=CARD_DARK, outline=C_BLUE, width=4, radius=22, shadow=True)
            pill(draw, 230, 368, "USER PROMPT TEXT", bg=C_BLUE)
            draw.text((230, 444), '"Build a simple website for my coffee shop."', font=F_H2, fill=INK_LIGHT)
        else:
            # Animated progressive splitting into colored sub-word token blocks!
            split_t = ease_out_cubic((t - 0.35) / 0.32)
            rbox(draw, (110, 250, 1810, 630), fill=CARD_DARK_2, outline=C_AMBER, width=3, radius=22, shadow=True)
            pill(draw, 150, 278, "TOKENIZER SPLITS INTO SUB-WORD PIECES (NOT STRICT WORDS!)", bg=C_AMBER, fg=INK_DARK)

            # Highlight notice: "website" -> " web" + "site"
            cur_x = 148.0
            base_y = 395.0
            active_idx = min(len(TOKENS) - 1, int(((t - 0.35) / 0.65) * len(TOKENS)))
            for idx, (tok_str, border_c, fill_c) in enumerate(TOKENS):
                gap = lerp(2.0, 14.0, split_t)
                bb = draw.textbbox((0, 0), tok_str, font=F_MONO_LG)
                tw = bb[2] - bb[0]
                bw = tw + 26
                y_off = -18 * math.sin(clamp((t - 0.45 - idx * 0.03) * 4.0) * math.pi)
                is_cur = idx == active_idx and t > 0.55
                rbox(
                    draw,
                    (cur_x, base_y + y_off, cur_x + bw, base_y + 82 + y_off),
                    fill=fill_c,
                    outline=(255, 255, 255) if is_cur else border_c,
                    width=5 if is_cur else 2,
                    radius=12,
                )
                draw.text((cur_x + 13, base_y + 18 + y_off), tok_str, font=F_MONO_LG, fill=(255, 255, 255))
                if split_t > 0.7:
                    draw.text((cur_x + 8, base_y + 92 + y_off), f"#{idx+1}", font=F_CAP_B, fill=INK_SLATE)
                cur_x += bw + gap

            if t > 0.65:
                rbox(draw, (150, 540, 1140, 604), fill=(69, 26, 3), outline=C_AMBER, width=2, radius=10)
                draw.text((175, 556), 'Notice: "website" becomes 2 tokens -> [ web ] + [ site ]', font=F_BODY_B, fill=(253, 230, 138))

    def s2_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_TEAL)
        scene_badge(draw, "INPUT & OUTPUT FLOW", "Models Charge for BOTH Input and Output Tokens", dark=True, accent=C_TEAL)

        # Left: Input Tokens entering
        rbox(draw, (100, 230, 640, 740), fill=CARD_DARK, outline=C_BLUE, width=4, radius=20, shadow=True)
        pill(draw, 134, 262, "INPUT TOKENS (10 tok)", bg=C_BLUE)
        in_toks = ["Build", " a", " simple", " web", "site", " for", " coffee", " shop"]
        for i, tk in enumerate(in_toks):
            col = C_BLUE if i % 2 == 0 else C_CYAN
            rbox(draw, (134 + (i % 2) * 235, 340 + (i // 2) * 86, 345 + (i % 2) * 235, 405 + (i // 2) * 86), fill=(30, 58, 138), outline=col, width=2, radius=10)
            draw.text((152 + (i % 2) * 235, 355 + (i // 2) * 86), tk, font=F_MONO_B, fill=INK_LIGHT)

        flow_arrow(draw, 646, 485, 815, 485, C_BLUE, width=6, progress=clamp(t * 2.5), pulse_phase=gt * 1.4)

        # Center: Model Engine
        rbox(draw, (820, 300, 1180, 670), fill=(30, 27, 75), outline=C_VIOLET, width=5, radius=24, shadow=True)
        draw.text((898, 415), "LLM\nMODEL", font=F_H2, fill=INK_LIGHT)
        draw.text((865, 575), "Predicts next token", font=F_CAP, fill=C_CYAN)

        flow_arrow(draw, 1186, 485, 1350, 485, C_GREEN, width=6, progress=clamp((t - 0.25) * 2.5), pulse_phase=gt * 1.4)

        # Right: Output Tokens streaming progressively
        rbox(draw, (1355, 210, 1835, 760), fill=(17, 42, 39), outline=C_GREEN, width=4, radius=20, shadow=True)
        pill(draw, 1390, 244, "OUTPUT TOKENS (GENERATED)", bg=C_GREEN, fg=INK_DARK)
        out_chunks = ["<header>", "<h1>", "Sunrise", " Coffee", "</h1>", "<nav>", "Menu", "</nav>", "<button>", "Order", "</button>", "</header>"]
        revealed = int(clamp((t - 0.28) * 1.6) * len(out_chunks))
        for i in range(revealed):
            r = i // 2
            c = i % 2
            rx = 1390 + c * 208
            ry = 325 + r * 68
            rbox(draw, (rx, ry, rx + 194, ry + 54), fill=(20, 83, 45), outline=C_GREEN, width=2, radius=8)
            draw.text((rx + 12, ry + 11), out_chunks[i], font=F_MONO_B, fill=(220, 252, 231))

    def s3_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_AMBER)
        scene_badge(draw, "USAGE COMPARISON", "Why Longer Requests Burn Quota Faster", dark=True, accent=C_AMBER)

        # Compact vs Bloated bar comparison
        rbox(draw, (130, 220, 1790, 480), fill=CARD_DARK, outline=C_GREEN, width=3, radius=18, shadow=True)
        pill(draw, 165, 248, "FOCUSED PROMPT (CLEAN)", bg=C_GREEN, fg=INK_DARK)
        draw.text((165, 314), "Input: 1,200 tokens   +   Output: 2,400 tokens   =   3,600 tokens total", font=F_BODY_B, fill=INK_LIGHT)
        rbox(draw, (165, 385, 1720, 436), fill=BG_SLATE, radius=10)
        rbox(draw, (165, 385, 165 + int(240 * ease_out_cubic(clamp(t * 2))), 436), fill=C_GREEN, radius=10)

        rbox(draw, (130, 520, 1790, 795), fill=CARD_DARK, outline=C_RED, width=3, radius=18, shadow=True)
        pill(draw, 165, 548, "BLOATED UNTRIMMED LOGS RE-SENT EACH TURN", bg=C_RED)
        draw.text((165, 616), "Input: 48,000 tokens   +   Output: 2,400 tokens   =   50,400 tokens total (14x!)", font=F_BODY_B, fill=(254, 202, 202))
        rbox(draw, (165, 686, 1720, 738), fill=BG_SLATE, radius=10)
        rbox(draw, (165, 686, 165 + int(1510 * ease_out_cubic(clamp((t - 0.15) * 1.6))), 738), fill=C_RED, radius=10)

    return VideoStoryboardSpec(
        slug="ai_tokens_context",
        video_id="vid_ai_tokens_context",
        lesson_id="lesson_tokens_context",
        academy_id="ai",
        title_en="What Is a Token? Text Splitting, Input & Output",
        title_vi="Token là gì? Cách Tách Từ, Input & Output của Mô hình",
        references=["AetherMind Tokenization Reference", "Vibe Studio Quota Metering"],
        scenes=[
            SceneSpec(
                id="s1_split",
                title_en="Splitting a Sentence Into Tokens",
                title_vi="Tách Một Câu Thành Các Mảnh Token",
                learning_purpose_en="Show concrete sub-word tokenization on a coffee-shop prompt.",
                camera_style="Zoom in as sentence splits into individual token tiles",
                key_concepts=["TOKEN", "TOKENIZER"],
                narration_en="Take the sentence: Build a simple website for my coffee shop. A tokenizer splits it into sub-word tokens, not strict whole words.",
                subtitle_vi="Xét câu: Xây dựng website đơn giản cho quán cà phê. Tokenizer tách nó thành các mảnh token nhỏ thay vì từng từ nguyên vẹn.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 450, 1.0), CameraKeyframe(0.55, 940, 445, 1.18), CameraKeyframe(1.0, 920, 445, 1.14)],
                render=s1_render,
            ),
            SceneSpec(
                id="s2_in_out",
                title_en="Input Tokens -> Model -> Output Tokens",
                title_vi="Input Tokens -> Mô hình -> Output Tokens",
                learning_purpose_en="Trace input tokens entering the LLM and output tokens streaming back.",
                camera_style="Tracking pan from Input card across LLM core to streaming Output tokens",
                key_concepts=["INPUT", "MODEL", "OUTPUT", "TOKENS"],
                narration_en="Your prompt enters as input tokens, the model processes them, and generated code streams out as output tokens.",
                subtitle_vi="Câu lệnh đi vào dạng input tokens, mô hình xử lý, và mã nguồn trả về dần dưới dạng output tokens.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 520, 485, 1.3), CameraKeyframe(0.5, 980, 485, 1.35), CameraKeyframe(1.0, 1420, 485, 1.25)],
                render=s2_render,
            ),
            SceneSpec(
                id="s3_cost_compare",
                title_en="Why Longer Context Burns More Quota",
                title_vi="Vì sao Gửi Thừa Ngữ cảnh Tốn Quota Gấp Bội",
                learning_purpose_en="Compare focused vs bloated token usage bars visually.",
                camera_style="Zoom out across comparative token bars",
                key_concepts=["TOKENS", "COST"],
                narration_en="Both input and output count toward usage, so trimming noisy logs keeps your token budget healthy.",
                subtitle_vi="Cả input và output đều tính vào hạn mức, nên cắt bỏ log thừa giúp tiết kiệm đáng kể token và chi phí.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 500, 1.18), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=s3_render,
            ),
        ],
    )


# ===========================================================================
# 4. WHAT IS CONTEXT? (ai_context_window) — Tray Filling & Eviction
# ===========================================================================


def _build_context_window() -> VideoStoryboardSpec:
    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_VIOLET)
        scene_badge(draw, "CONTEXT WINDOW", "Fixed Working Desk Capacity — Not Unlimited RAM", dark=True, accent=C_VIOLET)

        # Desk Tray Container
        rbox(draw, (140, 210, 1460, 770), fill=CARD_DARK_2, outline=C_VIOLET, width=4, radius=22, shadow=True)
        pill(draw, 180, 240, "AI WORKING CONTEXT WINDOW (100% CAPACITY)", bg=C_VIOLET)

        blocks = [
            ("SYSTEM RULES", 210, C_TEAL, 0.05),
            ("DESIGN SPEC", 240, C_BLUE, 0.22),
            ("CHAT HISTORY", 270, C_AMBER, 0.40),
            ("GIANT ERROR LOG (OVERFLOW!)", 450, C_RED, 0.58),
        ]
        bx = 180
        evicted_x = int(lerp(0, -340, clamp((t - 0.65) * 3.0)))
        for idx, (lbl, bw, col, appear_t) in enumerate(blocks):
            if t < appear_t:
                continue
            slide = ease_out_cubic(clamp((t - appear_t) * 3.5))
            x0 = (bx + evicted_x) if idx == 0 else (bx + evicted_x if evicted_x < 0 else bx)
            rbox(draw, (x0, 340, x0 + int(bw * slide), 690), fill=col, outline=(255, 255, 255), width=2, radius=14)
            if slide > 0.6:
                draw.text((x0 + 18, 485), lbl.replace(" ", "\n"), font=F_CAP_B, fill=INK_DARK if col == C_AMBER else (255, 255, 255))
            bx += bw + 18

        # Capacity Meter on right
        fill_pct = clamp(0.2 + t * 0.85, 0.0, 1.0)
        m_col = C_RED if fill_pct > 0.88 else C_AMBER if fill_pct > 0.65 else C_GREEN
        rbox(draw, (1510, 210, 1810, 770), fill=CARD_DARK, outline=m_col, width=4, radius=20, shadow=True)
        draw.text((1550, 248), "MEMORY\nUSED", font=F_H3, fill=INK_LIGHT)
        draw.text((1555, 365), f"{int(fill_pct * 100)}%", font=F_H1, fill=m_col)
        if fill_pct > 0.88:
            draw.text((1540, 485), "EVICTED!\nForgot Rules!", font=F_BODY_B, fill=(252, 165, 165))

    def s2_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_GREEN)
        scene_badge(draw, "CLEAN CONTEXT FIX", "Summarize History + Pin Only Essential Specs", dark=True, accent=C_GREEN)

        rbox(draw, (160, 230, 1760, 760), fill=CARD_DARK, outline=C_GREEN, width=4, radius=22, shadow=True)
        pill(draw, 200, 265, "CURATED CONTEXT WINDOW (32% USED — CRYSTAL CLEAR)", bg=C_GREEN, fg=INK_DARK)
        clean = [
            ("SYSTEM RULES (PINNED)", 320, C_TEAL),
            ("RELEVANT SPEC", 300, C_BLUE),
            ("SUMMARY", 220, C_VIOLET),
        ]
        cx = 200
        for lbl, w, col in clean:
            rbox(draw, (cx, 370, cx + w, 680), fill=col, outline=(255, 255, 255), width=2, radius=14)
            draw.text((cx + 22, 500), lbl, font=F_BODY_B, fill=(255, 255, 255))
            cx += w + 22
        rbox(draw, (cx + 20, 370, 1700, 680), fill=BG_SLATE, outline=BORDER_DARK, width=2, radius=14)
        draw.text((cx + 95, 500), "68% FREE SPACE FOR OUTPUT", font=F_BODY_B, fill=C_GREEN)

    return VideoStoryboardSpec(
        slug="ai_context_window",
        video_id="vid_ai_context_window",
        lesson_id="lesson_context_window",
        academy_id="ai",
        title_en="What Is a Context Window? Memory Budget & Overflow",
        title_vi="Context Window là gì? Bộ nhớ Làm việc & Tràn Ngữ cảnh",
        references=["LLM Context Management Guide"],
        scenes=[
            SceneSpec(
                id="s1_overflow",
                title_en="Context Window Overflow",
                title_vi="Hiện tượng Tràn Context Window",
                learning_purpose_en="Show old system rules getting pushed out when noisy logs fill capacity.",
                camera_style="Zoom in on full tray -> track evicted block & red meter",
                key_concepts=["CONTEXT", "WINDOW", "MEMORY"],
                narration_en="Think of the context window as a finite working desk. Dumping massive logs fills the tray and pushes out earlier instructions.",
                subtitle_vi="Hãy hình dung context window như bàn làm việc có giới hạn. Nhồi quá nhiều log thừa sẽ đẩy trôi chỉ dẫn ban đầu.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.0), CameraKeyframe(0.6, 1280, 480, 1.25), CameraKeyframe(1.0, 960, 490, 1.08)],
                render=s1_render,
            ),
            SceneSpec(
                id="s2_curated",
                title_en="Curating Clean Context",
                title_vi="Giữ Ngữ cảnh Sạch & Tóm tắt Lịch sử",
                learning_purpose_en="Demonstrate keeping pinned instructions + compact summaries.",
                camera_style="Calm wide push-in showing 68% breathing room",
                key_concepts=["CONTEXT", "OUTPUT"],
                narration_en="Pin short rules, summarize old chats, and leave generous room in the window for high-quality output.",
                subtitle_vi="Ghim quy tắc ngắn gọn, tóm tắt hội thoại cũ và chừa không gian trống cho đầu ra chất lượng cao.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 500, 1.16), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=s2_render,
            ),
            SceneSpec(
                id="s3_studio_rule",
                title_en="Keep Context Lean in Projects",
                title_vi="Quy tắc Vàng Trong Vibe Studio",
                learning_purpose_en="Connect curated context directly to fewer hallucinations and lower token cost.",
                camera_style="Gentle zoom out recap",
                key_concepts=["CONTEXT", "COST", "OUTPUT"],
                narration_en="Cleaner context prevents model confusion and slashes wasted token spending on every project turn.",
                subtitle_vi="Ngữ cảnh gọn sạch giúp AI không bị quên luật và giảm mạnh token lãng phí qua từng vòng chạy dự án.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.06), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=lambda im, dr, t, gt, fn=s2_render: fn(im, dr, 0.78 + 0.22 * t, gt),
            ),
        ],
    )


# ===========================================================================
# 5. PROMPT ENGINEERING (ai_prompt_engineering) — Vague vs Blueprint
# ===========================================================================


def _build_prompt_engineering() -> VideoStoryboardSpec:
    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_RED)
        scene_badge(draw, "PROMPT PROBLEM", "Vague Prompts Produce Unusable Generic Guesses", dark=True, accent=C_RED)

        rbox(draw, (110, 210, 780, 740), fill=CARD_DARK, outline=C_RED, width=4, radius=20, shadow=True)
        pill(draw, 148, 245, "VAGUE PROMPT (4 WORDS)", bg=C_RED)
        draw.text((148, 360), '"Make a pricing card."', font=F_H2, fill=INK_LIGHT)
        draw.text((148, 490), "• No role defined\n• No price or features\n• No output schema", font=F_BODY, fill=(252, 165, 165))

        flow_arrow(draw, 790, 475, 960, 475, C_RED, width=6, progress=clamp(t * 2), pulse_phase=gt)

        rbox(draw, (970, 210, 1810, 740), fill=(48, 22, 26), outline=C_RED, width=3, radius=20, shadow=True)
        pill(draw, 1010, 245, "BROKEN GENERIC OUTPUT", bg=C_AMBER, fg=INK_DARK)
        draw.text((1010, 360), "Plan Name: Lorem Ipsum", font=F_H3, fill=INK_SLATE)
        draw.text((1010, 435), "Price: $999???   Currency: ???", font=F_H3, fill=(252, 165, 165))
        draw.text((1010, 540), "Developer spends 3 rounds fixing mistakes!", font=F_BODY_B, fill=C_AMBER)

    def s2_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_GREEN)
        scene_badge(draw, "4-LAYER BLUEPRINT", "Role + Context + Constraints + Format = 1-Shot Win", dark=True, accent=C_GREEN)

        rbox(draw, (100, 195, 940, 810), fill=CARD_DARK, outline=C_TEAL, width=4, radius=20, shadow=True)
        pill(draw, 136, 226, "STRUCTURED PROMPT", bg=C_TEAL, fg=INK_DARK)
        layers = [
            ("1. ROLE", "Senior React UI Engineer", C_BLUE, 0.05),
            ("2. CONTEXT", "Coffee SaaS pricing ($12/mo)", C_VIOLET, 0.22),
            ("3. CONSTRAINTS", "WCAG contrast >= 4.5:1", C_AMBER, 0.40),
            ("4. OUTPUT FORMAT", "Return valid TSX + JSON spec", C_GREEN, 0.56),
        ]
        for idx, (tag, txt, col, at) in enumerate(layers):
            if t < at:
                continue
            slide = ease_out_cubic(clamp((t - at) * 3.0))
            y = 305 + idx * 120
            rbox(draw, (136, y, 136 + int(765 * slide), y + 95), fill=(15, 23, 42), outline=col, width=3, radius=12)
            if slide > 0.5:
                pill(draw, 155, y + 22, tag, bg=col, fg=INK_DARK if col in (C_AMBER, C_GREEN) else (255, 255, 255))
                draw.text((405, y + 27), txt, font=F_BODY_B, fill=INK_LIGHT)

        flow_arrow(draw, 945, 500, 1080, 500, C_GREEN, width=6, progress=clamp((t - 0.5) * 2.5), pulse_phase=gt)

        if t > 0.55:
            pop = ease_out_back(clamp((t - 0.55) * 2.5))
            rbox(draw, (1090, 240, 1820, 760), fill=(17, 42, 39), outline=C_GREEN, width=4, radius=22, shadow=True)
            pill(draw, 1130, 275, "PRODUCTION READY CARD", bg=C_GREEN, fg=INK_DARK)
            rbox(draw, (1145, 360, 1765, 695), fill=CARD_LIGHT, radius=16)
            draw.text((1185, 395), "Coffee Studio Pro", font=F_H3, fill=INK_DARK)
            draw.text((1185, 465), "$12 / month", font=F_H1, fill=C_TEAL)
            rbox(draw, (1185, 585, 1690, 650), fill=C_TEAL, radius=12)
            draw.text((1330, 598), "Start 14-Day Trial", font=F_BODY_B, fill=(255, 255, 255))

    return VideoStoryboardSpec(
        slug="ai_prompt_engineering",
        video_id="vid_ai_prompt_engineering",
        lesson_id="lesson_prompt_eng",
        academy_id="ai",
        title_en="Prompt Engineering: Structured Specs vs. Guesses",
        title_vi="Prompt Engineering: Đặc tả Rõ ràng vs Đoán Mò",
        references=["Prompt Engineering Guide — Role, Context & Format"],
        scenes=[
            SceneSpec(
                id="s1_vague",
                title_en="Why Vague Prompts Fail",
                title_vi="Vì sao Prompt Mơ hồ Gây Lỗi",
                learning_purpose_en="Demonstrate ambiguous prompt causing generic placeholder output.",
                camera_style="Zoom onto broken card output",
                key_concepts=["PROMPT", "ERROR", "OUTPUT"],
                narration_en="A vague four-word prompt leaves the model guessing your pricing, users, and format.",
                subtitle_vi="Một câu prompt mơ hồ bốn chữ buộc mô hình phải tự đoán giá cả, đối tượng và định dạng.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 480, 1.0), CameraKeyframe(0.7, 1340, 470, 1.28)],
                render=s1_render,
            ),
            SceneSpec(
                id="s2_blueprint",
                title_en="Building the 4-Layer Prompt",
                title_vi="Xây dựng Prompt 4 Tầng Chuẩn",
                learning_purpose_en="Assemble Role, Context, Constraints, and Output Format live into a crisp UI result.",
                camera_style="Pan left across structured prompt layers -> pan right into rendered pricing card",
                key_concepts=["PROMPT", "CONTEXT", "OUTPUT"],
                narration_en="Stack role, context, constraints, and format to get reliable output on the very first attempt.",
                subtitle_vi="Ghép đủ vai trò, ngữ cảnh, ràng buộc và định dạng để nhận kết quả chuẩn ngay từ lần gọi đầu tiên.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 560, 490, 1.24), CameraKeyframe(0.55, 960, 490, 1.05), CameraKeyframe(1.0, 1420, 490, 1.22)],
                render=s2_render,
            ),
            SceneSpec(
                id="s3_first_shot",
                title_en="One Clean Shot Beats Ten Retries",
                title_vi="Một Lần Chuẩn Hơn Mười Lần Sửa",
                learning_purpose_en="Reinforce why structured specs reduce token burn across parallel AI builds.",
                camera_style="Hold and slow pull-back on finished pricing card",
                key_concepts=["PROMPT", "TOKENS", "OUTPUT"],
                narration_en="One clear blueprint eliminates repetitive bug fixes and delivers higher quality with fewer tokens.",
                subtitle_vi="Một bản chỉ dẫn rõ ràng loại bỏ vòng sửa lỗi lặp và tạo sản phẩm chất lượng cao tốn ít token hơn.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 1400, 490, 1.22), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=lambda im, dr, t, gt, fn=s2_render: fn(im, dr, 0.78 + 0.22 * t, gt),
            ),
        ],
    )


# ===========================================================================
# 6. WHAT IS AN AI AGENT? (ai_agents_tools) — Autonomous Tool Loop
# ===========================================================================


def _build_agents_tools() -> VideoStoryboardSpec:
    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_TEAL)
        scene_badge(draw, "CHATBOT VS AGENT", "Chat Only Talks — Agents Act Using Real Tools", dark=True, accent=C_TEAL)

        # Agent Loop Orchestration
        rbox(draw, (110, 210, 620, 450), fill=CARD_DARK, outline=C_BLUE, width=4, radius=18, shadow=True)
        pill(draw, 140, 240, "STUDIO GOAL", bg=C_BLUE)
        draw.text((140, 315), '"Fix broken login test\n & verify green build"', font=F_BODY_B, fill=INK_LIGHT)

        flow_arrow(draw, 625, 330, 770, 330, C_TEAL, width=6, progress=clamp(t * 2.5), pulse_phase=gt)

        # Center Agent Brain
        rbox(draw, (775, 195, 1185, 515), fill=(19, 30, 52), outline=C_TEAL, width=5, radius=24, shadow=True)
        pill(draw, 880, 226, "AI AGENT", bg=C_TEAL, fg=INK_DARK)
        step_txt = "1. Read File" if t < 0.35 else "2. Run Test" if t < 0.7 else "3. Patch & Verify"
        draw.text((825, 315), step_txt, font=F_H3, fill=INK_LIGHT)
        draw.text((825, 395), "Loops until verified", font=F_CAP, fill=C_CYAN)

        # Right: 3 Real Tool Calls lighting up sequentially
        tools = [
            ("TOOL 1: CODE SEARCH", "Found auth.ts line 42", C_BLUE, 210, t > 0.15),
            ("TOOL 2: TEST RUNNER", "FAIL -> Patched -> PASS!", C_GREEN if t > 0.72 else C_RED, 430, t > 0.42),
            ("TOOL 3: QA REPORT", "0 Errors, Ready!", C_TEAL, 650, t > 0.76),
        ]
        for lbl, detail, col, ty, active in tools:
            flow_arrow(draw, 1190, 360, 1300, ty + 68, col if active else BORDER_DARK, width=4, progress=1.0 if active else 0.25, pulse_phase=gt if active else None)
            rbox(draw, (1305, ty, 1820, ty + 145), fill=CARD_DARK if active else CARD_DARK_2, outline=col if active else BORDER_DARK, width=4 if active else 2, radius=16, shadow=active)
            pill(draw, 1335, ty + 20, lbl, bg=col if active else BORDER_DARK, fg=INK_DARK if col == C_GREEN and active else (255, 255, 255))
            draw.text((1335, ty + 82), detail if active else "Waiting...", font=F_BODY_B, fill=INK_LIGHT if active else INK_SLATE)

    def s2_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_AMBER)
        scene_badge(draw, "TOOL GUARDRAILS", "Why Scoped Permissions Keep Agents Safe", dark=True, accent=C_AMBER)

        rbox(draw, (140, 240, 910, 740), fill=(17, 42, 39), outline=C_GREEN, width=4, radius=20, shadow=True)
        pill(draw, 180, 275, "ALLOWED WORKSPACE TOOLS", bg=C_GREEN, fg=INK_DARK)
        draw.text((180, 365), "✓ Read project source files\n✓ Edit components in sandbox\n✓ Run Vitest & compiler checks", font=F_BODY_B, fill=(220, 252, 231))

        rbox(draw, (1010, 240, 1780, 740), fill=(48, 20, 26), outline=C_RED, width=4, radius=20, shadow=True)
        pill(draw, 1050, 275, "HUMAN GATE REQUIRED (HITL)", bg=C_RED)
        draw.text((1050, 365), "⚑ Spend real money / API billing\n⚑ Delete production databases\n⚑ Ship final product release", font=F_BODY_B, fill=(254, 202, 202))

    return VideoStoryboardSpec(
        slug="ai_agents_tools",
        video_id="vid_ai_agents_tools",
        lesson_id="lesson_rag_agents",
        academy_id="ai",
        title_en="What Is an AI Agent? Autonomous Tool Loops & Guardrails",
        title_vi="AI Agent là gì? Vòng lặp Công cụ & Hàng rào An toàn",
        references=["Tool-Using AI Agents & Human-in-the-Loop Governance"],
        scenes=[
            SceneSpec(
                id="s1_tool_loop",
                title_en="Agents Use Real Tools in a Loop",
                title_vi="Agent Tự Gọi Công cụ Theo Vòng lặp",
                learning_purpose_en="Contrast passive text output with search, test-runner execution, patching, and verification.",
                camera_style="Zoom onto Agent core -> pan right across live Search/Test/QA tool calls",
                key_concepts=["AGENT", "TOOL", "PASS"],
                narration_en="Unlike a plain chat window, an AI Agent acts with real tools: reading files, running failing tests, patching code, and verifying pass results.",
                subtitle_vi="Khác với khung chat thuần túy, AI Agent tự động dùng công cụ đọc file, chạy kiểm thử lỗi, sửa mã nguồn và xác nhận đạt.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 480, 1.0), CameraKeyframe(0.55, 1340, 480, 1.26), CameraKeyframe(1.0, 960, 480, 1.05)],
                render=s1_render,
            ),
            SceneSpec(
                id="s2_guardrails",
                title_en="Scoped Tool Safety & HITL Gates",
                title_vi="Hàng rào Quyền hạn & Cổng Duyệt Con người",
                learning_purpose_en="Show safe workspace tools vs actions gated by Human-in-the-Loop approval.",
                camera_style="Balanced wide inspection",
                key_concepts=["AGENT", "TOOL"],
                narration_en="Smart studios scope agent tools to workspace tasks while keeping spending and releases behind human approval gates.",
                subtitle_vi="Xưởng chuyên nghiệp giới hạn công cụ Agent trong vùng an toàn và giữ quyền chi tiêu hay phát hành cho con người duyệt.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.15), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=s2_render,
            ),
            SceneSpec(
                id="s3_verify_loop",
                title_en="Verify Every Change With Tools",
                title_vi="Agent Luôn Kiểm chứng Bằng Công cụ",
                learning_purpose_en="Show why real QA tool checks catch defects before delivery.",
                camera_style="Zoom onto allowed test tools column",
                key_concepts=["AGENT", "TOOL", "PASS"],
                narration_en="When Agents verify every change through real tests, your team ships cleaner builds without blind guesswork.",
                subtitle_vi="Khi Agent kiểm chứng từng chỉnh sửa bằng bộ test thật, đội ngũ bàn giao sản phẩm sạch lỗi mà không đoán mò.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 620, 490, 1.16), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=lambda im, dr, t, gt, fn=s2_render: fn(im, dr, 0.78 + 0.22 * t, gt),
            ),
        ],
    )


# ===========================================================================
# 7. WHAT IS RAG? (ai_rag_systems) — Phase 4.7 Showcase!
# ===========================================================================


def _build_rag_systems() -> VideoStoryboardSpec:
    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_RED)
        scene_badge(draw, "WITHOUT RAG", "Why Plain Models Hallucinate Private Facts", dark=True, accent=C_RED)

        rbox(draw, (130, 240, 740, 620), fill=CARD_DARK, outline=C_BLUE, width=4, radius=20, shadow=True)
        pill(draw, 165, 275, "USER QUESTION", bg=C_BLUE)
        draw.text((165, 365), '"What is our coffee\n shop refund window?"', font=F_H2, fill=INK_LIGHT)

        flow_arrow(draw, 745, 430, 930, 430, C_RED, width=6, progress=clamp(t * 2.4), pulse_phase=gt)

        rbox(draw, (935, 220, 1800, 670), fill=(48, 20, 26), outline=C_RED, width=4, radius=20, shadow=True)
        pill(draw, 975, 255, "NO COMPANY DOCS ACCESS", bg=C_RED)
        draw.text((975, 345), 'Model Guesses: "Usually 30 days"', font=F_H3, fill=(254, 202, 202))
        if t > 0.45:
            draw.text((975, 455), "HALLUCINATION! Actual store policy is 14 days.", font=F_BODY_B, fill=C_AMBER)

    def s2_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_TEAL)
        scene_badge(draw, "PHASE 4.7 • LIVE RAG RETRIEVAL", "Retrieve Real Document Chunks First -> Then Generate", dark=True, accent=C_TEAL)

        # Left: Real Documents Shelf -> Splitting chunks
        rbox(draw, (80, 195, 590, 795), fill=CARD_DARK, outline=C_TEAL, width=3, radius=20, shadow=True)
        pill(draw, 110, 224, "1. KNOWLEDGE BASE DOCS", bg=C_TEAL, fg=INK_DARK)
        docs = [
            ("Policy.pdf • Chunk #1", "Store Hours: 7am-8pm", False, 295),
            ("Policy.pdf • Chunk #2", "Refunds: Full 14-day window", True, 440),
            ("Pricing.md • Chunk #3", "Latte $4.50 / Oat +$0.80", False, 585),
        ]
        for name, txt, hit, dy in docs:
            hi = hit and t > 0.28
            rbox(draw, (112, dy, 558, dy + 115), fill=(19, 78, 74) if hi else (15, 23, 42), outline=C_GREEN if hi else BORDER_DARK, width=4 if hi else 2, radius=12)
            draw.text((132, dy + 16), name, font=F_CAP_B, fill=C_GREEN if hi else C_CYAN)
            draw.text((132, dy + 54), txt, font=F_CAP, fill=INK_LIGHT)

        # Flying retrieved chunk into Context Window (middle)
        flow_arrow(draw, 595, 495, 735, 495, C_GREEN, width=6, progress=clamp((t - 0.2) * 2.5), pulse_phase=gt * 1.4)
        rbox(draw, (740, 220, 1275, 770), fill=(30, 27, 75), outline=C_VIOLET, width=4, radius=20, shadow=True)
        pill(draw, 772, 250, "2. INJECTED INTO CONTEXT", bg=C_VIOLET)
        rbox(draw, (772, 330, 1242, 460), fill=(15, 23, 42), outline=C_BLUE, width=2, radius=12)
        draw.text((792, 355), "Question:\nWhat is our refund window?", font=F_CAP_B, fill=INK_LIGHT)
        if t > 0.38:
            pop = ease_out_back(clamp((t - 0.38) * 3.0))
            rbox(draw, (772, 490, 1242, 490 + int(225 * pop)), fill=(20, 83, 45), outline=C_GREEN, width=3, radius=12)
            if pop > 0.55:
                draw.text((792, 515), "Retrieved Fact [Policy.pdf]:\n\"Full 14-day refund window\"", font=F_BODY_B, fill=(220, 252, 231))

        # Right: Grounded cited answer
        flow_arrow(draw, 1280, 495, 1405, 495, C_GREEN, width=6, progress=clamp((t - 0.55) * 2.8), pulse_phase=gt)
        rbox(draw, (1410, 260, 1845, 730), fill=(17, 42, 39), outline=C_GREEN, width=4, radius=20, shadow=True)
        pill(draw, 1442, 294, "3. GROUNDED OUTPUT", bg=C_GREEN, fg=INK_DARK)
        if t > 0.62:
            draw.text((1442, 385), "\"Refunds are\nvalid for 14 days.\"", font=F_H3, fill=INK_LIGHT)
            pill(draw, 1442, 535, "Source: Policy.pdf #2", bg=C_BLUE)

    return VideoStoryboardSpec(
        slug="ai_rag_systems",
        video_id="vid_ai_rag_systems",
        lesson_id="lesson_hallucination",
        academy_id="ai",
        title_en="What Is RAG? Live Document Retrieval Stopping Hallucinations",
        title_vi="RAG là gì? Truy xuất Tài liệu Thật để Chống Ảo giác",
        references=["Retrieval-Augmented Generation Pattern"],
        scenes=[
            SceneSpec(
                id="s1_hallucination",
                title_en="Without RAG: Guessing",
                title_vi="Không có RAG: AI Tự Đoán Mò",
                learning_purpose_en="Show why isolated LLMs fabricate private business facts.",
                camera_style="Zoom in onto Hallucination warning",
                key_concepts=["HALLUCINATION", "MODEL"],
                narration_en="When an AI model lacks your private documents, it often invents a confident wrong answer called a hallucination.",
                subtitle_vi="Khi mô hình thiếu tài liệu nội bộ của bạn, nó dễ tự bịa ra câu trả lời sai gọi là ảo giác.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 460, 1.0), CameraKeyframe(0.8, 1340, 460, 1.26)],
                render=s1_render,
            ),
            SceneSpec(
                id="s2_live_rag",
                title_en="Retrieving Real Chunks Into Context",
                title_vi="Truy xuất Đúng Mảnh Tài liệu vào Context",
                learning_purpose_en="Trace query -> Policy.pdf Chunk #2 retrieval -> context injection -> cited answer.",
                camera_style="Pan left-to-right following retrieved document chunk into context & final cited answer",
                key_concepts=["RAG", "RETRIEVAL", "CONTEXT", "OUTPUT"],
                narration_en="With RAG, the system searches real files, injects the matching chunk into context, and generates an accurate cited answer.",
                subtitle_vi="Với RAG, hệ thống tìm đúng file thật, nạp đoạn khớp vào ngữ cảnh và tạo câu trả lời chính xác có trích dẫn.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 450, 490, 1.25), CameraKeyframe(0.55, 980, 490, 1.22), CameraKeyframe(1.0, 1480, 490, 1.18)],
                render=s2_render,
            ),
            SceneSpec(
                id="s3_cited_trust",
                title_en="Why Cited Retrieval Matters",
                title_vi="Vì sao Trích dẫn Nguồn Tạo Độ tin cậy",
                learning_purpose_en="Highlight exact source citation badge protecting customers from fabricated answers.",
                camera_style="Close-up on Grounded Output & Source Badge -> pull back",
                key_concepts=["RAG", "RETRIEVAL", "OUTPUT"],
                narration_en="Ground your AI in real knowledge chunks and you replace guesswork with trustworthy, source-backed responses.",
                subtitle_vi="Gắn AI vào tài liệu kiến thức thật sẽ thay thế sự đoán mò bằng phản hồi tin cậy có trích nguồn.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 1520, 490, 1.3), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=lambda im, dr, t, gt, fn=s2_render: fn(im, dr, 0.78 + 0.22 * t, gt),
            ),
        ],
    )


# ===========================================================================
# 8. WHAT IS CODE? (tech_what_is_code) — Phase 4.2 Showcase!
# ===========================================================================


def _build_what_is_code() -> VideoStoryboardSpec:
    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=False, accent=C_BLUE)
        scene_badge(draw, "PHASE 4.2 • CODE IN ACTION", "Code Connects Directly to What Users Click", dark=False, accent=C_BLUE)

        # Mini Coffee App UI on left/center
        rbox(draw, (140, 195, 860, 795), fill=CARD_LIGHT, outline=BORDER_LIGHT, width=3, radius=24, shadow=True, shadow_col=(200, 194, 182))
        rbox(draw, (140, 195, 860, 265), fill=INK_DARK, radius=24)
        draw.text((185, 212), "Sunrise Coffee App", font=F_BODY_B, fill=INK_LIGHT)

        clicked = t > 0.45
        cart_n = 1 if clicked else 0
        pill(draw, 635, 212, f"Cart: {cart_n}", bg=C_AMBER if clicked else C_TEAL, fg=INK_DARK if clicked else (255, 255, 255))

        draw.text((190, 320), "Iced Oat Latte — $4.50", font=F_H3, fill=INK_DARK)
        btn_y = 435 if not (0.42 < t < 0.52) else 442
        rbox(draw, (190, btn_y, 640, btn_y + 92), fill=C_TEAL, radius=16)
        draw.text((285, btn_y + 24), "Order Coffee", font=F_H3, fill=(255, 255, 255))

        if clicked:
            rbox(draw, (190, 575, 760, 680), fill=(220, 252, 231), outline=C_GREEN, width=3, radius=14)
            draw.text((220, 608), "✓ Added 1 Latte to Cart!", font=F_BODY_B, fill=(22, 101, 52))

        # Split Right: Code Panel zooming in after click
        rbox(draw, (930, 195, 1810, 795), fill=BG_SLATE, outline=C_BLUE, width=4, radius=22, shadow=True, shadow_col=(180, 175, 165))
        pill(draw, 970, 228, "OrderButton.tsx (SOURCE CODE)", bg=C_BLUE)
        code_lines = [
            "function OrderButton() {",
            "  const [cart, setCart] = useState(0);",
            "  return (",
            '    <button color="#14b8a6"',
            "      onClick={() => setCart(cart + 1)}>",
            '      Order Coffee',
            "    </button>",
            "  );",
            "}",
        ]
        for i, ln in enumerate(code_lines):
            cy = 305 + i * 50
            hi = i in (3, 4, 5) and t > 0.55
            if hi:
                rbox(draw, (960, cy - 4, 1775, cy + 40), fill=(30, 58, 138), radius=8)
            draw.text((980, cy), ln, font=F_MONO_B, fill=(147, 197, 253) if hi else INK_LIGHT)

        # Animated cursor clicking button
        cx = lerp(580, 410, clamp(t * 2.5))
        cy_c = lerp(650, 480, clamp(t * 2.5))
        draw_cursor(draw, cx, cy_c, clicking=(0.40 <= t <= 0.58), click_t=(t - 0.40) / 0.18)

    def s2_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=False, accent=C_AMBER)
        scene_badge(draw, "EDIT CODE -> LIVE CHANGE", "Changing One Line Updates the Live App", dark=False, accent=C_AMBER)

        edited = t > 0.40
        # Left: Code editor editing color & label
        rbox(draw, (110, 200, 960, 790), fill=BG_SLATE, outline=C_AMBER if edited else C_BLUE, width=4, radius=22, shadow=True, shadow_col=(180, 175, 165))
        pill(draw, 150, 234, "LIVE CODE EDIT", bg=C_AMBER, fg=INK_DARK)
        l4 = '  <button color="#f59e0b"' if edited else '  <button color="#14b8a6"'
        l6 = '    Order Now! (Hot)' if edited else '    Order Coffee'
        draw.text((150, 325), "return (", font=F_MONO_B, fill=INK_SLATE)
        rbox(draw, (145, 392, 920, 452), fill=(120, 53, 15) if edited else (30, 41, 59), outline=C_AMBER if edited else None, width=2, radius=10)
        draw.text((165, 408), l4, font=F_MONO_B, fill=(253, 230, 138) if edited else C_CYAN)
        draw.text((165, 478), "    onClick={() => addTwo()}", font=F_MONO_B, fill=INK_LIGHT)
        rbox(draw, (145, 534, 920, 594), fill=(120, 53, 15) if edited else (30, 41, 59), outline=C_AMBER if edited else None, width=2, radius=10)
        draw.text((165, 550), l6, font=F_MONO_B, fill=(253, 230, 138) if edited else INK_LIGHT)
        draw.text((150, 622), "  </button>", font=F_MONO_B, fill=INK_SLATE)

        flow_arrow(draw, 975, 495, 1110, 495, C_AMBER if edited else C_TEAL, width=6, progress=clamp(t * 2.5), pulse_phase=gt)

        # Right: App UI morphing live when code updates!
        rbox(draw, (1120, 210, 1820, 780), fill=CARD_LIGHT, outline=C_AMBER if edited else C_TEAL, width=4, radius=24, shadow=True, shadow_col=(190, 184, 172))
        pill(draw, 1160, 245, "UPDATED RUNNING APP" if edited else "BEFORE UPDATE", bg=C_GREEN if edited else C_TEAL, fg=INK_DARK if edited else (255, 255, 255))
        draw.text((1170, 345), "Iced Oat Latte", font=F_H2, fill=INK_DARK)
        b_col = C_AMBER if edited else C_TEAL
        rbox(draw, (1170, 450, 1730, 560), fill=b_col, radius=18)
        draw.text((1240, 482), "Order Now! (Hot)" if edited else "Order Coffee", font=F_H3, fill=INK_DARK if edited else (255, 255, 255))
        if edited:
            draw.text((1175, 620), "✓ Instant UI rebuild from code!", font=F_BODY_B, fill=(22, 101, 52))

    return VideoStoryboardSpec(
        slug="tech_what_is_code",
        video_id="vid_tech_what_is_code",
        lesson_id="lesson_tech_m1_programming",
        academy_id="technical",
        title_en="What Is Code? Connecting Instructions to Live Apps",
        title_vi="Code là gì? Xem Mã lệnh Điều khiển Nút bấm Thực tế",
        references=["MDN Interactive JavaScript & Events"],
        scenes=[
            SceneSpec(
                id="s1_click_to_code",
                title_en="Click Action -> Code Definition",
                title_vi="Từ Cú Click Nút Tới Dòng Code",
                learning_purpose_en="Connect clicking a button in an app to the exact onClick code lines.",
                camera_style="Start on app click -> zoom right into highlighted button handler code",
                key_concepts=["CODE", "BUTTON"],
                narration_en="Code is the written set of instructions behind your interface. Clicking Order Coffee triggers the exact onClick function inside your code.",
                subtitle_vi="Code là tập chỉ dẫn đứng sau giao diện. Cú click nút Order Coffee kích hoạt chính xác hàm onClick trong mã lệnh.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 520, 490, 1.24), CameraKeyframe(0.55, 960, 490, 1.02), CameraKeyframe(1.0, 1360, 490, 1.28)],
                render=s1_render,
            ),
            SceneSpec(
                id="s2_edit_rerun",
                title_en="Change Code -> Watch Result Change",
                title_vi="Sửa Một Dòng Code -> Giao diện Đổi Theo",
                learning_purpose_en="Demonstrate editing label & color in code immediately updating the live application.",
                camera_style="Pan from edited code lines right onto updated orange button",
                key_concepts=["CODE", "BUTTON", "OUTPUT"],
                narration_en="Edit the color and label in code, run the app again, and the live interface updates immediately.",
                subtitle_vi="Sửa màu và nhãn trong code rồi chạy lại ứng dụng, giao diện trực tiếp sẽ biến đổi ngay lập tức.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 560, 490, 1.22), CameraKeyframe(0.65, 1400, 490, 1.24)],
                render=s2_render,
            ),
            SceneSpec(
                id="s3_mental_model",
                title_en="Code Controls Behavior Predictably",
                title_vi="Code Quyết định Hành vi Ứng dụng",
                learning_purpose_en="Summarize how reading small lines of code gives full control over bugs and UI changes.",
                camera_style="Zoom out across code + live running UI",
                key_concepts=["CODE", "BUTTON"],
                narration_en="Once you see how code connects to buttons, reading and fixing software features feels clear and predictable.",
                subtitle_vi="Khi hiểu code liên kết trực tiếp với nút bấm ra sao, việc đọc và sửa tính năng phần mềm trở nên cực kỳ rõ ràng.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 1380, 490, 1.2), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=lambda im, dr, t, gt, fn=s2_render: fn(im, dr, 0.72 + 0.28 * t, gt),
            ),
        ],
    )


# ===========================================================================
# 9. WHAT IS A FILE? (tech_what_is_file) — Phase 4.3 Showcase!
# ===========================================================================


def _build_what_is_file() -> VideoStoryboardSpec:
    def s1_render(img: Image.Image, draw: ImageDraw.ImageDraw, t: float, gt: float) -> None:
        draw_studio_grid_bg(draw, dark=True, accent=C_AMBER)
        scene_badge(draw, "PHASE 4.3 • PROJECT STRUCTURE", "Folders Organize Code, Assets & Config Files", dark=True, accent=C_AMBER)

        # Project Explorer Tree
        rbox(draw, (110, 195, 860, 810), fill=CARD_DARK, outline=C_AMBER, width=4, radius=20, shadow=True)
        pill(draw, 145, 226, "FOLDER: coffee-shop-web/", bg=C_AMBER, fg=INK_DARK)

        items = [
            ("���� src/", "Source Folder", C_BLUE, True, 0.05),
            ("   📄 App.tsx", "CODE (Logic & UI)", C_BLUE, False, 0.14),
            ("📁 assets/", "Media Folder", C_VIOLET, True, 0.24),
            ("   🖼 coffee-cup.png", "ASSET (Image/Audio)", C_VIOLET, False, 0.34),
            ("📁 config/", "Settings Folder", C_TEAL, True, 0.44),
            ("   ⚙ theme.json", "CONFIG (Editable Data)", C_GREEN, False, 0.52),
        ]
        selected_cfg = t > 0.58
        for idx, (label, tag, col, is_dir, at) in enumerate(items):
            if t < at:
                continue
            y = 305 + idx * 80
            is_hi = selected_cfg and idx == 5
            rbox(draw, (145, y, 825, y + 64), fill=(20, 83, 45) if is_hi else (15, 23, 42), outline=C_GREEN if is_hi else BORDER_DARK, width=3 if is_hi else 1, radius=10)
            draw.text((168, y + 15), label, font=F_MONO_B, fill=INK_LIGHT)
            pill(draw, 540, y + 12, tag, bg=col, fg=INK_DARK if col == C_GREEN else (255, 255, 255), font=F_CAP)

        # Right: Opening theme.json & live header changing
        if t > 0.55:
            pop = ease_out_back(clamp((t - 0.55) * 3.0))
            rbox(draw, (930, 195, 1810, 495), fill=CARD_DARK_2, outline=C_GREEN, width=4, radius=18, shadow=True)
            pill(draw, 965, 224, "OPENED FILE: config/theme.json", bg=C_GREEN, fg=INK_DARK)
            brand = '"Sunrise Cafe"' if t > 0.78 else '"Coffee Shop"'
            draw.text((970, 298), '{\n  "brandName": ' + brand + ',\n  "primaryHex": "#0d9488"\n}', font=F_MONO_B, fill=(187, 247, 208))

            rbox(draw, (930, 535, 1810, 805), fill=CARD_LIGHT, outline=C_TEAL, width=4, radius=18, shadow=True)
            pill(draw, 965, 565, "LIVE WEBSITE PREVIEW", bg=C_TEAL, fg=INK_DARK)
            draw.text((965, 650), "Sunrise Cafe — Fresh Roast" if t > 0.78 else "Coffee Shop — Home", font=F_H2, fill=INK_DARK)

        # Cursor clicks theme.json at ~0.55
        draw_cursor(draw, lerp(250, 350, clamp(t * 2)), lerp(340, 725, clamp(t * 2)), clicking=(0.52 <= t <= 0.68), click_t=(t - 0.52) / 0.16)

    return VideoStoryboardSpec(
        slug="tech_what_is_file",
        video_id="vid_tech_what_is_file",
        lesson_id="lesson_tech_m2_web",
        academy_id="technical",
        title_en="What Is a File? Folders, Source Code, Assets & Config",
        title_vi="File là gì? Thư mục, Mã nguồn, Tài nguyên & Cấu hình",
        references=["Web Project Organization & Assets vs Config"],
        scenes=[
            SceneSpec(
                id="s1_folder_tree",
                title_en="Folders, Code, Assets & Config",
                title_vi="Phân biệt Thư mục, Mã nguồn, Tài nguyên & Cấu hình",
                learning_purpose_en="Explore a real coffee-shop project tree identifying each file role.",
                camera_style="Zoom in on project folder explorer",
                key_concepts=["FOLDER", "FILE", "CODE"],
                narration_en="A web project uses folders to stay organized: source folders hold code files, asset folders hold images, and config folders store settings.",
                subtitle_vi="Dự án web dùng thư mục để phân loại: thư mục nguồn chứa code, thư mục asset chứa ảnh và config lưu cấu hình.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 640, 490, 1.15), CameraKeyframe(1.0, 490, 500, 1.28)],
                render=lambda im, dr, t, gt, fn=s1_render: fn(im, dr, 0.50 * t, gt),
            ),
            SceneSpec(
                id="s2_open_config",
                title_en="Opening and Editing theme.json",
                title_vi="Mở và Sửa File Cấu hình Trực tiếp",
                learning_purpose_en="Click theme.json, inspect key-value JSON settings, and rename the brand to Sunrise Cafe.",
                camera_style="Pan right to opened theme.json & live header update",
                key_concepts=["FILE", "CONFIG"],
                narration_en="Open theme dot json and change the brand name to Sunrise Cafe. Notice the website header updates immediately without rewriting app logic.",
                subtitle_vi="Mở theme.json và đổi tên thương hiệu sang Sunrise Cafe. Tiêu đề website cập nhật ngay mà không phải viết lại code logic.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 960, 490, 1.05), CameraKeyframe(0.8, 1360, 480, 1.22)],
                render=lambda im, dr, t, gt, fn=s1_render: fn(im, dr, 0.56 + 0.44 * t, gt),
            ),
            SceneSpec(
                id="s3_clean_separation",
                title_en="Why File Separation Scales",
                title_vi="Tại sao Tách Biệt File Giúp Dự án Bền vững",
                learning_purpose_en="Pull back to show clean separation between logic, assets, and editable config.",
                camera_style="Wide zoom out",
                key_concepts=["CODE", "CONFIG", "FILE"],
                narration_en="Keeping code, assets, and configuration in clean files helps humans and AI Agents update projects without accidental bugs.",
                subtitle_vi="Tách bạch mã nguồn, tài nguyên và cấu hình giúp cả lập trình viên lẫn AI Agent chỉnh sửa an toàn không phát sinh lỗi.",
                placement="bottom",
                cameras=[CameraKeyframe(0.0, 1280, 490, 1.15), CameraKeyframe(1.0, 960, 490, 1.0)],
                render=lambda im, dr, t, gt, fn=s1_render: fn(im, dr, 0.90, gt),
            ),
        ],
    )


AI_TECH_STORYBOARDS: list[VideoStoryboardSpec] = [
    _build_what_is_ai(),
    _build_what_is_model(),
    _build_tokens_context(),
    _build_context_window(),
    _build_prompt_engineering(),
    _build_agents_tools(),
    _build_rag_systems(),
    _build_what_is_code(),
    _build_what_is_file(),
]
