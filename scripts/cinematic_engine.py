"""
24fps Virtual-Camera Cinematic Educational Video Engine for AI Factory Simulator.

Pipeline:
1. Synthesizes English narration per scene via Edge-TTS with exact WordBoundary timings.
2. Computes exact frame durations & smooth 0.35s crossfade transitions.
3. Renders high-DPI 1920x1080 world frames with animated objects, UI mockups, cursors,
   code editors, data packets & kinetic typography.
4. Applies continuous virtual camera pan/zoom keyframes (cropped & resampled to 1280x720).
5. Emits H.264/AAC .mp4 (+faststart), synchronized .en.vtt / .vi.vtt, and rich .meta.json
   for real-time word-by-word kinetic subtitles and interactive chapter navigation.
"""

from __future__ import annotations

import asyncio
import json
import math
import re
import subprocess
import sys
import tempfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable

import edge_tts
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT_DIR = Path(__file__).resolve().parent.parent
VIDEOS_DIR = ROOT_DIR / "public" / "academy" / "videos"
STORYBOARDS_OUT = ROOT_DIR / "public" / "academy" / "storyboards.json"

WORLD_W = 1920
WORLD_H = 1080
OUT_W = 1280
OUT_H = 720
FPS = 24
TRANSITION_FRAMES = 8  # ~0.33s smooth crossfade between scenes
VOICE = "en-US-ChristopherNeural"
FFMPEG_EXE = imageio_ffmpeg.get_ffmpeg_exe()

# Crisp Segoe UI / Consolas fonts sized for 1920x1080 world canvas (downsampled to 1280x720)
def _font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(rf"C:\Windows\Fonts\{name}", size)


F_H1 = _font("segoeuib.ttf", 74)
F_H2 = _font("segoeuib.ttf", 52)
F_H3 = _font("segoeuib.ttf", 38)
F_BODY_B = _font("segoeuib.ttf", 30)
F_BODY = _font("segoeui.ttf", 29)
F_CAP_B = _font("segoeuib.ttf", 24)
F_CAP = _font("segoeui.ttf", 24)
F_MONO = _font("consola.ttf", 26)
F_MONO_B = _font("consolab.ttf", 27)
F_MONO_LG = _font("consolab.ttf", 36)

# Brand & Cinema Palette (RGB)
BG_SLATE = (15, 23, 42)
BG_NAVY = (17, 24, 39)
BG_WARM = (246, 242, 234)
BG_LIGHT = (248, 250, 252)
CARD_DARK = (30, 41, 59)
CARD_DARK_2 = (22, 32, 50)
CARD_LIGHT = (255, 255, 255)
INK_DARK = (15, 23, 42)
INK_MUTED = (100, 116, 139)
INK_LIGHT = (241, 245, 249)
INK_SLATE = (148, 163, 184)
BORDER_DARK = (51, 65, 85)
BORDER_LIGHT = (203, 213, 225)

C_BLUE = (59, 130, 246)
C_GREEN = (34, 197, 94)
C_AMBER = (245, 158, 11)
C_VIOLET = (139, 92, 246)
C_TEAL = (20, 184, 166)
C_RED = (239, 68, 68)
C_CYAN = (56, 189, 248)

