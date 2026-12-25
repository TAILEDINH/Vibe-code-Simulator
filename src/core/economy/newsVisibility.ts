import type { GameState } from '../../types/game';
import { INDUSTRY_BY_ID, resolveDefaultMarketForCategory } from './marketCatalog';
import {
  TOP_LEVEL_NEWS_CATEGORIES,
  resolveTopLevelNewsCategory,
} from './newsCategoryConfig';
import { NEWS_TEMPLATES } from './newsEngine';
import type {
  NewsCategory,
  NewsEffectSpec,
  NewsPriority,
  PublishedNewsEvent,
  TopLevelNewsCategoryId,
} from './types';

export type NewsFilterGroupId =
  | 'all'
  | TopLevelNewsCategoryId
  | 'ai_tech'
  | 'provider_industry'
  | 'market_industry'
  | 'business_competition'
  | 'economy'
  | 'regulation'
  | 'security'
  | 'banking';

export interface NewsFilterGroupMeta {
  id: NewsFilterGroupId;
  labelEn: string;
  labelVi: string;
  categories: NewsCategory[];
  topCategoryId?: TopLevelNewsCategoryId;
  tokenVar?: string;
  bgTokenVar?: string;
  borderTokenVar?: string;
}

export const NEWS_FILTER_GROUPS: readonly NewsFilterGroupMeta[] = [
  { id: 'all', labelEn: 'All', labelVi: 'Tất cả', categories: [] },
  ...TOP_LEVEL_NEWS_CATEGORIES.map((cfg) => ({
    id: cfg.id as NewsFilterGroupId,
    labelEn: cfg.labelEn,
    labelVi: cfg.labelVi,
    categories: cfg.legacyCategories,
    topCategoryId: cfg.id,
    tokenVar: cfg.tokenVar,
    bgTokenVar: cfg.bgTokenVar,
    borderTokenVar: cfg.borderTokenVar,
  })),
] as const;

export function getNewsCategoryMeta(
  category: NewsCategory,
  isVi: boolean,
  explicitTopId?: TopLevelNewsCategoryId
): {
  topCategoryId: TopLevelNewsCategoryId;
  label: string;
  tokenVar: string;
  bgTokenVar: string;
  borderTokenVar: string;
  accentHexLight: string;
  accentHexDark: string;
} {
  const cfg = resolveTopLevelNewsCategory(category, explicitTopId);
  return {
    topCategoryId: cfg.id,
    label: isVi ? cfg.labelVi : cfg.labelEn,
    tokenVar: cfg.tokenVar,
    bgTokenVar: cfg.bgTokenVar,
    borderTokenVar: cfg.borderTokenVar,
    accentHexLight: cfg.accentHexLight,
    accentHexDark: cfg.accentHexDark,
  };
}

export function eventMatchesFilterGroup(
  event: PublishedNewsEvent,
  groupId: NewsFilterGroupId
): boolean {
  if (groupId === 'all') return true;
  const resolved = resolveTopLevelNewsCategory(event.category, event.topCategoryId);
  if (resolved.id === groupId) return true;
  const group = NEWS_FILTER_GROUPS.find((g) => g.id === groupId);
  if (group && group.categories.includes(event.category)) return true;
  return false;
}

/**
 * Resolves exact configured effects for a published event (snapshot first, template fallback).
 */
export function getResolvedEventEffects(event: PublishedNewsEvent): NewsEffectSpec[] {
  if (Array.isArray(event.effects) && event.effects.length > 0) {
    return event.effects;
  }
  const tpl = NEWS_TEMPLATES.find((t) => t.id === event.templateId);
  return tpl ? tpl.effects : [];
}

export interface FormattedNewsEffectLine {
  label: string;
  durationTag: string;
  tone: 'positive' | 'negative' | 'neutral';
}

