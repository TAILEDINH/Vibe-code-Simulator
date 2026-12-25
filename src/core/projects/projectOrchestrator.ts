import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import {
  getEffectiveProjectComplexity,
  isDemoCategoryAllowed,
  isDemoEdition,
  isDemoProviderAllowed,
} from '../demo';
import { BALANCE, ProjectComplexityTier } from '../../config/balance';
import {
  RETIRED_LEGACY_MODEL_IDS,
  abortActiveStream,
  advanceStreamTurnConsumption,
  clearStreamAccumulator,
  diagnoseSubscriptionQuota,
  estimateRequestTokens,
  finishStreamTurn,
  formatRoutingRejectionReason,
  getAccountCanonicalStatus,
  getAccountQuotaStatus,
  getDailyRateWindowBounds,
  getModelDisplayName,
  getPlanDisplayName,
  getProviderDisplayName,
  getSelectableModelsForSubscription,
  isRouterAutomatic,
  isUsageBasedApiAccount,
  reconcileAllPools,
  refreshAndReconcileAccountState,
  reserveRouteForStream,
  selectAndExecuteRoute,
} from '../ai';
import type {
  AccountBlockingReason,
  AiCoreState,
  CoreModelSpec,
  RoutingCandidateAudit,
  RoutingDecisionRecord,
  TaskCategory,
} from '../ai/types';
import { scheduleActivity } from '../clock';
import type { GameClockState, ScheduledActivity } from '../clock';
import type { UpgradeImprovementCategory } from '../products/userReviews';
import {
  type ProductStrategyConfig,
  computeFeatureWorkloadMultipliers,
} from '../products/productStrategy';
import { SkillId, SkillState } from '../../types/game';
import { STUDIO_IDEA_CATALOG, StudioIdeaCategory } from './ideaCatalog';
import {
  AcademyEfficiencyInput,
  DefectCategory,
  FeatureSpecification,
  ProjectContextState,
  ProjectDefect,
  buildContextAwareProjectRequest,
  buildFeatureSpecifications,
  computePreflightTokenRanges,
  createInitialProjectContextState,
  resolveComplexityTier,
} from './tokenEconomy';
import type { StructuredValidationIssue } from '../errors';
import {
  type PlayerAcademyState,
  type ProjectQualityBreakdown,
  evaluateGateOptionCompetency,
  evaluateGroundedProjectQuality,
} from '../academy';

export type ProjectAutonomyMode = 'manual' | 'balanced' | 'autonomous';

export type StudioProjectState =
  | 'draft'
  | 'planning'
  | 'requirements_review'
  | 'research'
  | 'design'
  | 'design_approval'
  | 'architecture'
  | 'architecture_review'
  | 'implementation'
  | 'milestone_review'
  | 'qa'
  | 'qa_review'
  | 'packaging'
  | 'final_review'
  | 'revising'
  | 'waiting_for_resources'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ProjectAgentRole =
  | 'planner'
  | 'researcher'
  | 'designer'
  | 'architect'
  | 'coder'
  | 'qa'
  | 'reviewer';

export type HumanGateType =
  | 'requirements_review'
  | 'design_approval'
  | 'architecture_review'
  | 'milestone_review'
  | 'qa_review'
  | 'final_review';

export interface HumanGateOption {
  id: string;
  label: string;
  labelEn?: string;
  labelVi?: string;
  impactSummary: string;
  impactSummaryEn?: string;
  impactSummaryVi?: string;
}

export interface HumanGateContext {
  gateType: HumanGateType;
  title: string;
  titleEn?: string;
  titleVi?: string;
  summary: string;
  summaryEn?: string;
  summaryVi?: string;
  options: HumanGateOption[];
  proposedFeatures?: string[];
  defectCount?: number;
  currentQualityScore?: number;
}

export function getLocalizedHumanGate(
  gate: HumanGateContext,
  locale: Locale
): HumanGateContext {
  const isVi = isVietnameseLocale(locale);
  return {
    ...gate,
    title: isVi ? gate.titleVi ?? gate.title : gate.titleEn ?? gate.title,
    summary: isVi ? gate.summaryVi ?? gate.summary : gate.summaryEn ?? gate.summary,
    options: gate.options.map((opt) => ({
      ...opt,
      label: isVi ? opt.labelVi ?? opt.label : opt.labelEn ?? opt.label,
      impactSummary: isVi
        ? opt.impactSummaryVi ?? opt.impactSummary
        : opt.impactSummaryEn ?? opt.impactSummary,
    })),
  };
}

export interface ProjectTimelineEntry {
  id: string;
  stage: StudioProjectState;
  taskName: string;
  agentRole: ProjectAgentRole;
  subAgentName?: string;
  modelId: string;
  accountId: string;
  subscriptionInstanceId: string | null;
  quotaPoolIdsCharged: string[];
  startedAtSimMs: number;
  completedAtSimMs: number;
  tokensUsed: number;
  costUsd: number;
  status: 'completed' | 'failed';
  resultSummary: string;
  error?: string;
}

export type ProjectWaitingReason =
  | 'quota_reset'
  | 'manual_account_selection'
  | 'human_approval'
  | 'agent_availability'
  | 'concurrency_availability'
  | 'player_decision'
  | 'failed_prerequisite';

export type ProjectMonetizationChoice =
  | 'none'
  | 'advertising'
  | 'subscription'
  | 'one_time'
  | 'saas'
  | 'b2b_service';

export interface ProjectSetupConfig {
  ideaId: string;
  title: string;
  category: StudioIdeaCategory;
  vision: string;
  targetAudience: string;
  mainProblem: string;
  coreFeatures: string[];
  visualDirection: string;
  priority: 'speed' | 'balanced' | 'quality';
  scope: 'mvp' | 'standard' | 'ambitious';
  complexityTier?: ProjectComplexityTier;
  monetizationModel?: ProjectMonetizationChoice;
  qualityTarget: number;
  deadlineDays: number;
  /** Optional explicit Development Project Budget cap/allocation (0 = governed by account credit/quota). */
  budgetUsd: number;
  /** Optional explicit mandatory development funding requirement (separate from token estimates). */
  requiredDevelopmentBudgetUsd?: number;
  providerId: string;
  accountId: string;
  subscriptionInstanceId: string;
  mainModelId: string;
  fallbackModelId?: string | null;
  useRouterPolicy: boolean;
  /** Optional explicit per-project manual lock that opts out of automatic Router failover. */
  manualAccountOverride?: boolean;
  autonomyMode: ProjectAutonomyMode;
  teamRoles: ProjectAgentRole[];
  skills?: Record<SkillId, SkillState>;
  academy?: AcademyEfficiencyInput;
  academyState?: PlayerAcademyState;
  previousQualityScore?: number;
  targetProductId?: string | null;
  upgradeMeta?: Partial<ProjectUpgradeMeta> & {
    parentProductId: string;
    improvementCategories: UpgradeImprovementCategory[];
    improvementDescription: string;
  };
  contextFocusMode?: 'focused' | 'auto' | 'bloated';
  productStrategy?: ProductStrategyConfig;
  researchReportId?: string | null;
  targetMarketId?: string | null;
  targetIndustryId?: string | null;
  targetRegionId?: string | null;
  targetSegmentId?: string | null;
}

export interface ProjectUpgradeMeta {
  parentProductId: string;
  sourceProjectId: string;
  parentVersionId: string;
  parentVersionNumber: string;
  targetVersionNumber: string;
  changeRequestId: string;
  improvementCategories: UpgradeImprovementCategory[];
  improvementDescription: string;
  acceptanceCriteria: string[];
  existingFilesSnapshot: string[];
  workflowStages: StudioProjectState[];
}

export interface ProviderAssignmentSnapshot {
  providerId: string;
  providerName: string;
  accountId: string;
  accountDisplayName: string;
  subscriptionInstanceId: string;
  planId?: string;
  planName?: string;
  modelId: string;
  modelName?: string;
  assignedAtSimMs: number;
  status: 'active' | 'migrated' | 'detached_deleted' | 'unavailable';
}

export interface InterruptedProjectTask {
  stage: StudioProjectState;
  taskName: string;
  agentRole: ProjectAgentRole;
  durationSimMinutes: number;
  remainingTurns?: number;
  subtaskRemainingTurns?: Record<string, number>;
  isRevision?: boolean;
  fixDefects?: boolean;
  isRefactor?: boolean;
  isRetest?: boolean;
  interruptedAtSimMs: number;
  reason: string;
}

export interface ProjectPauseInfo {
  reason:
    | 'quota_exhausted'
    | 'monthly_quota_exhausted'
    | 'insufficient_remaining_quota'
    | 'context_window_exceeded'
    | 'model_unavailable'
    | 'account_unavailable'
    | 'account_removed'
    | 'provider_reassignment_required'
    | 'rate_limited'
    | 'subscription_inactive'
    | 'account_inactive'
    | 'concurrency_limit'
    | 'budget_exhausted'
    | 'model_incompatible';
  errorCode?: string;
  message: string;
  providerId: string;
  accountId: string;
  subscriptionInstanceId: string;
  modelId: string;
  quotaUsed: number;
  quotaTotal: number;
  quotaRemaining: number;
  requiredTokens?: number;
  availableTokens?: number;
  resetAt: number | null;
  quotaWindowType: 'five_hour' | 'weekly';
  pausedAtSimMs: number;
  checkpointStage: StudioProjectState;
  checkpointTaskName: string;
  checkpointAgentRole: ProjectAgentRole;
  checkpointSubKey?: string;
  checkpointSubAgentName?: string;
  checkpointDurationSimMinutes: number;
  checkpointRemainingTurns?: number;
  checkpointSubtaskRemainingTurns?: Record<string, number>;
  checkpointIsRevision?: boolean;
  checkpointFixDefects?: boolean;
  checkpointIsRefactor?: boolean;
  checkpointIsRetest?: boolean;
  waitingForReset: boolean;
  /** Number of eligible accounts inspected by Router before pausing (when Router is active). */
  routerCheckedAccountsCount?: number;
  /** Human-readable per-account unavailability summaries inspected by Router. */
  routerAccountSummaries?: string[];
}

export interface RouterSwitchEvent {
  projectId: string;
  projectTitle: string;
  fromAccountId: string;
  fromAccountName: string;
  toAccountId: string;
  toAccountName: string;
  fromModelId: string;
  toModelId: string;
  reasonCode: string;
  messageEn: string;
  messageVi: string;
  timestamp: number;
}

/**
 * Authoritative project-level Router check:
 * Once Router is purchased, unlocked, enabled, and automatic, ALL projects use Router
 * automatically unless the player explicitly sets `manualAccountOverride: true` on that project.
 */
export function isProjectRouterAutomatic(
  core: AiCoreState,
  project?: Pick<StudioProject, 'manualAccountOverride'> | null
): boolean {
  if (isDemoEdition()) return false;
  if (!isRouterAutomatic(core)) return false;
  if (project?.manualAccountOverride) return false;
  return true;
}

function buildRouterSwitchEvent(params: {
  core: AiCoreState;
  project: Pick<StudioProject, 'id' | 'title'>;
  fromAccountId: string;
  toAccountId: string;
  fromModelId: string;
  toModelId: string;
  reasonCode: string;
  timestamp: number;
}): RouterSwitchEvent {
  const fromName =
    params.core.accounts[params.fromAccountId]?.displayName ??
    params.fromAccountId ??
    'Previous account';
  const toName =
    params.core.accounts[params.toAccountId]?.displayName ??
    params.toAccountId ??
    'Selected account';
  const whyEn = formatRoutingRejectionReason(params.reasonCode, 'en');
  const whyVi = formatRoutingRejectionReason(params.reasonCode, 'vi');
  const messageEn =
    params.fromAccountId === params.toAccountId && params.fromModelId !== params.toModelId
      ? `Router switched "${params.project.title}" to ${getModelDisplayName(params.toModelId, params.core.models)} on ${toName} because ${getModelDisplayName(params.fromModelId, params.core.models)} ${whyEn}.`
      : `Router switched "${params.project.title}" to ${toName} because ${fromName} ${whyEn}.`;
  const messageVi =
    params.fromAccountId === params.toAccountId && params.fromModelId !== params.toModelId
      ? `Router đã chuyển "${params.project.title}" sang model ${getModelDisplayName(params.toModelId, params.core.models)} trên ${toName} vì ${getModelDisplayName(params.fromModelId, params.core.models)} ${whyVi}.`
      : `Router đã tự động chuyển "${params.project.title}" sang ${toName} vì ${fromName} ${whyVi}.`;
  return {
    projectId: params.project.id,
    projectTitle: params.project.title,
    fromAccountId: params.fromAccountId,
    fromAccountName: fromName,
    toAccountId: params.toAccountId,
    toAccountName: toName,
    fromModelId: params.fromModelId,
    toModelId: params.toModelId,
    reasonCode: params.reasonCode,
    messageEn,
    messageVi,
    timestamp: params.timestamp,
  };
}

function computeEarliestPoolResetMs(
  core: AiCoreState,
  accountIds: string[],
  quotaNowMs: number,
  fallbackResetAt: number | null
): number | null {
  let earliest: number | null =
    fallbackResetAt && fallbackResetAt > quotaNowMs ? fallbackResetAt : null;
  for (const acctId of accountIds) {
    const acct = core.accounts[acctId];
    if (!acct || acct.removedAt) continue;
    if (acct.cooldownUntilMs && acct.cooldownUntilMs > quotaNowMs) {
      if (earliest === null || acct.cooldownUntilMs < earliest) {
        earliest = acct.cooldownUntilMs;
      }
    }
    const qv = getAccountQuotaStatus(core, acctId, quotaNowMs);
    if (!qv) continue;
    for (const candidateReset of [qv.fiveHour.resetAt, qv.weekly.resetAt]) {
      if (candidateReset && candidateReset > quotaNowMs) {
        if (earliest === null || candidateReset < earliest) {
          earliest = candidateReset;
        }
      }
    }
  }
  return earliest;
}

function summarizeCheckedRouterAccounts(
  core: AiCoreState,
  audits: RoutingCandidateAudit[]
): string[] {
  const seen = new Set<string>();
  const summaries: string[] = [];
  for (const audit of audits) {
    if (seen.has(audit.accountId)) continue;
    seen.add(audit.accountId);
    const name = core.accounts[audit.accountId]?.displayName ?? audit.accountId;
    const why = audit.rejectionReason
      ? formatRoutingRejectionReason(audit.rejectionReason, 'en')
      : 'available';
    summaries.push(`${name}: ${why}`);
  }
  return summaries;
}

function appendRouterFailoverDecision(
  core: AiCoreState,
  params: {
    projectId: string;
    taskCategory: TaskCategory;
    requestedModelId: string;
    fromAccountId: string;
    toAccountId: string;
    toModelId: string;
    reasonCode: string;
    audits: RoutingCandidateAudit[];
    checkedAccountsCount: number;
    nowMs: number;
  }
): AiCoreState {
  const router = core.router;
  if (!router) return core;
  const fromName = core.accounts[params.fromAccountId]?.displayName ?? params.fromAccountId;
  const toName = core.accounts[params.toAccountId]?.displayName ?? params.toAccountId;
  const toModelName = core.models[params.toModelId]?.officialName ?? params.toModelId;
  const why = formatRoutingRejectionReason(params.reasonCode, 'en');
  const decision: RoutingDecisionRecord = {
    decisionId: `dec_${params.nowMs}_${router.nextDecisionSeq}`,
    timestamp: params.nowMs,
    requestId: `router_recover_${params.projectId}_${params.nowMs}`,
    projectId: params.projectId,
    requestedModelOrAlias: params.requestedModelId,
    taskCategory: params.taskCategory,
    strategyUsed: router.strategy,
    selectedAccountId: params.toAccountId,
    selectedAccountName: toName,
    selectedModelId: params.toModelId,
    selectedModelName: toModelName,
    fallbackTriggered: params.toAccountId !== params.fromAccountId || params.toModelId !== params.requestedModelId,
    fallbackFromAccountId: params.fromAccountId,
    fallbackFromAccountName: fromName,
    fallbackReason: params.reasonCode as RoutingDecisionRecord['fallbackReason'],
    checkedAccountsCount: params.checkedAccountsCount,
    accepted: true,
    candidates: params.audits,
    explanation: `Router switched to ${toName} (${toModelName}) because ${fromName} ${why}.`,
  };
  return {
    ...core,
    router: {
      ...router,
      nextDecisionSeq: router.nextDecisionSeq + 1,
      history: [decision, ...(router.history ?? [])].slice(0, 100),
    },
  };
}

function selectBestRouterAccountForProject(params: {
  core: AiCoreState;
  project: StudioProject;
  quotaNowMs: number;
  requiredTokens: number;
  estimatedCostUsd: number;
  reservedConcurrencyByAcct: Record<string, number>;
}): {
  chosenAcctId: string | null;
  chosenSubId: string | null;
  chosenModelId: string;
  checkedAccountsCount: number;
  checkedAccountIds: string[];
  earliestResetAt: number | null;
  originReasonCode: string;
  audits: RoutingCandidateAudit[];
} {
  const { core, project, quotaNowMs, requiredTokens, estimatedCostUsd, reservedConcurrencyByAcct } =
    params;
  const router = core.router;
  const preferSameProviderFirst = router?.preferSameProviderFirst !== false;
  const strategy = router?.strategy ?? 'priority';
  const fallbackRank = new Map<string, number>();
  (router?.fallbackOrder ?? []).forEach((id, idx) => fallbackRank.set(id, idx));

  const allActive = Object.values(core.accounts).filter(
    (a) => !a.removedAt && (a.id === project.accountId || a.routingEnabled !== false)
  );
  const ordered = [...allActive].sort((a, b) => {
    // Always inspect currently assigned account first so origin failure reason is captured accurately
    if (a.id === project.accountId && b.id !== project.accountId) return -1;
    if (b.id === project.accountId && a.id !== project.accountId) return 1;
    const ra = fallbackRank.get(a.id);
    const rb = fallbackRank.get(b.id);
    if (ra !== undefined && rb !== undefined && ra !== rb) return ra - rb;
    if (ra !== undefined && rb === undefined) return -1;
    if (rb !== undefined && ra === undefined) return 1;
    return (a.priority ?? 99) - (b.priority ?? 99) || String(a.id ?? '').localeCompare(String(b.id ?? ''));
  });

  const audits: RoutingCandidateAudit[] = [];
  const eligibleCandidates: Array<{
    acctId: string;
    subId: string;
    modelId: string;
    isSameProvider: boolean;
    isExactModel: boolean;
    remaining5h: number;
    remainingWeekly: number;
    priority: number;
    fallbackIndex: number;
  }> = [];
  let originReasonCode = project.pauseInfo?.errorCode ?? 'session_quota_exhausted';
  const checkedAccountIds: string[] = [];

  for (const acct of ordered) {
    const isSameProvider = acct.providerId === project.providerId;
    // Preserve Provider -> Plan -> Model constraints unless cross-provider is explicitly enabled
    if (preferSameProviderFirst && !isSameProvider) {
      // Only consider cross-provider if preferSameProviderFirst is false OR no same-provider candidate supports the model
    }
    const sub = acct.subscriptionInstanceId
      ? core.subscriptions?.[acct.subscriptionInstanceId]
      : undefined;
    const selectable = sub ? getSelectableModelsForSubscription(core, sub.id) : [];
    const hasExactModel = selectable.some((m) => m.id === project.mainModelId);
    const hasFallbackModel =
      Boolean(project.fallbackModelId) &&
      selectable.some((m) => m.id === project.fallbackModelId);

    // Never silently switch across unrelated providers unless cross-provider is enabled
    if (!isSameProvider && preferSameProviderFirst && !hasExactModel) {
      continue;
    }

    let resolvedModelId: string | null = null;
    if (hasExactModel) {
      resolvedModelId = project.mainModelId;
    } else if (hasFallbackModel && project.fallbackModelId) {
      resolvedModelId = project.fallbackModelId;
    } else if (!preferSameProviderFirst && selectable.length > 0) {
      resolvedModelId = selectable[0].id;
    }

    checkedAccountIds.push(acct.id);

    const canonical = getAccountCanonicalStatus(
      core,
      acct.id,
      quotaNowMs,
      Math.max(1, requiredTokens),
      estimatedCostUsd
    );
    const usedSlots = reservedConcurrencyByAcct[acct.id] ?? 0;
    const hasConcurrencySlot = usedSlots < Math.max(1, acct.maxConcurrency);
    const cooldownBlocked = Boolean(acct.cooldownUntilMs && quotaNowMs < acct.cooldownUntilMs);

    let rejection: RoutingCandidateAudit['rejectionReason'] = null;
    if (acct.id !== project.accountId && acct.routingEnabled === false) {
      rejection = 'routing_disabled';
    } else if (cooldownBlocked) {
      rejection = 'cooldown_active';
    } else if (!canonical.eligible) {
      rejection = (canonical.blockingReason
        ? mapCanonicalBlockerToRejectionCode(canonical.blockingReason)
        : 'account_disabled') as RoutingCandidateAudit['rejectionReason'];
    } else if (!hasConcurrencySlot) {
      rejection = 'concurrency_limit_reached';
    } else if (!resolvedModelId || !sub) {
      rejection = 'model_not_permitted_for_account';
    }

    if (acct.id === project.accountId && rejection) {
      originReasonCode = rejection;
    }

    audits.push({
      accountId: acct.id,
      modelId: resolvedModelId ?? project.mainModelId,
      eligible: rejection === null,
      rejectionReason: rejection,
      weeklyRemainingTokens: canonical.quota.weeklyRemainingTokens ?? 0,
      sessionRemainingTokens: canonical.quota.sessionRemainingTokens ?? 0,
      estimatedCostUsd,
    });

    if (rejection === null && resolvedModelId && sub) {
      eligibleCandidates.push({
        acctId: acct.id,
        subId: sub.id,
        modelId: resolvedModelId,
        isSameProvider,
        isExactModel: resolvedModelId === project.mainModelId,
        remaining5h: canonical.quota.sessionRemainingTokens ?? 0,
        remainingWeekly: canonical.quota.weeklyRemainingTokens ?? 0,
        priority: acct.priority ?? 99,
        fallbackIndex: fallbackRank.get(acct.id) ?? 999,
      });
    }
  }

  // Filter out cross-provider candidates when preferSameProviderFirst is true AND a same-provider candidate exists
  let pool = eligibleCandidates;
  if (preferSameProviderFirst) {
    const sameProv = pool.filter((c) => c.isSameProvider);
    if (sameProv.length > 0) pool = sameProv;
    else {
      // Respect strict Provider boundary when preferSameProviderFirst is true and no exact model matches
      pool = pool.filter((c) => c.isExactModel);
    }
  }

  // Exact model matches always outrank fallback models
  const exactMatches = pool.filter((c) => c.isExactModel);
  if (exactMatches.length > 0) pool = exactMatches;

  if (pool.length > 1) {
    pool = [...pool].sort((a, b) => {
      if (strategy === 'quota_aware') {
        if (b.remaining5h !== a.remaining5h) return b.remaining5h - a.remaining5h;
        if (b.remainingWeekly !== a.remainingWeekly) return b.remainingWeekly - a.remainingWeekly;
      }
      if (a.fallbackIndex !== b.fallbackIndex) return a.fallbackIndex - b.fallbackIndex;
      return a.priority - b.priority || String(a.acctId ?? '').localeCompare(String(b.acctId ?? ''));
    });
  }

  const chosen = pool[0] ?? null;
  const earliestResetAt = chosen
    ? null
    : computeEarliestPoolResetMs(core, checkedAccountIds, quotaNowMs, null);

  return {
    chosenAcctId: chosen?.acctId ?? null,
    chosenSubId: chosen?.subId ?? null,
    chosenModelId: chosen?.modelId ?? project.mainModelId,
    checkedAccountsCount: checkedAccountIds.length,
    checkedAccountIds,
    earliestResetAt,
    originReasonCode,
    audits,
  };
}

export function classifyAiRejectionForPause(params: {
  errCode: string;
  requiredTokens: number;
  quotaView: ReturnType<typeof getAccountQuotaStatus>;
  quotaNowMs: number;
}): {
  reason: ProjectPauseInfo['reason'];
  waitingReason: ProjectWaitingReason;
  message: string;
  quotaWindowType: 'five_hour' | 'weekly';
  quotaUsed: number;
  quotaTotal: number;
  availableTokens: number;
  resetAt: number | null;
  autoResumeOnReset: boolean;
} {
  const { errCode, quotaView, quotaNowMs } = params;
  const requiredTok = Math.max(0, Math.round(params.requiredTokens));
  const isWeekly = errCode === 'weekly_quota_exhausted';
  const snap = quotaView ? (isWeekly ? quotaView.weekly : quotaView.fiveHour) : null;
  const availableTok = Math.max(0, Math.round(snap?.quotaRemaining ?? 0));

  if (errCode === 'context_window_exceeded' || errCode === 'max_output_exceeded') {
    return {
      reason: 'context_window_exceeded',
      waitingReason: 'manual_account_selection',
      message: `Paused: Request needs ${requiredTok.toLocaleString()} tokens, exceeding the selected model's context or output window. Switch to a larger-context model or enable Focused Context.`,
      quotaWindowType: 'five_hour',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: null,
      autoResumeOnReset: false,
    };
  }

  if (errCode === 'tpm_limit_exceeded' || errCode === 'rpm_limit_exceeded') {
    return {
      reason: 'rate_limited',
      waitingReason: 'quota_reset',
      message: `Paused: Temporary per-minute rate limit reached. Auto-resumes as capacity refills.`,
      quotaWindowType: 'five_hour',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: quotaNowMs + 65_000,
      autoResumeOnReset: true,
    };
  }

  if (errCode === 'provider_overloaded') {
    return {
      reason: 'rate_limited',
      waitingReason: 'quota_reset',
      message: `Paused: Shared-capacity provider is temporarily overloaded. Auto-resumes automatically once capacity clears.`,
      quotaWindowType: 'five_hour',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: quotaNowMs + 120_000,
      autoResumeOnReset: true,
    };
  }

  if (errCode === 'rpd_limit_exceeded') {
    const dailyBounds = getDailyRateWindowBounds(quotaNowMs, 0);
    return {
      reason: 'rate_limited',
      waitingReason: 'quota_reset',
      message: `Paused: Daily request limit (RPD) reached. Auto-resumes at next daily RPD reset, or switch account / upgrade tier.`,
      quotaWindowType: 'five_hour',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: dailyBounds.nextResetSimMs,
      autoResumeOnReset: true,
    };
  }

  if (errCode === 'model_unavailable' || errCode === 'model_not_found') {
    return {
      reason: 'model_unavailable',
      waitingReason: 'manual_account_selection',
      message: `Paused: Selected model is currently unavailable. Choose another model or switch account.`,
      quotaWindowType: 'five_hour',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: null,
      autoResumeOnReset: false,
    };
  }

  if (errCode === 'model_not_permitted_for_account') {
    return {
      reason: 'model_incompatible',
      waitingReason: 'manual_account_selection',
      message: `Paused: Selected model is not permitted on this account plan. Switch model or account.`,
      quotaWindowType: 'five_hour',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: null,
      autoResumeOnReset: false,
    };
  }

  if (errCode === 'subscription_inactive') {
    return {
      reason: 'subscription_inactive',
      waitingReason: 'manual_account_selection',
      message: 'Paused: Monthly AI subscription is expired or inactive. Renew subscription or switch account.',
      quotaWindowType: 'weekly',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: null,
      autoResumeOnReset: false,
    };
  }

  if (errCode === 'account_removed' || errCode === 'provider_reassignment_required') {
    return {
      reason: errCode,
      waitingReason: 'manual_account_selection',
      message:
        errCode === 'account_removed'
          ? 'Paused: Assigned AI account or package was deleted. Choose another active account to resume safely.'
          : 'Paused: AI provider reassignment required. Select an active account and compatible model to continue.',
      quotaWindowType: 'five_hour',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: null,
      autoResumeOnReset: false,
    };
  }

  if (errCode === 'account_inactive' || errCode === 'account_not_found') {
    return {
      reason: 'account_unavailable',
      waitingReason: 'manual_account_selection',
      message: `Paused: Assigned AI account is unavailable. Switch to another active account.`,
      quotaWindowType: 'five_hour',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: null,
      autoResumeOnReset: false,
    };
  }

  if (
    errCode === 'budget_limit_exceeded' ||
    errCode === 'insufficient_prepaid_credits' ||
    errCode === 'insufficient_wallet_for_overage'
  ) {
    return {
      reason: 'budget_exhausted',
      waitingReason: 'manual_account_selection',
      message:
        errCode === 'insufficient_wallet_for_overage'
          ? 'Paused: Purchased AI credits are exhausted and your designated wallet cannot cover additional overage usage.'
          : errCode === 'insufficient_prepaid_credits'
          ? 'Paused: Purchased AI credits are exhausted and AI credit overages are OFF. Top up credits, enable overages, or switch account.'
          : 'Paused: Account monthly spending cap reached. Raise the spending cap or switch account.',
      quotaWindowType: 'weekly',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: null,
      autoResumeOnReset: false,
    };
  }

  if (errCode === 'concurrency_limit_reached') {
    return {
      reason: 'concurrency_limit',
      waitingReason: 'concurrency_availability',
      message: 'Paused: Account concurrency slots are full. Auto-resumes when a slot frees up.',
      quotaWindowType: 'five_hour',
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      availableTokens: availableTok,
      resetAt: quotaNowMs + 60_000,
      autoResumeOnReset: true,
    };
  }

  // Genuine token quota exhaustion (weekly vs 5-hour rolling window)
  const exactResetAt = isWeekly
    ? quotaView?.weekly.resetAt ?? null
    : quotaView?.fiveHour.resetAt ?? null;
  const reason: ProjectPauseInfo['reason'] = isWeekly
    ? 'monthly_quota_exhausted'
    : 'insufficient_remaining_quota';
  const windowLabel = isWeekly ? 'weekly plan pool' : '5-hour rolling pool';
  const message =
    requiredTok > 0
      ? `Paused: Next request needs ${requiredTok.toLocaleString()} tokens, but this account's ${windowLabel} has only ${availableTok.toLocaleString()} available.`
      : `Paused: Account ${windowLabel} is exhausted. Switch to another account or wait for reset.`;

  return {
    reason,
    waitingReason: 'quota_reset',
    message,
    quotaWindowType: isWeekly ? 'weekly' : 'five_hour',
    quotaUsed: snap?.quotaUsed ?? 0,
    quotaTotal: snap?.quotaTotal ?? 0,
    availableTokens: availableTok,
    resetAt: exactResetAt,
    autoResumeOnReset: true,
  };
}

