import { useEffect } from 'react';
import { HelpCircle, X } from 'lucide-react';
import type { GuideTopicId } from '../core/guide/types';
import { getDict } from '../i18n';
import { Locale } from '../i18n/types';

interface GameWindowModalProps {
  open: boolean;
  locale: Locale;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  wide?: boolean;
  guideTopicId?: GuideTopicId;
  onOpenGuide?: (topicId: GuideTopicId) => void;
  onClose: () => void;
  children: React.ReactNode;
}

export function GameWindowModal({
  open,
  locale,
  icon,
  title,
  subtitle,
  wide = false,
  guideTopicId,
  onOpenGuide,
  onClose,
  children,
}: GameWindowModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const d = getDict(locale);
  const isVi = locale === 'vi';

  return (
    <div
      className="game-window-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`game-window ${wide ? 'game-window-wide' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="game-window-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'var(--primary-soft)',
                border: '1px solid var(--status-success-border)',
                color: 'var(--primary)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              {icon}
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 className="section-title" style={{ fontSize: 16.5, margin: 0 }}>
                {title}
              </h2>
              {subtitle && (
                <p
                  className="section-subtitle"
                  style={{
                    fontSize: 12,
                    margin: '1px 0 0',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '58vw',
                  }}
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {guideTopicId && onOpenGuide && (
              <button
                type="button"
                data-testid={`window-guide-btn-${guideTopicId}`}
                className="btn btn-outline btn-sm"
                onClick={() => onOpenGuide(guideTopicId)}
                title={isVi ? 'Mở Hướng dẫn chi tiết cho mục này' : 'Open contextual Guide for this panel'}
              >
                <HelpCircle size={14} color="var(--status-info)" />
                <span>{isVi ? 'Hướng dẫn' : 'Guide'}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onClose}
              aria-label={d.app.closeDrawerAria}
            >
              <X size={14} />
              <span>{d.app.returnStudio}</span>
            </button>
          </div>
        </header>
        <div className="game-window-body">{children}</div>
      </div>
    </div>
  );
}
