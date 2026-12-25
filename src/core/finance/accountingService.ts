import { isVietnameseLocale } from '../../i18n/locales';
import type {
  FinancialAccountingClass,
  FinancialLedgerState,
  FinancialTransaction,
  FinancialTransactionCategory,
  FinancialTransactionSource,
} from '../../types/game';
import type { Locale } from '../../i18n/types';

export const MAX_LEDGER_TRANSACTIONS = 1200;
export const MAX_PROCESSED_EVENT_KEYS = 3000;

export function roundUsd(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function roundMemoUsd(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10_000) / 10_000;
}

export function createEmptyFinancialLedger(openingCashUsd = 0): FinancialLedgerState {
  return {
    transactions: [],
    dailySummaries: [],
    processedEventKeys: [],
    openingCashUsd: roundUsd(openingCashUsd),
  };
}

/**
 * Safely normalizes a financial ledger from a saved state without deleting or fabricating
 * historical transactions. Builds the idempotency registry from existing eventKeys.
 */
export function normalizeFinancialLedger(
  raw: FinancialLedgerState | undefined | null,
  currentMoneyUsd: number
): FinancialLedgerState {
  if (!raw || typeof raw !== 'object') {
    return createEmptyFinancialLedger(currentMoneyUsd);
  }
  const rawTx = Array.isArray(raw.transactions) ? raw.transactions : [];
  const seenIds = new Set<string>();
  const keySet = new Set<string>(
    Array.isArray(raw.processedEventKeys)
      ? raw.processedEventKeys.filter((k): k is string => typeof k === 'string' && k.length > 0)
      : []
  );

  const transactions: FinancialTransaction[] = [];
  for (let i = 0; i < rawTx.length; i++) {
    const item = rawTx[i];
    if (!item || typeof item !== 'object') continue;
    let id =
      typeof item.id === 'string' && item.id.length > 0
        ? item.id
        : `tx_legacy_${item.timestampSimMs ?? 0}_${i}`;
    let suffix = 1;
    while (seenIds.has(id)) {
      id = `${item.id}_${suffix++}`;
    }
    seenIds.add(id);
    if (typeof item.eventKey === 'string' && item.eventKey.length > 0) {
      keySet.add(item.eventKey);
    }
    transactions.push({
      ...item,
      id,
      amountUsd: Number.isFinite(item.amountUsd) ? item.amountUsd : 0,
      accountingClass: item.accountingClass ?? 'actual',
      status: item.status ?? 'completed',
    });
  }

  return {
    transactions: transactions.slice(0, MAX_LEDGER_TRANSACTIONS),
    dailySummaries: Array.isArray(raw.dailySummaries) ? raw.dailySummaries : [],
    processedEventKeys: Array.from(keySet).slice(-MAX_PROCESSED_EVENT_KEYS),
    openingCashUsd:
      typeof raw.openingCashUsd === 'number' && Number.isFinite(raw.openingCashUsd)
        ? roundUsd(raw.openingCashUsd)
        : undefined,
  };
}

export interface CanonicalFinancialEventInput {
  moneyUsd: number;
  ledger: FinancialLedgerState | undefined;
  timestampSimMs: number;
  dayKey: string;
  type: 'income' | 'expense';
  category: FinancialTransactionCategory;
  amountUsd: number;
  descriptionEn: string;
  descriptionVi: string;
  eventKey?: string;
  productId?: string;
  campaignId?: string;
  agentId?: string;
  operationsTaskId?: string;
  accountId?: string;
  projectId?: string;
  source?: FinancialTransactionSource;
  accountingClass?: FinancialAccountingClass;
  /** If false (default for voluntary spend), blocks when cash after spend would drop below reserveCashUsd. */
  allowOverdraft?: boolean;
  /** Optional minimum cash reserve floor that automated spending cannot breach. */
  reserveCashUsd?: number;
}

export interface CanonicalFinancialEventResult {
  ok: boolean;
  applied: boolean;
  duplicate: boolean;
  nextMoneyUsd: number;
  nextLedger: FinancialLedgerState;
  transaction: FinancialTransaction | null;
  error?: 'insufficient_funds' | 'invalid_amount';
  shortfallUsd?: number;
}

/**
 * Single canonical accounting entry point for ALL wallet + ledger movements across the game:
 * - Manual & Automated Marketing Campaigns
 * - AI Provider Monthly Subscriptions, PAYG API charges, and Prepaid Top-ups / Usage Memos
 * - Product Revenue (Cash Collected), Work Income, Hosting/Infra, Living Bills, Upgrades, Office Build
 *
 * Guarantees:
 * 1. Idempotency: duplicate eventKeys never double-charge or double-credit.
 * 2. Atomic sync: wallet balance and ledger transaction are always updated together.
 * 3. Prepaid usage memos (`accountingClass: 'memo_prepaid_usage'`) NEVER deduct wallet cash
 *    (preventing double-charging when prepaid credits were already purchased).
 * 4. Insufficient funds protection prevents involuntary negative balances on voluntary/automated spend.
 */
