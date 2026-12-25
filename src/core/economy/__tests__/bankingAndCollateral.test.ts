import { describe, expect, it } from 'vitest';
import type { ProductRecord } from '../../products/productRegistry';
import { createEmptyFinancialLedger } from '../../finance/accountingService';
import {
  DEFAULT_BANK_DEFINITIONS,
  appraiseProductCollateral,
  createInitialBankingSystemState,
  evaluateLoanUnderwriting,
  originateLoan,
  processDailyBankingTick,
  repayLoanPrincipal,
} from '../index';

function makeProduct(id: string, title: string, mrrUsd: number, retention = 0.9): ProductRecord {
  return {
    productId: id,
    title,
    productType: 'saas',
    qualityScore: 85,
    businessMetrics: {
      monetizationModel: 'subscription',
      pricingUsd: 50,
      awarenessScore: 60,
      dailyVisitors: 200,
      activeUsers: 500,
      payingCustomers: 200,
      leads: 0,
      qualifiedLeads: 0,
      conversionRate: 0.4,
      retentionRate: retention,
      churnRate: 1 - retention,
      dailyRevenue: mrrUsd / 30,
      mrrUsd,
      dailyHostingCost: 20,
      dailyInfraCost: 10,
      dailyMaintenanceCost: 10,
      dailyMarketingSpent: 0,
      dailyNetProfit: mrrUsd / 30 - 40,
      developmentAiCost: 1000,
      lifetimeRevenue: mrrUsd * 4,
      lifetimeOperatingCost: 1000,
      lifetimeMarketingCost: 200,
      netLifetimeProfit: mrrUsd * 3,
      breakEvenPct: 200,
      daysLive: 90,
      dailyHistory: [],
    },
  } as unknown as ProductRecord;
}

