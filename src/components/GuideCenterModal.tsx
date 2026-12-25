import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Film,
  HelpCircle,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { Locale } from '../i18n/types';
import {
  formatGuideUi,
  getGuideUi,
  getGuideVisualBundle,
  getLocalizedGuideTopic,
  getLocalizedGuideTopics,
  getLocalizedWalkthrough,
  GUIDED_WALKTHROUGHS,
  GUIDE_TOPIC_MAP,
  type GuideProgressState,
  type GuideTopicId,
  type ResolvedGuideTopic,
  type WalkthroughId,
} from '../core/guide';
import { CONCEPT_VISUAL_LIBRARY, type ConceptKey } from './visuals/ConceptIllustrations';
import { GuideTopicVisual } from './guide/GuideTopicVisual';
import { shortcutManager } from '../core/shortcuts';

interface GuideCenterModalProps {
  open: boolean;
  locale: Locale;
  initialTopicId?: GuideTopicId;
  progress: GuideProgressState;
  onClose: () => void;
  onTopicViewed: (topicId: GuideTopicId) => void;
  onStartWalkthrough: (walkthroughId: WalkthroughId) => void;
  onOpenGlossaryVideo?: (conceptKey: ConceptKey) => void;
  /** Optional override primarily used in automated tests; defaults to false (progressive disclosure collapsed). */
  defaultDetailsExpanded?: boolean;
}

