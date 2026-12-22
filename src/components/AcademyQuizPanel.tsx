import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  Compass,
  Cpu,
  Gift,
  Layers,
  Lightbulb,
  Lock,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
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
  getCanonicalAcademyProgress,
  getLessonsForAcademy,
  getNextReviewQuestion,
  getQuestionsForLesson,
  getTrackRewardMeta,
  getUnlockedAiAcademyLevels,
  isLessonCanonicallyCompleted,
  resolveVideoForLesson,
} from '../core/academy';
import type {
  AcademyLesson,
  AcademyQuestion,
  AcademyTrackId,
  QuizSubmissionEvaluation,
} from '../core/academy/types';
import {
  DEMO_ALLOWED_LESSON_IDS,
  DEMO_UNAVAILABLE_LABEL,
  isDemoEdition,
  isDemoLessonAllowed,
} from '../core/demo';
import { GameState } from '../types/game';
import { AcademyVideoPlayer } from './AcademyVideoPlayer';

interface AcademyQuizPanelProps {
  state: GameState;
  initialConceptId?: string | null;
  initialTrackId?: AcademyTrackId | null;
  onSubmitAnswer: (
    questionId: string,
    submittedAnswer: string | string[]
  ) =>
    | {
        evaluation: QuizSubmissionEvaluation;
        xpAwarded: number;
        lessonJustCompleted?: boolean;
        trackJustCompleted?: boolean;
      }
    | undefined;
  onDismissRecommendation: (recommendationId: string) => void;
  onSaveLessonStep?: (lessonId: string, step: number) => void;
  onCompleteLesson?: (lessonId: string) => void;
}

type AcademySubView = 'hub' | 'track' | 'lesson' | 'review';

const TRACK_ICON: Record<AcademyTrackId, typeof Palette> = {
  design: Palette,
  technical: Code2,
  product: Layers,
  business: Briefcase,
  ai: Cpu,
};

