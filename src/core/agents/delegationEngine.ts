import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import { getAccountDisplayName, getModelDisplayName, selectAndExecuteRoute } from '../ai';
import type { AiCoreState, TaskCategory } from '../ai/types';
import { scheduleActivity } from '../clock';
import type { GameClockState, ScheduledActivity } from '../clock';
import { ToolExecutionLog, ToolId, executeRegisteredTool } from './toolRegistry';

export type DelegationRole =
  | 'research'
  | 'marketing'
  | 'writer'
  | 'reviewer'
  | 'coding'
  | 'operations';

export type NodeExecutionMode = 'parallel' | 'sequential' | 'conditional';
export type NodeCondition = 'always' | 'if_quality_below_80';

export type SubAgentStatus =
  | 'pending'
  | 'waiting_for_deps'
  | 'running'
  | 'completed'
  | 'skipped'
  | 'failed'
  | 'budget_exceeded';

export interface SubAgentNode {
  id: string;
  parentNodeId: string | null;
  runId: string;
  depth: number;
  name: string;
  role: DelegationRole;
  taskCategory: TaskCategory;
  objective: string;
  modelOrAlias: string;
  preferredAccountId?: string | null;
  selectedAccountId?: string | null;
  selectedModelId?: string | null;
  systemInstructions: string;
  allowedToolIds: ToolId[];
  inputContext: string;
  dependsOnNodeIds: string[];
  executionMode: NodeExecutionMode;
  condition?: NodeCondition;
  tokenBudget: number;
  costBudgetUsd: number;
  timeoutSimMinutes: number;
  maxIterations: number;
  iterationsUsed: number;
  retryLimit: number;
  retriesUsed: number;
  scheduledActivityId?: string | null;
  durationSimMinutes: number;
  status: SubAgentStatus;
  tokensUsed: number;
  costUsd: number;
  qualityScore?: number;
  outputSummary?: string;
  requestIds: string[];
  toolRuns: ToolExecutionLog[];
  error?: string;
}

export interface DelegationRun {
  id: string;
  contractId: string;
  title: string;
  clientName: string;
  rewardMoney: number;
  status: 'running' | 'completed' | 'failed';
  startedAtSimMs: number;
  completedAtSimMs?: number;
  rootNodeId: string;
  maxNestingDepth: number;
  maxSubAgents: number;
  nodeOrder: string[];
  nodes: Record<string, SubAgentNode>;
  finalReportSummary?: string;
  qualityScore: number;
  settledToEconomy: boolean;
}

export interface AgentFactoryState {
  runs: DelegationRun[];
  activeRunId: string | null;
  nextRunSeq: number;
}

export interface ClientContractDef {
  id: string;
  title: string;
  titleEn: string;
  clientName: string;
  description: string;
  descriptionEn: string;
  rewardMoney: number;
  maxNestingDepth: number;
  maxSubAgents: number;
  minOwnedAccountsRecommended: number;
}

export function getLocalizedClientContract(
  contract: ClientContractDef,
  locale: Locale
): { title: string; description: string } {
  return isVietnameseLocale(locale)
    ? { title: contract.title, description: contract.description }
    : { title: contract.titleEn, description: contract.descriptionEn };
}

export const CLIENT_CONTRACTS: ClientContractDef[] = [
  {
    id: 'contract_ai_market_campaign',
    title: 'Nghiên cứu Thị trường AI & Chiến dịch Marketing',
    titleEn: 'AI Market Research & Launch Campaign',
    clientName: 'NordicCloud SaaS B2B',
    description:
      'Research Agent phân rã 4 sub-agent song song (Providers, Routers, Pricing, Market Opportunities), tổng hợp báo cáo, sau đó chuyển giao Marketing -> Writer -> Reviewer Agent.',
    descriptionEn:
      'Research Agent fans out 4 parallel sub-agents (Providers, Routers, Pricing, Market Opportunities), synthesizes the report, and hands off to Marketing -> Writer -> Reviewer.',
    rewardMoney: 420,
    maxNestingDepth: 3,
    maxSubAgents: 10,
    minOwnedAccountsRecommended: 2,
  },
  {
    id: 'contract_saas_launch_audit',
    title: 'Kiểm toán Kỹ thuật SaaS & Chiến lược Tăng trưởng',
    titleEn: 'SaaS Technical Audit & Growth Strategy',
    clientName: 'PulseFlow Analytics',
    description:
      'Coding + Security + Data sub-agents chạy song song, tổng hợp kết quả, viết tài liệu đề xuất và Reviewer thẩm định chất lượng.',
    descriptionEn:
      'Coding, Security, and Data sub-agents run in parallel, consolidate findings into an executive proposal, and pass final quality review.',
    rewardMoney: 340,
    maxNestingDepth: 3,
    maxSubAgents: 8,
    minOwnedAccountsRecommended: 1,
  },
];

