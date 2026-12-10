import { EXTENDED_CATALOG_MODELS } from './modelCatalog';
import { BillingModel, SubscriptionTier } from './types';

export interface ProviderDefinition {
  id: string;
  name: string;
  shortBadge: string;
  description: string;
  defaultServingPlatformId: string;
  modelFamilies: string[];
  supportedModelIds: string[];
  available: boolean;
  unlockReputation: number;
  accountRequirements: string;
  providerRules: string;
}

export interface SubscriptionPlanDefinition {
  id: string;
  providerId: string;
  tier: SubscriptionTier;
  billingModel?: BillingModel;
  billingPeriod: 'monthly';
  monthlyPrice: number;
  initialPrepaidCreditUsd?: number;
  defaultMonthlySpendingCapUsd?: number;
  pricingSourceUrl?: string;
  pricingEffectiveDate?: string;
  isSimulationEstimate?: boolean;
  name: string;
  description: string;
  isGameDefinedTier: true;
  purchaseCost: number;
  recurringCost: number;
  renewalIntervalDays: number;
  includedModelIds: string[];
  fiveHourTokenAllowance: number;
  weeklyTokenAllowance: number;
  rpmLimit: number;
  tpmLimit: number;
  maxContextRestriction: number | null;
  maxOutputRestriction: number | null;
  concurrencyLimit: number;
  spendingAllowanceUsd: number | null;
  accountSlotRequirement: number;
  resetPolicy: {
    sessionWindowHours: number;
    weeklyResetDay: 1; // Monday 00:00
  };
}

export const ELIGIBLE_FIVE_HOUR_WINDOWS_PER_WEEK = 20;

export const MONTHLY_SUBSCRIPTION_DAYS = 30;
export const MONTHLY_SUBSCRIPTION_MS = MONTHLY_SUBSCRIPTION_DAYS * 86_400_000;

function catalogIdsByDev(devId: string): string[] {
  return Object.values(EXTENDED_CATALOG_MODELS)
    .filter((m) => (m.developerId ?? m.originId) === devId && m.available)
    .map((m) => m.id);
}

const ALL_AVAILABLE_CATALOG_IDS = Object.values(EXTENDED_CATALOG_MODELS)
  .filter((m) => m.available)
  .map((m) => m.id);

