import { useMemo, useState } from 'react';
import {
  BarChart3,
  Calculator,
  CheckCircle2,
  Clock,
  Layers,
  PieChart,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  STUDIO_CATEGORY_LABELS,
  buildFinancialReportingSnapshot,
  type ReportingPeriodGranularity,
} from '../core/finance';
import type { StudioIdeaCategory } from '../core/projects/ideaCatalog';
import { formatCurrency, formatExactCurrency, formatSignedCurrency } from '../i18n/format';
import { isVietnameseLocale } from '../i18n/locales';
import type { GameState } from '../types/game';
import {
  DonutCompositionChart,
  DualSeriesTrendChart,
  ProgressiveBracketChart,
  RankedHorizontalBarChart,
  TaxWaterfallChart,
} from './FinancialCharts';
import {
  InteractiveMetricTile,
  InteractiveMultiSeriesChart,
  METRIC_SERIES_COLORS,
  type MultiSeriesPoint,
} from './InteractiveMultiSeriesChart';
import { ToggleSwitch } from './ToggleSwitch';

type TaxSubTab = 'overview' | 'revenue' | 'expenses' | 'tax_report' | 'tax_history';

interface TaxPanelProps {
  state: GameState;
  onToggleAutoReserve: (enabled: boolean) => void;
}

const CHART_PALETTE = ['#06b6d4', '#8b5cf6', '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#14b8a6', '#f97316'];

