import type { DifficultyId, WorldEconomyState } from '../core/economy/types';
import type { PlayerAcademyState } from '../core/academy/types';
import type { AgentFactoryState } from '../core/agents/delegationEngine';
import type { AiCoreState } from '../core/ai/types';
import type { GameClockState } from '../core/clock/gameClock';
import type { VirtualOfficeState } from '../core/office/officeTypes';
import type { AiFactoryHierarchyState } from '../core/office/factoryHierarchy';
import type { ProductOperationsState } from '../core/operations/productOperations';
import type { CompanyChatState } from '../core/chat/chatTypes';
import type { ProductRecord } from '../core/products/productRegistry';
import type { StudioProject } from '../core/projects/projectOrchestrator';
import { Locale } from '../i18n/types';

export type SkillId = 'design' | 'technical' | 'product' | 'business' | 'ai';

export type QualityMetricId =
  | 'visualDesign'
  | 'userExperience'
  | 'functionality'
  | 'stability'
  | 'performance'
  | 'marketFit';

export type AgentRole = 'researcher' | 'designer' | 'builder' | 'qa';

export type AgentId =
  | 'sparky_basic'
  | 'nova_advanced'
  | 'muse_design'
  | 'sentinel_qa';

export type AIPlanId = 'none' | 'starter' | 'pro' | 'studio';

export type ApproachId = 'quick_vibe' | 'structured' | 'quality_focused';

export type MvpScopeId = 'lean_mvp' | 'standard_v1' | 'ambitious_v1';

export type ProjectStage =
  | 'scope'
  | 'ui_ux'
  | 'development'
  | 'testing_debug'
  | 'deployment';

export type ProductCategory =
  | 'website'
  | 'saas'
  | 'productivity'
  | 'mobile_app'
  | 'browser_game'
  | 'digital_product';

export type JobCategory = 'part_time' | 'online_gig' | 'freelance';

export type DistributionChannelId =
  | 'personal_site'
  | 'community_hub'
  | 'web_game_portal'
  | 'mobile_store';

export type UpgradeId =
  | 'dual_monitors'
  | 'learning_corner'
  | 'qa_sandbox'
  | 'prompt_playbook'
  | 'cloud_autoscaler'
  | 'micro_studio'
  | 'ergonomic_workstation'
  | 'fiber_gateway'
  | 'design_system_suite'
  | 'ci_cd_pipeline'
  | 'analytics_telemetry'
  | 'dedicated_qa_lab'
  | 'local_inference_rack'
  | 'multi_region_mesh'
  | 'ai_safety_eval_lab'
  | 'autonomous_compute_cluster';

export type WorldStageId =
  | 'stage_0_rented_room'
  | 'stage_1_improved_workspace'
  | 'stage_2_small_shared_office'
  | 'stage_3_startup_studio'
  | 'stage_4_multi_department_office'
  | 'stage_5_ai_ops_facility'
  | 'stage_6_multi_floor_center'
  | 'stage_7_ai_factory_campus';

export type ActiveSpaceMode = 'physical' | 'virtual';

export type VirtualStudioStageId =
  | 'virtual_stage_0_command_pod'
  | 'virtual_stage_1_specialized_pods'
  | 'virtual_stage_2_shared_virtual_office'
  | 'virtual_stage_3_departmental_hq';

export type StudioTier =
  | 'struggling_indie'
  | 'freelance_dev'
  | 'indie_maker'
  | 'micro_studio';

export type WindowId =
  | 'work'
  | 'development'
  | 'academy'
  | 'products'
  | 'ai_agents'
  | 'studio';
export type DevView = 'project' | 'ideas' | 'studio_ideas' | 'studio_projects';
export type SimSpeed = 0 | 0.25 | 0.5 | 1 | 2 | 4;

export interface SkillState {
  level: number; // 1+, uncapped progressive scale
  xp: number;
  totalXpFromProjects: number;
  totalXpFromCourses: number;
}

export type SkillXpSourceSystem =
  | 'academy'
  | 'studio_project_stage'
  | 'studio_project_delivery'
  | 'product_upgrade'
  | 'marketing'
  | 'business_strategy'
  | 'work_shift'
  | 'research'
  | 'personal_project'
  | 'ai_contract'
  | 'product_ops'
  | 'migration_recovery';

