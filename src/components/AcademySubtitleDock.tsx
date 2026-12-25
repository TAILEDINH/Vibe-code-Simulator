import { useMemo } from 'react';
import type { SupportedLocale } from '../i18n/types';
import type { DynamicSubtitleSegment } from '../core/academy/types';
import {
  computeSegmentProgress,
  tokenizeSentenceWithHighlights,
  type ResolvedSubtitleCue,
} from '../core/academy/subtitleTranslations';

interface AcademySubtitleDockProps {
  activeLocale: SupportedLocale;
  activeSegment: DynamicSubtitleSegment | null;
  resolvedCue: ResolvedSubtitleCue | null;
  currentTime: number;
  playing: boolean;
  metaLoading: boolean;
  loadingLabel: string;
}

const CJK_OR_THAI_LOCALES = new Set<SupportedLocale>([
  'zh-CN',
  'zh-TW',
  'ja-JP',
  'ko-KR',
  'th-TH',
]);

export function AcademySubtitleDock({
  activeLocale,
  activeSegment,
  resolvedCue,
  currentTime,
  playing,
  metaLoading,
  loadingLabel,
}: AcademySubtitleDockProps) {
  const isCjkOrThai = CJK_OR_THAI_LOCALES.has(activeLocale);
  const isKorean = activeLocale === 'ko-KR';
  const progress = computeSegmentProgress(activeSegment, currentTime);

  const sentenceRuns = useMemo(() => {
    if (!resolvedCue || resolvedCue.timingMode !== 'sentence' || !resolvedCue.text) {
      return [];
    }
    return tokenizeSentenceWithHighlights(resolvedCue.text, resolvedCue.highlights);
  }, [resolvedCue]);

  const textLength = resolvedCue?.text.length ?? 0;
  const isLongCue = isCjkOrThai ? textLength > 42 : textLength > 112;

  const cueState = metaLoading
    ? 'loading'
    : activeSegment && resolvedCue && resolvedCue.text
    ? playing
      ? 'playing'
      : 'paused'
    : 'empty';

  return (
    <div
      className="academy-subtitle-dock academy-subtitle-bar"
      data-testid="academy-subtitle-bar"
      data-sub-locale={activeLocale}
      data-sub-timing={resolvedCue?.timingMode ?? 'idle'}
      data-sub-state={cueState}
      lang={activeLocale}
      aria-live="polite"
      aria-atomic="true"
    >
      {/* Ultra-subtle authoritative segment progress hairline integrated into the video/dock seam */}
      <div className="academy-subtitle-seam-progress" aria-hidden="true">
        <span
          className={`academy-subtitle-seam-fill${activeSegment ? ' is-visible' : ''}`}
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <div className="academy-subtitle-viewport">
        {metaLoading ? (
          <span className="academy-subtitle-muted">{loadingLabel}</span>
        ) : resolvedCue && resolvedCue.text && activeSegment ? (
          <div
            key={`${activeSegment.id}_${activeLocale}`}
            className={`academy-subtitle-text${isCjkOrThai ? ' is-cjk' : ''}${
              isKorean ? ' is-ko' : ''
            }${isLongCue ? ' is-long' : ''}${playing ? ' is-playing' : ' is-paused'}`}
            data-testid="academy-subtitle-cue"
            data-segment-id={activeSegment.id}
          >
            {resolvedCue.timingMode === 'word' && resolvedCue.words.length > 0 ? (
              resolvedCue.words.map((w, idx) => {
                const isActiveWord =
                  playing &&
                  currentTime >= w.startSec - 0.04 &&
                  currentTime <= w.endSec + 0.08;
                const isPausedCursor =
                  !playing &&
                  currentTime > 0 &&
                  currentTime >= w.startSec - 0.04 &&
                  currentTime <= w.endSec + 0.08;
                const isSpoken = !playing || currentTime >= w.startSec - 0.04;
                const tone = w.highlight ?? (w.isKeyword ? 'blue' : undefined);

                return (
                  <span
                    key={`${activeSegment.id}_${idx}`}
                    className={`academy-subtitle-word${isSpoken ? ' is-spoken' : ' is-upcoming'}${
                      isActiveWord ? ' is-active' : ''
                    }${isPausedCursor ? ' is-paused-focus' : ''}${
                      tone ? ` is-keyword tone-${tone}` : ''
                    }`}
                  >
                    {w.text}
                  </span>
                );
              })
            ) : (
              sentenceRuns.map((run, idx) =>
                run.highlightTone ? (
                  <span
                    key={`${activeSegment.id}_run_${idx}`}
                    className={`academy-subtitle-keyword tone-${run.highlightTone}`}
                  >
                    {run.text}
                  </span>
                ) : (
                  <span key={`${activeSegment.id}_run_${idx}`}>{run.text}</span>
                )
              )
            )}
          </div>
        ) : (
          <span className="academy-subtitle-placeholder" aria-hidden="true">
            &nbsp;
          </span>
        )}
      </div>
    </div>
  );
}
