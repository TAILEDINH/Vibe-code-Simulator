import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEMO_MAX_LAUNCHED_PRODUCTS,
  isDemoLessonAllowed,
  normalizeDemoStateOnLoad,
  setDemoEditionOverrideForTests,
} from '../../demo';
import { evaluateGateOptionCompetency } from '../../academy';
import { getActiveSubscriptions, getSelectableModelsForSubscription } from '../../ai';
import { SUPPORTED_LOCALES } from '../../../i18n/locales';
import { getCompetencyUiCopy } from '../../../i18n/competencyCopy';
import {
  advanceDay,
  buyProviderSubscriptionAction,
  completeAcademyLessonWithResultAction,
  createInitialState,
  evaluateProductUpgradeEligibility,
  launchStudioProjectAction,
  startMarketingActivityAction,
  startProductVersionProjectAction,
  submitProjectHumanGateAction,
  tickGameSimulation,
} from '../../../engine/simulation';
import {
  applyMarketingCampaignToProduct,
  applyUserCohortReviewsToProduct,
  buildVersionReleaseComparison,
  diagnoseProductIteration,
  evaluateRedundantUpgradeGuard,
  getEffectiveVersionReviewRating,
  mapComplaintToAcademyLesson,
  normalizeProductRecord,
  registerDeliveredProductFromProject,
  summarizeProductReviews,
} from '../index';
import type { ExperienceDimensions } from '../userReviews';
import { MARKETING_CAMPAIGNS } from '../../../data/marketing';
import type { GameState } from '../../../types/game';
import type { ProjectSetupConfig } from '../../projects/projectOrchestrator';

const BASE_NOW = Date.UTC(2026, 6, 1, 9, 0);

function setupDemoFounderWithAiPlan(planId = 'google_pro'): GameState {
  setDemoEditionOverrideForTests(true);
  let state = createInitialState(BASE_NOW, 'en-US');
  state = {
    ...state,
    money: Math.max(state.money, 950),
    reputation: 45,
  };
  const buy = buyProviderSubscriptionAction(state, planId, undefined, BASE_NOW);
  if (buy.error) {
    throw new Error(`Failed to buy plan ${planId}: ${buy.error}`);
  }
  return buy.state;
}

function buildBasicProjectSetup(
  state: GameState,
  overrides: Partial<ProjectSetupConfig> = {}
): ProjectSetupConfig {
  const subs = getActiveSubscriptions(state.aiCore);
  const sub = subs[0];
  if (!sub) throw new Error('Expected active AI subscription');
  const models = getSelectableModelsForSubscription(state.aiCore, sub.id);
  const modelId = sub.selectedModelId || models[0]?.id || 'anthropic/claude-sonnet-4';
  return {
    ideaId: overrides.ideaId ?? 'idea_personal_portfolio_site',
    title: overrides.title ?? 'Cozy Portfolio Web',
    category: overrides.category ?? 'website',
    vision: 'Clean portfolio site for freelancers',
    targetAudience: 'Indie creators',
    mainProblem: 'Hard to showcase work fast',
    coreFeatures: overrides.coreFeatures ?? ['Landing Page', 'Project Gallery', 'Contact Form'],
    visualDirection: 'Warm Minimal',
    priority: overrides.priority ?? 'balanced',
    scope: overrides.scope ?? 'mvp',
    monetizationModel: overrides.monetizationModel ?? 'advertising',
    qualityTarget: overrides.qualityTarget ?? 75,
    deadlineDays: 6,
    budgetUsd: 0,
    providerId: sub.providerId,
    accountId: sub.accountId,
    subscriptionInstanceId: sub.id,
    mainModelId: modelId,
    useRouterPolicy: false,
    autonomyMode: overrides.autonomyMode ?? 'balanced',
    teamRoles: ['planner', 'designer', 'coder', 'qa'],
    ...overrides,
  };
}

function completeLessons(state: GameState, lessonIds: string[]): GameState {
  let cur = state;
  for (const id of lessonIds) {
    const res = completeAcademyLessonWithResultAction(cur, id);
    if (res.error) {
      throw new Error(`Failed to complete lesson ${id}: ${res.error}`);
    }
    cur = res.state;
  }
  return cur;
}

function getSafeNowMs(state: GameState, fallbackNow: number): number {
  const candidates = [
    fallbackNow,
    (state.gameClock as { lastRealTickMs?: number; realLastTickMs?: number }).lastRealTickMs ?? 0,
    (state.gameClock as { lastRealTickMs?: number; realLastTickMs?: number }).realLastTickMs ?? 0,
  ].filter((n) => Number.isFinite(n) && n > 0);
  return Math.max(...candidates, BASE_NOW);
}

