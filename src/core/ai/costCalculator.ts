import {
  CostBreakdown,
  ModelPricingSnapshot,
  TokenUsageBreakdown,
} from './types';

function perMillionCost(tokens: number, ratePerMillion: number | null): number {
  if (tokens <= 0 || ratePerMillion === null || !Number.isFinite(ratePerMillion)) {
    return 0;
  }
  return (tokens * ratePerMillion) / 1_000_000;
}

/**
 * Component-based billing calculator.
 * - Handles cached input as a reduced-rate subset of inputTokens when `cachedIsSubsetOfInput` is true.
 * - Never fabricates $0 silently when pricingStatus === 'unknown' (returns `totalCost: null`).
 * - Preserves an immutable pricing snapshot on every UsageRecord.
 */
export function calculateRequestCost(
  usage: TokenUsageBreakdown,
  pricing: ModelPricingSnapshot
): CostBreakdown {
  if (
    pricing.pricingStatus === 'unknown' ||
    pricing.standardInputPerMillion === null ||
    pricing.outputPerMillion === null
  ) {
    return {
      pricingStatus: 'unknown',
      pricingVersion: pricing.pricingVersion,
      standardInputTokensBilled: 0,
      cachedInputTokensBilled: 0,
      cacheWriteTokensBilled: 0,
      outputTokensBilled: 0,
      reasoningTokensBilled: 0,
      standardInputCost: 0,
      cachedInputCost: 0,
      cacheWriteCost: 0,
      outputCost: 0,
      reasoningCost: 0,
      toolCost: 0,
      totalCost: null,
    };
  }

  const cachedTokensBilled = Math.max(0, usage.cachedInputTokens);
  const standardInputTokensBilled = pricing.cachedIsSubsetOfInput
    ? Math.max(0, usage.inputTokens - cachedTokensBilled)
    : usage.inputTokens;
  const cacheWriteTokensBilled = Math.max(0, usage.cacheWriteTokens);
  const outputTokensBilled = Math.max(0, usage.outputTokens);
  const reasoningTokensBilled = pricing.billReasoningSeparately
    ? Math.max(0, usage.reasoningTokens)
    : 0;

  const standardInputCost = perMillionCost(
    standardInputTokensBilled,
    pricing.standardInputPerMillion
  );
  const cachedInputRate =
    pricing.cachedInputPerMillion ?? pricing.standardInputPerMillion;
  const cachedInputCost = perMillionCost(cachedTokensBilled, cachedInputRate);
  const cacheWriteCost = perMillionCost(
    cacheWriteTokensBilled,
    pricing.cacheWritePerMillion
  );
  const outputCost = perMillionCost(outputTokensBilled, pricing.outputPerMillion);
  const reasoningCost = perMillionCost(
    reasoningTokensBilled,
    pricing.reasoningPerMillion
  );
  const toolCost = Math.max(0, usage.toolCallCount) * Math.max(0, pricing.perToolCallCharge);

  const rawSum =
    standardInputCost +
    cachedInputCost +
    cacheWriteCost +
    outputCost +
    reasoningCost +
    toolCost;
  const totalCost = Math.round(rawSum * 1_000_000) / 1_000_000;

  return {
    pricingStatus: pricing.pricingStatus,
    pricingVersion: pricing.pricingVersion,
    standardInputTokensBilled,
    cachedInputTokensBilled: cachedTokensBilled,
    cacheWriteTokensBilled,
    outputTokensBilled,
    reasoningTokensBilled,
    standardInputCost,
    cachedInputCost,
    cacheWriteCost,
    outputCost,
    reasoningCost,
    toolCost,
    totalCost,
  };
}

export function clonePricingSnapshot(
  pricing: ModelPricingSnapshot
): ModelPricingSnapshot {
  return { ...pricing };
}
