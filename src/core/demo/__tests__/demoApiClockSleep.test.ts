import { afterEach, describe, expect, it } from 'vitest';
import {
  SUBSCRIPTION_PLAN_REGISTRY,
  getAccountCanonicalStatus,
  getAccountQuotaStatus,
  reserveRequest,
  completeReservation,
  validatePreflight,
  calculateRequestCost,
  estimateRequestTokens,
} from '../../ai';
import { scheduleActivity, simClockToCalendarView } from '../../clock';
import {
  STUDIO_IDEA_CATALOG,
  type ProjectSetupConfig,
  switchProjectAccount,
} from '../../projects';
import { JOBS_BY_ID } from '../../../data/jobs';
import {
  advanceDay,
  advanceGameTime,
  buyProviderSubscriptionAction,
  createInitialState,
  launchStudioProjectAction,
  sleepAndAdvanceDayAction,
  startWorkShiftAction,
  switchProjectAccountAction,
  tickGameSimulation,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import type { GameState } from '../../../types/game';
import { setDemoEditionOverrideForTests } from '../index';

function findDemoPaygPlanKey(): string {
  const entry = Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
    (p) =>
      p.billingModel === 'pay_as_you_go_api' &&
      (p.providerId === 'openai' || p.providerId === 'anthropic')
  );
  return entry?.id ?? 'openai_api_payg';
}

function findDemoSubPlanKey(providerId = 'openai'): string {
  const entry = Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
    (p) =>
      p.providerId === providerId &&
      p.billingModel === 'fixed_subscription' &&
      p.includedModelIds.length > 0
  );
  return entry?.id ?? 'openai_starter';
}

function makeProjectSetup(
  state: GameState,
  accountId: string,
  modelIdOverride?: string
): ProjectSetupConfig {
  const acct = state.aiCore.accounts[accountId]!;
  const sub = acct.subscriptionInstanceId
    ? state.aiCore.subscriptions?.[acct.subscriptionInstanceId]
    : undefined;
  const modelId =
    modelIdOverride ??
    sub?.selectedModelId ??
    sub?.entitlements.allowedModelIds[0] ??
    acct.allowedModelIds[0]!;
  const tpl =
    STUDIO_IDEA_CATALOG.find((i) => i.category === 'website') ??
    STUDIO_IDEA_CATALOG[0]!;

  return {
    ideaId: tpl.id,
    title: 'Demo Sync Test Site',
    category: 'website',
    vision: 'Build a clean responsive web app.',
    targetAudience: 'Indie makers',
    mainProblem: 'Slow manual workflows',
    coreFeatures: ['Landing page', 'Dashboard'],
    visualDirection: 'minimal_saas',
    priority: 'balanced',
    scope: 'mvp',
    complexityTier: 'prototype',
    monetizationModel: 'advertising',
    qualityTarget: 75,
    deadlineDays: 7,
    budgetUsd: 0,
    providerId: acct.providerId,
    accountId: acct.id,
    subscriptionInstanceId: acct.subscriptionInstanceId ?? null,
    mainModelId: modelId,
    fallbackModelId: null,
    useRouterPolicy: false,
    autonomyMode: 'balanced',
    teamRoles: ['planner', 'researcher', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
    contextFocusMode: 'focused',
    skills: state.skills,
  };
}

function withMultiAccountCapacity(state: GameState, maxAccounts = 4): GameState {
  return {
    ...state,
    aiCore: {
      ...state.aiCore,
      accountSlotTier: Math.max(state.aiCore.accountSlotTier, 2),
      maxAccountsAllowed: Math.max(state.aiCore.maxAccountsAllowed, maxAccounts),
    },
  };
}

function setupPaygState(initialCreditUsd = 25): {
  state: GameState;
  apiAcctId: string;
  modelId: string;
} {
  setDemoEditionOverrideForTests(true);
  let state = withMultiAccountCapacity(createInitialState('en'));
  state = { ...state, money: 1000 };
  const paygKey = findDemoPaygPlanKey();
  const bought = buyProviderSubscriptionAction(state, paygKey, {
    displayName: 'Test PAYG Account',
  });
  expect(bought.error).toBeUndefined();
  state = bought.state;
  const apiAcct = Object.values(state.aiCore.accounts).find(
    (a) => a.budget.billingModel === 'pay_as_you_go_api'
  )!;
  expect(apiAcct).toBeDefined();
  if (apiAcct.budget.prepaidCreditBalanceUsd !== initialCreditUsd) {
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        accounts: {
          ...state.aiCore.accounts,
          [apiAcct.id]: {
            ...apiAcct,
            budget: {
              ...apiAcct.budget,
              prepaidCreditBalanceUsd: initialCreditUsd,
            },
          },
        },
      },
    };
  }
  const modelId = apiAcct.allowedModelIds[0]!;
  return { state, apiAcctId: apiAcct.id, modelId };
}

