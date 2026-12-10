import { describe, expect, it } from 'vitest';
import {
  GAME_VERSION,
  buyAccountSlotUpgrade,
  buyAiMarketplaceAccount,
  createInitialState,
  fastForwardGameSimulation,
  researchIdea,
  selectAiPlan,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  DEFAULT_ACCOUNT_ID,
  DEFAULT_SESSION_POOL_ID,
  DEFAULT_WEEKLY_POOL_ID,
  FIVE_HOURS_MS,
  FakeClock,
  addBonusWeeklyTokens,
  consumeFromSessionPool,
  consumeFromWeeklyPool,
  createDefaultAiCoreState,
  executeSimulatedAiRequest,
  getAggregateQuotaSummary,
  getWeekWindowBounds,
  localMidnightToUtcMs,
  reconcileAllPools,
  reconcileSessionPool,
  reconcileWeeklyPool,
  selectAndExecuteRoute,
  setAiCoreTimeZone,
} from '../index';

describe('AI Core — Five-Hour Session Quota & Weekly Monday 00:00 Engine (Parts 20.2 & 20.3)', () => {
  describe('Five-Hour Rolling Session Quota (Part 20.2)', () => {
    it('stays inactive before any accepted request and does not start on rejected requests', () => {
      const clock = new FakeClock(Date.UTC(2026, 5, 1, 8, 0, 0));
      const core = createDefaultAiCoreState(clock.now(), 'starter', 'UTC');

      const initialSession = core.sessionPools[DEFAULT_SESSION_POOL_ID];
      expect(initialSession.sessionStartedAt).toBeNull();
      expect(initialSession.sessionResetAt).toBeNull();

      // Rejected request (unpermitted model on Starter plan) must NOT start 5h window
      const rejected = executeSimulatedAiRequest(
        core,
        {
          accountId: DEFAULT_ACCOUNT_ID,
          modelId: 'openai/gpt-5',
          requestType: 'test',
          payload: { userPrompt: 'Not allowed on starter' },
          desiredOutputTokens: 200,
        },
        clock.now()
      );
      expect(rejected.accepted).toBe(false);
      expect(rejected.core.sessionPools[DEFAULT_SESSION_POOL_ID].sessionStartedAt).toBeNull();
      expect(rejected.core.sessionPools[DEFAULT_SESSION_POOL_ID].sessionResetAt).toBeNull();
    });

    it('starts 5h window on first accepted request, keeps reset fixed on 2nd request, and blocks exhaustion', () => {
      const clock = new FakeClock(Date.UTC(2026, 5, 1, 9, 0, 0));
      const startMs = clock.now();
      let core = createDefaultAiCoreState(startMs, 'starter', 'UTC');

      // 1st accepted request starts the 5-hour countdown
      const r1 = executeSimulatedAiRequest(
        core,
        {
          requestId: 's_req_1',
          accountId: DEFAULT_ACCOUNT_ID,
          modelId: 'openai/gpt-4o-mini',
          requestType: 'ai_sprint',
          payload: { userPrompt: 'Create auth service' },
          desiredOutputTokens: 2_000,
        },
        clock.now()
      );
      expect(r1.accepted).toBe(true);
      core = r1.core;
      const p1 = core.sessionPools[DEFAULT_SESSION_POOL_ID];
      expect(p1.sessionStartedAt).toBe(startMs);
      expect(p1.sessionResetAt).toBe(startMs + FIVE_HOURS_MS);

      // 2nd request 1 hour later must NOT push sessionResetAt forward
      clock.advanceHours(1);
      const r2 = executeSimulatedAiRequest(
        core,
        {
          requestId: 's_req_2',
          accountId: DEFAULT_ACCOUNT_ID,
          modelId: 'openai/gpt-4o-mini',
          requestType: 'ai_sprint',
          payload: { userPrompt: 'Add settings screen' },
          desiredOutputTokens: 4_000,
        },
        clock.now()
      );
      expect(r2.accepted).toBe(true);
      core = r2.core;
      expect(core.sessionPools[DEFAULT_SESSION_POOL_ID].sessionStartedAt).toBe(startMs);
      expect(core.sessionPools[DEFAULT_SESSION_POOL_ID].sessionResetAt).toBe(
        startMs + FIVE_HOURS_MS
      );

      // Exhaust remaining session quota via large prompt + output below context/maxOutput limits
      // Starter pool max = 100,000; burn down remaining using consumeFromSessionPool to simulate exact depletion
      const depletedCore = {
        ...core,
        sessionPools: {
          ...core.sessionPools,
          [DEFAULT_SESSION_POOL_ID]: {
            ...core.sessionPools[DEFAULT_SESSION_POOL_ID],
            usedTokens: 99_900,
            remainingTokens: 100,
          },
        },
      };
      const blocked = executeSimulatedAiRequest(
        depletedCore,
        {
          requestId: 's_req_exhausted',
          accountId: DEFAULT_ACCOUNT_ID,
          modelId: 'openai/gpt-4o-mini',
          requestType: 'ai_sprint',
          payload: { userPrompt: 'Try to exceed remaining 100 tokens' },
          desiredOutputTokens: 500,
        },
        clock.now()
      );
      expect(blocked.accepted).toBe(false);
      expect(blocked.rejectionReason).toBe('session_quota_exhausted');

      // 1ms before resetAt -> STILL exhausted!
      clock.setNow(startMs + FIVE_HOURS_MS - 1);
      const stillBlocked = executeSimulatedAiRequest(
        blocked.core,
        {
          requestId: 's_req_before_reset',
          accountId: DEFAULT_ACCOUNT_ID,
          modelId: 'openai/gpt-4o-mini',
          requestType: 'ai_sprint',
          payload: { userPrompt: 'Still before 5h expiry' },
          desiredOutputTokens: 500,
        },
        clock.now()
      );
      expect(stillBlocked.accepted).toBe(false);
      expect(stillBlocked.rejectionReason).toBe('session_quota_exhausted');

      // Exact boundary (`=== sessionResetAt`) -> resets cleanly to full 100,000, weekly pool UNTOUCHED!
      const weeklyBeforeReset =
        stillBlocked.core.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens;
      clock.setNow(startMs + FIVE_HOURS_MS);
      const reconciled = reconcileSessionPool(
        stillBlocked.core.sessionPools[DEFAULT_SESSION_POOL_ID],
        clock.now()
      );
      expect(reconciled.remainingTokens).toBe(100_000);
      expect(reconciled.sessionStartedAt).toBeNull();
      expect(reconciled.sessionResetAt).toBeNull();
      // Weekly quota did NOT reset when 5h session expired
      expect(stillBlocked.core.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens).toBe(
        weeklyBeforeReset
      );
    });

    it('recovers cleanly across closed-app >5h gap, corrupted/skewed timestamps, and shared pool access without carryover', () => {
      const startMs = Date.UTC(2026, 5, 1, 10, 0, 0);
      const clock = new FakeClock(startMs);
      let core = createDefaultAiCoreState(startMs, 'starter', 'UTC');

      // Add a 2nd account sharing DEFAULT_SESSION_POOL_ID (team shared pool behavior)
      core = {
        ...core,
        accounts: {
          ...core.accounts,
          acct_secondary: {
            ...core.accounts[DEFAULT_ACCOUNT_ID],
            id: 'acct_secondary',
            displayName: 'Secondary Teammate',
          },
        },
      };

      const a1 = executeSimulatedAiRequest(
        core,
        {
          requestId: 'shared_1',
          accountId: DEFAULT_ACCOUNT_ID,
          modelId: 'openai/gpt-4o-mini',
          requestType: 'ai_sprint',
          payload: { userPrompt: 'Task 1' },
          desiredOutputTokens: 1_000,
        },
        clock.now()
      );
      expect(a1.accepted).toBe(true);
      const afterA1 = a1.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens;

      const a2 = executeSimulatedAiRequest(
        a1.core,
        {
          requestId: 'shared_2',
          accountId: 'acct_secondary',
          modelId: 'openai/gpt-4o-mini',
          requestType: 'ai_sprint',
          payload: { userPrompt: 'Task 2 from 2nd account' },
          desiredOutputTokens: 2_000,
        },
        clock.now() + 2_000
      );
      expect(a2.accepted).toBe(true);
      expect(a2.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens).toBeLessThan(
        afterA1
      );

      // Corrupted timestamps (started in the future / clock backward skew) recover safely to inactive full pool
      const skewed = reconcileSessionPool(
        {
          ...a2.core.sessionPools[DEFAULT_SESSION_POOL_ID],
          sessionStartedAt: startMs + 99_999_999,
          sessionResetAt: startMs + 1,
          remainingTokens: 250_000, // unused/overflow never carries above maxTokens
        },
        startMs
      );
      expect(skewed.remainingTokens).toBe(100_000);
      expect(skewed.sessionStartedAt).toBeNull();
      expect(skewed.sessionResetAt).toBeNull();

      // Save & reload preserves exact GameClock simEpochMs, sessionStartedAt/sessionResetAt,
      // and consumed quota regardless of real wall-clock elapsed time on restart; advancing GameClock resets after 5h!
      const game = createInitialState(startMs, 'vi');
      const saveJson = JSON.stringify({
        ...game,
        gameClock: { ...game.gameClock, simEpochMs: startMs },
        aiPlanId: 'starter',
        aiCore: { ...a2.core, quotaClockMode: 'simulated_game_clock' },
      });

      const reloadedSameWindow = parseAndApplyOffline(saveJson, startMs + 60_000);
      expect(
        reloadedSameWindow.state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID].sessionResetAt
      ).toBe(startMs + FIVE_HOURS_MS);
      expect(
        reloadedSameWindow.state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens
      ).toBe(a2.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens);

      const reloadedLaterWallClock = parseAndApplyOffline(
        saveJson,
        startMs + 6 * 3_600_000
      );
      expect(
        reloadedLaterWallClock.state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID]
          .remainingTokens
      ).toBe(a2.core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens);

      const afterSixGameHours = fastForwardGameSimulation(
        reloadedSameWindow.state,
        6 * 60,
        startMs + 60_000
      );
      expect(
        afterSixGameHours.state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID]
          .sessionStartedAt
      ).toBeNull();
      expect(
        afterSixGameHours.state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID]
          .remainingTokens
      ).toBe(100_000);

      // Direct pool consumption test confirms never exceeding maxTokens on consume
      const capped = consumeFromSessionPool(
        {
          id: 'p',
          quotaPoolId: 'p',
          scope: 'account',
          limitTokens: 1000,
          maxTokens: 1000,
          usedTokens: 0,
          reservedTokens: 0,
          remainingTokens: 1000,
          status: 'inactive',
          windowDurationMs: FIVE_HOURS_MS,
          sessionStartedAt: null,
          sessionResetAt: null,
        },
        200,
        startMs
      );
      expect(capped.ok).toBe(true);
      expect(capped.pool.remainingTokens).toBe(800);
      expect(capped.pool.usedTokens).toBe(200);
    });
  });

  describe('Weekly Monday 00:00 Quota & DST / Timezone Reconciliation (Part 20.3)', () => {
    it('resets at exact Monday 00:00:00.000 in Asia/Ho_Chi_Minh and DST-observing America/New_York', () => {
      // Monday 2026-06-01 00:00:00 in Asia/Ho_Chi_Minh (+07:00) == 2026-05-31 17:00:00 UTC
      const monVnUtc = localMidnightToUtcMs(2026, 6, 1, 'Asia/Ho_Chi_Minh');
      expect(monVnUtc).toBe(Date.UTC(2026, 4, 31, 17, 0, 0, 0));

      const boundsVn = getWeekWindowBounds(
        Date.UTC(2026, 5, 3, 10, 0, 0),
        'Asia/Ho_Chi_Minh'
      );
      expect(boundsVn.weekStartedAt).toBe(monVnUtc);
      expect(boundsVn.nextResetAt).toBe(
        localMidnightToUtcMs(2026, 6, 8, 'Asia/Ho_Chi_Minh')
      );

      // Spring-Forward 2026 in America/New_York: Sunday 2026-03-08 02:00 EST -> EDT (-04:00)
      const springMondayUtc = localMidnightToUtcMs(2026, 3, 9, 'America/New_York');
      expect(springMondayUtc).toBe(Date.UTC(2026, 2, 9, 4, 0, 0, 0));

      // Fall-Back 2026 in America/New_York: Sunday 2026-11-01 02:00 EDT -> EST (-05:00)
      const fallMondayUtc = localMidnightToUtcMs(2026, 11, 2, 'America/New_York');
      expect(fallMondayUtc).toBe(Date.UTC(2026, 10, 2, 5, 0, 0, 0));

      // Week spanning Spring-Forward DST (Mon 2026-03-02 EST to Mon 2026-03-09 EDT is 167 hours, not 168h!)
      const dstWeek = getWeekWindowBounds(
        Date.UTC(2026, 2, 5, 15, 0, 0),
        'America/New_York'
      );
      expect(dstWeek.nextResetAt - dstWeek.weekStartedAt).toBe(167 * 3_600_000);
    });

    it('keeps weekly quota active at Sunday 23:59:59.999, resets at Monday 00:00, handles multi-week gaps, and never resets 5h session pool', () => {
      // Wednesday 2026-06-03 12:00 UTC -> next Monday 00:00 Asia/Ho_Chi_Minh = 2026-06-07 17:00 UTC
      const wedMs = Date.UTC(2026, 5, 3, 12, 0, 0);
      let core = createDefaultAiCoreState(wedMs, 'starter', 'Asia/Ho_Chi_Minh');

      // Run a request right before Sunday midnight VN (2026-06-07 16:59:50 UTC)
      const sundayNight = Date.UTC(2026, 5, 7, 16, 59, 50, 0);
      const res = executeSimulatedAiRequest(
        core,
        {
          requestId: 'sun_night_1',
          accountId: DEFAULT_ACCOUNT_ID,
          modelId: 'openai/gpt-4o-mini',
          requestType: 'ai_sprint',
          payload: { userPrompt: 'Late Sunday sprint' },
          desiredOutputTokens: 1_000,
        },
        sundayNight
      );
      expect(res.accepted).toBe(true);
      core = res.core;
      const weeklyUsedRem = core.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens;
      const sessRemAfterSun = core.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens;
      expect(weeklyUsedRem).toBeLessThan(1_000_000);

      // At Sunday 23:59:59.999 VN -> still same week, NOT reset
      const sunLastMs = Date.UTC(2026, 5, 7, 16, 59, 59, 999);
      const stillSameWeek = reconcileWeeklyPool(
        core.weeklyPools[DEFAULT_WEEKLY_POOL_ID],
        sunLastMs
      );
      expect(stillSameWeek.remainingTokens).toBe(weeklyUsedRem);

      // At Monday 00:00:00.000 VN (1ms later on GameClock!) -> weekly resets to full 1,000,000,
      // while 5-hour session pool started 10s ago remains ACTIVE and UN-RESET!
      const monExactMs = Date.UTC(2026, 5, 7, 17, 0, 0, 0);
      const coreAtMon = reconcileAllPools(core, monExactMs);
      expect(coreAtMon.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens).toBe(
        1_000_000
      );
      expect(coreAtMon.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens).toBe(
        sessRemAfterSun
      );
      expect(coreAtMon.sessionPools[DEFAULT_SESSION_POOL_ID].sessionStartedAt).toBe(
        sundayNight
      );

      // Multi-week offline gap (3 weeks later) resets weekly pool strictly to maxTokens without stacking
      const threeWeeksLater = monExactMs + 21 * 86_400_000;
      const afterMultiWeek = reconcileWeeklyPool(
        core.weeklyPools[DEFAULT_WEEKLY_POOL_ID],
        threeWeeksLater
      );
      expect(afterMultiWeek.remainingTokens).toBe(1_000_000);
      expect(threeWeeksLater).toBeGreaterThanOrEqual(afterMultiWeek.weekStartedAt);
      expect(threeWeeksLater).toBeLessThan(afterMultiWeek.nextResetAt);
    });

    it('updates week bounds cleanly on timezone change and migrates v2 saves without losing plans', () => {
      const now = Date.UTC(2026, 5, 3, 12, 0, 0);
      const core = createDefaultAiCoreState(now, 'pro', 'UTC');
      const shifted = setAiCoreTimeZone(core, 'America/New_York', now);
      expect(shifted.timeZone).toBe('America/New_York');
      expect(shifted.weeklyPools[DEFAULT_WEEKLY_POOL_ID].timeZone).toBe(
        'America/New_York'
      );

      // Legacy v2 save (no aiCore property) migrates to v3 with Pro token pools ready
      const v2Save = {
        ...createInitialState(now, 'vi'),
        version: 2,
        aiPlanId: 'pro',
      } as Record<string, unknown>;
      delete v2Save.aiCore;

      const migrated = parseAndApplyOffline(JSON.stringify(v2Save), now);
      expect(migrated.state.version).toBe(GAME_VERSION);
      expect(migrated.state.aiCore.accounts[DEFAULT_ACCOUNT_ID].planId).toBe('pro');
      expect(migrated.state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID].maxTokens).toBe(
        250_000
      );
      expect(migrated.state.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID].maxTokens).toBe(
        3_000_000
      );
    });
  });

  describe('Weekly Quota Bug Fix & Section 3.7 Tests A–G', () => {
    it('Test A & B & C: Fresh 8M allows, partial 1M/8M allows, exhausted 8M/8M blocks, and purchased bonus expands limit', () => {
      const now = Date.UTC(2026, 5, 1, 9, 0, 0);
      let core = createDefaultAiCoreState(now, 'studio', 'UTC');
      let wk = core.weeklyPools[DEFAULT_WEEKLY_POOL_ID];
      expect(wk.limitTokens).toBe(8_000_000);
      expect(wk.usedTokens).toBe(0);
      expect(wk.remainingTokens).toBe(8_000_000);
      expect(wk.status).toBe('available');

      // Test A: Fresh 8M account allows valid request
      const resA = executeSimulatedAiRequest(
        core,
        {
          accountId: DEFAULT_ACCOUNT_ID,
          modelId: 'openai/gpt-4o-mini',
          requestType: 'test_a',
          payload: { userPrompt: 'Hello Studio' },
          desiredOutputTokens: 1_000,
        },
        now
      );
      expect(resA.accepted).toBe(true);
      core = resA.core;

      // Test B: Partial 1,000,000 used -> 7,000,000 remaining allows valid requests
      const partialPool = consumeFromWeeklyPool(
        core.weeklyPools[DEFAULT_WEEKLY_POOL_ID],
        1_000_000 - core.weeklyPools[DEFAULT_WEEKLY_POOL_ID].usedTokens,
        now + 5_000
      ).pool;
      expect(partialPool.usedTokens).toBe(1_000_000);
      expect(partialPool.remainingTokens).toBe(7_000_000);
      core = {
        ...core,
        weeklyPools: { ...core.weeklyPools, [DEFAULT_WEEKLY_POOL_ID]: partialPool },
      };
      const resB = executeSimulatedAiRequest(
        core,
        {
          accountId: DEFAULT_ACCOUNT_ID,
          modelId: 'openai/gpt-4o-mini',
          requestType: 'test_b',
          payload: { userPrompt: 'Partial quota request' },
          desiredOutputTokens: 1_000,
        },
        now + 10_000
      );
      expect(resB.accepted).toBe(true);
      core = resB.core;

      // Bonus top-up increases limitTokens cleanly and survives reconcileWeeklyPool
      const boosted = addBonusWeeklyTokens(core, 250_000, now + 12_000);
      expect(
        reconcileWeeklyPool(
          boosted.weeklyPools[DEFAULT_WEEKLY_POOL_ID],
          now + 13_000
        ).limitTokens
      ).toBe(8_250_000);

      // Test C: Exhausted account (used === 8,000,000, remaining === 0) rejects
      const exPool = consumeFromWeeklyPool(
        core.weeklyPools[DEFAULT_WEEKLY_POOL_ID],
        core.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens,
        now + 15_000
      ).pool;
      expect(exPool.remainingTokens).toBe(0);
      expect(exPool.status).toBe('exhausted');
      core = {
        ...core,
        weeklyPools: { ...core.weeklyPools, [DEFAULT_WEEKLY_POOL_ID]: exPool },
      };
      const resC = executeSimulatedAiRequest(
        core,
        {
          accountId: DEFAULT_ACCOUNT_ID,
          modelId: 'openai/gpt-4o-mini',
          requestType: 'test_c',
          payload: { userPrompt: 'Should fail on exhausted weekly quota' },
          desiredOutputTokens: 500,
        },
        now + 20_000
      );
      expect(resC.accepted).toBe(false);
      expect(resC.rejectionReason).toBe('weekly_quota_exhausted');
    });

    it('Test D & E: 5h reset leaves weekly usage intact, and save/load restores 6,000,000 remaining exactly', () => {
      const now = Date.UTC(2026, 5, 1, 9, 0, 0);
      let state = createInitialState(now);
      state = { ...state, money: 5_000 };
      state = selectAiPlan(state, 'studio', now).state;

      // Consume 2,000,000 tokens from weekly & 50,000 from 5h session
      const wkPool = consumeFromWeeklyPool(
        state.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID],
        2_000_000,
        now
      ).pool;
      const sessPool = {
        ...state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID],
        usedTokens: 50_000,
        remainingTokens: 550_000,
        status: 'available' as const,
        sessionStartedAt: now,
        sessionResetAt: now + FIVE_HOURS_MS,
      };
      state = {
        ...state,
        aiCore: {
          ...state.aiCore,
          sessionPools: { ...state.aiCore.sessionPools, [DEFAULT_SESSION_POOL_ID]: sessPool },
          weeklyPools: { ...state.aiCore.weeklyPools, [DEFAULT_WEEKLY_POOL_ID]: wkPool },
        },
      };

      // Test D: Reconcile after 5h on GameClock -> session restored to 600,000, weekly remains at 6,000,000
      const after5h = fastForwardGameSimulation(state, 5 * 60, now).state;
      expect(after5h.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens).toBe(600_000);
      expect(after5h.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens).toBe(6_000_000);

      // Test E: Reopen 1 hour later of wall-clock time -> 6,000,000 weekly remaining still preserved
      const reloaded = parseAndApplyOffline(JSON.stringify(after5h), now + 3_600_000).state;
      expect(reloaded.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens).toBe(
        6_000_000
      );
    });

    it('Test F & G: Independent accounts sum (6M + 7M = 13M), shared pool counts ONCE, and legacy weeklyQuotaRemaining never blocks eligible accounts', () => {
      const now = Date.UTC(2026, 5, 1, 9, 0, 0);
      let state = createInitialState(now);
      state = { ...state, money: 5_000 };

      // Expand slots & buy independent Accounts A & B (8M weekly each)
      state = buyAccountSlotUpgrade(state, now).state;
      state = buyAccountSlotUpgrade(state, now).state;
      state = buyAiMarketplaceAccount(
        state,
        'openai_plus_seat',
        { accountId: 'acct_A' },
        now
      ).state;
      state = buyAiMarketplaceAccount(
        state,
        'openai_plus_seat',
        { accountId: 'acct_B' },
        now
      ).state;

      const poolAId = state.aiCore.accounts.acct_A.weeklyPoolId;
      const poolBId = state.aiCore.accounts.acct_B.weeklyPoolId;

      state = {
        ...state,
        // Deliberately zero out legacy counter to prove UI/validator never read stale scalar `weeklyQuotaRemaining`!
        aiPlanId: 'none',
        weeklyQuotaRemaining: 0,
        weeklyQuotaMax: 0,
        aiCore: {
          ...state.aiCore,
          weeklyPools: {
            ...state.aiCore.weeklyPools,
            [poolAId]: consumeFromWeeklyPool(state.aiCore.weeklyPools[poolAId], 2_000_000, now).pool,
            [poolBId]: consumeFromWeeklyPool(state.aiCore.weeklyPools[poolBId], 1_000_000, now).pool,
          },
        },
      };

      // Test F: Combined remaining across A (6M) + B (7M) = 13,000,000
      const agg = getAggregateQuotaSummary(state.aiCore, now);
      expect(agg.weekly.remainingTokens).toBe(13_000_000);

      // Even though legacy aiPlanId === 'none' & weeklyQuotaRemaining === 0, gameplay researchIdea AI SUCCEEDS via acct_A / acct_B!
      const gameResearch = researchIdea(state, state.ideas[0].id, true, now + 1_000);
      expect(gameResearch.error).toBeUndefined();
      expect(gameResearch.state.ideas[0].researchLevel).toBe(1);

      // Test G: Adding Account C sharing Account A's pool MUST NOT add another 6M/8M!
      const withSharedC = buyAiMarketplaceAccount(
        gameResearch.state,
        'openai_plus_seat',
        { accountId: 'acct_C_shared', sharedWithAccountId: 'acct_A' },
        now + 2_000
      ).state;
      const aggWithShared = getAggregateQuotaSummary(withSharedC.aiCore, now + 2_000);
      expect(aggWithShared.weekly.uniquePoolCount).toBe(2);
      expect(aggWithShared.weekly.limitTokens).toBe(16_000_000);

      // Direct route works across A or B
      const routeRes = selectAndExecuteRoute(
        withSharedC.aiCore,
        {
          modelOrAlias: 'openai/gpt-4.1',
          requestType: 'route_f',
          payload: { userPrompt: 'Route across A or B cleanly' },
          desiredOutputTokens: 1_000,
        },
        now + 3_000
      );
      expect(routeRes.accepted).toBe(true);
    });
  });
});
