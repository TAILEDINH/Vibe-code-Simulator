import { describe, expect, it } from 'vitest';
import {
  createEmptyFinancialLedger,
  formatFinancialCategoryLabel,
  normalizeFinancialLedger,
  reconcileFinancialTransactions,
  recordCanonicalFinancialEvent,
  summarizeDayTransactions,
} from '../accountingService';
import {
  ProductBusinessMetrics,
  buildProductRevenueTrace,
  computeSubscriptionAccounting,
  createInitialBusinessMetrics,
  normalizeSubscriptionMonthlyPriceUsd,
  settleSubscriptionBillingDay,
  simulateProductBusinessDay,
} from '../../products/businessEconomy';
import {
  applyProductMarketingSpendDeltas,
  dispatchReadyOperationalTasks,
  OperationalTask,
  ProductOperationsState,
  ProductOperationsTeam,
} from '../../operations/productOperations';
import { getSelectableModelsForSubscription } from '../../ai';
import {
  createInitialState,
  startMarketingActivityAction,
  topUpApiAccountCreditsAction,
  buyProviderSubscriptionAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { formatCurrency } from '../../../i18n/format';
import {
  ACTIVE_THEME,
  ACTIVE_THEME_ID,
  AVAILABLE_THEME_IDS,
  THEME_PROTOTYPES,
  auditThemeContrast,
  getContrastRatio,
  getRelativeLuminance,
  resolveThemePrototypeId,
} from '../../../theme/designTokens';
import type { ProductRecord } from '../../products/productRegistry';
import type { SubscriptionCohortRecord } from '../../products/businessEconomy';

function emptyOpsState(): ProductOperationsState {
  return {
    teams: [],
    assignments: [],
    tasks: [],
    campaigns: [],
    reports: [],
    nextSeq: 1,
  };
}

function makeLiveProduct(overrides?: Partial<ProductBusinessMetrics>): ProductRecord {
  const baseMetrics = createInitialBusinessMetrics({
    category: 'automation_tool',
    monetizationModel: 'subscription',
    monetizationModels: ['subscription'],
    pricingUsd: 12,
    qualityScore: 86,
    knownIssuesCount: 0,
    developmentAiCost: 15,
  });
  return {
    productId: 'prod_test_saas',
    sourceProjectId: 'proj_test_saas',
    title: 'FlowPilot AI',
    category: 'automation_tool',
    version: 'v1.0',
    createdAt: Date.UTC(2026, 5, 1, 8, 0),
    updatedAt: Date.UTC(2026, 5, 1, 8, 0),
    currentStatus: 'live',
    qualityScore: 86,
    knownIssuesCount: 0,
    performanceSummary: 'Healthy',
    upgradeHistory: [],
    versionHistory: [],
    businessMetrics: {
      ...baseMetrics,
      ...overrides,
    },
  };
}

describe('Priority 1 — Canonical Financial Accounting & Automated Agent Expenses', () => {
  it('enforces idempotency, atomic wallet+ledger sync, reserve floor, and zero double-charge for prepaid memos', () => {
    const startMoney = 500;
    const ledger0 = createEmptyFinancialLedger(startMoney);
    const ts = Date.UTC(2026, 5, 2, 10, 0);

    // 1. Automated marketing spend $40
    const r1 = recordCanonicalFinancialEvent({
      moneyUsd: startMoney,
      ledger: ledger0,
      timestampSimMs: ts,
      dayKey: '2026-06-02',
      type: 'expense',
      category: 'marketing_ads',
      amountUsd: 40,
      descriptionEn: 'Auto ad campaign',
      descriptionVi: 'Chiến dịch quảng cáo tự động',
      eventKey: 'ops_cash_task_1',
      productId: 'prod_test_saas',
      agentId: 'agent_mkt_1',
      operationsTaskId: 'task_1',
      source: 'agent_auto',
      reserveCashUsd: 100,
    });
    expect(r1.ok).toBe(true);
    expect(r1.applied).toBe(true);
    expect(r1.nextMoneyUsd).toBe(460);
    expect(r1.nextLedger.transactions).toHaveLength(1);

    // 2. Duplicate eventKey retry MUST NOT double-charge
    const r1Dup = recordCanonicalFinancialEvent({
      moneyUsd: r1.nextMoneyUsd,
      ledger: r1.nextLedger,
      timestampSimMs: ts + 60_000,
      dayKey: '2026-06-02',
      type: 'expense',
      category: 'marketing_ads',
      amountUsd: 40,
      descriptionEn: 'Auto ad campaign retry',
      descriptionVi: 'Thử lại chiến dịch',
      eventKey: 'ops_cash_task_1',
      source: 'agent_auto',
    });
    expect(r1Dup.ok).toBe(true);
    expect(r1Dup.duplicate).toBe(true);
    expect(r1Dup.applied).toBe(false);
    expect(r1Dup.nextMoneyUsd).toBe(460);
    expect(r1Dup.nextLedger.transactions).toHaveLength(1);

    // 3. Prepaid API credit usage memo ($1.25) MUST NOT deduct company cash wallet
    const rMemo = recordCanonicalFinancialEvent({
      moneyUsd: r1Dup.nextMoneyUsd,
      ledger: r1Dup.nextLedger,
      timestampSimMs: ts + 120_000,
      dayKey: '2026-06-02',
      type: 'expense',
      category: 'ai_api_usage',
      amountUsd: 1.25,
      descriptionEn: 'Agent PAYG prepaid API usage',
      descriptionVi: 'Agent tiêu thụ tín dụng API trả trước',
      eventKey: 'ops_ai_memo_req_1',
      agentId: 'agent_mkt_1',
      operationsTaskId: 'task_1',
      source: 'agent_auto',
      accountingClass: 'memo_prepaid_usage',
    });
    expect(rMemo.ok).toBe(true);
    expect(rMemo.applied).toBe(true);
    expect(rMemo.nextMoneyUsd).toBe(460); // wallet untouched!

    // 4. Reserve floor protection blocks spend that would drop below $400 reserve
    const rBlocked = recordCanonicalFinancialEvent({
      moneyUsd: rMemo.nextMoneyUsd,
      ledger: rMemo.nextLedger,
      timestampSimMs: ts + 180_000,
      dayKey: '2026-06-02',
      type: 'expense',
      category: 'marketing_ads',
      amountUsd: 100,
      descriptionEn: 'Oversized campaign',
      descriptionVi: 'Chiến dịch vượt dự phòng',
      eventKey: 'ops_cash_task_2',
      source: 'agent_auto',
      reserveCashUsd: 400, // available spendable is only $60
    });
    expect(rBlocked.ok).toBe(false);
    expect(rBlocked.error).toBe('insufficient_funds');
    expect(rBlocked.shortfallUsd).toBe(40);
    expect(rBlocked.nextMoneyUsd).toBe(460);
    expect(rBlocked.nextLedger.transactions).toHaveLength(2);

    // 5. Reconciliation verifies Opening + Cash In - Cash Out === Closing (ignoring memo)
    const report = reconcileFinancialTransactions({
      openingCashUsd: startMoney,
      actualClosingCashUsd: rBlocked.nextMoneyUsd,
      transactions: rBlocked.nextLedger.transactions,
    });
    expect(report.isReconciled).toBe(true);
    expect(report.discrepancyUsd).toBe(0);
    expect(report.totalCashOutUsd).toBe(40);
    expect(report.automatedMarketingUsd).toBe(40);
    expect(report.aiMemoPrepaidUsageUsd).toBe(1.25);

    // 6. Day summary tracks automated marketing separately from manual
    const dayTotals = summarizeDayTransactions(rBlocked.nextLedger, '2026-06-02');
    expect(dayTotals.totalExpenseUsd).toBe(40);
    expect(dayTotals.automatedMarketingSpentUsd).toBe(40);
    expect(dayTotals.manualMarketingSpentUsd).toBe(0);
    expect(dayTotals.aiMemoPrepaidUsageUsd).toBe(1.25);
  });

  it('routes manual marketing campaign spend through canonical accounting and syncs product metrics', () => {
    const base = createInitialState();
    const product = makeLiveProduct();
    const state = {
      ...base,
      money: 400,
      financialLedger: createEmptyFinancialLedger(400),
      productRegistry: [product],
    };

    const res = startMarketingActivityAction(
      state,
      product.productId,
      'mkt_community',
      false,
      Date.now(),
      { budgetUsd: 40 }
    );
    expect(res.error).toBeUndefined();
    expect(res.state.money).toBe(360);

    const updatedProd = res.state.productRegistry.find((p) => p.productId === product.productId)!;
    expect(updatedProd.businessMetrics?.dailyMarketingSpent).toBe(40);
    expect(updatedProd.businessMetrics?.lifetimeMarketingCost).toBe(40);

    const rec = reconcileFinancialTransactions({
      openingCashUsd: 400,
      actualClosingCashUsd: res.state.money,
      transactions: res.state.financialLedger.transactions,
    });
    expect(rec.isReconciled).toBe(true);
    expect(rec.manualMarketingUsd).toBe(40);
    expect(rec.automatedMarketingUsd).toBe(0);
  });

  it('charges automated Marketing Agent campaigns identically to manual campaigns, skips ad spend for research tasks, and blocks on insufficient cash', () => {
    const base = createInitialState();
    const product = makeLiveProduct();
    // Buy a monthly AI subscription so the operations team has a live eligible account
    const subRes = buyProviderSubscriptionAction(
      {
        ...base,
        money: 1000,
        financialLedger: createEmptyFinancialLedger(1000),
        productRegistry: [product],
      },
      'openai_starter'
    );
    expect(subRes.error).toBeUndefined();
    const stateWithSub = subRes.state;
    const subInst = Object.values(stateWithSub.aiCore.subscriptions ?? {}).find(
      (s) => s.planId === 'openai_starter'
    )!;
    const acc = stateWithSub.aiCore.accounts[subInst.accountId]!;
    const startCash = stateWithSub.money;

    const team: ProductOperationsTeam = {
      operationsTeamId: 'ops_team_1',
      productId: product.productId,
      status: 'active',
      autonomyMode: 'autonomous',
      operatingObjectives: ['grow_mau'],
      dailyBudget: 150,
      monthlyBudget: 1500,
      spendingLimits: {
        maxAiMonthlyUsd: 300,
        maxMarketingMonthlyUsd: 600,
        maxPerCampaignUsd: 100,
        emergencyReserveUsd: 100,
      },
      providerId: acc.providerId,
      accountId: acc.accountId,
      subscriptionInstanceId: subInst.id,
      modelId: getSelectableModelsForSubscription(stateWithSub.aiCore, subInst.id)[0]?.id ?? 'openai/gpt-5-mini',
      useRouterPolicy: false,
      spentTodayUsd: 0,
      spentThisMonthUsd: 0,
      aiSpentThisMonthUsd: 0,
      marketingSpentThisMonthUsd: 0,
      tokensUsedTotal: 0,
      lastDayKey: 1,
      lastMonthKey: '2026-06',
      lastCycleDayKey: 1,
      createdAt: stateWithSub.gameClock.simEpochMs,
    };

    const researchTask: OperationalTask = {
      taskId: 'task_research_0',
      operationsTeamId: team.operationsTeamId,
      productId: product.productId,
      agentId: 'agent_seo_1',
      role: 'seo_growth',
      campaignId: null,
      cycleId: 'cycle_1',
      taskType: 'seo_keyword_research',
      titleEn: 'SEO Keyword Research',
      titleVi: 'Nghiên cứu từ khóa SEO',
      descriptionEn: 'Research keywords without ad spend',
      descriptionVi: 'Nghiên cứu từ khóa không chi quảng cáo',
      permissionLevel: 'auto_internal',
      priority: 1,
      dependencies: [],
      status: 'queued',
      scheduledTime: stateWithSub.gameClock.simEpochMs,
      startedAt: null,
      completedAt: null,
      durationSimMinutes: 20,
      moneyCostUsd: 0,
      costCategory: 'ai',
      resourceUsage: { tokensUsed: 0, aiCostUsd: 0, moneySpentUsd: 0 },
      outputReferences: [],
    };

    const paidMarketingTask: OperationalTask = {
      ...researchTask,
      taskId: 'task_mkt_40',
      agentId: 'agent_mkt_1',
      role: 'marketing_strategy',
      campaignId: 'camp_auto_1',
      taskType: 'marketing_plan_exec',
      titleEn: 'Paid Acquisition Campaign',
      titleVi: 'Chiến dịch quảng cáo trả phí',
      permissionLevel: 'budget_gated',
      priority: 2,
      moneyCostUsd: 40,
      costCategory: 'marketing',
    };

    const opsState: ProductOperationsState = {
      ...emptyOpsState(),
      teams: [team],
      assignments: [
        {
          assignmentId: 'asg_seo',
          operationsTeamId: team.operationsTeamId,
          agentId: 'agent_seo_1',
          role: 'seo_growth',
          enabled: true,
          assignedAt: stateWithSub.gameClock.simEpochMs,
        },
        {
          assignmentId: 'asg_mkt',
          operationsTeamId: team.operationsTeamId,
          agentId: 'agent_mkt_1',
          role: 'marketing_strategy',
          enabled: true,
          assignedAt: stateWithSub.gameClock.simEpochMs,
        },
      ],
      campaigns: [
        {
          campaignId: 'camp_auto_1',
          productId: product.productId,
          operationsTeamId: team.operationsTeamId,
          campaignType: 'growth_mix',
          targetAudience: 'Founders',
          objective: 'grow_mau',
          budget: 40,
          spentUsd: 0,
          startTime: stateWithSub.gameClock.simEpochMs,
          endTime: null,
          status: 'planned',
          performanceMetrics: { impressions: 0, clicks: 0, visitors: 0, conversions: 0, roiPct: 0 },
        },
      ],
      tasks: [researchTask, paidMarketingTask],
      nextSeq: 10,
    };

    const dispatch = dispatchReadyOperationalTasks({
      opsState,
      aiCore: stateWithSub.aiCore,
      clock: stateWithSub.gameClock,
      moneyUsd: startCash,
      simEpochMs: stateWithSub.gameClock.simEpochMs,
      quotaNowMs: stateWithSub.gameClock.simEpochMs,
      financialLedger: stateWithSub.financialLedger,
      dayKey: '2026-06-01',
      products: [product],
      locale: 'en',
    });

    // Research task ($0 ad cost) + Paid marketing task ($40 ad cost) = exactly $40 wallet deduction!
    // Monthly subscription covers token execution with $0 extra cash debit.
    expect(dispatch.moneyUsd).toBe(startCash - 40);
    expect(dispatch.productMarketingSpendByProductId[product.productId]).toBe(40);

    const syncedProducts = applyProductMarketingSpendDeltas(
      [product],
      dispatch.productMarketingSpendByProductId
    );
    expect(syncedProducts[0].businessMetrics?.dailyMarketingSpent).toBe(40);
    expect(syncedProducts[0].businessMetrics?.lifetimeMarketingCost).toBe(40);

    const autoTx = dispatch.financialLedger.transactions.find(
      (t) => t.eventKey === 'ops_cash_task_mkt_40'
    );
    expect(autoTx).toBeDefined();
    expect(autoTx?.source).toBe('agent_auto');
    expect(autoTx?.agentId).toBe('agent_mkt_1');
    expect(autoTx?.operationsTaskId).toBe('task_mkt_40');
    expect(autoTx?.amountUsd).toBe(40);

    // Reconciliation holds 100%
    const rec = reconcileFinancialTransactions({
      openingCashUsd: 1000,
      actualClosingCashUsd: dispatch.moneyUsd,
      transactions: dispatch.financialLedger.transactions,
    });
    expect(rec.isReconciled).toBe(true);
    expect(rec.automatedMarketingUsd).toBe(40);

    // Test insufficient cash / reserve floor blocks another $40 automated campaign cleanly
    const lowCashTask: OperationalTask = {
      ...paidMarketingTask,
      taskId: 'task_mkt_blocked',
      campaignId: 'camp_auto_2',
      status: 'queued',
      chargedEventKey: undefined,
    };
    const lowCashDispatch = dispatchReadyOperationalTasks({
      opsState: {
        ...dispatch.opsState,
        campaigns: [
          ...dispatch.opsState.campaigns,
          {
            ...opsState.campaigns[0],
            campaignId: 'camp_auto_2',
            status: 'planned',
          },
        ],
        tasks: [lowCashTask],
      },
      aiCore: dispatch.aiCore,
      clock: dispatch.clock,
      moneyUsd: 110, // reserve floor is $100 -> only $10 spendable, cannot afford $40
      simEpochMs: stateWithSub.gameClock.simEpochMs,
      quotaNowMs: stateWithSub.gameClock.simEpochMs,
      financialLedger: createEmptyFinancialLedger(110),
      dayKey: '2026-06-01',
      products: syncedProducts,
      locale: 'en',
    });
    expect(lowCashDispatch.moneyUsd).toBe(110);
    expect(lowCashDispatch.opsState.tasks[0].status).toBe('blocked_budget');
    expect(
      lowCashDispatch.opsState.campaigns.find((c) => c.campaignId === 'camp_auto_2')?.status
    ).toBe('paused');
    expect(lowCashDispatch.financialLedger.transactions).toHaveLength(0);
  });

  it('charges prepaid API top-up once and logs subsequent PAYG operations as non-wallet prepaid memos', () => {
    const base = createInitialState();
    const product = makeLiveProduct();
    // Buy a PAYG OpenAI account ($0 upfront)
    const buyPayg = buyProviderSubscriptionAction(
      {
        ...base,
        money: 500,
        financialLedger: createEmptyFinancialLedger(500),
        productRegistry: [product],
      },
      'openai_api_payg'
    );
    expect(buyPayg.error).toBeUndefined();
    const paygSub = Object.values(buyPayg.state.aiCore.subscriptions ?? {}).find(
      (s) => s.planId === 'openai_api_payg'
    )!;

    // Top up $50 prepaid API credit -> wallet drops by $50 ONCE
    const cashBeforeTopUp = buyPayg.state.money;
    const topUp = topUpApiAccountCreditsAction(buyPayg.state, paygSub.accountId, 50);
    expect(topUp.error).toBeUndefined();
    expect(topUp.state.money).toBe(cashBeforeTopUp - 50);

    const topUpTx = topUp.state.financialLedger.transactions.find(
      (t) => t.category === 'ai_prepaid_credit'
    );
    expect(topUpTx).toBeDefined();
    expect(topUpTx?.amountUsd).toBe(50);

    // Run a $0-ad-spend research ops task on the PAYG account
    const team: ProductOperationsTeam = {
      operationsTeamId: 'ops_payg_1',
      productId: product.productId,
      status: 'active',
      autonomyMode: 'autonomous',
      operatingObjectives: ['grow_organic_traffic'],
      dailyBudget: 100,
      monthlyBudget: 1000,
      spendingLimits: {
        maxAiMonthlyUsd: 200,
        maxMarketingMonthlyUsd: 200,
        maxPerCampaignUsd: 50,
        emergencyReserveUsd: 50,
      },
      providerId: 'openai',
      accountId: paygSub.accountId,
      subscriptionInstanceId: paygSub.id,
      modelId: getSelectableModelsForSubscription(topUp.state.aiCore, paygSub.id)[0]?.id ?? 'openai/gpt-5-mini',
      useRouterPolicy: false,
      spentTodayUsd: 0,
      spentThisMonthUsd: 0,
      aiSpentThisMonthUsd: 0,
      marketingSpentThisMonthUsd: 0,
      tokensUsedTotal: 0,
      lastDayKey: 1,
      lastMonthKey: '2026-06',
      lastCycleDayKey: 1,
      createdAt: topUp.state.gameClock.simEpochMs,
    };

    const researchTask: OperationalTask = {
      taskId: 'task_payg_research',
      operationsTeamId: team.operationsTeamId,
      productId: product.productId,
      agentId: 'agent_analytics_1',
      role: 'business_analytics',
      campaignId: null,
      cycleId: 'cycle_payg',
      taskType: 'analytics_audit',
      titleEn: 'Analytics Audit',
      titleVi: 'Kiểm toán Phân tích',
      descriptionEn: 'Audit funnel metrics',
      descriptionVi: 'Kiểm toán phễu chuyển đổi',
      permissionLevel: 'auto_internal',
      priority: 1,
      dependencies: [],
      status: 'queued',
      scheduledTime: topUp.state.gameClock.simEpochMs,
      startedAt: null,
      completedAt: null,
      durationSimMinutes: 20,
      moneyCostUsd: 0,
      costCategory: 'ai',
      resourceUsage: { tokensUsed: 0, aiCostUsd: 0, moneySpentUsd: 0 },
      outputReferences: [],
    };

    const dispatch = dispatchReadyOperationalTasks({
      opsState: {
        ...emptyOpsState(),
        teams: [team],
        assignments: [
          {
            assignmentId: 'asg_analytics',
            operationsTeamId: team.operationsTeamId,
            agentId: 'agent_analytics_1',
            role: 'business_analytics',
            enabled: true,
            assignedAt: topUp.state.gameClock.simEpochMs,
          },
        ],
        tasks: [researchTask],
        nextSeq: 2,
      },
      aiCore: topUp.state.aiCore,
      clock: topUp.state.gameClock,
      moneyUsd: topUp.state.money,
      simEpochMs: topUp.state.gameClock.simEpochMs,
      quotaNowMs: topUp.state.gameClock.simEpochMs,
      financialLedger: topUp.state.financialLedger,
      dayKey: '2026-06-01',
      products: [product],
      locale: 'en',
    });

    // Wallet MUST remain unchanged (no double charge!) while prepaid usage memo is recorded
    expect(dispatch.moneyUsd).toBe(cashBeforeTopUp - 50);
    const memoTx = dispatch.financialLedger.transactions.find(
      (t) => t.accountingClass === 'memo_prepaid_usage'
    );
    expect(memoTx).toBeDefined();
    expect(memoTx?.category).toBe('ai_api_usage');
    expect((memoTx?.amountUsd ?? 0) > 0).toBe(true);

    const rec = reconcileFinancialTransactions({
      openingCashUsd: 500,
      actualClosingCashUsd: dispatch.moneyUsd,
      transactions: dispatch.financialLedger.transactions,
    });
    expect(rec.isReconciled).toBe(true);
    expect(rec.aiCashCostUsd).toBeGreaterThanOrEqual(50);
    expect(rec.aiMemoPrepaidUsageUsd).toBeGreaterThan(0);
  });
});

describe('Priority 2 — Paying Customers, MRR, Daily Recognized Revenue & Cash Collected Accuracy', () => {
  it('computes exact $216 MRR and $7.20/day recognized revenue for 18 paying customers @ $12/mo (never $83/day)', () => {
    const cohorts: SubscriptionCohortRecord[] = [
      {
        cohortId: 'c1',
        subscriberCount: 10,
        startedDay: 1,
        billingPeriodDays: 30,
        nextRenewalDay: 31,
        unitPriceUsd: 12,
        status: 'active',
        failedRenewalCount: 0,
      },
      {
        cohortId: 'c2',
        subscriberCount: 8,
        startedDay: 5,
        billingPeriodDays: 30,
        nextRenewalDay: 35,
        unitPriceUsd: 12,
        status: 'active',
        failedRenewalCount: 0,
      },
    ];

    const acct = computeSubscriptionAccounting(cohorts);
    expect(acct.activeSubscribers).toBe(18);
    expect(acct.activePaidSubscriptions).toBe(18);
    expect(acct.pastDueSubscriptions).toBe(0);
    expect(acct.mrrUsd).toBe(216);
    expect(acct.dailyRecognizedRevenueUsd).toBe(7.2);

    // Day 10: no renewals due, 0 new signups -> $0 cash collected, MRR stays $216, recognized stays $7.20/day
    const quietDay = settleSubscriptionBillingDay({
      cohorts,
      currentDay: 10,
      newSubscribersToday: 0,
      unitPriceUsd: 12,
      billingPeriodDays: 30,
      monthlyChurnRate: 0.05,
    });
    expect(quietDay.cashCollectedSubscriptionUsd).toBe(0);
    expect(quietDay.mrrUsd).toBe(216);
    expect(quietDay.dailyRecognizedRevenueUsd).toBe(7.2);

    // Day 11: 7 new subscribers join -> $84 cash collected today, NOT $84/day recurring rate!
    const signupSpikeDay = settleSubscriptionBillingDay({
      cohorts: quietDay.nextCohorts,
      currentDay: 11,
      newSubscribersToday: 7,
      unitPriceUsd: 12,
      billingPeriodDays: 30,
      monthlyChurnRate: 0.05,
    });
    expect(signupSpikeDay.newSubscriptionPaymentsUsd).toBe(84);
    expect(signupSpikeDay.cashCollectedSubscriptionUsd).toBe(84);
    expect(signupSpikeDay.activeSubscribers).toBe(25);
    expect(signupSpikeDay.mrrUsd).toBe(300); // 25 * $12
    expect(signupSpikeDay.dailyRecognizedRevenueUsd).toBe(10); // $300 / 30
  });

  it('normalizes annual plans via exact / 12, excludes past_due from MRR, and never adds one-time purchases to MRR', () => {
    expect(normalizeSubscriptionMonthlyPriceUsd(144, 365)).toBe(12);
    expect(normalizeSubscriptionMonthlyPriceUsd(144, 360)).toBe(12);
    expect(normalizeSubscriptionMonthlyPriceUsd(36, 90)).toBe(12);

    const cohorts: SubscriptionCohortRecord[] = [
      {
        cohortId: 'annual_1',
        subscriberCount: 1,
        startedDay: 1,
        billingPeriodDays: 365,
        nextRenewalDay: 366,
        unitPriceUsd: 144,
        status: 'active',
        failedRenewalCount: 0,
      },
      {
        cohortId: 'past_due_1',
        subscriberCount: 3,
        startedDay: 1,
        billingPeriodDays: 30,
        nextRenewalDay: 34,
        unitPriceUsd: 12,
        status: 'past_due',
        failedRenewalCount: 1,
      },
    ];
    const acct = computeSubscriptionAccounting(cohorts);
    expect(acct.activePaidSubscriptions).toBe(1);
    expect(acct.pastDueSubscriptions).toBe(3);
    expect(acct.mrrUsd).toBe(12);
    expect(acct.dailyRecognizedRevenueUsd).toBe(0.4);

    // One-time product simulation: MRR must remain strictly $0
    const initial = createInitialState();
    const oneTimeMetrics = createInitialBusinessMetrics({
      category: 'desktop_app',
      monetizationModel: 'one_time',
      monetizationModels: ['one_time'],
      pricingUsd: 49,
      qualityScore: 90,
      knownIssuesCount: 0,
      developmentAiCost: 20,
    });
    const sim = simulateProductBusinessDay({
      metrics: {
        ...oneTimeMetrics,
        awarenessScore: 80,
        activeUsers: 120,
        dailyVisitors: 200,
      },
      qualityScore: 90,
      knownIssuesCount: 0,
      skills: initial.skills,
      reputation: 10,
      seed: 42,
    });
    expect(sim.nextMetrics.mrrUsd).toBe(0);
    expect(sim.nextMetrics.dailyRecognizedRevenueUsd).toBe(0);
    expect(sim.nextMetrics.cashCollectedTodayUsd).toBe(sim.dailyRevenue);

    // Revenue Calculation Trace matches metrics to the cent
    const trace = buildProductRevenueTrace({
      ...createInitialBusinessMetrics({
        category: 'automation_tool',
        monetizationModels: ['subscription'],
        pricingUsd: 12,
        qualityScore: 88,
        knownIssuesCount: 0,
        developmentAiCost: 10,
      }),
      payingCustomers: 1,
      uniquePayingCustomers: 1,
      subscriptionCohorts: cohorts,
      newSubscriptionPaymentsTodayUsd: 144,
      cashCollectedTodayUsd: 144,
      dailyRevenue: 144,
    });
    expect(trace.mrrUsd).toBe(12);
    expect(trace.dailyRecognizedRevenueUsd).toBe(0.4);
    expect(trace.cashCollectedTodayUsd).toBe(144);
    expect(trace.activePaidSubscriptions).toBe(1);
    expect(trace.pastDueSubscriptions).toBe(3);
    expect(trace.cohortsBreakdown).toHaveLength(1);
    expect(trace.cohortsBreakdown[0].billingIntervalLabel).toBe('annual');
  });

  it('preserves authoritative 17 Dec 2026 1 USD = 25,707 VND currency conversion and human-readable category labels', () => {
    expect(formatCurrency(1, 'vi')).toContain('25.707');
    expect(formatCurrency(12, 'en')).toBe('$12');
    expect(formatFinancialCategoryLabel('marketing_ads', 'en')).toBe('Marketing & Ads');
    expect(formatFinancialCategoryLabel('ai_prepaid_credit', 'vi')).toBe(
      'Nạp tín dụng API trả trước'
    );
  });
});

describe('Priority 3 & 6 — Two-Theme Global System (Warm Light Mode + Soft Cyber Layers Dark Mode)', () => {
  it('enforces exactly two themes (light default + dark), WCAG 2.2 AA compliance, and legacy theme migration', () => {
    expect(ACTIVE_THEME_ID).toBe('light');
    expect([...AVAILABLE_THEME_IDS]).toEqual(['light', 'dark']);
    expect(Object.keys(THEME_PROTOTYPES).sort()).toEqual(['dark', 'light']);

    // 1. Light Mode — Warm Cream & Soft Beige preserving studio identity
    const light = THEME_PROTOTYPES.light;
    expect(light.colorScheme).toBe('light');
    expect(ACTIVE_THEME.id).toBe('light');
    expect(light.tokens.surfacePanel).toBe('#FAF3E3');
    expect(light.tokens.surfaceSecondary).toBe('#F2E6CE');
    expect(light.tokens.primary).toBe('#3B7A57');

    const lightAudit = auditThemeContrast(light);
    for (const item of lightAudit.items) {
      expect(
        item.passed,
        `light -> ${item.pairName}: ${item.ratio} < ${item.minRequired}`
      ).toBe(true);
    }
    expect(lightAudit.passed).toBe(true);
    expect(getRelativeLuminance(light.tokens.surfacePanel)).toBeGreaterThan(0.85);

    // 2. Dark Mode — Approved B: Soft Cyber Layers (90% glass, 8px blur, zero glow)
    const dark = THEME_PROTOTYPES.dark;
    expect(dark.colorScheme).toBe('dark');
    expect(dark.tokens.panelOpacityPct).toBe(90);
    expect(dark.tokens.glassBlurPx).toBe(8);
    expect(dark.tokens.selectedGlow).toBe('none');
    expect(dark.tokens.surfacePanel).toBe('#141F33');
    expect(dark.tokens.surfaceSecondary).toBe('#1C2B45');
    expect(dark.tokens.surfaceElevated).toBe('#243758');

    const darkAudit = auditThemeContrast(dark);
    for (const item of darkAudit.items) {
      expect(
        item.passed,
        `dark -> ${item.pairName}: ${item.ratio} < ${item.minRequired}`
      ).toBe(true);
    }
    expect(darkAudit.passed).toBe(true);
    expect(darkAudit.gradientReport.passed).toBe(true);

    // Verify measured contrast ratios match the approved Soft Cyber Layers targets
    const darkPrimaryRatio = getContrastRatio(dark.tokens.textPrimary, dark.tokens.surfacePanel);
    const darkSecondaryRatio = getContrastRatio(dark.tokens.textSecondary, dark.tokens.surfacePanel);
    expect(darkPrimaryRatio).toBeGreaterThanOrEqual(15.0);
    expect(darkSecondaryRatio).toBeGreaterThanOrEqual(7.4);
    expect(darkAudit.gradientReport.minRatio).toBeGreaterThanOrEqual(5.75);
    expect(darkAudit.gradientReport.maxRatio).toBeLessThanOrEqual(6.5);

    // Stepped slate-navy surface hierarchy
    expect(getRelativeLuminance(dark.tokens.bgApp)).toBeLessThan(
      getRelativeLuminance(dark.tokens.surfacePanel)
    );
    expect(getRelativeLuminance(dark.tokens.surfacePanel)).toBeLessThan(
      getRelativeLuminance(dark.tokens.surfaceSecondary)
    );
    expect(getRelativeLuminance(dark.tokens.surfaceSecondary)).toBeLessThan(
      getRelativeLuminance(dark.tokens.surfaceElevated)
    );

    // 3. Legacy save & setting theme IDs migrate cleanly without breaking existing saves
    expect(resolveThemePrototypeId('light')).toBe('light');
    expect(resolveThemePrototypeId('dusty_blue_gray')).toBe('light');
    expect(resolveThemePrototypeId('soft_sage')).toBe('light');
    expect(resolveThemePrototypeId('stone_olive')).toBe('light');
    expect(resolveThemePrototypeId('soft_modern')).toBe('light');
    expect(resolveThemePrototypeId('unknown_value')).toBe('light');
    expect(resolveThemePrototypeId('dark')).toBe('dark');
    expect(resolveThemePrototypeId('cyber_soft_layers')).toBe('dark');
  });

  it('safely hydrates legacy saves lacking financialLedger or eventKeys without fabricating expenses', () => {
    const base = createInitialState();
    const legacyRaw = JSON.stringify({
      ...base,
      money: 777.5,
      financialLedger: {
        transactions: [
          {
            id: 'legacy_1',
            timestampSimMs: base.gameClock.simEpochMs,
            dayKey: '2026-06-01',
            type: 'income',
            category: 'work_income',
            amountUsd: 120,
            descriptionEn: 'Legacy freelance',
            descriptionVi: 'Freelance cũ',
          },
        ],
        dailySummaries: [],
      },
    });

    const parsed = parseAndApplyOffline(legacyRaw);
    expect(parsed).not.toBeNull();
    expect(parsed!.state.money).toBe(777.5);
    expect(parsed!.state.financialLedger.transactions).toHaveLength(1);
    expect(parsed!.state.financialLedger.transactions[0].accountingClass).toBe('actual');

    // Also test completely missing financialLedger
    const normalizedMissing = normalizeFinancialLedger(undefined, 320);
    expect(normalizedMissing.openingCashUsd).toBe(320);
    expect(normalizedMissing.transactions).toHaveLength(0);
  });
});
