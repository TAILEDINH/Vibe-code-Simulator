import { isVietnameseLocale } from '../i18n/locales';
import { memo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  PauseCircle,
  UserCheck,
} from 'lucide-react';
import {
  formatResetDiagnostics,
  getAccountCanonicalStatus,
  getAccountDisplayName,
  getEffectiveQuotaClockMs,
  getModelDisplayName,
} from '../core/ai';
import { StudioProject, partitionStudioProjects } from '../core/projects';
import { getActiveProjectsSummary } from '../core/projects/activeProjectSelector';
import { getCompanyOperationalCounters } from '../engine/simulation';
import { formatCompactTokens } from '../i18n/format';
import { GameState } from '../types/game';

interface ProjectActivityCenterProps {
  state: GameState;
  onFocusProject: (projectId?: string) => void;
}

function classifyProjectStatus(proj: StudioProject):
  | 'completed'
  | 'approval'
  | 'quota'
  | 'attention'
  | 'active' {
  if (proj.state === 'completed') return 'completed';
  if (proj.activeGate !== null) return 'approval';
  if (proj.state === 'waiting_for_resources' || proj.waitingReason === 'quota_reset') {
    return 'quota';
  }
  if (
    proj.qaStatus === 'failed' ||
    proj.state === 'revising' ||
    proj.state === 'failed' ||
    (proj.defects ?? []).some((d) => !d.resolved && d.severity === 'critical')
  ) {
    return 'attention';
  }
  return 'active';
}

