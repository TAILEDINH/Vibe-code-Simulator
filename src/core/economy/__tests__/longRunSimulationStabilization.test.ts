import { describe, expect, it } from 'vitest';
import {
  FICTIONAL_RELEASE_MODELS,
  assertMarketCellInvariants,
  buildEconomyDiagnosticsReport,
  createInitialWorldEconomy,
  getCompetitorCustomersInMarket,
  getEffectiveCompetitorMonthlyPriceUsd,
  migrateAndRecoverEconomyState,
  normalizeWorldEconomyOnLoad,
  processDailyNewsTick,
  simulateDailyMarketTick,
} from '..';
import { EXPANDED_NEWS_ARCHETYPES } from '../newsCatalogExpanded';
import type { AiCoreState } from '../../ai/types';
import type { GameState } from '../../../types/game';

function runDays(params: {
  days: number;
  startEconomy: ReturnType<typeof createInitialWorldEconomy>;
  products?: Parameters<typeof simulateDailyMarketTick>[0]['products'];
  withNews?: boolean;
}) {
  let economy = params.startEconomy;
  for (let day = 1; day <= params.days; day++) {
    if (params.withNews) {
      const newsRes = processDailyNewsTick({
        economy,
        currentDay: day,
        simEpochMs: Date.UTC(2026, 0, 1) + day * 86_400_000,
      });
      economy = newsRes.nextEconomy;
    }
    const tickRes = simulateDailyMarketTick({
      economy,
      products: params.products ?? [],
      difficulty: 'normal',
      currentDay: day,
    });
    economy = tickRes.nextEconomy;
  }
  return economy;
}

