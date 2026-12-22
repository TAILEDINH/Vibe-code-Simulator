import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  COMPETENCY_REGISTRY,
  buildPostReleaseProductCoaching,
  evaluateGateOptionCompetency,
  evaluateGroundedProjectQuality,
  evaluateMarketingCampaignCompetency,
  evaluatePlayerCompetencies,
  evaluateProjectSetupCompetencies,
  evaluateUpgradeCompetencies,
  recommendLessonForMistake,
} from '../index';
import {
  isDemoLessonAllowed,
  setDemoEditionOverrideForTests,
} from '../../demo';
import { getActiveSubscriptions, getSelectableModelsForSubscription } from '../../ai';
import { SUPPORTED_LOCALES } from '../../../i18n/locales';
import { getCompetencyUiCopy } from '../../../i18n/competencyCopy';
import {
  buyProviderSubscriptionAction,
  completeAcademyLessonWithResultAction,
  createInitialState,
  evaluateProductUpgradeEligibility,
  launchStudioProjectAction,
  startMarketingActivityAction,
  startProductVersionProjectAction,
  submitProjectHumanGateAction,
  tickGameSimulation,
} from '../../../engine/simulation';
import { generateReviewsForUserCohort, summarizeProductReviews } from '../../products/userReviews';
import type { GameState } from '../../../types/game';
import type { ProjectSetupConfig } from '../../projects/projectOrchestrator';

const BASE_NOW = Date.UTC(2026, 5, 1, 9, 0);

function setupDemoFounderWithAiPlan(planId = 'google_pro'): GameState {
  setDemoEditionOverrideForTests(true);
  let state = createInitialState(BASE_NOW, 'en-US');
  state = {
    ...state,
    money: Math.max(state.money, 450),
    reputation: 45,
  };
  const buy = buyProviderSubscriptionAction(state, planId, undefined, BASE_NOW);
  if (buy.error) {
    throw new Error(`Failed to buy plan ${planId}: ${buy.error}`);
  }
  return buy.state;
}

function buildBasicProjectSetup(
  state: GameState,
  overrides: Partial<ProjectSetupConfig> = {}
): ProjectSetupConfig {
  const subs = getActiveSubscriptions(state.aiCore);
  const sub = subs[0];
  if (!sub) throw new Error('Expected active AI subscription');
  const models = getSelectableModelsForSubscription(state.aiCore, sub.id);
  const modelId = sub.selectedModelId || models[0]?.id || 'anthropic/claude-sonnet-4';
  return {
    ideaId: 'idea_personal_portfolio_site',
    title: overrides.title ?? 'Cozy Portfolio Web',
    category: overrides.category ?? 'website',
    vision: 'Clean portfolio site for freelancers',
    targetAudience: 'Indie creators',
    mainProblem: 'Hard to showcase work fast',
    coreFeatures: ['Landing Page', 'Project Gallery', 'Contact Form'],
    visualDirection: 'Warm Minimal',
    priority: overrides.priority ?? 'balanced',
    scope: overrides.scope ?? 'mvp',
    monetizationModel: overrides.monetizationModel ?? 'advertising',
    qualityTarget: overrides.qualityTarget ?? 75,
    deadlineDays: 6,
    budgetUsd: 0,
    providerId: sub.providerId,
    accountId: sub.accountId,
    subscriptionInstanceId: sub.id,
    mainModelId: modelId,
    useRouterPolicy: false,
    autonomyMode: overrides.autonomyMode ?? 'balanced',
    teamRoles: ['planner', 'designer', 'coder', 'qa'],
    ...overrides,
  };
}

function completeLessons(state: GameState, lessonIds: string[]): GameState {
  let cur = state;
  for (const id of lessonIds) {
    const res = completeAcademyLessonWithResultAction(cur, id);
    if (res.error) {
      throw new Error(`Failed to complete lesson ${id}: ${res.error}`);
    }
    cur = res.state;
  }
  return cur;
}

/**
 * Drives the latest active StudioProject to completion using either basic or advanced
 * gate decisions whenever unlocked.
 */
