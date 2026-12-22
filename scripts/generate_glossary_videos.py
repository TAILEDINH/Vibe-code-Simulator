#!/usr/bin/env python3
"""
Generate 7 dedicated 1280x720 24fps H.264+AAC Visual Glossary educational videos
with real English voice narration (`en-US-ChristopherNeural`), synchronized EN/VI
WebVTT captions, genuine word-boundary kinetic subtitle `.meta.json` manifests,
master `glossary_storyboards.json`, and 15 distinct 16:9 poster thumbnails for
all 15 Visual Glossary concepts in Vibe Code Simulator.

Pure Python 3 stdlib + /usr/bin/ffmpeg + /usr/bin/ffprobe (no pip dependencies).
"""

from __future__ import annotations

import argparse
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from edge_tts_stdlib import DEFAULT_VOICE, synthesize_tts

ROOT = SCRIPT_DIR.parent
VIDEOS_DIR = ROOT / "public" / "academy" / "videos"
GLOSSARY_DIR = ROOT / "public" / "academy" / "glossary"
PLATES_DIR = GLOSSARY_DIR / "plates"
EXISTING_PLATES_DIR = ROOT / "public" / "academy" / "plates"
GEN_IMAGES_DIR = ROOT / "src" / "assets" / "images"
NARRATION_DIR = ROOT / "assets" / "narration" / "glossary"

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_MONO = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf"

VOICE = DEFAULT_VOICE  # en-US-ChristopherNeural — matches cinematic_engine.py
AUDIO_SAMPLE_RATE = 48000
AUDIO_CHANNELS = 2
AUDIO_BITRATE = "128k"

FPS = 24
WIDTH = 1280
HEIGHT = 720
SCENE_LEAD_IN_SEC = 0.25
SCENE_TAIL_PAD_SEC = 0.65
CANVAS_ENGINE_SCRIPT = SCRIPT_DIR / "glossary_canvas_engine.mjs"

KEYWORD_HIGHLIGHTS: Dict[str, str] = {
    "provider": "blue",
    "providers": "blue",
    "model": "violet",
    "models": "violet",
    "account": "teal",
    "accounts": "teal",
    "billing": "amber",
    "concurrency": "teal",
    "token": "amber",
    "tokens": "amber",
    "quota": "amber",
    "pool": "blue",
    "pools": "blue",
    "api": "blue",
    "apis": "blue",
    "prepaid": "green",
    "credit": "green",
    "cap": "red",
    "orchestration": "violet",
    "planner": "blue",
    "parallel": "teal",
    "verification": "green",
    "router": "blue",
    "routing": "blue",
    "failover": "teal",
    "lock": "amber",
    "human-in-the-loop": "green",
    "founder": "green",
    "checkpoints": "blue",
    "checkpoint": "blue",
    "approved": "green",
    "approval": "green",
    "qa": "green",
    "evaluation": "blue",
    "bugs": "red",
    "defect": "red",
    "retention": "green",
    "agi": "violet",
    "agents": "violet",
    "narrow": "amber",
    "alignment": "teal",
    "safety": "green",
}


def esc_text(text: str) -> str:
    """Escape text for ffmpeg drawtext filter."""
    return (
        text.replace("\\", "\\\\")
        .replace(":", "\\:")
        .replace("'", "\\'")
        .replace("%", "\\%")
        .replace(",", "\\,")
    )


def format_vtt_ts(sec: float) -> str:
    ms_total = max(0, int(round(sec * 1000)))
    hours = ms_total // 3_600_000
    rem = ms_total % 3_600_000
    minutes = rem // 60_000
    rem %= 60_000
    seconds = rem // 1000
    millis = rem % 1000
    return f"{hours:02d}:{minutes:02d}:{seconds:02d}.{millis:03d}"


def _clean_word_key(token: str) -> str:
    return re.sub(r"^[^A-Za-z0-9\-]+|[^A-Za-z0-9\-]+$", "", token).lower()


def _tag_keyword(entry: Dict[str, Any]) -> Dict[str, Any]:
    key = _clean_word_key(entry["text"])
    tone = KEYWORD_HIGHLIGHTS.get(key)
    if tone:
        entry["isKeyword"] = True
        entry["highlight"] = tone
    return entry


def build_word_timings(
    text: str, start_sec: float, end_sec: float, tag_keywords: bool = False
) -> List[Dict[str, Any]]:
    raw_words = [w for w in text.strip().split() if w]
    if not raw_words:
        return []
    weights = [max(2, len(w.strip(".,!?;:—–-()\"'"))) for w in raw_words]
    total_w = float(sum(weights))
    span = max(0.2, end_sec - start_sec - 0.04)
    cur = start_sec
    out = []
    for w, wt in zip(raw_words, weights):
        dur = max(0.05, span * (wt / total_w))
        w_end = min(end_sec, cur + dur)
        if w_end <= cur:
            w_end = cur + 0.04
        item: Dict[str, Any] = {
            "text": w,
            "startSec": round(cur, 3),
            "endSec": round(w_end, 3),
        }
        if tag_keywords:
            _tag_keyword(item)
        out.append(item)
        cur = min(end_sec - 0.01, w_end + 0.008)
    return out


def align_en_word_timings(
    text: str,
    word_events: List[Dict[str, Any]],
    seg_offset_sec: float,
    seg_end_sec: float,
) -> List[Dict[str, Any]]:
    """
    Map genuine Edge-TTS WordBoundary events onto the display words of `text`,
    falling back gracefully to proportional interpolation if punctuation splits tokens.
    """
    display_words = [w for w in text.strip().split() if w]
    if not display_words or not word_events:
        return build_word_timings(text, seg_offset_sec, seg_end_sec, tag_keywords=True)

    # Normalize words into alphanumeric sub-parts so hyphenated/em-dash tokens match multiple boundary events
    out: List[Dict[str, Any]] = []
    ev_idx = 0
    n_evs = len(word_events)
    last_end = seg_offset_sec

    for w_i, tok in enumerate(display_words):
        sub_parts = [p for p in re.split(r"[\-—–/]+", re.sub(r"[^\w\-—–/%']", "", tok)) if p]
        consume_count = max(1, len(sub_parts))
        matched_evs: List[Dict[str, Any]] = []
        for _ in range(consume_count):
            if ev_idx < n_evs:
                matched_evs.append(word_events[ev_idx])
                ev_idx += 1

        if matched_evs:
            st = seg_offset_sec + float(matched_evs[0]["offset_s"])
            ed = seg_offset_sec + float(matched_evs[-1]["offset_s"]) + float(matched_evs[-1]["dur_s"])
            st = max(last_end, st)
            ed = max(st + 0.06, min(seg_end_sec, ed))
        else:
            remaining = max(1, len(display_words) - w_i)
            rem_span = max(0.08 * remaining, seg_end_sec - last_end)
            st = last_end
            ed = min(seg_end_sec, st + rem_span / remaining)

        item: Dict[str, Any] = {
            "text": tok,
            "startSec": round(st, 3),
            "endSec": round(ed, 3),
        }
        _tag_keyword(item)
        out.append(item)
        last_end = ed

    return out


def write_vtt(path: Path, cues: List[Tuple[float, float, str]]) -> None:
    lines = ["WEBVTT", ""]
    for idx, (st, en, text) in enumerate(cues, start=1):
        lines.append(str(idx))
        lines.append(f"{format_vtt_ts(st)} --> {format_vtt_ts(en)}")
        lines.append(text)
        lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")


def probe_media(path: Path) -> Dict[str, Any]:
    proc = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-print_format",
            "json",
            "-show_format",
            "-show_streams",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


def probe_duration_sec(path: Path) -> float:
    info = probe_media(path)
    dur_str = info.get("format", {}).get("duration")
    if dur_str is not None:
        return float(dur_str)
    for st in info.get("streams", []):
        if st.get("duration") is not None:
            return float(st["duration"])
    raise RuntimeError(f"Could not determine media duration for {path}")


def stage_plates() -> Dict[str, Path]:
    PLATES_DIR.mkdir(parents=True, exist_ok=True)
    plate_patterns = {
        "provider_vs_model": ("glossary_provider_model_*.jpg", "provider_vs_model.jpg"),
        "accounts_quota": ("glossary_accounts_quota_*.jpg", "accounts_quota.jpg"),
        "orchestration": ("glossary_orchestration_*.jpg", "orchestration.jpg"),
        "router_node": ("glossary_router_node_*.jpg", "router_node.jpg"),
        "hitl_gate": ("glossary_hitl_gate_*.jpg", "hitl_gate.jpg"),
        "agi_frontier": ("glossary_agi_frontier_*.jpg", "agi_frontier.jpg"),
    }
    resolved: Dict[str, Path] = {}
    for key, (pattern, staged_name) in plate_patterns.items():
        dst = PLATES_DIR / staged_name
        matches = sorted(glob.glob(str(GEN_IMAGES_DIR / pattern)))
        if matches:
            shutil.copy2(Path(matches[-1]), dst)
        elif not dst.exists():
            raise FileNotFoundError(
                f"Missing visual plate for {key}: neither {GEN_IMAGES_DIR / pattern} nor {dst} exists"
            )
        resolved[key] = dst

    qa_dst = PLATES_DIR / "qa_station.png"
    qa_src = EXISTING_PLATES_DIR / "testing_qa_lab.png"
    if qa_src.exists():
        shutil.copy2(qa_src, qa_dst)
    elif not qa_dst.exists():
        raise FileNotFoundError(f"Missing QA plate at {qa_src} or {qa_dst}")
    resolved["qa_station"] = qa_dst
    return resolved


