import jurisdictionsData from '../../../game-data/taxation/jurisdictions.json';
import { recordCanonicalFinancialEvent, roundUsd } from '../finance/accountingService';
import type { FinancialLedgerState, FinancialTransaction } from '../../types/game';
import { getDifficultyProfile } from './difficulty';
import type {
  DifficultyId,
  TaxBracket,
  TaxBracketLine,
  TaxJurisdictionConfig,
  TaxPeriodRecord,
  TaxSystemState,
} from './types';

export const TAX_JURISDICTIONS: Record<string, TaxJurisdictionConfig> = Object.fromEntries(
  (jurisdictionsData.jurisdictions as TaxJurisdictionConfig[]).map((j) => [j.id, j])
);

const PERIOD_DAYS: Record<TaxJurisdictionConfig['periodType'], number> = {
  monthly: 30,
  quarterly: 90,
  annual: 360,
};

export function getTaxJurisdiction(jurisdictionId: string): TaxJurisdictionConfig {
  return TAX_JURISDICTIONS[jurisdictionId] ?? TAX_JURISDICTIONS['jurisdiction_normal'];
}

export function createInitialTaxSystemState(difficulty: DifficultyId): TaxSystemState {
  const profile = getDifficultyProfile(difficulty);
  const jurisdiction = getTaxJurisdiction(profile.taxJurisdictionId);
  const periodDays = PERIOD_DAYS[jurisdiction.periodType];
  return {
    jurisdictionId: jurisdiction.id,
    autoReserveEnabled: true,
    taxReserveUsd: 0,
    accruedTaxableRevenueUsd: 0,
    accruedDeductibleExpensesUsd: 0,
    lossCarryforwardUsd: 0,
    estimatedTaxLiabilityUsd: 0,
    outstandingTaxPayableUsd: 0,
    accruedPenaltiesUsd: 0,
    currentPeriodIndex: 0,
    nextSettlementDay: periodDays,
    lastSettledPeriodIndex: -1,
    processedLedgerTxIds: [],
    history: [],
  };
}

/**
 * Progressive marginal bracket calculation.
 * NEVER applies the highest bracket rate to the entire taxable profit.
 */
export function calculateProgressiveCorporateTax(
  taxableProfitUsd: number,
  brackets: readonly TaxBracket[]
): { totalTaxUsd: number; bracketLines: TaxBracketLine[] } {
  const profit = Math.max(0, roundUsd(taxableProfitUsd));
  if (profit <= 0) {
    return { totalTaxUsd: 0, bracketLines: [] };
  }

  let prevCap = 0;
  let totalCents = 0;
  const bracketLines: TaxBracketLine[] = [];

  for (const br of brackets) {
    if (profit <= prevCap) break;
    const upper = br.upToUsd === null ? profit : Math.min(profit, br.upToUsd);
    const bandAmount = roundUsd(Math.max(0, upper - prevCap));
    if (bandAmount > 0) {
      const bandTaxCents = Math.round(bandAmount * br.rate * 100);
      totalCents += bandTaxCents;
      bracketLines.push({
        fromUsd: prevCap,
        toUsd: br.upToUsd,
        taxableAmountUsd: bandAmount,
        rate: br.rate,
        taxUsd: bandTaxCents / 100,
      });
    }
    if (br.upToUsd === null) break;
    prevCap = br.upToUsd;
  }

  return {
    totalTaxUsd: totalCents / 100,
    bracketLines,
  };
}

const TAXABLE_REVENUE_CATEGORIES = new Set([
  'product_revenue',
  'subscription_cash',
  'work_income',
]);

/**
 * Explicitly EXCLUDES:
 * - `loan_disbursement` (liability, NOT revenue)
 * - `loan_principal_repayment` (debt reduction, NOT operating expense)
 * - `tax_reserve_transfer` (internal cash allocation, NOT business expense)
 * - `ai_prepaid_credit` (prepaid deposit; actual consumption is deducted once via `ai_api_usage` / `memo_prepaid_usage`)
 * - `corporate_tax` (income tax is NOT self-deductible)
 */
