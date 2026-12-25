import { isVietnameseLocale } from '../../i18n/locales';
import {
  PROVIDER_REGISTRY,
  evaluateRouterDiagnostics,
} from '../../core/ai';
import { AiCoreState } from '../../core/ai/types';
import { formatCompactTokens, formatCurrency } from '../../i18n/format';
import { Locale } from '../../i18n/types';
import { GameIcon } from './GameIcon';
import { ProviderEmblem } from './ProviderEmblem';

interface RouterNetworkDiagramProps {
  aiCore: AiCoreState;
  clockMs: number;
  locale: Locale;
}

const STRATEGY_LABELS: Record<string, { en: string; vi: string }> = {
  priority: { en: 'Priority Order', vi: 'Theo Ưu tiên' },
  fallback: { en: 'Ordered Fallback', vi: 'Dự phòng Tuần tự' },
  quota_aware: { en: 'Most Quota First', vi: 'Ưu tiên Nhiều Hạn mức' },
  same_provider_first: { en: 'Same Provider First', vi: 'Ưu tiên Cùng Nhà cung cấp' },
  cost_aware: { en: 'Lowest Cost', vi: 'Tối ưu Chi phí' },
  round_robin: { en: 'Round Robin', vi: 'Xoay vòng' },
  task_based: { en: 'Best for Task', vi: 'Tối ưu theo Tác vụ' },
  manual: { en: 'Manual', vi: 'Thủ công' },
};

/**
 * Real-time routing topology showing how requests move
 * from Studio Projects -> Central Router Hub -> Owned Provider Accounts,
 * powered by canonical Router diagnostics.
 */
