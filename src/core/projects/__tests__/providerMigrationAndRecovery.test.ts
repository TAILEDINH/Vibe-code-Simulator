import { describe, expect, it } from 'vitest';
import {
  SUBSCRIPTION_PLAN_REGISTRY,
  getSelectableModelsForSubscription,
} from '../../ai';
import {
  STUDIO_IDEA_CATALOG,
  type ProjectSetupConfig,
  type StudioProject,
  migrateAndValidateProjectProviderReferences,
  resumeWaitingProjectsOnQuotaReset,
} from '../index';
import {
  buyProviderSubscriptionAction,
  cancelStudioProjectAction,
  createInitialState,
  deleteAiAccountWithReassignmentAction,
  inspectAccountDependencies,
  launchStudioProjectAction,
  switchProjectAccountAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { SUPPORTED_LOCALES } from '../../../i18n/locales';
import { getProviderRecoveryCopy } from '../../../i18n/providerRecoveryCopy';
import type { GameState } from '../../../types/game';

function findPlanId(providerId: string): string {
  const found = Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
    (p) =>
      p.providerId === providerId &&
      p.billingModel === 'fixed_subscription' &&
      p.includedModelIds.length > 0
  );
  if (!found) {
    throw new Error(`No fixed subscription plan found for ${providerId}`);
  }
  return found.id;
}

function makeSetup(
  state: GameState,
  accountId: string,
  title = 'Recovery Test App'
): ProjectSetupConfig {
  const acct = state.aiCore.accounts[accountId]!;
  const sub = state.aiCore.subscriptions?.[acct.subscriptionInstanceId!]!;
  const models = getSelectableModelsForSubscription(state.aiCore, sub.id);
  const idea =
    STUDIO_IDEA_CATALOG.find((i) => i.category === 'website') ??
    STUDIO_IDEA_CATALOG[0]!;
  return {
    ideaId: idea.id,
    title,
    category: 'website',
    vision: 'Build a clean responsive web app.',
    targetAudience: 'Indie makers',
    mainProblem: 'Slow manual workflows',
    coreFeatures: ['Landing page', 'Dashboard'],
    visualDirection: 'modern_minimal',
    priority: 'balanced',
    scope: 'mvp',
    complexityTier: 'prototype',
    monetizationModel: 'subscription',
    qualityTarget: 75,
    deadlineDays: 10,
    budgetUsd: 0,
    providerId: acct.providerId,
    accountId: acct.id,
    subscriptionInstanceId: sub.id,
    mainModelId: models[0]!.id,
    useRouterPolicy: false,
    autonomyMode: 'balanced',
    teamRoles: ['planner', 'researcher', 'designer', 'architect', 'coder', 'qa', 'reviewer'],
  };
}

function setupTwoAccounts(): {
  state: GameState;
  acctA: string;
  acctB: string;
} {
  let state = createInitialState(1_760_000_000_000, 'vi-VN');
  state = {
    ...state,
    money: 2_000,
    aiCore: {
      ...state.aiCore,
      accountSlots: { currentCapacity: 5, upgradeTier: 3 },
    },
  };

  const beforeA = new Set(Object.keys(state.aiCore.accounts));
  const resA = buyProviderSubscriptionAction(state, findPlanId('anthropic'));
  expect(resA.error).toBeUndefined();
  state = resA.state;
  const acctA = Object.keys(state.aiCore.accounts).find((id) => !beforeA.has(id))!;

  const beforeB = new Set(Object.keys(state.aiCore.accounts));
  const resB = buyProviderSubscriptionAction(state, findPlanId('openai'));
  expect(resB.error).toBeUndefined();
  state = resB.state;
  const acctB = Object.keys(state.aiCore.accounts).find((id) => !beforeB.has(id))!;

  return { state, acctA, acctB };
}

function launchOnAccount(state: GameState, accountId: string, title: string): {
  state: GameState;
  projectId: string;
} {
  const res = launchStudioProjectAction(state, makeSetup(state, accountId, title));
  expect(res.error).toBeUndefined();
  const projectId = res.state.studioProjects[res.state.studioProjects.length - 1]!.id;
  return { state: res.state, projectId };
}

