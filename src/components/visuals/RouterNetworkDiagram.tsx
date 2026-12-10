import {
  PROVIDER_REGISTRY,
  getAccountQuotaStatus,
  getActiveOwnedAccounts,
} from '../../core/ai';
import { AiCoreState } from '../../core/ai/types';
import { formatCompactTokens } from '../../i18n/format';
import { Locale } from '../../i18n/types';
import { GameIcon } from './GameIcon';
import { ProviderEmblem } from './ProviderEmblem';

interface RouterNetworkDiagramProps {
  aiCore: AiCoreState;
  clockMs: number;
  locale: Locale;
}

/**
 * Real-time Factorio/shapez-inspired routing topology showing how requests move
 * from Studio Projects -> Central Router Hub -> Owned Provider Accounts.
 */
export function RouterNetworkDiagram({
  aiCore,
  clockMs,
  locale,
}: RouterNetworkDiagramProps) {
  const isVi = locale === 'vi';
  const router = aiCore.router;
  const routerActive = Boolean(router?.unlocked && router?.enabled);
  const ownedAccounts = getActiveOwnedAccounts(aiCore).slice(0, 5);
  const lastDecision = router?.history[0];
  const lastTargetId = lastDecision?.accepted ? lastDecision.selectedAccountId : null;

  const rowHeight = 46;
  const svgHeight = Math.max(150, ownedAccounts.length * rowHeight + 24);
  const midY = svgHeight / 2;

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
          <GameIcon name="router" size={15} color={routerActive ? 'var(--teal-dark)' : 'var(--amber-dark)'} />
          {isVi ? 'Sơ đồ Mạng Định tuyến AI Thực tế' : 'Live AI Routing Network Topology'}
        </span>
        <span className={`pill ${routerActive ? 'pill-teal' : 'pill-amber'}`} style={{ fontSize: 11 }}>
          {routerActive
            ? isVi
              ? `Tự động • ${router?.strategy}`
              : `Auto Active • ${router?.strategy}`
            : router?.unlocked
            ? isVi
              ? 'Đã mở khóa — Đang tắt (Thủ công)'
              : 'Unlocked — Disabled (Manual Mode)'
            : isVi
            ? 'Chế độ Thủ công (Chưa mở khóa Router)'
            : 'Manual Mode (Router Locked)'}
        </span>
      </div>

      {ownedAccounts.length === 0 ? (
        <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', padding: '14px 8px', textAlign: 'center' }}>
          {isVi
            ? 'Chưa có tài khoản AI nào kết nối vào mạng lưới.'
            : 'No AI provider accounts connected to the routing hub yet.'}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 0.9fr) minmax(130px, 1fr) minmax(180px, 1.5fr)', gap: 8, alignItems: 'center' }}>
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
                  ? `Gần nhất: ${lastDecision.accepted ? 'OK' : 'Dừng'}`
                  : `Last: ${lastDecision.accepted ? 'Routed' : 'Paused'}`
                : isVi
                ? 'Chờ lệnh'
                : 'Standby'}
            </span>
          </div>

          {/* Central Hub SVG Connector */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            <svg width="100%" height={Math.min(180, svgHeight)} viewBox={`0 0 150 ${svgHeight}`} fill="none">
              {/* Inbound request pipe */}
              <line
                x1="4"
                y1={midY}
                x2="54"
                y2={midY}
                stroke={routerActive ? '#347d83' : '#a66926'}
                strokeWidth="2.5"
                strokeDasharray="5 4"
                className={routerActive ? 'flow-dash-anim' : undefined}
              />

              {/* Outbound branches to accounts */}
              {ownedAccounts.map((acct, idx) => {
                const targetY = 20 + idx * rowHeight + 12;
                const q = getAccountQuotaStatus(aiCore, acct.id, clockMs);
                const exhausted = !q || !q.available;
                const isLast = acct.id === lastTargetId;
                const stroke = exhausted
                  ? '#c44536'
                  : isLast
                  ? '#347d83'
                  : routerActive
                  ? '#55aeb5'
                  : '#c3b7a3';

                return (
                  <path
                    key={acct.id}
                    d={`M 92 ${midY} C 118 ${midY}, 118 ${targetY}, 146 ${targetY}`}
                    stroke={stroke}
                    strokeWidth={isLast ? 2.8 : 1.8}
                    strokeDasharray={routerActive && !exhausted ? '5 4' : exhausted ? '2 3' : undefined}
                    className={routerActive && !exhausted ? 'flow-dash-anim' : undefined}
                  />
                );
              })}

              {/* Central Router Hub Node */}
              <polygon
                points={`75,${midY - 22} 97,${midY} 75,${midY + 22} 53,${midY}`}
                fill={routerActive ? '#e2f2f4' : '#fbf0e1'}
                stroke={routerActive ? '#347d83' : '#a66926'}
                strokeWidth="2.4"
              />
              <circle cx="75" cy={midY} r="7" fill={routerActive ? '#347d83' : '#a66926'} />
            </svg>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-secondary)', textAlign: 'center' }}>
              {routerActive
                ? isVi
                  ? 'Router Tự Động Chuyển'
                  : 'Auto Failover Active'
                : isVi
                ? 'Khóa Thủ Công / Tài Khoản'
                : 'Manual Pin / Pause on Empty'}
            </span>
          </div>

          {/* Owned Account Endpoints */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {ownedAccounts.map((acct) => {
              const q = getAccountQuotaStatus(aiCore, acct.id, clockMs);
              const prov = PROVIDER_REGISTRY[acct.providerId];
              const exhausted = !q || !q.available;
              const isLast = acct.id === lastTargetId;

              return (
                <div
                  key={acct.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 7,
                    padding: '6px 8px',
                    borderRadius: 10,
                    background: exhausted
                      ? 'var(--danger-soft)'
                      : isLast
                      ? 'var(--teal-soft)'
                      : 'var(--paper)',
                    border: `1.5px solid ${
                      exhausted
                        ? 'rgba(196,69,54,0.5)'
                        : isLast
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
                        5h {formatCompactTokens(q?.fiveHour.quotaRemaining ?? 0, locale)} • Wk {formatCompactTokens(q?.weekly.quotaRemaining ?? 0, locale)}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`pill ${exhausted ? '' : isLast ? 'pill-teal' : ''}`}
                    style={{
                      fontSize: 9.5,
                      padding: '1px 6px',
                      background: exhausted ? '#f7d4d0' : undefined,
                      color: exhausted ? 'var(--danger)' : undefined,
                    }}
                  >
                    {exhausted
                      ? isVi
                        ? 'Hết'
                        : 'Empty'
                      : isLast
                      ? isVi
                        ? 'Đang nhận'
                        : 'Active'
                      : `#${acct.priority}`}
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
