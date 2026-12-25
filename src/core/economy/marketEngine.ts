import { getDifficultyProfile } from './difficulty';
import type {
  CompetitorCompanyState,
  DifficultyId,
  MarketCellState,
  TamSamSomBreakdown,
  WorldEconomyState,
} from './types';

function sumRecord(map: Record<string, number>): number {
  let total = 0;
  for (const v of Object.values(map)) {
    if (Number.isFinite(v) && v > 0) total += v;
  }
  return total;
}

export function getPlayerCustomersInMarket(cell: MarketCellState): number {
  return sumRecord(cell.playerCustomersByProductId);
}

/**
 * Anchors competitor monthly price realistically to the market segment's WTP so an
 * enterprise rival never charges $145/mo inside a $10 individual market segment.
 */
export function getEffectiveCompetitorMonthlyPriceUsd(
  comp: CompetitorCompanyState,
  cell: MarketCellState
): number {
  const mult: Record<CompetitorCompanyState['archetype'], number> = {
    low_cost: 0.68,
    regional_specialist: 0.95,
    innovative_startup: 1.05,
    market_leader: 1.22,
    premium_specialist: 1.35,
    enterprise_focused: 1.55,
  };
  const baseWtp = Math.max(1, Number.isFinite(cell.willingnessToPayUsd) ? cell.willingnessToPayUsd : 25);
  const anchored = baseWtp * (mult[comp.archetype] ?? 1.0);
  const raw = Number.isFinite(comp.pricingUsd) && comp.pricingUsd > 0 ? comp.pricingUsd : anchored;
  const clamped = Math.max(baseWtp * 0.45, Math.min(baseWtp * 2.1, raw * 0.35 + anchored * 0.65));
  return Math.round(clamped * 100) / 100;
}

export function getCompetitorCustomersInMarket(cell: MarketCellState): number {
  return sumRecord(cell.competitorCustomersById);
}

/**
 * Re-balances `unservedCustomers` and `saturationRatio` to enforce the strict conservation law:
 *   sum(playerCustomers) + sum(competitorCustomers) + unservedCustomers === totalPotentialCustomers
 */
export function enforceMarketPoolConservation(cell: MarketCellState): MarketCellState {
  const cap = Math.max(100, Math.min(cell.maxCapacityBound, Math.round(cell.totalPotentialCustomers)));
  const clampedPlayer: Record<string, number> = {};
  const clampedComp: Record<string, number> = {};
  let used = 0;

  for (const [pid, raw] of Object.entries(cell.playerCustomersByProductId)) {
    const val = Math.max(0, Math.round(Number.isFinite(raw) ? raw : 0));
    if (val === 0) continue;
    const take = Math.min(val, Math.max(0, cap - used));
    clampedPlayer[pid] = take;
    used += take;
  }

  for (const [cid, raw] of Object.entries(cell.competitorCustomersById)) {
    const val = Math.max(0, Math.round(Number.isFinite(raw) ? raw : 0));
    if (val === 0) continue;
    const take = Math.min(val, Math.max(0, cap - used));
    clampedComp[cid] = take;
    used += take;
  }

  const unserved = Math.max(0, cap - used);
  const saturationRatio = cap > 0 ? Math.round((used / cap) * 10000) / 10000 : 0;
  const addressable = Math.min(cap, Math.max(used, Math.round(cell.addressableCustomers)));

  return {
    ...cell,
    totalPotentialCustomers: cap,
    addressableCustomers: addressable,
    playerCustomersByProductId: clampedPlayer,
    competitorCustomersById: clampedComp,
    unservedCustomers: unserved,
    saturationRatio,
  };
}

