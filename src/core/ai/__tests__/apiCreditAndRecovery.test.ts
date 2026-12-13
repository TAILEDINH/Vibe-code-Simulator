/**
 * Deterministic Regression Tests for Priority 0:
 * API Prepaid Credit, Monthly Spending Cap, Reservation Reconciliation & Agent Recovery
 *
 * Run via: npx tsx src/core/ai/__tests__/apiCreditAndRecovery.test.ts
 */
import assert from 'node:assert/strict';
import {
  getAccountCanonicalStatus,
  refreshAndReconcileAccountState,
  executeSimulatedAiRequest,
  getEffectiveQuotaClockMs,
} from '../index';
import {
  createInitialState,
  buyProviderSubscriptionAction,
  launchStudioProjectAction,
  topUpApiAccountCreditsAction,
  updateApiBillingSettingsAction,
  refreshAiAccountStatusAction,
  waitProjectForQuotaResetAction,
} from '../../../engine/simulation';
import {
  reconcileAndRecoverPausedProjects,
} from '../../projects/projectOrchestrator';
import type { GameState } from '../../../types/game';

function runTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    throw err;
  }
}

function setupPaygAnthropicState(): { state: GameState; accountId: string; projectId: string } {
  let state = createInitialState('en');
  state = { ...state, money: 5000 };

  const buyRes = buyProviderSubscriptionAction(state, 'anthropic_api_payg');
  assert.equal(buyRes.error, undefined, `Should purchase Anthropic API PAYG account: ${buyRes.error ?? ''}`);
  state = buyRes.state;

  const account = Object.values(state.aiCore.accounts).find(
    (a) => a.providerId === 'anthropic' && !a.removedAt
  );
  assert.ok(account, 'Anthropic PAYG account must exist');

  const launchRes = launchStudioProjectAction(state, {
    title: 'Phát triển Website Doanh nghiệp Nhỏ',
    category: 'website',
    vision: 'Modern SMB business site',
    mainProblem: 'Low conversion',
    coreFeatures: ['Landing Hero', 'Lead Capture', 'Admin CMS'],
    visualDirection: 'Minimal Modern',
    priority: 'balanced',
    scope: 'mvp',
    complexityTier: 'web_app',
    monetizationModel: 'subscription',
    autonomyMode: 'balanced',
    qualityTarget: 80,
    deadlineDays: 5,
    providerId: 'anthropic',
    accountId: account.id,
    subscriptionInstanceId: account.subscriptionInstanceId ?? '',
    budgetUsd: 0,
    mainModelId: 'anthropic/claude-opus-4.5',
    teamRoles: ['planner', 'developer', 'qa'],
  });
  assert.equal(launchRes.error, undefined, `Should launch project: ${launchRes.error ?? ''}`);
  state = launchRes.state;
  const project = state.studioProjects[0];
  assert.ok(project, 'Studio project must exist');

  return { state, accountId: account.id, projectId: project.id };
}

console.log('Running Priority 0: API Credit, Quota & Agent Recovery Tests...');

