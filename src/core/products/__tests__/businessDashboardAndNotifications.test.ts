import { describe, expect, it } from 'vitest';
import type { GameState } from '../../../types/game';
import { selectMarketBriefingEvent } from '../../economy/newsVisibility';
import { createInitialWorldEconomy } from '../../economy/worldInit';
import type { ProductBusinessMetrics } from '../businessEconomy';
import {
  buildCashInflowCompositionSeries,
  buildConversionAndActualCostSeries,
  buildRollingRenewalScheduleBuckets,
} from '../businessReportAnalytics';
import {
  getDefaultConversionCostIndex,
  getDefaultInflowIndex,
  getDefaultRenewalIndex,
  resolveNearestColumnIndex,
} from '../../../components/BusinessReportCharts';

function makeMetrics(overrides: Partial<ProductBusinessMetrics> = {}): ProductBusinessMetrics {
  return {
    monetizationModel: 'subscription',
    pricingUsd: 20,
    dailyVisitors: 200,
    activeUsers: 100,
    payingCustomers: 20,
    dailyRevenue: 120,
    dailyHostingCost: 10,
    dailyInfraCost: 5,
    dailyMaintenanceCost: 5,
    dailyMarketingSpent: 15,
    dailyNetProfit: 85,
    totalRevenue: 1200,
    totalCost: 350,
    developmentAiCost: 40,
    retentionRate: 0.9,
    churnRate: 0.1,
    awarenessScore: 30,
    daysLive: 10,
    dailyHistory: [],
    subscriptionCohorts: [],
    ...overrides,
  } as ProductBusinessMetrics;
}

