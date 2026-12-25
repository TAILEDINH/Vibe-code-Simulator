import { AIPlanId, AgentId } from '../../types/game';

export type TokenMeasurementMethod =
  | 'provider_reported'
  | 'model_tokenizer_exact'
  | 'estimated'
  | 'simulated';

export type RequestLifecycleStatus =
  | 'created'
  | 'validated'
  | 'reserved'
  | 'executing'
  | 'completed'
  | 'rejected'
  | 'failed'
  | 'cancelled'
  | 'timed_out';

export type RejectionReason =
  | 'account_not_found'
  | 'account_inactive'
  | 'subscription_inactive'
  | 'model_not_found'
  | 'model_unavailable'
  | 'model_not_permitted_for_account'
  | 'context_window_exceeded'
  | 'max_output_exceeded'
  | 'concurrency_limit_reached'
  | 'rpm_limit_exceeded'
  | 'tpm_limit_exceeded'
  | 'rpd_limit_exceeded'
  | 'provider_overloaded'
  | 'session_quota_exhausted'
  | 'weekly_quota_exhausted'
  | 'budget_limit_exceeded'
  | 'insufficient_prepaid_credits'
  | 'insufficient_wallet_for_overage'
  | 'duplicate_request_id'
  | 'pricing_unverified';

export type QuotaScope =
  | 'account'
  | 'subscription'
  | 'organization'
  | 'provider'
  | 'project'
  | 'player';

export type QuotaPoolStatus = 'inactive' | 'available' | 'low' | 'exhausted';

export type QuotaClockMode = 'simulated_game_clock';

export type SubscriptionTier =
  | 'free'
  | 'starter'
  | 'advanced'
  | 'professional'
  | 'premium'
  | 'enterprise';

export type PricingStatus = 'verified' | 'simulated_reference' | 'unknown';
export type BillingModel = 'fixed_subscription' | 'pay_as_you_go_api';

export type ProviderBillingModel =
  | 'subscription_quota'
  | 'prepaid_usage'
  | 'pay_as_you_go'
  | 'postpaid_invoice'
  | 'aggregator_credits';

export type RateLimitStrategy =
  | 'fixed_window'
  | 'rolling_window'
  | 'token_bucket'
  | 'concurrency'
  | 'provider_managed';

export type SubscriptionResetModel =
  | 'five_hour_rolling'
  | 'rolling_window'
  | 'daily_allowance'
  | 'weekly_allowance'
  | 'fair_use_tiered';

export interface UsageTierSpec {
  id: string;
  level: number;
  nameEn: string;
  nameVi: string;
  /** Cumulative qualifying deposits or API spend (USD) required to unlock this tier. */
  minQualifyingSpendUsd: number;
  /** Minimum account tenure in simulated days (0 if immediate). */
  minAccountAgeDays: number;
  /** Provider-approved monthly spend ceiling for this usage tier (null = unlimited). */
  tierMonthlySpendCeilingUsd: number | null;
  rpmLimit: number;
  tpmLimit: number;
  /** Separate input/output token-per-minute limits (used by token_bucket providers). */
  itpmLimit?: number;
  otpmLimit?: number;
  /** Requests per day (null = no explicit RPD cap). */
  rpdLimit: number | null;
  concurrencyLimit: number;
}

export interface ProviderBillingProfile {
  providerId: string;
  /** Fictional display name used in player-facing UI. */
  displayName: string;
  /** Billing model for this provider's API accounts. */
  apiBillingModel: Exclude<ProviderBillingModel, 'subscription_quota'>;
  /** Primary rate-limit & recovery mechanism for API accounts. */
  apiRateLimitStrategy: RateLimitStrategy;
  /** Subscription quota reset style when using this provider's monthly subscription plans. */
  subscriptionResetModel: SubscriptionResetModel;
  /** Session/short-window duration in hours for subscription plans (e.g. 5h vs 4h vs 24h). */
  subscriptionSessionWindowHours: number;
  /** Whether prompt-cached input tokens are excluded from ITPM/TPM rate-limit pressure. */
  cachedTokensExemptFromItpm: boolean;
  /** Whether API accounts qualify for usage tiers by deposits, cumulative spend, or both. */
  tierQualificationBasis: 'cumulative_deposits' | 'cumulative_spend' | 'spend_and_tenure' | 'fixed';
  /** Platform fee fraction charged on credit top-ups (e.g., 0.055 for 5.5% aggregator credit fee). */
  creditTopUpFeeRate: number;
  /** Minimum flat fee in USD when creditTopUpFeeRate > 0. */
  creditTopUpMinFeeUsd: number;
  /** Whether provider can experience transient shared-capacity overload (provider_overloaded). */
  supportsSharedCapacityOverload: boolean;
  /** Daily RPD reset hour in UTC (0 = 00:00 UTC, 8 = 00:00 PT / 08:00 UTC). */
  dailyResetUtcHour: number;
  /** Ordered usage tiers from lowest to highest for API accounts. */
  usageTiers: UsageTierSpec[];
  /** Concise player-facing summary (fictional branding only). */
  summaryEn: string;
  summaryVi: string;
  /** Official research reference URLs (docs only — never rendered in gameplay UI). */
  referenceUrls: string[];
  lastResearchedDate: string;
}

