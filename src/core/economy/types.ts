export type DifficultyId = 'easy' | 'normal' | 'hard';

export type RegionTier =
  | 'local_area'
  | 'town'
  | 'district'
  | 'city'
  | 'province'
  | 'national'
  | 'international';

export type MarketResearchDepth = 'quick' | 'standard' | 'deep';

export type HardModeActionKey =
  | 'advanced_scope'
  | 'advanced_design'
  | 'advanced_implementation'
  | 'advanced_qa_security'
  | 'deep_research_interpretation';

export interface DifficultyProfile {
  id: DifficultyId;
  nameEn: string;
  nameVi: string;
  summaryEn: string;
  summaryVi: string;
  startingCashUsd: number;
  livingCostMult: number;
  jobIncomeMult: number;
  operatingCostMult: number;
  researchCostMult: number;
  researchDurationMult: number;
  taxJurisdictionId: string;
  taxBracketThresholdMult: number;
  taxDeductionMult: number;
  marketAccessibilityMult: number;
  activeDemandMult: number;
  conversionMult: number;
  priceSensitivityMult: number;
  qualityExpectationOffset: number;
  competitorStrengthMult: number;
  churnSensitivityMult: number;
  minResearchDepth: MarketResearchDepth;
  hardAcademyGating: boolean;
  loanEligibilityBonus: number;
  interestRiskSpreadBps: number;
}

export interface IndustryDefinition {
  id: string;
  nameEn: string;
  nameVi: string;
  buyerUnitEn: string;
  buyerUnitVi: string;
  purchaseUnitEn: string;
  purchaseUnitVi: string;
  defaultSegments: string[];
  baseWillingnessToPayUsd: number;
  baseQualityExpectation: number;
  regulatorySensitivity: number;
  securitySensitivity: number;
  mappedProjectCategories: string[];
}

export interface RegionDefinition {
  id: string;
  tier: RegionTier;
  nameEn: string;
  nameVi: string;
  populationScale: number;
  purchasingPowerMult: number;
  researchCostMult: number;
  regulatoryStrictness: number;
  requiredWorldStageIndex: number;
}

export interface CustomerSegmentDefinition {
  id: string;
  nameEn: string;
  nameVi: string;
  buyerUnitEn: string;
  buyerUnitVi: string;
  priceSensitivity: number; // 0.3..1.6
  retentionBase: number; // 0.4..0.97
  willingnessToPayMult: number;
  qualityExpectationOffset: number;
  typicalPurchaseCycleDays: number;
}

export interface MarketQuarterlySnapshot {
  quarterIndex: number;
  day: number;
  eligibleBuyers: number;
  addressableCapacityQuarterlyUsd: number;
  actualMarketSpendingQuarterlyUsd: number;
  marketAdoptionRate: number;
  playerRevenueUsd: number;
  competitorRevenueUsd: number;
  supplierShareSumPct: number;
  reconciled: boolean;
  growthDriversEn: string[];
}

export interface MarketReconciliationDiagnostic {
  id: string;
  day: number;
  marketId: string;
  segmentId: string;
  category:
    | 'share_exceeds_100'
    | 'negative_value'
    | 'conservation_mismatch'
    | 'nan_detected'
    | 'capacity_violation';
  message: string;
  values: Record<string, number>;
}

export interface EconomyMigrationMeta {
  version: number;
  migratedAtDay: number;
  repairedMarketIds: string[];
  unreconstructableNotes: string[];
}

