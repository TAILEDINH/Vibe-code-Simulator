import type { StudioIdeaCategory } from '../projects/ideaCatalog';

export type BuyerUnitKind =
  | 'individual_buyer'
  | 'business_organization'
  | 'paid_seat'
  | 'player'
  | 'subscription'
  | 'transaction';

export type MonetaryPeriodKind =
  | 'per_transaction'
  | 'daily'
  | 'monthly'
  | 'quarterly'
  | 'annual';

export type SpendingCategoryId = StudioIdeaCategory;

export interface CustomerTransferRecord {
  key: string; // deterministic dedupe key: `${day}::${productId}`
  day: number;
  productId: string;
  acquiredFromUnserved: number;
  switchedFromCompetitorsById: Record<string, number>;
  acquiredFromMarketExpansion: number;
  churnedCustomers: number;
}

export interface MarketFourLayerEconomics {
  spendingCategory: SpendingCategoryId;
  buyerUnit: BuyerUnitKind;
  buyerUnitLabelEn: string;
  buyerUnitLabelVi: string;
  eligibleBuyers: number;
  servedBuyers: number;
  paidSeatsCount?: number;
  addressableSpendingCapacityAnnualUsd: number;
  actualMarketSpendingAnnualUsd: number;
  remainingAddressableSpendingAnnualUsd: number;
  marketPenetrationPct: number;
  impliedAnnualSpendPerEligibleBuyerUsd: number;
  impliedDailySpendPerEligibleBuyerUsd: number;
}

export interface MarketSanityFlag {
  code:
    | 'actual_exceeds_addressable'
    | 'served_exceeds_eligible'
    | 'negative_remaining_capacity'
    | 'implausible_spend_per_buyer'
    | 'zero_or_negative_buyers'
    | 'period_mismatch'
    | 'suppliers_exceed_actual';
  severity: 'warning' | 'error';
  messageEn: string;
  messageVi: string;
}

export interface MarketSanityCheckResult {
  valid: boolean;
  flags: MarketSanityFlag[];
}

export const INDIVIDUAL_SEGMENT_IDS = new Set([
  'individuals',
  'freelancers',
  'small_landlords',
  'property_owners',
]);

export function isIndividualSegment(segmentId: string): boolean {
  return INDIVIDUAL_SEGMENT_IDS.has(segmentId);
}

export function resolveBuyerUnitForScope(params: {
  categoryId?: StudioIdeaCategory;
  segmentId: string;
}): { unit: BuyerUnitKind; labelEn: string; labelVi: string } {
  if (params.categoryId === 'game') {
    return { unit: 'player', labelEn: 'players', labelVi: 'người chơi' };
  }
  if (isIndividualSegment(params.segmentId)) {
    return { unit: 'individual_buyer', labelEn: 'individual buyers', labelVi: 'người mua cá nhân' };
  }
  return { unit: 'business_organization', labelEn: 'business organizations', labelVi: 'tổ chức doanh nghiệp' };
}

/**
 * Generates a scoped market pool ID separating distinct spending categories
 * (e.g., `website` vs `automation_tool` never share the same SMB spending pool).
 */
export function makeScopedMarketPoolId(params: {
  spendingCategory: StudioIdeaCategory;
  industryId: string;
  regionId: string;
  segmentId: string;
}): string {
  return `${params.spendingCategory}::${params.industryId}::${params.regionId}::${params.segmentId}`;
}

/**
 * Parses either a scoped 4-part pool key (`category::industry::region::segment`)
 * or a backward-compatible legacy 3-part key (`industry::region::segment`).
 */
export function parseMarketPoolId(marketId: string): {
  spendingCategory?: StudioIdeaCategory;
  industryId: string;
  regionId: string;
  segmentId: string;
  isScoped: boolean;
} {
  const parts = String(marketId || '').split('::');
  if (parts.length >= 4) {
    return {
      spendingCategory: parts[0] as StudioIdeaCategory,
      industryId: parts[1],
      regionId: parts[2],
      segmentId: parts[3],
      isScoped: true,
    };
  }
  return {
    industryId: parts[0] ?? 'website_dev_services',
    regionId: parts[1] ?? 'national',
    segmentId: parts[2] ?? 'small_businesses',
    isScoped: false,
  };
}

const PERIOD_DAYS: Record<Exclude<MonetaryPeriodKind, 'per_transaction'>, number> = {
  daily: 1,
  monthly: 30,
  quarterly: 90,
  annual: 360,
};

/**
 * Strict period normalization using the canonical 30d/90d/360d simulation calendar.
 * Refuses to implicitly convert `per_transaction` without an explicit `transactionsPerYear`.
 */
export function normalizeMonetaryToPeriod(
  amountUsd: number,
  fromPeriod: MonetaryPeriodKind,
  toPeriod: MonetaryPeriodKind,
  options: { transactionsPerYear?: number } = {}
): number {
  if (!Number.isFinite(amountUsd)) return 0;
  if (fromPeriod === toPeriod) return Math.round(amountUsd * 100) / 100;

  let annualUsd: number;
  if (fromPeriod === 'per_transaction') {
    if (!options.transactionsPerYear || options.transactionsPerYear <= 0) {
      throw new Error('Cannot convert per_transaction monetary amount without transactionsPerYear');
    }
    annualUsd = amountUsd * options.transactionsPerYear;
  } else {
    annualUsd = amountUsd * (360 / PERIOD_DAYS[fromPeriod]);
  }

  if (toPeriod === 'per_transaction') {
    if (!options.transactionsPerYear || options.transactionsPerYear <= 0) {
      throw new Error('Cannot convert to per_transaction monetary amount without transactionsPerYear');
    }
    return Math.round((annualUsd / options.transactionsPerYear) * 100) / 100;
  }

  return Math.round(annualUsd * (PERIOD_DAYS[toPeriod] / 360) * 100) / 100;
}