export function assertMarketCellInvariants(cell: MarketCellState): {
  valid: boolean;
  servedTotal: number;
  sumTotal: number;
  issues: string[];
} {
  const issues: string[] = [];
  const playerTotal = getPlayerCustomersInMarket(cell);
  const compTotal = getCompetitorCustomersInMarket(cell);
  const servedTotal = playerTotal + compTotal;
  const sumTotal = servedTotal + cell.unservedCustomers;

  if (cell.totalPotentialCustomers > cell.maxCapacityBound) {
    issues.push(`totalPotentialCustomers (${cell.totalPotentialCustomers}) > maxCapacityBound (${cell.maxCapacityBound})`);
  }
  if (servedTotal > cell.totalPotentialCustomers) {
    issues.push(`servedTotal (${servedTotal}) > totalPotentialCustomers (${cell.totalPotentialCustomers})`);
  }
  if (cell.unservedCustomers < 0) {
    issues.push(`unservedCustomers (${cell.unservedCustomers}) < 0`);
  }
  if (sumTotal !== cell.totalPotentialCustomers) {
    issues.push(`conservation mismatch: ${sumTotal} !== ${cell.totalPotentialCustomers}`);
  }
  if (cell.saturationRatio < 0 || cell.saturationRatio > 1.0001) {
    issues.push(`saturationRatio out of bounds: ${cell.saturationRatio}`);
  }
  return { valid: issues.length === 0, servedTotal, sumTotal, issues };
}

export function computeTamSamSom(
  cell: MarketCellState,
  options: {
    difficulty?: DifficultyId;
    productQuality?: number;
    proposedPriceUsd?: number;
    reputation?: number;
  } = {}
): TamSamSomBreakdown {
  const diff = getDifficultyProfile(options.difficulty);
  const tam = Math.max(0, Math.round(cell.totalPotentialCustomers));

  const quality = options.productQuality ?? 68;
  const price = options.proposedPriceUsd ?? cell.willingnessToPayUsd;
  const rep = options.reputation ?? 10;

  const qualityFactor = Math.max(
    0.35,
    Math.min(1.0, (quality + 15) / Math.max(50, cell.qualityExpectation + diff.qualityExpectationOffset))
  );
  const priceRatio = cell.willingnessToPayUsd > 0 ? price / cell.willingnessToPayUsd : 1;
  const priceFactor =
    priceRatio <= 1
      ? 1.0
      : Math.max(0.2, 1 - (priceRatio - 1) * 0.65 * cell.priceSensitivity * diff.priceSensitivityMult);

  const sam = Math.min(
    tam,
    Math.max(0, Math.round(cell.addressableCustomers * Math.min(1, diff.marketAccessibilityMult) * qualityFactor * priceFactor))
  );

  const saturationPenalty = Math.max(0.18, 1 - cell.saturationRatio * 0.72);
  const demandFactor = Math.max(0.2, Math.min(1.25, cell.activeDemandIndex * diff.activeDemandMult));
  const repShareCap = Math.min(0.45, 0.08 + rep * 0.004);
  const som = Math.min(
    sam,
    Math.max(0, Math.round(sam * repShareCap * saturationPenalty * Math.min(1, demandFactor)))
  );

  return { tam, sam, som };
}

export interface MarketShareBreakdown {
  marketId: string;
  totalCustomers: number;
  unservedCustomers: number;
  playerCustomers: number;
  playerCustomerShare: number;
  playerRevenueShare: number;
  competitorShares: Record<string, { customers: number; customerShare: number; revenueShare: number }>;
  totalMarketRevenueMonthlyUsd: number;
}