export interface MarketCellState {
  marketId: string; // `${industryId}::${regionId}::${segmentId}`
  industryId: string;
  regionId: string;
  segmentId: string;
  buyerUnit: string;
  purchaseUnit: string;
  totalPotentialCustomers: number;
  minCapacityBound: number;
  maxCapacityBound: number;
  addressableCustomers: number;
  activeDemandIndex: number; // 0.1..2.0
  playerCustomersByProductId: Record<string, number>;
  competitorCustomersById: Record<string, number>;
  unservedCustomers: number;
  churnedPool: number;
  exitedCustomers: number;
  saturationRatio: number; // 0..1
  growthTrend: number; // daily fractional growth rate, e.g. 0.0005
  willingnessToPayUsd: number;
  priceSensitivity: number;
  qualityExpectation: number; // 0..100
  regulatoryComplianceFloor: number; // 0..100
  developmentInvestmentUsd: number;
  lastUpdatedDay: number;
  spendingCategory?: string;
  buyerUnitKind?: 'individual_buyer' | 'business_organization' | 'paid_seat' | 'player' | 'subscription' | 'transaction';
  addressableSpendingCapacityAnnualUsd?: number;
  actualMarketSpendingAnnualUsd?: number;
  customerTransferLog?: Array<{
    key: string;
    day: number;
    productId: string;
    acquiredFromUnserved: number;
    switchedFromCompetitorsById: Record<string, number>;
    acquiredFromMarketExpansion: number;
    churnedCustomers: number;
  }>;
  initialTotalPotentialCustomers?: number;
  growthAccumulator?: number;
  marketAdoptionRate?: number;
  lastQuarterlyProcessedQuarter?: number;
  quarterlySnapshots?: MarketQuarterlySnapshot[];
}

export type CompetitorArchetype =
  | 'market_leader'
  | 'low_cost'
  | 'premium_specialist'
  | 'innovative_startup'
  | 'enterprise_focused'
  | 'regional_specialist';

export interface CompetitorCompanyState {
  id: string;
  name: string;
  archetype: CompetitorArchetype;
  targetMarketIds: string[];
  productQuality: number; // 0..100
  pricingUsd: number;
  customerBaseByMarketId: Record<string, number>;
  marketingSpendDailyUsd: number;
  reputation: number; // 0..100
  financialCapability: number; // 0..100
  techCapability: number; // 0..100
  adoptedModelIds: string[];
}

export interface TamSamSomBreakdown {
  tam: number;
  sam: number;
  som: number;
}

export type MarketPricingModel =
  | 'per_seat_subscription'
  | 'per_business_subscription'
  | 'individual_subscription'
  | 'usage_based'
  | 'per_project'
  | 'one_time_purchase'
  | 'hybrid_subscription_usage';

export interface DataSourceCitation {
  id: string;
  name: string;
  organization: string;
  url: string;
  publicationYear: number;
  dataYear: number;
  accessDate: string;
  geography: string;
  metric: string;
  unit: string;
  methodology: string;
  dataType: 'official_statistics' | 'industry_report' | 'documented_proxy';
  confidence: 'high' | 'medium' | 'low';
}

export interface CustomerCohortFinancialBreakdown {
  cohortId: string;
  labelEn: string;
  labelVi: string;
  staffRange: string;
  buyerOrganizations: number;
  individualBuyers: number;
  eligibleUsers: number;
  avgPaidSeatsPerOrg: number;
  expectedPaidSeats: number;
  purchasingUnitEn: string;
  purchasingUnitVi: string;
  avgAnnualSpendPerBuyerUsd: number;
  annualMarketSpendingUsd: number;
  activeIntentBuyerCount: number;
  shareOfSpendingPct: number;
  isSelectedSegment: boolean;
}

export interface MarketFinancialOpportunity {
  totalAnnualMarketSpendingUsd: number;
  serviceableAnnualSpendingUsd: number;
  addressableAnnualSpendingCapacityUsd?: number;
  lowAnnualSpendingUsd?: number;
  baseAnnualSpendingUsd?: number;
  highAnnualSpendingUsd?: number;
  isSyntheticProxyBenchmark?: boolean;
  obtainableAnnualRevenueUsd: number;
  threeYearObtainableRevenueUsd: number;
  activeDemandAnnualSpendingUsd: number;
  activeIntentBuyerCount: number;
  activeIntentBuyerUnitEn: string;
  activeIntentBuyerUnitVi: string;
  avgAnnualSpendPerBuyerUsd: number;
  annualGrowthRatePct: number;
  industryEconomicOutputUsd: number | null;
  assumptionsEn: string;
  assumptionsVi: string;
  deduplicationNoteEn: string;
  deduplicationNoteVi: string;
}

