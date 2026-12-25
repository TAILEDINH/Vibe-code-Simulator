import {
  getDailyRateWindowBounds,
  getEffectiveAccountRateLimits,
  getProviderBillingProfile,
  isUsageBasedApiAccount,
  refillTokenBucket,
  resolveUsageTierForAccount,
} from './billingProfiles';
import { splitCreditAndOverage } from './accountManager';
import { calculateRequestCost, clonePricingSnapshot } from './costCalculator';
import { SUBSCRIPTION_PLAN_REGISTRY } from './providers';
import {
  getRateWindowUsage,
  reconcileAllPools,
  releaseSessionPoolReservation,
  releaseWeeklyPoolReservation,
  reserveFromSessionPool,
  reserveFromWeeklyPool,
  settleSessionPoolReservation,
  settleWeeklyPoolReservation,
} from './quotaEngine';
import { estimateRequestTokens } from './tokenEstimator';
import {
  ActiveTokenStream,
  AiAccountState,
  AiCoreState,
  AiRequestInput,
  AiRequestResult,
  CoreModelSpec,
  CostBreakdown,
  RejectionReason,
  RequestLifecycleStatus,
  ReservationRecord,
  TokenMeasurementMethod,
  TokenUsageBreakdown,
  UsageRecord,
} from './types';

export function makeRejectedRecord(params: {
  requestId: string;
  nowMs: number;
  input: AiRequestInput;
  account: AiAccountState | undefined;
  model: CoreModelSpec | undefined;
  usage: TokenUsageBreakdown;
  measurementMethod: TokenMeasurementMethod;
  reason: RejectionReason;
}): UsageRecord {
  const { requestId, nowMs, input, account, model, usage, measurementMethod, reason } =
    params;

  const fallbackPricing = model
    ? clonePricingSnapshot(model.pricing)
    : {
        pricingVersion: 'unassigned',
        pricingStatus: 'unknown' as const,
        currency: 'USD' as const,
        standardInputPerMillion: null,
        cachedInputPerMillion: null,
        cacheWritePerMillion: null,
        outputPerMillion: null,
        reasoningPerMillion: null,
        perToolCallCharge: 0,
        cachedIsSubsetOfInput: true,
        billReasoningSeparately: false,
      };

  const zeroCost: CostBreakdown = {
    pricingStatus: fallbackPricing.pricingStatus,
    pricingVersion: fallbackPricing.pricingVersion,
    standardInputTokensBilled: 0,
    cachedInputTokensBilled: 0,
    cacheWriteTokensBilled: 0,
    outputTokensBilled: 0,
    reasoningTokensBilled: 0,
    standardInputCost: 0,
    cachedInputCost: 0,
    cacheWriteCost: 0,
    outputCost: 0,
    reasoningCost: 0,
    toolCost: 0,
    totalCost: fallbackPricing.pricingStatus === 'unknown' ? null : 0,
  };

  return {
    requestId,
    timestamp: nowMs,
    projectId: input.projectId ?? null,
    taskId: input.taskId ?? null,
    departmentId: input.departmentId ?? null,
    agentId: input.agentId ?? null,
    providerId: account?.providerId ?? model?.originId ?? 'unknown',
    servingPlatformId:
      account?.servingPlatformId ?? model?.servingPlatformId ?? 'unknown',
    accountId: input.accountId,
    modelId: input.modelId,
    modelVersion: model?.version ?? 'unknown',
    requestType: input.requestType,
    usage,
    toolDefinitionTokens: 0,
    multimodalUsage: input.multimodalUsage,
    costBreakdown: zeroCost,
    pricingSnapshot: fallbackPricing,
    cost: 0,
    quotaDeduction: 0,
    quotaPoolIdsCharged: [],
    durationMs: 0,
    status: 'rejected',
    failureReason: reason,
    measurementMethod,
    pricingVersion: fallbackPricing.pricingVersion,
    overrunDetected: false,
  };
}

export function isDemoPaygAccount(
  core: AiCoreState,
  account: AiAccountState | undefined | null
): boolean {
  if (!account) return false;
  if (isUsageBasedApiAccount(account)) return true;
  const sub = account.subscriptionInstanceId
    ? core.subscriptions?.[account.subscriptionInstanceId]
    : undefined;
  const planDef = sub
    ? SUBSCRIPTION_PLAN_REGISTRY[sub.planId]
    : SUBSCRIPTION_PLAN_REGISTRY[account.planKey ?? account.planId];
  return (
    planDef?.billingModel === 'pay_as_you_go_api' ||
    typeof account.budget.prepaidCreditBalanceUsd === 'number'
  );
}

/**
 * 12-Step Preflight Request Validator (Part 4.5 strict ordering).
 * Assumes `core` pools have been reconciled at `nowMs`.
 */
