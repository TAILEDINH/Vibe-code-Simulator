import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MODEL_ALIASES,
  FIVE_HOURS_MS,
  FULL_DEFAULT_MODEL_CATALOG,
  PROVIDER_REGISTRY,
  RETIRED_LEGACY_MODEL_IDS,
  SUBSCRIPTION_PLAN_REGISTRY,
  executeSimulatedAiRequest,
  getAccountQuotaStatus,
  getAccountsByProvider,
  getEffectiveQuotaClockMs,
  getSelectableModelsForSubscription,
  migrateAndDeduplicateAiCore,
} from '../../ai';
import {
  buyProviderSubscriptionAction,
  createInitialState,
  fastForwardGameSimulation,
  launchStudioProjectAction,
  setAiRouterFallbackOrderAction,
  setAiRouterStrategyAction,
  submitProjectHumanGateAction,
  switchProjectAccountAction,
  unlockAiRouterAction,
  waitProjectForQuotaResetAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { STUDIO_IDEA_CATALOG } from '../index';

describe('System Rework — Multi-Provider Accounts, Manual Switching & Reset Resumption (Tests A–J)', () => {
  it('Test A: Purchasing 3 Google/Gemini accounts creates 3 distinct IDs & independent quota pools without affecting each other', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 10_000 };

    // Router stays LOCKED (default)
    expect(state.aiCore.router?.unlocked).toBe(false);

    // Purchase 3 independent Google Pro accounts
    state = buyProviderSubscriptionAction(state, 'google_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'google_pro', undefined, t0 + 100).state;
    state = buyProviderSubscriptionAction(state, 'google_pro', undefined, t0 + 200).state;

    const googleAccounts = getAccountsByProvider(state.aiCore).google ?? [];
    expect(googleAccounts).toHaveLength(3);
    expect(new Set(googleAccounts.map((a) => a.id)).size).toBe(3);
    expect(new Set(googleAccounts.map((a) => a.weeklyPoolId)).size).toBe(3);
    expect(new Set(googleAccounts.map((a) => a.sessionPoolId)).size).toBe(3);

    const [acct1, acct2, acct3] = googleAccounts;
    const clockMs = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);

    // Consume quota from Account #1 only
    const req = executeSimulatedAiRequest(
      state.aiCore,
      {
        accountId: acct1.id,
        modelId: 'google/gemini-2.5-pro',
        requestType: 'coding',
        payload: { userPrompt: 'Generate Google App Engine architecture' },
        desiredOutputTokens: 1_200,
      },
      clockMs + 1_000
    );
    expect(req.accepted).toBe(true);
    state = { ...state, aiCore: req.core };

    const q1 = getAccountQuotaStatus(state.aiCore, acct1.id, clockMs + 2_000)!;
    const q2 = getAccountQuotaStatus(state.aiCore, acct2.id, clockMs + 2_000)!;
    const q3 = getAccountQuotaStatus(state.aiCore, acct3.id, clockMs + 2_000)!;

    expect(q1.weekly.quotaUsed).toBeGreaterThan(0);
    expect(q1.weekly.quotaRemaining).toBe(q1.weekly.quotaTotal - q1.weekly.quotaUsed);
    expect(q2.weekly.quotaUsed).toBe(0);
    expect(q2.weekly.quotaRemaining).toBe(8_000_000);
    expect(q3.weekly.quotaUsed).toBe(0);
    expect(q3.weekly.quotaRemaining).toBe(8_000_000);
  });

  it('Test B: Google, OpenAI, and Anthropic accounts appear separately and expose ONLY eligible models', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 10_000 };

    state = buyProviderSubscriptionAction(state, 'google_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0 + 100).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 200).state;

    const grouped = getAccountsByProvider(state.aiCore);
    expect(grouped.google).toHaveLength(1);
    expect(grouped.openai).toHaveLength(1);
    expect(grouped.anthropic).toHaveLength(1);

    const gModels = getSelectableModelsForSubscription(
      state.aiCore,
      grouped.google[0].subscriptionInstanceId!
    ).map((m) => m.id);
    const oModels = getSelectableModelsForSubscription(
      state.aiCore,
      grouped.openai[0].subscriptionInstanceId!
    ).map((m) => m.id);
    const aModels = getSelectableModelsForSubscription(
      state.aiCore,
      grouped.anthropic[0].subscriptionInstanceId!
    ).map((m) => m.id);

    expect(gModels.every((id) => id.startsWith('google/'))).toBe(true);
    expect(oModels.every((id) => id.startsWith('openai/'))).toBe(true);
    expect(aModels.every((id) => id.startsWith('anthropic/'))).toBe(true);
    expect(gModels).not.toContain('openai/gpt-5');
    expect(oModels).not.toContain('anthropic/claude-sonnet-4.5');
    expect(aModels).not.toContain('google/gemini-2.5-pro');
  });

  it('Tests C, E & F: Manual switching WITHOUT Router pauses ONLY the exhausted project, enforces model compatibility on cross-provider switch, and charges Account #2 ONLY for subsequent requests', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 15_000 };
    expect(state.aiCore.router?.unlocked).toBe(false);

    state = buyProviderSubscriptionAction(state, 'google_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'google_pro', undefined, t0 + 100).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 200).state;

    const gAccounts = getAccountsByProvider(state.aiCore).google;
    const antAccount = getAccountsByProvider(state.aiCore).anthropic[0];
    const [gAcct1, gAcct2] = gAccounts;

    const idea1 = STUDIO_IDEA_CATALOG[0];
    const idea2 = STUDIO_IDEA_CATALOG[1];

    // Launch Project A on Google Account #1 and Project B on Anthropic Account #1
    const launchA = launchStudioProjectAction(
      state,
      {
        ideaId: idea1.id,
        title: 'Project A (Google #1)',
        category: idea1.category,
        vision: idea1.concept,
        targetAudience: idea1.targetAudience,
        mainProblem: idea1.mainProblem,
        coreFeatures: idea1.defaultFeatures,
        visualDirection: idea1.designDirections[0].label,
        priority: 'balanced',
        scope: 'mvp',
        qualityTarget: 75,
        deadlineDays: 5,
        budgetUsd: 50,
        providerId: 'google',
        accountId: gAcct1.id,
        subscriptionInstanceId: gAcct1.subscriptionInstanceId!,
        mainModelId: 'google/gemini-2.5-pro',
        fallbackModelId: null,
        useRouterPolicy: false,
        autonomyMode: 'autonomous',
        teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa'],
      },
      t0 + 500
    );
    expect(launchA.error).toBeUndefined();
    state = launchA.state;

    const launchB = launchStudioProjectAction(
      state,
      {
        ideaId: idea2.id,
        title: 'Project B (Anthropic #1)',
        category: idea2.category,
        vision: idea2.concept,
        targetAudience: idea2.targetAudience,
        mainProblem: idea2.mainProblem,
        coreFeatures: idea2.defaultFeatures,
        visualDirection: idea2.designDirections[0].label,
        priority: 'balanced',
        scope: 'mvp',
        qualityTarget: 75,
        deadlineDays: 5,
        budgetUsd: 50,
        providerId: 'anthropic',
        accountId: antAccount.id,
        subscriptionInstanceId: antAccount.subscriptionInstanceId!,
        mainModelId: 'anthropic/claude-sonnet-4.5',
        fallbackModelId: null,
        useRouterPolicy: false,
        autonomyMode: 'autonomous',
        teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa'],
      },
      t0 + 600
    );
    expect(launchB.error).toBeUndefined();
    state = launchB.state;

    // Complete Planning (90m) on both first so both have real historical usage
    state = fastForwardGameSimulation(state, 95, t0 + 1_000).state;
    const projAId = state.studioProjects.find((p) => p.title === 'Project A (Google #1)')!.id;
    const projBId = state.studioProjects.find((p) => p.title === 'Project B (Anthropic #1)')!.id;
    const pastTimelineLenA = state.studioProjects.find((p) => p.id === projAId)!.timeline.length;

    // Now exhaust Google Account #1's 5h session pool while leaving Google Account #2 & Anthropic full!
    const sessId1 = state.aiCore.accounts[gAcct1.id].sessionPoolId;
    const nowClock = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [sessId1]: {
            ...state.aiCore.sessionPools[sessId1],
            usedTokens: 800_000,
            remainingTokens: 0,
            quotaUsed: 800_000,
            quotaRemaining: 0,
            status: 'exhausted',
            sessionStartedAt: nowClock - 60_000,
            sessionResetAt: nowClock - 60_000 + FIVE_HOURS_MS,
            resetAt: nowClock - 60_000 + FIVE_HOURS_MS,
          },
        },
      },
    };

    // Fast-forward 95 sim-minutes -> Research completes on B cleanly, while A hits exhausted gAcct1 and PAUSES!
    state = fastForwardGameSimulation(state, 95, t0 + 2_000).state;
    const projAPaused = state.studioProjects.find((p) => p.id === projAId)!;
    const projBRunning = state.studioProjects.find((p) => p.id === projBId)!;

    // Test C & E: Project A paused cleanly with informative pauseInfo, NO auto-fallback; Project B stayed running!
    expect(projAPaused.state).toBe('waiting_for_resources');
    expect(projAPaused.pauseInfo).not.toBeNull();
    expect(projAPaused.pauseInfo!.accountId).toBe(gAcct1.id);
    expect(projBRunning.state).not.toBe('waiting_for_resources');
    expect(projBRunning.progressPct).toBeGreaterThan(projAPaused.progressPct);

    // Test F (part 1): Attempting to switch Project A to Anthropic WITHOUT a compatible model fails cleanly!
    const badSwitch = switchProjectAccountAction(state, projAId, antAccount.id, undefined, t0 + 3_000);
    expect(badSwitch.error).toBeTruthy();
    expect(badSwitch.needsModelSelection).toBe(true);
    expect(badSwitch.compatibleModels!.length).toBeGreaterThan(0);

    // Test C & F (part 2): Switch Project A to Google Account #2 -> same provider preserves 'google/gemini-2.5-pro' & resumes!
    const goodSwitch = switchProjectAccountAction(state, projAId, gAcct2.id, undefined, t0 + 4_000);
    expect(goodSwitch.error).toBeUndefined();
    state = goodSwitch.state;

    const projAResumed = state.studioProjects.find((p) => p.id === projAId)!;
    expect(projAResumed.accountId).toBe(gAcct2.id);
    expect(projAResumed.mainModelId).toBe('google/gemini-2.5-pro');
    expect(projAResumed.pauseInfo).toBeNull();
    expect(projAResumed.state).toBe(projAPaused.pauseInfo!.checkpointStage);

    // Advance so checkpoint completes on Google Account #2 -> Account #2 pays ONLY subsequent requests!
    state = fastForwardGameSimulation(state, 95, t0 + 5_000).state;
    const projAAfterResume = state.studioProjects.find((p) => p.id === projAId)!;
    expect(projAAfterResume.timeline.length).toBeGreaterThan(pastTimelineLenA);
    // Older planning entry remains attributed to gAcct1
    expect(projAAfterResume.timeline.some((t) => t.accountId === gAcct1.id)).toBe(true);
    // New research entry is attributed to gAcct2
    expect(projAAfterResume.timeline[0].accountId).toBe(gAcct2.id);
    // Test F (part 3): Cross-provider switch WITH explicit compatible model works cleanly too!
    const crossSwitch = switchProjectAccountAction(
      state,
      projAId,
      antAccount.id,
      'anthropic/claude-haiku-4.5',
      t0 + 6_000
    );
    expect(crossSwitch.error).toBeUndefined();
    expect(crossSwitch.state.studioProjects.find((p) => p.id === projAId)!.mainModelId).toBe(
      'anthropic/claude-haiku-4.5'
    );
  });

  it('Test D & I: Wait for quota reset auto-resumes paused project at exact GameClock resetAt without double-charging, and save/load preserves everything', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 10_000 };
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    const oaiAcct = getAccountsByProvider(state.aiCore).openai[0];
    const idea = STUDIO_IDEA_CATALOG[0];

    state = launchStudioProjectAction(
      state,
      {
        ideaId: idea.id,
        title: 'Reset Resume Project',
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
        budgetUsd: 50,
        providerId: 'openai',
        accountId: oaiAcct.id,
        subscriptionInstanceId: oaiAcct.subscriptionInstanceId!,
        mainModelId: 'openai/gpt-5',
        fallbackModelId: null,
        useRouterPolicy: false,
        autonomyMode: 'autonomous',
        teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa'],
      },
      t0 + 500
    ).state;

    // Complete planning wave only (~50m for prototype)
    state = fastForwardGameSimulation(state, 55, t0 + 1_000).state;
    const projId = state.studioProjects[0].id;
    const completedBeforePause = state.studioProjects[0].timeline.filter(
      (e) => e.status === 'completed'
    ).length;
    expect(completedBeforePause).toBe(1);

    // Exhaust 5h pool with reset in 180 minutes so 95m research pass hits waiting_for_resources before reset
    const nowClock = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);
    const resetMs = nowClock + 180 * 60_000;
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [oaiAcct.sessionPoolId]: {
            ...state.aiCore.sessionPools[oaiAcct.sessionPoolId],
            usedTokens: 500_000,
            remainingTokens: 0,
            quotaUsed: 500_000,
            quotaRemaining: 0,
            status: 'exhausted',
            sessionStartedAt: resetMs - FIVE_HOURS_MS,
            sessionResetAt: resetMs,
            resetAt: resetMs,
          },
        },
      },
    };

    // Hit research step (90m) -> project pauses!
    state = fastForwardGameSimulation(state, 95, t0 + 2_000).state;
    expect(state.studioProjects[0].state).toBe('waiting_for_resources');

    // Choose OPTION B: Wait for Quota Reset
    state = waitProjectForQuotaResetAction(state, projId, t0 + 2_500).state;
    expect(state.studioProjects[0].pauseInfo?.waitingForReset).toBe(true);

    // Test I: Save and Reload while paused and waiting for reset!
    const saved = JSON.stringify({ ...state, lastSavedAt: t0 + 2_500 });
    const reloaded = parseAndApplyOffline(saved, t0 + 3_000).state;
    expect(reloaded.studioProjects[0].state).toBe('waiting_for_resources');
    expect(reloaded.studioProjects[0].pauseInfo?.waitingForReset).toBe(true);
    expect(reloaded.studioProjects[0].accountId).toBe(oaiAcct.id);
    state = reloaded;

    // Fast-forward 250 sim-minutes (crosses 180m reset boundary -> auto-resumes -> completes research checkpoint cleanly)
    state = fastForwardGameSimulation(state, 250, t0 + 4_000).state;
    const resumedProj = state.studioProjects[0];
    expect(resumedProj.state).not.toBe('waiting_for_resources');
    expect(resumedProj.pauseInfo).toBeNull();
    // Completed entries include planning + research (NOT planning repeated twice!)
    expect(
      resumedProj.timeline.filter((e) => e.stage === 'planning' && e.status === 'completed').length
    ).toBe(1);
    expect(resumedProj.timeline.some((e) => e.stage === 'research' && e.status === 'completed')).toBe(
      true
    );
  });

  it('Tests G, H & J: Full 8M quota invariant, Router automatic fallback when unlocked, and ZERO retired Sparky/sunlit_simulated models in active catalog', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 15_000 };

    // Test J: Verify clean baseline free of retired models
    for (const retiredId of RETIRED_LEGACY_MODEL_IDS) {
      expect(FULL_DEFAULT_MODEL_CATALOG[retiredId]).toBeUndefined();
      expect(state.aiCore.models[retiredId]).toBeUndefined();
      Object.values(DEFAULT_MODEL_ALIASES).forEach((list) => {
        expect(list).not.toContain(retiredId);
      });
    }
    expect(PROVIDER_REGISTRY.sunlit_simulated).toBeUndefined();
    expect(SUBSCRIPTION_PLAN_REGISTRY.studio_starter).toBeUndefined();

    // Test H: Purchase 8M OpenAI Pro -> available, exact quota math
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0 + 100).state;
    const [oai1, oai2] = getAccountsByProvider(state.aiCore).openai;

    const clockMs = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);
    const q1Init = getAccountQuotaStatus(state.aiCore, oai1.id, clockMs)!;
    expect(q1Init.available).toBe(true);
    expect(q1Init.exhausted).toBe(false);
    expect(q1Init.weekly.quotaTotal).toBe(8_000_000);
    expect(q1Init.weekly.quotaRemaining).toBe(8_000_000);

    // Test G: Unlock AI Router, set strategy & explicit fallbackOrder [oai1, oai2], exhaust oai1 -> Router auto-routes to oai2!
    state = unlockAiRouterAction(state, t0 + 500).state;
    expect(state.aiCore.router?.unlocked).toBe(true);
    expect(state.aiCore.router?.enabled).toBe(true);
    state = setAiRouterStrategyAction(state, 'same_provider_first');
    state = setAiRouterFallbackOrderAction(state, [oai1.id, oai2.id]);

    const idea = STUDIO_IDEA_CATALOG[0];
    state = launchStudioProjectAction(
      state,
      {
        ideaId: idea.id,
        title: 'Router Auto Project',
        category: idea.category,
        vision: idea.concept,
        targetAudience: idea.targetAudience,
        mainProblem: idea.mainProblem,
        coreFeatures: idea.defaultFeatures,
        visualDirection: idea.designDirections[0].label,
        priority: 'balanced',
        scope: 'mvp',
        qualityTarget: 75,
        deadlineDays: 4,
        budgetUsd: 50,
        providerId: 'openai',
        accountId: oai1.id,
        subscriptionInstanceId: oai1.subscriptionInstanceId!,
        mainModelId: 'openai/gpt-5',
        fallbackModelId: null,
        useRouterPolicy: true,
        autonomyMode: 'autonomous',
        teamRoles: ['planner', 'coder', 'qa'],
      },
      t0 + 1_000
    ).state;

    // Exhaust oai1 immediately
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [oai1.sessionPoolId]: {
            ...state.aiCore.sessionPools[oai1.sessionPoolId],
            usedTokens: 500_000,
            remainingTokens: 0,
            quotaUsed: 500_000,
            quotaRemaining: 0,
            status: 'exhausted',
            sessionStartedAt: clockMs - 10_000,
            sessionResetAt: clockMs - 10_000 + FIVE_HOURS_MS,
            resetAt: clockMs - 10_000 + FIVE_HOURS_MS,
          },
        },
      },
    };

    // Fast-forward 95m -> Router automatically skips exhausted oai1 and runs on oai2!
    state = fastForwardGameSimulation(state, 95, t0 + 2_000).state;
    const pRouter = state.studioProjects[0];
    expect(pRouter.state).not.toBe('waiting_for_resources');
    expect(pRouter.timeline[0].accountId).toBe(oai2.id);
    expect(state.aiCore.router!.history[0].fallbackTriggered).toBe(true);
    expect(state.aiCore.router!.history[0].selectedAccountId).toBe(oai2.id);

    // Final gate approval finishes cleanly
    if (pRouter.activeGate) {
      state = submitProjectHumanGateAction(
        state,
        pRouter.id,
        pRouter.activeGate.options[0].id,
        t0 + 3_000
      ).state;
    }

    // Legacy save migration idempotency check
    const legacySave = {
      ...createInitialState(t0, 'vi'),
      version: 2,
      aiPlanId: 'starter',
    };
    const migrated = parseAndApplyOffline(JSON.stringify(legacySave), t0).state;
    const dedupOnce = migrateAndDeduplicateAiCore(migrated.aiCore, clockMs);
    const dedupTwice = migrateAndDeduplicateAiCore(dedupOnce, clockMs);
    expect(dedupTwice).toEqual(dedupOnce);
    expect(dedupOnce.models['sparky_basic']).toBeUndefined();
  });
});
