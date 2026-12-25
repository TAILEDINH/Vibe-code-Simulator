import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import { getAccountCanonicalStatus } from './accountManager';
import { calculateRequestCost } from './costCalculator';
import { scoreModelForTask } from './modelCatalog';
import { getAccountQuotaStatus, reconcileAllPools } from './quotaEngine';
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
  RouterAccountDiagnostic,
  RouterDiagnosticsSnapshot,
  RouterRuntimeStatus,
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

/**
 * Authoritative check: is Router purchased, unlocked, enabled, and operating in automatic mode?
 */
export function isRouterAutomatic(core: AiCoreState): boolean {
  const r = core.router;
  return Boolean(r?.unlocked && r?.enabled && r.strategy !== 'manual');
}

export function unlockRouter(core: AiCoreState): AiCoreState {
  const prev = core.router ?? createDefaultRouterState();
  return {
    ...core,
    router: {
      ...prev,
      unlocked: true,
      enabled: true,
      strategy: prev.strategy === 'manual' ? 'quota_aware' : prev.strategy,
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
  /** Explicitly allow compatible alternative model selection (e.g. context-window fallback or configured model fallback). */
  allowModelFallback?: boolean;
  /** Explicitly allow cross-provider failover when no same-provider account is eligible. */
  allowCrossProviderFallback?: boolean;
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

export function formatRoutingRejectionReason(
  reason: string | null | undefined,
  locale: Locale = 'en'
): string {
  const isVi = isVietnameseLocale(locale);
  switch (reason) {
    case 'session_quota_exhausted':
      return isVi ? 'hết hạn mức phiên 5 giờ' : 'reached its 5-hour quota limit';
    case 'weekly_quota_exhausted':
      return isVi ? 'hết hạn mức tuần/tháng' : 'reached its weekly/monthly quota limit';
    case 'insufficient_prepaid_credits':
      return isVi ? 'không đủ số dư API trả trước' : 'ran out of prepaid API credit';
    case 'budget_limit_exceeded':
    case 'monthly_spending_cap_reached':
      return isVi ? 'chạm giới hạn chi tiêu tháng' : 'reached its monthly spending cap';
    case 'context_window_exceeded':
      return isVi ? 'vượt cửa sổ ngữ cảnh của model' : 'exceeded the model context window';
    case 'max_output_exceeded':
      return isVi ? 'vượt giới hạn token đầu ra' : 'exceeded max output token capacity';
    case 'rpm_limit_exceeded':
      return isVi ? 'chạm giới hạn số yêu cầu mỗi phút (RPM)' : 'hit its requests-per-minute (RPM) limit';
    case 'tpm_limit_exceeded':
      return isVi ? 'chạm giới hạn token mỗi phút (TPM)' : 'hit its tokens-per-minute (TPM) limit';
    case 'rpd_limit_exceeded':
      return isVi ? 'chạm giới hạn yêu cầu trong ngày (RPD)' : 'reached its daily request limit (RPD)';
    case 'provider_overloaded':
      return isVi ? 'nhà cung cấp đang quá tải tạm thời' : 'is experiencing temporary shared-capacity overload';
    case 'cooldown_active':
      return isVi ? 'đang giới hạn tốc độ tạm thời' : 'hit a temporary rate limit';
    case 'concurrency_limit_reached':
      return isVi ? 'đã đầy luồng xử lý song song' : 'reached concurrency capacity';
    case 'subscription_inactive':
      return isVi ? 'gói đăng ký đã hết hạn' : 'has an inactive subscription';
    case 'account_inactive':
    case 'account_disabled':
    case 'account_not_found':
      return isVi ? 'tài khoản đang không hoạt động' : 'is currently unavailable';
    case 'model_not_permitted_for_account':
    case 'model_unavailable':
    case 'model_not_found':
      return isVi ? 'không hỗ trợ model đang chọn' : 'does not support the selected model';
    case 'routing_disabled':
      return isVi ? 'không nằm trong nhóm định tuyến' : 'is excluded from routing';
    case 'missing_vision':
      return isVi ? 'model không hỗ trợ thị giác' : 'lacks required vision capability';
    default:
      return isVi ? 'tạm thời không khả dụng' : 'was unavailable';
  }
}

function resolveCandidateModels(
  core: AiCoreState,
  router: RouterState,
  modelOrAlias: string,
  taskCategory: TaskCategory,
  options: {
    allowAlternativeModels: boolean;
    preferredProviderId?: string | null;
    preferSameProviderOnly?: boolean;
  }
): { models: CoreModelSpec[]; isAlias: boolean } {
  const aliasList = router.aliases[modelOrAlias];
  if (aliasList && aliasList.length > 0) {
    const resolved = aliasList
      .map((id) => core.models[id])
      .filter((m): m is CoreModelSpec => Boolean(m));
    if (resolved.length > 0) return { models: resolved, isAlias: true };
  }

  const direct = core.models[modelOrAlias];
  if (direct) {
    if (!options.allowAlternativeModels) {
      return { models: [direct], isAlias: false };
    }
    const alt = Object.values(core.models)
      .filter((m) => {
        if (m.id === direct.id || !m.available) return false;
        if (options.preferSameProviderOnly && options.preferredProviderId) {
          return m.originId === options.preferredProviderId || m.servingPlatformId === options.preferredProviderId;
        }
        return true;
      })
      .sort((a, b) => {
        // Prefer same-provider compatible models first, then larger context/higher task score
        if (options.preferredProviderId) {
          const aSame = a.originId === options.preferredProviderId;
          const bSame = b.originId === options.preferredProviderId;
          if (aSame !== bSame) return aSame ? -1 : 1;
        }
        return scoreModelForTask(b, taskCategory) - scoreModelForTask(a, taskCategory);
      })
      .slice(0, 8);
    return { models: [direct, ...alt], isAlias: false };
  }

  return {
    models: Object.values(core.models)
      .filter((m) => m.available)
      .sort((a, b) => scoreModelForTask(b, taskCategory) - scoreModelForTask(a, taskCategory))
      .slice(0, 8),
    isAlias: false,
  };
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
  isSameProvider: boolean;
  hasTargetAffinity: boolean;
}

interface EvaluatedRoutingMatrix {
  core: AiCoreState;
  router: RouterState;
  taskCategory: TaskCategory;
  strategy: RoutingStrategy;
  requestId: string;
  usage: ReturnType<typeof estimateRequestTokens>['usage'];
  primaryModelId: string;
  orderedAccounts: AiAccountState[];
  pairs: CandidatePair[];
  chosen: CandidatePair | null;
  nextCursor: number;
  fallbackTriggered: boolean;
  failedOriginPair: CandidatePair | null;
  audits: RoutingCandidateAudit[];
  mappedFailureReason: RejectionReason;
  checkedAccountsCount: number;
}

function evaluateRoutingMatrix(
  rawCore: AiCoreState,
  input: RoutedAiRequestInput,
  nowMs: number
): EvaluatedRoutingMatrix {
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

  const preferredProviderId =
    input.preferredProviderId ??
    (input.preferredAccountId ? core.accounts[input.preferredAccountId]?.providerId : null) ??
    null;

  const isAliasInput = Boolean(router.aliases[input.modelOrAlias]);
  const crossProviderAllowed =
    input.allowCrossProviderFallback === true ||
    isAliasInput ||
    router.preferSameProviderFirst === false;

  const allowAltModels = Boolean(
    isAliasInput ||
      input.allowModelFallback ||
      strategy === 'task_based' ||
      strategy === 'cost_aware' ||
      crossProviderAllowed
  );

  // Start with direct/configured candidate models
  let { models: candidateModels } = resolveCandidateModels(
    core,
    router,
    input.modelOrAlias,
    taskCategory,
    {
      allowAlternativeModels: allowAltModels,
      preferredProviderId,
      preferSameProviderOnly: !crossProviderAllowed,
    }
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
    } else if (preferredProviderId) {
      allAccounts = allAccounts.filter((a) => a.providerId === preferredProviderId);
    }
  }

  // Order candidate accounts deterministically (honoring router.fallbackOrder when present)
  const fallbackRank = new Map<string, number>();
  (router.fallbackOrder ?? []).forEach((id, idx) => fallbackRank.set(id, idx));
  const orderedAccounts = [...allAccounts].sort((a, b) => {
    const ra = fallbackRank.get(a.id);
    const rb = fallbackRank.get(b.id);
    if (ra !== undefined && rb !== undefined && ra !== rb) return ra - rb;
    if (ra !== undefined && rb === undefined) return -1;
    if (rb !== undefined && ra === undefined) return 1;
    return (a.priority ?? 99) - (b.priority ?? 99) || String(a.id ?? '').localeCompare(String(b.id ?? ''));
  });

  const evaluateAccountsAgainstModels = (modelsToEval: CoreModelSpec[]): CandidatePair[] => {
    const out: CandidatePair[] = [];
    for (const acct of orderedAccounts) {
      if (strategy === 'manual') {
        const targetAcctId =
          input.preferredAccountId ?? router.manualAccountId ?? orderedAccounts[0]?.id;
        if (targetAcctId && acct.id !== targetAcctId) continue;
      }

      const acctModels =
        strategy === 'manual'
          ? [core.models[router.manualModelId ?? primaryModelId] ?? modelsToEval[0]].filter(Boolean)
          : strategy === 'task_based'
          ? [...modelsToEval].sort(
              (a, b) => scoreModelForTask(b, taskCategory) - scoreModelForTask(a, taskCategory)
            )
          : modelsToEval;

      for (const model of acctModels) {
        const isPrimaryModel = model.id === primaryModelId || isAliasInput;
        if (strategy === 'manual' && model.id !== (router.manualModelId ?? primaryModelId)) {
          continue;
        }
        // Respect Provider -> Plan -> Model constraint: do not silently cross providers
        // unless cross-provider fallback is explicitly permitted by router config or alias.
        if (
          !isPrimaryModel &&
          !crossProviderAllowed &&
          preferredProviderId &&
          acct.providerId !== preferredProviderId
        ) {
          continue;
        }

        const weeklyPool = core.weeklyPools[acct.weeklyPoolId];
        const sessionPool = core.sessionPools[acct.sessionPoolId];
        const costBreakdown = calculateRequestCost(usage, model.pricing);

        let rejection: RoutingCandidateAudit['rejectionReason'] = null;
        const isExplicitManualTarget =
          strategy === 'manual' ||
          enforceStrictAccount ||
          (Boolean(input.preferredAccountId) && input.preferredAccountId === acct.id);
        if (acct.routingEnabled === false && !isExplicitManualTarget) {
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
          rejection = validatePreflight(core, preflightInput, usage, costBreakdown, nowMs, requestId);
        }

        const targets = acct.assignedTargets;
        const hasTargetAffinity = Boolean(
          (input.projectId && targets?.projectIds.includes(input.projectId)) ||
            (input.agentId && targets?.agentIds.includes(input.agentId)) ||
            targets?.taskCategories.includes(taskCategory)
        );

        out.push({
          account: acct,
          model,
          eligible: rejection === null,
          rejection,
          weeklyRemainingTokens: weeklyPool?.remainingTokens ?? 0,
          sessionRemainingTokens: sessionPool?.remainingTokens ?? 0,
          estimatedCostUsd: costBreakdown.totalCost,
          taskScore: scoreModelForTask(model, taskCategory),
          isPrimaryModel,
          isSameProvider: Boolean(preferredProviderId && acct.providerId === preferredProviderId),
          hasTargetAffinity,
        });
      }
    }
    return out;
  };

  let pairs = evaluateAccountsAgainstModels(candidateModels);

  // Context-window / max-output / model-unavailable compatibility check:
  // If ALL candidates failed because of context_window_exceeded or max_output_exceeded on the primary model,
  // and alternative models weren't included yet (and explicit model fallback is permitted),
  // check larger-context compatible models on eligible accounts instead of rotating endlessly on an incompatible model.
  const hasAnyEligible = pairs.some((p) => p.eligible);
  const failedOnContextOrOutput =
    !hasAnyEligible &&
    pairs.some(
      (p) =>
        p.isPrimaryModel &&
        (p.rejection === 'context_window_exceeded' || p.rejection === 'max_output_exceeded')
    );

  if (
    failedOnContextOrOutput &&
    !enforceStrictAccount &&
    strategy !== 'manual' &&
    (input.allowModelFallback === true || !allowAltModels)
  ) {
    // Only search compatible models with strictly larger contextWindow/maxOutputTokens on authorized accounts
    const directModel = core.models[primaryModelId];
    const compatModels = Object.values(core.models)
      .filter((m) => {
        if (!m.available || m.id === primaryModelId) return false;
        if (directModel && m.contextWindow <= directModel.contextWindow && m.maxOutputTokens <= directModel.maxOutputTokens) {
          return false;
        }
        if (m.contextWindow < usage.inputTokens || m.maxOutputTokens < usage.outputTokens) {
          return false;
        }
        if (!crossProviderAllowed && preferredProviderId) {
          return m.originId === preferredProviderId || m.servingPlatformId === preferredProviderId;
        }
        return true;
      })
      .sort((a, b) => {
        if (preferredProviderId) {
          const aSame = a.originId === preferredProviderId;
          const bSame = b.originId === preferredProviderId;
          if (aSame !== bSame) return aSame ? -1 : 1;
        }
        return b.contextWindow - a.contextWindow;
      })
      .slice(0, 6);

    if (compatModels.length > 0 && (input.allowModelFallback === true || crossProviderAllowed)) {
      const extraPairs = evaluateAccountsAgainstModels(compatModels);
      pairs = [...pairs, ...extraPairs];
    }
  }

  const eligiblePairs = pairs.filter((p) => p.eligible);
  let chosen: CandidatePair | null = null;
  let nextCursor = router.roundRobinCursor;

  if (eligiblePairs.length > 0) {
    // 1. Always prefer primary model if ANY eligible account supports it
    const primaryEligible = eligiblePairs.filter((p) => p.isPrimaryModel);
    const modelScopedPool = primaryEligible.length > 0 ? primaryEligible : eligiblePairs;

    // 2. Respect preferSameProviderFirst when preferredProviderId is known
    const sameProviderEligible =
      router.preferSameProviderFirst !== false && preferredProviderId
        ? modelScopedPool.filter((p) => p.isSameProvider)
        : [];
    const providerScopedPool =
      sameProviderEligible.length > 0 ? sameProviderEligible : modelScopedPool;

    // 3. Respect preferredAccountId for sticky strategies when preferred account is still eligible
    const stickyStrategy =
      strategy === 'priority' ||
      strategy === 'fallback' ||
      strategy === 'same_provider_first' ||
      strategy === 'manual';
    const preferredEligible =
      stickyStrategy && input.preferredAccountId
        ? providerScopedPool.filter((p) => p.account.id === input.preferredAccountId)
        : [];

    const activePool = preferredEligible.length > 0 ? preferredEligible : providerScopedPool;

    if (strategy === 'round_robin') {
      const uniqueAccts = Array.from(new Set(activePool.map((p) => p.account.id)));
      const pickAcctId = uniqueAccts[nextCursor % uniqueAccts.length];
      chosen = activePool.find((p) => p.account.id === pickAcctId) ?? activePool[0];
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
      chosen = [...activePool].sort((a, b) => {
        if (a.isSameProvider !== b.isSameProvider) return a.isSameProvider ? -1 : 1;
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

  // Identify the exact failed primary/preferred pair for accurate failover attribution
  const failedPreferredPrimary = input.preferredAccountId
    ? pairs.find(
        (p) =>
          !p.eligible &&
          p.account.id === input.preferredAccountId &&
          p.isPrimaryModel
      ) ?? pairs.find((p) => !p.eligible && p.account.id === input.preferredAccountId)
    : undefined;
  const firstFailedPrimary =
    failedPreferredPrimary ??
    pairs.find((p) => !p.eligible && p.isPrimaryModel) ??
    pairs.find((p) => !p.eligible) ??
    null;

  const fallbackTriggered = Boolean(
    chosen &&
      firstFailedPrimary &&
      (firstFailedPrimary.account.id !== chosen.account.id ||
        firstFailedPrimary.model.id !== chosen.model.id)
  );

  // Deduplicate audits cleanly (prefer primary model rows first so every checked account is visible)
  const primaryAudits = pairs.filter((p) => p.isPrimaryModel);
  const nonPrimaryAudits = pairs.filter((p) => !p.isPrimaryModel);
  const orderedAudits = [...primaryAudits, ...nonPrimaryAudits].slice(0, 16);
  const audits: RoutingCandidateAudit[] = orderedAudits.map((p) => ({
    accountId: p.account.id,
    modelId: p.model.id,
    eligible: p.eligible,
    rejectionReason: p.rejection,
    weeklyRemainingTokens: p.weeklyRemainingTokens,
    sessionRemainingTokens: p.sessionRemainingTokens,
    estimatedCostUsd: p.estimatedCostUsd,
  }));

  // Classify failure accurately when no eligible account exists (NEVER mask credit/context/rate errors as generic quota!)
  const primaryPairs = pairs.filter((p) => p.isPrimaryModel);
  const preferredPair = failedPreferredPrimary;
  const distinctRejection =
    preferredPair?.rejection ??
    primaryPairs.find(
      (p) =>
        p.rejection === 'context_window_exceeded' ||
        p.rejection === 'max_output_exceeded'
    )?.rejection ??
    primaryPairs.find(
      (p) =>
        p.rejection === 'insufficient_prepaid_credits' ||
        p.rejection === 'budget_limit_exceeded'
    )?.rejection ??
    primaryPairs.find(
      (p) =>
        p.rejection === 'session_quota_exhausted' ||
        p.rejection === 'weekly_quota_exhausted' ||
        p.rejection === 'tpm_limit_exceeded' ||
        p.rejection === 'rpm_limit_exceeded' ||
        p.rejection === 'concurrency_limit_reached'
    )?.rejection ??
    primaryPairs.find((p) => p.rejection && p.rejection !== 'model_not_permitted_for_account')
      ?.rejection ??
    primaryPairs[0]?.rejection ??
    pairs[0]?.rejection;

  const mappedFailureReason: RejectionReason =
    distinctRejection &&
    distinctRejection !== 'routing_disabled' &&
    distinctRejection !== 'cooldown_active' &&
    distinctRejection !== 'missing_vision'
      ? distinctRejection
      : distinctRejection === 'cooldown_active'
      ? 'rpm_limit_exceeded'
      : orderedAccounts.length === 0
      ? 'account_not_found'
      : 'weekly_quota_exhausted';

  const checkedAccountsCount = new Set(pairs.map((p) => p.account.id)).size || orderedAccounts.length;

  return {
    core,
    router,
    taskCategory,
    strategy,
    requestId,
    usage,
    primaryModelId,
    orderedAccounts,
    pairs,
    chosen,
    nextCursor,
    fallbackTriggered,
    failedOriginPair: firstFailedPrimary,
    audits,
    mappedFailureReason,
    checkedAccountsCount,
  };
}

function buildHumanDecisionExplanation(params: {
  accepted: boolean;
  fallbackTriggered: boolean;
  strategy: RoutingStrategy;
  chosen: CandidatePair | null;
  failedOriginPair: CandidatePair | null;
  mappedFailureReason: RejectionReason;
  checkedAccountsCount: number;
  requestedModelOrAlias: string;
}): string {
  const {
    accepted,
    fallbackTriggered,
    strategy,
    chosen,
    failedOriginPair,
    mappedFailureReason,
    checkedAccountsCount,
  } = params;

  if (accepted && chosen) {
    if (fallbackTriggered && failedOriginPair) {
      const fromName = failedOriginPair.account.displayName;
      const toName = chosen.account.displayName;
      const why = formatRoutingRejectionReason(failedOriginPair.rejection, 'en');
      if (failedOriginPair.account.id === chosen.account.id && failedOriginPair.model.id !== chosen.model.id) {
        return `Router switched model to ${chosen.model.officialName} on ${toName} because ${failedOriginPair.model.officialName} ${why}.`;
      }
      return `Router switched to ${toName} (${chosen.model.officialName}) because ${fromName} ${why}.`;
    }
    return `Routed to ${chosen.account.displayName} (${chosen.model.officialName}) via ${strategy} policy.`;
  }

  const why = formatRoutingRejectionReason(mappedFailureReason, 'en');
  if (checkedAccountsCount <= 1) {
    const acctName = failedOriginPair?.account.displayName ?? 'assigned account';
    return `Paused: ${acctName} ${why}.`;
  }
  return `Checked ${checkedAccountsCount} accounts; no eligible account could run the request (${why}).`;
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
  const evaluated = evaluateRoutingMatrix(rawCore, input, nowMs);
  const {
    core,
    router,
    taskCategory,
    strategy,
    requestId,
    usage,
    primaryModelId,
    orderedAccounts,
    chosen,
    nextCursor,
    fallbackTriggered,
    failedOriginPair,
    audits,
    mappedFailureReason,
    checkedAccountsCount,
  } = evaluated;

  if (!chosen) {
    const decision: RoutingDecisionRecord = {
      decisionId: `dec_${nowMs}_${router.nextDecisionSeq}`,
      timestamp: nowMs,
      requestId,
      projectId: input.projectId ?? null,
      requestedModelOrAlias: input.modelOrAlias,
      taskCategory,
      strategyUsed: strategy,
      selectedAccountId: null,
      selectedAccountName: null,
      selectedModelId: null,
      selectedModelName: null,
      fallbackTriggered: false,
      fallbackFromAccountId: failedOriginPair?.account.id ?? null,
      fallbackFromAccountName: failedOriginPair?.account.displayName ?? null,
      fallbackReason: failedOriginPair?.rejection ?? mappedFailureReason,
      checkedAccountsCount,
      accepted: false,
      explanation: buildHumanDecisionExplanation({
        accepted: false,
        fallbackTriggered: false,
        strategy,
        chosen: null,
        failedOriginPair,
        mappedFailureReason,
        checkedAccountsCount,
        requestedModelOrAlias: input.modelOrAlias,
      }),
      candidates: audits,
    };

    const fallbackAcctId = failedOriginPair?.account.id ?? orderedAccounts[0]?.id ?? 'acct_none';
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
      account: failedOriginPair?.account ?? orderedAccounts[0],
      model: core.models[primaryModelId],
      usage,
      measurementMethod: 'estimated',
      reason: mappedFailureReason,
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
      rejectionReason: mappedFailureReason,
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
    projectId: input.projectId ?? null,
    requestedModelOrAlias: input.modelOrAlias,
    taskCategory,
    strategyUsed: strategy,
    selectedAccountId: execRes.accepted ? chosen.account.id : null,
    selectedAccountName: execRes.accepted ? chosen.account.displayName : null,
    selectedModelId: execRes.accepted ? chosen.model.id : null,
    selectedModelName: execRes.accepted ? chosen.model.officialName : null,
    fallbackTriggered: execRes.accepted && fallbackTriggered,
    fallbackFromAccountId:
      execRes.accepted && fallbackTriggered ? failedOriginPair?.account.id ?? null : null,
    fallbackFromAccountName:
      execRes.accepted && fallbackTriggered ? failedOriginPair?.account.displayName ?? null : null,
    fallbackReason:
      execRes.accepted && fallbackTriggered ? failedOriginPair?.rejection ?? null : execRes.rejectionReason,
    checkedAccountsCount,
    accepted: execRes.accepted,
    explanation: buildHumanDecisionExplanation({
      accepted: execRes.accepted,
      fallbackTriggered,
      strategy,
      chosen,
      failedOriginPair,
      mappedFailureReason: execRes.rejectionReason ?? mappedFailureReason,
      checkedAccountsCount,
      requestedModelOrAlias: input.modelOrAlias,
    }),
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
 * Uses the exact same routing, strategy, eligibility, and failover evaluation as `selectAndExecuteRoute`.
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
  const evaluated = evaluateRoutingMatrix(rawCore, input, nowMs);
  const {
    core,
    router,
    taskCategory,
    strategy,
    requestId,
    usage,
    chosen,
    nextCursor,
    fallbackTriggered,
    failedOriginPair,
    audits,
    mappedFailureReason,
    checkedAccountsCount,
  } = evaluated;

  if (!chosen) {
    const decision: RoutingDecisionRecord = {
      decisionId: `dec_${nowMs}_${router.nextDecisionSeq}`,
      timestamp: nowMs,
      requestId,
      projectId: input.projectId ?? null,
      requestedModelOrAlias: input.modelOrAlias,
      taskCategory,
      strategyUsed: strategy,
      selectedAccountId: null,
      selectedAccountName: null,
      selectedModelId: null,
      selectedModelName: null,
      fallbackTriggered: false,
      fallbackFromAccountId: failedOriginPair?.account.id ?? null,
      fallbackFromAccountName: failedOriginPair?.account.displayName ?? null,
      fallbackReason: failedOriginPair?.rejection ?? mappedFailureReason,
      checkedAccountsCount,
      accepted: false,
      explanation: buildHumanDecisionExplanation({
        accepted: false,
        fallbackTriggered: false,
        strategy,
        chosen: null,
        failedOriginPair,
        mappedFailureReason,
        checkedAccountsCount,
        requestedModelOrAlias: input.modelOrAlias,
      }),
      candidates: audits,
    };
    return {
      accepted: false,
      core: {
        ...core,
        router: {
          ...router,
          history: [decision, ...router.history].slice(0, 40),
          nextDecisionSeq: router.nextDecisionSeq + 1,
        },
      },
      stream: null,
      decision,
      rejectionReason: mappedFailureReason,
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
    projectId: input.projectId ?? null,
    requestedModelOrAlias: input.modelOrAlias,
    taskCategory,
    strategyUsed: strategy,
    selectedAccountId: beginRes.ok ? chosen.account.id : null,
    selectedAccountName: beginRes.ok ? chosen.account.displayName : null,
    selectedModelId: beginRes.ok ? chosen.model.id : null,
    selectedModelName: beginRes.ok ? chosen.model.officialName : null,
    fallbackTriggered: beginRes.ok && fallbackTriggered,
    fallbackFromAccountId:
      beginRes.ok && fallbackTriggered ? failedOriginPair?.account.id ?? null : null,
    fallbackFromAccountName:
      beginRes.ok && fallbackTriggered ? failedOriginPair?.account.displayName ?? null : null,
    fallbackReason:
      beginRes.ok && fallbackTriggered
        ? failedOriginPair?.rejection ?? null
        : beginRes.ok
        ? null
        : beginRes.rejectionReason,
    checkedAccountsCount,
    accepted: beginRes.ok,
    explanation: buildHumanDecisionExplanation({
      accepted: beginRes.ok,
      fallbackTriggered,
      strategy,
      chosen,
      failedOriginPair,
      mappedFailureReason: beginRes.ok ? mappedFailureReason : beginRes.rejectionReason,
      checkedAccountsCount,
      requestedModelOrAlias: input.modelOrAlias,
    }),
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

/**
 * Canonical live Router diagnostics snapshot derived exclusively from live account,
 * pool, billing, and routing-history state (no sensitive keys or raw snake_case messages).
 */
export function evaluateRouterDiagnostics(
  rawCore: AiCoreState,
  nowMs: number,
  options?: { requiredTokens?: number; requiredCostUsd?: number }
): RouterDiagnosticsSnapshot {
  const core = reconcileAllPools(rawCore, nowMs);
  const router = core.router ?? createDefaultRouterState();
  const unlocked = Boolean(router.unlocked);
  const enabled = Boolean(unlocked && router.enabled);
  const automatic = isRouterAutomatic(core);
  const reqTokens = Math.max(1, options?.requiredTokens ?? 5_000);
  const reqCost = Math.max(0.001, options?.requiredCostUsd ?? 0.01);

  const owned = Object.values(core.accounts).filter((a) => !a.removedAt);
  const fallbackRank = new Map<string, number>();
  (router.fallbackOrder ?? []).forEach((id, idx) => fallbackRank.set(id, idx));
  const sortedOwned = [...owned].sort((a, b) => {
    const ra = fallbackRank.get(a.id);
    const rb = fallbackRank.get(b.id);
    if (ra !== undefined && rb !== undefined && ra !== rb) return ra - rb;
    if (ra !== undefined && rb === undefined) return -1;
    if (rb !== undefined && ra === undefined) return 1;
    return (a.priority ?? 99) - (b.priority ?? 99) || String(a.id ?? '').localeCompare(String(b.id ?? ''));
  });

  const lastAccepted = router.history.find((h) => h.accepted && h.selectedAccountId);
  const activeAccountId =
    lastAccepted?.selectedAccountId && core.accounts[lastAccepted.selectedAccountId] && !core.accounts[lastAccepted.selectedAccountId].removedAt
      ? lastAccepted.selectedAccountId
      : null;

  let earliestResetAt: number | null = null;
  const accounts: RouterAccountDiagnostic[] = sortedOwned.map((acct) => {
    const canonical = getAccountCanonicalStatus(core, acct.id, nowMs, reqTokens, reqCost);
    const q = getAccountQuotaStatus(core, acct.id, nowMs);
    const routingEnabled = acct.routingEnabled !== false;
    const isPayg =
      acct.budget.billingModel === 'pay_as_you_go_api' ||
      typeof acct.budget.prepaidCreditBalanceUsd === 'number';

    let statusCode: RouterAccountDiagnostic['statusCode'] = 'available';
    let statusLabelEn = 'Available';
    let statusLabelVi = 'Khả dụng';
    let available = true;

    if (!routingEnabled && automatic) {
      statusCode = 'routing_disabled';
      statusLabelEn = 'Excluded from Router';
      statusLabelVi = 'Tắt định tuyến';
      available = false;
    } else if (!canonical.eligible) {
      available = false;
      switch (canonical.blockingReason) {
        case 'session_quota_exhausted':
          statusCode = 'session_quota_exhausted';
          statusLabelEn = '5h Quota Exhausted';
          statusLabelVi = 'Hết hạn mức 5 giờ';
          break;
        case 'weekly_quota_exhausted':
          statusCode = 'weekly_quota_exhausted';
          statusLabelEn = 'Weekly Quota Exhausted';
          statusLabelVi = 'Hết hạn mức tuần';
          break;
        case 'insufficient_prepaid_credits':
          statusCode = 'insufficient_prepaid_credits';
          statusLabelEn = 'API Credit Insufficient';
          statusLabelVi = 'Thiếu tín dụng API';
          break;
        case 'monthly_spending_cap_reached':
          statusCode = 'monthly_spending_cap_reached';
          statusLabelEn = 'Monthly Spending Cap Reached';
          statusLabelVi = 'Chạm trần chi tháng';
          break;
        case 'rpm_limit_exceeded':
          statusCode = 'rpm_limit_exceeded';
          statusLabelEn = 'RPM Limit Reached';
          statusLabelVi = 'Chạm giới hạn RPM';
          break;
        case 'tpm_limit_exceeded':
          statusCode = 'tpm_limit_exceeded';
          statusLabelEn = 'TPM Limit Reached';
          statusLabelVi = 'Chạm giới hạn TPM';
          break;
        case 'rpd_limit_exceeded':
          statusCode = 'rpd_limit_exceeded';
          statusLabelEn = 'Daily RPD Exhausted';
          statusLabelVi = 'Hết hạn mức RPD ngày';
          break;
        case 'provider_overloaded':
          statusCode = 'provider_overloaded';
          statusLabelEn = 'Provider Overloaded';
          statusLabelVi = 'Nhà cung cấp quá tải';
          break;
        case 'cooldown_active':
          statusCode = 'cooldown_active';
          statusLabelEn = 'Rate Limited (Cooldown)';
          statusLabelVi = 'Giới hạn tốc độ';
          break;
        case 'concurrency_limit_reached':
          statusCode = 'concurrency_limit_reached';
          statusLabelEn = 'Busy (Concurrency Full)';
          statusLabelVi = 'Đầy luồng chạy';
          break;
        case 'subscription_inactive':
          statusCode = 'subscription_inactive';
          statusLabelEn = 'Subscription Inactive';
          statusLabelVi = 'Gói chưa hoạt động';
          break;
        default:
          statusCode = 'account_disabled';
          statusLabelEn = 'Account Unavailable';
          statusLabelVi = 'Tài khoản tắt';
          break;
      }
    }

    const resetCandidates = [
      canonical.quota.sessionResetAt,
      canonical.quota.weeklyResetAt,
      canonical.restrictions.cooldownUntilMs,
      canonical.rateLimits?.rpdResetAtSimMs ?? null,
      canonical.rateLimits?.providerOverloadUntilSimMs ?? null,
      canonical.rateLimits?.retryAfterSimMs ?? null,
    ].filter((ts): ts is number => typeof ts === 'number' && ts > nowMs);
    const nextResetAt = resetCandidates.length > 0 ? Math.min(...resetCandidates) : null;
    if (!available && nextResetAt !== null) {
      earliestResetAt =
        earliestResetAt === null ? nextResetAt : Math.min(earliestResetAt, nextResetAt);
    }

    const routerRole: RouterAccountDiagnostic['routerRole'] =
      router.strategy === 'manual' && router.manualAccountId === acct.id
        ? 'manual_pin'
        : !available
        ? 'skipped'
        : acct.id === activeAccountId
        ? 'active'
        : 'standby';

    return {
      accountId: acct.id,
      displayName: acct.displayName,
      providerId: acct.providerId,
      priority: acct.priority ?? 99,
      routingEnabled,
      available,
      routerRole,
      statusCode,
      statusLabelEn,
      statusLabelVi,
      fiveHourRemaining: q?.fiveHour.quotaRemaining ?? canonical.quota.sessionRemainingTokens,
      fiveHourTotal: q?.fiveHour.quotaTotal ?? canonical.quota.sessionTotalTokens,
      weeklyRemaining: q?.weekly.quotaRemaining ?? canonical.quota.weeklyRemainingTokens,
      weeklyTotal: q?.weekly.quotaTotal ?? canonical.quota.weeklyTotalTokens,
      isPayg,
      prepaidCreditUsd: isPayg ? canonical.credit.prepaidCreditBalanceUsd ?? 0 : null,
      monthlyCapUsd: canonical.restrictions.monthlySpendingCapUsd,
      spentThisPeriodUsd: canonical.restrictions.spentThisPeriodUsd,
      nextResetAt,
    };
  });

  const eligibleAccountsCount = accounts.filter((a) => a.available).length;
  const lastSwitchRec = router.history.find((h) => h.accepted && h.fallbackTriggered && h.selectedAccountId);
  const lastSwitch = lastSwitchRec
    ? (() => {
        const fromName =
          lastSwitchRec.fallbackFromAccountName ??
          (lastSwitchRec.fallbackFromAccountId
            ? core.accounts[lastSwitchRec.fallbackFromAccountId]?.displayName
            : undefined) ??
          'Previous account';
        const toName =
          lastSwitchRec.selectedAccountName ??
          (lastSwitchRec.selectedAccountId
            ? core.accounts[lastSwitchRec.selectedAccountId]?.displayName
            : undefined) ??
          lastSwitchRec.selectedAccountId!;
        const reasonEn = formatRoutingRejectionReason(lastSwitchRec.fallbackReason, 'en');
        const reasonVi = formatRoutingRejectionReason(lastSwitchRec.fallbackReason, 'vi');
        return {
          timestamp: lastSwitchRec.timestamp,
          fromAccountId: lastSwitchRec.fallbackFromAccountId,
          fromAccountName: fromName,
          toAccountId: lastSwitchRec.selectedAccountId!,
          toAccountName: toName,
          reasonCode: lastSwitchRec.fallbackReason ?? 'quota_exhausted',
          summaryEn: `Router switched to ${toName} because ${fromName} ${reasonEn}.`,
          summaryVi: `Router đã tự động chuyển sang ${toName} vì ${fromName} ${reasonVi}.`,
        };
      })()
    : null;

  let status: RouterRuntimeStatus;
  if (!unlocked) {
    status = 'locked';
  } else if (!enabled) {
    status = 'disabled';
  } else if (router.strategy === 'manual') {
    status = 'manual_mode';
  } else if (accounts.length === 0) {
    status = 'waiting_eligible_account';
  } else if (eligibleAccountsCount === 0) {
    status = 'all_unavailable';
  } else {
    status = 'active';
  }

  return {
    status,
    unlocked,
    enabled,
    automatic,
    strategy: router.strategy,
    preferSameProviderFirst: router.preferSameProviderFirst !== false,
    activeAccountId,
    activeAccountName: activeAccountId ? core.accounts[activeAccountId]?.displayName ?? null : null,
    eligibleAccountsCount,
    totalAccountsCount: accounts.length,
    lastSwitch,
    accounts,
    recentHistory: router.history.slice(0, 20),
    earliestResetAt,
  };
}