export function GuideCenterModal({
  open,
  locale,
  initialTopicId,
  progress,
  onClose,
  onTopicViewed,
  onStartWalkthrough,
  onOpenGlossaryVideo,
  defaultDetailsExpanded = false,
}: GuideCenterModalProps) {
  const ui = useMemo(() => getGuideUi(locale), [locale]);
  const visual = useMemo(() => getGuideVisualBundle(locale), [locale]);
  const localizedTopics = useMemo(() => getLocalizedGuideTopics(locale), [locale]);
  const [selectedTopicId, setSelectedTopicId] = useState<GuideTopicId>(
    initialTopicId ?? 'getting_started'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [detailsOpen, setDetailsOpen] = useState<boolean>(defaultDetailsExpanded);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open && initialTopicId) {
      setSelectedTopicId(initialTopicId);
    }
  }, [open, initialTopicId]);

  useEffect(() => {
    setDetailsOpen(defaultDetailsExpanded);
  }, [selectedTopicId, defaultDetailsExpanded]);

  useEffect(() => {
    if (open) {
      onTopicViewed(selectedTopicId);
    }
  }, [open, selectedTopicId, onTopicViewed]);

  useEffect(() => {
    if (!open) return undefined;
    const unsubEsc = shortcutManager.registerEscapeLayer('guide_center', 340, () => {
      onClose();
      return true;
    });
    const unsubSearch = shortcutManager.registerHandler('search.focus', () => {
      const el = searchInputRef.current;
      if (!el) return false;
      el.focus();
      el.select();
      return true;
    });
    return () => {
      unsubEsc();
      unsubSearch();
    };
  }, [open, onClose]);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return localizedTopics;
    return localizedTopics.filter((topic) => {
      const base = GUIDE_TOPIC_MAP[topic.id];
      const haystack = [
        topic.title,
        topic.summary,
        topic.category,
        topic.whatItDoes,
        topic.whyItMatters,
        ...(base ? [base.titleEn, base.summaryEn, base.categoryEn] : []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [localizedTopics, searchQuery]);

  const groupedTopics = useMemo(() => {
    const groups = new Map<string, ResolvedGuideTopic[]>();
    for (const topic of filteredTopics) {
      const list = groups.get(topic.category) ?? [];
      list.push(topic);
      groups.set(topic.category, list);
    }
    return Array.from(groups.entries());
  }, [filteredTopics]);

  if (!open || typeof document === 'undefined') return null;

  const activeTopic = getLocalizedGuideTopic(selectedTopicId, locale);
  const walkthrough = activeTopic.walkthroughId
    ? getLocalizedWalkthrough(activeTopic.walkthroughId, locale)
    : null;
  const walkthroughDone = walkthrough
    ? progress.completedWalkthroughs.includes(walkthrough.id)
    : false;
  const glossaryMeta = activeTopic.relatedGlossaryConcept
    ? CONCEPT_VISUAL_LIBRARY.find((c) => c.key === activeTopic.relatedGlossaryConcept)
    : null;

  const headerSubtitle = formatGuideUi(ui.headerSubtitle, {
    topics: localizedTopics.length,
    completed: progress.completedWalkthroughs.length,
    total: GUIDED_WALKTHROUGHS.length,
  });

  return createPortal(
    <div
      className="modal-backdrop guide-modal-backdrop"
      data-testid="guide-center-modal"
      data-locale={locale}
      role="dialog"
      aria-modal="true"
      aria-label={ui.modalAriaLabel}
      onClick={onClose}
    >
      <div
        className="guide-modal-shell"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="guide-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <div className="guide-header-icon">
              <HelpCircle size={17} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: 16.5,
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  lineHeight: 1.25,
                }}
              >
                {ui.headerTitle}
              </h2>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  marginTop: 2,
                }}
              >
                {headerSubtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            data-testid="guide-center-close-btn"
            onClick={onClose}
          >
            <X size={15} />
            <span>{ui.closeBtn}</span>
          </button>
        </div>

        {/* Two-Column Body */}
        <div className="guide-modal-body">
          {/* Left Navigation Rail */}
          <aside className="guide-sidebar">
            <div className="guide-search-wrap" data-shortcut-search-scope="true">
              <Search size={14} color="var(--text-muted)" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && searchQuery.length > 0) {
                    e.preventDefault();
                    e.stopPropagation();
                    setSearchQuery('');
                  }
                }}
                data-shortcut-search-input="true"
                data-testid="guide-search-input"
                placeholder={ui.searchPlaceholder}
                className="guide-search-input"
              />
            </div>

            <div className="guide-topic-list">
              {groupedTopics.length === 0 ? (
                <div
                  style={{
                    padding: '18px 12px',
                    fontSize: 12,
                    color: 'var(--text-muted)',
                    textAlign: 'center',
                  }}
                >
                  {ui.emptySearch}
                </div>
              ) : (
                groupedTopics.map(([category, topics]) => (
                  <div key={category} style={{ marginBottom: 12 }}>
                    <div className="guide-category-label">{category}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {topics.map((topic) => {
                        const selected = topic.id === activeTopic.id;
                        const hasWt = Boolean(topic.walkthroughId);
                        const wtDone =
                          topic.walkthroughId &&
                          progress.completedWalkthroughs.includes(topic.walkthroughId);
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            data-testid={`guide-topic-btn-${topic.id}`}
                            className={`guide-topic-item ${selected ? 'active' : ''}`}
                            onClick={() => setSelectedTopicId(topic.id)}
                          >
                            <span style={{ flex: 1, textAlign: 'left', lineHeight: 1.3, minWidth: 0 }}>
                              {topic.title}
                            </span>
                            {hasWt && (
                              <span
                                title={
                                  wtDone
                                    ? ui.walkthroughCompletedTooltip
                                    : ui.walkthroughAvailableTooltip
                                }
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  color: wtDone
                                    ? 'var(--status-success-fg)'
                                    : 'var(--status-info-text)',
                                  flexShrink: 0,
                                }}
                              >
                                {wtDone ? <CheckCircle2 size={13} /> : <Compass size={13} />}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>

          {/* Right Visual-First Reader */}
          <section className="guide-reader" data-testid="guide-reader-panel">
            {/* 1. Compact Header Hero */}
            <div className="guide-reader-hero">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="guide-reader-eyebrow">
                  <BookOpen size={12} />
                  <span>{activeTopic.category}</span>
                </div>
                <h3
                  style={{
                    margin: '4px 0 4px',
                    fontSize: 19,
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                    lineHeight: 1.25,
                  }}
                >
                  {activeTopic.title}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: 12.5,
                    color: 'var(--text-secondary)',
                    lineHeight: 1.45,
                  }}
                >
                  {activeTopic.summary}
                </p>
              </div>

              <div className="guide-hero-actions">
                {walkthrough && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    data-testid={`guide-start-walkthrough-${walkthrough.id}`}
                    onClick={() => {
                      onClose();
                      onStartWalkthrough(walkthrough.id);
                    }}
                  >
                    <Play size={13} />
                    <span>
                      {walkthroughDone ? ui.replayWalkthrough : ui.startWalkthrough}
                    </span>
                  </button>
                )}

                {glossaryMeta && onOpenGlossaryVideo && activeTopic.relatedGlossaryConcept && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    data-testid={`guide-watch-video-${activeTopic.relatedGlossaryConcept}`}
                    onClick={() => onOpenGlossaryVideo(activeTopic.relatedGlossaryConcept!)}
                  >
                    <Film size={13} color="var(--status-info-text)" />
                    <span>{ui.watchConceptVideo}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 2. Primary Interactive Visual Stage */}
            <GuideTopicVisual topicId={activeTopic.id} locale={locale} />

            {/* 3. Scannable Quick Steps */}
            <div className="guide-card guide-quick-steps">
              <div className="guide-card-title">
                <Compass size={13} color="var(--status-success-fg)" />
                <span>{visual.chrome.quickStepsTitle}</span>
              </div>
              <ol className="guide-steps-list">
                {activeTopic.steps.map((step, index) => (
                  <li key={index} className="guide-step-row">
                    <span className="guide-step-num">{index + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* 4. Progressive Disclosure: Detailed Prose, Key Rules & Common Mistakes */}
            <div className="guide-disclosure">
              <button
                type="button"
                className="guide-disclosure-toggle"
                data-testid="guide-details-toggle"
                aria-expanded={detailsOpen}
                aria-controls="guide-details-panel"
                onClick={() => setDetailsOpen((prev) => !prev)}
              >
                <span className="guide-disclosure-toggle-main">
                  <Sparkles size={13} color="var(--status-info-text)" />
                  <span>
                    {detailsOpen
                      ? visual.chrome.moreDetailsHide
                      : visual.chrome.moreDetailsShow}
                  </span>
                </span>
                <span className="guide-disclosure-toggle-meta">
                  <span className="guide-disclosure-tag">{visual.chrome.advancedNoteTag}</span>
                  {detailsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </span>
              </button>

              {detailsOpen && (
                <div
                  id="guide-details-panel"
                  className="guide-disclosure-body"
                  data-testid="guide-details-panel"
                >
                  <div className="guide-two-col">
                    <div className="guide-card">
                      <div className="guide-card-title">
                        <Sparkles size={13} color="var(--status-info-text)" />
                        <span>{ui.whatItDoesHeading}</span>
                      </div>
                      <p className="guide-card-copy">{activeTopic.whatItDoes}</p>
                    </div>

                    <div className="guide-card">
                      <div className="guide-card-title">
                        <ShieldCheck size={13} color="var(--status-success-fg)" />
                        <span>{ui.whyItMattersHeading}</span>
                      </div>
                      <p className="guide-card-copy">{activeTopic.whyItMatters}</p>
                    </div>
                  </div>

                  <div className="guide-two-col">
                    <div className="guide-card">
                      <div className="guide-card-title">
                        <CheckCircle2 size={13} color="var(--status-success-fg)" />
                        <span>{ui.rulesHeading}</span>
                      </div>
                      <ul className="guide-bullet-list">
                        {activeTopic.rules.map((rule, idx) => (
                          <li key={idx}>{rule}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="guide-card guide-card-warn">
                      <div className="guide-card-title">
                        <AlertTriangle size={13} color="var(--status-warning-fg)" />
                        <span>{ui.mistakesHeading}</span>
                      </div>
                      <ul className="guide-bullet-list">
                        {activeTopic.mistakes.map((mistake, idx) => (
                          <li key={idx}>{mistake}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 5. Related Topics */}
            {activeTopic.relatedTopics.length > 0 && (
              <div className="guide-related-bar">
                <div className="guide-card-title">
                  <ArrowRight size={13} color="var(--status-info-text)" />
                  <span>{ui.relatedTopicsHeading}</span>
                </div>
                <div className="guide-related-links">
                  {activeTopic.relatedTopics.map((relId) => {
                    const rel = getLocalizedGuideTopic(relId, locale);
                    return (
                      <button
                        key={relId}
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setSelectedTopicId(relId)}
                      >
                        <span>{rel.title}</span>
                        <ArrowRight size={12} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
}

