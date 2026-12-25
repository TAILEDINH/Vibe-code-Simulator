import { createInitialBankingSystemState } from './bankingEngine';
import { normalizeDifficulty } from './difficulty';
import { migrateAndRecoverEconomyState } from './economyDiagnostics';
import { createInitialMarketCellsAndCompetitors } from './marketCatalog';
import { createInitialTaxSystemState } from './taxEngine';
import type { DifficultyId, WorldEconomyState } from './types';

export const ECONOMY_SCHEMA_VERSION = 1;

export function createInitialWorldEconomy(
  difficulty: DifficultyId = 'normal',
  worldSeed = 20260601
): WorldEconomyState {
  const diff = normalizeDifficulty(difficulty);
  const { markets, competitors } = createInitialMarketCellsAndCompetitors();
  return {
    schemaVersion: ECONOMY_SCHEMA_VERSION,
    difficulty: diff,
    lastProcessedDay: 0,
    objective3CompletedAtSimMs: null,
    markets,
    competitors,
    researchReports: [],
    marketShareHistory: [],
    financialHistory: [],
    worldTimeline: [],
    news: {
      worldSeed,
      nextEventSeq: 1,
      publishedEvents: [],
      triggeredTemplateIds: [],
      activeEffects: [],
      economicEventVersion: 1,
      readEventIds: [],
      dismissedNotificationIds: [],
      lastViewedNewsCenterAtSimMs: null,
      lastEventDay: 0,
      lastMajorEventDay: -30,
      nextEligibleEventDay: 1,
      templateLastTriggeredDay: {},
      domainLastTriggeredDay: {},
      lastModelReleaseDay: 0,
      providerLastModelReleaseDay: {},
      pendingFollowUps: [],
      totalGeneratedCount: 0,
    },
    tax: createInitialTaxSystemState(diff),
    banking: createInitialBankingSystemState(),
    ownership: [
      {
        holderId: 'founder',
        holderName: 'Founder',
        holderType: 'founder',
        ownershipPct: 100,
        investedCapitalUsd: 0,
        acquiredAtDay: 0,
      },
    ],
    aiPriceMultiplier: 1.0,
    nextReportSeq: 1,
  };
}

/**
 * Ensures any legacy or partial save receives a valid, deterministic `WorldEconomyState`
 * without altering player cash, completed Academy lessons, or inventing research reports.
 */