export interface ProjectPreflightResult {
  ok: boolean;
  blockers: string[];
  issues: StructuredValidationIssue[];
  estimatedTokensMin: number;
  estimatedTokensMax: number;
  optimisticTokens?: number;
  expectedTokens?: number;
  highReworkTokens?: number;
  riskFactors?: string[];
  riskFactorsEn?: string[];
  riskFactorsVi?: string[];
  estimatedCostUsd: number;
  estimatedSimHours: number;
  parallelTasksCount: number;
  riskLevel: 'low' | 'medium' | 'high';
  requiredHumanGates: HumanGateType[];
  isPaygAccount?: boolean;
  availablePrepaidCreditUsd?: number | null;
}

export type AgentActivityEventType =
  | 'started'
  | 'thinking'
  | 'reading_file'
  | 'editing_file'
  | 'running_command'
  | 'test_result'
  | 'error'
  | 'fixing'
  | 'completed'
  | 'paused'
  | 'gate_waiting';

export interface AgentActivityEvent {
  id: string;
  projectId: string;
  taskId: string;
  agentId: string;
  agentRole: ProjectAgentRole;
  executionId: string;
  stage: StudioProjectState;
  eventType: AgentActivityEventType;
  timestamp: number;
  status: 'in_progress' | 'completed' | 'failed' | 'waiting';
  summary: string;
  artifactPath?: string;
  command?: string;
}

export interface ProjectWorkspaceFile {
  path: string;
  language: string;
  operation: 'created' | 'edited' | 'fixed' | 'reviewed';
  lastModifiedSimMs: number;
  agentRole: ProjectAgentRole;
  stage: StudioProjectState;
  snippet: string;
}

export interface ProjectTerminalEntry {
  id: string;
  projectId: string;
  taskId: string;
  executionId: string;
  timestamp: number;
  command: string;
  lines: string[];
  outcome: 'ok' | 'error' | 'running';
}

export interface StudioProject {
  id: string;
  ideaId: string;
  title: string;
  category: StudioIdeaCategory;
  taskCategory: TaskCategory;
  vision: string;
  targetAudience: string;
  mainProblem: string;
  coreFeatures: string[];
  productStrategy?: ProductStrategyConfig;
  researchReportId?: string | null;
  targetMarketId?: string | null;
  targetIndustryId?: string | null;
  targetRegionId?: string | null;
  targetSegmentId?: string | null;
  featureSpecs?: FeatureSpecification[];
  visualDirection: string;
  priority: 'speed' | 'balanced' | 'quality';
  scope: 'mvp' | 'standard' | 'ambitious';
  complexityTier?: ProjectComplexityTier;
  monetizationModel?: ProjectMonetizationChoice;
  /** Architectural hook reserved for future execution modes (guided default; Turbo NOT enabled). */
  executionMode?: 'guided';
  qualityTarget: number;
  deadlineSimMs: number;
  budgetUsd: number;
  providerId: string;
  accountId: string;
  subscriptionInstanceId: string;
  mainModelId: string;
  fallbackModelId: string | null;
  useRouterPolicy: boolean;
  /** Optional explicit per-project manual lock that opts out of automatic Router failover. */
  manualAccountOverride?: boolean;
  autonomyMode: ProjectAutonomyMode;
  teamRoles: ProjectAgentRole[];
  state: StudioProjectState;
  waitingReason?: ProjectWaitingReason | null;
  progressPct: number;
  activeGate: HumanGateContext | null;
  pauseInfo: ProjectPauseInfo | null;
  /** Immutable snapshot of the original provider/account/plan/model assignment for history & recovery. */
  originalProviderSnapshot?: ProviderAssignmentSnapshot | null;
  /** Audit trail of previous provider assignments when switching providers. */
  providerHistory?: ProviderAssignmentSnapshot[];
  /** Explicit recovery classification when an account/provider/model becomes unavailable. */
  providerRecoveryReason?:
    | 'account_deleted'
    | 'account_unavailable'
    | 'subscription_expired'
    | 'model_unavailable'
    | 'missing_reference'
    | 'quota_exhausted'
    | 'budget_exhausted'
    | 'rate_limited'
    | null;
  /** Preserved task checkpoint if an in-flight AI task was interrupted by provider loss. */
  interruptedTask?: InterruptedProjectTask | null;
  /** Sim-clock timestamp of the most recent automatic resume attempt (loop protection). */
  lastAutoResumeAttemptAtSimMs?: number | null;
  /** Count of consecutive auto-resume attempts that immediately bounced back to pause without committing tokens. */
  consecutiveImmediatePauses?: number;
  revisionCount: number;
  openDefects: number;
  knownLimitations: number;
  qaStatus?: 'pending' | 'passed' | 'failed';
  defects?: ProjectDefect[];
  contextState?: ProjectContextState;
  contextFocusMode?: 'focused' | 'auto' | 'bloated';
  wastedInefficiencyTokens?: number;
  stageWave?: number;
  totalWavesInStage?: number;
  implWave?: number;
  implWavesTotal?: number;
  targetProductId?: string | null;
  upgradeMeta?: ProjectUpgradeMeta;
  learningHintsTriggered?: string[];
  qualityScore: number;
  qualityBreakdown?: ProjectQualityBreakdown;
  appliedDecisions?: string[];
  appliedCompetencies?: string[];
  previousQualityScore?: number;
  deliverableSummary?: string;
  estimatedRewardMoney: number;
  revenueEarned: number;
  netProfit: number;
  totalTokensUsed: number;
  totalCostUsd: number;
  requestIds: string[];
  timeline: ProjectTimelineEntry[];
  activityFeed?: AgentActivityEvent[];
  workspaceFiles?: ProjectWorkspaceFile[];
  terminalHistory?: ProjectTerminalEntry[];
  subTasksTotal: number;
  subTasksDone: number;
  completedImplSubKeys?: string[];
  createdAtSimMs: number;
  completedAtSimMs?: number;
  settledToEconomy: boolean;
}

