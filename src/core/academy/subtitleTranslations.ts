import { normalizeLocale } from '../../i18n/locales';
import type { Locale, SupportedLocale } from '../../i18n/types';
import type {
  DynamicSubtitleSegment,
  DynamicSubtitleWord,
  SubtitleHighlightTone,
  VideoStoryboardManifest,
} from './types';
import {
  LESSON_SUBTITLE_TRANSLATIONS,
  type ExtraSubtitleLocale,
  type VideoSubtitleDictionary,
} from './subtitleTranslationsLessons';
import { GLOSSARY_SUBTITLE_TRANSLATIONS } from './subtitleTranslationsGlossary';

export const ALL_VIDEO_SUBTITLE_TRANSLATIONS: VideoSubtitleDictionary = {
  ...LESSON_SUBTITLE_TRANSLATIONS,
  ...GLOSSARY_SUBTITLE_TRANSLATIONS,
};

export function extractVideoSlug(videoIdOrPath: string): string {
  const cleaned = videoIdOrPath.trim();
  if (cleaned.startsWith('vid_')) {
    return cleaned.slice(4);
  }
  const match = cleaned.match(/([^/\\]+)\.(?:meta\.json|mp4|vtt)$/i);
  if (match && match[1]) {
    return match[1].replace(/\.(en|vi)$/i, '');
  }
  return cleaned;
}

export interface SubtitleHighlightTerm {
  text: string;
  tone: SubtitleHighlightTone;
}

export interface SentenceTokenRun {
  text: string;
  highlightTone?: SubtitleHighlightTone;
}

export interface ResolvedSubtitleCue {
  locale: SupportedLocale;
  text: string;
  words: DynamicSubtitleWord[];
  /**
   * Authoritative timing granularity available for this locale:
   * - 'word': genuine per-word timestamps from `.meta.json` (en-US, vi-VN)
   * - 'sentence': authoritative segment-level `[startSec, endSec]` timing (13 translated locales)
   */
  timingMode: 'word' | 'sentence';
  usesWordHighlighting: boolean;
  /** Selective technical/concept terms derived strictly from the segment's authoritative keyword metadata. */
  highlights: SubtitleHighlightTerm[];
}

const DEFAULT_KEYWORD_TONE: SubtitleHighlightTone = 'blue';
const MAX_SELECTIVE_HIGHLIGHTS = 3;

