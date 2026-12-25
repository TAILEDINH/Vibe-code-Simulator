import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SUPPORTED_LOCALES } from '../../i18n/locales';
import type { SupportedLocale } from '../../i18n/types';
import type {
  DynamicSubtitleSegment,
  LessonVideoAsset,
  VideoStoryboardManifest,
} from '../../core/academy/types';
import {
  computeSegmentProgress,
  extractVideoSlug,
  resolveActiveSubtitleSegment,
  resolveLocalizedSubtitleCue,
  tokenizeSentenceWithHighlights,
} from '../../core/academy/subtitleTranslations';
import { AcademySubtitleDock } from '../AcademySubtitleDock';
import { AcademyVideoPlayer } from '../AcademyVideoPlayer';

const PUBLIC_VIDEOS_DIR = path.resolve(__dirname, '../../../public/academy/videos');
const INDEX_CSS_PATH = path.resolve(__dirname, '../../index.css');

function loadAllVideoManifests(): Array<{ file: string; slug: string; manifest: VideoStoryboardManifest }> {
  const files = fs
    .readdirSync(PUBLIC_VIDEOS_DIR)
    .filter((f) => f.endsWith('.meta.json'))
    .sort();

  return files.map((file) => {
    const raw = fs.readFileSync(path.join(PUBLIC_VIDEOS_DIR, file), 'utf8');
    const manifest = JSON.parse(raw) as VideoStoryboardManifest;
    return {
      file,
      slug: extractVideoSlug(file),
      manifest,
    };
  });
}

const SAMPLE_MANIFEST: VideoStoryboardManifest = {
  videoId: 'vid_sample_prompt_craft',
  durationSec: 18,
  fps: 30,
  width: 1280,
  height: 720,
  scenes: [],
  segments: [
    {
      id: 'seg_01',
      startSec: 0.4,
      endSec: 4.0,
      en: {
        text: 'Write a clear Prompt so AI avoids wait bugs.',
        words: [
          { text: 'Write', startSec: 0.4, endSec: 0.8 },
          { text: 'a', startSec: 0.8, endSec: 0.95 },
          { text: 'clear', startSec: 0.95, endSec: 1.3 },
          { text: 'Prompt', startSec: 1.3, endSec: 1.9, isKeyword: true, highlight: 'blue' },
          { text: 'so', startSec: 1.9, endSec: 2.1 },
          { text: 'AI', startSec: 2.1, endSec: 2.5, isKeyword: true, highlight: 'violet' },
          { text: 'avoids', startSec: 2.5, endSec: 3.0 },
          { text: 'wait', startSec: 3.0, endSec: 3.4 },
          { text: 'bugs.', startSec: 3.4, endSec: 4.0, isKeyword: true, highlight: 'red' },
        ],
      },
      vi: {
        text: 'Viết Prompt rõ ràng để AI tránh lỗi.',
        words: [
          { text: 'Viết', startSec: 0.4, endSec: 0.9 },
          { text: 'Prompt', startSec: 0.9, endSec: 1.6, isKeyword: true, highlight: 'blue' },
          { text: 'rõ', startSec: 1.6, endSec: 2.0 },
          { text: 'ràng', startSec: 2.0, endSec: 2.4 },
          { text: 'để', startSec: 2.4, endSec: 2.7 },
          { text: 'AI', startSec: 2.7, endSec: 3.1, isKeyword: true, highlight: 'violet' },
          { text: 'tránh', startSec: 3.1, endSec: 3.5 },
          { text: 'lỗi.', startSec: 3.5, endSec: 4.0, isKeyword: true, highlight: 'red' },
        ],
      },
    },
    {
      id: 'seg_02',
      startSec: 5.5,
      endSec: 10.0,
      en: {
        text: 'Verify every API call with QA checks.',
        words: [
          { text: 'Verify', startSec: 5.5, endSec: 6.2 },
          { text: 'every', startSec: 6.2, endSec: 6.8 },
          { text: 'API', startSec: 6.8, endSec: 7.5, isKeyword: true, highlight: 'teal' },
          { text: 'call', startSec: 7.5, endSec: 8.0 },
          { text: 'with', startSec: 8.0, endSec: 8.4 },
          { text: 'QA', startSec: 8.4, endSec: 9.2, isKeyword: true, highlight: 'green' },
          { text: 'checks.', startSec: 9.2, endSec: 10.0 },
        ],
      },
      vi: {
        text: 'Kiểm tra mọi API bằng QA.',
        words: [
          { text: 'Kiểm', startSec: 5.5, endSec: 6.2 },
          { text: 'tra', startSec: 6.2, endSec: 6.9 },
          { text: 'mọi', startSec: 6.9, endSec: 7.5 },
          { text: 'API', startSec: 7.5, endSec: 8.3, isKeyword: true, highlight: 'teal' },
          { text: 'bằng', startSec: 8.3, endSec: 9.1 },
          { text: 'QA.', startSec: 9.1, endSec: 10.0, isKeyword: true, highlight: 'green' },
        ],
      },
    },
  ],
};

