import { BALANCE } from '../../config/balance';
import {
  getEffectiveEarlyConversionMultiplier,
  getEffectiveMarketingReachMultiplier,
} from '../demo/demoBalance';
import { MarketingCampaignDef, SkillId, SkillState } from '../../types/game';
import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import {
  type ProductStrategyConfig,
  evaluateProductMarketFit,
} from './productStrategy';

export type ProductMonetizationModel =
  | 'none'
  | 'advertising'
  | 'subscription'
  | 'one_time'
  | 'freemium'
  | 'saas'
  | 'b2b_service';

export interface ProductBusinessStrategyPatch {
  monetizationModel: ProductMonetizationModel;
  monetizationModels?: ProductMonetizationModel[];
  pricingUsd: number;
  pricingTiersCount?: number;
  freeFeatureRatio?: number;
  trialDays?: number;
  targetMonthlyMarketingBudgetUsd?: number;
  refundRatePct?: number;
  customMonthlyOtherOpexUsd?: number;
}

export interface SubscriptionCohortRecord {
  cohortId: string;
  subscriberCount: number;
  startedDay: number;
  billingPeriodDays: number;
  nextRenewalDay: number;
  unitPriceUsd: number;
  status: 'active' | 'past_due' | 'cancelled';
  failedRenewalCount: number;
  cancelledDay?: number;
}

export interface ConversionMetricsBreakdown {
  visitorToSignupRate: number; // 0..1
  signupToPaidRate: number; // 0..1
  activeToPaidRate: number; // 0..1 (payingCustomers / activeUsers)
  freeToPaidRate: number; // 0..1
  trialToPaidRate: number; // 0..1
  payingCustomers: number;
  activeUsers: number;
  dailyVisitors: number;
  dailySignups: number;
  newPaidToday: number;
}

export interface MonetizationValidationResult {
  valid: boolean;
  models: ProductMonetizationModel[];
  conflictsVi: string[];
  conflictsEn: string[];
  warningsVi: string[];
  warningsEn: string[];
}

export interface ProductDailyFinancialPoint {
  day: number;
  visitors: number;
  payingCustomers: number;
  /** Cash collected on this day (new signups + due renewals + one-time + ads + B2B - refunds) */
  revenue: number;
  cashCollectedUsd?: number;
  mrrUsd?: number;
  recognizedRevenueUsd?: number;
  newSubscriptionPaymentsUsd?: number;
  renewalPaymentsUsd?: number;
  oneTimeRevenueUsd?: number;
  adRevenueUsd?: number;
  b2bRevenueUsd?: number;
  refundsUsd?: number;
  operatingCost: number;
  marketingSpentUsd?: number;
  netProfit: number;
}

export interface ProductBusinessMetrics {
  monetizationModel: ProductMonetizationModel;
  /** Phase 9: Multiple simultaneous monetization streams */
  monetizationModels?: ProductMonetizationModel[];
  pricingUsd: number;
  awarenessScore: number; // 0..100
  dailyVisitors: number;
  dailySignups?: number;
  activeUsers: number;
  payingCustomers: number;
  leads: number;
  qualifiedLeads: number;
  /** Canonical active-to-paid conversion ratio: payingCustomers / max(1, activeUsers) */
  conversionRate: number; // 0..1
  conversionBreakdown?: ConversionMetricsBreakdown;
  retentionRate: number; // 0..1
  churnRate: number; // 0..1
  /** Cash collected today (authoritative cash flow added to company balance) */
  dailyRevenue: number;
  cashCollectedTodayUsd?: number;
  /** Monthly Recurring Revenue = sum(activeSubscribers * monthlyNormalizedPriceUsd) */
  mrrUsd?: number;
  /** Accrual accounting daily recognized revenue = mrrUsd / 30 (NEVER added to cash balance!) */
  dailyRecognizedRevenueUsd?: number;
  /** Unique paying customers across active streams */
  uniquePayingCustomers?: number;
  /** Active paid recurring subscriptions currently contributing to MRR */
  activePaidSubscriptions?: number;
  /** Past-due subscriptions awaiting retry (excluded from active MRR) */
  pastDueSubscriptions?: number;
  newSubscriptionPaymentsTodayUsd?: number;
  renewalPaymentsTodayUsd?: number;
  oneTimeRevenueTodayUsd?: number;
  adRevenueTodayUsd?: number;
  b2bRevenueTodayUsd?: number;
  refundsTodayUsd?: number;
  /** Authoritative subscription billing cohort schedule */
  subscriptionCohorts?: SubscriptionCohortRecord[];
  dailyHostingCost: number;
  dailyInfraCost: number;
  dailyMaintenanceCost: number;
  dailyMarketingSpent: number;
  dailyNetProfit: number;
  developmentAiCost: number;
  lifetimeRevenue: number;
  lifetimeOperatingCost: number;
  lifetimeMarketingCost: number;
  netLifetimeProfit: number;
  breakEvenPct: number; // 0..100+
  daysLive: number;
  dailyHistory: ProductDailyFinancialPoint[];
  pricingTiersCount?: number;
  freeFeatureRatio?: number;
  trialDays?: number;
  targetMonthlyMarketingBudgetUsd?: number;
  refundRatePct?: number;
  customMonthlyOtherOpexUsd?: number;
}

export interface RevenueTraceCohortLine {
  unitPriceUsd: number;
  billingPeriodDays: number;
  billingIntervalLabel: 'monthly' | 'quarterly' | 'annual' | 'custom';
  subscriberCount: number;
  monthlyNormalizedPriceUsd: number;
  mrrContributionUsd: number;
}

export interface RevenueTraceUpcomingRenewal {
  renewalDay: number;
  subscriberCount: number;
  expectedCashUsd: number;
}

export interface ProductRevenueTrace {
  hasRecurring: boolean;
  uniquePayingCustomers: number;
  activePaidSubscriptions: number;
  pastDueSubscriptions: number;
  mrrUsd: number;
  dailyRecognizedRevenueUsd: number;
  cashCollectedTodayUsd: number;
  newSubscriptionPaymentsTodayUsd: number;
  renewalPaymentsTodayUsd: number;
  oneTimeRevenueTodayUsd: number;
  adRevenueTodayUsd: number;
  b2bRevenueTodayUsd: number;
  refundsTodayUsd: number;
  cohortsBreakdown: RevenueTraceCohortLine[];
  upcomingRenewals: RevenueTraceUpcomingRenewal[];
}

/**
 * Phase 9: Validates combinations of multiple monetization models.
 * Allows synergistic stacks (e.g. freemium+subscription, subscription+one_time,
 * advertising+subscription, saas+b2b_service) and blocks conflicting setups.
 */
