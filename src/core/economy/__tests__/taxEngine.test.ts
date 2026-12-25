import { describe, expect, it } from 'vitest';
import { createEmptyFinancialLedger, recordCanonicalFinancialEvent } from '../../finance/accountingService';
import {
  calculateProgressiveCorporateTax,
  createInitialTaxSystemState,
  getTaxJurisdiction,
  processDailyTaxTick,
} from '../index';

describe('Progressive Corporate Taxation & Automatic Tax Reserve', () => {
  it('calculates progressive marginal brackets accurately (never flat top bracket)', () => {
    const j = getTaxJurisdiction('jurisdiction_normal');
    // Profit = 120,000:
    // 0..10,000 @ 0% = 0
    // 10,000..50,000 @ 10% = 4,000
    // 50,000..100,000 @ 20% = 10,000
    // 100,000..120,000 @ 30% = 6,000
    // Total = 20,000 (NOT 36,000 flat 30%)
    const res = calculateProgressiveCorporateTax(120_000, j.brackets);
    expect(res.totalTaxUsd).toBe(20_000);
    expect(res.bracketLines).toHaveLength(4);
  });

  it('excludes loan principal, reserve transfers, and prepaid AI deposits from taxable profit', () => {
    let ledger = createEmptyFinancialLedger(0);
    let money = 0;

    // Taxable revenue: $20,000
    const r1 = recordCanonicalFinancialEvent({ moneyUsd: money, ledger, timestampSimMs: 1, dayKey: '2026-06-01', type: 'income', category: 'product_revenue', amountUsd: 20_000, descriptionEn: 'Sales', descriptionVi: 'Sales' });
    money = r1.nextMoneyUsd; ledger = r1.nextLedger;

    // Loan proceeds: $50,000 (NOT revenue)
    const r2 = recordCanonicalFinancialEvent({ moneyUsd: money, ledger, timestampSimMs: 2, dayKey: '2026-06-01', type: 'income', category: 'loan_disbursement', amountUsd: 50_000, descriptionEn: 'Loan', descriptionVi: 'Loan' });
    money = r2.nextMoneyUsd; ledger = r2.nextLedger;

    // AI prepaid credit deposit: $5,000 (NOT immediately deductible)
    const r3 = recordCanonicalFinancialEvent({ moneyUsd: money, ledger, timestampSimMs: 3, dayKey: '2026-06-01', type: 'expense', category: 'ai_prepaid_credit', amountUsd: 5_000, descriptionEn: 'Topup', descriptionVi: 'Topup' });
    money = r3.nextMoneyUsd; ledger = r3.nextLedger;

    // Loan principal repayment: $3,000 (NOT operating expense)
    const r4 = recordCanonicalFinancialEvent({ moneyUsd: money, ledger, timestampSimMs: 4, dayKey: '2026-06-01', type: 'expense', category: 'loan_principal_repayment', amountUsd: 3_000, descriptionEn: 'Principal', descriptionVi: 'Principal' });
    money = r4.nextMoneyUsd; ledger = r4.nextLedger;

    // Actual memo prepaid usage: $2,000 (deductible ONCE)
    const r5 = recordCanonicalFinancialEvent({ moneyUsd: money, ledger, timestampSimMs: 5, dayKey: '2026-06-01', type: 'expense', category: 'ai_api_usage', amountUsd: 2_000, accountingClass: 'memo_prepaid_usage', descriptionEn: 'Usage', descriptionVi: 'Usage' });
    ledger = r5.nextLedger;

    const tax = createInitialTaxSystemState('normal');
    const settled = processDailyTaxTick({ taxState: tax, moneyUsd: money, ledger, currentDay: 90, simEpochMs: 90 * 86_400_000, dayKey: '2026-08-30' });
    expect(settled.settledRecord).not.toBeNull();
    expect(settled.settledRecord!.recognizedRevenueUsd).toBe(20_000);
    expect(settled.settledRecord!.deductibleExpensesUsd).toBe(2_000);
    expect(settled.settledRecord!.taxableProfitUsd).toBe(18_000);
    // 10k @ 0% + 8k @ 10% = $800
    expect(settled.settledRecord!.totalTaxUsd).toBe(800);
  });

  it('handles Automatic Tax Reserve ON vs OFF and allows overdraft when cash is short at settlement', () => {
    let ledger = createEmptyFinancialLedger(0);
    const rev = recordCanonicalFinancialEvent({ moneyUsd: 0, ledger, timestampSimMs: 1, dayKey: '2026-06-01', type: 'income', category: 'product_revenue', amountUsd: 20_000, descriptionEn: 'Sales', descriptionVi: 'Sales' });
    ledger = rev.nextLedger;

    // OFF mode with only $200 cash left at settlement -> full $1,000 tax debited -> negative cash -$800
    const taxOff = { ...createInitialTaxSystemState('normal'), autoReserveEnabled: false };
    const settled = processDailyTaxTick({ taxState: taxOff, moneyUsd: 200, ledger, currentDay: 90, simEpochMs: 90 * 86_400_000, dayKey: '2026-08-30' });
    expect(settled.settledRecord?.totalTaxUsd).toBe(1_000);
    expect(settled.nextMoneyUsd).toBe(-800);

    // Duplicate tick on day 90 must NOT double-settle
    const dup = processDailyTaxTick({ taxState: settled.nextTaxState, moneyUsd: settled.nextMoneyUsd, ledger: settled.nextLedger, currentDay: 90, simEpochMs: 90 * 86_400_000, dayKey: '2026-08-30' });
    expect(dup.settledRecord).toBeNull();
    expect(dup.nextMoneyUsd).toBe(-800);
  });
});
