"""
Generate 10 real microlearning MP4 videos (1280x720 H.264/AAC, English neural narration)
plus 20 synchronized WebVTT subtitle tracks (.en.vtt and .vi.vtt) and 6 grounded reference
diagram plates for AI Factory Simulator's Five Practical Skill Academies.
"""

from __future__ import annotations

import asyncio
import math
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Callable

import edge_tts
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT_DIR = Path(__file__).resolve().parent.parent
VIDEOS_DIR = ROOT_DIR / "public" / "academy" / "videos"
PLATES_DIR = ROOT_DIR / "public" / "academy" / "plates"

WIDTH = 1280
HEIGHT = 720
FPS = 18  # Smooth crisp motion graphics at fast build speed & lean package size
VOICE = "en-US-ChristopherNeural"
FFMPEG_EXE = imageio_ffmpeg.get_ffmpeg_exe()

FONT_REG = ImageFont.truetype(r"C:\Windows\Fonts\segoeui.ttf", 24)
FONT_BOLD = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 26)
FONT_TITLE = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 36)
FONT_SMALL = ImageFont.truetype(r"C:\Windows\Fonts\segoeui.ttf", 19)
FONT_SM_BOLD = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 19)
FONT_MONO = ImageFont.truetype(r"C:\Windows\Fonts\consola.ttf", 20)
FONT_MONO_BOLD = ImageFont.truetype(r"C:\Windows\Fonts\consolab.ttf", 20)

BG_WARM = (246, 242, 234)
BG_CARD = (255, 255, 255)
BORDER_SOFT = (212, 206, 194)
INK_DARK = (24, 34, 48)
INK_MUTED = (90, 102, 118)

TEAL = (13, 148, 136)
BLUE = (37, 99, 235)
VIOLET = (124, 58, 237)
AMBER = (217, 119, 6)
INDIGO = (79, 70, 229)
RED = (214, 62, 62)
GREEN = (22, 163, 74)
SLATE_DARK = (30, 41, 59)


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def format_vtt_ts(seconds: float) -> str:
    ms = max(0, int(round(seconds * 1000)))
    hh = ms // 3_600_000
    mm = (ms % 3_600_000) // 60_000
    ss = (ms % 60_000) // 1000
    rem = ms % 1000
    return f"{hh:02d}:{mm:02d}:{ss:02d}.{rem:03d}"


def draw_rounded_box(
    draw: ImageDraw.ImageDraw,
    xy: tuple[float, float, float, float],
    fill: tuple[int, int, int],
    outline: tuple[int, int, int] | None = None,
    width: int = 2,
    radius: int = 12,
) -> None:
    draw.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width)


def draw_arrow(
    draw: ImageDraw.ImageDraw,
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    color: tuple[int, int, int],
    width: int = 4,
    pulse_t: float | None = None,
) -> None:
    draw.line([(x1, y1), (x2, y2)], fill=color, width=width)
    ang = math.atan2(y2 - y1, x2 - x1)
    head = 13
    a1 = ang + math.pi * 0.82
    a2 = ang - math.pi * 0.82
    draw.polygon(
        [
            (x2, y2),
            (x2 + math.cos(a1) * head, y2 + math.sin(a1) * head),
            (x2 + math.cos(a2) * head, y2 + math.sin(a2) * head),
        ],
        fill=color,
    )
    if pulse_t is not None:
        px = x1 + (x2 - x1) * (pulse_t % 1.0)
        py = y1 + (y2 - y1) * (pulse_t % 1.0)
        draw.ellipse((px - 7, py - 7, px + 7, py + 7), fill=color, outline=BG_CARD, width=2)


def draw_chrome(
    img: Image.Image,
    draw: ImageDraw.ImageDraw,
    course_label: str,
    title: str,
    accent: tuple[int, int, int],
    scene_idx: int,
    scene_total: int,
    scene_label: str,
    scene_progress: float,
    total_progress: float,
) -> None:
    # Subtle soft engineering grid
    for gx in range(40, WIDTH, 48):
        draw.line([(gx, 90), (gx, HEIGHT - 40)], fill=(236, 231, 222), width=1)
    for gy in range(96, HEIGHT - 40, 48):
        draw.line([(40, gy), (WIDTH - 40, gy)], fill=(236, 231, 222), width=1)

    # Top bar
    draw.rectangle((0, 0, WIDTH, 86), fill=BG_CARD)
    draw.line([(0, 86), (WIDTH, 86)], fill=BORDER_SOFT, width=2)
    draw.rectangle((0, 0, 12, 86), fill=accent)

    draw_rounded_box(draw, (32, 18, 280, 50), fill=accent, radius=8)
    draw.text((46, 23), course_label, font=FONT_SM_BOLD, fill=BG_CARD)
    draw.text((300, 20), title, font=FONT_BOLD, fill=INK_DARK)

    step_txt = f"STEP {scene_idx + 1}/{scene_total}: {scene_label}"
    draw.text((300, 54), step_txt, font=FONT_SMALL, fill=accent)

    # Bottom progress strip (keeps clear space for video subtitles above/below stage)
    draw.rectangle((0, HEIGHT - 16, WIDTH, HEIGHT), fill=(226, 222, 214))
    bar_w = max(8, int(WIDTH * max(0.0, min(1.0, total_progress))))
    draw.rectangle((0, HEIGHT - 16, bar_w, HEIGHT), fill=accent)

    # Subtle animated indicator dot
    _ = scene_progress


# ===========================================================================
# SCENE VISUAL RENDERERS (PHYSICALLY & LOGICALLY GROUNDED PER CONCEPT)
# ===========================================================================


