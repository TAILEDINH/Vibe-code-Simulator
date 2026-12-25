import { describe, expect, it } from 'vitest';
import {
  ALL_STUDIO_IDEA_CATEGORIES,
  GAME_PLATFORMS,
  MARKET_DATA_SOURCES,
  REAL_ESTATE_ACTIVITIES,
  TAXONOMY_NODES,
  assessGameProjectComplexity,
  buildCompletedMarketResearchReport,
  createInitialWorldEconomy,
  getChildTaxonomyNodes,
  getCompatibleHybridTags,
  getRootDomainsForCategory,
  normalizeWorldEconomyOnLoad,
  resolveTaxonomyMarketModifiers,
  validateTaxonomySelection,
} from '..';

describe('Deep Market Taxonomy, Game Complexity & Source Citations', () => {
  it('guarantees zero cross-domain leaks across ALL 10 Full Game categories', () => {
    expect(ALL_STUDIO_IDEA_CATEGORIES).toHaveLength(10);
    const gameRoots = getRootDomainsForCategory('game');
    expect(gameRoots.length).toBeGreaterThanOrEqual(13);
    for (const root of gameRoots) {
      expect(root.baseIndustryId).toBe('game_industry');
      expect(['website_dev_services', 'mobile_productivity', 'edtech']).not.toContain(
        root.baseIndustryId
      );
    }

    // Strict ID-based compatibility rejection
    const badCheck = validateTaxonomySelection('game', {
      domainId: 'dom_real_estate',
    });
    expect(badCheck.valid).toBe(false);

    const gameSubgenres = TAXONOMY_NODES.filter(
      (n) => n.compatibleCategories.includes('game') && n.nodeType === 'subgenre'
    );
    expect(gameSubgenres.length).toBeGreaterThanOrEqual(40);
  });

  it('produces genuinely different reports for distinct Game subgenres/platforms & keeps complexity separate from TAM', () => {
    const econ = createInitialWorldEconomy('normal');
    const simpleProto = assessGameProjectComplexity({
      visualDimension: '2d',
      artScope: 'minimal',
      worldScale: 'small',
      networking: 'offline',
    });
    const mmo3d = assessGameProjectComplexity({
      visualDimension: '3d',
      artScope: 'realistic',
      worldScale: 'open_world',
      networking: 'mmo',
      liveOps: true,
      crossPlatform: true,
      antiCheat: true,
    });
    expect(mmo3d.score).toBeGreaterThan(simpleProto.score + 40);
    expect(mmo3d.estimatedDevCostUsd).toBeGreaterThan(simpleProto.estimatedDevCostUsd * 5);

    const tycoonSimple = buildCompletedMarketResearchReport({
      id: 'g_tycoon_simple',
      economy: econ,
      productCategoryId: 'game',
      industryId: 'game_industry',
      regionId: 'international',
      segmentId: 'individuals',
      depth: 'deep',
      difficulty: 'normal',
      startedAtSimMs: 100,
      completedAtSimMs: 200,
      costUsd: 165,
      durationSimMinutes: 240,
      taxonomySelection: {
        domainId: 'game_simulation',
        verticalId: 'game_business_sim',
        nicheId: 'game_management_tycoon',
        secondaryTagId: 'hybrid_mgmt_tycoon',
        platformId: 'pc',
        formatId: 'single_player',
        monetizationId: 'premium',
        audienceId: 'core_enthusiasts',
      },
      gameComplexity: simpleProto,
    });

    const tycoonComplex = buildCompletedMarketResearchReport({
      id: 'g_tycoon_complex',
      economy: econ,
      productCategoryId: 'game',
      industryId: 'game_industry',
      regionId: 'international',
      segmentId: 'individuals',
      depth: 'deep',
      difficulty: 'normal',
      startedAtSimMs: 100,
      completedAtSimMs: 200,
      costUsd: 165,
      durationSimMinutes: 240,
      taxonomySelection: tycoonSimple.taxonomySelection,
      gameComplexity: mmo3d,
    });

    // Complexity MUST NOT inflate market TAM!
    expect(tycoonComplex.financialOpportunity!.totalAnnualMarketSpendingUsd).toBe(
      tycoonSimple.financialOpportunity!.totalAnnualMarketSpendingUsd
    );
    expect(tycoonComplex.financialOpportunity!.serviceableAnnualSpendingUsd).toBe(
      tycoonSimple.financialOpportunity!.serviceableAnnualSpendingUsd
    );

    const shooterReport = buildCompletedMarketResearchReport({
      id: 'g_shooter',
      economy: econ,
      productCategoryId: 'game',
      industryId: 'game_industry',
      regionId: 'international',
      segmentId: 'individuals',
      depth: 'deep',
      difficulty: 'normal',
      startedAtSimMs: 100,
      completedAtSimMs: 200,
      costUsd: 165,
      durationSimMinutes: 240,
      taxonomySelection: {
        domainId: 'game_shooter',
        verticalId: 'game_extraction_shooter',
        platformId: 'cross_platform',
        formatId: 'online_pvp',
        monetizationId: 'free_to_play',
        audienceId: 'competitive_esports',
      },
    });

    expect(shooterReport.financialOpportunity!.serviceableAnnualSpendingUsd).not.toBe(
      tycoonSimple.financialOpportunity!.serviceableAnnualSpendingUsd
    );
    expect(getCompatibleHybridTags('game_simulation').length).toBeGreaterThan(0);
    expect(GAME_PLATFORMS.length).toBeGreaterThanOrEqual(5);
  });

  it('separates Real Estate property types, business activities & submarkets cleanly', () => {
    const verticals = getChildTaxonomyNodes('dom_real_estate', 'automation_tool');
    expect(verticals.map((v) => v.id)).toContain('re_residential');
    expect(verticals.map((v) => v.id)).toContain('re_commercial');
    expect(verticals.map((v) => v.id)).toContain('re_industrial');
    expect(REAL_ESTATE_ACTIVITIES.length).toBeGreaterThanOrEqual(8);

    const mfMods = resolveTaxonomyMarketModifiers('automation_tool', {
      domainId: 'dom_real_estate',
      verticalId: 're_residential',
      nicheId: 're_res_multifamily',
      activityId: 're_act_property_mgmt',
    });
    const officeMods = resolveTaxonomyMarketModifiers('automation_tool', {
      domainId: 'dom_real_estate',
      verticalId: 're_commercial',
      nicheId: 're_com_office',
      activityId: 're_act_asset_mgmt',
    });
    expect(mfMods.pathEn).toContain('Multi-Family');
    expect(officeMods.pathEn).toContain('Office Leasing');
    expect(mfMods.pricingMultiplier).not.toBe(officeMods.pricingMultiplier);
  });

  it('flags legacy game reports bound to unrelated industries for reclassification without deleting them', () => {
    const econ = createInitialWorldEconomy('normal');
    const legacy = {
      ...econ,
      researchReports: [
        {
          id: 'old_game_leak',
          productCategoryId: 'game',
          industryId: 'website_dev_services',
          regionId: 'local_area',
          segmentId: 'small_businesses',
          marketId: 'website_dev_services::local_area::small_businesses',
          depth: 'standard' as const,
          status: 'completed' as const,
          startedAtSimMs: 1,
          completedAtSimMs: 2,
          costUsd: 50,
          durationSimMinutes: 120,
          tam: 1000,
          sam: 500,
          estimatedSom: 100,
          activeDemandIndex: 0.7,
          growthTrend: 0.001,
          competitorSummary: [],
          pricingRangeUsd: { min: 10, median: 20, max: 30 },
          requirementsEn: [],
          requirementsVi: [],
          barriersEn: [],
          barriersVi: [],
          risksEn: [],
          risksVi: [],
          confidencePct: 78,
          economicEventVersion: 1,
          stale: false,
          estimatedPmfScore: 50,
          reportVersion: 1,
        },
      ],
    };
    const migrated = normalizeWorldEconomyOnLoad(legacy, 'normal', 5);
    expect(migrated.researchReports[0].id).toBe('old_game_leak');
    expect(migrated.researchReports[0].needsReclassification).toBe(true);
  });

  it('verifies all bundled source citations have valid URLs and provenance metadata', () => {
    expect(MARKET_DATA_SOURCES.length).toBeGreaterThanOrEqual(12);
    for (const s of MARKET_DATA_SOURCES) {
      expect(s.url).toMatch(/^https?:\/\//);
      expect(s.publicationYear).toBeGreaterThanOrEqual(2024);
      expect(s.methodology.length).toBeGreaterThan(20);
    }
  });
});
