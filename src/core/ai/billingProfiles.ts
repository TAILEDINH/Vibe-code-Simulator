import {
  AccountTokenBucketState,
  AiAccountState,
  AiCoreState,
  CoreModelSpec,
  ProviderBillingModel,
  ProviderBillingProfile,
  RateLimitStrategy,
  UsageTierSpec,
} from './types';

export const BILLING_POLICY_RESEARCH_DATE = '2026-12-18';
const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

/**
 * Centralized, extensible registry of provider-specific billing & rate-limit profiles.
 *
 * Player-facing fields (`displayName`, `summaryEn`, `summaryVi`, tier names) use
 * strictly fictional in-universe branding to comply with `audit-branding.mjs`.
 * Internal `providerId` keys and `referenceUrls` map each provider cleanly to its
 * researched real-world policy archetype.
 */
export const PROVIDER_BILLING_PROFILES: Record<string, ProviderBillingProfile> = {
  // ---------------------------------------------------------------------------
  // DEMO PLAYABLE PROVIDER 1: AetherMind Labs (OpenAI-modeled archetype)
  // Prepaid API credits + deposit-qualified Usage Tiers + 60s rolling RPM/TPM & 24h RPD
  // Subscriptions: 5-hour rolling compute window + weekly cap
  // ---------------------------------------------------------------------------
  openai: {
    providerId: 'openai',
    displayName: 'AetherMind Labs',
    apiBillingModel: 'prepaid_usage',
    apiRateLimitStrategy: 'rolling_window',
    subscriptionResetModel: 'five_hour_rolling',
    subscriptionSessionWindowHours: 5,
    cachedTokensExemptFromItpm: false,
    tierQualificationBasis: 'cumulative_deposits',
    creditTopUpFeeRate: 0,
    creditTopUpMinFeeUsd: 0,
    supportsSharedCapacityOverload: false,
    dailyResetUtcHour: 0,
    usageTiers: [
      {
        id: 'tier_free',
        level: 0,
        nameEn: 'Starter Tier',
        nameVi: 'Hạng Khởi đầu',
        minQualifyingSpendUsd: 0,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 100,
        rpmLimit: 20,
        tpmLimit: 120_000,
        rpdLimit: 200,
        concurrencyLimit: 2,
      },
      {
        id: 'tier_build',
        level: 1,
        nameEn: 'Tier 1 · Build',
        nameVi: 'Hạng 1 · Build',
        minQualifyingSpendUsd: 5,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 500,
        rpmLimit: 60,
        tpmLimit: 400_000,
        rpdLimit: 1_500,
        concurrencyLimit: 4,
      },
      {
        id: 'tier_launch',
        level: 2,
        nameEn: 'Tier 2 · Launch',
        nameVi: 'Hạng 2 · Launch',
        minQualifyingSpendUsd: 100,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 5_000,
        rpmLimit: 120,
        tpmLimit: 1_000_000,
        rpdLimit: 5_000,
        concurrencyLimit: 6,
      },
      {
        id: 'tier_grow',
        level: 3,
        nameEn: 'Tier 3 · Grow',
        nameVi: 'Hạng 3 · Grow',
        minQualifyingSpendUsd: 500,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 50_000,
        rpmLimit: 300,
        tpmLimit: 2_500_000,
        rpdLimit: 15_000,
        concurrencyLimit: 10,
      },
    ],
    summaryEn:
      'Prepaid API credits with deposit-qualified Usage Tiers (rolling 60s RPM/TPM + daily RPD) and separate 5h/weekly subscription plans.',
    summaryVi:
      'API dùng ví tín dụng trả trước với Hạng sử dụng tăng theo tổng nạp (RPM/TPM trượt 60s + RPD ngày), tách biệt hoàn toàn với gói thuê bao 5g/tuần.',
    referenceUrls: [
      'https://developers.openai.com/api/docs/guides/rate-limits',
      'https://help.openai.com/en/articles/8264644-setting-up-and-managing-prepaid-api-billing',
      'https://help.openai.com/en/articles/6614457-troubleshooting-api-usage-and-spend-limits',
    ],
    lastResearchedDate: BILLING_POLICY_RESEARCH_DATE,
  },

  // ---------------------------------------------------------------------------
  // DEMO PLAYABLE PROVIDER 2: Veridian Research (Anthropic-modeled archetype)
  // Usage-based Console billing with continuous Token Bucket (RPM + ITPM + OTPM)
  // Cached input reads do NOT consume ITPM bucket! Tiered monthly spend ceilings.
  // Subscriptions: 5-hour session window (starts on first request) + weekly cap
  // ---------------------------------------------------------------------------
  anthropic: {
    providerId: 'anthropic',
    displayName: 'Veridian Research',
    apiBillingModel: 'postpaid_invoice',
    apiRateLimitStrategy: 'token_bucket',
    subscriptionResetModel: 'five_hour_rolling',
    subscriptionSessionWindowHours: 5,
    cachedTokensExemptFromItpm: true,
    tierQualificationBasis: 'cumulative_spend',
    creditTopUpFeeRate: 0,
    creditTopUpMinFeeUsd: 0,
    supportsSharedCapacityOverload: false,
    dailyResetUtcHour: 0,
    usageTiers: [
      {
        id: 'tier_start',
        level: 1,
        nameEn: 'Start Tier',
        nameVi: 'Hạng Start',
        minQualifyingSpendUsd: 0,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 500,
        rpmLimit: 50,
        tpmLimit: 320_000,
        itpmLimit: 260_000,
        otpmLimit: 60_000,
        rpdLimit: null,
        concurrencyLimit: 4,
      },
      {
        id: 'tier_build',
        level: 2,
        nameEn: 'Build Tier',
        nameVi: 'Hạng Build',
        minQualifyingSpendUsd: 40,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 1_000,
        rpmLimit: 100,
        tpmLimit: 700_000,
        itpmLimit: 560_000,
        otpmLimit: 140_000,
        rpdLimit: null,
        concurrencyLimit: 6,
      },
      {
        id: 'tier_scale',
        level: 3,
        nameEn: 'Scale Tier',
        nameVi: 'Hạng Scale',
        minQualifyingSpendUsd: 200,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 25_000,
        rpmLimit: 250,
        tpmLimit: 1_800_000,
        itpmLimit: 1_450_000,
        otpmLimit: 350_000,
        rpdLimit: null,
        concurrencyLimit: 10,
      },
    ],
    summaryEn:
      'Continuous Token-Bucket API rate limits (RPM, ITPM, OTPM with cached-input ITPM relief) plus tier-enforced monthly spend ceilings.',
    summaryVi:
      'API dùng cơ chế Token Bucket nạp liên tục (RPM, ITPM, OTPM; cache đọc không trừ ITPM) kèm trần chi tiêu tháng theo hạng sử dụng.',
    referenceUrls: [
      'https://platform.claude.com/docs/en/api/rate-limits',
    ],
    lastResearchedDate: BILLING_POLICY_RESEARCH_DATE,
  },

  // ---------------------------------------------------------------------------
  // DEMO PLAYABLE PROVIDER 3: Solstice AI (Google Gemini Standard PayGo archetype)
  // Standard Pay-As-You-Go + shared-capacity managed throughput + daily RPD reset
  // Spend-qualified PayGo Tiers 1–3.
  // Subscriptions: Rolling workspace allowance + weekly fair-use cap
  // ---------------------------------------------------------------------------
  google: {
    providerId: 'google',
    displayName: 'Solstice AI',
    apiBillingModel: 'pay_as_you_go',
    apiRateLimitStrategy: 'provider_managed',
    subscriptionResetModel: 'rolling_window',
    subscriptionSessionWindowHours: 5,
    cachedTokensExemptFromItpm: false,
    tierQualificationBasis: 'spend_and_tenure',
    creditTopUpFeeRate: 0,
    creditTopUpMinFeeUsd: 0,
    supportsSharedCapacityOverload: true,
    dailyResetUtcHour: 8, // 00:00 Pacific Time ≈ 08:00 UTC
    usageTiers: [
      {
        id: 'paygo_tier_1',
        level: 1,
        nameEn: 'PayGo Tier 1',
        nameVi: 'PayGo Hạng 1',
        minQualifyingSpendUsd: 0,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 1_000,
        rpmLimit: 120,
        tpmLimit: 1_000_000,
        rpdLimit: 1_500,
        concurrencyLimit: 5,
      },
      {
        id: 'paygo_tier_2',
        level: 2,
        nameEn: 'PayGo Tier 2',
        nameVi: 'PayGo Hạng 2',
        minQualifyingSpendUsd: 250,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 10_000,
        rpmLimit: 300,
        tpmLimit: 2_500_000,
        rpdLimit: 10_000,
        concurrencyLimit: 8,
      },
      {
        id: 'paygo_tier_3',
        level: 3,
        nameEn: 'PayGo Tier 3',
        nameVi: 'PayGo Hạng 3',
        minQualifyingSpendUsd: 1_000,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: null,
        rpmLimit: 600,
        tpmLimit: 5_000_000,
        rpdLimit: 50_000,
        concurrencyLimit: 12,
      },
    ],
    summaryEn:
      'Standard Pay-As-You-Go API billed per token on shared dynamic capacity with daily RPD resets and spend-qualified throughput tiers.',
    summaryVi:
      'API Pay-As-You-Go tính phí theo token trên hạ tầng năng lực dùng chung, đặt lại RPD theo ngày và tự tăng băng thông theo tổng chi tiêu.',
    referenceUrls: [
      'https://docs.cloud.google.com/gemini/platform/models/consumption-options/paygo/standard',
    ],
    lastResearchedDate: BILLING_POLICY_RESEARCH_DATE,
  },

  // ---------------------------------------------------------------------------
  // FULL-GAME AGGREGATOR: Switchboard Mesh (OpenRouter archetype — locked in Demo)
  // Unified credit wallet, 5.5% credit-purchase fee (min $0.80), pass-through pricing
  // ---------------------------------------------------------------------------
  openrouter: {
    providerId: 'openrouter',
    displayName: 'Switchboard Mesh',
    apiBillingModel: 'aggregator_credits',
    apiRateLimitStrategy: 'provider_managed',
    subscriptionResetModel: 'fair_use_tiered',
    subscriptionSessionWindowHours: 5,
    cachedTokensExemptFromItpm: false,
    tierQualificationBasis: 'cumulative_deposits',
    creditTopUpFeeRate: 0.055,
    creditTopUpMinFeeUsd: 0.8,
    supportsSharedCapacityOverload: true,
    dailyResetUtcHour: 0,
    usageTiers: [
      {
        id: 'agg_standard',
        level: 1,
        nameEn: 'Standard Credits',
        nameVi: 'Tín dụng Tiêu chuẩn',
        minQualifyingSpendUsd: 0,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: null,
        rpmLimit: 200,
        tpmLimit: 1_500_000,
        rpdLimit: null,
        concurrencyLimit: 8,
      },
      {
        id: 'agg_business',
        level: 2,
        nameEn: 'High-Volume Mesh',
        nameVi: 'Mesh Lưu lượng Cao',
        minQualifyingSpendUsd: 500,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: null,
        rpmLimit: 500,
        tpmLimit: 4_000_000,
        rpdLimit: null,
        concurrencyLimit: 16,
      },
    ],
    summaryEn:
      'Unified aggregator credits with pass-through model pricing and a 5.5% credit-purchase platform fee.',
    summaryVi:
      'Ví tín dụng tổng hợp giữ nguyên đơn giá gốc từng model và thu phí nền tảng 5.5% khi nạp tín dụng.',
    referenceUrls: [
      'https://openrouter.ai/pricing',
      'https://openrouter.ai/docs/faq',
    ],
    lastResearchedDate: BILLING_POLICY_RESEARCH_DATE,
  },

  // ---------------------------------------------------------------------------
  // TEASER-LOCKED & FULL-GAME PROVIDERS (Config-prepared, remain Demo-locked)
  // ---------------------------------------------------------------------------
  deepseek: {
    providerId: 'deepseek',
    displayName: 'Kestrel Compute',
    apiBillingModel: 'prepaid_usage',
    apiRateLimitStrategy: 'concurrency',
    subscriptionResetModel: 'five_hour_rolling',
    subscriptionSessionWindowHours: 5,
    cachedTokensExemptFromItpm: true,
    tierQualificationBasis: 'fixed',
    creditTopUpFeeRate: 0,
    creditTopUpMinFeeUsd: 0,
    supportsSharedCapacityOverload: true,
    dailyResetUtcHour: 0,
    usageTiers: [
      {
        id: 'kestrel_standard',
        level: 1,
        nameEn: 'Concurrency Pool',
        nameVi: 'Luồng đồng thời chuẩn',
        minQualifyingSpendUsd: 0,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: null,
        rpmLimit: 300,
        tpmLimit: 2_000_000,
        rpdLimit: null,
        concurrencyLimit: 6,
      },
    ],
    summaryEn:
      'Prepaid API credits governed primarily by concurrent request slots rather than strict RPM buckets.',
    summaryVi:
      'Ví trả trước kiểm soát chủ yếu bằng giới hạn luồng xử lý đồng thời thay vì khung RPM cứng.',
    referenceUrls: ['https://api-docs.deepseek.com/quick_start/rate_limit'],
    lastResearchedDate: BILLING_POLICY_RESEARCH_DATE,
  },

  xai: {
    providerId: 'xai',
    displayName: 'Valkyrie Systems',
    apiBillingModel: 'prepaid_usage',
    apiRateLimitStrategy: 'rolling_window',
    subscriptionResetModel: 'five_hour_rolling',
    subscriptionSessionWindowHours: 5,
    cachedTokensExemptFromItpm: false,
    tierQualificationBasis: 'cumulative_spend',
    creditTopUpFeeRate: 0,
    creditTopUpMinFeeUsd: 0,
    supportsSharedCapacityOverload: false,
    dailyResetUtcHour: 0,
    usageTiers: [
      {
        id: 'valkyrie_t1',
        level: 1,
        nameEn: 'Tier 1',
        nameVi: 'Hạng 1',
        minQualifyingSpendUsd: 0,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 2_000,
        rpmLimit: 60,
        tpmLimit: 500_000,
        rpdLimit: null,
        concurrencyLimit: 4,
      },
      {
        id: 'valkyrie_t2',
        level: 2,
        nameEn: 'Tier 2',
        nameVi: 'Hạng 2',
        minQualifyingSpendUsd: 100,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 10_000,
        rpmLimit: 180,
        tpmLimit: 1_500_000,
        rpdLimit: null,
        concurrencyLimit: 8,
      },
    ],
    summaryEn: 'Prepaid or invoiced API billing with permanent spend-unlocked rate tiers.',
    summaryVi: 'Thanh toán trả trước hoặc hóa đơn với hạng giới hạn mở khóa vĩnh viễn theo tổng chi tiêu.',
    referenceUrls: ['https://docs.x.ai/docs/models'],
    lastResearchedDate: BILLING_POLICY_RESEARCH_DATE,
  },

  mistral: {
    providerId: 'mistral',
    displayName: 'Boreal Labs',
    apiBillingModel: 'pay_as_you_go',
    apiRateLimitStrategy: 'fixed_window',
    subscriptionResetModel: 'five_hour_rolling',
    subscriptionSessionWindowHours: 5,
    cachedTokensExemptFromItpm: false,
    tierQualificationBasis: 'fixed',
    creditTopUpFeeRate: 0,
    creditTopUpMinFeeUsd: 0,
    supportsSharedCapacityOverload: false,
    dailyResetUtcHour: 0,
    usageTiers: [
      {
        id: 'boreal_org',
        level: 1,
        nameEn: 'Organization Standard',
        nameVi: 'Tổ chức Tiêu chuẩn',
        minQualifyingSpendUsd: 0,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 5_000,
        rpmLimit: 90,
        tpmLimit: 750_000,
        rpdLimit: null,
        concurrencyLimit: 5,
      },
    ],
    summaryEn: 'Organization-wide pay-as-you-go billing with fixed per-minute throughput caps.',
    summaryVi: 'Thanh toán theo lưu lượng cấp tổ chức với giới hạn tốc độ theo khung phút cố định.',
    referenceUrls: ['https://docs.mistral.ai/deployment/laplateforme/tier/'],
    lastResearchedDate: BILLING_POLICY_RESEARCH_DATE,
  },

  alibaba_qwen: {
    providerId: 'alibaba_qwen',
    displayName: 'Cinder Cloud',
    apiBillingModel: 'pay_as_you_go',
    apiRateLimitStrategy: 'rolling_window',
    subscriptionResetModel: 'five_hour_rolling',
    subscriptionSessionWindowHours: 5,
    cachedTokensExemptFromItpm: false,
    tierQualificationBasis: 'cumulative_spend',
    creditTopUpFeeRate: 0,
    creditTopUpMinFeeUsd: 0,
    supportsSharedCapacityOverload: false,
    dailyResetUtcHour: 0,
    usageTiers: [
      {
        id: 'cinder_std',
        level: 1,
        nameEn: 'Cloud PayGo',
        nameVi: 'PayGo Đám mây',
        minQualifyingSpendUsd: 0,
        minAccountAgeDays: 0,
        tierMonthlySpendCeilingUsd: 5_000,
        rpmLimit: 100,
        tpmLimit: 900_000,
        rpdLimit: null,
        concurrencyLimit: 5,
      },
    ],
    summaryEn: 'Cloud pay-as-you-go token billing with rolling RPM/TPM limits.',
    summaryVi: 'Tính phí đám mây theo token với giới hạn RPM/TPM trượt.',
    referenceUrls: ['https://www.alibabacloud.com/help/en/model-studio/'],
    lastResearchedDate: BILLING_POLICY_RESEARCH_DATE,
  },
};

