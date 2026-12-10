import { BALANCE, ProjectComplexityTier } from '../../config/balance';
import {
  RETIRED_LEGACY_MODEL_IDS,
  abortActiveStream,
  advanceStreamTurnConsumption,
  clearStreamAccumulator,
  diagnoseSubscriptionQuota,
  estimateRequestTokens,
  finishStreamTurn,
  getAccountQuotaStatus,
  getSelectableModelsForSubscription,
  reconcileAllPools,
  reserveRouteForStream,
  selectAndExecuteRoute,
} from '../ai';
import type { AiCoreState, CoreModelSpec, TaskCategory } from '../ai/types';
import { scheduleActivity } from '../clock';
import type { GameClockState, ScheduledActivity } from '../clock';
import type { UpgradeImprovementCategory } from '../products/userReviews';
import { SkillId, SkillState } from '../../types/game';
import { STUDIO_IDEA_CATALOG, StudioIdeaCategory } from './ideaCatalog';
import {
  AcademyEfficiencyInput,
  DefectCategory,
  ProjectContextState,
  ProjectDefect,
  buildContextAwareProjectRequest,
  computePreflightTokenRanges,
  createInitialProjectContextState,
  resolveComplexityTier,
} from './tokenEconomy';

export type ProjectAutonomyMode = 'manual' | 'balanced' | 'autonomous';

export type StudioProjectState =
  | 'draft'
  | 'planning'
  | 'requirements_review'
  | 'research'
  | 'design'
  | 'design_approval'
  | 'architecture'
  | 'architecture_review'
  | 'implementation'
  | 'milestone_review'
  | 'qa'
  | 'qa_review'
  | 'packaging'
  | 'final_review'
  | 'revising'
  | 'waiting_for_resources'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ProjectAgentRole =
  | 'planner'
  | 'researcher'
  | 'designer'
  | 'architect'
  | 'coder'
  | 'qa'
  | 'reviewer';

export type HumanGateType =
  | 'requirements_review'
  | 'design_approval'
  | 'architecture_review'
  | 'milestone_review'
  | 'qa_review'
  | 'final_review';

export interface HumanGateOption {
  id: string;
  label: string;
  impactSummary: string;
}

export interface HumanGateContext {
  gateType: HumanGateType;
  title: string;
  summary: string;
  options: HumanGateOption[];
  proposedFeatures?: string[];
  defectCount?: number;
  currentQualityScore?: number;
}

export interface ProjectTimelineEntry {
  id: string;
  stage: StudioProjectState;
  taskName: string;
  agentRole: ProjectAgentRole;
  subAgentName?: string;
  modelId: string;
  accountId: string;
  subscriptionInstanceId: string | null;
  quotaPoolIdsCharged: string[];
  startedAtSimMs: number;
  completedAtSimMs: number;
  tokensUsed: number;
  costUsd: number;
  status: 'completed' | 'failed';
  resultSummary: string;
  error?: string;
}

export type ProjectWaitingReason =
  | 'quota_reset'
  | 'manual_account_selection'
  | 'human_approval'
  | 'agent_availability'
  | 'concurrency_availability'
  | 'player_decision'
  | 'failed_prerequisite';

export type ProjectMonetizationChoice =
  | 'none'
  | 'advertising'
  | 'subscription'
  | 'one_time'
  | 'saas'
  | 'b2b_service';

export interface ProjectSetupConfig {
  ideaId: string;
  title: string;
  category: StudioIdeaCategory;
  vision: string;
  targetAudience: string;
  mainProblem: string;
  coreFeatures: string[];
  visualDirection: string;
  priority: 'speed' | 'balanced' | 'quality';
  scope: 'mvp' | 'standard' | 'ambitious';
  complexityTier?: ProjectComplexityTier;
  monetizationModel?: ProjectMonetizationChoice;
  qualityTarget: number;
  deadlineDays: number;
  budgetUsd: number;
  providerId: string;
  accountId: string;
  subscriptionInstanceId: string;
  mainModelId: string;
  fallbackModelId?: string | null;
  useRouterPolicy: boolean;
  autonomyMode: ProjectAutonomyMode;
  teamRoles: ProjectAgentRole[];
  skills?: Record<SkillId, SkillState>;
  academy?: AcademyEfficiencyInput;
  targetProductId?: string | null;
  upgradeMeta?: Partial<ProjectUpgradeMeta> & {
    parentProductId: string;
    improvementCategories: UpgradeImprovementCategory[];
    improvementDescription: string;
  };
  contextFocusMode?: 'focused' | 'auto' | 'bloated';
}

export interface ProjectUpgradeMeta {
  parentProductId: string;
  sourceProjectId: string;
  parentVersionId: string;
  parentVersionNumber: string;
  targetVersionNumber: string;
  changeRequestId: string;
  improvementCategories: UpgradeImprovementCategory[];
  improvementDescription: string;
  acceptanceCriteria: string[];
  existingFilesSnapshot: string[];
  workflowStages: StudioProjectState[];
}

export interface ProjectPauseInfo {
  reason:
    | 'quota_exhausted'
    | 'subscription_inactive'
    | 'account_inactive'
    | 'concurrency_limit'
    | 'budget_exhausted'
    | 'model_incompatible';
  message: string;
  providerId: string;
  accountId: string;
  subscriptionInstanceId: string;
  modelId: string;
  quotaUsed: number;
  quotaTotal: number;
  quotaRemaining: number;
  requiredTokens?: number;
  availableTokens?: number;
  resetAt: number | null;
  quotaWindowType: 'five_hour' | 'weekly';
  pausedAtSimMs: number;
  checkpointStage: StudioProjectState;
  checkpointTaskName: string;
  checkpointAgentRole: ProjectAgentRole;
  checkpointSubKey?: string;
  checkpointSubAgentName?: string;
  checkpointDurationSimMinutes: number;
  checkpointRemainingTurns?: number;
  checkpointSubtaskRemainingTurns?: Record<string, number>;
  checkpointIsRevision?: boolean;
  checkpointFixDefects?: boolean;
  checkpointIsRefactor?: boolean;
  checkpointIsRetest?: boolean;
  waitingForReset: boolean;
}

export interface ProjectPreflightResult {
  ok: boolean;
  blockers: string[];
  estimatedTokensMin: number;
  estimatedTokensMax: number;
  optimisticTokens?: number;
  expectedTokens?: number;
  highReworkTokens?: number;
  riskFactors?: string[];
  estimatedCostUsd: number;
  estimatedSimHours: number;
  parallelTasksCount: number;
  riskLevel: 'low' | 'medium' | 'high';
  requiredHumanGates: HumanGateType[];
}

export type AgentActivityEventType =
  | 'started'
  | 'thinking'
  | 'reading_file'
  | 'editing_file'
  | 'running_command'
  | 'test_result'
  | 'error'
  | 'fixing'
  | 'completed'
  | 'paused'
  | 'gate_waiting';

export interface AgentActivityEvent {
  id: string;
  projectId: string;
  taskId: string;
  agentId: string;
  agentRole: ProjectAgentRole;
  executionId: string;
  stage: StudioProjectState;
  eventType: AgentActivityEventType;
  timestamp: number;
  status: 'in_progress' | 'completed' | 'failed' | 'waiting';
  summary: string;
  artifactPath?: string;
  command?: string;
}

export interface ProjectWorkspaceFile {
  path: string;
  language: string;
  operation: 'created' | 'edited' | 'fixed' | 'reviewed';
  lastModifiedSimMs: number;
  agentRole: ProjectAgentRole;
  stage: StudioProjectState;
  snippet: string;
}

export interface ProjectTerminalEntry {
  id: string;
  projectId: string;
  taskId: string;
  executionId: string;
  timestamp: number;
  command: string;
  lines: string[];
  outcome: 'ok' | 'error' | 'running';
}

export interface StudioProject {
  id: string;
  ideaId: string;
  title: string;
  category: StudioIdeaCategory;
  taskCategory: TaskCategory;
  vision: string;
  targetAudience: string;
  mainProblem: string;
  coreFeatures: string[];
  visualDirection: string;
  priority: 'speed' | 'balanced' | 'quality';
  scope: 'mvp' | 'standard' | 'ambitious';
  complexityTier?: ProjectComplexityTier;
  monetizationModel?: ProjectMonetizationChoice;
  /** Architectural hook reserved for future execution modes (guided default; Turbo NOT enabled). */
  executionMode?: 'guided';
  qualityTarget: number;
  deadlineSimMs: number;
  budgetUsd: number;
  providerId: string;
  accountId: string;
  subscriptionInstanceId: string;
  mainModelId: string;
  fallbackModelId: string | null;
  useRouterPolicy: boolean;
  autonomyMode: ProjectAutonomyMode;
  teamRoles: ProjectAgentRole[];
  state: StudioProjectState;
  waitingReason?: ProjectWaitingReason | null;
  progressPct: number;
  activeGate: HumanGateContext | null;
  pauseInfo: ProjectPauseInfo | null;
  revisionCount: number;
  openDefects: number;
  knownLimitations: number;
  qaStatus?: 'pending' | 'passed' | 'failed';
  defects?: ProjectDefect[];
  contextState?: ProjectContextState;
  contextFocusMode?: 'focused' | 'auto' | 'bloated';
  wastedInefficiencyTokens?: number;
  stageWave?: number;
  totalWavesInStage?: number;
  implWave?: number;
  implWavesTotal?: number;
  targetProductId?: string | null;
  upgradeMeta?: ProjectUpgradeMeta;
  learningHintsTriggered?: string[];
  qualityScore: number;
  deliverableSummary?: string;
  estimatedRewardMoney: number;
  revenueEarned: number;
  netProfit: number;
  totalTokensUsed: number;
  totalCostUsd: number;
  requestIds: string[];
  timeline: ProjectTimelineEntry[];
  activityFeed?: AgentActivityEvent[];
  workspaceFiles?: ProjectWorkspaceFile[];
  terminalHistory?: ProjectTerminalEntry[];
  subTasksTotal: number;
  subTasksDone: number;
  completedImplSubKeys?: string[];
  createdAtSimMs: number;
  completedAtSimMs?: number;
  settledToEconomy: boolean;
}

