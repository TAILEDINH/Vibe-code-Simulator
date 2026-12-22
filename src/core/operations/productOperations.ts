import { isVietnameseLocale } from '../../i18n/locales';
import {
  AiCoreState,
  TaskCategory,
  formatRoutingRejectionReason,
  getModelDisplayName,
  getSelectableModelsForSubscription,
  isRouterAutomatic,
  reconcileAllPools,
  selectAndExecuteRoute,
} from '../ai';
import {
  GameClockState,
  getDailyResetDayKey,
  scheduleActivity,
} from '../clock/gameClock';
import {
  normalizeFinancialLedger,
  recordCanonicalFinancialEvent,
  roundUsd,
} from '../finance';
import {
  ProductMonetizationModel,
  ProductRecord,
  UpgradeImprovementCategory,
  applyUserCohortReviewsToProduct,
  summarizeProductReviews,
} from '../products';
import {
  FinancialLedgerState,
  FinancialTransactionCategory,
  SkillId,
  SkillState,
} from '../../types/game';
import type { Locale } from '../../i18n/types';
import {
  type StructuredValidationIssue,
  resolvePlayerFacingError,
} from '../errors';

export type OperationalAgentRole =
  | 'ops_manager'
  | 'business_analytics'
  | 'marketing_strategy'
  | 'community_distribution'
  | 'content_creative'
  | 'seo_growth'
  | 'social_media'
  | 'customer_feedback'
  | 'product_monitoring';

export type OperationalAutonomyMode = 'manual' | 'approval_based' | 'autonomous';

export type OperationalObjective =
  | 'grow_mau'
  | 'improve_conversion'
  | 'grow_organic_traffic'
  | 'reduce_cac'
  | 'improve_user_rating'
  | 'reduce_churn'
  | 'brand_awareness'
  | 'grow_subscription_revenue'
  | 'reduce_opex';

export type OperationalActionPermission =
  | 'auto_internal'
  | 'auto_draft'
  | 'publish_gated'
  | 'budget_gated'
  | 'pricing_approval'
  | 'upgrade_approval';

export type OperationalTaskType =
  | 'analytics_audit'
  | 'seo_keyword_research'
  | 'community_research'
  | 'feedback_triage'
  | 'reliability_monitor'
  | 'content_production'
  | 'community_prep'
  | 'marketing_plan_exec'
  | 'social_distribution'
  | 'community_publish'
  | 'pricing_experiment_proposal'
  | 'upgrade_proposal'
  | 'ops_cycle_report';

export type OperationalTaskStatus =
  | 'queued'
  | 'waiting_approval'
  | 'running'
  | 'completed'
  | 'blocked_budget'
  | 'blocked_quota'
  | 'rejected';

export interface OperationalSpendingLimits {
  maxAiMonthlyUsd: number;
  maxMarketingMonthlyUsd: number;
  maxPerCampaignUsd: number;
  emergencyReserveUsd: number;
}

export interface ProductOperationsTeam {
  operationsTeamId: string;
  productId: string;
  status: 'active' | 'paused';
  autonomyMode: OperationalAutonomyMode;
  operatingObjectives: OperationalObjective[];
  dailyBudget: number;
  monthlyBudget: number;
  spendingLimits: OperationalSpendingLimits;
  providerId: string;
  accountId: string;
  subscriptionInstanceId: string;
  modelId: string;
  useRouterPolicy: boolean;
  /** Optional explicit manual lock opting this operations team out of automatic Router failover. */
  manualAccountOverride?: boolean;
  spentTodayUsd: number;
  spentThisMonthUsd: number;
  aiSpentThisMonthUsd: number;
  marketingSpentThisMonthUsd: number;
  tokensUsedTotal: number;
  lastDayKey: number;
  lastMonthKey: string;
  lastCycleDayKey: number;
  createdAt: number;
}

export interface OperationalAgentAssignment {
  assignmentId: string;
  operationsTeamId: string;
  agentId: string;
  role: OperationalAgentRole;
  enabled: boolean;
  assignedAt: number;
}

export interface OperationalTask {
  taskId: string;
  operationsTeamId: string;
  productId: string;
  agentId: string;
  role: OperationalAgentRole;
  campaignId: string | null;
  cycleId: string;
  taskType: OperationalTaskType;
  titleEn: string;
  titleVi: string;
  descriptionEn: string;
  descriptionVi: string;
  permissionLevel: OperationalActionPermission;
  priority: number; // 1 = highest
  dependencies: string[];
  status: OperationalTaskStatus;
  scheduledTime: number;
  startedAt: number | null;
  completedAt: number | null;
  durationSimMinutes: number;
  moneyCostUsd: number;
  costCategory: 'ai' | 'marketing' | 'content' | 'general';
  resourceUsage: {
    tokensUsed: number;
    aiCostUsd: number;
    moneySpentUsd: number;
    requestId?: string | null;
    accountId?: string | null;
    modelId?: string | null;
  };
  outputReferences: string[];
  outputSummaryEn?: string;
  outputSummaryVi?: string;
  blockerReason?: string;
  blockerIssue?: StructuredValidationIssue;
  blockedAtSimMs?: number;
  blockedSnapshotKey?: string;
  /** Canonical idempotency eventKey recorded once this task's cash spend has been charged */
  chargedEventKey?: string;
  proposedUpgradeCategories?: UpgradeImprovementCategory[];
  proposedUpgradeDescription?: string;
  proposedPricingPatch?: { model: ProductMonetizationModel; priceUsd: number };
}

export interface OperationalCampaign {
  campaignId: string;
  productId: string;
  operationsTeamId: string;
  campaignType: 'seo' | 'social' | 'content' | 'community' | 'growth_mix';
  targetAudience: string;
  objective: OperationalObjective;
  budget: number;
  spentUsd?: number;
  startTime: number;
  endTime: number | null;
  status: 'planned' | 'running' | 'completed' | 'paused' | 'blocked';
  pauseReasonCode?: string;
  pauseIssue?: StructuredValidationIssue;
  pausedAtSimMs?: number;
  performanceMetrics: {
    impressions: number;
    clicks: number;
    visitors: number;
    conversions: number;
    roiPct: number;
  };
}

export interface OperationalReport {
  reportId: string;
  productId: string;
  operationsTeamId: string;
  reportingPeriod: string;
  findingsEn: string[];
  findingsVi: string[];
  completedActions: string[];
  recommendationsEn: string[];
  recommendationsVi: string[];
  tokenUsage: number;
  financialSummary: {
    dailyRevenueUsd: number;
    monthlyOpSpendUsd: number;
    lifetimeRevenueUsd: number;
    activeUsers: number;
    payingUsers: number;
    publicRating: number | null;
  };
  createdAt: number;
}

export interface ProductOperationsState {
  teams: ProductOperationsTeam[];
  assignments: OperationalAgentAssignment[];
  tasks: OperationalTask[];
  campaigns: OperationalCampaign[];
  reports: OperationalReport[];
  nextSeq: number;
}

export interface OperationalRoleCatalogMeta {
  role: OperationalAgentRole;
  nameEn: string;
  nameVi: string;
  descEn: string;
  descVi: string;
  taskCategory: TaskCategory;
  defaultEnabledOnStart: boolean;
}

export const OPERATIONAL_AGENT_ROLES: OperationalRoleCatalogMeta[] = [
  {
    role: 'ops_manager',
    nameEn: 'Operations Manager Agent',
    nameVi: 'Agent Quản lý Vận hành',
    descEn: 'Central coordinator assigning tasks, enforcing budgets, and compiling operational reports.',
    descVi: 'Điều phối trung tâm: phân công nhóm, giám sát ngân sách và tổng hợp báo cáo.',
    taskCategory: 'general',
    defaultEnabledOnStart: true,
  },
  {
    role: 'business_analytics',
    nameEn: 'Business Analytics Agent',
    nameVi: 'Agent Phân tích Kinh doanh',
    descEn: 'Audits conversion, retention, ARPU, and operating expenses from real product metrics.',
    descVi: 'Phân tích chuyển đổi, giữ chân, ARPU và chi phí từ dữ liệu sản phẩm thật.',
    taskCategory: 'reasoning',
    defaultEnabledOnStart: true,
  },
  {
    role: 'marketing_strategy',
    nameEn: 'Marketing Strategy Agent',
    nameVi: 'Agent Chiến lược Marketing',
    descEn: 'Selects acquisition channels and coordinates marketing spend within budget caps.',
    descVi: 'Hoạch định kênh thu hút người dùng và phân bổ ngân sách chiến dịch.',
    taskCategory: 'general',
    defaultEnabledOnStart: true,
  },
  {
    role: 'community_distribution',
    nameEn: 'Community & Distribution Agent',
    nameVi: 'Agent Cộng đồng & Phân phối',
    descEn: 'Researches matching communities, prepares useful non-spam contributions, and tracks referrals.',
    descVi: 'Nghiên cứu cộng đồng phù hợp, soạn đóng góp hữu ích và theo dõi chuyển đổi.',
    taskCategory: 'writing',
    defaultEnabledOnStart: false,
  },
  {
    role: 'content_creative',
    nameEn: 'Content & Creative Agent',
    nameVi: 'Agent Nội dung & Sáng tạo',
    descEn: 'Produces tutorials, infographics, feature explainers, and case studies for target users.',
    descVi: 'Sản xuất bài viết, infographic, hướng dẫn và demo theo mục tiêu sản phẩm.',
    taskCategory: 'writing',
    defaultEnabledOnStart: true,
  },
  {
    role: 'seo_growth',
    nameEn: 'SEO & Search Growth Agent',
    nameVi: 'Agent SEO & Tăng trưởng Tự nhiên',
    descEn: 'Finds search opportunities, audits technical SEO, and boosts organic discovery.',
    descVi: 'Nghiên cứu từ khóa, tối ưu SEO kỹ thuật và thúc đẩy lưu lượng tự nhiên.',
    taskCategory: 'research',
    defaultEnabledOnStart: false,
  },
  {
    role: 'social_media',
    nameEn: 'Social Media Agent',
    nameVi: 'Agent Mạng xã hội',
    descEn: 'Adapts long-form content into short social posts and tracks engagement.',
    descVi: 'Chuyển thể nội dung thành bài đăng mạng xã hội và đo lường tương tác.',
    taskCategory: 'writing',
    defaultEnabledOnStart: false,
  },
  {
    role: 'customer_feedback',
    nameEn: 'Customer Feedback & Support Agent',
    nameVi: 'Agent Hỗ trợ & Phản hồi',
    descEn: 'Groups recurring user complaints, triage usability friction, and proposes fixes.',
    descVi: 'Tổng hợp phàn nàn người dùng, phát hiện điểm nghẽn UX và đề xuất sửa lỗi.',
    taskCategory: 'reasoning',
    defaultEnabledOnStart: true,
  },
  {
    role: 'product_monitoring',
    nameEn: 'Product Monitoring & Maintenance Agent',
    nameVi: 'Agent Giám sát & Bảo trì',
    descEn: 'Monitors reliability, performance, version regressions, and creates upgrade proposals.',
    descVi: 'Theo dõi độ ổn định, hiệu năng, hồi quy phiên bản và đề xuất nâng cấp.',
    taskCategory: 'coding',
    defaultEnabledOnStart: false,
  },
];