const DEFAULT_FALLBACK_PROFILE: ProviderBillingProfile = {
  providerId: 'generic',
  displayName: 'AI Compute Provider',
  apiBillingModel: 'prepaid_usage',
  apiRateLimitStrategy: 'rolling_window',
  subscriptionResetModel: 'five_hour_rolling',
  subscriptionSessionWindowHours: 5,
  cachedTokensExemptFromItpm: false,
  tierQualificationBasis: 'cumulative_deposits',
  creditTopUpFeeRate: 0,
  creditTopUpMinFeeUsd: 0,
  supportsSharedCapacityOverload: false,
  dailyResetUtcHour: 0,
  usageTiers: [
    {
      id: 'std_1',
      level: 1,
      nameEn: 'Standard Tier',
      nameVi: 'Hạng Tiêu chuẩn',
      minQualifyingSpendUsd: 0,
      minAccountAgeDays: 0,
      tierMonthlySpendCeilingUsd: 2_000,
      rpmLimit: 60,
      tpmLimit: 500_000,
      rpdLimit: 2_000,
      concurrencyLimit: 4,
    },
  ],
  summaryEn: 'Prepaid usage-based API billing with rolling RPM/TPM limits.',
  summaryVi: 'API trả trước theo mức dùng với giới hạn RPM/TPM trượt.',
  referenceUrls: [],
  lastResearchedDate: BILLING_POLICY_RESEARCH_DATE,
};