export interface AccountTokenBucketState {
  availableRequests: number;
  capacityRequests: number;
  refillRequestsPerMinute: number;
  availableInputTokens: number;
  capacityInputTokens: number;
  refillInputTokensPerMinute: number;
  availableOutputTokens: number;
  capacityOutputTokens: number;
  refillOutputTokensPerMinute: number;
  lastRefillSimMs: number;
}

export type AccountBillingTransactionType =
  | 'subscription_purchase'
  | 'subscription_renewal'
  | 'api_credit_topup'
  | 'api_usage_charge'
  | 'api_credit_overage'
  | 'provider_fee'
  | 'spending_cap_change'
  | 'refund';

export interface AccountBillingTransaction {
  id: string;
  timestampSimMs: number;
  type: AccountBillingTransactionType;
  accountId: string;
  providerId: string;
  requestId?: string | null;
  modelId?: string | null;
  amountUsd: number;
  balanceAfterUsd: number | null;
  noteEn: string;
  noteVi: string;
}

export type AccountStatus =
  | 'active'
  | 'inactive'
  | 'expired'
  | 'suspended'
  | 'rate_limited'
  | 'temporarily_unavailable'
  | 'requires_attention';

export interface PromptPayload {
  systemInstructions?: string;
  developerInstructions?: string;
  userPrompt: string;
  conversationHistory?: string[];
  agentConfig?: string;
  contextDocuments?: string[];
  retrievedKnowledge?: string[];
  toolDefinitions?: string[];
  toolResponses?: string[];
}

export interface TokenUsageBreakdown {
  /** Total input tokens sent to model (INCLUDES cachedInputTokens when cachedIsSubsetOfInput is true). */
  inputTokens: number;
  /** Output tokens generated by the model. */
  outputTokens: number;
  /** Cached input tokens (subset of inputTokens unless billing mode states otherwise). */
  cachedInputTokens: number;
  /** Cache-write tokens for prompt cache population where applicable. */
  cacheWriteTokens: number;
  /** Reasoning / thinking token metadata. */
  reasoningTokens: number;
  /** Whether reasoningTokens are already counted inside outputTokens. */
  reasoningIncludedInOutput: boolean;
  /** Separate tool usage metadata (NOT blindly summed into token totals). */
  toolCallCount: number;
  toolUsageTokensMetadata: number;
  /** Canonical total tokens (`inputTokens + outputTokens + (reasoningIncludedInOutput ? 0 : reasoningTokens)`). */
  totalTokens: number;
}

export interface ModelPricingSnapshot {
  pricingVersion: string;
  pricingStatus: PricingStatus;
  currency: 'USD';
  /** Price per 1,000,000 standard (uncached) input tokens. Null when unverified/unknown. */
  standardInputPerMillion: number | null;
  /** Price per 1,000,000 cached input tokens. */
  cachedInputPerMillion: number | null;
  /** Price per 1,000,000 cache-write tokens. */
  cacheWritePerMillion: number | null;
  /** Price per 1,000,000 output tokens. */
  outputPerMillion: number | null;
  /** Price per 1,000,000 separately billed reasoning tokens (0 or null if included in output). */
  reasoningPerMillion: number | null;
  /** Per-tool-call non-token flat charge in USD. */
  perToolCallCharge: number;
  /** True for standard providers where cached tokens are a subset of inputTokens. */
  cachedIsSubsetOfInput: boolean;
  /** True when reasoning tokens are billed on top of outputTokens rather than inside outputTokens. */
  billReasoningSeparately: boolean;
}

