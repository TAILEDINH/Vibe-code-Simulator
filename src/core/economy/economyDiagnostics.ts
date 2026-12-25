import type { GameState } from '../../types/game';
import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import {
  computeMarketFinancialModel,
  estimateRealisticBuyerPopulation,
  getCategoryEconomics,
} from './marketBenchmarks';
import {
  assertMarketCellInvariants,
  enforceMarketPoolConservation,
  getCompetitorCustomersInMarket,
  getEffectiveCompetitorMonthlyPriceUsd,
  getPlayerCustomersInMarket,
} from './marketEngine';
import { ensureOrFindMarketCell } from './marketResearch';
import type { MarketCellState, MarketTaxonomySelection, WorldEconomyState } from './types';

export const ECONOMY_RECOVERY_MIGRATION_VERSION = 3;

/**
 * Idempotent save migration & historical recovery for long-running saves.
 * - Repairs broken customer conservation (`sum(player) + sum(comp) + unserved === totalPotentialCustomers`).
 * - Replaces any NaN / Infinity / negative values cleanly.
 * - Deduplicates `marketShareHistory` by `id`.
 * - Preserves legitimate financial transactions and never fabricates missing historical revenue.
 */
export function migrateAndRecoverEconomyState(
  economy: WorldEconomyState,
  currentDay = 0
): WorldEconomyState {
  if (economy.migrationMeta?.version === ECONOMY_RECOVERY_MIGRATION_VERSION) {
    return economy;
  }

  const repairedMarketIds: string[] = [];
  const unreconstructableNotes: string[] = [];
  const nextMarkets: Record<string, MarketCellState> = {};

  for (const [marketId, rawCell] of Object.entries(economy.markets ?? {})) {
    if (!rawCell || typeof rawCell !== 'object') continue;
    let needsRepair = false;

    const safeNum = (v: number | undefined, fallback: number): number => {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        needsRepair = true;
        return fallback;
      }
      return v;
    };

    const total = Math.max(100, Math.round(safeNum(rawCell.totalPotentialCustomers, 1000)));
    const minCap = Math.max(100, Math.round(safeNum(rawCell.minCapacityBound, Math.round(total * 0.4))));
    const maxCap = Math.max(total, Math.round(safeNum(rawCell.maxCapacityBound, Math.round(total * 2.0))));

    const preCheck = assertMarketCellInvariants({
      ...rawCell,
      totalPotentialCustomers: total,
      minCapacityBound: minCap,
      maxCapacityBound: maxCap,
    });
    if (!preCheck.valid) {
      needsRepair = true;
    }

    const cleanedCell = enforceMarketPoolConservation({
      ...rawCell,
      totalPotentialCustomers: total,
      minCapacityBound: minCap,
      maxCapacityBound: maxCap,
      activeDemandIndex: Math.max(0.2, Math.min(2.0, safeNum(rawCell.activeDemandIndex, 0.8))),
      willingnessToPayUsd: Math.max(1, safeNum(rawCell.willingnessToPayUsd, 25)),
      initialTotalPotentialCustomers:
        typeof rawCell.initialTotalPotentialCustomers === 'number' &&
        Number.isFinite(rawCell.initialTotalPotentialCustomers) &&
        rawCell.initialTotalPotentialCustomers > 0
          ? rawCell.initialTotalPotentialCustomers
          : total,
      growthAccumulator: safeNum(rawCell.growthAccumulator, 0),
      marketAdoptionRate:
        typeof rawCell.marketAdoptionRate === 'number' && Number.isFinite(rawCell.marketAdoptionRate)
          ? Math.max(0.15, Math.min(0.98, rawCell.marketAdoptionRate))
          : 0.5,
      quarterlySnapshots: Array.isArray(rawCell.quarterlySnapshots)
        ? rawCell.quarterlySnapshots.slice(-40)
        : [],
    });

    if (needsRepair) {
      repairedMarketIds.push(marketId);
    }
    nextMarkets[marketId] = cleanedCell;
  }

  // Deduplicate marketShareHistory by stable ID without inventing historical entries
  const seenHistoryIds = new Set<string>();
  const dedupedHistory = (economy.marketShareHistory ?? []).filter((h) => {
    if (!h || typeof h.id !== 'string' || seenHistoryIds.has(h.id)) return false;
    seenHistoryIds.add(h.id);
    return true;
  });

  if (dedupedHistory.length !== (economy.marketShareHistory?.length ?? 0)) {
    unreconstructableNotes.push(
      `Removed ${(economy.marketShareHistory?.length ?? 0) - dedupedHistory.length} duplicate marketShareHistory records.`
    );
  }

  return {
    ...economy,
    markets: nextMarkets,
    marketShareHistory: dedupedHistory,
    worldTimeline: Array.isArray(economy.worldTimeline) ? economy.worldTimeline.slice(-400) : [],
    migrationMeta: {
      version: ECONOMY_RECOVERY_MIGRATION_VERSION,
      migratedAtDay: Math.max(0, currentDay),
      repairedMarketIds,
      unreconstructableNotes,
    },
  };
}