export function createInitialAgentFactoryState(): AgentFactoryState {
  return {
    runs: [],
    activeRunId: null,
    nextRunSeq: 1,
  };
}

function makeNode(
  partial: Omit<
    SubAgentNode,
    | 'iterationsUsed'
    | 'retriesUsed'
    | 'status'
    | 'tokensUsed'
    | 'costUsd'
    | 'requestIds'
    | 'toolRuns'
  >
): SubAgentNode {
  return {
    ...partial,
    iterationsUsed: 0,
    retriesUsed: 0,
    status: partial.dependsOnNodeIds.length > 0 ? 'waiting_for_deps' : 'pending',
    tokensUsed: 0,
    costUsd: 0,
    requestIds: [],
    toolRuns: [],
  };
}

function buildContractRun(
  contractId: string,
  runId: string,
  simEpochMs: number
): DelegationRun {
  const def =
    CLIENT_CONTRACTS.find((c) => c.id === contractId) ?? CLIENT_CONTRACTS[0];

  if (def.id === 'contract_saas_launch_audit') {
    const nodes: Record<string, SubAgentNode> = {
      root_lead: makeNode({
        id: 'root_lead',
        parentNodeId: null,
        runId,
        depth: 0,
        name: 'Audit Lead Orchestrator',
        role: 'research',
        taskCategory: 'research',
        objective: 'Coordinate technical & growth audit and spawn parallel specialists',
        modelOrAlias: 'alias:general-balanced',
        systemInstructions: 'Break down SaaS launch audit into parallel sub-agents.',
        allowedToolIds: ['project_manager', 'workflow_scheduler'],
        inputContext: `Client: ${def.clientName}`,
        dependsOnNodeIds: [],
        executionMode: 'sequential',
        tokenBudget: 8_000,
        costBudgetUsd: 0.5,
        timeoutSimMinutes: 60,
        maxIterations: 2,
        retryLimit: 1,
        durationSimMinutes: 20,
      }),
      sub_code: makeNode({
        id: 'sub_code',
        parentNodeId: 'root_lead',
        runId,
        depth: 1,
        name: 'Sub-agent 1: Code & Test Inspector',
        role: 'coding',
        taskCategory: 'coding',
        objective: 'Audit architecture, type safety, and unit tests',
        modelOrAlias: 'alias:coding-best',
        systemInstructions: 'Inspect code quality & security guards.',
        allowedToolIds: ['file_reader', 'code_execution_simulator'],
        inputContext: 'Repository modules & test coverage',
        dependsOnNodeIds: ['root_lead'],
        executionMode: 'parallel',
        tokenBudget: 12_000,
        costBudgetUsd: 0.8,
        timeoutSimMinutes: 60,
        maxIterations: 2,
        retryLimit: 1,
        durationSimMinutes: 35,
      }),
      sub_data: makeNode({
        id: 'sub_data',
        parentNodeId: 'root_lead',
        runId,
        depth: 1,
        name: 'Sub-agent 2: Funnel & Retention Analyst',
        role: 'research',
        taskCategory: 'research',
        objective: 'Analyze user activation funnel and churn risks',
        modelOrAlias: 'alias:research-long-context',
        systemInstructions: 'Quantify cohort retention bottlenecks.',
        allowedToolIds: ['data_analyzer', 'spreadsheet_analyzer'],
        inputContext: 'Product telemetry & churn logs',
        dependsOnNodeIds: ['root_lead'],
        executionMode: 'parallel',
        tokenBudget: 10_000,
        costBudgetUsd: 0.6,
        timeoutSimMinutes: 60,
        maxIterations: 2,
        retryLimit: 1,
        durationSimMinutes: 35,
      }),
      writer_audit: makeNode({
        id: 'writer_audit',
        parentNodeId: 'root_lead',
        runId,
        depth: 1,
        name: 'Writer Agent: Remediation Brief',
        role: 'writer',
        taskCategory: 'writing',
        objective: 'Compile audit findings into actionable client report',
        modelOrAlias: 'alias:general-balanced',
        systemInstructions: 'Write executive remediation roadmap.',
        allowedToolIds: ['document_generator'],
        inputContext: 'Synthesize upstream code and retention outputs',
        dependsOnNodeIds: ['sub_code', 'sub_data'],
        executionMode: 'sequential',
        tokenBudget: 10_000,
        costBudgetUsd: 0.6,
        timeoutSimMinutes: 60,
        maxIterations: 2,
        retryLimit: 1,
        durationSimMinutes: 30,
      }),
      reviewer_audit: makeNode({
        id: 'reviewer_audit',
        parentNodeId: null,
        runId,
        depth: 0,
        name: 'Reviewer Agent: Final QA Gate',
        role: 'reviewer',
        taskCategory: 'review',
        objective: 'Evaluate clarity, technical accuracy, and ROI metrics',
        modelOrAlias: 'alias:reasoning-deep',
        systemInstructions: 'Score deliverable quality strictly.',
        allowedToolIds: ['reporting_tool', 'ai_account_manager'],
        inputContext: 'Final executive report',
        dependsOnNodeIds: ['writer_audit'],
        executionMode: 'sequential',
        tokenBudget: 8_000,
        costBudgetUsd: 0.6,
        timeoutSimMinutes: 45,
        maxIterations: 1,
        retryLimit: 0,
        durationSimMinutes: 20,
      }),
    };

    return {
      id: runId,
      contractId: def.id,
      title: def.title,
      clientName: def.clientName,
      rewardMoney: def.rewardMoney,
      status: 'running',
      startedAtSimMs: simEpochMs,
      rootNodeId: 'root_lead',
      maxNestingDepth: def.maxNestingDepth,
      maxSubAgents: def.maxSubAgents,
      nodeOrder: ['root_lead', 'sub_code', 'sub_data', 'writer_audit', 'reviewer_audit'],
      nodes,
      qualityScore: 0,
      settledToEconomy: false,
    };
  }

  // Primary Scenario (Section 9): Research Agent -> 4 Parallel Sub-Agents -> Synthesis -> Marketing -> Writer -> Reviewer (+ Conditional Revision)
  const nodes: Record<string, SubAgentNode> = {
    research_parent: makeNode({
      id: 'research_parent',
      parentNodeId: null,
      runId,
      depth: 0,
      name: 'Research Agent (Parent Lead)',
      role: 'research',
      taskCategory: 'research',
      objective: 'Research the current AI market and delegate specialized pillars',
      modelOrAlias: 'alias:research-long-context',
      systemInstructions: 'Coordinate 4 specialist sub-agents and verify account coverage.',
      allowedToolIds: ['project_manager', 'workflow_scheduler'],
      inputContext: `Client brief: ${def.clientName}`,
      dependsOnNodeIds: [],
      executionMode: 'sequential',
      tokenBudget: 8_000,
      costBudgetUsd: 0.6,
      timeoutSimMinutes: 60,
      maxIterations: 2,
      retryLimit: 1,
      durationSimMinutes: 15,
    }),
    sub_providers: makeNode({
      id: 'sub_providers',
      parentNodeId: 'research_parent',
      runId,
      depth: 1,
      name: 'Sub-agent 1: AI Model Providers',
      role: 'research',
      taskCategory: 'research',
      objective: 'Research frontier & open-weight AI model developers (OpenAI, Anthropic, Google, DeepSeek, Qwen)',
      modelOrAlias: 'alias:research-long-context',
      systemInstructions: 'Compare context windows, coding vs reasoning vs cost tradeoffs.',
      allowedToolIds: ['web_research_simulator', 'knowledge_base'],
      inputContext: 'Global AI Model Ecosystem',
      dependsOnNodeIds: ['research_parent'],
      executionMode: 'parallel',
      tokenBudget: 12_000,
      costBudgetUsd: 0.8,
      timeoutSimMinutes: 60,
      maxIterations: 2,
      retryLimit: 1,
      durationSimMinutes: 30,
    }),
    sub_routers: makeNode({
      id: 'sub_routers',
      parentNodeId: 'research_parent',
      runId,
      depth: 1,
      name: 'Sub-agent 2: AI Routing Platforms',
      role: 'research',
      taskCategory: 'coding',
      objective: 'Research multi-account routers & failover architecture (9Router, LiteLLM, OpenRouter)',
      modelOrAlias: 'alias:coding-best',
      systemInstructions: 'Analyze fallback latency, quota pooling, and rate-limit mitigation.',
      allowedToolIds: ['web_research_simulator', 'model_router'],
      inputContext: 'AI Gateway & Multi-Account Routing',
      dependsOnNodeIds: ['research_parent'],
      executionMode: 'parallel',
      tokenBudget: 12_000,
      costBudgetUsd: 0.8,
      timeoutSimMinutes: 60,
      maxIterations: 2,
      retryLimit: 1,
      durationSimMinutes: 30,
    }),
    sub_pricing: makeNode({
      id: 'sub_pricing',
      parentNodeId: 'research_parent',
      runId,
      depth: 1,
      name: 'Sub-agent 3: Pricing & Subscriptions',
      role: 'operations',
      taskCategory: 'reasoning',
      objective: 'Research 5h session limits, weekly token caps, cached input discounts & subscription unit economics',
      modelOrAlias: 'alias:reasoning-deep',
      systemInstructions: 'Benchmark subscription ROI vs API per-million-token billing.',
      allowedToolIds: ['spreadsheet_analyzer', 'ai_account_manager'],
      inputContext: 'AI Subscription vs Usage Economics',
      dependsOnNodeIds: ['research_parent'],
      executionMode: 'parallel',
      tokenBudget: 12_000,
      costBudgetUsd: 0.8,
      timeoutSimMinutes: 60,
      maxIterations: 2,
      retryLimit: 1,
      durationSimMinutes: 30,
    }),
    sub_opportunities: makeNode({
      id: 'sub_opportunities',
      parentNodeId: 'research_parent',
      runId,
      depth: 1,
      name: 'Sub-agent 4: Market Opportunities',
      role: 'research',
      taskCategory: 'research',
      objective: 'Analyze high-margin B2B niches and competitor positioning gaps',
      modelOrAlias: 'alias:fast-cheap',
      systemInstructions: 'Identify Underserved B2B workflows for immediate GTM.',
      allowedToolIds: ['data_analyzer', 'memory_search'],
      inputContext: 'B2B AI Market Positioning',
      dependsOnNodeIds: ['research_parent'],
      executionMode: 'parallel',
      tokenBudget: 10_000,
      costBudgetUsd: 0.5,
      timeoutSimMinutes: 60,
      maxIterations: 2,
      retryLimit: 1,
      durationSimMinutes: 30,
    }),
    research_synthesis: makeNode({
      id: 'research_synthesis',
      parentNodeId: 'research_parent',
      runId,
      depth: 1,
      name: 'Research Synthesis & Competitor Report',
      role: 'research',
      taskCategory: 'reasoning',
      objective: 'Evaluate all 4 sub-agent outputs, resolve contradictions, and produce unified competitor report',
      modelOrAlias: 'alias:reasoning-deep',
      systemInstructions: 'Reconcile findings across sub-agents into one coherent intelligence report.',
      allowedToolIds: ['document_generator', 'memory_search'],
      inputContext: 'Aggregate 4 parallel sub-agent outputs',
      dependsOnNodeIds: ['sub_providers', 'sub_routers', 'sub_pricing', 'sub_opportunities'],
      executionMode: 'sequential',
      tokenBudget: 14_000,
      costBudgetUsd: 1.0,
      timeoutSimMinutes: 60,
      maxIterations: 2,
      retryLimit: 1,
      durationSimMinutes: 25,
    }),
    marketing_agent: makeNode({
      id: 'marketing_agent',
      parentNodeId: null,
      runId,
      depth: 0,
      name: 'Marketing Agent',
      role: 'marketing',
      taskCategory: 'marketing',
      objective: 'Design multi-channel GTM campaign plan from Competitor Report',
      modelOrAlias: 'alias:general-balanced',
      systemInstructions: 'Define target ICP, positioning hooks, CAC targets, and launch cadence.',
      allowedToolIds: ['data_analyzer', 'email_assistant'],
      inputContext: 'Unified Competitor Report',
      dependsOnNodeIds: ['research_synthesis'],
      executionMode: 'sequential',
      tokenBudget: 10_000,
      costBudgetUsd: 0.6,
      timeoutSimMinutes: 60,
      maxIterations: 2,
      retryLimit: 1,
      durationSimMinutes: 25,
    }),
    writer_agent: makeNode({
      id: 'writer_agent',
      parentNodeId: null,
      runId,
      depth: 0,
      name: 'Writer Agent',
      role: 'writer',
      taskCategory: 'writing',
      objective: 'Draft landing copy, launch narrative, and B2B outreach sequence',
      modelOrAlias: 'alias:general-balanced',
      systemInstructions: 'Deliver crisp conversion-ready copy aligned with campaign positioning.',
      allowedToolIds: ['document_generator', 'email_assistant'],
      inputContext: 'Campaign Plan',
      dependsOnNodeIds: ['marketing_agent'],
      executionMode: 'sequential',
      tokenBudget: 12_000,
      costBudgetUsd: 0.7,
      timeoutSimMinutes: 60,
      maxIterations: 2,
      retryLimit: 1,
      durationSimMinutes: 25,
    }),
    reviewer_agent: makeNode({
      id: 'reviewer_agent',
      parentNodeId: null,
      runId,
      depth: 0,
      name: 'Reviewer Agent',
      role: 'reviewer',
      taskCategory: 'review',
      objective: 'Evaluate overall campaign quality, factual grounding, and budget efficiency',
      modelOrAlias: 'alias:reasoning-deep',
      systemInstructions: 'Audit claims, compute ROI, and approve or trigger revision.',
      allowedToolIds: ['reporting_tool', 'ai_account_manager'],
      inputContext: 'Full Research + Marketing + Content Package',
      dependsOnNodeIds: ['writer_agent'],
      executionMode: 'sequential',
      tokenBudget: 10_000,
      costBudgetUsd: 0.7,
      timeoutSimMinutes: 45,
      maxIterations: 1,
      retryLimit: 0,
      durationSimMinutes: 20,
    }),
    conditional_revision: makeNode({
      id: 'conditional_revision',
      parentNodeId: 'reviewer_agent',
      runId,
      depth: 1,
      name: 'Sub-agent: Conditional Revision Polish',
      role: 'writer',
      taskCategory: 'writing',
      objective: 'Polish weak sections if Reviewer scores deliverable below 80',
      modelOrAlias: 'alias:fast-cheap',
      systemInstructions: 'Address specific reviewer critiques concisely.',
      allowedToolIds: ['document_generator'],
      inputContext: 'Reviewer feedback items',
      dependsOnNodeIds: ['reviewer_agent'],
      executionMode: 'conditional',
      condition: 'if_quality_below_80',
      tokenBudget: 8_000,
      costBudgetUsd: 0.4,
      timeoutSimMinutes: 30,
      maxIterations: 1,
      retryLimit: 0,
      durationSimMinutes: 15,
    }),
  };

  return {
    id: runId,
    contractId: def.id,
    title: def.title,
    clientName: def.clientName,
    rewardMoney: def.rewardMoney,
    status: 'running',
    startedAtSimMs: simEpochMs,
    rootNodeId: 'research_parent',
    maxNestingDepth: def.maxNestingDepth,
    maxSubAgents: def.maxSubAgents,
    nodeOrder: [
      'research_parent',
      'sub_providers',
      'sub_routers',
      'sub_pricing',
      'sub_opportunities',
      'research_synthesis',
      'marketing_agent',
      'writer_agent',
      'reviewer_agent',
      'conditional_revision',
    ],
    nodes,
    qualityScore: 0,
    settledToEconomy: false,
  };
}

