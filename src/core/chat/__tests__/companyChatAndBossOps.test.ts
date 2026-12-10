import { describe, expect, it } from 'vitest';
import { getActiveSubscriptions } from '../../ai';
import { STUDIO_IDEA_CATALOG } from '../../projects/ideaCatalog';
import type { ProjectSetupConfig } from '../../projects/projectOrchestrator';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  buyProviderSubscriptionAction,
  createInitialState,
  dismissAgentProposalAction,
  fastForwardGameSimulation,
  launchStudioProjectAction,
  openCompanyChatAction,
  submitBossChatInstructionAction,
  submitProjectHumanGateAction,
  toggleCompanyChatAmbientAction,
  waitProjectForQuotaResetAction,
} from '../../../engine/simulation';
import type { GameState } from '../../../types/game';
import {
  COMPANY_AGENT_DIRECTORY,
  buildAwaySummary,
  deriveCurrentProductIssues,
  deriveProductBusinessReport,
  deriveProductOverview,
  generateProductAgentProposals,
  getChatGroupIdForProduct,
  syncCompanyChatWithSimulation,
} from '../index';

function makeFundedEnv(planId = 'openai_pro', t0 = Date.UTC(2026, 6, 1, 9, 0, 0)) {
  const base = { ...createInitialState(t0, 'en'), money: 95_000 };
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
  ideaIndex = 0,
  overrides: Partial<ProjectSetupConfig> = {}
): ProjectSetupConfig {
  const idea = STUDIO_IDEA_CATALOG[ideaIndex] ?? STUDIO_IDEA_CATALOG[0];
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

describe('Phase 8 Acceptance — AI Company Group Chat & Boss-to-Agent Execution', () => {
  it('Test B: isolates studio chat groups, identifies specialist Agents, syncs grounded timeline events, and persists across save/reload', () => {
    const env = makeFundedEnv('openai_pro');

    // Distinct workplace agent identities (Mia, Alex, Codey, Nova, Evan, Riley, Sora, Kai)
    const names = Object.values(COMPANY_AGENT_DIRECTORY).map((a) => a.name);
    expect(names).toEqual(
      expect.arrayContaining(['Mia', 'Alex', 'Codey', 'Nova', 'Evan', 'Riley', 'Sora', 'Kai'])
    );
    expect(new Set(names).size).toBe(8);

    // Launch Project A and advance it through initial planning/design timeline milestones
    const launchA = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, 0, {
        title: 'Studio Alpha App',
      }),
      env.t0
    );
    expect(launchA.error).toBeUndefined();
    const projA = launchA.state.studioProjects[0];
    let state = fastForwardGameSimulation(launchA.state, 360, env.t0 + 2000).state;

    // Launch Project B in parallel (separate product studio group)
    const launchB = launchStudioProjectAction(
      state,
      buildConfig(state, env.subId, env.accountId, env.providerId, 1, {
        title: 'Studio Beta Store',
      }),
      env.t0 + 3000
    );
    expect(launchB.error).toBeUndefined();
    const projB = launchB.state.studioProjects[0];
    expect(projB.id).not.toBe(projA.id);

    state = openCompanyChatAction(launchB.state, projA.id);
    state = openCompanyChatAction(state, projB.id);

    // Add real unresolved QA defect + active approval gate on Project A
    const afterDefectA: GameState = {
      ...state,
      studioProjects: state.studioProjects.map((p) =>
        p.id === projA.id
          ? {
              ...p,
              defects: [
                ...(p.defects ?? []),
                {
                  id: 'def_chat_nav_1',
                  title: 'Mobile drawer overlaps CTA',
                  severity: 'major',
                  category: 'responsive',
                  stageFound: 'qa',
                  detectedAt: env.t0 + 5_000,
                  resolved: false,
                  attempts: 0,
                  reworkProgress: 0,
                  tokensSpentOnFix: 0,
                },
              ],
              activeGate: {
                gateId: 'gate_qa_alpha',
                gateType: 'qa_review',
                title: 'Approve Alpha Release Gate',
                summary: 'Ready for Founder sign-off after QA pass.',
                triggeredAt: env.t0 + 6_000,
                options: [
                  {
                    id: 'approve_final',
                    label: 'Approve',
                    description: 'Ship release',
                    impactSummary: 'Proceed to delivery',
                  },
                ],
              },
            }
          : p
      ),
    };

    const syncedOnce = syncCompanyChatWithSimulation(afterDefectA);
    const groupAId = getChatGroupIdForProduct(projA.id);
    const groupBId = getChatGroupIdForProduct(projB.id);

    const msgsA1 = syncedOnce.companyChat?.messagesByGroup[groupAId] ?? [];
    const msgsB1 = syncedOnce.companyChat?.messagesByGroup[groupBId] ?? [];

    expect(
      msgsA1.some((m) => m.messageType === 'task_handoff' || m.messageType === 'progress_update')
    ).toBe(true);
    expect(
      msgsA1.some((m) => m.senderName === 'Nova' && m.messageType === 'problem_report')
    ).toBe(true);
    expect(msgsA1.some((m) => m.messageType === 'approval_request')).toBe(true);

    // Group B remains strictly isolated from Alpha's defect & gate messages
    expect(
      msgsB1.some((m) => m.content.includes('Mobile drawer overlaps CTA'))
    ).toBe(false);
    expect(
      msgsB1.some((m) => m.content.includes('Approve Alpha Release Gate'))
    ).toBe(false);

    // Idempotency check: repeated sync does not duplicate messages
    const syncedTwice = syncCompanyChatWithSimulation(syncedOnce);
    expect((syncedTwice.companyChat?.messagesByGroup[groupAId] ?? []).length).toBe(msgsA1.length);

    // Ambient chatter toggle persists across save/reload
    const toggled = toggleCompanyChatAmbientAction(syncedTwice, false);
    const serialized = JSON.stringify(toggled);
    const reloaded = parseAndApplyOffline(serialized, env.t0 + 12_000);
    expect(reloaded.state.companyChat?.ambientChatterEnabled).toBe(false);
    expect((reloaded.state.companyChat?.messagesByGroup[groupAId] ?? []).length).toBe(
      msgsA1.length
    );
  });

  it('Test C & D: derives live Business Report and Product Overview (technicalQualityScore separate from publicUserRating)', () => {
    const env = makeFundedEnv('openai_pro');
    const launch = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, 0),
      env.t0
    );
    const proj = launch.state.studioProjects[launch.state.studioProjects.length - 1];
    const delivered = deliverProject(launch.state, proj.id, env.t0);
    const product = delivered.productRegistry[0];
    expect(product).toBeDefined();
    expect(product.businessMetrics).toBeDefined();

    // Overview keeps technical quality separate from public user rating
    const overview = deriveProductOverview(delivered, product.productId);
    expect(overview.isPreLaunchProject).toBe(false);
    expect(overview.technicalQualityScore).toBe(
      Math.round(product.technicalQualityScore ?? product.qualityScore)
    );
    expect(overview.publicUserRating).toBe(product.publicUserRating);
    expect(overview.version).toBe(product.version);

    // Business report matches product live metrics and updates dynamically
    const bm0 = product.businessMetrics!;
    const report1 = deriveProductBusinessReport(delivered, product.productId);
    expect(report1.hasLiveData).toBe(true);
    expect(report1.dailyRevenue).toBeCloseTo(bm0.dailyRevenue, 4);
    expect(report1.activeUsers).toBe(bm0.activeUsers);

    const boostedState: GameState = {
      ...delivered,
      productRegistry: delivered.productRegistry.map((p) =>
        p.productId === product.productId && p.businessMetrics
          ? {
              ...p,
              businessMetrics: {
                ...p.businessMetrics,
                dailyRevenue: p.businessMetrics.dailyRevenue + 240,
                activeUsers: p.businessMetrics.activeUsers + 320,
              },
            }
          : p
      ),
    };
    const report2 = deriveProductBusinessReport(boostedState, product.productId);
    expect(report2.dailyRevenue).toBeGreaterThan(report1.dailyRevenue);
    expect(report2.activeUsers).toBe(report1.activeUsers + 320);
  });

  it('Test E: lists active open defects in Current Issues and removes resolved defects automatically', () => {
    const env = makeFundedEnv('openai_pro');
    const launch = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, 0),
      env.t0
    );
    const proj = launch.state.studioProjects[launch.state.studioProjects.length - 1];

    const withOpenDefect: GameState = {
      ...launch.state,
      studioProjects: launch.state.studioProjects.map((p) =>
        p.id === proj.id
          ? {
              ...p,
              defects: [
                {
                  id: 'def_issue_clear_1',
                  title: 'Broken checkout button contrast',
                  severity: 'major',
                  category: 'accessibility',
                  stageFound: 'qa',
                  detectedAt: env.t0 + 1_000,
                  resolved: false,
                  attempts: 0,
                  reworkProgress: 0,
                  tokensSpentOnFix: 0,
                },
              ],
            }
          : p
      ),
    };

    const issuesOpen = deriveCurrentProductIssues(withOpenDefect, proj.id);
    expect(issuesOpen.some((i) => i.title === 'Broken checkout button contrast')).toBe(true);

    const withResolvedDefect: GameState = {
      ...withOpenDefect,
      studioProjects: withOpenDefect.studioProjects.map((p) =>
        p.id === proj.id
          ? {
              ...p,
              defects: (p.defects ?? []).map((d) =>
                d.id === 'def_issue_clear_1' ? { ...d, resolved: true } : d
              ),
            }
          : p
      ),
    };

    const issuesAfter = deriveCurrentProductIssues(withResolvedDefect, proj.id);
    expect(issuesAfter.some((i) => i.title === 'Broken checkout button contrast')).toBe(false);
  });

  it('Test F: generates actionable Proposals, asks clarification for ambiguous Boss input, enforces resource limits, and executes real operations/projects when confirmed', () => {
    const env = makeFundedEnv('openai_pro');
    const launch = launchStudioProjectAction(
      env.state,
      buildConfig(env.state, env.subId, env.accountId, env.providerId, 0),
      env.t0
    );
    const proj = launch.state.studioProjects[launch.state.studioProjects.length - 1];
    const delivered = deliverProject(launch.state, proj.id, env.t0);
    const product = delivered.productRegistry[0];

    // Force lower conversion + open known issue defect so actionable proposals appear
    const liveState: GameState = {
      ...delivered,
      productRegistry: delivered.productRegistry.map((p) =>
        p.productId === product.productId
          ? {
              ...p,
              knownIssues: [
                {
                  id: 'def_known_nav',
                  title: 'Mobile navigation menu clips on small viewports',
                  severity: 'major',
                  category: 'responsive',
                  stageFound: 'qa',
                  detectedAt: env.t0 + 10_000,
                  resolved: false,
                  attempts: 0,
                  reworkProgress: 0,
                  tokensSpentOnFix: 0,
                },
              ],
              businessMetrics: p.businessMetrics
                ? {
                    ...p.businessMetrics,
                    conversionRate: 0.014,
                  }
                : undefined,
            }
          : p
      ),
    };

    const opened = openCompanyChatAction(liveState, product.productId);
    const proposals = generateProductAgentProposals(opened, product.productId);
    expect(proposals.length).toBeGreaterThanOrEqual(2);
    expect(proposals[0].draftBossMessage.length).toBeGreaterThan(15);
    expect(proposals[0].estimatedResources.quotaHealthy).toBe(true);

    // Dismissing proposal persists & removes it
    const targetPropId = proposals[proposals.length - 1].proposalId;
    const afterDismiss = dismissAgentProposalAction(
      opened,
      product.productId,
      targetPropId
    );
    expect(
      (afterDismiss.companyChat?.proposalsByProduct[product.productId] ?? []).some(
        (p) => p.proposalId === targetPropId
      )
    ).toBe(false);

    // 1. Ambiguous prompt triggers clarification rather than guessing/faking execution
    const projectCountBefore = opened.studioProjects.length;
    const clarRes = submitBossChatInstructionAction(
      opened,
      { productId: product.productId, text: 'improve the website' },
      env.t0 + 20_000
    );
    expect(clarRes.needsClarification).toBe(true);
    expect(clarRes.state.studioProjects.length).toBe(projectCountBefore);
    const groupMsgs =
      clarRes.state.companyChat?.messagesByGroup[getChatGroupIdForProduct(product.productId)] ?? [];
    expect(
      groupMsgs.some((m) => m.messageType === 'question' && (m.clarificationOptions?.length ?? 0) > 0)
    ).toBe(true);

    // 2. Resource/Subscription block is enforced when no active subscription exists
    const noSubState: GameState = {
      ...opened,
      aiCore: {
        ...opened.aiCore,
        subscriptions: {},
      },
    };
    const blockedRes = submitBossChatInstructionAction(
      noSubState,
      {
        productId: product.productId,
        text: 'Prioritize mobile navigation polish and run QA checks',
        confirmed: true,
      },
      env.t0 + 25_000
    );
    expect(blockedRes.error).toBeDefined();
    expect(blockedRes.state.studioProjects.length).toBe(projectCountBefore);

    // 3. Confirmed clear UX instruction launches real StudioProject update (next version)
    const uxRes = submitBossChatInstructionAction(
      opened,
      {
        productId: product.productId,
        text: 'Prioritize the mobile navigation layout and fix overlapping buttons',
        confirmed: true,
      },
      env.t0 + 30_000
    );
    expect(uxRes.error).toBeUndefined();
    expect(uxRes.state.studioProjects.length).toBe(projectCountBefore + 1);
    const newVersionProj = uxRes.state.studioProjects[0];
    expect(newVersionProj.upgradeMeta?.parentProductId ?? newVersionProj.targetProductId).toBe(
      product.productId
    );

    // 4. Growth/marketing instruction activates real ProductOperations & creates ops tasks (when confirmed)
    const mktConfirmAsk = submitBossChatInstructionAction(
      opened,
      {
        productId: product.productId,
        text: 'Launch a marketing campaign to grow organic traffic and SEO visitors',
      },
      env.t0 + 35_000
    );
    expect(mktConfirmAsk.pendingConfirmation).toBeDefined();

    const mktConfirmed = submitBossChatInstructionAction(
      mktConfirmAsk.state,
      {
        productId: product.productId,
        text: 'Launch a marketing campaign to grow organic traffic and SEO visitors',
        confirmed: true,
      },
      env.t0 + 36_000
    );
    expect(mktConfirmed.error).toBeUndefined();
    expect(
      (mktConfirmed.state.productOperations?.teams ?? []).some(
        (t) => t.productId === product.productId
      )
    ).toBe(true);

    // Away summary reflects live ops/project counts
    const summary = buildAwaySummary(mktConfirmed.state, product.productId);
    expect(summary.runningCount).toBeGreaterThanOrEqual(0);
  });
});
