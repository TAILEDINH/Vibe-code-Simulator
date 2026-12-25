import type { FinancialTransaction, FinancialTransactionCategory, GameState } from '../../types/game';
import {
  calculateProgressiveCorporateTax,
  classifyTransactionForTax,
  getTaxJurisdiction,
} from '../economy/taxEngine';
import type { TaxBracketLine, TaxJurisdictionConfig, TaxPeriodRecord } from '../economy/types';
import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import { isAiCostCategory, isMarketingCategory, roundUsd } from './accountingService';

export type ReportingPeriodGranularity = 'monthly' | 'quarterly' | 'annual' | 'all';

export interface ProductRevenueRow {
  productId: string;
  title: string;
  category: StudioIdeaCategory;
  recognizedRevenueUsd: number;
  directAttributableCostUsd: number;
  hasReliableCostAttribution: boolean;
  grossProfitUsd: number | null;
  marginPct: number | null;
  shareOfProductRevenuePct: number;
  shareOfCompanyRevenuePct: number;
  txCount: number;
}

export interface CategoryRevenueRow {
  category: StudioIdeaCategory;
  labelEn: string;
  labelVi: string;
  recognizedRevenueUsd: number;
  productCount: number;
  shareOfProductRevenuePct: number;
  shareOfCompanyRevenuePct: number;
}

export interface ExpenseCategoryRow {
  groupId: string;
  categoryKeys: FinancialTransactionCategory[];
  labelEn: string;
  labelVi: string;
  amountUsd: number;
  deductibleUsd: number;
  nonDeductibleUsd: number;
  sharePct: number;
  isAiCost: boolean;
  txCount: number;
}

export interface PeriodTrendPoint {
  periodKey: string;
  label: string;
  startDay: number;
  endDay: number;
  recognizedRevenueUsd: number;
  operatingExpensesUsd: number;
  operatingProfitUsd: number;
  aiSpendUsd: number;
  otherSpendUsd: number;
  taxPaidUsd: number;
}

export interface TaxWaterfallReport {
  jurisdiction: TaxJurisdictionConfig;
  periodIndex: number;
  nextSettlementDay: number;
  daysUntilSettlement: number;
  recognizedRevenueUsd: number;
  deductibleExpensesUsd: number;
  rawNetProfitUsd: number;
  lossCarryforwardOpeningUsd: number;
  lossCarryforwardAppliedUsd: number;
  lossCarryforwardEndingUsd: number;
  taxableProfitUsd: number;
  bracketLines: TaxBracketLine[];
  marginalRate: number;
  effectiveRate: number;
  corporateTaxUsd: number;
  complianceFeeUsd: number;
  totalTaxLiabilityUsd: number;
  taxReserveUsd: number;
  remainingCashDueUsd: number;
  excessReserveUsd: number;
  totalTaxPaidAllTimeUsd: number;
  autoReserveEnabled: boolean;
}

export interface TaxHistorySummaryPoint {
  periodIndex: number;
  label: string;
  startDay: number;
  endDay: number;
  settledAtDay: number;
  recognizedRevenueUsd: number;
  deductibleExpensesUsd: number;
  taxableProfitUsd: number;
  totalTaxUsd: number;
  complianceFeeUsd: number;
  reservedUsedUsd: number;
  cashPaidUsd: number;
  effectiveRatePct: number;
}