export function classifyTransactionForTax(
  tx: FinancialTransaction,
  jurisdiction: TaxJurisdictionConfig
): 'revenue' | 'deductible_expense' | 'ignore' {
  if (tx.status === 'reversed') return 'ignore';
  const cls = tx.accountingClass ?? 'actual';
  if (cls === 'forecast') return 'ignore';

  // Memo prepaid AI usage counts ONCE as a deductible expense (never wallet cash!)
  if (cls === 'memo_prepaid_usage') {
    return tx.category === 'ai_api_usage' ? 'deductible_expense' : 'ignore';
  }

  if (
    tx.category === 'loan_disbursement' ||
    tx.category === 'loan_principal_repayment' ||
    tx.category === 'tax_reserve_transfer' ||
    tx.category === 'ai_prepaid_credit' ||
    tx.category === 'corporate_tax'
  ) {
    return 'ignore';
  }

  if (tx.type === 'income' && TAXABLE_REVENUE_CATEGORIES.has(tx.category)) {
    return 'revenue';
  }

  if (tx.type === 'expense') {
    if (tx.category === 'loan_interest' && !jurisdiction.interestDeductible) {
      return 'ignore';
    }
    if (jurisdiction.deductibleCategories.includes(tx.category)) {
      return 'deductible_expense';
    }
  }

  return 'ignore';
}

export function accrueTaxFromLedger(
  taxState: TaxSystemState,
  ledger: FinancialLedgerState | undefined
): TaxSystemState {
  if (!ledger?.transactions?.length) return taxState;
  const jurisdiction = getTaxJurisdiction(taxState.jurisdictionId);
  const seen = new Set(taxState.processedLedgerTxIds);
  let revenue = taxState.accruedTaxableRevenueUsd;
  let expenses = taxState.accruedDeductibleExpensesUsd;
  let changed = false;

  for (const tx of ledger.transactions) {
    if (seen.has(tx.id)) continue;
    seen.add(tx.id);
    changed = true;
    const role = classifyTransactionForTax(tx, jurisdiction);
    if (role === 'revenue') {
      revenue = roundUsd(revenue + tx.amountUsd);
    } else if (role === 'deductible_expense') {
      expenses = roundUsd(expenses + tx.amountUsd);
    }
  }

  if (!changed) return taxState;

  const netBeforeLoss = roundUsd(revenue - expenses);
  const usableLoss = jurisdiction.lossCarryforwardEnabled
    ? Math.min(Math.max(0, netBeforeLoss), taxState.lossCarryforwardUsd)
    : 0;
  const taxableProfit = Math.max(0, roundUsd(netBeforeLoss - usableLoss));
  const est = calculateProgressiveCorporateTax(taxableProfit, jurisdiction.brackets);

  return {
    ...taxState,
    accruedTaxableRevenueUsd: revenue,
    accruedDeductibleExpensesUsd: expenses,
    estimatedTaxLiabilityUsd: roundUsd(est.totalTaxUsd + jurisdiction.complianceFeePerPeriodUsd),
    processedLedgerTxIds: Array.from(seen).slice(-3000),
  };
}

/**
 * Synchronizes Automatic Tax Reserve when ON.
 * Reserve transfers are internal cash allocations (`tax_reserve_transfer`), NOT business expenses.
 */