def render_load_balancer(
    draw: ImageDraw.ImageDraw,
    accent: tuple[int, int, int],
    scene_idx: int,
    t_scene: float,
    t_global: float,
) -> None:
    # Clients -> Load Balancer -> Health Checkers -> Server Racks A (Healthy), B (Healthy), C (Failing!)
    draw_rounded_box(draw, (52, 120, 1228, 650), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=16)
    draw.text((80, 138), "Real Request Distribution & Health-Check Failover", font=FONT_BOLD, fill=INK_DARK)

    # Clients column
    for idx, cy in enumerate([230, 360, 490]):
        draw_rounded_box(draw, (90, cy, 260, cy + 72), fill=(239, 246, 255), outline=BLUE, width=2, radius=10)
        draw.text((112, cy + 14), f"Client #{idx + 1}", font=FONT_SM_BOLD, fill=INK_DARK)
        draw.text((112, cy + 40), "HTTPS Request", font=FONT_SMALL, fill=INK_MUTED)
        draw_arrow(draw, 262, cy + 36, 456, 396, BLUE, width=3, pulse_t=t_global * 0.9 + idx * 0.25)

    # Central Load Balancer hardware block
    draw_rounded_box(draw, (460, 290, 690, 505), fill=SLATE_DARK, outline=TEAL, width=4, radius=14)
    draw.text((488, 314), "LOAD BALANCER", font=FONT_SM_BOLD, fill=(114, 202, 209))
    draw.text((488, 344), "Reverse Proxy (L7)", font=FONT_SMALL, fill=(226, 232, 240))
    draw_rounded_box(draw, (486, 385, 664, 476), fill=(15, 23, 42), outline=(56, 189, 248), width=1, radius=8)
    draw.text((500, 398), "Round-Robin +", font=FONT_SMALL, fill=(248, 250, 252))
    draw.text((500, 424), "/healthz Probe", font=FONT_MONO_BOLD, fill=(74, 222, 128))
    draw.text((500, 448), "Every 2s check", font=FONT_SMALL, fill=(148, 163, 184))

    server_c_down = scene_idx >= 2
    servers = [
        ("Server Rack A", "HEALTHY (200 OK)", GREEN, (236, 253, 245), True, 205),
        ("Server Rack B", "HEALTHY (200 OK)", GREEN, (236, 253, 245), True, 355),
        (
            "Server Rack C",
            "DOWN (Timeout!)" if server_c_down else "HEALTHY (200 OK)",
            RED if server_c_down else GREEN,
            (254, 242, 242) if server_c_down else (236, 253, 245),
            not server_c_down,
            505,
        ),
    ]
    for s_name, s_stat, s_col, s_bg, healthy, sy in servers:
        # Server chassis with horizontal blade slots
        draw_rounded_box(draw, (860, sy, 1185, sy + 115), fill=s_bg, outline=s_col, width=3, radius=12)
        draw_rounded_box(draw, (878, sy + 16, 945, sy + 98), fill=SLATE_DARK, outline=s_col, width=2, radius=6)
        for blade_i in range(3):
            by = sy + 24 + blade_i * 22
            draw.rectangle((886, by, 937, by + 13), fill=(51, 65, 85))
            draw.ellipse((890, by + 3, 897, by + 10), fill=GREEN if healthy else RED)
        draw.text((962, sy + 20), s_name, font=FONT_SM_BOLD, fill=INK_DARK)
        draw.text((962, sy + 50), s_stat, font=FONT_SM_BOLD, fill=s_col)
        draw.text(
            (962, sy + 78),
            "Serving Live Traffic" if healthy else "Removed from Pool",
            font=FONT_SMALL,
            fill=INK_MUTED,
        )
        if healthy:
            draw_arrow(draw, 692, 395, 856, sy + 58, GREEN, width=4, pulse_t=t_global * 1.1)
        else:
            # Crossed failover route
            draw.line([(692, 435), (856, sy + 58)], fill=RED, width=3)
            draw.line([(765, 480), (795, 510)], fill=RED, width=5)
            draw.line([(795, 480), (765, 510)], fill=RED, width=5)

    draw_rounded_box(draw, (90, 588, 690, 632), fill=(241, 245, 249), outline=BORDER_SOFT, width=1, radius=8)
    footer = (
        "Healthy nodes serve requests while failing Server C is automatically bypassed."
        if server_c_down
        else "Load balancer splits incoming requests cleanly across active server blades."
    )
    draw.text((108, 598), footer, font=FONT_SMALL, fill=INK_DARK)


def render_rag_system(
    draw: ImageDraw.ImageDraw,
    accent: tuple[int, int, int],
    scene_idx: int,
    t_scene: float,
    t_global: float,
) -> None:
    draw_rounded_box(draw, (52, 120, 1228, 650), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=16)
    draw.text((80, 138), "Retrieval-Augmented Generation (RAG) Architecture", font=FONT_BOLD, fill=INK_DARK)

    # Phase 1 banner: Offline Indexing
    draw_rounded_box(draw, (82, 195, 1198, 365), fill=(240, 253, 250), outline=TEAL, width=2, radius=12)
    draw.text((102, 206), "PHASE 1 — INGESTION & VECTOR INDEXING", font=FONT_SM_BOLD, fill=TEAL)

    p1_boxes = [
        (104, "1. Raw Docs", "PDF / Specs / Code", INK_DARK),
        (378, "2. Chunking", "Split ~400 tokens", BLUE),
        (652, "3. Embeddings", "Text -> Vector [0.81..]", VIOLET),
        (926, "4. Vector DB", "Indexed Chunks", TEAL),
    ]
    for i, (bx, title, sub, col) in enumerate(p1_boxes):
        active_hi = scene_idx <= 1 and (int(t_global * 1.4) % 4 == i)
        draw_rounded_box(
            draw,
            (bx, 245, bx + 224, 342),
            fill=BG_CARD,
            outline=col,
            width=4 if active_hi else 2,
            radius=10,
        )
        draw.text((bx + 16, 260), title, font=FONT_SM_BOLD, fill=col)
        draw.text((bx + 16, 294), sub, font=FONT_SMALL, fill=INK_MUTED)
        if i < 3:
            draw_arrow(draw, bx + 226, 294, bx + 270, 294, col, width=3, pulse_t=t_global)

    # Phase 2 banner: Online Retrieval & Grounded Generation
    draw_rounded_box(draw, (82, 392, 1198, 622), fill=(238, 242, 255), outline=INDIGO, width=2, radius=12)
    draw.text((102, 404), "PHASE 2 — RUNTIME QUERY, RETRIEVAL & GROUNDED ANSWER", font=FONT_SM_BOLD, fill=INDIGO)

    p2_boxes = [
        (104, "User Question", '"What is API cap?"', INK_DARK),
        (378, "Similarity Search", "Top-K matching chunks", TEAL),
        (652, "Augmented Prompt", "Question + Facts only", AMBER),
        (926, "Grounded Output", "Cited, Low Hallucination", GREEN),
    ]
    for i, (bx, title, sub, col) in enumerate(p2_boxes):
        active_hi = scene_idx >= 1 and (int(t_global * 1.4) % 4 == i)
        draw_rounded_box(
            draw,
            (bx, 452, bx + 224, 578),
            fill=BG_CARD,
            outline=col,
            width=4 if active_hi else 2,
            radius=10,
        )
        draw.text((bx + 14, 472), title, font=FONT_SM_BOLD, fill=col)
        draw.text((bx + 14, 510), sub, font=FONT_SMALL, fill=INK_MUTED)
        if i < 3:
            draw_arrow(draw, bx + 226, 515, bx + 270, 515, col, width=3, pulse_t=t_global + 0.3)

    # Vertical arrow showing Vector DB feeding Top-K retrieval
    draw_arrow(draw, 1038, 344, 490, 448, TEAL, width=3, pulse_t=t_global * 0.8)


