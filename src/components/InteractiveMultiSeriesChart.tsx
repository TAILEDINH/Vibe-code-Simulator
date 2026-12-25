import { useMemo, useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, X } from 'lucide-react';
import { formatCompactNumber, formatCurrency, formatExactCurrency } from '../i18n/format';
import type { Locale } from '../i18n/types';

export type MetricUnitKind = 'currency' | 'percent' | 'count';
export type SeriesRenderKind = 'line' | 'bar' | 'area';
export type AnalyticsPeriodKey = '30d' | '90d' | '6m' | '12m' | 'all';

/**
 * Stable semantic palette used consistently across Market Share, Financial Reporting, Tax, and Banking.
 */
export const METRIC_SERIES_COLORS = {
  revenue: '#10b981',     // Emerald
  marketSpend: '#06b6d4', // Cyan
  customers: '#3b82f6',   // Blue
  competitor: '#8b5cf6',  // Violet
  tax: '#f59e0b',         // Amber
  expense: '#ef4444',     // Coral
  neutral: '#94a3b8',     // Neutral Slate
} as const;

export interface MultiSeriesPoint {
  label: string;
  day?: number;
  values: Record<string, number | null>;
}

export interface MultiSeriesDefinition {
  id: string;
  label: string;
  color: string;
  unit: MetricUnitKind;
  renderKind: SeriesRenderKind;
  origin?: 'actual' | 'estimated';
  defaultVisible?: boolean;
}

export function computeIndexedSeriesValues(
  values: Array<number | null>
): Array<number | null> {
  const baseline = values.find((v): v is number => typeof v === 'number' && Number.isFinite(v) && v !== 0);
  if (baseline === undefined || baseline === 0) {
    return values.map((v) => (v === null ? null : 0));
  }
  return values.map((v) => {
    if (v === null || !Number.isFinite(v)) return null;
    return Math.round((v / baseline) * 1000) / 10;
  });
}

export function getAvailableAnalyticsPeriods(observedCount: number): Array<{
  key: AnalyticsPeriodKey;
  labelEn: string;
  labelVi: string;
  maxPoints: number;
  enabled: boolean;
}> {
  return [
    { key: '30d', labelEn: '30d', labelVi: '30n', maxPoints: 30, enabled: observedCount >= 1 },
    { key: '90d', labelEn: '90d', labelVi: '90n', maxPoints: 90, enabled: observedCount >= 3 },
    { key: '6m', labelEn: '6M', labelVi: '6T', maxPoints: 180, enabled: observedCount >= 6 },
    { key: '12m', labelEn: '12M', labelVi: '12T', maxPoints: 360, enabled: observedCount >= 12 },
    { key: 'all', labelEn: 'All', labelVi: 'Tất cả', maxPoints: Number.POSITIVE_INFINITY, enabled: observedCount >= 1 },
  ];
}

function formatMetricValue(
  val: number,
  unit: MetricUnitKind,
  locale: Locale,
  exact = false,
  isIndexed = false
): string {
  if (isIndexed) return `${val.toFixed(1)}`;
  if (unit === 'currency') {
    return exact ? formatExactCurrency(val, locale) : formatCurrency(val, locale);
  }
  if (unit === 'percent') return `${val.toFixed(2)}%`;
  return exact ? Math.round(val).toLocaleString() : formatCompactNumber(Math.round(val), locale);
}

interface InteractiveMultiSeriesChartProps {
  title: string;
  subtitle?: string;
  points: MultiSeriesPoint[];
  series: MultiSeriesDefinition[];
  locale: Locale;
  isVi: boolean;
  onClose?: () => void;
  testId?: string;
  emptyText?: string;
}

/**
 * Reusable Soft Cyber Layers interactive multi-series chart:
 * - Independent per-series visibility toggles (multiple simultaneous series allowed)
 * - Mixed chart types (line, bar, area)
 * - Proper mixed-unit handling (Dual Y-Axis OR optional Base=100 Indexed comparison)
 * - Honest gap handling (null values break SVG path segments)
 * - Interactive crosshair hover/focus tooltip with exact value, unit, and provenance
 */