export function validatePreflight(
  core: AiCoreState,
  input: AiRequestInput,
  usage: TokenUsageBreakdown,
  cost: CostBreakdown,
  nowMs: number,
  requestId: string
): RejectionReason | null {
  if (core.recordedRequestIds.includes(requestId)) {
    return 'duplicate_request_id';
  }

  // 1-2. Account exists & active + Subscription active (authoritative SubscriptionInstance check)
  const account = core.accounts[input.accountId];
  if (!account) return 'account_not_found';
  if (account.status !== 'active') return 'account_inactive';
  if (!account.subscriptionActive) return 'subscription_inactive';

  const sub = account.subscriptionInstanceId
    ? core.subscriptions?.[account.subscriptionInstanceId]
    : undefined;
  if (
    sub &&
    (sub.status !== 'active' ||
      (sub.subscriptionStatus !== undefined && sub.subscriptionStatus !== 'active'))
  ) {
    return 'subscription_inactive';
  }

  // 3. Model available & permitted for subscription/account
  const model = core.models[input.modelId];
  if (!model) return 'model_not_found';
  if (!model.available) return 'model_unavailable';
  const permittedModels = sub ? sub.entitlements.allowedModelIds : account.allowedModelIds;
  if (!permittedModels.includes(model.id)) {
    return 'model_not_permitted_for_account';
  }
  if (input.rejectIfPricingUnknown && cost.pricingStatus === 'unknown') {
    return 'pricing_unverified';
  }

  // 4. Context window (model & subscription restriction)
  const maxCtx =
    sub?.entitlements.maxContextRestriction !== null &&
    sub?.entitlements.maxContextRestriction !== undefined
      ? Math.min(model.contextWindow, sub.entitlements.maxContextRestriction)
      : model.contextWindow;
  if (usage.inputTokens > maxCtx) {
    return 'context_window_exceeded';
  }

  // 5. Maximum output tokens (model & subscription restriction)
  const maxOut =
    sub?.entitlements.maxOutputRestriction !== null &&
    sub?.entitlements.maxOutputRestriction !== undefined
      ? Math.min(model.maxOutputTokens, sub.entitlements.maxOutputRestriction)
      : model.maxOutputTokens;
  if (usage.outputTokens > maxOut) {
    return 'max_output_exceeded';
  }

  // 5b. Provider transient shared-capacity overload check
  if (account.providerOverloadUntilSimMs && nowMs < account.providerOverloadUntilSimMs) {
    return 'provider_overloaded';
  }

  const limits = getEffectiveAccountRateLimits(core, account, model, nowMs);

  // 6. Concurrency (respects usage-tier concurrency scaling)
  if (account.activeConcurrency >= limits.concurrencyLimit) {
    return 'concurrency_limit_reached';
  }

  // 7-8. Provider-specific Rate Limit Strategy (token_bucket | rolling_window | fixed_window | concurrency | provider_managed)
  const spreadSpan = (input.scheduledSpanSimMinutes ?? 0) > 1;
  if (limits.strategy === 'token_bucket') {
    const bucket = refillTokenBucket(account.tokenBucket, limits, nowMs);
    if (bucket.availableRequests + 1e-6 < 1) {
      return 'rpm_limit_exceeded';
    }
    const effectiveInputForItpm = limits.cachedTokensExemptFromItpm
      ? Math.max(0, usage.inputTokens - usage.cachedInputTokens)
      : usage.inputTokens;
    if (!spreadSpan) {
      if (
        bucket.availableInputTokens < effectiveInputForItpm ||
        bucket.availableOutputTokens < usage.outputTokens
      ) {
        return 'tpm_limit_exceeded';
      }
    }
  } else if (limits.strategy !== 'concurrency') {
    const { rpmUsed, tpmUsed } = getRateWindowUsage(
      core.rateEvents[account.id],
      nowMs,
      limits.strategy
    );
    if ((spreadSpan ? 1 : rpmUsed + 1) > limits.rpmLimit) {
      return 'rpm_limit_exceeded';
    }
    if ((spreadSpan ? usage.totalTokens : tpmUsed + usage.totalTokens) > limits.tpmLimit) {
      return 'tpm_limit_exceeded';
    }
  }

  // 8b. Daily RPD check (e.g. Solstice PayGo / AetherMind daily cap)
  if (limits.rpdLimit !== null) {
    const profile = getProviderBillingProfile(account.providerId);
    const dailyBounds = getDailyRateWindowBounds(nowMs, profile.dailyResetUtcHour);
    const dailyUsed =
      account.dailyRequestWindowKey === dailyBounds.windowKey
        ? account.dailyRequestCount ?? 0
        : 0;
    if (dailyUsed + 1 > limits.rpdLimit) {
      return 'rpd_limit_exceeded';
    }
  }

  const bypassSubPools = isDemoPaygAccount(core, account);

  // 9-10. Subscription Quota Pools (ONLY for subscription_quota accounts — NEVER for usage-based API accounts!)
  if (!bypassSubPools) {
    const sessionPool = core.sessionPools[account.sessionPoolId];
    if (!sessionPool || sessionPool.remainingTokens < usage.totalTokens) {
      return 'session_quota_exhausted';
    }

    const weeklyPool = core.weeklyPools[account.weeklyPoolId];
    if (!weeklyPool || weeklyPool.remainingTokens < usage.totalTokens) {
      return 'weekly_quota_exhausted';
    }
  }

  // 11. Financial Controls: Prepaid Balance & Monthly Spending Cap (reservation-aware)
  const streamByRequestId = new Map<string, ActiveTokenStream>();
  for (const st of Object.values(core.activeStreams ?? {})) {
    if (st.accountId === account.id) {
      streamByRequestId.set(st.requestId, st);
    }
  }
  let reservedCostUsd = 0;
  for (const res of Object.values(core.activeReservations ?? {})) {
    if (res.accountId !== account.id) continue;
    const st = streamByRequestId.get(res.requestId);
    if (st) {
      reservedCostUsd += Math.max(0, st.plannedTurnCostUsd - st.consumedCostInTurn);
    } else {
      reservedCostUsd += Math.max(0, res.estimatedCostUsd ?? 0);
    }
  }
  const reqCostUsd = Math.max(0, cost.totalCost ?? 0);

  const isPayg = bypassSubPools;
  if (isPayg) {
    const prepaid = account.budget.prepaidCreditBalanceUsd ?? 0;
    const availablePrepaid = Math.max(0, prepaid - reservedCostUsd);
    const split = splitCreditAndOverage({
      costUsd: reqCostUsd,
      prepaidCreditBalanceUsd: availablePrepaid,
      creditOveragesEnabled: Boolean(account.budget.creditOveragesEnabled),
      walletBalanceUsd: undefined,
    });
    if (!split.authorized) {
      return split.reason ?? 'insufficient_prepaid_credits';
    }
  }

  const effectiveMonthlyCap =
    account.budget.monthlyBudgetUsd !== null && limits.tierMonthlySpendCeilingUsd !== null
      ? Math.min(account.budget.monthlyBudgetUsd, limits.tierMonthlySpendCeilingUsd)
      : account.budget.monthlyBudgetUsd ?? (isPayg ? limits.tierMonthlySpendCeilingUsd : null);

  if (effectiveMonthlyCap !== null) {
    const projectedSpend =
      account.budget.spentThisPeriodUsd + reservedCostUsd + reqCostUsd;
    if (projectedSpend > effectiveMonthlyCap + 1e-9) {
      return 'budget_limit_exceeded';
    }
  }

  return null;
}

const MAX_AI_LEDGER_RECORDS = 500;
const MAX_RECORDED_REQUEST_IDS = 600;

function updateLedgerRecordById(
  ledger: UsageRecord[],
  requestId: string,
  updater: (rec: UsageRecord) => UsageRecord
): UsageRecord[] {
  const idx = ledger.findIndex((rec) => rec.requestId === requestId);
  if (idx === -1) return ledger;
  const next = ledger.slice();
  next[idx] = updater(ledger[idx]!);
  return next;
}

function appendImmutableRecord(core: AiCoreState, record: UsageRecord): AiCoreState {
  if (core.recordedRequestIds.includes(record.requestId)) {
    return core;
  }
  const nextLedger =
    core.ledger.length >= MAX_AI_LEDGER_RECORDS
      ? [record, ...core.ledger.slice(0, MAX_AI_LEDGER_RECORDS - 1)]
      : [record, ...core.ledger];
  const nextIds =
    core.recordedRequestIds.length >= MAX_RECORDED_REQUEST_IDS
      ? [...core.recordedRequestIds.slice(-(MAX_RECORDED_REQUEST_IDS - 1)), record.requestId]
      : [...core.recordedRequestIds, record.requestId];
  return {
    ...core,
    ledger: nextLedger,
    recordedRequestIds: nextIds,
  };
}

/**
 * Reserves quota, starts the 5h window if inactive, and claims concurrency atomically.
 */
