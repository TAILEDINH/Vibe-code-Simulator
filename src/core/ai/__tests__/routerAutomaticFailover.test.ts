import { describe, expect, it } from 'vitest';
import {
  SUBSCRIPTION_PLAN_REGISTRY,
  evaluateRouterDiagnostics,
  getAccountCanonicalStatus,
  getAccountQuotaStatus,
  getAccountsByProvider,
  getEffectiveQuotaClockMs,
  isRouterAutomatic,
  selectAndExecuteRoute,
} from '..';
import {
  buyProviderSubscriptionAction,
  createInitialState,
  fastForwardGameSimulation,
  launchStudioProjectAction,
  setAiRouterEnabledAction,
  setAiRouterFallbackOrderAction,
  setAiRouterStrategyAction,
  setProjectManualAccountOverrideAction,
  tickGameSimulation,
  topUpApiAccountCreditsAction,
  unlockAiRouterAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { type ProjectSetupConfig, STUDIO_IDEA_CATALOG } from '../../projects';
import type { GameState } from '../../../types/game';

function makeProjectSetup(
  ideaIdx: number,
  overrides: Partial<ProjectSetupConfig> & {
    providerId: string;
    accountId: string;
    subscriptionInstanceId: string;
    mainModelId: string;
  }
): ProjectSetupConfig {
  const idea = STUDIO_IDEA_CATALOG[ideaIdx] ?? STUDIO_IDEA_CATALOG[0];
  return {
    ideaId: idea.id,
    title: overrides.title ?? idea.title,
    category: idea.category,
    vision: idea.concept,
    targetAudience: idea.targetAudience,
    mainProblem: idea.mainProblem,
    coreFeatures: idea.defaultFeatures,
    visualDirection: idea.designDirections[0].label,
    priority: 'balanced',
    scope: 'mvp',
    qualityTarget: 75,
    deadlineDays: 5,
    budgetUsd: 0,
    fallbackModelId: null,
    useRouterPolicy: false,
    autonomyMode: 'autonomous',
    teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa'],
    ...overrides,
  };
}

function drainSessionPool(state: GameState, accountId: string, leaveRemaining = 500): GameState {
  const acct = state.aiCore.accounts[accountId];
  const pool = state.aiCore.sessionPools[acct.sessionPoolId];
  const nowMs = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);
  const used = Math.max(0, pool.limitTokens - leaveRemaining);
  const rem = Math.max(0, pool.limitTokens - used);
  const resetAt = nowMs + 4 * 3_600_000;
  return {
    ...state,
    aiCore: {
      ...state.aiCore,
      sessionPools: {
        ...state.aiCore.sessionPools,
        [pool.id]: {
          ...pool,
          usedTokens: used,
          reservedTokens: 0,
          remainingTokens: rem,
          quotaUsed: used,
          quotaRemaining: rem,
          status: rem <= 0 ? 'exhausted' : 'active',
          sessionStartedAt: nowMs - 60_000,
          sessionResetAt: resetAt,
          resetAt,
        },
      },
    },
  };
}

function drainPaygCredits(state: GameState, accountId: string, remainingUsd = 0.0001): GameState {
  const acct = state.aiCore.accounts[accountId];
  return {
    ...state,
    aiCore: {
      ...state.aiCore,
      accounts: {
        ...state.aiCore.accounts,
        [accountId]: {
          ...acct,
          budget: {
            ...acct.budget,
            prepaidCreditBalanceUsd: remainingUsd,
            reservedSpendUsd: 0,
          },
        },
      },
    },
  };
}

