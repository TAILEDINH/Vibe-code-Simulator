import { describe, expect, it } from 'vitest';
import {
  buildExecutionActivitySummary,
  groupProjectAgentActivities,
} from '../../../components/ProjectDevWorkspace';
import { getActiveSubscriptions } from '../../ai';
import {
  canAutoExecuteOperationalTask,
  checkOperationsBudgetAllowance,
} from '../../operations';
import {
  buildComparativeBusinessScenarios,
  buildDefaultBusinessSimInput,
  getEligibleMonetizationModelsForCategory,
  simInputToStrategyPatch,
  simulateBusinessScenario,
} from '../../products';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  activateProductOperationsAction,
  applyBusinessStrategyAction,
  approveOperationalTaskAction,
  buyProviderSubscriptionAction,
  createInitialState,
  fastForwardGameSimulation,
  getCompanyOperationalCounters,
  launchStudioProjectAction,
  rejectOperationalTaskAction,
  startProductVersionProjectAction,
  submitProjectHumanGateAction,
  toggleOperationalAgentAction,
  triggerOperationsCycleAction,
  updateProductOperationsAction,
  waitProjectForQuotaResetAction,
} from '../../../engine/simulation';
import type { GameState } from '../../../types/game';
import { STUDIO_IDEA_CATALOG } from '../ideaCatalog';
import {
  isActiveDevelopmentProject,
  partitionStudioProjects,
  type ProjectSetupConfig,
} from '../projectOrchestrator';

function makeFundedEnv(planId = 'openai_pro', t0 = Date.UTC(2026, 5, 1, 9, 0, 0)) {
  const base = { ...createInitialState(t0, 'en'), money: 85_000 };
  const bought = buyProviderSubscriptionAction(base, planId, undefined, t0);
  expect(bought.error).toBeUndefined();
  const sub = getActiveSubscriptions(bought.state.aiCore)[0];
  return {
    state: bought.state,
    subId: sub.id,
    accountId: sub.accountId,
    providerId: sub.providerId,
    t0,
  };
}

function buildConfig(
  state: GameState,
  subId: string,
  accountId: string,
  providerId: string,
  overrides: Partial<ProjectSetupConfig> = {}
): ProjectSetupConfig {
  const idea = STUDIO_IDEA_CATALOG[0];
  const sub = state.aiCore.subscriptions?.[subId];
  return {
    ideaId: idea.id,
    title: idea.title,
    category: idea.category,
    vision: idea.concept,
    targetAudience: idea.targetAudience,
    mainProblem: idea.mainProblem,
    coreFeatures: idea.defaultFeatures,
    visualDirection: idea.designDirections[0]?.label ?? 'Clean Studio',
    priority: 'balanced',
    scope: 'mvp',
    monetizationModel: 'subscription',
    qualityTarget: 82,
    deadlineDays: 7,
    budgetUsd: 150,
    providerId,
    accountId,
    subscriptionInstanceId: subId,
    mainModelId: sub?.selectedModelId ?? 'openai/gpt-5',
    useRouterPolicy: true,
    autonomyMode: 'autonomous',
    teamRoles: ['planner', 'researcher', 'designer', 'coder', 'qa', 'reviewer'],
    ...overrides,
  };
}