# Educational keyword semantic highlights (used consistently across EN and VI subtitles)
KEYWORD_TONES: dict[str, str] = {
    # Blue
    "input": "blue",
    "inputs": "blue",
    "request": "blue",
    "requests": "blue",
    "client": "blue",
    "clients": "blue",
    "code": "blue",
    "button": "blue",
    "frontend": "blue",
    "desktop": "blue",
    "funnel": "blue",
    "dau": "blue",
    "câu lệnh": "blue",
    "đầu vào": "blue",
    "yêu cầu": "blue",
    "mã lệnh": "blue",
    "nút bấm": "blue",
    "giao diện": "blue",
    # Green
    "output": "green",
    "outputs": "green",
    "response": "green",
    "healthy": "green",
    "pass": "green",
    "profit": "green",
    "ltv": "green",
    "mvp": "green",
    "clean": "green",
    "kết quả": "green",
    "đầu ra": "green",
    "phản hồi": "green",
    "lợi nhuận": "green",
    "hòa vốn": "green",
    # Amber
    "token": "amber",
    "tokens": "amber",
    "tokenizer": "amber",
    "prompt": "amber",
    "cost": "amber",
    "cac": "amber",
    "file": "amber",
    "files": "amber",
    "folder": "amber",
    "folder": "amber",
    "config": "amber",
    "thư mục": "amber",
    "cấu hình": "amber",
    "chi phí": "amber",
    "tách từ": "amber",
    # Violet
    "context": "violet",
    "window": "violet",
    "memory": "violet",
    "model": "violet",
    "models": "violet",
    "ai": "violet",
    "neural": "violet",
    "rag": "violet",
    "hierarchy": "violet",
    "contrast": "violet",
    "mô hình": "violet",
    "ngữ cảnh": "violet",
    "bộ nhớ": "violet",
    "phân cấp": "violet",
    "tương phản": "violet",
    # Teal
    "api": "teal",
    "apis": "teal",
    "endpoint": "teal",
    "server": "teal",
    "servers": "teal",
    "database": "teal",
    "agent": "teal",
    "agents": "teal",
    "tool": "teal",
    "tools": "teal",
    "balancer": "teal",
    "failover": "teal",
    "retrieval": "teal",
    "chunk": "teal",
    "chunks": "teal",
    "responsive": "teal",
    "ui": "teal",
    "ux": "teal",
    "máy chủ": "teal",
    "cân bằng tải": "teal",
    "cơ sở dữ liệu": "teal",
    "công cụ": "teal",
    "truy xuất": "teal",
    "trải nghiệm": "teal",
    # Red
    "error": "red",
    "crash": "red",
    "crashes": "red",
    "down": "red",
    "hallucination": "red",
    "hallucinations": "red",
    "overloaded": "red",
    "cluttered": "red",
    "sập": "red",
    "ảo giác": "red",
    "lỗi": "red",
    "quá tải": "red",
    "rối": "red",
}


# ===========================================================================
# EASING & VIRTUAL CAMERA HELPERS
# ===========================================================================


def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else hi if v > hi else v


def ease_out_cubic(t: float) -> float:
    t = clamp(t)
    return 1.0 - (1.0 - t) ** 3


def ease_in_out_cubic(t: float) -> float:
    t = clamp(t)
    return 4.0 * t * t * t if t < 0.5 else 1.0 - ((-2.0 * t + 2.0) ** 3) / 2.0


def ease_out_back(t: float) -> float:
    t = clamp(t)
    c1 = 1.70158
    c3 = c1 + 1.0
    return 1.0 + c3 * ((t - 1.0) ** 3) + c1 * ((t - 1.0) ** 2)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * clamp(t)


@dataclass
class CameraKeyframe:
    t_norm: float  # 0.0 -> 1.0 within scene
    cx: float      # World-space focus X (center is 960)
    cy: float      # World-space focus Y (center is 540)
    zoom: float    # 1.0 = full 1920x1080 world, 1.5 = tight closeup


def sample_camera(keyframes: list[CameraKeyframe], t_norm: float) -> tuple[float, float, float]:
    if not keyframes:
        return WORLD_W / 2.0, WORLD_H / 2.0, 1.0
    if len(keyframes) == 1 or t_norm <= keyframes[0].t_norm:
        k = keyframes[0]
        return k.cx, k.cy, k.zoom
    if t_norm >= keyframes[-1].t_norm:
        k = keyframes[-1]
        return k.cx, k.cy, k.zoom
    for i in range(len(keyframes) - 1):
        k0, k1 = keyframes[i], keyframes[i + 1]
        if k0.t_norm <= t_norm <= k1.t_norm:
            span = max(1e-6, k1.t_norm - k0.t_norm)
            u = ease_in_out_cubic((t_norm - k0.t_norm) / span)
            return lerp(k0.cx, k1.cx, u), lerp(k0.cy, k1.cy, u), lerp(k0.zoom, k1.zoom, u)
    k = keyframes[-1]
    return k.cx, k.cy, k.zoom