export const PROVIDER_REGISTRY: Record<string, ProviderDefinition> = {
  openai: {
    id: 'openai',
    name: 'OpenAI',
    shortBadge: 'OAI',
    description: 'Provider for GPT, o-series reasoning, and Codex coding models.',
    defaultServingPlatformId: 'openai_api',
    modelFamilies: ['GPT', 'o-series', 'Codex'],
    supportedModelIds: catalogIdsByDev('openai'),
    available: true,
    unlockReputation: 0,
    accountRequirements: 'Requires 1 free account slot & active OpenAI plan.',
    providerRules: 'Shared 5h rolling & weekly token pools across all GPT/Codex models on the same subscription.',
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic',
    shortBadge: 'ANT',
    description: 'Provider for Claude Haiku, Sonnet, and Opus agentic/coding models.',
    defaultServingPlatformId: 'anthropic_api',
    modelFamilies: ['Claude'],
    supportedModelIds: catalogIdsByDev('anthropic'),
    available: true,
    unlockReputation: 0,
    accountRequirements: 'Requires 1 free account slot & active Anthropic plan.',
    providerRules: 'Shared 5h & weekly usage pools across Haiku/Sonnet/Opus on the same subscription.',
  },
  google: {
    id: 'google',
    name: 'Google',
    shortBadge: 'GOOG',
    description: 'Provider for Gemini Pro, Flash, Flash-Lite & Gemma open-weight models.',
    defaultServingPlatformId: 'google_gemini_api',
    modelFamilies: ['Gemini', 'Gemma'],
    supportedModelIds: catalogIdsByDev('google'),
    available: true,
    unlockReputation: 0,
    accountRequirements: 'Requires 1 free account slot & active Google AI workspace plan.',
    providerRules: 'Up to 2M context window with shared subscription quota pools.',
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    shortBadge: 'DS',
    description: 'High-efficiency open-weight MoE V3/V4 and R1 reasoning provider.',
    defaultServingPlatformId: 'deepseek_api',
    modelFamilies: ['DeepSeek'],
    supportedModelIds: catalogIdsByDev('deepseek'),
    available: true,
    unlockReputation: 0,
    accountRequirements: 'Requires 1 free account slot.',
    providerRules: 'High throughput RPM/TPM with shared quota pools.',
  },
  xai: {
    id: 'xai',
    name: 'xAI',
    shortBadge: 'xAI',
    description: 'Provider for Grok 3, Grok 4, Grok Fast Reasoning & Grok Code models.',
    defaultServingPlatformId: 'xai_api',
    modelFamilies: ['Grok'],
    supportedModelIds: catalogIdsByDev('xai'),
    available: true,
    unlockReputation: 2,
    accountRequirements: 'Requires 1 free account slot.',
    providerRules: 'Shared Grok quota pool across reasoning and code variants.',
  },
  mistral: {
    id: 'mistral',
    name: 'Mistral AI',
    shortBadge: 'MSTR',
    description: 'European provider for Mistral, Codestral, Devstral, and Pixtral models.',
    defaultServingPlatformId: 'mistral_api',
    modelFamilies: ['Mistral', 'Codestral', 'Devstral', 'Pixtral'],
    supportedModelIds: catalogIdsByDev('mistral'),
    available: true,
    unlockReputation: 2,
    accountRequirements: 'Requires 1 free account slot.',
    providerRules: 'Single subscription grants access to coding & multimodal Mistral models.',
  },
  alibaba_qwen: {
    id: 'alibaba_qwen',
    name: 'Alibaba / Qwen',
    shortBadge: 'QWEN',
    description: 'Provider for Qwen Max/Plus, Qwen3-Coder 480B & QwQ reasoning.',
    defaultServingPlatformId: 'dashscope_api',
    modelFamilies: ['Qwen', 'QwQ'],
    supportedModelIds: catalogIdsByDev('alibaba_qwen'),
    available: true,
    unlockReputation: 2,
    accountRequirements: 'Requires 1 free account slot.',
    providerRules: 'Supports Qwen coding & reasoning models under unified quota.',
  },
  moonshot_kimi: {
    id: 'moonshot_kimi',
    name: 'Moonshot / Kimi',
    shortBadge: 'KIMI',
    description: 'Long-context research and thinking specialist provider (Kimi K2/K3).',
    defaultServingPlatformId: 'moonshot_api',
    modelFamilies: ['Kimi'],
    supportedModelIds: catalogIdsByDev('moonshot_kimi'),
    available: true,
    unlockReputation: 4,
    accountRequirements: 'Requires 1 free account slot.',
    providerRules: 'Long-context document & synthesis allowance.',
  },
  zhipu_glm: {
    id: 'zhipu_glm',
    name: 'Zhipu / GLM',
    shortBadge: 'GLM',
    description: 'Provider for GLM-4.5, GLM-4.6, and GLM-5 Max enterprise models.',
    defaultServingPlatformId: 'zhipu_api',
    modelFamilies: ['GLM'],
    supportedModelIds: catalogIdsByDev('zhipu_glm'),
    available: true,
    unlockReputation: 4,
    accountRequirements: 'Requires 1 free account slot.',
    providerRules: 'Shared quota pool across GLM enterprise variants.',
  },
  minimax: {
    id: 'minimax',
    name: 'MiniMax',
    shortBadge: 'MMAX',
    description: 'Provider for MiniMax-M1/M2/M4 multimodal & agent models.',
    defaultServingPlatformId: 'minimax_api',
    modelFamilies: ['MiniMax'],
    supportedModelIds: catalogIdsByDev('minimax'),
    available: true,
    unlockReputation: 4,
    accountRequirements: 'Requires 1 free account slot.',
    providerRules: 'Shared subscription token allowance.',
  },
  meta_llama: {
    id: 'meta_llama',
    name: 'Meta / Llama Inference',
    shortBadge: 'META',
    description: 'Managed open-weight Llama 3.3 & Llama 4 Scout/Maverick access.',
    defaultServingPlatformId: 'groq',
    modelFamilies: ['Llama'],
    supportedModelIds: catalogIdsByDev('meta_llama'),
    available: true,
    unlockReputation: 0,
    accountRequirements: 'Requires 1 free account slot.',
    providerRules: 'Ultra-high speed LPU & cluster hosting under unified quota.',
  },
  cohere: {
    id: 'cohere',
    name: 'Cohere',
    shortBadge: 'COHR',
    description: 'Enterprise RAG and grounded synthesis provider (Command series).',
    defaultServingPlatformId: 'cohere_api',
    modelFamilies: ['Command'],
    supportedModelIds: catalogIdsByDev('cohere'),
    available: true,
    unlockReputation: 4,
    accountRequirements: 'Requires 1 free account slot.',
    providerRules: 'Shared RAG & writing quota across Command models.',
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter Gateway',
    shortBadge: 'OR',
    description: 'Unified multi-provider gateway exposing 70+ models through one subscription.',
    defaultServingPlatformId: 'openrouter',
    modelFamilies: ['GPT', 'Claude', 'Gemini', 'DeepSeek', 'Grok', 'Qwen', 'Kimi', 'Llama'],
    supportedModelIds: ALL_AVAILABLE_CATALOG_IDS,
    available: true,
    unlockReputation: 5,
    accountRequirements: 'Requires active OpenRouter Gateway account.',
    providerRules: 'One unified gateway subscription shares quota across all bridged models.',
  },
};