const SAMPLE_VIDEO_ASSET: LessonVideoAsset = {
  videoId: 'vid_01_what_is_vibe_coding',
  mp4Path: '/academy/videos/01_what_is_vibe_coding.mp4',
  metaPath: '/academy/videos/01_what_is_vibe_coding.meta.json',
  posterPlate: '/academy/videos/01_what_is_vibe_coding.poster.png',
  durationSec: 28,
  titleEn: 'What Is Vibe Coding?',
  titleVi: 'Vibe Coding là gì?',
  subtitles: {
    en: '/academy/videos/01_what_is_vibe_coding.en.vtt',
    vi: '/academy/videos/01_what_is_vibe_coding.vi.vtt',
  },
};

describe('Academy Subtitle Dock — Authoritative Timing & Synchronization', () => {
  it('previews opening cue when paused at 0:00 and syncs strictly during playback, gaps, seeks, pause, and end', () => {
    // Initial paused resting state before playback begins
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 0, false)?.id).toBe('seg_01');
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 0.2, false)?.id).toBe('seg_01');

    // During playback before segment 1 begins (pre-speech silence) -> cleared cleanly
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 0.1, true)).toBeNull();

    // Active playback inside segment 1
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 1.5, true)?.id).toBe('seg_01');

    // Silent gap between segment 1 (ends 4.0) and segment 2 (starts 5.5) -> cleared cleanly
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 4.75, true)).toBeNull();
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 4.75, false)).toBeNull();

    // Forward seek directly into segment 2 -> exact match immediately
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 7.2, true)?.id).toBe('seg_02');

    // Pausing mid-segment preserves exact active segment
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 7.2, false)?.id).toBe('seg_02');

    // Backward seek back to segment 1 -> deterministic re-sync
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 2.2, true)?.id).toBe('seg_01');

    // Post-end silence after final cue -> disappears cleanly
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 11.5, true)).toBeNull();
    expect(resolveActiveSubtitleSegment(SAMPLE_MANIFEST, 11.5, false)).toBeNull();
  });

  it('computes clamped authoritative segment progress between 0 and 1', () => {
    const seg = SAMPLE_MANIFEST.segments[0]; // 0.4s -> 4.0s (3.6s span)
    expect(computeSegmentProgress(null, 1.0)).toBe(0);
    expect(computeSegmentProgress(seg, 0)).toBe(0);
    expect(computeSegmentProgress(seg, 2.2)).toBeCloseTo(0.5, 4);
    expect(computeSegmentProgress(seg, 6.0)).toBe(1);
  });
});

describe('Academy Subtitle Dock — 15-Locale Authoritative Coverage & Zero Fabricated Timing', () => {
  const allManifests = loadAllVideoManifests();

  it('resolves non-empty localized cues across all 22 videos × all segments × all 15 locales with zero English fallbacks', () => {
    expect(allManifests.length).toBeGreaterThanOrEqual(22);

    let totalSegments = 0;
    let totalLocalizedCues = 0;
    const missingOrUntranslated: string[] = [];

    for (const { slug, manifest } of allManifests) {
      for (const seg of manifest.segments) {
        totalSegments += 1;
        const enText = (seg.en?.text ?? '').trim();
        expect(enText.length).toBeGreaterThan(0);

        for (const locale of SUPPORTED_LOCALES) {
          const cue = resolveLocalizedSubtitleCue(slug, seg, locale);
          totalLocalizedCues += 1;

          if (!cue.text || cue.text.trim().length === 0) {
            missingOrUntranslated.push(`${slug}/${seg.id}/${locale}: empty`);
            continue;
          }

          if (locale !== 'en-US' && cue.text.trim() === enText) {
            missingOrUntranslated.push(`${slug}/${seg.id}/${locale}: untranslated English fallback`);
          }

          if (locale === 'en-US' || locale === 'vi-VN') {
            expect(cue.timingMode).toBe('word');
            expect(cue.usesWordHighlighting).toBe(true);
            expect(cue.words.length).toBeGreaterThan(0);
          } else {
            // Strictly zero fabricated per-word timestamps for sentence-level translations
            expect(cue.timingMode).toBe('sentence');
            expect(cue.usesWordHighlighting).toBe(false);
            expect(cue.words).toEqual([]);
          }
        }
      }
    }

    expect(totalSegments).toBeGreaterThanOrEqual(120);
    expect(totalLocalizedCues).toBe(totalSegments * SUPPORTED_LOCALES.length);
    expect(missingOrUntranslated).toEqual([]);
  });
});

