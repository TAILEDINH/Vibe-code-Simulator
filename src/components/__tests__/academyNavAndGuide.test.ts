import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ANCHOR_LESSON_VIDEOS } from '../../core/academy';
import { GUIDE_TOPIC_MAP } from '../../core/guide';
import { AcademyVideoPlayer } from '../AcademyVideoPlayer';

describe('Academy Navigation Gate & Guide Centralization', () => {
  it('hides the Next button on first-time viewing (lessonCompleted=false) without removing layout slot', () => {
    const html = renderToString(
      React.createElement(AcademyVideoPlayer, {
        videoAsset: ANCHOR_LESSON_VIDEOS.lesson_ai_l1_foundations,
        locale: 'en-US',
        lessonTitle: 'What Is AI?',
        lessonCompleted: false,
        onContinueToExercise: () => undefined,
      })
    );
    expect(html).toContain('data-testid="video-continue-exercise-btn"');
    expect(html).toContain('data-next-visible="false"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('visibility:hidden');
  });

  it('shows the Next button immediately when replaying an already-completed lesson (lessonCompleted=true)', () => {
    const html = renderToString(
      React.createElement(AcademyVideoPlayer, {
        videoAsset: ANCHOR_LESSON_VIDEOS.lesson_ai_l1_foundations,
        locale: 'vi-VN',
        lessonTitle: 'AI là gì?',
        lessonCompleted: true,
        onContinueToExercise: () => undefined,
      })
    );
    expect(html).toContain('data-testid="video-continue-exercise-btn"');
    expect(html).toContain('data-next-visible="true"');
    expect(html).toContain('aria-hidden="false"');
    expect(html).toContain('visibility:visible');
  });

  it('centralizes AI credit overages explanation and 80,000 + 40,000 boundary example inside Guide', () => {
    const topic = GUIDE_TOPIC_MAP.tokens_api_credit;
    expect(topic).toBeDefined();
    expect(topic.stepsEn.join(' ')).toContain('Enable AI credit overages');
    expect(topic.stepsEn.join(' ')).toContain('80,000');
    expect(topic.stepsEn.join(' ')).toContain('40,000');
    expect(topic.stepsVi.join(' ')).toContain('80.000');
    expect(topic.stepsVi.join(' ')).toContain('40.000');
  });
});
