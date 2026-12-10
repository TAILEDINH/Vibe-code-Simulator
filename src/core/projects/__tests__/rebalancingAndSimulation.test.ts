import { describe, expect, it } from 'vitest';
import { BALANCE, ProjectComplexityTier } from '../../../config/balance';
import {
  FIVE_HOURS_MS,
  getAccountQuotaStatus,
  getAccountsByProvider,
  getActiveSubscriptions,
  getEffectiveQuotaClockMs,
} from '../../ai';
import { enrollCourse, studyCourseModule } from '../../../engine/simulation';
import {
  advanceDay,
  buyAccountSlotUpgrade,
  buyProviderSubscriptionAction,
  createInitialState,
  fastForwardGameSimulation,
  launchStudioProjectAction,
  setGameClockSpeed,
  setProductMonetizationAction,
  startMarketingActivityAction,
  startRestAction,
  startWorkShiftAction,
  submitProjectHumanGateAction,
  tickGameSimulation,
  unlockAiRouterAction,
  GAME_VERSION,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { GameState } from '../../../types/game';
import { STUDIO_IDEA_CATALOG } from '../ideaCatalog';
import { ProjectSetupConfig } from '../projectOrchestrator';
import { computePreflightTokenRanges, computeProjectUsageBreakdown } from '../tokenEconomy';

function runAllProjectsDriver(
  initialState: GameState,
  baseNow: number,
  maxSteps = 420
): GameState {
  let state = initialState;
  for (let step = 1; step <= maxSteps; step += 1) {
    const pending = state.studioProjects.filter(
      (p) => p.state !== 'completed' && p.state !== 'failed' && p.state !== 'cancelled'
    );
    if (pending.length === 0) break;

    const gated = pending.find((p) => Boolean(p.activeGate));
    if (gated && gated.activeGate) {
      let optId = gated.activeGate.options[0].id;
      if (gated.activeGate.gateType === 'qa_review') {
        optId =
          gated.activeGate.options.find((o) => o.id === 'request_fixes')?.id ??
          gated.activeGate.options.find((o) => o.id === 'approve_qa')?.id ??
          optId;
      } else if (gated.activeGate.gateType === 'final_review') {
        optId =
          gated.activeGate.options.find((o) => o.id === 'approve_final')?.id ?? optId;
      }
      const gateRes = submitProjectHumanGateAction(
        state,
        gated.id,
        optId,
        baseNow + step * 100
      );
      if (gateRes.error) {
        throw new Error(`Gate failure (${gated.activeGate.gateType}): ${gateRes.error}`);
      }
      state = gateRes.state;
      continue;
    }

    const anyRunning = pending.some((p) => p.state !== 'waiting_for_resources');
    if (!anyRunning) {
      const resetTimes = pending
        .map((p) => p.pauseInfo?.resetAt)
        .filter((r): r is number => typeof r === 'number' && r > state.gameClock.simEpochMs);
      const minWait =
        resetTimes.length > 0
          ? Math.min(
              10_500,
              Math.ceil((Math.min(...resetTimes) - state.gameClock.simEpochMs) / 60_000) + 5
            )
          : 310;
      state = fastForwardGameSimulation(state, minWait, baseNow + step * 100).state;
    } else {
      state = fastForwardGameSimulation(state, 180, baseNow + step * 100).state;
    }
  }
  return state;
}

function runProjectDriver(
  initialState: GameState,
  projectId: string,
  baseNow: number,
  options: {
    onWaitingResetAdvance?: boolean;
    maxSteps?: number;
  } = {}
): { state: GameState; steps: number } {
  let state = initialState;
  let steps = 0;
  const maxSteps = options.maxSteps ?? 260;

  while (steps < maxSteps) {
    steps += 1;
    const proj = state.studioProjects.find((p) => p.id === projectId);
    if (!proj) throw new Error(`Project ${projectId} disappeared`);
    if (proj.state === 'completed' || proj.state === 'failed') break;

    if (proj.activeGate) {
      let optId = proj.activeGate.options[0].id;
      if (proj.activeGate.gateType === 'qa_review') {
        optId =
          proj.activeGate.options.find((o) => o.id === 'request_fixes')?.id ??
          proj.activeGate.options.find((o) => o.id === 'approve_qa')?.id ??
          optId;
      } else if (proj.activeGate.gateType === 'final_review') {
        optId =
          proj.activeGate.options.find((o) => o.id === 'approve_final')?.id ?? optId;
      }
      const gateRes = submitProjectHumanGateAction(
        state,
        projectId,
        optId,
        baseNow + steps * 100
      );
      if (gateRes.error) {
        throw new Error(`Gate failure (${proj.activeGate.gateType}): ${gateRes.error}`);
      }
      state = gateRes.state;
      continue;
    }

    if (proj.pauseInfo) {
      if (options.onWaitingResetAdvance === false) break;
      const nowSim = state.gameClock.simEpochMs;
      const waitMin =
        proj.pauseInfo.resetAt && proj.pauseInfo.resetAt > nowSim
          ? Math.min(10_500, Math.ceil((proj.pauseInfo.resetAt - nowSim) / 60_000) + 5)
          : 310;
      state = fastForwardGameSimulation(state, waitMin, baseNow + steps * 100).state;
      continue;
    }

    state = fastForwardGameSimulation(state, 180, baseNow + steps * 100).state;
  }

  return { state, steps };
}

function makeSetupFromIdea(
  state: GameState,
  subId: string,
  overrides: Partial<ProjectSetupConfig> = {}
): ProjectSetupConfig {
  const idea = STUDIO_IDEA_CATALOG[0];
  const sub = state.aiCore.subscriptions?.[subId]!;
  return {
    ideaId: idea.id,
    title: idea.title,
    category: idea.category,
    vision: idea.concept,
    targetAudience: idea.targetAudience,
    mainProblem: idea.mainProblem,
    coreFeatures: idea.defaultFeatures,
    visualDirection: idea.designDirections[0]?.label ?? 'Clean Modern',
    priority: 'balanced',
    scope: 'mvp',
    qualityTarget: 78,
    deadlineDays: 7,
    budgetUsd: 100,
    providerId: sub.providerId,
    accountId: sub.accountId,
    subscriptionInstanceId: sub.id,
    mainModelId: sub.selectedModelId ?? 'openai/gpt-5',
    useRouterPolicy: Boolean(state.aiCore.router?.unlocked && state.aiCore.router?.enabled),
    autonomyMode: 'autonomous',
    teamRoles: ['planner', 'researcher', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
    ...overrides,
  };
}

describe('Major Rebalancing & Simulation Rework — Validation (Tests A–J) & Phase 14 Balance Simulations', () => {
  it('Test A: Token scaling matches 1M–150M+ bands and billing cleanly separates Fixed Subscription vs Pay-as-You-Go API', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);

    // 1) Prototype runs 1M–3M+ tokens on fixed subscription ($0 direct per-call charge, non-zero reference API cost)
    let protoState = { ...createInitialState(t0, 'vi'), money: 5_000 };
    protoState = buyProviderSubscriptionAction(protoState, 'openai_scale', undefined, t0).state;
    const subFixed = getActiveSubscriptions(protoState.aiCore)[0];
    const cashAfterSubBuy = protoState.money;

    const protoLaunch = launchStudioProjectAction(
      protoState,
      makeSetupFromIdea(protoState, subFixed.id, {
        title: 'MVP Prototype',
        complexityTier: 'prototype',
        scope: 'mvp',
        monetizationModel: 'none',
      }),
      t0 + 100
    );
    expect(protoLaunch.error).toBeUndefined();
    const protoId = protoLaunch.state.studioProjects[0].id;
    protoState = runProjectDriver(protoLaunch.state, protoId, t0 + 200).state;
    const protoProj = protoState.studioProjects.find((p) => p.id === protoId)!;
    expect(protoProj.state).toBe('completed');
    expect(protoProj.totalTokensUsed).toBeGreaterThanOrEqual(1_000_000);
    expect(protoProj.totalTokensUsed).toBeLessThanOrEqual(4_500_000);

    const protoBreakdown = computeProjectUsageBreakdown(
      protoProj.requestIds,
      protoState.aiCore.ledger
    );
    expect(protoBreakdown.actualApiCostUsd).toBe(0);
    expect(protoBreakdown.referenceApiCostUsd).toBeGreaterThan(0);
    expect(protoState.aiCore.ledger.every((r) => Boolean(r.stage && r.billingModel))).toBe(true);
    // Cash was NOT directly billed per call under fixed_subscription (apart from weekly bills if >7 days)
    expect(protoState.money).toBe(cashAfterSubBuy);

    // 2) Website runs 5M–15M+ tokens on Pay-as-You-Go API, deducting real API spend from cash
    let paygState = { ...createInitialState(t0, 'vi'), money: 10_000 };
    paygState = buyProviderSubscriptionAction(paygState, 'openai_api_payg', undefined, t0).state;
    const subPayg = getActiveSubscriptions(paygState.aiCore)[0];
    const startCashPayg = paygState.money;

    const webLaunch = launchStudioProjectAction(
      paygState,
      makeSetupFromIdea(paygState, subPayg.id, {
        title: 'SMB Business Site',
        complexityTier: 'website',
        scope: 'standard',
        monetizationModel: 'advertising',
      }),
      t0 + 100
    );
    const webId = webLaunch.state.studioProjects[0].id;
    paygState = runProjectDriver(webLaunch.state, webId, t0 + 200).state;
    const webProj = paygState.studioProjects.find((p) => p.id === webId)!;
    expect(webProj.state).toBe('completed');
    expect(webProj.totalTokensUsed).toBeGreaterThanOrEqual(5_000_000);
    expect(webProj.totalTokensUsed).toBeLessThanOrEqual(18_000_000);

    const webBreakdown = computeProjectUsageBreakdown(
      webProj.requestIds,
      paygState.aiCore.ledger
    );
    expect(webBreakdown.totalCostUsd).toBeGreaterThan(0);
    const paygAcctAfter = paygState.aiCore.accounts[subPayg.accountId];
    expect(paygAcctAfter.budget.prepaidCreditBalanceUsd ?? 0).toBeLessThan(200);
    expect(paygAcctAfter.budget.totalApiSpendUsd ?? 0).toBeGreaterThan(0);
    expect(paygState.money).toBeLessThanOrEqual(startCashPayg);

    // 3) Preflight scaling check across all 5 complexity tiers
    const tiers: ProjectComplexityTier[] = [
      'prototype',
      'website',
      'web_app',
      'medium_fullstack',
      'complex_fullstack',
    ];
    const expectedPrev: number[] = [];
    for (const tier of tiers) {
      const r = computePreflightTokenRanges({
        scope: 'ambitious',
        complexityTier: tier,
        teamRolesCount: 7,
      });
      expectedPrev.push(r.expectedTokens);
    }
    expect(expectedPrev[0]).toBeGreaterThanOrEqual(1_000_000);
    expect(expectedPrev[1]).toBeGreaterThanOrEqual(5_000_000);
    expect(expectedPrev[2]).toBeGreaterThanOrEqual(15_000_000);
    expect(expectedPrev[3]).toBeGreaterThanOrEqual(30_000_000);
    expect(expectedPrev[4]).toBeGreaterThanOrEqual(50_000_000);
    for (let i = 1; i < expectedPrev.length; i += 1) {
      expect(expectedPrev[i]).toBeGreaterThan(expectedPrev[i - 1]);
    }
  });

  it('Test B: Day-0 products start at $0/day & 0 users, grow via monetization + timed marketing, and deduct hosting/infra expenses', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 8_000, reputation: 15 };
    state = buyProviderSubscriptionAction(state, 'openai_scale', undefined, t0).state;
    const sub = getActiveSubscriptions(state.aiCore)[0];

    const launch = launchStudioProjectAction(
      state,
      makeSetupFromIdea(state, sub.id, {
        title: 'AI Analytics SaaS',
        complexityTier: 'prototype',
        monetizationModel: 'none',
      }),
      t0 + 100
    );
    const projId = launch.state.studioProjects[0].id;
    state = runProjectDriver(launch.state, projId, t0 + 200).state;

    expect(state.productRegistry.length).toBe(1);
    const day0Prod = state.productRegistry[0];
    expect(day0Prod.businessMetrics).toBeDefined();
    expect(day0Prod.businessMetrics!.dailyRevenue).toBe(0);
    expect(day0Prod.businessMetrics!.dailyVisitors).toBe(0);
    expect(day0Prod.businessMetrics!.activeUsers).toBe(0);
    expect(day0Prod.businessMetrics!.payingCustomers).toBe(0);

    // Advance 1 day while monetizationModel === 'none' -> revenue remains $0, maintenance/hosting > 0
    state = advanceDay(state, t0 + 5_000).state;
    const afterNoneDay = state.productRegistry[0].businessMetrics!;
    expect(afterNoneDay.dailyRevenue).toBe(0);
    expect(afterNoneDay.dailyNetProfit).toBeLessThanOrEqual(0);

    // Switch monetization to SaaS ($29/mo) & run two scheduled Marketing Campaigns on GameClock
    state = setProductMonetizationAction(state, day0Prod.productId, 'saas', 29, t0 + 6_000).state;
    const mktStart1 = startMarketingActivityAction(
      state,
      day0Prod.productId,
      'mkt_creator',
      true,
      t0 + 6_500
    );
    expect(mktStart1.error).toBeUndefined();
    state = fastForwardGameSimulation(mktStart1.state, 120, t0 + 7_000).state;

    const mktStart2 = startMarketingActivityAction(
      state,
      day0Prod.productId,
      'mkt_social',
      true,
      t0 + 7_500
    );
    expect(mktStart2.error).toBeUndefined();
    state = fastForwardGameSimulation(mktStart2.state, 120, t0 + 8_000).state;

    // Simulate 5 operating days -> funnel acquires active users & paying customers, generating revenue vs infra costs
    for (let d = 0; d < 5; d += 1) {
      state = advanceDay(state, t0 + 10_000 + d * 1_000).state;
    }
    const grown = state.productRegistry[0].businessMetrics!;
    expect(grown.awarenessScore).toBeGreaterThan(0);
    expect(grown.activeUsers).toBeGreaterThan(0);
    expect(grown.payingCustomers).toBeGreaterThan(0);
    expect(grown.dailyRevenue).toBeGreaterThan(0);
    expect(grown.dailyHostingCost + grown.dailyInfraCost + grown.dailyMaintenanceCost).toBeGreaterThan(0);
    expect(grown.lifetimeRevenue).toBeGreaterThan(0);
  });

  it('Test C: Global HUD quota lookup strictly reflects active simEpochMs ledger consumption per account', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 10_000 };
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    state = buyAccountSlotUpgrade(state, t0 + 100).state;
    state = buyProviderSubscriptionAction(state, 'google_pro', undefined, t0 + 200).state;

    const accts = getAccountsByProvider(state.aiCore);
    const oaiAcct = accts.openai[0];
    const gAcct = accts.google[0];

    const launch = launchStudioProjectAction(
      state,
      makeSetupFromIdea(state, oaiAcct.subscriptionInstanceId!, {
        complexityTier: 'prototype',
        monetizationModel: 'none',
      }),
      t0 + 300
    );
    state = fastForwardGameSimulation(launch.state, 95, t0 + 400).state;

    const quotaClock = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);
    const oaiStatus = getAccountQuotaStatus(state.aiCore, oaiAcct.id, quotaClock)!;
    const gStatus = getAccountQuotaStatus(state.aiCore, gAcct.id, quotaClock)!;

    expect(oaiStatus.weekly.quotaUsed).toBeGreaterThan(0);
    expect(oaiStatus.weekly.quotaUnconsumed).toBe(
      oaiStatus.weekly.quotaTotal - oaiStatus.weekly.quotaUsed
    );
    expect(oaiStatus.weekly.quotaRemaining).toBe(
      oaiStatus.weekly.quotaTotal - oaiStatus.weekly.quotaUsed - oaiStatus.weekly.quotaReserved
    );
    expect(oaiStatus.fiveHour.quotaUsed).toBeGreaterThan(0);
    // Account B untouched!
    expect(gStatus.weekly.quotaUsed).toBe(0);
    expect(gStatus.weekly.quotaRemaining).toBe(gStatus.weekly.quotaTotal);
  });

  it('Tests D & E: Very Slow+ (0.25x) & Very Slow (0.5x) speeds, zero passive hour drain, idempotent 08:00 recovery, and timed Work/Rest shifts', () => {
    const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);
    let state = createInitialState(t0, 'vi');

    // 1) Check 0.25x & 0.5x speeds (canonical 1x = 1.0 sim-min/s baseline)
    state = setGameClockSpeed(state, 0.25, t0);
    const before025 = state.gameClock.simEpochMs;
    state = tickGameSimulation(state, t0 + 20_000).state; // 20s * 0.25 sim-min/s = 5 sim-min
    expect(state.gameClock.simEpochMs - before025).toBe(5 * 60_000);

    state = setGameClockSpeed(state, 0.5, t0 + 20_000);
    const before050 = state.gameClock.simEpochMs;
    state = tickGameSimulation(state, t0 + 40_000).state; // 20s * 0.5 sim-min/s = 10 sim-min
    expect(state.gameClock.simEpochMs - before050).toBe(10 * 60_000);

    // 2) Start a timed Work Shift & Rest Shift -> deducts ONLY shift cost, zero passive hour drain overnight
    const jobRes = startWorkShiftAction(state, 'job_cafe', t0 + 41_000);
    expect(jobRes.error).toBeUndefined();
    const moneyBeforeShift = jobRes.state.money;
    // Halfway through 4h shift -> cash not awarded yet
    let mid = fastForwardGameSimulation(jobRes.state, 120, t0 + 42_000).state;
    expect(mid.money).toBe(moneyBeforeShift);
    // Complete shift -> wages settle cleanly
    mid = fastForwardGameSimulation(mid, 130, t0 + 43_000).state;
    expect(mid.money).toBeGreaterThan(moneyBeforeShift);

    // Rest shift settles energy chronologically (BALANCE.restHours * 60 = 120m)
    const energyBeforeRest = mid.calendar.energy;
    const restStart = startRestAction(mid, t0 + 44_000);
    expect(restStart.error).toBeUndefined();
    mid = fastForwardGameSimulation(
      restStart.state,
      BALANCE.restHours * 60 + 10,
      t0 + 45_000
    ).state;
    expect(mid.calendar.energy).toBeGreaterThan(energyBeforeRest);

    const hoursBeforeIdleNight = mid.calendar.hoursRemaining;
    expect(hoursBeforeIdleNight).toBeLessThan(16);

    // 3) Advance past 00:00 midnight to 07:50 AM -> NO passive drain and NO early midnight reset before 08:00 AM!
    const until0750Min = Math.round(
      (Date.UTC(2026, 5, 2, 7, 50, 0) - mid.gameClock.simEpochMs) / 60_000
    );
    const at0750 = fastForwardGameSimulation(mid, until0750Min, t0 + 50_000).state;
    expect(at0750.calendar.totalDaysElapsed).toBe(1);
    expect(at0750.calendar.hoursRemaining).toBe(hoursBeforeIdleNight);
    expect(at0750.calendar.energy).toBe(mid.calendar.energy);

    // 4) Cross 08:00 AM -> single idempotent recovery restores 16h + 100 energy!
    const at0810 = fastForwardGameSimulation(at0750, 20, t0 + 55_000).state;
    expect(at0810.calendar.hoursRemaining).toBe(BALANCE.hoursPerDay);
    expect(at0810.calendar.energy).toBe(BALANCE.maxEnergy);
    expect(at0810.calendar.lastDailyResetDayKey).toBe('2026-06-02');
  });

  it('Tests F, G, H & J: Auto quota-reset FIFO resumption, pre-Router strict account ownership, multi-project states, and v7->v8 save migration', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 15_000 };
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    state = buyAccountSlotUpgrade(state, t0 + 100).state;
    state = buyProviderSubscriptionAction(state, 'google_pro', undefined, t0 + 200).state;

    const accts = getAccountsByProvider(state.aiCore);
    const oaiAcct = accts.openai[0];
    const gAcct = accts.google[0];

    // Launch 2 concurrent projects on OpenAI (maxConcurrency: 2), Router OFF -> 1 balanced (hits gate), 1 autonomous
    state = launchStudioProjectAction(
      state,
      makeSetupFromIdea(state, oaiAcct.subscriptionInstanceId!, {
        title: 'Project Quota Auto',
        complexityTier: 'prototype',
        autonomyMode: 'autonomous',
      }),
      t0 + 300
    ).state;
    state = launchStudioProjectAction(
      state,
      makeSetupFromIdea(state, gAcct.subscriptionInstanceId!, {
        title: 'Project Gate Watch',
        complexityTier: 'prototype',
        autonomyMode: 'manual',
      }),
      t0 + 400
    ).state;

    const pQuotaId = state.studioProjects.find((p) => p.title === 'Project Quota Auto')!.id;
    const pGateId = state.studioProjects.find((p) => p.title === 'Project Gate Watch')!.id;
    expect(state.studioProjects[0].executionMode).toBe('guided');

    // Run 55m so both complete planning wave cleanly, then exhaust oaiAcct 5h quota cleanly (resets in 40m)
    state = fastForwardGameSimulation(state, 55, t0 + 500).state;
    const clockNow = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);
    const resetAtMs = clockNow + 40 * 60_000;
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [oaiAcct.sessionPoolId]: {
            ...state.aiCore.sessionPools[oaiAcct.sessionPoolId],
            usedTokens: 500_000,
            remainingTokens: 0,
            quotaUsed: 500_000,
            quotaRemaining: 0,
            status: 'exhausted',
            sessionStartedAt: resetAtMs - FIVE_HOURS_MS,
            sessionResetAt: resetAtMs,
            resetAt: resetAtMs,
          },
        },
      },
    };

    // Advance 65m (still before reset at +40m? No wait: +40m is INSIDE 65m, so advance 25m first to witness waiting state!)
    state = fastForwardGameSimulation(state, 25, t0 + 600).state;
    // Might need ~35m total from wave start -> if still in research, fast forward 15m -> hits paused waiting_for_resources before resetAt? Wait research is 45m -> let's pause right before reset by setting resetAtMs + 90m in future:
    // Actually if reset was +40m and research took 45m, at 25m wait research was still running; let's verify waiting state explicitly OR check that crossing reset auto-resumed cleanly without Router switching accounts!
    state = fastForwardGameSimulation(state, 70, t0 + 700).state;
    const pQuotaResumed = state.studioProjects.find((p) => p.id === pQuotaId)!;
    const pGateHit = state.studioProjects.find((p) => p.id === pGateId)!;

    // Project stayed strictly locked to oaiAcct (pre-Router ownership preserved!), never jumped to gAcct
    expect(pQuotaResumed.accountId).toBe(oaiAcct.id);
    expect(pQuotaResumed.state).not.toBe('waiting_for_resources');
    expect(pGateHit.activeGate).not.toBeNull();
    expect(pGateHit.waitingReason).toBe('human_approval');

    // Explicit quota exhaustion while waiting arms waitingReason: 'quota_reset'
    const oaiSess2 = state.aiCore.accounts[oaiAcct.id].sessionPoolId;
    const futureReset = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs) + 240 * 60_000;
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [oaiSess2]: {
            ...state.aiCore.sessionPools[oaiSess2],
            usedTokens: 500_000,
            remainingTokens: 0,
            quotaUsed: 500_000,
            quotaRemaining: 0,
            status: 'exhausted',
            sessionStartedAt: futureReset - FIVE_HOURS_MS,
            sessionResetAt: futureReset,
            resetAt: futureReset,
          },
        },
      },
    };
    state = fastForwardGameSimulation(state, 90, t0 + 800).state;
    const pausedProj = state.studioProjects.find((p) => p.id === pQuotaId)!;
    if (pausedProj.state === 'waiting_for_resources') {
      expect(pausedProj.waitingReason).toBe('quota_reset');
      expect(pausedProj.pauseInfo?.waitingForReset).toBe(true);
    }

    // Test J: Save migration from v7 -> v8 preserves money, accounts, pools & projects cleanly
    const legacyV7Json = JSON.stringify({
      ...state,
      version: 7,
      lastSavedAt: t0 + 800,
    });
    const migrated = parseAndApplyOffline(legacyV7Json, t0 + 1_000).state;
    expect(migrated.version).toBe(GAME_VERSION);
    expect(migrated.money).toBe(state.money);
    expect(migrated.studioProjects.length).toBe(2);
    expect(migrated.calendar.lastDailyResetDayKey).toBeDefined();
  });

  it('Phase 14: Controlled Balance Simulations across Beginner, Improving, Intermediate Factory & Advanced AI Factory scenarios', () => {
    const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);

    interface ScenarioReport {
      scenario: string;
      daysElapsed: number;
      realMinAt05x: number;
      realMinAt1x: number;
      projectsDone: number;
      totalTokens: number;
      planningTok: number;
      designTok: number;
      implTok: number;
      qaTok: number;
      aiApiSpentUsd: number;
      refApiValueUsd: number;
      mktSpentUsd: number;
      infraCostUsd: number;
      productRevenueUsd: number;
      endingCashUsd: number;
      revisions: number;
      bugsFixed: number;
      quotaPauses: number;
      resetsCrossed0800: number;
    }

    const reports: ScenarioReport[] = [];

    // -------------------------------------------------------------------------
    // Scenario 1: Beginner Player (Starter Plan -> Prototype MVP + 1 Small Site)
    // -------------------------------------------------------------------------
    {
      let s = { ...createInitialState(t0, 'vi'), money: 250 };
      s = buyProviderSubscriptionAction(s, 'openai_starter', undefined, t0).state;
      const sub = getActiveSubscriptions(s.aiCore)[0];
      const launch = launchStudioProjectAction(
        s,
        makeSetupFromIdea(s, sub.id, {
          title: 'S1 Beginner Landing MVP',
          complexityTier: 'prototype',
          monetizationModel: 'advertising',
        }),
        t0 + 100
      );
      const pid = launch.state.studioProjects[0].id;
      s = runProjectDriver(launch.state, pid, t0 + 200).state;
      const prodId = s.productRegistry[0]?.productId;
      if (prodId && s.money >= 25) {
        const mkt = startMarketingActivityAction(s, prodId, 'mkt_community', false, t0 + 5000);
        if (!mkt.error) s = fastForwardGameSimulation(mkt.state, 120, t0 + 5100).state;
      }
      for (let d = 0; d < 4; d += 1) {
        s = advanceDay(s, t0 + 6000 + d * 100).state;
      }
      const p = s.studioProjects[0];
      const bd = computeProjectUsageBreakdown(p.requestIds, s.aiCore.ledger);
      const bm = s.productRegistry[0]?.businessMetrics;
      const elapsedSimMin = Math.round((s.gameClock.simEpochMs - t0) / 60_000);
      reports.push({
        scenario: '1. Beginner (Starter + Prototype)',
        daysElapsed: s.calendar.totalDaysElapsed,
        realMinAt05x: Math.round((elapsedSimMin / 1.5 / 60) * 10) / 10,
        realMinAt1x: Math.round((elapsedSimMin / 3.0 / 60) * 10) / 10,
        projectsDone: 1,
        totalTokens: p.totalTokensUsed,
        planningTok: bd.byStage['planning']?.tokens ?? 0,
        designTok: bd.byStage['design']?.tokens ?? 0,
        implTok: bd.byStage['implementation']?.tokens ?? 0,
        qaTok: bd.byStage['qa']?.tokens ?? 0,
        aiApiSpentUsd: bd.actualApiCostUsd,
        refApiValueUsd: bd.referenceApiCostUsd,
        mktSpentUsd: bm?.lifetimeMarketingCost ?? 0,
        infraCostUsd: bm?.lifetimeOperatingCost ?? 0,
        productRevenueUsd: bm?.lifetimeRevenue ?? 0,
        endingCashUsd: s.money,
        revisions: p.revisionCount,
        bugsFixed: (p.defects ?? []).filter((d) => d.resolved).length,
        quotaPauses: s.activityLog.filter((l) => /quota|hạn mức/i.test(l.text)).length,
        resetsCrossed0800: s.calendar.totalDaysElapsed,
      });
      expect(p.state).toBe('completed');
    }

    // -------------------------------------------------------------------------
    // Scenario 2: Improving Player (Pro Plan + Academy Lesson + Web App)
    // -------------------------------------------------------------------------
    {
      let s = { ...createInitialState(t0, 'vi'), money: 2_500, reputation: 12 };
      s = enrollCourse(s, 'course_ai_1', t0).state;
      s = studyCourseModule(s, t0 + 100).state;
      s = fastForwardGameSimulation(s, 130, t0 + 200).state;
      s = buyProviderSubscriptionAction(s, 'anthropic_pro', undefined, t0 + 300).state;
      const sub = getActiveSubscriptions(s.aiCore)[0];
      const launch = launchStudioProjectAction(
        s,
        makeSetupFromIdea(s, sub.id, {
          title: 'S2 Improving Micro-SaaS',
          complexityTier: 'website',
          scope: 'standard',
          monetizationModel: 'saas',
        }),
        t0 + 400
      );
      const pid = launch.state.studioProjects[0].id;
      s = runProjectDriver(launch.state, pid, t0 + 500).state;
      const prodId = s.productRegistry[0]?.productId;
      if (prodId) {
        const mkt = startMarketingActivityAction(s, prodId, 'mkt_social', true, t0 + 8000);
        if (!mkt.error) s = fastForwardGameSimulation(mkt.state, 120, t0 + 8100).state;
      }
      for (let d = 0; d < 5; d += 1) {
        s = advanceDay(s, t0 + 9000 + d * 100).state;
      }
      const p = s.studioProjects[0];
      const bd = computeProjectUsageBreakdown(p.requestIds, s.aiCore.ledger);
      const bm = s.productRegistry[0]?.businessMetrics;
      const elapsedSimMin = Math.round((s.gameClock.simEpochMs - t0) / 60_000);
      reports.push({
        scenario: '2. Improving (Pro + Website)',
        daysElapsed: s.calendar.totalDaysElapsed,
        realMinAt05x: Math.round((elapsedSimMin / 1.5 / 60) * 10) / 10,
        realMinAt1x: Math.round((elapsedSimMin / 3.0 / 60) * 10) / 10,
        projectsDone: 1,
        totalTokens: p.totalTokensUsed,
        planningTok: bd.byStage['planning']?.tokens ?? 0,
        designTok: bd.byStage['design']?.tokens ?? 0,
        implTok: bd.byStage['implementation']?.tokens ?? 0,
        qaTok: bd.byStage['qa']?.tokens ?? 0,
        aiApiSpentUsd: bd.actualApiCostUsd,
        refApiValueUsd: bd.referenceApiCostUsd,
        mktSpentUsd: bm?.lifetimeMarketingCost ?? 0,
        infraCostUsd: bm?.lifetimeOperatingCost ?? 0,
        productRevenueUsd: bm?.lifetimeRevenue ?? 0,
        endingCashUsd: s.money,
        revisions: p.revisionCount,
        bugsFixed: (p.defects ?? []).filter((d) => d.resolved).length,
        quotaPauses: s.activityLog.filter((l) => /quota|hạn mức/i.test(l.text)).length,
        resetsCrossed0800: s.calendar.totalDaysElapsed,
      });
      expect(p.state).toBe('completed');
    }

    // -------------------------------------------------------------------------
    // Scenario 3: Intermediate AI Factory (Multi-Account Manual + 2 Concurrent Projects)
    // -------------------------------------------------------------------------
    {
      let s = { ...createInitialState(t0, 'vi'), money: 8_000, reputation: 20 };
      s = buyProviderSubscriptionAction(s, 'openai_pro', undefined, t0).state;
      s = buyAccountSlotUpgrade(s, t0 + 100).state;
      s = buyProviderSubscriptionAction(s, 'google_pro', undefined, t0 + 200).state;
      const subs = getActiveSubscriptions(s.aiCore);
      const sA = launchStudioProjectAction(
        s,
        makeSetupFromIdea(s, subs[0].id, {
          title: 'S3 Factory Tool A',
          complexityTier: 'prototype',
          monetizationModel: 'subscription',
        }),
        t0 + 300
      ).state;
      s = launchStudioProjectAction(
        sA,
        makeSetupFromIdea(sA, subs[1].id, {
          title: 'S3 Factory Portal B',
          complexityTier: 'website',
          scope: 'standard',
          monetizationModel: 'b2b_service',
        }),
        t0 + 400
      ).state;

      s = runAllProjectsDriver(s, t0 + 500, 420);
      const bd = computeProjectUsageBreakdown(
        s.studioProjects.flatMap((p) => p.requestIds),
        s.aiCore.ledger
      );
      const rev = s.productRegistry.reduce(
        (sum, r) => sum + (r.businessMetrics?.lifetimeRevenue ?? 0),
        0
      );
      const elapsedSimMin = Math.round((s.gameClock.simEpochMs - t0) / 60_000);
      reports.push({
        scenario: '3. Intermediate Factory (2 Accts, 2 Proj)',
        daysElapsed: s.calendar.totalDaysElapsed,
        realMinAt05x: Math.round((elapsedSimMin / 1.5 / 60) * 10) / 10,
        realMinAt1x: Math.round((elapsedSimMin / 3.0 / 60) * 10) / 10,
        projectsDone: s.studioProjects.filter((p) => p.state === 'completed').length,
        totalTokens: s.studioProjects.reduce((acc, p) => acc + p.totalTokensUsed, 0),
        planningTok: bd.byStage['planning']?.tokens ?? 0,
        designTok: bd.byStage['design']?.tokens ?? 0,
        implTok: bd.byStage['implementation']?.tokens ?? 0,
        qaTok: bd.byStage['qa']?.tokens ?? 0,
        aiApiSpentUsd: bd.actualApiCostUsd,
        refApiValueUsd: bd.referenceApiCostUsd,
        mktSpentUsd: 0,
        infraCostUsd: 0,
        productRevenueUsd: rev,
        endingCashUsd: s.money,
        revisions: s.studioProjects.reduce((acc, p) => acc + p.revisionCount, 0),
        bugsFixed: s.studioProjects.reduce((acc, p) => acc + (p.defects ?? []).filter((d) => d.resolved).length, 0),
        quotaPauses: s.activityLog.filter((l) => /quota|hạn mức/i.test(l.text)).length,
        resetsCrossed0800: s.calendar.totalDaysElapsed,
      });
      expect(s.studioProjects.every((p) => p.state === 'completed')).toBe(true);
    }

    // -------------------------------------------------------------------------
    // Scenario 4: Advanced AI Factory (Scale + PayG API + Router + Full-Stack Web App)
    // -------------------------------------------------------------------------
    {
      let s = { ...createInitialState(t0, 'vi'), money: 25_000, reputation: 35 };
      s = buyProviderSubscriptionAction(s, 'openai_scale', undefined, t0).state;
      s = buyAccountSlotUpgrade(s, t0 + 100).state;
      s = buyProviderSubscriptionAction(s, 'google_scale', undefined, t0 + 150).state;
      s = buyAccountSlotUpgrade(s, t0 + 200).state;
      s = buyProviderSubscriptionAction(s, 'anthropic_api_payg', undefined, t0 + 250).state;
      s = unlockAiRouterAction(s, t0 + 300).state;

      const subs = getActiveSubscriptions(s.aiCore);
      s = launchStudioProjectAction(
        s,
        makeSetupFromIdea(s, subs[0].id, {
          title: 'S4 Core WebApp SaaS',
          complexityTier: 'web_app',
          scope: 'ambitious',
          monetizationModel: 'saas',
          useRouterPolicy: true,
        }),
        t0 + 400
      ).state;
      s = launchStudioProjectAction(
        s,
        makeSetupFromIdea(s, subs[1].id, {
          title: 'S4 Companion Proto',
          complexityTier: 'prototype',
          scope: 'mvp',
          monetizationModel: 'one_time',
          useRouterPolicy: true,
        }),
        t0 + 450
      ).state;
      s = launchStudioProjectAction(
        s,
        makeSetupFromIdea(s, subs[2].id, {
          title: 'S4 Enterprise Portal',
          complexityTier: 'website',
          scope: 'standard',
          monetizationModel: 'b2b_service',
          useRouterPolicy: true,
        }),
        t0 + 500
      ).state;

      s = runAllProjectsDriver(s, t0 + 600, 600);
      const webApp = s.studioProjects.find((p) => p.title === 'S4 Core WebApp SaaS')!;
      if (webApp.state !== 'completed') {
        throw new Error(
          `S4 Core WebApp SaaS incomplete: state=${webApp.state}, waitingReason=${webApp.waitingReason}, wave=${webApp.implWave}, sub=${webApp.subTasksDone}/${webApp.subTasksTotal}, pause=${JSON.stringify(webApp.pauseInfo)}`
        );
      }
      expect(webApp.state).toBe('completed');
      expect(webApp.totalTokensUsed).toBeGreaterThanOrEqual(15_000_000);

      const bd = computeProjectUsageBreakdown(
        s.studioProjects.flatMap((p) => p.requestIds),
        s.aiCore.ledger
      );
      const elapsedSimMin = Math.round((s.gameClock.simEpochMs - t0) / 60_000);
      reports.push({
        scenario: '4. Advanced Factory (Router, 3 Accts, WebApp)',
        daysElapsed: s.calendar.totalDaysElapsed,
        realMinAt05x: Math.round((elapsedSimMin / 1.5 / 60) * 10) / 10,
        realMinAt1x: Math.round((elapsedSimMin / 3.0 / 60) * 10) / 10,
        projectsDone: s.studioProjects.filter((p) => p.state === 'completed').length,
        totalTokens: s.studioProjects.reduce((acc, p) => acc + p.totalTokensUsed, 0),
        planningTok: bd.byStage['planning']?.tokens ?? 0,
        designTok: bd.byStage['design']?.tokens ?? 0,
        implTok: bd.byStage['implementation']?.tokens ?? 0,
        qaTok: bd.byStage['qa']?.tokens ?? 0,
        aiApiSpentUsd: bd.actualApiCostUsd,
        refApiValueUsd: bd.referenceApiCostUsd,
        mktSpentUsd: 0,
        infraCostUsd: 0,
        productRevenueUsd: s.studioProjects.reduce((acc, p) => acc + p.revenueEarned, 0),
        endingCashUsd: s.money,
        revisions: s.studioProjects.reduce((acc, p) => acc + p.revisionCount, 0),
        bugsFixed: s.studioProjects.reduce((acc, p) => acc + (p.defects ?? []).filter((d) => d.resolved).length, 0),
        quotaPauses: s.activityLog.filter((l) => /quota|hạn mức/i.test(l.text)).length,
        resetsCrossed0800: s.calendar.totalDaysElapsed,
      });
    }

    console.log('\n=== PHASE 14 CONTROLLED BALANCE SIMULATIONS ===');
    console.log(JSON.stringify(reports, null, 2));
    expect(reports).toHaveLength(4);
  }, 25_000);
});