/**
 * Safeguard-checked dynamic Sub-Agent spawner (enforces maxNestingDepth, maxSubAgents,
 * recursion loop guard, and duplicate objective prevention).
 */
export function spawnChildSubAgent(
  run: DelegationRun,
  parentNodeId: string,
  spec: {
    id?: string;
    name: string;
    role: DelegationRole;
    taskCategory: TaskCategory;
    objective: string;
    modelOrAlias: string;
    allowedToolIds: ToolId[];
    dependsOnNodeIds?: string[];
    executionMode?: NodeExecutionMode;
    condition?: NodeCondition;
    tokenBudget: number;
    costBudgetUsd: number;
    durationSimMinutes?: number;
    maxIterations?: number;
  }
): { ok: true; nextRun: DelegationRun; node: SubAgentNode } | { ok: false; reason: string } {
  const parent = run.nodes[parentNodeId];
  if (!parent) return { ok: false, reason: 'parent_not_found' };

  const nextDepth = parent.depth + 1;
  if (nextDepth > run.maxNestingDepth) {
    return { ok: false, reason: 'max_nesting_depth_exceeded' };
  }

  const totalNodes = Object.keys(run.nodes).length;

  // Prevent duplicate task under same parent & recursion loops BEFORE capacity check
  const normObj = spec.objective.trim().toLowerCase();
  const duplicate = Object.values(run.nodes).some(
    (n) =>
      n.parentNodeId === parentNodeId && n.objective.trim().toLowerCase() === normObj
  );
  if (duplicate) {
    return { ok: false, reason: 'duplicate_subagent_task' };
  }

  const nodeId = spec.id ?? `sub_${parentNodeId}_${totalNodes + 1}`;
  if (run.nodes[nodeId]) {
    return { ok: false, reason: 'recursion_cycle_detected' };
  }

  if (totalNodes >= run.maxSubAgents) {
    return { ok: false, reason: 'max_subagents_exceeded' };
  }

  const node = makeNode({
    id: nodeId,
    parentNodeId,
    runId: run.id,
    depth: nextDepth,
    name: spec.name,
    role: spec.role,
    taskCategory: spec.taskCategory,
    objective: spec.objective,
    modelOrAlias: spec.modelOrAlias,
    systemInstructions: `Child objective assigned by ${parent.name}: ${spec.objective}`,
    allowedToolIds: spec.allowedToolIds,
    inputContext: parent.outputSummary ?? parent.inputContext,
    dependsOnNodeIds: spec.dependsOnNodeIds ?? [parentNodeId],
    executionMode: spec.executionMode ?? 'parallel',
    condition: spec.condition,
    tokenBudget: Math.min(spec.tokenBudget, parent.tokenBudget * 2),
    costBudgetUsd: Math.min(spec.costBudgetUsd, Math.max(0.2, parent.costBudgetUsd * 2)),
    timeoutSimMinutes: 60,
    maxIterations: spec.maxIterations ?? 2,
    retryLimit: 1,
    durationSimMinutes: spec.durationSimMinutes ?? 25,
  });

  return {
    ok: true,
    node,
    nextRun: {
      ...run,
      nodeOrder: [...run.nodeOrder, nodeId],
      nodes: {
        ...run.nodes,
        [nodeId]: node,
      },
    },
  };
}

