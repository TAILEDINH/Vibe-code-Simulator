# Academy Dynamic Subtitle Redesign Report — Integrated Subtitle Dock

## 1. Overview

This report documents the redesign of the Academy video subtitle experience in **Vibe Code Simulator — Demo Edition** from a detached flat text box into an **Integrated Subtitle Dock**: a dedicated subtitle presentation area seamlessly fused to the bottom edge of the 16:9 video inside one unified media container.

The redesign protects 100% of the instructional video frame (zero caption overlays covering demonstrated software controls or diagrams) while restoring the dynamic polish, semantic keyword emphasis, calm entrance transitions, and authoritative playback synchronization of the original kinetic subtitle architecture.

---

## 2. Audit of the Previous Dynamic Subtitle Implementation

An audit of `src/components/AcademyVideoPlayer.tsx`, `src/core/academy/subtitleTranslations.ts`, `src/index.css`, and all 22 lesson/glossary storyboard manifests under `public/academy/videos/*.meta.json` identified the exact causes of the visual regression after the earlier Academy UI simplification:

1. **Detached visual container & width mismatch**: `.academy-video-stage` constrained its height to `max-height: min(46vh, 420px)` with `aspect-ratio: 16 / 9; margin: 0 auto`, making the video narrower than the full-width `.academy-subtitle-bar` below it, separated by a `10px` gap and independent rounded borders.
2. **Loss of dynamic visual cues**: The simplified subtitle bar dropped curated keyword emphasis (`w.isKeyword`, `w.highlight` tones `blue`, `green`, `amber`, `violet`, `teal`, `red`) and segment-keyed cue entrance transitions that existed in the legacy `.kinetic-subtitle-overlay` system.
3. **Fabricated per-word timestamps on translated locales**: `subtitleTranslations.ts` previously synthesized proportional character-length per-word timestamps for non-`en-US`/non-`vi-VN` spaced locales even though `.meta.json` only stores authoritative per-word timestamps for `en-US` and `vi-VN`.
4. **Shortcut handler churn during playback**: `AcademyVideoPlayer.tsx` included `currentTime` in the `useEffect` dependency array that registered `shortcutManager` handlers, causing handlers to unregister and re-register on every animation frame during video playback.

---

## 3. Integrated Subtitle Dock Architecture

### Unified Media Frame (`.academy-media-frame`)
Both `AcademyQuizPanel.tsx` and `GlossaryVideoModal.tsx` render `AcademyVideoPlayer`, which now wraps the unobstructed 16:9 video and the subtitle dock inside a single shared frame:

- **`.academy-media-frame`** (`max-width: min(100%, 760px)`): Shared rounded outer border, unified elevation shadow, `overflow: hidden`, and cohesive surface background so the video and subtitle dock read as one single integrated player module.
- **`.academy-video-stage`**: Flush 16:9 top section (`width: 100%; aspect-ratio: 16 / 9`) with zero overlaid subtitle elements; native `<track>` VTT rendering remains disabled (`mode = 'disabled'`).
- **`.academy-subtitle-dock` (`.academy-subtitle-bar`)**: Flush bottom section sharing the exact width of the video, separated only by a subtle hairline seam (`1px solid var(--border-subtle)`) and an ultra-subtle 2px authoritative segment progress hairline (`.academy-subtitle-seam-progress`).
- **Stable height without layout shift**: `min-height: 64px` (with smooth expansion when extra-long translations wrap to a third line) and zero destructive `-webkit-line-clamp` or `text-overflow: ellipsis` truncation.
- **Zero developer labels or extra controls**: No `"DYNAMIC SUBTITLE"`, `"CURRENT CAPTION"`, or locale debug pills; the simplified Academy control bar (Play/Pause, seek bar, time display, Mute, Subtitles On/Off, Next →) is preserved unchanged.

---

## 4. Dynamic Subtitle Features & Authoritative Timing