export interface SkillXpEvent {
  eventId: string;
  sourceSystem: SkillXpSourceSystem;
  sourceActivityId: string;
  projectId?: string;
  productId?: string;
  skillId: SkillId;
  xpAwarded: number;
  completionStatus: 'completed' | 'partial' | 'recovered';
  timestampSimMs: number;
  processed: true;
  labelEn: string;
  labelVi: string;
}

export interface SkillProgressionLedger {
  schemaVersion: number;
  processedEventIds: string[];
  recentEvents: SkillXpEvent[];
  dailyCategoryXp?: Record<string, number>;
  reconciledV2AtSimMs?: number;
}

export interface SkillDomainDef {
  id: SkillId;
  name: string;
  shortName: string;
  color: string;
  bgTint: string;
  subSkills: string[];
  gameplayImpact: string;
}

export interface CalendarState {
  week: number;
  dayOfWeek: number; // 1..7 (Mon..Sun)
  hoursRemaining: number;
  energy: number; // 0..100
  totalDaysElapsed: number;
  lastDailyResetDayKey?: string;
  dailyActivityCounts?: Record<string, number>;
}

export interface AIPlanDef {
  id: AIPlanId;
  name: string;
  weeklyCost: number;
  weeklyQuotaHours: number;
  quotaEfficiency: number; // 1.0 = normal, 0.85 = 15% less burn
  unlockedModels: AgentId[];
  tagline: string;
}

export interface AIAgentDef {
  id: AgentId;
  name: string;
  role: AgentRole;
  tierLabel: string;
  roleTitle: string;
  silhouetteTag: string;
  tagline: string;
  quirk: string;
  speed: number;
  outputCapability: number;
  reliability: number;
  specialization: string;
  quotaRatePerHour: number; // AI quota burned per 1h of AI-assisted work
  usageCostPerSprint: number; // marginal token/compute fee per sprint
  requiredPlan: Exclude<AIPlanId, 'none'>;
  unlockReputation: number;
  specialtyBonus: Partial<Record<QualityMetricId, number>>;
  accentColor: string;
  bestFor: string;
}

export interface DevApproachDef {
  id: ApproachId;
  name: string;
  subtitle: string;
  description: string;
  timeMult: number;
  costMult: number;
  clarityBonus: number;
  skillLeverage: number;
  defectRiskMult: number;
  metricMods: Record<QualityMetricId, number>;
  tradeoffNote: string;
}

export interface MvpScopeDef {
  id: MvpScopeId;
  name: string;
  description: string;
  uiUxHours: number;
  devHours: number;
  testHours: number;
  scopeQualityBonus: number;
  demandReachBonus: number;
  complexityPenalty: number;
}

export interface JobDef {
  id: string;
  category: JobCategory;
  locationMode?: 'home' | 'cafe' | 'delivery';
  title: string;
  description: string;
  hoursCost: number;
  energyCost: number;
  basePay: number;
  requiredSkills?: Partial<Record<SkillId, number>>;
  requiredReputation?: number;
  xpGrants: Partial<Record<SkillId, number>>;
  reputationGain: number;
}

export interface ProductIdea {
  id: string;
  title: string;
  category: ProductCategory;
  categoryLabel: string;
  tagline: string;
  targetAudience: string;
  complexity: 1 | 2 | 3;
  complexityOffset: number;
  trueMarketDemand: number; // 0-100
  competitorPressure: number; // 0-100
  monetizationPotential: number; // multiplier around 0.8-1.45
  hiddenRiskSummary: string;
  primarySkills: SkillId[];
  recommendedLevels: Partial<Record<SkillId, number>>;
  metricWeights: Record<QualityMetricId, number>;
  researchLevel: 0 | 1 | 2;
  estimatedDevHours: number;
}

export interface DevIncident {
  id: string;
  type: string;
  title: string;
  description: string;
  stageFound: ProjectStage;
  severity: 'minor' | 'major' | 'critical';
  affectedMetric: QualityMetricId;
  penalty: number;
  resolved: boolean;
  resolutionMethod?: 'manual' | 'ai' | 'hire' | 'ship_known';
  recommendedSkill: SkillId;
  manualFixHours: number;
  manualFixEnergy: number;
  aiFixHours: number;
  aiFixQuota: number;
  hireCost: number;
}

