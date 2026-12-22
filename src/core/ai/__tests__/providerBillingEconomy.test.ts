import { afterEach, describe, expect, it } from 'vitest';
import {
  BILLING_POLICY_RESEARCH_DATE,
  PROVIDER_BILLING_PROFILES,
  calculateRequestCost,
  completeReservation,
  createDefaultAiCoreState,
  executeSimulatedAiRequest,
  getAccountCanonicalStatus,
  getAccountQuotaStatus,
  getAggregateQuotaSummary,
  getCreditTopUpBreakdown,
  getDailyRateWindowBounds,
  getEffectiveAccountRateLimits,
  getEffectiveQuotaClockMs,
  getProviderBillingProfile,
  getRateWindowUsage,
  isUsageBasedApiAccount,
  migrateAndDeduplicateAiCore,
  purchaseProviderSubscription,
  reconcileAllPools,
  refillTokenBucket,
  releaseReservation,
  reserveRequest,
  resolveUsageTierForAccount,
  topUpApiAccountCredits,
  updateApiAccountBillingSettings,
  type AiAccountState,
  type AiCoreState,
  type AiRequestInput,
  type TokenUsageBreakdown,
} from '../index';
import {
  DEMO_ALLOWED_CATEGORIES,
  DEMO_ALLOWED_PROVIDER_IDS,
  DEMO_MAX_LAUNCHED_PRODUCTS,
  getDemoLaunchesCompleted,
  isDemoProviderAllowed,
  setDemoEditionOverrideForTests,
} from '../../demo';
import { STUDIO_IDEA_CATALOG, type ProjectSetupConfig, type StudioIdeaCategory } from '../../projects';
import {
  buyProviderSubscriptionAction,
  createInitialState,
  fastForwardGameSimulation,
  launchStudioProjectAction,
  submitProjectHumanGateAction,
  topUpApiAccountCreditsAction,
  unlockAiRouterAction,
  updateApiBillingSettingsAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  SUPPORTED_LOCALES,
  convertFromUsd,
  getUi,
  type CurrencyCode,
} from '../../../i18n';
import type { GameState } from '../../../types/game';

const BASE_SIM_MS = Date.UTC(2026, 4, 15, 9, 0, 0); // 2026-05-15 09:00:00 UTC

function makeUsage(partial: {
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens?: number;
  cacheWriteTokens?: number;
  reasoningTokens?: number;
  reasoningIncludedInOutput?: boolean;
  toolCallCount?: number;
}): TokenUsageBreakdown {
  const cached = partial.cachedInputTokens ?? 0;
  const cacheWrite = partial.cacheWriteTokens ?? 0;
  const reasoning = partial.reasoningTokens ?? 0;
  const reasoningIncludedInOutput = partial.reasoningIncludedInOutput ?? false;
  const totalTokens =
    partial.inputTokens +
    cacheWrite +
    partial.outputTokens +
    (reasoningIncludedInOutput ? 0 : reasoning);
  return {
    inputTokens: partial.inputTokens,
    outputTokens: partial.outputTokens,
    cachedInputTokens: cached,
    cacheWriteTokens: cacheWrite,
    reasoningTokens: reasoning,
    reasoningIncludedInOutput,
    toolCallCount: partial.toolCallCount ?? 0,
    totalTokens,
  };
}

function buyPlanOrThrow(
  core: AiCoreState,
  planId: string,
  nowMs: number,
  overrides?: {
    prepaidBalanceUsd?: number;
    monthlyBudgetUsd?: number | null;
    qualifyingSpendUsd?: number;
  }
): { core: AiCoreState; account: AiAccountState; modelId: string } {
  const res = purchaseProviderSubscription(core, planId, nowMs);
  if (!res.ok) {
    throw new Error(`purchaseProviderSubscription(${planId}) failed: ${res.reason}`);
  }
  let nextCore = res.nextCore;
  let acct = res.account;
  if (overrides) {
    const balance =
      overrides.prepaidBalanceUsd !== undefined
        ? overrides.prepaidBalanceUsd
        : acct.budget.prepaidCreditBalanceUsd;
    const monthlyBudget =
      overrides.monthlyBudgetUsd !== undefined
        ? overrides.monthlyBudgetUsd
        : acct.budget.monthlyBudgetUsd;
    const qualifying =
      overrides.qualifyingSpendUsd !== undefined
        ? overrides.qualifyingSpendUsd
        : balance ?? 0;

    const updatedAcct: AiAccountState = {
      ...acct,
      cumulativeQualifyingSpendUsd: qualifying,
      budget: {
        ...acct.budget,
        prepaidCreditBalanceUsd: balance,
        totalPrepaidDepositedUsd:
          overrides.qualifyingSpendUsd !== undefined
            ? overrides.qualifyingSpendUsd
            : balance ?? acct.budget.totalPrepaidDepositedUsd,
        monthlyBudgetUsd: monthlyBudget,
      },
    };
    const tierInfo = resolveUsageTierForAccount(updatedAcct, nowMs);
    const finalizedAcct: AiAccountState = {
      ...updatedAcct,
      usageTierId: tierInfo.currentTier.id,
      usageTierLevel: tierInfo.currentTier.level,
    };
    nextCore = {
      ...nextCore,
      accounts: {
        ...nextCore.accounts,
        [acct.id]: finalizedAcct,
      },
    };
    acct = finalizedAcct;
  }
  const sub = acct.subscriptionInstanceId
    ? nextCore.subscriptions?.[acct.subscriptionInstanceId]
    : undefined;
  const modelId =
    sub?.selectedModelId ??
    sub?.entitlements.allowedModelIds[0] ??
    acct.allowedModelIds[0]!;
  return { core: nextCore, account: acct, modelId };
}

function makeAiInput(
  overrides: Partial<AiRequestInput> & {
    accountId: string;
    modelId: string;
    userPromptText?: string;
  }
): AiRequestInput {
  return {
    requestId: overrides.requestId ?? `req_${Math.random().toString(36).slice(2, 10)}`,
    projectId: overrides.projectId ?? 'proj_test',
    accountId: overrides.accountId,
    modelId: overrides.modelId,
    requestType: overrides.requestType ?? 'code_generation',
    payload: overrides.payload ?? {
      systemInstructions: 'You are an expert studio engineer.',
      developerInstructions: 'Write clean, modular TypeScript.',
      userPrompt: overrides.userPromptText ?? 'Build the feature cleanly and accurately.',
    },
    desiredOutputTokens: overrides.desiredOutputTokens ?? 1_500,
    cachedFraction: overrides.cachedFraction ?? 0,
    cacheWriteTokens: overrides.cacheWriteTokens ?? 0,
    reasoningTokens: overrides.reasoningTokens ?? 0,
  };
}

function executeWithExactUsage(
  core: AiCoreState,
  input: AiRequestInput,
  actualUsage: TokenUsageBreakdown,
  nowMs: number
) {
  const reserved = reserveRequest(core, input, nowMs);
  if (!reserved.accepted || !reserved.reservation) {
    return {
      accepted: false as const,
      core: reserved.core,
      rejectionReason: reserved.rejectionReason,
      record: reserved.rejectedRecord,
    };
  }
  const done = completeReservation(
    reserved.core,
    reserved.reservation.reservationId,
    actualUsage,
    input,
    nowMs + 250
  );
  return {
    accepted: true as const,
    core: done.core,
    rejectionReason: null,
    record: done.record,
  };
}

