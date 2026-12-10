import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  Compass,
  Cpu,
  Layers,
  Lightbulb,
  Lock,
  Palette,
  RefreshCw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  ACADEMY_LESSONS,
  ACADEMY_QUESTIONS,
  ACADEMY_TRACKS,
  ACADEMY_TRACKS_BY_ID,
  LEARNING_PATHS,
  computeAcademyGameplayModifiers,
  getAcademyTrackSummary,
  getLessonsForAcademy,
  getNextReviewQuestion,
  getQuestionsForLesson,
  getUnlockedAiAcademyLevels,
  resolveVideoForLesson,
} from '../core/academy';
import type {
  AcademyLesson,
  AcademyQuestion,
  AcademyTrackId,
  ConceptMasteryStatus,
  QuizSubmissionEvaluation,
} from '../core/academy/types';
import { GameState } from '../types/game';
import { AcademyVideoPlayer } from './AcademyVideoPlayer';
import { AcademyVisualDemo } from './AcademyVisualDemo';
import {
  ConceptIllustration,
  type ConceptKey,
  UiHierarchyComparisonSvg,
  UiStyleGallery,
} from './visuals';

interface AcademyQuizPanelProps {
  state: GameState;
  initialConceptId?: string | null;
  initialTrackId?: AcademyTrackId | null;
  onSubmitAnswer: (
    questionId: string,
    submittedAnswer: string | string[]
  ) => { evaluation: QuizSubmissionEvaluation; xpAwarded: number } | undefined;
  onDismissRecommendation: (recommendationId: string) => void;
  onSaveLessonStep?: (lessonId: string, step: number) => void;
  onCompleteLesson?: (lessonId: string) => void;
}

type AcademySubView = 'hub' | 'track' | 'lesson' | 'review';

const MASTERY_BADGE: Record<
  ConceptMasteryStatus,
  { vi: string; en: string; cls: string }
> = {
  unknown: { vi: 'Chưa học', en: 'Unknown', cls: 'pill' },
  introduced: { vi: 'Đã giới thiệu', en: 'Introduced', cls: 'pill' },
  practicing: { vi: 'Đang thực hành', en: 'Practicing', cls: 'pill pill-amber' },
  competent: { vi: 'Thành thạo', en: 'Competent', cls: 'pill pill-teal' },
  mastered: { vi: 'Tinh thông', en: 'Mastered', cls: 'pill pill-teal' },
};

const TRACK_ICON: Record<AcademyTrackId, typeof Palette> = {
  design: Palette,
  technical: Code2,
  product: Layers,
  business: Briefcase,
  ai: Cpu,
};

function renderTrackGraphic(visualType: string, locale: GameState['locale']) {
  if (visualType === 'ui_styles') {
    return <UiStyleGallery locale={locale} />;
  }
  if (visualType === 'ui_hierarchy') {
    return <UiHierarchyComparisonSvg locale={locale} />;
  }
  const conceptMap: Record<string, ConceptKey> = {
    llm_core: 'llm_core',
    tokens: 'tokens',
    context_window: 'context_window',
    prompt_blueprint: 'prompt_blueprint',
    provider_vs_model: 'provider_vs_model',
    accounts_quota: 'accounts_quota',
    agents_tools: 'agents_tools',
    memory_archive: 'memory_archive',
    orchestration: 'orchestration',
    router_node: 'router_node',
    load_balancing: 'load_balancing',
    hitl_gate: 'hitl_gate',
    qa_station: 'qa_station',
    hallucination: 'qa_station',
    temperature: 'prompt_blueprint',
    agi_frontier: 'agi_frontier',
  };
  const mappedKey: ConceptKey = conceptMap[visualType] ?? 'llm_core';
  return <ConceptIllustration conceptKey={mappedKey} width={280} height={144} />;
}

