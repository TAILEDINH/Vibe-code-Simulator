import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { UPGRADES } from '../src/data/upgrades';
import { UPGRADE_VISUAL_ASSETS, ALL_UPGRADE_VISUAL_IDS } from '../src/data/upgradeAssets';
import {
  buildComparativeBusinessScenarios,
  buildCurrentLiveProductSimInput,
  buildDefaultBusinessSimInput,
  simulateBusinessScenario,
} from '../src/core/products/businessSimulator';
import { createInitialState } from '../src/engine/simulation';
import type { ProductRecord } from '../src/core/products/productRegistry';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

function makeSampleProduct(): ProductRecord {
  return {
    productId: 'prod_test_booking',
    sourceProjectId: 'proj_test_booking',
    title: 'App Đặt Lịch Online Kim Yến',
    category: 'mobile_app',
    version: 'v1.0.0',
    status: 'live',
    createdAtSimMs: 0,
    releasedAtSimMs: 1000,
    lastUpdatedSimMs: 1000,
    qualityScore: 84,
    technicalQualityScore: 84,
    publicUserRating: 4.3,
    totalReviewCount: 12,
    activeUsers: 251,
    totalEstimatedCost: 42,
    knownIssues: [],
    businessMetrics: {
      monetizationModel: 'subscription',
      pricingUsd: 12,
      pricingTiersCount: 2,
      freeFeatureRatio: 0.25,
      trialDays: 7,
      daysLive: 5,
      activeUsers: 251,
      payingCustomers: 2,
      dailyRevenue: 24,
      lifetimeRevenue: 24,
      lifetimeOperatingCost: 15,
      lifetimeMarketingCost: 12,
      developmentAiCost: 42,
    } as NonNullable<ProductRecord['businessMetrics']>,
  } as unknown as ProductRecord;
}