NEW_GLOSSARY_SPECS: List[Dict[str, Any]] = [
    {
        "conceptKey": "provider_vs_model",
        "slug": "glossary_provider_vs_model",
        "badge": "AI ARCHITECTURE",
        "accent": "0x38BDF8",
        "titleEn": "Provider vs. Model",
        "titleVi": "Nhà cung cấp (Provider) vs. Mô hình (Model)",
        "chapters": [
            {
                "id": "s1_provider_platform",
                "titleEn": "1. Providers Operate Accounts & Billing",
                "titleVi": "1. Provider quản lý Tài khoản & Gói cước",
                "cardHeader": "PROVIDER LAYER",
                "bullets": [
                    "Hosts API keys, plans & quotas",
                    "Examples: AetherMind, Veridian, Solstice",
                    "Controls billing & concurrency caps",
                ],
                "zoom": "min(zoom+0.00055,1.12)",
                "x": "iw/2-(iw/zoom/2)",
                "y": "ih/2-(ih/zoom/2)",
                "keyConcepts": ["PROVIDER", "ACCOUNT"],
                "segments": [
                    (
                        0.2,
                        4.4,
                        "A Provider is the cloud platform managing your account, billing plan, and rate limits.",
                        "Provider là nền tảng đám mây quản lý tài khoản, gói cước và hạn mức sử dụng của bạn.",
                    ),
                    (
                        4.6,
                        8.7,
                        "One provider account can power multiple studio projects within its concurrency budget.",
                        "Một tài khoản Provider có thể cấp quyền cho nhiều dự án trong giới hạn chạy đồng thời.",
                    ),
                ],
            },
            {
                "id": "s2_specialized_models",
                "titleEn": "2. Models Are Specialized Engines Inside",
                "titleVi": "2. Model là từng lõi xử lý chuyên biệt",
                "cardHeader": "MODEL ENGINES",
                "bullets": [
                    "Fast Core: Summaries & quick drafts",
                    "Coding Core: UI, APIs & refactoring",
                    "Reasoning Core: Architecture & QA",
                ],
                "zoom": "1.14",
                "x": "(iw-iw/zoom)*0.5+sin(on/55)*40",
                "y": "(ih-ih/zoom)*0.45",
                "keyConcepts": ["MODEL", "ROUTING"],
                "segments": [
                    (
                        9.2,
                        13.5,
                        "Inside each provider live distinct Models tuned for speed, coding, or deep reasoning.",
                        "Bên trong mỗi Provider có nhiều Model chuyên biệt cho tốc độ, lập trình hoặc suy luận sâu.",
                    ),
                    (
                        13.7,
                        17.7,
                        "Switching models changes intelligence and token cost without changing your provider account.",
                        "Đổi Model thay đổi năng lực và chi phí token mà không cần đổi tài khoản Provider.",
                    ),
                ],
            },
            {
                "id": "s3_studio_rule",
                "titleEn": "3. Pair Each Stage With the Right Engine",
                "titleVi": "3. Chọn đúng Model theo từng giai đoạn",
                "cardHeader": "STUDIO BEST PRACTICE",
                "bullets": [
                    "Never lock one model for every stage",
                    "Match complexity to model tier",
                    "Cut rework & halve wasted tokens",
                ],
                "zoom": "max(1.10-0.00045*on,1.00)",
                "x": "iw/2-(iw/zoom/2)",
                "y": "ih/2-(ih/zoom/2)",
                "keyConcepts": ["COST", "QUALITY"],
                "segments": [
                    (
                        18.2,
                        22.5,
                        "Match fast models to lightweight drafts and reserve frontier engines for complex architecture.",
                        "Dùng model nhanh cho bản nháp nhẹ và dành model cao cấp cho kiến trúc và sửa lỗi khó.",
                    ),
                    (
                        22.7,
                        26.6,
                        "Separating Provider from Model gives your Vibe Studio full cost and quality control.",
                        "Phân biệt rõ Provider và Model giúp studio làm chủ cả chi phí lẫn chất lượng sản phẩm.",
                    ),
                ],
            },
        ],
    },
    {
        "conceptKey": "accounts_quota",
        "slug": "glossary_accounts_quota",
        "badge": "CAPACITY & BILLING",
        "accent": "0x22C55E",
        "titleEn": "Accounts, Quotas & API Credits",
        "titleVi": "Tài khoản, Hồ Quota 5h/Tuần & Tín dụng API",
        "chapters": [
            {
                "id": "s1_dual_quota_pools",
                "titleEn": "1. Separate 5-Hour & Weekly Token Pools",
                "titleVi": "1. Hai hồ Quota 5 giờ và Tuần độc lập",
                "cardHeader": "USAGE QUOTA POOLS",
                "bullets": [
                    "5h Session Pool: Short burst throttle",
                    "Weekly Pool: Sustained throughput cap",
                    "Pools reset automatically on timers",
                ],
                "zoom": "min(zoom+0.00055,1.12)",
                "x": "(iw-iw/zoom)*0.22",
                "y": "(ih-ih/zoom)*0.48",
                "keyConcepts": ["QUOTA", "5H_POOL"],
                "segments": [
                    (
                        0.2,
                        4.4,
                        "Every AI account tracks two independent token reservoirs: a 5-hour pool and a weekly pool.",
                        "Mỗi tài khoản AI theo dõi hai hồ token độc lập: cửa sổ 5 giờ và hạn mức tuần.",
                    ),
                    (
                        4.6,
                        8.7,
                        "If either pool empties, calls pause cleanly until the reset timer replenishes capacity.",
                        "Khi một trong hai hồ cạn, tác vụ tạm dừng an toàn cho đến mốc reset quota.",
                    ),
                ],
            },
            {
                "id": "s2_prepaid_and_cap",
                "titleEn": "2. API Credit Balance vs. Monthly Cap",
                "titleVi": "2. Số dư Credit API vs. Trần chi tiêu Tháng",
                "cardHeader": "PAYG BILLING LAYER",
                "bullets": [
                    "Prepaid Credit: Available USD funds",
                    "Monthly Cap: Hard spend guardrail",
                    "Active Reservations hold in-flight cost",
                ],
                "zoom": "1.14",
                "x": "(iw-iw/zoom)*0.82",
                "y": "(ih-ih/zoom)*0.50",
                "keyConcepts": ["API_CREDIT", "SPENDING_CAP"],
                "segments": [
                    (
                        9.2,
                        13.5,
                        "Pay-As-You-Go APIs also check two billing gates: prepaid credit balance and monthly spending cap.",
                        "API trả theo lượng còn kiểm tra hai lớp: số dư credit nạp trước và trần chi tiêu tháng.",
                    ),
                    (
                        13.7,
                        17.7,
                        "Even with 100% quota and fresh credit, exceeding your monthly cap blocks calls until raised.",
                        "Dù quota 100% và đã nạp thêm tiền, vượt trần tháng vẫn chặn gọi API cho tới khi nâng hạn mức.",
                    ),
                ],
            },
            {
                "id": "s3_reconcile_recover",
                "titleEn": "3. Verify Status & Recover Without Drift",
                "titleVi": "3. Xác minh trạng thái & Khôi phục chính xác",
                "cardHeader": "RECOVERY PROTOCOL",
                "bullets": [
                    "Refresh reconciles orphaned holds",
                    "Top up credit or raise monthly cap",
                    "Resumes same account & model safely",
                ],
                "zoom": "max(1.10-0.00045*on,1.00)",
                "x": "iw/2-(iw/zoom/2)",
                "y": "ih/2-(ih/zoom/2)",
                "keyConcepts": ["RECOVERY", "BILLING"],
                "segments": [
                    (
                        18.2,
                        22.5,
                        "Always inspect quota, prepaid balance, active reservations, and spending cap separately.",
                        "Hãy kiểm tra tách biệt quota, số dư nạp trước, phần đang giữ chỗ và trần chi tiêu tháng.",
                    ),
                    (
                        22.7,
                        26.6,
                        "Once the real blocker is cleared, agents resume from their exact checkpoint automatically.",
                        "Ngay khi gỡ đúng điểm nghẽn, agent tự động tiếp tục từ đúng checkpoint đã lưu.",
                    ),
                ],
            },
        ],
    },
    {
        "conceptKey": "orchestration",
        "slug": "glossary_orchestration",
        "badge": "MULTI-AGENT SYSTEMS",
        "accent": "0xA78BFA",
        "titleEn": "Agent Orchestration",
        "titleVi": "Điều phối Quy trình Đa Agent (Orchestration)",
        "chapters": [
            {
                "id": "s1_planner_decomposition",
                "titleEn": "1. Central Planner Splits Complex Goals",
                "titleVi": "1. Bộ lập kế hoạch chia nhỏ mục tiêu lớn",
                "cardHeader": "TASK DECOMPOSITION",
                "bullets": [
                    "Turns 1 brief into typed sub-tasks",
                    "Assigns clear specs & dependencies",
                    "Prevents overlapping agent edits",
                ],
                "zoom": "min(zoom+0.00055,1.12)",
                "x": "(iw-iw/zoom)*0.5",
                "y": "(ih-ih/zoom)*0.22",
                "keyConcepts": ["PLANNER", "SPEC"],
                "segments": [
                    (
                        0.2,
                        4.4,
                        "Orchestration starts with a central planner breaking a product brief into concrete stages.",
                        "Orchestration bắt đầu bằng việc bộ lập kế hoạch tách yêu cầu lớn thành các bước rõ ràng.",
                    ),
                    (
                        4.6,
                        8.7,
                        "Each step receives scoped context and acceptance criteria before any worker begins.",
                        "Mỗi bước nhận ngữ cảnh và tiêu chí nghiệm thu riêng trước khi agent bắt tay làm.",
                    ),
                ],
            },
            {
                "id": "s2_parallel_lanes",
                "titleEn": "2. Parallel Specialist Pods Compress Time",
                "titleVi": "2. Các pod chuyên trách chạy song song",
                "cardHeader": "PARALLEL EXECUTION",
                "bullets": [
                    "Research, Design & Code run together",
                    "Dedicated sub-agents per department",
                    "Synchronized handoffs cut wait time",
                ],
                "zoom": "1.13",
                "x": "(iw-iw/zoom)*0.5+sin(on/50)*48",
                "y": "(ih-ih/zoom)*0.52",
                "keyConcepts": ["PARALLEL", "SUBAGENT"],
                "segments": [
                    (
                        9.2,
                        13.5,
                        "Independent workstreams fan out across parallel pods for research, UI design, and engineering.",
                        "Các nhánh độc lập chạy song song ở từng phòng nghiên cứu, thiết kế và lập trình.",
                    ),
                    (
                        13.7,
                        17.7,
                        "Running specialists concurrently slashes delivery cycles without sacrificing depth.",
                        "Chạy đồng thời nhiều chuyên viên giúp rút ngắn tiến độ mà vẫn giữ độ sâu kỹ thuật.",
                    ),
                ],
            },
            {
                "id": "s3_converge_verify",
                "titleEn": "3. Merge Into QA & Concise Founder Reports",
                "titleVi": "3. Hợp nhất kiểm thử & Báo cáo gọn cho Founder",
                "cardHeader": "CONVERGENCE GATE",
                "bullets": [
                    "Outputs merge into automated QA bay",
                    "Team Leads synthesize clean status",
                    "Ready for ship or targeted iteration",
                ],
                "zoom": "max(1.10-0.00045*on,1.00)",
                "x": "(iw-iw/zoom)*0.5",
                "y": "(ih-ih/zoom)*0.75",
                "keyConcepts": ["QA", "DELIVERY"],
                "segments": [
                    (
                        18.2,
                        22.5,
                        "Finished modules converge into a shared verification bay where regressions are caught early.",
                        "Các module hoàn thiện hội tụ về trạm kiểm thử chung để chặn lỗi từ sớm.",
                    ),
                    (
                        22.7,
                        26.6,
                        "Well-orchestrated teams feel like a coordinated studio instead of noisy isolated chats.",
                        "Điều phối tốt biến đội ngũ AI thành dây chuyền nhịp nhàng thay vì các phiên chat rời rạc.",
                    ),
                ],
            },
        ],
    },
    {
        "conceptKey": "router_node",
        "slug": "glossary_router_node",
        "badge": "TRAFFIC INTELLIGENCE",
        "accent": "0x38BDF8",
        "titleEn": "AI Routing Hub",
        "titleVi": "Trạm Định tuyến AI (AI Router)",
        "chapters": [
            {
                "id": "s1_central_switch",
                "titleEn": "1. One Policy Gateway Across All Accounts",
                "titleVi": "1. Cổng điều phối trung tâm cho mọi tài khoản",
                "cardHeader": "ROUTING GATEWAY",
                "bullets": [
                    "Inspects model, quota & latency live",
                    "Balances load across healthy accounts",
                    "Respects strict manual lock rules",
                ],
                "zoom": "min(zoom+0.00055,1.12)",
                "x": "(iw-iw/zoom)*0.5",
                "y": "(ih-ih/zoom)*0.5",
                "keyConcepts": ["ROUTER", "GATEWAY"],
                "segments": [
                    (
                        0.2,
                        4.4,
                        "An AI Routing Hub sits between your studio workflows and every connected provider account.",
                        "AI Router nằm giữa quy trình studio và toàn bộ tài khoản nhà cung cấp AI của bạn.",
                    ),
                    (
                        4.6,
                        8.7,
                        "Before dispatching a prompt, it verifies quota health, concurrency slots, and credit limits.",
                        "Trước mỗi lệnh gọi, trạm kiểm tra sức khỏe quota, khe đồng thời và hạn mức tín dụng.",
                    ),
                ],
            },
            {
                "id": "s2_smart_failover",
                "titleEn": "2. Automatic Failover Around Saturated Nodes",
                "titleVi": "2. Tự động chuyển hướng khỏi tài khoản quá tải",
                "cardHeader": "FAILOVER POLICY",
                "bullets": [
                    "Detects 429 limits & exhausted pools",
                    "Routes around degraded amber racks",
                    "Only switches when policy allows it",
                ],
                "zoom": "1.15",
                "x": "(iw-iw/zoom)*0.78",
                "y": "(ih-ih/zoom)*0.36",
                "keyConcepts": ["FAILOVER", "RATE_LIMIT"],
                "segments": [
                    (
                        9.2,
                        13.5,
                        "When one account hits a rate limit or runs dry, an authorized router diverts calls cleanly.",
                        "Khi một tài khoản chạm trần tốc độ hay cạn quota, router được cấp quyền sẽ chuyển nhánh.",
                    ),
                    (
                        13.7,
                        17.7,
                        "If you pin a project to a specific account, the router honors your lock instead of guessing.",
                        "Nếu bạn khóa dự án vào một tài khoản cụ thể, router tôn trọng lựa chọn đó và không tự ý đổi.",
                    ),
                ],
            },
            {
                "id": "s3_zero_downtime",
                "titleEn": "3. Continuous Multi-Project Throughput",
                "titleVi": "3. Vận hành đa dự án liên tục không gián đoạn",
                "cardHeader": "FACTORY UPTIME",
                "bullets": [
                    "Eliminates manual babysitting",
                    "Prevents idle agents during spikes",
                    "Logs every route for cost visibility",
                ],
                "zoom": "max(1.10-0.00045*on,1.00)",
                "x": "(iw-iw/zoom)*0.5",
                "y": "(ih-ih/zoom)*0.5",
                "keyConcepts": ["THROUGHPUT", "RELIABILITY"],
                "segments": [
                    (
                        18.2,
                        22.5,
                        "With clear routing policies and backup capacity, parallel projects keep shipping smoothly.",
                        "Với chính sách định tuyến rõ ràng và tài khoản dự phòng, nhiều dự án vẫn chạy êm ái.",
                    ),
                    (
                        22.7,
                        26.6,
                        "Think of the Router as air-traffic control keeping every AI call fast and accountable.",
                        "Hãy coi Router là đài kiểm soát không lưu giữ mọi lượt gọi AI nhanh và minh bạch.",
                    ),
                ],
            },
        ],
    },
    {
        "conceptKey": "hitl_gate",
        "slug": "glossary_hitl_gate",
        "badge": "GOVERNANCE & CONTROL",
        "accent": "0x22C55E",
        "titleEn": "Human Approval Gates (HITL)",
        "titleVi": "Chốt Kiểm duyệt Con người (HITL)",
        "chapters": [
            {
                "id": "s1_strategic_checkpoints",
                "titleEn": "1. Pause Automation at High-Leverage Moments",
                "titleVi": "1. Tạm dừng tự động tại các mốc quyết định lớn",
                "cardHeader": "CHECKPOINT BRIDGE",
                "bullets": [
                    "PRD & architecture sign-off",
                    "UI wireframe & brand approval",
                    "Budgeted marketing authorization",
                ],
                "zoom": "min(zoom+0.00055,1.12)",
                "x": "(iw-iw/zoom)*0.32",
                "y": "(ih-ih/zoom)*0.56",
                "keyConcepts": ["HITL", "APPROVAL"],
                "segments": [
                    (
                        0.2,
                        4.4,
                        "Human-in-the-Loop gates insert deliberate Founder checkpoints inside autonomous pipelines.",
                        "Chốt Human-in-the-Loop đặt điểm dừng kiểm duyệt của Founder ngay trong dây chuyền tự động.",
                    ),
                    (
                        4.6,
                        8.7,
                        "Instead of rubber-stamping every line, you review high-impact specs, designs, and spend.",
                        "Thay vì soi từng dòng code, bạn phê duyệt các mốc trọng yếu như PRD, UI và ngân sách.",
                    ),
                ],
            },
            {
                "id": "s2_prevent_drift",
                "titleEn": "2. Catch Scope Drift Before Building",
                "titleVi": "2. Chặn lệch hướng trước khi tốn token build",
                "cardHeader": "RISK PREVENTION",
                "bullets": [
                    "Reject flawed assumptions early",
                    "Marketing never spends without consent",
                    "Preserves brand & user trust",
                ],
                "zoom": "1.14",
                "x": "(iw-iw/zoom)*0.52",
                "y": "(ih-ih/zoom)*0.45",
                "keyConcepts": ["GOVERNANCE", "SAFETY"],
                "segments": [
                    (
                        9.2,
                        13.5,
                        "Catching a wrong product assumption at the spec gate saves millions of wasted build tokens.",
                        "Phát hiện giả định sai ngay từ chốt đặc tả giúp tiết kiệm hàng triệu token lập trình.",
                    ),
                    (
                        13.7,
                        17.7,
                        "Financial actions like ad campaigns stay strictly idle until explicitly approved by you.",
                        "Các tác vụ tốn ngân sách như quảng cáo luôn đứng yên cho đến khi bạn cho phép rõ ràng.",
                    ),
                ],
            },
            {
                "id": "s3_confident_launch",
                "titleEn": "3. Approve & Release With Confidence",
                "titleVi": "3. Phê duyệt & Phát hành đầy tự tin",
                "cardHeader": "LAUNCH CLEARANCE",
                "bullets": [
                    "Clear green signal unlocks next stage",
                    "Balances AI speed with human judgment",
                    "Audit trail for every release",
                ],
                "zoom": "max(1.10-0.00045*on,1.00)",
                "x": "(iw-iw/zoom)*0.72",
                "y": "(ih-ih/zoom)*0.36",
                "keyConcepts": ["LAUNCH", "JUDGMENT"],
                "segments": [
                    (
                        18.2,
                        22.5,
                        "Once verified, one clear approval opens the gate straight onto the production launch pad.",
                        "Khi đã đạt chuẩn, một lệnh phê duyệt mở thẳng cửa cho sản phẩm tiến ra bệ phóng.",
                    ),
                    (
                        22.7,
                        26.6,
                        "Great AI studios pair autonomous execution speed with decisive human accountability.",
                        "Studio AI xuất sắc kết hợp tốc độ tự động hóa với quyết đoán và trách nhiệm con người.",
                    ),
                ],
            },
        ],
    },
    {
        "conceptKey": "qa_station",
        "slug": "glossary_qa_station",
        "badge": "QUALITY ENGINEERING",
        "accent": "0x22C55E",
        "titleEn": "QA & Evaluation Bench",
        "titleVi": "Trạm Kiểm thử & Đánh giá (QA / Eval)",
        "chapters": [
            {
                "id": "s1_automated_evals",
                "titleEn": "1. Systematic Verification Before Launch",
                "titleVi": "1. Kiểm thử hệ thống trước khi phát hành",
                "cardHeader": "EVALUATION SUITE",
                "bullets": [
                    "Unit, integration & UI flow checks",
                    "Tests desktop & mobile viewports",
                    "Flags regressions automatically",
                ],
                "zoom": "min(zoom+0.00055,1.12)",
                "x": "(iw-iw/zoom)*0.42",
                "y": "(ih-ih/zoom)*0.45",
                "keyConcepts": ["QA", "REGRESSION"],
                "segments": [
                    (
                        0.2,
                        4.4,
                        "The QA and Evaluation Bench probes every feature for logic bugs, broken layouts, and crashes.",
                        "Trạm QA và Đánh giá quét từng tính năng để bắt lỗi logic, vỡ giao diện và treo ứng dụng.",
                    ),
                    (
                        4.6,
                        8.7,
                        "AI-generated code often looks plausible at first glance, so automated verification is mandatory.",
                        "Code do AI sinh ra thường trông rất hợp lý, nên kiểm thử tự động là bước bắt buộc.",
                    ),
                ],
            },
            {
                "id": "s2_reproduce_patch",
                "titleEn": "2. Reproduce, Patch & Lock With Tests",
                "titleVi": "2. Tái hiện, Vá lỗi & Khóa bằng Regression Test",
                "cardHeader": "DEFECT LOOP",
                "bullets": [
                    "Reproduce failure deterministically",
                    "Patch root cause, not surface symptoms",
                    "Re-run full suite to confirm zero drift",
                ],
                "zoom": "1.14",
                "x": "(iw-iw/zoom)*0.62",
                "y": "(ih-ih/zoom)*0.50",
                "keyConcepts": ["BUG_FIX", "VERIFICATION"],
                "segments": [
                    (
                        9.2,
                        13.5,
                        "Every caught defect follows a strict loop: reproduce reliably, patch root cause, and re-verify.",
                        "Mỗi lỗi bị bắt đều qua vòng chuẩn: tái hiện ổn định, sửa đúng gốc rễ và chạy kiểm tra lại.",
                    ),
                    (
                        13.7,
                        17.7,
                        "Skipping QA ships silent bugs that tank user ratings and bleed paying customers overnight.",
                        "Bỏ qua QA sẽ đẩy lỗi âm thầm ra thị trường, làm tụt sao đánh giá và mất khách trả phí.",
                    ),
                ],
            },
            {
                "id": "s3_protect_retention",
                "titleEn": "3. Quality Compounds Revenue & Trust",
                "titleVi": "3. Chất lượng tích lũy Doanh thu & Uy tín",
                "cardHeader": "PRODUCTION IMPACT",
                "bullets": [
                    "Higher 4.5+ public review scores",
                    "Lower churn & fewer support tickets",
                    "Faster, safer v2+ version upgrades",
                ],
                "zoom": "max(1.10-0.00045*on,1.00)",
                "x": "(iw-iw/zoom)*0.5",
                "y": "(ih-ih/zoom)*0.5",
                "keyConcepts": ["QUALITY", "RETENTION"],
                "segments": [
                    (
                        18.2,
                        22.5,
                        "Strong evaluation suites turn shipping from a gamble into a repeatable engineering habit.",
                        "Bộ kiểm thử vững chắc biến mỗi đợt phát hành thành quy trình kỹ thuật tin cậy.",
                    ),
                    (
                        22.7,
                        26.6,
                        "Invest in QA early to protect your product rating, retention curve, and recurring profit.",
                        "Đầu tư QA từ sớm để bảo vệ điểm đánh giá, tỷ lệ giữ chân và lợi nhuận bền vững.",
                    ),
                ],
            },
        ],
    },
    {
        "conceptKey": "agi_frontier",
        "slug": "glossary_agi_frontier",
        "badge": "FRONTIER R&D",
        "accent": "0xF59E0B",
        "titleEn": "AGI Frontier Research",
        "titleVi": "Nghiên cứu Biên giới AGI",
        "chapters": [
            {
                "id": "s1_narrow_vs_general",
                "titleEn": "1. Narrow Agent Swarms Are Not AGI",
                "titleVi": "1. Nhiều Agent hẹp không phải là AGI",
                "cardHeader": "NARROW VS GENERAL",
                "bullets": [
                    "Narrow agents excel at bounded tasks",
                    "Stacking 20 bots stays task-bound",
                    "AGI transfers reasoning across domains",
                ],
                "zoom": "min(zoom+0.00055,1.12)",
                "x": "(iw-iw/zoom)*0.18",
                "y": "(ih-ih/zoom)*0.50",
                "keyConcepts": ["NARROW_AI", "AGI"],
                "segments": [
                    (
                        0.2,
                        4.4,
                        "Orchestrating dozens of specialized coding and design agents is powerful—but it is not AGI.",
                        "Điều phối hàng chục agent chuyên biệt rất mạnh mẽ, nhưng đó vẫn chưa phải là AGI.",
                    ),
                    (
                        4.6,
                        8.7,
                        "Narrow systems rely on hand-crafted tools and workflows built for familiar problem spaces.",
                        "Hệ thống hẹp vẫn dựa vào bộ công cụ và quy trình thiết kế sẵn cho bài toán quen thuộc.",
                    ),
                ],
            },
            {
                "id": "s2_general_intelligence",
                "titleEn": "2. Unified Cross-Domain Adaptation",
                "titleVi": "2. Thích nghi & Suy luận xuyên lĩnh vực",
                "cardHeader": "FRONTIER CAPABILITY",
                "bullets": [
                    "Learns novel domains with minimal data",
                    "Forms long-horizon scientific plans",
                    "Self-corrects without rigid scripts",
                ],
                "zoom": "1.15",
                "x": "(iw-iw/zoom)*0.80",
                "y": "(ih-ih/zoom)*0.45",
                "keyConcepts": ["GENERALIZATION", "REASONING"],
                "segments": [
                    (
                        9.2,
                        13.5,
                        "Artificial General Intelligence targets fluid reasoning, continual learning, and novel transfer.",
                        "Trí tuệ Nhân tạo Tổng quát hướng tới suy luận linh hoạt, tự học liên tục và chuyển giao tri thức.",
                    ),
                    (
                        13.7,
                        17.7,
                        "It demands breakthroughs in world models, memory, safety alignment, and verification.",
                        "Điều này đòi hỏi đột phá về mô hình thế giới, trí nhớ dài hạn và an toàn căn chỉnh.",
                    ),
                ],
            },
            {
                "id": "s3_long_horizon_rd",
                "titleEn": "3. Long-Horizon R&D Milestone",
                "titleVi": "3. Cột mốc Nghiên cứu Dài hạn của Studio",
                "cardHeader": "STRATEGIC HORIZON",
                "bullets": [
                    "Build profitable narrow products first",
                    "Fund deep R&D from studio surplus",
                    "Keep safety & human oversight central",
                ],
                "zoom": "max(1.10-0.00045*on,1.00)",
                "x": "(iw-iw/zoom)*0.5",
                "y": "(ih-ih/zoom)*0.5",
                "keyConcepts": ["R_AND_D", "ALIGNMENT"],
                "segments": [
                    (
                        18.2,
                        22.5,
                        "Real companies fund frontier research by first mastering reliable narrow AI products.",
                        "Các công ty thực tế tài trợ nghiên cứu biên giới bằng doanh thu từ sản phẩm AI ứng dụng.",
                    ),
                    (
                        22.7,
                        26.6,
                        "Treat AGI as a disciplined scientific horizon—grounded in engineering rigor and safety.",
                        "Hãy xem AGI là chân trời khoa học dài hạn, đặt trên nền tảng kỹ thuật chặt chẽ và an toàn.",
                    ),
                ],
            },
        ],
    },
]

