import { describe, expect, it } from 'vitest';
import {
  assertMarketCellInvariants,
  buildCompletedMarketResearchReport,
  buildMultiSegmentMarketPosition,
  createInitialWorldEconomy,
  estimateRealisticBuyerPopulation,
  makeScopedMarketPoolId,
  normalizeMonetaryToPeriod,
  normalizeWorldEconomyOnLoad,
  parseMarketPoolId,
  simulateDailyMarketTick,
  validateMarketEconomicsSanity,
} from '..';

describe('Market Pool Architecture, Customer Segmentation & Finite Competitive Economy', () => {
  it('separates individual buyers from business organizations (no cross-unit mixing)', () => {
    // In mobile_productivity, globalIndividualBuyers is 4.69B while globalBuyerOrganizations is 6.8M.
    // Organization segments MUST stay strictly <= 6.8M (NEVER inflated to 37.5M+ by individual users!)
    const entOrgs = estimateRealisticBuyerPopulation({
      industryId: 'mobile_productivity',
      regionId: 'international',
      segmentId: 'enterprises',
    });
    const medOrgs = estimateRealisticBuyerPopulation({
      industryId: 'mobile_productivity',
      regionId: 'international',
      segmentId: 'medium_businesses',
    });
    const indivUsers = estimateRealisticBuyerPopulation({
      industryId: 'mobile_productivity',
      regionId: 'international',
      segmentId: 'individuals',
    });

    expect(entOrgs).toBeLessThan(6_800_000);
    expect(medOrgs).toBeLessThan(6_800_000);
    expect(indivUsers).toBeGreaterThan(1_000_000_000);
  });

  it('creates distinct scoped pool IDs preventing category collisions (Website vs Automation)', () => {
    const webKey = makeScopedMarketPoolId({
      spendingCategory: 'website',
      industryId: 'website_dev_services',
      regionId: 'national',
      segmentId: 'small_businesses',
    });
    const autoKey = makeScopedMarketPoolId({
      spendingCategory: 'automation_tool',
      industryId: 'website_dev_services',
      regionId: 'national',
      segmentId: 'small_businesses',
    });
    expect(webKey).not.toBe(autoKey);

    const parsedScoped = parseMarketPoolId(webKey);
    expect(parsedScoped.isScoped).toBe(true);
    expect(parsedScoped.spendingCategory).toBe('website');
    expect(parsedScoped.segmentId).toBe('small_businesses');

    const parsedLegacy = parseMarketPoolId('website_dev_services::national::small_businesses');
    expect(parsedLegacy.isScoped).toBe(false);
    expect(parsedLegacy.industryId).toBe('website_dev_services');
  });

  it('flags implausible spending per buyer instead of silently accepting invalid figures', () => {
    // 14,100 buyers spending $3.39T/day => ~$86.5B/buyer/year => MUST FAIL sanity validation!
    const res = validateMarketEconomicsSanity({
      spendingCategory: 'website',
      buyerUnit: 'individual_buyer',
      buyerUnitLabelEn: 'individual buyers',
      buyerUnitLabelVi: 'người mua cá nhân',
      eligibleBuyers: 14_100,
      servedBuyers: 10_000,
      addressableSpendingCapacityAnnualUsd: 3.39e12 * 360,
      actualMarketSpendingAnnualUsd: 3.0e12 * 360,
      remainingAddressableSpendingAnnualUsd: 0.39e12 * 360,
      marketPenetrationPct: 88.5,
      impliedAnnualSpendPerEligibleBuyerUsd: (3.39e12 * 360) / 14_100,
      impliedDailySpendPerEligibleBuyerUsd: 3.39e12 / 14_100,
    });
    expect(res.valid).toBe(false);
    expect(res.flags.some((f) => f.code === 'implausible_spend_per_buyer')).toBe(true);
  });

  it('normalizes recurring periods strictly and rejects implicit per_transaction mixing', () => {
    expect(normalizeMonetaryToPeriod(100, 'monthly', 'annual')).toBe(1200);
    expect(normalizeMonetaryToPeriod(3600, 'annual', 'daily')).toBe(10);
    expect(normalizeMonetaryToPeriod(900, 'quarterly', 'monthly')).toBe(300);
    expect(() => normalizeMonetaryToPeriod(50, 'per_transaction', 'annual')).toThrow();
    expect(normalizeMonetaryToPeriod(50, 'per_transaction', 'annual', { transactionsPerYear: 4 })).toBe(200);
  });

  it('computes weighted multi-segment share (NOT simple average of percentages)', () => {
    const pos = buildMultiSegmentMarketPosition({
      entries: [
        {
          segmentId: 'individuals',
          labelEn: 'Individuals',
          labelVi: 'Cá nhân',
          buyerUnit: 'individual_buyer',
          marketId: 'website::website_dev_services::national::individuals',
          playerRevenueUsd: 10_000,
          actualMarketSpendingUsd: 100_000, // 10%
          addressableSpendingCapacityUsd: 150_000,
          payingCustomers: 200,
        },
        {
          segmentId: 'small_businesses',
          labelEn: 'SMB',
          labelVi: 'DN Nhỏ',
          buyerUnit: 'business_organization',
          marketId: 'website::website_dev_services::national::small_businesses',
          playerRevenueUsd: 10_000,
          actualMarketSpendingUsd: 900_000, // 1.11%
          addressableSpendingCapacityUsd: 1_200_000,
          payingCustomers: 40,
        },
      ],
    });
    // Weighted share: 20,000 / 1,000,000 = 2.00% (NOT simple avg (10 + 1.11)/2 = 5.56%!)
    expect(pos.weightedCombinedSharePct).toBe(2);
    expect(pos.totalPlayerRevenueUsd).toBe(20_000);
    expect(pos.totalActualMarketSpendingUsd).toBe(1_000_000);
  });

  it('enforces zero artificial expansion at ceiling and atomic competitor displacement in saturated markets', () => {
    const econ = createInitialWorldEconomy('normal', 2026);
    const marketId = 'website_dev_services::national::small_businesses';
    econ.markets[marketId] = {
      marketId,
      industryId: 'website_dev_services',
      regionId: 'national',
      segmentId: 'small_businesses',
      buyerUnit: 'business organization',
      purchaseUnit: 'subscription',
      totalPotentialCustomers: 1000,
      minCapacityBound: 500,
      maxCapacityBound: 1000, // EXACTLY at structural ceiling!
      addressableCustomers: 1000,
      activeDemandIndex: 1.0,
      playerCustomersByProductId: { prod_player: 100 },
      competitorCustomersById: { comp_weak: 900 },
      unservedCustomers: 0, // FULLY SATURATED
      churnedPool: 0,
      exitedCustomers: 0,
      saturationRatio: 1.0,
      growthTrend: 0.05, // Must produce 0 growth at ceiling!
      willingnessToPayUsd: 50,
      priceSensitivity: 1.0,
      qualityExpectation: 65,
      regulatoryComplianceFloor: 20,
      developmentInvestmentUsd: 0,
      lastUpdatedDay: 1,
    };
    econ.competitors = {
      comp_weak: {
        id: 'comp_weak',
        name: 'Slow Corp',
        archetype: 'low_cost',
        targetMarketIds: [marketId],
        productQuality: 40, // Much weaker than player
        pricingUsd: 80, // Much more expensive
        customerBaseByMarketId: { [marketId]: 900 },
        marketingSpendDailyUsd: 10,
        reputation: 30,
        financialCapability: 30,
        techCapability: 30,
        adoptedModelIds: [],
      },
    };

    const res = simulateDailyMarketTick({
      economy: econ,
      products: [
        {
          productId: 'prod_player',
          marketId,
          qualityScore: 95,
          pricingUsd: 35,
          reputation: 90,
          awarenessScore: 90,
          retentionRate: 0.99,
          marketingPressure: 100,
        },
      ],
      difficulty: 'normal',
      currentDay: 2,
    });

    const cell = res.nextEconomy.markets[marketId];
    const alloc = res.playerAcquisitionByProductId['prod_player'];
    const inv = assertMarketCellInvariants(cell);

    expect(inv.valid).toBe(true);
    expect(cell.totalPotentialCustomers).toBe(1000); // ZERO artificial expansion at ceiling!
    expect(alloc.acquiredFromUnserved).toBe(0); // Fully saturated!
    expect(alloc.switchedFromCompetitors).toBeGreaterThan(0); // Won directly from competitor!
    // Competitor loses switched customers PLUS any own churn back to unservedCustomers (strictly conserved!)
    expect(cell.competitorCustomersById['comp_weak']).toBeLessThanOrEqual(900 - alloc.switchedFromCompetitors);
    expect(cell.playerCustomersByProductId['prod_player'] + cell.competitorCustomersById['comp_weak'] + cell.unservedCustomers).toBe(1000);
  });

  it('attaches 4-layer economics and sanity diagnostics to completed research reports and survives save/load', () => {
    const econ = createInitialWorldEconomy('normal', 2026);
    const report = buildCompletedMarketResearchReport({
      id: 'rep_test_4l',
      economy: econ,
      productCategoryId: 'website',
      industryId: 'website_dev_services',
      regionId: 'national',
      segmentId: 'small_businesses',
      depth: 'standard',
      difficulty: 'normal',
      startedAtSimMs: 0,
      completedAtSimMs: 1000,
      costUsd: 75,
      durationSimMinutes: 120,
    });
    expect(report.fourLayerEconomics).toBeDefined();
    expect(report.fourLayerEconomics!.actualMarketSpendingAnnualUsd).toBeLessThanOrEqual(
      report.fourLayerEconomics!.addressableSpendingCapacityAnnualUsd
    );
    expect(report.fourLayerEconomics!.buyerUnit).toBe('business_organization');
    expect(report.sanityDiagnostics).toBeDefined();

    const reloaded = normalizeWorldEconomyOnLoad({ ...econ, researchReports: [report] }, 'normal', 10);
    expect(reloaded.researchReports[0].fourLayerEconomics?.eligibleBuyers).toBe(
      report.fourLayerEconomics?.eligibleBuyers
    );
  });
});
