import assert from 'node:assert/strict';
import {
  createInitialState,
  isWorkAcceptanceOpenAt,
  startWorkShiftAction,
  sleepAndAdvanceDayAction,
  tickGameSimulation,
  buyProviderSubscriptionAction,
  launchStudioProjectAction,
  switchProjectAccountAction,
} from '../src/engine/simulation';
import {
  SAVE_STORAGE_KEY,
  SAVE_BACKUP_KEY,
  validateSerializedGameState,
  saveGameState,
  loadGameState,
} from '../src/engine/storage';
import { JOBS, JOBS_BY_ID } from '../src/data/jobs';
import { getActiveProjectsSummary } from '../src/core/projects/activeProjectSelector';
import {
  classifyAiRejectionForPause,
  STUDIO_IDEA_CATALOG,
} from '../src/core/projects';
import {
  evaluateProductMarketFit,
  computeFeatureWorkloadMultipliers,
  getRecommendedStrategyForCategory,
  simulateProductBusinessDay,
  applyMarketingCampaignToProduct,
  createInitialBusinessMetrics,
  type ProductStrategyConfig,
} from '../src/core/products';
import { MARKETING_CAMPAIGNS_BY_ID } from '../src/data/marketing';
import {
  PhysicalAmbientSimulation,
  computeDailyTrafficTargets,
  computeOutdoorWorkVisualState,
} from '../src/office25d/physicalAmbientSim';
import { getPhysicalNeighborhoodLayout } from '../src/office25d/physicalNeighborhoodLayout';
import { GAME_START_DAY_MIDNIGHT_MS } from '../src/core/clock';

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    throw err;
  }
}

console.log('\n=== AI Factory Simulator — Master Overhaul Verification Suite ===\n');

// ============================================================================
// SCENARIO A — Save System Reliability & Legacy Preservation
// ============================================================================
console.log('[Scenario A] Save Reliability & Backup Recovery');

test('validateSerializedGameState rejects malformed/empty/partial JSON and accepts valid GameState', () => {
  assert.equal(validateSerializedGameState(''), false);
  assert.equal(validateSerializedGameState('{}'), false);
  assert.equal(validateSerializedGameState('{"version": 2, "money": NaN}'), false);
  assert.equal(validateSerializedGameState('{"version": 2, "money": 100}'), false);
  assert.equal(validateSerializedGameState('not json at all'), false);

  const initial = createInitialState(Date.now(), 'vi');
  const validJson = JSON.stringify(initial);
  assert.equal(validateSerializedGameState(validJson), true);
});

test('Corrupted primary save automatically recovers from SAVE_BACKUP_KEY', () => {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
  const g = globalThis as unknown as { window?: Record<string, unknown> };
  const prevWin = g.window;
  g.window = {
    localStorage: mockLocalStorage,
    setTimeout,
    clearTimeout,
  };
  try {
    const s1 = createInitialState(Date.now(), 'vi');
    s1.money = 1234.56;
    assert.equal(saveGameState(s1), true);
    const s2 = { ...s1, money: 2500.75 };
    assert.equal(saveGameState(s2), true);
    // Backup now holds s1 (1234.56), primary holds s2 (2500.75)
    assert.ok(store.get(SAVE_BACKUP_KEY), 'backup key must exist after second save');
    // Corrupt the primary key
    store.set(SAVE_STORAGE_KEY, '{"broken_truncated": true');
    const recovered = loadGameState();
    assert.ok(recovered?.state, 'loadGameState must recover from backup');
    assert.equal(recovered.state.money, 1234.56, 'recovered state must match valid backup');
  } finally {
    g.window = prevWin;
  }
});

test('Legacy products without productStrategy remain undefined & report Not Configured cleanly', () => {
  const pmf = evaluateProductMarketFit({
    strategy: undefined,
    pricingUsd: 19,
    qualityScore: 80,
    usePlannedForPreview: false,
  });
  assert.equal(pmf.configured, false);
  assert.ok(pmf.summaryEn.includes('Not Configured'));
  assert.equal(pmf.visitorToSignupMult, 1);
  assert.equal(pmf.signupToPaidMult, 1);
});

