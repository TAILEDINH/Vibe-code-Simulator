import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Captions,
  FileText,
  Gauge,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  DynamicSubtitleSegment,
  LessonVideoAsset,
  VideoStoryboardManifest,
} from '../core/academy/types';
import { Locale } from '../i18n/types';

interface AcademyVideoPlayerProps {
  videoAsset: LessonVideoAsset;
  locale: Locale;
  lessonTitle?: string;
  learningObjective?: string;
  transcriptVi: string;
  transcriptEn: string;
  initialSeekSec?: number | null;
  onContinueToExercise?: () => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;

export function AcademyVideoPlayer({
  videoAsset,
  locale,
  lessonTitle,
  learningObjective,
  transcriptVi,
  transcriptEn,
  initialSeekSec = null,
  onContinueToExercise,
}: AcademyVideoPlayerProps) {
  const isVi = locale === 'vi';
  const shellRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [manifest, setManifest] = useState<VideoStoryboardManifest | null>(null);
  const [metaLoading, setMetaLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(videoAsset.durationSec || 28);
  const [subtitleLang, setSubtitleLang] = useState<'en' | 'vi' | 'off'>(
    isVi ? 'vi' : 'en'
  );
  const [showTranscript, setShowTranscript] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Lazy-fetch dynamic subtitle + chapter storyboard manifest when the lesson video opens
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
        // Fallback to native metadata & VTT tracks if meta JSON unavailable
      })
      .finally(() => {
        if (!cancelled) setMetaLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [videoAsset.metaPath]);

  // Suppress duplicate native browser caption box while keeping <track> DOM elements mounted
  const syncTextTracks = useCallback((lang: 'en' | 'vi' | 'off') => {
    const vid = videoRef.current;
    if (!vid || !vid.textTracks) return;
    for (let i = 0; i < vid.textTracks.length; i += 1) {
      const tr = vid.textTracks[i];
      // Keep 'hidden' so cues stay accessible in textTracks while our kinetic overlay renders cleanly
      tr.mode = lang !== 'off' && tr.language === lang ? 'hidden' : 'disabled';
    }
  }, []);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setHasError(false);
    setDuration(videoAsset.durationSec || 28);
    const defaultLang = isVi ? 'vi' : 'en';
    setSubtitleLang(defaultLang);
    const tId = window.setTimeout(() => syncTextTracks(defaultLang), 120);
    return () => window.clearTimeout(tId);
  }, [videoAsset.mp4Path, videoAsset.durationSec, isVi, syncTextTracks]);

  useEffect(() => {
    syncTextTracks(subtitleLang);
  }, [subtitleLang, syncTextTracks]);

  // Jump to requested chapter/concept timestamp (e.g., returning from quiz explanation)
  useEffect(() => {
    if (initialSeekSec === null || initialSeekSec === undefined) return;
    const vid = videoRef.current;
    if (!vid) return;
    const target = Math.max(0, initialSeekSec);
    vid.currentTime = target;
    setCurrentTime(target);
  }, [initialSeekSec, videoAsset.mp4Path]);

  // 60fps synchronization loop for crisp word-by-word kinetic highlighting during playback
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

  // ESC exits Theater Mode before bubbling up to close the Academy window modal
  useEffect(() => {
    if (!theaterMode) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setTheaterMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [theaterMode]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.playbackRate = playbackRate;
      void vid.play().catch(() => setPlaying(false));
    } else {
      vid.pause();
    }
  };

  const handleReplay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    setCurrentTime(0);
    vid.playbackRate = playbackRate;
    void vid.play().catch(() => setPlaying(false));
  };

  const handleSeek = (nextSec: number) => {
    const vid = videoRef.current;
    const clamped = Math.max(0, Math.min(duration, nextSec));
    if (vid) {
      vid.currentTime = clamped;
    }
    setCurrentTime(clamped);
  };

  const cycleSpeed = () => {
    const curIdx = SPEED_OPTIONS.indexOf(
      playbackRate as (typeof SPEED_OPTIONS)[number]
    );
    const next = SPEED_OPTIONS[(curIdx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(next);
  };

  const toggleFullscreen = async () => {
    const shell = shellRef.current;
    if (!shell) return;
    try {
      if (!document.fullscreenElement) {
        await shell.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback seamlessly to Theater mode if OS/webview blocks Fullscreen API
      setTheaterMode((prev) => !prev);
    }
  };

  const formatTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  };

  // Resolve active kinetic subtitle segment & fallback opening segment when paused at 0s
  const activeSegment: DynamicSubtitleSegment | null = useMemo(() => {
    if (!manifest || subtitleLang === 'off' || manifest.segments.length === 0) {
      return null;
    }
    const exact = manifest.segments.find(
      (seg) => currentTime >= seg.startSec - 0.08 && currentTime <= seg.endSec + 0.12
    );
    if (exact) return exact;
    // Before playback starts (at t ~ 0), show first cue softly or between tight gaps keep closest recent
    if (currentTime < manifest.segments[0].startSec) {
      return manifest.segments[0];
    }
    const preceding = [...manifest.segments]
      .reverse()
      .find((seg) => seg.startSec <= currentTime);
    return preceding ?? manifest.segments[0];
  }, [manifest, subtitleLang, currentTime]);

  const activeChapter = useMemo(() => {
    const chaps = manifest?.chapters ?? videoAsset.chapters ?? [];
    if (chaps.length === 0) return null;
    return (
      chaps.find((c) => currentTime >= c.startSec && currentTime < c.endSec) ??
      chaps[0]
    );
  }, [manifest?.chapters, videoAsset.chapters, currentTime]);

  const activeWords = useMemo(() => {
    if (!activeSegment || subtitleLang === 'off') return [];
    const pack = subtitleLang === 'vi' ? activeSegment.vi : activeSegment.en;
    return pack?.words ?? [];
  }, [activeSegment, subtitleLang]);

  const chapters = manifest?.chapters ?? videoAsset.chapters ?? [];
  const darkSurface = theaterMode || isFullscreen;

  return (
    <div
      ref={shellRef}
      data-testid="academy-video-player"
      data-theater={theaterMode ? 'true' : 'false'}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      className={`academy-video-shell ${theaterMode ? 'academy-video-theater' : ''}`}
    >
      {/* Top Cinema Bar: Context + Chapter Indicator + Subtitle Language Switcher */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          {darkSurface && lessonTitle && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{
                  background: '#1e293b',
                  color: '#f8fafc',
                  borderColor: '#475569',
                }}
                onClick={() => setTheaterMode(false)}
              >
                <ArrowLeft size={13} />
                {isVi ? 'Quay lại Bài học' : 'Return to Lesson'}
              </button>
              <strong style={{ fontSize: 14.5, color: '#f8fafc' }}>
                {lessonTitle}
              </strong>
              {learningObjective && (
                <span style={{ fontSize: 12, color: '#94a3b8' }}>
                  • {learningObjective}
                </span>
              )}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 13.5, color: darkSurface ? '#F8FAFC' : 'var(--text-primary)' }}>
              {isVi ? videoAsset.titleVi : videoAsset.titleEn}
            </strong>
            <span
              className="mono"
              style={{
                fontSize: 10.5,
                color: darkSurface ? '#4ADE80' : 'var(--status-success-text)',
                background: darkSurface ? 'rgba(22, 163, 74, 0.16)' : 'var(--status-success-bg)',
                padding: '2px 8px',
                borderRadius: 6,
                border: `1px solid ${darkSurface ? 'rgba(34, 197, 94, 0.38)' : 'var(--status-success-border)'}`,
              }}
            >
              EN Voice · {Math.round(duration)}s
              {activeChapter ? ` · ${isVi ? activeChapter.titleVi : activeChapter.titleEn}` : ''}
            </span>
          </div>
        </div>

        {/* Subtitle Language Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          <Captions size={14} color={darkSurface ? '#94A3B8' : 'var(--text-muted)'} />
          <span style={{ fontSize: 11, fontWeight: 700, color: darkSurface ? '#CBD5E1' : 'var(--text-secondary)' }}>
            {isVi ? 'Phụ đề động:' : 'Dynamic Subtitles:'}
          </span>
          {(
            [
              { id: 'vi', label: 'Tiếng Việt' },
              { id: 'en', label: 'English' },
              { id: 'off', label: isVi ? 'Tắt' : 'Off' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`subtitle-btn-${opt.id}`}
              aria-pressed={subtitleLang === opt.id}
              className={`btn btn-sm ${
                subtitleLang === opt.id ? 'btn-primary' : 'btn-outline'
              }`}
              style={{
                fontSize: 11,
                padding: '3px 9px',
                ...(darkSurface && subtitleLang !== opt.id
                  ? { background: '#1e293b', color: '#e2e8f0', borderColor: '#475569' }
                  : {}),
              }}
              onClick={() => setSubtitleLang(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Prominent Full-Width 16:9 Cinema Stage + Synchronized Kinetic Subtitle Overlay */}
      <div
        className="academy-video-stage"
        data-testid="video-stage-container"
        onClick={togglePlay}
        style={{ cursor: 'pointer' }}
      >
        <video
          ref={videoRef}
          data-testid="lesson-video-element"
          src={videoAsset.mp4Path}
          poster={videoAsset.posterPlate}
          muted={muted}
          playsInline
          preload="metadata"
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            if (Number.isFinite(vid.duration) && vid.duration > 0) {
              setDuration(vid.duration);
            }
            vid.playbackRate = playbackRate;
            syncTextTracks(subtitleLang);
            if (initialSeekSec !== null && initialSeekSec !== undefined) {
              vid.currentTime = Math.max(0, initialSeekSec);
              setCurrentTime(Math.max(0, initialSeekSec));
            }
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onError={() => setHasError(true)}
        >
          <track
            label="English"
            kind="subtitles"
            srcLang="en"
            src={videoAsset.subtitles.en}
            default={!isVi}
          />
          <track
            label="Tiếng Việt"
            kind="subtitles"
            srcLang="vi"
            src={videoAsset.subtitles.vi}
            default={isVi}
          />
        </video>

        {/* Dynamic Word-by-Word Kinetic Subtitle Overlay */}
        {subtitleLang !== 'off' && activeSegment && activeWords.length > 0 && (
          <div
            key={activeSegment.id}
            data-testid="kinetic-subtitle-overlay"
            data-sub-lang={subtitleLang}
            className={`kinetic-subtitle-overlay ${
              activeSegment.placement === 'top' ? 'pos-top' : 'pos-bottom'
            }`}
          >
            <div className="kinetic-sub-pill">
              {activeWords.map((w, idx) => {
                const isActiveWord =
                  currentTime >= w.startSec - 0.04 && currentTime <= w.endSec + 0.08;
                const isSpoken = currentTime >= w.startSec - 0.04;
                const kwClass = w.highlight ? `kinetic-kw-${w.highlight}` : '';
                return (
                  <span
                    key={`${activeSegment.id}_${idx}_${w.text}`}
                    data-active={isActiveWord ? 'true' : 'false'}
                    data-keyword={w.isKeyword ? 'true' : 'false'}
                    className={`kinetic-word ${isSpoken ? 'kinetic-word-spoken' : ''} ${
                      isActiveWord ? 'kinetic-word-active' : ''
                    } ${kwClass}`}
                  >
                    {w.text}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {metaLoading && (
          <div
            style={{
              position: 'absolute',
              top: 10,
              right: 12,
              fontSize: 10.5,
              color: '#cbd5e1',
              background: 'rgba(15, 23, 42, 0.75)',
              padding: '3px 8px',
              borderRadius: 6,
            }}
          >
            {isVi ? 'Đang tải phụ đề...' : 'Loading captions...'}
          </div>
        )}
      </div>

      {hasError && (
        <div
          style={{
            fontSize: 11.5,
            color: darkSurface ? '#FDE68A' : 'var(--status-warning-text)',
            padding: '7px 10px',
            background: darkSurface ? 'rgba(245, 158, 11, 0.16)' : 'var(--status-warning-bg)',
            border: `1px solid ${darkSurface ? 'rgba(245, 158, 11, 0.42)' : 'var(--status-warning-border)'}`,
            borderRadius: 8,
          }}
        >
          {isVi
            ? 'Không thể phát luồng MP4 trực tiếp; bạn vẫn có thể mở Bản chép lời và Mô phỏng Tương tác đầy đủ bên dưới.'
            : 'Video stream unavailable in current context; full transcript and interactive simulation remain available below.'}
        </div>
      )}

      {/* Scene Chapter Pills */}
      {chapters.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: darkSurface ? '#CBD5E1' : 'var(--text-secondary)' }}>
            {isVi ? 'Cảnh:' : 'Scenes:'}
          </span>
          {chapters.map((ch) => {
            const isCur = activeChapter?.id === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                data-testid={`video-chapter-${ch.sceneNumber}`}
                className={`btn btn-sm ${isCur ? 'btn-primary' : 'btn-outline'}`}
                style={{
                  fontSize: 11,
                  padding: '2px 9px',
                  ...(darkSurface && !isCur
                    ? { background: '#1e293b', color: '#e2e8f0', borderColor: '#475569' }
                    : {}),
                }}
                onClick={() => {
                  handleSeek(ch.startSec + 0.05);
                  if (videoRef.current?.paused) {
                    void videoRef.current.play().catch(() => setPlaying(false));
                  }
                }}
              >
                {ch.sceneNumber}. {isVi ? ch.titleVi : ch.titleEn}
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Playback Controls: Play/Pause, Replay, Seek, Time, Speed, Mute, Transcript, Theater, Fullscreen, Exercise */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          data-testid="video-play-toggle"
          className="btn btn-primary btn-sm"
          onClick={togglePlay}
        >
          {playing ? <Pause size={13} /> : <Play size={13} />}
          {playing ? (isVi ? 'Tạm dừng' : 'Pause') : isVi ? 'Phát Video' : 'Play Video'}
        </button>

        <button
          type="button"
          data-testid="video-replay-btn"
          className="btn btn-outline btn-sm"
          style={darkSurface ? { background: '#1e293b', color: '#e2e8f0', borderColor: '#475569' } : undefined}
          onClick={handleReplay}
        >
          <RotateCcw size={13} />
          {isVi ? 'Xem lại' : 'Replay'}
        </button>

        <input
          type="range"
          data-testid="video-seek-slider"
          min={0}
          max={Math.max(1, duration)}
          step={0.1}
          value={Math.min(currentTime, duration)}
          aria-label={isVi ? 'Tua video' : 'Seek video'}
          onChange={(e) => handleSeek(Number(e.target.value))}
          style={{ flex: 1, minWidth: 110 }}
        />

        <span className="mono" style={{ fontSize: 11.5, color: darkSurface ? '#CBD5E1' : 'var(--text-secondary)' }}>
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <button
          type="button"
          data-testid="video-speed-btn"
          className="btn btn-outline btn-sm mono"
          title={isVi ? 'Tốc độ phát' : 'Playback speed'}
          style={darkSurface ? { background: '#1e293b', color: '#e2e8f0', borderColor: '#475569' } : undefined}
          onClick={cycleSpeed}
        >
          <Gauge size={13} />
          {playbackRate}x
        </button>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          aria-label={muted ? 'Unmute' : 'Mute'}
          style={darkSurface ? { background: '#1e293b', color: '#e2e8f0', borderColor: '#475569' } : undefined}
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
        </button>

        <button
          type="button"
          className={`btn btn-sm ${showTranscript ? 'btn-secondary' : 'btn-outline'}`}
          style={darkSurface && !showTranscript ? { background: '#1e293b', color: '#e2e8f0', borderColor: '#475569' } : undefined}
          onClick={() => setShowTranscript((v) => !v)}
        >
          <FileText size={13} />
          {isVi ? 'Lời thoại' : 'Transcript'}
        </button>

        <button
          type="button"
          data-testid="video-theater-toggle"
          className={`btn btn-sm ${theaterMode ? 'btn-primary' : 'btn-outline'}`}
          style={darkSurface && !theaterMode ? { background: '#1e293b', color: '#e2e8f0', borderColor: '#475569' } : undefined}
          onClick={() => setTheaterMode((v) => !v)}
        >
          <Monitor size={13} />
          {theaterMode ? (isVi ? 'Thu gọn' : 'Exit Theater') : isVi ? 'Rạp chiếu' : 'Theater'}
        </button>

        <button
          type="button"
          data-testid="video-fullscreen-toggle"
          className="btn btn-outline btn-sm"
          style={darkSurface ? { background: '#1e293b', color: '#e2e8f0', borderColor: '#475569' } : undefined}
          onClick={() => void toggleFullscreen()}
        >
          {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          {isFullscreen ? (isVi ? 'Thoát' : 'Exit') : isVi ? 'Toàn màn hình' : 'Fullscreen'}
        </button>

        {onContinueToExercise && (
          <button
            type="button"
            data-testid="video-continue-exercise-btn"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setTheaterMode(false);
              if (document.fullscreenElement) {
                void document.exitFullscreen().catch(() => undefined);
              }
              onContinueToExercise();
            }}
          >
            {isVi ? 'Làm Bài tập ngay' : 'Continue to Exercise'}
            <ArrowRight size={13} />
          </button>
        )}
      </div>

      {showTranscript && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 8,
            background: darkSurface ? '#1B2734' : 'var(--surface-panel)',
            border: `1px solid ${darkSurface ? '#2F3F50' : 'var(--border-subtle)'}`,
            fontSize: 12,
            lineHeight: 1.55,
            color: darkSurface ? '#F8FAFC' : 'var(--text-primary)',
            maxHeight: 140,
            overflowY: 'auto',
          }}
        >
          <strong>{isVi ? 'Bản chép lời bài giảng:' : 'Narration Transcript:'}</strong>{' '}
          {isVi ? transcriptVi : transcriptEn}
        </div>
      )}
    </div>
  );
}