function deliverProject(stateInput: GameState, projectId: string, baseNow: number): GameState {
  let state = stateInput;
  for (let g = 0; g < 180; g += 1) {
    const p = state.studioProjects.find((x) => x.id === projectId);
    if (!p) throw new Error(`Missing project ${projectId}`);
    if (p.state === 'completed') break;
    if (p.activeGate) {
      const optId =
        p.activeGate.options.find(
          (o) => o.id === 'approve_final' || o.id === 'approve' || o.id === 'accept'
        )?.id ?? p.activeGate.options[0].id;
      state = submitProjectHumanGateAction(state, projectId, optId, baseNow + g * 1000).state;
      continue;
    }
    if (p.pauseInfo) {
      if (!p.pauseInfo.waitingForReset) {
        state = waitProjectForQuotaResetAction(state, projectId, baseNow + g * 1000).state;
      }
      const wm =
        p.pauseInfo.resetAt && p.pauseInfo.resetAt > state.gameClock.simEpochMs
          ? Math.min(10_500, Math.ceil((p.pauseInfo.resetAt - state.gameClock.simEpochMs) / 60_000) + 5)
          : 310;
      state = fastForwardGameSimulation(state, wm, baseNow + g * 1000).state;
      continue;
    }
    state = fastForwardGameSimulation(state, 90, baseNow + g * 1000).state;
  }
  return state;
}