function driveProjectToCompletion(
  initialState: GameState,
  projectId: string,
  options: { preferAdvancedGates?: boolean; acceptLimitations?: boolean; startNowMs?: number } = {}
): { state: GameState; productId: string; qualityScore: number; tokensUsed: number; costUsd: number; endNowMs: number } {
  let cur = initialState;
  const appliedAdvancedOnce = new Set<string>();
  let now = getSafeNowMs(cur, options.startNowMs ?? BASE_NOW) + 60_000;
  let steps = 0;

  while (steps < 700) {
    steps += 1;
    const proj = (cur.studioProjects ?? []).find((p) => p.id === projectId);
    if (!proj) throw new Error(`Project ${projectId} disappeared`);
    if (proj.state === 'completed') {
      const prod = (cur.productRegistry ?? []).find(
        (p) =>
          p.sourceProjectId === projectId ||
          p.versions.some((v) => v.sourceProjectId === projectId)
      );
      if (!prod) throw new Error(`Delivered product not found for project ${projectId}`);
      return {
        state: cur,
        productId: prod.productId,
        qualityScore: proj.qualityScore,
        tokensUsed: proj.totalTokensUsed,
        costUsd: proj.totalCostUsd,
        endNowMs: now,
      };
    }

    if (proj.state === 'paused_quota' || proj.state === 'waiting_for_quota_reset') {
      const nextDay = advanceDay(cur);
      cur = nextDay.state;
      now += 6 * 3600_000;
      const resumed = tickGameSimulation(cur, now);
      cur = resumed.state;
      continue;
    }

    if (proj.activeGate) {
      const gt = proj.activeGate.gateType;
      let chosen = proj.activeGate.options[0]?.id ?? 'approve';

      if (gt === 'requirements_review') {
        const canStretch =
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('add_feature') &&
          evaluateGateOptionCompetency(gt, 'add_feature', cur.academy, cur.skills).unlocked;
        chosen = canStretch ? 'add_feature' : 'approve';
        if (canStretch) appliedAdvancedOnce.add('add_feature');
      } else if (gt === 'design_approval') {
        const canPolish =
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('polish_hierarchy') &&
          evaluateGateOptionCompetency(gt, 'polish_hierarchy', cur.academy, cur.skills).unlocked;
        const canRevise =
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('revise_design') &&
          evaluateGateOptionCompetency(gt, 'revise_design', cur.academy, cur.skills).unlocked;
        if (canPolish) {
          chosen = 'polish_hierarchy';
          appliedAdvancedOnce.add('polish_hierarchy');
        } else if (canRevise) {
          chosen = 'revise_design';
          appliedAdvancedOnce.add('revise_design');
        } else {
          chosen =
            proj.activeGate.options.find((o) => o.id.startsWith('design_'))?.id ??
            proj.activeGate.options[0].id;
        }
      } else if (gt === 'architecture_review') {
        const canHarden =
          options.preferAdvancedGates &&
          evaluateGateOptionCompetency(gt, 'harden_arch', cur.academy, cur.skills).unlocked;
        chosen = canHarden ? 'harden_arch' : 'approve';
      } else if (gt === 'milestone_review') {
        const canRefactor =
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('refactor_code') &&
          evaluateGateOptionCompetency(gt, 'refactor_code', cur.academy, cur.skills).unlocked;
        chosen = canRefactor ? 'refactor_code' : 'approve';
        if (canRefactor) appliedAdvancedOnce.add('refactor_code');
      } else if (gt === 'qa_review') {
        if (options.acceptLimitations && proj.openDefects > 0) {
          chosen = 'accept_limitations';
        } else if (
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('deep_qa_audit') &&
          evaluateGateOptionCompetency(gt, 'deep_qa_audit', cur.academy, cur.skills).unlocked
        ) {
          chosen = 'deep_qa_audit';
          appliedAdvancedOnce.add('deep_qa_audit');
        } else if (proj.openDefects > 0) {
          chosen = 'request_fixes';
        } else {
          chosen = 'approve_qa';
        }
      } else if (gt === 'final_review') {
        const canFinalPolish =
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('final_polish') &&
          evaluateGateOptionCompetency(gt, 'final_polish', cur.academy, cur.skills).unlocked;
        chosen = canFinalPolish ? 'final_polish' : 'approve_final';
        if (canFinalPolish) appliedAdvancedOnce.add('final_polish');
      }

      const gateRes = submitProjectHumanGateAction(cur, projectId, chosen, now);
      if (gateRes.error) {
        throw new Error(`Gate ${gt} decision ${chosen} failed: ${gateRes.error}`);
      }
      cur = gateRes.state;
      now += 10_000;
      continue;
    }

    now += 60_000;
    const tick = tickGameSimulation(cur, now);
    cur = tick.state;
  }

  const stuck = (cur.studioProjects ?? []).find((p) => p.id === projectId);
  throw new Error(
    `Project ${projectId} did not finish within 700 ticks (state=${stuck?.state}, stage=${stuck?.currentStage}, pause=${stuck?.pauseReason})`
  );
}

