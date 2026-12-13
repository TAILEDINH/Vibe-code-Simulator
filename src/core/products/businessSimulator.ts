import { BALANCE } from '../../config/balance';
import { SkillId, SkillState } from '../../types/game';
import {
  type ProductBusinessStrategyPatch,
  type ProductMonetizationModel,
  getDefaultMonetizationForCategory,
  getEligibleMonetizationModelsForCategory,
} from './businessEconomy';
import type { ProductRecord } from './productRegistry';

export type SimulationHorizonDays = 7 | 30 | 90 | 180 | 365;
export type SimulationUncertaintyBand = 'conservative' | 'expected' | 'optimistic';

export interface BusinessSimulationInput {
  monetizationModel: ProductMonetizationModel;
  priceUsd: number;
  pricingTiersCount: number; // 1..3
  freeFeatureRatio: number; // 0..0.8 (relevant for freemium/subscription)
  trialDays: number; // 0..30
  monthlyMarketingBudgetUsd: number;
  expectedConversionRatePct: number; // % e.g. 3.2
  expectedRetentionRatePct: number; // monthly % e.g. 82
  expectedChurnRatePct: number; // monthly % e.g. 18
  customerAcquisitionCostUsd: number;
  monthlyHostingCostUsd: number;
  monthlyInfraCostUsd: number;
  monthlyOtherOpexUsd: number;
  adEcpmUsd: number;
  adFillRatePct: number;
  refundRatePct: number;
  horizonDays: SimulationHorizonDays;
}

export interface BusinessProjectionPoint {
  day: number;
  activeUsers: number;
  payingUsers: number;
  dailyRevenue: number;
  dailyExpenses: number;
  dailyNetProfit: number;
  cumulativeCashFlow: number;
  renewals: number;
  churnedUsers: number;
}

export interface BusinessScenarioProjection {
  id: string;
  labelEn: string;
  labelVi: string;
  isProjection: true;
  input: BusinessSimulationInput;
  uncertaintyBand: SimulationUncertaintyBand;
  dailyRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  monthlyExpenses: number;
  estimatedMonthlyProfit: number;
  netProfitOverHorizon: number;
  projectedActiveUsers: number;
  projectedPayingUsers: number;
  renewalsPerMonth: number;
  churnedPerMonth: number;
  arpuMonthlyUsd: number;
  breakEvenDays: number | null;
  endingCashFlow: number;
  timeline: BusinessProjectionPoint[];
  assumptionsEn: string[];
  assumptionsVi: string[];
  ranges: {
    monthlyRevenueMin: number;
    monthlyRevenueMax: number;
    monthlyProfitMin: number;
    monthlyProfitMax: number;
    breakEvenDaysBest: number | null;
    breakEvenDaysWorst: number | null;
  };
}

export interface BusinessStrategyRecommendation {
  recommendedScenarioId: string;
  titleEn: string;
  titleVi: string;
  reasonsEn: string[];
  reasonsVi: string[];
  downsidesEn: string[];
  downsidesVi: string[];
  alternatives: Array<{
    scenarioId: string;
    labelEn: string;
    labelVi: string;
    summaryEn: string;
    summaryVi: string;
  }>;
}

export interface HistoricalBusinessActuals {
  daysLive: number;
  lifetimeRevenue: number;
  lifetimeOperatingCost: number;
  lifetimeMarketingCost: number;
  currentDailyRevenue: number;
  currentActiveUsers: number;
  currentPayingCustomers: number;
  currentMonetizationModel: ProductMonetizationModel;
  currentPricingUsd: number;
}

