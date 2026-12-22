import { isVietnameseLocale } from '../i18n/locales';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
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
import { getSimplifiedUi } from '../i18n/simplifiedUiCopy';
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
  const isVi = isVietnameseLocale(state.locale);
  const copy = getSimplifiedUi(state.locale).academy;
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
  const [endedVideoLessonIds, setEndedVideoLessonIds] = useState<Record<string, boolean>>({});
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

      <div
        data-testid="academy-primary-action-row"
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}
      >
        <button
          type="button"
          data-testid="academy-submit-answer-btn"
          className={`btn btn-sm ${showCertificateCard && subView === 'lesson' ? 'btn-outline' : 'btn-primary'}`}
          disabled={!canSubmit}
          onClick={handleSubmit}
        >
          {copy.submitAnswer}
        </button>

        {lastEvaluation && !lastEvaluation.evaluation.isCorrect && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => loadQuestion(question)}
          >
            <RefreshCw size={12} />
            {copy.retryQuestion}
          </button>
        )}

        {lastEvaluation &&
          lastEvaluation.evaluation.isCorrect &&
          subView === 'lesson' &&
          nextUnsolvedQuestionInLesson && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => loadQuestion(nextUnsolvedQuestionInLesson)}
            >
              {copy.nextQuestion}
              <ArrowRight size={13} />
            </button>
          )}

        {subView === 'lesson' && showCertificateCard && (
          <button
            type="button"
            data-testid="academy-finish-lesson-btn"
            className="btn btn-primary btn-sm"
            style={{ fontWeight: 700 }}
            onClick={() => {
              onCompleteLesson?.(selectedLesson.id);
              setSubView('track');
            }}
          >
            <CheckCircle2 size={13} />
            <span>{copy.finishLesson}</span>
          </button>
        )}

        {subView === 'lesson' && showCertificateCard && nextLessonInTrack && (
          <button
            type="button"
            data-testid="academy-next-lesson-btn"
            className="btn btn-outline btn-sm"
            onClick={() => {
              onCompleteLesson?.(selectedLesson.id);
              openLesson(nextLessonInTrack, 1, false);
            }}
          >
            <span>{copy.nextLessonBtn}</span>
            <ArrowRight size={13} />
          </button>
        )}
      </div>

      {/* Compact Post-Submission Feedback (NEVER shown beforehand) */}
      {lastEvaluation && (
        <div
          className="inset-panel"
          style={{
            padding: '9px 12px',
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
            gap: 5,
            color: 'var(--text-primary)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
              fontWeight: 700,
              fontSize: 13,
              color: lastEvaluation.evaluation.isCorrect
                ? 'var(--status-success-text)'
                : 'var(--status-danger-text)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {lastEvaluation.evaluation.isCorrect ? (
                <>
                  <CheckCircle2 size={15} color="var(--status-success-text)" />
                  {copy.correctPrefix}
                </>
              ) : (
                <>
                  <XCircle size={15} color="var(--status-danger-text)" />
                  {copy.incorrectTitle}
                </>
              )}
            </span>

            {lastEvaluation.evaluation.isCorrect && (
              <span
                className="mono"
                style={{
                  fontSize: 11.5,
                  fontWeight: 800,
                  color: 'var(--status-success-text)',
                }}
              >
                {lastEvaluation.xpAwarded > 0
                  ? `+${lastEvaluation.xpAwarded} XP`
                  : copy.alreadyClaimed}
              </span>
            )}
          </div>

          {!lastEvaluation.evaluation.isCorrect && (
            <div style={{ fontSize: 12, color: 'var(--status-danger-text)' }}>
              {(isVi
                ? lastEvaluation.evaluation.selectedFeedbackVi
                : lastEvaluation.evaluation.selectedFeedbackEn) ??
                (isVi
                  ? lastEvaluation.evaluation.explanationVi
                  : lastEvaluation.evaluation.explanationEn)}
            </div>
          )}

          <div style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.45 }}>
            <strong>{copy.explanationLabel}</strong>{' '}
            {isVi
              ? lastEvaluation.evaluation.explanationVi
              : lastEvaluation.evaluation.explanationEn}
          </div>

          {!lastEvaluation.evaluation.isCorrect && (
            <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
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
                {copy.rewatchVideo}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const demoCompletedCount = DEMO_ALLOWED_LESSON_IDS.filter((id) =>
    isLessonCanonicallyCompleted(
      academy,
      id,
      ACADEMY_LESSONS.find((l) => l.id === id)?.conceptId ?? ''
    )
  ).length;

  const progressSummaryText = isDemoEdition()
    ? copy.demoSummary
        .replace('{completed}', String(demoCompletedCount))
        .replace('{total}', String(DEMO_ALLOWED_LESSON_IDS.length))
    : copy.fullSummary
        .replace('{completed}', String(canonicalProgress.completedCount))
        .replace('{total}', String(ACADEMY_LESSONS.length));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Clean Single-Row Navigation Breadcrumb + Compact Progress */}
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
            {copy.allAcademies}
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
                style={{
                  fontSize: 12.5,
                  color: 'var(--text-primary)',
                  fontWeight: 700,
                }}
              >
                {isVi ? selectedLesson.titleVi : selectedLesson.titleEn}
              </span>
            </>
          )}
          {dueConcepts.length > 0 && (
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
              {copy.spacedReview} ({dueConcepts.length})
            </button>
          )}
        </div>

        {subView !== 'lesson' && (
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text-secondary)',
            }}
          >
            {progressSummaryText}
          </span>
        )}
      </div>

      {/* Single Compact Contextual Recommendation (only when triggered by gameplay) */}
      {subView === 'hub' && activeRecommendations.length > 0 && (() => {
        const rec = activeRecommendations[0];
        const targetLesson = ACADEMY_LESSONS.find((l) => l.id === rec.lessonId);
        return (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              padding: '9px 12px',
              borderRadius: 10,
              background: 'var(--status-warning-bg)',
              border: '1px solid var(--status-warning-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, minWidth: 0 }}>
              <Lightbulb size={14} color="var(--status-warning-text)" style={{ flexShrink: 0 }} />
              <strong style={{ color: 'var(--text-primary)' }}>
                {isVi ? rec.titleVi : rec.titleEn}
              </strong>
            </div>
            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                className="btn btn-primary btn-xs"
                onClick={() => targetLesson && openLesson(targetLesson, 1)}
              >
                {copy.startLesson}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-xs"
                aria-label="Dismiss"
                onClick={() => onDismissRecommendation(rec.id)}
              >
                <X size={12} />
              </button>
            </div>
          </div>
        );
      })()}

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

                  {trackCompleted && (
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
                      {copy.courseCertificateTitle}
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
                        setShowCourseCertBanner(false);
                        setSubView('track');
                      }}
                    >
                      {copy.openAcademy}
                    </button>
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
                  {copy.courseCertificateTitle}
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSubView('hub')}
              >
                <ArrowLeft size={12} />
                {copy.backToHub}
              </button>
            </div>
          </div>

          {/* Course Completion Certificate Banner when 100% done (Theme-Aware Light & Dark) */}
          {isTrackFullyCompleted && showCourseCertBanner && (
            <div
              className="academy-certificate-card"
              data-testid="academy-course-certificate"
              style={{
                padding: 18,
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Trophy size={28} color="var(--status-warning-text)" />
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', color: 'var(--status-success-text)', textTransform: 'uppercase' }}>
                {copy.courseCertificateTitle}
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-primary)' }}>
                {isVi ? currentTrackMeta.titleVi : currentTrackMeta.titleEn}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {isVi
                  ? `Chứng nhận nhà sáng lập ${state.studioName} đã hoàn thành ${currentTrackSummary.totalLessons}/${currentTrackSummary.totalLessons} bài học (${getTrackEarnedStatText(selectedTrackId, mods)}).`
                  : `Awarded to ${state.studioName} for completing ${currentTrackSummary.totalLessons}/${currentTrackSummary.totalLessons} lessons (${getTrackEarnedStatText(selectedTrackId, mods)}).`}
              </div>
            </div>
          )}

          {/* Progressive 8-Level AI Discovery Strip — Theme-Aware Light & Dark */}
          {selectedTrackId === 'ai' && (
            <div
              data-testid="ai-8level-discovery-map"
              className="card"
              style={{
                borderColor: 'var(--border-default)',
                background: 'var(--surface-secondary)',
                padding: 11,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 7 }}>
                {isVi
                  ? `Hành trình AI (${unlockedAiLevels.length}/8 cấp đã mở khóa)`
                  : `AI Learning Path (${unlockedAiLevels.length}/8 levels unlocked)`}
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
                          ? `${copy.completedBadge} • ${Math.max(100, prog?.bestScorePct ?? 100)}%`
                          : `${qCount} ${copy.questionPrefix}`}
                      </span>
                      <span
                        className="mono"
                        style={{
                          fontWeight: 700,
                          color: isCompleted ? 'var(--status-success-text)' : 'var(--status-warning-text)',
                        }}
                      >
                        {currentTrackReward.statDeltaLabel}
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
                        {copy.replayLesson}
                      </button>
                    ) : hasActiveStep2Draft ? (
                      <button
                        type="button"
                        data-testid={`academy-open-lesson-${lesson.id}`}
                        className="btn btn-sm btn-primary"
                        onClick={() => openLesson(lesson, 2, false)}
                      >
                        {copy.continueLesson}
                        <ArrowRight size={12} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid={`academy-open-lesson-${lesson.id}`}
                        className="btn btn-sm btn-primary"
                        onClick={() => openLesson(lesson, 1, false)}
                      >
                        {copy.startLesson}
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

      {/* VIEW 3: STREAMLINED 2-STEP LESSON */}
      {subView === 'lesson' && (
        <div
          className="card"
          style={{
            borderColor: currentTrackMeta.accentHex,
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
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
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4, alignItems: 'center' }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: currentTrackMeta.accentHex }}>
                  {isVi ? currentTrackMeta.titleVi : currentTrackMeta.titleEn}
                </span>
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--status-success-text)' }}>
                  {currentTrackReward.statDeltaLabel}
                </span>
                {isSelectedLessonCompleted && (
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--status-success-text)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <CheckCircle2 size={11} />
                    {copy.completedBadge}
                  </span>
                )}
              </div>
              <h3 style={{ margin: 0, fontSize: 16, color: 'var(--ink-primary)' }}>
                {isVi ? selectedLesson.titleVi : selectedLesson.titleEn}
              </h3>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSubView('track')}
            >
              <ArrowLeft size={12} />
              {copy.backToModules}
            </button>
          </div>

          {/* Clean 2-Step Switcher */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { step: 1, label: copy.stepVideo },
              { step: 2, label: copy.stepQuiz },
            ].map((item) => {
              const selectedDone = isLessonCanonicallyCompleted(
                academy,
                selectedLesson.id,
                selectedLesson.conceptId
              );
              const quizLocked =
                item.step === 2 &&
                !selectedDone &&
                !isReplayingLesson &&
                !endedVideoLessonIds[selectedLesson.id] &&
                lessonStep === 1;
              return (
                <button
                  key={item.step}
                  type="button"
                  data-testid={`academy-step-${item.step}`}
                  className={`btn btn-sm ${lessonStep === item.step ? 'btn-primary' : 'btn-outline'}`}
                  style={{ fontSize: 12, padding: '5px 11px', opacity: quizLocked ? 0.55 : 1 }}
                  disabled={quizLocked}
                  onClick={() => {
                    if (quizLocked) return;
                    changeLessonStep(selectedLesson.id, item.step);
                  }}
                >
                  {item.label}
                </button>
              );
            })}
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
                lessonCompleted={isLessonCanonicallyCompleted(
                  academy,
                  selectedLesson.id,
                  selectedLesson.conceptId
                )}
                onVideoEnded={() =>
                  setEndedVideoLessonIds((prev) => ({
                    ...prev,
                    [selectedLesson.id]: true,
                  }))
                }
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

              {/* Compact Theme-Aware Certificate & Reward Card (Warm Cream Light / Soft Cyber Layers Dark) */}
              {showCertificateCard && (
                <div
                  data-testid="academy-lesson-complete-summary"
                  className="academy-certificate-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 9,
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
                        <Trophy size={22} color="var(--status-warning-text)" />
                      ) : (
                        <ShieldCheck size={22} color="var(--status-success-text)" />
                      )}
                      <div>
                        <div
                          style={{
                            fontSize: 10.5,
                            fontWeight: 800,
                            letterSpacing: '0.09em',
                            color: isTrackFullyCompleted
                              ? 'var(--status-warning-text)'
                              : 'var(--status-success-text)',
                            textTransform: 'uppercase',
                          }}
                        >
                          {isTrackFullyCompleted
                            ? copy.courseCertificateTitle
                            : copy.lessonCertificateTitle}
                        </div>
                        <strong style={{ fontSize: 14.5, color: 'var(--text-primary)' }}>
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

                    <span
                      className="mono"
                      style={{
                        fontSize: 11.5,
                        fontWeight: 800,
                        color: 'var(--status-success-text)',
                        padding: '3px 9px',
                        borderRadius: 7,
                        background: 'var(--status-success-bg)',
                        border: '1px solid var(--status-success-border)',
                      }}
                    >
                      {copy.courseProgress}: {currentTrackSummary.completedLessons}/
                      {currentTrackSummary.totalLessons}
                    </span>
                  </div>

                  {/* Compact Reward Strip */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--surface-secondary)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {copy.rewardsGranted}:
                    </span>
                    <span
                      className="mono"
                      style={{
                        color: 'var(--status-success-text)',
                        fontWeight: 800,
                      }}
                    >
                      {currentTrackReward.statDeltaLabel} ({getTrackEarnedStatText(selectedTrackId, mods)})
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span
                      className="mono"
                      style={{
                        color: 'var(--status-warning-text)',
                        fontWeight: 700,
                      }}
                    >
                      {lastEvaluation && lastEvaluation.xpAwarded > 0
                        ? `+${lastEvaluation.xpAwarded} XP`
                        : copy.completedBadge}
                    </span>
                  </div>

                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    <strong style={{ color: 'var(--status-success-text)' }}>
                      {copy.activeBuff}:
                    </strong>{' '}
                    {isVi ? selectedLesson.gameplayBenefitVi : selectedLesson.gameplayBenefitEn}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Compact Step 2 Back-to-Video link (no duplicated Finish button below fold) */}
          {lessonStep === 2 && !showCertificateCard && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 9,
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => changeLessonStep(selectedLesson.id, 1)}
              >
                <ArrowLeft size={12} />
                {copy.backToVideo}
              </button>
              <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                {copy.answerToUnlock}
              </span>
            </div>
          )}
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
