import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, CheckCircle2, Film, X } from 'lucide-react';
import { Locale } from '../i18n/types';
import { GLOSSARY_VIDEO_CATALOG } from '../core/academy/glossaryVideoCatalog';
import { AcademyVideoPlayer } from './AcademyVideoPlayer';
import {
  CONCEPT_VISUAL_LIBRARY,
  ConceptKey,
} from './visuals/ConceptIllustrations';

interface GlossaryVideoModalProps {
  conceptKey: ConceptKey | null;
  locale: Locale;
  onClose: () => void;
}

export function GlossaryVideoModal({
  conceptKey,
  locale,
  onClose,
}: GlossaryVideoModalProps) {
  const isVi = locale === 'vi';

  const meta = useMemo(
    () => CONCEPT_VISUAL_LIBRARY.find((c) => c.key === conceptKey) ?? null,
    [conceptKey]
  );

  const entry = useMemo(
    () => (conceptKey ? GLOSSARY_VIDEO_CATALOG[conceptKey] : null),
    [conceptKey]
  );

  useEffect(() => {
    if (!conceptKey) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [conceptKey, onClose]);

  if (!conceptKey || !meta || !entry || typeof document === 'undefined') return null;

  const takeaways = isVi ? entry.keyTakeawaysVi : entry.keyTakeawaysEn;

  return createPortal(
    <div
      className="modal-backdrop"
      data-testid="glossary-video-modal"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? meta.titleVi : meta.titleEn}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1350,
        padding: 16,
        background: 'var(--bg-overlay)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(920px, calc(100vw - 32px))',
          maxHeight: 'calc(100vh - 32px)',
          background: 'var(--surface-panel)',
          border: '1px solid var(--border-default)',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-modal)',
          padding: 0,
        }}
      >
        {/* Fixed Non-Clipping Modal Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            padding: '14px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'var(--surface-secondary)',
            flexShrink: 0,
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.03em',
                color: 'var(--status-info-text)',
                marginBottom: 3,
              }}
            >
              <Film size={12} />
              <span>{isVi ? entry.categoryVi : entry.categoryEn}</span>
              <span style={{ color: 'var(--text-muted)' }}>·</span>
              <span style={{ color: 'var(--status-success-text)' }}>
                {isVi ? 'Video Giải thích 16:9' : '16:9 Explainer Video'}
              </span>
            </div>
            <h3
              style={{
                margin: 0,
                fontSize: 16.5,
                fontWeight: 800,
                color: 'var(--text-primary)',
                lineHeight: 1.3,
              }}
            >
              {isVi ? meta.titleVi : meta.titleEn}
            </h3>
            <div
              style={{
                marginTop: 2,
                fontSize: 12,
                color: 'var(--text-secondary)',
                lineHeight: 1.4,
              }}
            >
              {isVi ? meta.taglineVi : meta.taglineEn}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            data-testid="glossary-modal-close-btn"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
            style={{ flexShrink: 0 }}
          >
            <X size={15} />
            <span>{isVi ? 'Đóng' : 'Close'}</span>
          </button>
        </div>

        {/* Scrollable Modal Body — guaranteed never clipped at any viewport height */}
        <div
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '14px 18px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ width: '100%', minWidth: 0 }}>
            <AcademyVideoPlayer
              key={entry.videoAsset.videoId}
              videoAsset={entry.videoAsset}
              locale={locale}
              lessonTitle={isVi ? meta.titleVi : meta.titleEn}
              learningObjective={isVi ? meta.taglineVi : meta.taglineEn}
              transcriptVi={entry.transcriptVi}
              transcriptEn={entry.transcriptEn}
            />
          </div>

          {/* Practical Studio Takeaways */}
          <div
            style={{
              padding: '11px 14px',
              borderRadius: 12,
              background: 'var(--surface-secondary)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11.5,
                fontWeight: 800,
                color: 'var(--text-primary)',
                letterSpacing: '0.02em',
              }}
            >
              <BookOpen size={13} color="var(--primary)" />
              <span>
                {isVi ? 'Ứng dụng Thực tế trong Studio' : 'Key Engineering Takeaways'}
              </span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: 8,
              }}
            >
              {takeaways.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    lineHeight: 1.45,
                  }}
                >
                  <CheckCircle2
                    size={14}
                    color="var(--primary)"
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
