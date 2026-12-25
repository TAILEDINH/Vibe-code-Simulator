import { isVietnameseLocale } from '../../i18n/locales';
import { CheckCircle2, Edit3, PauseCircle, Trash2 } from 'lucide-react';
import { Locale } from '../../i18n/types';
import { formatCurrency, formatUsdCost } from '../../i18n/format';
import { getUi } from '../../i18n';
import { GameIcon } from './GameIcon';
import { ProviderEmblem } from './ProviderEmblem';
import { ToggleSwitch } from '../ToggleSwitch';
import { QuotaReservoir } from './QuotaReservoir';

interface AccountVisualCardProps {
  locale: Locale;
  accountId: string;
  providerId: string;
  providerName: string;
  displayName: string;
  planName: string;
  selectedModelName: string;
  status: 'active' | 'inactive' | 'paused';
  routingEnabled: boolean;
  priority: number;
  isEditingName: boolean;
  editingValue: string;
  onStartRename: () => void;
  onChangeRenameValue: (v: string) => void;
  onCommitRename: () => void;
  onCancelRename: () => void;
  sessionUsed: number;
  sessionRemaining: number;
  sessionTotal: number;
  sessionResetText: string;
  weeklyUsed: number;
  weeklyRemaining: number;
  weeklyTotal: number;
  weeklyResetText: string;
  completedRequests: number;
  costUsd: number;
  weeklyRecurringCost: number;
  allowedModels: Array<{ id: string; name: string }>;
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  onToggleRouting?: () => void;
  onCyclePriority?: () => void;
  onRemove?: () => void;
  selectedHighlight?: boolean;
  onClickSelect?: () => void;
  isPaygApi?: boolean;
  billingModelLabel?: string;
  usageTierLabel?: string;
  prepaidBalanceUsd?: number | null;
  spentThisPeriodUsd?: number;
  monthlyCapUsd?: number | null;
  rateLimitSummary?: string;
  isBlocked?: boolean;
  statusBadgeText?: string;
}

/**
 * Unified visual account card making same-provider and cross-provider accounts
 * distinguishable at a glance via Provider emblem, account tag, quota tanks & status.
 */