def render_tokens_context(
    draw: ImageDraw.ImageDraw,
    accent: tuple[int, int, int],
    scene_idx: int,
    t_scene: float,
    t_global: float,
) -> None:
    draw_rounded_box(draw, (52, 120, 1228, 650), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=16)
    draw.text((80, 138), "How LLMs Split Sentences into Tokens & Context Limits", font=FONT_BOLD, fill=INK_DARK)

    # Sample sentence -> token blocks
    draw.text((82, 195), 'Input Text:  "AI Factory builds apps faster!"', font=FONT_BOLD, fill=SLATE_DARK)
    tokens = [
        ("AI", (224, 242, 254), BLUE),
        (" Fact", (237, 233, 254), VIOLET),
        ("ory", (237, 233, 254), VIOLET),
        (" builds", (220, 252, 231), GREEN),
        (" apps", (254, 243, 199), AMBER),
        (" faster", (224, 242, 254), BLUE),
        ("!", (241, 245, 249), INK_DARK),
    ]
    reveal_n = len(tokens) if scene_idx >= 1 else max(2, int((t_scene * 3.5) % (len(tokens) + 1)))
    tx = 82
    for idx, (tok_s, bg_c, bd_c) in enumerate(tokens):
        w = max(62, len(tok_s) * 18 + 26)
        if idx < reveal_n:
            draw_rounded_box(draw, (tx, 245, tx + w, 308), fill=bg_c, outline=bd_c, width=3, radius=9)
            draw.text((tx + 12, 263), tok_s, font=FONT_MONO_BOLD, fill=INK_DARK)
        tx += w + 12

    # Context window meter (Input + Cached subset + Output)
    draw_rounded_box(draw, (82, 345, 1198, 610), fill=(248, 250, 252), outline=BORDER_SOFT, width=2, radius=14)
    draw.text((106, 362), "Context Window Capacity (Example: 128K Tokens)", font=FONT_SM_BOLD, fill=INK_DARK)

    bar_x, bar_y, bar_w = 106, 410, 1060
    draw_rounded_box(draw, (bar_x, bar_y, bar_x + bar_w, bar_y + 56), fill=(226, 232, 240), outline=SLATE_DARK, width=2, radius=10)
    # Cached input (subset inside input), std input, output
    cached_w = 240
    input_w = 460
    bloat_w = 140 if scene_idx >= 2 else 290
    out_w = 160
    draw.rectangle((bar_x + 4, bar_y + 4, bar_x + cached_w, bar_y + 52), fill=TEAL)
    draw.rectangle((bar_x + cached_w, bar_y + 4, bar_x + cached_w + input_w - cached_w, bar_y + 52), fill=BLUE)
    draw.rectangle((bar_x + input_w, bar_y + 4, bar_x + input_w + bloat_w, bar_y + 52), fill=GREEN if scene_idx >= 2 else RED)
    draw.rectangle((bar_x + input_w + bloat_w, bar_y + 4, bar_x + input_w + bloat_w + out_w, bar_y + 52), fill=AMBER)

    draw.text((bar_x, 486), "TEAL = Cached Input (inside Input, lower USD cost)", font=FONT_SMALL, fill=TEAL)
    draw.text((bar_x, 514), "BLUE = Standard Input Tokens (Prompt + Codebase)", font=FONT_SMALL, fill=BLUE)
    draw.text(
        (bar_x, 542),
        "GREEN = Focused File Selection Saves Tokens!"
        if scene_idx >= 2
        else "RED = Bloated Raw Logs Wasting Context & Quota!",
        font=FONT_SM_BOLD,
        fill=GREEN if scene_idx >= 2 else RED,
    )
    draw.text((bar_x, 572), "AMBER = Generated Output Tokens (higher $/1M rate)", font=FONT_SMALL, fill=AMBER)


def render_agent_tools(
    draw: ImageDraw.ImageDraw,
    accent: tuple[int, int, int],
    scene_idx: int,
    t_scene: float,
    t_global: float,
) -> None:
    draw_rounded_box(draw, (52, 120, 1228, 650), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=16)
    draw.text((80, 138), "AI Agent Execution Loop: Goal -> Tool Call -> Verify -> Output", font=FONT_BOLD, fill=INK_DARK)

    steps = [
        (88, 225, "1. Goal", "Task from User", BLUE),
        (365, 225, "2. Reason", "Plan + Pick Tool", VIOLET),
        (642, 225, "3. Tool Run", "Code / Search / DB", TEAL),
        (920, 225, "4. Verify", "Check & Guardrail", GREEN),
    ]
    active_i = int((t_global * 1.1) % 4)
    for i, (sx, sy, st, sub, col) in enumerate(steps):
        draw_rounded_box(
            draw,
            (sx, sy, sx + 225, sy + 125),
            fill=(248, 250, 252),
            outline=col,
            width=4 if i == active_i else 2,
            radius=12,
        )
        draw.text((sx + 18, sy + 20), st, font=FONT_BOLD, fill=col)
        draw.text((sx + 18, sy + 64), sub, font=FONT_SMALL, fill=INK_DARK)
        if i < 3:
            draw_arrow(draw, sx + 228, sy + 62, sx + 274, sy + 62, col, width=3, pulse_t=t_global)

    # Tool Shelf & Scoped Permissions panel
    tools = [
        ("Code Terminal", "Read/Write workspace files", BLUE, True),
        ("Browser / Search", "Lookup official docs only", TEAL, True),
        ("QA Test Runner", "Verify builds before ship", GREEN, True),
        ("Raw Billing Delete", "BLOCKED by Guardrail", RED, False),
    ]
    for i, (tn, td, col, allowed) in enumerate(tools):
        bx = 88 + i * 280
        draw_rounded_box(
            draw,
            (bx, 418, bx + 255, 575),
            fill=(254, 242, 242) if not allowed else (240, 253, 250),
            outline=col,
            width=2,
            radius=12,
        )
        draw.text((bx + 16, 438), tn, font=FONT_SM_BOLD, fill=col)
        draw.text((bx + 16, 475), td, font=FONT_SMALL, fill=INK_DARK)
        badge = "ALLOWED" if allowed else "BLOCKED"
        draw_rounded_box(draw, (bx + 16, 520, bx + 130, 554), fill=col, radius=7)
        draw.text((bx + 28, 526), badge, font=FONT_SM_BOLD, fill=BG_CARD)