# Per-scene metadata for the 6 bespoke animated scenes in each glossary video
SCENE_CHAPTER_METADATA: Dict[str, List[Dict[str, Any]]] = {
    "glossary_provider_vs_model": [
        {
            "titleEn": "1. Provider Platforms & Hosted Infrastructure",
            "titleVi": "1. Nhà cung cấp (Provider) & Hạ tầng lưu trữ",
            "purposeEn": "Shows how a Provider owns billing, auth keys, and cloud hosting.",
            "keyConcepts": ["PROVIDER", "BILLING"],
        },
        {
            "titleEn": "2. Model Families Under One Provider",
            "titleVi": "2. Nhiều dòng Model trên cùng một Provider",
            "purposeEn": "Illustrates how one Provider serves Fast, Balanced, and Frontier models.",
            "keyConcepts": ["MODEL", "TIERS"],
        },
        {
            "titleEn": "3. Fast Draft Models vs. Deep Reasoning Models",
            "titleVi": "3. Model tốc độ cao so với Model suy luận sâu",
            "purposeEn": "Compares speed, token cost, and reasoning depth across model tiers.",
            "keyConcepts": ["SPEED", "REASONING"],
        },
        {
            "titleEn": "4. Hot-Swapping Models Inside One Account",
            "titleVi": "4. Đổi Model linh hoạt ngay trên một Tài khoản",
            "purposeEn": "Demonstrates switching model endpoints without migrating accounts.",
            "keyConcepts": ["FLEXIBILITY", "ENDPOINT"],
        },
        {
            "titleEn": "5. Multi-Provider Redundancy & Failover",
            "titleVi": "5. Dự phòng đa Provider & Chuyển mạch an toàn",
            "purposeEn": "Shows automatic traffic rerouting when a single provider hits a limit.",
            "keyConcepts": ["REDUNDANCY", "FAILOVER"],
        },
        {
            "titleEn": "6. Studio Golden Rule: Account First, Model Per Task",
            "titleVi": "6. Nguyên tắc Studio: Chọn Tài khoản trước, chọn Model theo việc",
            "purposeEn": "Summarizes the 3-step decision flow for resilient AI studio ops.",
            "keyConcepts": ["STRATEGY", "ARCHITECTURE"],
        },
    ],
    "glossary_accounts_quota": [
        {
            "titleEn": "1. Independent 5-Hour & Weekly Quota Pools",
            "titleVi": "1. Hai bể hạn mức 5 giờ và Theo tuần độc lập",
            "purposeEn": "Visualizes rolling 5-hour burst limits alongside 7-day throughput caps.",
            "keyConcepts": ["QUOTA", "POOL"],
        },
        {
            "titleEn": "2. Clean Throttling & Automatic Reset",
            "titleVi": "2. Tạm dừng an toàn & Tự hồi hạn mức",
            "purposeEn": "Shows how agents pause cleanly without corrupting state when a pool empties.",
            "keyConcepts": ["THROTTLE", "RESET"],
        },
        {
            "titleEn": "3. Multi-Account Load Spreading",
            "titleVi": "3. Chia tải trên nhiều tài khoản song song",
            "purposeEn": "Demonstrates splitting concurrent agents across accounts to avoid bottlenecks.",
            "keyConcepts": ["CONCURRENCY", "MULTI_ACCOUNT"],
        },
        {
            "titleEn": "4. Prepaid API Credit Wallet",
            "titleVi": "4. Ví Credit API trả trước theo token",
            "purposeEn": "Explains pay-as-you-go API token billing for burst traffic.",
            "keyConcepts": ["API", "PREPAID"],
        },
        {
            "titleEn": "5. Hard Monthly Spend Caps",
            "titleVi": "5. Trần chi tiêu hàng tháng bảo vệ dòng tiền",
            "purposeEn": "Shows how a strict spend ceiling stops runaway bills automatically.",
            "keyConcepts": ["CAP", "BUDGET"],
        },
        {
            "titleEn": "6. Balanced Hybrid Capacity Strategy",
            "titleVi": "6. Chiến lược kết hợp Gói Pool & API dự phòng",
            "purposeEn": "Combines predictable subscription pools with capped API burst capacity.",
            "keyConcepts": ["HYBRID", "RELIABILITY"],
        },
    ],
    "glossary_orchestration": [
        {
            "titleEn": "1. From Solo Chatbot to Coordinated Team",
            "titleVi": "1. Từ một Chatbot đơn lẻ tới đội ngũ phối hợp",
            "purposeEn": "Contrasts an overloaded single prompt with specialized role delegation.",
            "keyConcepts": ["ORCHESTRATION", "ROLES"],
        },
        {
            "titleEn": "2. Planner Decomposes Brief Into Dependencies",
            "titleVi": "2. Planner tách yêu cầu thành biểu đồ công việc",
            "purposeEn": "Shows a product brief broken into a clear DAG of subtasks.",
            "keyConcepts": ["PLANNER", "DAG"],
        },
        {
            "titleEn": "3. Parallel Specialist Execution",
            "titleVi": "3. Chạy song song các chuyên gia chuyên biệt",
            "purposeEn": "Illustrates UI, Frontend, Backend, and QA agents building concurrently.",
            "keyConcepts": ["PARALLEL", "THROUGHPUT"],
        },
        {
            "titleEn": "4. Shared Spec & Memory Archive",
            "titleVi": "4. Kho Đặc tả & Bộ nhớ dùng chung",
            "purposeEn": "Explains how shared artifacts prevent conflicting code and rework.",
            "keyConcepts": ["SHARED_STATE", "SPEC"],
        },
        {
            "titleEn": "5. Verification & Integration Gate",
            "titleVi": "5. Trạm Kiểm thử & Tích hợp tự động",
            "purposeEn": "Shows automated checks validating every branch before merging.",
            "keyConcepts": ["VERIFICATION", "INTEGRATION"],
        },
        {
            "titleEn": "6. Faster Cycles & Cleaner Modular Code",
            "titleVi": "6. Chu kỳ nhanh hơn & Kiến trúc sạch hơn",
            "purposeEn": "Compares lead time and defect rates of orchestrated pipelines.",
            "keyConcepts": ["VELOCITY", "QUALITY"],
        },
    ],
    "glossary_router_node": [
        {
            "titleEn": "1. Central AI Traffic Switchboard",
            "titleVi": "1. Tổng đài điều hướng lưu lượng AI trung tâm",
            "purposeEn": "Introduces the AI Router as a single entry gateway to multiple models.",
            "keyConcepts": ["ROUTER", "GATEWAY"],
        },
        {
            "titleEn": "2. Dynamic Task-to-Model Classification",
            "titleVi": "2. Phân loại tác vụ sang đúng tầng Model",
            "purposeEn": "Routes cheap drafts to fast models and hard architecture to frontier models.",
            "keyConcepts": ["CLASSIFY", "TIERING"],
        },
        {
            "titleEn": "3. Automatic Outage & Rate-Limit Failover",
            "titleVi": "3. Tự động chuyển mạch khi gặp lỗi hoặc quá tải",
            "purposeEn": "Reroutes requests instantly around 429 or 503 provider failures.",
            "keyConcepts": ["FAILOVER", "UPTIME"],
        },
        {
            "titleEn": "4. Latency & Cost Optimization Telemetry",
            "titleVi": "4. Tối ưu độ trễ và chi phí theo thời gian thực",
            "purposeEn": "Tracks cost per request and p95 latency savings from smart routing.",
            "keyConcepts": ["COST", "LATENCY"],
        },
        {
            "titleEn": "5. Unified Policy & Fallback Controls",
            "titleVi": "5. Quy tắc định tuyến & Chính sách dự phòng tập trung",
            "purposeEn": "Shows declarative routing rules without hardcoding model IDs in apps.",
            "keyConcepts": ["POLICY", "ABSTRACTION"],
        },
        {
            "titleEn": "6. Resilient Multi-Model Architecture",
            "titleVi": "6. Kiến trúc đa Model bền vững cho Studio",
            "purposeEn": "Summarizes how routing keeps quality high and budgets predictable.",
            "keyConcepts": ["RESILIENCE", "SCALE"],
        },
    ],
    "glossary_hitl_gate": [
        {
            "titleEn": "1. Deliberate Founder Checkpoints",
            "titleVi": "1. Điểm dừng kiểm duyệt chủ động của Founder",
            "purposeEn": "Shows autonomous pipelines pausing cleanly at a glowing HITL gate.",
            "keyConcepts": ["HITL", "CHECKPOINT"],
        },
        {
            "titleEn": "2. Auto-Pass Routine Work, Gate High Impact",
            "titleVi": "2. Tự động việc nhỏ, duyệt kỹ các mốc trọng yếu",
            "purposeEn": "Separates low-risk routine edits from PRD, UI, and budget sign-offs.",
            "keyConcepts": ["SCOPE_FILTER", "APPROVAL"],
        },
        {
            "titleEn": "3. Catching Spec Drift Before Build",
            "titleVi": "3. Chặn lệch hướng ngay tại bước đặc tả",
            "purposeEn": "Shows requesting a spec revision to save millions of build tokens.",
            "keyConcepts": ["SPEC_REVIEW", "COST_SAVING"],
        },
        {
            "titleEn": "4. Financial Actions Locked Until Consent",
            "titleVi": "4. Khóa ngân sách cho đến khi có phê duyệt rõ ràng",
            "purposeEn": "Demonstrates ad spend staying strictly idle inside a treasury lock vault.",
            "keyConcepts": ["GOVERNANCE", "BUDGET"],
        },
        {
            "titleEn": "5. One Clear Signal Opens Launch Pad",
            "titleVi": "5. Một lệnh phê duyệt mở cửa lên bệ phóng sản phẩm",
            "purposeEn": "Illustrates verified pre-flight approval opening the production gate.",
            "keyConcepts": ["LAUNCH", "CLEARANCE"],
        },
        {
            "titleEn": "6. Pairing AI Speed With Human Accountability",
            "titleVi": "6. Kết hợp tốc độ AI với trách nhiệm con người",
            "purposeEn": "Shows how dual-engine governance delivers both speed and trust.",
            "keyConcepts": ["ACCOUNTABILITY", "TRUST"],
        },
    ],
    "glossary_qa_station": [
        {
            "titleEn": "1. Automated Evaluation Probes",
            "titleVi": "1. Bộ kiểm thử và đánh giá tự động",
            "purposeEn": "Scans build candidates across logic, layout, API, and crash probes.",
            "keyConcepts": ["QA", "PROBES"],
        },
        {
            "titleEn": "2. Plausible UI vs. X-Ray Hidden Bugs",
            "titleVi": "2. Giao diện bắt mắt so với lỗi ẩn dưới X-Ray",
            "purposeEn": "Exposes race conditions, mobile overflows, and null crashes in AI code.",
            "keyConcepts": ["VERIFICATION", "DEFECTS"],
        },
        {
            "titleEn": "3. Reproduce, Patch & Lock With Tests",
            "titleVi": "3. Tái hiện, vá tận gốc và khóa hồi quy",
            "purposeEn": "Walks through the deterministic 3-step defect resolution loop.",
            "keyConcepts": ["REPRODUCE", "PATCH"],
        },
        {
            "titleEn": "4. Real Production Cost of Skipping QA",
            "titleVi": "4. Cái giá thực tế khi bỏ qua QA",
            "purposeEn": "Graphs crash spikes, star-rating collapse, and MRR churn overnight.",
            "keyConcepts": ["CHURN", "RELIABILITY"],
        },
        {
            "titleEn": "5. From Gamble to Repeatable Engineering",
            "titleVi": "5. Từ may rủi thành quy trình kỹ thuật lặp lại",
            "purposeEn": "Compares unverified releases against eval-gated engineering discipline.",
            "keyConcepts": ["EVAL_GATE", "DISCIPLINE"],
        },
        {
            "titleEn": "6. Quality Compounds Ratings & Profit",
            "titleVi": "6. Chất lượng tích lũy điểm số và lợi nhuận",
            "purposeEn": "Shows early QA lifting ratings, 90-day retention, and recurring profit.",
            "keyConcepts": ["RETENTION", "GROWTH"],
        },
    ],
    "glossary_agi_frontier": [
        {
            "titleEn": "1. Narrow Agent Swarms Are Not AGI",
            "titleVi": "1. Đội ngũ Agent chuyên biệt không phải AGI",
            "purposeEn": "Draws a clear scientific boundary between narrow tools and AGI.",
            "keyConcepts": ["NARROW_AI", "BOUNDARY"],
        },
        {
            "titleEn": "2. Hand-Crafted Tracks vs. Open World",
            "titleVi": "2. Đường ray thiết kế sẵn so với thế giới mở",
            "purposeEn": "Shows where narrow engineered pipelines stop at unfamiliar boundaries.",
            "keyConcepts": ["SANDBOX", "LIMITS"],
        },
        {
            "titleEn": "3. Scientific Targets of General Intelligence",
            "titleVi": "3. Mục tiêu khoa học của Trí tuệ Tổng quát",
            "purposeEn": "Maps fluid reasoning, continual learning, planning, and transfer.",
            "keyConcepts": ["GENERALIZATION", "REASONING"],
        },
        {
            "titleEn": "4. Core Frontier Research Foundations",
            "titleVi": "4. Bốn trụ cột nghiên cứu biên giới cốt lõi",
            "purposeEn": "Outlines world models, memory, safety alignment, and verification.",
            "keyConcepts": ["WORLD_MODELS", "ALIGNMENT"],
        },
        {
            "titleEn": "5. Funding Frontier R&D From Real Products",
            "titleVi": "5. Tài trợ nghiên cứu dài hạn từ sản phẩm thực tế",
            "purposeEn": "Shows how reliable narrow AI products sustainably fund frontier labs.",
            "keyConcepts": ["R_AND_D", "FLYWHEEL"],
        },
        {
            "titleEn": "6. Disciplined Scientific Horizon & Safety",
            "titleVi": "6. Chân trời khoa học kỷ luật & An toàn",
            "purposeEn": "Frames AGI calmly as an open horizon grounded in rigor and safety.",
            "keyConcepts": ["SAFETY", "RIGOR"],
        },
    ],
}