export interface CostBreakdown {
  pricingStatus: PricingStatus;
  pricingVersion: string;
  standardInputTokensBilled: number;
  cachedInputTokensBilled: number;
  cacheWriteTokensBilled: number;
  outputTokensBilled: number;
  reasoningTokensBilled: number;
  standardInputCost: number;
  cachedInputCost: number;
  cacheWriteCost: number;
  outputCost: number;
  reasoningCost: number;
  toolCost: number;
  /** Total cost in USD, or null if pricingStatus === 'unknown'. */
  totalCost: number | null;
}

export interface ProviderAccountingProfile {
  providerId: string;
  charsPerToken: number;
  reasoningBillingMode: 'included_in_output' | 'separate_tokens';
  /** Weight applied to cached input tokens against subscription quota pools (0..1). */
  cachedInputQuotaWeight: number;
  toolOverheadTokensPerTool: number;
  pricingReferenceUrl: string;
  lastReviewedDate: string;
}

export interface UsageRecord {
  requestId: string;
  timestamp: number;
  projectId: string | null;
  taskId?: string | null;
  stage?: string | null;
  departmentId: string | null;
  agentId: string | null;
  providerId: string;
  servingPlatformId: string;
  accountId: string;
  subscriptionInstanceId?: string | null;
  billingModel?: BillingModel;
  modelId: string;
  modelVersion: string;
  requestType: string;
  usage: TokenUsageBreakdown;
  toolDefinitionTokens?: number;
  multimodalUsage?: {
    imageCount?: number;
    audioSeconds?: number;
    estimatedTokens?: number;
  };
  rawProviderUsageMetadata?: Record<string, unknown>;
  costBreakdown: CostBreakdown;
  pricingSnapshot: ModelPricingSnapshot;
  cost: number | null;
  referenceApiCostUsd?: number | null;
  quotaDeduction?: number;
  quotaPoolIdsCharged: string[];
  durationMs: number;
  status: RequestLifecycleStatus;
  failureReason: RejectionReason | string | null;
  measurementMethod: TokenMeasurementMethod;
  pricingVersion: string;
  overrunDetected: boolean;
}

export interface FiveHourSessionPool {
  id: string;
  quotaPoolId: string;
  ownerSubscriptionId?: string | null;
  scope: QuotaScope;
  /** Authoritative cap in integer tokens. */
  limitTokens: number;
  /** Alias preserved for legacy callers; strictly synchronized to limitTokens. */
  maxTokens: number;
  usedTokens: number;
  reservedTokens: number;
  /** Strictly derived: Math.max(0, limitTokens - usedTokens - reservedTokens). */
  remainingTokens: number;
  /** Canonical normalized fields (Section 8). */
  quotaTotal?: number;
  quotaUsed?: number;
  quotaRemaining?: number;
  resetAt?: number | null;
  quotaWindowType?: 'five_hour';
  /** Strictly derived from pool state. */
  status: QuotaPoolStatus;
  /** Milliseconds (default 5 hours = 18,000,000 ms). Data-configurable. */
  windowDurationMs: number;
  /** Timestamp when first accepted request started the current window; null when inactive. */
  sessionStartedAt: number | null;
  /** Exact reset timestamp (sessionStartedAt + windowDurationMs); null when inactive. */
  sessionResetAt: number | null;
  /** Timestamp of the most recently processed reset boundary (prevents double resets). */
  lastResetProcessedAt?: number | null;
}

export interface WeeklyQuotaPool {
  id: string;
  quotaPoolId: string;
  ownerSubscriptionId?: string | null;
  scope: QuotaScope;
  /** Authoritative cap in integer tokens. */
  limitTokens: number;
  /** Alias preserved for legacy callers; strictly synchronized to limitTokens. */
  maxTokens: number;
  usedTokens: number;
  reservedTokens: number;
  /** Strictly derived: Math.max(0, limitTokens - usedTokens - reservedTokens). */
  remainingTokens: number;
  /** Canonical normalized fields (Section 8). */
  quotaTotal?: number;
  quotaUsed?: number;
  quotaRemaining?: number;
  resetAt?: number | null;
  quotaWindowType?: 'weekly';
  /** Strictly derived from pool state. */
  status: QuotaPoolStatus;
  /** Valid IANA timezone (GameClock uses 'UTC'). */
  timeZone: string;
  /** Local Monday 00:00:00.000 UTC epoch when current week started. */
  weekStartedAt: number;
  /** Next Monday 00:00:00.000 UTC epoch when weekly quota resets. */
  nextResetAt: number;
  /** Timestamp of the most recently processed weekly reset boundary. */
  lastResetProcessedAt?: number | null;
}