export function RouterNetworkDiagram({
  aiCore,
  clockMs,
  locale,
}: RouterNetworkDiagramProps) {
  const isVi = isVietnameseLocale(locale);
  const diag = evaluateRouterDiagnostics(aiCore, clockMs);
  const routerActive = diag.automatic;
  const routerHealthy = diag.status === 'active';
  const accounts = diag.accounts.slice(0, 6);
  const lastDecision = aiCore.router?.history[0];
  const lastRoutedOk = Boolean(lastDecision?.accepted && lastDecision?.selectedAccountId);
  const strategyLabel =
    STRATEGY_LABELS[diag.strategy]?.[isVi ? 'vi' : 'en'] ?? diag.strategy;

  const rowHeight = 48;
  const svgHeight = Math.max(150, accounts.length * rowHeight + 24);
  const midY = svgHeight / 2;

  const statusBadgeText =
    diag.status === 'active'
      ? isVi
        ? `Tự động • ${strategyLabel}`
        : `Active & Routing • ${strategyLabel}`
      : diag.status === 'all_unavailable' || diag.status === 'waiting_eligible_account'
      ? isVi
        ? 'Đang bật — Chờ TK khả dụng'
        : 'Enabled — Waiting for Eligible Account'
      : diag.status === 'manual_mode'
      ? isVi
        ? 'Chế độ Thủ công'
        : 'Manual Mode'
      : diag.status === 'disabled'
      ? isVi
        ? 'Đã mở khóa — Đang tắt'
        : 'Unlocked — Disabled'
      : isVi
      ? 'Chế độ Thủ công (Chưa mở khóa)'
      : 'Manual Mode (Locked)';

  return (
    <div
      style={{
        background: 'var(--bg-tint)',
        border: '1px solid var(--border-soft)',
        borderRadius: 14,
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 13 }}>
          <GameIcon name="router" size={15} color={routerHealthy ? 'var(--teal-dark)' : 'var(--amber-dark)'} />
          {isVi ? 'Sơ đồ Mạng Định tuyến AI Thực tế' : 'Live AI Routing Network Topology'}
        </span>
        <span
          className={`pill ${routerHealthy ? 'pill-teal' : 'pill-amber'}`}
          style={{ fontSize: 11 }}
        >
          {statusBadgeText}
        </span>
      </div>

      {accounts.length === 0 ? (
        <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', padding: '14px 8px', textAlign: 'center' }}>
          {isVi
            ? 'Chưa có tài khoản AI nào kết nối vào mạng lưới.'
            : 'No AI provider accounts connected to the routing hub yet.'}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 0.9fr) minmax(130px, 1fr) minmax(195px, 1.6fr)', gap: 8, alignItems: 'center' }}>
          {/* Source Node */}
          <div
            style={{
              background: 'var(--paper)',
              border: '1.5px solid var(--border-strong)',
              borderRadius: 11,
              padding: '10px 8px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 5,
              textAlign: 'center',
            }}
          >
            <GameIcon name="workflow" size={18} color="var(--teal-dark)" />
            <strong style={{ fontSize: 12 }}>
              {isVi ? 'Yêu cầu Dự án' : 'Project Requests'}
            </strong>
            <span className="pill mono" style={{ fontSize: 10 }}>
              {lastDecision
                ? isVi
                  ? `Gần nhất: ${lastRoutedOk ? 'OK' : 'Tạm dừng'}`
                  : `Last: ${lastRoutedOk ? 'Routed' : 'Paused'}`
                : isVi
                ? `${diag.eligibleAccountsCount}/${diag.totalAccountsCount} sẵn sàng`
                : `${diag.eligibleAccountsCount}/${diag.totalAccountsCount} ready`}
            </span>
          </div>

          {/* Central Hub SVG Connector */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            <svg width="100%" height={Math.min(200, svgHeight)} viewBox={`0 0 150 ${svgHeight}`} fill="none">
              {/* Inbound request pipe */}
              <line
                x1="4"
                y1={midY}
                x2="54"
                y2={midY}
                stroke={routerActive ? '#347d83' : '#a66926'}
                strokeWidth="2.5"
                strokeDasharray="5 4"
                className={routerHealthy ? 'flow-dash-anim' : undefined}
              />

              {/* Outbound branches to accounts */}
              {accounts.map((acct, idx) => {
                const targetY = 20 + idx * rowHeight + 12;
                const unavailable = acct.routerRole === 'skipped';
                const isActiveNode = acct.routerRole === 'active';
                const stroke = unavailable
                  ? '#c44536'
                  : isActiveNode
                  ? '#347d83'
                  : routerActive
                  ? '#55aeb5'
                  : '#c3b7a3';

                return (
                  <path
                    key={acct.accountId}
                    d={`M 92 ${midY} C 118 ${midY}, 118 ${targetY}, 146 ${targetY}`}
                    stroke={stroke}
                    strokeWidth={isActiveNode ? 2.8 : 1.8}
                    strokeDasharray={routerActive && !unavailable ? '5 4' : unavailable ? '2 3' : undefined}
                    className={routerActive && !unavailable ? 'flow-dash-anim' : undefined}
                  />
                );
              })}

              {/* Central Router Hub Node */}
              <polygon
                points={`75,${midY - 22} 97,${midY} 75,${midY + 22} 53,${midY}`}
                fill={routerHealthy ? '#e2f2f4' : '#fbf0e1'}
                stroke={routerHealthy ? '#347d83' : '#a66926'}
                strokeWidth="2.4"
              />
              <circle cx="75" cy={midY} r="7" fill={routerHealthy ? '#347d83' : '#a66926'} />
            </svg>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-secondary)', textAlign: 'center' }}>
              {routerHealthy
                ? isVi
                  ? 'Router Tự Động Chuyển'
                  : 'Auto Failover Active'
                : routerActive
                ? isVi
                  ? 'Chờ Tài Khoản Phục Hồi'
                  : 'Waiting for Account Recovery'
                : isVi
                ? 'Khóa Thủ Công / Tài Khoản'
                : 'Manual Pin / Pause on Empty'}
            </span>
          </div>

          {/* Owned Account Endpoints */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {accounts.map((acct) => {
              const prov = PROVIDER_REGISTRY[acct.providerId];
              const unavailable = acct.routerRole === 'skipped';
              const isActiveNode = acct.routerRole === 'active';

              return (
                <div
                  key={acct.accountId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 7,
                    padding: '6px 8px',
                    borderRadius: 10,
                    background: unavailable
                      ? 'var(--danger-soft)'
                      : isActiveNode
                      ? 'var(--teal-soft)'
                      : 'var(--paper)',
                    border: `1.5px solid ${
                      unavailable
                        ? 'rgba(196,69,54,0.5)'
                        : isActiveNode
                        ? 'var(--teal)'
                        : 'var(--border-soft)'
                    }`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <ProviderEmblem providerId={acct.providerId} size={24} title={prov?.name} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {acct.displayName}
                      </div>
                      <div className="mono" style={{ fontSize: 10, color: 'var(--ink-muted)' }}>
                        5h {formatCompactTokens(acct.fiveHourRemaining, locale)} • Wk {formatCompactTokens(acct.weeklyRemaining, locale)}
                        {acct.isPayg && acct.prepaidCreditUsd !== null
                          ? ` • ${formatCurrency(acct.prepaidCreditUsd, locale)}`
                          : ''}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`pill ${unavailable ? '' : isActiveNode ? 'pill-teal' : ''}`}
                    style={{
                      fontSize: 9.5,
                      padding: '1px 6px',
                      background: unavailable ? '#f7d4d0' : undefined,
                      color: unavailable ? 'var(--danger)' : undefined,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {unavailable
                      ? isVi
                        ? 'Bỏ qua'
                        : 'Skipped'
                      : isActiveNode
                      ? isVi
                        ? 'Đang nhận'
                        : 'Active'
                      : acct.routerRole === 'manual_pin'
                      ? isVi
                        ? 'Thủ công'
                        : 'Manual'
                      : isVi
                      ? `Dự phòng #${acct.priority}`
                      : `Standby #${acct.priority}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
