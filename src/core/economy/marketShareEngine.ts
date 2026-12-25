import type { GameState } from '../../types/game';
import { roundUsd } from '../finance/accountingService';
import type { ProductRecord } from '../products/productRegistry';
import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import {
  computeMarketFinancialModel,
  estimateRealisticBuyerPopulation,
  getRegionScaleSpec,
} from './marketBenchmarks';
import {
  CUSTOMER_SEGMENT_BY_ID,
  INDUSTRY_BY_ID,
  REGION_BY_ID,
  resolveDefaultMarketForCategory,
} from './marketCatalog';
import { getEffectiveCompetitorMonthlyPriceUsd } from './marketEngine';
import { ensureOrFindMarketCell } from './marketResearch';
import { classifyTransactionForTax, getTaxJurisdiction } from './taxEngine';
import type {
  CompetitorCompanyState,
  MarketCellState,
  MarketResearchReport,
  MarketShareHistoryPoint,
  WorldEconomyState,
} from './types';

export type MarketSharePeriod = 'monthly' | 'quarterly' | 'annual' | 'trailing_12m';

export const MARKET_SHARE_PERIOD_SPEC: Record<
  MarketSharePeriod,
  { days: number; months: number; yearFactor: number; labelEn: string; labelVi: string }
> = {
  monthly: { days: 30, months: 1, yearFactor: 1 / 12, labelEn: 'Monthly (30d)', labelVi: 'Tháng (30n)' },
  quarterly: { days: 90, months: 3, yearFactor: 1 / 4, labelEn: 'Quarterly (90d)', labelVi: 'Quý (90n)' },
  annual: { days: 360, months: 12, yearFactor: 1, labelEn: 'Annual (360d)', labelVi: 'Năm (360n)' },
  trailing_12m: { days: 360, months: 12, yearFactor: 1, labelEn: 'Trailing 12M', labelVi: '12 tháng gần nhất' },
};

export interface MarketDistributionSlice {
  id: string;
  labelEn: string;
  labelVi: string;
  kind: 'player' | 'player_other' | 'competitor' | 'other_competitors' | 'remaining_market';
  revenueUsd: number;
  sharePct: number;
  color: string;
  dataOrigin: 'actual_ledger' | 'simulated' | 'benchmark_estimate' | 'residual';
  customers?: number;
}

export interface MarketCompetitorDetail {
  id: string;
  rank: number;
  name: string;
  isPlayer: boolean;
  isCurrentProduct: boolean;
  categoryLabelEn: string;
  categoryLabelVi: string;
  positioningEn: string;
  positioningVi: string;
  pricingUsd: number;
  pricingModelEn: string;
  pricingModelVi: string;
  customers: number;
  periodRevenueUsd: number;
  revenueSharePct: number;
  customerSharePct: number;
  shareDeltaPp: number | null;
  dataOrigin: 'actual_ledger' | 'simulated' | 'benchmark_estimate';
  sourceNoteEn?: string;
  sourceNoteVi?: string;
}

export interface MarketShareTrendPoint {
  id: string;
  day: number;
  label: string;
  playerSharePct: number;
  competitorSharesPct: Record<string, number>;
  relevantMarketSpendingUsd: number;
  sourceKind: 'simulated' | 'benchmark_baseline';
}

export interface ProductMarketShareSnapshot {
  status: 'ready' | 'pre_launch' | 'unavailable';
  unavailableReasonEn?: string;
  unavailableReasonVi?: string;
  productId: string;
  productTitle: string;
  productCategory: StudioIdeaCategory;
  period: MarketSharePeriod;
  periodDays: number;
  marketId: string;
  marketScopeLabelEn: string;
  marketScopeLabelVi: string;
  industryId: string;
  regionId: string;
  segmentId: string;
  observedDaysInPeriod: number;
  isImmaturePeriod: boolean;
  // Monetary overview (always rendered OUTSIDE the donut chart!)
  totalRelevantMarketSpendingUsd: number;
  addressableSpendingCapacityPeriodUsd?: number;
  addressableMarketPenetrationPct?: number;
  playerProductRevenueUsd: number;
  otherPlayerProductsRevenueUsd: number;
  knownCompetitorRevenueUsd: number;
  remainingMarketOpportunityUsd: number;
  customerTransferTotals?: {
    fromUnserved: number;
    fromCompetitors: number;
    fromExpansion: number;
    churned: number;
  };
  // Primary & supplementary share metrics
  revenueSharePct: number;
  portfolioRevenueSharePct: number;
  compatiblePlayerProductsCount: number;
  customerSharePct: number;
  eligiblePayingMarketCustomers: number;
  playerPayingCustomers: number;
  paidSeatSharePct: number | null;
  // Distribution & consistency guard
  slices: MarketDistributionSlice[];
  hasDataInconsistency: boolean;
  inconsistencyMessageEn?: string;
  inconsistencyMessageVi?: string;
  // Ranking & competitors
  playerRank: number;
  totalRankedParticipants: number;
  competitors: MarketCompetitorDetail[];
  // Historical trend & percentage-point change
  trendPoints: MarketShareTrendPoint[];
  previousSharePct: number | null;
  shareChangePercentagePoints: number | null;
  relativeShareGrowthPct: number | null;
  revenueGrowthPct: number | null;
  marketGrowthRatePct: number | null;
  // Provenance
  linkedReportId: string | null;
  benchmarkYear: number | null;
  hasSimulatedCompetitors: boolean;
  residualDisclosureEn: string;
  residualDisclosureVi: string;
}