export function AcademyQuizPanel({
  state,
  initialConceptId = null,
  initialTrackId = null,
  onSubmitAnswer,
  onDismissRecommendation,
  onSaveLessonStep,
  onCompleteLesson,
}: AcademyQuizPanelProps) {
  const isVi = state.locale === 'vi';
  const academy = state.academy;
  const mods = computeAcademyGameplayModifiers(academy, state.skills);

  const initialLesson = initialConceptId
    ? ACADEMY_LESSONS.find((l) => l.conceptId === initialConceptId)
    : null;

  const [subView, setSubView] = useState<AcademySubView>(
    initialLesson ? 'lesson' : initialTrackId ? 'track' : 'hub'
  );
  const [selectedTrackId, setSelectedTrackId] = useState<AcademyTrackId>(
    initialLesson?.academyId ?? initialTrackId ?? 'design'
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    initialLesson?.id ?? ACADEMY_LESSONS[0].id
  );
  const [lessonStep, setLessonStep] = useState<number>(() => {
    const lid = initialLesson?.id ?? ACADEMY_LESSONS[0].id;
    return academy.lessonDrafts?.[lid]?.currentStep ?? 1;
  });
  const [activeQuestionId, setActiveQuestionId] = useState<string>(() => {
    const lid = initialLesson?.id ?? ACADEMY_LESSONS[0].id;
    const qs = getQuestionsForLesson(lid);
    return qs[0]?.questionId ?? ACADEMY_QUESTIONS[0].questionId;
  });

  // Draft answer state — NEVER reveals answers until submitted
  const [selectedSingle, setSelectedSingle] = useState<string>('');
  const [selectedMulti, setSelectedMulti] = useState<string[]>([]);
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [matchSelections, setMatchSelections] = useState<Record<string, string>>({});
  const [shortAnswerText, setShortAnswerText] = useState<string>('');
  const [lastEvaluation, setLastEvaluation] = useState<{
    evaluation: QuizSubmissionEvaluation;
    xpAwarded: number;
  } | null>(null);
  const [videoSeekSec, setVideoSeekSec] = useState<number | null>(null);

  useEffect(() => {
    if (initialConceptId) {
      const target = ACADEMY_LESSONS.find((l) => l.conceptId === initialConceptId);
      if (target) {
        openLesson(target, academy.lessonDrafts?.[target.id]?.currentStep ?? 1);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialConceptId]);

  const selectedLesson = useMemo(
    () => ACADEMY_LESSONS.find((l) => l.id === selectedLessonId) ?? ACADEMY_LESSONS[0],
    [selectedLessonId]
  );

  const lessonVideo = useMemo(
    () => resolveVideoForLesson(selectedLesson),
    [selectedLesson]
  );

  const trackLessons = useMemo(
    () => getLessonsForAcademy(selectedTrackId),
    [selectedTrackId]
  );

  const lessonQuestions = useMemo(
    () => getQuestionsForLesson(selectedLesson.id),
    [selectedLesson.id]
  );

  useEffect(() => {
    if (subView === 'lesson' && lessonStep === 6 && selectedLesson?.id) {
      onCompleteLesson?.(selectedLesson.id);
    }
  }, [subView, lessonStep, selectedLesson?.id, onCompleteLesson]);

  const currentLessonIdx = useMemo(
    () => trackLessons.findIndex((l) => l.id === selectedLesson.id),
    [trackLessons, selectedLesson.id]
  );
  const nextLessonInTrack =
    currentLessonIdx >= 0 && currentLessonIdx + 1 < trackLessons.length
      ? trackLessons[currentLessonIdx + 1]
      : null;

  const lessonConceptMastery = academy?.conceptMastery?.[selectedLesson.conceptId];
  const solvedInLessonCount = lessonQuestions.filter(
    (q) =>
      lessonConceptMastery?.answeredQuestionIds.includes(q.questionId) &&
      !lessonConceptMastery?.incorrectQuestionIds.includes(q.questionId)
  ).length;

  const activeQuestion: AcademyQuestion = useMemo(
    () =>
      ACADEMY_QUESTIONS.find((q) => q.questionId === activeQuestionId) ??
      lessonQuestions[0] ??
      ACADEMY_QUESTIONS[0],
    [activeQuestionId, lessonQuestions]
  );

  const unlockedAiLevels = useMemo(
    () => getUnlockedAiAcademyLevels(academy),
    [academy]
  );

  const activeRecommendations = useMemo(
    () => (academy?.recommendations ?? []).filter((r) => !r.dismissed),
    [academy?.recommendations]
  );

  const dueConcepts = useMemo(() => {
    const nowSim = state.gameClock.simEpochMs;
    return Object.values(academy?.conceptMastery ?? {}).filter(
      (m) =>
        m.incorrectQuestionIds.length > 0 ||
        (m.nextReviewDueSimMs !== null && m.nextReviewDueSimMs <= nowSim)
    );
  }, [academy?.conceptMastery, state.gameClock.simEpochMs]);

  const loadQuestion = (q: AcademyQuestion) => {
    setActiveQuestionId(q.questionId);
    setSelectedSingle('');
    setSelectedMulti([]);
    setOrderedIds(q.kind === 'order_steps' ? q.options.map((o) => o.id) : []);
    setMatchSelections({});
    setShortAnswerText('');
    setLastEvaluation(null);
  };

  const changeLessonStep = (lessonId: string, nextStep: number) => {
    const clamped = Math.max(1, Math.min(6, nextStep));
    setLessonStep(clamped);
    onSaveLessonStep?.(lessonId, clamped);
  };

  const openLesson = (lesson: AcademyLesson, resumeStep?: number) => {
    const savedStep = academy.lessonDrafts?.[lesson.id]?.currentStep;
    const stepToUse = resumeStep ?? savedStep ?? 1;
    setSelectedTrackId(lesson.academyId);
    setSelectedLessonId(lesson.id);
    setLessonStep(stepToUse);
    onSaveLessonStep?.(lesson.id, stepToUse);
    const qs = getQuestionsForLesson(lesson.id);
    loadQuestion(qs[0] ?? ACADEMY_QUESTIONS[0]);
    setSubView('lesson');
  };

  const handleSubmit = () => {
    let payload: string | string[] = selectedSingle;
    if (activeQuestion.kind === 'multiple_select') {
      payload = selectedMulti;
    } else if (activeQuestion.kind === 'order_steps') {
      payload =
        orderedIds.length > 0
          ? orderedIds
          : activeQuestion.options.map((o) => o.id);
    } else if (
      activeQuestion.kind === 'match_concept' &&
      activeQuestion.matchPairs &&
      activeQuestion.matchPairs.length > 0
    ) {
      payload = activeQuestion.matchPairs.map(
        (pair) => `${pair.leftId}:${matchSelections[pair.leftId] ?? ''}`
      );
    } else if (activeQuestion.kind === 'short_answer') {
      payload = shortAnswerText;
    }

    const res = onSubmitAnswer(activeQuestion.questionId, payload);
    if (res) {
      setLastEvaluation(res);
      changeLessonStep(selectedLesson.id, 6);
    }
  };

  const canSubmit = useMemo(() => {
    if (activeQuestion.kind === 'multiple_select') return selectedMulti.length > 0;
    if (activeQuestion.kind === 'order_steps') return true;
    if (
      activeQuestion.kind === 'match_concept' &&
      activeQuestion.matchPairs &&
      activeQuestion.matchPairs.length > 0
    ) {
      return activeQuestion.matchPairs.every((p) => Boolean(matchSelections[p.leftId]));
    }
    if (activeQuestion.kind === 'short_answer') return shortAnswerText.trim().length > 0;
    return selectedSingle.length > 0;
  }, [activeQuestion, matchSelections, selectedMulti.length, selectedSingle.length, shortAnswerText]);

  const moveOrderItem = (idx: number, dir: -1 | 1) => {
    const cur =
      orderedIds.length > 0
        ? [...orderedIds]
        : activeQuestion.options.map((o) => o.id);
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= cur.length) return;
    [cur[idx], cur[nextIdx]] = [cur[nextIdx], cur[idx]];
    setOrderedIds(cur);
  };

  const totalMasteredOrCompetent = Object.values(academy?.conceptMastery ?? {}).filter(
    (m) => m.status === 'mastered' || m.status === 'competent'
  ).length;

  const currentTrackMeta = ACADEMY_TRACKS_BY_ID[selectedTrackId];

  const renderQuestionInteractive = (question: AcademyQuestion) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="pill pill-teal" style={{ fontSize: 10.5 }}>
          {question.kind.replace(/_/g, ' ').toUpperCase()} • {question.difficulty}
        </span>
        <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
          {isVi ? question.learningObjectiveVi : question.learningObjectiveEn}
        </span>
      </div>

      <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.45, whiteSpace: 'pre-line' }}>
        {isVi ? question.questionVi : question.questionEn}
      </div>

      {question.visualSnippet && (
        <pre
          className="mono"
          style={{
            margin: 0,
            padding: 10,
            borderRadius: 8,
            background: '#0f172a',
            color: '#e2e8f0',
            fontSize: 11.5,
            overflowX: 'auto',
            lineHeight: 1.45,
          }}
        >
          {question.visualSnippet}
        </pre>
      )}

      {/* match_concept with pairs */}
      {question.kind === 'match_concept' && question.matchPairs && question.matchPairs.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {question.matchPairs.map((pair) => (
            <div
              key={pair.leftId}
              className="inset-panel"
              style={{
                padding: '8px 10px',
                display: 'grid',
                gridTemplateColumns: 'minmax(150px, 1fr) minmax(180px, 1.4fr)',
                gap: 8,
                alignItems: 'center',
              }}
            >
              <strong style={{ fontSize: 12.5 }}>{isVi ? pair.leftVi : pair.leftEn}</strong>
              <select
                aria-label={isVi ? `Chọn ghép cho ${pair.leftVi}` : `Match ${pair.leftEn}`}
                value={matchSelections[pair.leftId] ?? ''}
                onChange={(e) =>
                  setMatchSelections((prev) => ({
                    ...prev,
                    [pair.leftId]: e.target.value,
                  }))
                }
                style={{
                  padding: '6px 8px',
                  borderRadius: 7,
                  border: '1px solid var(--border-soft)',
                  background: '#fff',
                  fontSize: 12,
                }}
              >
                <option value="">{isVi ? '-- Chọn định nghĩa khớp --' : '-- Choose matching meaning --'}</option>
                {question.matchPairs?.map((optPair) => (
                  <option key={optPair.rightId} value={optPair.rightId}>
                    {isVi ? optPair.rightVi : optPair.rightEn}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      ) : question.kind === 'short_answer' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <input
            type="text"
            aria-label={isVi ? 'Nhập câu trả lời ngắn' : 'Enter short answer'}
            value={shortAnswerText}
            onChange={(e) => setShortAnswerText(e.target.value)}
            placeholder={
              isVi
                ? 'Nhập kết quả (ví dụ: 4 hoặc giá trị tính được)...'
                : 'Type your answer (e.g., 4)...'
            }
            style={{
              padding: '9px 11px',
              borderRadius: 8,
              border: '1px solid var(--border-soft)',
              fontSize: 13.5,
              maxWidth: 320,
            }}
          />
        </div>
      ) : question.kind === 'order_steps' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {(orderedIds.length > 0 ? orderedIds : question.options.map((o) => o.id)).map(
            (optId, idx, arr) => {
              const opt = question.options.find((o) => o.id === optId);
              if (!opt) return null;
              return (
                <div
                  key={opt.id}
                  className="inset-panel"
                  style={{
                    padding: '8px 10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                    <span className="mono">#{idx + 1}</span> {isVi ? opt.labelVi : opt.labelEn}
                  </span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={idx === 0}
                      onClick={() => moveOrderItem(idx, -1)}
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={idx === arr.length - 1}
                      onClick={() => moveOrderItem(idx, 1)}
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                </div>
              );
            }
          )}
        </div>
      ) : question.kind === 'multiple_select' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {question.options.map((opt) => {
            const checked = selectedMulti.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`selectable-card ${checked ? 'selected' : ''}`}
                style={{
                  padding: '8px 10px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setSelectedMulti((prev) =>
                      prev.includes(opt.id)
                        ? prev.filter((x) => x !== opt.id)
                        : [...prev, opt.id]
                    )
                  }
                  style={{ marginTop: 3 }}
                />
                <span style={{ fontSize: 12.5 }}>{isVi ? opt.labelVi : opt.labelEn}</span>
              </label>
            );
          })}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {question.options.map((opt) => {
            const picked = selectedSingle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`selectable-card ${picked ? 'selected' : ''}`}
                style={{ padding: '9px 11px', textAlign: 'left', fontSize: 12.5 }}
                onClick={() => setSelectedSingle(opt.id)}
              >
                {isVi ? opt.labelVi : opt.labelEn}
              </button>
            );
          })}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button"
          data-testid="academy-submit-answer-btn"
          className="btn btn-primary btn-sm"
          disabled={!canSubmit}
          onClick={handleSubmit}
        >
          {isVi ? 'Kiểm tra & Giải thích' : 'Submit Answer'}
        </button>

        {lastEvaluation && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              const altId = lastEvaluation.evaluation.alternativeQuestionId;
              const nextQ =
                (altId && ACADEMY_QUESTIONS.find((q) => q.questionId === altId)) ||
                getNextReviewQuestion(
                  academy,
                  question.conceptId,
                  state.gameClock.simEpochMs,
                  question.questionId
                );
              loadQuestion(nextQ);
              changeLessonStep(selectedLesson.id, 5);
            }}
          >
            <RefreshCw size={12} />
            {isVi ? 'Thử câu hỏi biến thể / Làm lại' : 'Practice Variation / Retry'}
          </button>
        )}
      </div>

      {/* Immediate Post-Submission Explanation (NEVER shown beforehand) */}
      {lastEvaluation && (
        <div
          className="inset-panel"
          style={{
            padding: 11,
            background: lastEvaluation.evaluation.isCorrect ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${
              lastEvaluation.evaluation.isCorrect ? '#86efac' : '#fecaca'
            }`,
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 13 }}>
            {lastEvaluation.evaluation.isCorrect ? (
              <>
                <CheckCircle2 size={15} color="#15803d" />
                {lastEvaluation.xpAwarded > 0
                  ? isVi
                    ? `Chính xác! +${lastEvaluation.xpAwarded} XP kỹ năng`
                    : `Correct! +${lastEvaluation.xpAwarded} Skill XP`
                  : isVi
                  ? 'Chính xác! (Đã ghi nhận XP trước đó — không cộng trùng)'
                  : 'Correct! (XP already awarded previously)'}
              </>
            ) : (
              <>
                <XCircle size={15} color="#b91c1c" />
                {isVi
                  ? `Chưa đúng — Đáp án chuẩn & Lý do (+${lastEvaluation.xpAwarded} XP học hỏi)`
                  : `Not quite — Review why (+${lastEvaluation.xpAwarded} study XP)`}
              </>
            )}
          </div>
          {!lastEvaluation.evaluation.isCorrect && (
            <div style={{ fontSize: 12, color: '#991b1b' }}>
              <strong>{isVi ? 'Vì sao lựa chọn chưa phù hợp:' : 'Why your choice misses:'}</strong>{' '}
              {(isVi
                ? lastEvaluation.evaluation.selectedFeedbackVi
                : lastEvaluation.evaluation.selectedFeedbackEn) ??
                (isVi ? 'Hãy xem giải thích khoa học bên dưới rồi thử lại câu biến thể.' : 'See mechanism explanation below and retry.')}
            </div>
          )}
          <div style={{ fontSize: 12.5 }}>
            <strong>{isVi ? 'Giải thích:' : 'Explanation:'}</strong>{' '}
            {isVi
              ? lastEvaluation.evaluation.explanationVi
              : lastEvaluation.evaluation.explanationEn}
          </div>
          <div style={{ fontSize: 11.5, color: '#0f766e' }}>
            <Sparkles size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {isVi
              ? lastEvaluation.evaluation.gameplayTipVi
              : lastEvaluation.evaluation.gameplayTipEn}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
            <button
              type="button"
              data-testid="rewatch-video-btn"
              className="btn btn-outline btn-sm"
              style={{ fontSize: 11, background: '#fff' }}
              onClick={() => {
                const targetLesson =
                  ACADEMY_LESSONS.find((l) => l.id === activeQuestion.lessonId) ?? selectedLesson;
                setVideoSeekSec(0);
                setSelectedTrackId(targetLesson.academyId);
                setSelectedLessonId(targetLesson.id);
                changeLessonStep(targetLesson.id, 1);
                setSubView('lesson');
              }}
            >
              {isVi ? '↺ Xem lại Video minh họa' : '↺ Rewatch Video Demonstration'}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Live Skill Effects Summary Strip (Hidden while watching lesson to keep focus on video) */}
      {subView !== 'lesson' && (
        <div className="card" style={{ background: 'var(--bg-surface)', padding: '10px 14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Award size={16} color="var(--teal-dark)" />
              {isVi
                ? '5 Học viện Kỹ năng Thực chiến — Học qua Tương tác & Minh họa'
                : 'Five Practical Skill Academies — Interactive & Visual Mastery'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 2 }}>
              {isVi
                ? `Đã trả lời đúng ${academy.totalCorrectAnswers}/${academy.totalQuestionsAnswered} • ${totalMasteredOrCompetent}/${ACADEMY_LESSONS.length} khái niệm Thành thạo (không tự động hoàn thành theo thời gian)`
                : `Correct ${academy.totalCorrectAnswers}/${academy.totalQuestionsAnswered} • ${totalMasteredOrCompetent}/${ACADEMY_LESSONS.length} Concepts Competent/Mastered (participation-based)`}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            <span className="pill mono" style={{ background: '#f5f3ff', color: '#5b21b6' }}>
              UI +{mods.uiQualityBonus ?? 0}
            </span>
            <span className="pill mono" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
              Debug +{Math.round((mods.debuggingEfficiencyBonus ?? 0) * 100)}%
            </span>
            <span className="pill mono" style={{ background: '#f0fdfa', color: '#0f766e' }}>
              Scope +{Math.round((mods.scopeClarityBonus ?? 0) * 100)}%
            </span>
            <span className="pill mono" style={{ background: '#fffbeb', color: '#b45309' }}>
              Biz +{Math.round((mods.marketingEfficiencyBonus ?? 0) * 100)}%
            </span>
            <span className="pill mono" style={{ background: '#eef2ff', color: '#4338ca' }}>
              AI Prompt +{Math.round((mods.promptEfficiencyBonus ?? 0) * 100)}%
            </span>
          </div>
        </div>
        </div>
      )}

      {/* Navigation Breadcrumb + Spaced Review Shortcut */}
      <div
        data-testid="academy-breadcrumbs"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            data-testid="academy-crumb-hub"
            className={`btn btn-sm ${subView === 'hub' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSubView('hub')}
          >
            <Compass size={13} />
            {isVi ? 'Trung tâm 5 Học viện' : '5-Academy Hub'}
          </button>
          {subView !== 'hub' && subView !== 'review' && (
            <>
              <span style={{ color: 'var(--ink-muted)', fontWeight: 700 }}>›</span>
              <button
                type="button"
                data-testid="academy-crumb-track"
                className={`btn btn-sm ${subView === 'track' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setSubView('track')}
              >
                <BookOpen size={13} />
                {isVi ? currentTrackMeta.titleVi : currentTrackMeta.titleEn}
              </button>
            </>
          )}
          {subView === 'lesson' && (
            <>
              <span style={{ color: 'var(--ink-muted)', fontWeight: 700 }}>›</span>
              <span
                data-testid="academy-crumb-lesson"
                className="pill"
                style={{
                  background: currentTrackMeta.surfaceTint,
                  color: currentTrackMeta.accentHex,
                  fontWeight: 700,
                }}
              >
                {isVi ? selectedLesson.titleVi : selectedLesson.titleEn}
              </span>
            </>
          )}
          <button
            type="button"
            className={`btn btn-sm ${subView === 'review' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => {
              const reviewQ = getNextReviewQuestion(academy, undefined, state.gameClock.simEpochMs);
              loadQuestion(reviewQ);
              setSubView('review');
            }}
          >
            <RefreshCw size={13} />
            {isVi ? `Ôn tập Lặp ngắt quãng (${dueConcepts.length})` : `Spaced Review (${dueConcepts.length})`}
          </button>
        </div>
      </div>

      {/* Recommendations triggered by real gameplay mistakes */}
      {subView === 'hub' && activeRecommendations.length > 0 && (
        <div className="card" style={{ background: '#fffbeb', borderColor: '#f59e0b', padding: 11 }}>
          <div style={{ fontSize: 12.5, fontWeight: 800, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Lightbulb size={14} color="#b45309" />
            {isVi ? 'Đề xuất Học tập từ Tình huống Dự án Thực tế:' : 'Recommended from Real Project Mistakes:'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {activeRecommendations.slice(0, 3).map((rec) => {
              const targetLesson = ACADEMY_LESSONS.find((l) => l.id === rec.lessonId);
              return (
                <div
                  key={rec.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                    padding: '6px 9px',
                    borderRadius: 7,
                    background: '#fff',
                  }}
                >
                  <div style={{ fontSize: 12 }}>
                    <strong>{isVi ? rec.titleVi : rec.titleEn}</strong>
                    <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                      {isVi ? rec.reasonVi : rec.reasonEn}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => targetLesson && openLesson(targetLesson)}
                    >
                      {isVi ? 'Học ngay' : 'Open Lesson'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-label="Dismiss"
                      onClick={() => onDismissRecommendation(rec.id)}
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 1: CLEAN FIVE-ACADEMY LEARNING HUB (Hides 8-level AI tree!) */}
      {subView === 'hub' && (
        <div
          data-testid="learning-hub"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 12,
          }}
        >
          {ACADEMY_TRACKS.map((track) => {
            const Icon = TRACK_ICON[track.id];
            const summary = getAcademyTrackSummary(academy, track.id);
            const skillLv = state.skills[track.linkedSkill]?.level ?? 1;
            const trackLessonsList = getLessonsForAcademy(track.id);
            const nextLesson =
              trackLessonsList.find((l) => l.id === summary.nextRecommendedLessonId) ??
              trackLessonsList[0];
            const challengeCount = trackLessonsList.reduce(
              (s, l) => s + getQuestionsForLesson(l.id).length,
              0
            );

            return (
              <div
                key={track.id}
                data-testid={`academy-track-${track.id}`}
                style={{
                  borderRadius: 12,
                  background: '#fff',
                  border: `1px solid ${track.borderTint}`,
                  borderTop: `6px solid ${track.accentHex}`,
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  overflow: 'hidden',
                }}
              >
                {/* Distinct Color Header Region */}
                <div
                  style={{
                    background: track.surfaceTint,
                    padding: '12px 14px',
                    borderBottom: `1px solid ${track.borderTint}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: track.accentHex }}>
                      <Icon size={17} />
                      <strong style={{ fontSize: 14, color: '#0f172a' }}>
                        {isVi ? track.titleVi : track.titleEn}
                      </strong>
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: track.accentHex, marginTop: 3 }}>
                      {isVi ? track.subtitleVi : track.subtitleEn}
                    </div>
                  </div>
                  <span
                    className="mono"
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: 999,
                      background: '#fff',
                      border: `1px solid ${track.borderTint}`,
                      color: track.accentHex,
                      flexShrink: 0,
                    }}
                  >
                    Lv.{skillLv}
                  </span>
                </div>

                {/* Body */}
                <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                    {isVi ? track.purposeVi : track.purposeEn}
                  </p>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                      <span>
                        {isVi
                          ? `${summary.completedLessons}/${summary.totalLessons} bài học • ${challengeCount} thực hành`
                          : `${summary.completedLessons}/${summary.totalLessons} lessons • ${challengeCount} challenges`}
                      </span>
                      <strong className="mono" style={{ color: track.accentHex }}>
                        {summary.progressPct}%
                      </strong>
                    </div>
                    <div className="progress-track" style={{ height: 7 }}>
                      <div
                        className="progress-fill"
                        style={{
                          width: `${summary.progressPct}%`,
                          background: track.accentHex,
                        }}
                      />
                    </div>
                  </div>

                  {nextLesson && (
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                      {isVi ? 'Tiếp theo:' : 'Recommended next:'}{' '}
                      <strong style={{ color: 'var(--ink-primary)' }}>
                        {isVi ? nextLesson.titleVi : nextLesson.titleEn}
                      </strong>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                    <button
                      type="button"
                      data-testid={`academy-open-track-${track.id}`}
                      className="btn btn-primary btn-sm"
                      style={{ background: track.accentHex, borderColor: track.accentHex, flex: 1 }}
                      onClick={() => {
                        setSelectedTrackId(track.id);
                        setSubView('track');
                      }}
                    >
                      {isVi ? 'Mở Học viện' : 'Open Academy'}
                    </button>
                    {nextLesson && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openLesson(nextLesson)}
                      >
                        {isVi ? 'Học tiếp' : 'Continue'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: INSIDE AN ACADEMY (Reveals 8-Level AI Discovery Map ONLY inside AI Skills) */}
      {subView === 'track' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            className="card"
            style={{
              background: currentTrackMeta.surfaceTint,
              borderColor: currentTrackMeta.borderTint,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <strong style={{ fontSize: 15, color: currentTrackMeta.accentHex }}>
                {isVi ? currentTrackMeta.titleVi : currentTrackMeta.titleEn}
              </strong>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 2 }}>
                {isVi ? currentTrackMeta.purposeVi : currentTrackMeta.purposeEn}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSubView('hub')}
            >
              <ArrowLeft size={12} />
              {isVi ? 'Về 5 Học viện' : 'All 5 Academies'}
            </button>
          </div>

          {/* Progressive 8-Level AI Discovery Strip — hidden everywhere outside AI Skills */}
          {selectedTrackId === 'ai' && (
            <div
              data-testid="ai-8level-discovery-map"
              className="card"
              style={{ borderColor: '#c7d2fe', background: '#f8fafc', padding: 11 }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, color: '#4338ca', marginBottom: 7 }}>
                {isVi
                  ? `Hành trình Khám phá AI 8 Cấp độ (${unlockedAiLevels.length}/8 cấp đã mở khóa)`
                  : `8-Level AI Discovery Map (${unlockedAiLevels.length}/8 levels unlocked)`}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {LEARNING_PATHS.filter(
                  (p) =>
                    unlockedAiLevels.includes(p.level) ||
                    p.level === Math.min(8, Math.max(...unlockedAiLevels) + 1)
                ).map((path) => {
                  const unlocked = unlockedAiLevels.includes(path.level);
                  const targetLesson =
                    trackLessons.find((l) => l.pathId === path.id || l.level === path.level) ??
                    trackLessons[0];
                  return (
                    <button
                      key={path.id}
                      type="button"
                      disabled={!unlocked}
                      className="btn btn-sm btn-outline"
                      style={{
                        borderColor: unlocked ? '#818cf8' : '#cbd5e1',
                        background: unlocked ? '#fff' : '#f1f5f9',
                        opacity: unlocked ? 1 : 0.72,
                        fontSize: 11.5,
                      }}
                      onClick={() => unlocked && targetLesson && openLesson(targetLesson)}
                    >
                      {unlocked ? (
                        <CheckCircle2 size={12} color="#4338ca" />
                      ) : (
                        <Lock size={12} color="#64748b" />
                      )}
                      <span>
                        {unlocked
                          ? isVi
                            ? path.titleVi
                            : path.titleEn
                          : isVi
                          ? `Cấp ${path.level} — Hoàn thành thử thách Cấp ${path.level - 1} để mở`
                          : `Level ${path.level} — Practice Level ${path.level - 1} to discover`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Curriculum Modules List */}
          <div className="grid-2" style={{ gap: 10 }}>
            {trackLessons.map((lesson) => {
              const mastery = academy.conceptMastery[lesson.conceptId];
              const prog = academy.lessonProgress[lesson.id];
              const draft = academy.lessonDrafts?.[lesson.id];
              const status: ConceptMasteryStatus = mastery?.status ?? 'unknown';
              const badge = MASTERY_BADGE[status];
              const isAiLocked =
                selectedTrackId === 'ai' &&
                !unlockedAiLevels.includes(lesson.moduleNumber);
              const qCount = getQuestionsForLesson(lesson.id).length;

              return (
                <div
                  key={lesson.id}
                  className="card"
                  style={{
                    borderLeft: `4px solid ${isAiLocked ? '#94a3b8' : currentTrackMeta.accentHex}`,
                    opacity: isAiLocked ? 0.72 : 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                      <strong style={{ fontSize: 13 }}>
                        {isVi ? lesson.titleVi : lesson.titleEn}
                      </strong>
                      <span className={badge.cls} style={{ fontSize: 10.5, flexShrink: 0 }}>
                        {isVi ? badge.vi : badge.en}
                      </span>
                    </div>
                    <p style={{ margin: '5px 0 0', fontSize: 11.5, color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
                      {isVi ? lesson.definitionVi : lesson.definitionEn}
                    </p>
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 6 }}>
                      {qCount} {isVi ? 'thử thách thực hành' : 'practical challenges'} •{' '}
                      {prog?.bestScorePct ? `${isVi ? 'Điểm cao:' : 'Best:'} ${prog.bestScorePct}%` : isVi ? 'Chưa làm bài' : 'Not started'}
                      {draft ? ` • ${isVi ? `Đang học bước ${draft.currentStep}/6` : `Saved at step ${draft.currentStep}/6`}` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      data-testid={`academy-open-lesson-${lesson.id}`}
                      className="btn btn-sm btn-primary"
                      style={{ background: currentTrackMeta.accentHex, borderColor: currentTrackMeta.accentHex }}
                      disabled={isAiLocked}
                      onClick={() => openLesson(lesson)}
                    >
                      {isAiLocked ? (
                        <>
                          <Lock size={12} />
                          {isVi ? 'Chưa mở khóa' : 'Locked'}
                        </>
                      ) : draft ? (
                        isVi ? `Tiếp tục (Bước ${draft.currentStep}/6)` : `Resume (Step ${draft.currentStep}/6)`
                      ) : isVi ? (
                        'Bắt đầu Bài học & Thực hành'
                      ) : (
                        'Start Visual Lesson'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: LAYERED VISUAL LESSON + PRACTICAL CHALLENGES (6 Steps) */}
      {subView === 'lesson' && (
        <div className="card" style={{ borderColor: currentTrackMeta.borderTint, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div>
              <span
                className="pill"
                style={{
                  background: currentTrackMeta.surfaceTint,
                  color: currentTrackMeta.accentHex,
                  fontSize: 10.5,
                  marginBottom: 4,
                  display: 'inline-block',
                }}
              >
                {isVi ? currentTrackMeta.titleVi : currentTrackMeta.titleEn} •{' '}
                {isVi ? `Bước ${lessonStep}/6` : `Step ${lessonStep}/6`}
              </span>
              <h3 style={{ margin: 0, fontSize: 16.5 }}>
                {isVi ? selectedLesson.titleVi : selectedLesson.titleEn}
              </h3>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 2 }}>
                {isVi
                  ? selectedLesson.learningObjectivesVi[0]
                  : selectedLesson.learningObjectivesEn[0]}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSubView('track')}
            >
              <ArrowLeft size={12} />
              {isVi ? 'Danh sách Bài học' : 'Back to Modules'}
            </button>
          </div>

          {/* 6-Step Layer Switcher */}
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {[
              { step: 1, vi: '1. Video & Tình huống', en: '1. Video & Problem' },
              { step: 2, vi: '2. Minh họa & Tương tác', en: '2. Interactive Visual' },
              { step: 3, vi: '3. Khái niệm Khoa học', en: '3. Scientific Mechanism' },
              { step: 4, vi: '4. Ứng dụng AI Factory', en: '4. Real Factory Example' },
              { step: 5, vi: '5. Thực hành & Trả lời', en: '5. Practical Challenge' },
              { step: 6, vi: '6. Tổng kết & Mở rộng', en: '6. Outcome Review' },
            ].map((item) => (
              <button
                key={item.step}
                type="button"
                data-testid={`academy-step-${item.step}`}
                className={`btn btn-sm ${lessonStep === item.step ? 'btn-primary' : 'btn-outline'}`}
                style={{
                  fontSize: 11,
                  padding: '4px 9px',
                  background: lessonStep === item.step ? currentTrackMeta.accentHex : undefined,
                  borderColor: lessonStep === item.step ? currentTrackMeta.accentHex : undefined,
                }}
                onClick={() => changeLessonStep(selectedLesson.id, item.step)}
              >
                {isVi ? item.vi : item.en}
              </button>
            ))}
          </div>

          {/* Step 1: Video Micro-Lesson First + Familiar Problem & Key Terms */}
          {lessonStep === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <AcademyVideoPlayer
                videoAsset={lessonVideo}
                locale={state.locale}
                lessonTitle={isVi ? selectedLesson.titleVi : selectedLesson.titleEn}
                learningObjective={
                  isVi
                    ? selectedLesson.learningObjectivesVi[0]
                    : selectedLesson.learningObjectivesEn[0]
                }
                transcriptVi={selectedLesson.transcriptVi}
                transcriptEn={selectedLesson.transcriptEn}
                initialSeekSec={videoSeekSec}
                onContinueToExercise={() => changeLessonStep(selectedLesson.id, 5)}
              />
              <div className="inset-panel" style={{ padding: 12, background: currentTrackMeta.surfaceTint }}>
                <strong style={{ fontSize: 13 }}>
                  {isVi ? 'Bắt đầu từ Tình huống Quen thuộc:' : 'Start with a Familiar Problem:'}
                </strong>
                <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.5 }}>
                  {isVi ? selectedLesson.familiarProblemVi : selectedLesson.familiarProblemEn}
                </p>
              </div>
              {selectedLesson.keyTerms && selectedLesson.keyTerms.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
                  {selectedLesson.keyTerms.map((kt) => (
                    <div key={kt.term} className="inset-panel" style={{ padding: '8px 10px' }}>
                      <strong style={{ fontSize: 11.5, color: currentTrackMeta.accentHex }}>
                        {kt.term}
                      </strong>
                      <div style={{ fontSize: 11, color: 'var(--ink-secondary)', marginTop: 2, lineHeight: 1.4 }}>
                        {isVi ? kt.plainVi : kt.plainEn}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="inset-panel" style={{ padding: 10 }}>
                <strong style={{ fontSize: 12 }}>{isVi ? 'Mục tiêu đạt được:' : 'Learning Objectives:'}</strong>
                <ul style={{ margin: '6px 0 0 18px', padding: 0, fontSize: 12, lineHeight: 1.5 }}>
                  {(isVi ? selectedLesson.learningObjectivesVi : selectedLesson.learningObjectivesEn).map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Step 2: Interactive Animation / Video Controls / Diagrams */}
          {lessonStep === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <AcademyVisualDemo
                demoType={selectedLesson.visualDemoType}
                locale={state.locale}
                captionVi={selectedLesson.visualCaptionVi}
                captionEn={selectedLesson.visualCaptionEn}
                transcriptVi={selectedLesson.transcriptVi}
                transcriptEn={selectedLesson.transcriptEn}
                externalReferences={selectedLesson.externalReferences}
              />
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                {renderTrackGraphic(selectedLesson.visualType, state.locale)}
              </div>
            </div>
          )}

          {/* Step 3: Clear Analogy vs Formal Scientific Definition */}
          {lessonStep === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(selectedLesson.analogyVi || selectedLesson.analogyEn) && (
                <div className="inset-panel" style={{ padding: 11, background: '#fffbeb', borderColor: '#fde68a' }}>
                  <strong style={{ fontSize: 12, color: '#b45309' }}>
                    {isVi ? 'Ví dụ So sánh Trực quan (Analogy — Chỉ để hình dung):' : 'Analogy (Mental Model Only):'}
                  </strong>
                  <p style={{ margin: '4px 0 0', fontSize: 12.5, lineHeight: 1.45 }}>
                    {isVi ? selectedLesson.analogyVi : selectedLesson.analogyEn}
                  </p>
                </div>
              )}
              <div className="inset-panel" style={{ padding: 12, background: '#f8fafc', borderColor: '#cbd5e1' }}>
                <strong style={{ fontSize: 12.5, color: '#0f172a' }}>
                  {isVi ? 'Định nghĩa & Cơ chế Khoa học Chính xác:' : 'Formal Scientific Mechanism:'}
                </strong>
                <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.55 }}>
                  {isVi ? selectedLesson.formalMechanismVi : selectedLesson.formalMechanismEn}
                </p>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 8 }}>
                  {isVi ? 'Nguồn chuẩn:' : 'Reference:'} {selectedLesson.sourceReference}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Practical AI Factory Application & Common Misconception */}
          {lessonStep === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="inset-panel" style={{ padding: 11, background: '#f0fdfa', borderColor: '#99f6e4' }}>
                <strong style={{ fontSize: 12.5, color: '#0f766e' }}>
                  {isVi ? 'Áp dụng Thực tế trong Xưởng AI Factory:' : 'Practical AI Factory Application:'}
                </strong>
                <p style={{ margin: '5px 0 0', fontSize: 12.5, lineHeight: 1.5 }}>
                  {isVi ? selectedLesson.exampleVi : selectedLesson.exampleEn}
                </p>
                <div style={{ fontSize: 12, fontWeight: 700, marginTop: 6, color: '#0d9488' }}>
                  {isVi ? selectedLesson.gameplayBenefitVi : selectedLesson.gameplayBenefitEn}
                </div>
              </div>
              <div className="inset-panel" style={{ padding: 11, background: '#fef2f2', borderColor: '#fecaca' }}>
                <strong style={{ fontSize: 12, color: '#b91c1c' }}>
                  {isVi ? 'Ngộ nhận Phổ biến cần Tránh:' : 'Common Misconception:'}
                </strong>
                <p style={{ margin: '4px 0 0', fontSize: 12.5, lineHeight: 1.45 }}>
                  {isVi ? selectedLesson.misconceptionVi : selectedLesson.misconceptionEn}
                </p>
              </div>
            </div>
          )}

          {/* Step 5: Interactive Challenge + Immediate Evaluation */}
          {lessonStep === 5 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {lessonQuestions.length > 1 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {lessonQuestions.map((lq, i) => (
                    <button
                      key={lq.questionId}
                      type="button"
                      className={`btn btn-sm ${
                        activeQuestion.questionId === lq.questionId ? 'btn-primary' : 'btn-outline'
                      }`}
                      onClick={() => loadQuestion(lq)}
                    >
                      {isVi ? `Thử thách #${i + 1}` : `Challenge #${i + 1}`}
                    </button>
                  ))}
                </div>
              )}
              {renderQuestionInteractive(activeQuestion)}
              {(lastEvaluation || solvedInLessonCount > 0) && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    paddingTop: 4,
                  }}
                >
                  <button
                    type="button"
                    data-testid="academy-goto-summary-btn"
                    className="btn btn-primary btn-sm"
                    style={{
                      background: currentTrackMeta.accentHex,
                      borderColor: currentTrackMeta.accentHex,
                    }}
                    onClick={() => changeLessonStep(selectedLesson.id, 6)}
                  >
                    {isVi
                      ? 'Đến Bước 6: Tổng kết & Hoàn thành →'
                      : 'Continue to Step 6: Completion Summary →'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Step 6: Dedicated Completion Summary & Clean Exit Navigation */}
          {lessonStep === 6 && (
            <div
              data-testid="academy-lesson-complete-summary"
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div
                className="inset-panel"
                style={{
                  padding: 14,
                  background: '#f0fdf4',
                  border: '1px solid #86efac',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CheckCircle2 size={20} color="#15803d" />
                    <strong style={{ fontSize: 15, color: '#14532d' }}>
                      {isVi ? 'Hoàn thành Bài học Thực hành!' : 'Practical Lesson Completed!'}
                    </strong>
                  </div>
                  <span
                    className={
                      MASTERY_BADGE[lessonConceptMastery?.status ?? 'introduced'].cls
                    }
                  >
                    {isVi
                      ? MASTERY_BADGE[lessonConceptMastery?.status ?? 'introduced'].vi
                      : MASTERY_BADGE[lessonConceptMastery?.status ?? 'introduced'].en}
                  </span>
                </div>

                <div style={{ fontSize: 13, color: '#166534' }}>
                  {isVi
                    ? `Bạn đã giải đúng ${solvedInLessonCount}/${lessonQuestions.length} thử thách trong bài "${selectedLesson.titleVi}".`
                    : `You solved ${solvedInLessonCount}/${lessonQuestions.length} challenges in "${selectedLesson.titleEn}".`}
                </div>

                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: '#ffffff',
                    border: '1px solid #bbf7d0',
                    fontSize: 12,
                    color: '#0f766e',
                  }}
                >
                  <strong>{isVi ? 'Lợi ích Áp dụng Vào Game:' : 'Unlocked Factory Application:'}</strong>{' '}
                  {isVi ? selectedLesson.gameplayBenefitVi : selectedLesson.gameplayBenefitEn}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                {nextLessonInTrack && (
                  <button
                    type="button"
                    data-testid="academy-next-lesson-btn"
                    className="btn btn-primary btn-sm"
                    style={{
                      background: currentTrackMeta.accentHex,
                      borderColor: currentTrackMeta.accentHex,
                    }}
                    onClick={() => {
                      onCompleteLesson?.(selectedLesson.id);
                      openLesson(nextLessonInTrack, 1);
                    }}
                  >
                    {isVi
                      ? `Bài tiếp theo: ${nextLessonInTrack.titleVi} →`
                      : `Continue to Next Lesson →`}
                  </button>
                )}

                <button
                  type="button"
                  data-testid="academy-return-course-btn"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    onCompleteLesson?.(selectedLesson.id);
                    setSubView('track');
                  }}
                >
                  <ArrowLeft size={13} />
                  {isVi ? 'Quay lại Khóa học' : 'Return to Course Overview'}
                </button>

                <button
                  type="button"
                  data-testid="academy-return-hub-btn"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    onCompleteLesson?.(selectedLesson.id);
                    setSubView('hub');
                  }}
                >
                  <Compass size={13} />
                  {isVi ? 'Về 5 Học viện' : 'Back to Academy'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => changeLessonStep(selectedLesson.id, 5)}
                >
                  <RefreshCw size={12} />
                  {isVi ? 'Xem lại Thử thách' : 'Review Challenges'}
                </button>
              </div>
            </div>
          )}

          {/* Step Navigation Footer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-soft)', paddingTop: 10 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={lessonStep <= 1}
              onClick={() => changeLessonStep(selectedLesson.id, lessonStep - 1)}
            >
              {isVi ? '← Bước trước' : '← Previous Step'}
            </button>
            <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
              {isVi ? 'Tiến độ học được lưu tự động khi bạn rời đi' : 'Lesson step progress is saved automatically'}
            </span>
            {lessonStep < 6 ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ background: currentTrackMeta.accentHex, borderColor: currentTrackMeta.accentHex }}
                onClick={() => changeLessonStep(selectedLesson.id, lessonStep + 1)}
              >
                {isVi ? 'Bước tiếp theo →' : 'Next Step →'}
              </button>
            ) : (
              <button
                type="button"
                data-testid="academy-finish-lesson-btn"
                className="btn btn-primary btn-sm"
                style={{ background: '#15803d', borderColor: '#15803d' }}
                onClick={() => {
                  onCompleteLesson?.(selectedLesson.id);
                  setSubView('track');
                }}
              >
                {isVi ? 'Hoàn thành & Về Khóa học ✓' : 'Finish & Return to Course ✓'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: SPACED RETRIEVAL REVIEW */}
      {subView === 'review' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ fontSize: 15 }}>
              {isVi ? 'Ôn tập Lặp ngắt quãng (Spaced Review)' : 'Spaced Repetition Review'}
            </strong>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSubView('hub')}
            >
              <ArrowLeft size={12} />
              {isVi ? 'Về 5 Học viện' : 'Back to Hub'}
            </button>
          </div>
          {renderQuestionInteractive(activeQuestion)}
        </div>
      )}
    </div>
  );
}