function stripEdgePunctuation(raw: string): string {
  return raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

/**
 * Extracts curated keyword emphasis metadata strictly from the segment's authoritative `.meta.json`
 * word list without fabricating additional keywords.
 */
function extractAuthoritativeHighlights(
  segment: DynamicSubtitleSegment
): SubtitleHighlightTerm[] {
  const sourceWords = segment.en?.words ?? [];
  const seen = new Set<string>();
  const terms: SubtitleHighlightTerm[] = [];

  for (const w of sourceWords) {
    if (!w.isKeyword && !w.highlight) continue;
    const cleaned = stripEdgePunctuation(w.text).trim();
    if (cleaned.length < 2) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    terms.push({
      text: cleaned,
      tone: w.highlight ?? DEFAULT_KEYWORD_TONE,
    });
    if (terms.length >= MAX_SELECTIVE_HIGHLIGHTS) break;
  }

  return terms;
}

/**
 * Splits a sentence-timed subtitle into plain text and selectively highlighted technical terms
 * when an authoritative keyword appears verbatim in the localized text (e.g., AI, API, Prompt,
 * Token, RAG, QA, Agent, MVP, UI/UX). Never alters glyphs or invents timing data.
 */
export function tokenizeSentenceWithHighlights(
  text: string,
  highlights: SubtitleHighlightTerm[]
): SentenceTokenRun[] {
  if (!text) return [];
  if (!highlights || highlights.length === 0) {
    return [{ text }];
  }

  // Match longer terms first; enforce ASCII-letter boundaries so substrings inside ordinary words never match
  const sorted = [...highlights].sort((a, b) => b.text.length - a.text.length);
  const matches: Array<{ start: number; end: number; tone: SubtitleHighlightTone }> = [];
  const lowerText = text.toLowerCase();

  for (const item of sorted) {
    if (matches.length >= MAX_SELECTIVE_HIGHLIGHTS) break;
    const needle = item.text.toLowerCase();
    if (needle.length < 2) continue;

    let searchFrom = 0;
    while (searchFrom < lowerText.length) {
      const idx = lowerText.indexOf(needle, searchFrom);
      if (idx === -1) break;
      const end = idx + needle.length;

      const beforeChar = idx > 0 ? text[idx - 1] : '';
      const afterChar = end < text.length ? text[end] : '';
      const isAsciiWord = /^[a-z0-9-]+$/i.test(needle);
      const beforeBlocked = isAsciiWord && /[a-z0-9]/i.test(beforeChar);
      const afterBlocked = isAsciiWord && /[a-z0-9]/i.test(afterChar);

      const overlaps = matches.some((m) => !(end <= m.start || idx >= m.end));

      if (!beforeBlocked && !afterBlocked && !overlaps) {
        matches.push({ start: idx, end, tone: item.tone });
        break; // Highlight at most once per distinct concept to keep presentation calm
      }
      searchFrom = idx + 1;
    }
  }

  if (matches.length === 0) {
    return [{ text }];
  }

  matches.sort((a, b) => a.start - b.start);
  const runs: SentenceTokenRun[] = [];
  let cursor = 0;

  for (const m of matches) {
    if (m.start > cursor) {
      runs.push({ text: text.slice(cursor, m.start) });
    }
    runs.push({
      text: text.slice(m.start, m.end),
      highlightTone: m.tone,
    });
    cursor = m.end;
  }

  if (cursor < text.length) {
    runs.push({ text: text.slice(cursor) });
  }

  return runs;
}

/**
 * Resolves the active subtitle segment strictly from authoritative `.meta.json` timestamps.
 * - During playback or seek: displays a segment strictly within its `[startSec, endSec]` window
 *   and cleanly clears during silent gaps or after the final cue ends.
 * - Initial paused frame (`currentTime === 0 && !playing`): previews the opening segment so the
 *   player immediately communicates readable context before Play is pressed.
 */
export function resolveActiveSubtitleSegment(
  manifest: VideoStoryboardManifest | null,
  currentTime: number,
  playing: boolean
): DynamicSubtitleSegment | null {
  if (!manifest || manifest.segments.length === 0) {
    return null;
  }

  const exact = manifest.segments.find(
    (seg) => currentTime >= seg.startSec - 0.05 && currentTime <= seg.endSec + 0.12
  );
  if (exact) return exact;

  // Initial resting state at 0:00 before playback starts shows the opening cue cleanly
  if (!playing && currentTime <= manifest.segments[0].startSec) {
    return manifest.segments[0];
  }

  return null;
}

/**
 * Computes clamped `[0, 1]` playback progress within a segment using authoritative timestamps only.
 */
export function computeSegmentProgress(
  segment: DynamicSubtitleSegment | null,
  currentTime: number
): number {
  if (!segment) return 0;
  const span = segment.endSec - segment.startSec;
  if (!Number.isFinite(span) || span <= 0.01) return 0;
  const raw = (currentTime - segment.startSec) / span;
  return Math.max(0, Math.min(1, raw));
}

/**
 * Resolves a localized subtitle cue for all 15 supported locales:
 * - Preserves authoritative per-word timing and keyword metadata for `en-US` and `vi-VN`.
 * - Uses honest authoritative sentence-level timing (zero invented per-word timestamps)
 *   for the 13 translated locales, preserving selective concept emphasis where terms appear.
 */
export function resolveLocalizedSubtitleCue(
  videoSlugOrId: string,
  segment: DynamicSubtitleSegment,
  locale: Locale
): ResolvedSubtitleCue {
  const norm = normalizeLocale(locale);
  const highlights = extractAuthoritativeHighlights(segment);

  if (norm === 'en-US') {
    const words = segment.en?.words ?? [];
    return {
      locale: norm,
      text: segment.en?.text ?? '',
      words,
      timingMode: words.length > 0 ? 'word' : 'sentence',
      usesWordHighlighting: words.length > 0,
      highlights,
    };
  }

  if (norm === 'vi-VN') {
    const words = segment.vi?.words ?? [];
    return {
      locale: norm,
      text: segment.vi?.text ?? segment.en?.text ?? '',
      words,
      timingMode: words.length > 0 ? 'word' : 'sentence',
      usesWordHighlighting: words.length > 0,
      highlights,
    };
  }

  const slug = extractVideoSlug(videoSlugOrId);
  const segEntry = ALL_VIDEO_SUBTITLE_TRANSLATIONS[slug]?.[segment.id];
  let translatedText = '';
  if (segEntry) {
    if (norm === 'es-419') {
      translatedText = segEntry['es-419'] ?? segEntry['es-ES'];
    } else {
      translatedText = segEntry[norm as ExtraSubtitleLocale];
    }
  }

  const finalText = translatedText || segment.en?.text || '';

  return {
    locale: norm,
    text: finalText,
    words: [],
    timingMode: 'sentence',
    usesWordHighlighting: false,
    highlights,
  };
}