export const ProjectActivityCenter = memo(function ProjectActivityCenter({
  state,
  onFocusProject,
}: ProjectActivityCenterProps) {
  const [expanded, setExpanded] = useState(false);
  const isVi = isVietnameseLocale(state.locale);
  const projects = state.studioProjects ?? [];
  const { active: activeProjects, history: historyProjects } = partitionStudioProjects(projects);
  const activeSummary = getActiveProjectsSummary(state);
  const counters = getCompanyOperationalCounters(state);
  const simMs = state.gameClock?.simEpochMs ?? Date.UTC(2026, 5, 1, 8, 0);
  const quotaNowMs = getEffectiveQuotaClockMs(state.aiCore, simMs);

  const counts = {
    active: activeSummary.activePersonalProject ? 1 : 0,
    approval: 0,
    quota: 0,
    attention: 0,
    completed: 0,
  };
  for (const p of projects) {
    counts[classifyProjectStatus(p)] += 1;
  }

  return (
    <div className="hud-activity-center">
      <button
        type="button"
        className="hud-glass"
        onClick={() => setExpanded((v) => !v)}
        style={{
          borderRadius: 12,
          padding: '6px 11px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          cursor: 'pointer',
          border: '1px solid var(--border-strong)',
          color: 'var(--ink-primary)',
          fontSize: 11.5,
          fontWeight: 700,
        }}
        aria-label={isVi ? 'Trung tâm Giám sát Dự án' : 'Project Activity Center'}
      >
        <Activity size={13} color="var(--teal-dark)" />
        <span>{isVi ? 'Dự án' : 'Projects'}:</span>
        <span className="pill pill-teal mono" style={{ fontSize: 10, padding: '1px 6px' }}>
          {counts.active} {isVi ? 'Chạy' : 'Run'}
        </span>
        {counts.approval > 0 && (
          <span className="pill pill-amber mono" style={{ fontSize: 10, padding: '1px 6px' }}>
            {counts.approval} HITL
          </span>
        )}
        {counts.quota > 0 && (
          <span
            className="pill mono"
            style={{
              fontSize: 10,
              padding: '1px 6px',
              background: 'var(--status-danger-bg)',
              color: 'var(--status-danger-text)',
              borderColor: 'var(--status-danger-border)',
            }}
          >
            {counts.quota} {isVi ? 'Tạm dừng' : 'Paused'}
          </span>
        )}
        {counts.attention > 0 && (
          <span className="pill pill-amber mono" style={{ fontSize: 10, padding: '1px 6px' }}>
            {counts.attention} QA!
          </span>
        )}
        {counts.completed > 0 && (
          <span className="pill mono" style={{ fontSize: 10, padding: '1px 6px' }}>
            {counts.completed} {isVi ? 'Lịch sử' : 'Hist'}
          </span>
        )}
        {counters.activeOpsTeams > 0 && (
          <span className="pill pill-teal mono" style={{ fontSize: 10, padding: '1px 6px' }}>
            {counters.activeOpsTeams} Ops
          </span>
        )}
        {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>

      {expanded && (
        <div
          className="hud-glass"
          style={{
            width: 390,
            maxHeight: 360,
            overflowY: 'auto',
            borderRadius: 14,
            padding: 10,
            border: '1px solid var(--border-strong)',
            boxShadow: '0 14px 36px rgba(26, 33, 42, 0.24)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 12.5 }}>
              {isVi ? 'Trung tâm Giám sát Đa Dự án' : 'Multi-Project Activity Monitor'}
            </strong>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setExpanded(false);
                onFocusProject(activeProjects[0]?.id ?? projects[0]?.id);
              }}
            >
              {isVi ? 'Mở bảng Dự án' : 'Open Projects'}
            </button>
          </div>

          {activeProjects.length === 0 ? (
            <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', padding: 6 }}>
              {isVi
                ? 'Không có dự án AI nào đang thực thi.'
                : 'No active AI development projects.'}
            </div>
          ) : (
            activeProjects.map((p) => {
              const kind = classifyProjectStatus(p);
              const latestEvent = p.activityFeed?.[0];
              const latest = p.timeline[p.timeline.length - 1];
              const canonicalAcct = p.accountId
                ? getAccountCanonicalStatus(state.aiCore, p.accountId, quotaNowMs)
                : null;
              const resetDiag =
                p.pauseInfo?.resetAt && kind === 'quota'
                  ? formatResetDiagnostics(
                      Math.max(p.pauseInfo.resetAt, quotaNowMs),
                      quotaNowMs,
                      state.locale
                    )
                  : null;
              return (
                <div
                  key={p.id}
                  className="inset-panel"
                  style={{
                    padding: '8px 10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    fontSize: 11.5,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 12 }}>{p.title}</strong>
                    <span
                      className={`pill mono ${
                        kind === 'completed' || kind === 'active' ? 'pill-teal' : 'pill-amber'
                      }`}
                      style={{ fontSize: 10 }}
                    >
                      {kind === 'approval' && <UserCheck size={10} />}
                      {kind === 'quota' && <PauseCircle size={10} />}
                      {kind === 'attention' && <AlertTriangle size={10} />}
                      {kind === 'completed' && <CheckCircle2 size={10} />}
                      {kind === 'active' && <Clock size={10} />}
                      {' '}
                      {Math.round(p.progressPct)}%
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-secondary)', fontSize: 10.5 }}>
                    <span>
                      {p.complexityTier ?? p.scope} • {p.state}
                    </span>
                    <span className="mono">
                      {getAccountDisplayName(p.accountId, state.aiCore.accounts)} → {getModelDisplayName(p.mainModelId, state.aiCore.models)}
                    </span>
                  </div>

                  <div style={{ height: 5, background: 'var(--border-soft)', borderRadius: 999, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(2, p.progressPct))}%`,
                        height: '100%',
                        background:
                          kind === 'quota'
                            ? '#c94a4a'
                            : kind === 'approval' || kind === 'attention'
                            ? 'var(--amber)'
                            : 'var(--teal)',
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 10.5, color: 'var(--ink-secondary)' }}>
                      {kind === 'quota'
                        ? canonicalAcct && !canonicalAcct.eligible
                          ? isVi
                            ? canonicalAcct.statusBadgeVi
                            : canonicalAcct.statusBadgeEn
                          : p.pauseInfo?.reason === 'subscription_inactive'
                          ? isVi
                            ? 'Gói tháng hết hạn — cần gia hạn/đổi TK'
                            : 'Monthly plan expired — renew or switch'
                          : isVi
                          ? `Tạm dừng quota${resetDiag ? ` • ${resetDiag.nextResetLabel} (${resetDiag.countdownLabel})` : ''}`
                          : `Paused quota${resetDiag ? ` • ${resetDiag.nextResetLabel} (${resetDiag.countdownLabel})` : ''}`
                        : kind === 'approval'
                        ? p.activeGate?.title ?? (isVi ? 'Chờ duyệt HITL' : 'Awaiting approval')
                        : latestEvent
                        ? latestEvent.summary
                        : latest
                        ? `${latest.taskName} (${formatCompactTokens(p.totalTokensUsed, state.locale)} tok)`
                        : p.waitingReason ?? p.state}
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ padding: '2px 8px', fontSize: 10.5 }}
                      onClick={() => {
                        setExpanded(false);
                        onFocusProject(p.id);
                      }}
                    >
                      {isVi ? 'Mở' : 'Open'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
          {historyProjects.length > 0 && (
            <details style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
                {isVi ? `Lịch sử đã bàn giao (${historyProjects.length})` : `Completed History (${historyProjects.length})`}
              </summary>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                {historyProjects.slice(0, 6).map((hp) => (
                  <div key={hp.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 4px' }}>
                    <span>{hp.title}</span>
                    <span className="mono">{hp.state} • {formatCompactTokens(hp.totalTokensUsed, state.locale)}</span>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
});
