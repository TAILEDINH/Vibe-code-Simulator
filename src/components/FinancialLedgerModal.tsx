import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Bot,
  Calendar,
  ChevronDown,
  ChevronUp,
  Cpu,
  DollarSign,
  Landmark,
  Package,
  Receipt,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { formatCurrency, formatExactCurrency, formatSignedCurrency } from '../i18n/format';
import { getSimplifiedUi } from '../i18n/simplifiedUiCopy';
import {
  buildIncomeExpenseSeries,
  buildSeparatedCategoryBreakdown,
  CashFlowGranularity,
  CashFlowPeriodPoint,
  FinancialBreakdownRow,
  formatFinancialCategoryLabel,
  formatTransactionSourceLabel,
  isAiCostCategory,
  isMarketingCategory,
  reconcileFinancialTransactions,
} from '../core/finance';
import {
  FinancialTransaction,
  FinancialTransactionCategory,
  GameState,
} from '../types/game';

import { isDemoEdition } from '../core/demo';
import type { BankTierId, InterestRateType, LoanProductType } from '../core/economy/types';
import { BankingPanel, CorporateTaxPanel } from './TaxAndBankingPanels';
import { interpolate } from '../i18n';
import { getFinancialDistressCopy } from '../i18n/financialDistressCopy';

interface FinancialLedgerModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onOpenGuide?: () => void;
  onOpenFinancialDistress?: () => void;
  onToggleAutoTaxReserve?: (enabled: boolean) => void;
  onApplyBankLoan?: (params: {
    bankId: BankTierId;
    productType: LoanProductType;
    principalUsd: number;
    rateType: InterestRateType;
    termMonths: number;
    collateralAssetIds?: string[];
  }) => void;
  onRepayBankLoan?: (loanId: string, amountUsd: number) => void;
}

type PeriodFilter = 'today' | 'month' | 'all';
type CategoryFilterGroup =
  | 'all'
  | 'product_revenue'
  | 'work_income'
  | 'ai_subscription'
  | 'marketing'
  | 'hosting_infra'
  | 'living_expenses'
  | 'office_upgrades'
  | 'other';

function matchesCategoryGroup(
  cat: FinancialTransactionCategory,
  group: CategoryFilterGroup
): boolean {
  if (group === 'all') return true;
  if (group === 'product_revenue') {
    return cat === 'product_revenue' || cat === 'subscription_cash';
  }
  if (group === 'marketing') {
    return isMarketingCategory(cat);
  }
  if (group === 'ai_subscription') {
    return isAiCostCategory(cat);
  }
  if (group === 'office_upgrades') {
    return cat === 'office_build' || cat === 'upgrade_purchase';
  }
  if (group === 'other') {
    return (
      cat === 'other' ||
      cat === 'product_development' ||
      cat === 'operational' ||
      cat === 'refund'
    );
  }
  return cat === group;
}

function formatSimTimeHHMM(epochMs: number): string {
  const dt = new Date(epochMs);
  return `${String(dt.getUTCHours()).padStart(2, '0')}:${String(
    dt.getUTCMinutes()
  ).padStart(2, '0')}`;
}

function computeNiceAxisMax(rawMax: number): number {
  if (rawMax <= 0) return 100;
  const exp = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const frac = rawMax / exp;
  const niceFrac = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return niceFrac * exp;
}