export function reserveRequest(
  rawCore: AiCoreState,
  input: AiRequestInput,
  nowMs: number
): {
  accepted: boolean;
  core: AiCoreState;
  reservation: ReservationRecord | null;
  estimatedUsage: TokenUsageBreakdown;
  measurementMethod: TokenMeasurementMethod;
  rejectedRecord: UsageRecord | null;
  rejectionReason: RejectionReason | null;
} {
  const core = reconcileAllPools(rawCore, nowMs);
  const requestId = input.requestId ?? `req_${nowMs}_${core.nextRequestSeq}`;

  const { usage: estimatedUsage, measurementMethod } = estimateRequestTokens({
    payload: input.payload,
    desiredOutputTokens: input.desiredOutputTokens,
    modelId: input.modelId,
    providerId: core.accounts[input.accountId]?.providerId,
    multimodalTokens: input.multimodalUsage?.estimatedTokens,
    cachedFraction: input.cachedFraction,
    cacheWriteTokens: input.cacheWriteTokens,
    reasoningTokens: input.reasoningTokens,
    toolCallCount: input.toolCallCount,
    toolUsageTokensMetadata: input.toolUsageTokensMetadata,
    measurementMethod: input.measurementMethod,
  });

  const model = core.models[input.modelId];
  const account = core.accounts[input.accountId];
  const estimatedCost = model
    ? calculateRequestCost(estimatedUsage, model.pricing)
    : {
        pricingStatus: 'unknown' as const,
        pricingVersion: 'unassigned',
        standardInputTokensBilled: 0,
        cachedInputTokensBilled: 0,
        cacheWriteTokensBilled: 0,
        outputTokensBilled: 0,
        reasoningTokensBilled: 0,
        standardInputCost: 0,
        cachedInputCost: 0,
        cacheWriteCost: 0,
        outputCost: 0,
        reasoningCost: 0,
        toolCost: 0,
        totalCost: null,
      };

  const rejectionReason = validatePreflight(
    core,
    input,
    estimatedUsage,
    estimatedCost,
    nowMs,
    requestId
  );

  if (rejectionReason) {
    const rejectedRecord = makeRejectedRecord({
      requestId,
      nowMs,
      input,
      account,
      model,
      usage: estimatedUsage,
      measurementMethod,
      reason: rejectionReason,
    });
    const nextCore =
      rejectionReason === 'duplicate_request_id'
        ? core
        : appendImmutableRecord(
            { ...core, nextRequestSeq: core.nextRequestSeq + 1 },
            rejectedRecord
          );

    return {
      accepted: false,
      core: nextCore,
      reservation: null,
      estimatedUsage,
      measurementMethod,
      rejectedRecord,
      rejectionReason,
    };
  }

  const bypassSubPools = isDemoPaygAccount(core, account);

  // Preflight passed: reserve atomically across session pool, weekly pool, concurrency
  let nextSessionPool = core.sessionPools[account.sessionPoolId];
  let nextWeeklyPool = core.weeklyPools[account.weeklyPoolId];
  if (!bypassSubPools) {
    const sessionRes = reserveFromSessionPool(
      nextSessionPool,
      estimatedUsage.totalTokens,
      nowMs
    );
    const weeklyRes = reserveFromWeeklyPool(
      nextWeeklyPool,
      estimatedUsage.totalTokens,
      nowMs
    );

    if (!sessionRes.ok || !weeklyRes.ok) {
      const reason: RejectionReason = !sessionRes.ok
        ? 'session_quota_exhausted'
        : 'weekly_quota_exhausted';
      const rejectedRecord = makeRejectedRecord({
        requestId,
        nowMs,
        input,
        account,
        model,
        usage: estimatedUsage,
        measurementMethod,
        reason,
      });
      return {
        accepted: false,
        core: appendImmutableRecord(
          { ...core, nextRequestSeq: core.nextRequestSeq + 1 },
          rejectedRecord
        ),
        reservation: null,
        estimatedUsage,
        measurementMethod,
        rejectedRecord,
        rejectionReason: reason,
      };
    }
    nextSessionPool = sessionRes.pool;
    nextWeeklyPool = weeklyRes.pool;
  }

  const reservationId = `res_${requestId}`;
  const reservation: ReservationRecord = {
    reservationId,
    requestId,
    createdAt: nowMs,
    accountId: account.id,
    sessionPoolId: account.sessionPoolId,
    weeklyPoolId: account.weeklyPoolId,
    modelId: model.id,
    reservedSessionTokens: bypassSubPools ? 0 : estimatedUsage.totalTokens,
    reservedWeeklyTokens: bypassSubPools ? 0 : estimatedUsage.totalTokens,
    reservedInputTokens: estimatedUsage.inputTokens,
    reservedOutputTokens: estimatedUsage.outputTokens,
    estimatedCostUsd: estimatedCost.totalCost ?? 0,
    status: 'reserved',
  };

  return {
    accepted: true,
    core: {
      ...core,
      nextRequestSeq: core.nextRequestSeq + 1,
      sessionPools: nextSessionPool
        ? {
            ...core.sessionPools,
            [account.sessionPoolId]: nextSessionPool,
          }
        : core.sessionPools,
      weeklyPools: nextWeeklyPool
        ? {
            ...core.weeklyPools,
            [account.weeklyPoolId]: nextWeeklyPool,
          }
        : core.weeklyPools,
      accounts: {
        ...core.accounts,
        [account.id]: {
          ...account,
          activeConcurrency: account.activeConcurrency + 1,
        },
      },
      activeReservations: {
        ...core.activeReservations,
        [reservationId]: reservation,
      },
    },
    reservation,
    estimatedUsage,
    measurementMethod,
    rejectedRecord: null,
    rejectionReason: null,
  };
}

/**
 * Reconciles a completed reservation against actual usage (including provider-reported overruns).
 */