export interface MarketGrowthProjectionPoint {
  year: number;
  labelEn: string;
  labelVi: string;
  projectedAnnualSpendingUsd: number;
  projectedServiceableUsd: number;
}

export interface CompetitorMarketShareSummary {
  competitorId: string;
  name: string;
  archetype: CompetitorArchetype;
  customers: number;
  customerShare: number;
  revenueShare: number;
  pricingUsd: number;
  productQuality: number;
  estimatedAnnualRevenueUsd?: number;
}

export type CategoryResearchMetricKind =
  | 'digitalization'
  | 'platform_adoption'
  | 'game_genre_players'
  | 'workstation_os'
  | 'automation_readiness'
  | 'channel_reach'
  | 'content_demand'
  | 'research_adoption'
  | 'data_maturity'
  | 'digital_conversion';

export interface ResearchMetricBreakdownItem {
  labelEn: string;
  labelVi: string;
  value: number;
  unit: string;
  sharePct?: number;
}

export interface ResearchSegmentDistributionItem {
  segmentId: string;
  labelEn: string;
  labelVi: string;
  customers: number;
  opportunityScore: number;
}

export interface MarketTaxonomySelection {
  domainId?: string;
  verticalId?: string;
  nicheId?: string;
  secondaryTagId?: string;
  activityId?: string;
  platformId?: string;
  formatId?: string;
  monetizationId?: string;
  audienceId?: string;
}

export interface GameComplexityFactors {
  visualDimension: '2d' | '2_5d' | '3d';
  artScope: 'minimal' | 'stylized' | 'realistic';
  worldScale: 'small' | 'medium' | 'large' | 'open_world';
  systemsDepth: 'simple' | 'moderate' | 'deep';
  aiBehavior: 'basic' | 'tactical' | 'emergent';
  networking: 'offline' | 'coop' | 'realtime_mp' | 'mmo';
  liveOps: boolean;
  proceduralGen: boolean;
  ugcSupport: boolean;
  crossPlatform: boolean;
  antiCheat: boolean;
  localizationScope: 'single' | 'bilingual' | 'global_15';
}

export interface GameComplexityAssessment {
  score: number;
  tier: 'prototype' | 'low' | 'moderate' | 'high' | 'very_high';
  labelEn: string;
  labelVi: string;
  estimatedDevWeeks: number;
  estimatedDevCostUsd: number;
  recommendedTeamSize: number;
  qaLoadMultiplier: number;
  infraMonthlyUsd: number;
  qualityBarRequired: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'extreme';
  factors: GameComplexityFactors;
}

export interface MarketResearchSectionCitations {
  financial?: string[];
  cohorts?: string[];
  competition?: string[];
  taxonomy?: string[];
}

export interface MarketGrowthSeriesPoint {
  year: number;
  kind: 'historical' | 'current' | 'forecast';
  annualSpendingUsd: number;
  serviceableUsd: number;
}

export interface MarketScorecardItem {
  id: string;
  labelEn: string;
  labelVi: string;
  score: number; // 0..100
  tone: 'emerald' | 'cyan' | 'violet' | 'amber' | 'coral';
  basisEn: string;
  basisVi: string;
}

