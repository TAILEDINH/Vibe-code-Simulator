import { describe, expect, it } from 'vitest';
import {
  buildPortfolioMarketShareSummary,
  buildProductMarketShareSnapshot,
  createInitialWorldEconomy,
  normalizeWorldEconomyOnLoad,
  recordMarketShareHistorySnapshot,
} from '..';
import { recordCanonicalFinancialEvent } from '../../finance';
import type { ProductRecord } from '../../products/productRegistry';
import type { GameState } from '../../../types/game';

function makeProduct(partial: Partial<ProductRecord> & { productId: string; title: string; category: ProductRecord['category'] }): ProductRecord {
  return {
    sourceProjectId: `proj_${partial.productId}`,
    description: '',
    visualDirection: '',
    productType: partial.category,
    version: 'v1.0.0',
    currentVersionId: `v1_${partial.productId}`,
    creationDate: 0,
    deliveryDate: 0,
    currentStatus: 'delivered',
    qualityScore: 84,
    technicalQualityScore: 84,
    publicUserRating: 4.6,
    totalReviewCount: 25,
    activeUsers: 1200,
    experienceDimensions: { ux: 80, performance: 80, reliability: 80, features: 80, value: 80 } as ProductRecord['experienceDimensions'],
    reviews: [],
    featureSummary: [],
    knownIssues: [],
    qaSummary: '',
    technologyStack: [],
    relatedArtifacts: [],
    developmentHistory: [],
    usageBreakdown: { totalTokens: 0, totalCostUsd: 0, byModel: {}, byStage: {}, requestCount: 0 } as ProductRecord['usageBreakdown'],
    totalTokenUsage: 0,
    totalEstimatedCost: 0,
    deliveryNotes: '',
    versions: [],
    businessMetrics: {
      monetizationModel: 'subscription',
      pricingUsd: 50,
      awarenessScore: 60,
      dailyVisitors: 800,
      activeUsers: 1200,
      payingCustomers: 100,
      leads: 300,
      qualifiedLeads: 150,
      conversionRate: 0.08,
      retentionRate: 0.9,
      churnRate: 0.1,
      dailyRevenue: 500,
      mrrUsd: 15000,
      dailyNetProfit: 300,
      daysLive: 10,
      dailyHistory: [],
    } as ProductRecord['businessMetrics'],
    ...partial,
  };
}