export function syncAutomaticTaxReserve(params: {
  taxState: TaxSystemState;
  moneyUsd: number;
  ledger: FinancialLedgerState | undefined;
  simEpochMs: number;
  dayKey: string;
}): {
  nextTaxState: TaxSystemState;
  nextMoneyUsd: number;
  nextLedger: FinancialLedgerState | undefined;
} {
  if (!params.taxState.autoReserveEnabled) {
    return {
      nextTaxState: params.taxState,
      nextMoneyUsd: params.moneyUsd,
      nextLedger: params.ledger,
    };
  }

  const target = roundUsd(Math.max(0, params.taxState.estimatedTaxLiabilityUsd));
  const current = roundUsd(Math.max(0, params.taxState.taxReserveUsd));
  const diff = roundUsd(target - current);

  if (Math.abs(diff) < 0.01) {
    return {
      nextTaxState: params.taxState,
      nextMoneyUsd: params.moneyUsd,
      nextLedger: params.ledger,
    };
  }

  if (diff > 0) {
    // Move operating cash -> restricted tax reserve (only up to available positive cash)
    const move = roundUsd(Math.min(diff, Math.max(0, params.moneyUsd)));
    if (move < 0.01) {
      return {
        nextTaxState: params.taxState,
        nextMoneyUsd: params.moneyUsd,
        nextLedger: params.ledger,
      };
    }
    const res = recordCanonicalFinancialEvent({
      moneyUsd: params.moneyUsd,
      ledger: params.ledger,
      timestampSimMs: params.simEpochMs,
      dayKey: params.dayKey,
      type: 'expense',
      category: 'tax_reserve_transfer',
      amountUsd: move,
      descriptionEn: `Allocated ${move.toFixed(2)} to automatic tax reserve`,
      descriptionVi: `Trích lập ${move.toFixed(2)} vào quỹ dự phòng thuế`,
      source: 'system_billing',
      accountingClass: 'actual',
    });
    return {
      nextTaxState: {
        ...params.taxState,
        taxReserveUsd: roundUsd(current + move),
      },
      nextMoneyUsd: res.nextMoneyUsd,
      nextLedger: res.nextLedger,
    };
  } else {
    // Release excess reserve back to operating cash
    const release = roundUsd(Math.abs(diff));
    const res = recordCanonicalFinancialEvent({
      moneyUsd: params.moneyUsd,
      ledger: params.ledger,
      timestampSimMs: params.simEpochMs,
      dayKey: params.dayKey,
      type: 'income',
      category: 'tax_reserve_transfer',
      amountUsd: release,
      descriptionEn: `Released excess ${release.toFixed(2)} from tax reserve`,
      descriptionVi: `Hoàn trả ${release.toFixed(2)} dư từ quỹ dự phòng thuế`,
      source: 'system_billing',
      accountingClass: 'actual',
    });
    return {
      nextTaxState: {
        ...params.taxState,
        taxReserveUsd: roundUsd(Math.max(0, current - release)),
      },
      nextMoneyUsd: res.nextMoneyUsd,
      nextLedger: res.nextLedger,
    };
  }
}

/**
 * Settles a tax period when `currentDay >= taxState.nextSettlementDay`.
 * Strict idempotency prevents duplicate settlement for the same `periodIndex`.
 * Never forgives or clamps tax owed — shortfalls debit operating cash via `allowOverdraft: true`.
 */
