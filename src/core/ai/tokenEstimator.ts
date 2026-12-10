import { getProviderAccountingProfile } from './providers';
import {
  PromptPayload,
  TokenMeasurementMethod,
  TokenUsageBreakdown,
  UsageRecord,
} from './types';

/**
 * Deterministic model- and content-aware offline token estimation.
 * Adjusts for code/JSON punctuation density vs natural prose and provider tokenizer profiles.
 * Explicitly marked as estimated/simulated — never presented as provider_reported.
 */
export function estimateTokensForModel(
  text?: string,
  _modelId?: string,
  providerId = 'openai'
): number {
  if (!text) return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const profile = getProviderAccountingProfile(providerId);
  // Sample prefix on very large payloads so multi-million-token simulations stay sub-millisecond
  const sample = trimmed.length > 4_000 ? trimmed.slice(0, 2_048) : trimmed;
  const sampleScale = trimmed.length / Math.max(1, sample.length);
  const symbolMatches = sample.match(/[{}\[\]()<>=;:.,'"`/\\|+-]/g)?.length ?? 0;
  const symbolDensity = symbolMatches / Math.max(1, sample.length);
  // Code & JSON tokenize more densely than plain English prose
  const effectiveCharsPerToken = Math.max(
    2.4,
    profile.charsPerToken - Math.min(1.0, symbolDensity * 4.5)
  );
  const wordCount = Math.round(sample.split(/\s+/).length * sampleScale);
  const charEstimate = Math.ceil(trimmed.length / effectiveCharsPerToken);
  const wordEstimate = Math.ceil(wordCount * 1.32);
  return Math.max(1, Math.round((charEstimate + wordEstimate) / 2));
}

/**
 * Deterministic token estimation helper (~3.6 chars/token + per-segment framing overhead).
 * Explicitly marked as estimated/simulated — never presented as provider_reported.
 */
export function estimateTokensForText(text?: string): number {
  return estimateTokensForModel(text, undefined, 'default');
}

export function estimatePromptInputTokens(payload: PromptPayload): {
  totalInputTokens: number;
  segmentTokens: Record<string, number>;
} {
  const system = estimateTokensForText(payload.systemInstructions);
  const developer = estimateTokensForText(payload.developerInstructions);
  const user = estimateTokensForText(payload.userPrompt);
  const history = (payload.conversationHistory ?? []).reduce(
    (s, item) => s + estimateTokensForText(item) + 4,
    0
  );
  const agent = estimateTokensForText(payload.agentConfig);
  const docs = (payload.contextDocuments ?? []).reduce(
    (s, item) => s + estimateTokensForText(item) + 6,
    0
  );
  const knowledge = (payload.retrievedKnowledge ?? []).reduce(
    (s, item) => s + estimateTokensForText(item) + 6,
    0
  );
  const toolDefs = (payload.toolDefinitions ?? []).reduce(
    (s, item) => s + estimateTokensForText(item) + 8,
    0
  );
  const toolResps = (payload.toolResponses ?? []).reduce(
    (s, item) => s + estimateTokensForText(item) + 4,
    0
  );

  const framingTokens = 12;
  const totalInputTokens =
    framingTokens +
    system +
    developer +
    user +
    history +
    agent +
    docs +
    knowledge +
    toolDefs +
    toolResps;

  return {
    totalInputTokens,
    segmentTokens: {
      system,
      developer,
      user,
      history,
      agent,
      docs,
      knowledge,
      toolDefs,
      toolResps,
      framingTokens,
    },
  };
}

/**
 * Computes normalized token usage.
 * IMPORTANT RULE:
 * - `cachedInputTokens` is clamped to `<= inputTokens` and NEVER added on top of `inputTokens`.
 * - `totalTokens = inputTokens + outputTokens + (reasoningIncludedInOutput ? 0 : reasoningTokens)`.
 * - Tool call counts/metadata are stored separately and NOT blindly summed into token totals.
 */
export function buildNormalizedUsageBreakdown(params: {
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens?: number;
  cacheWriteTokens?: number;
  reasoningTokens?: number;
  reasoningIncludedInOutput?: boolean;
  toolCallCount?: number;
  toolUsageTokensMetadata?: number;
}): TokenUsageBreakdown {
  const inputTokens = Math.max(0, Math.round(params.inputTokens));
  const outputTokens = Math.max(0, Math.round(params.outputTokens));
  const cachedInputTokens = Math.min(
    inputTokens,
    Math.max(0, Math.round(params.cachedInputTokens ?? 0))
  );
  const cacheWriteTokens = Math.max(0, Math.round(params.cacheWriteTokens ?? 0));
  const reasoningTokens = Math.max(0, Math.round(params.reasoningTokens ?? 0));
  const reasoningIncludedInOutput = params.reasoningIncludedInOutput ?? true;
  const toolCallCount = Math.max(0, Math.round(params.toolCallCount ?? 0));
  const toolUsageTokensMetadata = Math.max(
    0,
    Math.round(params.toolUsageTokensMetadata ?? 0)
  );

  const totalTokens =
    inputTokens +
    outputTokens +
    (reasoningIncludedInOutput ? 0 : reasoningTokens);

  return {
    inputTokens,
    outputTokens,
    cachedInputTokens,
    cacheWriteTokens,
    reasoningTokens,
    reasoningIncludedInOutput,
    toolCallCount,
    toolUsageTokensMetadata,
    totalTokens,
  };
}

export function estimateRequestTokens(params: {
  payload: PromptPayload;
  desiredOutputTokens: number;
  modelId?: string;
  providerId?: string;
  multimodalTokens?: number;
  cachedFraction?: number;
  cacheWriteTokens?: number;
  reasoningTokens?: number;
  reasoningIncludedInOutput?: boolean;
  toolCallCount?: number;
  toolUsageTokensMetadata?: number;
  measurementMethod?: TokenMeasurementMethod;
}): {
  usage: TokenUsageBreakdown;
  toolDefinitionTokens: number;
  measurementMethod: TokenMeasurementMethod;
} {
  const { totalInputTokens: promptTokens, segmentTokens } = estimatePromptInputTokens(params.payload);
  const totalInputTokens = promptTokens + Math.max(0, Math.round(params.multimodalTokens ?? 0));
  const frac = Math.max(0, Math.min(0.95, params.cachedFraction ?? 0));
  const cachedInputTokens = Math.round(totalInputTokens * frac);

  const usage = buildNormalizedUsageBreakdown({
    inputTokens: totalInputTokens,
    outputTokens: Math.max(1, Math.round(params.desiredOutputTokens)),
    cachedInputTokens,
    cacheWriteTokens: params.cacheWriteTokens,
    reasoningTokens: params.reasoningTokens,
    reasoningIncludedInOutput: params.reasoningIncludedInOutput ?? true,
    toolCallCount: params.toolCallCount,
    toolUsageTokensMetadata: params.toolUsageTokensMetadata,
  });

  const requestedMethod = params.measurementMethod ?? 'simulated';
  const safeMethod: TokenMeasurementMethod =
    requestedMethod === 'provider_reported' ? 'simulated' : requestedMethod;

  return {
    usage,
    toolDefinitionTokens: segmentTokens.toolDefs ?? 0,
    measurementMethod: safeMethod,
  };
}

export interface AggregatedUsageStats {
  requestCount: number;
  completedCount: number;
  rejectedOrFailedCount: number;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  totalTokens: number;
  totalCostUsd: number;
  byAgent: Record<
    string,
    { inputTokens: number; outputTokens: number; totalTokens: number; costUsd: number }
  >;
  byModel: Record<
    string,
    { inputTokens: number; outputTokens: number; totalTokens: number; costUsd: number }
  >;
  byProject: Record<
    string,
    { inputTokens: number; outputTokens: number; totalTokens: number; costUsd: number }
  >;
}

/**
 * Derives aggregate statistics directly from immutable UsageRecord[].
 */
export function aggregateUsageRecords(records: UsageRecord[]): AggregatedUsageStats {
  const result: AggregatedUsageStats = {
    requestCount: records.length,
    completedCount: 0,
    rejectedOrFailedCount: 0,
    inputTokens: 0,
    cachedInputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    totalCostUsd: 0,
    byAgent: {},
    byModel: {},
    byProject: {},
  };

  for (const rec of records) {
    if (rec.status === 'completed') {
      result.completedCount += 1;
    } else if (
      rec.status === 'rejected' ||
      rec.status === 'failed' ||
      rec.status === 'cancelled' ||
      rec.status === 'timed_out'
    ) {
      result.rejectedOrFailedCount += 1;
    }

    if (rec.status !== 'completed') continue;

    const u = rec.usage;
    const cost = rec.cost ?? 0;

    result.inputTokens += u.inputTokens;
    result.cachedInputTokens += u.cachedInputTokens;
    result.outputTokens += u.outputTokens;
    result.totalTokens += u.totalTokens;
    result.totalCostUsd += cost;

    if (rec.agentId) {
      const prev = result.byAgent[rec.agentId] ?? {
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        costUsd: 0,
      };
      result.byAgent[rec.agentId] = {
        inputTokens: prev.inputTokens + u.inputTokens,
        outputTokens: prev.outputTokens + u.outputTokens,
        totalTokens: prev.totalTokens + u.totalTokens,
        costUsd: prev.costUsd + cost,
      };
    }

    const prevM = result.byModel[rec.modelId] ?? {
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      costUsd: 0,
    };
    result.byModel[rec.modelId] = {
      inputTokens: prevM.inputTokens + u.inputTokens,
      outputTokens: prevM.outputTokens + u.outputTokens,
      totalTokens: prevM.totalTokens + u.totalTokens,
      costUsd: prevM.costUsd + cost,
    };

    if (rec.projectId) {
      const prevP = result.byProject[rec.projectId] ?? {
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        costUsd: 0,
      };
      result.byProject[rec.projectId] = {
        inputTokens: prevP.inputTokens + u.inputTokens,
        outputTokens: prevP.outputTokens + u.outputTokens,
        totalTokens: prevP.totalTokens + u.totalTokens,
        costUsd: prevP.costUsd + cost,
      };
    }
  }

  result.totalCostUsd = Math.round(result.totalCostUsd * 1_000_000) / 1_000_000;
  return result;
}
