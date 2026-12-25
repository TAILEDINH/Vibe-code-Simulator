import type { ProductBusinessMetrics } from './businessEconomy';

export type RenewalWindowDays = 15 | 30;
export type InflowGroupingPeriod = 'monthly' | 'quarterly' | 'yearly';
export type ConversionCostPeriod = 'daily' | 'monthly' | 'yearly';

export interface RollingRenewalDayBucket {
  day: number;
  dayOffset: number;
  dateLabel: string;
  fullDateLabel: string;
  scheduledPendingUsd: number;
  collectedTodayUsd: number;
  pastDueCount: number;
  subscriberCount: number;
  totalExpectedUsd: number;
  status: 'collected' | 'pending' | 'past_due' | 'empty';
}

export interface CashInflowCompositionBucket {
  key: string;
  label: string;
  startDay: number;
  endDay: number;
  newSubscriptionsUsd: number;
  renewalsUsd: number;
  oneTimeUsd: number;
  adsUsd: number;
  b2bUsd: number;
  refundsUsd: number;
  grossInflowUsd: number;
  netInflowUsd: number;
}

export interface ConversionAndCostBucket {
  key: string;
  label: string;
  startDay: number;
  endDay: number;
  conversionPct: number | null;
  conversionNumerator: number;
  conversionDenominator: number;
  actualOperatingCostUsd: number;
  actualMarketingCostUsd: number;
  actualTotalCostUsd: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatGameDate(simEpochMs: number, dayOffset: number, locale: string, full: boolean): string {
  const dt = new Date(simEpochMs + dayOffset * 86_400_000);
  const tag = locale.startsWith('vi') ? 'vi-VN' : 'en-US';
  if (full) {
    return dt.toLocaleDateString(tag, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }
  return dt.toLocaleDateString(tag, { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
}

/**
 * B1. Rolling Daily Renewal Revenue Schedule
 * Always produces EXACTLY `windowDays` (15 or 30) calendar-day buckets starting at `currentDay`.
 * Never produces windowDays + 1 columns, never double-counts a cohort, and rolls automatically forward.
 */
export function buildRollingRenewalScheduleBuckets(params: {
  metrics: ProductBusinessMetrics;
  currentDay: number;
  simEpochMs: number;
  windowDays: RenewalWindowDays;
  locale: string;
}): RollingRenewalDayBucket[] {
  const { metrics, currentDay, simEpochMs, windowDays, locale } = params;
  const cohorts = Array.isArray(metrics.subscriptionCohorts) ? metrics.subscriptionCohorts : [];
  const collectedTodayUsd = round2(Math.max(0, metrics.renewalPaymentsTodayUsd ?? 0));
  // Cohort `nextRenewalDay` is tracked in product-relative `metrics.daysLive` (fallback to caller `currentDay`).
  const baseProductDay = Math.max(
    1,
    typeof metrics.daysLive === 'number' && Number.isFinite(metrics.daysLive) && metrics.daysLive > 0
      ? metrics.daysLive
      : currentDay
  );

  const buckets: RollingRenewalDayBucket[] = [];
  for (let offset = 0; offset < windowDays; offset++) {
    const day = baseProductDay + offset;
    buckets.push({
      day,
      dayOffset: offset,
      dateLabel: formatGameDate(simEpochMs, offset, locale, false),
      fullDateLabel: formatGameDate(simEpochMs, offset, locale, true),
      scheduledPendingUsd: 0,
      collectedTodayUsd: offset === 0 ? collectedTodayUsd : 0,
      pastDueCount: 0,
      subscriberCount: 0,
      totalExpectedUsd: offset === 0 ? collectedTodayUsd : 0,
      status: offset === 0 && collectedTodayUsd > 0 ? 'collected' : 'empty',
    });
  }

  for (const c of cohorts) {
    if (!c || c.subscriberCount <= 0) continue;
    if (c.status === 'past_due') {
      buckets[0].pastDueCount += c.subscriberCount;
      if (buckets[0].status === 'empty') buckets[0].status = 'past_due';
      continue;
    }
    if (c.status !== 'active') continue;

    // Place on authoritative scheduled `nextRenewalDay` inside [baseProductDay, baseProductDay + windowDays - 1].
    // For short billing periods (e.g. weekly/14d), also project subsequent cycles strictly within the window.
    const periodDays =
      typeof c.billingPeriodDays === 'number' && Number.isFinite(c.billingPeriodDays) && c.billingPeriodDays >= 1
        ? Math.round(c.billingPeriodDays)
        : 30;
    const expected = round2(c.subscriberCount * c.unitPriceUsd);
    const seenOffsets = new Set<number>();
    let targetDay = c.nextRenewalDay;
    while (targetDay < baseProductDay) {
      targetDay += periodDays;
    }
    while (targetDay < baseProductDay + windowDays) {
      const offset = targetDay - baseProductDay;
      if (offset >= 0 && offset < windowDays && !seenOffsets.has(offset)) {
        seenOffsets.add(offset);
        const b = buckets[offset];
        b.scheduledPendingUsd = round2(b.scheduledPendingUsd + expected);
        b.subscriberCount += c.subscriberCount;
        b.totalExpectedUsd = round2(b.collectedTodayUsd + b.scheduledPendingUsd);
        if (b.status === 'empty') b.status = 'pending';
      }
      targetDay += periodDays;
    }
  }

  return buckets;
}

/**
 * B2. Cash Inflow Composition — True Time-Period Regrouping (Monthly / Quarterly / Yearly)
 * Reconciles directly with `dailyHistory` operating cash receipts; refunds are deducted honestly.
 * Never fabricates earlier periods when history is empty.
 */
export function buildCashInflowCompositionSeries(params: {
  metrics: ProductBusinessMetrics;
  period: InflowGroupingPeriod;
  currentDay: number;
}): CashInflowCompositionBucket[] {
  const { metrics, period, currentDay } = params;
  const bucketSizeDays = period === 'monthly' ? 30 : period === 'quarterly' ? 90 : 360;
  const prefix = period === 'monthly' ? 'M' : period === 'quarterly' ? 'Q' : 'Y';
  const history = Array.isArray(metrics.dailyHistory) ? metrics.dailyHistory : [];

  if (history.length === 0) {
    const newSubs = round2(metrics.newSubscriptionPaymentsTodayUsd ?? 0);
    const renewals = round2(metrics.renewalPaymentsTodayUsd ?? 0);
    const oneTime = round2(metrics.oneTimeRevenueTodayUsd ?? 0);
    const ads = round2(metrics.adRevenueTodayUsd ?? 0);
    const b2b = round2(metrics.b2bRevenueTodayUsd ?? 0);
    const refunds = round2(metrics.refundsTodayUsd ?? 0);
    const gross = round2(newSubs + renewals + oneTime + ads + b2b);
    return [
      {
        key: `${prefix}1`,
        label: `${prefix}1`,
        startDay: Math.max(1, currentDay),
        endDay: Math.max(1, currentDay),
        newSubscriptionsUsd: newSubs,
        renewalsUsd: renewals,
        oneTimeUsd: oneTime,
        adsUsd: ads,
        b2bUsd: b2b,
        refundsUsd: refunds,
        grossInflowUsd: gross,
        netInflowUsd: round2(gross - refunds),
      },
    ];
  }

  const map = new Map<number, CashInflowCompositionBucket>();
  history.forEach((pt, idx) => {
    const day = typeof pt.day === 'number' && Number.isFinite(pt.day) ? pt.day : idx + 1;
    const bIdx = Math.floor(Math.max(0, day - 1) / bucketSizeDays);
    let bucket = map.get(bIdx);
    if (!bucket) {
      bucket = {
        key: `${prefix}${bIdx + 1}`,
        label: `${prefix}${bIdx + 1}`,
        startDay: bIdx * bucketSizeDays + 1,
        endDay: (bIdx + 1) * bucketSizeDays,
        newSubscriptionsUsd: 0,
        renewalsUsd: 0,
        oneTimeUsd: 0,
        adsUsd: 0,
        b2bUsd: 0,
        refundsUsd: 0,
        grossInflowUsd: 0,
        netInflowUsd: 0,
      };
      map.set(bIdx, bucket);
    }

    const ns = pt.newSubscriptionPaymentsUsd ?? 0;
    const rn = pt.renewalPaymentsUsd ?? 0;
    const ot = pt.oneTimeRevenueUsd ?? 0;
    const ad = pt.adRevenueUsd ?? 0;
    const b2 = pt.b2bRevenueUsd ?? 0;
    const rf = pt.refundsUsd ?? 0;
    const categorizedSum = ns + rn + ot + ad + b2;
    const rawCash = pt.cashCollectedUsd ?? pt.revenue ?? 0;

    bucket.newSubscriptionsUsd = round2(bucket.newSubscriptionsUsd + ns);
    bucket.renewalsUsd = round2(bucket.renewalsUsd + rn);
    bucket.oneTimeUsd = round2(bucket.oneTimeUsd + (categorizedSum > 0 ? ot : Math.max(0, rawCash)));
    bucket.adsUsd = round2(bucket.adsUsd + ad);
    bucket.b2bUsd = round2(bucket.b2bUsd + b2);
    bucket.refundsUsd = round2(bucket.refundsUsd + rf);
    bucket.grossInflowUsd = round2(
      bucket.newSubscriptionsUsd +
        bucket.renewalsUsd +
        bucket.oneTimeUsd +
        bucket.adsUsd +
        bucket.b2bUsd
    );
    bucket.netInflowUsd = round2(bucket.grossInflowUsd - bucket.refundsUsd);
  });

  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, b]) => b)
    .slice(-12);
}

/**
 * B3. Conversion Rate (%) & Actual Cost (USD) Coordinated Series
 * Zero-denominator conversion safely returns `null` (never NaN or fake 0%).
 * Actual Cost strictly sums incurred operating + marketing spend (never planned/estimated).
 */
export function buildConversionAndActualCostSeries(params: {
  metrics: ProductBusinessMetrics;
  period: ConversionCostPeriod;
}): ConversionAndCostBucket[] {
  const { metrics, period } = params;
  const history = Array.isArray(metrics.dailyHistory) ? metrics.dailyHistory : [];

  if (history.length === 0) {
    const hasVisitors = (metrics.dailyVisitors ?? 0) > 0;
    const num = Math.max(
      0,
      typeof metrics.conversionBreakdown?.newPaidToday === 'number'
        ? metrics.conversionBreakdown.newPaidToday
        : metrics.payingCustomers ?? 0
    );
    const den = Math.max(
      0,
      hasVisitors ? metrics.dailyVisitors : metrics.activeUsers ?? 0
    );
    const op = round2(
      (metrics.dailyHostingCost ?? 0) +
        (metrics.dailyInfraCost ?? 0) +
        (metrics.dailyMaintenanceCost ?? 0)
    );
    const mkt = round2(metrics.dailyMarketingSpent ?? 0);
    return [
      {
        key: 'D1',
        label: `D${Math.max(1, metrics.daysLive ?? 1)}`,
        startDay: Math.max(1, metrics.daysLive ?? 1),
        endDay: Math.max(1, metrics.daysLive ?? 1),
        conversionPct: den > 0 ? round2(Math.min(100, (num / den) * 100)) : null,
        conversionNumerator: num,
        conversionDenominator: den,
        actualOperatingCostUsd: op,
        actualMarketingCostUsd: mkt,
        actualTotalCostUsd: round2(op + mkt),
      },
    ];
  }

  // `dailyHistory[].payingCustomers` is cumulative while `dailyHistory[].visitors` is daily.
  // Derive daily new paid customers from the day-over-day delta (reconciling the latest day with `conversionBreakdown.newPaidToday`).
  const dailyNewPaid: number[] = history.map((pt, i) => {
    const currPaying = Math.max(0, pt.payingCustomers ?? 0);
    const prevPaying = i > 0 ? Math.max(0, history[i - 1].payingCustomers ?? 0) : 0;
    if (
      i === history.length - 1 &&
      typeof metrics.conversionBreakdown?.newPaidToday === 'number' &&
      Number.isFinite(metrics.conversionBreakdown.newPaidToday)
    ) {
      return Math.max(0, metrics.conversionBreakdown.newPaidToday);
    }
    return Math.max(0, currPaying - prevPaying);
  });

  if (period === 'daily') {
    const startIdx = Math.max(0, history.length - 14);
    return history.slice(startIdx).map((pt, relIdx) => {
      const i = startIdx + relIdx;
      const day = typeof pt.day === 'number' && Number.isFinite(pt.day) ? pt.day : i + 1;
      const num = dailyNewPaid[i] ?? 0;
      const den = Math.max(0, pt.visitors ?? 0);
      const op = round2(pt.operatingCost ?? 0);
      const mkt = round2(pt.marketingSpentUsd ?? 0);
      return {
        key: `D${day}`,
        label: `D${day}`,
        startDay: day,
        endDay: day,
        conversionPct: den > 0 ? round2(Math.min(100, (num / den) * 100)) : null,
        conversionNumerator: num,
        conversionDenominator: den,
        actualOperatingCostUsd: op,
        actualMarketingCostUsd: mkt,
        actualTotalCostUsd: round2(op + mkt),
      };
    });
  }

  const bucketSize = period === 'monthly' ? 30 : 360;
  const prefix = period === 'monthly' ? 'M' : 'Y';
  const map = new Map<
    number,
    {
      label: string;
      startDay: number;
      endDay: number;
      sumNewPaid: number;
      sumVisitors: number;
      opCost: number;
      mktCost: number;
    }
  >();

  history.forEach((pt, idx) => {
    const day = typeof pt.day === 'number' && Number.isFinite(pt.day) ? pt.day : idx + 1;
    const bIdx = Math.floor(Math.max(0, day - 1) / bucketSize);
    let b = map.get(bIdx);
    if (!b) {
      b = {
        label: `${prefix}${bIdx + 1}`,
        startDay: bIdx * bucketSize + 1,
        endDay: (bIdx + 1) * bucketSize,
        sumNewPaid: 0,
        sumVisitors: 0,
        opCost: 0,
        mktCost: 0,
      };
      map.set(bIdx, b);
    }
    b.sumNewPaid += dailyNewPaid[idx] ?? 0;
    b.sumVisitors += Math.max(0, pt.visitors ?? 0);
    b.opCost = round2(b.opCost + (pt.operatingCost ?? 0));
    b.mktCost = round2(b.mktCost + (pt.marketingSpentUsd ?? 0));
  });

  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .slice(-12)
    .map(([, b]) => ({
      key: b.label,
      label: b.label,
      startDay: b.startDay,
      endDay: b.endDay,
      conversionPct: b.sumVisitors > 0 ? round2(Math.min(100, (b.sumNewPaid / b.sumVisitors) * 100)) : null,
      conversionNumerator: b.sumNewPaid,
      conversionDenominator: b.sumVisitors,
      actualOperatingCostUsd: b.opCost,
      actualMarketingCostUsd: b.mktCost,
      actualTotalCostUsd: round2(b.opCost + b.mktCost),
    }));
}