export interface MarketResearchReport {
  id: string;
  productCategoryId?: string;
  industryId: string;
  regionId: string;
  segmentId: string;
  marketId: string;
  depth: MarketResearchDepth;
  status: 'in_progress' | 'completed' | 'cancelled' | 'failed';
  startedAtSimMs: number;
  completedAtSimMs: number | null;
  costUsd: number;
  durationSimMinutes: number;
  confirmedProductName?: string | null;
  tam: number;
  sam: number;
  estimatedSom: number;
  tamAnnualValueUsd?: number;
  samAnnualValueUsd?: number;
  somAnnualValueUsd?: number;
  totalPotentialCustomers?: number;
  addressableCustomers?: number;
  activePotentialBuyers?: number;
  unservedCustomers?: number;
  activeDemandIndex: number;
  /** Explicit normalized Demand Index score (0..100). Never presented as market share. */
  demandIndex?: number;
  buyerUnitEn?: string;
  buyerUnitVi?: string;
  purchaseUnitEn?: string;
  purchaseUnitVi?: string;
  categoryMetricKind?: CategoryResearchMetricKind;
  categoryMetricTitleEn?: string;
  categoryMetricTitleVi?: string;
  categoryMetricBreakdown?: ResearchMetricBreakdownItem[];
  segmentDistribution?: ResearchSegmentDistributionItem[];
  competitiveIntensity?: 'low' | 'moderate' | 'high' | 'saturated';
  estimatedAcquisitionDifficulty?: 'low' | 'moderate' | 'high';
  uncertaintyMarginPct?: number;
  /** Pre-launch estimated market attractiveness score (0..100). NOT actual PMF! */
  estimatedOpportunityScore?: number;
  reportVersion?: number;
  growthTrend: number;
  competitorSummary: CompetitorMarketShareSummary[];
  pricingRangeUsd: { min: number; median: number; max: number };
  requirementsEn: string[];
  requirementsVi: string[];
  barriersEn: string[];
  barriersVi: string[];
  risksEn: string[];
  risksVi: string[];
  confidencePct: number;
  economicEventVersion: number;
  stale: boolean;
  staleReasonEn?: string;
  staleReasonVi?: string;
  estimatedPmfScore: number; // Legacy field kept for backward compatibility (NEVER replaces post-launch actual PMF)
  proposedPriceUsd?: number;
  linkedProjectId?: string;
  datasetVersion?: string;
  referenceYear?: number;
  pricingModel?: MarketPricingModel;
  pricingUnitEn?: string;
  pricingUnitVi?: string;
  industryEconomicOutputUsd?: number | null;
  financialOpportunity?: MarketFinancialOpportunity;
  cohortBreakdowns?: CustomerCohortFinancialBreakdown[];
  growthProjection?: MarketGrowthProjectionPoint[];
  dataSources?: DataSourceCitation[];
  legacyUnverifiedUnits?: boolean;
  taxonomySelection?: MarketTaxonomySelection;
  taxonomyPathEn?: string;
  taxonomyPathVi?: string;
  gameComplexity?: GameComplexityAssessment;
  sectionCitations?: MarketResearchSectionCitations;
  needsReclassification?: boolean;
  taxonomyScopedKey?: string;
  failureReasonEn?: string;
  failureReasonVi?: string;
  validatedAtSimMs?: number | null;
  growthSeries?: MarketGrowthSeriesPoint[];
  scorecard?: MarketScorecardItem[];
  fourLayerEconomics?: import('./marketUnits').MarketFourLayerEconomics;
  sanityDiagnostics?: import('./marketUnits').MarketSanityCheckResult;
}

export type NewsCategory =
  | 'ai_tech'
  | 'provider_industry'
  | 'real_estate'
  | 'business'
  | 'economy'
  | 'regulation'
  | 'security'
  | 'banking'
  | 'customer_trends'
  | 'market_competition'
  | 'politics'
  | 'geopolitics'
  | 'conflict'
  | 'humanitarian'
  | 'food_agriculture'
  | 'energy_resources'
  | 'climate_environment'
  | 'science_research'
  | 'labor_employment'
  | 'public_health'
  | 'infrastructure_transport';

export type TopLevelNewsCategoryId =
  | 'politics_governance'
  | 'geopolitics_relations'
  | 'war_conflict'
  | 'humanitarian_refugees'
  | 'food_agriculture'
  | 'economy_business'
  | 'finance_banking'
  | 'technology_ai'
  | 'science_research'
  | 'energy_resources'
  | 'climate_environment'
  | 'labor_employment'
  | 'public_health'
  | 'cybersecurity'
  | 'regulation_law'
  | 'infrastructure_transport';

export type NewsArticleFormat =
  | 'breaking_report'
  | 'economic_briefing'
  | 'industry_analysis'
  | 'policy_announcement'
  | 'corporate_announcement'
  | 'humanitarian_update'
  | 'market_outlook'
  | 'research_report'
  | 'incident_summary'
  | 'recovery_report';

