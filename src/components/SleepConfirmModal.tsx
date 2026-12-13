import { useState } from 'react';
import { AlertTriangle, BedDouble, Calendar, Moon, Sparkles, Users, X } from 'lucide-react';
import { simClockToCalendarView } from '../core/clock';
import { getActiveProjectsSummary } from '../core/projects/activeProjectSelector';
import { formatCurrency } from '../i18n/format';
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
  const isVi = state.locale === 'vi';

  if (!open) return null;

  const curEpoch = state.gameClock?.simEpochMs ?? Date.UTC(2026, 5, 1, 8, 0);
  const curDate = new Date(curEpoch);
  const tomorrow0800Ms = Date.UTC(
    curDate.getUTCFullYear(),
    curDate.getUTCMonth(),
    curDate.getUTCDate() + 1,
    8,
    0,
    0,
    0
  );
  const tomorrowView = simClockToCalendarView(tomorrow0800Ms);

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
    window.setTimeout(() => {
      onConfirmSleep();
      setSleeping(false);
    }, 320);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Xác nhận Đi ngủ' : 'Confirm Sleep'}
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
                {isVi ? 'Đi ngủ & Chuyển sang Ngày mới' : 'Go to Sleep & Advance to Morning'}
              </h3>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                {isVi
                  ? `Thức dậy vào 08:00 sáng (${tomorrowView.formattedDateDdMmYyyy})`
                  : `Wake up refreshed at 08:00 AM (${tomorrowView.formattedDateDdMmYyyy})`}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn-icon"
            onClick={onCancel}
            disabled={sleeping}
            aria-label={isVi ? 'Đóng' : 'Close'}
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
            <span>
              {isVi
                ? 'Hồi phục đầy 100/100 Năng lượng & 16 giờ làm việc vào 08:00 sáng'
                : 'Restores 100/100 Energy & 16 daily work hours at 08:00 AM'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--ink-secondary)' }}>
            <Calendar size={14} color="var(--cyan)" />
            <span>
              {isVi
                ? `Tự động chốt doanh thu sản phẩm (${liveProducts.length} SP, MRR ${formatCurrency(totalMrr, state.locale)}) & xử lý các tác vụ qua đêm.`
                : `Settles overnight product revenue (${liveProducts.length} products, MRR ${formatCurrency(totalMrr, state.locale)}) & queued tasks.`}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--ink-secondary)' }}>
            <Users size={14} color="var(--teal-dark)" />
            <span data-testid="sleep-active-projects-count">
              {isVi
                ? `${totalActiveUsers.toLocaleString()} người dùng đang hoạt động • ${activeProjects} dự án đang chạy`
                : `${totalActiveUsers.toLocaleString()} active users • ${activeProjects} active projects`}
              {activeSummary.pausedCount > 0
                ? isVi
                  ? ` (${activeSummary.pausedCount} tạm dừng)`
                  : ` (${activeSummary.pausedCount} paused)`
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
                  {isVi
                    ? `Có ${totalOpenBugs} lỗi (bug) đang mở trên sản phẩm live:`
                    : `${totalOpenBugs} open bug(s) on live product(s):`}
                </span>
                <div style={{ fontSize: 11.2, color: 'var(--status-danger-text)' }}>
                  {productsWithBugs.map((pb) => (
                    <div key={pb.productId}>
                      • {pb.title} ({pb.version}): {pb.openBugs}{' '}
                      {isVi ? 'lỗi' : 'bug(s)'}
                      {pb.beingFixed
                        ? isVi
                          ? ' — đang chạy nâng cấp vá lỗi'
                          : ' — bug-fix upgrade running'
                        : isVi
                        ? ' — mở Sản phẩm → Nâng cấp để sửa'
                        : ' — open Products → Upgrade to fix'}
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
            {isVi ? 'Ở lại làm tiếp' : 'Stay Awake'}
          </button>
          <button
            type="button"
            data-testid="confirm-sleep-btn"
            className="btn btn-primary btn-sm"
            onClick={handleConfirm}
            disabled={sleeping}
          >
            <Moon size={13} />
            <span>
              {sleeping
                ? isVi
                  ? 'Đang qua đêm...'
                  : 'Sleeping...'
                : isVi
                ? 'Đi ngủ ngay'
                : 'Confirm & Sleep'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