export function completeReservation(
  rawCore: AiCoreState,
  reservationId: string,
  actualUsage: TokenUsageBreakdown,
  input: AiRequestInput,
  nowMs: number,
  options?: {
    measurementMethod?: TokenMeasurementMethod;
    rawProviderUsageMetadata?: Record<string, unknown>;
  }
): { core: AiCoreState; record: UsageRecord } {
  const core = reconcileAllPools(rawCore, nowMs);
  const res = core.activeReservations[reservationId];
  if (!res) {
    throw new Error(`Reservation not found: ${reservationId}`);
  }
  if (core.recordedRequestIds.includes(res.requestId)) {
    throw new Error(`Duplicate request record blocked: ${res.requestId}`);
  }

  const account = core.accounts[res.accountId];
  const model = core.models[res.modelId];
  const pricingSnapshot = clonePricingSnapshot(model.pricing);
  const costBreakdown = calculateRequestCost(actualUsage, pricingSnapshot);

  const bypassSubPools = isDemoPaygAccount(core, account);
  const delta = actualUsage.totalTokens - res.reservedSessionTokens;
  const overrunDetected = !bypassSubPools && delta > 0;

  const nextSessionPool = bypassSubPools
    ? core.sessionPools[res.sessionPoolId]
    : settleSessionPoolReservation(
        core.sessionPools[res.sessionPoolId],
        res.reservedSessionTokens,
        actualUsage.totalTokens,
        nowMs
      );
  const nextWeeklyPool = bypassSubPools
    ? core.weeklyPools[res.weeklyPoolId]
    : settleWeeklyPoolReservation(
        core.weeklyPools[res.weeklyPoolId],
        res.reservedWeeklyTokens,
        actualUsage.totalTokens,
        nowMs
      );

  const remainingReservations = { ...core.activeReservations };
  delete remainingReservations[reservationId];

  const prevEvents = core.rateEvents[account.id] ?? [];
  const nextEvents = [
    ...prevEvents,
    {
      timestamp: nowMs,
      tokens: actualUsage.totalTokens,
      inputTokens: actualUsage.inputTokens,
      outputTokens: actualUsage.outputTokens,
      cachedInputTokens: actualUsage.cachedInputTokens,
    },
  ];

  const subInstance = account.subscriptionInstanceId
    ? core.subscriptions?.[account.subscriptionInstanceId]
    : undefined;
  const planDef = subInstance ? SUBSCRIPTION_PLAN_REGISTRY[subInstance.planId] : undefined;
  const resolvedBillingModel =
    account.budget.billingModel ?? planDef?.billingModel ?? 'fixed_subscription';
  const refApiCost = costBreakdown.totalCost ?? 0;

  const record: UsageRecord = {
    requestId: res.requestId,
    timestamp: nowMs,
    projectId: input.projectId ?? null,
    taskId: input.taskId ?? null,
    stage: input.stage ?? input.requestType.replace(/^project_/, ''),
    departmentId: input.departmentId ?? null,
    agentId: input.agentId ?? null,
    providerId: account.providerId,
    servingPlatformId: account.servingPlatformId,
    accountId: account.id,
    subscriptionInstanceId: account.subscriptionInstanceId ?? null,
    billingModel: resolvedBillingModel,
    modelId: model.id,
    modelVersion: model.version,
    requestType: input.requestType,
    usage: actualUsage,
    toolDefinitionTokens: actualUsage.toolUsageTokensMetadata,
    multimodalUsage: input.multimodalUsage,
    rawProviderUsageMetadata: options?.rawProviderUsageMetadata,
    costBreakdown,
    pricingSnapshot,
    cost: costBreakdown.totalCost,
    referenceApiCostUsd: refApiCost,
    quotaDeduction: bypassSubPools ? 0 : actualUsage.totalTokens,
    quotaPoolIdsCharged: bypassSubPools ? [] : [res.sessionPoolId, res.weeklyPoolId],
    durationMs: input.durationMs ?? 450,
    status: 'completed',
    failureReason: null,
    measurementMethod: options?.measurementMethod ?? input.measurementMethod ?? 'simulated',
    pricingVersion: pricingSnapshot.pricingVersion,
    overrunDetected,
  };

  const turnCost = costBreakdown.totalCost ?? 0;
  const isPaygSettle = bypassSubPools;
  const settleSplit =
    isPaygSettle && typeof account.budget.prepaidCreditBalanceUsd === 'number'
      ? splitCreditAndOverage({
          costUsd: turnCost,
          prepaidCreditBalanceUsd: account.budget.prepaidCreditBalanceUsd,
          creditOveragesEnabled: Boolean(account.budget.creditOveragesEnabled),
        })
      : null;
  const creditChargedUsd = settleSplit ? settleSplit.creditUsedUsd : 0;
  const overageChargedUsd = settleSplit ? settleSplit.overageUsd : 0;
  const nextSpent = isPaygSettle
    ? Math.round((account.budget.spentThisPeriodUsd + turnCost) * 1_000_000) /
      1_000_000
    : account.budget.spentThisPeriodUsd;
  const nextPrepaid =
    settleSplit !== null
      ? settleSplit.creditBalanceAfterUsd
      : account.budget.prepaidCreditBalanceUsd;
  const nextTotalOverage =
    isPaygSettle && overageChargedUsd > 0
      ? Math.round(((account.budget.totalOverageSpendUsd ?? 0) + overageChargedUsd) * 1_000_000) /
        1_000_000
      : account.budget.totalOverageSpendUsd;
  const nextTotalApiSpend = isPaygSettle
    ? Math.round(((account.budget.totalApiSpendUsd ?? 0) + turnCost) * 1_000_000) /
      1_000_000
    : account.budget.totalApiSpendUsd;

  // Update provider-specific rate-limit state (token bucket deduction, daily RPD counter, usage tier progression)
  const limits = getEffectiveAccountRateLimits(core, account, model, nowMs);
  const profile = getProviderBillingProfile(account.providerId);
  const dailyBounds = getDailyRateWindowBounds(nowMs, profile.dailyResetUtcHour);
  const prevDailyCount =
    account.dailyRequestWindowKey === dailyBounds.windowKey
      ? account.dailyRequestCount ?? 0
      : 0;
  const nextDailyCount = prevDailyCount + 1;

  let nextTokenBucket = account.tokenBucket ?? null;
  if (limits.strategy === 'token_bucket') {
    const refilled = refillTokenBucket(account.tokenBucket, limits, nowMs);
    const effectiveInput = limits.cachedTokensExemptFromItpm
      ? Math.max(0, actualUsage.inputTokens - actualUsage.cachedInputTokens)
      : actualUsage.inputTokens;
    nextTokenBucket = {
      ...refilled,
      availableRequests: Math.max(0, Math.round((refilled.availableRequests - 1) * 1000) / 1000),
      availableInputTokens: Math.max(0, refilled.availableInputTokens - effectiveInput),
      availableOutputTokens: Math.max(0, refilled.availableOutputTokens - actualUsage.outputTokens),
      lastRefillSimMs: nowMs,
    };
  }

  const nextAccountDraft: AiAccountState = {
    ...account,
    activeConcurrency: Math.max(0, account.activeConcurrency - 1),
    dailyRequestCount: nextDailyCount,
    dailyRequestWindowKey: dailyBounds.windowKey,
    dailyRequestResetAtSimMs: dailyBounds.nextResetSimMs,
    tokenBucket: nextTokenBucket,
    budget: {
      ...account.budget,
      spentThisPeriodUsd: nextSpent,
      ...(nextPrepaid !== undefined
        ? { prepaidCreditBalanceUsd: nextPrepaid }
        : {}),
      ...(nextTotalApiSpend !== undefined
        ? { totalApiSpendUsd: nextTotalApiSpend }
        : {}),
      ...(nextTotalOverage !== undefined
        ? { totalOverageSpendUsd: nextTotalOverage }
        : {}),
    },
  };

  if (isPaygSettle) {
    const tierEval = resolveUsageTierForAccount(nextAccountDraft, nowMs);
    nextAccountDraft.cumulativeQualifyingSpendUsd = tierEval.qualifyingSpendUsd;
    nextAccountDraft.usageTierId = tierEval.currentTier.id;
    nextAccountDraft.usageTierLevel = tierEval.currentTier.level;
    nextAccountDraft.maxConcurrency = Math.max(
      nextAccountDraft.maxConcurrency,
      tierEval.currentTier.concurrencyLimit
    );
    if (turnCost > 0) {
      const prevTx = nextAccountDraft.billingTransactions ?? [];
      const newTxs = [];
      if (creditChargedUsd > 0 && !prevTx.some((t) => t.id === `tx_usage_${res.requestId}`)) {
        newTxs.push({
          id: `tx_usage_${res.requestId}`,
          timestampSimMs: nowMs,
          type: 'api_usage_charge' as const,
          accountId: account.id,
          providerId: account.providerId,
          requestId: res.requestId,
          modelId: model.id,
          amountUsd: creditChargedUsd,
          balanceAfterUsd: nextPrepaid ?? null,
          noteEn: `Purchased credit usage (${actualUsage.inputTokens} in / ${actualUsage.cachedInputTokens} cached / ${actualUsage.outputTokens} out)`,
          noteVi: `Tiêu thụ tín dụng đã mua (${actualUsage.inputTokens} vào / ${actualUsage.cachedInputTokens} cache / ${actualUsage.outputTokens} ra)`,
        });
      }
      if (overageChargedUsd > 0 && !prevTx.some((t) => t.id === `tx_overage_${res.requestId}`)) {
        newTxs.push({
          id: `tx_overage_${res.requestId}`,
          timestampSimMs: nowMs,
          type: 'api_credit_overage' as const,
          accountId: account.id,
          providerId: account.providerId,
          requestId: res.requestId,
          modelId: model.id,
          amountUsd: overageChargedUsd,
          balanceAfterUsd: nextPrepaid ?? null,
          noteEn: `AI credit overage billed to wallet (${actualUsage.inputTokens} in / ${actualUsage.cachedInputTokens} cached / ${actualUsage.outputTokens} out)`,
          noteVi: `Phí vượt mức tín dụng AI trừ ví (${actualUsage.inputTokens} vào / ${actualUsage.cachedInputTokens} cache / ${actualUsage.outputTokens} ra)`,
        });
      }
      if (newTxs.length > 0) {
        nextAccountDraft.billingTransactions = [...newTxs, ...prevTx].slice(0, 120);
      }
    }
  }

  const updatedCore: AiCoreState = appendImmutableRecord(
    {
      ...core,
      sessionPools: {
        ...core.sessionPools,
        [res.sessionPoolId]: nextSessionPool,
      },
      weeklyPools: {
        ...core.weeklyPools,
        [res.weeklyPoolId]: nextWeeklyPool,
      },
      accounts: {
        ...core.accounts,
        [account.id]: nextAccountDraft,
      },
      rateEvents: {
        ...core.rateEvents,
        [account.id]: nextEvents,
      },
      activeReservations: remainingReservations,
    },
    record
  );

  return { core: updatedCore, record };
}

/**
 * Releases a reservation cleanly on failure/cancellation/timeout without charging quota or cost.
 */