export function InteractiveMultiSeriesChart({
  title,
  subtitle,
  points,
  series,
  locale,
  isVi,
  onClose,
  testId = 'interactive-multi-series-chart',
  emptyText,
}: InteractiveMultiSeriesChartProps) {
  const [visibleIds, setVisibleIds] = useState<string[]>(() => {
    const defaults = series.filter((s) => s.defaultVisible !== false).map((s) => s.id);
    return defaults.length > 0 ? defaults : series.slice(0, 2).map((s) => s.id);
  });
  const [periodKey, setPeriodKey] = useState<AnalyticsPeriodKey>('all');
  const [indexedMode, setIndexedMode] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const availablePeriods = useMemo(
    () => getAvailableAnalyticsPeriods(points.length),
    [points.length]
  );

  const filteredPoints = useMemo(() => {
    const spec = availablePeriods.find((p) => p.key === periodKey);
    if (!spec || !Number.isFinite(spec.maxPoints)) return points;
    return points.slice(-spec.maxPoints);
  }, [points, periodKey, availablePeriods]);

  const activeSeries = useMemo(
    () => series.filter((s) => visibleIds.includes(s.id)),
    [series, visibleIds]
  );

  const distinctUnits = useMemo(
    () => Array.from(new Set(activeSeries.map((s) => s.unit))),
    [activeSeries]
  );

  const hasMixedUnits = distinctUnits.length > 1;
  const primaryUnit: MetricUnitKind = distinctUnits[0] ?? 'currency';
  const secondaryUnit: MetricUnitKind | null =
    !indexedMode && distinctUnits.length > 1 ? distinctUnits[1] : null;

  const seriesData = useMemo(() => {
    return activeSeries.map((s) => {
      const raw = filteredPoints.map((pt) => {
        const v = pt.values[s.id];
        return typeof v === 'number' && Number.isFinite(v) ? v : null;
      });
      const vals = indexedMode ? computeIndexedSeriesValues(raw) : raw;
      return { def: s, raw, vals };
    });
  }, [activeSeries, filteredPoints, indexedMode]);

  const toggleSeries = (id: string) => {
    setVisibleIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  };

  if (filteredPoints.length === 0) {
    return (
      <div className="inset-panel" data-testid={testId} style={{ padding: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <strong style={{ fontSize: 13 }}>{title}</strong>
          {onClose && (
            <button type="button" className="btn btn-outline btn-xs" onClick={onClose} aria-label={isVi ? 'Đóng biểu đồ' : 'Close chart'}>
              <X size={12} />
            </button>
          )}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {emptyText ?? (isVi ? 'Chưa có dữ liệu lịch sử thực tế để vẽ biểu đồ.' : 'No actual historical observations recorded yet.')}
        </div>
      </div>
    );
  }

  const width = 680;
  const height = 220;
  const padL = 64;
  const padR = secondaryUnit ? 62 : 20;
  const padT = 18;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const getAxisBounds = (unitFilter: MetricUnitKind | 'all') => {
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const sd of seriesData) {
      if (unitFilter !== 'all' && sd.def.unit !== unitFilter) continue;
      for (const v of sd.vals) {
        if (v === null) continue;
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 100 };
    if (min > 0) min = 0;
    if (min === max) max = min === 0 ? 100 : min * 1.2;
    const span = max - min;
    return { min, max: max + span * 0.08 };
  };

  const leftBounds = indexedMode ? getAxisBounds('all') : getAxisBounds(primaryUnit);
  const rightBounds = secondaryUnit ? getAxisBounds(secondaryUnit) : null;

  const xFor = (i: number) =>
    filteredPoints.length <= 1 ? padL + plotW / 2 : padL + (i / (filteredPoints.length - 1)) * plotW;

  const yFor = (val: number, unit: MetricUnitKind) => {
    const b = !indexedMode && secondaryUnit && unit === secondaryUnit && rightBounds ? rightBounds : leftBounds;
    const frac = (val - b.min) / Math.max(1e-6, b.max - b.min);
    return padT + plotH - frac * plotH;
  };

  const buildPath = (vals: Array<number | null>, unit: MetricUnitKind): string => {
    let d = '';
    let penDown = false;
    vals.forEach((v, i) => {
      if (v === null) {
        penDown = false;
        return;
      }
      const x = xFor(i).toFixed(1);
      const y = yFor(v, unit).toFixed(1);
      d += penDown ? ` L ${x} ${y}` : ` M ${x} ${y}`;
      penDown = true;
    });
    return d.trim();
  };

  const barSeriesCount = Math.max(1, seriesData.filter((sd) => sd.def.renderKind === 'bar').length);
  const barWidth = Math.max(4, Math.min(24, (plotW / Math.max(1, filteredPoints.length)) * (0.62 / barSeriesCount)));
  let barIdx = 0;

  const firstLabel = filteredPoints[0]?.label ?? '';
  const lastLabel = filteredPoints[filteredPoints.length - 1]?.label ?? '';

  return (
    <div
      className="inset-panel"
      data-testid={testId}
      style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, borderTop: '2px solid rgba(6,182,212,0.45)' }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <BarChart3 size={14} color="#06b6d4" />
            <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>{title}</strong>
            {indexedMode && (
              <span className="pill" style={{ fontSize: 9.5, background: 'rgba(139,92,246,0.16)', color: '#8b5cf6' }}>
                {isVi ? 'Chỉ số (Gốc = 100)' : 'Indexed (Base = 100)'}
              </span>
            )}
            {!indexedMode && secondaryUnit && (
              <span className="pill" style={{ fontSize: 9.5, background: 'rgba(6,182,212,0.14)', color: '#06b6d4' }}>
                {isVi ? '2 trục Y' : 'Dual Axis'}
              </span>
            )}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
            {subtitle ?? ''}
            {firstLabel && lastLabel ? ` · ${isVi ? 'Quan sát' : 'Observed'}: ${firstLabel} – ${lastLabel}` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {/* Mixed-unit Indexed toggle */}
          {hasMixedUnits && (
            <button
              type="button"
              data-testid={`${testId}-index-toggle`}
              className={`btn btn-xs ${indexedMode ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setIndexedMode((v) => !v)}
            >
              {isVi ? 'Base = 100' : 'Index 100'}
            </button>
          )}
          {/* Reporting Period Selector */}
          <div style={{ display: 'flex', gap: 3 }}>
            {availablePeriods.map((p) => (
              <button
                key={p.key}
                type="button"
                disabled={!p.enabled}
                className={`btn btn-xs ${periodKey === p.key ? 'btn-dev-primary' : 'btn-outline'}`}
                style={{ opacity: p.enabled ? 1 : 0.4, padding: '2px 7px', fontSize: 10 }}
                onClick={() => setPeriodKey(p.key)}
              >
                {isVi ? p.labelVi : p.labelEn}
              </button>
            ))}
          </div>
          {onClose && (
            <button
              type="button"
              data-testid={`${testId}-close`}
              className="btn btn-outline btn-xs"
              onClick={onClose}
              aria-label={isVi ? 'Đóng biểu đồ' : 'Close chart'}
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Independent Multi-Series Legend Toggle Pills */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} data-testid={`${testId}-legend`}>
        {series.map((s) => {
          const enabled = visibleIds.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              data-testid={`series-toggle-${s.id}`}
              aria-pressed={enabled}
              onClick={() => toggleSeries(s.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 9px',
                borderRadius: 99,
                fontSize: 10.5,
                fontWeight: 700,
                cursor: 'pointer',
                border: `1px solid ${enabled ? s.color : 'rgba(148,163,184,0.3)'}`,
                background: enabled ? `${s.color}22` : 'transparent',
                color: enabled ? 'var(--text-primary)' : 'var(--text-muted)',
                opacity: enabled ? 1 : 0.55,
              }}
            >
              <span
                style={{
                  width: s.renderKind === 'bar' ? 8 : 10,
                  height: s.renderKind === 'bar' ? 8 : 3,
                  borderRadius: s.renderKind === 'bar' ? 2 : 99,
                  background: s.color,
                  display: 'inline-block',
                }}
              />
              <span>{s.label}</span>
              <span style={{ fontSize: 9.5, opacity: 0.75 }}>
                ({s.unit === 'currency' ? '$' : s.unit === 'percent' ? '%' : '#'})
              </span>
            </button>
          );
        })}
      </div>

      {/* SVG Plot */}
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', maxHeight: 240, display: 'block' }} role="img" aria-label={title}>
          {/* Horizontal gridlines + Left Y-axis */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const val = leftBounds.min + (leftBounds.max - leftBounds.min) * frac;
            const y = padT + plotH - frac * plotH;
            return (
              <g key={frac}>
                <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth={1} />
                <text x={padL - 7} y={y + 3.5} textAnchor="end" fontSize="9.5" fill="var(--text-muted)" className="mono">
                  {formatMetricValue(val, primaryUnit, locale, false, indexedMode)}
                </text>
                {rightBounds && secondaryUnit && (
                  <text x={padL + plotW + 7} y={y + 3.5} textAnchor="start" fontSize="9.5" fill="var(--text-muted)" className="mono">
                    {formatMetricValue(
                      rightBounds.min + (rightBounds.max - rightBounds.min) * frac,
                      secondaryUnit,
                      locale,
                      false,
                      false
                    )}
                  </text>
                )}
              </g>
            );
          })}

          {/* Bars first so lines remain crisp on top */}
          {seriesData.map((sd) => {
            if (sd.def.renderKind !== 'bar') return null;
            const currentBarIdx = barIdx++;
            const offset = (currentBarIdx - (barSeriesCount - 1) / 2) * (barWidth + 2);
            const zeroY = yFor(0, sd.def.unit);
            return (
              <g key={`bar-${sd.def.id}`}>
                {sd.vals.map((v, i) => {
                  if (v === null) return null;
                  const x = xFor(i) + offset - barWidth / 2;
                  const yVal = yFor(v, sd.def.unit);
                  const top = Math.min(yVal, zeroY);
                  const h = Math.max(1.5, Math.abs(zeroY - yVal));
                  return (
                    <rect
                      key={i}
                      x={x}
                      y={top}
                      width={barWidth}
                      height={h}
                      rx={2}
                      fill={sd.def.color}
                      fillOpacity={0.72}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Area & Line Series */}
          {seriesData.map((sd) => {
            if (sd.def.renderKind === 'bar') return null;
            const d = buildPath(sd.vals, sd.def.unit);
            if (!d) return null;
            return (
              <g key={`line-${sd.def.id}`}>
                <path d={d} fill="none" stroke={sd.def.color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
                {sd.vals.map((v, i) => {
                  if (v === null) return null;
                  return (
                    <circle
                      key={i}
                      cx={xFor(i)}
                      cy={yFor(v, sd.def.unit)}
                      r={hoverIdx === i ? 4.5 : 2.8}
                      fill={sd.def.color}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* X-axis labels */}
          {filteredPoints.map((pt, i) => {
            const step = Math.max(1, Math.ceil(filteredPoints.length / 8));
            if (i % step !== 0 && i !== filteredPoints.length - 1) return null;
            return (
              <text key={`xl-${i}`} x={xFor(i)} y={height - 10} textAnchor="middle" fontSize="9.5" fill="var(--text-muted)" className="mono">
                {pt.label}
              </text>
            );
          })}

          {/* Interactive hover columns */}
          {filteredPoints.map((_, i) => {
            const colW = filteredPoints.length <= 1 ? plotW : plotW / (filteredPoints.length - 1);
            return (
              <rect
                key={`hit-${i}`}
                x={Math.max(padL, xFor(i) - colW / 2)}
                y={padT}
                width={colW}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            );
          })}

          {hoverIdx !== null && filteredPoints[hoverIdx] && (
            <line
              x1={xFor(hoverIdx)}
              y1={padT}
              x2={xFor(hoverIdx)}
              y2={padT + plotH}
              stroke="rgba(148,163,184,0.45)"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          )}
        </svg>
      </div>

      {/* Synchronized Tooltip Details Row */}
      {hoverIdx !== null && filteredPoints[hoverIdx] && (
        <div
          data-testid={`${testId}-tooltip`}
          style={{
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            fontSize: 11,
            padding: '6px 10px',
            borderRadius: 8,
            background: 'rgba(15,23,42,0.55)',
            border: '1px solid rgba(148,163,184,0.2)',
          }}
        >
          <strong className="mono">{filteredPoints[hoverIdx].label}</strong>
          {seriesData.map((sd) => {
            const rawV = sd.raw[hoverIdx];
            return (
              <span key={sd.def.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: sd.def.color }} />
                <span style={{ color: 'var(--text-muted)' }}>{sd.def.label}:</span>
                <strong className="mono">
                  {rawV === null
                    ? '—'
                    : formatMetricValue(rawV, sd.def.unit, locale, true, false)}
                </strong>
                {sd.def.origin && (
                  <span style={{ fontSize: 9, opacity: 0.7 }}>({sd.def.origin})</span>
                )}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface InteractiveMetricTileProps {
  label: string;
  value: string;
  exactTitle?: string;
  subText?: string;
  accentColor: string;
  active: boolean;
  onClick: () => void;
  testId: string;
}

export function InteractiveMetricTile({
  label,
  value,
  exactTitle,
  subText,
  accentColor,
  active,
  onClick,
  testId,
}: InteractiveMetricTileProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-expanded={active}
      onClick={onClick}
      className="inset-panel"
      style={{
        textAlign: 'left',
        cursor: 'pointer',
        borderLeft: `3px solid ${accentColor}`,
        outline: active ? `1.5px solid ${accentColor}` : 'none',
        background: active ? `${accentColor}14` : undefined,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        minWidth: 0,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4, width: '100%' }}>
        <span style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>{label}</span>
        {active ? (
          <ChevronUp size={12} color={accentColor} />
        ) : (
          <ChevronDown size={12} color="var(--text-muted)" />
        )}
      </div>
      <div
        className="mono"
        title={exactTitle}
        style={{ fontSize: 16.5, fontWeight: 900, color: accentColor, overflowWrap: 'anywhere' }}
      >
        {value}
      </div>
      {subText && (
        <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>{subText}</div>
      )}
    </button>
  );
}
