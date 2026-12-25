import { describe, expect, it } from 'vitest';
import {
  ALL_STUDIO_IDEA_CATEGORIES,
  MARKET_BENCHMARK_DATASET_VERSION,
  MARKET_BENCHMARK_REFERENCE_YEAR,
  MARKET_DATA_SOURCES,
  buildCompletedMarketResearchReport,
  createInitialWorldEconomy,
  ensureOrFindMarketCell,
  getCompatibleIndustriesForCategory,
  normalizeWorldEconomyOnLoad,
} from '..';

describe('Monetary Opportunity & Real-World Market Benchmark Simulation', () => {
  it('bundles source-tracked real-world references with required provenance metadata', () => {
    expect(MARKET_BENCHMARK_DATASET_VERSION).toBe('2025.1');
    expect(MARKET_BENCHMARK_REFERENCE_YEAR).toBe(2025);
    expect(MARKET_DATA_SOURCES.length).toBeGreaterThanOrEqual(8);
    for (const src of MARKET_DATA_SOURCES) {
      expect(src.id).toBeTruthy();
      expect(src.name).toBeTruthy();
      expect(src.url).toMatch(/^https?:\/\//);
      expect(src.dataYear).toBeGreaterThanOrEqual(2024);
      expect(src.publicationYear).toBeGreaterThanOrEqual(2024);
      expect(src.methodology.length).toBeGreaterThan(20);
      expect(['official_statistics', 'industry_report', 'documented_proxy']).toContain(src.dataType);
    }
  });

  it('produces credible multi-billion international markets separated from macro industry output', () => {
    const econ = createInitialWorldEconomy('normal');
    const report = buildCompletedMarketResearchReport({
      id: 'rep_intl_pm',
      economy: econ,
      productCategoryId: 'automation_tool',
      industryId: 'property_management',
      regionId: 'international',
      segmentId: 'small_businesses',
      depth: 'deep',
      difficulty: 'normal',
      startedAtSimMs: 1000,
      completedAtSimMs: 5000,
      costUsd: 165,
      durationSimMinutes: 240,
    });

    const fo = report.financialOpportunity!;
    expect(fo).toBeDefined();
    // International property management software market should be multi-billion USD, NOT tiny 45K!
    expect(fo.totalAnnualMarketSpendingUsd).toBeGreaterThan(10_000_000_000);
    // Strictly less than total real estate economic output (~$14.5T context)
    expect(fo.totalAnnualMarketSpendingUsd).toBeLessThan(fo.industryEconomicOutputUsd!);
    // Strict funnel invariants
    expect(fo.totalAnnualMarketSpendingUsd).toBeGreaterThanOrEqual(fo.serviceableAnnualSpendingUsd);
    expect(fo.serviceableAnnualSpendingUsd).toBeGreaterThanOrEqual(fo.obtainableAnnualRevenueUsd);
    expect(report.tamAnnualValueUsd).toBe(fo.totalAnnualMarketSpendingUsd);
    expect(report.samAnnualValueUsd).toBe(fo.serviceableAnnualSpendingUsd);
    expect(report.somAnnualValueUsd).toBe(fo.obtainableAnnualRevenueUsd);

    // Credible buyer population (>500K in international pool, NOT 45K)
    expect(report.totalPotentialCustomers!).toBeGreaterThan(500_000);

    // Multi-cohort breakdown includes individuals, micro, small, medium, large, enterprise, multinational
    expect(report.cohortBreakdowns!.length).toBeGreaterThanOrEqual(6);
    const cohortIds = report.cohortBreakdowns!.map((c) => c.cohortId);
    expect(cohortIds).toContain('individual_freelancer');
    expect(cohortIds).toContain('small_business');
    expect(cohortIds).toContain('multinational_group');

    // Competitor summary populated with explicit annual revenue
    expect(report.competitorSummary.length).toBeGreaterThanOrEqual(2);
    expect(report.competitorSummary.some((c) => (c.estimatedAnnualRevenueUsd ?? 0) > 0)).toBe(true);
    expect(report.growthProjection?.length).toBe(3);
    expect(report.dataSources!.length).toBeGreaterThan(0);
  });

  it('produces distinct financial reports across Category × Industry × Region × Segment', () => {
    const econ = createInitialWorldEconomy('normal');
    const localSite = buildCompletedMarketResearchReport({
      id: 'rep_local_site',
      economy: econ,
      productCategoryId: 'website',
      industryId: 'property_management',
      regionId: 'local_area',
      segmentId: 'small_businesses',
      depth: 'standard',
      difficulty: 'normal',
      startedAtSimMs: 1000,
      completedAtSimMs: 5000,
      costUsd: 50,
      durationSimMinutes: 120,
    });
    const intlMobile = buildCompletedMarketResearchReport({
      id: 'rep_intl_mobile',
      economy: econ,
      productCategoryId: 'mobile_app',
      industryId: 'property_management',
      regionId: 'international',
      segmentId: 'small_businesses',
      depth: 'standard',
      difficulty: 'normal',
      startedAtSimMs: 1000,
      completedAtSimMs: 5000,
      costUsd: 180,
      durationSimMinutes: 120,
    });

    expect(intlMobile.financialOpportunity!.totalAnnualMarketSpendingUsd).toBeGreaterThan(
      localSite.financialOpportunity!.totalAnnualMarketSpendingUsd * 100
    );
    expect(localSite.pricingModel).not.toBe(intlMobile.pricingModel);

    // Every Full Game category has compatible industries
    for (const cat of ALL_STUDIO_IDEA_CATEGORIES) {
      expect(getCompatibleIndustriesForCategory(cat).length).toBeGreaterThan(0);
    }
  });

  it('separates buyer counts cleanly in ensureOrFindMarketCell across unseeded international markets', () => {
    const econ = createInitialWorldEconomy('normal');
    const cell = ensureOrFindMarketCell(econ, 'ai_productivity_tools', 'international', 'small_businesses');
    // Unit-pure B2B small businesses strictly partition the 18.5M global organizations (never inflated by 310M individuals)
    expect(cell.totalPotentialCustomers).toBeGreaterThan(1_000_000);
    expect(cell.totalPotentialCustomers).toBeLessThan(18_500_000);
    expect(cell.unservedCustomers).toBeGreaterThan(0);
    expect(Object.keys(cell.competitorCustomersById).length).toBeGreaterThan(0);
  });

  it('preserves legacy v1 reports and flags legacyUnverifiedUnits without fabricating financial data', () => {
    const econ = createInitialWorldEconomy('normal');
    const legacy = {
      ...econ,
      researchReports: [
        {
          id: 'legacy_v1',
          productCategoryId: 'website',
          industryId: 'website_dev_services',
          regionId: 'local_area',
          segmentId: 'small_businesses',
          marketId: 'website_dev_services::local_area::small_businesses',
          depth: 'standard' as const,
          status: 'completed' as const,
          startedAtSimMs: 100,
          completedAtSimMs: 200,
          costUsd: 50,
          durationSimMinutes: 120,
          tam: 45000,
          sam: 32000,
          estimatedSom: 11000,
          activeDemandIndex: 0.8,
          growthTrend: 0.0004,
          competitorSummary: [],
          pricingRangeUsd: { min: 15, median: 35, max: 60 },
          requirementsEn: [],
          requirementsVi: [],
          barriersEn: [],
          barriersVi: [],
          risksEn: [],
          risksVi: [],
          confidencePct: 78,
          economicEventVersion: 1,
          stale: false,
          estimatedPmfScore: 70,
          reportVersion: 1,
        },
      ],
    };

    const normalized = normalizeWorldEconomyOnLoad(legacy, 'normal', 10);
    expect(normalized.researchReports[0].legacyUnverifiedUnits).toBe(true);
    expect(normalized.researchReports[0].financialOpportunity).toBeUndefined();
    expect(normalized.researchReports[0].tam).toBe(45000);
  });
});
