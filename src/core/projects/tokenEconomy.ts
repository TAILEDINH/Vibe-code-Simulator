import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import { BALANCE, ProjectComplexityTier } from '../../config/balance';
import { getEffectiveProjectComplexity } from '../demo/demoBalance';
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
  riskFactorsEn: string[];
  riskFactorsVi: string[];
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
  const cfg = getEffectiveProjectComplexity(tier);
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
  const tierScale = getEffectiveProjectComplexity(tier).contextScale;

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

export type FeaturePriority = 'core' | 'standard';
export type FeatureImplementationStatus = 'planned' | 'in_progress' | 'implemented' | 'broken';

export interface FeatureQualityImpact {
  completeness: number;
  functional: number;
  reliability: number;
  usability: number;
  performance: number;
  compatibility: number;
  marketRelevance: number;
}

export interface FeatureSpecification {
  id: string;
  name: string;
  category: StudioIdeaCategory | string;
  domain: string;
  priority: FeaturePriority;
  /** Normalized 0..1 complexity factor driving token workload within Core (50M-150M) or Standard (25M-50M) bands */
  complexityWeight: number;
  dependencies: string[];
  qualityImpact: FeatureQualityImpact;
  failureModes: string[];
  status: FeatureImplementationStatus;
  implementedCompletenessPct: number; // 0..100
  baseTokens: number;
}

export interface ProductQualityEvaluation {
  completeness: number;
  functionalQuality: number;
  reliability: number;
  usability: number;
  performance: number;
  compatibility: number;
  marketRelevance: number;
  overallSatisfaction: number;
  unfinishedFeaturePenalty: number;
  brokenFeaturePenalty: number;
  defectPenalty: number;
}

export interface DynamicTokenBudgetBreakdown {
  featureTokensTotal: number;
  architectureOverheadTokens: number;
  databaseOverheadTokens: number;
  securityTestingOverheadTokens: number;
  technicalDebtSurchargeTokens: number;
  totalEstimatedTokens: number;
  featureBreakdowns: Array<{
    featureId: string;
    name: string;
    priority: FeaturePriority;
    tokens: number;
  }>;
}

export interface FeatureUpdateTokenEstimate {
  featureId: string;
  featureName: string;
  changeType: 'healthy_update' | 'breaking_change' | 'debt_rewrite';
  baseFeatureTokens: number;
  multiplier: number;
  debtSurchargeTokens: number;
  totalTokens: number;
  explanationEn: string;
  explanationVi: string;
}