export function getProviderBillingProfile(providerId: string): ProviderBillingProfile {
  return PROVIDER_BILLING_PROFILES[providerId] ?? {
    ...DEFAULT_FALLBACK_PROFILE,
    providerId,
  };
}

/**
 * Single authoritative check for whether an account uses usage-based API billing
 * (prepaid_usage / pay_as_you_go / postpaid_invoice / aggregator_credits) rather than
 * fixed-fee subscription quota pools.
 *
 * Applies consistently across Demo and Full Game — API PAYG accounts NEVER get blocked
 * by fake 5-hour / weekly subscription quota pools!
 */
export function isUsageBasedApiAccount(
  account: Pick<AiAccountState, 'budget' | 'providerBillingModel'> | null | undefined
): boolean {
  if (!account) return false;
  if (
    account.providerBillingModel &&
    account.providerBillingModel !== 'subscription_quota'
  ) {
    return true;
  }
  return account.budget?.billingModel === 'pay_as_you_go_api';
}

export function resolveAccountBillingModel(
  account: Pick<AiAccountState, 'providerId' | 'budget' | 'providerBillingModel'>
): ProviderBillingModel {
  if (account.providerBillingModel) {
    return account.providerBillingModel;
  }
  if (account.budget?.billingModel === 'pay_as_you_go_api') {
    return getProviderBillingProfile(account.providerId).apiBillingModel;
  }
  return 'subscription_quota';
}

