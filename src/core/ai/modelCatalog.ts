import { CoreModelSpec, ModelLifecycleStatus, PricingStatus, TaskCategory } from './types';

export interface ModelDeveloperSpec {
  id: string;
  name: string;
  country: string;
  openWeightsFocus: boolean;
  summary: string;
}

export interface ServingPlatformSpec {
  id: string;
  name: string;
  kind: 'first_party_api' | 'cloud_hyperscaler' | 'inference_specialist' | 'aggregator' | 'local_runtime' | 'simulated_gateway';
  supportsPromptCaching: boolean;
  latencyFactor: number;
}

export const MODEL_DEVELOPERS: Record<string, ModelDeveloperSpec> = {
  openai: { id: 'openai', name: 'OpenAI', country: 'US', openWeightsFocus: false, summary: 'GPT, o-series reasoning & Codex coding specialists' },
  anthropic: { id: 'anthropic', name: 'Anthropic', country: 'US', openWeightsFocus: false, summary: 'Claude model family focused on coding, writing & long-horizon agents' },
  google: { id: 'google', name: 'Google DeepMind', country: 'US', openWeightsFocus: false, summary: 'Gemini & Gemma families with native multimodal & 1M–2M context' },
  deepseek: { id: 'deepseek', name: 'DeepSeek', country: 'CN', openWeightsFocus: true, summary: 'MoE open-weight V-series and R1 reasoning efficiency leaders' },
  xai: { id: 'xai', name: 'xAI', country: 'US', openWeightsFocus: false, summary: 'Grok frontier reasoning and fast agentic families' },
  mistral: { id: 'mistral', name: 'Mistral AI', country: 'FR', openWeightsFocus: true, summary: 'European enterprise Mistral, Codestral, Devstral & Pixtral models' },
  alibaba_qwen: { id: 'alibaba_qwen', name: 'Alibaba Qwen', country: 'CN', openWeightsFocus: true, summary: 'Qwen3/3.5/4, Qwen-Coder & QwQ reasoning architectures' },
  moonshot_kimi: { id: 'moonshot_kimi', name: 'Moonshot AI (Kimi)', country: 'CN', openWeightsFocus: true, summary: 'Kimi K2/K3 ultra-long-context research and coding agents' },
  zhipu_glm: { id: 'zhipu_glm', name: 'Zhipu AI (GLM)', country: 'CN', openWeightsFocus: true, summary: 'GLM-4/GLM-5 bilingual enterprise & coding models' },
  minimax: { id: 'minimax', name: 'MiniMax', country: 'CN', openWeightsFocus: true, summary: 'MiniMax M1/M2/M4 long-context & multimodal voice/text series' },
  meta_llama: { id: 'meta_llama', name: 'Meta (Llama)', country: 'US', openWeightsFocus: true, summary: 'Open-weight Llama 3.3 & Llama 4 Scout/Maverick/Behemoth series' },
  cohere: { id: 'cohere', name: 'Cohere', country: 'CA', openWeightsFocus: true, summary: 'Enterprise RAG, structured grounding & Command series' },
  microsoft_phi: { id: 'microsoft_phi', name: 'Microsoft Research (Phi)', country: 'US', openWeightsFocus: true, summary: 'Compact high-efficiency reasoning SLMs for edge & routing' },
  amazon_nova: { id: 'amazon_nova', name: 'Amazon (Nova)', country: 'US', openWeightsFocus: false, summary: 'Bedrock-native multimodal & enterprise Nova series' },
};