export interface PendingFollowUpEvent {
  id: string;
  archetypeId: string;
  triggerDay: number;
  parentEventId: string;
}

export interface FinancialHistoryPoint {
  id: string; // `fin_d${day}`
  day: number;
  dayKey: string;
  cashBalanceUsd: number;
  taxReserveUsd: number;
  outstandingDebtUsd: number;
  taxAccruedUsd: number;
  interestPaidUsd: number;
}

export type NewsEffectMode =
  | 'immediate'
  | 'temporary'
  | 'gradual'
  | 'decaying'
  | 'permanent';

export type NewsSeverity = 'minor' | 'moderate' | 'major';

export type NewsPriority = 'breaking' | 'regular' | 'minor';

export interface NewsEffectSpec {
  targetType:
    | 'market_demand'
    | 'market_capacity'
    | 'quality_expectation'
    | 'regulatory_floor'
    | 'competitor_strength'
    | 'ai_model_release'
    | 'ai_price_multiplier'
    | 'bank_base_rate_bps'
    | 'bank_liquidity_mult';
  mode: NewsEffectMode;
  durationDays?: number;
  deltaValue: number;
  targetIds?: string[]; // industryIds, marketIds, modelIds, bankIds, or providerIds
  payload?: Record<string, string | number | boolean>;
}

export interface NewsEventTemplate {
  id: string;
  category: NewsCategory;
  severity: NewsSeverity;
  headlineEn: string;
  headlineVi: string;
  summaryEn: string;
  summaryVi: string;
  sourceName: string;
  triggerType: 'scheduled' | 'conditional' | 'state_triggered' | 'chained' | 'random';
  scheduledDay?: number;
  minDay?: number;
  maxDay?: number;
  probabilityPerDay?: number;
  prerequisiteEventId?: string;
  delayAfterPrerequisiteDays?: number;
  affectedIndustryIds: string[];
  affectedRegionIds: string[];
  affectedSegmentIds: string[];
  effects: NewsEffectSpec[];
  marksReportsStale?: boolean;
}

export interface PublishedNewsEvent {
  id: string;
  templateId: string;
  category: NewsCategory;
  topCategoryId?: TopLevelNewsCategoryId;
  subcategoryEn?: string;
  subcategoryVi?: string;
  articleFormat?: NewsArticleFormat;
  bodyEn?: string;
  bodyVi?: string;
  relatedOrganizations?: string[];
  durationDays?: number | null;
  followUpTemplateId?: string;
  severity: NewsSeverity;
  publishedDay: number;
  publishedAtSimMs: number;
  headlineEn: string;
  headlineVi: string;
  summaryEn: string;
  summaryVi: string;
  sourceName: string;
  affectedIndustryIds: string[];
  affectedMarketIds: string[];
  affectedRegionIds: string[];
  affectedSegmentIds: string[];
  impactTags: string[];
  /** Snapshot of exact configured simulation effects when published */
  effects?: NewsEffectSpec[];
  expiresAtDay: number | null;
  relatedEventId?: string;
}

export interface ActiveNewsEffect {
  id: string;
  eventId: string;
  templateId: string;
  effect: NewsEffectSpec;
  startedDay: number;
  expiresAtDay: number | null;
  appliedFraction: number;
  reversed: boolean;
  /** Snapshot of exact numeric deltas applied per target ID for clean reversal */
  appliedDeltas: Record<string, number>;
}

export interface NewsEngineState {
  worldSeed: number;
  nextEventSeq: number;
  publishedEvents: PublishedNewsEvent[];
  triggeredTemplateIds: string[];
  activeEffects: ActiveNewsEffect[];
  economicEventVersion: number;
  readEventIds?: string[];
  dismissedNotificationIds?: string[];
  lastViewedNewsCenterAtSimMs?: number | null;
  lastEventDay?: number;
  lastMajorEventDay?: number;
  nextEligibleEventDay?: number;
  templateLastTriggeredDay?: Record<string, number>;
  domainLastTriggeredDay?: Record<string, number>;
  lastModelReleaseDay?: number;
  providerLastModelReleaseDay?: Record<string, number>;
  pendingFollowUps?: PendingFollowUpEvent[];
  totalGeneratedCount?: number;
}

