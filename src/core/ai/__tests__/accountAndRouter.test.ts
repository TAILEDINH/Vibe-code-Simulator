import { describe, expect, it } from 'vitest';
import {
  advanceDay,
  buyAccountSlotUpgrade,
  buyAiMarketplaceAccount,
  createInitialState,
  removeAiAccountAction,
  setAccountPriorityAction,
  setAccountRoutingAction,
  setAiRouterStrategyAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  getAccountIndividualUsageStats,
  getActiveOwnedAccounts,
  getAggregateQuotaSummary,
  selectAndExecuteRoute,
} from '../index';

describe('AI Account Manager (Section 4.6) & Multi-Account Router (Section 5)', () => {
  it('allows unlimited multi-provider and same-provider accounts without slot upgrades or Router unlock and deduplicates shared pools', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0);
    state = { ...state, money: 5_000 };

    // Starts with 0 owned accounts and unlimited slot capacity (no arbitrary cap)
    expect(getActiveOwnedAccounts(state.aiCore)).toHaveLength(0);
    expect(state.aiCore.accountSlots?.currentCapacity).toBeGreaterThanOrEqual(999);
    expect(state.aiCore.router?.unlocked).toBe(false);
    expect(getAggregateQuotaSummary(state.aiCore, t0).weekly.limitTokens).toBe(0);

    // Purchase independent OpenAI Pro account (+8M weekly) WITHOUT buying slots or unlocking Router
    state = buyAiMarketplaceAccount(state, 'openai_plus_seat', undefined, t0).state;
    expect(getActiveOwnedAccounts(state.aiCore)).toHaveLength(1);
    expect(getAggregateQuotaSummary(state.aiCore, t0).weekly.limitTokens).toBe(8_000_000);

    // Add 2nd independent Anthropic account (+12M -> 20M)
    const boughtAnthropic = buyAiMarketplaceAccount(
      state,
      'anthropic_pro_seat',
      { accountId: 'acct_claude_team' },
      t0
    );
    state = boughtAnthropic.state;
    expect(getAggregateQuotaSummary(state.aiCore, t0).weekly.limitTokens).toBe(20_000_000);

    // Add 3rd account sharing Anthropic pool (sharedWithAccountId: 'acct_claude_team')
    // Must stay at 20,000,000 total weekly limit (NO double counting!)
    state = buyAiMarketplaceAccount(
      state,
      'anthropic_pro_seat',
      { accountId: 'acct_claude_shared_seat', sharedWithAccountId: 'acct_claude_team' },
      t0
    ).state;
    expect(getActiveOwnedAccounts(state.aiCore)).toHaveLength(3);
    expect(getAggregateQuotaSummary(state.aiCore, t0).weekly.limitTokens).toBe(20_000_000);
    expect(getAggregateQuotaSummary(state.aiCore, t0).weekly.uniquePoolCount).toBe(2);
  });

  it('tracks individual history, toggles routing, charges weekly recurring fees, preserves history on removal, and persists across reload', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0);
    state = { ...state, money: 5_000 };
    state = buyAccountSlotUpgrade(state, t0).state; // 2 slots
    state = buyAiMarketplaceAccount(
      state,
      'deepseek_value_pool',
      { accountId: 'acct_ds_1' },
      t0
    ).state;

    // Run request through acct_ds_1
    const r = selectAndExecuteRoute(
      state.aiCore,
      {
        modelOrAlias: 'deepseek/deepseek-chat-v3',
        requestType: 'coding_task',
        payload: { userPrompt: 'Write fast JSON parser' },
        desiredOutputTokens: 1_500,
      },
      t0
    );
    expect(r.accepted).toBe(true);
    expect(r.decision.selectedAccountId).toBe('acct_ds_1');
    state = { ...state, aiCore: r.core };

    expect(getAccountIndividualUsageStats(state.aiCore, 'acct_ds_1').completedRequests).toBe(1);

    // Disable routing on acct_ds_1 -> no eligible account remains (primary has plan='none')
    state = setAccountRoutingAction(state, 'acct_ds_1', false);
    const blocked = selectAndExecuteRoute(
      state.aiCore,
      {
        modelOrAlias: 'deepseek/deepseek-chat-v3',
        requestType: 'coding_task',
        payload: { userPrompt: 'Should fail while disabled' },
        desiredOutputTokens: 500,
      },
      t0 + 1_000
    );
    expect(blocked.accepted).toBe(false);
    state = { ...state, aiCore: blocked.core };

    // Re-enable -> weekly recurring fee deducted on week transition
    state = setAccountRoutingAction(state, 'acct_ds_1', true);
    state = setAccountPriorityAction(state, 'acct_ds_1', 1);
    for (let i = 0; i < 7; i += 1) {
      state = advanceDay(state, t0 + (i + 1) * 86_400_000).state;
    }
    expect(state.lastWeeklyExpensesPaid).toBeGreaterThanOrEqual(235);

    // Remove acct_ds_1 -> 0 active accounts left while immutable ledger history remains!
    state = removeAiAccountAction(state, 'acct_ds_1', t0 + 10_000).state;
    expect(getActiveOwnedAccounts(state.aiCore)).toHaveLength(0);
    expect(getAccountIndividualUsageStats(state.aiCore, 'acct_ds_1').completedRequests).toBe(1);

    // Save/load preserves full account & decision state
    const reloaded = parseAndApplyOffline(JSON.stringify(state), t0 + 20_000).state;
    expect(reloaded.aiCore.accounts.acct_ds_1.removedAt).toBeTruthy();
    expect(reloaded.aiCore.router?.history.length).toBeGreaterThanOrEqual(2);
  });

  it('implements Section 5.3 Quota-Aware Routing, Fallback across A (0.5M) -> B (5M) -> C (8M), Round-Robin, Cost-Aware, Task-Based & Manual', () => {
    const t0 = Date.UTC(2026, 5, 1, 10, 0, 0);
    let state = createInitialState(t0);
    state = { ...state, money: 5_000 };
    // Expand to 4 slots and purchase 3 OpenRouter accounts (A, B, C)
    state = buyAccountSlotUpgrade(state, t0).state;
    state = buyAccountSlotUpgrade(state, t0).state;
    state = buyAiMarketplaceAccount(state, 'openrouter_gateway', { accountId: 'acct_A', priority: 1 }, t0).state;
    state = buyAiMarketplaceAccount(state, 'openrouter_gateway', { accountId: 'acct_B', priority: 2 }, t0).state;
    state = buyAiMarketplaceAccount(state, 'openrouter_gateway', { accountId: 'acct_C', priority: 3 }, t0).state;

    // Set Section 5.3 conditions:
    // Account A: 8M limit, 50k remaining (cannot fit a 100k request!)
    // Account B: 8M limit, 5M remaining
    // Account C: 8M limit, 8M remaining
    const poolA = state.aiCore.accounts.acct_A.weeklyPoolId;
    const poolB = state.aiCore.accounts.acct_B.weeklyPoolId;
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        weeklyPools: {
          ...state.aiCore.weeklyPools,
          [poolA]: {
            ...state.aiCore.weeklyPools[poolA],
            limitTokens: 8_000_000,
            maxTokens: 8_000_000,
            usedTokens: 7_950_000,
            remainingTokens: 50_000,
          },
          [poolB]: {
            ...state.aiCore.weeklyPools[poolB],
            limitTokens: 8_000_000,
            maxTokens: 8_000_000,
            usedTokens: 3_000_000,
            remainingTokens: 5_000_000,
          },
        },
      },
    };

    // Priority/Fallback strategy: priority #1 (acct_A) lacks tokens for massive output -> falls back to priority #2 (acct_B)
    state = setAiRouterStrategyAction(state, 'fallback');
    const hugePrompt = 'code '.repeat(40_000); // ~55k+ input tokens > acct_A remaining 50k
    const fbRes = selectAndExecuteRoute(
      state.aiCore,
      {
        modelOrAlias: 'google/gemini-2.5-pro',
        taskCategory: 'coding',
        requestType: 'large_refactor',
        payload: { userPrompt: hugePrompt },
        desiredOutputTokens: 15_000,
      },
      t0
    );
    expect(fbRes.accepted).toBe(true);
    expect(fbRes.decision.selectedAccountId).toBe('acct_B');
    expect(fbRes.decision.fallbackTriggered).toBe(true);
    expect(fbRes.decision.fallbackFromAccountId).toBe('acct_A');

    // Quota-aware selects highest remaining balance (acct_C with 8M)
    state = { ...state, aiCore: setAiRouterStrategyAction(state, 'quota_aware').aiCore };
    const qaRes = selectAndExecuteRoute(
      state.aiCore,
      {
        modelOrAlias: 'openai/gpt-5',
        requestType: 'q_aware',
        payload: { userPrompt: 'Check remaining quota route' },
        desiredOutputTokens: 1_000,
      },
      t0 + 2_000
    );
    expect(qaRes.accepted).toBe(true);
    expect(qaRes.decision.selectedAccountId).toBe('acct_C');

    // Round-robin distributes across eligible accounts sequentially
    let rrCore = setAiRouterStrategyAction({ ...state, aiCore: qaRes.core }, 'round_robin').aiCore;
    const picks: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      const r = selectAndExecuteRoute(
        rrCore,
        {
          modelOrAlias: 'openai/gpt-4.1-mini',
          requestType: 'rr',
          payload: { userPrompt: `Ping ${i}` },
          desiredOutputTokens: 300,
        },
        t0 + 10_000 + i * 2_000
      );
      picks.push(r.decision.selectedAccountId!);
      rrCore = r.core;
    }
    expect(new Set(picks).size).toBe(3);

    // Task-based alias resolution selects strong coding model & Cost-aware selects cheapest
    const tbCore = setAiRouterStrategyAction(state, 'task_based').aiCore;
    const tbRes = selectAndExecuteRoute(
      tbCore,
      {
        modelOrAlias: 'alias:coding-best',
        taskCategory: 'coding',
        requestType: 'tb',
        payload: { userPrompt: 'Optimize SQL query' },
        desiredOutputTokens: 800,
      },
      t0 + 20_000
    );
    expect(tbRes.accepted).toBe(true);
    expect(tbRes.decision.selectedModelId).toBeTruthy();

    const caCore = setAiRouterStrategyAction(state, 'cost_aware').aiCore;
    const caRes = selectAndExecuteRoute(
      caCore,
      {
        modelOrAlias: 'alias:fast-cheap',
        taskCategory: 'fast_utility',
        requestType: 'ca',
        payload: { userPrompt: 'Classify intent' },
        desiredOutputTokens: 200,
      },
      t0 + 25_000
    );
    expect(caRes.accepted).toBe(true);

    // Manual override uses requested manual account exclusively
    const manCore = setAiRouterStrategyAction(state, 'manual', {
      manualAccountId: 'acct_B',
      manualModelId: 'anthropic/claude-haiku-4.5',
    }).aiCore;
    const manRes = selectAndExecuteRoute(
      manCore,
      {
        modelOrAlias: 'openai/gpt-5',
        requestType: 'man',
        payload: { userPrompt: 'Manual pin test' },
        desiredOutputTokens: 200,
      },
      t0 + 30_000
    );
    expect(manRes.accepted).toBe(true);
    expect(manRes.decision.selectedAccountId).toBe('acct_B');
    expect(manRes.decision.selectedModelId).toBe('anthropic/claude-haiku-4.5');
  });
});
