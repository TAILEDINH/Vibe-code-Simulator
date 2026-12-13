import { describe, expect, it } from 'vitest';
import {
  ERROR_CATALOG,
  isRawMachineCode,
  resolvePlayerFacingError,
  sanitizeErrorForPlayer,
} from '..';
import { getActiveSubscriptions } from '../../ai';
import {
  deduplicateBlockedOperationalTasks,
  dispatchReadyOperationalTasks,
  evaluateOperationsBudgetValidation,
  planOperationsWorkflowCycle,
} from '../../operations';
import type { ProductRecord } from '../../products';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  activateProductOperationsAction,
  buyProviderSubscriptionAction,
  createInitialState,
  evaluateProductUpgradeEligibility,
  startMarketingActivityAction,
  startProductVersionProjectAction,
  topUpApiAccountCreditsAction,
  triggerOperationsCycleAction,
  updateProductOperationsAction,
} from '../../../engine/simulation';
import type { GameState } from '../../../types/game';

const T0 = Date.UTC(2026, 5, 1, 9, 0, 0);

function makeSampleProduct(overrides: Partial<ProductRecord> = {}): ProductRecord {
  return {
    productId: 'prod_budget_test_1',
    title: 'PulseFlow Analytics',
    category: 'saas',
    productType: 'saas',
    description: 'B2B product analytics workspace',
    visualDirection: 'Clean dark dashboard',
    version: 'v1.0.0',
    currentVersionId: 'prod_budget_test_1_v1.0.0',
    sourceProjectId: 'proj_origin_1',
    currentStatus: 'live',
    qualityScore: 84,
    technicalQualityScore: 86,
    deliveredAt: T0 - 86_400_000,
    featureSummary: ['Live funnel tracking', 'Cohort retention'],
    relatedArtifacts: ['src/App.tsx', 'src/analytics/funnel.ts'],
    knownIssues: [],
    reviews: [],
    versionHistory: [
      {
        versionId: 'prod_budget_test_1_v1.0.0',
        versionNumber: 'v1.0.0',
        parentVersionId: null,
        sourceProjectId: 'proj_origin_1',
        releasedAt: T0 - 86_400_000,
        qualityScore: 84,
        summary: 'Initial release',
        improvementCategories: ['new_features'],
        featureSnapshot: ['Live funnel tracking', 'Cohort retention'],
        artifactsSnapshot: ['src/App.tsx', 'src/analytics/funnel.ts'],
        defectsFixedCount: 0,
      },
    ],
    monetizationModel: 'subscription',
    activeMonetizationModels: ['subscription'],
    pricingUsd: 29,
    businessMetrics: {
      activeUsers: 180,
      payingUsers: 22,
      dailyRevenue: 21,
      monthlyRecurringRevenue: 638,
      lifetimeRevenue: 1920,
      dailyHostingCost: 3.5,
      dailyNetProfit: 17.5,
      conversionRate: 0.12,
      churnRate: 0.03,
      organicTrafficPerDay: 45,
      awarenessScore: 34,
      reputationImpact: 2,
    },
    ...overrides,
  };
}

function makeStateWithPlan(
  planId: string,
  opts: {
    money?: number;
    locale?: 'en' | 'vi';
    paygTopUpUsd?: number;
    product?: ProductRecord;
  } = {}
): { state: GameState; subId: string; accountId: string; product: ProductRecord } {
  const base: GameState = {
    ...createInitialState(T0, opts.locale ?? 'en'),
    money: opts.money ?? 25_000,
  };
  const bought = buyProviderSubscriptionAction(base, planId, undefined, T0);
  expect(bought.error).toBeUndefined();
  let state = bought.state;
  const sub = getActiveSubscriptions(state.aiCore)[0];
  expect(sub).toBeDefined();

  if (typeof opts.paygTopUpUsd === 'number' && opts.paygTopUpUsd > 0) {
    const topped = topUpApiAccountCreditsAction(state, sub.accountId, opts.paygTopUpUsd, T0);
    expect(topped.error).toBeUndefined();
    state = topped.state;
  }

  const product = opts.product ?? makeSampleProduct();
  state = {
    ...state,
    productRegistry: [product],
  };
  return { state, subId: sub.id, accountId: sub.accountId, product };
}

