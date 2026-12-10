import { BALANCE, ProjectComplexityTier } from '../../config/balance';
import { PromptPayload, UsageRecord } from '../ai/types';
import { estimatePromptInputTokens } from '../ai/tokenEstimator';
import { SkillId, SkillState } from '../../types/game';
import { StudioIdeaCategory } from './ideaCatalog';

export type DefectCategory =
  | 'functional'
  | 'visual'
  | 'responsive'
  | 'data'
  | 'logic'
  | 'performance'
  | 'accessibility'
  | 'integration'
  | 'security';

export interface ProjectDefect {
  id: string;
  category: DefectCategory;
  severity: 'minor' | 'major' | 'critical';
  title: string;
  stageFound: string;
  resolved: boolean;
  attempts: number;
  introducedByFix?: boolean;
}

export interface ProjectContextState {
  specTokens: number;
  designBriefTokens: number;
  architectureTokens: number;
  databaseSchemaTokens?: number;
  codebaseTokens: number;
  reviewNotesTokens: number;
  historyTokens: number;
  /** Multiplier (>1.0 when beginner/unfocused context bloats requests; <=1.0 when focused). */
  contextBloatFactor: number;
  technicalDebt: number;
  accumulatedArtifacts: string[];
}

export interface ProjectUsageBreakdown {
  totalTokens: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCachedTokens: number;
  totalReasoningTokens: number;
  totalToolTokens: number;
  totalCostUsd: number;
  actualApiCostUsd: number;
  referenceApiCostUsd: number;
  revisionTokens: number;
  bugFixTokens: number;
  wastedInefficiencyTokens: number;
  requestCount: number;
  byStage: Record<string, { tokens: number; costUsd: number; requests: number }>;
  byAgent: Record<string, { tokens: number; costUsd: number; requests: number }>;
  byProvider: Record<string, { tokens: number; costUsd: number; requests: number }>;
  byModel: Record<string, { tokens: number; costUsd: number; requests: number }>;
}

export interface PreflightTokenRange {
  complexityTier: ProjectComplexityTier;
  optimisticTokens: number;
  expectedTokens: number;
  highReworkTokens: number;
  estimatedSubRequests: number;
  riskFactors: string[];
}

export interface AcademyEfficiencyInput {
  promptEfficiencyBonus?: number; // 0..0.35
  contextEfficiencyBonus?: number; // 0..0.35
  uiQualityBonus?: number; // 0..18
  designReworkReduction?: number; // 0..0.35
  debuggingEfficiencyBonus?: number; // 0..0.4
  testingDetectionBonus?: number; // 0..0.4
  orchestrationBonus?: number; // 0..0.3
  scopeClarityBonus?: number; // 0..0.35
  planningReworkReduction?: number; // 0..0.3
  pricingAccuracyBonus?: number; // 0..0.28
  marketingEfficiencyBonus?: number; // 0..0.3
}

export function resolveComplexityTier(
  scope: 'mvp' | 'standard' | 'ambitious',
  category?: StudioIdeaCategory | string,
  explicitTier?: ProjectComplexityTier
): ProjectComplexityTier {
  if (explicitTier && BALANCE.projectComplexity[explicitTier]) {
    return explicitTier;
  }
  if (scope === 'mvp') {
    return 'prototype';
  }
  if (scope === 'standard') {
    if (
      category === 'website' ||
      category === 'marketing_campaign' ||
      category === 'content_system' ||
      category === 'digital_product'
    ) {
      return 'website';
    }
    return 'web_app';
  }
  // ambitious
  if (
    category === 'website' ||
    category === 'marketing_campaign' ||
    category === 'content_system'
  ) {
    return 'web_app';
  }
  if (
    category === 'automation_tool' ||
    category === 'data_analysis' ||
    category === 'research_product'
  ) {
    return 'medium_fullstack';
  }
  return 'complex_fullstack';
}