function getWorkspaceArtifactForStage(
  project: StudioProject,
  stage: StudioProjectState,
  agentRole: ProjectAgentRole,
  subKey?: string
): { path: string; language: string; snippet: string; command: string } {
  const safeTitle = project.title.replace(/['"`]/g, '').slice(0, 32) || 'StudioApp';
  if (stage === 'planning') {
    return {
      path: 'docs/requirements.md',
      language: 'markdown',
      snippet: `# ${safeTitle} — Scope (${project.scope})\n- Vision: ${project.vision.slice(0, 72)}\n- Core: ${project.coreFeatures.slice(0, 3).join(', ')}`,
      command: 'spec-check --validate docs/requirements.md',
    };
  }
  if (stage === 'research') {
    return {
      path: 'docs/market-research.json',
      language: 'json',
      snippet: `{\n  "category": "${project.category}",\n  "audience": "${project.targetAudience.slice(0, 48)}",\n  "fitHypothesis": "validated"\n}`,
      command: 'research-audit --check-audience',
    };
  }
  if (stage === 'design') {
    return {
      path: 'src/styles/theme-tokens.css',
      language: 'css',
      snippet: `:root {\n  /* Direction: ${project.visualDirection.slice(0, 36)} */\n  --surface: #fcfaf5;\n  --accent: #2c7a7b;\n  --radius-card: 12px;\n}`,
      command: 'stylelint "src/styles/*.css"',
    };
  }
  if (stage === 'architecture') {
    return {
      path: 'src/core/architecture.ts',
      language: 'typescript',
      snippet: `export interface ${safeTitle.replace(/\W+/g, '') || 'App'}State {\n  modules: string[];\n  ready: boolean;\n}\nexport const MODULES = ${JSON.stringify(project.coreFeatures.slice(0, 3))};`,
      command: 'tsc --noEmit --project tsconfig.json',
    };
  }
  if (stage === 'implementation') {
    if (subKey?.startsWith('fe') || subKey?.startsWith('a11y')) {
      return {
        path: 'src/pages/Dashboard.tsx',
        language: 'tsx',
        snippet: `export function Dashboard() {\n  return (\n    <main className="layout-grid">\n      <Sidebar items={${JSON.stringify(project.coreFeatures.slice(0, 2))}} />\n      <WorkspacePanel />\n    </main>\n  );\n}`,
        command: 'vite build --mode check',
      };
    }
    if (subKey?.startsWith('api') || subKey?.startsWith('db')) {
      return {
        path: 'src/api/syncHandler.ts',
        language: 'typescript',
        snippet: `export async function syncProjectPayload(id: string) {\n  const validated = assertValidId(id);\n  return store.persist(validated);\n}`,
        command: 'vitest run src/api/syncHandler.test.ts',
      };
    }
    return {
      path:
        agentRole === 'designer'
          ? 'src/components/Sidebar.tsx'
          : 'src/components/ProjectCard.tsx',
      language: 'tsx',
      snippet: `export function ProjectCard({ title }: { title: string }) {\n  return <article className="card"><h3>{title}</h3></article>;\n}`,
      command: 'npm run build',
    };
  }
  if (stage === 'revising') {
    const firstOpen = (project.defects ?? []).find((d) => !d.resolved);
    return {
      path:
        firstOpen?.category === 'responsive'
          ? 'src/components/Sidebar.tsx'
          : 'src/core/stateSync.ts',
      language: 'tsx',
      snippet: `// Patch: ${firstOpen?.title ?? 'Resolve QA defect & harden state guards'}\nexport function applySafeGuard(next: boolean) {\n  return Boolean(next);\n}`,
      command: 'vitest run --changed',
    };
  }
  if (stage === 'qa') {
    return {
      path: 'tests/responsive.spec.ts',
      language: 'typescript',
      snippet: `it('renders navigation & core flows cleanly', () => {\n  expect(renderLayout({ width: 375 }).overflow).toBe(false);\n});`,
      command: 'vitest run tests/responsive.spec.ts',
    };
  }
  return {
    path: 'RELEASE_NOTES.md',
    language: 'markdown',
    snippet: `# ${safeTitle} Release\nQuality Score: ${Math.round(project.qualityScore)}/100\nReady for delivery.`,
    command: 'npm run build && npm test',
  };
}

function appendProjectWorkspaceRecords(
  project: StudioProject,
  updates: {
    events?: AgentActivityEvent[];
    files?: ProjectWorkspaceFile[];
    terminals?: ProjectTerminalEntry[];
  }
): StudioProject {
  const existingEvents = project.activityFeed ?? [];
  const seenEventIds = new Set(existingEvents.map((e) => e.id));
  const mergedEvents = [
    ...(updates.events ?? []).filter((e) => !seenEventIds.has(e.id)),
    ...existingEvents,
  ].slice(0, 60);

  let nextFiles = [...(project.workspaceFiles ?? [])];
  for (const f of updates.files ?? []) {
    const existingIdx = nextFiles.findIndex((x) => x.path === f.path);
    if (existingIdx >= 0) {
      nextFiles[existingIdx] = f;
    } else {
      nextFiles = [f, ...nextFiles];
    }
  }
  nextFiles = nextFiles.slice(0, 16);

  const existingTerm = project.terminalHistory ?? [];
  const seenTermIds = new Set(existingTerm.map((t) => t.id));
  const mergedTerm = [
    ...(updates.terminals ?? []).filter((t) => !seenTermIds.has(t.id)),
    ...existingTerm,
  ].slice(0, 30);

  return {
    ...project,
    activityFeed: mergedEvents,
    workspaceFiles: nextFiles,
    terminalHistory: mergedTerm,
  };
}

/**
 * Emits authentic execution-linked workspace events, file edits, and terminal checks
 * as scheduled tasks progress on the authoritative GameClock. Strictly isolated per projectId.
 */
export function syncLiveProjectWorkspaceActivity(
  projects: StudioProject[],
  clock: GameClockState
): StudioProject[] {
  if (projects.length === 0 || clock.scheduledActivities.length === 0) {
    return projects;
  }
  const actsByProject = new Map<string, ScheduledActivity[]>();
  for (const a of clock.scheduledActivities) {
    const pid = a.payload?.studioProjectId;
    if (pid && a.status === 'in_progress') {
      const pidStr = String(pid);
      let list = actsByProject.get(pidStr);
      if (!list) {
        list = [];
        actsByProject.set(pidStr, list);
      }
      list.push(a);
    }
  }
  if (actsByProject.size === 0) return projects;

  let changedAny = false;
  const nextProjects = projects.map((proj) => {
    if (
      proj.state === 'completed' ||
      proj.state === 'cancelled' ||
      proj.state === 'failed' ||
      proj.state === 'waiting_for_resources' ||
      proj.activeGate !== null
    ) {
      return proj;
    }

    const activeActs = actsByProject.get(proj.id);
    if (!activeActs || activeActs.length === 0) return proj;

    const newEvents: AgentActivityEvent[] = [];
    const newFiles: ProjectWorkspaceFile[] = [];
    const newTerminals: ProjectTerminalEntry[] = [];
    const existingIds = new Set((proj.activityFeed ?? []).map((e) => e.id));

    for (const act of activeActs) {
      const stage = (act.payload?.stage as StudioProjectState) ?? proj.state;
      const role = (act.payload?.agentRole as ProjectAgentRole) ?? 'coder';
      const subKey = act.payload?.subKey ? String(act.payload.subKey) : undefined;
      const agentId = String(act.payload?.subAgentName ?? role);
      const taskId = `${act.id}_${stage}`;
      const art = getWorkspaceArtifactForStage(proj, stage, role, subKey);

      const startId = `ev_${act.id}_start`;
      if (!existingIds.has(startId)) {
        newEvents.push({
          id: startId,
          projectId: proj.id,
          taskId,
          agentId,
          agentRole: role,
          executionId: act.id,
          stage,
          eventType: stage === 'revising' ? 'fixing' : 'started',
          timestamp: act.startedAtSimMs,
          status: 'in_progress',
          summary: `${role.toUpperCase()} started: ${String(act.payload?.taskName ?? act.title)}`,
          artifactPath: art.path,
        });
      }

      if (act.progress >= 0.25) {
        const editId = `ev_${act.id}_edit`;
        if (!existingIds.has(editId)) {
          const beatTs = Math.round(act.startedAtSimMs + (act.completesAtSimMs - act.startedAtSimMs) * 0.25);
          newEvents.push({
            id: editId,
            projectId: proj.id,
            taskId,
            agentId,
            agentRole: role,
            executionId: act.id,
            stage,
            eventType: stage === 'revising' ? 'fixing' : 'editing_file',
            timestamp: beatTs,
            status: 'in_progress',
            summary:
              stage === 'qa'
                ? `Inspecting components & preparing suite for ${art.path}`
                : stage === 'revising'
                ? `Applying fix in ${art.path}`
                : `Updating ${art.path} (${stage})`,
            artifactPath: art.path,
          });
          newFiles.push({
            path: art.path,
            language: art.language,
            operation: stage === 'revising' ? 'fixed' : stage === 'qa' ? 'reviewed' : 'edited',
            lastModifiedSimMs: beatTs,
            agentRole: role,
            stage,
            snippet: art.snippet,
          });
        }
      }

      if (act.progress >= 0.65) {
        const cmdId = `ev_${act.id}_cmd`;
        if (!existingIds.has(cmdId)) {
          const beatTs = Math.round(act.startedAtSimMs + (act.completesAtSimMs - act.startedAtSimMs) * 0.65);
          newEvents.push({
            id: cmdId,
            projectId: proj.id,
            taskId,
            agentId,
            agentRole: role,
            executionId: act.id,
            stage,
            eventType: 'running_command',
            timestamp: beatTs,
            status: 'in_progress',
            summary: `Running check: ${art.command}`,
            command: art.command,
          });
          newTerminals.push({
            id: `term_${act.id}_run`,
            projectId: proj.id,
            taskId,
            executionId: act.id,
            timestamp: beatTs,
            command: art.command,
            lines: [
              `> ${art.command}`,
              `[${proj.title}] Checking ${art.path}...`,
            ],
            outcome: 'running',
          });
        }
      }
    }

    if (newEvents.length === 0 && newFiles.length === 0 && newTerminals.length === 0) {
      return proj;
    }
    changedAny = true;
    return appendProjectWorkspaceRecords(proj, {
      events: newEvents,
      files: newFiles,
      terminals: newTerminals,
    });
  });

  return changedAny ? nextProjects : projects;
}

export function getRequiredGatesForSetup(setup: {
  autonomyMode: ProjectAutonomyMode;
  scope: 'mvp' | 'standard' | 'ambitious';
}): HumanGateType[] {
  if (setup.autonomyMode === 'manual') {
    return [
      'requirements_review',
      'design_approval',
      'architecture_review',
      'milestone_review',
      'qa_review',
      'final_review',
    ];
  }
  if (setup.autonomyMode === 'autonomous') {
    return ['final_review'];
  }
  // balanced
  const gates: HumanGateType[] = [
    'requirements_review',
    'design_approval',
    'qa_review',
    'final_review',
  ];
  if (setup.scope === 'ambitious') {
    gates.splice(2, 0, 'architecture_review');
  }
  return gates;
}

/**
 * Honest pre-development validation & resource estimation.
 * Never fabricates exact certainty; blocks cleanly if subscription/model/quota/concurrency is invalid.
 */
export function evaluateProjectPreflight(
  rawCore: AiCoreState,
  setup: ProjectSetupConfig,
  existingProjects: StudioProject[],
  quotaNowMs: number
): ProjectPreflightResult {
  const core = reconcileAllPools(rawCore, quotaNowMs);
  const blockers: string[] = [];

  const tier = resolveComplexityTier(setup.scope, setup.category, setup.complexityTier);
  const tierCfg = BALANCE.projectComplexity[tier];
  const ranges = computePreflightTokenRanges({
    scope: setup.scope,
    category: setup.category,
    complexityTier: tier,
    teamRolesCount: setup.teamRoles.length,
    skills: setup.skills,
    academy: setup.academy,
  });
  const baseTokens = ranges.expectedTokens;
  const estimatedTokensMin = ranges.optimisticTokens;
  const estimatedTokensMax = ranges.highReworkTokens;

  const sub =
    core.subscriptions?.[setup.subscriptionInstanceId] ??
    (setup.accountId && core.accounts[setup.accountId]?.subscriptionInstanceId
      ? core.subscriptions?.[core.accounts[setup.accountId].subscriptionInstanceId!]
      : undefined);
  const diag = sub ? diagnoseSubscriptionQuota(core, sub.id, quotaNowMs) : null;
  const retiredSet = new Set<string>(RETIRED_LEGACY_MODEL_IDS);

  if (retiredSet.has(setup.mainModelId)) {
    blockers.push('retired_model_not_allowed');
  }

  if (!sub || !diag) {
    blockers.push('subscription_inactive');
  } else {
    if (setup.accountId && sub.accountId !== setup.accountId) {
      blockers.push('account_subscription_mismatch');
    }
    if (sub.providerId !== setup.providerId) {
      blockers.push('provider_mismatch');
    }
    if (!diag.isEligible) {
      blockers.push(...diag.reasons);
    }
    const allowedModels = getSelectableModelsForSubscription(core, sub.id).map(
      (m) => m.id
    );
    if (!allowedModels.includes(setup.mainModelId)) {
      blockers.push('model_not_permitted_for_subscription');
    }
    const modelSpec = core.models[setup.mainModelId];
    const nextRequestEstimate = buildContextAwareProjectRequest({
      projectTitle: setup.title,
      vision: setup.vision,
      visualDirection: setup.visualDirection,
      coreFeatures: setup.coreFeatures,
      scope: setup.scope,
      complexityTier: tier,
      stage: 'planning',
      taskName: 'Product Discovery & Requirements Analysis',
      agentRole: 'planner',
      contextState: createInitialProjectContextState(
        setup.scope,
        setup.skills,
        setup.academy,
        tier
      ),
      modelLimits: modelSpec
        ? {
            maxContextTokens: modelSpec.contextWindow,
            maxOutputTokens: modelSpec.maxOutputTokens,
            tpmLimit: Math.min(
              modelSpec.tpmLimit,
              sub.entitlements?.tpmLimit ?? modelSpec.tpmLimit
            ),
          }
        : undefined,
      sessionAllowanceTokens: sub.entitlements?.fiveHourTokenAllowance,
    });
    const minRequiredForNextRequest = Math.max(
      1,
      estimateRequestTokens({
        payload: nextRequestEstimate.payload,
        desiredOutputTokens: nextRequestEstimate.desiredOutputTokens,
        cachedFraction: nextRequestEstimate.cachedFraction,
        reasoningTokens: nextRequestEstimate.reasoningTokens,
        toolCallCount: nextRequestEstimate.toolCallCount,
        toolUsageTokensMetadata: nextRequestEstimate.toolUsageTokensMetadata,
      }).usage.totalTokens
    );

    if (diag.weeklyPool && diag.weeklyPool.remainingTokens < minRequiredForNextRequest) {
      blockers.push('weekly_quota_insufficient');
    }
    if (diag.sessionPool && diag.sessionPool.remainingTokens < minRequiredForNextRequest) {
      blockers.push('session_quota_insufficient');
    }
    const acct = core.accounts[sub.accountId];
    const runningOnSameAcct = existingProjects.filter(
      (p) =>
        (p.accountId === sub.accountId || p.subscriptionInstanceId === sub.id) &&
        p.state !== 'completed' &&
        p.state !== 'cancelled' &&
        p.state !== 'failed'
    ).length;
    if (acct && runningOnSameAcct >= Math.max(1, acct.maxConcurrency * 2)) {
      blockers.push('account_concurrency_saturated');
    }
  }

  if (setup.teamRoles.length === 0) {
    blockers.push('no_agents_assigned');
  }

  const model = core.models[setup.mainModelId];
  const inP = model?.pricing.standardInputPerMillion ?? 1.5;
  const outP = model?.pricing.outputPerMillion ?? 6.0;
  const estCost =
    ((baseTokens * 0.72) / 1_000_000) * inP +
    ((baseTokens * 0.28) / 1_000_000) * outP;
  const estimatedCostUsd = Math.round(estCost * 10_000) / 10_000;
  const planDef = sub ? core.subscriptions?.[sub.id] : undefined;
  const isPayg = Boolean(planDef && setup.subscriptionInstanceId.includes('payg'));

  if (isPayg && setup.budgetUsd > 0 && estimatedCostUsd > setup.budgetUsd) {
    blockers.push('project_budget_too_low');
  }

  const stageDurs = BALANCE.stageDurationsSimMinutes;
  const totalStageSimMin =
    (stageDurs.planning +
      stageDurs.research +
      stageDurs.design * 2 +
      stageDurs.architecture +
      stageDurs.implementationTask * tierCfg.subAgentWaves +
      stageDurs.codeReview +
      stageDurs.qa +
      stageDurs.packaging) *
    tierCfg.stageDurationScale;
  const estimatedSimHours = Math.round((totalStageSimMin / 60) * 10) / 10;

  return {
    ok: blockers.length === 0,
    blockers: Array.from(new Set(blockers)),
    estimatedTokensMin,
    estimatedTokensMax,
    optimisticTokens: ranges.optimisticTokens,
    expectedTokens: ranges.expectedTokens,
    highReworkTokens: ranges.highReworkTokens,
    riskFactors: ranges.riskFactors,
    estimatedCostUsd,
    estimatedSimHours,
    parallelTasksCount: tierCfg.subAgentsPerWave,
    riskLevel:
      tier === 'complex_fullstack' || tier === 'medium_fullstack'
        ? 'high'
        : setup.qualityTarget >= 88 || tier === 'web_app'
        ? 'medium'
        : 'low',
    requiredHumanGates: getRequiredGatesForSetup(setup),
  };
}

function scheduleProjectStage(
  clock: GameClockState,
  project: StudioProject,
  stage: StudioProjectState,
  taskName: string,
  agentRole: ProjectAgentRole,
  durationSimMinutes: number,
  extraPayload?: Record<string, unknown>
): { ok: boolean; clock: GameClockState } {
  const res = scheduleActivity(clock, {
    id: `proj_act_${project.id}_${stage}_${
      extraPayload?.subKey ? `${String(extraPayload.subKey)}_` : ''
    }${clock.nextActivitySeq}`,
    type: extraPayload?.subAgentName ? 'subagent_task' : 'agent_task',
    lane: 'agent',
    title: `[${project.title}] ${taskName}`,
    durationSimMinutes,
    payload: {
      studioProjectId: project.id,
      stage,
      taskName,
      agentRole,
      summary: `${project.title}: ${taskName}`,
      ...(extraPayload ?? {}),
    },
  });
  return { ok: res.ok, clock: res.ok ? res.clock : clock };
}

/**
 * Determines targeted workflow stages for a versioned UpgradeProject so bug fixes,
 * performance patches, or UI/UX improvements don't repeat full scratch discovery.
 */
export function computeUpgradeWorkflowStages(
  categories: UpgradeImprovementCategory[],
  scope: 'mvp' | 'standard' | 'ambitious'
): StudioProjectState[] {
  const cats = categories.length > 0 ? categories : (['ui_ux'] as UpgradeImprovementCategory[]);
  const stages: StudioProjectState[] = ['planning'];
  if (cats.includes('content_business') || (cats.includes('new_features') && scope !== 'mvp')) {
    stages.push('research');
  }
  if (cats.includes('ui_ux') || cats.includes('new_features') || cats.includes('content_business')) {
    stages.push('design');
  }
  if (
    cats.includes('new_features') ||
    cats.includes('security_reliability') ||
    cats.includes('refactoring')
  ) {
    stages.push('architecture');
  }
  stages.push('implementation', 'qa', 'packaging');
  return stages;
}

export function previewUpgradeVersionIncrement(
  currentVersion: string,
  scope: 'mvp' | 'standard' | 'ambitious',
  categories: UpgradeImprovementCategory[]
): string {
  const cleaned = currentVersion.replace(/^v/i, '');
  const parts = cleaned.split('.').map((n) => parseInt(n, 10));
  const major = Number.isFinite(parts[0]) ? parts[0] : 1;
  const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
  const patch = Number.isFinite(parts[2]) ? parts[2] : 0;
  if (scope === 'ambitious') return `v${major + 1}.0.0`;
  if (categories.includes('new_features')) return `v${major}.${minor + 1}.0`;
  if (
    (categories.includes('ui_ux') || categories.includes('content_business')) &&
    scope === 'standard'
  ) {
    return `v${major}.${minor + 1}.0`;
  }
  return `v${major}.${minor}.${patch + 1}`;
}

export function computeUpgradeEstimatePreview(params: {
  currentVersion: string;
  category: StudioIdeaCategory;
  categories: UpgradeImprovementCategory[];
  scope: 'mvp' | 'standard' | 'ambitious';
  teamRolesCount?: number;
  skills?: Record<SkillId, SkillState>;
  academy?: AcademyEfficiencyInput;
}): {
  targetVersion: string;
  workflowStages: StudioProjectState[];
  estimatedTokensMin: number;
  estimatedTokensMax: number;
  estimatedSimHours: number;
} {
  const workflowStages = computeUpgradeWorkflowStages(params.categories, params.scope);
  const fullRanges = computePreflightTokenRanges({
    scope: params.scope,
    category: params.category,
    complexityTier: resolveComplexityTier(params.scope, params.category),
    teamRolesCount: params.teamRolesCount ?? 4,
    skills: params.skills,
    academy: params.academy,
  });
  // Targeted upgrades consume 22%-55% of full scratch project based on workflow stage count & scope
  const stageRatio = Math.min(
    0.72,
    Math.max(0.22, workflowStages.length / 7 * (params.scope === 'mvp' ? 0.52 : params.scope === 'standard' ? 0.72 : 0.9))
  );
  const estimatedTokensMin = Math.round(fullRanges.optimisticTokens * stageRatio);
  const estimatedTokensMax = Math.round(fullRanges.expectedTokens * stageRatio * 1.15);
  const estimatedSimHours = Math.max(
    1.5,
    Math.round(workflowStages.length * (params.scope === 'mvp' ? 0.85 : params.scope === 'standard' ? 1.25 : 1.75) * 10) / 10
  );
  return {
    targetVersion: previewUpgradeVersionIncrement(
      params.currentVersion,
      params.scope,
      params.categories
    ),
    workflowStages,
    estimatedTokensMin,
    estimatedTokensMax,
    estimatedSimHours,
  };
}

function resolveStageTurnsForProject(
  project: StudioProject,
  stage: StudioProjectState,
  turnsOverride?: number
): number {
  const tier = resolveComplexityTier(project.scope, project.category, project.complexityTier);
  const tierCfg = BALANCE.projectComplexity[tier];
  let defaultTurns = Math.max(1, tierCfg.turnsPerStep ?? 1);
  if (project.upgradeMeta) {
    if (stage === 'planning' || stage === 'research' || stage === 'architecture') {
      defaultTurns = 1;
    } else if (stage === 'design') {
      defaultTurns = project.upgradeMeta.improvementCategories.includes('ui_ux') ? 2 : 1;
    } else if (stage === 'implementation') {
      defaultTurns = Math.max(
        1,
        Math.min(
          3,
          Math.ceil(
            defaultTurns *
              (project.scope === 'mvp' ? 0.35 : project.scope === 'standard' ? 0.55 : 0.8)
          )
        )
      );
    } else {
      defaultTurns = Math.max(1, Math.min(2, Math.ceil(defaultTurns * 0.4)));
    }
  }
  return typeof turnsOverride === 'number' && turnsOverride >= 1
    ? Math.min(defaultTurns, Math.round(turnsOverride))
    : defaultTurns;
}

export function createAndStartStudioProject(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  setup: ProjectSetupConfig;
  quotaNowMs: number;
}):
  | { ok: true; nextProjects: StudioProject[]; nextClock: GameClockState; project: StudioProject }
  | { ok: false; blockers: string[] } {
  const preflight = evaluateProjectPreflight(
    params.aiCore,
    params.setup,
    params.projects,
    params.quotaNowMs
  );
  if (!preflight.ok) {
    return { ok: false, blockers: preflight.blockers };
  }

  const idea = STUDIO_IDEA_CATALOG.find((i) => i.id === params.setup.ideaId);
  const complexityTier = resolveComplexityTier(
    params.setup.scope,
    params.setup.category,
    params.setup.complexityTier
  );
  const tierCfg = BALANCE.projectComplexity[complexityTier];
  const defaultMonetization: ProjectMonetizationChoice =
    params.setup.monetizationModel ??
    (params.setup.category === 'website' || params.setup.category === 'content_system'
      ? 'advertising'
      : params.setup.category === 'automation_tool' ||
        params.setup.category === 'data_analysis' ||
        params.setup.category === 'research_product'
      ? 'saas'
      : params.setup.category === 'mobile_app' || params.setup.category === 'game'
      ? 'subscription'
      : params.setup.category === 'marketing_campaign'
      ? 'b2b_service'
      : 'one_time');

  const projectId = `sproj_${params.clock.simEpochMs}_${params.projects.length + 1}`;
  const estimatedRewardMoney =
    defaultMonetization === 'b2b_service' ? tierCfg.baseHandoverFee : 0;

  const resolvedAccountId =
    params.setup.accountId ||
    params.aiCore.subscriptions?.[params.setup.subscriptionInstanceId]?.accountId ||
    '';

  const initCtx = createInitialProjectContextState(
    params.setup.scope,
    params.setup.skills,
    params.setup.academy,
    complexityTier
  );
  if (params.setup.upgradeMeta?.existingFilesSnapshot?.length) {
    initCtx.accumulatedArtifacts = Array.from(
      new Set([
        ...params.setup.upgradeMeta.existingFilesSnapshot,
        ...initCtx.accumulatedArtifacts,
      ])
    ).slice(-24);
  }

  const resolvedUpgradeMeta: ProjectUpgradeMeta | undefined = params.setup.upgradeMeta
    ? {
        parentProductId: params.setup.upgradeMeta.parentProductId,
        sourceProjectId: params.setup.upgradeMeta.sourceProjectId ?? '',
        parentVersionId: params.setup.upgradeMeta.parentVersionId ?? '',
        parentVersionNumber: params.setup.upgradeMeta.parentVersionNumber ?? 'v1.0.0',
        targetVersionNumber:
          params.setup.upgradeMeta.targetVersionNumber ??
          previewUpgradeVersionIncrement(
            params.setup.upgradeMeta.parentVersionNumber ?? 'v1.0.0',
            params.setup.scope,
            params.setup.upgradeMeta.improvementCategories
          ),
        changeRequestId:
          params.setup.upgradeMeta.changeRequestId ?? `cr_${params.clock.simEpochMs}`,
        improvementCategories: params.setup.upgradeMeta.improvementCategories,
        improvementDescription: params.setup.upgradeMeta.improvementDescription,
        acceptanceCriteria: params.setup.upgradeMeta.acceptanceCriteria ?? [
          params.setup.upgradeMeta.improvementDescription,
          'Verify existing features pass regression checks',
        ],
        existingFilesSnapshot: params.setup.upgradeMeta.existingFilesSnapshot ?? [],
        workflowStages: computeUpgradeWorkflowStages(
          params.setup.upgradeMeta.improvementCategories,
          params.setup.scope
        ),
      }
    : undefined;

  const project: StudioProject = {
    id: projectId,
    ideaId: params.setup.ideaId,
    title: params.setup.title.trim() || idea?.title || 'Custom AI Product',
    category: params.setup.category,
    taskCategory: idea?.taskCategory ?? 'coding',
    vision: params.setup.vision,
    targetAudience: params.setup.targetAudience,
    mainProblem: params.setup.mainProblem,
    coreFeatures: [...params.setup.coreFeatures],
    visualDirection: params.setup.visualDirection,
    priority: params.setup.priority,
    scope: params.setup.scope,
    complexityTier,
    monetizationModel: defaultMonetization,
    executionMode: 'guided',
    qualityTarget: params.setup.qualityTarget,
    deadlineSimMs:
      params.clock.simEpochMs + Math.max(2, params.setup.deadlineDays) * 86_400_000,
    budgetUsd: params.setup.budgetUsd,
    providerId: params.setup.providerId,
    accountId: resolvedAccountId,
    subscriptionInstanceId: params.setup.subscriptionInstanceId,
    mainModelId: params.setup.mainModelId,
    fallbackModelId: params.setup.fallbackModelId ?? null,
    useRouterPolicy: params.setup.useRouterPolicy,
    autonomyMode: params.setup.autonomyMode,
    teamRoles: [...params.setup.teamRoles],
    state: 'planning',
    waitingReason: null,
    progressPct: 4,
    activeGate: null,
    pauseInfo: null,
    revisionCount: 0,
    openDefects: 0,
    knownLimitations: 0,
    qaStatus: 'pending',
    defects: [],
    contextState: initCtx,
    contextFocusMode: params.setup.contextFocusMode ?? 'auto',
    wastedInefficiencyTokens: 0,
    stageWave: 1,
    totalWavesInStage: 1,
    implWave: 1,
    implWavesTotal: tierCfg.subAgentWaves,
    targetProductId: params.setup.targetProductId ?? resolvedUpgradeMeta?.parentProductId ?? null,
    upgradeMeta: resolvedUpgradeMeta,
    learningHintsTriggered: [],
    qualityScore: 72,
    estimatedRewardMoney,
    revenueEarned: 0,
    netProfit: 0,
    totalTokensUsed: 0,
    totalCostUsd: 0,
    requestIds: [],
    timeline: [],
    subTasksTotal: tierCfg.subAgentsPerWave,
    subTasksDone: 0,
    createdAtSimMs: params.clock.simEpochMs,
    settledToEconomy: false,
  };

  const planTaskTitle = resolvedUpgradeMeta
    ? `Inspect Existing Codebase & Scope ${resolvedUpgradeMeta.targetVersionNumber}: ${resolvedUpgradeMeta.improvementDescription.slice(0, 48)}`
    : 'Product Discovery & Requirements Analysis';
  const planMins = Math.max(
    12,
    Math.round(
      BALANCE.stageDurationsSimMinutes.planning *
        tierCfg.stageDurationScale *
        (resolvedUpgradeMeta ? 0.55 : 1)
    )
  );
  const scheduled = scheduleProjectStage(
    params.clock,
    project,
    'planning',
    planTaskTitle,
    'planner',
    planMins
  );
  const startedAct = scheduled.clock.scheduledActivities[scheduled.clock.scheduledActivities.length - 1];
  const initArt = getWorkspaceArtifactForStage(project, 'planning', 'planner');
  const hydratedProject = appendProjectWorkspaceRecords(project, {
    events: [
      {
        id: `ev_${startedAct?.id ?? `init_${projectId}`}_start`,
        projectId: project.id,
        taskId: `${startedAct?.id ?? projectId}_planning`,
        agentId: 'planner',
        agentRole: 'planner',
        executionId: startedAct?.id ?? `init_${projectId}`,
        stage: 'planning',
        eventType: 'started',
        timestamp: params.clock.simEpochMs,
        status: 'in_progress',
        summary: 'Planner started analyzing requirements & project structure',
        artifactPath: initArt.path,
      },
    ],
    files: [
      {
        path: initArt.path,
        language: initArt.language,
        operation: 'created',
        lastModifiedSimMs: params.clock.simEpochMs,
        agentRole: 'planner',
        stage: 'planning',
        snippet: initArt.snippet,
      },
    ],
  });

  return {
    ok: true,
    project: hydratedProject,
    nextClock: scheduled.clock,
    nextProjects: [hydratedProject, ...params.projects],
  };
}

function makeGateForType(
  project: StudioProject,
  gateType: HumanGateType
): HumanGateContext {
  const idea = STUDIO_IDEA_CATALOG.find((i) => i.id === project.ideaId);

  if (gateType === 'requirements_review') {
    return {
      gateType,
      title: 'Duyệt Yêu cầu & Phạm vi (Requirements Approval)',
      summary: `Planner đã đề xuất đặc tả cho "${project.title}" với ${project.coreFeatures.length} tính năng chính.`,
      proposedFeatures: project.coreFeatures,
      options: [
        {
          id: 'approve',
          label: 'Phê duyệt phạm vi hiện tại',
          impactSummary: 'Tiếp tục đúng lộ trình ban đầu',
        },
        {
          id: 'add_feature',
          label: 'Thêm tính năng nâng cao (+Scope / +Reward)',
          impactSummary: '+15% giá trị sản phẩm, tiêu tốn thêm token phát triển',
        },
        {
          id: 'trim_scope',
          label: 'Tinh gọn để giao nhanh (Trim Scope)',
          impactSummary: 'Giảm rủi ro lỗi và tiết kiệm token nhưng thưởng -10%',
        },
      ],
    };
  }

  if (gateType === 'design_approval') {
    const dirs = idea?.designDirections ?? [
      { id: 'dir_1', label: 'Thẩm mỹ Hiện đại', summary: 'Bố cục sạch sẽ, trực quan.', qualityDelta: 5, uxDelta: 5 },
      { id: 'dir_2', label: 'Ấm áp Tương tác cao', summary: 'Thân thiện với người mới.', qualityDelta: 4, uxDelta: 7 },
    ];
    return {
      gateType,
      title: 'Chọn Hướng Thiết kế (Design Direction Approval)',
      summary: `UI/UX Designer đã chuẩn bị ${dirs.length} phương án giao diện cho "${project.title}".`,
      options: [
        ...dirs.map((dir) => ({
          id: `design_${dir.id}`,
          label: `${dir.label}: ${dir.summary}`,
          impactSummary: `Chất lượng +${dir.qualityDelta}, Trải nghiệm +${dir.uxDelta}`,
        })),
        {
          id: 'revise_design',
          label: 'Yêu cầu Designer tinh chỉnh thêm',
          impactSummary: '+4 điểm chất lượng, tiêu tốn thêm 1 lượt AI thiết kế',
        },
      ],
    };
  }

  if (gateType === 'architecture_review') {
    return {
      gateType,
      title: 'Duyệt Kiến trúc Hệ thống (Architecture Approval)',
      summary: `System Architect hoàn tất sơ đồ module & API cho phạm vi ${project.scope}.`,
      options: [
        {
          id: 'approve',
          label: 'Phê duyệt kiến trúc & triển khai song song 3 Sub-Agent',
          impactSummary: 'Khởi chạy Frontend + Backend/Logic + Integration song song',
        },
        {
          id: 'harden_arch',
          label: 'Tăng cường độ ổn định kiến trúc',
          impactSummary: '+5 chất lượng, giảm nguy cơ bug ở bước QA',
        },
      ],
    };
  }

  if (gateType === 'milestone_review') {
    return {
      gateType,
      title: 'Đánh giá Cột mốc Thực thi (Implementation Milestone)',
      summary: `3 Sub-Agent đã hoàn tất mã nguồn cốt lõi. Chất lượng tạm tính: ${project.qualityScore}/100.`,
      currentQualityScore: project.qualityScore,
      options: [
        {
          id: 'approve',
          label: 'Chuyển sang Kiểm thử QA',
          impactSummary: 'Bắt đầu kiểm thử chất lượng',
        },
        {
          id: 'refactor_code',
          label: 'Yêu cầu Coder tối ưu lại (Revise)',
          impactSummary: 'Tốn thêm 1 lượt AI lập trình để tăng chất lượng +5',
        },
      ],
    };
  }

  if (gateType === 'qa_review') {
    return {
      gateType,
      title: 'Nghiệm thu Kiểm thử QA (QA Review)',
      summary:
        project.openDefects > 0
          ? `QA & Reviewer phát hiện ${project.openDefects} lỗi tiềm ẩn. Bạn muốn sửa triệt để hay phát hành kèm giới hạn?`
          : `QA đã kiểm thử xong với 0 lỗi nghiêm trọng (Chất lượng: ${project.qualityScore}/100).`,
      defectCount: project.openDefects,
      currentQualityScore: project.qualityScore,
      options: [
        ...(project.openDefects > 0
          ? [
              {
                id: 'request_fixes',
                label: `Sửa toàn bộ ${project.openDefects} lỗi (Revising)`,
                impactSummary: 'Khắc phục lỗi (+8 chất lượng), tốn thêm lượt AI sửa lỗi',
              },
              {
                id: 'accept_limitations',
                label: 'Chấp nhận giới hạn & tiếp tục',
                impactSummary: 'Không tốn thêm token nhưng giảm chất lượng cuối (-7)',
              },
            ]
          : []),
        {
          id: 'approve_qa',
          label: 'Xác nhận vượt qua QA',
          impactSummary: 'Chuyển sang cổng nghiệm thu bàn giao cuối',
        },
      ],
    };
  }

  return {
    gateType: 'final_review',
    title: 'Phê duyệt Bàn giao Cuối (Final Product Acceptance)',
    summary: `Sản phẩm "${project.title}" đạt ${project.qualityScore}/100 (lỗi mở: ${project.openDefects}). Xác nhận bàn giao để nhận thanh toán.`,
    defectCount: project.openDefects,
    currentQualityScore: project.qualityScore,
    options: [
      {
        id: 'approve_final',
        label: 'Chấp nhận & Bàn giao Sản phẩm',
        impactSummary: `Thu doanh thu ~${project.estimatedRewardMoney} đơn vị & đăng ký vào My Products`,
      },
      {
        id: 'final_polish',
        label: 'Đóng gói & Tinh chỉnh lần cuối',
        impactSummary: '+4 điểm chất lượng, chạy 1 lượt AI Packaging & Release notes',
      },
    ],
  };
}

function generateDefectsForStage(
  project: StudioProject,
  capScore: number,
  skills?: Record<SkillId, SkillState>,
  academy?: AcademyEfficiencyInput
): ProjectDefect[] {
  const aiLvl = skills?.ai?.level ?? 5;
  const designLvl = skills?.design?.level ?? 5;
  const techLvl = skills?.technical?.level ?? 5;
  const testLvl = skills?.product?.level ?? techLvl;
  const testBonus = academy?.testingDetectionBonus ?? 0;

  // Higher skills/model quality sharply reduce defect likelihood, never magic zero on complex scopes
  const riskScore =
    (project.scope === 'ambitious' ? 28 : project.scope === 'standard' ? 16 : 8) +
    (capScore < 82 ? 12 : capScore < 90 ? 5 : 0) +
    (project.contextState?.technicalDebt ?? 0) * 6 -
    Math.min(18, (techLvl + testLvl + aiLvl) * 0.35 + testBonus * 25);

  const count =
    riskScore <= 6 ? 0 : riskScore <= 16 ? 1 : riskScore <= 28 ? 2 : 3;

  const catalog: Array<{ cat: DefectCategory; sev: ProjectDefect['severity']; title: string }> = [
    {
      cat: 'responsive',
      sev: designLvl < 12 ? 'major' : 'minor',
      title: 'Layout shifts & spacing drift on narrow viewports',
    },
    {
      cat: 'logic',
      sev: techLvl < 12 && project.scope !== 'mvp' ? 'critical' : 'major',
      title: 'State synchronization race across rapid actions',
    },
    {
      cat: 'accessibility',
      sev: 'minor',
      title: 'Missing focus ring & ARIA labels on interactive controls',
    },
    {
      cat: 'security',
      sev: project.scope === 'ambitious' && techLvl < 18 ? 'critical' : 'major',
      title: 'Unvalidated user payload edge case in input handler',
    },
  ];

  return catalog.slice(0, count).map((item, i) => ({
    id: `def_${project.id}_${project.revisionCount}_${i + 1}`,
    category: item.cat,
    severity: item.sev,
    title: item.title,
    stageFound: 'qa',
    resolved: false,
    attempts: 0,
  }));
}

function executeProjectRequestOnCore(params: {
  aiCore: AiCoreState;
  project: StudioProject;
  stage: StudioProjectState;
  taskName: string;
  agentRole: ProjectAgentRole;
  subAgentName?: string;
  taskId?: string;
  activityId?: string;
  desiredOutputTokens: number;
  turnsOverride?: number;
  scheduledSpanSimMinutes?: number;
  simEpochMs: number;
  quotaNowMs: number;
  skills?: Record<SkillId, SkillState>;
}): {
  accepted: boolean;
  nextAiCore: AiCoreState;
  entry: ProjectTimelineEntry;
  requestId: string | null;
  acceptedRequestIds: string[];
  acceptedTokens: number;
  acceptedCostUsd: number;
  newlyCommittedTokens: number;
  newlyCommittedCostUsd: number;
  remainingTurns: number;
  lastAcceptedAccountId: string | null;
  lastAcceptedModelId: string | null;
  wasContextBloated: boolean;
  inefficiencyTokens: number;
  requiredTokens?: number;
  error?: string;
} {
  const { project, stage, taskName, agentRole, subAgentName, simEpochMs, quotaNowMs } =
    params;
  const tier = resolveComplexityTier(project.scope, project.category, project.complexityTier);
  const baseReqSeq = project.requestIds.length;
  const ctxState =
    project.contextState ??
    createInitialProjectContextState(project.scope, params.skills, undefined, tier);

  const modelSpec = params.aiCore.models[project.mainModelId];
  const sub = params.aiCore.subscriptions?.[project.subscriptionInstanceId];
  const builtReq = buildContextAwareProjectRequest({
    projectTitle: project.title,
    vision: project.vision,
    visualDirection: project.visualDirection,
    coreFeatures: project.coreFeatures,
    scope: project.scope,
    complexityTier: tier,
    stage,
    taskName,
    agentRole,
    contextState: ctxState,
    defects: project.defects,
    forceFocusedContext: project.contextFocusMode === 'focused',
    includeExcessContextOverride: project.contextFocusMode === 'bloated' ? 1.85 : undefined,
    modelLimits: modelSpec
      ? {
          maxContextTokens: modelSpec.contextWindow,
          maxOutputTokens: modelSpec.maxOutputTokens,
          tpmLimit: Math.min(
            modelSpec.tpmLimit,
            sub?.entitlements?.tpmLimit ?? modelSpec.tpmLimit
          ),
        }
      : undefined,
    sessionAllowanceTokens: sub?.entitlements?.fiveHourTokenAllowance,
  });

  const routerActive = Boolean(
    params.aiCore.router?.unlocked &&
      params.aiCore.router?.enabled &&
      project.useRouterPolicy
  );

  const taskCat: TaskCategory =
    agentRole === 'coder'
      ? 'coding'
      : agentRole === 'qa' || agentRole === 'reviewer'
      ? 'reasoning'
      : agentRole === 'designer'
      ? 'writing'
      : project.taskCategory;

  const turns = resolveStageTurnsForProject(project, stage, params.turnsOverride);
  let stepCore = params.aiCore;
  let newlyCommittedTokens = 0;
  let newlyCommittedCostUsd = 0;

  // Finish any actively streaming turn for this scheduled task without double-charging
  if (params.activityId && stepCore.activeStreams?.[params.activityId]) {
    const fin = finishStreamTurn(stepCore, params.activityId, quotaNowMs);
    stepCore = fin.core;
    newlyCommittedTokens += fin.deltaTokens;
    newlyCommittedCostUsd += fin.deltaCostUsd;
  }

  const acc = params.activityId ? stepCore.streamAccumulators?.[params.activityId] : undefined;
  const startTurnIndex = Math.min(turns, acc?.turnsDone ?? 0);
  const acceptedRequestIds: string[] = [...(acc?.requestIds ?? [])];
  let acceptedTokens = acc?.tokens ?? 0;
  let acceptedCostUsd = acc?.costUsd ?? 0;
  let lastInputTokens = 0;
  let lastCachedTokens = 0;
  let lastSubId = project.subscriptionInstanceId;
  let lastPoolsCharged: string[] = [];
  let lastAcceptedAccountId: string | null = acc?.lastAccountId ?? null;
  let lastAcceptedModelId: string | null = acc?.lastModelId ?? null;

  for (const rId of acceptedRequestIds) {
    const rec = stepCore.ledger.find((l) => l.requestId === rId);
    if (rec) {
      lastInputTokens += rec.usage.inputTokens;
      lastCachedTokens += rec.usage.cachedInputTokens;
      if (rec.quotaPoolIdsCharged.length > 0) lastPoolsCharged = rec.quotaPoolIdsCharged;
      if (rec.subscriptionInstanceId) lastSubId = rec.subscriptionInstanceId;
    }
  }

  for (let t = startTurnIndex; t < turns; t += 1) {
    const turnReqId = `preq_${project.id}_${stage}_${params.activityId ?? simEpochMs}_t${t + 1}_${baseReqSeq + t + 1}`;
    const routeRes = selectAndExecuteRoute(
      stepCore,
      {
        requestId: turnReqId,
        modelOrAlias: project.mainModelId,
        preferredAccountId: project.accountId || undefined,
        preferredProviderId: project.providerId,
        preferredSubscriptionId: project.subscriptionInstanceId,
        strictAccountLock: !routerActive,
        strictProviderLock: !routerActive,
        taskCategory: taskCat,
        requestType: `project_${stage}`,
        stage,
        projectId: project.id,
        taskId: `${params.taskId ?? `${stage}_${agentRole}`}_t${t + 1}`,
        agentId: subAgentName ?? agentRole,
        payload: builtReq.payload,
        desiredOutputTokens: builtReq.desiredOutputTokens || params.desiredOutputTokens,
        cachedFraction:
          t === 0 ? builtReq.cachedFraction : Math.max(builtReq.cachedFraction, 0.62),
        reasoningTokens: builtReq.reasoningTokens,
        toolCallCount: builtReq.toolCallCount,
        toolUsageTokensMetadata: builtReq.toolUsageTokensMetadata,
        scheduledSpanSimMinutes: params.scheduledSpanSimMinutes ?? 30,
      },
      quotaNowMs
    );

    if (!routeRes.accepted) {
      stepCore = params.activityId
        ? clearStreamAccumulator(routeRes.core, params.activityId)
        : routeRes.core;
      const errEntry: ProjectTimelineEntry = {
        id: `tl_${turnReqId}`,
        stage,
        taskName,
        agentRole,
        subAgentName,
        modelId: routeRes.decision.selectedModelId ?? lastAcceptedModelId ?? project.mainModelId,
        accountId: routeRes.decision.selectedAccountId ?? lastAcceptedAccountId ?? '--',
        subscriptionInstanceId:
          routeRes.record?.subscriptionInstanceId ?? lastSubId,
        quotaPoolIdsCharged: lastPoolsCharged,
        startedAtSimMs: simEpochMs,
        completedAtSimMs: simEpochMs,
        tokensUsed: acceptedTokens,
        costUsd: Math.round(acceptedCostUsd * 1_000_000) / 1_000_000,
        status: 'failed',
        resultSummary: `Blocked at turn ${t + 1}/${turns}: ${routeRes.rejectionReason ?? 'quota_exhausted'}`,
        error: routeRes.rejectionReason ?? 'execution_failed',
      };
      return {
        accepted: false,
        nextAiCore: stepCore,
        entry: errEntry,
        requestId: acceptedRequestIds[acceptedRequestIds.length - 1] ?? null,
        acceptedRequestIds,
        acceptedTokens,
        acceptedCostUsd: Math.round(acceptedCostUsd * 1_000_000) / 1_000_000,
        newlyCommittedTokens,
        newlyCommittedCostUsd: Math.round(newlyCommittedCostUsd * 1_000_000) / 1_000_000,
        remainingTurns: Math.max(1, turns - acceptedRequestIds.length),
        lastAcceptedAccountId,
        lastAcceptedModelId,
        wasContextBloated: builtReq.wasContextBloated,
        inefficiencyTokens: builtReq.inefficiencyTokens * (t + 1),
        requiredTokens:
          routeRes.record?.usage.totalTokens ??
          builtReq.estimatedInputTokens + builtReq.desiredOutputTokens,
        error: routeRes.rejectionReason ?? 'execution_failed',
      };
    }

    stepCore = routeRes.core;
    if (routeRes.record) {
      if (!acceptedRequestIds.includes(routeRes.record.requestId)) {
        acceptedRequestIds.push(routeRes.record.requestId);
      }
      acceptedTokens += routeRes.record.usage.totalTokens;
      acceptedCostUsd += routeRes.record.cost ?? 0;
      newlyCommittedTokens += routeRes.record.usage.totalTokens;
      newlyCommittedCostUsd += routeRes.record.cost ?? 0;
      lastInputTokens += routeRes.record.usage.inputTokens;
      lastCachedTokens += routeRes.record.usage.cachedInputTokens;
      lastSubId = routeRes.record.subscriptionInstanceId ?? lastSubId;
      lastPoolsCharged = routeRes.record.quotaPoolIdsCharged ?? lastPoolsCharged;
    }
    lastAcceptedAccountId = routeRes.decision.selectedAccountId ?? lastAcceptedAccountId;
    lastAcceptedModelId = routeRes.decision.selectedModelId ?? lastAcceptedModelId;
  }

  if (params.activityId) {
    stepCore = clearStreamAccumulator(stepCore, params.activityId);
  }

  const roundedCost = Math.round(acceptedCostUsd * 1_000_000) / 1_000_000;
  const finalReqId = acceptedRequestIds[acceptedRequestIds.length - 1] ?? null;
  const entry: ProjectTimelineEntry = {
    id: `tl_preq_${project.id}_${stage}_${simEpochMs}_${baseReqSeq + 1}`,
    stage,
    taskName,
    agentRole,
    subAgentName,
    modelId: lastAcceptedModelId ?? project.mainModelId,
    accountId: lastAcceptedAccountId ?? project.accountId,
    subscriptionInstanceId: lastSubId,
    quotaPoolIdsCharged: lastPoolsCharged,
    startedAtSimMs: simEpochMs,
    completedAtSimMs: simEpochMs,
    tokensUsed: acceptedTokens,
    costUsd: roundedCost,
    status: 'completed',
    resultSummary: `${taskName} (${turns} turns) on ${lastAcceptedModelId ?? project.mainModelId} (${acceptedTokens.toLocaleString()} tok, in ${lastInputTokens.toLocaleString()}, cached ${lastCachedTokens.toLocaleString()}, $${roundedCost.toFixed(4)})`,
  };

  return {
    accepted: true,
    nextAiCore: stepCore,
    entry,
    requestId: finalReqId,
    acceptedRequestIds,
    acceptedTokens,
    acceptedCostUsd: roundedCost,
    newlyCommittedTokens,
    newlyCommittedCostUsd: Math.round(newlyCommittedCostUsd * 1_000_000) / 1_000_000,
    remainingTurns: 0,
    lastAcceptedAccountId,
    lastAcceptedModelId,
    wasContextBloated: builtReq.wasContextBloated,
    inefficiencyTokens: builtReq.inefficiencyTokens * turns,
  };
}

function advanceToStageOrGate(params: {
  project: StudioProject;
  clock: GameClockState;
  nextAutoStage: StudioProjectState;
  nextAutoTaskName: string;
  nextAutoRole: ProjectAgentRole;
  durationSimMinutes: number;
  gateToCheck?: HumanGateType;
  progressPct: number;
}): { project: StudioProject; clock: GameClockState } {
  const { project, gateToCheck } = params;
  const required = getRequiredGatesForSetup({
    autonomyMode: project.autonomyMode,
    scope: project.scope,
  });

  if (gateToCheck && required.includes(gateToCheck)) {
    const gate = makeGateForType(project, gateToCheck);
    return {
      clock: params.clock,
      project: {
        ...project,
        state: gateToCheck,
        waitingReason: 'human_approval',
        progressPct: params.progressPct,
        activeGate: gate,
      },
    };
  }

  const sched = scheduleProjectStage(
    params.clock,
    { ...project, state: params.nextAutoStage, waitingReason: null },
    params.nextAutoStage,
    params.nextAutoTaskName,
    params.nextAutoRole,
    params.durationSimMinutes
  );

  return {
    clock: sched.clock,
    project: {
      ...project,
      state: params.nextAutoStage,
      waitingReason: null,
      progressPct: params.progressPct,
      activeGate: null,
    },
  };
}

const IMPLEMENTATION_SUBAGENTS: Array<{
  subKey: string;
  subName: string;
  task: string;
  role: ProjectAgentRole;
  mins: number;
}> = [
  { subKey: 'fe', subName: 'Sub-Agent 1: UI & Experience', task: 'Build UI layouts, interactions & responsive styling', role: 'designer', mins: 55 },
  { subKey: 'core', subName: 'Sub-Agent 2: Core Logic & Data', task: 'Implement core business modules & state validation', role: 'coder', mins: 65 },
  { subKey: 'int', subName: 'Sub-Agent 3: Integration & Docs', task: 'Integrate components, error guards & release notes', role: 'architect', mins: 50 },
  { subKey: 'api', subName: 'Sub-Agent 4: API & Schema Layer', task: 'Build typed endpoints, persistence & sync handlers', role: 'coder', mins: 60 },
  { subKey: 'a11y', subName: 'Sub-Agent 5: Accessibility & Responsive Polish', task: 'Audit mobile breakpoints, focus rings & contrast', role: 'designer', mins: 50 },
  { subKey: 'sec', subName: 'Sub-Agent 6: Security & Validation Guards', task: 'Harden input bounds, auth & quota safeguards', role: 'architect', mins: 55 },
  { subKey: 'perf', subName: 'Sub-Agent 7: Performance & Telemetry', task: 'Profile render paths & optimize bundle footprint', role: 'coder', mins: 50 },
  { subKey: 'db', subName: 'Sub-Agent 8: Database Migrations & Caching', task: 'Optimize indices, caching & background workers', role: 'coder', mins: 55 },
];

function getImplementationSubAgentsForScope(
  scope: 'mvp' | 'standard' | 'ambitious',
  complexityTier?: ProjectComplexityTier
) {
  const tier = resolveComplexityTier(scope, undefined, complexityTier);
  const count = BALANCE.projectComplexity[tier].subAgentsPerWave;
  return IMPLEMENTATION_SUBAGENTS.slice(0, Math.min(IMPLEMENTATION_SUBAGENTS.length, count));
}

function getScopedUpgradeSubAgents(project: StudioProject) {
  const cats = project.upgradeMeta?.improvementCategories ?? [];
  const chosenKeys = new Set<string>();
  if (cats.includes('ui_ux') || cats.includes('content_business')) {
    chosenKeys.add('fe');
    chosenKeys.add('a11y');
  }
  if (cats.includes('bug_fixes') || cats.includes('refactoring')) {
    chosenKeys.add('core');
  }
  if (cats.includes('security_reliability')) {
    chosenKeys.add('sec');
    chosenKeys.add('core');
  }
  if (cats.includes('performance')) {
    chosenKeys.add('perf');
  }
  if (cats.includes('new_features')) {
    chosenKeys.add('fe');
    chosenKeys.add('core');
    chosenKeys.add('api');
  }
  if (chosenKeys.size === 0) chosenKeys.add('core');
  const maxAgents = project.scope === 'mvp' ? 2 : project.scope === 'standard' ? 3 : 4;
  return IMPLEMENTATION_SUBAGENTS.filter((s) => chosenKeys.has(s.subKey)).slice(0, maxAgents);
}

function spawnImplementationSubAgents(
  project: StudioProject,
  clock: GameClockState,
  startFromIndex = 0,
  waveNumber?: number,
  remainingTurnsForFirst?: number,
  subtaskRemainingTurns?: Record<string, number>
): { project: StudioProject; clock: GameClockState } {
  let nextClock = clock;
  const tier = resolveComplexityTier(project.scope, project.category, project.complexityTier);
  const tierCfg = BALANCE.projectComplexity[tier];
  const isUpgrade = Boolean(project.upgradeMeta);
  const activeWave = waveNumber ?? project.implWave ?? 1;
  const totalWaves = isUpgrade
    ? project.scope === 'ambitious'
      ? 2
      : 1
    : project.implWavesTotal ?? tierCfg.subAgentWaves;
  const scopedList = isUpgrade
    ? getScopedUpgradeSubAgents(project)
    : getImplementationSubAgentsForScope(project.scope, tier);

  const isFreshWave = startFromIndex === 0 && !subtaskRemainingTurns;
  const completedSet = isFreshWave
    ? new Set<string>()
    : new Set(project.completedImplSubKeys ?? []);

  let children: typeof scopedList;
  if (completedSet.size > 0) {
    children = scopedList.filter((ch) => !completedSet.has(`${ch.subKey}_w${activeWave}`));
  } else {
    const safeStart =
      scopedList.length > 0 && startFromIndex >= scopedList.length
        ? startFromIndex % scopedList.length
        : Math.max(0, startFromIndex);
    children = scopedList.slice(safeStart);
  }

  const baseScaled = Math.max(
    18,
    Math.round(50 * tierCfg.stageDurationScale * (isUpgrade ? 0.55 : 1))
  );
  const defaultStageTurns = resolveStageTurnsForProject(project, 'implementation');
  for (let i = 0; i < children.length; i += 1) {
    const ch = children[i];
    const subKey = `${ch.subKey}_w${activeWave}`;
    const remTurns =
      subtaskRemainingTurns?.[subKey] ?? (i === 0 ? remainingTurnsForFirst : undefined);
    const scaledMins = remTurns
      ? Math.max(12, Math.round(baseScaled * Math.max(0.25, Math.min(1, remTurns / Math.max(1, defaultStageTurns)))))
      : baseScaled + i * 5;
    const taskDesc = isUpgrade
      ? `[Upgrade ${project.upgradeMeta!.targetVersionNumber}] ${ch.task}: ${project.upgradeMeta!.improvementDescription.slice(0, 40)}`
      : `[Wave ${activeWave}/${totalWaves}] ${ch.task}`;
    const res = scheduleProjectStage(
      nextClock,
      project,
      'implementation',
      taskDesc,
      ch.role,
      scaledMins,
      {
        subKey,
        subAgentName: ch.subName,
        implWave: activeWave,
        ...(remTurns ? { remainingTurns: remTurns } : {}),
      }
    );
    nextClock = res.clock;
  }

  const doneCount =
    completedSet.size > 0 ? Math.min(scopedList.length, completedSet.size) : startFromIndex;

  return {
    clock: nextClock,
    project: {
      ...project,
      state: 'implementation',
      waitingReason: null,
      implWave: activeWave,
      implWavesTotal: totalWaves,
      progressPct:
        doneCount === 0 && activeWave === 1
          ? 48
          : Math.min(72, 48 + Math.round(((activeWave - 1) / Math.max(1, totalWaves)) * 22)),
      activeGate: null,
      pauseInfo: null,
      subTasksTotal: scopedList.length,
      subTasksDone: doneCount,
      completedImplSubKeys: Array.from(completedSet),
    },
  };
}

function collectImplSubtaskRemainingTurns(
  project: StudioProject,
  clock: GameClockState,
  aiCore: AiCoreState,
  overrideActId?: string,
  overrideRemainingTurns?: number
): Record<string, number> | undefined {
  const out: Record<string, number> = {};
  for (const act of clock.scheduledActivities) {
    if (
      act.status !== 'in_progress' ||
      act.payload?.studioProjectId !== project.id ||
      act.payload?.stage !== 'implementation'
    ) {
      continue;
    }
    const sk = act.payload.subKey ? String(act.payload.subKey) : '';
    if (!sk) continue;
    if (overrideActId && act.id === overrideActId && typeof overrideRemainingTurns === 'number') {
      out[sk] = Math.max(1, overrideRemainingTurns);
      continue;
    }
    const baseTurns = resolveStageTurnsForProject(
      project,
      'implementation',
      typeof act.payload.remainingTurns === 'number' ? act.payload.remainingTurns : undefined
    );
    const doneTurns =
      aiCore.activeStreams?.[act.id]?.completedTurns ??
      aiCore.streamAccumulators?.[act.id]?.turnsDone ??
      0;
    out[sk] = Math.max(1, baseTurns - doneTurns);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function cancelPendingActivitiesForProject(
  clock: GameClockState,
  projectId: string
): GameClockState {
  return {
    ...clock,
    scheduledActivities: clock.scheduledActivities.map((act) =>
      act.payload?.studioProjectId === projectId && act.status === 'in_progress'
        ? { ...act, status: 'cancelled' }
        : act
    ),
  };
}

function scheduleCheckpointTask(
  project: StudioProject,
  clock: GameClockState,
  pauseInfo: ProjectPauseInfo
): { project: StudioProject; clock: GameClockState } {
  if (pauseInfo.checkpointStage === 'implementation') {
    return spawnImplementationSubAgents(
      project,
      clock,
      project.subTasksDone,
      project.implWave,
      pauseInfo.checkpointRemainingTurns,
      pauseInfo.checkpointSubtaskRemainingTurns
    );
  }
  const extraPayload: Record<string, unknown> = {
    ...(pauseInfo.checkpointRemainingTurns
      ? { remainingTurns: pauseInfo.checkpointRemainingTurns }
      : {}),
    ...(pauseInfo.checkpointIsRevision ? { isRevision: true } : {}),
    ...(pauseInfo.checkpointFixDefects ? { fixDefects: true } : {}),
    ...(pauseInfo.checkpointIsRefactor ? { isRefactor: true } : {}),
    ...(pauseInfo.checkpointIsRetest ? { isRetest: true } : {}),
  };
  const res = scheduleProjectStage(
    clock,
    project,
    pauseInfo.checkpointStage,
    pauseInfo.checkpointTaskName,
    pauseInfo.checkpointAgentRole,
    pauseInfo.checkpointDurationSimMinutes,
    Object.keys(extraPayload).length > 0 ? extraPayload : undefined
  );
  return {
    clock: res.clock,
    project: {
      ...project,
      state: pauseInfo.checkpointStage,
      pauseInfo: null,
    },
  };
}

/**
 * Processes a completed `ScheduledActivity` belonging to a `StudioProject`.
 * Drives state transitions, parallel Sub-Agents, model/account routing,
 * quota consumption, and Human-in-the-Loop gating without freezing other projects!
 */
export function processCompletedProjectActivity(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  activity: ScheduledActivity;
  quotaNowMs: number;
  skills?: Record<SkillId, SkillState>;
  academy?: AcademyEfficiencyInput;
}): {
  handled: boolean;
  nextProjects: StudioProject[];
  nextAiCore: AiCoreState;
  nextClock: GameClockState;
  gateTriggeredProject?: StudioProject;
} {
  const projId = String(params.activity.payload.studioProjectId ?? '');
  if (!projId) {
    return {
      handled: false,
      nextProjects: params.projects,
      nextAiCore: params.aiCore,
      nextClock: params.clock,
    };
  }

  const idx = params.projects.findIndex((p) => p.id === projId);
  if (idx === -1) {
    return {
      handled: true,
      nextProjects: params.projects,
      nextAiCore: params.aiCore,
      nextClock: params.clock,
    };
  }

  const project = params.projects[idx];
  if (
    project.state === 'completed' ||
    project.state === 'cancelled' ||
    project.state === 'failed' ||
    project.state === 'waiting_for_resources'
  ) {
    return {
      handled: true,
      nextProjects: params.projects,
      nextAiCore: params.aiCore,
      nextClock: params.clock,
    };
  }

  const stage = (params.activity.payload.stage as StudioProjectState) ?? project.state;
  const taskName = String(params.activity.payload.taskName ?? stage);
  const agentRole = (params.activity.payload.agentRole as ProjectAgentRole) ?? 'coder';
  const subKey = params.activity.payload.subKey
    ? String(params.activity.payload.subKey)
    : undefined;
  const subAgentName = params.activity.payload.subAgentName
    ? String(params.activity.payload.subAgentName)
    : undefined;
  const isDesignRevision = Boolean(params.activity.payload.isRevision);
  const isFixPass = Boolean(params.activity.payload.fixDefects);
  const isRetestPass = Boolean(params.activity.payload.isRetest);

  const outputTokens =
    stage === 'implementation' ? 9_800 : stage === 'research' ? 4_800 : 5_200;

  const turnsOverride =
    typeof params.activity.payload.remainingTurns === 'number'
      ? params.activity.payload.remainingTurns
      : undefined;

  const exec = executeProjectRequestOnCore({
    aiCore: params.aiCore,
    project,
    stage,
    taskName,
    agentRole,
    subAgentName,
    taskId: `${params.activity.id}_${stage}`,
    activityId: params.activity.id,
    desiredOutputTokens: outputTokens,
    turnsOverride,
    scheduledSpanSimMinutes: Math.max(15, params.activity.durationSimMinutes || 35),
    simEpochMs: params.clock.simEpochMs,
    quotaNowMs: params.quotaNowMs,
    skills: params.skills,
  });

  const nextAiCore = exec.nextAiCore;

  // Derive project totals solely from deduplicated ledger requestIds (no double-counting streamed deltas!)
  const nextReqIds =
    exec.acceptedRequestIds.length > 0
      ? Array.from(new Set([...project.requestIds, ...exec.acceptedRequestIds])).slice(-120)
      : project.requestIds;

  // If Router automatically switched accounts for this request, reflect active executor
  const resolvedAcctId = exec.lastAcceptedAccountId ?? (exec.accepted ? exec.entry.accountId : null);
  const resolvedAcct =
    resolvedAcctId && resolvedAcctId !== '--'
      ? nextAiCore.accounts[resolvedAcctId]
      : undefined;

  const updatedBase: StudioProject = {
    ...project,
    providerId: resolvedAcct ? resolvedAcct.providerId : project.providerId,
    accountId: resolvedAcct ? resolvedAcct.id : project.accountId,
    subscriptionInstanceId:
      resolvedAcct?.subscriptionInstanceId ?? project.subscriptionInstanceId,
    mainModelId: exec.lastAcceptedModelId ?? (exec.accepted ? exec.entry.modelId : project.mainModelId),
    requestIds: nextReqIds,
    totalTokensUsed: project.totalTokensUsed + exec.newlyCommittedTokens,
    totalCostUsd:
      Math.round((project.totalCostUsd + exec.newlyCommittedCostUsd) * 1_000_000) /
      1_000_000,
    timeline: [exec.entry, ...project.timeline].slice(0, 120),
  };

  // If execution failed due to quota/subscription/concurrency exhaustion -> PAUSE cleanly with checkpoint
  if (!exec.accepted) {
    const quotaView = getAccountQuotaStatus(
      nextAiCore,
      project.accountId,
      params.quotaNowMs
    );
    const errCode = exec.error ?? 'quota_exhausted';
    const isWeekly = errCode === 'weekly_quota_exhausted';
    const snap = quotaView
      ? isWeekly
        ? quotaView.weekly
        : quotaView.fiveHour
      : null;

    const pauseReason: ProjectPauseInfo['reason'] =
      errCode === 'concurrency_limit_reached'
        ? 'concurrency_limit'
        : errCode === 'budget_limit_exceeded' || errCode === 'insufficient_prepaid_credits'
        ? 'budget_exhausted'
        : errCode === 'subscription_inactive'
        ? 'subscription_inactive'
        : errCode === 'account_inactive' || errCode === 'account_not_found'
        ? 'account_inactive'
        : errCode === 'model_not_permitted_for_account'
        ? 'model_incompatible'
        : 'quota_exhausted';

    const waitingReason: ProjectWaitingReason =
      pauseReason === 'concurrency_limit'
        ? 'concurrency_availability'
        : pauseReason === 'model_incompatible' ||
          pauseReason === 'subscription_inactive' ||
          pauseReason === 'account_inactive' ||
          pauseReason === 'budget_exhausted'
        ? 'manual_account_selection'
        : 'quota_reset';

    const isRateCooldown =
      errCode === 'tpm_limit_exceeded' || errCode === 'rpm_limit_exceeded';
    const requiredTok = Math.max(0, Math.round(exec.requiredTokens ?? 0));
    const availableTok = Math.max(0, Math.round(snap?.quotaRemaining ?? 0));
    const exactResetAt = isRateCooldown
      ? params.quotaNowMs + 65_000
      : isWeekly
      ? quotaView?.weekly.resetAt ?? null
      : quotaView?.fiveHour.resetAt ?? null;
    const pauseMessage =
      pauseReason === 'quota_exhausted' && !isRateCooldown && requiredTok > 0
        ? `Paused: The next estimated request requires ${requiredTok.toLocaleString()} tokens, but this account has only ${availableTok.toLocaleString()} available.`
        : pauseReason === 'subscription_inactive'
        ? 'Paused: Monthly AI subscription is expired or inactive. Renew subscription or switch account.'
        : `AI quota/resource pause (${errCode}) — auto-recovery armed on reset`;

    const subtaskRem =
      stage === 'implementation'
        ? collectImplSubtaskRemainingTurns(
            updatedBase,
            params.clock,
            nextAiCore,
            params.activity.id,
            exec.remainingTurns
          )
        : undefined;

    const pauseInfo: ProjectPauseInfo = {
      reason: pauseReason,
      message: pauseMessage,
      providerId: project.providerId,
      accountId: project.accountId,
      subscriptionInstanceId: project.subscriptionInstanceId,
      modelId: project.mainModelId,
      quotaUsed: snap?.quotaUsed ?? 0,
      quotaTotal: snap?.quotaTotal ?? 0,
      quotaRemaining: availableTok,
      requiredTokens: requiredTok,
      availableTokens: availableTok,
      resetAt: exactResetAt,
      quotaWindowType: isWeekly ? 'weekly' : 'five_hour',
      pausedAtSimMs: params.clock.simEpochMs,
      checkpointStage: stage,
      checkpointTaskName: taskName,
      checkpointAgentRole: agentRole,
      checkpointSubKey: subKey,
      checkpointSubAgentName: subAgentName,
      checkpointDurationSimMinutes: Math.max(20, params.activity.durationSimMinutes || 35),
      checkpointRemainingTurns: exec.remainingTurns,
      checkpointSubtaskRemainingTurns: subtaskRem,
      checkpointIsRevision: isDesignRevision || undefined,
      checkpointFixDefects: isFixPass || undefined,
      checkpointIsRefactor: Boolean(params.activity.payload.isRefactor) || undefined,
      checkpointIsRetest: isRetestPass || undefined,
      // Automatic recovery on quota reset or concurrency release without extra manual click
      waitingForReset: pauseReason === 'quota_exhausted' || pauseReason === 'concurrency_limit',
    };

    const pausedWithActivity = appendProjectWorkspaceRecords(updatedBase, {
      events: [
        {
          id: `ev_${params.activity.id}_paused_${params.clock.simEpochMs}`,
          projectId: project.id,
          taskId: `${params.activity.id}_${stage}`,
          agentId: subAgentName ?? agentRole,
          agentRole,
          executionId: params.activity.id,
          stage,
          eventType: 'paused',
          timestamp: params.clock.simEpochMs,
          status: 'waiting',
          summary: pauseMessage,
        },
      ],
      terminals: [
        {
          id: `term_${params.activity.id}_paused_${params.clock.simEpochMs}`,
          projectId: project.id,
          taskId: `${params.activity.id}_${stage}`,
          executionId: params.activity.id,
          timestamp: params.clock.simEpochMs,
          command: `ai-exec --stage ${stage}`,
          lines: [pauseMessage],
          outcome: 'error',
        },
      ],
    });

    const cleanedPause = interruptActiveStreamsForProject({
      projects: [pausedWithActivity],
      aiCore: nextAiCore,
      clock: params.clock,
      projectId: project.id,
      quotaNowMs: params.quotaNowMs,
    });
    const cleanedPausedProject = cleanedPause.nextProjects[0] ?? pausedWithActivity;

    const waitingProject: StudioProject = {
      ...cleanedPausedProject,
      state: 'waiting_for_resources',
      waitingReason,
      activeGate: null,
      pauseInfo,
    };
    const nextClockAfterPause = cancelPendingActivitiesForProject(
      params.clock,
      project.id
    );
    return {
      handled: true,
      nextProjects: params.projects.map((p, i) => (i === idx ? waitingProject : p)),
      nextAiCore: cleanedPause.nextAiCore,
      nextClock: nextClockAfterPause,
    };
  }

  const modelSpec = nextAiCore.models[exec.entry.modelId];
  const capScore = modelSpec?.capabilities?.coding ?? 78;
  const promptBonus = (params.academy?.promptEfficiencyBonus ?? 0) > 0.12 ? 1 : 0;
  const qualityGain = (capScore >= 90 ? 3 : capScore >= 80 ? 2 : 1) + promptBonus;

  // Grow accumulated project context realistically across stages using complexity scale
  const tier = resolveComplexityTier(
    updatedBase.scope,
    updatedBase.category,
    updatedBase.complexityTier
  );
  const tierCfg = BALANCE.projectComplexity[tier];
  const ctxScale = tierCfg.contextScale;
  const durScale = tierCfg.stageDurationScale;
  const stageDur = (k: keyof typeof BALANCE.stageDurationsSimMinutes) =>
    Math.max(18, Math.round(BALANCE.stageDurationsSimMinutes[k] * durScale));

  const prevCtx =
    updatedBase.contextState ??
    createInitialProjectContextState(updatedBase.scope, params.skills, params.academy, tier);
  const nextContext: ProjectContextState = {
    ...prevCtx,
    specTokens:
      prevCtx.specTokens +
      (stage === 'planning' || stage === 'research' ? Math.round(4_800 * ctxScale) : 0),
    designBriefTokens:
      prevCtx.designBriefTokens + (stage === 'design' ? Math.round(6_500 * ctxScale) : 0),
    architectureTokens:
      prevCtx.architectureTokens +
      (stage === 'architecture' ? Math.round(7_500 * ctxScale) : 0),
    databaseSchemaTokens:
      (prevCtx.databaseSchemaTokens ?? 0) +
      (stage === 'architecture' && (tier === 'web_app' || tier === 'medium_fullstack' || tier === 'complex_fullstack')
        ? Math.round(4_800 * ctxScale)
        : 0),
    codebaseTokens:
      prevCtx.codebaseTokens +
      (stage === 'implementation'
        ? Math.round(8_200 * ctxScale)
        : stage === 'revising'
        ? Math.round(4_200 * ctxScale)
        : 0),
    reviewNotesTokens:
      prevCtx.reviewNotesTokens +
      (stage === 'qa' || stage === 'revising' || stage === 'packaging'
        ? Math.round(4_000 * ctxScale)
        : 0),
    historyTokens: prevCtx.historyTokens + Math.round(1_800 * ctxScale),
    accumulatedArtifacts: [...prevCtx.accumulatedArtifacts, `${stage}:${taskName}`].slice(-24),
  };

  const nextHints = new Set(updatedBase.learningHintsTriggered ?? []);
  if (exec.wasContextBloated) nextHints.add('bloated_context');
  if ((updatedBase.teamRoles?.length ?? 3) >= 6) nextHints.add('redundant_agents');
  if (stage === 'design' && (params.skills?.design?.level ?? 5) < 10) {
    nextHints.add('poor_ui_hierarchy');
  }
  if ((params.skills?.ai?.level ?? 5) < 8 && stage === 'planning') {
    nextHints.add('weak_prompt');
  }

  const completedArt = getWorkspaceArtifactForStage(
    updatedBase,
    stage,
    agentRole,
    subKey
  );
  let nextClock = params.clock;
  let nextProj: StudioProject = appendProjectWorkspaceRecords(
    {
      ...updatedBase,
      wastedInefficiencyTokens:
        (updatedBase.wastedInefficiencyTokens ?? 0) + (exec.inefficiencyTokens ?? 0),
      contextState: nextContext,
      learningHintsTriggered: Array.from(nextHints),
      qualityScore: Math.min(99, updatedBase.qualityScore + qualityGain),
    },
    {
      events: [
        {
          id: `ev_${params.activity.id}_done`,
          projectId: updatedBase.id,
          taskId: `${params.activity.id}_${stage}`,
          agentId: subAgentName ?? agentRole,
          agentRole,
          executionId: params.activity.id,
          stage,
          eventType: stage === 'revising' ? 'fixing' : 'completed',
          timestamp: params.clock.simEpochMs,
          status: 'completed',
          summary: `${(subAgentName ?? agentRole).toUpperCase()} completed: ${taskName} (${exec.acceptedTokens.toLocaleString()} tok)`,
          artifactPath: completedArt.path,
        },
      ],
      files: [
        {
          path: completedArt.path,
          language: completedArt.language,
          operation: stage === 'revising' ? 'fixed' : stage === 'qa' ? 'reviewed' : 'created',
          lastModifiedSimMs: params.clock.simEpochMs,
          agentRole,
          stage,
          snippet: completedArt.snippet,
        },
      ],
      terminals:
        stage !== 'qa'
          ? [
              {
                id: `term_${params.activity.id}_done`,
                projectId: updatedBase.id,
                taskId: `${params.activity.id}_${stage}`,
                executionId: params.activity.id,
                timestamp: params.clock.simEpochMs,
                command: completedArt.command,
                lines: [
                  `> ${completedArt.command}`,
                  `PASS: ${taskName} verified (${exec.acceptedTokens.toLocaleString()} tok)`,
                ],
                outcome: 'ok',
              },
            ]
          : [],
    }
  );

  if (nextProj.upgradeMeta && (stage === 'planning' || stage === 'research' || stage === 'design' || stage === 'architecture')) {
    const flow = nextProj.upgradeMeta.workflowStages;
    const curPos = flow.indexOf(stage);
    const nextUpgradeStage = flow[curPos + 1] ?? 'implementation';
    if (nextUpgradeStage === 'implementation') {
      const spawned = spawnImplementationSubAgents(nextProj, nextClock, 0, 1);
      nextProj = { ...spawned.project, progressPct: Math.max(45, nextProj.progressPct) };
      nextClock = spawned.clock;
    } else if (nextUpgradeStage === 'research') {
      const r = advanceToStageOrGate({
        project: nextProj,
        clock: nextClock,
        nextAutoStage: 'research',
        nextAutoTaskName: `Scoped Research: ${nextProj.upgradeMeta.improvementDescription.slice(0, 42)}`,
        nextAutoRole: 'researcher',
        durationSimMinutes: Math.max(15, Math.round(stageDur('research') * 0.55)),
        progressPct: 18,
      });
      nextProj = r.project;
      nextClock = r.clock;
    } else if (nextUpgradeStage === 'design') {
      const r = advanceToStageOrGate({
        project: nextProj,
        clock: nextClock,
        nextAutoStage: 'design',
        nextAutoTaskName: `UI/UX Targeted Revision (${nextProj.upgradeMeta.targetVersionNumber})`,
        nextAutoRole: 'designer',
        durationSimMinutes: Math.max(15, Math.round(stageDur('design') * 0.6)),
        gateToCheck: nextProj.autonomyMode === 'manual' ? 'design_approval' : undefined,
        progressPct: 30,
      });
      nextProj = { ...r.project, stageWave: 1, totalWavesInStage: 1 };
      nextClock = r.clock;
    } else if (nextUpgradeStage === 'architecture') {
      const r = advanceToStageOrGate({
        project: nextProj,
        clock: nextClock,
        nextAutoStage: 'architecture',
        nextAutoTaskName: `Assess Upgrade Impact & Guard Contracts (${nextProj.upgradeMeta.targetVersionNumber})`,
        nextAutoRole: 'architect',
        durationSimMinutes: Math.max(15, Math.round(stageDur('architecture') * 0.55)),
        progressPct: 40,
      });
      nextProj = r.project;
      nextClock = r.clock;
    }
  } else if (stage === 'planning') {
    const r = advanceToStageOrGate({
      project: nextProj,
      clock: nextClock,
      nextAutoStage: 'research',
      nextAutoTaskName: 'User & Technical Research',
      nextAutoRole: 'researcher',
      durationSimMinutes: stageDur('research'),
      progressPct: 12,
    });
    nextProj = r.project;
    nextClock = r.clock;
  } else if (stage === 'research') {
    const r = advanceToStageOrGate({
      project: nextProj,
      clock: nextClock,
      nextAutoStage: 'design',
      nextAutoTaskName: 'UI/UX Exploration & System Direction',
      nextAutoRole: 'designer',
      durationSimMinutes: stageDur('design'),
      gateToCheck: 'requirements_review',
      progressPct: 22,
    });
    nextProj = { ...r.project, stageWave: 1, totalWavesInStage: 2 };
    nextClock = r.clock;
  } else if (stage === 'design') {
    const designPass = nextProj.stageWave ?? 1;
    if (isDesignRevision) {
      const required = getRequiredGatesForSetup({
        autonomyMode: nextProj.autonomyMode,
        scope: nextProj.scope,
      });
      if (required.includes('architecture_review')) {
        nextProj = {
          ...nextProj,
          state: 'architecture_review',
          waitingReason: 'human_approval',
          progressPct: 44,
          activeGate: makeGateForType(nextProj, 'architecture_review'),
        };
      } else {
        const spawned = spawnImplementationSubAgents(nextProj, nextClock, 0, 1);
        nextProj = spawned.project;
        nextClock = spawned.clock;
      }
    } else if (designPass < 2 && tier !== 'prototype') {
      // Genuine design iteration & usability check before architecture
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'design',
        'UI/UX Refinement & Component Accessibility Pass',
        'designer',
        Math.max(20, Math.round(stageDur('design') * 0.75))
      );
      nextProj = { ...nextProj, stageWave: designPass + 1, progressPct: 29 };
      nextClock = sched.clock;
    } else {
      const r = advanceToStageOrGate({
        project: { ...nextProj, stageWave: 1, totalWavesInStage: 1 },
        clock: nextClock,
        nextAutoStage: 'architecture',
        nextAutoTaskName:
          tier === 'web_app' || tier === 'medium_fullstack' || tier === 'complex_fullstack'
            ? 'System Architecture, API Contracts & Database Schema'
            : 'System Architect: Modules & State Design',
        nextAutoRole: 'architect',
        durationSimMinutes: stageDur('architecture'),
        progressPct: 35,
      });
      nextProj = r.project;
      nextClock = r.clock;
    }
  } else if (stage === 'architecture') {
    const r = advanceToStageOrGate({
      project: nextProj,
      clock: nextClock,
      nextAutoStage: 'implementation',
      nextAutoTaskName: 'Implement Core Modules',
      nextAutoRole: 'coder',
      durationSimMinutes: stageDur('implementationTask'),
      gateToCheck: 'design_approval',
      progressPct: 42,
    });
    if (r.project.state === 'implementation') {
      const spawned = spawnImplementationSubAgents(nextProj, nextClock, 0, 1);
      nextProj = spawned.project;
      nextClock = spawned.clock;
    } else {
      nextProj = r.project;
      nextClock = r.clock;
    }
  } else if (stage === 'implementation') {
    const doneCount = nextProj.subTasksDone + 1;
    const curWave = nextProj.implWave ?? 1;
    const totalWaves = nextProj.implWavesTotal ?? tierCfg.subAgentWaves;
    const nextCompletedSubKeys = subKey
      ? Array.from(new Set([...(nextProj.completedImplSubKeys ?? []), subKey]))
      : nextProj.completedImplSubKeys;
    const waveProgress =
      48 +
      Math.round(
        (((curWave - 1) * nextProj.subTasksTotal + doneCount) /
          Math.max(1, totalWaves * nextProj.subTasksTotal)) *
          26
      );
    nextProj = {
      ...nextProj,
      subTasksDone: doneCount,
      completedImplSubKeys: nextCompletedSubKeys,
      progressPct: Math.min(75, waveProgress),
    };
    if (doneCount >= nextProj.subTasksTotal) {
      if (curWave < totalWaves) {
        // Spawn next multi-agent wave cleanly
        const nextSpawn = spawnImplementationSubAgents(nextProj, nextClock, 0, curWave + 1);
        nextProj = nextSpawn.project;
        nextClock = nextSpawn.clock;
      } else {
        const r = advanceToStageOrGate({
          project: nextProj,
          clock: nextClock,
          nextAutoStage: 'qa',
          nextAutoTaskName: 'Code Review, Functional & Responsive QA Verification',
          nextAutoRole: 'qa',
          durationSimMinutes: stageDur('qa'),
          gateToCheck: 'milestone_review',
          progressPct: 78,
        });
        nextProj = { ...r.project, stageWave: 1, totalWavesInStage: tier === 'prototype' ? 1 : 2 };
        nextClock = r.clock;
      }
    }
  } else if (stage === 'revising') {
    if (isFixPass) {
      const debugLvl = params.skills?.technical?.level ?? 5;
      const testLvl = params.skills?.product?.level ?? debugLvl;
      const debugBonus = params.academy?.debuggingEfficiencyBonus ?? 0;
      const updatedDefects = (nextProj.defects ?? []).map((def) =>
        !def.resolved
          ? { ...def, resolved: true, attempts: def.attempts + 1 }
          : def
      );
      // Unskilled developers have a regression risk on complex changes until fixed/verified
      const regressionChance =
        nextProj.scope === 'mvp' && debugLvl + testLvl >= 10
          ? 0
          : Math.max(0, 0.35 - (debugLvl + testLvl) * 0.008 - debugBonus);
      const hasRegression = regressionChance > 0.28 && updatedDefects.length > 0 && updatedDefects[0].attempts === 1;
      if (hasRegression) {
        updatedDefects.push({
          id: `def_reg_${nextProj.id}_${nextProj.revisionCount + 1}`,
          category: 'functional',
          severity: 'major',
          title: 'Regression detected after patch in state transition',
          stageFound: 'revising',
          resolved: false,
          attempts: 0,
          introducedByFix: true,
        });
        nextHints.add('bug_regression');
      }
      nextProj = {
        ...nextProj,
        defects: updatedDefects,
        openDefects: updatedDefects.filter((d) => !d.resolved).length,
        learningHintsTriggered: Array.from(nextHints),
      };
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'qa',
        'QA Agent: Re-run Regression & Acceptance Checks',
        'qa',
        stageDur('qa'),
        { isRetest: true }
      );
      nextClock = sched.clock;
      nextProj = { ...nextProj, state: 'qa', progressPct: 86 };
    } else {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'qa',
        'QA & Reviewer: Full Suite Verification',
        'qa',
        stageDur('qa')
      );
      nextClock = sched.clock;
      nextProj = { ...nextProj, state: 'qa', progressPct: 82 };
    }
  } else if (stage === 'qa') {
    const qaPass = nextProj.stageWave ?? 1;
    const qaTotalPasses = nextProj.totalWavesInStage ?? (tier === 'prototype' ? 1 : 2);
    if (!isRetestPass && qaPass < qaTotalPasses) {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'qa',
        'QA & Security: Responsive, Performance & Security Audit Pass',
        'reviewer',
        stageDur('codeReview')
      );
      nextClock = sched.clock;
      nextProj = { ...nextProj, stageWave: qaPass + 1, progressPct: 84 };
    } else {
      const defects = isRetestPass
        ? (nextProj.defects ?? []).map((d) => ({ ...d, resolved: true }))
        : generateDefectsForStage(nextProj, capScore, params.skills, params.academy);
      const unresolved = defects.filter((d) => !d.resolved);
      const hasCritical = unresolved.some((d) => d.severity === 'critical');
      if (unresolved.length > 0) nextHints.add('bug_regression');

      nextProj = appendProjectWorkspaceRecords(
        {
          ...nextProj,
          defects,
          openDefects: unresolved.length,
          qaStatus: hasCritical ? 'failed' : 'passed',
          learningHintsTriggered: Array.from(nextHints),
        },
        {
          events: [
            {
              id: `ev_${params.activity.id}_qa_res`,
              projectId: nextProj.id,
              taskId: `${params.activity.id}_qa`,
              agentId: 'qa',
              agentRole: 'qa',
              executionId: params.activity.id,
              stage: 'qa',
              eventType: unresolved.length > 0 ? 'error' : 'test_result',
              timestamp: params.clock.simEpochMs,
              status: hasCritical ? 'failed' : 'completed',
              summary:
                unresolved.length > 0
                  ? `QA detected ${unresolved.length} issue(s): ${unresolved.map((d) => d.title).join('; ')}`
                  : isRetestPass
                  ? `QA retest passed all regression checks (Quality ${Math.round(nextProj.qualityScore)}/100)`
                  : `QA passed functional & responsive checks (Quality ${Math.round(nextProj.qualityScore)}/100)`,
              artifactPath: 'tests/responsive.spec.ts',
              command: isRetestPass ? 'vitest run --retest' : 'vitest run tests/',
            },
          ],
          terminals: [
            {
              id: `term_${params.activity.id}_qa_res`,
              projectId: nextProj.id,
              taskId: `${params.activity.id}_qa`,
              executionId: params.activity.id,
              timestamp: params.clock.simEpochMs,
              command: isRetestPass ? 'vitest run --retest' : 'vitest run tests/',
              lines:
                unresolved.length > 0
                  ? [
                      `> vitest run tests/`,
                      `${unresolved.length} check(s) flagged:`,
                      ...unresolved.map((d) => `  FAIL [${d.severity}] ${d.title}`),
                    ]
                  : [
                      `> ${isRetestPass ? 'vitest run --retest' : 'vitest run tests/'}`,
                      `All functional & responsive checks passed (${Math.round(nextProj.qualityScore)}/100)`,
                    ],
              outcome: hasCritical || unresolved.length > 0 ? 'error' : 'ok',
            },
          ],
        }
      );

      if (hasCritical) {
        nextProj = {
          ...nextProj,
          state: 'qa_review',
          waitingReason: 'human_approval',
          progressPct: 86,
          activeGate: makeGateForType(nextProj, 'qa_review'),
        };
      } else {
        const r = advanceToStageOrGate({
          project: nextProj,
          clock: nextClock,
          nextAutoStage: 'packaging',
          nextAutoTaskName: 'Release Engineer: Package Product & Handover Docs',
          nextAutoRole: 'reviewer',
          durationSimMinutes: stageDur('packaging'),
          gateToCheck: 'qa_review',
          progressPct: 90,
        });
        nextProj = r.project;
        nextClock = r.clock;
      }
    }
  } else if (stage === 'packaging') {
    const unresolvedCritical = (nextProj.defects ?? []).some(
      (d) => !d.resolved && d.severity === 'critical'
    );
    nextProj = {
      ...nextProj,
      qaStatus: unresolvedCritical ? 'failed' : 'passed',
      state: 'final_review',
      waitingReason: 'human_approval',
      progressPct: 95,
      activeGate: makeGateForType(
        {
          ...nextProj,
          qaStatus: unresolvedCritical ? 'failed' : 'passed',
        },
        'final_review'
      ),
    };
  }

  if (nextProj.activeGate) {
    nextProj = appendProjectWorkspaceRecords(nextProj, {
      events: [
        {
          id: `ev_gate_${nextProj.id}_${nextProj.activeGate.gateType}_${params.clock.simEpochMs}`,
          projectId: nextProj.id,
          taskId: `gate_${nextProj.activeGate.gateType}`,
          agentId: 'human_lead',
          agentRole: 'reviewer',
          executionId: params.activity.id,
          stage: nextProj.state,
          eventType: 'gate_waiting',
          timestamp: params.clock.simEpochMs,
          status: 'waiting',
          summary: `Awaiting approval: ${nextProj.activeGate.title}`,
        },
      ],
    });
  }

  return {
    handled: true,
    nextProjects: params.projects.map((p, i) => (i === idx ? nextProj : p)),
    nextAiCore,
    nextClock,
    gateTriggeredProject: nextProj.activeGate ? nextProj : undefined,
  };
}

