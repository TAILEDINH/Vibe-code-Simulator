import { useState } from 'react';
import { AlertTriangle, BedDouble, Calendar, Moon, Sparkles, Users, X } from 'lucide-react';
import { BALANCE } from '../config/balance';
import { getNextDailyResetMs } from '../core/clock';
import { getActiveProjectsSummary } from '../core/projects/activeProjectSelector';
import { getUi, interpolate, tp } from '../i18n';
import { formatCurrency, formatGameDate, formatNumber } from '../i18n/format';
import { GameState } from '../types/game';

interface SleepConfirmModalProps {
  open: boolean;
  state: GameState;
  onCancel: () => void;
  onConfirmSleep: () => void;
}

export function SleepConfirmModal({
  open,
  state,
  onCancel,
  onConfirmSleep,
}: SleepConfirmModalProps) {
  const [sleeping, setSleeping] = useState(false);

  if (!open) return null;

  const ui = getUi(state.locale);
  const sl = ui.sleep;

  const curEpoch = state.gameClock?.simEpochMs ?? Date.UTC(2026, 5, 1, 8, 0);
  const nextMorning0800Ms = getNextDailyResetMs(curEpoch, BALANCE.dailyResetHour);
  const tomorrowDateStr = formatGameDate(nextMorning0800Ms, state.locale);

  const liveProducts = (state.productRegistry ?? []).filter(
    (p) => p.currentStatus !== 'archived'
  );
  const totalActiveUsers = liveProducts.reduce(
    (sum, p) => sum + (p.businessMetrics?.activeUsers ?? p.activeUsers ?? 0),
    0
  );
  const activeSummary = getActiveProjectsSummary(state);
  const productsWithBugs = liveProducts
    .map((p) => ({
      productId: p.productId,
      title: p.title,
      version: p.version,
      openBugs: (p.knownIssues ?? []).filter((i) => !i.resolved).length,
      beingFixed: activeSummary.upgradingProductIds.has(p.productId),
    }))
    .filter((item) => item.openBugs > 0);
  const totalOpenBugs = productsWithBugs.reduce((sum, p) => sum + p.openBugs, 0);
  const totalMrr = liveProducts.reduce(
    (sum, p) => sum + (p.businessMetrics?.mrrUsd ?? 0),
    0
  );
  const activeProjects = activeSummary.totalActiveCount;

  const handleConfirm = () => {
    if (sleeping) return;
    setSleeping(true);
    onConfirmSleep();
    setSleeping(false);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={sl.ariaLabel}
      onClick={() => !sleeping && onCancel()}
      style={{ zIndex: 1150 }}
    >
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(480px, 92vw)',
          padding: 20,
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          opacity: sleeping ? 0.55 : 1,
          transition: 'opacity 0.28s ease',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 11,
                background: 'var(--status-info-bg)',
                border: '1px solid var(--status-info-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--status-info)',
              }}
            >
              <BedDouble size={19} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                {sl.title}
              </h3>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                {interpolate(sl.wakeUpSubtitle, { date: tomorrowDateStr })}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn-icon"
            onClick={onCancel}
            disabled={sleeping}
            aria-label={ui.common.close}
          >
            <X size={15} />
          </button>
        </div>

        {/* Overnight Summary Preview */}
        <div
          className="inset-panel"
          style={{
            padding: 12,
            background: 'var(--bg-elevated)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            fontSize: 12.5,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--emerald)' }}>
            <Sparkles size={14} />
            <span>{sl.restoreNote}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--ink-secondary)' }}>
            <Calendar size={14} color="var(--cyan)" />
            <span>
              {interpolate(sl.overnightSummary, {
                count: formatNumber(liveProducts.length, state.locale),
                mrr: formatCurrency(totalMrr, state.locale),
              })}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--ink-secondary)' }}>
            <Users size={14} color="var(--teal-dark)" />
            <span data-testid="sleep-active-projects-count">
              {tp(state.locale, 'activeUsers', totalActiveUsers)} • {tp(state.locale, 'activeProjects', activeProjects)}
              {activeSummary.pausedCount > 0
                ? interpolate(sl.pausedSuffix, { count: activeSummary.pausedCount })
                : ''}
            </span>
          </div>

          {totalOpenBugs > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 7,
                padding: '8px 10px',
                borderRadius: 8,
                background: 'var(--status-danger-bg)',
                border: '1px solid var(--status-danger-border)',
                color: 'var(--status-danger-text)',
                fontSize: 12,
                lineHeight: 1.45,
              }}
            >
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span>
                  {interpolate(sl.openBugsWarning, { count: totalOpenBugs })}
                </span>
                <div style={{ fontSize: 11.2, color: 'var(--status-danger-text)' }}>
                  {productsWithBugs.map((pb) => (
                    <div key={pb.productId}>
                      • {pb.title} ({pb.version}): {tp(state.locale, 'bugs', pb.openBugs)}
                      {pb.beingFixed ? sl.bugFixingNote : sl.bugOpenProductsNote}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onCancel}
            disabled={sleeping}
          >
            {sl.stayAwake}
          </button>
          <button
            type="button"
            data-testid="confirm-sleep-btn"
            className="btn btn-primary btn-sm"
            onClick={handleConfirm}
            disabled={sleeping}
          >
            <Moon size={13} />
            <span>{sleeping ? sl.sleeping : sl.confirmSleep}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