export function formatEventEffectLines(
  event: PublishedNewsEvent,
  isVi: boolean
): FormattedNewsEffectLine[] {
  const effects = getResolvedEventEffects(event);
  return effects.map((eff) => {
    const sign = eff.deltaValue >= 0 ? '+' : '';
    const isTemp = eff.mode === 'temporary' || eff.mode === 'decaying';
    const endDay =
      isTemp && eff.durationDays ? event.publishedDay + eff.durationDays : event.expiresAtDay;
    const durationTag =
      eff.mode === 'permanent'
        ? isVi ? 'Vĩnh viễn' : 'Permanent'
        : eff.mode === 'immediate'
        ? isVi ? 'Tức thời' : 'Immediate'
        : endDay !== null
        ? isVi ? `Tạm thời · Hết Ngày ${endDay}` : `Temporary · Ends D${endDay}`
        : isVi ? 'Tạm thời' : 'Temporary';

    switch (eff.targetType) {
      case 'market_demand':
        return {
          label: `${isVi ? 'Nhu cầu thị trường' : 'Market Demand'} ${sign}${Math.round(eff.deltaValue * 100)}%`,
          durationTag,
          tone: eff.deltaValue >= 0 ? 'positive' : 'negative',
        };
      case 'market_capacity':
        return {
          label: `${isVi ? 'Quy mô tập khách hàng' : 'Market Pool'} ${sign}${Math.round(eff.deltaValue * 100)}%`,
          durationTag,
          tone: eff.deltaValue >= 0 ? 'positive' : 'negative',
        };
      case 'quality_expectation':
        return {
          label: `${isVi ? 'Kỳ vọng chất lượng' : 'Quality Expectation'} ${sign}${eff.deltaValue}`,
          durationTag,
          tone: 'neutral',
        };
      case 'regulatory_floor':
        return {
          label: `${isVi ? 'Chuẩn tuân thủ quy định' : 'Compliance Floor'} ${sign}${eff.deltaValue}`,
          durationTag,
          tone: 'neutral',
        };
      case 'competitor_strength':
        return {
          label: `${isVi ? 'Sức mạnh đối thủ' : 'Competitor Capability'} ${sign}${eff.deltaValue}`,
          durationTag,
          tone: 'negative',
        };
      case 'ai_model_release':
        return {
          label: `${isVi ? 'Mô hình AI mới' : 'New AI Model'}: ${String(eff.payload?.modelId ?? eff.targetIds?.[0] ?? 'new_model')}`,
          durationTag,
          tone: 'positive',
        };
      case 'ai_price_multiplier':
        return {
          label: `${isVi ? 'Giá API AI' : 'AI API Pricing'} ${sign}${Math.round(eff.deltaValue * 100)}%`,
          durationTag,
          tone: eff.deltaValue <= 0 ? 'positive' : 'negative',
        };
      case 'bank_base_rate_bps':
        return {
          label: `${isVi ? 'Lãi suất cơ bản' : 'Benchmark Rate'} ${sign}${(eff.deltaValue / 100).toFixed(2)}%`,
          durationTag,
          tone: eff.deltaValue <= 0 ? 'positive' : 'negative',
        };
      case 'bank_liquidity_mult':
        return {
          label: `${isVi ? 'Thanh khoản ngân hàng' : 'Bank Liquidity'} ${sign}${Math.round(eff.deltaValue * 100)}%`,
          durationTag,
          tone: eff.deltaValue >= 0 ? 'positive' : 'negative',
        };
    }
  });
}

export interface EvaluatedNewsEvent {
  event: PublishedNewsEvent;
  priority: NewsPriority;
  relevanceScore: number;
  isRelevantToPlayer: boolean;
  isRead: boolean;
  isDismissed: boolean;
  primaryAffectedEn: string;
  primaryAffectedVi: string;
  primaryImpactEn: string;
  primaryImpactVi: string;
}

export function getPlayerActiveIndustryIds(state: GameState): Set<string> {
  const ids = new Set<string>();
  for (const prod of state.productRegistry ?? []) {
    if (prod.currentStatus === 'archived') continue;
    ids.add(resolveDefaultMarketForCategory(prod.productType).industryId);
  }
  for (const proj of state.studioProjects ?? []) {
    if (proj.state === 'cancelled' || proj.state === 'failed') continue;
    ids.add(resolveDefaultMarketForCategory(proj.category).industryId);
  }
  for (const rep of state.economy?.researchReports ?? []) {
    if (rep.status === 'completed') ids.add(rep.industryId);
  }
  return ids;
}

/**
 * Evaluates event priority & relevance from actual player operations, AI usage,
 * loans, and financial risk. Zero decorative guesswork.
 */
