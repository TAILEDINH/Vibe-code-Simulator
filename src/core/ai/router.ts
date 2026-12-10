import { calculateRequestCost } from './costCalculator';
import { scoreModelForTask } from './modelCatalog';
import { reconcileAllPools } from './quotaEngine';
import {
  beginStreamTurnReservation,
  executeSimulatedAiRequest,
  makeRejectedRecord,
  validatePreflight,
} from './requestPipeline';
import { estimateRequestTokens } from './tokenEstimator';
import {
  ActiveTokenStream,
  AiAccountState,
  AiCoreState,
  AiRequestInput,
  CoreModelSpec,
  PromptPayload,
  RejectionReason,
  RouterState,
  RoutingCandidateAudit,
  RoutingDecisionRecord,
  RoutingStrategy,
  TaskCategory,
  UsageRecord,
} from './types';

export const ROUTER_UNLOCK_COST = 450;

export const DEFAULT_MODEL_ALIASES: Record<string, string[]> = {
  'alias:coding-best': [
    'anthropic/claude-sonnet-4.5',
    'openai/gpt-5',
    'deepseek/deepseek-v4-pro',
    'qwen/qwen3-coder-480b',
    'mistral/devstral-medium',
  ],
  'alias:reasoning-deep': [
    'openai/o3',
    'anthropic/claude-opus-4.5',
    'deepseek/deepseek-r1',
    'google/gemini-2.5-pro',
    'xai/grok-4',
  ],
  'alias:fast-cheap': [
    'google/gemini-2.5-flash-lite',
    'openai/gpt-4.1-nano',
    'deepseek/deepseek-v3.2-exp',
    'meta/llama-4-scout-17b',
    'mistral/mistral-small-3.1',
  ],
  'alias:research-long-context': [
    'google/gemini-3-pro',
    'openai/gpt-4.1',
    'kimi/kimi-k3-pro',
    'google/gemini-2.5-pro',
    'xai/grok-4-fast-reasoning',
    'anthropic/claude-sonnet-4.5',
  ],
  'alias:vision-analyst': [
    'openai/gpt-4o',
    'anthropic/claude-sonnet-4.5',
    'google/gemini-2.5-flash',
    'qwen/qwen3-235b-a22b',
  ],
  'alias:general-balanced': [
    'openai/gpt-5-mini',
    'anthropic/claude-haiku-4.5',
    'google/gemini-3-flash',
    'deepseek/deepseek-chat-v3',
  ],
};

export function createDefaultRouterState(): RouterState {
  return {
    unlocked: false,
    enabled: false,
    preferSameProviderFirst: true,
    fallbackOrder: [],
    strategy: 'quota_aware',
    manualAccountId: null,
    manualModelId: null,
    roundRobinCursor: 0,
    aliases: { ...DEFAULT_MODEL_ALIASES },
    history: [],
    nextDecisionSeq: 1,
  };
}

export function unlockRouter(core: AiCoreState): AiCoreState {
  const prev = core.router ?? createDefaultRouterState();
  return {
    ...core,
    router: {
      ...prev,
      unlocked: true,
      enabled: true,
    },
  };
}

export function setRouterEnabled(
  core: AiCoreState,
  enabled: boolean
): AiCoreState {
  const prev = core.router ?? createDefaultRouterState();
  return {
    ...core,
    router: {
      ...prev,
      enabled: Boolean(prev.unlocked && enabled),
    },
  };
}

export function setRouterFallbackOrder(
  core: AiCoreState,
  fallbackOrder: string[]
): AiCoreState {
  const prev = core.router ?? createDefaultRouterState();
  return {
    ...core,
    router: {
      ...prev,
      fallbackOrder: [...fallbackOrder],
    },
  };
}

export function setRouterPreferSameProvider(
  core: AiCoreState,
  prefer: boolean
): AiCoreState {
  const prev = core.router ?? createDefaultRouterState();
  return {
    ...core,
    router: {
      ...prev,
      preferSameProviderFirst: prefer,
    },
  };
}

