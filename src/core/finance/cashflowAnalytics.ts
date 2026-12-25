import type {
  DailyFinancialSummary,
  FinancialTransaction,
  FinancialTransactionCategory,
} from '../../types/game';
import type { Locale } from '../../i18n/types';
import { formatFinancialCategoryLabel } from './accountingService';

export type CashFlowGranularity = 'daily' | 'weekly';

export interface CashFlowPeriodPoint {
  id: string;
  label: string;
  rangeLabel: string;
  incomeUsd: number;
  expenseUsd: number;
  netUsd: number;
}

export interface FinancialBreakdownRow {
  category: FinancialTransactionCategory;
  label: string;
  amountUsd: number;
  count: number;
  sharePct: number;
}

export interface SeparatedCategoryBreakdown {
  incomeRows: FinancialBreakdownRow[];
  expenseRows: FinancialBreakdownRow[];
  totalIncomeUsd: number;
  totalExpenseUsd: number;
}

function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

function parseDayKeyUtcMs(dayKey: string): number {
  const parts = dayKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return 0;
  }
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

function formatShortDayKey(dayKey: string): string {
  const parts = dayKey.split('-');
  if (parts.length !== 3) return dayKey;
  return `${parts[1]}/${parts[2]}`;
}

/**
 * Builds real-data Income vs. Expenses series from actual ledger entries and closed daily summaries.
 * Never fabricates synthetic cash flow values.
 */
export function buildIncomeExpenseSeries(params: {
  transactions: FinancialTransaction[];
  dailySummaries: DailyFinancialSummary[];
  granularity: CashFlowGranularity;
  weekPrefix?: string;
  maxBuckets?: number;
}): CashFlowPeriodPoint[] {
  const {
    transactions,
    dailySummaries,
    granularity,
    weekPrefix = 'Wk',
    maxBuckets = 8,
  } = params;

  const byDay = new Map<
    string,
    { dayKey: string; incomeUsd: number; expenseUsd: number; hasTx: boolean }
  >();

  for (const tx of transactions) {
    if (tx.status === 'reversed') continue;
    const cls = tx.accountingClass ?? 'actual';
    if (cls !== 'actual') continue;

    const bucket = byDay.get(tx.dayKey) ?? {
      dayKey: tx.dayKey,
      incomeUsd: 0,
      expenseUsd: 0,
      hasTx: true,
    };
    if (tx.type === 'income') {
      bucket.incomeUsd += tx.amountUsd;
    } else {
      bucket.expenseUsd += tx.amountUsd;
    }
    bucket.hasTx = true;
    byDay.set(tx.dayKey, bucket);
  }

  for (const summary of dailySummaries) {
    if (!byDay.has(summary.dayKey)) {
      byDay.set(summary.dayKey, {
        dayKey: summary.dayKey,
        incomeUsd: summary.totalIncomeUsd,
        expenseUsd: summary.totalExpenseUsd,
        hasTx: false,
      });
    }
  }

  const sortedDays = Array.from(byDay.values()).sort((a, b) =>
    String(a.dayKey ?? '').localeCompare(String(b.dayKey ?? ''))
  );

  if (sortedDays.length === 0) return [];

  if (granularity === 'daily') {
    return sortedDays.slice(-maxBuckets).map((d) => {
      const incomeUsd = roundMoney(d.incomeUsd);
      const expenseUsd = roundMoney(d.expenseUsd);
      return {
        id: d.dayKey,
        label: formatShortDayKey(d.dayKey),
        rangeLabel: d.dayKey,
        incomeUsd,
        expenseUsd,
        netUsd: roundMoney(incomeUsd - expenseUsd),
      };
    });
  }

  // Group chronologically into real 7-day weeks starting from the first recorded day
  const firstDayMs = parseDayKeyUtcMs(sortedDays[0].dayKey);
  const DAY_MS = 86_400_000;
  const weekBuckets = new Map<
    number,
    {
      weekIndex: number;
      startKey: string;
      endKey: string;
      incomeUsd: number;
      expenseUsd: number;
    }
  >();

  for (const d of sortedDays) {
    const ms = parseDayKeyUtcMs(d.dayKey);
    const diffDays = firstDayMs > 0 && ms >= firstDayMs ? Math.floor((ms - firstDayMs) / DAY_MS) : 0;
    const weekIndex = Math.floor(diffDays / 7);
    const existing = weekBuckets.get(weekIndex);
    if (!existing) {
      weekBuckets.set(weekIndex, {
        weekIndex,
        startKey: d.dayKey,
        endKey: d.dayKey,
        incomeUsd: d.incomeUsd,
        expenseUsd: d.expenseUsd,
      });
    } else {
      existing.endKey = d.dayKey;
      existing.incomeUsd += d.incomeUsd;
      existing.expenseUsd += d.expenseUsd;
    }
  }

  return Array.from(weekBuckets.values())
    .sort((a, b) => a.weekIndex - b.weekIndex)
    .slice(-maxBuckets)
    .map((wk) => {
      const incomeUsd = roundMoney(wk.incomeUsd);
      const expenseUsd = roundMoney(wk.expenseUsd);
      const rangeLabel =
        wk.startKey === wk.endKey
          ? wk.startKey
          : `${formatShortDayKey(wk.startKey)}–${formatShortDayKey(wk.endKey)}`;
      return {
        id: `week_${wk.weekIndex + 1}`,
        label: `${weekPrefix} ${wk.weekIndex + 1}`,
        rangeLabel,
        incomeUsd,
        expenseUsd,
        netUsd: roundMoney(incomeUsd - expenseUsd),
      };
    });
}

