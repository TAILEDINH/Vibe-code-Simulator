import { AI_PLANS } from '../../data/aiPlans';
import { AIPlanId } from '../../types/game';
import { GAME_CLOCK_TIMEZONE, getWeekWindowBounds, resolveTimeZone } from './clock';
import { EXTENDED_CATALOG_MODELS } from './modelCatalog';
import { MONTHLY_SUBSCRIPTION_MS, SUBSCRIPTION_PLAN_REGISTRY } from './providers';
import {
  FIVE_HOURS_MS,
  derivePoolStatus,
  reconcileAllPools,
  reconcileWeeklyPool,
} from './quotaEngine';
import { createDefaultRouterState } from './router';
import {
  AiAccountState,
  AiCoreState,
  CoreModelSpec,
  FiveHourSessionPool,
  SubscriptionInstance,
  WeeklyQuotaPool,
} from './types';

export const DEFAULT_ACCOUNT_ID = 'acct_primary_studio';
export const DEFAULT_SUBSCRIPTION_ID = 'sub_primary_studio';
export const DEFAULT_SESSION_POOL_ID = 'pool_session_5h_primary';
export const DEFAULT_WEEKLY_POOL_ID = 'pool_weekly_primary';

/**
 * Retired legacy simulated model IDs — kept ONLY for stripping/migrating old saves.
 * Never included in active model catalogs or selectable options.
 */
export const RETIRED_LEGACY_MODEL_IDS = [
  'sparky_basic',
  'muse_design',
  'sentinel_qa',
  'nova_advanced',
] as const;

export interface PlanTokenQuotaConfig {
  sessionMaxTokens: number;
  weeklyMaxTokens: number;
  subscriptionActive: boolean;
  monthlyBudgetUsd: number | null;
  maxConcurrency: number;
}

export const PLAN_TOKEN_QUOTAS: Record<AIPlanId, PlanTokenQuotaConfig> = {
  none: {
    sessionMaxTokens: 0,
    weeklyMaxTokens: 0,
    subscriptionActive: false,
    monthlyBudgetUsd: 0,
    maxConcurrency: 1,
  },
  starter: {
    sessionMaxTokens: 100_000,
    weeklyMaxTokens: 1_000_000,
    subscriptionActive: true,
    monthlyBudgetUsd: 40,
    maxConcurrency: 2,
  },
  pro: {
    sessionMaxTokens: 250_000,
    weeklyMaxTokens: 3_000_000,
    subscriptionActive: true,
    monthlyBudgetUsd: 150,
    maxConcurrency: 4,
  },
  studio: {
    sessionMaxTokens: 600_000,
    weeklyMaxTokens: 8_000_000,
    subscriptionActive: true,
    monthlyBudgetUsd: 400,
    maxConcurrency: 8,
  },
};

/** Canonical active catalog — zero retired fictional models. */
export const FULL_DEFAULT_MODEL_CATALOG: Record<string, CoreModelSpec> = {
  ...EXTENDED_CATALOG_MODELS,
};

const TIER_TO_CANONICAL_MODELS: Record<AIPlanId, string[]> = {
  none: [],
  starter: [
    'openai/gpt-4o-mini',
    'openai/gpt-4.1-mini',
    'openai/gpt-4.1-nano',
    'openai/gpt-5-mini',
  ],
  pro: [
    'openai/gpt-4o',
    'openai/gpt-4o-mini',
    'openai/gpt-4.1',
    'openai/gpt-4.1-mini',
    'openai/gpt-5-mini',
    'openai/codex-mini',
  ],
  studio: Object.keys(EXTENDED_CATALOG_MODELS).filter((id) =>
    id.startsWith('openai/')
  ),
};