# Mapping for all 15 Visual Glossary entries -> (mp4_slug, poster_seek_sec)
ALL_15_POSTER_SOURCES: Dict[str, Tuple[str, float]] = {
    "llm_core": ("ai_what_is_model", 3.6),
    "tokens": ("ai_tokens_context", 4.4),
    "context_window": ("ai_context_window", 4.2),
    "prompt_blueprint": ("ai_prompt_engineering", 4.0),
    "provider_vs_model": ("glossary_provider_vs_model", 17.5),
    "accounts_quota": ("glossary_accounts_quota", 4.2),
    "api_link": ("tech_api_flow", 4.2),
    "agents_tools": ("ai_agents_tools", 4.5),
    "memory_archive": ("ai_rag_systems", 4.2),
    "orchestration": ("glossary_orchestration", 18.0),
    "router_node": ("glossary_router_node", 17.5),
    "load_balancing": ("tech_load_balancing", 4.2),
    "hitl_gate": ("glossary_hitl_gate", 4.2),
    "qa_station": ("glossary_qa_station", 11.5),
    "agi_frontier": ("glossary_agi_frontier", 18.0),
}


def _segment_hash(voice: str, text: str) -> str:
    return hashlib.sha256(f"{voice}\n{text.strip()}".encode("utf-8")).hexdigest()[:16]


