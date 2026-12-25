import { useState } from 'react';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import type {
  MarketCompetitorDetail,
  MarketDistributionSlice,
  MarketShareTrendPoint,
} from '../core/economy/marketShareEngine';
import { formatCurrency, formatExactCurrency } from '../i18n/format';
import type { Locale } from '../i18n/types';

interface MarketDistributionDonutChartProps {
  slices: MarketDistributionSlice[];
  totalRelevantMarketSpendingUsd: number;
  playerProductRevenueUsd: number;
  knownCompetitorRevenueUsd: number;
  remainingMarketOpportunityUsd: number;
  playerSharePct: number;
  playerRank: number;
  hasDataInconsistency: boolean;
  inconsistencyMessage?: string;
  residualDisclosure: string;
  locale: Locale;
  isVi: boolean;
}

/**
 * 100% Market Distribution Donut with ALL monetary values strictly in a dedicated
 * horizontal summary row ABOVE the chart. The SVG donut center shows ONLY percentages.
 */
export function MarketDistributionDonutChart({
  slices,
  totalRelevantMarketSpendingUsd,
  playerProductRevenueUsd,
  knownCompetitorRevenueUsd,
  remainingMarketOpportunityUsd,
  playerSharePct,
  playerRank,
  hasDataInconsistency,
  inconsistencyMessage,
  residualDisclosure,
  locale,
  isVi,
}: MarketDistributionDonutChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const visibleSlices = slices.filter((s) => s.sharePct > 0);
  const r = 56;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  const activeSlice = slices.find((s) => s.id === activeId) ?? null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Dedicated Horizontal Monetary Summary Row — strictly OUTSIDE the donut chart */}
      <div
        data-testid="market-financial-overview-row"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))',
          gap: 8,
        }}
      >
        <div className="inset-panel" style={{ borderLeft: '3px solid #06b6d4', minWidth: 0 }}>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
            {isVi ? 'Tổng quy mô thị trường' : 'Total Relevant Market'}
          </div>
          <div
            className="mono"
            style={{ fontSize: 16.5, fontWeight: 900, color: '#06b6d4', marginTop: 2, overflowWrap: 'anywhere' }}
            title={formatExactCurrency(totalRelevantMarketSpendingUsd, locale)}
          >
            {formatCurrency(totalRelevantMarketSpendingUsd, locale)}
          </div>
        </div>

        <div className="inset-panel" style={{ borderLeft: '3px solid #10b981', minWidth: 0 }}>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
            {isVi ? 'Doanh thu sản phẩm của bạn' : 'Player Product Revenue'}
          </div>
          <div
            className="mono"
            style={{ fontSize: 16.5, fontWeight: 900, color: '#10b981', marginTop: 2, overflowWrap: 'anywhere' }}
            title={formatExactCurrency(playerProductRevenueUsd, locale)}
          >
            {formatCurrency(playerProductRevenueUsd, locale)}
          </div>
        </div>

        <div className="inset-panel" style={{ borderLeft: '3px solid #8b5cf6', minWidth: 0 }}>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
            {isVi ? 'Doanh thu đối thủ đã biết' : 'Known Competitor Revenue'}
          </div>
          <div
            className="mono"
            style={{ fontSize: 16.5, fontWeight: 900, color: '#8b5cf6', marginTop: 2, overflowWrap: 'anywhere' }}
            title={formatExactCurrency(knownCompetitorRevenueUsd, locale)}
          >
            {formatCurrency(knownCompetitorRevenueUsd, locale)}
          </div>
        </div>

        <div className="inset-panel" style={{ borderLeft: '3px solid #f59e0b', minWidth: 0 }}>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
            {isVi ? 'Dư địa thị trường còn lại' : 'Remaining Market Opportunity'}
          </div>
          <div
            className="mono"
            style={{ fontSize: 16.5, fontWeight: 900, color: '#f59e0b', marginTop: 2, overflowWrap: 'anywhere' }}
            title={formatExactCurrency(remainingMarketOpportunityUsd, locale)}
          >
            {formatCurrency(remainingMarketOpportunityUsd, locale)}
          </div>
        </div>
      </div>

      {hasDataInconsistency ? (
        <div
          className="inset-panel"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            borderLeft: '3px solid #ef4444',
            color: '#ef4444',
            fontSize: 12,
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <span>{inconsistencyMessage}</span>
        </div>
      ) : (
        <div
          className="inset-panel"
          style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', padding: 14 }}
        >
          {/* 100% Market Distribution Donut SVG — Percentage ONLY in center */}
          <div style={{ position: 'relative', width: 156, height: 156, flexShrink: 0, margin: '0 auto' }}>
            <svg width={156} height={156} viewBox="0 0 156 156" role="img" aria-label={isVi ? 'Biểu đồ phân bổ thị phần 100%' : '100% Market Share Distribution'}>
              <circle cx="78" cy="78" r={r} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="20" />
              {visibleSlices.map((s) => {
                const frac = Math.max(0, Math.min(1, s.sharePct / 100));
                const dash = frac * circumference;
                const currentOffset = offset;
                offset += dash;
                const isSelected = activeId === s.id;
                const isPlayer = s.kind === 'player';
                return (
                  <circle
                    key={s.id}
                    cx="78"
                    cy="78"
                    r={r}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={isSelected || isPlayer ? 22 : 18}
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-currentOffset}
                    transform="rotate(-90 78 78)"
                    style={{ cursor: 'pointer', transition: 'stroke-width 0.15s ease' }}
                    onMouseEnter={() => setActiveId(s.id)}
                    onMouseLeave={() => setActiveId(null)}
                  >
                    <title>
                      {`${isVi ? s.labelVi : s.labelEn}: ${s.sharePct.toFixed(2)}% (${formatExactCurrency(s.revenueUsd, locale)})`}
                    </title>
                  </circle>
                );
              })}
              {/* Center: strictly compact percentage + short label — ZERO currency amounts */}
              <text x="78" y="75" textAnchor="middle" fill={activeSlice ? activeSlice.color : '#10b981'} fontSize="18" fontWeight="900" className="mono">
                {(activeSlice ? activeSlice.sharePct : playerSharePct).toFixed(playerSharePct < 1 && !activeSlice ? 2 : 1)}%
              </text>
              <text x="78" y="92" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontWeight="700">
                {activeSlice
                  ? (isVi ? 'Thị phần' : 'Share')
                  : (isVi ? 'Của bạn' : 'Your Share')}
              </text>
            </svg>
          </div>

          {/* Clean Wrapping Legend (names + percentages; exact money in tooltip) */}
          <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {playerSharePct < 2 && (
              <div
                style={{
                  display: 'inline-flex',
                  alignSelf: 'flex-start',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 9px',
                  borderRadius: 99,
                  background: 'rgba(16,185,129,0.14)',
                  border: '1px solid rgba(16,185,129,0.35)',
                  color: '#10b981',
                  fontSize: 10.5,
                  fontWeight: 700,
                }}
              >
                {isVi
                  ? `Vị thế hiện tại: ${playerSharePct.toFixed(2)}% · Hạng #${playerRank} (không phóng to lát cắt)`
                  : `Current Position: ${playerSharePct.toFixed(2)}% · Rank #${playerRank} (true scale)`}
              </div>
            )}

            {slices.map((s) => {
              const isHighlighted = activeId === s.id;
              return (
                <div
                  key={s.id}
                  onMouseEnter={() => setActiveId(s.id)}
                  onMouseLeave={() => setActiveId(null)}
                  title={`${isVi ? s.labelVi : s.labelEn}: ${formatExactCurrency(s.revenueUsd, locale)}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '4px 8px',
                    borderRadius: 7,
                    fontSize: 11.5,
                    cursor: 'pointer',
                    background: isHighlighted
                      ? 'rgba(148,163,184,0.12)'
                      : s.kind === 'player'
                      ? 'rgba(16,185,129,0.08)'
                      : 'transparent',
                    border: s.kind === 'player' ? '1px solid rgba(16,185,129,0.28)' : '1px solid transparent',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                    <span style={{ width: 9, height: 9, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                    <span
                      style={{
                        fontWeight: s.kind === 'player' ? 800 : 600,
                        color: 'var(--text-primary)',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {isVi ? s.labelVi : s.labelEn}
                    </span>
                  </span>
                  <span className="mono" style={{ fontWeight: s.kind === 'player' ? 900 : 700, color: s.kind === 'player' ? '#10b981' : 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {s.sharePct.toFixed(2)}%
                  </span>
                </div>
              );
            })}

            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
              {residualDisclosure}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface MarketShareHistoryLineChartProps {
  trendPoints: MarketShareTrendPoint[];
  topCompetitors: MarketCompetitorDetail[];
  currentSharePct: number;
  previousSharePct: number | null;
  shareChangePercentagePoints: number | null;
  relativeShareGrowthPct: number | null;
  marketGrowthRatePct: number | null;
  isVi: boolean;
}

export function MarketShareHistoryLineChart({
  trendPoints,
  topCompetitors,
  currentSharePct,
  previousSharePct,
  shareChangePercentagePoints,
  relativeShareGrowthPct,
  marketGrowthRatePct,
  isVi,
}: MarketShareHistoryLineChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const compSeries = topCompetitors.filter((c) => !c.isPlayer).slice(0, 3);
  const compColors = ['#8b5cf6', '#6366f1', '#3b82f6'];

  const w = 540;
  const h = 185;
  const padL = 46;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const allVals = trendPoints.flatMap((pt) => [
    pt.playerSharePct,
    ...compSeries.map((c) => pt.competitorSharesPct[c.id] ?? 0),
  ]);
  const maxY = Math.max(5, Math.ceil(Math.max(1, ...allVals) * 1.15));
  const xAt = (i: number) =>
    trendPoints.length <= 1 ? padL + plotW / 2 : padL + (i / (trendPoints.length - 1)) * plotW;
  const yAt = (v: number) => padT + ((maxY - v) / maxY) * plotH;

  return (
    <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>
            {isVi ? 'Biến động Thị phần theo Thời gian (%)' : 'Market Share Over Time (%)'}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
            {isVi ? 'Phân biệt rõ thay đổi theo điểm phần trăm (pp) và tăng trưởng tương đối (%)' : 'Clearly distinguishes percentage-point (pp) vs relative (%) change'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 10.5 }}>
          <span className="pill mono" style={{ background: 'rgba(16,185,129,0.14)', color: '#10b981' }}>
            {isVi ? 'Hiện tại' : 'Now'}: {currentSharePct.toFixed(2)}%
          </span>
          {shareChangePercentagePoints !== null && (
            <span
              className="pill mono"
              style={{
                background: shareChangePercentagePoints >= 0 ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.14)',
                color: shareChangePercentagePoints >= 0 ? '#10b981' : '#ef4444',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
              }}
            >
              {shareChangePercentagePoints >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {shareChangePercentagePoints >= 0 ? '+' : ''}
              {shareChangePercentagePoints.toFixed(2)} pp
              {relativeShareGrowthPct !== null ? ` (${relativeShareGrowthPct >= 0 ? '+' : ''}${relativeShareGrowthPct.toFixed(1)}%)` : ''}
            </span>
          )}
          {previousSharePct !== null && (
            <span className="pill mono" style={{ color: 'var(--text-secondary)' }}>
              {isVi ? 'Kỳ trước' : 'Prev'}: {previousSharePct.toFixed(2)}%
            </span>
          )}
          {marketGrowthRatePct !== null && (
            <span className="pill mono" style={{ color: '#06b6d4' }}>
              {isVi ? 'TT tăng' : 'Mkt'}: {marketGrowthRatePct >= 0 ? '+' : ''}{marketGrowthRatePct.toFixed(1)}%/yr
            </span>
          )}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 10.5, color: 'var(--text-secondary)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, color: '#10b981' }}>
          <span style={{ width: 12, height: 3, borderRadius: 2, background: '#10b981' }} />
          {isVi ? 'Sản phẩm của bạn' : 'Your Product'}
        </span>
        {compSeries.map((c, idx) => (
          <span key={c.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 12, height: 2.5, borderRadius: 2, background: compColors[idx % compColors.length] }} />
            {c.name}
          </span>
        ))}
      </div>

      {trendPoints.length < 2 ? (
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '18px 0', textAlign: 'center' }}>
          {isVi
            ? 'Mới có 1 mốc quan sát thực tế. Cần thêm kỳ tiếp theo để vẽ đường xu hướng mà không giả lập dữ liệu.'
            : 'Only 1 real observation recorded so far. More simulated periods are needed to draw a trend line without fabricating data.'}
        </div>
      ) : (
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} style={{ display: 'block', minWidth: 320 }}>
            {[0, 0.5, 1].map((t) => {
              const val = maxY * t;
              const y = yAt(val);
              return (
                <g key={t}>
                  <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(148,163,184,0.22)" strokeDasharray="3 3" />
                  <text x={padL - 6} y={y + 3} textAnchor="end" fill="var(--text-muted)" fontSize="9.5" className="mono">
                    {val.toFixed(0)}%
                  </text>
                </g>
              );
            })}

            {compSeries.map((c, ci) => {
              const color = compColors[ci % compColors.length];
              const path = trendPoints
                .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i)} ${yAt(pt.competitorSharesPct[c.id] ?? 0)}`)
                .join(' ');
              return (
                <path key={c.id} d={path} fill="none" stroke={color} strokeWidth="2" strokeDasharray="4 2" strokeLinejoin="round" />
              );
            })}

            <path
              d={trendPoints.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i)} ${yAt(pt.playerSharePct)}`).join(' ')}
              fill="none"
              stroke="#10b981"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />

            {trendPoints.map((pt, i) => (
              <g
                key={pt.id}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <title>
                  {`${pt.label}: ${isVi ? 'Của bạn' : 'You'} ${pt.playerSharePct.toFixed(2)}%`}
                </title>
                <circle
                  cx={xAt(i)}
                  cy={yAt(pt.playerSharePct)}
                  r={hoverIdx === i ? 5 : 3.6}
                  fill={pt.sourceKind === 'benchmark_baseline' ? 'var(--surface-panel)' : '#10b981'}
                  stroke="#10b981"
                  strokeWidth="2"
                />
                <text x={xAt(i)} y={h - 9} textAnchor="middle" fill="var(--text-muted)" fontSize="9.5">
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}
