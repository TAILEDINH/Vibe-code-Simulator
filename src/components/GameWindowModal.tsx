import { useEffect } from 'react';
import { X } from 'lucide-react';
import { getDict } from '../i18n';
import { Locale } from '../i18n/types';

interface GameWindowModalProps {
  open: boolean;
  locale: Locale;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  wide?: boolean;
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

  return (
    <div
      className="game-window-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div className={`game-window ${wide ? 'game-window-wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <header className="game-window-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'var(--teal-soft)',
                color: 'var(--teal-dark)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              {icon}
            </div>
            <div>
              <h2 className="section-title" style={{ fontSize: 17 }}>
                {title}
              </h2>
              {subtitle && (
                <p className="section-subtitle" style={{ fontSize: 12 }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onClose}
            aria-label={d.app.closeDrawerAria}
          >
            <X size={14} />
            <span>{d.app.returnStudio}</span>
          </button>
        </header>
        <div className="game-window-body">{children}</div>
      </div>
    </div>
  );
}
