import { describe, expect, it } from 'vitest';
import {
  buildFinancialReportingSnapshot,
  recordCanonicalFinancialEvent,
} from '..';
import {
  BANK_INSTITUTIONAL_PROFILES,
  buildLoanAmortizationSchedule,
  compareBanksForRequest,
  createInitialBankingSystemState,
  createInitialTaxSystemState,
  accrueTaxFromLedger,
  evaluateLoanUnderwriting,
  getWorldStageIndex,
  originateLoan,
  processDailyBankingTick,
  syncAutomaticTaxReserve,
} from '../../economy';
import type { ProductRecord } from '../../products/productRegistry';
import type { GameState } from '../../../types/game';

function makeProduct(partial: Partial<ProductRecord> & { productId: string; title: string; category: ProductRecord['category'] }): ProductRecord {
  return {
    sourceProjectId: `proj_${partial.productId}`,
    description: '',
    visualDirection: '',
    productType: 'web',
    version: 'v1.0.0',
    currentVersionId: `v1_${partial.productId}`,
    creationDate: 0,
    deliveryDate: 0,
    currentStatus: 'delivered',
    qualityScore: 82,
    technicalQualityScore: 82,
    publicUserRating: 4.5,
    totalReviewCount: 12,
    activeUsers: 500,
    experienceDimensions: {
      ux: 80,
      performance: 80,
      reliability: 80,
      features: 80,
      value: 80,
    } as ProductRecord['experienceDimensions'],
    reviews: [],
    featureSummary: [],
    knownIssues: [],
    qaSummary: '',
    technologyStack: [],
    relatedArtifacts: [],
    developmentHistory: [],
    usageBreakdown: {
      totalTokens: 0,
      totalCostUsd: 0,
      byModel: {},
      byStage: {},
      requestCount: 0,
    } as ProductRecord['usageBreakdown'],
    totalTokenUsage: 0,
    totalEstimatedCost: 0,
    deliveryNotes: '',
    versions: [],
    businessMetrics: {
      monetizationModel: 'subscription',
      pricingUsd: 29,
      awarenessScore: 50,
      dailyVisitors: 200,
      activeUsers: 500,
      payingCustomers: 40,
      leads: 100,
      qualifiedLeads: 60,
      conversionRate: 0.08,
      retentionRate: 0.88,
      churnRate: 0.12,
      dailyRevenue: 150,
      mrrUsd: 4500,
      dailyNetProfit: 100,
      daysLive: 60,
    } as ProductRecord['businessMetrics'],
    ...partial,
  };
}

function makeMockState(): GameState {
  const products: ProductRecord[] = [
    makeProduct({ productId: 'prod_web_1', title: 'LaunchFlow Web', category: 'website' }),
    makeProduct({ productId: 'prod_game_1', title: 'Orbit Tactics', category: 'game' }),
  ];

  let money = 5000;
  let ledger: GameState['financialLedger'] = {
    transactions: [],
    dailySummaries: [],
    processedEventKeys: [],
    openingCashUsd: 5000,
  };

  const push = (
    dayKey: string,
    type: 'income' | 'expense',
    category: GameState['financialLedger']['transactions'][number]['category'],
    amountUsd: number,
    extra: Partial<Parameters<typeof recordCanonicalFinancialEvent>[0]> = {}
  ) => {
    const res = recordCanonicalFinancialEvent({
      moneyUsd: money,
      ledger,
      timestampSimMs: Date.UTC(2026, 0, Number(dayKey.split('-')[2] || 1)),
      dayKey,
      type,
      category,
      amountUsd,
      descriptionEn: category,
      descriptionVi: category,
      allowOverdraft: true,
      ...extra,
    });
    money = res.nextMoneyUsd;
    ledger = res.nextLedger;
  };

  // Month 1 revenue & expenses
  push('2026-01-05', 'income', 'product_revenue', 12000, { productId: 'prod_web_1' });
  push('2026-01-12', 'income', 'subscription_cash', 8000, { productId: 'prod_game_1' });
  push('2026-01-15', 'income', 'work_income', 2000);
  push('2026-01-16', 'expense', 'marketing_ads', 2500, { productId: 'prod_web_1' });
  push('2026-01-18', 'expense', 'ai_prepaid_credit', 1000); // deposit, excluded from operating/tax
  push('2026-01-19', 'expense', 'ai_api_usage', 450, {
    accountingClass: 'memo_prepaid_usage',
    productId: 'prod_game_1',
  });
  push('2026-01-20', 'expense', 'ai_subscription', 200);
  push('2026-01-22', 'income', 'loan_disbursement', 5000); // liability, NOT revenue
  push('2026-01-25', 'expense', 'loan_principal_repayment', 500); // debt reduction, NOT expense
  push('2026-01-26', 'expense', 'tax_reserve_transfer', 600); // internal transfer, NOT expense

  // Month 2 revenue
  push('2026-02-10', 'income', 'product_revenue', 18000, { productId: 'prod_web_1' });

  const taxBase = createInitialTaxSystemState('normal');
  const tax = accrueTaxFromLedger(taxBase, ledger);
  const banking = createInitialBankingSystemState();

  return {
    locale: 'en',
    difficulty: 'normal',
    money,
    reputation: 45,
    worldStage: 'stage_0_rented_room',
    calendar: {
      totalDaysElapsed: 42,
      simEpochMs: Date.UTC(2026, 1, 12),
    } as GameState['calendar'],
    financialLedger: ledger,
    productRegistry: products,
    economy: {
      schemaVersion: 1,
      difficulty: 'normal',
      lastProcessedDay: 42,
      objective3CompletedAtSimMs: null,
      markets: {},
      competitors: {},
      researchReports: [],
      news: {
        worldSeed: 1,
        nextEventSeq: 1,
        publishedEvents: [],
        triggeredTemplateIds: [],
        activeEffects: [],
        economicEventVersion: 1,
      },
      tax,
      banking,
      ownership: [],
      aiPriceMultiplier: 1,
      nextReportSeq: 1,
    },
  } as unknown as GameState;
}

