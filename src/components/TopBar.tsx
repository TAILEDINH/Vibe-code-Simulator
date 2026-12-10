import { memo } from 'react';
import {
  BatteryCharging,
  Building2,
  Cpu,
  DollarSign,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getDict } from '../i18n';
import { formatCompactTokens, formatCurrency, formatNumber } from '../i18n/format';
import {
  GAME_CLOCK_TIMEZONE,
  PROVIDER_REGISTRY,
  SUBSCRIPTION_PLAN_REGISTRY,
  formatResetDiagnostics,
  getAccountQuotaStatus,
  getEffectiveQuotaClockMs,
} from '../core/ai';
import { Locale } from '../i18n/types';
import { GameState } from '../types/game';

interface TopBarProps {
  state: GameState;
  selectedAccountId?: string | null;
  onSelectAccount?: (accountId: string) => void;
  onToggleSound: () => void;
  onToggleLocale: (locale: Locale) => void;
  onRequestReset: () => void;
  onOpenAiQuota: () => void;
}

export const TopBar = memo(function TopBar({
  state,
  selectedAccountId,
  onSelectAccount,
  onToggleSound,
  onToggleLocale,
  onRequestReset,
  onOpenAiQuota,
}: TopBarProps) {
  const d = getDict(state.locale);
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock?.simEpochMs ?? Date.UTC(2026, 5, 1, 8, 0)
  );
  const _tz = GAME_CLOCK_TIMEZONE;
  void _tz;
  const activeAccounts = Object.values(state.aiCore?.accounts ?? {}).filter(
    (a) => !a.removedAt && a.status === 'active' && a.subscriptionActive
  );
  const selectedAccount =
    activeAccounts.find((a) => a.id === selectedAccountId) ?? activeAccounts[0] ?? null;
  const acctQuota = selectedAccount
    ? getAccountQuotaStatus(state.aiCore, selectedAccount.id, quotaNowMs)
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
  const modelName = activeSub?.selectedModelId ?? '--';

  const sessRemaining = acctQuota?.fiveHour.quotaRemaining ?? 0;
  const sessUnconsumed = acctQuota?.fiveHour.quotaUnconsumed ?? sessRemaining;
  const sessReserved = acctQuota?.fiveHour.quotaReserved ?? 0;
  const sessLimit = acctQuota?.fiveHour.quotaTotal ?? 0;
  const sessStatus = acctQuota?.fiveHour.status ?? 'healthy';
  const sessReset = acctQuota?.fiveHour.resetAt ?? null;
  const wkRemaining = acctQuota?.weekly.quotaRemaining ?? 0;
  const wkUnconsumed = acctQuota?.weekly.quotaUnconsumed ?? wkRemaining;
  const wkReserved = acctQuota?.weekly.quotaReserved ?? 0;
  const wkLimit = acctQuota?.weekly.quotaTotal ?? 0;
  const wkStatus = acctQuota?.weekly.status ?? 'healthy';
  const wkReset = acctQuota?.weekly.resetAt ?? null;

  const sessDiag =
    sessReset && sessReset > quotaNowMs
      ? formatResetDiagnostics(sessReset, quotaNowMs, state.locale)
      : null;
  const wkDiag =
    wkReset && wkReset > quotaNowMs
      ? formatResetDiagnostics(wkReset, quotaNowMs, state.locale)
      : null;

  return (
    <header className="hud-top-bar hud-glass">
      {/* Studio Identity & Tier */}
      <div className="brand-cluster">
        <div className="brand-mark" aria-hidden="true">
          <Sparkles size={15} />
        </div>
        <div>
          <div className="brand-title">{state.studioName}</div>
          <div className="brand-sub-row">
            <Building2 size={10} color="var(--sage-dark)" />
            <span>{d.tiers[state.studioTier]}</span>
            <span>•</span>
            <Star size={10} color="var(--amber-dark)" />
            <span className="mono">{state.reputation}</span>
          </div>
        </div>
      </div>

      {/* Essential Survival & Studio Resources */}
      <div className="hud-resource-group">
        <div className="resource-chip">
          <DollarSign size={13} color="var(--teal-dark)" />
          <div>
            <div className="resource-label">{d.hud.balance}</div>
            <div className="resource-value mono">
              {formatCurrency(state.money, state.locale)}
            </div>
          </div>
        </div>

        {/* Active Selected Account + Synchronized Quota Pools */}
        {selectedAccount ? (
          <>
            {activeAccounts.length > 1 && (
              <div className="resource-chip" style={{ padding: '3px 7px' }}>
                <select
                  aria-label={state.locale === 'vi' ? 'Chọn tài khoản AI' : 'Select AI Account'}
                  value={selectedAccount.id}
                  onChange={(e) => onSelectAccount?.(e.target.value)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    fontSize: 11,
                    fontWeight: 700,
                    color: 'var(--ink-primary)',
                    maxWidth: 148,
                    cursor: 'pointer',
                  }}
                >
                  {activeAccounts.map((acc) => {
                    const pName = PROVIDER_REGISTRY[acc.providerId]?.name ?? acc.providerId;
                    return (
                      <option key={acc.id} value={acc.id}>
                        {pName} • {acc.displayName}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            <button
              type="button"
              className="resource-chip resource-chip-btn"
              onClick={onOpenAiQuota}
              title={`${providerName} • ${selectedAccount.displayName} (${planName}) • Model: ${modelName}\n${d.aiCore.sessionPanelTitle}: ${formatNumber(sessUnconsumed, state.locale)} / ${formatNumber(sessLimit, state.locale)}${sessReserved > 0 ? ` (${state.locale === 'vi' ? 'Đang giữ chỗ' : 'Reserved'}: ${formatNumber(sessReserved, state.locale)})` : ''}${sessDiag ? ` (${d.aiCore.sessionResetAtLabel} ${sessDiag.nextResetLabel} • ${sessDiag.countdownLabel})` : ''}`}
            >
              <Cpu
                size={13}
                color={sessStatus === 'exhausted' ? 'var(--danger)' : 'var(--teal-dark)'}
              />
              <div style={{ textAlign: 'left' }}>
                <div className="resource-label" style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                  <span>
                    {d.aiCore.sessionQuotaLabel} ({providerName})
                  </span>
                </div>
                <div className="resource-value mono" style={{ fontSize: 11.5 }}>
                  {state.locale === 'vi' ? 'Còn ' : 'Rem '}
                  {formatCompactTokens(sessUnconsumed, state.locale)}/
                  {formatCompactTokens(sessLimit, state.locale)}
                  {sessReserved > 0 && (
                    <span style={{ fontSize: 10, color: 'var(--amber-dark)', marginLeft: 3 }}>
                      ({state.locale === 'vi' ? 'giữ' : 'res'} {formatCompactTokens(sessReserved, state.locale)})
                    </span>
                  )}
                  {sessDiag && (
                    <span style={{ fontSize: 10, color: 'var(--ink-secondary)', marginLeft: 4 }}>
                      ↻{sessDiag.clockOnlyLabel} ({sessDiag.countdownLabel})
                    </span>
                  )}
                </div>
              </div>
            </button>

            <button
              type="button"
              className="resource-chip resource-chip-btn"
              onClick={onOpenAiQuota}
              title={`${providerName} • ${selectedAccount.displayName} • ${modelName}\n${d.aiCore.weeklyPanelTitle}: ${formatNumber(wkUnconsumed, state.locale)} / ${formatNumber(wkLimit, state.locale)}${wkReserved > 0 ? ` (${state.locale === 'vi' ? 'Đang giữ chỗ' : 'Reserved'}: ${formatNumber(wkReserved, state.locale)})` : ''}${wkDiag ? ` (${d.aiCore.weeklyResetAtLabel} ${wkDiag.nextResetLabel} • ${wkDiag.countdownLabel})` : ''}`}
            >
              <Cpu
                size={13}
                color={wkStatus === 'exhausted' ? 'var(--danger)' : 'var(--amber-dark)'}
              />
              <div style={{ textAlign: 'left' }}>
                <div className="resource-label">
                  {d.aiCore.weeklyTokenQuotaLabel} ({modelName.split('/').pop()})
                </div>
                <div className="resource-value mono" style={{ fontSize: 11.5 }}>
                  {state.locale === 'vi' ? 'Còn ' : 'Rem '}
                  {formatCompactTokens(wkUnconsumed, state.locale)}/
                  {formatCompactTokens(wkLimit, state.locale)}
                </div>
              </div>
            </button>
          </>
        ) : (
          <button
            type="button"
            className="resource-chip resource-chip-btn"
            onClick={onOpenAiQuota}
          >
            <Cpu size={13} color="var(--amber-dark)" />
            <div style={{ textAlign: 'left' }}>
              <div className="resource-label">AI Provider</div>
              <div className="resource-value" style={{ fontSize: 11.5, color: 'var(--amber-dark)' }}>
                {state.locale === 'vi' ? 'Chưa có gói AI' : 'No Active Plan'}
              </div>
            </div>
          </button>
        )}

        <div className="resource-chip">
          <BatteryCharging
            size={13}
            color={state.calendar.energy < 25 ? 'var(--danger)' : 'var(--sage-dark)'}
          />
          <div>
            <div className="resource-label">{d.hud.energy}</div>
            <div className="resource-value mono">{state.calendar.energy}/100</div>
          </div>
        </div>
      </div>

      {/* Compact Utility Controls */}
      <div className="hud-mini-actions">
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

        <button
          type="button"
          className="btn-icon danger-icon"
          onClick={onRequestReset}
          aria-label={d.hud.resetGame}
          title={d.hud.resetGame}
        >
          <RotateCcw size={13} />
        </button>
      </div>
    </header>
  );
});