function getWorkspaceArtifactForStage(
  project: StudioProject,
  stage: StudioProjectState,
  agentRole: ProjectAgentRole,
  subKey?: string
): { path: string; language: string; snippet: string; command: string } {
  const safeTitle = project.title.replace(/['"`]/g, '').slice(0, 32) || 'StudioApp';
  if (stage === 'planning') {
    return {
      path: 'docs/requirements.md',
      language: 'markdown',
      snippet: `# ${safeTitle} — Scope (${project.scope})\n- Vision: ${project.vision.slice(0, 72)}\n- Core: ${project.coreFeatures.slice(0, 3).join(', ')}`,
      command: 'spec-check --validate docs/requirements.md',
    };
  }
  if (stage === 'research') {
    return {
      path: 'docs/market-research.json',
      language: 'json',
      snippet: `{\n  "category": "${project.category}",\n  "audience": "${project.targetAudience.slice(0, 48)}",\n  "fitHypothesis": "validated"\n}`,
      command: 'research-audit --check-audience',
    };
  }
  if (stage === 'design') {
    return {
      path: 'src/styles/theme-tokens.css',
      language: 'css',
      snippet: `:root {\n  /* Direction: ${project.visualDirection.slice(0, 36)} */\n  --surface: #fcfaf5;\n  --accent: #2c7a7b;\n  --radius-card: 12px;\n}`,
      command: 'stylelint "src/styles/*.css"',
    };
  }
  if (stage === 'architecture') {
    return {
      path: 'src/core/architecture.ts',
      language: 'typescript',
      snippet: `export interface ${safeTitle.replace(/\W+/g, '') || 'App'}State {\n  modules: string[];\n  ready: boolean;\n}\nexport const MODULES = ${JSON.stringify(project.coreFeatures.slice(0, 3))};`,
      command: 'tsc --noEmit --project tsconfig.json',
    };
  }
  if (stage === 'implementation') {
    if (subKey?.startsWith('fe') || subKey?.startsWith('a11y')) {
      return {
        path: 'src/pages/Dashboard.tsx',
        language: 'tsx',
        snippet: `export function Dashboard() {\n  return (\n    <main className="layout-grid">\n      <Sidebar items={${JSON.stringify(project.coreFeatures.slice(0, 2))}} />\n      <WorkspacePanel />\n    </main>\n  );\n}`,
        command: 'vite build --mode check',
      };
    }
    if (subKey?.startsWith('api') || subKey?.startsWith('db')) {
      return {
        path: 'src/api/syncHandler.ts',
        language: 'typescript',
        snippet: `export async function syncProjectPayload(id: string) {\n  const validated = assertValidId(id);\n  return store.persist(validated);\n}`,
        command: 'vitest run src/api/syncHandler.test.ts',
      };
    }
    return {
      path:
        agentRole === 'designer'
          ? 'src/components/Sidebar.tsx'
          : 'src/components/ProjectCard.tsx',
      language: 'tsx',
      snippet: `export function ProjectCard({ title }: { title: string }) {\n  return <article className="card"><h3>{title}</h3></article>;\n}`,
      command: 'npm run build',
    };
  }
  if (stage === 'revising') {
    const firstOpen = (project.defects ?? []).find((d) => !d.resolved);
    return {
      path:
        firstOpen?.category === 'responsive'
          ? 'src/components/Sidebar.tsx'
          : 'src/core/stateSync.ts',
      language: 'tsx',
      snippet: `// Patch: ${firstOpen?.title ?? 'Resolve QA defect & harden state guards'}\nexport function applySafeGuard(next: boolean) {\n  return Boolean(next);\n}`,
      command: 'vitest run --changed',
    };
  }
  if (stage === 'qa') {
    return {
      path: 'tests/responsive.spec.ts',
      language: 'typescript',
      snippet: `it('renders navigation & core flows cleanly', () => {\n  expect(renderLayout({ width: 375 }).overflow).toBe(false);\n});`,
      command: 'vitest run tests/responsive.spec.ts',
    };
  }
  return {
    path: 'RELEASE_NOTES.md',
    language: 'markdown',
    snippet: `# ${safeTitle} Release\nQuality Score: ${Math.round(project.qualityScore)}/100\nReady for delivery.`,
    command: 'npm run build && npm test',
  };
}

function appendProjectWorkspaceRecords(
  project: StudioProject,
  updates: {
    events?: AgentActivityEvent[];
    files?: ProjectWorkspaceFile[];
    terminals?: ProjectTerminalEntry[];
  }
): StudioProject {
  const existingEvents = project.activityFeed ?? [];
  const seenEventIds = new Set(existingEvents.map((e) => e.id));
  const mergedEvents = [
    ...(updates.events ?? []).filter((e) => !seenEventIds.has(e.id)),
    ...existingEvents,
  ].slice(0, 60);

  let nextFiles = [...(project.workspaceFiles ?? [])];
  for (const f of updates.files ?? []) {
    const existingIdx = nextFiles.findIndex((x) => x.path === f.path);
    if (existingIdx >= 0) {
      nextFiles[existingIdx] = f;
    } else {
      nextFiles = [f, ...nextFiles];
    }
  }
  nextFiles = nextFiles.slice(0, 16);

  const existingTerm = project.terminalHistory ?? [];
  const seenTermIds = new Set(existingTerm.map((t) => t.id));
  const mergedTerm = [
    ...(updates.terminals ?? []).filter((t) => !seenTermIds.has(t.id)),
    ...existingTerm,
  ].slice(0, 30);

  return {
    ...project,
    activityFeed: mergedEvents,
    workspaceFiles: nextFiles,
    terminalHistory: mergedTerm,
  };
}

const STAGE_PROGRESS_BAND: Record<StudioProjectState, [number, number]> = {
  draft: [4, 12],
  planning: [4, 12],
  requirements_review: [4, 12],
  research: [12, 22],
  design: [22, 34],
  design_approval: [22, 34],
  architecture: [34, 46],
  architecture_review: [34, 46],
  implementation: [46, 76],
  milestone_review: [88, 94],
  qa: [76, 86],
  qa_review: [88, 94],
  revising: [82, 88],
  packaging: [88, 94],
  final_review: [94, 96],
  completed: [100, 100],
  waiting_for_resources: [46, 76],
  paused: [46, 76],
  failed: [76, 86],
  cancelled: [100, 100],
};

/**
 * Single authoritative calculation of a project's live completion percentage (0..100)
 * from its current stage and live GameClock-driven `ScheduledActivity.progress` values.
 * Used identically by stored `StudioProject.progressPct` (via `syncLiveProjectWorkspaceActivity`)
 * and all UI views (`ProjectDevWorkspace`, `ProjectActivityCenter`, 2.5D studio HUD, chat)
 * so stored progress and displayed progress NEVER drift out of sync.
 */
export function computeAuthoritativeProjectProgressPct(
  project: StudioProject,
  liveTasks: ScheduledActivity[]
): number {
  if (project.state === 'completed') return 100;
  const effectiveState: StudioProjectState =
    project.state === 'waiting_for_resources' && project.pauseInfo
      ? project.pauseInfo.checkpointStage
      : project.state;

  const upgradeStages = project.upgradeMeta?.workflowStages;
  if (upgradeStages && upgradeStages.length > 0) {
    const activeStages: StudioProjectState[] = [...upgradeStages, 'final_review'];
    const pos = Math.max(0, activeStages.indexOf(effectiveState));
    const avgTaskProg =
      liveTasks.length > 0
        ? liveTasks.reduce((s, t) => s + Math.max(0, Math.min(1, t.progress)), 0) /
          liveTasks.length
        : 0;
    const raw = Math.round(((pos + avgTaskProg * 0.85) / activeStages.length) * 95);
    return Math.max(2, Math.min(96, Math.max(raw, Math.min(95, Math.round(project.progressPct)))));
  }

  const [floor, ceil] = STAGE_PROGRESS_BAND[effectiveState] ?? [4, 12];
  const avgTaskProg =
    liveTasks.length > 0
      ? liveTasks.reduce((s, t) => s + Math.max(0, Math.min(1, t.progress)), 0) /
        liveTasks.length
      : project.activeGate
      ? 0.9
      : 0;

  let milestonePct = floor + (ceil - floor) * avgTaskProg;
  if (effectiveState === 'implementation' && project.subTasksTotal > 0) {
    const wave = project.implWave ?? 1;
    const waves = project.implWavesTotal ?? 1;
    const subRatio =
      ((wave - 1) * project.subTasksTotal + project.subTasksDone + avgTaskProg) /
      Math.max(1, waves * project.subTasksTotal);
    milestonePct = floor + (ceil - floor) * Math.min(1, subRatio);
  }
  if (project.activeGate && project.activeGate.gateType !== 'final_review') {
    milestonePct = Math.min(milestonePct, ceil - 1);
  }
  return Math.max(2, Math.min(96, Math.round(milestonePct)));
}

/**
 * Emits authentic execution-linked workspace events, file edits, and terminal checks
 * as scheduled tasks progress on the authoritative GameClock, and keeps stored
 * `project.progressPct` continuously synchronized with live task progress.
 * Strictly isolated per projectId.
 */
export function syncLiveProjectWorkspaceActivity(
  projects: StudioProject[],
  clock: GameClockState
): StudioProject[] {
  if (projects.length === 0 || clock.scheduledActivities.length === 0) {
    return projects;
  }
  const actsByProject = new Map<string, ScheduledActivity[]>();
  for (const a of clock.scheduledActivities) {
    const pid = a.payload?.studioProjectId;
    if (pid && a.status === 'in_progress') {
      const pidStr = String(pid);
      let list = actsByProject.get(pidStr);
      if (!list) {
        list = [];
        actsByProject.set(pidStr, list);
      }
      list.push(a);
    }
  }
  if (actsByProject.size === 0) return projects;

  let changedAny = false;
  const nextProjects = projects.map((proj) => {
    if (
      proj.state === 'completed' ||
      proj.state === 'cancelled' ||
      proj.state === 'failed' ||
      proj.state === 'waiting_for_resources' ||
      proj.activeGate !== null
    ) {
      return proj;
    }

    const activeActs = actsByProject.get(proj.id);
    if (!activeActs || activeActs.length === 0) return proj;

    const liveProgressPct = computeAuthoritativeProjectProgressPct(proj, activeActs);
    const progressChanged = liveProgressPct !== proj.progressPct;

    const newEvents: AgentActivityEvent[] = [];
    const newFiles: ProjectWorkspaceFile[] = [];
    const newTerminals: ProjectTerminalEntry[] = [];
    const existingIds = new Set((proj.activityFeed ?? []).map((e) => e.id));

    for (const act of activeActs) {
      const stage = (act.payload?.stage as StudioProjectState) ?? proj.state;
      const role = (act.payload?.agentRole as ProjectAgentRole) ?? 'coder';
      const subKey = act.payload?.subKey ? String(act.payload.subKey) : undefined;
      const agentId = String(act.payload?.subAgentName ?? role);
      const taskId = `${act.id}_${stage}`;
      const art = getWorkspaceArtifactForStage(proj, stage, role, subKey);

      const startId = `ev_${act.id}_start`;
      if (!existingIds.has(startId)) {
        newEvents.push({
          id: startId,
          projectId: proj.id,
          taskId,
          agentId,
          agentRole: role,
          executionId: act.id,
          stage,
          eventType: stage === 'revising' ? 'fixing' : 'started',
          timestamp: act.startedAtSimMs,
          status: 'in_progress',
          summary: `${role.toUpperCase()} started: ${String(act.payload?.taskName ?? act.title)}`,
          artifactPath: art.path,
        });
      }

      if (act.progress >= 0.25) {
        const editId = `ev_${act.id}_edit`;
        if (!existingIds.has(editId)) {
          const beatTs = Math.round(act.startedAtSimMs + (act.completesAtSimMs - act.startedAtSimMs) * 0.25);
          newEvents.push({
            id: editId,
            projectId: proj.id,
            taskId,
            agentId,
            agentRole: role,
            executionId: act.id,
            stage,
            eventType: stage === 'revising' ? 'fixing' : 'editing_file',
            timestamp: beatTs,
            status: 'in_progress',
            summary:
              stage === 'qa'
                ? `Inspecting components & preparing suite for ${art.path}`
                : stage === 'revising'
                ? `Applying fix in ${art.path}`
                : `Updating ${art.path} (${stage})`,
            artifactPath: art.path,
          });
          newFiles.push({
            path: art.path,
            language: art.language,
            operation: stage === 'revising' ? 'fixed' : stage === 'qa' ? 'reviewed' : 'edited',
            lastModifiedSimMs: beatTs,
            agentRole: role,
            stage,
            snippet: art.snippet,
          });
        }
      }

      if (act.progress >= 0.65) {
        const cmdId = `ev_${act.id}_cmd`;
        if (!existingIds.has(cmdId)) {
          const beatTs = Math.round(act.startedAtSimMs + (act.completesAtSimMs - act.startedAtSimMs) * 0.65);
          newEvents.push({
            id: cmdId,
            projectId: proj.id,
            taskId,
            agentId,
            agentRole: role,
            executionId: act.id,
            stage,
            eventType: 'running_command',
            timestamp: beatTs,
            status: 'in_progress',
            summary: `Running check: ${art.command}`,
            command: art.command,
          });
          newTerminals.push({
            id: `term_${act.id}_run`,
            projectId: proj.id,
            taskId,
            executionId: act.id,
            timestamp: beatTs,
            command: art.command,
            lines: [
              `> ${art.command}`,
              `[${proj.title}] Checking ${art.path}...`,
            ],
            outcome: 'running',
          });
        }
      }
    }

    if (
      !progressChanged &&
      newEvents.length === 0 &&
      newFiles.length === 0 &&
      newTerminals.length === 0
    ) {
      return proj;
    }
    changedAny = true;
    const withProgress: StudioProject = progressChanged
      ? { ...proj, progressPct: liveProgressPct }
      : proj;
    if (newEvents.length === 0 && newFiles.length === 0 && newTerminals.length === 0) {
      return withProgress;
    }
    return appendProjectWorkspaceRecords(withProgress, {
      events: newEvents,
      files: newFiles,
      terminals: newTerminals,
    });
  });

  return changedAny ? nextProjects : projects;
}

export function getRequiredGatesForSetup(setup: {
  autonomyMode: ProjectAutonomyMode;
  scope: 'mvp' | 'standard' | 'ambitious';
}): HumanGateType[] {
  if (setup.autonomyMode === 'manual') {
    return [
      'requirements_review',
      'design_approval',
      'architecture_review',
      'milestone_review',
      'qa_review',
      'final_review',
    ];
  }
  if (setup.autonomyMode === 'autonomous') {
    return ['final_review'];
  }
  // balanced
  const gates: HumanGateType[] = [
    'requirements_review',
    'design_approval',
    'qa_review',
    'final_review',
  ];
  if (setup.scope === 'ambitious') {
    gates.splice(2, 0, 'architecture_review');
  }
  return gates;
}

/**
 * Honest pre-development validation & resource estimation.
 * Never fabricates exact certainty; blocks cleanly if subscription/model/quota/concurrency is invalid.
 */
export function evaluateProjectPreflight(
  rawCore: AiCoreState,
  setup: ProjectSetupConfig,
  existingProjects: StudioProject[],
  quotaNowMs: number
): ProjectPreflightResult {
  const core = reconcileAllPools(rawCore, quotaNowMs);
  const blockers: string[] = [];
  const issueMap = new Map<string, StructuredValidationIssue>();

  const recordIssue = (issue: StructuredValidationIssue) => {
    blockers.push(issue.code);
    const prev = issueMap.get(issue.code);
    if (!prev || (prev.requiredAmount == null && issue.requiredAmount != null)) {
      issueMap.set(issue.code, issue);
    }
  };

  const tier = resolveComplexityTier(setup.scope, setup.category, setup.complexityTier);
  const tierCfg = getEffectiveProjectComplexity(tier);
  const fullRanges = computePreflightTokenRanges({
    scope: setup.scope,
    category: setup.category,
    complexityTier: tier,
    teamRolesCount: setup.teamRoles.length,
    skills: setup.skills,
    academy: setup.academy,
    coreFeatures: setup.coreFeatures,
  });

  // For scoped product upgrades, use real incremental upgrade token ranges instead of full-scratch totals
  const upgradePreview = setup.upgradeMeta
    ? computeUpgradeEstimatePreview({
        currentVersion: setup.upgradeMeta.parentVersionNumber ?? '1.0.0',
        category: setup.category,
        categories: setup.upgradeMeta.improvementCategories,
        scope: setup.scope,
        teamRolesCount: setup.teamRoles.length,
        skills: setup.skills,
        academy: setup.academy,
      })
    : null;

  const estimatedTokensMin = upgradePreview
    ? upgradePreview.estimatedTokensMin
    : fullRanges.optimisticTokens;
  const estimatedTokensMax = upgradePreview
    ? upgradePreview.estimatedTokensMax
    : fullRanges.highReworkTokens;
  const baseTokens = upgradePreview
    ? Math.round((upgradePreview.estimatedTokensMin + upgradePreview.estimatedTokensMax) / 2)
    : fullRanges.expectedTokens;

  const sub =
    core.subscriptions?.[setup.subscriptionInstanceId] ??
    (setup.accountId && core.accounts[setup.accountId]?.subscriptionInstanceId
      ? core.subscriptions?.[core.accounts[setup.accountId].subscriptionInstanceId!]
      : undefined);
  const acctRef = (sub ? core.accounts[sub.accountId] : undefined) ?? core.accounts[setup.accountId];
  const accountLabel = acctRef?.displayName ?? sub?.providerId ?? setup.accountId ?? 'AI Account';
  const canonical = acctRef ? getAccountCanonicalStatus(core, acctRef.id, quotaNowMs) : null;
  const diag = sub ? diagnoseSubscriptionQuota(core, sub.id, quotaNowMs) : null;
  const retiredSet = new Set<string>(RETIRED_LEGACY_MODEL_IDS);

  const model = core.models[setup.mainModelId];
  const inP = model?.pricing.standardInputPerMillion ?? 1.5;
  const outP = model?.pricing.outputPerMillion ?? 6.0;
  const estCost =
    ((baseTokens * 0.72) / 1_000_000) * inP +
    ((baseTokens * 0.28) / 1_000_000) * outP;
  const estimatedCostUsd = Math.round(estCost * 10_000) / 10_000;
  const isPayg = Boolean(
    acctRef?.budget.billingModel === 'pay_as_you_go_api' ||
      (sub && (setup.subscriptionInstanceId ?? '').includes('payg'))
  );
  const availablePrepaidUsd =
    isPayg && acctRef
      ? Math.round(
          (canonical?.credit.prepaidCreditBalanceUsd ??
            acctRef.budget.prepaidCreditBalanceUsd ??
            0) * 10_000
        ) / 10_000
      : null;

  if (isDemoEdition()) {
    if (!isDemoCategoryAllowed(setup.category)) {
      recordIssue({
        code: 'demo_category_locked',
        owningSystem: 'project_orchestrator',
        resourceCategory: 'model_capability',
        budgetCategory: 'none',
        entityId: setup.category,
        entityLabel: `${setup.category} (UNAVAILABLE IN DEMO)`,
        retryable: false,
        suggestedAction: 'open_development',
        severity: 'error',
      });
    }
    if (!isDemoProviderAllowed(setup.providerId)) {
      recordIssue({
        code: 'demo_provider_locked',
        owningSystem: 'project_orchestrator',
        resourceCategory: 'provider_account',
        budgetCategory: 'none',
        entityId: setup.providerId,
        entityLabel: `${setup.providerId} (UNAVAILABLE IN DEMO)`,
        retryable: false,
        suggestedAction: 'switch_ai_account',
        severity: 'error',
      });
    }
  }

  if (retiredSet.has(setup.mainModelId)) {
    recordIssue({
      code: 'retired_model_not_allowed',
      owningSystem: 'project_orchestrator',
      resourceCategory: 'model_capability',
      budgetCategory: 'none',
      entityId: setup.mainModelId,
      entityLabel: model?.officialName ?? setup.mainModelId,
      retryable: true,
      suggestedAction: 'switch_ai_account',
      severity: 'error',
    });
  }

  if (!sub || !diag) {
    recordIssue({
      code: 'subscription_inactive',
      owningSystem: 'ai_provider_billing',
      resourceCategory: 'provider_account',
      budgetCategory: 'none',
      ownerId: acctRef?.id ?? setup.accountId,
      ownerLabel: accountLabel,
      retryable: true,
      suggestedAction: 'open_ai_billing',
      severity: 'error',
    });
  } else {
    if (setup.accountId && sub.accountId !== setup.accountId) {
      recordIssue({
        code: 'account_subscription_mismatch',
        owningSystem: 'ai_provider_billing',
        resourceCategory: 'provider_account',
        budgetCategory: 'none',
        ownerId: setup.accountId,
        ownerLabel: accountLabel,
        retryable: true,
        suggestedAction: 'switch_ai_account',
        severity: 'error',
      });
    }
    if (sub.providerId !== setup.providerId) {
      recordIssue({
        code: 'provider_mismatch',
        owningSystem: 'ai_provider_billing',
        resourceCategory: 'provider_account',
        budgetCategory: 'none',
        ownerId: sub.accountId,
        ownerLabel: accountLabel,
        retryable: true,
        suggestedAction: 'switch_ai_account',
        severity: 'error',
      });
    }
    if (!diag.isEligible) {
      const relevantReasons = setup.useRouterPolicy
        ? diag.reasons
        : diag.reasons.filter((r) => r !== 'routing_disabled');
      for (const reasonCode of relevantReasons) {
        if (reasonCode === 'insufficient_prepaid_credits') {
          const avail = availablePrepaidUsd ?? 0;
          recordIssue({
            code: 'insufficient_prepaid_credits',
            owningSystem: 'ai_provider_billing',
            resourceCategory: 'api_prepaid_credit',
            budgetCategory: 'api_prepaid_credit',
            ownerId: acctRef?.id ?? sub.accountId,
            ownerLabel: accountLabel,
            entityId: setup.targetProductId ?? setup.ideaId,
            entityLabel: setup.title,
            requiredAmount: estimatedCostUsd,
            availableAmount: avail,
            shortfall: Math.max(0, Math.round((estimatedCostUsd - avail) * 10_000) / 10_000),
            unit: 'usd',
            retryable: true,
            suggestedAction: 'open_ai_billing',
            severity: 'error',
          });
        } else if (
          reasonCode === 'monthly_spending_cap_reached' ||
          reasonCode === 'budget_limit_exceeded'
        ) {
          const cap = canonical?.restrictions.monthlySpendingCapUsd ?? 0;
          const spent = canonical?.restrictions.spentThisPeriodUsd ?? 0;
          const remainingCap = Math.max(0, Math.round((cap - spent) * 10_000) / 10_000);
          recordIssue({
            code: reasonCode,
            owningSystem: 'ai_provider_billing',
            resourceCategory: 'api_prepaid_credit',
            budgetCategory: 'api_prepaid_credit',
            ownerId: acctRef?.id ?? sub.accountId,
            ownerLabel: accountLabel,
            entityId: setup.targetProductId ?? setup.ideaId,
            entityLabel: setup.title,
            requiredAmount: estimatedCostUsd,
            availableAmount: remainingCap,
            shortfall: Math.max(0, Math.round((estimatedCostUsd - remainingCap) * 10_000) / 10_000),
            unit: 'usd',
            retryable: true,
            suggestedAction: 'open_ai_billing',
            severity: 'error',
          });
        } else {
          recordIssue({
            code: reasonCode,
            owningSystem: 'ai_provider_billing',
            resourceCategory:
              reasonCode.includes('quota') ? 'model_token_quota' : 'provider_account',
            budgetCategory: 'none',
            ownerId: acctRef?.id ?? sub.accountId,
            ownerLabel: accountLabel,
            retryable: true,
            suggestedAction: reasonCode.includes('quota')
              ? 'wait_quota_reset'
              : 'open_ai_billing',
            severity: 'error',
          });
        }
      }
    }

    const allowedModels = getSelectableModelsForSubscription(core, sub.id).map(
      (m) => m.id
    );
    if (!allowedModels.includes(setup.mainModelId)) {
      recordIssue({
        code: 'model_not_permitted_for_subscription',
        owningSystem: 'ai_provider_billing',
        resourceCategory: 'model_capability',
        budgetCategory: 'none',
        ownerId: sub.accountId,
        ownerLabel: accountLabel,
        entityId: setup.mainModelId,
        entityLabel: model?.officialName ?? setup.mainModelId,
        retryable: true,
        suggestedAction: 'switch_ai_account',
        severity: 'error',
      });
    }

    const modelSpec = core.models[setup.mainModelId];
    const nextRequestEstimate = buildContextAwareProjectRequest({
      projectTitle: setup.title,
      vision: setup.vision,
      visualDirection: setup.visualDirection,
      coreFeatures: setup.coreFeatures,
      scope: setup.scope,
      complexityTier: tier,
      stage: 'planning',
      taskName: 'Product Discovery & Requirements Analysis',
      agentRole: 'planner',
      contextState: createInitialProjectContextState(
        setup.scope,
        setup.skills,
        setup.academy,
        tier
      ),
      modelLimits: modelSpec
        ? {
            maxContextTokens: modelSpec.contextWindow,
            maxOutputTokens: modelSpec.maxOutputTokens,
            tpmLimit: Math.min(
              modelSpec.tpmLimit,
              sub.entitlements?.tpmLimit ?? modelSpec.tpmLimit
            ),
          }
        : undefined,
      sessionAllowanceTokens: sub.entitlements?.fiveHourTokenAllowance,
    });
    const minRequiredForNextRequest = Math.max(
      1,
      estimateRequestTokens({
        payload: nextRequestEstimate.payload,
        desiredOutputTokens: nextRequestEstimate.desiredOutputTokens,
        cachedFraction: nextRequestEstimate.cachedFraction,
        reasoningTokens: nextRequestEstimate.reasoningTokens,
        toolCallCount: nextRequestEstimate.toolCallCount,
        toolUsageTokensMetadata: nextRequestEstimate.toolUsageTokensMetadata,
      }).usage.totalTokens
    );

    const acct = core.accounts[sub.accountId];
    const isPaygAcct =
      acct !== undefined &&
      (acct.budget.billingModel === 'pay_as_you_go_api' ||
        typeof acct.budget.prepaidCreditBalanceUsd === 'number');

    if (!isPaygAcct && diag.weeklyPool && diag.weeklyPool.remainingTokens < minRequiredForNextRequest) {
      const availTok = Math.max(0, Math.round(diag.weeklyPool.remainingTokens));
      recordIssue({
        code: 'weekly_quota_insufficient',
        owningSystem: 'ai_provider_quota',
        resourceCategory: 'model_token_quota',
        budgetCategory: 'none',
        ownerId: sub.accountId,
        ownerLabel: accountLabel,
        entityId: setup.mainModelId,
        entityLabel: model?.officialName ?? setup.mainModelId,
        requiredAmount: minRequiredForNextRequest,
        availableAmount: availTok,
        shortfall: Math.max(0, minRequiredForNextRequest - availTok),
        unit: 'tokens',
        retryable: true,
        suggestedAction: 'wait_quota_reset',
        severity: 'error',
      });
    }
    if (!isPaygAcct && diag.sessionPool && diag.sessionPool.remainingTokens < minRequiredForNextRequest) {
      const availTok = Math.max(0, Math.round(diag.sessionPool.remainingTokens));
      recordIssue({
        code: 'session_quota_insufficient',
        owningSystem: 'ai_provider_quota',
        resourceCategory: 'model_token_quota',
        budgetCategory: 'none',
        ownerId: sub.accountId,
        ownerLabel: accountLabel,
        entityId: setup.mainModelId,
        entityLabel: model?.officialName ?? setup.mainModelId,
        requiredAmount: minRequiredForNextRequest,
        availableAmount: availTok,
        shortfall: Math.max(0, minRequiredForNextRequest - availTok),
        unit: 'tokens',
        retryable: true,
        suggestedAction: 'wait_quota_reset',
        severity: 'error',
      });
    }

    const runningOnSameAcct = existingProjects.filter(
      (p) =>
        (p.accountId === sub.accountId || p.subscriptionInstanceId === sub.id) &&
        p.state !== 'completed' &&
        p.state !== 'cancelled' &&
        p.state !== 'failed'
    ).length;
    if (acct && runningOnSameAcct >= Math.max(1, acct.maxConcurrency * 2)) {
      recordIssue({
        code: 'account_concurrency_saturated',
        owningSystem: 'project_orchestrator',
        resourceCategory: 'agent_capacity',
        budgetCategory: 'none',
        ownerId: acct.id,
        ownerLabel: accountLabel,
        requiredAmount: 1,
        availableAmount: 0,
        shortfall: 1,
        unit: 'slots',
        retryable: true,
        suggestedAction: 'switch_ai_account',
        severity: 'warning',
      });
    }

    // Separate API Prepaid Credit verification for Pay-As-You-Go API accounts.
    // Like token-quota preflight (which checks minRequiredForNextRequest rather than multi-day totals),
    // verify the account has enough prepaid credit & monthly cap headroom to start the next request.
    const nextRequestCostUsd = Math.max(
      0.01,
      Math.round(
        (((minRequiredForNextRequest * 0.72) / 1_000_000) * inP +
          ((minRequiredForNextRequest * 0.28) / 1_000_000) * outP) *
          10_000
      ) / 10_000
    );
    if (isPayg && acct && canonical) {
      const availPrepaid = availablePrepaidUsd ?? 0;
      if (availPrepaid < nextRequestCostUsd) {
        const requiredStartUsd = Math.max(nextRequestCostUsd, 0.01);
        recordIssue({
          code: 'insufficient_prepaid_credits',
          owningSystem: 'ai_provider_billing',
          resourceCategory: 'api_prepaid_credit',
          budgetCategory: 'api_prepaid_credit',
          ownerId: acct.id,
          ownerLabel: accountLabel,
          entityId: setup.targetProductId ?? setup.ideaId,
          entityLabel: setup.title,
          requiredAmount: requiredStartUsd,
          availableAmount: availPrepaid,
          shortfall: Math.max(0, Math.round((requiredStartUsd - availPrepaid) * 10_000) / 10_000),
          unit: 'usd',
          retryable: true,
          suggestedAction: 'open_ai_billing',
          severity: 'error',
        });
      }
      if (canonical.restrictions.monthlySpendingCapUsd != null) {
        const remainingCap = Math.max(
          0,
          Math.round(
            (canonical.restrictions.monthlySpendingCapUsd -
              canonical.restrictions.spentThisPeriodUsd) *
              10_000
          ) / 10_000
        );
        if (
          canonical.restrictions.spendingCapReached ||
          remainingCap < nextRequestCostUsd
        ) {
          recordIssue({
            code: 'monthly_spending_cap_reached',
            owningSystem: 'ai_provider_billing',
            resourceCategory: 'api_prepaid_credit',
            budgetCategory: 'api_prepaid_credit',
            ownerId: acct.id,
            ownerLabel: accountLabel,
            entityId: setup.targetProductId ?? setup.ideaId,
            entityLabel: setup.title,
            requiredAmount: nextRequestCostUsd,
            availableAmount: remainingCap,
            shortfall: Math.max(
              0,
              Math.round((nextRequestCostUsd - remainingCap) * 10_000) / 10_000
            ),
            unit: 'usd',
            retryable: true,
            suggestedAction: 'open_ai_billing',
            severity: 'error',
          });
        }
      }
    }
  }

  if (setup.teamRoles.length === 0) {
    recordIssue({
      code: 'no_agents_assigned',
      owningSystem: 'project_orchestrator',
      resourceCategory: 'agent_capacity',
      budgetCategory: 'none',
      entityId: setup.targetProductId ?? setup.ideaId,
      entityLabel: setup.title,
      retryable: true,
      suggestedAction: 'review_team_assignments',
      severity: 'error',
    });
  }

  const fallbackNextReqCostUsd = Math.max(
    0.01,
    Math.round(
      (((Math.max(10_000, Math.round(estimatedTokensMin * 0.02)) * 0.72) / 1_000_000) * inP +
        ((Math.max(10_000, Math.round(estimatedTokensMin * 0.02)) * 0.28) / 1_000_000) * outP) *
        10_000
    ) / 10_000
  );
  // Separate Product Development Project Budget check (ONLY when explicitly required or when an explicit custom cap cannot cover starting work)
  if (
    typeof setup.requiredDevelopmentBudgetUsd === 'number' &&
    setup.requiredDevelopmentBudgetUsd > 0
  ) {
    const allocatedDevBudget = Math.max(0, setup.budgetUsd);
    if (allocatedDevBudget < setup.requiredDevelopmentBudgetUsd) {
      recordIssue({
        code: 'project_budget_too_low',
        owningSystem: 'project_orchestrator',
        resourceCategory: 'development_budget',
        budgetCategory: 'development_project',
        entityId: setup.targetProductId ?? setup.ideaId,
        entityLabel: setup.title,
        requiredAmount: setup.requiredDevelopmentBudgetUsd,
        availableAmount: allocatedDevBudget,
        shortfall:
          Math.round((setup.requiredDevelopmentBudgetUsd - allocatedDevBudget) * 100) / 100,
        unit: 'usd',
        retryable: true,
        suggestedAction: 'adjust_development_budget',
        severity: 'error',
      });
    }
  } else if (isPayg && setup.budgetUsd > 0 && fallbackNextReqCostUsd > setup.budgetUsd) {
    recordIssue({
      code: 'project_budget_too_low',
      owningSystem: 'project_orchestrator',
      resourceCategory: 'development_budget',
      budgetCategory: 'development_project',
      entityId: setup.targetProductId ?? setup.ideaId,
      entityLabel: setup.title,
      requiredAmount: fallbackNextReqCostUsd,
      availableAmount: setup.budgetUsd,
      shortfall: Math.round((fallbackNextReqCostUsd - setup.budgetUsd) * 10_000) / 10_000,
      unit: 'usd',
      retryable: true,
      suggestedAction: 'adjust_development_budget',
      severity: 'error',
    });
  }

  const stageDurs = BALANCE.stageDurationsSimMinutes;
  const totalStageSimMin =
    (stageDurs.planning +
      stageDurs.research +
      stageDurs.design * 2 +
      stageDurs.architecture +
      stageDurs.implementationTask * tierCfg.subAgentWaves +
      stageDurs.codeReview +
      stageDurs.qa +
      stageDurs.packaging) *
    tierCfg.stageDurationScale;
  const estimatedSimHours = upgradePreview
    ? upgradePreview.estimatedSimHours
    : Math.round((totalStageSimMin / 60) * 10) / 10;

  return {
    ok: blockers.length === 0,
    blockers: Array.from(new Set(blockers)),
    issues: Array.from(issueMap.values()),
    estimatedTokensMin,
    estimatedTokensMax,
    optimisticTokens: estimatedTokensMin,
    expectedTokens: baseTokens,
    highReworkTokens: estimatedTokensMax,
    riskFactors: fullRanges.riskFactors,
    riskFactorsEn: fullRanges.riskFactorsEn,
    riskFactorsVi: fullRanges.riskFactorsVi,
    estimatedCostUsd,
    estimatedSimHours,
    parallelTasksCount: tierCfg.subAgentsPerWave,
    riskLevel:
      tier === 'complex_fullstack' || tier === 'medium_fullstack'
        ? 'high'
        : setup.qualityTarget >= 88 || tier === 'web_app'
        ? 'medium'
        : 'low',
    requiredHumanGates: getRequiredGatesForSetup(setup),
    isPaygAccount: isPayg,
    availablePrepaidCreditUsd: availablePrepaidUsd,
  };
}

function scheduleProjectStage(
  clock: GameClockState,
  project: StudioProject,
  stage: StudioProjectState,
  taskName: string,
  agentRole: ProjectAgentRole,
  durationSimMinutes: number,
  extraPayload?: Record<string, unknown>
): { ok: boolean; clock: GameClockState } {
  const res = scheduleActivity(clock, {
    id: `proj_act_${project.id}_${stage}_${
      extraPayload?.subKey ? `${String(extraPayload.subKey)}_` : ''
    }${clock.nextActivitySeq}`,
    type: extraPayload?.subAgentName ? 'subagent_task' : 'agent_task',
    lane: 'agent',
    title: `[${project.title}] ${taskName}`,
    durationSimMinutes,
    payload: {
      studioProjectId: project.id,
      stage,
      taskName,
      agentRole,
      summary: `${project.title}: ${taskName}`,
      ...(extraPayload ?? {}),
    },
  });
  return { ok: res.ok, clock: res.ok ? res.clock : clock };
}

/**
 * Determines targeted workflow stages for a versioned UpgradeProject so bug fixes,
 * performance patches, or UI/UX improvements don't repeat full scratch discovery.
 */
export function computeUpgradeWorkflowStages(
  categories: UpgradeImprovementCategory[],
  scope: 'mvp' | 'standard' | 'ambitious'
): StudioProjectState[] {
  const cats = categories.length > 0 ? categories : (['ui_ux'] as UpgradeImprovementCategory[]);
  const stages: StudioProjectState[] = ['planning'];
  if (cats.includes('content_business') || (cats.includes('new_features') && scope !== 'mvp')) {
    stages.push('research');
  }
  if (cats.includes('ui_ux') || cats.includes('new_features') || cats.includes('content_business')) {
    stages.push('design');
  }
  if (
    cats.includes('new_features') ||
    cats.includes('security_reliability') ||
    cats.includes('refactoring')
  ) {
    stages.push('architecture');
  }
  stages.push('implementation', 'qa', 'packaging');
  return stages;
}

export function previewUpgradeVersionIncrement(
  currentVersion: string,
  scope: 'mvp' | 'standard' | 'ambitious',
  categories: UpgradeImprovementCategory[]
): string {
  const cleaned = currentVersion.replace(/^v/i, '');
  const parts = cleaned.split('.').map((n) => parseInt(n, 10));
  const major = Number.isFinite(parts[0]) ? parts[0] : 1;
  const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
  const patch = Number.isFinite(parts[2]) ? parts[2] : 0;
  if (scope === 'ambitious') return `v${major + 1}.0.0`;
  if (categories.includes('new_features')) return `v${major}.${minor + 1}.0`;
  if (
    (categories.includes('ui_ux') || categories.includes('content_business')) &&
    scope === 'standard'
  ) {
    return `v${major}.${minor + 1}.0`;
  }
  return `v${major}.${minor}.${patch + 1}`;
}

export function computeUpgradeEstimatePreview(params: {
  currentVersion: string;
  category: StudioIdeaCategory;
  categories: UpgradeImprovementCategory[];
  scope: 'mvp' | 'standard' | 'ambitious';
  teamRolesCount?: number;
  skills?: Record<SkillId, SkillState>;
  academy?: AcademyEfficiencyInput;
}): {
  targetVersion: string;
  workflowStages: StudioProjectState[];
  estimatedTokensMin: number;
  estimatedTokensMax: number;
  estimatedSimHours: number;
} {
  const workflowStages = computeUpgradeWorkflowStages(params.categories, params.scope);
  const fullRanges = computePreflightTokenRanges({
    scope: params.scope,
    category: params.category,
    complexityTier: resolveComplexityTier(params.scope, params.category),
    teamRolesCount: params.teamRolesCount ?? 4,
    skills: params.skills,
    academy: params.academy,
  });
  // Targeted upgrades consume 22%-55% of full scratch project based on workflow stage count & scope
  const stageRatio = Math.min(
    0.72,
    Math.max(0.22, workflowStages.length / 7 * (params.scope === 'mvp' ? 0.52 : params.scope === 'standard' ? 0.72 : 0.9))
  );
  const estimatedTokensMin = Math.round(fullRanges.optimisticTokens * stageRatio);
  const estimatedTokensMax = Math.round(fullRanges.expectedTokens * stageRatio * 1.15);
  const estimatedSimHours = Math.max(
    1.5,
    Math.round(workflowStages.length * (params.scope === 'mvp' ? 0.85 : params.scope === 'standard' ? 1.25 : 1.75) * 10) / 10
  );
  return {
    targetVersion: previewUpgradeVersionIncrement(
      params.currentVersion,
      params.scope,
      params.categories
    ),
    workflowStages,
    estimatedTokensMin,
    estimatedTokensMax,
    estimatedSimHours,
  };
}

function resolveStageTurnsForProject(
  project: StudioProject,
  stage: StudioProjectState,
  turnsOverride?: number
): number {
  const tier = resolveComplexityTier(project.scope, project.category, project.complexityTier);
  const tierCfg = getEffectiveProjectComplexity(tier);
  let defaultTurns = Math.max(1, tierCfg.turnsPerStep ?? 1);
  if (project.upgradeMeta) {
    if (stage === 'planning' || stage === 'research' || stage === 'architecture') {
      defaultTurns = 1;
    } else if (stage === 'design') {
      defaultTurns = project.upgradeMeta.improvementCategories.includes('ui_ux') ? 2 : 1;
    } else if (stage === 'implementation') {
      defaultTurns = Math.max(
        1,
        Math.min(
          3,
          Math.ceil(
            defaultTurns *
              (project.scope === 'mvp' ? 0.35 : project.scope === 'standard' ? 0.55 : 0.8)
          )
        )
      );
    } else {
      defaultTurns = Math.max(1, Math.min(2, Math.ceil(defaultTurns * 0.4)));
    }
  }
  return typeof turnsOverride === 'number' && turnsOverride >= 1
    ? Math.min(defaultTurns, Math.round(turnsOverride))
    : defaultTurns;
}

function recomputeGroundedDemoQuality(
  project: StudioProject,
  academyState?: PlayerAcademyState,
  skills?: Record<SkillId, SkillState>,
  modelCapabilityScore = 82
): StudioProject {
  if (!isDemoEdition()) return project;
  const criticalDefects = (project.defects ?? []).filter(
    (d) => !d.resolved && d.severity === 'critical'
  ).length;
  const breakdown = evaluateGroundedProjectQuality({
    academy: academyState,
    skills,
    scope: project.scope,
    priority: project.priority,
    modelCapabilityScore,
    openDefects: project.openDefects,
    criticalDefects,
    knownLimitations: project.knownLimitations,
    contextFocusMode: project.contextFocusMode,
    appliedDecisions: project.appliedDecisions ?? [],
    pmfScore: project.productStrategy?.lastPmfEvaluation?.score,
    isUpgrade: Boolean(project.upgradeMeta || project.targetProductId),
    upgradeCategories: project.upgradeMeta?.improvementCategories,
    previousQualityScore: project.previousQualityScore,
  });
  return {
    ...project,
    qualityScore: breakdown.overallScore,
    qualityBreakdown: breakdown,
    appliedCompetencies: breakdown.appliedCompetencies,
  };
}

export function createAndStartStudioProject(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  setup: ProjectSetupConfig;
  quotaNowMs: number;
}):
  | { ok: true; nextProjects: StudioProject[]; nextClock: GameClockState; project: StudioProject }
  | { ok: false; blockers: string[]; issues: StructuredValidationIssue[] } {
  const preflight = evaluateProjectPreflight(
    params.aiCore,
    params.setup,
    params.projects,
    params.quotaNowMs
  );
  if (!preflight.ok) {
    return { ok: false, blockers: preflight.blockers, issues: preflight.issues };
  }

  const idea = STUDIO_IDEA_CATALOG.find((i) => i.id === params.setup.ideaId);
  const complexityTier = resolveComplexityTier(
    params.setup.scope,
    params.setup.category,
    params.setup.complexityTier
  );
  const tierCfg = getEffectiveProjectComplexity(complexityTier);
  const defaultMonetization: ProjectMonetizationChoice =
    params.setup.monetizationModel ??
    (params.setup.category === 'website' || params.setup.category === 'content_system'
      ? 'advertising'
      : params.setup.category === 'automation_tool' ||
        params.setup.category === 'data_analysis' ||
        params.setup.category === 'research_product'
      ? 'saas'
      : params.setup.category === 'mobile_app' || params.setup.category === 'game'
      ? 'subscription'
      : params.setup.category === 'marketing_campaign'
      ? 'b2b_service'
      : 'one_time');

  const projectId = `sproj_${params.clock.simEpochMs}_${params.projects.length + 1}`;
  const estimatedRewardMoney =
    defaultMonetization === 'b2b_service' ? tierCfg.baseHandoverFee : 0;

  const resolvedAccountId =
    params.setup.accountId ||
    params.aiCore.subscriptions?.[params.setup.subscriptionInstanceId]?.accountId ||
    '';

  const initCtx = createInitialProjectContextState(
    params.setup.scope,
    params.setup.skills,
    params.setup.academy,
    complexityTier
  );
  if (params.setup.upgradeMeta?.existingFilesSnapshot?.length) {
    initCtx.accumulatedArtifacts = Array.from(
      new Set([
        ...params.setup.upgradeMeta.existingFilesSnapshot,
        ...initCtx.accumulatedArtifacts,
      ])
    ).slice(-24);
  }

  const resolvedUpgradeMeta: ProjectUpgradeMeta | undefined = params.setup.upgradeMeta
    ? {
        parentProductId: params.setup.upgradeMeta.parentProductId,
        sourceProjectId: params.setup.upgradeMeta.sourceProjectId ?? '',
        parentVersionId: params.setup.upgradeMeta.parentVersionId ?? '',
        parentVersionNumber: params.setup.upgradeMeta.parentVersionNumber ?? 'v1.0.0',
        targetVersionNumber:
          params.setup.upgradeMeta.targetVersionNumber ??
          previewUpgradeVersionIncrement(
            params.setup.upgradeMeta.parentVersionNumber ?? 'v1.0.0',
            params.setup.scope,
            params.setup.upgradeMeta.improvementCategories
          ),
        changeRequestId:
          params.setup.upgradeMeta.changeRequestId ?? `cr_${params.clock.simEpochMs}`,
        improvementCategories: params.setup.upgradeMeta.improvementCategories,
        improvementDescription: params.setup.upgradeMeta.improvementDescription,
        acceptanceCriteria: params.setup.upgradeMeta.acceptanceCriteria ?? [
          params.setup.upgradeMeta.improvementDescription,
          'Verify existing features pass regression checks',
        ],
        existingFilesSnapshot: params.setup.upgradeMeta.existingFilesSnapshot ?? [],
        workflowStages: computeUpgradeWorkflowStages(
          params.setup.upgradeMeta.improvementCategories,
          params.setup.scope
        ),
      }
    : undefined;

  const project: StudioProject = {
    id: projectId,
    ideaId: params.setup.ideaId,
    title: params.setup.title.trim() || idea?.title || 'Custom AI Product',
    category: params.setup.category,
    taskCategory: idea?.taskCategory ?? 'coding',
    vision: params.setup.vision,
    targetAudience: params.setup.targetAudience,
    mainProblem: params.setup.mainProblem,
    coreFeatures: [...params.setup.coreFeatures],
    productStrategy: params.setup.productStrategy?.configured
      ? {
          ...params.setup.productStrategy,
          selectedFeatures: params.setup.productStrategy.selectedFeatures.map((f) => ({ ...f })),
          // Features ONLY become delivered once implementation + QA actually complete!
          deliveredFeatureIds: [...(params.setup.productStrategy.deliveredFeatureIds ?? [])],
        }
      : undefined,
    featureSpecs: buildFeatureSpecifications(
      params.setup.coreFeatures,
      params.setup.category,
      params.setup.scope,
      'planned'
    ),
    visualDirection: params.setup.visualDirection,
    priority: params.setup.priority,
    scope: params.setup.scope,
    complexityTier,
    monetizationModel: defaultMonetization,
    executionMode: 'guided',
    qualityTarget: params.setup.qualityTarget,
    deadlineSimMs:
      params.clock.simEpochMs + Math.max(2, params.setup.deadlineDays) * 86_400_000,
    budgetUsd: params.setup.budgetUsd,
    providerId: params.setup.providerId,
    accountId: resolvedAccountId,
    subscriptionInstanceId: params.setup.subscriptionInstanceId,
    mainModelId: params.setup.mainModelId,
    fallbackModelId: params.setup.fallbackModelId ?? null,
    useRouterPolicy: isDemoEdition()
      ? false
      : isRouterAutomatic(params.aiCore)
      ? !params.setup.manualAccountOverride
      : params.setup.useRouterPolicy,
    manualAccountOverride: params.setup.manualAccountOverride,
    autonomyMode: params.setup.autonomyMode,
    teamRoles: [...params.setup.teamRoles],
    state: 'planning',
    waitingReason: null,
    progressPct: 4,
    activeGate: null,
    pauseInfo: null,
    originalProviderSnapshot: createProviderAssignmentSnapshot(
      params.aiCore,
      {
        providerId: params.setup.providerId,
        accountId: resolvedAccountId,
        subscriptionInstanceId: params.setup.subscriptionInstanceId,
        mainModelId: params.setup.mainModelId,
      },
      params.clock.simEpochMs,
      'active'
    ),
    providerHistory: [],
    providerRecoveryReason: null,
    interruptedTask: null,
    lastAutoResumeAttemptAtSimMs: null,
    consecutiveImmediatePauses: 0,
    revisionCount: 0,
    openDefects: 0,
    knownLimitations: 0,
    qaStatus: 'pending',
    defects: [],
    contextState: initCtx,
    contextFocusMode: params.setup.contextFocusMode ?? 'auto',
    wastedInefficiencyTokens: 0,
    stageWave: 1,
    totalWavesInStage: 1,
    implWave: 1,
    implWavesTotal: tierCfg.subAgentWaves,
    targetProductId: params.setup.targetProductId ?? resolvedUpgradeMeta?.parentProductId ?? null,
    upgradeMeta: resolvedUpgradeMeta,
    learningHintsTriggered: [],
    qualityScore: 72,
    appliedDecisions: [],
    previousQualityScore: params.setup.previousQualityScore,
    estimatedRewardMoney,
    revenueEarned: 0,
    netProfit: 0,
    totalTokensUsed: 0,
    totalCostUsd: 0,
    requestIds: [],
    timeline: [],
    subTasksTotal: Math.max(
      tierCfg.subAgentsPerWave,
      Math.round(
        tierCfg.subAgentsPerWave *
          computeFeatureWorkloadMultipliers(params.setup.productStrategy).qaComplexityMultiplier
      )
    ),
    subTasksDone: 0,
    createdAtSimMs: params.clock.simEpochMs,
    settledToEconomy: false,
  };

  const initModelCap = params.aiCore.models[params.setup.mainModelId]?.capabilities?.coding ?? 82;
  const groundedProject = recomputeGroundedDemoQuality(
    project,
    params.setup.academyState,
    params.setup.skills,
    initModelCap
  );

  const planTaskTitle = resolvedUpgradeMeta
    ? `Inspect Existing Codebase & Scope ${resolvedUpgradeMeta.targetVersionNumber}: ${resolvedUpgradeMeta.improvementDescription.slice(0, 48)}`
    : 'Product Discovery & Requirements Analysis';
  const planMins = Math.max(
    12,
    Math.round(
      BALANCE.stageDurationsSimMinutes.planning *
        tierCfg.stageDurationScale *
        (resolvedUpgradeMeta ? 0.55 : 1)
    )
  );
  const scheduled = scheduleProjectStage(
    params.clock,
    groundedProject,
    'planning',
    planTaskTitle,
    'planner',
    planMins
  );
  const startedAct = scheduled.clock.scheduledActivities[scheduled.clock.scheduledActivities.length - 1];
  const initArt = getWorkspaceArtifactForStage(groundedProject, 'planning', 'planner');
  const hydratedProject = appendProjectWorkspaceRecords(groundedProject, {
    events: [
      {
        id: `ev_${startedAct?.id ?? `init_${projectId}`}_start`,
        projectId: project.id,
        taskId: `${startedAct?.id ?? projectId}_planning`,
        agentId: 'planner',
        agentRole: 'planner',
        executionId: startedAct?.id ?? `init_${projectId}`,
        stage: 'planning',
        eventType: 'started',
        timestamp: params.clock.simEpochMs,
        status: 'in_progress',
        summary: 'Planner started analyzing requirements & project structure',
        artifactPath: initArt.path,
      },
    ],
    files: [
      {
        path: initArt.path,
        language: initArt.language,
        operation: 'created',
        lastModifiedSimMs: params.clock.simEpochMs,
        agentRole: 'planner',
        stage: 'planning',
        snippet: initArt.snippet,
      },
    ],
  });

  return {
    ok: true,
    project: hydratedProject,
    nextClock: scheduled.clock,
    nextProjects: [hydratedProject, ...params.projects],
  };
}

export function makeGateForType(
  project: StudioProject,
  gateType: HumanGateType,
  locale: Locale = 'en'
): HumanGateContext {
  const idea = STUDIO_IDEA_CATALOG.find((i) => i.id === project.ideaId);
  const pick = (enStr: string, viStr: string) => (isVietnameseLocale(locale) ? viStr : enStr);

  if (gateType === 'requirements_review') {
    const titleEn = 'Requirements & Scope Approval';
    const titleVi = 'Duyệt Yêu cầu & Phạm vi (Requirements Approval)';
    const summaryEn = `Planner prepared a specification for "${project.title}" with ${project.coreFeatures.length} core features.`;
    const summaryVi = `Planner đã đề xuất đặc tả cho "${project.title}" với ${project.coreFeatures.length} tính năng chính.`;
    return {
      gateType,
      title: pick(titleEn, titleVi),
      titleEn,
      titleVi,
      summary: pick(summaryEn, summaryVi),
      summaryEn,
      summaryVi,
      proposedFeatures: project.coreFeatures,
      options: [
        {
          id: 'approve',
          label: pick('Approve Current Scope', 'Phê duyệt phạm vi hiện tại'),
          labelEn: 'Approve Current Scope',
          labelVi: 'Phê duyệt phạm vi hiện tại',
          impactSummary: pick('Proceed along the planned roadmap', 'Tiếp tục đúng lộ trình ban đầu'),
          impactSummaryEn: 'Proceed along the planned roadmap',
          impactSummaryVi: 'Tiếp tục đúng lộ trình ban đầu',
        },
        {
          id: 'add_feature',
          label: pick('Add Stretch Feature (+Scope / +Reward)', 'Thêm tính năng nâng cao (+Scope / +Reward)'),
          labelEn: 'Add Stretch Feature (+Scope / +Reward)',
          labelVi: 'Thêm tính năng nâng cao (+Scope / +Reward)',
          impactSummary: pick(
            '+15% product value, uses additional development tokens',
            '+15% giá trị sản phẩm, tiêu tốn thêm token phát triển'
          ),
          impactSummaryEn: '+15% product value, uses additional development tokens',
          impactSummaryVi: '+15% giá trị sản phẩm, tiêu tốn thêm token phát triển',
        },
        {
          id: 'trim_scope',
          label: pick('Trim Scope for Faster Delivery', 'Tinh gọn để giao nhanh (Trim Scope)'),
          labelEn: 'Trim Scope for Faster Delivery',
          labelVi: 'Tinh gọn để giao nhanh (Trim Scope)',
          impactSummary: pick(
            'Lowers defect risk and saves tokens, but reduces reward by 10%',
            'Giảm rủi ro lỗi và tiết kiệm token nhưng thưởng -10%'
          ),
          impactSummaryEn: 'Lowers defect risk and saves tokens, but reduces reward by 10%',
          impactSummaryVi: 'Giảm rủi ro lỗi và tiết kiệm token nhưng thưởng -10%',
        },
      ],
    };
  }

  if (gateType === 'design_approval') {
    const dirs = idea?.designDirections ?? [
      {
        id: 'dir_1',
        label: 'Thẩm mỹ Hiện đại',
        labelEn: 'Modern Aesthetic',
        summary: 'Bố cục sạch sẽ, trực quan.',
        summaryEn: 'Clean, intuitive layout.',
        qualityDelta: 5,
        uxDelta: 5,
      },
      {
        id: 'dir_2',
        label: 'Ấm áp Tương tác cao',
        labelEn: 'Warm & Interactive',
        summary: 'Thân thiện với người mới.',
        summaryEn: 'Approachable and welcoming for first-time users.',
        qualityDelta: 4,
        uxDelta: 7,
      },
    ];
    const titleEn = 'Design Direction Approval';
    const titleVi = 'Chọn Hướng Thiết kế (Design Direction Approval)';
    const summaryEn = `UI/UX Designer prepared ${dirs.length} visual directions for "${project.title}".`;
    const summaryVi = `UI/UX Designer đã chuẩn bị ${dirs.length} phương án giao diện cho "${project.title}".`;
    return {
      gateType,
      title: pick(titleEn, titleVi),
      titleEn,
      titleVi,
      summary: pick(summaryEn, summaryVi),
      summaryEn,
      summaryVi,
      options: [
        ...dirs.map((dir) => {
          const lEn = `${dir.labelEn}: ${dir.summaryEn}`;
          const lVi = `${dir.label}: ${dir.summary}`;
          const impEn = `Quality +${dir.qualityDelta}, UX +${dir.uxDelta}`;
          const impVi = `Chất lượng +${dir.qualityDelta}, Trải nghiệm +${dir.uxDelta}`;
          return {
            id: `design_${dir.id}`,
            label: pick(lEn, lVi),
            labelEn: lEn,
            labelVi: lVi,
            impactSummary: pick(impEn, impVi),
            impactSummaryEn: impEn,
            impactSummaryVi: impVi,
          };
        }),
        {
          id: 'revise_design',
          label: pick('Request Another Design Pass', 'Yêu cầu Designer tinh chỉnh thêm'),
          labelEn: 'Request Another Design Pass',
          labelVi: 'Yêu cầu Designer tinh chỉnh thêm',
          impactSummary: pick(
            'Refines UX flow & visual polish using UI/UX Foundations',
            'Tinh chỉnh luồng UX & giao diện với kiến thức Nền tảng UI/UX'
          ),
          impactSummaryEn: 'Refines UX flow & visual polish using UI/UX Foundations',
          impactSummaryVi: 'Tinh chỉnh luồng UX & giao diện với kiến thức Nền tảng UI/UX',
        },
        {
          id: 'polish_hierarchy',
          label: pick('Apply Visual Hierarchy & Contrast Polish', 'Tinh chỉnh Phân cấp Thị giác & Tương phản'),
          labelEn: 'Apply Visual Hierarchy & Contrast Polish',
          labelVi: 'Tinh chỉnh Phân cấp Thị giác & Tương phản',
          impactSummary: pick(
            'Applies Visual Hierarchy mastery for clear scanability & 5★ UX navigation',
            'Áp dụng Phân cấp Thị giác giúp bố cục rõ ràng và nâng chuẩn điều hướng 5★'
          ),
          impactSummaryEn: 'Applies Visual Hierarchy mastery for clear scanability & 5★ UX navigation',
          impactSummaryVi: 'Áp dụng Phân cấp Thị giác giúp bố cục rõ ràng và nâng chuẩn điều hướng 5★',
        },
      ],
    };
  }

  if (gateType === 'architecture_review') {
    const titleEn = 'System Architecture Approval';
    const titleVi = 'Duyệt Kiến trúc Hệ thống (Architecture Approval)';
    const summaryEn = `System Architect completed module boundaries & API schemas for ${project.scope.toUpperCase()} scope.`;
    const summaryVi = `System Architect hoàn tất sơ đồ module & API cho phạm vi ${project.scope}.`;
    return {
      gateType,
      title: pick(titleEn, titleVi),
      titleEn,
      titleVi,
      summary: pick(summaryEn, summaryVi),
      summaryEn,
      summaryVi,
      options: [
        {
          id: 'approve',
          label: pick(
            'Approve Architecture & Launch 3 Parallel Sub-Agents',
            'Phê duyệt kiến trúc & triển khai song song 3 Sub-Agent'
          ),
          labelEn: 'Approve Architecture & Launch 3 Parallel Sub-Agents',
          labelVi: 'Phê duyệt kiến trúc & triển khai song song 3 Sub-Agent',
          impactSummary: pick(
            'Starts Frontend, Backend/Logic, and Integration tracks in parallel',
            'Khởi chạy Frontend + Backend/Logic + Integration song song'
          ),
          impactSummaryEn: 'Starts Frontend, Backend/Logic, and Integration tracks in parallel',
          impactSummaryVi: 'Khởi chạy Frontend + Backend/Logic + Integration song song',
        },
        {
          id: 'harden_arch',
          label: pick('Harden Architecture Reliability', 'Tăng cường độ ổn định kiến trúc'),
          labelEn: 'Harden Architecture Reliability',
          labelVi: 'Tăng cường độ ổn định kiến trúc',
          impactSummary: pick(
            '+5 quality score, reduces defect risk during QA',
            '+5 chất lượng, giảm nguy cơ bug ở bước QA'
          ),
          impactSummaryEn: '+5 quality score, reduces defect risk during QA',
          impactSummaryVi: '+5 chất lượng, giảm nguy cơ bug ở bước QA',
        },
      ],
    };
  }

  if (gateType === 'milestone_review') {
    const titleEn = 'Implementation Milestone Review';
    const titleVi = 'Đánh giá Cột mốc Thực thi (Implementation Milestone)';
    const summaryEn = `3 Sub-Agents finished core implementation. Provisional quality: ${project.qualityScore}/100.`;
    const summaryVi = `3 Sub-Agent đã hoàn tất mã nguồn cốt lõi. Chất lượng tạm tính: ${project.qualityScore}/100.`;
    return {
      gateType,
      title: pick(titleEn, titleVi),
      titleEn,
      titleVi,
      summary: pick(summaryEn, summaryVi),
      summaryEn,
      summaryVi,
      currentQualityScore: project.qualityScore,
      options: [
        {
          id: 'approve',
          label: pick('Proceed to QA Testing', 'Chuyển sang Kiểm thử QA'),
          labelEn: 'Proceed to QA Testing',
          labelVi: 'Chuyển sang Kiểm thử QA',
          impactSummary: pick('Begin automated & manual QA verification', 'Bắt đầu kiểm thử chất lượng'),
          impactSummaryEn: 'Begin automated & manual QA verification',
          impactSummaryVi: 'Bắt đầu kiểm thử chất lượng',
        },
        {
          id: 'refactor_code',
          label: pick('Request Coder Refactor Pass', 'Yêu cầu Coder tối ưu lại (Revise)'),
          labelEn: 'Request Coder Refactor Pass',
          labelVi: 'Yêu cầu Coder tối ưu lại (Revise)',
          impactSummary: pick(
            'Uses 1 extra coding turn to raise quality by +5',
            'Tốn thêm 1 lượt AI lập trình để tăng chất lượng +5'
          ),
          impactSummaryEn: 'Uses 1 extra coding turn to raise quality by +5',
          impactSummaryVi: 'Tốn thêm 1 lượt AI lập trình để tăng chất lượng +5',
        },
      ],
    };
  }

  if (gateType === 'qa_review') {
    const titleEn = 'QA Verification Review';
    const titleVi = 'Nghiệm thu Kiểm thử QA (QA Review)';
    const summaryEn =
      project.openDefects > 0
        ? `QA & Reviewer detected ${project.openDefects} open issues. Fix all issues or ship with known limitations?`
        : `QA passed with 0 critical defects (Quality: ${project.qualityScore}/100).`;
    const summaryVi =
      project.openDefects > 0
        ? `QA & Reviewer phát hiện ${project.openDefects} lỗi tiềm ẩn. Bạn muốn sửa triệt để hay phát hành kèm giới hạn?`
        : `QA đã kiểm thử xong với 0 lỗi nghiêm trọng (Chất lượng: ${project.qualityScore}/100).`;
    return {
      gateType,
      title: pick(titleEn, titleVi),
      titleEn,
      titleVi,
      summary: pick(summaryEn, summaryVi),
      summaryEn,
      summaryVi,
      defectCount: project.openDefects,
      currentQualityScore: project.qualityScore,
      options: [
        ...(project.openDefects > 0
          ? [
              {
                id: 'request_fixes',
                label: pick(
                  `Fix All ${project.openDefects} Issues (Revising)`,
                  `Sửa toàn bộ ${project.openDefects} lỗi (Revising)`
                ),
                labelEn: `Fix All ${project.openDefects} Issues (Revising)`,
                labelVi: `Sửa toàn bộ ${project.openDefects} lỗi (Revising)`,
                impactSummary: pick(
                  'Resolves defects (+8 quality), uses additional bug-fix AI turns',
                  'Khắc phục lỗi (+8 chất lượng), tốn thêm lượt AI sửa lỗi'
                ),
                impactSummaryEn: 'Resolves defects (+8 quality), uses additional bug-fix AI turns',
                impactSummaryVi: 'Khắc phục lỗi (+8 chất lượng), tốn thêm lượt AI sửa lỗi',
              },
              {
                id: 'accept_limitations',
                label: pick('Accept Known Limitations & Continue', 'Chấp nhận giới hạn & tiếp tục'),
                labelEn: 'Accept Known Limitations & Continue',
                labelVi: 'Chấp nhận giới hạn & tiếp tục',
                impactSummary: pick(
                  'Saves tokens but reduces final quality (-7)',
                  'Không tốn thêm token nhưng giảm chất lượng cuối (-7)'
                ),
                impactSummaryEn: 'Saves tokens but reduces final quality (-7)',
                impactSummaryVi: 'Không tốn thêm token nhưng giảm chất lượng cuối (-7)',
              },
            ]
          : []),
        {
          id: 'approve_qa',
          label: pick('Approve QA Sign-Off', 'Xác nhận vượt qua QA'),
          labelEn: 'Approve QA Sign-Off',
          labelVi: 'Xác nhận vượt qua QA',
          impactSummary: pick(
            'Advance to final product acceptance gate',
            'Chuyển sang cổng nghiệm thu bàn giao cuối'
          ),
          impactSummaryEn: 'Advance to final product acceptance gate',
          impactSummaryVi: 'Chuyển sang cổng nghiệm thu bàn giao cuối',
        },
        {
          id: 'deep_qa_audit',
          label: pick('Run Deep QA Regression Audit', 'Chạy Kiểm thử Hồi quy Sâu (Deep QA)'),
          labelEn: 'Run Deep QA Regression Audit',
          labelVi: 'Chạy Kiểm thử Hồi quy Sâu (Deep QA)',
          impactSummary: pick(
            'Eliminates edge-case regressions using Technical Foundations + Web DOM mastery',
            'Loại bỏ lỗi hồi quy ẩn với kiến thức Lập trình + Cấu trúc Web DOM'
          ),
          impactSummaryEn: 'Eliminates edge-case regressions using Technical Foundations + Web DOM mastery',
          impactSummaryVi: 'Loại bỏ lỗi hồi quy ẩn với kiến thức Lập trình + Cấu trúc Web DOM',
        },
      ],
    };
  }

  const titleEn = 'Final Product Acceptance';
  const titleVi = 'Phê duyệt Bàn giao Cuối (Final Product Acceptance)';
  const summaryEn = `Product "${project.title}" scored ${project.qualityScore}/100 (open defects: ${project.openDefects}). Confirm delivery to collect payout and register it in My Products.`;
  const summaryVi = `Sản phẩm "${project.title}" đạt ${project.qualityScore}/100 (lỗi mở: ${project.openDefects}). Xác nhận bàn giao để nhận thanh toán.`;
  return {
    gateType: 'final_review',
    title: pick(titleEn, titleVi),
    titleEn,
    titleVi,
    summary: pick(summaryEn, summaryVi),
    summaryEn,
    summaryVi,
    defectCount: project.openDefects,
    currentQualityScore: project.qualityScore,
    options: [
      {
        id: 'approve_final',
        label: pick('Accept & Deliver Product', 'Chấp nhận & Bàn giao Sản phẩm'),
        labelEn: 'Accept & Deliver Product',
        labelVi: 'Chấp nhận & Bàn giao Sản phẩm',
        impactSummary: pick(
          `Collect ~$${project.estimatedRewardMoney} delivery payout & register in My Products`,
          `Thu doanh thu ~$${project.estimatedRewardMoney} & đăng ký vào My Products`
        ),
        impactSummaryEn: `Collect ~$${project.estimatedRewardMoney} delivery payout & register in My Products`,
        impactSummaryVi: `Thu doanh thu ~$${project.estimatedRewardMoney} & đăng ký vào My Products`,
      },
      {
        id: 'final_polish',
        label: pick('Run Final Packaging & Polish', 'Đóng gói & Tinh chỉnh lần cuối'),
        labelEn: 'Run Final Packaging & Polish',
        labelVi: 'Đóng gói & Tinh chỉnh lần cuối',
        impactSummary: pick(
          '+4 quality score, runs 1 Packaging & Release Notes AI turn',
          '+4 điểm chất lượng, chạy 1 lượt AI Packaging & Release notes'
        ),
        impactSummaryEn: '+4 quality score, runs 1 Packaging & Release Notes AI turn',
        impactSummaryVi: '+4 điểm chất lượng, chạy 1 lượt AI Packaging & Release notes',
      },
    ],
  };
}

function generateDefectsForStage(
  project: StudioProject,
  capScore: number,
  skills?: Record<SkillId, SkillState>,
  academy?: AcademyEfficiencyInput
): ProjectDefect[] {
  const aiLvl = skills?.ai?.level ?? 5;
  const designLvl = skills?.design?.level ?? 5;
  const techLvl = skills?.technical?.level ?? 5;
  const testLvl = skills?.product?.level ?? techLvl;
  const testBonus = academy?.testingDetectionBonus ?? 0;

  // Higher skills/model quality sharply reduce defect likelihood, never magic zero on complex scopes
  const riskScore =
    (project.scope === 'ambitious' ? 28 : project.scope === 'standard' ? 16 : 8) +
    (capScore < 82 ? 12 : capScore < 90 ? 5 : 0) +
    (project.contextState?.technicalDebt ?? 0) * 6 -
    Math.min(18, (techLvl + testLvl + aiLvl) * 0.35 + testBonus * 25);

  const count =
    riskScore <= 6 ? 0 : riskScore <= 16 ? 1 : riskScore <= 28 ? 2 : 3;

  const catalog: Array<{ cat: DefectCategory; sev: ProjectDefect['severity']; title: string }> = [
    {
      cat: 'responsive',
      sev: designLvl < 12 ? 'major' : 'minor',
      title: 'Layout shifts & spacing drift on narrow viewports',
    },
    {
      cat: 'logic',
      sev: techLvl < 12 && project.scope !== 'mvp' ? 'critical' : 'major',
      title: 'State synchronization race across rapid actions',
    },
    {
      cat: 'accessibility',
      sev: 'minor',
      title: 'Missing focus ring & ARIA labels on interactive controls',
    },
    {
      cat: 'security',
      sev: project.scope === 'ambitious' && techLvl < 18 ? 'critical' : 'major',
      title: 'Unvalidated user payload edge case in input handler',
    },
  ];

  return catalog.slice(0, count).map((item, i) => ({
    id: `def_${project.id}_${project.revisionCount}_${i + 1}`,
    category: item.cat,
    severity: item.sev,
    title: item.title,
    stageFound: 'qa',
    resolved: false,
    attempts: 0,
  }));
}

function executeProjectRequestOnCore(params: {
  aiCore: AiCoreState;
  project: StudioProject;
  stage: StudioProjectState;
  taskName: string;
  agentRole: ProjectAgentRole;
  subAgentName?: string;
  taskId?: string;
  activityId?: string;
  desiredOutputTokens: number;
  turnsOverride?: number;
  scheduledSpanSimMinutes?: number;
  simEpochMs: number;
  quotaNowMs: number;
  skills?: Record<SkillId, SkillState>;
}): {
  accepted: boolean;
  nextAiCore: AiCoreState;
  entry: ProjectTimelineEntry;
  requestId: string | null;
  acceptedRequestIds: string[];
  acceptedTokens: number;
  acceptedCostUsd: number;
  newlyCommittedTokens: number;
  newlyCommittedCostUsd: number;
  remainingTurns: number;
  lastAcceptedAccountId: string | null;
  lastAcceptedModelId: string | null;
  wasContextBloated: boolean;
  inefficiencyTokens: number;
  requiredTokens?: number;
  error?: string;
  routerSwitchEvents: RouterSwitchEvent[];
  checkedAccountsCount: number;
  candidateAccountIds: string[];
  candidateSummaries: string[];
} {
  const { project, stage, taskName, agentRole, subAgentName, simEpochMs, quotaNowMs } =
    params;
  const tier = resolveComplexityTier(project.scope, project.category, project.complexityTier);
  const baseReqSeq = project.requestIds.length;
  const ctxState =
    project.contextState ??
    createInitialProjectContextState(project.scope, params.skills, undefined, tier);

  const modelSpec = params.aiCore.models[project.mainModelId];
  const sub = params.aiCore.subscriptions?.[project.subscriptionInstanceId];
  const builtReq = buildContextAwareProjectRequest({
    projectTitle: project.title,
    vision: project.vision,
    visualDirection: project.visualDirection,
    coreFeatures: project.coreFeatures,
    scope: project.scope,
    complexityTier: tier,
    stage,
    taskName,
    agentRole,
    contextState: ctxState,
    defects: project.defects,
    forceFocusedContext: project.contextFocusMode === 'focused',
    includeExcessContextOverride: project.contextFocusMode === 'bloated' ? 1.85 : undefined,
    modelLimits: modelSpec
      ? {
          maxContextTokens: modelSpec.contextWindow,
          maxOutputTokens: modelSpec.maxOutputTokens,
          tpmLimit: Math.min(
            modelSpec.tpmLimit,
            sub?.entitlements?.tpmLimit ?? modelSpec.tpmLimit
          ),
        }
      : undefined,
    sessionAllowanceTokens: sub?.entitlements?.fiveHourTokenAllowance,
  });

  const routerActive = isProjectRouterAutomatic(params.aiCore, project);

  const taskCat: TaskCategory =
    agentRole === 'coder'
      ? 'coding'
      : agentRole === 'qa' || agentRole === 'reviewer'
      ? 'reasoning'
      : agentRole === 'designer'
      ? 'writing'
      : project.taskCategory;

  const turns = resolveStageTurnsForProject(project, stage, params.turnsOverride);
  let stepCore = params.aiCore;
  let newlyCommittedTokens = 0;
  let newlyCommittedCostUsd = 0;

  // Finish any actively streaming turn for this scheduled task without double-charging
  if (params.activityId && stepCore.activeStreams?.[params.activityId]) {
    const fin = finishStreamTurn(stepCore, params.activityId, quotaNowMs);
    stepCore = fin.core;
    newlyCommittedTokens += fin.deltaTokens;
    newlyCommittedCostUsd += fin.deltaCostUsd;
  }

  const acc = params.activityId ? stepCore.streamAccumulators?.[params.activityId] : undefined;
  const startTurnIndex = Math.min(turns, acc?.turnsDone ?? 0);
  const acceptedRequestIds: string[] = [...(acc?.requestIds ?? [])];
  let acceptedTokens = acc?.tokens ?? 0;
  let acceptedCostUsd = acc?.costUsd ?? 0;
  let lastInputTokens = 0;
  let lastCachedTokens = 0;
  let lastSubId = project.subscriptionInstanceId;
  let lastPoolsCharged: string[] = [];
  let lastAcceptedAccountId: string | null = acc?.lastAccountId ?? null;
  let lastAcceptedModelId: string | null = acc?.lastModelId ?? null;
  let activeAccountId = lastAcceptedAccountId ?? project.accountId;
  let activeProviderId =
    (activeAccountId ? stepCore.accounts[activeAccountId]?.providerId : null) ??
    project.providerId;
  let activeSubId =
    (activeAccountId ? stepCore.accounts[activeAccountId]?.subscriptionInstanceId : null) ??
    project.subscriptionInstanceId;
  let activeModelId = lastAcceptedModelId ?? project.mainModelId;
  const routerSwitchEvents: RouterSwitchEvent[] = [];

  for (const rId of acceptedRequestIds) {
    const rec = stepCore.ledger.find((l) => l.requestId === rId);
    if (rec) {
      lastInputTokens += rec.usage.inputTokens;
      lastCachedTokens += rec.usage.cachedInputTokens;
      if (rec.quotaPoolIdsCharged.length > 0) lastPoolsCharged = rec.quotaPoolIdsCharged;
      if (rec.subscriptionInstanceId) lastSubId = rec.subscriptionInstanceId;
    }
  }

  for (let t = startTurnIndex; t < turns; t += 1) {
    const turnReqId = `preq_${project.id}_${stage}_${params.activityId ?? simEpochMs}_t${t + 1}_${baseReqSeq + t + 1}`;
    const routeRes = selectAndExecuteRoute(
      stepCore,
      {
        requestId: turnReqId,
        modelOrAlias: activeModelId,
        preferredAccountId: activeAccountId || undefined,
        preferredProviderId: activeProviderId,
        preferredSubscriptionId: activeSubId,
        strictAccountLock: !routerActive,
        strictProviderLock: !routerActive,
        allowModelFallback: Boolean(routerActive && project.fallbackModelId),
        allowCrossProviderFallback: Boolean(
          routerActive && stepCore.router?.preferSameProviderFirst === false
        ),
        taskCategory: taskCat,
        requestType: `project_${stage}`,
        stage,
        projectId: project.id,
        taskId: `${params.taskId ?? `${stage}_${agentRole}`}_t${t + 1}`,
        agentId: subAgentName ?? agentRole,
        payload: builtReq.payload,
        desiredOutputTokens: builtReq.desiredOutputTokens || params.desiredOutputTokens,
        cachedFraction:
          t === 0 ? builtReq.cachedFraction : Math.max(builtReq.cachedFraction, 0.62),
        reasoningTokens: builtReq.reasoningTokens,
        toolCallCount: builtReq.toolCallCount,
        toolUsageTokensMetadata: builtReq.toolUsageTokensMetadata,
        scheduledSpanSimMinutes: params.scheduledSpanSimMinutes ?? 30,
      },
      quotaNowMs
    );

    if (!routeRes.accepted) {
      stepCore = params.activityId
        ? clearStreamAccumulator(routeRes.core, params.activityId)
        : routeRes.core;
      const candIds = Array.from(new Set(routeRes.decision.candidates.map((c) => c.accountId)));
      const checkedCount = routeRes.decision.checkedAccountsCount ?? candIds.length;
      const summaries = summarizeCheckedRouterAccounts(stepCore, routeRes.decision.candidates);
      const errEntry: ProjectTimelineEntry = {
        id: `tl_${turnReqId}`,
        stage,
        taskName,
        agentRole,
        subAgentName,
        modelId: routeRes.decision.selectedModelId ?? lastAcceptedModelId ?? activeModelId,
        accountId: routeRes.decision.selectedAccountId ?? lastAcceptedAccountId ?? '--',
        subscriptionInstanceId:
          routeRes.record?.subscriptionInstanceId ?? lastSubId,
        quotaPoolIdsCharged: lastPoolsCharged,
        startedAtSimMs: simEpochMs,
        completedAtSimMs: simEpochMs,
        tokensUsed: acceptedTokens,
        costUsd: Math.round(acceptedCostUsd * 1_000_000) / 1_000_000,
        status: 'failed',
        resultSummary: `Blocked at turn ${t + 1}/${turns}: ${formatRoutingRejectionReason(routeRes.rejectionReason, 'en')}`,
        error: routeRes.rejectionReason ?? 'execution_failed',
      };
      return {
        accepted: false,
        nextAiCore: stepCore,
        entry: errEntry,
        requestId: acceptedRequestIds[acceptedRequestIds.length - 1] ?? null,
        acceptedRequestIds,
        acceptedTokens,
        acceptedCostUsd: Math.round(acceptedCostUsd * 1_000_000) / 1_000_000,
        newlyCommittedTokens,
        newlyCommittedCostUsd: Math.round(newlyCommittedCostUsd * 1_000_000) / 1_000_000,
        remainingTurns: Math.max(1, turns - acceptedRequestIds.length),
        lastAcceptedAccountId,
        lastAcceptedModelId,
        wasContextBloated: builtReq.wasContextBloated,
        inefficiencyTokens: builtReq.inefficiencyTokens * (t + 1),
        requiredTokens:
          routeRes.record?.usage.totalTokens ??
          builtReq.estimatedInputTokens + builtReq.desiredOutputTokens,
        error: routeRes.rejectionReason ?? 'execution_failed',
        routerSwitchEvents,
        checkedAccountsCount: checkedCount,
        candidateAccountIds: candIds,
        candidateSummaries: summaries,
      };
    }

    stepCore = routeRes.core;
    if (routeRes.record) {
      if (!acceptedRequestIds.includes(routeRes.record.requestId)) {
        acceptedRequestIds.push(routeRes.record.requestId);
      }
      acceptedTokens += routeRes.record.usage.totalTokens;
      acceptedCostUsd += routeRes.record.cost ?? 0;
      newlyCommittedTokens += routeRes.record.usage.totalTokens;
      newlyCommittedCostUsd += routeRes.record.cost ?? 0;
      lastInputTokens += routeRes.record.usage.inputTokens;
      lastCachedTokens += routeRes.record.usage.cachedInputTokens;
      lastSubId = routeRes.record.subscriptionInstanceId ?? lastSubId;
      lastPoolsCharged = routeRes.record.quotaPoolIdsCharged ?? lastPoolsCharged;
    }

    const chosenAcctId = routeRes.decision.selectedAccountId ?? activeAccountId;
    const chosenModelId = routeRes.decision.selectedModelId ?? activeModelId;
    if (
      routeRes.decision.fallbackTriggered &&
      (chosenAcctId !== activeAccountId || chosenModelId !== activeModelId)
    ) {
      routerSwitchEvents.push(
        buildRouterSwitchEvent({
          core: stepCore,
          project,
          fromAccountId: routeRes.decision.fallbackFromAccountId ?? activeAccountId,
          toAccountId: chosenAcctId,
          fromModelId: activeModelId,
          toModelId: chosenModelId,
          reasonCode: routeRes.decision.fallbackReason ?? 'session_quota_exhausted',
          timestamp: simEpochMs,
        })
      );
    }
    if (chosenAcctId && stepCore.accounts[chosenAcctId]) {
      activeAccountId = chosenAcctId;
      activeProviderId = stepCore.accounts[chosenAcctId].providerId;
      activeSubId =
        stepCore.accounts[chosenAcctId].subscriptionInstanceId ?? activeSubId;
    }
    activeModelId = chosenModelId;
    lastAcceptedAccountId = chosenAcctId;
    lastAcceptedModelId = chosenModelId;
  }

  if (params.activityId) {
    stepCore = clearStreamAccumulator(stepCore, params.activityId);
  }

  const roundedCost = Math.round(acceptedCostUsd * 1_000_000) / 1_000_000;
  const finalReqId = acceptedRequestIds[acceptedRequestIds.length - 1] ?? null;
  const entry: ProjectTimelineEntry = {
    id: `tl_preq_${project.id}_${stage}_${simEpochMs}_${baseReqSeq + 1}`,
    stage,
    taskName,
    agentRole,
    subAgentName,
    modelId: lastAcceptedModelId ?? project.mainModelId,
    accountId: lastAcceptedAccountId ?? project.accountId,
    subscriptionInstanceId: lastSubId,
    quotaPoolIdsCharged: lastPoolsCharged,
    startedAtSimMs: simEpochMs,
    completedAtSimMs: simEpochMs,
    tokensUsed: acceptedTokens,
    costUsd: roundedCost,
    status: 'completed',
    resultSummary: `${taskName} (${turns} turns) on ${getModelDisplayName(lastAcceptedModelId ?? project.mainModelId, stepCore.models)} (${acceptedTokens.toLocaleString()} tok, in ${lastInputTokens.toLocaleString()}, cached ${lastCachedTokens.toLocaleString()}, $${roundedCost.toFixed(4)})`,
  };

  return {
    accepted: true,
    nextAiCore: stepCore,
    entry,
    requestId: finalReqId,
    acceptedRequestIds,
    acceptedTokens,
    acceptedCostUsd: roundedCost,
    newlyCommittedTokens,
    newlyCommittedCostUsd: Math.round(newlyCommittedCostUsd * 1_000_000) / 1_000_000,
    remainingTurns: 0,
    lastAcceptedAccountId,
    lastAcceptedModelId,
    wasContextBloated: builtReq.wasContextBloated,
    inefficiencyTokens: builtReq.inefficiencyTokens * turns,
    routerSwitchEvents,
    checkedAccountsCount: 1,
    candidateAccountIds: lastAcceptedAccountId ? [lastAcceptedAccountId] : [],
    candidateSummaries: [],
  };
}

function advanceToStageOrGate(params: {
  project: StudioProject;
  clock: GameClockState;
  nextAutoStage: StudioProjectState;
  nextAutoTaskName: string;
  nextAutoRole: ProjectAgentRole;
  durationSimMinutes: number;
  gateToCheck?: HumanGateType;
  progressPct: number;
}): { project: StudioProject; clock: GameClockState } {
  const { project, gateToCheck } = params;
  const required = getRequiredGatesForSetup({
    autonomyMode: project.autonomyMode,
    scope: project.scope,
  });

  if (gateToCheck && required.includes(gateToCheck)) {
    const gate = makeGateForType(project, gateToCheck);
    return {
      clock: params.clock,
      project: {
        ...project,
        state: gateToCheck,
        waitingReason: 'human_approval',
        progressPct: params.progressPct,
        activeGate: gate,
      },
    };
  }

  const sched = scheduleProjectStage(
    params.clock,
    { ...project, state: params.nextAutoStage, waitingReason: null },
    params.nextAutoStage,
    params.nextAutoTaskName,
    params.nextAutoRole,
    params.durationSimMinutes
  );

  return {
    clock: sched.clock,
    project: {
      ...project,
      state: params.nextAutoStage,
      waitingReason: null,
      progressPct: params.progressPct,
      activeGate: null,
    },
  };
}

const IMPLEMENTATION_SUBAGENTS: Array<{
  subKey: string;
  subName: string;
  task: string;
  role: ProjectAgentRole;
  mins: number;
}> = [
  { subKey: 'fe', subName: 'Sub-Agent 1: UI & Experience', task: 'Build UI layouts, interactions & responsive styling', role: 'designer', mins: 55 },
  { subKey: 'core', subName: 'Sub-Agent 2: Core Logic & Data', task: 'Implement core business modules & state validation', role: 'coder', mins: 65 },
  { subKey: 'int', subName: 'Sub-Agent 3: Integration & Docs', task: 'Integrate components, error guards & release notes', role: 'architect', mins: 50 },
  { subKey: 'api', subName: 'Sub-Agent 4: API & Schema Layer', task: 'Build typed endpoints, persistence & sync handlers', role: 'coder', mins: 60 },
  { subKey: 'a11y', subName: 'Sub-Agent 5: Accessibility & Responsive Polish', task: 'Audit mobile breakpoints, focus rings & contrast', role: 'designer', mins: 50 },
  { subKey: 'sec', subName: 'Sub-Agent 6: Security & Validation Guards', task: 'Harden input bounds, auth & quota safeguards', role: 'architect', mins: 55 },
  { subKey: 'perf', subName: 'Sub-Agent 7: Performance & Telemetry', task: 'Profile render paths & optimize bundle footprint', role: 'coder', mins: 50 },
  { subKey: 'db', subName: 'Sub-Agent 8: Database Migrations & Caching', task: 'Optimize indices, caching & background workers', role: 'coder', mins: 55 },
];

function getImplementationSubAgentsForScope(
  scope: 'mvp' | 'standard' | 'ambitious',
  complexityTier?: ProjectComplexityTier
) {
  const tier = resolveComplexityTier(scope, undefined, complexityTier);
  const count = getEffectiveProjectComplexity(tier).subAgentsPerWave;
  return IMPLEMENTATION_SUBAGENTS.slice(0, Math.min(IMPLEMENTATION_SUBAGENTS.length, count));
}

function getScopedUpgradeSubAgents(project: StudioProject) {
  const cats = project.upgradeMeta?.improvementCategories ?? [];
  const chosenKeys = new Set<string>();
  if (cats.includes('ui_ux') || cats.includes('content_business')) {
    chosenKeys.add('fe');
    chosenKeys.add('a11y');
  }
  if (cats.includes('bug_fixes') || cats.includes('refactoring')) {
    chosenKeys.add('core');
  }
  if (cats.includes('security_reliability')) {
    chosenKeys.add('sec');
    chosenKeys.add('core');
  }
  if (cats.includes('performance')) {
    chosenKeys.add('perf');
  }
  if (cats.includes('new_features')) {
    chosenKeys.add('fe');
    chosenKeys.add('core');
    chosenKeys.add('api');
  }
  if (chosenKeys.size === 0) chosenKeys.add('core');
  const maxAgents = project.scope === 'mvp' ? 2 : project.scope === 'standard' ? 3 : 4;
  return IMPLEMENTATION_SUBAGENTS.filter((s) => chosenKeys.has(s.subKey)).slice(0, maxAgents);
}

function spawnImplementationSubAgents(
  project: StudioProject,
  clock: GameClockState,
  startFromIndex = 0,
  waveNumber?: number,
  remainingTurnsForFirst?: number,
  subtaskRemainingTurns?: Record<string, number>
): { project: StudioProject; clock: GameClockState } {
  let nextClock = clock;
  const tier = resolveComplexityTier(project.scope, project.category, project.complexityTier);
  const tierCfg = getEffectiveProjectComplexity(tier);
  const isUpgrade = Boolean(project.upgradeMeta);
  const activeWave = waveNumber ?? project.implWave ?? 1;
  const totalWaves = isUpgrade
    ? project.scope === 'ambitious'
      ? 2
      : 1
    : project.implWavesTotal ?? tierCfg.subAgentWaves;
  const scopedList = isUpgrade
    ? getScopedUpgradeSubAgents(project)
    : getImplementationSubAgentsForScope(project.scope, tier);

  const isFreshWave = startFromIndex === 0 && !subtaskRemainingTurns;
  const completedSet = isFreshWave
    ? new Set<string>()
    : new Set(project.completedImplSubKeys ?? []);

  let children: typeof scopedList;
  if (completedSet.size > 0) {
    children = scopedList.filter((ch) => !completedSet.has(`${ch.subKey}_w${activeWave}`));
  } else {
    const safeStart =
      scopedList.length > 0 && startFromIndex >= scopedList.length
        ? startFromIndex % scopedList.length
        : Math.max(0, startFromIndex);
    children = scopedList.slice(safeStart);
  }

  const baseScaled = Math.max(
    18,
    Math.round(50 * tierCfg.stageDurationScale * (isUpgrade ? 0.55 : 1))
  );
  const defaultStageTurns = resolveStageTurnsForProject(project, 'implementation');
  for (let i = 0; i < children.length; i += 1) {
    const ch = children[i];
    const subKey = `${ch.subKey}_w${activeWave}`;
    const remTurns =
      subtaskRemainingTurns?.[subKey] ?? (i === 0 ? remainingTurnsForFirst : undefined);
    const scaledMins = remTurns
      ? Math.max(12, Math.round(baseScaled * Math.max(0.25, Math.min(1, remTurns / Math.max(1, defaultStageTurns)))))
      : baseScaled + i * 5;
    const taskDesc = isUpgrade
      ? `[Upgrade ${project.upgradeMeta!.targetVersionNumber}] ${ch.task}: ${project.upgradeMeta!.improvementDescription.slice(0, 40)}`
      : `[Wave ${activeWave}/${totalWaves}] ${ch.task}`;
    const res = scheduleProjectStage(
      nextClock,
      project,
      'implementation',
      taskDesc,
      ch.role,
      scaledMins,
      {
        subKey,
        subAgentName: ch.subName,
        implWave: activeWave,
        ...(remTurns ? { remainingTurns: remTurns } : {}),
      }
    );
    nextClock = res.clock;
  }

  const doneCount =
    completedSet.size > 0 ? Math.min(scopedList.length, completedSet.size) : startFromIndex;

  return {
    clock: nextClock,
    project: {
      ...project,
      state: 'implementation',
      waitingReason: null,
      implWave: activeWave,
      implWavesTotal: totalWaves,
      progressPct:
        doneCount === 0 && activeWave === 1
          ? 48
          : Math.min(72, 48 + Math.round(((activeWave - 1) / Math.max(1, totalWaves)) * 22)),
      activeGate: null,
      pauseInfo: null,
      subTasksTotal: scopedList.length,
      subTasksDone: doneCount,
      completedImplSubKeys: Array.from(completedSet),
    },
  };
}

function collectImplSubtaskRemainingTurns(
  project: StudioProject,
  clock: GameClockState,
  aiCore: AiCoreState,
  overrideActId?: string,
  overrideRemainingTurns?: number
): Record<string, number> | undefined {
  const out: Record<string, number> = {};
  for (const act of clock.scheduledActivities) {
    if (
      act.status !== 'in_progress' ||
      act.payload?.studioProjectId !== project.id ||
      act.payload?.stage !== 'implementation'
    ) {
      continue;
    }
    const sk = act.payload.subKey ? String(act.payload.subKey) : '';
    if (!sk) continue;
    if (overrideActId && act.id === overrideActId && typeof overrideRemainingTurns === 'number') {
      out[sk] = Math.max(1, overrideRemainingTurns);
      continue;
    }
    const baseTurns = resolveStageTurnsForProject(
      project,
      'implementation',
      typeof act.payload.remainingTurns === 'number' ? act.payload.remainingTurns : undefined
    );
    const doneTurns =
      aiCore.activeStreams?.[act.id]?.completedTurns ??
      aiCore.streamAccumulators?.[act.id]?.turnsDone ??
      0;
    out[sk] = Math.max(1, baseTurns - doneTurns);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function cancelPendingActivitiesForProject(
  clock: GameClockState,
  projectId: string
): GameClockState {
  return {
    ...clock,
    scheduledActivities: clock.scheduledActivities.map((act) =>
      act.payload?.studioProjectId === projectId && act.status === 'in_progress'
        ? { ...act, status: 'cancelled' }
        : act
    ),
  };
}

function scheduleCheckpointTask(
  project: StudioProject,
  clock: GameClockState,
  pauseInfo: ProjectPauseInfo
): { project: StudioProject; clock: GameClockState } {
  if (pauseInfo.checkpointStage === 'implementation') {
    return spawnImplementationSubAgents(
      project,
      clock,
      project.subTasksDone,
      project.implWave,
      pauseInfo.checkpointRemainingTurns,
      pauseInfo.checkpointSubtaskRemainingTurns
    );
  }
  const extraPayload: Record<string, unknown> = {
    ...(pauseInfo.checkpointRemainingTurns
      ? { remainingTurns: pauseInfo.checkpointRemainingTurns }
      : {}),
    ...(pauseInfo.checkpointIsRevision ? { isRevision: true } : {}),
    ...(pauseInfo.checkpointFixDefects ? { fixDefects: true } : {}),
    ...(pauseInfo.checkpointIsRefactor ? { isRefactor: true } : {}),
    ...(pauseInfo.checkpointIsRetest ? { isRetest: true } : {}),
  };
  const res = scheduleProjectStage(
    clock,
    project,
    pauseInfo.checkpointStage,
    pauseInfo.checkpointTaskName,
    pauseInfo.checkpointAgentRole,
    pauseInfo.checkpointDurationSimMinutes,
    Object.keys(extraPayload).length > 0 ? extraPayload : undefined
  );
  return {
    clock: res.clock,
    project: {
      ...project,
      state: pauseInfo.checkpointStage,
      pauseInfo: null,
    },
  };
}

/**
 * Processes a completed `ScheduledActivity` belonging to a `StudioProject`.
 * Drives state transitions, parallel Sub-Agents, model/account routing,
 * quota consumption, and Human-in-the-Loop gating without freezing other projects!
 */
export function processCompletedProjectActivity(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  activity: ScheduledActivity;
  quotaNowMs: number;
  skills?: Record<SkillId, SkillState>;
  academy?: AcademyEfficiencyInput;
  academyState?: PlayerAcademyState;
}): {
  handled: boolean;
  nextProjects: StudioProject[];
  nextAiCore: AiCoreState;
  nextClock: GameClockState;
  gateTriggeredProject?: StudioProject;
  routerSwitchEvents?: RouterSwitchEvent[];
} {
  const projId = String(params.activity.payload.studioProjectId ?? '');
  if (!projId) {
    return {
      handled: false,
      nextProjects: params.projects,
      nextAiCore: params.aiCore,
      nextClock: params.clock,
    };
  }

  const idx = params.projects.findIndex((p) => p.id === projId);
  if (idx === -1) {
    return {
      handled: true,
      nextProjects: params.projects,
      nextAiCore: params.aiCore,
      nextClock: params.clock,
    };
  }

  const project = params.projects[idx];
  if (
    project.state === 'completed' ||
    project.state === 'cancelled' ||
    project.state === 'failed' ||
    project.state === 'waiting_for_resources'
  ) {
    return {
      handled: true,
      nextProjects: params.projects,
      nextAiCore: params.aiCore,
      nextClock: params.clock,
    };
  }

  const stage = (params.activity.payload.stage as StudioProjectState) ?? project.state;
  const taskName = String(params.activity.payload.taskName ?? stage);
  const agentRole = (params.activity.payload.agentRole as ProjectAgentRole) ?? 'coder';
  const subKey = params.activity.payload.subKey
    ? String(params.activity.payload.subKey)
    : undefined;
  const subAgentName = params.activity.payload.subAgentName
    ? String(params.activity.payload.subAgentName)
    : undefined;
  const isDesignRevision = Boolean(params.activity.payload.isRevision);
  const isFixPass = Boolean(params.activity.payload.fixDefects);
  const isRetestPass = Boolean(params.activity.payload.isRetest);

  const outputTokens =
    stage === 'implementation' ? 9_800 : stage === 'research' ? 4_800 : 5_200;

  const turnsOverride =
    typeof params.activity.payload.remainingTurns === 'number'
      ? params.activity.payload.remainingTurns
      : undefined;

  const exec = executeProjectRequestOnCore({
    aiCore: params.aiCore,
    project,
    stage,
    taskName,
    agentRole,
    subAgentName,
    taskId: `${params.activity.id}_${stage}`,
    activityId: params.activity.id,
    desiredOutputTokens: outputTokens,
    turnsOverride,
    scheduledSpanSimMinutes: Math.max(15, params.activity.durationSimMinutes || 35),
    simEpochMs: params.clock.simEpochMs,
    quotaNowMs: params.quotaNowMs,
    skills: params.skills,
  });

  const nextAiCore = exec.nextAiCore;

  // Derive project totals solely from deduplicated ledger requestIds (no double-counting streamed deltas!)
  const nextReqIds =
    exec.acceptedRequestIds.length > 0
      ? Array.from(new Set([...project.requestIds, ...exec.acceptedRequestIds])).slice(-120)
      : project.requestIds;

  // If Router automatically switched accounts for this request, reflect active executor
  const resolvedAcctId = exec.lastAcceptedAccountId ?? (exec.accepted ? exec.entry.accountId : null);
  const resolvedAcct =
    resolvedAcctId && resolvedAcctId !== '--'
      ? nextAiCore.accounts[resolvedAcctId]
      : undefined;

  let updatedBase: StudioProject = {
    ...project,
    providerId: resolvedAcct ? resolvedAcct.providerId : project.providerId,
    accountId: resolvedAcct ? resolvedAcct.id : project.accountId,
    subscriptionInstanceId:
      resolvedAcct?.subscriptionInstanceId ?? project.subscriptionInstanceId,
    mainModelId: exec.lastAcceptedModelId ?? (exec.accepted ? exec.entry.modelId : project.mainModelId),
    useRouterPolicy: isProjectRouterAutomatic(nextAiCore, project)
      ? true
      : project.useRouterPolicy,
    requestIds: nextReqIds,
    totalTokensUsed: project.totalTokensUsed + exec.newlyCommittedTokens,
    totalCostUsd:
      Math.round((project.totalCostUsd + exec.newlyCommittedCostUsd) * 1_000_000) /
      1_000_000,
    ...(exec.accepted
      ? {
          consecutiveImmediatePauses: 0,
          lastAutoResumeAttemptAtSimMs: null,
          providerRecoveryReason: null,
          interruptedTask: null,
        }
      : {}),
    timeline: [exec.entry, ...project.timeline].slice(0, 120),
  };

  if (exec.routerSwitchEvents.length > 0) {
    updatedBase = appendProjectWorkspaceRecords(updatedBase, {
      events: exec.routerSwitchEvents.map((sw, idxSw) => ({
        id: `ev_router_switch_${params.activity.id}_${idxSw}_${sw.timestamp}`,
        projectId: project.id,
        taskId: `${params.activity.id}_${stage}`,
        agentId: 'ai_router',
        agentRole,
        executionId: params.activity.id,
        stage,
        eventType: 'started',
        timestamp: sw.timestamp,
        status: 'in_progress',
        summary: sw.messageEn,
      })),
    });
  }

  // If execution failed due to quota/subscription/concurrency exhaustion -> PAUSE cleanly with checkpoint
  if (!exec.accepted) {
    const routerManaged = isProjectRouterAutomatic(nextAiCore, project);
    const quotaView = getAccountQuotaStatus(
      nextAiCore,
      project.accountId,
      params.quotaNowMs
    );
    const errCode = exec.error ?? 'quota_exhausted';

    const classified = classifyAiRejectionForPause({
      errCode,
      requiredTokens: exec.requiredTokens ?? 0,
      quotaView,
      quotaNowMs: params.quotaNowMs,
    });
    const waitingReason = classified.waitingReason;
    const earliestPoolReset =
      routerManaged && exec.checkedAccountsCount > 1
        ? computeEarliestPoolResetMs(
            nextAiCore,
            exec.candidateAccountIds,
            params.quotaNowMs,
            classified.resetAt
          )
        : classified.resetAt;
    const pauseMessage =
      routerManaged && exec.checkedAccountsCount > 1
        ? `Paused: Router checked ${exec.checkedAccountsCount} eligible accounts and none can run this request right now (${formatRoutingRejectionReason(errCode, 'en')}). Will automatically resume as soon as any account recovers.`
        : classified.message;

    const subtaskRem =
      stage === 'implementation'
        ? collectImplSubtaskRemainingTurns(
            updatedBase,
            params.clock,
            nextAiCore,
            params.activity.id,
            exec.remainingTurns
          )
        : undefined;

    // Loop-protection circuit breaker: if the project was just auto-resumed within 10 sim minutes
    // and immediately paused again without committing any new tokens, halt repeated auto-resume loops.
    const bouncedAfterAutoResume =
      typeof project.lastAutoResumeAttemptAtSimMs === 'number' &&
      params.clock.simEpochMs - project.lastAutoResumeAttemptAtSimMs <= 10 * 60_000 &&
      exec.newlyCommittedTokens === 0;
    const nextBounceCount = bouncedAfterAutoResume
      ? (project.consecutiveImmediatePauses ?? 0) + 1
      : 0;
    const trippedLoopGuard = nextBounceCount >= 2;
    const effectiveWaitingReason: ProjectWaitingReason = trippedLoopGuard
      ? 'manual_account_selection'
      : waitingReason;
    const effectiveWaitingForReset = trippedLoopGuard
      ? false
      : classified.autoResumeOnReset && Boolean(earliestPoolReset);

    const pauseInfo: ProjectPauseInfo = {
      reason: classified.reason,
      errorCode: errCode,
      message: trippedLoopGuard
        ? `${pauseMessage} Automatic resume paused to prevent repeated retries — please switch provider or replenish resources.`
        : pauseMessage,
      providerId: project.providerId,
      accountId: project.accountId,
      subscriptionInstanceId: project.subscriptionInstanceId,
      modelId: project.mainModelId,
      quotaUsed: classified.quotaUsed,
      quotaTotal: classified.quotaTotal,
      quotaRemaining: classified.availableTokens,
      requiredTokens: Math.max(0, Math.round(exec.requiredTokens ?? 0)),
      availableTokens: classified.availableTokens,
      resetAt: earliestPoolReset,
      quotaWindowType: classified.quotaWindowType,
      pausedAtSimMs: params.clock.simEpochMs,
      checkpointStage: stage,
      checkpointTaskName: taskName,
      checkpointAgentRole: agentRole,
      checkpointSubKey: subKey,
      checkpointSubAgentName: subAgentName,
      checkpointDurationSimMinutes: Math.max(20, params.activity.durationSimMinutes || 35),
      checkpointRemainingTurns: exec.remainingTurns,
      checkpointSubtaskRemainingTurns: subtaskRem,
      checkpointIsRevision: isDesignRevision || undefined,
      checkpointFixDefects: isFixPass || undefined,
      checkpointIsRefactor: Boolean(params.activity.payload.isRefactor) || undefined,
      checkpointIsRetest: isRetestPass || undefined,
      waitingForReset: effectiveWaitingForReset,
      routerCheckedAccountsCount: routerManaged ? exec.checkedAccountsCount : undefined,
      routerAccountSummaries: routerManaged ? exec.candidateSummaries : undefined,
    };

    const interruptedTask: InterruptedProjectTask = {
      stage,
      taskName,
      agentRole,
      durationSimMinutes: Math.max(20, params.activity.durationSimMinutes || 35),
      remainingTurns: exec.remainingTurns,
      subtaskRemainingTurns: subtaskRem,
      isRevision: isDesignRevision || undefined,
      fixDefects: isFixPass || undefined,
      isRefactor: Boolean(params.activity.payload.isRefactor) || undefined,
      isRetest: isRetestPass || undefined,
      interruptedAtSimMs: params.clock.simEpochMs,
      reason: classified.reason,
    };

    updatedBase = {
      ...updatedBase,
      interruptedTask,
      consecutiveImmediatePauses: nextBounceCount,
      waitingReason: effectiveWaitingReason,
      providerRecoveryReason:
        classified.reason === 'subscription_inactive'
          ? 'subscription_expired'
          : classified.reason === 'model_unavailable' || classified.reason === 'model_incompatible'
          ? 'model_unavailable'
          : classified.reason === 'budget_exhausted'
          ? 'budget_exhausted'
          : classified.reason === 'rate_limited'
          ? 'rate_limited'
          : classified.reason === 'account_unavailable' || classified.reason === 'account_inactive'
          ? 'account_unavailable'
          : 'quota_exhausted',
    };

    const pausedWithActivity = appendProjectWorkspaceRecords(updatedBase, {
      events: [
        {
          id: `ev_${params.activity.id}_paused_${params.clock.simEpochMs}`,
          projectId: project.id,
          taskId: `${params.activity.id}_${stage}`,
          agentId: subAgentName ?? agentRole,
          agentRole,
          executionId: params.activity.id,
          stage,
          eventType: 'paused',
          timestamp: params.clock.simEpochMs,
          status: 'waiting',
          summary: pauseMessage,
        },
      ],
      terminals: [
        {
          id: `term_${params.activity.id}_paused_${params.clock.simEpochMs}`,
          projectId: project.id,
          taskId: `${params.activity.id}_${stage}`,
          executionId: params.activity.id,
          timestamp: params.clock.simEpochMs,
          command: `ai-exec --stage ${stage}`,
          lines: [pauseMessage],
          outcome: 'error',
        },
      ],
    });

    const cleanedPause = interruptActiveStreamsForProject({
      projects: [pausedWithActivity],
      aiCore: nextAiCore,
      clock: params.clock,
      projectId: project.id,
      quotaNowMs: params.quotaNowMs,
    });
    const cleanedPausedProject = cleanedPause.nextProjects[0] ?? pausedWithActivity;

    const waitingProject: StudioProject = {
      ...cleanedPausedProject,
      state: 'waiting_for_resources',
      waitingReason,
      activeGate: null,
      pauseInfo,
    };
    const nextClockAfterPause = cancelPendingActivitiesForProject(
      params.clock,
      project.id
    );
    return {
      handled: true,
      nextProjects: params.projects.map((p, i) => (i === idx ? waitingProject : p)),
      nextAiCore: cleanedPause.nextAiCore,
      nextClock: nextClockAfterPause,
      routerSwitchEvents: exec.routerSwitchEvents,
    };
  }

  const modelSpec = nextAiCore.models[exec.entry.modelId];
  const capScore = modelSpec?.capabilities?.coding ?? 78;
  const promptBonus = (params.academy?.promptEfficiencyBonus ?? 0) > 0.12 ? 1 : 0;
  const qualityGain = (capScore >= 90 ? 3 : capScore >= 80 ? 2 : 1) + promptBonus;

  // Grow accumulated project context realistically across stages using complexity scale
  const tier = resolveComplexityTier(
    updatedBase.scope,
    updatedBase.category,
    updatedBase.complexityTier
  );
  const tierCfg = getEffectiveProjectComplexity(tier);
  const ctxScale = tierCfg.contextScale;
  const durScale = tierCfg.stageDurationScale;
  const stageDur = (k: keyof typeof BALANCE.stageDurationsSimMinutes) =>
    Math.max(18, Math.round(BALANCE.stageDurationsSimMinutes[k] * durScale));

  const prevCtx =
    updatedBase.contextState ??
    createInitialProjectContextState(updatedBase.scope, params.skills, params.academy, tier);
  const nextContext: ProjectContextState = {
    ...prevCtx,
    specTokens:
      prevCtx.specTokens +
      (stage === 'planning' || stage === 'research' ? Math.round(4_800 * ctxScale) : 0),
    designBriefTokens:
      prevCtx.designBriefTokens + (stage === 'design' ? Math.round(6_500 * ctxScale) : 0),
    architectureTokens:
      prevCtx.architectureTokens +
      (stage === 'architecture' ? Math.round(7_500 * ctxScale) : 0),
    databaseSchemaTokens:
      (prevCtx.databaseSchemaTokens ?? 0) +
      (stage === 'architecture' && (tier === 'web_app' || tier === 'medium_fullstack' || tier === 'complex_fullstack')
        ? Math.round(4_800 * ctxScale)
        : 0),
    codebaseTokens:
      prevCtx.codebaseTokens +
      (stage === 'implementation'
        ? Math.round(8_200 * ctxScale)
        : stage === 'revising'
        ? Math.round(4_200 * ctxScale)
        : 0),
    reviewNotesTokens:
      prevCtx.reviewNotesTokens +
      (stage === 'qa' || stage === 'revising' || stage === 'packaging'
        ? Math.round(4_000 * ctxScale)
        : 0),
    historyTokens: prevCtx.historyTokens + Math.round(1_800 * ctxScale),
    accumulatedArtifacts: [...prevCtx.accumulatedArtifacts, `${stage}:${taskName}`].slice(-24),
  };

  const nextHints = new Set(updatedBase.learningHintsTriggered ?? []);
  if (exec.wasContextBloated) nextHints.add('bloated_context');
  if ((updatedBase.teamRoles?.length ?? 3) >= 6) nextHints.add('redundant_agents');
  if (stage === 'design' && (params.skills?.design?.level ?? 5) < 10) {
    nextHints.add('poor_ui_hierarchy');
  }
  if ((params.skills?.ai?.level ?? 5) < 8 && stage === 'planning') {
    nextHints.add('weak_prompt');
  }

  const completedArt = getWorkspaceArtifactForStage(
    updatedBase,
    stage,
    agentRole,
    subKey
  );
  let nextClock = params.clock;
  let nextProj: StudioProject = recomputeGroundedDemoQuality(
    appendProjectWorkspaceRecords(
      {
        ...updatedBase,
        wastedInefficiencyTokens:
          (updatedBase.wastedInefficiencyTokens ?? 0) + (exec.inefficiencyTokens ?? 0),
        contextState: nextContext,
        learningHintsTriggered: Array.from(nextHints),
        qualityScore: Math.min(99, updatedBase.qualityScore + qualityGain),
      },
    {
      events: [
        {
          id: `ev_${params.activity.id}_done`,
          projectId: updatedBase.id,
          taskId: `${params.activity.id}_${stage}`,
          agentId: subAgentName ?? agentRole,
          agentRole,
          executionId: params.activity.id,
          stage,
          eventType: stage === 'revising' ? 'fixing' : 'completed',
          timestamp: params.clock.simEpochMs,
          status: 'completed',
          summary: `${(subAgentName ?? agentRole).toUpperCase()} completed: ${taskName} (${exec.acceptedTokens.toLocaleString()} tok)`,
          artifactPath: completedArt.path,
        },
      ],
      files: [
        {
          path: completedArt.path,
          language: completedArt.language,
          operation: stage === 'revising' ? 'fixed' : stage === 'qa' ? 'reviewed' : 'created',
          lastModifiedSimMs: params.clock.simEpochMs,
          agentRole,
          stage,
          snippet: completedArt.snippet,
        },
      ],
      terminals:
        stage !== 'qa'
          ? [
              {
                id: `term_${params.activity.id}_done`,
                projectId: updatedBase.id,
                taskId: `${params.activity.id}_${stage}`,
                executionId: params.activity.id,
                timestamp: params.clock.simEpochMs,
                command: completedArt.command,
                lines: [
                  `> ${completedArt.command}`,
                  `PASS: ${taskName} verified (${exec.acceptedTokens.toLocaleString()} tok)`,
                ],
                outcome: 'ok',
              },
            ]
          : [],
    }
    ),
    params.academyState,
    params.skills,
    capScore
  );

  if (nextProj.upgradeMeta && (stage === 'planning' || stage === 'research' || stage === 'design' || stage === 'architecture')) {
    const flow = nextProj.upgradeMeta.workflowStages;
    const curPos = flow.indexOf(stage);
    const nextUpgradeStage = flow[curPos + 1] ?? 'implementation';
    if (nextUpgradeStage === 'implementation') {
      const spawned = spawnImplementationSubAgents(nextProj, nextClock, 0, 1);
      nextProj = { ...spawned.project, progressPct: Math.max(45, nextProj.progressPct) };
      nextClock = spawned.clock;
    } else if (nextUpgradeStage === 'research') {
      const r = advanceToStageOrGate({
        project: nextProj,
        clock: nextClock,
        nextAutoStage: 'research',
        nextAutoTaskName: `Scoped Research: ${nextProj.upgradeMeta.improvementDescription.slice(0, 42)}`,
        nextAutoRole: 'researcher',
        durationSimMinutes: Math.max(15, Math.round(stageDur('research') * 0.55)),
        progressPct: 18,
      });
      nextProj = r.project;
      nextClock = r.clock;
    } else if (nextUpgradeStage === 'design') {
      const r = advanceToStageOrGate({
        project: nextProj,
        clock: nextClock,
        nextAutoStage: 'design',
        nextAutoTaskName: `UI/UX Targeted Revision (${nextProj.upgradeMeta.targetVersionNumber})`,
        nextAutoRole: 'designer',
        durationSimMinutes: Math.max(15, Math.round(stageDur('design') * 0.6)),
        gateToCheck: nextProj.autonomyMode === 'manual' ? 'design_approval' : undefined,
        progressPct: 30,
      });
      nextProj = { ...r.project, stageWave: 1, totalWavesInStage: 1 };
      nextClock = r.clock;
    } else if (nextUpgradeStage === 'architecture') {
      const r = advanceToStageOrGate({
        project: nextProj,
        clock: nextClock,
        nextAutoStage: 'architecture',
        nextAutoTaskName: `Assess Upgrade Impact & Guard Contracts (${nextProj.upgradeMeta.targetVersionNumber})`,
        nextAutoRole: 'architect',
        durationSimMinutes: Math.max(15, Math.round(stageDur('architecture') * 0.55)),
        progressPct: 40,
      });
      nextProj = r.project;
      nextClock = r.clock;
    }
  } else if (stage === 'planning') {
    const r = advanceToStageOrGate({
      project: nextProj,
      clock: nextClock,
      nextAutoStage: 'research',
      nextAutoTaskName: 'User & Technical Research',
      nextAutoRole: 'researcher',
      durationSimMinutes: stageDur('research'),
      progressPct: 12,
    });
    nextProj = r.project;
    nextClock = r.clock;
  } else if (stage === 'research') {
    const r = advanceToStageOrGate({
      project: nextProj,
      clock: nextClock,
      nextAutoStage: 'design',
      nextAutoTaskName: 'UI/UX Exploration & System Direction',
      nextAutoRole: 'designer',
      durationSimMinutes: stageDur('design'),
      gateToCheck: 'requirements_review',
      progressPct: 22,
    });
    nextProj = { ...r.project, stageWave: 1, totalWavesInStage: 2 };
    nextClock = r.clock;
  } else if (stage === 'design') {
    const designPass = nextProj.stageWave ?? 1;
    if (isDesignRevision) {
      const required = getRequiredGatesForSetup({
        autonomyMode: nextProj.autonomyMode,
        scope: nextProj.scope,
      });
      if (required.includes('architecture_review')) {
        nextProj = {
          ...nextProj,
          state: 'architecture_review',
          waitingReason: 'human_approval',
          progressPct: 44,
          activeGate: makeGateForType(nextProj, 'architecture_review'),
        };
      } else {
        const spawned = spawnImplementationSubAgents(nextProj, nextClock, 0, 1);
        nextProj = spawned.project;
        nextClock = spawned.clock;
      }
    } else if (designPass < 2 && tier !== 'prototype') {
      // Genuine design iteration & usability check before architecture
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'design',
        'UI/UX Refinement & Component Accessibility Pass',
        'designer',
        Math.max(20, Math.round(stageDur('design') * 0.75))
      );
      nextProj = { ...nextProj, stageWave: designPass + 1, progressPct: 29 };
      nextClock = sched.clock;
    } else {
      const r = advanceToStageOrGate({
        project: { ...nextProj, stageWave: 1, totalWavesInStage: 1 },
        clock: nextClock,
        nextAutoStage: 'architecture',
        nextAutoTaskName:
          tier === 'web_app' || tier === 'medium_fullstack' || tier === 'complex_fullstack'
            ? 'System Architecture, API Contracts & Database Schema'
            : 'System Architect: Modules & State Design',
        nextAutoRole: 'architect',
        durationSimMinutes: stageDur('architecture'),
        progressPct: 35,
      });
      nextProj = r.project;
      nextClock = r.clock;
    }
  } else if (stage === 'architecture') {
    const r = advanceToStageOrGate({
      project: nextProj,
      clock: nextClock,
      nextAutoStage: 'implementation',
      nextAutoTaskName: 'Implement Core Modules',
      nextAutoRole: 'coder',
      durationSimMinutes: stageDur('implementationTask'),
      gateToCheck: 'design_approval',
      progressPct: 42,
    });
    if (r.project.state === 'implementation') {
      const spawned = spawnImplementationSubAgents(nextProj, nextClock, 0, 1);
      nextProj = spawned.project;
      nextClock = spawned.clock;
    } else {
      nextProj = r.project;
      nextClock = r.clock;
    }
  } else if (stage === 'implementation') {
    const doneCount = nextProj.subTasksDone + 1;
    const curWave = nextProj.implWave ?? 1;
    const totalWaves = nextProj.implWavesTotal ?? tierCfg.subAgentWaves;
    const nextCompletedSubKeys = subKey
      ? Array.from(new Set([...(nextProj.completedImplSubKeys ?? []), subKey]))
      : nextProj.completedImplSubKeys;
    const waveProgress =
      48 +
      Math.round(
        (((curWave - 1) * nextProj.subTasksTotal + doneCount) /
          Math.max(1, totalWaves * nextProj.subTasksTotal)) *
          26
      );
    nextProj = {
      ...nextProj,
      subTasksDone: doneCount,
      completedImplSubKeys: nextCompletedSubKeys,
      progressPct: Math.min(75, waveProgress),
    };
    if (doneCount >= nextProj.subTasksTotal) {
      if (curWave < totalWaves) {
        // Spawn next multi-agent wave cleanly
        const nextSpawn = spawnImplementationSubAgents(nextProj, nextClock, 0, curWave + 1);
        nextProj = nextSpawn.project;
        nextClock = nextSpawn.clock;
      } else {
        const r = advanceToStageOrGate({
          project: nextProj,
          clock: nextClock,
          nextAutoStage: 'qa',
          nextAutoTaskName: 'Code Review, Functional & Responsive QA Verification',
          nextAutoRole: 'qa',
          durationSimMinutes: stageDur('qa'),
          gateToCheck: 'milestone_review',
          progressPct: 78,
        });
        nextProj = { ...r.project, stageWave: 1, totalWavesInStage: tier === 'prototype' ? 1 : 2 };
        nextClock = r.clock;
      }
    }
  } else if (stage === 'revising') {
    if (isFixPass) {
      const debugLvl = params.skills?.technical?.level ?? 5;
      const testLvl = params.skills?.product?.level ?? debugLvl;
      const debugBonus = params.academy?.debuggingEfficiencyBonus ?? 0;
      const updatedDefects = (nextProj.defects ?? []).map((def) =>
        !def.resolved
          ? { ...def, resolved: true, attempts: def.attempts + 1 }
          : def
      );
      // Unskilled developers have a regression risk on complex changes until fixed/verified
      const regressionChance =
        nextProj.scope === 'mvp' && debugLvl + testLvl >= 10
          ? 0
          : Math.max(0, 0.35 - (debugLvl + testLvl) * 0.008 - debugBonus);
      const hasRegression = regressionChance > 0.28 && updatedDefects.length > 0 && updatedDefects[0].attempts === 1;
      if (hasRegression) {
        updatedDefects.push({
          id: `def_reg_${nextProj.id}_${nextProj.revisionCount + 1}`,
          category: 'functional',
          severity: 'major',
          title: 'Regression detected after patch in state transition',
          stageFound: 'revising',
          resolved: false,
          attempts: 0,
          introducedByFix: true,
        });
        nextHints.add('bug_regression');
      }
      nextProj = {
        ...nextProj,
        defects: updatedDefects,
        openDefects: updatedDefects.filter((d) => !d.resolved).length,
        learningHintsTriggered: Array.from(nextHints),
      };
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'qa',
        'QA Agent: Re-run Regression & Acceptance Checks',
        'qa',
        stageDur('qa'),
        { isRetest: true }
      );
      nextClock = sched.clock;
      nextProj = { ...nextProj, state: 'qa', progressPct: 86 };
    } else {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'qa',
        'QA & Reviewer: Full Suite Verification',
        'qa',
        stageDur('qa')
      );
      nextClock = sched.clock;
      nextProj = { ...nextProj, state: 'qa', progressPct: 82 };
    }
  } else if (stage === 'qa') {
    const qaPass = nextProj.stageWave ?? 1;
    const qaTotalPasses = nextProj.totalWavesInStage ?? (tier === 'prototype' ? 1 : 2);
    if (!isRetestPass && qaPass < qaTotalPasses) {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'qa',
        'QA & Security: Responsive, Performance & Security Audit Pass',
        'reviewer',
        stageDur('codeReview')
      );
      nextClock = sched.clock;
      nextProj = { ...nextProj, stageWave: qaPass + 1, progressPct: 84 };
    } else {
      const defects = isRetestPass
        ? (nextProj.defects ?? []).map((d) => ({ ...d, resolved: true }))
        : generateDefectsForStage(nextProj, capScore, params.skills, params.academy);
      const unresolved = defects.filter((d) => !d.resolved);
      const hasCritical = unresolved.some((d) => d.severity === 'critical');
      if (unresolved.length > 0) nextHints.add('bug_regression');

      nextProj = recomputeGroundedDemoQuality(
        appendProjectWorkspaceRecords(
          {
            ...nextProj,
            defects,
            openDefects: unresolved.length,
            qaStatus: hasCritical ? 'failed' : 'passed',
            learningHintsTriggered: Array.from(nextHints),
          },
        {
          events: [
            {
              id: `ev_${params.activity.id}_qa_res`,
              projectId: nextProj.id,
              taskId: `${params.activity.id}_qa`,
              agentId: 'qa',
              agentRole: 'qa',
              executionId: params.activity.id,
              stage: 'qa',
              eventType: unresolved.length > 0 ? 'error' : 'test_result',
              timestamp: params.clock.simEpochMs,
              status: hasCritical ? 'failed' : 'completed',
              summary:
                unresolved.length > 0
                  ? `QA detected ${unresolved.length} issue(s): ${unresolved.map((d) => d.title).join('; ')}`
                  : isRetestPass
                  ? `QA retest passed all regression checks (Quality ${Math.round(nextProj.qualityScore)}/100)`
                  : `QA passed functional & responsive checks (Quality ${Math.round(nextProj.qualityScore)}/100)`,
              artifactPath: 'tests/responsive.spec.ts',
              command: isRetestPass ? 'vitest run --retest' : 'vitest run tests/',
            },
          ],
          terminals: [
            {
              id: `term_${params.activity.id}_qa_res`,
              projectId: nextProj.id,
              taskId: `${params.activity.id}_qa`,
              executionId: params.activity.id,
              timestamp: params.clock.simEpochMs,
              command: isRetestPass ? 'vitest run --retest' : 'vitest run tests/',
              lines:
                unresolved.length > 0
                  ? [
                      `> vitest run tests/`,
                      `${unresolved.length} check(s) flagged:`,
                      ...unresolved.map((d) => `  FAIL [${d.severity}] ${d.title}`),
                    ]
                  : [
                      `> ${isRetestPass ? 'vitest run --retest' : 'vitest run tests/'}`,
                      `All functional & responsive checks passed (${Math.round(nextProj.qualityScore)}/100)`,
                    ],
              outcome: hasCritical || unresolved.length > 0 ? 'error' : 'ok',
            },
          ],
        }
        ),
        params.academyState,
        params.skills,
        capScore
      );

      if (hasCritical) {
        nextProj = {
          ...nextProj,
          state: 'qa_review',
          waitingReason: 'human_approval',
          progressPct: 86,
          activeGate: makeGateForType(nextProj, 'qa_review'),
        };
      } else {
        const r = advanceToStageOrGate({
          project: nextProj,
          clock: nextClock,
          nextAutoStage: 'packaging',
          nextAutoTaskName: 'Release Engineer: Package Product & Handover Docs',
          nextAutoRole: 'reviewer',
          durationSimMinutes: stageDur('packaging'),
          gateToCheck: 'qa_review',
          progressPct: 90,
        });
        nextProj = r.project;
        nextClock = r.clock;
      }
    }
  } else if (stage === 'packaging') {
    const unresolvedCritical = (nextProj.defects ?? []).some(
      (d) => !d.resolved && d.severity === 'critical'
    );
    nextProj = {
      ...nextProj,
      qaStatus: unresolvedCritical ? 'failed' : 'passed',
      state: 'final_review',
      waitingReason: 'human_approval',
      progressPct: 95,
      activeGate: makeGateForType(
        {
          ...nextProj,
          qaStatus: unresolvedCritical ? 'failed' : 'passed',
        },
        'final_review'
      ),
    };
  }

  if (nextProj.activeGate) {
    nextProj = appendProjectWorkspaceRecords(nextProj, {
      events: [
        {
          id: `ev_gate_${nextProj.id}_${nextProj.activeGate.gateType}_${params.clock.simEpochMs}`,
          projectId: nextProj.id,
          taskId: `gate_${nextProj.activeGate.gateType}`,
          agentId: 'human_lead',
          agentRole: 'reviewer',
          executionId: params.activity.id,
          stage: nextProj.state,
          eventType: 'gate_waiting',
          timestamp: params.clock.simEpochMs,
          status: 'waiting',
          summary: `Awaiting approval: ${nextProj.activeGate.title}`,
        },
      ],
    });
  }

  return {
    handled: true,
    nextProjects: params.projects.map((p, i) => (i === idx ? nextProj : p)),
    nextAiCore,
    nextClock,
    gateTriggeredProject: nextProj.activeGate ? nextProj : undefined,
    routerSwitchEvents: exec.routerSwitchEvents,
  };
}

