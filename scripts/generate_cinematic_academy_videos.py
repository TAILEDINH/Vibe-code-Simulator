"""
Runner for generating all 15 24fps Virtual-Camera Cinematic Academy Videos,
synchronized .en.vtt / .vi.vtt subtitles, .meta.json dynamic word-highlight manifests,
and combined storyboards.json index.
"""

from __future__ import annotations

import concurrent.futures
import json
import sys
import time
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from cinematic_engine import (  # noqa: E402
    STORYBOARDS_OUT,
    VIDEOS_DIR,
    VideoStoryboardSpec,
    build_single_video,
)
from scenes_core_ai_tech import AI_TECH_STORYBOARDS  # noqa: E402
from scenes_systems_design_biz import SYS_DESIGN_BIZ_STORYBOARDS  # noqa: E402


ALL_STORYBOARDS: list[VideoStoryboardSpec] = (
    AI_TECH_STORYBOARDS + SYS_DESIGN_BIZ_STORYBOARDS
)


def main() -> int:
    t0 = time.perf_counter()
    force_all = "--force" in sys.argv
    print(f"Generating {len(ALL_STORYBOARDS)} 24fps cinematic Academy videos into {VIDEOS_DIR}...")

    # Clean out obsolete tech_web_api_db* if replaced cleanly by focused tech_api_flow / tech_what_is_code / tech_what_is_file
    for old_prefix in ("tech_web_api_db",):
        for ext in (".mp4", ".en.vtt", ".vi.vtt", ".meta.json"):
            old_f = VIDEOS_DIR / f"{old_prefix}{ext}"
            if old_f.exists():
                old_f.unlink()

    manifests: list[dict] = []
    todo: list[VideoStoryboardSpec] = []
    for spec in ALL_STORYBOARDS:
        meta_f = VIDEOS_DIR / f"{spec.slug}.meta.json"
        mp4_f = VIDEOS_DIR / f"{spec.slug}.mp4"
        if not force_all and meta_f.exists() and mp4_f.exists() and mp4_f.stat().st_size > 80_000:
            manifests.append(json.loads(meta_f.read_text(encoding="utf-8")))
            print(f"  [SKIP] {spec.slug}.mp4 (already built)")
        else:
            todo.append(spec)

    # Parallel synthesis + encoding (3 workers balances Edge-TTS rate safety and fast CPU/FFmpeg encoding)
    if todo:
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            fut_map = {pool.submit(build_single_video, spec): spec for spec in todo}
            for fut in concurrent.futures.as_completed(fut_map):
                spec = fut_map[fut]
                manifest = fut.result()
                mp4_size = (VIDEOS_DIR / f"{spec.slug}.mp4").stat().st_size
                manifests.append(manifest)
                print(
                    f"  [OK] {spec.slug}.mp4 | {manifest['durationSec']}s | "
                    f"{len(manifest['chapters'])} scenes | {len(manifest['segments'])} dyn-segs | "
                    f"{mp4_size // 1024} KB"
                )

    manifests.sort(key=lambda m: m["slug"])
    STORYBOARDS_OUT.write_text(
        json.dumps(
            {
                "contentVersion": 2,
                "videoCount": len(manifests),
                "narrationLanguage": "en",
                "subtitleLanguages": ["en", "vi"],
                "videos": [
                    {
                        "videoId": m["videoId"],
                        "lessonId": m["lessonId"],
                        "slug": m["slug"],
                        "durationSec": m["durationSec"],
                        "aspectRatio": m["aspectRatio"],
                        "resolution": m["resolution"],
                        "fps": m["fps"],
                        "chapters": m["chapters"],
                    }
                    for m in manifests
                ],
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    elapsed = round(time.perf_counter() - t0, 1)
    total_mb = sum((VIDEOS_DIR / f"{m['slug']}.mp4").stat().st_size for m in manifests) / (1024 * 1024)
    print(f"\nCompleted {len(manifests)} videos in {elapsed}s (total MP4 footprint: {total_mb:.2f} MB).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