describe('Academy Subtitle Dock — Selective Concept Highlighting', () => {
  it('highlights verbatim technical keywords without altering glyphs or matching inside ordinary words', () => {
    const highlights = [
      { text: 'Prompt', tone: 'blue' as const },
      { text: 'AI', tone: 'violet' as const },
      { text: 'API', tone: 'teal' as const },
      { text: 'QA', tone: 'green' as const },
    ];

    // 'AI' must NOT match inside 'detail' or 'wait'; 'Prompt' and standalone 'AI' SHOULD match
    const enRuns = tokenizeSentenceWithHighlights(
      'Wait for every detail, then send a clear Prompt to AI and verify via API and QA.',
      highlights
    );
    expect(enRuns.map((r) => r.text).join('')).toBe(
      'Wait for every detail, then send a clear Prompt to AI and verify via API and QA.'
    );
    const highlightedTerms = enRuns.filter((r) => r.highlightTone);
    expect(highlightedTerms.map((r) => r.text)).toEqual(['Prompt', 'AI', 'API']); // Capped at max 3
    expect(highlightedTerms.every((r) => r.text !== 'ai')).toBe(true);

    // Works cleanly inside CJK strings where technical loanwords appear verbatim
    const jaText = '明確なPromptを書くとAIの品質が上がります。';
    const jaRuns = tokenizeSentenceWithHighlights(jaText, highlights);
    expect(jaRuns.map((r) => r.text).join('')).toBe(jaText);
    expect(jaRuns.filter((r) => r.highlightTone).map((r) => r.text)).toEqual(['Prompt', 'AI']);
  });
});