/**
 * Applies a founder's Human-in-the-Loop gate decision to ONE project while leaving
 * every other project & Study activity unaffected, then resumes workflow progression.
 */
export function submitHumanGateDecisionOnProject(params: {
  projects: StudioProject[];
  clock: GameClockState;
  projectId: string;
  decisionId: string;
  academyState?: PlayerAcademyState;
  skills?: Record<SkillId, SkillState>;
  modelCapabilityScore?: number;
}): {
  ok: boolean;
  nextProjects: StudioProject[];
  nextClock: GameClockState;
  completedProject?: StudioProject;
  error?: string;
  missingCompetency?: {
    lessonId: string;
    conceptId: string;
    titleEn: string;
    titleVi: string;
  };
} {
  const idx = params.projects.findIndex((p) => p.id === params.projectId);
  if (idx === -1) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'project_not_found',
    };
  }

  const proj = params.projects[idx];
  if (!proj.activeGate) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'no_active_gate',
    };
  }

  const gateType = proj.activeGate.gateType;
  if (isDemoEdition() && params.academyState) {
    const gateEval = evaluateGateOptionCompetency(
      gateType,
      params.decisionId,
      params.academyState,
      params.skills
    );
    if (!gateEval.unlocked) {
      const firstMiss = gateEval.missing[0];
      return {
        ok: false,
        nextProjects: params.projects,
        nextClock: params.clock,
        error: 'academy_prerequisite_incomplete',
        missingCompetency: firstMiss
          ? {
              lessonId: firstMiss.lessonId,
              conceptId: firstMiss.conceptId,
              titleEn: firstMiss.lessonTitleEn,
              titleVi: firstMiss.lessonTitleVi,
            }
          : undefined,
      };
    }
  }

  const decisionTag = params.decisionId.startsWith('design_')
    ? 'design_selected'
    : params.decisionId;
  let nextProj: StudioProject = {
    ...proj,
    activeGate: null,
    appliedDecisions: Array.from(new Set([...(proj.appliedDecisions ?? []), decisionTag])),
  };
  let nextClock = params.clock;
  const modelCap = params.modelCapabilityScore ?? 82;
  const required = getRequiredGatesForSetup({
    autonomyMode: proj.autonomyMode,
    scope: proj.scope,
  });

  if (gateType === 'requirements_review') {
    if (params.decisionId === 'add_feature') {
      nextProj = {
        ...nextProj,
        coreFeatures: [...nextProj.coreFeatures, 'Analytics & Growth Telemetry'],
        estimatedRewardMoney: Math.round(nextProj.estimatedRewardMoney * 1.15),
        qualityScore: Math.min(99, nextProj.qualityScore + 2),
      };
    } else if (params.decisionId === 'trim_scope') {
      nextProj = {
        ...nextProj,
        coreFeatures: nextProj.coreFeatures.slice(0, Math.max(2, nextProj.coreFeatures.length - 1)),
        estimatedRewardMoney: Math.round(nextProj.estimatedRewardMoney * 0.9),
      };
    }
    const sched = scheduleProjectStage(
      nextClock,
      nextProj,
      'design',
      'UI/UX Designer: Create Design Directions',
      'designer',
      25
    );
    nextClock = sched.clock;
    nextProj = { ...nextProj, state: 'design', progressPct: 32 };
  } else if (gateType === 'design_approval') {
    const idea = STUDIO_IDEA_CATALOG.find((i) => i.id === proj.ideaId);
    const chosenDir = idea?.designDirections.find(
      (d) => `design_${d.id}` === params.decisionId
    );
    if (chosenDir) {
      nextProj = {
        ...nextProj,
        visualDirection: chosenDir.label,
        qualityScore: Math.min(99, nextProj.qualityScore + chosenDir.qualityDelta),
      };
    } else if (params.decisionId === 'revise_design' || params.decisionId === 'polish_hierarchy') {
      const isHierarchyPolish = params.decisionId === 'polish_hierarchy';
      nextProj = recomputeGroundedDemoQuality(
        {
          ...nextProj,
          revisionCount: nextProj.revisionCount + 1,
          qualityScore: Math.min(99, nextProj.qualityScore + (isHierarchyPolish ? 6 : 4)),
          state: 'design',
          progressPct: 38,
        },
        params.academyState,
        params.skills,
        modelCap
      );
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'design',
        isHierarchyPolish
          ? 'UI/UX Designer: Visual Hierarchy, Typography & Contrast Polish'
          : 'UI/UX Designer: Substantial Visual Redesign & Flow Revision',
        'designer',
        isHierarchyPolish ? 18 : 25,
        { isRevision: true }
      );
      nextClock = sched.clock;
      return {
        ok: true,
        nextClock,
        nextProjects: params.projects.map((p, i) => (i === idx ? nextProj : p)),
      };
    }

    if (required.includes('architecture_review')) {
      nextProj = {
        ...nextProj,
        state: 'architecture_review',
        progressPct: 48,
        activeGate: makeGateForType(nextProj, 'architecture_review'),
      };
    } else {
      const spawned = spawnImplementationSubAgents(nextProj, nextClock);
      nextProj = spawned.project;
      nextClock = spawned.clock;
    }
  } else if (gateType === 'architecture_review') {
    if (params.decisionId === 'harden_arch') {
      nextProj = {
        ...nextProj,
        qualityScore: Math.min(99, nextProj.qualityScore + 5),
      };
    }
    const spawned = spawnImplementationSubAgents(nextProj, nextClock);
    nextProj = spawned.project;
    nextClock = spawned.clock;
  } else if (gateType === 'milestone_review') {
    if (params.decisionId === 'refactor_code') {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'revising',
        'Coder: Refactor Architecture & Reduce Technical Debt',
        'coder',
        25,
        { isRefactor: true }
      );
      nextClock = sched.clock;
      nextProj = {
        ...nextProj,
        state: 'revising',
        revisionCount: nextProj.revisionCount + 1,
        qualityScore: Math.min(99, nextProj.qualityScore + 5),
        progressPct: 76,
      };
    } else {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'qa',
        'QA & Reviewer: Full Suite Verification',
        'qa',
        25
      );
      nextClock = sched.clock;
      nextProj = { ...nextProj, state: 'qa', progressPct: 78 };
    }
  } else if (gateType === 'qa_review') {
    if (
      params.decisionId === 'request_fixes' ||
      (params.decisionId === 'deep_qa_audit' && nextProj.openDefects > 0)
    ) {
      const isDeepAudit = params.decisionId === 'deep_qa_audit';
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'revising',
        isDeepAudit
          ? 'Coder & QA: Deep Regression Audit & Edge-Case Hardening'
          : 'Coder: Patch QA Defects & Prepare Re-verification',
        'coder',
        25,
        { fixDefects: true }
      );
      nextClock = sched.clock;
      const fixArt = getWorkspaceArtifactForStage(nextProj, 'revising', 'coder');
      nextProj = appendProjectWorkspaceRecords(
        {
          ...nextProj,
          state: 'revising',
          revisionCount: nextProj.revisionCount + 1,
          qualityScore: Math.min(99, nextProj.qualityScore + (isDeepAudit ? 9 : 7)),
          progressPct: 84,
        },
        {
          events: [
            {
              id: `ev_fix_${nextProj.id}_${params.clock.simEpochMs}`,
              projectId: nextProj.id,
              taskId: `fix_rev_${nextProj.revisionCount + 1}`,
              agentId: 'coder',
              agentRole: 'coder',
              executionId: `fix_${params.clock.simEpochMs}`,
              stage: 'revising',
              eventType: 'fixing',
              timestamp: params.clock.simEpochMs,
              status: 'in_progress',
              summary: isDeepAudit
                ? `Deep QA Audit resolving ${nextProj.openDefects} defect(s) & edge cases in ${fixArt.path}`
                : `Coder started fixing ${nextProj.openDefects} QA issue(s) in ${fixArt.path}`,
              artifactPath: fixArt.path,
            },
          ],
          terminals: [
            {
              id: `term_fix_${nextProj.id}_${params.clock.simEpochMs}`,
              projectId: nextProj.id,
              taskId: `fix_rev_${nextProj.revisionCount + 1}`,
              executionId: `fix_${params.clock.simEpochMs}`,
              timestamp: params.clock.simEpochMs,
              command: isDeepAudit
                ? `deep-qa-audit --fix --target ${fixArt.path}`
                : `patch-defects --target ${fixArt.path}`,
              lines: [
                `> Fixing ${nextProj.openDefects} QA defect(s) in ${fixArt.path}...`,
              ],
              outcome: 'running',
            },
          ],
        }
      );
    } else {
      const hasCriticalUnresolved = (nextProj.defects ?? []).some(
        (d) => !d.resolved && d.severity === 'critical'
      );
      if (params.decisionId === 'accept_limitations' && nextProj.openDefects > 0) {
        nextProj = {
          ...nextProj,
          knownLimitations: nextProj.knownLimitations + nextProj.openDefects,
          qualityScore: Math.max(55, nextProj.qualityScore - 7),
        };
      }
      if (hasCriticalUnresolved) {
        return {
          ok: false,
          nextProjects: params.projects,
          nextClock: params.clock,
          error: 'qa_failed_blocking_delivery',
        };
      }
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'packaging',
        'Release Engineer: Package Product & Delivery Notes',
        'reviewer',
        15
      );
      nextClock = sched.clock;
      nextProj = {
        ...nextProj,
        qaStatus: 'passed',
        state: 'packaging',
        progressPct: 92,
      };
    }
  } else if (gateType === 'final_review') {
    if (params.decisionId === 'final_polish') {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'packaging',
        'Release Engineer: Final Polish & Release Verification',
        'reviewer',
        15
      );
      nextClock = sched.clock;
      nextProj = {
        ...nextProj,
        revisionCount: nextProj.revisionCount + 1,
        qualityScore: Math.min(99, nextProj.qualityScore + 4),
        state: 'packaging',
        progressPct: 94,
      };
    } else {
      const hasCriticalUnresolved = (nextProj.defects ?? []).some(
        (d) => !d.resolved && d.severity === 'critical'
      );
      if (nextProj.qaStatus === 'failed' || hasCriticalUnresolved) {
        return {
          ok: false,
          nextProjects: params.projects,
          nextClock: params.clock,
          error: 'qa_failed_blocking_delivery',
        };
      }
      nextProj = recomputeGroundedDemoQuality(
        nextProj,
        params.academyState,
        params.skills,
        modelCap
      );
      const qualityMult =
        nextProj.qualityScore >= 90
          ? 1.18
          : nextProj.qualityScore >= 80
          ? 1.02
          : 0.85;
      // Internal Studio Products launch at $0 immediate cash and earn via real post-launch market traction;
      // B2B service client contracts settle their agreed handover milestone fee.
      const revenueEarned =
        nextProj.monetizationModel === 'b2b_service'
          ? Math.round(nextProj.estimatedRewardMoney * qualityMult)
          : 0;
      const netProfit =
        Math.round((revenueEarned - nextProj.totalCostUsd) * 100) / 100;
      nextProj = appendProjectWorkspaceRecords(
        {
          ...nextProj,
          qaStatus: 'passed',
          state: 'completed',
          waitingReason: null,
          progressPct: 100,
          completedAtSimMs: params.clock.simEpochMs,
          revenueEarned,
          netProfit,
          settledToEconomy: true,
          deliverableSummary: `Delivered "${nextProj.title}" (${nextProj.visualDirection}) via ${getProviderDisplayName(nextProj.providerId)} (${getModelDisplayName(nextProj.mainModelId)}) • Quality ${nextProj.qualityScore}/100 • ${nextProj.totalTokensUsed.toLocaleString()} tokens${revenueEarned > 0 ? ` • Client Fee +$${revenueEarned}` : ' • Launched to My Products ($0/day initial traction)'}.`,
        },
        {
          events: [
            {
              id: `ev_delivered_${nextProj.id}_${params.clock.simEpochMs}`,
              projectId: nextProj.id,
              taskId: 'delivery',
              agentId: 'reviewer',
              agentRole: 'reviewer',
              executionId: `deliver_${params.clock.simEpochMs}`,
              stage: 'completed',
              eventType: 'completed',
              timestamp: params.clock.simEpochMs,
              status: 'completed',
              summary: `Delivered "${nextProj.title}" (Quality ${Math.round(nextProj.qualityScore)}/100)`,
              artifactPath: 'RELEASE_NOTES.md',
            },
          ],
          terminals: [
            {
              id: `term_delivered_${nextProj.id}_${params.clock.simEpochMs}`,
              projectId: nextProj.id,
              taskId: 'delivery',
              executionId: `deliver_${params.clock.simEpochMs}`,
              timestamp: params.clock.simEpochMs,
              command: 'npm run build && release-product',
              lines: [
                '> npm run build && release-product',
                `Build & verification succeeded — "${nextProj.title}" delivered (${Math.round(nextProj.qualityScore)}/100).`,
              ],
              outcome: 'ok',
            },
          ],
        }
      );
      return {
        ok: true,
        nextClock,
        completedProject: nextProj,
        nextProjects: params.projects.map((p, i) => (i === idx ? nextProj : p)),
      };
    }
  }

  nextProj = recomputeGroundedDemoQuality(
    nextProj,
    params.academyState,
    params.skills,
    modelCap
  );
  return {
    ok: true,
    nextClock,
    nextProjects: params.projects.map((p, i) => (i === idx ? nextProj : p)),
  };
}

