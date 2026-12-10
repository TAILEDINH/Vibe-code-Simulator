import { BALANCE } from '../../config/balance';
import { MarketingCampaignDef, SkillId, SkillState } from '../../types/game';
import type { StudioIdeaCategory } from '../projects/ideaCatalog';

export type ProductMonetizationModel =
  | 'none'
  | 'advertising'
  | 'subscription'
  | 'one_time'
  | 'freemium'
  | 'saas'
  | 'b2b_service';

export interface ProductBusinessStrategyPatch {
  monetizationModel: ProductMonetizationModel;
  pricingUsd: number;
  pricingTiersCount?: number;
  freeFeatureRatio?: number;
  trialDays?: number;
  targetMonthlyMarketingBudgetUsd?: number;
  refundRatePct?: number;
  customMonthlyOtherOpexUsd?: number;
}

export interface ProductDailyFinancialPoint {
  day: number;
  visitors: number;
  payingCustomers: number;
  revenue: number;
  operatingCost: number;
  netProfit: number;
}

export interface ProductBusinessMetrics {
  monetizationModel: ProductMonetizationModel;
  pricingUsd: number;
  awarenessScore: number; // 0..100
  dailyVisitors: number;
  activeUsers: number;
  payingCustomers: number;
  leads: number;
  qualifiedLeads: number;
  conversionRate: number; // 0..1
  retentionRate: number; // 0..1
  churnRate: number; // 0..1
  dailyRevenue: number;
  dailyHostingCost: number;
  dailyInfraCost: number;
  dailyMaintenanceCost: number;
  dailyMarketingSpent: number;
  dailyNetProfit: number;
  developmentAiCost: number;
  lifetimeRevenue: number;
  lifetimeOperatingCost: number;
  lifetimeMarketingCost: number;
  netLifetimeProfit: number;
  breakEvenPct: number; // 0..100+
  daysLive: number;
  dailyHistory: ProductDailyFinancialPoint[];
  pricingTiersCount?: number;
  freeFeatureRatio?: number;
  trialDays?: number;
  targetMonthlyMarketingBudgetUsd?: number;
  refundRatePct?: number;
  customMonthlyOtherOpexUsd?: number;
}

/**
 * Returns realistic monetization models eligible for a specific product category.
 */
export function getEligibleMonetizationModelsForCategory(
  category: StudioIdeaCategory
): ProductMonetizationModel[] {
  if (category === 'website' || category === 'content_system') {
    return ['advertising', 'freemium', 'subscription', 'one_time', 'none'];
  }
  if (
    category === 'automation_tool' ||
    category === 'data_analysis' ||
    category === 'research_product'
  ) {
    return ['saas', 'subscription', 'freemium', 'b2b_service', 'one_time', 'none'];
  }
  if (category === 'mobile_app' || category === 'game') {
    return ['freemium', 'subscription', 'one_time', 'advertising', 'none'];
  }
  if (category === 'marketing_campaign') {
    return ['b2b_service', 'one_time', 'subscription', 'none'];
  }
  return ['subscription', 'one_time', 'freemium', 'advertising', 'none'];
}

export function getDefaultMonetizationForCategory(
  category: StudioIdeaCategory,
  explicit?: ProductMonetizationModel
): { model: ProductMonetizationModel; pricingUsd: number } {
  const eco = BALANCE.businessEconomy;
  const model: ProductMonetizationModel =
    explicit ??
    (category === 'website' || category === 'content_system'
      ? 'advertising'
      : category === 'automation_tool' ||
        category === 'data_analysis' ||
        category === 'research_product'
      ? 'saas'
      : category === 'mobile_app' || category === 'game'
      ? 'subscription'
      : category === 'marketing_campaign'
      ? 'b2b_service'
      : 'one_time');

  const pricingUsd =
    model === 'subscription' || model === 'freemium'
      ? eco.defaultSubPriceMonthlyUsd
      : model === 'saas'
      ? eco.defaultSaasArpuMonthlyUsd
      : model === 'one_time'
      ? eco.defaultOneTimePriceUsd
      : model === 'b2b_service'
      ? eco.defaultB2bContractUsd
      : 0;

  return { model, pricingUsd };
}