export interface RateLimitPolicy {
  rpmLimit: number;
  tpmLimit: number;
  maxConcurrency: number;
  windowMs: number;
}

export interface RateWindowEvent {
  timestamp: number;
  tokens: number;
  inputTokens?: number;
  outputTokens?: number;
  cachedInputTokens?: number;
}

export interface SpendingBudgetPolicy {
  /** Max allowed cumulative spending in USD within the budget period; null = unlimited. */
  monthlyBudgetUsd: number | null;
  spentThisPeriodUsd: number;
  billingModel?: BillingModel;
  /** Prepaid USD credit balance for usage-based API PAYG accounts. */
  prepaidCreditBalanceUsd?: number;
  totalPrepaidDepositedUsd?: number;
  totalApiSpendUsd?: number;
  /** When true, usage beyond purchased credits is billed directly to the player's wallet. */
  creditOveragesEnabled?: boolean;
  /** Cumulative wallet overage USD billed beyond purchased credits. */
  totalOverageSpendUsd?: number;
  autoRechargeEnabled?: boolean;
  autoRechargeThresholdUsd?: number;
  autoRechargeAmountUsd?: number;
}

export interface ModelCapabilities {
  speed: number; // 1..100
  coding: number; // 1..100
  reasoning: number; // 1..100
  writing: number; // 1..100
  research: number; // 1..100
  vision: boolean;
  audio: boolean;
  toolCalling: boolean;
  structuredOutput: boolean;
}

export type ModelLifecycleStatus = 'active' | 'preview' | 'deprecated' | 'unavailable';

export type ModelCatalogLifecycleState = 'active' | 'deprecated' | 'archived';

export interface ModelReplacementComparison {
  oldModelId: string;
  successorModelId: string;
  codingDelta: number;
  reasoningDelta: number;
  speedDelta: number;
  contextWindowDelta: number;
  inputPriceDeltaPer1M: number | null;
  outputPriceDeltaPer1M: number | null;
  blendedPriceRatio: number | null;
  reasonEn: string;
  reasonVi: string;
}

export interface ModelLifecycleRecord {
  modelId: string;
  state: ModelCatalogLifecycleState;
  releaseDay: number | null;
  deprecatedAtDay: number | null;
  archivedAtDay: number | null;
  restoredAtDay: number | null;
  archivalReasonEn?: string;
  archivalReasonVi?: string;
  recommendedSuccessorId: string | null;
  replacementComparison?: ModelReplacementComparison | null;
  retirementPromptDismissed?: boolean;
}

export interface ModelRetirementNotification {
  id: string;
  oldModelId: string;
  successorModelId: string;
  createdAtDay: number;
  comparison: ModelReplacementComparison;
  status: 'pending' | 'archived' | 'kept';
}

export interface CoreModelSpec {
  id: string;
  /** Model creator/developer ID (e.g. 'openai', 'anthropic', 'google', 'deepseek'). */
  originId: string;
  developerId?: string;
  servingPlatformId: string;
  supportedServingPlatforms?: string[];
  supportedEndpoints?: Array<'chat' | 'responses' | 'messages' | 'embeddings' | 'tools'>;
  family: string;
  officialName: string;
  /** Player-facing fictional technical slug (e.g. 'aethermind/helix-5'). */
  displaySlug?: string;
  apiIdentifier: string;
  version: string;
  lifecycleStatus?: ModelLifecycleStatus;
  /** Player-managed catalog lifecycle state (orthogonal to provider `available` status). */
  catalogLifecycle?: ModelCatalogLifecycleState;
  recommendedSuccessorId?: string | null;
  releaseDay?: number | null;
  archivedAtDay?: number | null;
  restoredAtDay?: number | null;
  archivalReasonEn?: string;
  archivalReasonVi?: string;
  contextWindow: number;
  maxOutputTokens: number;
  available: boolean;
  pricing: ModelPricingSnapshot;
  agentAlias?: AgentId;
  rpmLimit: number;
  tpmLimit: number;
  capabilities?: ModelCapabilities;
  lastVerifiedDate?: string;
  sourceReference?: string;
}