/**
 * Creates an immutable historical snapshot of a project's AI provider assignment
 * so display metadata remains intact even if the account or plan is later deleted.
 */
export function createProviderAssignmentSnapshot(
  core: AiCoreState,
  ref: {
    providerId: string;
    accountId: string;
    subscriptionInstanceId: string;
    mainModelId: string;
  },
  assignedAtSimMs: number,
  status: ProviderAssignmentSnapshot['status']
): ProviderAssignmentSnapshot {
  const acct = core.accounts[ref.accountId];
  const sub = ref.subscriptionInstanceId
    ? core.subscriptions?.[ref.subscriptionInstanceId]
    : undefined;
  const provId = acct?.providerId ?? ref.providerId;
  const planId = sub?.planId ?? acct?.planKey ?? acct?.planId;
  const model = core.models[ref.mainModelId];
  return {
    providerId: provId,
    providerName: getProviderDisplayName(provId),
    accountId: ref.accountId,
    accountDisplayName: acct?.displayName ?? ref.accountId,
    subscriptionInstanceId: ref.subscriptionInstanceId,
    planId,
    planName: planId ? getPlanDisplayName(planId) : undefined,
    modelId: ref.mainModelId,
    modelName: model?.officialName ?? getModelDisplayName(ref.mainModelId, core.models),
    assignedAtSimMs,
    status,
  };
}