export function createInitialProjectContextState(
  scope: 'mvp' | 'standard' | 'ambitious',
  skills?: Record<SkillId, SkillState>,
  academy?: AcademyEfficiencyInput,
  complexityTier?: ProjectComplexityTier
): ProjectContextState {
  const tier = complexityTier ?? resolveComplexityTier(scope);
  const cfg = BALANCE.projectComplexity[tier];
  const aiSkill = skills?.ai?.level ?? 1;
  const ctxBonus =
    (academy?.contextEfficiencyBonus ?? 0) +
    (academy?.scopeClarityBonus ?? 0) * 0.25 +
    (academy?.designReworkReduction ?? 0) * 0.2;
  // Unskilled developers include rambling context & duplicate files (~1.42x),
  // whereas trained engineers keep context sharp (~0.80x).
  const rawBloat = Math.max(0.75, 1.44 - Math.min(0.42, aiSkill * 0.011) - ctxBonus);
  const scale = cfg.contextScale;

  return {
    specTokens: Math.round(6_500 * scale),
    designBriefTokens: 0,
    architectureTokens: 0,
    databaseSchemaTokens: 0,
    codebaseTokens: 0,
    reviewNotesTokens: 0,
    historyTokens: Math.round(3_200 * scale),
    contextBloatFactor: Math.round(rawBloat * 100) / 100,
    technicalDebt: 0,
    accumulatedArtifacts: [],
  };
}

function makeFillerContextBlock(title: string, approxTokens: number, seedText: string): string {
  const safeTok = Math.max(20, Math.round(approxTokens));
  const targetChars = Math.max(70, Math.round(safeTok * 3.5));
  const unit = `[${title}] ${seedText} :: contracts, invariants, schemas, components. `;
  const repeats = Math.max(1, Math.ceil(targetChars / unit.length));
  return unit.repeat(repeats).slice(0, targetChars);
}

/**
 * Builds a multi-layer context-aware AI request bounded safely inside the model's context
 * and output limits so realistic models execute large codebases cleanly across waves.
 */
