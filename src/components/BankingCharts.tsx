import { formatCompactNumber, formatCurrency, formatExactCurrency } from '../i18n/format';
import type { Locale } from '../i18n/types';
import type { BankComparisonRow, LoanScheduleRow } from '../core/economy/bankingAnalytics';

interface BankRateComparisonChartProps {
  rows: BankComparisonRow[];
  title: string;
  isVi: boolean;
}

export function BankRateComparisonChart({ rows, title, isVi }: BankRateComparisonChartProps) {
  const maxRate = Math.max(
    0.15,
    ...rows.flatMap((r) => [r.fixedDecision.offeredAnnualRate, r.floatingDecision.offeredAnnualRate])
  );

  return (
    <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>{title}</span>
        <div style={{ display: 'flex', gap: 10, fontSize: 10.5, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#3b82f6' }} />
            {isVi ? 'Cố định' : 'Fixed'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#06b6d4' }} />
            {isVi ? 'Thả nổi' : 'Floating'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((r) => {
          const fixedPct = (r.fixedDecision.offeredAnnualRate / maxRate) * 100;
          const floatPct = (r.floatingDecision.offeredAnnualRate / maxRate) * 100;
          return (
            <div key={r.bank.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {isVi ? r.bank.nameVi : r.bank.nameEn}
                </span>
                <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                  {(r.fixedDecision.offeredAnnualRate * 100).toFixed(2)}% / {(r.floatingDecision.offeredAnnualRate * 100).toFixed(2)}%
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ height: 6, borderRadius: 99, background: 'rgba(148,163,184,0.16)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.max(4, fixedPct)}%`, height: '100%', background: '#3b82f6', borderRadius: 99 }} />
                </div>
                <div style={{ height: 6, borderRadius: 99, background: 'rgba(148,163,184,0.12)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.max(4, floatPct)}%`, height: '100%', background: '#06b6d4', borderRadius: 99 }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface BankCapacityComparisonChartProps {
  rows: BankComparisonRow[];
  title: string;
  locale: Locale;
  isVi: boolean;
}

export function BankCapacityComparisonChart({
  rows,
  title,
  locale,
  isVi,
}: BankCapacityComparisonChartProps) {
  const maxCap = Math.max(1, ...rows.map((r) => r.bank.lendingCapitalUsd));

  return (
    <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>{title}</span>
        <div style={{ display: 'flex', gap: 10, fontSize: 10.5, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#10b981' }} />
            {isVi ? 'Khả dụng' : 'Available'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#8b5cf6' }} />
            {isVi ? 'Đã giải ngân' : 'Committed'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((r) => {
          const totalW = Math.max(4, (r.bank.lendingCapitalUsd / maxCap) * 100);
          const availFrac =
            r.bank.lendingCapitalUsd > 0
              ? (r.bank.availablePoolUsd / r.bank.lendingCapitalUsd) * 100
              : 0;
          return (
            <div key={r.bank.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {isVi ? r.bank.nameVi : r.bank.nameEn}
                </span>
                <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                  {formatCurrency(r.bank.availablePoolUsd, locale)} / {formatCurrency(r.bank.lendingCapitalUsd, locale)}
                </span>
              </div>
              <div style={{ height: 10, borderRadius: 99, background: 'rgba(148,163,184,0.14)', overflow: 'hidden' }}>
                <div style={{ width: `${totalW}%`, height: '100%', display: 'flex', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ width: `${availFrac}%`, height: '100%', background: '#10b981' }} />
                  <div style={{ width: `${100 - availFrac}%`, height: '100%', background: '#8b5cf6' }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface BankBorrowingCostChartProps {
  rows: BankComparisonRow[];
  principalUsd: number;
  title: string;
  locale: Locale;
  isVi: boolean;
}

export function BankBorrowingCostChart({
  rows,
  principalUsd,
  title,
  locale,
  isVi,
}: BankBorrowingCostChartProps) {
  const maxCost = Math.max(
    principalUsd,
    1,
    ...rows.map((r) => r.fixedTotalRepaymentUsd ?? r.floatingTotalRepaymentUsd ?? 0)
  );

  return (
    <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>{title}</span>
        <div style={{ display: 'flex', gap: 10, fontSize: 10.5, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#06b6d4' }} />
            {isVi ? 'Tiền gốc' : 'Principal'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#f59e0b' }} />
            {isVi ? 'Tổng lãi (Cố định)' : 'Interest (Fixed)'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((r) => {
          const total = r.fixedTotalRepaymentUsd;
          const interest = r.fixedTotalInterestUsd ?? 0;
          if (!r.eligibleForRequest || total === null) {
            return (
              <div key={r.bank.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 11 }}>
                <span style={{ fontWeight: 700, color: 'var(--text-muted)' }}>
                  {isVi ? r.bank.nameVi : r.bank.nameEn}
                </span>
                <span style={{ fontSize: 10.5, color: '#ef4444' }}>
                  {isVi ? r.blockingReasonVi : r.blockingReasonEn}
                </span>
              </div>
            );
          }
          const barW = Math.max(8, (total / maxCost) * 100);
          const prinFrac = total > 0 ? (principalUsd / total) * 100 : 100;
          return (
            <div key={r.bank.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {isVi ? r.bank.nameVi : r.bank.nameEn}
                </span>
                <span className="mono" title={formatExactCurrency(total, locale)} style={{ color: 'var(--text-secondary)' }}>
                  {formatCurrency(total, locale)} (+{formatCurrency(interest, locale)})
                </span>
              </div>
              <div style={{ height: 10, borderRadius: 99, background: 'rgba(148,163,184,0.14)', overflow: 'hidden' }}>
                <div style={{ width: `${barW}%`, height: '100%', display: 'flex', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ width: `${prinFrac}%`, height: '100%', background: '#06b6d4' }} />
                  <div style={{ width: `${100 - prinFrac}%`, height: '100%', background: '#f59e0b' }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface LoanPrincipalTrendChartProps {
  rows: LoanScheduleRow[];
  initialPrincipalUsd: number;
  title: string;
  locale: Locale;
  isVi: boolean;
}

export function LoanPrincipalTrendChart({
  rows,
  initialPrincipalUsd,
  title,
  locale,
  isVi,
}: LoanPrincipalTrendChartProps) {
  const w = 500;
  const h = 165;
  const padL = 54;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const series = [{ n: 0, bal: initialPrincipalUsd, hist: true }, ...rows.map((r) => ({ n: r.installmentNumber, bal: r.endingBalanceUsd, hist: r.isHistorical }))];
  const maxBal = Math.max(1, initialPrincipalUsd);
  const xAt = (i: number) => (series.length <= 1 ? padL : padL + (i / (series.length - 1)) * plotW);
  const yAt = (v: number) => padT + ((maxBal - v) / maxBal) * plotH;

  const fullPath = series.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i)} ${yAt(pt.bal)}`).join(' ');
  const areaPath = `${fullPath} L ${xAt(series.length - 1)} ${padT + plotH} L ${padL} ${padT + plotH} Z`;

  return (
    <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 800 }}>
        <span>{title}</span>
        <span style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--text-muted)' }}>
          {isVi ? 'Số dư gốc giảm dần qua từng kỳ' : 'Remaining balance per installment'}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} style={{ display: 'block' }}>
        {[0, 0.5, 1].map((t) => {
          const val = maxBal * t;
          const y = yAt(val);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(148,163,184,0.22)" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill="var(--text-muted)" fontSize="9.5" className="mono">
                {formatCompactNumber(val, locale)}
              </text>
            </g>
          );
        })}
        <path d={areaPath} fill="#3b82f6" fillOpacity="0.16" />
        <path d={fullPath} fill="none" stroke="#3b82f6" strokeWidth="2.4" strokeLinejoin="round" />
        {series.map((pt, i) => (
          i === 0 || i === series.length - 1 || i % Math.max(1, Math.floor(series.length / 8)) === 0 ? (
            <g key={pt.n}>
              <circle cx={xAt(i)} cy={yAt(pt.bal)} r={pt.hist ? 3.8 : 2.8} fill={pt.hist ? '#10b981' : '#3b82f6'}>
                <title>{`${isVi ? 'Kỳ' : 'Mo'} ${pt.n}: ${formatExactCurrency(pt.bal, locale)}`}</title>
              </circle>
              <text x={xAt(i)} y={h - 8} textAnchor="middle" fill="var(--text-muted)" fontSize="9.5">
                {pt.n === 0 ? '0' : `M${pt.n}`}
              </text>
            </g>
          ) : null
        ))}
      </svg>
    </div>
  );
}

interface LoanRepaymentBreakdownChartProps {
  rows: LoanScheduleRow[];
  title: string;
  locale: Locale;
  isVi: boolean;
}

export function LoanRepaymentBreakdownChart({
  rows,
  title,
  locale,
  isVi,
}: LoanRepaymentBreakdownChartProps) {
  const visible = rows.slice(0, 24);
  const w = 500;
  const h = 165;
  const padL = 50;
  const padR = 12;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxPay = Math.max(1, ...visible.map((r) => r.totalPaymentUsd));

  return (
    <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 12.5, fontWeight: 800 }}>{title}</span>
        <div style={{ display: 'flex', gap: 8, fontSize: 10.5, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#10b981' }} />
            {isVi ? 'Gốc' : 'Principal'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#f59e0b' }} />
            {isVi ? 'Lãi' : 'Interest'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: '#ef4444' }} />
            {isVi ? 'Phí trễ' : 'Late Fee'}
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} style={{ display: 'block' }}>
        {[0, 0.5, 1].map((t) => {
          const val = maxPay * t;
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(148,163,184,0.22)" strokeDasharray="3 3" />
              <text x={padL - 5} y={y + 3} textAnchor="end" fill="var(--text-muted)" fontSize="9.5" className="mono">
                {formatCompactNumber(val, locale)}
              </text>
            </g>
          );
        })}
        {visible.map((r, i) => {
          const slotW = plotW / Math.max(1, visible.length);
          const barW = Math.max(4, Math.min(20, slotW * 0.72));
          const x = padL + slotW * i + (slotW - barW) / 2;
          const prinH = (r.principalUsd / maxPay) * plotH;
          const intH = (r.interestUsd / maxPay) * plotH;
          const lateH = (r.lateFeeUsd / maxPay) * plotH;
          const base = padT + plotH;
          return (
            <g key={r.installmentNumber}>
              <title>
                {`${isVi ? 'Kỳ' : 'Mo'} #${r.installmentNumber}\n${isVi ? 'Gốc' : 'Principal'}: ${formatExactCurrency(r.principalUsd, locale)}\n${isVi ? 'Lãi' : 'Interest'}: ${formatExactCurrency(r.interestUsd, locale)}${
                  r.lateFeeUsd > 0 ? `\n${isVi ? 'Phí' : 'Late'}: ${formatExactCurrency(r.lateFeeUsd, locale)}` : ''
                }`}
              </title>
              <rect x={x} y={base - prinH} width={barW} height={prinH} fill="#10b981" rx="1" />
              <rect x={x} y={base - prinH - intH} width={barW} height={intH} fill="#f59e0b" rx="1" />
              {lateH > 0 && (
                <rect x={x} y={base - prinH - intH - lateH} width={barW} height={lateH} fill="#ef4444" rx="1" />
              )}
              {(visible.length <= 12 || i % Math.ceil(visible.length / 10) === 0) && (
                <text x={x + barW / 2} y={h - 8} textAnchor="middle" fill="var(--text-muted)" fontSize="9">
                  {r.installmentNumber}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