export interface FinancialReportingSnapshot {
  granularity: ReportingPeriodGranularity;
  categoryFilter: StudioIdeaCategory | 'all';
  productFilter: string | 'all';
  hasLedgerData: boolean;
  recognizedRevenueUsd: number;
  revenueGrowthPct: number | null;
  productRevenueTotalUsd: number;
  nonProductRevenueUsd: number;
  reconciliationDeltaUsd: number;
  operatingExpensesUsd: number;
  deductibleOperatingExpensesUsd: number;
  operatingProfitUsd: number;
  operatingMarginPct: number | null;
  aiSpendTotalUsd: number;
  otherOperatingSpendUsd: number;
  aiShareOfSpendPct: number;
  netCashPositionUsd: number;
  taxPaidInPeriodUsd: number;
  productRevenueRows: ProductRevenueRow[];
  categoryRevenueRows: CategoryRevenueRow[];
  expenseRows: ExpenseCategoryRow[];
  trendSeries: PeriodTrendPoint[];
  taxWaterfall: TaxWaterfallReport;
  taxHistoryPoints: TaxHistorySummaryPoint[];
}

export const STUDIO_CATEGORY_LABELS: Record<StudioIdeaCategory, { en: string; vi: string }> = {
  website: { en: 'Website', vi: 'Website' },
  mobile_app: { en: 'Mobile App', vi: 'App Di động' },
  desktop_software: { en: 'Desktop Software', vi: 'Phần mềm Desktop' },
  game: { en: 'Game', vi: 'Game' },
  automation_tool: { en: 'Automation Tool', vi: 'Tự động hóa' },
  marketing_campaign: { en: 'Marketing', vi: 'Marketing' },
  content_system: { en: 'AI Content', vi: 'Nội dung AI' },
  research_product: { en: 'Research Product', vi: 'Nghiên cứu' },
  data_analysis: { en: 'Data Analytics', vi: 'Phân tích Dữ liệu' },
  digital_product: { en: 'Digital Product', vi: 'Sản phẩm Số' },
};

const DIRECT_PRODUCT_COST_CATEGORIES = new Set<FinancialTransactionCategory>([
  'marketing',
  'marketing_ads',
  'marketing_campaign',
  'hosting_infra',
  'product_development',
  'ai_api_usage',
]);

const EXCLUDED_NON_OPERATING_CATEGORIES = new Set<FinancialTransactionCategory>([
  'loan_disbursement',
  'loan_principal_repayment',
  'tax_reserve_transfer',
  'ai_prepaid_credit',
  'corporate_tax',
]);

interface ExpenseGroupSpec {
  groupId: string;
  labelEn: string;
  labelVi: string;
  isAiCost: boolean;
  match: (cat: FinancialTransactionCategory) => boolean;
}

const EXPENSE_GROUPS: ExpenseGroupSpec[] = [
  {
    groupId: 'ai_api',
    labelEn: 'AI API Consumption',
    labelVi: 'Chi phí API AI',
    isAiCost: true,
    match: (cat) => cat === 'ai_api_usage',
  },
  {
    groupId: 'ai_subscription',
    labelEn: 'AI Subscriptions',
    labelVi: 'Gói đăng ký AI',
    isAiCost: true,
    match: (cat) => cat === 'ai_subscription',
  },
  {
    groupId: 'marketing',
    labelEn: 'Marketing & Acquisition',
    labelVi: 'Marketing & Quảng cáo',
    isAiCost: false,
    match: (cat) => isMarketingCategory(cat),
  },
  {
    groupId: 'hosting_infra',
    labelEn: 'Hosting & Infrastructure',
    labelVi: 'Hạ tầng & Máy chủ',
    isAiCost: false,
    match: (cat) => cat === 'hosting_infra',
  },
  {
    groupId: 'product_dev',
    labelEn: 'Product Development',
    labelVi: 'Phát triển sản phẩm',
    isAiCost: false,
    match: (cat) => cat === 'product_development',
  },
  {
    groupId: 'market_research',
    labelEn: 'R&D & Market Research',
    labelVi: 'Nghiên cứu thị trường',
    isAiCost: false,
    match: (cat) => cat === 'market_research' || cat === 'market_development',
  },
  {
    groupId: 'loan_interest',
    labelEn: 'Loan Interest & Fees',
    labelVi: 'Lãi vay & Phí ngân hàng',
    isAiCost: false,
    match: (cat) => cat === 'loan_interest' || cat === 'loan_late_fee',
  },
  {
    groupId: 'office_facilities',
    labelEn: 'Office & Studio Assets',
    labelVi: 'Văn phòng & Nâng cấp',
    isAiCost: false,
    match: (cat) => cat === 'office_build' || cat === 'upgrade_purchase',
  },
  {
    groupId: 'living_other',
    labelEn: 'Living & Personal Bills',
    labelVi: 'Sinh hoạt & Thuê nhà',
    isAiCost: false,
    match: (cat) => cat === 'living_expenses',
  },
  {
    groupId: 'other_operating',
    labelEn: 'Other Operations',
    labelVi: 'Chi phí vận hành khác',
    isAiCost: false,
    match: () => true,
  },
];