function driveProjectToCompletion(
  initialState: GameState,
  projectId: string,
  options: { preferAdvancedGates?: boolean; acceptLimitations?: boolean } = {}
): { state: GameState; productId: string; qualityScore: number } {
  let cur = initialState;
  const appliedAdvancedOnce = new Set<string>();
  let now = BASE_NOW + 60_000;
  let steps = 0;

  while (steps < 400) {
    steps += 1;
    const proj = (cur.studioProjects ?? []).find((p) => p.id === projectId);
    if (!proj) throw new Error(`Project ${projectId} disappeared`);
    if (proj.state === 'completed') {
      const prod = (cur.productRegistry ?? []).find(
        (p) =>
          p.sourceProjectId === projectId ||
          p.versions.some((v) => v.sourceProjectId === projectId)
      );
      if (!prod) throw new Error(`Completed project ${projectId} missing in productRegistry`);
      return { state: cur, productId: prod.productId, qualityScore: prod.qualityScore };
    }

    if (proj.activeGate) {
      const gt = proj.activeGate.gateType;
      let chosen = proj.activeGate.options[0]?.id ?? 'approve';

      if (gt === 'requirements_review') {
        const canStretch =
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('add_feature') &&
          evaluateGateOptionCompetency(gt, 'add_feature', cur.academy, cur.skills).unlocked;
        chosen = canStretch ? 'add_feature' : 'approve';
        if (canStretch) appliedAdvancedOnce.add('add_feature');
      } else if (gt === 'design_approval') {
        const canPolish =
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('polish_hierarchy') &&
          evaluateGateOptionCompetency(gt, 'polish_hierarchy', cur.academy, cur.skills).unlocked;
        const canRevise =
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('revise_design') &&
          evaluateGateOptionCompetency(gt, 'revise_design', cur.academy, cur.skills).unlocked;
        if (canPolish) {
          chosen = 'polish_hierarchy';
          appliedAdvancedOnce.add('polish_hierarchy');
        } else if (canRevise) {
          chosen = 'revise_design';
          appliedAdvancedOnce.add('revise_design');
        } else {
          chosen =
            proj.activeGate.options.find((o) => o.id.startsWith('design_'))?.id ??
            proj.activeGate.options[0].id;
        }
      } else if (gt === 'architecture_review') {
        const canHarden =
          options.preferAdvancedGates &&
          evaluateGateOptionCompetency(gt, 'harden_arch', cur.academy, cur.skills).unlocked;
        chosen = canHarden ? 'harden_arch' : 'approve';
      } else if (gt === 'milestone_review') {
        const canRefactor =
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('refactor_code') &&
          evaluateGateOptionCompetency(gt, 'refactor_code', cur.academy, cur.skills).unlocked;
        chosen = canRefactor ? 'refactor_code' : 'approve';
        if (canRefactor) appliedAdvancedOnce.add('refactor_code');
      } else if (gt === 'qa_review') {
        if (options.acceptLimitations && proj.openDefects > 0) {
          chosen = 'accept_limitations';
        } else if (
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('deep_qa_audit') &&
          evaluateGateOptionCompetency(gt, 'deep_qa_audit', cur.academy, cur.skills).unlocked
        ) {
          chosen = 'deep_qa_audit';
          appliedAdvancedOnce.add('deep_qa_audit');
        } else if (proj.openDefects > 0) {
          chosen = 'request_fixes';
        } else {
          chosen = 'approve_qa';
        }
      } else if (gt === 'final_review') {
        const canFinalPolish =
          options.preferAdvancedGates &&
          !appliedAdvancedOnce.has('final_polish') &&
          evaluateGateOptionCompetency(gt, 'final_polish', cur.academy, cur.skills).unlocked;
        chosen = canFinalPolish ? 'final_polish' : 'approve_final';
        if (canFinalPolish) appliedAdvancedOnce.add('final_polish');
      }

      const gateRes = submitProjectHumanGateAction(cur, projectId, chosen, now);
      if (gateRes.error) {
        throw new Error(`Gate ${gt} decision ${chosen} failed: ${gateRes.error}`);
      }
      cur = gateRes.state;
      now += 10_000;
      continue;
    }

    now += 60_000;
    const tick = tickGameSimulation(cur, now);
    cur = tick.state;
  }

  throw new Error(`Project ${projectId} did not finish within 400 ticks`);
}