/**
 * Schedules any nodes whose dependencies have completed (and whose conditional guard passes)
 * onto `GameClock` (`lane: 'agent'`). Supports true parallel execution.
 */
export function scheduleReadyDelegationNodes(
  run: DelegationRun,
  clock: GameClockState
): { nextRun: DelegationRun; nextClock: GameClockState; scheduledCount: number } {
  let nextClock = clock;
  const nextNodes: Record<string, SubAgentNode> = { ...run.nodes };
  let scheduledCount = 0;

  for (const nodeId of run.nodeOrder) {
    const node = nextNodes[nodeId];
    if (!node) continue;
    if (node.status !== 'pending' && node.status !== 'waiting_for_deps') continue;

    const deps = node.dependsOnNodeIds.map((dId) => nextNodes[dId]);
    if (
      deps.some(
        (d) =>
          d &&
          (d.status === 'failed' ||
            d.status === 'budget_exceeded' ||
            (d.status === 'skipped' && d.error === 'upstream_dependency_failed'))
      )
    ) {
      nextNodes[nodeId] = {
        ...node,
        status: 'skipped',
        error: 'upstream_dependency_failed',
        outputSummary: 'Skipped because an upstream dependency failed.',
      };
      continue;
    }

    if (deps.some((d) => !d || (d.status !== 'completed' && d.status !== 'skipped'))) {
      continue;
    }

    // Evaluate conditional gate
    if (node.executionMode === 'conditional' && node.condition === 'if_quality_below_80') {
      const reviewerQuality = deps[0]?.qualityScore ?? 85;
      if (reviewerQuality >= 80) {
        nextNodes[nodeId] = {
          ...node,
          status: 'skipped',
          outputSummary: `Skipped conditional revision: quality score ${reviewerQuality} >= 80.`,
        };
        continue;
      }
    }

    // Gather upstream context from dependencies cleanly
    const depSummaries = deps
      .filter((d) => d && d.status === 'completed' && d.outputSummary)
      .map((d) => `[${d.name}]: ${d.outputSummary}`)
      .join(' | ');

    const sched = scheduleActivity(nextClock, {
      id: `act_${run.id}_${node.id}`,
      type: node.depth > 0 ? 'subagent_task' : 'agent_task',
      lane: 'agent',
      title: node.name,
      durationSimMinutes: node.durationSimMinutes,
      payload: {
        runId: run.id,
        nodeId: node.id,
        summary: node.objective,
      },
    });

    if (sched.ok) {
      nextClock = sched.clock;
      nextNodes[nodeId] = {
        ...node,
        status: 'running',
        inputContext: depSummaries || node.inputContext,
        scheduledActivityId: sched.activity.id,
      };
      scheduledCount += 1;
    }
  }

  return {
    nextRun: {
      ...run,
      nodes: nextNodes,
    },
    nextClock,
    scheduledCount,
  };
}

