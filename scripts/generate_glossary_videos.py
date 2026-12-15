#!/usr/bin/env python3
"""
Generate 7 dedicated 1280x720 24fps H.264+AAC Visual Glossary educational videos,
synchronized EN/VI WebVTT captions, word-level kinetic subtitle .meta.json manifests,
master glossary_storyboards.json, and 15 distinct 16:9 poster thumbnails for all 15
Visual Glossary concepts in Vibe Code Simulator.

Pure Python 3 stdlib + /usr/bin/ffmpeg (no external pip dependencies required).
"""

from __future__ import annotations

import glob
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Tuple

ROOT = Path(__file__).resolve().parent.parent
VIDEOS_DIR = ROOT / "public" / "academy" / "videos"
GLOSSARY_DIR = ROOT / "public" / "academy" / "glossary"
PLATES_DIR = GLOSSARY_DIR / "plates"
EXISTING_PLATES_DIR = ROOT / "public" / "academy" / "plates"
GEN_IMAGES_DIR = ROOT / "src" / "assets" / "images"

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_MONO = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf"

FPS = 24
WIDTH = 1280
HEIGHT = 720
SCENE_SEC = 9.0
TOTAL_SEC = SCENE_SEC * 3  # 27.0s per video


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


def build_word_timings(text: str, start_sec: float, end_sec: float) -> List[Dict[str, Any]]:
    raw_words = [w for w in text.strip().split() if w]
    if not raw_words:
        return []
    weights = [max(2, len(w.strip(".,!?;:—–-()\"'"))) for w in raw_words]
    total_w = float(sum(weights))
    span = max(0.2, end_sec - start_sec - 0.08)
    cur = start_sec
    out = []
    for w, wt in zip(raw_words, weights):
        dur = span * (wt / total_w)
        w_end = min(end_sec, cur + dur)
        out.append(
            {
                "text": w,
                "startSec": round(cur, 3),
                "endSec": round(w_end, 3),
            }
        )
        cur = w_end + 0.01
    return out


def write_vtt(path: Path, cues: List[Tuple[float, float, str]]) -> None:
    lines = ["WEBVTT", ""]
    for idx, (st, en, text) in enumerate(cues, start=1):
        lines.append(str(idx))
        lines.append(f"{format_vtt_ts(st)} --> {format_vtt_ts(en)}")
        lines.append(text)
        lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")


def stage_plates() -> Dict[str, Path]:
    PLATES_DIR.mkdir(parents=True, exist_ok=True)
    plate_patterns = {
        "provider_vs_model": "glossary_provider_model_*.jpg",
        "accounts_quota": "glossary_accounts_quota_*.jpg",
        "orchestration": "glossary_orchestration_*.jpg",
        "router_node": "glossary_router_node_*.jpg",
        "hitl_gate": "glossary_hitl_gate_*.jpg",
        "agi_frontier": "glossary_agi_frontier_*.jpg",
    }
    resolved: Dict[str, Path] = {}
    for key, pattern in plate_patterns.items():
        matches = sorted(glob.glob(str(GEN_IMAGES_DIR / pattern)))
        if not matches:
            raise FileNotFoundError(f"Missing generated plate matching {pattern} in {GEN_IMAGES_DIR}")
        src = Path(matches[-1])
        dst = PLATES_DIR / f"{key}.jpg"
        shutil.copy2(src, dst)
        resolved[key] = dst

    qa_src = EXISTING_PLATES_DIR / "testing_qa_lab.png"
    if not qa_src.exists():
        raise FileNotFoundError(f"Missing QA plate at {qa_src}")
    qa_dst = PLATES_DIR / "qa_station.png"
    shutil.copy2(qa_src, qa_dst)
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

# Mapping for all 15 Visual Glossary entries -> (mp4_slug, poster_seek_sec)
ALL_15_POSTER_SOURCES: Dict[str, Tuple[str, float]] = {
    "llm_core": ("ai_what_is_model", 3.6),
    "tokens": ("ai_tokens_context", 4.4),
    "context_window": ("ai_context_window", 4.2),
    "prompt_blueprint": ("ai_prompt_engineering", 4.0),
    "provider_vs_model": ("glossary_provider_vs_model", 3.5),
    "accounts_quota": ("glossary_accounts_quota", 3.5),
    "api_link": ("tech_api_flow", 4.2),
    "agents_tools": ("ai_agents_tools", 4.5),
    "memory_archive": ("ai_rag_systems", 4.2),
    "orchestration": ("glossary_orchestration", 3.5),
    "router_node": ("glossary_router_node", 3.5),
    "load_balancing": ("tech_load_balancing", 4.2),
    "hitl_gate": ("glossary_hitl_gate", 3.5),
    "qa_station": ("glossary_qa_station", 3.5),
    "agi_frontier": ("glossary_agi_frontier", 3.5),
}