export function createInitialBusinessMetrics(params: {
  category: StudioIdeaCategory;
  monetizationModel?: ProductMonetizationModel;
  pricingUsd?: number;
  qualityScore: number;
  knownIssuesCount: number;
  developmentAiCost: number;
}): ProductBusinessMetrics {
  const def = getDefaultMonetizationForCategory(
    params.category,
    params.monetizationModel
  );
  const pricingUsd =
    typeof params.pricingUsd === 'number' && params.pricingUsd >= 0
      ? params.pricingUsd
      : def.pricingUsd;

  const bugPenalty = Math.min(0.28, params.knownIssuesCount * 0.08);
  const baseRetention = Math.max(
    0.45,
    Math.min(0.95, 0.56 + (params.qualityScore / 100) * 0.36 - bugPenalty)
  );

  // Zero immediate traffic, customers, or daily revenue on Day 0 launch
  return {
    monetizationModel: def.model,
    pricingUsd,
    awarenessScore: 0,
    dailyVisitors: 0,
    activeUsers: 0,
    payingCustomers: 0,
    leads: 0,
    qualifiedLeads: 0,
    conversionRate: 0,
    retentionRate: Math.round(baseRetention * 100) / 100,
    churnRate: Math.round((1 - baseRetention) * 100) / 100,
    dailyRevenue: 0,
    dailyHostingCost: 0,
    dailyInfraCost: 0,
    dailyMaintenanceCost: 0,
    dailyMarketingSpent: 0,
    dailyNetProfit: 0,
    developmentAiCost: Math.max(0, Math.round(params.developmentAiCost * 100) / 100),
    lifetimeRevenue: 0,
    lifetimeOperatingCost: 0,
    lifetimeMarketingCost: 0,
    netLifetimeProfit: Math.round(-params.developmentAiCost * 100) / 100,
    breakEvenPct: 0,
    daysLive: 0,
    dailyHistory: [],
  };
}

