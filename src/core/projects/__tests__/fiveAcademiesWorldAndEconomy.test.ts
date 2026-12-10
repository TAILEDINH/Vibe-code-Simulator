import { describe, expect, it } from 'vitest';
import {
  ACADEMY_LESSONS,
  ACADEMY_QUESTIONS,
  ACADEMY_TRACKS,
  LEARNING_PATHS,
  computeAcademyGameplayModifiers,
  evaluateAcademyAnswer,
  getLessonsForAcademy,
  getQuestionsForLesson,
  getUnlockedAiAcademyLevels,
} from '../../academy';
import {
  ACCOUNT_MARKETPLACE_PLANS,
  ELIGIBLE_FIVE_HOUR_WINDOWS_PER_WEEK,
  PROVIDER_LIST,
  SUBSCRIPTION_PLAN_REGISTRY,
  evaluateProviderPlanEconomics,
  executeSimulatedAiRequest,
  purchaseProviderSubscription,
  topUpApiAccountCredits,
  updateApiAccountBillingSettings,
} from '../../ai';
import {
  getCompactModelTag,
  getModelStrengthWeaknessSummary,
  getShortModelLabel,
} from '../../../components/CompactAiSelectionBar';
import {
  WORLD_STAGES,
  getWorldGameplayBonuses,
  inferWorldStageFromLegacySave,
} from '../../../data/worldProgression';
import {
  GAME_VERSION,
  buyProviderSubscriptionAction,
  buyUpgrade,
  createInitialState,
  fastForwardGameSimulation,
  saveAcademyLessonStepAction,
  submitAcademyQuizAnswerAction,
  topUpApiAccountCreditsAction,
  updateApiBillingSettingsAction,
  upgradeWorldStageAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { PublishedProduct, SkillState } from '../../../types/game';

function makeSkillsAtLevel(level: number): Record<'design' | 'technical' | 'product' | 'business' | 'ai', SkillState> {
  return {
    design: { level, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
    technical: { level, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
    product: { level, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
    business: { level, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
    ai: { level, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
  };
}

function makePublishedFixture(id: string, dailyRevenue: number): PublishedProduct {
  return {
    id,
    name: `Product ${id}`,
    category: 'saas',
    categoryLabel: 'SaaS',
    version: '1.0.0',
    channelId: 'community_hub',
    publishedDay: 1,
    report: {
      overallScore: 86,
      grade: 'A',
      metrics: {
        visualDesign: 85,
        userExperience: 86,
        functionality: 88,
        stability: 87,
        performance: 85,
        marketFit: 84,
      },
      requirementsClarity: 88,
      feedback: [],
    },
    marketDemand: 75,
    monetizationPotential: 72,
    competitorPressure: 30,
    totalUsers: 400,
    activeUsers: 180,
    newUsersLastDay: 12,
    retentionRate: 0.84,
    churnRate: 0.16,
    rating: 4.5,
    dailyRevenue,
    dailyServerCost: 6,
    dailyMaintenanceCost: 4,
    stability: 88,
    demandMultiplier: 1.0,
    demandTrend: 'steady',
    knownBugs: 0,
    daysLive: 5,
    lifetimeRevenue: dailyRevenue * 5,
    lifetimeExpenses: 50,
    updateHistory: [],
  };
}

describe('Phase 10 — Five Practical Academies, Visual Learning, 8-Stage World, Rebalanced AI Economy & Compact UI', () => {
  const fixedNow = new Date('2026-06-01T09:00:00+07:00').getTime();

  // =========================================================================
  // 10A. Five Learning Academies & Progressive AI Skill Tree Separation
  // =========================================================================
  it('10A: exposes five distinct skill academies (8 practical modules each) and keeps 8-level tree scoped inside AI Skills', () => {
    expect(ACADEMY_TRACKS.map((t) => t.id)).toEqual([
      'design',
      'technical',
      'product',
      'business',
      'ai',
    ]);
    // Main Hub tracks: only AI track carries the progressiveDiscoveryTree flag
    const hubTrees = ACADEMY_TRACKS.filter((t) => Boolean(t.progressiveDiscoveryTree));
    expect(hubTrees).toHaveLength(1);
    expect(hubTrees[0].id).toBe('ai');
    expect(LEARNING_PATHS).toHaveLength(8);
    expect(LEARNING_PATHS.map((p) => p.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);

    for (const track of ACADEMY_TRACKS) {
      const modules = getLessonsForAcademy(track.id);
      expect(modules.length).toBeGreaterThanOrEqual(8);
      if (track.id !== 'ai') {
        expect(modules).toHaveLength(8);
      }
      for (const mod of modules) {
        expect(getQuestionsForLesson(mod.id).length).toBeGreaterThanOrEqual(1);
      }
    }

    // New save starts with strictly Level 1 unlocked and progressively reveals Level 2+ as player answers prior levels
    const state = createInitialState(fixedNow, 'vi');
    const initialUnlocked = getUnlockedAiAcademyLevels(state.academy);
    expect(initialUnlocked).toEqual([1]);

    // Mastering Level 1 AI lesson unlocks Level 2, then Level 2 unlocks Level 3
    const aiLessons = getLessonsForAcademy('ai');
    let progressed = state;
    for (const q of getQuestionsForLesson(aiLessons[0].id)) {
      const res = submitAcademyQuizAnswerAction(
        progressed,
        q.questionId,
        q.correctAnswer,
        fixedNow
      );
      progressed = res.state;
    }
    expect(getUnlockedAiAcademyLevels(progressed.academy)).toEqual([1, 2]);

    for (const q of getQuestionsForLesson(aiLessons[1].id)) {
      const res = submitAcademyQuizAnswerAction(
        progressed,
        q.questionId,
        q.correctAnswer,
        fixedNow
      );
      progressed = res.state;
    }
    expect(getUnlockedAiAcademyLevels(progressed.academy)).toContain(3);
    expect(progressed.skills.ai.xp).toBeGreaterThan(state.skills.ai.xp);
  });

  // =========================================================================
  // 10B. Interactive Question Formats & No-Auto-Completion Rule
  // =========================================================================
  it('10B: supports interactive match_concept, short_answer, visual/spot_error & scenario challenges, persists lesson drafts, and never auto-completes via timer', () => {
    const matchQ = ACADEMY_QUESTIONS.find((q) => q.kind === 'match_concept');
    const shortQ = ACADEMY_QUESTIONS.find(
      (q) => q.kind === 'short_answer' && Boolean(q.numericTarget)
    );
    const spotErrorQ = ACADEMY_QUESTIONS.find((q) => q.kind === 'spot_error');
    const designCompareQ = ACADEMY_QUESTIONS.find((q) => q.kind === 'compare_designs');
    const debugQ = ACADEMY_QUESTIONS.find((q) => q.kind === 'diagnose_bug');
    const bizQ = ACADEMY_QUESTIONS.find((q) => q.kind === 'business_strategy');

    expect(matchQ).toBeDefined();
    expect(shortQ).toBeDefined();
    expect(spotErrorQ).toBeDefined();
    expect(designCompareQ).toBeDefined();
    expect(debugQ).toBeDefined();
    expect(bizQ).toBeDefined();

    // Numeric short answer tolerance & wrong answer handling
    const shortPass = evaluateAcademyAnswer(shortQ!, String(shortQ!.numericTarget!.value));
    const shortFail = evaluateAcademyAnswer(
      shortQ!,
      String(shortQ!.numericTarget!.value + 999)
    );
    expect(shortPass.isCorrect).toBe(true);
    expect(shortFail.isCorrect).toBe(false);
    expect(shortFail.explanationVi.length).toBeGreaterThan(10);

    // Match concept evaluation
    const matchPass = evaluateAcademyAnswer(matchQ!, matchQ!.correctAnswer);
    expect(matchPass.isCorrect).toBe(true);
    if (Array.isArray(matchQ!.correctAnswer) && matchQ!.correctAnswer.length > 0) {
      const brokenPair = ['invalid:pair', ...matchQ!.correctAnswer.slice(1)];
      expect(evaluateAcademyAnswer(matchQ!, brokenPair).isCorrect).toBe(false);
    }

    // Lesson step persistence across save/reload & NO timer auto-completion
    let state = createInitialState(fixedNow, 'vi');
    const designLesson = getLessonsForAcademy('design')[0];
    state = saveAcademyLessonStepAction(state, designLesson.id, 3);
    expect(state.academy.lessonDrafts?.[designLesson.id]?.currentStep).toBe(3);

    // Fast-forward 72 game hours — academy progress MUST NOT auto-complete
    state = fastForwardGameSimulation(state, 72 * 60, fixedNow + 10_000).state;
    expect(state.academy.lessonProgress[designLesson.id]?.completedAtSimMs ?? null).toBeNull();
    expect(
      Object.values(state.academy.conceptMastery).filter((c) => c.status === 'mastered')
    ).toHaveLength(0);

    // Save/reload keeps step draft & gameplay modifier scaling works across 5 tracks
    const reloaded = parseAndApplyOffline(JSON.stringify(state), fixedNow + 20_000);
    expect(reloaded.state.academy.lessonDrafts?.[designLesson.id]?.currentStep).toBe(3);

    const mods = computeAcademyGameplayModifiers(state.academy, state.skills);
    expect(mods.designReworkReduction).toBeGreaterThanOrEqual(0);
    expect(mods.pricingAccuracyBonus).toBeGreaterThanOrEqual(0);
  });

  // =========================================================================
  // 10C. Educational Quality & Official Reference Integrity
  // =========================================================================
  it('10C: audits all 42 modules across 5 academies for layered visual pedagogy, captions, transcript & verified source attribution', () => {
    expect(ACADEMY_LESSONS).toHaveLength(42);
    for (const lesson of ACADEMY_LESSONS) {
      expect(lesson.familiarProblemVi.trim().length).toBeGreaterThan(20);
      expect(lesson.formalMechanismVi.trim().length).toBeGreaterThan(20);
      expect(lesson.visualCaptionVi.trim().length).toBeGreaterThan(15);
      expect(lesson.transcriptVi.trim().length).toBeGreaterThan(30);
      expect(lesson.visualDemoType).toBeTruthy();
      expect(lesson.externalReferences.length).toBeGreaterThanOrEqual(1);
      for (const ref of lesson.externalReferences) {
        expect(ref.sourceUrl).toMatch(/^https:\/\//);
        expect(ref.creatorOrPublisher.trim().length).toBeGreaterThan(2);
        expect(ref.licenseOrUsageNote.trim().length).toBeGreaterThan(5);
        expect(ref.dateReviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(ref.offlineFallbackNoteVi.trim().length).toBeGreaterThan(10);
      }
    }
  });

  // =========================================================================
  // 10D & 10E. Progressive 8-Stage World Progression & Upgrade Gating
  // =========================================================================
  it('10D-10E: starts in Tiny Rented Room (Stage 0), enforces sequential stage prerequisites, scales factory capacity, and migrates legacy micro_studio saves cleanly', () => {
    expect(WORLD_STAGES).toHaveLength(8);
    const fresh = createInitialState(fixedNow, 'vi');
    expect(fresh.worldStage).toBe('stage_0_rented_room');
    expect(getWorldGameplayBonuses(fresh).maxConcurrentProjects).toBe(2);

    // Cannot jump straight to Stage 7 Campus
    const directJump = upgradeWorldStageAction(
      { ...fresh, money: 500_000, reputation: 100 },
      'stage_7_ai_factory_campus',
      fixedNow
    );
    expect(directJump.error).toBeTruthy();
    expect(directJump.state.worldStage).toBe('stage_0_rented_room');

    // Stage-gated upgrade cannot be bought in Stage 0
    const blockedUpgrade = buyUpgrade(
      { ...fresh, money: 50_000 },
      'dedicated_qa_lab',
      fixedNow
    );
    expect(blockedUpgrade.error).toBeTruthy();

    // Sequential progression Stage 0 -> 1 -> 2 -> 3
    const rich = {
      ...fresh,
      money: 80_000,
      reputation: 60,
      publishedProducts: [
        makePublishedFixture('prod_1', 80),
        makePublishedFixture('prod_2', 60),
        makePublishedFixture('prod_3', 40),
      ],
      skills: makeSkillsAtLevel(10),
    };

    const s1 = upgradeWorldStageAction(rich, 'stage_1_improved_workspace', fixedNow);
    expect(s1.error).toBeUndefined();
    expect(s1.state.worldStage).toBe('stage_1_improved_workspace');
    expect(getWorldGameplayBonuses(s1.state).maxConcurrentProjects).toBe(3);

    const s2 = upgradeWorldStageAction(s1.state, 'stage_2_small_shared_office', fixedNow);
    expect(s2.error).toBeUndefined();
    expect(s2.state.worldStage).toBe('stage_2_small_shared_office');
    expect(getWorldGameplayBonuses(s2.state).maxConcurrentProjects).toBe(4);

    const s3 = upgradeWorldStageAction(s2.state, 'stage_3_startup_studio', fixedNow);
    expect(s3.error).toBeUndefined();
    expect(s3.state.worldStage).toBe('stage_3_startup_studio');
    expect(getWorldGameplayBonuses(s3.state).maxConcurrentProjects).toBe(6);
    expect(s3.state.aiCore.accountSlots?.currentCapacity ?? 0).toBeGreaterThan(
      fresh.aiCore.accountSlots?.currentCapacity ?? 0
    );

    // Stage 3 keeps Stage-4 upgrade locked and unlocks Stage-3 upgrade
    const stillLockedAtS3 = buyUpgrade(s3.state, 'dedicated_qa_lab', fixedNow);
    expect(stillLockedAtS3.error).toBeTruthy();

    const unlockedUpgrade = buyUpgrade(s3.state, 'design_system_suite', fixedNow);
    expect(unlockedUpgrade.error).toBeUndefined();
    expect(unlockedUpgrade.state.ownedUpgrades).toContain('design_system_suite');

    // Legacy v7 save with micro_studio & no worldStage migrates non-destructively to Stage 3
    expect(inferWorldStageFromLegacySave('micro_studio', ['micro_studio'])).toBe(
      'stage_3_startup_studio'
    );
    const legacySave = {
      ...createInitialState(fixedNow, 'vi'),
      version: 7,
      money: 9_876,
      studioTier: 'micro_studio',
      ownedUpgrades: ['micro_studio', 'prompt_playbook'],
      worldStage: undefined,
    };
    const migrated = parseAndApplyOffline(JSON.stringify(legacySave), fixedNow);
    expect(migrated.state.version).toBe(GAME_VERSION);
    expect(migrated.state.worldStage).toBe('stage_3_startup_studio');
    expect(migrated.state.money).toBe(9_876);
    expect(migrated.state.ownedUpgrades).toContain('prompt_playbook');
    expect(migrated.state.aiCore.accountSlots?.currentCapacity ?? 0).toBeGreaterThanOrEqual(4);
  });

  // =========================================================================
  // 10F. Full Provider Economy Audit & API Prepaid Simulation
  // =========================================================================
  it('10F: eliminates value inversions across all 13 providers, separates Monthly vs API PAYG prepaid credits, and runs multi-week billing cycles', () => {
    // 1) Registry <-> Marketplace parity check across all plans
    expect(PROVIDER_LIST.length).toBe(13);
    for (const marketPlan of Object.values(ACCOUNT_MARKETPLACE_PLANS)) {
      const canonical = SUBSCRIPTION_PLAN_REGISTRY[marketPlan.canonicalPlanId];
      expect(canonical).toBeDefined();
      expect(marketPlan.providerId).toBe(canonical.providerId);
      expect(marketPlan.purchaseCost).toBe(canonical.purchaseCost);
      expect(marketPlan.weeklyRecurringCost).toBe(0);
      expect(marketPlan.fiveHourLimitTokens).toBe(canonical.fiveHourTokenAllowance);
      expect(marketPlan.weeklyLimitTokens).toBe(canonical.weeklyTokenAllowance);
    }

    // 2) No value inversions: within every provider's fixed subscriptions, higher monthly price => strictly higher weekly tokens & effective monthly quota
    for (const provider of PROVIDER_LIST) {
      const fixedPlans = Object.values(SUBSCRIPTION_PLAN_REGISTRY)
        .filter(
          (p) =>
            p.providerId === provider.id && p.billingModel === 'fixed_subscription'
        )
        .sort((a, b) => a.monthlyPrice - b.monthlyPrice);

      for (let i = 1; i < fixedPlans.length; i += 1) {
        const lower = evaluateProviderPlanEconomics(fixedPlans[i - 1]);
        const higher = evaluateProviderPlanEconomics(fixedPlans[i]);
        expect(higher.monthlyFixedCostUsd).toBeGreaterThan(lower.monthlyFixedCostUsd);
        expect(higher.weeklyLimitTokens).toBeGreaterThan(lower.weeklyLimitTokens);
        expect(higher.effectiveWeeklyQuota).toBeGreaterThan(lower.effectiveWeeklyQuota);
        expect(higher.effectiveWeeklyQuota).toBeLessThanOrEqual(
          higher.fiveHourLimitTokens * ELIGIBLE_FIVE_HOUR_WINDOWS_PER_WEEK
        );
      }

      // API PAYG plans must have $0 fixed monthly fee & upfront prepaid credit
      const apiPlans = Object.values(SUBSCRIPTION_PLAN_REGISTRY).filter(
        (p) =>
          p.providerId === provider.id && p.billingModel === 'pay_as_you_go_api'
      );
      for (const apiPlan of apiPlans) {
        expect(apiPlan.monthlyPrice).toBe(0);
        expect(apiPlan.recurringCost).toBe(0);
        expect(apiPlan.initialPrepaidCreditUsd ?? 0).toBeGreaterThan(0);
      }
    }

    // DeepSeek Starter/Pro/Ultra and Llama Pro no longer undercut starter tiers
    expect(SUBSCRIPTION_PLAN_REGISTRY.deepseek_pro.monthlyPrice).toBeGreaterThan(
      SUBSCRIPTION_PLAN_REGISTRY.deepseek_starter.monthlyPrice
    );
    expect(SUBSCRIPTION_PLAN_REGISTRY.llama_pro.monthlyPrice).toBeGreaterThanOrEqual(65);

    // 3) API Prepaid Credit deduction, insufficient_prepaid_credits, spending cap, manual top-up & auto-recharge
    let state = {
      ...createInitialState(fixedNow, 'vi'),
      money: 2_500,
      reputation: 40,
      skills: makeSkillsAtLevel(6),
      publishedProducts: [makePublishedFixture('pub_seed', 40)],
    };
    state = upgradeWorldStageAction(
      state,
      'stage_1_improved_workspace',
      fixedNow
    ).state;

    // Purchase OpenAI API PAYG (charges $200 prepaid deposit once)
    const expectedPrepaidInit =
      SUBSCRIPTION_PLAN_REGISTRY.openai_api_payg.initialPrepaidCreditUsd ?? 200;
    const moneyBeforeApiBuy = state.money;
    const boughtApi = buyProviderSubscriptionAction(
      state,
      'openai_api_payg',
      undefined,
      fixedNow
    );
    expect(boughtApi.error).toBeUndefined();
    state = boughtApi.state;
    expect(state.money).toBe(moneyBeforeApiBuy - expectedPrepaidInit);

    const apiAcc = Object.values(state.aiCore.accounts).find(
      (a) => a.planKey === 'openai_api_payg'
    )!;
    expect(apiAcc).toBeDefined();
    expect(apiAcc.budget.billingModel).toBe('pay_as_you_go_api');
    expect(apiAcc.budget.prepaidCreditBalanceUsd).toBe(expectedPrepaidInit);

    // Spend against API PAYG — cash stays unchanged while prepaid credit deducts
    const moneyAfterPurchase = state.money;
    const longPrompt = 'Design REST API endpoints, auth validation, and PostgreSQL schema. '.repeat(250);
    const reqOk = executeSimulatedAiRequest(
      state.aiCore,
      {
        requestId: 'req_api_prepaid_1',
        requestType: 'code_generation',
        modelId: 'openai/gpt-5',
        accountId: apiAcc.id,
        payload: { userPrompt: longPrompt },
        desiredOutputTokens: 20_000,
      },
      fixedNow
    );
    expect(reqOk.accepted).toBe(true);
    const updatedApiAcc = reqOk.core.accounts[apiAcc.id];
    expect(updatedApiAcc.budget.prepaidCreditBalanceUsd!).toBeLessThan(expectedPrepaidInit);
    expect(updatedApiAcc.budget.totalApiSpendUsd ?? 0).toBeGreaterThan(0);
    expect(state.money).toBe(moneyAfterPurchase);

    // Exhaust prepaid balance -> blocks cleanly with insufficient_prepaid_credits
    const depletedCore = {
      ...reqOk.core,
      accounts: {
        ...reqOk.core.accounts,
        [apiAcc.id]: {
          ...updatedApiAcc,
          budget: {
            ...updatedApiAcc.budget,
            prepaidCreditBalanceUsd: 0.001,
          },
        },
      },
    };
    const reqBlocked = executeSimulatedAiRequest(
      depletedCore,
      {
        requestId: 'req_api_prepaid_blocked',
        requestType: 'code_generation',
        modelId: 'openai/gpt-5',
        accountId: apiAcc.id,
        payload: { userPrompt: longPrompt },
        desiredOutputTokens: 20_000,
      },
      fixedNow
    );
    expect(reqBlocked.accepted).toBe(false);
    expect(reqBlocked.rejectionReason).toBe('insufficient_prepaid_credits');

    // Manual top-up restores prepaid credit and deducts cash once
    const topUpRes = topUpApiAccountCreditsAction(
      { ...state, aiCore: depletedCore },
      apiAcc.id,
      100,
      fixedNow
    );
    expect(topUpRes.error).toBeUndefined();
    expect(
      topUpRes.state.aiCore.accounts[apiAcc.id].budget.prepaidCreditBalanceUsd
    ).toBeGreaterThan(100);
    expect(topUpRes.state.money).toBe(moneyAfterPurchase - 100);

    // Monthly spending cap enforcement even if prepaid balance is huge
    const cappedCore = updateApiAccountBillingSettings(topUpRes.state.aiCore, apiAcc.id, {
      monthlyBudgetUsd: 0.05,
    });
    const reqOverCap = executeSimulatedAiRequest(
      cappedCore,
      {
        requestId: 'req_api_cap_blocked',
        requestType: 'code_generation',
        modelId: 'openai/gpt-5',
        accountId: apiAcc.id,
        payload: { userPrompt: longPrompt },
        desiredOutputTokens: 20_000,
      },
      fixedNow
    );
    expect(reqOverCap.accepted).toBe(false);
    expect(reqOverCap.rejectionReason).toBe('budget_limit_exceeded');

    // Action helper updates auto-recharge & topUp cleanly via core helpers
    const updatedSettingsState = updateApiBillingSettingsAction(topUpRes.state, apiAcc.id, {
      autoRechargeEnabled: true,
      monthlyBudgetUsd: 350,
    });
    expect(
      updatedSettingsState.aiCore.accounts[apiAcc.id].budget.autoRechargeEnabled
    ).toBe(true);

    // Legacy openai_api_payg save without billingModel migrates to pay_as_you_go_api safely
    const legacyApiSave = createInitialState(fixedNow, 'vi');
    const pCore = purchaseProviderSubscription(
      {
        ...legacyApiSave.aiCore,
        accountSlots: { currentCapacity: 4, upgradeTier: 2 },
      },
      'openai_api_payg',
      fixedNow
    );
    expect(pCore.ok).toBe(true);
    if (!pCore.ok) return;
    const rawAccId = pCore.account.id;
    const oldSaveShape = {
      ...legacyApiSave,
      version: 8,
      aiCore: {
        ...pCore.nextCore,
        accounts: {
          ...pCore.nextCore.accounts,
          [rawAccId]: {
            ...pCore.nextCore.accounts[rawAccId],
            budget: {
              monthlyBudgetUsd: 25,
              spentThisPeriodUsd: 5.5,
            },
          },
        },
      },
    };
    const migratedApiSave = parseAndApplyOffline(JSON.stringify(oldSaveShape), fixedNow);
    const migAcc = migratedApiSave.state.aiCore.accounts[rawAccId];
    expect(migAcc.budget.billingModel).toBe('pay_as_you_go_api');
    expect(migAcc.budget.prepaidCreditBalanceUsd).toBeGreaterThan(0);
    expect(migAcc.budget.totalApiSpendUsd).toBe(5.5);

    // Direct topUpApiAccountCredits helper smoke check
    const directTopUp = topUpApiAccountCredits(migratedApiSave.state.aiCore, rawAccId, 50);
    expect(directTopUp.ok).toBe(true);
  });

  // =========================================================================
  // 10G. Compact Horizontal Model & Multi-Account Helper Integrity
  // =========================================================================
  it('10G: formats compact model labels, single capability tags, and strength/weakness summaries for horizontal drawer UI', () => {
    const state = createInitialState(fixedNow, 'vi');
    const gpt5Mini = state.aiCore.models['openai/gpt-5-mini'];
    expect(gpt5Mini).toBeDefined();
    expect(getShortModelLabel(gpt5Mini).length).toBeLessThanOrEqual(20);
    expect(getCompactModelTag(gpt5Mini, 'vi').length).toBeGreaterThan(2);
    const details = getModelStrengthWeaknessSummary(gpt5Mini, 'en');
    expect(details.strengths.length).toBeGreaterThanOrEqual(1);
    expect(details.weaknesses.length).toBeGreaterThanOrEqual(1);
    expect(details.useCases.length).toBeGreaterThan(5);
  });
});