// ============================================================================
// SCENARIO B — Day Rollover & Active Project Consistency
// ============================================================================
console.log('\n[Scenario B] Day Rollover & Active Project Consistency');

test('getActiveProjectsSummary counts active studioProjects + legacy activeProject & excludes terminal states', () => {
  const state = createInitialState(Date.now(), 'vi');
  assert.equal(getActiveProjectsSummary(state).totalActiveCount, 0);

  state.studioProjects = [
    {
      id: 'proj_run',
      state: 'in_progress',
      activeGate: null,
      targetProductId: 'prod_1',
    } as unknown as (typeof state.studioProjects)[number],
    {
      id: 'proj_wait',
      state: 'waiting_for_resources',
      activeGate: null,
    } as unknown as (typeof state.studioProjects)[number],
    {
      id: 'proj_done',
      state: 'completed',
      activeGate: null,
    } as unknown as (typeof state.studioProjects)[number],
    {
      id: 'proj_cancel',
      state: 'cancelled',
      activeGate: null,
    } as unknown as (typeof state.studioProjects)[number],
  ];

  const summary = getActiveProjectsSummary(state);
  assert.equal(summary.totalActiveCount, 2);
  assert.equal(summary.runningCount, 1);
  assert.equal(summary.pausedCount, 1);
  assert.equal(summary.upgradingProductIds.has('prod_1'), true);
});

test('Multi-day sleep rollover advances dates cleanly across 3 consecutive days without NaN', () => {
  let state = createInitialState(Date.now(), 'vi');
  const startDay = state.calendar.totalDaysElapsed;
  for (let i = 0; i < 3; i++) {
    const res = sleepAndAdvanceDayAction(state);
    assert.equal(res.error, undefined);
    state = res.state;
    assert.ok(Number.isFinite(state.money), 'money must stay finite');
    assert.equal(state.calendar.totalDaysElapsed, startDay + i + 1);
  }
});

// ============================================================================
// SCENARIO C — 24-Hour Traffic & Pedestrian Schedule + Multi-Day Recovery
// ============================================================================
console.log('\n[Scenario C] 24-Hour Traffic & Pedestrian Schedule');

test('computeDailyTrafficTargets follows realistic 24-hour density curve', () => {
  const lateNight = computeDailyTrafficTargets(2, 12, 22);
  const earlyMorning = computeDailyTrafficTargets(7, 12, 22);
  const middayPeak = computeDailyTrafficTargets(12, 12, 22);
  const eveningTaper = computeDailyTrafficTargets(20, 12, 22);
  const midnightWindDown = computeDailyTrafficTargets(23, 12, 22);

  assert.ok(lateNight.targetVehicles <= 2 && lateNight.targetPedestrians <= 2, '02:00 should be quiet');
  assert.ok(earlyMorning.targetVehicles > lateNight.targetVehicles, '07:00 should ramp up');
  assert.ok(middayPeak.targetVehicles >= 10 && middayPeak.targetPedestrians >= 18, '12:00 should be peak');
  assert.ok(eveningTaper.targetVehicles < middayPeak.targetVehicles, '20:00 should taper down');
  assert.ok(midnightWindDown.targetVehicles === 0 && !midnightWindDown.allowNewSpawns, '23:00 should wind down');
});

