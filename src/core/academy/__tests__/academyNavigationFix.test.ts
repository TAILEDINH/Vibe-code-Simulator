import { describe, expect, it } from 'vitest';
import {
  ACADEMY_LESSONS,
  ACADEMY_QUESTIONS,
  completeAcademyLesson,
  computeAcademyGameplayModifiers,
  getAcademyTrackSummary,
  getLessonsForAcademy,
  getQuestionsForLesson,
  submitAcademyAnswer,
} from '../index';
import {
  completeAcademyLessonAction,
  createInitialState,
  saveAcademyLessonStepAction,
  submitAcademyQuizAnswerAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';

function findWrongChoice(q: (typeof ACADEMY_QUESTIONS)[number]): string | string[] {
  if (typeof q.correctAnswer === 'string') {
    const wrongOpt = q.options.find((o) => o.id !== q.correctAnswer);
    return wrongOpt ? wrongOpt.id : '__wrong_answer__';
  }
  return ['__wrong_answer__'];
}

describe('Academy Navigation Fix, Idempotent Completion & Reload Persistence', () => {
  it('awards XP on first correct submission and keeps duplicate submissions strictly idempotent (xpAwarded === 0)', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    const designLesson = getLessonsForAcademy('design')[0]!;
    const lessonQs = getQuestionsForLesson(designLesson.id);
    expect(lessonQs.length).toBeGreaterThanOrEqual(1);
    const firstQ = lessonQs[0]!;

    // First correct submission awards skill XP
    const firstSubmit = submitAcademyQuizAnswerAction(
      state,
      firstQ.questionId,
      firstQ.correctAnswer
    );
    expect(firstSubmit.evaluation.isCorrect).toBe(true);
    expect(firstSubmit.xpAwarded).toBeGreaterThan(0);
    state = firstSubmit.state;

    const totalAnsweredAfterFirst = state.academy.totalQuestionsAnswered;
    const totalCorrectAfterFirst = state.academy.totalCorrectAnswers;
    const courseXpAfterFirst = state.skills.design.totalXpFromCourses;

    // Duplicate correct submission on the exact same question must be strictly idempotent
    const duplicateSubmit = submitAcademyQuizAnswerAction(
      state,
      firstQ.questionId,
      firstQ.correctAnswer
    );
    expect(duplicateSubmit.evaluation.isCorrect).toBe(true);
    expect(duplicateSubmit.xpAwarded).toBe(0);
    expect(duplicateSubmit.state.academy.totalQuestionsAnswered).toBe(totalAnsweredAfterFirst);
    expect(duplicateSubmit.state.academy.totalCorrectAnswers).toBe(totalCorrectAfterFirst);
    expect(state.skills.design.totalXpFromCourses).toBe(courseXpAfterFirst);
    expect(duplicateSubmit.state.skills.design.totalXpFromCourses).toBe(courseXpAfterFirst);

    const directRes = submitAcademyAnswer({
      academy: state.academy,
      skills: state.skills,
      questionId: firstQ.questionId,
      submittedAnswer: firstQ.correctAnswer,
      simEpochMs: t0 + 1000,
    });
    expect(directRes.alreadyCompleted).toBe(true);
    expect(directRes.xpAwarded).toBe(0);
  });

  it('handles partial incorrect -> retry -> correct recovery cleanly and marks lesson completed on Step 6 idempotently', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    const techLesson = getLessonsForAcademy('technical')[0]!;
    const q = getQuestionsForLesson(techLesson.id)[0]!;

    // Incorrect first attempt
    const wrongAns = findWrongChoice(q);
    const wrongRes = submitAcademyQuizAnswerAction(state, q.questionId, wrongAns);
    expect(wrongRes.evaluation.isCorrect).toBe(false);
    state = wrongRes.state;
    expect(state.academy.conceptMastery[q.conceptId]?.incorrectQuestionIds).toContain(
      q.questionId
    );

    // Retake & answer correctly
    const retryRes = submitAcademyQuizAnswerAction(state, q.questionId, q.correctAnswer);
    expect(retryRes.evaluation.isCorrect).toBe(true);
    expect(retryRes.xpAwarded).toBeGreaterThan(0);
    state = retryRes.state;
    expect(state.academy.conceptMastery[q.conceptId]?.incorrectQuestionIds).not.toContain(
      q.questionId
    );

    // Enter Step 2 & complete -> completeAcademyLessonAction marks lesson complete once and clears stale draft
    state = saveAcademyLessonStepAction(state, techLesson.id, 2);
    const completed1 = completeAcademyLessonAction(state, techLesson.id);
    const firstCompletedTs =
      completed1.academy.lessonProgress[techLesson.id]?.completedAtSimMs;
    expect(firstCompletedTs).toBeTruthy();
    expect(completed1.academy.lessonDrafts?.[techLesson.id]).toBeUndefined();

    // Re-invoking completeAcademyLesson does not overwrite timestamp or duplicate completion
    const completed2 = completeAcademyLesson(
      completed1.academy,
      techLesson.id,
      t0 + 50_000
    );
    expect(completed2.newlyCompleted).toBe(false);
    expect(completed2.nextAcademy.lessonProgress[techLesson.id]?.completedAtSimMs).toBe(
      firstCompletedTs
    );
  });

  it('grants direct per-lesson UI skill points for every completed Design module', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'vi');
    const designLessons = getLessonsForAcademy('design');
    expect(designLessons.length).toBeGreaterThanOrEqual(2);

    // Complete Module 1 -> UI bonus immediately increases by +3
    for (const q of getQuestionsForLesson(designLessons[0]!.id)) {
      state = submitAcademyQuizAnswerAction(state, q.questionId, q.correctAnswer).state;
    }
    const modsAfter1 = computeAcademyGameplayModifiers(state.academy, state.skills);
    expect(modsAfter1.uiQualityBonus).toBeGreaterThanOrEqual(3);
    expect(state.academy.lessonProgress[designLessons[0]!.id]?.completedAtSimMs).toBeTruthy();
    expect(state.academy.lessonDrafts?.[designLessons[0]!.id]).toBeUndefined();

    // Complete Module 2 -> UI bonus scales up further (>= +6)
    for (const q of getQuestionsForLesson(designLessons[1]!.id)) {
      state = submitAcademyQuizAnswerAction(state, q.questionId, q.correctAnswer).state;
    }
    const modsAfter2 = computeAcademyGameplayModifiers(state.academy, state.skills);
    expect(modsAfter2.uiQualityBonus).toBeGreaterThanOrEqual(6);
  });

  it('supports finishing the last lesson in a course and persists completion across save & reload without stale drafts', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    const bizLessons = getLessonsForAcademy('business');
    expect(bizLessons.length).toBeGreaterThanOrEqual(2);

    for (const lesson of bizLessons) {
      const qs = getQuestionsForLesson(lesson.id);
      for (const q of qs) {
        state = submitAcademyQuizAnswerAction(state, q.questionId, q.correctAnswer).state;
      }
      state = completeAcademyLessonAction(state, lesson.id);
    }

    const summary = getAcademyTrackSummary(state.academy, 'business');
    expect(summary.completedLessons).toBe(bizLessons.length);
    expect(summary.totalLessons).toBe(bizLessons.length);
    expect(summary.progressPct).toBe(100);

    // Last lesson stays persisted cleanly across offline/reload hydration with no stale step draft
    const lastLesson = bizLessons[bizLessons.length - 1]!;
    const reloaded = parseAndApplyOffline(JSON.stringify(state), t0 + 120_000);
    expect(
      reloaded.state.academy.lessonProgress[lastLesson.id]?.completedAtSimMs
    ).toBeTruthy();
    expect(reloaded.state.academy.lessonDrafts?.[lastLesson.id]).toBeUndefined();
    expect(
      getAcademyTrackSummary(reloaded.state.academy, 'business').completedLessons
    ).toBe(bizLessons.length);
    expect(ACADEMY_LESSONS.length).toBeGreaterThanOrEqual(10);
  });
});