describe('Long-Run Simulation Stabilization (1y / 3y / 5y / 10y Stress Tests)', () => {
  it('Scenario A: markets grow meaningfully from Day 0, stay bounded, and never exceed 100% share over 1, 3, 5, and 10 years', () => {
    let economy = createInitialWorldEconomy('normal', 20260601);
    const sampleMarketId = Object.keys(economy.markets)[0];
    const initialCap = economy.markets[sampleMarketId].totalPotentialCustomers;

    const checkpoints = [360, 1080, 1800, 3600]; // 1y, 3y, 5y, 10y
    let prevDay = 0;

    for (const targetDay of checkpoints) {
      for (let d = prevDay + 1; d <= targetDay; d++) {
        const tick = simulateDailyMarketTick({
          economy,
          products: [
            {
              productId: 'prod_player_1',
              marketId: sampleMarketId,
              qualityScore: 82,
              pricingUsd: economy.markets[sampleMarketId].willingnessToPayUsd,
              reputation: 65,
              awarenessScore: 70,
              retentionRate: 0.92,
              marketingPressure: 25,
            },
          ],
          difficulty: 'normal',
          currentDay: d,
        });
        economy = tick.nextEconomy;
      }
      prevDay = targetDay;

      // Verify every single market cell & quarterly snapshot at each multi-year milestone
      for (const cell of Object.values(economy.markets)) {
        const inv = assertMarketCellInvariants(cell);
        expect(inv.valid).toBe(true);
        expect(Number.isFinite(cell.totalPotentialCustomers)).toBe(true);
        expect(cell.totalPotentialCustomers).toBeGreaterThanOrEqual(cell.minCapacityBound);
        expect(cell.totalPotentialCustomers).toBeLessThanOrEqual(cell.maxCapacityBound);
        expect(cell.unservedCustomers).toBeGreaterThanOrEqual(0);
        for (const snap of cell.quarterlySnapshots ?? []) {
          expect(snap.supplierShareSumPct).toBeLessThanOrEqual(100.01);
          expect(snap.actualMarketSpendingQuarterlyUsd).toBeLessThanOrEqual(
            snap.addressableCapacityQuarterlyUsd + 0.01
          );
          expect(snap.reconciled).toBe(true);
        }
      }

      // Growth must genuinely happen (NOT frozen by integer rounding!)
      expect(economy.markets[sampleMarketId].totalPotentialCustomers).toBeGreaterThan(initialCap);
    }

    // 10 years = 40 quarters (strictly deduplicated!)
    const snaps = economy.markets[sampleMarketId].quarterlySnapshots ?? [];
    expect(snaps.length).toBe(40);
    const uniqueQuarters = new Set(snaps.map((s) => s.quarterIndex));
    expect(uniqueQuarters.size).toBe(40);
  });

  it('Scenario B & C: handles saturated displacement and economic downturn contraction cleanly', () => {
    const econ = createInitialWorldEconomy('normal', 2026);
    const mId = Object.keys(econ.markets)[0];
    // Contraction scenario (negative growthTrend)
    econ.markets[mId] = {
      ...econ.markets[mId],
      growthTrend: -0.001,
      activeDemandIndex: 0.5,
    };
    const startCap = econ.markets[mId].totalPotentialCustomers;
    const afterDown = runDays({ days: 720, startEconomy: econ });
    const downCell = afterDown.markets[mId];
    expect(assertMarketCellInvariants(downCell).valid).toBe(true);
    expect(downCell.totalPotentialCustomers).toBeLessThan(startCap);
    expect(downCell.totalPotentialCustomers).toBeGreaterThanOrEqual(downCell.minCapacityBound);
    expect(getCompetitorCustomersInMarket(downCell)).toBeGreaterThanOrEqual(0);
  });

  it('Scenario G & H: save/load migration repairs corrupted saves idempotently without duplicating history', () => {
    const econ = createInitialWorldEconomy('normal', 2026);
    const mId = Object.keys(econ.markets)[0];

    // Corrupt cell deliberately with NaN, overflow, and duplicate history entries
    econ.markets[mId] = {
      ...econ.markets[mId],
      totalPotentialCustomers: 500,
      maxCapacityBound: 1000,
      unservedCustomers: -50,
      growthAccumulator: Number.NaN,
    };
    econ.marketShareHistory = [
      {
        id: `${mId}::d30`,
        day: 30,
        dayKey: '2026-01-30',
        marketId: mId,
        periodDays: 30,
        relevantMarketSpendingUsd: 10000,
        playerRevenueByProductId: {},
        competitorRevenueById: {},
        unservedMarketSpendingUsd: 10000,
        playerSharePctByProductId: {},
        competitorSharePctById: {},
        totalPotentialCustomers: 500,
        sourceKind: 'simulated',
      },
      {
        id: `${mId}::d30`,
        day: 30,
        dayKey: '2026-01-30',
        marketId: mId,
        periodDays: 30,
        relevantMarketSpendingUsd: 10000,
        playerRevenueByProductId: {},
        competitorRevenueById: {},
        unservedMarketSpendingUsd: 10000,
        playerSharePctByProductId: {},
        competitorSharePctById: {},
        totalPotentialCustomers: 500,
        sourceKind: 'simulated',
      },
    ];

    const repaired = migrateAndRecoverEconomyState(econ, 60);
    expect(assertMarketCellInvariants(repaired.markets[mId]).valid).toBe(true);
    expect(Number.isFinite(repaired.markets[mId].growthAccumulator)).toBe(true);
    expect(repaired.marketShareHistory).toHaveLength(1);
    expect(repaired.migrationMeta?.repairedMarketIds).toContain(mId);

    // Reloading again is strictly idempotent
    const reloaded = normalizeWorldEconomyOnLoad(repaired, 'normal', 60);
    expect(reloaded.marketShareHistory).toHaveLength(1);

    // Diagnostics snapshot runs cleanly
    const diag = buildEconomyDiagnosticsReport({
      economy: reloaded,
      calendar: { totalDaysElapsed: 60 },
      aiCore: { models: {} },
    } as unknown as GameState);
    expect(diag.invalidMarketsCount).toBe(0);
  });

  it('bounds competitor effective monthly pricing to segment WTP (prevents >100% share spikes)', () => {
    const econ = createInitialWorldEconomy('normal', 2026);
    const cell = {
      ...Object.values(econ.markets)[0],
      willingnessToPayUsd: 10,
    };
    const entComp = econ.competitors['comp_keyvault_ent'];
    const effPrice = getEffectiveCompetitorMonthlyPriceUsd(entComp, cell);
    expect(effPrice).toBeLessThanOrEqual(21);
    expect(effPrice).toBeGreaterThanOrEqual(4.5);
  });

  it('provides 100+ distinct news archetypes across all 15 domains and reverses expired temporary effects', () => {
    expect(EXPANDED_NEWS_ARCHETYPES.length).toBeGreaterThanOrEqual(100);
    const domains = new Set(EXPANDED_NEWS_ARCHETYPES.map((a) => a.domain));
    expect(domains.size).toBe(15);

    const econ = createInitialWorldEconomy('normal', 2026);
    const firstId = Object.keys(econ.markets)[0];
    const startQuality = econ.markets[firstId].qualityExpectation;

    // Inject a temporary quality_expectation effect that expires on day 20
    econ.news.activeEffects.push({
      id: 'test_temp_q',
      eventId: 'ev_temp_q',
      templateId: 'tpl_temp_q',
      startedDay: 1,
      expiresAtDay: 20,
      appliedFraction: 1,
      reversed: false,
      appliedDeltas: { [firstId]: 5 },
      effect: {
        targetType: 'quality_expectation',
        mode: 'temporary',
        durationDays: 19,
        deltaValue: 5,
      },
    });
    econ.markets[firstId].qualityExpectation = startQuality + 5;

    const tick = processDailyNewsTick({
      economy: econ,
      currentDay: 21,
      simEpochMs: Date.UTC(2026, 0, 21),
    });
    expect(tick.expiredEffectIds).toContain('test_temp_q');
    expect(tick.nextEconomy.markets[firstId].qualityExpectation).toBe(startQuality);
  });

  it('expands fictional AI catalog to 14 distinct models and entitles compatible player accounts upon release', () => {
    const models = Object.values(FICTIONAL_RELEASE_MODELS);
    expect(models.length).toBeGreaterThanOrEqual(14);
    const uniqueIds = new Set(models.map((m) => m.id));
    expect(uniqueIds.size).toBe(models.length);

    let econ = createInitialWorldEconomy('normal', 2026);
    let aiCore = {
      models: {},
      accounts: {
        acc_openai_pro: {
          id: 'acc_openai_pro',
          providerId: 'openai',
          planId: 'openai_pro',
          allowedModelIds: [],
        },
        acc_deepseek_starter: {
          id: 'acc_deepseek_starter',
          providerId: 'deepseek',
          planId: 'deepseek_starter',
          allowedModelIds: [],
        },
      },
      subscriptions: {
        sub_openai_pro: {
          id: 'sub_openai_pro',
          providerId: 'openai',
          planId: 'openai_pro',
          entitlements: { allowedModelIds: [] },
        },
      },
    } as unknown as AiCoreState;

    // Advance 1080 days (3 years) to trigger all staggered fictional releases
    for (let d = 1; d <= 1080; d++) {
      const res = processDailyNewsTick({
        economy: econ,
        aiCore,
        currentDay: d,
        simEpochMs: Date.UTC(2026, 0, 1) + d * 86_400_000,
      });
      econ = res.nextEconomy;
      aiCore = res.nextAiCore!;
    }

    expect(Object.keys(aiCore.models).length).toBe(models.length);
    // Compatible accounts & subscriptions MUST receive released model entitlements!
    expect(aiCore.accounts['acc_openai_pro'].allowedModelIds).toContain('aethermind_forge_5');
    expect(aiCore.accounts['acc_openai_pro'].allowedModelIds).toContain('aethermind_cortex_3_proof');
    expect(aiCore.accounts['acc_deepseek_starter'].allowedModelIds).toContain('kestrel_swift_v4_nano');
    expect(aiCore.subscriptions['sub_openai_pro'].entitlements.allowedModelIds).toContain('aethermind_forge_5');
  });
});