test('PhysicalAmbientSimulation recovers daytime traffic & pedestrians across Day 1 -> Day 2 -> Day 3 sleep jumps', () => {
  const layout = getPhysicalNeighborhoodLayout(14, 14);
  const sim = new PhysicalAmbientSimulation(layout);

  const advanceSec = (simMs: number, seconds: number) => {
    for (let s = 0; s < seconds; s++) {
      sim.onClockTick(1, false, simMs + s * 60_000);
      for (let sub = 0; sub < 10; sub++) sim.stepSimulation(0.1);
    }
  };

  // Day 1 11:00 AM
  const day1Noon = GAME_START_DAY_MIDNIGHT_MS + 11 * 3_600_000;
  advanceSec(day1Noon, 12);
  assert.ok(sim.vehicles.length >= 6, `Day 1 midday vehicles expected >=6, got ${sim.vehicles.length}`);
  assert.ok(sim.pedestrians.length >= 10, `Day 1 midday pedestrians expected >=10, got ${sim.pedestrians.length}`);

  // Day 1 23:00 late night — wind down smoothly without spawning new traffic
  const day1Late = GAME_START_DAY_MIDNIGHT_MS + 23 * 3_600_000;
  advanceSec(day1Late, 45);
  assert.ok(sim.vehicles.length <= 5, `Late night vehicles should thin out, got ${sim.vehicles.length}`);

  // Sleep jump -> Day 2 08:00 AM
  const day2Morning = GAME_START_DAY_MIDNIGHT_MS + 24 * 3_600_000 + 8 * 3_600_000;
  advanceSec(day2Morning, 12);
  assert.ok(sim.vehicles.length >= 4, `Day 2 morning must recover vehicles >=4, got ${sim.vehicles.length}`);
  assert.ok(sim.pedestrians.length >= 6, `Day 2 morning must recover pedestrians >=6, got ${sim.pedestrians.length}`);

  // Sleep jump -> Day 3 10:00 AM
  const day3Midday = GAME_START_DAY_MIDNIGHT_MS + 48 * 3_600_000 + 10 * 3_600_000;
  advanceSec(day3Midday, 12);
  assert.ok(sim.vehicles.length >= 8, `Day 3 midday must recover vehicles >=8, got ${sim.vehicles.length}`);
  assert.ok(sim.pedestrians.length >= 10, `Day 3 midday must recover pedestrians >=10, got ${sim.pedestrians.length}`);
});

// ============================================================================
// SCENARIO D — Working Hours 22:00 Cutoff & Location-Based Physical Jobs
// ============================================================================
console.log('\n[Scenario D] Working Hours 22:00 Cutoff & Location-Based Jobs');

test('Coworking front desk job_office is removed and remaining jobs have valid locationMode', () => {
  assert.equal(JOBS_BY_ID['job_office'], undefined);
  assert.equal(JOBS.some((j) => j.id === 'job_office'), false);
  assert.equal(JOBS_BY_ID['job_cafe']?.locationMode, 'cafe');
  assert.equal(JOBS_BY_ID['job_courier']?.locationMode, 'delivery');
  assert.equal(JOBS_BY_ID['gig_data_entry']?.locationMode, 'home');
});

test('isWorkAcceptanceOpenAt enforces 06:00-21:59 open window and blocks 22:00-05:59', () => {
  assert.equal(isWorkAcceptanceOpenAt(GAME_START_DAY_MIDNIGHT_MS + 6 * 3_600_000).open, true);
  assert.equal(isWorkAcceptanceOpenAt(GAME_START_DAY_MIDNIGHT_MS + 21 * 3_600_000 + 59 * 60_000).open, true);
  assert.equal(isWorkAcceptanceOpenAt(GAME_START_DAY_MIDNIGHT_MS + 22 * 3_600_000).open, false);
  assert.equal(isWorkAcceptanceOpenAt(GAME_START_DAY_MIDNIGHT_MS + 23 * 3_600_000 + 30 * 60_000).open, false);
  assert.equal(isWorkAcceptanceOpenAt(GAME_START_DAY_MIDNIGHT_MS + 2 * 3_600_000).open, false);
});

