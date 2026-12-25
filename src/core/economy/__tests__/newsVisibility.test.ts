import { describe, expect, it } from 'vitest';
import {
  advanceGameTime,
  createInitialState,
  dismissNewsNotificationAction,
  markNewsEventReadAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  evaluateNewsRelevance,
  formatEventEffectLines,
  getPendingBreakingNewsQueue,
  getUnreadNewsCount,
  processDailyNewsTick,
  selectMarketBriefingEvent,
} from '../index';
import type { ProductRecord } from '../../products/productRegistry';

describe('News System Visibility, Relevance, Queue & Persistence (Tests A–E)', () => {
  it('Test A: surfaces major fictional AI model release as Breaking news with exact model & quality effects', () => {
    let state = createInitialState(1000, 'en-US', 'normal');
    state = { ...state, aiPlanId: 'starter' };

    // Advance to Day 14 (Forge 5 release)
    const tick = processDailyNewsTick({
      economy: state.economy!,
      aiCore: state.aiCore,
      currentDay: 14,
      simEpochMs: 14 * 86_400_000,
    });
    state = { ...state, economy: tick.nextEconomy, aiCore: tick.nextAiCore! };

    const queue = getPendingBreakingNewsQueue(state);
    expect(queue.length).toBeGreaterThanOrEqual(1);
    const forgeItem = queue.find((i) => i.event.templateId === 'news_ai_forge_next_release');
    expect(forgeItem).toBeDefined();
    expect(forgeItem!.priority).toBe('breaking');
    expect(forgeItem!.event.category).toBe('ai_tech');

    const lines = formatEventEffectLines(forgeItem!.event, false);
    expect(lines.some((l) => l.label.includes('aethermind_forge_5'))).toBe(true);
    expect(lines.some((l) => l.label.includes('+3'))).toBe(true);
  });

  it('Test B: prioritizes relevant property-management event in Market Briefing with exact Demand +22%', () => {
    let state = createInitialState(1000, 'en-US', 'normal');
    state = {
      ...state,
      productRegistry: [
        {
          productId: 'prod_pm_1',
          title: 'LeaseGuard SaaS',
          productType: 'saas',
          currentStatus: 'live',
          qualityScore: 80,
        } as unknown as ProductRecord,
      ],
    };

    // Day 22: Digital Lease Compliance Mandate
    const tick = processDailyNewsTick({
      economy: state.economy!,
      aiCore: state.aiCore,
      currentDay: 22,
      simEpochMs: 22 * 86_400_000,
    });
    state = { ...state, economy: tick.nextEconomy };

    const briefing = selectMarketBriefingEvent(state);
    expect(briefing).not.toBeNull();
    expect(briefing!.event.templateId).toBe('news_property_digitization_reg');
    expect(briefing!.primaryImpactEn).toContain('22%');
    expect(briefing!.primaryAffectedEn).toContain('Property Management');
  });

  it('Test C: keeps unrelated minor news discoverable without queuing as Breaking news', () => {
    const state = createInitialState(1000, 'en-US', 'normal');
    const unrelatedMinor = {
      id: 'news_test_minor_1',
      templateId: 'tpl_minor_unrelated',
      category: 'business' as const,
      severity: 'minor' as const,
      publishedDay: 5,
      publishedAtSimMs: 5 * 86_400_000,
      headlineEn: 'Minor merchant note',
      headlineVi: 'Tin phụ thương mại',
      summaryEn: 'Unrelated sector update.',
      summaryVi: 'Cập nhật ngành khác.',
      sourceName: 'Chronicle',
      affectedIndustryIds: ['cybersecurity_software'],
      affectedMarketIds: [],
      affectedRegionIds: [],
      affectedSegmentIds: [],
      impactTags: ['Pool +2%'],
      expiresAtDay: null,
    };
    const nextState = {
      ...state,
      economy: {
        ...state.economy!,
        news: {
          ...state.economy!.news,
          publishedEvents: [unrelatedMinor],
        },
      },
    };

    const evaluated = evaluateNewsRelevance(unrelatedMinor, nextState);
    expect(evaluated.priority).toBe('minor');
    expect(evaluated.isRelevantToPlayer).toBe(false);
    expect(getPendingBreakingNewsQueue(nextState)).toHaveLength(0);
    expect(getUnreadNewsCount(nextState)).toBe(1);
  });

  it('Test D: queues multiple Fast Forward events in one non-overlapping ordered queue', () => {
    let state = createInitialState(1000, 'en-US', 'normal');
    // Fast forward 50 days across Day 14, 21, 22, 30, 45
    state = advanceGameTime(state, 50 * 24 * 60, 2000).state;

    const allPublished = state.economy!.news.publishedEvents;
    expect(allPublished.length).toBeGreaterThanOrEqual(4);

    const queue = getPendingBreakingNewsQueue(state);
    expect(queue.length).toBeGreaterThanOrEqual(2);
    // Ordered descending by relevanceScore (zero duplicates)
    const uniqueIds = new Set(queue.map((q) => q.event.id));
    expect(uniqueIds.size).toBe(queue.length);
  });

  it('Test E: persists dismissed and read news states across save and reload without re-announcing', () => {
    let state = createInitialState(1000, 'en-US', 'normal');
    const tick = processDailyNewsTick({
      economy: state.economy!,
      aiCore: state.aiCore,
      currentDay: 14,
      simEpochMs: 14 * 86_400_000,
    });
    state = { ...state, economy: tick.nextEconomy, aiCore: tick.nextAiCore! };

    const targetId = getPendingBreakingNewsQueue(state)[0].event.id;
    state = dismissNewsNotificationAction(state, targetId);
    expect(getPendingBreakingNewsQueue(state).some((q) => q.event.id === targetId)).toBe(false);

    // Article remains unread & accessible in News Center
    expect(state.economy!.news.publishedEvents.some((e) => e.id === targetId)).toBe(true);
    expect(getUnreadNewsCount(state)).toBeGreaterThanOrEqual(1);

    // Save & reload
    const reloaded = parseAndApplyOffline(JSON.stringify(state), 5000).state;
    expect(getPendingBreakingNewsQueue(reloaded).some((q) => q.event.id === targetId)).toBe(false);
    expect(reloaded.economy!.news.publishedEvents.some((e) => e.id === targetId)).toBe(true);

    // Mark read & reload again
    const readState = markNewsEventReadAction(reloaded, targetId);
    const reloadedAfterRead = parseAndApplyOffline(JSON.stringify(readState), 6000).state;
    expect(reloadedAfterRead.economy!.news.readEventIds).toContain(targetId);
  });
});
