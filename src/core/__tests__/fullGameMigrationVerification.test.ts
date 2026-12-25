import { describe, expect, it } from 'vitest';
import {
  PROVIDER_LIST,
  SUBSCRIPTION_PLAN_REGISTRY,
  getAccountCanonicalStatus,
  reserveRequest,
} from '../ai';
import { ACADEMY_LESSONS } from '../academy';
import {
  getAppEdition,
  isDemoCategoryAllowed,
  isDemoEdition,
  isDemoLessonAllowed,
  isDemoProviderAllowed,
  resolveRuntimeAppEdition,
} from '../demo';
import {
  STUDIO_IDEA_CATALOG,
  type ProjectSetupConfig,
} from '../projects';
import {
  advanceGameTime,
  buyProviderSubscriptionAction,
  createInitialState,
  launchStudioProjectAction,
  sleepAndAdvanceDayAction,
  unlockAiRouterAction,
} from '../../engine/simulation';
import { SAVE_STORAGE_KEY, parseAndApplyOffline } from '../../engine/storage';

describe('Full Game Migration & Consolidation Verification', () => {
  it('defaults to Full Game edition without Demo restrictions', () => {
    expect(resolveRuntimeAppEdition({}, false)).toBe('full');
    expect(resolveRuntimeAppEdition({}, true)).toBe('full');
    expect(getAppEdition()).toBe('full');
    expect(isDemoEdition()).toBe(false);
    expect(SAVE_STORAGE_KEY).toBe('ivcs_life_sim_save_v2');
  });

  it('unlocks all product categories, all 13 AI providers, and full Academy curriculum', () => {
    const categories = ['website', 'mobile_app', 'desktop_app', 'developer_tool', 'saas'];
    for (const cat of categories) {
      expect(isDemoCategoryAllowed(cat)).toBe(true);
    }

    expect(PROVIDER_LIST.length).toBeGreaterThanOrEqual(13);
    for (const p of PROVIDER_LIST) {
      expect(isDemoProviderAllowed(p.id)).toBe(true);
    }

    expect(ACADEMY_LESSONS.length).toBeGreaterThan(10);
    for (const lesson of ACADEMY_LESSONS) {
      expect(isDemoLessonAllowed(lesson.id)).toBe(true);
    }
  });

  it('unlocks AI Router and supports launching > 2 projects without Demo product cap', () => {
    let state = { ...createInitialState('en'), money: 5000 };
    state = {
      ...state,
      aiCore: {
        ...state.aiCore,
        accountSlotTier: 2,
        maxAccountsAllowed: 4,
      },
    };

    const routerRes = unlockAiRouterAction(state);
    expect(routerRes.error).toBeUndefined();
    state = routerRes.state;
    expect(state.aiCore.router?.unlocked).toBe(true);

    const subPlan = Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
      (p) => p.billingModel === 'fixed_subscription' && p.includedModelIds.length > 0
    )!;
    const bought = buyProviderSubscriptionAction(state, subPlan.id);
    expect(bought.error).toBeUndefined();
    state = bought.state;

    const acct = Object.values(state.aiCore.accounts)[0]!;
    const tpl =
      STUDIO_IDEA_CATALOG.find((i) => i.category === 'desktop_app') ??
      STUDIO_IDEA_CATALOG[0]!;

    const makeSetup = (idx: number): ProjectSetupConfig => ({
      ideaId: tpl.id,
      title: `Full Game Product ${idx}`,
      category: tpl.category,
      vision: 'Full-featured product',
      targetAudience: 'Developers',
      mainProblem: 'Workflow bottlenecks',
      coreFeatures: ['Core Engine', 'Analytics'],
      visualDirection: 'minimal_saas',
      priority: 'balanced',
      scope: 'mvp',
      complexityTier: 'prototype',
      monetizationModel: 'subscription',
      qualityTarget: 75,
      deadlineDays: 10,
      budgetUsd: 0,
      providerId: acct.providerId,
      accountId: acct.id,
      subscriptionInstanceId: acct.subscriptionInstanceId ?? null,
      mainModelId: acct.allowedModelIds[0]!,
      fallbackModelId: null,
      useRouterPolicy: false,
      autonomyMode: 'balanced',
      teamRoles: ['planner', 'researcher', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
      contextFocusMode: 'focused',
      skills: state.skills,
    });

    const baseLaunched = launchStudioProjectAction(state, makeSetup(1));
    expect(baseLaunched.error).toBeUndefined();
    state = baseLaunched.state;
    // Simulate 2 already-released products in productRegistry (which would block a 3rd in Demo)
    state = {
      ...state,
      productRegistry: [
        { productId: 'prod_1', title: 'Released 1', category: 'website', version: '1.0.0', currentStatus: 'live' } as any,
        { productId: 'prod_2', title: 'Released 2', category: 'mobile_app', version: '1.0.0', currentStatus: 'live' } as any,
      ],
    };
    const thirdLaunch = launchStudioProjectAction(state, makeSetup(3));
    expect(thirdLaunch.error).toBeUndefined();
    expect(thirdLaunch.state.studioProjects.length).toBe(2);
  });

  it('supports PAYG API without 5h/weekly quota blocks, smooth fast-forward, Sleep next-08:00, and save/reload in Full Game', () => {
    let state = { ...createInitialState('en'), money: 1000 };
    const paygPlan = Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
      (p) => p.billingModel === 'pay_as_you_go_api'
    )!;
    const bought = buyProviderSubscriptionAction(state, paygPlan.id);
    expect(bought.error).toBeUndefined();
    state = bought.state;

    const apiAcct = Object.values(state.aiCore.accounts).find(
      (a) => a.budget.billingModel === 'pay_as_you_go_api'
    )!;
    const zeroedCore = {
      ...state.aiCore,
      sessionPools: {
        ...state.aiCore.sessionPools,
        [apiAcct.sessionPoolId]: {
          ...state.aiCore.sessionPools[apiAcct.sessionPoolId]!,
          usedTokens: state.aiCore.sessionPools[apiAcct.sessionPoolId]!.limitTokens,
          remainingTokens: 0,
          quotaRemaining: 0,
          status: 'exhausted' as const,
        },
      },
    };
    const canonical = getAccountCanonicalStatus(zeroedCore, apiAcct.id, state.gameClock.simEpochMs);
    expect(canonical.eligible).toBe(true);

    const req = reserveRequest(
      zeroedCore,
      {
        requestId: 'req_full_payg_1',
        accountId: apiAcct.id,
        modelId: apiAcct.allowedModelIds[0]!,
        requestType: 'project_planning',
        payload: { systemPrompt: 'Plan', userPrompt: 'Build Full Game app' },
        desiredOutputTokens: 1000,
      },
      state.gameClock.simEpochMs
    );
    expect(req.accepted).toBe(true);

    // Midnight + Sleep -> same morning 08:00
    const midnightMs = Date.UTC(2026, 6, 8, 0, 45, 0, 0);
    const ff = advanceGameTime(
      { ...state, gameClock: { ...state.gameClock, simEpochMs: midnightMs } },
      60,
      'fast_forward'
    );
    expect(ff.state.gameClock.simEpochMs).toBe(Date.UTC(2026, 6, 8, 1, 45, 0, 0));
    const slept = sleepAndAdvanceDayAction(ff.state);
    expect(slept.state.gameClock.simEpochMs).toBe(Date.UTC(2026, 6, 8, 8, 0, 0, 0));

    // Save/reload round-trip
    const parsed = parseAndApplyOffline(JSON.stringify(slept.state), Date.now());
    expect(parsed).not.toBeNull();
    expect(parsed!.state.gameClock.simEpochMs).toBe(Date.UTC(2026, 6, 8, 8, 0, 0, 0));
  });
});
