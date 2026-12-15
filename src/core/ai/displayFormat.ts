import { EXTENDED_CATALOG_MODELS, MODEL_DEVELOPERS } from './modelCatalog';
import { PROVIDER_REGISTRY, SUBSCRIPTION_PLAN_REGISTRY } from './providers';
import { AiAccountState, CoreModelSpec } from './types';

const ROUTER_ALIAS_LABELS: Record<string, string> = {
  best_coding: 'Best Coding Model',
  best_reasoning: 'Best Reasoning Model',
  fast_cheap: 'Fast & Economical Model',
  long_context: 'Long Context Model',
  vision_multimodal: 'Vision Multimodal Model',
  balanced_general: 'Balanced General Model',
};

const LEGACY_DISPLAY_NAME_PATTERN =
  /\b(openai|anthropic|google|gemini|claude|gpt|deepseek|xai|grok|mistral|codestral|alibaba|qwen|moonshot|kimi|zhipu|glm|minimax|meta|llama|cohere|command|openrouter|chatgpt)\b/i;

function rewriteLegacyAccountName(
  displayName: string,
  providerId: string,
  planId?: string
): string {
  if (!displayName || !LEGACY_DISPLAY_NAME_PATTERN.test(displayName)) {
    return displayName;
  }
  const provName = PROVIDER_REGISTRY[providerId]?.name ?? 'AI Provider';
  const planName = planId ? SUBSCRIPTION_PLAN_REGISTRY[planId]?.name : undefined;
  const numMatch = displayName.match(/#\s*(\d+)/);
  if (numMatch) {
    return `${provName} — Account #${numMatch[1]}`;
  }
  return planName ?? provName;
}

/**
 * Resolves a player-facing fictional provider name from an internal providerId.
 * Never returns raw vendor IDs such as "openai" or "anthropic".
 */
export function getProviderDisplayName(
  providerId: string | null | undefined,
  fallback = 'AI Provider'
): string {
  if (!providerId) return fallback;
  return (
    PROVIDER_REGISTRY[providerId]?.name ??
    MODEL_DEVELOPERS[providerId]?.name ??
    fallback
  );
}

/**
 * Resolves a player-facing fictional model name from an internal modelId or router alias.
 * Never returns raw vendor/model IDs such as "anthropic/claude-haiku-3.5".
 */
export function getModelDisplayName(
  modelId: string | null | undefined,
  models?: Record<string, CoreModelSpec>,
  fallback = 'AI Model'
): string {
  if (!modelId) return fallback;
  const trimmed = modelId.trim();
  if (!trimmed) return fallback;

  if (ROUTER_ALIAS_LABELS[trimmed]) {
    return ROUTER_ALIAS_LABELS[trimmed];
  }

  const fromMap = models?.[trimmed]?.officialName;
  if (fromMap && !fromMap.includes('/')) {
    return fromMap;
  }

  const fromCatalog = EXTENDED_CATALOG_MODELS[trimmed]?.officialName;
  if (fromCatalog) {
    return fromCatalog;
  }

  // Fallback for unknown/custom IDs: never leak a vendor prefix like "anthropic/..."
  if (trimmed.includes('/')) {
    return fallback;
  }
  return trimmed;
}

/**
 * Resolves a player-facing fictional technical slug (e.g. "veridian/quill-3.5-swift").
 */
export function getModelDisplaySlug(
  modelId: string | null | undefined,
  models?: Record<string, CoreModelSpec>
): string {
  if (!modelId) return 'ai-model';
  const spec = models?.[modelId] ?? EXTENDED_CATALOG_MODELS[modelId];
  return spec?.displaySlug ?? getModelDisplayName(modelId, models);
}

/**
 * Resolves a player-facing fictional plan name from an internal planId/planKey.
 */
export function getPlanDisplayName(
  planId: string | null | undefined,
  fallback = 'Subscription Plan'
): string {
  if (!planId) return fallback;
  return SUBSCRIPTION_PLAN_REGISTRY[planId]?.name ?? fallback;
}

/**
 * Resolves a player-facing account name from an internal accountId.
 * Automatically rebrands legacy saved display names and never leaks raw acct_... IDs.
 */
export function getAccountDisplayName(
  accountId: string | null | undefined,
  accounts?: Record<string, AiAccountState>,
  fallback = 'AI Account'
): string {
  if (!accountId) return fallback;
  const acct = accounts?.[accountId];
  if (!acct?.displayName) return fallback;
  return rewriteLegacyAccountName(
    acct.displayName,
    acct.providerId,
    acct.planKey ?? acct.planId
  );
}

const LEGACY_TEXT_BRAND_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bAI Factory Simulator\b/gi, 'Vibe Code Simulator'],
  [/\bAI Factory HQ\b/gi, 'Vibe Studio HQ'],
  [/\bAI Factory\b/gi, 'Vibe Studio'],
  [/Xưởng AI/gi, 'Vibe Studio'],
  [/\bOpenAI\b/gi, 'AetherMind Labs'],
  [/\bAnthropic\b/gi, 'Veridian Research'],
  [/\bGoogle Gemini\b/gi, 'Solstice Prism'],
  [/\bDeepSeek\b/gi, 'Kestrel Compute'],
  [/\bOpenRouter\b/gi, 'Switchboard Mesh'],
  [/\bChatGPT\b/gi, 'AetherMind Chat'],
  [/\bClaude\b/gi, 'Quill'],
  [/\bGemini\b/gi, 'Prism'],
];

/**
 * Sanitizes persisted historical strings (deliverable summaries, version notes, ledger descriptions)
 * so legacy saves loaded after the rebrand never surface raw model IDs or old brand names.
 */
export function sanitizeLegacyBrandText(text: string): string {
  if (!text) return text;
  let next = text;

  // Replace any known raw internal model IDs (e.g. "anthropic/claude-opus-4.5") with their fictional officialName
  next = next.replace(
    /\b(?:openai|anthropic|google|deepseek|xai|mistral|qwen|kimi|glm|minimax|meta|cohere|microsoft|amazon)\/[a-z0-9._-]+\b/gi,
    (match) => getModelDisplayName(match.toLowerCase())
  );

  // Replace raw providerId tokens in known "... via openai (...)" patterns
  next = next.replace(
    /\bvia\s+(openai|anthropic|google|deepseek|xai|mistral|alibaba_qwen|moonshot_kimi|zhipu_glm|minimax|meta_llama|cohere|openrouter)\b/gi,
    (_m, provId: string) => `via ${getProviderDisplayName(provId.toLowerCase())}`
  );

  for (const [pattern, replacement] of LEGACY_TEXT_BRAND_REPLACEMENTS) {
    next = next.replace(pattern, replacement);
  }
  return next;
}