export interface AiAccountState {
  id: string;
  providerId: string;
  servingPlatformId: string;
  displayName: string;
  planId: AIPlanId;
  planKey?: string;
  subscriptionInstanceId?: string | null;
  status: AccountStatus;
  subscriptionActive: boolean;
  routingEnabled?: boolean;
  priority?: number;
  purchaseCost?: number;
  weeklyRecurringCost?: number;
  monthlyRecurringCost?: number;
  sharedPoolGroupId?: string | null;
  cooldownUntilMs?: number | null;
  failureCount?: number;
  assignedTargets?: {
    projectIds: string[];
    agentIds: string[];
    taskCategories: string[];
  };
  createdAt?: number;
  removedAt?: number | null;
  sessionPoolId: string;
  weeklyPoolId: string;
  allowedModelIds: string[];
  maxConcurrency: number;
  activeConcurrency: number;
  budget: SpendingBudgetPolicy;
  /** Last simulation epoch (ms) when account billing/quota state was reconciled & verified. */
  lastVerifiedAtSimMs?: number | null;
  /** Provider-specific canonical billing model (separates subscriptions from prepaid/paygo/aggregator APIs). */
  providerBillingModel?: ProviderBillingModel;
  /** Provider-specific rate limit & recovery strategy. */
  rateLimitStrategy?: RateLimitStrategy;
  /** Active usage tier metadata (progresses via qualifying deposits/spend). */
  usageTierId?: string;
  usageTierLevel?: number;
  cumulativeQualifyingSpendUsd?: number;
  /** Continuous token-bucket state for token_bucket providers (anchored strictly on simEpochMs). */
  tokenBucket?: AccountTokenBucketState | null;
  /** Daily request counter for RPD enforcement (keyed by daily UTC reset window). */
  dailyRequestCount?: number;
  dailyRequestWindowKey?: string;
  dailyRequestResetAtSimMs?: number | null;
  /** Optional explicit RPD override (otherwise derived from usage tier). */
  rpdLimitOverride?: number | null;
  /** Transient shared-capacity overload window end timestamp on simEpochMs. */
  providerOverloadUntilSimMs?: number | null;
  /** Per-account itemized billing transaction log (capped to recent 120 entries). */
  billingTransactions?: AccountBillingTransaction[];
}

export type ApiCreditStatus =
  | 'verified_available'
  | 'low'
  | 'exhausted'
  | 'not_applicable'
  | 'unverified';

export type AccountBlockingReason =
  | 'account_not_found'
  | 'account_removed'
  | 'account_disabled'
  | 'subscription_inactive'
  | 'insufficient_prepaid_credits'
  | 'insufficient_wallet_for_overage'
  | 'monthly_spending_cap_reached'
  | 'session_quota_exhausted'
  | 'weekly_quota_exhausted'
  | 'rpm_limit_exceeded'
  | 'tpm_limit_exceeded'
  | 'rpd_limit_exceeded'
  | 'provider_overloaded'
  | 'model_unavailable'
  | 'concurrency_limit_reached'
  | 'cooldown_active';

/**
 * Single authoritative account eligibility & billing snapshot consumed by preflight,
 * diagnostics, paused-project reconciliation, and all UI surfaces.
 * Explicitly separates: (A) Plan/Usage Quota, (B) API Billing Credit,
 * (C) Active Usage Reservations, and (D) Billing Restrictions.
 */
export interface AccountCanonicalStatus {
  accountId: string;
  providerId: string;
  displayName: string;
  planId: string;
  subscriptionInstanceId: string | null;
  verifiedAtSimMs: number;
  lastVerifiedAtSimMs: number | null;
  accountScopeLabel: string;

  /** A. Plan / Usage Quota */
  quota: {
    sessionPoolId: string | null;
    sessionTotalTokens: number;
    sessionUsedTokens: number;
    sessionReservedTokens: number;
    sessionRemainingTokens: number;
    sessionUtilizationPct: number;
    sessionResetAt: number | null;
    sessionActive: boolean;
    weeklyPoolId: string | null;
    weeklyTotalTokens: number;
    weeklyUsedTokens: number;
    weeklyReservedTokens: number;
    weeklyRemainingTokens: number;
    weeklyUtilizationPct: number;
    weeklyResetAt: number | null;
    quotaHealthy: boolean;
  };