// ---------------------------------------------------------------------------
// Test 1: Exact Screenshot Reproduction ($100 prepaid + $220/$200 monthly cap + stale 881k/4M)
// ---------------------------------------------------------------------------
runTest('Repro #1: Top-up +$100 while Monthly Cap ($220/$200) is breached replaces stale pauseInfo without false unblock or silent switch, then raising cap resumes on SAME account', () => {
  const { state: baseState, accountId, projectId } = setupPaygAnthropicState();
  const simMs = baseState.gameClock.simEpochMs;
  const nowMs = getEffectiveQuotaClockMs(baseState.aiCore, simMs);
  const proj = baseState.studioProjects[0];
  const acct = baseState.aiCore.accounts[accountId];

  // Simulate exact screenshot stuck state:
  // - 5h & weekly pools reset to 100% (4M/4M, 60M/60M)
  // - prepaidCreditBalanceUsd = 0 initially (just paused on insufficient_prepaid_credits)
  // - spentThisPeriodUsd = 220, monthlyBudgetUsd = 200 (monthly cap ALSO breached!)
  // - project paused with stale quotaRemaining: 881_000 / 4_000_000 and waitingReason: 'manual_account_selection'
  const pausedState: GameState = {
    ...baseState,
    aiCore: {
      ...baseState.aiCore,
      accounts: {
        ...baseState.aiCore.accounts,
        [accountId]: {
          ...acct,
          budget: {
            ...acct.budget,
            prepaidCreditBalanceUsd: 0,
            spentThisPeriodUsd: 220,
            monthlyBudgetUsd: 200,
          },
        },
      },
    },
    studioProjects: [
      {
        ...proj,
        state: 'waiting_for_resources',
        waitingReason: 'manual_account_selection',
        pauseInfo: {
          reason: 'budget_exhausted',
          errorCode: 'insufficient_prepaid_credits',
          providerId: 'anthropic',
          accountId,
          modelId: 'anthropic/claude-opus-4.5',
          quotaUsed: 3_119_000,
          quotaRemaining: 881_000,
          quotaTotal: 4_000_000,
          requiredTokens: 450_000,
          availableTokens: 881_000,
          resetAt: null,
          checkpointTaskId: 'task_impl_wave_1',
          checkpointTaskName: '[Wave 1/4] Build UI layouts',
          checkpointStage: 'implementation',
          checkpointRole: 'developer',
          pausedAtSimMs: simMs - 60_000,
          waitingForReset: false,
          message: 'Paused (insufficient_prepaid_credits): Pay-As-You-Go API credit balance is too low.',
        },
      },
    ],
  };

  // Step 1: Player tops up +$100 API credit
  const topUpRes = topUpApiAccountCreditsAction(pausedState, accountId, 100);
  assert.equal(topUpRes.error, undefined);
  const afterTopUp = topUpRes.state;
  const acctAfterTopUp = afterTopUp.aiCore.accounts[accountId];
  assert.equal(acctAfterTopUp.budget.prepaidCreditBalanceUsd, 100, 'Prepaid credit balance must be $100');

  // Verify canonical status accurately identifies monthly_spending_cap_reached (NOT healthy/Running and NOT out of credits)
  const canonicalAfterTopUp = getAccountCanonicalStatus(afterTopUp.aiCore, accountId, nowMs);
  assert.ok(canonicalAfterTopUp);
  assert.equal(canonicalAfterTopUp.eligible, false, 'Account must remain blocked while monthly cap $220/$200 is breached');
  assert.equal(canonicalAfterTopUp.blockingReason, 'monthly_spending_cap_reached');
  assert.equal(canonicalAfterTopUp.credit.creditStatus, 'verified_available', 'Credit status itself must be verified_available ($100)');
  assert.equal(canonicalAfterTopUp.restrictions.spendingCapReached, true);

  // Verify project stays on the EXACT SAME account & model, and stale pauseInfo (881k/4M + insufficient_prepaid_credits) is refreshed!
  const projAfterTopUp = afterTopUp.studioProjects.find((p) => p.id === projectId)!;
  assert.equal(projAfterTopUp.accountId, accountId, 'Must NOT silently switch account');
  assert.equal(projAfterTopUp.mainModelId, 'anthropic/claude-opus-4.5', 'Must NOT silently switch model');
  assert.equal(projAfterTopUp.state, 'waiting_for_resources', 'Project remains paused until cap is raised');
  assert.equal(projAfterTopUp.pauseInfo?.errorCode, 'budget_limit_exceeded', 'Stale insufficient_prepaid_credits must be replaced by budget_limit_exceeded');
  assert.equal(projAfterTopUp.pauseInfo?.quotaRemaining, 4_000_000, 'Stale 881k quota snapshot must be replaced by live 4M quota');

  // Step 2: Player raises monthly spending cap to $350
  const afterCapRaise = updateApiBillingSettingsAction(afterTopUp, accountId, {
    monthlyBudgetUsd: 350,
  });
  const canonicalAfterCap = getAccountCanonicalStatus(afterCapRaise.aiCore, accountId, nowMs);
  assert.ok(canonicalAfterCap);
  assert.equal(canonicalAfterCap.eligible, true, 'Account must be eligible after raising cap above $220');
  assert.equal(canonicalAfterCap.blockingReason, null);

  // Project MUST automatically resume on the SAME account & model from saved checkpoint!
  const projAfterCap = afterCapRaise.studioProjects.find((p) => p.id === projectId)!;
  assert.equal(projAfterCap.accountId, accountId, 'Resumed project must remain on original account');
  assert.equal(projAfterCap.mainModelId, 'anthropic/claude-opus-4.5', 'Resumed project must remain on original model');
  assert.notEqual(projAfterCap.state, 'waiting_for_resources', 'Project must exit waiting_for_resources immediately');
  assert.equal(projAfterCap.pauseInfo, null, 'pauseInfo must be cleared on resume');
  assert.equal(projAfterCap.waitingReason, null, 'waitingReason must be cleared on resume');
});