export function releaseReservation(
  rawCore: AiCoreState,
  reservationId: string,
  status: Extract<RequestLifecycleStatus, 'failed' | 'cancelled' | 'timed_out'>,
  failureReason: string,
  input: AiRequestInput,
  nowMs: number
): { core: AiCoreState; record: UsageRecord } {
  const core = reconcileAllPools(rawCore, nowMs);
  const res = core.activeReservations[reservationId];
  if (!res) {
    throw new Error(`Reservation not found: ${reservationId}`);
  }

  const account = core.accounts[res.accountId];
  const bypassSubPools = isDemoPaygAccount(core, account);

  const nextSessionPool =
    bypassSubPools || !core.sessionPools[res.sessionPoolId]
      ? core.sessionPools[res.sessionPoolId]
      : releaseSessionPoolReservation(
          core.sessionPools[res.sessionPoolId],
          res.reservedSessionTokens,
          nowMs
        );
  const nextWeeklyPool =
    bypassSubPools || !core.weeklyPools[res.weeklyPoolId]
      ? core.weeklyPools[res.weeklyPoolId]
      : releaseWeeklyPoolReservation(
          core.weeklyPools[res.weeklyPoolId],
          res.reservedWeeklyTokens,
          nowMs
        );

  const model = core.models[res.modelId];
  const pricingSnapshot = clonePricingSnapshot(model.pricing);

  const remainingReservations = { ...core.activeReservations };
  delete remainingReservations[reservationId];

  const zeroUsage: TokenUsageBreakdown = {
    inputTokens: 0,
    outputTokens: 0,
    cachedInputTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    reasoningIncludedInOutput: true,
    toolCallCount: 0,
    toolUsageTokensMetadata: 0,
    totalTokens: 0,
  };

  const zeroCost: CostBreakdown = {
    pricingStatus: pricingSnapshot.pricingStatus,
    pricingVersion: pricingSnapshot.pricingVersion,
    standardInputTokensBilled: 0,
    cachedInputTokensBilled: 0,
    cacheWriteTokensBilled: 0,
    outputTokensBilled: 0,
    reasoningTokensBilled: 0,
    standardInputCost: 0,
    cachedInputCost: 0,
    cacheWriteCost: 0,
    outputCost: 0,
    reasoningCost: 0,
    toolCost: 0,
    totalCost: pricingSnapshot.pricingStatus === 'unknown' ? null : 0,
  };

  const record: UsageRecord = {
    requestId: res.requestId,
    timestamp: nowMs,
    projectId: input.projectId ?? null,
    departmentId: input.departmentId ?? null,
    agentId: input.agentId ?? null,
    providerId: account.providerId,
    servingPlatformId: account.servingPlatformId,
    accountId: account.id,
    subscriptionInstanceId: account.subscriptionInstanceId ?? null,
    modelId: model.id,
    modelVersion: model.version,
    requestType: input.requestType,
    usage: zeroUsage,
    costBreakdown: zeroCost,
    pricingSnapshot,
    cost: 0,
    quotaPoolIdsCharged: [],
    durationMs: 0,
    status,
    failureReason,
    measurementMethod: input.measurementMethod ?? 'simulated',
    pricingVersion: pricingSnapshot.pricingVersion,
    overrunDetected: false,
  };

  const updatedCore = appendImmutableRecord(
    {
      ...core,
      sessionPools: {
        ...core.sessionPools,
        [res.sessionPoolId]: nextSessionPool,
      },
      weeklyPools: {
        ...core.weeklyPools,
        [res.weeklyPoolId]: nextWeeklyPool,
      },
      accounts: {
        ...core.accounts,
        [account.id]: {
          ...account,
          activeConcurrency: Math.max(0, account.activeConcurrency - 1),
        },
      },
      activeReservations: remainingReservations,
    },
    record
  );

  return { core: updatedCore, record };
}

/**
 * Full atomic lifecycle for in-game simulated AI execution:
 * reconcile -> validate -> reserve -> execute -> reconcile actual usage -> immutable ledger.
 */
export function executeSimulatedAiRequest(
  core: AiCoreState,
  input: AiRequestInput,
  nowMs: number
): AiRequestResult {
  const reserved = reserveRequest(core, input, nowMs);
  if (!reserved.accepted || !reserved.reservation) {
    return {
      accepted: false,
      core: reserved.core,
      record: reserved.rejectedRecord,
      rejectionReason: reserved.rejectionReason,
    };
  }

  const completed = completeReservation(
    reserved.core,
    reserved.reservation.reservationId,
    reserved.estimatedUsage,
    input,
    nowMs,
    { measurementMethod: reserved.measurementMethod }
  );

  return {
    accepted: true,
    core: completed.core,
    record: completed.record,
    rejectionReason: null,
  };
}

/**
 * Starts a progressive streaming turn by reserving 1 single request turn atomically.
 * Creates an in-flight `UsageRecord` (initially 0 tokens consumed) + `ActiveTokenStream`.
 */
export function beginStreamTurnReservation(
  rawCore: AiCoreState,
  params: {
    streamId: string;
    turnIndex: number;
    turnsTotal: number;
    input: AiRequestInput;
    previousCompletedTurns?: number;
    previousCompletedRequestIds?: string[];
    previousCompletedTokens?: number;
    previousCompletedCostUsd?: number;
  },
  nowMs: number
):
  | { ok: true; core: AiCoreState; stream: ActiveTokenStream }
  | { ok: false; core: AiCoreState; rejectionReason: RejectionReason; requiredTokens: number } {
  const reserved = reserveRequest(rawCore, params.input, nowMs);
  if (!reserved.accepted || !reserved.reservation) {
    return {
      ok: false,
      core: reserved.core,
      rejectionReason: reserved.rejectionReason ?? 'session_quota_exhausted',
      requiredTokens: reserved.estimatedUsage.totalTokens,
    };
  }

  const res = reserved.reservation;
  const account = reserved.core.accounts[res.accountId];
  const model = reserved.core.models[res.modelId];
  const pricingSnapshot = clonePricingSnapshot(model.pricing);
  const subInstance = account.subscriptionInstanceId
    ? reserved.core.subscriptions?.[account.subscriptionInstanceId]
    : undefined;
  const planDef = subInstance ? SUBSCRIPTION_PLAN_REGISTRY[subInstance.planId] : undefined;
  const resolvedBillingModel = planDef?.billingModel ?? 'fixed_subscription';
  const plannedCostBreakdown = calculateRequestCost(reserved.estimatedUsage, pricingSnapshot);

  const initialUsage: TokenUsageBreakdown = {
    inputTokens: 0,
    outputTokens: 0,
    cachedInputTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    reasoningIncludedInOutput: reserved.estimatedUsage.reasoningIncludedInOutput,
    toolCallCount: reserved.estimatedUsage.toolCallCount,
    toolUsageTokensMetadata: 0,
    totalTokens: 0,
  };
  const zeroCost = calculateRequestCost(initialUsage, pricingSnapshot);

  const streamRecord: UsageRecord = {
    requestId: res.requestId,
    timestamp: nowMs,
    projectId: params.input.projectId ?? null,
    taskId: params.input.taskId ?? null,
    stage: params.input.stage ?? params.input.requestType.replace(/^project_/, ''),
    departmentId: params.input.departmentId ?? null,
    agentId: params.input.agentId ?? null,
    providerId: account.providerId,
    servingPlatformId: account.servingPlatformId,
    accountId: account.id,
    subscriptionInstanceId: account.subscriptionInstanceId ?? null,
    billingModel: resolvedBillingModel,
    modelId: model.id,
    modelVersion: model.version,
    requestType: params.input.requestType,
    usage: initialUsage,
    toolDefinitionTokens: reserved.estimatedUsage.toolUsageTokensMetadata,
    multimodalUsage: params.input.multimodalUsage,
    costBreakdown: zeroCost,
    pricingSnapshot,
    cost: zeroCost.totalCost,
    referenceApiCostUsd: 0,
    quotaDeduction: 0,
    quotaPoolIdsCharged: isDemoPaygAccount(reserved.core, account)
      ? []
      : [res.sessionPoolId, res.weeklyPoolId],
    durationMs: params.input.durationMs ?? 450,
    status: 'executing',
    failureReason: null,
    measurementMethod: reserved.measurementMethod,
    pricingVersion: pricingSnapshot.pricingVersion,
    overrunDetected: false,
  };

  const stream: ActiveTokenStream = {
    streamId: params.streamId,
    reservationId: res.reservationId,
    requestId: res.requestId,
    projectId: params.input.projectId ?? '',
    taskId: params.input.taskId ?? params.streamId,
    agentId: params.input.agentId ?? 'agent',
    stage: params.input.stage ?? params.input.requestType.replace(/^project_/, ''),
    turnIndex: params.turnIndex,
    turnsTotal: params.turnsTotal,
    accountId: account.id,
    providerId: account.providerId,
    subscriptionInstanceId: account.subscriptionInstanceId ?? null,
    modelId: model.id,
    sessionPoolId: res.sessionPoolId,
    weeklyPoolId: res.weeklyPoolId,
    billingModel: resolvedBillingModel,
    plannedUsage: reserved.estimatedUsage,
    plannedTurnCostUsd: plannedCostBreakdown.totalCost ?? 0,
    consumedInTurn: 0,
    consumedInputInTurn: 0,
    consumedOutputInTurn: 0,
    consumedCachedInTurn: 0,
    consumedReasoningInTurn: 0,
    consumedCostInTurn: 0,
    reservedInTurn: reserved.estimatedUsage.totalTokens,
    completedTurns: params.previousCompletedTurns ?? 0,
    completedRequestIds: params.previousCompletedRequestIds ?? [],
    completedTokens: params.previousCompletedTokens ?? 0,
    completedCostUsd: params.previousCompletedCostUsd ?? 0,
    lastUpdatedSimMs: nowMs,
  };

  const nextCore = appendImmutableRecord(
    {
      ...reserved.core,
      activeStreams: {
        ...(reserved.core.activeStreams ?? {}),
        [params.streamId]: stream,
      },
    },
    streamRecord
  );

  return { ok: true, core: nextCore, stream };
}