export const OPERATIONAL_OBJECTIVE_LABELS: Record<
  OperationalObjective,
  { en: string; vi: string }
> = {
  grow_mau: { en: 'Grow Monthly Active Users', vi: 'Tăng Người dùng Hoạt động' },
  improve_conversion: { en: 'Improve Paid Conversion', vi: 'Tăng Tỷ lệ Chuyển đổi' },
  grow_organic_traffic: { en: 'Grow Organic / SEO Traffic', vi: 'Tăng Lưu lượng Tự nhiên' },
  reduce_cac: { en: 'Reduce Acquisition Cost (CAC)', vi: 'Giảm Chi phí Thu hút (CAC)' },
  improve_user_rating: { en: 'Improve User Review Rating', vi: 'Cải thiện Đánh giá Người dùng' },
  reduce_churn: { en: 'Reduce Customer Churn', vi: 'Giảm Rời bỏ Khách hàng' },
  brand_awareness: { en: 'Build Brand & Community Trust', vi: 'Xây dựng Nhận diện & Cộng đồng' },
  grow_subscription_revenue: { en: 'Grow Recurring Revenue', vi: 'Tăng Doanh thu Định kỳ' },
  reduce_opex: { en: 'Control Operating Expenses', vi: 'Tối ưu Chi phí Vận hành' },
};

export function createInitialProductOperationsState(): ProductOperationsState {
  return {
    teams: [],
    assignments: [],
    tasks: [],
    campaigns: [],
    reports: [],
    nextSeq: 1,
  };
}