describe('Five-Tier Banking, Collateral Registry & Credit Lifecycle', () => {
  it('defines all 5 bank tiers with finite capital pools', () => {
    expect(DEFAULT_BANK_DEFINITIONS).toHaveLength(5);
    const banking = createInitialBankingSystemState();
    expect(banking.banks.town_bank.maxStandardLoanUsd).toBe(10_000);
    expect(banking.banks.town_bank.maxAssetBackedLoanUsd).toBe(1_000_000);
    expect(banking.banks.national_bank.lendingCapitalUsd).toBeGreaterThan(banking.banks.town_bank.lendingCapitalUsd);
  });

  it('prevents double pledging of software products and releases collateral on full repayment', () => {
    const prodA = makeProduct('prod_a', 'PropTrack SaaS', 10_000);
    const prodB = makeProduct('prod_b', 'MailPilot', 8_000);
    const appraisalA = appraiseProductCollateral({ product: prodA, currentDay: 90 });
    expect(appraisalA.appraisedValueUsd).toBeGreaterThan(50_000);

    let banking = createInitialBankingSystemState();
    let money = 10_000;
    let ledger = createEmptyFinancialLedger(money);

    const decisionA = evaluateLoanUnderwriting({
      banking,
      bankId: 'town_bank',
      productType: 'asset_backed',
      requestedPrincipalUsd: 25_000,
      rateType: 'fixed',
      difficulty: 'normal',
      worldStageIndex: 0,
      reputation: 30,
      moneyUsd: money,
      monthlyRevenueUsd: 18_000,
      taxArrearsUsd: 0,
      collateralAssetIds: ['product:prod_a'],
      products: [prodA, prodB],
      currentDay: 90,
    });
    expect(decisionA.approved).toBe(true);

    const orig = originateLoan({
      banking,
      moneyUsd: money,
      ledger,
      bankId: 'town_bank',
      productType: 'asset_backed',
      principalUsd: 25_000,
      rateType: 'fixed',
      termMonths: 12,
      annualInterestRate: decisionA.offeredAnnualRate,
      bankSpreadBps: decisionA.bankSpreadBps,
      borrowerRiskPremiumBps: decisionA.borrowerRiskPremiumBps,
      collateralAssetIds: ['product:prod_a'],
      products: [prodA, prodB],
      currentDay: 90,
      simEpochMs: 90 * 86_400_000,
      dayKey: '2026-08-30',
    });
    expect(orig.ok).toBe(true);
    banking = orig.nextBanking;
    money = orig.nextMoneyUsd;
    ledger = orig.nextLedger!;

    // Bank pool decreased
    expect(banking.banks.town_bank.availablePoolUsd).toBe(1_800_000 - 25_000);

    // Double pledge attempt on prod_a MUST be rejected
    const doublePledge = evaluateLoanUnderwriting({
      banking,
      bankId: 'district_bank',
      productType: 'asset_backed',
      requestedPrincipalUsd: 10_000,
      rateType: 'floating',
      difficulty: 'normal',
      worldStageIndex: 2,
      reputation: 40,
      moneyUsd: money,
      monthlyRevenueUsd: 18_000,
      taxArrearsUsd: 0,
      collateralAssetIds: ['product:prod_a'],
      products: [prodA, prodB],
      currentDay: 91,
    });
    expect(doublePledge.approved).toBe(false);
    expect(doublePledge.blockingCode).toBe('collateral_already_pledged');

    // prod_b remains independently available
    const checkB = evaluateLoanUnderwriting({
      banking,
      bankId: 'town_bank',
      productType: 'asset_backed',
      requestedPrincipalUsd: 15_000,
      rateType: 'floating',
      difficulty: 'normal',
      worldStageIndex: 0,
      reputation: 30,
      moneyUsd: money,
      monthlyRevenueUsd: 18_000,
      taxArrearsUsd: 0,
      collateralAssetIds: ['product:prod_b'],
      products: [prodA, prodB],
      currentDay: 91,
    });
    expect(checkB.approved).toBe(true);

    // Repay loan A in full -> collateral released
    const repaid = repayLoanPrincipal({
      banking,
      moneyUsd: money,
      ledger,
      loanId: orig.loan!.id,
      paymentAmountUsd: 25_000,
      currentDay: 92,
      simEpochMs: 92 * 86_400_000,
      dayKey: '2026-09-01',
    });
    expect(repaid.ok).toBe(true);
    expect(repaid.nextBanking.collateralRegistry['product:prod_a'].status).toBe('available');
  });

  it('keeps fixed rates locked while floating rates follow benchmark news resets', () => {
    let banking = createInitialBankingSystemState();
    const money = 20_000;
    const ledger = createEmptyFinancialLedger(money);

    const fixedOrig = originateLoan({
      banking, moneyUsd: money, ledger, bankId: 'town_bank', productType: 'standard_business',
      principalUsd: 2000, rateType: 'fixed', termMonths: 12, annualInterestRate: 0.1,
      bankSpreadBps: 350, borrowerRiskPremiumBps: 100, currentDay: 1, simEpochMs: 86_400_000, dayKey: '2026-06-02',
    });
    banking = fixedOrig.nextBanking;

    const floatOrig = originateLoan({
      banking, moneyUsd: fixedOrig.nextMoneyUsd, ledger: fixedOrig.nextLedger, bankId: 'town_bank', productType: 'standard_business',
      principalUsd: 2000, rateType: 'floating', termMonths: 12, annualInterestRate: 0.1,
      bankSpreadBps: 350, borrowerRiskPremiumBps: 100, currentDay: 1, simEpochMs: 86_400_000, dayKey: '2026-06-02',
    });
    banking = { ...floatOrig.nextBanking, marketBaseRateAnnual: 0.085 }; // +3% hike

    const tick = processDailyBankingTick({
      banking, moneyUsd: floatOrig.nextMoneyUsd, ledger: floatOrig.nextLedger,
      currentDay: 31, simEpochMs: 31 * 86_400_000, dayKey: '2026-07-02',
    });
    const fixedLoan = tick.nextBanking.loans.find((l) => l.rateType === 'fixed')!;
    const floatLoan = tick.nextBanking.loans.find((l) => l.rateType === 'floating')!;
    expect(fixedLoan.annualInterestRate).toBe(0.1);
    expect(floatLoan.annualInterestRate).toBeCloseTo(0.13, 4);
  });
});