export function CorporateTaxPanel({ state, onToggleAutoReserve }: TaxPanelProps) {
  const isVi = isVietnameseLocale(state.locale);
  const [subTab, setSubTab] = useState<TaxSubTab>('overview');
  const [granularity, setGranularity] = useState<ReportingPeriodGranularity>('quarterly');
  const [categoryFilter, setCategoryFilter] = useState<StudioIdeaCategory | 'all'>('all');
  const [productFilter, setProductFilter] = useState<string | 'all'>('all');
  const [expandedMetric, setExpandedMetric] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);

  const snapshot = useMemo(
    () =>
      buildFinancialReportingSnapshot({
        state,
        granularity,
        categoryFilter,
        productFilter,
      }),
    [state, granularity, categoryFilter, productFilter]
  );

  const financeSeriesPoints: MultiSeriesPoint[] = useMemo(() => {
    return snapshot.trendSeries.map((p) => ({
      label: p.label,
      day: p.endDay,
      values: {
        revenue: p.recognizedRevenueUsd,
        expenses: p.operatingExpensesUsd,
        profit: p.operatingProfitUsd,
        ai_spend: p.aiSpendUsd,
        tax_paid: p.taxPaidUsd,
      },
    }));
  }, [snapshot.trendSeries]);

  const tax = state.economy?.tax;
  if (!tax) return null;

  const wf = snapshot.taxWaterfall;
  const products = state.productRegistry ?? [];
  const categoriesPresent = Array.from(new Set(products.map((p) => p.category)));

  const subTabs: Array<{ id: TaxSubTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'overview', label: isVi ? 'Tổng quan' : 'Overview', icon: BarChart3 },
    { id: 'revenue', label: isVi ? 'Doanh thu' : 'Revenue', icon: TrendingUp },
    { id: 'expenses', label: isVi ? 'Chi phí' : 'Expenses', icon: TrendingDown },
    { id: 'tax_report', label: isVi ? 'Báo cáo Thuế' : 'Tax Report', icon: Calculator },
    { id: 'tax_history', label: isVi ? 'Lịch sử Kỳ thuế' : 'Tax History', icon: Clock },
  ];

  const periodOptions: Array<[ReportingPeriodGranularity, string]> = [
    ['monthly', isVi ? 'Tháng' : 'Monthly'],
    ['quarterly', isVi ? 'Quý' : 'Quarterly'],
    ['annual', isVi ? 'Năm' : 'Annual'],
    ['all', isVi ? 'Tất cả' : 'All'],
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="tax-panel">
      {/* Top Institutional Header Bar */}
      <div
        className="inset-panel"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          padding: '10px 14px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
              {isVi ? wf.jurisdiction.nameVi : wf.jurisdiction.nameEn}
            </strong>
            <span className="pill" style={{ fontSize: 10, background: 'rgba(245,158,11,0.14)', color: '#f59e0b', borderColor: 'rgba(245,158,11,0.3)' }}>
              {isVi ? `Kỳ #${wf.periodIndex + 1} · Còn ${wf.daysUntilSettlement} ngày` : `Period #${wf.periodIndex + 1} · ${wf.daysUntilSettlement}d left`}
            </span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
            {isVi
              ? `Quyết toán: Ngày ${wf.nextSettlementDay} (${wf.jurisdiction.periodType}) · Trung tâm Báo cáo Tài chính & Thuế`
              : `Next settlement: Day ${wf.nextSettlementDay} (${wf.jurisdiction.periodType}) · Financial Reporting & Tax Center`}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            {periodOptions.map(([p, label]) => (
              <button
                key={p}
                type="button"
                className={`btn btn-xs ${granularity === p ? 'btn-dev-primary' : 'btn-outline'}`}
                onClick={() => setGranularity(p)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
              {isVi ? 'Dự phòng thuế tự động' : 'Auto Tax Reserve'}
            </span>
            <ToggleSwitch
              checked={tax.autoReserveEnabled}
              onChange={() => onToggleAutoReserve(!tax.autoReserveEnabled)}
              label={isVi ? 'Tự động trích dự phòng thuế' : 'Automatic Tax Reserve'}
              stateLabel={tax.autoReserveEnabled ? 'ON' : 'OFF'}
              testId="auto-tax-reserve-toggle"
            />
          </div>
        </div>
      </div>

      {/* Internal Navigation Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {subTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              data-testid={`tax-subtab-${id}`}
              className={`btn btn-xs ${subTab === id ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setSubTab(id)}
            >
              <Icon size={12} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {(subTab === 'revenue' || subTab === 'expenses') && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value as StudioIdeaCategory | 'all');
                setProductFilter('all');
              }}
              aria-label={isVi ? 'Lọc danh mục sản phẩm' : 'Filter product category'}
              className="menu-text-input"
              style={{ fontSize: 11, padding: '4px 8px' }}
            >
              <option value="all">{isVi ? 'Tất cả danh mục' : 'All categories'}</option>
              {categoriesPresent.map((c) => (
                <option key={c} value={c}>
                  {isVi ? STUDIO_CATEGORY_LABELS[c].vi : STUDIO_CATEGORY_LABELS[c].en}
                </option>
              ))}
            </select>
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              aria-label={isVi ? 'Lọc sản phẩm' : 'Filter product'}
              className="menu-text-input"
              style={{ fontSize: 11, padding: '4px 8px' }}
            >
              <option value="all">{isVi ? 'Tất cả sản phẩm' : 'All products'}</option>
              {products
                .filter((p) => categoryFilter === 'all' || p.category === categoryFilter)
                .map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.title}
                  </option>
                ))}
            </select>
          </div>
        )}
      </div>

      {/* OVERVIEW TAB — Compact Numeric Default with Click-to-Expand Charts & Multi-Series Comparison */}
      {subTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {isVi
                ? 'Nhấn vào từng chỉ số để mở biểu đồ lịch sử riêng, hoặc bật so sánh nhiều đường.'
                : 'Click any metric tile to expand its dedicated chart, or open multi-series comparison.'}
            </span>
            <button
              type="button"
              data-testid="tax-compare-series-btn"
              className={`btn btn-xs ${compareOpen ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setCompareOpen((v) => !v)}
            >
              <BarChart3 size={12} />
              <span>{isVi ? (compareOpen ? 'Ẩn So sánh' : 'So sánh nhiều chỉ số') : compareOpen ? 'Hide Comparison' : 'Compare Series'}</span>
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 8 }}>
            <InteractiveMetricTile
              testId="metric-tile-revenue"
              label={isVi ? 'Doanh thu ghi nhận' : 'Recognized Revenue'}
              value={formatCurrency(snapshot.recognizedRevenueUsd, state.locale)}
              exactTitle={formatExactCurrency(snapshot.recognizedRevenueUsd, state.locale)}
              subText={
                snapshot.revenueGrowthPct !== null
                  ? `${snapshot.revenueGrowthPct >= 0 ? '+' : ''}${snapshot.revenueGrowthPct}% ${isVi ? 'so với kỳ trước' : 'vs prev'}`
                  : isVi ? 'Cần ≥ 2 kỳ' : 'Need ≥ 2 periods'
              }
              accentColor={METRIC_SERIES_COLORS.marketSpend}
              active={expandedMetric === 'revenue'}
              onClick={() => setExpandedMetric((prev) => (prev === 'revenue' ? null : 'revenue'))}
            />
            <InteractiveMetricTile
              testId="metric-tile-expenses"
              label={isVi ? 'Chi phí vận hành' : 'Operating Expenses'}
              value={formatCurrency(snapshot.operatingExpensesUsd, state.locale)}
              exactTitle={formatExactCurrency(snapshot.operatingExpensesUsd, state.locale)}
              subText={isVi ? `Khấu trừ: ${formatCurrency(snapshot.deductibleOperatingExpensesUsd, state.locale)}` : `Deductible: ${formatCurrency(snapshot.deductibleOperatingExpensesUsd, state.locale)}`}
              accentColor={METRIC_SERIES_COLORS.expense}
              active={expandedMetric === 'expenses'}
              onClick={() => setExpandedMetric((prev) => (prev === 'expenses' ? null : 'expenses'))}
            />
            <InteractiveMetricTile
              testId="metric-tile-profit"
              label={isVi ? 'Lợi nhuận hoạt động' : 'Operating Profit'}
              value={formatSignedCurrency(snapshot.operatingProfitUsd, state.locale)}
              exactTitle={formatExactCurrency(snapshot.operatingProfitUsd, state.locale)}
              subText={snapshot.operatingMarginPct !== null ? `${isVi ? 'Biên LN' : 'Margin'}: ${snapshot.operatingMarginPct}%` : '—'}
              accentColor={snapshot.operatingProfitUsd >= 0 ? METRIC_SERIES_COLORS.revenue : METRIC_SERIES_COLORS.expense}
              active={expandedMetric === 'profit'}
              onClick={() => setExpandedMetric((prev) => (prev === 'profit' ? null : 'profit'))}
            />
            <InteractiveMetricTile
              testId="metric-tile-taxable"
              label={isVi ? 'Lợi nhuận chịu thuế' : 'Taxable Profit'}
              value={formatCurrency(wf.taxableProfitUsd, state.locale)}
              exactTitle={formatExactCurrency(wf.taxableProfitUsd, state.locale)}
              subText={isVi ? `Lỗ KC: ${formatCurrency(wf.lossCarryforwardEndingUsd, state.locale)}` : `Loss CF: ${formatCurrency(wf.lossCarryforwardEndingUsd, state.locale)}`}
              accentColor={METRIC_SERIES_COLORS.competitor}
              active={expandedMetric === 'taxable'}
              onClick={() => setExpandedMetric((prev) => (prev === 'taxable' ? null : 'taxable'))}
            />
            <InteractiveMetricTile
              testId="metric-tile-tax-due"
              label={isVi ? 'Thuế tạm tính / phải nộp' : 'Estimated Tax Liability'}
              value={formatCurrency(wf.totalTaxLiabilityUsd, state.locale)}
              exactTitle={formatExactCurrency(wf.totalTaxLiabilityUsd, state.locale)}
              subText={isVi ? `Đã nộp: ${formatCurrency(wf.totalTaxPaidAllTimeUsd, state.locale)}` : `Paid all-time: ${formatCurrency(wf.totalTaxPaidAllTimeUsd, state.locale)}`}
              accentColor={METRIC_SERIES_COLORS.tax}
              active={expandedMetric === 'tax_due'}
              onClick={() => setExpandedMetric((prev) => (prev === 'tax_due' ? null : 'tax_due'))}
            />
            <InteractiveMetricTile
              testId="metric-tile-tax-reserve"
              label={isVi ? 'Quỹ dự phòng / Còn thiếu' : 'Tax Reserve / Remaining'}
              value={formatCurrency(wf.taxReserveUsd, state.locale)}
              exactTitle={formatExactCurrency(wf.taxReserveUsd, state.locale)}
              subText={
                wf.remainingCashDueUsd > 0
                  ? `${isVi ? 'Còn thiếu' : 'Remaining'}: ${formatCurrency(wf.remainingCashDueUsd, state.locale)}`
                  : isVi ? 'Đã dự phòng đủ' : 'Fully reserved'
              }
              accentColor={METRIC_SERIES_COLORS.customers}
              active={expandedMetric === 'tax_reserve'}
              onClick={() => setExpandedMetric((prev) => (prev === 'tax_reserve' ? null : 'tax_reserve'))}
            />
            <InteractiveMetricTile
              testId="metric-tile-rate"
              label={isVi ? 'Thuế suất thực tế / biên' : 'Effective / Marginal Rate'}
              value={`${(wf.effectiveRate * 100).toFixed(1)}% / ${(wf.marginalRate * 100).toFixed(0)}%`}
              subText={isVi ? 'Lũy tiến từng phần' : 'Progressive brackets'}
              accentColor={METRIC_SERIES_COLORS.tax}
              active={expandedMetric === 'rate'}
              onClick={() => setExpandedMetric((prev) => (prev === 'rate' ? null : 'rate'))}
            />
            <InteractiveMetricTile
              testId="metric-tile-cash"
              label={isVi ? 'Tổng tiền mặt (gồm quỹ)' : 'Net Cash Position'}
              value={formatCurrency(snapshot.netCashPositionUsd, state.locale)}
              exactTitle={formatExactCurrency(snapshot.netCashPositionUsd, state.locale)}
              subText={isVi ? `Khả dụng: ${formatCurrency(state.money, state.locale)}` : `Operating: ${formatCurrency(state.money, state.locale)}`}
              accentColor={METRIC_SERIES_COLORS.revenue}
              active={expandedMetric === 'cash'}
              onClick={() => setExpandedMetric((prev) => (prev === 'cash' ? null : 'cash'))}
            />
          </div>

          {/* Lazy-mounted Individual Metric Chart */}
          {expandedMetric === 'revenue' && (
            <InteractiveMultiSeriesChart
              testId="expanded-chart-revenue"
              title={isVi ? 'Lịch sử Doanh thu ghi nhận' : 'Recognized Revenue Trend'}
              subtitle={isVi ? 'Dữ liệu thực tế từ sổ cái' : 'Actual ledger observations'}
              points={financeSeriesPoints}
              series={[{ id: 'revenue', label: isVi ? 'Doanh thu' : 'Revenue', color: METRIC_SERIES_COLORS.marketSpend, unit: 'currency', renderKind: 'line', origin: 'actual' }]}
              locale={state.locale}
              isVi={isVi}
              onClose={() => setExpandedMetric(null)}
            />
          )}
          {expandedMetric === 'expenses' && (
            <DonutCompositionChart
              title={isVi ? 'Cơ cấu Chi phí (AI vs Vận hành khác)' : 'Cost Structure (AI vs Other Operating)'}
              slices={[
                { id: 'ai', label: isVi ? 'Chi phí AI (API + Gói)' : 'AI Spend (API + Plans)', value: snapshot.aiSpendTotalUsd, color: '#8b5cf6' },
                { id: 'other', label: isVi ? 'Chi phí vận hành khác' : 'Other Operating Costs', value: snapshot.otherOperatingSpendUsd, color: '#f59e0b' },
              ]}
              centerLabel={isVi ? 'Tổng chi' : 'Total Cost'}
              locale={state.locale}
              emptyText={isVi ? 'Chưa phát sinh chi phí.' : 'No operating expenses recorded.'}
            />
          )}
          {(expandedMetric === 'profit' || expandedMetric === 'cash') && (
            <DualSeriesTrendChart
              title={isVi ? 'Doanh thu vs Chi phí & Lợi nhuận hoạt động' : 'Revenue vs Expenses & Operating Profit'}
              subtitle={isVi ? 'Dữ liệu thực tế từ sổ cái tài chính' : 'Actual ledger records'}
              points={snapshot.trendSeries.map((p) => ({
                label: p.label,
                seriesA: p.recognizedRevenueUsd,
                seriesB: p.operatingExpensesUsd,
                seriesC: p.operatingProfitUsd,
              }))}
              labelA={isVi ? 'Doanh thu' : 'Revenue'}
              labelB={isVi ? 'Chi phí' : 'Expenses'}
              labelC={isVi ? 'Lợi nhuận HĐ' : 'Operating Profit'}
              colorA="#06b6d4"
              colorB="#ef4444"
              colorC="#10b981"
              locale={state.locale}
              emptyText={isVi ? 'Chưa có giao dịch sổ cái nào.' : 'No ledger transactions recorded yet.'}
            />
          )}
          {(expandedMetric === 'taxable' || expandedMetric === 'tax_due' || expandedMetric === 'tax_reserve' || expandedMetric === 'rate') && (
            <TaxWaterfallChart
              title={isVi ? 'Tóm tắt Nghĩa vụ Thuế kỳ hiện tại' : 'Current Period Tax Summary'}
              steps={[
                { id: 'rev', label: isVi ? 'Doanh thu chịu thuế' : 'Taxable Revenue', amount: wf.recognizedRevenueUsd, kind: 'start', color: '#06b6d4' },
                { id: 'exp', label: isVi ? 'Chi phí được khấu trừ' : 'Deductible Expenses', amount: wf.deductibleExpensesUsd, kind: 'subtract', color: '#ef4444' },
                { id: 'taxable', label: isVi ? 'Lợi nhuận chịu thuế' : 'Taxable Profit', amount: wf.taxableProfitUsd, kind: 'total', color: '#8b5cf6' },
                { id: 'due', label: isVi ? 'Thuế tạm tính' : 'Estimated Tax Due', amount: wf.totalTaxLiabilityUsd, kind: 'total', color: '#f59e0b' },
              ]}
              locale={state.locale}
            />
          )}

          {/* Multi-Series Comparison Chart (independent toggles + mixed render types) */}
          {compareOpen && (
            <InteractiveMultiSeriesChart
              testId="financial-multi-series-chart"
              title={isVi ? 'So sánh Sức khỏe Tài chính (Đa chỉ số)' : 'Company Financial Health Comparison'}
              subtitle={isVi ? 'Bật/tắt từng đường độc lập trên cùng trục thời gian thực tế' : 'Toggle individual series independently across observed periods'}
              points={financeSeriesPoints}
              series={[
                { id: 'revenue', label: isVi ? 'Doanh thu' : 'Revenue', color: METRIC_SERIES_COLORS.marketSpend, unit: 'currency', renderKind: 'bar', origin: 'actual', defaultVisible: true },
                { id: 'expenses', label: isVi ? 'Chi phí HĐ' : 'Operating Expenses', color: METRIC_SERIES_COLORS.expense, unit: 'currency', renderKind: 'line', origin: 'actual', defaultVisible: true },
                { id: 'profit', label: isVi ? 'Lợi nhuận HĐ' : 'Operating Profit', color: METRIC_SERIES_COLORS.revenue, unit: 'currency', renderKind: 'line', origin: 'actual', defaultVisible: true },
                { id: 'ai_spend', label: isVi ? 'Chi phí AI' : 'AI Spend', color: METRIC_SERIES_COLORS.competitor, unit: 'currency', renderKind: 'line', origin: 'actual', defaultVisible: false },
                { id: 'tax_paid', label: isVi ? 'Thuế đã nộp' : 'Tax Paid', color: METRIC_SERIES_COLORS.tax, unit: 'currency', renderKind: 'line', origin: 'actual', defaultVisible: false },
              ]}
              locale={state.locale}
              isVi={isVi}
              onClose={() => setCompareOpen(false)}
            />
          )}
        </div>
      )}

      {/* REVENUE TAB */}
      {subTab === 'revenue' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Reconciliation Check Bar */}
          <div className="inset-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 11 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: Math.abs(snapshot.reconciliationDeltaUsd) < 0.02 ? '#10b981' : '#ef4444', fontWeight: 700 }}>
              <CheckCircle2 size={14} />
              {isVi ? 'Đối soát sổ cái doanh thu:' : 'Ledger Revenue Reconciliation:'}
            </span>
            <span className="mono" style={{ color: 'var(--text-secondary)' }}>
              {isVi ? 'Sản phẩm' : 'Products'}: <strong>{formatCurrency(snapshot.productRevenueTotalUsd, state.locale)}</strong>
              {' + '}
              {isVi ? 'Ngoài SP (Công việc/Khác)' : 'Non-Product (Work/Other)'}: <strong>{formatCurrency(snapshot.nonProductRevenueUsd, state.locale)}</strong>
              {' = '}
              <strong style={{ color: '#06b6d4' }}>{formatCurrency(snapshot.recognizedRevenueUsd, state.locale)}</strong>
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 10 }}>
            <RankedHorizontalBarChart
              title={isVi ? 'Doanh thu theo Sản phẩm' : 'Revenue by Product'}
              subtitle={isVi ? 'Xếp hạng theo doanh thu ghi nhận thực tế từ sổ cái' : 'Ranked by recognized revenue attributed in ledger'}
              items={snapshot.productRevenueRows.map((row, idx) => ({
                id: row.productId,
                label: row.title,
                subLabel: isVi ? STUDIO_CATEGORY_LABELS[row.category].vi : STUDIO_CATEGORY_LABELS[row.category].en,
                value: row.recognizedRevenueUsd,
                secondaryValue: row.hasReliableCostAttribution ? (row.grossProfitUsd ?? undefined) : undefined,
                secondaryLabel: isVi ? 'LN gộp trực tiếp' : 'Direct Gross Profit',
                color: CHART_PALETTE[idx % CHART_PALETTE.length],
                secondaryColor: '#10b981',
              }))}
              locale={state.locale}
              emptyText={isVi ? 'Chưa có doanh thu sản phẩm trong kỳ này.' : 'No product revenue recorded in this period.'}
              showSecondary={snapshot.productRevenueRows.some((r) => r.hasReliableCostAttribution)}
              primaryLegendLabel={isVi ? 'Doanh thu' : 'Revenue'}
              secondaryLegendLabel={isVi ? 'LN trực tiếp' : 'Direct Profit'}
            />

            <RankedHorizontalBarChart
              title={isVi ? 'Doanh thu theo Danh mục' : 'Revenue by Product Category'}
              subtitle={isVi ? 'Tổng hợp chính xác theo danh mục Studio thực tế' : 'Aggregated by real StudioIdeaCategory values'}
              items={snapshot.categoryRevenueRows.map((row, idx) => ({
                id: row.category,
                label: isVi ? row.labelVi : row.labelEn,
                subLabel: `${row.productCount} ${isVi ? 'SP' : 'prod'}`,
                value: row.recognizedRevenueUsd,
                color: '#8b5cf6',
                secondaryColor: CHART_PALETTE[idx % CHART_PALETTE.length],
              }))}
              locale={state.locale}
              emptyText={isVi ? 'Chưa có dữ liệu doanh thu theo danh mục.' : 'No category revenue data yet.'}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
            <DonutCompositionChart
              title={isVi ? 'Tỷ trọng Cơ cấu Doanh thu' : 'Revenue Composition'}
              subtitle={isVi ? 'Bao gồm doanh thu từng sản phẩm và thu nhập ngoài SP' : 'Includes product streams and non-product work income'}
              slices={[
                ...snapshot.productRevenueRows.map((r, i) => ({
                  id: r.productId,
                  label: r.title,
                  value: r.recognizedRevenueUsd,
                  color: CHART_PALETTE[i % CHART_PALETTE.length],
                })),
                ...(snapshot.nonProductRevenueUsd > 0
                  ? [{ id: 'non_prod', label: isVi ? 'Công việc / Khác' : 'Work / Non-Product', value: snapshot.nonProductRevenueUsd, color: '#64748b' }]
                  : []),
              ]}
              centerLabel={isVi ? 'Tổng DT' : 'Total Rev'}
              locale={state.locale}
              emptyText={isVi ? 'Chưa có doanh thu.' : 'No recognized revenue yet.'}
            />

            <DualSeriesTrendChart
              title={isVi ? 'Xu hướng Doanh thu theo thời gian' : 'Revenue Over Time'}
              points={snapshot.trendSeries.map((p) => ({
                label: p.label,
                seriesA: p.recognizedRevenueUsd,
                seriesB: p.operatingProfitUsd,
              }))}
              labelA={isVi ? 'Doanh thu' : 'Revenue'}
              labelB={isVi ? 'Lợi nhuận HĐ' : 'Operating Profit'}
              colorA="#06b6d4"
              colorB="#10b981"
              locale={state.locale}
              emptyText={isVi ? 'Chưa có lịch sử doanh thu.' : 'No revenue history recorded yet.'}
              mode="line_area"
            />
          </div>

          {snapshot.productRevenueRows.length > 0 && (
            <div className="inset-panel" style={{ overflowX: 'auto' }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, marginBottom: 8 }}>
                {isVi ? 'Bảng Phân tích Hiệu quả Sản phẩm' : 'Product Revenue & Profitability Table'}
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                    <th style={{ padding: '6px 8px' }}>{isVi ? 'Sản phẩm' : 'Product'}</th>
                    <th style={{ padding: '6px 8px' }}>{isVi ? 'Danh mục' : 'Category'}</th>
                    <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Doanh thu' : 'Revenue'}</th>
                    <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Chi phí trực tiếp' : 'Direct Cost'}</th>
                    <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'LN gộp' : 'Gross Profit'}</th>
                    <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Tỷ trọng' : 'Share'}</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.productRevenueRows.map((row) => (
                    <tr key={row.productId} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                      <td style={{ padding: '6px 8px', fontWeight: 700 }}>{row.title}</td>
                      <td style={{ padding: '6px 8px', color: 'var(--text-secondary)' }}>
                        {isVi ? STUDIO_CATEGORY_LABELS[row.category].vi : STUDIO_CATEGORY_LABELS[row.category].en}
                      </td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: '#06b6d4', fontWeight: 700 }}>
                        {formatCurrency(row.recognizedRevenueUsd, state.locale)}
                      </td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: 'var(--text-secondary)' }}>
                        {row.hasReliableCostAttribution ? formatCurrency(row.directAttributableCostUsd, state.locale) : (isVi ? 'Chưa phân bổ' : 'Unattributed')}
                      </td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: row.grossProfitUsd !== null ? (row.grossProfitUsd >= 0 ? '#10b981' : '#ef4444') : 'var(--text-muted)' }}>
                        {row.grossProfitUsd !== null ? `${formatSignedCurrency(row.grossProfitUsd, state.locale)} (${row.marginPct ?? 0}%)` : '—'}
                      </td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                        {row.shareOfCompanyRevenuePct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* EXPENSES TAB */}
      {subTab === 'expenses' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
            <RankedHorizontalBarChart
              title={isVi ? 'Phân tích Chi phí theo Nhóm' : 'Operating Expense Breakdown'}
              subtitle={isVi ? 'Lấy trực tiếp từ danh mục giao dịch sổ cái (không đúp prepaid credit)' : 'Derived directly from ledger categories (no double-counted prepaid top-ups)'}
              items={snapshot.expenseRows.map((row) => ({
                id: row.groupId,
                label: isVi ? row.labelVi : row.labelEn,
                subLabel: `${row.sharePct}% · ${row.txCount} tx`,
                value: row.amountUsd,
                color: row.isAiCost ? '#8b5cf6' : '#ef4444',
              }))}
              locale={state.locale}
              emptyText={isVi ? 'Chưa có chi phí nào trong kỳ này.' : 'No expenses recorded in this period.'}
            />
            <DonutCompositionChart
              title={isVi ? 'Chi tiêu AI so với Chi phí khác' : 'AI Spending vs Other Operating Costs'}
              subtitle={isVi ? `Tỷ trọng AI: ${snapshot.aiShareOfSpendPct}% tổng chi phí` : `AI share: ${snapshot.aiShareOfSpendPct}% of total operating spend`}
              slices={snapshot.expenseRows.map((r, i) => ({
                id: r.groupId,
                label: isVi ? r.labelVi : r.labelEn,
                value: r.amountUsd,
                color: r.isAiCost ? '#8b5cf6' : CHART_PALETTE[i % CHART_PALETTE.length],
              }))}
              centerLabel={isVi ? 'Tổng chi' : 'Total Exp'}
              locale={state.locale}
              emptyText={isVi ? 'Chưa có dữ liệu chi phí.' : 'No expense data yet.'}
            />
          </div>

          <DualSeriesTrendChart
            title={isVi ? 'Xu hướng Chi tiêu AI vs Chi phí vận hành khác' : 'AI Spend vs Other Operating Costs Trend'}
            points={snapshot.trendSeries.map((p) => ({
              label: p.label,
              seriesA: p.aiSpendUsd,
              seriesB: p.otherSpendUsd,
            }))}
            labelA={isVi ? 'Chi phí AI' : 'AI Spend'}
            labelB={isVi ? 'Chi phí khác' : 'Other Costs'}
            colorA="#8b5cf6"
            colorB="#f59e0b"
            locale={state.locale}
            emptyText={isVi ? 'Chưa có lịch sử chi phí.' : 'No expense history yet.'}
          />

          <div className="inset-panel" style={{ overflowX: 'auto' }}>
            <div style={{ fontSize: 12.5, fontWeight: 800, marginBottom: 8 }}>
              {isVi ? 'Chi tiết Khấu trừ Thuế theo Nhóm Chi phí' : 'Expense Tax Deductibility Table'}
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <th style={{ padding: '6px 8px' }}>{isVi ? 'Nhóm chi phí' : 'Category Group'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Tổng chi' : 'Total'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Được khấu trừ' : 'Deductible'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Không khấu trừ' : 'Non-Deductible'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Tỷ trọng' : 'Share'}</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.expenseRows.map((row) => (
                  <tr key={row.groupId} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 700 }}>
                      {isVi ? row.labelVi : row.labelEn}
                      {row.isAiCost && (
                        <span className="pill" style={{ marginLeft: 6, fontSize: 9, background: 'rgba(139,92,246,0.16)', color: '#8b5cf6' }}>AI</span>
                      )}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>
                      {formatCurrency(row.amountUsd, state.locale)}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: '#10b981' }}>
                      {formatCurrency(row.deductibleUsd, state.locale)}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: row.nonDeductibleUsd > 0 ? '#f59e0b' : 'var(--text-muted)' }}>
                      {formatCurrency(row.nonDeductibleUsd, state.locale)}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.sharePct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAX REPORT TAB */}
      {subTab === 'tax_report' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <TaxWaterfallChart
            title={isVi ? 'Thác tính Thuế Thu nhập Doanh nghiệp (Kỳ hiện tại)' : 'Corporate Income Tax Calculation Waterfall'}
            steps={[
              { id: 'rev', label: isVi ? '1. Doanh thu ghi nhận' : '1. Recognized Revenue', amount: wf.recognizedRevenueUsd, kind: 'start', color: '#06b6d4' },
              { id: 'exp', label: isVi ? '2. Chi phí được khấu trừ' : '2. Deductible Expenses', amount: wf.deductibleExpensesUsd, kind: 'subtract', color: '#ef4444' },
              { id: 'loss', label: isVi ? '3. Lỗ kết chuyển áp dụng' : '3. Loss Carryforward Applied', amount: wf.lossCarryforwardAppliedUsd, kind: 'subtract', color: '#8b5cf6' },
              { id: 'taxable', label: isVi ? '4. Lợi nhuận chịu thuế' : '4. Taxable Profit', amount: wf.taxableProfitUsd, kind: 'total', color: '#3b82f6' },
              { id: 'tax', label: isVi ? '5. Thuế lũy tiến phát sinh' : '5. Accrued Progressive Tax', amount: wf.corporateTaxUsd, kind: 'add', color: '#f59e0b' },
              { id: 'fee', label: isVi ? '6. Phí tuân thủ kỳ thuế' : '6. Compliance Fee', amount: wf.complianceFeeUsd, kind: 'add', color: '#f59e0b' },
              { id: 'total_liab', label: isVi ? '7. Tổng nghĩa vụ thuế' : '7. Total Tax Liability', amount: wf.totalTaxLiabilityUsd, kind: 'total', color: '#f59e0b' },
              { id: 'reserve', label: isVi ? '8. Quỹ dự phòng đang giữ' : '8. Tax Reserve Held', amount: wf.taxReserveUsd, kind: 'subtract', color: '#10b981' },
              { id: 'due', label: isVi ? '9. Tiền mặt cần trả thêm' : '9. Remaining Cash Due', amount: wf.remainingCashDueUsd, kind: 'total', color: wf.remainingCashDueUsd > 0 ? '#ef4444' : '#10b981' },
            ]}
            locale={state.locale}
          />

          <ProgressiveBracketChart
            title={isVi ? 'Biểu thuế Lũy tiến từng phần (Marginal vs Effective)' : 'Progressive Marginal Tax Brackets'}
            brackets={wf.jurisdiction.brackets}
            filledLines={wf.bracketLines}
            marginalRate={wf.marginalRate}
            effectiveRate={wf.effectiveRate}
            locale={state.locale}
            isVi={isVi}
          />

          <div className="inset-panel" style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'flex', gap: 10, alignItems: 'center' }}>
            <Layers size={15} color="#06b6d4" style={{ flexShrink: 0 }} />
            <span>
              {isVi
                ? 'Quy tắc kế toán: Bật/tắt Tự động trích dự phòng thuế chỉ ảnh hưởng việc tách tiền mặt nội bộ sang Quỹ dự phòng — KHÔNG làm thay đổi nghĩa vụ thuế phải nộp cuối kỳ. Giải ngân khoản vay, trả gốc vay và nạp tín dụng API trả trước đều được loại trừ khỏi lợi nhuận chịu thuế.'
                : 'Accounting rule: Toggling Automatic Tax Reserve only transfers operating cash into a restricted reserve — it does NOT change your actual tax liability. Loan disbursements, principal repayments, and prepaid API deposits are strictly excluded from taxable profit.'}
            </span>
          </div>
        </div>
      )}

      {/* TAX HISTORY TAB */}
      {subTab === 'tax_history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="inset-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 12 }}>
            <div>
              <strong>{isVi ? 'Hạn quyết toán tiếp theo' : 'Upcoming Settlement Deadline'}</strong>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {isVi
                  ? `Kỳ #${wf.periodIndex + 1} · Ngày ${wf.nextSettlementDay} (còn ${wf.daysUntilSettlement} ngày)`
                  : `Period #${wf.periodIndex + 1} · Day ${wf.nextSettlementDay} (${wf.daysUntilSettlement} days remaining)`}
              </div>
            </div>
            <span className="mono" style={{ fontWeight: 900, color: '#f59e0b' }}>
              {formatCurrency(wf.totalTaxLiabilityUsd, state.locale)}
            </span>
          </div>

          {snapshot.taxHistoryPoints.length === 0 ? (
            <div className="inset-panel" style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--text-muted)', fontSize: 12 }}>
              <PieChart size={22} style={{ marginBottom: 6, opacity: 0.6 }} />
              <div>
                {isVi
                  ? `Chưa có kỳ quyết toán nào hoàn tất. Kỳ đầu tiên sẽ quyết toán vào Ngày ${wf.nextSettlementDay}.`
                  : `No settled tax periods yet. Your first settlement occurs on Day ${wf.nextSettlementDay}.`}
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
                <DualSeriesTrendChart
                  title={isVi ? 'Lợi nhuận chịu thuế & Thuế đã nộp' : 'Taxable Profit vs Total Tax Settled'}
                  points={snapshot.taxHistoryPoints.map((h) => ({
                    label: h.label,
                    seriesA: h.taxableProfitUsd,
                    seriesB: h.totalTaxUsd,
                  }))}
                  labelA={isVi ? 'LN chịu thuế' : 'Taxable Profit'}
                  labelB={isVi ? 'Tổng thuế' : 'Tax Accrued'}
                  colorA="#8b5cf6"
                  colorB="#f59e0b"
                  locale={state.locale}
                  emptyText={isVi ? 'Chưa có lịch sử.' : 'No history yet.'}
                />
                <DualSeriesTrendChart
                  title={isVi ? 'Thuế suất thực tế theo kỳ (%)' : 'Historical Effective Tax Rate (%)'}
                  points={snapshot.taxHistoryPoints.map((h) => ({
                    label: h.label,
                    seriesA: h.effectiveRatePct,
                    seriesB: 0,
                  }))}
                  labelA={isVi ? 'Thuế suất thực tế' : 'Effective Rate'}
                  labelB="0%"
                  colorA="#06b6d4"
                  colorB="transparent"
                  locale={state.locale}
                  emptyText={isVi ? 'Chưa có lịch sử.' : 'No history yet.'}
                  mode="line_area"
                  valueFormat="percent"
                />
              </div>

              <div className="inset-panel" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
                  <thead>
                    <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                      <th style={{ padding: '6px 8px' }}>{isVi ? 'Kỳ' : 'Period'}</th>
                      <th style={{ padding: '6px 8px' }}>{isVi ? 'Ngày QT' : 'Settled'}</th>
                      <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'LN chịu thuế' : 'Taxable Profit'}</th>
                      <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Tổng thuế' : 'Tax'}</th>
                      <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Từ quỹ DP' : 'Reserve Used'}</th>
                      <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Trả tiền mặt' : 'Cash Paid'}</th>
                      <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'TS thực tế' : 'Eff. Rate'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.taxHistoryPoints.map((h) => (
                      <tr key={h.periodIndex} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                        <td style={{ padding: '6px 8px', fontWeight: 700 }}>{h.label}</td>
                        <td className="mono" style={{ padding: '6px 8px', color: 'var(--text-secondary)' }}>
                          {isVi ? `Ngày ${h.settledAtDay}` : `Day ${h.settledAtDay}`}
                        </td>
                        <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                          {formatCurrency(h.taxableProfitUsd, state.locale)}
                        </td>
                        <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: '#f59e0b', fontWeight: 700 }}>
                          {formatCurrency(h.totalTaxUsd + h.complianceFeeUsd, state.locale)}
                        </td>
                        <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: '#10b981' }}>
                          {formatCurrency(h.reservedUsedUsd, state.locale)}
                        </td>
                        <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                          {formatCurrency(h.cashPaidUsd, state.locale)}
                        </td>
                        <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: '#06b6d4' }}>
                          {h.effectiveRatePct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
