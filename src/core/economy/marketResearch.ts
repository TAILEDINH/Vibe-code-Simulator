import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import {
  buildCategorySpecificMetrics,
  getCategoryResearchTemplate,
} from './categoryResearchTemplates';
import { getDifficultyProfile, meetsResearchDepthRequirement } from './difficulty';
import {
  MARKET_BENCHMARK_DATASET_VERSION,
  MARKET_BENCHMARK_REFERENCE_YEAR,
  computeMarketFinancialModel,
  estimateDefaultCompetitorAllocations,
  estimateRealisticBuyerPopulation,
} from './marketBenchmarks';
import {
  CUSTOMER_SEGMENT_BY_ID,
  CUSTOMER_SEGMENT_CATALOG,
  INDUSTRY_BY_ID,
  REGION_BY_ID,
  makeMarketId,
} from './marketCatalog';
import { computeMarketShares, computeTamSamSom, getCompetitorCustomersInMarket } from './marketEngine';
import type {
  CompetitorMarketShareSummary,
  DifficultyId,
  GameComplexityAssessment,
  MarketCellState,
  MarketResearchDepth,
  MarketResearchReport,
  MarketTaxonomySelection,
  ResearchSegmentDistributionItem,
  WorldEconomyState,
} from './types';

export interface ResearchCostQuote {
  costUsd: number;
  durationSimMinutes: number;
  confidencePct: number;
}

const BASE_RESEARCH_DEPTH_CONFIG: Record<
  MarketResearchDepth,
  { costUsd: number; durationSimMinutes: number; confidencePct: number }
> = {
  quick: { costUsd: 25, durationSimMinutes: 45, confidencePct: 58 },
  standard: { costUsd: 75, durationSimMinutes: 120, confidencePct: 78 },
  deep: { costUsd: 165, durationSimMinutes: 240, confidencePct: 91 },
};

export function calculateResearchCostAndDuration(params: {
  industryId: string;
  regionId: string;
  segmentId: string;
  depth: MarketResearchDepth;
  difficulty: DifficultyId;
  economy?: WorldEconomyState;
}): ResearchCostQuote {
  const base = BASE_RESEARCH_DEPTH_CONFIG[params.depth];
  const diff = getDifficultyProfile(params.difficulty);
  const reg = REGION_BY_ID[params.regionId];
  const regMult = reg?.researchCostMult ?? 1;

  const marketId = makeMarketId(params.industryId, params.regionId, params.segmentId);
  const hasExisting = Boolean(
    params.economy?.researchReports.some((r) => r.marketId === marketId && r.status === 'completed')
  );
  const repeatDiscount = hasExisting ? 0.78 : 1.0;

  const costUsd = Math.max(
    10,
    Math.round(base.costUsd * regMult * diff.researchCostMult * repeatDiscount)
  );
  const durationSimMinutes = Math.max(
    15,
    Math.round(base.durationSimMinutes * diff.researchDurationMult * (hasExisting ? 0.8 : 1.0))
  );

  return {
    costUsd,
    durationSimMinutes,
    confidencePct: base.confidencePct,
  };
}