function makeTestState(): GameState {
  const econ = createInitialWorldEconomy('normal', 2026);
  const marketId = 'website_dev_services::national::small_businesses';

  // Build deterministic market cell + competitors with exact known spending baseline
  econ.markets[marketId] = {
    marketId,
    industryId: 'website_dev_services',
    regionId: 'national',
    segmentId: 'small_businesses',
    buyerUnit: 'company',
    purchaseUnit: 'subscription',
    totalPotentialCustomers: 10000,
    minCapacityBound: 5000,
    maxCapacityBound: 20000,
    addressableCustomers: 8000,
    activeDemandIndex: 0.8,
    playerCustomersByProductId: { prod_a: 100 },
    competitorCustomersById: { comp_alpha: 4000, comp_beta: 2000 },
    unservedCustomers: 3900,
    churnedPool: 0,
    exitedCustomers: 0,
    saturationRatio: 0.61,
    growthTrend: 0.0005,
    willingnessToPayUsd: 50,
    priceSensitivity: 1.0,
    qualityExpectation: 70,
    regulatoryComplianceFloor: 20,
    developmentInvestmentUsd: 0,
    lastUpdatedDay: 30,
  };

  econ.competitors = {
    comp_alpha: {
      id: 'comp_alpha',
      name: 'Alpha Cloud Corp',
      archetype: 'market_leader',
      targetMarketIds: [marketId],
      productQuality: 85,
      pricingUsd: 50, // 4000 * 50 = $200,000 / month
      customerBaseByMarketId: { [marketId]: 4000 },
      marketingSpendDailyUsd: 500,
      reputation: 88,
      financialCapability: 90,
      techCapability: 85,
      adoptedModelIds: [],
    },
    comp_beta: {
      id: 'comp_beta',
      name: 'Beta Web Studio',
      archetype: 'low_cost',
      targetMarketIds: [marketId],
      productQuality: 72,
      pricingUsd: 35, // 2000 * 35 = $70,000 / month
      customerBaseByMarketId: { [marketId]: 2000 },
      marketingSpendDailyUsd: 250,
      reputation: 70,
      financialCapability: 70,
      techCapability: 75,
      adoptedModelIds: [],
    },
  };

  // Explicit benchmark report with $1,000,000/month ($12,000,000/year) serviceable market
  econ.researchReports = [
    {
      id: 'rep_web_nat',
      productCategoryId: 'website',
      industryId: 'website_dev_services',
      regionId: 'national',
      segmentId: 'small_businesses',
      marketId,
      depth: 'deep',
      status: 'completed',
      startedAtSimMs: 0,
      completedAtSimMs: 1000,
      costUsd: 165,
      durationSimMinutes: 240,
      tam: 10000,
      sam: 8000,
      estimatedSom: 1200,
      activeDemandIndex: 0.8,
      growthTrend: 0.0005,
      competitorSummary: [],
      pricingRangeUsd: { min: 20, median: 50, max: 120 },
      requirementsEn: [],
      requirementsVi: [],
      barriersEn: [],
      barriersVi: [],
      risksEn: [],
      risksVi: [],
      confidencePct: 91,
      economicEventVersion: 1,
      stale: false,
      estimatedPmfScore: 78,
      referenceYear: 2025,
      financialOpportunity: {
        totalAnnualMarketSpendingUsd: 15_000_000,
        serviceableAnnualSpendingUsd: 12_000_000,
        obtainableAnnualRevenueUsd: 1_200_000,
        threeYearObtainableRevenueUsd: 3_600_000,
        activeDemandAnnualSpendingUsd: 9_600_000,
        activeIntentBuyerCount: 4000,
        activeIntentBuyerUnitEn: 'companies',
        activeIntentBuyerUnitVi: 'doanh nghiệp',
        avgAnnualSpendPerBuyerUsd: 1500,
        annualGrowthRatePct: 12,
        industryEconomicOutputUsd: null,
        assumptionsEn: '',
        assumptionsVi: '',
        deduplicationNoteEn: '',
        deduplicationNoteVi: '',
      },
    },
  ];

  // Historical observation on Day 30 (player had 2% share)
  econ.marketShareHistory = [
    {
      id: `${marketId}::d30`,
      day: 30,
      dayKey: '2026-01-30',
      marketId,
      periodDays: 30,
      relevantMarketSpendingUsd: 1_000_000,
      playerRevenueByProductId: { prod_a: 20_000 },
      competitorRevenueById: { comp_alpha: 200_000, comp_beta: 70_000 },
      unservedMarketSpendingUsd: 710_000,
      playerSharePctByProductId: { prod_a: 2.0 },
      competitorSharePctById: { comp_alpha: 20.0, comp_beta: 7.0 },
      totalPotentialCustomers: 10000,
      sourceKind: 'simulated',
    },
  ];

  const prodA = makeProduct({
    productId: 'prod_a',
    title: 'LaunchFlow Site',
    category: 'website',
    researchReportId: 'rep_web_nat',
    targetMarketId: marketId,
    targetIndustryId: 'website_dev_services',
    targetRegionId: 'national',
    targetSegmentId: 'small_businesses',
  });
  const prodB = makeProduct({
    productId: 'prod_b',
    title: 'Companion Funnel',
    category: 'website',
    researchReportId: 'rep_web_nat',
    targetMarketId: marketId,
    targetIndustryId: 'website_dev_services',
    targetRegionId: 'national',
    targetSegmentId: 'small_businesses',
  });
  const prodIncompatible = makeProduct({
    productId: 'prod_game',
    title: 'Orbit Tactics',
    category: 'game',
    targetMarketId: 'game_industry::international::individuals',
    targetIndustryId: 'game_industry',
    targetRegionId: 'international',
    targetSegmentId: 'individuals',
  });

  let money = 0;
  let ledger: GameState['financialLedger'] = {
    transactions: [],
    dailySummaries: [],
    processedEventKeys: [],
    openingCashUsd: 0,
  };
  const pushRev = (dayKey: string, productId: string, amountUsd: number) => {
    const res = recordCanonicalFinancialEvent({
      moneyUsd: money,
      ledger,
      timestampSimMs: Date.UTC(2026, 1, Number(dayKey.split('-')[2] || 1)),
      dayKey,
      type: 'income',
      category: 'product_revenue',
      amountUsd,
      productId,
      descriptionEn: 'rev',
      descriptionVi: 'rev',
    });
    money = res.nextMoneyUsd;
    ledger = res.nextLedger;
  };
  pushRev('2026-02-20', 'prod_a', 30_000);
  pushRev('2026-02-22', 'prod_b', 10_000);

  return {
    locale: 'en',
    difficulty: 'normal',
    money,
    reputation: 50,
    worldStage: 'stage_0_rented_room',
    calendar: {
      totalDaysElapsed: 60,
    } as GameState['calendar'],
    gameClock: {
      simEpochMs: Date.UTC(2026, 1, 28),
    } as GameState['gameClock'],
    financialLedger: ledger,
    productRegistry: [prodA, prodB, prodIncompatible],
    economy: econ,
  } as unknown as GameState;
}