/**
 * Resolves a safe recoverable stage/role checkpoint for any active/paused project
 * whose `pauseInfo` is absent (for example after legacy `pause_and_delete` or save migration).
 */
export function buildFallbackPauseInfoForProject(
  project: StudioProject,
  core: AiCoreState,
  simEpochMs: number,
  reason: ProjectPauseInfo['reason'],
  message: string
): ProjectPauseInfo {
  const validWorkStages: StudioProjectState[] = [
    'planning',
    'research',
    'design',
    'architecture',
    'implementation',
    'qa',
    'packaging',
    'revising',
  ];
  const interrupted = project.interruptedTask;
  const rawStage = interrupted?.stage ?? project.pauseInfo?.checkpointStage ?? project.state;
  const stage: StudioProjectState = validWorkStages.includes(rawStage)
    ? rawStage
    : project.subTasksDone > 0 || (project.implWave ?? 1) > 1
    ? 'implementation'
    : 'planning';
  const roleByStage: Record<string, ProjectAgentRole> = {
    planning: 'planner',
    research: 'researcher',
    design: 'designer',
    architecture: 'architect',
    implementation: 'coder',
    qa: 'qa',
    packaging: 'reviewer',
    revising: 'coder',
  };
  const taskNameByStage: Record<string, string> = {
    planning: 'Product Discovery & Requirements Analysis',
    research: 'User & Technical Research',
    design: 'UI/UX Design & System Tokens',
    architecture: 'System Architecture Blueprint',
    implementation: `Implementation Wave ${project.implWave ?? 1}`,
    qa: 'QA Verification & Defect Audit',
    packaging: 'Release Packaging & Verification',
    revising: 'Targeted Revision Pass',
  };
  const quotaView = getAccountQuotaStatus(core, project.accountId, simEpochMs);
  return {
    reason,
    errorCode: reason,
    message,
    providerId: project.providerId,
    accountId: project.accountId,
    subscriptionInstanceId: project.subscriptionInstanceId,
    modelId: project.mainModelId,
    quotaUsed: quotaView?.fiveHour.quotaUsed ?? 0,
    quotaTotal: quotaView?.fiveHour.quotaTotal ?? 0,
    quotaRemaining: quotaView?.fiveHour.quotaRemaining ?? 0,
    requiredTokens: project.pauseInfo?.requiredTokens ?? 0,
    availableTokens: quotaView?.fiveHour.quotaRemaining ?? 0,
    resetAt: null,
    quotaWindowType: 'five_hour',
    pausedAtSimMs: project.pauseInfo?.pausedAtSimMs ?? interrupted?.interruptedAtSimMs ?? simEpochMs,
    checkpointStage: stage,
    checkpointTaskName: interrupted?.taskName ?? project.pauseInfo?.checkpointTaskName ?? taskNameByStage[stage] ?? 'Resume Project Work',
    checkpointAgentRole: interrupted?.agentRole ?? project.pauseInfo?.checkpointAgentRole ?? roleByStage[stage] ?? 'coder',
    checkpointDurationSimMinutes: interrupted?.durationSimMinutes ?? project.pauseInfo?.checkpointDurationSimMinutes ?? 35,
    checkpointRemainingTurns: interrupted?.remainingTurns ?? project.pauseInfo?.checkpointRemainingTurns,
    checkpointSubtaskRemainingTurns: interrupted?.subtaskRemainingTurns ?? project.pauseInfo?.checkpointSubtaskRemainingTurns,
    checkpointIsRevision: interrupted?.isRevision ?? project.pauseInfo?.checkpointIsRevision,
    checkpointFixDefects: interrupted?.fixDefects ?? project.pauseInfo?.checkpointFixDefects,
    checkpointIsRefactor: interrupted?.isRefactor ?? project.pauseInfo?.checkpointIsRefactor,
    checkpointIsRetest: interrupted?.isRetest ?? project.pauseInfo?.checkpointIsRetest,
    waitingForReset: false,
  };
}

export const LEGACY_PROVIDER_ID_MAP: Readonly<Record<string, string>> = {
  sunlit_simulated: 'openai',
};

/**
 * Deterministic, idempotent save-migration & validation pass for project provider references.
 * - Remaps known legacy provider IDs (e.g. `sunlit_simulated` -> `openai`) when the account matches.
 * - Backfills `originalProviderSnapshot` for historical identification without exposing raw IDs.
 * - Migrates stranded `state: 'paused'` + `manual_account_selection` projects into recoverable
 *   `waiting_for_resources` with an authoritative `pauseInfo` so Change AI Provider is always reachable.
 * - NEVER silently replaces missing/deleted/unknown provider references with arbitrary defaults.
 * - NEVER forces `waitingForReset: true` on non-resettable pause reasons.
 */
