import { describe, expect, it } from 'vitest';
import {
  buildTenStagePipeline,
  computeHonestProjectCompletionPct,
  estimateRemainingSimHours,
} from '../../../components/ProjectDevWorkspace';
import {
  getAccountQuotaStatus,
  getActiveSubscriptions,
  getEffectiveQuotaClockMs,
} from '../../ai';
import {
  applyUserCohortReviewsToProduct,
  backfillProductsFromCompletedProjects,
  buildInitialExperienceDimensions,
  summarizeProductReviews,
} from '../../products';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  advanceDay,
  buyProviderSubscriptionAction,
  createInitialState,
  fastForwardGameSimulation,
  getMarketingCapacitySummary,
  launchStudioProjectAction,
  rollbackProductVersionAction,
  setGameClockSpeed,
  startMarketingActivityAction,
  startProductVersionProjectAction,
  submitProjectHumanGateAction,
  tickGameSimulation,
  toggleGamePause,
  waitProjectForQuotaResetAction,
} from '../../../engine/simulation';
import type { GameState } from '../../../types/game';
import { STUDIO_IDEA_CATALOG } from '../ideaCatalog';
import {
  computeUpgradeEstimatePreview,
  computeUpgradeWorkflowStages,
  type ProjectSetupConfig,
  type StudioProject,
} from '../projectOrchestrator';
import { computeProjectUsageBreakdown } from '../tokenEconomy';

function makeFundedEnv(planId = 'openai_pro', t0 = Date.UTC(2026, 5, 1, 9, 0, 0)) {
  const base = { ...createInitialState(t0, 'en'), money: 80_000 };
  const bought = buyProviderSubscriptionAction(base, planId, undefined, t0);
  expect(bought.error).toBeUndefined();
  const sub = getActiveSubscriptions(bought.state.aiCore)[0];
  return {
    state: bought.state,
    subId: sub.id,
    accountId: sub.accountId,
    providerId: sub.providerId,
    t0,
  };
}

function buildConfig(
  state: GameState,
  subId: string,
  accountId: string,
  providerId: string,
  overrides: Partial<ProjectSetupConfig> = {}
): ProjectSetupConfig {
  const idea = STUDIO_IDEA_CATALOG[0];
  const sub = state.aiCore.subscriptions?.[subId];
  return {
    ideaId: idea.id,
    title: idea.title,
    category: idea.category,
    vision: idea.concept,
    targetAudience: idea.targetAudience,
    mainProblem: idea.mainProblem,
    coreFeatures: idea.defaultFeatures,
    visualDirection: idea.designDirections[0]?.label ?? 'Clean Studio',
    priority: 'balanced',
    scope: 'mvp',
    monetizationModel: 'subscription',
    qualityTarget: 82,
    deadlineDays: 7,
    budgetUsd: 150,
    providerId,
    accountId,
    subscriptionInstanceId: subId,
    mainModelId: sub?.selectedModelId ?? 'openai/gpt-5',
    useRouterPolicy: true,
    autonomyMode: 'autonomous',
    teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa', 'reviewer'],
    ...overrides,
  };
}

function completeProjectViaClock(
  initialState: GameState,
  projectId: string,
  baseNow: number
): GameState {
  let state = initialState;
  for (let g = 0; g < 180; g += 1) {
    const proj = state.studioProjects.find((p) => p.id === projectId);
    if (!proj) throw new Error(`Missing project ${projectId}`);
    if (proj.state === 'completed') break;

    if (proj.activeGate) {
      const optId =
        proj.activeGate.options.find(
          (o) => o.id === 'approve_final' || o.id === 'approve' || o.id === 'accept'
        )?.id ?? proj.activeGate.options[0].id;
      const gRes = submitProjectHumanGateAction(state, projectId, optId, baseNow + g * 1000);
      expect(gRes.error).toBeUndefined();
      state = gRes.state;
      continue;
    }

    if (proj.pauseInfo) {
      if (!proj.pauseInfo.waitingForReset) {
        state = waitProjectForQuotaResetAction(state, projectId, baseNow + g * 1000).state;
      }
      const waitMin =
        proj.pauseInfo.resetAt && proj.pauseInfo.resetAt > state.gameClock.simEpochMs
          ? Math.min(10_500, Math.ceil((proj.pauseInfo.resetAt - state.gameClock.simEpochMs) / 60_000) + 5)
          : 310;
      state = fastForwardGameSimulation(state, waitMin, baseNow + g * 1000).state;
      continue;
    }

    state = fastForwardGameSimulation(state, 90, baseNow + g * 1000).state;
  }
  return state;
}

