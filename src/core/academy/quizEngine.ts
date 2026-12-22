import { ACADEMY_LESSONS, ACADEMY_QUESTIONS, getLessonsForAcademy } from './curriculum';
import {
  AcademyQuestion,
  AcademyTrackId,
  ConceptMasteryStatus,
  LearningRecommendation,
  PlayerAcademyState,
  PlayerConceptMastery,
  QuizSubmissionEvaluation,
} from './types';
import { SkillId, SkillProgressionLedger, SkillState } from '../../types/game';
import type { Locale } from '../../i18n/types';
import type { AcademyEfficiencyInput } from '../projects/tokenEconomy';
import { isDemoEdition } from '../demo/demoConfig';
import { resolveDemoSafeConceptForMistake } from './competencySystem';
import {
  ACADEMY_LESSON_COMPLETION_XP,
  ACADEMY_TRACK_COMPLETION_BONUS_XP,
  createInitialSkillLedger,
  distributeXpByWeights,
  getAcademyLessonSkillWeights,
  recordSkillXpRewards,
} from '../skills/skillProgression';

export const ACADEMY_CURRICULUM_VERSION = 2;
const ONE_DAY_MS = 86_400_000;

export function createInitialAcademyState(): PlayerAcademyState {
  return {
    curriculumVersion: ACADEMY_CURRICULUM_VERSION,
    conceptMastery: {},
    lessonProgress: {},
    lessonDrafts: {},
    unlockedAiLevels: [1],
    recommendations: [],
    totalQuestionsAnswered: 0,
    totalCorrectAnswers: 0,
  };
}