  /** B. API Billing Credit */
  credit: {
    billingModel: BillingModel;
    isPaygApi: boolean;
    currency: 'USD';
    prepaidCreditBalanceUsd: number | null;
    availablePrepaidAfterReservationsUsd: number | null;
    creditStatus: ApiCreditStatus;
    creditOveragesEnabled: boolean;
    overageActive: boolean;
    autoRechargeEnabled: boolean;
    autoRechargeThresholdUsd: number;
    autoRechargeAmountUsd: number;
  };

  /** C. Active Usage Reservations */
  reservations: {
    activeReservationCount: number;
    orphanedReservationCount: number;
    reservedSessionTokens: number;
    reservedWeeklyTokens: number;
    reservedCostUsd: number;
    activeConcurrency: number;
    maxConcurrency: number;
  };

  /** D. Billing & Account Restrictions */
  restrictions: {
    accountStatus: AccountStatus;
    subscriptionStatus: SubscriptionStatus | 'missing';
    billingEnabled: boolean;
    routingEnabled: boolean;
    monthlySpendingCapUsd: number | null;
    spentThisPeriodUsd: number;
    projectedSpendWithReservationsUsd: number;
    remainingMonthlyCapUsd: number | null;
    spendingCapReached: boolean;
    cooldownUntilMs: number | null;
    cooldownActive: boolean;
  };

  /** E. Provider-Specific Billing Profile, Usage Tier & Live Rate-Limit State */
  billingProfile?: {
    providerBillingModel: ProviderBillingModel;
    rateLimitStrategy: RateLimitStrategy;
    usesSubscriptionQuotaPools: boolean;
    subscriptionResetModel: SubscriptionResetModel | null;
    subscriptionSessionWindowHours: number | null;
    usageTierId: string;
    usageTierLevel: number;
    usageTierNameEn: string;
    usageTierNameVi: string;
    cumulativeQualifyingSpendUsd: number;
    nextTierNameEn: string | null;
    nextTierNameVi: string | null;
    nextTierSpendNeededUsd: number | null;
    tierMonthlySpendCeilingUsd: number | null;
    creditTopUpFeeRate: number;
  };
  rateLimits?: {
    strategy: RateLimitStrategy;
    rpmUsed: number;
    rpmLimit: number;
    tpmUsed: number;
    tpmLimit: number;
    itpmRemaining: number | null;
    itpmLimit: number | null;
    otpmRemaining: number | null;
    otpmLimit: number | null;
    rpdUsed: number;
    rpdLimit: number | null;
    rpdResetAtSimMs: number | null;
    providerOverloadUntilSimMs: number | null;
    retryAfterSimMs: number | null;
  };

  /** Canonical Eligibility Verdict */
  eligible: boolean;
  blockingReason: AccountBlockingReason | null;
  allBlockingReasons: AccountBlockingReason[];
  severity: 'healthy' | 'warning' | 'blocked';
  statusBadgeEn: string;
  statusBadgeVi: string;
  summaryEn: string;
  summaryVi: string;
  actionHintEn: string | null;
  actionHintVi: string | null;
}

export interface ReservationRecord {
  reservationId: string;
  requestId: string;
  createdAt: number;
  accountId: string;
  sessionPoolId: string;
  weeklyPoolId: string;
  modelId: string;
  reservedSessionTokens: number;
  reservedWeeklyTokens: number;
  reservedInputTokens?: number;
  reservedOutputTokens?: number;
  estimatedCostUsd: number;
  status: RequestLifecycleStatus;
}

export type RoutingStrategy =
  | 'manual'
  | 'priority'
  | 'quota_aware'
  | 'round_robin'
  | 'cost_aware'
  | 'task_based'
  | 'same_provider_first'
  | 'fallback';

export type TaskCategory =
  | 'coding'
  | 'reasoning'
  | 'research'
  | 'writing'
  | 'marketing'
  | 'review'
  | 'vision'
  | 'fast_utility'
  | 'general';

export interface RoutingCandidateAudit {
  accountId: string;
  modelId: string;
  eligible: boolean;
  rejectionReason: RejectionReason | 'routing_disabled' | 'cooldown_active' | 'missing_vision' | null;
  weeklyRemainingTokens: number;
  sessionRemainingTokens: number;
  estimatedCostUsd: number | null;
}