export function resolveAccountRateLimitStrategy(
  account: Pick<AiAccountState, 'providerId' | 'budget' | 'providerBillingModel' | 'rateLimitStrategy'>
): RateLimitStrategy {
  if (account.rateLimitStrategy) return account.rateLimitStrategy;
  const profile = getProviderBillingProfile(account.providerId);
  if (isUsageBasedApiAccount(account)) {
    return profile.apiRateLimitStrategy;
  }
  return 'rolling_window';
}

/**
 * Computes qualifying cumulative spend/deposits for automatic Usage Tier evaluation.
 */
export function getQualifyingSpendForTier(account: AiAccountState): number {
  const profile = getProviderBillingProfile(account.providerId);
  const explicit = account.cumulativeQualifyingSpendUsd ?? 0;
  const deposited = account.budget.totalPrepaidDepositedUsd ?? 0;
  const spent = Math.max(
    account.budget.totalApiSpendUsd ?? 0,
    account.budget.spentThisPeriodUsd ?? 0
  );
  if (profile.tierQualificationBasis === 'cumulative_deposits') {
    return Math.max(explicit, deposited, spent);
  }
  if (
    profile.tierQualificationBasis === 'cumulative_spend' ||
    profile.tierQualificationBasis === 'spend_and_tenure'
  ) {
    return Math.max(explicit, spent);
  }
  return Math.max(explicit, deposited, spent);
}