// ---------------------------------------------------------------------------
// Test 2: Direct API Credit Top-Up Recovery (Cap healthy, Prepaid was $0)
// ---------------------------------------------------------------------------
runTest('Repro #2: Top-up +$100 when cap is healthy immediately clears pauseInfo and resumes paused project', () => {
  const { state: baseState, accountId, projectId } = setupPaygAnthropicState();
  const simMs = baseState.gameClock.simEpochMs;
  const proj = baseState.studioProjects[0];
  const acct = baseState.aiCore.accounts[accountId];

  const pausedState: GameState = {
    ...baseState,
    aiCore: {
      ...baseState.aiCore,
      accounts: {
        ...baseState.aiCore.accounts,
        [accountId]: {
          ...acct,
          budget: {
            ...acct.budget,
            prepaidCreditBalanceUsd: 0,
            spentThisPeriodUsd: 40,
            monthlyBudgetUsd: 500,
          },
        },
      },
    },
    studioProjects: [
      {
        ...proj,
        state: 'waiting_for_resources',
        waitingReason: 'manual_account_selection',
        pauseInfo: {
          reason: 'budget_exhausted',
          errorCode: 'insufficient_prepaid_credits',
          providerId: 'anthropic',
          accountId,
          modelId: 'anthropic/claude-opus-4.5',
          quotaUsed: 0,
          quotaRemaining: 4_000_000,
          quotaTotal: 4_000_000,
          requiredTokens: 200_000,
          availableTokens: 4_000_000,
          resetAt: null,
          checkpointTaskId: 'task_impl_wave_1',
          checkpointTaskName: '[Wave 1/4] Build UI layouts',
          checkpointStage: 'implementation',
          checkpointRole: 'developer',
          pausedAtSimMs: simMs - 60_000,
          waitingForReset: false,
          message: 'Paused (insufficient_prepaid_credits): Pay-As-You-Go API credit balance is too low.',
        },
      },
    ],
  };

  const topUpRes = topUpApiAccountCreditsAction(pausedState, accountId, 100);
  assert.equal(topUpRes.error, undefined);
  const resumedProj = topUpRes.state.studioProjects.find((p) => p.id === projectId)!;
  assert.notEqual(resumedProj.state, 'waiting_for_resources', 'Project must auto-resume after topping up prepaid credits');
  assert.equal(resumedProj.pauseInfo, null);
  assert.equal(resumedProj.accountId, accountId);
});