def render_ui_hierarchy(
    draw: ImageDraw.ImageDraw,
    accent: tuple[int, int, int],
    scene_idx: int,
    t_scene: float,
    t_global: float,
) -> None:
    draw_rounded_box(draw, (52, 120, 1228, 650), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=16)
    draw.text((80, 138), "Side-by-Side UI Comparison: Cluttered vs Clear Hierarchy", font=FONT_BOLD, fill=INK_DARK)

    # Left: Cluttered Bad UI
    draw_rounded_box(draw, (84, 195, 610, 610), fill=(254, 242, 242), outline=RED, width=3, radius=14)
    draw.text((108, 212), "BEFORE — Competing CTAs & Equal Text", font=FONT_SM_BOLD, fill=RED)
    for row in range(4):
        ry = 262 + row * 78
        draw_rounded_box(draw, (112, ry, 580, ry + 56), fill=BG_CARD, outline=(203, 213, 225), width=2, radius=8)
        draw.text((126, ry + 15), "Metric Data 16px  |  Action", font=FONT_SMALL, fill=INK_MUTED)
        draw_rounded_box(draw, (430, ry + 10, 566, ry + 46), fill=RED, radius=6)
        draw.text((456, ry + 17), "CLICK NOW", font=FONT_SM_BOLD, fill=BG_CARD)

    # Right: Clean Visual Hierarchy
    draw_rounded_box(draw, (650, 195, 1196, 610), fill=(245, 243, 255), outline=VIOLET, width=3, radius=14)
    draw.text((674, 212), "AFTER — Clear Focal KPI + 1 Primary CTA", font=FONT_SM_BOLD, fill=VIOLET)
    # Hero KPI block
    draw_rounded_box(draw, (678, 260, 1168, 388), fill=BG_CARD, outline=VIOLET, width=2, radius=12)
    draw.text((702, 276), "MONTHLY NET PROFIT", font=FONT_SMALL, fill=INK_MUTED)
    draw.text((702, 306), "$4,820 (+18%)", font=FONT_TITLE, fill=GREEN)
    # Single Primary CTA
    draw_rounded_box(draw, (678, 412, 920, 466), fill=VIOLET, radius=10)
    draw.text((712, 427), "Launch Campaign", font=FONT_SM_BOLD, fill=BG_CARD)
    draw_rounded_box(draw, (938, 412, 1168, 466), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=10)
    draw.text((985, 427), "View Details", font=FONT_SM_BOLD, fill=INK_DARK)
    draw.text((682, 505), "1. Hero focal point  2. Scannable spacing  3. 1 CTA", font=FONT_SMALL, fill=INK_DARK)


def render_responsive_a11y(
    draw: ImageDraw.ImageDraw,
    accent: tuple[int, int, int],
    scene_idx: int,
    t_scene: float,
    t_global: float,
) -> None:
    draw_rounded_box(draw, (52, 120, 1228, 650), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=16)
    draw.text((80, 138), "Responsive Breakpoints, 44px Touch Targets & WCAG Contrast", font=FONT_BOLD, fill=INK_DARK)

    # Desktop 1280px Frame
    draw_rounded_box(draw, (86, 198, 720, 565), fill=(248, 250, 252), outline=VIOLET, width=2, radius=12)
    draw.text((108, 212), "Desktop 1280px (Single-Row Grid)", font=FONT_SM_BOLD, fill=VIOLET)
    for col in range(3):
        cx = 108 + col * 196
        draw_rounded_box(draw, (cx, 256, cx + 180, 410), fill=BG_CARD, outline=TEAL, width=2, radius=10)
        draw.text((cx + 18, 276), f"Card #{col + 1}", font=FONT_SM_BOLD, fill=INK_DARK)
        draw.text((cx + 18, 310), "Readable 16px+", font=FONT_SMALL, fill=INK_MUTED)
    # WCAG contrast check comparison
    draw_rounded_box(draw, (108, 438, 400, 540), fill=(254, 242, 242), outline=RED, width=2, radius=8)
    draw.text((124, 452), "Contrast 1.6:1 (FAIL)", font=FONT_SM_BOLD, fill=RED)
    draw.text((124, 488), "Faint unreadable gray", font=FONT_SMALL, fill=(195, 198, 204))
    draw_rounded_box(draw, (416, 438, 700, 540), fill=(236, 253, 245), outline=GREEN, width=2, radius=8)
    draw.text((432, 452), "Contrast 8.2:1 (WCAG AA)", font=FONT_SM_BOLD, fill=GREEN)
    draw.text((432, 488), "Crisp dark ink on light bg", font=FONT_SMALL, fill=INK_DARK)

    # Mobile 390px Frame
    draw_rounded_box(draw, (790, 198, 1140, 610), fill=SLATE_DARK, outline=VIOLET, width=3, radius=24)
    draw_rounded_box(draw, (812, 232, 1118, 578), fill=BG_CARD, radius=14)
    draw.text((834, 248), "Mobile 390px Stack", font=FONT_SM_BOLD, fill=VIOLET)
    for r in range(3):
        ry = 286 + r * 86
        draw_rounded_box(draw, (834, ry, 1094, ry + 70), fill=(245, 243, 255), outline=VIOLET, width=2, radius=10)
        draw.text((854, ry + 12), f"Touch Target >= 44px", font=FONT_SM_BOLD, fill=INK_DARK)
        draw.text((854, ry + 38), "No horizontal overflow", font=FONT_SMALL, fill=TEAL)


def render_web_api_db_qa(
    draw: ImageDraw.ImageDraw,
    accent: tuple[int, int, int],
    scene_idx: int,
    t_scene: float,
    t_global: float,
) -> None:
    draw_rounded_box(draw, (52, 120, 1228, 650), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=16)
    draw.text((80, 138), "Full-Stack Architecture: Frontend -> REST API -> Database -> QA Lab", font=FONT_BOLD, fill=INK_DARK)

    boxes = [
        (86, "Frontend UI", "Browser / Desktop View", "Buttons & Forms", BLUE),
        (376, "Backend API", "Auth + Validation", "POST /api/orders", TEAL),
        (666, "Database", "Tables + Foreign Keys", "Persistent Rows", INDIGO),
        (956, "QA Test Bench", "Unit + Multi-Device", "Zero Regression Gate", GREEN),
    ]
    for i, (bx, title, s1, s2, col) in enumerate(boxes):
        draw_rounded_box(draw, (bx, 225, bx + 236, 410), fill=(248, 250, 252), outline=col, width=3, radius=12)
        draw.text((bx + 18, 245), title, font=FONT_BOLD, fill=col)
        draw.text((bx + 18, 295), s1, font=FONT_SMALL, fill=INK_DARK)
        draw.text((bx + 18, 330), s2, font=FONT_MONO, fill=INK_MUTED)
        if i < 3:
            draw_arrow(draw, bx + 240, 315, bx + 286, 315, col, width=3, pulse_t=t_global)

    # Bottom QA device test bar
    draw_rounded_box(draw, (86, 452, 1192, 600), fill=(236, 253, 245), outline=GREEN, width=2, radius=12)
    draw.text((108, 468), "Automated QA Verification: Reproduce Bug -> Root Cause Fix -> Regression Suite", font=FONT_SM_BOLD, fill=GREEN)
    for i, (dev, stat) in enumerate([("Desktop 1366px: PASS", GREEN), ("Mobile 390px: PASS", GREEN), ("API Schema Auth: PASS", GREEN), ("Offline Pack: PASS", GREEN)]):
        dx = 108 + i * 268
        draw_rounded_box(draw, (dx, 514, dx + 250, 574), fill=BG_CARD, outline=stat, width=2, radius=8)
        draw.text((dx + 16, 533), dev, font=FONT_SM_BOLD, fill=stat)


