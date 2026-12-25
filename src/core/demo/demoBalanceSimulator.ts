import {
  getActiveSubscriptions,
  getEffectiveSubscriptionPlan,
} from '../ai';
import { SIM_MINUTES_PER_REAL_SECOND, type GameSpeedMultiplier } from '../clock/gameClock';
import { JOBS_BY_ID } from '../../data/jobs';
import {
  DEMO_ALLOWED_LESSON_IDS,
  setDemoEditionOverrideForTests,
} from './demoConfig';
import {
  DemoTimingTracker,
  type DemoTimingSummary,
} from './demoTimingTracker';
import {
  STUDIO_IDEA_CATALOG,
  type ProjectSetupConfig,
  type StudioIdeaCategory,
  type StudioProject,
} from '../projects';
import {
  advanceDay,
  buyProviderSubscriptionAction,
  completeAcademyLessonWithResultAction,
  createInitialState,
  fastForwardGameSimulation,
  launchStudioProjectAction,
  startMarketingActivityAction,
  startRestAction,
  startWorkShiftAction,
  submitProjectHumanGateAction,
} from '../../engine/simulation';
import type { GameState, SkillId } from '../../types/game';

export type SimulationSpeedProfile = 'default_1x' | 'typical_mixed' | 'aggressive_ff';

export interface DemoScenarioSpec {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  label: string;
  product1Category: StudioIdeaCategory;
  product1Scope: 'mvp' | 'standard';
  product2Category: StudioIdeaCategory;
  product2Scope: 'mvp' | 'standard';
  preferredPlanId?: string;
}

export const DEMO_BALANCE_SCENARIOS: DemoScenarioSpec[] = [
  {
    id: 'A',
    label: 'Scenario A: Website (MVP) -> Website (MVP)',
    product1Category: 'website',
    product1Scope: 'mvp',
    product2Category: 'website',
    product2Scope: 'mvp',
  },
  {
    id: 'B',
    label: 'Scenario B: Website (Standard) -> Website (Standard)',
    product1Category: 'website',
    product1Scope: 'standard',
    product2Category: 'website',
    product2Scope: 'standard',
  },
  {
    id: 'C',
    label: 'Scenario C: Mobile App (Standard) -> Mobile App (Standard)',
    product1Category: 'mobile_app',
    product1Scope: 'standard',
    product2Category: 'mobile_app',
    product2Scope: 'standard',
  },
  {
    id: 'D',
    label: 'Scenario D: Website (Standard) -> Mobile App (Standard)',
    product1Category: 'website',
    product1Scope: 'standard',
    product2Category: 'mobile_app',
    product2Scope: 'standard',
  },
  {
    id: 'E',
    label: 'Scenario E: Mobile App (Standard) -> Website (Standard)',
    product1Category: 'mobile_app',
    product1Scope: 'standard',
    product2Category: 'website',
    product2Scope: 'standard',
  },
];

export interface StageTimingRecord {
  stage: string;
  simMinutes: number;
}

export interface ProductRunMetrics {
  title: string;
  category: StudioIdeaCategory;
  scope: 'mvp' | 'standard';
  complexityTier: string;
  completed: boolean;
  activeExecSimMinutes: number;
  quotaWaitSimMinutes: number;
  hitlGateWaitSimMinutes: number;
  totalSimMinutes: number;
  realExecMinutes: number;
  realTotalMinutes: number;
  tokensUsed: number;
  quotaPauses: number;
  weeklyPauses: number;
  hitlGatesResolved: number;
  qaDefectsFound: number;
  fixPasses: number;
  stages: StageTimingRecord[];
}

