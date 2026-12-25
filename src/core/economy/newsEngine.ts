import newsTemplatesData from '../../../game-data/news/templates.json';
import fictionalModelsData from '../../../game-data/models/fictional-models.json';
import { normalizeCoreModelSpec } from '../ai/modelCatalog';
import { evaluateReplacementsForNewRelease } from '../ai/modelLifecycle';
import type { AiCoreState, CoreModelSpec } from '../ai/types';
import { enforceMarketPoolConservation } from './marketEngine';
import { markResearchReportsStaleForMarkets } from './marketResearch';
import { EXPANDED_NEWS_ARCHETYPES } from './newsCatalogExpanded';
import { WORLD_NEWS_ARCHETYPES, type WorldNewsArchetypeSpec } from './newsCatalogWorld';
import { resolveTopLevelNewsCategory } from './newsCategoryConfig';
import type {
  ActiveNewsEffect,
  MarketCellState,
  NewsArticleFormat,
  NewsEventTemplate,
  PendingFollowUpEvent,
  PublishedNewsEvent,
  TopLevelNewsCategoryId,
  WorldEconomyState,
  WorldTimelineCategory,
  WorldTimelineEntry,
} from './types';

export interface UnifiedNewsArchetypeItem {
  id: string;
  domain: string;
  topCategoryId: TopLevelNewsCategoryId;
  category: NewsEventTemplate['category'];
  severity: NewsEventTemplate['severity'];
  cooldownDays: number;
  headlineEn: string;
  headlineVi: string;
  summaryEn: string;
  summaryVi: string;
  bodyEn?: string;
  bodyVi?: string;
  subcategoryEn?: string;
  subcategoryVi?: string;
  articleFormat?: NewsArticleFormat;
  sourceName: string;
  relatedOrganizations?: string[];
  affectedIndustryIds: string[];
  affectedRegionIds: string[];
  durationDays?: number;
  effects: NewsEventTemplate['effects'];
  marksReportsStale?: boolean;
  followUpArchetypeId?: string;
  followUpDelayDays?: number;
}

export const ALL_WORLD_NEWS_ARCHETYPES: readonly UnifiedNewsArchetypeItem[] = [
  ...WORLD_NEWS_ARCHETYPES,
  ...EXPANDED_NEWS_ARCHETYPES.map((a) => ({
    ...a,
    topCategoryId: resolveTopLevelNewsCategory(a.category).id,
    affectedRegionIds: [],
    articleFormat: (a.severity === 'major' ? 'breaking_report' : 'economic_briefing') as NewsArticleFormat,
  })),
];

const ARCHETYPE_BY_ID: Record<string, UnifiedNewsArchetypeItem> = Object.fromEntries(
  ALL_WORLD_NEWS_ARCHETYPES.map((a) => [a.id, a])
);
export { WORLD_NEWS_ARCHETYPES };
export type { WorldNewsArchetypeSpec };

export const NEWS_TEMPLATES: readonly NewsEventTemplate[] =
  newsTemplatesData.templates as NewsEventTemplate[];

interface FictionalReleaseModelSpec {
  id: string;
  providerId: string;
  displayName: string;
  version: string;
  releaseDay: number;
  tier?: string;
  specialty?: string;
  eligibleTiers?: string[];
  codingScore: number;
  reasoningScore: number;
  designScore: number;
  refactoringScore?: number;
  speedScore: number;
  reliabilityScore: number;
  contextWindow: number;
  maxOutputTokens: number;
  inputPricePer1M: number;
  cachedInputPricePer1M?: number;
  outputPricePer1M: number;
  supportedModalities?: string[];
  supportedTasks?: string[];
}

export const FICTIONAL_RELEASE_MODELS: Record<string, FictionalReleaseModelSpec> = Object.fromEntries(
  (fictionalModelsData.models as FictionalReleaseModelSpec[]).map((m) => [m.id, m])
);

