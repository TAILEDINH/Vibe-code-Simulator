import { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCheck, Clock, Newspaper, X } from 'lucide-react';
import { INDUSTRY_BY_ID, REGION_BY_ID, CUSTOMER_SEGMENT_BY_ID } from '../core/economy/marketCatalog';
import { NEWS_ARTICLE_FORMAT_LABELS } from '../core/economy/newsCategoryConfig';
import { FICTIONAL_RELEASE_MODELS } from '../core/economy/newsEngine';
import {
  NEWS_FILTER_GROUPS,
  type NewsFilterGroupId,
  evaluateNewsRelevance,
  eventMatchesFilterGroup,
  formatEventEffectLines,
  getNewsCategoryMeta,
  getUnreadNewsCount,
} from '../core/economy/newsVisibility';
import { isVietnameseLocale } from '../i18n/locales';
import type { GameState } from '../types/game';

interface EconomyNewsModalProps {
  open: boolean;
  state: GameState;
  initialEventId?: string | null;
  onClose: () => void;
  onMarkRead?: (eventId: string) => void;
  onMarkAllRead?: () => void;
}

export function EconomyNewsModal({
  open,
  state,
  initialEventId = null,
  onClose,
  onMarkRead,
  onMarkAllRead,
}: EconomyNewsModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(initialEventId);
  const [filterGroup, setFilterGroup] = useState<NewsFilterGroupId>('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<'feed' | 'timeline' | 'models'>('feed');

  useEffect(() => {
    if (open && initialEventId) {
      setSelectedId(initialEventId);
      setActiveTab('feed');
      onMarkRead?.(initialEventId);
    }
  }, [open, initialEventId, onMarkRead]);

  const isVi = isVietnameseLocale(state.locale);
  const rawEvents = state.economy?.news.publishedEvents ?? [];
  const rawTimeline = state.economy?.worldTimeline ?? [];
  const currentDay = state.calendar?.totalDaysElapsed ?? 0;
  const unreadTotal = getUnreadNewsCount(state);

  const sortedTimeline = useMemo(() => {
    return [...rawTimeline].sort((a, b) => b.day - a.day).slice(0, 120);
  }, [rawTimeline]);

  const modelSchedule = useMemo(() => {
    const releasedIds = new Set(Object.keys(state.aiCore?.models ?? {}));
    return Object.values(FICTIONAL_RELEASE_MODELS)
      .map((m) => ({
        ...m,
        isReleased: releasedIds.has(m.id) || currentDay >= m.releaseDay,
      }))
      .sort((a, b) => a.releaseDay - b.releaseDay);
  }, [state.aiCore?.models, currentDay]);

  const evaluatedEvents = useMemo(() => {
    return rawEvents
      .map((ev) => evaluateNewsRelevance(ev, state))
      .filter((item) => eventMatchesFilterGroup(item.event, filterGroup))
      .filter((item) => (!unreadOnly ? true : !item.isRead))
      .sort((a, b) => {
        if (b.event.publishedAtSimMs !== a.event.publishedAtSimMs) {
          return b.event.publishedAtSimMs - a.event.publishedAtSimMs;
        }
        return b.relevanceScore - a.relevanceScore;
      });
  }, [rawEvents, state, filterGroup, unreadOnly]);

  if (!open) return null;

  const selected = evaluatedEvents.find((e) => e.event.id === selectedId) ?? null;

  return (
    <div
      className="menu-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      data-testid="economy-news-modal"
    >
      <div
        className="menu-dialog-shell news-center-shell"
        style={{ maxWidth: 780, maxHeight: '84vh', display: 'flex', flexDirection: 'column' }}
      >
        <header className="menu-dialog-header" style={{ flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Newspaper size={17} color="var(--action-primary)" />
            <h2 className="menu-dialog-title" style={{ margin: 0 }}>
              {isVi ? 'Trung tâm Tin tức' : 'News Center'}
            </h2>
            {unreadTotal > 0 && (
              <span className="hud-news-badge mono" data-testid="news-center-unread-badge">
                {unreadTotal}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {unreadTotal > 0 && onMarkAllRead && (
              <button
                type="button"
                className="btn btn-outline btn-xs"
                data-testid="news-mark-all-read-btn"
                onClick={onMarkAllRead}
              >
                <CheckCheck size={12} />
                <span>{isVi ? 'Đọc tất cả' : 'Mark All Read'}</span>
              </button>
            )}
            <button
              type="button"
              className="menu-icon-close"
              onClick={onClose}
              aria-label={isVi ? 'Đóng' : 'Close'}
            >
              <X size={16} />
            </button>
          </div>
        </header>

        <div className="game-window-body" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>
          {/* Primary View Tabs */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }} data-testid="news-center-tabs">
            <button
              type="button"
              data-testid="news-tab-feed"
              className={`btn btn-xs ${activeTab === 'feed' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('feed')}
            >
              <Newspaper size={12} />
              <span>{isVi ? 'Bảng tin Thế giới' : 'News Feed'}</span>
            </button>
            <button
              type="button"
              data-testid="news-tab-timeline"
              className={`btn btn-xs ${activeTab === 'timeline' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('timeline')}
            >
              <Clock size={12} />
              <span>{isVi ? `Dòng thời gian (${sortedTimeline.length})` : `World Timeline (${sortedTimeline.length})`}</span>
            </button>
            <button
              type="button"
              data-testid="news-tab-models"
              className={`btn btn-xs ${activeTab === 'models' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('models')}
            >
              <Calendar size={12} />
              <span>{isVi ? `Lịch ra mắt AI (${modelSchedule.length})` : `AI Release Calendar (${modelSchedule.length})`}</span>
            </button>
          </div>

          {activeTab === 'timeline' ? (
            sortedTimeline.length === 0 ? (
              <div className="inset-panel" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                {isVi
                  ? 'Chưa có mốc lịch sử lớn nào được ghi nhận. Tiếp tục vận hành để theo dõi biến động thị trường.'
                  : 'No major world timeline milestones recorded yet. Keep playing as the economy evolves.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="world-timeline-list">
                {sortedTimeline.map((entry) => (
                  <div
                    key={entry.id}
                    className="inset-panel"
                    style={{
                      borderLeft:
                        entry.severity === 'major'
                          ? '3px solid #f59e0b'
                          : entry.category === 'ai_model_release'
                          ? '3px solid #8b5cf6'
                          : '3px solid #06b6d4',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 10.5, color: 'var(--text-muted)' }}>
                      <span className="mono" style={{ fontWeight: 700 }}>
                        {isVi ? `Ngày ${entry.day}` : `Day ${entry.day}`} · {entry.domain}
                      </span>
                      <span className="pill" style={{ fontSize: 9.5 }}>{entry.category}</span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 800, marginTop: 3, color: 'var(--text-primary)' }}>
                      {isVi ? entry.titleVi : entry.titleEn}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {isVi ? entry.summaryVi : entry.summaryEn}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : activeTab === 'models' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="ai-release-calendar-list">
              <div className="inset-panel" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                {isVi
                  ? `Hôm nay: Ngày ${currentDay}. Các nhà cung cấp AI hư cấu phát hành mô hình độc lập theo chu kỳ 3 năm — không đổ dồn cùng một ngày.`
                  : `Current Day: ${currentDay}. Fictional AI providers release models gradually across a staggered 3-year cadence with no batch dumps.`}
              </div>
              {modelSchedule.map((m) => (
                <div
                  key={m.id}
                  className="inset-panel"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                    borderLeft: m.isReleased ? '3px solid #10b981' : '3px solid rgba(148,163,184,0.35)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)' }}>
                      {m.displayName} <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>v{m.version}</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {m.specialty ?? 'general'} · {Math.round(m.contextWindow / 1000)}K ctx · ${m.inputPricePer1M}/${m.outputPricePer1M} per 1M
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span
                      className="pill mono"
                      style={{
                        fontSize: 10,
                        background: m.isReleased ? 'rgba(16,185,129,0.16)' : 'rgba(148,163,184,0.14)',
                        color: m.isReleased ? '#10b981' : 'var(--text-muted)',
                      }}
                    >
                      {m.isReleased
                        ? isVi ? 'Đã phát hành' : 'Released'
                        : isVi ? `Dự kiến Ngày ${m.releaseDay}` : `Planned Day ${m.releaseDay}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
          {/* Category Filter Strip */}
          <div className="news-filter-strip" data-testid="news-filter-strip">
            {NEWS_FILTER_GROUPS.map((g) => {
              const active = filterGroup === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  data-testid={`news-filter-${g.id}`}
                  className={`btn btn-xs ${active ? 'btn-dev-primary' : 'btn-outline'}`}
                  style={
                    g.tokenVar
                      ? {
                          borderColor: active ? g.tokenVar : g.borderTokenVar,
                          background: active ? g.bgTokenVar : undefined,
                          color: g.tokenVar,
                          fontWeight: 700,
                        }
                      : undefined
                  }
                  onClick={() => setFilterGroup(g.id)}
                >
                  {isVi ? g.labelVi : g.labelEn}
                </button>
              );
            })}
            <button
              type="button"
              className={`btn btn-xs ${unreadOnly ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setUnreadOnly((v) => !v)}
            >
              {isVi ? 'Chưa đọc' : 'Unread'}
            </button>
          </div>

          {evaluatedEvents.length === 0 ? (
            <div className="inset-panel" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              {isVi ? 'Không có sự kiện phù hợp bộ lọc.' : 'No economic events match this filter.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {evaluatedEvents.map((item) => {
                const ev = item.event;
                const isOpen = selected?.event.id === ev.id;
                const catMeta = getNewsCategoryMeta(ev.category, isVi, ev.topCategoryId);
                const formatMeta = ev.articleFormat ? NEWS_ARTICLE_FORMAT_LABELS[ev.articleFormat] : null;
                const effectLines = isOpen ? formatEventEffectLines(ev, isVi) : [];

                return (
                  <button
                    key={ev.id}
                    type="button"
                    data-testid={`news-item-${ev.templateId}`}
                    className={`idea-row${isOpen ? ' selected' : ''}${!item.isRead ? ' news-card-unread' : ''}`}
                    style={{ borderLeft: `3px solid ${catMeta.tokenVar}` }}
                    onClick={() => {
                      const nextId = isOpen ? null : ev.id;
                      setSelectedId(nextId);
                      if (!item.isRead) {
                        onMarkRead?.(ev.id);
                      }
                    }}
                  >
                    {/* Top-Level Semantic Category Badge — immediately visible at the TOP of every card */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, width: '100%', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span
                          className="pill"
                          data-testid={`news-card-cat-${catMeta.topCategoryId}`}
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: '2px 8px',
                            background: catMeta.bgTokenVar,
                            borderColor: catMeta.borderTokenVar,
                            color: catMeta.tokenVar,
                          }}
                        >
                          {catMeta.label}
                        </span>
                        {(ev.subcategoryEn || ev.subcategoryVi) && (
                          <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>
                            {isVi ? ev.subcategoryVi ?? ev.subcategoryEn : ev.subcategoryEn ?? ev.subcategoryVi}
                          </span>
                        )}
                        {formatMeta && (
                          <span className="pill" style={{ fontSize: 9, opacity: 0.82 }}>
                            {isVi ? formatMeta.vi : formatMeta.en}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                        {item.priority === 'breaking' && (
                          <span className="pill pill-amber" style={{ fontSize: 9.5, fontWeight: 800 }}>
                            {isVi ? 'NÓNG' : 'MAJOR'}
                          </span>
                        )}
                        <span className="pill mono" style={{ fontSize: 10 }}>
                          D{ev.publishedDay}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, width: '100%', marginTop: 4 }}>
                      <strong style={{ fontSize: 13.5, textAlign: 'left', color: 'var(--text-primary)' }}>
                        {isVi ? ev.headlineVi : ev.headlineEn}
                      </strong>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                      {item.isRelevantToPlayer && (
                        <span className="pill pill-teal" style={{ fontSize: 9.5, fontWeight: 700 }}>
                          {isVi ? 'Liên quan doanh nghiệp' : 'Affects Your Business'}
                        </span>
                      )}
                      {ev.impactTags.slice(0, 3).map((tag) => (
                        <span key={tag} className="pill mono" style={{ fontSize: 9.5 }}>
                          {tag}
                        </span>
                      ))}
                    </div>

                    {isOpen && (
                      <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)', textAlign: 'left', width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {isVi ? ev.summaryVi : ev.summaryEn}
                        </div>
                        {(ev.bodyEn || ev.bodyVi) && (
                          <div style={{ lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                            {isVi ? ev.bodyVi ?? ev.bodyEn : ev.bodyEn ?? ev.bodyVi}
                          </div>
                        )}

                        {ev.relatedOrganizations && ev.relatedOrganizations.length > 0 && (
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            <strong>{isVi ? 'Tổ chức liên quan:' : 'Institutions:'}</strong>{' '}
                            {ev.relatedOrganizations.join(' · ')}
                          </div>
                        )}

                        {effectLines.length > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--text-primary)' }}>
                              {isVi ? 'Tác động thực tế' : 'Actual Simulation Effects'}
                            </div>
                            {effectLines.map((line, idx) => (
                              <div key={idx} className="news-effect-row">
                                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{line.label}</span>
                                <span className="pill mono" style={{ fontSize: 9.5 }}>{line.durationTag}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 10.5, color: 'var(--text-muted)' }}>
                          <span>{ev.sourceName}</span>
                          {ev.durationDays ? (
                            <span>· {isVi ? `Thời lượng ~${ev.durationDays} ngày` : `Duration ~${ev.durationDays}d`}</span>
                          ) : null}
                          {ev.affectedIndustryIds.length > 0 && (
                            <span>
                              · {ev.affectedIndustryIds.map((id) => (isVi ? INDUSTRY_BY_ID[id]?.nameVi : INDUSTRY_BY_ID[id]?.nameEn) ?? id).join(', ')}
                            </span>
                          )}
                          {ev.affectedRegionIds.length > 0 && (
                            <span>
                              · {ev.affectedRegionIds.map((id) => (isVi ? REGION_BY_ID[id]?.nameVi : REGION_BY_ID[id]?.nameEn) ?? id).join(', ')}
                            </span>
                          )}
                          {ev.affectedSegmentIds.length > 0 && (
                            <span>
                              · {ev.affectedSegmentIds.map((id) => (isVi ? CUSTOMER_SEGMENT_BY_ID[id]?.nameVi : CUSTOMER_SEGMENT_BY_ID[id]?.nameEn) ?? id).join(', ')}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