export function ensureOrFindMarketCell(
  economy: WorldEconomyState,
  industryId: string,
  regionId: string,
  segmentId: string
): MarketCellState {
  const marketId = makeMarketId(industryId, regionId, segmentId);
  const existing = economy.markets[marketId];
  if (existing) return existing;

  const ind = INDUSTRY_BY_ID[industryId];
  const reg = REGION_BY_ID[regionId];
  const seg = CUSTOMER_SEGMENT_BY_ID[segmentId];
  const total = estimateRealisticBuyerPopulation({ industryId, regionId, segmentId });
  const compAlloc = estimateDefaultCompetitorAllocations({
    totalBuyers: total,
    industryId,
    competitors: economy.competitors,
  });
  const compSum = Object.values(compAlloc).reduce((s, n) => s + n, 0);
  const wtp =
    Math.round(
      (ind?.baseWillingnessToPayUsd ?? 35) *
        (seg?.willingnessToPayMult ?? 1) *
        (reg?.purchasingPowerMult ?? 1) *
        100
    ) / 100;

  return {
    marketId,
    industryId,
    regionId,
    segmentId,
    buyerUnit: seg?.buyerUnitEn ?? 'buyer',
    purchaseUnit: ind?.purchaseUnitEn ?? 'license',
    totalPotentialCustomers: total,
    minCapacityBound: Math.round(total * 0.4),
    maxCapacityBound: Math.round(total * 2.0),
    addressableCustomers: Math.round(total * 0.78),
    activeDemandIndex: 0.8,
    playerCustomersByProductId: {},
    competitorCustomersById: compAlloc,
    unservedCustomers: Math.max(0, total - compSum),
    churnedPool: 0,
    exitedCustomers: 0,
    saturationRatio: total > 0 ? Math.round((compSum / total) * 10000) / 10000 : 0,
    growthTrend: 0.0004,
    willingnessToPayUsd: wtp,
    priceSensitivity: seg?.priceSensitivity ?? 1.0,
    qualityExpectation: Math.max(
      35,
      Math.min(98, (ind?.baseQualityExpectation ?? 68) + (seg?.qualityExpectationOffset ?? 0))
    ),
    regulatoryComplianceFloor: Math.round(
      (ind?.regulatorySensitivity ?? 0.4) * (reg?.regulatoryStrictness ?? 0.8) * 60
    ),
    developmentInvestmentUsd: 0,
    lastUpdatedDay: economy.lastProcessedDay,
  };
}

/**
 * Generates a completed structured MarketResearchReport with depth-appropriate data.
 * Never reveals future news or replaces post-launch Actual PMF.
 */
