import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ACCOUNT_ID,
  FULL_DEFAULT_MODEL_CATALOG,
  aggregateUsageRecords,
  buildNormalizedUsageBreakdown,
  createDefaultAiCoreState,
  estimateRequestTokens,
  executeSimulatedAiRequest,
} from '../index';

describe('AI Core — Token Accounting & Immutable Usage Aggregation (Part 20.1)', () => {
  it('computes normalized input + output totals without double-counting included reasoning or cached subsets', () => {
    const breakdown = buildNormalizedUsageBreakdown({
      inputTokens: 1_200,
      outputTokens: 450,
      cachedInputTokens: 500,
      cacheWriteTokens: 150,
      reasoningTokens: 200,
      reasoningIncludedInOutput: true,
      toolCallCount: 3,
      toolUsageTokensMetadata: 999,
    });

    expect(breakdown.inputTokens).toBe(1_200);
    expect(breakdown.cachedInputTokens).toBe(500);
    expect(breakdown.outputTokens).toBe(450);
    // Cached subset is NOT added on top of inputTokens; included reasoning & tool metadata are NOT added on top.
    expect(breakdown.totalTokens).toBe(1_650);
    expect(breakdown.toolCallCount).toBe(3);
    expect(breakdown.toolUsageTokensMetadata).toBe(999);
  });

  it('clamps cachedInputTokens to <= inputTokens and adds separate reasoning when not included in output', () => {
    const breakdown = buildNormalizedUsageBreakdown({
      inputTokens: 400,
      outputTokens: 300,
      cachedInputTokens: 900, // exceeds inputTokens -> must clamp
      reasoningTokens: 120,
      reasoningIncludedInOutput: false,
    });

    expect(breakdown.cachedInputTokens).toBe(400);
    expect(breakdown.totalTokens).toBe(400 + 300 + 120);
  });

  it('never fabricates provider_reported from local token estimation', () => {
    const res = estimateRequestTokens({
      payload: {
        systemInstructions: 'Follow strict validation rules.',
        userPrompt: 'Generate an AI architecture checklist.',
      },
      desiredOutputTokens: 400,
      cachedFraction: 0.4,
      measurementMethod: 'provider_reported',
    });

    expect(res.measurementMethod).toBe('simulated');
    expect(res.usage.cachedInputTokens).toBeLessThanOrEqual(res.usage.inputTokens);
    expect(res.usage.totalTokens).toBe(res.usage.inputTokens + res.usage.outputTokens);
  });

  it('aggregates totals accurately across agents, models, and projects from immutable ledger records', () => {
    const now = Date.UTC(2026, 5, 1, 9, 0, 0);
    let core = createDefaultAiCoreState(now, 'pro', 'Asia/Ho_Chi_Minh');

    const r1 = executeSimulatedAiRequest(
      core,
      {
        requestId: 'agg_1',
        accountId: DEFAULT_ACCOUNT_ID,
        modelId: 'openai/gpt-4o-mini',
        requestType: 'ai_sprint',
        agentId: 'openai/gpt-4o-mini',
        projectId: 'proj_alpha',
        payload: { userPrompt: 'Implement onboarding flow' },
        desiredOutputTokens: 500,
        cachedFraction: 0.25,
      },
      now
    );
    expect(r1.accepted).toBe(true);
    core = r1.core;

    const r2 = executeSimulatedAiRequest(
      core,
      {
        requestId: 'agg_2',
        accountId: DEFAULT_ACCOUNT_ID,
        modelId: 'openai/gpt-4o',
        requestType: 'ai_sprint',
        agentId: 'openai/gpt-4o',
        projectId: 'proj_beta',
        payload: { userPrompt: 'Design card hierarchy and color contrast' },
        desiredOutputTokens: 600,
        cachedFraction: 0.5,
      },
      now + 5_000
    );
    expect(r2.accepted).toBe(true);
    core = r2.core;

    // Trigger one rejected request as well — must NOT add tokens to completed aggregates
    const r3 = executeSimulatedAiRequest(
      core,
      {
        requestId: 'agg_3',
        accountId: DEFAULT_ACCOUNT_ID,
        modelId: 'openai/gpt-5-mini',
        requestType: 'ai_research',
        payload: { userPrompt: 'Too huge output' },
        desiredOutputTokens: FULL_DEFAULT_MODEL_CATALOG['openai/gpt-5-mini'].maxOutputTokens + 5_000,
      },
      now + 10_000
    );
    expect(r3.accepted).toBe(false);
    core = r3.core;

    const agg = aggregateUsageRecords(core.ledger);
    const rec1 = r1.record!;
    const rec2 = r2.record!;

    expect(agg.requestCount).toBe(3);
    expect(agg.completedCount).toBe(2);
    expect(agg.rejectedOrFailedCount).toBe(1);
    expect(agg.inputTokens).toBe(rec1.usage.inputTokens + rec2.usage.inputTokens);
    expect(agg.outputTokens).toBe(rec1.usage.outputTokens + rec2.usage.outputTokens);
    expect(agg.cachedInputTokens).toBe(
      rec1.usage.cachedInputTokens + rec2.usage.cachedInputTokens
    );
    expect(agg.totalTokens).toBe(rec1.usage.totalTokens + rec2.usage.totalTokens);
    expect(agg.byAgent['openai/gpt-4o-mini'].totalTokens).toBe(rec1.usage.totalTokens);
    expect(agg.byModel['openai/gpt-4o'].totalTokens).toBe(rec2.usage.totalTokens);
    expect(agg.byProject.proj_alpha.totalTokens).toBe(rec1.usage.totalTokens);
    expect(agg.byProject.proj_beta.totalTokens).toBe(rec2.usage.totalTokens);
  });
});