def render_scene_clip(
    plate_path: Path,
    out_clip: Path,
    badge: str,
    accent: str,
    title_en: str,
    chapter: Dict[str, Any],
    chapter_index: int,
) -> None:
    frames = int(SCENE_SEC * FPS)
    ch_title = chapter["titleEn"]
    card_header = chapter["cardHeader"]
    bullets = chapter["bullets"]
    zoom_expr = chapter["zoom"]
    x_expr = chapter["x"]
    y_expr = chapter["y"]

    # Build clean dark-slate broadcast overlay leaving lower 24% unobstructed for kinetic subtitles
    bar_fill_w = int(1280 * ((chapter_index + 1) / 3.0))
    filters: List[str] = [
        f"scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080",
        f"zoompan=z='{zoom_expr}':x='{x_expr}':y='{y_expr}':d={frames}:s={WIDTH}x{HEIGHT}:fps={FPS}",
        # Subtle dark atmospheric contrast grade & bottom gradient vignette for subtitles
        "eq=contrast=1.04:brightness=-0.03:saturation=1.08",
        "drawbox=x=0:y=0:w=1280:h=104:color=0x0B1220@0.78:t=fill",
        "drawbox=x=0:y=566:w=1280:h=154:color=0x0B1220@0.74:t=fill",
        # Top accent stripe
        f"drawbox=x=0:y=0:w=1280:h=4:color={accent}@0.95:t=fill",
        # Concept badge pill
        f"drawbox=x=32:y=18:w=228:h=26:color={accent}@0.22:t=fill",
        f"drawbox=x=32:y=18:w=228:h=26:color={accent}@0.85:t=2",
        (
            f"drawtext=fontfile='{FONT_MONO}':text='{esc_text(badge)}':"
            f"fontcolor=0xE2E8F0:fontsize=13:x=46:y=24"
        ),
        # Main Title + Chapter subtitle in header
        (
            f"drawtext=fontfile='{FONT_BOLD}':text='{esc_text(title_en)}':"
            f"fontcolor=0xF8FAFC:fontsize=27:x=32:y=54"
        ),
        (
            f"drawtext=fontfile='{FONT_REG}':text='{esc_text(ch_title)}':"
            f"fontcolor=0x94A3B8:fontsize=17:x=1248-text_w:y=60"
        ),
        # Right-side structured engineering callout glass card (compact, crisp, never overlapping bottom captions)
        "drawbox=x=864:y=130:w=384:h=176:color=0x0F172A@0.84:t=fill",
        f"drawbox=x=864:y=130:w=4:h=176:color={accent}@0.95:t=fill",
        "drawbox=x=864:y=130:w=384:h=176:color=0x334155@0.85:t=1",
        (
            f"drawtext=fontfile='{FONT_MONO}':text='{esc_text(card_header)}':"
            f"fontcolor={accent}:fontsize=13:x=884:y=146"
        ),
        "drawbox=x=884:y=170:w=344:h=1:color=0x334155@0.9:t=fill",
    ]

    for idx, bullet in enumerate(bullets[:3]):
        by = 186 + idx * 36
        filters.append(f"drawbox=x=884:y={by + 5}:w=8:h=8:color={accent}@0.95:t=fill")
        filters.append(
            f"drawtext=fontfile='{FONT_REG}':text='{esc_text(bullet)}':"
            f"fontcolor=0xF1F5F9:fontsize=16:x=904:y={by}"
        )

    # Bottom thin chapter progress rail
    filters.append("drawbox=x=0:y=714:w=1280:h=6:color=0x1E293B@0.9:t=fill")
    filters.append(f"drawbox=x=0:y=714:w={bar_fill_w}:h=6:color={accent}@0.95:t=fill")

    # Gentle fade in/out for smooth chapter transitions
    filters.append("fade=t=in:st=0:d=0.35,fade=t=out:st=8.65:d=0.35")

    vf = ",".join(filters)
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-loop",
        "1",
        "-i",
        str(plate_path),
        "-t",
        str(SCENE_SEC),
        "-vf",
        vf,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        "-pix_fmt",
        "yuv420p",
        "-r",
        str(FPS),
        str(out_clip),
    ]
    subprocess.run(cmd, check=True)


