import { useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  CalendarClock,
  CheckCircle2,
  Clock,
  Database,
  GitBranch,
  Globe,
  Layers,
  Network,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import { BALANCE } from '../config/balance';
import {
  CLIENT_CONTRACTS,
  TOOL_LIST,
  getDelegationRunMetrics,
} from '../core/agents';
import {
  DEFAULT_MODEL_ALIASES,
  DEFAULT_SESSION_POOL_ID,
  DEFAULT_WEEKLY_POOL_ID,
  GAME_CLOCK_TIMEZONE,
  MODEL_DEVELOPERS,
  PROVIDER_LIST,
  PROVIDER_REGISTRY,
  ROUTER_UNLOCK_COST,
  SUBSCRIPTION_PLAN_LIST,
  SUBSCRIPTION_PLAN_REGISTRY,
  aggregateUsageRecords,
  compareModels,
  diagnoseSubscriptionQuota,
  evaluateProviderPlanEconomics,
  formatResetDateTime,
  formatResetDiagnostics,
  formatSimDayAndTime,
  getAccountIndividualUsageStats,
  getAccountQuotaStatus,
  getAccountsByProvider,
  getActiveOwnedAccounts,
  getActiveSubscriptions,
  getAggregateQuotaSummary,
  getEffectiveQuotaClockMs,
  getPlansForProvider,
  getSelectableModelsForSubscription,
  listCatalogModels,
} from '../core/ai';
import type { RoutingStrategy, TaskCategory } from '../core/ai/types';
import { getDict, interpolate } from '../i18n';
import {
  formatCompactTokens,
  formatCurrency,
  formatNumber,
  formatUsdCost,
} from '../i18n/format';
import { AIPlanId, GameState } from '../types/game';
import { CompactAiSelectionBar } from './CompactAiSelectionBar';
import {
  AgentRoleAvatar,
  ModelSpecCard,
  ProviderEmblem,
  QuotaReservoir,
  RouterNetworkDiagram,
} from './visuals';

const COMMON_TIMEZONES = [
  'Asia/Ho_Chi_Minh',
  'UTC',
  'Asia/Tokyo',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
];

const ROUTING_STRATEGIES: Array<{ id: RoutingStrategy; labelVi: string; labelEn: string }> = [
  { id: 'same_provider_first', labelVi: 'Ưu tiên cùng Nhà cung cấp', labelEn: 'Same Provider First' },
  { id: 'quota_aware', labelVi: 'Theo Hạn mức (Quota-aware)', labelEn: 'Quota-aware' },
  { id: 'cost_aware', labelVi: 'Tiết kiệm Chi phí (Cost-aware)', labelEn: 'Cost-aware' },
  { id: 'priority', labelVi: 'Theo Độ ưu tiên (Priority)', labelEn: 'Priority' },
  { id: 'round_robin', labelVi: 'Xoay vòng (Round-robin)', labelEn: 'Round-robin' },
  { id: 'task_based', labelVi: 'Theo Năng lực Tác vụ (Task-based)', labelEn: 'Task-based' },
  { id: 'fallback', labelVi: 'Thứ tự Dự phòng (Fallback)', labelEn: 'Fallback Order' },
  { id: 'manual', labelVi: 'Thủ công (Manual)', labelEn: 'Manual' },
];

type AiPanelTab = 'accounts' | 'router' | 'catalog' | 'factory';

interface AiAgentsPanelProps {
  state: GameState;
  onSelectAiPlan: (planId: AIPlanId) => void;
  onBuyExtraQuota: () => void;
  onChangeTimeZone?: (timeZone: string) => void;
  onUpgradeAccountSlots?: () => void;
  onBuyMarketplaceAccount?: (
    planKey: string,
    options?: { sharedWithAccountId?: string }
  ) => void;
  onToggleAccountRouting?: (accountId: string, enabled: boolean) => void;
  onChangeAccountPriority?: (accountId: string, priority: number) => void;
  onRemoveAiAccount?: (accountId: string) => void;
  onChangeRouterStrategy?: (
    strategy: RoutingStrategy,
    options?: { manualAccountId?: string | null; manualModelId?: string | null }
  ) => void;
  onLaunchContract?: (contractId: string) => void;
  onFastForward?: (simMinutes: number) => void;
  onBuyProviderSubscription?: (
    planId: string,
    options?: { sharedWithAccountId?: string }
  ) => void;
  onSelectSubscriptionModel?: (subscriptionId: string, modelId: string) => void;
  onToggleSubscriptionAutoRenew?: (subscriptionId: string) => void;
  onRenameAccount?: (accountId: string, newDisplayName: string) => void;
  onRenewSubscription?: (subscriptionId: string, newPlanId: string) => void;
  onUnlockRouter?: () => void;
  onToggleRouterEnabled?: (enabled: boolean) => void;
  onChangeFallbackOrder?: (fallbackOrder: string[]) => void;
  onTopUpApiCredits?: (accountId: string, amountUsd: number) => void;
  onUpdateApiBillingSettings?: (
    accountId: string,
    settings: {
      monthlyBudgetUsd?: number | null;
      autoRechargeEnabled?: boolean;
      autoRechargeThresholdUsd?: number;
      autoRechargeAmountUsd?: number;
    }
  ) => void;
}

export function AiAgentsPanel({
  state,
  onSelectAiPlan: _onSelectAiPlan,
  onBuyExtraQuota,
  onChangeTimeZone,
  onUpgradeAccountSlots: _onUpgradeAccountSlots,
  onBuyMarketplaceAccount: _onBuyMarketplaceAccount,
  onToggleAccountRouting,
  onChangeAccountPriority,
  onRemoveAiAccount,
  onChangeRouterStrategy,
  onLaunchContract,
  onFastForward,
  onBuyProviderSubscription,
  onSelectSubscriptionModel,
  onToggleSubscriptionAutoRenew,
  onRenameAccount,
  onRenewSubscription,
  onUnlockRouter,
  onToggleRouterEnabled,
  onChangeFallbackOrder,
  onTopUpApiCredits,
  onUpdateApiBillingSettings,
}: AiAgentsPanelProps) {
  const [activeTab, setActiveTab] = useState<AiPanelTab>('accounts');
  const [providerFilter, setProviderFilter] = useState<string>('all');
  const [selectedMgrProviderId, setSelectedMgrProviderId] = useState<string>('openai');
  const [selectedMgrAccountId, setSelectedMgrAccountId] = useState<string>('');
  const [openDiagSubId, setOpenDiagSubId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Catalog filter & comparison state
  const [catalogSearch, setCatalogSearch] = useState('');
  const [devFilter, setDevFilter] = useState('all');
  const [taskSort, setTaskSort] = useState<TaskCategory | 'none'>('none');
  const [onlyAvailableModels, setOnlyAvailableModels] = useState(true);
  const [onlyVisionModels, setOnlyVisionModels] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([
    'anthropic/claude-sonnet-4.5',
    'openai/gpt-5',
    'deepseek/deepseek-v4-pro',
  ]);

  const d = getDict(state.locale);
  const isVi = state.locale === 'vi';
  const tz = GAME_CLOCK_TIMEZONE;
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs
  );

  const agg = getAggregateQuotaSummary(state.aiCore, quotaNowMs);
  const ownedAccounts = getActiveOwnedAccounts(state.aiCore);
  const accountsByProvider = getAccountsByProvider(state.aiCore);
  const activeSubs = getActiveSubscriptions(state.aiCore);

  const primarySessPool =
    Object.values(state.aiCore.sessionPools)[0] ??
    state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID];
  const primaryWeekPool =
    Object.values(state.aiCore.weeklyPools)[0] ??
    state.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID];

  const ledgerAgg = aggregateUsageRecords(state.aiCore.ledger);
  const recentLedger = state.aiCore.ledger.slice(0, 14);
  const tzOptions = COMMON_TIMEZONES.includes(tz)
    ? COMMON_TIMEZONES
    : [tz, ...COMMON_TIMEZONES];

  const allModelsCount = Object.keys(state.aiCore.models).length;
  const filteredModels = useMemo(
    () =>
      listCatalogModels(state.aiCore.models, {
        search: catalogSearch,
        developerId: devFilter,
        onlyAvailable: onlyAvailableModels,
        requiresVision: onlyVisionModels,
        taskCategory: taskSort === 'none' ? undefined : taskSort,
      }),
    [state.aiCore.models, catalogSearch, devFilter, onlyAvailableModels, onlyVisionModels, taskSort]
  );
  const comparedModels = useMemo(
    () => compareModels(state.aiCore.models, compareIds),
    [state.aiCore.models, compareIds]
  );

  const toggleCompareModel = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-2), id]
    );
  };

  const sessionPct =
    agg.session.limitTokens > 0
      ? Math.min(100, Math.round((agg.session.remainingTokens / agg.session.limitTokens) * 100))
      : 0;
  const weeklyPct =
    agg.weekly.limitTokens > 0
      ? Math.min(100, Math.round((agg.weekly.remainingTokens / agg.weekly.limitTokens) * 100))
      : 0;

  const routerState = state.aiCore.router;
  const activeRun =
    state.agentFactory.runs.find((r) => r.id === state.agentFactory.activeRunId) ??
    state.agentFactory.runs[0] ??
    null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Sub-navigation Tabs */}
      <div
        style={{
          display: 'flex',
          gap: 6,
          flexWrap: 'wrap',
          borderBottom: '1px solid var(--border-soft)',
          paddingBottom: 8,
        }}
      >
        {(
          [
            { id: 'accounts', label: d.aiCore.tabs.accounts, icon: ShieldCheck },
            { id: 'router', label: d.aiCore.tabs.router, icon: Network },
            { id: 'catalog', label: `${d.aiCore.tabs.catalog} (${allModelsCount})`, icon: Database },
            { id: 'factory', label: d.aiCore.tabs.factory, icon: GitBranch },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab(t.id)}
            >
              <Icon size={13} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: ACCOUNT MANAGER, UNAMBIGUOUS QUOTAS & LEDGER                   */}
      {/* ===================================================================== */}
      {activeTab === 'accounts' && (
        <>
          {/* Authoritative GameClock Simulation Indicator (GameClock-Only) */}
          <div
            className="inset-panel"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ fontSize: 12 }}>
              <strong>
                {isVi ? 'Đồng hồ Mô phỏng Thống nhất (GameClock):' : 'Unified Simulation Clock (GameClock):'}
              </strong>{' '}
              <span style={{ color: 'var(--ink-secondary)' }}>
                {isVi
                  ? 'Cửa sổ Model 5 giờ, Hạn mức Tuần (Thứ Hai 00:00) và Hóa đơn Đăng ký Tháng đều vận hành đồng bộ theo GameClock.'
                  : '5-hour Model quota windows, Monday 00:00 weekly caps, and Monthly subscription renewals run strictly on GameClock.'}
              </span>
            </div>
            <span className="pill pill-teal mono" style={{ fontSize: 11 }}>
              {formatSimDayAndTime(quotaNowMs, state.locale)}
            </span>
          </div>

          {/* Unambiguous Aggregate Unique-Pool Quota Cards */}
          <div className="grid-2">
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={15} color="var(--teal-dark)" />
                  {d.aiCore.sessionPanelTitle}
                </h3>
                <span className={`pill ${agg.session.status === 'exhausted' ? '' : 'pill-teal'} mono`}>
                  {d.aiCore.statusLabels[agg.session.status]} • {agg.session.uniquePoolCount} pool
                </span>
              </div>

              <div style={{ height: 8, borderRadius: 99, background: 'var(--bg-soft, #e5ebe8)', overflow: 'hidden' }}>
                <div style={{ width: `${sessionPct}%`, height: '100%', background: 'var(--teal)', transition: 'width 0.25s ease' }} />
              </div>

              <div style={{ fontSize: 12, color: 'var(--ink-secondary)', display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span>
                  {d.aiCore.usedLabel}{' '}
                  <strong className="mono">
                    {formatNumber(agg.session.usedTokens, state.locale)} / {formatNumber(agg.session.limitTokens, state.locale)}
                  </strong>
                </span>
                <span>
                  {d.aiCore.remainingLabel}{' '}
                  <strong className="mono">{formatNumber(agg.session.remainingTokens, state.locale)}</strong>
                </span>
              </div>

              <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                {primarySessPool?.sessionResetAt ? (
                  (() => {
                    const sd = formatResetDiagnostics(
                      primarySessPool.sessionResetAt,
                      quotaNowMs,
                      state.locale
                    );
                    return (
                      <>
                        {d.aiCore.sessionResetAtLabel}{' '}
                        <strong className="mono">{sd.nextResetLabel}</strong>{' '}
                        •{' '}
                        <span>
                          {isVi ? 'Còn lại:' : 'Time until reset:'}{' '}
                          <strong className="mono">{sd.countdownLabel}</strong>
                        </span>
                      </>
                    );
                  })()
                ) : (
                  d.aiCore.sessionInactive
                )}
              </div>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CalendarClock size={15} color="var(--amber-dark)" />
                  {d.aiCore.weeklyPanelTitle}
                </h3>
                <span className={`pill ${agg.weekly.status === 'exhausted' ? '' : 'pill-teal'} mono`}>
                  {d.aiCore.statusLabels[agg.weekly.status]} • {agg.weekly.uniquePoolCount} pool
                </span>
              </div>

              <div style={{ height: 8, borderRadius: 99, background: 'var(--bg-soft, #e5ebe8)', overflow: 'hidden' }}>
                <div style={{ width: `${weeklyPct}%`, height: '100%', background: 'var(--amber-dark)', transition: 'width 0.25s ease' }} />
              </div>

              <div style={{ fontSize: 12, color: 'var(--ink-secondary)', display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span>
                  {d.aiCore.usedLabel}{' '}
                  <strong className="mono">
                    {formatNumber(agg.weekly.usedTokens, state.locale)} / {formatNumber(agg.weekly.limitTokens, state.locale)}
                  </strong>
                </span>
                <span>
                  {d.aiCore.remainingLabel}{' '}
                  <strong className="mono">{formatNumber(agg.weekly.remainingTokens, state.locale)}</strong>
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                  {d.aiCore.weeklyResetAtLabel}{' '}
                  <strong className="mono">
                    {primaryWeekPool
                      ? formatSimDayAndTime(primaryWeekPool.nextResetAt, state.locale)
                      : '--'}
                  </strong>
                  {primaryWeekPool && (
                    <span className="mono" style={{ marginLeft: 6 }}>
                      ({formatResetDiagnostics(primaryWeekPool.nextResetAt, quotaNowMs, state.locale).countdownLabel})
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {onChangeTimeZone && (
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5 }}>
                      <Globe size={12} color="var(--ink-secondary)" />
                      <select
                        aria-label={d.aiCore.timezoneLabel}
                        value={tz}
                        onChange={(e) => onChangeTimeZone(e.target.value)}
                        style={{
                          fontSize: 11.5,
                          padding: '2px 6px',
                          borderRadius: 6,
                          border: '1px solid var(--border-soft)',
                          background: 'white',
                        }}
                      >
                        {tzOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={
                      (state.aiPlanId === 'none' && activeSubs.length === 0) ||
                      state.money < BALANCE.quotaTopUpCost
                    }
                    onClick={onBuyExtraQuota}
                  >
                    <Plus size={13} />
                    +250k ({formatCurrency(BALANCE.quotaTopUpCost, state.locale)})
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Compact Horizontal Provider -> Single-Row Account -> Model Selector + Single Active Card */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Layers size={15} color="var(--teal-dark)" />
                  {isVi ? 'Điều phối Tài khoản & Mô hình (Dạng Ngang Gọn)' : 'Compact Horizontal Account & Model Selector'} ({ownedAccounts.length})
                </h3>
                <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 2 }}>
                  {isVi
                    ? 'Tài khoản cùng Nhà cung cấp giữ gọn trên 1 hàng ngang cuộn mượt; bấm (i) ở từng Model để xem điểm mạnh/hạn chế.'
                    : 'Multiple accounts under one Provider stay in one single scrollable row; click (i) on any compact Model chip for full details.'}
                </div>
              </div>
            </div>

            {ownedAccounts.length === 0 ? (
              <div className="inset-panel" style={{ fontSize: 12.5, background: 'var(--amber-soft)' }}>
                {isVi
                  ? 'Bạn chưa sở hữu tài khoản AI nào. Hãy chọn Nhà cung cấp & Gói bên dưới để kích hoạt tài khoản đầu tiên.'
                  : 'You do not own any AI accounts yet. Choose a Monthly Subscription or API Prepaid Credit plan below.'}
              </div>
            ) : (
              (() => {
                const effectiveProvId =
                  (accountsByProvider[selectedMgrProviderId]?.length ?? 0) > 0
                    ? selectedMgrProviderId
                    : ownedAccounts[0].providerId;
                const provAccts = accountsByProvider[effectiveProvId] ?? [];
                const acct =
                  provAccts.find((a) => a.id === selectedMgrAccountId) ?? provAccts[0];
                if (!acct) return null;

                const sub = acct.subscriptionInstanceId
                  ? state.aiCore.subscriptions?.[acct.subscriptionInstanceId]
                  : undefined;
                const planDef = sub ? SUBSCRIPTION_PLAN_REGISTRY[sub.planId] : undefined;
                const selectableModels = sub
                  ? getSelectableModelsForSubscription(state.aiCore, sub.id)
                  : [];
                const activeModelId = sub?.selectedModelId ?? selectableModels[0]?.id ?? '';
                const qStatus = getAccountQuotaStatus(state.aiCore, acct.id, quotaNowMs);
                const sess = state.aiCore.sessionPools[acct.sessionPoolId];
                const wk = state.aiCore.weeklyPools[acct.weeklyPoolId];
                const stats = getAccountIndividualUsageStats(state.aiCore, acct.id);
                const enabled = acct.routingEnabled !== false;
                const provInfo = PROVIDER_REGISTRY[acct.providerId];
                const providerPlans = getPlansForProvider(acct.providerId);
                const diagReport =
                  sub && openDiagSubId === sub.id
                    ? diagnoseSubscriptionQuota(state.aiCore, sub.id, quotaNowMs)
                    : null;
                const activeProjs = state.studioProjects.filter(
                  (p) =>
                    p.accountId === acct.id &&
                    p.state !== 'completed' &&
                    p.state !== 'cancelled' &&
                    p.state !== 'failed'
                );
                const wkTotal = qStatus?.weekly.quotaTotal ?? wk?.limitTokens ?? 0;
                const wkUsed = qStatus?.weekly.quotaUsed ?? wk?.usedTokens ?? 0;
                const wkRem = qStatus?.weekly.quotaRemaining ?? wk?.remainingTokens ?? 0;
                const isPayg =
                  planDef?.billingModel === 'pay_as_you_go_api' ||
                  acct.budget.billingModel === 'pay_as_you_go_api';
                const subStatus = sub ? sub.subscriptionStatus ?? sub.status : 'active';
                const isExpiredOrNeedsRenewal =
                  !acct.subscriptionActive ||
                  subStatus === 'expired' ||
                  subStatus === 'renewal_required';
                const statusLabel = isExpiredOrNeedsRenewal
                  ? isVi ? 'Cần gia hạn' : 'Renewal Needed'
                  : isPayg && (acct.budget.prepaidCreditBalanceUsd ?? 0) <= 0.01
                  ? isVi ? 'Hết Prepaid' : 'Out of Credits'
                  : wkRem <= 0 || (qStatus?.fiveHour.quotaRemaining ?? 0) <= 0
                  ? isVi ? 'Hết hạn mức' : 'Exhausted'
                  : activeProjs.length > 0
                  ? isVi ? `Đang chạy (${activeProjs.length})` : `Running (${activeProjs.length})`
                  : isVi ? 'Sẵn sàng' : 'Available';
                const sessDiag =
                  qStatus?.fiveHour.resetAt && qStatus.fiveHour.resetAt > quotaNowMs
                    ? formatResetDiagnostics(qStatus.fiveHour.resetAt, quotaNowMs, state.locale)
                    : null;
                const wkDiag =
                  qStatus?.weekly.resetAt && qStatus.weekly.resetAt > quotaNowMs
                    ? formatResetDiagnostics(qStatus.weekly.resetAt, quotaNowMs, state.locale)
                    : null;
                const monthlyPrice =
                  sub?.monthlyPrice ?? planDef?.monthlyPrice ?? acct.monthlyRecurringCost ?? 0;
                const nextBillingAt = sub?.nextBillingAt ?? sub?.nextRenewalAtMs ?? null;
                const autoRenew = sub?.autoRenewEnabled ?? true;

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <CompactAiSelectionBar
                      aiCore={state.aiCore}
                      locale={state.locale}
                      quotaNowMs={quotaNowMs}
                      selectedProviderId={effectiveProvId}
                      onSelectProvider={(pid) => {
                        setSelectedMgrProviderId(pid);
                        const firstForProv = (accountsByProvider[pid] ?? [])[0];
                        if (firstForProv) setSelectedMgrAccountId(firstForProv.id);
                      }}
                      selectedAccountId={acct.id}
                      onSelectAccount={(aid) => setSelectedMgrAccountId(aid)}
                      selectedModelId={activeModelId}
                      onSelectModel={(mid) =>
                        sub && onSelectSubscriptionModel?.(sub.id, mid)
                      }
                    />

                    {/* Single Focused Detail & Controls Panel for Selected Account */}
                    <div
                      className="inset-panel"
                      style={{
                        padding: 11,
                        border: '1px solid var(--border-soft)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <ProviderEmblem providerId={acct.providerId} size={26} title={provInfo?.name} />
                          <div>
                            {renamingId === acct.id ? (
                              <div style={{ display: 'flex', gap: 4 }}>
                                <input
                                  type="text"
                                  value={renameDraft}
                                  onChange={(e) => setRenameDraft(e.target.value)}
                                  style={{ fontSize: 12, padding: '2px 6px', borderRadius: 6, border: '1px solid var(--border-soft)' }}
                                />
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => {
                                    onRenameAccount?.(acct.id, renameDraft);
                                    setRenamingId(null);
                                  }}
                                >
                                  OK
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <strong style={{ fontSize: 13.5 }}>{acct.displayName}</strong>
                                {onRenameAccount && (
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    style={{ padding: '1px 6px', fontSize: 10.5 }}
                                    onClick={() => {
                                      setRenamingId(acct.id);
                                      setRenameDraft(acct.displayName);
                                    }}
                                  >
                                    {isVi ? 'Đổi tên' : 'Rename'}
                                  </button>
                                )}
                              </div>
                            )}
                            <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                              {planDef?.name ?? sub?.planId ?? acct.planKey} •{' '}
                              {isPayg ? (isVi ? 'API Trả theo lượt (Prepaid)' : 'API Pay-as-you-go (Prepaid)') : isVi ? 'Thuê bao Tháng' : 'Monthly Subscription'}
                            </div>
                          </div>
                        </div>

                        <span className={`pill ${acct.subscriptionActive && enabled ? 'pill-teal' : 'pill-amber'}`} style={{ fontSize: 11 }}>
                          {statusLabel}
                        </span>
                      </div>

                      <div className="grid-2" style={{ gap: 8 }}>
                        <QuotaReservoir
                          locale={state.locale}
                          label={isVi ? 'Hạn mức Model (5g)' : 'Model Quota (5h)'}
                          usedTokens={qStatus?.fiveHour.quotaUsed ?? sess?.usedTokens ?? 0}
                          remainingTokens={qStatus?.fiveHour.quotaRemaining ?? sess?.remainingTokens ?? 0}
                          totalTokens={qStatus?.fiveHour.quotaTotal ?? sess?.limitTokens ?? 0}
                          resetLabel={
                            sessDiag ? `${sessDiag.clockOnlyLabel} (${sessDiag.countdownLabel})` : isVi ? 'Chưa kích hoạt' : 'Inactive'
                          }
                          windowKind="five_hour"
                          compact
                        />
                        <QuotaReservoir
                          locale={state.locale}
                          label={isVi ? 'Hạn mức Tuần / Trần lưu lượng' : 'Weekly Pool / Throughput Cap'}
                          usedTokens={wkUsed}
                          remainingTokens={wkRem}
                          totalTokens={wkTotal}
                          resetLabel={wkDiag ? `${wkDiag.nextResetLabel.split(',')[0]} (${wkDiag.countdownLabel})` : '--'}
                          windowKind="weekly"
                          compact
                        />
                      </div>

                      {/* Usage-Based API Prepaid Controls OR Monthly Subscription Controls */}
                      {isPayg ? (
                        <div
                          className="card"
                          style={{
                            padding: '9px 11px',
                            background: '#fffbeb',
                            borderColor: '#fde68a',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 7,
                            fontSize: 11.5,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                            <div>
                              <strong>{isVi ? 'Số dư API Prepaid Credit:' : 'API Prepaid Credit Balance:'}</strong>{' '}
                              <span className="mono" style={{ fontSize: 13.5, fontWeight: 800, color: '#0f766e' }}>
                                {formatCurrency(acct.budget.prepaidCreditBalanceUsd ?? 0, state.locale)}
                              </span>{' '}
                              • {isVi ? 'Đã chi tháng này:' : 'Spent this month:'}{' '}
                              <span className="mono">
                                {formatCurrency(acct.budget.spentThisPeriodUsd, state.locale)}
                                {acct.budget.monthlyBudgetUsd !== null ? ` / ${formatCurrency(acct.budget.monthlyBudgetUsd, state.locale)}` : ''}
                              </span>
                            </div>
                            {onTopUpApiCredits && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={state.money < 100}
                                onClick={() => onTopUpApiCredits(acct.id, 100)}
                              >
                                <Plus size={12} />
                                {isVi ? 'Nạp +$100 Credit' : 'Top Up +$100'}
                              </button>
                            )}
                          </div>
                          {onUpdateApiBillingSettings && (
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                              <span style={{ color: 'var(--ink-secondary)' }}>
                                {isVi ? 'Giới hạn chi tháng (Spending Cap):' : 'Monthly Cap:'}
                              </span>
                              {[200, 350, 500].map((cap) => (
                                <button
                                  key={cap}
                                  type="button"
                                  className={`btn btn-sm ${
                                    acct.budget.monthlyBudgetUsd === cap ? 'btn-secondary' : 'btn-outline'
                                  }`}
                                  style={{ padding: '2px 7px', fontSize: 10.5 }}
                                  onClick={() => onUpdateApiBillingSettings(acct.id, { monthlyBudgetUsd: cap })}
                                >
                                  ${cap}/mo
                                </button>
                              ))}
                              <button
                                type="button"
                                className={`btn btn-sm ${acct.budget.autoRechargeEnabled ? 'btn-secondary' : 'btn-outline'}`}
                                style={{ padding: '2px 8px', fontSize: 10.5 }}
                                onClick={() =>
                                  onUpdateApiBillingSettings(acct.id, {
                                    autoRechargeEnabled: !acct.budget.autoRechargeEnabled,
                                  })
                                }
                              >
                                {acct.budget.autoRechargeEnabled
                                  ? isVi ? 'Tự nạp <$25: BẬT (+$100)' : 'Auto-Recharge <$25: ON'
                                  : isVi ? 'Tự nạp <$25: TẮT' : 'Auto-Recharge: OFF'}
                              </button>
                            </div>
                          )}
                        </div>
                      ) : sub ? (
                        <div
                          className="card"
                          style={{
                            padding: '6px 10px',
                            fontSize: 11.5,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 6,
                            flexWrap: 'wrap',
                            background: isExpiredOrNeedsRenewal ? '#fdecec' : '#fff',
                          }}
                        >
                          <div>
                            <strong>{formatCurrency(monthlyPrice, state.locale)}/{isVi ? 'tháng' : 'mo'}</strong> •{' '}
                            {nextBillingAt ? (
                              <span>
                                {isVi ? 'Gia hạn:' : 'Next billing:'}{' '}
                                <span className="mono">{formatSimDayAndTime(nextBillingAt, state.locale)}</span>
                              </span>
                            ) : '--'}
                          </div>
                          {onToggleSubscriptionAutoRenew && (
                            <button
                              type="button"
                              className={`btn btn-sm ${autoRenew ? 'btn-secondary' : 'btn-outline'}`}
                              style={{ padding: '2px 8px', fontSize: 10.5 }}
                              onClick={() => onToggleSubscriptionAutoRenew(sub.id)}
                            >
                              {autoRenew
                                ? isVi ? 'Tự gia hạn: BẬT' : 'Auto-Renew: ON'
                                : isVi ? 'Tự gia hạn: TẮT' : 'Auto-Renew: OFF'}
                            </button>
                          )}
                        </div>
                      ) : null}

                      <div style={{ fontSize: 11, color: 'var(--ink-secondary)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                        <span>
                          {isVi ? 'Đã dùng:' : 'Usage:'}{' '}
                          <strong className="mono">
                            {stats.completedRequests} req ({formatCompactTokens(stats.tokens, state.locale)}, {formatUsdCost(stats.costUsd, state.locale)})
                          </strong>
                        </span>
                        <span>
                          Concurrency: <strong className="mono">{acct.activeConcurrency}/{acct.maxConcurrency}</strong>
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {sub && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setOpenDiagSubId((cur) => (cur === sub.id ? null : sub.id))}
                          >
                            {openDiagSubId === sub.id
                              ? isVi ? 'Ẩn Chẩn đoán' : 'Hide Diagnostics'
                              : isVi ? 'Chẩn đoán Quota' : 'Quota Diagnostic'}
                          </button>
                        )}
                        {sub && !isPayg && onRenewSubscription && providerPlans.length > 0 && (
                          <button
                            type="button"
                            className={`btn btn-sm ${isExpiredOrNeedsRenewal ? 'btn-primary' : 'btn-outline'}`}
                            disabled={!planDef || state.money < monthlyPrice}
                            onClick={() => onRenewSubscription(sub.id, sub.planId)}
                          >
                            {isExpiredOrNeedsRenewal
                              ? isVi ? 'Gia hạn lại Tháng' : 'Renew Monthly'
                              : isVi ? 'Gia hạn +1 Tháng' : 'Extend Monthly'}{' '}
                            ({formatCurrency(monthlyPrice, state.locale)})
                          </button>
                        )}
                        {onToggleAccountRouting && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => onToggleAccountRouting(acct.id, !enabled)}
                          >
                            {enabled ? (isVi ? 'Tắt' : 'Disable') : isVi ? 'Bật' : 'Enable'}
                          </button>
                        )}
                        {onChangeAccountPriority && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              onChangeAccountPriority(
                                acct.id,
                                (acct.priority ?? 1) <= 1 ? 3 : (acct.priority ?? 1) - 1
                              )
                            }
                          >
                            Priority #{acct.priority ?? 1}
                          </button>
                        )}
                        {onRemoveAiAccount && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => onRemoveAiAccount(acct.id)}
                            title={isVi ? 'Gỡ tài khoản' : 'Remove account'}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>

                      {diagReport && (
                        <div className="card" style={{ padding: 8, fontSize: 11, background: '#f3fbfc' }}>
                          <div>
                            <strong>Account:</strong> <span className="mono">{acct.id}</span> •{' '}
                            <strong>Reasons:</strong> <span className="mono">{diagReport.reasons.join(', ')}</span>
                          </div>
                          {sessDiag && (
                            <div className="mono">
                              5h Reset: {sessDiag.nextResetLabel} ({sessDiag.countdownLabel})
                            </div>
                          )}
                          {wkDiag && (
                            <div className="mono">
                              Weekly Reset: {wkDiag.nextResetLabel} ({wkDiag.countdownLabel})
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()
            )}
          </div>

          {/* Provider Store: Clearly Separates Monthly Subscriptions vs API Prepaid Credits */}
          {onBuyProviderSubscription && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                    {isVi
                      ? 'Cửa hàng Nhà cung cấp — Gói Thuê bao Tháng & API Trả theo lượt'
                      : 'Provider Store — Monthly Subscriptions & API Prepaid Credits'}
                  </h3>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                    {isVi
                      ? 'Thuê bao tháng cấp quota cố định theo gói; API Pay-as-you-go nạp Prepaid Credit và trả phí từng token thật theo đơn giá Model.'
                      : 'Subscriptions bill a fixed monthly rate for 5h/weekly quotas; API Pay-as-you-go deducts per-model token costs from your Prepaid Credits.'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4, overflowX: 'auto', flexWrap: 'nowrap', maxWidth: '100%' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${providerFilter === 'all' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ flex: '0 0 auto' }}
                    onClick={() => setProviderFilter('all')}
                  >
                    {isVi ? 'Tất cả' : 'All'} ({SUBSCRIPTION_PLAN_LIST.length})
                  </button>
                  {PROVIDER_LIST.filter((p) =>
                    SUBSCRIPTION_PLAN_LIST.some((pl) => pl.providerId === p.id)
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`btn btn-sm ${providerFilter === p.id ? 'btn-primary' : 'btn-outline'}`}
                      style={{ flex: '0 0 auto', whiteSpace: 'nowrap' }}
                      onClick={() => setProviderFilter(p.id)}
                    >
                      {p.name} ({accountsByProvider[p.id]?.length ?? 0})
                    </button>
                  ))}
                </div>
              </div>

              {/* Section 1: Fixed Monthly Subscriptions */}
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--teal-dark)', marginBottom: 6 }}>
                  {isVi ? '1. Gói Thuê bao Tháng Cố định (Fixed Monthly Subscriptions)' : '1. Fixed Monthly Subscriptions'}
                </div>
                <div className="grid-3">
                  {SUBSCRIPTION_PLAN_LIST.filter(
                    (pl) =>
                      pl.billingModel !== 'pay_as_you_go_api' &&
                      (providerFilter === 'all' || pl.providerId === providerFilter)
                  ).map((pl) => {
                    const prov = PROVIDER_REGISTRY[pl.providerId];
                    const econ = evaluateProviderPlanEconomics(pl);
                    const canAfford = state.money >= pl.monthlyPrice;
                    return (
                      <div
                        key={pl.id}
                        className="inset-panel"
                        style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <ProviderEmblem providerId={pl.providerId} size={20} title={prov?.name} />
                              <span className="pill" style={{ fontSize: 10 }}>
                                {prov?.name ?? pl.providerId}
                              </span>
                            </span>
                            <span className="pill pill-teal mono" style={{ fontSize: 10 }}>
                              {formatCurrency(pl.monthlyPrice, state.locale)}/{isVi ? 'th' : 'mo'}
                            </span>
                          </div>
                          <strong style={{ fontSize: 12.5, display: 'block', marginTop: 4 }}>{pl.name}</strong>
                          <div style={{ fontSize: 11, color: 'var(--teal-dark)', fontWeight: 700, marginTop: 2 }}>
                            {formatCompactTokens(pl.fiveHourTokenAllowance, state.locale)}/5h •{' '}
                            {formatCompactTokens(econ.effectiveWeeklyQuota, state.locale)}/{isVi ? 'tuần' : 'wk'} •{' '}
                            Conc {pl.concurrencyLimit}
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                            ~${econ.costPerMillionUsableTokensUsd}/1M usable • {pl.includedModelIds.length} models
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={!canAfford}
                          onClick={() => onBuyProviderSubscription(pl.id)}
                        >
                          <Plus size={12} />
                          {isVi ? 'Đăng ký Tháng' : 'Subscribe'} ({formatCurrency(pl.monthlyPrice, state.locale)}/{isVi ? 'th' : 'mo'})
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Usage-Based API Pay-As-You-Go (Prepaid Credits) */}
              {SUBSCRIPTION_PLAN_LIST.some(
                (pl) =>
                  pl.billingModel === 'pay_as_you_go_api' &&
                  (providerFilter === 'all' || pl.providerId === providerFilter)
              ) && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#b45309', marginBottom: 6 }}>
                    {isVi
                      ? '2. API Pay-as-you-go — Ví Prepaid Credit (Trả phí theo từng 1M Token thật, tách biệt Thuê bao)'
                      : '2. Usage-Based API Pay-As-You-Go (Prepaid Credit Balance + Real $/1M Token Billing)'}
                  </div>
                  <div className="grid-3">
                    {SUBSCRIPTION_PLAN_LIST.filter(
                      (pl) =>
                        pl.billingModel === 'pay_as_you_go_api' &&
                        (providerFilter === 'all' || pl.providerId === providerFilter)
                    ).map((pl) => {
                      const prov = PROVIDER_REGISTRY[pl.providerId];
                      const econ = evaluateProviderPlanEconomics(pl);
                      const deposit = pl.initialPrepaidCreditUsd ?? pl.purchaseCost;
                      const canAfford = state.money >= deposit;
                      return (
                        <div
                          key={pl.id}
                          className="inset-panel"
                          style={{
                            background: '#fffbeb',
                            borderColor: '#fde68a',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                <ProviderEmblem providerId={pl.providerId} size={20} title={prov?.name} />
                                <span className="pill" style={{ fontSize: 10 }}>
                                  {prov?.name ?? pl.providerId} API
                                </span>
                              </span>
                              <span className="pill pill-amber mono" style={{ fontSize: 10 }}>
                                $0/{isVi ? 'th' : 'mo'} + Prepaid
                              </span>
                            </div>
                            <strong style={{ fontSize: 12.5, display: 'block', marginTop: 4 }}>{pl.name}</strong>
                            <div style={{ fontSize: 11, color: '#b45309', fontWeight: 700, marginTop: 2 }}>
                              {isVi ? 'Nạp sẵn:' : 'Deposit:'} {formatCurrency(deposit, state.locale)} • Cap{' '}
                              {formatCurrency(econ.defaultMonthlySpendingCapUsd ?? 350, state.locale)}/mo
                            </div>
                            <div style={{ fontSize: 10.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                              ~${econ.blendedModelRatePerMillionUsd}/1M blended model fee • Conc {pl.concurrencyLimit}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ background: '#d97706', borderColor: '#d97706' }}
                            disabled={!canAfford}
                            onClick={() => onBuyProviderSubscription(pl.id)}
                          >
                            <Plus size={12} />
                            {isVi ? 'Mở Ví API' : 'Open API Account'} ({formatCurrency(deposit, state.locale)} Credit)
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Immutable AI Usage & Cost Ledger */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
                <ReceiptText size={16} color="var(--teal-dark)" />
                {d.aiCore.ledgerTitle}
              </h3>
              {ledgerAgg.requestCount > 0 && (
                <span className="pill mono" style={{ fontSize: 11.5 }}>
                  {interpolate(d.aiCore.ledgerSummary, {
                    reqs: ledgerAgg.completedCount,
                    inTok: formatCompactTokens(ledgerAgg.inputTokens, state.locale),
                    cachedTok: formatCompactTokens(ledgerAgg.cachedInputTokens, state.locale),
                    outTok: formatCompactTokens(ledgerAgg.outputTokens, state.locale),
                    totTok: formatCompactTokens(ledgerAgg.totalTokens, state.locale),
                    cost: formatUsdCost(ledgerAgg.totalCostUsd, state.locale),
                  })}
                </span>
              )}
            </div>

            {recentLedger.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                {d.aiCore.ledgerEmpty}
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-soft)', color: 'var(--ink-secondary)' }}>
                      <th style={{ padding: '6px 6px' }}>{d.aiCore.colTime}</th>
                      <th style={{ padding: '6px 6px' }}>{isVi ? 'Tài khoản' : 'Account'}</th>
                      <th style={{ padding: '6px 6px' }}>{d.aiCore.colType}</th>
                      <th style={{ padding: '6px 6px' }}>{d.aiCore.colModel}</th>
                      <th style={{ padding: '6px 6px' }}>{d.aiCore.colTokens}</th>
                      <th style={{ padding: '6px 6px' }}>{d.aiCore.colCost}</th>
                      <th style={{ padding: '6px 6px' }}>{d.aiCore.colMethod}</th>
                      <th style={{ padding: '6px 6px' }}>{d.aiCore.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentLedger.map((rec) => {
                      const rejectionMap = d.aiCore.rejections as Record<string, string>;
                      const failHint = rec.failureReason
                        ? rejectionMap[rec.failureReason] ?? rec.failureReason
                        : undefined;
                      return (
                        <tr key={rec.requestId} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                          <td className="mono" style={{ padding: '6px 6px', whiteSpace: 'nowrap' }}>
                            {formatResetDateTime(rec.timestamp, tz, state.locale)}
                          </td>
                          <td className="mono" style={{ padding: '6px 6px', fontSize: 11 }}>
                            {rec.accountId}
                          </td>
                          <td style={{ padding: '6px 6px' }}>{rec.requestType}</td>
                          <td className="mono" style={{ padding: '6px 6px' }}>{rec.modelId}</td>
                          <td className="mono" style={{ padding: '6px 6px', whiteSpace: 'nowrap' }}>
                            {formatNumber(rec.usage.inputTokens, state.locale)} /{' '}
                            {formatNumber(rec.usage.cachedInputTokens, state.locale)} /{' '}
                            {formatNumber(rec.usage.outputTokens, state.locale)} ={' '}
                            <strong>{formatNumber(rec.usage.totalTokens, state.locale)}</strong>
                          </td>
                          <td className="mono" style={{ padding: '6px 6px', whiteSpace: 'nowrap' }}>
                            {formatUsdCost(rec.cost, state.locale)}
                          </td>
                          <td style={{ padding: '6px 6px' }}>
                            <span className="pill" style={{ fontSize: 11 }}>
                              {d.aiCore.methods[rec.measurementMethod]}
                            </span>
                          </td>
                          <td style={{ padding: '6px 6px' }}>
                            <span
                              className={`pill ${rec.status === 'completed' ? 'pill-teal' : ''}`}
                              style={{ fontSize: 11 }}
                              title={failHint}
                            >
                              {d.aiCore.statuses[rec.status]}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: MULTI-ACCOUNT AI ROUTER & DECISION LOG                         */}
      {/* ===================================================================== */}
      {activeTab === 'router' && (
        <>
          <RouterNetworkDiagram aiCore={state.aiCore} clockMs={quotaNowMs} locale={state.locale} />
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Network size={15} color="var(--teal-dark)" />
                {isVi ? 'Tự động hóa AI Router (Nâng cấp giai đoạn sau)' : 'AI Router Automation (Later Upgrade)'}
              </h3>
              <span className="pill pill-teal mono">
                {agg.activeAccountCount} {isVi ? 'TK khả dụng' : 'active'} • {isVi ? 'Còn' : 'Rem'}{' '}
                {formatCompactTokens(agg.weekly.remainingTokens, state.locale)}
              </span>
            </div>

            {!routerState?.unlocked ? (
              <div className="inset-panel" style={{ background: 'var(--amber-soft)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ fontSize: 12.5, maxWidth: 580 }}>
                  <strong>{isVi ? 'Chế độ Thủ công đang hoạt động (Router chưa mở khóa):' : 'Manual Multi-Account Mode Active (Router Locked):'}</strong>{' '}
                  {isVi
                    ? 'Bạn ĐÃ có thể sở hữu nhiều tài khoản cùng/khác Nhà cung cấp và tự chuyển đổi thủ công khi hết quota. Mở khóa AI Router để tự động fallback, ưu tiên cùng Nhà cung cấp và chia tải giữa các tài khoản.'
                    : 'You already own and manually switch multiple accounts across Providers without Router. Unlock AI Router to automate fallback ordering, quota balancing, and auto-resumption.'}
                </div>
                {onUnlockRouter && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={state.money < ROUTER_UNLOCK_COST}
                    onClick={onUnlockRouter}
                  >
                    {isVi
                      ? `Mở khóa AI Router (${formatCurrency(ROUTER_UNLOCK_COST, state.locale)})`
                      : `Unlock AI Router (${formatCurrency(ROUTER_UNLOCK_COST, state.locale)})`}
                  </button>
                )}
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                    {routerState.enabled
                      ? isVi
                        ? 'Router ĐANG BẬT — tự động fallback sang tài khoản khả dụng theo chính sách.'
                        : 'Router ENABLED — automatically routes and falls back using configured policy.'
                      : isVi
                      ? 'Router đang tắt — các dự án dùng Chế độ Thủ công (dừng khi hết quota để bạn tự đổi).'
                      : 'Router disabled — projects pause cleanly when their account runs out for manual switching.'}
                  </div>
                  {onToggleRouterEnabled && (
                    <button
                      type="button"
                      className={`btn btn-sm ${routerState.enabled ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() => onToggleRouterEnabled(!routerState.enabled)}
                    >
                      {routerState.enabled
                        ? isVi
                          ? 'Chuyển sang Thủ công'
                          : 'Switch to Manual'
                        : isVi
                        ? 'Bật Tự động Router'
                        : 'Enable Auto Router'}
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {ROUTING_STRATEGIES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`btn btn-sm ${routerState?.strategy === s.id ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => onChangeRouterStrategy?.(s.id)}
                    >
                      {isVi ? s.labelVi : s.labelEn}
                    </button>
                  ))}
                </div>

                {onChangeFallbackOrder && ownedAccounts.length > 0 && (
                  <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <strong style={{ fontSize: 12 }}>
                      {isVi ? 'Thứ tự Dự phòng (Fallback Order):' : 'Account Fallback Order:'}
                    </strong>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(() => {
                        const curOrder =
                          routerState.fallbackOrder && routerState.fallbackOrder.length > 0
                            ? [
                                ...routerState.fallbackOrder.filter((id) =>
                                  ownedAccounts.some((a) => a.id === id)
                                ),
                                ...ownedAccounts
                                  .map((a) => a.id)
                                  .filter((id) => !routerState.fallbackOrder!.includes(id)),
                              ]
                            : ownedAccounts.map((a) => a.id);
                        return curOrder.map((acctId, idx) => {
                          const acct = state.aiCore.accounts[acctId];
                          if (!acct) return null;
                          return (
                            <span key={acctId} className="pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}>
                              <span>#{idx + 1} {acct.displayName}</span>
                              {idx > 0 && (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  style={{ padding: '0 4px', fontSize: 10 }}
                                  onClick={() => {
                                    const next = [...curOrder];
                                    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                    onChangeFallbackOrder(next);
                                  }}
                                >
                                  ←
                                </button>
                              )}
                            </span>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}
              </>
            )}

            {routerState?.unlocked && routerState?.strategy === 'manual' && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <label style={{ fontSize: 12 }}>
                  {isVi ? 'Tài khoản chọn sẵn:' : 'Manual Account:'}{' '}
                  <select
                    value={routerState.manualAccountId ?? ownedAccounts[0]?.id ?? ''}
                    onChange={(e) =>
                      onChangeRouterStrategy?.('manual', { manualAccountId: e.target.value })
                    }
                    style={{ marginLeft: 4, padding: '3px 6px', borderRadius: 6 }}
                  >
                    {ownedAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.displayName}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {Object.entries(routerState?.aliases ?? DEFAULT_MODEL_ALIASES).map(([alias, targets]) => (
                <span key={alias} className="pill mono" style={{ fontSize: 11 }} title={targets.join(' -> ')}>
                  {alias} ({targets.length})
                </span>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Activity size={15} color="var(--amber-dark)" />
              {isVi ? 'Nhật ký Quyết định Định tuyến & Fallback' : 'Routing Decision & Fallback Log'}
            </h3>
            {!routerState || routerState.history.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                {isVi
                  ? 'Chưa có lượt định tuyến nào. Khi AI chạy nghiên cứu, lập trình hoặc Sub-Agent, từng quyết định chọn tài khoản & fallback sẽ hiển thị tại đây.'
                  : 'No routing decisions yet. Any AI task or Sub-Agent run logs account selection and fallback reasons here.'}
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-soft)', color: 'var(--ink-secondary)' }}>
                      <th style={{ padding: '6px' }}>{d.aiCore.colTime}</th>
                      <th style={{ padding: '6px' }}>{isVi ? 'Chiến lược' : 'Strategy'}</th>
                      <th style={{ padding: '6px' }}>{isVi ? 'Yêu cầu / Alias' : 'Requested'}</th>
                      <th style={{ padding: '6px' }}>{isVi ? 'Tài khoản → Mô hình' : 'Selected Account → Model'}</th>
                      <th style={{ padding: '6px' }}>Fallback</th>
                      <th style={{ padding: '6px' }}>{isVi ? 'Lý do' : 'Explanation'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {routerState.history.slice(0, 15).map((dec) => (
                      <tr key={dec.decisionId} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                        <td className="mono" style={{ padding: '6px', whiteSpace: 'nowrap' }}>
                          {formatResetDateTime(dec.timestamp, tz, state.locale)}
                        </td>
                        <td className="mono" style={{ padding: '6px' }}>{dec.strategyUsed}</td>
                        <td className="mono" style={{ padding: '6px' }}>{dec.requestedModelOrAlias}</td>
                        <td className="mono" style={{ padding: '6px' }}>
                          {dec.selectedAccountId ?? '--'} → {dec.selectedModelId ?? '--'}
                        </td>
                        <td style={{ padding: '6px' }}>
                          {dec.fallbackTriggered ? (
                            <span className="pill" style={{ background: '#fff3cd', color: '#856404', fontSize: 11 }}>
                              Fallback ({dec.fallbackFromAccountId})
                            </span>
                          ) : (
                            <span className="pill pill-teal" style={{ fontSize: 11 }}>Direct</span>
                          )}
                        </td>
                        <td style={{ padding: '6px', fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                          {dec.explanation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: BROAD AI MODEL CATALOG (70+ MODELS, 14 DEVELOPERS)             */}
      {/* ===================================================================== */}
      {activeTab === 'catalog' && (
        <>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Database size={15} color="var(--teal-dark)" />
                {isVi ? 'Danh mục Mô hình AI Đa Nhà phát triển' : 'Data-Driven AI Model Catalog'}
              </h3>
              <span className="pill pill-teal mono">
                {filteredModels.length} / {allModelsCount} {isVi ? 'mô hình' : 'models'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, border: '1px solid var(--border-soft)', borderRadius: 8, padding: '4px 8px', background: 'white' }}>
                <Search size={13} color="var(--ink-secondary)" />
                <input
                  type="text"
                  placeholder={isVi ? 'Tìm model, family, developer...' : 'Search model, family, dev...'}
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  style={{ border: 'none', outline: 'none', fontSize: 12, width: 185 }}
                />
              </label>

              <select
                aria-label="Developer filter"
                value={devFilter}
                onChange={(e) => setDevFilter(e.target.value)}
                style={{ fontSize: 12, padding: '5px 8px', borderRadius: 8, border: '1px solid var(--border-soft)', background: 'white' }}
              >
                <option value="all">{isVi ? 'Tất cả Nhà phát triển (14+)' : 'All Developers (14+)'}</option>
                {Object.values(MODEL_DEVELOPERS).map((dev) => (
                  <option key={dev.id} value={dev.id}>
                    {dev.name} ({dev.country})
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort by task suitability"
                value={taskSort}
                onChange={(e) => setTaskSort(e.target.value as TaskCategory | 'none')}
                style={{ fontSize: 12, padding: '5px 8px', borderRadius: 8, border: '1px solid var(--border-soft)', background: 'white' }}
              >
                <option value="none">{isVi ? 'Sắp xếp A–Z' : 'Sort A–Z'}</option>
                <option value="coding">{isVi ? 'Xếp theo Lập trình (Coding)' : 'Rank: Coding'}</option>
                <option value="reasoning">{isVi ? 'Xếp theo Suy luận (Reasoning)' : 'Rank: Reasoning'}</option>
                <option value="research">{isVi ? 'Xếp theo Nghiên cứu (Research)' : 'Rank: Research'}</option>
                <option value="writing">{isVi ? 'Xếp theo Viết lách (Writing)' : 'Rank: Writing'}</option>
                <option value="fast_utility">{isVi ? 'Xếp theo Tốc độ (Speed)' : 'Rank: Speed'}</option>
              </select>

              <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <input
                  type="checkbox"
                  checked={onlyAvailableModels}
                  onChange={(e) => setOnlyAvailableModels(e.target.checked)}
                />
                {isVi ? 'Chỉ hiện khả dụng' : 'Available only'}
              </label>
              <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <input
                  type="checkbox"
                  checked={onlyVisionModels}
                  onChange={(e) => setOnlyVisionModels(e.target.checked)}
                />
                Vision
              </label>
            </div>

            {/* Side-by-side Model Comparison Strip */}
            {comparedModels.length > 0 && (
              <div className="inset-panel" style={{ overflowX: 'auto' }}>
                <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 4 }}>
                  {isVi ? 'So sánh trực tiếp (nhấn chọn tối đa 3 mô hình bên dưới):' : 'Side-by-Side Model Comparison:'}
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-soft)', color: 'var(--ink-secondary)' }}>
                      <th style={{ padding: '4px 6px' }}>Model</th>
                      <th style={{ padding: '4px 6px' }}>Dev / Platform</th>
                      <th style={{ padding: '4px 6px' }}>Context / Out</th>
                      <th style={{ padding: '4px 6px' }}>USD / 1M (In / Cache / Out)</th>
                      <th style={{ padding: '4px 6px' }}>Code / Rsn / Spd</th>
                      <th style={{ padding: '4px 6px' }}>Modalities</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparedModels.map((m) => (
                      <tr key={m.id} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                        <td style={{ padding: '4px 6px' }}><strong>{m.officialName}</strong></td>
                        <td className="mono" style={{ padding: '4px 6px' }}>{m.developerId ?? m.originId} / {m.servingPlatformId}</td>
                        <td className="mono" style={{ padding: '4px 6px' }}>{formatCompactTokens(m.contextWindow, state.locale)} / {formatCompactTokens(m.maxOutputTokens, state.locale)}</td>
                        <td className="mono" style={{ padding: '4px 6px' }}>
                          {m.pricing.pricingStatus === 'unknown'
                            ? 'Unknown'
                            : `$${m.pricing.standardInputPerMillion} / $${m.pricing.cachedInputPerMillion ?? '-'} / $${m.pricing.outputPerMillion}`}
                        </td>
                        <td className="mono" style={{ padding: '4px 6px' }}>
                          {m.capabilities?.coding ?? '-'} / {m.capabilities?.reasoning ?? '-'} / {m.capabilities?.speed ?? '-'}
                        </td>
                        <td style={{ padding: '4px 6px' }}>
                          {m.capabilities?.vision ? 'Vision ' : ''}{m.capabilities?.audio ? 'Audio ' : ''}{m.capabilities?.toolCalling ? 'Tools' : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="grid-2" style={{ maxHeight: 440, overflowY: 'auto' }}>
              {filteredModels.map((m) => {
                const isSelectedCompare = compareIds.includes(m.id);
                return (
                  <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <ModelSpecCard
                      model={m}
                      locale={state.locale}
                      selected={isSelectedCompare}
                      onSelect={() => toggleCompareModel(m.id)}
                      compact
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: MULTI-AGENT CLIENT CONTRACTS, SUB-AGENT HIERARCHY & TOOLS      */}
      {/* ===================================================================== */}
      {activeTab === 'factory' && (
        <>
          {onLaunchContract && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Bot size={15} color="var(--teal-dark)" />
                  {isVi ? 'Hợp đồng Doanh nghiệp AI Factory (Multi-Agent & Sub-Agent)' : 'AI Factory Contracts (Multi-Agent & Sub-Agents)'}
                </h3>
                {onFastForward && activeRun?.status === 'running' && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onFastForward(60)}
                  >
                    {isVi ? 'Tua nhanh +1g thực thi' : 'Fast-forward +1h'}
                  </button>
                )}
              </div>

              <div className="grid-2">
                {CLIENT_CONTRACTS.map((c) => (
                  <div key={c.id} className="inset-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <strong style={{ fontSize: 13 }}>{c.title}</strong>
                        <span className="pill pill-teal mono">+{formatCurrency(c.rewardMoney, state.locale)}</span>
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                        {c.clientName} • Max depth {c.maxNestingDepth}, max {c.maxSubAgents} sub-agents
                      </div>
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--ink-secondary)' }}>
                        {c.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={agg.activeAccountCount === 0}
                      onClick={() => onLaunchContract(c.id)}
                    >
                      <GitBranch size={12} />
                      {agg.activeAccountCount === 0
                        ? isVi
                          ? 'Cần ít nhất 1 Tài khoản AI hoạt động'
                          : 'Need at least 1 Active AI Account'
                        : isVi
                        ? 'Khởi chạy Dây chuyền Agent'
                        : 'Launch Agent Delegation Run'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active / Recent Sub-Agent Hierarchy Tree */}
          {activeRun && (() => {
            const metrics = getDelegationRunMetrics(activeRun, state.aiCore);
            return (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={15} color="var(--teal-dark)" />
                    {isVi ? 'Cây Ủy quyền Sub-Agent:' : 'Sub-Agent Delegation Tree:'} {activeRun.title}
                  </h3>
                  <span className={`pill ${activeRun.status === 'completed' ? 'pill-teal' : ''} mono`}>
                    {activeRun.status.toUpperCase()} • {formatCompactTokens(metrics.totalTokens, state.locale)} tok • {formatUsdCost(metrics.totalCostUsd, state.locale)}
                  </span>
                </div>

                {activeRun.finalReportSummary && (
                  <div className="inset-panel" style={{ fontSize: 12, color: 'var(--teal-dark)', fontWeight: 700 }}>
                    {activeRun.finalReportSummary}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activeRun.nodeOrder.map((nId) => {
                    const node = activeRun.nodes[nId];
                    if (!node) return null;
                    return (
                      <div
                        key={node.id}
                        className="inset-panel"
                        style={{
                          marginLeft: node.depth * 18,
                          borderLeft: `3px solid ${
                            node.status === 'completed'
                              ? 'var(--teal)'
                              : node.status === 'running'
                              ? 'var(--amber-dark)'
                              : 'var(--border-soft)'
                          }`,
                          fontSize: 12,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <AgentRoleAvatar
                              role={node.role}
                              size={26}
                              status={
                                node.status === 'running'
                                  ? 'working'
                                  : node.status === 'completed'
                                  ? 'idle'
                                  : 'waiting'
                              }
                            />
                            <strong>{node.name}</strong>
                            <span className="pill mono" style={{ fontSize: 10.5 }}>
                              d={node.depth} • {node.executionMode}
                            </span>
                          </div>
                          <span className={`pill ${node.status === 'completed' ? 'pill-teal' : ''} mono`} style={{ fontSize: 10.5 }}>
                            {node.status}
                            {node.selectedAccountId ? ` • ${node.selectedAccountId}/${node.selectedModelId}` : ''}
                            {node.tokensUsed > 0 ? ` • ${formatNumber(node.tokensUsed, state.locale)} tok` : ''}
                          </span>
                        </div>
                        <div style={{ color: 'var(--ink-secondary)', marginTop: 2 }}>
                          {node.outputSummary ?? node.objective}
                        </div>
                        {node.toolRuns.length > 0 && (
                          <div style={{ fontSize: 11, color: 'var(--sage-dark)', marginTop: 2 }}>
                            Tools: {node.toolRuns.map((t) => `${t.toolId} (${t.ok ? 'ok' : t.error})`).join(', ')}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Operational Tool Registry */}
          <div className="card">
            <h3 style={{ margin: '0 0 8px', fontSize: 14.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Wrench size={15} color="var(--amber-dark)" />
              {isVi ? `Hệ thống Công cụ Tác vụ Agent (${TOOL_LIST.length} công cụ)` : `Operational Agent Tool Registry (${TOOL_LIST.length} tools)`}
            </h3>
            <div className="grid-3">
              {TOOL_LIST.map((tool) => (
                <div key={tool.id} className="inset-panel" style={{ fontSize: 11.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4 }}>
                    <strong>{tool.name}</strong>
                    <span className="pill mono" style={{ fontSize: 10 }}>
                      {tool.requiredPermission}
                    </span>
                  </div>
                  <div style={{ color: 'var(--ink-secondary)', marginTop: 3 }}>
                    {tool.description}
                  </div>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--teal-dark)', marginTop: 4 }}>
                    {tool.durationSimMinutes}m • {formatUsdCost(tool.flatCostUsd, state.locale)}
                    {tool.requiresVision ? ' • Vision' : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