export function AccountVisualCard({
  locale,
  providerId,
  providerName,
  displayName,
  planName,
  status,
  routingEnabled,
  priority,
  isEditingName,
  editingValue,
  onStartRename,
  onChangeRenameValue,
  onCommitRename,
  onCancelRename,
  sessionUsed,
  sessionRemaining,
  sessionTotal,
  sessionResetText,
  weeklyUsed,
  weeklyRemaining,
  weeklyTotal,
  weeklyResetText,
  completedRequests,
  costUsd,
  weeklyRecurringCost,
  allowedModels,
  selectedModelId,
  onSelectModel,
  onToggleRouting,
  onCyclePriority,
  onRemove,
  selectedHighlight,
  onClickSelect,
  isPaygApi = false,
  billingModelLabel,
  usageTierLabel,
  prepaidBalanceUsd,
  spentThisPeriodUsd,
  monthlyCapUsd,
  rateLimitSummary,
  isBlocked,
  statusBadgeText,
}: AccountVisualCardProps) {
  const isVi = isVietnameseLocale(locale);
  const ab = getUi(locale).aiBilling;
  const exhausted =
    isBlocked !== undefined
      ? isBlocked
      : isPaygApi
      ? (prepaidBalanceUsd ?? 0) <= 0
      : sessionRemaining <= 0 || weeklyRemaining <= 0;

  return (
    <div
      onClick={onClickSelect}
      style={{
        background: selectedHighlight ? 'var(--teal-soft)' : 'var(--paper)',
        border: `1.5px solid ${
          exhausted
            ? 'rgba(196,69,54,0.55)'
            : selectedHighlight
            ? 'var(--teal)'
            : 'var(--border-soft)'
        }`,
        borderRadius: 13,
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
        cursor: onClickSelect ? 'pointer' : undefined,
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Top identity bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
          <ProviderEmblem providerId={providerId} size={34} title={providerName} />
          <div style={{ minWidth: 0, flex: 1 }}>
            {isEditingName ? (
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                <input
                  value={editingValue}
                  onChange={(e) => onChangeRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onCommitRename();
                    if (e.key === 'Escape') onCancelRename();
                  }}
                  style={{
                    fontSize: 12.5,
                    padding: '3px 7px',
                    borderRadius: 7,
                    border: '1px solid var(--teal)',
                    width: '100%',
                  }}
                  autoFocus
                />
                <button type="button" className="btn btn-primary btn-xs" onClick={onCommitRename}>
                  OK
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 13.5, color: 'var(--ink-primary)' }}>{displayName}</strong>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartRename();
                  }}
                  title={isVi ? 'Đổi tên tài khoản' : 'Rename account'}
                  aria-label={isVi ? 'Đổi tên tài khoản' : 'Rename account'}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    color: 'var(--ink-muted)',
                    padding: 2,
                    display: 'inline-flex',
                  }}
                >
                  <Edit3 size={12} />
                </button>
              </div>
            )}
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 1 }}>
              <GameIcon name="plan" size={11} />
              <span>{planName}</span>
            </div>
          </div>
        </div>

        <span
          className={`pill ${exhausted ? 'pill-amber' : routingEnabled ? 'pill-teal' : ''}`}
          style={{ fontSize: 10.5, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          {exhausted ? (
            <PauseCircle size={11} />
          ) : (
            <CheckCircle2 size={11} />
          )}
          {statusBadgeText
            ? statusBadgeText
            : exhausted
            ? isPaygApi
              ? ab.insufficientBalanceBadge
              : isVi
              ? 'Cạn quota'
              : 'Exhausted'
            : status === 'active' && routingEnabled
            ? isVi
              ? 'Sẵn sàng'
              : 'Ready'
            : isVi
            ? 'Tạm tắt'
            : 'Standby'}
        </span>
      </div>

      {/* Dual Quota Reservoirs (Subscriptions) OR API Billing & Rate-Limit Summary */}
      {isPaygApi ? (
        <div
          style={{
            padding: '8px 10px',
            borderRadius: 9,
            background: 'var(--bg-tint)',
            border: '1px solid var(--border-soft)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            fontSize: 11.5,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>
              {billingModelLabel ?? ab.modelPrepaidUsage}
            </span>
            {usageTierLabel && (
              <span className="pill mono" style={{ fontSize: 10 }}>
                {usageTierLabel}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', color: 'var(--ink-secondary)' }}>
            <span>
              {ab.balanceLabel}:{' '}
              <strong className="mono">{formatCurrency(prepaidBalanceUsd ?? 0, locale)}</strong>
            </span>
            <span>
              {ab.spentLabel}:{' '}
              <strong className="mono">
                {formatCurrency(spentThisPeriodUsd ?? costUsd, locale)}
                {monthlyCapUsd !== null && monthlyCapUsd !== undefined
                  ? ` / ${formatCurrency(monthlyCapUsd, locale)}`
                  : ''}
              </strong>
            </span>
          </div>
          {rateLimitSummary && (
            <div className="mono" style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
              {rateLimitSummary}
            </div>
          )}
        </div>
      ) : (
        <div className="grid-2" style={{ gap: 7 }}>
          <QuotaReservoir
            locale={locale}
            label={isVi ? 'Phiên 5 giờ' : '5h Session'}
            usedTokens={sessionUsed}
            remainingTokens={sessionRemaining}
            totalTokens={sessionTotal}
            resetLabel={sessionResetText}
            windowKind="five_hour"
            compact
          />
          <QuotaReservoir
            locale={locale}
            label={isVi ? 'Hạn mức Tuần' : 'Weekly Pool'}
            usedTokens={weeklyUsed}
            remainingTokens={weeklyRemaining}
            totalTokens={weeklyTotal}
            resetLabel={weeklyResetText}
            windowKind="weekly"
            compact
          />
        </div>
      )}

      {/* Active model chip row */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: 'var(--ink-muted)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
            <GameIcon name="model" size={11} />
            {isVi ? 'Model mặc định trên gói:' : 'Default Plan Model:'}
          </span>
          <span className="mono">
            #{priority} • {completedRequests} req • {formatUsdCost(costUsd, locale)}
          </span>
        </div>
        <select
          value={selectedModelId}
          onChange={(e) => onSelectModel(e.target.value)}
          style={{
            fontSize: 12,
            padding: '5px 8px',
            borderRadius: 8,
            border: '1px solid var(--border-strong)',
            background: 'var(--bg-tint)',
            color: 'var(--ink-primary)',
          }}
        >
          {allowedModels.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {/* Compact controls */}
      {(onToggleRouting || onCyclePriority || onRemove) && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6,
            flexWrap: 'wrap',
            paddingTop: 2,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {onToggleRouting && (
              <ToggleSwitch
                checked={routingEnabled}
                label={isVi ? 'Định tuyến' : 'Routing'}
                stateLabel={routingEnabled ? (isVi ? 'BẬT' : 'ON') : isVi ? 'TẮT' : 'OFF'}
                compact
                onChange={onToggleRouting}
              />
            )}
            {onCyclePriority && (
              <button type="button" className="btn btn-outline btn-xs mono" onClick={onCyclePriority}>
                P{priority}
              </button>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
              {formatCurrency(weeklyRecurringCost, locale)}/{isVi ? 'tuần' : 'wk'}
            </span>
            {onRemove && (
              <button
                type="button"
                className="btn btn-outline btn-xs"
                onClick={onRemove}
                title={isVi ? 'Ngắt kết nối tài khoản' : 'Remove account'}
                style={{ color: 'var(--danger)' }}
              >
                <Trash2 size={12} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
