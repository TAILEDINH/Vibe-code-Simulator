import { describe, expect, it } from 'vitest';
import {
  TOP_LEVEL_NEWS_CATEGORIES,
  resolveTopLevelNewsCategory,
} from '../newsCategoryConfig';
import { ALL_WORLD_NEWS_ARCHETYPES, WORLD_NEWS_ARCHETYPES, processDailyNewsTick } from '../newsEngine';
import { NEWS_FILTER_GROUPS, eventMatchesFilterGroup, getNewsCategoryMeta } from '../newsVisibility';
import { createInitialWorldEconomy } from '../worldInit';

describe('News Category Visual Identity & Expanded World News Ecosystem', () => {
  it('defines 16 shared top-level semantic categories with consistent filter and badge tokens', () => {
    expect(TOP_LEVEL_NEWS_CATEGORIES.length).toBe(16);
    const ids = new Set(TOP_LEVEL_NEWS_CATEGORIES.map((c) => c.id));
    expect(ids.size).toBe(16);

    for (const cfg of TOP_LEVEL_NEWS_CATEGORIES) {
      expect(cfg.labelEn.length).toBeGreaterThan(2);
      expect(cfg.labelVi.length).toBeGreaterThan(2);
      expect(cfg.tokenVar.startsWith('var(--news-top-')).toBe(true);
      expect(cfg.bgTokenVar.startsWith('var(--news-top-')).toBe(true);
      expect(cfg.borderTokenVar.startsWith('var(--news-top-')).toBe(true);
      const filterGroup = NEWS_FILTER_GROUPS.find((g) => g.id === cfg.id);
      expect(filterGroup).toBeDefined();
      expect(filterGroup?.tokenVar).toBe(cfg.tokenVar);
    }

    const polMeta = getNewsCategoryMeta('politics', false);
    expect(polMeta.topCategoryId).toBe('politics_governance');
    const humMeta = getNewsCategoryMeta('humanitarian', true);
    expect(humMeta.topCategoryId).toBe('humanitarian_refugees');
    expect(
      eventMatchesFilterGroup(
        {
          id: 'ev_1',
          templateId: 'pol_national_election',
          category: 'politics',
          topCategoryId: 'politics_governance',
          severity: 'major',
          publishedDay: 10,
          publishedAtSimMs: 10,
          headlineEn: 'Election',
          headlineVi: 'Bầu cử',
          summaryEn: 'Summary',
          summaryVi: 'Tóm tắt',
          sourceName: 'Civic Gazette',
          affectedIndustryIds: [],
          affectedMarketIds: [],
          affectedRegionIds: ['national'],
          affectedSegmentIds: [],
          impactTags: [],
          expiresAtDay: null,
        },
        'politics_governance'
      )
    ).toBe(true);
  });

  it('provides 180+ genuinely distinct archetypes meeting every world domain minimum', () => {
    expect(ALL_WORLD_NEWS_ARCHETYPES.length).toBeGreaterThanOrEqual(180);
    const ids = new Set(ALL_WORLD_NEWS_ARCHETYPES.map((a) => a.id));
    expect(ids.size).toBe(ALL_WORLD_NEWS_ARCHETYPES.length);

    const countByTop = (topId: string) =>
      ALL_WORLD_NEWS_ARCHETYPES.filter((a) => a.topCategoryId === topId).length;
    const countByDomain = (domains: string[]) =>
      ALL_WORLD_NEWS_ARCHETYPES.filter((a) => domains.includes(a.domain)).length;

    expect(countByTop('politics_governance')).toBeGreaterThanOrEqual(15);
    expect(countByTop('geopolitics_relations')).toBeGreaterThanOrEqual(15);
    expect(countByTop('war_conflict')).toBeGreaterThanOrEqual(12);
    expect(countByTop('humanitarian_refugees')).toBeGreaterThanOrEqual(12);
    expect(countByTop('food_agriculture')).toBeGreaterThanOrEqual(12);
    expect(countByTop('energy_resources')).toBeGreaterThanOrEqual(12);
    expect(countByTop('climate_environment')).toBeGreaterThanOrEqual(12);
    expect(countByDomain(['labor_employment'])).toBeGreaterThanOrEqual(12);
    expect(countByDomain(['infrastructure_transport'])).toBeGreaterThanOrEqual(12);
    expect(countByTop('economy_business') + countByTop('finance_banking')).toBeGreaterThanOrEqual(38);
    expect(countByTop('technology_ai') + countByTop('science_research')).toBeGreaterThanOrEqual(22);

    // Every world archetype includes respectful editorial metadata & fictional institutions
    for (const arch of WORLD_NEWS_ARCHETYPES) {
      expect(arch.relatedOrganizations.length).toBeGreaterThan(0);
      expect(arch.subcategoryEn.length).toBeGreaterThan(0);
      expect(arch.durationDays).toBeGreaterThan(0);
      expect(arch.bodyEn && arch.bodyEn.length > 20).toBe(true);
    }

    // Balanced positive / neutral / negative sentiment mix
    const sentiments = new Set(WORLD_NEWS_ARCHETYPES.map((a) => a.sentiment));
    expect(sentiments.has('positive')).toBe(true);
    expect(sentiments.has('neutral')).toBe(true);
    expect(sentiments.has('negative')).toBe(true);
  });

  it('keeps 3-year simulated news diverse across world domains (never dominated by AI model releases)', () => {
    let econ = createInitialWorldEconomy('normal', 20260601);
    const seenTopCategories = new Set<string>();
    let aiModelReleases = 0;
    let totalEvents = 0;
    const seenEventIds = new Set<string>();

    for (let day = 1; day <= 1080; day++) {
      const res = processDailyNewsTick({
        economy: econ,
        currentDay: day,
        simEpochMs: 1_700_000_000_000 + day * 86_400_000,
      });
      econ = res.nextEconomy;

      for (const ev of res.publishedEvents) {
        expect(seenEventIds.has(ev.id)).toBe(false);
        seenEventIds.add(ev.id);
        totalEvents += 1;
        const resolved = resolveTopLevelNewsCategory(ev.category, ev.topCategoryId);
        seenTopCategories.add(resolved.id);
        if ((ev.effects ?? []).some((e) => e.targetType === 'ai_model_release')) {
          aiModelReleases += 1;
        }
      }
    }

    expect(totalEvents).toBeGreaterThanOrEqual(120);
    expect(seenTopCategories.size).toBeGreaterThanOrEqual(12);
    expect(aiModelReleases / totalEvents).toBeLessThan(0.25);
  });
});
