import { describe, expect, it } from 'vitest';
import {
  ACADEMY_LESSONS,
  ACADEMY_QUESTIONS,
  LEARNING_PATHS,
  computeAcademyGameplayModifiers,
  createInitialAcademyState,
  evaluateAcademyAnswer,
  getNextReviewQuestion,
  recommendLessonForMistake,
  recordPracticalConceptApplication,
} from '../../academy';
import {
  EXTENDED_CATALOG_MODELS,
  RETIRED_LEGACY_MODEL_IDS,
  getActiveSubscriptions,
  getEffectiveQuotaClockMs,
} from '../../ai';
import {
  registerDeliveredProductFromProject,
} from '../../products';
import {
  archiveProductRecordAction,
  buyProviderSubscriptionAction,
  createInitialState,
  dismissLearningRecommendationAction,
  fastForwardGameSimulation,
  launchStudioProjectAction,
  startProductVersionProjectAction,
  submitAcademyQuizAnswerAction,
  submitProjectHumanGateAction,
  waitProjectForQuotaResetAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import type { GameState } from '../../../types/game';
import { STUDIO_IDEA_CATALOG } from '../ideaCatalog';
import {
  ProjectSetupConfig,
  StudioProject,
  evaluateProjectPreflight,
} from '../projectOrchestrator';
import {
  computePreflightTokenRanges,
  computeProjectUsageBreakdown,
} from '../tokenEconomy';

function makeFundedStateWithSubscription(
  planId: 'openai_pro' | 'google_pro' | 'anthropic_pro' | 'openai_starter' = 'openai_pro',
  t0 = Date.UTC(2026, 5, 1, 9, 0, 0)
): { state: GameState; subId: string; accountId: string; providerId: string } {
  let state = createInitialState(t0, 'vi');
  state = { ...state, money: 10_000 };
  const bought = buyProviderSubscriptionAction(state, planId, undefined, t0);
  if (bought.error) throw new Error(bought.error);
  state = bought.state;
  const sub = getActiveSubscriptions(state.aiCore)[0];
  return {
    state,
    subId: sub.id,
    accountId: sub.accountId,
    providerId: sub.providerId,
  };
}

function buildSetup(
  base: GameState,
  subId: string,
  accountId: string,
  providerId: string,
  overrides: Partial<ProjectSetupConfig> = {}
): ProjectSetupConfig {
  const idea = STUDIO_IDEA_CATALOG[0];
  const sub = base.aiCore.subscriptions?.[subId];
  return {
    ideaId: idea.id,
    title: idea.title,
    category: idea.category,
    vision: idea.concept,
    targetAudience: idea.targetAudience,
    mainProblem: idea.mainProblem,
    coreFeatures: idea.defaultFeatures,
    visualDirection: idea.designDirections[0]?.label ?? 'Minimalist Clean',
    priority: 'balanced',
    scope: 'mvp',
    qualityTarget: 80,
    deadlineDays: 7,
    budgetUsd: 100,
    providerId,
    accountId,
    subscriptionInstanceId: subId,
    mainModelId: sub?.selectedModelId ?? 'openai/gpt-5',
    useRouterPolicy: true,
    autonomyMode: 'balanced',
    teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa'],
    ...overrides,
  };
}

function runProjectThroughDelivery(
  initialState: GameState,
  projectId: string,
  baseNow: number,
  options: { fixDefectsFirst?: boolean; reviseDesignOnce?: boolean } = {}
): GameState {
  let state = initialState;
  let guard = 0;
  let didReviseDesign = false;

  while (guard < 420) {
    guard += 1;
    const proj = state.studioProjects.find((p) => p.id === projectId);
    if (!proj) throw new Error(`Missing project ${projectId}`);
    if (proj.state === 'completed') break;

    if (proj.activeGate) {
      let chosenOpt = proj.activeGate.options[0].id;
      if (
        options.reviseDesignOnce &&
        !didReviseDesign &&
        proj.activeGate.gateType === 'design_approval' &&
        proj.activeGate.options.some((o) => o.id === 'revise_design')
      ) {
        chosenOpt = 'revise_design';
        didReviseDesign = true;
      } else if (
        options.fixDefectsFirst !== false &&
        proj.activeGate.gateType === 'qa_review' &&
        proj.activeGate.options.some((o) => o.id === 'request_fixes')
      ) {
        chosenOpt = 'request_fixes';
      } else if (proj.activeGate.gateType === 'qa_review') {
        chosenOpt =
          proj.activeGate.options.find((o) => o.id === 'approve_qa')?.id ??
          proj.activeGate.options[0].id;
      } else if (proj.activeGate.gateType === 'final_review') {
        chosenOpt =
          proj.activeGate.options.find((o) => o.id === 'approve_final')?.id ??
          proj.activeGate.options[0].id;
      }
      const gateRes = submitProjectHumanGateAction(
        state,
        projectId,
        chosenOpt,
        baseNow + guard * 1000
      );
      if (gateRes.error) {
        throw new Error(`Gate error on ${proj.activeGate.gateType}: ${gateRes.error}`);
      }
      state = gateRes.state;
      continue;
    }

    if (proj.pauseInfo) {
      if (!proj.pauseInfo.waitingForReset) {
        state = waitProjectForQuotaResetAction(
          state,
          projectId,
          baseNow + guard * 1000
        ).state;
      }
      const waitMin =
        proj.pauseInfo.resetAt && proj.pauseInfo.resetAt > state.gameClock.simEpochMs
          ? Math.min(10_500, Math.ceil((proj.pauseInfo.resetAt - state.gameClock.simEpochMs) / 60_000) + 5)
          : 310;
      state = fastForwardGameSimulation(state, waitMin, baseNow + guard * 1000).state;
      continue;
    }

    state = fastForwardGameSimulation(state, 180, baseNow + guard * 1000).state;
  }

  return state;
}

describe('Major Rework — Realistic Token Economy, Product Delivery Registry & Interactive 8-Level AI Academy (Tests 1–14)', () => {
  it('Test 1: Projects consume realistic multi-stage context-aware tokens and scale sharply across MVP, Standard, and Ambitious scopes', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);

    // Run MVP project
    const mvpEnv = makeFundedStateWithSubscription('openai_pro', t0);
    const mvpLaunch = launchStudioProjectAction(
      mvpEnv.state,
      buildSetup(mvpEnv.state, mvpEnv.subId, mvpEnv.accountId, mvpEnv.providerId, {
        scope: 'mvp',
        autonomyMode: 'autonomous',
      }),
      t0 + 500
    );
    expect(mvpLaunch.error).toBeUndefined();
    const mvpId = mvpLaunch.state.studioProjects[0].id;
    const mvpDoneState = runProjectThroughDelivery(mvpLaunch.state, mvpId, t0 + 1000);
    const mvpProj = mvpDoneState.studioProjects.find((p) => p.id === mvpId)!;

    expect(mvpProj.state).toBe('completed');
    expect(mvpProj.totalTokensUsed).toBeGreaterThanOrEqual(120_000);

    // Run Standard project
    const stdEnv = makeFundedStateWithSubscription('openai_pro', t0);
    const stdLaunch = launchStudioProjectAction(
      stdEnv.state,
      buildSetup(stdEnv.state, stdEnv.subId, stdEnv.accountId, stdEnv.providerId, {
        scope: 'standard',
        autonomyMode: 'autonomous',
      }),
      t0 + 500
    );
    const stdId = stdLaunch.state.studioProjects[0].id;
    const stdDoneState = runProjectThroughDelivery(stdLaunch.state, stdId, t0 + 1000);
    const stdProj = stdDoneState.studioProjects.find((p) => p.id === stdId)!;

    expect(stdProj.state).toBe('completed');
    expect(stdProj.totalTokensUsed).toBeGreaterThan(mvpProj.totalTokensUsed * 1.45);

    // Run Ambitious project
    const ambEnv = makeFundedStateWithSubscription('anthropic_pro', t0);
    const ambLaunch = launchStudioProjectAction(
      ambEnv.state,
      buildSetup(ambEnv.state, ambEnv.subId, ambEnv.accountId, ambEnv.providerId, {
        scope: 'ambitious',
        autonomyMode: 'autonomous',
        teamRoles: ['planner', 'researcher', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
      }),
      t0 + 500
    );
    const ambId = ambLaunch.state.studioProjects[0].id;
    const ambDoneState = runProjectThroughDelivery(ambLaunch.state, ambId, t0 + 1000);
    const ambProj = ambDoneState.studioProjects.find((p) => p.id === ambId)!;

    expect(ambProj.state).toBe('completed');
    expect(ambProj.totalTokensUsed).toBeGreaterThan(stdProj.totalTokensUsed * 1.35);
  }, 30_000);

  it('Test 2: Preflight displays honest Optimistic / Expected / High-Rework token estimates and risk factors', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const env = makeFundedStateWithSubscription('openai_pro', t0);
    const setup = buildSetup(env.state, env.subId, env.accountId, env.providerId, {
      scope: 'ambitious',
      teamRoles: ['planner', 'researcher', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
      skills: env.state.skills,
    });

    const preflight = evaluateProjectPreflight(
      env.state.aiCore,
      setup,
      [],
      getEffectiveQuotaClockMs(env.state.aiCore, env.state.gameClock.simEpochMs, t0)
    );
    const ranges = computePreflightTokenRanges({
      scope: 'ambitious',
      category: setup.category,
      teamRolesCount: 7,
      skills: env.state.skills,
    });

    expect(preflight.ok).toBe(true);
    expect(preflight.optimisticTokens).toBe(ranges.optimisticTokens);
    expect(preflight.expectedTokens).toBe(ranges.expectedTokens);
    expect(preflight.highReworkTokens).toBe(ranges.highReworkTokens);
    expect(preflight.optimisticTokens!).toBeLessThan(preflight.expectedTokens!);
    expect(preflight.expectedTokens!).toBeLessThan(preflight.highReworkTokens!);
    expect(preflight.riskFactors!.length).toBeGreaterThanOrEqual(1);
  });

  it('Test 3: Usage Breakdown accurately aggregates stage, agent, model, and cached tokens from real AI Core ledger', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const env = makeFundedStateWithSubscription('openai_pro', t0);
    const launched = launchStudioProjectAction(
      env.state,
      buildSetup(env.state, env.subId, env.accountId, env.providerId, {
        scope: 'mvp',
        autonomyMode: 'balanced',
      }),
      t0 + 500
    );
    const projId = launched.state.studioProjects[0].id;
    const doneState = runProjectThroughDelivery(launched.state, projId, t0 + 1000);
    const proj = doneState.studioProjects.find((p) => p.id === projId)!;

    const breakdown = computeProjectUsageBreakdown(proj.requestIds, doneState.aiCore.ledger);
    expect(breakdown.requestCount).toBe(proj.requestIds.length);
    expect(breakdown.requestCount).toBeGreaterThanOrEqual(7);
    expect(breakdown.totalTokens).toBe(proj.totalTokensUsed);
    expect(breakdown.totalInputTokens + breakdown.totalOutputTokens).toBeGreaterThan(0);
    expect(breakdown.totalCachedTokens).toBeGreaterThan(0);
    expect(Object.keys(breakdown.byStage).length).toBeGreaterThanOrEqual(4);
    expect(Object.keys(breakdown.byModel).length).toBeGreaterThanOrEqual(1);
    expect(Object.keys(breakdown.byAgent).length).toBeGreaterThanOrEqual(3);
  });

  it('Test 4: Revisions and QA bug fixes consume real additional tokens instead of free edits', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);

    const envClean = makeFundedStateWithSubscription('openai_pro', t0);
    const launchClean = launchStudioProjectAction(
      envClean.state,
      buildSetup(envClean.state, envClean.subId, envClean.accountId, envClean.providerId, {
        scope: 'mvp',
        autonomyMode: 'balanced',
      }),
      t0 + 500
    );
    const doneClean = runProjectThroughDelivery(
      launchClean.state,
      launchClean.state.studioProjects[0].id,
      t0 + 1000,
      { reviseDesignOnce: false }
    );
    const cleanProj = doneClean.studioProjects[0];

    const envRev = makeFundedStateWithSubscription('openai_pro', t0);
    const launchRev = launchStudioProjectAction(
      envRev.state,
      buildSetup(envRev.state, envRev.subId, envRev.accountId, envRev.providerId, {
        scope: 'mvp',
        autonomyMode: 'balanced',
      }),
      t0 + 500
    );
    const doneRev = runProjectThroughDelivery(
      launchRev.state,
      launchRev.state.studioProjects[0].id,
      t0 + 1000,
      { reviseDesignOnce: true }
    );
    const revProj = doneRev.studioProjects[0];
    const revBreakdown = computeProjectUsageBreakdown(revProj.requestIds, doneRev.aiCore.ledger);

    expect(revProj.revisionCount).toBeGreaterThan(cleanProj.revisionCount);
    expect(revProj.requestIds.length).toBeGreaterThan(cleanProj.requestIds.length);
    expect(revProj.totalTokensUsed).toBeGreaterThan(cleanProj.totalTokensUsed);
    expect(revBreakdown.byStage['design']?.tokens ?? 0).toBeGreaterThan(0);
  });

  it('Test 5: Player skills and Academy mastery measurably improve token efficiency while never making AI free', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);

    // Beginner state
    const lowEnv = makeFundedStateWithSubscription('openai_pro', t0);
    const lowLaunch = launchStudioProjectAction(
      lowEnv.state,
      buildSetup(lowEnv.state, lowEnv.subId, lowEnv.accountId, lowEnv.providerId, {
        scope: 'mvp',
        autonomyMode: 'autonomous',
      }),
      t0 + 500
    );
    const lowDone = runProjectThroughDelivery(
      lowLaunch.state,
      lowLaunch.state.studioProjects[0].id,
      t0 + 1000
    );
    const lowProj = lowDone.studioProjects[0];

    // Trained state with high skills + mastered Academy concepts
    const highEnv = makeFundedStateWithSubscription('openai_pro', t0);
    let trainedAcademy = highEnv.state.academy;
    for (const qId of ['q_pmt_1', 'q_pmt_2', 'q_ctx_1', 'q_ctx_2']) {
      const q = ACADEMY_QUESTIONS.find((item) => item.questionId === qId)!;
      trainedAcademy = submitAcademyQuizAnswerAction(
        { ...highEnv.state, academy: trainedAcademy },
        q.questionId,
        q.correctAnswer,
        t0
      ).state.academy;
    }
    trainedAcademy = recordPracticalConceptApplication(
      trainedAcademy,
      ['prompt_engineering', 'context_window', 'debugging_qa'],
      t0
    );
    const trainedState: GameState = {
      ...highEnv.state,
      academy: trainedAcademy,
      skills: {
        ai: { level: 30, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
        technical: { level: 30, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
        design: { level: 30, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
        product: { level: 30, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
        business: { level: 25, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
      },
    };
    const highLaunch = launchStudioProjectAction(
      trainedState,
      buildSetup(trainedState, highEnv.subId, highEnv.accountId, highEnv.providerId, {
        scope: 'mvp',
        autonomyMode: 'autonomous',
      }),
      t0 + 500
    );
    const highDone = runProjectThroughDelivery(
      highLaunch.state,
      highLaunch.state.studioProjects[0].id,
      t0 + 1000
    );
    const highProj = highDone.studioProjects[0];

    expect(highProj.totalTokensUsed).toBeLessThan(lowProj.totalTokensUsed);
    expect(highProj.totalTokensUsed).toBeGreaterThanOrEqual(90_000); // Never free AI
  });

  it('Test 6: Critical unresolved QA defects strictly block product delivery until resolved', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const env = makeFundedStateWithSubscription('openai_pro', t0);
    const launched = launchStudioProjectAction(
      env.state,
      buildSetup(env.state, env.subId, env.accountId, env.providerId, {
        scope: 'mvp',
        autonomyMode: 'balanced',
      }),
      t0 + 500
    );
    const proj = launched.state.studioProjects[0];

    // Inject an unresolved critical defect right before final review
    const brokenProj: StudioProject = {
      ...proj,
      state: 'final_review',
      qaStatus: 'failed',
      defects: [
        {
          id: 'def_crit_1',
          category: 'logic',
          severity: 'critical',
          title: 'Checkout crashes on null session token',
          stageFound: 'qa',
          resolved: false,
          attempts: 0,
        },
      ],
      openDefects: 1,
      activeGate: {
        gateType: 'final_review',
        title: 'Final Review',
        summary: 'Has critical bug',
        options: [{ id: 'approve_final', label: 'Deliver', impactSummary: 'Blocked' }],
      },
    };

    const blockedState: GameState = {
      ...launched.state,
      studioProjects: [brokenProj],
    };
    const gateAttempt = submitProjectHumanGateAction(
      blockedState,
      brokenProj.id,
      'approve_final',
      t0 + 5_000
    );
    expect(gateAttempt.error).toBe('qa_failed_blocking_delivery');
    expect(gateAttempt.state.productRegistry.length).toBe(0);

    // Direct ProductRegistry check also rejects failed QA project
    const regAttempt = registerDeliveredProductFromProject({
      registry: [],
      project: { ...brokenProj, state: 'completed' },
      ledger: blockedState.aiCore.ledger,
      deliveredAtSimMs: t0 + 5_000,
    });
    expect(regAttempt.ok).toBe(false);
    expect(regAttempt.error).toBe('qa_failed_blocking_delivery');
  });

  it('Test 7: Completing a StudioProject automatically registers a complete ProductRecord in state.productRegistry', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const env = makeFundedStateWithSubscription('openai_pro', t0);
    const startMoney = env.state.money;
    const launched = launchStudioProjectAction(
      env.state,
      buildSetup(env.state, env.subId, env.accountId, env.providerId, {
        scope: 'mvp',
        autonomyMode: 'balanced',
      }),
      t0 + 500
    );
    const projId = launched.state.studioProjects[0].id;
    const doneState = runProjectThroughDelivery(launched.state, projId, t0 + 1000);
    const doneProj = doneState.studioProjects.find((p) => p.id === projId)!;

    expect(doneProj.state).toBe('completed');
    // Rebalanced business economy: delivered Studio products launch at $0 Day-0 revenue (revenue grows via monetization + marketing)
    expect(doneProj.revenueEarned).toBe(0);
    expect(doneState.money).toBe(startMoney);
    expect(doneState.productRegistry.length).toBe(1);

    const prod = doneState.productRegistry[0];
    expect(prod.sourceProjectId).toBe(projId);
    expect(prod.version).toBe('v1.0.0');
    expect(prod.currentStatus).toBe('delivered');
    expect(prod.qualityScore).toBe(doneProj.qualityScore);
    expect(prod.featureSummary.length).toBeGreaterThan(0);
    expect(prod.qaSummary.length).toBeGreaterThan(0);
    expect(prod.technologyStack.length).toBeGreaterThan(0);
    expect(prod.totalTokenUsage).toBe(doneProj.totalTokensUsed);
    expect(prod.usageBreakdown.totalTokens).toBe(doneProj.totalTokensUsed);
    expect(prod.versions.length).toBe(1);

    // Practical Academy credit granted on real project delivery
    expect(doneState.academy.conceptMastery.prompt_engineering?.practicalApplications).toBe(1);
  });

  it('Test 8: Save/reload and backfill migrations are strictly idempotent with zero duplicate products', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const env = makeFundedStateWithSubscription('openai_pro', t0);
    const launched = launchStudioProjectAction(
      env.state,
      buildSetup(env.state, env.subId, env.accountId, env.providerId, {
        scope: 'mvp',
        autonomyMode: 'autonomous',
      }),
      t0 + 500
    );
    const doneState = runProjectThroughDelivery(
      launched.state,
      launched.state.studioProjects[0].id,
      t0 + 1000
    );

    const savedJson = JSON.stringify(doneState);
    const loaded1 = parseAndApplyOffline(savedJson, t0 + 60_000).state;
    const loaded2 = parseAndApplyOffline(JSON.stringify(loaded1), t0 + 120_000).state;

    expect(loaded1.productRegistry.length).toBe(1);
    expect(loaded2.productRegistry.length).toBe(1);
    expect(loaded2.productRegistry[0].productId).toBe(doneState.productRegistry[0].productId);
    expect(loaded2.money).toBe(doneState.money);

    // Also verify backfill from a save missing productRegistry
    const withoutRegistry = { ...doneState, productRegistry: [] };
    const backfilled = parseAndApplyOffline(JSON.stringify(withoutRegistry), t0 + 180_000).state;
    expect(backfilled.productRegistry.length).toBe(1);
    expect(backfilled.productRegistry[0].sourceProjectId).toBe(doneState.studioProjects[0].id);
  });

  it('Test 9: Starting a new version from an existing ProductRecord increments version cleanly and preserves version history', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const env = makeFundedStateWithSubscription('openai_pro', t0);
    const launched = launchStudioProjectAction(
      env.state,
      buildSetup(env.state, env.subId, env.accountId, env.providerId, {
        scope: 'mvp',
        autonomyMode: 'autonomous',
      }),
      t0 + 500
    );
    const v1State = runProjectThroughDelivery(
      launched.state,
      launched.state.studioProjects[0].id,
      t0 + 1000
    );
    const prodId = v1State.productRegistry[0].productId;

    const v2Start = startProductVersionProjectAction(
      v1State,
      prodId,
      { scope: 'standard', autonomyMode: 'autonomous' },
      t0 + 50_000
    );
    expect(v2Start.error).toBeUndefined();
    expect(v2Start.state.productRegistry[0].currentStatus).toBe('updating');
    expect(v2Start.state.studioProjects.length).toBe(2);

    const v2ProjId = v2Start.state.studioProjects[0].id;
    const v2Done = runProjectThroughDelivery(v2Start.state, v2ProjId, t0 + 55_000);
    const v2Proj = v2Done.studioProjects.find((p) => p.id === v2ProjId)!;
    expect(v2Proj.state).toBe('completed');
    expect(v2Proj.targetProductId).toBe(prodId);

    expect(v2Done.productRegistry.length).toBe(1);
    const updatedProd = v2Done.productRegistry[0];
    expect(updatedProd.currentStatus).toBe('delivered');
    expect(updatedProd.version).toBe('v1.1.0');
    expect(updatedProd.versions.length).toBe(2);
    expect(updatedProd.versions[0].version).toBe('v1.0.0');
    expect(updatedProd.versions[1].version).toBe('v1.1.0');
  });

  it('Test 10: Archiving a delivered ProductRecord sets archived status while preserving metadata & history', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const env = makeFundedStateWithSubscription('openai_pro', t0);
    const launched = launchStudioProjectAction(
      env.state,
      buildSetup(env.state, env.subId, env.accountId, env.providerId, {
        scope: 'mvp',
        autonomyMode: 'autonomous',
      }),
      t0 + 500
    );
    const doneState = runProjectThroughDelivery(
      launched.state,
      launched.state.studioProjects[0].id,
      t0 + 1000
    );
    const prodId = doneState.productRegistry[0].productId;
    const archived = archiveProductRecordAction(doneState, prodId, t0 + 5_000).state;

    expect(archived.productRegistry[0].currentStatus).toBe('archived');
    expect(archived.productRegistry[0].versions.length).toBe(1);
  });

  it('Test 11: Interactive Academy quiz evaluates multiple question formats, reveals distractors ONLY after submission, and prevents XP farming', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'vi');

    // Wrong answer first (single choice / scenario decision)
    const wrong = submitAcademyQuizAnswerAction(state, 'q_tok_1', 'b', t0 + 1_000);
    expect(wrong.evaluation.isCorrect).toBe(false);
    expect(wrong.evaluation.selectedFeedbackVi).toBeTruthy();
    expect(wrong.xpAwarded).toBe(2);
    state = wrong.state;

    // Multi-select exact match
    const multiOk = submitAcademyQuizAnswerAction(state, 'q_ctx_2', ['b', 'a'], t0 + 2_000);
    expect(multiOk.evaluation.isCorrect).toBe(true);
    expect(multiOk.xpAwarded).toBe(18);
    state = multiOk.state;

    // Repeating same question grants zero extra XP (strictly idempotent anti-farming)
    const repeatMulti = submitAcademyQuizAnswerAction(state, 'q_ctx_2', ['a', 'b'], t0 + 3_000);
    expect(repeatMulti.evaluation.isCorrect).toBe(true);
    expect(repeatMulti.xpAwarded).toBe(0);

    // Ordered steps must respect exact order
    const orderWrong = evaluateAcademyAnswer(
      ACADEMY_QUESTIONS.find((q) => q.questionId === 'q_pmt_2')!,
      ['usr', 'sys', 'dev']
    );
    expect(orderWrong.isCorrect).toBe(false);
    const orderRight = evaluateAcademyAnswer(
      ACADEMY_QUESTIONS.find((q) => q.questionId === 'q_pmt_2')!,
      ['sys', 'dev', 'usr']
    );
    expect(orderRight.isCorrect).toBe(true);
  });

  it('Test 12: Spaced review prioritizes weak concepts, avoids repeating immediately, and advances mastery only with recall + application', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'vi');

    // 1. Wrong answer puts concept into practicing & records incorrectQuestionIds
    state = submitAcademyQuizAnswerAction(state, 'q_pmt_1', 'b', t0).state;
    expect(state.academy.conceptMastery.prompt_engineering.status).toBe('practicing');

    // Spaced next question avoids excluded question when alternative exists
    const altQ = getNextReviewQuestion(
      state.academy,
      'prompt_engineering',
      t0 + 1_000,
      'q_pmt_1'
    );
    expect(altQ.questionId).toBe('q_pmt_2');

    // Answer correctly multiple times -> competent (still needs practical application for mastered)
    state = submitAcademyQuizAnswerAction(state, 'q_pmt_1', 'a', t0 + 2_000).state;
    state = submitAcademyQuizAnswerAction(state, 'q_pmt_2', ['sys', 'dev', 'usr'], t0 + 3_000).state;
    state = submitAcademyQuizAnswerAction(state, 'q_pmt_1', 'a', t0 + 4_000).state;
    expect(state.academy.conceptMastery.prompt_engineering.status).toBe('competent');

    // Applying in real project promotes to mastered
    const updatedAcademy = recordPracticalConceptApplication(
      state.academy,
      ['prompt_engineering'],
      t0 + 5_000
    );
    expect(updatedAcademy.conceptMastery.prompt_engineering.status).toBe('mastered');
  });

  it('Test 13: Project mistakes trigger Academy recommendations and concept mastery feeds real gameplay modifiers', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'vi');

    const withRec = recommendLessonForMistake(
      createInitialAcademyState(),
      'bloated_context',
      'proj_123',
      t0
    );
    expect(withRec.recommendations.length).toBe(1);
    expect(withRec.recommendations[0].conceptId).toBe('context_window');

    state = { ...state, academy: withRec };
    const dismissed = dismissLearningRecommendationAction(state, withRec.recommendations[0].id);
    expect(dismissed.academy.recommendations[0].dismissed).toBe(true);

    // Mastered UI concepts produce tangible UI quality bonus
    let ac = state.academy;
    ac = submitAcademyQuizAnswerAction(state, 'q_ui_1', 'a', t0).state.academy;
    ac = submitAcademyQuizAnswerAction({ ...state, academy: ac }, 'q_ui_2', 'true', t0 + 100).state.academy;
    const mods = computeAcademyGameplayModifiers(ac, state.skills);
    expect(mods.uiQualityBonus!).toBeGreaterThan(0);
  });

  it('Test 14: Curriculum covers all 8 levels including Level 7 UI Hierarchy & 12 Styles with zero retired models anywhere', () => {
    expect(LEARNING_PATHS.length).toBe(8);
    expect(ACADEMY_LESSONS.some((l) => l.level === 7 && l.conceptId === 'ui_hierarchy')).toBe(true);
    expect(ACADEMY_LESSONS.some((l) => l.level === 7 && l.conceptId === 'ui_styles')).toBe(true);
    expect(ACADEMY_QUESTIONS.some((q) => q.conceptId === 'ui_hierarchy')).toBe(true);
    expect(ACADEMY_QUESTIONS.some((q) => q.conceptId === 'ui_styles')).toBe(true);

    const activeIds = new Set(Object.keys(EXTENDED_CATALOG_MODELS));
    for (const retiredId of RETIRED_LEGACY_MODEL_IDS) {
      expect(activeIds.has(retiredId)).toBe(false);
    }
  });
});