/**
 * Advances progressive token consumption of an active stream to `targetFraction` in [0, 1].
 * Transfers tokens incrementally from `reservedTokens` -> `usedTokens`, updating pool balances and
 * the in-flight `UsageRecord` in ledger without ever double-charging!
 */
export function advanceStreamTurnConsumption(
  rawCore: AiCoreState,
  streamId: string,
  targetFraction: number,
  nowMs: number,
  walletBalanceUsd?: number
): {
  core: AiCoreState;
  deltaTokens: number;
  deltaCostUsd: number;
  creditUsedDeltaUsd: number;
  overageCostDeltaUsd: number;
  blockedReason?: 'insufficient_prepaid_credits' | 'insufficient_wallet_for_overage';
  stream: ActiveTokenStream | null;
} {
  const core = reconcileAllPools(rawCore, nowMs);
  const stream = core.activeStreams?.[streamId];
  if (!stream) {
    return {
      core,
      deltaTokens: 0,
      deltaCostUsd: 0,
      creditUsedDeltaUsd: 0,
      overageCostDeltaUsd: 0,
      stream: null,
    };
  }

  const f = Math.max(0, Math.min(1, targetFraction));
  const targetTotal = Math.round(stream.plannedUsage.totalTokens * f);
  const account = core.accounts[stream.accountId];
  const bypassSubPools = isDemoPaygAccount(core, account);
  const sessPool = core.sessionPools[stream.sessionPoolId];
  const wkPool = core.weeklyPools[stream.weeklyPoolId];
  if (!bypassSubPools && (!sessPool || !wkPool)) {
    return {
      core,
      deltaTokens: 0,
      deltaCostUsd: 0,
      creditUsedDeltaUsd: 0,
      overageCostDeltaUsd: 0,
      stream,
    };
  }

  // Clamp delta strictly inside unconsumed turn reservation
  const desiredDelta = Math.max(0, targetTotal - stream.consumedInTurn);
  const maxSafeDelta = Math.min(desiredDelta, stream.reservedInTurn);
  if (maxSafeDelta <= 0) {
    return {
      core,
      deltaTokens: 0,
      deltaCostUsd: 0,
      creditUsedDeltaUsd: 0,
      overageCostDeltaUsd: 0,
      stream,
    };
  }

  // Guard if a 5h quota boundary reset wiped session.reservedTokens mid-stream
  const nextSess =
    bypassSubPools || !sessPool
      ? sessPool
      : settleSessionPoolReservation(
          sessPool,
          Math.min(maxSafeDelta, sessPool.reservedTokens),
          maxSafeDelta,
          nowMs
        );
  const nextWk =
    bypassSubPools || !wkPool
      ? wkPool
      : settleWeeklyPoolReservation(
          wkPool,
          Math.min(maxSafeDelta, wkPool.reservedTokens),
          maxSafeDelta,
          nowMs
        );

  const newConsumedTotal = stream.consumedInTurn + maxSafeDelta;
  const newReservedInTurn = Math.max(0, stream.reservedInTurn - maxSafeDelta);
  const ratio =
    stream.plannedUsage.totalTokens > 0
      ? Math.min(1, newConsumedTotal / stream.plannedUsage.totalTokens)
      : f;

  const nextInput = Math.round(stream.plannedUsage.inputTokens * ratio);
  const nextCached = Math.min(
    nextInput,
    Math.round(stream.plannedUsage.cachedInputTokens * ratio)
  );
  const nextReasoning = Math.round(stream.plannedUsage.reasoningTokens * ratio);
  const nextOutput = Math.max(
    0,
    newConsumedTotal -
      nextInput -
      (stream.plannedUsage.reasoningIncludedInOutput ? 0 : nextReasoning)
  );

  const model = core.models[stream.modelId];
  const nextUsage: TokenUsageBreakdown = {
    ...stream.plannedUsage,
    inputTokens: nextInput,
    outputTokens: nextOutput,
    cachedInputTokens: nextCached,
    cacheWriteTokens: Math.round(stream.plannedUsage.cacheWriteTokens * ratio),
    reasoningTokens: nextReasoning,
    toolUsageTokensMetadata: Math.round(stream.plannedUsage.toolUsageTokensMetadata * ratio),
    totalTokens: newConsumedTotal,
  };
  const pricingSnap = model ? clonePricingSnapshot(model.pricing) : undefined;
  const nextCostBreakdown = pricingSnap ? calculateRequestCost(nextUsage, pricingSnap) : undefined;
  const nextTotalCost =
    nextCostBreakdown?.totalCost ?? Math.round(stream.plannedTurnCostUsd * ratio * 1_000_000) / 1_000_000;
  const deltaCostUsd = Math.max(
    0,
    Math.round((nextTotalCost - stream.consumedCostInTurn) * 1_000_000) / 1_000_000
  );

  const nextLedger = updateLedgerRecordById(core.ledger, stream.requestId, (rec) => ({
    ...rec,
    timestamp: nowMs,
    usage: nextUsage,
    costBreakdown: nextCostBreakdown ?? rec.costBreakdown,
    cost: nextTotalCost,
    referenceApiCostUsd: nextTotalCost,
    quotaDeduction: bypassSubPools ? 0 : newConsumedTotal,
    quotaPoolIdsCharged: bypassSubPools ? [] : rec.quotaPoolIdsCharged,
  }));

  const nextRateEvents =
    account && maxSafeDelta > 0
      ? {
          ...core.rateEvents,
          [account.id]: [
            ...(core.rateEvents[account.id] ?? []),
            { timestamp: nowMs, tokens: maxSafeDelta },
          ].slice(-120),
        }
      : core.rateEvents;

  const isPaygStream =
    stream.billingModel === 'pay_as_you_go_api' ||
    typeof account?.budget.prepaidCreditBalanceUsd === 'number';
  const streamSplit =
    account && isPaygStream && deltaCostUsd > 0
      ? splitCreditAndOverage({
          costUsd: deltaCostUsd,
          prepaidCreditBalanceUsd: account.budget.prepaidCreditBalanceUsd ?? 0,
          creditOveragesEnabled: Boolean(account.budget.creditOveragesEnabled),
          walletBalanceUsd,
        })
      : null;

  if (streamSplit && !streamSplit.authorized) {
    return {
      core,
      deltaTokens: 0,
      deltaCostUsd: 0,
      creditUsedDeltaUsd: 0,
      overageCostDeltaUsd: 0,
      blockedReason: streamSplit.reason,
      stream,
    };
  }

  const creditUsedDeltaUsd = streamSplit ? streamSplit.creditUsedUsd : 0;
  const overageCostDeltaUsd = streamSplit ? streamSplit.overageUsd : 0;

  const updatedAccount =
    account && isPaygStream && deltaCostUsd > 0
      ? {
          ...account,
          budget: {
            ...account.budget,
            spentThisPeriodUsd:
              Math.round((account.budget.spentThisPeriodUsd + deltaCostUsd) * 1_000_000) /
              1_000_000,
            ...(typeof account.budget.prepaidCreditBalanceUsd === 'number'
              ? {
                  prepaidCreditBalanceUsd: streamSplit!.creditBalanceAfterUsd,
                }
              : {}),
            totalApiSpendUsd:
              Math.round(
                ((account.budget.totalApiSpendUsd ?? 0) + deltaCostUsd) * 1_000_000
              ) / 1_000_000,
            ...(overageCostDeltaUsd > 0
              ? {
                  totalOverageSpendUsd:
                    Math.round(
                      ((account.budget.totalOverageSpendUsd ?? 0) + overageCostDeltaUsd) *
                        1_000_000
                    ) / 1_000_000,
                }
              : {}),
          },
        }
      : account;

  const nextStream: ActiveTokenStream = {
    ...stream,
    consumedInTurn: newConsumedTotal,
    consumedInputInTurn: nextInput,
    consumedOutputInTurn: nextOutput,
    consumedCachedInTurn: nextCached,
    consumedReasoningInTurn: nextReasoning,
    consumedCostInTurn: nextTotalCost,
    creditUsedInTurn:
      Math.round(((stream.creditUsedInTurn ?? 0) + creditUsedDeltaUsd) * 1_000_000) /
      1_000_000,
    overageCostInTurn:
      Math.round(((stream.overageCostInTurn ?? 0) + overageCostDeltaUsd) * 1_000_000) /
      1_000_000,
    reservedInTurn: newReservedInTurn,
    lastUpdatedSimMs: nowMs,
  };

  const nextReservations = { ...core.activeReservations };
  if (nextReservations[stream.reservationId]) {
    nextReservations[stream.reservationId] = {
      ...nextReservations[stream.reservationId],
      reservedSessionTokens: bypassSubPools ? 0 : newReservedInTurn,
      reservedWeeklyTokens: bypassSubPools ? 0 : newReservedInTurn,
    };
  }

  return {
    deltaTokens: maxSafeDelta,
    deltaCostUsd,
    creditUsedDeltaUsd,
    overageCostDeltaUsd,
    stream: nextStream,
    core: {
      ...core,
      sessionPools: nextSess
        ? { ...core.sessionPools, [stream.sessionPoolId]: nextSess }
        : core.sessionPools,
      weeklyPools: nextWk
        ? { ...core.weeklyPools, [stream.weeklyPoolId]: nextWk }
        : core.weeklyPools,
      accounts: updatedAccount
        ? { ...core.accounts, [updatedAccount.id]: updatedAccount }
        : core.accounts,
      rateEvents: nextRateEvents,
      activeReservations: nextReservations,
      activeStreams: { ...(core.activeStreams ?? {}), [streamId]: nextStream },
      ledger: nextLedger,
    },
  };
}