export function buildCompletedMarketResearchReport(params: {
  id: string;
  economy: WorldEconomyState;
  productCategoryId?: StudioIdeaCategory;
  industryId: string;
  regionId: string;
  segmentId: string;
  depth: MarketResearchDepth;
  difficulty: DifficultyId;
  startedAtSimMs: number;
  completedAtSimMs: number;
  costUsd: number;
  durationSimMinutes: number;
  proposedPriceUsd?: number;
  reputation?: number;
  taxonomySelection?: MarketTaxonomySelection;
  gameComplexity?: GameComplexityAssessment;
}): MarketResearchReport {
  const categoryId: StudioIdeaCategory = params.productCategoryId ?? 'website';
  const catTemplate = getCategoryResearchTemplate(categoryId);
  const cell = ensureOrFindMarketCell(
    params.economy,
    params.industryId,
    params.regionId,
    params.segmentId
  );
  const marketId = cell.marketId;
  const ind = INDUSTRY_BY_ID[params.industryId];
  const seg = CUSTOMER_SEGMENT_BY_ID[params.segmentId];
  const quote = calculateResearchCostAndDuration({
    industryId: params.industryId,
    regionId: params.regionId,
    segmentId: params.segmentId,
    depth: params.depth,
    difficulty: params.difficulty,
    economy: params.economy,
  });

  const proposedPrice = params.proposedPriceUsd ?? cell.willingnessToPayUsd;
  const tss = computeTamSamSom(cell, {
    difficulty: params.difficulty,
    proposedPriceUsd: proposedPrice,
    reputation: params.reputation ?? 10,
  });

  // Strict pre-launch pool consistency (zero fake player share before launch)
  const totalPotentialCustomers = Math.max(100, Math.round(cell.totalPotentialCustomers));
  const addressableCustomers = Math.min(totalPotentialCustomers, Math.max(0, Math.round(cell.addressableCustomers)));
  const activePotentialBuyers = Math.min(
    addressableCustomers,
    Math.max(10, Math.round(addressableCustomers * Math.min(0.95, Math.max(0.12, cell.activeDemandIndex * 0.55))))
  );
  const compTotal = getCompetitorCustomersInMarket(cell);
  const unservedCustomers = Math.max(0, totalPotentialCustomers - compTotal);

  const financialModel = computeMarketFinancialModel({
    categoryId,
    industryId: params.industryId,
    regionId: params.regionId,
    segmentId: params.segmentId,
    cell,
    difficulty: params.difficulty,
    proposedPriceUsd: proposedPrice,
    reputation: params.reputation ?? 10,
    taxonomySelection: params.taxonomySelection,
    gameComplexity: params.gameComplexity,
  });

  const shares = computeMarketShares(cell, params.economy.competitors, {});
  const competitorSummary: CompetitorMarketShareSummary[] = [];
  const maxCompetitorsShown = params.depth === 'quick' ? 2 : 10;
  for (const [compId, sh] of Object.entries(shares.competitorShares)) {
    const comp = params.economy.competitors[compId];
    if (!comp) continue;
    const estAnnualRev = Math.round(
      financialModel.financialOpportunity.totalAnnualMarketSpendingUsd * sh.revenueShare
    );
    competitorSummary.push({
      competitorId: compId,
      name: comp.name,
      archetype: comp.archetype,
      customers: sh.customers,
      customerShare: sh.customerShare,
      revenueShare: sh.revenueShare,
      pricingUsd: comp.pricingUsd,
      productQuality: comp.productQuality,
      estimatedAnnualRevenueUsd: estAnnualRev,
    });
  }
  competitorSummary.sort((a, b) => b.revenueShare - a.revenueShare || b.customerShare - a.customerShare);
  const visibleCompetitors = competitorSummary.slice(0, maxCompetitorsShown);

  // Depth-aware uncertainty margin (explicitly marks estimates)
  const uncertaintyMarginPct =
    params.depth === 'quick' ? 18 : params.depth === 'standard' ? 8 : 3;
  const demandIndex = Math.max(10, Math.min(100, Math.round(cell.activeDemandIndex * 75)));

  const tam = Math.max(100, tss.tam);
  const sam = Math.min(tam, Math.max(50, tss.sam));
  const estimatedSom = Math.min(sam, Math.max(10, tss.som));
  const tamAnnualValueUsd = financialModel.financialOpportunity.totalAnnualMarketSpendingUsd;
  const samAnnualValueUsd = financialModel.financialOpportunity.serviceableAnnualSpendingUsd;
  const somAnnualValueUsd = financialModel.financialOpportunity.obtainableAnnualRevenueUsd;

  const catMetrics = buildCategorySpecificMetrics({
    categoryId,
    cell,
    depth: params.depth,
  });

  // Segment distribution reconciled strictly to `totalPotentialCustomers`
  const candidateSegIds =
    ind?.defaultSegments && ind.defaultSegments.length > 0
      ? ind.defaultSegments
      : [params.segmentId];
  const segmentDistribution: ResearchSegmentDistributionItem[] = [];
  let remainingSegPool = totalPotentialCustomers;
  candidateSegIds.forEach((sid, idx) => {
    const sDef = CUSTOMER_SEGMENT_BY_ID[sid] ?? CUSTOMER_SEGMENT_CATALOG[0];
    const isLast = idx === candidateSegIds.length - 1;
    const isSelected = sid === params.segmentId;
    const weight = isSelected ? 0.42 : 0.58 / Math.max(1, candidateSegIds.length - 1);
    const customers = isLast
      ? Math.max(0, remainingSegPool)
      : Math.min(remainingSegPool, Math.round(totalPotentialCustomers * weight));
    remainingSegPool = Math.max(0, remainingSegPool - customers);
    segmentDistribution.push({
      segmentId: sid,
      labelEn: sDef?.nameEn ?? sid,
      labelVi: sDef?.nameVi ?? sid,
      customers,
      opportunityScore: Math.max(
        20,
        Math.min(96, Math.round(demandIndex * 0.55 + (1 - cell.saturationRatio) * 45 + (isSelected ? 6 : 0)))
      ),
    });
  });

  const competitiveIntensity: MarketResearchReport['competitiveIntensity'] =
    cell.saturationRatio >= 0.78
      ? 'saturated'
      : cell.saturationRatio >= 0.55
      ? 'high'
      : cell.saturationRatio >= 0.3
      ? 'moderate'
      : 'low';

  const estimatedAcquisitionDifficulty: MarketResearchReport['estimatedAcquisitionDifficulty'] =
    cell.saturationRatio >= 0.65 || cell.priceSensitivity >= 1.15
      ? 'high'
      : cell.saturationRatio >= 0.38
      ? 'moderate'
      : 'low';

  const requirementsEn: string[] = [
    `Target unit: ${seg?.buyerUnitEn ?? cell.buyerUnit}`,
    `Expected baseline quality: ${cell.qualityExpectation}/100`,
  ];
  const requirementsVi: string[] = [
    `Đơn vị mua: ${seg?.buyerUnitVi ?? cell.buyerUnit}`,
    `Chất lượng kỳ vọng tối thiểu: ${cell.qualityExpectation}/100`,
  ];
  const barriersEn: string[] = [];
  const barriersVi: string[] = [];
  const risksEn: string[] = [];
  const risksVi: string[] = [];

  if (params.depth !== 'quick') {
    barriersEn.push(`Market saturation: ${Math.round(cell.saturationRatio * 100)}%`);
    barriersVi.push(`Mức bão hòa thị trường: ${Math.round(cell.saturationRatio * 100)}%`);
    if (cell.regulatoryComplianceFloor >= 50) {
      barriersEn.push(`Regulatory floor: ${cell.regulatoryComplianceFloor}/100`);
      barriersVi.push(`Chuẩn tuân thủ quy định: ${cell.regulatoryComplianceFloor}/100`);
    }
  }
  if (params.depth === 'deep') {
    requirementsEn.push(`Price sensitivity index: ${cell.priceSensitivity.toFixed(2)}x`);
    requirementsVi.push(`Độ nhạy giá: ${cell.priceSensitivity.toFixed(2)}x`);
    requirementsEn.push(`Security sensitivity: ${Math.round((ind?.securitySensitivity ?? 0.6) * 100)}%`);
    requirementsVi.push(`Yêu cầu bảo mật: ${Math.round((ind?.securitySensitivity ?? 0.6) * 100)}%`);
    if (cell.saturationRatio >= 0.65) {
      risksEn.push('High saturation: customer acquisition requires switching share from incumbents.');
      risksVi.push('Bão hòa cao: cần giành thị phần từ đối thủ hiện hữu.');
    }
    if (cell.activeDemandIndex < 0.75) {
      risksEn.push('Cooling active demand: conservative pricing and retention recommended.');
      risksVi.push('Nhu cầu đang chậm: nên định giá thận trọng và ưu tiên giữ chân.');
    }
  }

  // Pre-launch estimated market attractiveness (NOT Actual PMF!)
  const demandPts = Math.min(35, (demandIndex / 100) * 35);
  const headroomPts = Math.min(35, (1 - cell.saturationRatio) * 40);
  const priceRatio = cell.willingnessToPayUsd > 0 ? proposedPrice / cell.willingnessToPayUsd : 1;
  const pricePts = priceRatio <= 1.05 ? 30 : Math.max(5, 30 - (priceRatio - 1.05) * 40);
  const estimatedOpportunityScore = Math.max(
    10,
    Math.min(95, Math.round(demandPts + headroomPts + pricePts))
  );

  return {
    id: params.id,
    productCategoryId: categoryId,
    industryId: params.industryId,
    regionId: params.regionId,
    segmentId: params.segmentId,
    marketId,
    depth: params.depth,
    status: 'completed',
    startedAtSimMs: params.startedAtSimMs,
    completedAtSimMs: params.completedAtSimMs,
    costUsd: params.costUsd,
    durationSimMinutes: params.durationSimMinutes,
    tam,
    sam,
    estimatedSom,
    tamAnnualValueUsd,
    samAnnualValueUsd,
    somAnnualValueUsd,
    totalPotentialCustomers,
    addressableCustomers,
    activePotentialBuyers,
    unservedCustomers,
    activeDemandIndex: Math.round(cell.activeDemandIndex * 100) / 100,
    demandIndex,
    buyerUnitEn: seg?.buyerUnitEn ?? catTemplate.unitLabelEn,
    buyerUnitVi: seg?.buyerUnitVi ?? catTemplate.unitLabelVi,
    purchaseUnitEn: ind?.purchaseUnitEn ?? cell.purchaseUnit,
    purchaseUnitVi: ind?.purchaseUnitVi ?? cell.purchaseUnit,
    categoryMetricKind: catMetrics.kind,
    categoryMetricTitleEn: catMetrics.titleEn,
    categoryMetricTitleVi: catMetrics.titleVi,
    categoryMetricBreakdown: catMetrics.breakdown,
    segmentDistribution,
    competitiveIntensity,
    estimatedAcquisitionDifficulty,
    uncertaintyMarginPct,
    estimatedOpportunityScore,
    reportVersion: 2,
    datasetVersion: MARKET_BENCHMARK_DATASET_VERSION,
    referenceYear: MARKET_BENCHMARK_REFERENCE_YEAR,
    pricingModel: financialModel.pricingModel,
    pricingUnitEn: financialModel.pricingUnitEn,
    pricingUnitVi: financialModel.pricingUnitVi,
    industryEconomicOutputUsd: financialModel.industryEconomicOutputUsd,
    financialOpportunity: financialModel.financialOpportunity,
    cohortBreakdowns: financialModel.cohortBreakdowns,
    growthProjection: financialModel.growthProjection,
    growthSeries: financialModel.growthSeries,
    scorecard: financialModel.scorecard.map((s) =>
      s.id === 'data_confidence'
        ? {
            ...s,
            score: quote.confidencePct,
            basisEn: `${financialModel.dataSources.length} bundled sources · ${params.depth} depth (±${uncertaintyMarginPct}%)`,
            basisVi: `${financialModel.dataSources.length} nguồn dữ liệu · độ sâu ${params.depth} (±${uncertaintyMarginPct}%)`,
          }
        : s
    ),
    dataSources: financialModel.dataSources,
    sectionCitations: financialModel.sectionCitations,
    taxonomySelection: params.taxonomySelection,
    taxonomyPathEn: financialModel.taxonomyPathEn,
    taxonomyPathVi: financialModel.taxonomyPathVi,
    taxonomyScopedKey: financialModel.taxonomyScopedKey,
    gameComplexity: params.gameComplexity,
    validatedAtSimMs: params.completedAtSimMs,
    legacyUnverifiedUnits: false,
    needsReclassification: false,
    growthTrend: cell.growthTrend,
    competitorSummary: visibleCompetitors,
    pricingRangeUsd: {
      min: Math.round(cell.willingnessToPayUsd * 0.55),
      median: Math.round(cell.willingnessToPayUsd),
      max: Math.round(cell.willingnessToPayUsd * 1.65),
    },
    requirementsEn,
    requirementsVi,
    barriersEn,
    barriersVi,
    risksEn,
    risksVi,
    confidencePct: quote.confidencePct,
    economicEventVersion: params.economy.news.economicEventVersion,
    stale: false,
    estimatedPmfScore: estimatedOpportunityScore,
    proposedPriceUsd: proposedPrice,
    fourLayerEconomics: financialModel.fourLayerEconomics,
    sanityDiagnostics: financialModel.sanityDiagnostics,
  };
}