export interface RoutingDecisionRecord {
  decisionId: string;
  timestamp: number;
  requestId: string;
  requestedModelOrAlias: string;
  taskCategory: TaskCategory;
  strategyUsed: RoutingStrategy;
  selectedAccountId: string | null;
  selectedModelId: string | null;
  fallbackTriggered: boolean;
  fallbackFromAccountId: string | null;
  fallbackFromAccountName?: string | null;
  fallbackReason?:
    | RejectionReason
    | 'routing_disabled'
    | 'cooldown_active'
    | 'missing_vision'
    | null;
  selectedAccountName?: string | null;
  selectedModelName?: string | null;
  projectId?: string | null;
  checkedAccountsCount?: number;
  accepted: boolean;
  explanation: string;
  candidates: RoutingCandidateAudit[];
}

export type RouterRuntimeStatus =
  | 'active'
  | 'waiting_eligible_account'
  | 'all_unavailable'
  | 'manual_mode'
  | 'disabled'
  | 'locked';

export type RouterAccountRole = 'active' | 'standby' | 'skipped' | 'manual_pin';

export interface RouterAccountDiagnostic {
  accountId: string;
  displayName: string;
  providerId: string;
  priority: number;
  routingEnabled: boolean;
  available: boolean;
  routerRole: RouterAccountRole;
  statusCode:
    | 'available'
    | 'session_quota_exhausted'
    | 'weekly_quota_exhausted'
    | 'insufficient_prepaid_credits'
    | 'monthly_spending_cap_reached'
    | 'rpm_limit_exceeded'
    | 'tpm_limit_exceeded'
    | 'rpd_limit_exceeded'
    | 'provider_overloaded'
    | 'cooldown_active'
    | 'concurrency_limit_reached'
    | 'subscription_inactive'
    | 'account_disabled'
    | 'routing_disabled';
  statusLabelEn: string;
  statusLabelVi: string;
  fiveHourRemaining: number;
  fiveHourTotal: number;
  weeklyRemaining: number;
  weeklyTotal: number;
  isPayg: boolean;
  prepaidCreditUsd: number | null;
  monthlyCapUsd: number | null;
  spentThisPeriodUsd: number;
  nextResetAt: number | null;
}

export interface RouterDiagnosticsSnapshot {
  status: RouterRuntimeStatus;
  unlocked: boolean;
  enabled: boolean;
  automatic: boolean;
  strategy: RoutingStrategy;
  preferSameProviderFirst: boolean;
  activeAccountId: string | null;
  activeAccountName: string | null;
  eligibleAccountsCount: number;
  totalAccountsCount: number;
  lastSwitch: {
    timestamp: number;
    fromAccountId: string | null;
    fromAccountName: string;
    toAccountId: string;
    toAccountName: string;
    reasonCode: string;
    summaryEn: string;
    summaryVi: string;
  } | null;
  accounts: RouterAccountDiagnostic[];
  recentHistory: RoutingDecisionRecord[];
  earliestResetAt: number | null;
}

export interface RouterState {
  /** Router is a late-game automation upgrade; Manual multi-account works before unlocking. */
  unlocked?: boolean;
  enabled?: boolean;
  preferSameProviderFirst?: boolean;
  fallbackOrder?: string[];
  strategy: RoutingStrategy;
  manualAccountId: string | null;
  manualModelId: string | null;
  roundRobinCursor: number;
  aliases: Record<string, string[]>;
  history: RoutingDecisionRecord[];
  nextDecisionSeq: number;
}

export interface AccountSlotsState {
  currentCapacity: number;
  upgradeTier: number;
}

export interface SubscriptionEntitlements {
  allowedModelIds: string[];
  fiveHourTokenAllowance: number;
  weeklyTokenAllowance: number;
  rpmLimit: number;
  tpmLimit: number;
  maxContextRestriction: number | null;
  maxOutputRestriction: number | null;
  concurrencyLimit: number;
  spendingAllowanceUsd: number | null;
}

export interface SubscriptionPlanChangeRecord {
  timestamp: number;
  fromPlanId: string | null;
  toPlanId: string;
  note: string;
}

export type SubscriptionStatus =
  | 'active'
  | 'expired'
  | 'renewal_required'
  | 'paused'
  | 'cancelled';

export interface SubscriptionPaymentRecord {
  id: string;
  timestamp: number;
  amount: number;
  status: 'paid' | 'failed';
  note: string;
}

export interface SubscriptionRenewalRecord {
  timestamp: number;
  periodStart: number;
  periodEnd: number;
  amount: number;
  outcome: 'initial' | 'renewed' | 'expired_auto_renew_off' | 'payment_failed';
}

/**
 * Authoritative purchased plan attached to one provider account slot.
 * Operates on a recurring monthly subscription billing period, completely separate from 5h Model quota resets.
 */
