import { memo, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Building2,
  Cpu,
  DollarSign,
  HelpCircle,
  Menu,
  Moon,
  Newspaper,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react';
import {
  DEMO_MAX_LAUNCHED_PRODUCTS,
  getDemoLaunchesCompleted,
  isDemoEdition,
} from '../core/demo';
import {
  getDict,
  getUi,
  interpolate,
  isVietnameseLocale,
  normalizeLocale,
} from '../i18n';
import { formatCompactTokens, formatCurrency, formatExactCurrency, formatNumber } from '../i18n/format';
import { getUnreadNewsCount } from '../core/economy/newsVisibility';
import {
  PROVIDER_REGISTRY,
  SUBSCRIPTION_PLAN_REGISTRY,
  formatResetDiagnostics,
  getAccountCanonicalStatus,
  getEffectiveQuotaClockMs,
} from '../core/ai';
import type { GuideTopicId } from '../core/guide/types';
import { Locale } from '../i18n/types';
import { GameState } from '../types/game';
import {
  formatComboForDisplay,
  getEffectivePrimaryCombo,
  shortcutManager,
} from '../core/shortcuts';

interface CashDeltaPopup {
  id: number;
  amountUsd: number;
}

interface TopBarProps {
  state: GameState;
  selectedAccountId?: string | null;
  onSelectAccount?: (accountId: string) => void;
  onToggleSound?: () => void;
  onToggleLocale?: (locale: Locale) => void;
  onRequestReset?: () => void;
  onOpenAiQuota: () => void;
  onOpenFinancialLedger?: () => void;
  onOpenFinancialDistress?: () => void;
  onOpenPauseMenu?: () => void;
  onOpenGuide?: (topicId?: GuideTopicId) => void;
  onOpenEconomyNews?: () => void;
  newsOpen?: boolean;
  onReopenDemoEnding?: () => void;
  uiTheme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export const TopBar = memo(function TopBar({
  state,
  selectedAccountId,
  onOpenAiQuota,
  onOpenFinancialLedger,
  onOpenFinancialDistress,
  onOpenPauseMenu,
  onOpenGuide,
  onOpenEconomyNews,
  newsOpen = false,
  onReopenDemoEnding,
  uiTheme = 'light',
  onToggleTheme,
}: TopBarProps) {
  const activeLocale = normalizeLocale(state.locale);
  const d = getDict(activeLocale);
  const ui = getUi(activeLocale);
  const tb = ui.topBar;
  const isVi = isVietnameseLocale(activeLocale);
  const prevMoneyRef = useRef<number>(state.money);
  const prevTxCountRef = useRef<number>(state.financialLedger?.transactions?.length ?? 0);
  const popupSeqRef = useRef<number>(1);
  const popupTimersRef = useRef<Set<number>>(new Set());
  const [cashPopups, setCashPopups] = useState<CashDeltaPopup[]>([]);

  useEffect(() => {
    return () => {
      popupTimersRef.current.forEach((tid) => window.clearTimeout(tid));
      popupTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const prev = prevMoneyRef.current;
    const prevTxCount = prevTxCountRef.current;
    const nextTxCount = state.financialLedger?.transactions?.length ?? 0;
    const delta = Math.round((state.money - prev) * 100) / 100;
    prevMoneyRef.current = state.money;
    prevTxCountRef.current = nextTxCount;

    // Suppress spurious delta popup when resetting to a brand-new run (ledger cleared)
    if (nextTxCount === 0 && prevTxCount > 0) {
      setCashPopups([]);
      return;
    }

    if (Math.abs(delta) > 0.01) {
      const id = popupSeqRef.current++;
      setCashPopups((list) => [...list.slice(-3), { id, amountUsd: delta }]);
      const timer = window.setTimeout(() => {
        popupTimersRef.current.delete(timer);
        setCashPopups((list) => list.filter((p) => p.id !== id));
      }, 1750);
      popupTimersRef.current.add(timer);
    }
  }, [state.money, state.financialLedger?.transactions?.length]);

  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock?.simEpochMs ?? Date.UTC(2026, 5, 1, 8, 0)
  );
  const activeAccounts = Object.values(state.aiCore?.accounts ?? {}).filter(
    (a) => !a.removedAt && a.status === 'active' && a.subscriptionActive
  );
  const selectedAccount =
    activeAccounts.find((a) => a.id === selectedAccountId) ?? activeAccounts[0] ?? null;

  const canonical = selectedAccount
    ? getAccountCanonicalStatus(state.aiCore, selectedAccount.id, quotaNowMs)
    : null;
  const activeSub =
    selectedAccount?.subscriptionInstanceId
      ? state.aiCore?.subscriptions?.[selectedAccount.subscriptionInstanceId]
      : undefined;
  const providerName = selectedAccount
    ? PROVIDER_REGISTRY[selectedAccount.providerId]?.name ?? selectedAccount.providerId
    : '';
  const planName = activeSub
    ? SUBSCRIPTION_PLAN_REGISTRY[activeSub.planId]?.name ?? activeSub.planId
    : '';

  const isPaygSelected = Boolean(canonical?.credit.isPaygApi);
  const sessRemaining = canonical?.quota.sessionRemainingTokens ?? 0;
  const sessTotal = canonical?.quota.sessionTotalTokens ?? 0;
  const wkRemaining = canonical?.quota.weeklyRemainingTokens ?? 0;
  const wkTotal = canonical?.quota.weeklyTotalTokens ?? 0;
  const sessPct = !isPaygSelected && sessTotal > 0 ? Math.round((sessRemaining / sessTotal) * 100) : 100;
  const sessReset = canonical?.quota.sessionResetAt ?? null;
  const sessDiag =
    !isPaygSelected && sessReset && sessReset > quotaNowMs
      ? formatResetDiagnostics(sessReset, quotaNowMs, activeLocale)
      : null;

  const isAiBlocked = Boolean(canonical && !canonical.eligible);
  const isAiWarn = Boolean(
    canonical &&
      canonical.eligible &&
      ((!isPaygSelected && sessPct <= 20) || canonical.credit.creditStatus === 'low')
  );

  const ab = ui.aiBilling;
  const billingModelLabel = (() => {
    switch (canonical?.billingProfile?.providerBillingModel) {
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
  })();

  const aiTooltip = selectedAccount && canonical
    ? [
        `${providerName} · ${selectedAccount.displayName} (${planName})`,
        isPaygSelected
          ? `${billingModelLabel}${
              canonical.billingProfile
                ? ` · ${isVi ? canonical.billingProfile.usageTierNameVi : canonical.billingProfile.usageTierNameEn}`
                : ''
            }`
          : `5h: ${formatNumber(sessRemaining, activeLocale)} / ${formatNumber(sessTotal, activeLocale)}${sessDiag ? ` (↻ ${sessDiag.countdownLabel})` : ''}`,
        !isPaygSelected
          ? `${ui.common.week}: ${formatNumber(wkRemaining, activeLocale)} / ${formatNumber(wkTotal, activeLocale)}`
          : `${tb.apiCreditLabel}: ${formatCurrency(canonical.credit.prepaidCreditBalanceUsd ?? 0, activeLocale, { preserveCents: true })}${
              canonical.restrictions.monthlySpendingCapUsd !== null
                ? ` · ${tb.capLabel} ${formatCurrency(canonical.restrictions.spentThisPeriodUsd, activeLocale)}/${formatCurrency(canonical.restrictions.monthlySpendingCapUsd, activeLocale)}`
                : ''
            }`,
        isPaygSelected && canonical.rateLimits
          ? `${ab.rateLimitsLabel}: RPM ${canonical.rateLimits.rpmUsed}/${canonical.rateLimits.rpmLimit}${
              canonical.rateLimits.rpdLimit !== null
                ? ` · RPD ${canonical.rateLimits.rpdUsed}/${canonical.rateLimits.rpdLimit}`
                : ''
            }`
          : null,
        isAiBlocked
          ? `${tb.blockedPrefix}: ${isVi ? canonical.statusBadgeVi : canonical.statusBadgeEn}`
          : null,
      ]
        .filter(Boolean)
        .join('\n')
    : tb.openAiTooltip;

  const energyPct = Math.max(0, Math.min(100, state.calendar.energy));
  const energyLow = energyPct < 25;

  const shortcutOverrides = shortcutManager.getOverrides();
  const financeKeyHint = getEffectivePrimaryCombo('nav.finance', shortcutOverrides);
  const guideKeyHint = getEffectivePrimaryCombo('nav.guide', shortcutOverrides);
  const escKeyHint = getEffectivePrimaryCombo('nav.escape', shortcutOverrides);
  const withKey = (text: string, combo: string | null) =>
    combo ? `${text} (${formatComboForDisplay(combo)})` : text;

  return (
    <header className="hud-top-bar hud-glass" data-testid="hud-top-bar">
      {/* Zone 1: Compact Studio Identity */}
      <div className="brand-cluster">
        <div className="brand-mark" aria-hidden="true">
          <Sparkles size={14} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="brand-title">{state.studioName}</div>
          <div className="brand-sub-row">
            <Building2 size={10} color="var(--text-muted)" />
            <span>{d.tiers[state.studioTier]}</span>
            <span aria-hidden="true">·</span>
            <Star size={10} color="#F59E0B" />
            <span className="mono">{formatNumber(state.reputation, activeLocale)}</span>
            {isDemoEdition() && (() => {
              const launched = getDemoLaunchesCompleted(state);
              const done = Boolean(state.demoState?.demoCompleted);
              return (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    data-testid="hud-demo-pill"
                    className={`pill mono ${done ? 'pill-amber' : 'pill-teal'}`}
                    style={{
                      fontSize: 10,
                      padding: '1px 7px',
                      cursor: done && onReopenDemoEnding ? 'pointer' : 'default',
                      fontWeight: 800,
                    }}
                    onClick={done && onReopenDemoEnding ? onReopenDemoEnding : undefined}
                    title={
                      done
                        ? tb.demoReopenTooltip
                        : interpolate(tb.demoProgressTooltip, {
                            launched,
                            max: DEMO_MAX_LAUNCHED_PRODUCTS,
                          })
                    }
                  >
                    DEMO {launched}/{DEMO_MAX_LAUNCHED_PRODUCTS}{done ? ' ✓' : ''}
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Zone 2: Consolidated Core Macro Metrics (Cash · AI Capacity · Energy) */}
      <div className="hud-resource-group">
        {/* Cash Balance */}
        {(() => {
          const isNegativeBalance = state.money < 0;
          const distressDays = state.financialDistress?.isInDistress
            ? state.financialDistress.consecutiveNegativeDays
            : 0;
          return (
            <div className="hud-balance-anchor" data-testid="hud-balance-anchor">
              <button
                type="button"
                data-testid="hud-balance-btn"
                className={`resource-chip resource-chip-btn resource-chip-balance${
                  isNegativeBalance ? ' resource-chip-danger' : ''
                }`}
                onClick={onOpenFinancialLedger}
                title={`${withKey(tb.openLedgerTooltip, financeKeyHint)} (${formatExactCurrency(state.money, activeLocale)})`}
              >
                {isNegativeBalance ? (
                  <AlertTriangle size={13} color="var(--status-danger)" />
                ) : (
                  <DollarSign size={13} color="#4ADE80" />
                )}
                <div className="hud-balance-text-col">
                  <div className="resource-label">{d.hud.balance}</div>
                  <div className="hud-balance-value-wrap" data-testid="hud-balance-value-wrap">
                    <div
                      data-testid="hud-balance-value"
                      className={`resource-value mono${
                        isNegativeBalance ? ' resource-value-negative' : ''
                      }`}
                      title={formatExactCurrency(state.money, activeLocale)}
                    >
                      {formatCurrency(state.money, activeLocale)}
                    </div>
                    {cashPopups.length > 0 && (
                      <div
                        className="cash-gain-stack"
                        data-testid="hud-cash-feedback-stack"
                        aria-live="polite"
                      >
                        {cashPopups.map((popup) => {
                          const isGain = popup.amountUsd >= 0;
                          return (
                            <span
                              key={popup.id}
                              data-testid={isGain ? 'hud-cash-gain-fx' : 'hud-cash-loss-fx'}
                              className={`cash-gain-fx mono${isGain ? '' : ' cash-loss-fx'}`}
                            >
                              {isGain
                                ? `+${formatCurrency(popup.amountUsd, activeLocale)}`
                                : `-${formatCurrency(Math.abs(popup.amountUsd), activeLocale)}`}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </button>
              {isNegativeBalance && onOpenFinancialDistress && (
                <button
                  type="button"
                  data-testid="hud-distress-alert-btn"
                  className="hud-distress-badge mono"
                  onClick={onOpenFinancialDistress}
                  title={tb.openLedgerTooltip}
                >
                  !{distressDays > 0 ? ` D${distressDays}` : ''}
                </button>
              )}
            </div>
          );
        })()}

        {/* Single Unified AI Capacity Indicator */}
        <button
          type="button"
          data-testid="hud-ai-capacity-btn"
          className="resource-chip resource-chip-btn"
          onClick={onOpenAiQuota}
          title={aiTooltip}
          style={
            isAiBlocked
              ? {
                  borderColor: 'var(--status-danger-border)',
                  background: 'var(--status-danger-bg)',
                }
              : undefined
          }
        >
          {isAiBlocked ? (
            <AlertTriangle size={13} color="var(--status-danger)" />
          ) : (
            <Cpu size={13} color={isAiWarn ? 'var(--status-warning)' : 'var(--status-info)'} />
          )}
          <div style={{ textAlign: 'left' }}>
            <div className="resource-label">
              {selectedAccount
                ? `AI · ${providerName}${activeAccounts.length > 1 ? ` (${activeAccounts.length})` : ''}`
                : tb.aiCapacityLabel}
            </div>
            <div
              className="resource-value mono"
              style={{
                fontSize: 11.5,
                color: isAiBlocked
                  ? 'var(--status-danger-text)'
                  : isAiWarn
                  ? 'var(--status-warning-text)'
                  : 'var(--text-primary)',
              }}
            >
              {!selectedAccount || !canonical
                ? tb.noPlanLabel
                : isAiBlocked
                ? isVi
                  ? canonical.statusBadgeVi
                  : canonical.statusBadgeEn
                : isPaygSelected
                ? `API · ${formatCurrency(canonical.credit.prepaidCreditBalanceUsd ?? 0, activeLocale)}${
                    canonical.billingProfile
                      ? ` · T${canonical.billingProfile.usageTierLevel}`
                      : ''
                  }`
                : `${formatCompactTokens(sessRemaining, activeLocale)}/${formatCompactTokens(sessTotal, activeLocale)} · ${sessPct}%`}
            </div>
          </div>
        </button>

        {/* Energy Meter with compact visual bar */}
        <div className="resource-chip" title={tb.energyTooltip}>
          <BatteryCharging size={13} color={energyLow ? 'var(--status-danger)' : 'var(--primary-accent)'} />
          <div style={{ minWidth: 62 }}>
            <div className="resource-label" style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
              <span>{d.hud.energy}</span>
              <span className="mono" style={{ color: energyLow ? 'var(--status-danger-text)' : 'var(--text-primary)', fontWeight: 700 }}>
                {energyPct}%
              </span>
            </div>
            <div
              style={{
                height: 4,
                borderRadius: 99,
                background: 'var(--surface-recessed)',
                overflow: 'hidden',
                marginTop: 3,
              }}
            >
              <div
                style={{
                  width: `${energyPct}%`,
                  height: '100%',
                  background: energyLow ? 'var(--status-danger)' : 'var(--primary-accent)',
                  borderRadius: 99,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Zone 3: Clean Utility Controls (News · Guide · Theme · Menu) */}
      <div className="hud-mini-actions">
        {!isDemoEdition() && onOpenEconomyNews && (() => {
          const unreadCount = getUnreadNewsCount(state);
          return (
            <button
              type="button"
              data-testid="hud-news-btn"
              aria-pressed={newsOpen}
              className={`hud-news-btn${newsOpen ? ' is-active' : unreadCount > 0 ? ' has-unread' : ''}`}
              onClick={onOpenEconomyNews}
              title={isVi ? 'Trung tâm Tin tức & Thị trường' : 'News Center & Market Events'}
            >
              <Newspaper size={14} />
              <span>{isVi ? 'Tin tức' : 'News'}</span>
              {unreadCount > 0 && (
                <span className="hud-news-badge mono" data-testid="hud-news-unread-badge">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })()}

        {onOpenGuide && (
          <button
            type="button"
            data-testid="hud-guide-btn"
            className="btn btn-outline btn-sm"
            onClick={() => onOpenGuide()}
            title={withKey(tb.guideTooltip, guideKeyHint)}
            style={{ height: 30, padding: '0 10px', gap: 5, fontSize: 11.5 }}
          >
            <HelpCircle size={13} color="var(--status-info)" />
            <span>{tb.guideBtn}</span>
          </button>
        )}

        {onToggleTheme && (
          <button
            type="button"
            className="btn-icon"
            data-testid="hud-theme-toggle-btn"
            onClick={onToggleTheme}
            aria-label={uiTheme === 'dark' ? tb.switchLight : tb.switchDark}
            title={uiTheme === 'dark' ? tb.switchLight : tb.switchDark}
          >
            {uiTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        )}

        {onOpenPauseMenu && (
          <button
            type="button"
            className="btn-icon"
            data-testid="hud-pause-menu-btn"
            onClick={onOpenPauseMenu}
            aria-label={tb.pauseMenuTooltip}
            title={withKey(tb.pauseMenuTooltip, escKeyHint)}
          >
            <Menu size={14} />
          </button>
        )}
      </div>
    </header>
  );
});