test('1. All 16 UPGRADES have unique research-based 2.5D isometric asset entries & valid PNG files on disk', () => {
  assert.equal(UPGRADES.length, 16, 'Expected exactly 16 workshop upgrades');
  assert.equal(ALL_UPGRADE_VISUAL_IDS.length, 16, 'Expected 16 entries in UPGRADE_VISUAL_ASSETS');

  const seenPaths = new Set<string>();
  for (const upg of UPGRADES) {
    const meta = UPGRADE_VISUAL_ASSETS[upg.id];
    assert.ok(meta, `Missing visual asset metadata for ${upg.id}`);
    assert.ok(!seenPaths.has(meta.imagePath), `Duplicate imagePath detected: ${meta.imagePath}`);
    seenPaths.add(meta.imagePath);

    const diskPath = path.resolve('public', meta.imagePath.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing PNG file on disk: ${diskPath}`);
    const bytes = fs.readFileSync(diskPath);
    assert.ok(bytes.length > 5_000, `PNG file unexpectedly small (${bytes.length} bytes): ${diskPath}`);
    assert.ok(bytes.subarray(0, 8).equals(PNG_MAGIC), `Invalid PNG magic header: ${diskPath}`);
    assert.ok(meta.altVi.length > 10 && meta.altEn.length > 10, `Missing alt text for ${upg.id}`);
  }
});

test('2. Visual contact sheet exists and is a valid PNG', () => {
  const csPath = path.resolve('public/assets/upgrades/contact_sheet.png');
  assert.ok(fs.existsSync(csPath), 'Missing visual contact sheet');
  const bytes = fs.readFileSync(csPath);
  assert.ok(bytes.subarray(0, 8).equals(PNG_MAGIC), 'Contact sheet is not a valid PNG');
  assert.ok(bytes.length > 50_000, 'Contact sheet unexpectedly small');
});

test('3. Business Strategy Simulator updates trailing monthly run-rate dynamically across horizons (30d vs 90d vs 365d)', () => {
  const state = createInitialState(Date.UTC(2026, 5, 1, 9, 0, 0), 'vi');
  const prod = makeSampleProduct();
  const base = buildDefaultBusinessSimInput(prod, state.skills, state.reputation);

  const sim30 = simulateBusinessScenario({
    product: prod,
    input: { ...base, horizonDays: 30 },
    skills: state.skills,
    reputation: state.reputation,
  });
  const sim90 = simulateBusinessScenario({
    product: prod,
    input: { ...base, horizonDays: 90 },
    skills: state.skills,
    reputation: state.reputation,
  });
  const sim365 = simulateBusinessScenario({
    product: prod,
    input: { ...base, horizonDays: 365 },
    skills: state.skills,
    reputation: state.reputation,
  });

  assert.equal(sim30.timeline.length, 30);
  assert.equal(sim90.timeline.length, 90);
  assert.equal(sim365.timeline.length, 365);
  assert.notEqual(
    sim30.monthlyRevenue,
    sim90.monthlyRevenue,
    'Monthly revenue must update when horizon changes from 30d to 90d'
  );
  assert.notEqual(
    sim90.netProfitOverHorizon,
    sim365.netProfitOverHorizon,
    'Horizon net profit must reflect selected horizon duration'
  );
});

test('4. Business Strategy Simulator sanitizes NaN / zero / extreme inputs cleanly without NaN propagation', () => {
  const state = createInitialState(Date.UTC(2026, 5, 1, 9, 0, 0), 'vi');
  const prod = makeSampleProduct();
  const base = buildDefaultBusinessSimInput(prod, state.skills, state.reputation);

  const comp = buildComparativeBusinessScenarios({
    product: prod,
    customInput: {
      ...base,
      priceUsd: Number.NaN,
      customerAcquisitionCostUsd: 0,
      monthlyMarketingBudgetUsd: -50,
      expectedConversionRatePct: Number.NaN,
      expectedChurnRatePct: Number.NaN,
      horizonDays: 30,
    },
    skills: state.skills,
    reputation: state.reputation,
  });

  for (const sc of comp.scenarios) {
    assert.ok(Number.isFinite(sc.dailyRevenue), `dailyRevenue finite for ${sc.id}`);
    assert.ok(Number.isFinite(sc.monthlyRevenue), `monthlyRevenue finite for ${sc.id}`);
    assert.ok(Number.isFinite(sc.monthlyExpenses), `monthlyExpenses finite for ${sc.id}`);
    assert.ok(Number.isFinite(sc.estimatedMonthlyProfit), `estimatedMonthlyProfit finite for ${sc.id}`);
    assert.ok(Number.isFinite(sc.netProfitOverHorizon), `netProfitOverHorizon finite for ${sc.id}`);
    assert.ok(sc.ranges.monthlyProfitMin <= sc.ranges.monthlyProfitMax, `min <= max for ${sc.id}`);
  }
});

test('5. Recommendation and alternative summaries never contain broken double-minus (--) formatting', () => {
  const state = createInitialState(Date.UTC(2026, 5, 1, 9, 0, 0), 'vi');
  const prod = makeSampleProduct();
  const base = buildDefaultBusinessSimInput(prod, state.skills, state.reputation);

  // Force a heavy-loss scenario to verify negative min & negative max formatting
  const comp = buildComparativeBusinessScenarios({
    product: prod,
    customInput: {
      ...base,
      monthlyMarketingBudgetUsd: 600,
      monthlyOtherOpexUsd: 200,
      horizonDays: 7,
    },
    skills: state.skills,
    reputation: state.reputation,
  });

  const allStrings = [
    ...comp.recommendation.reasonsEn,
    ...comp.recommendation.reasonsVi,
    ...comp.recommendation.downsidesEn,
    ...comp.recommendation.downsidesVi,
    ...comp.recommendation.alternatives.flatMap((a) => [a.summaryEn, a.summaryVi]),
  ];
  for (const s of allStrings) {
    assert.ok(!s.includes('--') && !s.includes('–-'), `Found malformed double-minus in: "${s}"`);
  }
});

test('6. buildCurrentLiveProductSimInput fills simulator from actual live product metrics and preserves horizon', () => {
  const state = createInitialState(Date.UTC(2026, 5, 1, 9, 0, 0), 'vi');
  const prod = makeSampleProduct();
  const live = buildCurrentLiveProductSimInput(prod, state.skills, state.reputation, 90);

  assert.equal(live.monetizationModel, 'subscription');
  assert.equal(live.priceUsd, 12);
  assert.equal(live.horizonDays, 90);
  // Observed conversion: 2 / 251 = 0.8%
  assert.ok(Math.abs(live.expectedConversionRatePct - 0.8) < 0.05, `Expected ~0.8%, got ${live.expectedConversionRatePct}`);
  // Observed monthly marketing: 12 / 5 * 30 = $72/mo
  assert.equal(live.monthlyMarketingBudgetUsd, 72);
});

console.log('ALL WORKSHOP & SIMULATOR TESTS PASSED (6/6)');