export const SERVING_PLATFORMS: Record<string, ServingPlatformSpec> = {
  openai_api: { id: 'openai_api', name: 'OpenAI Platform API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.0 },
  anthropic_api: { id: 'anthropic_api', name: 'Anthropic Messages API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.0 },
  google_gemini_api: { id: 'google_gemini_api', name: 'Google Gemini API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 0.95 },
  deepseek_api: { id: 'deepseek_api', name: 'DeepSeek Platform', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.05 },
  xai_api: { id: 'xai_api', name: 'xAI API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.0 },
  mistral_api: { id: 'mistral_api', name: 'La Plateforme (Mistral)', kind: 'first_party_api', supportsPromptCaching: false, latencyFactor: 1.0 },
  dashscope_api: { id: 'dashscope_api', name: 'Alibaba DashScope', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.05 },
  moonshot_api: { id: 'moonshot_api', name: 'Moonshot Open Platform', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.1 },
  zhipu_api: { id: 'zhipu_api', name: 'Zhipu BigModel API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.05 },
  minimax_api: { id: 'minimax_api', name: 'MiniMax Open API', kind: 'first_party_api', supportsPromptCaching: false, latencyFactor: 1.05 },
  cohere_api: { id: 'cohere_api', name: 'Cohere Platform', kind: 'first_party_api', supportsPromptCaching: false, latencyFactor: 1.0 },
  aws_bedrock: { id: 'aws_bedrock', name: 'AWS Bedrock', kind: 'cloud_hyperscaler', supportsPromptCaching: true, latencyFactor: 1.05 },
  google_vertex: { id: 'google_vertex', name: 'Google Cloud Vertex AI', kind: 'cloud_hyperscaler', supportsPromptCaching: true, latencyFactor: 1.0 },
  azure_foundry: { id: 'azure_foundry', name: 'Azure AI Foundry', kind: 'cloud_hyperscaler', supportsPromptCaching: true, latencyFactor: 1.05 },
  groq: { id: 'groq', name: 'Groq LPU Inference', kind: 'inference_specialist', supportsPromptCaching: false, latencyFactor: 0.45 },
  together_ai: { id: 'together_ai', name: 'Together AI', kind: 'inference_specialist', supportsPromptCaching: false, latencyFactor: 0.85 },
  fireworks_ai: { id: 'fireworks_ai', name: 'Fireworks AI', kind: 'inference_specialist', supportsPromptCaching: true, latencyFactor: 0.7 },
  openrouter: { id: 'openrouter', name: 'OpenRouter Gateway', kind: 'aggregator', supportsPromptCaching: true, latencyFactor: 1.08 },
  local_ollama: { id: 'local_ollama', name: 'Local Workstation Runtime', kind: 'local_runtime', supportsPromptCaching: true, latencyFactor: 1.3 },
};

interface SeedRow {
  id: string;
  dev: string;
  plat: string;
  extraPlats?: string[];
  family: string;
  name: string;
  apiId: string;
  ver: string;
  ctx: number;
  maxOut: number;
  inP: number | null;
  cacheP: number | null;
  outP: number | null;
  rpm: number;
  tpm: number;
  spd: number;
  code: number;
  rsn: number;
  wrt: number;
  res: number;
  vis?: boolean;
  aud?: boolean;
  tool?: boolean;
  status?: ModelLifecycleStatus;
  pricingStatus?: PricingStatus;
}

function buildCatalogEntry(r: SeedRow): CoreModelSpec {
  const status = r.status ?? 'active';
  const available = status === 'active' || status === 'preview';
  const pricingStatus: PricingStatus =
    r.pricingStatus ?? (r.inP === null || r.outP === null ? 'unknown' : 'simulated_reference');

  return {
    id: r.id,
    originId: r.dev,
    developerId: r.dev,
    servingPlatformId: r.plat,
    supportedServingPlatforms: [r.plat, ...(r.extraPlats ?? []), 'openrouter'],
    supportedEndpoints: ['chat', 'tools'],
    family: r.family,
    officialName: r.name,
    apiIdentifier: r.apiId,
    version: r.ver,
    lifecycleStatus: status,
    contextWindow: r.ctx,
    maxOutputTokens: r.maxOut,
    available,
    rpmLimit: r.rpm,
    tpmLimit: r.tpm,
    capabilities: {
      speed: r.spd,
      coding: r.code,
      reasoning: r.rsn,
      writing: r.wrt,
      research: r.res,
      vision: r.vis ?? false,
      audio: r.aud ?? false,
      toolCalling: r.tool ?? true,
      structuredOutput: true,
    },
    pricing: {
      pricingVersion: 'game-ref-2026-12',
      pricingStatus,
      currency: 'USD',
      standardInputPerMillion: r.inP,
      cachedInputPerMillion: r.cacheP,
      cacheWritePerMillion: r.inP !== null ? Math.round(r.inP * 1.25 * 1000) / 1000 : null,
      outputPerMillion: r.outP,
      reasoningPerMillion: 0,
      perToolCallCharge: 0,
      cachedIsSubsetOfInput: true,
      billReasoningSeparately: false,
    },
    lastVerifiedDate: '2026-12-06',
    sourceReference: 'AI Factory Simulator Reference Registry (Game Balance Model — Verify live provider docs for real-world rates)',
  };
}

const RAW_SEED_MODELS: SeedRow[] = [
  // OpenAI (9)
  { id: 'openai/gpt-4o', dev: 'openai', plat: 'openai_api', extraPlats: ['azure_foundry'], family: 'GPT', name: 'GPT-4o', apiId: 'gpt-4o-2024-11-20', ver: '2024-11-20', ctx: 128_000, maxOut: 16_384, inP: 2.5, cacheP: 1.25, outP: 10.0, rpm: 60, tpm: 500_000, spd: 82, code: 84, rsn: 80, wrt: 86, res: 82, vis: true, aud: true },
  { id: 'openai/gpt-4o-mini', dev: 'openai', plat: 'openai_api', extraPlats: ['azure_foundry'], family: 'GPT', name: 'GPT-4o mini', apiId: 'gpt-4o-mini', ver: '2024-07-18', ctx: 128_000, maxOut: 16_384, inP: 0.15, cacheP: 0.075, outP: 0.6, rpm: 120, tpm: 1_000_000, spd: 94, code: 72, rsn: 68, wrt: 76, res: 70, vis: true },
  { id: 'openai/gpt-4.1', dev: 'openai', plat: 'openai_api', family: 'GPT', name: 'GPT-4.1', apiId: 'gpt-4.1', ver: '2025-04-14', ctx: 1_047_576, maxOut: 32_768, inP: 2.0, cacheP: 0.5, outP: 8.0, rpm: 80, tpm: 800_000, spd: 80, code: 90, rsn: 86, wrt: 88, res: 88, vis: true },
  { id: 'openai/gpt-4.1-mini', dev: 'openai', plat: 'openai_api', family: 'GPT', name: 'GPT-4.1 mini', apiId: 'gpt-4.1-mini', ver: '2025-04-14', ctx: 1_047_576, maxOut: 32_768, inP: 0.4, cacheP: 0.1, outP: 1.6, rpm: 120, tpm: 1_200_000, spd: 92, code: 82, rsn: 78, wrt: 80, res: 80, vis: true },
  { id: 'openai/gpt-4.1-nano', dev: 'openai', plat: 'openai_api', family: 'GPT', name: 'GPT-4.1 nano', apiId: 'gpt-4.1-nano', ver: '2025-04-14', ctx: 1_047_576, maxOut: 32_768, inP: 0.1, cacheP: 0.025, outP: 0.4, rpm: 200, tpm: 2_000_000, spd: 98, code: 66, rsn: 62, wrt: 70, res: 65, vis: true },
  { id: 'openai/gpt-5', dev: 'openai', plat: 'openai_api', family: 'GPT', name: 'GPT-5', apiId: 'gpt-5', ver: '2025-08', ctx: 400_000, maxOut: 65_536, inP: 1.25, cacheP: 0.125, outP: 10.0, rpm: 80, tpm: 1_000_000, spd: 78, code: 95, rsn: 94, wrt: 93, res: 93, vis: true },
  { id: 'openai/gpt-5-mini', dev: 'openai', plat: 'openai_api', family: 'GPT', name: 'GPT-5 mini', apiId: 'gpt-5-mini', ver: '2025-08', ctx: 400_000, maxOut: 65_536, inP: 0.25, cacheP: 0.025, outP: 2.0, rpm: 140, tpm: 1_500_000, spd: 91, code: 86, rsn: 85, wrt: 84, res: 84, vis: true },
  { id: 'openai/o3', dev: 'openai', plat: 'openai_api', family: 'o-series', name: 'OpenAI o3', apiId: 'o3', ver: '2025-04', ctx: 200_000, maxOut: 100_000, inP: 2.0, cacheP: 0.5, outP: 8.0, rpm: 40, tpm: 400_000, spd: 58, code: 93, rsn: 97, wrt: 83, res: 95, vis: true },
  { id: 'openai/codex-mini', dev: 'openai', plat: 'openai_api', family: 'Codex', name: 'Codex Mini', apiId: 'codex-mini-latest', ver: '2025-05', ctx: 200_000, maxOut: 64_000, inP: 1.5, cacheP: 0.375, outP: 6.0, rpm: 70, tpm: 600_000, spd: 86, code: 92, rsn: 88, wrt: 74, res: 78 },

  // Anthropic (7)
  { id: 'anthropic/claude-haiku-3.5', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock', 'google_vertex'], family: 'Claude', name: 'Claude 3.5 Haiku', apiId: 'claude-3-5-haiku-20241022', ver: '3.5', ctx: 200_000, maxOut: 8_192, inP: 0.8, cacheP: 0.08, outP: 4.0, rpm: 100, tpm: 1_000_000, spd: 93, code: 79, rsn: 74, wrt: 82, res: 76, vis: true },
  { id: 'anthropic/claude-sonnet-4', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock', 'google_vertex'], family: 'Claude', name: 'Claude Sonnet 4', apiId: 'claude-sonnet-4-20250514', ver: '4.0', ctx: 200_000, maxOut: 64_000, inP: 3.0, cacheP: 0.3, outP: 15.0, rpm: 60, tpm: 600_000, spd: 79, code: 93, rsn: 90, wrt: 93, res: 90, vis: true },
  { id: 'anthropic/claude-opus-4', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock'], family: 'Claude', name: 'Claude Opus 4', apiId: 'claude-opus-4-20250514', ver: '4.0', ctx: 200_000, maxOut: 32_000, inP: 15.0, cacheP: 1.5, outP: 75.0, rpm: 25, tpm: 250_000, spd: 55, code: 96, rsn: 95, wrt: 96, res: 94, vis: true },
  { id: 'anthropic/claude-sonnet-4.5', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock', 'google_vertex'], family: 'Claude', name: 'Claude Sonnet 4.5', apiId: 'claude-sonnet-4-5', ver: '4.5', ctx: 1_000_000, maxOut: 64_000, inP: 3.0, cacheP: 0.3, outP: 15.0, rpm: 70, tpm: 700_000, spd: 81, code: 96, rsn: 93, wrt: 95, res: 92, vis: true },
  { id: 'anthropic/claude-haiku-4.5', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock'], family: 'Claude', name: 'Claude Haiku 4.5', apiId: 'claude-haiku-4-5', ver: '4.5', ctx: 200_000, maxOut: 64_000, inP: 1.0, cacheP: 0.1, outP: 5.0, rpm: 120, tpm: 1_200_000, spd: 95, code: 85, rsn: 82, wrt: 86, res: 82, vis: true },
  { id: 'anthropic/claude-opus-4.5', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock'], family: 'Claude', name: 'Claude Opus 4.5', apiId: 'claude-opus-4-5', ver: '4.5', ctx: 1_000_000, maxOut: 64_000, inP: 5.0, cacheP: 0.5, outP: 25.0, rpm: 35, tpm: 350_000, spd: 62, code: 97, rsn: 97, wrt: 97, res: 96, vis: true },
  { id: 'anthropic/claude-2.1-legacy', dev: 'anthropic', plat: 'anthropic_api', family: 'Claude', name: 'Claude 2.1 (Retired)', apiId: 'claude-2.1', ver: '2.1', ctx: 200_000, maxOut: 4_096, inP: null, cacheP: null, outP: null, rpm: 10, tpm: 100_000, spd: 50, code: 55, rsn: 55, wrt: 70, res: 65, tool: false, status: 'deprecated', pricingStatus: 'unknown' },

  // Google Gemini (7)
  { id: 'google/gemini-2.5-pro', dev: 'google', plat: 'google_gemini_api', extraPlats: ['google_vertex'], family: 'Gemini', name: 'Gemini 2.5 Pro', apiId: 'gemini-2.5-pro', ver: '2.5', ctx: 1_048_576, maxOut: 65_536, inP: 1.25, cacheP: 0.31, outP: 10.0, rpm: 60, tpm: 1_000_000, spd: 76, code: 92, rsn: 94, wrt: 89, res: 95, vis: true, aud: true },
  { id: 'google/gemini-2.5-flash', dev: 'google', plat: 'google_gemini_api', extraPlats: ['google_vertex'], family: 'Gemini', name: 'Gemini 2.5 Flash', apiId: 'gemini-2.5-flash', ver: '2.5', ctx: 1_048_576, maxOut: 65_536, inP: 0.3, cacheP: 0.075, outP: 2.5, rpm: 150, tpm: 2_000_000, spd: 95, code: 84, rsn: 83, wrt: 84, res: 86, vis: true, aud: true },
  { id: 'google/gemini-2.5-flash-lite', dev: 'google', plat: 'google_gemini_api', extraPlats: ['google_vertex'], family: 'Gemini', name: 'Gemini 2.5 Flash-Lite', apiId: 'gemini-2.5-flash-lite', ver: '2.5', ctx: 1_048_576, maxOut: 65_536, inP: 0.1, cacheP: 0.025, outP: 0.4, rpm: 250, tpm: 3_000_000, spd: 99, code: 72, rsn: 69, wrt: 74, res: 75, vis: true },
  { id: 'google/gemini-3-pro', dev: 'google', plat: 'google_gemini_api', extraPlats: ['google_vertex'], family: 'Gemini', name: 'Gemini 3 Pro', apiId: 'gemini-3-pro-preview', ver: '3.0', ctx: 2_000_000, maxOut: 65_536, inP: 2.0, cacheP: 0.5, outP: 12.0, rpm: 60, tpm: 1_000_000, spd: 77, code: 95, rsn: 96, wrt: 92, res: 96, vis: true, aud: true, status: 'preview' },
  { id: 'google/gemini-3-flash', dev: 'google', plat: 'google_gemini_api', extraPlats: ['google_vertex'], family: 'Gemini', name: 'Gemini 3 Flash', apiId: 'gemini-3-flash', ver: '3.0', ctx: 1_048_576, maxOut: 65_536, inP: 0.5, cacheP: 0.125, outP: 3.0, rpm: 150, tpm: 2_000_000, spd: 94, code: 89, rsn: 88, wrt: 87, res: 90, vis: true, aud: true },
  { id: 'google/gemma-3-27b', dev: 'google', plat: 'together_ai', extraPlats: ['local_ollama'], family: 'Gemma', name: 'Gemma 3 27B IT', apiId: 'google/gemma-3-27b-it', ver: '3.0', ctx: 128_000, maxOut: 8_192, inP: 0.2, cacheP: 0.1, outP: 0.4, rpm: 90, tpm: 800_000, spd: 88, code: 74, rsn: 72, wrt: 78, res: 74, vis: true },
  { id: 'google/gemini-1.5-pro-retired', dev: 'google', plat: 'google_gemini_api', family: 'Gemini', name: 'Gemini 1.5 Pro (Legacy)', apiId: 'gemini-1.5-pro', ver: '1.5', ctx: 2_000_000, maxOut: 8_192, inP: null, cacheP: null, outP: null, rpm: 30, tpm: 300_000, spd: 70, code: 74, rsn: 74, wrt: 78, res: 84, vis: true, status: 'unavailable', pricingStatus: 'unknown' },

  // DeepSeek (5)
  { id: 'deepseek/deepseek-chat-v3', dev: 'deepseek', plat: 'deepseek_api', extraPlats: ['together_ai', 'fireworks_ai'], family: 'DeepSeek', name: 'DeepSeek-V3', apiId: 'deepseek-chat', ver: 'V3-0324', ctx: 128_000, maxOut: 8_192, inP: 0.27, cacheP: 0.07, outP: 1.1, rpm: 120, tpm: 1_500_000, spd: 89, code: 91, rsn: 86, wrt: 85, res: 86 },
  { id: 'deepseek/deepseek-r1', dev: 'deepseek', plat: 'deepseek_api', extraPlats: ['together_ai', 'aws_bedrock'], family: 'DeepSeek', name: 'DeepSeek-R1', apiId: 'deepseek-reasoner', ver: 'R1-0528', ctx: 128_000, maxOut: 64_000, inP: 0.55, cacheP: 0.14, outP: 2.19, rpm: 80, tpm: 900_000, spd: 64, code: 94, rsn: 96, wrt: 82, res: 92 },
  { id: 'deepseek/deepseek-v3.2-exp', dev: 'deepseek', plat: 'deepseek_api', family: 'DeepSeek', name: 'DeepSeek-V3.2 Exp', apiId: 'deepseek-v3.2-exp', ver: 'V3.2', ctx: 128_000, maxOut: 16_384, inP: 0.28, cacheP: 0.028, outP: 0.42, rpm: 120, tpm: 1_500_000, spd: 90, code: 92, rsn: 89, wrt: 86, res: 88 },
  { id: 'deepseek/deepseek-v4-pro', dev: 'deepseek', plat: 'deepseek_api', family: 'DeepSeek', name: 'DeepSeek-V4 Pro', apiId: 'deepseek-v4-pro', ver: 'V4', ctx: 1_000_000, maxOut: 64_000, inP: 0.45, cacheP: 0.05, outP: 1.8, rpm: 90, tpm: 1_200_000, spd: 83, code: 96, rsn: 95, wrt: 88, res: 93 },
  { id: 'deepseek/deepseek-r1-distill-32b', dev: 'deepseek', plat: 'groq', extraPlats: ['local_ollama'], family: 'DeepSeek', name: 'DeepSeek R1 Distill 32B', apiId: 'deepseek-r1-distill-qwen-32b', ver: '32B', ctx: 128_000, maxOut: 16_384, inP: 0.18, cacheP: 0.09, outP: 0.35, rpm: 150, tpm: 1_500_000, spd: 96, code: 83, rsn: 86, wrt: 74, res: 80 },

  // xAI Grok (5)
  { id: 'xai/grok-3', dev: 'xai', plat: 'xai_api', family: 'Grok', name: 'Grok 3', apiId: 'grok-3', ver: '3.0', ctx: 131_072, maxOut: 32_768, inP: 3.0, cacheP: 0.75, outP: 15.0, rpm: 60, tpm: 600_000, spd: 80, code: 89, rsn: 91, wrt: 86, res: 90 },
  { id: 'xai/grok-3-mini', dev: 'xai', plat: 'xai_api', family: 'Grok', name: 'Grok 3 Mini', apiId: 'grok-3-mini', ver: '3.0-mini', ctx: 131_072, maxOut: 32_768, inP: 0.3, cacheP: 0.075, outP: 0.5, rpm: 120, tpm: 1_200_000, spd: 94, code: 82, rsn: 86, wrt: 78, res: 82 },
  { id: 'xai/grok-4', dev: 'xai', plat: 'xai_api', family: 'Grok', name: 'Grok 4', apiId: 'grok-4-0709', ver: '4.0', ctx: 256_000, maxOut: 64_000, inP: 3.0, cacheP: 0.75, outP: 15.0, rpm: 60, tpm: 600_000, spd: 76, code: 94, rsn: 96, wrt: 89, res: 95, vis: true },
  { id: 'xai/grok-4-fast-reasoning', dev: 'xai', plat: 'xai_api', family: 'Grok', name: 'Grok 4 Fast Reasoning', apiId: 'grok-4-fast-reasoning', ver: '4.1-fast', ctx: 2_000_000, maxOut: 64_000, inP: 0.2, cacheP: 0.05, outP: 0.5, rpm: 140, tpm: 2_000_000, spd: 95, code: 89, rsn: 90, wrt: 85, res: 93, vis: true },
  { id: 'xai/grok-code-fast-1', dev: 'xai', plat: 'xai_api', family: 'Grok', name: 'Grok Code Fast 1', apiId: 'grok-code-fast-1', ver: '1.0', ctx: 256_000, maxOut: 32_768, inP: 0.2, cacheP: 0.02, outP: 1.5, rpm: 140, tpm: 1_500_000, spd: 96, code: 91, rsn: 85, wrt: 76, res: 81 },

  // Mistral AI (6)
  { id: 'mistral/mistral-large-2411', dev: 'mistral', plat: 'mistral_api', extraPlats: ['aws_bedrock', 'azure_foundry'], family: 'Mistral', name: 'Mistral Large 2', apiId: 'mistral-large-2411', ver: '24.11', ctx: 128_000, maxOut: 16_384, inP: 2.0, cacheP: 1.0, outP: 6.0, rpm: 70, tpm: 700_000, spd: 82, code: 87, rsn: 86, wrt: 89, res: 86 },
  { id: 'mistral/mistral-medium-3', dev: 'mistral', plat: 'mistral_api', family: 'Mistral', name: 'Mistral Medium 3', apiId: 'mistral-medium-2505', ver: '3.0', ctx: 128_000, maxOut: 16_384, inP: 0.4, cacheP: 0.2, outP: 2.0, rpm: 100, tpm: 1_000_000, spd: 90, code: 85, rsn: 83, wrt: 86, res: 84, vis: true },
  { id: 'mistral/mistral-small-3.1', dev: 'mistral', plat: 'mistral_api', extraPlats: ['local_ollama'], family: 'Mistral', name: 'Mistral Small 3.1', apiId: 'mistral-small-2503', ver: '3.1', ctx: 128_000, maxOut: 16_384, inP: 0.1, cacheP: 0.05, outP: 0.3, rpm: 150, tpm: 1_500_000, spd: 95, code: 77, rsn: 75, wrt: 80, res: 77, vis: true },
  { id: 'mistral/codestral-2501', dev: 'mistral', plat: 'mistral_api', extraPlats: ['google_vertex'], family: 'Codestral', name: 'Codestral 25.01', apiId: 'codestral-2501', ver: '25.01', ctx: 256_000, maxOut: 32_768, inP: 0.3, cacheP: 0.15, outP: 0.9, rpm: 120, tpm: 1_200_000, spd: 93, code: 91, rsn: 82, wrt: 72, res: 76 },
  { id: 'mistral/devstral-medium', dev: 'mistral', plat: 'mistral_api', family: 'Devstral', name: 'Devstral Medium', apiId: 'devstral-medium-2507', ver: '25.07', ctx: 128_000, maxOut: 32_768, inP: 0.4, cacheP: 0.2, outP: 2.0, rpm: 90, tpm: 900_000, spd: 88, code: 93, rsn: 86, wrt: 75, res: 80 },
  { id: 'mistral/pixtral-large', dev: 'mistral', plat: 'mistral_api', family: 'Pixtral', name: 'Pixtral Large', apiId: 'pixtral-large-2411', ver: '24.11', ctx: 128_000, maxOut: 16_384, inP: 2.0, cacheP: 1.0, outP: 6.0, rpm: 60, tpm: 600_000, spd: 79, code: 80, rsn: 82, wrt: 83, res: 84, vis: true },

  // Alibaba Qwen (6)
  { id: 'qwen/qwen-max', dev: 'alibaba_qwen', plat: 'dashscope_api', family: 'Qwen', name: 'Qwen 2.5/3 Max', apiId: 'qwen-max', ver: '3.0', ctx: 128_000, maxOut: 16_384, inP: 1.6, cacheP: 0.4, outP: 6.4, rpm: 80, tpm: 800_000, spd: 82, code: 90, rsn: 91, wrt: 89, res: 90 },
  { id: 'qwen/qwen-plus', dev: 'alibaba_qwen', plat: 'dashscope_api', family: 'Qwen', name: 'Qwen Plus', apiId: 'qwen-plus', ver: '3.0', ctx: 131_072, maxOut: 16_384, inP: 0.4, cacheP: 0.1, outP: 1.2, rpm: 120, tpm: 1_200_000, spd: 91, code: 84, rsn: 83, wrt: 84, res: 84 },
  { id: 'qwen/qwen3-coder-480b', dev: 'alibaba_qwen', plat: 'dashscope_api', extraPlats: ['together_ai', 'fireworks_ai'], family: 'Qwen', name: 'Qwen3-Coder 480B', apiId: 'qwen3-coder-480b-a35b', ver: '3.0', ctx: 262_144, maxOut: 65_536, inP: 0.9, cacheP: 0.22, outP: 2.5, rpm: 80, tpm: 900_000, spd: 84, code: 95, rsn: 88, wrt: 76, res: 82 },
  { id: 'qwen/qwen3-235b-a22b', dev: 'alibaba_qwen', plat: 'together_ai', extraPlats: ['fireworks_ai', 'groq'], family: 'Qwen', name: 'Qwen3 235B A22B', apiId: 'qwen3-235b-a22b', ver: '3.0', ctx: 131_072, maxOut: 32_768, inP: 0.65, cacheP: 0.2, outP: 2.2, rpm: 90, tpm: 1_000_000, spd: 86, code: 91, rsn: 92, wrt: 87, res: 89 },
  { id: 'qwen/qwen3-32b', dev: 'alibaba_qwen', plat: 'groq', extraPlats: ['local_ollama'], family: 'Qwen', name: 'Qwen3 32B', apiId: 'qwen/qwen3-32b', ver: '3.0', ctx: 131_072, maxOut: 16_384, inP: 0.15, cacheP: 0.05, outP: 0.35, rpm: 160, tpm: 1_800_000, spd: 96, code: 83, rsn: 84, wrt: 80, res: 81 },
  { id: 'qwen/qwq-32b', dev: 'alibaba_qwen', plat: 'together_ai', extraPlats: ['groq', 'local_ollama'], family: 'QwQ', name: 'QwQ 32B Reasoning', apiId: 'qwq-32b', ver: '32B', ctx: 131_072, maxOut: 32_768, inP: 0.18, cacheP: 0.06, outP: 0.4, rpm: 140, tpm: 1_400_000, spd: 90, code: 85, rsn: 90, wrt: 76, res: 83 },

  // Moonshot AI Kimi (4)
  { id: 'kimi/kimi-k2-instruct', dev: 'moonshot_kimi', plat: 'moonshot_api', extraPlats: ['together_ai', 'groq'], family: 'Kimi', name: 'Kimi K2 Instruct', apiId: 'kimi-k2-0905', ver: 'K2', ctx: 256_000, maxOut: 32_768, inP: 0.6, cacheP: 0.15, outP: 2.5, rpm: 90, tpm: 1_000_000, spd: 86, code: 91, rsn: 88, wrt: 89, res: 91 },
  { id: 'kimi/kimi-k2-thinking', dev: 'moonshot_kimi', plat: 'moonshot_api', family: 'Kimi', name: 'Kimi K2 Thinking', apiId: 'kimi-k2-thinking', ver: 'K2-R', ctx: 256_000, maxOut: 64_000, inP: 0.6, cacheP: 0.15, outP: 2.5, rpm: 70, tpm: 800_000, spd: 72, code: 93, rsn: 95, wrt: 88, res: 94 },
  { id: 'kimi/kimi-k3-pro', dev: 'moonshot_kimi', plat: 'moonshot_api', family: 'Kimi', name: 'Kimi K3 Pro', apiId: 'kimi-k3-pro', ver: 'K3', ctx: 1_000_000, maxOut: 64_000, inP: 0.9, cacheP: 0.2, outP: 3.2, rpm: 70, tpm: 800_000, spd: 79, code: 94, rsn: 94, wrt: 91, res: 96, vis: true },
  { id: 'kimi/moonshot-v1-128k', dev: 'moonshot_kimi', plat: 'moonshot_api', family: 'Kimi', name: 'Moonshot v1 128K', apiId: 'moonshot-v1-128k', ver: 'v1', ctx: 128_000, maxOut: 16_384, inP: 0.84, cacheP: 0.42, outP: 1.68, rpm: 60, tpm: 600_000, spd: 80, code: 76, rsn: 74, wrt: 84, res: 86 },

  // Zhipu GLM (4)
  { id: 'glm/glm-4.5', dev: 'zhipu_glm', plat: 'zhipu_api', extraPlats: ['together_ai'], family: 'GLM', name: 'GLM-4.5', apiId: 'glm-4.5', ver: '4.5', ctx: 128_000, maxOut: 16_384, inP: 0.6, cacheP: 0.15, outP: 2.2, rpm: 90, tpm: 900_000, spd: 85, code: 89, rsn: 88, wrt: 86, res: 87 },
  { id: 'glm/glm-4.5-air', dev: 'zhipu_glm', plat: 'zhipu_api', family: 'GLM', name: 'GLM-4.5 Air', apiId: 'glm-4.5-air', ver: '4.5-air', ctx: 128_000, maxOut: 16_384, inP: 0.2, cacheP: 0.05, outP: 1.1, rpm: 140, tpm: 1_400_000, spd: 94, code: 82, rsn: 81, wrt: 82, res: 82 },
  { id: 'glm/glm-4.6', dev: 'zhipu_glm', plat: 'zhipu_api', family: 'GLM', name: 'GLM-4.6', apiId: 'glm-4.6', ver: '4.6', ctx: 200_000, maxOut: 32_768, inP: 0.6, cacheP: 0.15, outP: 2.2, rpm: 90, tpm: 1_000_000, spd: 86, code: 92, rsn: 90, wrt: 88, res: 89 },
  { id: 'glm/glm-5-max', dev: 'zhipu_glm', plat: 'zhipu_api', family: 'GLM', name: 'GLM-5 Max', apiId: 'glm-5-max', ver: '5.0', ctx: 256_000, maxOut: 64_000, inP: 0.9, cacheP: 0.22, outP: 3.0, rpm: 70, tpm: 800_000, spd: 80, code: 93, rsn: 93, wrt: 90, res: 91, vis: true },

  // MiniMax (4)
  { id: 'minimax/minimax-m1', dev: 'minimax', plat: 'minimax_api', family: 'MiniMax', name: 'MiniMax-M1', apiId: 'minimax-m1', ver: 'M1', ctx: 1_000_000, maxOut: 40_000, inP: 0.4, cacheP: 0.1, outP: 2.2, rpm: 80, tpm: 900_000, spd: 84, code: 86, rsn: 88, wrt: 87, res: 90 },
  { id: 'minimax/minimax-m2', dev: 'minimax', plat: 'minimax_api', family: 'MiniMax', name: 'MiniMax-M2', apiId: 'minimax-m2', ver: 'M2', ctx: 204_800, maxOut: 64_000, inP: 0.3, cacheP: 0.075, outP: 1.2, rpm: 100, tpm: 1_200_000, spd: 90, code: 91, rsn: 89, wrt: 86, res: 87 },
  { id: 'minimax/minimax-m4-pro', dev: 'minimax', plat: 'minimax_api', family: 'MiniMax', name: 'MiniMax-M4 Pro', apiId: 'minimax-m4-pro', ver: 'M4', ctx: 400_000, maxOut: 64_000, inP: 0.5, cacheP: 0.125, outP: 1.9, rpm: 90, tpm: 1_000_000, spd: 87, code: 92, rsn: 91, wrt: 89, res: 90, aud: true },
  { id: 'minimax/abab6.5s-chat', dev: 'minimax', plat: 'minimax_api', family: 'MiniMax', name: 'ABAB 6.5s Chat', apiId: 'abab6.5s-chat', ver: '6.5s', ctx: 245_760, maxOut: 8_192, inP: 0.14, cacheP: null, outP: 0.14, rpm: 120, tpm: 1_000_000, spd: 93, code: 71, rsn: 69, wrt: 78, res: 74 },

  // Meta Llama (5)
  { id: 'meta/llama-3.3-70b', dev: 'meta_llama', plat: 'groq', extraPlats: ['together_ai', 'fireworks_ai', 'aws_bedrock'], family: 'Llama', name: 'Llama 3.3 70B Instruct', apiId: 'llama-3.3-70b-instruct', ver: '3.3', ctx: 128_000, maxOut: 16_384, inP: 0.59, cacheP: null, outP: 0.79, rpm: 120, tpm: 1_500_000, spd: 95, code: 83, rsn: 81, wrt: 85, res: 82 },
  { id: 'meta/llama-4-scout-17b', dev: 'meta_llama', plat: 'groq', extraPlats: ['together_ai', 'fireworks_ai'], family: 'Llama', name: 'Llama 4 Scout 17B-16E', apiId: 'llama-4-scout-17b-16e', ver: '4.0', ctx: 10_000_000, maxOut: 32_768, inP: 0.11, cacheP: 0.03, outP: 0.34, rpm: 160, tpm: 2_000_000, spd: 97, code: 82, rsn: 80, wrt: 83, res: 89, vis: true },
  { id: 'meta/llama-4-maverick-17b', dev: 'meta_llama', plat: 'together_ai', extraPlats: ['fireworks_ai', 'aws_bedrock'], family: 'Llama', name: 'Llama 4 Maverick 17B-128E', apiId: 'llama-4-maverick-17b-128e', ver: '4.0', ctx: 1_000_000, maxOut: 32_768, inP: 0.27, cacheP: 0.08, outP: 0.85, rpm: 110, tpm: 1_400_000, spd: 89, code: 88, rsn: 87, wrt: 88, res: 88, vis: true },
  { id: 'meta/llama-3.1-405b', dev: 'meta_llama', plat: 'together_ai', extraPlats: ['aws_bedrock'], family: 'Llama', name: 'Llama 3.1 405B Instruct', apiId: 'llama-3.1-405b-instruct', ver: '3.1', ctx: 128_000, maxOut: 8_192, inP: 3.5, cacheP: null, outP: 3.5, rpm: 40, tpm: 400_000, spd: 66, code: 85, rsn: 84, wrt: 87, res: 85 },
  { id: 'meta/llama-3.2-11b-vision', dev: 'meta_llama', plat: 'local_ollama', extraPlats: ['together_ai'], family: 'Llama', name: 'Llama 3.2 11B Vision', apiId: 'llama-3.2-11b-vision-instruct', ver: '3.2', ctx: 128_000, maxOut: 8_192, inP: 0.08, cacheP: null, outP: 0.08, rpm: 140, tpm: 1_200_000, spd: 95, code: 66, rsn: 65, wrt: 72, res: 70, vis: true },

  // Cohere (4)
  { id: 'cohere/command-a', dev: 'cohere', plat: 'cohere_api', family: 'Command', name: 'Command A', apiId: 'command-a-03-2025', ver: '2025-03', ctx: 256_000, maxOut: 8_192, inP: 2.5, cacheP: null, outP: 10.0, rpm: 60, tpm: 600_000, spd: 82, code: 83, rsn: 84, wrt: 90, res: 93 },
  { id: 'cohere/command-a-vision', dev: 'cohere', plat: 'cohere_api', family: 'Command', name: 'Command A Vision', apiId: 'command-a-vision-07-2025', ver: '2025-07', ctx: 128_000, maxOut: 8_192, inP: 2.5, cacheP: null, outP: 10.0, rpm: 60, tpm: 500_000, spd: 80, code: 79, rsn: 82, wrt: 88, res: 90, vis: true },
  { id: 'cohere/command-r-plus', dev: 'cohere', plat: 'cohere_api', extraPlats: ['aws_bedrock'], family: 'Command', name: 'Command R+', apiId: 'command-r-plus-08-2024', ver: '2024-08', ctx: 128_000, maxOut: 4_096, inP: 2.5, cacheP: null, outP: 10.0, rpm: 60, tpm: 500_000, spd: 80, code: 76, rsn: 78, wrt: 86, res: 89 },
  { id: 'cohere/command-r7b', dev: 'cohere', plat: 'cohere_api', family: 'Command', name: 'Command R 7B', apiId: 'command-r7b-12-2024', ver: '7B', ctx: 128_000, maxOut: 4_096, inP: 0.0375, cacheP: null, outP: 0.15, rpm: 180, tpm: 1_800_000, spd: 97, code: 68, rsn: 68, wrt: 75, res: 79 },

  // Microsoft Phi (3)
  { id: 'microsoft/phi-4', dev: 'microsoft_phi', plat: 'azure_foundry', extraPlats: ['local_ollama'], family: 'Phi', name: 'Phi-4 14B', apiId: 'phi-4', ver: '4.0', ctx: 16_384, maxOut: 4_096, inP: 0.07, cacheP: null, outP: 0.14, rpm: 180, tpm: 1_500_000, spd: 96, code: 78, rsn: 82, wrt: 74, res: 72 },
  { id: 'microsoft/phi-4-reasoning-plus', dev: 'microsoft_phi', plat: 'azure_foundry', family: 'Phi', name: 'Phi-4 Reasoning+', apiId: 'phi-4-reasoning-plus', ver: '4.0-R+', ctx: 32_768, maxOut: 16_384, inP: 0.1, cacheP: null, outP: 0.25, rpm: 140, tpm: 1_200_000, spd: 88, code: 83, rsn: 88, wrt: 74, res: 76 },
  { id: 'microsoft/phi-4-multimodal', dev: 'microsoft_phi', plat: 'azure_foundry', extraPlats: ['local_ollama'], family: 'Phi', name: 'Phi-4 Multimodal', apiId: 'phi-4-multimodal-instruct', ver: '4.0-MM', ctx: 128_000, maxOut: 8_192, inP: 0.08, cacheP: null, outP: 0.2, rpm: 160, tpm: 1_200_000, spd: 95, code: 74, rsn: 75, wrt: 75, res: 74, vis: true, aud: true },

  // Amazon Nova (5)
  { id: 'amazon/nova-pro', dev: 'amazon_nova', plat: 'aws_bedrock', family: 'Nova', name: 'Amazon Nova Pro', apiId: 'amazon.nova-pro-v1:0', ver: '1.0', ctx: 300_000, maxOut: 8_192, inP: 0.8, cacheP: 0.2, outP: 3.2, rpm: 100, tpm: 1_000_000, spd: 88, code: 81, rsn: 81, wrt: 84, res: 85, vis: true },
  { id: 'amazon/nova-lite', dev: 'amazon_nova', plat: 'aws_bedrock', family: 'Nova', name: 'Amazon Nova Lite', apiId: 'amazon.nova-lite-v1:0', ver: '1.0', ctx: 300_000, maxOut: 5_000, inP: 0.06, cacheP: 0.015, outP: 0.24, rpm: 180, tpm: 2_000_000, spd: 96, code: 72, rsn: 70, wrt: 76, res: 77, vis: true },
  { id: 'amazon/nova-micro', dev: 'amazon_nova', plat: 'aws_bedrock', family: 'Nova', name: 'Amazon Nova Micro', apiId: 'amazon.nova-micro-v1:0', ver: '1.0', ctx: 128_000, maxOut: 5_000, inP: 0.035, cacheP: 0.00875, outP: 0.14, rpm: 240, tpm: 3_000_000, spd: 99, code: 66, rsn: 64, wrt: 70, res: 70 },
  { id: 'amazon/nova-premier', dev: 'amazon_nova', plat: 'aws_bedrock', family: 'Nova', name: 'Amazon Nova Premier', apiId: 'amazon.nova-premier-v1:0', ver: '1.0', ctx: 1_000_000, maxOut: 16_384, inP: 2.5, cacheP: 0.625, outP: 12.5, rpm: 50, tpm: 500_000, spd: 75, code: 88, rsn: 90, wrt: 88, res: 91, vis: true },
  { id: 'amazon/nova-2-lite-preview', dev: 'amazon_nova', plat: 'aws_bedrock', family: 'Nova', name: 'Amazon Nova 2 Lite (Preview)', apiId: 'amazon.nova-2-lite', ver: '2.0', ctx: 1_000_000, maxOut: 32_768, inP: null, cacheP: null, outP: null, rpm: 120, tpm: 1_200_000, spd: 92, code: 84, rsn: 84, wrt: 83, res: 85, vis: true, status: 'preview', pricingStatus: 'unknown' },
];

export const EXTENDED_CATALOG_MODELS: Record<string, CoreModelSpec> = Object.fromEntries(
  RAW_SEED_MODELS.map((row) => [row.id, buildCatalogEntry(row)])
);

export interface ModelCatalogFilter {
  search?: string;
  developerId?: string;
  family?: string;
  servingPlatformId?: string;
  onlyAvailable?: boolean;
  requiresVision?: boolean;
  requiresToolCalling?: boolean;
  minContextWindow?: number;
  taskCategory?: TaskCategory;
}

export function scoreModelForTask(
  model: CoreModelSpec,
  taskCategory: TaskCategory
): number {
  const c = model.capabilities ?? {
    speed: 75,
    coding: 75,
    reasoning: 75,
    writing: 75,
    research: 75,
    vision: false,
    audio: false,
    toolCalling: true,
    structuredOutput: true,
  };

  switch (taskCategory) {
    case 'coding':
      return c.coding * 0.6 + c.reasoning * 0.25 + c.speed * 0.15;
    case 'reasoning':
      return c.reasoning * 0.7 + c.coding * 0.15 + c.research * 0.15;
    case 'research':
      return c.research * 0.55 + c.reasoning * 0.25 + Math.min(20, model.contextWindow / 100_000);
    case 'writing':
    case 'marketing':
      return c.writing * 0.65 + c.reasoning * 0.2 + c.speed * 0.15;
    case 'review':
      return c.reasoning * 0.45 + c.coding * 0.3 + c.writing * 0.25;
    case 'vision':
      return (c.vision ? 100 : 0) + c.reasoning * 0.4 + c.research * 0.3;
    case 'fast_utility':
      return c.speed * 0.7 + c.coding * 0.15 + c.reasoning * 0.15;
    default:
      return (c.coding + c.reasoning + c.writing + c.research + c.speed) / 5;
  }
}

export function listCatalogModels(
  models: Record<string, CoreModelSpec>,
  filter: ModelCatalogFilter = {}
): CoreModelSpec[] {
  const q = filter.search?.trim().toLowerCase() ?? '';
  const list = Object.values(models).filter((m) => {
    const dev = m.developerId ?? m.originId;
    if (filter.onlyAvailable && !m.available) return false;
    if (filter.developerId && filter.developerId !== 'all' && dev !== filter.developerId) {
      return false;
    }
    if (filter.family && filter.family !== 'all' && m.family !== filter.family) {
      return false;
    }
    if (
      filter.servingPlatformId &&
      filter.servingPlatformId !== 'all' &&
      m.servingPlatformId !== filter.servingPlatformId &&
      !(m.supportedServingPlatforms ?? []).includes(filter.servingPlatformId)
    ) {
      return false;
    }
    if (filter.requiresVision && !m.capabilities?.vision) return false;
    if (filter.requiresToolCalling && m.capabilities && !m.capabilities.toolCalling) {
      return false;
    }
    if (filter.minContextWindow && m.contextWindow < filter.minContextWindow) {
      return false;
    }
    if (q) {
      const devName = MODEL_DEVELOPERS[dev]?.name.toLowerCase() ?? '';
      const hay = `${m.id} ${m.officialName} ${m.apiIdentifier} ${m.family} ${dev} ${devName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filter.taskCategory) {
    return list.sort(
      (a, b) =>
        scoreModelForTask(b, filter.taskCategory!) -
        scoreModelForTask(a, filter.taskCategory!)
    );
  }
  return list.sort((a, b) => a.officialName.localeCompare(b.officialName));
}

export function compareModels(
  models: Record<string, CoreModelSpec>,
  modelIds: string[]
): CoreModelSpec[] {
  return modelIds
    .map((id) => models[id])
    .filter((m): m is CoreModelSpec => Boolean(m));
}

export function registerCatalogModel(
  models: Record<string, CoreModelSpec>,
  newModel: CoreModelSpec
): Record<string, CoreModelSpec> {
  return {
    ...models,
    [newModel.id]: newModel,
  };
}
