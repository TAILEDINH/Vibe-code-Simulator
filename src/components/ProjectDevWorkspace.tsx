import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  FileCode2,
  Terminal,
  Wrench,
} from 'lucide-react';
import { BALANCE } from '../config/balance';
import { getEffectiveProjectComplexity } from '../core/demo';
import type { ScheduledActivity } from '../core/clock';
import {
  type AgentActivityEvent,
  type ProjectAgentRole,
  type ProjectWorkspaceFile,
  type StudioProject,
  type StudioProjectState,
  resolveComplexityTier,
} from '../core/projects';
import { Locale } from '../i18n/types';
import { sanitizeErrorForPlayer } from '../core/errors';
import { AgentRoleAvatar } from './visuals';

interface ProjectDevWorkspaceProps {
  project: StudioProject;
  liveTasks: ScheduledActivity[];
  simEpochMs: number;
  locale: Locale;
  logsExpanded?: boolean;
  onToggleLogs?: () => void;
  artifactsExpanded?: boolean;
  onToggleArtifacts?: () => void;
}

export type TenStageId =
  | 'requirements'
  | 'research'
  | 'design'
  | 'architecture'
  | 'implementation'
  | 'testing'
  | 'bug_fixing'
  | 'review'
  | 'acceptance'
  | 'delivery';

export type TenStageStatus =
  | 'completed'
  | 'in_progress'
  | 'waiting_approval'
  | 'blocked'
  | 'failed'
  | 'skipped'
  | 'not_started';

export interface TenStageNode {
  id: TenStageId;
  order: number;
  labelEn: string;
  labelVi: string;
  status: TenStageStatus;
}

const TEN_STAGE_DEFINITIONS: Array<{
  id: TenStageId;
  labelEn: string;
  labelVi: string;
  internalStage?: StudioProjectState;
}> = [
  { id: 'requirements', labelEn: 'Requirements', labelVi: 'Yêu cầu', internalStage: 'planning' },
  { id: 'research', labelEn: 'Research', labelVi: 'Nghiên cứu', internalStage: 'research' },
  { id: 'design', labelEn: 'Design', labelVi: 'Thiết kế', internalStage: 'design' },
  { id: 'architecture', labelEn: 'Architecture', labelVi: 'Kiến trúc', internalStage: 'architecture' },
  { id: 'implementation', labelEn: 'Implementation', labelVi: 'Lập trình', internalStage: 'implementation' },
  { id: 'testing', labelEn: 'Testing', labelVi: 'Kiểm thử', internalStage: 'qa' },
  { id: 'bug_fixing', labelEn: 'Bug Fixing', labelVi: 'Sửa lỗi', internalStage: 'revising' },
  { id: 'review', labelEn: 'Review', labelVi: 'Đánh giá', internalStage: 'packaging' },
  { id: 'acceptance', labelEn: 'Acceptance', labelVi: 'Nghiệm thu', internalStage: 'final_review' },
  { id: 'delivery', labelEn: 'Delivery', labelVi: 'Bàn giao', internalStage: 'completed' },
];

const STATE_TO_TEN_STAGE: Record<StudioProjectState, TenStageId> = {
  draft: 'requirements',
  planning: 'requirements',
  requirements_review: 'requirements',
  research: 'research',
  design: 'design',
  design_approval: 'design',
  architecture: 'architecture',
  architecture_review: 'architecture',
  implementation: 'implementation',
  milestone_review: 'review',
  qa: 'testing',
  qa_review: 'review',
  revising: 'bug_fixing',
  packaging: 'review',
  final_review: 'acceptance',
  completed: 'delivery',
  waiting_for_resources: 'implementation',
  paused: 'implementation',
  failed: 'testing',
  cancelled: 'delivery',
};

export function resolveEffectiveProjectStage(project: StudioProject): StudioProjectState {
  return project.state === 'waiting_for_resources' && project.pauseInfo
    ? project.pauseInfo.checkpointStage
    : project.state;
}

export function buildTenStagePipeline(project: StudioProject): TenStageNode[] {
  const effectiveState = resolveEffectiveProjectStage(project);
  const currentId = STATE_TO_TEN_STAGE[effectiveState] ?? 'requirements';
  const curIdx = TEN_STAGE_DEFINITIONS.findIndex((s) => s.id === currentId);
  const isBlocked = project.state === 'waiting_for_resources' || project.state === 'paused';
  const isWaitingGate = Boolean(project.activeGate);
  const hasCriticalFail =
    project.qaStatus === 'failed' ||
    (project.defects ?? []).some((d) => !d.resolved && d.severity === 'critical');

  const upgradeStages = project.upgradeMeta?.workflowStages ?? null;
  const didBugFixingInTimeline = project.timeline.some((t) => t.stage === 'revising');

  return TEN_STAGE_DEFINITIONS.map((def, idx) => {
    let status: TenStageStatus = 'not_started';

    if (project.state === 'completed') {
      if (
        upgradeStages &&
        def.internalStage &&
        !upgradeStages.includes(def.internalStage) &&
        def.id !== 'acceptance' &&
        def.id !== 'delivery'
      ) {
        status = 'skipped';
      } else if (def.id === 'bug_fixing' && !didBugFixingInTimeline) {
        status = 'skipped';
      } else {
        status = 'completed';
      }
      return { ...def, order: idx + 1, status };
    }

    if (
      upgradeStages &&
      def.internalStage &&
      idx < curIdx &&
      !upgradeStages.includes(def.internalStage) &&
      def.id !== 'acceptance' &&
      def.id !== 'delivery'
    ) {
      return { ...def, order: idx + 1, status: 'skipped' };
    }
    if (
      upgradeStages &&
      def.internalStage &&
      idx > curIdx &&
      !upgradeStages.includes(def.internalStage) &&
      def.id !== 'bug_fixing' &&
      def.id !== 'acceptance' &&
      def.id !== 'delivery'
    ) {
      return { ...def, order: idx + 1, status: 'skipped' };
    }

    if (idx < curIdx) {
      if (def.id === 'bug_fixing' && !didBugFixingInTimeline && project.openDefects === 0) {
        status = 'skipped';
      } else {
        status = 'completed';
      }
    } else if (idx === curIdx) {
      if (project.state === 'failed') status = 'failed';
      else if (isBlocked) status = 'blocked';
      else if (hasCriticalFail && def.id === 'testing') status = 'failed';
      else if (isWaitingGate) status = 'waiting_approval';
      else status = 'in_progress';
    } else {
      status = 'not_started';
    }

    return { ...def, order: idx + 1, status };
  });
}