export interface MarketDiagnosticEntry {
  marketId: string;
  segmentId: string;
  initialCapacity: number;
  currentCapacity: number;
  growthSinceStartPct: number;
  playerCustomers: number;
  competitorCustomers: number;
  unservedCustomers: number;
  saturationRatio: number;
  marketAdoptionRate: number;
  estMonthlyCompetitorRevenueUsd: number;
  invariantsValid: boolean;
  issues: string[];
  quarterlySnapshotsCount: number;
}

export interface EconomyDiagnosticsReport {
  generatedAtDay: number;
  totalMarkets: number;
  invalidMarketsCount: number;
  activeNewsEffectsCount: number;
  publishedNewsCount: number;
  releasedModelsCount: number;
  markets: MarketDiagnosticEntry[];
}

/**
 * Development/audit observability report — zero clutter in the normal player HUD.
 */
export function buildEconomyDiagnosticsReport(state: GameState): EconomyDiagnosticsReport {
  const econ = state.economy;
  const currentDay = state.calendar?.totalDaysElapsed ?? 0;
  if (!econ) {
    return {
      generatedAtDay: currentDay,
      totalMarkets: 0,
      invalidMarketsCount: 0,
      activeNewsEffectsCount: 0,
      publishedNewsCount: 0,
      releasedModelsCount: 0,
      markets: [],
    };
  }

  const markets: MarketDiagnosticEntry[] = Object.values(econ.markets).map((cell) => {
    const inv = assertMarketCellInvariants(cell);
    const initial = cell.initialTotalPotentialCustomers ?? cell.totalPotentialCustomers;
    const growthPct = initial > 0 ? Math.round(((cell.totalPotentialCustomers - initial) / initial) * 1000) / 10 : 0;
    let compMonthlyRev = 0;
    for (const [cid, cnt] of Object.entries(cell.competitorCustomersById)) {
      const comp = econ.competitors[cid];
      if (!comp || cnt <= 0) continue;
      compMonthlyRev += cnt * getEffectiveCompetitorMonthlyPriceUsd(comp, cell);
    }

    return {
      marketId: cell.marketId,
      segmentId: cell.segmentId,
      initialCapacity: initial,
      currentCapacity: cell.totalPotentialCustomers,
      growthSinceStartPct: growthPct,
      playerCustomers: getPlayerCustomersInMarket(cell),
      competitorCustomers: getCompetitorCustomersInMarket(cell),
      unservedCustomers: cell.unservedCustomers,
      saturationRatio: cell.saturationRatio,
      marketAdoptionRate: cell.marketAdoptionRate ?? 0.5,
      estMonthlyCompetitorRevenueUsd: Math.round(compMonthlyRev * 100) / 100,
      invariantsValid: inv.valid,
      issues: inv.issues,
      quarterlySnapshotsCount: cell.quarterlySnapshots?.length ?? 0,
    };
  });

  const releasedModelsCount = Object.values(state.aiCore?.models ?? {}).filter(
    (m) => m.sourceReference === 'Vibe Code Simulator Dynamic News Model Release'
  ).length;

  return {
    generatedAtDay: currentDay,
    totalMarkets: markets.length,
    invalidMarketsCount: markets.filter((m) => !m.invariantsValid).length,
    activeNewsEffectsCount: econ.news.activeEffects.filter((e) => !e.reversed).length,
    publishedNewsCount: econ.news.publishedEvents.length,
    releasedModelsCount,
    markets,
  };
}

export interface MarketScaleDiagnosticBreakdown {
  categoryId: StudioIdeaCategory;
  industryId: string;
  verticalId: string | null;
  subIndustryId: string | null;
  nicheId: string | null;
  regionId: string;
  segmentIds: string[];
  eligibleBuyerPopulation: number;
  currentPayingPopulation: number;
  buyerUnit: string;
  avgAnnualSpendPerBuyerUsd: number;
  purchaseFrequencyPerYear: number;
  monthlyActualMarketSpendingUsd: number;
  quarterlyActualMarketSpendingUsd: number;
  annualActualMarketSpendingUsd: number;
  addressableSpendingCapacityAnnualUsd: number;
  lowAnnualSpendingUsd: number;
  highAnnualSpendingUsd: number;
  isSyntheticProxyBenchmark: boolean;
  playerPeriodRevenueUsd: number;
  competitorPeriodRevenueUsd: number;
  actualSupplierSharePct: number;
  currency: string;
  reportingPeriod: 'monthly' | 'quarterly' | 'annual';
}