export interface DemoSimulationResult {
  scenarioId: DemoScenarioSpec['id'];
  label: string;
  speedProfile: SimulationSpeedProfile;
  demoCompleted: boolean;
  startingCashUsd: number;
  endingCashUsd: number;
  workShiftsCount: number;
  workJobsUsed: string[];
  workPayTotalUsd: number;
  workSimMinutes: number;
  subscriptionsPurchased: Array<{ planId: string; costUsd: number }>;
  totalSubscriptionSpendUsd: number;
  totalTokensUsed: number;
  product1: ProductRunMetrics;
  product2: ProductRunMetrics;
  product1UsersAfterMarketing: number;
  product1ReviewsCount: number;
  product1AvgRating: number | null;
  product1RevenueAfter1DayUsd: number;
  academyLessonsCompleted: number;
  totalGameClockDays: number;
  timing: DemoTimingSummary;
  bottlenecks: string[];
  abortedReason?: string;
}

/**
 * Matches WorkScreen.tsx job unlock rules (both requiredReputation AND requiredSkills).
 */
function pickBestUnlockedJob(state: GameState): string | null {
  const candidates = [
    'gig_site_maint',
    'gig_ui_graphics',
    'job_cafe',
    'job_courier',
    'gig_data_entry',
  ];
  for (const jid of candidates) {
    const job = JOBS_BY_ID[jid];
    if (!job) continue;
    if (job.requiredReputation && state.reputation < job.requiredReputation) continue;
    if (job.requiredSkills) {
      const ok = Object.entries(job.requiredSkills).every(
        ([sk, lv]) => state.skills[sk as SkillId].level >= (lv ?? 0)
      );
      if (!ok) continue;
    }
    const test = startWorkShiftAction(state, jid, state.gameClock.lastRealTickMs);
    if (!test.error) return jid;
  }
  return null;
}

function resolveSpeedForPhase(
  profile: SimulationSpeedProfile,
  phase: 'decision' | 'work' | 'project_early' | 'project_late' | 'marketing' | 'quota_wait'
): GameSpeedMultiplier {
  if (profile === 'default_1x') return 1;
  if (profile === 'typical_mixed') {
    if (phase === 'decision' || phase === 'project_early') return 1;
    if (phase === 'work' || phase === 'project_late' || phase === 'marketing') return 2;
    return 4;
  }
  // aggressive_ff
  if (phase === 'decision') return 1;
  if (phase === 'work' || phase === 'marketing') return 4;
  if (phase === 'project_early') return 2;
  return 4;
}

function advanceContinuousSim(params: {
  state: GameState;
  tracker: DemoTimingTracker;
  simMinutes: number;
  speed: GameSpeedMultiplier;
  label: string;
  flags: Parameters<DemoTimingTracker['recordContinuousClockInterval']>[0]['flags'];
  nowMs: number;
}): GameState {
  const simMin = Math.max(0, params.simMinutes);
  if (simMin <= 0.001) return params.state;
  const before = params.state.gameClock.simEpochMs;
  const next = fastForwardGameSimulation(params.state, simMin, params.nowMs).state;
  const actualDelta = Math.max(0, (next.gameClock.simEpochMs - before) / 60_000);
  params.tracker.recordContinuousClockInterval({
    label: params.label,
    speedMultiplier: params.speed,
    simMinutesDelta: actualDelta,
    flags: params.flags,
  });
  return next;
}

function advanceInteractionMinutes(params: {
  state: GameState;
  tracker: DemoTimingTracker;
  realMinutes: number;
  label: string;
  flags?: Parameters<DemoTimingTracker['recordContinuousClockInterval']>[0]['flags'];
  nowMs: number;
}): GameState {
  // Interactions happen while GameClock is running at 1x (60 sim-min per real min)
  const simMin = params.realMinutes * SIM_MINUTES_PER_REAL_SECOND[1] * 60;
  return advanceContinuousSim({
    state: params.state,
    tracker: params.tracker,
    simMinutes: simMin,
    speed: 1,
    label: params.label,
    flags: { playerInteracting: true, ...(params.flags ?? {}) },
    nowMs: params.nowMs,
  });
}

