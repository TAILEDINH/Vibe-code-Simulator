import { memo, useState } from 'react';
import type { MarketResearchReport } from '../core/economy/types';
import {
  formatCompactNumber,
  formatCurrency,
  formatExactCurrency,
} from '../i18n/format';
import type { Locale } from '../i18n/types';

interface ResearchReportChartsProps {
  report: MarketResearchReport;
  locale: Locale;
  isVi: boolean;
}

const PALETTE = {
  emerald: '#10b981',
  cyan: '#06b6d4',
  blue: '#3b82f6',
  violet: '#8b5cf6',
  amber: '#f59e0b',
  coral: '#f43f5e',
};

const COHORT_COLORS = [
  PALETTE.cyan,
  PALETTE.blue,
  PALETTE.emerald,
  PALETTE.violet,
  PALETTE.amber,
  PALETTE.coral,
  '#14b8a6',
];

function ChartTooltip({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div className="analytics-tooltip" role="status">
      {text}
    </div>
  );
}

/**
 * 7 data-driven, interactive SVG visual analytics for Market Research reports.
 * Uses the Soft Cyber Layers semantic palette (Emerald / Cyan / Blue / Violet / Amber / Coral)
 * and existing locale-aware `formatCurrency` / `formatExactCurrency` / `formatCompactNumber`.
 * Never fabricates missing data.
 */