export interface DiagnosticFeedback {
  metric: QualityMetricId;
  severity: 'critical' | 'warning' | 'strength';
  message: string;
  recommendedSkill: SkillId;
}

export interface QualityReport {
  metrics: Record<QualityMetricId, number>;
  overallScore: number;
  grade: 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'F';
  requirementsClarity: number;
  feedback: DiagnosticFeedback[];
}

export interface ActivePersonalProject {
  id: string;
  idea: ProductIdea;
  stage: ProjectStage;
  scopeId: MvpScopeId;
  selectedAgentId: AgentId;
  /** Canonical Provider -> Account -> Subscription -> Model execution selection */
  selectedProviderId?: string | null;
  selectedAccountId?: string | null;
  selectedSubscriptionId?: string | null;
  selectedModelId?: string | null;
  selectedApproachId: ApproachId;
  requirementsDefined: boolean;
  promptPrepared: boolean;
  uiUxDone: boolean;
  deploymentPrepped: boolean;
  stageHoursDone: number;
  stageHoursRequired: number;
  totalHoursSpent: number;
  totalAiQuotaSpent: number;
  totalMoneySpent: number;
  incidents: DevIncident[];
  knownLimitationsCount: number;
  report: QualityReport | null;
  buildLog: string[];
}

export interface DistributionChannelDef {
  id: DistributionChannelId;
  name: string;
  description: string;
  launchCost: number;
  weeklyHostingCost: number;
  initialUsersMin: number;
  initialUsersMax: number;
  minQualityScore: number;
  minStabilityScore: number;
  bestCategories: ProductCategory[];
  discoveryBonus: number;
}

export interface MarketingCampaignDef {
  id: string;
  campaignType?:
    | 'community'
    | 'social'
    | 'outreach'
    | 'content'
    | 'ads'
    | 'creator'
    | 'seo'
    | 'email'
    | 'launch'
    | 'research'
    | 'competitor'
    | 'landing';
  acquisitionSource?:
    | 'organic'
    | 'seo'
    | 'social'
    | 'content'
    | 'ads'
    | 'outreach'
    | 'email'
    | 'community'
    | 'referral';
  title: string;
  description: string;
  hoursCost: number;
  energyCost: number;
  moneyCost: number;
  minReputation: number;
  baseReachMin: number;
  baseReachMax: number;
  retentionModifier: number; // e.g. -0.04 for noisy ads vs +0.03 for direct outreach
  recommendedFor: string;
}

export type MarketingCampaignStatus =
  | 'draft'
  | 'ready'
  | 'running'
  | 'paused'
  | 'waiting_for_resources'
  | 'completed'
  | 'failed';

export interface MarketingCampaignMetrics {
  reach: number;
  impressions: number;
  clicks: number;
  visitors: number;
  leads: number;
  qualifiedLeads: number;
  engagementRate: number;
  conversions: number;
  acquisitionCostUsd: number;
  roiPct: number;
}

export interface MarketingCampaignRecord {
  campaignId: string;
  defId: string;
  productId: string;
  campaignType: string;
  acquisitionSource:
    | 'organic'
    | 'seo'
    | 'social'
    | 'content'
    | 'ads'
    | 'outreach'
    | 'email'
    | 'community'
    | 'referral';
  title: string;
  targetAudience: string;
  campaignGoal: string;
  assignedAgentLabel: string;
  aiAssisted: boolean;
  budget: number;
  energyCost: number;
  estimatedDurationMinutes: number;
  actualDurationMinutes: number;
  startedAtSimMs: number;
  completesAtSimMs: number;
  status: MarketingCampaignStatus;
  progress: number;
  metrics: MarketingCampaignMetrics;
  outcomeRating?: 'breakout' | 'solid' | 'sluggish';
  summaryNote?: string;
}

export interface CourseDef {
  id: string;
  skillId: SkillId;
  tier: 1 | 2;
  title: string;
  learningObjective: string;
  description: string;
  requiredLevel: number;
  cost: number;
  modulesTotal: number;
  hoursPerModule: number;
  energyPerModule: number;
  practicalAssignmentLabel: string;
  xpPerModule: number;
  completionXpBonus: number;
  unlockNote: string;
}