function getTrackEarnedStatText(
  trackId: AcademyTrackId,
  mods: ReturnType<typeof computeAcademyGameplayModifiers>
): string {
  switch (trackId) {
    case 'design':
      return `UI +${mods.uiQualityBonus ?? 0}`;
    case 'technical':
      return `Debug +${Math.round((mods.debuggingEfficiencyBonus ?? 0) * 100)}%`;
    case 'product':
      return `Scope +${Math.round((mods.scopeClarityBonus ?? 0) * 100)}%`;
    case 'business':
      return `Biz +${Math.round((mods.marketingEfficiencyBonus ?? 0) * 100)}%`;
    case 'ai':
      return `AI Prompt +${Math.round((mods.promptEfficiencyBonus ?? 0) * 100)}%`;
  }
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
    if (isLessonCanonicallyCompleted(academy, lid)) return 1;
    const saved = academy.lessonDrafts?.[lid]?.currentStep;
    return saved === 2 ? 2 : 1;
  });
  const [isReplayingLesson, setIsReplayingLesson] = useState<boolean>(false);
  const [sessionSolvedIds, setSessionSolvedIds] = useState<string[]>([]);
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
    lessonJustCompleted?: boolean;
    trackJustCompleted?: boolean;
  } | null>(null);
  const [videoSeekSec, setVideoSeekSec] = useState<number | null>(null);
  const [showCourseCertBanner, setShowCourseCertBanner] = useState<boolean>(false);

  useEffect(() => {
    if (initialConceptId) {
      const target = ACADEMY_LESSONS.find((l) => l.conceptId === initialConceptId);
      if (target) {
        const done = isLessonCanonicallyCompleted(academy, target.id, target.conceptId);
        const saved = academy.lessonDrafts?.[target.id]?.currentStep;
        openLesson(target, done ? 1 : saved === 2 ? 2 : 1, done);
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

  const currentLessonIdx = useMemo(
    () => trackLessons.findIndex((l) => l.id === selectedLesson.id),
    [trackLessons, selectedLesson.id]
  );
  const nextLessonInTrack =
    currentLessonIdx >= 0 && currentLessonIdx + 1 < trackLessons.length
      ? trackLessons[currentLessonIdx + 1]
      : null;

  const lessonConceptMastery = academy?.conceptMastery?.[selectedLesson.conceptId];
  const isSelectedLessonCompleted = isLessonCanonicallyCompleted(
    academy,
    selectedLesson.id,
    selectedLesson.conceptId
  );

  const isQuestionSolved = (qId: string): boolean => {
    if (isReplayingLesson) {
      return sessionSolvedIds.includes(qId);
    }
    if (sessionSolvedIds.includes(qId)) return true;
    return Boolean(
      lessonConceptMastery?.answeredQuestionIds.includes(qId) &&
        !lessonConceptMastery?.incorrectQuestionIds.includes(qId)
    );
  };

  const solvedInLessonCount = lessonQuestions.filter((q) =>
    isQuestionSolved(q.questionId)
  ).length;

  const allLessonQuestionsPassed =
    lessonQuestions.length > 0 && solvedInLessonCount >= lessonQuestions.length;

  const showCertificateCard =
    lessonStep === 2 &&
    (allLessonQuestionsPassed || (!isReplayingLesson && isSelectedLessonCompleted));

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
    const clamped = Math.max(1, Math.min(2, nextStep));
    setLessonStep(clamped);
    // Only persist draft step for lessons that are NOT yet completed
    if (!isLessonCanonicallyCompleted(academy, lessonId)) {
      onSaveLessonStep?.(lessonId, clamped);
    }
  };

  const openLesson = (
    lesson: AcademyLesson,
    explicitStep?: number,
    replayMode = false
  ) => {
    const alreadyDone = isLessonCanonicallyCompleted(
      academy,
      lesson.id,
      lesson.conceptId
    );
    const savedStep = academy.lessonDrafts?.[lesson.id]?.currentStep;
    const stepToUse =
      explicitStep ?? (alreadyDone || replayMode ? 1 : savedStep === 2 ? 2 : 1);

    setSelectedTrackId(lesson.academyId);
    setSelectedLessonId(lesson.id);
    setLessonStep(stepToUse);
    setIsReplayingLesson(replayMode || alreadyDone);
    setSessionSolvedIds([]);
    setVideoSeekSec(null);

    if (!alreadyDone) {
      onSaveLessonStep?.(lesson.id, stepToUse);
    }
    const qs = getQuestionsForLesson(lesson.id);
    // If resuming an incomplete lesson at Step 2, open the first unsolved question
    const firstUnsolved =
      !alreadyDone && !replayMode
        ? qs.find((q) => {
            const m = academy.conceptMastery[lesson.conceptId];
            return !(
              m?.answeredQuestionIds.includes(q.questionId) &&
              !m?.incorrectQuestionIds.includes(q.questionId)
            );
          })
        : qs[0];
    loadQuestion(firstUnsolved ?? qs[0] ?? ACADEMY_QUESTIONS[0]);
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
    if (!res) return;

    setLastEvaluation(res);

    if (res.evaluation.isCorrect && subView === 'lesson') {
      const nextSolved = Array.from(
        new Set([...sessionSolvedIds, activeQuestion.questionId])
      );
      setSessionSolvedIds(nextSolved);

      const solvedNowCount = lessonQuestions.filter((q) => {
        if (nextSolved.includes(q.questionId)) return true;
        if (isReplayingLesson) return false;
        return Boolean(
          lessonConceptMastery?.answeredQuestionIds.includes(q.questionId) &&
            !lessonConceptMastery?.incorrectQuestionIds.includes(q.questionId)
        );
      }).length;

      if (lessonQuestions.length > 0 && solvedNowCount >= lessonQuestions.length) {
        onCompleteLesson?.(selectedLesson.id);
      }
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
  }, [
    activeQuestion,
    matchSelections,
    selectedMulti.length,
    selectedSingle.length,
    shortAnswerText,
  ]);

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

  const canonicalProgress = getCanonicalAcademyProgress(academy);
  const currentTrackMeta = ACADEMY_TRACKS_BY_ID[selectedTrackId];
  const currentTrackSummary = getAcademyTrackSummary(academy, selectedTrackId);
  const currentTrackReward = getTrackRewardMeta(selectedTrackId);
  const isTrackFullyCompleted = currentTrackSummary.progressPct === 100;

  const nextUnsolvedQuestionInLesson = lessonQuestions.find(
    (q) => q.questionId !== activeQuestion.questionId && !isQuestionSolved(q.questionId)
  );

  const renderQuestionInteractive = (question: AcademyQuestion) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <span className="pill pill-teal" style={{ fontSize: 10.5 }}>
          {isVi ? 'Câu hỏi kiểm tra' : 'Verification Question'} • {question.difficulty}
        </span>
        <span style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
          {isVi ? question.learningObjectiveVi : question.learningObjectiveEn}
        </span>
      </div>

      <div
        style={{
          fontSize: 14.5,
          fontWeight: 700,
          lineHeight: 1.5,
          whiteSpace: 'pre-line',
          color: 'var(--ink-primary)',
        }}
      >
        {isVi ? question.questionVi : question.questionEn}
      </div>

      {question.visualSnippet && (
        <pre
          className="mono"
          style={{
            margin: 0,
            padding: 10,
            borderRadius: 8,
            background: 'var(--surface-recessed)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
            fontSize: 11.5,
            overflowX: 'auto',
            lineHeight: 1.45,
          }}
        >
          {question.visualSnippet}
        </pre>
      )}

      {/* match_concept with pairs */}
      {question.kind === 'match_concept' &&
      question.matchPairs &&
      question.matchPairs.length > 0 ? (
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
              <strong style={{ fontSize: 12.5, color: 'var(--ink-primary)' }}>
                {isVi ? pair.leftVi : pair.leftEn}
              </strong>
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
                  border: '1px solid var(--slate-border)',
                  background: 'var(--slate-deep)',
                  color: 'var(--ink-primary)',
                  fontSize: 12,
                }}
              >
                <option value="">
                  {isVi ? '-- Chọn định nghĩa khớp --' : '-- Choose matching meaning --'}
                </option>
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
              border: '1px solid var(--slate-border)',
              background: 'var(--slate-deep)',
              color: 'var(--ink-primary)',
              fontSize: 13.5,
              maxWidth: 340,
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
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-primary)' }}>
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
                  padding: '9px 11px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  cursor: 'pointer',
                  color: 'var(--ink-primary)',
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
                style={{
                  padding: '10px 12px',
                  textAlign: 'left',
                  fontSize: 13,
                  color: 'var(--ink-primary)',
                }}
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
          {isVi ? 'Kiểm tra đáp án' : 'Submit Answer'}
        </button>

        {lastEvaluation && !lastEvaluation.evaluation.isCorrect && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => loadQuestion(question)}
          >
            <RefreshCw size={12} />
            {isVi ? 'Thử lại câu này' : 'Retry Question'}
          </button>
        )}

        {lastEvaluation &&
          lastEvaluation.evaluation.isCorrect &&
          subView === 'lesson' &&
          nextUnsolvedQuestionInLesson && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{
                background: 'var(--primary)',
                borderColor: 'var(--primary)',
                color: '#FFFFFF',
                fontWeight: 800,
              }}
              onClick={() => loadQuestion(nextUnsolvedQuestionInLesson)}
            >
              {isVi ? 'Sang Câu tiếp theo' : 'Next Question'}
              <ArrowRight size={13} />
            </button>
          )}
      </div>

      {/* Immediate Post-Submission Feedback (NEVER shown beforehand) */}
      {lastEvaluation && (
        <div
          className="inset-panel"
          style={{
            padding: 12,
            background: lastEvaluation.evaluation.isCorrect
              ? 'var(--status-success-bg)'
              : 'var(--status-danger-bg)',
            border: `1px solid ${
              lastEvaluation.evaluation.isCorrect
                ? 'var(--status-success-border)'
                : 'var(--status-danger-border)'
            }`,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            color: 'var(--text-primary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 13.5, color: lastEvaluation.evaluation.isCorrect ? 'var(--status-success-text)' : 'var(--status-danger-text)' }}>
            {lastEvaluation.evaluation.isCorrect ? (
              <>
                <CheckCircle2 size={16} color="var(--status-success-text)" />
                {lastEvaluation.xpAwarded > 0
                  ? isVi
                    ? `Chính xác! +${lastEvaluation.xpAwarded} XP kỹ năng`
                    : `Correct! +${lastEvaluation.xpAwarded} Skill XP`
                  : isVi
                  ? 'Chính xác! (Đã nhận thưởng bài này trước đó)'
                  : 'Correct! (Reward already claimed previously)'}
              </>
            ) : (
              <>
                <XCircle size={16} color="var(--status-danger-text)" />
                {isVi
                  ? 'Chưa chính xác — Xem giải thích và chọn lại đáp án đúng nhé!'
                  : 'Not quite — Review why and try again!'}
              </>
            )}
          </div>
          {!lastEvaluation.evaluation.isCorrect && (
            <div style={{ fontSize: 12.5, color: 'var(--status-danger-text)' }}>
              <strong>{isVi ? 'Lý do chưa đúng:' : 'Why your choice misses:'}</strong>{' '}
              {(isVi
                ? lastEvaluation.evaluation.selectedFeedbackVi
                : lastEvaluation.evaluation.selectedFeedbackEn) ??
                (isVi
                  ? 'Hãy đối chiếu với giải thích bên dưới và thử lại.'
                  : 'Review the explanation below and retry.')}
            </div>
          )}
          <div style={{ fontSize: 12.5, color: 'var(--text-primary)', lineHeight: 1.5 }}>
            <strong>{isVi ? 'Giải thích:' : 'Explanation:'}</strong>{' '}
            {isVi
              ? lastEvaluation.evaluation.explanationVi
              : lastEvaluation.evaluation.explanationEn}
          </div>
          <div style={{ fontSize: 12, color: 'var(--accent-teal)', fontWeight: 600 }}>
            <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            {isVi
              ? lastEvaluation.evaluation.gameplayTipVi
              : lastEvaluation.evaluation.gameplayTipEn}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
            <button
              type="button"
              data-testid="rewatch-video-btn"
              className="btn btn-outline btn-sm"
              style={{ fontSize: 11.5 }}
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
              {isVi ? '↺ Xem lại Video tình huống' : '↺ Rewatch Video'}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Live Skill Effects Summary Strip */}
      {subView !== 'lesson' && (
        <div className="card" style={{ background: 'var(--bg-surface)', padding: '11px 14px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: 14.5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Award size={16} color="var(--mint)" />
                {isVi
                  ? '5 Học viện Kỹ năng — Học & Nhận Điểm Cộng Trực Tiếp'
                  : 'Five Skill Academies — Direct Per-Lesson Skill Rewards'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 2 }}>
                {isDemoEdition()
                  ? isVi
                    ? `Bản Demo: đã mở ${DEMO_ALLOWED_LESSON_IDS.length} bài học tinh tuyển (2 bài/Học viện) • Đã hoàn thành ${DEMO_ALLOWED_LESSON_IDS.filter((id) => isLessonCanonicallyCompleted(academy, id, ACADEMY_LESSONS.find((l) => l.id === id)?.conceptId ?? '')).length}/${DEMO_ALLOWED_LESSON_IDS.length}`
                    : `Demo Edition: ${DEMO_ALLOWED_LESSON_IDS.length} curated lessons (2 per Academy) • Completed ${DEMO_ALLOWED_LESSON_IDS.filter((id) => isLessonCanonicallyCompleted(academy, id, ACADEMY_LESSONS.find((l) => l.id === id)?.conceptId ?? '')).length}/${DEMO_ALLOWED_LESSON_IDS.length}`
                  : isVi
                  ? `Đã hoàn thành ${canonicalProgress.completedCount}/${ACADEMY_LESSONS.length} bài học • Trả lời đúng ${academy.totalCorrectAnswers}/${academy.totalQuestionsAnswered} câu hỏi • Hoàn thành mỗi bài được cộng điểm kỹ năng ngay lập tức`
                  : `Completed ${canonicalProgress.completedCount}/${ACADEMY_LESSONS.length} lessons • Correct ${academy.totalCorrectAnswers}/${academy.totalQuestionsAnswered} • Every completed lesson grants immediate stat bonuses`}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span
                className="pill mono"
                style={{
                  background: 'var(--surface-secondary)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--accent-purple)',
                }}
              >
                UI +{mods.uiQualityBonus ?? 0}
              </span>
              <span
                className="pill mono"
                style={{
                  background: 'var(--status-info-bg)',
                  border: '1px solid var(--status-info-border)',
                  color: 'var(--status-info-text)',
                }}
              >
                Debug +{Math.round((mods.debuggingEfficiencyBonus ?? 0) * 100)}%
              </span>
              <span
                className="pill mono"
                style={{
                  background: 'var(--status-success-bg)',
                  border: '1px solid var(--status-success-border)',
                  color: 'var(--status-success-fg)',
                }}
              >
                Scope +{Math.round((mods.scopeClarityBonus ?? 0) * 100)}%
              </span>
              <span
                className="pill mono"
                style={{
                  background: 'var(--status-warning-bg)',
                  border: '1px solid var(--status-warning-border)',
                  color: 'var(--status-warning-text)',
                }}
              >
                Biz +{Math.round((mods.marketingEfficiencyBonus ?? 0) * 100)}%
              </span>
              <span
                className="pill mono"
                style={{
                  background: 'var(--status-info-bg)',
                  border: '1px solid var(--status-info-border)',
                  color: 'var(--accent-purple)',
                }}
              >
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
                  background: 'var(--surface-secondary)',
                  border: `1px solid ${currentTrackMeta.accentHex}`,
                  color: 'var(--text-primary)',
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
              const reviewQ = getNextReviewQuestion(
                academy,
                undefined,
                state.gameClock.simEpochMs
              );
              loadQuestion(reviewQ);
              setSubView('review');
            }}
          >
            <RefreshCw size={13} />
            {isVi
              ? `Ôn tập Lặp ngắt quãng (${dueConcepts.length})`
              : `Spaced Review (${dueConcepts.length})`}
          </button>
        </div>
      </div>

      {/* Recommendations triggered by real gameplay mistakes */}
      {subView === 'hub' && activeRecommendations.length > 0 && (
        <div
          className="card"
          style={{
            background: 'var(--status-warning-bg)',
            borderColor: 'var(--status-warning-border)',
            padding: 12,
          }}
        >
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 800,
              marginBottom: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: 'var(--status-warning-text)',
            }}
          >
            <Lightbulb size={14} color="var(--status-warning-text)" />
            {isVi
              ? 'Đề xuất Học tập từ Tình huống Dự án Thực tế:'
              : 'Recommended from Real Project Mistakes:'}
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
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'var(--slate-deep)',
                    border: '1px solid var(--slate-border)',
                  }}
                >
                  <div style={{ fontSize: 12 }}>
                    <strong style={{ color: 'var(--ink-primary)' }}>
                      {isVi ? rec.titleVi : rec.titleEn}
                    </strong>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                      {isVi ? rec.reasonVi : rec.reasonEn}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => targetLesson && openLesson(targetLesson, 1)}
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

      {/* VIEW 1: CLEAN FIVE-ACADEMY LEARNING HUB */}
      {subView === 'hub' && (
        <div
          data-testid="learning-hub"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(265px, 1fr))',
            gap: 12,
          }}
        >
          {ACADEMY_TRACKS.map((track) => {
            const Icon = TRACK_ICON[track.id];
            const summary = getAcademyTrackSummary(academy, track.id);
            const reward = getTrackRewardMeta(track.id);
            const skillLv = state.skills[track.linkedSkill]?.level ?? 1;
            const trackLessonsList = getLessonsForAcademy(track.id);
            const nextLesson =
              trackLessonsList.find((l) => l.id === summary.nextRecommendedLessonId) ??
              trackLessonsList[0];
            const trackCompleted = summary.progressPct === 100;

            return (
              <div
                key={track.id}
                data-testid={`academy-track-${track.id}`}
                className="card"
                style={{
                  padding: 0,
                  borderTop: `4px solid ${track.accentHex}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  overflow: 'hidden',
                }}
              >
                {/* Header */}
                <div
                  style={{
                    background: 'var(--surface-secondary)',
                    padding: '12px 14px',
                    borderBottom: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: track.accentHex }}>
                      <Icon size={17} />
                      <strong style={{ fontSize: 14, color: 'var(--ink-primary)' }}>
                        {isVi ? track.titleVi : track.titleEn}
                      </strong>
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-secondary)', marginTop: 3 }}>
                      {isVi ? track.subtitleVi : track.subtitleEn}
                    </div>
                  </div>
                  <span
                    className="pill mono"
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      borderColor: track.accentHex,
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

                  {/* Per-lesson reward badge */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '6px 9px',
                      borderRadius: 8,
                      background: 'var(--slate-deep)',
                      border: '1px solid var(--slate-border)',
                      fontSize: 11.5,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--ink-secondary)' }}>
                      <Gift size={13} color="var(--mint)" />
                      {isVi ? `Mỗi bài: ${reward.statDeltaLabel}` : `Per lesson: ${reward.statDeltaLabel}`}
                    </span>
                    <strong className="mono" style={{ color: 'var(--mint)' }}>
                      {getTrackEarnedStatText(track.id, mods)}
                    </strong>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                      <span style={{ color: 'var(--ink-secondary)' }}>
                        {isVi
                          ? `${summary.completedLessons}/${summary.totalLessons} bài học hoàn thành`
                          : `${summary.completedLessons}/${summary.totalLessons} lessons completed`}
                      </span>
                      <strong className="mono" style={{ color: trackCompleted ? 'var(--mint)' : 'var(--ink-primary)' }}>
                        {summary.progressPct}%
                      </strong>
                    </div>
                    <div className="progress-track" style={{ height: 7 }}>
                      <div
                        className="progress-fill"
                        style={{
                          width: `${summary.progressPct}%`,
                          background: trackCompleted ? '#10b981' : track.accentHex,
                        }}
                      />
                    </div>
                  </div>

                  {trackCompleted ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: 'var(--status-success-text)',
                      }}
                    >
                      <Trophy size={13} />
                      {isVi ? 'Đã cấp Chứng nhận Hoàn thành Khóa học!' : 'Course Certificate Earned!'}
                    </div>
                  ) : (
                    nextLesson && (
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                        {isVi ? 'Bài tiếp theo:' : 'Next:'}{' '}
                        <strong style={{ color: 'var(--ink-primary)' }}>
                          {isVi ? nextLesson.titleVi : nextLesson.titleEn}
                        </strong>
                      </div>
                    )
                  )}

                  <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                    <button
                      type="button"
                      data-testid={`academy-open-track-${track.id}`}
                      className="btn btn-primary btn-sm"
                      style={{ background: track.accentHex, borderColor: track.accentHex, flex: 1 }}
                      onClick={() => {
                        setSelectedTrackId(track.id);
                        setShowCourseCertBanner(false);
                        setSubView('track');
                      }}
                    >
                      {isVi ? 'Mở Học viện' : 'Open Academy'}
                    </button>
                    {nextLesson && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openLesson(nextLesson, 1, trackCompleted)}
                      >
                        {trackCompleted
                          ? isVi
                            ? 'Học lại'
                            : 'Replay'
                          : summary.completedLessons > 0
                          ? isVi
                            ? 'Học tiếp'
                            : 'Continue'
                          : isVi
                          ? 'Bắt đầu'
                          : 'Start'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: INSIDE AN ACADEMY */}
      {subView === 'track' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            className="card"
            style={{
              borderLeft: `4px solid ${currentTrackMeta.accentHex}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 15.5, color: 'var(--ink-primary)' }}>
                  {isVi ? currentTrackMeta.titleVi : currentTrackMeta.titleEn}
                </strong>
                <span className="pill pill-teal mono" style={{ fontSize: 11 }}>
                  {getTrackEarnedStatText(selectedTrackId, mods)} ({currentTrackSummary.completedLessons}/{currentTrackSummary.totalLessons})
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 3 }}>
                {isVi ? currentTrackMeta.purposeVi : currentTrackMeta.purposeEn}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--mint)', marginTop: 4, fontWeight: 700 }}>
                <Gift size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                {isVi
                  ? `Phần thưởng mỗi bài hoàn thành: ${currentTrackReward.statDeltaLabel} + ${currentTrackReward.completionXpBonus} XP thưởng hoàn thành`
                  : `Reward per completed lesson: ${currentTrackReward.statDeltaLabel} + ${currentTrackReward.completionXpBonus} completion XP`}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {isTrackFullyCompleted && (
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{
                    background: 'var(--status-success-bg)',
                    border: '1px solid var(--status-success-border)',
                    color: 'var(--status-success-text)',
                    fontWeight: 700,
                  }}
                  onClick={() => setShowCourseCertBanner((prev) => !prev)}
                >
                  <Trophy size={13} />
                  {isVi ? 'Chứng nhận Khóa học' : 'Course Certificate'}
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSubView('hub')}
              >
                <ArrowLeft size={12} />
                {isVi ? 'Về 5 Học viện' : 'All 5 Academies'}
              </button>
            </div>
          </div>

          {/* Course Completion Certificate Banner when 100% done */}
          {isTrackFullyCompleted && showCourseCertBanner && (
            <div
              className="card"
              style={{
                background:
                  'linear-gradient(135deg, #ECFDF3 0%, #FFFFFF 55%, #FFFBEB 100%)',
                border: '2px solid var(--status-success-border)',
                padding: 18,
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Trophy size={30} color="var(--status-warning-text)" />
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.12em', color: 'var(--status-success-text)', textTransform: 'uppercase' }}>
                {isVi ? 'CHỨNG NHẬN HOÀN THÀNH KHÓA HỌC' : 'CERTIFICATE OF COURSE COMPLETION'}
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
                {isVi ? currentTrackMeta.titleVi : currentTrackMeta.titleEn}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {isVi
                  ? `Chứng nhận nhà sáng lập ${state.studioName} đã hoàn thành xuất sắc ${currentTrackSummary.totalLessons}/${currentTrackSummary.totalLessons} bài học và nhận trọn bộ ${getTrackEarnedStatText(selectedTrackId, mods)}.`
                  : `Awarded to ${state.studioName} for completing ${currentTrackSummary.totalLessons}/${currentTrackSummary.totalLessons} modules and unlocking ${getTrackEarnedStatText(selectedTrackId, mods)}.`}
              </div>
            </div>
          )}

          {/* Progressive 8-Level AI Discovery Strip — ONLY inside AI Skills */}
          {selectedTrackId === 'ai' && (
            <div
              data-testid="ai-8level-discovery-map"
              className="card"
              style={{ borderColor: '#C4B5FD', background: '#FAF5FF', padding: 11 }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--accent-purple)', marginBottom: 7 }}>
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
                        opacity: unlocked ? 1 : 0.6,
                        fontSize: 11.5,
                      }}
                      onClick={() => unlocked && targetLesson && openLesson(targetLesson, 1)}
                    >
                      {unlocked ? (
                        <CheckCircle2 size={12} color="var(--status-success-text)" />
                      ) : (
                        <Lock size={12} color="var(--text-muted)" />
                      )}
                      <span>
                        {unlocked
                          ? isVi
                            ? path.titleVi
                            : path.titleEn
                          : isVi
                          ? `Cấp ${path.level} — Hoàn thành Cấp ${path.level - 1} để mở`
                          : `Level ${path.level} — Finish Level ${path.level - 1} to unlock`}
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
              const isCompleted = isLessonCanonicallyCompleted(
                academy,
                lesson.id,
                lesson.conceptId
              );
              const hasActiveStep2Draft = !isCompleted && draft?.currentStep === 2;
              const isInProgress =
                !isCompleted && (hasActiveStep2Draft || (mastery?.attempts ?? 0) > 0);
              const isAiLocked =
                selectedTrackId === 'ai' &&
                !unlockedAiLevels.includes(lesson.moduleNumber);
              const isDemoLocked = isDemoEdition() && !isDemoLessonAllowed(lesson.id);
              const isLockedCard = isAiLocked || isDemoLocked;
              const qCount = getQuestionsForLesson(lesson.id).length;

              return (
                <div
                  key={lesson.id}
                  data-testid={`academy-lesson-card-${lesson.id}`}
                  className="card"
                  style={{
                    borderLeft: `4px solid ${
                      isLockedCard
                        ? '#64748b'
                        : isCompleted
                        ? '#10b981'
                        : currentTrackMeta.accentHex
                    }`,
                    opacity: isDemoLocked ? 0.54 : isAiLocked ? 0.72 : 1,
                    filter: isDemoLocked ? 'grayscale(0.55)' : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontSize: 13.5, color: 'var(--ink-primary)' }}>
                        {isVi ? lesson.titleVi : lesson.titleEn}
                      </strong>
                      {isDemoLocked ? (
                        <span className="pill pill-amber mono" style={{ fontSize: 9.5, flexShrink: 0, fontWeight: 800 }}>
                          {DEMO_UNAVAILABLE_LABEL}
                        </span>
                      ) : isCompleted ? (
                        <span
                          className="pill pill-teal"
                          style={{
                            fontSize: 10.5,
                            flexShrink: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <CheckCircle2 size={11} />
                          {isVi ? 'Đã hoàn thành' : 'Completed'}
                        </span>
                      ) : isInProgress ? (
                        <span className="pill pill-amber" style={{ fontSize: 10.5, flexShrink: 0 }}>
                          {isVi ? 'Đang học' : 'In Progress'}
                        </span>
                      ) : (
                        <span className="pill" style={{ fontSize: 10.5, flexShrink: 0 }}>
                          {isVi ? 'Chưa học' : 'Not Started'}
                        </span>
                      )}
                    </div>

                    <p
                      style={{
                        margin: '6px 0 0',
                        fontSize: 12,
                        color: 'var(--ink-secondary)',
                        lineHeight: 1.45,
                      }}
                    >
                      {isVi ? lesson.definitionVi : lesson.definitionEn}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 6,
                        fontSize: 11.5,
                        color: 'var(--ink-muted)',
                        marginTop: 8,
                      }}
                    >
                      <span>
                        {isCompleted
                          ? isVi
                            ? `Đã hoàn thành • Điểm: ${Math.max(100, prog?.bestScorePct ?? 100)}%`
                            : `Completed • Score: ${Math.max(100, prog?.bestScorePct ?? 100)}%`
                          : hasActiveStep2Draft
                          ? isVi
                            ? `${qCount} câu hỏi • Đang ở bước 2/2`
                            : `${qCount} questions • Step 2/2`
                          : isVi
                          ? `${qCount} câu hỏi • 2 bước gọn nhẹ`
                          : `${qCount} questions • 2 concise steps`}
                      </span>
                      <span
                        className="mono"
                        style={{
                          fontWeight: 700,
                          color: isCompleted ? 'var(--status-success-text)' : 'var(--status-warning-text)',
                        }}
                      >
                        {isCompleted
                          ? isVi
                            ? `✓ Đã nhận ${currentTrackReward.statDeltaLabel}`
                            : `✓ Earned ${currentTrackReward.statDeltaLabel}`
                          : isVi
                          ? `Thưởng: ${currentTrackReward.statDeltaLabel}`
                          : `Reward: ${currentTrackReward.statDeltaLabel}`}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    {isDemoLocked ? (
                      <button
                        type="button"
                        data-testid={`academy-open-lesson-${lesson.id}`}
                        className="btn btn-sm btn-outline"
                        disabled
                        style={{ cursor: 'not-allowed', opacity: 0.65 }}
                      >
                        <Lock size={12} />
                        {DEMO_UNAVAILABLE_LABEL}
                      </button>
                    ) : isAiLocked ? (
                      <button
                        type="button"
                        data-testid={`academy-open-lesson-${lesson.id}`}
                        className="btn btn-sm btn-outline"
                        disabled
                      >
                        <Lock size={12} />
                        {isVi ? 'Chưa mở khóa' : 'Locked'}
                      </button>
                    ) : isCompleted ? (
                      <button
                        type="button"
                        data-testid={`academy-open-lesson-${lesson.id}`}
                        className="btn btn-sm btn-outline"
                        onClick={() => openLesson(lesson, 1, true)}
                      >
                        <RefreshCw size={12} />
                        {isVi ? 'Học lại' : 'Replay Lesson'}
                      </button>
                    ) : hasActiveStep2Draft ? (
                      <button
                        type="button"
                        data-testid={`academy-open-lesson-${lesson.id}`}
                        className="btn btn-sm btn-primary"
                        onClick={() => openLesson(lesson, 2, false)}
                      >
                        {isVi ? 'Tiếp tục (Bước 2/2)' : 'Resume (Step 2/2)'}
                        <ArrowRight size={12} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid={`academy-open-lesson-${lesson.id}`}
                        className="btn btn-sm btn-primary"
                        onClick={() => openLesson(lesson, 1, false)}
                      >
                        {isVi ? 'Bắt đầu học' : 'Start Lesson'}
                        <ArrowRight size={12} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: STREAMLINED 2-STEP LESSON (1. Video & Tình huống -> 2. Câu hỏi & Trả lời -> Chứng nhận) */}
      {subView === 'lesson' && (
        <div
          className="card"
          style={{
            borderColor: currentTrackMeta.accentHex,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 5 }}>
                <span
                  className="pill"
                  style={{
                    borderColor: currentTrackMeta.accentHex,
                    fontSize: 10.5,
                  }}
                >
                  {isVi ? currentTrackMeta.titleVi : currentTrackMeta.titleEn} •{' '}
                  {isVi ? `Bước ${lessonStep}/2` : `Step ${lessonStep}/2`}
                </span>
                <span className="pill pill-teal mono" style={{ fontSize: 10.5 }}>
                  <Gift size={11} style={{ marginRight: 3 }} />
                  {isVi
                    ? `Thưởng: ${currentTrackReward.statDeltaLabel}`
                    : `Reward: ${currentTrackReward.statDeltaLabel}`}
                </span>
                {isSelectedLessonCompleted && (
                  <span className="pill pill-teal" style={{ fontSize: 10.5 }}>
                    <CheckCircle2 size={11} style={{ marginRight: 3 }} />
                    {isVi ? 'Đã hoàn thành' : 'Completed'}
                  </span>
                )}
              </div>
              <h3 style={{ margin: 0, fontSize: 16.5, color: 'var(--ink-primary)' }}>
                {isVi ? selectedLesson.titleVi : selectedLesson.titleEn}
              </h3>
              <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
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

          {/* Clean 2-Step Switcher */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { step: 1, vi: '1. Video & Tình huống', en: '1. Video & Scenario' },
              { step: 2, vi: '2. Câu hỏi & Trả lời', en: '2. Quiz & Certificate' },
            ].map((item) => (
              <button
                key={item.step}
                type="button"
                data-testid={`academy-step-${item.step}`}
                className={`btn btn-sm ${lessonStep === item.step ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontSize: 12, padding: '6px 12px' }}
                onClick={() => changeLessonStep(selectedLesson.id, item.step)}
              >
                {isVi ? item.vi : item.en}
              </button>
            ))}
          </div>

          {/* STEP 1: Video & Tình huống */}
          {lessonStep === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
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
                onContinueToExercise={() => changeLessonStep(selectedLesson.id, 2)}
              />

              <div className="inset-panel" style={{ padding: 12 }}>
                <strong style={{ fontSize: 13, color: 'var(--ink-primary)' }}>
                  {isVi ? 'Tình huống thực tế:' : 'Real-World Scenario:'}
                </strong>
                <p
                  style={{
                    margin: '6px 0 0',
                    fontSize: 13,
                    lineHeight: 1.55,
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {isVi ? selectedLesson.familiarProblemVi : selectedLesson.familiarProblemEn}
                </p>
              </div>

              {selectedLesson.keyTerms && selectedLesson.keyTerms.length > 0 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
                    gap: 8,
                  }}
                >
                  {selectedLesson.keyTerms.map((kt) => (
                    <div key={kt.term} className="inset-panel" style={{ padding: '8px 10px' }}>
                      <strong style={{ fontSize: 12, color: 'var(--mint)' }}>
                        {kt.term}
                      </strong>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: 'var(--ink-secondary)',
                          marginTop: 2,
                          lineHeight: 1.4,
                        }}
                      >
                        {isVi ? kt.plainVi : kt.plainEn}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Câu hỏi & Trả lời -> Chứng nhận Hoàn thành ngay khi trả lời đúng */}
          {lessonStep === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Question selector when a lesson has 2+ questions */}
              {lessonQuestions.length > 1 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  {lessonQuestions.map((lq, i) => {
                    const solved = isQuestionSolved(lq.questionId);
                    return (
                      <button
                        key={lq.questionId}
                        type="button"
                        className={`btn btn-sm ${
                          activeQuestion.questionId === lq.questionId
                            ? 'btn-primary'
                            : 'btn-outline'
                        }`}
                        onClick={() => loadQuestion(lq)}
                      >
                        {solved && <CheckCircle2 size={12} color="var(--status-success-text)" />}
                        {isVi ? `Câu ${i + 1}/${lessonQuestions.length}` : `Q${i + 1}/${lessonQuestions.length}`}
                      </button>
                    );
                  })}
                  <span style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginLeft: 'auto' }}>
                    {isVi
                      ? `Hoàn thành: ${solvedInLessonCount}/${lessonQuestions.length} câu`
                      : `Solved: ${solvedInLessonCount}/${lessonQuestions.length}`}
                  </span>
                </div>
              )}

              {/* Question Form */}
              {renderQuestionInteractive(activeQuestion)}

              {/* Certificate & Reward Card — shown immediately upon answering correctly! */}
              {showCertificateCard && (
                <div
                  data-testid="academy-lesson-complete-summary"
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    background:
                      'linear-gradient(135deg, #ECFDF3 0%, #FFFFFF 55%, #FFFBEB 100%)',
                    border: '2px solid var(--status-success-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      {isTrackFullyCompleted ? (
                        <Trophy size={24} color="var(--status-warning-text)" />
                      ) : (
                        <ShieldCheck size={24} color="var(--status-success-text)" />
                      )}
                      <div>
                        <div
                          style={{
                            fontSize: 10.5,
                            fontWeight: 800,
                            letterSpacing: '0.1em',
                            color: isTrackFullyCompleted ? 'var(--status-warning-text)' : 'var(--status-success-text)',
                            textTransform: 'uppercase',
                          }}
                        >
                          {isTrackFullyCompleted
                            ? isVi
                              ? 'CHỨNG NHẬN HOÀN THÀNH KHÓA HỌC'
                              : 'COURSE COMPLETION CERTIFICATE'
                            : isVi
                            ? 'CHỨNG NHẬN HOÀN THÀNH BÀI HỌC'
                            : 'LESSON COMPLETION CERTIFICATE'}
                        </div>
                        <strong style={{ fontSize: 15.5, color: 'var(--text-primary)' }}>
                          {isTrackFullyCompleted
                            ? isVi
                              ? currentTrackMeta.titleVi
                              : currentTrackMeta.titleEn
                            : isVi
                            ? selectedLesson.titleVi
                            : selectedLesson.titleEn}
                        </strong>
                      </div>
                    </div>
                    <span className="pill pill-teal mono" style={{ fontWeight: 800 }}>
                      {isVi
                        ? `Tiến độ khóa: ${currentTrackSummary.completedLessons}/${currentTrackSummary.totalLessons}`
                        : `Course: ${currentTrackSummary.completedLessons}/${currentTrackSummary.totalLessons}`}
                    </span>
                  </div>

                  {/* Tangible Reward Breakdown */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      padding: '10px 12px',
                      borderRadius: 9,
                      background: 'var(--surface-panel)',
                      border: '1px solid var(--status-success-border)',
                    }}
                  >
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {isVi ? 'Phần thưởng đã cộng:' : 'Rewards Granted:'}
                    </span>
                    <span
                      className="pill mono"
                      style={{
                        background: 'var(--status-success-bg)',
                        border: '1px solid var(--status-success-border)',
                        color: 'var(--status-success-text)',
                        fontWeight: 800,
                      }}
                    >
                      {currentTrackReward.statDeltaLabel} ({isVi ? 'Tổng' : 'Total'}: {getTrackEarnedStatText(selectedTrackId, mods)})
                    </span>
                    <span
                      className="pill mono"
                      style={{
                        background: 'var(--status-warning-bg)',
                        border: '1px solid var(--status-warning-border)',
                        color: 'var(--status-warning-text)',
                        fontWeight: 700,
                      }}
                    >
                      {lastEvaluation && lastEvaluation.xpAwarded > 0
                        ? `+${lastEvaluation.xpAwarded} XP ${isVi ? currentTrackReward.skillNameVi : currentTrackReward.skillNameEn}`
                        : isVi
                        ? `✓ Đã cộng XP ${currentTrackReward.skillNameVi}`
                        : `✓ ${currentTrackReward.skillNameEn} XP Earned`}
                    </span>
                  </div>

                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    <strong style={{ color: 'var(--status-success-text)' }}>
                      {isVi ? 'Hiệu lực trong Xưởng:' : 'Active Factory Buff:'}
                    </strong>{' '}
                    {isVi ? selectedLesson.gameplayBenefitVi : selectedLesson.gameplayBenefitEn}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 2 }}>
                    {nextLessonInTrack && (
                      <button
                        type="button"
                        data-testid="academy-next-lesson-btn"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          onCompleteLesson?.(selectedLesson.id);
                          openLesson(nextLessonInTrack, 1, false);
                        }}
                      >
                        {isVi
                          ? `Bài tiếp theo: ${nextLessonInTrack.titleVi} →`
                          : `Next Lesson →`}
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
                      {isVi ? 'Quay về Danh sách Bài học' : 'Return to Modules'}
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
                      {isVi ? 'Về 5 Học viện' : 'Back to Hub'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => openLesson(selectedLesson, 1, true)}
                    >
                      <RefreshCw size={12} />
                      {isVi ? 'Học lại bài này' : 'Replay Lesson'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Clean 2-Step Footer Navigation */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid var(--slate-border)',
              paddingTop: 10,
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={lessonStep <= 1}
              onClick={() => changeLessonStep(selectedLesson.id, 1)}
            >
              {isVi ? '← Quay lại Video' : '← Back to Video'}
            </button>

            {lessonStep === 1 ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => changeLessonStep(selectedLesson.id, 2)}
              >
                {isVi ? 'Bước tiếp theo: Câu hỏi & Trả lời →' : 'Next: Quiz & Certificate →'}
              </button>
            ) : showCertificateCard ? (
              <button
                type="button"
                data-testid="academy-finish-lesson-btn"
                className="btn btn-primary btn-sm"
                style={{
                  background: 'var(--primary)',
                  borderColor: 'var(--primary)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                }}
                onClick={() => {
                  onCompleteLesson?.(selectedLesson.id);
                  setSubView('track');
                }}
              >
                {isVi ? 'Hoàn thành & Về Khóa học ✓' : 'Done & Return to Course ✓'}
              </button>
            ) : (
              <span style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                {isVi
                  ? 'Trả lời đúng câu hỏi để nhận Chứng nhận & Điểm thưởng'
                  : 'Answer correctly to unlock Certificate & Skill Reward'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: SPACED RETRIEVAL REVIEW */}
      {subView === 'review' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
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