/**
 * Checks whether a valid completed Market Research report exists meeting the active difficulty's
 * minimum depth (`quick` Easy, `standard` Normal, `deep` Hard).
 */
export function hasValidMarketResearchForMarket(params: {
  economy?: WorldEconomyState;
  marketId: string;
  difficulty: DifficultyId;
}): {
  ok: boolean;
  report: MarketResearchReport | null;
  reasonEn?: string;
  reasonVi?: string;
} {
  if (!params.economy) {
    return {
      ok: false,
      report: null,
      reasonEn: 'Market research is required before starting this project.',
      reasonVi: 'Cần hoàn thành nghiên cứu thị trường trước khi khởi tạo dự án.',
    };
  }

  const matching = params.economy.researchReports
    .filter((r) => r.marketId === params.marketId && r.status === 'completed')
    .sort((a, b) => (b.completedAtSimMs ?? 0) - (a.completedAtSimMs ?? 0));

  const valid = matching.find((r) => meetsResearchDepthRequirement(r.depth, params.difficulty));
  if (!valid) {
    const reqDepth = getDifficultyProfile(params.difficulty).minResearchDepth;
    return {
      ok: false,
      report: matching[0] ?? null,
      reasonEn: `Complete ${reqDepth} Market Research for this market first.`,
      reasonVi: `Cần hoàn thành Nghiên cứu thị trường mức ${reqDepth} trước.`,
    };
  }
  return { ok: true, report: valid };
}