export interface ActiveCourseProgress {
  courseId: string;
  modulesCompleted: number;
  modulesTotal: number;
  assignmentDone: boolean;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  cost: number;
  shortEffect: string;
  description: string;
  category?: 'equipment' | 'infrastructure' | 'department' | 'research';
  stageRequired?: WorldStageId;
  requiresReputation?: number;
  requiresPublished?: number;
  requiresSkills?: Partial<Record<SkillId, number>>;
}

export interface ProductUpdateLogItem {
  version: string;
  summary: string;
  day: number;
}

export interface PublishedProduct {
  id: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  version: string;
  channelId: DistributionChannelId;
  publishedDay: number;
  report: QualityReport;
  marketDemand: number;
  monetizationPotential: number;
  competitorPressure: number;
  totalUsers: number;
  activeUsers: number;
  newUsersLastDay: number;
  retentionRate: number; // 0-1
  churnRate: number; // 0-1
  rating: number; // 1.0 - 5.0
  dailyRevenue: number;
  dailyServerCost: number;
  dailyMaintenanceCost: number;
  stability: number;
  demandMultiplier: number;
  demandTrend: 'rising' | 'steady' | 'cooling';
  knownBugs: number;
  daysLive: number;
  lifetimeRevenue: number;
  lifetimeExpenses: number;
  updateHistory: ProductUpdateLogItem[];
}

export interface CompletedProjectRecord {
  id: string;
  title: string;
  category: ProductCategory;
  categoryLabel: string;
  agentId: AgentId;
  approachId: ApproachId;
  scopeId: MvpScopeId;
  channelId: DistributionChannelId;
  report: QualityReport;
  totalHoursSpent: number;
  totalAiQuotaSpent: number;
  incidentsResolved: number;
  knownLimitationsCount: number;
  completedDay: number;
}

export interface ActivityLogItem {
  id: string;
  timestamp: number;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  resolution?: string;
  actionLabel?: string;
  suggestedAction?: import('../core/errors').SuggestedResolutionAction;
  tone: 'info' | 'success' | 'warning';
}

export interface OfflineSummary {
  elapsedDaysSimulated: number;
  grossRevenue: number;
  expensesCost: number;
  netEarned: number;
}

export type FinancialTransactionCategory =
  | 'product_revenue'
  | 'subscription_cash'
  | 'work_income'
  | 'hosting_infra'
  | 'marketing'
  | 'marketing_ads'
  | 'marketing_campaign'
  | 'ai_subscription'
  | 'ai_api_usage'
  | 'ai_prepaid_credit'
  | 'product_development'
  | 'living_expenses'
  | 'office_build'
  | 'upgrade_purchase'
  | 'operational'
  | 'refund'
  | 'market_research'
  | 'market_development'
  | 'corporate_tax'
  | 'tax_reserve_transfer'
  | 'loan_disbursement'
  | 'loan_principal_repayment'
  | 'loan_interest'
  | 'loan_late_fee'
  | 'other';

export type FinancialAccountingClass = 'actual' | 'memo_prepaid_usage' | 'forecast';
export type FinancialTransactionSource = 'manual' | 'agent_auto' | 'system_billing';

export interface FinancialTransaction {
  id: string;
  timestampSimMs: number;
  dayKey: string;
  type: 'income' | 'expense';
  category: FinancialTransactionCategory;
  amountUsd: number;
  descriptionEn: string;
  descriptionVi: string;
  productId?: string;
  /** Strict idempotency key preventing double-charges on retries/ticks */
  eventKey?: string;
  campaignId?: string;
  agentId?: string;
  operationsTaskId?: string;
  accountId?: string;
  projectId?: string;
  source?: FinancialTransactionSource;
  accountingClass?: FinancialAccountingClass;
  status?: 'completed' | 'reversed' | 'historical_unreconciled';
  balanceAfterUsd?: number;
}

export interface DailyFinancialSummaryEvent {
  titleEn: string;
  titleVi: string;
  tone: 'info' | 'success' | 'warning';
}