describe('Market Share & Competitive Positioning Engine', () => {
  it('computes period-matched share, reconciles 100% distribution, and separates pp vs relative growth', () => {
    const state = makeTestState();
    const prodA = state.productRegistry[0];
    const snap = buildProductMarketShareSnapshot({ state, product: prodA, period: 'monthly' });

    expect(snap.status).toBe('ready');
    expect(snap.hasDataInconsistency).toBe(false);
    // 10-day-old product in a 30-day window must be flagged immature (no silent annualization!)
    expect(snap.isImmaturePeriod).toBe(true);
    expect(snap.playerProductRevenueUsd).toBe(30_000);
    expect(snap.otherPlayerProductsRevenueUsd).toBe(10_000);

    // 100% Distribution reconciliation
    const slicePctSum = snap.slices.reduce((s, x) => s + x.sharePct, 0);
    expect(slicePctSum).toBeCloseTo(100, 1);

    // Remaining market must NOT be labeled as a named competitor
    const residual = snap.slices.find((s) => s.kind === 'remaining_market');
    expect(residual).toBeDefined();
    expect(residual!.labelEn.toLowerCase()).toContain('remaining');

    // Customer share uses payingCustomers (100 / 10000 = 1.00%), NOT activeUsers (1200)
    expect(snap.customerSharePct).toBe(1);

    // Historical change: previous day 30 was 2.00%; verify pp & relative growth formula consistency
    expect(snap.previousSharePct).toBe(2);
    expect(snap.shareChangePercentagePoints).toBeCloseTo(snap.revenueSharePct - 2, 2);
    expect(snap.relativeShareGrowthPct).toBeCloseTo(
      ((snap.revenueSharePct - 2) / 2) * 100,
      1
    );
  });

  it('returns explicit pre_launch state for unlaunched/archived products', () => {
    const state = makeTestState();
    const preLaunch = makeProduct({
      productId: 'prod_draft',
      title: 'Draft App',
      category: 'website',
      businessMetrics: undefined,
    });
    const snap = buildProductMarketShareSnapshot({ state, product: preLaunch, period: 'monthly' });
    expect(snap.status).toBe('pre_launch');
    expect(snap.slices).toHaveLength(0);
  });

  it('raises hasDataInconsistency instead of silently normalizing negative residual', () => {
    const state = makeTestState();
    state.economy!.researchReports[0].financialOpportunity!.serviceableAnnualSpendingUsd = 100_000; // tiny denom vs $270k/mo comp rev
    const snap = buildProductMarketShareSnapshot({
      state,
      product: state.productRegistry[0],
      period: 'monthly',
    });
    expect(snap.hasDataInconsistency).toBe(true);
    expect(snap.remainingMarketOpportunityUsd).toBe(0);
    expect(snap.slices).toHaveLength(0);
    expect(snap.inconsistencyMessageEn).toBeTruthy();
  });

  it('aggregates compatible portfolio products without mixing incompatible markets', () => {
    const state = makeTestState();
    const summary = buildPortfolioMarketShareSummary({ state, period: 'monthly' });
    expect(summary.groups).toHaveLength(2);
    const webGroup = summary.groups.find((g) => g.marketId.includes('website_dev_services'))!;
    const gameGroup = summary.groups.find((g) => g.marketId.includes('game_industry'))!;
    expect(webGroup.products).toHaveLength(2);
    expect(webGroup.combinedPlayerRevenueUsd).toBe(40_000);
    expect(gameGroup.products).toHaveLength(1);
    expect(gameGroup.combinedPlayerRevenueUsd).toBe(0);
  });

  it('deduplicates marketShareHistory across fast-forward and preserves it on save/load', () => {
    const state = makeTestState();
    const econ1 = recordMarketShareHistorySnapshot({
      state,
      economy: state.economy!,
      dayNumber: 60,
      dayKey: '2026-02-28',
    });
    const econ2 = recordMarketShareHistorySnapshot({
      state,
      economy: econ1,
      dayNumber: 60,
      dayKey: '2026-02-28',
    });
    expect(econ1.marketShareHistory!.length).toBe(econ2.marketShareHistory!.length);

    const reloaded = normalizeWorldEconomyOnLoad(econ2, 'normal', 60);
    expect(reloaded.marketShareHistory!.length).toBe(econ2.marketShareHistory!.length);
  });
});
