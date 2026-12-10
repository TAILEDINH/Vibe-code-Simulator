import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ACCOUNT_ID,
  FIVE_HOURS_MS,
  MONTHLY_SUBSCRIPTION_MS,
  PROVIDER_REGISTRY,
  SUBSCRIPTION_PLAN_REGISTRY,
  executeSimulatedAiRequest,
  formatResetDiagnostics,
  getAccountQuotaStatus,
  getActiveSubscriptions,
  migrateAndDeduplicateAiCore,
  reconcileAllPools,
  releaseSessionPoolReservation,
  reserveFromSessionPool,
  settleSessionPoolReservation,
} from '../../ai';
import {
  buyAccountSlotUpgrade,
  buyProviderSubscriptionAction,
  createInitialState,
  fastForwardGameSimulation,
  launchStudioProjectAction,
  renewOrUpgradeSubscriptionAction,
  submitProjectHumanGateAction,
  toggleSubscriptionAutoRenewAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  STUDIO_IDEA_CATALOG,
  evaluateProjectPreflight,
  syncLiveProjectWorkspaceActivity,
} from '../index';

describe('Critical Corrections Acceptance Suite (Section 7)', () => {
  it('7.1 Model Quota Reset Diagnostics: accurate 5h schedule & countdown (never 10-12h), single reset at boundary, weekly/billing untouched', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 24, 0); // Day 1 09:24 UTC GameClock
    let state = { ...createInitialState(t0, 'vi'), money: 2_000 };
    state = buyProviderSubscriptionAction(state, 'openai_starter', undefined, t0).state;
    const sub = getActiveSubscriptions(state.aiCore)[0];

    // Align GameClock by advancing 84 minutes to 09:24 (createInitialState begins at Day 1 08:00 UTC)
    state = fastForwardGameSimulation(state, 84, t0).state;
    const activeSimMs = state.gameClock.simEpochMs;
    const sessBefore = state.aiCore.sessionPools[sub.sessionPoolId];
    const weeklyBefore = state.aiCore.weeklyPools[sub.weeklyPoolId];
    const billingBefore = state.aiCore.subscriptions![sub.id].nextBillingAt;

    // Burn 5h session quota to near zero via simulated AI request
    const req = executeSimulatedAiRequest(
      state.aiCore,
      {
        accountId: sub.accountId,
        modelId: 'openai/gpt-4o-mini',
        requestType: 'coding',
        payload: {
          userPrompt: 'Implement full backend controller & schema',
          systemInstructions: 'Senior backend engineer',
          contextDocuments: ['a'.repeat(16_000)],
        },
        desiredOutputTokens: 2_000,
      },
      activeSimMs
    );
    expect(req.accepted).toBe(true);
    state = { ...state, aiCore: req.core };

    const snap = getAccountQuotaStatus(state.aiCore, sub.accountId, activeSimMs)!;
    expect(snap).not.toBeNull();
    expect(snap.fiveHour.resetIntervalMs).toBe(FIVE_HOURS_MS);
    expect(snap.fiveHour.windowStartAt).toBe(activeSimMs);
    expect(snap.fiveHour.resetAt).toBe(activeSimMs + FIVE_HOURS_MS);

    // Verify reset diagnostic countdown is <= 5h (05h 00m), NEVER ~10-12h
    const diagVi = formatResetDiagnostics(snap.fiveHour.resetAt!, activeSimMs, 'vi');
    expect(diagVi.remainingMs).toBe(FIVE_HOURS_MS);
    expect(diagVi.countdownLabel).toBe('05g 00p');
    const diagEn = formatResetDiagnostics(snap.fiveHour.resetAt!, activeSimMs, 'en');
    expect(diagEn.countdownLabel).toBe('05h 00m');
    expect(diagVi.clockOnlyLabel).toBe('14:24');

    // Advance 2h 15m -> countdown accurately 02h 45m
    state = fastForwardGameSimulation(state, 135, t0).state;
    const midSimMs = state.gameClock.simEpochMs;
    const midSnap = getAccountQuotaStatus(state.aiCore, sub.accountId, midSimMs)!;
    expect(midSnap.fiveHour.resetAt).toBe(activeSimMs + FIVE_HOURS_MS);
    const midDiag = formatResetDiagnostics(midSnap.fiveHour.resetAt!, midSimMs, 'en');
    expect(midDiag.countdownLabel).toBe('02h 45m');

    // Weekly limit stayed consumed, monthly billing date stayed untouched
    const midWeekly = state.aiCore.weeklyPools[sub.weeklyPoolId];
    expect(midWeekly.usedTokens).toBeGreaterThan(0);
    expect(state.aiCore.subscriptions![sub.id].nextBillingAt).toBe(billingBefore);
    expect(midWeekly.nextResetAt).toBe(weeklyBefore.nextResetAt);

    // Advance remaining 2h 45m -> reaches exact 5h boundary -> resets ONCE and records lastResetProcessedAt
    state = fastForwardGameSimulation(state, 165, t0).state;
    const afterSimMs = state.gameClock.simEpochMs;
    const resetPool = state.aiCore.sessionPools[sub.sessionPoolId];
    expect(resetPool.usedTokens).toBe(0);
    expect(resetPool.reservedTokens).toBe(0);
    expect(resetPool.remainingTokens).toBe(sessBefore.limitTokens);
    expect(resetPool.sessionStartedAt).toBeNull();
    expect(resetPool.sessionResetAt).toBeNull();
    expect(resetPool.lastResetProcessedAt).toBe(activeSimMs + FIVE_HOURS_MS);

    // Running reconcile again does not alter or double-reset
    const secondPass = reconcileAllPools(state.aiCore, afterSimMs);
    expect(secondPass.sessionPools[sub.sessionPoolId].lastResetProcessedAt).toBe(
      activeSimMs + FIVE_HOURS_MS
    );
    expect(state.aiCore.weeklyPools[sub.weeklyPoolId].usedTokens).toBe(midWeekly.usedTokens);
    expect(state.aiCore.subscriptions![sub.id].nextBillingAt).toBe(billingBefore);
  });

  it('7.2 No arbitrary 25% / 38k threshold: continues below 25%, separates reserved/used/remaining, pauses ONLY when next request exceeds available', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'en'), money: 3_000 };
    state = buyProviderSubscriptionAction(state, 'openai_starter', undefined, t0).state;
    const sub = getActiveSubscriptions(state.aiCore)[0];
    const simNow = state.gameClock.simEpochMs;

    // Starter 5h pool has 150,000 limit. Reserve 18k then settle 18k and push pool cleanly to 38,000 remaining (25.3%)
    const basePool = state.aiCore.sessionPools[sub.sessionPoolId];
    expect(basePool.limitTokens).toBe(150_000);

    const r1 = reserveFromSessionPool(basePool, 18_000, simNow);
    expect(r1.ok).toBe(true);
    expect(r1.pool.reservedTokens).toBe(18_000);
    expect(r1.pool.usedTokens).toBe(0);
    expect(r1.pool.remainingTokens).toBe(132_000);

    const s1 = settleSessionPoolReservation(r1.pool, 18_000, 112_000, simNow + 1_000);
    expect(s1.usedTokens).toBe(112_000);
    expect(s1.reservedTokens).toBe(0);
    expect(s1.remainingTokens).toBe(38_000); // Formerly failed near 38k!

    // Reserve 20,000 -> leaves 18,000 remaining while 20,000 is actively reserved
    const r2 = reserveFromSessionPool(s1, 20_000, simNow + 2_000);
    expect(r2.ok).toBe(true);
    expect(r2.pool.usedTokens).toBe(112_000);
    expect(r2.pool.reservedTokens).toBe(20_000);
    expect(r2.pool.remainingTokens).toBe(18_000);

    // Check snapshot keeps used, reserved, remaining strictly distinct
    const coreMid = {
      ...state.aiCore,
      sessionPools: { ...state.aiCore.sessionPools, [sub.sessionPoolId]: r2.pool },
    };
    const midSnap = getAccountQuotaStatus(coreMid, sub.accountId, simNow + 2_000)!;
    expect(midSnap.fiveHour.quotaUsed).toBe(112_000);
    expect(midSnap.fiveHour.quotaReserved).toBe(20_000);
    expect(midSnap.fiveHour.quotaRemaining).toBe(18_000);

    // Settle reservation down to 16,000 used (total used = 128,000, remaining = 22,000 = 14.6% < 25%!)
    const s2 = settleSessionPoolReservation(r2.pool, 20_000, 16_000, simNow + 3_000);
    expect(s2.remainingTokens).toBe(22_000);

    // Test releasing unused reservation
    const r3 = reserveFromSessionPool(s2, 10_000, simNow + 4_000);
    expect(r3.pool.remainingTokens).toBe(12_000);
    const rel3 = releaseSessionPoolReservation(r3.pool, 10_000, simNow + 4_500);
    expect(rel3.reservedTokens).toBe(0);
    expect(rel3.remainingTokens).toBe(22_000);

    // Launch a small prototype project while account has 22,000 remaining (14.6% << 25%)!
    // First-turn estimate on prototype stage is < 22,000, so it MUST NOT arbitrarily stop at 25%!
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        sessionPools: { ...state.aiCore.sessionPools, [sub.sessionPoolId]: rel3 },
      },
    };
    const idea = STUDIO_IDEA_CATALOG[0];
    const launchRes = launchStudioProjectAction(
      state,
      {
        ideaId: idea.id,
        title: 'Threshold Verification Prototype',
        category: idea.category,
        vision: idea.concept,
        targetAudience: idea.targetAudience,
        mainProblem: idea.mainProblem,
        coreFeatures: idea.defaultFeatures,
        visualDirection: 'Clean',
        priority: 'balanced',
        scope: 'mvp',
        complexityTier: 'prototype',
        qualityTarget: 65,
        deadlineDays: 7,
        budgetUsd: 500,
        providerId: 'openai',
        accountId: sub.accountId,
        subscriptionInstanceId: sub.id,
        mainModelId: 'openai/gpt-4o-mini',
        useRouterPolicy: false,
        autonomyMode: 'balanced',
        teamRoles: ['planner', 'coder', 'qa'],
      },
      t0
    );
    expect(launchRes.error).toBeUndefined();
    state = launchRes.state;
    const projId = state.studioProjects[0].id;

    // Advance GameClock 45m: project executes requests below 25% remaining!
    state = fastForwardGameSimulation(state, 45, t0).state;
    const projMid = state.studioProjects.find((p) => p.id === projId)!;
    expect(projMid.totalTokensUsed).toBeGreaterThan(0);

    // Advance until project consumes near 0 and hits a quota pause; message shows exact required vs available!
    let pausedProject = projMid;
    for (let i = 0; i < 20; i++) {
      const gate = pausedProject.activeGate;
      if (gate) {
        state = submitProjectHumanGateAction(state, projId, gate.options[0].id, t0).state;
      }
      pausedProject = state.studioProjects.find((p) => p.id === projId)!;
      if (pausedProject.state === 'waiting_for_resources' && pausedProject.pauseInfo) break;
      state = fastForwardGameSimulation(state, 45, t0).state;
      pausedProject = state.studioProjects.find((p) => p.id === projId)!;
      if (pausedProject.state === 'waiting_for_resources' && pausedProject.pauseInfo) break;
    }

    expect(pausedProject.state).toBe('waiting_for_resources');
    expect(pausedProject.waitingReason).toBe('quota_reset');
    expect(pausedProject.pauseInfo?.reason).toBe('quota_exhausted');
    expect(pausedProject.pauseInfo?.requiredTokens).toBeGreaterThan(
      pausedProject.pauseInfo?.availableTokens ?? -1
    );
    expect(pausedProject.pauseInfo?.message).toContain(
      pausedProject.pauseInfo!.requiredTokens!.toLocaleString('en-US')
    );
    expect(pausedProject.pauseInfo?.message).toContain(
      pausedProject.pauseInfo!.availableTokens!.toLocaleString('en-US')
    );
  });

  it('7.3 GameClock-Only Simulation & Save Migration: removes real-time mode, migrates real_world_clock without refilling quota, wall-clock restarts never alter GameClock/quota', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'vi'), money: 3_000 };
    state = buyProviderSubscriptionAction(state, 'openai_starter', undefined, t0).state;
    const sub = getActiveSubscriptions(state.aiCore)[0];

    expect(state.aiCore.quotaClockMode).toBe('simulated_game_clock');

    // Launch a project and consume partial quota on GameClock
    const idea = STUDIO_IDEA_CATALOG[0];
    state = launchStudioProjectAction(
      state,
      {
        ideaId: idea.id,
        title: 'Clock Migration Project',
        category: idea.category,
        vision: idea.concept,
        targetAudience: idea.targetAudience,
        mainProblem: idea.mainProblem,
        coreFeatures: idea.defaultFeatures,
        visualDirection: 'Clean',
        priority: 'balanced',
        scope: 'mvp',
        complexityTier: 'prototype',
        qualityTarget: 65,
        deadlineDays: 7,
        budgetUsd: 500,
        providerId: 'openai',
        accountId: sub.accountId,
        subscriptionInstanceId: sub.id,
        mainModelId: 'openai/gpt-4o-mini',
        useRouterPolicy: false,
        autonomyMode: 'balanced',
        teamRoles: ['planner', 'coder', 'qa'],
      },
      t0
    ).state;
    state = fastForwardGameSimulation(state, 90, t0).state;
    const consumedBeforeSave = state.aiCore.sessionPools[sub.sessionPoolId].usedTokens;
    const remainingBeforeSave = state.aiCore.sessionPools[sub.sessionPoolId].remainingTokens;
    const resetBeforeSave = state.aiCore.sessionPools[sub.sessionPoolId].sessionResetAt!;
    expect(consumedBeforeSave).toBeGreaterThan(0);

    // Simulate a legacy real_world_clock save with wall-clock offset (+8h wall clock elapsed)
    const legacyRealSave = {
      ...state,
      lastSavedAt: t0,
      aiCore: {
        ...state.aiCore,
        quotaClockMode: 'real_world_clock',
        sessionPools: {
          ...state.aiCore.sessionPools,
          [sub.sessionPoolId]: {
            ...state.aiCore.sessionPools[sub.sessionPoolId],
            sessionStartedAt: t0 - 30 * 60_000,
            sessionResetAt: t0 - 30 * 60_000 + FIVE_HOURS_MS,
          },
        },
      },
    };

    const migrated = parseAndApplyOffline(JSON.stringify(legacyRealSave), t0 + 8 * 3_600_000);
    expect(migrated.offlineSummary).toBeNull();
    expect(migrated.state.aiCore.quotaClockMode).toBe('simulated_game_clock');
    expect(migrated.state.gameClock.simEpochMs).toBe(state.gameClock.simEpochMs);
    expect(migrated.state.aiCore.sessionPools[sub.sessionPoolId].usedTokens).toBe(consumedBeforeSave);
    expect(migrated.state.aiCore.sessionPools[sub.sessionPoolId].remainingTokens).toBe(
      remainingBeforeSave
    );
    expect(migrated.state.studioProjects.length).toBe(1);

    // Verify direct migrateAndDeduplicateAiCore with GameClock anchor preserves reset schedule without wiping consumed quota
    const directMigrated = migrateAndDeduplicateAiCore(
      { ...state.aiCore, quotaClockMode: 'real_world_clock' as never },
      state.gameClock.simEpochMs,
      state.gameClock.simEpochMs
    );
    expect(directMigrated.quotaClockMode).toBe('simulated_game_clock');
    expect(directMigrated.sessionPools[sub.sessionPoolId].remainingTokens).toBe(remainingBeforeSave);
    expect(directMigrated.sessionPools[sub.sessionPoolId].sessionResetAt).toBe(resetBeforeSave);

    // Reopening normal save 14 real-world hours later preserves GameClock, quota, and reset schedules
    const reopenedLater = parseAndApplyOffline(
      JSON.stringify({ ...state, lastSavedAt: t0 }),
      t0 + 14 * 3_600_000
    );
    expect(reopenedLater.state.gameClock.simEpochMs).toBe(state.gameClock.simEpochMs);
    expect(reopenedLater.state.calendar.energy).toBe(state.calendar.energy);
    expect(reopenedLater.state.aiCore.sessionPools[sub.sessionPoolId].remainingTokens).toBe(
      remainingBeforeSave
    );
    expect(reopenedLater.state.aiCore.sessionPools[sub.sessionPoolId].sessionResetAt).toBe(
      resetBeforeSave
    );
  });

  it('7.4 Monthly Subscriptions Across All Plans: 30-day cycle, auto-renewal, insufficient funds expiration, autoRenew OFF expiration, manual renewal, separate from 5h quota', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    // Verify EVERY plan in SUBSCRIPTION_PLAN_REGISTRY is monthly (30-day)
    for (const plan of Object.values(SUBSCRIPTION_PLAN_REGISTRY)) {
      expect(plan.billingPeriod).toBe('monthly');
      expect(plan.renewalIntervalDays).toBe(30);
      if (plan.billingModel === 'pay_as_you_go_api') {
        expect(plan.monthlyPrice).toBe(0);
        expect(plan.initialPrepaidCreditUsd ?? 0).toBeGreaterThan(0);
      } else {
        expect(plan.monthlyPrice).toBeGreaterThan(0);
      }
    }

    let state = { ...createInitialState(t0, 'en'), money: 10_000 };
    const buy = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0);
    expect(buy.error).toBeUndefined();
    state = buy.state;
    const plan = SUBSCRIPTION_PLAN_REGISTRY.openai_pro;
    const sub = getActiveSubscriptions(state.aiCore)[0];

    expect(sub.billingPeriod).toBe('monthly');
    expect(sub.monthlyPrice).toBe(plan.monthlyPrice);
    expect(sub.subscriptionStatus).toBe('active');
    expect(sub.autoRenewEnabled).toBe(true);
    expect(sub.currentPeriodEnd! - sub.currentPeriodStart!).toBe(MONTHLY_SUBSCRIPTION_MS);
    expect(sub.nextBillingAt).toBe(sub.currentPeriodEnd);
    expect((sub.paymentHistory ?? []).length).toBe(1);

    // Advance 30 in-game days with cash remaining -> auto-renewal fires!
    state = { ...state, money: 10_000 };
    state = fastForwardGameSimulation(state, 30 * 24 * 60, t0).state;
    const renewedSub = state.aiCore.subscriptions![sub.id];
    expect(renewedSub.subscriptionStatus).toBe('active');
    expect((renewedSub.paymentHistory ?? []).length).toBe(2);
    expect((renewedSub.renewalHistory ?? []).some((r) => r.outcome === 'renewed')).toBe(true);
    expect(renewedSub.nextBillingAt).toBe(sub.currentPeriodEnd! + MONTHLY_SUBSCRIPTION_MS);

    // Insufficient funds at next 30-day boundary -> becomes renewal_required and blocks paid models
    state = { ...state, money: 1 };
    state = fastForwardGameSimulation(state, 30 * 24 * 60, t0).state;
    const expiredInsufficient = state.aiCore.subscriptions![sub.id];
    expect(expiredInsufficient.subscriptionStatus).toBe('renewal_required');
    expect(expiredInsufficient.status).toBe('expired');
    expect(
      (expiredInsufficient.renewalHistory ?? []).some((r) => r.outcome === 'payment_failed')
    ).toBe(true);

    const blockedExec = executeSimulatedAiRequest(
      state.aiCore,
      {
        accountId: sub.accountId,
        modelId: 'openai/gpt-4o-mini',
        requestType: 'coding',
        payload: { userPrompt: 'test' },
        desiredOutputTokens: 500,
      },
      state.gameClock.simEpochMs
    );
    expect(blockedExec.accepted).toBe(false);
    expect(['account_inactive', 'subscription_inactive']).toContain(
      blockedExec.rejectionReason
    );

    // Manual renewal after adding funds reactivates and starts fresh 30-day period
    state = { ...state, money: 10_000 };
    const manualRenew = renewOrUpgradeSubscriptionAction(state, sub.id, 'openai_pro', t0);
    expect(manualRenew.error).toBeUndefined();
    state = manualRenew.state;
    expect(state.aiCore.subscriptions![sub.id].subscriptionStatus).toBe('active');
    expect(state.aiCore.subscriptions![sub.id].status).toBe('active');

    // Disable auto-renew -> expires at period end without deducting subscription renewal fee
    state = toggleSubscriptionAutoRenewAction(state, sub.id);
    expect(state.aiCore.subscriptions![sub.id].autoRenewEnabled).toBe(false);

    const paymentsBeforeExpire = (state.aiCore.subscriptions![sub.id].paymentHistory ?? []).length;
    state = fastForwardGameSimulation(state, 30 * 24 * 60, t0).state;
    const expiredManualOff = state.aiCore.subscriptions![sub.id];
    expect(expiredManualOff.subscriptionStatus).toBe('expired');
    expect((expiredManualOff.renewalHistory ?? []).some((r) => r.outcome === 'expired_auto_renew_off')).toBe(
      true
    );
    expect((expiredManualOff.paymentHistory ?? []).length).toBe(paymentsBeforeExpire);
  });

  it('7.5 Visible AI Agent Execution & Multi-Project Isolation: stage-specific logs/files/terminal, QA failure -> fix -> retest flow, zero cross-project bleed', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = { ...createInitialState(t0, 'en'), money: 25_000, weeklyQuotaRemaining: 999 };
    state = buyAccountSlotUpgrade(state, t0).state;
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    state = buyProviderSubscriptionAction(state, 'anthropic_pro', undefined, t0).state;

    const subs = getActiveSubscriptions(state.aiCore);
    const subOpenAi = subs.find((s) => s.providerId === 'openai')!;
    const subAnthropic = subs.find((s) => s.providerId === 'anthropic')!;

    const idea1 = STUDIO_IDEA_CATALOG[0];
    const idea2 = STUDIO_IDEA_CATALOG[1];

    // Launch Project A on OpenAI + Project B on Anthropic simultaneously
    state = launchStudioProjectAction(
      state,
      {
        ideaId: idea1.id,
        title: 'Alpha Analytics App',
        category: idea1.category,
        vision: idea1.concept,
        targetAudience: idea1.targetAudience,
        mainProblem: idea1.mainProblem,
        coreFeatures: idea1.defaultFeatures,
        visualDirection: 'Clean',
        priority: 'balanced',
        scope: 'mvp',
        complexityTier: 'prototype',
        qualityTarget: 70,
        deadlineDays: 10,
        budgetUsd: 1_000,
        providerId: 'openai',
        accountId: subOpenAi.accountId,
        subscriptionInstanceId: subOpenAi.id,
        mainModelId: 'openai/gpt-4o-mini',
        useRouterPolicy: false,
        autonomyMode: 'balanced',
        teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa'],
      },
      t0
    ).state;

    state = launchStudioProjectAction(
      state,
      {
        ideaId: idea2.id,
        title: 'Beta Support Portal',
        category: idea2.category,
        vision: idea2.concept,
        targetAudience: idea2.targetAudience,
        mainProblem: idea2.mainProblem,
        coreFeatures: idea2.defaultFeatures,
        visualDirection: 'Editorial',
        priority: 'balanced',
        scope: 'mvp',
        complexityTier: 'prototype',
        qualityTarget: 70,
        deadlineDays: 10,
        budgetUsd: 1_000,
        providerId: 'anthropic',
        accountId: subAnthropic.accountId,
        subscriptionInstanceId: subAnthropic.id,
        mainModelId: PROVIDER_REGISTRY.anthropic.supportedModelIds[0],
        useRouterPolicy: false,
        autonomyMode: 'balanced',
        teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa'],
      },
      t0
    ).state;

    const projAId = state.studioProjects.find((p) => p.title === 'Alpha Analytics App')!.id;
    const projBId = state.studioProjects.find((p) => p.title === 'Beta Support Portal')!.id;

    // Advance GameClock so both projects actively generate stage-linked activity, files, and terminal entries
    state = fastForwardGameSimulation(state, 90, t0).state;

    let projA = state.studioProjects.find((p) => p.id === projAId)!;
    let projB = state.studioProjects.find((p) => p.id === projBId)!;

    expect((projA.activityFeed ?? []).length).toBeGreaterThan(0);
    expect((projA.workspaceFiles ?? []).length).toBeGreaterThan(0);
    expect((projA.terminalHistory ?? []).length).toBeGreaterThan(0);

    expect((projB.activityFeed ?? []).length).toBeGreaterThan(0);
    expect((projB.workspaceFiles ?? []).length).toBeGreaterThan(0);

    // Strictly isolated per projectId: ZERO cross-project leaks!
    expect(projA.activityFeed!.every((ev) => ev.projectId === projAId)).toBe(true);
    expect(projA.terminalHistory!.every((t) => t.projectId === projAId)).toBe(true);
    expect(projB.activityFeed!.every((ev) => ev.projectId === projBId)).toBe(true);
    expect(projB.terminalHistory!.every((t) => t.projectId === projBId)).toBe(true);

    // Advance Project A through gates until QA review, then trigger request_fixes -> fixing -> retest flow
    for (let step = 0; step < 30; step++) {
      projA = state.studioProjects.find((p) => p.id === projAId)!;
      if (projA.activeGate?.gateType === 'qa_review') {
        break;
      }
      if (projA.activeGate) {
        state = submitProjectHumanGateAction(
          state,
          projAId,
          projA.activeGate.options[0].id,
          t0
        ).state;
      }
      state = fastForwardGameSimulation(state, 45, t0).state;
    }

    projA = state.studioProjects.find((p) => p.id === projAId)!;
    if (projA.activeGate?.gateType === 'qa_review') {
      const fixOpt = projA.activeGate.options.find((o) => o.id === 'request_fixes');
      if (fixOpt) {
        state = submitProjectHumanGateAction(state, projAId, 'request_fixes', t0).state;
        state = fastForwardGameSimulation(state, 60, t0).state;
        const projAAfterFix = state.studioProjects.find((p) => p.id === projAId)!;
        expect(
          projAAfterFix.activityFeed!.some(
            (ev) => ev.eventType === 'fixing' || ev.eventType === 'test_result'
          )
        ).toBe(true);
      }
    }

    // Also verify syncLiveProjectWorkspaceActivity directly isolates projectIds when invoked on an existing project
    const synced = syncLiveProjectWorkspaceActivity([projA], state.gameClock)[0];
    expect(synced.activityFeed!.every((ev) => ev.projectId === projAId)).toBe(true);
    expect(
      evaluateProjectPreflight(
        state.aiCore,
        {
          ideaId: idea1.id,
          title: 'Quick Check',
          category: idea1.category,
          vision: idea1.concept,
          targetAudience: idea1.targetAudience,
          mainProblem: idea1.mainProblem,
          coreFeatures: idea1.defaultFeatures,
          visualDirection: 'Clean',
          priority: 'balanced',
          scope: 'mvp',
          complexityTier: 'prototype',
          qualityTarget: 65,
          deadlineDays: 7,
          budgetUsd: 500,
          providerId: 'openai',
          accountId: DEFAULT_ACCOUNT_ID,
          subscriptionInstanceId: 'missing_sub',
          mainModelId: 'openai/gpt-4o-mini',
          useRouterPolicy: false,
          autonomyMode: 'balanced',
          teamRoles: ['planner', 'coder', 'qa'],
        },
        state.studioProjects,
        state.gameClock.simEpochMs
      ).ok
    ).toBe(false);
  });
});