export function buildContextAwareProjectRequest(params: {
  projectTitle: string;
  vision: string;
  visualDirection: string;
  coreFeatures: string[];
  scope: 'mvp' | 'standard' | 'ambitious';
  complexityTier?: ProjectComplexityTier;
  stage: string;
  taskName: string;
  agentRole: string;
  contextState: ProjectContextState;
  defects?: ProjectDefect[];
  skillContextBloatFactor?: number;
  forceFocusedContext?: boolean;
  includeExcessContextOverride?: number;
  modelLimits?: {
    maxContextTokens?: number;
    maxOutputTokens?: number;
    tpmLimit?: number;
  };
  sessionAllowanceTokens?: number;
}): {
  payload: PromptPayload;
  desiredOutputTokens: number;
  cachedFraction: number;
  reasoningTokens: number;
  toolCallCount: number;
  toolUsageTokensMetadata: number;
  estimatedInputTokens: number;
  wasContextBloated: boolean;
  inefficiencyTokens: number;
} {
  const tier =
    params.complexityTier ?? resolveComplexityTier(params.scope);
  const tierScale = BALANCE.projectComplexity[tier].contextScale;

  const bloat = params.forceFocusedContext
    ? 0.84
    : params.includeExcessContextOverride
    ? params.includeExcessContextOverride
    : params.skillContextBloatFactor ?? params.contextState.contextBloatFactor;

  const maxModelCtx = params.modelLimits?.maxContextTokens ?? 128_000;
  const maxModelOut = params.modelLimits?.maxOutputTokens ?? 16_384;
  // Bound single request strictly by model context window & TPM ceiling — NEVER by an arbitrary
  // session quota percentage that forces an artificial 25% / ~38k stopping threshold.
  const tierPerRequestCap: Record<ProjectComplexityTier, number> = {
    prototype: 22_000,
    website: 46_000,
    web_app: 78_000,
    medium_fullstack: 88_000,
    complex_fullstack: 105_000,
  };
  let safeRequestCeiling = Math.min(maxModelCtx, tierPerRequestCap[tier]);
  if (params.modelLimits?.tpmLimit && params.modelLimits.tpmLimit >= 40_000) {
    safeRequestCeiling = Math.min(
      safeRequestCeiling,
      Math.floor(params.modelLimits.tpmLimit * 0.72)
    );
  }

  const baseOutputRatio: Record<string, number> = {
    planning: 3_600,
    research: 4_200,
    design: 5_200,
    architecture: 4_800,
    implementation: 7_200,
    code_review: 4_400,
    qa: 4_600,
    revising: 6_200,
    performance: 4_400,
    security: 4_200,
    packaging: 3_400,
    final_review: 2_800,
  };
  const rawDesiredOutput = Math.round(
    (baseOutputRatio[params.stage] ?? 4_200) * Math.min(2.6, 0.72 + tierScale * 0.25)
  );
  const desiredOutputTokens = Math.max(
    1_000,
    Math.min(Math.floor(maxModelOut * 0.88), Math.floor(safeRequestCeiling * 0.35), rawDesiredOutput)
  );

  // Input budget stays cleanly under both model context window and task slice ceiling
  const maxAllowedInput = Math.max(
    4_000,
    Math.min(
      Math.floor(maxModelCtx * 0.82),
      safeRequestCeiling - desiredOutputTokens - 1_200
    )
  );

  const rawSpec = Math.round(params.contextState.specTokens * bloat);
  const rawDesign = Math.round(params.contextState.designBriefTokens * bloat);
  const rawArch = Math.round(params.contextState.architectureTokens * bloat);
  const rawDb = Math.round((params.contextState.databaseSchemaTokens ?? 0) * bloat);
  const rawCode =
    params.stage === 'implementation' ||
    params.stage === 'code_review' ||
    params.stage === 'qa' ||
    params.stage === 'revising' ||
    params.stage === 'performance' ||
    params.stage === 'security' ||
    params.stage === 'packaging'
      ? Math.round(params.contextState.codebaseTokens * bloat)
      : 0;
  const openDefects = (params.defects ?? []).filter((d) => !d.resolved);
  const rawReview = Math.round(
    (params.contextState.reviewNotesTokens + openDefects.length * 1_600) * bloat
  );
  const rawHistory = Math.round(
    params.contextState.historyTokens * (bloat > 1.15 ? bloat : 0.72)
  );

  const sumDocBudget =
    rawSpec + rawDesign + rawArch + rawDb + rawCode + rawReview + rawHistory + Math.round(2_400 * bloat);
  const compressRatio =
    sumDocBudget > maxAllowedInput ? maxAllowedInput / Math.max(1, sumDocBudget) : 1;

  const scaleDoc = (tok: number) => Math.round(tok * compressRatio);

  const docs: string[] = [];
  if (rawSpec > 0) {
    docs.push(
      makeFillerContextBlock(
        'ProductSpec',
        scaleDoc(rawSpec),
        `${params.projectTitle}: ${params.coreFeatures.join(', ')}`
      )
    );
  }
  if (rawDesign > 0) {
    docs.push(
      makeFillerContextBlock(
        'DesignSystemBrief',
        scaleDoc(rawDesign),
        `Visual direction: ${params.visualDirection}`
      )
    );
  }
  if (rawArch > 0) {
    docs.push(
      makeFillerContextBlock(
        'ArchitectureContract',
        scaleDoc(rawArch),
        'Module graph, API contracts, state lifecycle, typed stores'
      )
    );
  }
  if (rawDb > 0) {
    docs.push(
      makeFillerContextBlock(
        'DatabaseSchema',
        scaleDoc(rawDb),
        'Normalized tables, indices, migrations, seed constraints'
      )
    );
  }
  if (rawCode > 0) {
    docs.push(
      makeFillerContextBlock(
        'SourceContextSlice',
        scaleDoc(rawCode),
        'Active target modules, UI components, integration hooks & tests'
      )
    );
  }

  const history: string[] = [];
  if (rawHistory > 0) {
    history.push(
      makeFillerContextBlock(
        'PriorStageArtifacts',
        scaleDoc(rawHistory),
        params.contextState.accumulatedArtifacts.slice(-5).join(' | ') || 'Initial brief'
      )
    );
  }
  if (rawReview > 0) {
    history.push(
      makeFillerContextBlock(
        'ReviewAndDefects',
        scaleDoc(rawReview),
        openDefects.map((d) => `${d.severity}:${d.category}:${d.title}`).join('; ') ||
          'Code review & QA diagnostics'
      )
    );
  }

  const toolDefinitions = [
    'tool:read_repo_file(path:string, range?:[number,number])',
    'tool:write_component(file:string, diff:string)',
    'tool:inspect_schema(name:string)',
    'tool:run_qa_checks(suite:string, strict:boolean)',
  ];
  const toolCallCount =
    params.stage === 'implementation'
      ? 6
      : params.stage === 'qa' || params.stage === 'revising' || params.stage === 'code_review'
      ? 4
      : 2;
  const toolUsageTokensMetadata = toolCallCount * 320;

  const sysTokens = scaleDoc(Math.round(1_250 * Math.min(2.2, 0.8 + tierScale * 0.2)));
  const payload: PromptPayload = {
    systemInstructions: makeFillerContextBlock(
      'StudioSystemPolicy',
      sysTokens,
      `Role=${params.agentRole}. Production TypeScript, accessibility & strict QA standards.`
    ),
    developerInstructions: `Stage=${params.stage} | Task=${params.taskName} | Vision=${params.vision}`,
    userPrompt: `Execute [${params.stage}] pass "${params.taskName}" for "${params.projectTitle}". Core features: ${params.coreFeatures.join(', ')}.`,
    contextDocuments: docs,
    conversationHistory: history,
    toolDefinitions,
  };

  const rawReasoning =
    params.agentRole === 'architect' ||
    params.agentRole === 'qa' ||
    params.agentRole === 'reviewer' ||
    params.stage === 'revising'
      ? Math.round(desiredOutputTokens * 0.22)
      : 0;
  const reasoningTokens = Math.min(
    rawReasoning,
    Math.max(0, maxModelOut - desiredOutputTokens)
  );

  const { totalInputTokens } = estimatePromptInputTokens(payload);
  const cachedFraction = docs.length >= 3 ? 0.38 : docs.length >= 2 ? 0.28 : 0.16;
  const bloatExcessRatio = Math.max(0, bloat - 1.0);
  const inefficiencyTokens =
    bloatExcessRatio > 0.05
      ? Math.round(totalInputTokens * (bloatExcessRatio / bloat))
      : 0;

  return {
    payload,
    desiredOutputTokens,
    cachedFraction,
    reasoningTokens,
    toolCallCount,
    toolUsageTokensMetadata,
    estimatedInputTokens: totalInputTokens,
    wasContextBloated: bloat >= 1.24,
    inefficiencyTokens,
  };
}