export function processDailyTaxTick(params: {
  taxState: TaxSystemState;
  moneyUsd: number;
  ledger: FinancialLedgerState | undefined;
  currentDay: number;
  simEpochMs: number;
  dayKey: string;
}): {
  nextTaxState: TaxSystemState;
  nextMoneyUsd: number;
  nextLedger: FinancialLedgerState | undefined;
  settledRecord: TaxPeriodRecord | null;
} {
  let state = accrueTaxFromLedger(params.taxState, params.ledger);
  let money = params.moneyUsd;
  let ledger = params.ledger;

  // Keep reserve synchronized before checking settlement
  const synced = syncAutomaticTaxReserve({
    taxState: state,
    moneyUsd: money,
    ledger,
    simEpochMs: params.simEpochMs,
    dayKey: params.dayKey,
  });
  state = synced.nextTaxState;
  money = synced.nextMoneyUsd;
  ledger = synced.nextLedger;

  if (params.currentDay < state.nextSettlementDay) {
    return {
      nextTaxState: state,
      nextMoneyUsd: money,
      nextLedger: ledger,
      settledRecord: null,
    };
  }

  if (state.lastSettledPeriodIndex >= state.currentPeriodIndex) {
    return {
      nextTaxState: state,
      nextMoneyUsd: money,
      nextLedger: ledger,
      settledRecord: null,
    };
  }

  const jurisdiction = getTaxJurisdiction(state.jurisdictionId);
  const periodDays = PERIOD_DAYS[jurisdiction.periodType];
  const rev = roundUsd(state.accruedTaxableRevenueUsd);
  const exp = roundUsd(state.accruedDeductibleExpensesUsd);
  const rawNet = roundUsd(rev - exp);

  let lossApplied = 0;
  let nextLossCarryforward = state.lossCarryforwardUsd;
  let taxableProfit = 0;

  if (rawNet < 0) {
    if (jurisdiction.lossCarryforwardEnabled) {
      nextLossCarryforward = roundUsd(nextLossCarryforward + Math.abs(rawNet));
    }
    taxableProfit = 0;
  } else {
    if (jurisdiction.lossCarryforwardEnabled && nextLossCarryforward > 0) {
      lossApplied = roundUsd(Math.min(rawNet, nextLossCarryforward));
      nextLossCarryforward = roundUsd(nextLossCarryforward - lossApplied);
    }
    taxableProfit = roundUsd(rawNet - lossApplied);
  }

  const calc = calculateProgressiveCorporateTax(taxableProfit, jurisdiction.brackets);
  const complianceFee = jurisdiction.complianceFeePerPeriodUsd;
  const totalDue = roundUsd(calc.totalTaxUsd + complianceFee);

  // Use restricted reserve first
  const reserveUsed = roundUsd(Math.min(state.taxReserveUsd, totalDue));
  const excessReserve = roundUsd(Math.max(0, state.taxReserveUsd - reserveUsed));
  const cashShortfall = roundUsd(Math.max(0, totalDue - reserveUsed));

  // Refund excess reserve to operating cash if any
  if (excessReserve >= 0.01) {
    const refundRes = recordCanonicalFinancialEvent({
      moneyUsd: money,
      ledger,
      timestampSimMs: params.simEpochMs,
      dayKey: params.dayKey,
      type: 'income',
      category: 'tax_reserve_transfer',
      amountUsd: excessReserve,
      eventKey: `tax_refund_excess_p${state.currentPeriodIndex}`,
      descriptionEn: `Excess tax reserve refunded (Period #${state.currentPeriodIndex + 1})`,
      descriptionVi: `Hoàn trả quỹ dự phòng thuế dư (Kỳ #${state.currentPeriodIndex + 1})`,
      source: 'system_billing',
      accountingClass: 'actual',
    });
    money = refundRes.nextMoneyUsd;
    ledger = refundRes.nextLedger;
  }

  // Debit full remaining tax obligation from operating cash (allows negative balance -> financial distress)
  if (cashShortfall >= 0.01) {
    const payRes = recordCanonicalFinancialEvent({
      moneyUsd: money,
      ledger,
      timestampSimMs: params.simEpochMs,
      dayKey: params.dayKey,
      type: 'expense',
      category: 'corporate_tax',
      amountUsd: cashShortfall,
      eventKey: `corporate_tax_settle_p${state.currentPeriodIndex}`,
      descriptionEn: `Corporate income tax settlement (Period #${state.currentPeriodIndex + 1})`,
      descriptionVi: `Quyết toán thuế thu nhập doanh nghiệp (Kỳ #${state.currentPeriodIndex + 1})`,
      source: 'system_billing',
      accountingClass: 'actual',
      allowOverdraft: true,
    });
    money = payRes.nextMoneyUsd;
    ledger = payRes.nextLedger;
  }

  const record: TaxPeriodRecord = {
    periodIndex: state.currentPeriodIndex,
    startDay: state.currentPeriodIndex * periodDays,
    endDay: params.currentDay,
    recognizedRevenueUsd: rev,
    deductibleExpensesUsd: exp,
    lossCarryforwardAppliedUsd: lossApplied,
    taxableProfitUsd: taxableProfit,
    bracketLines: calc.bracketLines,
    totalTaxUsd: calc.totalTaxUsd,
    complianceFeeUsd: complianceFee,
    reservedUsedUsd: reserveUsed,
    cashPaidUsd: cashShortfall,
    outstandingUsd: 0,
    penaltiesUsd: 0,
    settledAtDay: params.currentDay,
  };

  return {
    nextTaxState: {
      ...state,
      taxReserveUsd: 0,
      accruedTaxableRevenueUsd: 0,
      accruedDeductibleExpensesUsd: 0,
      lossCarryforwardUsd: nextLossCarryforward,
      estimatedTaxLiabilityUsd: 0,
      currentPeriodIndex: state.currentPeriodIndex + 1,
      nextSettlementDay: state.nextSettlementDay + periodDays,
      lastSettledPeriodIndex: state.currentPeriodIndex,
      history: [record, ...state.history].slice(0, 40),
    },
    nextMoneyUsd: money,
    nextLedger: ledger,
    settledRecord: record,
  };
}
