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
  Sparkles,
  Star,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DEMO_MAX_LAUNCHED_PRODUCTS,
  getDemoLaunchesCompleted,
  isDemoEdition,
} from '../core/demo';
import { getDict } from '../i18n';
import { formatCompactTokens, formatCurrency, formatNumber } from '../i18n/format';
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

interface CashGainPopup {
  id: number;
  amountUsd: number;
}

interface TopBarProps {
  state: GameState;
  selectedAccountId?: string | null;
  onSelectAccount?: (accountId: string) => void;
  onToggleSound: () => void;
  onToggleLocale: (locale: Locale) => void;
  onRequestReset?: () => void;
  onOpenAiQuota: () => void;
  onOpenFinancialLedger?: () => void;
  onOpenPauseMenu?: () => void;
  onOpenGuide?: (topicId?: GuideTopicId) => void;
  onReopenDemoEnding?: () => void;
  uiTheme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export const TopBar = memo(function TopBar({
  state,
  selectedAccountId,
  onToggleSound,
  onToggleLocale,
  onOpenAiQuota,
  onOpenFinancialLedger,
  onOpenPauseMenu,
  onOpenGuide,
  onReopenDemoEnding,
  uiTheme = 'light',
  onToggleTheme,
}: TopBarProps) {
  const d = getDict(state.locale);
  const isVi = state.locale === 'vi';
  const prevMoneyRef = useRef<number>(state.money);
  const popupSeqRef = useRef<number>(1);
  const [cashPopups, setCashPopups] = useState<CashGainPopup[]>([]);

  useEffect(() => {
    const prev = prevMoneyRef.current;
    const delta = Math.round((state.money - prev) * 100) / 100;
    prevMoneyRef.current = state.money;
    if (delta > 0.01) {
      const id = popupSeqRef.current++;
      setCashPopups((list) => [...list.slice(-3), { id, amountUsd: delta }]);
      const timer = window.setTimeout(() => {
        setCashPopups((list) => list.filter((p) => p.id !== id));
      }, 1450);
      return () => window.clearTimeout(timer);
    }
  }, [state.money]);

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

  const sessRemaining = canonical?.quota.sessionRemainingTokens ?? 0;
  const sessTotal = canonical?.quota.sessionTotalTokens ?? 0;
  const wkRemaining = canonical?.quota.weeklyRemainingTokens ?? 0;
  const wkTotal = canonical?.quota.weeklyTotalTokens ?? 0;
  const sessPct = sessTotal > 0 ? Math.round((sessRemaining / sessTotal) * 100) : 0;
  const sessReset = canonical?.quota.sessionResetAt ?? null;
  const sessDiag =
    sessReset && sessReset > quotaNowMs
      ? formatResetDiagnostics(sessReset, quotaNowMs, state.locale)
      : null;

  const isAiBlocked = Boolean(canonical && !canonical.eligible);
  const isAiWarn = Boolean(
    canonical &&
      canonical.eligible &&
      (sessPct <= 20 || canonical.credit.creditStatus === 'low')
  );

  const aiTooltip = selectedAccount && canonical
    ? [
        `${providerName} · ${selectedAccount.displayName} (${planName})`,
        `5h: ${formatNumber(sessRemaining, state.locale)} / ${formatNumber(sessTotal, state.locale)}${sessDiag ? ` (↻ ${sessDiag.countdownLabel})` : ''}`,
        `Weekly: ${formatNumber(wkRemaining, state.locale)} / ${formatNumber(wkTotal, state.locale)}`,
        canonical.credit.isPaygApi
          ? `API Credit: $${(canonical.credit.prepaidCreditBalanceUsd ?? 0).toFixed(2)}${
              canonical.restrictions.monthlySpendingCapUsd !== null
                ? ` · Cap $${canonical.restrictions.spentThisPeriodUsd.toFixed(0)}/$${canonical.restrictions.monthlySpendingCapUsd}`
                : ''
            }`
          : null,
        isAiBlocked
          ? `${isVi ? 'Chặn' : 'Blocked'}: ${isVi ? canonical.statusBadgeVi : canonical.statusBadgeEn}`
          : null,
      ]
        .filter(Boolean)
        .join('\n')
    : isVi
    ? 'Mở Quản lý Tài khoản & Mô hình AI'
    : 'Open AI Accounts & Models';

  const energyPct = Math.max(0, Math.min(100, state.calendar.energy));
  const energyLow = energyPct < 25;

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
            <span className="mono">{state.reputation}</span>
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
                        ? isVi
                          ? 'Mở lại màn hình Hoàn thành Demo & Wishlist'
                          : 'Reopen Demo Ending & Wishlist'
                        : isVi
                        ? `Sản phẩm đã phát hành trong Demo: ${launched}/${DEMO_MAX_LAUNCHED_PRODUCTS}`
                        : `Demo products launched: ${launched}/${DEMO_MAX_LAUNCHED_PRODUCTS}`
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
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            data-testid="hud-balance-btn"
            className="resource-chip resource-chip-btn"
            onClick={onOpenFinancialLedger}
            title={
              isVi
                ? 'Mở Sổ cái Tài chính & Báo cáo Dòng tiền'
                : 'Open Financial Ledger & Cash Flow'
            }
          >
            <DollarSign size={13} color="#4ADE80" />
            <div style={{ textAlign: 'left' }}>
              <div className="resource-label">{d.hud.balance}</div>
              <div className="resource-value mono">
                {formatCurrency(state.money, state.locale)}
              </div>
            </div>
          </button>

          {cashPopups.length > 0 && (
            <div className="cash-gain-stack" aria-live="polite">
              {cashPopups.map((popup) => (
                <span key={popup.id} className="cash-gain-fx mono">
                  +{formatCurrency(popup.amountUsd, state.locale)}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Single Unified AI Capacity Indicator (detailed breakdown on hover / click) */}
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
                : 'AI Capacity'}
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
                ? isVi
                  ? 'Chưa kích hoạt'
                  : 'No Plan'
                : isAiBlocked
                ? isVi
                  ? canonical.statusBadgeVi
                  : canonical.statusBadgeEn
                : `${formatCompactTokens(sessRemaining, state.locale)}/${formatCompactTokens(sessTotal, state.locale)}${
                    canonical.credit.isPaygApi
                      ? ` · $${(canonical.credit.prepaidCreditBalanceUsd ?? 0).toFixed(0)}`
                      : ` · ${sessPct}%`
                  }`}
            </div>
          </div>
        </button>

        {/* Energy Meter with compact visual bar */}
        <div
          className="resource-chip"
          title={isVi ? 'Năng lượng cá nhân (hồi phục khi nghỉ hoặc ngủ)' : 'Personal Energy (restored by resting or sleeping)'}
        >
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

      {/* Zone 3: Clean Utility Controls (Guide · Language · Audio · Menu) */}
      <div className="hud-mini-actions">
        {onOpenGuide && (
          <button
            type="button"
            data-testid="hud-guide-btn"
            className="btn btn-outline btn-sm"
            onClick={() => onOpenGuide()}
            title={isVi ? 'Mở Trung tâm Hướng dẫn & Chế độ Cầm tay chỉ việc' : 'Open Guide Center & Interactive Walkthroughs'}
            style={{ height: 30, padding: '0 10px', gap: 5, fontSize: 11.5 }}
          >
            <HelpCircle size={13} color="var(--status-info)" />
            <span>{isVi ? 'Hướng dẫn' : 'Guide'}</span>
          </button>
        )}

        <div className="speed-group" role="group" aria-label="Language">
          {(['vi', 'en'] as const).map((loc) => (
            <button
              key={loc}
              type="button"
              className={`speed-btn ${state.locale === loc ? 'active' : ''}`}
              onClick={() => onToggleLocale(loc)}
            >
              {loc.toUpperCase()}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn-icon"
          onClick={onToggleSound}
          aria-label={state.soundEnabled ? d.hud.muteSound : d.hud.enableSound}
          title={state.soundEnabled ? d.hud.muteSound : d.hud.enableSound}
        >
          {state.soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>

        {onToggleTheme && (
          <button
            type="button"
            className="btn-icon"
            data-testid="hud-theme-toggle-btn"
            onClick={onToggleTheme}
            aria-label={
              uiTheme === 'dark'
                ? isVi
                  ? 'Chuyển sang giao diện Sáng'
                  : 'Switch to Light Mode'
                : isVi
                ? 'Chuyển sang giao diện Tối'
                : 'Switch to Dark Mode'
            }
            title={
              uiTheme === 'dark'
                ? isVi
                  ? 'Giao diện Tối · Bấm để chuyển sang Sáng'
                  : 'Dark Mode · Click for Light Mode'
                : isVi
                ? 'Giao diện Sáng · Bấm để chuyển sang Tối'
                : 'Light Mode · Click for Dark Mode'
            }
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
            aria-label={isVi ? 'Menu Tạm Dừng (Esc)' : 'Pause Menu (Esc)'}
            title={isVi ? 'Menu Tạm Dừng (Esc)' : 'Pause Menu (Esc)'}
          >
            <Menu size={14} />
          </button>
        )}
      </div>
    </header>
  );
});