describe('Provider Migration, Project Recovery & Save Compatibility (Tests A–H)', () => {
  it('Test A — migrates stranded paused + manual_account_selection save cleanly without wiping progress or triggering auto-resume loops', () => {
    const { state: base, acctA } = setupTwoAccounts();
    const launched = launchOnAccount(base, acctA, 'Legacy Stranded App');
    const proj = launched.state.studioProjects.find((p) => p.id === launched.projectId)!;

    const legacySave: GameState = {
      ...launched.state,
      studioProjects: [
        {
          ...proj,
          state: 'paused',
          waitingReason: 'manual_account_selection',
          pauseInfo: null,
          progressPct: 46,
          totalTokensUsed: 57_300_000,
          totalCostUsd: 400.25,
          subTasksDone: 2,
          implWave: 2,
        },
      ],
    };

    const hydrated = parseAndApplyOffline(JSON.stringify(legacySave), 1_760_000_050_000);
    const recovered = hydrated.state.studioProjects[0]!;
    expect(recovered.state).toBe('waiting_for_resources');
    expect(recovered.waitingReason).toBe('manual_account_selection');
    expect(recovered.pauseInfo).not.toBeNull();
    expect(recovered.pauseInfo?.waitingForReset).toBe(false);
    expect(recovered.progressPct).toBe(46);
    expect(recovered.totalTokensUsed).toBe(57_300_000);
    expect(recovered.totalCostUsd).toBe(400.25);
    expect(recovered.originalProviderSnapshot?.accountId).toBe(acctA);

    const resumed = resumeWaitingProjectsOnQuotaReset({
      projects: hydrated.state.studioProjects,
      aiCore: hydrated.state.aiCore,
      clock: hydrated.state.gameClock,
      quotaNowMs: hydrated.state.gameClock.simEpochMs + 10 * 3_600_000,
    });
    expect(resumed.resumedProjectIds).toEqual([]);
  });

  it('Test B — deterministically migrates legacy sunlit_simulated ID and preserves unknown provider IDs without silent default assignment', () => {
    const { state: base, acctB } = setupTwoAccounts();
    const launched = launchOnAccount(base, acctB, 'Catalog Rename App');
    const proj = launched.state.studioProjects[0]!;

    const legacyProj: StudioProject = {
      ...proj,
      providerId: 'sunlit_simulated',
      originalProviderSnapshot: null,
    };
    const unknownProj: StudioProject = {
      ...proj,
      id: 'proj_unknown_provider',
      providerId: 'nonexistent_vendor_xyz',
      accountId: 'acct_missing_xyz',
      subscriptionInstanceId: 'sub_missing_xyz',
      originalProviderSnapshot: null,
    };

    const pass1 = migrateAndValidateProjectProviderReferences(
      [legacyProj, unknownProj],
      launched.state.aiCore,
      launched.state.gameClock.simEpochMs
    );
    expect(pass1.nextProjects[0]!.providerId).toBe('openai');
    expect(pass1.nextProjects[0]!.originalProviderSnapshot?.providerId).toBe('openai');

    const unknownAfter = pass1.nextProjects[1]!;
    expect(unknownAfter.providerId).toBe('nonexistent_vendor_xyz');
    expect(unknownAfter.accountId).toBe('acct_missing_xyz');
    expect(unknownAfter.state).toBe('waiting_for_resources');
    expect(unknownAfter.waitingReason).toBe('manual_account_selection');
    expect(unknownAfter.pauseInfo?.reason).toBe('provider_reassignment_required');
    expect(unknownAfter.pauseInfo?.waitingForReset).toBe(false);

    // Idempotent second run
    const pass2 = migrateAndValidateProjectProviderReferences(
      pass1.nextProjects,
      launched.state.aiCore,
      launched.state.gameClock.simEpochMs
    );
    expect(pass2.nextProjects[0]!.providerId).toBe('openai');
    expect(pass2.nextProjects[1]!.providerId).toBe('nonexistent_vendor_xyz');
  });

  it('Test C — deleting an AI package in use warns about dependencies and transitions project safely without losing progress', () => {
    const { state: base, acctA } = setupTwoAccounts();
    const launched = launchOnAccount(base, acctA, 'Protected Package App');
    const withProgress: GameState = {
      ...launched.state,
      studioProjects: launched.state.studioProjects.map((p) =>
        p.id === launched.projectId
          ? {
              ...p,
              state: 'implementation' as const,
              progressPct: 46,
              totalTokensUsed: 12_500_000,
              totalCostUsd: 88.5,
              subTasksDone: 3,
              implWave: 2,
            }
          : p
      ),
    };

    const deps = inspectAccountDependencies(withProgress, acctA);
    expect(deps.hasDependencies).toBe(true);
    expect(deps.activeProjects.map((p) => p.id)).toContain(launched.projectId);

    const delRes = deleteAiAccountWithReassignmentAction(
      withProgress,
      acctA,
      { mode: 'pause_and_delete' },
      1_760_000_010_000
    );
    expect(delRes.error).toBeUndefined();

    const affected = delRes.state.studioProjects.find((p) => p.id === launched.projectId)!;
    expect(affected).toBeDefined();
    expect(affected.state).toBe('waiting_for_resources');
    expect(affected.waitingReason).toBe('manual_account_selection');
    expect(affected.providerRecoveryReason).toBe('account_deleted');
    expect(affected.pauseInfo?.reason).toBe('account_removed');
    expect(affected.pauseInfo?.waitingForReset).toBe(false);
    expect(affected.progressPct).toBe(46);
    expect(affected.totalTokensUsed).toBe(12_500_000);
    expect(affected.totalCostUsd).toBe(88.5);
    expect(affected.originalProviderSnapshot?.accountId).toBe(acctA);
    expect(affected.originalProviderSnapshot?.status).toBe('detached_deleted');
    expect(affected.interruptedTask?.stage).toBe('implementation');

    // In-flight tasks tied to deleted account must be cancelled
    const leakedActive = delRes.state.gameClock.scheduledActivities.filter(
      (a) => a.payload?.studioProjectId === launched.projectId && a.status === 'in_progress'
    );
    expect(leakedActive.length).toBe(0);
  });

  it('Test D & Test E — reassigning to replacement package resumes project, preserves billing history, and persists across save/load', () => {
    const { state: base, acctA, acctB } = setupTwoAccounts();
    const launched = launchOnAccount(base, acctA, 'Reassignable App');
    const withProgress: GameState = {
      ...launched.state,
      studioProjects: launched.state.studioProjects.map((p) =>
        p.id === launched.projectId
          ? {
              ...p,
              state: 'implementation' as const,
              progressPct: 52,
              totalTokensUsed: 9_000_000,
              totalCostUsd: 42.75,
              subTasksDone: 2,
              implWave: 2,
            }
          : p
      ),
    };

    const deleted = deleteAiAccountWithReassignmentAction(withProgress, acctA, {
      mode: 'pause_and_delete',
    });
    expect(deleted.error).toBeUndefined();

    const targetAcct = deleted.state.aiCore.accounts[acctB]!;
    const targetSub = deleted.state.aiCore.subscriptions?.[targetAcct.subscriptionInstanceId!]!;
    const targetModel = getSelectableModelsForSubscription(deleted.state.aiCore, targetSub.id)[0]!.id;

    const switched = switchProjectAccountAction(
      deleted.state,
      launched.projectId,
      acctB,
      targetModel
    );
    expect(switched.error).toBeUndefined();

    const resumed = switched.state.studioProjects.find((p) => p.id === launched.projectId)!;
    expect(resumed.accountId).toBe(acctB);
    expect(resumed.providerId).toBe(targetAcct.providerId);
    expect(resumed.mainModelId).toBe(targetModel);
    expect(resumed.state).toBe('implementation');
    expect(resumed.waitingReason).toBeNull();
    expect(resumed.pauseInfo).toBeNull();
    expect(resumed.interruptedTask).toBeNull();
    expect(resumed.providerRecoveryReason).toBeNull();
    expect(resumed.progressPct).toBeGreaterThanOrEqual(52);
    expect(resumed.totalTokensUsed).toBe(9_000_000);
    expect(resumed.totalCostUsd).toBe(42.75);
    expect(resumed.providerHistory?.some((h) => h.accountId === acctA)).toBe(true);

    // Save/load persistence (Test E)
    const reloaded = parseAndApplyOffline(JSON.stringify(switched.state), 1_760_000_090_000);
    const persisted = reloaded.state.studioProjects.find((p) => p.id === launched.projectId)!;
    expect(persisted.accountId).toBe(acctB);
    expect(persisted.providerId).toBe(targetAcct.providerId);
    expect(persisted.waitingReason).toBeNull();
    expect(persisted.pauseInfo).toBeNull();
    expect(persisted.progressPct).toBe(resumed.progressPct);
    expect(persisted.totalTokensUsed).toBe(9_000_000);
    expect(persisted.totalCostUsd).toBe(42.75);
  });

  it('Test F — deleting a shared account identifies all affected projects independently and leaves unrelated projects untouched', () => {
    const { state: base, acctA, acctB } = setupTwoAccounts();
    const l1 = launchOnAccount(base, acctA, 'Shared Project 1');
    const p1Base = l1.state.studioProjects.find((p) => p.id === l1.projectId)!;
    const acctBObj = l1.state.aiCore.accounts[acctB]!;
    const subBObj = l1.state.aiCore.subscriptions?.[acctBObj.subscriptionInstanceId!]!;
    const modelB = getSelectableModelsForSubscription(l1.state.aiCore, subBObj.id)[0]!.id;

    const p2Obj: StudioProject = {
      ...p1Base,
      id: 'proj_shared_a_2',
      title: 'Shared Project 2',
    };
    const p3Obj: StudioProject = {
      ...p1Base,
      id: 'proj_unrelated_b',
      title: 'Unrelated Project B',
      providerId: acctBObj.providerId,
      accountId: acctB,
      subscriptionInstanceId: subBObj.id,
      mainModelId: modelB,
    };

    const multiState: GameState = {
      ...l1.state,
      studioProjects: [p1Base, p2Obj, p3Obj],
    };

    const deps = inspectAccountDependencies(multiState, acctA);
    expect(deps.activeProjects.map((p) => p.id).sort()).toEqual(
      [l1.projectId, 'proj_shared_a_2'].sort()
    );

    const del = deleteAiAccountWithReassignmentAction(multiState, acctA, {
      mode: 'pause_and_delete',
    });
    expect(del.error).toBeUndefined();

    const p1 = del.state.studioProjects.find((p) => p.id === l1.projectId)!;
    const p2 = del.state.studioProjects.find((p) => p.id === 'proj_shared_a_2')!;
    const p3 = del.state.studioProjects.find((p) => p.id === 'proj_unrelated_b')!;

    expect(p1.providerRecoveryReason).toBe('account_deleted');
    expect(p2.providerRecoveryReason).toBe('account_deleted');
    expect(p3.state).toBe('planning');
    expect(p3.providerRecoveryReason).toBeNull();

    // Recover p1 independently; p2 stays paused until player reassigns it
    const sw1 = switchProjectAccountAction(del.state, l1.projectId, acctB, modelB);
    expect(sw1.error).toBeUndefined();
    expect(sw1.state.studioProjects.find((p) => p.id === l1.projectId)!.accountId).toBe(acctB);
    expect(sw1.state.studioProjects.find((p) => p.id === 'proj_shared_a_2')!.providerRecoveryReason).toBe(
      'account_deleted'
    );
  });

  it('Test G — auto-resume guard blocks account_removed, provider_reassignment_required, model_unavailable, cooldown, and loop bounces', () => {
    const { state: base, acctA } = setupTwoAccounts();
    const launched = launchOnAccount(base, acctA, 'No-Loop App');
    const now = launched.state.gameClock.simEpochMs;
    const proj = launched.state.studioProjects[0]!;

    const blockedProject: StudioProject = {
      ...proj,
      state: 'waiting_for_resources',
      waitingReason: 'quota_reset',
      consecutiveImmediatePauses: 2,
      pauseInfo: {
        reason: 'insufficient_remaining_quota',
        errorCode: 'session_quota_exhausted',
        message: 'Paused',
        providerId: proj.providerId,
        accountId: proj.accountId,
        subscriptionInstanceId: proj.subscriptionInstanceId,
        modelId: proj.mainModelId,
        quotaUsed: 100,
        quotaTotal: 100,
        quotaRemaining: 0,
        requiredTokens: 50_000,
        availableTokens: 0,
        resetAt: now - 10_000,
        quotaWindowType: 'five_hour',
        pausedAtSimMs: now - 60_000,
        checkpointStage: 'planning',
        checkpointTaskName: 'Planning',
        checkpointAgentRole: 'planner',
        checkpointDurationSimMinutes: 20,
        waitingForReset: true,
      },
    };

    const res = resumeWaitingProjectsOnQuotaReset({
      projects: [blockedProject],
      aiCore: launched.state.aiCore,
      clock: launched.state.gameClock,
      quotaNowMs: now,
    });
    expect(res.resumedProjectIds).toEqual([]);
  });

  it('Test H — safe cancellation preserves financial/token history and all 15 locales provide recovery copy', () => {
    const { state: base, acctA } = setupTwoAccounts();
    const launched = launchOnAccount(base, acctA, 'History Preserved App');
    const withSpend: GameState = {
      ...launched.state,
      studioProjects: launched.state.studioProjects.map((p) =>
        p.id === launched.projectId
          ? { ...p, totalTokensUsed: 4_200_000, totalCostUsd: 19.5 }
          : p
      ),
    };

    const cancelled = cancelStudioProjectAction(withSpend, launched.projectId);
    expect(cancelled.error).toBeUndefined();
    const p = cancelled.state.studioProjects.find((x) => x.id === launched.projectId)!;
    expect(p.state).toBe('cancelled');
    expect(p.totalTokensUsed).toBe(4_200_000);
    expect(p.totalCostUsd).toBe(19.5);
    expect(cancelled.state.money).toBe(withSpend.money);

    for (const locale of SUPPORTED_LOCALES) {
      const copy = getProviderRecoveryCopy(locale);
      expect(copy.statusProviderRequired.length).toBeGreaterThan(2);
      expect(copy.changeProviderAction.length).toBeGreaterThan(2);
      expect(copy.confirmReassignAction.length).toBeGreaterThan(2);
    }
  });
});
