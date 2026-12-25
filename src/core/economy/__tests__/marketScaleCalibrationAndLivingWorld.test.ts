import { describe, expect, it } from 'vitest';
import type { AiCoreState } from '../../ai/types';
import type { StudioIdeaCategory } from '../../projects/ideaCatalog';
import { buildMarketScaleDiagnostic } from '../economyDiagnostics';
import { computeMarketFinancialModel, estimateRealisticBuyerPopulation } from '../marketBenchmarks';
import { resolveTaxonomyMarketModifiers } from '../marketTaxonomy';
import { simulateDailyMarketTick } from '../marketEngine';
import { EXPANDED_NEWS_ARCHETYPES } from '../newsCatalogExpanded';
import { FICTIONAL_RELEASE_MODELS, processDailyNewsTick } from '../newsEngine';
import { createInitialWorldEconomy, normalizeWorldEconomyOnLoad } from '../worldInit';

const ALL_CATEGORIES: StudioIdeaCategory[] = [
  'website',
  'mobile_app',
  'desktop_software',
  'game',
  'automation_tool',
  'marketing_campaign',
  'content_system',
  'research_product',
  'data_analysis',
  'digital_product',
];

describe('Market Scale Calibration & Living World Simulation', () => {
  it('calibrates all 10 Full Game product categories without collapsed toy markets or double-narrowing', () => {
    const economy = createInitialWorldEconomy('normal', 20260601);

    for (const cat of ALL_CATEGORIES) {
      const industryId =
        cat === 'game'
          ? 'game_industry'
          : cat === 'mobile_app'
          ? 'mobile_productivity'
          : cat === 'desktop_software'
          ? 'accounting_software'
          : cat === 'automation_tool'
          ? 'business_automation'
          : cat === 'data_analysis'
          ? 'crm_systems'
          : 'website_dev_services';

      const segmentId = cat === 'game' || cat === 'mobile_app' ? 'individuals' : 'small_businesses';

      // Verify starter local_area website market never collapses back to ~$10.5K/mo ($126K/yr)
      const diagLocal = buildMarketScaleDiagnostic({
        economy,
        categoryId: cat,
        industryId,
        regionId: 'local_area',
        segmentId,
        reportingPeriod: 'annual',
      });
      expect(diagLocal.annualActualMarketSpendingUsd).toBeGreaterThan(250_000);
      expect(diagLocal.monthlyActualMarketSpendingUsd).toBeGreaterThan(20_000);
      expect(diagLocal.addressableSpendingCapacityAnnualUsd).toBeGreaterThanOrEqual(
        diagLocal.annualActualMarketSpendingUsd
      );
      expect(diagLocal.lowAnnualSpendingUsd).toBeLessThan(diagLocal.annualActualMarketSpendingUsd);
      expect(diagLocal.highAnnualSpendingUsd).toBeGreaterThan(diagLocal.annualActualMarketSpendingUsd);
      expect(diagLocal.eligibleBuyerPopulation).toBeGreaterThan(0);

      // Verify city, national, and international scale monotonically
      const diagCity = buildMarketScaleDiagnostic({
        economy,
        categoryId: cat,
        industryId,
        regionId: 'city',
        segmentId,
      });
      const diagNat = buildMarketScaleDiagnostic({
        economy,
        categoryId: cat,
        industryId,
        regionId: 'national',
        segmentId,
      });
      const diagIntl = buildMarketScaleDiagnostic({
        economy,
        categoryId: cat,
        industryId,
        regionId: 'international',
        segmentId,
      });
      expect(diagCity.annualActualMarketSpendingUsd).toBeGreaterThan(
        diagLocal.annualActualMarketSpendingUsd
      );
      expect(diagNat.annualActualMarketSpendingUsd).toBeGreaterThan(
        diagCity.annualActualMarketSpendingUsd
      );
      expect(diagIntl.annualActualMarketSpendingUsd).toBeGreaterThan(
        diagNat.annualActualMarketSpendingUsd
      );
    }
  });

  it('prevents multiplicative taxonomy collapse on deep niches while preserving unit separation', () => {
    const economy = createInitialWorldEconomy('normal', 20260601);
    const webTax = { domainId: 'real_estate', verticalId: 're_property_management' };
    const webMods = resolveTaxonomyMarketModifiers('website', webTax);
    expect(webMods.nicheShareMultiplier).toBeGreaterThanOrEqual(0.12);

    const gameTax = { domainId: 'game_strategy', platformId: 'pc', audienceId: 'core' };
    const gameMods = resolveTaxonomyMarketModifiers('game', gameTax);
    expect(gameMods.nicheShareMultiplier).toBeGreaterThanOrEqual(0.015);

    // Individual vs Organization pools stay strictly separated
    const indivPop = estimateRealisticBuyerPopulation({
      industryId: 'website_dev_services',
      regionId: 'city',
      segmentId: 'individuals',
    });
    const orgPop = estimateRealisticBuyerPopulation({
      industryId: 'website_dev_services',
      regionId: 'city',
      segmentId: 'small_businesses',
    });
    expect(indivPop).toBeGreaterThan(orgPop);

    const model = computeMarketFinancialModel({
      categoryId: 'website',
      industryId: 'website_dev_services',
      regionId: 'city',
      segmentId: 'small_businesses',
      cell: economy.markets['website_dev_services::local_area::small_businesses'],
      difficulty: 'normal',
      proposedPriceUsd: 49,
      reputation: 50,
      taxonomySelection: webTax,
    });
    expect(model.financialOpportunity.addressableAnnualSpendingCapacityUsd).toBeGreaterThanOrEqual(
      model.financialOpportunity.serviceableAnnualSpendingUsd
    );
    expect(model.financialOpportunity.serviceableAnnualSpendingUsd).toBeGreaterThan(10_000_000);
  });

  it('catalogs 100+ distinct news archetypes across all 15 domains with unique IDs', () => {
    expect(EXPANDED_NEWS_ARCHETYPES.length).toBeGreaterThanOrEqual(100);
    const ids = new Set(EXPANDED_NEWS_ARCHETYPES.map((a) => a.id));
    expect(ids.size).toBe(EXPANDED_NEWS_ARCHETYPES.length);
    const domains = new Set(EXPANDED_NEWS_ARCHETYPES.map((a) => a.domain));
    expect(domains.size).toBe(15);
  });

  it('simulates 3 full years (1080 days) with staggered AI model releases, 4-8 news/month, and organic growth', () => {
    let economy = createInitialWorldEconomy('normal', 20260601);
    let aiCore: AiCoreState = {
      schemaVersion: 2,
      providers: {},
      models: {},
      accounts: {
        acc_openai_pro: {
          id: 'acc_openai_pro',
          providerId: 'openai',
          label: 'AetherMind Pro',
          planKey: 'pro',
          providerBillingModel: 'subscription',
          status: 'active',
          allowedModelIds: [],
          budget: { billingModel: 'subscription', monthlyBudgetUsd: 200, spentUsd: 0 },
        } as unknown as AiCoreState['accounts'][string],
      },
      subscriptions: {},
      executions: {},
      usageLedger: [],
    } as unknown as AiCoreState;

    const modelReleaseDays = new Map<string, number>();
    const releasesPerDay = new Map<number, number>();
    const worldNewsDays: number[] = [];
    const initialTotalCap = economy.markets['website_dev_services::local_area::small_businesses'].totalPotentialCustomers;

    for (let day = 1; day <= 1080; day++) {
      const newsRes = processDailyNewsTick({
        economy,
        aiCore,
        currentDay: day,
        simEpochMs: 1_700_000_000_000 + day * 86_400_000,
      });
      economy = newsRes.nextEconomy;
      if (newsRes.nextAiCore) aiCore = newsRes.nextAiCore;

      for (const ev of newsRes.publishedEvents) {
        const isModelRel = (ev.effects ?? []).some((e) => e.targetType === 'ai_model_release');
        if (isModelRel) {
          releasesPerDay.set(day, (releasesPerDay.get(day) ?? 0) + 1);
          const mId = ev.effects?.[0]?.targetIds?.[0] ?? ev.id;
          modelReleaseDays.set(mId, day);
        } else {
          worldNewsDays.push(day);
        }
      }

      if (day % 7 === 0) {
        const mktRes = simulateDailyMarketTick({
          economy,
          products: [],
          difficulty: 'normal',
          currentDay: day,
        });
        economy = mktRes.nextEconomy;
      }
    }

    // 1. Staggered AI model releases: ZERO batch dumps (max 1 model per day!)
    expect(modelReleaseDays.size).toBe(Object.keys(FICTIONAL_RELEASE_MODELS).length);
    for (const [, count] of releasesPerDay.entries()) {
      expect(count).toBeLessThanOrEqual(1);
    }

    // Verify releases span Years 1, 2, and 3
    const daysSorted = Array.from(modelReleaseDays.values()).sort((a, b) => a - b);
    expect(daysSorted[0]).toBeLessThanOrEqual(60);
    expect(daysSorted.some((d) => d >= 360 && d <= 720)).toBe(true);
    expect(daysSorted.some((d) => d > 720)).toBe(true);

    // Every released model is present and active in aiCore.models
    for (const spec of Object.values(FICTIONAL_RELEASE_MODELS)) {
      expect(aiCore.models[spec.id]).toBeDefined();
      expect(aiCore.models[spec.id].available).toBe(true);
    }

    // 2. Continuous varied world news: 4..8 items per 30-day simulated month
    const avgPerMonth = worldNewsDays.length / (1080 / 30);
    expect(avgPerMonth).toBeGreaterThanOrEqual(4.0);
    expect(avgPerMonth).toBeLessThanOrEqual(8.5);

    // Longest dry spell <= 14 days
    let maxGap = 0;
    for (let i = 1; i < worldNewsDays.length; i++) {
      maxGap = Math.max(maxGap, worldNewsDays[i] - worldNewsDays[i - 1]);
    }
    expect(maxGap).toBeLessThanOrEqual(14);

    // 3. World timeline populated with milestones across categories
    expect((economy.worldTimeline ?? []).length).toBeGreaterThanOrEqual(30);
    const tlCats = new Set((economy.worldTimeline ?? []).map((t) => t.category));
    expect(tlCats.has('ai_model_release')).toBe(true);

    // 4. Organic market growth & conservation invariants hold
    const finalCell = economy.markets['website_dev_services::local_area::small_businesses'];
    expect(finalCell.totalPotentialCustomers).toBeGreaterThan(initialTotalCap);
    expect(Number.isFinite(finalCell.unservedCustomers)).toBe(true);
    expect(finalCell.unservedCustomers).toBeGreaterThanOrEqual(0);
  });

  it('keeps save migration idempotent and preserves timeline state on reload', () => {
    const economy = createInitialWorldEconomy('normal', 20260601);
    const loaded1 = normalizeWorldEconomyOnLoad(economy, 'normal', 120);
    const loaded2 = normalizeWorldEconomyOnLoad(loaded1, 'normal', 120);
    expect(loaded2.worldTimeline).toEqual(loaded1.worldTimeline);
    expect(loaded2.migrationMeta?.version).toBe(loaded1.migrationMeta?.version);
  });
});