function deterministicFloat(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Applies probabilistic marketing investment to a delivered Studio Product.
 * Marketing boosts awareness, visitors, and B2B leads probabilistically,
 * with steep diminishing returns if product quality is poor or unfixed defects remain.
 */
export function applyMarketingCampaignToProduct(params: {
  metrics: ProductBusinessMetrics;
  campaign: MarketingCampaignDef;
  qualityScore: number;
  knownIssuesCount: number;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  seed: number;
  aiAssisted?: boolean;
}): {
  nextMetrics: ProductBusinessMetrics;
  visitorsAdded: number;
  awarenessGain: number;
  leadsAdded: number;
  outcomeRating: 'breakout' | 'solid' | 'sluggish';
} {
  const m = params.metrics;
  const roll = deterministicFloat(params.seed + m.daysLive * 13 + m.awarenessScore);
  const luckMult = 0.65 + roll * 0.75; // 0.65x..1.40x probabilistic market response
  const skillBonus =
    1 + params.skills.business.level * 0.01 + params.skills.product.level * 0.006;
  const repBonus = 1 + Math.min(0.45, params.reputation * 0.015);
  const qualityGate =
    params.qualityScore >= 85
      ? 1.15
      : params.qualityScore >= 72
      ? 0.9
      : 0.45;
  const aiBoost = params.aiAssisted ? 1.2 : 1.0;

  const rawVisitors = Math.round(
    (params.campaign.baseReachMin +
      (params.campaign.baseReachMax - params.campaign.baseReachMin) * roll) *
      luckMult *
      skillBonus *
      repBonus *
      qualityGate *
      aiBoost *
      BALANCE.marketingEfficiency
  );
  const visitorsAdded = Math.max(4, rawVisitors);
  const awarenessGain = Math.min(
    28,
    Math.max(2, Math.round((visitorsAdded / 18) * qualityGate))
  );
  const leadsAdded =
    m.monetizationModel === 'b2b_service' || m.monetizationModel === 'saas'
      ? Math.max(1, Math.round(visitorsAdded * 0.06 * qualityGate))
      : 0;
  const qualifiedAdded = Math.floor(leadsAdded * (params.qualityScore >= 78 ? 0.45 : 0.2));

  const nextRetention = Math.max(
    0.4,
    Math.min(
      0.96,
      Math.round((m.retentionRate + params.campaign.retentionModifier) * 100) / 100
    )
  );

  // Visitors convert into initial active trial/free users gradually; revenue settles per day
  const activated = Math.max(
    1,
    Math.round(visitorsAdded * (0.28 + (params.qualityScore / 100) * 0.25))
  );

  const outcomeRating: 'breakout' | 'solid' | 'sluggish' =
    luckMult > 1.18 && qualityGate >= 0.9
      ? 'breakout'
      : luckMult >= 0.85 && qualityGate >= 0.8
      ? 'solid'
      : 'sluggish';

  return {
    visitorsAdded,
    awarenessGain,
    leadsAdded,
    outcomeRating,
    nextMetrics: {
      ...m,
      awarenessScore: Math.min(100, m.awarenessScore + awarenessGain),
      dailyVisitors: m.dailyVisitors + visitorsAdded,
      activeUsers: m.activeUsers + activated,
      leads: m.leads + leadsAdded,
      qualifiedLeads: m.qualifiedLeads + qualifiedAdded,
      retentionRate: nextRetention,
      churnRate: Math.round((1 - nextRetention) * 100) / 100,
      dailyMarketingSpent:
        Math.round((m.dailyMarketingSpent + params.campaign.moneyCost) * 100) / 100,
      lifetimeMarketingCost:
        Math.round((m.lifetimeMarketingCost + params.campaign.moneyCost) * 100) / 100,
    },
  };
}

/**
 * Simulates one full in-game day for a delivered ProductRecord across its funnel,
 * monetization model, churn/retention, and hosting/infrastructure/support costs.
 */
export function simulateProductBusinessDay(params: {
  metrics: ProductBusinessMetrics;
  qualityScore: number;
  knownIssuesCount: number;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  ownedAutoscaler?: boolean;
  seed?: number;
  publicUserRating?: number | null;
  reviewCount?: number;
}): {
  nextMetrics: ProductBusinessMetrics;
  dailyRevenue: number;
  dailyOperatingCost: number;
  dailyNetProfit: number;
} {
  const m = params.metrics;
  const eco = BALANCE.businessEconomy;
  const nextDaysLive = m.daysLive + 1;

  // User satisfaction & public reviews strongly affect organic growth, retention, and conversion
  const hasMeaningfulReviews =
    typeof params.publicUserRating === 'number' && (params.reviewCount ?? 0) >= 2;
  const userRatingDelta = hasMeaningfulReviews
    ? (params.publicUserRating! - 3.5) * 0.045
    : 0;
  const userConversionMult = hasMeaningfulReviews
    ? Math.max(0.45, Math.min(1.45, 0.7 + (params.publicUserRating! - 2.5) * 0.3))
    : 1.0;

  // Awareness cools gradually unless reinforced by marketing or strong organic word-of-mouth
  const wordOfMouthBonus =
    hasMeaningfulReviews && params.publicUserRating! >= 4.0 && m.activeUsers >= 15
      ? 2.2
      : m.activeUsers >= 30 && params.qualityScore >= 82
      ? 1.5
      : 0;
  const nextAwareness = Math.max(
    0,
    Math.min(
      100,
      Math.round((m.awarenessScore * eco.awarenessDailyDecay + wordOfMouthBonus) * 10) / 10
    )
  );

  // Quality, known issues, AND customer satisfaction drive genuine retention & referrals
  const defectDrag = Math.min(0.32, params.knownIssuesCount * 0.09);
  const dailyRetainFactor = Math.max(
    0.72,
    Math.min(
      0.985,
      0.84 + (params.qualityScore - 60) * 0.0032 - defectDrag * 0.35 + userRatingDelta
    )
  );
  const retainedActive = Math.floor(m.activeUsers * dailyRetainFactor);

  const organicRatingGate = hasMeaningfulReviews ? params.publicUserRating! >= 3.4 : true;
  const organicFromQuality =
    m.activeUsers > 0 && params.qualityScore >= 78 && params.knownIssuesCount === 0 && organicRatingGate
      ? Math.round(
          m.activeUsers * eco.organicDiscoveryRate * (0.6 + nextAwareness / 120) * userConversionMult
        )
      : 0;
  const awarenessTraffic =
    nextAwareness > 2
      ? Math.round(nextAwareness * (0.45 + params.reputation * 0.04))
      : 0;
  const dayRoll = deterministicFloat((params.seed ?? 1) + nextDaysLive * 19);
  const dailyVisitors = Math.max(0, Math.round((awarenessTraffic + organicFromQuality * 2) * (0.8 + dayRoll * 0.4)));
  const activatedOrganic = Math.round(dailyVisitors * (params.qualityScore >= 75 ? 0.22 : 0.1));
  const nextActiveUsers = Math.max(0, retainedActive + activatedOrganic);

  const qualityConversionFactor =
    (params.qualityScore >= 86 ? 1.25 : params.qualityScore >= 74 ? 0.85 : 0.3) *
    userConversionMult;
  const businessSkillMult = 1 + params.skills.business.level * 0.008;

  let dailyRevenue = 0;
  let nextPayingCustomers = m.payingCustomers;
  let conversionRate = 0;

  if (m.monetizationModel === 'none') {
    dailyRevenue = 0;
    nextPayingCustomers = 0;
    conversionRate = 0;
  } else if (m.monetizationModel === 'advertising') {
    const impressions =
      nextActiveUsers * eco.adPagesPerUser * eco.adFillRate * (params.qualityScore >= 70 ? 1 : 0.65);
    dailyRevenue = (impressions / 1_000) * eco.adEcpmUsd * businessSkillMult;
    conversionRate = eco.adFillRate;
  } else if (
    m.monetizationModel === 'subscription' ||
    m.monetizationModel === 'saas' ||
    m.monetizationModel === 'freemium'
  ) {
    const baseRate =
      m.monetizationModel === 'saas'
        ? 0.038
        : m.monetizationModel === 'freemium'
        ? 0.019 * (1 + (1 - Math.min(0.8, Math.max(0.1, m.freeFeatureRatio ?? 0.45))) * 0.4)
        : 0.025;
    const tierBoost = 1 + Math.max(0, (m.pricingTiersCount ?? 1) - 1) * 0.08;
    conversionRate = Math.min(0.14, baseRate * qualityConversionFactor * businessSkillMult);
    const retainedPaid = Math.floor(
      m.payingCustomers * Math.max(0.86, dailyRetainFactor)
    );
    const expectedPaid =
      (dailyVisitors + nextActiveUsers * (m.monetizationModel === 'freemium' ? 0.28 : 0.22)) *
      conversionRate;
    const newPaid =
      Math.floor(expectedPaid) +
      (dayRoll < expectedPaid - Math.floor(expectedPaid) ? 1 : 0);
    nextPayingCustomers = Math.max(0, retainedPaid + newPaid);
    const arpuDay = (Math.max(1, m.pricingUsd) / 30) * tierBoost * businessSkillMult;
    dailyRevenue = nextPayingCustomers * arpuDay;
  } else if (m.monetizationModel === 'one_time') {
    conversionRate = Math.min(0.12, 0.022 * qualityConversionFactor * businessSkillMult);
    const buyers = Math.floor(dailyVisitors * conversionRate);
    const refundFrac = Math.min(0.25, Math.max(0, (m.refundRatePct ?? 2) / 100));
    nextPayingCustomers = m.payingCustomers + buyers;
    dailyRevenue = buyers * Math.max(1, m.pricingUsd) * (1 - refundFrac);
  } else if (m.monetizationModel === 'b2b_service') {
    conversionRate = Math.min(0.25, 0.07 * qualityConversionFactor * businessSkillMult);
    const closedDeals = m.qualifiedLeads > 0 && dayRoll > 0.68 ? 1 : 0;
    dailyRevenue = closedDeals * Math.max(50, m.pricingUsd);
    nextPayingCustomers = m.payingCustomers + closedDeals;
  }

  dailyRevenue = Math.round(dailyRevenue * 100) / 100;

  // Infrastructure & maintenance expenses apply whenever a product is actively hosted & live
  const scalerMult = params.ownedAutoscaler ? 0.78 : 1.0;
  const trafficScale = nextActiveUsers / 100 + dailyVisitors / 250;
  const dailyHostingCost =
    Math.round((eco.baseHostingDailyUsd + trafficScale * 0.45) * scalerMult * 100) / 100;
  const dailyInfraCost =
    m.monetizationModel === 'saas' ||
    m.monetizationModel === 'subscription' ||
    m.monetizationModel === 'freemium' ||
    nextActiveUsers > 40
      ? Math.round((eco.baseDbDailyUsd + eco.domainAmortizedDailyUsd + trafficScale * 0.35) * scalerMult * 100) / 100
      : Math.round(eco.domainAmortizedDailyUsd * 100) / 100;
  const dailyOtherOpex =
    typeof m.customMonthlyOtherOpexUsd === 'number' && m.customMonthlyOtherOpexUsd > 0
      ? m.customMonthlyOtherOpexUsd / 30
      : 0;
  const dailyMaintenanceCost =
    Math.round(
      ((params.knownIssuesCount * 0.55 + Math.max(0, (80 - params.qualityScore) * 0.03)) +
        (nextActiveUsers / 100) * eco.supportDailyPer100UsersUsd +
        dailyOtherOpex) *
        scalerMult *
        100
    ) / 100;

  const dailyOperatingCost =
    Math.round((dailyHostingCost + dailyInfraCost + dailyMaintenanceCost) * 100) / 100;
  const dailyNetProfit =
    Math.round((dailyRevenue - dailyOperatingCost) * 100) / 100;

  const lifetimeRevenue = Math.round((m.lifetimeRevenue + dailyRevenue) * 100) / 100;
  const lifetimeOperatingCost =
    Math.round((m.lifetimeOperatingCost + dailyOperatingCost) * 100) / 100;
  const totalOutlay =
    m.developmentAiCost + lifetimeOperatingCost + m.lifetimeMarketingCost;
  const netLifetimeProfit = Math.round((lifetimeRevenue - totalOutlay) * 100) / 100;
  const breakEvenPct =
    totalOutlay > 0 ? Math.round((lifetimeRevenue / totalOutlay) * 1000) / 10 : 100;

  const historyPoint: ProductDailyFinancialPoint = {
    day: nextDaysLive,
    visitors: dailyVisitors,
    payingCustomers: nextPayingCustomers,
    revenue: dailyRevenue,
    operatingCost: dailyOperatingCost,
    netProfit: dailyNetProfit,
  };

  return {
    dailyRevenue,
    dailyOperatingCost,
    dailyNetProfit,
    nextMetrics: {
      ...m,
      awarenessScore: nextAwareness,
      dailyVisitors,
      activeUsers: nextActiveUsers,
      payingCustomers: nextPayingCustomers,
      leads: Math.max(0, m.leads - (m.monetizationModel === 'b2b_service' && dailyRevenue > 0 ? 1 : 0)),
      qualifiedLeads: Math.max(
        0,
        m.qualifiedLeads - (m.monetizationModel === 'b2b_service' && dailyRevenue > 0 ? 1 : 0)
      ),
      conversionRate: Math.round(conversionRate * 10_000) / 10_000,
      retentionRate: Math.round(dailyRetainFactor * 100) / 100,
      churnRate: Math.round((1 - dailyRetainFactor) * 100) / 100,
      dailyRevenue,
      dailyHostingCost,
      dailyInfraCost,
      dailyMaintenanceCost,
      dailyMarketingSpent: 0,
      dailyNetProfit,
      lifetimeRevenue,
      lifetimeOperatingCost,
      netLifetimeProfit,
      breakEvenPct,
      daysLive: nextDaysLive,
      dailyHistory: [...m.dailyHistory.slice(-29), historyPoint],
    },
  };
}