/**
 * Traceable 20+ field diagnostic breakdown explaining exactly how a market's
 * monetary scale, buyer counts, and supplier shares were computed.
 */
export function buildMarketScaleDiagnostic(params: {
  economy: WorldEconomyState;
  categoryId: StudioIdeaCategory;
  industryId: string;
  regionId: string;
  segmentId: string;
  taxonomySelection?: MarketTaxonomySelection;
  proposedPriceUsd?: number;
  playerPeriodRevenueUsd?: number;
  reportingPeriod?: 'monthly' | 'quarterly' | 'annual';
  currency?: string;
}): MarketScaleDiagnosticBreakdown {
  const reportingPeriod = params.reportingPeriod ?? 'annual';
  const periodMonths = reportingPeriod === 'monthly' ? 1 : reportingPeriod === 'quarterly' ? 3 : 12;
  const periodFactor = periodMonths / 12;

  const cell = ensureOrFindMarketCell(
    params.economy,
    params.industryId,
    params.regionId,
    params.segmentId
  );
  const catEcon = getCategoryEconomics(params.categoryId);
  const model = computeMarketFinancialModel({
    categoryId: params.categoryId,
    industryId: params.industryId,
    regionId: params.regionId,
    segmentId: params.segmentId,
    cell,
    difficulty: params.economy.difficulty,
    proposedPriceUsd: params.proposedPriceUsd ?? cell.willingnessToPayUsd,
    reputation: 50,
    taxonomySelection: params.taxonomySelection,
  });

  const eligibleBuyerPopulation = estimateRealisticBuyerPopulation({
    industryId: params.industryId,
    regionId: params.regionId,
    segmentId: params.segmentId,
  });
  const currentPayingPopulation = Math.min(
    eligibleBuyerPopulation,
    Math.round(eligibleBuyerPopulation * Math.max(0.05, Math.min(1, cell.saturationRatio)))
  );

  let competitorMonthlyRev = 0;
  for (const [cid, cnt] of Object.entries(cell.competitorCustomersById)) {
    const comp = params.economy.competitors[cid];
    if (!comp || cnt <= 0) continue;
    competitorMonthlyRev += cnt * getEffectiveCompetitorMonthlyPriceUsd(comp, cell);
  }
  const competitorPeriodRevenueUsd = Math.round(competitorMonthlyRev * periodMonths * 100) / 100;
  const playerPeriodRevenueUsd = Math.round((params.playerPeriodRevenueUsd ?? 0) * 100) / 100;

  const annualActual = model.financialOpportunity.serviceableAnnualSpendingUsd;
  const periodActual = Math.max(1, annualActual * periodFactor);
  const actualSupplierSharePct =
    Math.round(((playerPeriodRevenueUsd + competitorPeriodRevenueUsd) / periodActual) * 10000) / 100;

  return {
    categoryId: params.categoryId,
    industryId: params.industryId,
    verticalId: params.taxonomySelection?.domainId ?? null,
    subIndustryId: params.taxonomySelection?.verticalId ?? null,
    nicheId: params.taxonomySelection?.nicheId ?? null,
    regionId: params.regionId,
    segmentIds: [params.segmentId],
    eligibleBuyerPopulation,
    currentPayingPopulation,
    buyerUnit: model.fourLayerEconomics.buyerUnitLabelEn,
    avgAnnualSpendPerBuyerUsd: model.financialOpportunity.avgAnnualSpendPerBuyerUsd,
    purchaseFrequencyPerYear: catEcon.purchaseFrequencyPerYear,
    monthlyActualMarketSpendingUsd: Math.round(annualActual / 12),
    quarterlyActualMarketSpendingUsd: Math.round(annualActual / 4),
    annualActualMarketSpendingUsd: annualActual,
    addressableSpendingCapacityAnnualUsd:
      model.financialOpportunity.addressableAnnualSpendingCapacityUsd ?? annualActual,
    lowAnnualSpendingUsd: model.financialOpportunity.lowAnnualSpendingUsd ?? Math.round(annualActual * 0.78),
    highAnnualSpendingUsd: model.financialOpportunity.highAnnualSpendingUsd ?? Math.round(annualActual * 1.25),
    isSyntheticProxyBenchmark: Boolean(model.financialOpportunity.isSyntheticProxyBenchmark),
    playerPeriodRevenueUsd,
    competitorPeriodRevenueUsd,
    actualSupplierSharePct,
    currency: params.currency ?? 'USD',
    reportingPeriod,
  };
}
