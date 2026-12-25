import { useMemo, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { CalendarClock } from 'lucide-react';
import type { ProductBusinessMetrics } from '../core/products/businessEconomy';
import {
  buildCashInflowCompositionSeries,
  buildConversionAndActualCostSeries,
  buildRollingRenewalScheduleBuckets,
  type CashInflowCompositionBucket,
  type ConversionAndCostBucket,
  type ConversionCostPeriod,
  type InflowGroupingPeriod,
  type RenewalWindowDays,
  type RollingRenewalDayBucket,
} from '../core/products/businessReportAnalytics';
import { formatCurrency, formatExactCurrency } from '../i18n/format';
import type { Locale } from '../i18n/types';

const INFLOW_CATEGORIES = [
  { id: 'newSubscriptionsUsd', labelEn: 'New Subs', labelVi: 'Gói mới', color: '#10b981' },
  { id: 'renewalsUsd', labelEn: 'Renewals', labelVi: 'Gia hạn', color: '#06b6d4' },
  { id: 'oneTimeUsd', labelEn: 'One-Time', labelVi: 'Mua lẻ', color: '#3b82f6' },
  { id: 'adsUsd', labelEn: 'Ads', labelVi: 'Quảng cáo', color: '#8b5cf6' },
  { id: 'b2bUsd', labelEn: 'B2B', labelVi: 'B2B', color: '#f59e0b' },
] as const;

type InflowCatKey = (typeof INFLOW_CATEGORIES)[number]['id'];

const INFO_ROW_HEIGHT = 34;

function getInfoRowStyle(isInteractive: boolean): CSSProperties {
  return {
    height: INFO_ROW_HEIGHT,
    minHeight: INFO_ROW_HEIGHT,
    maxHeight: INFO_ROW_HEIGHT,
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '0 9px',
    borderRadius: 6,
    background: 'var(--surface-recessed)',
    border: `1px solid ${isInteractive ? 'var(--border-strong)' : 'var(--border-subtle)'}`,
    fontSize: 10.5,
    lineHeight: 1.2,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    transition: 'border-color 0.12s ease',
  };
}

/**
 * Resolves the nearest category band index from pointer clientX inside an SVG plot area.
 * Covers the entire category width including visual gaps between adjacent columns.
 */
export function resolveNearestColumnIndex(params: {
  clientX: number;
  rectLeft: number;
  rectWidth: number;
  viewBoxWidth: number;
  padL: number;
  plotW: number;
  columnCount: number;
}): number | null {
  const { clientX, rectLeft, rectWidth, viewBoxWidth, padL, plotW, columnCount } = params;
  if (columnCount <= 0 || rectWidth <= 0 || plotW <= 0) return null;
  const svgX = ((clientX - rectLeft) / rectWidth) * viewBoxWidth;
  const relX = Math.max(0, Math.min(plotW - 0.0001, svgX - padL));
  return Math.max(0, Math.min(columnCount - 1, Math.floor((relX / plotW) * columnCount)));
}

/** Default renewal point: nearest upcoming day with scheduled or collected renewal revenue. */
export function getDefaultRenewalIndex(buckets: readonly RollingRenewalDayBucket[]): number {
  if (buckets.length === 0) return 0;
  const firstWithValue = buckets.findIndex((b) => b.totalExpectedUsd > 0 || b.pastDueCount > 0);
  return firstWithValue >= 0 ? firstWithValue : 0;
}

/** Default historical inflow point: latest period with recorded gross inflow. */
export function getDefaultInflowIndex(series: readonly CashInflowCompositionBucket[]): number {
  if (series.length === 0) return 0;
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].grossInflowUsd > 0 || series[i].refundsUsd > 0) return i;
  }
  return series.length - 1;
}

/** Default historical conversion/cost point: latest period with valid conversion or incurred cost. */
export function getDefaultConversionCostIndex(series: readonly ConversionAndCostBucket[]): number {
  if (series.length === 0) return 0;
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].conversionPct !== null || series[i].actualTotalCostUsd > 0) return i;
  }
  return series.length - 1;
}