export interface DailyFinancialSummary {
  dayKey: string;
  dayNumber: number;
  totalIncomeUsd: number;
  totalExpenseUsd: number;
  netProfitUsd: number;
  cashCollectedUsd: number;
  mrrUsd: number;
  dailyRecognizedRevenueUsd?: number;
  activeUsersTotal: number;
  openingBalanceUsd?: number;
  closingBalanceUsd?: number;
  manualMarketingSpentUsd?: number;
  automatedMarketingSpentUsd?: number;
  aiOperatingCostUsd?: number;
  aiMemoPrepaidUsageUsd?: number;
  events: DailyFinancialSummaryEvent[];
}

export interface FinancialLedgerState {
  transactions: FinancialTransaction[];
  dailySummaries: DailyFinancialSummary[];
  /** Persisted idempotency registry for canonical accounting events */
  processedEventKeys?: string[];
  /** Baseline opening cash recorded when the canonical ledger starts tracking */
  openingCashUsd?: number;
}

export interface FinancialDistressState {
  isInDistress: boolean;
  /** UTC YYYY-MM-DD calendar date when balance first dropped below 0 */
  firstNegativeDayKey: string | null;
  /** Simulated GameClock epoch ms when balance first dropped below 0 */
  firstNegativeSimMs: number | null;
  /** Consecutive in-game calendar days spent with a negative balance (1 on first day, 0 when solvent) */
  consecutiveNegativeDays: number;
  /** Most recent calendar date reconciled while in negative balance */
  lastTrackedDayKey: string | null;
  /** Calendar date of the most recent daily warning shown */
  lastWarningShownDayKey: string | null;
  /** Calendar date on which the player dismissed the daily warning (prevents reopening same day) */
  warningDismissedDayKey: string | null;
  /** True on Days 1–5 of negative balance; false starting on Day 6+ */
  workOptionAvailable: boolean;
  /** Count of distinct warning days triggered during this distress episode (capped at 5) */
  warningDaysShownCount: number;
}

export interface DemoProgressState {
  slotsConsumed: number;
  consumedProjectIds: string[];
  launchedProductIds: string[];
  demoCompleted: boolean;
  completedAtSimMs: number | null;
  endingModalDismissed: boolean;
}

export interface GameState {
  version: number;
  difficulty?: DifficultyId;
  economy?: WorldEconomyState;
  demoState?: DemoProgressState;
  locale: Locale;
  studioName: string;
  money: number;
  reputation: number;
  studioTier: StudioTier;
  worldStage?: WorldStageId;
  activeSpace?: ActiveSpaceMode;
  virtualStudioStage?: VirtualStudioStageId;
  viewingPhysicalStage?: WorldStageId | null;
  viewingVirtualStage?: VirtualStudioStageId | null;
  virtualOffice?: VirtualOfficeState;
  aiFactory?: AiFactoryHierarchyState;
  calendar: CalendarState;
  aiPlanId: AIPlanId;
  weeklyQuotaRemaining: number;
  weeklyQuotaMax: number;
  aiCore: AiCoreState;
  gameClock: GameClockState;
  agentFactory: AgentFactoryState;
  studioProjects: StudioProject[];
  productRegistry: ProductRecord[];
  marketingCampaigns?: MarketingCampaignRecord[];
  productOperations?: ProductOperationsState;
  companyChat?: CompanyChatState;
  financialLedger?: FinancialLedgerState;
  financialDistress?: FinancialDistressState;
  pendingDailySummary?: DailyFinancialSummary | null;
  academy: PlayerAcademyState;
  skills: Record<SkillId, SkillState>;
  skillLedger?: SkillProgressionLedger;
  ideas: ProductIdea[];
  activeProject: ActivePersonalProject | null;
  activeCourse: ActiveCourseProgress | null;
  publishedProducts: PublishedProduct[];
  completedProjects: CompletedProjectRecord[];
  ownedUpgrades: UpgradeId[];
  completedCourseIds: string[];
  soundEnabled: boolean;
  totalJobsCompleted: number;
  totalDaysWorked: number;
  totalPassiveEarned: number;
  lastWeeklyExpensesPaid: number;
  lastSavedAt: number;
  activityLog: ActivityLogItem[];
  nextIdCounter: number;
}