/**
 * Separates actual ledger transactions into distinct Income and Expense category breakdown tables.
 */
export function buildSeparatedCategoryBreakdown(
  transactions: FinancialTransaction[],
  locale: Locale
): SeparatedCategoryBreakdown {
  const incomeMap = new Map<FinancialTransactionCategory, { amount: number; count: number }>();
  const expenseMap = new Map<FinancialTransactionCategory, { amount: number; count: number }>();

  let totalIncome = 0;
  let totalExpense = 0;

  for (const tx of transactions) {
    if (tx.status === 'reversed') continue;
    const cls = tx.accountingClass ?? 'actual';
    if (cls !== 'actual') continue;

    if (tx.type === 'income') {
      const prev = incomeMap.get(tx.category) ?? { amount: 0, count: 0 };
      prev.amount += tx.amountUsd;
      prev.count += 1;
      incomeMap.set(tx.category, prev);
      totalIncome += tx.amountUsd;
    } else {
      const prev = expenseMap.get(tx.category) ?? { amount: 0, count: 0 };
      prev.amount += tx.amountUsd;
      prev.count += 1;
      expenseMap.set(tx.category, prev);
      totalExpense += tx.amountUsd;
    }
  }

  const totalIncomeUsd = roundMoney(totalIncome);
  const totalExpenseUsd = roundMoney(totalExpense);

  const incomeRows: FinancialBreakdownRow[] = Array.from(incomeMap.entries())
    .map(([category, v]) => {
      const amountUsd = roundMoney(v.amount);
      return {
        category,
        label: formatFinancialCategoryLabel(category, locale),
        amountUsd,
        count: v.count,
        sharePct: totalIncomeUsd > 0 ? Math.round((amountUsd / totalIncomeUsd) * 100) : 0,
      };
    })
    .filter((r) => r.amountUsd > 0)
    .sort((a, b) => b.amountUsd - a.amountUsd);

  const expenseRows: FinancialBreakdownRow[] = Array.from(expenseMap.entries())
    .map(([category, v]) => {
      const amountUsd = roundMoney(v.amount);
      return {
        category,
        label: formatFinancialCategoryLabel(category, locale),
        amountUsd,
        count: v.count,
        sharePct: totalExpenseUsd > 0 ? Math.round((amountUsd / totalExpenseUsd) * 100) : 0,
      };
    })
    .filter((r) => r.amountUsd > 0)
    .sort((a, b) => b.amountUsd - a.amountUsd);

  return {
    incomeRows,
    expenseRows,
    totalIncomeUsd,
    totalExpenseUsd,
  };
}
