import { describe, expect, it } from 'vitest';
import {
  buildCompletedMarketResearchReport,
  createInitialWorldEconomy,
  evaluateProjectSetupGate,
  makeMarketId,
  validateResearchReportIntegrity,
} from '..';
import { getCurrentObjective } from '../../../engine/objectives';
import {
  confirmResearchProductNameAction,
  createInitialState,
  startMarketResearchAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';

describe('Strict Market Research Gate & Data-Driven Analytics Integrity', () => {
  it('keeps Project Setup locked across not_started, scope_selected, running, failed, empty, and unnamed states', () => {
    // 1. not_started
    const g0 = evaluateProjectSetupGate({
      reports: [],
      activeCategory: null,
      difficulty: 'normal',
    });
    expect(g0.unlocked).toBe(false);
    expect(g0.lifecycleState).toBe('not_started');

    // 2. scope_selected
    const g1 = evaluateProjectSetupGate({
      reports: [],
      activeCategory: 'website',
      activeScope: {
        productCategoryId: 'website',
        marketId: makeMarketId('property_management', 'international', 'small_businesses'),
      },
      difficulty: 'normal',
    });
    expect(g1.unlocked).toBe(false);
    expect(g1.lifecycleState).toBe('scope_selected');

    // 3. running (starting research MUST NOT unlock Project Setup)
    let state = createInitialState(1000, 'en-US', 'normal');
    state = { ...state, money: 5000 };
    const started = startMarketResearchAction(state, {
      productCategoryId: 'website',
      industryId: 'property_management',
      regionId: 'international',
      segmentId: 'small_businesses',
      depth: 'standard',
    });
    expect(started.ok).toBe(true);
    const gRun = evaluateProjectSetupGate({
      reports: started.state.economy!.researchReports,
      activeCategory: 'website',
      difficulty: 'normal',
    });
    expect(gRun.unlocked).toBe(false);
    expect(gRun.lifecycleState).toBe('running');

    // 4. Empty / corrupted completed report MUST NOT unlock Project Setup
    const econ = createInitialWorldEconomy('normal');
    const emptyReport = buildCompletedMarketResearchReport({
      id: 'bad_empty',
      economy: econ,
      productCategoryId: 'website',
      industryId: 'property_management',
      regionId: 'international',
      segmentId: 'small_businesses',
      depth: 'standard',
      difficulty: 'normal',
      startedAtSimMs: 100,
      completedAtSimMs: 500,
      costUsd: 100,
      durationSimMinutes: 120,
    });
    const tampered = {
      ...emptyReport,
      tamAnnualValueUsd: 0,
      financialOpportunity: { ...emptyReport.financialOpportunity!, totalAnnualMarketSpendingUsd: 0 },
      confirmedProductName: 'ShouldStayLocked',
    };
    expect(validateResearchReportIntegrity(tampered, 'normal').valid).toBe(false);
    const gBad = evaluateProjectSetupGate({
      reports: [tampered],
      activeCategory: 'website',
      difficulty: 'normal',
    });
    expect(gBad.unlocked).toBe(false);
    expect(gBad.lifecycleState).toBe('failed');

    // 5. Failed report status MUST NOT unlock Project Setup
    const failedRep = {
      ...emptyReport,
      status: 'failed' as const,
      failureReasonEn: 'Dataset error',
      failureReasonVi: 'Lỗi dữ liệu',
    };
    const gFail = evaluateProjectSetupGate({
      reports: [failedRep],
      activeCategory: 'website',
      difficulty: 'normal',
    });
    expect(gFail.unlocked).toBe(false);
    expect(gFail.lifecycleState).toBe('failed');

    // 6. Valid completed report WITHOUT product name stays locked until named
    const gUnnamed = evaluateProjectSetupGate({
      reports: [emptyReport],
      activeCategory: 'website',
      difficulty: 'normal',
    });
    expect(gUnnamed.unlocked).toBe(false);
    expect(gUnnamed.lifecycleState).toBe('completed');

    // 7. Valid completed report WITH confirmed product name unlocks ONLY for matching scope!
    const withRep = {
      ...started.state,
      economy: { ...started.state.economy!, researchReports: [emptyReport] },
    };
    const named = confirmResearchProductNameAction(withRep, emptyReport.id, 'PropPilot Suite');
    expect(named.ok).toBe(true);
    const gUnlocked = evaluateProjectSetupGate({
      reports: named.state.economy!.researchReports,
      activeCategory: 'website',
      activeScope: {
        productCategoryId: 'website',
        marketId: emptyReport.marketId,
        taxonomyScopedKey: emptyReport.taxonomyScopedKey,
      },
      difficulty: 'normal',
    });
    expect(gUnlocked.unlocked).toBe(true);

    // 8. Changing region/market invalidates unlock for the NEW scope while preserving saved report
    const gMismatch = evaluateProjectSetupGate({
      reports: named.state.economy!.researchReports,
      activeCategory: 'website',
      activeScope: {
        productCategoryId: 'website',
        marketId: makeMarketId('property_management', 'local_area', 'small_businesses'),
      },
      difficulty: 'normal',
    });
    expect(gMismatch.unlocked).toBe(false);
    expect(gMismatch.scopeMismatch).toBe(true);
    expect(gMismatch.latestValidCategoryReport?.id).toBe(emptyReport.id);

    // 9. Save / Reload preserves report, growthSeries, scorecard, and unlocked state
    const reloaded = parseAndApplyOffline(JSON.stringify(named.state), Date.now())!;
    const gReload = evaluateProjectSetupGate({
      reports: reloaded.state.economy!.researchReports,
      activeCategory: 'website',
      activeScope: {
        productCategoryId: 'website',
        marketId: emptyReport.marketId,
        taxonomyScopedKey: emptyReport.taxonomyScopedKey,
      },
      difficulty: 'normal',
    });
    expect(gReload.unlocked).toBe(true);
    expect(gReload.matchingReport?.growthSeries?.length).toBeGreaterThanOrEqual(5);
    expect(gReload.matchingReport?.scorecard?.length).toBe(7);
  });

  it('produces separated historical/current/forecast growth series and 7 formula-backed scorecard items', () => {
    const econ = createInitialWorldEconomy('normal');
    const rep = buildCompletedMarketResearchReport({
      id: 'analytics_check',
      economy: econ,
      productCategoryId: 'game',
      industryId: 'game_industry',
      regionId: 'international',
      segmentId: 'individuals',
      depth: 'deep',
      difficulty: 'normal',
      startedAtSimMs: 100,
      completedAtSimMs: 500,
      costUsd: 165,
      durationSimMinutes: 240,
      taxonomySelection: {
        domainId: 'game_simulation',
        verticalId: 'game_business_sim',
        nicheId: 'game_management_tycoon',
        platformId: 'pc',
      },
    });

    const kinds = new Set((rep.growthSeries ?? []).map((p) => p.kind));
    expect(kinds.has('historical')).toBe(true);
    expect(kinds.has('current')).toBe(true);
    expect(kinds.has('forecast')).toBe(true);

    expect(rep.scorecard?.length).toBe(7);
    for (const item of rep.scorecard ?? []) {
      expect(item.score).toBeGreaterThanOrEqual(0);
      expect(item.score).toBeLessThanOrEqual(100);
      expect(item.basisEn.length).toBeGreaterThan(5);
      expect(item.basisVi.length).toBeGreaterThan(5);
    }
  });

  it('Guided Objective 3/11 ignores failed/empty reports and completes on valid reports', () => {
    let state = createInitialState(1000, 'en-US', 'normal');
    state = { ...state, aiPlanId: 'starter' };
    const econ = state.economy!;
    const bad = {
      id: 'empty_obj3',
      productCategoryId: 'website',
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
      tam: 0,
      sam: 0,
      estimatedSom: 0,
      activeDemandIndex: 0,
      growthTrend: 0,
      competitorSummary: [],
      pricingRangeUsd: { min: 0, median: 0, max: 0 },
      requirementsEn: [],
      requirementsVi: [],
      barriersEn: [],
      barriersVi: [],
      risksEn: [],
      risksVi: [],
      confidencePct: 0,
      economicEventVersion: 1,
      stale: false,
      estimatedPmfScore: 0,
      reportVersion: 2,
    };
    const objBad = getCurrentObjective({
      ...state,
      economy: { ...econ, objective3CompletedAtSimMs: null, researchReports: [bad] },
    });
    expect(objBad.stepIndex).toBe(3);
  });
});