export function recordCanonicalFinancialEvent(
  input: CanonicalFinancialEventInput
): CanonicalFinancialEventResult {
  const baseMoney = roundUsd(input.moneyUsd);
  const ledger = normalizeFinancialLedger(input.ledger, baseMoney);
  const accountingClass: FinancialAccountingClass = input.accountingClass ?? 'actual';
  const rawAmount = Number(input.amountUsd);

  if (!Number.isFinite(rawAmount) || rawAmount < 0) {
    return {
      ok: false,
      applied: false,
      duplicate: false,
      nextMoneyUsd: baseMoney,
      nextLedger: ledger,
      transaction: null,
      error: 'invalid_amount',
    };
  }

  const normalizedAmount =
    accountingClass === 'memo_prepaid_usage' ? roundMemoUsd(rawAmount) : roundUsd(rawAmount);

  if (normalizedAmount <= 0) {
    return {
      ok: true,
      applied: false,
      duplicate: false,
      nextMoneyUsd: baseMoney,
      nextLedger: ledger,
      transaction: null,
    };
  }

  // Strict idempotency guard
  if (input.eventKey) {
    const existingKeys = ledger.processedEventKeys ?? [];
    const existingTx = ledger.transactions.find((t) => t.eventKey === input.eventKey) ?? null;
    if (existingTx || existingKeys.includes(input.eventKey)) {
      return {
        ok: true,
        applied: false,
        duplicate: true,
        nextMoneyUsd: baseMoney,
        nextLedger: ledger,
        transaction: existingTx,
      };
    }
  }

  let nextMoneyUsd = baseMoney;

  if (accountingClass === 'actual') {
    if (input.type === 'expense') {
      const reserveFloor = Math.max(0, roundUsd(input.reserveCashUsd ?? 0));
      const availableSpendable = roundUsd(baseMoney - reserveFloor);
      if (!input.allowOverdraft && availableSpendable + 1e-6 < normalizedAmount) {
        return {
          ok: false,
          applied: false,
          duplicate: false,
          nextMoneyUsd: baseMoney,
          nextLedger: ledger,
          transaction: null,
          error: 'insufficient_funds',
          shortfallUsd: roundUsd(normalizedAmount - Math.max(0, availableSpendable)),
        };
      }
      nextMoneyUsd = roundUsd(baseMoney - normalizedAmount);
    } else {
      nextMoneyUsd = roundUsd(baseMoney + normalizedAmount);
    }
  }

  const txId = input.eventKey
    ? `tx_${input.eventKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)}`
    : `tx_${input.timestampSimMs}_${ledger.transactions.length}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;

  // Guarantee unique ID even if same sanitized prefix exists
  let uniqueTxId = txId;
  const existingIds = new Set(ledger.transactions.map((t) => t.id));
  let collisionIdx = 1;
  while (existingIds.has(uniqueTxId)) {
    uniqueTxId = `${txId}_${collisionIdx++}`;
  }

  const transaction: FinancialTransaction = {
    id: uniqueTxId,
    timestampSimMs: input.timestampSimMs,
    dayKey: input.dayKey,
    type: input.type,
    category: input.category,
    amountUsd: normalizedAmount,
    descriptionEn: input.descriptionEn,
    descriptionVi: input.descriptionVi,
    productId: input.productId,
    eventKey: input.eventKey,
    campaignId: input.campaignId,
    agentId: input.agentId,
    operationsTaskId: input.operationsTaskId,
    accountId: input.accountId,
    projectId: input.projectId,
    source: input.source ?? 'system_billing',
    accountingClass,
    status: 'completed',
    balanceAfterUsd: nextMoneyUsd,
  };

  const nextProcessedKeys = input.eventKey
    ? [...(ledger.processedEventKeys ?? []), input.eventKey].slice(-MAX_PROCESSED_EVENT_KEYS)
    : ledger.processedEventKeys ?? [];

  const nextLedger: FinancialLedgerState = {
    ...ledger,
    openingCashUsd: ledger.openingCashUsd ?? baseMoney,
    transactions: [transaction, ...ledger.transactions].slice(0, MAX_LEDGER_TRANSACTIONS),
    processedEventKeys: nextProcessedKeys,
  };

  return {
    ok: true,
    applied: true,
    duplicate: false,
    nextMoneyUsd,
    nextLedger,
    transaction,
  };
}

export function isMarketingCategory(category: FinancialTransactionCategory): boolean {
  return (
    category === 'marketing' ||
    category === 'marketing_ads' ||
    category === 'marketing_campaign'
  );
}

export function isAiCostCategory(category: FinancialTransactionCategory): boolean {
  return (
    category === 'ai_subscription' ||
    category === 'ai_api_usage' ||
    category === 'ai_prepaid_credit'
  );
}

export interface FinancialReconciliationReport {
  openingCashUsd: number;
  totalCashInUsd: number;
  totalCashOutUsd: number;
  netCashFlowUsd: number;
  expectedClosingCashUsd: number;
  actualClosingCashUsd: number;
  discrepancyUsd: number;
  isReconciled: boolean;
  manualMarketingUsd: number;
  automatedMarketingUsd: number;
  aiCashCostUsd: number;
  aiMemoPrepaidUsageUsd: number;
  byCategory: Record<string, { incomeUsd: number; expenseUsd: number; memoUsd: number }>;
}

/**
 * Reconciles a set of financial transactions against an opening and closing cash balance.
 * Strictly ignores `memo_prepaid_usage` and `forecast` entries when summing actual cash movements.
 */
export function reconcileFinancialTransactions(params: {
  openingCashUsd: number;
  actualClosingCashUsd: number;
  transactions: FinancialTransaction[];
}): FinancialReconciliationReport {
  let totalCashIn = 0;
  let totalCashOut = 0;
  let manualMarketing = 0;
  let automatedMarketing = 0;
  let aiCashCost = 0;
  let aiMemoPrepaid = 0;
  const byCategory: Record<string, { incomeUsd: number; expenseUsd: number; memoUsd: number }> = {};

  for (const tx of params.transactions) {
    if (tx.status === 'reversed') continue;
    const cls = tx.accountingClass ?? 'actual';
    if (!byCategory[tx.category]) {
      byCategory[tx.category] = { incomeUsd: 0, expenseUsd: 0, memoUsd: 0 };
    }

    if (cls === 'memo_prepaid_usage') {
      aiMemoPrepaid += tx.amountUsd;
      byCategory[tx.category].memoUsd = roundMemoUsd(byCategory[tx.category].memoUsd + tx.amountUsd);
      continue;
    }
    if (cls === 'forecast') continue;

    if (tx.type === 'income') {
      totalCashIn += tx.amountUsd;
      byCategory[tx.category].incomeUsd = roundUsd(byCategory[tx.category].incomeUsd + tx.amountUsd);
    } else {
      totalCashOut += tx.amountUsd;
      byCategory[tx.category].expenseUsd = roundUsd(
        byCategory[tx.category].expenseUsd + tx.amountUsd
      );
      if (isMarketingCategory(tx.category)) {
        if (tx.source === 'agent_auto' || Boolean(tx.operationsTaskId)) {
          automatedMarketing += tx.amountUsd;
        } else {
          manualMarketing += tx.amountUsd;
        }
      }
      if (isAiCostCategory(tx.category)) {
        aiCashCost += tx.amountUsd;
      }
    }
  }

  const opening = roundUsd(params.openingCashUsd);
  const cashIn = roundUsd(totalCashIn);
  const cashOut = roundUsd(totalCashOut);
  const netCashFlow = roundUsd(cashIn - cashOut);
  const expectedClosing = roundUsd(opening + netCashFlow);
  const actualClosing = roundUsd(params.actualClosingCashUsd);
  const discrepancy = roundUsd(actualClosing - expectedClosing);

  return {
    openingCashUsd: opening,
    totalCashInUsd: cashIn,
    totalCashOutUsd: cashOut,
    netCashFlowUsd: netCashFlow,
    expectedClosingCashUsd: expectedClosing,
    actualClosingCashUsd: actualClosing,
    discrepancyUsd: discrepancy,
    isReconciled: Math.abs(discrepancy) <= 0.01,
    manualMarketingUsd: roundUsd(manualMarketing),
    automatedMarketingUsd: roundUsd(automatedMarketing),
    aiCashCostUsd: roundUsd(aiCashCost),
    aiMemoPrepaidUsageUsd: roundMemoUsd(aiMemoPrepaid),
    byCategory,
  };
}

export interface DayLedgerTotals {
  dayKey: string;
  totalIncomeUsd: number;
  totalExpenseUsd: number;
  manualMarketingSpentUsd: number;
  automatedMarketingSpentUsd: number;
  aiOperatingCostUsd: number;
  aiMemoPrepaidUsageUsd: number;
  transactionsCount: number;
}

/**
 * Aggregates all canonical transactions belonging to a given `dayKey`.
 */
export function summarizeDayTransactions(
  ledger: FinancialLedgerState | undefined,
  dayKey: string
): DayLedgerTotals {
  const txs = (ledger?.transactions ?? []).filter(
    (tx) => tx.dayKey === dayKey && tx.status !== 'reversed'
  );
  let totalIncome = 0;
  let totalExpense = 0;
  let manualMkt = 0;
  let autoMkt = 0;
  let aiCash = 0;
  let aiMemo = 0;

  for (const tx of txs) {
    const cls = tx.accountingClass ?? 'actual';
    if (cls === 'memo_prepaid_usage') {
      aiMemo += tx.amountUsd;
      continue;
    }
    if (cls === 'forecast') continue;
    if (tx.type === 'income') {
      totalIncome += tx.amountUsd;
    } else {
      totalExpense += tx.amountUsd;
      if (isMarketingCategory(tx.category)) {
        if (tx.source === 'agent_auto' || Boolean(tx.operationsTaskId)) {
          autoMkt += tx.amountUsd;
        } else {
          manualMkt += tx.amountUsd;
        }
      }
      if (isAiCostCategory(tx.category)) {
        aiCash += tx.amountUsd;
      }
    }
  }

  return {
    dayKey,
    totalIncomeUsd: roundUsd(totalIncome),
    totalExpenseUsd: roundUsd(totalExpense),
    manualMarketingSpentUsd: roundUsd(manualMkt),
    automatedMarketingSpentUsd: roundUsd(autoMkt),
    aiOperatingCostUsd: roundUsd(aiCash),
    aiMemoPrepaidUsageUsd: roundMemoUsd(aiMemo),
    transactionsCount: txs.length,
  };
}

export function formatFinancialCategoryLabel(
  category: FinancialTransactionCategory,
  locale: Locale
): string {
  const vi = isVietnameseLocale(locale);
  switch (category) {
    case 'product_revenue':
      return vi ? 'Doanh thu sản phẩm' : 'Product Revenue';
    case 'subscription_cash':
      return vi ? 'Tiền thu gói đăng ký' : 'Subscription Cash';
    case 'work_income':
      return vi ? 'Thu nhập công việc' : 'Work Income';
    case 'hosting_infra':
      return vi ? 'Hạ tầng & Máy chủ' : 'Hosting & Infrastructure';
    case 'marketing':
      return vi ? 'Tiếp thị (Marketing)' : 'Marketing';
    case 'marketing_ads':
      return vi ? 'Quảng cáo & Phân phối' : 'Marketing & Ads';
    case 'marketing_campaign':
      return vi ? 'Chiến dịch Marketing' : 'Marketing Campaign';
    case 'ai_subscription':
      return vi ? 'Gói đăng ký AI' : 'AI Subscription';
    case 'ai_api_usage':
      return vi ? 'Sử dụng API AI' : 'AI API Usage';
    case 'ai_prepaid_credit':
      return vi ? 'Nạp tín dụng API trả trước' : 'API Prepaid Top-up';
    case 'product_development':
      return vi ? 'Phát triển sản phẩm' : 'Product Development';
    case 'living_expenses':
      return vi ? 'Sinh hoạt & Thuê nhà' : 'Living Expenses';
    case 'office_build':
      return vi ? 'Xây dựng văn phòng' : 'Office Build';
    case 'upgrade_purchase':
      return vi ? 'Nâng cấp Studio' : 'Studio Upgrade';
    case 'operational':
      return vi ? 'Chi phí vận hành' : 'Operations';
    case 'refund':
      return vi ? 'Hoàn tiền' : 'Refund';
    case 'market_research':
      return vi ? 'Nghiên cứu thị trường' : 'Market Research';
    case 'market_development':
      return vi ? 'Phát triển thị trường' : 'Market Development';
    case 'corporate_tax':
      return vi ? 'Thuế thu nhập doanh nghiệp' : 'Corporate Tax';
    case 'tax_reserve_transfer':
      return vi ? 'Quỹ dự phòng thuế (nội bộ)' : 'Tax Reserve Transfer';
    case 'loan_disbursement':
      return vi ? 'Giải ngân khoản vay' : 'Loan Disbursement';
    case 'loan_principal_repayment':
      return vi ? 'Trả gốc khoản vay' : 'Loan Principal Repayment';
    case 'loan_interest':
      return vi ? 'Lãi vay ngân hàng' : 'Loan Interest';
    case 'loan_late_fee':
      return vi ? 'Phí trả chậm khoản vay' : 'Loan Late Fee';
    default:
      return vi ? 'Giao dịch khác' : 'Other';
  }
}

export function formatTransactionSourceLabel(
  source: FinancialTransactionSource | undefined,
  locale: Locale
): string {
  const vi = isVietnameseLocale(locale);
  if (source === 'agent_auto') return vi ? 'Agent tự động' : 'Automated Agent';
  if (source === 'manual') return vi ? 'Thủ công' : 'Manual';
  return vi ? 'Hệ thống' : 'System';
}