def render_product_mvp(
    draw: ImageDraw.ImageDraw,
    accent: tuple[int, int, int],
    scene_idx: int,
    t_scene: float,
    t_global: float,
) -> None:
    draw_rounded_box(draw, (52, 120, 1228, 650), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=16)
    draw.text((80, 138), "Product Discovery, Acceptance Criteria & Lean MVP Prioritization", font=FONT_BOLD, fill=INK_DARK)

    # Left: Bloated v1 trap vs Lean MVP
    draw_rounded_box(draw, (86, 200, 610, 608), fill=(240, 253, 250), outline=TEAL, width=3, radius=14)
    draw.text((108, 218), "V1.0 MUST-HAVE MVP (2-Week Quota)", font=FONT_SM_BOLD, fill=TEAL)
    mvp_items = [
        ("Core Problem Solve", "Fast expense input & totals", GREEN),
        ("Testable Criteria", "Export CSV + Empty guard", GREEN),
        ("Analytics Hook", "Track Activation & Retention", TEAL),
    ]
    for i, (t1, t2, c) in enumerate(mvp_items):
        y = 266 + i * 96
        draw_rounded_box(draw, (112, y, 582, y + 76), fill=BG_CARD, outline=c, width=2, radius=10)
        draw.text((130, y + 12), f"[SHIP V1] {t1}", font=FONT_SM_BOLD, fill=c)
        draw.text((130, y + 40), t2, font=FONT_SMALL, fill=INK_MUTED)

    # Right: Deferred v2 bloat
    draw_rounded_box(draw, (650, 200, 1192, 608), fill=(255, 251, 235), outline=AMBER, width=2, radius=14)
    draw.text((674, 218), "DEFER TO V1.1 / V2.0 (Prevent Scope Bloat)", font=FONT_SM_BOLD, fill=AMBER)
    defer_items = [
        ("3D Animated Avatars", "Zero core pain relief"),
        ("Public Social Feed", "Adds maintenance & bugs"),
        ("Unrequested Themes", "Validate PMF first!"),
    ]
    for i, (t1, t2) in enumerate(defer_items):
        y = 266 + i * 96
        draw_rounded_box(draw, (674, y, 1166, y + 76), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=10)
        draw.text((692, y + 12), f"[BACKLOG] {t1}", font=FONT_SM_BOLD, fill=INK_MUTED)
        draw.text((692, y + 40), t2, font=FONT_SMALL, fill=RED)


def render_unit_economics(
    draw: ImageDraw.ImageDraw,
    accent: tuple[int, int, int],
    scene_idx: int,
    t_scene: float,
    t_global: float,
) -> None:
    draw_rounded_box(draw, (52, 120, 1228, 650), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=16)
    draw.text((80, 138), "Business Funnel, LTV:CAC Ratio & Break-Even Cash Flow", font=FONT_BOLD, fill=INK_DARK)

    # Left: Funnel steps
    funnel = [
        ("1,000 Visitors", 480, BLUE),
        ("420 Activated (42%)", 380, TEAL),
        ("65 Paying ($30/mo)", 270, GREEN),
    ]
    for i, (lbl, fw, col) in enumerate(funnel):
        fy = 210 + i * 95
        draw_rounded_box(draw, (96, fy, 96 + fw, fy + 68), fill=col, radius=10)
        draw.text((118, fy + 19), lbl, font=FONT_BOLD, fill=BG_CARD)

    # Bottom LTV vs CAC callout
    draw_rounded_box(draw, (96, 510, 576, 608), fill=(255, 251, 235), outline=AMBER, width=2, radius=10)
    draw.text((116, 524), "Healthy SaaS Benchmark: LTV : CAC >= 3 : 1", font=FONT_SM_BOLD, fill=AMBER)
    draw.text((116, 558), "LTV = $240  |  Max Target CAC <= $80", font=FONT_MONO_BOLD, fill=INK_DARK)

    # Right: Break-Even Curve bars (Month 1..6)
    draw_rounded_box(draw, (640, 200, 1190, 608), fill=(248, 250, 252), outline=BORDER_SOFT, width=2, radius=12)
    draw.text((666, 218), "Break-Even Payback ($1,200 Build Cost)", font=FONT_SM_BOLD, fill=INK_DARK)
    draw.text((666, 248), "Net Profit = +$300/month  ->  Break-Even = Month 4", font=FONT_SMALL, fill=TEAL)
    zero_y = 430
    draw.line([(666, zero_y), (1166, zero_y)], fill=SLATE_DARK, width=2)
    vals = [-900, -600, -300, 0, 300, 600]
    for idx, v in enumerate(vals):
        bx = 682 + idx * 78
        bh = abs(v) * 0.14
        if v < 0:
            draw.rectangle((bx, zero_y, bx + 46, zero_y + bh), fill=RED)
        elif v > 0:
            draw.rectangle((bx, zero_y - bh, bx + 46, zero_y), fill=GREEN)
        else:
            draw.ellipse((bx + 12, zero_y - 11, bx + 34, zero_y + 11), fill=AMBER)
        draw.text((bx + 8, 565), f"M{idx + 1}", font=FONT_MONO_BOLD, fill=INK_DARK)


def render_prompt_engineering(
    draw: ImageDraw.ImageDraw,
    accent: tuple[int, int, int],
    scene_idx: int,
    t_scene: float,
    t_global: float,
) -> None:
    draw_rounded_box(draw, (52, 120, 1228, 650), fill=BG_CARD, outline=BORDER_SOFT, width=2, radius=16)
    draw.text((80, 138), "Prompt Engineering: Instruction Hierarchy & Structured Output", font=FONT_BOLD, fill=INK_DARK)

    layers = [
        ("1. SYSTEM / DEVELOPER RULES (Highest Authority)", "Role, Safety Guardrails & JSON Schema", INDIGO),
        ("2. GROUNDED CONTEXT & CONSTRAINTS", "Exact Target Files, Budget & Acceptance Tests", BLUE),
        ("3. FEW-SHOT EXAMPLES + VERIFICATION", "Show 1 Clean Input/Output Example", TEAL),
    ]
    for i, (lt, ls, col) in enumerate(layers):
        y = 210 + i * 118
        draw_rounded_box(draw, (90, y, 710, y + 96), fill=(238, 242, 255), outline=col, width=3, radius=12)
        draw.text((112, y + 16), lt, font=FONT_SM_BOLD, fill=col)
        draw.text((112, y + 50), ls, font=FONT_SMALL, fill=INK_DARK)
        draw_arrow(draw, 714, y + 48, 822, 375, col, width=3, pulse_t=t_global + i * 0.25)

    draw_rounded_box(draw, (826, 225, 1186, 540), fill=SLATE_DARK, outline=GREEN, width=3, radius=14)
    draw.text((852, 248), "VALIDATED JSON OUTPUT", font=FONT_SM_BOLD, fill=GREEN)
    json_lines = [
        "{",
        '  "stage": "qa_passed",',
        '  "criticalBugs": 0,',
        '  "reworkPct": "-32%",',
        '  "readyToShip": true',
        "}",
    ]
    for i, jl in enumerate(json_lines):
        draw.text((854, 302 + i * 34), jl, font=FONT_MONO_BOLD, fill=(226, 232, 240))


