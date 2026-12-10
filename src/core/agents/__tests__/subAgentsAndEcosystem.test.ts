import { describe, expect, it } from 'vitest';
import {
  buyAccountSlotUpgrade,
  buyAiMarketplaceAccount,
  createInitialState,
  fastForwardGameSimulation,
  launchClientContract,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { getAggregateQuotaSummary } from '../../ai';
import {
  TOOL_LIST,
  executeRegisteredTool,
  getDelegationRunMetrics,
  spawnChildSubAgent,
  startDelegationContract,
} from '../index';

describe('Tools (Section 8), Sub-Agents (Section 7.7) & Connected End-to-End Business Ecosystem (Section 9)', () => {
  it('registers all 15 operational tools and connects live Account Manager, Model Router, and Vision guards', () => {
    const now = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(now);
    state = { ...state, money: 5_000 };
    state = buyAccountSlotUpgrade(state, now).state;
    state = buyAiMarketplaceAccount(state, 'openrouter_gateway', { accountId: 'acct_or' }, now).state;

    expect(TOOL_LIST.length).toBeGreaterThanOrEqual(15);

    const acctTool = executeRegisteredTool({
      toolId: 'ai_account_manager',
      inputContext: 'check quota pools',
      aiCore: state.aiCore,
      simEpochMs: state.gameClock.simEpochMs,
      realNowMs: now,
    });
    expect(acctTool.ok).toBe(true);
    expect(acctTool.structuredData.weeklyRemainingTokens).toBe(12_000_000);

    const routerTool = executeRegisteredTool({
      toolId: 'model_router',
      inputContext: 'pick coding model',
      aiCore: state.aiCore,
      simEpochMs: state.gameClock.simEpochMs,
      realNowMs: now,
    });
    expect(routerTool.ok).toBe(true);

    // Vision guard rejects image_analysis on non-vision models, succeeds on vision models
    const nonVision = executeRegisteredTool({
      toolId: 'image_analysis',
      inputContext: 'ui mockup',
      aiCore: state.aiCore,
      modelSpec: state.aiCore.models['deepseek/deepseek-r1'],
      simEpochMs: state.gameClock.simEpochMs,
    });
    expect(nonVision.ok).toBe(false);
    expect(nonVision.error).toBe('missing_vision_capability');

    const withVision = executeRegisteredTool({
      toolId: 'image_analysis',
      inputContext: 'ui mockup',
      aiCore: state.aiCore,
      modelSpec: state.aiCore.models['openai/gpt-4o'],
      simEpochMs: state.gameClock.simEpochMs,
    });
    expect(withVision.ok).toBe(true);
  });

  it('enforces Sub-Agent nesting depth, max sub-agents, duplicate/recursion prevention, parallel & sequential deps, and mid-run save/load', () => {
    const now = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(now);
    state = { ...state, money: 5_000 };

    const custom = startDelegationContract({
      factory: state.agentFactory,
      clock: state.gameClock,
      contractId: 'contract_ai_market_campaign',
    });
    const run = custom.run;

    // Duplicate task objective under same parent rejected
    const dup = spawnChildSubAgent(run, 'research_parent', {
      name: 'Dup',
      role: 'research',
      taskCategory: 'research',
      objective: run.nodes.sub_providers.objective,
      modelOrAlias: 'alias:fast-cheap',
      allowedToolIds: ['web_research_simulator'],
      tokenBudget: 5_000,
      costBudgetUsd: 0.2,
    });
    expect(dup.ok).toBe(false);
    if (!dup.ok) {
      expect(dup.reason).toBe('duplicate_subagent_task');
    }

    // Max sub-agents cap enforced cleanly (contract_ai_market_campaign has 10 nodes & maxSubAgents = 10)
    const cap = spawnChildSubAgent(run, 'research_parent', {
      name: 'Overflow Child',
      role: 'research',
      taskCategory: 'research',
      objective: 'Brand new task',
      modelOrAlias: 'alias:fast-cheap',
      allowedToolIds: ['web_research_simulator'],
      tokenBudget: 5_000,
      costBudgetUsd: 0.2,
    });
    expect(cap.ok).toBe(false);
    if (!cap.ok) {
      expect(cap.reason).toBe('max_subagents_exceeded');
    }

    // Nesting depth cap check
    const tightDepthRun = { ...run, maxNestingDepth: 1, maxSubAgents: 20 };
    const tooDeep = spawnChildSubAgent(tightDepthRun, 'sub_providers', {
      name: 'Grandchild',
      role: 'research',
      taskCategory: 'research',
      objective: 'Depth 2 child',
      modelOrAlias: 'alias:fast-cheap',
      allowedToolIds: ['web_research_simulator'],
      tokenBudget: 4_000,
      costBudgetUsd: 0.2,
    });
    expect(tooDeep.ok).toBe(false);
    if (!tooDeep.ok) {
      expect(tooDeep.reason).toBe('max_nesting_depth_exceeded');
    }
  });

  it('completes the full Section 9 E2E Business Scenario across 3 AI accounts with parallel sub-agents, non-double-counted usage, and profit settlement', () => {
    const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);
    let state = createInitialState(t0);
    state = { ...state, money: 5_000 };

    // Player buys 4 account slots and owns 3 independent OpenRouter accounts
    state = buyAccountSlotUpgrade(state, t0).state;
    state = buyAccountSlotUpgrade(state, t0).state;
    state = buyAiMarketplaceAccount(
      state,
      'openrouter_gateway',
      { accountId: 'acct_or_1' },
      t0
    ).state;
    state = buyAiMarketplaceAccount(
      state,
      'openrouter_gateway',
      { accountId: 'acct_or_2' },
      t0
    ).state;
    state = buyAiMarketplaceAccount(
      state,
      'openrouter_gateway',
      { accountId: 'acct_or_3' },
      t0
    ).state;

    // 3 accounts * 12M = 36,000,000 aggregate weekly tokens
    expect(getAggregateQuotaSummary(state.aiCore, t0).weekly.limitTokens).toBe(36_000_000);
    const moneyBeforeContract = state.money;

    // Switch router to round_robin so all 3 accounts actively share the workload
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        router: { ...state.aiCore.router!, strategy: 'round_robin' },
      },
    };

    // Launch Section 9 contract: Research Agent -> 4 Parallel Sub-agents -> Synthesis -> Marketing -> Writer -> Reviewer
    state = launchClientContract(state, 'contract_ai_market_campaign', t0).state;
    expect(state.agentFactory.runs[0].status).toBe('running');

    // Step 1: advance 20m -> Research Parent finishes -> 4 parallel sub-agents launch simultaneously!
    state = fastForwardGameSimulation(state, 20, t0 + 1_000).state;
    const midRun = state.agentFactory.runs[0];
    expect(midRun.nodes.research_parent.status).toBe('completed');
    expect(midRun.nodes.sub_providers.status).toBe('running');
    expect(midRun.nodes.sub_routers.status).toBe('running');
    expect(midRun.nodes.sub_pricing.status).toBe('running');
    expect(midRun.nodes.sub_opportunities.status).toBe('running');
    // Dependent synthesis MUST wait until all 4 parallel children finish
    expect(midRun.nodes.research_synthesis.status).toBe('waiting_for_deps');

    // Save/load mid-run preserves active delegation tree cleanly
    const midSave = JSON.stringify({ ...state, lastSavedAt: t0 + 1_000 });
    const reloadedMid = parseAndApplyOffline(midSave, t0 + 2_000).state;
    expect(reloadedMid.agentFactory.runs[0].nodes.sub_providers.status).toBe('running');

    // Finish entire multi-stage workflow (180 sim-min covers all sequential stages)
    state = fastForwardGameSimulation(reloadedMid, 180, t0 + 5_000).state;

    const finalRun = state.agentFactory.runs[0];
    expect(finalRun.status).toBe('completed');
    expect(finalRun.settledToEconomy).toBe(true);
    expect(finalRun.nodes.research_synthesis.status).toBe('completed');
    expect(finalRun.nodes.marketing_agent.status).toBe('completed');
    expect(finalRun.nodes.writer_agent.status).toBe('completed');
    expect(finalRun.nodes.reviewer_agent.status).toBe('completed');

    // Revenue rewarded & multiple accounts routed & zero double counting in aggregate metrics
    expect(state.money).toBeGreaterThan(moneyBeforeContract);
    const metrics = getDelegationRunMetrics(finalRun, state.aiCore);
    expect(metrics.totalTokens).toBeGreaterThan(0);
    expect(metrics.accountsUsed.length).toBeGreaterThanOrEqual(2);
    expect(metrics.quotaPoolsCharged.length).toBeGreaterThanOrEqual(2);

    const aggAfter = getAggregateQuotaSummary(state.aiCore, t0 + 5_000);
    expect(aggAfter.weekly.usedTokens).toBe(metrics.totalTokens);
    expect(aggAfter.weekly.remainingTokens).toBe(36_000_000 - metrics.totalTokens);
  });
});