describe('Academy Subtitle Dock — Unified Frame DOM, Typography & Anti-Clutter Regression', () => {
  it('renders unified media frame with unobstructed video stage and integrated subtitle dock outside <video>', () => {
    const html = renderToStaticMarkup(
      React.createElement(AcademyVideoPlayer, {
        videoAsset: SAMPLE_VIDEO_ASSET,
        locale: 'en-US',
        lessonTitle: 'What Is Vibe Coding?',
        onContinueToExercise: () => {},
      })
    );

    expect(html).toContain('data-testid="academy-media-frame"');
    expect(html).toContain('class="academy-media-frame has-subtitle-dock"');
    expect(html).toContain('data-testid="video-stage-container"');
    expect(html).toContain('data-testid="academy-subtitle-bar"');
    expect(html).toContain('class="academy-subtitle-dock academy-subtitle-bar"');

    // No subtitle overlay inside video stage
    expect(html).not.toContain('kinetic-subtitle-overlay');
    expect(html).not.toContain('DYNAMIC SUBTITLE');
    expect(html).not.toContain('CURRENT CAPTION');

    // Simplified Academy controls strictly preserved (no removed controls re-introduced)
    expect(html).toContain('data-testid="video-play-toggle"');
    expect(html).toContain('data-testid="video-seek-slider"');
    expect(html).toContain('data-testid="video-mute-toggle"');
    expect(html).toContain('data-testid="video-subtitles-toggle"');
    expect(html).toContain('data-testid="video-continue-exercise-btn"');
    expect(html).not.toContain('video-speed-btn');
    expect(html).not.toContain('video-theater-toggle');
    expect(html).not.toContain('video-fullscreen-toggle');
    expect(html).not.toContain('Scenes:');
  });

  it('renders authoritative word progression & semantic keyword tones for en-US / vi-VN and paused cursor state', () => {
    const seg = SAMPLE_MANIFEST.segments[0];
    const enCue = resolveLocalizedSubtitleCue('sample_prompt_craft', seg, 'en-US');

    // Playing at 1.5s -> 'Prompt' (1.3..1.9) is active word with blue keyword tone
    const playingHtml = renderToStaticMarkup(
      React.createElement(AcademySubtitleDock, {
        activeLocale: 'en-US',
        activeSegment: seg,
        resolvedCue: enCue,
        currentTime: 1.5,
        playing: true,
        metaLoading: false,
        loadingLabel: 'Loading subtitles…',
      })
    );

    expect(playingHtml).toContain('data-sub-timing="word"');
    expect(playingHtml).toContain('data-sub-state="playing"');
    expect(playingHtml).toContain('academy-subtitle-word is-spoken is-active is-keyword tone-blue');
    expect(playingHtml).toContain('is-upcoming');

    // Paused at 2.3s -> 'AI' (2.1..2.5) holds paused focus while full sentence remains readable
    const pausedHtml = renderToStaticMarkup(
      React.createElement(AcademySubtitleDock, {
        activeLocale: 'en-US',
        activeSegment: seg,
        resolvedCue: enCue,
        currentTime: 2.3,
        playing: false,
        metaLoading: false,
        loadingLabel: 'Loading subtitles…',
      })
    );

    expect(pausedHtml).toContain('data-sub-state="paused"');
    expect(pausedHtml).toContain('is-paused-focus is-keyword tone-violet');
    expect(pausedHtml).not.toContain('is-upcoming');
  });

  it('renders clean sentence cues with locale typography hooks for Japanese, Korean, Thai, and long translations', () => {
    const firstManifest = loadAllVideoManifests()[0];
    const seg: DynamicSubtitleSegment = firstManifest.manifest.segments[0];

    const localesToCheck: SupportedLocale[] = ['ja-JP', 'ko-KR', 'th-TH', 'de-DE', 'zh-CN'];
    for (const loc of localesToCheck) {
      const cue = resolveLocalizedSubtitleCue(firstManifest.slug, seg, loc);
      const html = renderToStaticMarkup(
        React.createElement(AcademySubtitleDock, {
          activeLocale: loc,
          activeSegment: seg,
          resolvedCue: cue,
          currentTime: (seg.startSec + seg.endSec) / 2,
          playing: true,
          metaLoading: false,
          loadingLabel: 'Loading…',
        })
      );

      expect(html).toContain(`lang="${loc}"`);
      expect(html).toContain(`data-sub-locale="${loc}"`);
      expect(html).toContain('data-sub-timing="sentence"');
      expect(html).toContain('data-testid="academy-subtitle-cue"');
      expect(html).not.toContain('academy-subtitle-word');
      if (loc === 'ja-JP' || loc === 'zh-CN' || loc === 'th-TH' || loc === 'ko-KR') {
        expect(html).toContain('is-cjk');
      }
      if (loc === 'ko-KR') {
        expect(html).toContain('is-ko');
      }
    }
  });
});

describe('Academy Subtitle Dock — Unified Frame, Light/Dark & Responsive CSS Invariants', () => {
  const css = fs.readFileSync(INDEX_CSS_PATH, 'utf8');

  it('defines unified media frame, stable dock height, Light & Dark themes, reduced motion, and responsive breakpoints without line-clamp clipping', () => {
    expect(css).toContain('.academy-media-frame');
    expect(css).toContain('.academy-subtitle-dock');
    expect(css).toContain('.academy-subtitle-seam-progress');
    expect(css).toContain('min-height: 64px;');
    expect(css).toContain(':root[data-theme="dark"] .academy-media-frame');
    expect(css).toContain(':root[data-theme="dark"] .academy-subtitle-dock');
    expect(css).toContain(':root[data-theme="dark"] .academy-subtitle-word.is-keyword.tone-blue');
    expect(css).toContain('@keyframes academyCueEnter');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('@media (max-width: 720px)');
    expect(css).toContain('@media (max-width: 480px)');

    // Extract the Academy subtitle CSS region and confirm zero destructive line-clamp truncation
    const startIdx = css.indexOf('.academy-media-frame');
    const endIdx = css.indexOf('.academy-video-error');
    expect(startIdx).toBeGreaterThan(-1);
    expect(endIdx).toBeGreaterThan(startIdx);
    const academyRegion = css.slice(startIdx, endIdx);
    expect(academyRegion).not.toContain('-webkit-line-clamp');
    expect(academyRegion).not.toContain('text-overflow: ellipsis');
  });
});
