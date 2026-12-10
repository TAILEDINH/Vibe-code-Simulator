import { getActiveOwnedAccounts, getAggregateQuotaSummary, scoreModelForTask } from '../ai';
import type { AiCoreState, CoreModelSpec } from '../ai/types';

export type ToolId =
  | 'ai_account_manager'
  | 'model_router'
  | 'file_reader'
  | 'document_generator'
  | 'spreadsheet_analyzer'
  | 'web_research_simulator'
  | 'data_analyzer'
  | 'code_execution_simulator'
  | 'project_manager'
  | 'knowledge_base'
  | 'memory_search'
  | 'image_analysis'
  | 'email_assistant'
  | 'workflow_scheduler'
  | 'reporting_tool';

export interface ToolDefinition {
  id: ToolId;
  name: string;
  description: string;
  inputSchemaSummary: string;
  outputSchemaSummary: string;
  requiredPermission: 'read' | 'write' | 'execute' | 'network' | 'admin';
  flatCostUsd: number;
  durationSimMinutes: number;
  available: boolean;
  requiresVision?: boolean;
}

export interface ToolExecutionLog {
  toolId: ToolId;
  executedAtSimMs: number;
  ok: boolean;
  costUsd: number;
  durationSimMinutes: number;
  outputSummary: string;
  structuredData: Record<string, unknown>;
  error?: string;
}

