import { describe, expect, it } from 'vitest';
import {
  listCatalogModels,
  migrateAndDeduplicateAiCore,
  normalizeCoreModelSpec,
} from '../../ai';
import {
  CATEGORY_RESEARCH_TEMPLATES,
  applyAiModelReleaseToCore,
  buildCompletedMarketResearchReport,
  createInitialWorldEconomy,
  normalizeWorldEconomyOnLoad,
  processDailyNewsTick,
  resolveMarketResearchWorkflowState,
} from '..';
import {
  confirmResearchProductNameAction,
  createInitialState,
  startMarketResearchAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';

describe('Critical Bug Fixes — Market Research, AI localeCompare Crash & Continuous News', () => {
  describe('Issue 1 — Market Research Workflow State Machine & Category Templates', () => {
    it('transitions cleanly through all workflow states and error recovery', () => {
      expect(
        resolveMarketResearchWorkflowState({
          productCategoryId: null,
          inProgressReport: null,
          completedReport: null,
          difficulty: 'normal',
        })
      ).toBe('category_selection');

      expect(
        resolveMarketResearchWorkflowState({
          productCategoryId: 'website',
          inProgressReport: null,
          completedReport: null,
          difficulty: 'normal',
        })
      ).toBe('research_configuration');

      expect(
        resolveMarketResearchWorkflowState({
          productCategoryId: 'website',
          inProgressReport: null,
          completedReport: null,
          difficulty: 'normal',
          hasError: true,
        })
      ).toBe('research_error');

      let state = createInitialState(1000, 'en-US', 'normal');
      state = { ...state, money: 2000 };
      const startRes = startMarketResearchAction(state, {
        productCategoryId: 'website',
        industryId: 'website_dev_services',
        regionId: 'local_area',
        segmentId: 'small_businesses',
        depth: 'standard',
      });
      expect(startRes.ok).toBe(true);
      const startedReport = startRes.state.economy!.researchReports[0]!;
      expect(
        resolveMarketResearchWorkflowState({
          productCategoryId: 'website',
          inProgressReport: startedReport,
          completedReport: null,
          difficulty: 'normal',
        })
      ).toBe('research_in_progress');

      const completedReport = buildCompletedMarketResearchReport({
        id: startedReport.id,
        economy: startRes.state.economy!,
        productCategoryId: 'website',
        industryId: 'website_dev_services',
        regionId: 'local_area',
        segmentId: 'small_businesses',
        depth: 'standard',
        difficulty: 'normal',
        startedAtSimMs: 1000,
        completedAtSimMs: 5000,
        costUsd: startedReport.costUsd,
        durationSimMinutes: startedReport.durationSimMinutes,
      });
      expect(
        resolveMarketResearchWorkflowState({
          productCategoryId: 'website',
          inProgressReport: null,
          completedReport,
          difficulty: 'normal',
        })
      ).toBe('product_naming');

      const withCompleted = {
        ...startRes.state,
        economy: {
          ...startRes.state.economy!,
          researchReports: [completedReport],
        },
      };
      const namedRes = confirmResearchProductNameAction(
        withCompleted,
        startedReport.id,
        'SitePulse Studio'
      );
      expect(namedRes.ok).toBe(true);
      const namedReport = namedRes.state.economy!.researchReports.find(
        (r) => r.id === startedReport.id
      )!;
      expect(
        resolveMarketResearchWorkflowState({
          productCategoryId: 'website',
          inProgressReport: null,
          completedReport: namedReport,
          difficulty: 'normal',
        })
      ).toBe('project_setup');
    });

    it('provides research templates for every Full Game product category', () => {
      const categories = Object.keys(CATEGORY_RESEARCH_TEMPLATES);
      expect(categories.length).toBeGreaterThanOrEqual(10);
      for (const cat of categories) {
        const tpl = CATEGORY_RESEARCH_TEMPLATES[cat as keyof typeof CATEGORY_RESEARCH_TEMPLATES];
        expect(tpl.defaultIndustryId).toBeTruthy();
        expect(tpl.titleEn).toBeTruthy();
        expect(tpl.titleVi).toBeTruthy();
      }
    });
  });

  describe('Issue 2 — AI Navigation localeCompare Crash & Legacy Save Recovery', () => {
    it('applyAiModelReleaseToCore emits strictly schema-valid CoreModelSpec records', () => {
      const base = createInitialState(1000, 'en-US', 'normal');
      let core = base.aiCore;
      core = applyAiModelReleaseToCore(core, 'aethermind_forge_5')!;
      core = applyAiModelReleaseToCore(core, 'veridian_quill_45_crown')!;

      const forge = core.models['aethermind_forge_5'];
      const crown = core.models['veridian_quill_45_crown'];
      expect(forge).toBeDefined();
      expect(crown).toBeDefined();
      expect(typeof forge.officialName).toBe('string');
      expect(forge.officialName.length).toBeGreaterThan(0);
      expect(forge.servingPlatformId).toBe('openai_api');
      expect(forge.pricing.standardInputPerMillion).toBeGreaterThan(0);
      expect(forge.capabilities.coding).toBeGreaterThan(80);
      expect(crown.servingPlatformId).toBe('anthropic_api');

      const sorted = listCatalogModels(core.models);
      expect(sorted.some((m) => m.id === 'aethermind_forge_5')).toBe(true);
      expect(sorted.some((m) => m.id === 'veridian_quill_45_crown')).toBe(true);
    });

    it('repairs corrupted persisted saves containing malformed aethermind_forge_5 without losing accounts', () => {
      const base = createInitialState(1000, 'en-US', 'normal');
      const corrupted = {
        ...base,
        aiCore: {
          ...base.aiCore,
          models: {
            ...base.aiCore.models,
            aethermind_forge_5: {
              id: 'aethermind_forge_5',
              displayName: 'Forge 5 Coder',
              providerId: 'openai',
              contextWindow: 256000,
              inputPricePer1M: 2.2,
              outputPricePer1M: 8.8,
              // Intentionally missing officialName, servingPlatformId, pricing, capabilities
            },
          },
        },
      };

      const accountCountBefore = Object.keys(base.aiCore.accounts).length;
      const migrated = migrateAndDeduplicateAiCore(
        corrupted.aiCore as unknown as typeof base.aiCore,
        base.gameClock.simEpochMs
      );
      expect(Object.keys(migrated.accounts).length).toBe(accountCountBefore);
      const repaired = migrated.models['aethermind_forge_5'];
      expect(repaired.officialName).toBe('Forge 5 Coder');
      expect(repaired.servingPlatformId).toBe('openai_api');
      expect(repaired.pricing.standardInputPerMillion).toBe(2.2);
      expect(repaired.pricing.outputPerMillion).toBe(8.8);
      expect(repaired.capabilities.coding).toBeGreaterThan(0);

      // Full save-load pipeline check
      const rawJson = JSON.stringify(corrupted);
      const loaded = parseAndApplyOffline(rawJson, Date.now());
      expect(loaded).not.toBeNull();
      const sortedAfterLoad = listCatalogModels(loaded!.state.aiCore.models);
      expect(sortedAfterLoad.length).toBeGreaterThan(0);
    });

    it('listCatalogModels and normalizeCoreModelSpec safely handle missing officialName', () => {
      const weird = normalizeCoreModelSpec({ id: 'mystery_model' });
      expect(weird?.officialName).toBe('mystery_model');
      expect(() =>
        listCatalogModels({
          a: { id: 'a' } as never,
          b: { id: 'b', officialName: 'Beta' } as never,
        })
      ).not.toThrow();
    });
  });

  describe('Issue 3 — Continuous Simulation-Driven News Scheduler', () => {
    it('continues generating diverse, impactful news events across 180+ simulated days', () => {
      let economy = createInitialWorldEconomy('normal');
      let aiCore = createInitialState(1000, 'en-US', 'normal').aiCore;
      let totalPublished = 0;

      for (let day = 1; day <= 180; day++) {
        const res = processDailyNewsTick({
          economy,
          aiCore,
          currentDay: day,
          simEpochMs: day * 86_400_000,
        });
        economy = res.nextEconomy;
        if (res.nextAiCore) aiCore = res.nextAiCore;
        totalPublished += res.publishedEvents.length;
      }

      expect(totalPublished).toBeGreaterThan(20);
      expect(economy.news.publishedEvents.length).toBeGreaterThan(20);
      expect(economy.news.totalGeneratedCount).toBe(totalPublished);
      // Verify Day 14 model release landed cleanly and sorting does not crash
      expect(aiCore.models['aethermind_forge_5']?.officialName).toBe('Forge 5 Coder');
      expect(() => listCatalogModels(aiCore.models)).not.toThrow();
    });

    it('resumes ongoing news on an existing save stuck at 6 prior items without duplicating history', () => {
      let economy = createInitialWorldEconomy('normal');
      for (let day = 1; day <= 20; day++) {
        economy = processDailyNewsTick({
          economy,
          currentDay: day,
          simEpochMs: day * 86_400_000,
        }).nextEconomy;
      }
      // Simulate a legacy save stuck at exactly 6 events with no scheduler fields
      const legacyNews = { ...economy.news };
      legacyNews.publishedEvents = legacyNews.publishedEvents.slice(0, 6);
      delete (legacyNews as { lastEventDay?: number }).lastEventDay;
      delete (legacyNews as { nextEligibleEventDay?: number }).nextEligibleEventDay;
      delete (legacyNews as { templateLastTriggeredDay?: Record<string, number> }).templateLastTriggeredDay;

      let resumed = normalizeWorldEconomyOnLoad({ ...economy, news: legacyNews }, 'normal', 25);
      const priorIds = new Set(resumed.news.publishedEvents.map((e) => e.id));
      expect(priorIds.size).toBe(6);

      for (let day = 26; day <= 75; day++) {
        resumed = processDailyNewsTick({
          economy: resumed,
          currentDay: day,
          simEpochMs: day * 86_400_000,
        }).nextEconomy;
      }

      expect(resumed.news.publishedEvents.length).toBeGreaterThan(10);
      const uniqueIds = new Set(resumed.news.publishedEvents.map((e) => e.id));
      expect(uniqueIds.size).toBe(resumed.news.publishedEvents.length);
      for (const oldId of priorIds) {
        expect(uniqueIds.has(oldId)).toBe(true);
      }
    });
  });

  describe('Phase 4 — Cross-System Integration Flow', () => {
    it('completes Day 14 release -> AI catalog -> Research -> Naming -> News -> Save/Reload cleanly', () => {
      let state = createInitialState(1000, 'en-US', 'normal');
      state = { ...state, money: 5000 };
      let economy = state.economy!;
      let aiCore = state.aiCore;

      // Advance past Day 14 to trigger fictional model release news
      for (let day = 1; day <= 15; day++) {
        const res = processDailyNewsTick({
          economy,
          aiCore,
          currentDay: day,
          simEpochMs: state.gameClock.simEpochMs + day * 86_400_000,
        });
        economy = res.nextEconomy;
        if (res.nextAiCore) aiCore = res.nextAiCore;
      }

      expect(listCatalogModels(aiCore.models).some((m) => m.id === 'aethermind_forge_5')).toBe(true);

      // Start, complete, and name a Mobile App research report
      state = { ...state, economy, aiCore };
      const started = startMarketResearchAction(state, {
        productCategoryId: 'mobile_app',
        industryId: 'mobile_productivity',
        regionId: 'national_market',
        segmentId: 'individuals',
        depth: 'standard',
      });
      expect(started.ok).toBe(true);
      const startedReport = started.state.economy!.researchReports[0]!;
      const completed = buildCompletedMarketResearchReport({
        id: startedReport.id,
        economy: started.state.economy!,
        productCategoryId: 'mobile_app',
        industryId: 'mobile_productivity',
        regionId: 'national_market',
        segmentId: 'individuals',
        depth: 'standard',
        difficulty: 'normal',
        startedAtSimMs: state.gameClock.simEpochMs,
        completedAtSimMs: state.gameClock.simEpochMs + 3600_000,
        costUsd: startedReport.costUsd,
        durationSimMinutes: startedReport.durationSimMinutes,
      });
      const withCompleted = {
        ...started.state,
        economy: {
          ...started.state.economy!,
          researchReports: [completed],
        },
      };
      const named = confirmResearchProductNameAction(
        withCompleted,
        startedReport.id,
        'FlashStudy Mobile'
      );
      expect(named.ok).toBe(true);

      // Save & reload
      const reloaded = parseAndApplyOffline(JSON.stringify(named.state), Date.now())!;
      expect(reloaded).not.toBeNull();
      expect(() => listCatalogModels(reloaded.state.aiCore.models)).not.toThrow();

      // Advance 40 more days post-reload and confirm news keeps flowing
      let econAfter = reloaded.state.economy!;
      const countAtReload = econAfter.news.publishedEvents.length;
      for (let day = 16; day <= 55; day++) {
        econAfter = processDailyNewsTick({
          economy: econAfter,
          aiCore: reloaded.state.aiCore,
          currentDay: day,
          simEpochMs: state.gameClock.simEpochMs + day * 86_400_000,
        }).nextEconomy;
      }
      expect(econAfter.news.publishedEvents.length).toBeGreaterThan(countAtReload + 4);
    });
  });
});