def apply_virtual_camera(world_img: Image.Image, cx: float, cy: float, zoom: float) -> Image.Image:
    zoom = max(1.0, min(2.6, zoom))
    crop_w = WORLD_W / zoom
    crop_h = WORLD_H / zoom
    x0 = max(0.0, min(WORLD_W - crop_w, cx - crop_w / 2.0))
    y0 = max(0.0, min(WORLD_H - crop_h, cy - crop_h / 2.0))
    cropped = world_img.crop((x0, y0, x0 + crop_w, y0 + crop_h))
    return cropped.resize((OUT_W, OUT_H), Image.Resampling.BILINEAR)


# ===========================================================================
# GRAPHICS PRIMITIVES (WORLD SPACE 1920x1080)
# ===========================================================================


def rbox(
    draw: ImageDraw.ImageDraw,
    xy: tuple[float, float, float, float],
    fill: tuple[int, int, int],
    outline: tuple[int, int, int] | None = None,
    width: int = 2,
    radius: int = 16,
    shadow: bool = False,
    shadow_col: tuple[int, int, int] = (8, 13, 25),
) -> None:
    x1, y1, x2, y2 = xy
    if x2 <= x1 or y2 <= y1:
        return
    if shadow:
        draw.rounded_rectangle((x1 + 6, y1 + 8, x2 + 6, y2 + 8), radius=radius, fill=shadow_col)
    draw.rounded_rectangle((x1, y1, x2, y2), radius=radius, fill=fill, outline=outline, width=width)