/**
 * Computes honest project completion percentage from actual milestone stage progress
 * and active scheduled task fraction. Never inflates past pending gates or incomplete QA/delivery.
 */
export function computeHonestProjectCompletionPct(
  project: StudioProject,
  liveTasks: ScheduledActivity[]
): number {
  if (project.state === 'completed') return 100;
  const effectiveState = resolveEffectiveProjectStage(project);
  const currentId = STATE_TO_TEN_STAGE[effectiveState] ?? 'requirements';

  const upgradeStages = project.upgradeMeta?.workflowStages;
  if (upgradeStages && upgradeStages.length > 0) {
    const activeStages: StudioProjectState[] = [...upgradeStages, 'final_review'];
    const pos = Math.max(0, activeStages.indexOf(effectiveState));
    const avgTaskProg =
      liveTasks.length > 0
        ? liveTasks.reduce((s, t) => s + Math.max(0, Math.min(1, t.progress)), 0) /
          liveTasks.length
        : 0;
    const raw = Math.round(((pos + avgTaskProg * 0.85) / activeStages.length) * 95);
    return Math.max(2, Math.min(96, Math.max(raw, Math.min(95, Math.round(project.progressPct)))));
  }

  const baseByTenStage: Record<TenStageId, [number, number]> = {
    requirements: [4, 12],
    research: [12, 22],
    design: [22, 34],
    architecture: [34, 46],
    implementation: [46, 76],
    testing: [76, 86],
    bug_fixing: [82, 88],
    review: [88, 94],
    acceptance: [94, 96],
    delivery: [100, 100],
  };

  const [floor, ceil] = baseByTenStage[currentId] ?? [4, 12];
  const avgTaskProg =
    liveTasks.length > 0
      ? liveTasks.reduce((s, t) => s + Math.max(0, Math.min(1, t.progress)), 0) /
        liveTasks.length
      : project.activeGate
      ? 0.9
      : 0;

  let milestonePct = floor + (ceil - floor) * avgTaskProg;
  if (effectiveState === 'implementation' && project.subTasksTotal > 0) {
    const wave = project.implWave ?? 1;
    const waves = project.implWavesTotal ?? 1;
    const subRatio =
      ((wave - 1) * project.subTasksTotal + project.subTasksDone + avgTaskProg) /
      Math.max(1, waves * project.subTasksTotal);
    milestonePct = floor + (ceil - floor) * Math.min(1, subRatio);
  }
  if (project.activeGate && project.activeGate.gateType !== 'final_review') {
    milestonePct = Math.min(milestonePct, ceil - 1);
  }
  return Math.max(2, Math.min(96, Math.round(milestonePct)));
}

/**
 * Estimates reliable remaining in-game hours from active task durations + unvisited workflow stages.
 * Returns null when paused indefinitely on resource blockers or already completed.
 */
export function estimateRemainingSimHours(
  project: StudioProject,
  liveTasks: ScheduledActivity[],
  simEpochMs: number
): number | null {
  if (
    project.state === 'completed' ||
    project.state === 'cancelled' ||
    project.state === 'failed' ||
    project.state === 'waiting_for_resources'
  ) {
    return null;
  }

  const tier = resolveComplexityTier(project.scope, project.category, project.complexityTier);
  const scale = getEffectiveProjectComplexity(tier).stageDurationScale * (project.upgradeMeta ? 0.58 : 1);

  const activeMinsLeft = liveTasks.reduce(
    (maxLeft, t) => Math.max(maxLeft, Math.max(0, (t.completesAtSimMs - simEpochMs) / 60_000)),
    0
  );

  const pipeline = buildTenStagePipeline(project);
  const stageDefaultMins: Record<TenStageId, number> = {
    requirements: BALANCE.stageDurationsSimMinutes.planning * scale,
    research: BALANCE.stageDurationsSimMinutes.research * scale,
    design: BALANCE.stageDurationsSimMinutes.design * scale,
    architecture: BALANCE.stageDurationsSimMinutes.architecture * scale,
    implementation:
      BALANCE.stageDurationsSimMinutes.implementationTask *
      scale *
      (project.upgradeMeta ? 1 : project.implWavesTotal ?? 2),
    testing: BALANCE.stageDurationsSimMinutes.qa * scale,
    bug_fixing: 0,
    review: BALANCE.stageDurationsSimMinutes.packaging * scale,
    acceptance: 15,
    delivery: 0,
  };

  let futureMins = 0;
  for (const node of pipeline) {
    if (node.status === 'not_started') {
      futureMins += stageDefaultMins[node.id] ?? 0;
    }
  }

  const totalMins = activeMinsLeft + futureMins;
  if (totalMins <= 0) return null;
  return Math.max(0.5, Math.round((totalMins / 60) * 10) / 10);
}