export function normalizeWorldEconomyOnLoad(
  raw: WorldEconomyState | undefined | null,
  fallbackDifficulty: DifficultyId = 'normal',
  currentDay = 0
): WorldEconomyState {
  const diff = normalizeDifficulty(raw?.difficulty ?? fallbackDifficulty);
  const base = createInitialWorldEconomy(diff);
  if (!raw || typeof raw !== 'object') {
    return {
      ...base,
      lastProcessedDay: Math.max(0, currentDay),
    };
  }
  const merged: WorldEconomyState = {
    ...base,
    ...raw,
    schemaVersion: ECONOMY_SCHEMA_VERSION,
    difficulty: diff,
    markets: {
      ...base.markets,
      ...(raw.markets ?? {}),
    },
    competitors: {
      ...base.competitors,
      ...(raw.competitors ?? {}),
    },
    researchReports: Array.isArray(raw.researchReports)
      ? raw.researchReports.map((r) => {
          if (!r || typeof r !== 'object') return r;
          const isLegacyV1 = (r.reportVersion ?? 1) < 2 && !r.financialOpportunity;
          const invalidGameIndustry =
            r.productCategoryId === 'game' &&
            r.industryId !== 'game_industry' &&
            ['website_dev_services', 'mobile_productivity', 'edtech'].includes(r.industryId);
          return {
            ...r,
            ...(isLegacyV1 && r.legacyUnverifiedUnits === undefined ? { legacyUnverifiedUnits: true } : {}),
            ...(invalidGameIndustry ? { needsReclassification: true } : {}),
          };
        })
      : [],
    marketShareHistory: Array.isArray(raw.marketShareHistory)
      ? raw.marketShareHistory.filter((h) => h && typeof h === 'object' && typeof h.id === 'string')
      : [],
    financialHistory: Array.isArray(raw.financialHistory)
      ? raw.financialHistory.filter((h) => h && typeof h === 'object' && typeof h.id === 'string')
      : [],
    worldTimeline: Array.isArray(raw.worldTimeline)
      ? raw.worldTimeline.filter((t) => t && typeof t === 'object' && typeof t.id === 'string')
      : [],
    news: (() => {
      const pubEvents = Array.isArray(raw.news?.publishedEvents) ? raw.news.publishedEvents : [];
      const maxPubDay = pubEvents.reduce((m, e) => (typeof e?.publishedDay === 'number' && e.publishedDay > m ? e.publishedDay : m), 0);
      const maxMajorDay = pubEvents.reduce(
        (m, e) => (e?.severity === 'major' && typeof e?.publishedDay === 'number' && e.publishedDay > m ? e.publishedDay : m),
        -30
      );
      const lastEventDay =
        typeof raw.news?.lastEventDay === 'number' && Number.isFinite(raw.news.lastEventDay)
          ? raw.news.lastEventDay
          : maxPubDay;
      const lastMajorEventDay =
        typeof raw.news?.lastMajorEventDay === 'number' && Number.isFinite(raw.news.lastMajorEventDay)
          ? raw.news.lastMajorEventDay
          : maxMajorDay;
      const rawNextEligible =
        typeof raw.news?.nextEligibleEventDay === 'number' && Number.isFinite(raw.news.nextEligibleEventDay)
          ? raw.news.nextEligibleEventDay
          : Math.max(currentDay + 1, lastEventDay + 3);
      return {
        ...base.news,
        ...(raw.news ?? {}),
        publishedEvents: pubEvents,
        triggeredTemplateIds: Array.isArray(raw.news?.triggeredTemplateIds)
          ? raw.news.triggeredTemplateIds
          : [],
        activeEffects: Array.isArray(raw.news?.activeEffects) ? raw.news.activeEffects : [],
        readEventIds: Array.isArray(raw.news?.readEventIds) ? raw.news.readEventIds : [],
        dismissedNotificationIds: Array.isArray(raw.news?.dismissedNotificationIds)
          ? raw.news.dismissedNotificationIds
          : [],
        lastViewedNewsCenterAtSimMs:
          typeof raw.news?.lastViewedNewsCenterAtSimMs === 'number'
            ? raw.news.lastViewedNewsCenterAtSimMs
            : null,
        lastEventDay,
        lastMajorEventDay,
        nextEligibleEventDay: rawNextEligible,
        templateLastTriggeredDay:
          raw.news?.templateLastTriggeredDay && typeof raw.news.templateLastTriggeredDay === 'object'
            ? { ...raw.news.templateLastTriggeredDay }
            : {},
        domainLastTriggeredDay:
          raw.news?.domainLastTriggeredDay && typeof raw.news.domainLastTriggeredDay === 'object'
            ? { ...raw.news.domainLastTriggeredDay }
            : {},
        lastModelReleaseDay:
          typeof raw.news?.lastModelReleaseDay === 'number' && Number.isFinite(raw.news.lastModelReleaseDay)
            ? raw.news.lastModelReleaseDay
            : 0,
        providerLastModelReleaseDay:
          raw.news?.providerLastModelReleaseDay && typeof raw.news.providerLastModelReleaseDay === 'object'
            ? { ...raw.news.providerLastModelReleaseDay }
            : {},
        pendingFollowUps: Array.isArray(raw.news?.pendingFollowUps)
          ? raw.news.pendingFollowUps.filter((f) => f && typeof f === 'object' && typeof f.archetypeId === 'string')
          : [],
        totalGeneratedCount: Math.max(
          typeof raw.news?.totalGeneratedCount === 'number' && Number.isFinite(raw.news.totalGeneratedCount)
            ? raw.news.totalGeneratedCount
            : 0,
          pubEvents.length
        ),
      };
    })(),
    tax: {
      ...base.tax,
      ...(raw.tax ?? {}),
      processedLedgerTxIds: Array.isArray(raw.tax?.processedLedgerTxIds)
        ? raw.tax.processedLedgerTxIds
        : [],
      history: Array.isArray(raw.tax?.history) ? raw.tax.history : [],
    },
    banking: {
      ...base.banking,
      ...(raw.banking ?? {}),
      banks: {
        ...base.banking.banks,
        ...(raw.banking?.banks ?? {}),
      },
      loans: Array.isArray(raw.banking?.loans) ? raw.banking.loans : [],
      collateralRegistry: raw.banking?.collateralRegistry ?? {},
      creditHistory: Array.isArray(raw.banking?.creditHistory) ? raw.banking.creditHistory : [],
    },
    ownership:
      Array.isArray(raw.ownership) && raw.ownership.length > 0 ? raw.ownership : base.ownership,
    aiPriceMultiplier:
      typeof raw.aiPriceMultiplier === 'number' && Number.isFinite(raw.aiPriceMultiplier)
        ? raw.aiPriceMultiplier
        : 1.0,
    nextReportSeq:
      typeof raw.nextReportSeq === 'number' && Number.isFinite(raw.nextReportSeq)
        ? raw.nextReportSeq
        : 1,
  };
  return migrateAndRecoverEconomyState(merged, currentDay);
}