const COMPETITOR_COLORS = ['#8b5cf6', '#6366f1', '#3b82f6', '#06b6d4'];

const ARCHETYPE_LABELS: Record<CompetitorCompanyState['archetype'], { en: string; vi: string }> = {
  market_leader: { en: 'Market Leader', vi: 'Dẫn đầu thị trường' },
  low_cost: { en: 'Cost Leader', vi: 'Giá cạnh tranh' },
  premium_specialist: { en: 'Premium Specialist', vi: 'Chuyên gia cao cấp' },
  innovative_startup: { en: 'Innovative Challenger', vi: 'Startup đột phá' },
  enterprise_focused: { en: 'Enterprise Focus', vi: 'Tập trung Enterprise' },
  regional_specialist: { en: 'Regional Specialist', vi: 'Chuyên biệt khu vực' },
};

function round2(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

function parseDayKeyUtcMs(dayKey: string): number {
  const parts = String(dayKey || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 0;
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

export function resolveProductMarketIds(
  state: GameState,
  product: ProductRecord
): {
  marketId: string;
  industryId: string;
  regionId: string;
  segmentId: string;
  linkedReport: MarketResearchReport | null;
} {
  const reports = state.economy?.researchReports ?? [];
  const linkedReport =
    (product.researchReportId
      ? reports.find((r) => r.id === product.researchReportId && r.status === 'completed')
      : undefined) ??
    (product.targetMarketId
      ? reports.find((r) => r.marketId === product.targetMarketId && r.status === 'completed')
      : undefined) ??
    null;

  if (product.targetMarketId && product.targetIndustryId && product.targetRegionId && product.targetSegmentId) {
    return {
      marketId: product.targetMarketId,
      industryId: product.targetIndustryId,
      regionId: product.targetRegionId,
      segmentId: product.targetSegmentId,
      linkedReport,
    };
  }

  if (linkedReport) {
    return {
      marketId: linkedReport.marketId,
      industryId: linkedReport.industryId,
      regionId: linkedReport.regionId,
      segmentId: linkedReport.segmentId,
      linkedReport,
    };
  }

  const def = resolveDefaultMarketForCategory(product.category || product.productType);
  return {
    marketId: product.targetMarketId || def.marketId,
    industryId: product.targetIndustryId || def.industryId,
    regionId: product.targetRegionId || def.regionId,
    segmentId: product.targetSegmentId || def.segmentId,
    linkedReport: null,
  };
}

/**
 * Computes recognized revenue for a single product over the exact requested day window.
 * Strictly avoids silently annualizing immature products.
 */
export function getProductRecognizedRevenueForPeriod(params: {
  state: GameState;
  product: ProductRecord;
  periodDays: number;
}): { revenueUsd: number; observedDaysInPeriod: number; usedFallbackHistory: boolean } {
  const { state, product, periodDays } = params;
  const jurisdiction = getTaxJurisdiction(state.economy?.tax?.jurisdictionId ?? 'jurisdiction_normal');
  const txs = (state.financialLedger?.transactions ?? []).filter(
    (tx) =>
      tx.productId &&
      (tx.productId === product.productId || tx.productId === product.sourceProjectId) &&
      classifyTransactionForTax(tx, jurisdiction) === 'revenue'
  );

  const daysLive = Math.max(0, product.businessMetrics?.daysLive ?? 0);
  const observedDaysInPeriod = Math.min(periodDays, Math.max(daysLive, txs.length > 0 ? 1 : 0));

  if (txs.length > 0) {
    const dayMsList = txs.map((t) => parseDayKeyUtcMs(t.dayKey)).filter((m) => m > 0);
    const maxDayMs = Math.max(
      state.gameClock?.simEpochMs ?? 0,
      dayMsList.length > 0 ? Math.max(...dayMsList) : 0
    );
    const cutoffMs = maxDayMs - (periodDays - 1) * 86_400_000;
    const sum = txs
      .filter((t) => {
        const ms = parseDayKeyUtcMs(t.dayKey);
        return ms === 0 || ms >= cutoffMs;
      })
      .reduce((acc, t) => acc + t.amountUsd, 0);
    return {
      revenueUsd: roundUsd(sum),
      observedDaysInPeriod,
      usedFallbackHistory: false,
    };
  }

  // Fallback strictly to actual daily history inside the same window (never extrapolates!)
  const history = product.businessMetrics?.dailyHistory ?? [];
  if (history.length > 0) {
    const slice = history.slice(-periodDays);
    const sum = slice.reduce((acc, h) => acc + (h.cashCollectedUsd ?? h.revenue ?? 0), 0);
    return {
      revenueUsd: roundUsd(sum),
      observedDaysInPeriod: Math.min(periodDays, slice.length),
      usedFallbackHistory: true,
    };
  }

  return {
    revenueUsd: 0,
    observedDaysInPeriod,
    usedFallbackHistory: false,
  };
}

function computeDynamicRelevantMarketSpending(params: {
  economy: WorldEconomyState;
  product: ProductRecord;
  marketId: string;
  industryId: string;
  regionId: string;
  segmentId: string;
  linkedReport: MarketResearchReport | null;
  cell: MarketCellState;
  period: MarketSharePeriod;
}): { spendingUsd: number; baselineAnnualUsd: number; growthRatePct: number | null; benchmarkYear: number | null } {
  const { period, linkedReport, cell, product, industryId, regionId, segmentId } = params;
  const spec = MARKET_SHARE_PERIOD_SPEC[period];

  const baselineAnnualUsd =
    linkedReport?.financialOpportunity?.serviceableAnnualSpendingUsd &&
    linkedReport.financialOpportunity.serviceableAnnualSpendingUsd > 0
      ? linkedReport.financialOpportunity.serviceableAnnualSpendingUsd
      : (() => {
          const model = computeMarketFinancialModel({
            categoryId: product.category,
            industryId,
            regionId,
            segmentId,
            cell,
            difficulty: params.economy.difficulty,
            proposedPriceUsd: product.businessMetrics?.pricingUsd ?? cell.willingnessToPayUsd,
            reputation: 50,
          });
          return model.financialOpportunity.serviceableAnnualSpendingUsd;
        })();

  if (baselineAnnualUsd <= 0) {
    return { spendingUsd: 0, baselineAnnualUsd: 0, growthRatePct: null, benchmarkYear: null };
  }

  const basePop = Math.max(
    1,
    linkedReport?.tam && linkedReport.tam > 0
      ? linkedReport.tam
      : estimateRealisticBuyerPopulation({ industryId, regionId, segmentId })
  );
  const regScale = getRegionScaleSpec(regionId);
  const baseAdoption = Math.max(0.35, regScale.softwareAdoptionRate);
  const currentAdoption = Math.max(0.25, Math.min(0.98, cell.marketAdoptionRate ?? baseAdoption));
  const adoptionScale = Math.max(0.6, Math.min(1.65, currentAdoption / baseAdoption));
  const popScale = Math.max(0.25, Math.min(4.0, cell.totalPotentialCustomers / basePop));
  const demandScale = Math.max(0.35, Math.min(2.2, cell.activeDemandIndex / 0.8));
  const dynamicAnnualUsd = baselineAnnualUsd * popScale * demandScale * adoptionScale;

  const growthRatePct =
    linkedReport?.financialOpportunity?.annualGrowthRatePct ??
    round2(cell.growthTrend * 360 * 100);

  return {
    spendingUsd: roundUsd(dynamicAnnualUsd * spec.yearFactor),
    baselineAnnualUsd: roundUsd(dynamicAnnualUsd),
    growthRatePct,
    benchmarkYear: linkedReport?.referenceYear ?? null,
  };
}

/**
 * Builds the complete, authoritative Market Share & Competitive Positioning snapshot
 * for a single product over a selected reporting period.
 */
export function buildProductMarketShareSnapshot(params: {
  state: GameState;
  product: ProductRecord;
  period: MarketSharePeriod;
}): ProductMarketShareSnapshot {
  const { state, product, period } = params;
  const spec = MARKET_SHARE_PERIOD_SPEC[period];
  const ids = resolveProductMarketIds(state, product);
  const ind = INDUSTRY_BY_ID[ids.industryId];
  const reg = REGION_BY_ID[ids.regionId];
  const seg = CUSTOMER_SEGMENT_BY_ID[ids.segmentId];
  const marketScopeLabelEn = `${ind?.nameEn ?? ids.industryId} · ${reg?.nameEn ?? ids.regionId} · ${seg?.nameEn ?? ids.segmentId}`;
  const marketScopeLabelVi = `${ind?.nameVi ?? ids.industryId} · ${reg?.nameVi ?? ids.regionId} · ${seg?.nameVi ?? ids.segmentId}`;

  const emptyBase = {
    productId: product.productId,
    productTitle: product.title,
    productCategory: product.category,
    period,
    periodDays: spec.days,
    marketId: ids.marketId,
    marketScopeLabelEn,
    marketScopeLabelVi,
    industryId: ids.industryId,
    regionId: ids.regionId,
    segmentId: ids.segmentId,
    observedDaysInPeriod: 0,
    isImmaturePeriod: true,
    totalRelevantMarketSpendingUsd: 0,
    playerProductRevenueUsd: 0,
    otherPlayerProductsRevenueUsd: 0,
    knownCompetitorRevenueUsd: 0,
    remainingMarketOpportunityUsd: 0,
    revenueSharePct: 0,
    portfolioRevenueSharePct: 0,
    compatiblePlayerProductsCount: 1,
    customerSharePct: 0,
    eligiblePayingMarketCustomers: 0,
    playerPayingCustomers: 0,
    paidSeatSharePct: null,
    slices: [],
    hasDataInconsistency: false,
    playerRank: 0,
    totalRankedParticipants: 0,
    competitors: [],
    trendPoints: [],
    previousSharePct: null,
    shareChangePercentagePoints: null,
    relativeShareGrowthPct: null,
    revenueGrowthPct: null,
    marketGrowthRatePct: null,
    linkedReportId: ids.linkedReport?.id ?? null,
    benchmarkYear: ids.linkedReport?.referenceYear ?? null,
    hasSimulatedCompetitors: false,
    residualDisclosureEn: 'Represents uncaptured, untracked, or unserved market spending in this scope.',
    residualDisclosureVi: 'Đại diện phần chi tiêu chưa được khai thác hoặc chưa theo dõi trong phạm vi thị trường này.',
  };

  // Pre-launch / archived check: never display a fabricated 0% competing share!
  if (!state.economy || product.currentStatus === 'archived' || !product.businessMetrics) {
    return {
      ...emptyBase,
      status: 'pre_launch',
      unavailableReasonEn: 'Product has not launched into an active market yet.',
      unavailableReasonVi: 'Sản phẩm chưa ra mắt trên thị trường hoạt động.',
    };
  }

  const cell =
    state.economy.markets[ids.marketId] ??
    ensureOrFindMarketCell(state.economy, ids.industryId, ids.regionId, ids.segmentId);

  const marketDenom = computeDynamicRelevantMarketSpending({
    economy: state.economy,
    product,
    marketId: ids.marketId,
    industryId: ids.industryId,
    regionId: ids.regionId,
    segmentId: ids.segmentId,
    linkedReport: ids.linkedReport,
    cell,
    period,
  });

  if (marketDenom.spendingUsd <= 0) {
    return {
      ...emptyBase,
      status: 'unavailable',
      unavailableReasonEn: 'Relevant market spending denominator is unavailable or zero.',
      unavailableReasonVi: 'Dữ liệu quy mô chi tiêu thị trường không khả dụng hoặc bằng 0.',
    };
  }

  const totalRelevantMarketSpendingUsd = marketDenom.spendingUsd;

  // Player product recognized revenue (strictly period-matched)
  const playerRevRes = getProductRecognizedRevenueForPeriod({
    state,
    product,
    periodDays: spec.days,
  });
  const playerProductRevenueUsd = playerRevRes.revenueUsd;

  // Other non-archived player products serving the EXACT same compatible marketId
  const compatibleProducts = (state.productRegistry ?? []).filter((p) => {
    if (p.currentStatus === 'archived' || !p.businessMetrics) return false;
    const pIds = resolveProductMarketIds(state, p);
    return pIds.marketId === ids.marketId;
  });

  let otherPlayerProductsRevenueUsd = 0;
  for (const op of compatibleProducts) {
    if (op.productId === product.productId) continue;
    const opRev = getProductRecognizedRevenueForPeriod({
      state,
      product: op,
      periodDays: spec.days,
    });
    otherPlayerProductsRevenueUsd += opRev.revenueUsd;
  }
  otherPlayerProductsRevenueUsd = roundUsd(otherPlayerProductsRevenueUsd);

  // Competitor period revenues from live cell state
  const historyForMarket = (state.economy.marketShareHistory ?? [])
    .filter((h) => h.marketId === ids.marketId)
    .sort((a, b) => a.day - b.day);
  const prevHistoryPoint =
    historyForMarket.length >= 2
      ? historyForMarket[historyForMarket.length - 2]
      : historyForMarket.length === 1
      ? historyForMarket[0]
      : null;

  const rawCompetitorEntries = Object.entries(cell.competitorCustomersById)
    .map(([cid, customers]) => {
      const comp = state.economy!.competitors[cid];
      if (!comp || customers <= 0) return null;
      const effectivePrice = getEffectiveCompetitorMonthlyPriceUsd(comp, cell);
      const periodRevenueUsd = roundUsd(customers * effectivePrice * spec.months);
      return { cid, comp, customers, periodRevenueUsd, effectivePrice };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.periodRevenueUsd - a.periodRevenueUsd);

  const knownCompetitorRevenueUsd = roundUsd(
    rawCompetitorEntries.reduce((sum, e) => sum + e.periodRevenueUsd, 0)
  );
  const totalClaimedUsd = roundUsd(
    playerProductRevenueUsd + otherPlayerProductsRevenueUsd + knownCompetitorRevenueUsd
  );

  // Strict Data Inconsistency Guard: never silently normalize negative residual!
  const hasDataInconsistency = totalClaimedUsd > totalRelevantMarketSpendingUsd + 0.01;
  const remainingMarketOpportunityUsd = hasDataInconsistency
    ? 0
    : roundUsd(Math.max(0, totalRelevantMarketSpendingUsd - totalClaimedUsd));

  const pctOfMarket = (usd: number) =>
    totalRelevantMarketSpendingUsd > 0
      ? round2((usd / totalRelevantMarketSpendingUsd) * 100)
      : 0;

  const revenueSharePct = pctOfMarket(playerProductRevenueUsd);
  const portfolioRevenueSharePct = pctOfMarket(playerProductRevenueUsd + otherPlayerProductsRevenueUsd);

  // Separate Layer 2 (Addressable Spending Capacity) vs Layer 3 (Actual Market Spending)
  const addressableAnnualBase =
    cell.addressableSpendingCapacityAnnualUsd && cell.addressableSpendingCapacityAnnualUsd > 0
      ? cell.addressableSpendingCapacityAnnualUsd
      : ids.linkedReport?.fourLayerEconomics?.addressableSpendingCapacityAnnualUsd &&
        ids.linkedReport.fourLayerEconomics.addressableSpendingCapacityAnnualUsd > 0
      ? ids.linkedReport.fourLayerEconomics.addressableSpendingCapacityAnnualUsd
      : Math.round((totalRelevantMarketSpendingUsd / spec.yearFactor) * 1.25);
  const addressableSpendingCapacityPeriodUsd = Math.max(
    totalRelevantMarketSpendingUsd,
    roundUsd(addressableAnnualBase * spec.yearFactor)
  );
  const addressableMarketPenetrationPct =
    addressableSpendingCapacityPeriodUsd > 0
      ? round2((playerProductRevenueUsd / addressableSpendingCapacityPeriodUsd) * 100)
      : 0;

  // Aggregate real customer transfer history from cell log (strictly atomic provenance)
  const customerTransferTotals = (cell.customerTransferLog ?? [])
    .filter((entry) => entry.productId === product.productId)
    .reduce(
      (acc, entry) => ({
        fromUnserved: acc.fromUnserved + entry.acquiredFromUnserved,
        fromCompetitors:
          acc.fromCompetitors +
          Object.values(entry.switchedFromCompetitorsById ?? {}).reduce((s, n) => s + n, 0),
        fromExpansion: acc.fromExpansion + entry.acquiredFromMarketExpansion,
        churned: acc.churned + entry.churnedCustomers,
      }),
      { fromUnserved: 0, fromCompetitors: 0, fromExpansion: 0, churned: 0 }
    );

  // Supplementary Customer Share (strictly payingCustomers, NEVER visitors/free activeUsers)
  const eligiblePayingMarketCustomers = Math.max(1, cell.totalPotentialCustomers);
  const playerPayingCustomers = Math.max(0, product.businessMetrics.payingCustomers ?? 0);
  const customerSharePct = round2((playerPayingCustomers / eligiblePayingMarketCustomers) * 100);

  // Build 100% Market Distribution Slices
  const slices: MarketDistributionSlice[] = [];
  if (!hasDataInconsistency) {
    slices.push({
      id: `player:${product.productId}`,
      labelEn: product.title,
      labelVi: product.title,
      kind: 'player',
      revenueUsd: playerProductRevenueUsd,
      sharePct: revenueSharePct,
      color: '#10b981',
      dataOrigin: 'actual_ledger',
      customers: playerPayingCustomers,
    });

    if (otherPlayerProductsRevenueUsd > 0) {
      slices.push({
        id: 'player:other_portfolio',
        labelEn: 'Other Own Products',
        labelVi: 'SP khác của bạn',
        kind: 'player_other',
        revenueUsd: otherPlayerProductsRevenueUsd,
        sharePct: pctOfMarket(otherPlayerProductsRevenueUsd),
        color: '#14b8a6',
        dataOrigin: 'actual_ledger',
      });
    }

    const topCompetitors = rawCompetitorEntries.slice(0, 4);
    const otherCompetitors = rawCompetitorEntries.slice(4);

    topCompetitors.forEach((entry, idx) => {
      slices.push({
        id: `comp:${entry.cid}`,
        labelEn: entry.comp.name,
        labelVi: entry.comp.name,
        kind: 'competitor',
        revenueUsd: entry.periodRevenueUsd,
        sharePct: pctOfMarket(entry.periodRevenueUsd),
        color: COMPETITOR_COLORS[idx % COMPETITOR_COLORS.length],
        dataOrigin: 'simulated',
        customers: entry.customers,
      });
    });

    if (otherCompetitors.length > 0) {
      const otherCompRev = roundUsd(
        otherCompetitors.reduce((s, e) => s + e.periodRevenueUsd, 0)
      );
      slices.push({
        id: 'comp:other_group',
        labelEn: `Other Competitors (${otherCompetitors.length})`,
        labelVi: `Đối thủ khác (${otherCompetitors.length})`,
        kind: 'other_competitors',
        revenueUsd: otherCompRev,
        sharePct: pctOfMarket(otherCompRev),
        color: '#a78bfa',
        dataOrigin: 'simulated',
        customers: otherCompetitors.reduce((s, e) => s + e.customers, 0),
      });
    }

    if (remainingMarketOpportunityUsd > 0) {
      slices.push({
        id: 'market:remaining',
        labelEn: 'Remaining / Unserved Market',
        labelVi: 'Thị trường còn lại / Chưa khai thác',
        kind: 'remaining_market',
        revenueUsd: remainingMarketOpportunityUsd,
        sharePct: 0, // filled by exact residual reconciliation below
        color: '#f59e0b',
        dataOrigin: 'residual',
        customers: cell.unservedCustomers,
      });
    }

    // Reconcile rounding so slice sum equals EXACTLY 100.00%
    if (slices.length > 0) {
      const nonLastSum = slices
        .slice(0, -1)
        .reduce((sum, s) => sum + s.sharePct, 0);
      slices[slices.length - 1].sharePct = round2(Math.max(0, 100 - nonLastSum));
    }
  }

  // Build ranked competitor details table (including player's product)
  const unrankedParticipants: Array<Omit<MarketCompetitorDetail, 'rank'>> = [
    {
      id: product.productId,
      name: product.title,
      isPlayer: true,
      isCurrentProduct: true,
      categoryLabelEn: 'Your Product',
      categoryLabelVi: 'Sản phẩm của bạn',
      positioningEn: product.businessMetrics.monetizationModel,
      positioningVi: product.businessMetrics.monetizationModel,
      pricingUsd: product.businessMetrics.pricingUsd,
      pricingModelEn: 'Active pricing',
      pricingModelVi: 'Giá đang áp dụng',
      customers: playerPayingCustomers,
      periodRevenueUsd: playerProductRevenueUsd,
      revenueSharePct,
      customerSharePct,
      shareDeltaPp:
        prevHistoryPoint && prevHistoryPoint.playerSharePctByProductId[product.productId] !== undefined
          ? round2(revenueSharePct - prevHistoryPoint.playerSharePctByProductId[product.productId])
          : null,
      dataOrigin: 'actual_ledger',
    },
    ...rawCompetitorEntries.map((entry) => {
      const arch = ARCHETYPE_LABELS[entry.comp.archetype] ?? { en: entry.comp.archetype, vi: entry.comp.archetype };
      const revShare = pctOfMarket(entry.periodRevenueUsd);
      return {
        id: entry.cid,
        name: entry.comp.name,
        isPlayer: false,
        isCurrentProduct: false,
        categoryLabelEn: arch.en,
        categoryLabelVi: arch.vi,
        positioningEn: `Quality ${entry.comp.productQuality.toFixed(0)}/100 · Rep ${entry.comp.reputation}`,
        positioningVi: `Chất lượng ${entry.comp.productQuality.toFixed(0)}/100 · Uy tín ${entry.comp.reputation}`,
        pricingUsd: entry.comp.pricingUsd,
        pricingModelEn: 'Monthly benchmark',
        pricingModelVi: 'Giá tham chiếu tháng',
        customers: entry.customers,
        periodRevenueUsd: entry.periodRevenueUsd,
        revenueSharePct: revShare,
        customerSharePct: round2((entry.customers / eligiblePayingMarketCustomers) * 100),
        shareDeltaPp:
          prevHistoryPoint && prevHistoryPoint.competitorSharePctById[entry.cid] !== undefined
            ? round2(revShare - prevHistoryPoint.competitorSharePctById[entry.cid])
            : null,
        dataOrigin: 'simulated' as const,
        sourceNoteEn: 'Live simulated competitor state',
        sourceNoteVi: 'Trạng thái đối thủ mô phỏng trực tiếp',
      };
    }),
  ];

  const competitors: MarketCompetitorDetail[] = unrankedParticipants
    .sort((a, b) => b.periodRevenueUsd - a.periodRevenueUsd)
    .map((p, idx) => ({ ...p, rank: idx + 1 }));

  const playerRank = competitors.find((c) => c.isCurrentProduct)?.rank ?? competitors.length;

  // Build historical trend series from persisted observations (NEVER invents missing points)
  const trendPoints: MarketShareTrendPoint[] = historyForMarket.map((h) => ({
    id: h.id,
    day: h.day,
    label: `D${h.day}`,
    playerSharePct: h.playerSharePctByProductId[product.productId] ?? 0,
    competitorSharesPct: { ...h.competitorSharePctById },
    relevantMarketSpendingUsd: h.relevantMarketSpendingUsd,
    sourceKind: h.sourceKind,
  }));

  const currentDay = state.calendar?.totalDaysElapsed ?? 0;
  const alreadyHasToday = trendPoints.some((t) => t.day === currentDay);
  if (!alreadyHasToday) {
    const compSharesNow: Record<string, number> = {};
    for (const e of rawCompetitorEntries.slice(0, 4)) {
      compSharesNow[e.cid] = pctOfMarket(e.periodRevenueUsd);
    }
    trendPoints.push({
      id: `${ids.marketId}::d${currentDay}`,
      day: currentDay,
      label: `D${currentDay}`,
      playerSharePct: revenueSharePct,
      competitorSharesPct: compSharesNow,
      relevantMarketSpendingUsd: totalRelevantMarketSpendingUsd,
      sourceKind: 'simulated',
    });
  }

  const prevTrend =
    trendPoints.length >= 2 ? trendPoints[trendPoints.length - 2] : null;
  const previousSharePct = prevTrend ? prevTrend.playerSharePct : null;
  const shareChangePercentagePoints =
    previousSharePct !== null ? round2(revenueSharePct - previousSharePct) : null;
  const relativeShareGrowthPct =
    previousSharePct !== null && previousSharePct > 0
      ? round2(((revenueSharePct - previousSharePct) / previousSharePct) * 100)
      : null;

  let revenueGrowthPct: number | null = null;
  if (prevHistoryPoint && prevHistoryPoint.playerRevenueByProductId[product.productId] > 0) {
    const prevRev = prevHistoryPoint.playerRevenueByProductId[product.productId];
    revenueGrowthPct = round2(((playerProductRevenueUsd - prevRev) / prevRev) * 100);
  }

  return {
    status: 'ready',
    productId: product.productId,
    productTitle: product.title,
    productCategory: product.category,
    period,
    periodDays: spec.days,
    marketId: ids.marketId,
    marketScopeLabelEn,
    marketScopeLabelVi,
    industryId: ids.industryId,
    regionId: ids.regionId,
    segmentId: ids.segmentId,
    observedDaysInPeriod: playerRevRes.observedDaysInPeriod,
    isImmaturePeriod: playerRevRes.observedDaysInPeriod < spec.days,
    totalRelevantMarketSpendingUsd,
    addressableSpendingCapacityPeriodUsd,
    addressableMarketPenetrationPct,
    playerProductRevenueUsd,
    otherPlayerProductsRevenueUsd,
    knownCompetitorRevenueUsd,
    remainingMarketOpportunityUsd,
    customerTransferTotals,
    revenueSharePct,
    portfolioRevenueSharePct,
    compatiblePlayerProductsCount: compatibleProducts.length,
    customerSharePct,
    eligiblePayingMarketCustomers,
    playerPayingCustomers,
    paidSeatSharePct: null,
    slices,
    hasDataInconsistency,
    inconsistencyMessageEn: hasDataInconsistency
      ? 'Claimed player + competitor revenue exceeds total relevant market spending. Review market benchmarks or pricing assumptions.'
      : undefined,
    inconsistencyMessageVi: hasDataInconsistency
      ? 'Tổng doanh thu của bạn và đối thủ vượt quá quy mô chi tiêu thị trường. Vui lòng kiểm tra lại định giá hoặc dữ liệu chuẩn.'
      : undefined,
    playerRank,
    totalRankedParticipants: competitors.length,
    competitors,
    trendPoints,
    previousSharePct,
    shareChangePercentagePoints,
    relativeShareGrowthPct,
    revenueGrowthPct,
    marketGrowthRatePct: marketDenom.growthRatePct,
    linkedReportId: ids.linkedReport?.id ?? null,
    benchmarkYear: marketDenom.benchmarkYear,
    hasSimulatedCompetitors: rawCompetitorEntries.length > 0,
    residualDisclosureEn: 'Combined uncaptured / untracked market spending (not attributed to any named competitor).',
    residualDisclosureVi: 'Phần chi tiêu thị trường chưa được khai thác / chưa theo dõi (không gán cho đối thủ cụ thể nào).',
  };
}

/**
 * Records a deterministic, deduplicated monthly `MarketShareHistoryPoint` per active market.
 * Safe under fast-forward and save/load cycles.
 */
export function recordMarketShareHistorySnapshot(params: {
  state: GameState;
  economy: WorldEconomyState;
  dayNumber: number;
  dayKey: string;
}): WorldEconomyState {
  const { state, economy, dayNumber, dayKey } = params;
  const existingHistory = economy.marketShareHistory ?? [];
  const existingIds = new Set(existingHistory.map((h) => h.id));
  const activeProducts = (state.productRegistry ?? []).filter(
    (p) => p.currentStatus !== 'archived' && p.businessMetrics
  );
  if (activeProducts.length === 0) return economy;

  const seenMarkets = new Set<string>();
  const added: MarketShareHistoryPoint[] = [];

  for (const prod of activeProducts) {
    const ids = resolveProductMarketIds({ ...state, economy }, prod);
    if (seenMarkets.has(ids.marketId)) continue;
    seenMarkets.add(ids.marketId);

    const pointId = `${ids.marketId}::d${dayNumber}`;
    if (existingIds.has(pointId)) continue;

    const snap = buildProductMarketShareSnapshot({
      state: { ...state, economy },
      product: prod,
      period: 'monthly',
    });
    if (snap.status !== 'ready') continue;

    const playerRevenueByProductId: Record<string, number> = {};
    const playerSharePctByProductId: Record<string, number> = {};
    for (const p of activeProducts) {
      const pIds = resolveProductMarketIds({ ...state, economy }, p);
      if (pIds.marketId !== ids.marketId) continue;
      const pRev = getProductRecognizedRevenueForPeriod({
        state: { ...state, economy },
        product: p,
        periodDays: 30,
      }).revenueUsd;
      playerRevenueByProductId[p.productId] = pRev;
      playerSharePctByProductId[p.productId] =
        snap.totalRelevantMarketSpendingUsd > 0
          ? round2((pRev / snap.totalRelevantMarketSpendingUsd) * 100)
          : 0;
    }

    const competitorRevenueById: Record<string, number> = {};
    const competitorSharePctById: Record<string, number> = {};
    for (const c of snap.competitors) {
      if (c.isPlayer) continue;
      competitorRevenueById[c.id] = c.periodRevenueUsd;
      competitorSharePctById[c.id] = c.revenueSharePct;
    }

    added.push({
      id: pointId,
      day: dayNumber,
      dayKey,
      marketId: ids.marketId,
      periodDays: 30,
      relevantMarketSpendingUsd: snap.totalRelevantMarketSpendingUsd,
      playerRevenueByProductId,
      competitorRevenueById,
      unservedMarketSpendingUsd: snap.remainingMarketOpportunityUsd,
      playerSharePctByProductId,
      competitorSharePctById,
      totalPotentialCustomers: snap.eligiblePayingMarketCustomers,
      sourceKind: 'simulated',
    });
    existingIds.add(pointId);
  }

  if (added.length === 0) return economy;
  return {
    ...economy,
    marketShareHistory: [...existingHistory, ...added].slice(-240),
  };
}

export interface PortfolioMarketGroup {
  marketId: string;
  marketScopeLabelEn: string;
  marketScopeLabelVi: string;
  totalRelevantMarketSpendingUsd: number;
  combinedPlayerRevenueUsd: number;
  combinedPortfolioSharePct: number;
  products: ProductMarketShareSnapshot[];
}

export interface PortfolioMarketShareSummary {
  groups: PortfolioMarketGroup[];
  strongestProduct: ProductMarketShareSnapshot | null;
  gainingProducts: ProductMarketShareSnapshot[];
  losingProducts: ProductMarketShareSnapshot[];
  preLaunchCount: number;
}

/**
 * Portfolio-level Market Share summary that groups products strictly by compatible `marketId`.
 * Never adds incompatible markets together into a meaningless denominator.
 */
export function buildPortfolioMarketShareSummary(params: {
  state: GameState;
  period: MarketSharePeriod;
}): PortfolioMarketShareSummary {
  const { state, period } = params;
  const products = (state.productRegistry ?? []).filter((p) => p.currentStatus !== 'archived');
  const groupMap = new Map<string, PortfolioMarketGroup>();
  const readySnaps: ProductMarketShareSnapshot[] = [];
  let preLaunchCount = 0;

  for (const prod of products) {
    const snap = buildProductMarketShareSnapshot({ state, product: prod, period });
    if (snap.status !== 'ready') {
      preLaunchCount += 1;
      continue;
    }
    readySnaps.push(snap);
    const existing = groupMap.get(snap.marketId);
    if (!existing) {
      groupMap.set(snap.marketId, {
        marketId: snap.marketId,
        marketScopeLabelEn: snap.marketScopeLabelEn,
        marketScopeLabelVi: snap.marketScopeLabelVi,
        totalRelevantMarketSpendingUsd: snap.totalRelevantMarketSpendingUsd,
        combinedPlayerRevenueUsd: snap.playerProductRevenueUsd,
        combinedPortfolioSharePct: snap.revenueSharePct,
        products: [snap],
      });
    } else {
      existing.combinedPlayerRevenueUsd = roundUsd(
        existing.combinedPlayerRevenueUsd + snap.playerProductRevenueUsd
      );
      existing.combinedPortfolioSharePct =
        existing.totalRelevantMarketSpendingUsd > 0
          ? round2((existing.combinedPlayerRevenueUsd / existing.totalRelevantMarketSpendingUsd) * 100)
          : 0;
      existing.products.push(snap);
    }
  }

  const groups = Array.from(groupMap.values()).sort(
    (a, b) => b.combinedPortfolioSharePct - a.combinedPortfolioSharePct
  );
  const strongestProduct =
    readySnaps.length > 0
      ? [...readySnaps].sort((a, b) => b.revenueSharePct - a.revenueSharePct)[0]
      : null;
  const gainingProducts = readySnaps.filter(
    (s) => s.shareChangePercentagePoints !== null && s.shareChangePercentagePoints > 0.05
  );
  const losingProducts = readySnaps.filter(
    (s) => s.shareChangePercentagePoints !== null && s.shareChangePercentagePoints < -0.05
  );

  return {
    groups,
    strongestProduct,
    gainingProducts,
    losingProducts,
    preLaunchCount,
  };
}

export interface MultiSegmentPositionEntry {
  segmentId: string;
  labelEn: string;
  labelVi: string;
  buyerUnit: import('./marketUnits').BuyerUnitKind;
  marketId: string;
  playerRevenueUsd: number;
  actualMarketSpendingUsd: number;
  addressableSpendingCapacityUsd: number;
  revenueSharePct: number;
  payingCustomers: number;
}

export interface MultiSegmentMarketPosition {
  segments: MultiSegmentPositionEntry[];
  totalPlayerRevenueUsd: number;
  totalActualMarketSpendingUsd: number;
  totalAddressableSpendingCapacityUsd: number;
  /** Strictly weighted aggregate share: sum(playerRev) / sum(actualSpend) * 100 */
  weightedCombinedSharePct: number;
}

/**
 * Computes segment-independent market share plus a weighted combined share
 * across disjoint compatible segments (NEVER a simple average of percentages).
 */
export function buildMultiSegmentMarketPosition(params: {
  entries: Array<{
    segmentId: string;
    labelEn: string;
    labelVi: string;
    buyerUnit: import('./marketUnits').BuyerUnitKind;
    marketId: string;
    playerRevenueUsd: number;
    actualMarketSpendingUsd: number;
    addressableSpendingCapacityUsd: number;
    payingCustomers: number;
  }>;
}): MultiSegmentMarketPosition {
  const segments: MultiSegmentPositionEntry[] = params.entries.map((e) => ({
    ...e,
    revenueSharePct:
      e.actualMarketSpendingUsd > 0
        ? round2((e.playerRevenueUsd / e.actualMarketSpendingUsd) * 100)
        : 0,
  }));

  const totalPlayerRevenueUsd = roundUsd(
    segments.reduce((s, e) => s + e.playerRevenueUsd, 0)
  );
  const totalActualMarketSpendingUsd = roundUsd(
    segments.reduce((s, e) => s + e.actualMarketSpendingUsd, 0)
  );
  const totalAddressableSpendingCapacityUsd = roundUsd(
    segments.reduce((s, e) => s + e.addressableSpendingCapacityUsd, 0)
  );
  const weightedCombinedSharePct =
    totalActualMarketSpendingUsd > 0
      ? round2((totalPlayerRevenueUsd / totalActualMarketSpendingUsd) * 100)
      : 0;

  return {
    segments,
    totalPlayerRevenueUsd,
    totalActualMarketSpendingUsd,
    totalAddressableSpendingCapacityUsd,
    weightedCombinedSharePct,
  };
}
