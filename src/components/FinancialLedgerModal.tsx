import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  DollarSign,
  Filter,
  HelpCircle,
  Package,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatCurrency, formatSignedCurrency } from '../i18n/format';
import {
  formatFinancialCategoryLabel,
  formatTransactionSourceLabel,
  isAiCostCategory,
  isMarketingCategory,
  reconcileFinancialTransactions,
} from '../core/finance';
import {
  FinancialTransactionCategory,
  FinancialTransaction,
  GameState,
} from '../types/game';

interface FinancialLedgerModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onOpenGuide?: () => void;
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

export function FinancialLedgerModal({
  open,
  state,
  onClose,
  onOpenGuide,
}: FinancialLedgerModalProps) {
  const [activeTab, setActiveTab] = useState<'ledger' | 'cashflow' | 'products'>('ledger');
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [direction, setDirection] = useState<'all' | 'income' | 'expense' | 'memo'>('all');
  const [categoryGroup, setCategoryGroup] = useState<CategoryFilterGroup>('all');
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);
  const isVi = state.locale === 'vi';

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

  const allTimeReconciliation = useMemo(() => {
    const opening = state.financialLedger?.openingCashUsd;
    if (typeof opening !== 'number') return null;
    return reconcileFinancialTransactions({
      openingCashUsd: opening,
      actualClosingCashUsd: state.money,
      transactions,
    });
  }, [state.financialLedger?.openingCashUsd, state.money, transactions]);

  const periodReconciliation = useMemo(() => {
    return reconcileFinancialTransactions({
      openingCashUsd: 0,
      actualClosingCashUsd: 0,
      transactions: periodTransactions,
    });
  }, [periodTransactions]);

  const summaryStats = useMemo(() => {
    const byCategory: Partial<
      Record<
        FinancialTransactionCategory,
        { income: number; expense: number; memo: number; count: number }
      >
    > = {};

    for (const tx of periodTransactions) {
      if (tx.status === 'reversed') continue;
      const cls = tx.accountingClass ?? 'actual';
      if (cls === 'forecast') continue;

      const bucket = byCategory[tx.category] ?? { income: 0, expense: 0, memo: 0, count: 0 };
      if (cls === 'memo_prepaid_usage') {
        bucket.memo += tx.amountUsd;
      } else if (tx.type === 'income') {
        bucket.income += tx.amountUsd;
      } else {
        bucket.expense += tx.amountUsd;
      }
      bucket.count += 1;
      byCategory[tx.category] = bucket;
    }

    const activeProducts = (state.productRegistry ?? []).filter(
      (p) => p.currentStatus !== 'archived'
    );
    const totalMrr = activeProducts.reduce(
      (sum, p) => sum + (p.businessMetrics?.mrrUsd ?? 0),
      0
    );
    const dailyRecognized = activeProducts.reduce(
      (sum, p) => sum + (p.businessMetrics?.dailyRecognizedRevenueUsd ?? 0),
      0
    );

    return {
      periodIn: periodReconciliation.totalCashInUsd,
      periodOut: periodReconciliation.totalCashOutUsd,
      periodNet: periodReconciliation.netCashFlowUsd,
      manualMarketingUsd: periodReconciliation.manualMarketingUsd,
      automatedMarketingUsd: periodReconciliation.automatedMarketingUsd,
      aiCashCostUsd: periodReconciliation.aiCashCostUsd,
      aiMemoPrepaidUsageUsd: periodReconciliation.aiMemoPrepaidUsageUsd,
      totalMrr: Math.round(totalMrr * 100) / 100,
      dailyRecognized: Math.round(dailyRecognized * 100) / 100,
      byCategory,
    };
  }, [periodTransactions, periodReconciliation, state.productRegistry]);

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

  const categoryRows = useMemo(() => {
    return (Object.entries(summaryStats.byCategory) as Array<
      [
        FinancialTransactionCategory,
        { income: number; expense: number; memo: number; count: number }
      ]
    >)
      .map(([cat, v]) => ({
        cat,
        label: formatFinancialCategoryLabel(cat, state.locale),
        income: Math.round(v.income * 100) / 100,
        expense: Math.round(v.expense * 100) / 100,
        memo: Math.round(v.memo * 10_000) / 10_000,
        net: Math.round((v.income - v.expense) * 100) / 100,
        count: v.count,
      }))
      .sort(
        (a, b) =>
          Math.abs(b.income + b.expense + b.memo) - Math.abs(a.income + a.expense + a.memo)
      );
  }, [summaryStats.byCategory, state.locale]);

  const productRows = useMemo(() => {
    return (state.productRegistry ?? [])
      .filter((p) => p.currentStatus !== 'archived')
      .map((p) => {
        const bm = p.businessMetrics;
        const cashTotal = bm?.lifetimeRevenue ?? 0;
        const mrr = bm?.mrrUsd ?? 0;
        const opCost =
          (bm?.dailyHostingCost ?? 0) +
          (bm?.dailyInfraCost ?? 0) +
          (bm?.dailyMaintenanceCost ?? 0);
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
          cashToday: bm?.cashCollectedTodayUsd ?? bm?.dailyRevenue ?? 0,
          cashTotal,
          mrr,
          dailyRecognized: bm?.dailyRecognizedRevenueUsd ?? 0,
          dailyOpCost: opCost,
          marketingCost: bm?.lifetimeMarketingCost ?? 0,
          devAiCost: bm?.developmentAiCost ?? 0,
          totalCost,
          net,
          breakEvenPct: bm?.breakEvenPct ?? 0,
        };
      })
      .sort((a, b) => b.cashTotal - a.cashTotal);
  }, [state.productRegistry]);

  if (!open) return null;

  const modalNode = (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Sổ cái Tài chính & Dòng tiền' : 'Financial Ledger & Cash Flow'}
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
          width: 'min(1000px, 96vw)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          padding: 18,
          background: 'var(--surface-modal)',
          border: '1px solid var(--border-strong)',
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        {/* Fixed Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: 12,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'var(--status-success-bg)',
                border: '1px solid var(--status-success-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--status-success-text)',
              }}
            >
              <DollarSign size={19} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: 'var(--text-primary)' }}>
                {isVi ? 'Trung tâm Tài chính & Sổ cái Dòng tiền' : 'Finance Center & Cash Ledger'}
              </h2>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {isVi
                  ? 'Tiền thực thu, chi phí thủ công & Agent tự động, MRR và đối soát số dư'
                  : 'Actual cash collected, manual & automated agent spend, MRR, and balance audit'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', gap: 4 }}>
              {(
                [
                  ['today', isVi ? 'Hôm nay' : 'Today'],
                  ['month', isVi ? 'Tháng này' : 'This Month'],
                  ['all', isVi ? 'Tất cả' : 'All Time'],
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
            {onOpenGuide && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                data-testid="ledger-guide-btn"
                onClick={onOpenGuide}
                title={isVi ? 'Hướng dẫn Sổ cái Tài chính' : 'Financial Ledger Guide'}
              >
                <HelpCircle size={14} color="var(--status-info-text)" />
                <span>{isVi ? 'Hướng dẫn' : 'Guide'}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onClose}
              aria-label={isVi ? 'Đóng' : 'Close'}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Top KPI Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(168px, 1fr))',
            gap: 10,
            flexShrink: 0,
          }}
        >
          <div
            className="inset-panel"
            style={{
              padding: '10px 12px',
              background: 'var(--surface-panel)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.03em' }}>
              {isVi ? 'SỐ DƯ TIỀN MẶT HIỆN TẠI' : 'CURRENT CASH BALANCE'}
            </div>
            <div className="mono" style={{ fontSize: 18, fontWeight: 900, color: 'var(--text-primary)', marginTop: 4 }}>
              {formatCurrency(state.money, state.locale)}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {isVi ? 'Tiền khả dụng trong két' : 'Authoritative liquid balance'}
            </div>
          </div>

          <div
            className="inset-panel"
            style={{
              padding: '10px 12px',
              background: 'var(--status-success-bg)',
              border: '1px solid var(--status-success-border)',
            }}
          >
            <div style={{ fontSize: 10.5, color: 'var(--status-success-text)', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
              <TrendingUp size={12} />
              {isVi ? 'TIỀN THU KỲ NÀY (+)' : 'PERIOD INCOME (+)'}
            </div>
            <div className="mono" style={{ fontSize: 18, fontWeight: 900, color: 'var(--status-success-text)', marginTop: 4 }}>
              +{formatCurrency(summaryStats.periodIn, state.locale)}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {isVi ? 'Tiền thực thu (Cash Collected)' : 'Actual cash collected'}
            </div>
          </div>

          <div
            className="inset-panel"
            style={{
              padding: '10px 12px',
              background: 'var(--status-danger-bg)',
              border: '1px solid var(--status-danger-border)',
            }}
          >
            <div style={{ fontSize: 10.5, color: 'var(--status-danger-text)', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
              <TrendingDown size={12} />
              {isVi ? 'TIỀN CHI KỲ NÀY (−)' : 'PERIOD EXPENSES (−)'}
            </div>
            <div className="mono" style={{ fontSize: 18, fontWeight: 900, color: 'var(--status-danger-text)', marginTop: 4 }}>
              −{formatCurrency(summaryStats.periodOut, state.locale)}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {isVi ? 'AI, Marketing (Tay+Agent), Hạ tầng' : 'AI, Marketing (Manual+Auto), Ops'}
            </div>
          </div>

          <div
            className="inset-panel"
            style={{
              padding: '10px 12px',
              background: 'var(--surface-panel)',
              border: `1px solid ${summaryStats.periodNet >= 0 ? 'var(--status-success-border)' : 'var(--status-danger-border)'}`,
            }}
          >
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 800 }}>
              {isVi ? 'DÒNG TIỀN RÒNG (LÃI/LỖ)' : 'NET CASH MOVEMENT'}
            </div>
            <div
              className="mono"
              style={{
                fontSize: 18,
                fontWeight: 900,
                color: summaryStats.periodNet >= 0 ? 'var(--status-success-text)' : 'var(--status-danger-text)',
                marginTop: 4,
              }}
            >
              {formatSignedCurrency(summaryStats.periodNet, state.locale)}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {summaryStats.periodNet >= 0
                ? isVi
                  ? 'Dòng tiền dương'
                  : 'Cash-flow positive'
                : isVi
                ? 'Đang thâm hụt kỳ này'
                : 'Net cash outflow'}
            </div>
          </div>

          <div
            className="inset-panel"
            style={{
              padding: '10px 12px',
              background: 'var(--status-info-bg)',
              border: '1px solid var(--status-info-border)',
            }}
          >
            <div style={{ fontSize: 10.5, color: 'var(--status-info-text)', fontWeight: 800 }}>
              {isVi ? 'MRR ĐỊNH KỲ (CHỈ BÁO)' : 'PORTFOLIO MRR (RECURRING)'}
            </div>
            <div className="mono" style={{ fontSize: 17, fontWeight: 900, color: 'var(--status-info-text)', marginTop: 4 }}>
              {formatCurrency(summaryStats.totalMrr, state.locale)}/{isVi ? 'th' : 'mo'}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 2 }}>
              {isVi
                ? `Ghi nhận/ngày: ${formatCurrency(summaryStats.dailyRecognized, state.locale)} (không cộng trùng két)`
                : `Recognized/d: ${formatCurrency(summaryStats.dailyRecognized, state.locale)} (MRR ÷ 30)`}
            </div>
          </div>
        </div>

        {/* Reconciliation & Agent Spend Audit Strip */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '8px 12px',
            borderRadius: 10,
            background: 'var(--surface-recessed)',
            border: '1px solid var(--border-subtle)',
            fontSize: 11.5,
            color: 'var(--text-secondary)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
            <span>
              {isVi ? 'Marketing Thủ công:' : 'Manual Marketing:'}{' '}
              <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                {formatCurrency(summaryStats.manualMarketingUsd, state.locale)}
              </strong>
            </span>
            <span>
              {isVi ? 'Marketing Agent tự động:' : 'Automated Agent Marketing:'}{' '}
              <strong className="mono" style={{ color: 'var(--status-warning-text)' }}>
                {formatCurrency(summaryStats.automatedMarketingUsd, state.locale)}
              </strong>
            </span>
            <span>
              {isVi ? 'Chi tiền mặt AI:' : 'AI Cash Spend:'}{' '}
              <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                {formatCurrency(summaryStats.aiCashCostUsd, state.locale)}
              </strong>
            </span>
            {summaryStats.aiMemoPrepaidUsageUsd > 0 && (
              <span
                title={
                  isVi
                    ? 'Sử dụng tín dụng API trả trước đã nạp trước đó — không trừ tiền mặt thêm lần 2'
                    : 'Consumed from previously topped-up API prepaid credits — not deducted twice from cash'
                }
              >
                {isVi ? 'Tiêu thụ Tín dụng API (Memo):' : 'Prepaid API Burn (Memo):'}{' '}
                <strong className="mono" style={{ color: 'var(--status-info-text)' }}>
                  {formatCurrency(summaryStats.aiMemoPrepaidUsageUsd, state.locale)}
                </strong>
              </span>
            )}
          </div>

          {allTimeReconciliation && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '2px 8px',
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                background: allTimeReconciliation.isReconciled
                  ? 'var(--status-success-bg)'
                  : 'var(--status-warning-bg)',
                border: `1px solid ${
                  allTimeReconciliation.isReconciled
                    ? 'var(--status-success-border)'
                    : 'var(--status-warning-border)'
                }`,
                color: allTimeReconciliation.isReconciled
                  ? 'var(--status-success-text)'
                  : 'var(--status-warning-text)',
              }}
            >
              <CheckCircle2 size={12} />
              {allTimeReconciliation.isReconciled
                ? isVi
                  ? 'Sổ cái khớp 100% số dư'
                  : 'Ledger Reconciled'
                : isVi
                ? `Lịch sử cũ (lệch ${formatSignedCurrency(allTimeReconciliation.discrepancyUsd, state.locale)})`
                : `Legacy baseline (${formatSignedCurrency(allTimeReconciliation.discrepancyUsd, state.locale)})`}
            </span>
          )}
        </div>

        {/* View Tabs */}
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
              className={`btn btn-sm ${activeTab === 'ledger' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('ledger')}
            >
              <DollarSign size={13} />
              {isVi ? `Sổ cái Giao dịch (${filteredTx.length})` : `Cash Ledger (${filteredTx.length})`}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'cashflow' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('cashflow')}
            >
              <BarChart3 size={13} />
              {isVi ? `Dòng tiền & Lãi/Lỗ (${dailySummaries.length})` : `Cash Flow & P&L (${dailySummaries.length})`}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activeTab === 'products' ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('products')}
            >
              <Package size={13} />
              {isVi ? `Theo Sản phẩm (${productRows.length})` : `Product Breakdown (${productRows.length})`}
            </button>
          </div>

          {activeTab === 'ledger' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              <Filter size={12} color="var(--text-muted)" />
              {(['all', 'income', 'expense', 'memo'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`btn btn-xs ${direction === d ? 'btn-selected' : 'btn-outline'}`}
                  onClick={() => setDirection(d)}
                >
                  {d === 'all'
                    ? isVi
                      ? 'Tất cả'
                      : 'All'
                    : d === 'income'
                    ? isVi
                      ? '+ Thu nhập'
                      : '+ Income'
                    : d === 'expense'
                    ? isVi
                      ? '− Chi tiền mặt'
                      : '− Cash Spend'
                    : isVi
                    ? 'Tín dụng API (Memo)'
                    : 'Prepaid API (Memo)'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Category Filters (Cash Ledger Tab) */}
        {activeTab === 'ledger' && (
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', flexShrink: 0 }}>
            {(
              [
                ['all', isVi ? 'Mọi danh mục' : 'All Categories'],
                ['product_revenue', isVi ? 'Doanh thu SP' : 'Product Revenue'],
                ['work_income', isVi ? 'Làm thêm / Freelance' : 'Freelance / Jobs'],
                ['ai_subscription', isVi ? 'Chi phí AI / Provider' : 'AI / Provider'],
                ['marketing', 'Marketing'],
                ['hosting_infra', isVi ? 'Hạ tầng / Hosting' : 'Hosting / Infra'],
                ['living_expenses', isVi ? 'Sinh hoạt & Hóa đơn' : 'Living & Bills'],
                ['office_upgrades', isVi ? 'Văn phòng & Nâng cấp' : 'Office & Upgrades'],
                ['other', isVi ? 'Khác' : 'Other'],
              ] as Array<[CategoryFilterGroup, string]>
            ).map(([grp, label]) => (
              <button
                key={grp}
                type="button"
                className={`btn btn-xs ${categoryGroup === grp ? 'btn-selected' : 'btn-outline'}`}
                onClick={() => setCategoryGroup(grp)}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Scrollable Body */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            paddingRight: 4,
          }}
        >
          {activeTab === 'ledger' ? (
            groupedByDate.length === 0 ? (
              <div
                className="inset-panel"
                style={{ padding: 26, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}
              >
                {isVi
                  ? 'Chưa có giao dịch khớp bộ lọc hiện tại. Hoàn thành công việc, trả chi phí AI hoặc qua ngày mới để xem sổ cái.'
                  : 'No transactions match the current filter. Complete shifts, pay AI plans, or finish a day to see ledger records.'}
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>
                        <Calendar size={13} color="var(--status-info-text)" />
                        <span>{grp.dayKey}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
                          ({grp.items.length} {isVi ? 'giao dịch' : 'entries'})
                        </span>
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
                        {grp.memo > 0 && (
                          <span
                            className="mono"
                            style={{
                              padding: '2px 7px',
                              borderRadius: 6,
                              background: 'var(--status-info-bg)',
                              border: '1px solid var(--status-info-border)',
                              color: 'var(--status-info-text)',
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            API Memo: {formatCurrency(grp.memo, state.locale)}
                          </span>
                        )}
                        <strong
                          className="mono"
                          style={{
                            color: dayNet >= 0 ? 'var(--status-success-text)' : 'var(--status-danger-text)',
                            fontSize: 12,
                          }}
                        >
                          {isVi ? 'Ròng:' : 'Net:'} {formatSignedCurrency(dayNet, state.locale)}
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
                              padding: '9px 12px',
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
                                  width: 28,
                                  height: 28,
                                  borderRadius: 8,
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
                                  <Cpu size={14} />
                                ) : isInc ? (
                                  <ArrowDownLeft size={14} />
                                ) : (
                                  <ArrowUpRight size={14} />
                                )}
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div
                                  style={{
                                    fontSize: 12.5,
                                    fontWeight: 700,
                                    color: 'var(--text-primary)',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {isVi ? tx.descriptionVi : tx.descriptionEn}
                                </div>
                                <div
                                  style={{
                                    fontSize: 11,
                                    color: 'var(--text-secondary)',
                                    display: 'flex',
                                    gap: 7,
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    marginTop: 2,
                                  }}
                                >
                                  <span className="mono">{formatSimTimeHHMM(tx.timestampSimMs)}</span>
                                  <span>•</span>
                                  <span>{catLabel}</span>
                                  <span>•</span>
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 3,
                                      padding: '1px 6px',
                                      borderRadius: 5,
                                      fontSize: 10.5,
                                      fontWeight: 700,
                                      background: isAutoAgent
                                        ? 'var(--status-warning-bg)'
                                        : 'var(--surface-recessed)',
                                      color: isAutoAgent
                                        ? 'var(--status-warning-text)'
                                        : 'var(--text-secondary)',
                                      border: `1px solid ${
                                        isAutoAgent
                                          ? 'var(--status-warning-border)'
                                          : 'var(--border-subtle)'
                                      }`,
                                    }}
                                  >
                                    {isAutoAgent && <Bot size={10} />}
                                    {sourceLabel}
                                  </span>
                                  {relatedProduct && (
                                    <>
                                      <span>•</span>
                                      <span style={{ color: 'var(--status-info-text)' }}>
                                        {relatedProduct.title}
                                      </span>
                                    </>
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
                                    padding: '3px 9px',
                                    borderRadius: 8,
                                    background: 'var(--status-info-bg)',
                                    border: '1px solid var(--status-info-border)',
                                    color: 'var(--status-info-text)',
                                  }}
                                >
                                  {isVi ? 'Tín dụng' : 'Prepaid'}: {formatCurrency(tx.amountUsd, state.locale)}
                                </span>
                              ) : (
                                <span
                                  className={`mono ${isInc ? 'finance-badge-income' : 'finance-badge-expense'}`}
                                  style={{ fontSize: 12.5, padding: '3px 10px' }}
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
                                padding: '8px 12px 10px 50px',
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
                                  {isVi ? 'Mã giao dịch:' : 'Ledger ID:'}
                                </strong>{' '}
                                <span className="mono">{tx.id}</span>
                              </span>
                              <span>
                                <strong style={{ color: 'var(--text-primary)' }}>
                                  {isVi ? 'Hạch toán:' : 'Accounting Class:'}
                                </strong>{' '}
                                {isMemo
                                  ? isVi
                                    ? 'Trừ Tín dụng API trả trước (không trừ tiền mặt thêm)'
                                    : 'Prepaid API Credit Usage (non-cash memo)'
                                  : isInc
                                  ? isVi
                                    ? 'Thu tiền mặt (+)'
                                    : 'Cash Inflow (+)'
                                  : isVi
                                  ? 'Chi tiền mặt (−)'
                                  : 'Cash Outflow (−)'}
                              </span>
                              {typeof tx.balanceAfterUsd === 'number' && (
                                <span>
                                  <strong style={{ color: 'var(--text-primary)' }}>
                                    {isVi ? 'Số dư sau giao dịch:' : 'Balance After:'}
                                  </strong>{' '}
                                  <span className="mono">
                                    {formatCurrency(tx.balanceAfterUsd, state.locale)}
                                  </span>
                                </span>
                              )}
                              <span>
                                <strong style={{ color: 'var(--text-primary)' }}>
                                  {isVi ? 'Ngày hạch toán:' : 'Accounting Date:'}
                                </strong>{' '}
                                {tx.dayKey} ({formatSimTimeHHMM(tx.timestampSimMs)})
                              </span>
                              {relatedProduct && (
                                <span>
                                  <strong style={{ color: 'var(--text-primary)' }}>
                                    {isVi ? 'Sản phẩm:' : 'Product:'}
                                  </strong>{' '}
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
          ) : activeTab === 'cashflow' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Category P&L Breakdown */}
              <div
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
                <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-primary)' }}>
                  {isVi ? 'Cơ cấu Thu / Chi theo Danh mục (Tiền mặt thực tế)' : 'Cash Flow Breakdown by Category'}
                </div>
                {categoryRows.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {isVi ? 'Chưa có dữ liệu danh mục trong kỳ này.' : 'No category data in this period.'}
                  </div>
                ) : (
                  categoryRows.map((row) => {
                    const maxRef = Math.max(1, summaryStats.periodIn, summaryStats.periodOut);
                    const inPct = Math.min(100, (row.income / maxRef) * 100);
                    const outPct = Math.min(100, (row.expense / maxRef) * 100);
                    return (
                      <div
                        key={row.cat}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 9,
                          background: 'var(--surface-secondary)',
                          border: '1px solid var(--border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 5,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 12 }}>
                          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                            {row.label}{' '}
                            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({row.count})</span>
                          </span>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            {row.income > 0 && (
                              <span className="finance-badge-income mono">
                                +{formatCurrency(row.income, state.locale)}
                              </span>
                            )}
                            {row.expense > 0 && (
                              <span className="finance-badge-expense mono">
                                −{formatCurrency(row.expense, state.locale)}
                              </span>
                            )}
                            {row.memo > 0 && (
                              <span
                                className="mono"
                                style={{
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  background: 'var(--status-info-bg)',
                                  border: '1px solid var(--status-info-border)',
                                  color: 'var(--status-info-text)',
                                  fontSize: 11,
                                  fontWeight: 700,
                                }}
                              >
                                Memo: {formatCurrency(row.memo, state.locale)}
                              </span>
                            )}
                          </div>
                        </div>
                        {(row.income > 0 || row.expense > 0) && (
                          <div style={{ display: 'flex', gap: 4, height: 6 }}>
                            {row.income > 0 && (
                              <div
                                style={{
                                  width: `${Math.max(4, inPct)}%`,
                                  background: 'var(--accent-emerald)',
                                  borderRadius: 4,
                                }}
                              />
                            )}
                            {row.expense > 0 && (
                              <div
                                style={{
                                  width: `${Math.max(4, outPct)}%`,
                                  background: 'var(--danger)',
                                  borderRadius: 4,
                                }}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Daily Closing Statements */}
              <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
                {isVi ? 'Báo cáo Chốt ngày (Daily P&L Statements)' : 'Daily Closing Statements'}
              </div>
              {dailySummaries.length === 0 ? (
                <div
                  className="inset-panel"
                  style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 12.5 }}
                >
                  {isVi
                    ? 'Chưa có báo cáo chốt ngày nào. Đi ngủ hoặc sang ngày mới 00:00 để ghi nhận báo cáo đầu tiên.'
                    : 'No daily statements yet. Sleep or cross midnight (00:00) to generate your first daily report.'}
                </div>
              ) : (
                [...dailySummaries].reverse().map((s) => (
                  <div
                    key={s.dayKey}
                    style={{
                      padding: '11px 13px',
                      borderRadius: 12,
                      background: 'var(--surface-panel)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                        {isVi ? `Ngày ${s.dayNumber}` : `Day ${s.dayNumber}`} ({s.dayKey})
                      </strong>
                      <span
                        className={`mono ${s.netProfitUsd >= 0 ? 'finance-badge-income' : 'finance-badge-expense'}`}
                      >
                        {formatSignedCurrency(s.netProfitUsd, state.locale)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      <span>
                        {isVi ? 'Thu tiền mặt:' : 'Cash In:'}{' '}
                        <strong className="mono" style={{ color: 'var(--status-success-text)' }}>
                          +{formatCurrency(s.totalIncomeUsd, state.locale)}
                        </strong>
                      </span>
                      <span>
                        {isVi ? 'Chi tiền mặt:' : 'Cash Out:'}{' '}
                        <strong className="mono" style={{ color: 'var(--status-danger-text)' }}>
                          −{formatCurrency(s.totalExpenseUsd, state.locale)}
                        </strong>
                      </span>
                      {(s.automatedMarketingSpentUsd ?? 0) > 0 && (
                        <span>
                          {isVi ? 'Marketing Agent:' : 'Auto Marketing:'}{' '}
                          <strong className="mono" style={{ color: 'var(--status-warning-text)' }}>
                            −{formatCurrency(s.automatedMarketingSpentUsd ?? 0, state.locale)}
                          </strong>
                        </span>
                      )}
                      <span>
                        MRR:{' '}
                        <strong className="mono" style={{ color: 'var(--status-info-text)' }}>
                          {formatCurrency(s.mrrUsd, state.locale)}
                        </strong>
                      </span>
                      <span>
                        {isVi ? 'Người dùng hoạt động:' : 'Active Users:'}{' '}
                        <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                          {s.activeUsersTotal.toLocaleString()}
                        </strong>
                      </span>
                    </div>
                    {s.events.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2 }}>
                        {s.events.map((ev, i) => (
                          <div
                            key={i}
                            style={{
                              fontSize: 11,
                              color:
                                ev.tone === 'warning'
                                  ? 'var(--status-warning-text)'
                                  : ev.tone === 'success'
                                  ? 'var(--status-success-text)'
                                  : 'var(--text-secondary)',
                            }}
                          >
                            • {isVi ? ev.titleVi : ev.titleEn}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : productRows.length === 0 ? (
            <div
              className="inset-panel"
              style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}
            >
              {isVi
                ? 'Chưa có sản phẩm nào được phát hành. Hãy hoàn thành dự án AI đầu tiên để xem hiệu quả tài chính từng sản phẩm.'
                : 'No published products yet. Ship your first AI product to inspect per-product economics.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {productRows.map((row) => (
                <div
                  key={row.productId}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'var(--surface-panel)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>{row.title}</strong>{' '}
                      <span className="mono" style={{ fontSize: 11, color: 'var(--status-info-text)' }}>
                        {row.version}
                      </span>
                    </div>
                    <span
                      className={`mono ${row.net >= 0 ? 'finance-badge-income' : 'finance-badge-expense'}`}
                    >
                      {isVi ? 'Lãi/Lỗ lũy kế:' : 'Lifetime Net:'}{' '}
                      {formatSignedCurrency(row.net, state.locale)}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                      gap: 8,
                      fontSize: 11.5,
                    }}
                  >
                    <div
                      style={{
                        background: 'var(--surface-secondary)',
                        border: '1px solid var(--border-subtle)',
                        padding: '7px 9px',
                        borderRadius: 8,
                      }}
                    >
                      <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                        {isVi ? 'TIỀN THỰC THU LŨY KẾ' : 'LIFETIME CASH COLLECTED'}
                      </div>
                      <strong className="mono" style={{ color: 'var(--status-success-text)' }}>
                        +{formatCurrency(row.cashTotal, state.locale)}
                      </strong>
                    </div>
                    <div
                      style={{
                        background: 'var(--surface-secondary)',
                        border: '1px solid var(--border-subtle)',
                        padding: '7px 9px',
                        borderRadius: 8,
                      }}
                    >
                      <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                        {isVi ? 'MRR / GHI NHẬN NGÀY' : 'MRR / RECOGNIZED DAILY'}
                      </div>
                      <strong className="mono" style={{ color: 'var(--status-info-text)' }}>
                        {formatCurrency(row.mrr, state.locale)}/{isVi ? 'th' : 'mo'} ({formatCurrency(row.dailyRecognized, state.locale)}/d)
                      </strong>
                    </div>
                    <div
                      style={{
                        background: 'var(--surface-secondary)',
                        border: '1px solid var(--border-subtle)',
                        padding: '7px 9px',
                        borderRadius: 8,
                      }}
                    >
                      <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                        {isVi ? 'TỔNG CHI PHÍ (AI + MKT + VH)' : 'TOTAL COSTS (AI + MKT + OPS)'}
                      </div>
                      <strong className="mono" style={{ color: 'var(--status-danger-text)' }}>
                        −{formatCurrency(row.totalCost, state.locale)}
                      </strong>
                    </div>
                    <div
                      style={{
                        background: 'var(--surface-secondary)',
                        border: '1px solid var(--border-subtle)',
                        padding: '7px 9px',
                        borderRadius: 8,
                      }}
                    >
                      <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                        {isVi ? 'TRẢ PHÍ / HÒA VỐN' : 'PAYING / BREAK-EVEN'}
                      </div>
                      <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                        {row.payingCustomers}/{row.activeUsers} • {row.breakEvenPct.toFixed(0)}%
                      </strong>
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

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}