/**
 * Computes auditable token usage & billing separation strictly from completed
 * ledger UsageRecord entries matching `project.requestIds`.
 */
export function computeProjectUsageBreakdown(
  projectRequestIds: string[],
  ledger: UsageRecord[],
  wastedTokensRecorded = 0
): ProjectUsageBreakdown {
  const idSet = new Set(projectRequestIds);
  const out: ProjectUsageBreakdown = {
    totalTokens: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    totalCachedTokens: 0,
    totalReasoningTokens: 0,
    totalToolTokens: 0,
    totalCostUsd: 0,
    actualApiCostUsd: 0,
    referenceApiCostUsd: 0,
    revisionTokens: 0,
    bugFixTokens: 0,
    wastedInefficiencyTokens: Math.max(0, Math.round(wastedTokensRecorded)),
    requestCount: 0,
    byStage: {},
    byAgent: {},
    byProvider: {},
    byModel: {},
  };

  for (const rec of ledger) {
    if (!idSet.has(rec.requestId) || rec.status !== 'completed') continue;
    const tok = rec.usage.totalTokens;
    const refCost = rec.referenceApiCostUsd ?? rec.cost ?? 0;
    const marginalCost = rec.billingModel === 'pay_as_you_go_api' ? refCost : 0;

    out.totalTokens += tok;
    out.totalInputTokens += rec.usage.inputTokens;
    out.totalOutputTokens += rec.usage.outputTokens;
    out.totalCachedTokens += rec.usage.cachedInputTokens;
    out.totalReasoningTokens += rec.usage.reasoningTokens ?? 0;
    out.totalToolTokens += rec.toolDefinitionTokens ?? 0;
    out.referenceApiCostUsd += refCost;
    out.actualApiCostUsd += marginalCost;
    // Preserve backward-compatible `totalCostUsd` (reflects reference API cost when fixed sub else actual)
    out.totalCostUsd += refCost;
    out.requestCount += 1;

    const stageKey = (rec.stage || rec.requestType.replace(/^project_/, '')) || 'other';
    if (stageKey === 'revising' || rec.taskId?.includes('fix')) {
      out.bugFixTokens += tok;
    }
    if (rec.taskId?.includes('rev') || stageKey === 'design_revision' || stageKey === 'refactor') {
      out.revisionTokens += tok;
    }

    const prevStage = out.byStage[stageKey] ?? { tokens: 0, costUsd: 0, requests: 0 };
    out.byStage[stageKey] = {
      tokens: prevStage.tokens + tok,
      costUsd: Math.round((prevStage.costUsd + refCost) * 1_000_000) / 1_000_000,
      requests: prevStage.requests + 1,
    };

    const agentKey = rec.agentId ?? 'agent';
    const prevAgent = out.byAgent[agentKey] ?? { tokens: 0, costUsd: 0, requests: 0 };
    out.byAgent[agentKey] = {
      tokens: prevAgent.tokens + tok,
      costUsd: Math.round((prevAgent.costUsd + refCost) * 1_000_000) / 1_000_000,
      requests: prevAgent.requests + 1,
    };

    const prevProv = out.byProvider[rec.providerId] ?? { tokens: 0, costUsd: 0, requests: 0 };
    out.byProvider[rec.providerId] = {
      tokens: prevProv.tokens + tok,
      costUsd: Math.round((prevProv.costUsd + refCost) * 1_000_000) / 1_000_000,
      requests: prevProv.requests + 1,
    };

    const prevModel = out.byModel[rec.modelId] ?? { tokens: 0, costUsd: 0, requests: 0 };
    out.byModel[rec.modelId] = {
      tokens: prevModel.tokens + tok,
      costUsd: Math.round((prevModel.costUsd + refCost) * 1_000_000) / 1_000_000,
      requests: prevModel.requests + 1,
    };
  }

  out.totalCostUsd = Math.round(out.totalCostUsd * 1_000_000) / 1_000_000;
  out.actualApiCostUsd = Math.round(out.actualApiCostUsd * 1_000_000) / 1_000_000;
  out.referenceApiCostUsd = Math.round(out.referenceApiCostUsd * 1_000_000) / 1_000_000;
  return out;
}