export function validateMonetizationCombination(
  rawModels: ProductMonetizationModel[]
): MonetizationValidationResult {
  const unique = Array.from(new Set(rawModels));
  const models: ProductMonetizationModel[] = unique.length > 0 ? unique : ['none'];
  const conflictsVi: string[] = [];
  const conflictsEn: string[] = [];
  const warningsVi: string[] = [];
  const warningsEn: string[] = [];

  if (models.includes('none') && models.length > 1) {
    conflictsVi.push(
      'Không thể kết hợp "Miễn phí hoàn toàn (None)" với các mô hình thu phí khác.'
    );
    conflictsEn.push(
      'Cannot combine "None (Free Demo)" with active revenue-generating models.'
    );
  }

  if (models.includes('subscription') && models.includes('saas')) {
    conflictsVi.push(
      'Thuê bao (Subscription) và SaaS Recurring trùng lặp cùng chu kỳ thanh toán. Hãy chọn một trong hai.'
    );
    conflictsEn.push(
      'Subscription and SaaS Recurring overlap on the same billing cycle. Choose one recurring core.'
    );
  }

  if (models.includes('advertising') && models.includes('b2b_service')) {
    warningsVi.push(
      'Hiển thị quảng cáo trên sản phẩm B2B có thể làm giảm uy tín doanh nghiệp (-8% tỷ lệ chốt B2B).'
    );
    warningsEn.push(
      'Showing display ads alongside B2B Enterprise services can reduce B2B buyer trust (-8% deal close rate).'
    );
  }

  if (models.includes('advertising') && (models.includes('subscription') || models.includes('saas'))) {
    warningsVi.push(
      'Kết hợp Quảng cáo + Thuê bao: người dùng miễn phí xem quảng cáo, khách trả phí được gỡ quảng cáo.'
    );
    warningsEn.push(
      'Hybrid Ads + Subscription: free active users see ads while paying subscribers enjoy an ad-free tier.'
    );
  }

  return {
    valid: conflictsEn.length === 0,
    models,
    conflictsVi,
    conflictsEn,
    warningsVi,
    warningsEn,
  };
}

export function getActiveMonetizationModels(
  metrics: Pick<ProductBusinessMetrics, 'monetizationModel' | 'monetizationModels'>
): ProductMonetizationModel[] {
  if (Array.isArray(metrics.monetizationModels) && metrics.monetizationModels.length > 0) {
    return Array.from(new Set(metrics.monetizationModels));
  }
  return [metrics.monetizationModel];
}

export function hasRecurringMonetization(models: ProductMonetizationModel[]): boolean {
  return (
    models.includes('subscription') ||
    models.includes('saas') ||
    models.includes('freemium')
  );
}

/**
 * Phase 13: Computes mathematically consistent conversion ratios with explicit
 * numerators & denominators. Example: 11,593 paying / 24,688 active = 0.46958 (46.96%).
 */
export function computeConversionBreakdown(params: {
  dailyVisitors: number;
  dailySignups: number;
  activeUsers: number;
  payingCustomers: number;
  newPaidToday: number;
  trialUsers?: number;
}): ConversionMetricsBreakdown {
  const visitors = Math.max(0, params.dailyVisitors);
  const signups = Math.max(0, params.dailySignups);
  const active = Math.max(0, params.activeUsers);
  const paying = Math.max(0, params.payingCustomers);
  const newPaid = Math.max(0, params.newPaidToday);
  const freeActive = Math.max(0, active - paying);
  const trials = Math.max(0, params.trialUsers ?? Math.round(signups * 0.4));

  const round4 = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 10_000) / 10_000;

  return {
    visitorToSignupRate: visitors > 0 ? round4(signups / visitors) : 0,
    signupToPaidRate: signups > 0 ? round4(newPaid / signups) : 0,
    activeToPaidRate: active > 0 ? round4(paying / active) : 0,
    freeToPaidRate: freeActive > 0 ? round4(newPaid / freeActive) : 0,
    trialToPaidRate: trials > 0 ? round4(newPaid / trials) : 0,
    payingCustomers: paying,
    activeUsers: active,
    dailyVisitors: visitors,
    dailySignups: signups,
    newPaidToday: newPaid,
  };
}

/**
 * Normalizes a subscription unit price to its exact monthly recurring equivalent.
 * Annual plans (360 or 365 days) normalize by / 12 (e.g. $144/yr -> $12.00/mo exact).
 * Quarterly plans (90 days) normalize by / 3. Monthly plans (30 days) use unitPriceUsd directly.
 */
export function normalizeSubscriptionMonthlyPriceUsd(
  unitPriceUsd: number,
  billingPeriodDays: number
): number {
  if (!Number.isFinite(unitPriceUsd) || unitPriceUsd <= 0) return 0;
  if (billingPeriodDays === 365 || billingPeriodDays === 360) {
    return unitPriceUsd / 12;
  }
  if (billingPeriodDays === 90) {
    return unitPriceUsd / 3;
  }
  if (billingPeriodDays === 30 || billingPeriodDays <= 0) {
    return unitPriceUsd;
  }
  return (unitPriceUsd * 30) / billingPeriodDays;
}

/**
 * Computes exact MRR, Daily Recognized Revenue (MRR / 30), active paid subscriptions,
 * and past-due subscriptions from subscription cohorts.
 */
export function computeSubscriptionAccounting(cohorts: SubscriptionCohortRecord[]): {
  activeSubscribers: number;
  activePaidSubscriptions: number;
  pastDueSubscriptions: number;
  mrrUsd: number;
  dailyRecognizedRevenueUsd: number;
} {
  let activeSubscribers = 0;
  let pastDueSubscriptions = 0;
  let mrrUsd = 0;
  for (const c of cohorts) {
    if (c.subscriberCount <= 0) continue;
    if (c.status === 'past_due') {
      pastDueSubscriptions += c.subscriberCount;
      continue;
    }
    if (c.status !== 'active') continue;
    activeSubscribers += c.subscriberCount;
    const monthlyNormalized = normalizeSubscriptionMonthlyPriceUsd(
      c.unitPriceUsd,
      c.billingPeriodDays
    );
    mrrUsd += c.subscriberCount * monthlyNormalized;
  }
  const roundedMrr = Math.round(mrrUsd * 100) / 100;
  const dailyRecognized = Math.round((roundedMrr / 30) * 100) / 100;
  return {
    activeSubscribers,
    activePaidSubscriptions: activeSubscribers,
    pastDueSubscriptions,
    mrrUsd: roundedMrr,
    dailyRecognizedRevenueUsd: dailyRecognized,
  };
}