function parseDayKeyUtcMs(dayKey: string): number {
  const parts = String(dayKey || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 0;
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

function getBucketDays(granularity: ReportingPeriodGranularity): number {
  if (granularity === 'monthly') return 30;
  if (granularity === 'quarterly') return 90;
  if (granularity === 'annual') return 360;
  return 0;
}

function formatBucketLabel(granularity: ReportingPeriodGranularity, index: number): string {
  if (granularity === 'monthly') return `M${index + 1}`;
  if (granularity === 'quarterly') return `Q${index + 1}`;
  if (granularity === 'annual') return `Y${index + 1}`;
  return 'All';
}

function isOperatingExpenseCandidate(tx: FinancialTransaction): boolean {
  if (tx.status === 'reversed') return false;
  const cls = tx.accountingClass ?? 'actual';
  if (cls === 'forecast') return false;
  if (cls === 'memo_prepaid_usage') {
    // Count consumed prepaid AI usage once, never double-counted with `ai_prepaid_credit`.
    return tx.category === 'ai_api_usage';
  }
  if (tx.type !== 'expense') return false;
  if (EXCLUDED_NON_OPERATING_CATEGORIES.has(tx.category)) return false;
  return true;
}

function computeTaxWaterfall(params: {
  state: GameState;
  jurisdiction: TaxJurisdictionConfig;
}): TaxWaterfallReport {
  const tax = params.state.economy?.tax;
  const currentDay = params.state.calendar?.totalDaysElapsed ?? 0;

  if (!tax) {
    return {
      jurisdiction: params.jurisdiction,
      periodIndex: 0,
      nextSettlementDay: 90,
      daysUntilSettlement: 90,
      recognizedRevenueUsd: 0,
      deductibleExpensesUsd: 0,
      rawNetProfitUsd: 0,
      lossCarryforwardOpeningUsd: 0,
      lossCarryforwardAppliedUsd: 0,
      lossCarryforwardEndingUsd: 0,
      taxableProfitUsd: 0,
      bracketLines: [],
      marginalRate: 0,
      effectiveRate: 0,
      corporateTaxUsd: 0,
      complianceFeeUsd: params.jurisdiction.complianceFeePerPeriodUsd,
      totalTaxLiabilityUsd: 0,
      taxReserveUsd: 0,
      remainingCashDueUsd: 0,
      excessReserveUsd: 0,
      totalTaxPaidAllTimeUsd: 0,
      autoReserveEnabled: true,
    };
  }

  const recognizedRevenueUsd = roundUsd(tax.accruedTaxableRevenueUsd);
  const deductibleExpensesUsd = roundUsd(tax.accruedDeductibleExpensesUsd);
  const rawNetProfitUsd = roundUsd(recognizedRevenueUsd - deductibleExpensesUsd);
  const lossCarryforwardOpeningUsd = roundUsd(tax.lossCarryforwardUsd);

  let lossCarryforwardAppliedUsd = 0;
  let lossCarryforwardEndingUsd = lossCarryforwardOpeningUsd;
  let taxableProfitUsd = 0;

  if (rawNetProfitUsd < 0) {
    if (params.jurisdiction.lossCarryforwardEnabled) {
      lossCarryforwardEndingUsd = roundUsd(lossCarryforwardOpeningUsd + Math.abs(rawNetProfitUsd));
    }
    taxableProfitUsd = 0;
  } else {
    if (params.jurisdiction.lossCarryforwardEnabled && lossCarryforwardOpeningUsd > 0) {
      lossCarryforwardAppliedUsd = roundUsd(Math.min(rawNetProfitUsd, lossCarryforwardOpeningUsd));
      lossCarryforwardEndingUsd = roundUsd(lossCarryforwardOpeningUsd - lossCarryforwardAppliedUsd);
    }
    taxableProfitUsd = roundUsd(rawNetProfitUsd - lossCarryforwardAppliedUsd);
  }

  const calc = calculateProgressiveCorporateTax(taxableProfitUsd, params.jurisdiction.brackets);
  const complianceFeeUsd = params.jurisdiction.complianceFeePerPeriodUsd;
  const totalTaxLiabilityUsd = roundUsd(calc.totalTaxUsd + complianceFeeUsd);
  const taxReserveUsd = roundUsd(tax.taxReserveUsd);
  const remainingCashDueUsd = roundUsd(Math.max(0, totalTaxLiabilityUsd - taxReserveUsd));
  const excessReserveUsd = roundUsd(Math.max(0, taxReserveUsd - totalTaxLiabilityUsd));

  const lastBracket = calc.bracketLines[calc.bracketLines.length - 1];
  const marginalRate = lastBracket ? lastBracket.rate : (params.jurisdiction.brackets[0]?.rate ?? 0);
  const effectiveRate = taxableProfitUsd > 0 ? calc.totalTaxUsd / taxableProfitUsd : 0;

  const totalTaxPaidAllTimeUsd = roundUsd(
    (tax.history ?? []).reduce((sum, h) => sum + h.reservedUsedUsd + h.cashPaidUsd, 0)
  );

  return {
    jurisdiction: params.jurisdiction,
    periodIndex: tax.currentPeriodIndex,
    nextSettlementDay: tax.nextSettlementDay,
    daysUntilSettlement: Math.max(0, tax.nextSettlementDay - currentDay),
    recognizedRevenueUsd,
    deductibleExpensesUsd,
    rawNetProfitUsd,
    lossCarryforwardOpeningUsd,
    lossCarryforwardAppliedUsd,
    lossCarryforwardEndingUsd,
    taxableProfitUsd,
    bracketLines: calc.bracketLines,
    marginalRate,
    effectiveRate,
    corporateTaxUsd: calc.totalTaxUsd,
    complianceFeeUsd,
    totalTaxLiabilityUsd,
    taxReserveUsd,
    remainingCashDueUsd,
    excessReserveUsd,
    totalTaxPaidAllTimeUsd,
    autoReserveEnabled: tax.autoReserveEnabled,
  };
}

function buildTaxHistoryPoints(history: TaxPeriodRecord[]): TaxHistorySummaryPoint[] {
  return [...history]
    .sort((a, b) => a.periodIndex - b.periodIndex)
    .map((h) => ({
      periodIndex: h.periodIndex,
      label: `P${h.periodIndex + 1}`,
      startDay: h.startDay,
      endDay: h.endDay,
      settledAtDay: h.settledAtDay,
      recognizedRevenueUsd: roundUsd(h.recognizedRevenueUsd),
      deductibleExpensesUsd: roundUsd(h.deductibleExpensesUsd),
      taxableProfitUsd: roundUsd(h.taxableProfitUsd),
      totalTaxUsd: roundUsd(h.totalTaxUsd),
      complianceFeeUsd: roundUsd(h.complianceFeeUsd),
      reservedUsedUsd: roundUsd(h.reservedUsedUsd),
      cashPaidUsd: roundUsd(h.cashPaidUsd),
      effectiveRatePct:
        h.taxableProfitUsd > 0
          ? Math.round((h.totalTaxUsd / h.taxableProfitUsd) * 1000) / 10
          : 0,
    }));
}

/**
 * Pure, authoritative financial reporting snapshot derived strictly from
 * `state.financialLedger`, `state.productRegistry`, and `state.economy.tax`.
 * Never fabricates historical series or duplicates transactions.
 */
export function buildFinancialReportingSnapshot(params: {
  state: GameState;
  granularity: ReportingPeriodGranularity;
  categoryFilter?: StudioIdeaCategory | 'all';
  productFilter?: string | 'all';
}): FinancialReportingSnapshot {
  const { state, granularity, categoryFilter = 'all', productFilter = 'all' } = params;
  const tax = state.economy?.tax;
  const jurisdiction = getTaxJurisdiction(tax?.jurisdictionId ?? 'jurisdiction_normal');
  const rawTxs = (state.financialLedger?.transactions ?? []).filter(
    (t) => t.status !== 'reversed' && (t.accountingClass ?? 'actual') !== 'forecast'
  );
  const products = state.productRegistry ?? [];

  // Map both productId and sourceProjectId -> canonical ProductRecord
  const productLookup = new Map<string, (typeof products)[number]>();
  for (const p of products) {
    productLookup.set(p.productId, p);
    if (p.sourceProjectId) {
      productLookup.set(p.sourceProjectId, p);
    }
  }

  // Chronological day bounds for period bucketing
  const txDayMs = rawTxs
    .map((t) => parseDayKeyUtcMs(t.dayKey))
    .filter((ms) => ms > 0);
  const firstDayMs = txDayMs.length > 0 ? Math.min(...txDayMs) : 0;
  const DAY_MS = 86_400_000;
  const bucketSizeDays = getBucketDays(granularity);
  const currentTotalDays = Math.max(0, state.calendar?.totalDaysElapsed ?? 0);

  const resolveDayIndex = (tx: FinancialTransaction): number => {
    const ms = parseDayKeyUtcMs(tx.dayKey);
    if (firstDayMs > 0 && ms >= firstDayMs) {
      return Math.floor((ms - firstDayMs) / DAY_MS);
    }
    return 0;
  };

  // Optional window cutoff when user selects Monthly/Quarterly/Annual
  const maxTxDayIndex = rawTxs.reduce((m, tx) => Math.max(m, resolveDayIndex(tx)), 0);
  const anchorDayIndex = Math.max(maxTxDayIndex, currentTotalDays > 0 ? maxTxDayIndex : 0);
  const windowCutoffDayIndex =
    bucketSizeDays > 0 ? Math.max(0, anchorDayIndex - bucketSizeDays + 1) : 0;

  const isInSelectedWindow = (tx: FinancialTransaction): boolean => {
    if (bucketSizeDays <= 0) return true;
    return resolveDayIndex(tx) >= windowCutoffDayIndex;
  };

  // Build trend series across ALL valid ledger transactions (so charts show full period history)
  const bucketMap = new Map<
    number,
    {
      index: number;
      startDay: number;
      endDay: number;
      recognizedRevenueUsd: number;
      operatingExpensesUsd: number;
      aiSpendUsd: number;
      otherSpendUsd: number;
      taxPaidUsd: number;
    }
  >();

  const effectiveBucketDays = bucketSizeDays > 0 ? bucketSizeDays : 30;
  for (const tx of rawTxs) {
    const dayIdx = resolveDayIndex(tx);
    const bIdx = Math.floor(dayIdx / effectiveBucketDays);
    const bucket = bucketMap.get(bIdx) ?? {
      index: bIdx,
      startDay: bIdx * effectiveBucketDays,
      endDay: (bIdx + 1) * effectiveBucketDays - 1,
      recognizedRevenueUsd: 0,
      operatingExpensesUsd: 0,
      aiSpendUsd: 0,
      otherSpendUsd: 0,
      taxPaidUsd: 0,
    };

    const taxRole = classifyTransactionForTax(tx, jurisdiction);
    if (taxRole === 'revenue') {
      bucket.recognizedRevenueUsd += tx.amountUsd;
    } else if (tx.category === 'corporate_tax' && tx.type === 'expense') {
      bucket.taxPaidUsd += tx.amountUsd;
    } else if (isOperatingExpenseCandidate(tx)) {
      bucket.operatingExpensesUsd += tx.amountUsd;
      if (isAiCostCategory(tx.category)) {
        bucket.aiSpendUsd += tx.amountUsd;
      } else {
        bucket.otherSpendUsd += tx.amountUsd;
      }
    }
    bucketMap.set(bIdx, bucket);
  }

  const trendSeries: PeriodTrendPoint[] = Array.from(bucketMap.values())
    .sort((a, b) => a.index - b.index)
    .map((b) => {
      const rev = roundUsd(b.recognizedRevenueUsd);
      const exp = roundUsd(b.operatingExpensesUsd);
      return {
        periodKey: `${granularity === 'all' ? 'monthly' : granularity}_${b.index}`,
        label: formatBucketLabel(granularity === 'all' ? 'monthly' : granularity, b.index),
        startDay: b.startDay,
        endDay: b.endDay,
        recognizedRevenueUsd: rev,
        operatingExpensesUsd: exp,
        operatingProfitUsd: roundUsd(rev - exp),
        aiSpendUsd: roundUsd(b.aiSpendUsd),
        otherSpendUsd: roundUsd(b.otherSpendUsd),
        taxPaidUsd: roundUsd(b.taxPaidUsd),
      };
    });

  // Compute Revenue Growth vs previous bucket (only when >= 2 buckets exist and prev > 0)
  let revenueGrowthPct: number | null = null;
  if (trendSeries.length >= 2) {
    const curr = trendSeries[trendSeries.length - 1].recognizedRevenueUsd;
    const prev = trendSeries[trendSeries.length - 2].recognizedRevenueUsd;
    if (prev > 0) {
      revenueGrowthPct = Math.round(((curr - prev) / prev) * 1000) / 10;
    }
  }

  // Aggregate period-scoped metrics
  let companyRecognizedRevenue = 0;
  let productRevenueTotal = 0;
  let nonProductRevenue = 0;
  let operatingExpenses = 0;
  let deductibleOperatingExpenses = 0;
  let aiSpendTotal = 0;
  let otherOperatingSpend = 0;
  let taxPaidInPeriod = 0;

  const productAgg = new Map<
    string,
    {
      product: (typeof products)[number];
      revenue: number;
      directCost: number;
      txCount: number;
      costTxCount: number;
    }
  >();
  for (const p of products) {
    productAgg.set(p.productId, {
      product: p,
      revenue: 0,
      directCost: 0,
      txCount: 0,
      costTxCount: 0,
    });
  }

  const expenseAgg = new Map<
    string,
    {
      spec: ExpenseGroupSpec;
      cats: Set<FinancialTransactionCategory>;
      amount: number;
      deductible: number;
      nonDeductible: number;
      txCount: number;
    }
  >();

  for (const tx of rawTxs) {
    if (!isInSelectedWindow(tx)) continue;

    const matchedProduct = tx.productId ? productLookup.get(tx.productId) : undefined;
    const matchesProductFilter =
      productFilter === 'all' || matchedProduct?.productId === productFilter;
    const matchesCategoryFilter =
      categoryFilter === 'all' || matchedProduct?.category === categoryFilter;

    const taxRole = classifyTransactionForTax(tx, jurisdiction);

    if (taxRole === 'revenue') {
      // Unfiltered company totals always stay intact for reconciliation
      companyRecognizedRevenue += tx.amountUsd;
      if (matchedProduct) {
        productRevenueTotal += tx.amountUsd;
        const entry = productAgg.get(matchedProduct.productId);
        if (entry) {
          entry.revenue += tx.amountUsd;
          entry.txCount += 1;
        }
      } else {
        nonProductRevenue += tx.amountUsd;
      }
      continue;
    }

    if (tx.category === 'corporate_tax' && tx.type === 'expense') {
      if (productFilter === 'all' && categoryFilter === 'all') {
        taxPaidInPeriod += tx.amountUsd;
      }
      continue;
    }

    if (isOperatingExpenseCandidate(tx)) {
      if (matchedProduct && DIRECT_PRODUCT_COST_CATEGORIES.has(tx.category)) {
        const entry = productAgg.get(matchedProduct.productId);
        if (entry) {
          entry.directCost += tx.amountUsd;
          entry.costTxCount += 1;
        }
      }

      if (productFilter !== 'all' || categoryFilter !== 'all') {
        if (!matchesProductFilter || !matchesCategoryFilter) continue;
      }

      operatingExpenses += tx.amountUsd;
      const isDeductible = taxRole === 'deductible_expense';
      if (isDeductible) {
        deductibleOperatingExpenses += tx.amountUsd;
      }
      if (isAiCostCategory(tx.category)) {
        aiSpendTotal += tx.amountUsd;
      } else {
        otherOperatingSpend += tx.amountUsd;
      }

      const spec = EXPENSE_GROUPS.find((g) => g.match(tx.category)) ?? EXPENSE_GROUPS[EXPENSE_GROUPS.length - 1];
      const agg = expenseAgg.get(spec.groupId) ?? {
        spec,
        cats: new Set<FinancialTransactionCategory>(),
        amount: 0,
        deductible: 0,
        nonDeductible: 0,
        txCount: 0,
      };
      agg.cats.add(tx.category);
      agg.amount += tx.amountUsd;
      if (isDeductible) {
        agg.deductible += tx.amountUsd;
      } else {
        agg.nonDeductible += tx.amountUsd;
      }
      agg.txCount += 1;
      expenseAgg.set(spec.groupId, agg);
    }
  }

  const companyRevRounded = roundUsd(companyRecognizedRevenue);
  const productRevRounded = roundUsd(productRevenueTotal);
  const nonProductRevRounded = roundUsd(nonProductRevenue);
  const reconciliationDeltaUsd = roundUsd(companyRevRounded - (productRevRounded + nonProductRevRounded));
  const opExpRounded = roundUsd(operatingExpenses);
  const opProfitRounded = roundUsd(companyRevRounded - opExpRounded);

  const productRevenueRows: ProductRevenueRow[] = Array.from(productAgg.values())
    .filter(({ product }) => {
      if (productFilter !== 'all' && product.productId !== productFilter) return false;
      if (categoryFilter !== 'all' && product.category !== categoryFilter) return false;
      return true;
    })
    .map(({ product, revenue, directCost, txCount, costTxCount }) => {
      const rev = roundUsd(revenue);
      const cost = roundUsd(directCost);
      const hasReliableCostAttribution = costTxCount > 0 && cost > 0;
      const grossProfitUsd = hasReliableCostAttribution ? roundUsd(rev - cost) : null;
      const marginPct =
        hasReliableCostAttribution && rev > 0
          ? Math.round(((rev - cost) / rev) * 1000) / 10
          : null;
      return {
        productId: product.productId,
        title: product.title,
        category: product.category,
        recognizedRevenueUsd: rev,
        directAttributableCostUsd: cost,
        hasReliableCostAttribution,
        grossProfitUsd,
        marginPct,
        shareOfProductRevenuePct:
          productRevRounded > 0 ? Math.round((rev / productRevRounded) * 1000) / 10 : 0,
        shareOfCompanyRevenuePct:
          companyRevRounded > 0 ? Math.round((rev / companyRevRounded) * 1000) / 10 : 0,
        txCount,
      };
    })
    .sort((a, b) => b.recognizedRevenueUsd - a.recognizedRevenueUsd);

  // Category revenue rows strictly sum to productRevenueTotal (and all products across game categories)
  const categoryMap = new Map<StudioIdeaCategory, { rev: number; count: number }>();
  for (const row of Array.from(productAgg.values())) {
    if (categoryFilter !== 'all' && row.product.category !== categoryFilter) continue;
    const prev = categoryMap.get(row.product.category) ?? { rev: 0, count: 0 };
    prev.rev += row.revenue;
    prev.count += 1;
    categoryMap.set(row.product.category, prev);
  }

  const categoryRevenueRows: CategoryRevenueRow[] = Array.from(categoryMap.entries())
    .map(([category, v]) => {
      const rev = roundUsd(v.rev);
      const labels = STUDIO_CATEGORY_LABELS[category] ?? { en: category, vi: category };
      return {
        category,
        labelEn: labels.en,
        labelVi: labels.vi,
        recognizedRevenueUsd: rev,
        productCount: v.count,
        shareOfProductRevenuePct:
          productRevRounded > 0 ? Math.round((rev / productRevRounded) * 1000) / 10 : 0,
        shareOfCompanyRevenuePct:
          companyRevRounded > 0 ? Math.round((rev / companyRevRounded) * 1000) / 10 : 0,
      };
    })
    .sort((a, b) => b.recognizedRevenueUsd - a.recognizedRevenueUsd);

  const expenseRows: ExpenseCategoryRow[] = Array.from(expenseAgg.values())
    .map((agg) => {
      const amt = roundUsd(agg.amount);
      return {
        groupId: agg.spec.groupId,
        categoryKeys: Array.from(agg.cats),
        labelEn: agg.spec.labelEn,
        labelVi: agg.spec.labelVi,
        amountUsd: amt,
        deductibleUsd: roundUsd(agg.deductible),
        nonDeductibleUsd: roundUsd(agg.nonDeductible),
        sharePct: opExpRounded > 0 ? Math.round((amt / opExpRounded) * 1000) / 10 : 0,
        isAiCost: agg.spec.isAiCost,
        txCount: agg.txCount,
      };
    })
    .sort((a, b) => b.amountUsd - a.amountUsd);

  const aiSpendRounded = roundUsd(aiSpendTotal);
  const otherSpendRounded = roundUsd(otherOperatingSpend);
  const taxWaterfall = computeTaxWaterfall({ state, jurisdiction });
  const taxHistoryPoints = buildTaxHistoryPoints(tax?.history ?? []);

  return {
    granularity,
    categoryFilter,
    productFilter,
    hasLedgerData: rawTxs.length > 0,
    recognizedRevenueUsd: companyRevRounded,
    revenueGrowthPct,
    productRevenueTotalUsd: productRevRounded,
    nonProductRevenueUsd: nonProductRevRounded,
    reconciliationDeltaUsd,
    operatingExpensesUsd: opExpRounded,
    deductibleOperatingExpensesUsd: roundUsd(deductibleOperatingExpenses),
    operatingProfitUsd: opProfitRounded,
    operatingMarginPct:
      companyRevRounded > 0
        ? Math.round((opProfitRounded / companyRevRounded) * 1000) / 10
        : null,
    aiSpendTotalUsd: aiSpendRounded,
    otherOperatingSpendUsd: otherSpendRounded,
    aiShareOfSpendPct:
      opExpRounded > 0 ? Math.round((aiSpendRounded / opExpRounded) * 1000) / 10 : 0,
    netCashPositionUsd: roundUsd(state.money + (tax?.taxReserveUsd ?? 0)),
    taxPaidInPeriodUsd: roundUsd(taxPaidInPeriod),
    productRevenueRows,
    categoryRevenueRows,
    expenseRows,
    trendSeries,
    taxWaterfall,
    taxHistoryPoints,
  };
}