describe('Financial Management Redesign — Reporting, Tax & Banking', () => {
  it('reconciles product, category, and company recognized revenue with zero duplication', () => {
    const state = makeMockState();
    const snap = buildFinancialReportingSnapshot({ state, granularity: 'all' });

    // Recognized revenue: 12000 + 8000 + 2000 + 18000 = 40000 (excludes 5000 loan_disbursement!)
    expect(snap.recognizedRevenueUsd).toBe(40000);
    expect(snap.productRevenueTotalUsd).toBe(38000);
    expect(snap.nonProductRevenueUsd).toBe(2000);
    expect(snap.reconciliationDeltaUsd).toBe(0);

    const sumProducts = snap.productRevenueRows.reduce((s, r) => s + r.recognizedRevenueUsd, 0);
    const sumCategories = snap.categoryRevenueRows.reduce((s, r) => s + r.recognizedRevenueUsd, 0);
    expect(sumProducts).toBe(38000);
    expect(sumCategories).toBe(38000);

    // Operating expenses count memo_prepaid_usage (450) ONCE, exclude ai_prepaid_credit (1000),
    // loan_principal_repayment (500), and tax_reserve_transfer (600)
    expect(snap.operatingExpensesUsd).toBe(2500 + 450 + 200);
    expect(snap.aiSpendTotalUsd).toBe(450 + 200);
    expect(snap.otherOperatingSpendUsd).toBe(2500);

    // Direct cost attribution works only where productId is present
    const web = snap.productRevenueRows.find((r) => r.productId === 'prod_web_1')!;
    expect(web.hasReliableCostAttribution).toBe(true);
    expect(web.directAttributableCostUsd).toBe(2500);
    expect(web.grossProfitUsd).toBe(30000 - 2500);
  });

  it('computes progressive marginal tax waterfall and preserves Auto Reserve ON/OFF invariance', () => {
    const state = makeMockState();
    const snap = buildFinancialReportingSnapshot({ state, granularity: 'quarterly' });
    const wf = snap.taxWaterfall;

    // Taxable profit = 40000 - 3150 = 36850
    // Normal brackets: 0..10k @0% = 0; 10k..36.85k @10% = 2685
    expect(wf.taxableProfitUsd).toBe(36850);
    expect(wf.corporateTaxUsd).toBe(2685);
    expect(wf.marginalRate).toBe(0.1);
    expect(wf.effectiveRate).toBeCloseTo(2685 / 36850, 4);

    // Toggling autoReserveEnabled OFF must NOT alter tax liability
    const syncedOn = syncAutomaticTaxReserve({
      taxState: { ...state.economy!.tax, autoReserveEnabled: true, taxReserveUsd: 0 },
      moneyUsd: 10000,
      ledger: state.financialLedger,
      simEpochMs: state.calendar.simEpochMs,
      dayKey: '2026-02-12',
    });
    const syncedOff = syncAutomaticTaxReserve({
      taxState: { ...state.economy!.tax, autoReserveEnabled: false, taxReserveUsd: 0 },
      moneyUsd: 10000,
      ledger: state.financialLedger,
      simEpochMs: state.calendar.simEpochMs,
      dayKey: '2026-02-12',
    });

    expect(syncedOn.nextTaxState.estimatedTaxLiabilityUsd).toBe(syncedOff.nextTaxState.estimatedTaxLiabilityUsd);
    expect(syncedOn.nextTaxState.taxReserveUsd).toBe(2685);
    expect(syncedOff.nextTaxState.taxReserveUsd).toBe(0);
  });

  it('evaluates all 5 bank tiers on equivalent terms with explicit blocking reasons', () => {
    const state = makeMockState();
    expect(Object.keys(BANK_INSTITUTIONAL_PROFILES)).toHaveLength(5);
    expect(getWorldStageIndex(state.worldStage)).toBe(0);

    const rows = compareBanksForRequest({
      state,
      productType: 'standard_business',
      principalUsd: 5000,
      termMonths: 12,
    });
    expect(rows).toHaveLength(5);

    const town = rows.find((r) => r.bank.id === 'town_bank')!;
    const national = rows.find((r) => r.bank.id === 'national_bank')!;
    expect(town.eligibleForRequest).toBe(true);
    expect(town.fixedMonthlyInstallmentUsd).toBeGreaterThan(0);
    expect(national.eligibleForRequest).toBe(false);
    expect(national.blockingReasonEn).toBeTruthy();
    expect(national.fixedMonthlyInstallmentUsd).toBeNull();
  });

  it('protects fixed-rate loans from market rate news, blocks double-pledging, and reconciles amortization', () => {
    const state = makeMockState();
    const banking = state.economy!.banking;
    const decFixed = evaluateLoanUnderwriting({
      banking,
      bankId: 'town_bank',
      productType: 'asset_backed',
      requestedPrincipalUsd: 5000,
      rateType: 'fixed',
      difficulty: 'normal',
      worldStageIndex: 0,
      reputation: 45,
      moneyUsd: 5000,
      monthlyRevenueUsd: 9000,
      taxArrearsUsd: 0,
      collateralAssetIds: ['product:prod_web_1'],
      products: state.productRegistry,
      currentDay: 10,
    });
    expect(decFixed.approved).toBe(true);

    const origFixed = originateLoan({
      banking,
      moneyUsd: 5000,
      ledger: state.financialLedger,
      bankId: 'town_bank',
      productType: 'asset_backed',
      principalUsd: 5000,
      rateType: 'fixed',
      termMonths: 12,
      annualInterestRate: decFixed.offeredAnnualRate,
      bankSpreadBps: decFixed.bankSpreadBps,
      borrowerRiskPremiumBps: decFixed.borrowerRiskPremiumBps,
      collateralAssetIds: ['product:prod_web_1'],
      products: state.productRegistry,
      currentDay: 10,
      simEpochMs: state.calendar.simEpochMs,
      dayKey: '2026-01-10',
    });
    expect(origFixed.ok).toBe(true);

    // Double-pledge must fail
    const dbl = originateLoan({
      banking: origFixed.nextBanking,
      moneyUsd: origFixed.nextMoneyUsd,
      ledger: origFixed.nextLedger,
      bankId: 'town_bank',
      productType: 'asset_backed',
      principalUsd: 2000,
      rateType: 'floating',
      termMonths: 12,
      annualInterestRate: 0.09,
      bankSpreadBps: 350,
      borrowerRiskPremiumBps: 50,
      collateralAssetIds: ['product:prod_web_1'],
      products: state.productRegistry,
      currentDay: 11,
      simEpochMs: state.calendar.simEpochMs,
      dayKey: '2026-01-11',
    });
    expect(dbl.ok).toBe(false);
    expect(dbl.error).toBe('collateral_already_pledged');

    // Market base rate jumps by +300bps; fixed-rate loan rate MUST remain unchanged
    const shockedBanking = {
      ...origFixed.nextBanking,
      marketBaseRateAnnual: origFixed.nextBanking.marketBaseRateAnnual + 0.03,
    };
    const ticked = processDailyBankingTick({
      banking: shockedBanking,
      moneyUsd: origFixed.nextMoneyUsd,
      ledger: origFixed.nextLedger,
      currentDay: 41,
      simEpochMs: state.calendar.simEpochMs,
      dayKey: '2026-02-10',
    });
    const fixedAfter = ticked.nextBanking.loans.find((l) => l.id === origFixed.loan!.id)!;
    expect(fixedAfter.annualInterestRate).toBe(origFixed.loan!.annualInterestRate);

    // Amortization schedule reconciles back to original principal
    const schedule = buildLoanAmortizationSchedule(fixedAfter);
    expect(Math.abs(schedule.principalReconciliationDeltaUsd)).toBeLessThanOrEqual(0.05);
    expect(schedule.rows.length).toBeGreaterThanOrEqual(12);
  });
});