function runProjectWithExactTiming(params: {
  initialState: GameState;
  projectId: string;
  tracker: DemoTimingTracker;
  profile: SimulationSpeedProfile;
  labelPrefix: string;
  baseNowMs: number;
}): {
  state: GameState;
  metrics: ProductRunMetrics;
  abortedReason?: string;
} {
  let state = params.initialState;
  let now = params.baseNowMs;
  let activeExecSimMinutes = 0;
  let quotaWaitSimMinutes = 0;
  let hitlGateWaitSimMinutes = 0;
  let quotaPauses = 0;
  let weeklyPauses = 0;
  let hitlGatesResolved = 0;
  let lastWasWaiting = false;
  const stagesMap = new Map<string, number>();
  const startSimMs = state.gameClock.simEpochMs;
  const startSummaryWall = params.tracker.getSummary().totalWallClockSec;
  let abortedReason: string | undefined;

  for (let step = 0; step < 600; step += 1) {
    const proj = state.studioProjects.find((p) => p.id === params.projectId);
    if (!proj) {
      abortedReason = `Project ${params.projectId} disappeared`;
      break;
    }
    if (proj.state === 'completed') break;
    if (proj.state === 'failed' || proj.state === 'cancelled') {
      abortedReason = `Project ended in state ${proj.state}`;
      break;
    }

    if (proj.activeGate) {
      params.tracker.recordEvent(
        'hitl_gate_wait',
        now,
        state.gameClock.simEpochMs,
        proj.activeGate.gateType
      );
      // Player spends ~0.65 real min reviewing and deciding at each HITL gate while GameClock keeps ticking
      const beforeGateSim = state.gameClock.simEpochMs;
      state = advanceInteractionMinutes({
        state,
        tracker: params.tracker,
        realMinutes: 0.65,
        label: `${params.labelPrefix}_gate_${proj.activeGate.gateType}`,
        nowMs: now,
      });
      hitlGateWaitSimMinutes += Math.round(
        (state.gameClock.simEpochMs - beforeGateSim) / 60_000
      );

      const refreshedProj = state.studioProjects.find((p) => p.id === params.projectId);
      const gate = refreshedProj?.activeGate;
      if (gate) {
        let optId = gate.options[0]!.id;
        if (gate.gateType === 'qa_review') {
          optId =
            gate.options.find((o) => o.id === 'request_fixes')?.id ??
            gate.options.find((o) => o.id === 'approve_qa')?.id ??
            optId;
        } else if (gate.gateType === 'final_review') {
          optId =
            gate.options.find((o) => o.id === 'approve_final')?.id ?? optId;
        }
        const gateRes = submitProjectHumanGateAction(state, params.projectId, optId, now);
        if (gateRes.error) {
          abortedReason = `Gate ${gate.gateType} failed: ${gateRes.error}`;
          break;
        }
        state = gateRes.state;
        hitlGatesResolved += 1;
        params.tracker.recordEvent(
          'hitl_gate_resolved',
          now,
          state.gameClock.simEpochMs,
          `${gate.gateType}:${optId}`
        );
      }
      now += 1_000;
      lastWasWaiting = false;
      continue;
    }

    if (proj.state === 'waiting_for_resources' && proj.pauseInfo) {
      if (!lastWasWaiting) {
        quotaPauses += 1;
        if (proj.pauseInfo.quotaWindowType === 'weekly') weeklyPauses += 1;
        params.tracker.recordEvent(
          'quota_pause',
          now,
          state.gameClock.simEpochMs,
          proj.pauseInfo.quotaWindowType
        );
        lastWasWaiting = true;
      }
      const simNow = state.gameClock.simEpochMs;
      const waitMin =
        proj.pauseInfo.resetAt && proj.pauseInfo.resetAt > simNow
          ? Math.min(10_500, Math.ceil((proj.pauseInfo.resetAt - simNow) / 60_000) + 1)
          : 302;

      if (params.profile === 'default_1x') {
        state = advanceContinuousSim({
          state,
          tracker: params.tracker,
          simMinutes: waitMin,
          speed: 1,
          label: `${params.labelPrefix}_quota_wait`,
          flags: { quotaWaiting: true },
          nowMs: now,
        });
      } else {
        // Player uses +5h fast-forward button(s) when paused on quota
        const jumps = Math.max(1, Math.ceil(waitMin / 300));
        const before = state.gameClock.simEpochMs;
        state = fastForwardGameSimulation(state, waitMin, now).state;
        const deltaMin = Math.round((state.gameClock.simEpochMs - before) / 60_000);
        params.tracker.recordInstantJumpInterval({
          label: `${params.labelPrefix}_quota_ff`,
          simMinutesDelta: deltaMin,
          wallClockSec: jumps * 1.5,
          flags: { quotaWaiting: true, playerInteracting: true },
        });
      }
      quotaWaitSimMinutes += waitMin;
      now += 1_000;
      continue;
    }

    if (lastWasWaiting) {
      params.tracker.recordEvent('quota_resume', now, state.gameClock.simEpochMs);
      lastWasWaiting = false;
    }

    // Advance strictly to the exact next scheduled project activity boundary (zero rounding)
    const projActs = state.gameClock.scheduledActivities.filter(
      (a) => a.status === 'in_progress' && a.payload?.studioProjectId === params.projectId
    );
    const nextBoundaryMin =
      projActs.length > 0
        ? Math.max(
            1,
            Math.ceil(
              (Math.min(...projActs.map((a) => a.completesAtSimMs)) -
                state.gameClock.simEpochMs) /
                60_000
            )
          )
        : 15;

    const phase = proj.progressPct < 45 ? 'project_early' : 'project_late';
    const speed = resolveSpeedForPhase(params.profile, phase);
    const beforeSim = state.gameClock.simEpochMs;
    const prevStage = proj.state;
    state = advanceContinuousSim({
      state,
      tracker: params.tracker,
      simMinutes: nextBoundaryMin,
      speed,
      label: `${params.labelPrefix}_${prevStage}`,
      flags: { aiExecuting: true },
      nowMs: now,
    });
    const deltaMin = Math.round((state.gameClock.simEpochMs - beforeSim) / 60_000);
    activeExecSimMinutes += deltaMin;
    stagesMap.set(prevStage, (stagesMap.get(prevStage) ?? 0) + deltaMin);
    now += 1_000;

    if (step === 599) {
      abortedReason = 'Exceeded max 600 simulation steps';
    }
  }

  const endSummaryWall = params.tracker.getSummary().totalWallClockSec;
  const finalProj: StudioProject | undefined = state.studioProjects.find(
    (p) => p.id === params.projectId
  );
  const totalSimMinutes = Math.round(
    (state.gameClock.simEpochMs - startSimMs) / 60_000
  );

  // Sum real execution minutes for this project's aiExecuting intervals
  const execIntervals = params.tracker
    .getIntervals()
    .filter((iv) => iv.label.startsWith(`${params.labelPrefix}_`) && iv.flags.aiExecuting);
  const realExecMinutes =
    Math.round((execIntervals.reduce((s, iv) => s + iv.wallClockSec, 0) / 60) * 10) / 10;

  return {
    state,
    abortedReason,
    metrics: {
      title: finalProj?.title ?? params.projectId,
      category: finalProj?.category ?? 'website',
      scope: (finalProj?.scope as 'mvp' | 'standard') ?? 'mvp',
      complexityTier: finalProj?.complexityTier ?? 'prototype',
      completed: finalProj?.state === 'completed',
      activeExecSimMinutes,
      quotaWaitSimMinutes,
      hitlGateWaitSimMinutes,
      totalSimMinutes,
      realExecMinutes,
      realTotalMinutes: Math.round(((endSummaryWall - startSummaryWall) / 60) * 10) / 10,
      tokensUsed: finalProj?.totalTokensUsed ?? 0,
      quotaPauses,
      weeklyPauses,
      hitlGatesResolved,
      qaDefectsFound: finalProj?.defects?.length ?? 0,
      fixPasses: finalProj?.revisionCount ?? 0,
      stages: Array.from(stagesMap.entries()).map(([stage, simMinutes]) => ({
        stage,
        simMinutes,
      })),
    },
  };
}