/**
 * Produces an auditable calculation trace linking Paying Customers, Active Subscriptions,
 * MRR, Daily Recognized Revenue (MRR / 30), and Cash Collected Today.
 */
export function buildProductRevenueTrace(metrics: ProductBusinessMetrics): ProductRevenueTrace {
  const models = getActiveMonetizationModels(metrics);
  const hasRecurring = hasRecurringMonetization(models);
  const cohorts = Array.isArray(metrics.subscriptionCohorts) ? metrics.subscriptionCohorts : [];
  const accounting = computeSubscriptionAccounting(cohorts);

  const grouped = new Map<string, RevenueTraceCohortLine>();
  const renewalMap = new Map<number, { subscriberCount: number; expectedCashUsd: number }>();

  for (const c of cohorts) {
    if (c.status !== 'active' || c.subscriberCount <= 0) continue;
    const monthlyNorm = normalizeSubscriptionMonthlyPriceUsd(c.unitPriceUsd, c.billingPeriodDays);
    const intervalLabel: RevenueTraceCohortLine['billingIntervalLabel'] =
      c.billingPeriodDays === 365 || c.billingPeriodDays === 360
        ? 'annual'
        : c.billingPeriodDays === 90
        ? 'quarterly'
        : c.billingPeriodDays === 30
        ? 'monthly'
        : 'custom';
    const key = `${c.unitPriceUsd.toFixed(2)}::${c.billingPeriodDays}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.subscriberCount += c.subscriberCount;
      existing.mrrContributionUsd =
        Math.round(existing.subscriberCount * monthlyNorm * 100) / 100;
    } else {
      grouped.set(key, {
        unitPriceUsd: Math.round(c.unitPriceUsd * 100) / 100,
        billingPeriodDays: c.billingPeriodDays,
        billingIntervalLabel: intervalLabel,
        subscriberCount: c.subscriberCount,
        monthlyNormalizedPriceUsd: Math.round(monthlyNorm * 100) / 100,
        mrrContributionUsd: Math.round(c.subscriberCount * monthlyNorm * 100) / 100,
      });
    }

    const rPrev = renewalMap.get(c.nextRenewalDay) ?? { subscriberCount: 0, expectedCashUsd: 0 };
    rPrev.subscriberCount += c.subscriberCount;
    rPrev.expectedCashUsd =
      Math.round((rPrev.expectedCashUsd + c.subscriberCount * c.unitPriceUsd) * 100) / 100;
    renewalMap.set(c.nextRenewalDay, rPrev);
  }

  const upcomingRenewals: RevenueTraceUpcomingRenewal[] = Array.from(renewalMap.entries())
    .sort((a, b) => a[0] - b[0])
    .slice(0, 6)
    .map(([renewalDay, info]) => ({
      renewalDay,
      subscriberCount: info.subscriberCount,
      expectedCashUsd: info.expectedCashUsd,
    }));

  const mrrUsd =
    cohorts.length > 0
      ? accounting.mrrUsd
      : Math.round((metrics.mrrUsd ?? 0) * 100) / 100;
  const dailyRecognizedRevenueUsd =
    cohorts.length > 0
      ? accounting.dailyRecognizedRevenueUsd
      : Math.round((metrics.dailyRecognizedRevenueUsd ?? mrrUsd / 30) * 100) / 100;

  const latestHist =
    metrics.dailyHistory && metrics.dailyHistory.length > 0
      ? metrics.dailyHistory[metrics.dailyHistory.length - 1]
      : undefined;

  const newSubPay = Math.round(
    (metrics.newSubscriptionPaymentsTodayUsd ?? latestHist?.newSubscriptionPaymentsUsd ?? 0) * 100
  ) / 100;
  const renewPay = Math.round(
    (metrics.renewalPaymentsTodayUsd ?? latestHist?.renewalPaymentsUsd ?? 0) * 100
  ) / 100;
  const oneTime = Math.round(
    (metrics.oneTimeRevenueTodayUsd ?? latestHist?.oneTimeRevenueUsd ?? 0) * 100
  ) / 100;
  const ads = Math.round(
    (metrics.adRevenueTodayUsd ?? latestHist?.adRevenueUsd ?? 0) * 100
  ) / 100;
  const b2b = Math.round(
    (metrics.b2bRevenueTodayUsd ?? latestHist?.b2bRevenueUsd ?? 0) * 100
  ) / 100;
  const refunds = Math.round(
    (metrics.refundsTodayUsd ?? latestHist?.refundsUsd ?? 0) * 100
  ) / 100;
  const cashToday = Math.round(
    (metrics.cashCollectedTodayUsd ?? metrics.dailyRevenue ?? 0) * 100
  ) / 100;

  return {
    hasRecurring,
    uniquePayingCustomers: metrics.uniquePayingCustomers ?? metrics.payingCustomers,
    activePaidSubscriptions:
      cohorts.length > 0
        ? accounting.activePaidSubscriptions
        : metrics.activePaidSubscriptions ?? (hasRecurring ? metrics.payingCustomers : 0),
    pastDueSubscriptions:
      cohorts.length > 0
        ? accounting.pastDueSubscriptions
        : metrics.pastDueSubscriptions ?? 0,
    mrrUsd,
    dailyRecognizedRevenueUsd,
    cashCollectedTodayUsd: cashToday,
    newSubscriptionPaymentsTodayUsd: newSubPay,
    renewalPaymentsTodayUsd: renewPay,
    oneTimeRevenueTodayUsd: oneTime,
    adRevenueTodayUsd: ads,
    b2bRevenueTodayUsd: b2b,
    refundsTodayUsd: refunds,
    cohortsBreakdown: Array.from(grouped.values()).sort(
      (a, b) => b.mrrContributionUsd - a.mrrContributionUsd
    ),
    upcomingRenewals,
  };
}

/**
 * Authoritative single-day subscription billing settlement.
 * - Charges ONLY new signups joining today AND cohorts whose `nextRenewalDay === currentDay`.
 * - NEVER charges existing non-due subscribers daily!
 */
export function settleSubscriptionBillingDay(params: {
  cohorts: SubscriptionCohortRecord[];
  currentDay: number;
  newSubscribersToday: number;
  unitPriceUsd: number;
  billingPeriodDays?: number;
  monthlyChurnRate: number; // 0..1
  paymentFailureRate?: number; // 0..1
}): {
  nextCohorts: SubscriptionCohortRecord[];
  newSubscriptionPaymentsUsd: number;
  renewalPaymentsUsd: number;
  cashCollectedSubscriptionUsd: number;
  activeSubscribers: number;
  activePaidSubscriptions: number;
  pastDueSubscriptions: number;
  mrrUsd: number;
  dailyRecognizedRevenueUsd: number;
  renewalsProcessedCount: number;
  cancelledCount: number;
} {
  const periodDays = Math.max(7, params.billingPeriodDays ?? 30);
  const price = Math.max(0, Math.round(params.unitPriceUsd * 100) / 100);
  const failureRate = Math.min(0.15, Math.max(0, params.paymentFailureRate ?? 0.02));
  const churn = Math.min(0.5, Math.max(0, params.monthlyChurnRate));

  let renewalPaymentsUsd = 0;
  let renewalsProcessedCount = 0;
  let cancelledCount = 0;

  const nextCohorts: SubscriptionCohortRecord[] = [];

  for (const cohort of params.cohorts) {
    if (cohort.status === 'cancelled' || cohort.subscriberCount <= 0) {
      continue;
    }
    if (cohort.nextRenewalDay === params.currentDay) {
      const churned = Math.floor(cohort.subscriberCount * churn);
      const afterChurn = Math.max(0, cohort.subscriberCount - churned);
      cancelledCount += churned;

      const failedPayments = Math.floor(afterChurn * failureRate);
      const renewedCount = Math.max(0, afterChurn - failedPayments);
      renewalsProcessedCount += renewedCount;
      renewalPaymentsUsd += renewedCount * cohort.unitPriceUsd;

      if (renewedCount > 0) {
        nextCohorts.push({
          ...cohort,
          subscriberCount: renewedCount,
          nextRenewalDay: params.currentDay + cohort.billingPeriodDays,
          status: 'active',
        });
      }
      if (failedPayments > 0 && cohort.failedRenewalCount < 2) {
        // Retry in 3 days before cancelling past_due subscribers
        nextCohorts.push({
          ...cohort,
          cohortId: `${cohort.cohortId}_retry_d${params.currentDay}`,
          subscriberCount: failedPayments,
          nextRenewalDay: params.currentDay + 3,
          status: 'past_due',
          failedRenewalCount: cohort.failedRenewalCount + 1,
        });
      }
    } else {
      nextCohorts.push(cohort);
    }
  }

  let newSubscriptionPaymentsUsd = 0;
  if (params.newSubscribersToday > 0 && price > 0) {
    newSubscriptionPaymentsUsd = params.newSubscribersToday * price;
    nextCohorts.push({
      cohortId: `sub_d${params.currentDay}_${nextCohorts.length + 1}`,
      subscriberCount: params.newSubscribersToday,
      startedDay: params.currentDay,
      billingPeriodDays: periodDays,
      nextRenewalDay: params.currentDay + periodDays,
      unitPriceUsd: price,
      status: 'active',
      failedRenewalCount: 0,
    });
  }

  const accounting = computeSubscriptionAccounting(nextCohorts);
  const newPayRounded = Math.round(newSubscriptionPaymentsUsd * 100) / 100;
  const renewPayRounded = Math.round(renewalPaymentsUsd * 100) / 100;

  return {
    nextCohorts,
    newSubscriptionPaymentsUsd: newPayRounded,
    renewalPaymentsUsd: renewPayRounded,
    cashCollectedSubscriptionUsd: Math.round((newPayRounded + renewPayRounded) * 100) / 100,
    activeSubscribers: accounting.activeSubscribers,
    activePaidSubscriptions: accounting.activePaidSubscriptions,
    pastDueSubscriptions: accounting.pastDueSubscriptions,
    mrrUsd: accounting.mrrUsd,
    dailyRecognizedRevenueUsd: accounting.dailyRecognizedRevenueUsd,
    renewalsProcessedCount,
    cancelledCount,
  };
}

/**
 * Ensures older saves that stored payingCustomers without subscriptionCohorts
 * get deterministically migrated into staggered 30-day cohorts so renewals remain smooth.
 */
export function ensureSubscriptionCohorts(
  m: ProductBusinessMetrics,
  currentDay: number
): SubscriptionCohortRecord[] {
  if (Array.isArray(m.subscriptionCohorts)) {
    return m.subscriptionCohorts;
  }
  const models = getActiveMonetizationModels(m);
  if (!hasRecurringMonetization(models) || m.payingCustomers <= 0) {
    return [];
  }
  const price = Math.max(1, m.pricingUsd);
  // Distribute legacy subscribers cleanly across upcoming 30-day billing cycle
  const buckets = Math.min(30, m.payingCustomers);
  const perBucket = Math.floor(m.payingCustomers / buckets);
  const remainder = m.payingCustomers - perBucket * buckets;
  const cohorts: SubscriptionCohortRecord[] = [];
  for (let i = 0; i < buckets; i++) {
    const count = perBucket + (i < remainder ? 1 : 0);
    if (count <= 0) continue;
    cohorts.push({
      cohortId: `migrated_cohort_${i + 1}`,
      subscriberCount: count,
      startedDay: Math.max(0, currentDay - (30 - i)),
      billingPeriodDays: 30,
      nextRenewalDay: currentDay + i + 1,
      unitPriceUsd: price,
      status: 'active',
      failedRenewalCount: 0,
    });
  }
  return cohorts;
}

/**
 * Returns realistic monetization models eligible for a specific product category.
 */
export function getEligibleMonetizationModelsForCategory(
  category: StudioIdeaCategory
): ProductMonetizationModel[] {
  if (category === 'website' || category === 'content_system') {
    return ['advertising', 'freemium', 'subscription', 'one_time', 'none'];
  }
  if (
    category === 'automation_tool' ||
    category === 'data_analysis' ||
    category === 'research_product'
  ) {
    return ['saas', 'subscription', 'freemium', 'b2b_service', 'one_time', 'none'];
  }
  if (category === 'mobile_app' || category === 'game') {
    return ['freemium', 'subscription', 'one_time', 'advertising', 'none'];
  }
  if (category === 'marketing_campaign') {
    return ['b2b_service', 'one_time', 'subscription', 'none'];
  }
  return ['subscription', 'one_time', 'freemium', 'advertising', 'none'];
}

export function getDefaultMonetizationForCategory(
  category: StudioIdeaCategory,
  explicit?: ProductMonetizationModel
): { model: ProductMonetizationModel; pricingUsd: number } {
  const eco = BALANCE.businessEconomy;
  const model: ProductMonetizationModel =
    explicit ??
    (category === 'website' || category === 'content_system'
      ? 'advertising'
      : category === 'automation_tool' ||
        category === 'data_analysis' ||
        category === 'research_product'
      ? 'saas'
      : category === 'mobile_app' || category === 'game'
      ? 'subscription'
      : category === 'marketing_campaign'
      ? 'b2b_service'
      : 'one_time');

  const pricingUsd =
    model === 'subscription' || model === 'freemium'
      ? eco.defaultSubPriceMonthlyUsd
      : model === 'saas'
      ? eco.defaultSaasArpuMonthlyUsd
      : model === 'one_time'
      ? eco.defaultOneTimePriceUsd
      : model === 'b2b_service'
      ? eco.defaultB2bContractUsd
      : 0;

  return { model, pricingUsd };
}

export function createInitialBusinessMetrics(params: {
  category: StudioIdeaCategory;
  monetizationModel?: ProductMonetizationModel;
  monetizationModels?: ProductMonetizationModel[];
  pricingUsd?: number;
  qualityScore: number;
  knownIssuesCount: number;
  developmentAiCost: number;
}): ProductBusinessMetrics {
  const def = getDefaultMonetizationForCategory(
    params.category,
    params.monetizationModel
  );
  const pricingUsd =
    typeof params.pricingUsd === 'number' && params.pricingUsd >= 0
      ? params.pricingUsd
      : def.pricingUsd;
  const activeModels =
    params.monetizationModels && params.monetizationModels.length > 0
      ? Array.from(new Set(params.monetizationModels))
      : [def.model];

  const bugPenalty = Math.min(0.28, params.knownIssuesCount * 0.08);
  const baseRetention = Math.max(
    0.45,
    Math.min(0.95, 0.56 + (params.qualityScore / 100) * 0.36 - bugPenalty)
  );

  // Zero immediate traffic, customers, or daily revenue on Day 0 launch
  return {
    monetizationModel: activeModels[0] ?? def.model,
    monetizationModels: activeModels,
    pricingUsd,
    awarenessScore: 0,
    dailyVisitors: 0,
    dailySignups: 0,
    activeUsers: 0,
    payingCustomers: 0,
    leads: 0,
    qualifiedLeads: 0,
    conversionRate: 0,
    conversionBreakdown: computeConversionBreakdown({
      dailyVisitors: 0,
      dailySignups: 0,
      activeUsers: 0,
      payingCustomers: 0,
      newPaidToday: 0,
    }),
    retentionRate: Math.round(baseRetention * 100) / 100,
    churnRate: Math.round((1 - baseRetention) * 100) / 100,
    dailyRevenue: 0,
    cashCollectedTodayUsd: 0,
    mrrUsd: 0,
    dailyRecognizedRevenueUsd: 0,
    newSubscriptionPaymentsTodayUsd: 0,
    renewalPaymentsTodayUsd: 0,
    refundsTodayUsd: 0,
    subscriptionCohorts: [],
    dailyHostingCost: 0,
    dailyInfraCost: 0,
    dailyMaintenanceCost: 0,
    dailyMarketingSpent: 0,
    dailyNetProfit: 0,
    developmentAiCost: Math.max(0, Math.round(params.developmentAiCost * 100) / 100),
    lifetimeRevenue: 0,
    lifetimeOperatingCost: 0,
    lifetimeMarketingCost: 0,
    netLifetimeProfit: Math.round(-params.developmentAiCost * 100) / 100,
    breakEvenPct: 0,
    daysLive: 0,
    dailyHistory: [],
  };
}

function deterministicFloat(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Applies probabilistic marketing investment to a delivered Studio Product.
 * Supports custom budget scaling with realistic diminishing returns (Phase 10).
 */
export function applyMarketingCampaignToProduct(params: {
  metrics: ProductBusinessMetrics;
  campaign: MarketingCampaignDef;
  qualityScore: number;
  knownIssuesCount: number;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  seed: number;
  aiAssisted?: boolean;
  customBudgetUsd?: number;
  productStrategy?: ProductStrategyConfig;
  /** If true, cash spend was already added to daily/lifetimeMarketingCost when launched */
  alreadyAccountedSpend?: boolean;
}): {
  nextMetrics: ProductBusinessMetrics;
  visitorsAdded: number;
  awarenessGain: number;
  leadsAdded: number;
  outcomeRating: 'breakout' | 'solid' | 'sluggish';
} {
  const m = params.metrics;
  const activeModels = getActiveMonetizationModels(m);
  const pmf = params.productStrategy?.configured
    ? evaluateProductMarketFit({
        strategy: params.productStrategy,
        pricingUsd: m.pricingUsd,
        qualityScore: params.qualityScore,
        usePlannedForPreview: false,
      })
    : null;
  const channelFitMult = pmf ? pmf.channelMultipliers[params.campaign.id] ?? 1.0 : 1.0;
  const signupFitMult = pmf ? pmf.visitorToSignupMult : 1.0;
  const actualCost =
    typeof params.customBudgetUsd === 'number' && params.customBudgetUsd > 0
      ? params.customBudgetUsd
      : params.campaign.moneyCost;

  // Proportional budget scaling with diminishing returns curve (exponent 0.82 above base cost)
  const baseCost = Math.max(10, params.campaign.moneyCost);
  const budgetRatio = actualCost / baseCost;
  const budgetScale =
    budgetRatio <= 1
      ? Math.max(0.25, budgetRatio)
      : Math.pow(budgetRatio, 0.82);

  const roll = deterministicFloat(params.seed + m.daysLive * 13 + m.awarenessScore);
  const luckMult = 0.65 + roll * 0.75; // 0.65x..1.40x probabilistic market response
  const bizEff = Math.min(100, params.skills.business.level) + Math.max(0, params.skills.business.level - 100) * 0.25;
  const prodEff = Math.min(100, params.skills.product.level) + Math.max(0, params.skills.product.level - 100) * 0.25;
  const skillBonus =
    1 + bizEff * 0.01 + prodEff * 0.006;
  const repBonus = 1 + Math.min(0.45, params.reputation * 0.015);
  const qualityGate =
    params.qualityScore >= 85
      ? 1.15
      : params.qualityScore >= 72
      ? 0.9
      : 0.45;
  const aiBoost = params.aiAssisted ? 1.2 : 1.0;

  const rawVisitors = Math.round(
    (params.campaign.baseReachMin +
      (params.campaign.baseReachMax - params.campaign.baseReachMin) * roll) *
      budgetScale *
      luckMult *
      skillBonus *
      repBonus *
      qualityGate *
      aiBoost *
      channelFitMult *
      BALANCE.marketingEfficiency *
      getEffectiveMarketingReachMultiplier()
  );
  const visitorsAdded = Math.max(4, rawVisitors);
  const awarenessGain = Math.min(
    35,
    Math.max(2, Math.round((visitorsAdded / 18) * qualityGate))
  );
  const leadsAdded =
    activeModels.includes('b2b_service') || activeModels.includes('saas')
      ? Math.max(1, Math.round(visitorsAdded * 0.06 * qualityGate * channelFitMult))
      : 0;
  const qualifiedAdded = Math.floor(leadsAdded * (params.qualityScore >= 78 ? 0.45 : 0.2));

  // Marketing cannot magically erase severe product weaknesses:
  // exposing a buggy or low-quality product to more traffic slightly increases churn friction instead of boosting retention.
  const effectiveRetentionMod =
    params.knownIssuesCount >= 2 || params.qualityScore < 65
      ? Math.min(0, params.campaign.retentionModifier) - 0.01
      : params.campaign.retentionModifier;
  const nextRetention = Math.max(
    0.4,
    Math.min(
      0.96,
      Math.round((m.retentionRate + effectiveRetentionMod) * 100) / 100
    )
  );

  const activated = Math.max(
    1,
    Math.round(visitorsAdded * (0.28 + (params.qualityScore / 100) * 0.25) * signupFitMult)
  );

  const outcomeRating: 'breakout' | 'solid' | 'sluggish' =
    luckMult > 1.18 && qualityGate >= 0.9
      ? 'breakout'
      : luckMult >= 0.85 && qualityGate >= 0.8
      ? 'solid'
      : 'sluggish';

  const nextActiveUsers = m.activeUsers + activated;
  const nextConv = computeConversionBreakdown({
    dailyVisitors: m.dailyVisitors + visitorsAdded,
    dailySignups: (m.dailySignups ?? 0) + activated,
    activeUsers: nextActiveUsers,
    payingCustomers: m.payingCustomers,
    newPaidToday: 0,
  });

  return {
    visitorsAdded,
    awarenessGain,
    leadsAdded,
    outcomeRating,
    nextMetrics: {
      ...m,
      awarenessScore: Math.min(100, m.awarenessScore + awarenessGain),
      dailyVisitors: m.dailyVisitors + visitorsAdded,
      dailySignups: (m.dailySignups ?? 0) + activated,
      activeUsers: nextActiveUsers,
      conversionRate: nextConv.activeToPaidRate,
      conversionBreakdown: nextConv,
      leads: m.leads + leadsAdded,
      qualifiedLeads: m.qualifiedLeads + qualifiedAdded,
      retentionRate: nextRetention,
      churnRate: Math.round((1 - nextRetention) * 100) / 100,
      dailyMarketingSpent: params.alreadyAccountedSpend
        ? m.dailyMarketingSpent
        : Math.round((m.dailyMarketingSpent + actualCost) * 100) / 100,
      lifetimeMarketingCost: params.alreadyAccountedSpend
        ? m.lifetimeMarketingCost
        : Math.round((m.lifetimeMarketingCost + actualCost) * 100) / 100,
    },
  };
}

/**
 * Simulates one full in-game day for a delivered ProductRecord across ALL active
 * monetization models, using authoritative cohort-based subscription billing
 * (cash collected strictly separated from MRR and daily recognized revenue).
 */
export function simulateProductBusinessDay(params: {
  metrics: ProductBusinessMetrics;
  qualityScore: number;
  knownIssuesCount: number;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  ownedAutoscaler?: boolean;
  seed?: number;
  publicUserRating?: number | null;
  reviewCount?: number;
  productStrategy?: ProductStrategyConfig;
  /** Optional world-stage multiplier applied cleanly to non-subscription revenue streams (ads/one-time/B2B) without distorting subscription plan pricing */
  nonRecurringRevenueScale?: number;
}): {
  nextMetrics: ProductBusinessMetrics;
  /** Authoritative cash collected today (what enters company cash balance) */
  dailyRevenue: number;
  dailyOperatingCost: number;
  dailyNetProfit: number;
} {
  const m = params.metrics;
  const eco = BALANCE.businessEconomy;
  const nextDaysLive = m.daysLive + 1;
  const activeModels = getActiveMonetizationModels(m);

  // Evaluate live Product-Market Fit strictly from DELIVERED features + Target Audience + actual pricing
  const pmf = params.productStrategy?.configured
    ? evaluateProductMarketFit({
        strategy: params.productStrategy,
        pricingUsd: m.pricingUsd,
        qualityScore: params.qualityScore,
        usePlannedForPreview: false,
      })
    : null;
  const pmfVisitorToSignupMult = pmf ? pmf.visitorToSignupMult : 1.0;
  const pmfSignupToPaidMult = pmf ? pmf.signupToPaidMult : 1.0;
  const pmfRetentionDelta = pmf ? pmf.retentionDailyDelta : 0;

  // User satisfaction & public reviews strongly affect organic growth, retention, and conversion
  const hasMeaningfulReviews =
    typeof params.publicUserRating === 'number' && (params.reviewCount ?? 0) >= 2;
  const userRatingDelta = hasMeaningfulReviews
    ? (params.publicUserRating! - 3.5) * 0.045
    : 0;
  const userConversionMult = hasMeaningfulReviews
    ? Math.max(0.45, Math.min(1.45, 0.7 + (params.publicUserRating! - 2.5) * 0.3))
    : 1.0;

  const wordOfMouthBonus =
    hasMeaningfulReviews && params.publicUserRating! >= 4.0 && m.activeUsers >= 15
      ? 2.2
      : pmf && pmf.tier === 'strong' && m.activeUsers >= 15
      ? 2.0
      : m.activeUsers >= 30 && params.qualityScore >= 82
      ? 1.5
      : 0;
  const nextAwareness = Math.max(
    0,
    Math.min(
      100,
      Math.round((m.awarenessScore * eco.awarenessDailyDecay + wordOfMouthBonus) * 10) / 10
    )
  );

  // Unresolved bugs progressively drag retention & active users; PMF shifts daily retention
  const defectDrag = Math.min(0.42, params.knownIssuesCount * 0.11);
  const dailyRetainFactor = Math.max(
    0.62,
    Math.min(
      0.985,
      0.84 +
        (params.qualityScore - 60) * 0.0032 -
        defectDrag * 0.4 +
        userRatingDelta +
        pmfRetentionDelta
    )
  );
  const retainedActive = Math.floor(m.activeUsers * dailyRetainFactor);

  const organicRatingGate = hasMeaningfulReviews ? params.publicUserRating! >= 3.4 : true;
  const organicFromQuality =
    m.activeUsers > 0 && params.qualityScore >= 78 && params.knownIssuesCount === 0 && organicRatingGate
      ? Math.round(
          m.activeUsers *
            eco.organicDiscoveryRate *
            (0.6 + nextAwareness / 120) *
            userConversionMult *
            pmfVisitorToSignupMult
        )
      : 0;
  const awarenessTraffic =
    nextAwareness > 2
      ? Math.round(nextAwareness * (0.45 + params.reputation * 0.04))
      : 0;
  const dayRoll = deterministicFloat((params.seed ?? 1) + nextDaysLive * 19);
  const dailyVisitors = Math.max(
    0,
    Math.round((awarenessTraffic + organicFromQuality * 2) * (0.8 + dayRoll * 0.4))
  );
  const activatedOrganic = Math.round(
    dailyVisitors * (params.qualityScore >= 75 ? 0.22 : 0.1) * pmfVisitorToSignupMult
  );
  const nextActiveUsers = Math.max(0, retainedActive + activatedOrganic);

  const qualityConversionFactor =
    (params.qualityScore >= 86 ? 1.25 : params.qualityScore >= 74 ? 0.85 : 0.3) *
    userConversionMult *
    pmfSignupToPaidMult *
    getEffectiveEarlyConversionMultiplier();
  const bizEffRev = Math.min(100, params.skills.business.level) + Math.max(0, params.skills.business.level - 100) * 0.25;
  const businessSkillMult = 1 + bizEffRev * 0.008;

  // Revenue streams (strict cash collection basis)
  let adRevenueUsd = 0;
  let oneTimeRevenueUsd = 0;
  let b2bRevenueUsd = 0;
  let refundsTodayUsd = 0;
  let newPaidToday = 0;
  let closedB2bDeals = 0;

  let nextCohorts = ensureSubscriptionCohorts(m, m.daysLive);
  let newSubscriptionPaymentsTodayUsd = 0;
  let renewalPaymentsTodayUsd = 0;
  let mrrUsd = 0;
  let dailyRecognizedRevenueUsd = 0;
  let activePaidSubscriptions = 0;
  let pastDueSubscriptions = 0;
  let nextPayingCustomers = m.payingCustomers;
  const nonRecurringScale =
    typeof params.nonRecurringRevenueScale === 'number' && params.nonRecurringRevenueScale > 0
      ? params.nonRecurringRevenueScale
      : 1;

  if (activeModels.includes('none') && activeModels.length === 1) {
    nextPayingCustomers = 0;
    nextCohorts = [];
  } else {
    // 1. Recurring Subscription / SaaS / Freemium via authoritative Cohort Billing Schedule
    if (hasRecurringMonetization(activeModels)) {
      const isSaas = activeModels.includes('saas');
      const isFreemium = activeModels.includes('freemium');
      const baseRate = isSaas
        ? 0.036
        : isFreemium
        ? 0.019 * (1 + (1 - Math.min(0.8, Math.max(0.1, m.freeFeatureRatio ?? 0.45))) * 0.4)
        : 0.024;
      // Extra pricing tiers modestly improve conversion breadth WITHOUT silently inflating unit price above m.pricingUsd
      const tierConvBoost = 1 + Math.max(0, (m.pricingTiersCount ?? 1) - 1) * 0.05;
      const effectiveSubConv = Math.min(
        0.14,
        baseRate * qualityConversionFactor * businessSkillMult * tierConvBoost
      );
      const freeActivePool = Math.max(0, nextActiveUsers - m.payingCustomers);
      const expectedNewSubs = (dailyVisitors * 0.65 + freeActivePool * 0.06) * effectiveSubConv;
      const newSubsToday =
        Math.floor(expectedNewSubs) +
        (dayRoll < expectedNewSubs - Math.floor(expectedNewSubs) ? 1 : 0);

      const monthlyChurn = Math.min(0.45, Math.max(0.03, (1 - dailyRetainFactor) * 1.4));
      const billing = settleSubscriptionBillingDay({
        cohorts: nextCohorts,
        currentDay: nextDaysLive,
        newSubscribersToday: newSubsToday,
        unitPriceUsd: Math.max(1, m.pricingUsd),
        billingPeriodDays: 30,
        monthlyChurnRate: monthlyChurn,
        paymentFailureRate: 0.02,
      });

      nextCohorts = billing.nextCohorts;
      newSubscriptionPaymentsTodayUsd = billing.newSubscriptionPaymentsUsd;
      renewalPaymentsTodayUsd = billing.renewalPaymentsUsd;
      mrrUsd = billing.mrrUsd;
      dailyRecognizedRevenueUsd = billing.dailyRecognizedRevenueUsd;
      activePaidSubscriptions = billing.activePaidSubscriptions;
      pastDueSubscriptions = billing.pastDueSubscriptions;
      nextPayingCustomers = billing.activeSubscribers;
      newPaidToday += newSubsToday;

      const refundFrac = Math.min(0.2, Math.max(0, (m.refundRatePct ?? 1.5) / 100));
      refundsTodayUsd += Math.round(newSubscriptionPaymentsTodayUsd * refundFrac * 100) / 100;
    }

    // 2. Advertising (monetizes non-paying active users if hybrid, or all active users)
    if (activeModels.includes('advertising')) {
      const adEligibleUsers = hasRecurringMonetization(activeModels)
        ? Math.max(0, nextActiveUsers - nextPayingCustomers)
        : nextActiveUsers;
      const impressions =
        adEligibleUsers * eco.adPagesPerUser * eco.adFillRate * (params.qualityScore >= 70 ? 1 : 0.65);
      adRevenueUsd =
        Math.round(((impressions / 1_000) * eco.adEcpmUsd * businessSkillMult * nonRecurringScale) * 100) / 100;
    }

    // 3. One-Time Purchases (e.g. lifetime license / add-on pack — NEVER included in MRR)
    if (activeModels.includes('one_time')) {
      const otConv = Math.min(0.12, 0.022 * qualityConversionFactor * businessSkillMult);
      const buyers = Math.floor(dailyVisitors * otConv);
      const refundFrac = Math.min(0.25, Math.max(0, (m.refundRatePct ?? 2) / 100));
      const unitPrice = hasRecurringMonetization(activeModels)
        ? Math.max(5, Math.round(m.pricingUsd * 2.5))
        : Math.max(1, m.pricingUsd);
      const grossOt = buyers * unitPrice * nonRecurringScale;
      const otRefund = Math.round(grossOt * refundFrac * 100) / 100;
      oneTimeRevenueUsd = Math.round(grossOt * 100) / 100;
      refundsTodayUsd = Math.round((refundsTodayUsd + otRefund) * 100) / 100;
      newPaidToday += buyers;
      if (!hasRecurringMonetization(activeModels)) {
        nextPayingCustomers = m.payingCustomers + buyers;
      }
    }

    // 4. B2B Service / Enterprise Contracts
    if (activeModels.includes('b2b_service')) {
      const adTrustPenalty = activeModels.includes('advertising') ? 0.92 : 1.0;
      const closeThreshold = 0.68 / adTrustPenalty;
      closedB2bDeals = m.qualifiedLeads > 0 && dayRoll > closeThreshold ? 1 : 0;
      const contractPrice = hasRecurringMonetization(activeModels)
        ? Math.max(120, Math.round(m.pricingUsd * 12))
        : Math.max(50, m.pricingUsd);
      b2bRevenueUsd = Math.round(closedB2bDeals * contractPrice * nonRecurringScale * 100) / 100;
      newPaidToday += closedB2bDeals;
      if (!hasRecurringMonetization(activeModels) && !activeModels.includes('one_time')) {
        nextPayingCustomers = m.payingCustomers + closedB2bDeals;
      }
    }
  }

  // Authoritative Cash Collected Today (ONLY this enters company balance; NEVER add dailyRecognizedRevenueUsd!)
  const cashCollectedTodayUsd = Math.max(
    0,
    Math.round(
      (newSubscriptionPaymentsTodayUsd +
        renewalPaymentsTodayUsd +
        adRevenueUsd +
        oneTimeRevenueUsd +
        b2bRevenueUsd -
        refundsTodayUsd) *
        100
    ) / 100
  );
  const dailyRevenue = cashCollectedTodayUsd;

  // Explicit conversion breakdown with exact activeToPaidRate = paying / active
  const conversionBreakdown = computeConversionBreakdown({
    dailyVisitors,
    dailySignups: activatedOrganic,
    activeUsers: Math.max(nextActiveUsers, nextPayingCustomers),
    payingCustomers: nextPayingCustomers,
    newPaidToday,
  });

  // Infrastructure & maintenance expenses apply whenever a product is actively hosted & live
  const scalerMult = params.ownedAutoscaler ? 0.78 : 1.0;
  const trafficScale = nextActiveUsers / 100 + dailyVisitors / 250;
  const dailyHostingCost =
    Math.round((eco.baseHostingDailyUsd + trafficScale * 0.45) * scalerMult * 100) / 100;
  const dailyInfraCost =
    hasRecurringMonetization(activeModels) || nextActiveUsers > 40
      ? Math.round((eco.baseDbDailyUsd + eco.domainAmortizedDailyUsd + trafficScale * 0.35) * scalerMult * 100) / 100
      : Math.round(eco.domainAmortizedDailyUsd * 100) / 100;
  const dailyOtherOpex =
    typeof m.customMonthlyOtherOpexUsd === 'number' && m.customMonthlyOtherOpexUsd > 0
      ? m.customMonthlyOtherOpexUsd / 30
      : 0;
  const dailyMaintenanceCost =
    Math.round(
      ((params.knownIssuesCount * 0.55 + Math.max(0, (80 - params.qualityScore) * 0.03)) +
        (nextActiveUsers / 100) * eco.supportDailyPer100UsersUsd +
        dailyOtherOpex) *
        scalerMult *
        100
    ) / 100;

  const dailyOperatingCost =
    Math.round((dailyHostingCost + dailyInfraCost + dailyMaintenanceCost) * 100) / 100;
  const dailyNetProfit =
    Math.round((dailyRevenue - dailyOperatingCost) * 100) / 100;

  const lifetimeRevenue = Math.round((m.lifetimeRevenue + dailyRevenue) * 100) / 100;
  const lifetimeOperatingCost =
    Math.round((m.lifetimeOperatingCost + dailyOperatingCost) * 100) / 100;
  const totalOutlay =
    m.developmentAiCost + lifetimeOperatingCost + m.lifetimeMarketingCost;
  const netLifetimeProfit = Math.round((lifetimeRevenue - totalOutlay) * 100) / 100;
  const breakEvenPct =
    totalOutlay > 0 ? Math.round((lifetimeRevenue / totalOutlay) * 1000) / 10 : 100;

  const historyPoint: ProductDailyFinancialPoint = {
    day: nextDaysLive,
    visitors: dailyVisitors,
    payingCustomers: nextPayingCustomers,
    revenue: cashCollectedTodayUsd,
    cashCollectedUsd: cashCollectedTodayUsd,
    mrrUsd,
    recognizedRevenueUsd: dailyRecognizedRevenueUsd,
    newSubscriptionPaymentsUsd: newSubscriptionPaymentsTodayUsd,
    renewalPaymentsUsd: renewalPaymentsTodayUsd,
    oneTimeRevenueUsd,
    adRevenueUsd,
    b2bRevenueUsd,
    refundsUsd: refundsTodayUsd,
    operatingCost: dailyOperatingCost,
    marketingSpentUsd: m.dailyMarketingSpent,
    netProfit: dailyNetProfit,
  };

  return {
    dailyRevenue,
    dailyOperatingCost,
    dailyNetProfit,
    nextMetrics: {
      ...m,
      monetizationModel: activeModels[0] ?? m.monetizationModel,
      monetizationModels: activeModels,
      awarenessScore: nextAwareness,
      dailyVisitors,
      dailySignups: activatedOrganic,
      activeUsers: Math.max(nextActiveUsers, nextPayingCustomers),
      payingCustomers: nextPayingCustomers,
      uniquePayingCustomers: nextPayingCustomers,
      activePaidSubscriptions,
      pastDueSubscriptions,
      leads: Math.max(0, m.leads - closedB2bDeals),
      qualifiedLeads: Math.max(0, m.qualifiedLeads - closedB2bDeals),
      conversionRate: conversionBreakdown.activeToPaidRate,
      conversionBreakdown,
      retentionRate: Math.round(dailyRetainFactor * 100) / 100,
      churnRate: Math.round((1 - dailyRetainFactor) * 100) / 100,
      dailyRevenue,
      cashCollectedTodayUsd,
      mrrUsd,
      dailyRecognizedRevenueUsd,
      newSubscriptionPaymentsTodayUsd,
      renewalPaymentsTodayUsd,
      oneTimeRevenueTodayUsd: oneTimeRevenueUsd,
      adRevenueTodayUsd: adRevenueUsd,
      b2bRevenueTodayUsd: b2bRevenueUsd,
      refundsTodayUsd,
      subscriptionCohorts: nextCohorts,
      dailyHostingCost,
      dailyInfraCost,
      dailyMaintenanceCost,
      dailyMarketingSpent: 0,
      dailyNetProfit,
      lifetimeRevenue,
      lifetimeOperatingCost,
      netLifetimeProfit,
      breakEvenPct,
      daysLive: nextDaysLive,
      dailyHistory: [...m.dailyHistory.slice(-364), historyPoint],
    },
  };
}