test('startWorkShiftAction blocks new jobs at 22:00 but lets a shift started at 21:30 finish past 22:00', () => {
  // At 22:00 -> blocked
  const sLate = createInitialState(Date.now(), 'vi');
  sLate.gameClock.simEpochMs = GAME_START_DAY_MIDNIGHT_MS + 22 * 3_600_000;
  const blocked = startWorkShiftAction(sLate, 'job_cafe');
  assert.ok(blocked.error, 'job acceptance must fail at 22:00');

  // At 21:30 -> allowed and completes cleanly at 00:30 (3h delivery shift)
  const sBefore = createInitialState(Date.now(), 'vi');
  sBefore.gameClock.simEpochMs = GAME_START_DAY_MIDNIGHT_MS + 21 * 3_600_000 + 30 * 60_000;
  const moneyBefore = sBefore.money;
  const started = startWorkShiftAction(sBefore, 'job_courier');
  assert.equal(started.error, undefined, 'shift started at 21:30 must succeed');
  const activeShift = started.state.gameClock.scheduledActivities.find((a) => a.type === 'work_shift');
  assert.ok(activeShift, 'work_shift activity must be scheduled');
  assert.equal(activeShift.payload?.locationMode, 'delivery');

  // Advance clock 3.5 hours in steps -> shift completes and pays wages
  let cur = started.state;
  const baseNow = cur.gameClock.lastRealTickMs;
  // At 4x speed (4 sim-min/real sec), 55 real sec = 220 sim-min > 3h shift duration
  cur = {
    ...cur,
    gameClock: { ...cur.gameClock, speedMultiplier: 4, paused: false },
  };
  for (let step = 1; step <= 55; step++) {
    cur = tickGameSimulation(cur, baseNow + step * 1000).state;
  }
  assert.ok(cur.money > moneyBefore, 'shift started before 22:00 must settle wages after crossing 22:00');
});

test('computeOutdoorWorkVisualState returns valid Corner Café and Delivery Scooter coordinates', () => {
  const layout = getPhysicalNeighborhoodLayout(14, 14);
  const sim = new PhysicalAmbientSimulation(layout);

  const cafeOut = computeOutdoorWorkVisualState(sim, 'cafe', 0.08, 1.0);
  const cafeWork = computeOutdoorWorkVisualState(sim, 'cafe', 0.5, 5.0);
  const cafeBack = computeOutdoorWorkVisualState(sim, 'cafe', 0.92, 9.0);
  assert.equal(cafeOut.phase, 'commuting_out');
  assert.equal(cafeWork.phase, 'working');
  assert.equal(cafeBack.phase, 'returning');
  assert.ok(Number.isFinite(cafeWork.x) && Number.isFinite(cafeWork.y));

  const deliv1 = computeOutdoorWorkVisualState(sim, 'delivery', 0.15, 2.0);
  const deliv2 = computeOutdoorWorkVisualState(sim, 'delivery', 0.55, 6.0);
  assert.equal(deliv1.mode, 'delivery');
  assert.ok(Math.hypot(deliv2.x - deliv1.x, deliv2.y - deliv1.y) > 0.5, 'scooter must actually move along road loop');
});

// ============================================================================
// SCENARIO E — Manual Account Switch (#1 -> #2) & Distinct AI Error Codes
// ============================================================================
console.log('\n[Scenario E] Manual Account Switch & Distinct AI Error Reasons');

test('classifyAiRejectionForPause maps every distinct failure class accurately', () => {
  const now = Date.now();
  const check = (errCode: string) =>
    classifyAiRejectionForPause({
      errCode,
      requiredTokens: 25_000,
      quotaView: null,
      quotaNowMs: now,
    }).reason;

  assert.equal(check('weekly_quota_exhausted'), 'monthly_quota_exhausted');
  assert.equal(check('five_hour_quota_exhausted'), 'insufficient_remaining_quota');
  assert.equal(check('context_window_exceeded'), 'context_window_exceeded');
  assert.equal(check('tpm_limit_exceeded'), 'rate_limited');
  assert.equal(check('model_not_permitted_for_account'), 'model_incompatible');
  assert.equal(check('model_unavailable'), 'model_unavailable');
  assert.equal(check('account_inactive'), 'account_unavailable');
  assert.equal(check('insufficient_prepaid_credits'), 'budget_exhausted');
  assert.equal(check('subscription_inactive'), 'subscription_inactive');
});