/**
 * Settles the current turn of an active stream to 100%, frees concurrency/reservation,
 * marks its ledger record `'completed'`, and removes the active stream if no turn remains open.
 */
export function finishStreamTurn(
  rawCore: AiCoreState,
  streamId: string,
  nowMs: number,
  walletBalanceUsd?: number
): {
  core: AiCoreState;
  deltaTokens: number;
  deltaCostUsd: number;
  creditUsedDeltaUsd: number;
  overageCostDeltaUsd: number;
  completedTurnTokens: number;
  completedTurnCostUsd: number;
  completedRequestId: string | null;
  streamAfter: ActiveTokenStream | null;
} {
  const advanced = advanceStreamTurnConsumption(rawCore, streamId, 1, nowMs, walletBalanceUsd);
  const core = advanced.core;
  const stream = core.activeStreams?.[streamId];
  if (!stream) {
    return {
      core,
      deltaTokens: advanced.deltaTokens,
      deltaCostUsd: advanced.deltaCostUsd,
      creditUsedDeltaUsd: advanced.creditUsedDeltaUsd,
      overageCostDeltaUsd: advanced.overageCostDeltaUsd,
      completedTurnTokens: 0,
      completedTurnCostUsd: 0,
      completedRequestId: null,
      streamAfter: null,
    };
  }

  const account = core.accounts[stream.accountId];
  const remainingReservations = { ...core.activeReservations };
  delete remainingReservations[stream.reservationId];

  const remainingStreams = { ...(core.activeStreams ?? {}) };
  const updatedStream: ActiveTokenStream = {
    ...stream,
    completedTurns: stream.completedTurns + 1,
    completedRequestIds: stream.completedRequestIds.includes(stream.requestId)
      ? stream.completedRequestIds
      : [...stream.completedRequestIds, stream.requestId],
    completedTokens: stream.completedTokens + stream.consumedInTurn,
    completedCostUsd:
      Math.round((stream.completedCostUsd + stream.consumedCostInTurn) * 1_000_000) / 1_000_000,
    reservedInTurn: 0,
  };
  delete remainingStreams[streamId];

  const nextLedger = updateLedgerRecordById(core.ledger, stream.requestId, (rec) => ({
    ...rec,
    status: 'completed' as const,
  }));

  const nextAcc = {
    ...(core.streamAccumulators ?? {}),
    [streamId]: {
      turnsDone: updatedStream.completedTurns,
      requestIds: updatedStream.completedRequestIds,
      tokens: updatedStream.completedTokens,
      costUsd: updatedStream.completedCostUsd,
      lastAccountId: stream.accountId,
      lastModelId: stream.modelId,
    },
  };

  let settledAccount = account;
  if (settledAccount) {
    const model = core.models[stream.modelId];
    const limits = getEffectiveAccountRateLimits(core, settledAccount, model, nowMs);
    const profile = getProviderBillingProfile(settledAccount.providerId);
    const dailyBounds = getDailyRateWindowBounds(nowMs, profile.dailyResetUtcHour);
    const prevDailyCount =
      settledAccount.dailyRequestWindowKey === dailyBounds.windowKey
        ? settledAccount.dailyRequestCount ?? 0
        : 0;
    let nextBucket = settledAccount.tokenBucket ?? null;
    if (limits.strategy === 'token_bucket') {
      const refilled = refillTokenBucket(settledAccount.tokenBucket, limits, nowMs);
      const effectiveIn = limits.cachedTokensExemptFromItpm
        ? Math.max(0, stream.consumedInputInTurn - stream.consumedCachedInTurn)
        : stream.consumedInputInTurn;
      nextBucket = {
        ...refilled,
        availableRequests: Math.max(0, Math.round((refilled.availableRequests - 1) * 1000) / 1000),
        availableInputTokens: Math.max(0, refilled.availableInputTokens - effectiveIn),
        availableOutputTokens: Math.max(0, refilled.availableOutputTokens - stream.consumedOutputInTurn),
        lastRefillSimMs: nowMs,
      };
    }
    const isPaygFinish = isDemoPaygAccount(core, settledAccount);
    const totalCreditUsed = stream.creditUsedInTurn ?? Math.max(0, stream.consumedCostInTurn - (stream.overageCostInTurn ?? 0));
    const totalOverageUsed = stream.overageCostInTurn ?? 0;
    const prevTx = settledAccount.billingTransactions ?? [];
    const newFinishTxs = [];
    if (isPaygFinish && totalCreditUsed > 0 && !prevTx.some((t) => t.id === `tx_usage_${stream.requestId}`)) {
      newFinishTxs.push({
        id: `tx_usage_${stream.requestId}`,
        timestampSimMs: nowMs,
        type: 'api_usage_charge' as const,
        accountId: settledAccount.id,
        providerId: settledAccount.providerId,
        requestId: stream.requestId,
        modelId: stream.modelId,
        amountUsd: totalCreditUsed,
        balanceAfterUsd: settledAccount.budget.prepaidCreditBalanceUsd ?? null,
        noteEn: `Purchased credit usage (${stream.consumedInputInTurn} in / ${stream.consumedCachedInTurn} cached / ${stream.consumedOutputInTurn} out)`,
        noteVi: `Tiêu thụ tín dụng đã mua (${stream.consumedInputInTurn} vào / ${stream.consumedCachedInTurn} cache / ${stream.consumedOutputInTurn} ra)`,
      });
    }
    if (isPaygFinish && totalOverageUsed > 0 && !prevTx.some((t) => t.id === `tx_overage_${stream.requestId}`)) {
      newFinishTxs.push({
        id: `tx_overage_${stream.requestId}`,
        timestampSimMs: nowMs,
        type: 'api_credit_overage' as const,
        accountId: settledAccount.id,
        providerId: settledAccount.providerId,
        requestId: stream.requestId,
        modelId: stream.modelId,
        amountUsd: totalOverageUsed,
        balanceAfterUsd: settledAccount.budget.prepaidCreditBalanceUsd ?? null,
        noteEn: `AI credit overage billed to wallet (${stream.consumedInputInTurn} in / ${stream.consumedCachedInTurn} cached / ${stream.consumedOutputInTurn} out)`,
        noteVi: `Phí vượt mức tín dụng AI trừ ví (${stream.consumedInputInTurn} vào / ${stream.consumedCachedInTurn} cache / ${stream.consumedOutputInTurn} ra)`,
      });
    }
    const nextTx =
      newFinishTxs.length > 0
        ? [...newFinishTxs, ...prevTx].slice(0, 120)
        : prevTx;
    const tierEval = isPaygFinish
      ? resolveUsageTierForAccount(settledAccount, nowMs)
      : null;
    settledAccount = {
      ...settledAccount,
      activeConcurrency: Math.max(0, settledAccount.activeConcurrency - 1),
      dailyRequestCount: prevDailyCount + 1,
      dailyRequestWindowKey: dailyBounds.windowKey,
      dailyRequestResetAtSimMs: dailyBounds.nextResetSimMs,
      tokenBucket: nextBucket,
      ...(tierEval
        ? {
            cumulativeQualifyingSpendUsd: tierEval.qualifyingSpendUsd,
            usageTierId: tierEval.currentTier.id,
            usageTierLevel: tierEval.currentTier.level,
            maxConcurrency: Math.max(
              settledAccount.maxConcurrency,
              tierEval.currentTier.concurrencyLimit
            ),
          }
        : {}),
      ...(nextTx ? { billingTransactions: nextTx } : {}),
    };
  }

  return {
    core: {
      ...core,
      accounts: settledAccount
        ? {
            ...core.accounts,
            [settledAccount.id]: settledAccount,
          }
        : core.accounts,
      activeReservations: remainingReservations,
      activeStreams: remainingStreams,
      streamAccumulators: nextAcc,
      ledger: nextLedger,
    },
    deltaTokens: advanced.deltaTokens,
    deltaCostUsd: advanced.deltaCostUsd,
    creditUsedDeltaUsd: advanced.creditUsedDeltaUsd,
    overageCostDeltaUsd: advanced.overageCostDeltaUsd,
    completedTurnTokens: stream.consumedInTurn,
    completedTurnCostUsd: stream.consumedCostInTurn,
    completedRequestId: stream.requestId,
    streamAfter: updatedStream,
  };
}

