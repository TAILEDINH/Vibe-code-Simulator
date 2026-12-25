import benchmarksRaw from '../../../game-data/markets/real-world-benchmarks.json';
import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import { getDifficultyProfile } from './difficulty';
import { INDUSTRY_BY_ID, INDUSTRY_CATALOG, REGION_BY_ID } from './marketCatalog';
import { resolveTaxonomyMarketModifiers } from './marketTaxonomy';
import {
  isIndividualSegment,
  resolveBuyerUnitForScope,
  validateMarketEconomicsSanity,
  type MarketFourLayerEconomics,
  type MarketSanityCheckResult,
} from './marketUnits';
import type {
  CompetitorCompanyState,
  CustomerCohortFinancialBreakdown,
  DataSourceCitation,
  DifficultyId,
  GameComplexityAssessment,
  IndustryDefinition,
  MarketCellState,
  MarketFinancialOpportunity,
  MarketGrowthProjectionPoint,
  MarketGrowthSeriesPoint,
  MarketPricingModel,
  MarketResearchSectionCitations,
  MarketScorecardItem,
  MarketTaxonomySelection,
} from './types';

interface RegionScaleSpec {
  globalShareOfBuyers: number;
  purchasingPowerMult: number;
  softwareAdoptionRate: number;
  scopeDescriptionEn: string;
  scopeDescriptionVi: string;
  deduplicationNoteEn: string;
  deduplicationNoteVi: string;
}

interface OrganizationCohortSpec {
  id: string;
  labelEn: string;
  labelVi: string;
  staffRange: string;
  purchasingUnitEn: string;
  purchasingUnitVi: string;
  avgEligibleUsers: number;
  avgPaidSeats: number;
  priceMultiplier: number;
  purchaseFrequencyPerYear: number;
  activeIntentRate: number;
}

interface IndustryBenchmarkSpec {
  industryEconomicOutputGlobalUsd: number;
  globalSoftwareSpendingUsd: number;
  globalBuyerOrganizations: number;
  globalIndividualBuyers: number;
  annualGrowthRate: number;
  defaultPricingModel: MarketPricingModel;
  cohortWeights: Record<string, number>;
  sourceIds: string[];
  assumptionsEn: string;
  assumptionsVi: string;
}

interface CategoryEconomicsSpec {
  pricingModel: MarketPricingModel;
  pricingUnitEn: string;
  pricingUnitVi: string;
  serviceableCategoryShare: number;
  monthlyUnitPriceMultiplier: number;
  purchaseFrequencyPerYear: number;
  compatibleIndustryIds: string[];
  sourceIds: string[];
  isSyntheticProxy?: boolean;
}

interface BenchmarksBundle {
  schemaVersion: number;
  datasetVersion: string;
  referenceYear: number;
  lastUpdated: string;
  sources: DataSourceCitation[];
  regionScales: Record<string, RegionScaleSpec>;
  organizationCohorts: OrganizationCohortSpec[];
  industryBenchmarks: Record<string, IndustryBenchmarkSpec>;
  categoryEconomics: Record<string, CategoryEconomicsSpec>;
}

const BENCHMARKS = benchmarksRaw as unknown as BenchmarksBundle;

export const MARKET_BENCHMARK_DATASET_VERSION = BENCHMARKS.datasetVersion;
export const MARKET_BENCHMARK_REFERENCE_YEAR = BENCHMARKS.referenceYear;
export const MARKET_DATA_SOURCES: readonly DataSourceCitation[] = BENCHMARKS.sources;
export const MARKET_DATA_SOURCE_BY_ID: Record<string, DataSourceCitation> = Object.fromEntries(
  BENCHMARKS.sources.map((s) => [s.id, s])
);

export function getRegionScaleSpec(regionId: string): RegionScaleSpec {
  return (
    BENCHMARKS.regionScales[regionId] ??
    BENCHMARKS.regionScales.national ?? {
      globalShareOfBuyers: 0.05,
      purchasingPowerMult: 1.0,
      softwareAdoptionRate: 0.65,
      scopeDescriptionEn: 'Regional market scope',
      scopeDescriptionVi: 'Phạm vi thị trường khu vực',
      deduplicationNoteEn: 'Unique billing entities within selected geography.',
      deduplicationNoteVi: 'Đơn vị thanh toán duy nhất trong phạm vi địa lý.',
    }
  );
}