export function resolveUsageTierForAccount(
  account: AiAccountState,
  nowMs?: number
): {
  currentTier: UsageTierSpec;
  nextTier: UsageTierSpec | null;
  qualifyingSpendUsd: number;
  spendNeededForNextTierUsd: number | null;
} {
  const profile = getProviderBillingProfile(account.providerId);
  const tiers = profile.usageTiers;
  const qualifyingSpendUsd = Math.round(getQualifyingSpendForTier(account) * 100) / 100;
  const accountAgeDays =
    typeof nowMs === 'number' && typeof account.createdAt === 'number'
      ? Math.max(0, (nowMs - account.createdAt) / DAY_MS)
      : 0;

  let currentIdx = 0;
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i]!;
    if (
      qualifyingSpendUsd >= t.minQualifyingSpendUsd &&
      accountAgeDays >= t.minAccountAgeDays
    ) {
      currentIdx = i;
    }
  }
  const currentTier = tiers[currentIdx] ?? tiers[0]!;
  const nextTier = tiers[currentIdx + 1] ?? null;
  const spendNeededForNextTierUsd = nextTier
    ? Math.max(0, Math.round((nextTier.minQualifyingSpendUsd - qualifyingSpendUsd) * 100) / 100)
    : null;

  return {
    currentTier,
    nextTier,
    qualifyingSpendUsd,
    spendNeededForNextTierUsd,
  };
}

