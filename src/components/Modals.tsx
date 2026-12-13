import { AlertTriangle, CheckCircle2, Sparkles, X } from 'lucide-react';
import { UPGRADES } from '../data/upgrades';
import { getDict } from '../i18n';
import { formatCurrency } from '../i18n/format';
import { Locale } from '../i18n/types';
import { GameState, OfflineSummary, ToastMessage, UpgradeId } from '../types/game';

interface OfflineModalProps {
  locale: Locale;
  summary: OfflineSummary | null;
  onClose: () => void;
}

export function OfflineModal({ locale, summary, onClose }: OfflineModalProps) {
  if (!summary) return null;
  const d = getDict(locale).modals;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <Sparkles size={22} color="var(--teal-dark)" />
          <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
            {d.offlineTitle}
          </h3>
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', margin: '0 0 14px' }}>
          {d.offlineBody}{' '}
          <strong className="mono">{summary.elapsedDaysSimulated}</strong>{' '}
          {d.offlineDaysUnit}
        </p>

        <div
          className="inset-panel"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
            <span>{d.offlineGross}</span>
            <span className="mono positive">
              +{formatCurrency(summary.grossRevenue, locale)}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
            <span>{d.offlineMaint}</span>
            <span className="mono negative">
              -{formatCurrency(summary.expensesCost, locale)}
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 15,
              fontWeight: 800,
              borderTop: '1px solid var(--border-soft)',
              paddingTop: 8,
            }}
          >
            <span>{d.offlineNet}</span>
            <span className="mono positive">
              +{formatCurrency(summary.netEarned, locale)}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%' }}
          onClick={onClose}
        >
          {d.resumeStudio}
        </button>
      </div>
    </div>
  );
}

interface ResetModalProps {
  open: boolean;
  locale: Locale;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetModal({ open, locale, onCancel, onConfirm }: ResetModalProps) {
  if (!open) return null;
  const d = getDict(locale).modals;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 440 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <AlertTriangle size={22} color="var(--danger)" />
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
            {d.resetTitle}
          </h3>
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', margin: '0 0 18px', lineHeight: 1.5 }}>
          {d.resetBody}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn btn-outline" onClick={onCancel}>
            {d.keepPlaying}
          </button>
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={onConfirm}
          >
            {d.confirmReset}
          </button>
        </div>
      </div>
    </div>
  );
}

interface UpgradesModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
}

export function UpgradesModal({
  open,
  state,
  onClose,
  onBuyUpgrade,
}: UpgradesModalProps) {
  if (!open) return null;
  const d = getDict(state.locale);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 680 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
              {d.life.upgradesTitle}
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--ink-secondary)' }}>
              {d.life.upgradesSubtitle}
            </p>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label={d.app.closeDrawerAria}
          >
            <X size={15} />
          </button>
        </div>

        <div className="grid-2">
          {UPGRADES.map((upg) => {
            const owned = state.ownedUpgrades.includes(upg.id);
            const repMet =
              !upg.requiresReputation ||
              state.reputation >= upg.requiresReputation;
            const pubMet =
              !upg.requiresPublished ||
              state.publishedProducts.length >= upg.requiresPublished;
            const unlocked = repMet && pubMet;
            const affordable = state.money >= upg.cost;
            const locUpg = d.catalogs.upgrades[upg.id];

            return (
              <div
                key={upg.id}
                className="inset-panel"
                style={{
                  border: '1px solid var(--border-soft)',
                  background: owned ? 'var(--sage-soft)' : 'var(--bg-tint)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 9,
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 13.5 }}>{locUpg.name}</strong>
                    {owned ? (
                      <span className="pill pill-sage" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                        <CheckCircle2 size={11} /> {d.life.owned}
                      </span>
                    ) : (
                      <span className="pill mono" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                        {formatCurrency(upg.cost, state.locale)}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--teal-dark)', marginTop: 4 }}>
                    {locUpg.effect}
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--ink-secondary)', margin: '5px 0 0' }}>
                    {locUpg.desc}
                  </p>
                </div>

                {!owned && (
                  <div>
                    {!unlocked && (
                      <div style={{ fontSize: 11.5, color: 'var(--amber-dark)', marginBottom: 5 }}>
                        {d.life.upgradeReqPrefix} {upg.requiresReputation ?? 0}{' '}
                        {d.life.andPublished} ({upg.requiresPublished ?? 0})
                      </div>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ width: '100%' }}
                      disabled={!unlocked || !affordable}
                      onClick={() => onBuyUpgrade(upg.id)}
                    >
                      <Sparkles size={13} />
                      {!unlocked
                        ? d.life.locked
                        : affordable
                        ? `${d.life.purchase} (${formatCurrency(upg.cost, state.locale)})`
                        : d.life.needMoney}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  onAction?: (action: NonNullable<ToastMessage['suggestedAction']>) => void;
}

export function ToastStack({ toasts, onDismiss, onAction }: ToastStackProps) {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast-item ${t.tone}`}
          onClick={() => onDismiss(t.id)}
          role="status"
          style={{ cursor: 'pointer', maxWidth: 400 }}
        >
          <div style={{ fontWeight: 800, fontSize: 13.5 }}>{t.title}</div>
          {t.detail && (
            <div style={{ fontSize: 12.2, color: 'var(--ink-secondary)', marginTop: 3, lineHeight: 1.4 }}>
              {t.detail}
            </div>
          )}
          {t.resolution && (
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 4, lineHeight: 1.35 }}>
              {t.resolution}
            </div>
          )}
          {t.actionLabel && t.suggestedAction && t.suggestedAction !== 'none' && onAction && (
            <div style={{ marginTop: 7 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ fontSize: 11, padding: '3px 9px' }}
                onClick={(e) => {
                  e.stopPropagation();
                  onAction(t.suggestedAction!);
                  onDismiss(t.id);
                }}
              >
                {t.actionLabel}
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
