import {
  createInitialTokenBucketState,
  getCreditTopUpBreakdown,
  getDailyRateWindowBounds,
  getEffectiveAccountRateLimits,
  getProviderBillingProfile,
  getQualifyingSpendForTier,
  isUsageBasedApiAccount,
  refillTokenBucket,
  resolveAccountBillingModel,
  resolveAccountRateLimitStrategy,
  resolveUsageTierForAccount,
  estimateTokenBucketWaitMs,
} from './billingProfiles';
import { GAME_CLOCK_TIMEZONE, getWeekWindowBounds, resolveTimeZone } from './clock';
import {
  FULL_DEFAULT_MODEL_CATALOG,
  RETIRED_LEGACY_MODEL_IDS,
} from './defaults';
import {
  MONTHLY_SUBSCRIPTION_MS,
  PROVIDER_REGISTRY,
  SUBSCRIPTION_PLAN_REGISTRY,
  getEffectiveSubscriptionPlan,
} from './providers';
import {
  FIVE_HOURS_MS,
  derivePoolStatus,
  getRateWindowUsage,
  reconcileAllPools,
} from './quotaEngine';
import {
  DEFAULT_MODEL_ALIASES,
} from './router';
import { normalizeAiCoreModels } from './modelCatalog';
import { migrateModelLifecycleState } from './modelLifecycle';
import {
  AccountBillingTransaction,
  AccountBlockingReason,
  AccountCanonicalStatus,
  AiAccountState,
  AiCoreState,
  ApiCreditStatus,
  CoreModelSpec,
  FiveHourSessionPool,
  SubscriptionInstance,
  SubscriptionStatus,
  WeeklyQuotaPool,
} from './types';

export interface AccountSlotUpgradeSpec {
  tier: number;
  capacity: number;
  upgradeCost: number;
}

export const ACCOUNT_SLOT_TIERS: AccountSlotUpgradeSpec[] = [
  { tier: 0, capacity: 1, upgradeCost: 0 },
  { tier: 1, capacity: 2, upgradeCost: 180 },
  { tier: 2, capacity: 4, upgradeCost: 420 },
  { tier: 3, capacity: 8, upgradeCost: 900 },
  { tier: 4, capacity: 12, upgradeCost: 1_500 },
  { tier: 5, capacity: 20, upgradeCost: 2_600 },
];

export interface MarketplaceAccountPlan {
  planKey: string;
  canonicalPlanId: string;
  providerId: string;
  servingPlatformId: string;
  displayName: string;
  description: string;
  purchaseCost: number;
  weeklyRecurringCost: number;
  fiveHourLimitTokens: number;
  weeklyLimitTokens: number;
  maxConcurrency: number;
  monthlyBudgetUsd: number | null;
  slotRequirement: number;
  renewalPeriodDays: number;
  /** Model prefixes or explicit IDs granted by this subscription/account. */
  allowedModelIds: string[];
}

function makeMarketplaceEntry(
  planKey: string,
  planId: string,
  displayNameOverride?: string
): MarketplaceAccountPlan {
  const plan = SUBSCRIPTION_PLAN_REGISTRY[planId];
  const provider = PROVIDER_REGISTRY[plan.providerId];
  return {
    planKey,
    canonicalPlanId: planId,
    providerId: plan.providerId,
    servingPlatformId: provider?.defaultServingPlatformId ?? plan.providerId,
    displayName: displayNameOverride ?? plan.name,
    description: plan.description,
    purchaseCost: plan.purchaseCost,
    weeklyRecurringCost: 0,
    fiveHourLimitTokens: plan.fiveHourTokenAllowance,
    weeklyLimitTokens: plan.weeklyTokenAllowance,
    maxConcurrency: plan.concurrencyLimit,
    monthlyBudgetUsd:
      plan.billingModel === 'pay_as_you_go_api'
        ? plan.defaultMonthlySpendingCapUsd ?? plan.spendingAllowanceUsd
        : plan.monthlyPrice,
    slotRequirement: plan.accountSlotRequirement,
    renewalPeriodDays: plan.renewalIntervalDays,
    allowedModelIds: [...plan.includedModelIds],
  };
}

export const ACCOUNT_MARKETPLACE_PLANS: Record<string, MarketplaceAccountPlan> = {
  openai_plus_seat: makeMarketplaceEntry('openai_plus_seat', 'openai_pro', 'AetherMind Pro Dev Account'),
  anthropic_pro_seat: makeMarketplaceEntry('anthropic_pro_seat', 'anthropic_pro', 'Veridian Quill Max Account'),
  google_ai_ultra: makeMarketplaceEntry('google_ai_ultra', 'google_pro', 'Solstice Prism Pro Workspace'),
  deepseek_value_pool: makeMarketplaceEntry('deepseek_value_pool', 'deepseek_pro', 'Kestrel Efficiency Pool'),
  openrouter_gateway: makeMarketplaceEntry('openrouter_gateway', 'openrouter_enterprise', 'Switchboard Multi-Model Gateway'),
  open_labs_cluster: makeMarketplaceEntry('open_labs_cluster', 'llama_pro', 'OpenHerd Fast Cluster'),
};

const LEGACY_ACCOUNT_BRAND_PATTERN =
  /\b(openai|anthropic|google|gemini|claude|gpt|deepseek|xai|grok|mistral|codestral|alibaba|qwen|moonshot|kimi|zhipu|glm|minimax|meta|llama|cohere|command|openrouter|chatgpt)\b/i;

/**
 * Rewrites legacy real-world provider/model account display names from older saves
 * into the new fictional provider/plan display names while preserving account numbering
 * and leaving custom player-named accounts untouched.
 */
