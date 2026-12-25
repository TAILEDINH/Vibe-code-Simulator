import { useMemo, useState } from 'react';
import { Award, BarChart3, Info, Layers, Target } from 'lucide-react';
import {
  MARKET_SHARE_PERIOD_SPEC,
  buildProductMarketShareSnapshot,
  type MarketSharePeriod,
} from '../core/economy/marketShareEngine';
import type { ProductRecord } from '../core/products/productRegistry';
import { formatCompactNumber, formatCurrency } from '../i18n/format';
import { isVietnameseLocale } from '../i18n/locales';
import type { GameState } from '../types/game';
import {
  MarketDistributionDonutChart,
  MarketShareHistoryLineChart,
} from './MarketShareCharts';
import {
  InteractiveMetricTile,
  InteractiveMultiSeriesChart,
  METRIC_SERIES_COLORS,
  type MultiSeriesPoint,
} from './InteractiveMultiSeriesChart';

interface ProductMarketPositionPanelProps {
  state: GameState;
  product: ProductRecord;
}

const PERIOD_OPTIONS: MarketSharePeriod[] = ['monthly', 'quarterly', 'annual', 'trailing_12m'];

export function ProductMarketPositionPanel({
  state,
  product,
}: ProductMarketPositionPanelProps) {
  const isVi = isVietnameseLocale(state.locale);
  const [period, setPeriod] = useState<MarketSharePeriod>('monthly');
  const [showCompareChart, setShowCompareChart] = useState(false);

  const snapshot = useMemo(
    () => buildProductMarketShareSnapshot({ state, product, period }),
    [state, product, period]
  );

  const multiSeriesPoints: MultiSeriesPoint[] = useMemo(() => {
    return snapshot.trendPoints.map((pt) => {
      const compSum = Object.values(pt.competitorSharesPct ?? {}).reduce((s, n) => s + n, 0);
      const estPlayerRev = (pt.relevantMarketSpendingUsd * pt.playerSharePct) / 100;
      const estCompRev = (pt.relevantMarketSpendingUsd * compSum) / 100;
      return {
        label: pt.label,
        day: pt.day,
        values: {
          market_spend: Math.round(pt.relevantMarketSpendingUsd),
          player_rev: Math.round(estPlayerRev),
          comp_rev: Math.round(estCompRev),
          share_pct: pt.playerSharePct,
        },
      };
    });
  }, [snapshot.trendPoints]);

  return (
    <section
      className="card"
      data-testid="product-market-position-panel"
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Target size={16} color="#10b981" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>
              {isVi ? 'Vị thế Thị trường & Thị phần Thực tế' : 'Market Position & Actual Market Share'}
            </h3>
            {snapshot.status === 'ready' && (
              <span
                className="pill mono"
                style={{
                  fontSize: 10.5,
                  background: snapshot.playerRank === 1 ? 'rgba(16,185,129,0.16)' : 'rgba(6,182,212,0.14)',
                  color: snapshot.playerRank === 1 ? '#10b981' : '#06b6d4',
                }}
              >
                <Award size={11} style={{ marginRight: 3 }} />
                {isVi
                  ? `Hạng #${snapshot.playerRank}/${snapshot.totalRankedParticipants}`
                  : `Rank #${snapshot.playerRank} of ${snapshot.totalRankedParticipants}`}
              </span>
            )}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
            {isVi ? snapshot.marketScopeLabelVi : snapshot.marketScopeLabelEn}
            {snapshot.benchmarkYear ? ` · Benchmark ${snapshot.benchmarkYear}` : ''}
          </div>
          {snapshot.status === 'ready' && (
            <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {isVi
                ? `Cơ sở quy mô: ${formatCurrency(snapshot.totalRelevantMarketSpendingUsd, state.locale)} / ${MARKET_SHARE_PERIOD_SPEC[period].labelVi} · Khách trả phí khả dụng: ${formatCompactNumber(snapshot.eligiblePayingMarketCustomers, state.locale)}`
                : `Market Basis: ${formatCurrency(snapshot.totalRelevantMarketSpendingUsd, state.locale)} / ${MARKET_SHARE_PERIOD_SPEC[period].labelEn} · Eligible Pool: ${formatCompactNumber(snapshot.eligiblePayingMarketCustomers, state.locale)}`}
            </div>
          )}
        </div>

        {/* Reporting Period Selector */}
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {PERIOD_OPTIONS.map((p) => {
            const spec = MARKET_SHARE_PERIOD_SPEC[p];
            return (
              <button
                key={p}
                type="button"
                data-testid={`market-share-period-${p}`}
                className={`btn btn-xs ${period === p ? 'btn-dev-primary' : 'btn-outline'}`}
                onClick={() => setPeriod(p)}
              >
                {isVi ? spec.labelVi : spec.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pre-launch / Unavailable honest states */}
      {snapshot.status !== 'ready' ? (
        <div
          className="inset-panel"
          style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'var(--text-secondary)' }}
        >
          <Info size={16} color="#f59e0b" style={{ flexShrink: 0 }} />
          <span>
            {isVi ? snapshot.unavailableReasonVi : snapshot.unavailableReasonEn}
          </span>
        </div>
      ) : (
        <>
          {snapshot.isImmaturePeriod && (
            <div
              className="inset-panel"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 11,
                color: '#f59e0b',
                borderLeft: '3px solid #f59e0b',
              }}
            >
              <Info size={14} style={{ flexShrink: 0 }} />
              <span>
                {isVi
                  ? `Sản phẩm mới ghi nhận ${snapshot.observedDaysInPeriod}/${snapshot.periodDays} ngày trong kỳ báo cáo này. Hệ thống hiển thị doanh thu thực tế đã ghi nhận và KHÔNG tự ý nhân đôi lên cả năm.`
                  : `Product has ${snapshot.observedDaysInPeriod}/${snapshot.periodDays} observed days in this period. Displaying actual recognized revenue only (never silently annualized).`}
              </span>
            </div>
          )}

          {/* 1 & 2. Dedicated Horizontal Monetary Row OUTSIDE + 100% Market Distribution Donut */}
          <MarketDistributionDonutChart
            slices={snapshot.slices}
            totalRelevantMarketSpendingUsd={snapshot.totalRelevantMarketSpendingUsd}
            playerProductRevenueUsd={snapshot.playerProductRevenueUsd}
            knownCompetitorRevenueUsd={snapshot.knownCompetitorRevenueUsd}
            remainingMarketOpportunityUsd={snapshot.remainingMarketOpportunityUsd}
            playerSharePct={snapshot.revenueSharePct}
            playerRank={snapshot.playerRank}
            hasDataInconsistency={snapshot.hasDataInconsistency}
            inconsistencyMessage={
              isVi ? snapshot.inconsistencyMessageVi : snapshot.inconsistencyMessageEn
            }
            residualDisclosure={
              isVi ? snapshot.residualDisclosureVi : snapshot.residualDisclosureEn
            }
            locale={state.locale}
            isVi={isVi}
          />

          {/* 3. Interactive Metric Tiles + Multi-Series Product Performance Comparison */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
              {isVi
                ? 'So sánh đa chỉ số (hỗ trợ 2 trục Y & chỉ số Gốc = 100 khi trộn đơn vị).'
                : 'Multi-series comparison supports dual Y-axis and Base=100 indexing for mixed units.'}
            </span>
            <button
              type="button"
              data-testid="market-compare-series-btn"
              className={`btn btn-xs ${showCompareChart ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setShowCompareChart((v) => !v)}
            >
              <BarChart3 size={12} />
              <span>{isVi ? (showCompareChart ? 'Ẩn So sánh' : 'So sánh nhiều chỉ số') : showCompareChart ? 'Hide Comparison' : 'Compare Metrics'}</span>
            </button>
          </div>

          {showCompareChart && (
            <InteractiveMultiSeriesChart
              testId="market-multi-series-chart"
              title={isVi ? 'So sánh Hiệu suất Sản phẩm & Thị trường' : 'Product Performance & Market Comparison'}
              subtitle={isVi ? 'Tự động tách 2 trục khi hiển thị cùng Doanh thu ($) và Thị phần (%)' : 'Automatically uses dual axis when combining Currency ($) and Share (%)'}
              points={multiSeriesPoints}
              series={[
                { id: 'market_spend', label: isVi ? 'Chi tiêu thị trường' : 'Market Spending', color: METRIC_SERIES_COLORS.marketSpend, unit: 'currency', renderKind: 'bar', origin: 'estimated', defaultVisible: true },
                { id: 'player_rev', label: isVi ? 'Doanh thu SP' : 'Player Revenue', color: METRIC_SERIES_COLORS.revenue, unit: 'currency', renderKind: 'line', origin: 'actual', defaultVisible: true },
                { id: 'comp_rev', label: isVi ? 'Doanh thu đối thủ' : 'Competitor Revenue', color: METRIC_SERIES_COLORS.competitor, unit: 'currency', renderKind: 'line', origin: 'estimated', defaultVisible: false },
                { id: 'share_pct', label: isVi ? 'Thị phần (%)' : 'Market Share (%)', color: METRIC_SERIES_COLORS.tax, unit: 'percent', renderKind: 'line', origin: 'actual', defaultVisible: true },
              ]}
              locale={state.locale}
              isVi={isVi}
              onClose={() => setShowCompareChart(false)}
            />
          )}

          {/* Supplementary Share Metrics + Addressable Penetration Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
            <InteractiveMetricTile
              testId="market-tile-share"
              label={isVi ? 'Thị phần Doanh thu (Chính)' : 'Revenue Share (Primary)'}
              value={`${snapshot.revenueSharePct.toFixed(2)}%`}
              accentColor={METRIC_SERIES_COLORS.revenue}
              active={showCompareChart}
              onClick={() => setShowCompareChart((v) => !v)}
            />

            <InteractiveMetricTile
              testId="market-tile-penetration"
              label={isVi ? 'Thâm nhập Năng lực Khả dụng' : 'Addressable Market Penetration'}
              value={`${(snapshot.addressableMarketPenetrationPct ?? 0).toFixed(2)}%`}
              subText={`${isVi ? 'Năng lực:' : 'Capacity:'} ${formatCurrency(snapshot.addressableSpendingCapacityPeriodUsd ?? snapshot.totalRelevantMarketSpendingUsd, state.locale)}`}
              accentColor={METRIC_SERIES_COLORS.customers}
              active={showCompareChart}
              onClick={() => setShowCompareChart((v) => !v)}
            />

            <InteractiveMetricTile
              testId="market-tile-customers"
              label={isVi ? 'Thị phần Khách hàng trả phí' : 'Paying Customer Share'}
              value={`${snapshot.customerSharePct.toFixed(2)}%`}
              subText={`${formatCompactNumber(snapshot.playerPayingCustomers, state.locale)} / ${formatCompactNumber(snapshot.eligiblePayingMarketCustomers, state.locale)}`}
              accentColor={METRIC_SERIES_COLORS.marketSpend}
              active={showCompareChart}
              onClick={() => setShowCompareChart((v) => !v)}
            />

            <div className="inset-panel">
              <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>
                {isVi ? 'Thị phần Danh mục tương thích' : 'Compatible Portfolio Share'}
              </div>
              <div className="mono" style={{ fontSize: 16, fontWeight: 800, color: '#14b8a6' }}>
                {snapshot.portfolioRevenueSharePct.toFixed(2)}%
              </div>
              <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                <Layers size={9} style={{ marginRight: 3, verticalAlign: 'middle' }} />
                {snapshot.compatiblePlayerProductsCount} {isVi ? 'SP cùng thị trường' : 'products in scope'}
              </div>
            </div>
          </div>

          {/* 3b. Customer Acquisition & Competitor Displacement Provenance */}
          {snapshot.customerTransferTotals && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 8, fontSize: 11 }}>
              <div className="inset-panel" style={{ borderLeft: '3px solid #06b6d4' }}>
                <div style={{ fontSize: 9.5, color: 'var(--ink-muted)' }}>{isVi ? 'Từ nhu cầu chưa phục vụ' : 'From Unserved'}</div>
                <div className="mono" style={{ fontWeight: 800, color: '#06b6d4' }}>+{formatCompactNumber(snapshot.customerTransferTotals.fromUnserved, state.locale)}</div>
              </div>
              <div className="inset-panel" style={{ borderLeft: '3px solid #10b981' }}>
                <div style={{ fontSize: 9.5, color: 'var(--ink-muted)' }}>{isVi ? 'Giành từ đối thủ' : 'Won from Competitors'}</div>
                <div className="mono" style={{ fontWeight: 800, color: '#10b981' }}>+{formatCompactNumber(snapshot.customerTransferTotals.fromCompetitors, state.locale)}</div>
              </div>
              <div className="inset-panel" style={{ borderLeft: '3px solid #8b5cf6' }}>
                <div style={{ fontSize: 9.5, color: 'var(--ink-muted)' }}>{isVi ? 'Mở rộng thị trường' : 'Market Expansion'}</div>
                <div className="mono" style={{ fontWeight: 800, color: '#8b5cf6' }}>+{formatCompactNumber(snapshot.customerTransferTotals.fromExpansion, state.locale)}</div>
              </div>
              <div className="inset-panel" style={{ borderLeft: '3px solid #ef4444' }}>
                <div style={{ fontSize: 9.5, color: 'var(--ink-muted)' }}>{isVi ? 'Rời bỏ (Churn)' : 'Churned'}</div>
                <div className="mono" style={{ fontWeight: 800, color: '#ef4444' }}>−{formatCompactNumber(snapshot.customerTransferTotals.churned, state.locale)}</div>
              </div>
            </div>
          )}

          {/* 4. Historical Market Share Trend */}
          <MarketShareHistoryLineChart
            trendPoints={snapshot.trendPoints}
            topCompetitors={snapshot.competitors}
            currentSharePct={snapshot.revenueSharePct}
            previousSharePct={snapshot.previousSharePct}
            shareChangePercentagePoints={snapshot.shareChangePercentagePoints}
            relativeShareGrowthPct={snapshot.relativeShareGrowthPct}
            marketGrowthRatePct={snapshot.marketGrowthRatePct}
            isVi={isVi}
          />

          {/* 5. Market Leaders & Competitor Details Table */}
          <div className="inset-panel" style={{ overflowX: 'auto' }}>
            <div style={{ fontSize: 12.5, fontWeight: 800, marginBottom: 8 }}>
              {isVi ? 'Bảng xếp hạng Dẫn đầu & Đối thủ Cạnh tranh' : 'Market Leaders & Competitor Details'}
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <th style={{ padding: '6px 8px' }}>#</th>
                  <th style={{ padding: '6px 8px' }}>{isVi ? 'Đơn vị' : 'Participant'}</th>
                  <th style={{ padding: '6px 8px' }}>{isVi ? 'Định vị' : 'Positioning'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Khách hàng' : 'Customers'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Doanh thu kỳ' : 'Period Revenue'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Thị phần' : 'Share'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Biến động' : 'Δ pp'}</th>
                  <th style={{ padding: '6px 8px' }}>{isVi ? 'Nguồn' : 'Origin'}</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.competitors.map((c) => (
                  <tr
                    key={c.id}
                    style={{
                      borderBottom: '1px solid rgba(148,163,184,0.12)',
                      background: c.isCurrentProduct ? 'rgba(16,185,129,0.09)' : 'transparent',
                    }}
                  >
                    <td className="mono" style={{ padding: '6px 8px', fontWeight: 800 }}>{c.rank}</td>
                    <td style={{ padding: '6px 8px', fontWeight: c.isCurrentProduct ? 900 : 700, color: c.isCurrentProduct ? '#10b981' : 'var(--text-primary)' }}>
                      {c.name}
                      {c.rank === 1 && (
                        <span className="pill" style={{ marginLeft: 6, fontSize: 9, background: 'rgba(245,158,11,0.16)', color: '#f59e0b' }}>
                          {isVi ? 'Dẫn đầu' : 'Leader'}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '6px 8px', fontSize: 10.5, color: 'var(--text-secondary)' }}>
                      {isVi ? c.categoryLabelVi : c.categoryLabelEn} · {isVi ? c.positioningVi : c.positioningEn}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                      {formatCompactNumber(c.customers, state.locale)}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>
                      {formatCurrency(c.periodRevenueUsd, state.locale)}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800, color: c.isCurrentProduct ? '#10b981' : 'var(--text-primary)' }}>
                      {c.revenueSharePct.toFixed(2)}%
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: c.shareDeltaPp === null ? 'var(--text-muted)' : c.shareDeltaPp >= 0 ? '#10b981' : '#ef4444' }}>
                      {c.shareDeltaPp === null ? '—' : `${c.shareDeltaPp >= 0 ? '+' : ''}${c.shareDeltaPp.toFixed(2)} pp`}
                    </td>
                    <td style={{ padding: '6px 8px', fontSize: 10, color: 'var(--text-muted)' }}>
                      {c.dataOrigin === 'actual_ledger'
                        ? (isVi ? 'Sổ cái thực tế' : 'Actual ledger')
                        : c.dataOrigin === 'simulated'
                        ? (isVi ? 'Mô phỏng' : 'Simulated')
                        : (isVi ? 'Ước tính chuẩn' : 'Benchmark est.')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