def generate_video_and_metadata(spec: Dict[str, Any], plate_path: Path) -> Dict[str, Any]:
    slug = spec["slug"]
    mp4_out = VIDEOS_DIR / f"{slug}.mp4"
    en_vtt_out = VIDEOS_DIR / f"{slug}.en.vtt"
    vi_vtt_out = VIDEOS_DIR / f"{slug}.vi.vtt"
    meta_out = VIDEOS_DIR / f"{slug}.meta.json"

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        clips: List[Path] = []
        for idx, ch in enumerate(spec["chapters"]):
            clip_path = tmp / f"scene_{idx}.mp4"
            render_scene_clip(
                plate_path=plate_path,
                out_clip=clip_path,
                badge=spec["badge"],
                accent=spec["accent"],
                title_en=spec["titleEn"],
                chapter=ch,
                chapter_index=idx,
            )
            clips.append(clip_path)

        concat_list = tmp / "concat.txt"
        concat_list.write_text(
            "\n".join(f"file '{c.as_posix()}'" for c in clips),
            encoding="utf-8",
        )

        # Warm, subtle stereo studio ambient chord pad (C3 + G3 + D4 + E4 at low -26dB volume)
        audio_expr = (
            "0.035*sin(2*PI*130.81*t)+0.025*sin(2*PI*196.00*t)+"
            "0.018*sin(2*PI*293.66*t)*(0.7+0.3*sin(2*PI*0.18*t))+"
            "0.015*sin(2*PI*329.63*t)*(0.7+0.3*cos(2*PI*0.13*t))"
        )
        cmd = [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_list),
            "-f",
            "lavfi",
            "-i",
            f"aevalsrc='{audio_expr}|{audio_expr}':s=44100:d={TOTAL_SEC}",
            "-af",
            f"afade=t=in:st=0:d=0.8,afade=t=out:st={TOTAL_SEC - 1.2}:d=1.2",
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-movflags",
            "+faststart",
            "-shortest",
            str(mp4_out),
        ]
        subprocess.run(cmd, check=True)

    # Build VTTs and word-timed VideoStoryboardManifest JSON
    en_cues: List[Tuple[float, float, str]] = []
    vi_cues: List[Tuple[float, float, str]] = []
    chapters_meta: List[Dict[str, Any]] = []
    segments_meta: List[Dict[str, Any]] = []

    for idx, ch in enumerate(spec["chapters"]):
        start_s = idx * SCENE_SEC
        end_s = (idx + 1) * SCENE_SEC
        chapters_meta.append(
            {
                "id": ch["id"],
                "sceneNumber": idx + 1,
                "titleEn": ch["titleEn"],
                "titleVi": ch["titleVi"],
                "startSec": round(start_s, 3),
                "endSec": round(end_s, 3),
                "learningPurposeEn": ch["bullets"][0],
                "cameraStyle": "Smooth architectural pan & zoom with structured callout overlay",
                "keyConcepts": ch["keyConcepts"],
            }
        )
        for seg_idx, (seg_start, seg_end, en_text, vi_text) in enumerate(ch["segments"], start=1):
            en_cues.append((seg_start, seg_end, en_text))
            vi_cues.append((seg_start, seg_end, vi_text))
            segments_meta.append(
                {
                    "id": f"{ch['id']}_seg_{seg_idx}",
                    "sceneId": ch["id"],
                    "startSec": round(seg_start, 3),
                    "endSec": round(seg_end, 3),
                    "placement": "bottom",
                    "en": {
                        "text": en_text,
                        "words": build_word_timings(en_text, seg_start, seg_end),
                    },
                    "vi": {
                        "text": vi_text,
                        "words": build_word_timings(vi_text, seg_start, seg_end),
                    },
                }
            )

    write_vtt(en_vtt_out, en_cues)
    write_vtt(vi_vtt_out, vi_cues)

    manifest = {
        "videoId": f"vid_{slug}",
        "lessonId": f"glossary_{spec['conceptKey']}",
        "slug": slug,
        "contentVersion": 2,
        "aspectRatio": "16:9",
        "resolution": f"{WIDTH}x{HEIGHT}",
        "fps": FPS,
        "durationSec": TOTAL_SEC,
        "narrationLang": "en",
        "subtitleLanguages": ["en", "vi"],
        "chapters": chapters_meta,
        "segments": segments_meta,
    }
    meta_out.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    return manifest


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
    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    plates = stage_plates()
    generated_manifests: Dict[str, Any] = {}

    for spec in NEW_GLOSSARY_SPECS:
        key = spec["conceptKey"]
        print(f"Rendering {spec['slug']}.mp4 ...", flush=True)
        manifest = generate_video_and_metadata(spec, plates[key])
        generated_manifests[key] = manifest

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
        json.dumps({"version": 2, "count": len(storyboards), "entries": storyboards}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(f"SUCCESS: Generated {len(NEW_GLOSSARY_SPECS)} new glossary MP4s and {len(posters)} distinct 16:9 posters.")


if __name__ == "__main__":
    main()