export function migrateAndValidateProjectProviderReferences(
  projects: StudioProject[],
  core: AiCoreState,
  simEpochMs: number
): { nextProjects: StudioProject[]; migratedCount: number; recoveryRequiredIds: string[] } {
  let migratedCount = 0;
  const recoveryRequiredIds: string[] = [];
  const retiredModels = new Set<string>(RETIRED_LEGACY_MODEL_IDS);

  const nextProjects: StudioProject[] = projects.map((rawProj): StudioProject => {
    const originalSnapshot =
      rawProj.originalProviderSnapshot ??
      createProviderAssignmentSnapshot(
        core,
        rawProj,
        rawProj.createdAtSimMs,
        core.accounts[rawProj.accountId]?.removedAt ? 'detached_deleted' : 'active'
      );

    // Preserve terminal history records without altering their state
    if (
      rawProj.state === 'completed' ||
      rawProj.state === 'cancelled' ||
      rawProj.state === 'failed'
    ) {
      if (!rawProj.originalProviderSnapshot) {
        migratedCount += 1;
        return { ...rawProj, originalProviderSnapshot: originalSnapshot };
      }
      return rawProj;
    }

    let proj: StudioProject = {
      ...rawProj,
      originalProviderSnapshot: originalSnapshot,
    };

    // 1. Deterministic legacy provider ID mapping
    const mappedProviderId = LEGACY_PROVIDER_ID_MAP[proj.providerId];
    if (mappedProviderId) {
      const acct = core.accounts[proj.accountId];
      if (!acct || acct.providerId === mappedProviderId) {
        proj = {
          ...proj,
          providerId: mappedProviderId,
          subscriptionInstanceId:
            acct?.subscriptionInstanceId ?? proj.subscriptionInstanceId,
        };
        migratedCount += 1;
      }
    }

    const acct = core.accounts[proj.accountId];
    const sub = acct?.subscriptionInstanceId
      ? core.subscriptions?.[acct.subscriptionInstanceId]
      : proj.subscriptionInstanceId
      ? core.subscriptions?.[proj.subscriptionInstanceId]
      : undefined;

    // 2. Repair drifted subscriptionInstanceId when the account itself is valid
    if (
      acct &&
      !acct.removedAt &&
      acct.subscriptionInstanceId &&
      proj.subscriptionInstanceId !== acct.subscriptionInstanceId
    ) {
      proj = {
        ...proj,
        providerId: acct.providerId,
        subscriptionInstanceId: acct.subscriptionInstanceId,
      };
      migratedCount += 1;
    }

    // 3. Respect active human-in-the-loop gate if project is paused on approval
    if (proj.activeGate !== null) {
      return proj;
    }

    // 4. Detect missing / deleted / removed account
    if (!acct || Boolean(acct.removedAt)) {
      const isDeleted = Boolean(acct?.removedAt);
      const reason: ProjectPauseInfo['reason'] = isDeleted
        ? 'account_removed'
        : 'provider_reassignment_required';
      const pauseInfo =
        proj.pauseInfo &&
        (proj.pauseInfo.reason === 'account_removed' ||
          proj.pauseInfo.reason === 'provider_reassignment_required')
          ? { ...proj.pauseInfo, waitingForReset: false }
          : buildFallbackPauseInfoForProject(
              proj,
              core,
              simEpochMs,
              reason,
              isDeleted
                ? 'Assigned AI account or package was deleted. Choose another active account to continue.'
                : 'Original AI provider reference could not be resolved. Please reassign an active provider account.'
            );
      recoveryRequiredIds.push(proj.id);
      if (
        proj.state !== 'waiting_for_resources' ||
        proj.waitingReason !== 'manual_account_selection' ||
        proj.pauseInfo?.reason !== pauseInfo.reason ||
        proj.pauseInfo?.waitingForReset !== false
      ) {
        migratedCount += 1;
      }
      return {
        ...proj,
        state: 'waiting_for_resources',
        waitingReason: 'manual_account_selection',
        providerRecoveryReason: isDeleted ? 'account_deleted' : 'missing_reference',
        pauseInfo,
        originalProviderSnapshot: {
          ...originalSnapshot,
          status: isDeleted ? 'detached_deleted' : 'unavailable',
        },
      };
    }

    // 5. Detect inactive/expired subscription or deactivated account
    if (!acct.subscriptionActive || acct.status !== 'active' || !sub || sub.status !== 'active') {
      const pauseInfo = buildFallbackPauseInfoForProject(
        proj,
        core,
        simEpochMs,
        'subscription_inactive',
        'Assigned AI subscription is expired or inactive. Renew it or switch to another active account.'
      );
      recoveryRequiredIds.push(proj.id);
      if (
        proj.state !== 'waiting_for_resources' ||
        proj.waitingReason !== 'manual_account_selection' ||
        proj.pauseInfo?.waitingForReset !== false
      ) {
        migratedCount += 1;
      }
      return {
        ...proj,
        state: 'waiting_for_resources',
        waitingReason: 'manual_account_selection',
        providerRecoveryReason: 'subscription_expired',
        pauseInfo,
      };
    }

    // 6. Detect retired / unavailable model on an otherwise active account
    const allowedModels = getSelectableModelsForSubscription(core, sub.id);
    const modelStillValid =
      !retiredModels.has(proj.mainModelId) &&
      allowedModels.some((m) => m.id === proj.mainModelId);
    if (!modelStillValid && proj.state !== 'completed') {
      const pauseInfo = buildFallbackPauseInfoForProject(
        proj,
        core,
        simEpochMs,
        'model_unavailable',
        'The previously selected model is no longer available on this account. Choose a compatible model or switch account.'
      );
      recoveryRequiredIds.push(proj.id);
      migratedCount += 1;
      return {
        ...proj,
        state: 'waiting_for_resources',
        waitingReason: 'manual_account_selection',
        providerRecoveryReason: 'model_unavailable',
        pauseInfo,
      };
    }

    // 7. Migrate stranded `state: 'paused'` + `manual_account_selection` projects cleanly
    if (proj.state === 'paused' && (proj.waitingReason === 'manual_account_selection' || proj.pauseInfo)) {
      const pauseInfo = proj.pauseInfo
        ? {
            ...proj.pauseInfo,
            waitingForReset:
              isPauseReasonAutoResettable(proj.pauseInfo.reason) &&
              proj.waitingReason !== 'manual_account_selection' &&
              Boolean(proj.pauseInfo.waitingForReset),
          }
        : buildFallbackPauseInfoForProject(
            proj,
            core,
            simEpochMs,
            'provider_reassignment_required',
            'Project paused awaiting provider confirmation. Reassign an active account to continue.'
          );
      recoveryRequiredIds.push(proj.id);
      migratedCount += 1;
      return {
        ...proj,
        state: 'waiting_for_resources',
        waitingReason: proj.waitingReason ?? 'manual_account_selection',
        providerRecoveryReason: proj.providerRecoveryReason ?? 'account_unavailable',
        pauseInfo,
      };
    }

    // 8. Ensure non-resettable pause reasons never keep `waitingForReset: true` (prevents resume loops)
    if (proj.pauseInfo) {
      const canAutoReset =
        isPauseReasonAutoResettable(proj.pauseInfo.reason) &&
        proj.waitingReason !== 'manual_account_selection' &&
        (proj.consecutiveImmediatePauses ?? 0) < 2;
      if (!canAutoReset && proj.pauseInfo.waitingForReset) {
        migratedCount += 1;
        return {
          ...proj,
          pauseInfo: {
            ...proj.pauseInfo,
            waitingForReset: false,
          },
        };
      }
    }

    return proj;
  });

  return { nextProjects, migratedCount, recoveryRequiredIds };
}

/**
 * Safely cancels a project while preserving its completed timeline, token totals,
 * and cost history inside the project and ledger.
 */
export function cancelStudioProject(
  projects: StudioProject[],
  clock: GameClockState,
  projectId: string,
  reason = 'Cancelled by player'
): { ok: boolean; nextProjects: StudioProject[]; nextClock: GameClockState; cancelledProject?: StudioProject } {
  const idx = projects.findIndex((p) => p.id === projectId);
  if (idx === -1) {
    return { ok: false, nextProjects: projects, nextClock: clock };
  }
  const proj = projects[idx];
  if (proj.state === 'completed' || proj.state === 'cancelled') {
    return { ok: false, nextProjects: projects, nextClock: clock };
  }
  const nextActivities = clock.scheduledActivities.map((a) =>
    a.payload?.studioProjectId === projectId && a.status === 'in_progress'
      ? { ...a, status: 'cancelled' as const }
      : a
  );
  const cancelled: StudioProject = appendProjectWorkspaceRecords(
    {
      ...proj,
      state: 'cancelled',
      waitingReason: null,
      activeGate: null,
      pauseInfo: null,
      interruptedTask: null,
      providerRecoveryReason: null,
      deliverableSummary: reason,
    },
    {
      events: [
        {
          id: `ev_cancelled_${proj.id}_${clock.simEpochMs}`,
          projectId: proj.id,
          taskId: 'cancelled',
          agentId: 'player',
          agentRole: 'reviewer',
          executionId: `cancel_${clock.simEpochMs}`,
          stage: 'cancelled',
          eventType: 'paused',
          timestamp: clock.simEpochMs,
          status: 'waiting',
          summary: reason,
        },
      ],
    }
  );
  return {
    ok: true,
    cancelledProject: cancelled,
    nextClock: { ...clock, scheduledActivities: nextActivities },
    nextProjects: projects.map((p, i) => (i === idx ? cancelled : p)),
  };
}

/**
 * OPTION A: Manually switch a project's executing AI account (same Provider or another Provider).
 * - Preserves completed progress & historical usage records.
 * - Keeps existing model if compatible; otherwise requires explicit `newModelId` selection.
 * - Works for `waiting_for_resources`, `paused`, `manual_account_selection`, and deleted-account recovery
 *   even if `pauseInfo` was absent.
 * - Immediately schedules the paused/interrupted checkpoint task without duplicating billing.
 */
export function switchProjectAccount(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  projectId: string;
  targetAccountId: string;
  newModelId?: string;
  quotaNowMs: number;
  walletBalanceUsd?: number;
}): {
  ok: boolean;
  nextProjects: StudioProject[];
  nextClock: GameClockState;
  error?: string;
  compatibleModels?: CoreModelSpec[];
} {
  const idx = params.projects.findIndex((p) => p.id === params.projectId);
  if (idx === -1) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'project_not_found',
    };
  }

  const proj = params.projects[idx];
  const core = reconcileAllPools(params.aiCore, params.quotaNowMs);
  const targetAcct = core.accounts[params.targetAccountId];
  if (!targetAcct || targetAcct.removedAt) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'account_not_found',
    };
  }

  const targetSub = targetAcct.subscriptionInstanceId
    ? core.subscriptions?.[targetAcct.subscriptionInstanceId]
    : undefined;
  if (!targetSub || targetSub.status !== 'active' || !targetAcct.subscriptionActive || targetAcct.status !== 'active') {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'account_unavailable',
    };
  }

  // Validate target account's OWN isolated quota pools (manual switching explicitly ignores auto-routing toggle!)
  const targetQuota = getAccountQuotaStatus(core, targetAcct.id, params.quotaNowMs);
  if (!targetQuota) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'account_unavailable',
    };
  }
  const isTargetPayg = isUsageBasedApiAccount(targetAcct);

  if (!isTargetPayg && targetQuota.weekly.quotaRemaining <= 0) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'monthly_quota_exhausted',
    };
  }
  if (!isTargetPayg && targetQuota.fiveHour.quotaRemaining <= 0) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'insufficient_remaining_quota',
    };
  }
  if (
    isTargetPayg &&
    (targetAcct.budget.prepaidCreditBalanceUsd ?? 0) <= 0
  ) {
    if (!targetAcct.budget.creditOveragesEnabled) {
      return {
        ok: false,
        nextProjects: params.projects,
        nextClock: params.clock,
        error: 'insufficient_prepaid_credits',
      };
    }
    if (
      typeof params.walletBalanceUsd === 'number' &&
      params.walletBalanceUsd <= 0
    ) {
      return {
        ok: false,
        nextProjects: params.projects,
        nextClock: params.clock,
        error: 'insufficient_wallet_for_overage',
      };
    }
  }
  if (
    targetAcct.budget.monthlyBudgetUsd !== null &&
    targetAcct.budget.spentThisPeriodUsd >= targetAcct.budget.monthlyBudgetUsd
  ) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'budget_limit_exceeded',
    };
  }
  if (
    targetAcct.providerOverloadUntilSimMs &&
    params.quotaNowMs < targetAcct.providerOverloadUntilSimMs
  ) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'provider_overloaded',
    };
  }
  const targetCanonical = getAccountCanonicalStatus(core, targetAcct.id, params.quotaNowMs);
  if (targetCanonical.blockingReason === 'rpd_limit_exceeded') {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'rpd_limit_exceeded',
    };
  }
  if (
    targetCanonical.blockingReason === 'monthly_spending_cap_reached'
  ) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'budget_limit_exceeded',
    };
  }

  if (targetAcct.activeConcurrency >= targetAcct.maxConcurrency) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'concurrency_limit_reached',
    };
  }

  const compatibleModels = getSelectableModelsForSubscription(core, targetSub.id);
  const supportsCurrentModel = compatibleModels.some((m) => m.id === proj.mainModelId);
  let resolvedModelId = proj.mainModelId;

  if (!supportsCurrentModel) {
    if (
      params.newModelId &&
      compatibleModels.some((m) => m.id === params.newModelId)
    ) {
      resolvedModelId = params.newModelId;
    } else {
      return {
        ok: false,
        nextProjects: params.projects,
        nextClock: params.clock,
        error: 'model_incompatible_select_model',
        compatibleModels,
      };
    }
  } else if (
    params.newModelId &&
    compatibleModels.some((m) => m.id === params.newModelId)
  ) {
    resolvedModelId = params.newModelId;
  }

  const prevSnapshot = createProviderAssignmentSnapshot(
    core,
    proj,
    params.quotaNowMs,
    core.accounts[proj.accountId]?.removedAt ? 'detached_deleted' : 'migrated'
  );
  const nextHistory = [
    ...(proj.providerHistory ?? []),
    ...(proj.accountId !== targetAcct.id || proj.mainModelId !== resolvedModelId
      ? [prevSnapshot]
      : []),
  ].slice(-20);

  const originalSnapshot =
    proj.originalProviderSnapshot ??
    createProviderAssignmentSnapshot(
      core,
      proj,
      proj.createdAtSimMs,
      core.accounts[proj.accountId]?.removedAt ? 'detached_deleted' : 'active'
    );

  const needsResume =
    proj.state === 'waiting_for_resources' ||
    proj.state === 'paused' ||
    proj.waitingReason === 'manual_account_selection' ||
    Boolean(proj.pauseInfo) ||
    Boolean(proj.interruptedTask);

  const checkpointPauseInfo =
    proj.pauseInfo ??
    (needsResume
      ? buildFallbackPauseInfoForProject(
          proj,
          core,
          params.clock.simEpochMs,
          'provider_reassignment_required',
          'Resuming project on newly assigned AI provider.'
        )
      : null);

  let updatedProj: StudioProject = {
    ...proj,
    providerId: targetAcct.providerId,
    accountId: targetAcct.id,
    subscriptionInstanceId: targetSub.id,
    mainModelId: resolvedModelId,
    originalProviderSnapshot: originalSnapshot,
    providerHistory: nextHistory,
    providerRecoveryReason: null,
    interruptedTask: null,
    lastAutoResumeAttemptAtSimMs: null,
    consecutiveImmediatePauses: 0,
    waitingReason: null,
    pauseInfo: null,
  };
  let nextClock = params.clock;

  // Cancel any leftover in-flight activities for this project on the old account before rescheduling
  nextClock = {
    ...nextClock,
    scheduledActivities: nextClock.scheduledActivities.map((a) =>
      a.payload?.studioProjectId === proj.id &&
      a.status === 'in_progress' &&
      String(a.payload?.accountId ?? proj.accountId) !== targetAcct.id
        ? { ...a, status: 'cancelled' as const }
        : a
    ),
  };

  if (needsResume && checkpointPauseInfo && !proj.activeGate) {
    const resumed = scheduleCheckpointTask(updatedProj, nextClock, checkpointPauseInfo);
    updatedProj = resumed.project;
    nextClock = resumed.clock;
  }

  updatedProj = appendProjectWorkspaceRecords(updatedProj, {
    events: [
      {
        id: `ev_switch_provider_${proj.id}_${params.clock.simEpochMs}`,
        projectId: proj.id,
        taskId: `switch_provider_${params.clock.simEpochMs}`,
        agentId: 'player',
        agentRole: 'reviewer',
        executionId: `switch_${params.clock.simEpochMs}`,
        stage: updatedProj.state,
        eventType: 'started',
        timestamp: params.clock.simEpochMs,
        status: 'in_progress',
        summary: `Reassigned project from ${prevSnapshot.accountDisplayName} to ${targetAcct.displayName} (${getModelDisplayName(resolvedModelId, core.models)}). Completed progress and billing history preserved.`,
      },
    ],
  });

  return {
    ok: true,
    nextClock,
    nextProjects: params.projects.map((p, i) => (i === idx ? updatedProj : p)),
  };
}

/**
 * OPTION B: Keep project assigned to its exhausted account and mark it waiting for quota reset.
 */
export function setProjectWaitForQuotaReset(params: {
  projects: StudioProject[];
  projectId: string;
}): { ok: boolean; nextProjects: StudioProject[]; error?: string } {
  const idx = params.projects.findIndex((p) => p.id === params.projectId);
  if (idx === -1) {
    return { ok: false, nextProjects: params.projects, error: 'project_not_found' };
  }
  const proj = params.projects[idx];
  if (!proj.pauseInfo) {
    return { ok: false, nextProjects: params.projects, error: 'project_not_paused' };
  }
  const canAutoWaitReset =
    proj.pauseInfo.reason === 'quota_exhausted' ||
    proj.pauseInfo.reason === 'monthly_quota_exhausted' ||
    proj.pauseInfo.reason === 'insufficient_remaining_quota' ||
    proj.pauseInfo.reason === 'rate_limited' ||
    proj.pauseInfo.reason === 'concurrency_limit' ||
    proj.pauseInfo.reason === 'budget_exhausted';
  const updated: StudioProject = {
    ...proj,
    waitingReason: canAutoWaitReset ? 'quota_reset' : proj.waitingReason,
    pauseInfo: {
      ...proj.pauseInfo,
      waitingForReset: true,
    },
  };
  return {
    ok: true,
    nextProjects: params.projects.map((p, i) => (i === idx ? updated : p)),
  };
}

function mapCanonicalBlockerToRejectionCode(blocker: AccountBlockingReason): string {
  switch (blocker) {
    case 'insufficient_prepaid_credits':
      return 'insufficient_prepaid_credits';
    case 'insufficient_wallet_for_overage':
      return 'insufficient_wallet_for_overage';
    case 'monthly_spending_cap_reached':
      return 'budget_limit_exceeded';
    case 'session_quota_exhausted':
      return 'session_quota_exhausted';
    case 'weekly_quota_exhausted':
      return 'weekly_quota_exhausted';
    case 'subscription_inactive':
      return 'subscription_inactive';
    case 'account_disabled':
    case 'account_removed':
      return 'account_inactive';
    case 'account_not_found':
      return 'account_not_found';
    case 'concurrency_limit_reached':
      return 'concurrency_limit_reached';
    case 'rpm_limit_exceeded':
      return 'rpm_limit_exceeded';
    case 'tpm_limit_exceeded':
      return 'tpm_limit_exceeded';
    case 'rpd_limit_exceeded':
      return 'rpd_limit_exceeded';
    case 'provider_overloaded':
      return 'provider_overloaded';
    case 'model_unavailable':
      return 'model_unavailable';
    case 'cooldown_active':
      return 'rpm_limit_exceeded';
    default:
      return 'session_quota_exhausted';
  }
}

function isPauseReasonAccountRecoverable(reason: ProjectPauseInfo['reason']): boolean {
  return (
    reason === 'quota_exhausted' ||
    reason === 'monthly_quota_exhausted' ||
    reason === 'insufficient_remaining_quota' ||
    reason === 'rate_limited' ||
    reason === 'subscription_inactive' ||
    reason === 'account_inactive' ||
    reason === 'account_unavailable' ||
    reason === 'concurrency_limit' ||
    reason === 'budget_exhausted'
  );
}

function isPauseReasonAutoResettable(reason: ProjectPauseInfo['reason']): boolean {
  return (
    reason === 'quota_exhausted' ||
    reason === 'monthly_quota_exhausted' ||
    reason === 'insufficient_remaining_quota' ||
    reason === 'rate_limited' ||
    reason === 'concurrency_limit'
  );
}

const MIN_AUTO_RESUME_COOLDOWN_SIM_MS = 5 * 60_000;

/**
 * Authoritative reconciliation & recovery for paused projects on one or all accounts.
 * - Reconciles pools and cleans orphaned reservations on the assigned account(s).
 * - NEVER silently switches provider, account, or model.
 * - If the assigned account is now eligible and the pause reason is account/billing/quota
 *   recoverable, clears stale pauseInfo and resumes the project from its exact checkpoint.
 * - If still blocked (or blocked by a DIFFERENT constraint, e.g. $100 top-up cleared
 *   insufficient_prepaid_credits while Monthly Spending Cap $220/$200 still blocks),
 *   re-syncs pauseInfo to live canonical quota & exact active blocking reason so stale
 *   errors and outdated token numbers can never stay latched in UI or state.
 */
export function reconcileAndRecoverPausedProjects(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  quotaNowMs: number;
  targetAccountId?: string;
  autoResumeEligible?: boolean;
}): {
  nextProjects: StudioProject[];
  nextAiCore: AiCoreState;
  nextClock: GameClockState;
  resumedProjectIds: string[];
  updatedProjectIds: string[];
  releasedOrphanedReservations: number;
  routerSwitchEvents: RouterSwitchEvent[];
} {
  let nextAiCore = reconcileAllPools(params.aiCore, params.quotaNowMs);
  let nextClock = params.clock;
  const resumedProjectIds: string[] = [];
  const updatedProjectIds: string[] = [];
  const routerSwitchEvents: RouterSwitchEvent[] = [];
  let releasedOrphanedReservations = 0;
  const autoResume = params.autoResumeEligible !== false;

  // Reconcile targeted account (or all accounts assigned to paused projects)
  const accountsToReconcile = new Set<string>();
  if (params.targetAccountId) {
    accountsToReconcile.add(params.targetAccountId);
  } else {
    for (const p of params.projects) {
      if (p.state === 'waiting_for_resources' && p.accountId) {
        accountsToReconcile.add(p.accountId);
      }
    }
    // Also reconcile any active router-eligible accounts so stale reservations don't hide available failover targets
    if (isRouterAutomatic(nextAiCore)) {
      for (const acct of Object.values(nextAiCore.accounts)) {
        if (!acct.removedAt && acct.status === 'active') {
          accountsToReconcile.add(acct.id);
        }
      }
    }
  }
  for (const acctId of accountsToReconcile) {
    const rec = refreshAndReconcileAccountState(nextAiCore, acctId, params.quotaNowMs);
    nextAiCore = rec.core;
    releasedOrphanedReservations += rec.releasedOrphanedReservations;
  }

  // Track concurrency fairly FIFO across paused projects sharing an account
  const reservedConcurrencyByAcct: Record<string, number> = {};
  for (const [acctId, acct] of Object.entries(nextAiCore.accounts)) {
    reservedConcurrencyByAcct[acctId] = acct.activeConcurrency;
  }

  const pausedCandidates = params.projects
    .filter((proj) => {
      if (proj.state !== 'waiting_for_resources' || !proj.pauseInfo) return false;
      if (params.targetAccountId && proj.accountId !== params.targetAccountId) return false;
      if (proj.waitingReason === 'human_approval' || proj.activeGate) return false;
      return isPauseReasonAccountRecoverable(proj.pauseInfo.reason);
    })
    .sort(
      (a, b) =>
        (a.pauseInfo?.pausedAtSimMs ?? a.createdAtSimMs) -
        (b.pauseInfo?.pausedAtSimMs ?? b.createdAtSimMs)
    );

  const updatedMap = new Map<string, StudioProject>();

  for (const proj of pausedCandidates) {
    const pauseInfo = proj.pauseInfo!;
    const reqTokens = Math.max(1, pauseInfo.requiredTokens ?? 1);
    const model = nextAiCore.models[proj.mainModelId];
    const estCostUsd = model
      ? Math.max(
          0.001,
          (reqTokens / 1_000_000) *
            ((model.pricing.standardInputPerMillion ?? 1) * 0.65 +
              (model.pricing.outputPerMillion ?? 3) * 0.35)
        )
      : 0.01;

    const canonical = getAccountCanonicalStatus(
      nextAiCore,
      proj.accountId,
      params.quotaNowMs,
      reqTokens,
      estCostUsd
    );

    const acct = nextAiCore.accounts[proj.accountId];
    const sub = acct?.subscriptionInstanceId
      ? nextAiCore.subscriptions?.[acct.subscriptionInstanceId]
      : undefined;
    const modelAllowed =
      Boolean(sub) &&
      getSelectableModelsForSubscription(nextAiCore, sub!.id).some(
        (m) => m.id === proj.mainModelId
      );
    const usedSlots = reservedConcurrencyByAcct[proj.accountId] ?? 0;
    const hasConcurrencySlot =
      Boolean(acct) && usedSlots < Math.max(1, acct!.maxConcurrency);

    if (canonical.eligible && modelAllowed && hasConcurrencySlot) {
      if (autoResume) {
        reservedConcurrencyByAcct[proj.accountId] = usedSlots + 1;
        const resumedDraft: StudioProject = {
          ...proj,
          waitingReason: null,
          pauseInfo: null,
        };
        const resumed = scheduleCheckpointTask(resumedDraft, nextClock, pauseInfo);
        nextClock = resumed.clock;
        resumedProjectIds.push(proj.id);
        updatedMap.set(proj.id, {
          ...resumed.project,
          waitingReason: null,
          pauseInfo: null,
        });
      }
      continue;
    }

    // If Router is purchased, unlocked, enabled, and automatic (and project has no manual override),
    // automatically fail over to an eligible alternative account instead of staying blocked!
    const routerManaged = isProjectRouterAutomatic(nextAiCore, proj);
    let routerSearch: ReturnType<typeof selectBestRouterAccountForProject> | null = null;
    if (routerManaged && autoResume) {
      routerSearch = selectBestRouterAccountForProject({
        core: nextAiCore,
        project: proj,
        quotaNowMs: params.quotaNowMs,
        requiredTokens: reqTokens,
        estimatedCostUsd: estCostUsd,
        reservedConcurrencyByAcct,
      });
      if (routerSearch.chosenAcctId && routerSearch.chosenSubId) {
        const chosenAcct = nextAiCore.accounts[routerSearch.chosenAcctId];
        reservedConcurrencyByAcct[routerSearch.chosenAcctId] =
          (reservedConcurrencyByAcct[routerSearch.chosenAcctId] ?? 0) + 1;
        const switched =
          routerSearch.chosenAcctId !== proj.accountId ||
          routerSearch.chosenModelId !== proj.mainModelId;
        let switchedDraft: StudioProject = {
          ...proj,
          providerId: chosenAcct.providerId,
          accountId: routerSearch.chosenAcctId,
          subscriptionInstanceId: routerSearch.chosenSubId,
          mainModelId: routerSearch.chosenModelId,
          useRouterPolicy: true,
          waitingReason: null,
          pauseInfo: null,
        };
        if (switched) {
          const swEv = buildRouterSwitchEvent({
            core: nextAiCore,
            project: proj,
            fromAccountId: proj.accountId,
            toAccountId: routerSearch.chosenAcctId,
            fromModelId: proj.mainModelId,
            toModelId: routerSearch.chosenModelId,
            reasonCode: routerSearch.originReasonCode,
            timestamp: params.clock.simEpochMs,
          });
          routerSwitchEvents.push(swEv);
          nextAiCore = appendRouterFailoverDecision(nextAiCore, {
            projectId: proj.id,
            taskCategory: proj.taskCategory,
            requestedModelId: proj.mainModelId,
            fromAccountId: proj.accountId,
            toAccountId: routerSearch.chosenAcctId,
            toModelId: routerSearch.chosenModelId,
            reasonCode: routerSearch.originReasonCode,
            audits: routerSearch.audits,
            checkedAccountsCount: routerSearch.checkedAccountsCount,
            nowMs: params.quotaNowMs,
          });
          switchedDraft = appendProjectWorkspaceRecords(switchedDraft, {
            events: [
              {
                id: `ev_router_reconcile_${proj.id}_${params.clock.simEpochMs}`,
                projectId: proj.id,
                taskId: `router_failover_${pauseInfo.checkpointStage}`,
                agentId: 'ai_router',
                agentRole: pauseInfo.checkpointAgentRole,
                executionId: `router_${params.clock.simEpochMs}`,
                stage: pauseInfo.checkpointStage,
                eventType: 'started',
                timestamp: params.clock.simEpochMs,
                status: 'in_progress',
                summary: swEv.messageEn,
              },
            ],
          });
        }
        const resumed = scheduleCheckpointTask(switchedDraft, nextClock, pauseInfo);
        nextClock = resumed.clock;
        resumedProjectIds.push(proj.id);
        updatedMap.set(proj.id, {
          ...resumed.project,
          waitingReason: null,
          pauseInfo: null,
        });
        continue;
      }
    }

    // Still blocked: refresh pauseInfo to live canonical blocker & live quota numbers
    const activeBlocker: AccountBlockingReason | null = !canonical.eligible
      ? canonical.blockingReason
      : !hasConcurrencySlot
      ? 'concurrency_limit_reached'
      : null;

    if (activeBlocker) {
      const errCode = mapCanonicalBlockerToRejectionCode(activeBlocker);
      const quotaView = getAccountQuotaStatus(nextAiCore, proj.accountId, params.quotaNowMs);
      const classified = classifyAiRejectionForPause({
        errCode,
        requiredTokens: reqTokens,
        quotaView,
        quotaNowMs: params.quotaNowMs,
      });

      const earliestResetAt =
        routerManaged && routerSearch && routerSearch.checkedAccountsCount > 1
          ? routerSearch.earliestResetAt ?? classified.resetAt
          : classified.resetAt;

      const exactMessage =
        routerManaged && routerSearch && routerSearch.checkedAccountsCount > 1
          ? `Paused: Router checked ${routerSearch.checkedAccountsCount} eligible accounts and none can run this request right now (${formatRoutingRejectionReason(errCode, 'en')}). Will automatically resume as soon as any account recovers.`
          : activeBlocker === 'monthly_spending_cap_reached'
          ? `Paused: Monthly spending cap reached ($${canonical.restrictions.spentThisPeriodUsd.toFixed(2)} / $${(canonical.restrictions.monthlySpendingCapUsd ?? 0).toFixed(2)}). Prepaid credits ($${(canonical.credit.prepaidCreditBalanceUsd ?? 0).toFixed(2)}) cannot be spent until the cap is raised or removed.`
          : activeBlocker === 'insufficient_prepaid_credits'
          ? `Paused: Pay-As-You-Go API credit balance ($${(canonical.credit.prepaidCreditBalanceUsd ?? 0).toFixed(2)}) is too low. Top up credits or switch account.`
          : classified.message;

      const checkedCount = routerManaged ? routerSearch?.checkedAccountsCount : undefined;
      const summaries =
        routerManaged && routerSearch
          ? summarizeCheckedRouterAccounts(nextAiCore, routerSearch.audits)
          : undefined;

      const changed =
        pauseInfo.errorCode !== errCode ||
        pauseInfo.reason !== classified.reason ||
        pauseInfo.message !== exactMessage ||
        pauseInfo.quotaRemaining !== classified.availableTokens ||
        pauseInfo.quotaUsed !== classified.quotaUsed ||
        pauseInfo.quotaTotal !== classified.quotaTotal ||
        pauseInfo.resetAt !== earliestResetAt ||
        pauseInfo.routerCheckedAccountsCount !== checkedCount ||
        proj.waitingReason !== classified.waitingReason;

      if (changed) {
        updatedProjectIds.push(proj.id);
        updatedMap.set(proj.id, {
          ...proj,
          waitingReason: classified.waitingReason,
          pauseInfo: {
            ...pauseInfo,
            reason: classified.reason,
            errorCode: errCode,
            message: exactMessage,
            quotaUsed: classified.quotaUsed,
            quotaTotal: classified.quotaTotal,
            quotaRemaining: classified.availableTokens,
            availableTokens: classified.availableTokens,
            resetAt: earliestResetAt,
            quotaWindowType: classified.quotaWindowType,
            waitingForReset:
              isPauseReasonAutoResettable(classified.reason) &&
              (pauseInfo.waitingForReset || classified.autoResumeOnReset || Boolean(earliestResetAt)) &&
              (proj.consecutiveImmediatePauses ?? 0) < 2,
            routerCheckedAccountsCount: checkedCount,
            routerAccountSummaries: summaries,
          },
        });
      }
    }
  }

  return {
    nextProjects: params.projects.map((p) => updatedMap.get(p.id) ?? p),
    nextAiCore,
    nextClock,
    resumedProjectIds,
    updatedProjectIds,
    releasedOrphanedReservations,
    routerSwitchEvents,
  };
}