describe('Phase 9 Acceptance — Business Simulator, Multi-Agent Operations, Project Cleanup & Compact Execution UI', () => {
  it('Phase 9.A: Business Strategy Simulator compares models/prices with uncertainty bands without mutating live product until explicit confirmation', () => {
    const env = makeFundedEnv('openai_pro');
    const launched = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, { scope: 'mvp' }),
      env.t0 + 100
    );
    let state = deliverProject(launched.state, launched.state.studioProjects[0].id, env.t0 + 500);
    const prod = state.productRegistry[0];
    const initialModel = prod.businessMetrics!.monetizationModel;
    const initialPrice = prod.businessMetrics!.pricingUsd;

    // 1. Category-eligible models only
    const eligible = getEligibleMonetizationModelsForCategory(prod.category);
    expect(eligible.length).toBeGreaterThanOrEqual(3);
    expect(eligible).toContain('subscription');
    expect(eligible).toContain('freemium');

    // 2. Build comparative scenarios across Subscription, One-Time, Advertising, Marketing budgets, and Horizons
    const defInput = buildDefaultBusinessSimInput(prod, state.skills, state.reputation);
    const comp = buildComparativeBusinessScenarios({
      product: prod,
      customInput: { ...defInput, monetizationModel: 'subscription', priceUsd: 12, monthlyMarketingBudgetUsd: 120, horizonDays: 90 },
      skills: state.skills,
      reputation: state.reputation,
      uncertainty: 'expected',
    });

    expect(comp.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(comp.scenarios.every((s) => s.isProjection === true)).toBe(true);
    expect(comp.historicalActuals.lifetimeRevenue).toBe(0);

    // Varying price & marketing budget changes revenue & expenses dynamically (day-by-day compounding)
    const lowBudget = simulateBusinessScenario({
      product: prod,
      input: { ...defInput, monetizationModel: 'freemium', priceUsd: 9, monthlyMarketingBudgetUsd: 30, horizonDays: 180 },
      skills: state.skills,
      reputation: state.reputation,
      uncertainty: 'conservative',
    });
    const highBudgetOpt = simulateBusinessScenario({
      product: prod,
      input: { ...defInput, monetizationModel: 'one_time', priceUsd: 35, monthlyMarketingBudgetUsd: 260, horizonDays: 180 },
      skills: state.skills,
      reputation: state.reputation,
      uncertainty: 'optimistic',
    });
    expect(highBudgetOpt.monthlyExpenses).toBeGreaterThan(lowBudget.monthlyExpenses);
    expect(lowBudget.ranges.monthlyProfitMin).toBeLessThanOrEqual(lowBudget.ranges.monthlyProfitMax);

    const adSim = simulateBusinessScenario({
      product: prod,
      input: { ...defInput, monetizationModel: 'advertising', priceUsd: 0, adEcpmUsd: 5.5, adFillRatePct: 80, horizonDays: 365 },
      skills: state.skills,
      reputation: state.reputation,
    });
    expect(adSim.timeline.length).toBe(365);

    // 3. Running simulations MUST NOT silently alter live ProductRecord
    const untouchedProd = state.productRegistry[0];
    expect(untouchedProd.businessMetrics!.monetizationModel).toBe(initialModel);
    expect(untouchedProd.businessMetrics!.pricingUsd).toBe(initialPrice);

    // 4. Applying confirmed strategy updates live ProductRecord cleanly
    const patch = simInputToStrategyPatch({
      ...defInput,
      monetizationModel: 'freemium',
      priceUsd: 14,
      pricingTiersCount: 3,
      freeFeatureRatio: 0.4,
      trialDays: 14,
      monthlyMarketingBudgetUsd: 160,
    });
    const applied = applyBusinessStrategyAction(state, prod.productId, patch, env.t0 + 5_000);
    expect(applied.error).toBeUndefined();
    const updatedBm = applied.state.productRegistry[0].businessMetrics!;
    expect(updatedBm.monetizationModel).toBe('freemium');
    expect(updatedBm.pricingUsd).toBe(14);
    expect(updatedBm.pricingTiersCount).toBe(3);
  });

  it('Phase 9.B: Product Operations runs connected parallel + dependent multi-agent tasks on GameClock, uses Provider quota, supports pause/resume & save persistence', () => {
    const env = makeFundedEnv('openai_pro');
    const launched = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, { scope: 'mvp' }),
      env.t0 + 100
    );
    let state = deliverProject(launched.state, launched.state.studioProjects[0].id, env.t0 + 500);
    const prod = state.productRegistry[0];
    const sub = getActiveSubscriptions(state.aiCore)[0];

    const tokensBeforeOps = state.aiCore.ledger.length;

    const actRes = activateProductOperationsAction(
      state,
      {
        productId: prod.productId,
        providerId: sub.providerId,
        accountId: sub.accountId,
        subscriptionInstanceId: sub.id,
        modelId: sub.selectedModelId ?? 'openai/gpt-5',
        autonomyMode: 'autonomous',
        operatingObjectives: ['grow_mau', 'grow_organic_traffic', 'improve_user_rating'],
        dailyBudget: 80,
        monthlyBudget: 600,
        spendingLimits: {
          maxAiMonthlyUsd: 120,
          maxMarketingMonthlyUsd: 400,
          maxPerCampaignUsd: 50,
          emergencyReserveUsd: 100,
        },
        enabledRoles: [
          'ops_manager',
          'business_analytics',
          'seo_growth',
          'community_distribution',
          'content_creative',
          'marketing_strategy',
          'social_media',
          'customer_feedback',
          'product_monitoring',
        ],
      },
      env.t0 + 5_000
    );
    expect(actRes.error).toBeUndefined();
    state = actRes.state;

    const team = state.productOperations!.teams[0];
    expect(team.status).toBe('active');
    // Independent Wave-1 tasks start running concurrently in background lane!
    const runningOpsActs = state.gameClock.scheduledActivities.filter(
      (a) => a.type === 'ops_task' && a.status === 'in_progress'
    );
    expect(runningOpsActs.length).toBeGreaterThanOrEqual(4);
    expect(runningOpsActs.every((a) => a.lane === 'background')).toBe(true);

    // Dependent Wave-2 task (`content_production`) must wait for upstream dependencies (`analytics_audit` & `seo_keyword_research`)
    const contentTaskInitial = state.productOperations!.tasks.find(
      (t) => t.taskType === 'content_production'
    )!;
    expect(contentTaskInitial.status).toBe('queued');
    expect(contentTaskInitial.dependencies.length).toBeGreaterThan(0);

    // Operational AI execution consumed real Provider quota ledger entries without adding Dev Projects!
    expect(state.aiCore.ledger.length).toBeGreaterThan(tokensBeforeOps);
    expect(team.tokensUsedTotal).toBeGreaterThan(0);

    // Pause operations -> resume operations -> fast-forward full cycle to completion
    state = updateProductOperationsAction(state, team.operationsTeamId, { status: 'paused' }, env.t0 + 6_000).state;
    expect(state.productOperations!.teams[0].status).toBe('paused');
    state = updateProductOperationsAction(state, team.operationsTeamId, { status: 'active' }, env.t0 + 7_000).state;
    expect(state.productOperations!.teams[0].status).toBe('active');

    state = fastForwardGameSimulation(state, 260, env.t0 + 8_000).state;

    // Downstream tasks (`content_production`, `social_distribution`, `ops_cycle_report`) completed in dependency order
    const completedTypes = new Set(
      state.productOperations!.tasks
        .filter((t) => t.status === 'completed')
        .map((t) => t.taskType)
    );
    expect(completedTypes.has('analytics_audit')).toBe(true);
    expect(completedTypes.has('seo_keyword_research')).toBe(true);
    expect(completedTypes.has('content_production')).toBe(true);
    expect(completedTypes.has('ops_cycle_report')).toBe(true);
    expect(state.productOperations!.reports.length).toBeGreaterThanOrEqual(1);
    expect(state.productRegistry[0].businessMetrics!.activeUsers).toBeGreaterThan(0);

    // Save/reload preserves Operations Teams, tasks, campaigns, and reports cleanly
    const saved = JSON.stringify(state);
    const reloaded = parseAndApplyOffline(saved, env.t0 + 50_000).state;
    expect(reloaded.productOperations!.teams.length).toBe(1);
    expect(reloaded.productOperations!.reports.length).toBeGreaterThanOrEqual(1);
    expect(reloaded.productOperations!.tasks.length).toBe(state.productOperations!.tasks.length);
  });

  it('Phase 9.C: Autonomy modes (Manual, Approval-Based, Autonomous) & Budget caps block overspending and protect emergency reserve', () => {
    expect(canAutoExecuteOperationalTask('manual', 'auto_internal')).toBe(false);
    expect(canAutoExecuteOperationalTask('approval_based', 'auto_internal')).toBe(true);
    expect(canAutoExecuteOperationalTask('approval_based', 'publish_gated')).toBe(false);
    expect(canAutoExecuteOperationalTask('autonomous', 'publish_gated')).toBe(true);
    // Pricing & significant upgrade changes ALWAYS require explicit approval even in autonomous mode
    expect(canAutoExecuteOperationalTask('autonomous', 'pricing_approval')).toBe(false);
    expect(canAutoExecuteOperationalTask('autonomous', 'upgrade_approval')).toBe(false);

    const env = makeFundedEnv('openai_pro');
    const launched = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, { scope: 'mvp' }),
      env.t0 + 100
    );
    let state = deliverProject(launched.state, launched.state.studioProjects[0].id, env.t0 + 500);
    const prod = state.productRegistry[0];
    const sub = getActiveSubscriptions(state.aiCore)[0];

    // Activate in Manual mode with tight Daily Budget ($10)
    const manualAct = activateProductOperationsAction(
      state,
      {
        productId: prod.productId,
        providerId: sub.providerId,
        accountId: sub.accountId,
        subscriptionInstanceId: sub.id,
        modelId: sub.selectedModelId ?? 'openai/gpt-5',
        autonomyMode: 'manual',
        operatingObjectives: ['grow_mau'],
        dailyBudget: 10,
        monthlyBudget: 40,
        spendingLimits: {
          maxAiMonthlyUsd: 20,
          maxMarketingMonthlyUsd: 30,
          maxPerCampaignUsd: 25,
          emergencyReserveUsd: 100,
        },
        enabledRoles: ['ops_manager', 'business_analytics', 'seo_growth', 'content_creative'],
      },
      env.t0 + 5_000
    );
    state = manualAct.state;
    // Manual mode halts tasks in waiting_approval instead of running automatically!
    const waitingTasks = state.productOperations!.tasks.filter(
      (t) => t.status === 'waiting_approval'
    );
    expect(waitingTasks.length).toBeGreaterThanOrEqual(2);

    // Approve one internal task (`analytics_audit`), reject another (`seo_keyword_research`)
    const analyticsTask = waitingTasks.find((t) => t.taskType === 'analytics_audit')!;
    const seoTask = waitingTasks.find((t) => t.taskType === 'seo_keyword_research')!;
    state = approveOperationalTaskAction(state, analyticsTask.taskId, env.t0 + 6_000).state;
    expect(
      state.productOperations!.tasks.find((t) => t.taskId === analyticsTask.taskId)!.status
    ).toBe('running');

    state = rejectOperationalTaskAction(state, seoTask.taskId, env.t0 + 6_200).state;
    expect(
      state.productOperations!.tasks.find((t) => t.taskId === seoTask.taskId)!.status
    ).toBe('rejected');

    // Verify daily budget & monthly cap & emergency reserve enforcement
    const team = state.productOperations!.teams[0];
    expect(checkOperationsBudgetAllowance(team, 500, 12, 'marketing')).toEqual({
      ok: false,
      reason: 'daily_ops_budget_exceeded',
    });
    expect(
      checkOperationsBudgetAllowance(
        { ...team, spentThisMonthUsd: 35, dailyBudget: 100 },
        500,
        10,
        'marketing'
      )
    ).toEqual({
      ok: false,
      reason: 'monthly_ops_budget_exceeded',
    });
    expect(checkOperationsBudgetAllowance(team, 105, 8, 'marketing')).toEqual({
      ok: false,
      reason: 'emergency_reserve_protected',
    });

    // Verify toggling specialized roles dynamically works
    const toggled = toggleOperationalAgentAction(state, team.operationsTeamId, 'social_media', true).state;
    expect(
      toggled.productOperations!.assignments.find((a) => a.role === 'social_media')?.enabled
    ).toBe(true);
    const reTriggered = triggerOperationsCycleAction(toggled, team.operationsTeamId, 'manual_trigger', env.t0 + 7_000).state;
    expect(reTriggered.productOperations!.tasks.length).toBeGreaterThanOrEqual(state.productOperations!.tasks.length);
  });

  it('Phase 9.D: Completed & upgrade projects leave Active AI Projects into History, canonical Product stays 1 entry, and Ops never inflates Active Dev count', () => {
    const env = makeFundedEnv('openai_pro');
    const launched = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, { scope: 'mvp' }),
      env.t0 + 100
    );
    let state = launched.state;
    expect(isActiveDevelopmentProject(state.studioProjects[0])).toBe(true);
    expect(getCompanyOperationalCounters(state).activeDevProjects).toBe(1);

    // Deliver v1.0.0 -> disappears from Active Dev Projects, appears in Project History, 1 canonical Product in My Products
    state = deliverProject(state, state.studioProjects[0].id, env.t0 + 500);
    const part1 = partitionStudioProjects(state.studioProjects);
    expect(part1.active).toHaveLength(0);
    expect(part1.history).toHaveLength(1);
    expect(state.productRegistry).toHaveLength(1);
    const prodId = state.productRegistry[0].productId;
    const countersAfterDelivery = getCompanyOperationalCounters(state);
    expect(countersAfterDelivery.activeDevProjects).toBe(0);
    expect(countersAfterDelivery.completedProjects).toBe(1);
    expect(countersAfterDelivery.productsCount).toBe(1);

    // Activate Operations Team with parallel Agents -> Active Dev Projects MUST stay 0!
    const sub = getActiveSubscriptions(state.aiCore)[0];
    state = activateProductOperationsAction(
      state,
      {
        productId: prodId,
        providerId: sub.providerId,
        accountId: sub.accountId,
        subscriptionInstanceId: sub.id,
        modelId: sub.selectedModelId ?? 'openai/gpt-5',
        autonomyMode: 'autonomous',
        operatingObjectives: ['grow_mau'],
        dailyBudget: 60,
        monthlyBudget: 400,
        spendingLimits: {
          maxAiMonthlyUsd: 100,
          maxMarketingMonthlyUsd: 250,
          maxPerCampaignUsd: 40,
          emergencyReserveUsd: 50,
        },
        enabledRoles: ['ops_manager', 'business_analytics', 'seo_growth', 'marketing_strategy'],
      },
      env.t0 + 5_000
    ).state;

    const countersDuringOps = getCompanyOperationalCounters(state);
    expect(countersDuringOps.activeDevProjects).toBe(0);
    expect(countersDuringOps.activeOpsTeams).toBe(1);

    // Create Upgrade Project -> Active = 1 while building, then archived after delivery -> Active = 0, History = 2, My Products STILL = 1 canonical card!
    const upgLaunch = startProductVersionProjectAction(
      state,
      prodId,
      {
        scope: 'mvp',
        priority: 'balanced',
        autonomyMode: 'autonomous',
        accountId: sub.accountId,
        subscriptionInstanceId: sub.id,
        providerId: sub.providerId,
        improvementCategories: ['new_features'],
        improvementDescription: 'Add customer dashboard export',
      },
      env.t0 + 10_000
    );
    state = upgLaunch.state;
    const partDuringUpg = partitionStudioProjects(state.studioProjects);
    expect(partDuringUpg.active).toHaveLength(1);
    expect(partDuringUpg.history).toHaveLength(1);

    state = deliverProject(state, partDuringUpg.active[0].id, env.t0 + 11_000);
    const partAfterUpg = partitionStudioProjects(state.studioProjects);
    expect(partAfterUpg.active).toHaveLength(0);
    expect(partAfterUpg.history).toHaveLength(2);
    expect(state.productRegistry).toHaveLength(1);
    expect(state.productRegistry[0].version).toBe('v1.1.0');
  });

  it('Phase 9.E: Compact Agent Activity & Execution Summary groups events cleanly by Agent and preserves alert indicators', () => {
    const env = makeFundedEnv('openai_pro');
    const launched = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, { scope: 'standard' }),
      env.t0 + 100
    );
    const state = fastForwardGameSimulation(launched.state, 120, env.t0 + 500).state;
    const proj = state.studioProjects[0];
    const liveTasks = state.gameClock.scheduledActivities.filter(
      (a) => a.payload?.studioProjectId === proj.id && a.status === 'in_progress'
    );

    const agentGroups = groupProjectAgentActivities(proj, liveTasks, 'en');
    expect(agentGroups.length).toBeGreaterThanOrEqual(4);
    expect(agentGroups.some((g) => g.agentRole === 'planner' && g.displayName.includes('Planner'))).toBe(true);
    expect(agentGroups.some((g) => g.agentRole === 'coder' && Array.isArray(g.dependencies))).toBe(true);

    const summary = buildExecutionActivitySummary(proj, liveTasks, 'en');
    expect(summary.eventCount).toBe((proj.activityFeed ?? []).length);
    expect(summary.latestEventText.length).toBeGreaterThan(0);

    // Error & QA failure states surface alerts cleanly
    const failedProj = {
      ...proj,
      qaStatus: 'failed' as const,
      activityFeed: [
        {
          id: 'err_1',
          projectId: proj.id,
          taskId: 'qa_1',
          agentId: 'qa',
          agentRole: 'qa' as const,
          executionId: 'exec_1',
          stage: 'qa' as const,
          eventType: 'error' as const,
          timestamp: env.t0 + 9_000,
          status: 'failed' as const,
          summary: 'Critical regression in checkout validation',
        },
        ...(proj.activityFeed ?? []),
      ],
    };
    const failedSummary = buildExecutionActivitySummary(failedProj, [], 'en');
    expect(failedSummary.errorCount).toBeGreaterThanOrEqual(1);
    const qaGroup = groupProjectAgentActivities(failedProj, [], 'en').find((g) => g.agentRole === 'qa')!;
    expect(qaGroup.status).toBe('error');
    expect(qaGroup.blocker).toContain('Critical regression');
  });
});