test('Manual account switch from exhausted Account #1 to healthy Account #2 succeeds even with auto-routing OFF', () => {
  let state = createInitialState(Date.now(), 'vi');
  state.money = 5000;
  // Purchase two OpenAI Plus subscriptions (Account #1 and Account #2)
  const p1 = buyProviderSubscriptionAction(state, 'openai_pro');
  assert.equal(p1.error, undefined);
  state = p1.state;
  const p2 = buyProviderSubscriptionAction(state, 'openai_pro');
  assert.equal(p2.error, undefined);
  state = p2.state;

  const openAiAccounts = Object.values(state.aiCore.accounts).filter(
    (a) => a.providerId === 'openai' && a.status === 'active'
  );
  assert.ok(openAiAccounts.length >= 2, 'must have at least 2 active OpenAI accounts');
  const acc1 = openAiAccounts[0]!;
  const acc2 = openAiAccounts[1]!;

  // Disable auto-routing strictly on accounts (manual mode)
  state = {
    ...state,
    aiCore: {
      ...state.aiCore,
      accounts: {
        ...state.aiCore.accounts,
        [acc1.id]: { ...acc1, routingEnabled: false },
        [acc2.id]: { ...acc2, routingEnabled: false },
      },
    },
  };

  // Start a studio project on Account #1
  const idea = STUDIO_IDEA_CATALOG[0]!;
  const started = launchStudioProjectAction(state, {
    ideaId: idea.id,
    title: 'Switch Account Verification App',
    category: idea.category,
    vision: 'Streamlined booking & scheduling web platform for local businesses',
    targetAudience: 'Small business owners',
    mainProblem: 'Manual scheduling delays',
    coreFeatures: ['Online booking', 'Reminders'],
    visualDirection: 'modern_minimal',
    priority: 'balanced',
    scope: 'mvp',
    complexityTier: 'prototype',
    monetizationModel: 'subscription',
    qualityTarget: 75,
    deadlineDays: 7,
    budgetUsd: 20,
    providerId: 'openai',
    accountId: acc1.id,
    subscriptionInstanceId: acc1.subscriptionInstanceId ?? '',
    mainModelId: 'openai/gpt-4o-mini',
    useRouterPolicy: false,
    autonomyMode: 'full_auto',
    teamRoles: ['architect', 'coder', 'qa'],
  });
  assert.equal(started.error, undefined, `project start should succeed: ${started.error}`);
  state = started.state;
  const proj = state.studioProjects[0]!;
  assert.ok(proj, 'project must exist');

  // Exhaust Account #1's 5h session & weekly quota pools completely, leaving Account #2 untouched
  const nextSessionPools = { ...state.aiCore.sessionPools };
  const sPool = nextSessionPools[acc1.sessionPoolId];
  if (sPool) {
    nextSessionPools[acc1.sessionPoolId] = {
      ...sPool,
      usedTokens: sPool.limitTokens,
      reservedTokens: 0,
      remainingTokens: 0,
    };
  }
  const nextWeeklyPools = { ...state.aiCore.weeklyPools };
  const wPool = nextWeeklyPools[acc1.weeklyPoolId];
  if (wPool) {
    nextWeeklyPools[acc1.weeklyPoolId] = {
      ...wPool,
      usedTokens: wPool.limitTokens,
      reservedTokens: 0,
      remainingTokens: 0,
    };
  }
  state = {
    ...state,
    aiCore: {
      ...state.aiCore,
      sessionPools: nextSessionPools,
      weeklyPools: nextWeeklyPools,
    },
  };

  // Switch project manually to Account #2 -> MUST SUCCEED
  const switched = switchProjectAccountAction(
    state,
    proj.id,
    acc2.id,
    'openai/gpt-4o-mini'
  );
  assert.equal(
    switched.error,
    undefined,
    `Manual switch to healthy Account #2 must succeed, got: ${switched.error}`
  );
  const updatedProj = switched.state.studioProjects.find((p) => p.id === proj.id)!;
  assert.equal(updatedProj.accountId, acc2.id);
});

