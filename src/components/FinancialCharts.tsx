import { useState } from 'react';
import { formatCompactNumber, formatCurrency, formatExactCurrency } from '../i18n/format';
import type { Locale } from '../i18n/types';
import type { TaxBracketLine } from '../core/economy/types';

export interface HorizontalBarItem {
  id: string;
  label: string;
  subLabel?: string;
  value: number;
  secondaryValue?: number;
  secondaryLabel?: string;
  color: string;
  secondaryColor?: string;
}

interface RankedHorizontalBarChartProps {
  title: string;
  subtitle?: string;
  items: HorizontalBarItem[];
  locale: Locale;
  emptyText: string;
  showSecondary?: boolean;
  secondaryLegendLabel?: string;
  primaryLegendLabel?: string;
}

export function RankedHorizontalBarChart({
  title,
  subtitle,
  items,
  locale,
  emptyText,
  showSecondary = false,
  primaryLegendLabel,
  secondaryLegendLabel,
}: RankedHorizontalBarChartProps) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const maxVal = items.reduce(
    (m, it) => Math.max(m, Math.abs(it.value), Math.abs(it.secondaryValue ?? 0)),
    0
  );

  return (
    <div
      className="inset-panel"
      style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>{title}</div>
          {subtitle && (
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</div>
          )}
        </div>
        {showSecondary && primaryLegendLabel && secondaryLegendLabel && (
          <div style={{ display: 'flex', gap: 10, fontSize: 10.5, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: '#06b6d4' }} />
              {primaryLegendLabel}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: '#10b981' }} />
              {secondaryLegendLabel}
            </span>
          </div>
        )}
      </div>

      {items.length === 0 || maxVal <= 0 ? (
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '16px 0', textAlign: 'center' }}>
          {emptyText}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map((item) => {
            const pct = Math.max(2, Math.min(100, (Math.abs(item.value) / maxVal) * 100));
            const secVal = item.secondaryValue ?? 0;
            const secPct = showSecondary
              ? Math.max(secVal !== 0 ? 2 : 0, Math.min(100, (Math.abs(secVal) / maxVal) * 100))
              : 0;
            const isHovered = hoverId === item.id;
            return (
              <div
                key={item.id}
                onMouseEnter={() => setHoverId(item.id)}
                onMouseLeave={() => setHoverId(null)}
                title={`${item.label}: ${formatExactCurrency(item.value, locale)}${
                  showSecondary && item.secondaryValue !== undefined
                    ? ` | ${item.secondaryLabel ?? ''}: ${formatExactCurrency(item.secondaryValue, locale)}`
                    : ''
                }`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  padding: '5px 8px',
                  borderRadius: 8,
                  background: isHovered ? 'var(--surface-hover, rgba(148,163,184,0.1))' : 'transparent',
                  transition: 'background 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, fontSize: 11.5 }}>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.label}
                    {item.subLabel && (
                      <span style={{ fontWeight: 500, color: 'var(--text-muted)', marginLeft: 6, fontSize: 10.5 }}>
                        {item.subLabel}
                      </span>
                    )}
                  </span>
                  <span className="mono" style={{ fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                    {formatCurrency(item.value, locale)}
                    {showSecondary && item.secondaryValue !== undefined && (
                      <span style={{ color: secVal >= 0 ? '#10b981' : '#ef4444', marginLeft: 8, fontSize: 10.5 }}>
                        {secVal >= 0 ? '+' : ''}
                        {formatCurrency(secVal, locale)}
                      </span>
                    )}
                  </span>
                </div>
                <div style={{ height: 8, borderRadius: 99, background: 'rgba(148,163,184,0.18)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      borderRadius: 99,
                      background: item.color,
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>
                {showSecondary && item.secondaryValue !== undefined && (
                  <div style={{ height: 6, borderRadius: 99, background: 'rgba(148,163,184,0.12)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${secPct}%`,
                        height: '100%',
                        borderRadius: 99,
                        background: secVal >= 0 ? (item.secondaryColor ?? '#10b981') : '#ef4444',
                        transition: 'width 0.25s ease',
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
}

interface DonutCompositionChartProps {
  title: string;
  subtitle?: string;
  slices: DonutSlice[];
  centerLabel: string;
  locale: Locale;
  emptyText: string;
}

export function DonutCompositionChart({
  title,
  subtitle,
  slices,
  centerLabel,
  locale,
  emptyText,
}: DonutCompositionChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const positiveSlices = slices.filter((s) => s.value > 0);
  const total = positiveSlices.reduce((sum, s) => sum + s.value, 0);
  const r = 44;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  const activeSlice = positiveSlices.find((s) => s.id === activeId) ?? null;

  return (
    <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>{title}</div>
          {subtitle && (
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</div>
          )}
        </div>
        {total > 0 && (
          <div
            className="pill mono"
            title={formatExactCurrency(activeSlice ? activeSlice.value : total, locale)}
            style={{
              fontSize: 11.5,
              fontWeight: 800,
              background: 'rgba(6,182,212,0.12)',
              color: 'var(--text-primary)',
              borderColor: 'rgba(6,182,212,0.28)',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ color: 'var(--text-muted)', fontWeight: 600, marginRight: 5 }}>
              {activeSlice ? activeSlice.label : centerLabel}:
            </span>
            {formatCurrency(activeSlice ? activeSlice.value : total, locale)}
          </div>
        )}
      </div>

      {total <= 0 ? (
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '20px 0', textAlign: 'center' }}>
          {emptyText}
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <svg width={120} height={120} viewBox="0 0 120 120" style={{ flexShrink: 0 }}>
            <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="14" />
            {positiveSlices.map((s) => {
              const frac = s.value / total;
              const dash = frac * circumference;
              const currentOffset = offset;
              offset += dash;
              const isSelected = activeId === s.id;
              return (
                <circle
                  key={s.id}
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={isSelected ? 18 : 14}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-currentOffset}
                  transform="rotate(-90 60 60)"
                  style={{ cursor: 'pointer', transition: 'stroke-width 0.15s ease' }}
                  onMouseEnter={() => setActiveId(s.id)}
                  onMouseLeave={() => setActiveId(null)}
                >
                  <title>{`${s.label}: ${formatExactCurrency(s.value, locale)} (${(frac * 100).toFixed(1)}%)`}</title>
                </circle>
              );
            })}
            {/* Percentage-ONLY center label so long localized currency strings never overflow the ring */}
            <text x="60" y="57" textAnchor="middle" fill="var(--text-primary)" fontSize="14" fontWeight="900" className="mono">
              {activeSlice ? `${((activeSlice.value / total) * 100).toFixed(1)}%` : '100%'}
            </text>
            <text x="60" y="72" textAnchor="middle" fill="var(--text-muted)" fontSize="9.5">
              {activeSlice ? (activeSlice.label.length > 12 ? `${activeSlice.label.slice(0, 11)}…` : activeSlice.label) : centerLabel}
            </text>
          </svg>

          <div style={{ flex: 1, minWidth: 150, display: 'flex', flexDirection: 'column', gap: 5 }}>
            {positiveSlices.slice(0, 7).map((s) => {
              const pct = ((s.value / total) * 100).toFixed(1);
              return (
                <div
                  key={s.id}
                  onMouseEnter={() => setActiveId(s.id)}
                  onMouseLeave={() => setActiveId(null)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 11,
                    padding: '2px 5px',
                    borderRadius: 6,
                    background: activeId === s.id ? 'rgba(148,163,184,0.12)' : 'transparent',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                    <span style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.label}
                    </span>
                  </span>
                  <span className="mono" style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {pct}% · {formatCurrency(s.value, locale)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export interface DualTrendPoint {
  label: string;
  seriesA: number;
  seriesB: number;
  seriesC?: number;
}

interface DualSeriesTrendChartProps {
  title: string;
  subtitle?: string;
  points: DualTrendPoint[];
  labelA: string;
  labelB: string;
  labelC?: string;
  colorA: string;
  colorB: string;
  colorC?: string;
  locale: Locale;
  emptyText: string;
  mode?: 'grouped_bars' | 'line_area';
  valueFormat?: 'currency' | 'percent';
}

export function DualSeriesTrendChart({
  title,
  subtitle,
  points,
  labelA,
  labelB,
  labelC,
  colorA,
  colorB,
  colorC = '#10b981',
  locale,
  emptyText,
  mode = 'grouped_bars',
  valueFormat = 'currency',
}: DualSeriesTrendChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 540;
  const h = 190;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const values = points.flatMap((p) =>
    labelC !== undefined && p.seriesC !== undefined
      ? [p.seriesA, p.seriesB, p.seriesC]
      : [p.seriesA, p.seriesB]
  );
  const rawMax = Math.max(0, ...values);
  const rawMin = Math.min(0, ...values);
  const span = Math.max(rawMax - rawMin, valueFormat === 'percent' ? 10 : 100);
  const maxY = rawMax <= 0 && rawMin < 0 ? 0 : rawMax + span * 0.08;
  const minY = rawMin < 0 ? rawMin - span * 0.08 : 0;
  const range = Math.max(1, maxY - minY);

  const yPos = (v: number) => padT + ((maxY - v) / range) * plotH;
  const zeroY = yPos(0);

  const fmtAxis = (v: number) =>
    valueFormat === 'percent'
      ? `${v.toFixed(0)}%`
      : formatCurrency(v, locale);
  const fmtTip = (v: number) =>
    valueFormat === 'percent'
      ? `${v.toFixed(1)}%`
      : formatExactCurrency(v, locale);

  return (
    <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>{title}</div>
          {subtitle && (
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 10, fontSize: 10.5, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: colorA }} />
            {labelA}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: colorB }} />
            {labelB}
          </span>
          {labelC && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 9, height: 3, borderRadius: 2, background: colorC }} />
              {labelC}
            </span>
          )}
        </div>
      </div>

      {points.length === 0 ? (
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '24px 0', textAlign: 'center' }}>
          {emptyText}
        </div>
      ) : (
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} style={{ display: 'block', minWidth: 320 }}>
            {[0, 0.5, 1].map((t) => {
              const val = minY + range * t;
              const y = yPos(val);
              return (
                <g key={t}>
                  <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(148,163,184,0.22)" strokeDasharray="3 3" />
                  <text x={padL - 6} y={y + 3} textAnchor="end" fill="var(--text-muted)" fontSize="9.5" className="mono">
                    {fmtAxis(val)}
                  </text>
                </g>
              );
            })}

            <line x1={padL} y1={zeroY} x2={w - padR} y2={zeroY} stroke="rgba(148,163,184,0.5)" strokeWidth="1" />

            {mode === 'grouped_bars' ? (
              points.map((p, idx) => {
                const slotW = plotW / Math.max(1, points.length);
                const barW = Math.min(24, Math.max(8, slotW * 0.28));
                const cx = padL + slotW * idx + slotW / 2;
                const yA = yPos(p.seriesA);
                const yB = yPos(p.seriesB);
                return (
                  <g
                    key={`${p.label}_${idx}`}
                    onMouseEnter={() => setHoverIdx(idx)}
                    onMouseLeave={() => setHoverIdx(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <title>
                      {`${p.label}\n${labelA}: ${fmtTip(p.seriesA)}\n${labelB}: ${fmtTip(p.seriesB)}${
                        labelC && p.seriesC !== undefined ? `\n${labelC}: ${fmtTip(p.seriesC)}` : ''
                      }`}
                    </title>
                    {hoverIdx === idx && (
                      <rect x={cx - slotW * 0.45} y={padT} width={slotW * 0.9} height={plotH} fill="rgba(148,163,184,0.08)" rx="4" />
                    )}
                    <rect
                      x={cx - barW - 2}
                      y={Math.min(yA, zeroY)}
                      width={barW}
                      height={Math.max(2, Math.abs(zeroY - yA))}
                      rx="3"
                      fill={colorA}
                    />
                    <rect
                      x={cx + 2}
                      y={Math.min(yB, zeroY)}
                      width={barW}
                      height={Math.max(2, Math.abs(zeroY - yB))}
                      rx="3"
                      fill={colorB}
                    />
                    <text x={cx} y={h - 9} textAnchor="middle" fill="var(--text-muted)" fontSize="9.5">
                      {p.label}
                    </text>
                  </g>
                );
              })
            ) : (
              (() => {
                const step = points.length > 1 ? plotW / (points.length - 1) : 0;
                const xAt = (i: number) => (points.length === 1 ? padL + plotW / 2 : padL + step * i);
                const pathA = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i)} ${yPos(p.seriesA)}`).join(' ');
                const areaA = `${pathA} L ${xAt(points.length - 1)} ${zeroY} L ${xAt(0)} ${zeroY} Z`;
                const pathB = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i)} ${yPos(p.seriesB)}`).join(' ');
                return (
                  <g>
                    <path d={areaA} fill={colorA} fillOpacity="0.14" />
                    <path d={pathA} fill="none" stroke={colorA} strokeWidth="2.4" strokeLinejoin="round" />
                    <path d={pathB} fill="none" stroke={colorB} strokeWidth="2.2" strokeLinejoin="round" strokeDasharray="5 3" />
                    {points.map((p, i) => (
                      <g key={`${p.label}_${i}`}>
                        <circle cx={xAt(i)} cy={yPos(p.seriesA)} r="3.6" fill={colorA}>
                          <title>{`${p.label}\n${labelA}: ${fmtTip(p.seriesA)}\n${labelB}: ${fmtTip(p.seriesB)}`}</title>
                        </circle>
                        <circle cx={xAt(i)} cy={yPos(p.seriesB)} r="3" fill={colorB} />
                        <text x={xAt(i)} y={h - 9} textAnchor="middle" fill="var(--text-muted)" fontSize="9.5">
                          {p.label}
                        </text>
                      </g>
                    ))}
                  </g>
                );
              })()
            )}

            {mode === 'grouped_bars' && labelC && points.length > 1 && (
              <path
                d={points
                  .map((p, i) => {
                    const slotW = plotW / points.length;
                    const cx = padL + slotW * i + slotW / 2;
                    return `${i === 0 ? 'M' : 'L'} ${cx} ${yPos(p.seriesC ?? 0)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke={colorC}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            )}
          </svg>
        </div>
      )}
    </div>
  );
}

export interface WaterfallStep {
  id: string;
  label: string;
  amount: number;
  kind: 'start' | 'subtract' | 'add' | 'total';
  color: string;
}

interface TaxWaterfallChartProps {
  title: string;
  steps: WaterfallStep[];
  locale: Locale;
}

export function TaxWaterfallChart({ title, steps, locale }: TaxWaterfallChartProps) {
  const maxAbs = Math.max(1, ...steps.map((s) => Math.abs(s.amount)));

  return (
    <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {steps.map((step) => {
          const widthPct = Math.max(step.amount !== 0 ? 4 : 0, Math.min(100, (Math.abs(step.amount) / maxAbs) * 100));
          const prefix =
            step.kind === 'subtract' && step.amount > 0
              ? '−'
              : step.kind === 'add' && step.amount > 0
              ? '+'
              : '';
          return (
            <div
              key={step.id}
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(150px, 1.3fr) 2fr minmax(92px, 0.9fr)',
                alignItems: 'center',
                gap: 10,
                fontSize: 11.5,
              }}
            >
              <span
                style={{
                  fontWeight: step.kind === 'total' ? 800 : 600,
                  color: step.kind === 'total' ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                {step.label}
              </span>
              <div style={{ height: 10, borderRadius: 99, background: 'rgba(148,163,184,0.14)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${widthPct}%`,
                    height: '100%',
                    borderRadius: 99,
                    background: step.color,
                  }}
                />
              </div>
              <span
                className="mono"
                title={formatExactCurrency(step.amount, locale)}
                style={{
                  textAlign: 'right',
                  fontWeight: step.kind === 'total' ? 900 : 700,
                  color: step.kind === 'total' ? step.color : 'var(--text-primary)',
                }}
              >
                {prefix}
                {formatCurrency(Math.abs(step.amount), locale)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ProgressiveBracketChartProps {
  title: string;
  brackets: readonly { upToUsd: number | null; rate: number }[];
  filledLines: TaxBracketLine[];
  marginalRate: number;
  effectiveRate: number;
  locale: Locale;
  isVi: boolean;
}

export function ProgressiveBracketChart({
  title,
  brackets,
  filledLines,
  marginalRate,
  effectiveRate,
  locale,
  isVi,
}: ProgressiveBracketChartProps) {
  return (
    <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>{title}</span>
        <div style={{ display: 'flex', gap: 10, fontSize: 11 }}>
          <span className="pill" style={{ background: 'rgba(245,158,11,0.16)', color: '#f59e0b', borderColor: 'rgba(245,158,11,0.35)' }}>
            {isVi ? 'Thuế suất biên' : 'Marginal'}: {(marginalRate * 100).toFixed(1)}%
          </span>
          <span className="pill" style={{ background: 'rgba(6,182,212,0.16)', color: '#06b6d4', borderColor: 'rgba(6,182,212,0.35)' }}>
            {isVi ? 'Thuế suất thực tế' : 'Effective'}: {(effectiveRate * 100).toFixed(2)}%
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {brackets.map((br, idx) => {
          const prevCap = idx === 0 ? 0 : (brackets[idx - 1].upToUsd ?? 0);
          const filled = filledLines.find((l) => l.fromUsd === prevCap);
          const bandCap = br.upToUsd !== null ? Math.max(1, br.upToUsd - prevCap) : Math.max(1, filled?.taxableAmountUsd ?? 1);
          const fillPct = filled
            ? br.upToUsd === null
              ? 100
              : Math.min(100, Math.round((filled.taxableAmountUsd / bandCap) * 100))
            : 0;
          const rangeLabel =
            br.upToUsd === null
              ? `> ${formatCompactNumber(prevCap, locale)}`
              : `${formatCompactNumber(prevCap, locale)} – ${formatCompactNumber(br.upToUsd, locale)}`;

          return (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span className="mono" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {rangeLabel} · <span style={{ color: '#f59e0b' }}>{Math.round(br.rate * 100)}%</span>
                </span>
                <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                  {filled
                    ? `${formatCurrency(filled.taxableAmountUsd, locale)} → ${formatCurrency(filled.taxUsd, locale)}`
                    : formatCurrency(0, locale)}
                </span>
              </div>
              <div style={{ height: 10, borderRadius: 99, background: 'rgba(148,163,184,0.16)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${fillPct}%`,
                    height: '100%',
                    borderRadius: 99,
                    background: br.rate === 0 ? '#10b981' : br.rate <= 0.14 ? '#06b6d4' : br.rate <= 0.24 ? '#f59e0b' : '#ef4444',
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
