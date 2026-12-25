import { memo } from 'react';
import { AlertTriangle, ExternalLink, X } from 'lucide-react';
import { isDemoEdition } from '../core/demo';
import {
  getNewsCategoryMeta,
  getPendingBreakingNewsQueue,
} from '../core/economy/newsVisibility';
import { isVietnameseLocale } from '../i18n/locales';
import type { GameState } from '../types/game';

interface BreakingNewsBannerProps {
  state: GameState;
  suppressed?: boolean;
  onInspectEvent: (eventId: string) => void;
  onDismissEvent: (eventId: string) => void;
  onDismissAll: () => void;
}

/**
 * Prominent top-center notification banner for Breaking / Major economic events.
 * Uses a single non-overlapping queue so Fast Forward bursts never spam overlapping popups.
 */
export const BreakingNewsBanner = memo(function BreakingNewsBanner({
  state,
  suppressed = false,
  onInspectEvent,
  onDismissEvent,
  onDismissAll,
}: BreakingNewsBannerProps) {
  if (isDemoEdition() || suppressed || !state.economy) return null;

  const queue = getPendingBreakingNewsQueue(state);
  if (queue.length === 0) return null;

  const item = queue[0];
  const isVi = isVietnameseLocale(state.locale);
  const catMeta = getNewsCategoryMeta(item.event.category, isVi, item.event.topCategoryId);

  return (
    <section
      className="hud-breaking-news-banner"
      data-testid="breaking-news-banner"
      role="alert"
      aria-live="polite"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 10.5,
              fontWeight: 900,
              letterSpacing: '0.04em',
              color: 'var(--news-breaking-accent)',
            }}
          >
            <AlertTriangle size={13} />
            <span>{isVi ? 'TIN NÓNG THỊ TRƯỜNG' : 'BREAKING NEWS'}</span>
          </span>
          <span
            className="pill"
            style={{
              fontSize: 9.5,
              padding: '2px 7px',
              background: catMeta.bgTokenVar,
              borderColor: catMeta.borderTokenVar,
              color: catMeta.tokenVar,
              fontWeight: 800,
            }}
          >
            {catMeta.label}
          </span>
          {item.isRelevantToPlayer && (
            <span className="pill pill-amber" style={{ fontSize: 9.5, padding: '1px 6px', fontWeight: 800 }}>
              {isVi ? 'Ảnh hưởng trực tiếp' : 'Affects Your Business'}
            </span>
          )}
          {queue.length > 1 && (
            <span className="pill mono" style={{ fontSize: 9.5, padding: '1px 6px' }} data-testid="breaking-news-queue-count">
              1/{queue.length}
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn-icon"
          style={{ width: 22, height: 22, borderRadius: 6 }}
          onClick={() => onDismissEvent(item.event.id)}
          aria-label={isVi ? 'Đóng thông báo' : 'Dismiss notification'}
          data-testid="breaking-news-dismiss-btn"
        >
          <X size={13} />
        </button>
      </div>

      <div style={{ fontSize: 14, fontWeight: 900, lineHeight: 1.25 }}>
        {isVi ? item.event.headlineVi : item.event.headlineEn}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 11.5, opacity: 0.92 }}>
          <span>{isVi ? item.primaryAffectedVi : item.primaryAffectedEn}</span>
          <span> · </span>
          <strong>{isVi ? item.primaryImpactVi : item.primaryImpactEn}</strong>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {queue.length > 1 && (
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={onDismissAll}
            >
              {isVi ? 'Ẩn tất cả' : 'Dismiss All'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary btn-xs"
            data-testid="breaking-news-read-btn"
            onClick={() => onInspectEvent(item.event.id)}
          >
            <ExternalLink size={11} />
            <span>{isVi ? 'Xem chi tiết' : 'Read'}</span>
          </button>
        </div>
      </div>
    </section>
  );
});