const REFERENCE_PRICE_BY_MODEL: Record<ProductMonetizationModel, number> = {
  none: 0,
  advertising: 0,
  freemium: 8,
  subscription: 9,
  one_time: 24,
  saas: 19,
  b2b_service: 180,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function safeNum(v: number, fallback: number, min: number, max: number): number {
  const n = Number.isFinite(v) ? v : fallback;
  return clamp(n, min, max);
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function formatSignedUsd(v: number): string {
  const r = Math.round(v);
  return r < 0 ? `-$${Math.abs(r)}` : `$${r}`;
}

function formatUsdRange(min: number, max: number): string {
  return `${formatSignedUsd(min)} → ${formatSignedUsd(max)}`;
}

/**
 * Builds grounded default simulation parameters from real observed ProductRecord state.
 */
export function buildDefaultBusinessSimInput(
  product: ProductRecord,
  skills: Record<SkillId, SkillState>,
  reputation: number
): BusinessSimulationInput {
  const eco = BALANCE.businessEconomy;
  const bm = product.businessMetrics;
  const eligible = getEligibleMonetizationModelsForCategory(product.category);
  const currentModel = bm?.monetizationModel ?? getDefaultMonetizationForCategory(product.category).model;
  const fallbackModel =
    currentModel === 'none'
      ? eligible.find((m) => m !== 'none') ?? 'subscription'
      : currentModel;

  const defaultPrice =
    bm && bm.pricingUsd > 0
      ? bm.pricingUsd
      : getDefaultMonetizationForCategory(product.category, fallbackModel).pricingUsd ||
        REFERENCE_PRICE_BY_MODEL[fallbackModel];

  const aiQuality = product.technicalQualityScore ?? product.qualityScore;
  const unresolvedCount = (product.knownIssues ?? []).filter((d) => !d.resolved).length;
  const ratingBonus =
    typeof product.publicUserRating === 'number' && (product.totalReviewCount ?? 0) >= 2
      ? (product.publicUserRating - 3.5) * 2.4
      : 0;

  const baseRetentionPct = clamp(
    Math.round(58 + (aiQuality - 60) * 0.45 - unresolvedCount * 5 + ratingBonus + (skills.business?.level ?? 1) * 0.4),
    42,
    95
  );
  const baseConversionPct =
    fallbackModel === 'saas'
      ? clamp(round2(3.6 + (aiQuality - 70) * 0.08 + ratingBonus * 0.25), 1.0, 12.0)
      : fallbackModel === 'b2b_service'
      ? clamp(round2(6.5 + reputation * 0.2 + (aiQuality - 70) * 0.1), 2.0, 18.0)
      : fallbackModel === 'freemium'
      ? clamp(round2(2.4 + (aiQuality - 70) * 0.06), 0.8, 9.0)
      : fallbackModel === 'advertising'
      ? round2(eco.adFillRate * 100)
      : clamp(round2(2.8 + (aiQuality - 70) * 0.06), 0.8, 10.0);

  const cac =
    fallbackModel === 'b2b_service'
      ? 24
      : fallbackModel === 'saas'
      ? 8.5
      : fallbackModel === 'one_time'
      ? 5.5
      : 3.8;

  const groundedMarketingBudget =
    bm?.targetMonthlyMarketingBudgetUsd !== undefined
      ? bm.targetMonthlyMarketingBudgetUsd
      : clamp(Math.round(defaultPrice * 4 + (bm?.activeUsers ?? product.activeUsers ?? 0) * 0.08), 24, 120);

  return {
    monetizationModel: fallbackModel,
    priceUsd: round2(defaultPrice),
    pricingTiersCount: bm?.pricingTiersCount ?? (fallbackModel === 'saas' || fallbackModel === 'subscription' ? 2 : 1),
    freeFeatureRatio: bm?.freeFeatureRatio ?? (fallbackModel === 'freemium' ? 0.55 : 0.25),
    trialDays: bm?.trialDays ?? (fallbackModel === 'subscription' || fallbackModel === 'saas' ? 7 : 0),
    monthlyMarketingBudgetUsd: groundedMarketingBudget,
    expectedConversionRatePct: baseConversionPct,
    expectedRetentionRatePct: baseRetentionPct,
    expectedChurnRatePct: 100 - baseRetentionPct,
    customerAcquisitionCostUsd: round2(Math.max(1.2, cac - Math.min(1.5, (skills.business?.level ?? 1) * 0.15))),
    monthlyHostingCostUsd: round2(eco.baseHostingDailyUsd * 30),
    monthlyInfraCostUsd: round2((eco.baseDbDailyUsd + eco.domainAmortizedDailyUsd) * 30),
    monthlyOtherOpexUsd: bm?.customMonthlyOtherOpexUsd ?? 8,
    adEcpmUsd: eco.adEcpmUsd,
    adFillRatePct: round2(eco.adFillRate * 100),
    refundRatePct: bm?.refundRatePct ?? (fallbackModel === 'one_time' ? 3.5 : 1.0),
    horizonDays: 30,
  };
}

/**
 * Extracts the product's CURRENT LIVE observed state (actual monetization model, live price,
 * observed conversion ratio, observed monthly marketing/operating run-rate) for quick-filling
 * the Business Strategy Simulator.
 */
export function buildCurrentLiveProductSimInput(
  product: ProductRecord,
  skills: Record<SkillId, SkillState>,
  reputation: number,
  horizonDays: SimulationHorizonDays = 30
): BusinessSimulationInput {
  const baseline = buildDefaultBusinessSimInput(product, skills, reputation);
  const bm = product.businessMetrics;
  if (!bm) {
    return { ...baseline, horizonDays };
  }

  const eligible = getEligibleMonetizationModelsForCategory(product.category);
  const liveModel = eligible.includes(bm.monetizationModel)
    ? bm.monetizationModel
    : baseline.monetizationModel;

  const livePrice =
    liveModel === 'none' || liveModel === 'advertising'
      ? 0
      : bm.pricingUsd > 0
      ? round2(bm.pricingUsd)
      : baseline.priceUsd;

  const daysLive = Math.max(1, bm.daysLive ?? 1);
  const observedMonthlyMkt =
    bm.targetMonthlyMarketingBudgetUsd !== undefined
      ? Math.max(0, Math.round(bm.targetMonthlyMarketingBudgetUsd))
      : bm.lifetimeMarketingCost > 0
      ? Math.max(0, Math.round((bm.lifetimeMarketingCost / daysLive) * 30))
      : 0;

  const activeUsers = bm.activeUsers ?? product.activeUsers ?? 0;
  const payingCustomers = bm.payingCustomers ?? 0;
  const observedConvPct =
    liveModel === 'none'
      ? 0.2
      : liveModel === 'advertising'
      ? baseline.expectedConversionRatePct
      : activeUsers >= 10 && payingCustomers > 0
      ? clamp(round2((payingCustomers / activeUsers) * 100), 0.2, 35)
      : baseline.expectedConversionRatePct;

  const baseFixedOpex = baseline.monthlyHostingCostUsd + baseline.monthlyInfraCostUsd;
  const observedMonthlyOpex =
    bm.lifetimeOperatingCost > 0
      ? Math.round((bm.lifetimeOperatingCost / daysLive) * 30)
      : Math.round(baseFixedOpex + baseline.monthlyOtherOpexUsd);
  const liveOtherOpex =
    bm.customMonthlyOtherOpexUsd !== undefined
      ? bm.customMonthlyOtherOpexUsd
      : Math.max(0, Math.round(observedMonthlyOpex - baseFixedOpex));

  return {
    ...baseline,
    monetizationModel: liveModel,
    priceUsd: livePrice,
    pricingTiersCount: bm.pricingTiersCount ?? baseline.pricingTiersCount,
    freeFeatureRatio: bm.freeFeatureRatio ?? baseline.freeFeatureRatio,
    trialDays: bm.trialDays ?? baseline.trialDays,
    monthlyMarketingBudgetUsd: observedMonthlyMkt,
    expectedConversionRatePct: observedConvPct,
    monthlyOtherOpexUsd: liveOtherOpex,
    refundRatePct: bm.refundRatePct ?? baseline.refundRatePct,
    horizonDays,
  };
}

function runSingleSimulationPass(params: {
  product: ProductRecord;
  input: BusinessSimulationInput;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  band: SimulationUncertaintyBand;
}): {
  timeline: BusinessProjectionPoint[];
  endingCashFlow: number;
  netProfitOverHorizon: number;
  breakEvenDays: number | null;
  renewalsPerMonth: number;
  churnedPerMonth: number;
  avgMonthlyRev: number;
  avgMonthlyExpenses: number;
} {
  const { product, input, skills, reputation, band } = params;
  const eco = BALANCE.businessEconomy;
  const bm = product.businessMetrics;

  const bandTrafficMult = band === 'conservative' ? 0.72 : band === 'optimistic' ? 1.28 : 1.0;
  const bandConvMult = band === 'conservative' ? 0.78 : band === 'optimistic' ? 1.22 : 1.0;
  const bandChurnMult = band === 'conservative' ? 1.18 : band === 'optimistic' ? 0.85 : 1.0;

  const aiQuality = product.technicalQualityScore ?? product.qualityScore;
  const unresolvedCount = (product.knownIssues ?? []).filter((d) => !d.resolved).length;
  const defectPenalty = clamp(1 - unresolvedCount * 0.11, 0.45, 1.0);
  const qualityMult = clamp((0.68 + (aiQuality - 60) * 0.011) * defectPenalty, 0.45, 1.38);

  const reviewBoost =
    typeof product.publicUserRating === 'number' && (product.totalReviewCount ?? 0) >= 2
      ? clamp(0.65 + (product.publicUserRating - 2.5) * 0.28, 0.45, 1.4)
      : 1.0;

  // Sanitize all user-editable inputs so NaN / negative / extreme values never corrupt projections
  const horizonDays = safeNum(Math.round(input.horizonDays), 30, 7, 365);
  const effectivePrice = safeNum(input.priceUsd, 0, 0, 5000);
  const pricingTiersCount = safeNum(Math.round(input.pricingTiersCount), 1, 1, 3);
  const freeFeatureRatio = safeNum(input.freeFeatureRatio, 0.25, 0, 0.8);
  const trialDays = safeNum(input.trialDays, 0, 0, 30);
  const monthlyMktBudget = safeNum(input.monthlyMarketingBudgetUsd, 0, 0, 50_000);
  const expectedConvPct = safeNum(input.expectedConversionRatePct, 2.5, 0.1, 45);
  const expectedChurnPct = safeNum(input.expectedChurnRatePct, 20, 2, 70);
  const cacUsd = safeNum(input.customerAcquisitionCostUsd, 3.5, 0.25, 500);
  const monthlyHostingUsd = safeNum(input.monthlyHostingCostUsd, 0, 0, 50_000);
  const monthlyInfraUsd = safeNum(input.monthlyInfraCostUsd, 0, 0, 50_000);
  const monthlyOtherOpexUsd = safeNum(input.monthlyOtherOpexUsd, 0, 0, 50_000);
  const adEcpmUsd = safeNum(input.adEcpmUsd, eco.adEcpmUsd, 0.2, 200);
  const adFillRatePct = safeNum(input.adFillRatePct, eco.adFillRate * 100, 5, 100);
  const refundRatePct = safeNum(input.refundRatePct, 1.0, 0, 35);

  // Price elasticity: higher price lowers conversion, lower price improves conversion
  const refPrice = Math.max(1, REFERENCE_PRICE_BY_MODEL[input.monetizationModel] || 10);
  const elasticityMult =
    input.monetizationModel === 'none' || input.monetizationModel === 'advertising'
      ? 1.0
      : clamp(Math.pow(refPrice / Math.max(0.5, effectivePrice), 0.46), 0.35, 1.85);

  const tierBoost =
    input.monetizationModel === 'subscription' || input.monetizationModel === 'saas'
      ? 1 + clamp(pricingTiersCount - 1, 0, 2) * 0.075
      : 1.0;
  const freeGateMult =
    input.monetizationModel === 'freemium'
      ? clamp(1.18 - freeFeatureRatio * 0.55, 0.65, 1.25)
      : 1.0;
  const trialConvBoost =
    input.monetizationModel === 'subscription' || input.monetizationModel === 'saas'
      ? 1 + clamp(trialDays, 0, 30) * 0.005
      : 1.0;

  const skillMktBoost = 1 + (skills.business?.level ?? 1) * 0.025;
  const skillBizBoost = 1 + (skills.business?.level ?? 1) * 0.015;

  const dailyMktBudget = monthlyMktBudget / 30;
  const dailyPaidVisitors =
    (dailyMktBudget / cacUsd) *
    4.6 *
    skillMktBoost *
    bandTrafficMult;

  const monthlyChurnFrac = clamp((expectedChurnPct / 100) * bandChurnMult, 0.02, 0.68);
  // Convert monthly churn probability to daily churn probability
  const dailyChurnFrac = 1 - Math.pow(1 - monthlyChurnFrac, 1 / 30);
  const dailyRetainFactor = clamp(1 - dailyChurnFrac, 0.84, 0.999);

  const unrecoveredDevCost = Math.max(
    0,
    (bm?.developmentAiCost ?? product.totalEstimatedCost) +
      (bm?.lifetimeOperatingCost ?? 0) +
      (bm?.lifetimeMarketingCost ?? 0) -
      (bm?.lifetimeRevenue ?? 0)
  );

  let activeUsers = Math.max(bm?.activeUsers ?? product.activeUsers ?? 0, 12);
  let payingUsers = bm?.payingCustomers ?? 0;
  let cumulativeCashFlow = -unrecoveredDevCost;
  let totalRev = 0;
  let totalExp = 0;
  let monthlyWindowRev = 0;
  let monthlyWindowExp = 0;
  let renewalsLast30 = 0;
  let churnedLast30 = 0;
  let breakEvenDays: number | null = unrecoveredDevCost <= 0 ? 0 : null;

  const timeline: BusinessProjectionPoint[] = [];
  const trailingWindowDays = Math.min(30, horizonDays);
  const trailingStartDay = horizonDays - trailingWindowDays + 1;

  for (let day = 1; day <= horizonDays; day += 1) {
    const organicGrowth =
      activeUsers *
      eco.organicDiscoveryRate *
      clamp(0.75 + reputation * 0.018, 0.75, 1.55) *
      reviewBoost *
      bandTrafficMult;

    const dailyVisitors = Math.max(
      1,
      Math.round((dailyPaidVisitors + organicGrowth * 2.1) * qualityMult)
    );
    const visitorActivation = input.monetizationModel === 'freemium' ? 0.28 : 0.2;
    const retainedActive = activeUsers * dailyRetainFactor;
    const nextActive = Math.max(0, retainedActive + dailyVisitors * visitorActivation);

    const baseConvFrac = clamp(expectedConvPct / 100, 0.001, 0.45);
    const effectiveConv = clamp(
      baseConvFrac * elasticityMult * qualityMult * reviewBoost * freeGateMult * trialConvBoost * bandConvMult,
      0.001,
      0.42
    );

    const prevPaying = payingUsers;
    const retainedPaying = prevPaying * dailyRetainFactor;
    const churnedToday = Math.max(0, prevPaying - retainedPaying);
    const renewalsToday =
      input.monetizationModel === 'subscription' ||
      input.monetizationModel === 'saas' ||
      input.monetizationModel === 'freemium'
        ? retainedPaying / 30
        : 0;

    let dailyRevenue = 0;
    let nextPaying = prevPaying;

    if (input.monetizationModel === 'none') {
      dailyRevenue = 0;
      nextPaying = 0;
    } else if (input.monetizationModel === 'advertising') {
      const fillFrac = clamp(adFillRatePct / 100, 0.05, 1);
      const imps = (nextActive + dailyVisitors * 0.4) * eco.adPagesPerUser * fillFrac;
      dailyRevenue = (imps / 1_000) * adEcpmUsd * skillBizBoost;
      nextPaying = Math.round(nextActive * fillFrac * 0.25);
    } else if (
      input.monetizationModel === 'subscription' ||
      input.monetizationModel === 'saas' ||
      input.monetizationModel === 'freemium'
    ) {
      const funnelBase =
        input.monetizationModel === 'freemium'
          ? dailyVisitors + nextActive * 0.14
          : dailyVisitors + nextActive * 0.09;
      const newPaid = funnelBase * effectiveConv;
      nextPaying = retainedPaying + newPaid;
      const refundLoss = 1 - clamp(refundRatePct / 100, 0, 0.35) * 0.3;
      dailyRevenue = nextPaying * (effectivePrice / 30) * tierBoost * refundLoss * skillBizBoost;
    } else if (input.monetizationModel === 'one_time') {
      const newBuyers = dailyVisitors * effectiveConv;
      const refundLoss = 1 - clamp(refundRatePct / 100, 0, 0.35);
      nextPaying = prevPaying + newBuyers;
      dailyRevenue = newBuyers * effectivePrice * refundLoss * skillBizBoost;
    } else if (input.monetizationModel === 'b2b_service') {
      const newContracts = (dailyVisitors * effectiveConv) / 14;
      nextPaying = prevPaying + newContracts;
      dailyRevenue = newContracts * effectivePrice * skillBizBoost;
    }

    // Only apply overflow compute scaling cost above the 200-user base tier already covered by fixed hosting
    const trafficScaleCost = (Math.max(0, nextActive - 200) / 250) * 0.25;
    const baseOpexDay =
      (monthlyHostingUsd + monthlyInfraUsd + monthlyOtherOpexUsd) / 30 +
      trafficScaleCost;
    const dailyExpenses = baseOpexDay + dailyMktBudget;
    const dailyNetProfit = dailyRevenue - dailyExpenses;

    cumulativeCashFlow += dailyNetProfit;
    totalRev += dailyRevenue;
    totalExp += dailyExpenses;
    if (day >= trailingStartDay) {
      monthlyWindowRev += dailyRevenue;
      monthlyWindowExp += dailyExpenses;
      renewalsLast30 += renewalsToday;
      churnedLast30 += churnedToday;
    }
    if (breakEvenDays === null && cumulativeCashFlow >= 0) {
      breakEvenDays = day;
    }

    activeUsers = nextActive;
    payingUsers = nextPaying;

    timeline.push({
      day,
      activeUsers: Math.round(activeUsers),
      payingUsers: Math.round(payingUsers),
      dailyRevenue: round2(dailyRevenue),
      dailyExpenses: round2(dailyExpenses),
      dailyNetProfit: round2(dailyNetProfit),
      cumulativeCashFlow: round2(cumulativeCashFlow),
      renewals: Math.round(renewalsToday),
      churnedUsers: Math.round(churnedToday),
    });
  }

  const avgMonthlyRev = round2((monthlyWindowRev / trailingWindowDays) * 30);
  const avgMonthlyExpenses = round2((monthlyWindowExp / trailingWindowDays) * 30);

  return {
    timeline,
    endingCashFlow: round2(cumulativeCashFlow),
    netProfitOverHorizon: round2(totalRev - totalExp),
    breakEvenDays,
    renewalsPerMonth: Math.round((renewalsLast30 / trailingWindowDays) * 30),
    churnedPerMonth: Math.round((churnedLast30 / trailingWindowDays) * 30),
    avgMonthlyRev,
    avgMonthlyExpenses,
  };
}

/**
 * Simulates a single business configuration dynamically across Conservative / Expected / Optimistic bands.
 */
export function simulateBusinessScenario(params: {
  product: ProductRecord;
  input: BusinessSimulationInput;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  uncertainty?: SimulationUncertaintyBand;
  scenarioId?: string;
  labelEn?: string;
  labelVi?: string;
}): BusinessScenarioProjection {
  const band = params.uncertainty ?? 'expected';
  const main = runSingleSimulationPass({ ...params, band });
  const cons = runSingleSimulationPass({ ...params, band: 'conservative' });
  const opt = runSingleSimulationPass({ ...params, band: 'optimistic' });

  const lastPt = main.timeline[main.timeline.length - 1];
  const dailyRevenue = lastPt?.dailyRevenue ?? round2(main.avgMonthlyRev / 30);
  const weeklyRevenue = round2(dailyRevenue * 7);
  const estimatedMonthlyProfit = round2(main.avgMonthlyRev - main.avgMonthlyExpenses);
  const arpuMonthlyUsd =
    (lastPt?.payingUsers ?? 0) > 0
      ? round2(main.avgMonthlyRev / Math.max(1, lastPt.payingUsers))
      : round2(params.input.priceUsd);

  const consProfit = round2(cons.avgMonthlyRev - cons.avgMonthlyExpenses);
  const optProfit = round2(opt.avgMonthlyRev - opt.avgMonthlyExpenses);

  const assumptionsEn = [
    `Monetization: ${params.input.monetizationModel.toUpperCase()} ($${params.input.priceUsd}) • Tiers: ${params.input.pricingTiersCount}`,
    `Quality factor ${Math.round(params.product.technicalQualityScore ?? params.product.qualityScore)}/100 • Marketing $${params.input.monthlyMarketingBudgetUsd}/mo (CAC $${params.input.customerAcquisitionCostUsd})`,
    `Assumed conversion ${params.input.expectedConversionRatePct}% • Monthly retention ${params.input.expectedRetentionRatePct}% • Churn ${params.input.expectedChurnRatePct}%`,
  ];
  const assumptionsVi = [
    `Mô hình: ${params.input.monetizationModel.toUpperCase()} ($${params.input.priceUsd}) • Bậc giá: ${params.input.pricingTiersCount}`,
    `Hệ số chất lượng ${Math.round(params.product.technicalQualityScore ?? params.product.qualityScore)}/100 • Marketing $${params.input.monthlyMarketingBudgetUsd}/tháng (CAC $${params.input.customerAcquisitionCostUsd})`,
    `Chuyển đổi kỳ vọng ${params.input.expectedConversionRatePct}% • Giữ chân ${params.input.expectedRetentionRatePct}%/tháng • Rời bỏ ${params.input.expectedChurnRatePct}%`,
  ];

  return {
    id: params.scenarioId ?? 'custom',
    labelEn: params.labelEn ?? 'Simulated Strategy',
    labelVi: params.labelVi ?? 'Chiến lược Mô phỏng',
    isProjection: true,
    input: params.input,
    uncertaintyBand: band,
    dailyRevenue,
    weeklyRevenue,
    monthlyRevenue: main.avgMonthlyRev,
    monthlyExpenses: main.avgMonthlyExpenses,
    estimatedMonthlyProfit,
    netProfitOverHorizon: main.netProfitOverHorizon,
    projectedActiveUsers: lastPt?.activeUsers ?? 0,
    projectedPayingUsers: lastPt?.payingUsers ?? 0,
    renewalsPerMonth: main.renewalsPerMonth,
    churnedPerMonth: main.churnedPerMonth,
    arpuMonthlyUsd,
    breakEvenDays: main.breakEvenDays,
    endingCashFlow: main.endingCashFlow,
    timeline: main.timeline,
    assumptionsEn,
    assumptionsVi,
    ranges: {
      monthlyRevenueMin: Math.min(cons.avgMonthlyRev, main.avgMonthlyRev, opt.avgMonthlyRev),
      monthlyRevenueMax: Math.max(cons.avgMonthlyRev, main.avgMonthlyRev, opt.avgMonthlyRev),
      monthlyProfitMin: Math.min(consProfit, estimatedMonthlyProfit, optProfit),
      monthlyProfitMax: Math.max(consProfit, estimatedMonthlyProfit, optProfit),
      breakEvenDaysBest: opt.breakEvenDays,
      breakEvenDaysWorst: cons.breakEvenDays,
    },
  };
}

/**
 * Generates side-by-side scenario comparisons + context-aware recommendation and trade-off explanation.
 */
export function buildComparativeBusinessScenarios(params: {
  product: ProductRecord;
  customInput: BusinessSimulationInput;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  uncertainty?: SimulationUncertaintyBand;
}): {
  scenarios: BusinessScenarioProjection[];
  recommendation: BusinessStrategyRecommendation;
  historicalActuals: HistoricalBusinessActuals;
} {
  const { product, customInput, skills, reputation, uncertainty = 'expected' } = params;
  const bm = product.businessMetrics;

  const historicalActuals: HistoricalBusinessActuals = {
    daysLive: bm?.daysLive ?? 0,
    lifetimeRevenue: bm?.lifetimeRevenue ?? 0,
    lifetimeOperatingCost: bm?.lifetimeOperatingCost ?? 0,
    lifetimeMarketingCost: bm?.lifetimeMarketingCost ?? 0,
    currentDailyRevenue: bm?.dailyRevenue ?? 0,
    currentActiveUsers: bm?.activeUsers ?? product.activeUsers ?? 0,
    currentPayingCustomers: bm?.payingCustomers ?? 0,
    currentMonetizationModel: bm?.monetizationModel ?? 'none',
    currentPricingUsd: bm?.pricingUsd ?? 0,
  };

  const basePrice = Math.max(
    1,
    customInput.priceUsd > 0
      ? customInput.priceUsd
      : REFERENCE_PRICE_BY_MODEL[customInput.monetizationModel] || 9
  );

  // Scenario A: Value / Volume Growth
  const valueInput: BusinessSimulationInput = {
    ...customInput,
    priceUsd: customInput.monetizationModel === 'advertising' || customInput.monetizationModel === 'none'
      ? 0
      : round2(Math.max(1, basePrice * 0.62)),
    monthlyMarketingBudgetUsd: Math.round(customInput.monthlyMarketingBudgetUsd * 1.15),
    expectedRetentionRatePct: clamp(customInput.expectedRetentionRatePct + 4, 40, 96),
    expectedChurnRatePct: clamp(100 - clamp(customInput.expectedRetentionRatePct + 4, 40, 96), 4, 60),
  };

  // Scenario B: Balanced / Current Player Simulation
  const balancedInput: BusinessSimulationInput = { ...customInput };

  // Scenario C: Premium Tier / Higher Margin
  const premiumInput: BusinessSimulationInput = {
    ...customInput,
    priceUsd: customInput.monetizationModel === 'advertising' || customInput.monetizationModel === 'none'
      ? 0
      : round2(basePrice * 1.65),
    pricingTiersCount: Math.min(3, Math.max(2, customInput.pricingTiersCount)),
    monthlyOtherOpexUsd: customInput.monthlyOtherOpexUsd + 22,
    expectedRetentionRatePct: clamp(customInput.expectedRetentionRatePct - 3, 38, 95),
    expectedChurnRatePct: clamp(100 - clamp(customInput.expectedRetentionRatePct - 3, 38, 95), 5, 62),
  };

  // Scenario D: Category-eligible alternative model
  const eligible = getEligibleMonetizationModelsForCategory(product.category).filter(
    (m) => m !== 'none' && m !== customInput.monetizationModel
  );
  const altModel: ProductMonetizationModel = eligible[0] ?? 'subscription';
  const altDefaultPrice =
    getDefaultMonetizationForCategory(product.category, altModel).pricingUsd ||
    REFERENCE_PRICE_BY_MODEL[altModel];
  const altInput: BusinessSimulationInput = {
    ...customInput,
    monetizationModel: altModel,
    priceUsd: round2(altDefaultPrice),
    adFillRatePct: altModel === 'advertising' ? Math.max(68, customInput.adFillRatePct) : customInput.adFillRatePct,
  };

  const scenarios: BusinessScenarioProjection[] = [
    simulateBusinessScenario({
      product,
      input: valueInput,
      skills,
      reputation,
      uncertainty,
      scenarioId: 'scenario_value',
      labelEn: 'Scenario A • Accessible / Growth',
      labelVi: 'Kịch bản A • Giá mềm / Tăng trưởng',
    }),
    simulateBusinessScenario({
      product,
      input: balancedInput,
      skills,
      reputation,
      uncertainty,
      scenarioId: 'scenario_balanced',
      labelEn: 'Scenario B • Current Setup',
      labelVi: 'Kịch bản B • Cấu hình Đang thử',
    }),
    simulateBusinessScenario({
      product,
      input: premiumInput,
      skills,
      reputation,
      uncertainty,
      scenarioId: 'scenario_premium',
      labelEn: 'Scenario C • Premium Margin',
      labelVi: 'Kịch bản C • Biên lợi nhuận Cao',
    }),
    simulateBusinessScenario({
      product,
      input: altInput,
      skills,
      reputation,
      uncertainty,
      scenarioId: 'scenario_alternative',
      labelEn: `Scenario D • Alt (${altModel})`,
      labelVi: `Kịch bản D • Thử ${altModel}`,
    }),
  ];

  // Score scenarios by sustainable profit, break-even speed, and conservative downside resilience
  const ranked = [...scenarios].sort((a, b) => {
    const score = (s: BusinessScenarioProjection) => {
      const beBonus = s.breakEvenDays !== null ? Math.max(0, 120 - s.breakEvenDays) * 3 : -150;
      const downsidePenalty = s.ranges.monthlyProfitMin < 0 ? s.ranges.monthlyProfitMin * 0.45 : 0;
      return s.estimatedMonthlyProfit * 1.4 + s.netProfitOverHorizon * 0.25 + beBonus + downsidePenalty;
    };
    return score(b) - score(a);
  });

  const best = ranked[0];
  const reasonsEn: string[] = [];
  const reasonsVi: string[] = [];
  const downsidesEn: string[] = [];
  const downsidesVi: string[] = [];

  if (best.estimatedMonthlyProfit > 0) {
    reasonsEn.push(`Strongest projected monthly net profit (${formatUsdRange(best.ranges.monthlyProfitMin, best.ranges.monthlyProfitMax)}) under current market elasticity.`);
    reasonsVi.push(`Lợi nhuận ròng tháng dự kiến khả quan nhất (${formatUsdRange(best.ranges.monthlyProfitMin, best.ranges.monthlyProfitMax)}) theo độ co giãn giá hiện tại.`);
  } else {
    reasonsEn.push(`Smallest projected monthly deficit (${formatUsdRange(best.ranges.monthlyProfitMin, best.ranges.monthlyProfitMax)}) while user base ramps up (${best.projectedPayingUsers} paying users).`);
    reasonsVi.push(`Mức thâm hụt giai đoạn đầu thấp nhất (${formatUsdRange(best.ranges.monthlyProfitMin, best.ranges.monthlyProfitMax)}) trong khi tích lũy tập người dùng (${best.projectedPayingUsers} khách trả phí).`);
  }

  if (best.breakEvenDays !== null) {
    reasonsEn.push(`Estimated break-even reached around day ${best.breakEvenDays} under expected acquisition.`);
    reasonsVi.push(`Ước tính đạt điểm hòa vốn vào khoảng ngày thứ ${best.breakEvenDays} với giả định thu hút hiện tại.`);
  } else {
    reasonsEn.push(`Balances conversion (${best.input.expectedConversionRatePct}%) with manageable acquisition cost.`);
    reasonsVi.push(`Cân bằng tỷ lệ chuyển đổi (${best.input.expectedConversionRatePct}%) và chi phí CAC hiện tại.`);
  }

  if (best.input.priceUsd < basePrice) {
    downsidesEn.push('Lower unit price requires sustaining higher user volume and marketing efficiency.');
    downsidesVi.push('Đơn giá thấp hơn nên phụ thuộc nhiều vào lưu lượng người dùng lớn và hiệu quả marketing.');
  } else if (best.input.priceUsd > basePrice) {
    downsidesEn.push('Higher price narrows initial conversion funnel; depends on strong perceived quality and user reviews.');
    downsidesVi.push('Giá cao hơn làm phễu chuyển đổi hẹp hơn; đòi hỏi chất lượng kỹ thuật và đánh giá tốt.');
  } else {
    downsidesEn.push('Projections remain sensitive to churn spikes or marketing CAC increases.');
    downsidesVi.push('Kết quả dự phóng nhạy cảm nếu tỷ lệ rời bỏ tăng hoặc chi phí CAC leo thang.');
  }

  if (best.breakEvenDays === null) {
    downsidesEn.push(`Does not fully break even within the selected ${best.input.horizonDays}-day window.`);
    downsidesVi.push(`Chưa kịp hòa vốn hoàn toàn trong khung mô phỏng ${best.input.horizonDays} ngày đã chọn.`);
  }

  return {
    scenarios,
    historicalActuals,
    recommendation: {
      recommendedScenarioId: best.id,
      titleEn: `Recommended Strategy: ${best.labelEn}`,
      titleVi: `Chiến lược Đề xuất: ${best.labelVi}`,
      reasonsEn,
      reasonsVi,
      downsidesEn,
      downsidesVi,
      alternatives: ranked.slice(1).map((alt) => ({
        scenarioId: alt.id,
        labelEn: alt.labelEn,
        labelVi: alt.labelVi,
        summaryEn: `Est. ${formatUsdRange(alt.ranges.monthlyProfitMin, alt.ranges.monthlyProfitMax)}/mo net • ${alt.projectedPayingUsers} paying • ${alt.breakEvenDays !== null ? `BE ~${alt.breakEvenDays}d` : 'BE > horizon'}`,
        summaryVi: `Ước tính ${formatUsdRange(alt.ranges.monthlyProfitMin, alt.ranges.monthlyProfitMax)}/tháng • ${alt.projectedPayingUsers} khách trả phí • ${alt.breakEvenDays !== null ? `Hòa vốn ~${alt.breakEvenDays} ngày` : 'Chưa hòa vốn trong kỳ'}`,
      })),
    },
  };
}

export function simInputToStrategyPatch(input: BusinessSimulationInput): ProductBusinessStrategyPatch {
  return {
    monetizationModel: input.monetizationModel,
    pricingUsd: round2(input.priceUsd),
    pricingTiersCount: input.pricingTiersCount,
    freeFeatureRatio: input.freeFeatureRatio,
    trialDays: input.trialDays,
    targetMonthlyMarketingBudgetUsd: input.monthlyMarketingBudgetUsd,
    refundRatePct: input.refundRatePct,
    customMonthlyOtherOpexUsd: input.monthlyOtherOpexUsd,
  };
}