// ============================================================================
// SCENARIO F & G — Financial Separation + Real Audience, Features & PMF Engine
// ============================================================================
console.log('\n[Scenario F & G] Product Strategy, PMF Engine & Financial Separation');

test('computeFeatureWorkloadMultipliers increases token & QA complexity multipliers with feature count', () => {
  const small = computeFeatureWorkloadMultipliers({
    configured: true,
    audienceId: 'small_business',
    selectedFeatures: [{ featureId: 'feat_fast_onboarding', priority: 'core' }],
    deliveredFeatureIds: [],
  });
  const large = computeFeatureWorkloadMultipliers({
    configured: true,
    audienceId: 'small_business',
    selectedFeatures: [
      { featureId: 'feat_fast_onboarding', priority: 'core' },
      { featureId: 'feat_ai_copilot', priority: 'core' },
      { featureId: 'feat_realtime_analytics', priority: 'core' },
      { featureId: 'feat_api_webhooks', priority: 'supporting' },
      { featureId: 'feat_team_workspaces', priority: 'supporting' },
    ],
    deliveredFeatureIds: [],
  });
  assert.ok(large.tokenMultiplier > small.tokenMultiplier);
  assert.ok(large.qaComplexityMultiplier > small.qaComplexityMultiplier);
  assert.equal(large.coreCount, 3);
  assert.equal(large.totalCount, 5);
});

test('Students + $49 price has far lower pricingFit & conversion than Students + $6 price', () => {
  const strat: ProductStrategyConfig = {
    configured: true,
    audienceId: 'students',
    selectedFeatures: [
      { featureId: 'feat_mobile_offline', priority: 'core' },
      { featureId: 'feat_smart_templates', priority: 'core' },
      { featureId: 'feat_fast_onboarding', priority: 'supporting' },
    ],
    deliveredFeatureIds: [
      'feat_mobile_offline',
      'feat_smart_templates',
      'feat_fast_onboarding',
    ],
  };

  const affordable = evaluateProductMarketFit({ strategy: strat, pricingUsd: 6, qualityScore: 84 });
  const overpriced = evaluateProductMarketFit({ strategy: strat, pricingUsd: 49, qualityScore: 84 });

  assert.ok(
    affordable.factors.pricingFit >= 80 && overpriced.factors.pricingFit <= 35,
    `Expected affordable pricingFit>=80 (${affordable.factors.pricingFit}) and overpriced<=35 (${overpriced.factors.pricingFit})`
  );
  assert.ok(affordable.signupToPaidMult > overpriced.signupToPaidMult * 1.4);
});

test('Developers with delivered API + CLI/SDK score far higher than without, and undelivered features grant zero live bonus', () => {
  const withEssentials: ProductStrategyConfig = {
    configured: true,
    audienceId: 'developers',
    selectedFeatures: [
      { featureId: 'feat_api_webhooks', priority: 'core' },
      { featureId: 'feat_cli_sdk_docs', priority: 'core' },
      { featureId: 'feat_ai_automation_workflows', priority: 'supporting' },
    ],
    deliveredFeatureIds: [
      'feat_api_webhooks',
      'feat_cli_sdk_docs',
      'feat_ai_automation_workflows',
    ],
  };
  const missingEssentials: ProductStrategyConfig = {
    configured: true,
    audienceId: 'developers',
    selectedFeatures: [
      { featureId: 'feat_booking_billing', priority: 'core' },
      { featureId: 'feat_smart_templates', priority: 'supporting' },
    ],
    deliveredFeatureIds: ['feat_booking_billing', 'feat_smart_templates'],
  };
  const plannedOnlyUndelivered: ProductStrategyConfig = {
    ...withEssentials,
    deliveredFeatureIds: [],
  };

  const strongPmf = evaluateProductMarketFit({ strategy: withEssentials, pricingUsd: 19, qualityScore: 85 });
  const weakPmf = evaluateProductMarketFit({ strategy: missingEssentials, pricingUsd: 19, qualityScore: 85 });
  const undeliveredPmf = evaluateProductMarketFit({
    strategy: plannedOnlyUndelivered,
    pricingUsd: 19,
    qualityScore: 85,
    usePlannedForPreview: false,
  });

  assert.ok(strongPmf.score >= 74 && strongPmf.tier === 'strong', `got ${strongPmf.score}`);
  assert.ok(strongPmf.factors.audienceFeatureAlignment - weakPmf.factors.audienceFeatureAlignment >= 30);
  assert.equal(undeliveredPmf.factors.deliveryCompleteness, 0);
  assert.ok(undeliveredPmf.score < strongPmf.score - 30);
});

