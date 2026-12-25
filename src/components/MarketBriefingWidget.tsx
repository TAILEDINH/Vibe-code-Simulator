import { memo } from 'react';
import { AlertTriangle, Newspaper, X } from 'lucide-react';
import { isDemoEdition } from '../core/demo';
import {
  getNewsCategoryMeta,
  selectMarketBriefingEvent,
} from '../core/economy/newsVisibility';
import { isVietnameseLocale } from '../i18n/locales';
import type { GameState } from '../types/game';

interface MarketBriefingWidgetProps {
  state: GameState;
  onOpenNewsEvent: (eventId: string | null) => void;
  onDismissEvent?: (eventId: string) => void;
}

/**
 * Compact, dismissible top-right HUD Market Briefing notification stacked beneath ObjectiveTracker.
 * Clicking X dismisses only this notification (freeing underlying panels) without deleting News Center history.
 */
export const MarketBriefingWidget = memo(function MarketBriefingWidget({
  state,
  onOpenNewsEvent,
  onDismissEvent,
}: MarketBriefingWidgetProps) {
  if (isDemoEdition() || !state.economy) return null;

  const isVi = isVietnameseLocale(state.locale);
  const briefing = selectMarketBriefingEvent(state);
  if (!briefing) return null;

  const isAlert = briefing.priority === 'breaking' && !briefing.isRead;
  const catMeta = getNewsCategoryMeta(briefing.event.category, isVi, briefing.event.topCategoryId);

  return (
    <section
      className={`hud-market-briefing hud-glass${isAlert ? ' is-alert' : ''}`}
      data-testid="hud-market-briefing"
      role="region"
      aria-label={isVi ? 'Thông báo tin tức mới nhất' : 'Latest News Notification'}
      style={{ cursor: 'default', position: 'relative' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, width: '100%' }}>
        <span
          className="pill"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 9.5,
            fontWeight: 800,
            padding: '1px 6px',
            background: catMeta.bgTokenVar,
            borderColor: catMeta.borderTokenVar,
            color: catMeta.tokenVar,
          }}
        >
          {isAlert ? <AlertTriangle size={10} /> : <Newspaper size={10} />}
          <span>{catMeta.label}</span>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <span className="pill mono" style={{ fontSize: 9.5, padding: '1px 5px' }}>
            D{briefing.event.publishedDay}
          </span>
          {onDismissEvent && (
            <button
              type="button"
              className="hud-briefing-close-btn"
              data-testid="market-briefing-dismiss-btn"
              aria-label={isVi ? 'Đóng thông báo tin tức' : 'Dismiss news notification'}
              title={isVi ? 'Đóng thông báo' : 'Dismiss'}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDismissEvent(briefing.event.id);
              }}
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        data-testid="market-briefing-open-btn"
        onClick={() => onOpenNewsEvent(briefing.event.id)}
        style={{
          background: 'transparent',
          border: 'none',
          padding: 0,
          margin: 0,
          textAlign: 'left',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          width: '100%',
        }}
      >
        <div
          style={{
            fontSize: 12,
            fontWeight: 800,
            color: 'var(--text-primary)',
            lineHeight: 1.25,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {isVi ? briefing.event.headlineVi : briefing.event.headlineEn}
        </div>

        <div
          style={{
            fontSize: 10.5,
            color: 'var(--text-secondary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {isVi ? briefing.primaryAffectedVi : briefing.primaryAffectedEn} ·{' '}
          <strong style={{ color: isAlert ? 'var(--news-breaking-accent)' : 'var(--text-primary)' }}>
            {isVi ? briefing.primaryImpactVi : briefing.primaryImpactEn}
          </strong>
        </div>
      </button>
    </section>
  );
});