export const ResearchReportCharts = memo(function ResearchReportCharts({
  report,
  locale,
  isVi,
}: ResearchReportChartsProps) {
  const [funnelTip, setFunnelTip] = useState<string | null>(null);
  const [growthTip, setGrowthTip] = useState<string | null>(null);
  const [donutTip, setDonutTip] = useState<string | null>(null);
  const [bubbleTip, setBubbleTip] = useState<string | null>(null);

  const fo = report.financialOpportunity;
  const yrSuffix = isVi ? '/năm' : '/yr';
  const totalSpend = Math.max(1, fo?.totalAnnualMarketSpendingUsd ?? report.tamAnnualValueUsd ?? 1);
  const serviceableSpend = Math.min(
    totalSpend,
    fo?.serviceableAnnualSpendingUsd ?? report.samAnnualValueUsd ?? 0
  );
  const obtainableRev = Math.min(
    serviceableSpend,
    fo?.obtainableAnnualRevenueUsd ?? report.somAnnualValueUsd ?? 0
  );

  // 1. Opportunity Funnel geometry
  const funnelTiers = [
    {
      id: 'tam',
      label: isVi ? 'Tổng Chi tiêu Thị trường' : 'Total Market Spending',
      val: totalSpend,
      color: PALETTE.cyan,
      wTop: 280,
      wBot: 224,
      y: 8,
      pctLabel: '100%',
    },
    {
      id: 'sam',
      label: isVi ? 'Chi tiêu Ngách Phục vụ' : 'Addressable Spending',
      val: serviceableSpend,
      color: PALETTE.blue,
      wTop: 214,
      wBot: 148,
      y: 56,
      pctLabel: `${Math.round((serviceableSpend / totalSpend) * 1000) / 10}%`,
    },
    {
      id: 'som',
      label: isVi ? 'Doanh thu Ước tính' : 'Est. Obtainable Revenue',
      val: obtainableRev,
      color: PALETTE.emerald,
      wTop: 138,
      wBot: 76,
      y: 104,
      pctLabel: `${Math.max(0.1, Math.round((obtainableRev / totalSpend) * 1000) / 10)}%`,
    },
  ];

  // 2. Market Growth Trend (historical vs current vs forecast)
  const growthSeries =
    report.growthSeries && report.growthSeries.length >= 2
      ? report.growthSeries
      : (report.growthProjection ?? []).map((g, i) => ({
          year: g.year,
          kind: (i === 0 ? 'current' : 'forecast') as 'historical' | 'current' | 'forecast',
          annualSpendingUsd: g.projectedAnnualSpendingUsd,
          serviceableUsd: g.projectedServiceableUsd,
        }));

  const maxGrowth = Math.max(1, ...growthSeries.map((p) => p.annualSpendingUsd));
  const minGrowth = Math.min(...growthSeries.map((p) => p.annualSpendingUsd)) * 0.78;
  const gSpan = Math.max(1, maxGrowth - minGrowth);
  const gW = 310;
  const gH = 128;
  const gPadL = 12;
  const gPadR = 12;
  const gPadT = 16;
  const gPadB = 26;
  const gPlotW = gW - gPadL - gPadR;
  const gPlotH = gH - gPadT - gPadB;

  const gx = (idx: number) =>
    gPadL + (growthSeries.length > 1 ? (idx / (growthSeries.length - 1)) * gPlotW : gPlotW / 2);
  const gy = (val: number) => gPadT + gPlotH - ((val - minGrowth) / gSpan) * gPlotH;

  const histPoints = growthSeries.filter((p) => p.kind !== 'forecast');
  const forecastPoints = growthSeries.filter((p) => p.kind !== 'historical');

  const histLinePath = histPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${gx(growthSeries.indexOf(p)).toFixed(1)} ${gy(p.annualSpendingUsd).toFixed(1)}`)
    .join(' ');
  const histAreaPath =
    histPoints.length >= 2
      ? `${histLinePath} L ${gx(growthSeries.indexOf(histPoints[histPoints.length - 1])).toFixed(1)} ${(gPadT + gPlotH).toFixed(1)} L ${gx(0).toFixed(1)} ${(gPadT + gPlotH).toFixed(1)} Z`
      : '';
  const foreLinePath = forecastPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${gx(growthSeries.indexOf(p)).toFixed(1)} ${gy(p.annualSpendingUsd).toFixed(1)}`)
    .join(' ');

  // 3. Customer Segment Donut
  const cohorts = report.cohortBreakdowns ?? [];
  const totalCohortSpend = Math.max(1, cohorts.reduce((s, c) => s + c.annualMarketSpendingUsd, 0));
  const donutR = 46;
  const donutC = 2 * Math.PI * donutR;
  let cumDash = 0;
  const donutSlices = cohorts.map((c, idx) => {
    const frac = c.annualMarketSpendingUsd / totalCohortSpend;
    const len = Math.max(1.5, frac * donutC);
    const slice = {
      ...c,
      color: COHORT_COLORS[idx % COHORT_COLORS.length],
      dashArray: `${len} ${donutC - len}`,
      dashOffset: -cumDash,
      pct: Math.round(frac * 1000) / 10,
    };
    cumDash += len;
    return slice;
  });

  // 4. Pricing Comparison
  const minP = report.pricingRangeUsd.min;
  const medP = report.pricingRangeUsd.median;
  const maxP = Math.max(1, report.pricingRangeUsd.max);
  const unitLabel = isVi ? report.pricingUnitVi ?? 'gói' : report.pricingUnitEn ?? 'plan';

  // 5. Competitive Landscape Bubble Chart
  const comps = report.competitorSummary ?? [];
  const maxCompPrice = Math.max(1, ...comps.map((c) => c.pricingUsd), report.pricingRangeUsd.max);
  const maxCompRevShare = Math.max(0.05, ...comps.map((c) => c.revenueShare));

  // 6. Demand Analysis ranked cohorts
  const rankedDemand = [...cohorts]
    .sort((a, b) => b.activeIntentBuyerCount - a.activeIntentBuyerCount)
    .slice(0, 6);
  const maxDemandBuyers = Math.max(1, ...rankedDemand.map((c) => c.activeIntentBuyerCount));

  // 7. Scorecard
  const scorecard = report.scorecard ?? [];
  const toneColor = (tone: string) =>
    tone === 'emerald'
      ? PALETTE.emerald
      : tone === 'cyan'
      ? PALETTE.cyan
      : tone === 'violet'
      ? PALETTE.violet
      : tone === 'amber'
      ? PALETTE.amber
      : PALETTE.coral;

  return (
    <div className="analytics-grid" data-testid="research-report-charts">
      {/* 1. Market Opportunity Funnel */}
      <div className="analytics-card" data-testid="chart-opportunity-funnel">
        <div className="analytics-card-title">
          {isVi ? '1. Phễu Cơ hội Tài chính' : '1. Market Opportunity Funnel'}
        </div>
        <svg viewBox="0 0 320 154" className="analytics-svg" role="img" aria-label="Market Opportunity Funnel">
          {funnelTiers.map((t) => {
            const x1 = (320 - t.wTop) / 2;
            const x2 = x1 + t.wTop;
            const x3 = (320 - t.wBot) / 2 + t.wBot;
            const x4 = (320 - t.wBot) / 2;
            const pts = `${x1},${t.y} ${x2},${t.y} ${x3},${t.y + 40} ${x4},${t.y + 40}`;
            return (
              <g
                key={t.id}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() =>
                  setFunnelTip(`${t.label}: ${formatExactCurrency(t.val, locale)}${yrSuffix} (${t.pctLabel})`)
                }
                onMouseLeave={() => setFunnelTip(null)}
              >
                <polygon points={pts} fill={t.color} opacity={0.88} rx={4} />
                <text x={160} y={t.y + 17} textAnchor="middle" fill="#ffffff" fontSize={10} fontWeight={700}>
                  {t.label}
                </text>
                <text x={160} y={t.y + 32} textAnchor="middle" fill="#ffffff" fontSize={11.5} fontWeight={800} className="mono">
                  {formatCurrency(t.val, locale)}{yrSuffix} · {t.pctLabel}
                </text>
              </g>
            );
          })}
        </svg>
        <ChartTooltip text={funnelTip} />
      </div>

      {/* 2. Market Growth Trend */}
      <div className="analytics-card" data-testid="chart-growth-trend">
        <div className="analytics-card-title">
          {isVi
            ? `2. Xu hướng Tăng trưởng (+${fo?.annualGrowthRatePct ?? 0}%/năm)`
            : `2. Market Growth Trend (+${fo?.annualGrowthRatePct ?? 0}%/yr)`}
        </div>
        {growthSeries.length >= 2 ? (
          <>
            <svg viewBox={`0 0 ${gW} ${gH}`} className="analytics-svg" role="img" aria-label="Market Growth Trend">
              <defs>
                <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={PALETTE.cyan} stopOpacity="0.35" />
                  <stop offset="100%" stopColor={PALETTE.cyan} stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0, 0.5, 1].map((frac) => {
                const yLine = gPadT + gPlotH * frac;
                return (
                  <line
                    key={frac}
                    x1={gPadL}
                    x2={gW - gPadR}
                    y1={yLine}
                    y2={yLine}
                    stroke="var(--border-default)"
                    strokeDasharray="3 3"
                    strokeWidth={0.8}
                  />
                );
              })}
              {histAreaPath && <path d={histAreaPath} fill="url(#histGrad)" />}
              {histLinePath && <path d={histLinePath} fill="none" stroke={PALETTE.cyan} strokeWidth={2.5} />}
              {foreLinePath && (
                <path
                  d={foreLinePath}
                  fill="none"
                  stroke={PALETTE.emerald}
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                />
              )}
              {growthSeries.map((pt, idx) => {
                const cx = gx(idx);
                const cy = gy(pt.annualSpendingUsd);
                const color =
                  pt.kind === 'historical'
                    ? PALETTE.cyan
                    : pt.kind === 'current'
                    ? PALETTE.amber
                    : PALETTE.emerald;
                const kindLabel =
                  pt.kind === 'historical'
                    ? isVi ? 'Lịch sử' : 'Historical'
                    : pt.kind === 'current'
                    ? isVi ? 'Hiện tại (Ước tính)' : 'Current Estimate'
                    : isVi ? 'Dự báo' : 'Forecast';
                return (
                  <g
                    key={pt.year}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() =>
                      setGrowthTip(`${pt.year} (${kindLabel}): ${formatCurrency(pt.annualSpendingUsd, locale)}${yrSuffix}`)
                    }
                    onMouseLeave={() => setGrowthTip(null)}
                  >
                    <circle cx={cx} cy={cy} r={pt.kind === 'current' ? 5.2 : 4} fill={color} stroke="var(--surface-panel)" strokeWidth={1.5} />
                    <text x={cx} y={gH - 6} textAnchor="middle" fontSize={9.5} fill="var(--text-muted)">
                      {pt.year}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="analytics-legend">
              <span><i style={{ background: PALETTE.cyan }} /> {isVi ? 'Lịch sử' : 'Historical'}</span>
              <span><i style={{ background: PALETTE.amber }} /> {isVi ? 'Hiện tại' : 'Current Est.'}</span>
              <span><i style={{ background: PALETTE.emerald }} /> {isVi ? 'Dự báo' : 'Forecast'}</span>
            </div>
            <ChartTooltip text={growthTip} />
          </>
        ) : (
          <div className="analytics-empty">{isVi ? 'Chưa đủ dữ liệu lịch sử/dự báo.' : 'Historical/forecast series unavailable.'}</div>
        )}
      </div>

      {/* 3. Customer Segment Distribution (Donut) */}
      <div className="analytics-card" data-testid="chart-customer-donut">
        <div className="analytics-card-title">
          {isVi ? '3. Phân bổ Chi tiêu Khách hàng' : '3. Customer Segment Distribution'}
        </div>
        {donutSlices.length > 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <svg viewBox="0 0 120 120" style={{ width: 118, height: 118, flexShrink: 0 }} role="img" aria-label="Customer Segment Donut">
              <g transform="rotate(-90 60 60)">
                {donutSlices.map((s) => (
                  <circle
                    key={s.cohortId}
                    cx={60}
                    cy={60}
                    r={donutR}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={18}
                    strokeDasharray={s.dashArray}
                    strokeDashoffset={s.dashOffset}
                    style={{ cursor: 'pointer', transition: 'opacity 0.15s ease' }}
                    onMouseEnter={() => {
                      const cnt = s.buyerOrganizations + s.individualBuyers;
                      setDonutTip(
                        `${isVi ? s.labelVi : s.labelEn}: ${formatCurrency(s.annualMarketSpendingUsd, locale)} (${s.pct}%) · ${formatCompactNumber(cnt, locale)} ${s.individualBuyers > 0 ? (isVi ? 'cá nhân' : 'indiv.') : (isVi ? 'tổ chức' : 'orgs')}`
                      );
                    }}
                    onMouseLeave={() => setDonutTip(null)}
                  />
                ))}
              </g>
              <text x={60} y={57} textAnchor="middle" fontSize={8.5} fill="var(--text-muted)">
                {isVi ? 'Tổng/năm' : 'Total/yr'}
              </text>
              <text x={60} y={70} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="var(--text-primary)" className="mono">
                {formatCurrency(totalCohortSpend, locale)}
              </text>
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 130, fontSize: 10.5 }}>
              {donutSlices.slice(0, 6).map((s) => (
                <div key={s.cohortId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <i style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0, display: 'inline-block' }} />
                    {isVi ? s.labelVi : s.labelEn}
                  </span>
                  <strong className="mono">{s.pct}%</strong>
                </div>
              ))}
            </div>
            <ChartTooltip text={donutTip} />
          </div>
        ) : (
          <div className="analytics-empty">{isVi ? 'Chưa có dữ liệu phân khúc chi tiết.' : 'Cohort breakdown unavailable for this snapshot.'}</div>
        )}
      </div>

      {/* 4. Spending & Pricing Benchmarks */}
      <div className="analytics-card" data-testid="chart-pricing-analysis">
        <div className="analytics-card-title">
          {isVi ? `4. Chuẩn Giá (${unitLabel})` : `4. Spending & Pricing (${unitLabel})`}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
          {[
            { label: isVi ? 'Mức thấp (Entry)' : 'Entry Price', val: minP, color: PALETTE.cyan },
            { label: isVi ? 'Trung vị (WTP)' : 'Median (WTP)', val: medP, color: PALETTE.blue },
            { label: isVi ? 'Cao cấp (Premium)' : 'Premium Tier', val: maxP, color: PALETTE.violet },
          ].map((row) => (
            <div key={row.label} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{row.label}</span>
                <strong className="mono">{formatCurrency(row.val, locale)}</strong>
              </div>
              <div className="research-bar-track">
                <div
                  className="research-bar-fill"
                  style={{ width: `${Math.max(8, (row.val / maxP) * 100)}%`, background: row.color }}
                />
              </div>
            </div>
          ))}
        </div>
        {fo && (
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 6 }}>
            {isVi ? 'Chi TB / người mua / năm:' : 'Avg annual spend / buyer:'}{' '}
            <strong className="mono" style={{ color: 'var(--text-primary)' }}>
              {formatCurrency(fo.avgAnnualSpendPerBuyerUsd, locale)}
            </strong>
          </div>
        )}
      </div>

      {/* 5. Competitive Landscape Bubble Chart */}
      <div className="analytics-card" data-testid="chart-competitive-landscape">
        <div className="analytics-card-title">
          {isVi ? '5. Định vị Đối thủ (Giá × Chất lượng)' : '5. Competitive Landscape (Price × Quality)'}
        </div>
        {comps.length > 0 ? (
          <>
            <svg viewBox="0 0 320 140" className="analytics-svg" role="img" aria-label="Competitive Landscape">
              <line x1={32} y1={14} x2={32} y2={116} stroke="var(--border-default)" strokeWidth={1} />
              <line x1={32} y1={116} x2={308} y2={116} stroke="var(--border-default)" strokeWidth={1} />
              <text x={170} y={134} textAnchor="middle" fontSize={9} fill="var(--text-muted)">
                {isVi ? 'Giá tham chiếu →' : 'Pricing Benchmark →'}
              </text>
              <text x={12} y={66} textAnchor="middle" fontSize={9} fill="var(--text-muted)" transform="rotate(-90 12 66)">
                {isVi ? 'Chất lượng' : 'Quality'}
              </text>
              {comps.map((c, idx) => {
                const bx = 42 + (c.pricingUsd / maxCompPrice) * 248;
                const by = 110 - (Math.max(0, Math.min(100, c.productQuality)) / 100) * 86;
                const r = 7 + (c.revenueShare / maxCompRevShare) * 14;
                const color = idx === 0 ? PALETTE.coral : idx === 1 ? PALETTE.violet : PALETTE.blue;
                return (
                  <g
                    key={c.competitorId}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() =>
                      setBubbleTip(
                        `${c.name}: ${formatCurrency(c.estimatedAnnualRevenueUsd ?? 0, locale)}${yrSuffix} (${Math.round(c.revenueShare * 100)}% rev · ${Math.round(c.customerShare * 100)}% cust) · Q ${c.productQuality}/100`
                      )
                    }
                    onMouseLeave={() => setBubbleTip(null)}
                  >
                    <circle cx={bx} cy={by} r={r} fill={color} opacity={0.78} stroke="var(--surface-panel)" strokeWidth={1.5} />
                    <text x={bx} y={by + 3} textAnchor="middle" fontSize={8} fill="#fff" fontWeight={700}>
                      {Math.round(c.revenueShare * 100)}%
                    </text>
                  </g>
                );
              })}
            </svg>
            <ChartTooltip text={bubbleTip} />
          </>
        ) : (
          <div className="analytics-empty">{isVi ? 'Chưa có dữ liệu đối thủ đáng tin cậy.' : 'No verified competitor positioning data available.'}</div>
        )}
      </div>

      {/* 6. Demand Analysis */}
      <div className="analytics-card" data-testid="chart-demand-analysis">
        <div className="analytics-card-title">
          {isVi ? '6. Nhu cầu Mua 12 tháng theo Phân khúc' : '6. 12-Month Demand by Segment'}
        </div>
        {rankedDemand.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {rankedDemand.map((c, idx) => (
              <div key={c.cohortId} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5 }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {isVi ? c.labelVi : c.labelEn}
                  </span>
                  <strong className="mono">
                    {formatCompactNumber(c.activeIntentBuyerCount, locale)}{' '}
                    {c.individualBuyers > 0 ? (isVi ? 'cá nhân' : 'indiv.') : (isVi ? 'tổ chức' : 'orgs')}
                  </strong>
                </div>
                <div className="research-bar-track">
                  <div
                    className="research-bar-fill"
                    style={{
                      width: `${Math.max(4, (c.activeIntentBuyerCount / maxDemandBuyers) * 100)}%`,
                      background: idx === 0 ? PALETTE.emerald : idx === 1 ? PALETTE.cyan : PALETTE.amber,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="analytics-empty">{isVi ? 'Chưa có dữ liệu nhu cầu theo phân khúc.' : 'Segment demand breakdown unavailable.'}</div>
        )}
      </div>

      {/* 7. Risk & Opportunity Scorecard */}
      {scorecard.length > 0 && (
        <div className="analytics-card analytics-card-wide" data-testid="chart-risk-scorecard">
          <div className="analytics-card-title">
            {isVi ? '7. Bảng điểm Rủi ro & Cơ hội (7 Chỉ số)' : '7. Risk & Opportunity Scorecard'}
          </div>
          <div className="scorecard-grid">
            {scorecard.map((item) => (
              <div key={item.id} className="scorecard-row">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 11 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {isVi ? item.labelVi : item.labelEn}
                  </strong>
                  <span className="mono" style={{ fontWeight: 800, color: toneColor(item.tone) }}>
                    {item.score}/100
                  </span>
                </div>
                <div className="research-bar-track">
                  <div
                    className="research-bar-fill"
                    style={{ width: `${Math.max(4, item.score)}%`, background: toneColor(item.tone) }}
                  />
                </div>
                <div style={{ fontSize: 9.8, color: 'var(--text-muted)' }}>
                  {isVi ? item.basisVi : item.basisEn}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