RENDERERS: dict[str, Callable[[ImageDraw.ImageDraw, tuple[int, int, int], int, float, float], None]] = {
    "load_balancer": render_load_balancer,
    "rag_system": render_rag_system,
    "tokens_context": render_tokens_context,
    "agent_tools": render_agent_tools,
    "ui_hierarchy": render_ui_hierarchy,
    "responsive_a11y": render_responsive_a11y,
    "web_api_db_qa": render_web_api_db_qa,
    "product_mvp": render_product_mvp,
    "unit_economics": render_unit_economics,
    "prompt_engineering": render_prompt_engineering,
}

VIDEO_SPECS = [
    {
        "slug": "design_ui_hierarchy",
        "course": "DESIGN SKILLS",
        "title": "Visual Hierarchy, Contrast & Fixing Cluttered UIs",
        "accent": VIOLET,
        "renderer": "ui_hierarchy",
        "scenes": [
            (
                "Problem: Visual Noise",
                "When every metric has the exact same font size and every button screams in bright color, users hesitate and make mistakes.",
                "Khi mọi chỉ số đều cùng cỡ chữ và nút nào cũng rực màu như nhau, người dùng sẽ bị rối mắt và dễ bấm nhầm.",
            ),
            (
                "Solution: Focal Hierarchy",
                "Visual hierarchy uses scale, contrast, whitespace, and a single primary action button so users read key numbers in two seconds.",
                "Phân cấp thị giác dùng kích thước, tương phản, khoảng trắng và đúng một nút chính để mắt đọc được số quan trọng ngay.",
            ),
            (
                "Gameplay Application",
                "Spot weak visual layouts during design reviews to lower costly UI rework before shipping your product.",
                "Phát hiện lỗi bố cục sớm trong khâu Design Review giúp giảm mạnh chi phí sửa giao diện khi làm dự án.",
            ),
        ],
    },
    {
        "slug": "design_responsive_a11y",
        "course": "DESIGN SKILLS",
        "title": "Responsive Breakpoints & WCAG Accessibility",
        "accent": VIOLET,
        "renderer": "responsive_a11y",
        "scenes": [
            (
                "Desktop vs Mobile 390px",
                "A clean desktop grid breaks on mobile phones if labels squash into one-letter columns or overflow horizontally.",
                "Bố cục đẹp trên máy tính sẽ vỡ nát trên điện thoại 390px nếu cột bị ép nhỏ hoặc tràn ngang màn hình.",
            ),
            (
                "Touch Targets >= 44px",
                "Responsive breakpoints reflow columns intentionally, keep buttons at least 44 pixels tall, and ensure keyboard focus works.",
                "Responsive Design chủ động xếp lại bố cục theo màn hình, giữ nút chạm tối thiểu 44px và hỗ trợ phím Tab.",
            ),
            (
                "WCAG Contrast >= 4.5:1",
                "High text contrast and icon paired badges prevent accessibility defects in QA and earn stronger user ratings.",
                "Độ tương phản chữ chuẩn WCAG 4.5:1 và nhãn rõ ràng giúp vượt kiểm thử QA và tăng đánh giá người dùng.",
            ),
        ],
    },
    {
        "slug": "tech_load_balancing",
        "course": "TECHNICAL SKILLS",
        "title": "Load Balancing, Health Checks & Fault Tolerance",
        "accent": BLUE,
        "renderer": "load_balancer",
        "scenes": [
            (
                "Traffic Distribution",
                "Instead of overloading one computer, a load balancer distributes user requests smoothly across multiple backend server instances.",
                "Thay vì dồn tải vào một máy chủ đơn, Load Balancer chia đều lưu lượng từ người dùng tới nhiều máy chủ phía sau.",
            ),
            (
                "Health Check Probes",
                "Every few seconds, the load balancer sends lightweight health checks to confirm each server rack is still responding properly.",
                "Định kỳ vài giây, Load Balancer gửi kiểm tra sức khỏe để chắc chắn từng máy chủ vẫn phản hồi ổn định.",
            ),
            (
                "Automatic Failover",
                "When Server C crashes or times out, the health checker immediately takes it out of rotation so live users keep working safely.",
                "Khi máy chủ C gặp sự cố hoặc quá thời gian, hệ thống tự loại nó khỏi vòng chia tải để người dùng không bị gián đoạn.",
            ),
        ],
    },
    {
        "slug": "tech_web_api_db",
        "course": "TECHNICAL SKILLS",
        "title": "Frontend, APIs, Databases & Regression QA Lab",
        "accent": BLUE,
        "renderer": "web_api_db_qa",
        "scenes": [
            (
                "Frontend vs Backend API",
                "The frontend displays interactive buttons in the user browser, while backend APIs enforce security rules and store database records safely.",
                "Frontend hiển thị giao diện trên màn hình, còn Backend API kiểm tra quyền bảo mật và lưu trữ dữ liệu vào Database.",
            ),
            (
                "Never Leak Keys Client-Side",
                "Never embed secret provider API keys in client code. Always route sensitive calls through protected backend endpoints.",
                "Tuyệt đối không nhúng API Secret Key vào mã nguồn trình duyệt; mọi lệnh gọi nhạy cảm phải đi qua Backend.",
            ),
            (
                "Root-Cause & Regression QA",
                "In the QA lab, reproduce the bug, fix the root cause, and run automated checks across desktop and mobile before release.",
                "Tại phòng QA, hãy tái hiện lỗi, sửa tận gốc và chạy kiểm thử hồi quy đa thiết bị để tránh hỏng tính năng cũ.",
            ),
        ],
    },
    {
        "slug": "product_mvp_discovery",
        "course": "PRODUCT SKILLS",
        "title": "Customer Discovery, Acceptance Criteria & MVP Scope",
        "accent": TEAL,
        "renderer": "product_mvp",
        "scenes": [
            (
                "Real User Pain vs Compliments",
                "Good product discovery asks users about real past struggles instead of fishing for polite compliments on hypothetical ideas.",
                "Khám phá sản phẩm hỏi về trải nghiệm khó khăn thật trong quá khứ thay vì xin lời khen xã giao cho ý tưởng.",
            ),
            (
                "Lean MVP Prioritization",
                "Under tight token and time budgets, ship core problem-solving features first and defer flashy distractions to later versions.",
                "Khi hạn mức Token và thời gian có hạn, hãy làm tính năng giải quyết nỗi đau cốt lõi cho v1.0, hoãn rườm rà sang v2.0.",
            ),
            (
                "Testable Acceptance Criteria",
                "Clear acceptance criteria give AI engineering teams exact pass-or-fail targets, cutting ambiguous revisions cleanly.",
                "Acceptance Criteria rõ ràng giúp đội Agent biết chính xác tiêu chí đạt chuẩn, giảm hẳn các vòng sửa qua lại.",
            ),
        ],
    },
    {
        "slug": "business_unit_economics",
        "course": "BUSINESS SKILLS",
        "title": "Funnels, LTV:CAC & Break-Even Cash Flow",
        "accent": AMBER,
        "renderer": "unit_economics",
        "scenes": [
            (
                "Don't Scale a Leaky Funnel",
                "Paying for ads when onboarding churn is 90 percent wastes money. Fix product activation and retention before scaling campaigns.",
                "Đổ tiền quảng cáo khi 90 phần trăm người dùng bỏ đi sẽ làm lỗ nặng. Hãy sửa tỷ lệ kích hoạt và giữ chân trước.",
            ),
            (
                "Break-Even Math",
                "If a product cost twelve hundred dollars to build and nets three hundred dollars per month, break-even arrives in month four.",
                "Nếu chi phí dựng là 1.200 đô và lãi ròng 300 đô mỗi tháng, điểm hòa vốn sẽ đạt được đúng vào tháng thứ tư.",
            ),
            (
                "LTV:CAC >= 3:1",
                "Keep customer acquisition cost below one-third of lifetime value and protect runway reserves before leasing larger offices.",
                "Giữ chi phí thu hút khách CAC thấp hơn một phần ba LTV và giữ quỹ dự phòng trước khi mở rộng mặt bằng lớn.",
            ),
        ],
    },
    {
        "slug": "ai_tokens_context",
        "course": "AI SKILLS",
        "title": "How LLMs Tokenize Text & Context Window Limits",
        "accent": INDIGO,
        "renderer": "tokens_context",
        "scenes": [
            (
                "Text Splits Into Tokens",
                "An AI model does not read sentences word by word like a human. It splits text into smaller chunks called tokens.",
                "Mô hình AI không đọc từng chữ nguyên vẹn như con người mà tách câu thành các mảnh nhỏ gọi là Token.",
            ),
            (
                "Input, Cached & Output Costs",
                "Cached input tokens are already included inside total input tokens at lower cost, while output tokens carry higher rates.",
                "Cached Token nằm bên trong tổng Input Token với giá rẻ hơn, còn Output Token luôn có đơn giá cao hơn.",
            ),
            (
                "Control Context Bloat",
                "Stuffing thousands of noisy log lines into the context window drains your five-hour quota fast without improving code quality.",
                "Nhồi hàng nghìn dòng log rác vào Context Window sẽ đốt cạn hạn mức 5 giờ mà không hề tăng chất lượng code.",
            ),
        ],
    },
    {
        "slug": "ai_prompt_engineering",
        "course": "AI SKILLS",
        "title": "Prompt Hierarchy, Constraints & Structured Output",
        "accent": INDIGO,
        "renderer": "prompt_engineering",
        "scenes": [
            (
                "Instruction Hierarchy",
                "Strong prompts place system rules and role constraints at the top, followed by grounded context and clear output schemas.",
                "Prompt chuẩn đặt quy tắc hệ thống ở ưu tiên cao nhất, tiếp theo là ngữ cảnh chính xác và định dạng đầu ra.",
            ),
            (
                "Constraints Prevent Rework",
                "Giving concrete examples and explicit edge-case constraints eliminates guesswork and lowers multi-agent token waste.",
                "Đưa ví dụ mẫu và ràng buộc trường hợp biên giúp AI hết đoán mò và tiết kiệm đáng kể Token chỉnh sửa.",
            ),
            (
                "Machine-Readable Results",
                "Structured JSON schemas let automated QA benches validate outputs reliably before moving to product handover.",
                "Đầu ra JSON có cấu trúc giúp bước kiểm thử QA tự động xác minh chính xác trước khi bàn giao sản phẩm.",
            ),
        ],
    },
    {
        "slug": "ai_agents_tools",
        "course": "AI SKILLS",
        "title": "AI Agents, Tool Calling & Scoped Guardrails",
        "accent": INDIGO,
        "renderer": "agent_tools",
        "scenes": [
            (
                "Chatting vs Tool-Using Agents",
                "Unlike passive chatbots, an AI Agent plans steps, calls external tools like terminals or search, and inspects real outputs.",
                "Khác với chatbot chỉ trả lời chữ, AI Agent biết lập kế hoạch, gọi công cụ bên ngoài và kiểm tra kết quả thật.",
            ),
            (
                "Scoped Permissions & Guardrails",
                "Every Agent needs least-privilege guardrails so dangerous commands or unapproved spending remain strictly blocked.",
                "Mỗi Agent cần giới hạn quyền tối thiểu để các lệnh rủi ro hoặc chi tiêu vượt mức luôn bị chặn an toàn.",
            ),
            (
                "Human-in-the-Loop Gates",
                "Combining autonomous waves with founder approval checkpoints delivers high software quality without losing control.",
                "Kết hợp đội Agent song song với cổng duyệt của con người giúp đảm bảo chất lượng mà không mất kiểm soát.",
            ),
        ],
    },
    {
        "slug": "ai_rag_systems",
        "course": "AI SKILLS",
        "title": "RAG Pipelines & AI Systems Quota Governance",
        "accent": INDIGO,
        "renderer": "rag_system",
        "scenes": [
            (
                "Grounded Retrieval (RAG)",
                "To avoid hallucinations on private studio docs, RAG indexes chunks into a vector database and retrieves top matches.",
                "Để giảm bịa đặt thông tin trên tài liệu riêng, RAG chia nhỏ văn bản thành vector và truy xuất đúng đoạn khớp.",
            ),
            (
                "Citations & Fresh Knowledge",
                "Because retrieved chunks sit inside the prompt at runtime, models answer with grounded facts without costly retraining.",
                "Đoạn tài liệu truy xuất được đưa thẳng vào prompt giúp AI trả lời có căn cứ mà không phải huấn luyện lại.",
            ),
            (
                "Subscriptions vs API Prepaid",
                "Pair RAG workflows with separate five-hour subscription pools or prepaid pay-as-you-go API budgets for predictable operations.",
                "Kết hợp RAG với hồ hạn mức 5 giờ của gói thuê bao hoặc quỹ nạp trước API Pay-as-you-go để vận hành an toàn.",
            ),
        ],
    },
]