export function getStageDisplayLabel(project: StudioProject, locale: Locale): string {
  const isVi = locale === 'vi';
  const effective = resolveEffectiveProjectStage(project);
  const id = STATE_TO_TEN_STAGE[effective] ?? 'requirements';
  const def = TEN_STAGE_DEFINITIONS.find((s) => s.id === id) ?? TEN_STAGE_DEFINITIONS[0];
  return isVi ? def.labelVi : def.labelEn;
}

function formatSimClockHhMm(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function describeActiveTaskText(
  act: ScheduledActivity,
  role: ProjectAgentRole,
  locale: Locale
): string {
  const isVi = locale === 'vi';
  const stage = (act.payload?.stage as StudioProjectState) ?? 'implementation';
  const p = act.progress ?? 0;

  if (stage === 'planning') {
    return p < 0.4
      ? isVi ? 'Đang phân tích yêu cầu & cấu trúc mã nguồn...' : 'Analyzing requirements & project structure...'
      : isVi ? 'Đang chốt tiêu chí & lộ trình thực thi...' : 'Finalizing scope & acceptance criteria...';
  }
  if (stage === 'research') {
    return isVi ? 'Đang nghiên cứu người dùng & ngữ cảnh domain...' : 'Researching user needs & domain patterns...';
  }
  if (stage === 'design') {
    return isVi ? 'Đang thiết kế bố cục UI & luồng tương tác...' : 'Designing UI hierarchy & responsive flows...';
  }
  if (stage === 'architecture') {
    return isVi ? 'Đang thiết kế module, hợp đồng API & dữ liệu...' : 'Architecting module contracts & data schemas...';
  }
  if (stage === 'revising') {
    return isVi ? 'Đang sửa lỗi, cập nhật bản vá & chạy kiểm tra lại...' : 'Applying defect fixes & preparing regression checks...';
  }
  if (stage === 'qa') {
    return isVi ? 'Đang chạy kiểm thử chức năng, responsive & bảo mật...' : 'Running functional, responsive & regression tests...';
  }
  if (stage === 'packaging') {
    return isVi ? 'Đang rà soát phát hành & đóng gói sản phẩm...' : 'Verifying release checks & packaging deliverable...';
  }
  if (role === 'designer') {
    return isVi ? 'Đang cập nhật giao diện & tính responsive...' : 'Updating UI components & responsive styling...';
  }
  if (role === 'architect') {
    return isVi ? 'Đang tích hợp module & rà soát ràng buộc...' : 'Integrating modules & error safeguards...';
  }
  return p < 0.5
    ? isVi ? 'Đang viết mã nguồn & cập nhật tệp...' : 'Writing implementation code & updating files...'
    : isVi ? 'Đang chạy lệnh kiểm tra build & test...' : 'Running build & unit verification checks...';
}

export function ProjectCompletionHero({
  project,
  liveTasks,
  simEpochMs,
  locale,
}: {
  project: StudioProject;
  liveTasks: ScheduledActivity[];
  simEpochMs: number;
  locale: Locale;
}) {
  const isVi = locale === 'vi';
  const pct = computeHonestProjectCompletionPct(project, liveTasks);
  const stageLabel = getStageDisplayLabel(project, locale);
  const etaHours = estimateRemainingSimHours(project, liveTasks, simEpochMs);
  const isBlocked = project.state === 'waiting_for_resources' || project.state === 'paused';
  const isWaitingApproval = Boolean(project.activeGate);
  const isCompleted = project.state === 'completed';

  const statusText = isCompleted
    ? isVi ? 'Hoàn thành & Đã bàn giao' : 'Completed & Delivered'
    : isWaitingApproval
    ? isVi ? 'Chờ bạn phê duyệt' : 'Waiting for Approval'
    : isBlocked
    ? isVi ? 'Tạm dừng — Chờ tài nguyên AI' : 'Blocked — Waiting for AI Quota'
    : isVi ? 'Đang thực thi tích cực' : 'Actively Executing';

  const barColor = isCompleted
    ? 'var(--primary)'
    : isBlocked
    ? 'var(--status-danger-text)'
    : isWaitingApproval
    ? 'var(--status-warning-text)'
    : 'var(--primary)';

  return (
    <div
      style={{
        padding: '12px 14px',
        borderRadius: 12,
        background: isWaitingApproval
          ? 'var(--status-warning-bg)'
          : isBlocked
          ? 'var(--status-danger-bg)'
          : 'var(--status-success-bg)',
        border: `1.5px solid ${
          isBlocked
            ? 'var(--status-danger-border)'
            : isWaitingApproval
            ? 'var(--status-warning-border)'
            : 'var(--status-success-border)'
        }`,
        color: 'var(--text-primary)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                color: 'var(--text-secondary)',
              }}
            >
              {isVi ? 'Tiến độ Tổng thể Dự án' : 'Overall Project Completion'}
            </span>
            {project.upgradeMeta && (
              <span className="pill pill-teal mono" style={{ fontSize: 10.5 }}>
                Upgrade {project.upgradeMeta.parentVersionNumber} → {project.upgradeMeta.targetVersionNumber}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', fontSize: 12.5 }}>
            <span>
              {isVi ? 'Giai đoạn hiện tại:' : 'Current Stage:'}{' '}
              <strong style={{ color: 'var(--text-primary)' }}>{stageLabel}</strong>
            </span>
            <span>•</span>
            <span style={{ fontWeight: 700, color: barColor }}>{statusText}</span>
            {etaHours !== null && !isWaitingApproval && (
              <>
                <span>•</span>
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  {isVi
                    ? `Ước tính còn: ~${etaHours}g trong game`
                    : `Est. Remaining: ~${etaHours}h in-game`}
                </span>
              </>
            )}
          </div>
        </div>

        <div
          className="mono"
          style={{
            fontSize: 28,
            fontWeight: 900,
            lineHeight: 1,
            color: barColor,
          }}
        >
          {pct}%
        </div>
      </div>

      {/* Prominent overall completion progress bar */}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={isVi ? 'Tiến độ hoàn thiện dự án' : 'Overall project completion'}
        style={{
          height: 11,
          borderRadius: 999,
          background: 'rgba(15, 23, 42, 0.1)',
          border: '1px solid var(--border-subtle)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${Math.max(2, pct)}%`,
            height: '100%',
            borderRadius: 999,
            background: barColor,
            transition: 'width 260ms ease',
          }}
        />
      </div>
    </div>
  );
}

export function TenStagePipelineStepper({
  project,
  locale,
}: {
  project: StudioProject;
  locale: Locale;
}) {
  const isVi = locale === 'vi';
  const nodes = buildTenStagePipeline(project);

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(98px, 1fr))',
        gap: 6,
        padding: '9px 10px',
        borderRadius: 10,
        background: 'var(--surface-recessed)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {nodes.map((node) => {
        const isCurrent =
          node.status === 'in_progress' ||
          node.status === 'waiting_approval' ||
          node.status === 'blocked' ||
          node.status === 'failed';
        const statusLabel =
          node.status === 'completed'
            ? isVi ? 'Xong' : 'Done'
            : node.status === 'in_progress'
            ? isVi ? 'Đang chạy' : 'In Progress'
            : node.status === 'waiting_approval'
            ? isVi ? 'Chờ duyệt' : 'Approval'
            : node.status === 'blocked'
            ? isVi ? 'Bị chặn' : 'Blocked'
            : node.status === 'failed'
            ? isVi ? 'Lỗi QA' : 'Failed'
            : node.status === 'skipped'
            ? isVi ? 'Bỏ qua' : 'Skipped'
            : isVi ? 'Chờ' : 'Not Started';

        const bg =
          node.status === 'completed'
            ? 'var(--status-success-bg)'
            : node.status === 'in_progress'
            ? '#DCFCE7'
            : node.status === 'waiting_approval'
            ? 'var(--status-warning-bg)'
            : node.status === 'blocked' || node.status === 'failed'
            ? 'var(--status-danger-bg)'
            : node.status === 'skipped'
            ? 'var(--surface-secondary)'
            : 'var(--surface-panel)';

        const borderColor =
          node.status === 'completed'
            ? 'var(--status-success-border)'
            : node.status === 'in_progress'
            ? 'var(--primary-accent)'
            : node.status === 'waiting_approval'
            ? 'var(--status-warning-border)'
            : node.status === 'blocked' || node.status === 'failed'
            ? 'var(--status-danger-border)'
            : 'var(--border-subtle)';

        const textColor =
          node.status === 'completed'
            ? 'var(--status-success-text)'
            : node.status === 'in_progress'
            ? 'var(--primary)'
            : node.status === 'waiting_approval'
            ? 'var(--status-warning-text)'
            : node.status === 'blocked' || node.status === 'failed'
            ? 'var(--status-danger-text)'
            : 'var(--text-muted)';

        return (
          <div
            key={node.id}
            style={{
              padding: '5px 7px',
              borderRadius: 8,
              background: bg,
              border: `${isCurrent ? '1.5px' : '1px'} solid ${borderColor}`,
              opacity: node.status === 'skipped' ? 0.65 : 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10 }}>
              <span className="mono" style={{ color: 'var(--ink-muted)' }}>
                {node.order}.
              </span>
              <span style={{ fontWeight: 700, color: textColor }}>
                {node.status === 'completed'
                  ? '✓ '
                  : node.status === 'in_progress'
                  ? '● '
                  : node.status === 'waiting_approval'
                  ? '🔔 '
                  : node.status === 'blocked' || node.status === 'failed'
                  ? '⚠ '
                  : ''}
                {statusLabel}
              </span>
            </div>
            <div
              style={{
                fontSize: 11,
                fontWeight: isCurrent ? 800 : 600,
                color: node.status === 'not_started' || node.status === 'skipped' ? 'var(--ink-secondary)' : 'var(--ink-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={isVi ? node.labelVi : node.labelEn}
            >
              {isVi ? node.labelVi : node.labelEn}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface GroupedAgentActivitySummary {
  agentKey: string;
  agentRole: ProjectAgentRole;
  displayName: string;
  status: 'working' | 'waiting' | 'blocked' | 'error' | 'completed' | 'idle';
  currentTask: string;
  latestTimestamp: number | null;
  completedTasks: string[];
  subtasks: string[];
  dependencies: string[];
  events: AgentActivityEvent[];
  outputs: string[];
  blocker?: string;
  stages: string[];
}

export interface ExecutionActivitySummary {
  eventCount: number;
  completedTaskCount: number;
  activeExecutionCount: number;
  latestEventText: string;
  errorCount: number;
  retryCount: number;
}

const AGENT_ROLE_DISPLAY: Record<ProjectAgentRole, { en: string; vi: string }> = {
  planner: { en: 'Planner Agent', vi: 'Planner Agent' },
  researcher: { en: 'Researcher Agent', vi: 'Researcher Agent' },
  designer: { en: 'Designer Agent', vi: 'Designer Agent' },
  architect: { en: 'Architect Agent', vi: 'Architect Agent' },
  coder: { en: 'Coder Agent', vi: 'Coder Agent' },
  qa: { en: 'QA Verification Agent', vi: 'QA Agent' },
  reviewer: { en: 'Reviewer Agent', vi: 'Reviewer Agent' },
};

/**
 * Groups project timeline, workspace files, live scheduled tasks, and activity events
 * hierarchically into compact per-Agent entries (`Project -> Stage -> Agent -> Task -> Events`).
 */
export function groupProjectAgentActivities(
  project: StudioProject,
  liveTasks: ScheduledActivity[],
  locale: Locale = 'en'
): GroupedAgentActivitySummary[] {
  const isVi = locale === 'vi';
  const roles = new Set<ProjectAgentRole>(project.teamRoles ?? ['planner', 'coder', 'qa']);
  for (const t of liveTasks) {
    if (t.payload?.agentRole) roles.add(t.payload.agentRole as ProjectAgentRole);
  }
  for (const ev of project.activityFeed ?? []) {
    roles.add(ev.agentRole);
  }
  for (const tl of project.timeline ?? []) {
    roles.add(tl.agentRole);
  }

  const stageDeps: Record<string, string[]> = {
    planning: [],
    research: ['planning'],
    design: ['planning', 'research'],
    architecture: ['research', 'design'],
    implementation: ['design', 'architecture'],
    qa: ['implementation'],
    revising: ['qa'],
    packaging: ['qa'],
    final_review: ['packaging'],
  };

  return Array.from(roles).map((role) => {
    const roleEvents = (project.activityFeed ?? []).filter((e) => e.agentRole === role);
    const roleTimeline = (project.timeline ?? []).filter((t) => t.agentRole === role);
    const roleLive = liveTasks.filter((a) => (a.payload?.agentRole as ProjectAgentRole) === role);
    const roleFiles = (project.workspaceFiles ?? []).filter((f) => f.agentRole === role);

    const hasError = roleEvents.some((e) => e.eventType === 'error') || roleTimeline.some((t) => t.status === 'failed');
    const isBlocked =
      project.state === 'waiting_for_resources' &&
      project.pauseInfo?.checkpointAgentRole === role;
    const isWaitingGate =
      Boolean(project.activeGate) &&
      (role === 'reviewer' || role === 'qa' || role === 'planner' || role === 'designer');

    const status: GroupedAgentActivitySummary['status'] =
      roleLive.length > 0
        ? 'working'
        : isBlocked
        ? 'blocked'
        : hasError && project.qaStatus === 'failed'
        ? 'error'
        : isWaitingGate
        ? 'waiting'
        : roleTimeline.some((t) => t.status === 'completed') || roleEvents.length > 0
        ? 'completed'
        : 'idle';

    const latestEv = roleEvents[0];
    const currentTask = roleLive[0]
      ? describeActiveTaskText(roleLive[0], role, locale)
      : isBlocked && project.pauseInfo
      ? project.pauseInfo.checkpointTaskName
      : latestEv
      ? latestEv.summary
      : roleTimeline[0]?.taskName ??
        (isVi ? 'Sẵn sàng khi đến lượt giai đoạn' : 'Standing by for assigned stage');

    const timestamps: number[] = [
      ...roleEvents.map((e) => e.timestamp),
      ...roleTimeline.map((t) => t.completedAtSimMs),
      ...roleLive.map((a) => a.startedAtSimMs),
    ];
    const latestTimestamp = timestamps.length > 0 ? Math.max(...timestamps) : null;

    const stages = Array.from(
      new Set([
        ...roleLive.map((a) => String(a.payload?.stage ?? project.state)),
        ...roleTimeline.map((t) => t.stage),
        ...roleEvents.map((e) => e.stage),
      ])
    );

    const dependencies = Array.from(
      new Set(stages.flatMap((st) => stageDeps[st] ?? []))
    );

    const completedTasks = roleTimeline
      .filter((t) => t.status === 'completed')
      .map((t) => `${t.stage}: ${t.taskName} (${Math.round(t.tokensUsed)} tok)`);

    const subtasks = Array.from(
      new Set([
        ...roleLive.map((a) => String(a.payload?.taskName ?? a.title)),
        ...roleTimeline.map((t) => t.taskName),
      ])
    );

    const outputs = [
      ...roleFiles.map((f) => `${f.path} [${f.operation}]`),
      ...roleTimeline.map((t) => t.resultSummary),
    ].slice(0, 8);

    const blocker = isBlocked
      ? project.pauseInfo?.message
        ? sanitizeErrorForPlayer(project.pauseInfo.message, locale).fullMessage
        : undefined
      : hasError
      ? roleEvents.find((e) => e.eventType === 'error')?.summary
      : undefined;

    return {
      agentKey: role,
      agentRole: role,
      displayName: AGENT_ROLE_DISPLAY[role]?.[isVi ? 'vi' : 'en'] ?? String(role),
      status,
      currentTask,
      latestTimestamp,
      completedTasks,
      subtasks,
      dependencies,
      events: roleEvents,
      outputs,
      blocker,
      stages,
    };
  });
}

export function buildExecutionActivitySummary(
  project: StudioProject,
  liveTasks: ScheduledActivity[],
  locale: Locale = 'en'
): ExecutionActivitySummary {
  const isVi = locale === 'vi';
  const feed = project.activityFeed ?? [];
  const terminals = project.terminalHistory ?? [];
  const errorCount =
    feed.filter((e) => e.eventType === 'error' || e.eventType === 'paused').length +
    terminals.filter((t) => t.outcome === 'error').length +
    (project.defects ?? []).filter((d) => !d.resolved).length;
  const retryCount =
    project.revisionCount +
    (project.timeline ?? []).filter((t) => t.stage === 'revising' || t.status === 'failed').length;
  const completedTaskCount = (project.timeline ?? []).filter(
    (t) => t.status === 'completed'
  ).length;
  const latestEventText = liveTasks[0]
    ? describeActiveTaskText(
        liveTasks[0],
        (liveTasks[0].payload?.agentRole as ProjectAgentRole) ?? 'coder',
        locale
      )
    : feed[0]?.summary ??
      (isVi ? 'Chưa có sự kiện thực thi' : 'No execution events yet');

  return {
    eventCount: feed.length,
    completedTaskCount,
    activeExecutionCount: liveTasks.length,
    latestEventText,
    errorCount,
    retryCount,
  };
}

export function ProjectDevWorkspace({
  project,
  liveTasks,
  locale,
  logsExpanded = false,
  onToggleLogs,
  artifactsExpanded = false,
  onToggleArtifacts,
}: ProjectDevWorkspaceProps) {
  const isVi = locale === 'vi';
  const files: ProjectWorkspaceFile[] = project.workspaceFiles ?? [];
  const feed: AgentActivityEvent[] = project.activityFeed ?? [];
  const terminals = project.terminalHistory ?? [];
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [expandedAgentKey, setExpandedAgentKey] = useState<string | null>(null);
  const [localExecOpen, setLocalExecOpen] = useState(false);

  const isExecOpen = onToggleLogs ? logsExpanded : localExecOpen;
  const toggleExec = onToggleLogs ?? (() => setLocalExecOpen((v) => !v));

  const activeFile = files.find((f) => f.path === selectedFilePath) ?? files[0] ?? null;
  const agentGroups = groupProjectAgentActivities(project, liveTasks, locale);
  const execSummary = buildExecutionActivitySummary(project, liveTasks, locale);

  const criticalDefects = (project.defects ?? []).filter(
    (d) => !d.resolved && d.severity === 'critical'
  );
  const needsAttention =
    Boolean(project.activeGate) ||
    project.state === 'waiting_for_resources' ||
    project.state === 'failed' ||
    project.qaStatus === 'failed' ||
    criticalDefects.length > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Always-Visible Alert Indicator so Critical Issues are NEVER hidden inside collapsed rows */}
      {needsAttention && (
        <div
          className="inset-panel"
          style={{
            background:
              project.state === 'failed' || project.qaStatus === 'failed'
                ? 'var(--status-danger-bg)'
                : 'var(--status-warning-bg)',
            border: `1px solid ${
              project.state === 'failed' || project.qaStatus === 'failed'
                ? 'var(--status-danger-border)'
                : 'var(--status-warning-border)'
            }`,
            fontSize: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color:
                project.state === 'failed' || project.qaStatus === 'failed'
                  ? 'var(--status-danger-text)'
                  : 'var(--status-warning-text)',
              fontWeight: 700,
            }}
          >
            <AlertTriangle size={14} />
            <span>
              {project.activeGate
                ? isVi
                  ? `Cần phê duyệt người chơi: ${project.activeGate.title}`
                  : `Approval Required: ${project.activeGate.title}`
                : project.state === 'waiting_for_resources' && project.pauseInfo
                ? sanitizeErrorForPlayer(project.pauseInfo.message, locale).fullMessage
                : project.qaStatus === 'failed' || criticalDefects.length > 0
                ? isVi
                  ? `QA Cảnh báo: ${criticalDefects.length} lỗi nghiêm trọng cần xử lý trước khi bàn giao`
                  : `QA Blocked: ${criticalDefects.length} critical defect(s) require fixing`
                : isVi
                ? 'Dự án gặp lỗi nghiêm trọng cần can thiệp'
                : 'Project execution requires attention'}
            </span>
          </div>
          {execSummary.errorCount > 0 && (
            <span className="pill pill-amber mono" style={{ fontSize: 10 }}>
              {execSummary.errorCount} {isVi ? 'cảnh báo' : 'alerts'}
            </span>
          )}
        </div>
      )}

      {/* Compact Hierarchical Agent Activity Panel (1 compact row per Agent -> click to expand) */}
      <div
        style={{
          borderRadius: 10,
          border: '1px solid var(--border-subtle)',
          background: 'var(--surface-secondary)',
          color: 'var(--text-primary)',
          padding: '9px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Bot size={14} color="var(--primary)" />
            <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
              {isVi ? 'Hoạt động từng Agent' : 'Agent Activity'}
            </strong>
            <span className="pill mono" style={{ fontSize: 10 }}>
              {agentGroups.filter((g) => g.status === 'working').length} {isVi ? 'đang chạy' : 'working'}
            </span>
          </div>
          <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
            {isVi ? 'Nhấn vào Agent để mở/đóng chi tiết' : 'Click an Agent row to expand details'}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {agentGroups.map((grp) => {
            const isOpen = expandedAgentKey === grp.agentKey;
            const timeStr = grp.latestTimestamp ? formatSimClockHhMm(grp.latestTimestamp) : '--:--';
            const statusText =
              grp.status === 'working'
                ? isVi ? 'Đang chạy' : 'Working'
                : grp.status === 'blocked'
                ? isVi ? 'Bị chặn' : 'Blocked'
                : grp.status === 'waiting'
                ? isVi ? 'Chờ duyệt' : 'Waiting'
                : grp.status === 'error'
                ? isVi ? 'Lỗi' : 'Error'
                : grp.status === 'completed'
                ? isVi ? 'Xong' : 'Done'
                : isVi ? 'Chờ lượt' : 'Idle';

            return (
              <div
                key={grp.agentKey}
                style={{
                  border: `1px solid ${grp.status === 'working' ? 'var(--status-success-border)' : 'var(--border-subtle)'}`,
                  borderRadius: 8,
                  background: 'var(--surface-panel)',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  onClick={() => setExpandedAgentKey(isOpen ? null : grp.agentKey)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '7px 10px',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, flex: 1 }}>
                    {isOpen ? <ChevronDown size={13} color="var(--text-secondary)" /> : <ChevronRight size={13} color="var(--text-secondary)" />}
                    <AgentRoleAvatar
                      role={grp.agentRole}
                      size={20}
                      status={grp.status === 'working' ? 'working' : 'idle'}
                    />
                    <strong style={{ fontSize: 11.5, whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>{grp.displayName}</strong>
                    <span
                      style={{
                        fontSize: 11,
                        color: 'var(--text-secondary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {grp.currentTask}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <span
                      className={`pill mono ${
                        grp.status === 'working' || grp.status === 'completed'
                          ? 'pill-teal'
                          : grp.status === 'blocked' || grp.status === 'waiting' || grp.status === 'error'
                          ? 'pill-amber'
                          : ''
                      }`}
                      style={{ fontSize: 9.5, padding: '1px 6px' }}
                    >
                      {statusText}
                    </span>
                    <span className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {timeStr}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div
                    style={{
                      padding: '8px 11px',
                      borderTop: '1px solid var(--border-subtle)',
                      background: 'var(--surface-recessed)',
                      color: 'var(--text-primary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                      fontSize: 11.5,
                    }}
                  >
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>{isVi ? 'Nhiệm vụ hiện tại:' : 'Current Task:'}</strong>{' '}
                      {grp.currentTask}
                    </div>
                    {grp.stages.length > 0 && (
                      <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {isVi ? 'Giai đoạn:' : 'Stages:'} {grp.stages.join(' → ')}
                        {grp.dependencies.length > 0 && ` • Deps: ${grp.dependencies.join(', ')}`}
                      </div>
                    )}
                    {grp.blocker && (
                      <div style={{ color: 'var(--status-warning-text)', fontWeight: 700 }}>
                        ⚠ {isVi ? 'Điểm nghẽn:' : 'Blocker:'} {grp.blocker}
                      </div>
                    )}
                    {grp.completedTasks.length > 0 && (
                      <div>
                        <strong>{isVi ? 'Tác vụ đã xong:' : 'Completed Tasks:'}</strong>
                        <ul style={{ margin: '2px 0 0', paddingLeft: 16 }}>
                          {grp.completedTasks.slice(0, 4).map((ct, idx) => (
                            <li key={idx}>{ct}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {grp.outputs.length > 0 && (
                      <div>
                        <strong>{isVi ? 'Kết quả / Tệp đầu ra:' : 'Outputs & Files:'}</strong>{' '}
                        <span className="mono" style={{ fontSize: 10.5 }}>{grp.outputs.slice(0, 3).join(' • ')}</span>
                      </div>
                    )}
                    {grp.events.length > 0 && (
                      <div>
                        <strong>{isVi ? 'Sự kiện gần đây:' : 'Recent Events:'}</strong>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2 }}>
                          {grp.events.slice(0, 4).map((ev) => (
                            <div key={ev.id} style={{ color: 'var(--text-secondary)' }}>
                              <span className="mono" style={{ fontSize: 10 }}>[{formatSimClockHhMm(ev.timestamp)}]</span>{' '}
                              {ev.summary}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Expandable Execution & Code Activity Panel (Collapsed Single Summary Row by Default) */}
      <div
        style={{
          borderRadius: 10,
          border: `1px solid ${execSummary.errorCount > 0 ? 'var(--status-warning-border)' : 'var(--border-subtle)'}`,
          background: 'var(--surface-secondary)',
          color: 'var(--text-primary)',
          overflow: 'hidden',
        }}
      >
        <button
          type="button"
          onClick={toggleExec}
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            padding: '8px 10px',
            border: 'none',
            background: 'transparent',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1, flexWrap: 'wrap' }}>
            {isExecOpen ? <ChevronDown size={14} color="var(--text-secondary)" /> : <ChevronRight size={14} color="var(--text-secondary)" />}
            <Activity size={13} color="var(--status-info-text)" />
            <strong style={{ fontSize: 12, color: 'var(--text-primary)' }}>
              {isVi ? 'Hoạt động Thực thi & Mã nguồn' : 'Execution Activity'}
            </strong>
            <span className="pill mono" style={{ fontSize: 10 }}>
              {execSummary.eventCount} {isVi ? 'sự kiện' : 'events'} • {execSummary.completedTaskCount} {isVi ? 'xong' : 'completed'} • {execSummary.activeExecutionCount} {isVi ? 'đang chạy' : 'active'}
            </span>
            {artifactsExpanded !== undefined && files.length > 0 && (
              <span className="pill mono" style={{ fontSize: 10 }}>
                {files.length} {isVi ? 'tệp' : 'files'}
              </span>
            )}
            {execSummary.errorCount > 0 && (
              <span className="pill pill-amber mono" style={{ fontSize: 10 }}>
                ⚠ {execSummary.errorCount} {isVi ? 'lỗi' : 'issues'}
              </span>
            )}
          </div>
          {!isExecOpen && (
            <span
              style={{
                fontSize: 11,
                color: 'var(--text-secondary)',
                maxWidth: '40%',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {execSummary.latestEventText}
            </span>
          )}
        </button>

        {isExecOpen && (
          <div
            style={{
              padding: '8px 10px 10px',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {onToggleArtifacts && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                  {isVi ? 'Số lần chỉnh sửa/thử lại:' : 'Retries/Revisions:'} {execSummary.retryCount}
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={onToggleArtifacts}
                >
                  <Code2 size={12} />
                  {isVi ? `Tệp & Diffs (${files.length})` : `Code Artifacts (${files.length})`}
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 8 }}>
              <div
                style={{
                  background: 'var(--surface-panel)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: '8px 10px',
                  maxHeight: 200,
                  overflowY: 'auto',
                  color: 'var(--text-primary)',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, marginBottom: 5, color: 'var(--text-primary)' }}>
                  {isVi ? 'Dòng Thời gian Sự kiện Thực thi' : 'Chronological Execution Events'} ({feed.length})
                </div>
                {feed.length === 0 ? (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {isVi ? 'Đang khởi tạo...' : 'Initializing execution log...'}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {feed.slice(0, 18).map((ev) => (
                      <div key={ev.id} style={{ fontSize: 11, display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                        <span className="mono" style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                          {formatSimClockHhMm(ev.timestamp)}
                        </span>
                        <span style={{ flexShrink: 0, marginTop: 1 }}>
                          {ev.eventType === 'error' || ev.eventType === 'paused' ? (
                            <AlertTriangle size={11} color="var(--status-danger-text)" />
                          ) : ev.eventType === 'fixing' ? (
                            <Wrench size={11} color="var(--status-warning-text)" />
                          ) : ev.eventType === 'completed' || ev.eventType === 'test_result' ? (
                            <CheckCircle2 size={11} color="var(--status-success-text)" />
                          ) : (
                            <Bot size={11} color="var(--status-info-text)" />
                          )}
                        </span>
                        <span style={{ color: ev.eventType === 'error' ? 'var(--status-danger-text)' : 'var(--text-primary)' }}>
                          {ev.summary}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{
                  background: 'var(--surface-recessed)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  borderRadius: 8,
                  padding: '7px 9px',
                  maxHeight: 200,
                  overflowY: 'auto',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 800, color: 'var(--accent-teal)', marginBottom: 5 }}>
                  <Terminal size={12} />
                  <span>{isVi ? 'Terminal, Build & Kết quả Kiểm thử' : 'Terminal, Build & Test Output'}</span>
                </div>
                {terminals.length === 0 ? (
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                    &gt; {isVi ? 'Chờ lệnh thực thi...' : 'Waiting for build/test output...'}
                  </div>
                ) : (
                  <div className="mono" style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 10.5 }}>
                    {terminals.slice(0, 8).map((term) => (
                      <div key={term.id}>
                        <div style={{ color: 'var(--text-muted)', fontSize: 9.5 }}>
                          [{formatSimClockHhMm(term.timestamp)}] {term.command}
                        </div>
                        {term.lines.map((line, i) => (
                          <div
                            key={i}
                            style={{
                              color:
                                term.outcome === 'error' && i > 0
                                  ? 'var(--status-danger-text)'
                                  : line.startsWith('PASS') || line.includes('passed') || line.includes('succeeded')
                                  ? 'var(--status-success-text)'
                                  : 'var(--text-primary)',
                            }}
                          >
                            {line}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {files.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {files.slice(0, 10).map((f) => {
                    const selected = activeFile?.path === f.path;
                    return (
                      <button
                        key={f.path}
                        type="button"
                        onClick={() => setSelectedFilePath(f.path)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 10.5,
                          padding: '2px 7px',
                          borderRadius: 6,
                          cursor: 'pointer',
                          border: `1px solid ${selected ? 'var(--primary-accent)' : 'var(--border-subtle)'}`,
                          background: selected ? 'var(--status-success-bg)' : 'var(--surface-panel)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <FileCode2 size={10} />
                        <span className="mono">{f.path}</span>
                        <span style={{ fontSize: 9, textTransform: 'uppercase', color: f.operation === 'fixed' ? 'var(--status-warning-text)' : 'var(--status-success-text)' }}>
                          {f.operation}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {activeFile && (
                  <pre
                    className="mono"
                    style={{
                      margin: 0,
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--surface-recessed)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                      fontSize: 10.5,
                      lineHeight: 1.45,
                      overflow: 'auto',
                      maxHeight: 165,
                    }}
                  >
                    {activeFile.snippet}
                  </pre>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