export function startDelegationContract(params: {
  factory: AgentFactoryState;
  clock: GameClockState;
  contractId: string;
}): {
  nextFactory: AgentFactoryState;
  nextClock: GameClockState;
  run: DelegationRun;
} {
  const runId = `run_${params.factory.nextRunSeq}_${params.clock.simEpochMs}`;
  const built = buildContractRun(params.contractId, runId, params.clock.simEpochMs);
  const scheduled = scheduleReadyDelegationNodes(built, params.clock);

  return {
    run: scheduled.nextRun,
    nextClock: scheduled.nextClock,
    nextFactory: {
      runs: [scheduled.nextRun, ...params.factory.runs].slice(0, 15),
      activeRunId: scheduled.nextRun.id,
      nextRunSeq: params.factory.nextRunSeq + 1,
    },
  };
}

/**
 * Executes a completed `ScheduledActivity` belonging to a `SubAgentNode`:
 * routes its LLM request across accounts, enforces node token/cost/iteration limits,
 * runs assigned tools, marks output, and launches downstream ready nodes!
 */
export function processCompletedDelegationActivity(params: {
  factory: AgentFactoryState;
  clock: GameClockState;
  aiCore: AiCoreState;
  activity: ScheduledActivity;
  realNowMs: number;
}): {
  handled: boolean;
  nextFactory: AgentFactoryState;
  nextClock: GameClockState;
  nextAiCore: AiCoreState;
  completedRunReward?: { runId: string; title: string; rewardMoney: number; netProfit: number };
} {
  const runId = String(params.activity.payload.runId ?? '');
  const nodeId = String(params.activity.payload.nodeId ?? '');
  const runIdx = params.factory.runs.findIndex((r) => r.id === runId);
  if (runIdx === -1) {
    return {
      handled: false,
      nextFactory: params.factory,
      nextClock: params.clock,
      nextAiCore: params.aiCore,
    };
  }

  const run = params.factory.runs[runIdx];
  const node = run.nodes[nodeId];
  if (!node || node.status === 'completed') {
    return {
      handled: true,
      nextFactory: params.factory,
      nextClock: params.clock,
      nextAiCore: params.aiCore,
    };
  }

  let nextAiCore = params.aiCore;
  const desiredOutputTokens = Math.min(2_200, Math.max(500, Math.floor(node.tokenBudget * 0.4)));
  const reqId = `req_${run.id}_${node.id}_${params.activity.completesAtSimMs}`;

  const routeRes = selectAndExecuteRoute(
    nextAiCore,
    {
      requestId: reqId,
      modelOrAlias: node.modelOrAlias,
      preferredAccountId: node.preferredAccountId,
      taskCategory: node.taskCategory,
      requestType: node.depth > 0 ? 'subagent_delegation' : 'agent_orchestration',
      projectId: run.id,
      agentId: node.id,
      payload: {
        systemInstructions: node.systemInstructions,
        userPrompt: `Objective: ${node.objective}. Input Context: ${node.inputContext}`,
      },
      desiredOutputTokens,
      cachedFraction: 0.25,
      toolCallCount: node.allowedToolIds.length,
    },
    params.realNowMs
  );
  nextAiCore = routeRes.core;

  const modelSpec = routeRes.decision.selectedModelId
    ? nextAiCore.models[routeRes.decision.selectedModelId]
    : undefined;

  const toolLogs: ToolExecutionLog[] = [];
  let toolCostUsd = 0;
  for (const toolId of node.allowedToolIds) {
    const tLog = executeRegisteredTool({
      toolId,
      inputContext: `${node.objective} (${node.inputContext.slice(0, 80)})`,
      aiCore: nextAiCore,
      modelSpec,
      allowedToolIds: node.allowedToolIds,
      simEpochMs: params.clock.simEpochMs,
      realNowMs: params.realNowMs,
    });
    toolLogs.push(tLog);
    toolCostUsd += tLog.costUsd;
  }

  const reqTokens = routeRes.record?.usage.totalTokens ?? 0;
  const reqCostUsd = (routeRes.record?.cost ?? 0) + toolCostUsd;
  const withinBudget =
    reqTokens <= node.tokenBudget && reqCostUsd <= node.costBudgetUsd;

  const baseCapability = modelSpec?.capabilities?.reasoning ?? 78;
  const qualityScore = Math.min(
    98,
    Math.max(68, Math.round(baseCapability * 0.92 + (routeRes.accepted ? 6 : -12)))
  );

  const updatedNode: SubAgentNode = {
    ...node,
    iterationsUsed: node.iterationsUsed + 1,
    selectedAccountId: routeRes.decision.selectedAccountId,
    selectedModelId: routeRes.decision.selectedModelId,
    tokensUsed: reqTokens,
    costUsd: Math.round(reqCostUsd * 1_000_000) / 1_000_000,
    requestIds: routeRes.accepted && routeRes.record ? [routeRes.record.requestId] : [],
    toolRuns: toolLogs,
    qualityScore,
    status: !routeRes.accepted
      ? 'failed'
      : !withinBudget
      ? 'budget_exceeded'
      : 'completed',
    error: !routeRes.accepted
      ? routeRes.rejectionReason ?? 'routing_failed'
      : !withinBudget
      ? 'node_budget_exceeded'
      : undefined,
    outputSummary: routeRes.accepted
      ? `${node.name} finished via ${routeRes.decision.selectedAccountName ?? getAccountDisplayName(routeRes.decision.selectedAccountId)}/${getModelDisplayName(routeRes.decision.selectedModelId)} (${reqTokens} tok). Tools: ${toolLogs.map((t) => t.toolId).join(', ')}.`
      : `Failed (${routeRes.rejectionReason}): fallback exhausted.`,
  };

  let nextRun: DelegationRun = {
    ...run,
    nodes: {
      ...run.nodes,
      [node.id]: updatedNode,
    },
  };

  // Schedule downstream unblocked nodes
  const scheduled = scheduleReadyDelegationNodes(nextRun, params.clock);
  nextRun = scheduled.nextRun;
  const nextClock = scheduled.nextClock;

  // Check if entire DAG run has finished
  const allNodes = Object.values(nextRun.nodes);
  const anyPendingOrRunning = allNodes.some(
    (n) =>
      n.status === 'pending' ||
      n.status === 'waiting_for_deps' ||
      n.status === 'running'
  );
  const anyFailed = allNodes.some(
    (n) => n.status === 'failed' || n.status === 'budget_exceeded'
  );

  let completedRunReward:
    | { runId: string; title: string; rewardMoney: number; netProfit: number }
    | undefined;

  if (!anyPendingOrRunning) {
    const metrics = getDelegationRunMetrics(nextRun, nextAiCore);
    const completedNodes = allNodes.filter((n) => n.status === 'completed');
    const avgQuality =
      completedNodes.length > 0
        ? Math.round(
            completedNodes.reduce((s, n) => s + (n.qualityScore ?? 80), 0) /
              completedNodes.length
          )
        : 0;

    const qualityMult = avgQuality >= 88 ? 1.12 : avgQuality >= 78 ? 1.0 : 0.85;
    const payout = anyFailed
      ? Math.round(nextRun.rewardMoney * 0.25)
      : Math.round(nextRun.rewardMoney * qualityMult);
    const netProfit = Math.round((payout - metrics.totalCostUsd * 10) * 100) / 100;

    nextRun = {
      ...nextRun,
      status: anyFailed ? 'failed' : 'completed',
      completedAtSimMs: params.clock.simEpochMs,
      qualityScore: avgQuality,
      finalReportSummary: `${nextRun.title}: ${completedNodes.length}/${allNodes.length} nodes completed, ${metrics.totalTokens.toLocaleString()} tokens, ${metrics.accountsUsed.length} account(s), quality ${avgQuality}/100.`,
      settledToEconomy: true,
    };

    completedRunReward = {
      runId: nextRun.id,
      title: nextRun.title,
      rewardMoney: payout,
      netProfit,
    };
  }

  const nextRuns = params.factory.runs.map((r, idx) => (idx === runIdx ? nextRun : r));

  return {
    handled: true,
    nextFactory: {
      ...params.factory,
      runs: nextRuns,
    },
    nextClock,
    nextAiCore,
    completedRunReward,
  };
}