export function clearStreamAccumulator(core: AiCoreState, streamId: string): AiCoreState {
  if (!core.streamAccumulators?.[streamId]) return core;
  const nextAcc = { ...core.streamAccumulators };
  delete nextAcc[streamId];
  return { ...core, streamAccumulators: nextAcc };
}

/**
 * Safely aborts an interrupted active stream (pause, account switch, error, or cancel):
 * keeps already-consumed tokens accurately recorded while releasing all unused reserved tokens.
 */
export function abortActiveStream(
  rawCore: AiCoreState,
  streamId: string,
  nowMs: number,
  reason?: RejectionReason
): {
  core: AiCoreState;
  partialTokens: number;
  partialCostUsd: number;
  partialRequestId: string | null;
  completedTurnsCount: number;
  completedRequestIds: string[];
  completedTokensTotal: number;
  completedCostUsdTotal: number;
} {
  const core = reconcileAllPools(rawCore, nowMs);
  const stream = core.activeStreams?.[streamId];
  const acc = core.streamAccumulators?.[streamId];
  if (!stream) {
    const cleanedCore = acc ? clearStreamAccumulator(core, streamId) : core;
    return {
      core: cleanedCore,
      partialTokens: 0,
      partialCostUsd: 0,
      partialRequestId: null,
      completedTurnsCount: acc?.turnsDone ?? 0,
      completedRequestIds: acc?.requestIds ?? [],
      completedTokensTotal: acc?.tokens ?? 0,
      completedCostUsdTotal: acc?.costUsd ?? 0,
    };
  }

  const account = core.accounts[stream.accountId];
  const bypassSubPools = isDemoPaygAccount(core, account);
  const sessPool = core.sessionPools[stream.sessionPoolId];
  const wkPool = core.weeklyPools[stream.weeklyPoolId];
  const nextSess =
    !bypassSubPools && sessPool && stream.reservedInTurn > 0
      ? releaseSessionPoolReservation(sessPool, stream.reservedInTurn, nowMs)
      : sessPool;
  const nextWk =
    !bypassSubPools && wkPool && stream.reservedInTurn > 0
      ? releaseWeeklyPoolReservation(wkPool, stream.reservedInTurn, nowMs)
      : wkPool;

  const remainingReservations = { ...core.activeReservations };
  delete remainingReservations[stream.reservationId];
  const remainingStreams = { ...(core.activeStreams ?? {}) };
  delete remainingStreams[streamId];

  const hadPartialConsumption = stream.consumedInTurn > 0;
  const nextLedger = updateLedgerRecordById(core.ledger, stream.requestId, (rec) => ({
    ...rec,
    status: (hadPartialConsumption ? 'completed' : 'cancelled') as RequestLifecycleStatus,
    failureReason: reason ?? null,
  }));

  const nextRecordedIds = hadPartialConsumption
    ? core.recordedRequestIds
    : core.recordedRequestIds.filter((id) => id !== stream.requestId);

  const nextAccMap = { ...(core.streamAccumulators ?? {}) };
  delete nextAccMap[streamId];

  return {
    core: {
      ...core,
      sessionPools: nextSess
        ? { ...core.sessionPools, [stream.sessionPoolId]: nextSess }
        : core.sessionPools,
      weeklyPools: nextWk
        ? { ...core.weeklyPools, [stream.weeklyPoolId]: nextWk }
        : core.weeklyPools,
      accounts: account
        ? {
            ...core.accounts,
            [account.id]: {
              ...account,
              activeConcurrency: Math.max(0, account.activeConcurrency - 1),
            },
          }
        : core.accounts,
      activeReservations: remainingReservations,
      activeStreams: remainingStreams,
      streamAccumulators: nextAccMap,
      ledger: nextLedger,
      recordedRequestIds: nextRecordedIds,
    },
    partialTokens: stream.consumedInTurn,
    partialCostUsd: stream.consumedCostInTurn,
    partialRequestId: hadPartialConsumption ? stream.requestId : null,
    completedTurnsCount: stream.completedTurns,
    completedRequestIds: hadPartialConsumption
      ? Array.from(new Set([...stream.completedRequestIds, stream.requestId]))
      : stream.completedRequestIds,
    completedTokensTotal: stream.completedTokens + stream.consumedInTurn,
    completedCostUsdTotal:
      Math.round((stream.completedCostUsd + stream.consumedCostInTurn) * 1_000_000) / 1_000_000,
  };
}