function getMonthKey(simEpochMs: number): string {
  const d = new Date(simEpochMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getDayKey(simEpochMs: number): number {
  return Math.floor(simEpochMs / 86_400_000);
}

/**
 * Permission gate by autonomy mode. Pricing & significant upgrade changes ALWAYS require player approval.
 */
export function canAutoExecuteOperationalTask(
  autonomyMode: OperationalAutonomyMode,
  permissionLevel: OperationalActionPermission
): boolean {
  if (permissionLevel === 'pricing_approval' || permissionLevel === 'upgrade_approval') {
    return false;
  }
  if (autonomyMode === 'manual') {
    return false;
  }
  if (autonomyMode === 'approval_based') {
    return permissionLevel === 'auto_internal' || permissionLevel === 'auto_draft';
  }
  // Autonomous mode executes approved operational categories within budget caps
  return true;
}

export function evaluateOperationsBudgetValidation(
  team: ProductOperationsTeam,
  currentMoneyUsd: number,
  moneyCostUsd: number,
  costCategory: 'ai' | 'marketing' | 'content' | 'general',
  meta?: {
    entityId?: string | null;
    entityLabel?: string | null;
  }
): { ok: true } | { ok: false; reason: string; issue: StructuredValidationIssue } {
  const round2 = (n: number) => Math.round(n * 100) / 100;
  if (moneyCostUsd <= 0) return { ok: true };

  if (currentMoneyUsd - moneyCostUsd < team.spendingLimits.emergencyReserveUsd) {
    const availAboveReserve = Math.max(
      0,
      round2(currentMoneyUsd - team.spendingLimits.emergencyReserveUsd)
    );
    return {
      ok: false,
      reason: 'emergency_reserve_protected',
      issue: {
        code: 'emergency_reserve_protected',
        owningSystem: 'product_operations',
        resourceCategory: 'company_cash',
        budgetCategory: 'company_cash',
        ownerId: team.operationsTeamId,
        ownerLabel: team.productId,
        entityId: meta?.entityId ?? null,
        entityLabel: meta?.entityLabel ?? null,
        requiredAmount: round2(moneyCostUsd),
        availableAmount: availAboveReserve,
        shortfall: Math.max(0, round2(moneyCostUsd - availAboveReserve)),
        unit: 'usd',
        retryable: true,
        suggestedAction: 'adjust_operating_budget',
        severity: 'warning',
        params: { reserve: round2(team.spendingLimits.emergencyReserveUsd) },
      },
    };
  }

  if (currentMoneyUsd < moneyCostUsd) {
    const availCash = Math.max(0, round2(currentMoneyUsd));
    return {
      ok: false,
      reason: 'insufficient_studio_funds',
      issue: {
        code: 'insufficient_studio_funds',
        owningSystem: 'product_operations',
        resourceCategory: 'company_cash',
        budgetCategory: 'company_cash',
        ownerId: team.operationsTeamId,
        ownerLabel: team.productId,
        entityId: meta?.entityId ?? null,
        entityLabel: meta?.entityLabel ?? null,
        requiredAmount: round2(moneyCostUsd),
        availableAmount: availCash,
        shortfall: Math.max(0, round2(moneyCostUsd - availCash)),
        unit: 'usd',
        retryable: true,
        suggestedAction: 'none',
        severity: 'error',
      },
    };
  }

  if (team.spentTodayUsd + moneyCostUsd > team.dailyBudget) {
    const remainingDaily = Math.max(0, round2(team.dailyBudget - team.spentTodayUsd));
    return {
      ok: false,
      reason: 'daily_ops_budget_exceeded',
      issue: {
        code: 'daily_ops_budget_exceeded',
        owningSystem: 'product_operations',
        resourceCategory: 'operating_budget',
        budgetCategory: 'operating_allocation',
        ownerId: team.operationsTeamId,
        ownerLabel: team.productId,
        entityId: meta?.entityId ?? null,
        entityLabel: meta?.entityLabel ?? null,
        requiredAmount: round2(moneyCostUsd),
        availableAmount: remainingDaily,
        shortfall: Math.max(0, round2(moneyCostUsd - remainingDaily)),
        unit: 'usd',
        retryable: true,
        suggestedAction: 'adjust_operating_budget',
        severity: 'warning',
      },
    };
  }

  if (team.spentThisMonthUsd + moneyCostUsd > team.monthlyBudget) {
    const remainingMonthly = Math.max(0, round2(team.monthlyBudget - team.spentThisMonthUsd));
    return {
      ok: false,
      reason: 'monthly_ops_budget_exceeded',
      issue: {
        code: 'monthly_ops_budget_exceeded',
        owningSystem: 'product_operations',
        resourceCategory: 'operating_budget',
        budgetCategory: 'operating_allocation',
        ownerId: team.operationsTeamId,
        ownerLabel: team.productId,
        entityId: meta?.entityId ?? null,
        entityLabel: meta?.entityLabel ?? null,
        requiredAmount: round2(moneyCostUsd),
        availableAmount: remainingMonthly,
        shortfall: Math.max(0, round2(moneyCostUsd - remainingMonthly)),
        unit: 'usd',
        retryable: true,
        suggestedAction: 'adjust_operating_budget',
        severity: 'warning',
      },
    };
  }

  if (
    (costCategory === 'marketing' || costCategory === 'content') &&
    moneyCostUsd > team.spendingLimits.maxPerCampaignUsd
  ) {
    const maxPer = Math.max(0, round2(team.spendingLimits.maxPerCampaignUsd));
    return {
      ok: false,
      reason: 'per_campaign_limit_exceeded',
      issue: {
        code: 'per_campaign_limit_exceeded',
        owningSystem: 'product_operations',
        resourceCategory: 'marketing_budget',
        budgetCategory: 'marketing_allocation',
        ownerId: team.operationsTeamId,
        ownerLabel: team.productId,
        entityId: meta?.entityId ?? null,
        entityLabel: meta?.entityLabel ?? null,
        requiredAmount: round2(moneyCostUsd),
        availableAmount: maxPer,
        shortfall: Math.max(0, round2(moneyCostUsd - maxPer)),
        unit: 'usd',
        retryable: true,
        suggestedAction: 'adjust_marketing_budget',
        severity: 'warning',
      },
    };
  }

  if (
    costCategory === 'ai' &&
    team.aiSpentThisMonthUsd + moneyCostUsd > team.spendingLimits.maxAiMonthlyUsd
  ) {
    const remainingAi = Math.max(
      0,
      round2(team.spendingLimits.maxAiMonthlyUsd - team.aiSpentThisMonthUsd)
    );
    return {
      ok: false,
      reason: 'monthly_ai_limit_exceeded',
      issue: {
        code: 'monthly_ai_limit_exceeded',
        owningSystem: 'product_operations',
        resourceCategory: 'operating_budget',
        budgetCategory: 'operating_allocation',
        ownerId: team.operationsTeamId,
        ownerLabel: team.productId,
        entityId: meta?.entityId ?? null,
        entityLabel: meta?.entityLabel ?? null,
        requiredAmount: round2(moneyCostUsd),
        availableAmount: remainingAi,
        shortfall: Math.max(0, round2(moneyCostUsd - remainingAi)),
        unit: 'usd',
        retryable: true,
        suggestedAction: 'adjust_operating_budget',
        severity: 'warning',
      },
    };
  }

  if (
    (costCategory === 'marketing' || costCategory === 'content') &&
    team.marketingSpentThisMonthUsd + moneyCostUsd > team.spendingLimits.maxMarketingMonthlyUsd
  ) {
    const remainingMkt = Math.max(
      0,
      round2(team.spendingLimits.maxMarketingMonthlyUsd - team.marketingSpentThisMonthUsd)
    );
    return {
      ok: false,
      reason: 'monthly_marketing_limit_exceeded',
      issue: {
        code: 'monthly_marketing_limit_exceeded',
        owningSystem: 'product_operations',
        resourceCategory: 'marketing_budget',
        budgetCategory: 'marketing_allocation',
        ownerId: team.operationsTeamId,
        ownerLabel: team.productId,
        entityId: meta?.entityId ?? null,
        entityLabel: meta?.entityLabel ?? null,
        requiredAmount: round2(moneyCostUsd),
        availableAmount: remainingMkt,
        shortfall: Math.max(0, round2(moneyCostUsd - remainingMkt)),
        unit: 'usd',
        retryable: true,
        suggestedAction: 'adjust_marketing_budget',
        severity: 'warning',
      },
    };
  }

  return { ok: true };
}

export function checkOperationsBudgetAllowance(
  team: ProductOperationsTeam,
  currentMoneyUsd: number,
  moneyCostUsd: number,
  costCategory: 'ai' | 'marketing' | 'content' | 'general'
): { ok: boolean; reason?: string } {
  const res = evaluateOperationsBudgetValidation(team, currentMoneyUsd, moneyCostUsd, costCategory);
  return res.ok ? { ok: true } : { ok: false, reason: res.reason };
}

function buildOperationsBudgetSnapshotKey(
  team: ProductOperationsTeam,
  currentMoneyUsd: number
): string {
  return [
    team.dailyBudget,
    team.monthlyBudget,
    team.spentTodayUsd,
    team.spentThisMonthUsd,
    team.aiSpentThisMonthUsd,
    team.marketingSpentThisMonthUsd,
    team.spendingLimits.maxAiMonthlyUsd,
    team.spendingLimits.maxMarketingMonthlyUsd,
    team.spendingLimits.maxPerCampaignUsd,
    team.spendingLimits.emergencyReserveUsd,
    team.lastDayKey,
    team.lastMonthKey,
    Math.floor(currentMoneyUsd),
  ].join('|');
}

/**
 * Consolidates redundant duplicate blocked operational tasks of the same team + taskType
 * (for example from legacy saves created before blocked-task deduplication).
 */
export function deduplicateBlockedOperationalTasks(
  opsState: ProductOperationsState
): ProductOperationsState {
  const seenBlocked = new Set<string>();
  let removedAny = false;
  const kept: OperationalTask[] = [];
  // Iterate newest-first so we preserve the latest blocked task for each (team, taskType)
  for (let i = opsState.tasks.length - 1; i >= 0; i--) {
    const task = opsState.tasks[i];
    if (task.status === 'blocked_budget' || task.status === 'blocked_quota') {
      const key = `${task.operationsTeamId}::${task.taskType}`;
      if (seenBlocked.has(key)) {
        removedAny = true;
        continue;
      }
      seenBlocked.add(key);
    }
    kept.push(task);
  }
  if (!removedAny) return opsState;
  kept.reverse();
  return { ...opsState, tasks: kept };
}

export function resetOperationsPeriodSpendIfNeeded(
  opsState: ProductOperationsState,
  simEpochMs: number
): ProductOperationsState {
  const dayKey = getDayKey(simEpochMs);
  const monthKey = getMonthKey(simEpochMs);
  let changed = false;
  const resetTeamIds = new Set<string>();
  const teams = opsState.teams.map((t) => {
    const newDay = t.lastDayKey !== dayKey;
    const newMonth = t.lastMonthKey !== monthKey;
    if (!newDay && !newMonth) return t;
    changed = true;
    resetTeamIds.add(t.operationsTeamId);
    return {
      ...t,
      spentTodayUsd: newDay ? 0 : t.spentTodayUsd,
      lastDayKey: dayKey,
      spentThisMonthUsd: newMonth ? 0 : t.spentThisMonthUsd,
      aiSpentThisMonthUsd: newMonth ? 0 : t.aiSpentThisMonthUsd,
      marketingSpentThisMonthUsd: newMonth ? 0 : t.marketingSpentThisMonthUsd,
      lastMonthKey: monthKey,
    };
  });
  if (!changed) return opsState;
  const tasks = opsState.tasks.map((task) =>
    resetTeamIds.has(task.operationsTeamId) && task.status === 'blocked_budget'
      ? { ...task, blockedSnapshotKey: undefined }
      : task
  );
  return { ...opsState, teams, tasks };
}

export interface ActivateOperationsTeamConfig {
  productId: string;
  providerId: string;
  accountId: string;
  subscriptionInstanceId: string;
  modelId: string;
  useRouterPolicy?: boolean;
  autonomyMode: OperationalAutonomyMode;
  operatingObjectives: OperationalObjective[];
  dailyBudget: number;
  monthlyBudget: number;
  spendingLimits: OperationalSpendingLimits;
  enabledRoles: OperationalAgentRole[];
}

export function activateProductOperationsTeam(params: {
  opsState: ProductOperationsState;
  product: ProductRecord | undefined;
  aiCore: AiCoreState;
  config: ActivateOperationsTeamConfig;
  simEpochMs: number;
}): { ok: true; opsState: ProductOperationsState; team: ProductOperationsTeam } | { ok: false; reason: string } {
  const { opsState, product, aiCore, config, simEpochMs } = params;
  if (!product || product.currentStatus === 'archived') {
    return { ok: false, reason: 'product_unavailable' };
  }
  const existing = opsState.teams.find((t) => t.productId === product.productId);
  if (existing) {
    return { ok: false, reason: 'operations_team_already_exists' };
  }
  const account = aiCore.accounts[config.accountId];
  const sub = aiCore.subscriptions?.[config.subscriptionInstanceId];
  if (!account || account.removedAt || !account.subscriptionActive || !sub || sub.status !== 'active') {
    return { ok: false, reason: 'subscription_inactive' };
  }
  const selectable = getSelectableModelsForSubscription(aiCore, sub.id);
  if (!selectable.some((m) => m.id === config.modelId)) {
    return { ok: false, reason: 'model_not_permitted_for_account' };
  }

  let seq = opsState.nextSeq;
  const teamId = `ops_team_${seq++}`;
  const team: ProductOperationsTeam = {
    operationsTeamId: teamId,
    productId: product.productId,
    status: 'active',
    autonomyMode: config.autonomyMode,
    operatingObjectives:
      config.operatingObjectives.length > 0
        ? config.operatingObjectives
        : ['grow_mau', 'improve_user_rating'],
    dailyBudget: Math.max(0, config.dailyBudget),
    monthlyBudget: Math.max(0, config.monthlyBudget),
    spendingLimits: {
      maxAiMonthlyUsd: Math.max(0, config.spendingLimits.maxAiMonthlyUsd),
      maxMarketingMonthlyUsd: Math.max(0, config.spendingLimits.maxMarketingMonthlyUsd),
      maxPerCampaignUsd: Math.max(0, config.spendingLimits.maxPerCampaignUsd),
      emergencyReserveUsd: Math.max(0, config.spendingLimits.emergencyReserveUsd),
    },
    providerId: config.providerId,
    accountId: config.accountId,
    subscriptionInstanceId: config.subscriptionInstanceId,
    modelId: config.modelId,
    useRouterPolicy: Boolean(config.useRouterPolicy),
    spentTodayUsd: 0,
    spentThisMonthUsd: 0,
    aiSpentThisMonthUsd: 0,
    marketingSpentThisMonthUsd: 0,
    tokensUsedTotal: 0,
    lastDayKey: getDayKey(simEpochMs),
    lastMonthKey: getMonthKey(simEpochMs),
    lastCycleDayKey: getDayKey(simEpochMs),
    createdAt: simEpochMs,
  };

  const roleSet = new Set<OperationalAgentRole>(['ops_manager', ...config.enabledRoles]);
  const assignments: OperationalAgentAssignment[] = OPERATIONAL_AGENT_ROLES.map((meta) => ({
    assignmentId: `ops_asgn_${seq++}`,
    operationsTeamId: teamId,
    agentId: `agent_${teamId}_${meta.role}`,
    role: meta.role,
    enabled: roleSet.has(meta.role),
    assignedAt: simEpochMs,
  }));

  return {
    ok: true,
    team,
    opsState: {
      ...opsState,
      teams: [...opsState.teams, team],
      assignments: [...opsState.assignments, ...assignments],
      nextSeq: seq,
    },
  };
}

export function updateProductOperationsConfig(
  opsState: ProductOperationsState,
  teamId: string,
  patch: Partial<
    Pick<
      ProductOperationsTeam,
      | 'status'
      | 'autonomyMode'
      | 'operatingObjectives'
      | 'dailyBudget'
      | 'monthlyBudget'
      | 'spendingLimits'
      | 'providerId'
      | 'accountId'
      | 'subscriptionInstanceId'
      | 'modelId'
      | 'useRouterPolicy'
    >
  >
): ProductOperationsState {
  return {
    ...opsState,
    teams: opsState.teams.map((t) => {
      if (t.operationsTeamId !== teamId) return t;
      return {
        ...t,
        ...patch,
        dailyBudget:
          typeof patch.dailyBudget === 'number' ? Math.max(0, patch.dailyBudget) : t.dailyBudget,
        monthlyBudget:
          typeof patch.monthlyBudget === 'number'
            ? Math.max(0, patch.monthlyBudget)
            : t.monthlyBudget,
        spendingLimits: patch.spendingLimits
          ? {
              maxAiMonthlyUsd: Math.max(0, patch.spendingLimits.maxAiMonthlyUsd),
              maxMarketingMonthlyUsd: Math.max(0, patch.spendingLimits.maxMarketingMonthlyUsd),
              maxPerCampaignUsd: Math.max(0, patch.spendingLimits.maxPerCampaignUsd),
              emergencyReserveUsd: Math.max(0, patch.spendingLimits.emergencyReserveUsd),
            }
          : t.spendingLimits,
      };
    }),
    // Re-enable blocked tasks on this team to re-evaluate cleanly after player adjusts limits/account
    tasks: opsState.tasks.map((task) =>
      task.operationsTeamId === teamId &&
      (task.status === 'blocked_budget' || task.status === 'blocked_quota')
        ? { ...task, blockedSnapshotKey: undefined }
        : task
    ),
  };
}

export function setOperationalAgentEnabled(
  opsState: ProductOperationsState,
  teamId: string,
  role: OperationalAgentRole,
  enabled: boolean
): ProductOperationsState {
  // Operations Manager remains enabled while team exists
  const resolved = role === 'ops_manager' ? true : enabled;
  return {
    ...opsState,
    assignments: opsState.assignments.map((a) =>
      a.operationsTeamId === teamId && a.role === role ? { ...a, enabled: resolved } : a
    ),
  };
}

/**
 * Operations Manager plans a connected, objective-driven DAG workflow cycle based on real product metrics.
 * Avoids redundant duplicate tasks if identical unresolved tasks are already active.
 */
export function planOperationsWorkflowCycle(params: {
  opsState: ProductOperationsState;
  teamId: string;
  product: ProductRecord;
  triggerReason:
    | 'activation'
    | 'daily_routine'
    | 'weekly_review'
    | 'traffic_decline'
    | 'low_rating_alert'
    | 'new_version_release'
    | 'manual_trigger';
  simEpochMs: number;
}): { opsState: ProductOperationsState; plannedTaskIds: string[] } {
  const { opsState, teamId, product, triggerReason, simEpochMs } = params;
  const team = opsState.teams.find((t) => t.operationsTeamId === teamId);
  if (!team || team.status === 'paused' || product.currentStatus === 'archived') {
    return { opsState, plannedTaskIds: [] };
  }

  const teamAssignments = opsState.assignments.filter(
    (a) => a.operationsTeamId === teamId && a.enabled
  );
  const roleMap = new Map(teamAssignments.map((a) => [a.role, a.agentId]));

  // Check already pending/running/blocked taskTypes for this team to prevent redundant duplicates & spam
  const liveTypes = new Set(
    opsState.tasks
      .filter(
        (t) =>
          t.operationsTeamId === teamId &&
          (t.status === 'queued' ||
            t.status === 'waiting_approval' ||
            t.status === 'running' ||
            t.status === 'blocked_budget' ||
            t.status === 'blocked_quota')
      )
      .map((t) => t.taskType)
  );

  let seq = opsState.nextSeq;
  const cycleId = `ops_cycle_${seq++}`;
  const newTasks: OperationalTask[] = [];
  const newCampaigns: OperationalCampaign[] = [];

  const mkTask = (spec: {
    role: OperationalAgentRole;
    taskType: OperationalTaskType;
    titleEn: string;
    titleVi: string;
    descEn: string;
    descVi: string;
    permissionLevel: OperationalActionPermission;
    priority: number;
    dependencies: string[];
    durationSimMinutes: number;
    moneyCostUsd: number;
    costCategory: OperationalTask['costCategory'];
    campaignId?: string | null;
    proposedUpgradeCategories?: UpgradeImprovementCategory[];
    proposedUpgradeDescription?: string;
    proposedPricingPatch?: { model: ProductMonetizationModel; priceUsd: number };
  }): string | null => {
    const agentId = roleMap.get(spec.role);
    if (!agentId || liveTypes.has(spec.taskType)) return null;
    const taskId = `ops_task_${seq++}`;
    newTasks.push({
      taskId,
      operationsTeamId: teamId,
      productId: product.productId,
      agentId,
      role: spec.role,
      campaignId: spec.campaignId ?? null,
      cycleId,
      taskType: spec.taskType,
      titleEn: spec.titleEn,
      titleVi: spec.titleVi,
      descriptionEn: spec.descEn,
      descriptionVi: spec.descVi,
      permissionLevel: spec.permissionLevel,
      priority: spec.priority,
      dependencies: spec.dependencies,
      status: 'queued',
      scheduledTime: simEpochMs,
      startedAt: null,
      completedAt: null,
      durationSimMinutes: spec.durationSimMinutes,
      moneyCostUsd: spec.moneyCostUsd,
      costCategory: spec.costCategory,
      resourceUsage: { tokensUsed: 0, aiCostUsd: 0, moneySpentUsd: 0 },
      outputReferences: [],
      proposedUpgradeCategories: spec.proposedUpgradeCategories,
      proposedUpgradeDescription: spec.proposedUpgradeDescription,
      proposedPricingPatch: spec.proposedPricingPatch,
    });
    liveTypes.add(spec.taskType);
    return taskId;
  };

  // Wave 1: Parallel Discovery, Research, Analytics, Feedback & Monitoring
  const analyticsId = mkTask({
    role: 'business_analytics',
    taskType: 'analytics_audit',
    titleEn: `Analyze Metrics & Funnel (${triggerReason})`,
    titleVi: `Phân tích Phễu & Doanh thu (${triggerReason})`,
    descEn: 'Review observed active users, conversion, churn, and hosting margin.',
    descVi: 'Đo lường người dùng hoạt động, chuyển đổi, tỷ lệ rời bỏ và biên lợi nhuận.',
    permissionLevel: 'auto_internal',
    priority: 1,
    dependencies: [],
    durationSimMinutes: 25,
    moneyCostUsd: 0,
    costCategory: 'ai',
  });

  const seoId = mkTask({
    role: 'seo_growth',
    taskType: 'seo_keyword_research',
    titleEn: 'SEO Keyword & Search Intent Audit',
    titleVi: 'Nghiên cứu Từ khóa & Cơ hội SEO',
    descEn: `Find high-intent search queries for "${product.title}" target audience.`,
    descVi: `Tìm từ khóa tìm kiếm chất lượng cao cho nhóm khách hàng "${product.title}".`,
    permissionLevel: 'auto_internal',
    priority: 2,
    dependencies: [],
    durationSimMinutes: 30,
    moneyCostUsd: 0,
    costCategory: 'ai',
  });

  const commResearchId = mkTask({
    role: 'community_distribution',
    taskType: 'community_research',
    titleEn: 'Research Target Communities & Guidelines',
    titleVi: 'Khảo sát Cộng đồng Mục tiêu & Quy tắc',
    descEn: 'Identify relevant communities matching product audience and verify posting rules.',
    descVi: 'Tìm cộng đồng đúng tệp người dùng và kiểm tra quy định tránh spam.',
    permissionLevel: 'auto_internal',
    priority: 2,
    dependencies: [],
    durationSimMinutes: 30,
    moneyCostUsd: 0,
    costCategory: 'ai',
  });

  const revSummary = summarizeProductReviews(product.reviews, product.experienceDimensions);
  const feedbackId = mkTask({
    role: 'customer_feedback',
    taskType: 'feedback_triage',
    titleEn: 'Triage User Reviews & Top Complaints',
    titleVi: 'Tổng hợp Phản hồi & Phàn nàn Khách hàng',
    descEn: 'Cluster customer reviews, usability blockers, and sentiment shifts.',
    descVi: 'Nhóm các đánh giá người dùng, điểm nghẽn trải nghiệm và xu hướng hài lòng.',
    permissionLevel: 'auto_internal',
    priority: 1,
    dependencies: [],
    durationSimMinutes: 25,
    moneyCostUsd: 0,
    costCategory: 'ai',
  });

  const monitorId = mkTask({
    role: 'product_monitoring',
    taskType: 'reliability_monitor',
    titleEn: `Monitor Reliability & Version ${product.version}`,
    titleVi: `Giám sát Ổn định & Phiên bản ${product.version}`,
    descEn: 'Check uptime, latency regressions, and defect logs.',
    descVi: 'Kiểm tra độ ổn định, hiệu năng và phát hiện hồi quy sau phát hành.',
    permissionLevel: 'auto_internal',
    priority: 1,
    dependencies: [],
    durationSimMinutes: 22,
    moneyCostUsd: 0,
    costCategory: 'ai',
  });

  // Wave 2: Content Production & Community Prep (depend on Wave 1 insights!)
  const contentDeps = [analyticsId, seoId].filter((id): id is string => Boolean(id));
  const contentId = mkTask({
    role: 'content_creative',
    taskType: 'content_production',
    titleEn: 'Create SEO Article, Infographic & Feature Demo',
    titleVi: 'Sản xuất Bài hướng dẫn, Infographic & Demo',
    descEn: 'Draft structured educational content and product infographic aligned to search intent.',
    descVi: 'Soạn bài hướng dẫn chi tiết, infographic minh họa và mô tả tính năng cốt lõi.',
    permissionLevel: 'auto_draft',
    priority: 2,
    dependencies: contentDeps,
    durationSimMinutes: 40,
    moneyCostUsd: 12,
    costCategory: 'content',
  });

  const commPrepId = commResearchId
    ? mkTask({
        role: 'community_distribution',
        taskType: 'community_prep',
        titleEn: 'Prepare Helpful Community Walkthroughs',
        titleVi: 'Soạn Đóng góp Cộng đồng Hữu ích',
        descEn: 'Draft value-first explanations tailored to verified community guidelines.',
        descVi: 'Chuẩn bị bài chia sẻ hữu ích tuân thủ quy tắc cộng đồng đã khảo sát.',
        permissionLevel: 'auto_draft',
        priority: 3,
        dependencies: [commResearchId],
        durationSimMinutes: 28,
        moneyCostUsd: 0,
        costCategory: 'ai',
      })
    : null;

  // Wave 3: Distribution Campaigns (depend on Strategy/Content/Prep!)
  const planCampaignId = `ops_camp_${seq++}`;
  const mktPlanId = mkTask({
    role: 'marketing_strategy',
    taskType: 'marketing_plan_exec',
    titleEn: 'Execute Targeted Acquisition Campaign',
    titleVi: 'Triển khai Chiến dịch Thu hút Mục tiêu',
    descEn: 'Allocate budget to highest-converting channels based on Analytics & Content.',
    descVi: 'Phân bổ ngân sách cho kênh hiệu quả nhất dựa trên phân tích & nội dung.',
    permissionLevel: 'budget_gated',
    priority: 2,
    dependencies: [analyticsId, contentId].filter((id): id is string => Boolean(id)),
    durationSimMinutes: 50,
    moneyCostUsd: 18,
    costCategory: 'marketing',
    campaignId: planCampaignId,
  });
  if (mktPlanId) {
    newCampaigns.push({
      campaignId: planCampaignId,
      productId: product.productId,
      operationsTeamId: teamId,
      campaignType: 'growth_mix',
      targetAudience: product.productType,
      objective: team.operatingObjectives[0] ?? 'grow_mau',
      budget: 18,
      startTime: simEpochMs,
      endTime: null,
      status: 'planned',
      performanceMetrics: { impressions: 0, clicks: 0, visitors: 0, conversions: 0, roiPct: 0 },
    });
  }

  const socialCampId = `ops_camp_${seq++}`;
  const socialId = mkTask({
    role: 'social_media',
    taskType: 'social_distribution',
    titleEn: 'Adapt & Publish Social Campaign Posts',
    titleVi: 'Đăng tải Chuỗi Bài Mạng xã hội',
    descEn: 'Repurpose article & infographic assets into short social threads and monitor clicks.',
    descVi: 'Chuyển thể bài viết & infographic thành nội dung ngắn trên mạng xã hội.',
    permissionLevel: 'publish_gated',
    priority: 3,
    dependencies: [contentId].filter((id): id is string => Boolean(id)),
    durationSimMinutes: 35,
    moneyCostUsd: 14,
    costCategory: 'marketing',
    campaignId: socialCampId,
  });
  if (socialId) {
    newCampaigns.push({
      campaignId: socialCampId,
      productId: product.productId,
      operationsTeamId: teamId,
      campaignType: 'social',
      targetAudience: product.productType,
      objective: team.operatingObjectives[0] ?? 'brand_awareness',
      budget: 14,
      startTime: simEpochMs,
      endTime: null,
      status: 'planned',
      performanceMetrics: { impressions: 0, clicks: 0, visitors: 0, conversions: 0, roiPct: 0 },
    });
  }

  const commCampId = `ops_camp_${seq++}`;
  const commPubId = commPrepId
    ? mkTask({
        role: 'community_distribution',
        taskType: 'community_publish',
        titleEn: 'Share Community Contribution & Track Referrals',
        titleVi: 'Chia sẻ Cộng đồng & Đo Lượt Giới thiệu',
        descEn: 'Publish approved community post and track sentiment and referral conversions.',
        descVi: 'Đăng bài đóng góp đã chuẩn bị và theo dõi phản hồi cùng traffic giới thiệu.',
        permissionLevel: 'publish_gated',
        priority: 3,
        dependencies: [commPrepId],
        durationSimMinutes: 35,
        moneyCostUsd: 8,
        costCategory: 'marketing',
        campaignId: commCampId,
      })
    : null;
  if (commPubId) {
    newCampaigns.push({
      campaignId: commCampId,
      productId: product.productId,
      operationsTeamId: teamId,
      campaignType: 'community',
      targetAudience: product.productType,
      objective: 'brand_awareness',
      budget: 8,
      startTime: simEpochMs,
      endTime: null,
      status: 'planned',
      performanceMetrics: { impressions: 0, clicks: 0, visitors: 0, conversions: 0, roiPct: 0 },
    });
  }

  // Optional gated proposals when real metrics indicate issues or improvement opportunities
  const unresolvedCount = (product.knownIssues ?? []).filter((d) => !d.resolved).length;
  const topComplaint = revSummary.recurringComplaints[0];
  if (
    unresolvedCount > 0 ||
    (revSummary.rawAverageRating !== null && revSummary.rawAverageRating < 3.8 && topComplaint) ||
    triggerReason === 'low_rating_alert'
  ) {
    const upgradeCats: UpgradeImprovementCategory[] = topComplaint
      ? [topComplaint.suggestedCategory]
      : ['bug_fixes', 'security_reliability'];
    mkTask({
      role: 'ops_manager',
      taskType: 'upgrade_proposal',
      titleEn: `Propose Targeted Upgrade for ${product.title}`,
      titleVi: `Đề xuất Nâng cấp Mục tiêu cho ${product.title}`,
      descEn: topComplaint
        ? `User feedback highlighted "${topComplaint.titleEn}". Approve to prepare a targeted upgrade project.`
        : `${unresolvedCount} unresolved defects require a targeted bug-fix update.`,
      descVi: topComplaint
        ? `Khách hàng phàn nàn nhiều về "${topComplaint.titleVi}". Duyệt để tạo Dự án Nâng cấp mục tiêu.`
        : `Còn ${unresolvedCount} lỗi chưa xử lý cần bản vá ổn định.`,
      permissionLevel: 'upgrade_approval',
      priority: 1,
      dependencies: [feedbackId, monitorId].filter((id): id is string => Boolean(id)),
      durationSimMinutes: 20,
      moneyCostUsd: 0,
      costCategory: 'ai',
      proposedUpgradeCategories: upgradeCats,
      proposedUpgradeDescription: topComplaint
        ? topComplaint.suggestedDescriptionEn
        : 'Fix remaining defects and harden reliability metrics.',
    });
  }

  // Wave 4: Operations Manager Reporting & Evaluation
  const reportDeps = [mktPlanId, socialId, commPubId, contentId, analyticsId, feedbackId, monitorId].filter(
    (id): id is string => Boolean(id)
  );
  mkTask({
    role: 'ops_manager',
    taskType: 'ops_cycle_report',
    titleEn: 'Compile Operations Cycle Report',
    titleVi: 'Tổng hợp Báo cáo Chu kỳ Vận hành',
    descEn: 'Evaluate campaign ROI, resource spend, user metrics, and next priorities.',
    descVi: 'Đánh giá ROI chiến dịch, chi phí tài nguyên, tăng trưởng và đề xuất kỳ tiếp.',
    permissionLevel: 'auto_internal',
    priority: 4,
    dependencies: reportDeps,
    durationSimMinutes: 20,
    moneyCostUsd: 0,
    costCategory: 'ai',
  });

  const nextTeams = opsState.teams.map((t) =>
    t.operationsTeamId === teamId ? { ...t, lastCycleDayKey: getDayKey(simEpochMs) } : t
  );

  return {
    opsState: {
      ...opsState,
      teams: nextTeams,
      tasks: [...opsState.tasks, ...newTasks],
      campaigns: [...opsState.campaigns, ...newCampaigns],
      nextSeq: seq,
    },
    plannedTaskIds: newTasks.map((t) => t.taskId),
  };
}

/**
 * Dispatches all dependency-satisfied queued/blocked tasks onto GameClock (`lane: 'background'`)
 * while enforcing autonomy permissions, daily/monthly budget caps, emergency reserve, and Provider quotas.
 */
export function dispatchReadyOperationalTasks(params: {
  opsState: ProductOperationsState;
  products: ProductRecord[];
  aiCore: AiCoreState;
  clock: GameClockState;
  moneyUsd: number;
  simEpochMs: number;
  quotaNowMs: number;
  approvedTaskIds?: Set<string>;
  locale?: Locale;
  financialLedger?: FinancialLedgerState;
  dayKey?: string;
}): {
  opsState: ProductOperationsState;
  aiCore: AiCoreState;
  clock: GameClockState;
  moneyUsd: number;
  financialLedger: FinancialLedgerState;
  productMarketingSpendByProductId: Record<string, number>;
  dispatchedTaskIds: string[];
  notifications: Array<{ tone: 'info' | 'warning' | 'success'; title: string; detail: string }>;
} {
  const locale: Locale = params.locale ?? 'en';
  const effectiveDayKey = params.dayKey ?? getDailyResetDayKey(params.simEpochMs, 6);
  let nextOps = deduplicateBlockedOperationalTasks(
    resetOperationsPeriodSpendIfNeeded(params.opsState, params.simEpochMs)
  );
  let nextAiCore = reconcileAllPools(params.aiCore, params.quotaNowMs);
  let nextClock = params.clock;
  let nextMoney = roundUsd(params.moneyUsd);
  let nextLedger = normalizeFinancialLedger(params.financialLedger, nextMoney);
  const productMarketingSpendByProductId: Record<string, number> = {};
  const dispatchedTaskIds: string[] = [];
  const notifications: Array<{ tone: 'info' | 'warning' | 'success'; title: string; detail: string }> = [];

  const completedSet = new Set(
    nextOps.tasks.filter((t) => t.status === 'completed').map((t) => t.taskId)
  );
  const teamMap = new Map(nextOps.teams.map((t) => [t.operationsTeamId, t]));
  const productMap = new Map(params.products.map((p) => [p.productId, p]));
  const enabledAssignmentSet = new Set(
    nextOps.assignments
      .filter((a) => a.enabled)
      .map((a) => `${a.operationsTeamId}::${a.role}`)
  );

  const orderedIndices = nextOps.tasks
    .map((t, i) => ({ t, i }))
    .sort((a, b) => a.t.priority - b.t.priority);

  const tasksCopy = [...nextOps.tasks];
  let campaignsCopy = [...nextOps.campaigns];

  const pauseLinkedCampaign = (
    campaignId: string | null,
    reasonCode: string,
    issue: StructuredValidationIssue
  ) => {
    if (!campaignId) return;
    campaignsCopy = campaignsCopy.map((c) =>
      c.campaignId === campaignId
        ? {
            ...c,
            status: 'paused',
            pauseReasonCode: reasonCode,
            pauseIssue: issue,
            pausedAtSimMs: params.simEpochMs,
          }
        : c
    );
  };

  for (const { i } of orderedIndices) {
    const task = tasksCopy[i];
    if (
      task.status !== 'queued' &&
      task.status !== 'blocked_budget' &&
      task.status !== 'blocked_quota'
    ) {
      continue;
    }

    const team = teamMap.get(task.operationsTeamId);
    const product = productMap.get(task.productId);
    if (!team || team.status !== 'active' || !product || product.currentStatus === 'archived') {
      continue;
    }
    if (!enabledAssignmentSet.has(`${team.operationsTeamId}::${task.role}`)) {
      continue;
    }

    // Strict dependency ordering: do NOT run if any upstream dependency isn't completed!
    const depsReady = task.dependencies.every((depId) => completedSet.has(depId));
    if (!depsReady) {
      continue;
    }

    const explicitlyApproved = params.approvedTaskIds?.has(task.taskId) ?? false;
    const currentBudgetSnapshot = buildOperationsBudgetSnapshotKey(team, nextMoney);

    // Do NOT repeatedly retry already-blocked budget tasks while the budget/cash snapshot is unchanged
    if (
      task.status === 'blocked_budget' &&
      !explicitlyApproved &&
      task.blockedSnapshotKey === currentBudgetSnapshot
    ) {
      continue;
    }

    // Check autonomy permission
    if (!explicitlyApproved && !canAutoExecuteOperationalTask(team.autonomyMode, task.permissionLevel)) {
      const approvalCode = `requires_${team.autonomyMode}_approval`;
      const approvalIssue: StructuredValidationIssue = {
        code: approvalCode,
        owningSystem: 'product_operations',
        resourceCategory: 'system',
        budgetCategory: 'none',
        entityId: task.taskId,
        entityLabel: isVietnameseLocale(locale) ? task.titleVi : task.titleEn,
        retryable: true,
        suggestedAction: 'open_products',
        severity: 'info',
      };
      tasksCopy[i] = {
        ...task,
        status: 'waiting_approval',
        blockerReason: approvalCode,
        blockerIssue: approvalIssue,
      };
      notifications.push({
        tone: 'info',
        title:
          isVietnameseLocale(locale)
            ? `Cần duyệt vận hành: ${product.title}`
            : `Ops Approval Needed: ${product.title}`,
        detail:
          isVietnameseLocale(locale)
            ? `${task.titleVi} đang chờ bạn phê duyệt trước khi thực thi.`
            : `${task.titleEn} requires your confirmation before running.`,
      });
      continue;
    }

    const taskLabel = isVietnameseLocale(locale) ? task.titleVi : task.titleEn;

    // Enforce separated budget limits (Marketing vs Operating vs Company Cash Reserve)
    const budgetEval = evaluateOperationsBudgetValidation(
      team,
      nextMoney,
      task.moneyCostUsd,
      task.costCategory,
      {
        entityId: task.campaignId ?? task.taskId,
        entityLabel: taskLabel,
      }
    );
    if (!budgetEval.ok) {
      const formatted = resolvePlayerFacingError(budgetEval.issue, locale);
      if (task.status !== 'blocked_budget' || task.blockerReason !== budgetEval.reason) {
        notifications.push({
          tone: 'warning',
          title: `${formatted.title}: ${product.title}`,
          detail: `${taskLabel} — ${formatted.fullMessage}`,
        });
      }
      pauseLinkedCampaign(task.campaignId, budgetEval.reason, budgetEval.issue);
      tasksCopy[i] = {
        ...task,
        status: 'blocked_budget',
        blockerReason: budgetEval.reason,
        blockerIssue: budgetEval.issue,
        blockedAtSimMs: params.simEpochMs,
        blockedSnapshotKey: currentBudgetSnapshot,
      };
      continue;
    }

    // Execute real AI request via Provider-centric router (consumes real account quota + tracks ledger)
    const roleMeta = OPERATIONAL_AGENT_ROLES.find((r) => r.role === task.role);
    const routerActive = isRouterAutomatic(nextAiCore) && !team.manualAccountOverride;
    const reqId = `opsreq_${task.taskId}_${params.simEpochMs}`;
    const routeRes = selectAndExecuteRoute(
      nextAiCore,
      {
        requestId: reqId,
        modelOrAlias: team.modelId,
        preferredAccountId: team.accountId,
        preferredProviderId: team.providerId,
        preferredSubscriptionId: team.subscriptionInstanceId,
        strictAccountLock: !routerActive,
        strictProviderLock: !routerActive,
        allowCrossProviderFallback: Boolean(
          routerActive && nextAiCore.router?.preferSameProviderFirst === false
        ),
        taskCategory: roleMeta?.taskCategory ?? 'general',
        requestType: `ops_${task.taskType}`,
        projectId: null,
        taskId: task.taskId,
        stage: 'operations',
        agentId: task.role,
        payload: {
          systemInstructions: `AI Factory Operations Agent (${task.role}) operating product ${product.title} ${product.version}`,
          userPrompt: `${task.titleEn}: ${task.descriptionEn}`,
          contextDocuments: [
            `ActiveUsers:${product.businessMetrics?.activeUsers ?? 0}`,
            `Quality:${product.qualityScore}`,
            `Version:${product.version}`,
          ],
        },
        desiredOutputTokens: task.taskType === 'content_production' ? 2200 : 1200,
        cachedFraction: 0.45,
        scheduledSpanSimMinutes: task.durationSimMinutes,
      },
      params.quotaNowMs
    );

    if (!routeRes.accepted) {
      const rejCode = String(routeRes.rejectionReason ?? 'quota_exhausted');
      const acct = nextAiCore.accounts[team.accountId];
      const isCreditIssue =
        rejCode === 'insufficient_prepaid_credits' ||
        rejCode === 'budget_limit_exceeded' ||
        rejCode === 'monthly_spending_cap_reached';
      const quotaIssue: StructuredValidationIssue = {
        code: rejCode,
        owningSystem: 'ai_provider_billing',
        resourceCategory: isCreditIssue ? 'api_prepaid_credit' : 'model_token_quota',
        budgetCategory: isCreditIssue ? 'api_prepaid_credit' : 'none',
        ownerId: team.accountId,
        ownerLabel: acct?.displayName ?? team.providerId,
        entityId: task.campaignId ?? task.taskId,
        entityLabel: taskLabel,
        retryable: true,
        suggestedAction: isCreditIssue ? 'open_ai_billing' : 'wait_quota_reset',
        severity: 'warning',
      };
      const formatted = resolvePlayerFacingError(quotaIssue, locale);
      if (task.status !== 'blocked_quota' || task.blockerReason !== rejCode) {
        notifications.push({
          tone: 'warning',
          title: `${formatted.title}: ${product.title}`,
          detail: `${taskLabel} — ${formatted.fullMessage}`,
        });
      }
      pauseLinkedCampaign(task.campaignId, rejCode, quotaIssue);
      tasksCopy[i] = {
        ...task,
        status: 'blocked_quota',
        blockerReason: rejCode,
        blockerIssue: quotaIssue,
        blockedAtSimMs: params.simEpochMs,
      };
      continue;
    }

    nextAiCore = routeRes.core;
    const tokensUsed = routeRes.record?.usage.totalTokens ?? 0;
    const isPaygRoute = routeRes.record?.billingModel === 'pay_as_you_go_api';
    const aiCostUsd = isPaygRoute ? routeRes.record?.cost ?? 0 : 0;

    // Enforce monthly AI operational cap separately from Company Cash (PAYG API credit was already charged on the Provider account)
    if (
      aiCostUsd > 0 &&
      team.aiSpentThisMonthUsd + aiCostUsd > team.spendingLimits.maxAiMonthlyUsd
    ) {
      const remainingAi = Math.max(
        0,
        Math.round((team.spendingLimits.maxAiMonthlyUsd - team.aiSpentThisMonthUsd) * 100) / 100
      );
      const aiCapIssue: StructuredValidationIssue = {
        code: 'monthly_ai_limit_exceeded',
        owningSystem: 'product_operations',
        resourceCategory: 'operating_budget',
        budgetCategory: 'operating_allocation',
        ownerId: team.operationsTeamId,
        ownerLabel: product.title,
        entityId: task.campaignId ?? task.taskId,
        entityLabel: taskLabel,
        requiredAmount: Math.round(aiCostUsd * 100) / 100,
        availableAmount: remainingAi,
        shortfall: Math.max(0, Math.round((aiCostUsd - remainingAi) * 100) / 100),
        unit: 'usd',
        retryable: true,
        suggestedAction: 'adjust_operating_budget',
        severity: 'warning',
      };
      const formatted = resolvePlayerFacingError(aiCapIssue, locale);
      if (task.status !== 'blocked_budget' || task.blockerReason !== 'monthly_ai_limit_exceeded') {
        notifications.push({
          tone: 'warning',
          title: `${formatted.title}: ${product.title}`,
          detail: `${taskLabel} — ${formatted.fullMessage}`,
        });
      }
      pauseLinkedCampaign(task.campaignId, 'monthly_ai_limit_exceeded', aiCapIssue);
      tasksCopy[i] = {
        ...task,
        status: 'blocked_budget',
        blockerReason: 'monthly_ai_limit_exceeded',
        blockerIssue: aiCapIssue,
        blockedAtSimMs: params.simEpochMs,
        blockedSnapshotKey: currentBudgetSnapshot,
      };
      continue;
    }

    // Deduct ONLY direct Company Cash marketing/operational spend through the canonical accounting service
    // (never double-charge PAYG API prepaid credits, and strictly idempotent via chargedEventKey)
    const cashSpendNow = roundUsd(task.moneyCostUsd);
    const totalTrackedOpsUsd = roundUsd(cashSpendNow + aiCostUsd);
    const routedAcctId = routeRes.decision.selectedAccountId;
    const routedAcct = routedAcctId ? nextAiCore.accounts[routedAcctId] : undefined;
    const routedModelId = routeRes.decision.selectedModelId ?? team.modelId;

    const cashEventKey = `ops_cash_${task.taskId}`;
    let effectiveChargedEventKey = task.chargedEventKey;
    if (cashSpendNow > 0 && !task.chargedEventKey) {
      const cashCategory: FinancialTransactionCategory =
        task.costCategory === 'marketing' || task.costCategory === 'content'
          ? task.campaignId
            ? 'marketing_campaign'
            : 'marketing_ads'
          : 'operational';
      const chargeRes = recordCanonicalFinancialEvent({
        moneyUsd: nextMoney,
        ledger: nextLedger,
        eventKey: cashEventKey,
        timestampSimMs: params.simEpochMs,
        dayKey: effectiveDayKey,
        type: 'expense',
        category: cashCategory,
        amountUsd: cashSpendNow,
        descriptionEn: `[Auto Agent • ${product.title}] ${task.titleEn}`,
        descriptionVi: `[Agent tự động • ${product.title}] ${task.titleVi}`,
        productId: product.productId,
        campaignId: task.campaignId ?? undefined,
        agentId: task.agentId || task.role,
        operationsTaskId: task.taskId,
        accountId: routedAcctId ?? team.accountId,
        source: 'agent_auto',
        accountingClass: 'actual',
        allowOverdraft: false,
        reserveCashUsd: team.spendingLimits.emergencyReserveUsd,
      });

      if (!chargeRes.ok) {
        const cashShortfall = chargeRes.shortfallUsd ?? cashSpendNow;
        const reserveFloor = Math.max(0, roundUsd(team.spendingLimits.emergencyReserveUsd));
        const availSpendable = Math.max(0, roundUsd(nextMoney - reserveFloor));
        const cashIssue: StructuredValidationIssue = {
          code: reserveFloor > 0 && nextMoney >= cashSpendNow ? 'company_cash_reserve_protected' : 'insufficient_company_cash',
          owningSystem: 'product_operations',
          resourceCategory: 'company_cash',
          budgetCategory: 'company_cash',
          ownerId: team.operationsTeamId,
          ownerLabel: product.title,
          entityId: task.campaignId ?? task.taskId,
          entityLabel: taskLabel,
          requiredAmount: cashSpendNow,
          availableAmount: availSpendable,
          shortfall: cashShortfall,
          unit: 'usd',
          retryable: true,
          suggestedAction: 'adjust_operating_budget',
          severity: 'warning',
        };
        const formatted = resolvePlayerFacingError(cashIssue, locale);
        if (task.status !== 'blocked_budget' || task.blockerReason !== cashIssue.code) {
          notifications.push({
            tone: 'warning',
            title: `${formatted.title}: ${product.title}`,
            detail: `${taskLabel} — ${formatted.fullMessage}`,
          });
        }
        pauseLinkedCampaign(task.campaignId, cashIssue.code, cashIssue);
        tasksCopy[i] = {
          ...task,
          status: 'blocked_budget',
          blockerReason: cashIssue.code,
          blockerIssue: cashIssue,
          blockedAtSimMs: params.simEpochMs,
          blockedSnapshotKey: currentBudgetSnapshot,
        };
        continue;
      }

      nextMoney = chargeRes.nextMoneyUsd;
      nextLedger = chargeRes.nextLedger;
      effectiveChargedEventKey = cashEventKey;
      if (
        chargeRes.applied &&
        (task.costCategory === 'marketing' || task.costCategory === 'content')
      ) {
        productMarketingSpendByProductId[product.productId] = roundUsd(
          (productMarketingSpendByProductId[product.productId] ?? 0) + cashSpendNow
        );
      }
    }

    // Record PAYG prepaid API usage as a non-wallet memo entry so AI operating cost is auditable
    // per product & agent WITHOUT double-charging wallet cash (which was already paid at credit top-up).
    if (isPaygRoute && aiCostUsd > 0) {
      const memoRes = recordCanonicalFinancialEvent({
        moneyUsd: nextMoney,
        ledger: nextLedger,
        eventKey: `ops_ai_memo_${routeRes.record?.requestId ?? reqId}`,
        timestampSimMs: params.simEpochMs,
        dayKey: effectiveDayKey,
        type: 'expense',
        category: 'ai_api_usage',
        amountUsd: aiCostUsd,
        descriptionEn: `[AI Prepaid Usage • ${product.title}] ${task.titleEn} (${getModelDisplayName(routedModelId)})`,
        descriptionVi: `[Tiêu thụ API trả trước • ${product.title}] ${task.titleVi} (${getModelDisplayName(routedModelId)})`,
        productId: product.productId,
        campaignId: task.campaignId ?? undefined,
        agentId: task.role,
        operationsTaskId: task.taskId,
        accountId: routedAcctId ?? team.accountId,
        source: 'agent_auto',
        accountingClass: 'memo_prepaid_usage',
      });
      nextLedger = memoRes.nextLedger;
    }

    if (routeRes.decision.fallbackTriggered && routedAcct && routedAcct.id !== team.accountId) {
      const fromName =
        nextAiCore.accounts[routeRes.decision.fallbackFromAccountId ?? team.accountId]
          ?.displayName ?? team.accountId;
      const why = formatRoutingRejectionReason(routeRes.decision.fallbackReason, locale);
      notifications.push({
        tone: 'info',
        title:
          isVietnameseLocale(locale)
            ? `Router đã chuyển tài khoản: ${product.title}`
            : `Router Switched Account: ${product.title}`,
        detail:
          isVietnameseLocale(locale)
            ? `Chuyển sang ${routedAcct.displayName} vì ${fromName} ${why}.`
            : `Switched to ${routedAcct.displayName} because ${fromName} ${why}.`,
      });
    }
    const updatedTeam: ProductOperationsTeam = {
      ...team,
      providerId: routedAcct ? routedAcct.providerId : team.providerId,
      accountId: routedAcct ? routedAcct.id : team.accountId,
      subscriptionInstanceId:
        routedAcct?.subscriptionInstanceId ?? team.subscriptionInstanceId,
      modelId: routedModelId,
      useRouterPolicy: routerActive ? true : team.useRouterPolicy,
      spentTodayUsd: roundUsd(team.spentTodayUsd + totalTrackedOpsUsd),
      spentThisMonthUsd: roundUsd(team.spentThisMonthUsd + totalTrackedOpsUsd),
      aiSpentThisMonthUsd: roundUsd(team.aiSpentThisMonthUsd + aiCostUsd),
      marketingSpentThisMonthUsd:
        task.costCategory === 'marketing' || task.costCategory === 'content'
          ? roundUsd(team.marketingSpentThisMonthUsd + cashSpendNow)
          : team.marketingSpentThisMonthUsd,
      tokensUsedTotal: team.tokensUsedTotal + tokensUsed,
    };
    teamMap.set(team.operationsTeamId, updatedTeam);

    const sched = scheduleActivity(nextClock, {
      type: 'ops_task',
      lane: 'background',
      title: `[Ops • ${product.title}] ${task.titleEn}`,
      durationSimMinutes: task.durationSimMinutes,
      payload: {
        opsTaskId: task.taskId,
        operationsTeamId: team.operationsTeamId,
        productId: product.productId,
        role: task.role,
      },
    });
    if (sched.ok) {
      nextClock = sched.clock;
    }

    if (task.campaignId) {
      campaignsCopy = campaignsCopy.map((c) =>
        c.campaignId === task.campaignId
          ? {
              ...c,
              status: 'running',
              spentUsd: roundUsd((c.spentUsd ?? 0) + cashSpendNow),
              pauseReasonCode: undefined,
              pauseIssue: undefined,
              pausedAtSimMs: undefined,
            }
          : c
      );
    }

    tasksCopy[i] = {
      ...task,
      status: 'running',
      startedAt: params.simEpochMs,
      blockerReason: undefined,
      blockerIssue: undefined,
      blockedAtSimMs: undefined,
      blockedSnapshotKey: undefined,
      chargedEventKey: effectiveChargedEventKey,
      resourceUsage: {
        tokensUsed,
        aiCostUsd: Math.round(aiCostUsd * 1_000_000) / 1_000_000,
        moneySpentUsd: cashSpendNow,
        requestId: routeRes.record?.requestId ?? reqId,
        accountId: routeRes.decision.selectedAccountId ?? team.accountId,
        modelId: routeRes.decision.selectedModelId ?? team.modelId,
      },
    };
    dispatchedTaskIds.push(task.taskId);
  }

  return {
    opsState: {
      ...nextOps,
      teams: nextOps.teams.map((t) => teamMap.get(t.operationsTeamId) ?? t),
      tasks: tasksCopy,
      campaigns: campaignsCopy,
    },
    aiCore: nextAiCore,
    clock: nextClock,
    moneyUsd: nextMoney,
    financialLedger: nextLedger,
    productMarketingSpendByProductId,
    dispatchedTaskIds,
    notifications,
  };
}

/**
 * Applies immediate automated marketing spend deltas to ProductBusinessMetrics so
 * dailyMarketingSpent, lifetimeMarketingCost, and dailyNetProfit stay 100% synced
 * with the canonical Financial Ledger at the moment cash leaves the company wallet.
 */
export function applyProductMarketingSpendDeltas(
  products: ProductRecord[],
  spendByProductId: Record<string, number>
): ProductRecord[] {
  const keys = Object.keys(spendByProductId);
  if (keys.length === 0) return products;
  return products.map((prod) => {
    const delta = roundUsd(spendByProductId[prod.productId] ?? 0);
    if (delta <= 0 || !prod.businessMetrics) return prod;
    const bm = prod.businessMetrics;
    const nextDailyMkt = roundUsd((bm.dailyMarketingSpent ?? 0) + delta);
    const nextLifetimeMkt = roundUsd((bm.lifetimeMarketingCost ?? 0) + delta);
    const nextNetLifetime = roundUsd(
      (bm.lifetimeRevenue ?? 0) -
        (bm.lifetimeOperatingCost ?? 0) -
        nextLifetimeMkt -
        (bm.developmentAiCost ?? 0)
    );
    return {
      ...prod,
      businessMetrics: {
        ...bm,
        dailyMarketingSpent: nextDailyMkt,
        lifetimeMarketingCost: nextLifetimeMkt,
        dailyNetProfit: roundUsd((bm.dailyNetProfit ?? 0) - delta),
        netLifetimeProfit: nextNetLifetime,
      },
    };
  });
}

export function completeOperationalTask(params: {
  opsState: ProductOperationsState;
  products: ProductRecord[];
  aiCore: AiCoreState;
  clock: GameClockState;
  moneyUsd: number;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  opsTaskId: string;
  simEpochMs: number;
  quotaNowMs: number;
  locale: Locale;
  financialLedger?: FinancialLedgerState;
  dayKey?: string;
}): {
  opsState: ProductOperationsState;
  products: ProductRecord[];
  aiCore: AiCoreState;
  clock: GameClockState;
  moneyUsd: number;
  financialLedger: FinancialLedgerState;
  notifications: Array<{ tone: 'info' | 'warning' | 'success'; title: string; detail: string }>;
} {
  const { opsTaskId, simEpochMs, locale } = params;
  const fallbackLedger = normalizeFinancialLedger(params.financialLedger, params.moneyUsd);
  const taskIdx = params.opsState.tasks.findIndex((t) => t.taskId === opsTaskId);
  if (taskIdx === -1) {
    return {
      opsState: params.opsState,
      products: params.products,
      aiCore: params.aiCore,
      clock: params.clock,
      moneyUsd: params.moneyUsd,
      financialLedger: fallbackLedger,
      notifications: [],
    };
  }

  const task = params.opsState.tasks[taskIdx];
  const product = params.products.find((p) => p.productId === task.productId);
  const team = params.opsState.teams.find((t) => t.operationsTeamId === task.operationsTeamId);
  if (!product || !team) {
    return {
      opsState: params.opsState,
      products: params.products,
      aiCore: params.aiCore,
      clock: params.clock,
      moneyUsd: params.moneyUsd,
      financialLedger: fallbackLedger,
      notifications: [],
    };
  }

  let nextProd = { ...product };
  const bm = nextProd.businessMetrics;
  let nextCampaigns = [...params.opsState.campaigns];
  const extraReports: OperationalReport[] = [];
  let seq = params.opsState.nextSeq;
  const skillMktBoost = 1 + (params.skills.business?.level ?? 1) * 0.04;
  const qualFactor = Math.max(0.55, Math.min(1.4, (nextProd.qualityScore - 50) / 38));

  let outputSummaryEn = `Completed ${task.titleEn}`;
  let outputSummaryVi = `Hoàn tất ${task.titleVi}`;
  const outputs: string[] = [];

  if (task.taskType === 'analytics_audit') {
    const revSum = summarizeProductReviews(nextProd.reviews, nextProd.experienceDimensions);
    outputSummaryEn = `Audited funnel: ${bm?.activeUsers ?? 0} active users, conv ${Math.round((bm?.conversionRate ?? 0) * 1000) / 10}%, rating ${revSum.rawAverageRating ?? 'N/A'}.`;
    outputSummaryVi = `Kiểm toán phễu: ${bm?.activeUsers ?? 0} người dùng, CĐ ${Math.round((bm?.conversionRate ?? 0) * 1000) / 10}%, đánh giá ${revSum.rawAverageRating ?? 'Chưa có'}.`;
    outputs.push(`report://analytics/${task.taskId}`);
  } else if (task.taskType === 'seo_keyword_research' && bm) {
    const awGain = 3.2;
    const organicVisitors = Math.round(14 * skillMktBoost * qualFactor);
    nextProd = {
      ...nextProd,
      activeUsers: (nextProd.activeUsers ?? 0) + Math.round(organicVisitors * 0.35),
      businessMetrics: {
        ...bm,
        awarenessScore: Math.min(100, Math.round((bm.awarenessScore + awGain) * 10) / 10),
        dailyVisitors: bm.dailyVisitors + organicVisitors,
        activeUsers: bm.activeUsers + Math.round(organicVisitors * 0.35),
      },
    };
    outputs.push(`seo://keywords/${nextProd.productId}`);
    outputSummaryEn = `Identified 12 target keywords; lifted organic awareness +${awGain} & +${organicVisitors} visitors.`;
    outputSummaryVi = `Tìm ra 12 từ khóa trọng tâm; tăng nhận diện SEO +${awGain} & +${organicVisitors} lượt truy cập.`;
  } else if (task.taskType === 'community_research') {
    outputs.push(`community://shortlist/${task.taskId}`);
    outputSummaryEn = 'Shortlisted 4 relevant target communities and verified non-promotional posting guidelines.';
    outputSummaryVi = 'Chọn lọc 4 cộng đồng đúng tệp khách hàng và kiểm tra quy định đăng bài hữu ích.';
  } else if (task.taskType === 'content_production' && bm) {
    const awGain = 4.5;
    const contentVisitors = Math.round(22 * skillMktBoost * qualFactor);
    nextProd = {
      ...nextProd,
      activeUsers: (nextProd.activeUsers ?? 0) + Math.round(contentVisitors * 0.32),
      businessMetrics: {
        ...bm,
        awarenessScore: Math.min(100, Math.round((bm.awarenessScore + awGain) * 10) / 10),
        dailyVisitors: bm.dailyVisitors + contentVisitors,
        activeUsers: bm.activeUsers + Math.round(contentVisitors * 0.32),
        // Avoid double-counting: newly dispatched tasks record marketing spend immediately via chargedEventKey
        lifetimeMarketingCost: task.chargedEventKey
          ? bm.lifetimeMarketingCost
          : Math.round((bm.lifetimeMarketingCost + task.moneyCostUsd) * 100) / 100,
      },
    };
    outputs.push(`content://article-and-infographic/${task.taskId}`);
    outputSummaryEn = `Produced feature article & infographic brief (+${contentVisitors} content visitors).`;
    outputSummaryVi = `Hoàn thành bài viết tính năng & infographic (+${contentVisitors} khách đọc nội dung).`;
  } else if (
    (task.taskType === 'marketing_plan_exec' ||
      task.taskType === 'social_distribution' ||
      task.taskType === 'community_publish') &&
    bm
  ) {
    const baseVis =
      task.taskType === 'marketing_plan_exec'
        ? 44
        : task.taskType === 'social_distribution'
        ? 34
        : 26;
    const visitors = Math.max(8, Math.round(baseVis * skillMktBoost * qualFactor));
    const conversions = Math.max(1, Math.round(visitors * (0.18 + Math.min(0.15, nextProd.qualityScore / 600))));
    const impressions = Math.round(visitors * 5.2);
    const clicks = Math.round(visitors * 1.45);
    const awGain = task.taskType === 'community_publish' ? 5.5 : 4.8;
    const acqSource =
      task.taskType === 'community_publish'
        ? 'community'
        : task.taskType === 'social_distribution'
        ? 'social'
        : 'content';

    nextProd = {
      ...nextProd,
      activeUsers: (nextProd.activeUsers ?? 0) + conversions,
      businessMetrics: {
        ...bm,
        awarenessScore: Math.min(100, Math.round((bm.awarenessScore + awGain) * 10) / 10),
        dailyVisitors: bm.dailyVisitors + visitors,
        activeUsers: bm.activeUsers + conversions,
        leads: bm.leads + Math.round(conversions * 0.6),
        qualifiedLeads: bm.qualifiedLeads + Math.round(conversions * 0.25),
        // Avoid double-counting: newly dispatched tasks record marketing spend immediately via chargedEventKey
        lifetimeMarketingCost: task.chargedEventKey
          ? bm.lifetimeMarketingCost
          : Math.round((bm.lifetimeMarketingCost + task.moneyCostUsd) * 100) / 100,
      },
    };

    nextProd = applyUserCohortReviewsToProduct({
      product: nextProd,
      cohortSize: Math.max(8, conversions),
      acquisitionSource: acqSource,
      simEpochMs,
      seed: Math.round(simEpochMs / 1000) + seq,
      locale,
      maxToGenerate: 2,
    });

    if (task.campaignId) {
      const estRevenueAttrib = conversions * Math.max(2, bm.pricingUsd || 6) * 0.35;
      const spend = Math.max(1, task.moneyCostUsd);
      nextCampaigns = nextCampaigns.map((c) =>
        c.campaignId === task.campaignId
          ? {
              ...c,
              status: 'completed',
              endTime: simEpochMs,
              performanceMetrics: {
                impressions,
                clicks,
                visitors,
                conversions,
                roiPct: Math.round(((estRevenueAttrib - spend) / spend) * 100),
              },
            }
          : c
      );
    }
    outputs.push(`campaign://${task.campaignId ?? task.taskId}`);
    outputSummaryEn = `Campaign completed: ${impressions} imp → ${visitors} visitors → +${conversions} active users.`;
    outputSummaryVi = `Chiến dịch hoàn tất: ${impressions} hiển thị → ${visitors} truy cập → +${conversions} người dùng.`;
  } else if (task.taskType === 'reliability_monitor' && bm) {
    const newRel = Math.min(5, Math.round(((nextProd.experienceDimensions?.reliability ?? 3.8) + 0.05) * 100) / 100);
    nextProd = {
      ...nextProd,
      experienceDimensions: { ...nextProd.experienceDimensions, reliability: newRel },
      businessMetrics: {
        ...bm,
        retentionRate: Math.min(0.96, Math.round((bm.retentionRate + 0.01) * 100) / 100),
      },
    };
    outputs.push(`monitoring://health/${nextProd.version}`);
    outputSummaryEn = `Verified ${nextProd.version} uptime & latency stability.`;
    outputSummaryVi = `Đã kiểm tra độ ổn định và độ trễ trên bản ${nextProd.version}.`;
  } else if (task.taskType === 'ops_cycle_report') {
    const cycleTasks = params.opsState.tasks.filter((t) => t.cycleId === task.cycleId);
    const cycleTokens = cycleTasks.reduce((s, t) => s + t.resourceUsage.tokensUsed, 0) + task.resourceUsage.tokensUsed;
    const revSummary = summarizeProductReviews(nextProd.reviews, nextProd.experienceDimensions);
    const report: OperationalReport = {
      reportId: `ops_rep_${seq++}`,
      productId: nextProd.productId,
      operationsTeamId: team.operationsTeamId,
      reportingPeriod: `Cycle ${task.cycleId}`,
      findingsEn: [
        `Active users: ${nextProd.businessMetrics?.activeUsers ?? 0} (${nextProd.businessMetrics?.payingCustomers ?? 0} paying)`,
        `Public user rating: ${revSummary.rawAverageRating !== null ? `${revSummary.rawAverageRating}/5 (${revSummary.totalReviewCount} reviews)` : 'Not enough reviews yet'}`,
      ],
      findingsVi: [
        `Người dùng hoạt động: ${nextProd.businessMetrics?.activeUsers ?? 0} (${nextProd.businessMetrics?.payingCustomers ?? 0} trả phí)`,
        `Đánh giá người dùng: ${revSummary.rawAverageRating !== null ? `${revSummary.rawAverageRating}/5 (${revSummary.totalReviewCount} đánh giá)` : 'Chưa đủ đánh giá'}`,
      ],
      completedActions: cycleTasks.filter((t) => t.status === 'completed').map((t) => t.titleEn),
      recommendationsEn:
        revSummary.recurringComplaints.length > 0
          ? [`Address complaint "${revSummary.recurringComplaints[0].titleEn}" via targeted Upgrade.`]
          : ['Maintain current acquisition cadence and review Business Simulator pricing quarterly.'],
      recommendationsVi:
        revSummary.recurringComplaints.length > 0
          ? [`Khắc phục phàn nàn "${revSummary.recurringComplaints[0].titleVi}" bằng Dự án Nâng cấp.`]
          : ['Tiếp tục nhịp thu hút hiện tại và đánh giá lại giá trên Bộ Mô phỏng Kinh doanh.'],
      tokenUsage: cycleTokens,
      financialSummary: {
        dailyRevenueUsd: nextProd.businessMetrics?.dailyRevenue ?? 0,
        monthlyOpSpendUsd: team.spentThisMonthUsd,
        lifetimeRevenueUsd: nextProd.businessMetrics?.lifetimeRevenue ?? 0,
        activeUsers: nextProd.businessMetrics?.activeUsers ?? 0,
        payingUsers: nextProd.businessMetrics?.payingCustomers ?? 0,
        publicRating: nextProd.publicUserRating,
      },
      createdAt: simEpochMs,
    };
    extraReports.push(report);
    outputs.push(`report://${report.reportId}`);
    outputSummaryEn = `Operational report ${report.reportId} published (${cycleTokens} tokens across cycle).`;
    outputSummaryVi = `Đã xuất báo cáo vận hành ${report.reportId} (${cycleTokens} tokens cả chu kỳ).`;
  }

  const nextTasks = params.opsState.tasks.map((t, idx) =>
    idx === taskIdx
      ? {
          ...t,
          status: 'completed' as const,
          completedAt: simEpochMs,
          outputReferences: outputs,
          outputSummaryEn,
          outputSummaryVi,
        }
      : t
  );

  const nextProducts = params.products.map((p) =>
    p.productId === nextProd.productId ? nextProd : p
  );

  const updatedOps: ProductOperationsState = {
    ...params.opsState,
    tasks: nextTasks,
    campaigns: nextCampaigns,
    reports: [...extraReports, ...params.opsState.reports].slice(0, 40),
    nextSeq: seq,
  };

  // Immediately dispatch any downstream dependent tasks unlocked by this completion!
  const dispatched = dispatchReadyOperationalTasks({
    opsState: updatedOps,
    products: nextProducts,
    aiCore: params.aiCore,
    clock: params.clock,
    moneyUsd: params.moneyUsd,
    simEpochMs,
    quotaNowMs: params.quotaNowMs,
    locale,
    financialLedger: fallbackLedger,
    dayKey: params.dayKey,
  });

  const syncedProducts = applyProductMarketingSpendDeltas(
    nextProducts,
    dispatched.productMarketingSpendByProductId
  );

  return {
    opsState: dispatched.opsState,
    products: syncedProducts,
    aiCore: dispatched.aiCore,
    clock: dispatched.clock,
    moneyUsd: dispatched.moneyUsd,
    financialLedger: dispatched.financialLedger,
    notifications: [
      ...(extraReports.length > 0
        ? [
            {
              tone: 'info' as const,
              title: isVietnameseLocale(locale) ? `Báo cáo Vận hành: ${nextProd.title}` : `Ops Report Ready: ${nextProd.title}`,
              detail: isVietnameseLocale(locale) ? outputSummaryVi : outputSummaryEn,
            },
          ]
        : []),
      ...dispatched.notifications,
    ],
  };
}