function measureAverageStarRating(state: GameState, productId: string): number {
  const prod = (state.productRegistry ?? []).find((p) => p.productId === productId);
  if (!prod) throw new Error(`Product ${productId} not found`);
  const reviews = generateReviewsForUserCohort({
    productId: prod.productId,
    productTitle: prod.title,
    category: prod.category,
    productVersionId: prod.currentVersionId,
    versionNumber: prod.version,
    experienceDimensions: prod.experienceDimensions,
    activeUsers: 120,
    cohortSize: 80,
    acquisitionSource: 'organic',
    existingReviewsCount: 0,
    simEpochMs: state.gameClock.simEpochMs,
    seed: prod.creationDate + prod.qualityScore * 17,
    locale: 'en-US',
    maxToGenerate: 30,
  });
  const summary = summarizeProductReviews(reviews, prod.experienceDimensions);
  return summary.rawAverageRating ?? 0;
}

describe('Academy & Product Development Progression Integration (27 Acceptance Criteria)', () => {
  beforeEach(() => {
    setDemoEditionOverrideForTests(true);
  });

  afterEach(() => {
    setDemoEditionOverrideForTests(null);
  });

  it('AC 1–3: Basic Website & Mobile App remain playable without completing all Academy lessons, producing realistic basic (~3★) quality', () => {
    // 1. Fresh save, 0 Academy lessons completed
    let state = setupDemoFounderWithAiPlan('google_pro');
    const comp0 = evaluatePlayerCompetencies(state.academy, state.skills);
    expect(comp0.acquiredIds).toHaveLength(0);
    expect(comp0.trackTiers.design).toBe('basic');
    expect(comp0.trackTiers.technical).toBe('basic');

    // 2. Basic Website MVP launches and completes cleanly without forced lessons
    const webSetup = buildBasicProjectSetup(state, {
      title: 'Starter Portfolio Web',
      category: 'website',
      scope: 'mvp',
    });
    const launchWeb = launchStudioProjectAction(state, webSetup);
    expect(launchWeb.error).toBeUndefined();
    const webProjId = launchWeb.state.studioProjects![0].id;
    const webDone = driveProjectToCompletion(launchWeb.state, webProjId);
    state = webDone.state;

    // Basic product is functional & realistic (mid 60s–low 70s, ~3★ — NEVER 5★!)
    const webStars = measureAverageStarRating(state, webDone.productId);
    expect(webDone.qualityScore).toBeGreaterThanOrEqual(58);
    expect(webDone.qualityScore).toBeLessThanOrEqual(73);
    expect(webStars).toBeGreaterThanOrEqual(2.5);
    expect(webStars).toBeLessThan(3.8);

    // 3. Basic Mobile App MVP is also playable at 0 lessons
    const mobSetup = buildBasicProjectSetup(state, {
      ideaId: 'idea_habit_tracker_mobile',
      title: 'Starter Habit Mobile',
      category: 'mobile_app',
      scope: 'mvp',
    });
    const launchMob = launchStudioProjectAction(state, mobSetup);
    expect(launchMob.error).toBeUndefined();
    const mobProjId = launchMob.state.studioProjects![0].id;
    const mobDone = driveProjectToCompletion(launchMob.state, mobProjId);
    expect(mobDone.qualityScore).toBeLessThanOrEqual(73);
  });

  it('AC 4–10: Advanced project setups, HITL options, upgrades, and marketing require specific Academy competencies and unlock immediately upon learning', () => {
    let state = setupDemoFounderWithAiPlan('google_pro');

    // AC 4: Quality-priority / Ambitious / SaaS / Autonomous setup options blocked at 0 lessons
    const ambitiousBlocked = launchStudioProjectAction(
      state,
      buildBasicProjectSetup(state, { scope: 'ambitious' })
    );
    expect(ambitiousBlocked.errorCode).toBe('academy_prerequisite_incomplete');

    const qualityBlocked = launchStudioProjectAction(
      state,
      buildBasicProjectSetup(state, { priority: 'quality', qualityTarget: 88 })
    );
    expect(qualityBlocked.errorCode).toBe('academy_prerequisite_incomplete');

    const saasBlocked = launchStudioProjectAction(
      state,
      buildBasicProjectSetup(state, { monetizationModel: 'saas' })
    );
    expect(saasBlocked.errorCode).toBe('academy_prerequisite_incomplete');

    const autoBlocked = launchStudioProjectAction(
      state,
      buildBasicProjectSetup(state, { autonomyMode: 'autonomous' })
    );
    expect(autoBlocked.errorCode).toBe('academy_prerequisite_incomplete');

    // AC 5: HITL Gate options cleanly distinguish Basic (always open) vs Competency-gated
    expect(evaluateGateOptionCompetency('requirements_review', 'approve', state.academy).unlocked).toBe(true);
    expect(evaluateGateOptionCompetency('requirements_review', 'add_feature', state.academy).unlocked).toBe(false);
    expect(evaluateGateOptionCompetency('design_approval', 'design_dir_1', state.academy).unlocked).toBe(true);
    expect(evaluateGateOptionCompetency('design_approval', 'revise_design', state.academy).unlocked).toBe(false);
    expect(evaluateGateOptionCompetency('design_approval', 'polish_hierarchy', state.academy).unlocked).toBe(false);
    expect(evaluateGateOptionCompetency('architecture_review', 'harden_arch', state.academy).unlocked).toBe(false);
    expect(evaluateGateOptionCompetency('milestone_review', 'refactor_code', state.academy).unlocked).toBe(false);
    expect(evaluateGateOptionCompetency('qa_review', 'deep_qa_audit', state.academy).unlocked).toBe(false);
    expect(evaluateGateOptionCompetency('qa_review', 'approve_qa', state.academy).unlocked).toBe(true);
    expect(evaluateGateOptionCompetency('final_review', 'final_polish', state.academy).unlocked).toBe(false);
    expect(evaluateGateOptionCompetency('final_review', 'approve_final', state.academy).unlocked).toBe(true);

    // AC 6: Deliver Product 1 at 0 lessons, then check Upgrade & Marketing gating
    const launch1 = launchStudioProjectAction(state, buildBasicProjectSetup(state));
    const done1 = driveProjectToCompletion(launch1.state, launch1.state.studioProjects![0].id);
    state = done1.state;

    // AC 7: Basic Bug-Fix patch is unlocked AND no longer shows misleading 'not_required' status
    const bugFixElig = evaluateProductUpgradeEligibility(state, done1.productId, {
      improvementCategories: ['bug_fixes'],
      scope: 'mvp',
    });
    expect(bugFixElig.eligible).toBe(true);
    const bugFixCheck = bugFixElig.checks.find((c) => c.id === 'academy_prerequisites');
    expect(bugFixCheck?.status).toBe('ready');

    // AC 8: UI/UX, Features, Performance, Major V2.0 upgrades require exact lessons
    const uiEligBlocked = evaluateProductUpgradeEligibility(state, done1.productId, {
      improvementCategories: ['ui_ux'],
      scope: 'mvp',
    });
    expect(uiEligBlocked.eligible).toBe(false);
    expect(uiEligBlocked.issues[0]?.code).toBe('academy_prerequisite_incomplete');
    expect(uiEligBlocked.issues[0]?.entityId).toBe('lesson_design_m1_foundations');
    expect(uiEligBlocked.issues[0]?.params?.conceptId).toBe('design_foundations');

    const majorBlocked = evaluateProductUpgradeEligibility(state, done1.productId, {
      improvementCategories: ['ui_ux', 'new_features'],
      scope: 'ambitious',
    });
    expect(majorBlocked.eligible).toBe(false);

    // AC 9: Basic marketing open, Growth/Scaling marketing require Business lessons
    expect(evaluateMarketingCampaignCompetency('mkt_community', state.academy).unlocked).toBe(true);
    expect(evaluateMarketingCampaignCompetency('mkt_social', state.academy).unlocked).toBe(true);
    expect(evaluateMarketingCampaignCompetency('mkt_seo', state.academy).unlocked).toBe(false);
    expect(evaluateMarketingCampaignCompetency('mkt_ads', state.academy).unlocked).toBe(false);

    const mktBlocked = startMarketingActivityAction(state, done1.productId, 'mkt_seo', false);
    expect(mktBlocked.errorCode).toBe('academy_prerequisite_incomplete');
    const mktBasic = startMarketingActivityAction(state, done1.productId, 'mkt_community', false);
    expect(mktBasic.error).toBeUndefined();

    // AC 10: Completing exact lessons unlocks exact capabilities immediately
    state = completeLessons(state, ['lesson_design_m1_foundations', 'lesson_biz_m1_foundations']);
    const uiEligUnlocked = evaluateProductUpgradeEligibility(state, done1.productId, {
      improvementCategories: ['ui_ux'],
      scope: 'mvp',
    });
    expect(uiEligUnlocked.eligible).toBe(true);
    expect(evaluateGateOptionCompetency('design_approval', 'revise_design', state.academy).unlocked).toBe(true);
    expect(evaluateMarketingCampaignCompetency('mkt_seo', state.academy).unlocked).toBe(true);

    // Unrelated lessons do NOT unlock Technical or Product gates
    expect(evaluateGateOptionCompetency('architecture_review', 'harden_arch', state.academy).unlocked).toBe(false);
    expect(evaluateUpgradeCompetencies({ categories: ['new_features'], scope: 'mvp' }, state.academy).ok).toBe(false);
  });

  it('AC 11–16: Quality & Star Ratings follow grounded 5-dimension model, prevent 5★ inflation, and reward V1.0 (~3★) -> V2.0 (~4★) -> V3.0 (~5★) progression', () => {
    let state = setupDemoFounderWithAiPlan('google_pro');

    // V1.0 (0 lessons) -> Basic ~3★ product
    const launchV1 = launchStudioProjectAction(
      state,
      buildBasicProjectSetup(state, { title: 'Progression Studio App' })
    );
    const v1 = driveProjectToCompletion(launchV1.state, launchV1.state.studioProjects![0].id);
    state = v1.state;
    const v1Stars = measureAverageStarRating(state, v1.productId);

    // Anti-inflation check 1: Buying unrelated Business lessons does NOT inflate Technical/Design quality to 5★
    const bizOnlyState = completeLessons(state, [
      'lesson_biz_m1_foundations',
      'lesson_biz_m2_monetization',
    ]);
    const bizOnlyQual = evaluateGroundedProjectQuality({
      academy: bizOnlyState.academy,
      skills: bizOnlyState.skills,
      scope: 'mvp',
      priority: 'balanced',
      modelCapabilityScore: 95,
      openDefects: 0,
      knownLimitations: 0,
      appliedDecisions: ['design_selected'],
    });
    expect(bizOnlyQual.overallScore).toBeLessThan(76);
    expect(bizOnlyQual.maxExpectedStars).toBeLessThan(4.0);

    // Anti-inflation check 2: Even mastered founder cannot get 5★ with open bugs/limitations
    const allTenIds = COMPETENCY_REGISTRY.map((c) => c.lessonId);
    const masteredState = completeLessons(state, allTenIds);
    const buggyMastered = evaluateGroundedProjectQuality({
      academy: masteredState.academy,
      skills: masteredState.skills,
      scope: 'ambitious',
      priority: 'quality',
      modelCapabilityScore: 95,
      openDefects: 2,
      knownLimitations: 0,
      appliedDecisions: ['add_feature', 'polish_hierarchy', 'harden_arch', 'final_polish'],
    });
    expect(buggyMastered.overallScore).toBeLessThanOrEqual(75);

    // V2.0: Learn Intermediate tier (Design + Technical + Product + AI foundations) & upgrade cleanly
    state = completeLessons(state, [
      'lesson_design_m1_foundations',
      'lesson_tech_m1_programming',
      'lesson_prod_m1_thinking',
      'lesson_ai_l1_foundations',
    ]);
    const upgV2 = startProductVersionProjectAction(state, v1.productId, {
      improvementCategories: ['ui_ux', 'performance'],
      improvementDescription: 'UX redesign and performance hardening',
      scope: 'mvp',
      priority: 'quality',
      qualityTarget: 84,
    });
    expect(upgV2.error).toBeUndefined();
    const v2 = driveProjectToCompletion(upgV2.state, upgV2.state.studioProjects![0].id, {
      preferAdvancedGates: true,
    });
    state = v2.state;
    const v2Stars = measureAverageStarRating(state, v2.productId);

    // V3.0: Master remaining Advanced lessons across all tracks & deliver Major Upgrade
    state = completeLessons(state, [
      'lesson_ui_hierarchy',
      'lesson_tech_m2_web',
      'lesson_prod_m2_research',
      'lesson_biz_m1_foundations',
      'lesson_biz_m2_monetization',
      'lesson_ai_l2_models',
    ]);
    const upgV3 = startProductVersionProjectAction(state, v1.productId, {
      improvementCategories: ['ui_ux', 'new_features', 'security_reliability', 'refactoring'],
      improvementDescription: 'Major architecture, visual hierarchy & feature overhaul',
      scope: 'ambitious',
      priority: 'quality',
      qualityTarget: 96,
    });
    expect(upgV3.error).toBeUndefined();
    const v3 = driveProjectToCompletion(upgV3.state, upgV3.state.studioProjects![0].id, {
      preferAdvancedGates: true,
    });
    state = v3.state;
    const v3Stars = measureAverageStarRating(state, v3.productId);

    // Log observed real metrics for validation report
    // eslint-disable-next-line no-console
    console.log(
      'OBSERVED_PROGRESSION_METRICS',
      JSON.stringify({
        v1Quality: v1.qualityScore,
        v1Stars,
        v2Quality: v2.qualityScore,
        v2Stars,
        v3Quality: v3.qualityScore,
        v3Stars,
      })
    );

    expect(v1.qualityScore).toBeLessThan(74);
    expect(v1Stars).toBeLessThan(3.7);
    expect(v2.qualityScore).toBeGreaterThanOrEqual(79);
    expect(v2.qualityScore).toBeGreaterThan(v1.qualityScore + 8);
    expect(v2Stars).toBeGreaterThanOrEqual(3.8);
    expect(v2Stars).toBeGreaterThan(v1Stars + 0.4);
    expect(v3.qualityScore).toBeGreaterThanOrEqual(90);
    expect(v3.qualityScore).toBeGreaterThan(v2.qualityScore + 5);
    expect(v3Stars).toBeGreaterThanOrEqual(4.5);
    expect(v3Stars).toBeGreaterThan(v2Stars + 0.35);

    // Practical concept applications were genuinely recorded for applied competencies
    const postSnap = evaluatePlayerCompetencies(state.academy, state.skills);
    expect(postSnap.appliedIds.length).toBeGreaterThanOrEqual(5);
  });

  it('AC 17–21: Post-release coaching points strictly to Demo lessons, Product 2 benefits from learning, and Demo 2-product cap stays strictly intact', () => {
    let state = setupDemoFounderWithAiPlan('google_pro');

    // Ship Product 1 with 0 lessons
    const p1Launch = launchStudioProjectAction(
      state,
      buildBasicProjectSetup(state, { title: 'First Demo Website', category: 'website' })
    );
    const p1 = driveProjectToCompletion(p1Launch.state, p1Launch.state.studioProjects![0].id);
    state = p1.state;
    const p1Record = state.productRegistry!.find((p) => p.productId === p1.productId)!;

    // Post-release coaching card provides grounded recommendations strictly inside the 10 Demo lessons
    const coaching = buildPostReleaseProductCoaching({
      productId: p1Record.productId,
      qualityScore: p1Record.qualityScore,
      knownIssuesCount: p1Record.knownIssues.length,
      publicUserRating: null,
      qualityBreakdown: p1Record.qualityBreakdown,
      academy: state.academy,
      skills: state.skills,
    });
    expect(coaching.recommendations.length).toBeGreaterThan(0);
    for (const rec of coaching.recommendations) {
      expect(isDemoLessonAllowed(rec.lessonId)).toBe(true);
    }

    // Mistake recommendations in Demo Edition NEVER point to locked Full Game lessons
    const mistakeAcademy = recommendLessonForMistake(
      state.academy!,
      'bloated_context',
      'proj_test',
      state.gameClock.simEpochMs
    );
    expect(isDemoLessonAllowed(mistakeAcademy.recommendations[0].lessonId)).toBe(true);

    // Learn recommended lessons before building Product 2 (Mobile App)
    state = completeLessons(state, [
      'lesson_design_m1_foundations',
      'lesson_ui_hierarchy',
      'lesson_tech_m1_programming',
      'lesson_prod_m1_thinking',
      'lesson_ai_l1_foundations',
    ]);

    const p2Launch = launchStudioProjectAction(
      state,
      buildBasicProjectSetup(state, {
        ideaId: 'idea_habit_tracker_mobile',
        title: 'Second Demo Mobile App',
        category: 'mobile_app',
        scope: 'standard',
        priority: 'quality',
        qualityTarget: 86,
      })
    );
    expect(p2Launch.error).toBeUndefined();
    const p2 = driveProjectToCompletion(p2Launch.state, p2Launch.state.studioProjects![0].id, {
      preferAdvancedGates: true,
    });
    state = p2.state;

    // Product 2 clearly outperforms Product 1 thanks to applied Academy knowledge
    expect(p2.qualityScore).toBeGreaterThan(p1.qualityScore + 12);

    // Demo 2-product cap strictly enforced: launching Product 3 is blocked!
    const p3Launch = launchStudioProjectAction(
      state,
      buildBasicProjectSetup(state, { title: 'Third Blocked Product' })
    );
    expect(p3Launch.error).toBeDefined();
  });

  it('AC 22–27: Save/reload preserves competency & breakdown state, Full Game isolation stays clean, and all 15 locales are complete & brand-safe', () => {
    let state = setupDemoFounderWithAiPlan('google_pro');
    state = completeLessons(state, ['lesson_design_m1_foundations', 'lesson_tech_m1_programming']);
    const launch = launchStudioProjectAction(state, buildBasicProjectSetup(state));
    const done = driveProjectToCompletion(launch.state, launch.state.studioProjects![0].id);

    // AC 22–23: JSON roundtrip save/reload preserves qualityBreakdown, competencies, and practical application
    const reloaded = JSON.parse(JSON.stringify(done.state)) as GameState;
    const prod = reloaded.productRegistry!.find((p) => p.productId === done.productId)!;
    expect(prod.qualityBreakdown).toBeDefined();
    expect(prod.qualityBreakdown?.overallScore).toBe(prod.qualityScore);
    const snapBefore = evaluatePlayerCompetencies(done.state.academy, done.state.skills);
    const snapAfter = evaluatePlayerCompetencies(reloaded.academy, reloaded.skills);
    expect(snapAfter.acquiredIds).toEqual(snapBefore.acquiredIds);
    expect(snapAfter.appliedIds).toEqual(snapBefore.appliedIds);

    // AC 24: Every one of the 10 curated Demo lessons maps 1-to-1 to a competency
    expect(COMPETENCY_REGISTRY).toHaveLength(10);
    for (const c of COMPETENCY_REGISTRY) {
      expect(isDemoLessonAllowed(c.lessonId)).toBe(true);
    }

    // AC 25: Full Game mode (Demo OFF) remains unaffected by Demo-only setup gates
    setDemoEditionOverrideForTests(false);
    const fgState = createInitialState(BASE_NOW, 'en-US');
    const fgBuy = buyProviderSubscriptionAction(
      { ...fgState, money: 500, reputation: 40 },
      'google_pro',
      undefined,
      BASE_NOW
    );
    const fgLaunch = launchStudioProjectAction(
      fgBuy.state,
      buildBasicProjectSetup(fgBuy.state, { scope: 'ambitious', priority: 'quality' })
    );
    expect(fgLaunch.error).toBeUndefined();

    // AC 26–27: All 15 locales have complete non-empty competency UI copy with ZERO real-world AI brand leaks
    const bannedBrands = /\b(openai|anthropic|chatgpt|claude|gemini|deepseek|perplexity|grok|mistral|copilot|cursor)\b/i;
    expect(SUPPORTED_LOCALES).toHaveLength(15);
    for (const loc of SUPPORTED_LOCALES) {
      const copy = getCompetencyUiCopy(loc);
      for (const [k, v] of Object.entries(copy)) {
        expect(v.trim().length, `Empty copy ${k} for ${loc}`).toBeGreaterThan(0);
        expect(bannedBrands.test(v), `Brand leak in ${k} (${loc}): ${v}`).toBe(false);
      }
    }
    // Also verify competency registry descriptions are brand-safe
    for (const c of COMPETENCY_REGISTRY) {
      expect(bannedBrands.test(`${c.nameEn} ${c.nameVi} ${c.enablesEn} ${c.enablesVi}`)).toBe(false);
    }
  });
});