// ---------------------------------------------------------------------------
// Test 3: Orphaned Reservation Cleanup & Explicit Refresh Action
// ---------------------------------------------------------------------------
runTest('Repro #3: Refresh status cleans orphaned activeReservations and unblocks stuck account & project', () => {
  const { state: baseState, accountId, projectId } = setupPaygAnthropicState();
  const simMs = baseState.gameClock.simEpochMs;
  const nowMs = getEffectiveQuotaClockMs(baseState.aiCore, simMs);
  const proj = baseState.studioProjects[0];
  const acct = baseState.aiCore.accounts[accountId];

  // Inject an orphaned reservation locking $99 of a $100 prepaid balance and maxing concurrency
  const stuckState: GameState = {
    ...baseState,
    aiCore: {
      ...baseState.aiCore,
      accounts: {
        ...baseState.aiCore.accounts,
        [accountId]: {
          ...acct,
          activeConcurrency: acct.maxConcurrency,
          budget: {
            ...acct.budget,
            prepaidCreditBalanceUsd: 100,
            spentThisPeriodUsd: 20,
            monthlyBudgetUsd: 500,
          },
        },
      },
      activeStreams: {}, // No live stream backing the reservation!
      activeReservations: {
        orphan_res_1: {
          reservationId: 'orphan_res_1',
          requestId: 'orphan_req_1',
          createdAt: nowMs - 3 * 3_600_000,
          accountId,
          sessionPoolId: acct.sessionPoolId,
          weeklyPoolId: acct.weeklyPoolId,
          modelId: 'anthropic/claude-opus-4.5',
          reservedSessionTokens: 3_900_000,
          reservedWeeklyTokens: 3_900_000,
          estimatedCostUsd: 99.5,
          status: 'reserved',
        },
      },
    },
    studioProjects: [
      {
        ...proj,
        state: 'waiting_for_resources',
        waitingReason: 'manual_account_selection',
        pauseInfo: {
          reason: 'budget_exhausted',
          errorCode: 'insufficient_prepaid_credits',
          providerId: 'anthropic',
          accountId,
          modelId: 'anthropic/claude-opus-4.5',
          quotaUsed: 0,
          quotaRemaining: 100_000,
          quotaTotal: 4_000_000,
          requiredTokens: 200_000,
          availableTokens: 100_000,
          resetAt: null,
          checkpointTaskId: 'task_impl_wave_1',
          checkpointTaskName: '[Wave 1/4] Build UI layouts',
          checkpointStage: 'implementation',
          checkpointRole: 'developer',
          pausedAtSimMs: simMs - 60_000,
          waitingForReset: false,
          message: 'Paused due to stuck reservation.',
        },
      },
    ],
  };

  // Before refresh, canonical status sees the locked reservation
  const before = getAccountCanonicalStatus(stuckState.aiCore, accountId, nowMs, 200_000, 1.0);
  assert.ok(before);
  assert.equal(before.eligible, false, 'Orphaned reservation should block preflight before refresh');
  assert.equal(before.reservations.activeReservationCount, 1);
  assert.equal(before.reservations.orphanedReservationCount, 1);

  // Trigger explicit Refresh Status action
  const refreshRes = refreshAiAccountStatusAction(stuckState, accountId);
  assert.equal(refreshRes.error, undefined);
  assert.equal(Object.keys(refreshRes.state.aiCore.activeReservations).length, 0, 'Orphaned reservation must be released');
  assert.equal(refreshRes.state.aiCore.accounts[accountId].activeConcurrency, 0, 'Drifted activeConcurrency must be reset to 0');

  const after = getAccountCanonicalStatus(refreshRes.state.aiCore, accountId, nowMs, 200_000, 1.0);
  assert.ok(after?.eligible, 'Account must be eligible after orphaned reservation cleanup');

  const resumedProj = refreshRes.state.studioProjects.find((p) => p.id === projectId)!;
  assert.notEqual(resumedProj.state, 'waiting_for_resources', 'Project must resume after refresh');
});

// ---------------------------------------------------------------------------
// Test 4: Wait-for-Quota-Reset updates waitingReason properly & Preflight respects reservedCostUsd
// ---------------------------------------------------------------------------
runTest('Repro #4: waitProjectForQuotaResetAction sets waitingReason="quota_reset" and preflight accounts for active reservedCostUsd', () => {
  const { state: baseState, accountId, projectId } = setupPaygAnthropicState();
  const simMs = baseState.gameClock.simEpochMs;
  const nowMs = getEffectiveQuotaClockMs(baseState.aiCore, simMs);
  const proj = baseState.studioProjects[0];
  const acct = baseState.aiCore.accounts[accountId];

  const pausedState: GameState = {
    ...baseState,
    studioProjects: [
      {
        ...proj,
        state: 'waiting_for_resources',
        waitingReason: 'manual_account_selection',
        pauseInfo: {
          reason: 'quota_exhausted',
          errorCode: 'session_quota_exhausted',
          providerId: 'anthropic',
          accountId,
          modelId: 'anthropic/claude-opus-4.5',
          quotaUsed: 4_000_000,
          quotaRemaining: 0,
          quotaTotal: 4_000_000,
          requiredTokens: 200_000,
          availableTokens: 0,
          resetAt: nowMs + 3_600_000,
          checkpointTaskId: 'task_impl_wave_1',
          checkpointTaskName: '[Wave 1/4] Build UI layouts',
          checkpointStage: 'implementation',
          checkpointRole: 'developer',
          pausedAtSimMs: simMs - 60_000,
          waitingForReset: false,
          message: 'Session quota exhausted.',
        },
      },
    ],
  };

  const waitRes = waitProjectForQuotaResetAction(pausedState, projectId);
  assert.equal(waitRes.error, undefined);
  assert.equal(waitRes.state.studioProjects[0].waitingReason, 'quota_reset', 'waitingReason must update to quota_reset');
  assert.equal(waitRes.state.studioProjects[0].pauseInfo?.waitingForReset, true);

  // Verify preflight blocks when reservedCostUsd + request cost would exceed monthly cap
  const cappedCore = {
    ...baseState.aiCore,
    accounts: {
      ...baseState.aiCore.accounts,
      [accountId]: {
        ...acct,
        budget: {
          ...acct.budget,
          prepaidCreditBalanceUsd: 100,
          spentThisPeriodUsd: 190,
          monthlyBudgetUsd: 200,
        },
      },
    },
    activeReservations: {
      live_res: {
        reservationId: 'live_res',
        requestId: 'live_req',
        createdAt: nowMs,
        accountId,
        sessionPoolId: acct.sessionPoolId,
        weeklyPoolId: acct.weeklyPoolId,
        modelId: 'anthropic/claude-opus-4.5',
        reservedSessionTokens: 50_000,
        reservedWeeklyTokens: 50_000,
        estimatedCostUsd: 9.8,
        status: 'reserved',
      },
    },
  };
  const preflight = executeSimulatedAiRequest(cappedCore, {
    requestId: 'req_test_cap',
    accountId,
    modelId: 'anthropic/claude-opus-4.5',
    requestType: 'coding',
    payload: {
      systemPrompt: 'Build SMB website',
      userPrompt: 'Implement UI layouts',
    },
    desiredOutputTokens: 20_000,
  }, nowMs);
  assert.equal(preflight.accepted, false, 'Preflight must reject when spent + reservedCost + new cost exceeds monthly cap');
  assert.equal(preflight.rejectionReason, 'budget_limit_exceeded');
});

