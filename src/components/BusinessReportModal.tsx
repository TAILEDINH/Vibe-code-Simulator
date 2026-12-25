import { isVietnameseLocale } from '../i18n/locales';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Calculator,
  CheckCircle2,
  Compass,
  Package,
  Target,
  Users,
  X,
} from 'lucide-react';
import { Locale } from '../i18n/types';
import { formatCurrency, formatExactCurrency, formatSignedCurrency } from '../i18n/format';
import { SkillId, SkillState } from '../types/game';
import {
  CORE_FEATURE_BY_ID,
  ProductBusinessStrategyPatch,
  ProductRecord,
  TARGET_AUDIENCE_BY_ID,
  buildProductRevenueTrace,
  computeConversionBreakdown,
  evaluateProductMarketFit,
  getActiveMonetizationModels,
} from '../core/products';
import { BusinessStrategySimulatorPanel } from './BusinessStrategySimulatorPanel';
import {
  CashInflowCompositionChart,
  ConversionAndCostChart,
  RollingRenewalRevenueChart,
} from './BusinessReportCharts';

export type ReportPeriod = 'daily' | 'monthly' | 'yearly';

interface BusinessReportModalProps {
  open: boolean;
  product: ProductRecord;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  locale: Locale;
  onClose: () => void;
  onApplyStrategy: (productId: string, patch: ProductBusinessStrategyPatch) => void;
  backLabel?: string;
  onBack?: () => void;
  secondaryNavLabel?: string;
  onSecondaryNav?: () => void;
  currentDay?: number;
  simEpochMs?: number;
}