const CORE_FEATURE_KEYWORDS = [
  'auth',
  'payment',
  'billing',
  'engine',
  'realtime',
  'sync',
  'database',
  'ai',
  'workflow',
  'checkout',
  'dashboard',
  'core',
  'api',
  'multiplayer',
  'analytics',
  'editor',
  'search',
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function deterministicHash01(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * Computes realistic feature token workload without arbitrary project-wide caps:
 * - Core feature: 50M – 150M tokens
 * - Standard feature: 25M – 50M tokens
 */
export function computeFeatureWorkloadTokens(
  feature: Pick<FeatureSpecification, 'priority' | 'complexityWeight'>
): number {
  const cfg = BALANCE.featureTokenModel;
  const w = clamp01(feature.complexityWeight);
  if (feature.priority === 'core') {
    return Math.round(
      cfg.coreFeatureMinTokens +
        w * (cfg.coreFeatureMaxTokens - cfg.coreFeatureMinTokens)
    );
  }
  return Math.round(
    cfg.standardFeatureMinTokens +
      w * (cfg.standardFeatureMaxTokens - cfg.standardFeatureMinTokens)
  );
}

/**
 * Converts a list of feature titles into structured FeatureSpecification records with
 * domain classification, complexity weight, dependencies, quality impact, and failure modes.
 */
export function buildFeatureSpecifications(
  featureNames: string[],
  category: StudioIdeaCategory | string,
  scope: 'mvp' | 'standard' | 'ambitious',
  defaultStatus: FeatureImplementationStatus = 'planned'
): FeatureSpecification[] {
  const cleanNames =
    featureNames.length > 0
      ? featureNames.map((n) => n.trim()).filter(Boolean)
      : ['Core Workflow Engine', 'User Workspace UI', 'Data Persistence & Sync'];

  const scopeWeightShift = scope === 'ambitious' ? 0.28 : scope === 'standard' ? 0.12 : 0;

  return cleanNames.map((name, idx) => {
    const lower = name.toLowerCase();
    const matchesCoreKeyword = CORE_FEATURE_KEYWORDS.some((kw) => lower.includes(kw));
    const priority: FeaturePriority =
      idx < 2 || matchesCoreKeyword ? 'core' : 'standard';

    const seedWeight = deterministicHash01(`${category}:${name}:${idx}`);
    const complexityWeight = clamp01(
      (priority === 'core' ? 0.32 : 0.25) + seedWeight * 0.45 + scopeWeightShift
    );
    const id = `feat_${idx + 1}_${lower.replace(/[^a-z0-9]+/g, '_').slice(0, 24) || idx}`;
    const baseTokens = computeFeatureWorkloadTokens({ priority, complexityWeight });
    const dependencies = idx > 0 ? [`feat_1_${cleanNames[0]!.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24) || 0}`] : [];

    const domain =
      lower.includes('ui') || lower.includes('theme') || lower.includes('design')
        ? 'ui_ux'
        : lower.includes('auth') || lower.includes('security') || lower.includes('billing')
        ? 'security_billing'
        : lower.includes('ai') || lower.includes('ml') || lower.includes('analytics')
        ? 'intelligence_data'
        : lower.includes('api') || lower.includes('sync') || lower.includes('db')
        ? 'backend_infra'
        : String(category || 'product_core');

    return {
      id,
      name,
      category,
      domain,
      priority,
      complexityWeight: Math.round(complexityWeight * 100) / 100,
      dependencies,
      qualityImpact: {
        completeness: priority === 'core' ? 18 : 10,
        functional: priority === 'core' ? 16 : 9,
        reliability: domain === 'security_billing' || domain === 'backend_infra' ? 16 : 9,
        usability: domain === 'ui_ux' ? 18 : 10,
        performance: domain === 'backend_infra' || domain === 'intelligence_data' ? 15 : 8,
        compatibility: 10,
        marketRelevance: priority === 'core' ? 16 : 11,
      },
      failureModes: [
        `${name}: unhandled edge-case state transition`,
        `${name}: latency spike or schema drift under concurrency`,
      ],
      status: defaultStatus,
      implementedCompletenessPct:
        defaultStatus === 'implemented' ? 100 : defaultStatus === 'in_progress' ? 50 : 0,
      baseTokens,
    };
  });
}

/**
 * Evaluates real multi-dimensional product quality directly from feature implementation
 * status, open defects, and technical debt. Unfinished or broken features explicitly
 * degrade completeness, functional quality, reliability, and user satisfaction.
 */
export function evaluateProductQualityFromFeatures(params: {
  features: FeatureSpecification[];
  openDefects?: number;
  technicalDebtScore?: number; // 0..100
  basePolishScore?: number; // 0..100
}): ProductQualityEvaluation {
  const features = params.features;
  const openDefects = Math.max(0, Math.round(params.openDefects ?? 0));
  const debt = Math.max(0, Math.min(100, params.technicalDebtScore ?? 0));
  const polish = Math.max(40, Math.min(100, params.basePolishScore ?? 78));

  if (features.length === 0) {
    const defectPenalty = Math.min(35, openDefects * 6);
    const baseline = Math.max(20, Math.round(polish - defectPenalty - debt * 0.25));
    return {
      completeness: baseline,
      functionalQuality: baseline,
      reliability: Math.max(15, baseline - defectPenalty),
      usability: baseline,
      performance: Math.max(20, Math.round(baseline - debt * 0.2)),
      compatibility: baseline,
      marketRelevance: baseline,
      overallSatisfaction: baseline,
      unfinishedFeaturePenalty: 0,
      brokenFeaturePenalty: 0,
      defectPenalty,
    };
  }

  let totalWeight = 0;
  let completedWeight = 0;
  let brokenCount = 0;
  let unfinishedCount = 0;

  for (const f of features) {
    const w = f.priority === 'core' ? 2.0 : 1.0;
    totalWeight += w;
    if (f.status === 'broken') {
      brokenCount += 1;
      completedWeight += w * Math.min(0.25, (f.implementedCompletenessPct || 0) / 400);
    } else if (f.status === 'implemented') {
      const pct = clamp01((f.implementedCompletenessPct || 100) / 100);
      completedWeight += w * pct;
      if (pct < 0.95) unfinishedCount += 1;
    } else {
      unfinishedCount += 1;
      completedWeight += w * clamp01((f.implementedCompletenessPct || 0) / 100);
    }
  }

  const completionRatio = totalWeight > 0 ? completedWeight / totalWeight : 0;
  const unfinishedFeaturePenalty = Math.round(unfinishedCount * 7.5 + (1 - completionRatio) * 28);
  const brokenFeaturePenalty = Math.round(brokenCount * 16);
  const defectPenalty = Math.min(35, openDefects * 5.5);

  const clamp100 = (n: number) => Math.max(8, Math.min(100, Math.round(n)));

  const completeness = clamp100(completionRatio * 100 - brokenCount * 10);
  const functionalQuality = clamp100(
    polish * 0.45 + completionRatio * 55 - brokenFeaturePenalty - defectPenalty * 0.75
  );
  const reliability = clamp100(
    92 - brokenFeaturePenalty * 1.15 - defectPenalty * 1.1 - debt * 0.35
  );
  const usability = clamp100(
    polish * 0.65 + completionRatio * 35 - brokenCount * 9 - defectPenalty * 0.45
  );
  const performance = clamp100(
    88 - debt * 0.42 - brokenCount * 7 - defectPenalty * 0.35
  );
  const compatibility = clamp100(
    86 - brokenCount * 8 - defectPenalty * 0.4 - debt * 0.2
  );
  const marketRelevance = clamp100(
    50 + completionRatio * 48 - brokenCount * 10
  );
  const overallSatisfaction = clamp100(
    completeness * 0.18 +
      functionalQuality * 0.22 +
      reliability * 0.2 +
      usability * 0.16 +
      performance * 0.1 +
      compatibility * 0.06 +
      marketRelevance * 0.08
  );

  return {
    completeness,
    functionalQuality,
    reliability,
    usability,
    performance,
    compatibility,
    marketRelevance,
    overallSatisfaction,
    unfinishedFeaturePenalty,
    brokenFeaturePenalty,
    defectPenalty: Math.round(defectPenalty),
  };
}

/**
 * Calculates total dynamic token workload for a product directly from its selected
 * features plus architecture, database, security/testing, and technical debt overhead.
 * Strictly unbounded — NO artificial 150M ceiling.
 */
export function computeDynamicProjectTokenBudget(params: {
  features: FeatureSpecification[];
  technicalDebtScore?: number; // 0..100
}): DynamicTokenBudgetBreakdown {
  const cfg = BALANCE.featureTokenModel;
  const featureBreakdowns = params.features.map((f) => {
    const tokens =
      f.baseTokens > 0
        ? Math.round(f.baseTokens)
        : computeFeatureWorkloadTokens(f);
    return {
      featureId: f.id,
      name: f.name,
      priority: f.priority,
      tokens,
    };
  });

  const featureTokensTotal = featureBreakdowns.reduce((s, f) => s + f.tokens, 0);
  const architectureOverheadTokens = Math.round(
    featureTokensTotal * cfg.architectureOverheadRate
  );
  const databaseOverheadTokens = Math.round(
    featureTokensTotal * cfg.databaseOverheadRate
  );
  const securityTestingOverheadTokens = Math.round(
    featureTokensTotal * cfg.securityTestingOverheadRate
  );
  const debtScore = Math.max(0, Math.min(100, params.technicalDebtScore ?? 0));
  const technicalDebtSurchargeTokens = Math.round(
    featureTokensTotal * (debtScore / 100) * 0.35
  );

  const totalEstimatedTokens =
    featureTokensTotal +
    architectureOverheadTokens +
    databaseOverheadTokens +
    securityTestingOverheadTokens +
    technicalDebtSurchargeTokens;

  return {
    featureTokensTotal,
    architectureOverheadTokens,
    databaseOverheadTokens,
    securityTestingOverheadTokens,
    technicalDebtSurchargeTokens,
    totalEstimatedTokens,
    featureBreakdowns,
  };
}

/**
 * Calculates token workload for updating an existing feature:
 * - Healthy update: ~0.1x of the original feature base workload
 * - Breaking change / technical-debt rewrite: ~1.5x of original feature base workload
 */
export function computeFeatureUpdateTokenWorkload(params: {
  feature: FeatureSpecification;
  changeType: 'healthy_update' | 'breaking_change' | 'debt_rewrite';
  technicalDebtScore?: number; // 0..100
}): FeatureUpdateTokenEstimate {
  const cfg = BALANCE.featureTokenModel;
  const baseFeatureTokens =
    params.feature.baseTokens > 0
      ? Math.round(params.feature.baseTokens)
      : computeFeatureWorkloadTokens(params.feature);
  const debtScore = Math.max(0, Math.min(100, params.technicalDebtScore ?? 0));

  if (params.changeType === 'healthy_update') {
    const multiplier = cfg.healthyUpdateMultiplier; // 0.1x
    const debtSurchargeTokens =
      debtScore > 30
        ? Math.round(baseFeatureTokens * multiplier * ((debtScore - 30) / 200))
        : 0;
    const totalTokens = Math.round(baseFeatureTokens * multiplier) + debtSurchargeTokens;
    return {
      featureId: params.feature.id,
      featureName: params.feature.name,
      changeType: params.changeType,
      baseFeatureTokens,
      multiplier,
      debtSurchargeTokens,
      totalTokens,
      explanationEn: `Healthy incremental update (~${multiplier}x of base feature workload${debtSurchargeTokens > 0 ? ' + mild debt friction' : ''}).`,
      explanationVi: `Cập nhật tính năng sạch (~${multiplier}x khối lượng gốc${debtSurchargeTokens > 0 ? ' + phụ phí nợ kỹ thuật nhẹ' : ''}).`,
    };
  }

  const multiplier = cfg.breakingRewriteMultiplier; // 1.5x
  const debtSurchargeTokens = Math.round(
    baseFeatureTokens * (debtScore / 100) * 0.25
  );
  const totalTokens = Math.round(baseFeatureTokens * multiplier) + debtSurchargeTokens;
  return {
    featureId: params.feature.id,
    featureName: params.feature.name,
    changeType: params.changeType,
    baseFeatureTokens,
    multiplier,
    debtSurchargeTokens,
    totalTokens,
    explanationEn: `Breaking change / technical-debt rewrite (~${multiplier}x original feature base + debt refactor overhead).`,
    explanationVi: `Thay đổi phá vỡ cấu trúc / viết lại do nợ kỹ thuật (~${multiplier}x khối lượng gốc + chi phí tái cấu trúc nợ).`,
  };
}

export function computePreflightTokenRanges(params: {
  scope: 'mvp' | 'standard' | 'ambitious';
  category?: StudioIdeaCategory | string;
  complexityTier?: ProjectComplexityTier;
  teamRolesCount: number;
  skills?: Record<SkillId, SkillState>;
  academy?: AcademyEfficiencyInput;
  coreFeatures?: string[];
  featureSpecs?: FeatureSpecification[];
  technicalDebtScore?: number;
  locale?: Locale;
}): PreflightTokenRange {
  const tier =
    params.complexityTier ?? resolveComplexityTier(params.scope, params.category);
  const tierCfg = getEffectiveProjectComplexity(tier);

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

  // If explicit features or featureSpecs are provided, drive estimates dynamically with NO 150M cap
  let expected: number;
  if (
    (params.featureSpecs && params.featureSpecs.length > 0) ||
    (params.coreFeatures && params.coreFeatures.length > 0)
  ) {
    const specs =
      params.featureSpecs && params.featureSpecs.length > 0
        ? params.featureSpecs
        : buildFeatureSpecifications(
            params.coreFeatures ?? [],
            params.category ?? 'web_app',
            params.scope
          );
    const dynamicBudget = computeDynamicProjectTokenBudget({
      features: specs,
      technicalDebtScore: params.technicalDebtScore ?? 0,
    });
    expected = Math.round(
      dynamicBudget.totalEstimatedTokens * (1 + roleOverhead) * (1 - skillDiscount * 0.45)
    );
  } else {
    const midpoint = Math.round((tierCfg.targetTokensMin + tierCfg.targetTokensMax) * 0.52);
    expected = Math.max(
      tierCfg.targetTokensMin,
      Math.round(midpoint * (1 + roleOverhead) * (1 - skillDiscount * 0.65))
    );
  }

  const optimistic = Math.max(1_000_000, Math.round(expected * 0.74));
  const highRework = Math.round(expected * (1.55 - skillDiscount * 0.4));
  const estimatedSubRequests =
    7 +
    tierCfg.subAgentWaves * tierCfg.subAgentsPerWave +
    (tier === 'prototype' ? 3 : tier === 'website' ? 8 : 14);

  const riskFactorsEn: string[] = [];
  const riskFactorsVi: string[] = [];
  if (avgSkill < 15) {
    riskFactorsEn.push('Low Prompt/QA skill increases context bloat and bug-fix rework loops');
    riskFactorsVi.push('Kỹ năng Prompt/QA còn thấp làm tăng phình ngữ cảnh & vòng sửa lỗi');
  }
  if ((params.technicalDebtScore ?? 0) >= 35) {
    const debtRounded = Math.round(params.technicalDebtScore ?? 0);
    riskFactorsEn.push(
      `Current technical debt (${debtRounded}/100) raises rewrite overhead by ~1.5x tokens`
    );
    riskFactorsVi.push(
      `Nợ kỹ thuật hiện tại (${debtRounded}/100) làm tăng rủi ro viết lại ~1.5× token`
    );
  }
  if (tier === 'medium_fullstack' || tier === 'complex_fullstack' || expected > 150_000_000) {
    riskFactorsEn.push(
      `Large-scale architecture (${tierCfg.subAgentWaves} waves × ${tierCfg.subAgentsPerWave} Sub-Agents) has no 150M cap — allocate sufficient quota`
    );
    riskFactorsVi.push(
      `Kiến trúc quy mô lớn (${tierCfg.subAgentWaves} đợt × ${tierCfg.subAgentsPerWave} Sub-Agents) không giới hạn trần 150M token — cần phân bổ quota đủ rộng`
    );
  }
  if (params.teamRolesCount >= 6) {
    riskFactorsEn.push('Large Agent team increases parallel AI requests across approval gates');
    riskFactorsVi.push('Đội Agent đông làm tăng tổng số lượt gọi AI song song qua các cổng duyệt');
  }
  if (riskFactorsEn.length === 0) {
    riskFactorsEn.push('Focused context and balanced team keep redundant rework risk low');
    riskFactorsVi.push('Ngữ cảnh tinh gọn & đội hình cân bằng giúp kiểm soát rủi ro lặp thừa');
  }

  const riskFactors = isVietnameseLocale(params.locale) ? riskFactorsVi : riskFactorsEn;

  return {
    complexityTier: tier,
    optimisticTokens: optimistic,
    expectedTokens: expected,
    highReworkTokens: highRework,
    estimatedSubRequests,
    riskFactors,
    riskFactorsEn,
    riskFactorsVi,
  };
}