export function computeMarketShares(
  cell: MarketCellState,
  competitors: Record<string, CompetitorCompanyState>,
  playerPriceByProductId: Record<string, number>
): MarketShareBreakdown {
  const total = Math.max(1, cell.totalPotentialCustomers);
  const playerCustomers = getPlayerCustomersInMarket(cell);

  let playerRev = 0;
  for (const [pid, count] of Object.entries(cell.playerCustomersByProductId)) {
    const price = Math.max(0, playerPriceByProductId[pid] ?? cell.willingnessToPayUsd);
    playerRev += count * price;
  }

  let compRevTotal = 0;
  const compRevMap: Record<string, number> = {};
  for (const [cid, count] of Object.entries(cell.competitorCustomersById)) {
    const price = Math.max(0, competitors[cid]?.pricingUsd ?? cell.willingnessToPayUsd);
    const rev = count * price;
    compRevMap[cid] = rev;
    compRevTotal += rev;
  }

  const totalRev = playerRev + compRevTotal;
  const competitorShares: MarketShareBreakdown['competitorShares'] = {};
  for (const [cid, count] of Object.entries(cell.competitorCustomersById)) {
    competitorShares[cid] = {
      customers: count,
      customerShare: Math.round((count / total) * 10000) / 10000,
      revenueShare: totalRev > 0 ? Math.round(((compRevMap[cid] ?? 0) / totalRev) * 10000) / 10000 : 0,
    };
  }

  return {
    marketId: cell.marketId,
    totalCustomers: cell.totalPotentialCustomers,
    unservedCustomers: cell.unservedCustomers,
    playerCustomers,
    playerCustomerShare: Math.round((playerCustomers / total) * 10000) / 10000,
    playerRevenueShare: totalRev > 0 ? Math.round((playerRev / totalRev) * 10000) / 10000 : 0,
    competitorShares,
    totalMarketRevenueMonthlyUsd: Math.round(totalRev * 100) / 100,
  };
}

export interface ProductMarketInput {
  productId: string;
  marketId: string;
  qualityScore: number;
  pricingUsd: number;
  reputation: number;
  awarenessScore: number; // 0..100
  retentionRate: number; // 0..1
  marketingPressure: number; // >= 0
}

export interface DailyMarketAllocationResult {
  nextEconomy: WorldEconomyState;
  playerAcquisitionByProductId: Record<
    string,
    {
      marketId: string;
      acquiredFromUnserved: number;
      switchedFromCompetitors: number;
      switchedFromCompetitorsById: Record<string, number>;
      acquiredFromMarketExpansion: number;
      churnedCustomers: number;
      netCustomerDelta: number;
      finalPlayerCustomers: number;
      saturationRatio: number;
    }
  >;
}

/**
 * Computes one deterministic simulated day of market pool allocation across all finite markets.
 * Guarantees:
 * - Zero fabricated customers beyond `totalPotentialCustomers`.
 * - Player gains come STRICTLY from `unservedCustomers` or switching from competitors.
 * - Market saturation dampens acquisition efficiency.
 * - Churned customers return cleanly to `unservedCustomers` / `churnedPool`.
 */
