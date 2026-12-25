import industriesData from '../../../game-data/industries/industries.json';
import regionsData from '../../../game-data/regions/regions.json';
import segmentsData from '../../../game-data/customer-segments/segments.json';
import seedMarketsData from '../../../game-data/markets/seed-markets.json';
import competitorsData from '../../../game-data/competitors/competitors.json';
import type {
  CompetitorArchetype,
  CompetitorCompanyState,
  CustomerSegmentDefinition,
  IndustryDefinition,
  MarketCellState,
  RegionDefinition,
} from './types';

export const INDUSTRY_CATALOG: readonly IndustryDefinition[] =
  industriesData.industries as IndustryDefinition[];

export const INDUSTRY_BY_ID: Record<string, IndustryDefinition> = Object.fromEntries(
  INDUSTRY_CATALOG.map((i) => [i.id, i])
);

export const REGION_CATALOG: readonly RegionDefinition[] =
  regionsData.regions as RegionDefinition[];

export const REGION_BY_ID: Record<string, RegionDefinition> = Object.fromEntries(
  REGION_CATALOG.map((r) => [r.id, r])
);

export const CUSTOMER_SEGMENT_CATALOG: readonly CustomerSegmentDefinition[] =
  segmentsData.segments as CustomerSegmentDefinition[];

export const CUSTOMER_SEGMENT_BY_ID: Record<string, CustomerSegmentDefinition> = Object.fromEntries(
  CUSTOMER_SEGMENT_CATALOG.map((s) => [s.id, s])
);

export interface SeedMarketSpec {
  industryId: string;
  regionId: string;
  segmentId: string;
  totalPotentialCustomers: number;
  minCapacityBound: number;
  maxCapacityBound: number;
  initialActiveDemandIndex: number;
  baseGrowthTrend: number;
  competitorInitialShares: Record<string, number>;
}

export const SEED_MARKET_SPECS: readonly SeedMarketSpec[] =
  seedMarketsData.markets as unknown as SeedMarketSpec[];

export interface SeedCompetitorSpec {
  id: string;
  name: string;
  archetype: CompetitorArchetype;
  productQuality: number;
  pricingUsd: number;
  marketingSpendDailyUsd: number;
  reputation: number;
  financialCapability: number;
  techCapability: number;
}

export const SEED_COMPETITOR_SPECS: readonly SeedCompetitorSpec[] =
  competitorsData.competitors as SeedCompetitorSpec[];

export function makeMarketId(industryId: string, regionId: string, segmentId: string): string {
  return `${industryId}::${regionId}::${segmentId}`;
}

export function resolveDefaultMarketForCategory(projectCategory?: string): {
  industryId: string;
  regionId: string;
  segmentId: string;
  marketId: string;
} {
  const cat = (projectCategory ?? '').toLowerCase();
  const matchedIndustry =
    INDUSTRY_CATALOG.find((ind) => ind.mappedProjectCategories.includes(cat)) ??
    INDUSTRY_BY_ID['website_dev_services'] ??
    INDUSTRY_CATALOG[0];

  const seedMatch = SEED_MARKET_SPECS.find((m) => m.industryId === matchedIndustry.id);
  const industryId = seedMatch?.industryId ?? matchedIndustry.id;
  const regionId = seedMatch?.regionId ?? 'city';
  const segmentId = seedMatch?.segmentId ?? matchedIndustry.defaultSegments[0] ?? 'small_businesses';

  return {
    industryId,
    regionId,
    segmentId,
    marketId: makeMarketId(industryId, regionId, segmentId),
  };
}

export function createInitialMarketCellsAndCompetitors(): {
  markets: Record<string, MarketCellState>;
  competitors: Record<string, CompetitorCompanyState>;
} {
  const competitors: Record<string, CompetitorCompanyState> = {};
  for (const c of SEED_COMPETITOR_SPECS) {
    competitors[c.id] = {
      id: c.id,
      name: c.name,
      archetype: c.archetype,
      targetMarketIds: [],
      productQuality: c.productQuality,
      pricingUsd: c.pricingUsd,
      customerBaseByMarketId: {},
      marketingSpendDailyUsd: c.marketingSpendDailyUsd,
      reputation: c.reputation,
      financialCapability: c.financialCapability,
      techCapability: c.techCapability,
      adoptedModelIds: [],
    };
  }

  const markets: Record<string, MarketCellState> = {};
  for (const spec of SEED_MARKET_SPECS) {
    const ind = INDUSTRY_BY_ID[spec.industryId];
    const reg = REGION_BY_ID[spec.regionId];
    const seg = CUSTOMER_SEGMENT_BY_ID[spec.segmentId];
    if (!ind || !reg || !seg) continue;

    const marketId = makeMarketId(spec.industryId, spec.regionId, spec.segmentId);
    const total = Math.max(100, Math.round(spec.totalPotentialCustomers));
    const compCustomers: Record<string, number> = {};
    let allocated = 0;

    for (const [compId, rawShare] of Object.entries(spec.competitorInitialShares)) {
      const share = Math.max(0, Math.min(1, rawShare));
      const count = Math.min(total - allocated, Math.round(total * share));
      if (count <= 0) continue;
      compCustomers[compId] = count;
      allocated += count;
      if (competitors[compId]) {
        if (!competitors[compId].targetMarketIds.includes(marketId)) {
          competitors[compId].targetMarketIds.push(marketId);
        }
        competitors[compId].customerBaseByMarketId[marketId] = count;
      }
    }

    const unserved = Math.max(0, total - allocated);
    const wtp = Math.round(
      ind.baseWillingnessToPayUsd * seg.willingnessToPayMult * reg.purchasingPowerMult * 100
    ) / 100;

    markets[marketId] = {
      marketId,
      industryId: spec.industryId,
      regionId: spec.regionId,
      segmentId: spec.segmentId,
      buyerUnit: seg.buyerUnitEn,
      purchaseUnit: ind.purchaseUnitEn,
      totalPotentialCustomers: total,
      minCapacityBound: Math.max(100, Math.round(spec.minCapacityBound)),
      maxCapacityBound: Math.max(total, Math.round(spec.maxCapacityBound)),
      addressableCustomers: Math.round(total * 0.82),
      activeDemandIndex: spec.initialActiveDemandIndex,
      playerCustomersByProductId: {},
      competitorCustomersById: compCustomers,
      unservedCustomers: unserved,
      churnedPool: 0,
      exitedCustomers: 0,
      saturationRatio: total > 0 ? Math.round((allocated / total) * 10000) / 10000 : 0,
      growthTrend: spec.baseGrowthTrend,
      willingnessToPayUsd: wtp,
      priceSensitivity: seg.priceSensitivity,
      qualityExpectation: Math.max(
        35,
        Math.min(98, ind.baseQualityExpectation + seg.qualityExpectationOffset)
      ),
      regulatoryComplianceFloor: Math.round(ind.regulatorySensitivity * reg.regulatoryStrictness * 60),
      developmentInvestmentUsd: 0,
      lastUpdatedDay: 0,
    };
  }

  return { markets, competitors };
}