export function computePreflightTokenRanges(params: {
  scope: 'mvp' | 'standard' | 'ambitious';
  category?: StudioIdeaCategory | string;
  complexityTier?: ProjectComplexityTier;
  teamRolesCount: number;
  skills?: Record<SkillId, SkillState>;
  academy?: AcademyEfficiencyInput;
}): PreflightTokenRange {
  const tier =
    params.complexityTier ?? resolveComplexityTier(params.scope, params.category);
  const tierCfg = BALANCE.projectComplexity[tier];
  const midpoint = Math.round((tierCfg.targetTokensMin + tierCfg.targetTokensMax) * 0.52);

  const roleOverhead = Math.max(0, params.teamRolesCount - 4) * 0.06;
  const avgSkill = params.skills
    ? Math.round(
        ((params.skills.ai?.level ?? 10) +
          (params.skills.technical?.level ?? 10) +
          (params.skills.design?.level ?? 10) +
          (params.skills.product?.level ?? 10)) /
          4
      )
    : 10;
  const skillDiscount = Math.min(
    0.32,
    avgSkill * 0.0055 + (params.academy?.contextEfficiencyBonus ?? 0) * 0.4
  );

  const expected = Math.max(
    tierCfg.targetTokensMin,
    Math.round(midpoint * (1 + roleOverhead) * (1 - skillDiscount * 0.65))
  );
  const optimistic = Math.max(
    Math.round(tierCfg.targetTokensMin * 0.82),
    Math.round(expected * 0.72)
  );
  const highRework = Math.round(expected * (1.58 - skillDiscount * 0.45));
  const estimatedSubRequests =
    7 +
    tierCfg.subAgentWaves * tierCfg.subAgentsPerWave +
    (tier === 'prototype' ? 3 : tier === 'website' ? 8 : 14);

  const riskFactors: string[] = [];
  if (avgSkill < 15) {
    riskFactors.push('Kỹ năng Prompt/QA còn thấp làm tăng phình ngữ cảnh & vòng sửa lỗi');
  }
  if (tier === 'medium_fullstack' || tier === 'complex_fullstack') {
    riskFactors.push(
      `Kiến trúc ${tierCfg.subAgentWaves} đợt × ${tierCfg.subAgentsPerWave} Sub-Agents + kiểm thử hồi quy cần quota lớn`
    );
  }
  if (params.teamRolesCount >= 6) {
    riskFactors.push('Đội Agent đông làm tăng tổng số lượt gọi AI song song qua các cổng duyệt');
  }
  if (riskFactors.length === 0) {
    riskFactors.push('Ngữ cảnh tinh gọn & đội hình cân bằng giúp kiểm soát rủi ro lặp thừa');
  }

  return {
    complexityTier: tier,
    optimisticTokens: optimistic,
    expectedTokens: expected,
    highReworkTokens: highRework,
    estimatedSubRequests,
    riskFactors,
  };
}