/**
 * Applies a founder's Human-in-the-Loop gate decision to ONE project while leaving
 * every other project & Study activity unaffected, then resumes workflow progression.
 */
export function submitHumanGateDecisionOnProject(params: {
  projects: StudioProject[];
  clock: GameClockState;
  projectId: string;
  decisionId: string;
}): {
  ok: boolean;
  nextProjects: StudioProject[];
  nextClock: GameClockState;
  completedProject?: StudioProject;
  error?: string;
} {
  const idx = params.projects.findIndex((p) => p.id === params.projectId);
  if (idx === -1) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'project_not_found',
    };
  }

  const proj = params.projects[idx];
  if (!proj.activeGate) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'no_active_gate',
    };
  }

  let nextProj: StudioProject = { ...proj, activeGate: null };
  let nextClock = params.clock;
  const gateType = proj.activeGate.gateType;
  const required = getRequiredGatesForSetup({
    autonomyMode: proj.autonomyMode,
    scope: proj.scope,
  });

  if (gateType === 'requirements_review') {
    if (params.decisionId === 'add_feature') {
      nextProj = {
        ...nextProj,
        coreFeatures: [...nextProj.coreFeatures, 'Analytics & Growth Telemetry'],
        estimatedRewardMoney: Math.round(nextProj.estimatedRewardMoney * 1.15),
        qualityScore: Math.min(99, nextProj.qualityScore + 2),
      };
    } else if (params.decisionId === 'trim_scope') {
      nextProj = {
        ...nextProj,
        coreFeatures: nextProj.coreFeatures.slice(0, Math.max(2, nextProj.coreFeatures.length - 1)),
        estimatedRewardMoney: Math.round(nextProj.estimatedRewardMoney * 0.9),
      };
    }
    const sched = scheduleProjectStage(
      nextClock,
      nextProj,
      'design',
      'UI/UX Designer: Create Design Directions',
      'designer',
      25
    );
    nextClock = sched.clock;
    nextProj = { ...nextProj, state: 'design', progressPct: 32 };
  } else if (gateType === 'design_approval') {
    const idea = STUDIO_IDEA_CATALOG.find((i) => i.id === proj.ideaId);
    const chosenDir = idea?.designDirections.find(
      (d) => `design_${d.id}` === params.decisionId
    );
    if (chosenDir) {
      nextProj = {
        ...nextProj,
        visualDirection: chosenDir.label,
        qualityScore: Math.min(99, nextProj.qualityScore + chosenDir.qualityDelta),
      };
    } else if (params.decisionId === 'revise_design') {
      nextProj = {
        ...nextProj,
        revisionCount: nextProj.revisionCount + 1,
        qualityScore: Math.min(99, nextProj.qualityScore + 4),
        state: 'design',
        progressPct: 38,
      };
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'design',
        'UI/UX Designer: Substantial Visual Redesign & Flow Revision',
        'designer',
        25,
        { isRevision: true }
      );
      nextClock = sched.clock;
      return {
        ok: true,
        nextClock,
        nextProjects: params.projects.map((p, i) => (i === idx ? nextProj : p)),
      };
    }

    if (required.includes('architecture_review')) {
      nextProj = {
        ...nextProj,
        state: 'architecture_review',
        progressPct: 48,
        activeGate: makeGateForType(nextProj, 'architecture_review'),
      };
    } else {
      const spawned = spawnImplementationSubAgents(nextProj, nextClock);
      nextProj = spawned.project;
      nextClock = spawned.clock;
    }
  } else if (gateType === 'architecture_review') {
    if (params.decisionId === 'harden_arch') {
      nextProj = {
        ...nextProj,
        qualityScore: Math.min(99, nextProj.qualityScore + 5),
      };
    }
    const spawned = spawnImplementationSubAgents(nextProj, nextClock);
    nextProj = spawned.project;
    nextClock = spawned.clock;
  } else if (gateType === 'milestone_review') {
    if (params.decisionId === 'refactor_code') {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'revising',
        'Coder: Refactor Architecture & Reduce Technical Debt',
        'coder',
        25,
        { isRefactor: true }
      );
      nextClock = sched.clock;
      nextProj = {
        ...nextProj,
        state: 'revising',
        revisionCount: nextProj.revisionCount + 1,
        qualityScore: Math.min(99, nextProj.qualityScore + 5),
        progressPct: 76,
      };
    } else {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'qa',
        'QA & Reviewer: Full Suite Verification',
        'qa',
        25
      );
      nextClock = sched.clock;
      nextProj = { ...nextProj, state: 'qa', progressPct: 78 };
    }
  } else if (gateType === 'qa_review') {
    if (params.decisionId === 'request_fixes') {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'revising',
        'Coder: Patch QA Defects & Prepare Re-verification',
        'coder',
        25,
        { fixDefects: true }
      );
      nextClock = sched.clock;
      const fixArt = getWorkspaceArtifactForStage(nextProj, 'revising', 'coder');
      nextProj = appendProjectWorkspaceRecords(
        {
          ...nextProj,
          state: 'revising',
          revisionCount: nextProj.revisionCount + 1,
          qualityScore: Math.min(99, nextProj.qualityScore + 7),
          progressPct: 84,
        },
        {
          events: [
            {
              id: `ev_fix_${nextProj.id}_${params.clock.simEpochMs}`,
              projectId: nextProj.id,
              taskId: `fix_rev_${nextProj.revisionCount + 1}`,
              agentId: 'coder',
              agentRole: 'coder',
              executionId: `fix_${params.clock.simEpochMs}`,
              stage: 'revising',
              eventType: 'fixing',
              timestamp: params.clock.simEpochMs,
              status: 'in_progress',
              summary: `Coder started fixing ${nextProj.openDefects} QA issue(s) in ${fixArt.path}`,
              artifactPath: fixArt.path,
            },
          ],
          terminals: [
            {
              id: `term_fix_${nextProj.id}_${params.clock.simEpochMs}`,
              projectId: nextProj.id,
              taskId: `fix_rev_${nextProj.revisionCount + 1}`,
              executionId: `fix_${params.clock.simEpochMs}`,
              timestamp: params.clock.simEpochMs,
              command: `patch-defects --target ${fixArt.path}`,
              lines: [
                `> Fixing ${nextProj.openDefects} QA defect(s) in ${fixArt.path}...`,
              ],
              outcome: 'running',
            },
          ],
        }
      );
    } else {
      const hasCriticalUnresolved = (nextProj.defects ?? []).some(
        (d) => !d.resolved && d.severity === 'critical'
      );
      if (params.decisionId === 'accept_limitations' && nextProj.openDefects > 0) {
        nextProj = {
          ...nextProj,
          knownLimitations: nextProj.knownLimitations + nextProj.openDefects,
          qualityScore: Math.max(55, nextProj.qualityScore - 7),
        };
      }
      if (hasCriticalUnresolved) {
        return {
          ok: false,
          nextProjects: params.projects,
          nextClock: params.clock,
          error: 'qa_failed_blocking_delivery',
        };
      }
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'packaging',
        'Release Engineer: Package Product & Delivery Notes',
        'reviewer',
        15
      );
      nextClock = sched.clock;
      nextProj = {
        ...nextProj,
        qaStatus: 'passed',
        state: 'packaging',
        progressPct: 92,
      };
    }
  } else if (gateType === 'final_review') {
    if (params.decisionId === 'final_polish') {
      const sched = scheduleProjectStage(
        nextClock,
        nextProj,
        'packaging',
        'Release Engineer: Final Polish & Release Verification',
        'reviewer',
        15
      );
      nextClock = sched.clock;
      nextProj = {
        ...nextProj,
        revisionCount: nextProj.revisionCount + 1,
        qualityScore: Math.min(99, nextProj.qualityScore + 4),
        state: 'packaging',
        progressPct: 94,
      };
    } else {
      const hasCriticalUnresolved = (nextProj.defects ?? []).some(
        (d) => !d.resolved && d.severity === 'critical'
      );
      if (nextProj.qaStatus === 'failed' || hasCriticalUnresolved) {
        return {
          ok: false,
          nextProjects: params.projects,
          nextClock: params.clock,
          error: 'qa_failed_blocking_delivery',
        };
      }
      const qualityMult =
        nextProj.qualityScore >= 90
          ? 1.18
          : nextProj.qualityScore >= 80
          ? 1.02
          : 0.85;
      // Internal Studio Products launch at $0 immediate cash and earn via real post-launch market traction;
      // B2B service client contracts settle their agreed handover milestone fee.
      const revenueEarned =
        nextProj.monetizationModel === 'b2b_service'
          ? Math.round(nextProj.estimatedRewardMoney * qualityMult)
          : 0;
      const netProfit =
        Math.round((revenueEarned - nextProj.totalCostUsd) * 100) / 100;
      nextProj = appendProjectWorkspaceRecords(
        {
          ...nextProj,
          qaStatus: 'passed',
          state: 'completed',
          waitingReason: null,
          progressPct: 100,
          completedAtSimMs: params.clock.simEpochMs,
          revenueEarned,
          netProfit,
          settledToEconomy: true,
          deliverableSummary: `Delivered "${nextProj.title}" (${nextProj.visualDirection}) via ${nextProj.providerId} (${nextProj.mainModelId}) • Quality ${nextProj.qualityScore}/100 • ${nextProj.totalTokensUsed.toLocaleString()} tokens${revenueEarned > 0 ? ` • Client Fee +$${revenueEarned}` : ' • Launched to My Products ($0/day initial traction)'}.`,
        },
        {
          events: [
            {
              id: `ev_delivered_${nextProj.id}_${params.clock.simEpochMs}`,
              projectId: nextProj.id,
              taskId: 'delivery',
              agentId: 'reviewer',
              agentRole: 'reviewer',
              executionId: `deliver_${params.clock.simEpochMs}`,
              stage: 'completed',
              eventType: 'completed',
              timestamp: params.clock.simEpochMs,
              status: 'completed',
              summary: `Delivered "${nextProj.title}" (Quality ${Math.round(nextProj.qualityScore)}/100)`,
              artifactPath: 'RELEASE_NOTES.md',
            },
          ],
          terminals: [
            {
              id: `term_delivered_${nextProj.id}_${params.clock.simEpochMs}`,
              projectId: nextProj.id,
              taskId: 'delivery',
              executionId: `deliver_${params.clock.simEpochMs}`,
              timestamp: params.clock.simEpochMs,
              command: 'npm run build && release-product',
              lines: [
                '> npm run build && release-product',
                `Build & verification succeeded — "${nextProj.title}" delivered (${Math.round(nextProj.qualityScore)}/100).`,
              ],
              outcome: 'ok',
            },
          ],
        }
      );
      return {
        ok: true,
        nextClock,
        completedProject: nextProj,
        nextProjects: params.projects.map((p, i) => (i === idx ? nextProj : p)),
      };
    }
  }

  return {
    ok: true,
    nextClock,
    nextProjects: params.projects.map((p, i) => (i === idx ? nextProj : p)),
  };
}