export function rebrandLegacyAccountDisplayName(
  displayName: string,
  providerId: string,
  planId?: string
): string {
  if (!displayName || !LEGACY_ACCOUNT_BRAND_PATTERN.test(displayName)) {
    return displayName;
  }
  const provName = PROVIDER_REGISTRY[providerId]?.name ?? 'AI Provider';
  const planName = planId ? SUBSCRIPTION_PLAN_REGISTRY[planId]?.name : undefined;
  const numMatch = displayName.match(/#\s*(\d+)/);
  if (numMatch) {
    return `${provName} — Account #${numMatch[1]}`;
  }
  if (planName) {
    return planName;
  }
  return provName;
}

export const MARKETPLACE_PLAN_LIST = Object.values(ACCOUNT_MARKETPLACE_PLANS);

export function getActiveOwnedAccounts(core: AiCoreState): AiAccountState[] {
  return Object.values(core.accounts).filter(
    (acct) => acct.removedAt === null || acct.removedAt === undefined
  );
}

export function getNextSlotUpgrade(core: AiCoreState): AccountSlotUpgradeSpec | null {
  const curTier = core.accountSlots?.upgradeTier ?? 0;
  return ACCOUNT_SLOT_TIERS.find((t) => t.tier === curTier + 1) ?? null;
}

export function upgradeAccountSlotCapacity(
  core: AiCoreState
): { ok: true; nextCore: AiCoreState; newCapacity: number; cost: number } | { ok: false; reason: string } {
  const nextSpec = getNextSlotUpgrade(core);
  if (!nextSpec) {
    return { ok: false, reason: 'max_slots_reached' };
  }
  return {
    ok: true,
    cost: nextSpec.upgradeCost,
    newCapacity: nextSpec.capacity,
    nextCore: {
      ...core,
      accountSlots: {
        currentCapacity: nextSpec.capacity,
        upgradeTier: nextSpec.tier,
      },
    },
  };
}

/**
 * Adds a purchased AI account & subscription plan.
 * - Enforces slot capacity (`activeOwnedAccounts.length + slotRequirement <= currentCapacity`).
 * - Creates independent 5h & weekly pools by default, OR attaches to an existing shared
 *   organization pool (`sharedWithAccountId`) so shared pools are NEVER double-counted!
 */
export function addPurchasedAccount(
  rawCore: AiCoreState,
  planKey: string,
  nowMs: number,
  options?: {
    accountId?: string;
    displayName?: string;
    sharedWithAccountId?: string;
    priority?: number;
  }
): { ok: true; nextCore: AiCoreState; account: AiAccountState; cost: number } | { ok: false; reason: string } {
  const core = reconcileAllPools(rawCore, nowMs);
  const plan = ACCOUNT_MARKETPLACE_PLANS[planKey];
  if (!plan) {
    return { ok: false, reason: 'plan_not_found' };
  }

  const slots = core.accountSlots ?? { currentCapacity: 1, upgradeTier: 0 };
  const owned = getActiveOwnedAccounts(core);
  if (owned.length + plan.slotRequirement > slots.currentCapacity) {
    return { ok: false, reason: 'account_capacity_full' };
  }

  const seq = owned.length + Object.keys(core.accounts).length + 1;
  const accountId = options?.accountId ?? `acct_${planKey}_${seq}`;
  if (core.accounts[accountId] && !core.accounts[accountId].removedAt) {
    return { ok: false, reason: 'duplicate_account_id' };
  }

  const subscriptionId = `sub_${accountId}`;
  const tz = resolveTimeZone(core.timeZone);
  const bounds = getWeekWindowBounds(nowMs, tz);

  let sessionPoolId: string;
  let weeklyPoolId: string;
  let nextSessionPools = { ...core.sessionPools };
  let nextWeeklyPools = { ...core.weeklyPools };
  let sharedPoolGroupId: string | null = null;
  let sharedOwnerSubId: string | null = null;

  const peer = options?.sharedWithAccountId
    ? core.accounts[options.sharedWithAccountId]
    : undefined;

  if (peer) {
    sessionPoolId = peer.sessionPoolId;
    weeklyPoolId = peer.weeklyPoolId;
    sharedPoolGroupId = peer.sharedPoolGroupId ?? `org_${peer.id}`;
    sharedOwnerSubId = peer.subscriptionInstanceId ?? null;
    if (nextSessionPools[sessionPoolId]) {
      nextSessionPools[sessionPoolId] = {
        ...nextSessionPools[sessionPoolId],
        scope: 'organization',
      };
    }
    if (nextWeeklyPools[weeklyPoolId]) {
      nextWeeklyPools[weeklyPoolId] = {
        ...nextWeeklyPools[weeklyPoolId],
        scope: 'organization',
      };
    }
  } else {
    sessionPoolId = `pool_5h_${accountId}`;
    weeklyPoolId = `pool_wk_${accountId}`;

    const sessionPool: FiveHourSessionPool = {
      id: sessionPoolId,
      quotaPoolId: sessionPoolId,
      ownerSubscriptionId: subscriptionId,
      scope: 'subscription',
      limitTokens: plan.fiveHourLimitTokens,
      maxTokens: plan.fiveHourLimitTokens,
      usedTokens: 0,
      reservedTokens: 0,
      remainingTokens: plan.fiveHourLimitTokens,
      status: derivePoolStatus(plan.fiveHourLimitTokens, plan.fiveHourLimitTokens, true),
      windowDurationMs: FIVE_HOURS_MS,
      sessionStartedAt: null,
      sessionResetAt: null,
    };

    const weeklyPool: WeeklyQuotaPool = {
      id: weeklyPoolId,
      quotaPoolId: weeklyPoolId,
      ownerSubscriptionId: subscriptionId,
      scope: 'subscription',
      limitTokens: plan.weeklyLimitTokens,
      maxTokens: plan.weeklyLimitTokens,
      usedTokens: 0,
      reservedTokens: 0,
      remainingTokens: plan.weeklyLimitTokens,
      status: derivePoolStatus(plan.weeklyLimitTokens, plan.weeklyLimitTokens),
      timeZone: tz,
      weekStartedAt: bounds.weekStartedAt,
      nextResetAt: bounds.nextResetAt,
    };

    nextSessionPools[sessionPoolId] = sessionPool;
    nextWeeklyPools[weeklyPoolId] = weeklyPool;
  }

  const periodEnd = nowMs + MONTHLY_SUBSCRIPTION_MS;
  const subscription: SubscriptionInstance = {
    id: subscriptionId,
    subscriptionId,
    providerId: plan.providerId,
    accountSlotId: `slot_${seq}`,
    accountId,
    planId: plan.planKey,
    monthlyPrice: plan.purchaseCost,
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
    selectedModelId: plan.allowedModelIds[0] ?? null,
    entitlements: {
      allowedModelIds: [...plan.allowedModelIds],
      fiveHourTokenAllowance: plan.fiveHourLimitTokens,
      weeklyTokenAllowance: plan.weeklyLimitTokens,
      rpmLimit: 80,
      tpmLimit: 1_000_000,
      maxContextRestriction: null,
      maxOutputRestriction: null,
      concurrencyLimit: plan.maxConcurrency,
      spendingAllowanceUsd: plan.monthlyBudgetUsd,
    },
    sessionPoolId,
    weeklyPoolId,
    sharedPoolOwnerSubscriptionId: sharedOwnerSubId,
    health: 'healthy',
    planHistory: [
      {
        timestamp: nowMs,
        fromPlanId: null,
        toPlanId: plan.planKey,
        note: 'Purchased monthly account subscription',
      },
    ],
    paymentHistory: [
      {
        id: `pay_${subscriptionId}_${nowMs}`,
        timestamp: nowMs,
        amount: plan.purchaseCost,
        status: 'paid',
        note: `Initial monthly fee (${plan.displayName})`,
      },
    ],
    renewalHistory: [
      {
        timestamp: nowMs,
        periodStart: nowMs,
        periodEnd,
        amount: plan.purchaseCost,
        outcome: 'initial',
      },
    ],
  };

  const account: AiAccountState = {
    id: accountId,
    providerId: plan.providerId,
    servingPlatformId: plan.servingPlatformId,
    displayName: options?.displayName ?? `${plan.displayName} #${seq}`,
    planId: 'studio',
    planKey: plan.planKey,
    subscriptionInstanceId: subscriptionId,
    status: 'active',
    subscriptionActive: true,
    routingEnabled: true,
    priority: options?.priority ?? seq,
    purchaseCost: plan.purchaseCost,
    weeklyRecurringCost: plan.weeklyRecurringCost,
    monthlyRecurringCost: plan.purchaseCost,
    sharedPoolGroupId,
    cooldownUntilMs: null,
    failureCount: 0,
    assignedTargets: { projectIds: [], agentIds: [], taskCategories: [] },
    createdAt: nowMs,
    removedAt: null,
    sessionPoolId,
    weeklyPoolId,
    allowedModelIds: [...plan.allowedModelIds],
    maxConcurrency: plan.maxConcurrency,
    activeConcurrency: 0,
    budget: {
      monthlyBudgetUsd: plan.monthlyBudgetUsd,
      spentThisPeriodUsd: 0,
    },
  };

  return {
    ok: true,
    cost: plan.purchaseCost,
    account,
    nextCore: {
      ...core,
      subscriptions: {
        ...(core.subscriptions ?? {}),
        [subscriptionId]: subscription,
      },
      accounts: {
        ...core.accounts,
        [accountId]: account,
      },
      sessionPools: nextSessionPools,
      weeklyPools: nextWeeklyPools,
    },
  };
}

export function setAccountRoutingEnabled(
  core: AiCoreState,
  accountId: string,
  enabled: boolean
): AiCoreState {
  const acct = core.accounts[accountId];
  if (!acct) return core;
  return {
    ...core,
    accounts: {
      ...core.accounts,
      [accountId]: {
        ...acct,
        routingEnabled: enabled,
      },
    },
  };
}

export function setAccountPriority(
  core: AiCoreState,
  accountId: string,
  priority: number
): AiCoreState {
  const acct = core.accounts[accountId];
  if (!acct) return core;
  return {
    ...core,
    accounts: {
      ...core.accounts,
      [accountId]: {
        ...acct,
        priority: Math.max(1, Math.round(priority)),
      },
    },
  };
}

export function assignAccountTarget(
  core: AiCoreState,
  accountId: string,
  targetType: 'project' | 'agent' | 'taskCategory',
  targetId: string
): AiCoreState {
  const acct = core.accounts[accountId];
  if (!acct) return core;
  const cur = acct.assignedTargets ?? {
    projectIds: [],
    agentIds: [],
    taskCategories: [],
  };
  const nextTargets = {
    projectIds:
      targetType === 'project' && !cur.projectIds.includes(targetId)
        ? [...cur.projectIds, targetId]
        : cur.projectIds,
    agentIds:
      targetType === 'agent' && !cur.agentIds.includes(targetId)
        ? [...cur.agentIds, targetId]
        : cur.agentIds,
    taskCategories:
      targetType === 'taskCategory' && !cur.taskCategories.includes(targetId)
        ? [...cur.taskCategories, targetId]
        : cur.taskCategories,
  };
  return {
    ...core,
    accounts: {
      ...core.accounts,
      [accountId]: {
        ...acct,
        assignedTargets: nextTargets,
      },
    },
  };
}

/**
 * Deactivates/removes an account from active slot capacity while keeping
 * ALL historical UsageRecord entries untouched inside `core.ledger`.
 */
export function deactivateAndRemoveAccount(
  core: AiCoreState,
  accountId: string,
  nowMs: number
): AiCoreState {
  const acct = core.accounts[accountId];
  if (!acct) return core;
  const subId = acct.subscriptionInstanceId;
  const prevSub = subId ? core.subscriptions?.[subId] : undefined;
  return {
    ...core,
    subscriptions:
      subId && prevSub
        ? {
            ...core.subscriptions,
            [subId]: {
              ...prevSub,
              status: 'cancelled',
              health: 'degraded',
            },
          }
        : core.subscriptions,
    accounts: {
      ...core.accounts,
      [accountId]: {
        ...acct,
        status: 'inactive',
        subscriptionActive: false,
        routingEnabled: false,
        removedAt: nowMs,
      },
    },
  };
}

export function computeWeeklyAccountsRecurringCost(core: AiCoreState): number {
  let total = 0;
  for (const acct of getActiveOwnedAccounts(core)) {
    const sub = acct.subscriptionInstanceId
      ? core.subscriptions?.[acct.subscriptionInstanceId]
      : undefined;
    // Monthly subscriptions bill on their own 30-day nextBillingAt schedule, never weekly!
    if (sub && sub.billingPeriod === 'monthly') continue;
    if (acct.subscriptionActive && acct.status === 'active') {
      total += acct.weeklyRecurringCost ?? 0;
    }
  }
  return Math.round(total * 100) / 100;
}

export function computeExtraAccountsWeeklyCost(
  core: AiCoreState,
  primaryAccountId = 'acct_primary_studio'
): number {
  let total = 0;
  for (const acct of getActiveOwnedAccounts(core)) {
    const sub = acct.subscriptionInstanceId
      ? core.subscriptions?.[acct.subscriptionInstanceId]
      : undefined;
    if (sub && sub.billingPeriod === 'monthly') continue;
    if (
      acct.id !== primaryAccountId &&
      acct.subscriptionActive &&
      acct.status === 'active'
    ) {
      total += acct.weeklyRecurringCost ?? 0;
    }
  }
  return Math.round(total * 100) / 100;
}

export function getAccountIndividualUsageStats(core: AiCoreState, accountId: string): {
  requests: number;
  completedRequests: number;
  tokens: number;
  costUsd: number;
} {
  let requests = 0;
  let completedRequests = 0;
  let tokens = 0;
  let costUsd = 0;
  for (const rec of core.ledger) {
    if (rec.accountId !== accountId) continue;
    requests += 1;
    if (rec.status === 'completed') {
      completedRequests += 1;
      tokens += rec.usage.totalTokens;
      costUsd += rec.cost ?? 0;
    }
  }
  return {
    requests,
    completedRequests,
    tokens,
    costUsd: Math.round(costUsd * 1_000_000) / 1_000_000,
  };
}

/**
 * Canonical Provider -> Subscription Plan -> Account Slot -> Subscription Instance -> Quota Pool constructor.
 * - Requires available Account Slot capacity.
 * - Creates ONE SubscriptionInstance owning ONE set of entitlements and quota pools
 *   (or binds to a shared org pool if `sharedWithSubscriptionId` / `sharedWithAccountId` is supplied).
 */
export function purchaseProviderSubscription(
  rawCore: AiCoreState,
  planId: string,
  clockMs: number,
  options?: {
    accountId?: string;
    subscriptionId?: string;
    displayName?: string;
    sharedWithSubscriptionId?: string;
    sharedWithAccountId?: string;
    priority?: number;
  }
):
  | {
      ok: true;
      nextCore: AiCoreState;
      subscription: SubscriptionInstance;
      account: AiAccountState;
      cost: number;
    }
  | { ok: false; reason: string } {
  const core = reconcileAllPools(rawCore, clockMs);
  const plan = getEffectiveSubscriptionPlan(planId);
  const provider = plan ? PROVIDER_REGISTRY[plan.providerId] : undefined;
  if (!plan || !provider) {
    return { ok: false, reason: 'plan_not_found' };
  }

  // Unlimited multi-account purchasing: players may own multiple accounts from
  // the same Provider or across Providers without arbitrary slot caps or Router unlock.
  const owned = getActiveOwnedAccounts(core);
  const sameProviderCount = owned.filter((a) => a.providerId === plan.providerId).length;
  const seq = Object.keys(core.accounts).length + 1;
  const accountId =
    options?.accountId ?? `acct_${plan.providerId}_${sameProviderCount + 1}_${seq}`;
  if (core.accounts[accountId] && !core.accounts[accountId].removedAt) {
    return { ok: false, reason: 'duplicate_account_id' };
  }
  const subscriptionId = options?.subscriptionId ?? `sub_${accountId}`;
  const slotId = `slot_${owned.length + 1}`;
  const tz = resolveTimeZone(core.timeZone);
  const bounds = getWeekWindowBounds(clockMs, tz);

  let sessionPoolId: string;
  let weeklyPoolId: string;
  const nextSessionPools = { ...core.sessionPools };
  const nextWeeklyPools = { ...core.weeklyPools };
  let sharedPoolGroupId: string | null = null;
  let sharedOwnerSubId: string | null = null;

  const peerSub = options?.sharedWithSubscriptionId
    ? core.subscriptions?.[options.sharedWithSubscriptionId]
    : undefined;
  const peerAcct = peerSub
    ? core.accounts[peerSub.accountId]
    : options?.sharedWithAccountId
    ? core.accounts[options.sharedWithAccountId]
    : undefined;

  if (peerAcct) {
    sessionPoolId = peerAcct.sessionPoolId;
    weeklyPoolId = peerAcct.weeklyPoolId;
    sharedPoolGroupId = peerAcct.sharedPoolGroupId ?? `org_${peerAcct.id}`;
    sharedOwnerSubId = peerAcct.subscriptionInstanceId ?? peerSub?.id ?? null;
    if (nextSessionPools[sessionPoolId]) {
      nextSessionPools[sessionPoolId] = {
        ...nextSessionPools[sessionPoolId],
        scope: 'organization',
      };
    }
    if (nextWeeklyPools[weeklyPoolId]) {
      nextWeeklyPools[weeklyPoolId] = {
        ...nextWeeklyPools[weeklyPoolId],
        scope: 'organization',
      };
    }
  } else {
    sessionPoolId = `pool_5h_${subscriptionId}`;
    weeklyPoolId = `pool_wk_${subscriptionId}`;
    const sessLimit = Math.max(0, Math.round(plan.fiveHourTokenAllowance));
    const wkLimit = Math.max(0, Math.round(plan.weeklyTokenAllowance));

    nextSessionPools[sessionPoolId] = {
      id: sessionPoolId,
      quotaPoolId: sessionPoolId,
      ownerSubscriptionId: subscriptionId,
      scope: 'subscription',
      limitTokens: sessLimit,
      maxTokens: sessLimit,
      usedTokens: 0,
      reservedTokens: 0,
      remainingTokens: sessLimit,
      quotaTotal: sessLimit,
      quotaUsed: 0,
      quotaRemaining: sessLimit,
      resetAt: null,
      quotaWindowType: 'five_hour',
      status: derivePoolStatus(sessLimit, sessLimit, true),
      windowDurationMs: Math.max(1_000, plan.resetPolicy.sessionWindowHours * 3_600_000),
      sessionStartedAt: null,
      sessionResetAt: null,
    };

    nextWeeklyPools[weeklyPoolId] = {
      id: weeklyPoolId,
      quotaPoolId: weeklyPoolId,
      ownerSubscriptionId: subscriptionId,
      scope: 'subscription',
      limitTokens: wkLimit,
      maxTokens: wkLimit,
      usedTokens: 0,
      reservedTokens: 0,
      remainingTokens: wkLimit,
      quotaTotal: wkLimit,
      quotaUsed: 0,
      quotaRemaining: wkLimit,
      resetAt: bounds.nextResetAt,
      quotaWindowType: 'weekly',
      status: derivePoolStatus(wkLimit, wkLimit),
      timeZone: tz,
      weekStartedAt: bounds.weekStartedAt,
      nextResetAt: bounds.nextResetAt,
    };
  }

  const periodEnd = clockMs + MONTHLY_SUBSCRIPTION_MS;
  const subscription: SubscriptionInstance = {
    id: subscriptionId,
    subscriptionId,
    providerId: plan.providerId,
    accountSlotId: slotId,
    accountId,
    planId: plan.id,
    monthlyPrice: plan.monthlyPrice,
    billingPeriod: 'monthly',
    startedAt: clockMs,
    currentPeriodStart: clockMs,
    currentPeriodEnd: periodEnd,
    nextBillingAt: periodEnd,
    autoRenewEnabled: true,
    subscriptionStatus: 'active',
    purchasedAtMs: clockMs,
    activatedAtMs: clockMs,
    nextRenewalAtMs: periodEnd,
    status: 'active',
    selectedModelId: plan.includedModelIds[0] ?? null,
    entitlements: {
      allowedModelIds: [...plan.includedModelIds],
      fiveHourTokenAllowance: plan.fiveHourTokenAllowance,
      weeklyTokenAllowance: plan.weeklyTokenAllowance,
      rpmLimit: plan.rpmLimit,
      tpmLimit: plan.tpmLimit,
      maxContextRestriction: plan.maxContextRestriction,
      maxOutputRestriction: plan.maxOutputRestriction,
      concurrencyLimit: plan.concurrencyLimit,
      spendingAllowanceUsd: plan.spendingAllowanceUsd,
    },
    sessionPoolId,
    weeklyPoolId,
    sharedPoolOwnerSubscriptionId: sharedOwnerSubId,
    health: 'healthy',
    planHistory: [
      {
        timestamp: clockMs,
        fromPlanId: null,
        toPlanId: plan.id,
        note: `Purchased monthly subscription ${plan.name} on ${provider.name}`,
      },
    ],
    paymentHistory: [
      {
        id: `pay_${subscriptionId}_${clockMs}`,
        timestamp: clockMs,
        amount: plan.monthlyPrice,
        status: 'paid',
        note: `Initial monthly subscription (${plan.name})`,
      },
    ],
    renewalHistory: [
      {
        timestamp: clockMs,
        periodStart: clockMs,
        periodEnd,
        amount: plan.monthlyPrice,
        outcome: 'initial',
      },
    ],
  };

  const isPaygPlan = plan.billingModel === 'pay_as_you_go_api';
  const billingProfile = getProviderBillingProfile(plan.providerId);
  const initialGrossDeposit = isPaygPlan
    ? Math.max(0, plan.initialPrepaidCreditUsd ?? plan.purchaseCost)
    : 0;
  const initialTopUpBreakdown = isPaygPlan
    ? getCreditTopUpBreakdown(plan.providerId, initialGrossDeposit)
    : null;
  const dailyBounds = getDailyRateWindowBounds(clockMs, billingProfile.dailyResetUtcHour);
  const initialTransactions: AccountBillingTransaction[] = [];
  if (isPaygPlan && initialTopUpBreakdown) {
    initialTransactions.push({
      id: `tx_init_${accountId}_${clockMs}`,
      timestampSimMs: clockMs,
      type: 'api_credit_topup',
      accountId,
      providerId: plan.providerId,
      amountUsd: initialTopUpBreakdown.netCreditsUsd,
      balanceAfterUsd: initialTopUpBreakdown.netCreditsUsd,
      noteEn: `Initial API credit deposit (${plan.name})`,
      noteVi: `Nạp tín dụng API ban đầu (${plan.name})`,
    });
    if (initialTopUpBreakdown.feeUsd > 0) {
      initialTransactions.push({
        id: `tx_init_fee_${accountId}_${clockMs}`,
        timestampSimMs: clockMs,
        type: 'provider_fee',
        accountId,
        providerId: plan.providerId,
        amountUsd: -initialTopUpBreakdown.feeUsd,
        balanceAfterUsd: initialTopUpBreakdown.netCreditsUsd,
        noteEn: `Platform credit purchase fee (${(initialTopUpBreakdown.feeRate * 100).toFixed(1)}%)`,
        noteVi: `Phí nạp tín dụng nền tảng (${(initialTopUpBreakdown.feeRate * 100).toFixed(1)}%)`,
      });
    }
  } else {
    initialTransactions.push({
      id: `tx_sub_${accountId}_${clockMs}`,
      timestampSimMs: clockMs,
      type: 'subscription_purchase',
      accountId,
      providerId: plan.providerId,
      amountUsd: -plan.monthlyPrice,
      balanceAfterUsd: null,
      noteEn: `Activated monthly subscription (${plan.name})`,
      noteVi: `Kích hoạt gói thuê bao tháng (${plan.name})`,
    });
  }

  const baseAccount: AiAccountState = {
    id: accountId,
    providerId: plan.providerId,
    servingPlatformId: provider.defaultServingPlatformId,
    displayName:
      options?.displayName ??
      `${provider.name} — Account #${sameProviderCount + 1}`,
    planId: 'studio',
    planKey: plan.id,
    subscriptionInstanceId: subscriptionId,
    status: 'active',
    subscriptionActive: true,
    routingEnabled: true,
    priority: options?.priority ?? seq,
    purchaseCost: plan.monthlyPrice,
    weeklyRecurringCost: 0,
    monthlyRecurringCost: plan.monthlyPrice,
    sharedPoolGroupId,
    cooldownUntilMs: null,
    failureCount: 0,
    assignedTargets: { projectIds: [], agentIds: [], taskCategories: [] },
    createdAt: clockMs,
    removedAt: null,
    sessionPoolId,
    weeklyPoolId,
    allowedModelIds: [...plan.includedModelIds],
    maxConcurrency: plan.concurrencyLimit,
    activeConcurrency: 0,
    budget: isPaygPlan
      ? {
          billingModel: 'pay_as_you_go_api',
          monthlyBudgetUsd:
            plan.defaultMonthlySpendingCapUsd ?? plan.spendingAllowanceUsd ?? 350,
          spentThisPeriodUsd: 0,
          prepaidCreditBalanceUsd: initialTopUpBreakdown?.netCreditsUsd ?? initialGrossDeposit,
          totalPrepaidDepositedUsd: initialGrossDeposit,
          totalApiSpendUsd: 0,
          autoRechargeEnabled: false,
          autoRechargeThresholdUsd: 25,
          autoRechargeAmountUsd: 100,
        }
      : {
          billingModel: 'fixed_subscription',
          monthlyBudgetUsd: null,
          spentThisPeriodUsd: 0,
        },
    providerBillingModel: isPaygPlan ? billingProfile.apiBillingModel : 'subscription_quota',
    rateLimitStrategy: isPaygPlan
      ? billingProfile.apiRateLimitStrategy
      : billingProfile.apiRateLimitStrategy === 'token_bucket'
      ? 'token_bucket'
      : 'rolling_window',
    dailyRequestCount: 0,
    dailyRequestWindowKey: dailyBounds.windowKey,
    dailyRequestResetAtSimMs: dailyBounds.nextResetSimMs,
    providerOverloadUntilSimMs: null,
    billingTransactions: initialTransactions,
  };

  const tierInfo = resolveUsageTierForAccount(baseAccount, clockMs);
  const coreWithSub: AiCoreState = {
    ...core,
    subscriptions: {
      ...(core.subscriptions ?? {}),
      [subscriptionId]: subscription,
    },
  };
  const effLimits = getEffectiveAccountRateLimits(coreWithSub, baseAccount, null, clockMs);
  const account: AiAccountState = {
    ...baseAccount,
    usageTierId: tierInfo.currentTier.id,
    usageTierLevel: tierInfo.currentTier.level,
    cumulativeQualifyingSpendUsd: tierInfo.qualifyingSpendUsd,
    maxConcurrency: isPaygPlan
      ? Math.max(plan.concurrencyLimit, tierInfo.currentTier.concurrencyLimit)
      : plan.concurrencyLimit,
    tokenBucket:
      baseAccount.rateLimitStrategy === 'token_bucket'
        ? createInitialTokenBucketState(effLimits, clockMs)
        : null,
  };

  return {
    ok: true,
    cost: plan.purchaseCost,
    subscription,
    account,
    nextCore: {
      ...core,
      subscriptions: {
        ...(core.subscriptions ?? {}),
        [subscriptionId]: subscription,
      },
      accounts: {
        ...core.accounts,
        [accountId]: account,
      },
      sessionPools: nextSessionPools,
      weeklyPools: nextWeeklyPools,
    },
  };
}

export function renameAiAccount(
  core: AiCoreState,
  accountId: string,
  newDisplayName: string
): AiCoreState {
  const acct = core.accounts[accountId];
  const trimmed = newDisplayName.trim();
  if (!acct || !trimmed) return core;
  return {
    ...core,
    accounts: {
      ...core.accounts,
      [accountId]: {
        ...acct,
        displayName: trimmed,
      },
    },
  };
}

export function topUpApiAccountCredits(
  core: AiCoreState,
  accountId: string,
  amountUsd: number,
  nowMs?: number
): {
  ok: boolean;
  nextCore: AiCoreState;
  addedUsd: number;
  netCreditsUsd?: number;
  feeUsd?: number;
  reason?: string;
} {
  const acct = core.accounts[accountId];
  if (!acct) return { ok: false, nextCore: core, addedUsd: 0, reason: 'account_not_found' };
  const added = Math.max(0, Math.round(amountUsd * 100) / 100);
  if (added <= 0) return { ok: false, nextCore: core, addedUsd: 0, reason: 'invalid_amount' };

  const clockMs = nowMs ?? acct.lastVerifiedAtSimMs ?? acct.createdAt ?? 0;
  const breakdown = getCreditTopUpBreakdown(acct.providerId, added);
  const curBal = acct.budget.prepaidCreditBalanceUsd ?? 0;
  const curDep = acct.budget.totalPrepaidDepositedUsd ?? curBal;
  const nextBal = Math.round((curBal + breakdown.netCreditsUsd) * 1_000_000) / 1_000_000;
  const nextDep = Math.round((curDep + breakdown.grossAmountUsd) * 100) / 100;

  const newTxs: AccountBillingTransaction[] = [
    {
      id: `tx_topup_${accountId}_${clockMs}_${Math.round(added * 100)}`,
      timestampSimMs: clockMs,
      type: 'api_credit_topup',
      accountId,
      providerId: acct.providerId,
      amountUsd: breakdown.netCreditsUsd,
      balanceAfterUsd: nextBal,
      noteEn:
        breakdown.feeUsd > 0
          ? `Credit top-up ($${breakdown.grossAmountUsd.toFixed(2)} gross → $${breakdown.netCreditsUsd.toFixed(2)} net)`
          : `Prepaid API credit top-up (+$${breakdown.netCreditsUsd.toFixed(2)})`,
      noteVi:
        breakdown.feeUsd > 0
          ? `Nạp tín dụng ($${breakdown.grossAmountUsd.toFixed(2)} gộp → $${breakdown.netCreditsUsd.toFixed(2)} thực nhận)`
          : `Nạp tín dụng API trả trước (+$${breakdown.netCreditsUsd.toFixed(2)})`,
    },
  ];
  if (breakdown.feeUsd > 0) {
    newTxs.push({
      id: `tx_fee_${accountId}_${clockMs}_${Math.round(added * 100)}`,
      timestampSimMs: clockMs,
      type: 'provider_fee',
      accountId,
      providerId: acct.providerId,
      amountUsd: -breakdown.feeUsd,
      balanceAfterUsd: nextBal,
      noteEn: `Platform credit purchase fee (${(breakdown.feeRate * 100).toFixed(1)}%)`,
      noteVi: `Phí mua tín dụng nền tảng (${(breakdown.feeRate * 100).toFixed(1)}%)`,
    });
  }

  const draftAcct: AiAccountState = {
    ...acct,
    lastVerifiedAtSimMs: nowMs ?? acct.lastVerifiedAtSimMs ?? null,
    budget: {
      ...acct.budget,
      billingModel: acct.budget.billingModel ?? 'pay_as_you_go_api',
      prepaidCreditBalanceUsd: nextBal,
      totalPrepaidDepositedUsd: nextDep,
    },
    billingTransactions: [...newTxs, ...(acct.billingTransactions ?? [])].slice(0, 120),
  };

  const tierInfo = resolveUsageTierForAccount(draftAcct, clockMs);
  const effLimits = getEffectiveAccountRateLimits(core, draftAcct, null, clockMs);
  const upgradedAcct: AiAccountState = {
    ...draftAcct,
    usageTierId: tierInfo.currentTier.id,
    usageTierLevel: tierInfo.currentTier.level,
    cumulativeQualifyingSpendUsd: tierInfo.qualifyingSpendUsd,
    maxConcurrency: Math.max(draftAcct.maxConcurrency, tierInfo.currentTier.concurrencyLimit),
    tokenBucket:
      resolveAccountRateLimitStrategy(draftAcct) === 'token_bucket'
        ? refillTokenBucket(draftAcct.tokenBucket, effLimits, clockMs)
        : draftAcct.tokenBucket,
  };

  return {
    ok: true,
    addedUsd: breakdown.netCreditsUsd,
    netCreditsUsd: breakdown.netCreditsUsd,
    feeUsd: breakdown.feeUsd,
    nextCore: {
      ...core,
      accounts: {
        ...core.accounts,
        [accountId]: upgradedAcct,
      },
    },
  };
}

export interface CreditOverageSplit {
  creditUsedUsd: number;
  overageUsd: number;
  creditBalanceAfterUsd: number;
  authorized: boolean;
  reason?: 'insufficient_prepaid_credits' | 'insufficient_wallet_for_overage';
}

function roundUsd6(n: number): number {
  return Math.round(n * 1_000_000) / 1_000_000;
}

/**
 * Authoritative two-source billing split for usage-based API accounts:
 * 1) Purchased AI credits are ALWAYS consumed first.
 * 2) Only usage strictly exceeding remaining credits may charge the designated wallet,
 *    and ONLY when `creditOveragesEnabled === true` and wallet funds are sufficient.
 * Never charges the same amount to both funding sources.
 */
export function splitCreditAndOverage(params: {
  costUsd: number;
  prepaidCreditBalanceUsd: number;
  creditOveragesEnabled: boolean;
  walletBalanceUsd?: number;
}): CreditOverageSplit {
  const cost = Math.max(0, roundUsd6(params.costUsd));
  const credit = Math.max(0, roundUsd6(params.prepaidCreditBalanceUsd));
  const creditUsed = roundUsd6(Math.min(credit, cost));
  const overageNeeded = roundUsd6(Math.max(0, cost - creditUsed));
  const creditAfter = roundUsd6(Math.max(0, credit - creditUsed));

  if (overageNeeded > 1e-9) {
    if (!params.creditOveragesEnabled) {
      return {
        creditUsedUsd: 0,
        overageUsd: 0,
        creditBalanceAfterUsd: credit,
        authorized: false,
        reason: 'insufficient_prepaid_credits',
      };
    }
    if (
      typeof params.walletBalanceUsd === 'number' &&
      params.walletBalanceUsd + 1e-9 < overageNeeded
    ) {
      return {
        creditUsedUsd: 0,
        overageUsd: 0,
        creditBalanceAfterUsd: credit,
        authorized: false,
        reason: 'insufficient_wallet_for_overage',
      };
    }
  }

  return {
    creditUsedUsd: creditUsed,
    overageUsd: overageNeeded,
    creditBalanceAfterUsd: creditAfter,
    authorized: true,
  };
}

export function updateApiAccountBillingSettings(
  core: AiCoreState,
  accountId: string,
  settings: {
    monthlyBudgetUsd?: number | null;
    creditOveragesEnabled?: boolean;
    autoRechargeEnabled?: boolean;
    autoRechargeThresholdUsd?: number;
    autoRechargeAmountUsd?: number;
  },
  nowMs?: number
): AiCoreState {
  const acct = core.accounts[accountId];
  if (!acct) return core;
  const nextCap =
    settings.monthlyBudgetUsd !== undefined
      ? settings.monthlyBudgetUsd
      : acct.budget.monthlyBudgetUsd;
  const capChanged =
    settings.monthlyBudgetUsd !== undefined &&
    settings.monthlyBudgetUsd !== acct.budget.monthlyBudgetUsd;
  const nextOverages =
    settings.creditOveragesEnabled !== undefined
      ? Boolean(settings.creditOveragesEnabled)
      : Boolean(acct.budget.creditOveragesEnabled);
  const overagesChanged =
    settings.creditOveragesEnabled !== undefined &&
    nextOverages !== Boolean(acct.budget.creditOveragesEnabled);
  const clockMs = nowMs ?? acct.lastVerifiedAtSimMs ?? acct.createdAt ?? 0;
  const addedTx: AccountBillingTransaction[] = [];
  if (capChanged) {
    addedTx.push({
      id: `tx_cap_${accountId}_${clockMs}`,
      timestampSimMs: clockMs,
      type: 'spending_cap_change' as const,
      accountId,
      providerId: acct.providerId,
      amountUsd: nextCap ?? 0,
      balanceAfterUsd: acct.budget.prepaidCreditBalanceUsd ?? null,
      noteEn:
        nextCap === null
          ? 'Removed user monthly spending cap'
          : `Updated monthly spending cap to $${nextCap.toFixed(2)}`,
      noteVi:
        nextCap === null
          ? 'Đã gỡ trần chi tiêu tháng'
          : `Cập nhật trần chi tiêu tháng thành $${nextCap.toFixed(2)}`,
    });
  }
  if (overagesChanged) {
    addedTx.push({
      id: `tx_overage_cfg_${accountId}_${clockMs}_${nextOverages ? 'on' : 'off'}`,
      timestampSimMs: clockMs,
      type: 'spending_cap_change' as const,
      accountId,
      providerId: acct.providerId,
      amountUsd: 0,
      balanceAfterUsd: acct.budget.prepaidCreditBalanceUsd ?? null,
      noteEn: nextOverages
        ? 'Enabled AI credit overages (wallet billed after credits reach zero)'
        : 'Disabled AI credit overages (usage pauses at zero credits)',
      noteVi: nextOverages
        ? 'Đã bật chi vượt hạn mức tín dụng AI (trừ ví sau khi hết tín dụng)'
        : 'Đã tắt chi vượt hạn mức tín dụng AI (tạm dừng khi hết tín dụng)',
    });
  }
  const nextTransactions: AccountBillingTransaction[] | undefined =
    addedTx.length > 0
      ? [...addedTx, ...(acct.billingTransactions ?? [])].slice(0, 120)
      : acct.billingTransactions;

  return {
    ...core,
    accounts: {
      ...core.accounts,
      [accountId]: {
        ...acct,
        lastVerifiedAtSimMs: nowMs ?? acct.lastVerifiedAtSimMs ?? null,
        billingTransactions: nextTransactions,
        budget: {
          ...acct.budget,
          monthlyBudgetUsd: nextCap,
          creditOveragesEnabled: nextOverages,
          autoRechargeEnabled:
            settings.autoRechargeEnabled !== undefined
              ? settings.autoRechargeEnabled
              : acct.budget.autoRechargeEnabled,
          autoRechargeThresholdUsd:
            settings.autoRechargeThresholdUsd !== undefined
              ? Math.max(1, settings.autoRechargeThresholdUsd)
              : acct.budget.autoRechargeThresholdUsd,
          autoRechargeAmountUsd:
            settings.autoRechargeAmountUsd !== undefined
              ? Math.max(5, settings.autoRechargeAmountUsd)
              : acct.budget.autoRechargeAmountUsd,
        },
      },
    },
  };
}

export function processApiAutoRecharges(
  core: AiCoreState,
  availableMoney: number
): {
  nextCore: AiCoreState;
  nextMoney: number;
  recharges: Array<{ accountId: string; accountName: string; amountUsd: number }>;
} {
  let money = availableMoney;
  let nextCore = core;
  const recharges: Array<{ accountId: string; accountName: string; amountUsd: number }> = [];

  for (const acct of Object.values(core.accounts)) {
    if (acct.removedAt || !acct.subscriptionActive) continue;
    if (acct.budget.billingModel !== 'pay_as_you_go_api') continue;
    if (!acct.budget.autoRechargeEnabled) continue;

    const threshold = acct.budget.autoRechargeThresholdUsd ?? 25;
    const rechargeAmt = acct.budget.autoRechargeAmountUsd ?? 100;
    const bal = acct.budget.prepaidCreditBalanceUsd ?? 0;

    if (bal < threshold && money >= rechargeAmt) {
      const topped = topUpApiAccountCredits(nextCore, acct.id, rechargeAmt);
      if (topped.ok) {
        nextCore = topped.nextCore;
        money = Math.round((money - rechargeAmt) * 100) / 100;
        recharges.push({
          accountId: acct.id,
          accountName: acct.displayName,
          amountUsd: rechargeAmt,
        });
      }
    }
  }

  return { nextCore, nextMoney: money, recharges };
}

export function renewOrUpgradeSubscription(
  rawCore: AiCoreState,
  subscriptionId: string,
  newPlanId: string,
  clockMs: number
):
  | { ok: true; nextCore: AiCoreState; cost: number; subscription: SubscriptionInstance }
  | { ok: false; reason: string } {
  const core = reconcileAllPools(rawCore, clockMs);
  const sub = core.subscriptions?.[subscriptionId];
  const acct = sub ? core.accounts[sub.accountId] : undefined;
  const plan = getEffectiveSubscriptionPlan(newPlanId);
  if (!sub || !acct || !plan) {
    return { ok: false, reason: 'subscription_or_plan_not_found' };
  }
  if (plan.providerId !== sub.providerId) {
    return { ok: false, reason: 'provider_mismatch' };
  }
  if (sub.status === 'cancelled' || acct.removedAt) {
    return { ok: false, reason: 'subscription_cancelled' };
  }

  const prevSess = core.sessionPools[sub.sessionPoolId];
  const prevWk = core.weeklyPools[sub.weeklyPoolId];
  const isRenewalSamePlan = sub.planId === newPlanId;
  const nextSessLimit = plan.fiveHourTokenAllowance;
  const nextWkLimit = plan.weeklyTokenAllowance;
  // Monthly billing renewal preserves active 5h & weekly quota consumption (separate schedules!)
  const sessUsed = Math.min(nextSessLimit, prevSess?.usedTokens ?? 0);
  const sessRes = Math.min(nextSessLimit - sessUsed, prevSess?.reservedTokens ?? 0);
  const sessRem = Math.max(0, nextSessLimit - sessUsed - sessRes);
  const wkUsed = Math.min(nextWkLimit, prevWk?.usedTokens ?? 0);
  const wkRes = Math.min(nextWkLimit - wkUsed, prevWk?.reservedTokens ?? 0);
  const wkRem = Math.max(0, nextWkLimit - wkUsed - wkRes);

  const nextSelectedModel =
    sub.selectedModelId && plan.includedModelIds.includes(sub.selectedModelId)
      ? sub.selectedModelId
      : plan.includedModelIds[0] ?? null;

  const currentPeriodEnd = sub.currentPeriodEnd ?? sub.nextBillingAt ?? sub.nextRenewalAtMs;
  const isCurrentlyActive =
    (sub.subscriptionStatus ?? sub.status) === 'active' && clockMs < currentPeriodEnd;
  const nextPeriodStart = isCurrentlyActive ? currentPeriodEnd : clockMs;
  const nextPeriodEnd = nextPeriodStart + MONTHLY_SUBSCRIPTION_MS;

  const nextSub: SubscriptionInstance = {
    ...sub,
    subscriptionId: sub.id,
    planId: plan.id,
    monthlyPrice: plan.monthlyPrice,
    billingPeriod: 'monthly',
    startedAt: sub.startedAt ?? sub.purchasedAtMs,
    currentPeriodStart: isCurrentlyActive ? sub.currentPeriodStart ?? clockMs : clockMs,
    currentPeriodEnd: nextPeriodEnd,
    nextBillingAt: nextPeriodEnd,
    subscriptionStatus: 'active',
    activatedAtMs: clockMs,
    nextRenewalAtMs: nextPeriodEnd,
    status: 'active',
    selectedModelId: nextSelectedModel,
    entitlements: {
      allowedModelIds: [...plan.includedModelIds],
      fiveHourTokenAllowance: nextSessLimit,
      weeklyTokenAllowance: nextWkLimit,
      rpmLimit: plan.rpmLimit,
      tpmLimit: plan.tpmLimit,
      maxContextRestriction: plan.maxContextRestriction,
      maxOutputRestriction: plan.maxOutputRestriction,
      concurrencyLimit: plan.concurrencyLimit,
      spendingAllowanceUsd: plan.spendingAllowanceUsd,
    },
    health: 'healthy',
    planHistory: [
      ...sub.planHistory,
      {
        timestamp: clockMs,
        fromPlanId: sub.planId,
        toPlanId: plan.id,
        note: isRenewalSamePlan
          ? `Monthly renewal (${plan.name})`
          : `Switched monthly plan to ${plan.name}`,
      },
    ],
    paymentHistory: [
      ...(sub.paymentHistory ?? []),
      {
        id: `pay_${sub.id}_${clockMs}`,
        timestamp: clockMs,
        amount: plan.monthlyPrice,
        status: 'paid',
        note: isRenewalSamePlan ? `Manual monthly renewal (${plan.name})` : `Plan change (${plan.name})`,
      },
    ],
    renewalHistory: [
      ...(sub.renewalHistory ?? []),
      {
        timestamp: clockMs,
        periodStart: nextPeriodStart,
        periodEnd: nextPeriodEnd,
        amount: plan.monthlyPrice,
        outcome: 'renewed',
      },
    ],
  };

  return {
    ok: true,
    cost: plan.monthlyPrice,
    subscription: nextSub,
    nextCore: {
      ...core,
      subscriptions: {
        ...(core.subscriptions ?? {}),
        [subscriptionId]: nextSub,
      },
      accounts: {
        ...core.accounts,
        [acct.id]: {
          ...acct,
          planKey: plan.id,
          status: 'active',
          subscriptionActive: true,
          weeklyRecurringCost: 0,
          monthlyRecurringCost: plan.monthlyPrice,
          allowedModelIds: [...plan.includedModelIds],
          maxConcurrency: plan.concurrencyLimit,
          budget: {
            monthlyBudgetUsd:
              plan.billingModel === 'pay_as_you_go_api'
                ? plan.spendingAllowanceUsd
                : null,
            spentThisPeriodUsd: isRenewalSamePlan ? 0 : acct.budget.spentThisPeriodUsd,
          },
        },
      },
      sessionPools: prevSess
        ? {
            ...core.sessionPools,
            [prevSess.id]: {
              ...prevSess,
              limitTokens: nextSessLimit,
              maxTokens: nextSessLimit,
              usedTokens: sessUsed,
              reservedTokens: sessRes,
              remainingTokens: sessRem,
              quotaTotal: nextSessLimit,
              quotaUsed: sessUsed,
              quotaRemaining: sessRem,
              sessionStartedAt: prevSess.sessionStartedAt,
              sessionResetAt: prevSess.sessionResetAt,
              resetAt: prevSess.sessionResetAt,
              quotaWindowType: 'five_hour',
              status: derivePoolStatus(nextSessLimit, sessRem, prevSess.sessionStartedAt === null),
            },
          }
        : core.sessionPools,
      weeklyPools: prevWk
        ? {
            ...core.weeklyPools,
            [prevWk.id]: {
              ...prevWk,
              limitTokens: nextWkLimit,
              maxTokens: nextWkLimit,
              usedTokens: wkUsed,
              reservedTokens: wkRes,
              remainingTokens: wkRem,
              quotaTotal: nextWkLimit,
              quotaUsed: wkUsed,
              quotaRemaining: wkRem,
              resetAt: prevWk.nextResetAt,
              quotaWindowType: 'weekly',
              status: derivePoolStatus(nextWkLimit, wkRem),
            },
          }
        : core.weeklyPools,
    },
  };
}

export function setSubscriptionAutoRenew(
  core: AiCoreState,
  subscriptionId: string,
  autoRenewEnabled: boolean
): AiCoreState {
  const sub = core.subscriptions?.[subscriptionId];
  if (!sub) return core;
  return {
    ...core,
    subscriptions: {
      ...core.subscriptions,
      [subscriptionId]: {
        ...sub,
        autoRenewEnabled,
      },
    },
  };
}

export function getEarliestUpcomingSubscriptionBillingMs(
  core: AiCoreState,
  afterMs: number
): number | null {
  let earliest: number | null = null;
  for (const sub of Object.values(core.subscriptions ?? {})) {
    const acct = core.accounts[sub.accountId];
    if (!acct || acct.removedAt) continue;
    const status = sub.subscriptionStatus ?? sub.status;
    if (status !== 'active' || sub.status !== 'active') continue;
    const billAt = sub.nextBillingAt ?? sub.nextRenewalAtMs;
    if (typeof billAt === 'number' && Number.isFinite(billAt) && billAt > afterMs) {
      if (earliest === null || billAt < earliest) {
        earliest = billAt;
      }
    }
  }
  return earliest;
}

export interface SubscriptionBillingEvent {
  subscriptionId: string;
  accountId: string;
  accountName: string;
  planId: string;
  amount: number;
  outcome: 'renewed' | 'expired_auto_renew_off' | 'payment_failed';
}

/**
 * Processes due monthly subscription renewals strictly on GameClock without touching 5h quota windows.
 */
export function processDueSubscriptionRenewals(
  rawCore: AiCoreState,
  availableMoney: number,
  clockSimMs: number
): {
  nextCore: AiCoreState;
  nextMoney: number;
  events: SubscriptionBillingEvent[];
} {
  let money = availableMoney;
  const nextSubs = { ...(rawCore.subscriptions ?? {}) };
  const nextAccounts = { ...rawCore.accounts };
  const events: SubscriptionBillingEvent[] = [];

  for (const sub of Object.values(nextSubs)) {
    const acct = nextAccounts[sub.accountId];
    if (!acct || acct.removedAt) continue;
    const activeStatus = sub.subscriptionStatus ?? sub.status;
    if (activeStatus !== 'active' || sub.status !== 'active') continue;

    let curSub = sub;
    let curAcct = acct;
    let guard = 0;

    while (guard < 24) {
      guard += 1;
      const billAt = curSub.nextBillingAt ?? curSub.nextRenewalAtMs;
      if (!Number.isFinite(billAt) || clockSimMs < billAt) break;

      const plan = SUBSCRIPTION_PLAN_REGISTRY[curSub.planId];
      const price = Math.max(0, curSub.monthlyPrice ?? plan?.monthlyPrice ?? curAcct.monthlyRecurringCost ?? 45);
      const autoRenew = curSub.autoRenewEnabled ?? true;

      if (!autoRenew) {
        curSub = {
          ...curSub,
          status: 'expired',
          subscriptionStatus: 'expired',
          health: 'degraded',
          renewalHistory: [
            ...(curSub.renewalHistory ?? []),
            {
              timestamp: billAt,
              periodStart: curSub.currentPeriodStart ?? curSub.startedAt ?? curSub.purchasedAtMs,
              periodEnd: billAt,
              amount: 0,
              outcome: 'expired_auto_renew_off',
            },
          ],
        };
        curAcct = {
          ...curAcct,
          status: 'expired',
          subscriptionActive: false,
        };
        events.push({
          subscriptionId: curSub.id,
          accountId: curAcct.id,
          accountName: curAcct.displayName,
          planId: curSub.planId,
          amount: 0,
          outcome: 'expired_auto_renew_off',
        });
        break;
      }

      if (money >= price) {
        money = Math.round((money - price) * 100) / 100;
        const nextPeriodEnd = billAt + MONTHLY_SUBSCRIPTION_MS;
        curSub = {
          ...curSub,
          subscriptionId: curSub.id,
          monthlyPrice: price,
          billingPeriod: 'monthly',
          currentPeriodStart: billAt,
          currentPeriodEnd: nextPeriodEnd,
          nextBillingAt: nextPeriodEnd,
          nextRenewalAtMs: nextPeriodEnd,
          activatedAtMs: billAt,
          status: 'active',
          subscriptionStatus: 'active',
          health: 'healthy',
          paymentHistory: [
            ...(curSub.paymentHistory ?? []),
            {
              id: `pay_${curSub.id}_${billAt}`,
              timestamp: billAt,
              amount: price,
              status: 'paid',
              note: `Auto-renewed monthly subscription (${plan?.name ?? curSub.planId})`,
            },
          ],
          renewalHistory: [
            ...(curSub.renewalHistory ?? []),
            {
              timestamp: billAt,
              periodStart: billAt,
              periodEnd: nextPeriodEnd,
              amount: price,
              outcome: 'renewed',
            },
          ],
        };
        curAcct = {
          ...curAcct,
          budget: {
            ...curAcct.budget,
            spentThisPeriodUsd: 0,
          },
        };
        events.push({
          subscriptionId: curSub.id,
          accountId: curAcct.id,
          accountName: curAcct.displayName,
          planId: curSub.planId,
          amount: price,
          outcome: 'renewed',
        });
      } else {
        curSub = {
          ...curSub,
          status: 'expired',
          subscriptionStatus: 'renewal_required',
          health: 'degraded',
          paymentHistory: [
            ...(curSub.paymentHistory ?? []),
            {
              id: `pay_fail_${curSub.id}_${billAt}`,
              timestamp: billAt,
              amount: price,
              status: 'failed',
              note: `Monthly renewal failed — insufficient funds ($${price})`,
            },
          ],
          renewalHistory: [
            ...(curSub.renewalHistory ?? []),
            {
              timestamp: billAt,
              periodStart: curSub.currentPeriodStart ?? curSub.startedAt ?? curSub.purchasedAtMs,
              periodEnd: billAt,
              amount: price,
              outcome: 'payment_failed',
            },
          ],
        };
        curAcct = {
          ...curAcct,
          status: 'expired',
          subscriptionActive: false,
        };
        events.push({
          subscriptionId: curSub.id,
          accountId: curAcct.id,
          accountName: curAcct.displayName,
          planId: curSub.planId,
          amount: price,
          outcome: 'payment_failed',
        });
        break;
      }
    }

    nextSubs[curSub.id] = curSub;
    nextAccounts[curAcct.id] = curAcct;
  }

  if (events.length === 0) {
    return { nextCore: rawCore, nextMoney: money, events };
  }
  return {
    nextCore: {
      ...rawCore,
      subscriptions: nextSubs,
      accounts: nextAccounts,
    },
    nextMoney: money,
    events,
  };
}

export function getAccountsByProvider(
  core: AiCoreState
): Record<string, AiAccountState[]> {
  const grouped: Record<string, AiAccountState[]> = {};
  for (const acct of getActiveOwnedAccounts(core)) {
    if (!grouped[acct.providerId]) grouped[acct.providerId] = [];
    grouped[acct.providerId].push(acct);
  }
  return grouped;
}

/**
 * Selects a model within an existing active SubscriptionInstance.
 * - Verifies model belongs to the subscription's entitled models and is available.
 * - NEVER creates a duplicate subscription and NEVER resets or creates quota pools!
 */
export function selectModelForSubscription(
  core: AiCoreState,
  subscriptionId: string,
  modelId: string
): { ok: true; nextCore: AiCoreState } | { ok: false; reason: string } {
  const sub = core.subscriptions?.[subscriptionId];
  if (!sub) return { ok: false, reason: 'subscription_not_found' };
  if (sub.status !== 'active') return { ok: false, reason: 'subscription_inactive' };

  const model = core.models[modelId];
  if (!model) return { ok: false, reason: 'model_not_found' };
  if (!model.available) return { ok: false, reason: 'model_unavailable' };
  if (!sub.entitlements.allowedModelIds.includes(modelId)) {
    return { ok: false, reason: 'model_not_permitted_for_subscription' };
  }

  return {
    ok: true,
    nextCore: {
      ...core,
      subscriptions: {
        ...core.subscriptions,
        [subscriptionId]: {
          ...sub,
          selectedModelId: modelId,
        },
      },
    },
  };
}

export function getSelectableModelsForSubscription(
  core: AiCoreState,
  subscriptionId: string
): CoreModelSpec[] {
  const sub = core.subscriptions?.[subscriptionId];
  if (!sub) return [];
  return sub.entitlements.allowedModelIds
    .map((id) => core.models[id])
    .filter((m): m is CoreModelSpec => Boolean(m && m.available));
}

export function getActiveSubscriptions(core: AiCoreState): SubscriptionInstance[] {
  return Object.values(core.subscriptions ?? {}).filter((sub) => {
    const acct = core.accounts[sub.accountId];
    const subStatus = sub.subscriptionStatus ?? sub.status;
    return (
      sub.status === 'active' &&
      subStatus === 'active' &&
      Boolean(acct) &&
      acct.subscriptionActive &&
      acct.status === 'active' &&
      (acct.removedAt === null || acct.removedAt === undefined)
    );
  });
}

export function getReadyProviders(core: AiCoreState, clockMs: number) {
  const reconciled = reconcileAllPools(core, clockMs);
  const activeSubs = getActiveSubscriptions(reconciled);
  const readyProviderIds = new Set(activeSubs.map((s) => s.providerId));
  return Object.values(PROVIDER_REGISTRY).filter((p) => readyProviderIds.has(p.id));
}

export interface QuotaDiagnosticReport {
  subscriptionId: string;
  accountId: string;
  providerId: string;
  planId: string;
  isEligible: boolean;
  reasons: string[];
  sessionPool: {
    poolId: string;
    ownerSubscriptionId: string | null;
    limitTokens: number;
    usedTokens: number;
    reservedTokens: number;
    remainingTokens: number;
    status: string;
  } | null;
  weeklyPool: {
    poolId: string;
    ownerSubscriptionId: string | null;
    limitTokens: number;
    usedTokens: number;
    reservedTokens: number;
    remainingTokens: number;
    status: string;
  } | null;
  budgetRemainingUsd: number | null;
  sharedPoolOwnerSubscriptionId: string | null;
}

/**
 * Computes the single authoritative canonical status for any AI account, cleanly
 * separating Plan/Usage Quota, API Prepaid Credit, Active Usage Reservations,
 * and Billing Restrictions (including Monthly Spending Cap).
 */
export function getAccountCanonicalStatus(
  rawCore: AiCoreState,
  accountId: string,
  clockMs: number,
  requiredTokens = 1,
  estimatedRequestCostUsd = 0.01,
  walletBalanceUsd?: number
): AccountCanonicalStatus {
  const core = reconcileAllPools(rawCore, clockMs);
  const acct = core.accounts[accountId];
  if (!acct) {
    return {
      accountId,
      providerId: 'unknown',
      displayName: accountId,
      planId: 'unknown',
      subscriptionInstanceId: null,
      verifiedAtSimMs: clockMs,
      lastVerifiedAtSimMs: null,
      accountScopeLabel: 'Missing Account',
      quota: {
        sessionPoolId: null,
        sessionTotalTokens: 0,
        sessionUsedTokens: 0,
        sessionReservedTokens: 0,
        sessionRemainingTokens: 0,
        sessionUtilizationPct: 100,
        sessionResetAt: null,
        sessionActive: false,
        weeklyPoolId: null,
        weeklyTotalTokens: 0,
        weeklyUsedTokens: 0,
        weeklyReservedTokens: 0,
        weeklyRemainingTokens: 0,
        weeklyUtilizationPct: 100,
        weeklyResetAt: null,
        quotaHealthy: false,
      },
      credit: {
        billingModel: 'fixed_subscription',
        isPaygApi: false,
        currency: 'USD',
        prepaidCreditBalanceUsd: null,
        availablePrepaidAfterReservationsUsd: null,
        creditStatus: 'not_applicable',
        creditOveragesEnabled: false,
        overageActive: false,
        autoRechargeEnabled: false,
        autoRechargeThresholdUsd: 0,
        autoRechargeAmountUsd: 0,
      },
      reservations: {
        activeReservationCount: 0,
        orphanedReservationCount: 0,
        reservedSessionTokens: 0,
        reservedWeeklyTokens: 0,
        reservedCostUsd: 0,
        activeConcurrency: 0,
        maxConcurrency: 0,
      },
      restrictions: {
        accountStatus: 'inactive',
        subscriptionStatus: 'missing',
        billingEnabled: false,
        routingEnabled: false,
        monthlySpendingCapUsd: null,
        spentThisPeriodUsd: 0,
        projectedSpendWithReservationsUsd: 0,
        remainingMonthlyCapUsd: null,
        spendingCapReached: false,
        cooldownUntilMs: null,
        cooldownActive: false,
      },
      eligible: false,
      blockingReason: 'account_not_found',
      allBlockingReasons: ['account_not_found'],
      severity: 'blocked',
      statusBadgeEn: 'Missing Account',
      statusBadgeVi: 'Không tìm thấy TK',
      summaryEn: 'Assigned AI account no longer exists.',
      summaryVi: 'Tài khoản AI được gán không còn tồn tại.',
      actionHintEn: 'Select another active AI account.',
      actionHintVi: 'Chọn một tài khoản AI đang hoạt động khác.',
    };
  }

  const sub = acct.subscriptionInstanceId
    ? core.subscriptions?.[acct.subscriptionInstanceId] ?? null
    : null;
  const sess = core.sessionPools[acct.sessionPoolId] ?? null;
  const wk = core.weeklyPools[acct.weeklyPoolId] ?? null;
  const providerName = PROVIDER_REGISTRY[acct.providerId]?.name ?? acct.providerId;
  const planSpec = sub
    ? SUBSCRIPTION_PLAN_REGISTRY[sub.planId]
    : SUBSCRIPTION_PLAN_REGISTRY[acct.planKey ?? acct.planId];

  // Reservations & orphan check
  const activeStreamsForAcct = Object.values(core.activeStreams ?? {}).filter(
    (s) => s.accountId === acct.id
  );
  const streamByReqId = new Map(activeStreamsForAcct.map((s) => [s.requestId, s]));
  const acctReservations = Object.values(core.activeReservations ?? {}).filter(
    (r) => r.accountId === acct.id
  );
  let reservedSessionTokens = 0;
  let reservedWeeklyTokens = 0;
  let reservedCostUsd = 0;
  let orphanedReservationCount = 0;
  for (const res of acctReservations) {
    reservedSessionTokens += Math.max(0, res.reservedSessionTokens);
    reservedWeeklyTokens += Math.max(0, res.reservedWeeklyTokens);
    const st = streamByReqId.get(res.requestId);
    if (st) {
      reservedCostUsd += Math.max(0, st.plannedTurnCostUsd - st.consumedCostInTurn);
    } else {
      reservedCostUsd += Math.max(0, res.estimatedCostUsd ?? 0);
      // Reservations older than 2 sim hours without an active stream are orphaned
      if (clockMs - res.createdAt > 2 * 3_600_000) {
        orphanedReservationCount += 1;
      }
    }
  }
  reservedCostUsd = Math.round(reservedCostUsd * 1_000_000) / 1_000_000;

  // Plan / Usage Quota
  const sessTotal = sess?.limitTokens ?? 0;
  const sessUsed = sess?.usedTokens ?? 0;
  const sessRes = sess?.reservedTokens ?? 0;
  const sessRem = sess?.remainingTokens ?? 0;
  const sessUtilPct =
    sessTotal > 0 ? Math.min(100, Math.round(((sessUsed + sessRes) / sessTotal) * 100)) : 100;

  const wkTotal = wk?.limitTokens ?? 0;
  const wkUsed = wk?.usedTokens ?? 0;
  const wkRes = wk?.reservedTokens ?? 0;
  const wkRem = wk?.remainingTokens ?? 0;
  const wkUtilPct =
    wkTotal > 0 ? Math.min(100, Math.round(((wkUsed + wkRes) / wkTotal) * 100)) : 100;

  // API Billing Credit & Provider-Specific Billing Profile
  const billingModel =
    acct.budget.billingModel ??
    planSpec?.billingModel ??
    (typeof acct.budget.prepaidCreditBalanceUsd === 'number'
      ? 'pay_as_you_go_api'
      : 'fixed_subscription');
  const isPaygApi = isUsageBasedApiAccount(acct);
  const profile = getProviderBillingProfile(acct.providerId);
  const providerBillingModel = resolveAccountBillingModel(acct);
  const rateLimitStrategy = resolveAccountRateLimitStrategy(acct);
  const tierInfo = resolveUsageTierForAccount(acct, clockMs);
  const selectedModel =
    (sub?.selectedModelId ? core.models[sub.selectedModelId] : null) ??
    (acct.allowedModelIds[0] ? core.models[acct.allowedModelIds[0]] : null) ??
    null;
  const effLimits = getEffectiveAccountRateLimits(core, acct, selectedModel, clockMs);

  const minReqTokens = Math.max(1, requiredTokens);
  // Usage-based API accounts NEVER enforce fake 5h/weekly subscription token pools
  const sessExhausted = isPaygApi ? false : !sess || sessRem < minReqTokens;
  const wkExhausted = isPaygApi ? false : !wk || wkRem < minReqTokens;
  const prepaidBalance = isPaygApi
    ? Math.max(0, Math.round((acct.budget.prepaidCreditBalanceUsd ?? 0) * 1_000_000) / 1_000_000)
    : null;
  const availablePrepaid =
    prepaidBalance !== null
      ? Math.max(0, Math.round((prepaidBalance - reservedCostUsd) * 1_000_000) / 1_000_000)
      : null;
  const minReqCost = Math.max(0.0001, estimatedRequestCostUsd);
  const creditOveragesEnabled = isPaygApi && Boolean(acct.budget.creditOveragesEnabled);
  const creditSplit = isPaygApi
    ? splitCreditAndOverage({
        costUsd: minReqCost,
        prepaidCreditBalanceUsd: availablePrepaid ?? 0,
        creditOveragesEnabled,
        walletBalanceUsd,
      })
    : null;
  const prepaidExhausted =
    isPaygApi &&
    creditSplit !== null &&
    !creditSplit.authorized &&
    creditSplit.reason === 'insufficient_prepaid_credits';
  const walletOverageInsufficient =
    isPaygApi &&
    creditSplit !== null &&
    !creditSplit.authorized &&
    creditSplit.reason === 'insufficient_wallet_for_overage';
  const overageActive =
    isPaygApi &&
    creditOveragesEnabled &&
    (availablePrepaid ?? 0) <= 1e-9;
  const autoThresh = acct.budget.autoRechargeThresholdUsd ?? 25;
  const creditStatus: ApiCreditStatus = !isPaygApi
    ? 'not_applicable'
    : (availablePrepaid ?? 0) <= 1e-9
    ? 'exhausted'
    : (availablePrepaid ?? 0) < Math.max(10, autoThresh)
    ? 'low'
    : 'verified_available';

  // Billing & Account Restrictions (combining user cap and provider tier monthly spend ceiling)
  const userCapUsd = acct.budget.monthlyBudgetUsd ?? null;
  const tierCeilingUsd = isPaygApi ? effLimits.tierMonthlySpendCeilingUsd : null;
  const capUsd =
    userCapUsd !== null && tierCeilingUsd !== null
      ? Math.min(userCapUsd, tierCeilingUsd)
      : userCapUsd ?? tierCeilingUsd;
  const spentUsd = Math.max(0, Math.round(acct.budget.spentThisPeriodUsd * 1_000_000) / 1_000_000);
  const projectedSpendUsd = Math.round((spentUsd + reservedCostUsd) * 1_000_000) / 1_000_000;
  const remainingCapUsd =
    capUsd !== null
      ? Math.max(0, Math.round((capUsd - projectedSpendUsd) * 100) / 100)
      : null;
  const spendingCapReached = capUsd !== null && projectedSpendUsd + 1e-9 >= capUsd;
  const cooldownActive = Boolean(acct.cooldownUntilMs && clockMs < acct.cooldownUntilMs);
  const overloadActive = Boolean(
    acct.providerOverloadUntilSimMs && clockMs < acct.providerOverloadUntilSimMs
  );
  const subStatus = sub ? sub.status : acct.subscriptionActive ? 'active' : 'expired';
  const subInactive = !acct.subscriptionActive || (sub !== null && sub.status !== 'active');

  // Live Rate-Limit & Recovery State
  const dailyBounds = getDailyRateWindowBounds(clockMs, profile.dailyResetUtcHour);
  const rpdUsed =
    acct.dailyRequestWindowKey === dailyBounds.windowKey
      ? Math.max(0, acct.dailyRequestCount ?? 0)
      : 0;
  const rpdLimit = effLimits.rpdLimit;
  const rpdExceeded = rpdLimit !== null && rpdUsed >= rpdLimit;

  let rpmUsed = 0;
  let tpmUsed = 0;
  let itpmRemaining: number | null = null;
  let itpmLimit: number | null = null;
  let otpmRemaining: number | null = null;
  let otpmLimit: number | null = null;
  let rpmExceeded = false;
  let tpmExceeded = false;
  let retryAfterSimMs: number | null = null;

  if (rateLimitStrategy === 'token_bucket') {
    const bucket = refillTokenBucket(acct.tokenBucket, effLimits, clockMs);
    rpmUsed = Math.max(0, Math.round(bucket.capacityRequests - bucket.availableRequests));
    itpmRemaining = bucket.availableInputTokens;
    itpmLimit = bucket.capacityInputTokens;
    otpmRemaining = bucket.availableOutputTokens;
    otpmLimit = bucket.capacityOutputTokens;
    tpmUsed = Math.max(
      0,
      Math.round(
        bucket.capacityInputTokens -
          bucket.availableInputTokens +
          (bucket.capacityOutputTokens - bucket.availableOutputTokens)
      )
    );
    const singleTurnNeedIn = Math.min(
      minReqTokens,
      Math.max(1, Math.round(bucket.capacityInputTokens * 0.5))
    );
    const singleTurnNeedOut = Math.min(
      Math.max(1, Math.round(minReqTokens * 0.2)),
      Math.max(1, Math.round(bucket.capacityOutputTokens * 0.5))
    );
    if (bucket.availableRequests < 1) {
      rpmExceeded = true;
      retryAfterSimMs = clockMs + estimateTokenBucketWaitMs(bucket, 1, 0, 0);
    } else if (
      tpmUsed > 0 &&
      (bucket.availableInputTokens < singleTurnNeedIn ||
        bucket.availableOutputTokens < singleTurnNeedOut)
    ) {
      tpmExceeded = true;
      retryAfterSimMs =
        clockMs +
        estimateTokenBucketWaitMs(bucket, 1, singleTurnNeedIn, singleTurnNeedOut);
    }
  } else {
    const rateUsage = getRateWindowUsage(core.rateEvents[acct.id], clockMs, rateLimitStrategy);
    rpmUsed = rateUsage.rpmUsed;
    tpmUsed = rateUsage.tpmUsed;
    if (rateLimitStrategy !== 'concurrency') {
      const singleTurnNeedTpm = Math.min(
        minReqTokens,
        Math.max(1, Math.round(effLimits.tpmLimit * 0.5))
      );
      if (rpmUsed >= effLimits.rpmLimit) {
        rpmExceeded = true;
        retryAfterSimMs = rateUsage.earliestExpiryMs ?? clockMs + 60_000;
      } else if (tpmUsed > 0 && tpmUsed + singleTurnNeedTpm > effLimits.tpmLimit) {
        tpmExceeded = true;
        retryAfterSimMs = rateUsage.earliestExpiryMs ?? clockMs + 60_000;
      }
    }
  }

  if (overloadActive && acct.providerOverloadUntilSimMs) {
    retryAfterSimMs = Math.max(retryAfterSimMs ?? 0, acct.providerOverloadUntilSimMs);
  }
  if (rpdExceeded) {
    retryAfterSimMs = Math.max(retryAfterSimMs ?? 0, dailyBounds.nextResetSimMs);
  }

  const effectiveMaxConcurrency = isPaygApi
    ? Math.max(acct.maxConcurrency, effLimits.concurrencyLimit)
    : acct.maxConcurrency;

  // Collect ALL active blocking reasons in strict priority order
  const reasons: AccountBlockingReason[] = [];
  if (acct.removedAt) reasons.push('account_removed');
  if (acct.status !== 'active') reasons.push('account_disabled');
  if (subInactive) reasons.push('subscription_inactive');
  if (prepaidExhausted) reasons.push('insufficient_prepaid_credits');
  if (walletOverageInsufficient) reasons.push('insufficient_wallet_for_overage');
  if (spendingCapReached) reasons.push('monthly_spending_cap_reached');
  if (sessExhausted) reasons.push('session_quota_exhausted');
  if (wkExhausted) reasons.push('weekly_quota_exhausted');
  if (overloadActive) reasons.push('provider_overloaded');
  if (rpdExceeded) reasons.push('rpd_limit_exceeded');
  if (rpmExceeded) reasons.push('rpm_limit_exceeded');
  if (tpmExceeded) reasons.push('tpm_limit_exceeded');
  if (cooldownActive) reasons.push('cooldown_active');
  if (acct.activeConcurrency >= effectiveMaxConcurrency) {
    reasons.push('concurrency_limit_reached');
  }

  const primaryBlocker = reasons[0] ?? null;
  const eligible = reasons.length === 0;

  // Format crisp, truthful status messages & actions
  let statusBadgeEn = acct.activeConcurrency > 0 ? `Running (${acct.activeConcurrency})` : 'Available';
  let statusBadgeVi = acct.activeConcurrency > 0 ? `Đang chạy (${acct.activeConcurrency})` : 'Sẵn sàng';
  let summaryEn = isPaygApi
    ? `Ready — $${(availablePrepaid ?? 0).toFixed(2)} balance (${tierInfo.currentTier.nameEn}).`
    : `Ready — ${sessRem.toLocaleString()} 5h tokens & ${wkRem.toLocaleString()} weekly tokens available.`;
  let summaryVi = isPaygApi
    ? `Sẵn sàng — còn $${(availablePrepaid ?? 0).toFixed(2)} (${tierInfo.currentTier.nameVi}).`
    : `Sẵn sàng — còn ${sessRem.toLocaleString()} token 5h & ${wkRem.toLocaleString()} token tuần.`;
  let actionHintEn: string | null = null;
  let actionHintVi: string | null = null;
  let severity: AccountCanonicalStatus['severity'] = 'healthy';

  if (primaryBlocker === 'account_removed' || primaryBlocker === 'account_disabled') {
    severity = 'blocked';
    statusBadgeEn = 'Disabled';
    statusBadgeVi = 'Đang tắt';
    summaryEn = 'Account is disabled and cannot execute requests.';
    summaryVi = 'Tài khoản đang bị tắt và không thể xử lý yêu cầu.';
    actionHintEn = 'Enable this account or switch to another active account.';
    actionHintVi = 'Bật lại tài khoản này hoặc chuyển sang tài khoản đang hoạt động.';
  } else if (primaryBlocker === 'subscription_inactive') {
    severity = 'blocked';
    statusBadgeEn = 'Subscription Expired';
    statusBadgeVi = 'Hết hạn gói';
    summaryEn = 'Monthly subscription is inactive or expired.';
    summaryVi = 'Gói đăng ký hàng tháng đã hết hạn hoặc tạm dừng.';
    actionHintEn = 'Renew the subscription or switch account.';
    actionHintVi = 'Gia hạn gói đăng ký hoặc chuyển tài khoản.';
  } else if (primaryBlocker === 'insufficient_prepaid_credits') {
    severity = 'blocked';
    statusBadgeEn = 'Balance Depleted';
    statusBadgeVi = 'Hết tín dụng API';
    summaryEn = `API balance is $${(prepaidBalance ?? 0).toFixed(2)} (available $${(availablePrepaid ?? 0).toFixed(2)} after reservations) and AI credit overages are OFF.`;
    summaryVi = `Số dư tín dụng API là $${(prepaidBalance ?? 0).toFixed(2)} (khả dụng $${(availablePrepaid ?? 0).toFixed(2)} sau giữ chỗ) và chi vượt hạn mức đang TẮT.`;
    actionHintEn = 'Top up API credits, enable AI credit overages, or switch account.';
    actionHintVi = 'Nạp thêm tín dụng API, bật chi vượt hạn mức hoặc chuyển tài khoản.';
  } else if (primaryBlocker === 'insufficient_wallet_for_overage') {
    severity = 'blocked';
    statusBadgeEn = 'Wallet Insufficient';
    statusBadgeVi = 'Ví không đủ tiền';
    summaryEn = 'Purchased AI credits are exhausted and your designated wallet cannot cover additional overage usage.';
    summaryVi = 'Tín dụng AI đã hết và ví tiền chính không đủ chi trả phần vượt mức.';
    actionHintEn = 'Top up AI credits, earn funds into your wallet, or switch account.';
    actionHintVi = 'Nạp thêm tín dụng AI, bổ sung tiền vào ví hoặc chuyển tài khoản.';
  } else if (primaryBlocker === 'monthly_spending_cap_reached') {
    severity = 'blocked';
    statusBadgeEn = 'Spending Cap Reached';
    statusBadgeVi = 'Chạm trần chi tiêu';
    summaryEn = `Monthly spending cap reached ($${spentUsd.toFixed(2)} / $${(capUsd ?? 0).toFixed(2)}). Balance ($${(prepaidBalance ?? 0).toFixed(2)}) cannot be spent until the cap is raised.`;
    summaryVi = `Đã chạm trần chi tiêu tháng ($${spentUsd.toFixed(2)} / $${(capUsd ?? 0).toFixed(2)}). Số dư ($${(prepaidBalance ?? 0).toFixed(2)}) chưa thể dùng cho tới khi nâng trần chi tiêu.`;
    actionHintEn = 'Raise or remove the Monthly Spending Cap to resume immediately.';
    actionHintVi = 'Nâng hoặc gỡ Trần chi tiêu hàng tháng để tiếp tục ngay.';
  } else if (primaryBlocker === 'session_quota_exhausted') {
    severity = 'blocked';
    statusBadgeEn = '5h Quota Exhausted';
    statusBadgeVi = 'Hết Quota 5h';
    summaryEn = `5-hour rolling token quota exhausted (${sessRem.toLocaleString()} / ${sessTotal.toLocaleString()} remaining).`;
    summaryVi = `Hết hạn mức cửa sổ 5 giờ (còn ${sessRem.toLocaleString()} / ${sessTotal.toLocaleString()}).`;
    actionHintEn = 'Wait for the 5-hour quota reset or switch account.';
    actionHintVi = 'Chờ mốc hồi Quota 5h hoặc đổi tài khoản.';
  } else if (primaryBlocker === 'weekly_quota_exhausted') {
    severity = 'blocked';
    statusBadgeEn = 'Weekly Exhausted';
    statusBadgeVi = 'Hết Quota tuần';
    summaryEn = `Weekly token pool exhausted (${wkRem.toLocaleString()} / ${wkTotal.toLocaleString()} remaining).`;
    summaryVi = `Hết hồ Quota tuần (còn ${wkRem.toLocaleString()} / ${wkTotal.toLocaleString()}).`;
    actionHintEn = 'Wait for weekly reset or switch account.';
    actionHintVi = 'Chờ mốc hồi Quota tuần hoặc đổi tài khoản.';
  } else if (primaryBlocker === 'provider_overloaded') {
    severity = 'warning';
    statusBadgeEn = 'Provider Overloaded';
    statusBadgeVi = 'Quá tải tạm thời';
    summaryEn = 'Shared-capacity provider is temporarily overloaded. Requests will resume automatically.';
    summaryVi = 'Nền tảng dùng chung đang quá tải tạm thời. Hệ thống sẽ tự động tiếp tục.';
    actionHintEn = 'Wait briefly for shared capacity to clear or switch account.';
    actionHintVi = 'Chờ giây lát để tải hệ thống giảm hoặc đổi tài khoản.';
  } else if (primaryBlocker === 'rpd_limit_exceeded') {
    severity = 'blocked';
    statusBadgeEn = 'Daily RPD Reached';
    statusBadgeVi = 'Chạm RPD ngày';
    summaryEn = `Daily request limit reached (${rpdUsed.toLocaleString()} / ${(rpdLimit ?? 0).toLocaleString()} RPD). Resets on next daily boundary.`;
    summaryVi = `Đã chạm giới hạn yêu cầu trong ngày (${rpdUsed.toLocaleString()} / ${(rpdLimit ?? 0).toLocaleString()} RPD). Tự hồi vào mốc sang ngày.`;
    actionHintEn = 'Wait for daily RPD reset, upgrade usage tier, or switch account.';
    actionHintVi = 'Chờ mốc hồi RPD ngày, lên hạng sử dụng, hoặc đổi tài khoản.';
  } else if (primaryBlocker === 'rpm_limit_exceeded' || primaryBlocker === 'tpm_limit_exceeded') {
    severity = 'warning';
    statusBadgeEn = primaryBlocker === 'rpm_limit_exceeded' ? 'RPM Rate Limited' : 'TPM Rate Limited';
    statusBadgeVi = primaryBlocker === 'rpm_limit_exceeded' ? 'Chạm giới hạn RPM' : 'Chạm giới hạn TPM';
    summaryEn =
      rateLimitStrategy === 'token_bucket'
        ? 'Continuous token bucket is refilling. Requests will resume automatically within seconds.'
        : 'Per-minute request/token throughput window is saturated. Auto-resumes as window rolls over.';
    summaryVi =
      rateLimitStrategy === 'token_bucket'
        ? 'Xô token đang hồi liên tục. Yêu cầu sẽ tự động tiếp tục sau vài giây.'
        : 'Cửa sổ thông lượng mỗi phút đang đầy. Sẽ tự hồi khi cửa sổ trượt qua.';
    actionHintEn = 'Wait briefly for rate-limit refill or switch account.';
    actionHintVi = 'Chờ giới hạn tốc độ tự hồi hoặc đổi tài khoản.';
  } else if (primaryBlocker === 'cooldown_active') {
    severity = 'blocked';
    statusBadgeEn = 'Cooldown';
    statusBadgeVi = 'Đang làm mát';
    summaryEn = 'Account is in temporary rate-limit cooldown.';
    summaryVi = 'Tài khoản đang trong thời gian chờ giới hạn tốc độ.';
    actionHintEn = 'Wait briefly for cooldown to expire.';
    actionHintVi = 'Chờ giây lát để hết thời gian làm mát.';
  } else if (primaryBlocker === 'concurrency_limit_reached') {
    severity = 'warning';
    statusBadgeEn = `Busy (${acct.activeConcurrency}/${effectiveMaxConcurrency})`;
    statusBadgeVi = `Đầy luồng (${acct.activeConcurrency}/${effectiveMaxConcurrency})`;
    summaryEn = `All ${effectiveMaxConcurrency} concurrency slots are currently busy.`;
    summaryVi = `Toàn bộ ${effectiveMaxConcurrency} luồng đồng thời đang bận.`;
    actionHintEn = 'Will auto-resume as soon as an active task finishes.';
    actionHintVi = 'Sẽ tự tiếp tục ngay khi một luồng đang chạy hoàn tất.';
  } else if (
    creditStatus === 'low' ||
    (!isPaygApi && (sessUtilPct >= 85 || wkUtilPct >= 85))
  ) {
    severity = 'warning';
  }

  return {
    accountId: acct.id,
    providerId: acct.providerId,
    displayName: acct.displayName,
    planId: sub?.planId ?? acct.planKey ?? acct.planId,
    subscriptionInstanceId: acct.subscriptionInstanceId ?? null,
    verifiedAtSimMs: clockMs,
    lastVerifiedAtSimMs: acct.lastVerifiedAtSimMs ?? null,
    accountScopeLabel: `${providerName} · ${planSpec?.name ?? acct.planId}`,
    quota: {
      sessionPoolId: isPaygApi ? null : sess?.id ?? null,
      sessionTotalTokens: isPaygApi ? 0 : sessTotal,
      sessionUsedTokens: isPaygApi ? 0 : sessUsed,
      sessionReservedTokens: isPaygApi ? 0 : sessRes,
      sessionRemainingTokens: isPaygApi ? 0 : sessRem,
      sessionUtilizationPct: isPaygApi ? 0 : sessUtilPct,
      sessionResetAt: isPaygApi ? null : sess?.sessionResetAt ?? null,
      sessionActive: isPaygApi ? false : Boolean(sess && sess.sessionStartedAt !== null),
      weeklyPoolId: isPaygApi ? null : wk?.id ?? null,
      weeklyTotalTokens: isPaygApi ? 0 : wkTotal,
      weeklyUsedTokens: isPaygApi ? 0 : wkUsed,
      weeklyReservedTokens: isPaygApi ? 0 : wkRes,
      weeklyRemainingTokens: isPaygApi ? 0 : wkRem,
      weeklyUtilizationPct: isPaygApi ? 0 : wkUtilPct,
      weeklyResetAt: isPaygApi ? null : wk?.nextResetAt ?? null,
      quotaHealthy: !sessExhausted && !wkExhausted,
    },
    credit: {
      billingModel,
      isPaygApi,
      currency: 'USD',
      prepaidCreditBalanceUsd: prepaidBalance,
      availablePrepaidAfterReservationsUsd: availablePrepaid,
      creditStatus,
      creditOveragesEnabled,
      overageActive,
      autoRechargeEnabled: Boolean(acct.budget.autoRechargeEnabled),
      autoRechargeThresholdUsd: autoThresh,
      autoRechargeAmountUsd: acct.budget.autoRechargeAmountUsd ?? 100,
    },
    reservations: {
      activeReservationCount: acctReservations.length,
      orphanedReservationCount,
      reservedSessionTokens,
      reservedWeeklyTokens,
      reservedCostUsd,
      activeConcurrency: acct.activeConcurrency,
      maxConcurrency: effectiveMaxConcurrency,
    },
    restrictions: {
      accountStatus: acct.status,
      subscriptionStatus: subStatus,
      billingEnabled: acct.status === 'active' && !subInactive,
      routingEnabled: acct.routingEnabled !== false,
      monthlySpendingCapUsd: capUsd,
      spentThisPeriodUsd: spentUsd,
      projectedSpendWithReservationsUsd: projectedSpendUsd,
      remainingMonthlyCapUsd: remainingCapUsd,
      spendingCapReached,
      cooldownUntilMs: acct.cooldownUntilMs ?? null,
      cooldownActive,
    },
    billingProfile: {
      providerBillingModel,
      rateLimitStrategy,
      usesSubscriptionQuotaPools: !isPaygApi,
      subscriptionResetModel: isPaygApi ? null : profile.subscriptionResetModel,
      subscriptionSessionWindowHours: isPaygApi ? null : profile.subscriptionSessionWindowHours,
      usageTierId: tierInfo.currentTier.id,
      usageTierLevel: tierInfo.currentTier.level,
      usageTierNameEn: tierInfo.currentTier.nameEn,
      usageTierNameVi: tierInfo.currentTier.nameVi,
      cumulativeQualifyingSpendUsd: tierInfo.qualifyingSpendUsd,
      nextTierNameEn: tierInfo.nextTier?.nameEn ?? null,
      nextTierNameVi: tierInfo.nextTier?.nameVi ?? null,
      nextTierSpendNeededUsd: tierInfo.spendNeededForNextTierUsd,
      tierMonthlySpendCeilingUsd: tierCeilingUsd,
      creditTopUpFeeRate: profile.creditTopUpFeeRate,
    },
    rateLimits: {
      strategy: rateLimitStrategy,
      rpmUsed,
      rpmLimit: effLimits.rpmLimit,
      tpmUsed,
      tpmLimit: effLimits.tpmLimit,
      itpmRemaining,
      itpmLimit,
      otpmRemaining,
      otpmLimit,
      rpdUsed,
      rpdLimit,
      rpdResetAtSimMs: rpdLimit !== null ? dailyBounds.nextResetSimMs : null,
      providerOverloadUntilSimMs: overloadActive ? acct.providerOverloadUntilSimMs ?? null : null,
      retryAfterSimMs,
    },
    eligible,
    blockingReason: primaryBlocker,
    allBlockingReasons: reasons,
    severity,
    statusBadgeEn,
    statusBadgeVi,
    summaryEn,
    summaryVi,
    actionHintEn,
    actionHintVi,
  };
}

/**
 * Explicitly reconciles an account's pools, releases orphaned/stale reservations
 * (preventing leaked quota, reserved cost, or stuck concurrency), stamps
 * lastVerifiedAtSimMs, and returns the fresh canonical account status.
 */
export function refreshAndReconcileAccountState(
  rawCore: AiCoreState,
  accountId: string,
  clockMs: number
): {
  core: AiCoreState;
  status: AccountCanonicalStatus;
  releasedOrphanedReservations: number;
} {
  let core = reconcileAllPools(rawCore, clockMs);
  const acct = core.accounts[accountId];
  if (!acct) {
    return {
      core,
      status: getAccountCanonicalStatus(core, accountId, clockMs),
      releasedOrphanedReservations: 0,
    };
  }

  const liveStreamReqIds = new Set(
    Object.values(core.activeStreams ?? {})
      .filter((s) => s.accountId === accountId)
      .map((s) => s.requestId)
  );

  let releasedCount = 0;
  let releasedSessTok = 0;
  let releasedWkTok = 0;
  const nextReservations = { ...(core.activeReservations ?? {}) };

  for (const [reqId, res] of Object.entries(nextReservations)) {
    if (res.accountId !== accountId) continue;
    // Orphaned if not backed by any active stream (e.g., interrupted/saved mid-flight)
    if (!liveStreamReqIds.has(reqId)) {
      releasedSessTok += Math.max(0, res.reservedSessionTokens);
      releasedWkTok += Math.max(0, res.reservedWeeklyTokens);
      delete nextReservations[reqId];
      releasedCount += 1;
    }
  }

  const liveAcctReservations = Object.values(nextReservations).filter(
    (r) => r.accountId === accountId
  );
  const expectedConcurrency = Math.max(liveAcctReservations.length, liveStreamReqIds.size);

  let nextSessionPools = core.sessionPools;
  const sess = core.sessionPools[acct.sessionPoolId];
  if (sess && (releasedSessTok > 0 || (liveAcctReservations.length === 0 && sess.reservedTokens > 0))) {
    const nextResTok =
      liveAcctReservations.length === 0
        ? 0
        : Math.max(0, sess.reservedTokens - releasedSessTok);
    const nextRem = Math.max(0, sess.limitTokens - sess.usedTokens - nextResTok);
    nextSessionPools = {
      ...core.sessionPools,
      [sess.id]: {
        ...sess,
        reservedTokens: nextResTok,
        remainingTokens: nextRem,
        quotaRemaining: nextRem,
      },
    };
  }

  let nextWeeklyPools = core.weeklyPools;
  const wk = core.weeklyPools[acct.weeklyPoolId];
  if (wk && (releasedWkTok > 0 || (liveAcctReservations.length === 0 && wk.reservedTokens > 0))) {
    const nextResTok =
      liveAcctReservations.length === 0
        ? 0
        : Math.max(0, wk.reservedTokens - releasedWkTok);
    const nextRem = Math.max(0, wk.limitTokens - wk.usedTokens - nextResTok);
    nextWeeklyPools = {
      ...core.weeklyPools,
      [wk.id]: {
        ...wk,
        reservedTokens: nextResTok,
        remainingTokens: nextRem,
        quotaRemaining: nextRem,
      },
    };
  }

  const nextCooldown =
    acct.cooldownUntilMs && clockMs >= acct.cooldownUntilMs ? null : acct.cooldownUntilMs;

  core = reconcileAllPools(
    {
      ...core,
      activeReservations: nextReservations,
      sessionPools: nextSessionPools,
      weeklyPools: nextWeeklyPools,
      accounts: {
        ...core.accounts,
        [accountId]: {
          ...acct,
          activeConcurrency: Math.min(acct.maxConcurrency, expectedConcurrency),
          cooldownUntilMs: nextCooldown,
          lastVerifiedAtSimMs: clockMs,
        },
      },
    },
    clockMs
  );

  return {
    core,
    status: getAccountCanonicalStatus(core, accountId, clockMs),
    releasedOrphanedReservations: releasedCount,
  };
}

export function diagnoseSubscriptionQuota(
  rawCore: AiCoreState,
  subscriptionId: string,
  clockMs: number
): QuotaDiagnosticReport | null {
  const core = reconcileAllPools(rawCore, clockMs);
  const sub = core.subscriptions?.[subscriptionId];
  if (!sub) return null;
  const acct = core.accounts[sub.accountId];
  const sess = core.sessionPools[sub.sessionPoolId] ?? null;
  const wk = core.weeklyPools[sub.weeklyPoolId] ?? null;

  const reasons: string[] = [];
  if (sub.status !== 'active') reasons.push(`subscription_status:${sub.status}`);
  if (!acct) {
    reasons.push('missing_account_record');
  } else {
    const canonical = getAccountCanonicalStatus(core, acct.id, clockMs);
    if (acct.removedAt) reasons.push('account_removed');
    if (acct.status !== 'active') reasons.push(`account_status:${acct.status}`);
    if (!acct.subscriptionActive) reasons.push('account_subscription_inactive');
    if (acct.routingEnabled === false) reasons.push('routing_disabled');
    if (canonical.restrictions.cooldownActive) {
      reasons.push('cooldown_active');
    }
    if (canonical.credit.isPaygApi && canonical.credit.creditStatus === 'exhausted') {
      reasons.push('insufficient_prepaid_credits');
    }
    if (canonical.restrictions.spendingCapReached) {
      reasons.push('spending_budget_exhausted');
    }
  }
  const isPaygDiag =
    acct !== undefined &&
    (acct.budget.billingModel === 'pay_as_you_go_api' ||
      typeof acct.budget.prepaidCreditBalanceUsd === 'number');
  if (!isPaygDiag) {
    if (!sess || sess.remainingTokens <= 0) reasons.push('session_quota_exhausted');
    if (!wk || wk.remainingTokens <= 0) reasons.push('weekly_quota_exhausted');
  }

  const budgetRemainingUsd =
    acct && acct.budget.monthlyBudgetUsd !== null
      ? Math.max(
          0,
          Math.round((acct.budget.monthlyBudgetUsd - acct.budget.spentThisPeriodUsd) * 100) /
            100
        )
      : null;

  return {
    subscriptionId: sub.id,
    accountId: sub.accountId,
    providerId: sub.providerId,
    planId: sub.planId,
    isEligible: reasons.length === 0,
    reasons: reasons.length > 0 ? reasons : ['healthy_and_available'],
    sessionPool: sess
      ? {
          poolId: sess.id,
          ownerSubscriptionId: sess.ownerSubscriptionId ?? null,
          limitTokens: sess.limitTokens,
          usedTokens: sess.usedTokens,
          reservedTokens: sess.reservedTokens,
          remainingTokens: sess.remainingTokens,
          status: sess.status,
        }
      : null,
    weeklyPool: wk
      ? {
          poolId: wk.id,
          ownerSubscriptionId: wk.ownerSubscriptionId ?? null,
          limitTokens: wk.limitTokens,
          usedTokens: wk.usedTokens,
          reservedTokens: wk.reservedTokens,
          remainingTokens: wk.remainingTokens,
          status: wk.status,
        }
      : null,
    budgetRemainingUsd,
    sharedPoolOwnerSubscriptionId: sub.sharedPoolOwnerSubscriptionId ?? null,
  };
}

/**
 * Idempotent migration & deduplication pass for existing saves.
 * - Forces GameClock-only simulation while preserving exact quota consumption,
 *   remaining quota, and remaining reset windows when migrating old Real-Time saves.
 * - Ensures every subscription has complete Monthly Subscription lifecycle metadata.
 * - Preserves genuinely separate accounts and historical ledger entries intact.
 */
export function migrateAndDeduplicateAiCore(
  rawCore: AiCoreState,
  clockMs: number,
  anchorRealNowMs = Date.now()
): AiCoreState {
  const retiredSet = new Set<string>(RETIRED_LEGACY_MODEL_IDS);
  const wasLegacyRealWorldMode =
    (rawCore.quotaClockMode as string | undefined) === 'real_world_clock';

  // Step 1: Safely remap any Real-World-Clock anchored pools onto GameClock WITHOUT refilling/wiping quota!
  const remappedSessionPools: Record<string, FiveHourSessionPool> = {};
  for (const [id, pool] of Object.entries(rawCore.sessionPools)) {
    const dur = Math.max(1_000, pool.windowDurationMs || FIVE_HOURS_MS);
    if (
      pool.sessionStartedAt !== null &&
      pool.sessionResetAt !== null &&
      (wasLegacyRealWorldMode || pool.sessionStartedAt > clockMs)
    ) {
      const refNow = Math.min(anchorRealNowMs, pool.sessionResetAt);
      const remainingWindowMs = Math.max(
        60_000,
        Math.min(dur, pool.sessionResetAt - refNow)
      );
      const nextResetAt = clockMs + remainingWindowMs;
      const nextStartAt = nextResetAt - dur;
      remappedSessionPools[id] = {
        ...pool,
        sessionStartedAt: nextStartAt,
        sessionResetAt: nextResetAt,
        resetAt: nextResetAt,
      };
    } else {
      remappedSessionPools[id] = pool;
    }
  }

  const targetBounds = getWeekWindowBounds(clockMs, GAME_CLOCK_TIMEZONE);
  const remappedWeeklyPools: Record<string, WeeklyQuotaPool> = {};
  for (const [id, pool] of Object.entries(rawCore.weeklyPools)) {
    if (
      wasLegacyRealWorldMode ||
      pool.weekStartedAt > clockMs ||
      pool.nextResetAt > clockMs + 14 * 86_400_000 ||
      pool.timeZone !== GAME_CLOCK_TIMEZONE
    ) {
      remappedWeeklyPools[id] = {
        ...pool,
        timeZone: GAME_CLOCK_TIMEZONE,
        weekStartedAt: targetBounds.weekStartedAt,
        nextResetAt: targetBounds.nextResetAt,
        resetAt: targetBounds.nextResetAt,
      };
    } else {
      remappedWeeklyPools[id] = pool;
    }
  }

  const preMigratedCore: AiCoreState = {
    ...rawCore,
    timeZone: GAME_CLOCK_TIMEZONE,
    quotaClockMode: 'simulated_game_clock',
    sessionPools: remappedSessionPools,
    weeklyPools: remappedWeeklyPools,
  };

  const reconciled = reconcileAllPools(preMigratedCore, clockMs);
  const existingSubs = reconciled.subscriptions ?? {};
  const nextSubs: Record<string, SubscriptionInstance> = {};
  const nextAccounts: Record<string, AiAccountState> = {};
  const nextSessionPools = { ...reconciled.sessionPools };
  const nextWeeklyPools = { ...reconciled.weeklyPools };
  const seenAccountIds = new Set<string>();

  for (const acct of Object.values(reconciled.accounts)) {
    if (seenAccountIds.has(acct.id)) continue;
    seenAccountIds.add(acct.id);

    // Strip inactive legacy studio placeholder without refilling or creating fake accounts
    if (
      acct.providerId === 'sunlit_simulated' &&
      !acct.subscriptionActive &&
      acct.planId === 'none'
    ) {
      continue;
    }

    const canonicalSubId = acct.subscriptionInstanceId ?? `sub_${acct.id}`;
    const matchingSub =
      existingSubs[canonicalSubId] ??
      Object.values(existingSubs).find((s) => s.accountId === acct.id);

    const isLegacySimulated = acct.providerId === 'sunlit_simulated';
    const migratedProviderId = isLegacySimulated ? 'openai' : acct.providerId;
    const migratedPlatformId = isLegacySimulated
      ? 'openai_api'
      : acct.servingPlatformId;
    const migratedPlanId = isLegacySimulated
      ? acct.planId === 'starter'
        ? 'openai_starter'
        : 'openai_pro'
      : matchingSub?.planId ?? acct.planKey ?? acct.planId;
    const planDef = SUBSCRIPTION_PLAN_REGISTRY[migratedPlanId];
    const monthlyPrice =
      matchingSub?.monthlyPrice ?? planDef?.monthlyPrice ?? acct.monthlyRecurringCost ?? acct.weeklyRecurringCost ?? 45;

    const sess = nextSessionPools[acct.sessionPoolId];
    const wk = nextWeeklyPools[acct.weeklyPoolId];

    if (sess && !sess.ownerSubscriptionId) {
      nextSessionPools[sess.id] = { ...sess, ownerSubscriptionId: canonicalSubId };
    }
    if (wk && !wk.ownerSubscriptionId) {
      nextWeeklyPools[wk.id] = { ...wk, ownerSubscriptionId: canonicalSubId };
    }

    const rawAllowed =
      matchingSub && matchingSub.entitlements.allowedModelIds.length > 0
        ? matchingSub.entitlements.allowedModelIds
        : acct.allowedModelIds;
    let cleanedAllowed = rawAllowed.filter((id) => !retiredSet.has(id));
    if (cleanedAllowed.length === 0 && isLegacySimulated) {
      cleanedAllowed = planDef ? [...planDef.includedModelIds] : ['openai/gpt-4o-mini'];
    }

    const isActive = acct.subscriptionActive && acct.status === 'active' && !acct.removedAt;
    const selectedModel =
      matchingSub?.selectedModelId && !retiredSet.has(matchingSub.selectedModelId)
        ? matchingSub.selectedModelId
        : cleanedAllowed[0] ?? null;

    const subStatus: SubscriptionStatus = acct.removedAt
      ? 'cancelled'
      : matchingSub?.subscriptionStatus === 'renewal_required' ||
        matchingSub?.subscriptionStatus === 'expired'
      ? matchingSub.subscriptionStatus
      : isActive
      ? 'active'
      : 'expired';

    const startedAt = matchingSub?.startedAt ?? matchingSub?.purchasedAtMs ?? acct.createdAt ?? clockMs;
    const periodStart = matchingSub?.currentPeriodStart ?? matchingSub?.activatedAtMs ?? startedAt;
    const rawPeriodEnd =
      matchingSub?.currentPeriodEnd ??
      matchingSub?.nextBillingAt ??
      matchingSub?.nextRenewalAtMs;
    const periodEnd =
      typeof rawPeriodEnd === 'number' && Number.isFinite(rawPeriodEnd)
        ? rawPeriodEnd <= clockMs && isActive
          ? clockMs + MONTHLY_SUBSCRIPTION_MS
          : rawPeriodEnd
        : periodStart + MONTHLY_SUBSCRIPTION_MS;

    const sub: SubscriptionInstance = matchingSub
      ? {
          ...matchingSub,
          id: canonicalSubId,
          subscriptionId: canonicalSubId,
          accountId: acct.id,
          providerId: migratedProviderId,
          planId: migratedPlanId,
          monthlyPrice,
          billingPeriod: 'monthly',
          startedAt,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          nextBillingAt: periodEnd,
          nextRenewalAtMs: periodEnd,
          autoRenewEnabled: matchingSub.autoRenewEnabled ?? true,
          subscriptionStatus: subStatus,
          selectedModelId: selectedModel,
          status: subStatus,
          entitlements: {
            ...matchingSub.entitlements,
            allowedModelIds: cleanedAllowed,
          },
          sessionPoolId: acct.sessionPoolId,
          weeklyPoolId: acct.weeklyPoolId,
          paymentHistory: matchingSub.paymentHistory ?? [],
          renewalHistory: matchingSub.renewalHistory ?? [],
        }
      : {
          id: canonicalSubId,
          subscriptionId: canonicalSubId,
          providerId: migratedProviderId,
          accountSlotId: `slot_${Object.keys(nextSubs).length + 1}`,
          accountId: acct.id,
          planId: migratedPlanId,
          monthlyPrice,
          billingPeriod: 'monthly',
          startedAt,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          nextBillingAt: periodEnd,
          autoRenewEnabled: true,
          subscriptionStatus: subStatus,
          purchasedAtMs: startedAt,
          activatedAtMs: periodStart,
          nextRenewalAtMs: periodEnd,
          status: subStatus,
          selectedModelId: selectedModel,
          entitlements: {
            allowedModelIds: cleanedAllowed,
            fiveHourTokenAllowance: sess?.limitTokens ?? 0,
            weeklyTokenAllowance: wk?.limitTokens ?? 0,
            rpmLimit: 60,
            tpmLimit: 600_000,
            maxContextRestriction: null,
            maxOutputRestriction: null,
            concurrencyLimit: acct.maxConcurrency,
            spendingAllowanceUsd: acct.budget.monthlyBudgetUsd,
          },
          sessionPoolId: acct.sessionPoolId,
          weeklyPoolId: acct.weeklyPoolId,
          sharedPoolOwnerSubscriptionId: acct.sharedPoolGroupId ? acct.sharedPoolGroupId : null,
          health: isActive ? 'healthy' : 'degraded',
          planHistory: [
            {
              timestamp: startedAt,
              fromPlanId: null,
              toPlanId: migratedPlanId,
              note: 'Migrated canonical monthly subscription instance',
            },
          ],
          paymentHistory: [],
          renewalHistory: [],
        };

    nextSubs[canonicalSubId] = sub;
    const migratedDraftAcct: AiAccountState = {
      ...acct,
      providerId: migratedProviderId,
      servingPlatformId: migratedPlatformId,
      displayName: rebrandLegacyAccountDisplayName(
        acct.displayName,
        migratedProviderId,
        migratedPlanId
      ),
      planKey: migratedPlanId,
      monthlyRecurringCost: monthlyPrice,
      weeklyRecurringCost: 0,
      allowedModelIds: cleanedAllowed,
      subscriptionInstanceId: canonicalSubId,
      subscriptionActive: subStatus === 'active',
      status: acct.removedAt ? 'inactive' : subStatus === 'active' ? 'active' : 'expired',
    };
    const migProfile = getProviderBillingProfile(migratedProviderId);
    const migBillingModel = resolveAccountBillingModel(migratedDraftAcct);
    const migRateStrategy = resolveAccountRateLimitStrategy(migratedDraftAcct);
    const migTier = resolveUsageTierForAccount(migratedDraftAcct, clockMs);
    const migEffLimits = getEffectiveAccountRateLimits(
      { ...reconciled, subscriptions: nextSubs },
      migratedDraftAcct,
      null,
      clockMs
    );
    const migDailyBounds = getDailyRateWindowBounds(clockMs, migProfile.dailyResetUtcHour);
    const migDailySame = migratedDraftAcct.dailyRequestWindowKey === migDailyBounds.windowKey;

    nextAccounts[acct.id] = {
      ...migratedDraftAcct,
      providerBillingModel: migBillingModel,
      rateLimitStrategy: migRateStrategy,
      usageTierId: migTier.currentTier.id,
      usageTierLevel: migTier.currentTier.level,
      cumulativeQualifyingSpendUsd: Math.max(
        migratedDraftAcct.cumulativeQualifyingSpendUsd ?? 0,
        getQualifyingSpendForTier(migratedDraftAcct)
      ),
      maxConcurrency: isUsageBasedApiAccount(migratedDraftAcct)
        ? Math.max(migratedDraftAcct.maxConcurrency, migTier.currentTier.concurrencyLimit)
        : migratedDraftAcct.maxConcurrency,
      tokenBucket:
        migRateStrategy === 'token_bucket'
          ? migratedDraftAcct.tokenBucket
            ? refillTokenBucket(migratedDraftAcct.tokenBucket, migEffLimits, clockMs)
            : createInitialTokenBucketState(migEffLimits, clockMs)
          : migratedDraftAcct.tokenBucket ?? null,
      dailyRequestCount: migDailySame ? Math.max(0, migratedDraftAcct.dailyRequestCount ?? 0) : 0,
      dailyRequestWindowKey: migDailyBounds.windowKey,
      dailyRequestResetAtSimMs: migDailyBounds.nextResetSimMs,
      billingTransactions: migratedDraftAcct.billingTransactions ?? [],
    };
  }

  // Strip retired models from active catalog and normalize persisted custom/news models
  // (non-destructively repairs malformed legacy entries without wiping player accounts)
  const nextModels: Record<string, CoreModelSpec> = normalizeAiCoreModels(
    FULL_DEFAULT_MODEL_CATALOG,
    reconciled.models as Record<string, unknown>,
    retiredSet
  );

  const nextRouter = reconciled.router
    ? {
        ...reconciled.router,
        unlocked: Boolean(reconciled.router.unlocked),
        enabled: Boolean(reconciled.router.unlocked && reconciled.router.enabled),
        preferSameProviderFirst: reconciled.router.preferSameProviderFirst ?? true,
        fallbackOrder: Array.isArray(reconciled.router.fallbackOrder)
          ? reconciled.router.fallbackOrder.filter((id) => Boolean(nextAccounts[id]))
          : [],
        aliases: { ...DEFAULT_MODEL_ALIASES },
      }
    : undefined;

  return migrateModelLifecycleState({
    ...reconciled,
    timeZone: GAME_CLOCK_TIMEZONE,
    quotaClockMode: 'simulated_game_clock',
    subscriptions: nextSubs,
    accounts: nextAccounts,
    sessionPools: nextSessionPools,
    weeklyPools: nextWeeklyPools,
    models: nextModels,
    router: nextRouter,
  });
}