test('Live business simulation & marketing campaigns reflect PMF and keep Cash Collected vs MRR separated', () => {
  const initState = createInitialState(Date.now(), 'vi');
  const goodStrat = getRecommendedStrategyForCategory('automation_tool');
  goodStrat.deliveredFeatureIds = goodStrat.selectedFeatures.map((f) => f.featureId);

  const badStrat: ProductStrategyConfig = {
    configured: true,
    audienceId: 'students',
    selectedFeatures: [{ featureId: 'feat_sso_audit_security', priority: 'core' }],
    deliveredFeatureIds: ['feat_sso_audit_security'],
  };

  const mGood = {
    ...createInitialBusinessMetrics({
      category: 'automation_tool',
      monetizationModel: 'subscription',
      pricingUsd: 19,
      qualityScore: 82,
      knownIssuesCount: 0,
      developmentAiCost: 40,
    }),
    activeUsers: 120,
    payingCustomers: 12,
    mrrUsd: 12 * 19,
  };
  const mBad = {
    ...createInitialBusinessMetrics({
      category: 'automation_tool',
      monetizationModel: 'subscription',
      pricingUsd: 59,
      qualityScore: 82,
      knownIssuesCount: 0,
      developmentAiCost: 40,
    }),
    activeUsers: 120,
    payingCustomers: 12,
    mrrUsd: 12 * 59,
  };

  const campDef = MARKETING_CAMPAIGNS_BY_ID['mkt_producthunt'] ?? Object.values(MARKETING_CAMPAIGNS_BY_ID)[0]!;
  const campGood = applyMarketingCampaignToProduct({
    metrics: mGood,
    campaign: campDef,
    qualityScore: 82,
    knownIssuesCount: 0,
    skills: initState.skills,
    reputation: 30,
    seed: 101,
    customBudgetUsd: 50,
    productStrategy: goodStrat,
  });
  const campBad = applyMarketingCampaignToProduct({
    metrics: mBad,
    campaign: campDef,
    qualityScore: 82,
    knownIssuesCount: 0,
    skills: initState.skills,
    reputation: 30,
    seed: 101,
    customBudgetUsd: 50,
    productStrategy: badStrat,
  });

  assert.ok(
    campGood.visitorsAdded > campBad.visitorsAdded,
    `Good PMF campaign visitors (${campGood.visitorsAdded}) should beat poor PMF (${campBad.visitorsAdded})`
  );

  // Simulate 1 business day and verify strict Cash Collected vs MRR separation
  const dayRes = simulateProductBusinessDay({
    metrics: campGood.nextMetrics,
    qualityScore: 82,
    knownIssuesCount: 0,
    skills: initState.skills,
    reputation: 30,
    seed: 202,
    productStrategy: goodStrat,
  });
  assert.ok(Number.isFinite(dayRes.nextMetrics.cashCollectedTodayUsd));
  assert.ok(Number.isFinite(dayRes.nextMetrics.mrrUsd));
  assert.ok(Number.isFinite(dayRes.nextMetrics.dailyRecognizedRevenueUsd));
  // Cash delta must equal cashCollectedTodayUsd strictly (NEVER adding MRR on top)
  assert.equal(
    dayRes.dailyRevenue,
    dayRes.nextMetrics.cashCollectedTodayUsd,
    'dailyRevenue entering cash balance must match cashCollectedTodayUsd strictly'
  );
});

console.log(`\nALL ${passed} MASTER OVERHAUL TESTS PASSED ✓\n`);