/**
 * OPTION A: Manually switch a project's executing AI account (same Provider or another Provider).
 * - Preserves completed progress & historical usage records.
 * - Keeps existing model if compatible; otherwise requires explicit `newModelId` selection.
 * - Immediately schedules the paused checkpoint task when resuming from `waiting_for_resources`.
 */
export function switchProjectAccount(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  projectId: string;
  targetAccountId: string;
  newModelId?: string;
  quotaNowMs: number;
}): {
  ok: boolean;
  nextProjects: StudioProject[];
  nextClock: GameClockState;
  error?: string;
  compatibleModels?: CoreModelSpec[];
} {
  const idx = params.projects.findIndex((p) => p.id === params.projectId);
  if (idx === -1) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'project_not_found',
    };
  }

  const proj = params.projects[idx];
  const core = reconcileAllPools(params.aiCore, params.quotaNowMs);
  const targetAcct = core.accounts[params.targetAccountId];
  if (!targetAcct || targetAcct.removedAt) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'account_not_found',
    };
  }

  const targetSub = targetAcct.subscriptionInstanceId
    ? core.subscriptions?.[targetAcct.subscriptionInstanceId]
    : undefined;
  if (!targetSub || targetSub.status !== 'active' || !targetAcct.subscriptionActive || targetAcct.status !== 'active') {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'subscription_inactive',
    };
  }

  const diag = diagnoseSubscriptionQuota(core, targetSub.id, params.quotaNowMs);
  if (!diag || !diag.isEligible) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: diag?.reasons[0] ?? 'quota_exhausted',
    };
  }

  if (targetAcct.activeConcurrency >= targetAcct.maxConcurrency) {
    return {
      ok: false,
      nextProjects: params.projects,
      nextClock: params.clock,
      error: 'concurrency_limit_reached',
    };
  }

  const compatibleModels = getSelectableModelsForSubscription(core, targetSub.id);
  const supportsCurrentModel = compatibleModels.some((m) => m.id === proj.mainModelId);
  let resolvedModelId = proj.mainModelId;

  if (!supportsCurrentModel) {
    if (
      params.newModelId &&
      compatibleModels.some((m) => m.id === params.newModelId)
    ) {
      resolvedModelId = params.newModelId;
    } else {
      return {
        ok: false,
        nextProjects: params.projects,
        nextClock: params.clock,
        error: 'model_incompatible_select_model',
        compatibleModels,
      };
    }
  } else if (
    params.newModelId &&
    compatibleModels.some((m) => m.id === params.newModelId)
  ) {
    resolvedModelId = params.newModelId;
  }

  let updatedProj: StudioProject = {
    ...proj,
    providerId: targetAcct.providerId,
    accountId: targetAcct.id,
    subscriptionInstanceId: targetSub.id,
    mainModelId: resolvedModelId,
    waitingReason: null,
    pauseInfo: null,
  };
  let nextClock = params.clock;

  if (proj.state === 'waiting_for_resources' && proj.pauseInfo) {
    const resumed = scheduleCheckpointTask(updatedProj, nextClock, proj.pauseInfo);
    updatedProj = resumed.project;
    nextClock = resumed.clock;
  }

  return {
    ok: true,
    nextClock,
    nextProjects: params.projects.map((p, i) => (i === idx ? updatedProj : p)),
  };
}

