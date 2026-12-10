import { describe, expect, it } from 'vitest';
import {
  FIVE_HOURS_MS,
  PROVIDER_REGISTRY,
  SUBSCRIPTION_PLAN_REGISTRY,
  diagnoseSubscriptionQuota,
  executeSimulatedAiRequest,
  getActiveSubscriptions,
  getAggregateQuotaSummary,
  getEffectiveQuotaClockMs,
  getSelectableModelsForSubscription,
  migrateAndDeduplicateAiCore,
} from '../../ai';
import {
  advanceDay,
  buyAccountSlotUpgrade,
  buyProviderSubscriptionAction,
  createInitialState,
  enrollCourse,
  fastForwardGameSimulation,
  launchStudioProjectAction,
  selectSubscriptionModelAction,
  studyCourseModule,
  submitProjectHumanGateAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { STUDIO_IDEA_CATALOG, evaluateProjectPreflight } from '../index';

describe('Provider-Centric AI Ecosystem & Multi-Project Human-in-the-Loop Studio (Scenarios A–M)', () => {
  it('Scenarios A–D: 1 Provider Subscription owns 1 shared quota pool across permitted models, blocks unsupported models cleanly, and reports accurate diagnostics', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0); // Monday 09:00 UTC
    let state = { ...createInitialState(t0, 'vi'), money: 5_000 };

    // Scenario A: Purchase OpenAI Pro Subscription (8M weekly, 500k 5h)
    const buyRes = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0);
    expect(buyRes.error).toBeUndefined();
    state = buyRes.state;

    const subsAfterBuy = getActiveSubscriptions(state.aiCore);
    // Note: initial 'none' primary account is inactive, so only the new OpenAI subscription is active
    expect(subsAfterBuy.length).toBe(1);
    const oaiSub = subsAfterBuy[0];
    expect(oaiSub.providerId).toBe('openai');
    expect(oaiSub.entitlements.weeklyTokenAllowance).toBe(8_000_000);
    expect(oaiSub.entitlements.fiveHourTokenAllowance).toBe(500_000);
    expect(PROVIDER_REGISTRY.openai.supportedModelIds.length).toBeGreaterThan(2);

    const selectable = getSelectableModelsForSubscription(state.aiCore, oaiSub.id);
    expect(selectable.length).toBeGreaterThanOrEqual(2);
    const model1 = selectable[0].id;
    const model2 = selectable[1].id;

    const clockStart = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);

    // Scenario B: Execute request on Model 1, switch subscription selected model to Model 2, execute again -> 0 duplicate subscriptions, same shared pool!
    const req1 = executeSimulatedAiRequest(
      state.aiCore,
      {
        accountId: oaiSub.accountId,
        modelId: model1,
        requestType: 'coding',
        payload: { userPrompt: 'Build responsive landing layout' },
        desiredOutputTokens: 800,
      },
      clockStart + 1_000
    );
    expect(req1.accepted).toBe(true);
    state = { ...state, aiCore: req1.core };

    const sessAfter1 = state.aiCore.sessionPools[oaiSub.sessionPoolId].remainingTokens;
    const wkAfter1 = state.aiCore.weeklyPools[oaiSub.weeklyPoolId].remainingTokens;
    expect(sessAfter1).toBeLessThan(500_000);
    expect(wkAfter1).toBeLessThan(8_000_000);

    const switchRes = selectSubscriptionModelAction(state, oaiSub.id, model2);
    expect(switchRes.error).toBeUndefined();
    state = switchRes.state;
    expect(getActiveSubscriptions(state.aiCore).length).toBe(1);
    expect(state.aiCore.subscriptions?.[oaiSub.id].selectedModelId).toBe(model2);

    const req2 = executeSimulatedAiRequest(
      state.aiCore,
      {
        accountId: oaiSub.accountId,
        modelId: model2,
        requestType: 'coding',
        payload: { userPrompt: 'Refactor CSS utilities' },
        desiredOutputTokens: 800,
      },
      clockStart + 3_000
    );
    expect(req2.accepted).toBe(true);
    state = { ...state, aiCore: req2.core };

    const sessAfter2 = state.aiCore.sessionPools[oaiSub.sessionPoolId].remainingTokens;
    const wkAfter2 = state.aiCore.weeklyPools[oaiSub.weeklyPoolId].remainingTokens;
    expect(sessAfter2).toBeLessThan(sessAfter1);
    expect(wkAfter2).toBeLessThan(wkAfter1);

    // Scenario C: Attempt to use unsupported model (e.g. Claude Sonnet) on OpenAI subscription -> blocked cleanly with 0 mutation
    const badReq = executeSimulatedAiRequest(
      state.aiCore,
      {
        accountId: oaiSub.accountId,
        modelId: 'anthropic/claude-sonnet-4.5',
        requestType: 'coding',
        payload: { userPrompt: 'Try cross-provider model' },
        desiredOutputTokens: 500,
      },
      clockStart + 4_000
    );
    expect(badReq.accepted).toBe(false);
    expect(badReq.rejectionReason).toBe('model_not_permitted_for_account');
    expect(state.aiCore.sessionPools[oaiSub.sessionPoolId].remainingTokens).toBe(sessAfter2);
    expect(state.aiCore.weeklyPools[oaiSub.weeklyPoolId].remainingTokens).toBe(wkAfter2);

    // Scenario D: Partial usage diagnostics report healthy & accurate state
    const diag = diagnoseSubscriptionQuota(state.aiCore, oaiSub.id, clockStart + 5_000);
    expect(diag).not.toBeNull();
    expect(diag!.isEligible).toBe(true);
    expect(diag!.reasons).toEqual(['healthy_and_available']);
    expect(diag!.sessionPool!.remainingTokens).toBe(sessAfter2);
    expect(diag!.weeklyPool!.remainingTokens).toBe(wkAfter2);
    expect(diag!.weeklyPool!.usedTokens).toBe(8_000_000 - wkAfter2);
  });

  it('Scenario E: GameClock-synchronized 5-hour quota resets after 5h (09:00 -> 14:00) while weekly usage stays cumulative', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 5_000 };
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    const sub = getActiveSubscriptions(state.aiCore)[0];

    // Spend from session pool on GameClock
    const clockStart = getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs);
    const req = executeSimulatedAiRequest(
      state.aiCore,
      {
        accountId: sub.accountId,
        modelId: sub.selectedModelId!,
        requestType: 'coding',
        payload: { userPrompt: 'Consume 5h window' },
        desiredOutputTokens: 1_200,
      },
      clockStart + 1_000
    );
    expect(req.accepted).toBe(true);
    state = { ...state, aiCore: req.core };

    // Manually push sessionPool remaining to 0 at clockStart to simulate full 5h exhaustion cleanly
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        sessionPools: {
          ...state.aiCore.sessionPools,
          [sub.sessionPoolId]: {
            ...state.aiCore.sessionPools[sub.sessionPoolId],
            usedTokens: 500_000,
            remainingTokens: 0,
            status: 'exhausted',
            sessionStartedAt: clockStart,
            sessionResetAt: clockStart + FIVE_HOURS_MS,
          },
        },
      },
    };

    const blocked = executeSimulatedAiRequest(
      state.aiCore,
      {
        accountId: sub.accountId,
        modelId: sub.selectedModelId!,
        requestType: 'coding',
        payload: { userPrompt: 'Should block while exhausted' },
        desiredOutputTokens: 500,
      },
      clockStart + 2_000
    );
    expect(blocked.accepted).toBe(false);

    const wkBeforeReset = state.aiCore.weeklyPools[sub.weeklyPoolId].usedTokens;

    // Fast-forward GameClock by 5 hours (+300 sim-minutes, 09:00 -> 14:00)
    state = fastForwardGameSimulation(state, 300, t0 + 10_000).state;
    const diagAfter5h = diagnoseSubscriptionQuota(
      state.aiCore,
      sub.id,
      getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs)
    );
    expect(diagAfter5h!.isEligible).toBe(true);
    expect(diagAfter5h!.sessionPool!.remainingTokens).toBe(500_000);
    // Weekly usage was NOT wiped when the 5h window reset
    expect(diagAfter5h!.weeklyPool!.usedTokens).toBe(wkBeforeReset);

    // GameClock-only simulation: quotaClockMode is strictly simulated_game_clock
    expect(state.aiCore.quotaClockMode).toBe('simulated_game_clock');
  });

  it('Scenario F: Upgrading Account Slots allows buying a 2nd independent Provider Subscription with separate quota pool & aggregate sum', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 10_000 };

    // Account slots start at 2 (slot 1 is legacy primary, slot 2 is 1st extra account -> upgrade slots for 3rd total account!)
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    state = buyAccountSlotUpgrade(state, t0 + 500).state;
    const buy2 = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 1_000);
    expect(buy2.error).toBeUndefined();
    state = buy2.state;

    const activeSubs = getActiveSubscriptions(state.aiCore);
    expect(activeSubs.length).toBe(2);
    expect(activeSubs.map((s) => s.providerId).sort()).toEqual(['anthropic', 'openai']);

    const agg = getAggregateQuotaSummary(
      state.aiCore,
      getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs)
    );
    expect(agg.weekly.uniquePoolCount).toBe(2);
    expect(agg.weekly.limitTokens).toBe(
      SUBSCRIPTION_PLAN_REGISTRY.openai_pro.weeklyTokenAllowance +
        SUBSCRIPTION_PLAN_REGISTRY.anthropic_pro.weeklyTokenAllowance
    );
  });

  it('Scenarios G, H, K: Small Business Website preflight blocks without plan, succeeds with OpenAI Pro, runs 3 parallel Sub-Agents + Human Gates + Revisions -> Delivery', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 5_000 };
    const webIdea = STUDIO_IDEA_CATALOG.find((i) => i.id === 'idea_small_biz_website')!;
    expect(webIdea).toBeDefined();

    // Scenario G: Without active subscription, preflight & launch fail cleanly
    const noSubCheck = evaluateProjectPreflight(
      state.aiCore,
      {
        ideaId: webIdea.id,
        title: webIdea.title,
        category: webIdea.category,
        vision: webIdea.concept,
        targetAudience: webIdea.targetAudience,
        mainProblem: webIdea.mainProblem,
        coreFeatures: webIdea.defaultFeatures,
        visualDirection: webIdea.designDirections[0].label,
        priority: 'balanced',
        scope: 'mvp',
        qualityTarget: 78,
        deadlineDays: 4,
        budgetUsd: 50,
        providerId: 'openai',
        accountId: 'missing_acct',
        subscriptionInstanceId: 'missing_sub',
        mainModelId: 'openai/gpt-5',
        fallbackModelId: null,
        useRouterPolicy: true,
        autonomyMode: 'balanced',
        teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa', 'reviewer'],
      },
      [],
      getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs)
    );
    expect(noSubCheck.ok).toBe(false);
    expect(noSubCheck.blockers).toContain('subscription_inactive');

    // Buy OpenAI Pro & start Website Doanh nghiệp Nhỏ
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    const oaiSub = getActiveSubscriptions(state.aiCore)[0];

    const startRes = launchStudioProjectAction(
      state,
      {
        ideaId: webIdea.id,
        title: webIdea.title,
        category: webIdea.category,
        vision: webIdea.concept,
        targetAudience: webIdea.targetAudience,
        mainProblem: webIdea.mainProblem,
        coreFeatures: webIdea.defaultFeatures,
        visualDirection: webIdea.designDirections[0].label,
        priority: 'quality',
        scope: 'standard',
        monetizationModel: 'b2b_service',
        qualityTarget: 80,
        deadlineDays: 5,
        budgetUsd: 50,
        providerId: 'openai',
        accountId: oaiSub.accountId,
        subscriptionInstanceId: oaiSub.id,
        mainModelId: 'openai/gpt-5',
        fallbackModelId: 'openai/gpt-4o-mini',
        useRouterPolicy: true,
        autonomyMode: 'manual', // Exercises all 6 Human-in-the-Loop gates!
        teamRoles: ['planner', 'researcher', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
      },
      t0 + 1_000
    );
    expect(startRes.error).toBeUndefined();
    state = startRes.state;
    expect(state.studioProjects.length).toBe(1);
    const projId = state.studioProjects[0].id;

    // 1. Planning (90m) + Research (90m) -> Requirements Review (Human Gate)
    state = fastForwardGameSimulation(state, 190, t0 + 2_000).state;
    let proj = state.studioProjects.find((p) => p.id === projId)!;
    expect(proj.state).toBe('requirements_review');
    expect(proj.activeGate?.gateType).toBe('requirements_review');

    // Scenario K: Approve requirements with extra polish/revision option, then traverse gates
    const reqGateOpt = proj.activeGate!.options[0].id;
    state = submitProjectHumanGateAction(state, projId, reqGateOpt, t0 + 3_000).state;

    // 2. Design waves + Architecture -> Design Approval Gate
    for (let i = 0; i < 8; i += 1) {
      proj = state.studioProjects.find((p) => p.id === projId)!;
      if (proj.state === 'design_approval' && proj.activeGate) break;
      const waitMin =
        proj.pauseInfo?.resetAt && proj.pauseInfo.resetAt > state.gameClock.simEpochMs
          ? Math.ceil((proj.pauseInfo.resetAt - state.gameClock.simEpochMs) / 60_000) + 5
          : 150;
      state = fastForwardGameSimulation(state, waitMin, t0 + 4_000 + i * 100).state;
    }
    proj = state.studioProjects.find((p) => p.id === projId)!;
    expect(proj.state).toBe('design_approval');

    // Request a design polish revision first!
    const reviseOpt = proj.activeGate!.options.find((o) => o.id === 'revise_design');
    if (reviseOpt) {
      const qualBeforeRevise = proj.qualityScore;
      state = submitProjectHumanGateAction(state, projId, reviseOpt.id, t0 + 5_000).state;
      proj = state.studioProjects.find((p) => p.id === projId)!;
      expect(proj.revisionCount).toBeGreaterThanOrEqual(1);
      expect(proj.qualityScore).toBeGreaterThanOrEqual(qualBeforeRevise);
      if (proj.activeGate?.gateType === 'design_approval') {
        state = submitProjectHumanGateAction(
          state,
          projId,
          proj.activeGate.options[0].id,
          t0 + 6_000
        ).state;
      }
    } else {
      state = submitProjectHumanGateAction(
        state,
        projId,
        proj.activeGate!.options[0].id,
        t0 + 5_500
      ).state;
    }

    // Check architecture review gate if hit (revise_design re-runs design -> architecture_review)
    for (let i = 0; i < 6; i += 1) {
      proj = state.studioProjects.find((p) => p.id === projId)!;
      if (proj.activeGate?.gateType === 'architecture_review' || proj.state === 'implementation') {
        break;
      }
      const waitMin =
        proj.pauseInfo?.resetAt && proj.pauseInfo.resetAt > state.gameClock.simEpochMs
          ? Math.ceil((proj.pauseInfo.resetAt - state.gameClock.simEpochMs) / 60_000) + 5
          : 120;
      state = fastForwardGameSimulation(state, waitMin, t0 + 7_000 + i * 100).state;
    }
    proj = state.studioProjects.find((p) => p.id === projId)!;
    if (proj.activeGate?.gateType === 'architecture_review') {
      state = submitProjectHumanGateAction(
        state,
        projId,
        proj.activeGate.options[0].id,
        t0 + 8_000
      ).state;
    }

    // 3. Implementation phase spawns 5 parallel Sub-Agents on GameClock for 'standard' scope!
    const runningSubAgents = state.gameClock.scheduledActivities.filter(
      (a) => a.payload?.studioProjectId === projId && a.type === 'subagent_task'
    );
    expect(runningSubAgents.length).toBe(5);

    // Complete all implementation & remaining gates through final delivery
    let guard = 0;
    while (state.studioProjects.find((p) => p.id === projId)!.state !== 'completed' && guard < 240) {
      guard += 1;
      proj = state.studioProjects.find((p) => p.id === projId)!;
      if (proj.activeGate) {
        state = submitProjectHumanGateAction(
          state,
          projId,
          proj.activeGate.options[0].id,
          t0 + 10_000 + guard * 500
        ).state;
      } else if (proj.pauseInfo) {
        const waitMin =
          proj.pauseInfo.resetAt && proj.pauseInfo.resetAt > state.gameClock.simEpochMs
            ? Math.min(10_500, Math.ceil((proj.pauseInfo.resetAt - state.gameClock.simEpochMs) / 60_000) + 5)
            : 310;
        state = fastForwardGameSimulation(state, waitMin, t0 + 10_000 + guard * 500).state;
      } else {
        state = fastForwardGameSimulation(state, 180, t0 + 10_000 + guard * 500).state;
      }
    }

    proj = state.studioProjects.find((p) => p.id === projId)!;
    expect(proj.state).toBe('completed');
    expect(proj.revenueEarned).toBeGreaterThan(0);
    expect(proj.timeline.length).toBeGreaterThanOrEqual(6);
    expect(proj.totalTokensUsed).toBeGreaterThan(0);
  });

  it('Scenarios I & J: Human Gate pauses ONLY the gated project while Study + 2nd Multi-Provider Project progress concurrently on GameClock', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 10_000 };
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    state = buyAccountSlotUpgrade(state, t0 + 200).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0 + 400).state;

    const subs = getActiveSubscriptions(state.aiCore);
    const oaiSub = subs.find((s) => s.providerId === 'openai')!;
    const antSub = subs.find((s) => s.providerId === 'anthropic')!;

    // Start Project 1 (OpenAI) & Project 2 (Anthropic) simultaneously + a 2h Study session
    const idea1 = STUDIO_IDEA_CATALOG[0];
    const idea2 = STUDIO_IDEA_CATALOG[1];

    state = launchStudioProjectAction(
      state,
      {
        ideaId: idea1.id,
        title: 'Project One Website',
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
        providerId: 'openai',
        accountId: oaiSub.accountId,
        subscriptionInstanceId: oaiSub.id,
        mainModelId: 'openai/gpt-5',
        fallbackModelId: null,
        useRouterPolicy: true,
        autonomyMode: 'balanced',
        teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa'],
      },
      t0 + 1_000
    ).state;

    state = launchStudioProjectAction(
      state,
      {
        ideaId: idea2.id,
        title: 'Project Two Mobile App',
        category: idea2.category,
        vision: idea2.concept,
        targetAudience: idea2.targetAudience,
        mainProblem: idea2.mainProblem,
        coreFeatures: idea2.defaultFeatures,
        visualDirection: idea2.designDirections[0].label,
        priority: 'speed',
        scope: 'mvp',
        qualityTarget: 72,
        deadlineDays: 5,
        budgetUsd: 50,
        providerId: 'anthropic',
        accountId: antSub.accountId,
        subscriptionInstanceId: antSub.id,
        mainModelId: 'anthropic/claude-sonnet-4.5',
        fallbackModelId: null,
        useRouterPolicy: true,
        autonomyMode: 'autonomous', // Won't block at requirements gate while Project 1 waits at requirements gate!
        teamRoles: ['planner', 'designer', 'coder', 'qa'],
      },
      t0 + 1_500
    ).state;

    // Also enroll & start a 2h study session concurrently!
    const enrollRes = enrollCourse(state, 'course_design_1', t0 + 2_000);
    expect(enrollRes.error).toBeUndefined();
    state = enrollRes.state;
    const studyRes = studyCourseModule(state, t0 + 2_100);
    expect(studyRes.error).toBeUndefined();
    state = studyRes.state;

    // Fast-forward 130 sim minutes -> Project 1 stops & waits at Requirements Human Gate,
    // Project 2 advances well past planning into design/implementation, and 2h Study finishes!
    state = fastForwardGameSimulation(state, 130, t0 + 3_000).state;

    const p1 = state.studioProjects.find((p) => p.title === 'Project One Website')!;
    const p2 = state.studioProjects.find((p) => p.title === 'Project Two Mobile App')!;
    expect(p1.state).toBe('requirements_review');
    expect(p1.activeGate).not.toBeNull();

    // Project 2 did NOT stall behind Project 1's Human Gate!
    expect(p2.progressPct).toBeGreaterThan(p1.progressPct);
    expect(p2.state).not.toBe('requirements_review');

    // Study completed on GameClock concurrently!
    expect(state.activeCourse?.modulesCompleted).toBeGreaterThanOrEqual(1);
    void advanceDay;
  });

  it('Scenarios L & M: Legacy Save Migration / Deduplication is idempotent and Save/Reload preserves mid-project Human Gates without double rewards', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 5_000 };
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    const sub = getActiveSubscriptions(state.aiCore)[0];

    // Scenario L: Inject a synthetic duplicate SubscriptionInstance pointing to the same accountId
    const corruptedCore = {
      ...state.aiCore,
      subscriptions: {
        ...state.aiCore.subscriptions,
        duplicate_rogue_sub: {
          ...sub,
          id: 'duplicate_rogue_sub',
        },
      },
    };
    const cleaned1 = migrateAndDeduplicateAiCore(corruptedCore, t0);
    const cleaned2 = migrateAndDeduplicateAiCore(cleaned1, t0);
    expect(Object.keys(cleaned1.subscriptions ?? {}).length).toBeLessThan(
      Object.keys(corruptedCore.subscriptions).length
    );
    expect(cleaned2).toEqual(cleaned1); // Strictly idempotent!

    // Scenario M: Launch project, advance to Human Gate, save & reload mid-project -> state & gate restored cleanly
    const idea = STUDIO_IDEA_CATALOG[0];
    state = launchStudioProjectAction(
      state,
      {
        ideaId: idea.id,
        title: 'Reload Safe Website',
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
        accountId: sub.accountId,
        subscriptionInstanceId: sub.id,
        mainModelId: 'openai/gpt-5',
        fallbackModelId: null,
        useRouterPolicy: true,
        autonomyMode: 'balanced',
        teamRoles: ['planner', 'coder', 'qa'],
      },
      t0 + 1_000
    ).state;

    state = fastForwardGameSimulation(state, 190, t0 + 2_000).state;
    const gateProjBefore = state.studioProjects[0];
    expect(gateProjBefore.activeGate?.gateType).toBe('requirements_review');

    const saveJson = JSON.stringify({ ...state, lastSavedAt: t0 + 2_000 });
    const reloaded = parseAndApplyOffline(saveJson, t0 + 62_000);
    expect(reloaded.state.studioProjects.length).toBe(1);
    expect(reloaded.state.studioProjects[0].activeGate?.gateType).toBe('requirements_review');
    expect(reloaded.state.studioProjects[0].timeline.length).toBe(
      gateProjBefore.timeline.length
    );
    expect(sub.accountId in reloaded.state.aiCore.accounts).toBe(true);
  });
});
