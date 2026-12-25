import { afterEach, describe, expect, it } from 'vitest';
import { BALANCE } from '../../../config/balance';
import { getEffectiveSubscriptionPlan } from '../../ai';
import {
  getEffectiveEarlyConversionMultiplier,
  getEffectiveJobBasePay,
  getEffectiveMarketingReachMultiplier,
  getEffectiveProjectComplexity,
  getEffectiveStartingMoney,
  getEffectiveWeeklyExpenses,
  setDemoEditionOverrideForTests,
} from '../index';
import {
  DEMO_BALANCE_SCENARIOS,
  runDemoBalanceScenario,
  type SimulationSpeedProfile,
} from '../demoBalanceSimulator';

describe('Demo Balance & Authoritative Timing Simulation', () => {
  afterEach(() => {
    setDemoEditionOverrideForTests(null);
  });

  it('reconciles GameClock, fast-forward jumps, and wall-clock playtime across all 5 scenarios and 3 speed profiles', () => {
    const profiles: SimulationSpeedProfile[] = [
      'default_1x',
      'typical_mixed',
      'aggressive_ff',
    ];
    const resultsByProfile: Record<
      SimulationSpeedProfile,
      ReturnType<typeof runDemoBalanceScenario>[]
    > = {
      default_1x: [],
      typical_mixed: [],
      aggressive_ff: [],
    };

    for (const profile of profiles) {
      // eslint-disable-next-line no-console
      console.log(`\n=== PROFILE: ${profile} ===`);
      for (const spec of DEMO_BALANCE_SCENARIOS) {
        const r = runDemoBalanceScenario(spec, { speedProfile: profile });
        resultsByProfile[profile].push(r);
        // eslint-disable-next-line no-console
        console.log(
          JSON.stringify({
            id: r.scenarioId,
            done: r.demoCompleted,
            realMin: r.timing.totalWallClockMinutes,
            simHr: r.timing.totalSimHours,
            contSimMin: r.timing.continuousClockSimMinutes,
            jumpSimMin: r.timing.instantJumpSimMinutes,
            activeMin: r.timing.activeInteractionMinutes,
            aiExecMin: r.timing.aiExecutionMinutes,
            quotaWaitMin: r.timing.quotaWaitMinutes,
            shifts: `${r.workShiftsCount} (${r.workJobsUsed.join(',')})`,
            pay: r.workPayTotalUsd,
            sub: r.subscriptionsPurchased.map((s) => `${s.planId}:$${s.costUsd}`),
            tok: r.totalTokensUsed,
            p1ExecSim: r.product1.activeExecSimMinutes,
            p2ExecSim: r.product2.activeExecSimMinutes,
            pauses: r.product1.quotaPauses + r.product2.quotaPauses,
            p1Users: r.product1UsersAfterMarketing,
            p1Rev: r.product1RevenueAfter1DayUsd,
            endCash: r.endingCashUsd,
            firstAiMin: r.timing.timeToFirstAiPurchaseMin,
            firstRelMin: r.timing.timeToFirstProductReleaseMin,
            betweenRelMin: r.timing.timeBetweenReleasesMin,
            deltaSec: r.timing.reconciliationDeltaSec,
          })
        );

        expect(r.abortedReason).toBeUndefined();
        expect(r.demoCompleted).toBe(true);
        expect(r.product1.completed).toBe(true);
        expect(r.product2.completed).toBe(true);
        expect(r.product1.weeklyPauses).toBe(0);
        expect(r.product2.weeklyPauses).toBe(0);
        expect(r.endingCashUsd).toBeGreaterThan(0);
        expect(r.product1UsersAfterMarketing).toBeGreaterThan(0);
        expect(r.timing.reconciliationDeltaSec).toBeLessThan(0.01);
        expect(r.timing.totalSimMinutes).toBe(
          r.timing.continuousClockSimMinutes + r.timing.instantJumpSimMinutes
        );
      }
    }

    // Default 1x primary target bands
    const byId1x = Object.fromEntries(
      resultsByProfile.default_1x.map((r) => [r.scenarioId, r])
    );
    expect(byId1x.A!.timing.totalWallClockMinutes).toBeGreaterThanOrEqual(45);
    expect(byId1x.A!.timing.totalWallClockMinutes).toBeLessThanOrEqual(55);
    expect(byId1x.B!.timing.totalWallClockMinutes).toBeGreaterThanOrEqual(50);
    expect(byId1x.B!.timing.totalWallClockMinutes).toBeLessThanOrEqual(65);
    expect(byId1x.D!.timing.totalWallClockMinutes).toBeGreaterThanOrEqual(55);
    expect(byId1x.D!.timing.totalWallClockMinutes).toBeLessThanOrEqual(70);
    expect(byId1x.E!.timing.totalWallClockMinutes).toBeGreaterThanOrEqual(55);
    expect(byId1x.E!.timing.totalWallClockMinutes).toBeLessThanOrEqual(70);
    expect(byId1x.C!.timing.totalWallClockMinutes).toBeGreaterThanOrEqual(60);
    expect(byId1x.C!.timing.totalWallClockMinutes).toBeLessThanOrEqual(75);

    // Meaningful tier hierarchy preserved: MVP < Website Standard < Mobile App Standard
    expect(byId1x.A!.product1.tokensUsed).toBeLessThan(byId1x.B!.product1.tokensUsed);
    expect(byId1x.B!.product1.tokensUsed).toBeLessThan(byId1x.C!.product1.tokensUsed);
    expect(byId1x.A!.product1.activeExecSimMinutes).toBeLessThan(
      byId1x.B!.product1.activeExecSimMinutes
    );
    expect(byId1x.B!.product1.activeExecSimMinutes).toBeLessThan(
      byId1x.C!.product1.activeExecSimMinutes
    );
  });

  it('keeps Full Game economy, AI plans, and complexity tiers 100% unchanged when Demo Edition is OFF', () => {
    setDemoEditionOverrideForTests(false);
    expect(getEffectiveStartingMoney()).toBe(BALANCE.startingMoney);
    expect(getEffectiveWeeklyExpenses()).toEqual(BALANCE.weeklyExpenses);
    expect(getEffectiveJobBasePay(68)).toBe(68);
    expect(getEffectiveMarketingReachMultiplier()).toBe(1);
    expect(getEffectiveEarlyConversionMultiplier()).toBe(1);

    const starter = getEffectiveSubscriptionPlan('openai_starter')!;
    expect(starter.fiveHourTokenAllowance).toBe(150_000);
    expect(starter.weeklyTokenAllowance).toBe(2_000_000);
    expect(starter.purchaseCost).toBe(45);

    expect(getEffectiveProjectComplexity('web_app')).toEqual(
      BALANCE.projectComplexity.web_app
    );
  });
});