export const TOOL_REGISTRY: Record<ToolId, ToolDefinition> = {
  ai_account_manager: {
    id: 'ai_account_manager',
    name: 'AI Account Manager Tool',
    description: 'Inspects active AI accounts, slot usage, and deduplicated 5h/weekly quota pools.',
    inputSchemaSummary: '{ scope: "all" | "active" }',
    outputSchemaSummary: '{ activeAccountCount, uniqueWeeklyRemaining, uniqueSessionRemaining }',
    requiredPermission: 'admin',
    flatCostUsd: 0,
    durationSimMinutes: 2,
    available: true,
  },
  model_router: {
    id: 'model_router',
    name: 'Model Router Inspector Tool',
    description: 'Selects best model/account strategy recommendations from live router state.',
    inputSchemaSummary: '{ taskCategory, modelOrAlias }',
    outputSchemaSummary: '{ strategy, recommendedModelId, eligibleAccounts }',
    requiredPermission: 'read',
    flatCostUsd: 0,
    durationSimMinutes: 2,
    available: true,
  },
  file_reader: {
    id: 'file_reader',
    name: 'File Reader',
    description: 'Reads project specs, source files, and markdown briefs into structured context.',
    inputSchemaSummary: '{ path, maxLines }',
    outputSchemaSummary: '{ excerpt, lineCount, checksum }',
    requiredPermission: 'read',
    flatCostUsd: 0,
    durationSimMinutes: 3,
    available: true,
  },
  document_generator: {
    id: 'document_generator',
    name: 'Document Generator',
    description: 'Compiles synthesized Markdown/PDF client deliverables and campaign plans.',
    inputSchemaSummary: '{ title, sections[] }',
    outputSchemaSummary: '{ docId, wordCount, qualityBonus }',
    requiredPermission: 'write',
    flatCostUsd: 0.002,
    durationSimMinutes: 8,
    available: true,
  },
  spreadsheet_analyzer: {
    id: 'spreadsheet_analyzer',
    name: 'Spreadsheet Analyzer',
    description: 'Parses pricing sheets, subscription tiers, unit economics, and CAC tables.',
    inputSchemaSummary: '{ sheetName, metrics[] }',
    outputSchemaSummary: '{ marginPct, unitEconomicsScore, summary }',
    requiredPermission: 'read',
    flatCostUsd: 0.001,
    durationSimMinutes: 6,
    available: true,
  },
  web_research_simulator: {
    id: 'web_research_simulator',
    name: 'Web Research Simulator',
    description: 'Simulates structured search across provider docs, pricing pages, and market trends.',
    inputSchemaSummary: '{ query, focusDomain }',
    outputSchemaSummary: '{ citationsCount, keyFindings[] }',
    requiredPermission: 'network',
    flatCostUsd: 0.003,
    durationSimMinutes: 10,
    available: true,
  },
  data_analyzer: {
    id: 'data_analyzer',
    name: 'Data Analyzer',
    description: 'Aggregates quantitative segments, funnel conversion, and opportunity sizing.',
    inputSchemaSummary: '{ datasetId, dimensions[] }',
    outputSchemaSummary: '{ insightsCount, confidenceScore }',
    requiredPermission: 'read',
    flatCostUsd: 0.002,
    durationSimMinutes: 7,
    available: true,
  },
  code_execution_simulator: {
    id: 'code_execution_simulator',
    name: 'Code Execution Simulator',
    description: 'Runs sandboxed build, typecheck, and regression test verification.',
    inputSchemaSummary: '{ suite, commands[] }',
    outputSchemaSummary: '{ exitCode, testsPassed, coveragePct }',
    requiredPermission: 'execute',
    flatCostUsd: 0.002,
    durationSimMinutes: 8,
    available: true,
  },
  project_manager: {
    id: 'project_manager',
    name: 'Project Manager Tool',
    description: 'Coordinates milestones, dependency readiness, and deliverable handoffs.',
    inputSchemaSummary: '{ projectId, action }',
    outputSchemaSummary: '{ readinessScore, blockersCount }',
    requiredPermission: 'write',
    flatCostUsd: 0,
    durationSimMinutes: 4,
    available: true,
  },
  knowledge_base: {
    id: 'knowledge_base',
    name: 'Studio Knowledge Base',
    description: 'Queries curated studio playbooks, benchmark notes, and prompt patterns.',
    inputSchemaSummary: '{ topic }',
    outputSchemaSummary: '{ matchedNotes, relevanceScore }',
    requiredPermission: 'read',
    flatCostUsd: 0,
    durationSimMinutes: 4,
    available: true,
  },
  memory_search: {
    id: 'memory_search',
    name: 'Agent Memory Search',
    description: 'Retrieves historical outcomes, user preferences, and past client feedback.',
    inputSchemaSummary: '{ query, topK }',
    outputSchemaSummary: '{ memoriesFound, contextBoost }',
    requiredPermission: 'read',
    flatCostUsd: 0,
    durationSimMinutes: 3,
    available: true,
  },
  image_analysis: {
    id: 'image_analysis',
    name: 'Vision & UI Image Analysis',
    description: 'Inspects screenshots, mockups, and visual hierarchy (requires vision model).',
    inputSchemaSummary: '{ assetRef, rubric }',
    outputSchemaSummary: '{ uxScore, visualIssues[] }',
    requiredPermission: 'read',
    flatCostUsd: 0.004,
    durationSimMinutes: 6,
    available: true,
    requiresVision: true,
  },
  email_assistant: {
    id: 'email_assistant',
    name: 'Client Email Assistant',
    description: 'Drafts crisp executive summaries and client campaign launch outreach.',
    inputSchemaSummary: '{ recipient, objective }',
    outputSchemaSummary: '{ subject, clarityScore }',
    requiredPermission: 'write',
    flatCostUsd: 0.001,
    durationSimMinutes: 4,
    available: true,
  },
  workflow_scheduler: {
    id: 'workflow_scheduler',
    name: 'Workflow Scheduler',
    description: 'Queues parallel & dependent sub-agent stages cleanly onto GameClock.',
    inputSchemaSummary: '{ workflowId, readyNodeCount }',
    outputSchemaSummary: '{ scheduledCount }',
    requiredPermission: 'execute',
    flatCostUsd: 0,
    durationSimMinutes: 2,
    available: true,
  },
  reporting_tool: {
    id: 'reporting_tool',
    name: 'Executive Reporting Tool',
    description: 'Audits final quality, ROI, token efficiency, and compiles profit summary.',
    inputSchemaSummary: '{ runId, auditTarget }',
    outputSchemaSummary: '{ finalScore, approved }',
    requiredPermission: 'read',
    flatCostUsd: 0.001,
    durationSimMinutes: 5,
    available: true,
  },
};