export function simulateDailyMarketTick(params: {
  economy: WorldEconomyState;
  products: ProductMarketInput[];
  difficulty: DifficultyId;
  currentDay: number;
}): DailyMarketAllocationResult {
  const diff = getDifficultyProfile(params.difficulty);
  const nextMarkets: Record<string, MarketCellState> = {};
  const nextCompetitors: Record<string, CompetitorCompanyState> = {};
  const allocations: DailyMarketAllocationResult['playerAcquisitionByProductId'] = {};

  for (const [cid, c] of Object.entries(params.economy.competitors)) {
    nextCompetitors[cid] = {
      ...c,
      customerBaseByMarketId: { ...c.customerBaseByMarketId },
      adoptedModelIds: [...c.adoptedModelIds],
      targetMarketIds: [...c.targetMarketIds],
    };
  }

  const productsByMarket: Record<string, ProductMarketInput[]> = {};
  for (const p of params.products) {
    if (!productsByMarket[p.marketId]) productsByMarket[p.marketId] = [];
    productsByMarket[p.marketId].push(p);
  }

  for (const [marketId, rawCell] of Object.entries(params.economy.markets)) {
    let cell: MarketCellState = {
      ...rawCell,
      playerCustomersByProductId: { ...rawCell.playerCustomersByProductId },
      competitorCustomersById: { ...rawCell.competitorCustomersById },
    };

    // Ensure Day-0 initial capacity baseline is preserved
    if (cell.initialTotalPotentialCustomers === undefined) {
      cell.initialTotalPotentialCustomers = cell.totalPotentialCustomers;
    }

    // Bounded fractional logistic market pool growth (NEVER stalls from rounding on small pools!)
    let expandedPoolToday = 0;
    if (cell.growthTrend !== 0) {
      const headroomRatio =
        cell.growthTrend > 0
          ? Math.max(0, (cell.maxCapacityBound - cell.totalPotentialCustomers) / Math.max(1, cell.maxCapacityBound))
          : Math.max(0, (cell.totalPotentialCustomers - cell.minCapacityBound) / Math.max(1, cell.maxCapacityBound));
      const exactDelta =
        cell.totalPotentialCustomers * cell.growthTrend * headroomRatio + (cell.growthAccumulator ?? 0);
      const wholeDelta = Math.trunc(exactDelta);
      cell.growthAccumulator = Math.round((exactDelta - wholeDelta) * 10000) / 10000;
      if (wholeDelta !== 0) {
        const nextTotal = Math.max(
          cell.minCapacityBound,
          Math.min(cell.maxCapacityBound, cell.totalPotentialCustomers + wholeDelta)
        );
        const actualDelta = nextTotal - cell.totalPotentialCustomers;
        expandedPoolToday = Math.max(0, actualDelta);
        cell.totalPotentialCustomers = nextTotal;
        cell.addressableCustomers = Math.min(nextTotal, Math.max(0, cell.addressableCustomers + actualDelta));
        cell.unservedCustomers = Math.max(0, cell.unservedCustomers + actualDelta);
      }
    }

    // Gentle competitor evolution (weekly cadence on day % 7 === 0)
    if (params.currentDay > 0 && params.currentDay % 7 === 0) {
      for (const compId of Object.keys(cell.competitorCustomersById)) {
        const comp = nextCompetitors[compId];
        if (!comp) continue;
        // Slight quality investment when financially capable
        if (comp.financialCapability >= 65 && comp.productQuality < 92) {
          comp.productQuality = Math.round((comp.productQuality + 0.15) * 100) / 100;
        }
      }
    }

    cell = enforceMarketPoolConservation(cell);
    const saturationDrag = Math.max(0.12, 1 - cell.saturationRatio * 0.85);
    const activeDemand = Math.max(0.15, Math.min(2.0, cell.activeDemandIndex * diff.activeDemandMult));

    // Process active player products targeting this market
    const marketProducts = productsByMarket[marketId] ?? [];
    for (const prod of marketProducts) {
      const existing = cell.playerCustomersByProductId[prod.productId] ?? 0;

      // 1) Churn returns customers to unserved pool
      const qualityGap =
        prod.qualityScore - (cell.qualityExpectation + diff.qualityExpectationOffset);
      const baseDailyChurn = Math.max(0.0005, (1 - prod.retentionRate) / 30);
      const qualityChurnMult = qualityGap < 0 ? 1 + Math.abs(qualityGap) * 0.025 : Math.max(0.55, 1 - qualityGap * 0.01);
      const effectiveChurn = Math.min(
        0.15,
        baseDailyChurn * qualityChurnMult * diff.churnSensitivityMult
      );
      const churned = Math.min(existing, Math.round(existing * effectiveChurn));
      let curCount = existing - churned;
      cell.unservedCustomers += churned;
      cell.churnedPool += churned;

      // 2) New acquisition from unserved pool (capped strictly by available unserved customers)
      const priceRatio = cell.willingnessToPayUsd > 0 ? prod.pricingUsd / cell.willingnessToPayUsd : 1;
      const priceAppeal =
        priceRatio <= 1
          ? Math.min(1.4, 1 + (1 - priceRatio) * 0.45)
          : Math.max(0.1, 1 - (priceRatio - 1) * 0.75 * cell.priceSensitivity * diff.priceSensitivityMult);
      const qualityAppeal = Math.max(
        0.2,
        Math.min(1.5, (prod.qualityScore + 10) / Math.max(40, cell.qualityExpectation + diff.qualityExpectationOffset))
      );
      const awarenessFactor = 0.25 + (prod.awarenessScore / 100) * 0.75;
      const marketingBoost = 1 + Math.min(1.5, prod.marketingPressure * 0.02);

      const rawUnservedCapture = Math.round(
        cell.unservedCustomers *
          0.004 *
          activeDemand *
          saturationDrag *
          priceAppeal *
          qualityAppeal *
          awarenessFactor *
          marketingBoost *
          diff.conversionMult
      );
      const acquiredFromUnserved = Math.min(cell.unservedCustomers, Math.max(0, rawUnservedCapture));
      cell.unservedCustomers -= acquiredFromUnserved;
      curCount += acquiredFromUnserved;

      // 3) Atomic competitive switching when player beats competitor value (including saturated markets!)
      let switchedFromCompetitors = 0;
      const switchedFromCompetitorsById: Record<string, number> = {};
      const playerValueScore =
        prod.qualityScore * 0.65 +
        (1 / Math.max(0.3, priceRatio)) * 22 +
        prod.reputation * 0.25 +
        Math.min(8, prod.marketingPressure * 0.08);
      for (const [compId, compCust] of Object.entries(cell.competitorCustomersById)) {
        if (compCust <= 0) continue;
        const comp = nextCompetitors[compId];
        if (!comp) continue;
        const compPriceRatio = cell.willingnessToPayUsd > 0 ? comp.pricingUsd / cell.willingnessToPayUsd : 1;
        const compValueScore =
          (comp.productQuality * diff.competitorStrengthMult) * 0.65 +
          (1 / Math.max(0.3, compPriceRatio)) * 22 +
          comp.reputation * 0.25;
        if (playerValueScore > compValueScore + 4) {
          const edge = Math.min(0.015, (playerValueScore - compValueScore) * 0.0003);
          const switched = Math.min(compCust, Math.max(cell.unservedCustomers === 0 ? 1 : 0, Math.round(compCust * edge * diff.conversionMult)));
          if (switched > 0) {
            cell.competitorCustomersById[compId] = compCust - switched;
            comp.customerBaseByMarketId[marketId] = compCust - switched;
            switchedFromCompetitorsById[compId] = switched;
            switchedFromCompetitors += switched;
            curCount += switched;
          }
        }
      }

      const acquiredFromMarketExpansion = Math.min(expandedPoolToday, acquiredFromUnserved);
      const pureUnserved = Math.max(0, acquiredFromUnserved - acquiredFromMarketExpansion);

      cell.playerCustomersByProductId[prod.productId] = curCount;
      allocations[prod.productId] = {
        marketId,
        acquiredFromUnserved: pureUnserved,
        switchedFromCompetitors,
        switchedFromCompetitorsById,
        acquiredFromMarketExpansion,
        churnedCustomers: churned,
        netCustomerDelta: acquiredFromUnserved + switchedFromCompetitors - churned,
        finalPlayerCustomers: curCount,
        saturationRatio: cell.saturationRatio,
      };

      if (acquiredFromUnserved > 0 || switchedFromCompetitors > 0 || churned > 0) {
        const logKey = `${params.currentDay}::${prod.productId}`;
        const prevLog = cell.customerTransferLog ?? [];
        if (!prevLog.some((entry) => entry.key === logKey)) {
          cell.customerTransferLog = [
            {
              key: logKey,
              day: params.currentDay,
              productId: prod.productId,
              acquiredFromUnserved: pureUnserved,
              switchedFromCompetitorsById,
              acquiredFromMarketExpansion,
              churnedCustomers: churned,
            },
            ...prevLog,
          ].slice(0, 40);
        }
      }
    }

    // Unified competitor retention/churn & bounded unserved absorption
    for (const compId of Object.keys(cell.competitorCustomersById)) {
      const comp = nextCompetitors[compId];
      if (!comp) continue;
      const compExisting = Math.max(0, Math.round(cell.competitorCustomersById[compId] ?? 0));
      if (compExisting > 0) {
        const qualityGap = comp.productQuality - cell.qualityExpectation;
        const churnRate = Math.min(
          0.025,
          Math.max(0.0004, 0.0014 - qualityGap * 0.00002 + (activeDemand < 0.8 ? 0.001 : 0))
        );
        const compChurn = Math.min(compExisting, Math.floor(compExisting * churnRate));
        if (compChurn > 0) {
          cell.competitorCustomersById[compId] = compExisting - compChurn;
          comp.customerBaseByMarketId[marketId] = cell.competitorCustomersById[compId];
          cell.unservedCustomers += compChurn;
        }
      }
      if (cell.unservedCustomers > 0) {
        const compGain = Math.min(
          cell.unservedCustomers,
          Math.round(
            cell.unservedCustomers *
              0.00075 *
              activeDemand *
              saturationDrag *
              diff.competitorStrengthMult
          )
        );
        if (compGain > 0) {
          cell.competitorCustomersById[compId] = (cell.competitorCustomersById[compId] ?? 0) + compGain;
          comp.customerBaseByMarketId[marketId] = cell.competitorCustomersById[compId];
          cell.unservedCustomers -= compGain;
        }
      }
    }

    // Deterministic Quarterly Market Update & Reconciliation (runs strictly once per quarter!)
    const quarterIndex = Math.floor(Math.max(0, params.currentDay) / 90);
    if (quarterIndex > 0 && (cell.lastQuarterlyProcessedQuarter ?? 0) < quarterIndex) {
      const currentServed = getPlayerCustomersInMarket(cell) + getCompetitorCustomersInMarket(cell);
      const adoptionFromPool =
        cell.totalPotentialCustomers > 0
          ? Math.max(0.15, Math.min(0.98, currentServed / cell.totalPotentialCustomers))
          : 0.5;
      const nextAdoption =
        cell.marketAdoptionRate !== undefined
          ? Math.max(0.15, Math.min(0.98, Math.round((cell.marketAdoptionRate * 0.7 + adoptionFromPool * 0.3) * 1000) / 1000))
          : Math.round(adoptionFromPool * 1000) / 1000;
      cell.marketAdoptionRate = nextAdoption;

      let qPlayerRev = 0;
      for (const prod of marketProducts) {
        qPlayerRev += (cell.playerCustomersByProductId[prod.productId] ?? 0) * Math.max(0, prod.pricingUsd) * 3;
      }
      let qCompRev = 0;
      for (const [cid, cnt] of Object.entries(cell.competitorCustomersById)) {
        const comp = nextCompetitors[cid];
        if (!comp || cnt <= 0) continue;
        qCompRev += cnt * getEffectiveCompetitorMonthlyPriceUsd(comp, cell) * 3;
      }
      const qSupplierSum = Math.round((qPlayerRev + qCompRev) * 100) / 100;
      const qAddressableCap = Math.max(
        qSupplierSum,
        Math.round(cell.totalPotentialCustomers * cell.willingnessToPayUsd * 3 * 100) / 100
      );
      const qActualSpending = Math.max(
        qSupplierSum,
        Math.min(qAddressableCap, Math.round(qAddressableCap * nextAdoption * 100) / 100)
      );
      const shareSumPct =
        qActualSpending > 0 ? Math.round((qSupplierSum / qActualSpending) * 10000) / 100 : 0;

      const drivers: string[] = [];
      if (cell.growthTrend > 0) drivers.push(`structural_growth:+${(cell.growthTrend * 360 * 100).toFixed(1)}%/yr`);
      else if (cell.growthTrend < 0) drivers.push(`contraction:${(cell.growthTrend * 360 * 100).toFixed(1)}%/yr`);
      if (activeDemand >= 1.05) drivers.push('high_demand');
      else if (activeDemand <= 0.75) drivers.push('demand_cooling');
      if (cell.saturationRatio >= 0.85) drivers.push('saturated_competition');

      const prevSnaps = cell.quarterlySnapshots ?? [];
      if (!prevSnaps.some((s) => s.quarterIndex === quarterIndex)) {
        cell.quarterlySnapshots = [
          ...prevSnaps,
          {
            quarterIndex,
            day: params.currentDay,
            eligibleBuyers: cell.totalPotentialCustomers,
            addressableCapacityQuarterlyUsd: qAddressableCap,
            actualMarketSpendingQuarterlyUsd: qActualSpending,
            marketAdoptionRate: nextAdoption,
            playerRevenueUsd: Math.round(qPlayerRev * 100) / 100,
            competitorRevenueUsd: Math.round(qCompRev * 100) / 100,
            supplierShareSumPct: shareSumPct,
            reconciled: shareSumPct <= 100.01 && qActualSpending <= qAddressableCap + 0.01,
            growthDriversEn: drivers,
          },
        ].slice(-40);
      }
      cell.lastQuarterlyProcessedQuarter = quarterIndex;
    }

    cell.lastUpdatedDay = params.currentDay;
    nextMarkets[marketId] = enforceMarketPoolConservation(cell);
    if (allocations) {
      for (const prod of marketProducts) {
        if (allocations[prod.productId]) {
          allocations[prod.productId].saturationRatio = nextMarkets[marketId].saturationRatio;
        }
      }
    }
  }

  return {
    nextEconomy: {
      ...params.economy,
      markets: nextMarkets,
      competitors: nextCompetitors,
    },
    playerAcquisitionByProductId: allocations,
  };
}