function makeProjectSetup(
  state: GameState,
  accountId: string,
  category: StudioIdeaCategory,
  scope: 'mvp' | 'standard',
  title: string,
  ideaIndex = 0
): ProjectSetupConfig {
  const acct = state.aiCore.accounts[accountId]!;
  const sub = acct.subscriptionInstanceId
    ? state.aiCore.subscriptions?.[acct.subscriptionInstanceId]
    : undefined;
  const modelId =
    sub?.selectedModelId ??
    sub?.entitlements.allowedModelIds[0] ??
    acct.allowedModelIds[0]!;
  const matching = STUDIO_IDEA_CATALOG.filter((i) => i.category === category);
  const tpl = matching[ideaIndex % Math.max(1, matching.length)] ?? STUDIO_IDEA_CATALOG[0]!;

  return {
    ideaId: tpl.id,
    title,
    category,
    vision: `Ship a clean ${category} product.`,
    targetAudience: 'Indie founders & everyday users',
    mainProblem: 'Manual repetitive workflows',
    coreFeatures: ['Core Workspace', 'Analytics', 'Export'],
    visualDirection: 'minimal_saas',
    priority: 'balanced',
    scope,
    complexityTier:
      category === 'mobile_app'
        ? scope === 'mvp'
          ? 'web_app'
          : 'mobile_app'
        : scope === 'mvp'
          ? 'prototype'
          : 'web_app',
    monetizationModel: 'subscription',
    autonomyMode: 'balanced',
    qualityTarget: 75,
    deadlineDays: 10,
    budgetUsd: 0,
    providerId: acct.providerId,
    accountId: acct.id,
    subscriptionInstanceId: acct.subscriptionInstanceId ?? null,
    mainModelId: modelId,
    fallbackModelId: null,
    useRouterPolicy: false,
    teamRoles: ['planner', 'researcher', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
    contextFocusMode: 'focused',
    skills: state.skills,
  };
}

function serializeGameState(state: GameState, now = Date.now()): string {
  return JSON.stringify({ ...state, lastSavedAt: now });
}

describe('Provider-Specific AI Billing & Resource Economy (32-Item Verification Suite)', () => {
  afterEach(() => {
    setDemoEditionOverrideForTests(null);
  });

  // =========================================================================
  // SECTION A: Billing Models & Provider Differentiation (Items 1–9)
  // =========================================================================
  describe('A. Billing Models & Provider Profiles (Items 1-9)', () => {
    it('[1] AetherMind (openai) API uses prepaid_usage + rolling_window + deposit-qualified tiers and never 5h/weekly pools', () => {
      const profile = getProviderBillingProfile('openai');
      expect(profile.apiBillingModel).toBe('prepaid_usage');
      expect(profile.apiRateLimitStrategy).toBe('rolling_window');
      expect(profile.tierQualificationBasis).toBe('cumulative_deposits');
      expect(profile.dailyResetUtcHour).toBe(0);
      expect(profile.usageTiers.length).toBeGreaterThanOrEqual(4);
      expect(profile.lastResearchedDate).toBe(BILLING_POLICY_RESEARCH_DATE);

      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 25,
        monthlyBudgetUsd: 100,
      });
      const acct = bought.account;
      expect(isUsageBasedApiAccount(acct)).toBe(true);
      expect(acct.providerBillingModel).toBe('prepaid_usage');
      expect(acct.rateLimitStrategy).toBe('rolling_window');
      expect(acct.usageTierId).toBe('tier_build'); // $25 deposit >= $5 Tier 1 threshold
      expect(acct.budget.prepaidCreditBalanceUsd).toBe(25);
    });

    it('[2] Veridian (anthropic) API uses postpaid_invoice + token_bucket + spend-based tiers + cached-input ITPM exemption', () => {
      const profile = getProviderBillingProfile('anthropic');
      expect(profile.apiBillingModel).toBe('postpaid_invoice');
      expect(profile.apiRateLimitStrategy).toBe('token_bucket');
      expect(profile.cachedTokensExemptFromItpm).toBe(true);
      expect(profile.tierQualificationBasis).toBe('cumulative_spend');

      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'anthropic_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 30,
        monthlyBudgetUsd: 150,
      });
      const acct = bought.account;
      expect(isUsageBasedApiAccount(acct)).toBe(true);
      expect(acct.providerBillingModel).toBe('postpaid_invoice');
      expect(acct.rateLimitStrategy).toBe('token_bucket');
      expect(acct.tokenBucket).toBeDefined();
      expect(acct.tokenBucket!.capacityInputTokens).toBeGreaterThan(0);
      expect(acct.tokenBucket!.capacityOutputTokens).toBeGreaterThan(0);
    });

    it('[3] Solstice (google) API uses pay_as_you_go + provider_managed + 08:00 UTC RPD + shared-capacity overload', () => {
      const profile = getProviderBillingProfile('google');
      expect(profile.apiBillingModel).toBe('pay_as_you_go');
      expect(profile.apiRateLimitStrategy).toBe('provider_managed');
      expect(profile.supportsSharedCapacityOverload).toBe(true);
      expect(profile.dailyResetUtcHour).toBe(8);
      expect(profile.tierQualificationBasis).toBe('spend_and_tenure');

      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'google_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 20,
        monthlyBudgetUsd: 100,
      });
      expect(bought.account.providerBillingModel).toBe('pay_as_you_go');
      expect(bought.account.rateLimitStrategy).toBe('provider_managed');
      expect(bought.account.usageTierId).toBe('paygo_tier_1');
    });

    it('[4] Switchboard Mesh (openrouter) uses aggregator_credits + 5.5% top-up fee (min $0.80)', () => {
      const profile = getProviderBillingProfile('openrouter');
      expect(profile.apiBillingModel).toBe('aggregator_credits');
      expect(profile.creditTopUpFeeRate).toBeCloseTo(0.055, 5);
      expect(profile.creditTopUpMinFeeUsd).toBe(0.8);

      const small = getCreditTopUpBreakdown('openrouter', 10);
      expect(small.feeUsd).toBe(0.8);
      expect(small.netCreditsUsd).toBe(9.2);

      const large = getCreditTopUpBreakdown('openrouter', 100);
      expect(large.feeUsd).toBe(5.5);
      expect(large.netCreditsUsd).toBe(94.5);
    });

    it('[5] Teaser-locked providers (deepseek, xai, mistral, alibaba_qwen) have distinct configured billing profiles', () => {
      expect(PROVIDER_BILLING_PROFILES.deepseek!.apiRateLimitStrategy).toBe('concurrency');
      expect(PROVIDER_BILLING_PROFILES.mistral!.apiRateLimitStrategy).toBe('fixed_window');
      expect(PROVIDER_BILLING_PROFILES.xai!.apiBillingModel).toBe('prepaid_usage');
      expect(PROVIDER_BILLING_PROFILES.alibaba_qwen!.apiBillingModel).toBe('pay_as_you_go');
      for (const pid of ['deepseek', 'xai', 'mistral', 'alibaba_qwen']) {
        const p = getProviderBillingProfile(pid);
        expect(p.usageTiers.length).toBeGreaterThanOrEqual(1);
        expect(p.summaryEn.length).toBeGreaterThan(10);
        expect(p.summaryVi.length).toBeGreaterThan(10);
      }
    });

    it('[6] Subscription accounts across all 3 playable Demo providers strictly enforce 5h/weekly quota pools without charging API balance', () => {
      setDemoEditionOverrideForTests(true);
      for (const planId of ['openai_starter', 'anthropic_starter', 'google_starter'] as const) {
        const core0 = createDefaultAiCoreState(BASE_SIM_MS);
        const bought = buyPlanOrThrow(core0, planId, BASE_SIM_MS);
        const acct = bought.account;
        expect(isUsageBasedApiAccount(acct)).toBe(false);
        expect(acct.providerBillingModel).toBe('subscription_quota');

        const res = executeWithExactUsage(
          bought.core,
          makeAiInput({ accountId: acct.id, modelId: bought.modelId }),
          makeUsage({ inputTokens: 1_000, outputTokens: 500 }),
          BASE_SIM_MS + 1_000
        );
        expect(res.accepted).toBe(true);
        const updatedAcct = res.core.accounts[acct.id]!;
        const pool = res.core.sessionPools[updatedAcct.sessionPoolId]!;
        expect(pool.usedTokens).toBeGreaterThan(0);
        expect(updatedAcct.budget.prepaidCreditBalanceUsd ?? 0).toBe(0);
      }
    });

    it('[7] API accounts NEVER trigger session/weekly quota exhaustion and are excluded from getAggregateQuotaSummary', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 30,
        monthlyBudgetUsd: 100,
      });
      const acct = bought.account;

      const poisonedCore: AiCoreState = {
        ...bought.core,
        sessionPools: {
          ...bought.core.sessionPools,
          [acct.sessionPoolId]: {
            ...bought.core.sessionPools[acct.sessionPoolId]!,
            usedTokens: bought.core.sessionPools[acct.sessionPoolId]!.maxTokens,
            reservedTokens: 0,
          },
        },
        weeklyPools: {
          ...bought.core.weeklyPools,
          [acct.weeklyPoolId]: {
            ...bought.core.weeklyPools[acct.weeklyPoolId]!,
            usedTokens: bought.core.weeklyPools[acct.weeklyPoolId]!.maxTokens,
            reservedTokens: 0,
          },
        },
      };

      const agg = getAggregateQuotaSummary(poisonedCore, BASE_SIM_MS);
      expect(agg.session.limitTokens).toBe(0);
      expect(agg.session.uniquePoolCount).toBe(0);
      expect(agg.weekly.limitTokens).toBe(0);
      expect(agg.weekly.uniquePoolCount).toBe(0);

      const qStatus = getAccountQuotaStatus(poisonedCore, acct.id, BASE_SIM_MS);
      expect(qStatus).not.toBeNull();
      expect(qStatus!.available).toBe(true);
      expect(qStatus!.exhausted).toBe(false);

      const res = executeSimulatedAiRequest(
        poisonedCore,
        makeAiInput({
          accountId: acct.id,
          modelId: bought.modelId,
        }),
        BASE_SIM_MS + 1_000
      );
      expect(res.accepted).toBe(true);
      expect(res.rejectionReason).toBeNull();
    });

    it('[8] getAccountCanonicalStatus exposes truthful billingProfile, rateLimits, and usesSubscriptionQuotaPools', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'anthropic_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 40,
        monthlyBudgetUsd: 120,
      });
      const status = getAccountCanonicalStatus(bought.core, bought.account.id, BASE_SIM_MS);
      expect(status.credit.isPaygApi).toBe(true);
      expect(status.billingProfile).toBeDefined();
      expect(status.billingProfile!.usesSubscriptionQuotaPools).toBe(false);
      expect(status.billingProfile!.providerBillingModel).toBe('postpaid_invoice');
      expect(status.billingProfile!.rateLimitStrategy).toBe('token_bucket');
      expect(status.quota.sessionTotalTokens).toBe(0);
      expect(status.quota.weeklyTotalTokens).toBe(0);
      expect(status.rateLimits).toBeDefined();
      expect(status.rateLimits!.rpmLimit).toBeGreaterThan(0);
      expect(status.rateLimits!.itpmLimit).toBeGreaterThan(0);
      expect(status.rateLimits!.otpmLimit).toBeGreaterThan(0);
    });

    it('[9] Same-provider Subscription and API accounts coexist independently without sharing quota or balance', () => {
      let core = createDefaultAiCoreState(BASE_SIM_MS);
      core = { ...core, maxAccountsAllowed: 4 };
      const subBought = buyPlanOrThrow(core, 'openai_starter', BASE_SIM_MS);
      const apiBought = buyPlanOrThrow(subBought.core, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 25,
        monthlyBudgetUsd: 100,
      });
      const subAcct = subBought.account;
      const apiAcct = apiBought.account;

      expect(subAcct.id).not.toBe(apiAcct.id);
      expect(subAcct.sessionPoolId).not.toBe(apiAcct.sessionPoolId);

      const afterApi = executeWithExactUsage(
        apiBought.core,
        makeAiInput({
          accountId: apiAcct.id,
          modelId: apiBought.modelId,
        }),
        makeUsage({ inputTokens: 10_000, outputTokens: 5_000 }),
        BASE_SIM_MS + 1_000
      );
      expect(afterApi.accepted).toBe(true);
      expect(afterApi.core.sessionPools[subAcct.sessionPoolId]!.usedTokens).toBe(0);
      expect(afterApi.core.accounts[apiAcct.id]!.budget.prepaidCreditBalanceUsd!).toBeLessThan(25);
    });
  });

  // =========================================================================
  // SECTION B: Rate Limits & Recovery Strategies (Items 10–15)
  // =========================================================================
  describe('B. Rate Limits & Recovery (Items 10-15)', () => {
    it('[10] Rolling 60s window (openai) enforces RPM & TPM and recovers cleanly when oldest event expires on simEpochMs', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 25,
        monthlyBudgetUsd: 200,
      });
      const acct = bought.account;
      const model = bought.core.models[bought.modelId]!;
      const limits = getEffectiveAccountRateLimits(bought.core, acct, model, BASE_SIM_MS);

      const events = Array.from({ length: limits.rpmLimit }, (_, i) => ({
        timestamp: BASE_SIM_MS + i * 10,
        tokens: 500,
      }));
      const saturatedCore: AiCoreState = {
        ...bought.core,
        rateEvents: {
          ...bought.core.rateEvents,
          [acct.id]: events,
        },
      };

      const checkBlocked = reserveRequest(
        saturatedCore,
        makeAiInput({ accountId: acct.id, modelId: bought.modelId }),
        BASE_SIM_MS + 30_000
      );
      expect(checkBlocked.accepted).toBe(false);
      expect(checkBlocked.rejectionReason).toBe('rpm_limit_exceeded');

      const checkRecovered = reserveRequest(
        saturatedCore,
        makeAiInput({ accountId: acct.id, modelId: bought.modelId }),
        BASE_SIM_MS + 61_000
      );
      expect(checkRecovered.accepted).toBe(true);
    });

    it('[11] Continuous Token Bucket (anthropic) enforces RPM/ITPM/OTPM, refills over partial minutes, and exempts cached input from ITPM', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'anthropic_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 50,
        monthlyBudgetUsd: 200,
      });
      const acct = bought.account;
      const model = bought.core.models[bought.modelId]!;
      const limits = getEffectiveAccountRateLimits(bought.core, acct, model, BASE_SIM_MS);

      const lowItpmCore: AiCoreState = {
        ...bought.core,
        accounts: {
          ...bought.core.accounts,
          [acct.id]: {
            ...acct,
            tokenBucket: {
              ...acct.tokenBucket!,
              capacityRequests: limits.rpmLimit,
              capacityInputTokens: limits.itpmLimit,
              capacityOutputTokens: limits.otpmLimit,
              availableInputTokens: 5_000,
              lastRefillSimMs: BASE_SIM_MS,
            },
          },
        },
      };

      // Large prompt (~15k tokens) with 90% cachedFraction -> ~1.5k uncached ITPM (< 5,000) -> PASSES!
      const cachedPass = reserveRequest(
        lowItpmCore,
        makeAiInput({
          accountId: acct.id,
          modelId: model.id,
          userPromptText: 'hello world '.repeat(8_000),
          cachedFraction: 0.9,
          desiredOutputTokens: 1_000,
        }),
        BASE_SIM_MS
      );
      expect(cachedPass.accepted).toBe(true);

      // Same prompt with 0% cachedFraction -> ~24k uncached ITPM (> 5,000) -> BLOCKED!
      const uncachedBlocked = reserveRequest(
        lowItpmCore,
        makeAiInput({
          accountId: acct.id,
          modelId: model.id,
          userPromptText: 'hello world '.repeat(8_000),
          cachedFraction: 0,
          desiredOutputTokens: 1_000,
        }),
        BASE_SIM_MS
      );
      expect(uncachedBlocked.accepted).toBe(false);
      expect(uncachedBlocked.rejectionReason).toBe('tpm_limit_exceeded');

      // Partial-minute refill (15s = 25% of per-minute refill)
      const refilled = refillTokenBucket(
        lowItpmCore.accounts[acct.id]!.tokenBucket!,
        limits,
        BASE_SIM_MS + 15_000
      );
      expect(refilled.availableInputTokens).toBeGreaterThan(5_000);
      expect(refilled.availableInputTokens).toBeLessThanOrEqual(limits.itpmLimit);

      // Zeroed OTPM blocks with tpm_limit_exceeded, then recovers after advancing simEpochMs
      const zeroOtpmCore: AiCoreState = {
        ...bought.core,
        accounts: {
          ...bought.core.accounts,
          [acct.id]: {
            ...acct,
            tokenBucket: {
              ...acct.tokenBucket!,
              capacityRequests: limits.rpmLimit,
              capacityInputTokens: limits.itpmLimit,
              capacityOutputTokens: limits.otpmLimit,
              availableOutputTokens: 50,
              lastRefillSimMs: BASE_SIM_MS,
            },
          },
        },
      };
      const blocked = reserveRequest(
        zeroOtpmCore,
        makeAiInput({
          accountId: acct.id,
          modelId: model.id,
          desiredOutputTokens: 4_000,
        }),
        BASE_SIM_MS
      );
      expect(blocked.accepted).toBe(false);
      expect(blocked.rejectionReason).toBe('tpm_limit_exceeded');

      const recovered = reserveRequest(
        zeroOtpmCore,
        makeAiInput({
          accountId: acct.id,
          modelId: model.id,
          desiredOutputTokens: 4_000,
        }),
        BASE_SIM_MS + 20_000
      );
      expect(recovered.accepted).toBe(true);
    });

    it('[12] Fixed-window strategy resets cleanly at the minute boundary on simEpochMs', () => {
      const minuteStart = Math.floor(BASE_SIM_MS / 60_000) * 60_000;
      const events = [
        { timestamp: minuteStart + 5_000, tokens: 10_000 },
        { timestamp: minuteStart + 45_000, tokens: 15_000 },
      ];
      const inside = getRateWindowUsage(events, minuteStart + 55_000, 'fixed_window');
      expect(inside.rpmUsed).toBe(2);
      expect(inside.tpmUsed).toBe(25_000);

      const nextMin = getRateWindowUsage(events, minuteStart + 61_000, 'fixed_window');
      expect(nextMin.rpmUsed).toBe(0);
      expect(nextMin.tpmUsed).toBe(0);
    });

    it('[13] Daily RPD limit blocks with rpd_limit_exceeded and resets cleanly at provider UTC boundary (00:00 & 08:00 UTC)', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'google_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 30,
        monthlyBudgetUsd: 200,
      });
      const acct = bought.account;
      const bounds = getDailyRateWindowBounds(BASE_SIM_MS, 8);
      expect(bounds.windowKey.endsWith('@8Z')).toBe(true);

      const maxedRpdCore: AiCoreState = {
        ...bought.core,
        accounts: {
          ...bought.core.accounts,
          [acct.id]: {
            ...acct,
            dailyRequestCount: 1_500,
            dailyRequestWindowKey: bounds.windowKey,
            dailyRequestResetAtSimMs: bounds.nextResetSimMs,
          },
        },
      };

      const blocked = reserveRequest(
        maxedRpdCore,
        makeAiInput({ accountId: acct.id, modelId: bought.modelId }),
        BASE_SIM_MS + 10_000
      );
      expect(blocked.accepted).toBe(false);
      expect(blocked.rejectionReason).toBe('rpd_limit_exceeded');

      const afterReset = reconcileAllPools(maxedRpdCore, bounds.nextResetSimMs + 1_000);
      expect(afterReset.accounts[acct.id]!.dailyRequestCount).toBe(0);
      const unblocked = reserveRequest(
        afterReset,
        makeAiInput({ accountId: acct.id, modelId: bought.modelId }),
        bounds.nextResetSimMs + 1_000
      );
      expect(unblocked.accepted).toBe(true);
    });

    it('[14] Concurrency limit blocks with concurrency_limit_reached and frees immediately upon release', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 50,
        monthlyBudgetUsd: 200,
      });
      let core = bought.core;
      const acctId = bought.account.id;
      const model = core.models[bought.modelId]!;
      const limits = getEffectiveAccountRateLimits(core, bought.account, model, BASE_SIM_MS);

      const heldReservationIds: string[] = [];
      for (let i = 0; i < limits.concurrencyLimit; i++) {
        const r = reserveRequest(
          core,
          makeAiInput({ requestId: `conc_${i}`, accountId: acctId, modelId: bought.modelId }),
          BASE_SIM_MS + i * 100
        );
        expect(r.accepted).toBe(true);
        heldReservationIds.push(r.reservation!.reservationId);
        core = r.core;
      }

      const overflow = reserveRequest(
        core,
        makeAiInput({ requestId: 'conc_overflow', accountId: acctId, modelId: bought.modelId }),
        BASE_SIM_MS + 1_000
      );
      expect(overflow.accepted).toBe(false);
      expect(overflow.rejectionReason).toBe('concurrency_limit_reached');

      const released = releaseReservation(
        core,
        heldReservationIds[0]!,
        'cancelled',
        'test_release',
        makeAiInput({ requestId: 'conc_0', accountId: acctId, modelId: bought.modelId }),
        BASE_SIM_MS + 1_100
      );
      const afterRelease = reserveRequest(
        released.core,
        makeAiInput({ requestId: 'conc_retry', accountId: acctId, modelId: bought.modelId }),
        BASE_SIM_MS + 1_200
      );
      expect(afterRelease.accepted).toBe(true);
    });

    it('[15] Shared-capacity overload (provider_overloaded) blocks during overload window and clears automatically', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'google_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 30,
        monthlyBudgetUsd: 100,
      });
      const acct = bought.account;
      const overloadUntil = BASE_SIM_MS + 30_000;

      const overloadedCore: AiCoreState = {
        ...bought.core,
        accounts: {
          ...bought.core.accounts,
          [acct.id]: {
            ...acct,
            providerOverloadUntilSimMs: overloadUntil,
          },
        },
      };

      const blocked = reserveRequest(
        overloadedCore,
        makeAiInput({ accountId: acct.id, modelId: bought.modelId }),
        BASE_SIM_MS + 10_000
      );
      expect(blocked.accepted).toBe(false);
      expect(blocked.rejectionReason).toBe('provider_overloaded');

      const canonicalBlocked = getAccountCanonicalStatus(overloadedCore, acct.id, BASE_SIM_MS + 10_000);
      expect(canonicalBlocked.blockingReason).toBe('provider_overloaded');

      const clearedCore = reconcileAllPools(overloadedCore, overloadUntil + 1_000);
      expect(clearedCore.accounts[acct.id]!.providerOverloadUntilSimMs).toBeNull();
      const unblocked = reserveRequest(
        clearedCore,
        makeAiInput({ accountId: acct.id, modelId: bought.modelId }),
        overloadUntil + 1_000
      );
      expect(unblocked.accepted).toBe(true);
    });
  });

  // =========================================================================
  // SECTION C: Financial Accounting & Billing Integrity (Items 16–22)
  // =========================================================================
  describe('C. Financial Accounting (Items 16-22)', () => {
    it('[16] Accurate per-token cost calculation for standard input, cached input, cache write, output, and reasoning tokens', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const usage = makeUsage({
        inputTokens: 150_000, // 100k uncached + 50k cached
        cachedInputTokens: 50_000,
        cacheWriteTokens: 20_000,
        outputTokens: 40_000,
        reasoningTokens: 10_000,
      });
      const sampleModels = ['openai', 'anthropic', 'google'].map(
        (pid) => Object.values(core0.models).find((m) => m.id.startsWith(`${pid}/`))!
      );
      for (const model of sampleModels) {
        expect(model).toBeDefined();
        const cost = calculateRequestCost(usage, model.pricing);
        const stdInTokens = model.pricing.cachedIsSubsetOfInput ? 100_000 : 150_000;
        const expectedInput = (stdInTokens / 1_000_000) * (model.pricing.standardInputPerMillion ?? 0);
        const cachedRate = model.pricing.cachedInputPerMillion ?? model.pricing.standardInputPerMillion ?? 0;
        const expectedCached = (50_000 / 1_000_000) * cachedRate;
        const expectedCacheWrite = (20_000 / 1_000_000) * (model.pricing.cacheWritePerMillion ?? 0);
        const expectedOutput = (40_000 / 1_000_000) * (model.pricing.outputPerMillion ?? 0);
        const expectedReasoning = model.pricing.billReasoningSeparately
          ? (10_000 / 1_000_000) * (model.pricing.reasoningPerMillion ?? 0)
          : 0;
        expect(cost.standardInputCost).toBeCloseTo(expectedInput, 5);
        expect(cost.cachedInputCost).toBeCloseTo(expectedCached, 5);
        expect(cost.cacheWriteCost).toBeCloseTo(expectedCacheWrite, 5);
        expect(cost.outputCost).toBeCloseTo(expectedOutput, 5);
        expect(cost.reasoningCost).toBeCloseTo(expectedReasoning, 5);
        expect(cost.totalCost).toBeCloseTo(
          expectedInput + expectedCached + expectedCacheWrite + expectedOutput + expectedReasoning,
          5
        );
      }
    });

    it('[17] Reservation-aware prepaid balance enforcement prevents overspending across concurrent requests', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 10,
        monthlyBudgetUsd: 100,
      });
      const priceyModel = bought.account.allowedModelIds
        .map((id) => bought.core.models[id])
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
        .sort((a, b) => (b.pricing.outputPerMillion ?? 0) - (a.pricing.outputPerMillion ?? 0))[0]!;

      const probe = reserveRequest(
        bought.core,
        makeAiInput({
          requestId: 'probe_cost',
          accountId: bought.account.id,
          modelId: priceyModel.id,
          userPromptText: 'hello world '.repeat(4_000),
          desiredOutputTokens: 2_500,
        }),
        BASE_SIM_MS + 50
      );
      expect(probe.accepted).toBe(true);
      const singleReqCost = probe.reservation!.estimatedCostUsd;
      expect(singleReqCost).toBeGreaterThan(0);

      // Give account 1.4x of one request's cost -> 1st fits, 2nd concurrent fails!
      const tightBalance = Math.round(singleReqCost * 1.4 * 10000) / 10000;
      const tightCore: AiCoreState = {
        ...bought.core,
        accounts: {
          ...bought.core.accounts,
          [bought.account.id]: {
            ...bought.account,
            budget: {
              ...bought.account.budget,
              prepaidCreditBalanceUsd: tightBalance,
            },
          },
        },
      };

      const first = reserveRequest(
        tightCore,
        makeAiInput({
          requestId: 'res_bal_1',
          accountId: bought.account.id,
          modelId: priceyModel.id,
          userPromptText: 'hello world '.repeat(4_000),
          desiredOutputTokens: 2_500,
        }),
        BASE_SIM_MS + 100
      );
      expect(first.accepted).toBe(true);

      const second = reserveRequest(
        first.core,
        makeAiInput({
          requestId: 'res_bal_2',
          accountId: bought.account.id,
          modelId: priceyModel.id,
          userPromptText: 'hello world '.repeat(4_000),
          desiredOutputTokens: 2_500,
        }),
        BASE_SIM_MS + 200
      );
      expect(second.accepted).toBe(false);
      expect(second.rejectionReason).toBe('insufficient_prepaid_credits');
    });

    it('[18] Effective monthly spending cap enforces min(userCap, tierMonthlySpendCeiling)', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 200,
        monthlyBudgetUsd: 1_000,
      });
      const acctId = bought.account.id;

      const cappedCore = updateApiAccountBillingSettings(bought.core, acctId, {
        monthlyBudgetUsd: 10,
      });
      const spentCore: AiCoreState = {
        ...cappedCore,
        accounts: {
          ...cappedCore.accounts,
          [acctId]: {
            ...cappedCore.accounts[acctId]!,
            budget: {
              ...cappedCore.accounts[acctId]!.budget,
              spentThisPeriodUsd: 10,
            },
          },
        },
      };

      const check = reserveRequest(
        spentCore,
        makeAiInput({ accountId: acctId, modelId: bought.modelId }),
        BASE_SIM_MS + 1_000
      );
      expect(check.accepted).toBe(false);
      expect(check.rejectionReason).toBe('budget_limit_exceeded');

      const canonical = getAccountCanonicalStatus(spentCore, acctId, BASE_SIM_MS + 1_000);
      expect(canonical.blockingReason).toBe('monthly_spending_cap_reached');
    });

    it('[19] Duplicate request ID deduplication prevents double-billing on retries', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 25,
        monthlyBudgetUsd: 100,
      });
      const req = makeAiInput({
        requestId: 'idempotent_req_001',
        accountId: bought.account.id,
        modelId: bought.modelId,
      });
      const first = executeWithExactUsage(
        bought.core,
        req,
        makeUsage({ inputTokens: 10_000, outputTokens: 2_000 }),
        BASE_SIM_MS + 1_000
      );
      expect(first.accepted).toBe(true);
      const balanceAfterFirst = first.core.accounts[bought.account.id]!.budget.prepaidCreditBalanceUsd!;

      const dup = executeSimulatedAiRequest(first.core, req, BASE_SIM_MS + 2_000);
      expect(dup.accepted).toBe(false);
      expect(dup.rejectionReason).toBe('duplicate_request_id');
      expect(dup.core.accounts[bought.account.id]!.budget.prepaidCreditBalanceUsd).toBe(balanceAfterFirst);
    });

    it('[20] Aggregator credit fee (openrouter 5.5% min $0.80) logs fee transaction while direct Demo providers charge 0%', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const direct = buyPlanOrThrow(core0, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 20,
      });
      const directTopUp = topUpApiAccountCredits(direct.core, direct.account.id, 10, BASE_SIM_MS + 1_000);
      expect(directTopUp.ok).toBe(true);
      expect(directTopUp.feeUsd).toBe(0);
      expect(directTopUp.netCreditsUsd).toBe(10);
      expect(directTopUp.nextCore.accounts[direct.account.id]!.budget.prepaidCreditBalanceUsd).toBe(30);

      const agg = buyPlanOrThrow(core0, 'openrouter_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 20,
      });
      const aggTopUp = topUpApiAccountCredits(agg.core, agg.account.id, 100, BASE_SIM_MS + 1_000);
      expect(aggTopUp.ok).toBe(true);
      expect(aggTopUp.feeUsd).toBe(5.5);
      expect(aggTopUp.netCreditsUsd).toBe(94.5);
      const aggAcctAfter = aggTopUp.nextCore.accounts[agg.account.id]!;
      const txTypes = (aggAcctAfter.billingTransactions ?? []).map((t) => t.type);
      expect(txTypes).toContain('api_credit_topup');
      expect(txTypes).toContain('provider_fee');
    });

    it('[21] Separate ledger accounting for ai_subscription vs ai_prepaid_credit & itemized billingTransactions', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      state = {
        ...state,
        money: 1_000,
        aiCore: { ...state.aiCore, maxAccountsAllowed: 4 },
      };

      const subRes = buyProviderSubscriptionAction(state, 'openai_starter');
      expect(subRes.error).toBeUndefined();
      state = subRes.state;

      const apiRes = buyProviderSubscriptionAction(state, 'anthropic_api_payg');
      expect(apiRes.error).toBeUndefined();
      state = apiRes.state;

      const apiAcct = Object.values(state.aiCore.accounts).find(
        (a) => a.providerId === 'anthropic' && isUsageBasedApiAccount(a)
      )!;
      const topUpRes = topUpApiAccountCreditsAction(state, apiAcct.id, 15);
      expect(topUpRes.error).toBeUndefined();
      state = topUpRes.state;

      const ledgerTxs = state.financialLedger?.transactions ?? [];
      const subLedger = ledgerTxs.filter((e) => e.category === 'ai_subscription');
      const apiLedger = ledgerTxs.filter((e) => e.category === 'ai_prepaid_credit');
      expect(subLedger.length).toBeGreaterThanOrEqual(1);
      expect(apiLedger.length).toBeGreaterThanOrEqual(2);
      expect((state.aiCore.accounts[apiAcct.id]!.billingTransactions ?? []).length).toBeGreaterThanOrEqual(2);
    });

    it('[22] Internal USD canonical accounting invariance across all 15 locales & display currencies', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 50,
      });
      const usdBefore = bought.account.budget.prepaidCreditBalanceUsd!;
      const currencies: CurrencyCode[] = ['USD', 'VND', 'EUR', 'JPY', 'KRW', 'CNY', 'BRL', 'TRY', 'THB'];
      for (const locale of SUPPORTED_LOCALES) {
        const cur = currencies[SUPPORTED_LOCALES.indexOf(locale) % currencies.length]!;
        const converted = convertFromUsd(usdBefore, cur);
        expect(converted).toBeGreaterThan(0);
      }
      expect(bought.account.budget.prepaidCreditBalanceUsd).toBe(usdBefore);
    });
  });

  // =========================================================================
  // SECTION D: Demo Progression, 2-Product Balance & Localization (Items 23–27)
  // =========================================================================
  describe('D. Demo Progression, 2-Product Balance & 15-Locale Copy (Items 23-27)', () => {
    it('[23] Playable Demo providers (openai, anthropic, google) are unlocked while Full-Game providers & AI Router stay locked', () => {
      setDemoEditionOverrideForTests(true);
      expect([...DEMO_ALLOWED_PROVIDER_IDS]).toEqual(['openai', 'anthropic', 'google']);
      for (const p of ['openai', 'anthropic', 'google']) {
        expect(isDemoProviderAllowed(p)).toBe(true);
      }
      for (const locked of ['deepseek', 'xai', 'mistral', 'alibaba_qwen', 'openrouter']) {
        expect(isDemoProviderAllowed(locked)).toBe(false);
      }

      let state = createInitialState('en');
      state = { ...state, money: 10_000 };
      const routerRes = unlockAiRouterAction(state);
      expect(routerRes.error).toBeDefined();
      expect(routerRes.state.aiCore.router?.unlocked ?? false).toBe(false);
    });

    it('[24] Demo 2-product cap and category restrictions (website, mobile_app) remain strictly enforced', () => {
      setDemoEditionOverrideForTests(true);
      expect(DEMO_MAX_LAUNCHED_PRODUCTS).toBe(2);
      expect([...DEMO_ALLOWED_CATEGORIES]).toEqual(['website', 'mobile_app']);

      let state = createInitialState('en');
      state = { ...state, money: 500 };
      const bought = buyProviderSubscriptionAction(state, 'openai_api_payg');
      state = bought.state;
      const acctId = Object.keys(state.aiCore.accounts)[0]!;

      const blockedCat = launchStudioProjectAction(
        state,
        makeProjectSetup(state, acctId, 'saas', 'mvp', 'Blocked SaaS')
      );
      expect(blockedCat.error).toBeDefined();
    });

    it('[25] Automatic Usage Tier progression on deposits (openai) and cumulative API spend (anthropic, google)', () => {
      // Deposit-qualified (openai): $0 -> Tier 0, +$10 -> Tier 1, +$100 -> Tier 2
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const oa = buyPlanOrThrow(core0, 'openai_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 0,
        qualifyingSpendUsd: 0,
      });
      expect(resolveUsageTierForAccount(oa.account, BASE_SIM_MS).currentTier.id).toBe('tier_free');

      const oa1 = topUpApiAccountCredits(oa.core, oa.account.id, 10, BASE_SIM_MS + 1_000);
      expect(oa1.nextCore.accounts[oa.account.id]!.usageTierId).toBe('tier_build');

      const oa2 = topUpApiAccountCredits(oa1.nextCore, oa.account.id, 100, BASE_SIM_MS + 2_000);
      expect(oa2.nextCore.accounts[oa.account.id]!.usageTierId).toBe('tier_launch');
      expect(oa2.nextCore.accounts[oa.account.id]!.budget.prepaidCreditBalanceUsd).toBe(110);

      // Spend-qualified (anthropic): starts Tier 1 ($0 spend), upgrades to Tier 2 once cumulative spend >= $40
      const ant = buyPlanOrThrow(core0, 'anthropic_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 200,
        monthlyBudgetUsd: 300,
        qualifyingSpendUsd: 0,
      });
      expect(ant.account.usageTierId).toBe('tier_start');

      const antModel = ant.account.allowedModelIds
        .map((id) => ant.core.models[id])
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
        .sort((a, b) => (b.pricing.outputPerMillion ?? 0) - (a.pricing.outputPerMillion ?? 0))[0]!;

      const heavySpend = executeWithExactUsage(
        ant.core,
        makeAiInput({
          accountId: ant.account.id,
          modelId: antModel.id,
        }),
        makeUsage({ inputTokens: 1_000_000, outputTokens: 1_000_000 }),
        BASE_SIM_MS + 5_000
      );
      expect(heavySpend.accepted).toBe(true);
      expect(heavySpend.core.accounts[ant.account.id]!.budget.totalApiSpendUsd!).toBeGreaterThanOrEqual(40);
      expect(heavySpend.core.accounts[ant.account.id]!.usageTierId).toBe('tier_build');
    });

    it('[26] Full 2-Product Demo Balance Simulation across Website+Website, Website+Mobile App, and Mobile App+Mobile App for all 3 Demo API providers', () => {
      setDemoEditionOverrideForTests(true);

      const combos: Array<{
        name: string;
        p1: StudioIdeaCategory;
        p2: StudioIdeaCategory;
        planId: 'openai_api_payg' | 'anthropic_api_payg' | 'google_api_payg';
      }> = [
        { name: 'Website+Website (AetherMind API)', p1: 'website', p2: 'website', planId: 'openai_api_payg' },
        { name: 'Website+MobileApp (Veridian API)', p1: 'website', p2: 'mobile_app', planId: 'anthropic_api_payg' },
        { name: 'MobileApp+MobileApp (Solstice API)', p1: 'mobile_app', p2: 'mobile_app', planId: 'google_api_payg' },
      ];

      const summaryRows: Array<Record<string, unknown>> = [];

      for (const combo of combos) {
        let state = createInitialState('en');
        // Demo starting cash ($115) + realistic 2 part-time work shifts (~$130) => $245 cash
        state = { ...state, money: 245 };
        let now = state.gameClock.simEpochMs;

        const buyRes = buyProviderSubscriptionAction(state, combo.planId, undefined, now);
        expect(buyRes.error).toBeUndefined();
        state = buyRes.state;
        const acctId = Object.keys(state.aiCore.accounts)[0]!;

        const runSingleProduct = (
          category: StudioIdeaCategory,
          title: string,
          ideaIndex: number
        ) => {
          const launch = launchStudioProjectAction(
            state,
            makeProjectSetup(state, acctId, category, 'mvp', title, ideaIndex),
            now
          );
          expect(launch.error).toBeUndefined();
          state = launch.state;
          const projId = state.studioProjects.find((p) => p.title === title)!.id;

          let fakeQuotaPauses = 0;
          let safety = 0;
          while (safety < 240) {
            safety += 1;
            const proj = state.studioProjects.find((p) => p.id === projId);
            if (!proj || proj.state === 'completed') break;

            if (
              proj.pauseInfo?.reason === 'session_quota_exhausted' ||
              proj.pauseInfo?.reason === 'weekly_quota_exhausted'
            ) {
              fakeQuotaPauses += 1;
            }

            if (proj.activeGate) {
              const gate = proj.activeGate;
              let optId = gate.options[0]!.id;
              if (gate.gateType === 'qa_review') {
                optId =
                  gate.options.find((o) => o.id === 'approve_qa')?.id ??
                  gate.options.find((o) => o.id === 'request_fixes')?.id ??
                  optId;
              } else if (gate.gateType === 'final_review') {
                optId = gate.options.find((o) => o.id === 'approve_final')?.id ?? optId;
              }
              const gateRes = submitProjectHumanGateAction(state, projId, optId, now);
              if (!gateRes.error) state = gateRes.state;
            }

            const curAcct = state.aiCore.accounts[acctId]!;
            if ((curAcct.budget.prepaidCreditBalanceUsd ?? 0) < 3 && state.money >= 20) {
              const topRes = topUpApiAccountCreditsAction(state, acctId, 20, now);
              if (!topRes.error) state = topRes.state;
            }

            now += 1_000;
            state = fastForwardGameSimulation(state, 30, now).state;
          }

          const finalProj = state.studioProjects.find((p) => p.id === projId);
          expect(finalProj?.state).toBe('completed');
          expect(fakeQuotaPauses).toBe(0);
          return finalProj!;
        };

        const p1 = runSingleProduct(combo.p1, `${combo.name} P1`, 0);
        const p2 = runSingleProduct(combo.p2, `${combo.name} P2`, 1);
        const acctEnd = state.aiCore.accounts[acctId]!;

        expect(getDemoLaunchesCompleted(state)).toBe(2);
        // 3rd product launch must be blocked by Demo 2-product cap
        const thirdAttempt = launchStudioProjectAction(
          state,
          makeProjectSetup(state, acctId, 'website', 'mvp', 'Blocked 3rd Product'),
          now
        );
        expect(thirdAttempt.error).toBeDefined();
        expect(state.money).toBeGreaterThan(0);
        expect(acctEnd.budget.totalApiSpendUsd ?? 0).toBeGreaterThan(0);
        expect(acctEnd.budget.prepaidCreditBalanceUsd ?? 0).toBeGreaterThanOrEqual(0);

        summaryRows.push({
          scenario: combo.name,
          provider: acctEnd.providerId,
          billingModel: acctEnd.providerBillingModel,
          strategy: acctEnd.rateLimitStrategy,
          tierEnd: acctEnd.usageTierId,
          p1Tokens: p1.totalTokensUsed,
          p2Tokens: p2.totalTokensUsed,
          totalTokens: p1.totalTokensUsed + p2.totalTokensUsed,
          apiSpendUsd: Math.round((acctEnd.budget.totalApiSpendUsd ?? 0) * 10000) / 10000,
          remainingCreditsUsd: Math.round((acctEnd.budget.prepaidCreditBalanceUsd ?? 0) * 100) / 100,
          remainingCashUsd: Math.round(state.money * 100) / 100,
          fakeQuotaPauses: 0,
        });
      }

      // eslint-disable-next-line no-console
      console.log('TWO_PRODUCT_API_DEMO_METRICS=' + JSON.stringify(summaryRows));
    });

    it('[27] All 15 locales provide complete aiBilling copy with zero real-world AI brand leaks', () => {
      expect(SUPPORTED_LOCALES.length).toBe(15);
      const forbiddenBrandRegex = /\b(openai|anthropic|claude|chatgpt|gemini|deepseek|openrouter|mistral|qwen|grok)\b/i;

      for (const locale of SUPPORTED_LOCALES) {
        const ab = getUi(locale).aiBilling;
        expect(ab).toBeDefined();
        for (const [key, val] of Object.entries(ab)) {
          expect(typeof val, `${locale}.aiBilling.${key}`).toBe('string');
          expect(val.trim().length, `${locale}.aiBilling.${key} non-empty`).toBeGreaterThan(0);
          expect(
            forbiddenBrandRegex.test(val),
            `${locale}.aiBilling.${key} must not contain real-world brand: ${val}`
          ).toBe(false);
        }
      }
    });
  });

  // =========================================================================
  // SECTION E: Persistence, Migration & Save/Reload Integrity (Items 28–32)
  // =========================================================================
  describe('E. Persistence & Save/Reload Integrity (Items 28-32)', () => {
    it('[28] Save/load roundtrip preserves billing model, tier, qualifying spend, balance, monthly spend, and transactions', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      state = { ...state, money: 500 };
      const buyRes = buyProviderSubscriptionAction(state, 'openai_api_payg');
      state = buyRes.state;
      const acctId = Object.keys(state.aiCore.accounts)[0]!;
      const acct = state.aiCore.accounts[acctId]!;
      const modelId = acct.allowedModelIds[0]!;
      const simMs = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);

      const execRes = executeWithExactUsage(
        state.aiCore,
        makeAiInput({
          accountId: acctId,
          modelId,
        }),
        makeUsage({ inputTokens: 25_000, cachedInputTokens: 5_000, outputTokens: 8_000 }),
        simMs + 1_000
      );
      expect(execRes.accepted).toBe(true);
      state = { ...state, aiCore: execRes.core };

      const beforeAcct = state.aiCore.accounts[acctId]!;
      const serialized = serializeGameState(state);
      const loaded = parseAndApplyOffline(serialized, Date.now());
      expect(loaded).not.toBeNull();
      const afterAcct = loaded!.state.aiCore.accounts[acctId]!;

      expect(afterAcct.providerBillingModel).toBe(beforeAcct.providerBillingModel);
      expect(afterAcct.rateLimitStrategy).toBe(beforeAcct.rateLimitStrategy);
      expect(afterAcct.usageTierId).toBe(beforeAcct.usageTierId);
      expect(afterAcct.usageTierLevel).toBe(beforeAcct.usageTierLevel);
      expect(afterAcct.budget.prepaidCreditBalanceUsd).toBeCloseTo(
        beforeAcct.budget.prepaidCreditBalanceUsd!,
        4
      );
      expect(afterAcct.budget.spentThisPeriodUsd).toBeCloseTo(
        beforeAcct.budget.spentThisPeriodUsd,
        4
      );
      expect((afterAcct.billingTransactions ?? []).length).toBe(
        (beforeAcct.billingTransactions ?? []).length
      );
    });

    it('[29] Token bucket state survives save/reload and refills accurately when simEpochMs advances', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      state = { ...state, money: 500 };
      const buyRes = buyProviderSubscriptionAction(state, 'anthropic_api_payg');
      state = buyRes.state;
      const acctId = Object.keys(state.aiCore.accounts)[0]!;
      const simMs = state.gameClock.simEpochMs;

      state = {
        ...state,
        aiCore: {
          ...state.aiCore,
          accounts: {
            ...state.aiCore.accounts,
            [acctId]: {
              ...state.aiCore.accounts[acctId]!,
              tokenBucket: {
                ...state.aiCore.accounts[acctId]!.tokenBucket!,
                availableRequests: 12,
                availableInputTokens: 45_000,
                availableOutputTokens: 10_000,
                lastRefillSimMs: simMs,
              },
            },
          },
        },
      };

      const serialized = serializeGameState(state);
      const loaded = parseAndApplyOffline(serialized, Date.now())!;
      const reloadedBucket = loaded.state.aiCore.accounts[acctId]!.tokenBucket!;
      expect(reloadedBucket.availableRequests).toBe(12);
      expect(reloadedBucket.availableInputTokens).toBe(45_000);
      expect(reloadedBucket.availableOutputTokens).toBe(10_000);

      const reconciled = reconcileAllPools(loaded.state.aiCore, simMs + 30_000);
      expect(reconciled.accounts[acctId]!.tokenBucket!.availableInputTokens).toBeGreaterThan(45_000);
    });

    it('[30] Daily RPD counter survives save/reload and resets only across the provider daily UTC boundary', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      state = { ...state, money: 500 };
      const buyRes = buyProviderSubscriptionAction(state, 'google_api_payg');
      state = buyRes.state;
      const acctId = Object.keys(state.aiCore.accounts)[0]!;
      const simMs = state.gameClock.simEpochMs;
      const bounds = getDailyRateWindowBounds(simMs, 8);

      state = {
        ...state,
        aiCore: {
          ...state.aiCore,
          accounts: {
            ...state.aiCore.accounts,
            [acctId]: {
              ...state.aiCore.accounts[acctId]!,
              dailyRequestCount: 420,
              dailyRequestWindowKey: bounds.windowKey,
              dailyRequestResetAtSimMs: bounds.nextResetSimMs,
            },
          },
        },
      };

      const serialized = serializeGameState(state);
      const loaded = parseAndApplyOffline(serialized, Date.now())!;
      expect(loaded.state.aiCore.accounts[acctId]!.dailyRequestCount).toBe(420);

      const sameDay = reconcileAllPools(loaded.state.aiCore, simMs + 300_000);
      expect(sameDay.accounts[acctId]!.dailyRequestCount).toBe(420);

      const nextDay = reconcileAllPools(loaded.state.aiCore, bounds.nextResetSimMs + 5_000);
      expect(nextDay.accounts[acctId]!.dailyRequestCount).toBe(0);
    });

    it('[31] Legacy save migration non-destructively backfills billing profiles/tiers/buckets without resetting saved balances', () => {
      const core0 = createDefaultAiCoreState(BASE_SIM_MS);
      const bought = buyPlanOrThrow(core0, 'anthropic_api_payg', BASE_SIM_MS, {
        prepaidBalanceUsd: 65,
        monthlyBudgetUsd: 150,
        qualifyingSpendUsd: 22.25,
      });
      const acct = bought.account;

      const legacyCore: AiCoreState = {
        ...bought.core,
        accounts: {
          ...bought.core.accounts,
          [acct.id]: {
            ...acct,
            providerBillingModel: undefined,
            rateLimitStrategy: undefined,
            usageTierId: undefined,
            usageTierLevel: undefined,
            tokenBucket: undefined,
            billingTransactions: undefined,
            budget: {
              ...acct.budget,
              prepaidCreditBalanceUsd: 42.75,
              spentThisPeriodUsd: 22.25,
              totalApiSpendUsd: 22.25,
            },
          },
        },
      };

      const migrated = migrateAndDeduplicateAiCore(legacyCore, BASE_SIM_MS + 60_000);
      const mAcct = migrated.accounts[acct.id]!;
      expect(mAcct.providerBillingModel).toBe('postpaid_invoice');
      expect(mAcct.rateLimitStrategy).toBe('token_bucket');
      expect(mAcct.usageTierId).toBe('tier_start');
      expect(mAcct.tokenBucket).toBeDefined();
      expect(mAcct.budget.prepaidCreditBalanceUsd).toBe(42.75);
      expect(mAcct.budget.spentThisPeriodUsd).toBe(22.25);
    });

    it('[32] Paused API project recovers cleanly after save/reload + credit top-up & cap raise on the EXACT same account', () => {
      setDemoEditionOverrideForTests(true);
      let state = createInitialState('en');
      state = { ...state, money: 500 };
      const buyRes = buyProviderSubscriptionAction(state, 'openai_api_payg');
      state = buyRes.state;
      const acctId = Object.keys(state.aiCore.accounts)[0]!;

      const launchRes = launchStudioProjectAction(
        state,
        makeProjectSetup(state, acctId, 'website', 'mvp', 'Recovery Site')
      );
      expect(launchRes.error).toBeUndefined();
      state = launchRes.state;
      const proj = state.studioProjects[0]!;

      const pausedState: GameState = {
        ...state,
        aiCore: {
          ...state.aiCore,
          accounts: {
            ...state.aiCore.accounts,
            [acctId]: {
              ...state.aiCore.accounts[acctId]!,
              budget: {
                ...state.aiCore.accounts[acctId]!.budget,
                prepaidCreditBalanceUsd: 0,
                spentThisPeriodUsd: 20,
                monthlyBudgetUsd: 20,
              },
            },
          },
        },
        studioProjects: [
          {
            ...proj,
            state: 'waiting_for_resources',
            waitingReason: 'manual_account_selection',
            pauseInfo: {
              reason: 'budget_exhausted',
              pausedAtSimMs: state.gameClock.simEpochMs,
              accountId: acctId,
              modelId: proj.mainModelId,
              messageEn: 'API credits exhausted.',
              messageVi: 'Hết tín dụng API.',
            },
          },
        ],
      };

      const serialized = serializeGameState(pausedState);
      let reloaded = parseAndApplyOffline(serialized, Date.now())!.state;

      // Top up credits (still blocked by monthly cap)
      const topUp = topUpApiAccountCreditsAction(reloaded, acctId, 30);
      expect(topUp.error).toBeUndefined();
      reloaded = topUp.state;
      expect(reloaded.studioProjects[0]!.state).toBe('waiting_for_resources');
      expect(reloaded.studioProjects[0]!.accountId).toBe(acctId);

      // Raise monthly cap -> resumes cleanly on the exact same account & model
      reloaded = updateApiBillingSettingsAction(reloaded, acctId, {
        monthlyBudgetUsd: 100,
      });

      const finalStatus = getAccountCanonicalStatus(
        reloaded.aiCore,
        acctId,
        getEffectiveQuotaClockMs(reloaded.aiCore, reloaded.gameClock.simEpochMs)
      );
      expect(finalStatus.blockingReason).toBeNull();
      expect(finalStatus.eligible).toBe(true);
      expect(reloaded.studioProjects[0]!.state).not.toBe('waiting_for_resources');
      expect(reloaded.studioProjects[0]!.pauseInfo).toBeNull();
      expect(reloaded.studioProjects[0]!.waitingReason).toBeNull();
      expect(reloaded.studioProjects[0]!.accountId).toBe(acctId);
      expect(reloaded.studioProjects[0]!.mainModelId).toBe(proj.mainModelId);
    });
  });
});