export function evaluateNewsRelevance(
  event: PublishedNewsEvent,
  state: GameState
): EvaluatedNewsEvent {
  const readSet = new Set(state.economy?.news.readEventIds ?? []);
  const dismissedSet = new Set(state.economy?.news.dismissedNotificationIds ?? []);
  const activeIndustries = getPlayerActiveIndustryIds(state);

  const hitsPlayerIndustry = event.affectedIndustryIds.some((id) => activeIndustries.has(id));
  const hasFloatingLoan = Boolean(
    state.economy?.banking.loans.some((l) => l.status === 'active' && l.rateType === 'floating')
  );
  const hitsPlayerBanking = event.category === 'banking' && hasFloatingLoan;
  const hitsPlayerAi =
    (event.category === 'ai_tech' || event.category === 'provider_industry') &&
    (state.aiPlanId !== 'none' || Object.keys(state.aiCore?.accounts ?? {}).length > 0);
  const isRelevantToPlayer = hitsPlayerIndustry || hitsPlayerBanking || hitsPlayerAi;

  let relevanceScore = 0;
  if (event.severity === 'major') relevanceScore += 60;
  else if (event.severity === 'moderate') relevanceScore += 30;
  else relevanceScore += 10;

  if (hitsPlayerIndustry) relevanceScore += 50;
  if (hitsPlayerBanking) relevanceScore += 45;
  if (hitsPlayerAi) relevanceScore += 25;
  if (state.money < 0 && event.category === 'economy') relevanceScore += 20;

  let priority: NewsPriority;
  if (
    event.severity === 'major' ||
    (event.severity === 'moderate' && (hitsPlayerIndustry || hitsPlayerBanking))
  ) {
    priority = 'breaking';
  } else if (event.severity === 'moderate' || hitsPlayerIndustry || hitsPlayerBanking) {
    priority = 'regular';
  } else {
    priority = 'minor';
  }

  const firstInd = event.affectedIndustryIds[0];
  const indMeta = firstInd ? INDUSTRY_BY_ID[firstInd] : undefined;
  const primaryAffectedEn = indMeta?.nameEn ?? getNewsCategoryMeta(event.category, false).label;
  const primaryAffectedVi = indMeta?.nameVi ?? getNewsCategoryMeta(event.category, true).label;

  const linesEn = formatEventEffectLines(event, false);
  const linesVi = formatEventEffectLines(event, true);
  const primaryImpactEn = linesEn[0]?.label ?? event.impactTags[0] ?? 'World Update';
  const primaryImpactVi = linesVi[0]?.label ?? event.impactTags[0] ?? 'Cập nhật thế giới';

  return {
    event,
    priority,
    relevanceScore,
    isRelevantToPlayer,
    isRead: readSet.has(event.id),
    isDismissed: dismissedSet.has(event.id),
    primaryAffectedEn,
    primaryAffectedVi,
    primaryImpactEn,
    primaryImpactVi,
  };
}

export function getUnreadNewsCount(state: GameState): number {
  const events = state.economy?.news.publishedEvents ?? [];
  const readSet = new Set(state.economy?.news.readEventIds ?? []);
  return events.filter((e) => !readSet.has(e.id)).length;
}

export function getPendingBreakingNewsQueue(state: GameState): EvaluatedNewsEvent[] {
  const events = state.economy?.news.publishedEvents ?? [];
  return events
    .map((ev) => evaluateNewsRelevance(ev, state))
    .filter((item) => item.priority === 'breaking' && !item.isRead && !item.isDismissed)
    .sort((a, b) => {
      if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
      return b.event.publishedAtSimMs - a.event.publishedAtSimMs;
    });
}

export function selectMarketBriefingEvent(state: GameState): EvaluatedNewsEvent | null {
  const events = state.economy?.news.publishedEvents ?? [];
  if (events.length === 0) return null;
  const evaluated = events.map((ev) => evaluateNewsRelevance(ev, state));
  // Strictly pick the newest published event (tie-break by relevance score, then ID).
  // Never backfill older historical articles once the player dismisses the latest notification.
  evaluated.sort((a, b) => {
    if (b.event.publishedAtSimMs !== a.event.publishedAtSimMs) {
      return b.event.publishedAtSimMs - a.event.publishedAtSimMs;
    }
    if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
    return b.event.id.localeCompare(a.event.id);
  });
  const latest = evaluated[0];
  if (!latest || latest.isDismissed) return null;
  return latest;
}
