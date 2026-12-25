import { afterEach, describe, expect, it } from 'vitest';
import {
  DEMO_ALLOWED_LESSON_IDS,
  DEMO_MAX_LAUNCHED_PRODUCTS,
  DEMO_UNAVAILABLE_LABEL,
  getDemoActiveProjectCount,
  getDemoLaunchesCompleted,
  getDemoLaunchesRemaining,
  isDemoCategoryAllowed,
  resolveRuntimeAppEdition,
  setDemoEditionOverrideForTests,
} from '../index';
import { getCurrentObjective } from '../../../engine/objectives';
import { ACADEMY_LESSONS } from '../../academy';
import {
  STUDIO_IDEA_CATALOG,
  type ProjectSetupConfig,
  type StudioIdeaCategory,
  evaluateProjectPreflight,
  isProjectRouterAutomatic,
} from '../../projects';
import {
  activateProductOperationsAction,
  buyProviderSubscriptionAction,
  completeAcademyLessonWithResultAction,
  createInitialState,
  launchStudioProjectAction,
  saveAcademyLessonStepAction,
  selectSubscriptionModelAction,
  setAiRouterEnabledAction,
  startProductVersionProjectAction,
  submitProjectHumanGateAction,
  switchProjectAccountAction,
  tickGameSimulation,
  unlockAiRouterAction,
  upgradeWorldStageAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import type { GameState } from '../../../types/game';

function makeStarterSetup(
  state: GameState,
  category: StudioIdeaCategory,
  title = `Test ${category}`
): ProjectSetupConfig {
  const subs = Object.values(state.aiCore.subscriptions ?? {});
  const sub = subs[0]!;
  const acct = state.aiCore.accounts[sub.accountId]!;
  const modelId = sub.selectedModelId ?? sub.entitlements.allowedModelIds[0]!;
  const tpl =
    STUDIO_IDEA_CATALOG.find((i) => i.category === category) ??
    STUDIO_IDEA_CATALOG[0];

  return {
    ideaId: tpl.id,
    title,
    category,
    vision: 'Build a reliable MVP.',
    targetAudience: 'Indie creators',
    mainProblem: 'Manual repetitive tasks',
    coreFeatures: ['Core workflow', 'Clean UI'],
    visualDirection: 'minimal_saas',
    priority: 'balanced',
    scope: 'mvp',
    complexityTier: 'prototype',
    monetizationModel: category === 'website' ? 'advertising' : 'subscription',
    qualityTarget: 75,
    deadlineDays: 7,
    budgetUsd: 0,
    providerId: sub.providerId,
    accountId: acct.id,
    subscriptionInstanceId: sub.id,
    mainModelId: modelId,
    fallbackModelId: null,
    useRouterPolicy: false,
    autonomyMode: 'guided',
    teamRoles: ['planner', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
    contextFocusMode: 'focused',
    skills: state.skills,
  };
}

function advanceProjectToCompletion(
  initialState: GameState,
  projectId: string,
  baseNow: number
): GameState {
  let state = initialState;
  let now = baseNow;

  for (let step = 0; step < 260; step++) {
    const proj = state.studioProjects.find((p) => p.id === projectId);
    if (!proj) break;
    if (proj.state === 'completed') break;

    if (proj.activeGate) {
      const gateRes = submitProjectHumanGateAction(
        state,
        proj.id,
        proj.activeGate.options[0]!.id,
        now
      );
      state = gateRes.state;
      now += 10_000;
      continue;
    }

    now += 60_000;
    state = tickGameSimulation(state, now).state;
  }
  return state;
}

describe('Vibe Code Simulator — Demo Edition vs Full Game Isolation', () => {
  afterEach(() => {
    setDemoEditionOverrideForTests(null);
  });

  it('preserves Full Game behavior when Demo Edition is OFF', () => {
    setDemoEditionOverrideForTests(false);
    const t0 = Date.UTC(2026, 5, 1, 9, 0);
    let state = createInitialState(t0, 'en');
    state = { ...state, money: 50_000, worldStage: 'stage_3_startup_studio' };

    // Locked-in-demo categories & providers work in Full Game
    const subRes = buyProviderSubscriptionAction(state, 'deepseek_pro', undefined, t0);
    expect(subRes.error).toBeUndefined();
    state = subRes.state;

    const routerRes = unlockAiRouterAction(state, t0);
    expect(routerRes.error).toBeUndefined();
    expect(routerRes.state.aiCore.router?.unlocked).toBe(true);

    const desktopSetup = makeStarterSetup(state, 'desktop_software', 'Full Desktop App');
    const pre = evaluateProjectPreflight(state.aiCore, desktopSetup, state.studioProjects, t0);
    expect(pre.ok).toBe(true);

    // Can launch 3+ products in Full Game
    for (let i = 1; i <= 3; i++) {
      const res = launchStudioProjectAction(
        state,
        makeStarterSetup(state, i === 1 ? 'desktop_software' : 'game', `Full Game #${i}`),
        t0 + i * 1000
      );
      expect(res.error).toBeUndefined();
      state = res.state;
    }
    expect(state.studioProjects.length).toBe(3);
  });

  it('allows only website and mobile_app categories in Demo and blocks all 8 others', () => {
    setDemoEditionOverrideForTests(true);
    const t0 = Date.UTC(2026, 5, 1, 9, 0);
    let state = createInitialState(t0, 'en');
    state = { ...state, money: 10_000 };
    state = buyProviderSubscriptionAction(state, 'openai_starter', undefined, t0).state;

    expect(isDemoCategoryAllowed('website')).toBe(true);
    expect(isDemoCategoryAllowed('mobile_app')).toBe(true);

    const blockedCategories: StudioIdeaCategory[] = [
      'desktop_software',
      'game',
      'automation_tool',
      'marketing_campaign',
      'content_system',
      'research_product',
      'data_analysis',
      'digital_product',
    ];

    for (const cat of blockedCategories) {
      expect(isDemoCategoryAllowed(cat)).toBe(false);
      const setup = makeStarterSetup(state, cat);
      const pre = evaluateProjectPreflight(state.aiCore, setup, state.studioProjects, t0);
      expect(pre.ok).toBe(false);
      expect(pre.blockers).toContain('demo_category_locked');

      const launchRes = launchStudioProjectAction(state, setup, t0);
      expect(launchRes.error).toBeTruthy();
      expect(launchRes.state.studioProjects.length).toBe(0);
    }
  });

  it('enforces 1 active project at a time and does NOT penalize failed or abandoned projects', () => {
    setDemoEditionOverrideForTests(true);
    const t0 = Date.UTC(2026, 5, 1, 9, 0);
    let state = createInitialState(t0, 'en');
    state = { ...state, money: 25_000 };
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;

    // Start project #1
    const r1 = launchStudioProjectAction(state, makeStarterSetup(state, 'website', 'Attempt 1'), t0 + 100);
    expect(r1.error).toBeUndefined();
    state = r1.state;
    expect(getDemoActiveProjectCount(state)).toBe(1);

    // Concurrent 2nd project is blocked while 1st is active
    const rConcurrent = launchStudioProjectAction(
      state,
      makeStarterSetup(state, 'mobile_app', 'Concurrent Try'),
      t0 + 200
    );
    expect(rConcurrent.error).toBeTruthy();
    expect(state.studioProjects.length).toBe(1);

    // Cancel/fail Attempt 1 -> spent resources remain spent, but 0 successful launches consumed!
    const failedState: GameState = {
      ...state,
      studioProjects: state.studioProjects.map((p) => ({ ...p, state: 'cancelled' })),
    };
    const reloaded = parseAndApplyOffline(JSON.stringify(failedState), t0 + 5000).state;
    expect(getDemoActiveProjectCount(reloaded)).toBe(0);
    expect(getDemoLaunchesCompleted(reloaded)).toBe(0);
    expect(getDemoLaunchesRemaining(reloaded)).toBe(DEMO_MAX_LAUNCHED_PRODUCTS);

    // Player can still start and launch 2 full products after an abandoned attempt
    const rRetry = launchStudioProjectAction(
      reloaded,
      makeStarterSetup(reloaded, 'website', 'Real Product 1'),
      t0 + 6000
    );
    expect(rRetry.error).toBeUndefined();
  });

  it.each([
    ['website', 'website'],
    ['mobile_app', 'mobile_app'],
    ['website', 'mobile_app'],
  ] as const)(
    'allows %s + %s full launches, triggers Demo Ending on 2nd launch, and blocks 3rd product after reload',
    (cat1, cat2) => {
      setDemoEditionOverrideForTests(true);
      const t0 = Date.UTC(2026, 5, 1, 9, 0);
      let state = createInitialState(t0, 'en');
      state = { ...state, money: 25_000 };
      state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;

      // Launch Product 1
      const r1 = launchStudioProjectAction(state, makeStarterSetup(state, cat1, 'Launch One'), t0);
      expect(r1.error).toBeUndefined();
      const p1Id = r1.state.studioProjects[0]!.id;
      state = advanceProjectToCompletion(r1.state, p1Id, t0 + 1000);
      expect(getDemoLaunchesCompleted(state)).toBe(1);
      expect(getDemoLaunchesRemaining(state)).toBe(1);
      expect(state.demoState?.demoCompleted).toBe(false);

      // Launch Product 2
      const t2 = state.gameClock.simEpochMs + 1000;
      const r2 = launchStudioProjectAction(state, makeStarterSetup(state, cat2, 'Launch Two'), t2);
      expect(r2.error).toBeUndefined();
      const p2Id = r2.state.studioProjects.find((p) => p.id !== p1Id)!.id;
      state = advanceProjectToCompletion(r2.state, p2Id, t2 + 1000);

      expect(getDemoLaunchesCompleted(state)).toBe(2);
      expect(getDemoLaunchesRemaining(state)).toBe(0);
      expect(state.demoState?.demoCompleted).toBe(true);
      expect(state.demoState?.endingModalDismissed).toBe(false);

      // Reload save and confirm 3rd product & upgrades stay locked while products stay readable
      const reloaded = parseAndApplyOffline(JSON.stringify(state), t2 + 50_000).state;
      expect(reloaded.demoState?.demoCompleted).toBe(true);

      const r3 = launchStudioProjectAction(
        reloaded,
        makeStarterSetup(reloaded, 'website', 'Third Try'),
        t2 + 60_000
      );
      expect(r3.error).toBeTruthy();

      const upgRes = startProductVersionProjectAction(
        reloaded,
        reloaded.productRegistry[0]!.productId,
        { improvementCategories: ['new_features'], improvementDescription: 'v2' },
        t2 + 70_000
      );
      expect(upgRes.error).toBeTruthy();

      const titles = reloaded.productRegistry.map((p) => p.title);
      expect(titles).toContain('Launch One');
      expect(titles).toContain('Launch Two');
    }
  );

  it('maps Guided Objectives cleanly onto the 2-product Demo progression', () => {
    setDemoEditionOverrideForTests(true);
    const t0 = Date.UTC(2026, 5, 1, 9, 0);
    let state = createInitialState(t0, 'en');

    // Step 1: earn initial seed money
    expect(getCurrentObjective(state).stepIndex).toBe(1);
    expect(getCurrentObjective(state).totalSteps).toBe(6);

    // Step 2: buy starter AI account
    state = { ...state, money: 500, totalJobsCompleted: 1 };
    expect(getCurrentObjective(state).stepIndex).toBe(2);
    expect(getCurrentObjective(state).targetWindow).toBe('ai_agents');

    // Step 3: create Product 1
    state = buyProviderSubscriptionAction(state, 'openai_pro', undefined, t0).state;
    expect(getCurrentObjective(state).stepIndex).toBe(3);
    expect(getCurrentObjective(state).targetWindow).toBe('development');

    // Launch Product 1 -> Step 4 (Growth / Academy) -> Step 5 (Product 2) -> Step 6 (Demo Complete)
    const r1 = launchStudioProjectAction(state, makeStarterSetup(state, 'website', 'Site One'), t0);
    expect(getCurrentObjective(r1.state).targetDevView).toBe('project');

    const p1Id = r1.state.studioProjects[0]!.id;
    state = advanceProjectToCompletion(r1.state, p1Id, t0 + 1000);
    expect(getCurrentObjective(state).stepIndex).toBe(4);
    expect(getCurrentObjective(state).targetWindow).toBe('products');

    // Once product has users -> Academy step
    state = {
      ...state,
      productRegistry: state.productRegistry.map((p) => ({ ...p, activeUsers: 120 })),
    };
    expect(getCurrentObjective(state).stepIndex).toBe(4);
    expect(getCurrentObjective(state).targetWindow).toBe('academy');

    // Complete 1 curated lesson -> Product 2 step
    state = completeAcademyLessonWithResultAction(state, DEMO_ALLOWED_LESSON_IDS[0]!, t0 + 2000).state;
    expect(getCurrentObjective(state).stepIndex).toBe(5);
    expect(getCurrentObjective(state).targetWindow).toBe('development');

    // Launch Product 2 -> Step 6 Demo Complete
    const t2 = state.gameClock.simEpochMs + 1000;
    const r2 = launchStudioProjectAction(state, makeStarterSetup(state, 'mobile_app', 'Mobile Two'), t2);
    const p2Id = r2.state.studioProjects.find((p) => p.id !== p1Id)!.id;
    state = advanceProjectToCompletion(r2.state, p2Id, t2 + 1000);
    expect(getCurrentObjective(state).stepIndex).toBe(6);
    expect(getCurrentObjective(state).targetWindow).toBe('products');
  });

  it('locks non-demo AI providers, AI Router, World Stages 2+, Product Ops, and non-curated Academy lessons', () => {
    setDemoEditionOverrideForTests(true);
    const t0 = Date.UTC(2026, 5, 1, 9, 0);
    let state = createInitialState(t0, 'en');
    state = { ...state, money: 100_000, reputation: 50 };

    // Locked providers fail
    expect(buyProviderSubscriptionAction(state, 'deepseek_pro', undefined, t0).error).toContain(
      DEMO_UNAVAILABLE_LABEL
    );
    expect(buyProviderSubscriptionAction(state, 'xai_pro', undefined, t0).error).toContain(
      DEMO_UNAVAILABLE_LABEL
    );

    // AI Router cannot be unlocked or enabled
    expect(unlockAiRouterAction(state, t0).error).toContain(DEMO_UNAVAILABLE_LABEL);
    const routerTry = setAiRouterEnabledAction(state, true, t0);
    expect(routerTry.aiCore.router?.unlocked).toBe(false);
    expect(isProjectRouterAutomatic(state.aiCore)).toBe(false);

    // World Stage 2+ blocked
    expect(
      upgradeWorldStageAction(state, 'stage_2_small_shared_office', t0).error
    ).toContain(DEMO_UNAVAILABLE_LABEL);

    // Product Operations blocked
    expect(
      activateProductOperationsAction(
        state,
        {
          productId: 'prod_1',
          autonomyMode: 'approval_based',
          operatingObjectives: ['grow_mau'],
          dailyBudget: 100,
          monthlyBudget: 1000,
          providerId: 'openai',
          accountId: 'acct_1',
          subscriptionInstanceId: 'sub_1',
          modelId: 'openai/gpt-4o-mini',
        },
        t0
      ).error
    ).toContain(DEMO_UNAVAILABLE_LABEL);

    // Curated Academy lessons have zero missing prerequisites
    const allowedConcepts = new Set(
      DEMO_ALLOWED_LESSON_IDS.map(
        (id) => ACADEMY_LESSONS.find((l) => l.id === id)!.conceptId
      )
    );
    for (const id of DEMO_ALLOWED_LESSON_IDS) {
      const lesson = ACADEMY_LESSONS.find((l) => l.id === id);
      expect(lesson).toBeDefined();
      for (const pre of lesson!.prerequisites ?? []) {
        expect(allowedConcepts.has(pre)).toBe(true);
      }
      const res = completeAcademyLessonWithResultAction(state, id, t0);
      expect(res.error).toBeUndefined();
      state = res.state;
    }

    // Locked Academy lesson fails on both completion and draft progress save
    expect(
      completeAcademyLessonWithResultAction(state, 'lesson_prompt_eng', t0).error
    ).toContain(DEMO_UNAVAILABLE_LABEL);
    const beforeDraft = state.academy;
    const afterDraft = saveAcademyLessonStepAction(state, 'lesson_prompt_eng', 2);
    expect(afterDraft.academy).toBe(beforeDraft);

    // Selecting an unavailable model on an allowed subscription is blocked
    const subRes = buyProviderSubscriptionAction(state, 'openai_starter', undefined, t0);
    expect(subRes.error).toBeUndefined();
    const subId = Object.keys(subRes.state.aiCore.subscriptions ?? {})[0]!;
    const badModelRes = selectSubscriptionModelAction(
      subRes.state,
      subId,
      'deepseek/deepseek-v4-pro'
    );
    expect(badModelRes.error).toContain(DEMO_UNAVAILABLE_LABEL);

    // Switching to an unavailable provider account injected via edited save is blocked
    setDemoEditionOverrideForTests(false);
    const fullWithLockedProv = buyProviderSubscriptionAction(
      subRes.state,
      'deepseek_pro',
      undefined,
      t0
    ).state;
    const lockedAcct = Object.values(fullWithLockedProv.aiCore.accounts).find(
      (a) => a.providerId === 'deepseek'
    )!;
    setDemoEditionOverrideForTests(true);
    const badSwitch = switchProjectAccountAction(
      fullWithLockedProv,
      'proj_any',
      lockedAcct.id,
      undefined,
      t0
    );
    expect(badSwitch.error).toContain(DEMO_UNAVAILABLE_LABEL);
  });

  it('defaults runtime edition to full whenever VITE_APP_EDITION is unset', () => {
    expect(resolveRuntimeAppEdition({}, false)).toBe('full');
    expect(resolveRuntimeAppEdition({ VITE_APP_EDITION: undefined }, false)).toBe('full');
    expect(resolveRuntimeAppEdition({ VITE_APP_EDITION: 'demo' }, false)).toBe('demo');
    expect(resolveRuntimeAppEdition({ VITE_APP_EDITION: 'demo' }, true)).toBe('demo');
    expect(resolveRuntimeAppEdition({ VITE_APP_EDITION: 'full' }, false)).toBe('full');
    expect(resolveRuntimeAppEdition({}, true)).toBe('full');
  });
});