export interface SubscriptionInstance {
  id: string;
  subscriptionId?: string;
  providerId: string;
  accountSlotId: string;
  accountId: string;
  planId: string;
  monthlyPrice?: number;
  billingPeriod?: 'monthly';
  startedAt?: number;
  currentPeriodStart?: number;
  currentPeriodEnd?: number;
  nextBillingAt?: number;
  autoRenewEnabled?: boolean;
  subscriptionStatus?: SubscriptionStatus;
  purchasedAtMs: number;
  activatedAtMs: number;
  nextRenewalAtMs: number;
  status: SubscriptionStatus;
  selectedModelId: string | null;
  entitlements: SubscriptionEntitlements;
  sessionPoolId: string;
  weeklyPoolId: string;
  sharedPoolOwnerSubscriptionId?: string | null;
  health: 'healthy' | 'degraded' | 'rate_limited' | 'exhausted';
  planHistory: SubscriptionPlanChangeRecord[];
  paymentHistory?: SubscriptionPaymentRecord[];
  renewalHistory?: SubscriptionRenewalRecord[];
}

export interface ActiveTokenStream {
  streamId: string;
  reservationId: string;
  requestId: string;
  projectId: string;
  taskId: string;
  agentId: string;
  stage: string;
  turnIndex: number;
  turnsTotal: number;
  accountId: string;
  providerId: string;
  subscriptionInstanceId: string | null;
  modelId: string;
  sessionPoolId: string;
  weeklyPoolId: string;
  billingModel: BillingModel;
  plannedUsage: TokenUsageBreakdown;
  plannedTurnCostUsd: number;
  consumedInTurn: number;
  consumedInputInTurn: number;
  consumedOutputInTurn: number;
  consumedCachedInTurn: number;
  consumedReasoningInTurn: number;
  consumedCostInTurn: number;
  creditUsedInTurn?: number;
  overageCostInTurn?: number;
  reservedInTurn: number;
  completedTurns: number;
  completedRequestIds: string[];
  completedTokens: number;
  completedCostUsd: number;
  lastUpdatedSimMs: number;
  interruptedReason?: RejectionReason | null;
}

export interface StreamTurnAccumulator {
  turnsDone: number;
  requestIds: string[];
  tokens: number;
  costUsd: number;
  lastAccountId: string | null;
  lastModelId: string | null;
}

export interface AiCoreState {
  timeZone: string;
  /** GameClock is the sole authoritative simulation clock. */
  quotaClockMode?: QuotaClockMode;
  accountSlots?: AccountSlotsState;
  subscriptions?: Record<string, SubscriptionInstance>;
  accounts: Record<string, AiAccountState>;
  sessionPools: Record<string, FiveHourSessionPool>;
  weeklyPools: Record<string, WeeklyQuotaPool>;
  models: Record<string, CoreModelSpec>;
  modelLifecycle?: Record<string, ModelLifecycleRecord>;
  retirementNotifications?: ModelRetirementNotification[];
  rateEvents: Record<string, RateWindowEvent[]>;
  activeReservations: Record<string, ReservationRecord>;
  activeStreams?: Record<string, ActiveTokenStream>;
  streamAccumulators?: Record<string, StreamTurnAccumulator>;
  router?: RouterState;
  ledger: UsageRecord[];
  recordedRequestIds: string[];
  nextRequestSeq: number;
}

export interface AiRequestInput {
  requestId?: string;
  accountId: string;
  modelId: string;
  requestType: string;
  projectId?: string | null;
  taskId?: string | null;
  stage?: string | null;
  departmentId?: string | null;
  agentId?: string | null;
  payload: PromptPayload;
  desiredOutputTokens: number;
  cachedFraction?: number;
  cacheWriteTokens?: number;
  reasoningTokens?: number;
  toolCallCount?: number;
  toolUsageTokensMetadata?: number;
  multimodalUsage?: {
    imageCount?: number;
    audioSeconds?: number;
    estimatedTokens?: number;
  };
  durationMs?: number;
  scheduledSpanSimMinutes?: number;
  measurementMethod?: TokenMeasurementMethod;
  /** Require verified/known pricing to run (default false allows simulated unknown audit). */
  rejectIfPricingUnknown?: boolean;
}

export interface AiRequestResult {
  accepted: boolean;
  core: AiCoreState;
  record: UsageRecord | null;
  rejectionReason: RejectionReason | null;
}
