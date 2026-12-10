import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ACADEMY_LESSONS,
  ANCHOR_LESSON_VIDEOS,
  getQuestionsForLesson,
  resolveVideoForLesson,
} from '..';
import type { VideoStoryboardManifest } from '../types';
import { createInitialState, fastForwardGameSimulation } from '../../../engine/simulation';

const ROOT_DIR = path.resolve(__dirname, '../../../../');
const VIDEOS_DIR = path.join(ROOT_DIR, 'public/academy/videos');
const STORYBOARDS_FILE = path.join(ROOT_DIR, 'public/academy/storyboards.json');

const PRIORITY_LESSON_IDS = [
  'lesson_ai_l1_foundations',
  'lesson_ai_l2_models',
  'lesson_tokens_context',
  'lesson_context_window',
  'lesson_tech_m1_programming',
  'lesson_tech_m2_web',
  'lesson_tech_m4_backend',
  'lesson_rag_agents',
  'lesson_prompt_eng',
  'lesson_design_m1_foundations',
  'lesson_ui_hierarchy',
  'lesson_design_m6_responsive',
  'lesson_tech_m6_architecture',
  'lesson_hallucination',
];

describe('Academy Video Experience Redesign — QA & Acceptance (Phase 13)', () => {
  const now = Date.UTC(2026, 6, 1, 9, 0, 0);

  it('13A & 13B: All 15 bespoke cinematic videos have valid MP4s, .meta.json storyboards, synchronized EN+VI word timings, and keyword highlights', () => {
    expect(existsSync(STORYBOARDS_FILE)).toBe(true);
    const sbIndex = JSON.parse(readFileSync(STORYBOARDS_FILE, 'utf-8'));
    expect(sbIndex.videoCount).toBe(15);
    expect(sbIndex.videos).toHaveLength(15);

    const uniqueSlugs = Array.from(
      new Set(
        Object.values(ANCHOR_LESSON_VIDEOS).map((a) =>
          path.basename(a.mp4Path, '.mp4')
        )
      )
    );
    expect(uniqueSlugs).toHaveLength(15);

    for (const slug of uniqueSlugs) {
      const mp4File = path.join(VIDEOS_DIR, `${slug}.mp4`);
      const metaFile = path.join(VIDEOS_DIR, `${slug}.meta.json`);
      const enVtt = path.join(VIDEOS_DIR, `${slug}.en.vtt`);
      const viVtt = path.join(VIDEOS_DIR, `${slug}.vi.vtt`);

      expect(existsSync(mp4File)).toBe(true);
      const mp4Stat = statSync(mp4File);
      expect(mp4Stat.size).toBeGreaterThan(80_000);
      expect(mp4Stat.size).toBeLessThan(3_000_000);

      const header = readFileSync(mp4File).subarray(0, 12).toString('latin1');
      expect(header).toContain('ftyp');

      expect(existsSync(metaFile)).toBe(true);
      const manifest = JSON.parse(
        readFileSync(metaFile, 'utf-8')
      ) as VideoStoryboardManifest;
      expect(manifest.contentVersion).toBeGreaterThanOrEqual(2);
      expect(manifest.aspectRatio).toBe('16:9');
      expect(manifest.fps).toBe(24);
      expect(manifest.durationSec).toBeGreaterThan(10);
      expect(manifest.chapters.length).toBeGreaterThanOrEqual(3);
      expect(manifest.segments.length).toBeGreaterThanOrEqual(3);

      let hasKeywordMarker = false;
      let prevEnd = 0;
      for (const seg of manifest.segments) {
        expect(seg.startSec).toBeGreaterThanOrEqual(prevEnd - 0.1);
        expect(seg.endSec).toBeGreaterThan(seg.startSec);
        expect(seg.en.words.length).toBeGreaterThanOrEqual(2);
        expect(seg.vi.words.length).toBeGreaterThanOrEqual(2);
        for (const w of seg.en.words) {
          expect(w.endSec).toBeGreaterThan(w.startSec);
          if (w.isKeyword && w.highlight) hasKeywordMarker = true;
        }
        prevEnd = seg.endSec;
      }
      expect(hasKeywordMarker).toBe(true);

      expect(existsSync(enVtt)).toBe(true);
      expect(existsSync(viVtt)).toBe(true);
      expect(readFileSync(enVtt, 'utf-8').startsWith('WEBVTT')).toBe(true);
      expect(readFileSync(viVtt, 'utf-8').startsWith('WEBVTT')).toBe(true);
    }
  });

  it('13C & 13D: Priority Phase-12 lessons resolve to dedicated clips with exercises, and passive playback/time never grants mastery', () => {
    for (const lid of PRIORITY_LESSON_IDS) {
      const lesson = ACADEMY_LESSONS.find((l) => l.id === lid);
      expect(lesson).toBeDefined();
      const asset = resolveVideoForLesson(lesson!);
      expect(asset.isDedicatedClip).toBe(true);
      expect(asset.metaPath.endsWith('.meta.json')).toBe(true);
      expect(getQuestionsForLesson(lid).length).toBeGreaterThanOrEqual(1);
    }

    // All 42 Academy lessons resolve to valid assets cleanly
    for (const lesson of ACADEMY_LESSONS) {
      const resolved = resolveVideoForLesson(lesson);
      expect(resolved.aspectRatio).toBe('16:9');
      expect(resolved.contentVersion).toBe(2);
    }

    const st = createInitialState(now, 'en');
    const ff = fastForwardGameSimulation(st, 72 * 60, now).state;
    expect(Object.keys(ff.academy.conceptMastery)).toHaveLength(0);
  });
});