function runMarketingAndComplete(
  state: GameState,
  productId: string,
  campaignId = 'mkt_social',
  startNowMs = BASE_NOW
): { state: GameState; endNowMs: number } {
  let now = getSafeNowMs(state, startNowMs) + 60_000;
  const started = startMarketingActivityAction(state, productId, campaignId, false, undefined, now);
  if (started.error) {
    throw new Error(`Marketing ${campaignId} failed: ${started.error}`);
  }
  let cur = started.state;
  for (let i = 0; i < 120; i += 1) {
    now += 60_000;
    cur = tickGameSimulation(cur, now).state;
    const active = (cur.activeMarketingCampaigns ?? []).some(
      (c) => c.productId === productId && c.status === 'running'
    );
    if (!active) break;
  }
  return { state: cur, endNowMs: now };
}

function advanceDays(state: GameState, days: number): GameState {
  let cur = state;
  for (let i = 0; i < days; i += 1) {
    const res = advanceDay(cur);
    cur = res.state;
  }
  return cur;
}

function makeDims(overrides: Partial<ExperienceDimensions>): ExperienceDimensions {
  return {
    easeOfUse: 4.1,
    userInterface: 4.1,
    navigation: 4.1,
    performance: 4.2,
    reliability: 4.2,
    featureUsefulness: 4.0,
    featureCompleteness: 4.0,
    accessibility: 4.0,
    contentQuality: 4.0,
    valueForMoney: 4.0,
    customerSupport: 4.0,
    expectationFit: 4.0,
    ...overrides,
  };
}