// ---------------------------------------------------------------------------
// Test 5: Reconcile on Hydration (autoResumeEligible: false) updates stale pauseInfo without mutating account
// ---------------------------------------------------------------------------
runTest('Repro #5: Save hydration reconciliation updates stale blocker diagnostics without silent switching', () => {
  const { state: baseState, accountId } = setupPaygAnthropicState();
  const simMs = baseState.gameClock.simEpochMs;
  const proj = baseState.studioProjects[0];
  const acct = baseState.aiCore.accounts[accountId];

  const staleSave: GameState = {
    ...baseState,
    aiCore: {
      ...baseState.aiCore,
      accounts: {
        ...baseState.aiCore.accounts,
        [accountId]: {
          ...acct,
          budget: {
            ...acct.budget,
            prepaidCreditBalanceUsd: 100,
            spentThisPeriodUsd: 220,
            monthlyBudgetUsd: 200,
          },
        },
      },
    },
    studioProjects: [
      {
        ...proj,
        state: 'waiting_for_resources',
        waitingReason: 'manual_account_selection',
        pauseInfo: {
          reason: 'budget_exhausted',
          errorCode: 'insufficient_prepaid_credits',
          providerId: 'anthropic',
          accountId,
          modelId: 'anthropic/claude-opus-4.5',
          quotaUsed: 3_119_000,
          quotaRemaining: 881_000,
          quotaTotal: 4_000_000,
          requiredTokens: 450_000,
          availableTokens: 881_000,
          resetAt: null,
          checkpointTaskId: 'task_impl_wave_1',
          checkpointTaskName: '[Wave 1/4] Build UI layouts',
          checkpointStage: 'implementation',
          checkpointRole: 'developer',
          pausedAtSimMs: simMs - 60_000,
          waitingForReset: false,
          message: 'Stale error',
        },
      },
    ],
  };

  const nowMs = getEffectiveQuotaClockMs(staleSave.aiCore, simMs);
  const reconciled = reconcileAndRecoverPausedProjects({
    projects: staleSave.studioProjects,
    aiCore: staleSave.aiCore,
    clock: staleSave.gameClock,
    quotaNowMs: nowMs,
    targetAccountId: accountId,
    autoResumeEligible: false,
  });
  assert.equal(reconciled.updatedProjectIds.length, 1);
  assert.equal(reconciled.nextProjects[0].accountId, accountId);
  assert.equal(reconciled.nextProjects[0].pauseInfo?.errorCode, 'budget_limit_exceeded');
  assert.equal(reconciled.nextProjects[0].pauseInfo?.quotaRemaining, 4_000_000);

  // Also ensure refreshAndReconcileAccountState stamps lastVerifiedAtSimMs
  const directReconcile = refreshAndReconcileAccountState(reconciled.nextAiCore, accountId, nowMs);
  assert.equal(directReconcile.core.accounts[accountId].lastVerifiedAtSimMs, nowMs);
});

console.log('All Priority 0 API Credit & Recovery tests passed!');