function deterministicUnitFloat(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function resolveAffectedMarketIds(
  economy: WorldEconomyState,
  template: NewsEventTemplate,
  targetIds?: string[]
): string[] {
  const indFilter = new Set(
    targetIds && targetIds.length > 0 ? targetIds : template.affectedIndustryIds
  );
  const regFilter = new Set(template.affectedRegionIds);
  const segFilter = new Set(template.affectedSegmentIds);

  const matched: string[] = [];
  for (const cell of Object.values(economy.markets)) {
    const indOk = indFilter.size === 0 || indFilter.has(cell.industryId) || indFilter.has(cell.marketId);
    const regOk = regFilter.size === 0 || regFilter.has(cell.regionId);
    const segOk = segFilter.size === 0 || segFilter.has(cell.segmentId);
    if (indOk && regOk && segOk) matched.push(cell.marketId);
  }
  return matched;
}

function buildImpactTags(template: NewsEventTemplate): string[] {
  const tags: string[] = [];
  for (const eff of template.effects) {
    const sign = eff.deltaValue >= 0 ? '+' : '';
    switch (eff.targetType) {
      case 'market_demand':
        tags.push(`Demand ${sign}${Math.round(eff.deltaValue * 100)}%`);
        break;
      case 'market_capacity':
        tags.push(`Pool ${sign}${Math.round(eff.deltaValue * 100)}%`);
        break;
      case 'quality_expectation':
        tags.push(`Quality Floor ${sign}${eff.deltaValue}`);
        break;
      case 'regulatory_floor':
        tags.push(`Compliance ${sign}${eff.deltaValue}`);
        break;
      case 'competitor_strength':
        tags.push(`Rivals ${sign}${eff.deltaValue}`);
        break;
      case 'ai_model_release':
        tags.push('New AI Model');
        break;
      case 'ai_price_multiplier':
        tags.push(`AI Price ${sign}${Math.round(eff.deltaValue * 100)}%`);
        break;
      case 'bank_base_rate_bps':
        tags.push(`Rate ${sign}${(eff.deltaValue / 100).toFixed(2)}%`);
        break;
      case 'bank_liquidity_mult':
        tags.push(`Liquidity ${sign}${Math.round(eff.deltaValue * 100)}%`);
        break;
    }
  }
  return tags;
}

export function applyAiModelReleaseToCore(
  aiCore: AiCoreState | undefined,
  modelId: string,
  releaseDayOverride?: number
): AiCoreState | undefined {
  if (!aiCore) return aiCore;
  const spec = FICTIONAL_RELEASE_MODELS[modelId];
  if (!spec) return aiCore;
  if (aiCore.models[spec.id]) return aiCore;
  const actualReleaseDay = releaseDayOverride ?? spec.releaseDay;

  const slug = spec.displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const newModel: CoreModelSpec | null = normalizeCoreModelSpec(
    {
      id: spec.id,
      officialName: spec.displayName,
      originId: spec.providerId,
      developerId: spec.providerId,
      family: spec.displayName.split(/\s+/)[0] ?? 'Forge',
      displaySlug: `${spec.providerId}/${slug}`,
      apiIdentifier: slug,
      version: spec.version,
      lifecycleStatus: 'active',
      contextWindow: spec.contextWindow,
      maxOutputTokens: spec.maxOutputTokens,
      available: true,
      rpmLimit: 120,
      tpmLimit: 250_000,
      supportedEndpoints: ['chat', 'tools'],
      capabilities: {
        speed: spec.speedScore,
        coding: spec.codingScore,
        reasoning: spec.reasoningScore,
        writing: spec.designScore,
        research: Math.round((spec.reasoningScore + spec.codingScore) / 2),
        vision: true,
        audio: false,
        toolCalling: true,
        structuredOutput: true,
      },
      pricing: {
        pricingVersion: 'game-ref-2026-12',
        pricingStatus: 'simulated_reference',
        currency: 'USD',
        standardInputPerMillion: spec.inputPricePer1M,
        cachedInputPerMillion:
          spec.cachedInputPricePer1M ?? Math.round(spec.inputPricePer1M * 0.25 * 1000) / 1000,
        cacheWritePerMillion: Math.round(spec.inputPricePer1M * 1.25 * 1000) / 1000,
        outputPerMillion: spec.outputPricePer1M,
        reasoningPerMillion: 0,
        perToolCallCharge: 0,
        cachedIsSubsetOfInput: true,
        billReasoningSeparately: false,
      },
      lastVerifiedDate: '2026-12-06',
      sourceReference: 'Vibe Code Simulator Dynamic News Model Release',
    },
    spec.id
  );
  if (!newModel) return aiCore;

  // Automatically entitle compatible active accounts & subscriptions so the released model is genuinely selectable!
  const eligibleTiers = new Set((spec.eligibleTiers ?? ['pro', 'max', 'api']).map((t) => t.toLowerCase()));
  const tierFromPlan = (planStr: string): string => {
    const p = planStr.toLowerCase();
    if (p.includes('api') || p.includes('payg')) return 'api';
    if (p.includes('max') || p.includes('ultra') || p.includes('enterprise')) return 'max';
    if (p.includes('pro') || p.includes('team')) return 'pro';
    if (p.includes('plus')) return 'plus';
    if (p.includes('starter') || p.includes('free')) return 'starter';
    return 'pro';
  };
  const nextAccounts = { ...(aiCore.accounts ?? {}) };
  for (const [acctId, acct] of Object.entries(nextAccounts)) {
    const providerMatches =
      acct.providerId === spec.providerId ||
      acct.providerId === 'openrouter';
    const isApi =
      acct.budget?.billingModel === 'pay_as_you_go_api' ||
      acct.providerBillingModel === 'pay_as_you_go' ||
      acct.providerBillingModel === 'prepaid_usage';
    const acctTier = tierFromPlan(String(acct.planKey ?? acct.planId ?? ''));
    const tierMatches = isApi || eligibleTiers.has(acctTier);
    if (!providerMatches || !tierMatches) continue;
    const prevAllowed = acct.allowedModelIds ?? [];
    if (!prevAllowed.includes(spec.id)) {
      nextAccounts[acctId] = {
        ...acct,
        allowedModelIds: [...prevAllowed, spec.id],
      };
    }
  }

  const nextSubscriptions = { ...(aiCore.subscriptions ?? {}) };
  for (const [subId, sub] of Object.entries(nextSubscriptions)) {
    const providerMatches =
      sub.providerId === spec.providerId ||
      sub.providerId === 'openrouter';
    const subAny = sub as { planKey?: string; planId?: string; billingModel?: string };
    const isApi = subAny.billingModel === 'pay_as_you_go_api';
    const subTier = tierFromPlan(String(subAny.planKey ?? subAny.planId ?? ''));
    const tierMatches = isApi || eligibleTiers.has(subTier);
    if (!providerMatches || !tierMatches) continue;
    const prevAllowed = sub.entitlements?.allowedModelIds ?? [];
    if (!prevAllowed.includes(spec.id)) {
      nextSubscriptions[subId] = {
        ...sub,
        entitlements: {
          ...sub.entitlements,
          allowedModelIds: [...prevAllowed, spec.id],
        },
      };
    }
  }

  const registeredCore: AiCoreState = {
    ...aiCore,
    models: {
      ...aiCore.models,
      [spec.id]: {
        ...newModel,
        catalogLifecycle: 'active',
        releaseDay: actualReleaseDay,
      },
    },
    modelLifecycle: {
      ...(aiCore.modelLifecycle ?? {}),
      [spec.id]: {
        modelId: spec.id,
        state: 'active',
        releaseDay: actualReleaseDay,
        deprecatedAtDay: null,
        archivedAtDay: null,
        restoredAtDay: null,
        recommendedSuccessorId: null,
      },
    },
    accounts: nextAccounts,
    subscriptions: nextSubscriptions,
  };
  // Evaluate credible same-provider replacement candidates (marks Deprecated; never auto-archives!)
  return evaluateReplacementsForNewRelease(registeredCore, spec.id, actualReleaseDay);
}

interface DynamicNewsArchetype {
  id: string;
  cooldownDays: number;
  isMajor?: boolean;
  build: (ctx: {
    economy: WorldEconomyState;
    currentDay: number;
    seed: number;
    markets: MarketCellState[];
  }) => NewsEventTemplate | null;
}

const REGION_LABEL_EN: Record<string, string> = {
  local_area: 'Local Market',
  national_market: 'National Market',
  global_market: 'Global Market',
};

const REGION_LABEL_VI: Record<string, string> = {
  local_area: 'Thị trường nội địa',
  national_market: 'Thị trường quốc gia',
  global_market: 'Thị trường toàn cầu',
};

const INDUSTRY_LABEL_EN: Record<string, string> = {
  saas_productivity: 'Productivity Software',
  ecommerce: 'E-Commerce',
  fintech: 'FinTech',
  edtech: 'EdTech',
  healthtech: 'HealthTech',
  gaming: 'Gaming',
  creator_media: 'Creator Media',
  developer_tools: 'Developer Tools',
  marketing_tech: 'Marketing Tech',
  data_analytics: 'Data Analytics',
};

const INDUSTRY_LABEL_VI: Record<string, string> = {
  saas_productivity: 'Phần mềm năng suất',
  ecommerce: 'Thương mại điện tử',
  fintech: 'Tài chính số',
  edtech: 'Giáo dục số',
  healthtech: 'Y tế số',
  gaming: 'Trò chơi điện tử',
  creator_media: 'Nội dung sáng tạo',
  developer_tools: 'Công cụ lập trình',
  marketing_tech: 'Công nghệ tiếp thị',
  data_analytics: 'Phân tích dữ liệu',
};

function pickBySeed<T>(items: T[], seed: number): T | null {
  if (items.length === 0) return null;
  const idx = Math.floor(deterministicUnitFloat(seed) * items.length) % items.length;
  return items[idx] ?? items[0] ?? null;
}

function getIndEn(id: string): string {
  return INDUSTRY_LABEL_EN[id] ?? id.replace(/_/g, ' ');
}

function getIndVi(id: string): string {
  return INDUSTRY_LABEL_VI[id] ?? id.replace(/_/g, ' ');
}

const DYNAMIC_NEWS_ARCHETYPES: readonly DynamicNewsArchetype[] = [
  {
    id: 'dyn_market_demand_surge',
    cooldownDays: 28,
    build: ({ markets, seed }) => {
      const cell = pickBySeed(markets, seed + 11);
      if (!cell) return null;
      const pct = 8 + Math.floor(deterministicUnitFloat(seed + 13) * 8);
      const dur = 21 + Math.floor(deterministicUnitFloat(seed + 17) * 14);
      const indEn = getIndEn(cell.industryId);
      const indVi = getIndVi(cell.industryId);
      const regEn = REGION_LABEL_EN[cell.regionId] ?? cell.regionId;
      const regVi = REGION_LABEL_VI[cell.regionId] ?? cell.regionId;
      return {
        id: 'dyn_market_demand_surge',
        category: 'customer_trends',
        severity: 'moderate',
        headlineEn: `Rising buyer demand lifts ${indEn} in ${regEn} (+${pct}%)`,
        headlineVi: `Nhu cầu mua tăng mạnh ở ngành ${indVi} tại ${regVi} (+${pct}%)`,
        summaryEn: `Fresh buyer surveys show stronger purchasing intent across ${indEn} in ${regEn} for the next ${dur} days.`,
        summaryVi: `Khảo sát mới cho thấy nhu cầu chi tiêu ở ngành ${indVi} (${regVi}) tăng lên trong ${dur} ngày tới.`,
        sourceName: 'Meridian Market Pulse',
        triggerType: 'random',
        affectedIndustryIds: [cell.industryId],
        affectedRegionIds: [cell.regionId],
        affectedSegmentIds: [cell.segmentId],
        marksReportsStale: true,
        effects: [
          {
            targetType: 'market_demand',
            mode: 'temporary',
            durationDays: dur,
            deltaValue: Math.round((pct / 100) * 100) / 100,
            targetIds: [cell.marketId],
          },
        ],
      };
    },
  },
  {
    id: 'dyn_market_cooling',
    cooldownDays: 32,
    build: ({ markets, seed }) => {
      const warm = markets.filter((m) => m.activeDemandIndex >= 0.9);
      const cell = pickBySeed(warm.length > 0 ? warm : markets, seed + 23);
      if (!cell) return null;
      const pct = 6 + Math.floor(deterministicUnitFloat(seed + 29) * 6);
      const dur = 18 + Math.floor(deterministicUnitFloat(seed + 31) * 10);
      const indEn = getIndEn(cell.industryId);
      const indVi = getIndVi(cell.industryId);
      return {
        id: 'dyn_market_cooling',
        category: 'economy',
        severity: 'minor',
        headlineEn: `Seasonal budget caution cools ${indEn} spending (-${pct}%)`,
        headlineVi: `Tâm lý thận trọng chi tiêu làm hạ nhiệt ngành ${indVi} (-${pct}%)`,
        summaryEn: `Buyers in ${indEn} are delaying discretionary software upgrades temporarily before the next buying cycle.`,
        summaryVi: `Khách hàng ngành ${indVi} tạm hoãn nâng cấp phần mềm không thiết yếu trước chu kỳ ngân sách tiếp theo.`,
        sourceName: 'Civic Commerce Wire',
        triggerType: 'random',
        affectedIndustryIds: [cell.industryId],
        affectedRegionIds: [cell.regionId],
        affectedSegmentIds: [cell.segmentId],
        effects: [
          {
            targetType: 'market_demand',
            mode: 'temporary',
            durationDays: dur,
            deltaValue: -Math.round((pct / 100) * 100) / 100,
            targetIds: [cell.marketId],
          },
        ],
      };
    },
  },
  {
    id: 'dyn_competitor_product_launch',
    cooldownDays: 30,
    build: ({ economy, markets, seed }) => {
      const comps = Object.values(economy.competitors);
      const comp = pickBySeed(comps, seed + 41);
      if (!comp) return null;
      const compIndId = comp.targetMarketIds[0]?.split('::')[0] ?? markets[0]?.industryId ?? 'saas_productivity';
      const bump = 2 + Math.floor(deterministicUnitFloat(seed + 43) * 2);
      const indEn = getIndEn(compIndId);
      const indVi = getIndVi(compIndId);
      return {
        id: 'dyn_competitor_product_launch',
        category: 'market_competition',
        severity: 'moderate',
        headlineEn: `${comp.name} ships major feature update in ${indEn}`,
        headlineVi: `${comp.name} tung bản cập nhật tính năng lớn ở ngành ${indVi}`,
        summaryEn: `Rival studio ${comp.name} raised product quality benchmarks by +${bump} points, tightening competition.`,
        summaryVi: `Đối thủ ${comp.name} vừa nâng chất lượng sản phẩm thêm +${bump} điểm, gia tăng áp lực cạnh tranh.`,
        sourceName: 'Indie Stack Journal',
        triggerType: 'random',
        affectedIndustryIds: [compIndId],
        affectedRegionIds: [],
        affectedSegmentIds: [],
        effects: [
          {
            targetType: 'competitor_strength',
            mode: 'permanent',
            deltaValue: bump,
            targetIds: [comp.id],
          },
        ],
      };
    },
  },
  {
    id: 'dyn_competitor_price_war',
    cooldownDays: 36,
    build: ({ markets, economy, seed }) => {
      const comp = pickBySeed(Object.values(economy.competitors), seed + 47);
      const compIndId = comp?.targetMarketIds[0]?.split('::')[0];
      const cell = compIndId
        ? markets.find((m) => m.industryId === compIndId) ?? pickBySeed(markets, seed + 53)
        : pickBySeed(markets, seed + 53);
      if (!cell) return null;
      const indEn = getIndEn(cell.industryId);
      const indVi = getIndVi(cell.industryId);
      const compName = comp?.name ?? 'Regional studios';
      return {
        id: 'dyn_competitor_price_war',
        category: 'market_competition',
        severity: 'minor',
        headlineEn: `Quality expectations climb in ${indEn} after ${compName} promo`,
        headlineVi: `Kỳ vọng chất lượng tăng ở ${indVi} sau đợt ưu đãi của ${compName}`,
        summaryEn: `Customers comparing options in ${indEn} now expect sharper UX and faster onboarding at entry prices.`,
        summaryVi: `Khách hàng ngành ${indVi} hiện kỳ vọng trải nghiệm tốt hơn ngay ở mức giá phổ thông.`,
        sourceName: 'Venture Benchmark Daily',
        triggerType: 'random',
        affectedIndustryIds: [cell.industryId],
        affectedRegionIds: [cell.regionId],
        affectedSegmentIds: [cell.segmentId],
        effects: [
          {
            targetType: 'quality_expectation',
            mode: 'temporary',
            durationDays: 24,
            deltaValue: 2,
            targetIds: [cell.marketId],
          },
        ],
      };
    },
  },
  {
    id: 'dyn_regional_expansion',
    cooldownDays: 42,
    isMajor: true,
    build: ({ markets, seed }) => {
      const cell = pickBySeed(markets, seed + 59);
      if (!cell) return null;
      const pct = 4 + Math.floor(deterministicUnitFloat(seed + 61) * 4);
      const regEn = REGION_LABEL_EN[cell.regionId] ?? cell.regionId;
      const regVi = REGION_LABEL_VI[cell.regionId] ?? cell.regionId;
      const indEn = getIndEn(cell.industryId);
      const indVi = getIndVi(cell.industryId);
      return {
        id: 'dyn_regional_expansion',
        category: 'business',
        severity: 'major',
        headlineEn: `${regEn} digital adoption expands ${indEn} customer pool (+${pct}%)`,
        headlineVi: `Chuyển đổi số tại ${regVi} mở rộng quy mô khách hàng ${indVi} (+${pct}%)`,
        summaryEn: `New broadband and mobile payment rollouts unlocked a permanently larger pool of potential buyers.`,
        summaryVi: `Hạ tầng thanh toán và kết nối số mới giúp mở rộng dài hạn tập khách hàng tiềm năng.`,
        sourceName: 'Global Trade Observer',
        triggerType: 'random',
        affectedIndustryIds: [cell.industryId],
        affectedRegionIds: [cell.regionId],
        affectedSegmentIds: [],
        marksReportsStale: true,
        effects: [
          {
            targetType: 'market_capacity',
            mode: 'permanent',
            deltaValue: Math.round((pct / 100) * 100) / 100,
            targetIds: [cell.industryId],
          },
        ],
      };
    },
  },
  {
    id: 'dyn_industry_regulation_update',
    cooldownDays: 48,
    build: ({ markets, seed }) => {
      const cell = pickBySeed(markets, seed + 67);
      if (!cell) return null;
      const indEn = getIndEn(cell.industryId);
      const indVi = getIndVi(cell.industryId);
      return {
        id: 'dyn_industry_regulation_update',
        category: 'regulation',
        severity: 'moderate',
        headlineEn: `Updated data-handling guidelines introduced for ${indEn}`,
        headlineVi: `Quy chuẩn bảo vệ dữ liệu mới được áp dụng cho ngành ${indVi}`,
        summaryEn: `Operators in ${indEn} face higher baseline compliance expectations for new product releases.`,
        summaryVi: `Các sản phẩm mới trong ngành ${indVi} cần đáp ứng chuẩn tuân thủ dữ liệu cao hơn.`,
        sourceName: 'Policy & Tech Gazette',
        triggerType: 'random',
        affectedIndustryIds: [cell.industryId],
        affectedRegionIds: [],
        affectedSegmentIds: [],
        marksReportsStale: true,
        effects: [
          {
            targetType: 'regulatory_floor',
            mode: 'permanent',
            deltaValue: 2,
            targetIds: [cell.industryId],
          },
        ],
      };
    },
  },
  {
    id: 'dyn_ai_provider_pricing_shift',
    cooldownDays: 34,
    build: ({ economy, seed }) => {
      const cheaper = economy.aiPriceMultiplier >= 0.96 && deterministicUnitFloat(seed + 71) > 0.4;
      const delta = cheaper ? -0.05 : 0.05;
      const pct = Math.abs(Math.round(delta * 100));
      return {
        id: 'dyn_ai_provider_pricing_shift',
        category: 'provider_industry',
        severity: 'moderate',
        headlineEn: cheaper
          ? `Fictional AI labs cut inference pricing by ${pct}% after hardware upgrades`
          : `Compute crunch lifts AI API pricing temporarily (+${pct}%)`,
        headlineVi: cheaper
          ? `Các hãng AI đồng loạt giảm giá suy luận ${pct}% nhờ tối ưu hạ tầng`
          : `Thiếu hụt năng lực tính toán khiến chi phí API AI tăng tạm thời (+${pct}%)`,
        summaryEn: cheaper
          ? 'Lower token prices reduce operating costs for studios running high-volume agent workflows.'
          : 'Higher utilization across shared clusters raises variable API pricing for the next 28 days.',
        summaryVi: cheaper
          ? 'Chi phí token giảm giúp các studio vận hành nhiều Agent tiết kiệm ngân sách.'
          : 'Tải cao trên cụm GPU dùng chung khiến giá API biến động tăng trong 28 ngày tới.',
        sourceName: 'Silicon Ledger Dispatch',
        triggerType: 'random',
        affectedIndustryIds: [],
        affectedRegionIds: [],
        affectedSegmentIds: [],
        effects: [
          {
            targetType: 'ai_price_multiplier',
            mode: 'temporary',
            durationDays: 28,
            deltaValue: delta,
          },
        ],
      };
    },
  },
  {
    id: 'dyn_banking_rate_adjustment',
    cooldownDays: 45,
    isMajor: true,
    build: ({ economy, seed }) => {
      const hike = economy.banking.marketBaseRateAnnual < 0.095 && deterministicUnitFloat(seed + 79) > 0.48;
      const bps = hike ? 35 : -30;
      const pctStr = (Math.abs(bps) / 100).toFixed(2);
      return {
        id: 'dyn_banking_rate_adjustment',
        category: 'banking',
        severity: 'major',
        headlineEn: hike
          ? `Central lending benchmark nudged up +${pctStr}%`
          : `Central lending benchmark eased -${pctStr}%`,
        summaryEn: hike
          ? 'Business loan financing rates drift modestly higher across commercial banks for the next 35 days.'
          : 'Easier financing conditions lower borrowing costs across startup credit lines for 35 days.',
        headlineVi: hike
          ? `Lãi suất cơ sở cho vay tăng nhẹ +${pctStr}%`
          : `Lãi suất cơ sở cho vay hạ nhẹ -${pctStr}%`,
        summaryVi: hike
          ? 'Chi phí vay vốn kinh doanh tại các ngân hàng thương mại nhích tăng trong 35 ngày tới.'
          : 'Điều kiện tín dụng nới lỏng giúp giảm chi phí vay vốn cho các startup trong 35 ngày tới.',
        sourceName: 'Capital & Credit Chronicle',
        triggerType: 'random',
        affectedIndustryIds: [],
        affectedRegionIds: [],
        affectedSegmentIds: [],
        effects: [
          {
            targetType: 'bank_base_rate_bps',
            mode: 'temporary',
            durationDays: 35,
            deltaValue: bps,
          },
        ],
      };
    },
  },
  {
    id: 'dyn_banking_liquidity_cycle',
    cooldownDays: 38,
    build: ({ economy, seed }) => {
      const bankIds = Object.keys(economy.banking.banks);
      const bId = pickBySeed(bankIds, seed + 83);
      if (!bId) return null;
      const bank = economy.banking.banks[bId as keyof typeof economy.banking.banks];
      if (!bank) return null;
      const expand = deterministicUnitFloat(seed + 89) > 0.4;
      const delta = expand ? 0.08 : -0.07;
      const pct = Math.abs(Math.round(delta * 100));
      return {
        id: 'dyn_banking_liquidity_cycle',
        category: 'banking',
        severity: 'minor',
        headlineEn: expand
          ? `${bank.nameEn} adds +${pct}% startup lending capacity`
          : `${bank.nameEn} tightens lending pool temporarily (-${pct}%)`,
        headlineVi: expand
          ? `${bank.nameVi} bổ sung +${pct}% hạn mức cho vay startup`
          : `${bank.nameVi} tạm thời siết thanh khoản cho vay (-${pct}%)`,
        summaryEn: expand
          ? 'Additional capital reserves improve approval odds for working-capital loans.'
          : 'Risk desks are temporarily conserving capital across new commercial credit applications.',
        summaryVi: expand
          ? 'Nguồn vốn dự trữ dồi dào hơn giúp tăng khả năng duyệt vay vốn lưu động.'
          : 'Bộ phận quản trị rủi ro tạm thời thắt chặt hạn mức giải ngân các khoản vay mới.',
        sourceName: 'Harbor Finance Report',
        triggerType: 'random',
        affectedIndustryIds: [],
        affectedRegionIds: [],
        affectedSegmentIds: [],
        effects: [
          {
            targetType: 'bank_liquidity_mult',
            mode: 'temporary',
            durationDays: 30,
            deltaValue: delta,
            targetIds: [bId],
          },
        ],
      };
    },
  },
  {
    id: 'dyn_security_advisory',
    cooldownDays: 40,
    build: ({ markets, seed }) => {
      const cell = pickBySeed(markets, seed + 97);
      if (!cell) return null;
      const indEn = getIndEn(cell.industryId);
      const indVi = getIndVi(cell.industryId);
      return {
        id: 'dyn_security_advisory',
        category: 'security',
        severity: 'moderate',
        headlineEn: `Security advisory raises QA bar for ${indEn} apps`,
        headlineVi: `Cảnh báo bảo mật nâng tiêu chuẩn kiểm thử cho ứng dụng ${indVi}`,
        summaryEn: `Following a widely reported dependency flaw, buyers in ${indEn} expect stronger reliability checks.`,
        summaryVi: `Sau sự cố lỗ hổng thư viện phổ biến, khách hàng ngành ${indVi} yêu cầu kiểm thử kỹ lưỡng hơn.`,
        sourceName: 'Sentinel Cyber Brief',
        triggerType: 'random',
        affectedIndustryIds: [cell.industryId],
        affectedRegionIds: [],
        affectedSegmentIds: [],
        effects: [
          {
            targetType: 'quality_expectation',
            mode: 'temporary',
            durationDays: 21,
            deltaValue: 3,
            targetIds: [cell.industryId],
          },
        ],
      };
    },
  },
  {
    id: 'dyn_customer_trend_shift',
    cooldownDays: 31,
    build: ({ markets, seed }) => {
      const cell = pickBySeed(markets, seed + 101);
      if (!cell) return null;
      const indEn = getIndEn(cell.industryId);
      const indVi = getIndVi(cell.industryId);
      return {
        id: 'dyn_customer_trend_shift',
        category: 'customer_trends',
        severity: 'minor',
        headlineEn: `Workflow automation trend boosts interest in ${indEn}`,
        headlineVi: `Xu hướng tự động hóa thúc đẩy sự quan tâm tới ngành ${indVi}`,
        summaryEn: `Teams are prioritizing lightweight, fast-to-adopt tools inside ${indEn} over legacy suites.`,
        summaryVi: `Nhiều đội ngũ ưu tiên các công cụ gọn nhẹ, dễ triển khai trong ngành ${indVi} thay vì hệ thống cũ.`,
        sourceName: 'Product Signal Weekly',
        triggerType: 'random',
        affectedIndustryIds: [cell.industryId],
        affectedRegionIds: [cell.regionId],
        affectedSegmentIds: [cell.segmentId],
        effects: [
          {
            targetType: 'market_demand',
            mode: 'temporary',
            durationDays: 24,
            deltaValue: 0.09,
            targetIds: [cell.marketId],
          },
        ],
      };
    },
  },
];

export interface DailyNewsTickResult {
  nextEconomy: WorldEconomyState;
  nextAiCore?: AiCoreState;
  publishedEvents: PublishedNewsEvent[];
  expiredEffectIds: string[];
}

/**
 * Deterministic daily News & Economic Events tick.
 * Strictly idempotent: each template triggers at most once (tracked by `triggeredTemplateIds`),
 * and temporary effects cleanly reverse when `currentDay >= expiresAtDay`.
 */
export function processDailyNewsTick(params: {
  economy: WorldEconomyState;
  aiCore?: AiCoreState;
  currentDay: number;
  simEpochMs: number;
  templates?: readonly NewsEventTemplate[];
}): DailyNewsTickResult {
  const templates = params.templates ?? NEWS_TEMPLATES;
  const triggered = new Set(params.economy.news.triggeredTemplateIds);
  const publishedMap = new Map(params.economy.news.publishedEvents.map((e) => [e.templateId, e]));
  let nextAiCore = params.aiCore;

  let nextMarkets = { ...params.economy.markets };
  let nextCompetitors = { ...params.economy.competitors };
  let nextBanking = {
    ...params.economy.banking,
    banks: { ...params.economy.banking.banks },
  };
  let nextAiPriceMult = params.economy.aiPriceMultiplier;
  let nextEventSeq = params.economy.news.nextEventSeq;
  let nextEconomicEventVersion = params.economy.news.economicEventVersion;
  let nextReports = params.economy.researchReports;
  let lastEventDay = params.economy.news.lastEventDay ?? 0;
  let lastMajorEventDay = params.economy.news.lastMajorEventDay ?? -30;
  let nextEligibleEventDay = params.economy.news.nextEligibleEventDay ?? 1;
  let totalGeneratedCount =
    params.economy.news.totalGeneratedCount ?? params.economy.news.publishedEvents.length;
  const templateLastTriggeredDay: Record<string, number> = {
    ...(params.economy.news.templateLastTriggeredDay ?? {}),
  };
  const domainLastTriggeredDay: Record<string, number> = {
    ...(params.economy.news.domainLastTriggeredDay ?? {}),
  };
  let lastModelReleaseDay = params.economy.news.lastModelReleaseDay ?? 0;
  const providerLastModelReleaseDay: Record<string, number> = {
    ...(params.economy.news.providerLastModelReleaseDay ?? {}),
  };
  let pendingFollowUps: PendingFollowUpEvent[] = Array.isArray(params.economy.news.pendingFollowUps)
    ? [...params.economy.news.pendingFollowUps]
    : [];
  const nextWorldTimeline: WorldTimelineEntry[] = Array.isArray(params.economy.worldTimeline)
    ? [...params.economy.worldTimeline]
    : [];
  const timelineSeenIds = new Set(nextWorldTimeline.map((t) => t.id));
  const appendTimeline = (entry: WorldTimelineEntry): void => {
    if (timelineSeenIds.has(entry.id)) return;
    timelineSeenIds.add(entry.id);
    nextWorldTimeline.push(entry);
  };
  const timelineCategoryForNews = (cat: NewsEventTemplate['category']): WorldTimelineCategory => {
    if (cat === 'banking') return 'banking_rate';
    if (cat === 'regulation' || cat === 'politics') return 'policy_tax';
    if (cat === 'market_competition') return 'competitor_event';
    return 'macro_world_event';
  };

  const newPublished: PublishedNewsEvent[] = [];
  const expiredEffectIds: string[] = [];

  const applyTemplateEvent = (
    tpl: NewsEventTemplate,
    domainOverride?: string,
    meta?: {
      topCategoryId?: TopLevelNewsCategoryId;
      subcategoryEn?: string;
      subcategoryVi?: string;
      articleFormat?: NewsArticleFormat;
      bodyEn?: string;
      bodyVi?: string;
      relatedOrganizations?: string[];
      durationDays?: number;
      relatedEventId?: string;
      followUpTemplateId?: string;
    }
  ): PublishedNewsEvent => {
    const eventId = `news_${nextEventSeq++}_${tpl.id}`;
    const affectedMarketIds = resolveAffectedMarketIds(
      { ...params.economy, markets: nextMarkets },
      tpl
    );

    let maxExpiresAtDay: number | null = null;
    for (let eIdx = 0; eIdx < tpl.effects.length; eIdx++) {
      const eff = tpl.effects[eIdx];
      const appliedDeltas: Record<string, number> = {};
      const expiresAtDay =
        eff.mode === 'permanent' || eff.mode === 'immediate' || !eff.durationDays
          ? null
          : params.currentDay + eff.durationDays;

      if (expiresAtDay !== null) {
        maxExpiresAtDay = maxExpiresAtDay === null ? expiresAtDay : Math.max(maxExpiresAtDay, expiresAtDay);
      }

      if (eff.targetType === 'market_demand') {
        const mIds = resolveAffectedMarketIds(
          { ...params.economy, markets: nextMarkets },
          tpl,
          eff.targetIds
        );
        for (const mId of mIds) {
          const cur = nextMarkets[mId];
          if (!cur) continue;
          const nextDemand = Math.max(
            0.2,
            Math.min(2.0, Math.round((cur.activeDemandIndex + eff.deltaValue) * 1000) / 1000)
          );
          appliedDeltas[mId] = Math.round((nextDemand - cur.activeDemandIndex) * 1000) / 1000;
          nextMarkets[mId] = { ...cur, activeDemandIndex: nextDemand };
        }
      } else if (eff.targetType === 'market_capacity') {
        const mIds = resolveAffectedMarketIds(
          { ...params.economy, markets: nextMarkets },
          tpl,
          eff.targetIds
        );
        for (const mId of mIds) {
          const cur = nextMarkets[mId];
          if (!cur) continue;
          const deltaCust = Math.round(cur.totalPotentialCustomers * eff.deltaValue);
          const nextTotal = Math.max(
            cur.minCapacityBound,
            Math.min(cur.maxCapacityBound, cur.totalPotentialCustomers + deltaCust)
          );
          const actualDelta = nextTotal - cur.totalPotentialCustomers;
          nextMarkets[mId] = enforceMarketPoolConservation({
            ...cur,
            totalPotentialCustomers: nextTotal,
            addressableCustomers: Math.min(nextTotal, Math.max(0, cur.addressableCustomers + actualDelta)),
            unservedCustomers: Math.max(0, cur.unservedCustomers + actualDelta),
          });
          appliedDeltas[mId] = actualDelta;
        }
      } else if (eff.targetType === 'quality_expectation') {
        const mIds = resolveAffectedMarketIds(
          { ...params.economy, markets: nextMarkets },
          tpl,
          eff.targetIds
        );
        for (const mId of mIds) {
          const cur = nextMarkets[mId];
          if (!cur) continue;
          nextMarkets[mId] = {
            ...cur,
            qualityExpectation: Math.max(30, Math.min(98, cur.qualityExpectation + eff.deltaValue)),
          };
          appliedDeltas[mId] = eff.deltaValue;
        }
      } else if (eff.targetType === 'regulatory_floor') {
        const mIds = resolveAffectedMarketIds(
          { ...params.economy, markets: nextMarkets },
          tpl,
          eff.targetIds
        );
        for (const mId of mIds) {
          const cur = nextMarkets[mId];
          if (!cur) continue;
          nextMarkets[mId] = {
            ...cur,
            regulatoryComplianceFloor: Math.max(
              0,
              Math.min(100, cur.regulatoryComplianceFloor + eff.deltaValue)
            ),
          };
          appliedDeltas[mId] = eff.deltaValue;
        }
      } else if (eff.targetType === 'competitor_strength') {
        const targets =
          eff.targetIds && eff.targetIds.length > 0
            ? eff.targetIds
            : Object.keys(nextCompetitors);
        for (const cid of targets) {
          const comp = nextCompetitors[cid];
          if (!comp) continue;
          nextCompetitors[cid] = {
            ...comp,
            productQuality: Math.max(30, Math.min(98, comp.productQuality + eff.deltaValue)),
            techCapability: Math.max(30, Math.min(100, comp.techCapability + eff.deltaValue)),
          };
          appliedDeltas[cid] = eff.deltaValue;
        }
      } else if (eff.targetType === 'ai_model_release') {
        const modelId = String(eff.payload?.modelId ?? eff.targetIds?.[0] ?? '');
        if (modelId) {
          nextAiCore = applyAiModelReleaseToCore(nextAiCore, modelId, params.currentDay);
          appliedDeltas[modelId] = 1;
        }
      } else if (eff.targetType === 'ai_price_multiplier') {
        nextAiPriceMult = Math.max(
          0.4,
          Math.min(2.0, Math.round((nextAiPriceMult + eff.deltaValue) * 1000) / 1000)
        );
        appliedDeltas['ai_price_multiplier'] = eff.deltaValue;
      } else if (eff.targetType === 'bank_base_rate_bps') {
        const deltaDec = eff.deltaValue / 10000;
        const nextRate = Math.max(
          0.01,
          Math.min(0.25, Math.round((nextBanking.marketBaseRateAnnual + deltaDec) * 10000) / 10000)
        );
        appliedDeltas['base_rate'] = Math.round((nextRate - nextBanking.marketBaseRateAnnual) * 10000) / 10000;
        nextBanking.marketBaseRateAnnual = nextRate;
      } else if (eff.targetType === 'bank_liquidity_mult') {
        const bIds =
          eff.targetIds && eff.targetIds.length > 0
            ? eff.targetIds
            : Object.keys(nextBanking.banks);
        for (const rawBid of bIds) {
          const bId = rawBid as keyof typeof nextBanking.banks;
          const bank = nextBanking.banks[bId];
          if (!bank) continue;
          const deltaPool = Math.round(bank.lendingCapitalUsd * eff.deltaValue);
          const nextPool = Math.max(
            0,
            Math.min(bank.lendingCapitalUsd, bank.availablePoolUsd + deltaPool)
          );
          appliedDeltas[bId] = nextPool - bank.availablePoolUsd;
          nextBanking.banks[bId] = {
            ...bank,
            availablePoolUsd: nextPool,
            financialCondition:
              nextPool / bank.lendingCapitalUsd >= 0.5
                ? 'strong'
                : nextPool / bank.lendingCapitalUsd >= 0.25
                ? 'stable'
                : 'tight',
          };
        }
      }

      nextActiveEffects.push({
        id: `eff_${eventId}_${eIdx}`,
        eventId,
        templateId: tpl.id,
        effect: eff,
        startedDay: params.currentDay,
        expiresAtDay,
        appliedFraction: 1,
        reversed: false,
        appliedDeltas,
      });
    }

    const resolvedTop = resolveTopLevelNewsCategory(tpl.category, meta?.topCategoryId);
    const published: PublishedNewsEvent = {
      id: eventId,
      templateId: tpl.id,
      category: tpl.category,
      topCategoryId: resolvedTop.id,
      subcategoryEn: meta?.subcategoryEn,
      subcategoryVi: meta?.subcategoryVi,
      articleFormat: meta?.articleFormat ?? (tpl.severity === 'major' ? 'breaking_report' : 'economic_briefing'),
      bodyEn: meta?.bodyEn,
      bodyVi: meta?.bodyVi,
      relatedOrganizations: meta?.relatedOrganizations,
      durationDays: meta?.durationDays ?? (maxExpiresAtDay !== null ? Math.max(1, maxExpiresAtDay - params.currentDay) : null),
      followUpTemplateId: meta?.followUpTemplateId,
      severity: tpl.severity,
      publishedDay: params.currentDay,
      publishedAtSimMs: params.simEpochMs,
      headlineEn: tpl.headlineEn,
      headlineVi: tpl.headlineVi,
      summaryEn: tpl.summaryEn,
      summaryVi: tpl.summaryVi,
      sourceName: tpl.sourceName,
      affectedIndustryIds: tpl.affectedIndustryIds,
      affectedMarketIds,
      affectedRegionIds: tpl.affectedRegionIds,
      affectedSegmentIds: tpl.affectedSegmentIds,
      impactTags: buildImpactTags(tpl),
      effects: tpl.effects.map((e) => ({ ...e })),
      expiresAtDay: maxExpiresAtDay,
      relatedEventId:
        meta?.relatedEventId ??
        (tpl.prerequisiteEventId ? publishedMap.get(tpl.prerequisiteEventId)?.id : undefined),
    };

    newPublished.push(published);
    publishedMap.set(tpl.id, published);
    templateLastTriggeredDay[tpl.id] = params.currentDay;
    if (domainOverride) domainLastTriggeredDay[domainOverride] = params.currentDay;
    lastEventDay = params.currentDay;
    if (tpl.severity === 'major') lastMajorEventDay = params.currentDay;
    totalGeneratedCount += 1;
    nextEconomicEventVersion += 1;

    const hasModelRelease = tpl.effects.some((e) => e.targetType === 'ai_model_release');
    if (hasModelRelease || tpl.severity === 'major' || tpl.severity === 'moderate') {
      appendTimeline({
        id: `tl_${eventId}`,
        day: params.currentDay,
        category: hasModelRelease ? 'ai_model_release' : timelineCategoryForNews(tpl.category),
        domain: domainOverride ?? tpl.category,
        severity: tpl.severity,
        titleEn: tpl.headlineEn,
        titleVi: tpl.headlineVi,
        summaryEn: tpl.summaryEn,
        summaryVi: tpl.summaryVi,
        affectedIds: [...tpl.affectedIndustryIds, ...affectedMarketIds].slice(0, 12),
        impactTags: published.impactTags,
      });
    }

    if (tpl.marksReportsStale && affectedMarketIds.length > 0) {
      nextReports = markResearchReportsStaleForMarkets(
        { ...params.economy, researchReports: nextReports },
        new Set(affectedMarketIds),
        `Market shifted by news: ${tpl.headlineEn}`,
        `Thị trường thay đổi bởi tin tức: ${tpl.headlineVi}`
      );
    }
    return published;
  };

  // 1. Reverse ALL expired temporary/decaying effects so multi-year simulations never suffer permanent drift
  const nextActiveEffects: ActiveNewsEffect[] = [];
  for (const eff of params.economy.news.activeEffects) {
    if (!eff.reversed && eff.expiresAtDay !== null && params.currentDay >= eff.expiresAtDay) {
      for (const [targetKey, appliedDelta] of Object.entries(eff.appliedDeltas)) {
        if (eff.effect.targetType === 'market_demand' && nextMarkets[targetKey]) {
          const cur = nextMarkets[targetKey];
          nextMarkets[targetKey] = {
            ...cur,
            activeDemandIndex: Math.max(
              0.2,
              Math.min(2.0, Math.round((cur.activeDemandIndex - appliedDelta) * 1000) / 1000)
            ),
          };
        } else if (eff.effect.targetType === 'quality_expectation' && nextMarkets[targetKey]) {
          const cur = nextMarkets[targetKey];
          nextMarkets[targetKey] = {
            ...cur,
            qualityExpectation: Math.max(30, Math.min(98, Math.round((cur.qualityExpectation - appliedDelta) * 100) / 100)),
          };
        } else if (eff.effect.targetType === 'regulatory_floor' && nextMarkets[targetKey]) {
          const cur = nextMarkets[targetKey];
          nextMarkets[targetKey] = {
            ...cur,
            regulatoryComplianceFloor: Math.max(0, Math.min(100, Math.round((cur.regulatoryComplianceFloor - appliedDelta) * 100) / 100)),
          };
        } else if (eff.effect.targetType === 'competitor_strength' && nextCompetitors[targetKey]) {
          const comp = nextCompetitors[targetKey];
          nextCompetitors[targetKey] = {
            ...comp,
            productQuality: Math.max(30, Math.min(98, Math.round((comp.productQuality - appliedDelta) * 100) / 100)),
            techCapability: Math.max(30, Math.min(100, Math.round((comp.techCapability - appliedDelta) * 100) / 100)),
          };
        } else if (eff.effect.targetType === 'ai_price_multiplier' && targetKey === 'ai_price_multiplier') {
          nextAiPriceMult = Math.max(
            0.4,
            Math.min(2.0, Math.round((nextAiPriceMult - appliedDelta) * 1000) / 1000)
          );
        } else if (eff.effect.targetType === 'bank_base_rate_bps' && targetKey === 'base_rate') {
          nextBanking.marketBaseRateAnnual = Math.max(
            0.01,
            Math.round((nextBanking.marketBaseRateAnnual - appliedDelta) * 10000) / 10000
          );
        } else if (eff.effect.targetType === 'bank_liquidity_mult' && nextBanking.banks[targetKey as keyof typeof nextBanking.banks]) {
          const bId = targetKey as keyof typeof nextBanking.banks;
          const bank = nextBanking.banks[bId];
          nextBanking.banks[bId] = {
            ...bank,
            availablePoolUsd: Math.max(
              0,
              Math.min(bank.lendingCapitalUsd, Math.round(bank.availablePoolUsd - appliedDelta))
            ),
          };
        }
      }
      expiredEffectIds.push(eff.id);
      nextActiveEffects.push({ ...eff, reversed: true });
    } else {
      nextActiveEffects.push(eff);
    }
  }

  // 2. Evaluate one-shot milestone/chained templates with error isolation
  for (const tpl of templates) {
    if (triggered.has(tpl.id)) continue;
    try {
      let shouldTrigger = false;
      if (tpl.triggerType === 'scheduled') {
        shouldTrigger = typeof tpl.scheduledDay === 'number' && params.currentDay >= tpl.scheduledDay;
      } else if (tpl.triggerType === 'chained') {
        if (tpl.prerequisiteEventId) {
          const prereq = publishedMap.get(tpl.prerequisiteEventId);
          if (prereq) {
            const delay = tpl.delayAfterPrerequisiteDays ?? 0;
            shouldTrigger = params.currentDay >= prereq.publishedDay + delay;
          }
        }
      } else if (tpl.triggerType === 'random') {
        const minD = tpl.minDay ?? 1;
        const maxD = tpl.maxDay ?? 3650;
        if (params.currentDay >= minD && params.currentDay <= maxD) {
          const prob = tpl.probabilityPerDay ?? 0.02;
          const hash = tpl.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
          const roll = deterministicUnitFloat(params.economy.news.worldSeed + params.currentDay * 97 + hash);
          shouldTrigger = roll < prob;
        }
      }

      if (!shouldTrigger) continue;
      triggered.add(tpl.id);
      applyTemplateEvent(tpl);
    } catch (err) {
      console.warn(`[news-engine] Failed to process template ${tpl.id} on day ${params.currentDay}:`, err);
    }
  }

  // 2b. Trigger staggered fictional AI model releases from fictional-models.json (idempotent, MAX 1 per day!)
  const orderedModelSpecs = Object.values(FICTIONAL_RELEASE_MODELS).sort(
    (a, b) => a.releaseDay - b.releaseDay
  );
  let releasedModelToday = false;
  for (const spec of orderedModelSpecs) {
    if (releasedModelToday) break;
    const relKey = `model_release_${spec.id}`;
    if (triggered.has(relKey)) continue;
    if (params.currentDay < spec.releaseDay) continue;
    // Anti-batch guard: never dump multiple overdue models in a single burst
    if (lastModelReleaseDay > 0 && params.currentDay - lastModelReleaseDay < 14) {
      break;
    }
    triggered.add(relKey);
    lastModelReleaseDay = params.currentDay;
    providerLastModelReleaseDay[spec.providerId] = params.currentDay;
    releasedModelToday = true;
    // Avoid duplicate news if templates.json already published this exact model
    const alreadyAnnounced = Array.from(publishedMap.values()).some((ev) =>
      (ev.effects ?? []).some(
        (ef) => ef.targetType === 'ai_model_release' && (ef.payload?.modelId === spec.id || ef.targetIds?.includes(spec.id))
      )
    );
    if (alreadyAnnounced) {
      nextAiCore = applyAiModelReleaseToCore(nextAiCore, spec.id, params.currentDay);
      continue;
    }
    applyTemplateEvent(
      {
        id: relKey,
        category: 'ai_tech',
        severity: spec.tier === 'max' ? 'major' : 'moderate',
        headlineEn: `New Fictional Model Released: ${spec.displayName} (v${spec.version})`,
        headlineVi: `Ra mắt mô hình AI mới: ${spec.displayName} (v${spec.version})`,
        summaryEn: `Specialty: ${spec.specialty ?? 'general'}. Context: ${Math.round(spec.contextWindow / 1000)}K tokens. Now available on compatible plans.`,
        summaryVi: `Chuyên môn: ${spec.specialty ?? 'đa năng'}. Ngữ cảnh: ${Math.round(spec.contextWindow / 1000)}K token. Đã mở cho các gói tương thích.`,
        sourceName: 'Circuit Ledger',
        triggerType: 'scheduled',
        scheduledDay: spec.releaseDay,
        affectedIndustryIds: ['ai_productivity_tools'],
        affectedRegionIds: [],
        affectedSegmentIds: [],
        effects: [
          {
            targetType: 'ai_model_release',
            mode: 'permanent',
            deltaValue: 1,
            targetIds: [spec.id],
            payload: { modelId: spec.id, providerId: spec.providerId },
          },
        ],
      },
      'ai_models_tools'
    );
  }

  // 2c. Process scheduled follow-up stories (maintains chronological continuity)
  const remainingFollowUps: PendingFollowUpEvent[] = [];
  let firedFollowUpToday = false;
  for (const fu of pendingFollowUps) {
    if (!firedFollowUpToday && params.currentDay >= fu.triggerDay) {
      const arch = ARCHETYPE_BY_ID[fu.archetypeId];
      if (arch) {
        firedFollowUpToday = true;
        applyTemplateEvent(
          {
            id: arch.id,
            category: arch.category,
            severity: arch.severity,
            headlineEn: arch.headlineEn,
            headlineVi: arch.headlineVi,
            summaryEn: arch.summaryEn,
            summaryVi: arch.summaryVi,
            sourceName: arch.sourceName,
            triggerType: 'chained',
            affectedIndustryIds: arch.affectedIndustryIds,
            affectedRegionIds: arch.affectedRegionIds,
            affectedSegmentIds: [],
            marksReportsStale: arch.marksReportsStale,
            effects: arch.effects,
          },
          arch.domain,
          {
            topCategoryId: arch.topCategoryId,
            subcategoryEn: arch.subcategoryEn,
            subcategoryVi: arch.subcategoryVi,
            articleFormat: arch.articleFormat,
            bodyEn: arch.bodyEn,
            bodyVi: arch.bodyVi,
            relatedOrganizations: arch.relatedOrganizations,
            durationDays: arch.durationDays,
            relatedEventId: fu.parentEventId,
            followUpTemplateId: arch.followUpArchetypeId,
          }
        );
        continue;
      }
    }
    remainingFollowUps.push(fu);
  }
  pendingFollowUps = remainingFollowUps;

  // 3. Continuous Simulation-Driven News Scheduler (220 archetypes across 16 semantic categories, 4-8 items/month)
  // Decoupled from model releases so a model launch never stalls world news!
  const activeTempCount = nextActiveEffects.filter((e) => !e.reversed && e.expiresAtDay !== null).length;
  const allowTempEffects = activeTempCount < 28;
  if (!firedFollowUpToday && params.currentDay >= nextEligibleEventDay) {
    try {
      const seed = params.economy.news.worldSeed + params.currentDay * 131 + nextEventSeq * 17;
      const majorAllowed = params.currentDay - lastMajorEventDay >= 20;
      const expandedCandidates = ALL_WORLD_NEWS_ARCHETYPES.filter((arch) => {
        if (arch.severity === 'major' && !majorAllowed) return false;
        if (!allowTempEffects && arch.effects.some((ef) => ef.mode === 'temporary')) return false;
        const lastDay = templateLastTriggeredDay[arch.id];
        if (typeof lastDay === 'number' && params.currentDay - lastDay < arch.cooldownDays) {
          return false;
        }
        return true;
      });
      // Prefer domains that haven't appeared in the last 14 days for genuine multi-domain diversity
      const freshDomainCandidates = expandedCandidates.filter((arch) => {
        const dLast = domainLastTriggeredDay[arch.domain];
        return typeof dLast !== 'number' || params.currentDay - dLast >= 14;
      });
      const selectionPool =
        freshDomainCandidates.length > 0
          ? freshDomainCandidates
          : expandedCandidates.length > 0
          ? expandedCandidates
          : ALL_WORLD_NEWS_ARCHETYPES.filter(
              (a) => a.severity !== 'major' && (allowTempEffects || a.effects.every((ef) => ef.mode !== 'temporary'))
            );
      const chosenExp = pickBySeed(selectionPool, seed);
      if (chosenExp) {
        const pub = applyTemplateEvent(
          {
            id: chosenExp.id,
            category: chosenExp.category,
            severity: chosenExp.severity,
            headlineEn: chosenExp.headlineEn,
            headlineVi: chosenExp.headlineVi,
            summaryEn: chosenExp.summaryEn,
            summaryVi: chosenExp.summaryVi,
            sourceName: chosenExp.sourceName,
            triggerType: 'random',
            affectedIndustryIds: chosenExp.affectedIndustryIds,
            affectedRegionIds: chosenExp.affectedRegionIds,
            affectedSegmentIds: [],
            marksReportsStale: chosenExp.marksReportsStale,
            effects: chosenExp.effects,
          },
          chosenExp.domain,
          {
            topCategoryId: chosenExp.topCategoryId,
            subcategoryEn: chosenExp.subcategoryEn,
            subcategoryVi: chosenExp.subcategoryVi,
            articleFormat: chosenExp.articleFormat,
            bodyEn: chosenExp.bodyEn,
            bodyVi: chosenExp.bodyVi,
            relatedOrganizations: chosenExp.relatedOrganizations,
            durationDays: chosenExp.durationDays,
            followUpTemplateId: chosenExp.followUpArchetypeId,
          }
        );
        if (chosenExp.followUpArchetypeId && chosenExp.followUpDelayDays) {
          pendingFollowUps.push({
            id: `fu_${pub.id}_${chosenExp.followUpArchetypeId}`,
            archetypeId: chosenExp.followUpArchetypeId,
            triggerDay: params.currentDay + chosenExp.followUpDelayDays,
            parentEventId: pub.id,
          });
        }
        // 3..6 day gap => ~5..7.5 items per 30-day simulated month (strictly inside 4..8/month)
        const gap = 3 + Math.floor(deterministicUnitFloat(seed + 199) * 4);
        nextEligibleEventDay = params.currentDay + gap;
      } else {
        const candidates = DYNAMIC_NEWS_ARCHETYPES.filter((arch) => {
          if (arch.isMajor && !majorAllowed) return false;
          const lastDay = templateLastTriggeredDay[arch.id];
          if (typeof lastDay === 'number' && params.currentDay - lastDay < arch.cooldownDays) {
            return false;
          }
          return true;
        });
        const chosen = pickBySeed(candidates.length > 0 ? candidates : DYNAMIC_NEWS_ARCHETYPES.filter((a) => !a.isMajor), seed);
        if (chosen) {
          const dynTpl = chosen.build({
            economy: { ...params.economy, markets: nextMarkets, competitors: nextCompetitors, banking: nextBanking, aiPriceMultiplier: nextAiPriceMult },
            currentDay: params.currentDay,
            seed,
            markets: Object.values(nextMarkets),
          });
          if (dynTpl) {
            applyTemplateEvent(dynTpl, 'market_industry');
            const gap = 3 + Math.floor(deterministicUnitFloat(seed + 199) * 4);
            nextEligibleEventDay = params.currentDay + gap;
          }
        }
      }
    } catch (err) {
      console.warn(`[news-engine] Recurring generator failed on day ${params.currentDay}:`, err);
      nextEligibleEventDay = params.currentDay + 4;
    }
  }

  const allPublished = [...newPublished, ...params.economy.news.publishedEvents].slice(0, 300);

  return {
    nextEconomy: {
      ...params.economy,
      markets: nextMarkets,
      competitors: nextCompetitors,
      banking: nextBanking,
      researchReports: nextReports,
      worldTimeline: nextWorldTimeline.slice(-400),
      aiPriceMultiplier: nextAiPriceMult,
      news: {
        ...params.economy.news,
        nextEventSeq,
        publishedEvents: allPublished,
        triggeredTemplateIds: Array.from(triggered),
        activeEffects: nextActiveEffects.slice(-200),
        economicEventVersion: nextEconomicEventVersion,
        lastEventDay,
        lastMajorEventDay,
        nextEligibleEventDay,
        templateLastTriggeredDay,
        domainLastTriggeredDay,
        lastModelReleaseDay,
        providerLastModelReleaseDay,
        pendingFollowUps: pendingFollowUps.slice(-40),
        totalGeneratedCount,
      },
    },
    nextAiCore,
    publishedEvents: newPublished,
    expiredEffectIds,
  };
}