export function assertComparableMonetaryPeriods(
  periodA: MonetaryPeriodKind,
  periodB: MonetaryPeriodKind
): { compatible: boolean; reason?: string } {
  if (periodA === periodB) return { compatible: true };
  if (periodA === 'per_transaction' || periodB === 'per_transaction') {
    return {
      compatible: false,
      reason: `Incompatible comparison between ${periodA} and ${periodB} without explicit purchase frequency.`,
    };
  }
  return {
    compatible: false,
    reason: `Period mismatch: ${periodA} cannot be compared directly to ${periodB} without normalization.`,
  };
}

/**
 * Category × BuyerUnit annual spending plausibility bounds (USD/buyer/year).
 * Used to catch absurd ratios such as 14,100 buyers with trillions in daily spending.
 */
function getAnnualSpendBounds(
  categoryId: StudioIdeaCategory,
  buyerUnit: BuyerUnitKind
): { minUsd: number; maxUsd: number } {
  if (categoryId === 'game' || buyerUnit === 'player') {
    return { minUsd: 2, maxUsd: 2_000 };
  }
  if (buyerUnit === 'individual_buyer') {
    return { minUsd: 2, maxUsd: 6_000 };
  }
  // Business organizations (including enterprise multi-seat contracts)
  if (categoryId === 'website' || categoryId === 'digital_product') {
    return { minUsd: 40, maxUsd: 250_000 };
  }
  return { minUsd: 50, maxUsd: 1_500_000 };
}

/**
 * Validates the 4 economic invariants and implied spending per buyer.
 * Never silently clamps invalid numbers — always returns explicit diagnostics.
 */
export function validateMarketEconomicsSanity(
  layers: MarketFourLayerEconomics,
  options: { trackedSuppliersAnnualUsd?: number } = {}
): MarketSanityCheckResult {
  const flags: MarketSanityFlag[] = [];

  if (layers.eligibleBuyers <= 0) {
    flags.push({
      code: 'zero_or_negative_buyers',
      severity: 'error',
      messageEn: 'Eligible buyer population must be positive.',
      messageVi: 'Số lượng người mua hợp lệ phải lớn hơn 0.',
    });
  }

  if (layers.servedBuyers > layers.eligibleBuyers) {
    flags.push({
      code: 'served_exceeds_eligible',
      severity: 'error',
      messageEn: `Served buyers (${layers.servedBuyers.toLocaleString()}) exceed eligible buyer pool (${layers.eligibleBuyers.toLocaleString()}).`,
      messageVi: `Số khách hàng đang phục vụ (${layers.servedBuyers.toLocaleString()}) vượt quá tập người mua hợp lệ (${layers.eligibleBuyers.toLocaleString()}).`,
    });
  }

  if (layers.actualMarketSpendingAnnualUsd > layers.addressableSpendingCapacityAnnualUsd + 0.01) {
    flags.push({
      code: 'actual_exceeds_addressable',
      severity: 'error',
      messageEn: 'Actual market spending exceeds addressable spending capacity.',
      messageVi: 'Chi tiêu thị trường thực tế vượt quá năng lực chi tiêu khả dụng.',
    });
  }

  if (layers.remainingAddressableSpendingAnnualUsd < -0.01) {
    flags.push({
      code: 'negative_remaining_capacity',
      severity: 'error',
      messageEn: 'Remaining addressable spending cannot be negative.',
      messageVi: 'Dư địa chi tiêu còn lại không thể âm.',
    });
  }

  if (
    options.trackedSuppliersAnnualUsd !== undefined &&
    options.trackedSuppliersAnnualUsd > layers.actualMarketSpendingAnnualUsd + 0.01
  ) {
    flags.push({
      code: 'suppliers_exceed_actual',
      severity: 'error',
      messageEn: 'Sum of tracked supplier revenues exceeds actual total market spending.',
      messageVi: 'Tổng doanh thu các nhà cung cấp theo dõi vượt quá tổng chi tiêu thực tế của thị trường.',
    });
  }

  if (layers.eligibleBuyers > 0) {
    const bounds = getAnnualSpendBounds(layers.spendingCategory, layers.buyerUnit);
    const impliedAnnual = layers.addressableSpendingCapacityAnnualUsd / layers.eligibleBuyers;
    if (impliedAnnual > bounds.maxUsd) {
      flags.push({
        code: 'implausible_spend_per_buyer',
        severity: 'error',
        messageEn: `Implied annual spending per ${layers.buyerUnitLabelEn} ($${Math.round(impliedAnnual).toLocaleString()}/yr) exceeds realistic ceiling ($${bounds.maxUsd.toLocaleString()}/yr).`,
        messageVi: `Chi tiêu ước tính mỗi ${layers.buyerUnitLabelVi} ($${Math.round(impliedAnnual).toLocaleString()}/năm) vượt ngưỡng hợp lý ($${bounds.maxUsd.toLocaleString()}/năm).`,
      });
    } else if (layers.addressableSpendingCapacityAnnualUsd > 0 && impliedAnnual < bounds.minUsd) {
      flags.push({
        code: 'implausible_spend_per_buyer',
        severity: 'warning',
        messageEn: `Implied annual spending per ${layers.buyerUnitLabelEn} ($${impliedAnnual.toFixed(2)}/yr) is unusually low.`,
        messageVi: `Chi tiêu ước tính mỗi ${layers.buyerUnitLabelVi} ($${impliedAnnual.toFixed(2)}/năm) thấp bất thường.`,
      });
    }
  }

  return {
    valid: !flags.some((f) => f.severity === 'error'),
    flags,
  };
}
