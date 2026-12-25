import { isVietnameseLocale } from '../i18n/locales';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  Clock,
  Database,
  Globe,
  Layers,
  Lock,
  Network,
  Plus,
  ReceiptText,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { BALANCE } from '../config/balance';
import {
  type AccountDeletionResolution,
  inspectAccountDependencies,
} from '../engine/simulation';
import {
  DEFAULT_MODEL_ALIASES,
  DEFAULT_SESSION_POOL_ID,
  DEFAULT_WEEKLY_POOL_ID,
  GAME_CLOCK_TIMEZONE,
  MODEL_DEVELOPERS,
  PROVIDER_LIST,
  PROVIDER_REGISTRY,
  ROUTER_UNLOCK_COST,
  SERVING_PLATFORMS,
  getEffectiveSubscriptionPlan,
  getEffectiveSubscriptionPlanList,
  aggregateUsageRecords,
  compareModels,
  diagnoseSubscriptionQuota,
  evaluateProviderPlanEconomics,
  evaluateRouterDiagnostics,
  formatResetDateTime,
  formatResetDiagnostics,
  formatSimDayAndTime,
  getAccountCanonicalStatus,
  getAccountDisplayName,
  getAccountIndividualUsageStats,
  getAccountQuotaStatus,
  getAccountsByProvider,
  getActiveOwnedAccounts,
  getAggregateQuotaSummary,
  getEffectiveQuotaClockMs,
  getModelDisplayName,
  getPlanDisplayName,
  getPlansForProvider,
  getProviderBillingProfile,
  getProviderDisplayName,
  getSelectableModelsForSubscription,
  isUsageBasedApiAccount,
  listCatalogModels,
} from '../core/ai';
import type {
  ProviderBillingModel,
  RateLimitStrategy,
  RoutingStrategy,
  TaskCategory,
} from '../core/ai/types';
import {
  DEMO_UNAVAILABLE_LABEL,
  isDemoEdition,
  isDemoModelAllowed,
  isDemoProviderAllowed,
  isDemoProviderVisibleInStore,
} from '../core/demo';
import { getDict, getUi, interpolate } from '../i18n';
import { getCreditOverageCopy } from '../i18n/creditOverageCopy';
import { getProviderRecoveryCopy } from '../i18n/providerRecoveryCopy';
import {
  formatCompactTokens,
  formatCurrency,
  formatNumber,
  formatUsdCost,
} from '../i18n/format';
import { AIPlanId, GameState } from '../types/game';
import { CompactAiSelectionBar } from './CompactAiSelectionBar';
import { ToggleSwitch } from './ToggleSwitch';
import {
  ModelSpecCard,
  ProviderEmblem,
  QuotaReservoir,
  RouterNetworkDiagram,
} from './visuals';
import { shortcutManager } from '../core/shortcuts';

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