describe('Product Feedback & Iteration Loop — Full 32 Acceptance Criteria', () => {
  beforeEach(() => {
    setDemoEditionOverrideForTests(true);
  });

  afterEach(() => {
    setDemoEditionOverrideForTests(null);
  });

  // =========================================================================
  // INITIAL RELEASE (Criteria 1–4)
  // =========================================================================
  it('AC 1–4: Builds and releases basic Website & Mobile App with grounded quality and matching initial feedback', () => {
    const s0 = setupDemoFounderWithAiPlan();

    // Basic Website release (0 Academy lessons)
    const webLaunch = launchStudioProjectAction(
      s0,
      buildBasicProjectSetup(s0, {
        title: 'Starter Portfolio Web',
        category: 'website',
        scope: 'mvp',
        priority: 'balanced',
      }),
      BASE_NOW
    );
    expect(webLaunch.error).toBeUndefined();
    const webId = webLaunch.state.studioProjects![0].id;
    const webDone = driveProjectToCompletion(webLaunch.state, webId);
    const webProd = webDone.state.productRegistry!.find((p) => p.productId === webDone.productId)!;

    expect(webProd.version).toBe('v1.0.0');
    expect(webProd.category).toBe('website');
    expect(webProd.qualityScore).toBeGreaterThanOrEqual(45);
    expect(webProd.qualityScore).toBeLessThanOrEqual(79);
    expect(webProd.qualityBreakdown).toBeDefined();
    expect(webProd.versions).toHaveLength(1);
    // Day-0 release has 0 fabricated reviews until real users arrive
    expect(webProd.reviews).toHaveLength(0);

    // Basic Mobile App release in separate clean run
    const sMob = setupDemoFounderWithAiPlan();
    const mobLaunch = launchStudioProjectAction(
      sMob,
      buildBasicProjectSetup(sMob, {
        ideaId: 'idea_habit_tracker_mobile',
        title: 'Daily Habit Pocket',
        category: 'mobile_app',
        scope: 'mvp',
      }),
      BASE_NOW
    );
    expect(mobLaunch.error).toBeUndefined();
    const mobDone = driveProjectToCompletion(mobLaunch.state, mobLaunch.state.studioProjects![0].id);
    const mobProd = mobDone.state.productRegistry!.find((p) => p.productId === mobDone.productId)!;
    expect(mobProd.category).toBe('mobile_app');
    expect(mobProd.version).toBe('v1.0.0');

    // Run real marketing campaign to acquire genuine initial users + reviews
    const afterMkt = runMarketingAndComplete(
      webDone.state,
      webDone.productId,
      'mkt_social',
      webDone.endNowMs
    );
    const afterDays = advanceDays(afterMkt.state, 2);
    const prodWithUsers = afterDays.productRegistry!.find((p) => p.productId === webDone.productId)!;
    expect(prodWithUsers.activeUsers).toBeGreaterThan(0);

    const reviewed = applyUserCohortReviewsToProduct({
      product: prodWithUsers,
      cohortSize: 40,
      acquisitionSource: 'organic',
      simEpochMs: afterDays.gameClock.simEpochMs,
      seed: 101,
      locale: 'en-US',
      maxToGenerate: 8,
    });
    expect(reviewed.reviews.length).toBeGreaterThanOrEqual(4);
    const summary = summarizeProductReviews(reviewed.reviews, reviewed.experienceDimensions);
    expect(summary.rawAverageRating).not.toBeNull();
    // Basic V1.0 without lessons should NOT get fake 5.0★ reviews
    expect(summary.rawAverageRating!).toBeLessThan(4.6);

    const diag = diagnoseProductIteration({
      product: reviewed,
      academy: afterDays.academy,
      skills: afterDays.skills,
    });
    expect(diag.needsImprovementEn.length).toBeGreaterThan(0);
    expect(diag.priorities.length).toBeGreaterThanOrEqual(3);
  });

  // =========================================================================
  // FEEDBACK SYSTEM (Criteria 5–8)
  // =========================================================================
  it('AC 5–8: Distinct weaknesses produce distinct feedback, strengths are recognized, marketing does not erase defects, and feedback persists on save/load', () => {
    const s0 = setupDemoFounderWithAiPlan();
    const launch = launchStudioProjectAction(s0, buildBasicProjectSetup(s0), BASE_NOW);
    const done = driveProjectToCompletion(launch.state, launch.state.studioProjects![0].id);
    const baseProd = done.state.productRegistry!.find((p) => p.productId === done.productId)!;
    const withActiveUsers = {
      ...baseProd,
      activeUsers: 120,
      businessMetrics: { ...baseProd.businessMetrics!, activeUsers: 120 },
    };

    // Case A: Weak UI/UX, strong reliability & performance
    const weakUiProd = applyUserCohortReviewsToProduct({
      product: {
        ...withActiveUsers,
        qualityScore: 66,
        knownIssues: [],
        experienceDimensions: makeDims({
          easeOfUse: 1.9,
          userInterface: 1.8,
          navigation: 2.0,
          reliability: 4.6,
          performance: 4.5,
        }),
      },
      cohortSize: 50,
      acquisitionSource: 'organic',
      simEpochMs: BASE_NOW + 100_000,
      seed: 202,
      locale: 'en-US',
      maxToGenerate: 10,
    });
    const weakUiSummary = summarizeProductReviews(weakUiProd.reviews, weakUiProd.experienceDimensions);
    expect(weakUiProd.reviews.length).toBeGreaterThanOrEqual(4);
    expect(
      weakUiSummary.recurringComplaints.some(
        (c) =>
          c.suggestedCategory === 'ui_ux' ||
          c.topic === 'mobile_navigation' ||
          c.topic === 'onboarding_clarity'
      )
    ).toBe(true);

    // Case B: Unresolved bugs / weak reliability, strong UI/UX
    const buggyProd = applyUserCohortReviewsToProduct({
      product: {
        ...withActiveUsers,
        qualityScore: 62,
        knownIssues: [
          { id: 'bug_1', title: 'Checkout crash', severity: 'major', stageFound: 'qa', resolved: false },
          { id: 'bug_2', title: 'Session drop', severity: 'major', stageFound: 'qa', resolved: false },
        ],
        experienceDimensions: makeDims({
          easeOfUse: 4.5,
          userInterface: 4.5,
          navigation: 4.5,
          reliability: 1.7,
          performance: 4.4,
        }),
      },
      cohortSize: 50,
      acquisitionSource: 'organic',
      simEpochMs: BASE_NOW + 200_000,
      seed: 303,
      locale: 'en-US',
      maxToGenerate: 10,
    });
    const buggySummary = summarizeProductReviews(buggyProd.reviews, buggyProd.experienceDimensions);
    expect(buggyProd.reviews.length).toBeGreaterThanOrEqual(4);
    expect(buggySummary.recurringComplaints.some((c) => c.topic === 'bugs_reliability')).toBe(true);
    // Distinct primary complaint topics!
    expect(weakUiSummary.recurringComplaints[0]?.topic).not.toBe(
      buggySummary.recurringComplaints[0]?.topic
    );

    // AC 6: Strengths are recognized in diagnosis
    const uiDiag = diagnoseProductIteration({
      product: weakUiProd,
      academy: done.state.academy,
      skills: done.state.skills,
    });
    expect(uiDiag.workingWellEn.length).toBeGreaterThan(0);

    // AC 7: Marketing does NOT erase quality weaknesses or boost retention on buggy products
    const retentionBeforeMarketing = buggyProd.businessMetrics!.retentionRate;
    const afterMkt = applyMarketingCampaignToProduct({
      metrics: buggyProd.businessMetrics!,
      campaign: { ...MARKETING_CAMPAIGNS[1], retentionModifier: 0.06 },
      qualityScore: buggyProd.qualityScore,
      knownIssuesCount: 2,
      skills: done.state.skills,
      reputation: done.state.reputation,
      aiAssisted: false,
      seed: 404,
      publicUserRating: buggyProd.publicUserRating,
    });
    expect(afterMkt.nextMetrics.retentionRate).toBeLessThanOrEqual(retentionBeforeMarketing);
    expect(buggyProd.knownIssues.filter((i) => !i.resolved).length).toBe(2);

    // AC 8: Feedback & version snapshots persist cleanly across JSON save/load
    const serialized = JSON.stringify(weakUiProd);
    const reloaded = normalizeProductRecord(JSON.parse(serialized));
    expect(reloaded.reviews.length).toBe(weakUiProd.reviews.length);
    expect(reloaded.publicUserRating).toBe(weakUiProd.publicUserRating);
    expect(reloaded.experienceDimensions?.userInterface).toBeCloseTo(
      weakUiProd.experienceDimensions!.userInterface,
      1
    );
  });

  // =========================================================================
  // ACADEMY CONNECTION (Criteria 9–13)
  // =========================================================================
  it('AC 9–13: Complaints link to Demo Academy lessons, relevant lessons unlock improvements, unrelated lessons do not, basic dev stays open', () => {
    const s0 = setupDemoFounderWithAiPlan();
    const launch = launchStudioProjectAction(s0, buildBasicProjectSetup(s0), BASE_NOW);
    const done = driveProjectToCompletion(launch.state, launch.state.studioProjects![0].id);
    const prod = done.state.productRegistry!.find((p) => p.productId === done.productId)!;

    // AC 9: Every canonical complaint topic maps to an allowed Demo Academy lesson
    const topics = [
      'mobile_navigation',
      'onboarding_clarity',
      'bugs_reliability',
      'slow_performance',
      'pricing_value',
      'missing_features',
      'accessibility_contrast',
      'content_clarity',
    ] as const;
    for (const topic of topics) {
      const link = mapComplaintToAcademyLesson(topic, done.state.academy, done.state.skills);
      expect(isDemoLessonAllowed(link.lessonId)).toBe(true);
      expect(link.acquired).toBe(false);
    }

    // AC 11: Completing an UNRELATED lesson (Business Foundations) does NOT unlock UI/UX upgrade!
    const withBizOnly = completeLessons(done.state, ['lesson_biz_m1_foundations']);
    const uiEligBizOnly = evaluateProductUpgradeEligibility(withBizOnly, prod.productId, {
      improvementCategories: ['ui_ux'],
      scope: 'mvp',
    });
    expect(uiEligBizOnly.eligible).toBe(false);
    expect(uiEligBizOnly.issues.some((i) => i.code === 'academy_prerequisite_incomplete')).toBe(true);

    // AC 10: Completing the RELEVANT lesson (Design Foundations) unlocks UI/UX upgrade!
    const withDesign = completeLessons(withBizOnly, ['lesson_design_m1_foundations']);
    const uiEligDesign = evaluateProductUpgradeEligibility(withDesign, prod.productId, {
      improvementCategories: ['ui_ux'],
      scope: 'mvp',
    });
    expect(uiEligDesign.issues.some((i) => i.code === 'academy_prerequisite_incomplete')).toBe(false);
    expect(uiEligDesign.eligible).toBe(true);

    // AC 12 & 13: Product diagnosis preserves productId context & basic bug-fix path remains unlocked with 0 lessons
    const diagZero = diagnoseProductIteration({
      product: {
        ...prod,
        knownIssues: [{ id: 'd1', title: 'Form crash', severity: 'major', stageFound: 'qa', resolved: false }],
      },
      academy: done.state.academy,
      skills: done.state.skills,
    });
    expect(diagZero.productId).toBe(prod.productId);
    const bugPriority = diagZero.priorities.find((p) => p.category === 'bug_fixes');
    expect(bugPriority?.unlocked).toBe(true);
  });

  // =========================================================================
  // PRODUCT IMPROVEMENT & BUSINESS IMPACT (Criteria 14–24)
  // =========================================================================
  it('AC 14–24: Real Agent update pipeline, QA gate enforcement, V1.0->V1.1->V2.0 progression, before/after comparison, business impact & ledger integrity', () => {
    const s0 = setupDemoFounderWithAiPlan('google_pro');

    // Build & launch V1.0 basic website (0 lessons)
    const launchV1 = launchStudioProjectAction(
      s0,
      buildBasicProjectSetup(s0, {
        title: 'FocusFlow Web',
        category: 'website',
        scope: 'mvp',
        monetizationModel: 'subscription',
      }),
      BASE_NOW
    );
    expect(launchV1.error).toBeUndefined();
    const v1Done = driveProjectToCompletion(launchV1.state, launchV1.state.studioProjects![0].id);

    // Run real marketing & simulate days so V1.0 has genuine users, revenue, and reviews
    const mktRes = runMarketingAndComplete(
      v1Done.state,
      v1Done.productId,
      'mkt_social',
      v1Done.endNowMs
    );
    let stateAfterV1 = advanceDays(mktRes.state, 2);

    const v1ProdBeforeUpgrade = applyUserCohortReviewsToProduct({
      product: stateAfterV1.productRegistry!.find((p) => p.productId === v1Done.productId)!,
      cohortSize: 40,
      acquisitionSource: 'organic',
      simEpochMs: stateAfterV1.gameClock.simEpochMs,
      seed: 505,
      locale: 'en-US',
      maxToGenerate: 8,
    });
    stateAfterV1 = {
      ...stateAfterV1,
      productRegistry: stateAfterV1.productRegistry!.map((p) =>
        p.productId === v1Done.productId ? v1ProdBeforeUpgrade : p
      ),
    };
    const v1Quality = v1ProdBeforeUpgrade.qualityScore;
    const v1Rating = v1ProdBeforeUpgrade.publicUserRating ?? 0;
    const v1Retention = v1ProdBeforeUpgrade.businessMetrics!.retentionRate;

    // AC 17: Failed QA blocks publication and does NOT increment version
    const fakeFailedProject = {
      ...stateAfterV1.studioProjects![0],
      id: 'proj_failed_qa_test',
      targetProductId: v1Done.productId,
      state: 'completed' as const,
      qaStatus: 'failed' as const,
      defects: [{ id: 'crit_1', title: 'Fatal crash', severity: 'critical' as const, stageFound: 'qa' as const, resolved: false }],
    };
    const failedReg = registerDeliveredProductFromProject({
      registry: stateAfterV1.productRegistry!,
      project: fakeFailedProject,
      ledger: stateAfterV1.aiCore.ledger,
      deliveredAtSimMs: stateAfterV1.gameClock.simEpochMs,
      skills: stateAfterV1.skills,
    });
    expect(failedReg.ok).toBe(false);
    expect(failedReg.error).toBe('qa_failed_blocking_delivery');
    expect(
      failedReg.nextRegistry.find((p) => p.productId === v1Done.productId)!.version
    ).toBe('v1.0.0');

    // Learn relevant Design + Technical + Product + AI lessons in Academy
    const learnedState = completeLessons(stateAfterV1, [
      'lesson_design_m1_foundations',
      'lesson_ui_hierarchy',
      'lesson_tech_m1_programming',
      'lesson_tech_m2_web',
      'lesson_prod_m1_thinking',
      'lesson_prod_m2_research',
      'lesson_ai_l1_foundations',
      'lesson_ai_l2_models',
    ]);

    // AC 14–16, 18–20: Launch real V1.1 UI/UX + Performance update through Agent pipeline
    const v11Now = getSafeNowMs(learnedState, mktRes.endNowMs) + 120_000;
    const upgradeV11 = startProductVersionProjectAction(
      learnedState,
      v1Done.productId,
      {
        improvementCategories: ['ui_ux', 'performance'],
        improvementDescription: 'Redesign navigation hierarchy and optimize bundle speed',
        scope: 'standard',
        qualityTarget: 92,
        newFeaturesToAdd: ['Guided Onboarding Flow'],
      },
      v11Now
    );
    expect(upgradeV11.error).toBeUndefined();
    const v11ProjectId = upgradeV11.state.studioProjects![0].id;
    const v11Done = driveProjectToCompletion(upgradeV11.state, v11ProjectId, {
      preferAdvancedGates: true,
      startNowMs: v11Now,
    });

    // Real tokens & AI cost consumed
    expect(v11Done.tokensUsed).toBeGreaterThan(0);
    expect(v11Done.costUsd).toBeGreaterThan(0);

    const v11Prod = v11Done.state.productRegistry!.find((p) => p.productId === v1Done.productId)!;
    expect(v11Prod.version).toBe('v1.1.0');
    expect(v11Prod.versions).toHaveLength(2);
    expect(v11Prod.qualityScore).toBeGreaterThan(v1Quality);
    expect(v11Prod.versions[1].preUpgradeSnapshot?.qualityScore).toBe(v1Quality);

    // Generate V1.1 user reviews and verify rating & effective version rating lift
    const v11Reviewed = applyUserCohortReviewsToProduct({
      product: v11Prod,
      cohortSize: 44,
      acquisitionSource: 'organic',
      simEpochMs: v11Done.state.gameClock.simEpochMs,
      seed: 606,
      locale: 'en-US',
      maxToGenerate: 8,
    });
    const effRating = getEffectiveVersionReviewRating(v11Reviewed);
    expect(effRating.activeVersionRating).not.toBeNull();
    expect(effRating.activeVersionRating!).toBeGreaterThan(v1Rating);

    // AC 19: Before vs After comparison reflects real deltas and survives save/load
    const cmp = buildVersionReleaseComparison(
      v11Reviewed,
      v11Done.state.academy,
      v11Done.state.skills
    );
    expect(cmp).not.toBeNull();
    expect(cmp!.previousVersion).toBe('v1.0.0');
    expect(cmp!.currentVersion).toBe('v1.1.0');
    expect(cmp!.overallQuality.delta).toBeGreaterThan(0);
    expect(cmp!.developmentCostUsd).toBeGreaterThan(0);
    expect(cmp!.tokensUsed).toBeGreaterThan(0);
    expect(cmp!.improvedItemsEn.length).toBeGreaterThan(0);

    // Reload round-trip preserves comparison & versions
    const reloadedV11 = normalizeProductRecord(JSON.parse(JSON.stringify(v11Reviewed)));
    const reloadedCmp = buildVersionReleaseComparison(
      reloadedV11,
      v11Done.state.academy,
      v11Done.state.skills
    );
    expect(reloadedCmp?.overallQuality.delta).toBe(cmp!.overallQuality.delta);
    expect(reloadedV11.versions).toHaveLength(2);

    // AC 21–24: Run days after V1.1 and verify retention/revenue response & zero duplicate ledger entries
    const stateWithV11Reviews: GameState = {
      ...v11Done.state,
      productRegistry: v11Done.state.productRegistry!.map((p) =>
        p.productId === v1Done.productId ? v11Reviewed : p
      ),
    };
    const afterV11Days = advanceDays(stateWithV11Reviews, 3);
    const v11PostDays = afterV11Days.productRegistry!.find((p) => p.productId === v1Done.productId)!;
    expect(v11PostDays.businessMetrics!.retentionRate).toBeGreaterThanOrEqual(v1Retention);

    // Ledger idempotency check (no duplicate eventKeys)
    const txEventKeys = (afterV11Days.financialLedger?.transactions ?? [])
      .map((t) => t.eventKey)
      .filter(Boolean);
    expect(new Set(txEventKeys).size).toBe(txEventKeys.length);

    // Major V2.0 upgrade also works and does NOT consume a 2nd new-product slot
    const v20Now = getSafeNowMs(afterV11Days, v11Done.endNowMs) + 120_000;
    const upgradeV20 = startProductVersionProjectAction(
      afterV11Days,
      v1Done.productId,
      {
        improvementCategories: ['new_features', 'security_reliability'],
        improvementDescription: 'Major V2.0 workspace automation and reliability overhaul',
        scope: 'ambitious',
        qualityTarget: 96,
        newFeaturesToAdd: ['Team Sync', 'Smart Analytics'],
      },
      v20Now
    );
    expect(upgradeV20.error).toBeUndefined();
    const v20Done = driveProjectToCompletion(upgradeV20.state, upgradeV20.state.studioProjects![0].id, {
      preferAdvancedGates: true,
      startNowMs: v20Now,
    });
    const v20Prod = v20Done.state.productRegistry!.find((p) => p.productId === v1Done.productId)!;
    expect(v20Prod.version).toBe('v2.0.0');
    expect(v20Prod.versions).toHaveLength(3);
    expect(v20Done.state.demoState?.launchedProductIds.length).toBe(1);
    expect(v20Done.state.demoState?.demoCompleted).toBe(false);

    // Log genuine observed simulation metrics for validation report
    console.info(
      '[ITERATION_METRICS]',
      JSON.stringify({
        v1Quality,
        v1Rating,
        v1RetentionPct: Math.round(v1Retention * 100),
        v11Quality: v11Prod.qualityScore,
        v11QualityDelta: cmp!.overallQuality.delta,
        v11ActiveRating: effRating.activeVersionRating,
        v11EffectiveRating: effRating.rating,
        v11RetentionPct: Math.round(v11PostDays.businessMetrics!.retentionRate * 100),
        v11TokensUsed: v11Done.tokensUsed,
        v11CostUsd: v11Done.costUsd,
        v20Quality: v20Prod.qualityScore,
        v20TokensUsed: v20Done.tokensUsed,
        v20CostUsd: v20Done.costUsd,
        demoLaunchedCountAfterV20: v20Done.state.demoState?.launchedProductIds.length,
      })
    );
  });

  // =========================================================================
  // ANTI-EXPLOIT & DEMO COMPLETION (Criteria 25–32)
  // =========================================================================
  it('AC 25–32: Blocks redundant empty upgrade farming, preserves 2-product Demo cap across updates, triggers completion on Product 2, and blocks 3rd product & save exploits', () => {
    const s0 = setupDemoFounderWithAiPlan();
    const learned = completeLessons(s0, ['lesson_design_m1_foundations']);

    // Product 1 V1.0
    const p1Launch = launchStudioProjectAction(
      learned,
      buildBasicProjectSetup(learned, { title: 'Product One Web', category: 'website' }),
      BASE_NOW
    );
    const p1Done = driveProjectToCompletion(p1Launch.state, p1Launch.state.studioProjects![0].id);
    expect(p1Done.state.demoState?.launchedProductIds).toHaveLength(1);
    expect(p1Done.state.demoState?.demoCompleted).toBe(false);

    // Product 1 V1.0.1 UI/UX MVP patch upgrade
    const u1Now = getSafeNowMs(p1Done.state, p1Done.endNowMs) + 120_000;
    const u1 = startProductVersionProjectAction(
      p1Done.state,
      p1Done.productId,
      {
        improvementCategories: ['ui_ux'],
        improvementDescription: 'Clean UI spacing and navigation pass',
        scope: 'mvp',
      },
      u1Now
    );
    expect(u1.error).toBeUndefined();
    const u1Done = driveProjectToCompletion(u1.state, u1.state.studioProjects![0].id, {
      startNowMs: u1Now,
    });
    const prodAfterU1 = u1Done.state.productRegistry!.find((p) => p.productId === p1Done.productId)!;
    expect(prodAfterU1.version).toBe('v1.0.1');
    // AC 26 & 30: Update did NOT consume a 2nd new-product slot
    expect(u1Done.state.demoState?.launchedProductIds).toHaveLength(1);
    expect(u1Done.state.demoState?.demoCompleted).toBe(false);

    // AC 25: Repeated identical empty upgrade (same ui_ux mvp scope, 0 open bugs, 0 new features, 0 new lessons) is BLOCKED!
    const guard = evaluateRedundantUpgradeGuard({
      product: { ...prodAfterU1, knownIssues: [] },
      improvementCategories: ['ui_ux'],
      scope: 'mvp',
      academy: u1Done.state.academy,
      skills: u1Done.state.skills,
    });
    expect(guard.redundant).toBe(true);

    const stateCleanBugs: GameState = {
      ...u1Done.state,
      productRegistry: u1Done.state.productRegistry!.map((p) =>
        p.productId === p1Done.productId ? { ...p, knownIssues: [] } : p
      ),
    };
    const repeatAttempt = startProductVersionProjectAction(
      stateCleanBugs,
      p1Done.productId,
      {
        improvementCategories: ['ui_ux'],
        scope: 'mvp',
      },
      getSafeNowMs(stateCleanBugs, u1Done.endNowMs) + 120_000
    );
    expect(repeatAttempt.errorCode).toBe('redundant_upgrade_no_change');
    expect(repeatAttempt.error).toBeTruthy();
    expect(repeatAttempt.state.money).toBe(stateCleanBugs.money);

    // AC 28: Idempotent delivery & save/load cannot duplicate products or versions
    const latestProject = u1Done.state.studioProjects![0];
    const dupReg = registerDeliveredProductFromProject({
      registry: u1Done.state.productRegistry!,
      project: latestProject,
      ledger: u1Done.state.aiCore.ledger,
      deliveredAtSimMs: u1Done.state.gameClock.simEpochMs,
      skills: u1Done.state.skills,
    });
    expect(dupReg.nextRegistry).toHaveLength(1);
    expect(dupReg.nextRegistry[0].versions).toHaveLength(2);

    // AC 31: Product 2 V1.0 triggers Demo completion (2/2 products)
    const p2Now = getSafeNowMs(u1Done.state, u1Done.endNowMs) + 180_000;
    const p2Launch = launchStudioProjectAction(
      u1Done.state,
      buildBasicProjectSetup(u1Done.state, {
        ideaId: 'idea_habit_tracker_mobile',
        title: 'Product Two Mobile',
        category: 'mobile_app',
      }),
      p2Now
    );
    expect(p2Launch.error).toBeUndefined();
    const p2Done = driveProjectToCompletion(p2Launch.state, p2Launch.state.studioProjects![0].id, {
      startNowMs: p2Now,
    });
    expect(p2Done.state.demoState?.launchedProductIds).toHaveLength(DEMO_MAX_LAUNCHED_PRODUCTS);
    expect(p2Done.state.demoState?.demoCompleted).toBe(true);

    // AC 27 & 32: 3rd new product AND post-completion bypass are strictly blocked, even after reload
    const reloadedDemo = normalizeDemoStateOnLoad(
      p2Done.state.demoState,
      p2Done.state.productRegistry
    );
    expect(reloadedDemo.demoCompleted).toBe(true);
    expect(reloadedDemo.launchedProductIds).toHaveLength(2);

    const p3Attempt = launchStudioProjectAction(
      p2Done.state,
      buildBasicProjectSetup(p2Done.state, { title: 'Third Blocked App', category: 'website' }),
      getSafeNowMs(p2Done.state, p2Done.endNowMs) + 120_000
    );
    expect(p3Attempt.error).toBeDefined();

    const postCompleteUpgradeAttempt = startProductVersionProjectAction(
      p2Done.state,
      p1Done.productId,
      {
        improvementCategories: ['bug_fixes'],
        scope: 'mvp',
      },
      getSafeNowMs(p2Done.state, p2Done.endNowMs) + 180_000
    );
    expect(postCompleteUpgradeAttempt.errorCode).toBe('demo_completed');
    expect(postCompleteUpgradeAttempt.error).toBeTruthy();
  });

  // =========================================================================
  // 15-LOCALE COVERAGE CHECK
  // =========================================================================
  it('Provides clean, non-empty iteration UI labels across all 15 supported locales with zero real-world AI brand leaks', () => {
    const forbiddenBrands = /\b(OpenAI|Anthropic|Claude|ChatGPT|GPT-4|GPT-5|Gemini|DeepSeek|Cursor|Copilot)\b/i;
    for (const loc of SUPPORTED_LOCALES) {
      const copy = getCompetencyUiCopy(loc);
      expect(copy.workingWell.trim().length).toBeGreaterThan(0);
      expect(copy.needsImprovement.trim().length).toBeGreaterThan(0);
      expect(copy.improvementPriorities.trim().length).toBeGreaterThan(0);
      expect(copy.beforeAfterTitle.trim().length).toBeGreaterThan(0);
      expect(copy.recommendedLesson.trim().length).toBeGreaterThan(0);
      expect(copy.versionHistorySubtitle.trim().length).toBeGreaterThan(0);
      for (const val of Object.values(copy)) {
        expect(forbiddenBrands.test(val)).toBe(false);
      }
    }
  });
});