/**
 * Aggregates usage across root + child Sub-Agents strictly by deduplicated `requestIds`
 * from immutable `UsageRecord[]` ledger entries (ZERO double-counting!).
 */
export function getDelegationRunMetrics(
  run: DelegationRun,
  aiCore: AiCoreState
): {
  totalTokens: number;
  totalCostUsd: number;
  accountsUsed: string[];
  modelsUsed: string[];
  quotaPoolsCharged: string[];
  perNodeBreakdown: Array<{ nodeId: string; name: string; depth: number; tokens: number; costUsd: number }>;
} {
  const seenReqIds = new Set<string>();
  const accountsSet = new Set<string>();
  const modelsSet = new Set<string>();
  const poolsSet = new Set<string>();
  const ledgerById = new Map(aiCore.ledger.map((r) => [r.requestId, r]));

  let totalTokens = 0;
  let totalCostUsd = 0;
  const perNodeBreakdown: Array<{
    nodeId: string;
    name: string;
    depth: number;
    tokens: number;
    costUsd: number;
  }> = [];

  for (const nodeId of run.nodeOrder) {
    const node = run.nodes[nodeId];
    if (!node) continue;

    let nodeTokens = 0;
    let nodeCost = 0;

    for (const reqId of node.requestIds) {
      if (seenReqIds.has(reqId)) continue;
      seenReqIds.add(reqId);
      const rec = ledgerById.get(reqId);
      if (rec && rec.status === 'completed') {
        nodeTokens += rec.usage.totalTokens;
        nodeCost += rec.cost ?? 0;
        accountsSet.add(rec.accountId);
        modelsSet.add(rec.modelId);
        for (const pId of rec.quotaPoolIdsCharged) {
          poolsSet.add(pId);
        }
      }
    }

    // Add direct flat tool fees for that node
    const flatToolsCost = node.toolRuns.reduce((s, t) => s + t.costUsd, 0);
    nodeCost += flatToolsCost;

    totalTokens += nodeTokens;
    totalCostUsd += nodeCost;
    perNodeBreakdown.push({
      nodeId: node.id,
      name: node.name,
      depth: node.depth,
      tokens: nodeTokens,
      costUsd: Math.round(nodeCost * 1_000_000) / 1_000_000,
    });
  }

  return {
    totalTokens,
    totalCostUsd: Math.round(totalCostUsd * 1_000_000) / 1_000_000,
    accountsUsed: Array.from(accountsSet),
    modelsUsed: Array.from(modelsSet),
    quotaPoolsCharged: Array.from(poolsSet),
    perNodeBreakdown,
  };
}