def pill(
    draw: ImageDraw.ImageDraw,
    x: float,
    y: float,
    text: str,
    bg: tuple[int, int, int],
    fg: tuple[int, int, int] = (255, 255, 255),
    font: ImageFont.FreeTypeFont = F_CAP_B,
    pad_x: int = 16,
    pad_y: int = 7,
    outline: tuple[int, int, int] | None = None,
) -> float:
    bb = draw.textbbox((0, 0), text, font=font)
    tw = bb[2] - bb[0]
    th = bb[3] - bb[1]
    w = tw + pad_x * 2
    h = th + pad_y * 2
    rbox(draw, (x, y, x + w, y + h), fill=bg, outline=outline, width=2 if outline else 0, radius=int(h // 2))
    draw.text((x + pad_x, y + pad_y - 2), text, font=font, fill=fg)
    return w


def flow_arrow(
    draw: ImageDraw.ImageDraw,
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    color: tuple[int, int, int],
    width: int = 5,
    progress: float = 1.0,
    pulse_phase: float | None = None,
) -> None:
    p = clamp(progress)
    if p <= 0.02:
        return
    ex = x1 + (x2 - x1) * p
    ey = y1 + (y2 - y1) * p
    draw.line([(x1, y1), (ex, ey)], fill=color, width=width)
    if p > 0.25:
        ang = math.atan2(ey - y1, ex - x1)
        head = 18
        draw.polygon(
            [
                (ex, ey),
                (ex + math.cos(ang + 2.55) * head, ey + math.sin(ang + 2.55) * head),
                (ex + math.cos(ang - 2.55) * head, ey + math.sin(ang - 2.55) * head),
            ],
            fill=color,
        )
    if pulse_phase is not None and p > 0.6:
        t = pulse_phase % 1.0
        px = x1 + (ex - x1) * t
        py = y1 + (ey - y1) * t
        draw.ellipse((px - 11, py - 11, px + 11, py + 11), fill=color, outline=(255, 255, 255), width=3)


def draw_cursor(
    draw: ImageDraw.ImageDraw,
    x: float,
    y: float,
    clicking: bool = False,
    click_t: float = 0.0,
) -> None:
    if clicking:
        r = 14 + 28 * ease_out_cubic(click_t)
        draw.ellipse((x - r, y - r, x + r, y + r), outline=C_AMBER, width=4)
    pts = [
        (x, y),
        (x, y + 36),
        (x + 10, y + 27),
        (x + 19, y + 42),
        (x + 25, y + 39),
        (x + 16, y + 24),
        (x + 28, y + 24),
    ]
    draw.polygon([(px + 3, py + 3) for px, py in pts], fill=(10, 15, 28))
    draw.polygon(pts, fill=(255, 255, 255), outline=INK_DARK, width=2)


def draw_studio_grid_bg(draw: ImageDraw.ImageDraw, dark: bool = True, accent: tuple[int, int, int] = C_TEAL) -> None:
    base = BG_SLATE if dark else BG_WARM
    grid_col = (24, 34, 58) if dark else (235, 229, 217)
    draw.rectangle((0, 0, WORLD_W, WORLD_H), fill=base)
    for gx in range(0, WORLD_W, 80):
        draw.line([(gx, 0), (gx, WORLD_H)], fill=grid_col, width=1)
    for gy in range(0, WORLD_H, 80):
        draw.line([(0, gy), (WORLD_W, gy)], fill=grid_col, width=1)
    # Subtle corner glow accent strip
    draw.rectangle((0, 0, WORLD_W, 8), fill=accent)


def scene_badge(draw: ImageDraw.ImageDraw, badge: str, heading: str, dark: bool = True, accent: tuple[int, int, int] = C_CYAN, alpha_t: float = 1.0) -> None:
    dy = int((1.0 - ease_out_cubic(alpha_t)) * -24)
    w = pill(draw, 84, 46 + dy, badge.upper(), bg=accent, fg=INK_DARK if sum(accent) > 460 else (255, 255, 255), font=F_CAP_B)
    col = INK_LIGHT if dark else INK_DARK
    draw.text((84 + w + 24, 46 + dy), heading, font=F_H2, fill=col)


# ===========================================================================
# STORYBOARD DATA MODEL & EDGE-TTS WORD BOUNDARY SYNTHESIS
# ===========================================================================


@dataclass
class SceneSpec:
    id: str
    title_en: str
    title_vi: str
    learning_purpose_en: str
    camera_style: str
    key_concepts: list[str]
    narration_en: str
    subtitle_vi: str
    placement: str  # 'bottom' | 'top' | 'lower-third'
    cameras: list[CameraKeyframe]
    render: Callable[[Image.Image, ImageDraw.ImageDraw, float, float], None]


@dataclass
class VideoStoryboardSpec:
    slug: str
    video_id: str
    lesson_id: str
    academy_id: str
    title_en: str
    title_vi: str
    references: list[str]
    scenes: list[SceneSpec]


def _tone_for_token(word_text: str) -> tuple[str | None, bool]:
    clean = re.sub(r"^[^\w]+|[^\w]+$", "", word_text).lower()
    if clean in KEYWORD_TONES:
        return KEYWORD_TONES[clean], True
    return None, False


def _match_vi_keywords(vi_text: str) -> list[dict[str, Any]]:
    """Tokenize Vietnamese sentence keeping multi-word technical terms grouped & highlighted."""
    raw_tokens = vi_text.split()
    out: list[dict[str, Any]] = []
    # Check known 2-word phrases first, then single words
    i = 0
    while i < len(raw_tokens):
        if i + 1 < len(raw_tokens):
            pair_clean = re.sub(r"[^\w\sÀ-ỹ]", "", f"{raw_tokens[i]} {raw_tokens[i+1]}").lower()
            if pair_clean in KEYWORD_TONES:
                tone = KEYWORD_TONES[pair_clean]
                out.append({"text": raw_tokens[i], "highlight": tone, "isKeyword": True})
                out.append({"text": raw_tokens[i + 1], "highlight": tone, "isKeyword": True})
                i += 2
                continue
        tok = raw_tokens[i]
        tone, is_kw = _tone_for_token(tok)
        entry: dict[str, Any] = {"text": tok}
        if is_kw and tone:
            entry["highlight"] = tone
            entry["isKeyword"] = True
        out.append(entry)
        i += 1
    return out


def _align_vi_words(vi_text: str, start_sec: float, end_sec: float) -> list[dict[str, Any]]:
    tokens = _match_vi_keywords(vi_text)
    if not tokens:
        return []
    total_chars = sum(max(1, len(t["text"])) for t in tokens)
    dur = max(0.2, end_sec - start_sec)
    cursor = start_sec
    aligned: list[dict[str, Any]] = []
    for idx, t in enumerate(tokens):
        weight = max(1, len(t["text"])) / total_chars
        w_dur = dur * weight
        w_end = end_sec if idx == len(tokens) - 1 else min(end_sec, cursor + w_dur)
        aligned.append({
            **t,
            "startSec": round(cursor, 3),
            "endSec": round(max(cursor + 0.05, w_end), 3),
        })
        cursor = w_end
    return aligned


def _split_en_words_into_segments(
    scene_id: str,
    narration_en: str,
    subtitle_vi: str,
    word_events: list[dict[str, Any]],
    scene_start: float,
    scene_end: float,
    placement: str,
) -> list[dict[str, Any]]:
    """Split a scene cleanly into 1-2 dynamic subtitle segments synced to exact Edge-TTS WordBoundary events."""
    scene_dur = max(0.8, scene_end - scene_start)
    # Build weighted fallback if Edge-TTS skipped punctuation
    if not word_events:
        raw_words = narration_en.split()
        total_w = sum(max(1, len(w)) for w in raw_words) or 1
        cur = scene_start
        word_events = []
        for idx, w in enumerate(raw_words):
            wd = (scene_dur - 0.15) * (max(1, len(w)) / total_w)
            word_events.append({
                "text": w,
                "offsetSec": cur - scene_start,
                "durationSec": max(0.08, wd),
            })
            cur += wd

    # Split into up to 2 clauses for readable phrase pacing (~8-12 words per segment)
    en_clauses = [c.strip() for c in re.split(r"(?<=[.;!?])\s+|(?<=,\s)", narration_en) if c.strip()]
    if len(en_clauses) > 2:
        mid = len(en_clauses) // 2
        en_clauses = [" ".join(en_clauses[:mid]), " ".join(en_clauses[mid:])]
    elif not en_clauses:
        en_clauses = [narration_en]

    vi_clauses = [c.strip() for c in re.split(r"(?<=[.;!?])\s+|(?<=,\s)", subtitle_vi) if c.strip()]
    if len(vi_clauses) > 2:
        mid = len(vi_clauses) // 2
        vi_clauses = [" ".join(vi_clauses[:mid]), " ".join(vi_clauses[mid:])]
    elif len(vi_clauses) < len(en_clauses) and len(en_clauses) == 2:
        vi_words = subtitle_vi.split()
        mid_v = max(1, len(vi_words) // 2)
        vi_clauses = [" ".join(vi_words[:mid_v]), " ".join(vi_words[mid_v:])]

    # Partition word_events proportionally to word counts in en_clauses
    counts = [len(c.split()) for c in en_clauses]
    total_ev = len(word_events)
    segments: list[dict[str, Any]] = []
    ev_cursor = 0
    prev_end = scene_start + 0.04

    for seg_i, en_clause in enumerate(en_clauses):
        if seg_i == len(en_clauses) - 1:
            slice_evs = word_events[ev_cursor:]
        else:
            take = max(1, min(total_ev - 1, round(total_ev * (counts[seg_i] / max(1, sum(counts))))))
            slice_evs = word_events[ev_cursor : ev_cursor + take]
            ev_cursor += take

        if not slice_evs:
            continue

        seg_start = max(prev_end, scene_start + slice_evs[0]["offsetSec"])
        last_ev = slice_evs[-1]
        seg_end = min(
            scene_end - 0.05,
            scene_start + last_ev["offsetSec"] + last_ev["durationSec"] + 0.14,
        )
        if seg_end <= seg_start + 0.25:
            seg_end = min(scene_end - 0.03, seg_start + 0.45)

        en_words_typed: list[dict[str, Any]] = []
        for idx_w, ev in enumerate(slice_evs):
            ws = scene_start + ev["offsetSec"]
            we = ws + ev["durationSec"]
            tone, is_kw = _tone_for_token(ev["text"])
            w_obj: dict[str, Any] = {
                "text": ev["text"],
                "startSec": round(max(seg_start, ws), 3),
                "endSec": round(min(seg_end, max(ws + 0.06, we)), 3),
            }
            if is_kw and tone:
                w_obj["highlight"] = tone
                w_obj["isKeyword"] = True
            en_words_typed.append(w_obj)

        vi_clause = vi_clauses[seg_i] if seg_i < len(vi_clauses) else subtitle_vi
        vi_words_typed = _align_vi_words(vi_clause, seg_start, seg_end)

        segments.append({
            "id": f"{scene_id}_seg_{seg_i + 1}",
            "sceneId": scene_id,
            "startSec": round(seg_start, 3),
            "endSec": round(seg_end, 3),
            "placement": placement,
            "en": {"text": en_clause, "words": en_words_typed},
            "vi": {"text": vi_clause, "words": vi_words_typed},
        })
        prev_end = seg_end + 0.02

    return segments


async def _synthesize_scene_tts(
    text: str, mp3_out: Path, retries: int = 3
) -> list[dict[str, Any]]:
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            comm = edge_tts.Communicate(text, VOICE, boundary="WordBoundary")
            word_events: list[dict[str, Any]] = []
            with open(mp3_out, "wb") as f:
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        f.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        word_events.append({
                            "text": str(chunk["text"]),
                            "offsetSec": float(chunk["offset"]) / 10_000_000.0,
                            "durationSec": float(chunk["duration"]) / 10_000_000.0,
                        })
            if mp3_out.exists() and mp3_out.stat().st_size > 1000:
                return word_events
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            await asyncio.sleep(1.0 * (attempt + 1))
    raise RuntimeError(f"Edge-TTS failed after {retries} attempts: {last_err}")


def _probe_audio_duration(audio_path: Path) -> float:
    proc = subprocess.run(
        [FFMPEG_EXE, "-i", str(audio_path)],
        capture_output=True,
        text=True,
        check=False,
    )
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", proc.stderr)
    if not m:
        return 6.0
    hh, mm, ss = int(m.group(1)), int(m.group(2)), float(m.group(3))
    return hh * 3600 + mm * 60 + ss


def format_vtt_ts(seconds: float) -> str:
    ms = max(0, int(round(seconds * 1000)))
    hh = ms // 3_600_000
    mm = (ms % 3_600_000) // 60_000
    ss = (ms % 60_000) // 1000
    rem = ms % 1000
    return f"{hh:02d}:{mm:02d}:{ss:02d}.{rem:03d}"


def build_single_video(spec: VideoStoryboardSpec) -> dict[str, Any]:
    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    mp4_path = VIDEOS_DIR / f"{spec.slug}.mp4"
    meta_path = VIDEOS_DIR / f"{spec.slug}.meta.json"
    en_vtt_path = VIDEOS_DIR / f"{spec.slug}.en.vtt"
    vi_vtt_path = VIDEOS_DIR / f"{spec.slug}.vi.vtt"

    with tempfile.TemporaryDirectory() as tmpdir_str:
        tmpdir = Path(tmpdir_str)

        async def synth_all() -> list[tuple[Path, float, list[dict[str, Any]]]]:
            items: list[tuple[Path, float, list[dict[str, Any]]]] = []
            for idx, sc in enumerate(spec.scenes):
                p = tmpdir / f"scene_{idx}.mp3"
                evs = await _synthesize_scene_tts(sc.narration_en, p)
                # Convert to 48kHz stereo PCM wav padded with clean breathing room
                raw_dur = _probe_audio_duration(p)
                wav_p = tmpdir / f"scene_{idx}.wav"
                pad_dur = round(raw_dur + 0.55, 3)
                subprocess.run(
                    [
                        FFMPEG_EXE, "-y", "-i", str(p),
                        "-ar", "48000", "-ac", "2",
                        "-af", "apad=pad_dur=0.55",
                        str(wav_p),
                    ],
                    capture_output=True,
                    check=True,
                )
                items.append((wav_p, pad_dur, evs))
            return items

        audio_items = asyncio.run(synth_all())

        # Concatenate audio files cleanly via ffmpeg concat demuxer
        concat_list = tmpdir / "audio.txt"
        concat_list.write_text(
            "\n".join(f"file '{wav_p.as_posix()}'" for wav_p, _, _ in audio_items),
            encoding="utf-8",
        )
        full_wav = tmpdir / "narration.wav"
        subprocess.run(
            [FFMPEG_EXE, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-c", "copy", str(full_wav)],
            capture_output=True,
            check=True,
        )
        total_audio_dur = _probe_audio_duration(full_wav)

        # Compute exact frame ranges matched to audio durations
        scene_frame_counts: list[int] = []
        scene_windows: list[tuple[float, float]] = []
        cur_t = 0.0
        for _, sc_dur, _ in audio_items:
            nf = max(FPS * 3, int(round(sc_dur * FPS)))
            scene_frame_counts.append(nf)
            end_t = cur_t + (nf / FPS)
            scene_windows.append((cur_t, end_t))
            cur_t = end_t

        total_frames = sum(scene_frame_counts)
        # Render frames straight into ffmpeg stdin pipe (raw rgb24 1280x720 @ 24fps)
        ffmpeg_cmd = [
            FFMPEG_EXE, "-y",
            "-f", "rawvideo",
            "-vcodec", "rawvideo",
            "-s", f"{OUT_W}x{OUT_H}",
            "-pix_fmt", "rgb24",
            "-r", str(FPS),
            "-i", "-",
            "-i", str(full_wav),
            "-c:v", "libx264",
            "-preset", "medium",
            "-crf", "24",
            "-pix_fmt", "yuv420p",
            "-movflags", "+faststart",
            "-c:a", "aac",
            "-b:a", "96k",
            "-shortest",
            str(mp4_path),
        ]
        proc = subprocess.Popen(
            ffmpeg_cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
        )
        assert proc.stdin is not None

        def render_scene_frame(sc: SceneSpec, f_idx: int, nf: int, global_t: float) -> np.ndarray:
            t_norm = clamp(f_idx / max(1, nf - 1))
            world = Image.new("RGB", (WORLD_W, WORLD_H), BG_SLATE)
            draw = ImageDraw.Draw(world)
            sc.render(world, draw, t_norm, global_t)
            cx, cy, zoom = sample_camera(sc.cameras, t_norm)
            out_img = apply_virtual_camera(world, cx, cy, zoom)
            return np.asarray(out_img, dtype=np.uint8)

        global_frame = 0
        for sc_idx, (sc, nf) in enumerate(zip(spec.scenes, scene_frame_counts)):
            has_next = sc_idx + 1 < len(spec.scenes)
            next_sc = spec.scenes[sc_idx + 1] if has_next else None
            next_nf = scene_frame_counts[sc_idx + 1] if has_next else 1

            for f_idx in range(nf):
                global_t = global_frame / FPS
                arr = render_scene_frame(sc, f_idx, nf, global_t)
                # Smooth crossfade in tail frames into next scene start
                if has_next and next_sc is not None and f_idx >= nf - TRANSITION_FRAMES:
                    xf_idx = f_idx - (nf - TRANSITION_FRAMES)
                    alpha = (xf_idx + 1) / (TRANSITION_FRAMES + 1)
                    next_arr = render_scene_frame(next_sc, xf_idx, next_nf, global_t)
                    blended = (
                        arr.astype(np.float32) * (1.0 - alpha)
                        + next_arr.astype(np.float32) * alpha
                    ).astype(np.uint8)
                    proc.stdin.write(blended.tobytes())
                else:
                    proc.stdin.write(arr.tobytes())
                global_frame += 1

        proc.stdin.close()
        stderr_out = proc.stderr.read().decode("utf-8", errors="replace") if proc.stderr else ""
        ret = proc.wait()
        if ret != 0:
            raise RuntimeError(f"FFmpeg encode failed ({spec.slug}): {stderr_out[-600:]}")

    # Build storyboard manifest + kinetic subtitle segments + synced EN/VI VTT
    chapters: list[dict[str, Any]] = []
    segments: list[dict[str, Any]] = []
    key_concept_ts: list[dict[str, Any]] = []
    seen_concepts: set[str] = set()

    for idx, sc in enumerate(spec.scenes):
        st_s, ed_s = scene_windows[idx]
        _, _, word_evs = audio_items[idx]
        chapters.append({
            "id": sc.id,
            "sceneNumber": idx + 1,
            "titleEn": sc.title_en,
            "titleVi": sc.title_vi,
            "startSec": round(st_s, 3),
            "endSec": round(ed_s, 3),
            "learningPurposeEn": sc.learning_purpose_en,
            "cameraStyle": sc.camera_style,
            "keyConcepts": sc.key_concepts,
        })
        for kc in sc.key_concepts:
            if kc not in seen_concepts:
                seen_concepts.add(kc)
                key_concept_ts.append({"term": kc, "timeSec": round(st_s, 2)})

        sc_segs = _split_en_words_into_segments(
            sc.id,
            sc.narration_en,
            sc.subtitle_vi,
            word_evs,
            st_s,
            ed_s,
            sc.placement,
        )
        segments.extend(sc_segs)

    duration_final = round(max(cur_t, total_audio_dur), 2)
    manifest: dict[str, Any] = {
        "videoId": spec.video_id,
        "lessonId": spec.lesson_id,
        "slug": spec.slug,
        "contentVersion": 2,
        "aspectRatio": "16:9",
        "resolution": f"{OUT_W}x{OUT_H}",
        "fps": FPS,
        "durationSec": duration_final,
        "narrationLang": "en",
        "subtitleLanguages": ["en", "vi"],
        "chapters": chapters,
        "segments": segments,
        "keyConceptTimestamps": key_concept_ts,
        "references": spec.references,
    }
    meta_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    # Write synchronized VTT files cleanly
    en_lines = ["WEBVTT", ""]
    vi_lines = ["WEBVTT", ""]
    for idx_s, seg in enumerate(segments, 1):
        t0 = format_vtt_ts(seg["startSec"])
        t1 = format_vtt_ts(seg["endSec"])
        en_lines.extend([str(idx_s), f"{t0} --> {t1}", seg["en"]["text"], ""])
        vi_lines.extend([str(idx_s), f"{t0} --> {t1}", seg["vi"]["text"], ""])
    en_vtt_path.write_text("\n".join(en_lines), encoding="utf-8")
    vi_vtt_path.write_text("\n".join(vi_lines), encoding="utf-8")

    return manifest