export function BusinessReportModal({
  open,
  product,
  skills,
  reputation,
  locale,
  onClose,
  onApplyStrategy,
  backLabel,
  onBack,
  secondaryNavLabel,
  onSecondaryNav,
  currentDay,
  simEpochMs,
}: BusinessReportModalProps) {
  const isVi = isVietnameseLocale(locale);
  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const [section, setSection] = useState<'financials' | 'insights' | 'simulator'>('financials');

  const bm = product.businessMetrics;

  const pmf = useMemo(() => {
    return evaluateProductMarketFit({
      strategy: product.productStrategy,
      pricingUsd: bm?.pricingUsd ?? 0,
      qualityScore: product.qualityScore,
      usePlannedForPreview: false,
    });
  }, [product.productStrategy, bm?.pricingUsd, product.qualityScore]);

  const revenueTrace = useMemo(() => {
    return bm ? buildProductRevenueTrace(bm) : null;
  }, [bm]);

  const summary = useMemo(() => {
    if (!bm) return null;
    const history = bm.dailyHistory ?? [];
    const windowDays = period === 'daily' ? 1 : period === 'monthly' ? 30 : 365;
    const slice = history.slice(-windowDays);

    let newSubCash = 0;
    let renewCash = 0;
    let oneTimeCash = 0;
    let adCash = 0;
    let b2bCash = 0;
    let refunds = 0;
    let totalCash = 0;
    let opCost = 0;
    let mktCost = 0;

    if (slice.length > 0) {
      for (const pt of slice) {
        newSubCash += pt.newSubscriptionPaymentsUsd ?? 0;
        renewCash += pt.renewalPaymentsUsd ?? 0;
        oneTimeCash += pt.oneTimeRevenueUsd ?? 0;
        adCash += pt.adRevenueUsd ?? 0;
        b2bCash += pt.b2bRevenueUsd ?? 0;
        refunds += pt.refundsUsd ?? 0;
        totalCash += pt.cashCollectedUsd ?? pt.revenue ?? 0;
        opCost += pt.operatingCost ?? 0;
        mktCost += pt.marketingSpentUsd ?? 0;
      }
    } else if (period === 'daily') {
      newSubCash = bm.newSubscriptionPaymentsTodayUsd ?? 0;
      renewCash = bm.renewalPaymentsTodayUsd ?? 0;
      oneTimeCash = bm.oneTimeRevenueTodayUsd ?? 0;
      adCash = bm.adRevenueTodayUsd ?? 0;
      b2bCash = bm.b2bRevenueTodayUsd ?? 0;
      refunds = bm.refundsTodayUsd ?? 0;
      totalCash = bm.cashCollectedTodayUsd ?? bm.dailyRevenue;
      opCost = bm.dailyHostingCost + bm.dailyInfraCost + bm.dailyMaintenanceCost;
      mktCost = bm.dailyMarketingSpent;
    }

    const totalExpenses = opCost + mktCost;
    const netProfit = totalCash - totalExpenses;
    const conv =
      bm.conversionBreakdown ??
      computeConversionBreakdown({
        dailyVisitors: bm.dailyVisitors,
        dailySignups: bm.dailySignups ?? 0,
        activeUsers: bm.activeUsers,
        payingCustomers: bm.payingCustomers,
        newPaidToday: 0,
      });

    return {
      daysCovered: slice.length,
      newSubCash,
      renewCash,
      oneTimeCash,
      adCash,
      b2bCash,
      refunds,
      totalCash,
      opCost,
      mktCost,
      totalExpenses,
      netProfit,
      mrrUsd: bm.mrrUsd ?? 0,
      dailyRecognizedUsd: bm.dailyRecognizedRevenueUsd ?? 0,
      conv,
      activeModels: getActiveMonetizationModels(bm),
    };
  }, [bm, period]);

  if (!open || !bm || !summary || !revenueTrace) return null;

  const strat = product.productStrategy;
  const presetAudience =
    strat?.configured && strat.audienceId !== 'custom'
      ? TARGET_AUDIENCE_BY_ID[strat.audienceId]
      : null;

  const pmfBadgeColor = !pmf.configured
    ? {
        bg: 'var(--surface-secondary)',
        text: 'var(--text-secondary)',
        border: 'var(--border-default)',
      }
    : pmf.tier === 'strong'
    ? {
        bg: 'var(--status-success-bg)',
        text: 'var(--status-success-text)',
        border: 'var(--status-success-border)',
      }
    : pmf.tier === 'moderate'
    ? {
        bg: 'var(--status-warning-bg)',
        text: 'var(--status-warning-text)',
        border: 'var(--status-warning-border)',
      }
    : {
        bg: 'var(--status-danger-bg)',
        text: 'var(--status-danger-text)',
        border: 'var(--status-danger-border)',
      };

  const modalNode = (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Báo cáo Kinh doanh Chuyên sâu' : 'Product Business Report'}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
      data-testid="business-report-modal"
      data-product-id={product.productId}
    >
      <div
        style={{
          width: 'min(1040px, 96vw)',
          maxWidth: 1040,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 16,
          background: 'var(--surface-modal)',
          border: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '14px 18px',
            background: 'var(--surface-panel)',
            borderBottom: '1px solid var(--border-subtle)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <BarChart3 size={20} color="var(--status-success-text)" style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: 16.5,
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {isVi ? 'Báo cáo Kinh doanh Chuyên sâu' : 'Product Business Report'} — {product.title}
              </h2>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                {isVi
                  ? 'Phân tách rõ Tiền thực thu (Cash), Doanh thu định kỳ (MRR / 30), Phân tích PMF & Dự báo'
                  : 'Separates Actual Cash Collected, Monthly Recurring Revenue (MRR ÷ 30), PMF Insights & Forecasts'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {onBack && backLabel && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                data-testid="business-report-back-to-chat-btn"
                onClick={onBack}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <ArrowLeft size={14} />
                <span>{backLabel}</span>
              </button>
            )}
            {onSecondaryNav && secondaryNavLabel && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                data-testid="business-report-to-overview-btn"
                onClick={onSecondaryNav}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Package size={14} />
                <span>{secondaryNavLabel}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onClose}
              aria-label={isVi ? 'Đóng' : 'Close'}
              style={{ flexShrink: 0 }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Navigation Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            padding: '10px 18px',
            background: 'var(--surface-recessed)',
            borderBottom: '1px solid var(--border-subtle)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${section === 'financials' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setSection('financials')}
            >
              <BarChart3 size={13} />
              {isVi ? 'Báo cáo Thực tế (Actuals)' : 'Actual Financials'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${section === 'insights' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setSection('insights')}
              data-testid="open-report-insights-tab"
            >
              <Target size={13} />
              {isVi ? 'Phân tích Sản phẩm & PMF' : 'Product Insights & PMF'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${section === 'simulator' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setSection('simulator')}
              data-testid="open-report-simulator-tab"
            >
              <Compass size={13} />
              {isVi ? 'Mô phỏng Chiến lược & Dự báo' : 'Strategy Simulator & Forecast'}
            </button>
          </div>

          {section === 'financials' && (
            <div style={{ display: 'flex', gap: 5 }}>
              {(
                [
                  ['daily', isVi ? 'Ngày (Daily)' : 'Daily'],
                  ['monthly', isVi ? 'Tháng (30d)' : 'Monthly (30d)'],
                  ['yearly', isVi ? 'Năm (365d)' : 'Yearly (365d)'],
                ] as const
              ).map(([p, label]) => (
                <button
                  key={p}
                  type="button"
                  data-testid={`report-period-${p}`}
                  className={`btn btn-xs ${period === p ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setPeriod(p)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: section === 'simulator' ? '14px 18px 0' : '16px 18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {section === 'financials' ? (
            <>
              {/* Top KPI Strip: Cash Collected vs MRR vs Daily Recognized Revenue */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                <div
                  className="card"
                  style={{
                    padding: 12,
                    background: 'var(--status-success-bg)',
                    border: '1px solid var(--status-success-border)',
                  }}
                >
                  <div style={{ fontSize: 11, color: 'var(--status-success-text)', fontWeight: 800 }}>
                    {isVi ? 'TIỀN THỰC THU (CASH COLLECTED)' : 'CASH COLLECTED (ACTUAL)'}
                  </div>
                  <div
                    className="mono"
                    title={`+${formatExactCurrency(summary.totalCash, locale)}`}
                    style={{ fontSize: 20, fontWeight: 900, color: 'var(--status-success-text)', marginTop: 4 }}
                  >
                    +{formatCurrency(summary.totalCash, locale)}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {isVi
                      ? `Chỉ khoản này cộng vào số dư công ty (${summary.daysCovered || 1} ngày)`
                      : `Authoritative cash added to balance (${summary.daysCovered || 1}d window)`}
                  </div>
                </div>

                <div
                  className="card"
                  style={{
                    padding: 12,
                    background: 'var(--status-info-bg)',
                    border: '1px solid var(--status-info-border)',
                  }}
                >
                  <div style={{ fontSize: 11, color: 'var(--status-info-text)', fontWeight: 800 }}>
                    {isVi ? 'MRR (DOANH THU ĐỊNH KỲ THÁNG)' : 'MRR (MONTHLY RECURRING)'}
                  </div>
                  <div
                    className="mono"
                    title={formatExactCurrency(revenueTrace.mrrUsd, locale)}
                    style={{ fontSize: 20, fontWeight: 900, color: 'var(--status-info-text)', marginTop: 4 }}
                  >
                    {formatCurrency(revenueTrace.mrrUsd, locale)}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {isVi
                      ? `Ghi nhận/ngày (MRR ÷ 30): ${formatCurrency(revenueTrace.dailyRecognizedRevenueUsd, locale)}`
                      : `Daily recognized (MRR ÷ 30): ${formatCurrency(revenueTrace.dailyRecognizedRevenueUsd, locale)}`}
                  </div>
                </div>

                <div
                  className="card"
                  style={{
                    padding: 12,
                    background: 'var(--status-danger-bg)',
                    border: '1px solid var(--status-danger-border)',
                  }}
                >
                  <div style={{ fontSize: 11, color: 'var(--status-danger-text)', fontWeight: 800 }}>
                    {isVi ? 'TỔNG CHI PHÍ KỲ NÀY (−)' : 'PERIOD EXPENSES (−)'}
                  </div>
                  <div
                    className="mono"
                    title={`−${formatExactCurrency(summary.totalExpenses, locale)}`}
                    style={{ fontSize: 20, fontWeight: 900, color: 'var(--status-danger-text)', marginTop: 4 }}
                  >
                    −{formatCurrency(summary.totalExpenses, locale)}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {isVi ? 'Hạ tầng + Bảo trì + Marketing' : 'Hosting + Maintenance + Marketing'}
                  </div>
                </div>

                <div
                  className="card"
                  style={{
                    padding: 12,
                    background: 'var(--surface-panel)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 800 }}>
                    {isVi ? 'LÃI / LỖ RÒNG TIỀN MẶT' : 'NET CASH PROFIT'}
                  </div>
                  <div
                    className="mono"
                    title={`${summary.netProfit > 0 ? '+' : ''}${formatExactCurrency(summary.netProfit, locale)}`}
                    style={{
                      fontSize: 20,
                      fontWeight: 900,
                      color: summary.netProfit >= 0 ? 'var(--status-success-text)' : 'var(--status-danger-text)',
                      marginTop: 4,
                    }}
                  >
                    {formatSignedCurrency(summary.netProfit, locale)}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {isVi ? `Hòa vốn lũy kế: ${bm.breakEvenPct.toFixed(1)}%` : `Lifetime break-even: ${bm.breakEvenPct.toFixed(1)}%`}
                  </div>
                </div>
              </div>

              {/* Auditable Revenue Calculation Trace */}
              <div
                className="card"
                data-testid="revenue-calculation-trace"
                style={{
                  padding: 14,
                  background: 'var(--surface-panel)',
                  border: '1px solid var(--border-default)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calculator size={15} color="var(--status-info-text)" />
                    {isVi ? 'Truy vết Công thức Doanh thu & Khách trả phí' : 'Revenue Calculation Trace'}
                  </h3>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    <span>
                      {isVi ? 'Khách trả phí:' : 'Unique Paying:'}{' '}
                      <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                        {revenueTrace.uniquePayingCustomers}
                      </strong>
                    </span>
                    {revenueTrace.hasRecurring && (
                      <>
                        <span>
                          {isVi ? 'Gói đang hoạt động:' : 'Active Subs:'}{' '}
                          <strong className="mono" style={{ color: 'var(--status-success-text)' }}>
                            {revenueTrace.activePaidSubscriptions}
                          </strong>
                        </span>
                        {revenueTrace.pastDueSubscriptions > 0 && (
                          <span>
                            {isVi ? 'Quá hạn (chưa tính MRR):' : 'Past Due (excl. MRR):'}{' '}
                            <strong className="mono" style={{ color: 'var(--status-warning-text)' }}>
                              {revenueTrace.pastDueSubscriptions}
                            </strong>
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {revenueTrace.hasRecurring ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                    <div
                      style={{
                        padding: 10,
                        borderRadius: 10,
                        background: 'var(--surface-secondary)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        fontSize: 12,
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--status-info-text)' }}>
                        {isVi ? 'CÔNG THỨC MRR & GHI NHẬN NGÀY' : 'MRR & DAILY RECOGNIZED FORMULA'}
                      </div>
                      {revenueTrace.cohortsBreakdown.length === 0 ? (
                        <div style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>
                          {isVi ? 'Chưa có gói đăng ký định kỳ đang hoạt động.' : 'No active subscription cohorts yet.'}
                        </div>
                      ) : (
                        revenueTrace.cohortsBreakdown.map((line, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                            <span style={{ color: 'var(--text-secondary)' }}>
                              <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                                {line.subscriberCount}
                              </strong>{' '}
                              × {formatCurrency(line.unitPriceUsd, locale)}
                              {line.billingIntervalLabel === 'annual'
                                ? isVi
                                  ? '/năm (÷12)'
                                  : '/yr (÷12)'
                                : line.billingIntervalLabel === 'quarterly'
                                ? isVi
                                  ? '/quý (÷3)'
                                  : '/qtr (÷3)'
                                : isVi
                                ? '/tháng'
                                : '/mo'}
                            </span>
                            <strong className="mono" style={{ color: 'var(--status-info-text)' }}>
                              = {formatCurrency(line.mrrContributionUsd, locale)}/mo
                            </strong>
                          </div>
                        ))
                      )}
                      <div
                        style={{
                          borderTop: '1px solid var(--border-subtle)',
                          paddingTop: 6,
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontWeight: 700,
                        }}
                      >
                        <span style={{ color: 'var(--text-primary)' }}>
                          {isVi ? 'Ghi nhận/ngày = MRR ÷ 30:' : 'Daily Recognized = MRR ÷ 30:'}
                        </span>
                        <strong className="mono" style={{ color: 'var(--status-info-text)' }}>
                          {formatCurrency(revenueTrace.dailyRecognizedRevenueUsd, locale)}/d
                        </strong>
                      </div>
                    </div>

                    <RollingRenewalRevenueChart
                      metrics={bm}
                      currentDay={Math.max(1, bm.daysLive ?? 1)}
                      simEpochMs={simEpochMs ?? Date.UTC(2026, 5, 1) + (bm.daysLive ?? 0) * 86_400_000}
                      locale={locale}
                      isVi={isVi}
                    />
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {isVi
                      ? `Sản phẩm hiện không dùng gói đăng ký định kỳ (MRR = ${formatCurrency(0, locale)}). Toàn bộ doanh thu được ghi nhận theo tiền mặt thực thu từ Quảng cáo, Mua 1 lần hoặc Hợp đồng B2B.`
                      : `This product uses non-recurring monetization (MRR = ${formatCurrency(0, locale)}). Revenue is recorded directly on cash collection from Ads, One-Time purchases, or B2B deals.`}
                  </div>
                )}
              </div>

              {/* Compact Visual Cash Inflow Composition & Conversion/Actual Cost Charts */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 12 }}>
                <CashInflowCompositionChart
                  metrics={bm}
                  currentDay={Math.max(1, bm.daysLive ?? currentDay ?? 1)}
                  locale={locale}
                  isVi={isVi}
                  activeModelsLabel={summary.activeModels.join(' + ')}
                />
                <ConversionAndCostChart
                  metrics={bm}
                  locale={locale}
                  isVi={isVi}
                />
              </div>
            </>
          ) : section === 'insights' ? (
            /* Product Insights & Product-Market Fit Tab — strictly separated from Scenario Forecasts */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="product-insights-panel">
              {!strat?.configured ? (
                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: 'var(--surface-panel)',
                    border: '1px solid var(--border-default)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: 8,
                        background: 'var(--surface-secondary)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--text-primary)',
                        fontSize: 11.5,
                        fontWeight: 800,
                      }}
                    >
                      {isVi ? 'Chưa cấu hình (Not Configured)' : 'Not Configured'}
                    </span>
                    <strong style={{ color: 'var(--text-primary)', fontSize: 14 }}>
                      {isVi
                        ? 'Sản phẩm cũ chưa cấu hình Đối tượng Mục tiêu & Tính năng Cốt lõi có cấu trúc'
                        : 'Legacy product without structured Target Audience & Core Features'}
                    </strong>
                  </div>
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {isVi
                      ? 'Dữ liệu cũ được giữ nguyên minh bạch (không bịa đặt phân khúc). Sản phẩm đang vận hành theo hệ số cơ bản 1.0x. Các dự án mới tạo trong xưởng Phát triển Sản phẩm sẽ dùng hệ thống Đối tượng Mục tiêu, Tính năng Cốt lõi và điểm PMF thực tế.'
                      : 'Legacy saves remain truthfully marked Not Configured (no synthetic audience data invented). This product runs on neutral 1.0x market baselines. New projects created in Product Development use structured Target Audience, Core Features, and live PMF simulation.'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Top PMF Overview Strip */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        padding: 13,
                        borderRadius: 12,
                        background: 'var(--surface-panel)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Users size={13} color="var(--status-info-text)" />
                        {isVi ? 'ĐỐI TƯỢNG MỤC TIÊU' : 'TARGET AUDIENCE'}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', marginTop: 4 }}>
                        {presetAudience
                          ? isVi
                            ? presetAudience.nameVi
                            : presetAudience.nameEn
                          : strat.customAudience?.name ?? 'Custom Audience'}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                        {presetAudience
                          ? isVi
                            ? presetAudience.expectationsVi
                            : presetAudience.expectationsEn
                          : strat.customAudience?.painPoint}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: 13,
                        borderRadius: 12,
                        background: 'var(--surface-panel)',
                        border: `1px solid ${pmfBadgeColor.border}`,
                      }}
                    >
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 800 }}>
                        {isVi ? 'ĐIỂM PHÙ HỢP THỊ TRƯỜNG (PMF)' : 'PRODUCT-MARKET FIT (ACTUAL)'}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                        <span className="mono" style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary)' }}>
                          {pmf.score}/100
                        </span>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: 8,
                            background: pmfBadgeColor.bg,
                            color: pmfBadgeColor.text,
                            border: `1px solid ${pmfBadgeColor.border}`,
                            fontWeight: 800,
                            fontSize: 11.5,
                          }}
                        >
                          {pmf.tier === 'strong'
                            ? isVi
                              ? 'PMF Mạnh'
                              : 'Strong Fit'
                            : pmf.tier === 'moderate'
                            ? isVi
                              ? 'PMF Trung bình'
                              : 'Moderate Fit'
                            : isVi
                            ? 'PMF Yếu'
                            : 'Weak Fit'}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                        {isVi ? pmf.summaryVi : pmf.summaryEn}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: 13,
                        borderRadius: 12,
                        background: 'var(--surface-panel)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 800 }}>
                        {isVi ? 'TÁC ĐỘNG MÔ PHỎNG THỰC TẾ' : 'LIVE SIMULATION MULTIPLIERS'}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6, fontSize: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Visitor → Signup:</span>
                          <strong
                            className="mono"
                            style={{
                              color:
                                pmf.visitorToSignupMult >= 1
                                  ? 'var(--status-success-text)'
                                  : 'var(--status-danger-text)',
                            }}
                          >
                            {pmf.visitorToSignupMult.toFixed(2)}x
                          </strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Signup → Paid:</span>
                          <strong
                            className="mono"
                            style={{
                              color:
                                pmf.signupToPaidMult >= 1
                                  ? 'var(--status-success-text)'
                                  : 'var(--status-danger-text)',
                            }}
                          >
                            {pmf.signupToPaidMult.toFixed(2)}x
                          </strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>
                            {isVi ? 'Giữ chân / ngày:' : 'Daily Retention Δ:'}
                          </span>
                          <strong
                            className="mono"
                            style={{
                              color:
                                pmf.retentionDailyDelta >= 0
                                  ? 'var(--status-success-text)'
                                  : 'var(--status-danger-text)',
                            }}
                          >
                            {pmf.retentionDailyDelta >= 0 ? '+' : ''}
                            {(pmf.retentionDailyDelta * 100).toFixed(2)}%
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4 Transparent PMF Factors */}
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: 'var(--surface-panel)',
                      border: '1px solid var(--border-subtle)',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                      gap: 10,
                    }}
                  >
                    {[
                      {
                        label: isVi ? 'Khớp Tính năng – Khách hàng' : 'Audience–Feature Alignment',
                        val: pmf.factors.audienceFeatureAlignment,
                        color: 'var(--accent-emerald)',
                      },
                      {
                        label: isVi ? 'Phù hợp Giá vs Sẵn sàng chi' : 'Pricing Fit vs WTP',
                        val: pmf.factors.pricingFit,
                        color: 'var(--status-info-text)',
                      },
                      {
                        label: isVi ? 'Độ tập trung Giá trị Cốt lõi' : 'Value Prop Clarity',
                        val: pmf.factors.valuePropClarity,
                        color: 'var(--accent-purple)',
                      },
                      {
                        label: isVi ? 'Độ hoàn thiện Bàn giao QA' : 'Delivered Completeness',
                        val: pmf.factors.deliveryCompleteness,
                        color: 'var(--status-warning-text)',
                      },
                    ].map((f) => (
                      <div
                        key={f.label}
                        style={{
                          background: 'var(--surface-secondary)',
                          border: '1px solid var(--border-subtle)',
                          padding: 10,
                          borderRadius: 9,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-primary)', fontWeight: 700 }}>
                          <span>{f.label}</span>
                          <span className="mono">{f.val}/100</span>
                        </div>
                        <div style={{ height: 6, background: 'var(--surface-recessed)', borderRadius: 4, marginTop: 6, overflow: 'hidden' }}>
                          <div style={{ width: `${f.val}%`, height: '100%', background: f.color, borderRadius: 4 }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Delivered vs Unmet Needs & Customer Feedback Themes */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
                    <div
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        background: 'var(--surface-panel)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <h3 style={{ margin: '0 0 8px', fontSize: 13.5, fontWeight: 800, color: 'var(--status-success-text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <CheckCircle2 size={15} />
                        {isVi ? 'Tính năng Đã Bàn giao & Đáp ứng Nhu cầu' : 'Delivered Capabilities & Needs Met'}
                      </h3>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                        {strat.selectedFeatures.map((sf) => {
                          const spec = CORE_FEATURE_BY_ID[sf.featureId];
                          const isDelivered = strat.deliveredFeatureIds.includes(sf.featureId);
                          return (
                            <span
                              key={sf.featureId}
                              style={{
                                padding: '3px 9px',
                                borderRadius: 8,
                                fontSize: 11,
                                fontWeight: 700,
                                background: isDelivered
                                  ? 'var(--status-success-bg)'
                                  : 'var(--surface-secondary)',
                                border: `1px solid ${
                                  isDelivered
                                    ? 'var(--status-success-border)'
                                    : 'var(--border-default)'
                                }`,
                                color: isDelivered
                                  ? 'var(--status-success-text)'
                                  : 'var(--text-secondary)',
                              }}
                            >
                              {isDelivered ? '✓ ' : '○ '}
                              {spec ? (isVi ? spec.nameVi : spec.nameEn) : sf.featureId} ({sf.priority})
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        background: 'var(--surface-panel)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <h3 style={{ margin: '0 0 8px', fontSize: 13.5, fontWeight: 800, color: 'var(--status-warning-text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <AlertTriangle size={15} />
                        {isVi ? 'Nhu cầu Chưa Đáp ứng & Phản hồi Khách hàng' : 'Unmet Needs & Feedback Themes'}
                      </h3>
                      {(isVi ? pmf.unmetNeedsVi : pmf.unmetNeedsEn).length === 0 ? (
                        <div style={{ fontSize: 12, color: 'var(--status-success-text)' }}>
                          {isVi
                            ? 'Tất cả nhu cầu thiết yếu của đối tượng mục tiêu đã được đáp ứng tốt.'
                            : 'All essential target audience needs are currently well-covered.'}
                        </div>
                      ) : (
                        <ul style={{ margin: '0 0 8px', paddingLeft: 18, fontSize: 12, color: 'var(--status-warning-text)', lineHeight: 1.45 }}>
                          {(isVi ? pmf.unmetNeedsVi : pmf.unmetNeedsEn).map((u, idx) => (
                            <li key={idx}>{u}</li>
                          ))}
                        </ul>
                      )}
                      {(isVi ? pmf.feedbackThemesVi : pmf.feedbackThemesEn).length > 0 && (
                        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 7, fontSize: 11.5, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {(isVi ? pmf.feedbackThemesVi : pmf.feedbackThemesEn).map((th, idx) => (
                            <div key={idx}>• {th}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div style={{ flexShrink: 0 }}>
              <BusinessStrategySimulatorPanel
                product={product}
                skills={skills}
                reputation={reputation}
                locale={locale}
                onApplyStrategy={onApplyStrategy}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}