export function setRoutingStrategy(
  core: AiCoreState,
  strategy: RoutingStrategy,
  options?: { manualAccountId?: string | null; manualModelId?: string | null }
): AiCoreState {
  const prev = core.router ?? createDefaultRouterState();
  return {
    ...core,
    router: {
      ...prev,
      strategy,
      manualAccountId:
        options?.manualAccountId !== undefined
          ? options.manualAccountId
          : prev.manualAccountId,
      manualModelId:
        options?.manualModelId !== undefined ? options.manualModelId : prev.manualModelId,
    },
  };
}

export interface RoutedAiRequestInput {
  requestId?: string;
  /** Either an exact model ID in `core.models` OR a router alias like `alias:coding-best` */
  modelOrAlias: string;
  /** Optional explicit account preference or manual override */
  preferredAccountId?: string | null;
  preferredProviderId?: string | null;
  preferredSubscriptionId?: string | null;
  /** When true, only accounts matching preferredProviderId/preferredSubscriptionId are eligible. */
  strictProviderLock?: boolean;
  /** When true (or when Router is locked/disabled), NEVER falls back to any other account. */
  strictAccountLock?: boolean;
  taskCategory?: TaskCategory;
  requestType: string;
  projectId?: string | null;
  taskId?: string | null;
  stage?: string | null;
  departmentId?: string | null;
  agentId?: string | null;
  requiresVision?: boolean;
  payload: PromptPayload;
  desiredOutputTokens: number;
  cachedFraction?: number;
  cacheWriteTokens?: number;
  reasoningTokens?: number;
  toolCallCount?: number;
  toolUsageTokensMetadata?: number;
  multimodalUsage?: UsageRecord['multimodalUsage'];
  durationMs?: number;
  scheduledSpanSimMinutes?: number;
}

export interface RouteAndExecuteResult {
  accepted: boolean;
  core: AiCoreState;
  record: UsageRecord | null;
  decision: RoutingDecisionRecord;
  rejectionReason: RejectionReason | null;
}

function resolveCandidateModels(
  core: AiCoreState,
  router: RouterState,
  modelOrAlias: string,
  taskCategory: TaskCategory
): CoreModelSpec[] {
  const aliasList = router.aliases[modelOrAlias];
  if (aliasList && aliasList.length > 0) {
    const resolved = aliasList
      .map((id) => core.models[id])
      .filter((m): m is CoreModelSpec => Boolean(m));
    if (resolved.length > 0) return resolved;
  }

  const direct = core.models[modelOrAlias];
  if (direct) {
    // Include task-aligned fallbacks after direct model if fallback strategy triggers
    const alt = Object.values(core.models)
      .filter((m) => m.id !== direct.id && m.available)
      .sort((a, b) => scoreModelForTask(b, taskCategory) - scoreModelForTask(a, taskCategory))
      .slice(0, 6);
    return [direct, ...alt];
  }

  return Object.values(core.models)
    .filter((m) => m.available)
    .sort((a, b) => scoreModelForTask(b, taskCategory) - scoreModelForTask(a, taskCategory))
    .slice(0, 8);
}

interface CandidatePair {
  account: AiAccountState;
  model: CoreModelSpec;
  eligible: boolean;
  rejection: RoutingCandidateAudit['rejectionReason'];
  weeklyRemainingTokens: number;
  sessionRemainingTokens: number;
  estimatedCostUsd: number | null;
  taskScore: number;
  isPrimaryModel: boolean;
  hasTargetAffinity: boolean;
}

