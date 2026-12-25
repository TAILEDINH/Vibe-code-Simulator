import { describe, expect, it } from 'vitest';
import { createDefaultAiCoreState } from '../../ai';
import {
  createInitialWorldEconomy,
  makeMarketId,
  processDailyNewsTick,
} from '../index';

describe('Offline Dynamic News & Economic Events Engine', () => {
  it('triggers scheduled AI model release, chained competitor adoption, and never duplicates events', () => {
    let econ = createInitialWorldEconomy('normal');
    let aiCore = createDefaultAiCoreState(1000, 'none');

    // Day 14: AetherMind Forge 5 release
    const d14 = processDailyNewsTick({ economy: econ, aiCore, currentDay: 14, simEpochMs: 14 * 86_400_000 });
    econ = d14.nextEconomy;
    aiCore = d14.nextAiCore!;
    expect(d14.publishedEvents.some((e) => e.templateId === 'news_ai_forge_next_release')).toBe(true);
    expect(aiCore.models['aethermind_forge_5']).toBeDefined();

    // Re-running day 14 must NOT publish duplicate event
    const d14Dup = processDailyNewsTick({ economy: econ, aiCore, currentDay: 14, simEpochMs: 14 * 86_400_000 });
    expect(d14Dup.publishedEvents.some((e) => e.templateId === 'news_ai_forge_next_release')).toBe(false);

    // Day 21: Chained competitor adoption triggers
    const d21 = processDailyNewsTick({ economy: econ, aiCore, currentDay: 21, simEpochMs: 21 * 86_400_000 });
    expect(d21.publishedEvents.some((e) => e.templateId === 'news_chain_competitors_adopt_forge')).toBe(true);
  });

  it('reverses temporary demand and interest-rate effects cleanly on expiration', () => {
    let econ = createInitialWorldEconomy('normal');
    const pmId = makeMarketId('property_management', 'town', 'small_landlords');
    const baseDemand = econ.markets[pmId].activeDemandIndex;
    const baseRate = econ.banking.marketBaseRateAnnual;

    // Day 22: Digital Lease Mandate (+0.22 demand for 60 days -> expires Day 82)
    econ = processDailyNewsTick({ economy: econ, currentDay: 22, simEpochMs: 22 * 86_400_000 }).nextEconomy;
    expect(econ.markets[pmId].activeDemandIndex).toBeCloseTo(baseDemand + 0.22, 2);

    // Day 45: Central Reserve Rate Hike (+1.0% for 90 days -> expires Day 135)
    econ = processDailyNewsTick({ economy: econ, currentDay: 45, simEpochMs: 45 * 86_400_000 }).nextEconomy;
    expect(econ.banking.marketBaseRateAnnual).toBeCloseTo(baseRate + 0.01, 4);

    // Day 82: demand boost expires & reverses
    econ = processDailyNewsTick({ economy: econ, currentDay: 82, simEpochMs: 82 * 86_400_000 }).nextEconomy;
    expect(econ.markets[pmId].activeDemandIndex).toBeCloseTo(baseDemand, 2);

    // Day 135: temporary +1.0% hike expires & reverses (permanent -0.75% cut from Day 95 remains)
    econ = processDailyNewsTick({ economy: econ, currentDay: 135, simEpochMs: 135 * 86_400_000 }).nextEconomy;
    expect(econ.banking.marketBaseRateAnnual).toBeCloseTo(baseRate - 0.0075, 4);
  });
});