def ensure_segment_narration(
    slug_dir: Path,
    seg_id: str,
    en_text: str,
    regen_tts: bool = False,
) -> Tuple[Path, List[Dict[str, Any]], float]:
    """
    Ensure a real neural TTS voice clip (`en-US-ChristopherNeural`) and its
    WordBoundary timings exist on disk for `seg_id`. Never falls back to silence
    or synthetic ambient chords.
    """
    slug_dir.mkdir(parents=True, exist_ok=True)
    mp3_path = slug_dir / f"{seg_id}.mp3"
    words_path = slug_dir / f"{seg_id}.words.json"
    expected_hash = _segment_hash(VOICE, en_text)

    if not regen_tts and mp3_path.exists() and words_path.exists() and mp3_path.stat().st_size > 1024:
        cached = json.loads(words_path.read_text(encoding="utf-8"))
        if cached.get("hash") == expected_hash and cached.get("words"):
            dur_s = probe_duration_sec(mp3_path)
            if dur_s >= 0.6:
                return mp3_path, cached["words"], dur_s

    word_events = synthesize_tts(en_text, mp3_path, voice=VOICE)
    dur_s = probe_duration_sec(mp3_path)
    if dur_s < 0.6:
        raise RuntimeError(f"Synthesized voice clip too short ({dur_s:.3f}s) for {seg_id}")

    words_path.write_text(
        json.dumps(
            {
                "segmentId": seg_id,
                "voice": VOICE,
                "hash": expected_hash,
                "text": en_text,
                "durationSec": round(dur_s, 4),
                "words": word_events,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    return mp3_path, word_events, dur_s


def build_video_narration_track(
    spec: Dict[str, Any],
    regen_tts: bool = False,
) -> Tuple[Path, Path, List[Dict[str, Any]], float]:
    """
    Synthesize/load all 6 spoken narration beats (`en-US-ChristopherNeural`),
    flatten them into 6 individual 24 fps animated scenes (preserving exact
    legacy `segment.id` strings so all 15 subtitle locales stay 100% synced),
    assemble a clean 48 kHz stereo PCM narration WAV, write `<slug>_render_plan.json`
    and `<slug>_timing.json`, and return `(master_wav, render_plan_json, scene_plans, total_sec)`.
    """
    slug = spec["slug"]
    slug_dir = NARRATION_DIR / slug
    slug_dir.mkdir(parents=True, exist_ok=True)
    master_wav = slug_dir / f"{slug}_narration.wav"
    timing_json = slug_dir / f"{slug}_timing.json"
    render_plan_json = slug_dir / f"{slug}_render_plan.json"

    flat_beats: List[Tuple[str, str, str, str]] = []
    for ch in spec["chapters"]:
        ch_id = ch["id"]
        for seg_idx, (_old_st, _old_ed, en_text, vi_text) in enumerate(ch["segments"], start=1):
            seg_id = f"{ch_id}_seg_{seg_idx}"
            flat_beats.append((ch_id, seg_id, en_text, vi_text))

    scene_meta_list = SCENE_CHAPTER_METADATA[slug]
    if len(flat_beats) != len(scene_meta_list):
        raise RuntimeError(
            f"Scene count mismatch for {slug}: beats={len(flat_beats)} vs metadata={len(scene_meta_list)}"
        )

    scene_plans: List[Dict[str, Any]] = []
    cur_video_sec = 0.0

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        scene_wavs: List[Path] = []

        for s_idx, ((_legacy_ch_id, seg_id, en_text, vi_text), smeta) in enumerate(
            zip(flat_beats, scene_meta_list), start=1
        ):
            scene_id = f"scene_{s_idx}_{seg_id}"
            sc_parts: List[Path] = []

            lead_wav = tmp / f"s{s_idx}_lead.wav"
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-f", "lavfi",
                    "-i", f"anullsrc=r={AUDIO_SAMPLE_RATE}:cl=stereo",
                    "-t", f"{SCENE_LEAD_IN_SEC:.4f}",
                    "-c:a", "pcm_s16le",
                    str(lead_wav),
                ],
                check=True,
            )
            sc_parts.append(lead_wav)

            mp3_path, word_events, _mp3_dur = ensure_segment_narration(
                slug_dir, seg_id, en_text, regen_tts=regen_tts
            )
            seg_wav = tmp / f"{seg_id}.wav"
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-i", str(mp3_path),
                    "-ar", str(AUDIO_SAMPLE_RATE),
                    "-ac", str(AUDIO_CHANNELS),
                    "-c:a", "pcm_s16le",
                    str(seg_wav),
                ],
                check=True,
            )
            wav_dur = probe_duration_sec(seg_wav)
            sc_parts.append(seg_wav)

            seg_start_global = cur_video_sec + SCENE_LEAD_IN_SEC
            seg_end_global = seg_start_global + wav_dur
            local_t = SCENE_LEAD_IN_SEC + wav_dur

            # Snap each scene to exact 24 fps frame count with clean visual breathing room
            target_sc_sec = local_t + SCENE_TAIL_PAD_SEC
            frames = max(FPS * 3, int(round(target_sc_sec * FPS)))
            exact_sc_sec = frames / FPS
            tail_sec = max(0.18, exact_sc_sec - local_t)

            tail_wav = tmp / f"s{s_idx}_tail.wav"
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-f", "lavfi",
                    "-i", f"anullsrc=r={AUDIO_SAMPLE_RATE}:cl=stereo",
                    "-t", f"{tail_sec:.6f}",
                    "-c:a", "pcm_s16le",
                    str(tail_wav),
                ],
                check=True,
            )
            sc_parts.append(tail_wav)

            sc_concat_txt = tmp / f"s{s_idx}_concat.txt"
            sc_concat_txt.write_text(
                "\n".join(f"file '{p.as_posix()}'" for p in sc_parts),
                encoding="utf-8",
            )
            sc_wav = tmp / f"s{s_idx}_full.wav"
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-f", "concat", "-safe", "0",
                    "-i", str(sc_concat_txt),
                    "-ar", str(AUDIO_SAMPLE_RATE),
                    "-ac", str(AUDIO_CHANNELS),
                    "-c:a", "pcm_s16le",
                    str(sc_wav),
                ],
                check=True,
            )
            scene_wavs.append(sc_wav)

            scene_plans.append(
                {
                    "sceneNumber": s_idx,
                    "sceneId": scene_id,
                    "titleEn": smeta["titleEn"],
                    "titleVi": smeta["titleVi"],
                    "purposeEn": smeta["purposeEn"],
                    "keyConcepts": smeta["keyConcepts"],
                    "startSec": round(cur_video_sec, 3),
                    "endSec": round(cur_video_sec + exact_sc_sec, 3),
                    "durationSec": exact_sc_sec,
                    "frames": frames,
                    "segment": {
                        "id": seg_id,
                        "sceneId": scene_id,
                        "startSec": round(seg_start_global, 3),
                        "endSec": round(seg_end_global, 3),
                        "spokenDurSec": round(wav_dur, 4),
                        "enText": en_text,
                        "viText": vi_text,
                        "wordEvents": word_events,
                    },
                }
            )
            cur_video_sec += exact_sc_sec

        all_concat_txt = tmp / "all_scenes.txt"
        all_concat_txt.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in scene_wavs),
            encoding="utf-8",
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-f", "concat", "-safe", "0",
                "-i", str(all_concat_txt),
                "-ar", str(AUDIO_SAMPLE_RATE),
                "-ac", str(AUDIO_CHANNELS),
                "-c:a", "pcm_s16le",
                str(master_wav),
            ],
            check=True,
        )

    master_dur = probe_duration_sec(master_wav)
    if master_dur < 12.0:
        raise RuntimeError(f"Master narration WAV for {slug} unexpectedly short ({master_dur:.2f}s)")

    render_plan_payload = {
        "slug": slug,
        "fps": FPS,
        "width": WIDTH,
        "height": HEIGHT,
        "totalDurationSec": round(cur_video_sec, 3),
        "scenes": [
            {
                "sceneNumber": sp["sceneNumber"],
                "id": sp["sceneId"],
                "segmentId": sp["segment"]["id"],
                "startSec": sp["startSec"],
                "endSec": sp["endSec"],
                "frames": sp["frames"],
            }
            for sp in scene_plans
        ],
    }
    render_plan_json.write_text(
        json.dumps(render_plan_payload, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    timing_json.write_text(
        json.dumps(
            {
                "slug": slug,
                "voice": VOICE,
                "sampleRate": AUDIO_SAMPLE_RATE,
                "channels": AUDIO_CHANNELS,
                "totalDurationSec": round(cur_video_sec, 3),
                "masterWavDurationSec": round(master_dur, 3),
                "scenes": [
                    {
                        "id": sp["sceneId"],
                        "sceneNumber": sp["sceneNumber"],
                        "startSec": sp["startSec"],
                        "endSec": sp["endSec"],
                        "frames": sp["frames"],
                        "segment": {
                            "id": sp["segment"]["id"],
                            "startSec": sp["segment"]["startSec"],
                            "endSec": sp["segment"]["endSec"],
                            "enText": sp["segment"]["enText"],
                        },
                    }
                    for sp in scene_plans
                ],
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    return master_wav, render_plan_json, scene_plans, round(cur_video_sec, 2)


def validate_narrated_mp4(
    mp4_path: Path,
    narration_wav: Optional[Path] = None,
    meta_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """
    Hard validation gate that FAILS the build if a glossary MP4 is missing
    an intelligible voice narration track (e.g. muted, ambient-only sine pad,
    clipped, wrong audio format, or misaligned with metadata/video duration).
    """
    if not mp4_path.exists() or mp4_path.stat().st_size < 100_000:
        raise RuntimeError(f"Exported MP4 missing or unexpectedly small: {mp4_path}")

    if narration_wav is not None:
        if not narration_wav.exists() or narration_wav.stat().st_size < 100_000:
            raise RuntimeError(f"Narration master WAV missing or empty: {narration_wav}")

    info = probe_media(mp4_path)
    streams = info.get("streams", [])
    v_streams = [s for s in streams if s.get("codec_type") == "video"]
    a_streams = [s for s in streams if s.get("codec_type") == "audio"]

    if not v_streams:
        raise RuntimeError(f"{mp4_path.name}: missing video stream")
    if not a_streams:
        raise RuntimeError(f"{mp4_path.name}: missing audio stream")

    v = v_streams[0]
    a = a_streams[0]
    if a.get("codec_name") != "aac":
        raise RuntimeError(f"{mp4_path.name}: expected AAC audio, got {a.get('codec_name')}")
    if int(a.get("sample_rate", 0)) != AUDIO_SAMPLE_RATE:
        raise RuntimeError(
            f"{mp4_path.name}: expected {AUDIO_SAMPLE_RATE} Hz audio, got {a.get('sample_rate')} Hz"
        )
    if int(a.get("channels", 0)) != AUDIO_CHANNELS:
        raise RuntimeError(f"{mp4_path.name}: expected stereo audio, got {a.get('channels')} ch")

    v_dur = float(v.get("duration") or info["format"]["duration"])
    a_dur = float(a.get("duration") or info["format"]["duration"])
    if v_dur < 12.0 or a_dur < 12.0:
        raise RuntimeError(f"{mp4_path.name}: duration too short (video={v_dur:.2f}s, audio={a_dur:.2f}s)")
    if abs(v_dur - a_dur) > 0.5:
        raise RuntimeError(f"{mp4_path.name}: video/audio duration mismatch ({v_dur:.2f}s vs {a_dur:.2f}s)")

    # Loudness + crest-factor validation (rejects silent tracks & flat ambient sine pads)
    vol_proc = subprocess.run(
        ["ffmpeg", "-i", str(mp4_path), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=True,
    )
    mean_m = re.search(r"mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", vol_proc.stderr)
    max_m = re.search(r"max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", vol_proc.stderr)
    if not mean_m or not max_m:
        raise RuntimeError(f"{mp4_path.name}: volumedetect failed to measure loudness")
    mean_db = float(mean_m.group(1))
    max_db = float(max_m.group(1))
    crest_db = max_db - mean_db

    if mean_db < -27.5:
        raise RuntimeError(
            f"{mp4_path.name}: audio mean_volume ({mean_db:.1f} dB) is too quiet (missing voice narration?)"
        )
    if mean_db > -12.0:
        raise RuntimeError(f"{mp4_path.name}: audio mean_volume ({mean_db:.1f} dB) is excessively loud")
    if max_db < -12.0:
        raise RuntimeError(
            f"{mp4_path.name}: audio max_volume ({max_db:.1f} dB) lacks speech peaks (ambient pad only?)"
        )
    if max_db > -0.2:
        raise RuntimeError(f"{mp4_path.name}: audio peak ({max_db:.1f} dB) is clipping")
    if crest_db < 11.0:
        raise RuntimeError(
            f"{mp4_path.name}: audio dynamic range ({crest_db:.1f} dB) is too flat for human speech "
            "(synthetic sine pad detected)"
        )

    # Speech cadence validation via silencedetect (real speech has natural pauses between phrases,
    # unlike an unmodulated continuous ambient chord, and is not mostly silent)
    sil_proc = subprocess.run(
        [
            "ffmpeg", "-i", str(mp4_path),
            "-af", "silencedetect=noise=-40dB:d=0.22",
            "-f", "null", "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    silence_durs = [float(x) for x in re.findall(r"silence_duration:\s*(\d+(?:\.\d+)?)", sil_proc.stderr)]
    total_silence = sum(silence_durs)
    silence_ratio = total_silence / max(1.0, a_dur)
    if len(silence_durs) < 3:
        raise RuntimeError(
            f"{mp4_path.name}: audio lacks natural spoken phrase cadence ({len(silence_durs)} pauses detected)"
        )
    if silence_ratio > 0.45:
        raise RuntimeError(
            f"{mp4_path.name}: excessive silence ratio ({silence_ratio * 100:.1f}%)"
        )

    if meta_path is not None:
        if not meta_path.exists():
            raise RuntimeError(f"Missing storyboard metadata: {meta_path}")
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        if abs(float(meta.get("durationSec", 0)) - v_dur) > 0.5:
            raise RuntimeError(
                f"{mp4_path.name}: metadata durationSec ({meta.get('durationSec')}) does not match MP4 ({v_dur:.2f}s)"
            )

    return {
        "file": mp4_path.name,
        "durationSec": round(v_dur, 2),
        "audioDurationSec": round(a_dur, 2),
        "sampleRate": int(a["sample_rate"]),
        "channels": int(a["channels"]),
        "bitrateKbps": round(int(a.get("bit_rate", 0)) / 1000.0, 1),
        "meanVolumeDb": round(mean_db, 1),
        "maxVolumeDb": round(max_db, 1),
        "crestDb": round(crest_db, 1),
        "speechPauses": len(silence_durs),
        "silenceRatioPct": round(silence_ratio * 100.0, 1),
    }


def generate_video_and_metadata(
    spec: Dict[str, Any],
    regen_tts: bool = False,
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    slug = spec["slug"]
    mp4_out = VIDEOS_DIR / f"{slug}.mp4"
    en_vtt_out = VIDEOS_DIR / f"{slug}.en.vtt"
    vi_vtt_out = VIDEOS_DIR / f"{slug}.vi.vtt"
    meta_out = VIDEOS_DIR / f"{slug}.meta.json"

    # Step 1: Synthesize/load real neural English narration (en-US-ChristopherNeural) across 6 scenes
    master_wav, render_plan_json, scene_plans, _total_sec = build_video_narration_track(
        spec, regen_tts=regen_tts
    )

    # Step 2: Render all 6 bespoke animated 24fps scenes via HTML5 Canvas 2D -> FFmpeg
    cmd = [
        "node",
        str(CANVAS_ENGINE_SCRIPT),
        "--slug",
        slug,
        "--plan",
        str(render_plan_json),
        "--audio",
        str(master_wav),
        "--out",
        str(mp4_out),
    ]
    subprocess.run(cmd, check=True)

    # Step 3: Build VTTs and genuine word-boundary VideoStoryboardManifest JSON (6 scenes, exact legacy segment IDs)
    en_cues: List[Tuple[float, float, str]] = []
    vi_cues: List[Tuple[float, float, str]] = []
    chapters_meta: List[Dict[str, Any]] = []
    segments_meta: List[Dict[str, Any]] = []

    for sp in scene_plans:
        seg = sp["segment"]
        chapters_meta.append(
            {
                "id": sp["sceneId"],
                "sceneNumber": sp["sceneNumber"],
                "titleEn": sp["titleEn"],
                "titleVi": sp["titleVi"],
                "startSec": sp["startSec"],
                "endSec": sp["endSec"],
                "learningPurposeEn": sp["purposeEn"],
                "cameraStyle": "24fps animated vector motion graphics with virtual camera & crossfades",
                "keyConcepts": sp["keyConcepts"],
            }
        )
        seg_start = seg["startSec"]
        seg_end = seg["endSec"]
        en_text = seg["enText"]
        vi_text = seg["viText"]
        en_cues.append((seg_start, seg_end, en_text))
        vi_cues.append((seg_start, seg_end, vi_text))
        segments_meta.append(
            {
                "id": seg["id"],
                "sceneId": seg["sceneId"],
                "startSec": seg_start,
                "endSec": seg_end,
                "placement": "bottom",
                "en": {
                    "text": en_text,
                    "words": align_en_word_timings(
                        en_text, seg["wordEvents"], seg_start, seg_end
                    ),
                },
                "vi": {
                    "text": vi_text,
                    "words": build_word_timings(vi_text, seg_start, seg_end),
                },
            }
        )

    write_vtt(en_vtt_out, en_cues)
    write_vtt(vi_vtt_out, vi_cues)

    actual_dur = round(probe_duration_sec(mp4_out), 2)
    manifest = {
        "videoId": f"vid_{slug}",
        "lessonId": f"glossary_{spec['conceptKey']}",
        "slug": slug,
        "contentVersion": 3,
        "aspectRatio": "16:9",
        "resolution": f"{WIDTH}x{HEIGHT}",
        "fps": FPS,
        "durationSec": actual_dur,
        "narrationLang": "en",
        "narrationVoice": VOICE,
        "subtitleLanguages": ["en", "vi"],
        "chapters": chapters_meta,
        "segments": segments_meta,
    }
    meta_out.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")

    # Step 4: Hard post-export validation gate — fails build if voice narration is missing or invalid
    audit = validate_narrated_mp4(mp4_out, narration_wav=master_wav, meta_path=meta_out)
    return manifest, audit


def export_narration_scripts_manifest() -> Path:
    """Write an organized, human-readable master JSON of all 7 glossary narration scripts."""
    NARRATION_DIR.mkdir(parents=True, exist_ok=True)
    scripts_out = NARRATION_DIR / "glossary_narration_scripts.json"
    entries = []
    for spec in NEW_GLOSSARY_SPECS:
        chapters = []
        for ch_idx, ch in enumerate(spec["chapters"], start=1):
            segs = []
            for seg_idx, (_s, _e, en_text, vi_text) in enumerate(ch["segments"], start=1):
                segs.append(
                    {
                        "segmentId": f"{ch['id']}_seg_{seg_idx}",
                        "en": en_text,
                        "vi": vi_text,
                    }
                )
            chapters.append(
                {
                    "chapterNumber": ch_idx,
                    "chapterId": ch["id"],
                    "titleEn": ch["titleEn"],
                    "titleVi": ch["titleVi"],
                    "segments": segs,
                }
            )
        entries.append(
            {
                "conceptKey": spec["conceptKey"],
                "slug": spec["slug"],
                "titleEn": spec["titleEn"],
                "voice": VOICE,
                "narrationLang": "en",
                "chapters": chapters,
            }
        )
    scripts_out.write_text(
        json.dumps({"voice": VOICE, "count": len(entries), "videos": entries}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    return scripts_out


def extract_all_15_posters() -> Dict[str, str]:
    GLOSSARY_DIR.mkdir(parents=True, exist_ok=True)
    poster_map: Dict[str, str] = {}
    for concept_key, (slug, seek_sec) in ALL_15_POSTER_SOURCES.items():
        mp4_path = VIDEOS_DIR / f"{slug}.mp4"
        if not mp4_path.exists():
            raise FileNotFoundError(f"Expected MP4 missing for {concept_key}: {mp4_path}")
        poster_out = GLOSSARY_DIR / f"{concept_key}.png"
        cmd = [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-ss",
            f"{seek_sec:.2f}",
            "-i",
            str(mp4_path),
            "-vframes",
            "1",
            "-vf",
            "scale=640:360:flags=lanczos",
            str(poster_out),
        ]
        subprocess.run(cmd, check=True)
        poster_map[concept_key] = f"./academy/glossary/{concept_key}.png"
    return poster_map


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate and validate narrated Visual Glossary MP4 videos.")
    parser.add_argument("--regen-tts", action="store_true", help="Force fresh TTS synthesis for all segments.")
    parser.add_argument(
        "--verify-only",
        action="store_true",
        help="Validate all 7 existing glossary MP4s without re-rendering.",
    )
    parser.add_argument(
        "--slug",
        type=str,
        default="",
        help="Optional single slug filter (e.g. glossary_provider_vs_model).",
    )
    args = parser.parse_args()

    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    export_narration_scripts_manifest()

    selected_specs = [
        s for s in NEW_GLOSSARY_SPECS if not args.slug or s["slug"] == args.slug
    ]
    if not selected_specs:
        raise ValueError(f"No glossary spec matched --slug={args.slug}")

    if args.verify_only:
        for spec in selected_specs:
            slug = spec["slug"]
            audit = validate_narrated_mp4(
                VIDEOS_DIR / f"{slug}.mp4",
                narration_wav=NARRATION_DIR / slug / f"{slug}_narration.wav",
                meta_path=VIDEOS_DIR / f"{slug}.meta.json",
            )
            print(f"VERIFIED {slug}.mp4: {json.dumps(audit)}")
        return

    generated_manifests: Dict[str, Any] = {}
    audits: List[Dict[str, Any]] = []

    for spec in selected_specs:
        key = spec["conceptKey"]
        print(f"Synthesizing narration & rendering {spec['slug']}.mp4 ...", flush=True)
        manifest, audit = generate_video_and_metadata(spec, regen_tts=args.regen_tts)
        generated_manifests[key] = manifest
        audits.append(audit)
        print(
            f"  OK {audit['file']} | dur={audit['durationSec']}s | "
            f"mean={audit['meanVolumeDb']} dB | peak={audit['maxVolumeDb']} dB | "
            f"crest={audit['crestDb']} dB | pauses={audit['speechPauses']}",
            flush=True,
        )

    print("Extracting 15 distinct 16:9 poster thumbnails...", flush=True)
    posters = extract_all_15_posters()

    # Write master storyboard catalog for auditability & documentation
    storyboards = []
    for concept_key, (slug, seek_sec) in ALL_15_POSTER_SOURCES.items():
        meta_path = VIDEOS_DIR / f"{slug}.meta.json"
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        storyboards.append(
            {
                "conceptKey": concept_key,
                "slug": slug,
                "mp4Path": f"./academy/videos/{slug}.mp4",
                "metaPath": f"./academy/videos/{slug}.meta.json",
                "posterPath": posters[concept_key],
                "posterTimestampSec": seek_sec,
                "durationSec": meta.get("durationSec"),
                "chapterCount": len(meta.get("chapters", [])),
                "segmentCount": len(meta.get("segments", [])),
            }
        )

    master_out = ROOT / "public" / "academy" / "glossary_storyboards.json"
    master_out.write_text(
        json.dumps({"version": 3, "count": len(storyboards), "entries": storyboards}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(
        f"SUCCESS: Generated & validated {len(selected_specs)} narrated glossary MP4s "
        f"({VOICE}) and {len(posters)} distinct 16:9 posters."
    )


if __name__ == "__main__":
    main()