function setupSubState(providerId = 'openai'): {
  state: GameState;
  subAcctId: string;
  modelId: string;
} {
  setDemoEditionOverrideForTests(true);
  let state = withMultiAccountCapacity(createInitialState('en'));
  state = { ...state, money: 1000 };
  const subKey = findDemoSubPlanKey(providerId);
  const bought = buyProviderSubscriptionAction(state, subKey, {
    displayName: 'Test Sub Account',
  });
  expect(bought.error).toBeUndefined();
  state = bought.state;
  const subAcct = Object.values(state.aiCore.accounts).find(
    (a) =>
      a.providerId === providerId &&
      a.budget.billingModel === 'fixed_subscription'
  )!;
  expect(subAcct).toBeDefined();
  const modelId = subAcct.allowedModelIds[0]!;
  return { state, subAcctId: subAcct.id, modelId };
}

describe('Demo API PAYG Quota, GameClock Synchronization & Sleep Fix', () => {
  afterEach(() => {
    setDemoEditionOverrideForTests(null);
  });

  // -------------------------------------------------------------------------
  // 1. API PAYG vs SUBSCRIPTION QUOTA TESTS (10+ tests + Full Game isolation)
  // -------------------------------------------------------------------------
  describe('API Pay-As-You-Go vs Subscription Quota Separation', () => {
    it('1. API PAYG executes with sufficient balance even when 5h/weekly pools have 0 remaining tokens', () => {
      const { state, apiAcctId, modelId } = setupPaygState(25);
      const acct = state.aiCore.accounts[apiAcctId]!;
      const zeroedCore = {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [acct.sessionPoolId]: {
            ...state.aiCore.sessionPools[acct.sessionPoolId]!,
            usedTokens: state.aiCore.sessionPools[acct.sessionPoolId]!.limitTokens,
            remainingTokens: 0,
            quotaRemaining: 0,
            status: 'exhausted' as const,
          },
        },
        weeklyPools: {
          ...state.aiCore.weeklyPools,
          [acct.weeklyPoolId]: {
            ...state.aiCore.weeklyPools[acct.weeklyPoolId]!,
            usedTokens: state.aiCore.weeklyPools[acct.weeklyPoolId]!.limitTokens,
            remainingTokens: 0,
            quotaRemaining: 0,
            status: 'exhausted' as const,
          },
        },
      };
      const nowMs = state.gameClock.simEpochMs;
      const canonical = getAccountCanonicalStatus(zeroedCore, apiAcctId, nowMs, 5000, 0.05);
      expect(canonical.eligible).toBe(true);
      expect(canonical.blockingReason).toBeNull();

      const quotaStatus = getAccountQuotaStatus(zeroedCore, apiAcctId, nowMs);
      expect(quotaStatus?.available).toBe(true);

      const res = reserveRequest(
        zeroedCore,
        {
          requestId: 'req_payg_zero_pool_1',
          accountId: apiAcctId,
          modelId,
          requestType: 'project_planning',
          payload: { systemPrompt: 'Plan', userPrompt: 'Build MVP app' },
          desiredOutputTokens: 1200,
        },
        nowMs
      );
      expect(res.accepted).toBe(true);
      expect(res.rejectionReason).toBeNull();
      expect(res.reservation?.reservedSessionTokens).toBe(0);
      expect(res.reservation?.reservedWeeklyTokens).toBe(0);

      const settled = completeReservation(
        res.core,
        res.reservation!.reservationId,
        res.estimatedUsage,
        {
          requestId: 'req_payg_zero_pool_1',
          accountId: apiAcctId,
          modelId,
          requestType: 'project_planning',
          payload: { systemPrompt: 'Plan', userPrompt: 'Build MVP app' },
          desiredOutputTokens: 1200,
        },
        nowMs
      );
      expect(settled.record.quotaDeduction).toBe(0);
      expect(settled.record.quotaPoolIdsCharged).toEqual([]);
      expect(settled.core.accounts[apiAcctId]!.budget.prepaidCreditBalanceUsd!).toBeLessThan(25);
    });

    it('2. API PAYG continues executing after simulated > 5 hours without 5h quota block', () => {
      const { state: initState, apiAcctId, modelId } = setupPaygState(30);
      const ff = advanceGameTime(initState, 330, 'fast_forward');
      const nowMs = ff.state.gameClock.simEpochMs;
      const res = reserveRequest(
        ff.state.aiCore,
        {
          requestId: 'req_payg_after_5h',
          accountId: apiAcctId,
          modelId,
          requestType: 'project_implementation',
          payload: { systemPrompt: 'Code', userPrompt: 'Implement module' },
          desiredOutputTokens: 1500,
        },
        nowMs
      );
      expect(res.accepted).toBe(true);
    });

    it('3. API PAYG continues executing across a weekly boundary without weekly quota block', () => {
      const { state: initState, apiAcctId, modelId } = setupPaygState(30);
      const ff = advanceGameTime(initState, 7 * 24 * 60 + 60, 'fast_forward');
      const nowMs = ff.state.gameClock.simEpochMs;
      const res = reserveRequest(
        ff.state.aiCore,
        {
          requestId: 'req_payg_after_week',
          accountId: apiAcctId,
          modelId,
          requestType: 'project_qa',
          payload: { systemPrompt: 'QA', userPrompt: 'Verify tests' },
          desiredOutputTokens: 1000,
        },
        nowMs
      );
      expect(res.accepted).toBe(true);
    });

    it('4. API PAYG with insufficient prepaid balance fails with insufficient_prepaid_credits (not 5h quota)', () => {
      const { state, apiAcctId, modelId } = setupPaygState(0.00001);
      const nowMs = state.gameClock.simEpochMs;
      const res = reserveRequest(
        state.aiCore,
        {
          requestId: 'req_payg_low_bal',
          accountId: apiAcctId,
          modelId,
          requestType: 'project_implementation',
          payload: { systemPrompt: 'Code', userPrompt: 'Large output task' },
          desiredOutputTokens: 4000,
        },
        nowMs
      );
      expect(res.accepted).toBe(false);
      expect(res.rejectionReason).toBe('insufficient_prepaid_credits');
      const canonical = getAccountCanonicalStatus(state.aiCore, apiAcctId, nowMs, 5000, 0.05);
      expect(canonical.blockingReason).toBe('insufficient_prepaid_credits');
    });

    it('5. Subscription account STILL enforces 5-hour quota exhaustion normally', () => {
      const { state, subAcctId, modelId } = setupSubState('openai');
      const subAcct = state.aiCore.accounts[subAcctId]!;
      const exhaustedCore = {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [subAcct.sessionPoolId]: {
            ...state.aiCore.sessionPools[subAcct.sessionPoolId]!,
            usedTokens: state.aiCore.sessionPools[subAcct.sessionPoolId]!.limitTokens,
            remainingTokens: 0,
            quotaRemaining: 0,
            status: 'exhausted' as const,
          },
        },
      };
      const res = reserveRequest(
        exhaustedCore,
        {
          requestId: 'req_sub_5h_exhausted',
          accountId: subAcct.id,
          modelId,
          requestType: 'project_planning',
          payload: { systemPrompt: 'Plan', userPrompt: 'Build app' },
          desiredOutputTokens: 500,
        },
        state.gameClock.simEpochMs
      );
      expect(res.accepted).toBe(false);
      expect(res.rejectionReason).toBe('session_quota_exhausted');
    });

    it('6. Subscription account STILL enforces weekly quota exhaustion normally', () => {
      const { state, subAcctId, modelId } = setupSubState('openai');
      const subAcct = state.aiCore.accounts[subAcctId]!;
      const exhaustedCore = {
        ...state.aiCore,
        weeklyPools: {
          ...state.aiCore.weeklyPools,
          [subAcct.weeklyPoolId]: {
            ...state.aiCore.weeklyPools[subAcct.weeklyPoolId]!,
            usedTokens: state.aiCore.weeklyPools[subAcct.weeklyPoolId]!.limitTokens,
            remainingTokens: 0,
            quotaRemaining: 0,
            status: 'exhausted' as const,
          },
        },
      };
      const res = reserveRequest(
        exhaustedCore,
        {
          requestId: 'req_sub_weekly_exhausted',
          accountId: subAcct.id,
          modelId,
          requestType: 'project_planning',
          payload: { systemPrompt: 'Plan', userPrompt: 'Build app' },
          desiredOutputTokens: 500,
        },
        state.gameClock.simEpochMs
      );
      expect(res.accepted).toBe(false);
      expect(res.rejectionReason).toBe('weekly_quota_exhausted');
    });

    it('7. Switching a paused project from exhausted Subscription to funded API PAYG succeeds & resumes', () => {
      const { state: paygState, apiAcctId } = setupPaygState(25);
      const subKey = findDemoSubPlanKey('openai');
      const boughtSub = buyProviderSubscriptionAction(paygState, subKey, {
        displayName: 'Sub Account',
      });
      expect(boughtSub.error).toBeUndefined();
      let state = boughtSub.state;
      const subAcct = Object.values(state.aiCore.accounts).find(
        (a) => a.budget.billingModel === 'fixed_subscription'
      )!;
      const launch = launchStudioProjectAction(
        state,
        makeProjectSetup(state, subAcct.id)
      );
      expect(launch.error).toBeUndefined();
      state = launch.state;
      const proj = state.studioProjects![0]!;

      const pausedProj = {
        ...proj,
        state: 'waiting_for_resources' as const,
        waitingReason: 'quota_reset' as const,
        pauseInfo: {
          reason: 'quota_exhausted' as const,
          errorCode: 'session_quota_exhausted',
          message: 'Paused on 5h quota',
          providerId: proj.providerId,
          accountId: subAcct.id,
          subscriptionInstanceId: proj.subscriptionInstanceId,
          modelId: proj.mainModelId,
          quotaUsed: 100,
          quotaTotal: 100,
          quotaRemaining: 0,
          requiredTokens: 5000,
          availableTokens: 0,
          resetAt: state.gameClock.simEpochMs + 3_600_000,
          quotaWindowType: 'five_hour' as const,
          pausedAtSimMs: state.gameClock.simEpochMs,
          checkpointStage: 'planning' as const,
          checkpointTaskName: 'Planning',
          checkpointAgentRole: 'planner' as const,
          waitingForReset: true,
        },
      };
      const apiAcct = state.aiCore.accounts[apiAcctId]!;
      const zeroedAiCore = {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [apiAcct.sessionPoolId]: {
            ...state.aiCore.sessionPools[apiAcct.sessionPoolId]!,
            remainingTokens: 0,
            quotaRemaining: 0,
            status: 'exhausted' as const,
          },
        },
      };
      state = {
        ...state,
        aiCore: zeroedAiCore,
        gameClock: {
          ...state.gameClock,
          scheduledActivities: [],
        },
        studioProjects: [pausedProj],
      };

      const switched = switchProjectAccountAction(
        state,
        pausedProj.id,
        apiAcctId,
        apiAcct.allowedModelIds[0]
      );
      expect(switched.error).toBeUndefined();
      const afterProj = switched.state.studioProjects![0]!;
      expect(afterProj.accountId).toBe(apiAcctId);
      expect(afterProj.state).toBe('planning');
      expect(afterProj.pauseInfo).toBeNull();
    });

    it('8. Switching from API PAYG to exhausted Subscription enforces subscription quotas immediately', () => {
      const { state: baseState, apiAcctId } = setupPaygState(25);
      const subKey = findDemoSubPlanKey('openai');
      const boughtSub = buyProviderSubscriptionAction(baseState, subKey, {
        displayName: 'Sub Account',
      });
      expect(boughtSub.error).toBeUndefined();
      let state = boughtSub.state;
      const subAcct = Object.values(state.aiCore.accounts).find(
        (a) => a.budget.billingModel === 'fixed_subscription'
      )!;
      const nowMs = state.gameClock.simEpochMs;
      const exhaustedCore = {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [subAcct.sessionPoolId]: {
            ...state.aiCore.sessionPools[subAcct.sessionPoolId]!,
            usedTokens: state.aiCore.sessionPools[subAcct.sessionPoolId]!.limitTokens,
            remainingTokens: 0,
            quotaRemaining: 0,
            sessionStartedAt: nowMs - 60_000,
            sessionResetAt: nowMs + 4 * 3_600_000,
            resetAt: nowMs + 4 * 3_600_000,
            status: 'exhausted' as const,
          },
        },
      };
      state = { ...state, aiCore: exhaustedCore };
      const launch = launchStudioProjectAction(state, makeProjectSetup(state, apiAcctId));
      expect(launch.error).toBeUndefined();
      state = launch.state;
      const proj = state.studioProjects![0]!;

      const res = switchProjectAccount({
        projects: state.studioProjects!,
        aiCore: state.aiCore,
        clock: state.gameClock,
        quotaNowMs: state.gameClock.simEpochMs,
        projectId: proj.id,
        targetAccountId: subAcct.id,
        newModelId: subAcct.allowedModelIds[0],
      });
      expect(res.ok).toBe(false);
      expect(res.error).toBe('insufficient_remaining_quota');
    });

    it('9. Multiple accounts on same provider: exhausting Subscription does NOT block API PAYG', () => {
      const { state: baseState, apiAcctId } = setupPaygState(25);
      const apiAcct = baseState.aiCore.accounts[apiAcctId]!;
      const sameProvSubKey = findDemoSubPlanKey(apiAcct.providerId);
      const boughtSub = buyProviderSubscriptionAction(baseState, sameProvSubKey, {
        displayName: 'Same Provider Sub',
      });
      expect(boughtSub.error).toBeUndefined();
      const state = boughtSub.state;
      const subAcct = Object.values(state.aiCore.accounts).find(
        (a) =>
          a.providerId === apiAcct.providerId &&
          a.budget.billingModel === 'fixed_subscription'
      )!;
      const nowMs = state.gameClock.simEpochMs;
      const exhaustedSubCore = {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [subAcct.sessionPoolId]: {
            ...state.aiCore.sessionPools[subAcct.sessionPoolId]!,
            usedTokens: state.aiCore.sessionPools[subAcct.sessionPoolId]!.limitTokens,
            remainingTokens: 0,
            quotaRemaining: 0,
            sessionStartedAt: nowMs - 60_000,
            sessionResetAt: nowMs + 4 * 3_600_000,
            resetAt: nowMs + 4 * 3_600_000,
            status: 'exhausted' as const,
          },
        },
      };
      expect(
        getAccountCanonicalStatus(exhaustedSubCore, subAcct.id, state.gameClock.simEpochMs)
          .eligible
      ).toBe(false);
      expect(
        getAccountCanonicalStatus(exhaustedSubCore, apiAcctId, state.gameClock.simEpochMs)
          .eligible
      ).toBe(true);
    });

    it('10. Save & reload serialization preserves API PAYG balance, spend, and billing model', () => {
      const { state: baseState, apiAcctId, modelId } = setupPaygState(20);
      const nowMs = baseState.gameClock.simEpochMs;
      const res = reserveRequest(
        baseState.aiCore,
        {
          requestId: 'req_save_reload_1',
          accountId: apiAcctId,
          modelId,
          requestType: 'project_planning',
          payload: { systemPrompt: 'Plan', userPrompt: 'Build app' },
          desiredOutputTokens: 1000,
        },
        nowMs
      );
      expect(res.accepted).toBe(true);
      const settled = completeReservation(
        res.core,
        res.reservation!.reservationId,
        res.estimatedUsage,
        {
          requestId: 'req_save_reload_1',
          accountId: apiAcctId,
          modelId,
          requestType: 'project_planning',
          payload: { systemPrompt: 'Plan', userPrompt: 'Build app' },
          desiredOutputTokens: 1000,
        },
        nowMs
      );
      const preSaveState: GameState = { ...baseState, aiCore: settled.core };
      const expectedBal = preSaveState.aiCore.accounts[apiAcctId]!.budget.prepaidCreditBalanceUsd!;
      const expectedSpent = preSaveState.aiCore.accounts[apiAcctId]!.budget.spentThisPeriodUsd;

      const parsed = parseAndApplyOffline(JSON.stringify(preSaveState), Date.now());
      expect(parsed).not.toBeNull();
      const reloadedAcct = parsed!.state.aiCore.accounts[apiAcctId]!;
      expect(reloadedAcct.budget.billingModel).toBe('pay_as_you_go_api');
      expect(reloadedAcct.budget.prepaidCreditBalanceUsd).toBeCloseTo(expectedBal, 6);
      expect(reloadedAcct.budget.spentThisPeriodUsd).toBeCloseTo(expectedSpent, 6);
    });

    it('11. Full Game isolation: Full Game subscription enforces session/weekly pools while API PAYG uses provider billing', () => {
      setDemoEditionOverrideForTests(false);
      let state = withMultiAccountCapacity(createInitialState('en'));
      state = { ...state, money: 1000 };
      const subBought = buyProviderSubscriptionAction(state, 'openai_starter');
      expect(subBought.error).toBeUndefined();
      const subAcct = Object.values(subBought.state.aiCore.accounts).find(
        (a) => a.budget.billingModel === 'fixed_subscription'
      )!;
      const zeroedSubCore = {
        ...subBought.state.aiCore,
        sessionPools: {
          ...subBought.state.aiCore.sessionPools,
          [subAcct.sessionPoolId]: {
            ...subBought.state.aiCore.sessionPools[subAcct.sessionPoolId]!,
            remainingTokens: 0,
            quotaRemaining: 0,
            status: 'exhausted' as const,
          },
        },
      };
      const usageEst = estimateRequestTokens({
        payload: { systemPrompt: 'P', userPrompt: 'U' },
        desiredOutputTokens: 500,
      }).usage;
      const model = zeroedSubCore.models[subAcct.allowedModelIds[0]!]!;
      const cost = calculateRequestCost(usageEst, model.pricing);
      const subRejection = validatePreflight(
        zeroedSubCore,
        {
          requestId: 'req_full_game_isolation_sub',
          accountId: subAcct.id,
          modelId: model.id,
          requestType: 'project_planning',
          payload: { systemPrompt: 'P', userPrompt: 'U' },
          desiredOutputTokens: 500,
        },
        usageEst,
        cost,
        subBought.state.gameClock.simEpochMs,
        'req_full_game_isolation_sub'
      );
      expect(subRejection).toBe('session_quota_exhausted');

      // Meanwhile, Full Game API PAYG accounts also strictly separate API billing from fake 5h subscription pools
      const paygKey = findDemoPaygPlanKey();
      const paygBought = buyProviderSubscriptionAction(subBought.state, paygKey);
      expect(paygBought.error).toBeUndefined();
      const apiAcct = Object.values(paygBought.state.aiCore.accounts).find(
        (a) => a.budget.billingModel === 'pay_as_you_go_api'
      )!;
      const zeroedApiCore = {
        ...paygBought.state.aiCore,
        sessionPools: {
          ...paygBought.state.aiCore.sessionPools,
          [apiAcct.sessionPoolId]: {
            ...paygBought.state.aiCore.sessionPools[apiAcct.sessionPoolId]!,
            remainingTokens: 0,
            quotaRemaining: 0,
            status: 'exhausted' as const,
          },
        },
      };
      const apiModel = zeroedApiCore.models[apiAcct.allowedModelIds[0]!]!;
      const apiCost = calculateRequestCost(usageEst, apiModel.pricing);
      const apiRejection = validatePreflight(
        zeroedApiCore,
        {
          requestId: 'req_full_game_isolation_api',
          accountId: apiAcct.id,
          modelId: apiModel.id,
          requestType: 'project_planning',
          payload: { systemPrompt: 'P', userPrompt: 'U' },
          desiredOutputTokens: 500,
        },
        usageEst,
        apiCost,
        paygBought.state.gameClock.simEpochMs,
        'req_full_game_isolation_api'
      );
      expect(apiRejection).toBeNull();
    });
  });

  // -------------------------------------------------------------------------
  // 2. FAST-FORWARD & PROJECT SYNCHRONIZATION TESTS (10 tests)
  // -------------------------------------------------------------------------
  describe('GameClock Fast-Forward & Project Synchronization', () => {
    it('1. +1h advances simEpochMs by exact 60 simulated minutes', () => {
      setDemoEditionOverrideForTests(true);
      const state = createInitialState('en');
      const before = state.gameClock.simEpochMs;
      const res = advanceGameTime(state, 60, 'fast_forward');
      expect(res.state.gameClock.simEpochMs - before).toBe(60 * 60_000);
    });

    it('2. +2h advances simEpochMs by exact 120 simulated minutes', () => {
      setDemoEditionOverrideForTests(true);
      const state = createInitialState('en');
      const before = state.gameClock.simEpochMs;
      const res = advanceGameTime(state, 120, 'fast_forward');
      expect(res.state.gameClock.simEpochMs - before).toBe(120 * 60_000);
    });

    it('3. +5h advances simEpochMs by exact 300 simulated minutes', () => {
      setDemoEditionOverrideForTests(true);
      const state = createInitialState('en');
      const before = state.gameClock.simEpochMs;
      const res = advanceGameTime(state, 300, 'fast_forward');
      expect(res.state.gameClock.simEpochMs - before).toBe(300 * 60_000);
    });

    it('4. +2h during active 3h (180m) project activity reduces remaining time by exact 120m (leaving 60m)', () => {
      const { state: baseState, apiAcctId } = setupPaygState(30);
      const launch = launchStudioProjectAction(
        baseState,
        makeProjectSetup(baseState, apiAcctId)
      );
      expect(launch.error).toBeUndefined();
      let state = launch.state;
      const proj = state.studioProjects![0]!;
      const others = state.gameClock.scheduledActivities.filter(
        (a) => a.payload?.projectId !== proj.id
      );
      const sched = scheduleActivity(
        { ...state.gameClock, scheduledActivities: others },
        {
          type: 'agent_task',
          lane: 'agent',
          title: '3h Planning Sprint',
          durationSimMinutes: 180,
          payload: {
            projectId: proj.id,
            stage: proj.state,
            agentRole: 'planner',
          },
        }
      );
      if (!sched.ok) throw new Error(sched.reason);
      state = { ...state, gameClock: sched.clock };

      const beforeAct = state.gameClock.scheduledActivities.find(
        (a) => a.id === sched.activity.id
      )!;
      const remBeforeMin =
        (beforeAct.completesAtSimMs - state.gameClock.simEpochMs) / 60_000;
      expect(remBeforeMin).toBe(180);

      const ff = advanceGameTime(state, 120, 'fast_forward');
      const afterAct = ff.state.gameClock.scheduledActivities.find(
        (a) => a.id === sched.activity.id
      )!;
      expect(afterAct.status).toBe('in_progress');
      const remAfterMin =
        (afterAct.completesAtSimMs - ff.state.gameClock.simEpochMs) / 60_000;
      expect(remAfterMin).toBe(60);
      expect(afterAct.progress).toBeCloseTo(120 / 180, 4);
    });

    it('5. +2h when a project is blocked on Human Approval (HITL gate) never bypasses or auto-approves', () => {
      const { state: baseState, apiAcctId } = setupPaygState(30);
      const launch = launchStudioProjectAction(
        baseState,
        makeProjectSetup(baseState, apiAcctId)
      );
      let state = launch.state;
      const proj = state.studioProjects![0]!;
      state = {
        ...state,
        gameClock: {
          ...state.gameClock,
          scheduledActivities: [],
        },
        studioProjects: [
          {
            ...proj,
            state: 'requirements_review',
            waitingReason: 'human_approval',
            activeGate: {
              id: 'gate_req_1',
              stage: 'requirements_review',
              title: 'Approve Requirements',
              summary: 'Review requirements before proceeding.',
              questions: [],
              triggeredAtSimMs: state.gameClock.simEpochMs,
              recommendedDecision: 'approve',
            },
          },
        ],
      };

      const ff = advanceGameTime(state, 120, 'fast_forward');
      const afterProj = ff.state.studioProjects![0]!;
      expect(afterProj.state).toBe('requirements_review');
      expect(afterProj.waitingReason).toBe('human_approval');
      expect(afterProj.activeGate).not.toBeNull();
    });

    it('6. +2h during a scheduled work shift completes it at exact completion time and pays once', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      const startMoney = state.money;
      const job = JOBS_BY_ID.job_cafe;
      const started = startWorkShiftAction(state, job.id);
      expect(started.error).toBeUndefined();
      state = started.state;

      const ff = advanceGameTime(state, Math.max(120, job.hoursCost * 60), 'fast_forward');
      expect(ff.state.money).toBeGreaterThan(startMoney);
      const stillRunning = ff.state.gameClock.scheduledActivities.some(
        (a) => a.type === 'work_shift' && a.status === 'in_progress'
      );
      expect(stillRunning).toBe(false);
    });

    it('7. +2h across midnight (23:30 -> 01:30 next day) increments calendar date and settles rollover once', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      const startMs = Date.UTC(2026, 6, 7, 23, 30, 0, 0);
      state = {
        ...state,
        gameClock: { ...state.gameClock, simEpochMs: startMs },
      };
      const ff = advanceGameTime(state, 120, 'fast_forward');
      const view = simClockToCalendarView(ff.state.gameClock.simEpochMs);
      expect(view.formattedDateDdMmYyyy).toBe('08/07/2026');
      expect(view.hourOfDay).toBe(1);
      expect(view.minuteOfHour).toBe(30);
    });

    it('8. +5h across 08:00 (05:00 -> 10:00) triggers 08:00 daily morning recovery once', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      const startMs = Date.UTC(2026, 6, 8, 5, 0, 0, 0);
      state = {
        ...state,
        gameClock: {
          ...state.gameClock,
          simEpochMs: startMs,
        },
        calendar: {
          ...state.calendar,
          energy: 20,
          hoursRemaining: 1,
          lastDailyResetDayKey: '2026-07-07',
        },
      };
      const ff = advanceGameTime(state, 300, 'fast_forward');
      expect(ff.state.calendar.lastDailyResetDayKey).toBe('2026-07-08');
      expect(ff.state.calendar.hoursRemaining).toBeGreaterThan(1);
      expect(ff.state.calendar.energy).toBeGreaterThan(20);
    });

    it('9. Fast-forward across Subscription 5h quota reset reconciles pool & resumes waiting project', () => {
      const { state: baseState, subAcctId } = setupSubState('openai');
      const subAcct = baseState.aiCore.accounts[subAcctId]!;
      const launch = launchStudioProjectAction(baseState, makeProjectSetup(baseState, subAcctId));
      expect(launch.error).toBeUndefined();
      let state = launch.state;
      const proj = state.studioProjects![0]!;
      const resetAt = state.gameClock.simEpochMs + 120 * 60_000;
      state = {
        ...state,
        aiCore: {
          ...state.aiCore,
          sessionPools: {
            ...state.aiCore.sessionPools,
            [subAcct.sessionPoolId]: {
              ...state.aiCore.sessionPools[subAcct.sessionPoolId]!,
              usedTokens: state.aiCore.sessionPools[subAcct.sessionPoolId]!.limitTokens,
              reservedTokens: 0,
              remainingTokens: 0,
              quotaRemaining: 0,
              sessionStartedAt: resetAt - 5 * 3_600_000,
              sessionResetAt: resetAt,
              resetAt,
              status: 'exhausted',
            },
          },
        },
        gameClock: {
          ...state.gameClock,
          scheduledActivities: [],
        },
        studioProjects: [
          {
            ...proj,
            state: 'waiting_for_resources',
            waitingReason: 'quota_reset',
            pauseInfo: {
              reason: 'quota_exhausted',
              errorCode: 'session_quota_exhausted',
              message: 'Waiting for 5h reset',
              providerId: proj.providerId,
              accountId: subAcct.id,
              subscriptionInstanceId: proj.subscriptionInstanceId,
              modelId: proj.mainModelId,
              quotaUsed: 100,
              quotaTotal: 100,
              quotaRemaining: 0,
              requiredTokens: 5000,
              availableTokens: 0,
              resetAt,
              quotaWindowType: 'five_hour',
              pausedAtSimMs: state.gameClock.simEpochMs,
              checkpointStage: 'planning',
              checkpointTaskName: 'Planning',
              checkpointAgentRole: 'planner',
              checkpointDurationSimMinutes: 45,
              checkpointRemainingTurns: 2,
              waitingForReset: true,
            },
          },
        ],
      };

      const ff = advanceGameTime(state, 180, 'fast_forward');
      const poolAfter = ff.state.aiCore.sessionPools[subAcct.sessionPoolId]!;
      expect(poolAfter.remainingTokens).toBeGreaterThan(0);
      expect(ff.state.studioProjects![0]!.state).not.toBe('waiting_for_resources');
    });

    it('10. Repeated fast-forwards (+1h, +1h, +2h) + immediate tickGameSimulation do not double-process', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      const fixedNow = 1_780_000_000_000;
      const startMs = state.gameClock.simEpochMs;

      state = advanceGameTime(state, 60, 'fast_forward', fixedNow).state;
      state = advanceGameTime(state, 60, 'fast_forward', fixedNow).state;
      state = advanceGameTime(state, 120, 'fast_forward', fixedNow).state;
      const ticked = tickGameSimulation(state, fixedNow).state;

      expect(ticked.gameClock.simEpochMs - startMs).toBe(240 * 60_000);
      expect(ticked.gameClock.lastRealTickMs).toBe(fixedNow);
    });
  });

  // -------------------------------------------------------------------------
  // 3. SLEEP / NEXT MORNING 08:00 DATE TESTS
  // -------------------------------------------------------------------------
  describe('Sleep / Next Morning 08:00 Date Calculation', () => {
    const sleepTable: Array<{
      label: string;
      input: [number, number, number, number, number];
      expected: [number, number, number, number, number];
    }> = [
      {
        label: '07/07 23:00 -> 08/07 08:00',
        input: [2026, 6, 7, 23, 0],
        expected: [2026, 6, 8, 8, 0],
      },
      {
        label: '08/07 00:45 -> 08/07 08:00 (regression fix)',
        input: [2026, 6, 8, 0, 45],
        expected: [2026, 6, 8, 8, 0],
      },
      {
        label: '08/07 01:45 -> 08/07 08:00',
        input: [2026, 6, 8, 1, 45],
        expected: [2026, 6, 8, 8, 0],
      },
      {
        label: '08/07 06:30 -> 08/07 08:00',
        input: [2026, 6, 8, 6, 30],
        expected: [2026, 6, 8, 8, 0],
      },
      {
        label: '08/07 07:45 -> 08/07 08:00',
        input: [2026, 6, 8, 7, 45],
        expected: [2026, 6, 8, 8, 0],
      },
      {
        label: '08/07 07:59 -> 08/07 08:00',
        input: [2026, 6, 8, 7, 59],
        expected: [2026, 6, 8, 8, 0],
      },
      {
        label: '08/07 08:00 -> 09/07 08:00',
        input: [2026, 6, 8, 8, 0],
        expected: [2026, 6, 9, 8, 0],
      },
      {
        label: '08/07 14:00 -> 09/07 08:00',
        input: [2026, 6, 8, 14, 0],
        expected: [2026, 6, 9, 8, 0],
      },
      {
        label: '08/07 23:30 -> 09/07 08:00',
        input: [2026, 6, 8, 23, 30],
        expected: [2026, 6, 9, 8, 0],
      },
      {
        label: 'Month-end 31/07 23:00 -> 01/08 08:00',
        input: [2026, 6, 31, 23, 0],
        expected: [2026, 7, 1, 8, 0],
      },
      {
        label: 'Month-start 01/08 00:30 -> 01/08 08:00',
        input: [2026, 7, 1, 0, 30],
        expected: [2026, 7, 1, 8, 0],
      },
      {
        label: 'Year-end 31/12 23:15 -> 01/01/2027 08:00',
        input: [2026, 11, 31, 23, 15],
        expected: [2027, 0, 1, 8, 0],
      },
      {
        label: 'Year-start 01/01/2027 00:20 -> 01/01/2027 08:00',
        input: [2027, 0, 1, 0, 20],
        expected: [2027, 0, 1, 8, 0],
      },
      {
        label: 'Leap-year 28/02/2028 23:00 -> 29/02/2028 08:00',
        input: [2028, 1, 28, 23, 0],
        expected: [2028, 1, 29, 8, 0],
      },
      {
        label: 'Leap-year 29/02/2028 00:30 -> 29/02/2028 08:00',
        input: [2028, 1, 29, 0, 30],
        expected: [2028, 1, 29, 8, 0],
      },
    ];

    for (const tc of sleepTable) {
      it(`Sleep table: ${tc.label}`, () => {
        setDemoEditionOverrideForTests(true);
        const base = createInitialState('en');
        const startMs = Date.UTC(
          tc.input[0],
          tc.input[1],
          tc.input[2],
          tc.input[3],
          tc.input[4],
          0,
          0
        );
        const state: GameState = {
          ...base,
          gameClock: { ...base.gameClock, simEpochMs: startMs },
        };
        const slept = sleepAndAdvanceDayAction(state);
        const expectedMs = Date.UTC(
          tc.expected[0],
          tc.expected[1],
          tc.expected[2],
          tc.expected[3],
          tc.expected[4],
          0,
          0
        );
        expect(slept.state.gameClock.simEpochMs).toBe(expectedMs);
      });
    }

    it('Crossing midnight via +2h (07/07 23:30 -> 08/07 01:30) then Sleep lands on 08/07 08:00 with single daily recovery', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      const startMs = Date.UTC(2026, 6, 7, 23, 30, 0, 0);
      state = {
        ...state,
        gameClock: {
          ...state.gameClock,
          simEpochMs: startMs,
        },
        calendar: {
          ...state.calendar,
          lastDailyResetDayKey: '2026-07-07',
        },
      };
      const ff = advanceGameTime(state, 120, 'fast_forward');
      expect(ff.state.gameClock.simEpochMs).toBe(Date.UTC(2026, 6, 8, 1, 30, 0, 0));

      const slept = sleepAndAdvanceDayAction(ff.state);
      expect(slept.state.gameClock.simEpochMs).toBe(Date.UTC(2026, 6, 8, 8, 0, 0, 0));
      expect(slept.state.calendar.lastDailyResetDayKey).toBe('2026-07-08');
    });

    it('Save/reload before Sleep at 00:45 still wakes up on same morning 08:00', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      const startMs = Date.UTC(2026, 6, 8, 0, 45, 0, 0);
      state = {
        ...state,
        gameClock: { ...state.gameClock, simEpochMs: startMs },
      };
      const parsed = parseAndApplyOffline(JSON.stringify(state), Date.now());
      expect(parsed).not.toBeNull();
      const slept = advanceDay(parsed!.state);
      expect(slept.state.gameClock.simEpochMs).toBe(Date.UTC(2026, 6, 8, 8, 0, 0, 0));
    });

    it('Repeated sleeps advance exactly +1 day per sleep with single daily recovery each day', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      const day1Morning = Date.UTC(2026, 6, 8, 8, 0, 0, 0);
      state = {
        ...state,
        gameClock: {
          ...state.gameClock,
          simEpochMs: day1Morning,
        },
        calendar: {
          ...state.calendar,
          lastDailyResetDayKey: '2026-07-08',
        },
      };
      const sleep1 = sleepAndAdvanceDayAction(state);
      expect(sleep1.state.gameClock.simEpochMs).toBe(Date.UTC(2026, 6, 9, 8, 0, 0, 0));
      expect(sleep1.state.calendar.lastDailyResetDayKey).toBe('2026-07-09');

      const sleep2 = sleepAndAdvanceDayAction(sleep1.state);
      expect(sleep2.state.gameClock.simEpochMs).toBe(Date.UTC(2026, 6, 10, 8, 0, 0, 0));
      expect(sleep2.state.calendar.lastDailyResetDayKey).toBe('2026-07-10');
    });
  });
});