function handleBandKeyDown(
  e: KeyboardEvent<SVGSVGElement>,
  count: number,
  currentIdx: number,
  setPinnedIdx: (next: number | null) => void
) {
  if (count <= 0) return;
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    setPinnedIdx(Math.min(count - 1, currentIdx + 1));
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    setPinnedIdx(Math.max(0, currentIdx - 1));
  } else if (e.key === 'Home') {
    e.preventDefault();
    setPinnedIdx(0);
  } else if (e.key === 'End') {
    e.preventDefault();
    setPinnedIdx(count - 1);
  } else if (e.key === 'Escape') {
    setPinnedIdx(null);
  }
}

export function RollingRenewalRevenueChart({
  metrics,
  currentDay,
  simEpochMs,
  locale,
  isVi,
}: {
  metrics: ProductBusinessMetrics;
  currentDay: number;
  simEpochMs: number;
  locale: Locale;
  isVi: boolean;
}) {
  const [windowDays, setWindowDays] = useState<RenewalWindowDays>(15);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const buckets = useMemo(
    () =>
      buildRollingRenewalScheduleBuckets({
        metrics,
        currentDay,
        simEpochMs,
        windowDays,
        locale,
      }),
    [metrics, currentDay, simEpochMs, windowDays, locale]
  );

  const count = buckets.length;
  const defaultIdx = useMemo(() => getDefaultRenewalIndex(buckets), [buckets]);
  const safePinned = pinnedIdx !== null && pinnedIdx < count ? pinnedIdx : null;
  const safeHover = hoverIdx !== null && hoverIdx < count ? hoverIdx : null;
  const activeIdx = safeHover ?? safePinned ?? defaultIdx;
  const isInteractive = safeHover !== null || safePinned !== null;
  const activeBucket = buckets[activeIdx] ?? null;

  const maxVal = Math.max(
    1,
    ...buckets.map((b) => Math.max(b.totalExpectedUsd, b.collectedTodayUsd + b.scheduledPendingUsd))
  );
  const totalWindowUsd = buckets.reduce((s, b) => s + b.totalExpectedUsd, 0);
  const totalPastDue = buckets[0]?.pastDueCount ?? 0;

  const w = 520;
  const h = 132;
  const padL = 52;
  const padR = 10;
  const padT = 10;
  const padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const colStep = plotW / Math.max(1, count);
  const barW = Math.max(4, colStep * 0.62);
  const labelStride = windowDays === 30 ? 5 : 3;

  const resolveFromEvent = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return resolveNearestColumnIndex({
      clientX: e.clientX,
      rectLeft: rect.left,
      rectWidth: rect.width,
      viewBoxWidth: w,
      padL,
      plotW,
      columnCount: count,
    });
  };

  return (
    <div
      data-testid="rolling-renewal-chart"
      style={{
        padding: 10,
        borderRadius: 10,
        background: 'var(--surface-secondary)',
        border: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--status-success-text)', display: 'flex', alignItems: 'center', gap: 5 }}>
          <CalendarClock size={12} />
          <span>{isVi ? 'LỊCH GIA HẠN SẮP TỚI' : 'UPCOMING RENEWALS'}</span>
          <span className="pill mono" style={{ fontSize: 9.5 }}>
            {formatCurrency(totalWindowUsd, locale)}
          </span>
          {totalPastDue > 0 && (
            <span className="pill pill-amber mono" style={{ fontSize: 9.5 }}>
              {totalPastDue} {isVi ? 'quá hạn' : 'past due'}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 3 }}>
          {([15, 30] as RenewalWindowDays[]).map((d) => (
            <button
              key={d}
              type="button"
              data-testid={`renewal-range-${d}`}
              className={`btn btn-xs ${windowDays === d ? 'btn-dev-primary' : 'btn-outline'}`}
              style={{ padding: '1px 7px', fontSize: 10 }}
              onClick={() => {
                setWindowDays(d);
                setHoverIdx(null);
                setPinnedIdx(null);
              }}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        tabIndex={0}
        style={{ width: '100%', height: 132, display: 'block', touchAction: 'manipulation', outline: 'none', cursor: 'crosshair' }}
        role="img"
        aria-label={isVi ? 'Biểu đồ lịch gia hạn' : 'Upcoming Renewal Revenue Chart'}
        onPointerMove={(e) => {
          if (e.pointerType === 'touch') return;
          const idx = resolveFromEvent(e);
          if (idx !== null) setHoverIdx((prev) => (prev === idx ? prev : idx));
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'touch') return;
          setHoverIdx((prev) => (prev === null ? prev : null));
        }}
        onPointerDown={(e) => {
          const idx = resolveFromEvent(e);
          if (idx === null) return;
          setPinnedIdx((prev) => (e.pointerType === 'touch' ? idx : prev === idx ? null : idx));
        }}
        onKeyDown={(e) => handleBandKeyDown(e, count, activeIdx, setPinnedIdx)}
      >
        <g style={{ pointerEvents: 'none' }}>
          {[0, 0.5, 1].map((frac) => {
            const y = padT + plotH - frac * plotH;
            return (
              <g key={frac}>
                <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth={1} />
                <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="var(--text-muted)" className="mono">
                  {formatCurrency(maxVal * frac, locale)}
                </text>
              </g>
            );
          })}

          {isInteractive && (
            <rect
              x={padL + activeIdx * colStep}
              y={padT}
              width={colStep}
              height={plotH}
              rx={2}
              fill="rgba(148,163,184,0.13)"
            />
          )}

          {buckets.map((b, i) => {
            const cx = padL + i * colStep + colStep / 2;
            const x = cx - barW / 2;
            const collH = (b.collectedTodayUsd / maxVal) * plotH;
            const schedH = (b.scheduledPendingUsd / maxVal) * plotH;
            const totalH = collH + schedH;
            const baseBottom = padT + plotH;
            const colOpacity = isInteractive ? (i === activeIdx ? 1 : 0.65) : 0.88;

            return (
              <g key={b.day} data-testid={`renewal-col-${i}`}>
                {totalH <= 0 ? (
                  <rect x={x} y={baseBottom - 1.5} width={barW} height={1.5} fill="rgba(148,163,184,0.22)" />
                ) : (
                  <>
                    {b.collectedTodayUsd > 0 && (
                      <rect
                        x={x}
                        y={baseBottom - collH}
                        width={barW}
                        height={Math.max(2, collH)}
                        rx={1.5}
                        fill="#10b981"
                        fillOpacity={colOpacity}
                        style={{ transition: 'fill-opacity 0.12s ease' }}
                      />
                    )}
                    {b.scheduledPendingUsd > 0 && (
                      <rect
                        x={x}
                        y={baseBottom - collH - schedH}
                        width={barW}
                        height={Math.max(2, schedH)}
                        rx={1.5}
                        fill="#06b6d4"
                        fillOpacity={colOpacity}
                        style={{ transition: 'fill-opacity 0.12s ease' }}
                      />
                    )}
                  </>
                )}
                {(i % labelStride === 0 || i === count - 1) && (
                  <text x={cx} y={h - 6} textAnchor="middle" fontSize="8.5" fill="var(--text-muted)" className="mono">
                    {b.dateLabel}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Permanently Mounted Fixed-Height Information Row */}
      <div
        data-testid="renewal-chart-info-row"
        data-active-index={activeIdx}
        data-interaction-mode={isInteractive ? 'active' : 'default'}
        style={getInfoRowStyle(isInteractive)}
      >
        {activeBucket ? (
          <>
            <strong className="mono" style={{ color: 'var(--text-primary)', flexShrink: 0 }}>
              {activeBucket.fullDateLabel} (D{activeBucket.day})
            </strong>
            <span style={{ flexShrink: 0 }} title={formatExactCurrency(activeBucket.collectedTodayUsd, locale)}>
              {isVi ? 'Đã thu:' : 'Collected:'}{' '}
              <strong className="mono" style={{ color: '#10b981' }}>
                {formatCurrency(activeBucket.collectedTodayUsd, locale)}
              </strong>
            </span>
            <span style={{ flexShrink: 0 }} title={formatExactCurrency(activeBucket.scheduledPendingUsd, locale)}>
              {isVi ? 'Dự kiến:' : 'Scheduled:'}{' '}
              <strong className="mono" style={{ color: '#06b6d4' }}>
                {formatCurrency(activeBucket.scheduledPendingUsd, locale)}
              </strong>
            </span>
            {activeBucket.subscriberCount > 0 && (
              <span className="mono" style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                ({activeBucket.subscriberCount} {isVi ? 'gói' : 'subs'})
              </span>
            )}
          </>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>
            {isVi ? 'Chưa có lịch gia hạn' : 'No renewal schedule data'}
          </span>
        )}
      </div>
    </div>
  );
}

export function CashInflowCompositionChart({
  metrics,
  currentDay,
  locale,
  isVi,
  activeModelsLabel,
}: {
  metrics: ProductBusinessMetrics;
  currentDay: number;
  locale: Locale;
  isVi: boolean;
  activeModelsLabel: string;
}) {
  const [period, setPeriod] = useState<InflowGroupingPeriod>('monthly');
  const [hiddenIds, setHiddenIds] = useState<InflowCatKey[]>([]);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const series = useMemo(
    () => buildCashInflowCompositionSeries({ metrics, period, currentDay }),
    [metrics, period, currentDay]
  );

  const count = series.length;
  const defaultIdx = useMemo(() => getDefaultInflowIndex(series), [series]);
  const safePinned = pinnedIdx !== null && pinnedIdx < count ? pinnedIdx : null;
  const safeHover = hoverIdx !== null && hoverIdx < count ? hoverIdx : null;
  const activeIdx = safeHover ?? safePinned ?? defaultIdx;
  const isInteractive = safeHover !== null || safePinned !== null;
  const activePoint = series[activeIdx] ?? null;

  const visibleCats = INFLOW_CATEGORIES.filter((c) => !hiddenIds.includes(c.id));
  const toggleCat = (id: InflowCatKey) => {
    setHiddenIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < INFLOW_CATEGORIES.length - 1
        ? [...prev, id]
        : prev
    );
  };

  const maxStack = Math.max(
    1,
    ...series.map((b) => visibleCats.reduce((sum, c) => sum + b[c.id], 0))
  );
  const totalVisibleInflow = series.reduce(
    (s, b) => s + visibleCats.reduce((cs, c) => cs + b[c.id], 0),
    0
  );
  const totalRefunds = series.reduce((s, b) => s + b.refundsUsd, 0);

  const w = 420;
  const h = 152;
  const padL = 54;
  const padR = 10;
  const padT = 10;
  const padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const colStep = plotW / Math.max(1, count);
  const barW = Math.max(8, Math.min(34, colStep * 0.6));

  const resolveFromEvent = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return resolveNearestColumnIndex({
      clientX: e.clientX,
      rectLeft: rect.left,
      rectWidth: rect.width,
      viewBoxWidth: w,
      padL,
      plotW,
      columnCount: count,
    });
  };

  return (
    <div
      className="card"
      data-testid="cash-inflow-composition-chart"
      style={{
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        background: 'var(--surface-panel)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 800, color: 'var(--status-success-text)' }}>
          {isVi ? 'Cơ cấu Dòng tiền Thu' : 'Cash Inflow Composition'}
        </h3>
        <div style={{ display: 'flex', gap: 3 }}>
          {([
            ['monthly', isVi ? 'Tháng' : 'Monthly'],
            ['quarterly', isVi ? 'Quý' : 'Quarterly'],
            ['yearly', isVi ? 'Năm' : 'Yearly'],
          ] as Array<[InflowGroupingPeriod, string]>).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              data-testid={`inflow-period-${k}`}
              className={`btn btn-xs ${period === k ? 'btn-dev-primary' : 'btn-outline'}`}
              style={{ padding: '1px 7px', fontSize: 10 }}
              onClick={() => {
                setPeriod(k);
                setHoverIdx(null);
                setPinnedIdx(null);
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Category Toggle Pills */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {INFLOW_CATEGORIES.map((c) => {
          const enabled = !hiddenIds.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              data-testid={`inflow-toggle-${c.id}`}
              aria-pressed={enabled}
              onClick={() => toggleCat(c.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 7px',
                borderRadius: 99,
                fontSize: 9.5,
                fontWeight: 700,
                cursor: 'pointer',
                border: `1px solid ${enabled ? c.color : 'rgba(148,163,184,0.3)'}`,
                background: enabled ? `${c.color}20` : 'transparent',
                color: enabled ? 'var(--text-primary)' : 'var(--text-muted)',
                opacity: enabled ? 1 : 0.55,
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: 2, background: c.color }} />
              {isVi ? c.labelVi : c.labelEn}
            </button>
          );
        })}
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        tabIndex={0}
        style={{ width: '100%', height: 152, display: 'block', touchAction: 'manipulation', outline: 'none', cursor: 'crosshair' }}
        role="img"
        aria-label={isVi ? 'Biểu đồ cơ cấu dòng tiền thu' : 'Cash Inflow Composition Chart'}
        onPointerMove={(e) => {
          if (e.pointerType === 'touch') return;
          const idx = resolveFromEvent(e);
          if (idx !== null) setHoverIdx((prev) => (prev === idx ? prev : idx));
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'touch') return;
          setHoverIdx((prev) => (prev === null ? prev : null));
        }}
        onPointerDown={(e) => {
          const idx = resolveFromEvent(e);
          if (idx === null) return;
          setPinnedIdx((prev) => (e.pointerType === 'touch' ? idx : prev === idx ? null : idx));
        }}
        onKeyDown={(e) => handleBandKeyDown(e, count, activeIdx, setPinnedIdx)}
      >
        <g style={{ pointerEvents: 'none' }}>
          {[0, 0.5, 1].map((frac) => {
            const y = padT + plotH - frac * plotH;
            return (
              <g key={frac}>
                <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth={1} />
                <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="var(--text-muted)" className="mono">
                  {formatCurrency(maxStack * frac, locale)}
                </text>
              </g>
            );
          })}

          {isInteractive && (
            <rect
              x={padL + activeIdx * colStep}
              y={padT}
              width={colStep}
              height={plotH}
              rx={2}
              fill="rgba(148,163,184,0.13)"
            />
          )}

          {series.map((b, i) => {
            const cx = padL + i * colStep + colStep / 2;
            const x = cx - barW / 2;
            let curY = padT + plotH;
            const colOpacity = isInteractive ? (i === activeIdx ? 1 : 0.65) : 0.88;
            return (
              <g key={b.key}>
                {visibleCats.map((c) => {
                  const v = b[c.id];
                  if (v <= 0) return null;
                  const segH = Math.max(2, (v / maxStack) * plotH);
                  curY -= segH;
                  return (
                    <rect
                      key={c.id}
                      x={x}
                      y={curY}
                      width={barW}
                      height={segH}
                      fill={c.color}
                      fillOpacity={colOpacity}
                      style={{ transition: 'fill-opacity 0.12s ease' }}
                    />
                  );
                })}
                <text x={cx} y={h - 6} textAnchor="middle" fontSize="9" fill="var(--text-muted)" className="mono">
                  {b.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Permanently Mounted Fixed-Height Information Row */}
      <div
        data-testid="inflow-chart-info-row"
        data-active-index={activeIdx}
        data-interaction-mode={isInteractive ? 'active' : 'default'}
        style={getInfoRowStyle(isInteractive)}
      >
        {activePoint ? (
          <>
            <strong className="mono" style={{ color: 'var(--text-primary)', flexShrink: 0 }}>
              {activePoint.label}
            </strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden', flex: 1 }}>
              {visibleCats
                .filter((c) => activePoint[c.id] > 0)
                .map((c) => (
                  <span
                    key={c.id}
                    className="mono"
                    style={{ color: c.color, flexShrink: 0 }}
                    title={`${isVi ? c.labelVi : c.labelEn}: ${formatExactCurrency(activePoint[c.id], locale)}`}
                  >
                    {isVi ? c.labelVi : c.labelEn}: {formatCurrency(activePoint[c.id], locale)}
                  </span>
                ))}
              {visibleCats.every((c) => activePoint[c.id] <= 0) && (
                <span className="mono" style={{ color: 'var(--text-muted)' }}>
                  {formatCurrency(0, locale)}
                </span>
              )}
            </div>
          </>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>
            {isVi ? 'Chưa có dữ liệu dòng tiền' : 'No cash inflow data'}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 10.5, color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: 5 }}>
        <span>
          {isVi ? 'Tổng thu hiển thị:' : 'Visible Total:'}{' '}
          <strong className="mono" style={{ color: 'var(--text-primary)' }}>{formatCurrency(totalVisibleInflow, locale)}</strong>
          {hiddenIds.length > 0 && (
            <span> ({isVi ? 'đã ẩn một số nguồn' : 'some categories hidden'})</span>
          )}
        </span>
        {totalRefunds > 0 && (
          <span className="mono" style={{ color: 'var(--status-danger-text)' }}>
            {isVi ? 'Hoàn tiền:' : 'Refunds:'} −{formatCurrency(totalRefunds, locale)}
          </span>
        )}
        <span>{activeModelsLabel}</span>
      </div>
    </div>
  );
}

export function ConversionAndCostChart({
  metrics,
  locale,
  isVi,
}: {
  metrics: ProductBusinessMetrics;
  locale: Locale;
  isVi: boolean;
}) {
  const [period, setPeriod] = useState<ConversionCostPeriod>('daily');
  const [showConv, setShowConv] = useState(true);
  const [showCost, setShowCost] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const series = useMemo(
    () => buildConversionAndActualCostSeries({ metrics, period }),
    [metrics, period]
  );

  const count = series.length;
  const defaultIdx = useMemo(() => getDefaultConversionCostIndex(series), [series]);
  const safePinned = pinnedIdx !== null && pinnedIdx < count ? pinnedIdx : null;
  const safeHover = hoverIdx !== null && hoverIdx < count ? hoverIdx : null;
  const activeIdx = safeHover ?? safePinned ?? defaultIdx;
  const isInteractive = safeHover !== null || safePinned !== null;
  const activePoint = series[activeIdx] ?? null;

  const maxConv = Math.max(
    10,
    ...series.map((b) => b.conversionPct ?? 0)
  );
  const maxCost = Math.max(
    1,
    ...series.map((b) => b.actualTotalCostUsd)
  );

  const w = 420;
  const h = 152;
  const padL = showConv ? 42 : 16;
  const padR = showCost ? 54 : 16;
  const padT = 10;
  const padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const colStep = plotW / Math.max(1, count);
  const clusterCount = (showConv ? 1 : 0) + (showCost ? 1 : 0);
  const barW = Math.max(5, Math.min(20, (colStep * 0.68) / Math.max(1, clusterCount)));

  const resolveFromEvent = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return resolveNearestColumnIndex({
      clientX: e.clientX,
      rectLeft: rect.left,
      rectWidth: rect.width,
      viewBoxWidth: w,
      padL,
      plotW,
      columnCount: count,
    });
  };

  return (
    <div
      className="card"
      data-testid="conversion-and-cost-chart"
      style={{
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        background: 'var(--surface-panel)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 800, color: 'var(--status-info-text)' }}>
          {isVi ? 'Chuyển đổi & Chi phí Thực tế' : 'Conversion Rate & Actual Cost'}
        </h3>
        <div style={{ display: 'flex', gap: 3 }}>
          {([
            ['daily', isVi ? 'Ngày' : 'Daily'],
            ['monthly', isVi ? 'Tháng' : 'Monthly'],
            ['yearly', isVi ? 'Năm' : 'Yearly'],
          ] as Array<[ConversionCostPeriod, string]>).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              data-testid={`conv-cost-period-${k}`}
              className={`btn btn-xs ${period === k ? 'btn-dev-primary' : 'btn-outline'}`}
              style={{ padding: '1px 7px', fontSize: 10 }}
              onClick={() => {
                setPeriod(k);
                setHoverIdx(null);
                setPinnedIdx(null);
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Independent Metric Toggles */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button
          type="button"
          data-testid="toggle-conversion-rate"
          aria-pressed={showConv}
          onClick={() => setShowConv((v) => !v)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '2px 8px',
            borderRadius: 99,
            fontSize: 10,
            fontWeight: 700,
            cursor: 'pointer',
            border: `1px solid ${showConv ? '#10b981' : 'rgba(148,163,184,0.3)'}`,
            background: showConv ? 'rgba(16,185,129,0.16)' : 'transparent',
            color: showConv ? 'var(--text-primary)' : 'var(--text-muted)',
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: 2, background: '#10b981' }} />
          {isVi ? 'Tỷ lệ Chuyển đổi (%)' : 'Conversion Rate (%)'}
        </button>

        <button
          type="button"
          data-testid="toggle-actual-cost"
          aria-pressed={showCost}
          onClick={() => setShowCost((v) => !v)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '2px 8px',
            borderRadius: 99,
            fontSize: 10,
            fontWeight: 700,
            cursor: 'pointer',
            border: `1px solid ${showCost ? '#ef4444' : 'rgba(148,163,184,0.3)'}`,
            background: showCost ? 'rgba(239,68,68,0.16)' : 'transparent',
            color: showCost ? 'var(--text-primary)' : 'var(--text-muted)',
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: 2, background: '#ef4444' }} />
          {isVi ? 'Chi phí Thực tế ($)' : 'Actual Cost ($)'}
        </button>
      </div>

      {!showConv && !showCost ? (
        <div
          className="inset-panel"
          style={{
            height: 152,
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 11.5,
            color: 'var(--text-muted)',
            textAlign: 'center',
            padding: 16,
          }}
        >
          {isVi ? 'Hãy bật ít nhất một chỉ số để hiển thị.' : 'Enable at least one metric to display.'}
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${w} ${h}`}
          tabIndex={0}
          style={{ width: '100%', height: 152, display: 'block', touchAction: 'manipulation', outline: 'none', cursor: 'crosshair' }}
          role="img"
          aria-label={isVi ? 'Biểu đồ chuyển đổi và chi phí thực tế' : 'Conversion Rate and Actual Cost Chart'}
          onPointerMove={(e) => {
            if (e.pointerType === 'touch') return;
            const idx = resolveFromEvent(e);
            if (idx !== null) setHoverIdx((prev) => (prev === idx ? prev : idx));
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'touch') return;
            setHoverIdx((prev) => (prev === null ? prev : null));
          }}
          onPointerDown={(e) => {
            const idx = resolveFromEvent(e);
            if (idx === null) return;
            setPinnedIdx((prev) => (e.pointerType === 'touch' ? idx : prev === idx ? null : idx));
          }}
          onKeyDown={(e) => handleBandKeyDown(e, count, activeIdx, setPinnedIdx)}
        >
          <g style={{ pointerEvents: 'none' }}>
            {[0, 0.5, 1].map((frac) => {
              const y = padT + plotH - frac * plotH;
              return (
                <g key={frac}>
                  <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth={1} />
                  {showConv && (
                    <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="#10b981" className="mono">
                      {(maxConv * frac).toFixed(0)}%
                    </text>
                  )}
                  {showCost && (
                    <text x={padL + plotW + 5} y={y + 3} textAnchor="start" fontSize="8.5" fill="#ef4444" className="mono">
                      {formatCurrency(maxCost * frac, locale)}
                    </text>
                  )}
                </g>
              );
            })}

            {isInteractive && (
              <rect
                x={padL + activeIdx * colStep}
                y={padT}
                width={colStep}
                height={plotH}
                rx={2}
                fill="rgba(148,163,184,0.13)"
              />
            )}

            {series.map((b, i) => {
              const cx = padL + i * colStep + colStep / 2;
              const convOffset = showConv && showCost ? -barW - 1.5 : -barW / 2;
              const costOffset = showConv && showCost ? 1.5 : -barW / 2;
              const baseBottom = padT + plotH;
              const convH = b.conversionPct !== null ? Math.max(2, (b.conversionPct / maxConv) * plotH) : 0;
              const costH = b.actualTotalCostUsd > 0 ? Math.max(2, (b.actualTotalCostUsd / maxCost) * plotH) : 0;
              const colOpacity = isInteractive ? (i === activeIdx ? 1 : 0.65) : 0.88;

              return (
                <g key={b.key}>
                  {showConv && b.conversionPct !== null && (
                    <rect
                      x={cx + convOffset}
                      y={baseBottom - convH}
                      width={barW}
                      height={convH}
                      rx={1.5}
                      fill="#10b981"
                      fillOpacity={colOpacity}
                      style={{ transition: 'fill-opacity 0.12s ease' }}
                    />
                  )}
                  {showCost && b.actualTotalCostUsd > 0 && (
                    <rect
                      x={cx + costOffset}
                      y={baseBottom - costH}
                      width={barW}
                      height={costH}
                      rx={1.5}
                      fill="#ef4444"
                      fillOpacity={colOpacity}
                      style={{ transition: 'fill-opacity 0.12s ease' }}
                    />
                  )}
                  {(count <= 8 || i % Math.ceil(count / 7) === 0 || i === count - 1) && (
                    <text x={cx} y={h - 6} textAnchor="middle" fontSize="8.5" fill="var(--text-muted)" className="mono">
                      {b.label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      )}

      {/* Permanently Mounted Fixed-Height Information Row */}
      <div
        data-testid="conv-cost-chart-info-row"
        data-active-index={activeIdx}
        data-interaction-mode={isInteractive ? 'active' : 'default'}
        style={getInfoRowStyle(isInteractive && (showConv || showCost))}
      >
        {!showConv && !showCost ? (
          <span style={{ color: 'var(--text-muted)' }}>
            {isVi ? 'Không có chỉ số nào đang bật' : 'No metrics enabled'}
          </span>
        ) : activePoint ? (
          <>
            <strong className="mono" style={{ color: 'var(--text-primary)', flexShrink: 0 }}>
              {activePoint.label}
            </strong>
            {showConv && (
              <span className="mono" style={{ color: '#10b981', flexShrink: 0 }}>
                {activePoint.conversionPct === null
                  ? 'N/A (0 visitors)'
                  : `${activePoint.conversionPct.toFixed(2)}% (${activePoint.conversionNumerator}/${activePoint.conversionDenominator})`}
              </span>
            )}
            {showCost && (
              <span
                className="mono"
                style={{ color: '#ef4444', flexShrink: 0 }}
                title={formatExactCurrency(activePoint.actualTotalCostUsd, locale)}
              >
                {formatCurrency(activePoint.actualTotalCostUsd, locale)}
              </span>
            )}
          </>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>
            {isVi ? 'Chưa có dữ liệu kỳ này' : 'No period data'}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: 5 }}>
        <span>{isVi ? 'Chi phí AI phát triển lũy kế:' : 'Lifetime Dev AI Cost:'}</span>
        <strong className="mono" style={{ color: 'var(--text-primary)' }}>{formatCurrency(metrics.developmentAiCost, locale)}</strong>
      </div>
    </div>
  );
}
