import { describe, expect, it } from 'vitest';
import {
  advanceGameTime,
  createInitialState,
  startMarketResearchAction,
} from '../../../engine/simulation';
import { getCurrentObjective } from '../../../engine/objectives';
import {
  HARD_MODE_MANDATORY_CURRICULUM,
  computeActualProductMarketFit,
  hasValidMarketResearchForMarket,
  makeMarketId,
} from '../index';

describe('Mandatory Market Research & Guided Objective 3/11 Fix', () => {
  it('enforces Quick (Easy), Standard (Normal), and Deep (Hard) minimum research depths', () => {
    const ind = 'website_dev_services';
    const reg = 'local_area';
    const seg = 'small_businesses';
    const marketId = makeMarketId(ind, reg, seg);

    for (const [diff, expectedMin] of [
      ['easy', 'quick'],
      ['normal', 'standard'],
      ['hard', 'deep'],
    ] as const) {
      let state = createInitialState(1000, 'en-US', diff);
      state = { ...state, money: 1000, aiPlanId: 'starter' };
      if (diff === 'hard') {
        const req = HARD_MODE_MANDATORY_CURRICULUM.find(
          (r) => r.actionKey === 'deep_research_interpretation'
        )!;
        const lessonProgress = { ...state.academy.lessonProgress };
        for (const lid of req.requiredLessonIds) {
          lessonProgress[lid] = {
            lessonId: lid,
            viewedAtSimMs: 1000,
            completedAtSimMs: 1500,
            bestScorePct: 100,
            videoWatchedPct: 1.0,
            videoCompletedAtSimMs: 1400,
          };
        }
        state = {
          ...state,
          academy: {
            ...state.academy,
            lessonProgress,
            watchedGlossaryVideoIds: [...req.requiredGlossaryConceptKeys],
          },
        };
      }

      // Before research: blocked
      expect(hasValidMarketResearchForMarket({ economy: state.economy, marketId, difficulty: diff }).ok).toBe(false);

      // Start research with required depth
      const start = startMarketResearchAction(state, { industryId: ind, regionId: reg, segmentId: seg, depth: expectedMin }, 1000);
      expect(start.ok).toBe(true);

      // Still blocked while in progress
      expect(hasValidMarketResearchForMarket({ economy: start.state.economy, marketId, difficulty: diff }).ok).toBe(false);

      // Advance GameClock to complete scheduled research activity
      const adv = advanceGameTime(start.state, 360, 2000);
      const check = hasValidMarketResearchForMarket({ economy: adv.state.economy, marketId, difficulty: diff });
      expect(check.ok).toBe(true);
      expect(check.report?.status).toBe('completed');
      expect(adv.state.economy?.objective3CompletedAtSimMs).not.toBeNull();
    }
  });

  it('fixes Guided Objective 3/11 exactly once upon real research completion', () => {
    let state = createInitialState(1000, 'en-US', 'normal');
    state = { ...state, money: 500, aiPlanId: 'starter' };

    const before = getCurrentObjective(state);
    expect(before.stepIndex).toBe(3);
    expect(before.overrideTitleEn).toBe('Research Your Market');

    const start = startMarketResearchAction(
      state,
      { industryId: 'website_dev_services', regionId: 'local_area', segmentId: 'small_businesses', depth: 'standard' },
      1000
    );
    expect(getCurrentObjective(start.state).stepIndex).toBe(3);

    const completed = advanceGameTime(start.state, 180, 2000);
    const after = getCurrentObjective(completed.state);
    expect(after.stepIndex).not.toBe(3);
  });

  it('separates Estimated PMF from post-launch Actual PMF', () => {
    const poorActual = computeActualProductMarketFit({
      conversionRate: 0.01,
      retentionRate: 0.35,
      rating: 2.1,
      qualityScore: 40,
      priceRatioToWtp: 1.8,
      activeUsers: 100,
    });
    const strongActual = computeActualProductMarketFit({
      conversionRate: 0.22,
      retentionRate: 0.92,
      rating: 4.8,
      qualityScore: 90,
      priceRatioToWtp: 0.95,
      activeUsers: 800,
    });
    expect(poorActual.tier).toBe('weak');
    expect(strongActual.tier).toBe('strong');
    expect(strongActual.score).toBeGreaterThan(poorActual.score);
  });
});
