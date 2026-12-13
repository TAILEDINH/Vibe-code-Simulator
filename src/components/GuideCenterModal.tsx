import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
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
  GUIDE_TOPICS,
  GUIDE_TOPIC_MAP,
  WALKTHROUGH_MAP,
  type GuideProgressState,
  type GuideTopicId,
  type WalkthroughId,
} from '../core/guide';
import { CONCEPT_VISUAL_LIBRARY, type ConceptKey } from './visuals/ConceptIllustrations';

interface GuideCenterModalProps {
  open: boolean;
  locale: Locale;
  initialTopicId?: GuideTopicId;
  progress: GuideProgressState;
  onClose: () => void;
  onTopicViewed: (topicId: GuideTopicId) => void;
  onStartWalkthrough: (walkthroughId: WalkthroughId) => void;
  onOpenGlossaryVideo?: (conceptKey: ConceptKey) => void;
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
}: GuideCenterModalProps) {
  const isVi = locale === 'vi';
  const [selectedTopicId, setSelectedTopicId] = useState<GuideTopicId>(
    initialTopicId ?? 'getting_started'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (open && initialTopicId) {
      setSelectedTopicId(initialTopicId);
    }
  }, [open, initialTopicId]);

  useEffect(() => {
    if (open) {
      onTopicViewed(selectedTopicId);
    }
  }, [open, selectedTopicId, onTopicViewed]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [open, onClose]);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return GUIDE_TOPICS;
    return GUIDE_TOPICS.filter((topic) => {
      const haystack = [
        topic.titleEn,
        topic.titleVi,
        topic.summaryEn,
        topic.summaryVi,
        topic.categoryEn,
        topic.categoryVi,
        topic.whatItDoesEn,
        topic.whatItDoesVi,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery]);

  const groupedTopics = useMemo(() => {
    const groups = new Map<string, typeof GUIDE_TOPICS>();
    for (const topic of filteredTopics) {
      const cat = isVi ? topic.categoryVi : topic.categoryEn;
      const list = groups.get(cat) ?? [];
      list.push(topic);
      groups.set(cat, list);
    }
    return Array.from(groups.entries());
  }, [filteredTopics, isVi]);

  if (!open || typeof document === 'undefined') return null;

  const activeTopic = GUIDE_TOPIC_MAP[selectedTopicId] ?? GUIDE_TOPICS[0];
  const walkthrough = activeTopic.walkthroughId
    ? WALKTHROUGH_MAP[activeTopic.walkthroughId]
    : null;
  const walkthroughDone = walkthrough
    ? progress.completedWalkthroughs.includes(walkthrough.id)
    : false;
  const glossaryMeta = activeTopic.relatedGlossaryConcept
    ? CONCEPT_VISUAL_LIBRARY.find((c) => c.key === activeTopic.relatedGlossaryConcept)
    : null;

  const steps = isVi ? activeTopic.stepsVi : activeTopic.stepsEn;
  const rules = isVi ? activeTopic.rulesVi : activeTopic.rulesEn;
  const mistakes = isVi ? activeTopic.mistakesVi : activeTopic.mistakesEn;

  return createPortal(
    <div
      className="modal-backdrop guide-modal-backdrop"
      data-testid="guide-center-modal"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Trung tâm Hướng dẫn' : 'Guide Center'}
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
                  color: 'var(--text-primary, #F8FAFC)',
                  lineHeight: 1.25,
                }}
              >
                {isVi ? 'Trung tâm Hướng dẫn & Cầm tay chỉ việc' : 'Guide Center & Interactive Walkthroughs'}
              </h2>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--text-secondary, #CBD5E1)',
                  marginTop: 2,
                }}
              >
                {isVi
                  ? `${GUIDE_TOPICS.length} chủ đề vận hành studio · ${progress.completedWalkthroughs.length}/5 hướng dẫn trực tiếp đã hoàn thành`
                  : `${GUIDE_TOPICS.length} studio operations topics · ${progress.completedWalkthroughs.length}/5 live walkthroughs completed`}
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
            <span>{isVi ? 'Đóng' : 'Close'}</span>
          </button>
        </div>

        {/* Two-Column Body */}
        <div className="guide-modal-body">
          {/* Left Navigation Rail */}
          <aside className="guide-sidebar">
            <div className="guide-search-wrap">
              <Search size={14} color="var(--text-muted, #94A3B8)" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="guide-search-input"
                placeholder={isVi ? 'Tìm chủ đề, token, studio...' : 'Search topics, tokens, studio...'}
                className="guide-search-input"
              />
            </div>

            <div className="guide-topic-list">
              {groupedTopics.length === 0 ? (
                <div
                  style={{
                    padding: '18px 12px',
                    fontSize: 12,
                    color: 'var(--text-muted, #94A3B8)',
                    textAlign: 'center',
                  }}
                >
                  {isVi ? 'Không tìm thấy chủ đề phù hợp.' : 'No matching guide topics.'}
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
                            <span style={{ flex: 1, textAlign: 'left', lineHeight: 1.3 }}>
                              {isVi ? topic.titleVi : topic.titleEn}
                            </span>
                            {hasWt && (
                              <span
                                title={
                                  wtDone
                                    ? isVi
                                      ? 'Đã hoàn thành hướng dẫn trực tiếp'
                                      : 'Live walkthrough completed'
                                    : isVi
                                    ? 'Có chế độ Cầm tay chỉ việc'
                                    : 'Interactive walkthrough available'
                                }
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  color: wtDone ? '#4ADE80' : '#38BDF8',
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

          {/* Right Structured Reader */}
          <section className="guide-reader" data-testid="guide-reader-panel">
            <div className="guide-reader-hero">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="guide-reader-eyebrow">
                  <BookOpen size={12} />
                  <span>{isVi ? activeTopic.categoryVi : activeTopic.categoryEn}</span>
                </div>
                <h3
                  style={{
                    margin: '4px 0 6px',
                    fontSize: 19,
                    fontWeight: 800,
                    color: 'var(--text-primary, #F8FAFC)',
                    lineHeight: 1.25,
                  }}
                >
                  {isVi ? activeTopic.titleVi : activeTopic.titleEn}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    color: 'var(--text-secondary, #CBD5E1)',
                    lineHeight: 1.5,
                  }}
                >
                  {isVi ? activeTopic.summaryVi : activeTopic.summaryEn}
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
                      {walkthroughDone
                        ? isVi
                          ? 'Chạy lại Cầm tay chỉ việc'
                          : 'Replay Live Walkthrough'
                        : isVi
                        ? 'Bắt đầu Cầm tay chỉ việc'
                        : 'Start Live Walkthrough'}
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
                    <Film size={13} color="#38BDF8" />
                    <span>
                      {isVi ? 'Xem Video Minh họa' : 'Watch Concept Video'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* What It Does + Why It Matters */}
            <div className="guide-two-col">
              <div className="guide-card">
                <div className="guide-card-title">
                  <Sparkles size={13} color="#38BDF8" />
                  <span>{isVi ? 'Hệ thống này làm gì?' : 'What It Does'}</span>
                </div>
                <p className="guide-card-copy">
                  {isVi ? activeTopic.whatItDoesVi : activeTopic.whatItDoesEn}
                </p>
              </div>

              <div className="guide-card">
                <div className="guide-card-title">
                  <ShieldCheck size={13} color="#4ADE80" />
                  <span>{isVi ? 'Vì sao quan trọng?' : 'Why It Matters'}</span>
                </div>
                <p className="guide-card-copy">
                  {isVi ? activeTopic.whyItMattersVi : activeTopic.whyItMattersEn}
                </p>
              </div>
            </div>

            {/* Step-by-Step Workflow */}
            <div className="guide-card">
              <div className="guide-card-title">
                <Compass size={13} color="#4ADE80" />
                <span>{isVi ? 'Quy trình từng bước' : 'Step-by-Step Workflow'}</span>
              </div>
              <ol className="guide-steps-list">
                {steps.map((step, index) => (
                  <li key={index} className="guide-step-row">
                    <span className="guide-step-num">{index + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Key Rules + Common Mistakes */}
            <div className="guide-two-col">
              <div className="guide-card">
                <div className="guide-card-title">
                  <CheckCircle2 size={13} color="var(--status-success-fg)" />
                  <span>{isVi ? 'Quy tắc cốt lõi' : 'Key Rules'}</span>
                </div>
                <ul className="guide-bullet-list">
                  {rules.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ul>
              </div>

              <div className="guide-card guide-card-warn">
                <div className="guide-card-title">
                  <AlertTriangle size={13} color="var(--status-warning-fg)" />
                  <span>{isVi ? 'Lỗi thường gặp cần tránh' : 'Common Mistakes to Avoid'}</span>
                </div>
                <ul className="guide-bullet-list">
                  {mistakes.map((mistake, idx) => (
                    <li key={idx}>{mistake}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Related Topics */}
            {activeTopic.relatedTopics.length > 0 && (
              <div className="guide-card">
                <div className="guide-card-title">
                  <ArrowRight size={13} color="#38BDF8" />
                  <span>{isVi ? 'Chủ đề liên quan' : 'Related Topics'}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  {activeTopic.relatedTopics.map((relId) => {
                    const rel = GUIDE_TOPIC_MAP[relId];
                    if (!rel) return null;
                    return (
                      <button
                        key={relId}
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setSelectedTopicId(relId)}
                      >
                        <span>{isVi ? rel.titleVi : rel.titleEn}</span>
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