export function createDefaultAiCoreState(
  nowMs = Date.now(),
  planId: AIPlanId = 'none',
  timeZone: string = GAME_CLOCK_TIMEZONE
): AiCoreState {
  const validTz = resolveTimeZone(timeZone);

  if (planId === 'none') {
    return {
      timeZone: validTz,
      quotaClockMode: 'simulated_game_clock',
      accountSlots: { currentCapacity: 999, upgradeTier: 0 },
      subscriptions: {},
      accounts: {},
      sessionPools: {},
      weeklyPools: {},
      models: { ...FULL_DEFAULT_MODEL_CATALOG },
      rateEvents: {},
      activeReservations: {},
      router: createDefaultRouterState(),
      ledger: [],
      recordedRequestIds: [],
      nextRequestSeq: 1,
    };
  }

  const cfg = PLAN_TOKEN_QUOTAS[planId];
  const bounds = getWeekWindowBounds(nowMs, validTz);
  const allowedModels = TIER_TO_CANONICAL_MODELS[planId];
  const canonicalPlanId =
    planId === 'starter' ? 'openai_starter' : 'openai_pro';

  const sessionPool: FiveHourSessionPool = {
    id: DEFAULT_SESSION_POOL_ID,
    quotaPoolId: DEFAULT_SESSION_POOL_ID,
    ownerSubscriptionId: DEFAULT_SUBSCRIPTION_ID,
    scope: 'subscription',
    limitTokens: cfg.sessionMaxTokens,
    maxTokens: cfg.sessionMaxTokens,
    usedTokens: 0,
    reservedTokens: 0,
    remainingTokens: cfg.sessionMaxTokens,
    quotaTotal: cfg.sessionMaxTokens,
    quotaUsed: 0,
    quotaRemaining: cfg.sessionMaxTokens,
    resetAt: null,
    quotaWindowType: 'five_hour',
    status: derivePoolStatus(cfg.sessionMaxTokens, cfg.sessionMaxTokens, true),
    windowDurationMs: FIVE_HOURS_MS,
    sessionStartedAt: null,
    sessionResetAt: null,
  };

  const weeklyPool: WeeklyQuotaPool = {
    id: DEFAULT_WEEKLY_POOL_ID,
    quotaPoolId: DEFAULT_WEEKLY_POOL_ID,
    ownerSubscriptionId: DEFAULT_SUBSCRIPTION_ID,
    scope: 'subscription',
    limitTokens: cfg.weeklyMaxTokens,
    maxTokens: cfg.weeklyMaxTokens,
    usedTokens: 0,
    reservedTokens: 0,
    remainingTokens: cfg.weeklyMaxTokens,
    quotaTotal: cfg.weeklyMaxTokens,
    quotaUsed: 0,
    quotaRemaining: cfg.weeklyMaxTokens,
    resetAt: bounds.nextResetAt,
    quotaWindowType: 'weekly',
    status: derivePoolStatus(cfg.weeklyMaxTokens, cfg.weeklyMaxTokens),
    timeZone: validTz,
    weekStartedAt: bounds.weekStartedAt,
    nextResetAt: bounds.nextResetAt,
  };

  const monthlyPrice =
    SUBSCRIPTION_PLAN_REGISTRY[canonicalPlanId]?.monthlyPrice ?? AI_PLANS[planId].weeklyCost;
  const periodEnd = nowMs + MONTHLY_SUBSCRIPTION_MS;

  const subscription: SubscriptionInstance = {
    id: DEFAULT_SUBSCRIPTION_ID,
    subscriptionId: DEFAULT_SUBSCRIPTION_ID,
    providerId: 'openai',
    accountSlotId: 'slot_1',
    accountId: DEFAULT_ACCOUNT_ID,
    planId: canonicalPlanId,
    monthlyPrice,
    billingPeriod: 'monthly',
    startedAt: nowMs,
    currentPeriodStart: nowMs,
    currentPeriodEnd: periodEnd,
    nextBillingAt: periodEnd,
    autoRenewEnabled: true,
    subscriptionStatus: 'active',
    purchasedAtMs: nowMs,
    activatedAtMs: nowMs,
    nextRenewalAtMs: periodEnd,
    status: 'active',
    selectedModelId: allowedModels[0] ?? null,
    entitlements: {
      allowedModelIds: [...allowedModels],
      fiveHourTokenAllowance: cfg.sessionMaxTokens,
      weeklyTokenAllowance: cfg.weeklyMaxTokens,
      rpmLimit: 80,
      tpmLimit: 600_000,
      maxContextRestriction: null,
      maxOutputRestriction: null,
      concurrencyLimit: cfg.maxConcurrency,
      spendingAllowanceUsd: cfg.monthlyBudgetUsd,
    },
    sessionPoolId: DEFAULT_SESSION_POOL_ID,
    weeklyPoolId: DEFAULT_WEEKLY_POOL_ID,
    sharedPoolOwnerSubscriptionId: null,
    health: 'healthy',
    planHistory: [
      {
        timestamp: nowMs,
        fromPlanId: null,
        toPlanId: canonicalPlanId,
        note: 'Initialized AetherMind Labs account & monthly subscription',
      },
    ],
    paymentHistory: [
      {
        id: `pay_${DEFAULT_SUBSCRIPTION_ID}_${nowMs}`,
        timestamp: nowMs,
        amount: monthlyPrice,
        status: 'paid',
        note: `Initial monthly subscription (${SUBSCRIPTION_PLAN_REGISTRY[canonicalPlanId]?.name ?? canonicalPlanId})`,
      },
    ],
    renewalHistory: [
      {
        timestamp: nowMs,
        periodStart: nowMs,
        periodEnd,
        amount: monthlyPrice,
        outcome: 'initial',
      },
    ],
  };

  const account: AiAccountState = {
    id: DEFAULT_ACCOUNT_ID,
    providerId: 'openai',
    servingPlatformId: 'openai_api',
    displayName: 'AetherMind Labs — Account #1',
    planId,
    planKey: canonicalPlanId,
    subscriptionInstanceId: DEFAULT_SUBSCRIPTION_ID,
    status: 'active',
    subscriptionActive: true,
    routingEnabled: true,
    priority: 1,
    purchaseCost: 0,
    weeklyRecurringCost: AI_PLANS[planId].weeklyCost,
    sharedPoolGroupId: null,
    cooldownUntilMs: null,
    failureCount: 0,
    assignedTargets: { projectIds: [], agentIds: [], taskCategories: [] },
    createdAt: nowMs,
    removedAt: null,
    sessionPoolId: DEFAULT_SESSION_POOL_ID,
    weeklyPoolId: DEFAULT_WEEKLY_POOL_ID,
    allowedModelIds: [...allowedModels],
    maxConcurrency: cfg.maxConcurrency,
    activeConcurrency: 0,
    budget: {
      monthlyBudgetUsd: cfg.monthlyBudgetUsd,
      spentThisPeriodUsd: 0,
    },
  };

  return {
    timeZone: validTz,
    quotaClockMode: 'simulated_game_clock',
    accountSlots: { currentCapacity: 999, upgradeTier: 0 },
    subscriptions: { [DEFAULT_SUBSCRIPTION_ID]: subscription },
    accounts: { [DEFAULT_ACCOUNT_ID]: account },
    sessionPools: { [DEFAULT_SESSION_POOL_ID]: sessionPool },
    weeklyPools: { [DEFAULT_WEEKLY_POOL_ID]: weeklyPool },
    models: { ...FULL_DEFAULT_MODEL_CATALOG },
    rateEvents: {},
    activeReservations: {},
    router: createDefaultRouterState(),
    ledger: [],
    recordedRequestIds: [],
    nextRequestSeq: 1,
  };
}