describe('Business Dashboard & Dismissible News QA Suite', () => {
  it('excludes dismissed notifications in selectMarketBriefingEvent while preserving News Center history', () => {
    const economy = createInitialWorldEconomy('normal', 20260601);
    economy.news.publishedEvents = [
      {
        id: 'ev_1',
        templateId: 'tpl_1',
        category: 'economy',
        severity: 'major',
        publishedDay: 10,
        publishedAtSimMs: 1000,
        headlineEn: 'First Event',
        headlineVi: 'Sự kiện 1',
        summaryEn: 'Summary 1',
        summaryVi: 'Tóm tắt 1',
        sourceName: 'Civic Gazette',
        affectedIndustryIds: [],
        affectedMarketIds: [],
        affectedRegionIds: [],
        affectedSegmentIds: [],
        impactTags: [],
        expiresAtDay: null,
      },
      {
        id: 'ev_2',
        templateId: 'tpl_2',
        category: 'banking',
        severity: 'moderate',
        publishedDay: 11,
        publishedAtSimMs: 2000,
        headlineEn: 'Second Event',
        headlineVi: 'Sự kiện 2',
        summaryEn: 'Summary 2',
        summaryVi: 'Tóm tắt 2',
        sourceName: 'Capital Wire',
        affectedIndustryIds: [],
        affectedMarketIds: [],
        affectedRegionIds: [],
        affectedSegmentIds: [],
        impactTags: [],
        expiresAtDay: null,
      },
    ];

    const baseState = {
      economy,
      money: 100,
      aiPlanId: 'none',
      aiCore: { accounts: {} },
      productRegistry: [],
      studioProjects: [],
    } as unknown as GameState;

    // Strictly newest event (`ev_2`, publishedAtSimMs 2000) is selected first
    expect(selectMarketBriefingEvent(baseState)?.event.id).toBe('ev_2');

    // Dismiss latest `ev_2` -> immediately returns null (NO backfill of older `ev_1`), keeps both in News Center
    const afterDismissLatest = {
      ...baseState,
      economy: { ...economy, news: { ...economy.news, dismissedNotificationIds: ['ev_2'] } },
    };
    expect(selectMarketBriefingEvent(afterDismissLatest)).toBeNull();
    expect(afterDismissLatest.economy.news.publishedEvents.length).toBe(2);

    // Genuinely newer event `ev_3` surfaces immediately
    const withNewEvent = {
      ...afterDismissLatest,
      economy: {
        ...afterDismissLatest.economy,
        news: {
          ...afterDismissLatest.economy.news,
          publishedEvents: [
            ...afterDismissLatest.economy.news.publishedEvents,
            {
              id: 'ev_3',
              templateId: 'tpl_3',
              category: 'ai_tech' as const,
              severity: 'moderate' as const,
              publishedDay: 12,
              publishedAtSimMs: 3000,
              headlineEn: 'Third Event',
              headlineVi: 'Sự kiện 3',
              summaryEn: 'Summary 3',
              summaryVi: 'Tóm tắt 3',
              sourceName: 'Tech Pulse',
              affectedIndustryIds: [],
              affectedMarketIds: [],
              affectedRegionIds: [],
              affectedSegmentIds: [],
              impactTags: [],
              expiresAtDay: null,
            },
          ],
        },
      },
    };
    expect(selectMarketBriefingEvent(withNewEvent)?.event.id).toBe('ev_3');
  });

  it('produces exact 15 and 30 rolling daily renewal buckets and rolls cleanly on day advance', () => {
    const metrics = makeMetrics({
      renewalPaymentsTodayUsd: 40,
      subscriptionCohorts: [
        { id: 'c1', subscriberCount: 5, unitPriceUsd: 10, billingPeriodDays: 30, nextRenewalDay: 10, status: 'active' },
        { id: 'c2', subscriberCount: 3, unitPriceUsd: 20, billingPeriodDays: 30, nextRenewalDay: 10, status: 'active' },
        { id: 'c3', subscriberCount: 4, unitPriceUsd: 15, billingPeriodDays: 30, nextRenewalDay: 26, status: 'active' },
        { id: 'c4', subscriberCount: 2, unitPriceUsd: 25, billingPeriodDays: 30, nextRenewalDay: 8, status: 'past_due' },
      ] as unknown as ProductBusinessMetrics['subscriptionCohorts'],
    });

    const b15 = buildRollingRenewalScheduleBuckets({
      metrics,
      currentDay: 10,
      simEpochMs: Date.UTC(2026, 5, 10),
      windowDays: 15,
      locale: 'en',
    });
    expect(b15.length).toBe(15);
    expect(b15[0].day).toBe(10);
    expect(b15[14].day).toBe(24);
    // Multiple cohorts on day 10 aggregate cleanly: 5*10 + 3*20 = 110 scheduled, +40 collected
    expect(b15[0].scheduledPendingUsd).toBe(110);
    expect(b15[0].collectedTodayUsd).toBe(40);
    expect(b15[0].pastDueCount).toBe(2);
    expect(b15[0].subscriberCount).toBe(8);
    expect(b15[5].totalExpectedUsd).toBe(0);

    // 30-day window picks up Day 26 cohort (offset 16)
    const b30 = buildRollingRenewalScheduleBuckets({
      metrics,
      currentDay: 10,
      simEpochMs: Date.UTC(2026, 5, 10),
      windowDays: 30,
      locale: 'en',
    });
    expect(b30.length).toBe(30);
    expect(b30[16].scheduledPendingUsd).toBe(60);

    // Rolling forward by 1 day (daysLive: 11) drops Day 10 and ends on Day 25
    const rolled = buildRollingRenewalScheduleBuckets({
      metrics: { ...metrics, daysLive: 11 },
      currentDay: 11,
      simEpochMs: Date.UTC(2026, 5, 11),
      windowDays: 15,
      locale: 'en',
    });
    expect(rolled.length).toBe(15);
    expect(rolled[0].day).toBe(11);
    expect(rolled[14].day).toBe(25);
  });

  it('regroups cash inflow composition accurately across Monthly, Quarterly, and Yearly periods', () => {
    const dailyHistory = [
      { day: 5, newSubscriptionPaymentsUsd: 100, renewalPaymentsUsd: 20, oneTimeRevenueUsd: 30, adRevenueUsd: 10, b2bRevenueUsd: 0, refundsUsd: 5 },
      { day: 35, newSubscriptionPaymentsUsd: 80, renewalPaymentsUsd: 40, oneTimeRevenueUsd: 0, adRevenueUsd: 20, b2bRevenueUsd: 60, refundsUsd: 0 },
      { day: 95, newSubscriptionPaymentsUsd: 50, renewalPaymentsUsd: 50, oneTimeRevenueUsd: 0, adRevenueUsd: 0, b2bRevenueUsd: 0, refundsUsd: 10 },
    ] as unknown as ProductBusinessMetrics['dailyHistory'];

    const metrics = makeMetrics({ dailyHistory });

    const monthly = buildCashInflowCompositionSeries({ metrics, period: 'monthly', currentDay: 100 });
    expect(monthly.length).toBe(3); // M1 (d5), M2 (d35), M4 (d95)
    expect(monthly[0].grossInflowUsd).toBe(160);
    expect(monthly[0].netInflowUsd).toBe(155);

    const quarterly = buildCashInflowCompositionSeries({ metrics, period: 'quarterly', currentDay: 100 });
    expect(quarterly.length).toBe(2); // Q1 (d5+d35), Q2 (d95)
    expect(quarterly[0].grossInflowUsd).toBe(360);
    expect(quarterly[1].netInflowUsd).toBe(90);

    const yearly = buildCashInflowCompositionSeries({ metrics, period: 'yearly', currentDay: 100 });
    expect(yearly.length).toBe(1);
    expect(yearly[0].grossInflowUsd).toBe(460);
    expect(yearly[0].refundsUsd).toBe(15);
    expect(yearly[0].netInflowUsd).toBe(445);
  });

  it('computes daily new-paid conversion deltas accurately, handles zero denominator, and never double-counts actual costs', () => {
    const metrics = makeMetrics({
      dailyHistory: [
        { day: 1, visitors: 0, payingCustomers: 0, operatingCost: 12, marketingSpentUsd: 8 },
        { day: 20, visitors: 1124, payingCustomers: 1299, operatingCost: 103.6, marketingSpentUsd: 52 },
        { day: 21, visitors: 1019, payingCustomers: 1392, operatingCost: 107.97, marketingSpentUsd: 52 },
      ] as unknown as ProductBusinessMetrics['dailyHistory'],
      conversionBreakdown: {
        visitorToSignupRate: 0.2905,
        signupToPaidRate: 0.3142,
        activeToPaidRate: 0.2219,
        freeToPaidRate: 0.019,
        trialToPaidRate: 0.7881,
        payingCustomers: 1392,
        activeUsers: 6274,
        dailyVisitors: 1019,
        dailySignups: 296,
        newPaidToday: 93,
      },
    });

    const daily = buildConversionAndActualCostSeries({ metrics, period: 'daily' });
    expect(daily.length).toBe(3);
    expect(daily[0].conversionPct).toBeNull();
    expect(daily[0].actualTotalCostUsd).toBe(20);
    // Day 21: delta (1392 - 1299 = 93) / 1019 visitors = 9.13%, NEVER 1392/1019 (136.6%)!
    expect(daily[2].conversionNumerator).toBe(93);
    expect(daily[2].conversionDenominator).toBe(1019);
    expect(daily[2].conversionPct).toBe(9.13);
    expect(daily[2].actualTotalCostUsd).toBe(159.97);
  });

  it('maps pointer X smoothly across full column bands including gaps and selects valid default points', () => {
    const base = {
      rectLeft: 100,
      rectWidth: 520,
      viewBoxWidth: 520,
      padL: 52,
      plotW: 458,
      columnCount: 15,
    };
    const step = base.plotW / base.columnCount;

    // First column, gap boundary, middle column, last column, and out-of-range clamping
    expect(resolveNearestColumnIndex({ ...base, clientX: 152 + 1 })).toBe(0);
    expect(resolveNearestColumnIndex({ ...base, clientX: 152 + step - 0.1 })).toBe(0);
    expect(resolveNearestColumnIndex({ ...base, clientX: 152 + step + 0.1 })).toBe(1);
    expect(resolveNearestColumnIndex({ ...base, clientX: 152 + step * 7.5 })).toBe(7);
    expect(resolveNearestColumnIndex({ ...base, clientX: 152 + base.plotW + 40 })).toBe(14);
    expect(resolveNearestColumnIndex({ ...base, clientX: 50 })).toBe(0);

    // Default upcoming renewal index picks nearest day with expected revenue
    expect(
      getDefaultRenewalIndex([
        { day: 1, dayOffset: 0, dateLabel: '6/1', fullDateLabel: 'Jun 1', scheduledPendingUsd: 0, collectedTodayUsd: 0, pastDueCount: 0, subscriberCount: 0, totalExpectedUsd: 0, status: 'empty' },
        { day: 2, dayOffset: 1, dateLabel: '6/2', fullDateLabel: 'Jun 2', scheduledPendingUsd: 120, collectedTodayUsd: 0, pastDueCount: 0, subscriberCount: 10, totalExpectedUsd: 120, status: 'pending' },
      ])
    ).toBe(1);

    // Default historical inflow index picks latest period with non-zero activity
    expect(
      getDefaultInflowIndex([
        { key: 'M1', label: 'M1', startDay: 1, endDay: 30, newSubscriptionsUsd: 100, renewalsUsd: 0, oneTimeUsd: 0, adsUsd: 0, b2bUsd: 0, refundsUsd: 0, grossInflowUsd: 100, netInflowUsd: 100 },
        { key: 'M2', label: 'M2', startDay: 31, endDay: 60, newSubscriptionsUsd: 0, renewalsUsd: 0, oneTimeUsd: 0, adsUsd: 0, b2bUsd: 0, refundsUsd: 0, grossInflowUsd: 0, netInflowUsd: 0 },
      ])
    ).toBe(0);

    // Default historical conversion/cost index picks latest valid point
    expect(
      getDefaultConversionCostIndex([
        { key: 'D1', label: 'D1', startDay: 1, endDay: 1, conversionPct: 5, conversionNumerator: 5, conversionDenominator: 100, actualOperatingCostUsd: 10, actualMarketingCostUsd: 0, actualTotalCostUsd: 10 },
        { key: 'D2', label: 'D2', startDay: 2, endDay: 2, conversionPct: null, conversionNumerator: 0, conversionDenominator: 0, actualOperatingCostUsd: 0, actualMarketingCostUsd: 0, actualTotalCostUsd: 0 },
      ])
    ).toBe(0);
  });
});