function resolveRoutePlan(
  rawCore: AiCoreState,
  input: RoutedAiRequestInput,
  nowMs: number
) {
  const core = reconcileAllPools(rawCore, nowMs);
  const router = core.router ?? createDefaultRouterState();
  const taskCategory: TaskCategory = input.taskCategory ?? 'general';
  const strategy = router.strategy;
  const requestId = input.requestId ?? `req_${nowMs}_${core.nextRequestSeq}`;

  const { usage } = estimateRequestTokens({
    payload: input.payload,
    desiredOutputTokens: input.desiredOutputTokens,
    cachedFraction: input.cachedFraction,
    cacheWriteTokens: input.cacheWriteTokens,
    reasoningTokens: input.reasoningTokens,
    toolCallCount: input.toolCallCount,
    toolUsageTokensMetadata: input.toolUsageTokensMetadata,
  });

  const candidateModels = resolveCandidateModels(
    core,
    router,
    input.modelOrAlias,
    taskCategory
  );
  const primaryModelId = candidateModels[0]?.id ?? input.modelOrAlias;

  let allAccounts = Object.values(core.accounts).filter(
    (a) => a.removedAt === null || a.removedAt === undefined
  );
  const enforceStrictAccount = Boolean(
    input.strictAccountLock &&
      (input.preferredAccountId || input.preferredSubscriptionId)
  );
  if (enforceStrictAccount) {
    if (input.preferredAccountId) {
      allAccounts = allAccounts.filter((a) => a.id === input.preferredAccountId);
    } else if (input.preferredSubscriptionId) {
      allAccounts = allAccounts.filter(
        (a) => a.subscriptionInstanceId === input.preferredSubscriptionId
      );
    }
  } else if (input.strictProviderLock) {
    if (input.preferredSubscriptionId) {
      allAccounts = allAccounts.filter(
        (a) => a.subscriptionInstanceId === input.preferredSubscriptionId
      );
    } else if (input.preferredProviderId) {
      allAccounts = allAccounts.filter(
        (a) => a.providerId === input.preferredProviderId
      );
    }
  }

  return {
    core,
    router,
    taskCategory,
    strategy,
    requestId,
    usage,
    candidateModels,
    primaryModelId,
    allAccounts,
  };
}

/**
 * Selects an eligible (account, model) pair across all owned accounts according
 * to the configured routing strategy + fallback rules, respecting shared pools
 * without double-counting and auditing every candidate considered.
 */