export interface EffectiveRateLimits {
  strategy: RateLimitStrategy;
  rpmLimit: number;
  tpmLimit: number;
  itpmLimit: number;
  otpmLimit: number;
  rpdLimit: number | null;
  concurrencyLimit: number;
  tierMonthlySpendCeilingUsd: number | null;
  cachedTokensExemptFromItpm: boolean;
}

export function getEffectiveAccountRateLimits(
  core: AiCoreState,
  account: AiAccountState,
  model?: CoreModelSpec | null,
  nowMs?: number
): EffectiveRateLimits {
  const profile = getProviderBillingProfile(account.providerId);
  const strategy = resolveAccountRateLimitStrategy(account);
  const sub = account.subscriptionInstanceId
    ? core.subscriptions?.[account.subscriptionInstanceId]
    : undefined;

  if (isUsageBasedApiAccount(account)) {
    const { currentTier } = resolveUsageTierForAccount(account, nowMs);
    const baseRpm = currentTier.rpmLimit;
    const baseTpm = currentTier.tpmLimit;
    const rpmLimit = model ? Math.min(baseRpm, Math.max(10, model.rpmLimit)) : baseRpm;
    const tpmLimit = model ? Math.min(baseTpm, Math.max(50_000, model.tpmLimit)) : baseTpm;
    const itpmLimit = currentTier.itpmLimit
      ? Math.min(currentTier.itpmLimit, tpmLimit)
      : Math.round(tpmLimit * 0.8);
    const otpmLimit = currentTier.otpmLimit
      ? Math.min(currentTier.otpmLimit, tpmLimit)
      : Math.max(20_000, Math.round(tpmLimit * 0.25));
    const rpdLimit =
      account.rpdLimitOverride !== undefined
        ? account.rpdLimitOverride
        : currentTier.rpdLimit;
    const concurrencyLimit = Math.max(account.maxConcurrency, currentTier.concurrencyLimit);

    return {
      strategy,
      rpmLimit,
      tpmLimit,
      itpmLimit,
      otpmLimit,
      rpdLimit,
      concurrencyLimit,
      tierMonthlySpendCeilingUsd: currentTier.tierMonthlySpendCeilingUsd,
      cachedTokensExemptFromItpm: profile.cachedTokensExemptFromItpm,
    };
  }

  // Subscription account rate limits come from plan entitlements + model caps
  const entRpm = sub?.entitlements?.rpmLimit ?? 60;
  const entTpm = sub?.entitlements?.tpmLimit ?? 400_000;
  const rpmLimit = model ? Math.min(entRpm, model.rpmLimit) : entRpm;
  const tpmLimit = model ? Math.min(entTpm, model.tpmLimit) : entTpm;
  return {
    strategy,
    rpmLimit,
    tpmLimit,
    itpmLimit: Math.round(tpmLimit * 0.8),
    otpmLimit: Math.round(tpmLimit * 0.25),
    rpdLimit: null,
    concurrencyLimit: account.maxConcurrency,
    tierMonthlySpendCeilingUsd: null,
    cachedTokensExemptFromItpm: profile.cachedTokensExemptFromItpm,
  };
}