export function syncAccountWithPlan(
  rawCore: AiCoreState,
  planId: AIPlanId,
  nowMs: number
): AiCoreState {
  const core = reconcileAllPools(rawCore, nowMs);
  if (planId === 'none' && !core.accounts[DEFAULT_ACCOUNT_ID]) {
    return core;
  }

  const seededBase =
    core.accounts[DEFAULT_ACCOUNT_ID] &&
    core.sessionPools[DEFAULT_SESSION_POOL_ID] &&
    core.weeklyPools[DEFAULT_WEEKLY_POOL_ID]
      ? core
      : {
          ...createDefaultAiCoreState(nowMs, planId, core.timeZone),
          quotaClockMode: core.quotaClockMode,
          accounts: { ...core.accounts },
          subscriptions: { ...(core.subscriptions ?? {}) },
          sessionPools: { ...core.sessionPools },
          weeklyPools: { ...core.weeklyPools },
          router: core.router,
          ledger: [...core.ledger],
          recordedRequestIds: [...core.recordedRequestIds],
          rateEvents: { ...core.rateEvents },
          nextRequestSeq: core.nextRequestSeq,
        };
  const seeded =
    seededBase.accounts[DEFAULT_ACCOUNT_ID] &&
    seededBase.sessionPools[DEFAULT_SESSION_POOL_ID] &&
    seededBase.weeklyPools[DEFAULT_WEEKLY_POOL_ID]
      ? seededBase
      : {
          ...createDefaultAiCoreState(nowMs, planId, core.timeZone),
          quotaClockMode: core.quotaClockMode,
        };

  const cfg = PLAN_TOKEN_QUOTAS[planId];
  const acct = seeded.accounts[DEFAULT_ACCOUNT_ID];
  const prevSess = seeded.sessionPools[DEFAULT_SESSION_POOL_ID];
  const prevWeek = seeded.weeklyPools[DEFAULT_WEEKLY_POOL_ID];
  const allowedModels = TIER_TO_CANONICAL_MODELS[planId];
  const mappedPlanId =
    planId === 'none'
      ? 'inactive'
      : planId === 'starter'
      ? 'openai_starter'
      : 'openai_pro';

  const nextSessUsed =
    planId === 'none' ? 0 : Math.min(cfg.sessionMaxTokens, prevSess.usedTokens);
  const nextSessRes =
    planId === 'none'
      ? 0
      : Math.min(cfg.sessionMaxTokens - nextSessUsed, prevSess.reservedTokens);
  const nextSessRem =
    planId === 'none'
      ? 0
      : Math.max(0, cfg.sessionMaxTokens - nextSessUsed - nextSessRes);

  const nextWeekUsed =
    planId === 'none' ? 0 : Math.min(cfg.weeklyMaxTokens, prevWeek.usedTokens);
  const nextWeekRes =
    planId === 'none'
      ? 0
      : Math.min(cfg.weeklyMaxTokens - nextWeekUsed, prevWeek.reservedTokens);
  const nextWeekRem =
    planId === 'none'
      ? 0
      : Math.max(0, cfg.weeklyMaxTokens - nextWeekUsed - nextWeekRes);

  const subId = acct.subscriptionInstanceId ?? DEFAULT_SUBSCRIPTION_ID;
  const prevSub = seeded.subscriptions?.[subId];
  const monthlyPrice =
    SUBSCRIPTION_PLAN_REGISTRY[mappedPlanId]?.monthlyPrice ?? AI_PLANS[planId].weeklyCost;
  const periodStart = prevSub?.currentPeriodStart ?? prevSub?.activatedAtMs ?? nowMs;
  const periodEnd = prevSub?.currentPeriodEnd ?? prevSub?.nextBillingAt ?? nowMs + MONTHLY_SUBSCRIPTION_MS;
  const nextStatus = cfg.subscriptionActive ? 'active' : 'paused';

  const updatedSub: SubscriptionInstance = {
    id: subId,
    subscriptionId: subId,
    providerId: 'openai',
    accountSlotId: prevSub?.accountSlotId ?? 'slot_1',
    accountId: DEFAULT_ACCOUNT_ID,
    planId: mappedPlanId,
    monthlyPrice,
    billingPeriod: 'monthly',
    startedAt: prevSub?.startedAt ?? prevSub?.purchasedAtMs ?? nowMs,
    currentPeriodStart: periodStart,
    currentPeriodEnd: periodEnd,
    nextBillingAt: periodEnd,
    autoRenewEnabled: prevSub?.autoRenewEnabled ?? true,
    subscriptionStatus: nextStatus,
    purchasedAtMs: prevSub?.purchasedAtMs ?? nowMs,
    activatedAtMs: nowMs,
    nextRenewalAtMs: periodEnd,
    status: nextStatus,
    selectedModelId:
      prevSub?.selectedModelId && allowedModels.includes(prevSub.selectedModelId)
        ? prevSub.selectedModelId
        : allowedModels[0] ?? null,
    entitlements: {
      allowedModelIds: [...allowedModels],
      fiveHourTokenAllowance: cfg.sessionMaxTokens,
      weeklyTokenAllowance: cfg.weeklyMaxTokens,
      rpmLimit: 80,
      tpmLimit: 600_000,
      maxContextRestriction: null,
      maxOutputRestriction: null,
      concurrencyLimit: cfg.maxConcurrency,
      spendingAllowanceUsd: cfg.monthlyBudgetUsd,
    },
    sessionPoolId: DEFAULT_SESSION_POOL_ID,
    weeklyPoolId: DEFAULT_WEEKLY_POOL_ID,
    sharedPoolOwnerSubscriptionId: null,
    health: cfg.subscriptionActive ? 'healthy' : 'degraded',
    planHistory: [
      ...(prevSub?.planHistory ?? []),
      {
        timestamp: nowMs,
        fromPlanId: prevSub?.planId ?? null,
        toPlanId: mappedPlanId,
        note: `Updated plan to ${SUBSCRIPTION_PLAN_REGISTRY[mappedPlanId]?.name ?? mappedPlanId}`,
      },
    ],
    paymentHistory: prevSub?.paymentHistory ?? [],
    renewalHistory: prevSub?.renewalHistory ?? [],
  };

  return {
    ...seeded,
    subscriptions: {
      ...(seeded.subscriptions ?? {}),
      [subId]: updatedSub,
    },
    accounts: {
      ...seeded.accounts,
      [DEFAULT_ACCOUNT_ID]: {
        ...acct,
        providerId: 'openai',
        servingPlatformId: 'openai_api',
        planId,
        planKey: mappedPlanId,
        subscriptionInstanceId: subId,
        status: cfg.subscriptionActive ? 'active' : 'inactive',
        subscriptionActive: cfg.subscriptionActive,
        weeklyRecurringCost: AI_PLANS[planId].weeklyCost,
        allowedModelIds: [...allowedModels],
        maxConcurrency: cfg.maxConcurrency,
        budget: {
          ...acct.budget,
          monthlyBudgetUsd: cfg.monthlyBudgetUsd,
        },
      },
    },
    sessionPools: {
      ...seeded.sessionPools,
      [DEFAULT_SESSION_POOL_ID]: {
        ...prevSess,
        ownerSubscriptionId: subId,
        limitTokens: cfg.sessionMaxTokens,
        maxTokens: cfg.sessionMaxTokens,
        usedTokens: nextSessUsed,
        reservedTokens: nextSessRes,
        remainingTokens: nextSessRem,
        quotaTotal: cfg.sessionMaxTokens,
        quotaUsed: nextSessUsed,
        quotaRemaining: nextSessRem,
        resetAt: prevSess.sessionResetAt,
        quotaWindowType: 'five_hour',
        status: derivePoolStatus(
          cfg.sessionMaxTokens,
          nextSessRem,
          prevSess.sessionStartedAt === null
        ),
      },
    },
    weeklyPools: {
      ...seeded.weeklyPools,
      [DEFAULT_WEEKLY_POOL_ID]: {
        ...prevWeek,
        ownerSubscriptionId: subId,
        limitTokens: cfg.weeklyMaxTokens,
        maxTokens: cfg.weeklyMaxTokens,
        usedTokens: nextWeekUsed,
        reservedTokens: nextWeekRes,
        remainingTokens: nextWeekRem,
        quotaTotal: cfg.weeklyMaxTokens,
        quotaUsed: nextWeekUsed,
        quotaRemaining: nextWeekRem,
        resetAt: prevWeek.nextResetAt,
        quotaWindowType: 'weekly',
        status: derivePoolStatus(cfg.weeklyMaxTokens, nextWeekRem),
      },
    },
  };
}

export function addBonusWeeklyTokens(
  rawCore: AiCoreState,
  bonusTokens: number,
  nowMs: number,
  targetAccountId?: string
): AiCoreState {
  const core = reconcileAllPools(rawCore, nowMs);
  const acct =
    (targetAccountId ? core.accounts[targetAccountId] : undefined) ??
    core.accounts[DEFAULT_ACCOUNT_ID] ??
    Object.values(core.accounts).find((a) => a.subscriptionActive && !a.removedAt);
  if (!acct) return core;

  const pool = core.weeklyPools[acct.weeklyPoolId];
  if (!pool) return core;

  const bonus = Math.max(0, Math.round(bonusTokens));
  const nextLimit = pool.limitTokens + bonus;
  const updatedPool = reconcileWeeklyPool(
    {
      ...pool,
      limitTokens: nextLimit,
      maxTokens: nextLimit,
    },
    nowMs
  );
  return {
    ...core,
    weeklyPools: {
      ...core.weeklyPools,
      [pool.id]: updatedPool,
    },
  };
}