export function selectAndExecuteRoute(
  rawCore: AiCoreState,
  input: RoutedAiRequestInput,
  nowMs = Date.now()
): RouteAndExecuteResult {
  const {
    core,
    router,
    taskCategory,
    strategy,
    requestId,
    usage,
    candidateModels,
    primaryModelId,
    allAccounts,
  } = resolveRoutePlan(rawCore, input, nowMs);

  // Order candidate accounts deterministically (honoring router.fallbackOrder when present)
  const fallbackRank = new Map<string, number>();
  (router.fallbackOrder ?? []).forEach((id, idx) => fallbackRank.set(id, idx));
  const orderedAccounts = [...allAccounts].sort((a, b) => {
    const ra = fallbackRank.get(a.id);
    const rb = fallbackRank.get(b.id);
    if (ra !== undefined && rb !== undefined && ra !== rb) return ra - rb;
    if (ra !== undefined && rb === undefined) return -1;
    if (rb !== undefined && ra === undefined) return 1;
    return (a.priority ?? 99) - (b.priority ?? 99) || a.id.localeCompare(b.id);
  });

  // Build evaluation matrix
  const pairs: CandidatePair[] = [];

  for (const acct of orderedAccounts) {
    // Manual strategy enforces chosen account only
    if (strategy === 'manual') {
      const targetAcctId =
        input.preferredAccountId ?? router.manualAccountId ?? orderedAccounts[0]?.id;
      if (targetAcctId && acct.id !== targetAcctId) continue;
    }

    const modelsToCheck =
      strategy === 'manual'
        ? [core.models[router.manualModelId ?? primaryModelId] ?? candidateModels[0]].filter(Boolean)
        : strategy === 'task_based'
        ? [...candidateModels].sort(
            (a, b) => scoreModelForTask(b, taskCategory) - scoreModelForTask(a, taskCategory)
          )
        : candidateModels;

    for (const model of modelsToCheck) {
      // Only inspect alternative fallback models if non-manual & either alias or fallback allowed
      const isPrimaryModel = model.id === primaryModelId || Boolean(router.aliases[input.modelOrAlias]);
      if (strategy === 'manual' && model.id !== (router.manualModelId ?? primaryModelId)) {
        continue;
      }

      const weeklyPool = core.weeklyPools[acct.weeklyPoolId];
      const sessionPool = core.sessionPools[acct.sessionPoolId];
      const costBreakdown = calculateRequestCost(usage, model.pricing);

      let rejection: RoutingCandidateAudit['rejectionReason'] = null;
      if (acct.routingEnabled === false) {
        rejection = 'routing_disabled';
      } else if (acct.cooldownUntilMs && nowMs < acct.cooldownUntilMs) {
        rejection = 'cooldown_active';
      } else if (input.requiresVision && !model.capabilities?.vision) {
        rejection = 'missing_vision';
      } else {
        const preflightInput: AiRequestInput = {
          requestId,
          accountId: acct.id,
          modelId: model.id,
          requestType: input.requestType,
          projectId: input.projectId,
          agentId: input.agentId,
          payload: input.payload,
          desiredOutputTokens: input.desiredOutputTokens,
          cachedFraction: input.cachedFraction,
          scheduledSpanSimMinutes: input.scheduledSpanSimMinutes,
        };
        rejection = validatePreflight(core, preflightInput, usage, costBreakdown, nowMs, requestId);
      }

      const targets = acct.assignedTargets;
      const hasTargetAffinity = Boolean(
        (input.projectId && targets?.projectIds.includes(input.projectId)) ||
          (input.agentId && targets?.agentIds.includes(input.agentId)) ||
          targets?.taskCategories.includes(taskCategory)
      );

      pairs.push({
        account: acct,
        model,
        eligible: rejection === null,
        rejection,
        weeklyRemainingTokens: weeklyPool?.remainingTokens ?? 0,
        sessionRemainingTokens: sessionPool?.remainingTokens ?? 0,
        estimatedCostUsd: costBreakdown.totalCost,
        taskScore: scoreModelForTask(model, taskCategory),
        isPrimaryModel,
        hasTargetAffinity,
      });
    }
  }

  const eligiblePairs = pairs.filter((p) => p.eligible);
  let chosen: CandidatePair | null = null;
  let nextCursor = router.roundRobinCursor;

  if (eligiblePairs.length > 0) {
    // Check if preferred account explicitly requested and eligible
    const preferredEligible = input.preferredAccountId
      ? eligiblePairs.filter((p) => p.account.id === input.preferredAccountId)
      : [];

    const pool = preferredEligible.length > 0 ? preferredEligible : eligiblePairs;

    // Filter to primary model first unless no account can run primary model (fallback!)
    const primaryPool = pool.filter((p) => p.isPrimaryModel);
    const activePool = primaryPool.length > 0 ? primaryPool : pool;

    if (strategy === 'round_robin') {
      // Unique eligible accounts in cursor rotation
      const uniqueAccts = Array.from(new Set(activePool.map((p) => p.account.id)));
      const pickAcctId = uniqueAccts[nextCursor % uniqueAccts.length];
      chosen =
        activePool.find((p) => p.account.id === pickAcctId) ?? activePool[0];
      nextCursor = (nextCursor + 1) % Math.max(1, uniqueAccts.length);
    } else if (strategy === 'quota_aware') {
      chosen = [...activePool].sort((a, b) => {
        if (a.hasTargetAffinity !== b.hasTargetAffinity) {
          return a.hasTargetAffinity ? -1 : 1;
        }
        const bMin = Math.min(b.weeklyRemainingTokens, b.sessionRemainingTokens);
        const aMin = Math.min(a.weeklyRemainingTokens, a.sessionRemainingTokens);
        if (bMin !== aMin) return bMin - aMin;
        if (b.weeklyRemainingTokens !== a.weeklyRemainingTokens) {
          return b.weeklyRemainingTokens - a.weeklyRemainingTokens;
        }
        return b.sessionRemainingTokens - a.sessionRemainingTokens;
      })[0];
    } else if (strategy === 'same_provider_first') {
      const sameProviderId = input.preferredProviderId;
      chosen = [...activePool].sort((a, b) => {
        if (sameProviderId) {
          const aSame = a.account.providerId === sameProviderId;
          const bSame = b.account.providerId === sameProviderId;
          if (aSame !== bSame) return aSame ? -1 : 1;
        }
        const ra = fallbackRank.get(a.account.id) ?? 999;
        const rb = fallbackRank.get(b.account.id) ?? 999;
        if (ra !== rb) return ra - rb;
        return b.weeklyRemainingTokens - a.weeklyRemainingTokens;
      })[0];
    } else if (strategy === 'cost_aware') {
      chosen = [...activePool].sort((a, b) => {
        const aC = a.estimatedCostUsd ?? Number.MAX_SAFE_INTEGER;
        const bC = b.estimatedCostUsd ?? Number.MAX_SAFE_INTEGER;
        if (Math.abs(aC - bC) > 1e-7) return aC - bC;
        return b.weeklyRemainingTokens - a.weeklyRemainingTokens;
      })[0];
    } else if (strategy === 'task_based') {
      chosen = [...activePool].sort((a, b) => {
        if (Math.abs(b.taskScore - a.taskScore) > 0.1) return b.taskScore - a.taskScore;
        return b.weeklyRemainingTokens - a.weeklyRemainingTokens;
      })[0];
    } else {
      // 'priority' | 'fallback' | 'manual'
      chosen = [...activePool].sort((a, b) => {
        const ra = fallbackRank.get(a.account.id) ?? 999;
        const rb = fallbackRank.get(b.account.id) ?? 999;
        if (ra !== rb) return ra - rb;
        if (a.hasTargetAffinity !== b.hasTargetAffinity) {
          return a.hasTargetAffinity ? -1 : 1;
        }
        return (a.account.priority ?? 99) - (b.account.priority ?? 99);
      })[0];
    }
  }

  const firstFailedPrimary = pairs.find((p) => !p.eligible);
  const fallbackTriggered = Boolean(
    chosen &&
      firstFailedPrimary &&
      (firstFailedPrimary.account.id !== chosen.account.id ||
        firstFailedPrimary.model.id !== chosen.model.id)
  );

  const audits: RoutingCandidateAudit[] = pairs.slice(0, 12).map((p) => ({
    accountId: p.account.id,
    modelId: p.model.id,
    eligible: p.eligible,
    rejectionReason: p.rejection,
    weeklyRemainingTokens: p.weeklyRemainingTokens,
    sessionRemainingTokens: p.sessionRemainingTokens,
    estimatedCostUsd: p.estimatedCostUsd,
  }));

  if (!chosen) {
    const preferredPair = input.preferredAccountId
      ? pairs.find(
          (p) =>
            p.account.id === input.preferredAccountId &&
            p.model.id === primaryModelId
        ) ?? pairs.find((p) => p.account.id === input.preferredAccountId)
      : undefined;
    const quotaFailPair = pairs.find(
      (p) =>
        p.rejection === 'session_quota_exhausted' ||
        p.rejection === 'weekly_quota_exhausted' ||
        p.rejection === 'tpm_limit_exceeded' ||
        p.rejection === 'rpm_limit_exceeded'
    );
    const firstRejection =
      quotaFailPair?.rejection ?? preferredPair?.rejection ?? pairs[0]?.rejection;
    const mappedReason: RejectionReason =
      firstRejection &&
      firstRejection !== 'routing_disabled' &&
      firstRejection !== 'cooldown_active' &&
      firstRejection !== 'missing_vision'
        ? firstRejection
        : 'weekly_quota_exhausted';

    const decision: RoutingDecisionRecord = {
      decisionId: `dec_${nowMs}_${router.nextDecisionSeq}`,
      timestamp: nowMs,
      requestId,
      requestedModelOrAlias: input.modelOrAlias,
      taskCategory,
      strategyUsed: strategy,
      selectedAccountId: null,
      selectedModelId: null,
      fallbackTriggered: false,
      fallbackFromAccountId: firstFailedPrimary?.account.id ?? null,
      accepted: false,
      explanation: `No eligible account for ${input.modelOrAlias}: ${pairs[0]?.rejection ?? 'no active accounts'}`,
      candidates: audits,
    };

    // Append clean audited rejection directly (never execute against disabled/exhausted account)
    const fallbackAcctId = orderedAccounts[0]?.id ?? 'acct_none';
    const rejectRecord = makeRejectedRecord({
      requestId,
      nowMs,
      input: {
        requestId,
        accountId: fallbackAcctId,
        modelId: primaryModelId,
        requestType: input.requestType,
        projectId: input.projectId,
        agentId: input.agentId,
        payload: input.payload,
        desiredOutputTokens: input.desiredOutputTokens,
        cachedFraction: input.cachedFraction,
      },
      account: orderedAccounts[0],
      model: core.models[primaryModelId],
      usage,
      measurementMethod: 'estimated',
      reason: mappedReason,
    });

    const alreadyRecorded = core.recordedRequestIds.includes(requestId);
    const updatedCore: AiCoreState = {
      ...core,
      ledger: alreadyRecorded ? core.ledger : [rejectRecord, ...core.ledger],
      recordedRequestIds: alreadyRecorded
        ? core.recordedRequestIds
        : [...core.recordedRequestIds, requestId],
      router: {
        ...router,
        history: [decision, ...router.history].slice(0, 40),
        nextDecisionSeq: router.nextDecisionSeq + 1,
      },
    };

    return {
      accepted: false,
      core: updatedCore,
      record: rejectRecord,
      decision,
      rejectionReason: mappedReason,
    };
  }

  const execRes = executeSimulatedAiRequest(
    core,
    {
      requestId,
      accountId: chosen.account.id,
      modelId: chosen.model.id,
      requestType: input.requestType,
      projectId: input.projectId,
      taskId: input.taskId,
      stage: input.stage,
      departmentId: input.departmentId,
      agentId: input.agentId,
      payload: input.payload,
      desiredOutputTokens: input.desiredOutputTokens,
      cachedFraction: input.cachedFraction,
      cacheWriteTokens: input.cacheWriteTokens,
      reasoningTokens: input.reasoningTokens,
      toolCallCount: input.toolCallCount,
      toolUsageTokensMetadata: input.toolUsageTokensMetadata,
      multimodalUsage: input.multimodalUsage,
      durationMs: input.durationMs,
      scheduledSpanSimMinutes: input.scheduledSpanSimMinutes,
      measurementMethod: 'simulated',
    },
    nowMs
  );

  const decision: RoutingDecisionRecord = {
    decisionId: `dec_${nowMs}_${router.nextDecisionSeq}`,
    timestamp: nowMs,
    requestId,
    requestedModelOrAlias: input.modelOrAlias,
    taskCategory,
    strategyUsed: strategy,
    selectedAccountId: chosen.account.id,
    selectedModelId: chosen.model.id,
    fallbackTriggered,
    fallbackFromAccountId: fallbackTriggered
      ? firstFailedPrimary?.account.id ?? null
      : null,
    accepted: execRes.accepted,
    explanation: fallbackTriggered
      ? `Fallback via ${strategy}: skipped ${firstFailedPrimary?.account.id} (${firstFailedPrimary?.rejection}), selected ${chosen.account.displayName} (${chosen.model.officialName})`
      : `Routed via ${strategy}: ${chosen.account.displayName} (${chosen.model.officialName}), wk rem=${chosen.weeklyRemainingTokens.toLocaleString()}`,
    candidates: audits,
  };

  const nextCore: AiCoreState = {
    ...execRes.core,
    router: {
      ...router,
      roundRobinCursor: nextCursor,
      history: [decision, ...router.history].slice(0, 40),
      nextDecisionSeq: router.nextDecisionSeq + 1,
    },
  };

  return {
    accepted: execRes.accepted,
    core: nextCore,
    record: execRes.record,
    decision,
    rejectionReason: execRes.rejectionReason,
  };
}