export function getIndustryBenchmark(industryId: string): IndustryBenchmarkSpec {
  return (
    BENCHMARKS.industryBenchmarks[industryId] ??
    BENCHMARKS.industryBenchmarks.website_dev_services
  );
}

export function getCategoryEconomics(categoryId: StudioIdeaCategory): CategoryEconomicsSpec {
  return BENCHMARKS.categoryEconomics[categoryId] ?? BENCHMARKS.categoryEconomics.website;
}

/**
 * Returns industries compatible with the selected product category (preferred first),
 * preventing nonsensical category × industry combinations while supporting all 10 Full Game categories.
 */
export function getCompatibleIndustriesForCategory(
  categoryId: StudioIdeaCategory
): IndustryDefinition[] {
  const catEcon = getCategoryEconomics(categoryId);
  const compatible = catEcon.compatibleIndustryIds
    .map((id) => INDUSTRY_BY_ID[id])
    .filter((i): i is IndustryDefinition => Boolean(i));
  return compatible.length > 0 ? compatible : [...INDUSTRY_CATALOG];
}

/**
 * Maps a UI customer segment ID onto its primary organization cohort ID for highlighting.
 */
function mapSegmentToCohortId(segmentId: string): string {
  switch (segmentId) {
    case 'individuals':
    case 'freelancers':
    case 'property_owners':
    case 'small_landlords':
      return 'individual_freelancer';
    case 'small_businesses':
    case 'professional_property_managers':
      return 'small_business';
    case 'medium_businesses':
      return 'medium_business';
    case 'enterprises':
      return 'enterprise';
    case 'large_property_companies':
      return 'large_business';
    default:
      return 'small_business';
  }
}

/**
 * Computes a realistic finite buyer population for a given industry × region × segment
 * strictly grounded in `real-world-benchmarks.json` (so International markets represent
 * genuinely broad worldwide populations rather than tiny 45K samples).
 */
/**
 * Computes a realistic finite buyer population for a given industry × region × segment
 * strictly separating individual buyers from business organizations.
 * NEVER mixes `globalBuyerOrganizations + globalIndividualBuyers` into one pool!
 */
export function estimateRealisticBuyerPopulation(params: {
  industryId: string;
  regionId: string;
  segmentId: string;
}): number {
  const ind = getIndustryBenchmark(params.industryId);
  const reg = getRegionScaleSpec(params.regionId);
  const cohortId = mapSegmentToCohortId(params.segmentId);

  if (isIndividualSegment(params.segmentId) || cohortId === 'individual_freelancer') {
    const regionalIndividuals = ind.globalIndividualBuyers * reg.globalShareOfBuyers;
    const indivSubShare =
      params.segmentId === 'freelancers' ? 0.35 : params.segmentId === 'small_landlords' ? 0.45 : 1.0;
    return Math.max(50, Math.round(regionalIndividuals * indivSubShare));
  }

  // Organization-only cohort normalization (never inflated by individual buyer counts!)
  const orgCohortKeys = [
    'micro_business',
    'small_business',
    'medium_business',
    'large_business',
    'enterprise',
    'multinational_group',
  ];
  const orgWeightSum = orgCohortKeys.reduce(
    (sum, key) => sum + (ind.cohortWeights[key] ?? 0),
    0
  );
  const rawWeight = ind.cohortWeights[cohortId] ?? 0.2;
  const normalizedOrgShare = orgWeightSum > 0 ? rawWeight / orgWeightSum : 0.25;
  const regionalOrgs = ind.globalBuyerOrganizations * reg.globalShareOfBuyers;
  return Math.max(10, Math.round(regionalOrgs * normalizedOrgShare));
}

/**
 * Builds industry-appropriate competitor allocations for unseeded or international cells
 * so Competition Analysis always reflects real rivals with separate customer vs revenue share.
 */