export const TOOL_LIST: ToolDefinition[] = Object.values(TOOL_REGISTRY);

export function executeRegisteredTool(params: {
  toolId: ToolId;
  inputContext: string;
  aiCore: AiCoreState;
  modelSpec?: CoreModelSpec;
  allowedToolIds?: ToolId[];
  simEpochMs: number;
  realNowMs?: number;
}): ToolExecutionLog {
  const def = TOOL_REGISTRY[params.toolId];
  const now = params.realNowMs ?? Date.now();

  if (!def || !def.available) {
    return {
      toolId: params.toolId,
      executedAtSimMs: params.simEpochMs,
      ok: false,
      costUsd: 0,
      durationSimMinutes: 0,
      outputSummary: `Tool ${params.toolId} unavailable.`,
      structuredData: {},
      error: 'tool_unavailable',
    };
  }

  if (params.allowedToolIds && !params.allowedToolIds.includes(params.toolId)) {
    return {
      toolId: params.toolId,
      executedAtSimMs: params.simEpochMs,
      ok: false,
      costUsd: 0,
      durationSimMinutes: 0,
      outputSummary: `Permission denied for tool ${params.toolId}.`,
      structuredData: {},
      error: 'permission_denied',
    };
  }

  if (def.requiresVision && params.modelSpec && !params.modelSpec.capabilities?.vision) {
    return {
      toolId: params.toolId,
      executedAtSimMs: params.simEpochMs,
      ok: false,
      costUsd: 0,
      durationSimMinutes: 0,
      outputSummary: `Model ${params.modelSpec.officialName} lacks vision capability for image_analysis.`,
      structuredData: {},
      error: 'missing_vision_capability',
    };
  }

  // Live system integrations for ai_account_manager & model_router
  if (params.toolId === 'ai_account_manager') {
    const agg = getAggregateQuotaSummary(params.aiCore, now);
    const owned = getActiveOwnedAccounts(params.aiCore);
    return {
      toolId: def.id,
      executedAtSimMs: params.simEpochMs,
      ok: true,
      costUsd: def.flatCostUsd,
      durationSimMinutes: def.durationSimMinutes,
      outputSummary: `Accounts=${owned.length}, Active=${agg.activeAccountCount}, Weekly Rem=${agg.weekly.remainingTokens.toLocaleString()}/${agg.weekly.limitTokens.toLocaleString()}`,
      structuredData: {
        ownedAccounts: owned.length,
        activeAccounts: agg.activeAccountCount,
        uniqueWeeklyPools: agg.weekly.uniquePoolCount,
        weeklyRemainingTokens: agg.weekly.remainingTokens,
        sessionRemainingTokens: agg.session.remainingTokens,
      },
    };
  }

  if (params.toolId === 'model_router') {
    const strategy = params.aiCore.router?.strategy ?? 'quota_aware';
    const topCoding = Object.values(params.aiCore.models)
      .filter((m) => m.available)
      .sort((a, b) => scoreModelForTask(b, 'coding') - scoreModelForTask(a, 'coding'))[0];
    return {
      toolId: def.id,
      executedAtSimMs: params.simEpochMs,
      ok: true,
      costUsd: def.flatCostUsd,
      durationSimMinutes: def.durationSimMinutes,
      outputSummary: `Router strategy="${strategy}", Top model=${topCoding?.officialName ?? 'GPT-5 mini'}`,
      structuredData: {
        strategy,
        recommendedModelId: topCoding?.id ?? 'openai/gpt-5-mini',
        recentDecisions: params.aiCore.router?.history.length ?? 0,
      },
    };
  }

  const qualityBoost = params.modelSpec?.capabilities?.research ?? 78;
  return {
    toolId: def.id,
    executedAtSimMs: params.simEpochMs,
    ok: true,
    costUsd: def.flatCostUsd,
    durationSimMinutes: def.durationSimMinutes,
    outputSummary: `${def.name} completed (${params.inputContext.slice(0, 60)}) — score ${qualityBoost}`,
    structuredData: {
      tool: def.id,
      qualityScore: qualityBoost,
      contextLength: params.inputContext.length,
    },
  };
}
