import { describe, expect, it } from 'vitest';
import {
  ACADEMY_LESSONS,
  getLessonsForAcademy,
  getQuestionsForLesson,
} from '../../academy';
import type { AcademyTrackId } from '../../academy/types';
import type { StudioProject } from '../../projects/projectOrchestrator';
import {
  ACADEMY_LESSON_COMPLETION_XP,
  ACADEMY_TRACK_COMPLETION_BONUS_XP,
  applyXpToSkillState,
  computeStudioProjectDeliveryXp,
  computeStudioProjectStageXp,
  getSkillProgressSnapshot,
  reconcileSkillProgressionOnLoad,
  recordSkillXpRewards,
  xpRequiredForNextLevel,
} from '../skillProgression';
import {
  applyBusinessStrategyAction,
  completeAcademyLessonAction,
  createInitialState,
  submitAcademyQuizAnswerAction,
  submitProjectHumanGateAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import type { SkillId } from '../../../types/game';

function makeCompletedStudioProjectStub(
  overrides: Partial<StudioProject> & { id: string; title: string }
): StudioProject {
  return {
    id: overrides.id,
    ideaId: 'idea_test',
    title: overrides.title,
    category: overrides.category ?? 'saas',
    taskCategory: 'product_build',
    vision: 'Test product',
    targetAudience: 'Teams',
    mainProblem: 'Efficiency',
    coreFeatures: ['Core workflow'],
    visualDirection: 'Clean',
    priority: 'balanced',
    scope: overrides.scope ?? 'standard',
    complexityTier: overrides.complexityTier ?? 'web_app',
    monetizationModel: 'subscription',
    executionMode: 'guided',
    qualityTarget: 85,
    deadlineSimMs: 1_000_000_000,
    budgetUsd: 500,
    providerId: 'openai',
    accountId: 'acc_1',
    subscriptionInstanceId: 'sub_1',
    mainModelId: 'gpt-4o-mini',
    useRouterPolicy: false,
    autonomyMode: 'hitl_checkpoints',
    teamRoles: ['planner', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
    state: overrides.state ?? 'completed',
    waitingReason: null,
    progressPct: 100,
    activeGate: null,
    pauseInfo: null,
    revisionCount: 0,
    openDefects: 0,
    knownLimitations: [],
    qaStatus: 'passed',
    defects: [],
    contextState: {
      systemTokens: 100,
      historyTokens: 100,
      retrievedTokens: 100,
      maxContextTokens: 8000,
      bloatPct: 5,
      compactionsCount: 0,
    },
    contextFocusMode: 'balanced',
    wastedInefficiencyTokens: 0,
    stageWave: 1,
    totalWavesInStage: 1,
    implWave: 1,
    implWavesTotal: 1,
    targetProductId: overrides.targetProductId ?? null,
    upgradeMeta: overrides.upgradeMeta,
    learningHintsTriggered: [],
    qualityScore: overrides.qualityScore ?? 90,
    estimatedRewardMoney: 300,
    revenueEarned: 300,
    netProfit: 200,
    totalTokensUsed: 100_000,
    totalCostUsd: 2,
    requestIds: [],
    timeline: [],
    subTasksTotal: 4,
    subTasksDone: 4,
    createdAtSimMs: 1_780_000_000_000,
    completedAtSimMs: 1_780_010_000_000,
    settledToEconomy: true,
    activityFeed: [],
    workspaceFiles: [],
    terminalHistory: [],
  };
}

describe('Skill Progression Audit, Centralized XP Ledger & Rebalancing', () => {
  it('uses a single monotonic XP formula and supports high-level progression past Lv.100 without overflow', () => {
    for (let lv = 1; lv < 220; lv += 1) {
      expect(xpRequiredForNextLevel(lv + 1)).toBeGreaterThanOrEqual(
        xpRequiredForNextLevel(lv)
      );
    }

    const start = {
      level: 85,
      xp: 0,
      totalXpFromProjects: 5000,
      totalXpFromCourses: 500,
    };
    const res = applyXpToSkillState(start, 25_000, 'project');
    expect(res.nextSkill.level).toBeGreaterThan(100);
    expect(res.nextSkill.xp).toBeGreaterThanOrEqual(0);
    expect(res.nextSkill.xp).toBeLessThan(
      xpRequiredForNextLevel(res.nextSkill.level)
    );
    const snap = getSkillProgressSnapshot(res.nextSkill);
    expect(snap.level).toBe(res.nextSkill.level);
    expect(snap.progressPct).toBeGreaterThanOrEqual(0);
    expect(snap.progressPct).toBeLessThanOrEqual(100);
  });

  it('awards Academy XP to the matching discipline across all 5 Academies, grants track completion bonus, and is strictly idempotent on reopen/re-submit', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const tracks: AcademyTrackId[] = [
      'design',
      'technical',
      'product',
      'business',
      'ai',
    ];

    for (const track of tracks) {
      let state = createInitialState(t0, 'en');
      const lesson = getLessonsForAcademy(track)[0]!;
      const qs = getQuestionsForLesson(lesson.id);
      const beforeCourses = state.skills[track].totalXpFromCourses;

      for (const q of qs) {
        const res = submitAcademyQuizAnswerAction(
          state,
          q.questionId,
          q.correctAnswer,
          t0 + 1000
        );
        expect(res.xpAwarded).toBeGreaterThan(0);
        state = res.state;
      }

      const afterFirstLesson = state.skills[track].totalXpFromCourses;
      expect(afterFirstLesson).toBeGreaterThan(beforeCourses);

      // Reopening / re-completing lesson & re-submitting question must award 0 duplicate XP
      const afterCompleteAction = completeAcademyLessonAction(state, lesson.id);
      expect(afterCompleteAction.skills[track].totalXpFromCourses).toBe(
        afterFirstLesson
      );
      const dupQ = submitAcademyQuizAnswerAction(
        afterCompleteAction,
        qs[0]!.questionId,
        qs[0]!.correctAnswer,
        t0 + 2000
      );
      expect(dupQ.xpAwarded).toBe(0);
      expect(dupQ.state.skills[track].totalXpFromCourses).toBe(afterFirstLesson);
    }

    // Complete an entire 8-lesson Design track and verify full track bonus (+200 XP)
    let fullState = createInitialState(t0, 'en');
    const designLessons = getLessonsForAcademy('design');
    for (const l of designLessons) {
      for (const q of getQuestionsForLesson(l.id)) {
        fullState = submitAcademyQuizAnswerAction(
          fullState,
          q.questionId,
          q.correctAnswer,
          t0 + 1000
        ).state;
      }
    }
    const expectedMinDesignCourseXp =
      designLessons.length * ACADEMY_LESSON_COMPLETION_XP.design +
      ACADEMY_TRACK_COMPLETION_BONUS_XP;
    expect(fullState.skills.design.totalXpFromCourses).toBeGreaterThanOrEqual(
      expectedMinDesignCourseXp
    );
    expect(
      fullState.skillLedger?.processedEventIds.includes('academy_track_design:design')
    ).toBe(true);
  });

  it('awards discipline-appropriate XP for Product Creation, Product Upgrades, and prevents duplicate or cancelled-task XP', () => {
    const newProd = makeCompletedStudioProjectStub({
      id: 'proj_new_1',
      title: 'UI Analytics SaaS',
      complexityTier: 'web_app',
      scope: 'standard',
      qualityScore: 92,
    });

    const stageDesignXp = computeStudioProjectStageXp(newProd, 'design');
    const stageTechXp = computeStudioProjectStageXp(newProd, 'implementation');
    expect(stageDesignXp.design ?? 0).toBeGreaterThan(0);
    expect(stageTechXp.technical ?? 0).toBeGreaterThan(0);

    const deliveryNewXp = computeStudioProjectDeliveryXp(newProd);
    expect(deliveryNewXp.design ?? 0).toBeGreaterThan(0);
    expect(deliveryNewXp.technical ?? 0).toBeGreaterThan(0);
    expect(deliveryNewXp.product ?? 0).toBeGreaterThan(0);
    expect(deliveryNewXp.business ?? 0).toBeGreaterThan(0);
    expect(deliveryNewXp.ai ?? 0).toBeGreaterThan(0);

    // Product Upgrades match their improvement categories and scale with complexity
    const minorBugUpgrade = makeCompletedStudioProjectStub({
      id: 'proj_upg_bug',
      title: 'Hotfix Patch',
      complexityTier: 'prototype',
      targetProductId: 'prod_1',
      upgradeMeta: {
        parentProductId: 'prod_1',
        sourceProjectId: 'proj_new_1',
        parentVersionId: 'ver_1',
        parentVersionNumber: 'v1.0.0',
        targetVersionNumber: 'v1.0.1',
        improvementCategories: ['bug_fixes'],
        improvementDescription: 'Fix crash',
        acceptanceCriteria: 'No crash',
        existingFilesSnapshot: [],
        workflowMode: 'upgrade_minor_patch',
      },
    });
    const majorUiUpgrade = makeCompletedStudioProjectStub({
      id: 'proj_upg_ui',
      title: 'Full UI Overhaul',
      complexityTier: 'complex_fullstack',
      targetProductId: 'prod_1',
      upgradeMeta: {
        parentProductId: 'prod_1',
        sourceProjectId: 'proj_new_1',
        parentVersionId: 'ver_1',
        parentVersionNumber: 'v1.0.0',
        targetVersionNumber: 'v2.0.0',
        improvementCategories: ['ui_ux'],
        improvementDescription: 'Redesign UI',
        acceptanceCriteria: 'Polished UI',
        existingFilesSnapshot: [],
        workflowMode: 'upgrade_major_overhaul',
      },
    });
    const bugXp = computeStudioProjectDeliveryXp(minorBugUpgrade);
    const uiXp = computeStudioProjectDeliveryXp(majorUiUpgrade);
    expect(bugXp.technical ?? 0).toBeGreaterThan(0);
    expect(uiXp.design ?? 0).toBeGreaterThan((bugXp.design ?? 0) + 100);

    // Live gate delivery integration + duplicate idempotency
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    const gatedProj: StudioProject = {
      ...newProd,
      state: 'final_review',
      activeGate: {
        gateType: 'final_review',
        title: 'Final Review',
        summary: 'Ready to ship',
        options: [
          {
            id: 'approve_deliver',
            label: 'Approve & Deliver',
            impactSummary: 'Ship product',
          },
        ],
      },
    };
    state = {
      ...state,
      studioProjects: [gatedProj],
    };

    const delivered = submitProjectHumanGateAction(
      state,
      gatedProj.id,
      'approve_deliver',
      t0 + 5000
    );
    expect(delivered.error).toBeUndefined();
    const afterSkills = delivered.state.skills;
    expect(afterSkills.design.totalXpFromProjects).toBeGreaterThan(0);
    expect(afterSkills.technical.totalXpFromProjects).toBeGreaterThan(0);
    expect(afterSkills.product.totalXpFromProjects).toBeGreaterThan(0);
    expect(afterSkills.business.totalXpFromProjects).toBeGreaterThan(0);
    expect(afterSkills.ai.totalXpFromProjects).toBeGreaterThan(0);

    // Re-running the exact same delivery event key grants 0 XP
    const dupRes = recordSkillXpRewards({
      skills: delivered.state.skills,
      ledger: delivered.state.skillLedger,
      eventKeyPrefix: `proj_deliver_${gatedProj.id}`,
      grants: deliveryNewXp,
      bucket: 'project',
      sourceSystem: 'studio_project_delivery',
      sourceActivityId: gatedProj.id,
      simEpochMs: t0 + 6000,
      labelEn: 'Duplicate test',
      labelVi: 'Duplicate test',
    });
    expect(dupRes.totalGranted).toBe(0);
  });

  it('safely recovers pre-fix save data (stuck Academy overflow + completed Studio Projects) without resetting skills and stays idempotent on reload', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const base = createInitialState(t0, 'vi');

    // Simulate the pre-fix player save: all 42 lessons marked completed, 2 completed projects,
    // Design stuck at Lv.11 with 0 course XP, AI stuck at Lv.10 with 306 overflow XP, Business at Lv.85.
    const allLessonsProgress: Record<string, { lessonId: string; viewedAtSimMs: number; completedAtSimMs: number; bestScorePct: number }> = {};
    for (const l of ACADEMY_LESSONS) {
      allLessonsProgress[l.id] = {
        lessonId: l.id,
        viewedAtSimMs: t0,
        completedAtSimMs: t0 + 1000,
        bestScorePct: 100,
      };
    }

    const preFixSave = {
      ...base,
      skills: {
        design: { level: 11, xp: 2, totalXpFromProjects: 40, totalXpFromCourses: 0 },
        technical: { level: 18, xp: 363, totalXpFromProjects: 372, totalXpFromCourses: 340 },
        product: { level: 53, xp: 403, totalXpFromProjects: 3178, totalXpFromCourses: 304 },
        business: { level: 85, xp: 510, totalXpFromProjects: 7404, totalXpFromCourses: 396 },
        ai: { level: 10, xp: 306, totalXpFromProjects: 6, totalXpFromCourses: 300 },
      },
      skillLedger: undefined,
      academy: {
        ...base.academy,
        lessonProgress: allLessonsProgress,
      },
      studioProjects: [
        makeCompletedStudioProjectStub({
          id: 'sproj_hist_1',
          title: 'Product One',
          complexityTier: 'web_app',
        }),
        makeCompletedStudioProjectStub({
          id: 'sproj_hist_2',
          title: 'Product One UI Upgrade',
          complexityTier: 'complex_fullstack',
          targetProductId: 'prod_sproj_hist_1',
          upgradeMeta: {
            parentProductId: 'prod_sproj_hist_1',
            sourceProjectId: 'sproj_hist_1',
            parentVersionId: 'v1',
            parentVersionNumber: 'v1.0.0',
            targetVersionNumber: 'v2.0.0',
            improvementCategories: ['ui_ux', 'new_features'],
            improvementDescription: 'UI & features',
            acceptanceCriteria: 'Done',
            existingFilesSnapshot: [],
            workflowMode: 'upgrade_major_overhaul',
          },
        }),
      ],
    };

    const json = JSON.stringify(preFixSave);
    const load1 = parseAndApplyOffline(json, t0 + 10_000).state;

    // Never resets existing skills, normalizes overflow, and recovers missing Academy + Project XP
    expect(load1.skills.design.level).toBeGreaterThan(15);
    expect(load1.skills.design.totalXpFromCourses).toBeGreaterThan(0);
    expect(load1.skills.technical.level).toBeGreaterThan(18);
    expect(load1.skills.ai.level).toBeGreaterThan(15);
    expect(load1.skills.business.level).toBeGreaterThanOrEqual(85);
    expect(load1.skillLedger?.reconciledV2AtSimMs).toBeTruthy();

    // Second save/load cycle must be 100% idempotent (zero duplicate XP)
    const load2 = parseAndApplyOffline(JSON.stringify(load1), t0 + 20_000).state;
    for (const sk of ['design', 'technical', 'product', 'business', 'ai'] as SkillId[]) {
      expect(load2.skills[sk]).toEqual(load1.skills[sk]);
    }
    expect(load2.skillLedger?.processedEventIds).toEqual(
      load1.skillLedger?.processedEventIds
    );
  });

  it('reconcileSkillProgressionOnLoad does not re-grant when reconciledV2AtSimMs is already set', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const base = createInitialState(t0, 'en');
    const first = reconcileSkillProgressionOnLoad({
      skills: base.skills,
      academy: base.academy,
      studioProjects: [],
      simEpochMs: t0,
      locale: 'en',
    });
    const second = reconcileSkillProgressionOnLoad({
      skills: first.nextSkills,
      ledger: first.nextLedger,
      academy: base.academy,
      studioProjects: [],
      simEpochMs: t0 + 5000,
      locale: 'en',
    });
    expect(second.reconciledNow).toBe(false);
    expect(second.nextSkills).toEqual(first.nextSkills);
  });

  it('awards Business Strategy XP once per product per sim-day, caps daily ops/marketing XP, and grants 0 XP for cancelled/failed projects', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');

    // Deliver a product first so we have a ProductRecord
    const proj = makeCompletedStudioProjectStub({
      id: 'proj_strat_1',
      title: 'Strategy SaaS',
      complexityTier: 'prototype',
    });
    const gatedProj: StudioProject = {
      ...proj,
      state: 'final_review',
      activeGate: {
        gateType: 'final_review',
        title: 'Final Review',
        summary: 'Ready',
        options: [{ id: 'approve_deliver', label: 'Ship', impactSummary: 'Ship' }],
      },
    };
    state = { ...state, studioProjects: [gatedProj] };
    state = submitProjectHumanGateAction(state, gatedProj.id, 'approve_deliver', t0 + 1000).state;
    const prod = state.productRegistry[0]!;
    const bizBefore = state.skills.business.totalXpFromProjects;
    const prodBefore = state.skills.product.totalXpFromProjects;

    // 1st Business Strategy application today awards Business + Product XP
    const strat1 = applyBusinessStrategyAction(
      state,
      prod.productId,
      {
        monetizationModel: 'subscription',
        pricingUsd: 19,
        pricingTiersCount: 2,
        freeFeatureRatio: 0.3,
        trialDays: 14,
        targetMonthlyMarketingBudgetUsd: 100,
        refundRatePct: 2,
        customMonthlyOtherOpexUsd: 0,
      },
      t0 + 2000
    );
    expect(strat1.error).toBeUndefined();
    expect(strat1.state.skills.business.totalXpFromProjects).toBe(bizBefore + 18);
    expect(strat1.state.skills.product.totalXpFromProjects).toBe(prodBefore + 12);

    // Repeating Business Strategy on the same product & sim-day grants 0 duplicate XP
    const strat2 = applyBusinessStrategyAction(
      strat1.state,
      prod.productId,
      {
        monetizationModel: 'subscription',
        pricingUsd: 24,
        pricingTiersCount: 3,
        freeFeatureRatio: 0.25,
        trialDays: 7,
        targetMonthlyMarketingBudgetUsd: 150,
        refundRatePct: 2,
        customMonthlyOtherOpexUsd: 0,
      },
      t0 + 3000
    );
    expect(strat2.state.skills.business.totalXpFromProjects).toBe(bizBefore + 18);
    expect(strat2.state.skills.product.totalXpFromProjects).toBe(prodBefore + 12);

    // Daily cap + idempotency in recordSkillXpRewards (prevents marketing/ops XP spam)
    const capRes1 = recordSkillXpRewards({
      skills: strat2.state.skills,
      ledger: strat2.state.skillLedger,
      eventKeyPrefix: 'ops_cap_1',
      grants: { business: 30 },
      bucket: 'project',
      sourceSystem: 'product_ops',
      sourceActivityId: 'ops_1',
      simEpochMs: t0 + 4000,
      labelEn: 'Ops 1',
      labelVi: 'Ops 1',
      dailyCapKey: 'ops_day_test',
      dailyCapMaxXpPerSkill: 36,
    });
    expect(capRes1.grantedBySkill.business).toBe(30);

    const capRes2 = recordSkillXpRewards({
      skills: capRes1.nextSkills,
      ledger: capRes1.nextLedger,
      eventKeyPrefix: 'ops_cap_2',
      grants: { business: 20 },
      bucket: 'project',
      sourceSystem: 'product_ops',
      sourceActivityId: 'ops_2',
      simEpochMs: t0 + 5000,
      labelEn: 'Ops 2',
      labelVi: 'Ops 2',
      dailyCapKey: 'ops_day_test',
      dailyCapMaxXpPerSkill: 36,
    });
    expect(capRes2.grantedBySkill.business).toBe(6);

    // Cancelled project in save reconciliation receives 0 recovery XP
    const cancelledProj = makeCompletedStudioProjectStub({
      id: 'proj_cancelled_1',
      title: 'Cancelled Build',
      state: 'cancelled',
    });
    const recCancelled = reconcileSkillProgressionOnLoad({
      skills: createInitialState(t0, 'en').skills,
      academy: createInitialState(t0, 'en').academy,
      studioProjects: [cancelledProj],
      simEpochMs: t0,
      locale: 'en',
    });
    expect(recCancelled.nextSkills.design.totalXpFromProjects).toBe(0);
    expect(recCancelled.nextSkills.technical.totalXpFromProjects).toBe(0);
  });
});