describe('AI Router Authoritative Automatic Failover & Recovery (Scenarios A–H)', () => {
  it('Scenario A: Basic automatic failover switches from exhausted Account #1 to Account #2 seamlessly (even for projects started BEFORE Router was unlocked)', () => {
    const t0 = Date.UTC(2026, 6, 1, 9, 0, 0);
    let state: GameState = { ...createInitialState(t0, 'en'), money: 25_000 };

    // Buy 3 Anthropic Pro accounts (matches real screenshot setup!)
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 100).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 200).state;

    const accts = getAccountsByProvider(state.aiCore).anthropic ?? [];
    expect(accts).toHaveLength(3);
    const [acct1, acct2, acct3] = accts;

    // Start project BEFORE unlocking Router (useRouterPolicy starts false — exact root cause!)
    const launch = launchStudioProjectAction(
      state,
      makeProjectSetup(0, {
        title: 'Failover SaaS App',
        providerId: 'anthropic',
        accountId: acct1.id,
        subscriptionInstanceId: acct1.subscriptionInstanceId!,
        mainModelId: 'anthropic/claude-sonnet-4.5',
        useRouterPolicy: false,
      }),
      t0 + 300
    );
    expect(launch.error).toBeUndefined();
    state = launch.state;
    expect(state.studioProjects[0].useRouterPolicy).toBe(false);

    // Unlock & configure Router AFTER project is already running
    const unlockRes = unlockAiRouterAction(state, t0 + 400);
    expect(unlockRes.error).toBeUndefined();
    state = unlockRes.state;
    state = setAiRouterStrategyAction(state, 'priority', undefined, t0 + 450);
    state = setAiRouterFallbackOrderAction(state, [acct1.id, acct2.id, acct3.id], t0 + 460);
    expect(isRouterAutomatic(state.aiCore)).toBe(true);

    // Exhaust Account #1 5h quota completely while Account #2 and #3 remain full
    state = drainSessionPool(state, acct1.id, 100);

    // Advance simulation — Router MUST automatically switch to Account #2 WITHOUT pausing the project!
    const ff = fastForwardGameSimulation(state, 45, t0 + 5000);
    state = ff.state;

    const proj = state.studioProjects[0];
    expect(proj.state).not.toBe('waiting_for_resources');
    expect(proj.pauseInfo).toBeNull();
    expect(proj.accountId).toBe(acct2.id);
    expect(proj.providerId).toBe('anthropic');
    expect(proj.mainModelId).toBe('anthropic/claude-sonnet-4.5');

    // Verify Account #2 actually received real token usage & ledger records
    const acct2Usage = state.aiCore.ledger.filter(
      (r) => r.accountId === acct2.id && (r.status === 'completed' || r.status === 'executing')
    );
    expect(acct2Usage.length).toBeGreaterThan(0);

    // Verify Router history logged the automatic failover cleanly (zero raw snake_case codes in explanation)
    const fallbackDec = state.aiCore.router!.history.find((h) => h.fallbackTriggered);
    expect(fallbackDec).toBeDefined();
    expect(fallbackDec?.selectedAccountId).toBe(acct2.id);
    expect(fallbackDec?.fallbackFromAccountId).toBe(acct1.id);
    expect(fallbackDec?.explanation).not.toMatch(/session_quota_exhausted|weekly_quota_exhausted/);

    // Verify live Router diagnostics accurately reflect Active/Standby/Skipped roles
    const diag = evaluateRouterDiagnostics(
      state.aiCore,
      getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs)
    );
    expect(diag.status).toBe('active');
    expect(diag.eligibleAccountsCount).toBe(2);
    expect(diag.lastSwitch?.toAccountId).toBe(acct2.id);
    const diag1 = diag.accounts.find((a) => a.accountId === acct1.id);
    const diag2 = diag.accounts.find((a) => a.accountId === acct2.id);
    const diag3 = diag.accounts.find((a) => a.accountId === acct3.id);
    expect(diag1?.routerRole).toBe('skipped');
    expect(diag2?.routerRole).toBe('active');
    expect(diag3?.routerRole).toBe('standby');
  });

  it('Scenario B: Multiple exhausted accounts (#1 and #2 exhausted) automatically skip to Account #3 and resume even if project was previously paused', () => {
    const t0 = Date.UTC(2026, 6, 2, 9, 0, 0);
    let state: GameState = { ...createInitialState(t0, 'en'), money: 25_000 };

    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 100).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 200).state;
    const [acct1, acct2, acct3] = getAccountsByProvider(state.aiCore).anthropic ?? [];

    // Launch project on Account #1 while Router is still locked, exhaust #1 & #2 so it pauses
    const launch = launchStudioProjectAction(
      state,
      makeProjectSetup(0, {
        title: 'Multi-Account Cascade',
        providerId: 'anthropic',
        accountId: acct1.id,
        subscriptionInstanceId: acct1.subscriptionInstanceId!,
        mainModelId: 'anthropic/claude-sonnet-4.5',
        useRouterPolicy: false,
      }),
      t0 + 300
    );
    expect(launch.error).toBeUndefined();
    state = launch.state;
    state = drainSessionPool(state, acct1.id, 100);
    state = drainSessionPool(state, acct2.id, 100);

    // Tick while Router is still locked -> project genuinely pauses on Account #1
    state = fastForwardGameSimulation(state, 30, t0 + 1000).state;
    expect(state.studioProjects[0].state).toBe('waiting_for_resources');
    expect(state.studioProjects[0].accountId).toBe(acct1.id);

    // Now unlock Router! It must IMMEDIATELY skip exhausted #1 and #2 and resume on #3!
    state = unlockAiRouterAction(state, t0 + 2000).state;
    expect(state.studioProjects[0].state).not.toBe('waiting_for_resources');
    expect(state.studioProjects[0].accountId).toBe(acct3.id);
    expect(state.studioProjects[0].pauseInfo).toBeNull();

    // Advance and confirm execution proceeds on Account #3
    state = fastForwardGameSimulation(state, 35, t0 + 3000).state;
    const acct3Ledger = state.aiCore.ledger.filter(
      (r) => r.accountId === acct3.id && (r.status === 'completed' || r.status === 'executing')
    );
    expect(acct3Ledger.length).toBeGreaterThan(0);
  });

  it('Scenario C: All eligible accounts exhausted -> enters waiting state with checked accounts count & earliest reset, no infinite retry loop, and auto-resumes when first account resets', () => {
    const t0 = Date.UTC(2026, 6, 3, 9, 0, 0);
    let state: GameState = { ...createInitialState(t0, 'en'), money: 25_000 };

    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 100).state;
    const [acct1, acct2] = getAccountsByProvider(state.aiCore).anthropic ?? [];

    state = unlockAiRouterAction(state, t0 + 200).state;
    const launch = launchStudioProjectAction(
      state,
      makeProjectSetup(0, {
        title: 'All Accounts Exhausted App',
        providerId: 'anthropic',
        accountId: acct1.id,
        subscriptionInstanceId: acct1.subscriptionInstanceId!,
        mainModelId: 'anthropic/claude-sonnet-4.5',
        useRouterPolicy: true,
      }),
      t0 + 300
    );
    expect(launch.error).toBeUndefined();
    state = launch.state;

    // Drain BOTH accounts, but Account #2 resets sooner (in 45 min) than Account #1 (in 4 hours)
    const nowMs = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);
    state = drainSessionPool(state, acct1.id, 100);
    state = drainSessionPool(state, acct2.id, 100);
    const pool2Id = state.aiCore.accounts[acct2.id].sessionPoolId;
    const soonerResetMs = nowMs + 45 * 60_000;
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [pool2Id]: {
            ...state.aiCore.sessionPools[pool2Id],
            sessionResetAt: soonerResetMs,
            resetAt: soonerResetMs,
          },
        },
      },
    };

    // Advance 15 minutes -> all accounts exhausted -> clean waiting state with checked count = 2 and earliest reset = Account #2
    state = fastForwardGameSimulation(state, 15, t0 + 1000).state;
    const pausedProj = state.studioProjects[0];
    expect(pausedProj.state).toBe('waiting_for_resources');
    expect(pausedProj.pauseInfo?.routerCheckedAccountsCount).toBe(2);
    expect(pausedProj.pauseInfo?.resetAt).toBe(soonerResetMs);
    expect(pausedProj.pauseInfo?.message.toLowerCase()).toContain('checked 2');

    const ledgerCountWhileWaiting = state.aiCore.ledger.length;
    // Tick again before reset -> must NOT spin/spam requests
    state = tickGameSimulation(state, t0 + 1050).state;
    expect(state.aiCore.ledger.length).toBe(ledgerCountWhileWaiting);

    // Advance past Account #2's reset (50 more minutes) -> Router automatically resumes on Account #2 (without waiting 4 hours for Account #1!)
    state = fastForwardGameSimulation(state, 50, t0 + 5000).state;
    const resumedProj = state.studioProjects[0];
    expect(resumedProj.state).not.toBe('waiting_for_resources');
    expect(resumedProj.accountId).toBe(acct2.id);
    expect(
      state.aiCore.ledger.some((r) => r.accountId === acct2.id && (r.status === 'completed' || r.status === 'executing'))
    ).toBe(true);
  });

  it('Scenario D: API prepaid credit exhaustion on Account #1 with full quota switches automatically to Account #2 and identifies credit exhaustion (not quota)', () => {
    const t0 = Date.UTC(2026, 6, 4, 9, 0, 0);
    let state: GameState = { ...createInitialState(t0, 'en'), money: 25_000 };

    // Buy 2 OpenAI PAYG API accounts
    state = buyProviderSubscriptionAction(state, 'openai_api_payg', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'openai_api_payg', undefined, t0 + 100).state;
    const [api1, api2] = getAccountsByProvider(state.aiCore).openai ?? [];
    expect(
      SUBSCRIPTION_PLAN_REGISTRY[state.aiCore.subscriptions[api1.subscriptionInstanceId!].planId]
        .billingModel
    ).toBe('pay_as_you_go_api');
    expect(
      SUBSCRIPTION_PLAN_REGISTRY[state.aiCore.subscriptions[api2.subscriptionInstanceId!].planId]
        .billingModel
    ).toBe('pay_as_you_go_api');

    // Top up Account #2 with $50 prepaid credit; drain Account #1 prepaid credit to $0.0001 while its quota pools remain full
    state = topUpApiAccountCreditsAction(state, api2.id, 50, t0 + 150).state;
    state = drainPaygCredits(state, api1.id, 0.0001);
    state = unlockAiRouterAction(state, t0 + 200).state;
    state = setAiRouterStrategyAction(state, 'priority', undefined, t0 + 210);
    state = setAiRouterFallbackOrderAction(state, [api1.id, api2.id], t0 + 220);

    // Confirm Account #1 still has massive token quota, only prepaid credit is depleted
    const nowMs = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);
    const q1 = getAccountQuotaStatus(state.aiCore, api1.id, nowMs)!;
    expect(q1.fiveHour.quotaRemaining).toBeGreaterThan(1_000_000);
    const canon1 = getAccountCanonicalStatus(state.aiCore, api1.id, nowMs, 10_000, 0.05);
    expect(canon1.blockingReason).toBe('insufficient_prepaid_credits');

    // Route a request preferring Account #1 -> Router MUST automatically switch to Account #2 and classify origin reason as insufficient_prepaid_credits
    const routeRes = selectAndExecuteRoute(
      state.aiCore,
      {
        modelOrAlias: 'openai/gpt-5',
        preferredAccountId: api1.id,
        preferredProviderId: 'openai',
        requestType: 'coding',
        payload: { userPrompt: 'Build billing engine with prepaid credit tracking' },
        desiredOutputTokens: 2_500,
      },
      nowMs
    );

    expect(routeRes.accepted).toBe(true);
    expect(routeRes.decision.fallbackTriggered).toBe(true);
    expect(routeRes.decision.selectedAccountId).toBe(api2.id);
    expect(routeRes.decision.fallbackFromAccountId).toBe(api1.id);
    expect(routeRes.decision.fallbackReason).toBe('insufficient_prepaid_credits');
    expect(routeRes.decision.explanation.toLowerCase()).toContain('prepaid api credit');
    expect(routeRes.decision.explanation.toLowerCase()).not.toContain('quota');
  });

  it('Scenario E: Context-window limit is accurately classified and only switches to a compatible larger-context model when explicitly permitted', () => {
    const t0 = Date.UTC(2026, 6, 5, 9, 0, 0);
    let state: GameState = { ...createInitialState(t0, 'en'), money: 25_000 };

    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    const [openaiAcct] = getAccountsByProvider(state.aiCore).openai ?? [];
    state = unlockAiRouterAction(state, t0 + 100).state;
    const nowMs = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);

    // Construct an oversized prompt (> 135k tokens) that exceeds gpt-4o (128k context)
    // but fits inside gpt-4.1 (1,047,576 context) on the exact same OpenAI account!
    const hugeDoc = 'architecture_spec_line '.repeat(35_000);
    const strictModelRes = selectAndExecuteRoute(
      state.aiCore,
      {
        modelOrAlias: 'openai/gpt-4o',
        preferredAccountId: openaiAcct.id,
        preferredProviderId: 'openai',
        allowModelFallback: false,
        requestType: 'architecture',
        payload: {
          userPrompt: 'Analyze entire monorepo',
          contextDocuments: [hugeDoc],
        },
        desiredOutputTokens: 4_000,
      },
      nowMs
    );
    expect(strictModelRes.accepted).toBe(false);
    expect(strictModelRes.rejectionReason).toBe('context_window_exceeded');
    expect(strictModelRes.decision.explanation.toLowerCase()).toContain('context window');

    // Now allow compatible model fallback -> Router selects larger-context OpenAI model without crossing providers!
    const fallbackRes = selectAndExecuteRoute(
      state.aiCore,
      {
        modelOrAlias: 'openai/gpt-4o',
        preferredAccountId: openaiAcct.id,
        preferredProviderId: 'openai',
        allowModelFallback: true,
        allowCrossProviderFallback: false,
        requestType: 'architecture',
        payload: {
          userPrompt: 'Analyze entire monorepo',
          contextDocuments: [hugeDoc],
        },
        desiredOutputTokens: 4_000,
      },
      nowMs + 1_000
    );
    expect(fallbackRes.accepted).toBe(true);
    expect(fallbackRes.decision.fallbackTriggered).toBe(true);
    expect(fallbackRes.decision.selectedAccountId).toBe(openaiAcct.id);
    expect(fallbackRes.decision.selectedModelId).not.toBe('openai/gpt-4o');
    expect(fallbackRes.decision.selectedModelId?.startsWith('openai/')).toBe(true);
    expect(fallbackRes.decision.fallbackReason).toBe('context_window_exceeded');
  });

  it('Scenario F: Concurrent multi-project routing runs cleanly without duplicate token deduction, pool corruption, or orphaned reservations', () => {
    const t0 = Date.UTC(2026, 6, 6, 9, 0, 0);
    let state: GameState = { ...createInitialState(t0, 'en'), money: 30_000 };

    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 100).state;
    const [acct1, acct2] = getAccountsByProvider(state.aiCore).anthropic ?? [];
    state = unlockAiRouterAction(state, t0 + 200).state;
    state = setAiRouterStrategyAction(state, 'quota_aware', undefined, t0 + 220);

    // Launch 2 concurrent projects starting on Account #1
    const l1 = launchStudioProjectAction(
      state,
      makeProjectSetup(0, {
        title: 'Concurrent Alpha',
        providerId: 'anthropic',
        accountId: acct1.id,
        subscriptionInstanceId: acct1.subscriptionInstanceId!,
        mainModelId: 'anthropic/claude-sonnet-4.5',
        useRouterPolicy: true,
      }),
      t0 + 300
    );
    expect(l1.error).toBeUndefined();
    state = l1.state;
    const l2 = launchStudioProjectAction(
      state,
      makeProjectSetup(1, {
        title: 'Concurrent Beta',
        providerId: 'anthropic',
        accountId: acct1.id,
        subscriptionInstanceId: acct1.subscriptionInstanceId!,
        mainModelId: 'anthropic/claude-sonnet-4.5',
        useRouterPolicy: true,
      }),
      t0 + 400
    );
    expect(l2.error).toBeUndefined();
    state = l2.state;

    // Drain Account #1 so BOTH projects must fail over onto Account #2 concurrently
    state = drainSessionPool(state, acct1.id, 100);
    state = fastForwardGameSimulation(state, 50, t0 + 5000).state;

    // Both projects should progress smoothly without stalling
    expect(state.studioProjects.every((p) => p.state !== 'waiting_for_resources')).toBe(true);
    expect(state.studioProjects.every((p) => p.accountId === acct2.id)).toBe(true);

    // Every requestId in ledger must be unique (zero duplicate execution or double deduction!)
    const ledgerIds = state.aiCore.ledger.map((r) => r.requestId);
    expect(new Set(ledgerIds).size).toBe(ledgerIds.length);

    // No negative pool numbers and pool usedTokens matches accepted ledger charges on Account #2
    const pool2 = state.aiCore.sessionPools[acct2.sessionPoolId];
    expect(pool2.usedTokens).toBeGreaterThan(0);
    expect(pool2.reservedTokens).toBeGreaterThanOrEqual(0);
    const sumLedgerAcct2 = state.aiCore.ledger
      .filter((r) => r.accountId === acct2.id && (r.status === 'completed' || r.status === 'executing'))
      .reduce((s, r) => s + r.usage.totalTokens, 0);
    expect(pool2.usedTokens).toBeGreaterThanOrEqual(sumLedgerAcct2);
  });

  it('Scenario G: Task persistence across save/load after automatic failover keeps Router enabled, active account switched, and zero duplicated progress', () => {
    const t0 = Date.UTC(2026, 6, 7, 9, 0, 0);
    let state: GameState = { ...createInitialState(t0, 'en'), money: 25_000 };

    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 100).state;
    const [acct1, acct2] = getAccountsByProvider(state.aiCore).anthropic ?? [];

    state = unlockAiRouterAction(state, t0 + 200).state;
    const launch = launchStudioProjectAction(
      state,
      makeProjectSetup(0, {
        title: 'Save Load Persistence App',
        providerId: 'anthropic',
        accountId: acct1.id,
        subscriptionInstanceId: acct1.subscriptionInstanceId!,
        mainModelId: 'anthropic/claude-sonnet-4.5',
        useRouterPolicy: true,
      }),
      t0 + 300
    );
    expect(launch.error).toBeUndefined();
    state = launch.state;

    state = drainSessionPool(state, acct1.id, 100);
    state = fastForwardGameSimulation(state, 35, t0 + 3000).state;

    const projBeforeSave = state.studioProjects[0];
    expect(projBeforeSave.accountId).toBe(acct2.id);
    const tokensBeforeSave = projBeforeSave.totalTokensUsed;

    // Serialize & reload via production storage loader
    const rawJson = JSON.stringify(state);
    const loaded = parseAndApplyOffline(rawJson, t0 + 4000);
    expect(loaded).not.toBeNull();
    const reloaded = loaded!.state;

    expect(isRouterAutomatic(reloaded.aiCore)).toBe(true);
    expect(reloaded.studioProjects[0].accountId).toBe(acct2.id);
    expect(reloaded.studioProjects[0].totalTokensUsed).toBeGreaterThanOrEqual(tokensBeforeSave);
    expect(reloaded.aiCore.router!.history.some((h) => h.fallbackTriggered)).toBe(true);

    // Continue running after reload -> stays on Account #2 with no duplicate requests
    const afterReload = fastForwardGameSimulation(reloaded, 30, t0 + 8000).state;
    expect(afterReload.studioProjects[0].state).not.toBe('waiting_for_resources');
    const reqIds = afterReload.aiCore.ledger.map((r) => r.requestId);
    expect(new Set(reqIds).size).toBe(reqIds.length);
  });

  it('Scenario H: Router locked, Router disabled, or per-project manual override preserves manual-only behavior (no silent switching)', () => {
    const t0 = Date.UTC(2026, 6, 8, 9, 0, 0);
    let state: GameState = { ...createInitialState(t0, 'en'), money: 25_000 };

    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 100).state;
    const [acct1, acct2] = getAccountsByProvider(state.aiCore).anthropic ?? [];

    // 1) Router LOCKED: exhausting Account #1 must pause on Account #1 and NEVER touch Account #2
    const launch = launchStudioProjectAction(
      state,
      makeProjectSetup(0, {
        title: 'Manual Only App',
        providerId: 'anthropic',
        accountId: acct1.id,
        subscriptionInstanceId: acct1.subscriptionInstanceId!,
        mainModelId: 'anthropic/claude-sonnet-4.5',
        useRouterPolicy: false,
      }),
      t0 + 200
    );
    expect(launch.error).toBeUndefined();
    state = launch.state;
    state = drainSessionPool(state, acct1.id, 100);
    state = fastForwardGameSimulation(state, 35, t0 + 2000).state;

    expect(state.studioProjects[0].state).toBe('waiting_for_resources');
    expect(state.studioProjects[0].accountId).toBe(acct1.id);
    expect(state.aiCore.ledger.filter((r) => r.accountId === acct2.id)).toHaveLength(0);

    // 2) Unlock Router then explicitly DISABLE it -> must STILL stay paused on Account #1!
    let disabledState: GameState = {
      ...state,
      aiCore: {
        ...state.aiCore,
        router: {
          ...state.aiCore.router!,
          unlocked: true,
          enabled: false,
        },
      },
    };
    disabledState = setAiRouterEnabledAction(disabledState, false, t0 + 2500);
    disabledState = fastForwardGameSimulation(disabledState, 20, t0 + 3000).state;
    expect(disabledState.studioProjects[0].state).toBe('waiting_for_resources');
    expect(disabledState.studioProjects[0].accountId).toBe(acct1.id);

    // 3) Enable Router, but set explicit per-project manualAccountOverride -> that project stays manual-locked!
    let overrideState = setProjectManualAccountOverrideAction(
      disabledState,
      disabledState.studioProjects[0].id,
      true,
      t0 + 3500
    ).state;
    overrideState = setAiRouterEnabledAction(overrideState, true, t0 + 3600);
    overrideState = fastForwardGameSimulation(overrideState, 20, t0 + 4000).state;
    expect(overrideState.studioProjects[0].manualAccountOverride).toBe(true);
    expect(overrideState.studioProjects[0].state).toBe('waiting_for_resources');
    expect(overrideState.studioProjects[0].accountId).toBe(acct1.id);

    // 4) Clearing manualAccountOverride immediately allows Router to fail over to Account #2!
    const released = setProjectManualAccountOverrideAction(
      overrideState,
      overrideState.studioProjects[0].id,
      false,
      t0 + 4500
    ).state;
    expect(released.studioProjects[0].state).not.toBe('waiting_for_resources');
    expect(released.studioProjects[0].accountId).toBe(acct2.id);
  });
});