export type WorldTimelineCategory =
  | 'market_milestone'
  | 'competitor_event'
  | 'ai_model_release'
  | 'banking_rate'
  | 'policy_tax'
  | 'macro_world_event';

export interface WorldTimelineEntry {
  id: string;
  day: number;
  category: WorldTimelineCategory;
  domain: string;
  severity: NewsSeverity;
  titleEn: string;
  titleVi: string;
  summaryEn: string;
  summaryVi: string;
  affectedIds: string[];
  impactTags: string[];
}

export type TaxPeriodType = 'monthly' | 'quarterly' | 'annual';

export interface TaxBracket {
  upToUsd: number | null; // null = unbounded top bracket
  rate: number; // 0..0.9
}

export interface TaxJurisdictionConfig {
  id: string;
  nameEn: string;
  nameVi: string;
  periodType: TaxPeriodType;
  brackets: TaxBracket[];
  deductibleCategories: string[];
  interestDeductible: boolean;
  lossCarryforwardEnabled: boolean;
  latePenaltyRatePerMonth: number;
  complianceFeePerPeriodUsd: number;
}

export interface TaxBracketLine {
  fromUsd: number;
  toUsd: number | null;
  taxableAmountUsd: number;
  rate: number;
  taxUsd: number;
}

export interface TaxPeriodRecord {
  periodIndex: number;
  startDay: number;
  endDay: number;
  recognizedRevenueUsd: number;
  deductibleExpensesUsd: number;
  lossCarryforwardAppliedUsd: number;
  taxableProfitUsd: number;
  bracketLines: TaxBracketLine[];
  totalTaxUsd: number;
  complianceFeeUsd: number;
  reservedUsedUsd: number;
  cashPaidUsd: number;
  outstandingUsd: number;
  penaltiesUsd: number;
  settledAtDay: number;
}

export interface TaxSystemState {
  jurisdictionId: string;
  autoReserveEnabled: boolean;
  taxReserveUsd: number;
  accruedTaxableRevenueUsd: number;
  accruedDeductibleExpensesUsd: number;
  lossCarryforwardUsd: number;
  estimatedTaxLiabilityUsd: number;
  outstandingTaxPayableUsd: number;
  accruedPenaltiesUsd: number;
  currentPeriodIndex: number;
  nextSettlementDay: number;
  lastSettledPeriodIndex: number;
  processedLedgerTxIds: string[];
  history: TaxPeriodRecord[];
}

export type BankTierId =
  | 'town_bank'
  | 'district_bank'
  | 'city_bank'
  | 'provincial_bank'
  | 'national_bank';

export type LoanProductType = 'standard_business' | 'asset_backed';
export type InterestRateType = 'fixed' | 'floating';

export interface BankInstitutionState {
  id: BankTierId;
  nameEn: string;
  nameVi: string;
  tierOrder: number; // 1..5
  lendingCapitalUsd: number;
  availablePoolUsd: number;
  standardPackagesUsd: number[];
  maxStandardLoanUsd: number;
  maxAssetBackedLoanUsd: number;
  baseSpreadBps: number;
  maxLtvRatio: number; // e.g. 0.55..0.75
  requiredWorldStageIndex: number;
  requiredReputation: number;
  minCreditScore: number;
  riskTolerance: number; // 0..1
  financialCondition: 'strong' | 'stable' | 'tight';
}

export interface CollateralAssetRecord {
  assetId: string; // e.g. `product:${productId}`
  assetType: 'software_product' | 'subscription_stream';
  productId: string;
  productTitle: string;
  appraisedValueUsd: number;
  status: 'available' | 'pledged' | 'foreclosed';
  pledgedToLoanId: string | null;
  pledgedToBankId: BankTierId | null;
  lastAppraisedDay: number;
}

export interface LoanPaymentRecord {
  installmentNumber: number;
  dueDay: number;
  paidDay: number | null;
  principalUsd: number;
  interestUsd: number;
  lateFeeUsd: number;
  status: 'paid' | 'missed' | 'defaulted';
}