function normalizeShortText(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function answersEqual(
  question: AcademyQuestion,
  submitted: string | string[]
): boolean {
  const corr = question.correctAnswer;
  if (question.kind === 'order_steps') {
    if (!Array.isArray(submitted) || !Array.isArray(corr)) return false;
    return (
      submitted.length === corr.length &&
      submitted.every((val, idx) => val === corr[idx])
    );
  }
  if (question.kind === 'multiple_select') {
    const subArr = Array.isArray(submitted)
      ? Array.from(new Set(submitted)).sort()
      : [submitted];
    const corrArr = Array.isArray(corr)
      ? Array.from(new Set(corr)).sort()
      : [corr];
    return (
      subArr.length === corrArr.length &&
      subArr.every((v, idx) => v === corrArr[idx])
    );
  }
  if (
    question.kind === 'match_concept' &&
    question.matchPairs &&
    question.matchPairs.length > 0
  ) {
    const subArr = Array.isArray(submitted)
      ? Array.from(new Set(submitted)).sort()
      : [submitted];
    const corrArr = Array.isArray(corr)
      ? Array.from(new Set(corr)).sort()
      : [corr];
    return (
      subArr.length === corrArr.length &&
      subArr.every((v, idx) => v === corrArr[idx])
    );
  }
  if (question.kind === 'short_answer') {
    const raw = Array.isArray(submitted) ? submitted[0] ?? '' : submitted;
    const trimmed = raw.trim();
    if (!trimmed) return false;
    if (question.numericTarget) {
      const numericMatch = trimmed.replace(/,/g, '.').match(/-?\d+(\.\d+)?/);
      if (numericMatch) {
        const parsedNum = Number(numericMatch[0]);
        if (
          Number.isFinite(parsedNum) &&
          Math.abs(parsedNum - question.numericTarget.value) <=
            question.numericTarget.tolerance
        ) {
          return true;
        }
      }
    }
    const norm = normalizeShortText(trimmed);
    const keywords = question.acceptedKeywords ?? (Array.isArray(corr) ? corr : [corr]);
    return keywords.some((kw) => normalizeShortText(kw) === norm);
  }
  const subVal = Array.isArray(submitted) ? submitted[0] ?? '' : submitted;
  const corrVal = Array.isArray(corr) ? corr[0] ?? '' : corr;
  return subVal === corrVal;
}

/**
 * Evaluates a submitted quiz answer and reveals the correct answer + explanation
 * ONLY after submission (never beforehand).
 */
export function evaluateAcademyAnswer(
  question: AcademyQuestion,
  submitted: string | string[]
): QuizSubmissionEvaluation {
  const isCorrect = answersEqual(question, submitted);
  const firstSelectedId = Array.isArray(submitted) ? submitted[0] : submitted;
  const selectedOpt = question.options.find((o) => o.id === firstSelectedId);
  const alt = ACADEMY_QUESTIONS.find(
    (q) => q.conceptId === question.conceptId && q.questionId !== question.questionId
  );

  let selectedFeedbackVi = !isCorrect ? selectedOpt?.distractorExplanationVi : undefined;
  let selectedFeedbackEn = !isCorrect ? selectedOpt?.distractorExplanationEn : undefined;

  if (!isCorrect && question.kind === 'match_concept' && question.matchPairs?.length) {
    selectedFeedbackVi =
      'Một hoặc nhiều cặp ghép chưa khớp khái niệm chính xác. Hãy kiểm tra lại vai trò từng khái niệm rồi thử lại.';
    selectedFeedbackEn =
      'One or more concept pairings do not match. Review each definition and retry.';
  } else if (!isCorrect && question.kind === 'short_answer') {
    selectedFeedbackVi =
      'Giá trị hoặc từ khóa bạn nhập chưa khớp phép tính chuẩn. Hãy xem lại công thức ở phần giải thích.';
    selectedFeedbackEn =
      'Your entered number/keyword did not match the expected calculation. Review the breakdown below.';
  }

  return {
    questionId: question.questionId,
    isCorrect,
    correctAnswer: question.correctAnswer,
    explanationVi: question.explanationVi,
    explanationEn: question.explanationEn,
    selectedFeedbackVi,
    selectedFeedbackEn,
    gameplayTipVi: question.gameplayTipVi,
    gameplayTipEn: question.gameplayTipEn,
    alternativeQuestionId: alt?.questionId ?? null,
  };
}

function computeNextMasteryStatus(m: PlayerConceptMastery): ConceptMasteryStatus {
  const acc = m.attempts > 0 ? m.correctCount / m.attempts : 0;
  if (
    m.correctCount >= 2 &&
    m.recentStreak >= 2 &&
    acc >= 0.65 &&
    m.incorrectQuestionIds.length === 0 &&
    m.practicalApplications >= 1
  ) {
    return 'mastered';
  }
  if (m.correctCount >= 2 && acc >= 0.65) {
    return 'competent';
  }
  if (m.attempts >= 1) {
    return 'practicing';
  }
  return 'introduced';
}

function resolveGameSkillId(
  rawSkill:
    | 'aiPrompting'
    | 'design'
    | 'technical'
    | 'testing'
    | 'business'
    | 'product'
    | undefined
): SkillId {
  if (rawSkill === 'aiPrompting') return 'ai';
  if (rawSkill === 'testing') return 'technical';
  if (
    rawSkill === 'design' ||
    rawSkill === 'technical' ||
    rawSkill === 'product' ||
    rawSkill === 'business'
  ) {
    return rawSkill;
  }
  return 'ai';
}

/**
 * Computes which levels (1..8) inside AI Skills Academy are currently unlocked
 * through progressive mastery discovery. Strictly Level 1 starts unlocked.
 */
export function getUnlockedAiAcademyLevels(academy: PlayerAcademyState): number[] {
  const unlocked = new Set<number>([1, ...(academy.unlockedAiLevels ?? [])]);
  const aiLessons = getLessonsForAcademy('ai');

  for (let lvl = 1; lvl <= 7; lvl += 1) {
    const prevLessons = aiLessons.filter((l) => l.moduleNumber === lvl || l.level === lvl);
    const hasProgressInLvl = prevLessons.some((lesson) => {
      const m = academy.conceptMastery[lesson.conceptId];
      const lp = academy.lessonProgress[lesson.id];
      return (
        (m && m.correctCount >= 1) ||
        (lp && (lp.bestScorePct >= 50 || lp.completedAtSimMs !== null))
      );
    });
    if (hasProgressInLvl) {
      unlocked.add(lvl + 1);
    }
  }
  return Array.from(unlocked).sort((a, b) => a - b);
}

export function saveLessonDraftProgress(
  academy: PlayerAcademyState,
  lessonId: string,
  currentStep: number,
  simEpochMs: number
): PlayerAcademyState {
  const prevProg = academy.lessonProgress[lessonId];
  return {
    ...academy,
    lessonDrafts: {
      ...(academy.lessonDrafts ?? {}),
      [lessonId]: {
        lessonId,
        currentStep: Math.max(1, Math.min(6, currentStep)),
        savedAtSimMs: simEpochMs,
      },
    },
    lessonProgress: {
      ...academy.lessonProgress,
      [lessonId]: {
        lessonId,
        viewedAtSimMs: prevProg?.viewedAtSimMs ?? simEpochMs,
        completedAtSimMs: prevProg?.completedAtSimMs ?? null,
        bestScorePct: prevProg?.bestScorePct ?? 0,
      },
    },
  };
}

/**
 * Canonical single-source-of-truth check for whether a lesson is completed.
 * Deduplicates lesson completion across lessonProgress timestamps and concept mastery
 * so every UI badge, track summary, and Academy header displays the exact same count.
 */
export function isLessonCanonicallyCompleted(
  academy: PlayerAcademyState | undefined | null,
  lessonId: string,
  conceptId?: string
): boolean {
  if (!academy) return false;
  if (academy.lessonProgress?.[lessonId]?.completedAtSimMs != null) {
    return true;
  }
  const cid =
    conceptId ?? ACADEMY_LESSONS.find((l) => l.id === lessonId)?.conceptId;
  if (!cid) return false;
  const st = academy.conceptMastery?.[cid]?.status;
  return st === 'competent' || st === 'mastered';
}

export function getCanonicalAcademyProgress(
  academy: PlayerAcademyState | undefined | null
): {
  totalLessons: number;
  completedLessonIds: string[];
  completedCount: number;
  progressPct: number;
  byTrack: Record<
    AcademyTrackId,
    { totalLessons: number; completedLessons: number; progressPct: number }
  >;
} {
  const completedSet = new Set<string>();
  const trackIds: AcademyTrackId[] = ['ai', 'design', 'technical', 'product', 'business'];
  const byTrack = {} as Record<
    AcademyTrackId,
    { totalLessons: number; completedLessons: number; progressPct: number }
  >;

  for (const tid of trackIds) {
    const lessons = getLessonsForAcademy(tid);
    let trackDone = 0;
    for (const l of lessons) {
      if (isLessonCanonicallyCompleted(academy, l.id, l.conceptId)) {
        completedSet.add(l.id);
        trackDone += 1;
      }
    }
    byTrack[tid] = {
      totalLessons: lessons.length,
      completedLessons: trackDone,
      progressPct:
        lessons.length > 0 ? Math.round((trackDone / lessons.length) * 100) : 0,
    };
  }

  const totalLessons = ACADEMY_LESSONS.length;
  const completedLessonIds = Array.from(completedSet);
  const completedCount = completedLessonIds.length;
  return {
    totalLessons,
    completedLessonIds,
    completedCount,
    progressPct:
      totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0,
    byTrack,
  };
}

export function getAcademyTrackSummary(
  academy: PlayerAcademyState,
  academyId: AcademyTrackId
): {
  totalLessons: number;
  completedLessons: number;
  masteredOrCompetent: number;
  practicingOrAbove: number;
  progressPct: number;
  nextRecommendedLessonId: string;
} {
  const lessons = getLessonsForAcademy(academyId);
  let completedLessons = 0;
  let masteredOrCompetent = 0;
  let practicingOrAbove = 0;
  let nextRecommendedLessonId = lessons[0]?.id ?? '';

  for (const l of lessons) {
    const canonDone = isLessonCanonicallyCompleted(academy, l.id, l.conceptId);
    const m = academy.conceptMastery[l.conceptId];
    if (canonDone) completedLessons += 1;
    if (m && (m.status === 'competent' || m.status === 'mastered')) {
      masteredOrCompetent += 1;
    }
    if (canonDone || (m && m.status !== 'unknown' && m.status !== 'introduced')) {
      practicingOrAbove += 1;
    }
  }

  const nextUnfinished = lessons.find(
    (l) => !isLessonCanonicallyCompleted(academy, l.id, l.conceptId)
  );
  if (nextUnfinished) {
    nextRecommendedLessonId = nextUnfinished.id;
  }

  const progressPct =
    lessons.length > 0
      ? Math.round((completedLessons / lessons.length) * 100)
      : 0;

  return {
    totalLessons: lessons.length,
    completedLessons,
    masteredOrCompetent,
    practicingOrAbove,
    progressPct: Math.min(100, progressPct),
    nextRecommendedLessonId,
  };
}

export interface LessonRewardMeta {
  academyId: AcademyTrackId;
  statLabelVi: string;
  statLabelEn: string;
  statDeltaLabel: string;
  uiPointsPerLesson: number;
  pctPerLesson: number;
  completionXpBonus: number;
  skillNameVi: string;
  skillNameEn: string;
}

const TRACK_REWARD_META: Record<AcademyTrackId, LessonRewardMeta> = {
  design: {
    academyId: 'design',
    statLabelVi: 'UI',
    statLabelEn: 'UI',
    statDeltaLabel: '+3 UI',
    uiPointsPerLesson: 3,
    pctPerLesson: 0.04,
    completionXpBonus: 20,
    skillNameVi: 'Thiết kế (UI/UX)',
    skillNameEn: 'Design (UI/UX)',
  },
  technical: {
    academyId: 'technical',
    statLabelVi: 'Debug',
    statLabelEn: 'Debug',
    statDeltaLabel: '+4% Debug',
    uiPointsPerLesson: 0,
    pctPerLesson: 0.04,
    completionXpBonus: 20,
    skillNameVi: 'Kỹ thuật',
    skillNameEn: 'Technical',
  },
  product: {
    academyId: 'product',
    statLabelVi: 'Scope',
    statLabelEn: 'Scope',
    statDeltaLabel: '+4% Scope',
    uiPointsPerLesson: 0,
    pctPerLesson: 0.04,
    completionXpBonus: 20,
    skillNameVi: 'Sản phẩm',
    skillNameEn: 'Product',
  },
  business: {
    academyId: 'business',
    statLabelVi: 'Biz',
    statLabelEn: 'Biz',
    statDeltaLabel: '+4% Biz',
    uiPointsPerLesson: 0,
    pctPerLesson: 0.04,
    completionXpBonus: 20,
    skillNameVi: 'Kinh doanh',
    skillNameEn: 'Business',
  },
  ai: {
    academyId: 'ai',
    statLabelVi: 'AI Prompt',
    statLabelEn: 'AI Prompt',
    statDeltaLabel: '+3% AI Prompt',
    uiPointsPerLesson: 0,
    pctPerLesson: 0.03,
    completionXpBonus: 20,
    skillNameVi: 'AI Prompting',
    skillNameEn: 'AI Prompting',
  },
};

export function getTrackRewardMeta(academyId: AcademyTrackId): LessonRewardMeta {
  return TRACK_REWARD_META[academyId];
}

export function submitAcademyAnswer(params: {
  academy: PlayerAcademyState;
  skills: Record<SkillId, SkillState>;
  skillLedger?: SkillProgressionLedger;
  locale?: Locale;
  questionId: string;
  submittedAnswer: string | string[];
  simEpochMs: number;
}): {
  nextAcademy: PlayerAcademyState;
  nextSkills: Record<SkillId, SkillState>;
  nextSkillLedger: SkillProgressionLedger;
  evaluation: QuizSubmissionEvaluation;
  xpAwarded: number;
  grantedBySkill: Partial<Record<SkillId, number>>;
  alreadyCompleted?: boolean;
  lessonJustCompleted?: boolean;
  trackJustCompleted?: boolean;
} {
  const question = ACADEMY_QUESTIONS.find((q) => q.questionId === params.questionId);
  if (!question) {
    throw new Error(`Academy question not found: ${params.questionId}`);
  }

  const baseLedger = params.skillLedger ?? createInitialSkillLedger();
  const evaluation = evaluateAcademyAnswer(question, params.submittedAnswer);
  const prevMastery: PlayerConceptMastery = params.academy.conceptMastery[
    question.conceptId
  ] ?? {
    conceptId: question.conceptId,
    status: 'introduced',
    attempts: 0,
    correctCount: 0,
    firstAttemptCorrect: null,
    recentStreak: 0,
    answeredQuestionIds: [],
    incorrectQuestionIds: [],
    practicalApplications: 0,
    lastReviewedSimMs: null,
    nextReviewDueSimMs: null,
  };

  const wasAlreadySolvedCorrectly =
    prevMastery.answeredQuestionIds.includes(question.questionId) &&
    !prevMastery.incorrectQuestionIds.includes(question.questionId);

  if (wasAlreadySolvedCorrectly && evaluation.isCorrect) {
    return {
      evaluation,
      xpAwarded: 0,
      grantedBySkill: {},
      alreadyCompleted: true,
      lessonJustCompleted: false,
      trackJustCompleted: false,
      nextSkills: params.skills,
      nextSkillLedger: baseLedger,
      nextAcademy: params.academy,
    };
  }

  const isFirstTimeCorrectOnThisQ =
    evaluation.isCorrect &&
    !prevMastery.answeredQuestionIds.includes(question.questionId);

  const attempts = prevMastery.attempts + 1;
  const correctCount = prevMastery.correctCount + (evaluation.isCorrect ? 1 : 0);
  const recentStreak = evaluation.isCorrect ? prevMastery.recentStreak + 1 : 0;
  const answeredQuestionIds = Array.from(
    new Set([...prevMastery.answeredQuestionIds, question.questionId])
  );
  const incorrectQuestionIds = evaluation.isCorrect
    ? prevMastery.incorrectQuestionIds.filter((id) => id !== question.questionId)
    : Array.from(new Set([...prevMastery.incorrectQuestionIds, question.questionId]));

  // Spaced repetition interval grows on consecutive correct recalls, resets short on error
  const intervalDays = evaluation.isCorrect ? Math.min(14, 1 + recentStreak * 2) : 1;
  const nextDraft: PlayerConceptMastery = {
    ...prevMastery,
    attempts,
    correctCount,
    firstAttemptCorrect:
      prevMastery.firstAttemptCorrect === null
        ? evaluation.isCorrect
        : prevMastery.firstAttemptCorrect,
    recentStreak,
    answeredQuestionIds,
    incorrectQuestionIds,
    lastReviewedSimMs: params.simEpochMs,
    nextReviewDueSimMs: params.simEpochMs + intervalDays * ONE_DAY_MS,
  };
  nextDraft.status = computeNextMasteryStatus(nextDraft);

  const lesson = ACADEMY_LESSONS.find((l) => l.id === question.lessonId);
  const linkedSkill: SkillId =
    lesson?.academyId ?? resolveGameSkillId(lesson?.linkedSkill);

  const prevLessonProg = params.academy.lessonProgress[question.lessonId];
  const wasLessonCompleted = prevLessonProg?.completedAtSimMs != null;
  const lessonQs = ACADEMY_QUESTIONS.filter((q) => q.lessonId === question.lessonId);
  const lessonCorrectCount = lessonQs.filter(
    (q) =>
      answeredQuestionIds.includes(q.questionId) &&
      !incorrectQuestionIds.includes(q.questionId)
  ).length;
  const lessonPct =
    lessonQs.length > 0 ? Math.round((lessonCorrectCount / lessonQs.length) * 100) : 100;
  const allLessonQuestionsSolved =
    lessonQs.length > 0 && lessonCorrectCount >= lessonQs.length;
  const lessonJustCompleted = !wasLessonCompleted && allLessonQuestionsSolved;

  const nextRecs = evaluation.isCorrect
    ? params.academy.recommendations.map((r) =>
        r.conceptId === question.conceptId ? { ...r, dismissed: true } : r
      )
    : params.academy.recommendations;

  const nextDrafts = { ...(params.academy.lessonDrafts ?? {}) };
  if (allLessonQuestionsSolved) {
    delete nextDrafts[question.lessonId];
  }

  const prevTrackDone = lesson
    ? getAcademyTrackSummary(params.academy, lesson.academyId).progressPct === 100
    : false;

  const draftAcademy: PlayerAcademyState = {
    ...params.academy,
    conceptMastery: {
      ...params.academy.conceptMastery,
      [question.conceptId]: nextDraft,
    },
    lessonProgress: {
      ...params.academy.lessonProgress,
      [question.lessonId]: {
        lessonId: question.lessonId,
        viewedAtSimMs: prevLessonProg?.viewedAtSimMs ?? params.simEpochMs,
        completedAtSimMs: allLessonQuestionsSolved
          ? prevLessonProg?.completedAtSimMs ?? params.simEpochMs
          : prevLessonProg?.completedAtSimMs ?? null,
        bestScorePct: Math.max(prevLessonProg?.bestScorePct ?? 0, lessonPct),
      },
    },
    lessonDrafts: nextDrafts,
    recommendations: nextRecs,
    totalQuestionsAnswered: params.academy.totalQuestionsAnswered + 1,
    totalCorrectAnswers:
      params.academy.totalCorrectAnswers + (evaluation.isCorrect ? 1 : 0),
  };

  const nextAcademy: PlayerAcademyState = {
    ...draftAcademy,
    unlockedAiLevels: getUnlockedAiAcademyLevels(draftAcademy),
  };

  const trackJustCompleted = Boolean(
    lesson &&
      !prevTrackDone &&
      getAcademyTrackSummary(nextAcademy, lesson.academyId).progressPct === 100
  );

  // Route all Academy XP through centralized idempotent ledger
  let curSkills = params.skills;
  let curLedger = baseLedger;
  const grantedBySkill: Partial<Record<SkillId, number>> = {};
  const addGranted = (part: Partial<Record<SkillId, number>>) => {
    for (const [k, v] of Object.entries(part) as Array<[SkillId, number]>) {
      if (v > 0) grantedBySkill[k] = (grantedBySkill[k] ?? 0) + v;
    }
  };

  const questionXp = evaluation.isCorrect
    ? isFirstTimeCorrectOnThisQ
      ? 18
      : 6
    : attempts <= 2
    ? 2
    : 0;
  if (questionXp > 0) {
    const qEventKey = evaluation.isCorrect
      ? `academy_q_${question.questionId}_correct`
      : `academy_q_wrong_${question.questionId}_${attempts}`;
    const qRes = recordSkillXpRewards({
      skills: curSkills,
      ledger: curLedger,
      eventKeyPrefix: qEventKey,
      grants: { [linkedSkill]: questionXp },
      bucket: 'course',
      sourceSystem: 'academy',
      sourceActivityId: question.questionId,
      simEpochMs: params.simEpochMs,
      labelEn: lesson
        ? `Academy challenge: ${lesson.titleEn}`
        : `Academy challenge: ${question.questionId}`,
      labelVi: lesson
        ? `Thực hành Học viện: ${lesson.titleVi}`
        : `Thực hành Học viện: ${question.questionId}`,
      locale: params.locale,
      completionStatus: evaluation.isCorrect ? 'completed' : 'partial',
    });
    curSkills = qRes.nextSkills;
    curLedger = qRes.nextLedger;
    addGranted(qRes.grantedBySkill);
  }

  if (lesson && lessonJustCompleted) {
    const lessonDist = distributeXpByWeights(
      ACADEMY_LESSON_COMPLETION_XP[lesson.academyId],
      getAcademyLessonSkillWeights(lesson),
      linkedSkill
    );
    const lRes = recordSkillXpRewards({
      skills: curSkills,
      ledger: curLedger,
      eventKeyPrefix: `academy_lesson_${lesson.id}`,
      grants: lessonDist,
      bucket: 'course',
      sourceSystem: 'academy',
      sourceActivityId: lesson.id,
      simEpochMs: params.simEpochMs,
      labelEn: `Completed lesson: ${lesson.titleEn}`,
      labelVi: `Hoàn thành bài học: ${lesson.titleVi}`,
      locale: params.locale,
      completionStatus: 'completed',
    });
    curSkills = lRes.nextSkills;
    curLedger = lRes.nextLedger;
    addGranted(lRes.grantedBySkill);
  }

  if (lesson && trackJustCompleted) {
    const tRes = recordSkillXpRewards({
      skills: curSkills,
      ledger: curLedger,
      eventKeyPrefix: `academy_track_${lesson.academyId}`,
      grants: { [lesson.academyId]: ACADEMY_TRACK_COMPLETION_BONUS_XP },
      bucket: 'course',
      sourceSystem: 'academy',
      sourceActivityId: lesson.academyId,
      simEpochMs: params.simEpochMs,
      labelEn: `Completed 100% of ${lesson.academyId.toUpperCase()} Academy`,
      labelVi: `Hoàn thành 100% Học viện ${lesson.academyId.toUpperCase()}`,
      locale: params.locale,
      completionStatus: 'completed',
    });
    curSkills = tRes.nextSkills;
    curLedger = tRes.nextLedger;
    addGranted(tRes.grantedBySkill);
  }

  const xpAwarded = Object.values(grantedBySkill).reduce((s, v) => s + (v ?? 0), 0);

  return {
    evaluation,
    xpAwarded,
    grantedBySkill,
    lessonJustCompleted,
    trackJustCompleted,
    nextSkills: curSkills,
    nextSkillLedger: curLedger,
    nextAcademy,
  };
}

/**
 * Explicitly and idempotently marks a lesson complete when the learner finishes
 * a lesson's questions, clearing stale step drafts without duplicating completion timestamps or XP.
 */
export function completeAcademyLesson(
  academy: PlayerAcademyState,
  lessonId: string,
  simEpochMs: number,
  skills?: Record<SkillId, SkillState>,
  skillLedger?: SkillProgressionLedger,
  locale?: Locale
): {
  nextAcademy: PlayerAcademyState;
  newlyCompleted: boolean;
  nextSkills?: Record<SkillId, SkillState>;
  nextSkillLedger?: SkillProgressionLedger;
  xpAwarded: number;
  grantedBySkill: Partial<Record<SkillId, number>>;
  trackJustCompleted: boolean;
} {
  const prev = academy.lessonProgress[lessonId];
  const nextDrafts = { ...(academy.lessonDrafts ?? {}) };
  delete nextDrafts[lessonId];

  const lesson = ACADEMY_LESSONS.find((l) => l.id === lessonId);
  const prevTrackDone = lesson
    ? getAcademyTrackSummary(academy, lesson.academyId).progressPct === 100
    : false;

  if (prev?.completedAtSimMs) {
    return {
      nextAcademy: academy.lessonDrafts?.[lessonId]
        ? { ...academy, lessonDrafts: nextDrafts }
        : academy,
      newlyCompleted: false,
      ...(skills ? { nextSkills: skills } : {}),
      ...(skillLedger ? { nextSkillLedger: skillLedger } : {}),
      xpAwarded: 0,
      grantedBySkill: {},
      trackJustCompleted: false,
    };
  }

  const lessonQs = ACADEMY_QUESTIONS.filter((q) => q.lessonId === lessonId);
  const mastery = lesson ? academy.conceptMastery[lesson.conceptId] : undefined;
  const solvedCount = lessonQs.filter(
    (q) =>
      mastery?.answeredQuestionIds.includes(q.questionId) &&
      !mastery.incorrectQuestionIds.includes(q.questionId)
  ).length;
  const pct =
    lessonQs.length > 0 ? Math.round((solvedCount / lessonQs.length) * 100) : 100;

  const draftAcademy: PlayerAcademyState = {
    ...academy,
    lessonDrafts: nextDrafts,
    lessonProgress: {
      ...academy.lessonProgress,
      [lessonId]: {
        lessonId,
        viewedAtSimMs: prev?.viewedAtSimMs ?? simEpochMs,
        completedAtSimMs: simEpochMs,
        bestScorePct: Math.max(prev?.bestScorePct ?? 0, pct),
      },
    },
  };
  const nextAcademy: PlayerAcademyState = {
    ...draftAcademy,
    unlockedAiLevels: getUnlockedAiAcademyLevels(draftAcademy),
  };

  const trackJustCompleted = Boolean(
    lesson &&
      !prevTrackDone &&
      getAcademyTrackSummary(nextAcademy, lesson.academyId).progressPct === 100
  );

  let curSkills = skills;
  let curLedger = skillLedger ?? (skills ? createInitialSkillLedger() : undefined);
  const grantedBySkill: Partial<Record<SkillId, number>> = {};

  if (curSkills && lesson) {
    const lessonDist = distributeXpByWeights(
      ACADEMY_LESSON_COMPLETION_XP[lesson.academyId],
      getAcademyLessonSkillWeights(lesson),
      lesson.academyId
    );
    const lRes = recordSkillXpRewards({
      skills: curSkills,
      ledger: curLedger,
      eventKeyPrefix: `academy_lesson_${lesson.id}`,
      grants: lessonDist,
      bucket: 'course',
      sourceSystem: 'academy',
      sourceActivityId: lesson.id,
      simEpochMs,
      labelEn: `Completed lesson: ${lesson.titleEn}`,
      labelVi: `Hoàn thành bài học: ${lesson.titleVi}`,
      locale,
      completionStatus: 'completed',
    });
    curSkills = lRes.nextSkills;
    curLedger = lRes.nextLedger;
    for (const [k, v] of Object.entries(lRes.grantedBySkill) as Array<[SkillId, number]>) {
      if (v > 0) grantedBySkill[k] = (grantedBySkill[k] ?? 0) + v;
    }

    if (trackJustCompleted) {
      const tRes = recordSkillXpRewards({
        skills: curSkills,
        ledger: curLedger,
        eventKeyPrefix: `academy_track_${lesson.academyId}`,
        grants: { [lesson.academyId]: ACADEMY_TRACK_COMPLETION_BONUS_XP },
        bucket: 'course',
        sourceSystem: 'academy',
        sourceActivityId: lesson.academyId,
        simEpochMs,
        labelEn: `Completed 100% of ${lesson.academyId.toUpperCase()} Academy`,
        labelVi: `Hoàn thành 100% Học viện ${lesson.academyId.toUpperCase()}`,
        locale,
        completionStatus: 'completed',
      });
      curSkills = tRes.nextSkills;
      curLedger = tRes.nextLedger;
      for (const [k, v] of Object.entries(tRes.grantedBySkill) as Array<[SkillId, number]>) {
        if (v > 0) grantedBySkill[k] = (grantedBySkill[k] ?? 0) + v;
      }
    }
  }

  const xpAwarded = Object.values(grantedBySkill).reduce((s, v) => s + (v ?? 0), 0);

  return {
    newlyCompleted: true,
    nextAcademy,
    ...(curSkills ? { nextSkills: curSkills } : {}),
    ...(curLedger ? { nextSkillLedger: curLedger } : {}),
    xpAwarded,
    grantedBySkill,
    trackJustCompleted,
  };
}

export function recordPracticalConceptApplication(
  academy: PlayerAcademyState,
  conceptIds: string[],
  simEpochMs: number
): PlayerAcademyState {
  let nextConceptMastery = { ...academy.conceptMastery };
  for (const cid of conceptIds) {
    const prev = nextConceptMastery[cid] ?? {
      conceptId: cid,
      status: 'introduced' as const,
      attempts: 0,
      correctCount: 0,
      firstAttemptCorrect: null,
      recentStreak: 0,
      answeredQuestionIds: [],
      incorrectQuestionIds: [],
      practicalApplications: 0,
      lastReviewedSimMs: simEpochMs,
      nextReviewDueSimMs: null,
    };
    const updated: PlayerConceptMastery = {
      ...prev,
      practicalApplications: prev.practicalApplications + 1,
      lastReviewedSimMs: simEpochMs,
    };
    updated.status = computeNextMasteryStatus(updated);
    nextConceptMastery = { ...nextConceptMastery, [cid]: updated };
  }
  return { ...academy, conceptMastery: nextConceptMastery };
}

/**
 * Selects a spaced-review question preferring a different wording/questionId than the one
 * most recently answered for that concept, and prioritizing weak or due concepts.
 */
export function getNextReviewQuestion(
  academy: PlayerAcademyState,
  preferredConceptId?: string,
  _simEpochMs?: number,
  excludeQuestionId?: string
): AcademyQuestion {
  const pool = preferredConceptId
    ? ACADEMY_QUESTIONS.filter((q) => q.conceptId === preferredConceptId)
    : ACADEMY_QUESTIONS;

  if (preferredConceptId && pool.length > 0) {
    const mastery = academy.conceptMastery[preferredConceptId];
    const unseen = pool.find(
      (q) =>
        q.questionId !== excludeQuestionId &&
        !(mastery?.answeredQuestionIds ?? []).includes(q.questionId)
    );
    if (unseen) return unseen;
    const alt = pool.find((q) => q.questionId !== excludeQuestionId);
    return alt ?? pool[0];
  }

  const weakEntry = Object.values(academy.conceptMastery).find(
    (m) => m.incorrectQuestionIds.length > 0 || m.recentStreak === 0
  );
  if (weakEntry) {
    const candidates = ACADEMY_QUESTIONS.filter(
      (q) => q.conceptId === weakEntry.conceptId
    );
    const diff = candidates.find((q) => q.questionId !== excludeQuestionId);
    if (diff) return diff;
  }

  return (
    ACADEMY_QUESTIONS.find((q) => q.questionId !== excludeQuestionId) ??
    ACADEMY_QUESTIONS[0]
  );
}

const MISTAKE_TO_CONCEPT: Record<
  LearningRecommendation['mistakeType'],
  { conceptId: string; titleVi: string; titleEn: string; reasonVi: string; reasonEn: string }
> = {
  weak_prompt: {
    conceptId: 'prompt_engineering',
    titleVi: 'Khắc phục: Prompt Engineering & Đặc tả Rõ ràng',
    titleEn: 'Recommended: Prompt Engineering & Clear Specs',
    reasonVi: 'Chỉ dẫn ban đầu còn mơ hồ dễ khiến Agent hiểu sai và tốn thêm vòng sửa.',
    reasonEn: 'Ambiguous instructions triggered extra planning rework.',
  },
  bloated_context: {
    conceptId: 'context_window',
    titleVi: 'Tối ưu: Quản lý Context Window & Giảm Token Thừa',
    titleEn: 'Recommended: Context Management & Token Efficiency',
    reasonVi: 'Agent đang phải đọc nhiều tài liệu & ngữ cảnh dư thừa lặp lại qua mỗi lượt gọi.',
    reasonEn: 'Agents processed bloated repeated context across requests.',
  },
  poor_ui_hierarchy: {
    conceptId: 'ui_hierarchy',
    titleVi: 'Cải thiện: Phân cấp Thị giác & Thiết kế UI/UX',
    titleEn: 'Recommended: Visual Hierarchy & UI/UX Foundations',
    reasonVi: 'Kỹ năng UI/UX thấp làm tăng nguy cơ lỗi bố cục và phải thiết kế lại.',
    reasonEn: 'Low UI/UX mastery increases visual drift and layout revision costs.',
  },
  bug_regression: {
    conceptId: 'debugging_qa',
    titleVi: 'Thực hành: Gỡ lỗi, Kiểm thử QA & Chống Regression',
    titleEn: 'Recommended: Debugging, QA & Regression Prevention',
    reasonVi: 'Phát hiện lỗi kiểm thử hoặc hồi quy trong bản dựng cần quy trình sửa bài bản.',
    reasonEn: 'Defects or regressions surfaced during QA verification.',
  },
  redundant_agents: {
    conceptId: 'agent_orchestration',
    titleVi: 'Điều phối: Phân công Đội Agent & Tránh Lãng phí Song song',
    titleEn: 'Recommended: Agent Orchestration & Team Sizing',
    reasonVi: 'Đội Agent đông làm tăng tổng số yêu cầu API đồng thời và tiêu hao quota nhanh hơn.',
    reasonEn: 'Large Agent teams increase concurrent requests without guaranteed quality gains.',
  },
  hallucination_claim: {
    conceptId: 'hallucination',
    titleVi: 'Kiểm chứng: Nhận diện Hallucination & RAG',
    titleEn: 'Recommended: Hallucination Detection & Grounded RAG',
    reasonVi: 'Cần đối chiếu nguồn dữ liệu thực trước khi phê duyệt kết quả nghiên cứu.',
    reasonEn: 'Verify claims against grounded knowledge sources before approval.',
  },
  weak_scope: {
    conceptId: 'mvp_scope',
    titleVi: 'Sản phẩm: Cắt Phạm vi MVP & Acceptance Criteria',
    titleEn: 'Recommended: MVP Scope & Acceptance Criteria',
    reasonVi: 'Phạm vi quá rộng so với năng lực hiện tại dễ làm dự án kéo dài hoặc cạn quota.',
    reasonEn: 'Oversized initial scope strains token budgets and delays launch.',
  },
  poor_unit_economics: {
    conceptId: 'unit_economics',
    titleVi: 'Kinh doanh: Định giá, CAC:LTV & Hòa vốn',
    titleEn: 'Recommended: Pricing, Unit Economics & Break-Even',
    reasonVi: 'Chi phí duy trì hoặc thu hút khách chưa cân đối với biên lợi nhuận sản phẩm.',
    reasonEn: 'Acquisition and infra overhead outpace unit contribution.',
  },
};

export function recommendLessonForMistake(
  academy: PlayerAcademyState,
  mistakeType: LearningRecommendation['mistakeType'],
  sourceProjectId: string,
  simEpochMs: number
): PlayerAcademyState {
  const demoMap = isDemoEdition()
    ? resolveDemoSafeConceptForMistake(mistakeType)
    : null;
  const map = demoMap ?? MISTAKE_TO_CONCEPT[mistakeType];
  const lesson =
    (demoMap
      ? ACADEMY_LESSONS.find((l) => l.id === demoMap.lessonId)
      : undefined) ??
    ACADEMY_LESSONS.find((l) => l.conceptId === map.conceptId) ??
    ACADEMY_LESSONS[0];
  const already = academy.recommendations.some(
    (r) => r.mistakeType === mistakeType && !r.dismissed
  );
  if (already) return academy;

  const rec: LearningRecommendation = {
    id: `rec_${mistakeType}_${sourceProjectId}_${academy.recommendations.length + 1}`,
    mistakeType,
    lessonId: lesson.id,
    conceptId: map.conceptId,
    sourceProjectId,
    titleVi: map.titleVi,
    titleEn: map.titleEn,
    reasonVi: map.reasonVi,
    reasonEn: map.reasonEn,
    createdAtSimMs: simEpochMs,
    dismissed: false,
  };

  return {
    ...academy,
    recommendations: [rec, ...academy.recommendations].slice(0, 12),
  };
}

export function computeAcademyGameplayModifiers(
  academy: PlayerAcademyState,
  skills?: Record<SkillId, SkillState>
): AcademyEfficiencyInput & {
  designReworkReduction: number;
  scopeClarityBonus: number;
  planningReworkReduction: number;
  pricingAccuracyBonus: number;
  marketingEfficiencyBonus: number;
} {
  const m = academy.conceptMastery;
  const bonusFor = (conceptId: string) => {
    const st = m[conceptId]?.status;
    return st === 'mastered'
      ? 0.28
      : st === 'competent'
      ? 0.18
      : st === 'practicing'
      ? 0.08
      : 0;
  };
  const avgTrackBonus = (ids: string[]) =>
    ids.reduce((sum, id) => sum + bonusFor(id), 0) / Math.max(1, ids.length);

  const designBonus = avgTrackBonus([
    'design_foundations',
    'ui_hierarchy',
    'ui_styles',
    'responsive_design',
    'accessibility_ux',
    'design_evaluation',
  ]);
  const techBonus = avgTrackBonus([
    'prog_foundations',
    'backend_apis',
    'database_design',
    'software_architecture',
    'debugging_qa',
    'security_deployment',
  ]);
  const productBonus = avgTrackBonus([
    'product_thinking',
    'problem_discovery',
    'product_requirements',
    'mvp_scope',
    'product_analytics',
  ]);
  const businessBonus = avgTrackBonus([
    'business_foundations',
    'monetization_models',
    'business_funnels',
    'unit_economics',
    'marketing_channels',
    'financial_planning',
  ]);

  const canonical = getCanonicalAcademyProgress(academy);
  const designDone = canonical.byTrack.design.completedLessons;
  const techDone = canonical.byTrack.technical.completedLessons;
  const productDone = canonical.byTrack.product.completedLessons;
  const businessDone = canonical.byTrack.business.completedLessons;
  const aiDone = canonical.byTrack.ai.completedLessons;

  const designUiFromLessons = designDone * TRACK_REWARD_META.design.uiPointsPerLesson;
  const designUiFromMastery = Math.round(
    (bonusFor('ui_hierarchy') + bonusFor('ui_styles') + designBonus * 0.6) * 18
  );

  const techPctFromLessons = Math.min(0.32, techDone * TRACK_REWARD_META.technical.pctPerLesson);
  const productPctFromLessons = Math.min(0.32, productDone * TRACK_REWARD_META.product.pctPerLesson);
  const businessPctFromLessons = Math.min(0.32, businessDone * TRACK_REWARD_META.business.pctPerLesson);
  const aiPctFromLessons = Math.min(0.3, aiDone * TRACK_REWARD_META.ai.pctPerLesson);

  return {
    promptEfficiencyBonus: Math.max(
      aiPctFromLessons,
      bonusFor('prompt_engineering'),
      bonusFor('understanding_models') * 0.7
    ),
    contextEfficiencyBonus: Math.max(
      aiPctFromLessons * 0.85,
      bonusFor('context_window') +
        bonusFor('tokens') * 0.4 +
        Math.min(0.15, (skills?.ai?.level ?? 1) * 0.004)
    ),
    uiQualityBonus: Math.max(designUiFromLessons, designUiFromMastery),
    designReworkReduction: Math.min(
      0.35,
      Math.max(
        designDone * TRACK_REWARD_META.design.pctPerLesson,
        designBonus + (skills?.design?.level ?? 1) * 0.002
      )
    ),
    debuggingEfficiencyBonus: Math.max(
      techPctFromLessons,
      bonusFor('debugging_qa'),
      techBonus
    ),
    testingDetectionBonus: Math.max(
      techPctFromLessons * 0.9,
      bonusFor('debugging_qa'),
      techBonus * 0.9
    ),
    orchestrationBonus: Math.max(
      aiPctFromLessons * 0.8,
      bonusFor('agent_orchestration'),
      bonusFor('factory_management') * 0.75
    ),
    scopeClarityBonus: Math.min(
      0.35,
      Math.max(
        productPctFromLessons,
        productBonus + (skills?.product?.level ?? 1) * 0.002
      )
    ),
    planningReworkReduction: Math.min(
      0.32,
      Math.max(
        productPctFromLessons * 0.85,
        bonusFor('product_requirements') * 0.7 + bonusFor('mvp_scope') * 0.5
      )
    ),
    pricingAccuracyBonus: Math.min(
      0.32,
      Math.max(
        businessPctFromLessons * 0.85,
        bonusFor('unit_economics') * 0.7 + businessBonus * 0.4
      )
    ),
    marketingEfficiencyBonus: Math.min(
      0.32,
      Math.max(
        businessPctFromLessons,
        bonusFor('marketing_channels') * 0.7 + bonusFor('business_funnels') * 0.5
      )
    ),
  };
}