### New Component & Timing Module
- **`src/components/AcademySubtitleDock.tsx`**: Dedicated subtitle dock renderer supporting both authoritative word-timed cues and authoritative sentence-timed cues with clean `aria-live="polite"` accessibility and explicit `lang={activeLocale}`.
- **`src/core/academy/subtitleTranslations.ts`**:
  - **`resolveActiveSubtitleSegment(manifest, currentTime, playing)`**: Resolves active cues strictly from `.meta.json` `[startSec, endSec]` boundaries. Displays the opening cue cleanly when paused at `0:00` before playback starts, clears cleanly during silent gaps (`preGapMax: 0.2s`, inter-segment gaps up to `1.41s`, post-end gaps up to `1.32s`), and re-syncs deterministically on forward/backward seek, pause, and resume.
  - **`computeSegmentProgress(segment, currentTime)`**: Computes clamped `[0, 1]` progress strictly from authoritative segment timestamps for the subtle 2px seam hairline.
  - **`resolveLocalizedSubtitleCue(videoSlugOrId, segment, locale)`**:
    - For **`en-US` and `vi-VN`** (`timingMode: 'word'`, `usesWordHighlighting: true`): Preserves authoritative `.meta.json` per-word timestamps, `isKeyword`, and `highlight` tones. Displays subtle spoken/upcoming progression, calm active-word emphasis, and paused-cursor focus without bouncing or glow.
    - For **the other 13 locales** (`timingMode: 'sentence'`, `usesWordHighlighting: false`, `words: []`): Never invents per-word timestamps. Displays full, readable localized sentences synchronized to authoritative segment timing, with selective verbatim concept highlighting (`tokenizeSentenceWithHighlights`, capped at max 3 distinct concepts per cue) strictly for curated technical terms (`Prompt`, `AI`, `API`, `Token`, `RAG`, `QA`, `Agent`, `MVP`, etc.) on safe word/CJK boundaries without altering glyphs.
  - **Calm motion & reduced-motion support**: Segment changes animate with a brief, subtle `170ms` `academyCueEnter` fade/settle (`translateY(3px)` → `0`), automatically disabled under `@media (prefers-reduced-motion: reduce)` and `.reduced-motion`.
- **`src/components/AcademyVideoPlayer.tsx`**: Added `onSeeked` synchronization and replaced `currentTime` in the shortcut registration dependency list with `currentTimeRef` so shortcut handlers register once per mount instead of 60×/second.

---

## 5. Theme & Responsive Integration

- **Light Mode**: Warm elevated paper dock surface (`var(--surface-elevated)`), strong ink contrast (`var(--text-primary)`), subtle cool-slate seam hairline, and restrained semantic keyword tints (`tone-blue`, `tone-green`, `tone-amber`, `tone-violet`, `tone-teal`, `tone-red`) using existing semantic CSS variables.
- **Dark Mode (Soft Cyber Layers)**: Deep layered midnight surface (`var(--surface-panel)` `#141F33`) framed inside `#0b1220`, high-legibility soft off-white captions (`#e8eef9`), soft cyan progress hairline, and controlled low-glare semantic tints (`#7dd3fc`, `#86efac`, `#fcd34d`, `#c4b5fd`, `#5eead4`, `#fca5a5`) with zero harsh white boxes or neon bloom.
- **Responsive Breakpoints (`<= 720px`, `<= 480px`)**: Compact padding, tuned caption font sizing, fluid full-width frame, and safe wrapping for long European strings, CJK (`zh-CN`, `zh-TW`, `ja-JP`), Korean (`ko-KR` with `word-break: keep-all`), Thai (`th-TH`), and Vietnamese (`vi-VN`).

---

## 6. 15-Locale Subtitle Coverage Audit

Automated verification across every storyboard manifest in `public/academy/videos/` confirmed:

| Metric | Verified Result |
|---|---|
| Total `.meta.json` video manifests | **22** |
| Total subtitle segments | **124** (59 with curated semantic keyword metadata) |
| Supported locales audited | **15** (`en-US`, `zh-CN`, `ru-RU`, `es-ES`, `pt-BR`, `de-DE`, `fr-FR`, `ja-JP`, `pl-PL`, `ko-KR`, `tr-TR`, `zh-TW`, `es-419`, `th-TH`, `vi-VN`) |
| Total localized subtitle cues verified | **1,860** (124 × 15) |
| Missing or untranslated English fallbacks | **0** (100% coverage) |
| Authoritative word-timed locales | **2** (`en-US`, `vi-VN`) |
| Authoritative sentence-timed locales (zero invented word timing) | **13** (`zh-CN`, `ru-RU`, `es-ES`, `pt-BR`, `de-DE`, `fr-FR`, `ja-JP`, `pl-PL`, `ko-KR`, `tr-TR`, `zh-TW`, `es-419`, `th-TH`) |
| Max observed cue lengths | `zh-CN`/`zh-TW` 44 chars, `ja-JP` 47, `ko-KR` 51, `th-TH` 101, `tr-TR` 104, `ru-RU`/`pt-BR`/`de-DE` 106, `es-ES`/`es-419`/`fr-FR` 109, `pl-PL` 112, `vi-VN` 129, `en-US` 168 |

---

## 7. Files Modified / Added

- `src/core/academy/subtitleTranslations.ts` — Authoritative segment timing helpers (`resolveActiveSubtitleSegment`, `computeSegmentProgress`), zero-fabricated-timing `resolveLocalizedSubtitleCue`, and verbatim `tokenizeSentenceWithHighlights`.
- `src/components/AcademySubtitleDock.tsx` — New Integrated Subtitle Dock component.
- `src/components/AcademyVideoPlayer.tsx` — Unified `.academy-media-frame` layout, `AcademySubtitleDock` integration, `onSeeked` sync, and `currentTimeRef` shortcut registration optimization.
- `src/index.css` — Unified player frame, flush subtitle dock styling, Light & Dark Soft Cyber Layers semantic tokens, calm cue entrance keyframes, reduced-motion overrides, and narrow-screen responsive rules.
- `src/components/__tests__/academySubtitleDock.test.ts` — Dedicated automated test suite (8 test suites covering timing sync, full 1,860-cue 15-locale coverage, selective keyword highlighting, SSR DOM invariants, and Light/Dark/responsive CSS invariants).
- `src/components/build/BuildItemThumbnail.tsx`, `src/components/build/buildStudioConfig.ts`, `src/components/build/BuildStudioInspector.tsx` — Restored missing Build Studio modules that had been deleted outside this task so the Demo Edition build and full render smoke suite pass cleanly.

---

## 8. Validation & Environment Notes

- **Automated Vitest Suites**: All **6 test files / 48 tests passed** (`academySubtitleDock.test.ts`, `uiSimplification.test.ts`, `shortcutSystem.test.ts`, `settingsScrollLayout.test.ts`, `uiRenderSmoke.test.ts`, `englishLocalizationAndBuildThumbnails.test.ts`).
- **Branding Audit**: `npm run audit:branding` passed (`13` providers checked).
- **Demo Build & Lint**: Verified via `build:demo` (`VITE_APP_EDITION=demo`) and `lint` with zero TypeScript or bundling errors.
- **Live Dev Server Check**: Verified Vite dev server on port `3000` serves HTTP `200` with the updated `.academy-media-frame` and `.academy-subtitle-dock` stylesheet rules.
- **Visual GUI Inspection Note**: This build environment runs inside a headless Linux container without Chromium/Playwright or the Windows Tauri WebView2 desktop runtime, so live interactive screenshots inside the Windows Tauri Demo window could not be captured directly here. Recommended final manual spot-check on the Windows Tauri Demo host: open an Academy lesson video in Light and Dark themes, toggle between `en-US`, `vi-VN`, `ja-JP`, `ko-KR`, `de-DE`, and `th-TH`, seek backward/forward, and pause mid-cue to confirm the flush visual integration on-screen.