export interface LoanContract {
  id: string;
  bankId: BankTierId;
  productType: LoanProductType;
  rateType: InterestRateType;
  principalUsd: number;
  remainingPrincipalUsd: number;
  annualInterestRate: number; // decimal e.g. 0.085
  bankSpreadBps: number;
  borrowerRiskPremiumBps: number;
  termMonths: number;
  monthlyInstallmentUsd: number;
  startDay: number;
  nextDueDay: number;
  nextRateResetDay: number | null;
  lastInterestAccruedDay: number;
  accruedInterestUsd: number;
  lateFeesUsd: number;
  missedPaymentsCount: number;
  consecutiveMissedPayments: number;
  graceDays: number;
  defaultAfterMissedPayments: number;
  collateralAssetIds: string[];
  status: 'active' | 'repaid' | 'defaulted';
  earlyRepaymentPenaltyRate: number;
  payments: LoanPaymentRecord[];
}

export interface CreditHistoryRecord {
  id: string;
  day: number;
  eventType:
    | 'loan_originated'
    | 'payment_on_time'
    | 'payment_missed'
    | 'loan_repaid'
    | 'loan_defaulted'
    | 'collateral_released'
    | 'collateral_foreclosed'
    | 'tax_arrears';
  deltaScore: number;
  loanId?: string;
  noteEn: string;
  noteVi: string;
}

export interface BankingSystemState {
  marketBaseRateAnnual: number; // e.g. 0.055 (5.5%)
  banks: Record<BankTierId, BankInstitutionState>;
  loans: LoanContract[];
  collateralRegistry: Record<string, CollateralAssetRecord>;
  creditScore: number; // 300..850
  creditHistory: CreditHistoryRecord[];
  lastProcessedLoanDay: number;
  nextLoanSeq: number;
}

export interface CompanyValuationSnapshot {
  computedAtDay: number;
  cashUsd: number;
  productAssetsValueUsd: number;
  recurringRevenueAnnualUsd: number;
  totalDebtUsd: number;
  taxLiabilitiesUsd: number;
  enterpriseValueUsd: number;
  equityValueUsd: number;
}

export interface OwnershipEquityRecord {
  holderId: string;
  holderName: string;
  holderType: 'founder' | 'angel' | 'vc' | 'strategic';
  ownershipPct: number; // 0..100
  investedCapitalUsd: number;
  acquiredAtDay: number;
}

export interface AcquirableAssetIdentity {
  assetId: string;
  ownerCompanyId: string;
  assetType: 'software_product' | 'competitor_company';
  estimatedValueUsd: number;
  pledged: boolean;
}

export interface MarketShareHistoryPoint {
  id: string; // deterministic dedupe key: `${marketId}::d${day}`
  day: number;
  dayKey: string;
  marketId: string;
  periodDays: number;
  relevantMarketSpendingUsd: number;
  playerRevenueByProductId: Record<string, number>;
  competitorRevenueById: Record<string, number>;
  unservedMarketSpendingUsd: number;
  playerSharePctByProductId: Record<string, number>;
  competitorSharePctById: Record<string, number>;
  totalPotentialCustomers: number;
  sourceKind: 'simulated' | 'benchmark_baseline';
}

export interface WorldEconomyState {
  schemaVersion: number;
  difficulty: DifficultyId;
  lastProcessedDay: number;
  objective3CompletedAtSimMs: number | null;
  markets: Record<string, MarketCellState>;
  competitors: Record<string, CompetitorCompanyState>;
  researchReports: MarketResearchReport[];
  marketShareHistory?: MarketShareHistoryPoint[];
  financialHistory?: FinancialHistoryPoint[];
  worldTimeline?: WorldTimelineEntry[];
  migrationMeta?: EconomyMigrationMeta;
  reconciliationDiagnostics?: MarketReconciliationDiagnostic[];
  news: NewsEngineState;
  tax: TaxSystemState;
  banking: BankingSystemState;
  ownership: OwnershipEquityRecord[];
  latestValuation?: CompanyValuationSnapshot;
  aiPriceMultiplier: number;
  nextReportSeq: number;
}