/**
 * OPTION B: Keep project assigned to its exhausted account and mark it waiting for quota reset.
 */
export function setProjectWaitForQuotaReset(params: {
  projects: StudioProject[];
  projectId: string;
}): { ok: boolean; nextProjects: StudioProject[]; error?: string } {
  const idx = params.projects.findIndex((p) => p.id === params.projectId);
  if (idx === -1) {
    return { ok: false, nextProjects: params.projects, error: 'project_not_found' };
  }
  const proj = params.projects[idx];
  if (!proj.pauseInfo) {
    return { ok: false, nextProjects: params.projects, error: 'project_not_paused' };
  }
  const updated: StudioProject = {
    ...proj,
    pauseInfo: {
      ...proj.pauseInfo,
      waitingForReset: true,
    },
  };
  return {
    ok: true,
    nextProjects: params.projects.map((p, i) => (i === idx ? updated : p)),
  };
}

/**
 * Checks all projects paused in `waiting_for_resources` with `waitingForReset === true`
 * and automatically resumes ONLY those whose account, subscription, quota, model,
 * and concurrency conditions are now satisfied.
 */
export function resumeWaitingProjectsOnQuotaReset(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  quotaNowMs: number;
}): {
  nextProjects: StudioProject[];
  nextClock: GameClockState;
  resumedProjectIds: string[];
} {
  const core = reconcileAllPools(params.aiCore, params.quotaNowMs);
  let nextClock = params.clock;
  const resumedProjectIds: string[] = [];

  // Track active concurrency reservations across multiple waiting projects fairly FIFO
  const reservedConcurrencyByAcct: Record<string, number> = {};
  for (const [acctId, acct] of Object.entries(core.accounts)) {
    reservedConcurrencyByAcct[acctId] = acct.activeConcurrency;
  }

  const routerUnlockedAndActive = Boolean(
    core.router?.unlocked && core.router?.enabled
  );

  const candidates = params.projects
    .filter((proj) => {
      if (proj.state !== 'waiting_for_resources' || !proj.pauseInfo) return false;
      // Never auto-resume projects blocked on explicit Human Approval or manual model switch
      if (
        proj.waitingReason === 'human_approval' ||
        proj.waitingReason === 'manual_account_selection' ||
        proj.waitingReason === 'player_decision' ||
        proj.waitingReason === 'failed_prerequisite'
      ) {
        return false;
      }
      if (
        proj.pauseInfo.resetAt &&
        proj.waitingReason !== 'concurrency_availability' &&
        params.quotaNowMs < proj.pauseInfo.resetAt
      ) {
        return false;
      }
      return (
        proj.pauseInfo.waitingForReset ||
        proj.waitingReason === 'quota_reset' ||
        proj.waitingReason === 'concurrency_availability'
      );
    })
    .sort(
      (a, b) =>
        (a.pauseInfo?.pausedAtSimMs ?? a.createdAtSimMs) -
        (b.pauseInfo?.pausedAtSimMs ?? b.createdAtSimMs)
    );

  const resumedMap = new Map<string, StudioProject>();

  for (const proj of candidates) {
    // Respect manual account ownership before Router is unlocked;
    // optionally allow Router fallback accounts ONLY if Router is unlocked+enabled and project opted in.
    const canRoute = routerUnlockedAndActive && proj.useRouterPolicy;
    const candidateAcctIds = canRoute
      ? Array.from(
          new Set([
            proj.accountId,
            ...Object.values(core.accounts)
              .filter((a) => !a.removedAt && a.status === 'active' && a.routingEnabled !== false)
              .sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99))
              .map((a) => a.id),
          ])
        )
      : [proj.accountId];

    let chosenAcctId: string | null = null;
    let chosenSubId: string | null = null;
    let chosenModelId = proj.mainModelId;

    for (const candId of candidateAcctIds) {
      const acct = core.accounts[candId];
      const sub = acct?.subscriptionInstanceId
        ? core.subscriptions?.[acct.subscriptionInstanceId]
        : undefined;
      if (
        !acct ||
        acct.removedAt ||
        acct.status !== 'active' ||
        !acct.subscriptionActive ||
        !sub ||
        sub.status !== 'active'
      ) {
        continue;
      }
      const usedSlots = reservedConcurrencyByAcct[acct.id] ?? 0;
      if (usedSlots >= Math.max(1, acct.maxConcurrency)) {
        continue;
      }
      const diag = diagnoseSubscriptionQuota(core, sub.id, params.quotaNowMs);
      if (!diag || !diag.isEligible) {
        continue;
      }
      const selectable = getSelectableModelsForSubscription(core, sub.id);
      if (!selectable.some((m) => m.id === proj.mainModelId)) {
        if (!canRoute || selectable.length === 0) {
          continue;
        }
        chosenModelId = selectable[0].id;
      }
      chosenAcctId = acct.id;
      chosenSubId = sub.id;
      reservedConcurrencyByAcct[acct.id] = usedSlots + 1;
      break;
    }

    if (!chosenAcctId || !chosenSubId || !proj.pauseInfo) {
      continue;
    }

    const chosenAcct = core.accounts[chosenAcctId];
    const resumedProjDraft: StudioProject = {
      ...proj,
      providerId: chosenAcct.providerId,
      accountId: chosenAcctId,
      subscriptionInstanceId: chosenSubId,
      mainModelId: chosenModelId,
      waitingReason: null,
    };
    const resumed = scheduleCheckpointTask(resumedProjDraft, nextClock, proj.pauseInfo);
    nextClock = resumed.clock;
    resumedProjectIds.push(proj.id);
    resumedMap.set(proj.id, { ...resumed.project, waitingReason: null });
  }

  const nextProjects = params.projects.map((p) => resumedMap.get(p.id) ?? p);
  return {
    nextProjects,
    nextClock,
    resumedProjectIds,
  };
}