function makeProjectSetup(
  state: GameState,
  category: StudioIdeaCategory,
  scope: 'mvp' | 'standard',
  indexLabel: string
): ProjectSetupConfig {
  const subs = getActiveSubscriptions(state.aiCore);
  const sub = subs[0]!;
  const acct = state.aiCore.accounts[sub.accountId]!;
  const modelId = sub.selectedModelId ?? sub.entitlements.allowedModelIds[0]!;
  const tpl =
    STUDIO_IDEA_CATALOG.find((i) => i.category === category) ??
    STUDIO_IDEA_CATALOG[0];

  return {
    ideaId: tpl.id,
    title: `${tpl.titleEn} (${indexLabel})`,
    category,
    vision: tpl.conceptEn,
    targetAudience: tpl.targetAudienceEn,
    mainProblem: tpl.mainProblemEn,
    coreFeatures: tpl.defaultFeaturesEn,
    visualDirection: tpl.designDirections[0]?.labelEn ?? 'Modern Minimalist',
    priority: 'balanced',
    scope,
    monetizationModel: category === 'website' ? 'advertising' : 'subscription',
    qualityTarget: scope === 'mvp' ? 75 : 80,
    deadlineDays: 7,
    budgetUsd: 0,
    providerId: sub.providerId,
    accountId: acct.id,
    subscriptionInstanceId: sub.id,
    mainModelId: modelId,
    fallbackModelId: null,
    useRouterPolicy: false,
    autonomyMode: 'balanced',
    teamRoles: ['planner', 'researcher', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
    contextFocusMode: 'focused',
    skills: state.skills,
  };
}

export function runDemoBalanceScenario(
  spec: DemoScenarioSpec,
  options: {
    speedProfile?: SimulationSpeedProfile;
    targetInitialCashForPlanUsd?: number;
  } = {}
): DemoSimulationResult {
  const profile: SimulationSpeedProfile = options.speedProfile ?? 'default_1x';
  setDemoEditionOverrideForTests(true);
  try {
    const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);
    let now = t0;
    let state = createInitialState(t0, 'en');
    const tracker = new DemoTimingTracker();
    tracker.recordEvent('new_game', now, state.gameClock.simEpochMs, `profile=${profile}`);

    const startingCashUsd = state.money;
    const bottlenecks: string[] = [];

    // 0. Onboarding & Physical Space orientation (~1.25 real min while GameClock ticks at 1x)
    state = advanceInteractionMinutes({
      state,
      tracker,
      realMinutes: 1.25,
      label: 'onboarding_orientation',
      nowMs: now,
    });
    now += 1_000;

    // Plan choice: Standard paths aim for Pro ($85); MVP aims for Starter ($38)
    const desiredPlanId =
      spec.preferredPlanId ??
      (spec.product1Scope === 'standard' || spec.product2Scope === 'standard'
        ? 'google_pro'
        : 'google_starter');
    const planDef = getEffectiveSubscriptionPlan(desiredPlanId);
    const targetCashBeforeBuy =
      options.targetInitialCashForPlanUsd ??
      (desiredPlanId === 'google_starter'
        ? (planDef?.purchaseCost ?? 38) + 60
        : (planDef?.purchaseCost ?? 85) + 45);

    let workShiftsCount = 0;
    const workJobsUsed: string[] = [];
    let workPayTotalUsd = 0;
    let workSimMinutes = 0;

    // 1. Part-time work until targetCashBeforeBuy
    for (let i = 0; i < 10 && state.money < targetCashBeforeBuy; i += 1) {
      let jobId = pickBestUnlockedJob(state);
      if (!jobId) {
        if (state.calendar.hoursRemaining >= 3 && state.calendar.energy < 22) {
          const restRes = startRestAction(state, now);
          if (!restRes.error) {
            state = advanceContinuousSim({
              state: restRes.state,
              tracker,
              simMinutes: 125,
              speed: resolveSpeedForPhase(profile, 'work'),
              label: 'player_rest',
              flags: {},
              nowMs: now,
            });
            now += 1_000;
            jobId = pickBestUnlockedJob(state);
          }
        }
        if (!jobId) {
          const beforeSleep = state.gameClock.simEpochMs;
          state = advanceDay(state, now).state;
          tracker.recordInstantJumpInterval({
            label: 'sleep_before_work',
            simMinutesDelta: Math.round((state.gameClock.simEpochMs - beforeSleep) / 60_000),
            wallClockSec: 1.5,
            flags: { playerInteracting: true },
          });
          now += 1_000;
          jobId = pickBestUnlockedJob(state);
        }
      }
      if (!jobId) break;

      // Player reads & picks job (~0.35 real min)
      state = advanceInteractionMinutes({
        state,
        tracker,
        realMinutes: 0.35,
        label: 'select_job',
        nowMs: now,
      });

      const beforeCash = state.money;
      const beforeSim = state.gameClock.simEpochMs;
      const startRes = startWorkShiftAction(state, jobId, now);
      if (startRes.error) break;
      tracker.recordEvent('job_start', now, startRes.state.gameClock.simEpochMs, jobId);

      const shiftAct = startRes.state.gameClock.scheduledActivities.find(
        (a) => a.type === 'work_shift' && a.status === 'in_progress'
      );
      const shiftDur = (shiftAct?.durationSimMinutes ?? 180) + 1;
      state = advanceContinuousSim({
        state: startRes.state,
        tracker,
        simMinutes: shiftDur,
        speed: resolveSpeedForPhase(profile, 'work'),
        label: `work_${jobId}`,
        flags: { jobRunning: true },
        nowMs: now,
      });
      tracker.recordEvent('job_complete', now, state.gameClock.simEpochMs, jobId);

      workShiftsCount += 1;
      workJobsUsed.push(jobId);
      workPayTotalUsd += Math.max(0, state.money - beforeCash);
      workSimMinutes += Math.round((state.gameClock.simEpochMs - beforeSim) / 60_000);
      now += 1_000;
    }

    if (workShiftsCount >= 5) {
      bottlenecks.push(`High early work grind (${workShiftsCount} shifts before AI plan)`);
    }

    // 2. Compare AI Providers & Purchase Subscription (~1.25 real min)
    state = advanceInteractionMinutes({
      state,
      tracker,
      realMinutes: 1.25,
      label: 'ai_store_compare',
      nowMs: now,
    });
    const subscriptionsPurchased: Array<{ planId: string; costUsd: number }> = [];
    let buyPlanId = desiredPlanId;
    const buyCost = getEffectiveSubscriptionPlan(buyPlanId)?.purchaseCost ?? 85;
    if (state.money < buyCost) {
      buyPlanId = 'google_starter';
      bottlenecks.push(`Could not afford ${desiredPlanId}; fell back to ${buyPlanId}`);
    }
    const cashBeforeBuy = state.money;
    const subRes = buyProviderSubscriptionAction(state, buyPlanId, undefined, now);
    if (subRes.error) {
      throw new Error(`${spec.id} subscription purchase failed: ${subRes.error}`);
    }
    state = subRes.state;
    subscriptionsPurchased.push({
      planId: buyPlanId,
      costUsd: Math.max(0, cashBeforeBuy - state.money),
    });
    tracker.recordEvent('ai_subscription_purchase', now, state.gameClock.simEpochMs, buyPlanId);
    now += 1_000;

    // 3. Configure & Launch Product 1 (~1.5 real min)
    state = advanceInteractionMinutes({
      state,
      tracker,
      realMinutes: 1.5,
      label: 'p1_setup',
      nowMs: now,
    });
    const launch1 = launchStudioProjectAction(
      state,
      makeProjectSetup(state, spec.product1Category, spec.product1Scope, 'P1'),
      now
    );
    if (launch1.error) throw new Error(`${spec.id} P1 launch failed: ${launch1.error}`);
    state = launch1.state;
    const p1Id = state.studioProjects[0]!.id;
    tracker.recordEvent('project_start', now, state.gameClock.simEpochMs, p1Id);

    const p1Run = runProjectWithExactTiming({
      initialState: state,
      projectId: p1Id,
      tracker,
      profile,
      labelPrefix: 'p1',
      baseNowMs: now + 1_000,
    });
    state = p1Run.state;
    if (p1Run.metrics.completed) {
      tracker.recordEvent('project_complete', now, state.gameClock.simEpochMs, p1Id);
    }
    now += 100_000;

    if (p1Run.metrics.quotaPauses >= 3) {
      bottlenecks.push(
        `Product 1 hit ${p1Run.metrics.quotaPauses} quota pauses (${p1Run.metrics.weeklyPauses} weekly)`
      );
    }

    // 4. Early Business Traction (Marketing + 1 Bed Sleep to observe Day 1 users, reviews & revenue)
    const prod1Id = state.productRegistry[0]?.productId;
    if (prod1Id) {
      state = advanceInteractionMinutes({
        state,
        tracker,
        realMinutes: 1.25,
        label: 'p1_marketing_setup',
        nowMs: now,
      });
      const m1 = startMarketingActivityAction(state, prod1Id, 'mkt_community', true, now);
      if (!m1.error) {
        tracker.recordEvent('marketing_start', now, m1.state.gameClock.simEpochMs, 'mkt_community');
        state = advanceContinuousSim({
          state: m1.state,
          tracker,
          simMinutes: 122,
          speed: resolveSpeedForPhase(profile, 'marketing'),
          label: 'marketing_community',
          flags: { marketingRunning: true },
          nowMs: now + 100,
        });
        tracker.recordEvent('marketing_complete', now + 100, state.gameClock.simEpochMs, 'mkt_community');
      }
      if (state.money >= 25) {
        const m2 = startMarketingActivityAction(state, prod1Id, 'mkt_social', false, now + 200);
        if (!m2.error) {
          tracker.recordEvent('marketing_start', now + 200, m2.state.gameClock.simEpochMs, 'mkt_social');
          state = advanceContinuousSim({
            state: m2.state,
            tracker,
            simMinutes: 122,
            speed: resolveSpeedForPhase(profile, 'marketing'),
            label: 'marketing_social',
            flags: { marketingRunning: true },
            nowMs: now + 300,
          });
          tracker.recordEvent('marketing_complete', now + 300, state.gameClock.simEpochMs, 'mkt_social');
        }
      }
      // Player clicks Sleep to advance to next morning 08:00 and see Day 1 users/reviews/revenue
      const beforeSleep = state.gameClock.simEpochMs;
      state = advanceDay(state, now + 500).state;
      tracker.recordInstantJumpInterval({
        label: 'sleep_after_p1_marketing',
        simMinutesDelta: Math.round((state.gameClock.simEpochMs - beforeSleep) / 60_000),
        wallClockSec: 1.5,
        flags: { playerInteracting: true },
      });
      tracker.recordEvent('sleep_advance_day', now + 500, state.gameClock.simEpochMs, 'day1_rollover');
    }

    const p1Reg = state.productRegistry.find((p) => p.productId === prod1Id);
    const product1UsersAfterMarketing = p1Reg?.businessMetrics?.activeUsers ?? 0;
    const product1ReviewsCount = p1Reg?.reviews?.length ?? 0;
    const product1AvgRating = p1Reg?.publicUserRating ?? null;
    const product1RevenueAfter1DayUsd = p1Reg?.businessMetrics?.lifetimeRevenue ?? 0;

    // 5. Complete 2 curated Demo Academy lessons (~2.0 real min each while GameClock runs at 1x)
    let academyLessonsCompleted = 0;
    for (const lid of [DEMO_ALLOWED_LESSON_IDS[0]!, DEMO_ALLOWED_LESSON_IDS[9]!]) {
      state = advanceInteractionMinutes({
        state,
        tracker,
        realMinutes: 2.0,
        label: `academy_${lid}`,
        flags: { academyActive: true },
        nowMs: now + 1_200,
      });
      const acadRes = completeAcademyLessonWithResultAction(state, lid, now + 1_500);
      if (!acadRes.error) {
        state = acadRes.state;
        academyLessonsCompleted += 1;
        tracker.recordEvent('academy_lesson_complete', now + 1_500, state.gameClock.simEpochMs, lid);
      }
    }

    // 6. Configure & Launch Product 2 (~1.5 real min)
    state = advanceInteractionMinutes({
      state,
      tracker,
      realMinutes: 1.5,
      label: 'p2_setup',
      nowMs: now + 1_800,
    });
    const launch2 = launchStudioProjectAction(
      state,
      makeProjectSetup(state, spec.product2Category, spec.product2Scope, 'P2'),
      now + 2_000
    );
    if (launch2.error) {
      throw new Error(`${spec.id} P2 launch failed: ${launch2.error}`);
    }
    state = launch2.state;
    const p2Id = state.studioProjects[0]!.id;
    tracker.recordEvent('project_start', now + 2_000, state.gameClock.simEpochMs, p2Id);

    const p2Run = runProjectWithExactTiming({
      initialState: state,
      projectId: p2Id,
      tracker,
      profile,
      labelPrefix: 'p2',
      baseNowMs: now + 4_000,
    });
    state = p2Run.state;
    if (p2Run.metrics.completed) {
      tracker.recordEvent('project_complete', now + 4_000, state.gameClock.simEpochMs, p2Id);
    }

    if (p2Run.metrics.quotaPauses >= 3) {
      bottlenecks.push(
        `Product 2 hit ${p2Run.metrics.quotaPauses} quota pauses (${p2Run.metrics.weeklyPauses} weekly)`
      );
    }

    // 7. Demo Ending & Wishlist review (~0.75 real min)
    state = advanceInteractionMinutes({
      state,
      tracker,
      realMinutes: 0.75,
      label: 'demo_ending_review',
      nowMs: now + 5_000,
    });
    if (state.demoState?.demoCompleted) {
      tracker.recordEvent('demo_complete', now + 5_000, state.gameClock.simEpochMs);
    }

    const totalSubSpend = subscriptionsPurchased.reduce((s, x) => s + x.costUsd, 0);

    return {
      scenarioId: spec.id,
      label: spec.label,
      speedProfile: profile,
      demoCompleted: Boolean(state.demoState?.demoCompleted),
      startingCashUsd,
      endingCashUsd: Math.round(state.money * 100) / 100,
      workShiftsCount,
      workJobsUsed,
      workPayTotalUsd,
      workSimMinutes,
      subscriptionsPurchased,
      totalSubscriptionSpendUsd: totalSubSpend,
      totalTokensUsed: p1Run.metrics.tokensUsed + p2Run.metrics.tokensUsed,
      product1: p1Run.metrics,
      product2: p2Run.metrics,
      product1UsersAfterMarketing,
      product1ReviewsCount,
      product1AvgRating,
      product1RevenueAfter1DayUsd,
      academyLessonsCompleted,
      totalGameClockDays: state.calendar.totalDaysElapsed,
      timing: tracker.getSummary(),
      bottlenecks,
      abortedReason: p1Run.abortedReason ?? p2Run.abortedReason,
    };
  } finally {
    setDemoEditionOverrideForTests(null);
  }
}