/**
 * Initializes a full Token Bucket for continuous replenishment providers (e.g. Veridian Research).
 */
export function createInitialTokenBucketState(
  limits: Pick<EffectiveRateLimits, 'rpmLimit' | 'itpmLimit' | 'otpmLimit'>,
  nowMs: number
): AccountTokenBucketState {
  return {
    availableRequests: limits.rpmLimit,
    capacityRequests: limits.rpmLimit,
    refillRequestsPerMinute: limits.rpmLimit,
    availableInputTokens: limits.itpmLimit,
    capacityInputTokens: limits.itpmLimit,
    refillInputTokensPerMinute: limits.itpmLimit,
    availableOutputTokens: limits.otpmLimit,
    capacityOutputTokens: limits.otpmLimit,
    refillOutputTokensPerMinute: limits.otpmLimit,
    lastRefillSimMs: nowMs,
  };
}

/**
 * Pure deterministic continuous Token Bucket refill driven strictly by `simEpochMs`.
 * If `nowMs` jumped backward (clock corruption), snaps cleanly without granting overflow.
 */
export function refillTokenBucket(
  bucket: AccountTokenBucketState | null | undefined,
  limits: Pick<EffectiveRateLimits, 'rpmLimit' | 'itpmLimit' | 'otpmLimit'>,
  nowMs: number
): AccountTokenBucketState {
  if (!bucket || !Number.isFinite(bucket.lastRefillSimMs)) {
    return createInitialTokenBucketState(limits, nowMs);
  }
  const elapsedMs = Math.max(0, nowMs - bucket.lastRefillSimMs);
  const elapsedMinutes = elapsedMs / MINUTE_MS;

  const capReq = Math.max(1, limits.rpmLimit);
  const capIn = Math.max(1_000, limits.itpmLimit);
  const capOut = Math.max(1_000, limits.otpmLimit);

  const deltaReq = Math.max(0, capReq - Math.max(0, bucket.capacityRequests));
  const deltaIn = Math.max(0, capIn - Math.max(0, bucket.capacityInputTokens));
  const deltaOut = Math.max(0, capOut - Math.max(0, bucket.capacityOutputTokens));

  const availReq = Math.min(
    capReq,
    Math.max(0, bucket.availableRequests) + deltaReq + elapsedMinutes * capReq
  );
  const availIn = Math.min(
    capIn,
    Math.max(0, bucket.availableInputTokens) + deltaIn + elapsedMinutes * capIn
  );
  const availOut = Math.min(
    capOut,
    Math.max(0, bucket.availableOutputTokens) + deltaOut + elapsedMinutes * capOut
  );

  return {
    availableRequests: Math.round(availReq * 1000) / 1000,
    capacityRequests: capReq,
    refillRequestsPerMinute: capReq,
    availableInputTokens: Math.round(availIn),
    capacityInputTokens: capIn,
    refillInputTokensPerMinute: capIn,
    availableOutputTokens: Math.round(availOut),
    capacityOutputTokens: capOut,
    refillOutputTokensPerMinute: capOut,
    lastRefillSimMs: nowMs,
  };
}