export function estimateDefaultCompetitorAllocations(params: {
  totalBuyers: number;
  industryId: string;
  competitors: Record<string, CompetitorCompanyState>;
}): Record<string, number> {
  const allComps = Object.values(params.competitors);
  if (allComps.length === 0) return {};

  // Pick 3–4 deterministic rivals with distinct quality/pricing tiers (low-cost vs leader vs enterprise)
  const picked = allComps.slice(0, Math.min(4, allComps.length));
  const shares = [0.24, 0.16, 0.11, 0.06];
  const alloc: Record<string, number> = {};
  let used = 0;
  picked.forEach((comp, idx) => {
    const share = shares[idx] ?? 0.05;
    const count = Math.min(params.totalBuyers - used, Math.round(params.totalBuyers * share));
    if (count > 0) {
      alloc[comp.id] = count;
      used += count;
    }
  });
  return alloc;
}

export interface MarketFinancialModelResult {
  pricingModel: MarketPricingModel;
  pricingUnitEn: string;
  pricingUnitVi: string;
  industryEconomicOutputUsd: number;
  financialOpportunity: MarketFinancialOpportunity;
  cohortBreakdowns: CustomerCohortFinancialBreakdown[];
  growthProjection: MarketGrowthProjectionPoint[];
  growthSeries: MarketGrowthSeriesPoint[];
  scorecard: MarketScorecardItem[];
  dataSources: DataSourceCitation[];
  sectionCitations: MarketResearchSectionCitations;
  taxonomyPathEn?: string;
  taxonomyPathVi?: string;
  taxonomyScopedKey: string;
  fourLayerEconomics: MarketFourLayerEconomics;
  sanityDiagnostics: MarketSanityCheckResult;
}

/**
 * Monetary-first market calculation engine.
 * - Strictly separates macro industry economic output from actual software/product spending.
 * - Separates purchasing entities (organizations) from eligible users/paid seats.
 * - Applies explicit pricing-model formulas (per-seat, per-business, individual, usage, per-project, one-time, hybrid).
 * - Applies strict taxonomy modifiers (hybrid tags use overlapFactor <= 1.0, never double-counting).
 * - Game project complexity NEVER inflates market size (TAM/SAM/SOM).
 */