type AiPanelTab = 'accounts' | 'router' | 'catalog';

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
  onDeleteAiAccountWithResolution?: (
    accountId: string,
    resolution: AccountDeletionResolution
  ) => void;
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
  onRefreshAiAccountStatus?: (accountId: string) => void;
  onUpdateApiBillingSettings?: (
    accountId: string,
    settings: {
      monthlyBudgetUsd?: number | null;
      creditOveragesEnabled?: boolean;
      autoRechargeEnabled?: boolean;
      autoRechargeThresholdUsd?: number;
      autoRechargeAmountUsd?: number;
    }
  ) => void;
  onArchiveModel?: (modelId: string) => void;
  onRestoreModel?: (modelId: string) => void;
  onKeepDeprecatedModel?: (modelId: string) => void;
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
  onDeleteAiAccountWithResolution,
  onChangeRouterStrategy,
  onLaunchContract: _onLaunchContract,
  onFastForward: _onFastForward,
  onBuyProviderSubscription,
  onSelectSubscriptionModel,
  onToggleSubscriptionAutoRenew,
  onRenameAccount,
  onRenewSubscription,
  onUnlockRouter,
  onToggleRouterEnabled,
  onChangeFallbackOrder,
  onTopUpApiCredits,
  onRefreshAiAccountStatus,
  onUpdateApiBillingSettings,
  onArchiveModel,
  onRestoreModel,
  onKeepDeprecatedModel,
}: AiAgentsPanelProps) {
  const [activeTab, setActiveTab] = useState<AiPanelTab>('accounts');
  const [providerFilter, setProviderFilter] = useState<string>('all');
  const [selectedMgrProviderId, setSelectedMgrProviderId] = useState<string>('openai');
  const [selectedMgrAccountId, setSelectedMgrAccountId] = useState<string>('');
  const [openDiagSubId, setOpenDiagSubId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [deleteTargetAccountId, setDeleteTargetAccountId] = useState<string | null>(null);
  const [transferTargetAccountId, setTransferTargetAccountId] = useState<string>('');

  // Catalog filter & comparison state
  const [catalogSearch, setCatalogSearch] = useState('');
  const catalogSearchRef = useRef<HTMLInputElement | null>(null);
  const [devFilter, setDevFilter] = useState('all');
  const [catalogView, setCatalogView] = useState<'available' | 'legacy'>('available');
  const [lifecycleSubFilter, setLifecycleSubFilter] = useState<'available' | 'active' | 'deprecated'>('available');

  useEffect(() => {
    const unsubs = [
      shortcutManager.registerHandler('ai.tab_accounts', () => {
        setActiveTab('accounts');
        return true;
      }),
      shortcutManager.registerHandler('ai.tab_catalog', () => {
        setActiveTab('catalog');
        return true;
      }),
      shortcutManager.registerHandler('search.focus', () => {
        if (activeTab !== 'catalog') {
          setActiveTab('catalog');
          window.setTimeout(() => {
            catalogSearchRef.current?.focus();
            catalogSearchRef.current?.select();
          }, 0);
          return true;
        }
        const el = catalogSearchRef.current;
        if (!el) return false;
        el.focus();
        el.select();
        return true;
      }),
      shortcutManager.registerEscapeLayer('ai_delete_confirm', 440, () => {
        if (deleteTargetAccountId) {
          setDeleteTargetAccountId(null);
          return true;
        }
        return false;
      }),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [activeTab, deleteTargetAccountId]);
  const [taskSort, setTaskSort] = useState<TaskCategory | 'none'>('none');
  const [onlyAvailableModels, setOnlyAvailableModels] = useState(true);
  const [onlyVisionModels, setOnlyVisionModels] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>(() => {
    const models = Object.values(state.aiCore.models);
    const eligible = isDemoEdition()
      ? models.filter((m) =>
          isDemoModelAllowed(m.id, m.developerId ?? m.originId)
        )
      : models;
    const picked: string[] = [];
    const seenProviders = new Set<string>();
    for (const m of eligible) {
      const prov = m.developerId ?? m.originId;
      if (!seenProviders.has(prov)) {
        seenProviders.add(prov);
        picked.push(m.id);
        if (picked.length >= 3) break;
      }
    }
    return picked;
  });

  const d = getDict(state.locale);
  const ab = getUi(state.locale).aiBilling;
  const isVi = isVietnameseLocale(state.locale);
  const tz = GAME_CLOCK_TIMEZONE;
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs
  );

  const agg = getAggregateQuotaSummary(state.aiCore, quotaNowMs);
  const ownedAccounts = getActiveOwnedAccounts(state.aiCore);
  const apiOwnedAccounts = ownedAccounts.filter((a) => isUsageBasedApiAccount(a));
  const subOwnedAccounts = ownedAccounts.filter((a) => !isUsageBasedApiAccount(a));
  const accountsByProvider = getAccountsByProvider(state.aiCore);

  const getBillingModelLabel = (model: ProviderBillingModel | undefined): string => {
    switch (model) {
      case 'prepaid_usage':
        return ab.modelPrepaidUsage;
      case 'pay_as_you_go':
        return ab.modelPayAsYouGo;
      case 'postpaid_invoice':
        return ab.modelPostpaidInvoice;
      case 'aggregator_credits':
        return ab.modelAggregatorCredits;
      default:
        return ab.modelSubscription;
    }
  };
  const getRateStrategyLabel = (strategy: RateLimitStrategy | undefined): string => {
    switch (strategy) {
      case 'token_bucket':
        return ab.strategyTokenBucket;
      case 'provider_managed':
        return ab.strategyProviderManaged;
      case 'fixed_window':
        return ab.strategyFixedWindow;
      case 'concurrency':
        return ab.strategyConcurrency;
      default:
        return ab.strategyRollingWindow;
    }
  };

  const firstSubAcct = subOwnedAccounts[0];
  const primarySessPool =
    (firstSubAcct ? state.aiCore.sessionPools[firstSubAcct.sessionPoolId] : undefined) ??
    Object.values(state.aiCore.sessionPools)[0] ??
    state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID];
  const primaryWeekPool =
    (firstSubAcct ? state.aiCore.weeklyPools[firstSubAcct.weeklyPoolId] : undefined) ??
    Object.values(state.aiCore.weeklyPools)[0] ??
    state.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID];

  const ledgerAgg = aggregateUsageRecords(state.aiCore.ledger);
  const recentLedger = state.aiCore.ledger.slice(0, 14);
  const tzOptions = COMMON_TIMEZONES.includes(tz)
    ? COMMON_TIMEZONES
    : [tz, ...COMMON_TIMEZONES];

  const catalogVisibleModels = useMemo(() => {
    const all = Object.values(state.aiCore.models);
    if (!isDemoEdition()) return all;
    return all.filter((m) =>
      isDemoProviderVisibleInStore(m.developerId ?? m.originId)
    );
  }, [state.aiCore.models]);
  const allModelsCount = catalogVisibleModels.length;
  const getModelLc = (id: string) => {
    const rec = state.aiCore.modelLifecycle?.[id]?.state;
    if (rec === 'active' || rec === 'deprecated' || rec === 'archived') return rec;
    const m = state.aiCore.models[id];
    return m?.catalogLifecycle ?? (m?.lifecycleStatus === 'deprecated' ? 'deprecated' : 'active');
  };
  const availableModelsCount = catalogVisibleModels.filter((m) => getModelLc(m.id) !== 'archived').length;
  const activeModelsCount = catalogVisibleModels.filter((m) => getModelLc(m.id) === 'active').length;
  const deprecatedModelsCount = catalogVisibleModels.filter((m) => getModelLc(m.id) === 'deprecated').length;
  const archivedModelsCount = catalogVisibleModels.filter((m) => getModelLc(m.id) === 'archived').length;
  const pendingRetirements = (state.aiCore.retirementNotifications ?? []).filter(
    (n) => n.status === 'pending' && getModelLc(n.oldModelId) !== 'archived'
  );
  const filteredModels = useMemo(() => {
    const effectiveLifecycleFilter =
      catalogView === 'legacy' ? 'archived' : lifecycleSubFilter;
    const base = listCatalogModels(state.aiCore.models, {
      search: catalogSearch,
      developerId: devFilter,
      onlyAvailable: catalogView === 'legacy' ? false : onlyAvailableModels,
      requiresVision: onlyVisionModels,
      taskCategory: taskSort === 'none' ? undefined : taskSort,
      lifecycleFilter: effectiveLifecycleFilter,
    });
    if (!isDemoEdition()) return base;
    return base.filter((m) => {
      const provId = m.developerId ?? m.originId;
      if (!isDemoProviderVisibleInStore(provId)) return false;
      if (onlyAvailableModels && !isDemoModelAllowed(m.id, provId)) return false;
      return true;
    });
  }, [
    state.aiCore.models,
    state.aiCore.modelLifecycle,
    catalogSearch,
    devFilter,
    onlyAvailableModels,
    onlyVisionModels,
    taskSort,
    catalogView,
    lifecycleSubFilter,
  ]);
  const comparedModels = useMemo(
    () =>
      compareModels(state.aiCore.models, compareIds).filter(
        (m) => !isDemoEdition() || isDemoModelAllowed(m.id, m.developerId ?? m.originId)
      ),
    [state.aiCore.models, compareIds]
  );

  const toggleCompareModel = (id: string) => {
    const spec = state.aiCore.models[id];
    if (
      isDemoEdition() &&
      spec &&
      !isDemoModelAllowed(spec.id, spec.developerId ?? spec.originId)
    ) {
      return;
    }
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
  const deleteDeps = useMemo(
    () =>
      deleteTargetAccountId
        ? inspectAccountDependencies(state, deleteTargetAccountId)
        : null,
    [deleteTargetAccountId, state]
  );
  const recoveryCopy = getProviderRecoveryCopy(state.locale);
  const overageCopy = getCreditOverageCopy(state.locale);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Safe Account Deletion & Dependency Transfer Modal */}
      {deleteTargetAccountId && deleteDeps && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 120,
            background: 'rgba(10, 15, 20, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setDeleteTargetAccountId(null)}
        >
          <div
            className="card"
            style={{
              maxWidth: 540,
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              borderColor: 'var(--coral)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} color="var(--coral)" />
              <strong style={{ fontSize: 15 }}>
                {isVi
                  ? 'Xác nhận Gỡ Tài khoản AI & Chuyển Giao Phụ thuộc'
                  : 'Safe AI Account Removal & Dependency Transfer'}
              </strong>
            </div>

            <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
              {isVi
                ? `Tài khoản "${getAccountDisplayName(deleteTargetAccountId, state.aiCore.accounts)}". ${recoveryCopy.deleteModalNotePreserved}`
                : `Account "${getAccountDisplayName(deleteTargetAccountId, state.aiCore.accounts)}". ${recoveryCopy.deleteModalNotePreserved}`}
            </div>

            {deleteDeps.hasDependencies ? (
              <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                <strong style={{ color: 'var(--amber)' }}>
                  {isVi ? 'Các tác vụ đang phụ thuộc vào tài khoản này:' : 'Active dependencies on this account:'}
                </strong>
                {deleteDeps.activeProjects.length > 0 && (
                  <div>
                    • {isVi ? 'Dự án đang chạy:' : 'Active projects:'}{' '}
                    <strong>{deleteDeps.activeProjects.map((p) => p.title).join(', ')}</strong>
                  </div>
                )}
                <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                  {recoveryCopy.deleteModalHintReassign}
                </div>
                {deleteDeps.opsTeams.length > 0 && (
                  <div>
                    • {isVi ? 'Đội vận hành sản phẩm:' : 'Product Ops teams:'}{' '}
                    <strong>{deleteDeps.opsTeams.map((t) => t.productName).join(', ')}</strong>
                  </div>
                )}
                {deleteDeps.runningActivities.length > 0 && (
                  <div>
                    • {isVi ? 'Tác vụ nền đang chạy:' : 'Running background tasks:'}{' '}
                    <strong>{deleteDeps.runningActivities.length}</strong>
                  </div>
                )}

                {deleteDeps.eligibleTargetAccounts.length > 0 && (
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
                    <strong>
                      {isVi ? 'Chuyển toàn bộ sang tài khoản thay thế:' : 'Transfer all workloads to replacement account:'}
                    </strong>
                    <select
                      value={
                        transferTargetAccountId ||
                        deleteDeps.eligibleTargetAccounts[0]?.accountId ||
                        ''
                      }
                      onChange={(e) => setTransferTargetAccountId(e.target.value)}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: '1px solid var(--border-soft)',
                        background: 'var(--bg-surface)',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      {deleteDeps.eligibleTargetAccounts.map((t) => (
                        <option key={t.accountId} value={t.accountId}>
                          {t.displayName} ({getProviderDisplayName(t.providerId)} • {getModelDisplayName(t.defaultModelId, state.aiCore.models)})
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            ) : (
              <div className="inset-panel" style={{ fontSize: 12, color: 'var(--teal)' }}>
                {isVi
                  ? 'Không có dự án hay đội vận hành nào đang phụ thuộc. Có thể gỡ tài khoản an toàn ngay.'
                  : 'No active projects or operations teams depend on this account. Safe to remove immediately.'}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setDeleteTargetAccountId(null)}
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              {deleteDeps.hasDependencies && deleteDeps.eligibleTargetAccounts.length > 0 && onDeleteAiAccountWithResolution && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const targetId =
                      transferTargetAccountId ||
                      deleteDeps.eligibleTargetAccounts[0]!.accountId;
                    onDeleteAiAccountWithResolution(deleteTargetAccountId, {
                      mode: 'transfer',
                      targetAccountId: targetId,
                    });
                    setDeleteTargetAccountId(null);
                  }}
                >
                  {isVi ? 'Chuyển Giao & Xóa Tài khoản' : 'Transfer & Delete Account'}
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  if (deleteDeps.hasDependencies && onDeleteAiAccountWithResolution) {
                    onDeleteAiAccountWithResolution(deleteTargetAccountId, {
                      mode: 'pause_and_delete',
                    });
                  } else {
                    onRemoveAiAccount?.(deleteTargetAccountId);
                  }
                  setDeleteTargetAccountId(null);
                }}
              >
                {deleteDeps.hasDependencies
                  ? isVi
                    ? 'Tạm dừng Dự án & Xóa'
                    : 'Pause Workloads & Delete'
                  : isVi
                  ? 'Xác nhận Gỡ Tài khoản'
                  : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-navigation Tabs (Global Subagent/Tool tab removed — embedded per Product Team) */}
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

          {/* Aggregate Quota Cards (ONLY shown when player owns Subscription accounts or no accounts yet) */}
          {(subOwnedAccounts.length > 0 || ownedAccounts.length === 0) && (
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
                          background: 'var(--bg-elevated)',
                          color: 'var(--ink-primary)',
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
                      (state.aiPlanId === 'none' && subOwnedAccounts.length === 0) ||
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
          )}

          {/* Usage-Based API Accounts Economy Summary (Strictly separate from 5h/weekly subscription pools) */}
          {apiOwnedAccounts.length > 0 && (() => {
            const totalApiBal = apiOwnedAccounts.reduce(
              (s, a) => s + Math.max(0, a.budget.prepaidCreditBalanceUsd ?? 0),
              0
            );
            const totalApiSpend = apiOwnedAccounts.reduce(
              (s, a) => s + Math.max(0, a.budget.spentThisPeriodUsd ?? 0),
              0
            );
            const maxTier = apiOwnedAccounts.reduce(
              (m, a) => Math.max(m, a.usageTierLevel ?? 1),
              0
            );
            return (
              <div
                className="card"
                data-testid="api-accounts-summary-card"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  borderLeft: '3px solid var(--status-warning)',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Activity size={14} color="var(--status-warning)" />
                    {ab.apiAccountsSummaryTitle} ({apiOwnedAccounts.length})
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12 }}>
                  <div>
                    <div style={{ fontSize: 10.5, color: 'var(--ink-secondary)' }}>{ab.totalApiBalanceLabel}</div>
                    <strong className="mono" style={{ fontSize: 14, color: 'var(--status-success)' }}>
                      {formatCurrency(totalApiBal, state.locale)}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, color: 'var(--ink-secondary)' }}>{ab.totalApiSpendLabel}</div>
                    <strong className="mono" style={{ fontSize: 14 }}>
                      {formatCurrency(totalApiSpend, state.locale)}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, color: 'var(--ink-secondary)' }}>{ab.usageTierLabel}</div>
                    <strong className="mono" style={{ fontSize: 14 }}>
                      T{maxTier}
                    </strong>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Compact Horizontal Provider -> Single-Row Account -> Model Selector + Single Active Card */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Layers size={15} color="var(--teal-dark)" />
                  {isVi ? 'Tài khoản & Mô hình' : 'Accounts & Models'} ({ownedAccounts.length})
                </h3>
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
                const planDef = sub ? getEffectiveSubscriptionPlan(sub.planId) : undefined;
                const selectableModels = sub
                  ? getSelectableModelsForSubscription(state.aiCore, sub.id)
                  : [];
                const activeModelId = sub?.selectedModelId ?? selectableModels[0]?.id ?? '';
                const qStatus = getAccountQuotaStatus(state.aiCore, acct.id, quotaNowMs);
                const canonical = getAccountCanonicalStatus(state.aiCore, acct.id, quotaNowMs);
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
                const runningProjs = activeProjs.filter(
                  (p) => p.state !== 'waiting_for_resources'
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
                const isBlocked = canonical ? !canonical.eligible : isExpiredOrNeedsRenewal;
                const statusLabel = isBlocked && canonical
                  ? isVi
                    ? canonical.statusBadgeVi
                    : canonical.statusBadgeEn
                  : isExpiredOrNeedsRenewal
                  ? isVi ? 'Cần gia hạn' : 'Renewal Needed'
                  : runningProjs.length > 0
                  ? isVi ? `Đang chạy (${runningProjs.length})` : `Running (${runningProjs.length})`
                  : activeProjs.length > 0
                  ? isVi ? `Đang chờ (${activeProjs.length})` : `Waiting (${activeProjs.length})`
                  : isVi ? 'Sẵn sàng' : 'Available';
                const statusPillClass = isBlocked
                  ? canonical?.blockingReason === 'monthly_spending_cap_reached' ||
                    canonical?.blockingReason === 'insufficient_prepaid_credits' ||
                    canonical?.blockingReason === 'insufficient_wallet_for_overage' ||
                    canonical?.blockingReason === 'subscription_inactive'
                    ? 'pill-rose'
                    : 'pill-amber'
                  : 'pill-teal';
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
                            <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 2 }}>
                              <span>{planDef?.name ?? getPlanDisplayName(sub?.planId ?? acct.planKey)}</span>
                              {!isPayg && (
                                <span className="pill" style={{ fontSize: 10 }}>
                                  {getBillingModelLabel(canonical?.billingProfile?.providerBillingModel)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <span className={`pill ${statusPillClass}`} style={{ fontSize: 11 }}>
                          {statusLabel}
                        </span>
                      </div>

                      {!isPayg && (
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
                      )}

                      {/* Usage-Based API Billing, Tier Progression & Live Rate-Limit Controls OR Monthly Subscription Controls */}
                      {isPayg ? (
                        <div
                          className="card"
                          data-testid="api-account-billing-panel"
                          style={{
                            padding: '14px 16px',
                            background: canonical?.restrictions.spendingCapReached || canonical?.credit.creditStatus === 'exhausted'
                              ? 'var(--status-error-bg)'
                              : 'var(--surface-secondary)',
                            borderColor: canonical?.restrictions.spendingCapReached || canonical?.credit.creditStatus === 'exhausted'
                              ? 'var(--status-error-border)'
                              : 'var(--border-subtle)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 10,
                            fontSize: 12,
                          }}
                        >
                          {/* Row 1: Balance, Monthly Spend / Cap & Top Up */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6 }}>
                                  <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{ab.balanceLabel}</span>
                                  <span
                                    className="mono"
                                    style={{
                                      fontSize: 14,
                                      fontWeight: 800,
                                      color: (canonical?.credit.availablePrepaidAfterReservationsUsd ?? 0) > 0 ? 'var(--status-success-fg)' : 'var(--status-error-fg)',
                                    }}
                                  >
                                    {formatCurrency(acct.budget.prepaidCreditBalanceUsd ?? 0, state.locale)}
                                  </span>
                                </span>
                                {canonical && canonical.reservations.reservedCostUsd > 0.001 && (
                                  <span className="pill mono" style={{ fontSize: 10 }}>
                                    {isVi ? 'Đang giữ:' : 'Reserved:'} {formatUsdCost(canonical.reservations.reservedCostUsd, state.locale)}
                                  </span>
                                )}
                                <span style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'baseline', gap: 5 }}>
                                  <span>{ab.spentLabel}</span>
                                  <span
                                    className="mono"
                                    style={{
                                      fontWeight: 600,
                                      color: canonical?.restrictions.spendingCapReached ? 'var(--status-error-fg)' : 'var(--text-secondary)',
                                    }}
                                  >
                                    {formatCurrency(acct.budget.spentThisPeriodUsd, state.locale)}
                                    {canonical?.restrictions.monthlySpendingCapUsd !== null && canonical?.restrictions.monthlySpendingCapUsd !== undefined
                                      ? ` / ${formatCurrency(canonical.restrictions.monthlySpendingCapUsd, state.locale)}`
                                      : ` / ${getUi(state.locale).common.unlimited}`}
                                  </span>
                                </span>
                                {canonical?.credit.overageActive ? (
                                  <span className="pill pill-amber" style={{ fontSize: 10 }}>
                                    {overageCopy.overageActiveBadge}
                                  </span>
                                ) : (acct.budget.prepaidCreditBalanceUsd ?? 0) > 0 ? (
                                  <span className="pill pill-teal" style={{ fontSize: 10 }}>
                                    {overageCopy.usingCreditsBadge}
                                  </span>
                                ) : null}
                              </div>
                              {canonical?.billingProfile && (
                                <div style={{ fontSize: 11, color: 'var(--text-tertiary)', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                                  <span>
                                    {ab.usageTierLabel}:{' '}
                                    <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                                      {isVi ? canonical.billingProfile.usageTierNameVi : canonical.billingProfile.usageTierNameEn}
                                    </span>
                                  </span>
                                  {canonical.billingProfile.nextTierNameEn ? (
                                    <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-tertiary)' }}>
                                      {ab.nextTierLabel}: {isVi ? canonical.billingProfile.nextTierNameVi : canonical.billingProfile.nextTierNameEn} (+{formatCurrency(canonical.billingProfile.nextTierSpendNeededUsd ?? 0, state.locale)})
                                    </span>
                                  ) : (
                                    <span className="pill pill-teal" style={{ fontSize: 9.5 }}>
                                      {ab.maxTierLabel}
                                    </span>
                                  )}
                                </div>
                              )}
                              {canonical?.rateLimits && (
                                <div
                                  style={{
                                    display: 'flex',
                                    gap: 14,
                                    flexWrap: 'wrap',
                                    fontSize: 10.5,
                                    color: 'var(--text-tertiary)',
                                  }}
                                  className="mono"
                                >
                                  <span>
                                    RPM {canonical.rateLimits.rpmUsed}/{canonical.rateLimits.rpmLimit}
                                  </span>
                                  {canonical.rateLimits.strategy === 'token_bucket' &&
                                  canonical.rateLimits.itpmLimit !== null &&
                                  canonical.rateLimits.otpmLimit !== null ? (
                                    <>
                                      <span>
                                        ITPM {formatCompactTokens(canonical.rateLimits.itpmRemaining ?? 0, state.locale)}/{formatCompactTokens(canonical.rateLimits.itpmLimit, state.locale)}
                                      </span>
                                      <span>
                                        OTPM {formatCompactTokens(canonical.rateLimits.otpmRemaining ?? 0, state.locale)}/{formatCompactTokens(canonical.rateLimits.otpmLimit, state.locale)}
                                      </span>
                                    </>
                                  ) : (
                                    <span>
                                      TPM {formatCompactTokens(canonical.rateLimits.tpmUsed, state.locale)}/{formatCompactTokens(canonical.rateLimits.tpmLimit, state.locale)}
                                    </span>
                                  )}
                                  {canonical.rateLimits.rpdLimit !== null && (
                                    <span>
                                      {ab.dailyRpdLabel}: {canonical.rateLimits.rpdUsed}/{canonical.rateLimits.rpdLimit}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                            {onTopUpApiCredits && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={state.money < 100}
                                onClick={() => onTopUpApiCredits(acct.id, 100)}
                              >
                                <Plus size={12} />
                                {isVi
                                  ? `Nạp +${formatCurrency(100, state.locale)}`
                                  : `Top Up +${formatCurrency(100, state.locale)}`}
                              </button>
                            )}
                          </div>

                          {canonical && !canonical.eligible && (
                            <div
                              style={{
                                padding: '7px 9px',
                                borderRadius: 8,
                                background: 'rgba(239, 68, 68, 0.16)',
                                border: '1px solid rgba(248, 113, 113, 0.45)',
                                color: '#FEE2E2',
                                fontSize: 11.5,
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 7,
                              }}
                            >
                              <AlertTriangle size={14} color="#F87171" style={{ flexShrink: 0, marginTop: 1 }} />
                              <div>
                                <div style={{ fontWeight: 700 }}>
                                  {isVi ? canonical.summaryVi : canonical.summaryEn}
                                </div>
                                {(canonical.actionHintEn || canonical.actionHintVi) && (
                                  <div style={{ fontSize: 11, color: '#FECACA', marginTop: 2 }}>
                                    {isVi ? canonical.actionHintVi : canonical.actionHintEn}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {onUpdateApiBillingSettings && (
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                              <span style={{ color: 'var(--text-secondary)' }}>
                                {isVi ? 'Giới hạn chi tháng (Monthly Cap):' : 'Monthly Cap:'}
                              </span>
                              {[200, 350, 500, 1000].map((cap) => (
                                <button
                                  key={cap}
                                  type="button"
                                  className={`btn btn-sm ${
                                    acct.budget.monthlyBudgetUsd === cap ? 'btn-primary' : 'btn-outline'
                                  }`}
                                  style={{ padding: '2px 7px', fontSize: 10.5 }}
                                  onClick={() => onUpdateApiBillingSettings(acct.id, { monthlyBudgetUsd: cap })}
                                >
                                  {formatCurrency(cap, state.locale)}/{isVi ? 'th' : 'mo'}
                                </button>
                              ))}
                              <button
                                type="button"
                                className={`btn btn-sm ${
                                  acct.budget.monthlyBudgetUsd === null ? 'btn-primary' : 'btn-outline'
                                }`}
                                style={{ padding: '2px 7px', fontSize: 10.5 }}
                                onClick={() => onUpdateApiBillingSettings(acct.id, { monthlyBudgetUsd: null })}
                              >
                                {isVi ? 'Không giới hạn' : 'Unlimited'}
                              </button>
                              <ToggleSwitch
                                checked={Boolean(acct.budget.creditOveragesEnabled)}
                                label={overageCopy.toggleLabel}
                                stateLabel={
                                  acct.budget.creditOveragesEnabled
                                    ? overageCopy.toggleOnBadge
                                    : overageCopy.toggleOffBadge
                                }
                                title={overageCopy.toggleHelp}
                                testId={`toggle-credit-overages-${acct.id}`}
                                compact
                                onChange={() =>
                                  onUpdateApiBillingSettings(acct.id, {
                                    creditOveragesEnabled: !acct.budget.creditOveragesEnabled,
                                  })
                                }
                              />
                              <ToggleSwitch
                                checked={Boolean(acct.budget.autoRechargeEnabled)}
                                label={
                                  isVi
                                    ? `Tự nạp <${formatCurrency(25, state.locale)}`
                                    : `Auto Top-Up <${formatCurrency(25, state.locale)}`
                                }
                                stateLabel={
                                  acct.budget.autoRechargeEnabled
                                    ? overageCopy.toggleOnBadge
                                    : overageCopy.toggleOffBadge
                                }
                                testId={`toggle-auto-recharge-${acct.id}`}
                                compact
                                onChange={() =>
                                  onUpdateApiBillingSettings(acct.id, {
                                    autoRechargeEnabled: !acct.budget.autoRechargeEnabled,
                                  })
                                }
                              />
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
                            background: isExpiredOrNeedsRenewal ? 'rgba(244,63,94,0.16)' : 'var(--bg-elevated)',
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
                            <ToggleSwitch
                              checked={autoRenew}
                              label={isVi ? 'Tự gia hạn' : 'Auto-Renew'}
                              stateLabel={
                                autoRenew
                                  ? overageCopy.toggleOnBadge
                                  : overageCopy.toggleOffBadge
                              }
                              testId={`toggle-auto-renew-${sub.id}`}
                              compact
                              onChange={() => onToggleSubscriptionAutoRenew(sub.id)}
                            />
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
                        {onRefreshAiAccountStatus && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => onRefreshAiAccountStatus(acct.id)}
                          >
                            <RefreshCw size={12} />
                            {isVi ? 'Làm mới Trạng thái' : 'Refresh Status'}
                          </button>
                        )}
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
                        {(onRemoveAiAccount || onDeleteAiAccountWithResolution) && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setDeleteTargetAccountId(acct.id);
                              setTransferTargetAccountId('');
                            }}
                            title={isVi ? 'Gỡ tài khoản an toàn' : 'Safely remove account'}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>

                      {diagReport && (
                        <div className="card" style={{ padding: 8, fontSize: 11, background: 'var(--bg-elevated)' }}>
                          <div>
                            <strong>Account:</strong> <span className="mono">{acct.displayName}</span> •{' '}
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
                    {isVi ? 'Cửa hàng Nhà cung cấp' : 'Provider Store'}
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', flexWrap: 'nowrap', maxWidth: '100%', paddingBottom: 6 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${providerFilter === 'all' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ flex: '0 0 auto' }}
                    onClick={() => setProviderFilter('all')}
                  >
                    {isVi ? 'Tất cả' : 'All'} ({getEffectiveSubscriptionPlanList().length})
                  </button>
                  {PROVIDER_LIST.filter((p) =>
                    isDemoProviderVisibleInStore(p.id) &&
                    getEffectiveSubscriptionPlanList().some((pl) => pl.providerId === p.id)
                  ).map((p) => {
                    const provLocked = isDemoEdition() && !isDemoProviderAllowed(p.id);
                    return (
                    <button
                      key={p.id}
                      type="button"
                      className={`btn btn-sm ${providerFilter === p.id ? 'btn-primary' : 'btn-outline'}`}
                      title={provLocked ? DEMO_UNAVAILABLE_LABEL : p.name}
                      style={{
                        flex: '0 0 auto',
                        whiteSpace: 'nowrap',
                        ...(provLocked ? { opacity: 0.6, color: 'var(--text-tertiary)' } : undefined),
                      }}
                      onClick={() => setProviderFilter(p.id)}
                    >
                      {provLocked ? <Lock size={11} /> : null}
                      {p.name}
                      {!provLocked && (
                        <span style={{ opacity: 0.72, fontWeight: 600 }}>
                          ({accountsByProvider[p.id]?.length ?? 0})
                        </span>
                      )}
                    </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 1: Fixed Monthly Subscriptions */}
              <div style={{ marginTop: 4 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--teal-dark)', marginBottom: 10 }}>
                  {isVi ? '1. Gói Thuê bao Tháng' : '1. Monthly Subscriptions'}
                </div>
                <div className="grid-3">
                  {getEffectiveSubscriptionPlanList()
                    .filter(
                      (pl) =>
                        pl.billingModel !== 'pay_as_you_go_api' &&
                        isDemoProviderVisibleInStore(pl.providerId) &&
                        (providerFilter === 'all' || pl.providerId === providerFilter)
                    ).map((pl) => {
                    const prov = PROVIDER_REGISTRY[pl.providerId];
                    const econ = evaluateProviderPlanEconomics(pl);
                    const canAfford = state.money >= pl.monthlyPrice;
                    const planLocked = isDemoEdition() && !isDemoProviderAllowed(pl.providerId);
                    return (
                      <div
                        key={pl.id}
                        className="vcs-pkg-card"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: 8,
                          ...(planLocked
                            ? { opacity: 0.62, filter: 'grayscale(0.45)' }
                            : undefined),
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <ProviderEmblem providerId={pl.providerId} size={20} title={prov?.name} />
                              <span className="pill" style={{ fontSize: 10 }}>
                                {prov?.name ?? pl.providerId}
                              </span>
                            </span>
                            {planLocked ? (
                              <span className="pill pill-amber mono" style={{ fontSize: 9.5, fontWeight: 800 }}>
                                {DEMO_UNAVAILABLE_LABEL}
                              </span>
                            ) : (
                              <span className="pill pill-teal mono" style={{ fontSize: 10.5, fontWeight: 800 }}>
                                {formatCurrency(pl.monthlyPrice, state.locale)}/{isVi ? 'th' : 'mo'}
                              </span>
                            )}
                          </div>
                          <div className="vcs-pkg-card-title" style={{ marginTop: 6 }}>{pl.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 700, marginTop: 3 }}>
                            {formatCompactTokens(pl.fiveHourTokenAllowance, state.locale)}/5h ·{' '}
                            {formatCompactTokens(econ.effectiveWeeklyQuota, state.locale)}/{isVi ? 'tuần' : 'wk'} ·{' '}
                            {pl.includedModelIds.length} models
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={planLocked || !canAfford}
                          style={planLocked ? { cursor: 'not-allowed' } : undefined}
                          onClick={() => {
                            if (planLocked) return;
                            onBuyProviderSubscription(pl.id);
                          }}
                        >
                          <Plus size={12} />
                          {planLocked
                            ? DEMO_UNAVAILABLE_LABEL
                            : `${isVi ? 'Đăng ký Tháng' : 'Subscribe'} (${formatCurrency(pl.monthlyPrice, state.locale)}/${isVi ? 'th' : 'mo'})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Usage-Based API Pay-As-You-Go (Prepaid Credits) */}
              {getEffectiveSubscriptionPlanList().some(
                (pl) =>
                  pl.billingModel === 'pay_as_you_go_api' &&
                  isDemoProviderVisibleInStore(pl.providerId) &&
                  (providerFilter === 'all' || pl.providerId === providerFilter)
              ) && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--price-highlight)', marginBottom: 6 }}>
                    {isVi ? '2. API Pay-As-You-Go' : '2. API Pay-As-You-Go'}
                  </div>
                  <div className="grid-3">
                    {getEffectiveSubscriptionPlanList()
                      .filter(
                        (pl) =>
                          pl.billingModel === 'pay_as_you_go_api' &&
                          isDemoProviderVisibleInStore(pl.providerId) &&
                          (providerFilter === 'all' || pl.providerId === providerFilter)
                      ).map((pl) => {
                      const prov = PROVIDER_REGISTRY[pl.providerId];
                      const provProfile = getProviderBillingProfile(pl.providerId);
                      const econ = evaluateProviderPlanEconomics(pl);
                      const deposit = pl.initialPrepaidCreditUsd ?? pl.purchaseCost;
                      const canAfford = state.money >= deposit;
                      const planLocked = isDemoEdition() && !isDemoProviderAllowed(pl.providerId);
                      return (
                        <div
                          key={pl.id}
                          className="vcs-pkg-card"
                          style={{
                            borderLeft: '3px solid var(--price-highlight)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 8,
                            ...(planLocked
                              ? { opacity: 0.62, filter: 'grayscale(0.45)' }
                              : undefined),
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
                              {planLocked ? (
                                <span className="pill pill-amber mono" style={{ fontSize: 9.5, fontWeight: 800 }}>
                                  {DEMO_UNAVAILABLE_LABEL}
                                </span>
                              ) : (
                                <span className="pill pill-amber mono" style={{ fontSize: 10 }}>
                                  {getBillingModelLabel(provProfile.apiBillingModel)}
                                </span>
                              )}
                            </div>
                            <div className="vcs-pkg-card-title" style={{ marginTop: 6 }}>{pl.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--price-highlight)', fontWeight: 700, marginTop: 3 }}>
                              {isVi ? 'Nạp sẵn:' : 'Deposit:'} {formatCurrency(deposit, state.locale)} · {ab.monthlyCapLabel}{' '}
                              {formatCurrency(econ.defaultMonthlySpendingCapUsd ?? 350, state.locale)}/{isVi ? 'th' : 'mo'}
                            </div>
                            <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                              {getRateStrategyLabel(provProfile.apiRateLimitStrategy)} · {pl.includedModelIds.length} models
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={planLocked || !canAfford}
                            style={planLocked ? { cursor: 'not-allowed' } : undefined}
                            onClick={() => {
                              if (planLocked) return;
                              onBuyProviderSubscription(pl.id);
                            }}
                          >
                            <Plus size={12} />
                            {planLocked
                              ? DEMO_UNAVAILABLE_LABEL
                              : `${isVi ? 'Mở Ví API' : 'Open API Account'} (${formatCurrency(deposit, state.locale)} Credit)`}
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
                            {getAccountDisplayName(rec.accountId, state.aiCore.accounts)}
                          </td>
                          <td style={{ padding: '6px 6px' }}>{rec.requestType}</td>
                          <td className="mono" style={{ padding: '6px 6px' }}>{getModelDisplayName(rec.modelId, state.aiCore.models)}</td>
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
          <div style={isDemoEdition() ? { filter: 'blur(2px)', opacity: 0.6, pointerEvents: 'none' } : undefined}>
            <RouterNetworkDiagram aiCore={state.aiCore} clockMs={quotaNowMs} locale={state.locale} />
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Network size={15} color="var(--teal-dark)" />
                {isVi ? 'Tự động hóa AI Router (Nâng cấp giai đoạn sau)' : 'AI Router Automation (Later Upgrade)'}
              </h3>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {isDemoEdition() && (
                  <span data-testid="demo-router-locked-badge" className="pill pill-amber mono" style={{ fontWeight: 800 }}>
                    {DEMO_UNAVAILABLE_LABEL}
                  </span>
                )}
                <span className="pill pill-teal mono">
                  {agg.activeAccountCount} {isVi ? 'TK khả dụng' : 'active'} • {isVi ? 'Còn' : 'Rem'}{' '}
                  {formatCompactTokens(agg.weekly.remainingTokens, state.locale)}
                </span>
              </div>
            </div>

            {isDemoEdition() ? (
              <div className="inset-panel" style={{ background: 'var(--amber-soft)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ fontSize: 12.5, maxWidth: 580 }}>
                  <strong>{DEMO_UNAVAILABLE_LABEL}:</strong>{' '}
                  {isVi
                    ? 'AI Router tự động chỉ mở trong Bản Đầy Đủ. Trong Demo, bạn vẫn có thể sở hữu nhiều tài khoản Nhà cung cấp và chuyển đổi thủ công bất cứ lúc nào.'
                    : 'Automatic AI Router is reserved for the Full Game. In the Demo, manual multi-account selection and switching remain fully functional.'}
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled
                  style={{ cursor: 'not-allowed', opacity: 0.65 }}
                >
                  {DEMO_UNAVAILABLE_LABEL}
                </button>
              </div>
            ) : !routerState?.unlocked ? (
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

          {(() => {
            const diag = evaluateRouterDiagnostics(state.aiCore, quotaNowMs);
            const lastSwitch = diag.lastSwitch;
            return (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ShieldCheck size={15} color="var(--teal-dark)" />
                    {isVi ? 'Chẩn đoán Trực tiếp AI Router' : 'Live Router Diagnostics'}
                  </h3>
                  <span
                    className={`pill ${diag.status === 'active' ? 'pill-teal' : 'pill-amber'}`}
                    style={{ fontSize: 11 }}
                  >
                    {diag.eligibleAccountsCount} / {diag.totalAccountsCount}{' '}
                    {isVi ? 'tài khoản sẵn sàng' : 'accounts eligible'}
                  </span>
                </div>

                {lastSwitch && (
                  <div
                    className="inset-panel"
                    style={{
                      background: 'var(--teal-soft)',
                      border: '1px solid rgba(52,125,131,0.35)',
                      fontSize: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong>{isVi ? 'Lần tự động chuyển gần nhất:' : 'Last Automatic Failover:'}</strong>{' '}
                      {isVi ? lastSwitch.summaryVi : lastSwitch.summaryEn}
                    </div>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                      {formatResetDateTime(lastSwitch.timestamp, tz, state.locale)}
                    </span>
                  </div>
                )}

                {diag.accounts.length > 0 && (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                      <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-soft)', color: 'var(--ink-secondary)' }}>
                          <th style={{ padding: '6px' }}>{isVi ? 'Tài khoản' : 'Account'}</th>
                          <th style={{ padding: '6px' }}>{isVi ? 'Trạng thái' : 'Status'}</th>
                          <th style={{ padding: '6px' }}>{isVi ? 'Hạn mức (5g / Tuần)' : 'Quota (5h / Weekly)'}</th>
                          <th style={{ padding: '6px' }}>{isVi ? 'API Credit' : 'API Credit'}</th>
                          <th style={{ padding: '6px' }}>{isVi ? 'Vai trò Router' : 'Router Role'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diag.accounts.map((row) => (
                          <tr key={row.accountId} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                            <td style={{ padding: '6px', fontWeight: 700 }}>
                              {row.displayName}
                              <div style={{ fontSize: 10.5, fontWeight: 500, color: 'var(--ink-muted)' }}>
                                {PROVIDER_REGISTRY[row.providerId]?.name ?? row.providerId} • #{row.priority}
                              </div>
                            </td>
                            <td style={{ padding: '6px' }}>
                              <span
                                className={`pill ${row.available ? 'pill-teal' : 'pill-amber'}`}
                                style={{ fontSize: 10.5 }}
                              >
                                {isVi ? row.statusLabelVi : row.statusLabelEn}
                              </span>
                            </td>
                            <td className="mono" style={{ padding: '6px', whiteSpace: 'nowrap' }}>
                              {row.isPayg ? (
                                <span style={{ color: 'var(--teal-dark)', fontWeight: 600 }}>
                                  {isVi ? 'Theo mức dùng API' : 'Usage-Based (API)'}
                                </span>
                              ) : (
                                <>
                                  {formatCompactTokens(row.fiveHourRemaining, state.locale)} / {formatCompactTokens(row.fiveHourTotal, state.locale)}
                                  <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                                    Wk: {formatCompactTokens(row.weeklyRemaining, state.locale)} / {formatCompactTokens(row.weeklyTotal, state.locale)}
                                  </div>
                                </>
                              )}
                            </td>
                            <td className="mono" style={{ padding: '6px', whiteSpace: 'nowrap' }}>
                              {row.isPayg && row.prepaidCreditUsd !== null
                                ? formatCurrency(row.prepaidCreditUsd, state.locale)
                                : isVi
                                ? 'Theo gói tháng'
                                : 'Subscription'}
                            </td>
                            <td style={{ padding: '6px' }}>
                              <span
                                className={`pill ${
                                  row.routerRole === 'active'
                                    ? 'pill-teal'
                                    : row.routerRole === 'standby' || row.routerRole === 'manual_pin'
                                    ? ''
                                    : 'pill-amber'
                                }`}
                                style={{ fontSize: 10.5 }}
                              >
                                {row.routerRole === 'active'
                                  ? isVi
                                    ? 'Đang chạy'
                                    : 'Active'
                                  : row.routerRole === 'standby'
                                  ? isVi
                                    ? 'Dự phòng'
                                    : 'Standby'
                                  : row.routerRole === 'manual_pin'
                                  ? isVi
                                    ? 'Thủ công'
                                    : 'Manual'
                                  : isVi
                                  ? 'Bỏ qua'
                                  : 'Skipped'}
                              </span>
                              {row.routerRole === 'skipped' && (
                                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                                  {isVi ? row.statusLabelVi : row.statusLabelEn}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}

          <div className="card">
            <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Activity size={15} color="var(--amber-dark)" />
              {isVi ? 'Nhật ký Quyết định Định tuyến & Fallback' : 'Routing Decision & Fallback Log'}
            </h3>
            {!routerState || routerState.history.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                {isVi ? 'Chưa có lượt định tuyến nào.' : 'No routing decisions yet.'}
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-soft)', color: 'var(--ink-secondary)' }}>
                      <th style={{ padding: '6px' }}>{d.aiCore.colTime}</th>
                      <th style={{ padding: '6px' }}>{isVi ? 'Chiến lược' : 'Strategy'}</th>
                      <th style={{ padding: '6px' }}>{isVi ? 'Mô hình yêu cầu' : 'Requested'}</th>
                      <th style={{ padding: '6px' }}>{isVi ? 'Tài khoản → Mô hình' : 'Selected Account → Model'}</th>
                      <th style={{ padding: '6px' }}>{isVi ? 'Chuyển mạch' : 'Routing'}</th>
                      <th style={{ padding: '6px' }}>{isVi ? 'Lý do' : 'Explanation'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {routerState.history.slice(0, 15).map((dec) => {
                      const selAcctName =
                        dec.selectedAccountName ??
                        (dec.selectedAccountId
                          ? state.aiCore.accounts[dec.selectedAccountId]?.displayName
                          : null) ??
                        (isVi ? 'Không có TK khả dụng' : 'None available');
                      const selModelName =
                        dec.selectedModelName ??
                        (dec.selectedModelId
                          ? state.aiCore.models[dec.selectedModelId]?.officialName
                          : null) ??
                        dec.selectedModelId ??
                        '--';
                      const fromAcctName =
                        dec.fallbackFromAccountName ??
                        (dec.fallbackFromAccountId
                          ? state.aiCore.accounts[dec.fallbackFromAccountId]?.displayName
                          : null);
                      const stratObj = ROUTING_STRATEGIES.find((s) => s.id === dec.strategyUsed);
                      const stratLabel = stratObj
                        ? isVi
                          ? stratObj.labelVi
                          : stratObj.labelEn
                        : dec.strategyUsed;
                      return (
                        <tr key={dec.decisionId} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                          <td className="mono" style={{ padding: '6px', whiteSpace: 'nowrap' }}>
                            {formatResetDateTime(dec.timestamp, tz, state.locale)}
                          </td>
                          <td style={{ padding: '6px', whiteSpace: 'nowrap' }}>{stratLabel}</td>
                          <td className="mono" style={{ padding: '6px' }}>{getModelDisplayName(dec.requestedModelOrAlias, state.aiCore.models)}</td>
                          <td style={{ padding: '6px' }}>
                            <strong>{selAcctName}</strong> → <span className="mono">{selModelName}</span>
                          </td>
                          <td style={{ padding: '6px' }}>
                            {!dec.selectedAccountId ? (
                              <span className="pill pill-amber" style={{ fontSize: 11 }}>
                                {isVi ? 'Tạm dừng' : 'Paused'}
                              </span>
                            ) : dec.fallbackTriggered ? (
                              <span className="pill pill-amber" style={{ fontSize: 11 }}>
                                {isVi
                                  ? `Chuyển từ ${fromAcctName ?? 'TK trước'}`
                                  : `Switched from ${fromAcctName ?? 'previous'}`}
                              </span>
                            ) : (
                              <span className="pill pill-teal" style={{ fontSize: 11 }}>
                                {isVi ? 'Trực tiếp' : 'Direct'}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '6px', fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                            {dec.explanation}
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

            {/* Model Lifecycle Switch: Available Models vs Legacy Models Archive */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  data-testid="catalog-view-available"
                  className={`btn btn-xs ${catalogView === 'available' ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setCatalogView('available')}
                >
                  {isVi ? `Mô hình Khả dụng (${availableModelsCount})` : `Available Models (${availableModelsCount})`}
                </button>
                <button
                  type="button"
                  data-testid="catalog-view-legacy"
                  className={`btn btn-xs ${catalogView === 'legacy' ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setCatalogView('legacy')}
                >
                  {isVi ? `Kho Lưu trữ Legacy (${archivedModelsCount})` : `Legacy Models (${archivedModelsCount})`}
                </button>
              </div>

              {catalogView === 'available' && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    data-testid="lifecycle-filter-available"
                    className={`btn btn-xs ${lifecycleSubFilter === 'available' ? 'btn-secondary' : 'btn-outline'}`}
                    onClick={() => setLifecycleSubFilter('available')}
                  >
                    {isVi ? `Tất cả (${availableModelsCount})` : `All Available (${availableModelsCount})`}
                  </button>
                  <button
                    type="button"
                    data-testid="lifecycle-filter-active"
                    className={`btn btn-xs ${lifecycleSubFilter === 'active' ? 'btn-secondary' : 'btn-outline'}`}
                    onClick={() => setLifecycleSubFilter('active')}
                  >
                    {isVi ? `Active (${activeModelsCount})` : `Active (${activeModelsCount})`}
                  </button>
                  <button
                    type="button"
                    data-testid="lifecycle-filter-deprecated"
                    className={`btn btn-xs ${lifecycleSubFilter === 'deprecated' ? 'btn-secondary' : 'btn-outline'}`}
                    onClick={() => setLifecycleSubFilter('deprecated')}
                  >
                    {isVi ? `Deprecated (${deprecatedModelsCount})` : `Deprecated (${deprecatedModelsCount})`}
                  </button>
                </div>
              )}
            </div>

            {/* Subtle Retirement Recommendations Strip */}
            {catalogView === 'available' && pendingRetirements.length > 0 && (
              <div
                className="inset-panel"
                data-testid="model-retirement-recommendations"
                style={{ display: 'flex', flexDirection: 'column', gap: 6, borderLeft: '3px solid #f59e0b' }}
              >
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#f59e0b' }}>
                  {isVi
                    ? `Đề xuất chuyển thế hệ (${pendingRetirements.length}) — Không tự động ẩn`
                    : `Model Retirement Recommendations (${pendingRetirements.length})`}
                </div>
                {pendingRetirements.slice(0, 3).map((n) => {
                  const oldM = state.aiCore.models[n.oldModelId];
                  const newM = state.aiCore.models[n.successorModelId];
                  if (!oldM || !newM) return null;
                  return (
                    <div
                      key={n.id}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 11 }}
                    >
                      <span style={{ color: 'var(--text-secondary)' }}>
                        <strong>{newM.officialName}</strong>{' '}
                        {isVi ? n.comparison.reasonVi : n.comparison.reasonEn}
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {onArchiveModel && (
                          <button
                            type="button"
                            data-testid={`retire-archive-${n.oldModelId}`}
                            className="btn btn-xs btn-outline"
                            onClick={() => onArchiveModel(n.oldModelId)}
                          >
                            {isVi ? 'Lưu trữ bản cũ' : 'Archive Old Model'}
                          </button>
                        )}
                        {onKeepDeprecatedModel && (
                          <button
                            type="button"
                            data-testid={`retire-keep-${n.oldModelId}`}
                            className="btn btn-xs btn-outline"
                            onClick={() => onKeepDeprecatedModel(n.oldModelId)}
                          >
                            {isVi ? 'Giữ lại' : 'Keep Available'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <label
                data-shortcut-search-scope="true"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, border: '1px solid var(--border-soft)', borderRadius: 8, padding: '4px 8px', background: 'var(--surface-input)' }}
              >
                <Search size={13} color="var(--text-secondary)" />
                <input
                  ref={catalogSearchRef}
                  type="text"
                  data-shortcut-search-input="true"
                  data-testid="ai-catalog-search-input"
                  placeholder={isVi ? 'Tìm model, family, developer...' : 'Search model, family, dev...'}
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && catalogSearch.length > 0) {
                      e.preventDefault();
                      e.stopPropagation();
                      setCatalogSearch('');
                    }
                  }}
                  style={{ border: 'none', outline: 'none', fontSize: 12, width: 185, background: 'transparent', color: 'var(--text-primary)' }}
                />
              </label>

              <select
                aria-label="Developer filter"
                value={devFilter}
                onChange={(e) => setDevFilter(e.target.value)}
                style={{ fontSize: 12, padding: '5px 8px', borderRadius: 8, border: '1px solid var(--border-soft)', background: 'white' }}
              >
                <option value="all">
                  {isDemoEdition()
                    ? isVi
                      ? 'Nhà phát triển Demo'
                      : 'Demo Catalog Developers'
                    : isVi
                    ? 'Tất cả Nhà phát triển (14+)'
                    : 'All Developers (14+)'}
                </option>
                {Object.values(MODEL_DEVELOPERS)
                  .filter((dev) => !isDemoEdition() || isDemoProviderVisibleInStore(dev.id))
                  .map((dev) => (
                    <option key={dev.id} value={dev.id}>
                      {dev.name} ({dev.country})
                      {isDemoEdition() && !isDemoProviderAllowed(dev.id)
                        ? ` — ${DEMO_UNAVAILABLE_LABEL}`
                        : ''}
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
                      <th style={{ padding: '4px 6px' }}>{isVi ? 'Giá / 1M (In / Cache / Out)' : 'Price / 1M (In / Cache / Out)'}</th>
                      <th style={{ padding: '4px 6px' }}>Code / Rsn / Spd</th>
                      <th style={{ padding: '4px 6px' }}>Modalities</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparedModels.map((m) => (
                      <tr key={m.id} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                        <td style={{ padding: '4px 6px' }}><strong>{m.officialName || m.displaySlug || m.id}</strong></td>
                        <td className="mono" style={{ padding: '4px 6px' }}>
                          {MODEL_DEVELOPERS[m.developerId ?? m.originId]?.name ?? 'AI Lab'} /{' '}
                          {SERVING_PLATFORMS[m.servingPlatformId]?.name ?? 'Direct API'}
                        </td>
                        <td className="mono" style={{ padding: '4px 6px' }}>{formatCompactTokens(m.contextWindow, state.locale)} / {formatCompactTokens(m.maxOutputTokens, state.locale)}</td>
                        <td className="mono" style={{ padding: '4px 6px' }}>
                          {!m.pricing || m.pricing.pricingStatus === 'unknown'
                            ? 'Unknown'
                            : `${formatUsdCost(m.pricing.standardInputPerMillion, state.locale)} / ${m.pricing.cachedInputPerMillion != null ? formatUsdCost(m.pricing.cachedInputPerMillion, state.locale) : '-'} / ${formatUsdCost(m.pricing.outputPerMillion, state.locale)}`}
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
              {filteredModels.length === 0 ? (
                <div className="inset-panel" style={{ gridColumn: '1 / -1', fontSize: 12, color: 'var(--text-muted)' }}>
                  {catalogView === 'legacy'
                    ? isVi
                      ? 'Chưa có mô hình nào trong Kho lưu trữ Legacy.'
                      : 'No models are currently archived in Legacy Models.'
                    : isVi
                    ? 'Không tìm thấy mô hình phù hợp bộ lọc.'
                    : 'No models match the active filters.'}
                </div>
              ) : (
                filteredModels.map((m) => {
                  const isSelectedCompare = compareIds.includes(m.id);
                  const modelDemoLocked =
                    isDemoEdition() &&
                    !isDemoModelAllowed(m.id, m.developerId ?? m.originId);
                  const lcState = getModelLc(m.id);
                  const lcRec = state.aiCore.modelLifecycle?.[m.id];
                  const succId = lcRec?.recommendedSuccessorId ?? m.recommendedSuccessorId;
                  const succName = succId ? state.aiCore.models[succId]?.officialName ?? succId : null;
                  return (
                    <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <ModelSpecCard
                        model={m}
                        locale={state.locale}
                        selected={isSelectedCompare && !modelDemoLocked}
                        demoLocked={modelDemoLocked}
                        lifecycleState={lcState}
                        successorName={succName}
                        onSelect={() => toggleCompareModel(m.id)}
                        compact
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontSize: 10.5, color: 'var(--text-muted)', padding: '0 4px' }}>
                        <span className="mono">
                          v{m.version}
                          {m.releaseDay ? ` · Rel D${m.releaseDay}` : ''}
                          {catalogView === 'legacy' && (lcRec?.archivedAtDay ?? m.archivedAtDay)
                            ? ` · Arch D${lcRec?.archivedAtDay ?? m.archivedAtDay}`
                            : ''}
                        </span>
                        {catalogView === 'legacy' ? (
                          onRestoreModel && (
                            <button
                              type="button"
                              data-testid={`restore-model-${m.id}`}
                              className="btn btn-xs btn-dev-primary"
                              onClick={() => onRestoreModel(m.id)}
                            >
                              {isVi ? 'Khôi phục' : 'Restore'}
                            </button>
                          )
                        ) : (
                          onArchiveModel && !modelDemoLocked && (
                            <button
                              type="button"
                              data-testid={`archive-model-${m.id}`}
                              className="btn btn-xs btn-outline"
                              onClick={() => onArchiveModel(m.id)}
                            >
                              {isVi ? 'Lưu trữ' : 'Archive'}
                            </button>
                          )
                        )}
                      </div>
                      {catalogView === 'legacy' && (lcRec?.archivalReasonEn || m.archivalReasonEn) && (
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', padding: '0 4px' }}>
                          {isVi
                            ? lcRec?.archivalReasonVi ?? m.archivalReasonVi
                            : lcRec?.archivalReasonEn ?? m.archivalReasonEn}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
