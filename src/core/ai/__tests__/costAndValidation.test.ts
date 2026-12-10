import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ACCOUNT_ID,
  DEFAULT_SESSION_POOL_ID,
  DEFAULT_SUBSCRIPTION_ID,
  DEFAULT_WEEKLY_POOL_ID,
  FULL_DEFAULT_MODEL_CATALOG,
  calculateRequestCost,
  completeReservation,
  createDefaultAiCoreState,
  executeSimulatedAiRequest,
  releaseReservation,
  reserveRequest,
} from '../index';

describe('AI Core — Component Costing, Immutability, Preflight & Atomic Reservations (Parts 20.4 & 20.5)', () => {
  it('computes component-based cost accurately with cached subset reduction, cache write, separate reasoning, and tool calls', () => {
    const usage = {
      inputTokens: 1_000_000,
      cachedInputTokens: 400_000, // 600k standard + 400k cached
      cacheWriteTokens: 100_000,
      outputTokens: 500_000,
      reasoningTokens: 200_000,
      reasoningIncludedInOutput: false,
      toolCallCount: 4,
      toolUsageTokensMetadata: 8_000,
      totalTokens: 1_700_000,
    };

    const cost = calculateRequestCost(usage, {
      pricingVersion: 'test-v1',
      pricingStatus: 'verified',
      currency: 'USD',
      standardInputPerMillion: 2.0, // 0.6M * 2.0 = $1.20
      cachedInputPerMillion: 0.5, // 0.4M * 0.5 = $0.20
      cacheWritePerMillion: 2.5, // 0.1M * 2.5 = $0.25
      outputPerMillion: 8.0, // 0.5M * 8.0 = $4.00
      reasoningPerMillion: 6.0, // 0.2M * 6.0 = $1.20
      perToolCallCharge: 0.01, // 4 * 0.01 = $0.04
      cachedIsSubsetOfInput: true,
      billReasoningSeparately: true,
    });

    expect(cost.standardInputTokensBilled).toBe(600_000);
    expect(cost.cachedInputTokensBilled).toBe(400_000);
    expect(cost.standardInputCost).toBeCloseTo(1.2, 6);
    expect(cost.cachedInputCost).toBeCloseTo(0.2, 6);
    expect(cost.cacheWriteCost).toBeCloseTo(0.25, 6);
    expect(cost.outputCost).toBeCloseTo(4.0, 6);
    expect(cost.reasoningCost).toBeCloseTo(1.2, 6);
    expect(cost.toolCost).toBeCloseTo(0.04, 6);
    expect(cost.totalCost).toBeCloseTo(6.89, 6);
  });

  it('keeps historical UsageRecord pricing snapshots immutable if model prices later change', () => {
    const now = Date.UTC(2026, 5, 1, 10, 0, 0);
    const core = createDefaultAiCoreState(now, 'pro', 'UTC');

    const res = executeSimulatedAiRequest(
      core,
      {
        requestId: 'snap_1',
        accountId: DEFAULT_ACCOUNT_ID,
        modelId: 'openai/gpt-4o-mini',
        requestType: 'ai_sprint',
        payload: { userPrompt: 'Build responsive modal' },
        desiredOutputTokens: 1_000,
      },
      now
    );
    expect(res.accepted).toBe(true);
    const originalCost = res.record!.cost;
    const originalVersion = res.record!.pricingVersion;

    // Mutate catalog price afterward -> stored historical record must stay untouched
    const mutatedCore = {
      ...res.core,
      models: {
        ...res.core.models,
        'openai/gpt-4o-mini': {
          ...res.core.models['openai/gpt-4o-mini'],
          pricing: {
            ...res.core.models['openai/gpt-4o-mini'].pricing,
            pricingVersion: 'v999-inflated',
            standardInputPerMillion: 999,
            outputPerMillion: 999,
          },
        },
      },
    };

    const storedRecord = mutatedCore.ledger.find((r) => r.requestId === 'snap_1')!;
    expect(storedRecord.cost).toBe(originalCost);
    expect(storedRecord.pricingVersion).toBe(originalVersion);
    expect(storedRecord.pricingSnapshot.standardInputPerMillion).toBe(
      FULL_DEFAULT_MODEL_CATALOG['openai/gpt-4o-mini'].pricing.standardInputPerMillion
    );
  });

  it('returns null totalCost for unknown pricing and rejects when rejectIfPricingUnknown is true', () => {
    const now = Date.UTC(2026, 5, 1, 10, 0, 0);
    let core = createDefaultAiCoreState(now, 'pro', 'UTC');
    core = {
      ...core,
      models: {
        ...core.models,
        mystery_model: {
          ...FULL_DEFAULT_MODEL_CATALOG['openai/gpt-4o-mini'],
          id: 'mystery_model',
          pricing: {
            pricingVersion: 'unverified',
            pricingStatus: 'unknown',
            currency: 'USD',
            standardInputPerMillion: null,
            cachedInputPerMillion: null,
            cacheWritePerMillion: null,
            outputPerMillion: null,
            reasoningPerMillion: null,
            perToolCallCharge: 0,
            cachedIsSubsetOfInput: true,
            billReasoningSeparately: false,
          },
        },
      },
      subscriptions: {
        ...(core.subscriptions ?? {}),
        [DEFAULT_SUBSCRIPTION_ID]: {
          ...core.subscriptions![DEFAULT_SUBSCRIPTION_ID],
          entitlements: {
            ...core.subscriptions![DEFAULT_SUBSCRIPTION_ID].entitlements,
            allowedModelIds: [
              ...core.subscriptions![DEFAULT_SUBSCRIPTION_ID].entitlements.allowedModelIds,
              'mystery_model',
            ],
          },
        },
      },
      accounts: {
        ...core.accounts,
        [DEFAULT_ACCOUNT_ID]: {
          ...core.accounts[DEFAULT_ACCOUNT_ID],
          allowedModelIds: [
            ...core.accounts[DEFAULT_ACCOUNT_ID].allowedModelIds,
            'mystery_model',
          ],
        },
      },
    };

    const rejected = executeSimulatedAiRequest(
      core,
      {
        accountId: DEFAULT_ACCOUNT_ID,
        modelId: 'mystery_model',
        requestType: 'test',
        payload: { userPrompt: 'Check unknown pricing guard' },
        desiredOutputTokens: 100,
        rejectIfPricingUnknown: true,
      },
      now
    );
    expect(rejected.accepted).toBe(false);
    expect(rejected.rejectionReason).toBe('pricing_unverified');

    const allowedWithNullCost = executeSimulatedAiRequest(
      core,
      {
        accountId: DEFAULT_ACCOUNT_ID,
        modelId: 'mystery_model',
        requestType: 'test',
        payload: { userPrompt: 'Allow audited null cost' },
        desiredOutputTokens: 100,
        rejectIfPricingUnknown: false,
      },
      now + 1_000
    );
    expect(allowedWithNullCost.accepted).toBe(true);
    expect(allowedWithNullCost.record!.cost).toBeNull();
    expect(allowedWithNullCost.record!.costBreakdown.totalCost).toBeNull();
  });

  it('enforces all 12 preflight validation failure modes and duplicate requestId idempotency', () => {
    const now = Date.UTC(2026, 5, 1, 10, 0, 0);
    const baseInput = {
      accountId: DEFAULT_ACCOUNT_ID,
      modelId: 'openai/gpt-4o-mini',
      requestType: 'ai_sprint',
      payload: { userPrompt: 'Run validation test' },
      desiredOutputTokens: 200,
    };

    // account_not_found
    let core = createDefaultAiCoreState(now, 'pro', 'UTC');
    expect(
      executeSimulatedAiRequest(core, { ...baseInput, accountId: 'missing' }, now).rejectionReason
    ).toBe('account_not_found');

    // account_inactive & subscription_inactive
    expect(
      executeSimulatedAiRequest(
        {
          ...core,
          accounts: {
            ...core.accounts,
            [DEFAULT_ACCOUNT_ID]: {
              ...core.accounts[DEFAULT_ACCOUNT_ID],
              status: 'inactive',
            },
          },
        },
        baseInput,
        now
      ).rejectionReason
    ).toBe('account_inactive');

    core = {
      ...createDefaultAiCoreState(now, 'pro', 'UTC'),
      accounts: {
        ...core.accounts,
        [DEFAULT_ACCOUNT_ID]: {
          ...core.accounts[DEFAULT_ACCOUNT_ID],
          status: 'active',
          subscriptionActive: false,
        },
      },
    };
    expect(executeSimulatedAiRequest(core, baseInput, now).rejectionReason).toBe(
      'subscription_inactive'
    );

    // model_not_found, model_unavailable, model_not_permitted_for_account
    core = createDefaultAiCoreState(now, 'starter', 'UTC');
    expect(
      executeSimulatedAiRequest(core, { ...baseInput, modelId: 'no_such_model' }, now).rejectionReason
    ).toBe('model_not_found');
    expect(
      executeSimulatedAiRequest(core, { ...baseInput, modelId: 'anthropic/claude-sonnet-4.5' }, now).rejectionReason
    ).toBe('model_not_permitted_for_account');

    const unavailCore = {
      ...core,
      models: {
        ...core.models,
        'openai/gpt-4o-mini': {
          ...core.models['openai/gpt-4o-mini'],
          available: false,
        },
      },
    };
    expect(executeSimulatedAiRequest(unavailCore, baseInput, now).rejectionReason).toBe(
      'model_unavailable'
    );

    // context_window_exceeded & max_output_exceeded
    const hugePrompt = 'token '.repeat(200_000);
    expect(
      executeSimulatedAiRequest(
        core,
        { ...baseInput, payload: { userPrompt: hugePrompt } },
        now
      ).rejectionReason
    ).toBe('context_window_exceeded');
    expect(
      executeSimulatedAiRequest(core, { ...baseInput, desiredOutputTokens: 25_000 }, now)
        .rejectionReason
    ).toBe('max_output_exceeded');

    // concurrency_limit_reached
    const fullConc = {
      ...core,
      accounts: {
        ...core.accounts,
        [DEFAULT_ACCOUNT_ID]: {
          ...core.accounts[DEFAULT_ACCOUNT_ID],
          activeConcurrency: core.accounts[DEFAULT_ACCOUNT_ID].maxConcurrency,
        },
      },
    };
    expect(executeSimulatedAiRequest(fullConc, baseInput, now).rejectionReason).toBe(
      'concurrency_limit_reached'
    );

    // rpm_limit_exceeded & tpm_limit_exceeded
    const rpmLimit = Math.min(
      core.models[baseInput.modelId].rpmLimit,
      core.subscriptions?.[DEFAULT_SUBSCRIPTION_ID]?.entitlements.rpmLimit ?? 80
    );
    const rpmSaturated = {
      ...core,
      rateEvents: {
        [DEFAULT_ACCOUNT_ID]: Array.from({ length: rpmLimit }, (_, i) => ({
          timestamp: now - i * 500,
          tokens: 100,
        })),
      },
    };
    expect(executeSimulatedAiRequest(rpmSaturated, baseInput, now).rejectionReason).toBe(
      'rpm_limit_exceeded'
    );

    const tpmLimit = Math.min(
      core.models[baseInput.modelId].tpmLimit,
      core.subscriptions?.[DEFAULT_SUBSCRIPTION_ID]?.entitlements.tpmLimit ?? 600_000
    );
    const tpmSaturated = {
      ...core,
      rateEvents: {
        [DEFAULT_ACCOUNT_ID]: [{ timestamp: now - 5_000, tokens: tpmLimit }],
      },
    };
    expect(executeSimulatedAiRequest(tpmSaturated, baseInput, now).rejectionReason).toBe(
      'tpm_limit_exceeded'
    );

    // budget_limit_exceeded
    const tightBudget = {
      ...core,
      accounts: {
        ...core.accounts,
        [DEFAULT_ACCOUNT_ID]: {
          ...core.accounts[DEFAULT_ACCOUNT_ID],
          budget: { monthlyBudgetUsd: 1.0, spentThisPeriodUsd: 1.0 },
        },
      },
    };
    expect(executeSimulatedAiRequest(tightBudget, baseInput, now).rejectionReason).toBe(
      'budget_limit_exceeded'
    );

    // duplicate_request_id blocks double subtraction
    const first = executeSimulatedAiRequest(
      core,
      { ...baseInput, requestId: 'idem_123' },
      now
    );
    expect(first.accepted).toBe(true);
    const sessionAfterFirst =
      first.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens;
    const dup = executeSimulatedAiRequest(
      first.core,
      { ...baseInput, requestId: 'idem_123' },
      now + 100
    );
    expect(dup.accepted).toBe(false);
    expect(dup.rejectionReason).toBe('duplicate_request_id');
    expect(dup.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens).toBe(
      sessionAfterFirst
    );
  });

  it('reconciles atomic reserve -> complete (surplus refund & overrun detection) and reserve -> release cleanly', () => {
    const now = Date.UTC(2026, 5, 1, 12, 0, 0);
    const core = createDefaultAiCoreState(now, 'starter', 'UTC');
    const initialSess = core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens;
    const initialWeek = core.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens;

    const reqInput = {
      requestId: 'res_refund_1',
      accountId: DEFAULT_ACCOUNT_ID,
      modelId: 'openai/gpt-4o-mini',
      requestType: 'ai_sprint',
      payload: { userPrompt: 'Refactor controller' },
      desiredOutputTokens: 1_000,
    };

    // 1) Reserve -> Complete with LOWER actual usage refunds surplus
    const reserved = reserveRequest(core, reqInput, now);
    expect(reserved.accepted).toBe(true);
    expect(reserved.core.accounts[DEFAULT_ACCOUNT_ID].activeConcurrency).toBe(1);
    expect(reserved.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens).toBe(
      initialSess - reserved.estimatedUsage.totalTokens
    );

    const smallerActual = {
      ...reserved.estimatedUsage,
      outputTokens: 300,
      totalTokens: reserved.estimatedUsage.inputTokens + 300,
    };
    const completed = completeReservation(
      reserved.core,
      reserved.reservation!.reservationId,
      smallerActual,
      reqInput,
      now + 500
    );
    expect(completed.record.overrunDetected).toBe(false);
    expect(completed.core.accounts[DEFAULT_ACCOUNT_ID].activeConcurrency).toBe(0);
    expect(completed.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens).toBe(
      initialSess - smallerActual.totalTokens
    );
    expect(completed.core.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens).toBe(
      initialWeek - smallerActual.totalTokens
    );

    // 2) Reserve -> Complete with HIGHER provider overrun marks overrunDetected & deducts extra delta
    const overrunInput = { ...reqInput, requestId: 'res_overrun_2' };
    const r2 = reserveRequest(completed.core, overrunInput, now + 1_000);
    const beforeSess = r2.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens;
    const biggerActual = {
      ...r2.estimatedUsage,
      outputTokens: r2.estimatedUsage.outputTokens + 250,
      totalTokens: r2.estimatedUsage.totalTokens + 250,
    };
    const c2 = completeReservation(
      r2.core,
      r2.reservation!.reservationId,
      biggerActual,
      overrunInput,
      now + 1_500,
      { measurementMethod: 'provider_reported', rawProviderUsageMetadata: { total: biggerActual.totalTokens } }
    );
    expect(c2.record.overrunDetected).toBe(true);
    expect(c2.record.measurementMethod).toBe('provider_reported');
    expect(c2.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens).toBe(
      beforeSess - 250
    );

    // 3) Reserve -> Release on failed/timed_out refunds 100% of reserved tokens and clears concurrency
    const releaseInput = { ...reqInput, requestId: 'res_fail_3' };
    const sessBeforeFail = c2.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens;
    const weekBeforeFail = c2.core.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens;
    const r3 = reserveRequest(c2.core, releaseInput, now + 2_000);
    const rel = releaseReservation(
      r3.core,
      r3.reservation!.reservationId,
      'timed_out',
      'upstream timeout',
      releaseInput,
      now + 2_500
    );
    expect(rel.record.status).toBe('timed_out');
    expect(rel.record.cost).toBe(0);
    expect(rel.core.accounts[DEFAULT_ACCOUNT_ID].activeConcurrency).toBe(0);
    expect(rel.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens).toBe(
      sessBeforeFail
    );
    expect(rel.core.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens).toBe(
      weekBeforeFail
    );
  });
});