function assertNoRawSnakeCodes(text: string | undefined) {
  if (!text) return;
  const rawCodeMatches = text.match(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+){1,}\b/g) ?? [];
  // Allow only harmless model IDs or identifiers if ever present; never internal error codes
  const bad = rawCodeMatches.filter((tok) =>
    Boolean(ERROR_CATALOG[tok]) ||
    tok.includes('budget') ||
    tok.includes('exceeded') ||
    tok.includes('insufficient') ||
    tok.includes('not_found') ||
    tok.includes('too_low') ||
    tok.includes('blocked')
  );
  expect(bad).toEqual([]);
}

describe('Budget Separation, Product Upgrade Eligibility & Player-Facing Errors', () => {
  // =========================================================================
  // PRODUCT UPGRADE SCENARIOS (A through G)
  // =========================================================================

  it('Scenario A: Zero Marketing Budget + sufficient PAYG API Credit + valid skills -> Upgrade SUCCEEDS', () => {
    const { state: base, subId, accountId, product } = makeStateWithPlan('openai_api_payg', {
      paygTopUpUsd: 120,
    });

    // Activate ops team with $0 marketing budget explicitly
    const act = activateProductOperationsAction(
      base,
      {
        productId: product.productId,
        providerId: 'openai',
        accountId,
        subscriptionInstanceId: subId,
        modelId: 'openai/gpt-4.1-mini',
        autonomyMode: 'autonomous',
        operatingObjectives: ['grow_mau'],
        dailyBudget: 50,
        monthlyBudget: 200,
        spendingLimits: {
          maxAiMonthlyUsd: 50,
          maxMarketingMonthlyUsd: 0,
          maxPerCampaignUsd: 0,
          emergencyReserveUsd: 100,
        },
        enabledRoles: ['ops_manager', 'marketing_strategy'],
      },
      T0
    );
    expect(act.error).toBeUndefined();

    // Even with $0 marketing budget and an ambitious/standard upgrade on PAYG (no artificial $6 cap!)
    const elig = evaluateProductUpgradeEligibility(
      act.state,
      product.productId,
      {
        scope: 'ambitious',
        improvementCategories: ['new_features', 'ui_ux'],
        subscriptionInstanceId: subId,
        accountId,
        mainModelId: 'openai/gpt-4.1',
      },
      T0
    );
    expect(elig.eligible).toBe(true);
    expect(elig.issues).toEqual([]);

    const launched = startProductVersionProjectAction(
      act.state,
      product.productId,
      {
        scope: 'ambitious',
        improvementCategories: ['new_features', 'ui_ux'],
        subscriptionInstanceId: subId,
        accountId,
        mainModelId: 'openai/gpt-4.1',
      },
      T0
    );
    expect(launched.error).toBeUndefined();
    expect(launched.state.studioProjects.length).toBe(1);
    expect(launched.state.studioProjects[0].targetProductId).toBe(product.productId);
  });

  it('Scenario B: Zero Marketing Budget + Zero Operating Budget + sufficient API Credit -> Upgrade SUCCEEDS', () => {
    const { state: base, subId, accountId, product } = makeStateWithPlan('openai_api_payg', {
      paygTopUpUsd: 100,
    });

    const act = activateProductOperationsAction(
      base,
      {
        productId: product.productId,
        providerId: 'openai',
        accountId,
        subscriptionInstanceId: subId,
        modelId: 'openai/gpt-4.1-mini',
        autonomyMode: 'autonomous',
        operatingObjectives: ['grow_mau'],
        dailyBudget: 0,
        monthlyBudget: 0,
        spendingLimits: {
          maxAiMonthlyUsd: 0,
          maxMarketingMonthlyUsd: 0,
          maxPerCampaignUsd: 0,
          emergencyReserveUsd: 100,
        },
        enabledRoles: ['ops_manager', 'marketing_strategy'],
      },
      T0
    );
    expect(act.error).toBeUndefined();

    const launched = startProductVersionProjectAction(
      act.state,
      product.productId,
      {
        scope: 'standard',
        improvementCategories: ['bug_fixes', 'performance'],
        subscriptionInstanceId: subId,
        accountId,
        mainModelId: 'openai/gpt-4.1-mini',
      },
      T0
    );
    expect(launched.error).toBeUndefined();
    expect(launched.state.studioProjects.length).toBe(1);
  });

  it('Scenario C: Explicit Development Project Budget too low -> Blocked with exact required, available, shortfall & resolution', () => {
    const { state, subId, accountId, product } = makeStateWithPlan('openai_api_payg', {
      paygTopUpUsd: 150,
    });

    const res = startProductVersionProjectAction(
      state,
      product.productId,
      {
        scope: 'standard',
        improvementCategories: ['new_features'],
        budgetUsd: 5,
        requiredDevelopmentBudgetUsd: 40,
        subscriptionInstanceId: subId,
        accountId,
        mainModelId: 'openai/gpt-4.1-mini',
      },
      T0
    );

    expect(res.error).toBeDefined();
    expect(res.errorCode).toBe('project_budget_too_low');
    expect(res.validationIssue?.budgetCategory).toBe('development_project');
    expect(res.validationIssue?.resourceCategory).toBe('development_budget');
    expect(res.validationIssue?.requiredAmount).toBe(40);
    expect(res.validationIssue?.availableAmount).toBe(5);
    expect(res.validationIssue?.shortfall).toBe(35);
    expect(res.errorDetails?.title).toContain('Development Project Budget');
    expect(res.errorDetails?.reason).toContain('$40');
    expect(res.errorDetails?.reason).toContain('$5');
    expect(res.errorDetails?.reason).toContain('$35');
    expect(res.errorDetails?.suggestedAction).toBe('adjust_development_budget');
    assertNoRawSnakeCodes(res.error);
    assertNoRawSnakeCodes(res.errorDetails?.title);
    assertNoRawSnakeCodes(res.errorDetails?.reason);
    assertNoRawSnakeCodes(res.errorDetails?.resolution);
  });

  it('Scenario D: Insufficient PAYG API Prepaid Credit -> Blocked identifying Provider account, balance, estimated cost & AI Billing action', () => {
    const { state: base, subId, accountId, product } = makeStateWithPlan('openai_api_payg');
    // Explicitly drain the PAYG account prepaid credit to $0.005 (below next-request minimum cost)
    const acct = base.aiCore.accounts[accountId];
    const state: GameState = {
      ...base,
      aiCore: {
        ...base.aiCore,
        accounts: {
          ...base.aiCore.accounts,
          [accountId]: {
            ...acct,
            budget: {
              ...acct.budget,
              prepaidCreditBalanceUsd: 0.005,
            },
          },
        },
      },
    };

    const res = startProductVersionProjectAction(
      state,
      product.productId,
      {
        scope: 'ambitious',
        improvementCategories: ['new_features', 'ui_ux', 'refactoring'],
        subscriptionInstanceId: subId,
        accountId,
        mainModelId: 'openai/gpt-4.1',
      },
      T0
    );

    expect(res.error).toBeDefined();
    expect(res.errorCode).toBe('insufficient_prepaid_credits');
    expect(res.validationIssue?.budgetCategory).toBe('api_prepaid_credit');
    expect(res.validationIssue?.resourceCategory).toBe('api_prepaid_credit');
    expect(res.validationIssue?.ownerId).toBe(accountId);
    expect(res.validationIssue?.availableAmount ?? 0).toBeCloseTo(0.005, 3);
    expect(res.validationIssue?.requiredAmount ?? 0).toBeGreaterThan(0.005);
    expect(res.errorDetails?.suggestedAction).toBe('open_ai_billing');
    assertNoRawSnakeCodes(res.error);
  });

  it('Scenario E: Insufficient Model Token Quota -> Identifies token quota (NOT money/budget)', () => {
    const { state: base, subId, accountId, product } = makeStateWithPlan('openai_starter');
    const sub = base.aiCore.subscriptions[subId];
    // Drain the 5-hour session pool so token quota is below the first request requirement
    const drainedSessionPools = { ...base.aiCore.sessionPools };
    if (sub.sessionPoolId && drainedSessionPools[sub.sessionPoolId]) {
      const p = drainedSessionPools[sub.sessionPoolId];
      const used = Math.max(0, p.limitTokens - 25);
      drainedSessionPools[sub.sessionPoolId] = {
        ...p,
        usedTokens: used,
        remainingTokens: 25,
        quotaUsed: used,
        quotaRemaining: 25,
        windowStartedAt: T0 - 60_000,
        windowEndsAt: T0 + 18_000_000,
      };
    }
    const drainedState: GameState = {
      ...base,
      aiCore: {
        ...base.aiCore,
        sessionPools: drainedSessionPools,
      },
    };

    const res = startProductVersionProjectAction(
      drainedState,
      product.productId,
      {
        scope: 'mvp',
        improvementCategories: ['bug_fixes'],
        subscriptionInstanceId: subId,
        accountId,
      },
      T0
    );

    expect(res.error).toBeDefined();
    expect(res.errorCode).toBe('session_quota_insufficient');
    expect(res.validationIssue?.resourceCategory).toBe('model_token_quota');
    expect(res.validationIssue?.budgetCategory).toBe('none');
    expect(res.validationIssue?.unit).toBe('tokens');
    expect((res.validationIssue?.requiredAmount ?? 0)).toBeGreaterThan(25);
    expect(res.errorDetails?.reason.toLowerCase()).toContain('token');
    assertNoRawSnakeCodes(res.error);
  });

  it('Scenario F: Incomplete Academy Prerequisite -> Blocked naming the exact required lesson & pointing to Academy', () => {
    const { state, subId, accountId, product } = makeStateWithPlan('openai_pro');

    const res = startProductVersionProjectAction(
      state,
      product.productId,
      {
        scope: 'standard',
        improvementCategories: ['new_features'],
        requiredLessonIds: ['ai_prompt_engineering_101'],
        subscriptionInstanceId: subId,
        accountId,
      },
      T0
    );

    expect(res.error).toBeDefined();
    expect(res.errorCode).toBe('academy_prerequisite_incomplete');
    expect(res.validationIssue?.resourceCategory).toBe('academy_prerequisite');
    expect(res.validationIssue?.budgetCategory).toBe('none');
    expect(res.errorDetails?.suggestedAction).toBe('open_academy');
    assertNoRawSnakeCodes(res.error);
  });

  it('Scenario G: All requirements satisfied -> Upgrade launches once and blocks duplicate upgrade while in progress', () => {
    const { state, subId, accountId, product } = makeStateWithPlan('openai_pro');

    const first = startProductVersionProjectAction(
      state,
      product.productId,
      {
        scope: 'standard',
        improvementCategories: ['ui_ux', 'performance'],
        subscriptionInstanceId: subId,
        accountId,
      },
      T0
    );
    expect(first.error).toBeUndefined();
    expect(first.state.studioProjects.length).toBe(1);

    // Second launch on same product while first upgrade is active must be blocked cleanly
    const second = startProductVersionProjectAction(
      first.state,
      product.productId,
      {
        scope: 'mvp',
        improvementCategories: ['bug_fixes'],
        subscriptionInstanceId: subId,
        accountId,
      },
      T0
    );
    expect(second.error).toBeDefined();
    expect(second.errorCode).toBe('upgrade_already_in_progress');
    expect(second.state.studioProjects.length).toBe(1);
    assertNoRawSnakeCodes(second.error);
  });

  // =========================================================================
  // MARKETING SCENARIOS (A through E)
  // =========================================================================

  it('Marketing Scenario A & B: Sufficient marketing budget succeeds; insufficient monthly marketing budget pauses cleanly with exact shortfall', () => {
    const { state: base, subId, accountId, product } = makeStateWithPlan('openai_pro', {
      money: 5_000,
    });

    // Scenario A: Direct marketing campaign with sufficient cash succeeds
    const directOk = startMarketingActivityAction(
      base,
      product.productId,
      'mkt_social',
      true,
      T0,
      { budgetUsd: 25 }
    );
    expect(directOk.error).toBeUndefined();

    // Direct marketing campaign with insufficient company cash fails with structured human-readable error
    const lowCashState: GameState = { ...base, money: 5 };
    const directFail = startMarketingActivityAction(
      lowCashState,
      product.productId,
      'mkt_social',
      true,
      T0,
      { budgetUsd: 40 }
    );
    expect(directFail.error).toBeDefined();
    expect(directFail.errorCode).toBe('not_enough_budget_for_marketing');
    expect(directFail.validationIssue?.requiredAmount).toBe(40);
    expect(directFail.validationIssue?.availableAmount).toBe(5);
    expect(directFail.validationIssue?.shortfall).toBe(35);
    assertNoRawSnakeCodes(directFail.error);

    // Scenario B: Operations team marketing task exceeding monthly marketing limit pauses campaign cleanly
    const act = activateProductOperationsAction(
      base,
      {
        productId: product.productId,
        providerId: 'openai',
        accountId,
        subscriptionInstanceId: subId,
        modelId: 'openai/gpt-4.1-mini',
        autonomyMode: 'autonomous',
        operatingObjectives: ['grow_mau'],
        dailyBudget: 100,
        monthlyBudget: 500,
        spendingLimits: {
          maxAiMonthlyUsd: 100,
          maxMarketingMonthlyUsd: 5,
          maxPerCampaignUsd: 50,
          emergencyReserveUsd: 100,
        },
        enabledRoles: ['ops_manager', 'marketing_strategy', 'social_media'],
      },
      T0
    );
    expect(act.error).toBeUndefined();
    const team = act.state.productOperations!.teams[0];
    const evalMkt = evaluateOperationsBudgetValidation(team, 5_000, 14, 'marketing', {
      entityId: 'camp_1',
      entityLabel: 'Social Campaign',
    });
    expect(evalMkt.ok).toBe(false);
    if (!evalMkt.ok) {
      expect(evalMkt.reason).toBe('monthly_marketing_limit_exceeded');
      expect(evalMkt.issue.budgetCategory).toBe('marketing_allocation');
      expect(evalMkt.issue.requiredAmount).toBe(14);
      expect(evalMkt.issue.availableAmount).toBe(5);
      expect(evalMkt.issue.shortfall).toBe(9);
      const msg = resolvePlayerFacingError(evalMkt.issue, 'en');
      expect(msg.reason).toContain('$14');
      expect(msg.reason).toContain('$5');
      expect(msg.reason).toContain('$9');
      assertNoRawSnakeCodes(msg.fullMessage);
    }
  });

  it('Marketing Scenario C & D: Independent Marketing vs Product Development Upgrade domains', () => {
    const { state: base, subId, accountId, product } = makeStateWithPlan('openai_pro', {
      money: 8_000,
    });

    // Scenario C: Marketing campaign runs cleanly with zero development budget allocated
    const mkt = startMarketingActivityAction(
      base,
      product.productId,
      'mkt_social',
      true,
      T0,
      { budgetUsd: 30 }
    );
    expect(mkt.error).toBeUndefined();

    // Scenario D: Exhausted monthly marketing allocation in Ops team does NOT block product upgrade
    const act = activateProductOperationsAction(
      mkt.state,
      {
        productId: product.productId,
        providerId: 'openai',
        accountId,
        subscriptionInstanceId: subId,
        modelId: 'openai/gpt-4.1-mini',
        autonomyMode: 'autonomous',
        operatingObjectives: ['grow_mau'],
        dailyBudget: 100,
        monthlyBudget: 400,
        spendingLimits: {
          maxAiMonthlyUsd: 50,
          maxMarketingMonthlyUsd: 10,
          maxPerCampaignUsd: 10,
          emergencyReserveUsd: 100,
        },
        enabledRoles: ['ops_manager', 'marketing_strategy'],
      },
      T0
    );
    // Exhaust marketing monthly spend to 10/10
    const exhaustedOpsState: GameState = {
      ...act.state,
      productOperations: {
        ...act.state.productOperations!,
        teams: act.state.productOperations!.teams.map((t) => ({
          ...t,
          marketingSpentThisMonthUsd: 10,
        })),
      },
    };

    const upg = startProductVersionProjectAction(
      exhaustedOpsState,
      product.productId,
      {
        scope: 'mvp',
        improvementCategories: ['bug_fixes'],
        subscriptionInstanceId: subId,
        accountId,
      },
      T0
    );
    expect(upg.error).toBeUndefined();
    expect(upg.state.studioProjects.length).toBe(1);
  });

  it('Marketing Scenario E: Blocked operational campaign does NOT duplicate tasks, does NOT repeatedly retry/spend, and exposes ZERO raw error codes', () => {
    const { state: base, subId, accountId, product } = makeStateWithPlan('openai_pro', {
      money: 5_000,
    });

    const act = activateProductOperationsAction(
      base,
      {
        productId: product.productId,
        providerId: 'openai',
        accountId,
        subscriptionInstanceId: subId,
        modelId: 'openai/gpt-4.1-mini',
        autonomyMode: 'autonomous',
        operatingObjectives: ['grow_mau'],
        dailyBudget: 100,
        monthlyBudget: 500,
        spendingLimits: {
          maxAiMonthlyUsd: 100,
          maxMarketingMonthlyUsd: 2, // too low for $14/$22 marketing campaigns
          maxPerCampaignUsd: 50,
          emergencyReserveUsd: 100,
        },
        enabledRoles: [
          'ops_manager',
          'marketing_strategy',
          'social_media',
          'community_distribution',
        ],
      },
      T0
    );
    expect(act.error).toBeUndefined();

    // Mark upstream non-cost prep tasks completed so marketing tasks become eligible & hit budget block
    const ops1 = act.state.productOperations!;
    const completedPreps = {
      ...ops1,
      tasks: ops1.tasks.map((t) =>
        t.moneyCostUsd === 0 ? { ...t, status: 'completed' as const } : t
      ),
    };

    // First dispatch hits monthly_marketing_limit_exceeded -> blocks & pauses linked campaigns
    const d1 = dispatchReadyOperationalTasks({
      opsState: completedPreps,
      products: act.state.productRegistry,
      aiCore: act.state.aiCore,
      clock: act.state.gameClock,
      moneyUsd: act.state.money,
      simEpochMs: T0 + 3_600_000,
      quotaNowMs: T0 + 3_600_000,
      locale: 'en',
    });

    const blockedAfter1 = d1.opsState.tasks.filter((t) => t.status === 'blocked_budget');
    expect(blockedAfter1.length).toBeGreaterThan(0);
    // Every notification must be clean human-readable English with zero raw snake_case codes
    for (const n of d1.notifications) {
      assertNoRawSnakeCodes(n.title);
      assertNoRawSnakeCodes(n.detail);
    }
    // Linked campaigns must be paused with structured pauseIssue
    const pausedCampaigns = d1.opsState.campaigns.filter((c) => c.status === 'paused');
    expect(pausedCampaigns.length).toBeGreaterThan(0);
    expect(pausedCampaigns[0].pauseIssue?.code).toBe('monthly_marketing_limit_exceeded');

    // Triggering 3 more daily workflow cycles MUST NOT create duplicate blocked tasks!
    let opsLoop = d1.opsState;
    const teamId = opsLoop.teams[0].operationsTeamId;
    for (let day = 1; day <= 3; day++) {
      const planned = planOperationsWorkflowCycle({
        opsState: opsLoop,
        teamId,
        product,
        triggerReason: 'daily_routine',
        simEpochMs: T0 + day * 86_400_000,
      });
      opsLoop = planned.opsState;
    }
    const blockedTypes = opsLoop.tasks
      .filter((t) => t.status === 'blocked_budget')
      .map((t) => t.taskType);
    // Zero duplicates!
    expect(blockedTypes.length).toBe(new Set(blockedTypes).size);

    // Re-dispatching with unchanged budget MUST NOT emit duplicate notifications or spend money!
    const moneyBeforeRetry = d1.moneyUsd;
    const d2 = dispatchReadyOperationalTasks({
      opsState: d1.opsState,
      products: act.state.productRegistry,
      aiCore: d1.aiCore,
      clock: d1.clock,
      moneyUsd: moneyBeforeRetry,
      simEpochMs: T0 + 7_200_000,
      quotaNowMs: T0 + 7_200_000,
      locale: 'en',
    });
    expect(d2.dispatchedTaskIds.length).toBe(0);
    expect(d2.notifications.length).toBe(0);
    expect(d2.moneyUsd).toBe(moneyBeforeRetry);

    // Once player increases Marketing Monthly Limit, paused tasks immediately become dispatchable!
    const stateWithBlocked: GameState = {
      ...act.state,
      productOperations: d1.opsState,
      aiCore: d1.aiCore,
      gameClock: d1.clock,
      money: d1.moneyUsd,
    };
    const raised = updateProductOperationsAction(
      stateWithBlocked,
      teamId,
      {
        spendingLimits: {
          ...d1.opsState.teams[0].spendingLimits,
          maxMarketingMonthlyUsd: 200,
        },
      },
      T0 + 10_800_000
    );
    expect(raised.error).toBeUndefined();
    const stillBlocked = raised.state.productOperations!.tasks.filter(
      (t) => t.status === 'blocked_budget'
    );
    expect(stillBlocked.length).toBe(0);
  });

  // =========================================================================
  // ERROR-MESSAGE & LOCALIZATION TESTS (EN + VI)
  // =========================================================================

  it('Error Catalog: All mapped internal error codes format cleanly in EN and VI with zero raw snake_case leaks', () => {
    const allCodes = Object.keys(ERROR_CATALOG);
    expect(allCodes.length).toBeGreaterThanOrEqual(50);

    for (const code of allCodes) {
      for (const locale of ['en', 'vi'] as const) {
        const msg = resolvePlayerFacingError(
          {
            code,
            owningSystem: 'test',
            resourceCategory: 'system',
            budgetCategory: 'none',
            requiredAmount: 42,
            availableAmount: 10,
            shortfall: 32,
            unit: code.includes('quota') ? 'tokens' : 'usd',
            ownerLabel: 'OpenAI API',
            entityLabel: 'Sample Target',
            retryable: true,
            suggestedAction: 'none',
            severity: 'warning',
          },
          locale
        );

        expect(msg.title.trim().length).toBeGreaterThan(2);
        expect(msg.reason.trim().length).toBeGreaterThan(5);
        expect(msg.resolution.trim().length).toBeGreaterThan(5);
        expect(isRawMachineCode(msg.title)).toBe(false);
        expect(isRawMachineCode(msg.reason)).toBe(false);
        expect(isRawMachineCode(msg.resolution)).toBe(false);
        assertNoRawSnakeCodes(msg.title);
        assertNoRawSnakeCodes(msg.reason);
        assertNoRawSnakeCodes(msg.resolution);
      }
    }
  });

  it('Sanitizer: Unknown raw error codes, comma-separated blocker lists, and legacy Paused(code) strings never leak raw codes', () => {
    const unknownEn = sanitizeErrorForPlayer('mystery_internal_failure_99', 'en');
    expect(unknownEn.title).toBe('Action Unavailable');
    expect(unknownEn.reason).not.toContain('mystery_internal_failure_99');

    const unknownVi = sanitizeErrorForPlayer('mystery_internal_failure_99', 'vi');
    expect(unknownVi.title).toBe('Không thể thực hiện');
    expect(unknownVi.reason).not.toContain('mystery_internal_failure_99');

    const legacyPaused = sanitizeErrorForPlayer(
      'Paused (insufficient_prepaid_credits): Pay-As-You-Go API credit balance is too low.',
      'en'
    );
    expect(legacyPaused.fullMessage).not.toContain('insufficient_prepaid_credits');

    const multiCodes = sanitizeErrorForPlayer(
      'project_budget_too_low, weekly_quota_insufficient',
      'en'
    );
    expect(multiCodes.fullMessage).not.toContain('project_budget_too_low');
    expect(multiCodes.fullMessage).not.toContain('weekly_quota_insufficient');
  });

  // =========================================================================
  // SAVE / PERSISTENCE ROUND-TRIP TESTS
  // =========================================================================

  it('Save/Persistence: Serializing & loading preserves separate budgets, campaign pause metadata, product history, and deduplicates legacy blocked ops tasks', () => {
    const { state: base, subId, accountId, product } = makeStateWithPlan('openai_pro', {
      money: 12_345,
    });

    const act = activateProductOperationsAction(
      base,
      {
        productId: product.productId,
        providerId: 'openai',
        accountId,
        subscriptionInstanceId: subId,
        modelId: 'openai/gpt-4.1-mini',
        autonomyMode: 'autonomous',
        operatingObjectives: ['grow_mau'],
        dailyBudget: 75,
        monthlyBudget: 350,
        spendingLimits: {
          maxAiMonthlyUsd: 60,
          maxMarketingMonthlyUsd: 45,
          maxPerCampaignUsd: 20,
          emergencyReserveUsd: 250,
        },
        enabledRoles: ['ops_manager', 'marketing_strategy', 'social_media'],
      },
      T0
    );

    // Simulate a legacy save that had 3 duplicate blocked marketing tasks
    const baseOps = act.state.productOperations!;
    const templateTask = baseOps.tasks[0];
    const legacyState: GameState = {
      ...act.state,
      productOperations: {
        ...baseOps,
        tasks: [
          ...baseOps.tasks,
          {
            ...templateTask,
            taskId: 'legacy_dup_1',
            taskType: 'social_distribution',
            status: 'blocked_budget',
            blockerReason: 'monthly_marketing_limit_exceeded',
          },
          {
            ...templateTask,
            taskId: 'legacy_dup_2',
            taskType: 'social_distribution',
            status: 'blocked_budget',
            blockerReason: 'monthly_marketing_limit_exceeded',
          },
          {
            ...templateTask,
            taskId: 'legacy_dup_3',
            taskType: 'social_distribution',
            status: 'blocked_budget',
            blockerReason: 'monthly_marketing_limit_exceeded',
          },
        ],
      },
    };

    // Direct helper check
    const deduped = deduplicateBlockedOperationalTasks(legacyState.productOperations!);
    expect(
      deduped.tasks.filter(
        (t) => t.taskType === 'social_distribution' && t.status === 'blocked_budget'
      ).length
    ).toBe(1);

    // Full JSON save/load round-trip via parseAndApplyOffline
    const serialized = JSON.stringify(legacyState);
    const loaded = parseAndApplyOffline(serialized, T0);
    expect(loaded.state.money).toBe(legacyState.money);
    expect(loaded.state.productRegistry[0].productId).toBe(product.productId);
    expect(loaded.state.productRegistry[0].versionHistory.length).toBe(1);
    const loadedTeam = loaded.state.productOperations!.teams[0];
    expect(loadedTeam.dailyBudget).toBe(75);
    expect(loadedTeam.monthlyBudget).toBe(350);
    expect(loadedTeam.spendingLimits.maxMarketingMonthlyUsd).toBe(45);
    expect(loadedTeam.spendingLimits.maxPerCampaignUsd).toBe(20);
    expect(loadedTeam.spendingLimits.maxAiMonthlyUsd).toBe(60);
    expect(loadedTeam.spendingLimits.emergencyReserveUsd).toBe(250);
    // Legacy duplicate blocked tasks cleaned on load!
    expect(
      loaded.state.productOperations!.tasks.filter(
        (t) => t.taskType === 'social_distribution' && t.status === 'blocked_budget'
      ).length
    ).toBe(1);

    // Triggering manual ops cycle on nonexistent team returns clean human-readable error
    const missingTeamRes = triggerOperationsCycleAction(loaded.state, 'nonexistent_team', 'manual_trigger', T0);
    expect(missingTeamRes.error).toBeDefined();
    expect(missingTeamRes.errorCode).toBe('operations_team_not_found');
    assertNoRawSnakeCodes(missingTeamRes.error);
  });
});