/**
 * Bounded market development investment (regional expansion, localization, partnerships).
 * Increases addressable/potential market with diminishing returns, strictly capped at `maxCapacityBound`.
 */
export function investInMarketDevelopment(params: {
  economy: WorldEconomyState;
  marketId: string;
  budgetUsd: number;
  currentDay: number;
}): {
  ok: boolean;
  nextEconomy: WorldEconomyState;
  addedPotentialCustomers: number;
  addedAddressableCustomers: number;
  error?: 'market_not_found' | 'invalid_budget' | 'capacity_cap_reached';
} {
  const cell = params.economy.markets[params.marketId];
  if (!cell) {
    return {
      ok: false,
      nextEconomy: params.economy,
      addedPotentialCustomers: 0,
      addedAddressableCustomers: 0,
      error: 'market_not_found',
    };
  }
  const budget = Math.max(0, params.budgetUsd);
  if (!Number.isFinite(budget) || budget < 100) {
    return {
      ok: false,
      nextEconomy: params.economy,
      addedPotentialCustomers: 0,
      addedAddressableCustomers: 0,
      error: 'invalid_budget',
    };
  }
  const remainingHeadroom = Math.max(0, cell.maxCapacityBound - cell.totalPotentialCustomers);
  const remainingAddressableHeadroom = Math.max(0, cell.totalPotentialCustomers - cell.addressableCustomers);
  if (remainingHeadroom === 0 && remainingAddressableHeadroom === 0) {
    return {
      ok: false,
      nextEconomy: params.economy,
      addedPotentialCustomers: 0,
      addedAddressableCustomers: 0,
      error: 'capacity_cap_reached',
    };
  }

  // Diminishing returns based on cumulative development spend
  const prior = cell.developmentInvestmentUsd;
  const effRatio = 1 / (1 + prior / 5000);
  const rawPotentialAdd = Math.round((budget / 12) * effRatio);
  const addedPotential = Math.min(remainingHeadroom, Math.max(0, rawPotentialAdd));
  const rawAddressableAdd = Math.round((budget / 4) * effRatio);
  const addedAddressable = Math.min(
    cell.totalPotentialCustomers + addedPotential - cell.addressableCustomers,
    Math.max(0, rawAddressableAdd)
  );

  const updated = enforceMarketPoolConservation({
    ...cell,
    totalPotentialCustomers: cell.totalPotentialCustomers + addedPotential,
    addressableCustomers: cell.addressableCustomers + addedAddressable,
    unservedCustomers: cell.unservedCustomers + addedPotential,
    developmentInvestmentUsd: Math.round((prior + budget) * 100) / 100,
    lastUpdatedDay: params.currentDay,
  });

  return {
    ok: true,
    nextEconomy: {
      ...params.economy,
      markets: {
        ...params.economy.markets,
        [params.marketId]: updated,
      },
    },
    addedPotentialCustomers: addedPotential,
    addedAddressableCustomers: addedAddressable,
  };
}