export const PROVIDER_LIST: ProviderDefinition[] = Object.values(PROVIDER_REGISTRY);

/**
 * Configurable Game Subscription Plan definitions.
 * Note: Tier names ("Starter", "Professional", "Enterprise", etc.) and allowances
 * are game-defined mechanics, not claims about real-world provider plan names.
 */
const RAW_SUBSCRIPTION_PLANS: Record<
  string,
  Omit<SubscriptionPlanDefinition, 'billingPeriod' | 'monthlyPrice' | 'renewalIntervalDays'> & {
    monthlyPrice?: number;
    renewalIntervalDays?: number;
  }
> = {
  openai_starter: {
    id: 'openai_starter',
    providerId: 'openai',
    tier: 'starter',
    billingModel: 'fixed_subscription',
    name: 'OpenAI Starter Tier',
    description: 'GPT-4o mini, GPT-4.1 mini/nano & GPT-5 mini • 150k/5h • 2M/wk • Concurrency 2',
    isGameDefinedTier: true,
    purchaseCost: 45,
    recurringCost: 45,
    renewalIntervalDays: 30,
    includedModelIds: ['openai/gpt-4o-mini', 'openai/gpt-4.1-mini', 'openai/gpt-4.1-nano', 'openai/gpt-5-mini'],
    fiveHourTokenAllowance: 150_000,
    weeklyTokenAllowance: 2_000_000,
    rpmLimit: 80,
    tpmLimit: 600_000,
    maxContextRestriction: 400_000,
    maxOutputRestriction: 32_768,
    concurrencyLimit: 2,
    spendingAllowanceUsd: 45,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  openai_pro: {
    id: 'openai_pro',
    providerId: 'openai',
    tier: 'professional',
    billingModel: 'fixed_subscription',
    name: 'OpenAI Professional Tier',
    description: 'All GPT-4o, GPT-4.1, GPT-5, o3 & Codex models • 500k/5h • 8M/wk • Concurrency 4',
    isGameDefinedTier: true,
    purchaseCost: 115,
    recurringCost: 115,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('openai'),
    fiveHourTokenAllowance: 500_000,
    weeklyTokenAllowance: 8_000_000,
    rpmLimit: 120,
    tpmLimit: 1_200_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 4,
    spendingAllowanceUsd: 115,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  anthropic_starter: {
    id: 'anthropic_starter',
    providerId: 'anthropic',
    tier: 'starter',
    billingModel: 'fixed_subscription',
    name: 'Anthropic Haiku Starter',
    description: 'Claude 3.5 & 4.5 Haiku fast models • 150k/5h • 2M/wk • Concurrency 2',
    isGameDefinedTier: true,
    purchaseCost: 48,
    recurringCost: 48,
    renewalIntervalDays: 30,
    includedModelIds: ['anthropic/claude-haiku-3.5', 'anthropic/claude-haiku-4.5'],
    fiveHourTokenAllowance: 150_000,
    weeklyTokenAllowance: 2_000_000,
    rpmLimit: 90,
    tpmLimit: 800_000,
    maxContextRestriction: 200_000,
    maxOutputRestriction: 32_000,
    concurrencyLimit: 2,
    spendingAllowanceUsd: 48,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  anthropic_pro: {
    id: 'anthropic_pro',
    providerId: 'anthropic',
    tier: 'premium',
    billingModel: 'fixed_subscription',
    name: 'Anthropic Claude Max Tier',
    description: 'All active Claude Haiku, Sonnet & Opus models • 900k/5h • 12M/wk • Concurrency 4',
    isGameDefinedTier: true,
    purchaseCost: 125,
    recurringCost: 125,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('anthropic'),
    fiveHourTokenAllowance: 900_000,
    weeklyTokenAllowance: 12_000_000,
    rpmLimit: 70,
    tpmLimit: 700_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 4,
    spendingAllowanceUsd: 125,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  google_starter: {
    id: 'google_starter',
    providerId: 'google',
    tier: 'starter',
    billingModel: 'fixed_subscription',
    name: 'Google Flash Starter',
    description: 'Gemini 2.5/3 Flash & Flash-Lite • 220k/5h • 2.6M/wk • Concurrency 2',
    isGameDefinedTier: true,
    purchaseCost: 38,
    recurringCost: 38,
    renewalIntervalDays: 30,
    includedModelIds: ['google/gemini-2.5-flash', 'google/gemini-2.5-flash-lite', 'google/gemini-3-flash'],
    fiveHourTokenAllowance: 220_000,
    weeklyTokenAllowance: 2_600_000,
    rpmLimit: 120,
    tpmLimit: 1_400_000,
    maxContextRestriction: 1_048_576,
    maxOutputRestriction: 65_536,
    concurrencyLimit: 2,
    spendingAllowanceUsd: 38,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  google_pro: {
    id: 'google_pro',
    providerId: 'google',
    tier: 'professional',
    billingModel: 'fixed_subscription',
    name: 'Google AI Pro Workspace',
    description: 'All active Gemini 2.5/3 Pro, Flash & Gemma models • 700k/5h • 8M/wk • Concurrency 5',
    isGameDefinedTier: true,
    purchaseCost: 95,
    recurringCost: 95,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('google'),
    fiveHourTokenAllowance: 700_000,
    weeklyTokenAllowance: 8_000_000,
    rpmLimit: 150,
    tpmLimit: 2_000_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 5,
    spendingAllowanceUsd: 95,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  deepseek_starter: {
    id: 'deepseek_starter',
    providerId: 'deepseek',
    tier: 'starter',
    billingModel: 'fixed_subscription',
    name: 'DeepSeek Open-Weights Starter',
    description: 'DeepSeek-V3 & R1-Distill high-value entry pool • 260k/5h • 2.6M/wk • Concurrency 2',
    isGameDefinedTier: true,
    purchaseCost: 32,
    recurringCost: 32,
    renewalIntervalDays: 30,
    includedModelIds: ['deepseek/deepseek-chat', 'deepseek/deepseek-v3.2'],
    fiveHourTokenAllowance: 260_000,
    weeklyTokenAllowance: 2_600_000,
    rpmLimit: 90,
    tpmLimit: 900_000,
    maxContextRestriction: 128_000,
    maxOutputRestriction: 16_384,
    concurrencyLimit: 2,
    spendingAllowanceUsd: 32,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  deepseek_pro: {
    id: 'deepseek_pro',
    providerId: 'deepseek',
    tier: 'advanced',
    billingModel: 'fixed_subscription',
    name: 'DeepSeek Value Pool',
    description: 'DeepSeek-V3, V3.2, V4 Pro & DeepSeek-R1 • 750k/5h • 8.5M/wk • Concurrency 5',
    isGameDefinedTier: true,
    purchaseCost: 74,
    recurringCost: 74,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('deepseek'),
    fiveHourTokenAllowance: 750_000,
    weeklyTokenAllowance: 8_500_000,
    rpmLimit: 120,
    tpmLimit: 1_500_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 5,
    spendingAllowanceUsd: 74,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  xai_pro: {
    id: 'xai_pro',
    providerId: 'xai',
    tier: 'professional',
    billingModel: 'fixed_subscription',
    name: 'xAI Grok Developer Tier',
    description: 'All Grok 3, Grok 4 & Grok Code models • 550k/5h • 7.5M/wk • Concurrency 4',
    isGameDefinedTier: true,
    purchaseCost: 98,
    recurringCost: 98,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('xai'),
    fiveHourTokenAllowance: 550_000,
    weeklyTokenAllowance: 7_500_000,
    rpmLimit: 100,
    tpmLimit: 1_200_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 4,
    spendingAllowanceUsd: 98,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  mistral_pro: {
    id: 'mistral_pro',
    providerId: 'mistral',
    tier: 'advanced',
    billingModel: 'fixed_subscription',
    name: 'Mistral & Codestral Suite',
    description: 'Mistral Large/Medium/Small, Codestral, Devstral & Pixtral • 600k/5h • 8M/wk • Concurrency 4',
    isGameDefinedTier: true,
    purchaseCost: 88,
    recurringCost: 88,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('mistral'),
    fiveHourTokenAllowance: 600_000,
    weeklyTokenAllowance: 8_000_000,
    rpmLimit: 100,
    tpmLimit: 1_200_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 4,
    spendingAllowanceUsd: 88,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  qwen_pro: {
    id: 'qwen_pro',
    providerId: 'alibaba_qwen',
    tier: 'advanced',
    billingModel: 'fixed_subscription',
    name: 'Alibaba Qwen Max & Coder',
    description: 'Qwen Max, Plus, Qwen3-Coder 480B & QwQ • 700k/5h • 8.5M/wk • Concurrency 5',
    isGameDefinedTier: true,
    purchaseCost: 82,
    recurringCost: 82,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('alibaba_qwen'),
    fiveHourTokenAllowance: 700_000,
    weeklyTokenAllowance: 8_500_000,
    rpmLimit: 120,
    tpmLimit: 1_400_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 5,
    spendingAllowanceUsd: 82,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  kimi_pro: {
    id: 'kimi_pro',
    providerId: 'moonshot_kimi',
    tier: 'professional',
    billingModel: 'fixed_subscription',
    name: 'Moonshot Kimi Long-Context',
    description: 'Kimi K2 Instruct, K2 Thinking & K3 Pro • 600k/5h • 8M/wk • Concurrency 4',
    isGameDefinedTier: true,
    purchaseCost: 86,
    recurringCost: 86,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('moonshot_kimi'),
    fiveHourTokenAllowance: 600_000,
    weeklyTokenAllowance: 8_000_000,
    rpmLimit: 80,
    tpmLimit: 900_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 4,
    spendingAllowanceUsd: 86,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  glm_pro: {
    id: 'glm_pro',
    providerId: 'zhipu_glm',
    tier: 'advanced',
    billingModel: 'fixed_subscription',
    name: 'Zhipu GLM Studio Tier',
    description: 'GLM-4.5, GLM-4.6 & GLM-5 Max • 650k/5h • 8M/wk • Concurrency 5',
    isGameDefinedTier: true,
    purchaseCost: 80,
    recurringCost: 80,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('zhipu_glm'),
    fiveHourTokenAllowance: 650_000,
    weeklyTokenAllowance: 8_000_000,
    rpmLimit: 90,
    tpmLimit: 1_000_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 5,
    spendingAllowanceUsd: 80,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  minimax_pro: {
    id: 'minimax_pro',
    providerId: 'minimax',
    tier: 'advanced',
    billingModel: 'fixed_subscription',
    name: 'MiniMax Multimodal Tier',
    description: 'MiniMax M1, M2 & M4 Pro • 650k/5h • 8M/wk • Concurrency 5',
    isGameDefinedTier: true,
    purchaseCost: 78,
    recurringCost: 78,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('minimax'),
    fiveHourTokenAllowance: 650_000,
    weeklyTokenAllowance: 8_000_000,
    rpmLimit: 90,
    tpmLimit: 1_000_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 5,
    spendingAllowanceUsd: 78,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  llama_pro: {
    id: 'llama_pro',
    providerId: 'meta_llama',
    tier: 'advanced',
    billingModel: 'fixed_subscription',
    name: 'Meta Llama Fast Cluster',
    description: 'Llama 3.3 70B & Llama 4 Scout/Maverick • 750k/5h • 8.5M/wk • Concurrency 5',
    isGameDefinedTier: true,
    purchaseCost: 76,
    recurringCost: 76,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('meta_llama'),
    fiveHourTokenAllowance: 750_000,
    weeklyTokenAllowance: 8_500_000,
    rpmLimit: 140,
    tpmLimit: 1_800_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 5,
    spendingAllowanceUsd: 76,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  cohere_pro: {
    id: 'cohere_pro',
    providerId: 'cohere',
    tier: 'advanced',
    billingModel: 'fixed_subscription',
    name: 'Cohere Command Enterprise',
    description: 'Command A, Command A Vision & Command R+ • 550k/5h • 7.5M/wk • Concurrency 4',
    isGameDefinedTier: true,
    purchaseCost: 92,
    recurringCost: 92,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('cohere'),
    fiveHourTokenAllowance: 550_000,
    weeklyTokenAllowance: 7_500_000,
    rpmLimit: 70,
    tpmLimit: 700_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 4,
    spendingAllowanceUsd: 92,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  openrouter_enterprise: {
    id: 'openrouter_enterprise',
    providerId: 'openrouter',
    tier: 'enterprise',
    billingModel: 'fixed_subscription',
    name: 'OpenRouter Multi-Provider Pro',
    description: 'Unified gateway to 70+ models across 14 labs • 950k/5h • 12M/wk • Concurrency 6',
    isGameDefinedTier: true,
    purchaseCost: 175,
    recurringCost: 175,
    renewalIntervalDays: 30,
    includedModelIds: [...ALL_AVAILABLE_CATALOG_IDS],
    fiveHourTokenAllowance: 950_000,
    weeklyTokenAllowance: 12_000_000,
    rpmLimit: 150,
    tpmLimit: 2_000_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 6,
    spendingAllowanceUsd: 175,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  openai_scale: {
    id: 'openai_scale',
    providerId: 'openai',
    tier: 'enterprise',
    billingModel: 'fixed_subscription',
    pricingSourceUrl: 'https://platform.openai.com/pricing/',
    pricingEffectiveDate: '2026-12-07',
    isSimulationEstimate: true,
    name: 'OpenAI Team Scale Tier',
    description: 'High-volume GPT/o3/Codex team pool • 2.2M/5h • 32M/wk • Concurrency 8',
    isGameDefinedTier: true,
    purchaseCost: 280,
    recurringCost: 280,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('openai'),
    fiveHourTokenAllowance: 2_200_000,
    weeklyTokenAllowance: 32_000_000,
    rpmLimit: 240,
    tpmLimit: 3_500_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 8,
    spendingAllowanceUsd: 280,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  openai_api_payg: {
    id: 'openai_api_payg',
    providerId: 'openai',
    tier: 'enterprise',
    billingModel: 'pay_as_you_go_api',
    pricingSourceUrl: 'https://help.openai.com/en/articles/8264644-setting-up-prepaid-api-billing',
    pricingEffectiveDate: '2026-12-07',
    isSimulationEstimate: false,
    name: 'OpenAI API Pay-As-You-Go (Prepaid)',
    description: '$200 Prepaid API Credits • Pay real per-model $/1M token usage ($350 monthly cap)',
    isGameDefinedTier: true,
    purchaseCost: 200,
    recurringCost: 0,
    monthlyPrice: 0,
    initialPrepaidCreditUsd: 200,
    defaultMonthlySpendingCapUsd: 350,
    includedModelIds: catalogIdsByDev('openai'),
    fiveHourTokenAllowance: 4_000_000,
    weeklyTokenAllowance: 60_000_000,
    rpmLimit: 500,
    tpmLimit: 6_000_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 8,
    spendingAllowanceUsd: 350,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  google_scale: {
    id: 'google_scale',
    providerId: 'google',
    tier: 'enterprise',
    billingModel: 'fixed_subscription',
    pricingSourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing/',
    pricingEffectiveDate: '2026-12-07',
    isSimulationEstimate: true,
    name: 'Google AI Ultra Workspace',
    description: 'High-throughput Gemini 2.5/3 Pro & Flash pool • 2.8M/5h • 38M/wk • Concurrency 8',
    isGameDefinedTier: true,
    purchaseCost: 245,
    recurringCost: 245,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('google'),
    fiveHourTokenAllowance: 2_800_000,
    weeklyTokenAllowance: 38_000_000,
    rpmLimit: 300,
    tpmLimit: 4_500_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 8,
    spendingAllowanceUsd: 245,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  google_api_payg: {
    id: 'google_api_payg',
    providerId: 'google',
    tier: 'enterprise',
    billingModel: 'pay_as_you_go_api',
    pricingSourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing/',
    pricingEffectiveDate: '2026-12-07',
    isSimulationEstimate: false,
    name: 'Google Gemini API Pay-As-You-Go (Prepaid)',
    description: '$180 Prepaid API Credits • Usage-based Gemini $/1M token billing ($350 monthly cap)',
    isGameDefinedTier: true,
    purchaseCost: 180,
    recurringCost: 0,
    monthlyPrice: 0,
    initialPrepaidCreditUsd: 180,
    defaultMonthlySpendingCapUsd: 350,
    includedModelIds: catalogIdsByDev('google'),
    fiveHourTokenAllowance: 5_000_000,
    weeklyTokenAllowance: 70_000_000,
    rpmLimit: 600,
    tpmLimit: 8_000_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 8,
    spendingAllowanceUsd: 350,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  anthropic_scale: {
    id: 'anthropic_scale',
    providerId: 'anthropic',
    tier: 'enterprise',
    billingModel: 'fixed_subscription',
    pricingSourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
    pricingEffectiveDate: '2026-12-07',
    isSimulationEstimate: true,
    name: 'Anthropic Team Max Pool',
    description: 'Large Claude Opus/Sonnet/Haiku engineering pool • 2.2M/5h • 32M/wk • Concurrency 8',
    isGameDefinedTier: true,
    purchaseCost: 295,
    recurringCost: 295,
    renewalIntervalDays: 30,
    includedModelIds: catalogIdsByDev('anthropic'),
    fiveHourTokenAllowance: 2_200_000,
    weeklyTokenAllowance: 32_000_000,
    rpmLimit: 200,
    tpmLimit: 3_000_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 8,
    spendingAllowanceUsd: 295,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  anthropic_api_payg: {
    id: 'anthropic_api_payg',
    providerId: 'anthropic',
    tier: 'enterprise',
    billingModel: 'pay_as_you_go_api',
    pricingSourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
    pricingEffectiveDate: '2026-12-07',
    isSimulationEstimate: false,
    name: 'Anthropic Claude API Pay-As-You-Go (Prepaid)',
    description: '$220 Prepaid API Credits • Usage-based Claude $/1M token billing ($400 monthly cap)',
    isGameDefinedTier: true,
    purchaseCost: 220,
    recurringCost: 0,
    monthlyPrice: 0,
    initialPrepaidCreditUsd: 220,
    defaultMonthlySpendingCapUsd: 400,
    includedModelIds: catalogIdsByDev('anthropic'),
    fiveHourTokenAllowance: 4_000_000,
    weeklyTokenAllowance: 60_000_000,
    rpmLimit: 400,
    tpmLimit: 6_000_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 8,
    spendingAllowanceUsd: 400,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  deepseek_api_payg: {
    id: 'deepseek_api_payg',
    providerId: 'deepseek',
    tier: 'enterprise',
    billingModel: 'pay_as_you_go_api',
    name: 'DeepSeek API Pay-As-You-Go (Prepaid)',
    description: '$120 Prepaid API Credits • Usage-based DeepSeek $/1M token billing ($250 monthly cap)',
    isGameDefinedTier: true,
    purchaseCost: 120,
    recurringCost: 0,
    monthlyPrice: 0,
    initialPrepaidCreditUsd: 120,
    defaultMonthlySpendingCapUsd: 250,
    includedModelIds: catalogIdsByDev('deepseek'),
    fiveHourTokenAllowance: 5_000_000,
    weeklyTokenAllowance: 70_000_000,
    rpmLimit: 500,
    tpmLimit: 6_000_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 8,
    spendingAllowanceUsd: 250,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
  openrouter_api_payg: {
    id: 'openrouter_api_payg',
    providerId: 'openrouter',
    tier: 'enterprise',
    billingModel: 'pay_as_you_go_api',
    name: 'OpenRouter API Pay-As-You-Go (Prepaid)',
    description: '$250 Prepaid API Credits • Direct multi-model API pass-through ($500 monthly cap)',
    isGameDefinedTier: true,
    purchaseCost: 250,
    recurringCost: 0,
    monthlyPrice: 0,
    initialPrepaidCreditUsd: 250,
    defaultMonthlySpendingCapUsd: 500,
    includedModelIds: [...ALL_AVAILABLE_CATALOG_IDS],
    fiveHourTokenAllowance: 4_500_000,
    weeklyTokenAllowance: 65_000_000,
    rpmLimit: 450,
    tpmLimit: 6_000_000,
    maxContextRestriction: null,
    maxOutputRestriction: null,
    concurrencyLimit: 8,
    spendingAllowanceUsd: 500,
    accountSlotRequirement: 1,
    resetPolicy: { sessionWindowHours: 5, weeklyResetDay: 1 },
  },
};

export const SUBSCRIPTION_PLAN_REGISTRY: Record<string, SubscriptionPlanDefinition> =
  Object.fromEntries(
    Object.entries(RAW_SUBSCRIPTION_PLANS).map(([id, raw]) => {
      const billingModel: BillingModel = raw.billingModel ?? 'fixed_subscription';
      const price =
        billingModel === 'pay_as_you_go_api'
          ? 0
          : Math.max(15, Math.round(raw.monthlyPrice ?? raw.recurringCost ?? raw.purchaseCost));
      const initialCredit =
        billingModel === 'pay_as_you_go_api'
          ? Math.max(50, Math.round(raw.initialPrepaidCreditUsd ?? raw.purchaseCost))
          : 0;
      const purchaseCost =
        billingModel === 'pay_as_you_go_api' ? initialCredit : price;
      return [
        id,
        {
          ...raw,
          billingModel,
          billingPeriod: 'monthly' as const,
          monthlyPrice: price,
          initialPrepaidCreditUsd: initialCredit,
          defaultMonthlySpendingCapUsd:
            raw.defaultMonthlySpendingCapUsd ?? raw.spendingAllowanceUsd ?? undefined,
          purchaseCost,
          recurringCost: price,
          renewalIntervalDays: MONTHLY_SUBSCRIPTION_DAYS,
        },
      ];
    })
  );

export const SUBSCRIPTION_PLAN_LIST: SubscriptionPlanDefinition[] = Object.values(
  SUBSCRIPTION_PLAN_REGISTRY
);

export function getPlansForProvider(providerId: string): SubscriptionPlanDefinition[] {
  return SUBSCRIPTION_PLAN_LIST.filter((p) => p.providerId === providerId);
}

export interface ProviderPlanEconomics {
  planId: string;
  providerId: string;
  billingModel: BillingModel;
  monthlyFixedCostUsd: number;
  initialPrepaidCreditUsd: number;
  defaultMonthlySpendingCapUsd: number | null;
  fiveHourLimitTokens: number;
  weeklyLimitTokens: number;
  effectiveWeeklyQuota: number;
  effectiveMonthlyQuota: number;
  concurrencyLimit: number;
  costPerMillionUsableTokensUsd: number | null;
  blendedModelRatePerMillionUsd: number;
}

/**
 * Canonical economy normalizer used consistently across Store UI, Comparison Audits, and Tests.
 */
export function evaluateProviderPlanEconomics(
  plan: SubscriptionPlanDefinition
): ProviderPlanEconomics {
  const effectiveWeeklyQuota = Math.min(
    plan.weeklyTokenAllowance,
    plan.fiveHourTokenAllowance * ELIGIBLE_FIVE_HOUR_WINDOWS_PER_WEEK
  );
  const effectiveMonthlyQuota = Math.round(effectiveWeeklyQuota * (30 / 7));

  let rateSum = 0;
  let rateCount = 0;
  for (const modelId of plan.includedModelIds) {
    const spec = EXTENDED_CATALOG_MODELS[modelId];
    if (
      spec?.pricing.standardInputPerMillion !== null &&
      spec?.pricing.standardInputPerMillion !== undefined &&
      spec.pricing.outputPerMillion !== null &&
      spec.pricing.outputPerMillion !== undefined
    ) {
      // Typical 75% input / 25% output blend
      rateSum +=
        spec.pricing.standardInputPerMillion * 0.75 +
        spec.pricing.outputPerMillion * 0.25;
      rateCount += 1;
    }
  }
  const blendedModelRatePerMillionUsd =
    rateCount > 0 ? Math.round((rateSum / rateCount) * 1000) / 1000 : 1.5;

  const costPerMillionUsableTokensUsd =
    plan.billingModel === 'pay_as_you_go_api'
      ? blendedModelRatePerMillionUsd
      : effectiveMonthlyQuota > 0
      ? Math.round((plan.monthlyPrice / (effectiveMonthlyQuota / 1_000_000)) * 100) / 100
      : null;

  return {
    planId: plan.id,
    providerId: plan.providerId,
    billingModel: plan.billingModel ?? 'fixed_subscription',
    monthlyFixedCostUsd: plan.monthlyPrice,
    initialPrepaidCreditUsd: plan.initialPrepaidCreditUsd ?? 0,
    defaultMonthlySpendingCapUsd: plan.defaultMonthlySpendingCapUsd ?? plan.spendingAllowanceUsd,
    fiveHourLimitTokens: plan.fiveHourTokenAllowance,
    weeklyLimitTokens: plan.weeklyTokenAllowance,
    effectiveWeeklyQuota,
    effectiveMonthlyQuota,
    concurrencyLimit: plan.concurrencyLimit,
    costPerMillionUsableTokensUsd,
    blendedModelRatePerMillionUsd,
  };
}

/**
 * Provider-specific simulated accounting profiles grounded in official tokenization &
 * pricing structures (OpenAI API pricing/token counting & Google Gemini API pricing).
 */
export const PROVIDER_ACCOUNTING_PROFILES: Record<
  string,
  import('./types').ProviderAccountingProfile
> = {
  openai: {
    providerId: 'openai',
    charsPerToken: 3.7,
    reasoningBillingMode: 'included_in_output',
    cachedInputQuotaWeight: 1.0,
    toolOverheadTokensPerTool: 18,
    pricingReferenceUrl: 'https://developers.openai.com/api/docs/pricing',
    lastReviewedDate: '2026-12-07',
  },
  google: {
    providerId: 'google',
    charsPerToken: 3.9,
    reasoningBillingMode: 'included_in_output',
    cachedInputQuotaWeight: 1.0,
    toolOverheadTokensPerTool: 16,
    pricingReferenceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    lastReviewedDate: '2026-12-07',
  },
  anthropic: {
    providerId: 'anthropic',
    charsPerToken: 3.5,
    reasoningBillingMode: 'included_in_output',
    cachedInputQuotaWeight: 1.0,
    toolOverheadTokensPerTool: 22,
    pricingReferenceUrl: 'https://developers.openai.com/api/docs/guides/token-counting',
    lastReviewedDate: '2026-12-07',
  },
  deepseek: {
    providerId: 'deepseek',
    charsPerToken: 3.6,
    reasoningBillingMode: 'included_in_output',
    cachedInputQuotaWeight: 1.0,
    toolOverheadTokensPerTool: 18,
    pricingReferenceUrl: 'https://developers.openai.com/api/docs/guides/token-counting',
    lastReviewedDate: '2026-12-07',
  },
};

export function getProviderAccountingProfile(providerId: string) {
  return (
    PROVIDER_ACCOUNTING_PROFILES[providerId] ?? {
      providerId,
      charsPerToken: 3.6,
      reasoningBillingMode: 'included_in_output' as const,
      cachedInputQuotaWeight: 1.0,
      toolOverheadTokensPerTool: 18,
      pricingReferenceUrl: 'https://developers.openai.com/api/docs/guides/token-counting',
      lastReviewedDate: '2026-12-07',
    }
  );
}