export function markResearchReportsStaleForMarkets(
  economy: WorldEconomyState,
  marketIds: Set<string>,
  reasonEn: string,
  reasonVi: string
): MarketResearchReport[] {
  return economy.researchReports.map((r) => {
    if (r.status === 'completed' && marketIds.has(r.marketId) && !r.stale) {
      return {
        ...r,
        stale: true,
        staleReasonEn: reasonEn,
        staleReasonVi: reasonVi,
      };
    }
    return r;
  });
}

/**
 * Computes Actual post-launch PMF strictly from live simulated customer behavior
 * (never from the pre-launch research estimate).
 */
export type MarketResearchWorkflowState =
  | 'category_selection'
  | 'research_configuration'
  | 'research_in_progress'
  | 'research_report'
  | 'product_naming'
  | 'project_setup'
  | 'research_error';

/**
 * Pure workflow state resolver for the category-integrated Market Research flow.
 */
export function resolveMarketResearchWorkflowState(params: {
  productCategoryId: string | null;
  inProgressReport: MarketResearchReport | null;
  completedReport: MarketResearchReport | null;
  difficulty: DifficultyId;
  hasError?: boolean;
}): MarketResearchWorkflowState {
  if (params.hasError) return 'research_error';
  if (!params.productCategoryId) return 'category_selection';
  if (params.inProgressReport) return 'research_in_progress';
  if (params.completedReport) {
    if (meetsResearchDepthRequirement(params.completedReport.depth, params.difficulty)) {
      return params.completedReport.confirmedProductName?.trim()
        ? 'project_setup'
        : 'product_naming';
    }
    return 'research_report';
  }
  return 'research_configuration';
}

export function computeActualProductMarketFit(params: {
  conversionRate: number; // 0..1
  retentionRate: number; // 0..1
  rating: number; // 1..5
  qualityScore: number; // 0..100
  priceRatioToWtp: number; // price / wtp
  activeUsers: number;
}): { score: number; tier: 'strong' | 'moderate' | 'weak' } {
  if (params.activeUsers <= 0) {
    return { score: 0, tier: 'weak' };
  }
  const convScore = Math.min(25, params.conversionRate * 100);
  const retScore = Math.min(35, params.retentionRate * 38);
  const ratingScore = Math.min(20, (params.rating / 5) * 20);
  const qualScore = Math.min(20, (params.qualityScore / 100) * 20);
  const pricePenalty =
    params.priceRatioToWtp > 1.2 ? Math.min(25, (params.priceRatioToWtp - 1.2) * 35) : 0;

  const score = Math.max(
    0,
    Math.min(100, Math.round(convScore + retScore + ratingScore + qualScore - pricePenalty))
  );
  return {
    score,
    tier: score >= 70 ? 'strong' : score >= 45 ? 'moderate' : 'weak',
  };
}