export function computeMarketFinancialModel(params: {
  categoryId: StudioIdeaCategory;
  industryId: string;
  regionId: string;
  segmentId: string;
  cell: MarketCellState;
  difficulty: DifficultyId;
  proposedPriceUsd: number;
  reputation: number;
  taxonomySelection?: MarketTaxonomySelection;
  gameComplexity?: GameComplexityAssessment;
}): MarketFinancialModelResult {
  const taxMods = resolveTaxonomyMarketModifiers(params.categoryId, params.taxonomySelection);
  const indBench = getIndustryBenchmark(params.industryId);
  const catEcon = getCategoryEconomics(params.categoryId);
  const regScale = getRegionScaleSpec(params.regionId);
  const regDef = REGION_BY_ID[params.regionId];
  const diff = getDifficultyProfile(params.difficulty);
  const selectedCohortId = mapSegmentToCohortId(params.segmentId);

  const pricingModel = catEcon.pricingModel ?? indBench.defaultPricingModel;
  const basePriceUsd = Math.max(
    5,
    params.proposedPriceUsd * catEcon.monthlyUnitPriceMultiplier * taxMods.pricingMultiplier
  );

  // Macro industry economic output (CONTEXT ONLY — never software TAM!)
  const industryEconomicOutputUsd = Math.round(
    indBench.industryEconomicOutputGlobalUsd * regScale.globalShareOfBuyers * (regDef ? 1 : 1)
  );

  // Base total software spending anchor for this industry & geography
  // (Strictly independent of `gameComplexity`!)
  const rawAnchorSoftwareSpend =
    indBench.globalSoftwareSpendingUsd *
    regScale.globalShareOfBuyers *
    regScale.purchasingPowerMult;

  // Strictly separate individual buyer pool from business organization pool (NO cross-unit mixing!)
  const regionalIndividuals =
    indBench.globalIndividualBuyers * regScale.globalShareOfBuyers;
  const regionalOrganizations =
    indBench.globalBuyerOrganizations * regScale.globalShareOfBuyers;
  const orgWeightSum = BENCHMARKS.organizationCohorts
    .filter((c) => c.id !== 'individual_freelancer')
    .reduce((sum, c) => sum + (indBench.cohortWeights[c.id] ?? 0), 0);

  // Build non-overlapping cohort rows using explicit pricing-model math
  const rawCohorts: Array<CustomerCohortFinancialBreakdown & { rawAnnualSpend: number }> = [];
  let sumRawSpend = 0;

  for (const c of BENCHMARKS.organizationCohorts) {
    const weight = indBench.cohortWeights[c.id] ?? 0;
    if (weight <= 0) continue;

    const isIndiv = c.id === 'individual_freelancer';
    const rawCount = isIndiv
      ? Math.max(50, Math.round(regionalIndividuals))
      : Math.max(
          1,
          Math.round(regionalOrganizations * (orgWeightSum > 0 ? weight / orgWeightSum : 0.2))
        );
    const buyerOrganizations = isIndiv ? 0 : rawCount;
    const individualBuyers = isIndiv ? rawCount : 0;
    const buyerEntityCount = isIndiv ? individualBuyers : buyerOrganizations;

    const eligibleUsers = Math.round(buyerEntityCount * c.avgEligibleUsers);
    const avgPaidSeatsPerOrg = isIndiv ? 1 : c.avgPaidSeats;
    const expectedPaidSeats = isIndiv
      ? individualBuyers
      : Math.round(buyerOrganizations * avgPaidSeatsPerOrg);

    const cohortMonthlyUnitPrice = Math.round(basePriceUsd * c.priceMultiplier * 100) / 100;
    let rawAnnualSpend = 0;
    switch (pricingModel) {
      case 'per_seat_subscription':
        rawAnnualSpend = expectedPaidSeats * cohortMonthlyUnitPrice * 12;
        break;
      case 'per_business_subscription':
        rawAnnualSpend = buyerEntityCount * cohortMonthlyUnitPrice * 12;
        break;
      case 'individual_subscription':
        rawAnnualSpend = buyerEntityCount * Math.max(4, basePriceUsd * 0.55) * 12;
        break;
      case 'hybrid_subscription_usage':
        rawAnnualSpend =
          buyerEntityCount * cohortMonthlyUnitPrice * 12 +
          expectedPaidSeats * Math.max(2, cohortMonthlyUnitPrice * 0.22) * 12;
        break;
      case 'usage_based':
        rawAnnualSpend = expectedPaidSeats * Math.max(3, cohortMonthlyUnitPrice * 0.45) * 12;
        break;
      case 'per_project':
        rawAnnualSpend = buyerEntityCount * Math.max(120, cohortMonthlyUnitPrice * 18) * 1;
        break;
      case 'one_time_purchase':
        rawAnnualSpend =
          buyerEntityCount * Math.max(19, basePriceUsd * (isIndiv ? 1.2 : 4.5)) * 1;
        break;
    }

    const activeIntentBuyerCount = Math.max(
      1,
      Math.round(buyerEntityCount * c.activeIntentRate * Math.min(1.25, params.cell.activeDemandIndex))
    );

    sumRawSpend += rawAnnualSpend;
    rawCohorts.push({
      cohortId: c.id,
      labelEn: c.labelEn,
      labelVi: c.labelVi,
      staffRange: c.staffRange,
      buyerOrganizations,
      individualBuyers,
      eligibleUsers,
      avgPaidSeatsPerOrg,
      expectedPaidSeats,
      purchasingUnitEn: c.purchasingUnitEn,
      purchasingUnitVi: c.purchasingUnitVi,
      avgAnnualSpendPerBuyerUsd: 0,
      annualMarketSpendingUsd: 0,
      activeIntentBuyerCount,
      shareOfSpendingPct: 0,
      isSelectedSegment: c.id === selectedCohortId,
      rawAnnualSpend,
    });
  }

  // Reconcile cohort monetary totals cleanly to the verified benchmark anchor (capped strictly below macro industry output!)
  const isPureGameIndustry = params.industryId === 'game_industry';
  const maxAllowedSoftwareSpend = isPureGameIndustry
    ? industryEconomicOutputUsd
    : Math.round(industryEconomicOutputUsd * 0.18);
  const reconciledTotalSpending = Math.min(
    maxAllowedSoftwareSpend,
    Math.max(10_000, Math.round(rawAnchorSoftwareSpend))
  );
  const scaleFactor = sumRawSpend > 0 ? reconciledTotalSpending / sumRawSpend : 1;

  let totalActiveIntentBuyers = 0;
  let totalBuyersAllCohorts = 0;
  const cohortBreakdowns: CustomerCohortFinancialBreakdown[] = rawCohorts.map((row) => {
    const annualMarketSpendingUsd = Math.max(0, Math.round(row.rawAnnualSpend * scaleFactor));
    const entityCount = Math.max(1, row.buyerOrganizations + row.individualBuyers);
    totalActiveIntentBuyers += row.activeIntentBuyerCount;
    totalBuyersAllCohorts += entityCount;
    const avgAnnualSpendPerBuyerUsd =
      Math.round((annualMarketSpendingUsd / entityCount) * 100) / 100;
    const shareOfSpendingPct =
      reconciledTotalSpending > 0
        ? Math.round((annualMarketSpendingUsd / reconciledTotalSpending) * 1000) / 10
        : 0;
    return {
      cohortId: row.cohortId,
      labelEn: row.labelEn,
      labelVi: row.labelVi,
      staffRange: row.staffRange,
      buyerOrganizations: row.buyerOrganizations,
      individualBuyers: row.individualBuyers,
      eligibleUsers: row.eligibleUsers,
      avgPaidSeatsPerOrg: row.avgPaidSeatsPerOrg,
      expectedPaidSeats: row.expectedPaidSeats,
      purchasingUnitEn: row.purchasingUnitEn,
      purchasingUnitVi: row.purchasingUnitVi,
      avgAnnualSpendPerBuyerUsd,
      annualMarketSpendingUsd,
      activeIntentBuyerCount: row.activeIntentBuyerCount,
      shareOfSpendingPct,
      isSelectedSegment: row.isSelectedSegment,
    };
  });

  // Serviceable annual spending = category share × niche taxonomy share × difficulty accessibility
  // NOTE: `globalSoftwareSpendingUsd` ALREADY represents realized adopted software spend, so we do NOT
  // multiply by `regScale.softwareAdoptionRate` a second time!
  const serviceableAnnualSpendingUsd = Math.min(
    reconciledTotalSpending,
    Math.max(
      1_000,
      Math.round(
        reconciledTotalSpending *
          catEcon.serviceableCategoryShare *
          taxMods.nicheShareMultiplier *
          Math.min(1, diff.marketAccessibilityMult)
      )
    )
  );
  // Addressable spending capacity expands current realized spending to include unadopted regional headroom.
  const addressableAnnualSpendingCapacityUsd = Math.min(
    reconciledTotalSpending,
    Math.max(
      serviceableAnnualSpendingUsd,
      Math.round(serviceableAnnualSpendingUsd / Math.max(0.45, regScale.softwareAdoptionRate))
    )
  );
  const lowAnnualSpendingUsd = Math.max(1_000, Math.round(serviceableAnnualSpendingUsd * 0.78));
  const baseAnnualSpendingUsd = serviceableAnnualSpendingUsd;
  const highAnnualSpendingUsd = Math.min(
    maxAllowedSoftwareSpend,
    Math.round(serviceableAnnualSpendingUsd * 1.25)
  );

  // Obtainable annual revenue = realistic new-entrant share (never guaranteed!)
  const saturationPenalty = Math.max(0.22, 1 - params.cell.saturationRatio * 0.68);
  const repShare = Math.min(0.06, 0.008 + params.reputation * 0.0005);
  const obtainableAnnualRevenueUsd = Math.min(
    serviceableAnnualSpendingUsd,
    Math.max(
      500,
      Math.round(serviceableAnnualSpendingUsd * repShare * saturationPenalty)
    )
  );

  const growth = Math.max(0.01, indBench.annualGrowthRate + taxMods.growthRateDelta);
  const threeYearObtainableRevenueUsd = Math.round(
    obtainableAnnualRevenueUsd * (1 + (1 + growth) + Math.pow(1 + growth, 2))
  );

  const activeDemandAnnualSpendingUsd = Math.min(
    reconciledTotalSpending,
    Math.round(
      reconciledTotalSpending *
        Math.min(0.65, Math.max(0.14, 0.24 * params.cell.activeDemandIndex))
    )
  );

  const avgAnnualSpendPerBuyerUsd =
    totalBuyersAllCohorts > 0
      ? Math.round((reconciledTotalSpending / totalBuyersAllCohorts) * 100) / 100
      : 0;

  const isConsumerCategory =
    params.categoryId === 'mobile_app' || params.categoryId === 'game';
  const activeIntentBuyerUnitEn = isConsumerCategory
    ? params.categoryId === 'game'
      ? 'players evaluating purchases in next 12 months'
      : 'mobile users likely to subscribe in next 12 months'
    : 'businesses & professionals expected to evaluate solutions in next 12 months';
  const activeIntentBuyerUnitVi = isConsumerCategory
    ? params.categoryId === 'game'
      ? 'người chơi dự kiến mua trong 12 tháng tới'
      : 'người dùng di động có khả năng đăng ký trong 12 tháng tới'
    : 'doanh nghiệp & chuyên gia dự kiến đánh giá giải pháp trong 12 tháng tới';

  const growthProjection: MarketGrowthProjectionPoint[] = [1, 2, 3].map((yr) => ({
    year: BENCHMARKS.referenceYear + yr - 1,
    labelEn: `Year ${yr} (${BENCHMARKS.referenceYear + yr - 1})`,
    labelVi: `Năm ${yr} (${BENCHMARKS.referenceYear + yr - 1})`,
    projectedAnnualSpendingUsd: Math.round(reconciledTotalSpending * Math.pow(1 + growth, yr - 1)),
    projectedServiceableUsd: Math.round(serviceableAnnualSpendingUsd * Math.pow(1 + growth, yr - 1)),
  }));

  const uniqueSourceIds = Array.from(
    new Set([...indBench.sourceIds, ...catEcon.sourceIds, ...taxMods.sourceIds])
  );
  const dataSources = uniqueSourceIds
    .map((id) => MARKET_DATA_SOURCE_BY_ID[id])
    .filter((s): s is DataSourceCitation => Boolean(s));

  const sectionCitations: MarketResearchSectionCitations = {
    financial: uniqueSourceIds.filter((id) => Boolean(MARKET_DATA_SOURCE_BY_ID[id])).slice(0, 3),
    cohorts: uniqueSourceIds.filter((id) =>
      ['worldbank_ifc_msme_2024', 'eurostat_sbs_2024', 'us_sba_census_2024', 'oecd_sdbs_2024', 'newzoo_games_2025', 'itu_worldbank_digital_2025'].includes(id)
    ),
    competition: uniqueSourceIds.filter((id) => Boolean(MARKET_DATA_SOURCE_BY_ID[id])).slice(0, 2),
    taxonomy: taxMods.sourceIds.length > 0 ? taxMods.sourceIds : uniqueSourceIds.slice(0, 2),
  };

  const refYear = BENCHMARKS.referenceYear;
  const growthSeries: MarketGrowthSeriesPoint[] = [-2, -1, 0, 1, 2, 3].map((offset) => ({
    year: refYear + offset,
    kind: offset < 0 ? 'historical' : offset === 0 ? 'current' : 'forecast',
    annualSpendingUsd: Math.max(1000, Math.round(reconciledTotalSpending * Math.pow(1 + growth, offset))),
    serviceableUsd: Math.max(500, Math.round(serviceableAnnualSpendingUsd * Math.pow(1 + growth, offset))),
  }));

  const demandScore = Math.max(10, Math.min(100, Math.round(params.cell.activeDemandIndex * 75)));
  const headroomScore = Math.max(10, Math.min(100, Math.round((1 - params.cell.saturationRatio) * 100)));
  const regFloor = params.cell.regulatoryComplianceFloor;
  const entryFeasibility = Math.max(12, Math.min(96, Math.round(100 - regFloor * 0.65 - params.cell.saturationRatio * 28)));
  const accessScore = Math.max(15, Math.min(96, Math.round(regScale.softwareAdoptionRate * 100 * Math.min(1, diff.marketAccessibilityMult))));
  const pricingScore = Math.max(15, Math.min(96, Math.round(Math.min(100, 42 + (1 - Math.min(1.2, params.cell.priceSensitivity) * 0.4) * 58))));
  const growthScore = Math.max(15, Math.min(98, Math.round(25 + Math.min(0.24, growth) * 300)));
  const confidenceScore = 78;

  const toneFor = (v: number): MarketScorecardItem['tone'] =>
    v >= 72 ? 'emerald' : v >= 56 ? 'cyan' : v >= 42 ? 'amber' : 'coral';

  const scorecard: MarketScorecardItem[] = [
    {
      id: 'demand',
      labelEn: 'Market Demand',
      labelVi: 'Nhu cầu thị trường',
      score: demandScore,
      tone: toneFor(demandScore),
      basisEn: `Demand index ${(params.cell.activeDemandIndex).toFixed(2)}× baseline`,
      basisVi: `Chỉ số nhu cầu ${(params.cell.activeDemandIndex).toFixed(2)}× mức cơ sở`,
    },
    {
      id: 'competition_headroom',
      labelEn: 'Competition Headroom',
      labelVi: 'Dư địa cạnh tranh',
      score: headroomScore,
      tone: headroomScore >= 55 ? 'emerald' : 'violet',
      basisEn: `${Math.round((1 - params.cell.saturationRatio) * 100)}% of buyer pool currently unserved`,
      basisVi: `${Math.round((1 - params.cell.saturationRatio) * 100)}% tập khách hàng chưa bị chiếm lĩnh`,
    },
    {
      id: 'entry_feasibility',
      labelEn: 'Entry Feasibility',
      labelVi: 'Khả năng gia nhập',
      score: entryFeasibility,
      tone: toneFor(entryFeasibility),
      basisEn: `Derived from compliance floor (${regFloor}) & saturation`,
      basisVi: `Tính từ chuẩn tuân thủ (${regFloor}) & mức bão hòa`,
    },
    {
      id: 'customer_accessibility',
      labelEn: 'Customer Accessibility',
      labelVi: 'Tiếp cận khách hàng',
      score: accessScore,
      tone: 'cyan',
      basisEn: `${Math.round(regScale.softwareAdoptionRate * 100)}% regional digital adoption`,
      basisVi: `${Math.round(regScale.softwareAdoptionRate * 100)}% mức độ số hóa khu vực`,
    },
    {
      id: 'pricing_opportunity',
      labelEn: 'Pricing Opportunity',
      labelVi: 'Dư địa định giá',
      score: pricingScore,
      tone: 'violet',
      basisEn: `Price sensitivity ${params.cell.priceSensitivity.toFixed(2)}×`,
      basisVi: `Độ nhạy giá ${params.cell.priceSensitivity.toFixed(2)}×`,
    },
    {
      id: 'growth_outlook',
      labelEn: 'Growth Outlook',
      labelVi: 'Triển vọng tăng trưởng',
      score: growthScore,
      tone: growthScore >= 60 ? 'emerald' : 'amber',
      basisEn: `+${(growth * 100).toFixed(1)}%/yr projected industry growth`,
      basisVi: `Dự báo tăng trưởng +${(growth * 100).toFixed(1)}%/năm`,
    },
    {
      id: 'data_confidence',
      labelEn: 'Data Confidence',
      labelVi: 'Độ tin cậy dữ liệu',
      score: confidenceScore,
      tone: 'amber',
      basisEn: `${uniqueSourceIds.length} bundled references (adjusted by research depth)`,
      basisVi: `${uniqueSourceIds.length} nguồn dữ liệu tham chiếu`,
    },
  ];

  // Build explicit 4-Layer Economics & Sanity Check for the selected segment
  const unitInfo = resolveBuyerUnitForScope({
    categoryId: params.categoryId,
    segmentId: params.segmentId,
  });
  const selectedCohortRow =
    cohortBreakdowns.find((c) => c.isSelectedSegment) ?? cohortBreakdowns[0];
  const eligibleBuyers = selectedCohortRow
    ? Math.max(1, selectedCohortRow.buyerOrganizations + selectedCohortRow.individualBuyers)
    : Math.max(1, estimateRealisticBuyerPopulation({
        industryId: params.industryId,
        regionId: params.regionId,
        segmentId: params.segmentId,
      }));
  const servedBuyers = Math.min(eligibleBuyers, Math.round(eligibleBuyers * Math.max(0, Math.min(1, params.cell.saturationRatio))));
  const addressableCapacityAnnualUsd = selectedCohortRow
    ? Math.max(1_000, Math.round(selectedCohortRow.annualMarketSpendingUsd * Math.max(0.25, catEcon.serviceableCategoryShare) * taxMods.nicheShareMultiplier))
    : serviceableAnnualSpendingUsd;
  const penetrationFactor = Math.max(0.25, Math.min(0.95, 0.45 + params.cell.saturationRatio * 0.45));
  const actualSpendingAnnualUsd = Math.round(addressableCapacityAnnualUsd * penetrationFactor);
  const remainingAddressableAnnualUsd = Math.max(0, addressableCapacityAnnualUsd - actualSpendingAnnualUsd);
  const fourLayerEconomics: MarketFourLayerEconomics = {
    spendingCategory: params.categoryId,
    buyerUnit: unitInfo.unit,
    buyerUnitLabelEn: unitInfo.labelEn,
    buyerUnitLabelVi: unitInfo.labelVi,
    eligibleBuyers,
    servedBuyers,
    paidSeatsCount:
      unitInfo.unit === 'business_organization' && selectedCohortRow
        ? selectedCohortRow.expectedPaidSeats
        : undefined,
    addressableSpendingCapacityAnnualUsd: addressableCapacityAnnualUsd,
    actualMarketSpendingAnnualUsd: actualSpendingAnnualUsd,
    remainingAddressableSpendingAnnualUsd: remainingAddressableAnnualUsd,
    marketPenetrationPct:
      addressableCapacityAnnualUsd > 0
        ? Math.round((actualSpendingAnnualUsd / addressableCapacityAnnualUsd) * 1000) / 10
        : 0,
    impliedAnnualSpendPerEligibleBuyerUsd:
      Math.round((addressableCapacityAnnualUsd / eligibleBuyers) * 100) / 100,
    impliedDailySpendPerEligibleBuyerUsd:
      Math.round((addressableCapacityAnnualUsd / eligibleBuyers / 360) * 10000) / 10000,
  };
  const sanityDiagnostics = validateMarketEconomicsSanity(fourLayerEconomics);

  return {
    pricingModel,
    pricingUnitEn: catEcon.pricingUnitEn,
    pricingUnitVi: catEcon.pricingUnitVi,
    industryEconomicOutputUsd,
    financialOpportunity: {
      totalAnnualMarketSpendingUsd: reconciledTotalSpending,
      serviceableAnnualSpendingUsd,
      addressableAnnualSpendingCapacityUsd,
      lowAnnualSpendingUsd,
      baseAnnualSpendingUsd,
      highAnnualSpendingUsd,
      isSyntheticProxyBenchmark: Boolean(catEcon.isSyntheticProxy),
      obtainableAnnualRevenueUsd,
      threeYearObtainableRevenueUsd,
      activeDemandAnnualSpendingUsd,
      activeIntentBuyerCount: totalActiveIntentBuyers,
      activeIntentBuyerUnitEn,
      activeIntentBuyerUnitVi,
      avgAnnualSpendPerBuyerUsd,
      annualGrowthRatePct: Math.round(growth * 1000) / 10,
      industryEconomicOutputUsd,
      assumptionsEn: indBench.assumptionsEn,
      assumptionsVi: indBench.assumptionsVi,
      deduplicationNoteEn: regScale.deduplicationNoteEn,
      deduplicationNoteVi: regScale.deduplicationNoteVi,
    },
    cohortBreakdowns,
    growthProjection,
    growthSeries,
    scorecard,
    dataSources,
    sectionCitations,
    taxonomyPathEn: taxMods.pathEn || undefined,
    taxonomyPathVi: taxMods.pathVi || undefined,
    taxonomyScopedKey: taxMods.scopedKey,
    fourLayerEconomics,
    sanityDiagnostics,
  };
}