/**
 * Estimates exact milliseconds until a depleted Token Bucket refills enough capacity
 * for a requested `(requests, inputTokens, outputTokens)` payload.
 */
export function estimateTokenBucketWaitMs(
  bucket: AccountTokenBucketState,
  neededRequests: number,
  neededInputTokens: number,
  neededOutputTokens: number
): number {
  let maxWaitMin = 0;
  if (bucket.availableRequests < neededRequests && bucket.refillRequestsPerMinute > 0) {
    maxWaitMin = Math.max(
      maxWaitMin,
      (neededRequests - bucket.availableRequests) / bucket.refillRequestsPerMinute
    );
  }
  if (bucket.availableInputTokens < neededInputTokens && bucket.refillInputTokensPerMinute > 0) {
    maxWaitMin = Math.max(
      maxWaitMin,
      (neededInputTokens - bucket.availableInputTokens) / bucket.refillInputTokensPerMinute
    );
  }
  if (bucket.availableOutputTokens < neededOutputTokens && bucket.refillOutputTokensPerMinute > 0) {
    maxWaitMin = Math.max(
      maxWaitMin,
      (neededOutputTokens - bucket.availableOutputTokens) / bucket.refillOutputTokensPerMinute
    );
  }
  return Math.ceil(maxWaitMin * MINUTE_MS);
}

/**
 * Computes daily RPD window key and exact next reset timestamp (in `simEpochMs`)
 * for providers whose daily RPD resets at a fixed UTC hour (e.g., 00:00 UTC or 08:00 UTC / 00:00 PT).
 */
export function getDailyRateWindowBounds(
  nowMs: number,
  dailyResetUtcHour = 0
): { windowKey: string; windowStartSimMs: number; nextResetSimMs: number } {
  const offsetMs = dailyResetUtcHour * 3_600_000;
  const shifted = nowMs - offsetMs;
  const dayIndex = Math.floor(shifted / DAY_MS);
  const windowStartSimMs = dayIndex * DAY_MS + offsetMs;
  const nextResetSimMs = windowStartSimMs + DAY_MS;
  const d = new Date(windowStartSimMs);
  const windowKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}@${dailyResetUtcHour}Z`;
  return { windowKey, windowStartSimMs, nextResetSimMs };
}

/**
 * Computes net credited USD vs platform fee on credit top-up (e.g. 5.5% fee for Switchboard Mesh).
 */
export function getCreditTopUpBreakdown(
  providerId: string,
  grossAmountUsd: number
): { grossAmountUsd: number; feeUsd: number; netCreditsUsd: number; feeRate: number } {
  const gross = Math.max(0, Math.round(grossAmountUsd * 100) / 100);
  const profile = getProviderBillingProfile(providerId);
  if (profile.creditTopUpFeeRate <= 0 || gross <= 0) {
    return { grossAmountUsd: gross, feeUsd: 0, netCreditsUsd: gross, feeRate: 0 };
  }
  const rawFee = Math.max(
    profile.creditTopUpMinFeeUsd,
    gross * profile.creditTopUpFeeRate
  );
  const feeUsd = Math.min(gross, Math.round(rawFee * 100) / 100);
  const netCreditsUsd = Math.max(0, Math.round((gross - feeUsd) * 100) / 100);
  return {
    grossAmountUsd: gross,
    feeUsd,
    netCreditsUsd,
    feeRate: profile.creditTopUpFeeRate,
  };
}