async def synth_scene_audio(text: str, out_mp3: Path) -> float:
    comm = edge_tts.Communicate(text, VOICE, rate="+4%")
    await comm.save(str(out_mp3))
    res = subprocess.run(
        [FFMPEG_EXE, "-i", str(out_mp3)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )
    # Parse Duration: HH:MM:SS.xx from stderr
    for line in res.stderr.splitlines():
        if "Duration:" in line:
            dur_str = line.split("Duration:")[1].split(",")[0].strip()
            parts = dur_str.split(":")
            if len(parts) == 3:
                return float(parts[0]) * 3600 + float(parts[1]) * 60 + float(parts[2])
    return 12.0


def build_plate_images() -> None:
    PLATES_DIR.mkdir(parents=True, exist_ok=True)
    plate_specs = [
        ("load_balancer_datacenter.png", "load_balancer", BLUE),
        ("testing_qa_lab.png", "web_api_db_qa", BLUE),
        ("rag_knowledge_system.png", "rag_system", INDIGO),
        ("ai_agent_tools_desk.png", "agent_tools", INDIGO),
        ("ui_design_studio.png", "ui_hierarchy", VIOLET),
        ("business_startup_boardroom.png", "unit_economics", AMBER),
    ]
    for fname, r_name, accent in plate_specs:
        img = Image.new("RGB", (WIDTH, HEIGHT), BG_WARM)
        draw = ImageDraw.Draw(img)
        draw_chrome(img, draw, "VISUAL REFERENCE", fname.replace(".png", "").replace("_", " ").upper(), accent, 2, 3, "Reference Architecture", 1.0, 1.0)
        RENDERERS[r_name](draw, accent, 2, 2.0, 2.0)
        img.save(PLATES_DIR / fname, format="PNG")
    print(f"Generated {len(plate_specs)} grounded visual plates in {PLATES_DIR}")


async def generate_one_video(spec: dict) -> dict:
    slug = spec["slug"]
    out_mp4 = VIDEOS_DIR / f"{slug}.mp4"
    out_en_vtt = VIDEOS_DIR / f"{slug}.en.vtt"
    out_vi_vtt = VIDEOS_DIR / f"{slug}.vi.vtt"

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        scene_mp3s: list[Path] = []
        scene_durs: list[float] = []
        for idx, (_s_title, en_text, _vi_text) in enumerate(spec["scenes"]):
            mp3_p = tmp / f"s_{idx}.mp3"
            dur = await synth_scene_audio(en_text, mp3_p)
            scene_mp3s.append(mp3_p)
            scene_durs.append(dur + 0.55)  # clean breathing gap between scenes

        total_dur = sum(scene_durs)

        # Build concatenated narration WAV aligned cleanly to each scene start timestamp
        concat_inputs: list[str] = []
        filter_parts: list[str] = []
        cursor = 0.0
        en_cues = ["WEBVTT\n"]
        vi_cues = ["WEBVTT\n"]
        for idx, (s_title, en_text, vi_text) in enumerate(spec["scenes"]):
            d = scene_durs[idx]
            start_s = cursor
            end_s = cursor + d - 0.15
            en_cues.append(f"{idx + 1}\n{format_vtt_ts(start_s)} --> {format_vtt_ts(end_s)}\n{en_text}\n")
            vi_cues.append(f"{idx + 1}\n{format_vtt_ts(start_s)} --> {format_vtt_ts(end_s)}\n{vi_text}\n")

            delay_ms = int(round(start_s * 1000))
            concat_inputs.extend(["-i", str(scene_mp3s[idx])])
            filter_parts.append(f"[{idx}:a]adelay={delay_ms}|{delay_ms}[a{idx}]")
            cursor += d

        mix_inputs = "".join(f"[a{i}]" for i in range(len(spec["scenes"])))
        filter_complex = ";".join(filter_parts) + f";{mix_inputs}amix=inputs={len(spec['scenes'])}:normalize=0,apad[aout]"
        narration_wav = tmp / "narration.wav"
        subprocess.run(
            [
                FFMPEG_EXE,
                "-y",
                *concat_inputs,
                "-filter_complex",
                filter_complex,
                "-map",
                "[aout]",
                "-t",
                f"{total_dur:.2f}",
                "-ar",
                "44100",
                "-ac",
                "1",
                str(narration_wav),
            ],
            check=True,
            capture_output=True,
        )

        # Stream raw RGB24 frames directly into ffmpeg H.264 encoder + mux AAC narration
        total_frames = max(1, int(math.ceil(total_dur * FPS)))
        cmd = [
            FFMPEG_EXE,
            "-y",
            "-f",
            "rawvideo",
            "-vcodec",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            f"{WIDTH}x{HEIGHT}",
            "-r",
            str(FPS),
            "-i",
            "-",
            "-i",
            str(narration_wav),
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "27",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "64k",
            "-movflags",
            "+faststart",
            "-shortest",
            str(out_mp4),
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        assert proc.stdin is not None

        renderer = RENDERERS[spec["renderer"]]
        scene_bounds = []
        acc = 0.0
        for d in scene_durs:
            scene_bounds.append((acc, acc + d))
            acc += d

        for frame_i in range(total_frames):
            t_glob = frame_i / FPS
            s_idx = len(scene_bounds) - 1
            s_t = 0.0
            s_prog = 1.0
            for idx, (st, en) in enumerate(scene_bounds):
                if t_glob < en or idx == len(scene_bounds) - 1:
                    s_idx = idx
                    s_t = max(0.0, t_glob - st)
                    s_prog = min(1.0, s_t / max(0.1, en - st))
                    break

            img = Image.new("RGB", (WIDTH, HEIGHT), BG_WARM)
            draw = ImageDraw.Draw(img)
            draw_chrome(
                img,
                draw,
                spec["course"],
                spec["title"],
                spec["accent"],
                s_idx,
                len(spec["scenes"]),
                spec["scenes"][s_idx][0],
                s_prog,
                t_glob / max(0.1, total_dur),
            )
            renderer(draw, spec["accent"], s_idx, s_t, t_glob)
            proc.stdin.write(np.asarray(img, dtype=np.uint8).tobytes())

        proc.stdin.close()
        stderr = proc.stderr.read().decode("utf-8", errors="ignore") if proc.stderr else ""
        rc = proc.wait()
        if rc != 0:
            raise RuntimeError(f"FFmpeg failed on {slug}: {stderr[-600:]}")

        out_en_vtt.write_text("\n".join(en_cues), encoding="utf-8")
        out_vi_vtt.write_text("\n".join(vi_cues), encoding="utf-8")

    return {
        "slug": slug,
        "durationSec": round(total_dur, 2),
        "bytes": out_mp4.stat().st_size,
    }


async def main() -> None:
    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    build_plate_images()
    results = []
    for spec in VIDEO_SPECS:
        info = await generate_one_video(spec)
        print(f"OK {info['slug']}.mp4 | {info['durationSec']}s | {info['bytes']} bytes")
        results.append(info)
    total_mb = sum(r["bytes"] for r in results) / (1024 * 1024)
    print(f"All {len(results)} MP4 videos + 20 VTT files complete! Total video size: {total_mb:.2f} MB")


if __name__ == "__main__":
    asyncio.run(main())
