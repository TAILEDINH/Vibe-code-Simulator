import { describe, expect, it } from 'vitest';
import {
  advanceGameTime,
  cancelMarketResearchAction,
  confirmResearchProductNameAction,
  createInitialState,
  startMarketResearchAction,
} from '../../../engine/simulation';
import { getCurrentObjective } from '../../../engine/objectives';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  ALL_STUDIO_IDEA_CATEGORIES,
  buildCategorySpecificMetrics,
  buildCompletedMarketResearchReport,
  createInitialWorldEconomy,
  getCategoryResearchTemplate,
  makeMarketId,
} from '../index';

describe('Category-Integrated Market Research Workflow (Full Game)', () => {
  it('supports ALL 10 exact Full Game product categories via the shared research engine', () => {
    expect(ALL_STUDIO_IDEA_CATEGORIES).toHaveLength(10);
    const econ = createInitialWorldEconomy('normal');

    for (const cat of ALL_STUDIO_IDEA_CATEGORIES) {
      const tpl = getCategoryResearchTemplate(cat);
      const report = buildCompletedMarketResearchReport({
        id: `test_rep_${cat}`,
        economy: econ,
        productCategoryId: cat,
        industryId: tpl.defaultIndustryId,
        regionId: 'local_area',
        segmentId: 'small_businesses',
        depth: 'standard',
        difficulty: 'normal',
        startedAtSimMs: 1000,
        completedAtSimMs: 5000,
        costUsd: 75,
        durationSimMinutes: 120,
      });

      expect(report.productCategoryId).toBe(cat);
      expect(report.categoryMetricKind).toBe(tpl.metricKind);
      expect(report.categoryMetricBreakdown?.length).toBeGreaterThan(0);

      // Strict mathematical invariants
      expect(report.tam).toBeGreaterThanOrEqual(report.sam);
      expect(report.sam).toBeGreaterThanOrEqual(report.estimatedSom);
      expect(report.totalPotentialCustomers!).toBeGreaterThanOrEqual(report.addressableCustomers!);
      expect(report.addressableCustomers!).toBeGreaterThanOrEqual(report.activePotentialBuyers!);
      expect(report.demandIndex!).toBeGreaterThanOrEqual(10);
      expect(report.demandIndex!).toBeLessThanOrEqual(100);
      expect(report.tamAnnualValueUsd!).toBeGreaterThanOrEqual(report.samAnnualValueUsd!);
      expect(report.samAnnualValueUsd!).toBeGreaterThanOrEqual(report.somAnnualValueUsd!);
      expect(report.uncertaintyMarginPct).toBe(8);
    }

    // Distinct category templates verified (website vs game vs mobile_app)
    const sampleCell = econ.markets[makeMarketId('mobile_productivity', 'city', 'individuals')];
    const webM = buildCategorySpecificMetrics({ categoryId: 'website', cell: sampleCell, depth: 'standard' });
    const mobM = buildCategorySpecificMetrics({ categoryId: 'mobile_app', cell: sampleCell, depth: 'standard' });
    const gameM = buildCategorySpecificMetrics({ categoryId: 'game', cell: sampleCell, depth: 'standard' });
    expect(webM.kind).toBe('digitalization');
    expect(mobM.kind).toBe('platform_adoption');
    expect(gameM.kind).toBe('game_genre_players');
  });

  it('blocks Hard Mode Deep Research until Academy prerequisites are met', () => {
    let hard = createInitialState(1000, 'en-US', 'hard');
    hard = { ...hard, money: 2000 };
    const res = startMarketResearchAction(hard, {
      productCategoryId: 'website',
      industryId: 'website_dev_services',
      regionId: 'local_area',
      segmentId: 'small_businesses',
      depth: 'deep',
    });
    expect(res.ok).toBe(false);
    expect(res.error).toBe('hard_academy_prerequisite_unmet');
  });

  it('supports cancellation, GameClock completion, product naming, Objective 3/11, and save/load persistence', () => {
    let state = createInitialState(1000, 'en-US', 'normal');
    state = { ...state, money: 1000, aiPlanId: 'starter' };

    // 1. Start and cancel research — must NOT complete Objective 3/11
    const startedCancel = startMarketResearchAction(state, {
      productCategoryId: 'website',
      industryId: 'website_dev_services',
      regionId: 'local_area',
      segmentId: 'small_businesses',
      depth: 'standard',
    });
    expect(startedCancel.ok).toBe(true);
    const cancelled = cancelMarketResearchAction(startedCancel.state, startedCancel.reportId!);
    expect(cancelled.economy!.researchReports.find((r) => r.id === startedCancel.reportId)?.status).toBe('cancelled');
    const afterCancelAdv = advanceGameTime(cancelled, 240, 2000).state;
    expect(getCurrentObjective(afterCancelAdv).stepIndex).toBe(3);

    // 2. Start valid Standard research, save/load mid-operation, then complete via GameClock
    const started = startMarketResearchAction(afterCancelAdv, {
      productCategoryId: 'game',
      industryId: 'mobile_productivity',
      regionId: 'city',
      segmentId: 'individuals',
      depth: 'standard',
    });
    expect(started.ok).toBe(true);
    const reloadedMid = parseAndApplyOffline(JSON.stringify(started.state), 3000).state;
    expect(reloadedMid.economy!.researchReports.some((r) => r.id === started.reportId && r.status === 'in_progress')).toBe(true);

    const completed = advanceGameTime(reloadedMid, 240, 4000).state;
    expect(completed.economy!.objective3CompletedAtSimMs).not.toBeNull();
    expect(getCurrentObjective(completed).stepIndex).not.toBe(3);

    // 3. Confirm product name -> persists across save/load
    const named = confirmResearchProductNameAction(completed, started.reportId!, 'Starlight Tactics');
    expect(named.ok).toBe(true);
    const reloadedFinal = parseAndApplyOffline(JSON.stringify(named.state), 5000).state;
    const savedRep = reloadedFinal.economy!.researchReports.find((r) => r.id === started.reportId);
    expect(savedRep?.confirmedProductName).toBe('Starlight Tactics');
    expect(savedRep?.productCategoryId).toBe('game');
  });
});
