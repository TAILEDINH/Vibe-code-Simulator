import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioManager } from '../core/audio/audioManager';
import {
  ArrowRight,
  Captions,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { isVietnameseLocale, normalizeLocale } from '../i18n/locales';
import { getSimplifiedUi } from '../i18n/simplifiedUiCopy';
import {
  resolveActiveSubtitleSegment,
  resolveLocalizedSubtitleCue,
} from '../core/academy/subtitleTranslations';
import type {
  DynamicSubtitleSegment,
  LessonVideoAsset,
  VideoStoryboardManifest,
} from '../core/academy/types';
import { Locale } from '../i18n/types';
import {
  formatComboForDisplay,
  getEffectivePrimaryCombo,
  shortcutManager,
} from '../core/shortcuts';
import { AcademySubtitleDock } from './AcademySubtitleDock';

interface AcademyVideoPlayerProps {
  videoAsset: LessonVideoAsset;
  locale: Locale;
  lessonTitle?: string;
  learningObjective?: string;
  transcriptVi?: string;
  transcriptEn?: string;
  initialSeekSec?: number | null;
  /** True when the learner has already completed this lesson (saved progress); keeps Next visible during replay. */
  lessonCompleted?: boolean;
  /** Fired strictly when the HTMLVideoElement emits `ended`. */
  onVideoEnded?: () => void;
  onContinueToExercise?: () => void;
}

export function AcademyVideoPlayer({
  videoAsset,
  locale,
  lessonTitle,
  initialSeekSec = null,
  lessonCompleted = false,
  onVideoEnded,
  onContinueToExercise,
}: AcademyVideoPlayerProps) {
  const activeLocale = normalizeLocale(locale);
  const isVi = isVietnameseLocale(activeLocale);
  const copy = getSimplifiedUi(activeLocale).academy;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [manifest, setManifest] = useState<VideoStoryboardManifest | null>(null);
  const [metaLoading, setMetaLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(videoAsset.durationSec || 28);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const canAdvance = Boolean(lessonCompleted || videoEnded);

  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;

  // Duck background music while instructional video narration is actively playing
  const narrationHeldRef = useRef(false);
  useEffect(() => {
    if (playing && !narrationHeldRef.current) {
      narrationHeldRef.current = true;
      audioManager.setNarrationActive(true);
    } else if (!playing && narrationHeldRef.current) {
      narrationHeldRef.current = false;
      audioManager.setNarrationActive(false);
    }
  }, [playing]);

  useEffect(() => {
    return () => {
      if (narrationHeldRef.current) {
        narrationHeldRef.current = false;
        audioManager.setNarrationActive(false);
      }
    };
  }, []);

  // Keep HTMLVideoElement volume & muted state synchronized
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.volume = Math.max(0, Math.min(1, volume));
    vid.muted = muted || volume <= 0;
  }, [volume, muted, videoAsset.mp4Path]);

  // Lazy-fetch dynamic subtitle storyboard manifest when the lesson video opens
  useEffect(() => {
    let cancelled = false;
    setManifest(null);
    if (!videoAsset.metaPath) return undefined;
    setMetaLoading(true);
    fetch(videoAsset.metaPath)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: VideoStoryboardManifest | null) => {
        if (cancelled) return;
        if (data && Array.isArray(data.segments)) {
          setManifest(data);
          if (Number.isFinite(data.durationSec) && data.durationSec > 0) {
            setDuration(data.durationSec);
          }
        }
      })
      .catch(() => {
        // Gracefully tolerate missing meta JSON in test/offline environments
      })
      .finally(() => {
        if (!cancelled) setMetaLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [videoAsset.metaPath]);

  // Keep native browser VTT tracks disabled so captions render exclusively in the integrated dock below
  const disableNativeTracks = useCallback(() => {
    const vid = videoRef.current;
    if (!vid || !vid.textTracks) return;
    for (let i = 0; i < vid.textTracks.length; i += 1) {
      vid.textTracks[i].mode = 'disabled';
    }
  }, []);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setHasError(false);
    setVideoEnded(false);
    setDuration(videoAsset.durationSec || 28);
    const tId = window.setTimeout(disableNativeTracks, 120);
    return () => window.clearTimeout(tId);
  }, [videoAsset.mp4Path, videoAsset.durationSec, disableNativeTracks]);

  useEffect(() => {
    if (initialSeekSec === null || initialSeekSec === undefined) return;
    const vid = videoRef.current;
    if (!vid) return;
    const target = Math.max(0, initialSeekSec);
    vid.currentTime = target;
    setCurrentTime(target);
  }, [initialSeekSec, videoAsset.mp4Path]);

  // Smooth sync loop for active subtitle timing during playback (cleaned up reliably on pause/unmount)
  useEffect(() => {
    if (!playing) return undefined;
    let rafId = 0;
    const pump = () => {
      const vid = videoRef.current;
      if (vid) {
        setCurrentTime(vid.currentTime);
      }
      rafId = window.requestAnimationFrame(pump);
    };
    rafId = window.requestAnimationFrame(pump);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing]);

  const togglePlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play().catch(() => setPlaying(false));
    } else {
      vid.pause();
    }
  }, []);

  const handleSeek = useCallback(
    (nextSec: number) => {
      const vid = videoRef.current;
      const clamped = Math.max(0, Math.min(duration, nextSec));
      if (vid) {
        vid.currentTime = clamped;
      }
      setCurrentTime(clamped);
    },
    [duration]
  );

  // Register contextual Academy video playback shortcuts once (active ONLY while player has focus)
  useEffect(() => {
    const unsubs = [
      shortcutManager.registerHandler('academy.video_toggle_play', () => {
        togglePlay();
        return true;
      }),
      shortcutManager.registerHandler('academy.video_seek_back', () => {
        const cur = videoRef.current?.currentTime ?? currentTimeRef.current;
        handleSeek(cur - 5);
        return true;
      }),
      shortcutManager.registerHandler('academy.video_seek_forward', () => {
        const cur = videoRef.current?.currentTime ?? currentTimeRef.current;
        handleSeek(cur + 5);
        return true;
      }),
      shortcutManager.registerHandler('academy.video_restart', () => {
        handleSeek(0);
        return true;
      }),
      shortcutManager.registerHandler('academy.video_toggle_mute', () => {
        setMuted((m) => !m);
        return true;
      }),
      shortcutManager.registerHandler('academy.video_toggle_captions', () => {
        setSubtitlesEnabled((prev) => !prev);
        return true;
      }),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [togglePlay, handleSeek]);

  const formatTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  };

  const activeSegment: DynamicSubtitleSegment | null = useMemo(() => {
    if (!subtitlesEnabled) return null;
    return resolveActiveSubtitleSegment(manifest, currentTime, playing);
  }, [manifest, subtitlesEnabled, currentTime, playing]);

  const resolvedCue = useMemo(() => {
    if (!activeSegment || !subtitlesEnabled) return null;
    return resolveLocalizedSubtitleCue(
      videoAsset.videoId || videoAsset.metaPath || '',
      activeSegment,
      activeLocale
    );
  }, [activeSegment, subtitlesEnabled, videoAsset.videoId, videoAsset.metaPath, activeLocale]);

  const displayTitle = lessonTitle || (isVi ? videoAsset.titleVi : videoAsset.titleEn);

  const overrides = shortcutManager.getOverrides();
  const playShortcutHint = formatComboForDisplay(
    getEffectivePrimaryCombo('academy.video_toggle_play', overrides)
  );
  const muteShortcutHint = formatComboForDisplay(
    getEffectivePrimaryCombo('academy.video_toggle_mute', overrides)
  );
  const captionsShortcutHint = formatComboForDisplay(
    getEffectivePrimaryCombo('academy.video_toggle_captions', overrides)
  );

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      data-academy-video-root="true"
      data-testid="academy-video-player"
      className="academy-video-shell"
    >
      {/* Clean Lesson Video Title (no production metadata) */}
      {displayTitle && (
        <div className="academy-video-header">
          <strong className="academy-video-title">{displayTitle}</strong>
        </div>
      )}

      {/* Unified Media Component: Unobstructed 16:9 Video + Flush Integrated Subtitle Dock */}
      <div
        className={`academy-media-frame${subtitlesEnabled ? ' has-subtitle-dock' : ''}`}
        data-testid="academy-media-frame"
      >
        <div
          className="academy-video-stage"
          data-testid="video-stage-container"
          onClick={() => {
            rootRef.current?.focus();
            togglePlay();
          }}
        >
          <video
            ref={videoRef}
            data-testid="lesson-video-element"
            src={videoAsset.mp4Path}
            poster={videoAsset.posterPlate}
            muted={muted || volume <= 0}
            playsInline
            preload="metadata"
            onLoadedMetadata={(e) => {
              const vid = e.currentTarget;
              if (Number.isFinite(vid.duration) && vid.duration > 0) {
                setDuration(vid.duration);
              }
              disableNativeTracks();
              if (initialSeekSec !== null && initialSeekSec !== undefined) {
                vid.currentTime = Math.max(0, initialSeekSec);
                setCurrentTime(Math.max(0, initialSeekSec));
              }
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onSeeked={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => {
              setPlaying(false);
              setVideoEnded(true);
              onVideoEnded?.();
            }}
            onError={() => setHasError(true)}
          >
            <track
              label="English"
              kind="subtitles"
              srcLang="en"
              src={videoAsset.subtitles.en}
            />
            <track
              label="Tiếng Việt"
              kind="subtitles"
              srcLang="vi"
              src={videoAsset.subtitles.vi}
            />
          </video>
        </div>

        {subtitlesEnabled && (
          <AcademySubtitleDock
            activeLocale={activeLocale}
            activeSegment={activeSegment}
            resolvedCue={resolvedCue}
            currentTime={currentTime}
            playing={playing}
            metaLoading={metaLoading}
            loadingLabel={copy.loadingSubtitles}
          />
        )}
      </div>

      {hasError && (
        <div className="academy-video-error">{copy.videoUnavailable}</div>
      )}

      {/* Essential Playback Controls + Distinct Next Primary CTA */}
      <div className="academy-video-controls">
        <button
          type="button"
          data-testid="video-play-toggle"
          className="btn btn-outline btn-sm"
          title={`${playing ? copy.pauseBtn : copy.playBtn} (${playShortcutHint})`}
          onClick={togglePlay}
        >
          {playing ? <Pause size={13} /> : <Play size={13} />}
          <span>{playing ? copy.pauseBtn : copy.playBtn}</span>
        </button>

        <input
          type="range"
          data-testid="video-seek-slider"
          min={0}
          max={Math.max(1, duration)}
          step={0.1}
          value={Math.min(currentTime, duration)}
          aria-label={copy.seekVideo}
          onChange={(e) => handleSeek(Number(e.target.value))}
          className="academy-video-seek"
        />

        <span className="mono academy-video-time">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <button
          type="button"
          data-testid="video-mute-toggle"
          className="btn btn-outline btn-sm"
          aria-label={muted || volume <= 0 ? copy.unmuteAudio : copy.muteAudio}
          title={`${muted || volume <= 0 ? copy.unmuteAudio : copy.muteAudio} (${muteShortcutHint})`}
          onClick={() => {
            if (muted || volume <= 0) {
              setMuted(false);
              if (volume <= 0) setVolume(1);
            } else {
              setMuted(true);
            }
          }}
        >
          {muted || volume <= 0 ? <VolumeX size={13} /> : <Volume2 size={13} />}
        </button>

        <input
          type="range"
          data-testid="video-volume-slider"
          min={0}
          max={1}
          step={0.05}
          value={muted ? 0 : volume}
          aria-label={isVi ? 'Âm lượng video' : 'Video volume'}
          onChange={(e) => {
            const nextVol = Number(e.target.value);
            setVolume(nextVol);
            setMuted(nextVol <= 0);
          }}
          style={{ width: 64, accentColor: 'var(--primary)', cursor: 'pointer' }}
        />

        <button
          type="button"
          data-testid="video-subtitles-toggle"
          aria-pressed={subtitlesEnabled}
          className={`btn btn-sm ${subtitlesEnabled ? 'btn-selected' : 'btn-outline'}`}
          onClick={() => setSubtitlesEnabled((prev) => !prev)}
          title={`${copy.subtitlesLabel} (${captionsShortcutHint})`}
        >
          <Captions size={13} />
          <span>{subtitlesEnabled ? copy.subtitlesOn : copy.subtitlesOff}</span>
        </button>

        {onContinueToExercise && (
          <button
            type="button"
            data-testid="video-continue-exercise-btn"
            data-next-visible={canAdvance ? 'true' : 'false'}
            aria-hidden={!canAdvance}
            tabIndex={canAdvance ? 0 : -1}
            className="btn btn-primary btn-sm academy-video-next-btn"
            style={{
              visibility: canAdvance ? 'visible' : 'hidden',
              pointerEvents: canAdvance ? 'auto' : 'none',
            }}
            onClick={() => {
              if (!canAdvance) return;
              onContinueToExercise();
            }}
          >
            <span>{copy.nextBtn}</span>
            <ArrowRight size={13} />
          </button>
        )}
      </div>
    </div>
  );
}