/**
 * Safely aborts any in-progress streaming AI requests belonging to `projectId`
 * (used during pauses, account switching, or cancellation), keeping streamed
 * consumed tokens intact while freeing all unconsumed reserved tokens.
 */
export function interruptActiveStreamsForProject(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  projectId: string;
  quotaNowMs: number;
}): {
  nextProjects: StudioProject[];
  nextAiCore: AiCoreState;
} {
  let nextAiCore = params.aiCore;
  const activeIds = Object.values(nextAiCore.activeStreams ?? {})
    .filter((s) => s.projectId === params.projectId)
    .map((s) => s.streamId);
  const accIds = params.clock.scheduledActivities
    .filter((a) => a.payload?.studioProjectId === params.projectId && nextAiCore.streamAccumulators?.[a.id])
    .map((a) => a.id);

  const cancelledIds = new Set<string>();
  for (const sId of Array.from(new Set([...activeIds, ...accIds]))) {
    const activeStream = nextAiCore.activeStreams?.[sId];
    const ab = abortActiveStream(nextAiCore, sId, params.quotaNowMs);
    nextAiCore = ab.core;
    if (activeStream && !ab.partialRequestId) {
      cancelledIds.add(activeStream.requestId);
    }
  }
  const nextProjects =
    cancelledIds.size === 0
      ? params.projects
      : params.projects.map((p) =>
          p.id === params.projectId
            ? { ...p, requestIds: p.requestIds.filter((id) => !cancelledIds.has(id)) }
            : p
        );
  return {
    nextProjects,
    nextAiCore,
  };
}