describe('Phase 8 Acceptance — Dashboard, Token Streaming, Versioned Upgrades, Parallel Marketing & Real User Reviews', () => {
  it('Phase 8.A: 10-stage pipeline stepper reflects accurate distinct stage statuses and honest overall completion', () => {
    const env = makeFundedEnv('openai_pro');
    const launched = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, {
        scope: 'mvp',
        autonomyMode: 'balanced',
      }),
      env.t0 + 200
    );
    expect(launched.error).toBeUndefined();
    const projId = launched.state.studioProjects[0].id;
    let state = launched.state;

    // 1) Initial planning stage: 10 ordered stages, early honest completion < 30%
    const initialProj = state.studioProjects[0];
    const initialTasks = state.gameClock.scheduledActivities.filter(
      (a) => a.status === 'in_progress' && a.payload?.studioProjectId === projId
    );
    const p1 = buildTenStagePipeline(initialProj);
    expect(p1).toHaveLength(10);
    expect(p1.map((s) => s.id)).toEqual([
      'requirements',
      'research',
      'design',
      'architecture',
      'implementation',
      'testing',
      'bug_fixing',
      'review',
      'acceptance',
      'delivery',
    ]);
    expect(p1[0].status).toBe('in_progress');
    expect(p1[9].status).toBe('not_started');
    expect(computeHonestProjectCompletionPct(initialProj, initialTasks)).toBeLessThan(30);
    expect(estimateRemainingSimHours(initialProj, initialTasks, state.gameClock.simEpochMs)).toBeGreaterThan(0);

    // 2) Advance and verify waiting_for_approval, blocked, failed, and skipped node statuses
    state = fastForwardGameSimulation(state, 180, env.t0 + 1000).state;
    const midProj = state.studioProjects.find((p) => p.id === projId)!;
    const syntheticGateProj: StudioProject = {
      ...midProj,
      state: 'final_review',
      activeGate: {
        gateType: 'final_review',
        title: 'Final Acceptance',
        summary: 'Approve delivery',
        options: [
          { id: 'approve_final', label: 'Accept', impactSummary: 'Deliver' },
        ],
      },
    };
    const gateNodes = buildTenStagePipeline(syntheticGateProj);
    expect(gateNodes.find((n) => n.id === 'acceptance')?.status).toBe('waiting_approval');
    expect(gateNodes.find((n) => n.id === 'bug_fixing')?.status).toBe('skipped');

    const blockedProj: StudioProject = {
      ...midProj,
      state: 'waiting_for_resources',
      pauseInfo: {
        reason: 'quota_exhausted',
        message: 'Exhausted',
        providerId: midProj.providerId,
        accountId: midProj.accountId,
        subscriptionInstanceId: midProj.subscriptionInstanceId,
        modelId: midProj.mainModelId,
        quotaUsed: 100,
        quotaTotal: 100,
        quotaRemaining: 0,
        resetAt: state.gameClock.simEpochMs + 3_600_000,
        quotaWindowType: 'five_hour',
        pausedAtSimMs: state.gameClock.simEpochMs,
        checkpointStage: 'implementation',
        checkpointTaskName: 'Core Build',
        checkpointAgentRole: 'coder',
        checkpointDurationSimMinutes: 40,
        waitingForReset: true,
      },
    };
    expect(
      buildTenStagePipeline(blockedProj).find((n) => n.id === 'implementation')?.status
    ).toBe('blocked');

    const failedProj: StudioProject = { ...midProj, state: 'failed' };
    expect(buildTenStagePipeline(failedProj).some((n) => n.status === 'failed')).toBe(true);

    // 3) Completed project hits 100% and null remaining hours
    const doneState = completeProjectViaClock(state, projId, env.t0 + 2000);
    const doneProj = doneState.studioProjects.find((p) => p.id === projId)!;
    expect(doneProj.state).toBe('completed');
    expect(computeHonestProjectCompletionPct(doneProj, [])).toBe(100);
    expect(estimateRemainingSimHours(doneProj, [], doneState.gameClock.simEpochMs)).toBeNull();
    expect(buildTenStagePipeline(doneProj).every((n) => n.status === 'completed' || n.status === 'skipped')).toBe(true);
  });

  it('Phase 8.B: Progressive token streaming drops unconsumed quota smoothly across ticks, pauses with GameClock, avoids double counting & preserves across save/load', () => {
    const env = makeFundedEnv('openai_pro');
    const launched = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, { scope: 'mvp' }),
      env.t0 + 200
    );
    expect(launched.error).toBeUndefined();
    const projId = launched.state.studioProjects[0].id;
    let state = setGameClockSpeed(launched.state, 1, env.t0 + 200);

    // Unpause GameClock before ticking real-time 1x deltas
    if (state.gameClock.paused) {
      state = toggleGamePause(state, env.t0 + 200);
    }

    const qStart = getAccountQuotaStatus(
      state.aiCore,
      env.accountId,
      getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs)
    )!;
    expect(qStart.fiveHour.quotaUsed).toBe(0);
    expect(qStart.fiveHour.quotaUnconsumed).toBe(qStart.fiveHour.quotaTotal);

    // Advance 4 small steps across GameClock during active stage execution
    const tokenSnapshots: number[] = [];
    const unconsumedSnapshots: number[] = [];
    const reservedSnapshots: number[] = [];
    let tickClock = env.t0 + 200;
    for (let step = 1; step <= 4; step += 1) {
      tickClock += 12_000;
      state = tickGameSimulation(state, tickClock).state;
      const p = state.studioProjects.find((x) => x.id === projId)!;
      const q = getAccountQuotaStatus(
        state.aiCore,
        env.accountId,
        getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs)
      )!;
      tokenSnapshots.push(p.totalTokensUsed);
      unconsumedSnapshots.push(q.fiveHour.quotaUnconsumed);
      reservedSnapshots.push(q.fiveHour.quotaReserved);
    }

    expect(tokenSnapshots[0]).toBeGreaterThan(0);
    expect(tokenSnapshots[1]).toBeGreaterThan(tokenSnapshots[0]);
    expect(tokenSnapshots[0]).toBeLessThan(tokenSnapshots[3]);
    expect(unconsumedSnapshots[0]).toBeLessThan(qStart.fiveHour.quotaTotal);
    expect(unconsumedSnapshots[1]).toBeLessThan(unconsumedSnapshots[0]);
    expect(reservedSnapshots.some((r) => r >= 0)).toBe(true);

    // Pause GameClock -> ticking simulation MUST NOT advance tokens
    state = toggleGamePause(state, tickClock + 100);
    expect(state.gameClock.paused).toBe(true);
    const pausedTok = state.studioProjects.find((x) => x.id === projId)!.totalTokensUsed;
    state = tickGameSimulation(state, tickClock + 30_000).state;
    expect(state.studioProjects.find((x) => x.id === projId)!.totalTokensUsed).toBe(pausedTok);

    // Save mid-stream and reload -> already consumed tokens stay preserved without revert/double-charge
    const savedMid = JSON.stringify(state);
    const reloadedMid = parseAndApplyOffline(savedMid, tickClock + 35_000).state;
    expect(reloadedMid.studioProjects.find((x) => x.id === projId)!.totalTokensUsed).toBe(pausedTok);

    // Unpause & complete through multi-agent implementation -> final ledger strictly equals totalTokensUsed with zero leaked reservations
    const resumed = toggleGamePause(reloadedMid, tickClock + 36_000);
    const doneState = completeProjectViaClock(resumed, projId, tickClock + 40_000);
    const doneProj = doneState.studioProjects.find((x) => x.id === projId)!;
    const breakdown = computeProjectUsageBreakdown(doneProj.requestIds, doneState.aiCore.ledger);
    expect(doneProj.state).toBe('completed');
    expect(breakdown.totalTokens).toBe(doneProj.totalTokensUsed);

    const qEnd = getAccountQuotaStatus(
      doneState.aiCore,
      env.accountId,
      getEffectiveQuotaClockMs(doneState.aiCore, doneState.gameClock.simEpochMs)
    )!;
    expect(qEnd.fiveHour.quotaReserved).toBe(0);
    expect(qEnd.activeConcurrency).toBe(0);
  });

  it('Phase 8.C: Versioned upgrades create targeted workflows, preserve one canonical product card, increment versions, support rollback & idempotent reload', () => {
    const env = makeFundedEnv('openai_pro');
    const v1Launch = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, { scope: 'mvp' }),
      env.t0 + 100
    );
    const v1ProjId = v1Launch.state.studioProjects[0].id;
    let state = completeProjectViaClock(v1Launch.state, v1ProjId, env.t0 + 500);
    expect(state.productRegistry).toHaveLength(1);
    const v1Prod = state.productRegistry[0];
    expect(v1Prod.version).toBe('v1.0.0');

    // Targeted UI/UX + Performance upgrade skips unrelated greenfield research & requirements gate
    const scopedStages = computeUpgradeWorkflowStages(['ui_ux', 'performance'], 'mvp');
    expect(scopedStages).toContain('design');
    expect(scopedStages).toContain('implementation');
    expect(scopedStages).toContain('qa');
    expect(scopedStages).not.toContain('research');
    expect(scopedStages).not.toContain('requirements_review');

    const patchPreview = computeUpgradeEstimatePreview({
      currentVersion: v1Prod.version,
      category: v1Prod.category,
      categories: ['ui_ux', 'performance'],
      scope: 'mvp',
    });
    expect(patchPreview.targetVersion).toBe('v1.0.1');

    const estPreview = computeUpgradeEstimatePreview({
      currentVersion: v1Prod.version,
      category: v1Prod.category,
      categories: ['new_features', 'ui_ux'],
      scope: 'mvp',
    });
    expect(estPreview.targetVersion).toBe('v1.1.0');
    expect(estPreview.estimatedTokensMax).toBeLessThan(Math.max(900_000, v1Prod.totalTokenUsage));

    const upgStart = startProductVersionProjectAction(
      state,
      v1Prod.productId,
      {
        scope: 'mvp',
        priority: 'balanced',
        autonomyMode: 'autonomous',
        accountId: env.accountId,
        subscriptionInstanceId: env.subId,
        providerId: env.providerId,
        improvementCategories: ['new_features', 'ui_ux'],
        improvementDescription: 'Redesign mobile checkout cards and add smart comparison view',
      },
      env.t0 + 5_000
    );
    expect(upgStart.error).toBeUndefined();
    const upgProj = upgStart.state.studioProjects.find((p) => p.upgradeMeta?.parentProductId === v1Prod.productId)!;
    expect(upgProj).toBeDefined();
    expect(upgProj.upgradeMeta?.targetVersionNumber).toBe('v1.1.0');

    state = completeProjectViaClock(upgStart.state, upgProj.id, env.t0 + 6_000);

    // Canonical single ProductRecord preserved — NO duplicate product card created!
    expect(state.productRegistry).toHaveLength(1);
    const upgradedProd = state.productRegistry[0];
    expect(upgradedProd.productId).toBe(v1Prod.productId);
    expect(upgradedProd.version).toBe('v1.1.0');
    expect(upgradedProd.versions).toHaveLength(2);
    expect(upgradedProd.versions[1].previousVersionId).toBe(upgradedProd.versions[0].versionId);

    // Reloading and re-running idempotent backfill keeps 1 card & 2 versions
    const reloaded = parseAndApplyOffline(JSON.stringify(state), env.t0 + 20_000).state;
    expect(reloaded.productRegistry).toHaveLength(1);
    expect(reloaded.productRegistry[0].versions).toHaveLength(2);
    const backfilled = backfillProductsFromCompletedProjects(
      reloaded.productRegistry,
      reloaded.studioProjects,
      reloaded.aiCore.ledger
    );
    expect(backfilled).toHaveLength(1);

    // Rollback to v1.0.0 switches active version cleanly while keeping all version snapshots intact
    const rolledBack = rollbackProductVersionAction(
      reloaded,
      v1Prod.productId,
      upgradedProd.versions[0].versionId,
      env.t0 + 30_000
    );
    expect(rolledBack.error).toBeUndefined();
    expect(rolledBack.state.productRegistry[0].version).toBe('v1.0.0');
    expect(rolledBack.state.productRegistry[0].versions).toHaveLength(2);
  });

  it('Phase 8.D: Parallel background marketing runs multiple campaigns simultaneously, enforces capacity limits, and attributes measurable metrics', () => {
    const env = makeFundedEnv('openai_pro');
    const v1Launch = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, { scope: 'mvp' }),
      env.t0 + 100
    );
    let state = completeProjectViaClock(v1Launch.state, v1Launch.state.studioProjects[0].id, env.t0 + 500);
    const prodId = state.productRegistry[0].productId;
    const cap0 = getMarketingCapacitySummary(state);
    expect(cap0.maxConcurrent).toBeGreaterThanOrEqual(3);

    // Launch multiple distinct marketing campaigns simultaneously in background lane
    const m1 = startMarketingActivityAction(state, prodId, 'mkt_seo', false, env.t0 + 10_000);
    expect(m1.error).toBeUndefined();
    const m2 = startMarketingActivityAction(m1.state, prodId, 'mkt_social', false, env.t0 + 10_100);
    expect(m2.error).toBeUndefined();
    const m3 = startMarketingActivityAction(m2.state, prodId, 'mkt_content', false, env.t0 + 10_200);
    expect(m3.error).toBeUndefined();
    state = m3.state;

    // 3 background campaigns active concurrently WITHOUT locking player lane
    const activeActs = state.gameClock.scheduledActivities.filter(
      (a) => a.type === 'marketing' && a.status === 'in_progress'
    );
    expect(activeActs.length).toBe(3);
    expect(activeActs.every((a) => a.lane === 'background')).toBe(true);

    // Reaching concurrent slot limit returns clear blocker on additional simultaneous launch
    let fillState = state;
    const extraIds = ['mkt_ads', 'mkt_email', 'mkt_launch', 'mkt_outreach', 'mkt_community'];
    let sawCapacityBlock = false;
    for (const cid of extraIds) {
      const res = startMarketingActivityAction(fillState, prodId, cid, false, env.t0 + 10_500);
      if (res.error) {
        sawCapacityBlock = true;
        break;
      }
      fillState = res.state;
    }
    expect(sawCapacityBlock).toBe(true);

    // Insufficient budget blocker check
    const brokeState: GameState = { ...state, money: 0 };
    const brokeRes = startMarketingActivityAction(brokeState, prodId, 'mkt_launch', false, env.t0 + 11_000);
    expect(brokeRes.error).toBeDefined();

    // Advance GameClock until parallel campaigns finish -> measurable funnel metrics recorded
    const doneMkt = fastForwardGameSimulation(state, 420, env.t0 + 12_000).state;
    const completedCampaigns = (doneMkt.marketingCampaigns ?? []).filter(
      (c) => c.productId === prodId && c.status === 'completed'
    );
    expect(completedCampaigns.length).toBe(3);
    for (const camp of completedCampaigns) {
      expect(camp.metrics.reach).toBeGreaterThan(0);
      expect(camp.metrics.impressions).toBeGreaterThanOrEqual(camp.metrics.reach);
      expect(camp.metrics.visitors).toBeGreaterThan(0);
      expect(camp.metrics.conversions).toBeGreaterThan(0);
    }
    expect(doneMkt.productRegistry[0].activeUsers ?? 0).toBeGreaterThan(0);
  });

  it('Phase 8.E & F: Real User Reviews stay null on Day-0, diverge from AI score when UX lags, preserve historical version reviews across upgrades, and improve after targeted fix', () => {
    const env = makeFundedEnv('openai_pro');
    const launched = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, { scope: 'mvp' }),
      env.t0 + 100
    );
    let state = completeProjectViaClock(launched.state, launched.state.studioProjects[0].id, env.t0 + 500);

    // Day-0 freshly delivered product: High AI quality, ZERO real user reviews & null public rating
    const day0Prod = state.productRegistry[0];
    expect(day0Prod.technicalQualityScore ?? day0Prod.qualityScore).toBeGreaterThanOrEqual(65);
    expect(day0Prod.totalReviewCount ?? 0).toBe(0);
    expect(day0Prod.publicUserRating ?? null).toBeNull();
    const emptySummary = summarizeProductReviews(day0Prod.reviews, day0Prod.experienceDimensions);
    expect(emptySummary.confidenceLevel).toBe('none');
    expect(emptySummary.totalReviewCount).toBe(0);

    // Strict Decoupling test: High AI technical quality (88) + Poor UX vs Moderate AI score (62) + Strong Utility/UX
    const highTechBadUxProd = applyUserCohortReviewsToProduct({
      product: {
        ...day0Prod,
        activeUsers: 55,
        businessMetrics: { ...day0Prod.businessMetrics!, activeUsers: 55 },
        qualityScore: 88,
        technicalQualityScore: 88,
        experienceDimensions: {
          ...buildInitialExperienceDimensions({
            category: day0Prod.category,
            qualityScore: 88,
            knownIssues: [],
          }),
          easeOfUse: 1.9,
          userInterface: 2.0,
          navigation: 1.8,
          featureUsefulness: 2.4,
        },
      },
      cohortSize: 60,
      acquisitionSource: 'seo',
      simEpochMs: state.gameClock.simEpochMs + 1000,
      seed: 101,
      locale: 'en',
      maxToGenerate: 8,
    });
    const modTechGoodUxProd = applyUserCohortReviewsToProduct({
      product: {
        ...day0Prod,
        activeUsers: 55,
        businessMetrics: { ...day0Prod.businessMetrics!, activeUsers: 55 },
        qualityScore: 62,
        technicalQualityScore: 62,
        experienceDimensions: {
          ...buildInitialExperienceDimensions({
            category: day0Prod.category,
            qualityScore: 76,
            knownIssues: [],
          }),
          easeOfUse: 4.6,
          userInterface: 4.5,
          featureUsefulness: 4.7,
          expectationFit: 4.6,
        },
      },
      cohortSize: 60,
      acquisitionSource: 'organic',
      simEpochMs: state.gameClock.simEpochMs + 2000,
      seed: 202,
      locale: 'en',
      maxToGenerate: 8,
    });
    expect(highTechBadUxProd.publicUserRating!).toBeLessThan(modTechGoodUxProd.publicUserRating!);

    // Seed small sample (2 reviews) -> honest low-sample indicator
    const twoRevProd = applyUserCohortReviewsToProduct({
      product: {
        ...day0Prod,
        activeUsers: 25,
        businessMetrics: { ...day0Prod.businessMetrics!, activeUsers: 25 },
      },
      cohortSize: 40,
      acquisitionSource: 'community',
      simEpochMs: state.gameClock.simEpochMs + 3000,
      seed: 303,
      locale: 'en',
      maxToGenerate: 2,
    });
    const twoRevSummary = summarizeProductReviews(twoRevProd.reviews, twoRevProd.experienceDimensions);
    expect(twoRevSummary.totalReviewCount).toBe(2);
    expect(twoRevSummary.isLowSample).toBe(true);

    // Simulate recurring UX complaint on v1.0.0 -> run targeted UI/UX upgrade -> acquire v1.1.0 users -> verify old reviews preserved & new version scores higher
    const prodWithLowUx = {
      ...day0Prod,
      activeUsers: 60,
      businessMetrics: { ...day0Prod.businessMetrics!, activeUsers: 60 },
      qualityScore: 84,
      technicalQualityScore: 84,
      experienceDimensions: {
        ...buildInitialExperienceDimensions({
          category: day0Prod.category,
          qualityScore: 84,
          knownIssues: [],
        }),
        easeOfUse: 1.9,
        navigation: 1.8,
        userInterface: 2.0,
      },
    };
    const v1Reviewed = applyUserCohortReviewsToProduct({
      product: prodWithLowUx,
      cohortSize: 60,
      acquisitionSource: 'social',
      simEpochMs: state.gameClock.simEpochMs + 5000,
      seed: 404,
      locale: 'en',
      maxToGenerate: 6,
    });
    const v1Summary = summarizeProductReviews(v1Reviewed.reviews, v1Reviewed.experienceDimensions);
    expect(v1Summary.totalReviewCount).toBeGreaterThanOrEqual(4);
    expect(v1Summary.recurringComplaints.length).toBeGreaterThan(0);

    // Inject v1Reviewed back into state, run real marketing & targeted upgrade addressing top complaint
    state = { ...state, productRegistry: [v1Reviewed] };
    const topCategory = v1Summary.recurringComplaints[0].suggestedCategory;
    const upgRes = startProductVersionProjectAction(
      state,
      v1Reviewed.productId,
      {
        scope: 'mvp',
        priority: 'quality',
        autonomyMode: 'autonomous',
        accountId: env.accountId,
        subscriptionInstanceId: env.subId,
        providerId: env.providerId,
        improvementCategories: ['new_features', topCategory, 'ui_ux'],
        improvementDescription: 'Address user complaints on usability and navigation clarity',
      },
      env.t0 + 20_000
    );
    expect(upgRes.error).toBeUndefined();
    const upgProjId = upgRes.state.studioProjects.find(
      (p) => p.upgradeMeta?.parentProductId === v1Reviewed.productId
    )!.id;
    state = completeProjectViaClock(upgRes.state, upgProjId, env.t0 + 21_000);

    // Run marketing & day rollover on v1.1.0 so new user cohort reviews v1.1.0
    const mktRes = startMarketingActivityAction(
      state,
      v1Reviewed.productId,
      'mkt_launch',
      false,
      env.t0 + 30_000
    );
    expect(mktRes.error).toBeUndefined();
    state = fastForwardGameSimulation(mktRes.state, 300, env.t0 + 31_000).state;
    state = advanceDay(state, env.t0 + 40_000).state;

    const finalProd = state.productRegistry[0];
    const finalSummary = summarizeProductReviews(finalProd.reviews, finalProd.experienceDimensions);
    const v1ReviewsPreserved = (finalProd.reviews ?? []).filter((r) => r.versionNumber === 'v1.0.0');
    const v11ReviewsNew = (finalProd.reviews ?? []).filter((r) => r.versionNumber === 'v1.1.0');
    expect(v1ReviewsPreserved.length).toBe(v1Reviewed.reviews!.length);
    expect(v11ReviewsNew.length).toBeGreaterThan(0);
    expect(finalSummary.byVersion.length).toBe(2);
    const v1Avg = finalSummary.byVersion.find((v) => v.versionNumber === 'v1.0.0')!.averageRating;
    const v11Avg = finalSummary.byVersion.find((v) => v.versionNumber === 'v1.1.0')!.averageRating;
    expect(v11Avg).toBeGreaterThan(v1Avg);
  });
});