function IncomeExpenseColumnChart({
  series,
  locale,
  legendIncome,
  legendExpenses,
  emptyLabel,
}: {
  series: CashFlowPeriodPoint[];
  locale: GameState['locale'];
  legendIncome: string;
  legendExpenses: string;
  emptyLabel: string;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (series.length === 0) {
    return (
      <div
        className="inset-panel"
        style={{
          padding: '28px 16px',
          textAlign: 'center',
          color: 'var(--text-secondary)',
          fontSize: 12.5,
        }}
      >
        {emptyLabel}
      </div>
    );
  }

  const activePoint =
    series.find((p) => p.id === selectedId) ?? series[series.length - 1];

  const rawMax = series.reduce(
    (max, pt) => Math.max(max, pt.incomeUsd, pt.expenseUsd),
    0
  );
  const axisMax = computeNiceAxisMax(rawMax);

  const svgWidth = 640;
  const svgHeight = 200;
  const padLeft = 74;
  const padRight = 16;
  const padTop = 14;
  const padBottom = 30;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;
  const groupW = plotW / Math.max(1, series.length);
  const barW = Math.max(10, Math.min(24, groupW * 0.3));
  const barGap = 4;

  const yTicks = [0, 0.5, 1];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          width: '100%',
          overflowX: 'auto',
        }}
      >
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label={`${legendIncome} vs ${legendExpenses}`}
          data-testid="finance-income-expense-chart"
          style={{
            width: '100%',
            height: 'auto',
            minHeight: 168,
            display: 'block',
          }}
        >
          {/* Minimal horizontal gridlines */}
          {yTicks.map((ratio) => {
            const y = padTop + plotH * (1 - ratio);
            const val = axisMax * ratio;
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="var(--border-subtle)"
                  strokeWidth={ratio === 0 ? 1.2 : 1}
                  strokeDasharray={ratio === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--text-muted)"
                  fontSize="10.5"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatCurrency(val, locale, { compact: val >= 1000 })}
                </text>
              </g>
            );
          })}

          {/* Grouped columns */}
          {series.map((pt, idx) => {
            const centerX = padLeft + groupW * idx + groupW / 2;
            const incH = axisMax > 0 ? (pt.incomeUsd / axisMax) * plotH : 0;
            const expH = axisMax > 0 ? (pt.expenseUsd / axisMax) * plotH : 0;
            const incX = centerX - barW - barGap / 2;
            const expX = centerX + barGap / 2;
            const incY = padTop + plotH - incH;
            const expY = padTop + plotH - expH;
            const isSelected = activePoint?.id === pt.id;

            return (
              <g
                key={pt.id}
                onMouseEnter={() => setSelectedId(pt.id)}
                onClick={() => setSelectedId(pt.id)}
                style={{ cursor: 'pointer' }}
              >
                {isSelected && (
                  <rect
                    x={padLeft + groupW * idx + 4}
                    y={padTop}
                    width={Math.max(0, groupW - 8)}
                    height={plotH}
                    rx={6}
                    fill="var(--surface-recessed)"
                    opacity={0.75}
                  />
                )}
                <rect
                  x={incX}
                  y={incH > 0 ? Math.min(incY, padTop + plotH - 2) : padTop + plotH}
                  width={barW}
                  height={incH > 0 ? Math.max(2, incH) : 0}
                  rx={3}
                  fill="var(--status-success-text)"
                  opacity={isSelected ? 1 : 0.84}
                >
                  <title>{`${pt.rangeLabel} — ${legendIncome}: ${formatCurrency(pt.incomeUsd, locale)}`}</title>
                </rect>
                <rect
                  x={expX}
                  y={expH > 0 ? Math.min(expY, padTop + plotH - 2) : padTop + plotH}
                  width={barW}
                  height={expH > 0 ? Math.max(2, expH) : 0}
                  rx={3}
                  fill="var(--status-danger-text)"
                  opacity={isSelected ? 1 : 0.84}
                >
                  <title>{`${pt.rangeLabel} — ${legendExpenses}: ${formatCurrency(pt.expenseUsd, locale)}`}</title>
                </rect>
                <text
                  x={centerX}
                  y={svgHeight - 8}
                  textAnchor="middle"
                  fill={isSelected ? 'var(--text-primary)' : 'var(--text-muted)'}
                  fontSize="10.5"
                  fontWeight={isSelected ? 700 : 500}
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected period readout */}
      {activePoint && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '7px 11px',
            borderRadius: 9,
            background: 'var(--surface-recessed)',
            border: '1px solid var(--border-subtle)',
            fontSize: 11.5,
          }}
        >
          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
            {activePoint.rangeLabel}
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
            <span className="mono" style={{ color: 'var(--status-success-text)', fontWeight: 700 }}>
              {legendIncome}: +{formatCurrency(activePoint.incomeUsd, locale)}
            </span>
            <span className="mono" style={{ color: 'var(--status-danger-text)', fontWeight: 700 }}>
              {legendExpenses}: −{formatCurrency(activePoint.expenseUsd, locale)}
            </span>
            <span
              className="mono"
              style={{
                fontWeight: 800,
                color:
                  activePoint.netUsd >= 0
                    ? 'var(--status-success-text)'
                    : 'var(--status-danger-text)',
              }}
            >
              {formatSignedCurrency(activePoint.netUsd, locale)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function CategoryBreakdownTable({
  title,
  rows,
  totalUsd,
  variant,
  locale,
  colCategory,
  colEntries,
  colAmount,
  emptyLabel,
  testId,
}: {
  title: string;
  rows: FinancialBreakdownRow[];
  totalUsd: number;
  variant: 'income' | 'expense';
  locale: GameState['locale'];
  colCategory: string;
  colEntries: string;
  colAmount: string;
  emptyLabel: string;
  testId: string;
}) {
  const accentColor =
    variant === 'income' ? 'var(--status-success-text)' : 'var(--status-danger-text)';
  const accentBorder =
    variant === 'income' ? 'var(--status-success-border)' : 'var(--status-danger-border)';
  const prefix = variant === 'income' ? '+' : '−';

  return (
    <div
      data-testid={testId}
      style={{
        padding: 13,
        borderRadius: 12,
        background: 'var(--surface-panel)',
        border: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          paddingBottom: 7,
          borderBottom: `1px solid ${accentBorder}`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            fontWeight: 800,
            color: 'var(--text-primary)',
          }}
        >
          {variant === 'income' ? (
            <TrendingUp size={14} color={accentColor} />
          ) : (
            <TrendingDown size={14} color={accentColor} />
          )}
          <span>{title}</span>
        </div>
        <span className="mono" style={{ fontSize: 12.5, fontWeight: 800, color: accentColor }}>
          {prefix}
          {formatCurrency(totalUsd, locale)}
        </span>
      </div>

      {rows.length === 0 ? (
        <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '12px 2px' }}>
          {emptyLabel}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 56px 104px',
              gap: 8,
              fontSize: 10.5,
              fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.03em',
              padding: '0 6px',
            }}
          >
            <span>{colCategory}</span>
            <span style={{ textAlign: 'right' }}>{colEntries}</span>
            <span style={{ textAlign: 'right' }}>{colAmount}</span>
          </div>

          {rows.map((row) => (
            <div
              key={row.category}
              style={{
                padding: '7px 8px',
                borderRadius: 8,
                background: 'var(--surface-secondary)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 56px 104px',
                  gap: 8,
                  alignItems: 'center',
                  fontSize: 12,
                }}
              >
                <span
                  style={{
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.label}
                </span>
                <span className="mono" style={{ textAlign: 'right', color: 'var(--text-muted)', fontSize: 11.5 }}>
                  {row.count}
                </span>
                <span
                  className="mono"
                  style={{ textAlign: 'right', fontWeight: 700, color: accentColor }}
                >
                  {prefix}
                  {formatCurrency(row.amountUsd, locale)}
                </span>
              </div>
              <div
                style={{
                  height: 4,
                  borderRadius: 99,
                  background: 'var(--surface-recessed)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.max(4, Math.min(100, row.sharePct))}%`,
                    height: '100%',
                    borderRadius: 99,
                    background: accentColor,
                    opacity: 0.78,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function FinancialLedgerModal({
  open,
  state,
  onClose,
  onOpenFinancialDistress,
  onToggleAutoTaxReserve,
  onApplyBankLoan,
  onRepayBankLoan,
}: FinancialLedgerModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'ledger' | 'products' | 'tax' | 'banking'>('overview');
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [chartGranularity, setChartGranularity] = useState<CashFlowGranularity>('daily');
  const [direction, setDirection] = useState<'all' | 'income' | 'expense' | 'memo'>('all');
  const [categoryGroup, setCategoryGroup] = useState<CategoryFilterGroup>('all');
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);

  const copy = getSimplifiedUi(state.locale).finance;

  const transactions = state.financialLedger?.transactions ?? [];
  const dailySummaries = state.financialLedger?.dailySummaries ?? [];
  const simNowMs = state.gameClock?.simEpochMs ?? Date.UTC(2026, 5, 1, 8, 0);

  const currentDayKey = useMemo(() => {
    const dt = new Date(simNowMs);
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
      dt.getUTCDate()
    ).padStart(2, '0')}`;
  }, [simNowMs]);

  const currentMonthPrefix = currentDayKey.slice(0, 7);

  const periodTransactions = useMemo(() => {
    if (period === 'today') {
      return transactions.filter((t) => t.dayKey === currentDayKey);
    }
    if (period === 'month') {
      return transactions.filter((t) => t.dayKey.startsWith(currentMonthPrefix));
    }
    return transactions;
  }, [transactions, period, currentDayKey, currentMonthPrefix]);

  const periodSummaries = useMemo(() => {
    if (period === 'today') {
      return dailySummaries.filter((d) => d.dayKey === currentDayKey);
    }
    if (period === 'month') {
      return dailySummaries.filter((d) => d.dayKey.startsWith(currentMonthPrefix));
    }
    return dailySummaries;
  }, [dailySummaries, period, currentDayKey, currentMonthPrefix]);

  const periodReconciliation = useMemo(() => {
    return reconcileFinancialTransactions({
      openingCashUsd: 0,
      actualClosingCashUsd: 0,
      transactions: periodTransactions,
    });
  }, [periodTransactions]);

  const chartSeries = useMemo(
    () =>
      buildIncomeExpenseSeries({
        transactions: periodTransactions,
        dailySummaries: periodSummaries,
        granularity: chartGranularity,
        weekPrefix: copy.weekPrefix,
        maxBuckets: 8,
      }),
    [periodTransactions, periodSummaries, chartGranularity, copy.weekPrefix]
  );

  const separatedBreakdown = useMemo(
    () => buildSeparatedCategoryBreakdown(periodTransactions, state.locale),
    [periodTransactions, state.locale]
  );

  const filteredTx = useMemo(() => {
    return [...periodTransactions]
      .filter((t) => {
        const isMemo = (t.accountingClass ?? 'actual') === 'memo_prepaid_usage';
        if (direction === 'all') return true;
        if (direction === 'memo') return isMemo;
        return !isMemo && t.type === direction;
      })
      .filter((t) => matchesCategoryGroup(t.category, categoryGroup))
      .sort((a, b) => b.timestampSimMs - a.timestampSimMs)
      .slice(0, 180);
  }, [periodTransactions, direction, categoryGroup]);

  const groupedByDate = useMemo(() => {
    const map = new Map<
      string,
      { dayKey: string; income: number; expense: number; memo: number; items: FinancialTransaction[] }
    >();
    for (const tx of filteredTx) {
      const grp = map.get(tx.dayKey) ?? {
        dayKey: tx.dayKey,
        income: 0,
        expense: 0,
        memo: 0,
        items: [],
      };
      const cls = tx.accountingClass ?? 'actual';
      if (cls === 'memo_prepaid_usage') {
        grp.memo += tx.amountUsd;
      } else if (tx.type === 'income') {
        grp.income += tx.amountUsd;
      } else {
        grp.expense += tx.amountUsd;
      }
      grp.items.push(tx);
      map.set(tx.dayKey, grp);
    }
    return Array.from(map.values());
  }, [filteredTx]);

  const productRows = useMemo(() => {
    return (state.productRegistry ?? [])
      .filter((p) => p.currentStatus !== 'archived')
      .map((p) => {
        const bm = p.businessMetrics;
        const cashTotal = bm?.lifetimeRevenue ?? 0;
        const mrr = bm?.mrrUsd ?? 0;
        const totalCost =
          Math.round(
            ((bm?.lifetimeOperatingCost ?? 0) +
              (bm?.lifetimeMarketingCost ?? 0) +
              (bm?.developmentAiCost ?? 0)) *
              100
          ) / 100;
        const net = cashTotal - totalCost;
        return {
          productId: p.productId,
          title: p.title,
          version: p.version,
          activeUsers: bm?.activeUsers ?? 0,
          payingCustomers: bm?.uniquePayingCustomers ?? bm?.payingCustomers ?? 0,
          cashTotal,
          mrr,
          totalCost,
          net,
        };
      })
      .sort((a, b) => b.cashTotal - a.cashTotal);
  }, [state.productRegistry]);

  if (!open) return null;

  const periodNet = periodReconciliation.netCashFlowUsd;

  const modalNode = (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      onClick={onClose}
      data-testid="financial-ledger-modal"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(1180px, 96vw)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          padding: 18,
          background: 'var(--surface-modal)',
          border: '1px solid var(--border-strong)',
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        {/* Clean Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: 12,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'var(--status-success-bg)',
                border: '1px solid var(--status-success-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--status-success-text)',
              }}
            >
              <Wallet size={17} />
            </div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: 'var(--text-primary)' }}>
              {copy.title}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', gap: 4 }}>
              {(
                [
                  ['today', copy.filterToday],
                  ['month', copy.filterMonth],
                  ['all', copy.filterAll],
                ] as const
              ).map(([p, label]) => (
                <button
                  key={p}
                  type="button"
                  className={`btn btn-xs ${period === p ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setPeriod(p)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onClose}
              aria-label={copy.close}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Financial Distress Alert Strip when balance is negative */}
        {state.money < 0 && (() => {
          const distressCopy = getFinancialDistressCopy(state.locale);
          const days = Math.max(1, state.financialDistress?.consecutiveNegativeDays ?? 1);
          return (
            <div
              data-testid="finance-ledger-distress-banner"
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                background: 'var(--status-danger-bg)',
                border: '1px solid var(--status-danger-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: 'var(--status-danger-text)',
                }}
              >
                {interpolate(distressCopy.ledgerDistressBanner, {
                  day: days,
                  balance: formatCurrency(state.money, state.locale),
                })}
              </span>
              {onOpenFinancialDistress && (
                <button
                  type="button"
                  data-testid="finance-ledger-distress-btn"
                  className="btn btn-xs"
                  style={{
                    background: '#DC2626',
                    borderColor: '#B91C1C',
                    color: '#FFFFFF',
                    fontWeight: 800,
                  }}
                  onClick={() => {
                    onClose();
                    onOpenFinancialDistress();
                  }}
                >
                  {distressCopy.ledgerDistressAction}
                </button>
              )}
            </div>
          );
        })()}

        {/* 4 Core KPI Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 10,
            flexShrink: 0,
          }}
        >
          <div
            data-testid="finance-kpi-balance"
            style={{
              padding: '11px 13px',
              borderRadius: 11,
              background: state.money < 0 ? 'var(--status-danger-bg)' : 'var(--surface-panel)',
              border: `1px solid ${
                state.money < 0 ? 'var(--status-danger-border)' : 'var(--border-strong)'
              }`,
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: state.money < 0 ? 'var(--status-danger-text)' : 'var(--text-muted)',
                fontWeight: 700,
              }}
            >
              {copy.currentBalance}
            </div>
            <div
              className="mono"
              title={formatExactCurrency(state.money, state.locale)}
              style={{
                fontSize: 20,
                fontWeight: 900,
                color: state.money < 0 ? 'var(--status-danger-text)' : 'var(--text-primary)',
                marginTop: 4,
              }}
            >
              {formatCurrency(state.money, state.locale)}
            </div>
          </div>

          <div
            data-testid="finance-kpi-income"
            style={{
              padding: '11px 13px',
              borderRadius: 11,
              background: 'var(--status-success-bg)',
              border: '1px solid var(--status-success-border)',
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: 'var(--status-success-text)',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <TrendingUp size={12} />
              <span>{copy.totalIncome}</span>
            </div>
            <div
              className="mono"
              title={`+${formatExactCurrency(periodReconciliation.totalCashInUsd, state.locale)}`}
              style={{
                fontSize: 20,
                fontWeight: 900,
                color: 'var(--status-success-text)',
                marginTop: 4,
              }}
            >
              +{formatCurrency(periodReconciliation.totalCashInUsd, state.locale)}
            </div>
          </div>

          <div
            data-testid="finance-kpi-expenses"
            style={{
              padding: '11px 13px',
              borderRadius: 11,
              background: 'var(--status-danger-bg)',
              border: '1px solid var(--status-danger-border)',
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: 'var(--status-danger-text)',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <TrendingDown size={12} />
              <span>{copy.totalExpenses}</span>
            </div>
            <div
              className="mono"
              title={`−${formatExactCurrency(periodReconciliation.totalCashOutUsd, state.locale)}`}
              style={{
                fontSize: 20,
                fontWeight: 900,
                color: 'var(--status-danger-text)',
                marginTop: 4,
              }}
            >
              −{formatCurrency(periodReconciliation.totalCashOutUsd, state.locale)}
            </div>
          </div>

          <div
            data-testid="finance-kpi-net"
            style={{
              padding: '11px 13px',
              borderRadius: 11,
              background: 'var(--surface-panel)',
              border: `1px solid ${
                periodNet >= 0 ? 'var(--status-success-border)' : 'var(--status-danger-border)'
              }`,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 11,
                color: 'var(--text-muted)',
                fontWeight: 700,
              }}
            >
              <span>{copy.netCashFlow}</span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color:
                    periodNet >= 0 ? 'var(--status-success-text)' : 'var(--status-danger-text)',
                }}
              >
                {periodNet >= 0 ? copy.netPositive : copy.netNegative}
              </span>
            </div>
            <div
              className="mono"
              title={`${periodNet > 0 ? '+' : ''}${formatExactCurrency(periodNet, state.locale)}`}
              style={{
                fontSize: 20,
                fontWeight: 900,
                color: periodNet >= 0 ? 'var(--status-success-text)' : 'var(--status-danger-text)',
                marginTop: 4,
              }}
            >
              {formatSignedCurrency(periodNet, state.locale)}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              data-testid="finance-tab-overview"
              className={`btn btn-sm ${activeTab === 'overview' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('overview')}
            >
              <BarChart3 size={13} />
              <span>{copy.tabOverview}</span>
            </button>
            <button
              type="button"
              data-testid="finance-tab-ledger"
              className={`btn btn-sm ${activeTab === 'ledger' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('ledger')}
            >
              <Receipt size={13} />
              <span>
                {copy.tabLedger} ({filteredTx.length})
              </span>
            </button>
            <button
              type="button"
              data-testid="finance-tab-products"
              className={`btn btn-sm ${activeTab === 'products' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('products')}
            >
              <Package size={13} />
              <span>
                {copy.tabProducts} ({productRows.length})
              </span>
            </button>
            {!isDemoEdition() && state.economy && (
              <>
                <button
                  type="button"
                  data-testid="finance-tab-tax"
                  className={`btn btn-sm ${activeTab === 'tax' ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setActiveTab('tax')}
                >
                  <Scale size={13} />
                  <span>Tax</span>
                </button>
                <button
                  type="button"
                  data-testid="finance-tab-banking"
                  className={`btn btn-sm ${activeTab === 'banking' ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setActiveTab('banking')}
                >
                  <Landmark size={13} />
                  <span>Banking</span>
                </button>
              </>
            )}
          </div>

          {activeTab === 'ledger' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {(
                [
                  ['all', copy.allFilter],
                  ['income', copy.incomeFilter],
                  ['expense', copy.expenseFilter],
                  ['memo', copy.memoFilter],
                ] as const
              ).map(([d, label]) => (
                <button
                  key={d}
                  type="button"
                  className={`btn btn-xs ${direction === d ? 'btn-selected' : 'btn-outline'}`}
                  onClick={() => setDirection(d)}
                >
                  {label}
                </button>
              ))}
              <select
                value={categoryGroup}
                onChange={(e) => setCategoryGroup(e.target.value as CategoryFilterGroup)}
                aria-label={copy.colCategory}
                style={{
                  fontSize: 11.5,
                  padding: '4px 8px',
                  borderRadius: 8,
                  border: '1px solid var(--border-default)',
                  background: 'var(--surface-panel)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="all">{copy.allFilter}</option>
                <option value="product_revenue">
                  {formatFinancialCategoryLabel('product_revenue', state.locale)}
                </option>
                <option value="work_income">
                  {formatFinancialCategoryLabel('work_income', state.locale)}
                </option>
                <option value="ai_subscription">
                  {formatFinancialCategoryLabel('ai_subscription', state.locale)}
                </option>
                <option value="marketing">
                  {formatFinancialCategoryLabel('marketing', state.locale)}
                </option>
                <option value="hosting_infra">
                  {formatFinancialCategoryLabel('hosting_infra', state.locale)}
                </option>
                <option value="living_expenses">
                  {formatFinancialCategoryLabel('living_expenses', state.locale)}
                </option>
                <option value="office_upgrades">
                  {formatFinancialCategoryLabel('office_build', state.locale)}
                </option>
                <option value="other">
                  {formatFinancialCategoryLabel('other', state.locale)}
                </option>
              </select>
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            paddingRight: 4,
          }}
        >
          {activeTab === 'tax' && state.economy && onToggleAutoTaxReserve ? (
            <CorporateTaxPanel state={state} onToggleAutoReserve={onToggleAutoTaxReserve} />
          ) : activeTab === 'banking' && state.economy && onApplyBankLoan && onRepayBankLoan ? (
            <BankingPanel
              state={state}
              onApplyLoan={onApplyBankLoan}
              onRepayLoan={onRepayBankLoan}
            />
          ) : activeTab === 'overview' ? (
            <>
              {/* Income vs Expenses Column Chart Card */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: 'var(--surface-panel)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-primary)' }}>
                      {copy.chartTitle}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {chartGranularity === 'daily'
                        ? copy.chartSubtitleDaily
                        : copy.chartSubtitleWeekly}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11.5 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-secondary)' }}>
                        <span
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: 3,
                            background: 'var(--status-success-text)',
                            display: 'inline-block',
                          }}
                        />
                        {copy.legendIncome}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-secondary)' }}>
                        <span
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: 3,
                            background: 'var(--status-danger-text)',
                            display: 'inline-block',
                          }}
                        />
                        {copy.legendExpenses}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        data-testid="finance-chart-daily"
                        className={`btn btn-xs ${
                          chartGranularity === 'daily' ? 'btn-selected' : 'btn-outline'
                        }`}
                        onClick={() => setChartGranularity('daily')}
                      >
                        {copy.periodDaily}
                      </button>
                      <button
                        type="button"
                        data-testid="finance-chart-weekly"
                        className={`btn btn-xs ${
                          chartGranularity === 'weekly' ? 'btn-selected' : 'btn-outline'
                        }`}
                        onClick={() => setChartGranularity('weekly')}
                      >
                        {copy.periodWeekly}
                      </button>
                    </div>
                  </div>
                </div>

                <IncomeExpenseColumnChart
                  series={chartSeries}
                  locale={state.locale}
                  legendIncome={copy.legendIncome}
                  legendExpenses={copy.legendExpenses}
                  emptyLabel={copy.chartNoData}
                />
              </div>

              {/* Separated Income & Expense Breakdown Tables */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: 12,
                }}
              >
                <CategoryBreakdownTable
                  title={copy.incomeBreakdownTitle}
                  rows={separatedBreakdown.incomeRows}
                  totalUsd={separatedBreakdown.totalIncomeUsd}
                  variant="income"
                  locale={state.locale}
                  colCategory={copy.colCategory}
                  colEntries={copy.colEntries}
                  colAmount={copy.colAmount}
                  emptyLabel={copy.noIncomeYet}
                  testId="finance-income-breakdown"
                />

                <CategoryBreakdownTable
                  title={copy.expenseBreakdownTitle}
                  rows={separatedBreakdown.expenseRows}
                  totalUsd={separatedBreakdown.totalExpenseUsd}
                  variant="expense"
                  locale={state.locale}
                  colCategory={copy.colCategory}
                  colEntries={copy.colEntries}
                  colAmount={copy.colAmount}
                  emptyLabel={copy.noExpensesYet}
                  testId="finance-expense-breakdown"
                />
              </div>
            </>
          ) : activeTab === 'ledger' ? (
            groupedByDate.length === 0 ? (
              <div
                className="inset-panel"
                style={{
                  padding: 26,
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                  fontSize: 13,
                }}
              >
                {copy.noTransactions}
              </div>
            ) : (
              groupedByDate.map((grp) => {
                const dayNet = grp.income - grp.expense;
                return (
                  <div
                    key={grp.dayKey}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      padding: 10,
                      borderRadius: 12,
                      background: 'var(--surface-panel)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        paddingBottom: 6,
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 12.5,
                          fontWeight: 800,
                          color: 'var(--text-primary)',
                        }}
                      >
                        <Calendar size={13} color="var(--status-info-text)" />
                        <span>{grp.dayKey}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 11.5 }}>
                        {grp.income > 0 && (
                          <span className="finance-badge-income mono">
                            +{formatCurrency(grp.income, state.locale)}
                          </span>
                        )}
                        {grp.expense > 0 && (
                          <span className="finance-badge-expense mono">
                            −{formatCurrency(grp.expense, state.locale)}
                          </span>
                        )}
                        <strong
                          className="mono"
                          style={{
                            color:
                              dayNet >= 0
                                ? 'var(--status-success-text)'
                                : 'var(--status-danger-text)',
                            fontSize: 12,
                          }}
                        >
                          {formatSignedCurrency(dayNet, state.locale)}
                        </strong>
                      </div>
                    </div>

                    {grp.items.map((tx) => {
                      const isMemo = (tx.accountingClass ?? 'actual') === 'memo_prepaid_usage';
                      const isInc = !isMemo && tx.type === 'income';
                      const isExpanded = expandedTxId === tx.id;
                      const catLabel = formatFinancialCategoryLabel(tx.category, state.locale);
                      const sourceLabel = formatTransactionSourceLabel(tx.source, state.locale);
                      const isAutoAgent = tx.source === 'agent_auto' || Boolean(tx.operationsTaskId);
                      const relatedProduct = tx.productId
                        ? state.productRegistry.find((p) => p.productId === tx.productId)
                        : null;

                      return (
                        <div
                          key={tx.id}
                          style={{
                            borderRadius: 10,
                            background: 'var(--surface-secondary)',
                            border: '1px solid var(--border-subtle)',
                            overflow: 'hidden',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedTxId(isExpanded ? null : tx.id)}
                            style={{
                              width: '100%',
                              border: 'none',
                              background: 'transparent',
                              padding: '8px 11px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 10,
                              cursor: 'pointer',
                              textAlign: 'left',
                              color: 'var(--text-primary)',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                              <div
                                style={{
                                  width: 26,
                                  height: 26,
                                  borderRadius: 7,
                                  flexShrink: 0,
                                  background: isMemo
                                    ? 'var(--status-info-bg)'
                                    : isInc
                                    ? 'var(--status-success-bg)'
                                    : 'var(--status-danger-bg)',
                                  border: `1px solid ${
                                    isMemo
                                      ? 'var(--status-info-border)'
                                      : isInc
                                      ? 'var(--status-success-border)'
                                      : 'var(--status-danger-border)'
                                  }`,
                                  color: isMemo
                                    ? 'var(--status-info-text)'
                                    : isInc
                                    ? 'var(--status-success-text)'
                                    : 'var(--status-danger-text)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {isMemo ? (
                                  <Cpu size={13} />
                                ) : isInc ? (
                                  <ArrowDownLeft size={13} />
                                ) : (
                                  <ArrowUpRight size={13} />
                                )}
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div
                                  style={{
                                    fontSize: 12.5,
                                    fontWeight: 700,
                                    color: 'var(--text-primary)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  <span>{catLabel}</span>
                                  <span className="mono" style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--text-muted)' }}>
                                    {formatSimTimeHHMM(tx.timestampSimMs)}
                                  </span>
                                  {isAutoAgent && (
                                    <span
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 2,
                                        fontSize: 10.5,
                                        color: 'var(--status-warning-text)',
                                        fontWeight: 600,
                                      }}
                                      title="AI Agent"
                                    >
                                      <Bot size={10} />
                                    </span>
                                  )}
                                  {relatedProduct && (
                                    <span style={{ color: 'var(--status-info-text)', fontSize: 10.5, fontWeight: 600 }}>
                                      · {relatedProduct.title}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                              {isMemo ? (
                                <span
                                  className="mono"
                                  style={{
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    padding: '2px 8px',
                                    borderRadius: 7,
                                    background: 'var(--status-info-bg)',
                                    border: '1px solid var(--status-info-border)',
                                    color: 'var(--status-info-text)',
                                  }}
                                >
                                  {copy.memoFilter}: {formatCurrency(tx.amountUsd, state.locale)}
                                </span>
                              ) : (
                                <span
                                  className={`mono ${
                                    isInc ? 'finance-badge-income' : 'finance-badge-expense'
                                  }`}
                                  style={{ fontSize: 12, padding: '2px 9px' }}
                                >
                                  {isInc ? '+' : '−'}
                                  {formatCurrency(tx.amountUsd, state.locale)}
                                </span>
                              )}
                              {isExpanded ? (
                                <ChevronUp size={14} color="var(--text-muted)" />
                              ) : (
                                <ChevronDown size={14} color="var(--text-muted)" />
                              )}
                            </div>
                          </button>

                          {isExpanded && (
                            <div
                              style={{
                                padding: '7px 11px 9px 47px',
                                borderTop: '1px solid var(--border-subtle)',
                                background: 'var(--surface-recessed)',
                                fontSize: 11.5,
                                color: 'var(--text-secondary)',
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: 14,
                              }}
                            >
                              <span>
                                <strong style={{ color: 'var(--text-primary)' }}>
                                  {sourceLabel}
                                </strong>
                              </span>
                              {typeof tx.balanceAfterUsd === 'number' && (
                                <span>
                                  {copy.currentBalance}:{' '}
                                  <span className="mono" style={{ color: 'var(--text-primary)' }}>
                                    {formatCurrency(tx.balanceAfterUsd, state.locale)}
                                  </span>
                                </span>
                              )}
                              <span>
                                {tx.dayKey} {formatSimTimeHHMM(tx.timestampSimMs)}
                              </span>
                              {relatedProduct && (
                                <span>
                                  {relatedProduct.title} ({relatedProduct.version})
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })
            )
          ) : productRows.length === 0 ? (
            <div
              className="inset-panel"
              style={{
                padding: 26,
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: 13,
              }}
            >
              {copy.noProducts}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {productRows.map((p) => (
                <div
                  key={p.productId}
                  style={{
                    padding: 13,
                    borderRadius: 12,
                    background: 'var(--surface-panel)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <DollarSign size={14} color="var(--status-info-text)" />
                      <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
                        {p.title}
                      </strong>
                      <span
                        className="mono"
                        style={{
                          fontSize: 11,
                          padding: '1px 6px',
                          borderRadius: 6,
                          background: 'var(--surface-recessed)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {p.version}
                      </span>
                    </div>
                    <strong
                      className="mono"
                      style={{
                        fontSize: 13.5,
                        color:
                          p.net >= 0
                            ? 'var(--status-success-text)'
                            : 'var(--status-danger-text)',
                      }}
                    >
                      {copy.lifetimeNet}: {formatSignedCurrency(p.net, state.locale)}
                    </strong>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: 'var(--surface-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {copy.lifetimeCash}
                      </div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: 'var(--status-success-text)',
                          marginTop: 2,
                        }}
                      >
                        +{formatCurrency(p.cashTotal, state.locale)}
                      </div>
                    </div>
                    <div
                      style={{
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: 'var(--surface-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {copy.totalCosts}
                      </div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: 'var(--status-danger-text)',
                          marginTop: 2,
                        }}
                      >
                        −{formatCurrency(p.totalCost, state.locale)}
                      </div>
                    </div>
                    <div
                      style={{
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: 'var(--surface-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {copy.mrrLabel}
                      </div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: 'var(--status-info-text)',
                          marginTop: 2,
                        }}
                      >
                        {formatCurrency(p.mrr, state.locale)}
                      </div>
                    </div>
                    <div
                      style={{
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: 'var(--surface-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {copy.payingUsers}
                      </div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: 'var(--text-primary)',
                          marginTop: 2,
                        }}
                      >
                        {p.payingCustomers} / {p.activeUsers}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalNode;
  return createPortal(modalNode, document.body);
}
