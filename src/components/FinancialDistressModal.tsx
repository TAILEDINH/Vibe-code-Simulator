import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Briefcase,
  Landmark,
  Lock,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  MAX_FINANCIAL_DISTRESS_WARNING_DAYS,
} from '../core/finance';
import { interpolate } from '../i18n';
import { formatCurrency, formatExactCurrency } from '../i18n/format';
import { getFinancialDistressCopy } from '../i18n/financialDistressCopy';
import type { GameState } from '../types/game';

interface FinancialDistressModalProps {
  open: boolean;
  state: GameState;
  onDismissForToday: () => void;
  onOpenWork: () => void;
  onConfirmBankruptcy: () => void;
}

export function FinancialDistressModal({
  open,
  state,
  onDismissForToday,
  onOpenWork,
  onConfirmBankruptcy,
}: FinancialDistressModalProps) {
  const [confirmingBankruptcy, setConfirmingBankruptcy] = useState(false);

  if (!open) return null;

  const distress = state.financialDistress;
  const copy = getFinancialDistressCopy(state.locale);
  const consecutiveDays = Math.max(1, distress?.consecutiveNegativeDays ?? 1);
  const isDay6Plus =
    consecutiveDays > MAX_FINANCIAL_DISTRESS_WARNING_DAYS ||
    distress?.workOptionAvailable === false;
  const remainingWarningDays = Math.max(0, MAX_FINANCIAL_DISTRESS_WARNING_DAYS - consecutiveDays);

  const urgencyMessage = isDay6Plus
    ? interpolate(copy.urgencyDay6Plus, { day: consecutiveDays })
    : consecutiveDays === MAX_FINANCIAL_DISTRESS_WARNING_DAYS
    ? copy.urgencyFinalDay
    : interpolate(copy.urgencyGrace, { remaining: remainingWarningDays });

  const handleClose = () => {
    setConfirmingBankruptcy(false);
    onDismissForToday();
  };

  const modalNode = (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      data-testid="financial-distress-modal"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1320,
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
          width: 'min(560px, 95vw)',
          maxHeight: '90vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          padding: 18,
          background: 'var(--surface-modal)',
          border: '1px solid var(--status-danger-border)',
          borderRadius: 16,
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'var(--status-danger-bg)',
                border: '1px solid var(--status-danger-border)',
                color: 'var(--status-danger-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <AlertTriangle size={19} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 16,
                    fontWeight: 800,
                    color: 'var(--status-danger-text)',
                  }}
                >
                  {copy.title}
                </h2>
                <span
                  data-testid="distress-day-badge"
                  className="mono"
                  style={{
                    fontSize: 10.5,
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: 'var(--status-danger-bg)',
                    border: '1px solid var(--status-danger-border)',
                    color: 'var(--status-danger-text)',
                  }}
                >
                  {isDay6Plus
                    ? interpolate(copy.day6Badge, { day: consecutiveDays })
                    : interpolate(copy.dayBadge, {
                        day: consecutiveDays,
                        max: MAX_FINANCIAL_DISTRESS_WARNING_DAYS,
                      })}
                </span>
              </div>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.45,
                }}
              >
                {copy.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            data-testid="distress-close-btn"
            onClick={handleClose}
            aria-label={copy.closeBtn}
          >
            <X size={15} />
          </button>
        </div>

        {/* Financial Status Summary Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
            gap: 8,
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'var(--status-danger-bg)',
              border: '1px solid var(--status-danger-border)',
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--status-danger-text)' }}>
              {copy.currentBalanceLabel}
            </div>
            <div
              data-testid="distress-balance-value"
              className="mono"
              title={formatExactCurrency(state.money, state.locale)}
              style={{
                fontSize: 19,
                fontWeight: 900,
                color: 'var(--status-danger-text)',
                marginTop: 2,
              }}
            >
              {formatCurrency(state.money, state.locale)}
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'var(--surface-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>
              {copy.consecutiveDaysLabel}
            </div>
            <div
              data-testid="distress-consecutive-days"
              className="mono"
              style={{
                fontSize: 19,
                fontWeight: 900,
                color: 'var(--text-primary)',
                marginTop: 2,
              }}
            >
              {consecutiveDays}
            </div>
          </div>

          {distress?.firstNegativeDayKey && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--surface-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                {copy.sinceDateLabel}
              </div>
              <div
                className="mono"
                style={{
                  fontSize: 14,
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  marginTop: 6,
                }}
              >
                {distress.firstNegativeDayKey}
              </div>
            </div>
          )}
        </div>

        {/* Urgency Explanation */}
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 10,
            background: 'var(--surface-recessed)',
            border: '1px solid var(--border-subtle)',
            fontSize: 12.5,
            lineHeight: 1.5,
            color: 'var(--text-primary)',
          }}
        >
          {urgencyMessage}
        </div>

        {confirmingBankruptcy ? (
          /* Confirmation Step for Declare Bankruptcy */
          <div
            data-testid="bankruptcy-confirm-panel"
            style={{
              padding: 14,
              borderRadius: 12,
              background: 'var(--status-danger-bg)',
              border: '1px solid var(--status-danger-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--status-danger-text)' }}>
              {copy.confirmTitle}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-primary)', lineHeight: 1.5 }}>
              {copy.confirmBody}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              {copy.confirmKeepSettings}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                data-testid="bankruptcy-cancel-btn"
                onClick={() => setConfirmingBankruptcy(false)}
              >
                {copy.confirmCancel}
              </button>
              <button
                type="button"
                data-testid="bankruptcy-confirm-yes-btn"
                className="btn btn-sm"
                style={{
                  background: '#DC2626',
                  borderColor: '#B91C1C',
                  color: '#FFFFFF',
                  fontWeight: 800,
                }}
                onClick={() => {
                  setConfirmingBankruptcy(false);
                  onConfirmBankruptcy();
                }}
              >
                <RotateCcw size={13} />
                <span>{copy.confirmYes}</span>
              </button>
            </div>
          </div>
        ) : (
          /* Three Action Cards: Bank Loan (disabled), Find Work (Days 1-5), Declare Bankruptcy (Red) */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Option A: Bank Loan — Visible, Disabled, Clearly Labeled UNAVAILABLE IN DEMO */}
            <div
              data-testid="distress-option-bank-loan"
              style={{
                padding: '11px 13px',
                borderRadius: 12,
                background: 'var(--surface-secondary)',
                border: '1px solid var(--border-subtle)',
                opacity: 0.72,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: '1 1 240px' }}>
                <Landmark size={17} color="var(--text-muted)" style={{ marginTop: 2, flexShrink: 0 }} />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-primary)' }}>
                      {copy.bankLoanTitle}
                    </span>
                    <span
                      data-testid="bank-loan-demo-badge"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 10,
                        fontWeight: 800,
                        letterSpacing: '0.03em',
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: 'var(--surface-recessed)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <Lock size={10} />
                      <span>{copy.bankLoanUnavailableBadge}</span>
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {copy.bankLoanDesc}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled
                aria-disabled="true"
                data-testid="distress-bank-loan-btn"
                className="btn btn-outline btn-sm"
                style={{ cursor: 'not-allowed', opacity: 0.65 }}
              >
                <Lock size={12} />
                <span>{copy.bankLoanTitle}</span>
              </button>
            </div>

            {/* Option B: Find Work — Available Days 1-5, Hidden starting Day 6+ */}
            {!isDay6Plus ? (
              <div
                data-testid="distress-option-find-work"
                style={{
                  padding: '11px 13px',
                  borderRadius: 12,
                  background: 'var(--surface-panel)',
                  border: '1px solid var(--action-primary-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: '1 1 240px' }}>
                  <Briefcase size={17} color="var(--primary)" style={{ marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-primary)' }}>
                      {copy.findWorkTitle}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                      {copy.findWorkDesc}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="distress-find-work-btn"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    onDismissForToday();
                    onOpenWork();
                  }}
                >
                  <Briefcase size={13} />
                  <span>{copy.findWorkAction}</span>
                </button>
              </div>
            ) : (
              <div
                data-testid="distress-work-hidden-note"
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: 'var(--surface-secondary)',
                  border: '1px dashed var(--border-default)',
                  fontSize: 12,
                  color: 'var(--text-muted)',
                }}
              >
                {copy.workUnavailableNote}
              </div>
            )}

            {/* Option C: Declare Bankruptcy — Distinct Red Danger Treatment */}
            <div
              data-testid="distress-option-bankruptcy"
              style={{
                padding: '11px 13px',
                borderRadius: 12,
                background: 'var(--status-danger-bg)',
                border: '1px solid var(--status-danger-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: '1 1 240px' }}>
                <RotateCcw size={17} color="var(--status-danger-text)" style={{ marginTop: 2, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--status-danger-text)' }}>
                    {copy.bankruptcyTitle}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {copy.bankruptcyDesc}
                  </div>
                </div>
              </div>
              <button
                type="button"
                data-testid="distress-bankruptcy-btn"
                className="btn btn-sm"
                style={{
                  background: '#DC2626',
                  borderColor: '#B91C1C',
                  color: '#FFFFFF',
                  fontWeight: 800,
                }}
                onClick={() => setConfirmingBankruptcy(true)}
              >
                <RotateCcw size={13} />
                <span>{copy.bankruptcyAction}</span>
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        {!confirmingBankruptcy && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
            <button
              type="button"
              data-testid="distress-dismiss-btn"
              className="btn btn-outline btn-sm"
              onClick={handleClose}
            >
              {isDay6Plus ? copy.closeBtn : copy.dismissForToday}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}