/**
 * Reserves 1 routed progressive streaming turn without instantly charging all tokens upfront.
 * Uses identical routing/fallback/strict-lock checks as `selectAndExecuteRoute`.
 */
export function reserveRouteForStream(
  rawCore: AiCoreState,
  input: RoutedAiRequestInput,
  streamMeta: {
    streamId: string;
    turnIndex: number;
    turnsTotal: number;
    previousCompletedTurns?: number;
    previousCompletedRequestIds?: string[];
    previousCompletedTokens?: number;
    previousCompletedCostUsd?: number;
  },
  nowMs = Date.now()
): {
  accepted: boolean;
  core: AiCoreState;
  stream: ActiveTokenStream | null;
  decision: RoutingDecisionRecord;
  rejectionReason: RejectionReason | null;
  requiredTokens: number;
} {
  const {
    core,
    router,
    taskCategory,
    strategy,
    requestId,
    usage,
    candidateModels,
    primaryModelId,
    allAccounts,
  } = resolveRoutePlan(rawCore, input, nowMs);

  const fallbackRank = new Map<string, number>();
  (router.fallbackOrder ?? []).forEach((id, idx) => fallbackRank.set(id, idx));
  const orderedAccounts = [...allAccounts].sort((a, b) => {
    const ra = fallbackRank.get(a.id);
    const rb = fallbackRank.get(b.id);
    if (ra !== undefined && rb !== undefined && ra !== rb) return ra - rb;
    if (ra !== undefined && rb === undefined) return -1;
    if (ra === undefined && rb !== undefined) return 1;
    return (a.priority ?? 99) - (b.priority ?? 99);
  });

  const pairs: CandidatePair[] = [];
  for (const account of orderedAccounts) {
    const isRoutable = account.routingEnabled !== false;
    for (const model of candidateModels) {
      if (input.requiresVision && !model.capabilities?.vision) continue;
      if (!isRoutable && account.id !== input.preferredAccountId) continue;
      const reqInput: AiRequestInput = {
        requestId,
        accountId: account.id,
        modelId: model.id,
        requestType: input.requestType,
        projectId: input.projectId,
        taskId: input.taskId,
        stage: input.stage,
        departmentId: input.departmentId,
        agentId: input.agentId,
        payload: input.payload,
        desiredOutputTokens: input.desiredOutputTokens,
        cachedFraction: input.cachedFraction,
        cacheWriteTokens: input.cacheWriteTokens,
        reasoningTokens: input.reasoningTokens,
        toolCallCount: input.toolCallCount,
        toolUsageTokensMetadata: input.toolUsageTokensMetadata,
        multimodalUsage: input.multimodalUsage,
        scheduledSpanSimMinutes: input.scheduledSpanSimMinutes,
      };
      const cost = calculateRequestCost(usage, model.pricing);
      const rejection = validatePreflight(core, reqInput, usage, cost, nowMs, requestId);
      const sess = core.sessionPools[account.sessionPoolId];
      const wk = core.weeklyPools[account.weeklyPoolId];
      pairs.push({
        account,
        model,
        eligible: rejection === null,
        rejection,
        weeklyRemainingTokens: wk?.remainingTokens ?? 0,
        sessionRemainingTokens: sess?.remainingTokens ?? 0,
        estimatedCostUsd: cost.totalCost,
        taskScore: scoreModelForTask(model, taskCategory),
        isPrimaryModel: model.id === primaryModelId,
        hasTargetAffinity: Boolean(input.preferredProviderId && account.providerId === input.preferredProviderId),
      });
    }
  }

  const eligiblePairs = pairs.filter((p) => p.eligible);
  let chosen: CandidatePair | undefined;
  let nextCursor = router.roundRobinCursor;
  if (eligiblePairs.length > 0) {
    const preferredEligible = input.preferredAccountId
      ? eligiblePairs.filter((p) => p.account.id === input.preferredAccountId)
      : [];
    const pool = preferredEligible.length > 0 ? preferredEligible : eligiblePairs;
    const primaryPool = pool.filter((p) => p.isPrimaryModel);
    const activePool = primaryPool.length > 0 ? primaryPool : pool;
    if (strategy === 'round_robin') {
      const uniqueAccts = Array.from(new Set(activePool.map((p) => p.account.id)));
      const pickAcctId = uniqueAccts[nextCursor % uniqueAccts.length];
      chosen = activePool.find((p) => p.account.id === pickAcctId) ?? activePool[0];
      nextCursor = (nextCursor + 1) % Math.max(1, uniqueAccts.length);
    } else {
      chosen = [...activePool].sort((a, b) => (a.account.priority ?? 99) - (b.account.priority ?? 99))[0];
    }
  }

  const firstFailedPrimary = pairs.find((p) => !p.eligible);
  const fallbackTriggered = Boolean(
    chosen &&
      firstFailedPrimary &&
      (firstFailedPrimary.account.id !== chosen.account.id ||
        firstFailedPrimary.model.id !== chosen.model.id)
  );

  const audits: RoutingCandidateAudit[] = pairs.slice(0, 12).map((p) => ({
    accountId: p.account.id,
    modelId: p.model.id,
    eligible: p.eligible,
    rejectionReason: p.rejection,
    weeklyRemainingTokens: p.weeklyRemainingTokens,
    sessionRemainingTokens: p.sessionRemainingTokens,
    estimatedCostUsd: p.estimatedCostUsd,
  }));

  if (!chosen) {
    const quotaFailPair = pairs.find(
      (p) =>
        p.rejection === 'session_quota_exhausted' ||
        p.rejection === 'weekly_quota_exhausted' ||
        p.rejection === 'tpm_limit_exceeded' ||
        p.rejection === 'rpm_limit_exceeded'
    );
    const mappedReason = (quotaFailPair?.rejection ?? pairs[0]?.rejection ?? 'weekly_quota_exhausted') as RejectionReason;
    const decision: RoutingDecisionRecord = {
      decisionId: `dec_${nowMs}_${router.nextDecisionSeq}`,
      timestamp: nowMs,
      requestId,
      requestedModelOrAlias: input.modelOrAlias,
      taskCategory,
      strategyUsed: strategy,
      selectedAccountId: null,
      selectedModelId: null,
      fallbackTriggered: false,
      fallbackFromAccountId: pairs[0]?.account.id ?? null,
      accepted: false,
      explanation: `No eligible account for ${input.modelOrAlias}: ${mappedReason}`,
      candidates: audits,
    };
    return {
      accepted: false,
      core,
      stream: null,
      decision,
      rejectionReason: mappedReason,
      requiredTokens: usage.totalTokens,
    };
  }

  const beginRes = beginStreamTurnReservation(
    core,
    {
      streamId: streamMeta.streamId,
      turnIndex: streamMeta.turnIndex,
      turnsTotal: streamMeta.turnsTotal,
      previousCompletedTurns: streamMeta.previousCompletedTurns,
      previousCompletedRequestIds: streamMeta.previousCompletedRequestIds,
      previousCompletedTokens: streamMeta.previousCompletedTokens,
      previousCompletedCostUsd: streamMeta.previousCompletedCostUsd,
      input: {
        requestId,
        accountId: chosen.account.id,
        modelId: chosen.model.id,
        requestType: input.requestType,
        projectId: input.projectId,
        taskId: input.taskId,
        stage: input.stage,
        departmentId: input.departmentId,
        agentId: input.agentId,
        payload: input.payload,
        desiredOutputTokens: input.desiredOutputTokens,
        cachedFraction: input.cachedFraction,
        cacheWriteTokens: input.cacheWriteTokens,
        reasoningTokens: input.reasoningTokens,
        toolCallCount: input.toolCallCount,
        toolUsageTokensMetadata: input.toolUsageTokensMetadata,
        multimodalUsage: input.multimodalUsage,
        scheduledSpanSimMinutes: input.scheduledSpanSimMinutes,
        measurementMethod: 'simulated',
      },
    },
    nowMs
  );

  const decision: RoutingDecisionRecord = {
    decisionId: `dec_${nowMs}_${router.nextDecisionSeq}`,
    timestamp: nowMs,
    requestId,
    requestedModelOrAlias: input.modelOrAlias,
    taskCategory,
    strategyUsed: strategy,
    selectedAccountId: beginRes.ok ? chosen.account.id : null,
    selectedModelId: beginRes.ok ? chosen.model.id : null,
    fallbackTriggered: beginRes.ok && fallbackTriggered,
    fallbackFromAccountId:
      beginRes.ok && fallbackTriggered ? firstFailedPrimary?.account.id ?? null : null,
    accepted: beginRes.ok,
    explanation: beginRes.ok
      ? fallbackTriggered
        ? `Stream fallback via ${strategy}: skipped ${firstFailedPrimary?.account.id} (${firstFailedPrimary?.rejection}), selected ${chosen.account.displayName} (${chosen.model.officialName})`
        : `Stream reserved via ${strategy}: ${chosen.account.displayName} (${chosen.model.officialName})`
      : `Stream reservation blocked: ${beginRes.rejectionReason}`,
    candidates: audits,
  };

  return {
    accepted: beginRes.ok,
    core: {
      ...beginRes.core,
      router: {
        ...router,
        roundRobinCursor: nextCursor,
        history: [decision, ...router.history].slice(0, 40),
        nextDecisionSeq: router.nextDecisionSeq + 1,
      },
    },
    stream: beginRes.ok ? beginRes.stream : null,
    decision,
    rejectionReason: beginRes.ok ? null : beginRes.rejectionReason,
    requiredTokens: beginRes.ok ? beginRes.stream.plannedUsage.totalTokens : beginRes.requiredTokens,
  };
}