/**
 * Checks all projects paused in `waiting_for_resources` and automatically resumes
 * those whose account (or an eligible Router failover account when Router is active)
 * can now satisfy quota, credit, model, and concurrency requirements.
 */
export function resumeWaitingProjectsOnQuotaReset(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  quotaNowMs: number;
}): {
  nextProjects: StudioProject[];
  nextAiCore: AiCoreState;
  nextClock: GameClockState;
  resumedProjectIds: string[];
  routerSwitchEvents: RouterSwitchEvent[];
} {
  let nextAiCore = reconcileAllPools(params.aiCore, params.quotaNowMs);
  let nextClock = params.clock;
  const resumedProjectIds: string[] = [];
  const routerSwitchEvents: RouterSwitchEvent[] = [];

  // Track active concurrency reservations across multiple waiting projects fairly FIFO
  const reservedConcurrencyByAcct: Record<string, number> = {};
  for (const [acctId, acct] of Object.entries(nextAiCore.accounts)) {
    reservedConcurrencyByAcct[acctId] = acct.activeConcurrency;
  }

  const candidates = params.projects
    .filter((proj) => {
      if (proj.state !== 'waiting_for_resources' || !proj.pauseInfo) return false;
      // Never auto-resume projects blocked on explicit Human Approval, player/model decisions,
      // deleted accounts, or repeated immediate-pause bounces (prevents infinite toast/retry loops).
      if (
        proj.waitingReason === 'human_approval' ||
        proj.waitingReason === 'player_decision' ||
        proj.waitingReason === 'failed_prerequisite' ||
        proj.pauseInfo.reason === 'account_removed' ||
        proj.pauseInfo.reason === 'provider_reassignment_required' ||
        proj.pauseInfo.reason === 'model_unavailable' ||
        proj.pauseInfo.reason === 'model_incompatible' ||
        proj.pauseInfo.reason === 'context_window_exceeded' ||
        (proj.consecutiveImmediatePauses ?? 0) >= 2
      ) {
        return false;
      }

      const routerManaged = isProjectRouterAutomatic(nextAiCore, proj);
      // When Router is unlocked & active, NEVER force the project to wait for Account #1's reset
      // or stay stuck in manual_account_selection if another eligible account in the pool is ready!
      if (routerManaged && isPauseReasonAccountRecoverable(proj.pauseInfo.reason)) {
        return true;
      }

      if (proj.waitingReason === 'manual_account_selection') {
        // Never auto-resume projects waiting for explicit player provider/account reassignment!
        return false;
      }

      if (!isPauseReasonAutoResettable(proj.pauseInfo.reason)) {
        return false;
      }

      const passedKnownReset =
        Boolean(proj.pauseInfo.resetAt) &&
        params.quotaNowMs >= proj.pauseInfo.resetAt! &&
        proj.pauseInfo.resetAt! > proj.pauseInfo.pausedAtSimMs;

      if (
        proj.pauseInfo.resetAt &&
        proj.waitingReason !== 'concurrency_availability' &&
        params.quotaNowMs < proj.pauseInfo.resetAt
      ) {
        return false;
      }

      // Guard against rapid resume→pause toast storms when resetAt is absent or already elapsed
      const lastAttemptRef = Math.max(
        proj.lastAutoResumeAttemptAtSimMs ?? 0,
        proj.pauseInfo.pausedAtSimMs ?? 0
      );
      if (
        !passedKnownReset &&
        lastAttemptRef > 0 &&
        params.quotaNowMs - lastAttemptRef < MIN_AUTO_RESUME_COOLDOWN_SIM_MS
      ) {
        return false;
      }

      return (
        proj.pauseInfo.waitingForReset ||
        proj.waitingReason === 'quota_reset' ||
        proj.waitingReason === 'concurrency_availability'
      );
    })
    .sort(
      (a, b) =>
        (a.pauseInfo?.pausedAtSimMs ?? a.createdAtSimMs) -
        (b.pauseInfo?.pausedAtSimMs ?? b.createdAtSimMs)
    );

  const resumedMap = new Map<string, StudioProject>();

  for (const proj of candidates) {
    if (!proj.pauseInfo) continue;
    const reqTokens = Math.max(1, proj.pauseInfo.requiredTokens ?? 1);
    const model = nextAiCore.models[proj.mainModelId];
    const estCostUsd = model
      ? Math.max(
          0.001,
          (reqTokens / 1_000_000) *
            ((model.pricing.standardInputPerMillion ?? 1) * 0.65 +
              (model.pricing.outputPerMillion ?? 3) * 0.35)
        )
      : 0.01;

    const canRoute = isProjectRouterAutomatic(nextAiCore, proj);
    let chosenAcctId: string | null = null;
    let chosenSubId: string | null = null;
    let chosenModelId = proj.mainModelId;
    let routerSearch: ReturnType<typeof selectBestRouterAccountForProject> | null = null;

    if (canRoute) {
      routerSearch = selectBestRouterAccountForProject({
        core: nextAiCore,
        project: proj,
        quotaNowMs: params.quotaNowMs,
        requiredTokens: reqTokens,
        estimatedCostUsd: estCostUsd,
        reservedConcurrencyByAcct,
      });
      chosenAcctId = routerSearch.chosenAcctId;
      chosenSubId = routerSearch.chosenSubId;
      chosenModelId = routerSearch.chosenModelId;
      if (chosenAcctId) {
        reservedConcurrencyByAcct[chosenAcctId] =
          (reservedConcurrencyByAcct[chosenAcctId] ?? 0) + 1;
      }
    } else {
      const acct = nextAiCore.accounts[proj.accountId];
      const sub = acct?.subscriptionInstanceId
        ? nextAiCore.subscriptions?.[acct.subscriptionInstanceId]
        : undefined;
      if (
        acct &&
        !acct.removedAt &&
        acct.status === 'active' &&
        acct.subscriptionActive &&
        sub &&
        sub.status === 'active'
      ) {
        const usedSlots = reservedConcurrencyByAcct[acct.id] ?? 0;
        if (usedSlots < Math.max(1, acct.maxConcurrency)) {
          const canonical = getAccountCanonicalStatus(
            nextAiCore,
            acct.id,
            params.quotaNowMs,
            reqTokens,
            estCostUsd
          );
          const diag = diagnoseSubscriptionQuota(nextAiCore, sub.id, params.quotaNowMs);
          const selectable = getSelectableModelsForSubscription(nextAiCore, sub.id);
          if (
            canonical.eligible &&
            diag?.isEligible &&
            selectable.some((m) => m.id === proj.mainModelId)
          ) {
            chosenAcctId = acct.id;
            chosenSubId = sub.id;
            reservedConcurrencyByAcct[acct.id] = usedSlots + 1;
          }
        }
      }
    }

    if (!chosenAcctId || !chosenSubId) {
      continue;
    }

    const chosenAcct = nextAiCore.accounts[chosenAcctId];
    const switched =
      chosenAcctId !== proj.accountId || chosenModelId !== proj.mainModelId;

    let resumedProjDraft: StudioProject = {
      ...proj,
      providerId: chosenAcct.providerId,
      accountId: chosenAcctId,
      subscriptionInstanceId: chosenSubId,
      mainModelId: chosenModelId,
      useRouterPolicy: canRoute ? true : proj.useRouterPolicy,
      waitingReason: null,
    };

    if (switched) {
      const reasonCode =
        routerSearch?.originReasonCode ?? proj.pauseInfo.errorCode ?? 'session_quota_exhausted';
      const swEv = buildRouterSwitchEvent({
        core: nextAiCore,
        project: proj,
        fromAccountId: proj.accountId,
        toAccountId: chosenAcctId,
        fromModelId: proj.mainModelId,
        toModelId: chosenModelId,
        reasonCode,
        timestamp: params.clock.simEpochMs,
      });
      routerSwitchEvents.push(swEv);
      if (routerSearch) {
        nextAiCore = appendRouterFailoverDecision(nextAiCore, {
          projectId: proj.id,
          taskCategory: proj.taskCategory,
          requestedModelId: proj.mainModelId,
          fromAccountId: proj.accountId,
          toAccountId: chosenAcctId,
          toModelId: chosenModelId,
          reasonCode,
          audits: routerSearch.audits,
          checkedAccountsCount: routerSearch.checkedAccountsCount,
          nowMs: params.quotaNowMs,
        });
      }
      resumedProjDraft = appendProjectWorkspaceRecords(resumedProjDraft, {
        events: [
          {
            id: `ev_router_resume_${proj.id}_${params.clock.simEpochMs}`,
            projectId: proj.id,
            taskId: `router_failover_${proj.pauseInfo.checkpointStage}`,
            agentId: 'ai_router',
            agentRole: proj.pauseInfo.checkpointAgentRole,
            executionId: `router_${params.clock.simEpochMs}`,
            stage: proj.pauseInfo.checkpointStage,
            eventType: 'started',
            timestamp: params.clock.simEpochMs,
            status: 'in_progress',
            summary: swEv.messageEn,
          },
        ],
      });
    }

    const resumed = scheduleCheckpointTask(
      {
        ...resumedProjDraft,
        lastAutoResumeAttemptAtSimMs: params.clock.simEpochMs,
      },
      nextClock,
      proj.pauseInfo
    );
    nextClock = resumed.clock;
    resumedProjectIds.push(proj.id);
    resumedMap.set(proj.id, {
      ...resumed.project,
      lastAutoResumeAttemptAtSimMs: params.clock.simEpochMs,
      waitingReason: null,
      pauseInfo: null,
    });
  }

  const nextProjects = params.projects.map((p) => resumedMap.get(p.id) ?? p);
  return {
    nextProjects,
    nextAiCore,
    nextClock,
    resumedProjectIds,
    routerSwitchEvents,
  };
}

/**
 * Safely aborts any in-progress streaming AI requests belonging to `projectId`
 * (used during pauses, account switching, or cancellation), keeping streamed
 * consumed tokens intact while freeing all unconsumed reserved tokens.
 */
export function interruptActiveStreamsForProject(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  projectId: string;
  quotaNowMs: number;
}): {
  nextProjects: StudioProject[];
  nextAiCore: AiCoreState;
} {
  let nextAiCore = params.aiCore;
  const activeIds = Object.values(nextAiCore.activeStreams ?? {})
    .filter((s) => s.projectId === params.projectId)
    .map((s) => s.streamId);
  const accIds = params.clock.scheduledActivities
    .filter((a) => a.payload?.studioProjectId === params.projectId && nextAiCore.streamAccumulators?.[a.id])
    .map((a) => a.id);

  const cancelledIds = new Set<string>();
  for (const sId of Array.from(new Set([...activeIds, ...accIds]))) {
    const activeStream = nextAiCore.activeStreams?.[sId];
    const ab = abortActiveStream(nextAiCore, sId, params.quotaNowMs);
    nextAiCore = ab.core;
    if (activeStream && !ab.partialRequestId) {
      cancelledIds.add(activeStream.requestId);
    }
  }
  const nextProjects =
    cancelledIds.size === 0
      ? params.projects
      : params.projects.map((p) =>
          p.id === params.projectId
            ? { ...p, requestIds: p.requestIds.filter((id) => !cancelledIds.has(id)) }
            : p
        );
  return {
    nextProjects,
    nextAiCore,
  };
}

/**
 * Streams token consumption incrementally along the GameClock across all active
 * project tasks. Each active turn reserves only its single request turn atomically
 * and drains tokens progressively into `usedTokens` + ledger as `act.progress` grows.
 */
export function progressActiveProjectTokenStreams(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  quotaNowMs: number;
  skills?: Record<SkillId, SkillState>;
  walletBalanceUsd?: number;
}): {
  nextProjects: StudioProject[];
  nextAiCore: AiCoreState;
  nextClock: GameClockState;
  paygCostDeltaUsd: number;
  overageCostDeltaUsd: number;
  routerSwitchEvents: RouterSwitchEvent[];
} {
  let nextCore = reconcileAllPools(params.aiCore, params.quotaNowMs);
  let nextClock = params.clock;
  const projectsMap = new Map(params.projects.map((p) => [p.id, p]));
  const pausedIds = new Set<string>();
  const routerSwitchEvents: RouterSwitchEvent[] = [];
  let paygCostDeltaUsd = 0;
  let overageCostDeltaUsd = 0;
  let remainingWalletUsd = params.walletBalanceUsd;

  for (const act of params.clock.scheduledActivities) {
    if (
      act.status !== 'in_progress' ||
      (act.type !== 'agent_task' && act.type !== 'subagent_task')
    ) {
      continue;
    }
    const projId = String(act.payload?.studioProjectId ?? '');
    if (!projId || pausedIds.has(projId)) continue;
    let proj = projectsMap.get(projId);
    if (
      !proj ||
      proj.state === 'completed' ||
      proj.state === 'cancelled' ||
      proj.state === 'failed' ||
      proj.state === 'waiting_for_resources'
    ) {
      continue;
    }

    const stage = (act.payload.stage as StudioProjectState) ?? proj.state;
    const taskName = String(act.payload.taskName ?? stage);
    const agentRole = (act.payload.agentRole as ProjectAgentRole) ?? 'coder';
    const subAgentName = act.payload.subAgentName ? String(act.payload.subAgentName) : undefined;
    const turnsOverride =
      typeof act.payload.remainingTurns === 'number' ? act.payload.remainingTurns : undefined;
    const turnsTotal = resolveStageTurnsForProject(proj, stage, turnsOverride);
    const outputTokens = stage === 'implementation' ? 9_800 : stage === 'research' ? 4_800 : 5_200;

    const routerActive = isProjectRouterAutomatic(nextCore, proj);
    const taskCat: TaskCategory =
      agentRole === 'coder'
        ? 'coding'
        : agentRole === 'qa' || agentRole === 'reviewer'
        ? 'reasoning'
        : agentRole === 'designer'
        ? 'writing'
        : proj.taskCategory;

    const progress = Math.max(0, Math.min(1, act.progress));
    // Ensure initial active slice shows real early consumption as soon as execution ticks forward
    const effectiveProgress = Math.max(0.02, progress);
    const desiredTurnPos = effectiveProgress * turnsTotal;
    const accExisting = nextCore.streamAccumulators?.[act.id];
    let currentStream = nextCore.activeStreams?.[act.id];
    let startIdx = currentStream ? currentStream.turnIndex : accExisting?.turnsDone ?? 0;

    let builtReq: ReturnType<typeof buildContextAwareProjectRequest> | null = null;
    let guard = 0;
    while (startIdx < turnsTotal && guard < turnsTotal + 1) {
      guard += 1;
      if (!currentStream) {
        if (!builtReq) {
          const tier = resolveComplexityTier(proj.scope, proj.category, proj.complexityTier);
          const ctxState =
            proj.contextState ??
            createInitialProjectContextState(proj.scope, params.skills, undefined, tier);
          const modelSpec = nextCore.models[proj.mainModelId];
          const sub = nextCore.subscriptions?.[proj.subscriptionInstanceId];
          builtReq = buildContextAwareProjectRequest({
            projectTitle: proj.title,
            vision: proj.vision,
            visualDirection: proj.visualDirection,
            coreFeatures: proj.coreFeatures,
            scope: proj.scope,
            complexityTier: tier,
            stage,
            taskName,
            agentRole,
            contextState: ctxState,
            defects: proj.defects,
            forceFocusedContext: proj.contextFocusMode === 'focused',
            includeExcessContextOverride: proj.contextFocusMode === 'bloated' ? 1.85 : undefined,
            modelLimits: modelSpec
              ? {
                  maxContextTokens: modelSpec.contextWindow,
                  maxOutputTokens: modelSpec.maxOutputTokens,
                  tpmLimit: Math.min(
                    modelSpec.tpmLimit,
                    sub?.entitlements?.tpmLimit ?? modelSpec.tpmLimit
                  ),
                }
              : undefined,
            sessionAllowanceTokens: sub?.entitlements?.fiveHourTokenAllowance,
          });
        }
        const turnReqId = `preq_${proj.id}_${stage}_${act.id}_t${startIdx + 1}_${proj.requestIds.length + startIdx + 1}`;
        const prevAcc = nextCore.streamAccumulators?.[act.id];
        const res = reserveRouteForStream(
          nextCore,
          {
            requestId: turnReqId,
            modelOrAlias: proj.mainModelId,
            preferredAccountId: proj.accountId || undefined,
            preferredProviderId: proj.providerId,
            preferredSubscriptionId: proj.subscriptionInstanceId,
            strictAccountLock: !routerActive,
            strictProviderLock: !routerActive,
            allowModelFallback: Boolean(routerActive && proj.fallbackModelId),
            allowCrossProviderFallback: Boolean(
              routerActive && nextCore.router?.preferSameProviderFirst === false
            ),
            taskCategory: taskCat,
            requestType: `project_${stage}`,
            stage,
            projectId: proj.id,
            taskId: `${act.id}_${stage}_t${startIdx + 1}`,
            agentId: subAgentName ?? agentRole,
            payload: builtReq.payload,
            desiredOutputTokens: builtReq.desiredOutputTokens || outputTokens,
            cachedFraction:
              startIdx === 0 ? builtReq.cachedFraction : Math.max(builtReq.cachedFraction, 0.62),
            reasoningTokens: builtReq.reasoningTokens,
            toolCallCount: builtReq.toolCallCount,
            toolUsageTokensMetadata: builtReq.toolUsageTokensMetadata,
            scheduledSpanSimMinutes: Math.max(15, act.durationSimMinutes || 35),
          },
          {
            streamId: act.id,
            turnIndex: startIdx,
            turnsTotal,
            previousCompletedTurns: prevAcc?.turnsDone ?? 0,
            previousCompletedRequestIds: prevAcc?.requestIds ?? [],
            previousCompletedTokens: prevAcc?.tokens ?? 0,
            previousCompletedCostUsd: prevAcc?.costUsd ?? 0,
          },
          params.quotaNowMs
        );
        nextCore = res.core;
        if (!res.accepted || !res.stream) {
          // If parallel sub-agents for this project temporarily saturate account concurrency, queue smoothly instead of pausing!
          const siblingStreamingOnAcct =
            res.rejectionReason === 'concurrency_limit_reached' &&
            Object.values(nextCore.activeStreams ?? {}).some(
              (s) => s.projectId === proj!.id
            );
          if (siblingStreamingOnAcct) {
            break;
          }
          const targetAcctForErr = nextCore.accounts[proj.accountId];
          const isPaygErr =
            targetAcctForErr !== undefined &&
            (targetAcctForErr.budget.billingModel === 'pay_as_you_go_api' ||
              typeof targetAcctForErr.budget.prepaidCreditBalanceUsd === 'number');
          const errCode =
            res.rejectionReason ??
            (isPaygErr ? 'insufficient_prepaid_credits' : 'session_quota_exhausted');
          const ab = abortActiveStream(
            nextCore,
            act.id,
            params.quotaNowMs,
            errCode
          );
          nextCore = ab.core;
          const quotaView = getAccountQuotaStatus(nextCore, proj.accountId, params.quotaNowMs);
          const classified = classifyAiRejectionForPause({
            errCode,
            requiredTokens: res.requiredTokens,
            quotaView,
            quotaNowMs: params.quotaNowMs,
          });
          const checkedCandIds = Array.from(
            new Set(res.decision.candidates.map((c) => c.accountId))
          );
          const checkedCount = res.decision.checkedAccountsCount ?? checkedCandIds.length;
          const earliestPoolReset =
            routerActive && checkedCount > 1
              ? computeEarliestPoolResetMs(
                  nextCore,
                  checkedCandIds,
                  params.quotaNowMs,
                  classified.resetAt
                )
              : classified.resetAt;
          const pauseMessage =
            routerActive && checkedCount > 1
              ? `Paused: Router checked ${checkedCount} eligible accounts and none can run this request right now (${formatRoutingRejectionReason(errCode, 'en')}). Will automatically resume as soon as any account recovers.`
              : classified.message;
          const triggerRemTurns = Math.max(1, turnsTotal - ab.completedTurnsCount);
          const subtaskRem =
            stage === 'implementation'
              ? collectImplSubtaskRemainingTurns(
                  proj,
                  nextClock,
                  nextCore,
                  act.id,
                  triggerRemTurns
                )
              : undefined;

          proj = {
            ...proj,
            state: 'waiting_for_resources',
            waitingReason: classified.waitingReason,
            activeGate: null,
            pauseInfo: {
              reason: classified.reason,
              errorCode: errCode,
              message: pauseMessage,
              providerId: proj.providerId,
              accountId: proj.accountId,
              subscriptionInstanceId: proj.subscriptionInstanceId,
              modelId: proj.mainModelId,
              quotaUsed: classified.quotaUsed,
              quotaTotal: classified.quotaTotal,
              quotaRemaining: classified.availableTokens,
              requiredTokens: Math.max(1, Math.round(res.requiredTokens)),
              availableTokens: classified.availableTokens,
              resetAt: earliestPoolReset,
              quotaWindowType: classified.quotaWindowType,
              pausedAtSimMs: params.clock.simEpochMs,
              checkpointStage: stage,
              checkpointTaskName: taskName,
              checkpointAgentRole: agentRole,
              checkpointSubKey: act.payload.subKey ? String(act.payload.subKey) : undefined,
              checkpointSubAgentName: subAgentName,
              checkpointDurationSimMinutes: Math.max(20, act.durationSimMinutes || 35),
              checkpointRemainingTurns: triggerRemTurns,
              checkpointSubtaskRemainingTurns: subtaskRem,
              checkpointIsRevision: Boolean(act.payload.isRevision) || undefined,
              checkpointFixDefects: Boolean(act.payload.fixDefects) || undefined,
              checkpointIsRefactor: Boolean(act.payload.isRefactor) || undefined,
              checkpointIsRetest: Boolean(act.payload.isRetest) || undefined,
              waitingForReset: classified.autoResumeOnReset || Boolean(earliestPoolReset),
              routerCheckedAccountsCount: routerActive ? checkedCount : undefined,
              routerAccountSummaries: routerActive
                ? summarizeCheckedRouterAccounts(nextCore, res.decision.candidates)
                : undefined,
            },
          };
          projectsMap.set(projId, proj);
          pausedIds.add(projId);
          const cleaned = interruptActiveStreamsForProject({
            projects: Array.from(projectsMap.values()),
            aiCore: nextCore,
            clock: nextClock,
            projectId: projId,
            quotaNowMs: params.quotaNowMs,
          });
          nextCore = cleaned.nextAiCore;
          for (const cp of cleaned.nextProjects) {
            projectsMap.set(cp.id, cp);
          }
          nextClock = cancelPendingActivitiesForProject(nextClock, projId);
          break;
        }

        // CRITICAL: When Router automatically fails over during streaming, immediately update
        // the project's active account/provider/subscription/model so the UI, subsequent turns,
        // and saved state stay pinned to the healthy failover account instead of the exhausted one!
        if (
          res.stream.accountId !== proj.accountId ||
          res.stream.modelId !== proj.mainModelId
        ) {
          const switchedAcct = nextCore.accounts[res.stream.accountId];
          const fromAcctId = res.decision.fallbackFromAccountId ?? proj.accountId;
          const reasonCode =
            res.decision.fallbackReason ?? 'session_quota_exhausted';
          const swEv = buildRouterSwitchEvent({
            core: nextCore,
            project: proj,
            fromAccountId: fromAcctId,
            toAccountId: res.stream.accountId,
            fromModelId: proj.mainModelId,
            toModelId: res.stream.modelId,
            reasonCode,
            timestamp: params.clock.simEpochMs,
          });
          routerSwitchEvents.push(swEv);
          proj = appendProjectWorkspaceRecords(
            {
              ...proj,
              providerId: switchedAcct?.providerId ?? proj.providerId,
              accountId: res.stream.accountId,
              subscriptionInstanceId:
                res.stream.subscriptionInstanceId ??
                switchedAcct?.subscriptionInstanceId ??
                proj.subscriptionInstanceId,
              mainModelId: res.stream.modelId,
              useRouterPolicy: routerActive ? true : proj.useRouterPolicy,
              waitingReason: null,
              pauseInfo: null,
            },
            {
              events: [
                {
                  id: `ev_router_stream_${act.id}_t${startIdx}_${params.clock.simEpochMs}`,
                  projectId: proj.id,
                  taskId: `${act.id}_${stage}`,
                  agentId: 'ai_router',
                  agentRole,
                  executionId: act.id,
                  stage,
                  eventType: 'started',
                  timestamp: params.clock.simEpochMs,
                  status: 'in_progress',
                  summary: swEv.messageEn,
                },
              ],
            }
          );
          projectsMap.set(projId, proj);
          builtReq = null;
        }

        currentStream = res.stream;
      }

      const turnFrac = Math.max(0.04, Math.min(1, desiredTurnPos - startIdx));
      const adv = advanceStreamTurnConsumption(
        nextCore,
        act.id,
        turnFrac,
        params.quotaNowMs,
        remainingWalletUsd
      );
      nextCore = adv.core;
      if (adv.blockedReason) {
        const blockPause = buildFallbackPauseInfoForProject(
          proj,
          nextCore,
          params.clock.simEpochMs,
          'budget_exhausted',
          adv.blockedReason === 'insufficient_wallet_for_overage'
            ? 'Paused: Purchased AI credits are exhausted and your designated wallet cannot cover additional overage usage.'
            : 'Paused: Purchased AI credits are exhausted and AI credit overages are OFF.'
        );
        proj = {
          ...proj,
          state: 'waiting_for_resources',
          waitingReason: 'manual_account_selection',
          providerRecoveryReason: 'budget_exhausted',
          pauseInfo: {
            ...blockPause,
            errorCode: adv.blockedReason,
            waitingForReset: false,
          },
        };
        projectsMap.set(projId, proj);
        pausedIds.add(projId);
        nextClock = {
          ...nextClock,
          scheduledActivities: nextClock.scheduledActivities.map((a) =>
            a.id === act.id ? { ...a, status: 'cancelled' as const } : a
          ),
        };
        break;
      }
      if (adv.deltaTokens > 0 || adv.deltaCostUsd > 0) {
        if (currentStream?.billingModel === 'pay_as_you_go_api') {
          paygCostDeltaUsd += adv.deltaCostUsd;
          if (adv.overageCostDeltaUsd > 0) {
            overageCostDeltaUsd += adv.overageCostDeltaUsd;
            if (typeof remainingWalletUsd === 'number') {
              remainingWalletUsd = Math.max(
                0,
                Math.round((remainingWalletUsd - adv.overageCostDeltaUsd) * 1_000_000) / 1_000_000
              );
            }
          }
        }
        const activeReqId = currentStream?.requestId ?? adv.stream?.requestId;
        const prevReqs: string[] = proj.requestIds;
        const nextReqs: string[] =
          activeReqId && !prevReqs.includes(activeReqId)
            ? [...prevReqs, activeReqId]
            : prevReqs;
        proj = {
          ...proj,
          requestIds: nextReqs,
          totalTokensUsed: proj.totalTokensUsed + adv.deltaTokens,
          totalCostUsd:
            Math.round((proj.totalCostUsd + adv.deltaCostUsd) * 1_000_000) / 1_000_000,
        };
        projectsMap.set(projId, proj);
      }

      if (desiredTurnPos >= startIdx + 1 && startIdx + 1 <= turnsTotal) {
        const fin = finishStreamTurn(
          nextCore,
          act.id,
          params.quotaNowMs,
          remainingWalletUsd
        );
        nextCore = fin.core;
        if (fin.deltaTokens > 0 || fin.deltaCostUsd > 0) {
          if (currentStream?.billingModel === 'pay_as_you_go_api') {
            paygCostDeltaUsd += fin.deltaCostUsd;
            if (fin.overageCostDeltaUsd > 0) {
              overageCostDeltaUsd += fin.overageCostDeltaUsd;
              if (typeof remainingWalletUsd === 'number') {
                remainingWalletUsd = Math.max(
                  0,
                  Math.round((remainingWalletUsd - fin.overageCostDeltaUsd) * 1_000_000) / 1_000_000
                );
              }
            }
          }
          proj = {
            ...proj,
            totalTokensUsed: proj.totalTokensUsed + fin.deltaTokens,
            totalCostUsd:
              Math.round((proj.totalCostUsd + fin.deltaCostUsd) * 1_000_000) / 1_000_000,
          };
          projectsMap.set(projId, proj);
        }
        currentStream = undefined;
        startIdx += 1;
        if (startIdx >= turnsTotal || desiredTurnPos <= startIdx) break;
      } else {
        break;
      }
    }
  }

  return {
    nextProjects: params.projects.map((p) => projectsMap.get(p.id) ?? p),
    nextAiCore: nextCore,
    nextClock,
    paygCostDeltaUsd: Math.round(paygCostDeltaUsd * 1_000_000) / 1_000_000,
    overageCostDeltaUsd: Math.round(overageCostDeltaUsd * 1_000_000) / 1_000_000,
    routerSwitchEvents,
  };
}

/**
 * Returns true strictly when a StudioProject is actively running or awaiting action
 * (excluding completed/delivered, cancelled, or failed projects moved to Project History).
 */
export function isActiveDevelopmentProject(p: StudioProject): boolean {
  return p.state !== 'completed' && p.state !== 'cancelled' && p.state !== 'failed';
}

export function partitionStudioProjects(projects: StudioProject[]): {
  active: StudioProject[];
  history: StudioProject[];
} {
  const active: StudioProject[] = [];
  const history: StudioProject[] = [];
  for (const p of projects) {
    if (isActiveDevelopmentProject(p)) active.push(p);
    else history.push(p);
  }
  return { active, history };
}