/**
 * Streams token consumption incrementally along the GameClock across all active
 * project tasks. Each active turn reserves only its single request turn atomically
 * and drains tokens progressively into `usedTokens` + ledger as `act.progress` grows.
 */
export function progressActiveProjectTokenStreams(params: {
  projects: StudioProject[];
  aiCore: AiCoreState;
  clock: GameClockState;
  quotaNowMs: number;
  skills?: Record<SkillId, SkillState>;
}): {
  nextProjects: StudioProject[];
  nextAiCore: AiCoreState;
  nextClock: GameClockState;
  paygCostDeltaUsd: number;
} {
  let nextCore = reconcileAllPools(params.aiCore, params.quotaNowMs);
  let nextClock = params.clock;
  const projectsMap = new Map(params.projects.map((p) => [p.id, p]));
  const pausedIds = new Set<string>();
  let paygCostDeltaUsd = 0;

  for (const act of params.clock.scheduledActivities) {
    if (
      act.status !== 'in_progress' ||
      (act.type !== 'agent_task' && act.type !== 'subagent_task')
    ) {
      continue;
    }
    const projId = String(act.payload?.studioProjectId ?? '');
    if (!projId || pausedIds.has(projId)) continue;
    let proj = projectsMap.get(projId);
    if (
      !proj ||
      proj.state === 'completed' ||
      proj.state === 'cancelled' ||
      proj.state === 'failed' ||
      proj.state === 'waiting_for_resources'
    ) {
      continue;
    }

    const stage = (act.payload.stage as StudioProjectState) ?? proj.state;
    const taskName = String(act.payload.taskName ?? stage);
    const agentRole = (act.payload.agentRole as ProjectAgentRole) ?? 'coder';
    const subAgentName = act.payload.subAgentName ? String(act.payload.subAgentName) : undefined;
    const turnsOverride =
      typeof act.payload.remainingTurns === 'number' ? act.payload.remainingTurns : undefined;
    const turnsTotal = resolveStageTurnsForProject(proj, stage, turnsOverride);
    const outputTokens = stage === 'implementation' ? 9_800 : stage === 'research' ? 4_800 : 5_200;

    const routerActive = Boolean(
      nextCore.router?.unlocked && nextCore.router?.enabled && proj.useRouterPolicy
    );
    const taskCat: TaskCategory =
      agentRole === 'coder'
        ? 'coding'
        : agentRole === 'qa' || agentRole === 'reviewer'
        ? 'reasoning'
        : agentRole === 'designer'
        ? 'writing'
        : proj.taskCategory;

    const progress = Math.max(0, Math.min(1, act.progress));
    // Ensure initial active slice shows real early consumption as soon as execution ticks forward
    const effectiveProgress = Math.max(0.02, progress);
    const desiredTurnPos = effectiveProgress * turnsTotal;
    const accExisting = nextCore.streamAccumulators?.[act.id];
    let currentStream = nextCore.activeStreams?.[act.id];
    let startIdx = currentStream ? currentStream.turnIndex : accExisting?.turnsDone ?? 0;

    let builtReq: ReturnType<typeof buildContextAwareProjectRequest> | null = null;
    let guard = 0;
    while (startIdx < turnsTotal && guard < turnsTotal + 1) {
      guard += 1;
      if (!currentStream) {
        if (!builtReq) {
          const tier = resolveComplexityTier(proj.scope, proj.category, proj.complexityTier);
          const ctxState =
            proj.contextState ??
            createInitialProjectContextState(proj.scope, params.skills, undefined, tier);
          const modelSpec = nextCore.models[proj.mainModelId];
          const sub = nextCore.subscriptions?.[proj.subscriptionInstanceId];
          builtReq = buildContextAwareProjectRequest({
            projectTitle: proj.title,
            vision: proj.vision,
            visualDirection: proj.visualDirection,
            coreFeatures: proj.coreFeatures,
            scope: proj.scope,
            complexityTier: tier,
            stage,
            taskName,
            agentRole,
            contextState: ctxState,
            defects: proj.defects,
            forceFocusedContext: proj.contextFocusMode === 'focused',
            includeExcessContextOverride: proj.contextFocusMode === 'bloated' ? 1.85 : undefined,
            modelLimits: modelSpec
              ? {
                  maxContextTokens: modelSpec.contextWindow,
                  maxOutputTokens: modelSpec.maxOutputTokens,
                  tpmLimit: Math.min(
                    modelSpec.tpmLimit,
                    sub?.entitlements?.tpmLimit ?? modelSpec.tpmLimit
                  ),
                }
              : undefined,
            sessionAllowanceTokens: sub?.entitlements?.fiveHourTokenAllowance,
          });
        }
        const turnReqId = `preq_${proj.id}_${stage}_${act.id}_t${startIdx + 1}_${proj.requestIds.length + startIdx + 1}`;
        const prevAcc = nextCore.streamAccumulators?.[act.id];
        const res = reserveRouteForStream(
          nextCore,
          {
            requestId: turnReqId,
            modelOrAlias: proj.mainModelId,
            preferredAccountId: proj.accountId || undefined,
            preferredProviderId: proj.providerId,
            preferredSubscriptionId: proj.subscriptionInstanceId,
            strictAccountLock: !routerActive,
            strictProviderLock: !routerActive,
            taskCategory: taskCat,
            requestType: `project_${stage}`,
            stage,
            projectId: proj.id,
            taskId: `${act.id}_${stage}_t${startIdx + 1}`,
            agentId: subAgentName ?? agentRole,
            payload: builtReq.payload,
            desiredOutputTokens: builtReq.desiredOutputTokens || outputTokens,
            cachedFraction:
              startIdx === 0 ? builtReq.cachedFraction : Math.max(builtReq.cachedFraction, 0.62),
            reasoningTokens: builtReq.reasoningTokens,
            toolCallCount: builtReq.toolCallCount,
            toolUsageTokensMetadata: builtReq.toolUsageTokensMetadata,
            scheduledSpanSimMinutes: Math.max(15, act.durationSimMinutes || 35),
          },
          {
            streamId: act.id,
            turnIndex: startIdx,
            turnsTotal,
            previousCompletedTurns: prevAcc?.turnsDone ?? 0,
            previousCompletedRequestIds: prevAcc?.requestIds ?? [],
            previousCompletedTokens: prevAcc?.tokens ?? 0,
            previousCompletedCostUsd: prevAcc?.costUsd ?? 0,
          },
          params.quotaNowMs
        );
        nextCore = res.core;
        if (!res.accepted || !res.stream) {
          // If parallel sub-agents for this project temporarily saturate account concurrency, queue smoothly instead of pausing!
          const siblingStreamingOnAcct =
            res.rejectionReason === 'concurrency_limit_reached' &&
            Object.values(nextCore.activeStreams ?? {}).some(
              (s) => s.projectId === proj!.id
            );
          if (siblingStreamingOnAcct) {
            break;
          }
          const ab = abortActiveStream(
            nextCore,
            act.id,
            params.quotaNowMs,
            res.rejectionReason ?? 'session_quota_exhausted'
          );
          nextCore = ab.core;
          const quotaView = getAccountQuotaStatus(nextCore, proj.accountId, params.quotaNowMs);
          const errCode = res.rejectionReason ?? 'session_quota_exhausted';
          const isWeekly = errCode === 'weekly_quota_exhausted';
          const snap = quotaView ? (isWeekly ? quotaView.weekly : quotaView.fiveHour) : null;
          const isRateCooldown = errCode === 'tpm_limit_exceeded' || errCode === 'rpm_limit_exceeded';
          const pauseReason: ProjectPauseInfo['reason'] =
            errCode === 'concurrency_limit_reached'
              ? 'concurrency_limit'
              : errCode === 'budget_limit_exceeded' || errCode === 'insufficient_prepaid_credits'
              ? 'budget_exhausted'
              : errCode === 'subscription_inactive'
              ? 'subscription_inactive'
              : errCode === 'account_inactive' || errCode === 'account_not_found'
              ? 'account_inactive'
              : errCode === 'model_not_permitted_for_account'
              ? 'model_incompatible'
              : 'quota_exhausted';
          const waitingReason: ProjectWaitingReason =
            pauseReason === 'concurrency_limit'
              ? 'concurrency_availability'
              : pauseReason === 'model_incompatible' ||
                pauseReason === 'subscription_inactive' ||
                pauseReason === 'account_inactive' ||
                pauseReason === 'budget_exhausted'
              ? 'manual_account_selection'
              : 'quota_reset';
          const requiredTok = Math.max(1, Math.round(res.requiredTokens));
          const availableTok = Math.max(0, Math.round(snap?.quotaRemaining ?? 0));
          const exactResetAt = isRateCooldown
            ? params.quotaNowMs + 65_000
            : isWeekly
            ? quotaView?.weekly.resetAt ?? null
            : quotaView?.fiveHour.resetAt ?? null;
          const pauseMessage =
            pauseReason === 'quota_exhausted' && !isRateCooldown
              ? `Paused: The next estimated request requires ${requiredTok.toLocaleString()} tokens, but this account has only ${availableTok.toLocaleString()} available.`
              : pauseReason === 'subscription_inactive'
              ? 'Paused: Monthly AI subscription is expired or inactive. Renew subscription or switch account.'
              : `AI quota/resource pause (${errCode}) — auto-recovery armed on reset`;

          const triggerRemTurns = Math.max(1, turnsTotal - ab.completedTurnsCount);
          const subtaskRem =
            stage === 'implementation'
              ? collectImplSubtaskRemainingTurns(
                  proj,
                  nextClock,
                  nextCore,
                  act.id,
                  triggerRemTurns
                )
              : undefined;

          proj = {
            ...proj,
            state: 'waiting_for_resources',
            waitingReason,
            activeGate: null,
            pauseInfo: {
              reason: pauseReason,
              message: pauseMessage,
              providerId: proj.providerId,
              accountId: proj.accountId,
              subscriptionInstanceId: proj.subscriptionInstanceId,
              modelId: proj.mainModelId,
              quotaUsed: snap?.quotaUsed ?? 0,
              quotaTotal: snap?.quotaTotal ?? 0,
              quotaRemaining: availableTok,
              requiredTokens: requiredTok,
              availableTokens: availableTok,
              resetAt: exactResetAt,
              quotaWindowType: isWeekly ? 'weekly' : 'five_hour',
              pausedAtSimMs: params.clock.simEpochMs,
              checkpointStage: stage,
              checkpointTaskName: taskName,
              checkpointAgentRole: agentRole,
              checkpointSubKey: act.payload.subKey ? String(act.payload.subKey) : undefined,
              checkpointSubAgentName: subAgentName,
              checkpointDurationSimMinutes: Math.max(20, act.durationSimMinutes || 35),
              checkpointRemainingTurns: triggerRemTurns,
              checkpointSubtaskRemainingTurns: subtaskRem,
              checkpointIsRevision: Boolean(act.payload.isRevision) || undefined,
              checkpointFixDefects: Boolean(act.payload.fixDefects) || undefined,
              checkpointIsRefactor: Boolean(act.payload.isRefactor) || undefined,
              checkpointIsRetest: Boolean(act.payload.isRetest) || undefined,
              waitingForReset: pauseReason === 'quota_exhausted' || pauseReason === 'concurrency_limit',
            },
          };
          projectsMap.set(projId, proj);
          pausedIds.add(projId);
          const cleaned = interruptActiveStreamsForProject({
            projects: Array.from(projectsMap.values()),
            aiCore: nextCore,
            clock: nextClock,
            projectId: projId,
            quotaNowMs: params.quotaNowMs,
          });
          nextCore = cleaned.nextAiCore;
          for (const cp of cleaned.nextProjects) {
            projectsMap.set(cp.id, cp);
          }
          nextClock = cancelPendingActivitiesForProject(nextClock, projId);
          break;
        }
        currentStream = res.stream;
      }

      const turnFrac = Math.max(0.04, Math.min(1, desiredTurnPos - startIdx));
      const adv = advanceStreamTurnConsumption(nextCore, act.id, turnFrac, params.quotaNowMs);
      nextCore = adv.core;
      if (adv.deltaTokens > 0 || adv.deltaCostUsd > 0) {
        if (currentStream?.billingModel === 'pay_as_you_go_api') {
          paygCostDeltaUsd += adv.deltaCostUsd;
        }
        const activeReqId = currentStream?.requestId ?? adv.stream?.requestId;
        const prevReqs: string[] = proj.requestIds;
        const nextReqs: string[] =
          activeReqId && !prevReqs.includes(activeReqId)
            ? [...prevReqs, activeReqId]
            : prevReqs;
        proj = {
          ...proj,
          requestIds: nextReqs,
          totalTokensUsed: proj.totalTokensUsed + adv.deltaTokens,
          totalCostUsd:
            Math.round((proj.totalCostUsd + adv.deltaCostUsd) * 1_000_000) / 1_000_000,
        };
        projectsMap.set(projId, proj);
      }

      if (desiredTurnPos >= startIdx + 1 && startIdx + 1 <= turnsTotal) {
        const fin = finishStreamTurn(nextCore, act.id, params.quotaNowMs);
        nextCore = fin.core;
        if (fin.deltaTokens > 0 || fin.deltaCostUsd > 0) {
          if (currentStream?.billingModel === 'pay_as_you_go_api') {
            paygCostDeltaUsd += fin.deltaCostUsd;
          }
          proj = {
            ...proj,
            totalTokensUsed: proj.totalTokensUsed + fin.deltaTokens,
            totalCostUsd:
              Math.round((proj.totalCostUsd + fin.deltaCostUsd) * 1_000_000) / 1_000_000,
          };
          projectsMap.set(projId, proj);
        }
        currentStream = undefined;
        startIdx += 1;
        if (startIdx >= turnsTotal || desiredTurnPos <= startIdx) break;
      } else {
        break;
      }
    }
  }

  return {
    nextProjects: params.projects.map((p) => projectsMap.get(p.id) ?? p),
    nextAiCore: nextCore,
    nextClock,
    paygCostDeltaUsd: Math.round(paygCostDeltaUsd * 1_000_000) / 1_000_000,
  };
}

/**
 * Returns true strictly when a StudioProject is actively running or awaiting action
 * (excluding completed/delivered, cancelled, or failed projects moved to Project History).
 */
export function isActiveDevelopmentProject(p: StudioProject): boolean {
  return p.state !== 'completed' && p.state !== 'cancelled' && p.state !== 'failed';
}

export function partitionStudioProjects(projects: StudioProject[]): {
  active: StudioProject[];
  history: StudioProject[];
} {
  const active: StudioProject[] = [];
  const history: StudioProject[] = [];
  for (const p of projects) {
    if (isActiveDevelopmentProject(p)) active.push(p);
    else history.push(p);
  }
  return { active, history };
}
