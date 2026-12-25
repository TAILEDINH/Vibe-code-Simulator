import { isVietnameseLocale } from '../../i18n/locales';
import { StudioProject } from '../../core/projects';
import { Locale } from '../../i18n/types';
import { AgentRoleAvatar } from './AgentRoleAvatar';
import { GameIcon } from './GameIcon';

interface WorkflowPipelineDiagramProps {
  project: StudioProject;
  locale: Locale;
}

type StageKey = 'plan' | 'research' | 'design' | 'code_branch' | 'qa' | 'done';

function resolveCurrentStage(state: StudioProject['state']): {
  idx: number;
  inGate: boolean;
  isPaused: boolean;
} {
  const isPaused = state === 'waiting_for_resources' || state === 'paused';
  switch (state) {
    case 'draft':
    case 'planning':
      return { idx: 0, inGate: false, isPaused };
    case 'requirements_review':
      return { idx: 0, inGate: true, isPaused };
    case 'research':
      return { idx: 1, inGate: false, isPaused };
    case 'design':
      return { idx: 2, inGate: false, isPaused };
    case 'design_approval':
    case 'architecture_review':
      return { idx: 2, inGate: true, isPaused };
    case 'implementation':
    case 'revising':
      return { idx: 3, inGate: false, isPaused };
    case 'milestone_review':
      return { idx: 3, inGate: true, isPaused };
    case 'qa':
      return { idx: 4, inGate: false, isPaused };
    case 'qa_review':
    case 'final_review':
      return { idx: 4, inGate: true, isPaused };
    case 'completed':
      return { idx: 5, inGate: false, isPaused };
    default:
      return { idx: 0, inGate: false, isPaused };
  }
}

/**
 * Connected visual workflow diagram mirroring real StudioProject progress:
 * sequential stages, 3 parallel implementation branches, HITL gates, and quota pause alerts.
 */
export function WorkflowPipelineDiagram({
  project,
  locale,
}: WorkflowPipelineDiagramProps) {
  const isVi = isVietnameseLocale(locale);
  const cur = resolveCurrentStage(
    project.state === 'waiting_for_resources' && project.pauseInfo
      ? project.pauseInfo.checkpointStage
      : project.state
  );
  const paused = project.state === 'waiting_for_resources';

  const nodes: Array<{
    key: StageKey;
    idx: number;
    role: string;
    label: string;
    hasGateAfter?: boolean;
  }> = [
    { key: 'plan', idx: 0, role: 'planner', label: isVi ? 'Lập kế hoạch' : 'Plan', hasGateAfter: true },
    { key: 'research', idx: 1, role: 'researcher', label: isVi ? 'Nghiên cứu' : 'Research' },
    { key: 'design', idx: 2, role: 'designer', label: isVi ? 'Thiết kế' : 'Design', hasGateAfter: true },
    { key: 'code_branch', idx: 3, role: 'coder', label: isVi ? '3x Build song song' : 'Parallel Build (x3)' },
    { key: 'qa', idx: 4, role: 'qa', label: isVi ? 'QA & Duyệt' : 'QA Review', hasGateAfter: true },
    { key: 'done', idx: 5, role: 'reviewer', label: isVi ? 'Bàn giao' : 'Deliver' },
  ];

  return (
    <div
      style={{
        background: 'var(--bg-tint)',
        border: '1px solid var(--border-soft)',
        borderRadius: 13,
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800 }}>
          <GameIcon name="orchestration" size={14} color="var(--teal-dark)" />
          <span>{isVi ? 'Luồng thực thi & Cổng duyệt (HITL)' : 'Live Execution Pipeline & HITL Gates'}</span>
        </span>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 11 }}>
          <span className="pill mono" style={{ padding: '2px 8px' }}>
            {project.subTasksDone}/{project.subTasksTotal} {isVi ? 'bước' : 'tasks'}
          </span>
          {paused && (
            <span className="pill" style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '2px 8px' }}>
              <GameIcon name="quota" size={11} color="var(--danger)" />
              {isVi ? 'Tạm dừng — Hết Quota' : 'Paused — Quota'}
            </span>
          )}
          {project.activeGate && !paused && (
            <span className="pill pill-amber" style={{ padding: '2px 8px' }}>
              <GameIcon name="approval" size={11} />
              {isVi ? 'Chờ Human duyệt' : 'HITL Approval'}
            </span>
          )}
        </div>
      </div>

      {/* Horizontal Scroll-Safe Visual Pipeline */}
      <div style={{ overflowX: 'auto', paddingBottom: 2 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            minWidth: 560,
          }}
        >
          {nodes.map((node, i) => {
            const completed = cur.idx > node.idx || (project.state === 'completed' && node.idx === 5);
            const active = !completed && cur.idx === node.idx;
            const roleStatus =
              active && paused
                ? 'paused'
                : active && cur.inGate
                ? 'waiting'
                : active
                ? 'working'
                : 'idle';

            return (
              <div key={node.key} style={{ display: 'flex', alignItems: 'center', gap: 6, flex: node.key === 'code_branch' ? 1.3 : 1 }}>
                {/* Stage Card */}
                <div
                  style={{
                    flex: 1,
                    padding: '7px 8px',
                    borderRadius: 10,
                    background: completed
                      ? 'var(--sage-soft)'
                      : active
                      ? paused
                        ? 'var(--danger-soft)'
                        : 'var(--teal-soft)'
                      : 'var(--paper)',
                    border: `1.5px solid ${
                      completed
                        ? 'var(--sage)'
                        : active
                        ? paused
                          ? 'var(--danger)'
                          : 'var(--teal)'
                        : 'var(--border-soft)'
                    }`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  {node.key === 'code_branch' ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <AgentRoleAvatar role="coder" size={26} status={active ? roleStatus : undefined} />
                      <AgentRoleAvatar role="subagent" size={24} status={active ? roleStatus : undefined} />
                      <AgentRoleAvatar role="architect" size={26} status={active ? roleStatus : undefined} />
                    </div>
                  ) : (
                    <AgentRoleAvatar
                      role={node.role}
                      size={28}
                      status={active ? roleStatus : undefined}
                    />
                  )}
                  <span style={{ fontSize: 10.5, fontWeight: 700, textAlign: 'center', lineHeight: 1.15 }}>
                    {node.label}
                  </span>
                </div>

                {/* Directional Edge + Optional HITL Diamond */}
                {i < nodes.length - 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
                    <svg width="26" height="18" viewBox="0 0 26 18" fill="none">
                      <line
                        x1="2"
                        y1="9"
                        x2="21"
                        y2="9"
                        stroke={completed ? '#347d83' : active ? '#e7a45b' : '#c3b7a3'}
                        strokeWidth="2"
                        strokeDasharray={active && !paused ? '4 3' : undefined}
                        className={active && !paused ? 'flow-dash-anim' : undefined}
                      />
                      <polygon
                        points="19,5 25,9 19,13"
                        fill={completed ? '#347d83' : active ? '#e7a45b' : '#c3b7a3'}
                      />
                    </svg>
                    {node.hasGateAfter && (
                      <span
                        title="Human-in-the-Loop Gate"
                        style={{
                          width: 14,
                          height: 14,
                          transform: 'rotate(45deg)',
                          borderRadius: 3,
                          background:
                            active && cur.inGate
                              ? 'var(--amber)'
                              : completed
                              ? 'var(--teal)'
                              : 'var(--bg-subtle)',
                          border: '1.5px solid var(--paper)',
                          boxShadow: active && cur.inGate ? '0 0 0 3px rgba(231,164,91,0.35)' : undefined,
                          flexShrink: 0,
                        }}
                      />
                    )}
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
