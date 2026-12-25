import { CoreModelSpec, ModelCatalogLifecycleState, ModelLifecycleStatus, PricingStatus, TaskCategory } from './types';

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
  openai: { id: 'openai', name: 'AetherMind Labs', country: 'US', openWeightsFocus: false, summary: 'Helix, Cortex reasoning & Forge coding specialists' },
  anthropic: { id: 'anthropic', name: 'Veridian Research', country: 'US', openWeightsFocus: false, summary: 'Quill model family focused on coding, writing & long-horizon agents' },
  google: { id: 'google', name: 'Solstice AI', country: 'US', openWeightsFocus: false, summary: 'Prism & Pebble families with native multimodal & 1M–2M context' },
  deepseek: { id: 'deepseek', name: 'Kestrel Compute', country: 'CN', openWeightsFocus: true, summary: 'MoE open-weight V-series and Reason R1 efficiency leaders' },
  xai: { id: 'xai', name: 'Valkyrie Systems', country: 'US', openWeightsFocus: false, summary: 'Bolt frontier reasoning and fast agentic families' },
  mistral: { id: 'mistral', name: 'Boreal Labs', country: 'FR', openWeightsFocus: true, summary: 'European enterprise Zephyr, Anvil & Optic vision models' },
  alibaba_qwen: { id: 'alibaba_qwen', name: 'Cinder Cloud', country: 'CN', openWeightsFocus: true, summary: 'Ember 3, Ember-Coder & Spark reasoning architectures' },
  moonshot_kimi: { id: 'moonshot_kimi', name: 'Nocturne AI', country: 'CN', openWeightsFocus: true, summary: 'Lumen L2/L3 ultra-long-context research and coding agents' },
  zhipu_glm: { id: 'zhipu_glm', name: 'JadeMatrix', country: 'CN', openWeightsFocus: true, summary: 'Jade 4.5/5 bilingual enterprise & coding models' },
  minimax: { id: 'minimax', name: 'Polyrhythm AI', country: 'CN', openWeightsFocus: true, summary: 'Chord M1/M2/M4 long-context & multimodal voice/text series' },
  meta_llama: { id: 'meta_llama', name: 'OpenHerd Compute', country: 'US', openWeightsFocus: true, summary: 'Open-weight Cairn 3.3 & Cairn 4 Ranger/Pioneer series' },
  cohere: { id: 'cohere', name: 'Tessera Logic', country: 'CA', openWeightsFocus: true, summary: 'Enterprise RAG, structured grounding & Atlas series' },
  microsoft_phi: { id: 'microsoft_phi', name: 'Quartz Foundry', country: 'US', openWeightsFocus: true, summary: 'Compact high-efficiency Micro reasoning SLMs for edge & routing' },
  amazon_nova: { id: 'amazon_nova', name: 'Stratos Cloud', country: 'US', openWeightsFocus: false, summary: 'Cloud-native multimodal & enterprise Strata series' },
};

export const SERVING_PLATFORMS: Record<string, ServingPlatformSpec> = {
  openai_api: { id: 'openai_api', name: 'AetherMind Direct API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.0 },
  anthropic_api: { id: 'anthropic_api', name: 'Veridian Conduit API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.0 },
  google_gemini_api: { id: 'google_gemini_api', name: 'Solstice Core API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 0.95 },
  deepseek_api: { id: 'deepseek_api', name: 'Kestrel Inference API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.05 },
  xai_api: { id: 'xai_api', name: 'Valkyrie Stream API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.0 },
  mistral_api: { id: 'mistral_api', name: 'Boreal Atelier API', kind: 'first_party_api', supportsPromptCaching: false, latencyFactor: 1.0 },
  dashscope_api: { id: 'dashscope_api', name: 'Cinder Grid API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.05 },
  moonshot_api: { id: 'moonshot_api', name: 'Nocturne Horizon API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.1 },
  zhipu_api: { id: 'zhipu_api', name: 'JadeMatrix Foundry API', kind: 'first_party_api', supportsPromptCaching: true, latencyFactor: 1.05 },
  minimax_api: { id: 'minimax_api', name: 'Polyrhythm Studio API', kind: 'first_party_api', supportsPromptCaching: false, latencyFactor: 1.05 },
  cohere_api: { id: 'cohere_api', name: 'Tessera Enterprise API', kind: 'first_party_api', supportsPromptCaching: false, latencyFactor: 1.0 },
  aws_bedrock: { id: 'aws_bedrock', name: 'Ironclad Cloud', kind: 'cloud_hyperscaler', supportsPromptCaching: true, latencyFactor: 1.05 },
  google_vertex: { id: 'google_vertex', name: 'Solstice Enterprise Cloud', kind: 'cloud_hyperscaler', supportsPromptCaching: true, latencyFactor: 1.0 },
  azure_foundry: { id: 'azure_foundry', name: 'Northstar Cloud Foundry', kind: 'cloud_hyperscaler', supportsPromptCaching: true, latencyFactor: 1.05 },
  groq: { id: 'groq', name: 'VelocityChip Inference', kind: 'inference_specialist', supportsPromptCaching: false, latencyFactor: 0.45 },
  together_ai: { id: 'together_ai', name: 'Collective Compute', kind: 'inference_specialist', supportsPromptCaching: false, latencyFactor: 0.85 },
  fireworks_ai: { id: 'fireworks_ai', name: 'Sparkline Inference', kind: 'inference_specialist', supportsPromptCaching: true, latencyFactor: 0.7 },
  openrouter: { id: 'openrouter', name: 'Switchboard Mesh Gateway', kind: 'aggregator', supportsPromptCaching: true, latencyFactor: 1.08 },
  local_ollama: { id: 'local_ollama', name: 'Local Workstation Runtime', kind: 'local_runtime', supportsPromptCaching: true, latencyFactor: 1.3 },
};

interface SeedRow {
  id: string;
  dev: string;
  plat: string;
  extraPlats?: string[];
  family: string;
  name: string;
  slug: string;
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
    displaySlug: r.slug,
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
    sourceReference: 'Vibe Code Simulator Reference Registry (Simulated Game Economy Model)',
  };
}

const RAW_SEED_MODELS: SeedRow[] = [
  // AetherMind Labs (9)
  { id: 'openai/gpt-4o', dev: 'openai', plat: 'openai_api', extraPlats: ['azure_foundry'], family: 'Helix', name: 'Helix 4 Omni', slug: 'aethermind/helix-4-omni', apiId: 'gpt-4o-2024-11-20', ver: '2024-11-20', ctx: 128_000, maxOut: 16_384, inP: 2.5, cacheP: 1.25, outP: 10.0, rpm: 60, tpm: 500_000, spd: 82, code: 84, rsn: 80, wrt: 86, res: 82, vis: true, aud: true },
  { id: 'openai/gpt-4o-mini', dev: 'openai', plat: 'openai_api', extraPlats: ['azure_foundry'], family: 'Helix', name: 'Helix 4 Compact', slug: 'aethermind/helix-4-compact', apiId: 'gpt-4o-mini', ver: '2024-07-18', ctx: 128_000, maxOut: 16_384, inP: 0.15, cacheP: 0.075, outP: 0.6, rpm: 120, tpm: 1_000_000, spd: 94, code: 72, rsn: 68, wrt: 76, res: 70, vis: true },
  { id: 'openai/gpt-4.1', dev: 'openai', plat: 'openai_api', family: 'Helix', name: 'Helix 4.1', slug: 'aethermind/helix-4.1', apiId: 'gpt-4.1', ver: '2025-04-14', ctx: 1_047_576, maxOut: 32_768, inP: 2.0, cacheP: 0.5, outP: 8.0, rpm: 80, tpm: 800_000, spd: 80, code: 90, rsn: 86, wrt: 88, res: 88, vis: true },
  { id: 'openai/gpt-4.1-mini', dev: 'openai', plat: 'openai_api', family: 'Helix', name: 'Helix 4.1 Lite', slug: 'aethermind/helix-4.1-lite', apiId: 'gpt-4.1-mini', ver: '2025-04-14', ctx: 1_047_576, maxOut: 32_768, inP: 0.4, cacheP: 0.1, outP: 1.6, rpm: 120, tpm: 1_200_000, spd: 92, code: 82, rsn: 78, wrt: 80, res: 80, vis: true },
  { id: 'openai/gpt-4.1-nano', dev: 'openai', plat: 'openai_api', family: 'Helix', name: 'Helix 4.1 Micro', slug: 'aethermind/helix-4.1-micro', apiId: 'gpt-4.1-nano', ver: '2025-04-14', ctx: 1_047_576, maxOut: 32_768, inP: 0.1, cacheP: 0.025, outP: 0.4, rpm: 200, tpm: 2_000_000, spd: 98, code: 66, rsn: 62, wrt: 70, res: 65, vis: true },
  { id: 'openai/gpt-5', dev: 'openai', plat: 'openai_api', family: 'Helix', name: 'Helix 5', slug: 'aethermind/helix-5', apiId: 'gpt-5', ver: '2025-08', ctx: 400_000, maxOut: 65_536, inP: 1.25, cacheP: 0.125, outP: 10.0, rpm: 80, tpm: 1_000_000, spd: 78, code: 95, rsn: 94, wrt: 93, res: 93, vis: true },
  { id: 'openai/gpt-5-mini', dev: 'openai', plat: 'openai_api', family: 'Helix', name: 'Helix 5 Lite', slug: 'aethermind/helix-5-lite', apiId: 'gpt-5-mini', ver: '2025-08', ctx: 400_000, maxOut: 65_536, inP: 0.25, cacheP: 0.025, outP: 2.0, rpm: 140, tpm: 1_500_000, spd: 91, code: 86, rsn: 85, wrt: 84, res: 84, vis: true },
  { id: 'openai/o3', dev: 'openai', plat: 'openai_api', family: 'Cortex', name: 'Cortex R3', slug: 'aethermind/cortex-r3', apiId: 'o3', ver: '2025-04', ctx: 200_000, maxOut: 100_000, inP: 2.0, cacheP: 0.5, outP: 8.0, rpm: 40, tpm: 400_000, spd: 58, code: 93, rsn: 97, wrt: 83, res: 95, vis: true },
  { id: 'openai/codex-mini', dev: 'openai', plat: 'openai_api', family: 'Forge', name: 'Forge Code Mini', slug: 'aethermind/forge-code-mini', apiId: 'codex-mini-latest', ver: '2025-05', ctx: 200_000, maxOut: 64_000, inP: 1.5, cacheP: 0.375, outP: 6.0, rpm: 70, tpm: 600_000, spd: 86, code: 92, rsn: 88, wrt: 74, res: 78 },

  // Veridian Research (7)
  { id: 'anthropic/claude-haiku-3.5', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock', 'google_vertex'], family: 'Quill', name: 'Quill 3.5 Swift', slug: 'veridian/quill-3.5-swift', apiId: 'claude-3-5-haiku-20241022', ver: '3.5', ctx: 200_000, maxOut: 8_192, inP: 0.8, cacheP: 0.08, outP: 4.0, rpm: 100, tpm: 1_000_000, spd: 93, code: 79, rsn: 74, wrt: 82, res: 76, vis: true },
  { id: 'anthropic/claude-sonnet-4', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock', 'google_vertex'], family: 'Quill', name: 'Quill 4 Verse', slug: 'veridian/quill-4-verse', apiId: 'claude-sonnet-4-20250514', ver: '4.0', ctx: 200_000, maxOut: 64_000, inP: 3.0, cacheP: 0.3, outP: 15.0, rpm: 60, tpm: 600_000, spd: 79, code: 93, rsn: 90, wrt: 93, res: 90, vis: true },
  { id: 'anthropic/claude-opus-4', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock'], family: 'Quill', name: 'Quill 4 Crown', slug: 'veridian/quill-4-crown', apiId: 'claude-opus-4-20250514', ver: '4.0', ctx: 200_000, maxOut: 32_000, inP: 15.0, cacheP: 1.5, outP: 75.0, rpm: 25, tpm: 250_000, spd: 55, code: 96, rsn: 95, wrt: 96, res: 94, vis: true },
  { id: 'anthropic/claude-sonnet-4.5', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock', 'google_vertex'], family: 'Quill', name: 'Quill 4.5 Verse', slug: 'veridian/quill-4.5-verse', apiId: 'claude-sonnet-4-5', ver: '4.5', ctx: 1_000_000, maxOut: 64_000, inP: 3.0, cacheP: 0.3, outP: 15.0, rpm: 70, tpm: 700_000, spd: 81, code: 96, rsn: 93, wrt: 95, res: 92, vis: true },
  { id: 'anthropic/claude-haiku-4.5', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock'], family: 'Quill', name: 'Quill 4.5 Swift', slug: 'veridian/quill-4.5-swift', apiId: 'claude-haiku-4-5', ver: '4.5', ctx: 200_000, maxOut: 64_000, inP: 1.0, cacheP: 0.1, outP: 5.0, rpm: 120, tpm: 1_200_000, spd: 95, code: 85, rsn: 82, wrt: 86, res: 82, vis: true },
  { id: 'anthropic/claude-opus-4.5', dev: 'anthropic', plat: 'anthropic_api', extraPlats: ['aws_bedrock'], family: 'Quill', name: 'Quill 4.5 Crown', slug: 'veridian/quill-4.5-crown', apiId: 'claude-opus-4-5', ver: '4.5', ctx: 1_000_000, maxOut: 64_000, inP: 5.0, cacheP: 0.5, outP: 25.0, rpm: 35, tpm: 350_000, spd: 62, code: 97, rsn: 97, wrt: 97, res: 96, vis: true },
  { id: 'anthropic/claude-2.1-legacy', dev: 'anthropic', plat: 'anthropic_api', family: 'Quill', name: 'Quill 2.1 (Retired)', slug: 'veridian/quill-2.1-legacy', apiId: 'claude-2.1', ver: '2.1', ctx: 200_000, maxOut: 4_096, inP: null, cacheP: null, outP: null, rpm: 10, tpm: 100_000, spd: 50, code: 55, rsn: 55, wrt: 70, res: 65, tool: false, status: 'deprecated', pricingStatus: 'unknown' },

  // Solstice AI (7)
  { id: 'google/gemini-2.5-pro', dev: 'google', plat: 'google_gemini_api', extraPlats: ['google_vertex'], family: 'Prism', name: 'Prism 2.5 Pro', slug: 'solstice/prism-2.5-pro', apiId: 'gemini-2.5-pro', ver: '2.5', ctx: 1_048_576, maxOut: 65_536, inP: 1.25, cacheP: 0.31, outP: 10.0, rpm: 60, tpm: 1_000_000, spd: 76, code: 92, rsn: 94, wrt: 89, res: 95, vis: true, aud: true },
  { id: 'google/gemini-2.5-flash', dev: 'google', plat: 'google_gemini_api', extraPlats: ['google_vertex'], family: 'Prism', name: 'Prism 2.5 Pulse', slug: 'solstice/prism-2.5-pulse', apiId: 'gemini-2.5-flash', ver: '2.5', ctx: 1_048_576, maxOut: 65_536, inP: 0.3, cacheP: 0.075, outP: 2.5, rpm: 150, tpm: 2_000_000, spd: 95, code: 84, rsn: 83, wrt: 84, res: 86, vis: true, aud: true },
  { id: 'google/gemini-2.5-flash-lite', dev: 'google', plat: 'google_gemini_api', extraPlats: ['google_vertex'], family: 'Prism', name: 'Prism 2.5 Breeze', slug: 'solstice/prism-2.5-breeze', apiId: 'gemini-2.5-flash-lite', ver: '2.5', ctx: 1_048_576, maxOut: 65_536, inP: 0.1, cacheP: 0.025, outP: 0.4, rpm: 250, tpm: 3_000_000, spd: 99, code: 72, rsn: 69, wrt: 74, res: 75, vis: true },
  { id: 'google/gemini-3-pro', dev: 'google', plat: 'google_gemini_api', extraPlats: ['google_vertex'], family: 'Prism', name: 'Prism 3 Pro', slug: 'solstice/prism-3-pro', apiId: 'gemini-3-pro-preview', ver: '3.0', ctx: 2_000_000, maxOut: 65_536, inP: 2.0, cacheP: 0.5, outP: 12.0, rpm: 60, tpm: 1_000_000, spd: 77, code: 95, rsn: 96, wrt: 92, res: 96, vis: true, aud: true, status: 'preview' },
  { id: 'google/gemini-3-flash', dev: 'google', plat: 'google_gemini_api', extraPlats: ['google_vertex'], family: 'Prism', name: 'Prism 3 Pulse', slug: 'solstice/prism-3-pulse', apiId: 'gemini-3-flash', ver: '3.0', ctx: 1_048_576, maxOut: 65_536, inP: 0.5, cacheP: 0.125, outP: 3.0, rpm: 150, tpm: 2_000_000, spd: 94, code: 89, rsn: 88, wrt: 87, res: 90, vis: true, aud: true },
  { id: 'google/gemma-3-27b', dev: 'google', plat: 'together_ai', extraPlats: ['local_ollama'], family: 'Pebble', name: 'Pebble 3 27B Open', slug: 'solstice/pebble-3-27b', apiId: 'google/gemma-3-27b-it', ver: '3.0', ctx: 128_000, maxOut: 8_192, inP: 0.2, cacheP: 0.1, outP: 0.4, rpm: 90, tpm: 800_000, spd: 88, code: 74, rsn: 72, wrt: 78, res: 74, vis: true },
  { id: 'google/gemini-1.5-pro-retired', dev: 'google', plat: 'google_gemini_api', family: 'Prism', name: 'Prism 1.5 Pro (Legacy)', slug: 'solstice/prism-1.5-legacy', apiId: 'gemini-1.5-pro', ver: '1.5', ctx: 2_000_000, maxOut: 8_192, inP: null, cacheP: null, outP: null, rpm: 30, tpm: 300_000, spd: 70, code: 74, rsn: 74, wrt: 78, res: 84, vis: true, status: 'unavailable', pricingStatus: 'unknown' },

  // Kestrel Compute (5)
  { id: 'deepseek/deepseek-chat-v3', dev: 'deepseek', plat: 'deepseek_api', extraPlats: ['together_ai', 'fireworks_ai'], family: 'Kestrel', name: 'Kestrel V3', slug: 'kestrel/kestrel-v3', apiId: 'deepseek-chat', ver: 'V3-0324', ctx: 128_000, maxOut: 8_192, inP: 0.27, cacheP: 0.07, outP: 1.1, rpm: 120, tpm: 1_500_000, spd: 89, code: 91, rsn: 86, wrt: 85, res: 86 },
  { id: 'deepseek/deepseek-r1', dev: 'deepseek', plat: 'deepseek_api', extraPlats: ['together_ai', 'aws_bedrock'], family: 'Kestrel', name: 'Kestrel Reason R1', slug: 'kestrel/kestrel-r1', apiId: 'deepseek-reasoner', ver: 'R1-0528', ctx: 128_000, maxOut: 64_000, inP: 0.55, cacheP: 0.14, outP: 2.19, rpm: 80, tpm: 900_000, spd: 64, code: 94, rsn: 96, wrt: 82, res: 92 },
  { id: 'deepseek/deepseek-v3.2-exp', dev: 'deepseek', plat: 'deepseek_api', family: 'Kestrel', name: 'Kestrel V3.2 Lab', slug: 'kestrel/kestrel-v3.2-lab', apiId: 'deepseek-v3.2-exp', ver: 'V3.2', ctx: 128_000, maxOut: 16_384, inP: 0.28, cacheP: 0.028, outP: 0.42, rpm: 120, tpm: 1_500_000, spd: 90, code: 92, rsn: 89, wrt: 86, res: 88 },
  { id: 'deepseek/deepseek-v4-pro', dev: 'deepseek', plat: 'deepseek_api', family: 'Kestrel', name: 'Kestrel V4 Pro', slug: 'kestrel/kestrel-v4-pro', apiId: 'deepseek-v4-pro', ver: 'V4', ctx: 1_000_000, maxOut: 64_000, inP: 0.45, cacheP: 0.05, outP: 1.8, rpm: 90, tpm: 1_200_000, spd: 83, code: 96, rsn: 95, wrt: 88, res: 93 },
  { id: 'deepseek/deepseek-r1-distill-32b', dev: 'deepseek', plat: 'groq', extraPlats: ['local_ollama'], family: 'Kestrel', name: 'Kestrel R1 Compact 32B', slug: 'kestrel/kestrel-r1-32b', apiId: 'deepseek-r1-distill-qwen-32b', ver: '32B', ctx: 128_000, maxOut: 16_384, inP: 0.18, cacheP: 0.09, outP: 0.35, rpm: 150, tpm: 1_500_000, spd: 96, code: 83, rsn: 86, wrt: 74, res: 80 },

  // Valkyrie Systems (5)
  { id: 'xai/grok-3', dev: 'xai', plat: 'xai_api', family: 'Bolt', name: 'Bolt 3', slug: 'valkyrie/bolt-3', apiId: 'grok-3', ver: '3.0', ctx: 131_072, maxOut: 32_768, inP: 3.0, cacheP: 0.75, outP: 15.0, rpm: 60, tpm: 600_000, spd: 80, code: 89, rsn: 91, wrt: 86, res: 90 },
  { id: 'xai/grok-3-mini', dev: 'xai', plat: 'xai_api', family: 'Bolt', name: 'Bolt 3 Compact', slug: 'valkyrie/bolt-3-compact', apiId: 'grok-3-mini', ver: '3.0-mini', ctx: 131_072, maxOut: 32_768, inP: 0.3, cacheP: 0.075, outP: 0.5, rpm: 120, tpm: 1_200_000, spd: 94, code: 82, rsn: 86, wrt: 78, res: 82 },
  { id: 'xai/grok-4', dev: 'xai', plat: 'xai_api', family: 'Bolt', name: 'Bolt 4', slug: 'valkyrie/bolt-4', apiId: 'grok-4-0709', ver: '4.0', ctx: 256_000, maxOut: 64_000, inP: 3.0, cacheP: 0.75, outP: 15.0, rpm: 60, tpm: 600_000, spd: 76, code: 94, rsn: 96, wrt: 89, res: 95, vis: true },
  { id: 'xai/grok-4-fast-reasoning', dev: 'xai', plat: 'xai_api', family: 'Bolt', name: 'Bolt 4 Rapid Logic', slug: 'valkyrie/bolt-4-rapid', apiId: 'grok-4-fast-reasoning', ver: '4.1-fast', ctx: 2_000_000, maxOut: 64_000, inP: 0.2, cacheP: 0.05, outP: 0.5, rpm: 140, tpm: 2_000_000, spd: 95, code: 89, rsn: 90, wrt: 85, res: 93, vis: true },
  { id: 'xai/grok-code-fast-1', dev: 'xai', plat: 'xai_api', family: 'Bolt', name: 'Bolt Code Sprint 1', slug: 'valkyrie/bolt-code-1', apiId: 'grok-code-fast-1', ver: '1.0', ctx: 256_000, maxOut: 32_768, inP: 0.2, cacheP: 0.02, outP: 1.5, rpm: 140, tpm: 1_500_000, spd: 96, code: 91, rsn: 85, wrt: 76, res: 81 },

  // Boreal Labs (6)
  { id: 'mistral/mistral-large-2411', dev: 'mistral', plat: 'mistral_api', extraPlats: ['aws_bedrock', 'azure_foundry'], family: 'Zephyr', name: 'Zephyr Large 2', slug: 'boreal/zephyr-large-2', apiId: 'mistral-large-2411', ver: '24.11', ctx: 128_000, maxOut: 16_384, inP: 2.0, cacheP: 1.0, outP: 6.0, rpm: 70, tpm: 700_000, spd: 82, code: 87, rsn: 86, wrt: 89, res: 86 },
  { id: 'mistral/mistral-medium-3', dev: 'mistral', plat: 'mistral_api', family: 'Zephyr', name: 'Zephyr Medium 3', slug: 'boreal/zephyr-medium-3', apiId: 'mistral-medium-2505', ver: '3.0', ctx: 128_000, maxOut: 16_384, inP: 0.4, cacheP: 0.2, outP: 2.0, rpm: 100, tpm: 1_000_000, spd: 90, code: 85, rsn: 83, wrt: 86, res: 84, vis: true },
  { id: 'mistral/mistral-small-3.1', dev: 'mistral', plat: 'mistral_api', extraPlats: ['local_ollama'], family: 'Zephyr', name: 'Zephyr Small 3.1', slug: 'boreal/zephyr-small-3.1', apiId: 'mistral-small-2503', ver: '3.1', ctx: 128_000, maxOut: 16_384, inP: 0.1, cacheP: 0.05, outP: 0.3, rpm: 150, tpm: 1_500_000, spd: 95, code: 77, rsn: 75, wrt: 80, res: 77, vis: true },
  { id: 'mistral/codestral-2501', dev: 'mistral', plat: 'mistral_api', extraPlats: ['google_vertex'], family: 'Anvil', name: 'Anvil Code 25.01', slug: 'boreal/anvil-code-25', apiId: 'codestral-2501', ver: '25.01', ctx: 256_000, maxOut: 32_768, inP: 0.3, cacheP: 0.15, outP: 0.9, rpm: 120, tpm: 1_200_000, spd: 93, code: 91, rsn: 82, wrt: 72, res: 76 },
  { id: 'mistral/devstral-medium', dev: 'mistral', plat: 'mistral_api', family: 'Anvil', name: 'Anvil Dev Medium', slug: 'boreal/anvil-dev-medium', apiId: 'devstral-medium-2507', ver: '25.07', ctx: 128_000, maxOut: 32_768, inP: 0.4, cacheP: 0.2, outP: 2.0, rpm: 90, tpm: 900_000, spd: 88, code: 93, rsn: 86, wrt: 75, res: 80 },
  { id: 'mistral/pixtral-large', dev: 'mistral', plat: 'mistral_api', family: 'Optic', name: 'Optic Vision Large', slug: 'boreal/optic-vision-large', apiId: 'pixtral-large-2411', ver: '24.11', ctx: 128_000, maxOut: 16_384, inP: 2.0, cacheP: 1.0, outP: 6.0, rpm: 60, tpm: 600_000, spd: 79, code: 80, rsn: 82, wrt: 83, res: 84, vis: true },

  // Cinder Cloud (6)
  { id: 'qwen/qwen-max', dev: 'alibaba_qwen', plat: 'dashscope_api', family: 'Ember', name: 'Ember 3 Max', slug: 'cinder/ember-3-max', apiId: 'qwen-max', ver: '3.0', ctx: 128_000, maxOut: 16_384, inP: 1.6, cacheP: 0.4, outP: 6.4, rpm: 80, tpm: 800_000, spd: 82, code: 90, rsn: 91, wrt: 89, res: 90 },
  { id: 'qwen/qwen-plus', dev: 'alibaba_qwen', plat: 'dashscope_api', family: 'Ember', name: 'Ember 3 Plus', slug: 'cinder/ember-3-plus', apiId: 'qwen-plus', ver: '3.0', ctx: 131_072, maxOut: 16_384, inP: 0.4, cacheP: 0.1, outP: 1.2, rpm: 120, tpm: 1_200_000, spd: 91, code: 84, rsn: 83, wrt: 84, res: 84 },
  { id: 'qwen/qwen3-coder-480b', dev: 'alibaba_qwen', plat: 'dashscope_api', extraPlats: ['together_ai', 'fireworks_ai'], family: 'Ember', name: 'Ember 3 Coder 480B', slug: 'cinder/ember-3-coder-480b', apiId: 'qwen3-coder-480b-a35b', ver: '3.0', ctx: 262_144, maxOut: 65_536, inP: 0.9, cacheP: 0.22, outP: 2.5, rpm: 80, tpm: 900_000, spd: 84, code: 95, rsn: 88, wrt: 76, res: 82 },
  { id: 'qwen/qwen3-235b-a22b', dev: 'alibaba_qwen', plat: 'together_ai', extraPlats: ['fireworks_ai', 'groq'], family: 'Ember', name: 'Ember 3 235B MoE', slug: 'cinder/ember-3-235b', apiId: 'qwen3-235b-a22b', ver: '3.0', ctx: 131_072, maxOut: 32_768, inP: 0.65, cacheP: 0.2, outP: 2.2, rpm: 90, tpm: 1_000_000, spd: 86, code: 91, rsn: 92, wrt: 87, res: 89 },
  { id: 'qwen/qwen3-32b', dev: 'alibaba_qwen', plat: 'groq', extraPlats: ['local_ollama'], family: 'Ember', name: 'Ember 3 32B', slug: 'cinder/ember-3-32b', apiId: 'qwen/qwen3-32b', ver: '3.0', ctx: 131_072, maxOut: 16_384, inP: 0.15, cacheP: 0.05, outP: 0.35, rpm: 160, tpm: 1_800_000, spd: 96, code: 83, rsn: 84, wrt: 80, res: 81 },
  { id: 'qwen/qwq-32b', dev: 'alibaba_qwen', plat: 'together_ai', extraPlats: ['groq', 'local_ollama'], family: 'Spark', name: 'Spark 32B Logic', slug: 'cinder/spark-32b-logic', apiId: 'qwq-32b', ver: '32B', ctx: 131_072, maxOut: 32_768, inP: 0.18, cacheP: 0.06, outP: 0.4, rpm: 140, tpm: 1_400_000, spd: 90, code: 85, rsn: 90, wrt: 76, res: 83 },

  // Nocturne AI (4)
  { id: 'kimi/kimi-k2-instruct', dev: 'moonshot_kimi', plat: 'moonshot_api', extraPlats: ['together_ai', 'groq'], family: 'Lumen', name: 'Lumen L2 Instruct', slug: 'nocturne/lumen-l2', apiId: 'kimi-k2-0905', ver: 'K2', ctx: 256_000, maxOut: 32_768, inP: 0.6, cacheP: 0.15, outP: 2.5, rpm: 90, tpm: 1_000_000, spd: 86, code: 91, rsn: 88, wrt: 89, res: 91 },
  { id: 'kimi/kimi-k2-thinking', dev: 'moonshot_kimi', plat: 'moonshot_api', family: 'Lumen', name: 'Lumen L2 DeepThink', slug: 'nocturne/lumen-l2-think', apiId: 'kimi-k2-thinking', ver: 'K2-R', ctx: 256_000, maxOut: 64_000, inP: 0.6, cacheP: 0.15, outP: 2.5, rpm: 70, tpm: 800_000, spd: 72, code: 93, rsn: 95, wrt: 88, res: 94 },
  { id: 'kimi/kimi-k3-pro', dev: 'moonshot_kimi', plat: 'moonshot_api', family: 'Lumen', name: 'Lumen L3 Pro', slug: 'nocturne/lumen-l3-pro', apiId: 'kimi-k3-pro', ver: 'K3', ctx: 1_000_000, maxOut: 64_000, inP: 0.9, cacheP: 0.2, outP: 3.2, rpm: 70, tpm: 800_000, spd: 79, code: 94, rsn: 94, wrt: 91, res: 96, vis: true },
  { id: 'kimi/moonshot-v1-128k', dev: 'moonshot_kimi', plat: 'moonshot_api', family: 'Lumen', name: 'Nocturne v1 128K', slug: 'nocturne/nocturne-v1-128k', apiId: 'moonshot-v1-128k', ver: 'v1', ctx: 128_000, maxOut: 16_384, inP: 0.84, cacheP: 0.42, outP: 1.68, rpm: 60, tpm: 600_000, spd: 80, code: 76, rsn: 74, wrt: 84, res: 86 },

  // JadeMatrix (4)
  { id: 'glm/glm-4.5', dev: 'zhipu_glm', plat: 'zhipu_api', extraPlats: ['together_ai'], family: 'Jade', name: 'Jade 4.5', slug: 'jadematrix/jade-4.5', apiId: 'glm-4.5', ver: '4.5', ctx: 128_000, maxOut: 16_384, inP: 0.6, cacheP: 0.15, outP: 2.2, rpm: 90, tpm: 900_000, spd: 85, code: 89, rsn: 88, wrt: 86, res: 87 },
  { id: 'glm/glm-4.5-air', dev: 'zhipu_glm', plat: 'zhipu_api', family: 'Jade', name: 'Jade 4.5 Air', slug: 'jadematrix/jade-4.5-air', apiId: 'glm-4.5-air', ver: '4.5-air', ctx: 128_000, maxOut: 16_384, inP: 0.2, cacheP: 0.05, outP: 1.1, rpm: 140, tpm: 1_400_000, spd: 94, code: 82, rsn: 81, wrt: 82, res: 82 },
  { id: 'glm/glm-4.6', dev: 'zhipu_glm', plat: 'zhipu_api', family: 'Jade', name: 'Jade 4.6', slug: 'jadematrix/jade-4.6', apiId: 'glm-4.6', ver: '4.6', ctx: 200_000, maxOut: 32_768, inP: 0.6, cacheP: 0.15, outP: 2.2, rpm: 90, tpm: 1_000_000, spd: 86, code: 92, rsn: 90, wrt: 88, res: 89 },
  { id: 'glm/glm-5-max', dev: 'zhipu_glm', plat: 'zhipu_api', family: 'Jade', name: 'Jade 5 Max', slug: 'jadematrix/jade-5-max', apiId: 'glm-5-max', ver: '5.0', ctx: 256_000, maxOut: 64_000, inP: 0.9, cacheP: 0.22, outP: 3.0, rpm: 70, tpm: 800_000, spd: 80, code: 93, rsn: 93, wrt: 90, res: 91, vis: true },

  // Polyrhythm AI (4)
  { id: 'minimax/minimax-m1', dev: 'minimax', plat: 'minimax_api', family: 'Chord', name: 'Chord M1', slug: 'polyrhythm/chord-m1', apiId: 'minimax-m1', ver: 'M1', ctx: 1_000_000, maxOut: 40_000, inP: 0.4, cacheP: 0.1, outP: 2.2, rpm: 80, tpm: 900_000, spd: 84, code: 86, rsn: 88, wrt: 87, res: 90 },
  { id: 'minimax/minimax-m2', dev: 'minimax', plat: 'minimax_api', family: 'Chord', name: 'Chord M2', slug: 'polyrhythm/chord-m2', apiId: 'minimax-m2', ver: 'M2', ctx: 204_800, maxOut: 64_000, inP: 0.3, cacheP: 0.075, outP: 1.2, rpm: 100, tpm: 1_200_000, spd: 90, code: 91, rsn: 89, wrt: 86, res: 87 },
  { id: 'minimax/minimax-m4-pro', dev: 'minimax', plat: 'minimax_api', family: 'Chord', name: 'Chord M4 Pro', slug: 'polyrhythm/chord-m4-pro', apiId: 'minimax-m4-pro', ver: 'M4', ctx: 400_000, maxOut: 64_000, inP: 0.5, cacheP: 0.125, outP: 1.9, rpm: 90, tpm: 1_000_000, spd: 87, code: 92, rsn: 91, wrt: 89, res: 90, aud: true },
  { id: 'minimax/abab6.5s-chat', dev: 'minimax', plat: 'minimax_api', family: 'Chord', name: 'Pulse 6.5s Chat', slug: 'polyrhythm/pulse-6.5s', apiId: 'abab6.5s-chat', ver: '6.5s', ctx: 245_760, maxOut: 8_192, inP: 0.14, cacheP: null, outP: 0.14, rpm: 120, tpm: 1_000_000, spd: 93, code: 71, rsn: 69, wrt: 78, res: 74 },

  // OpenHerd Compute (5)
  { id: 'meta/llama-3.3-70b', dev: 'meta_llama', plat: 'groq', extraPlats: ['together_ai', 'fireworks_ai', 'aws_bedrock'], family: 'Cairn', name: 'Cairn 3.3 70B Instruct', slug: 'openherd/cairn-3.3-70b', apiId: 'llama-3.3-70b-instruct', ver: '3.3', ctx: 128_000, maxOut: 16_384, inP: 0.59, cacheP: null, outP: 0.79, rpm: 120, tpm: 1_500_000, spd: 95, code: 83, rsn: 81, wrt: 85, res: 82 },
  { id: 'meta/llama-4-scout-17b', dev: 'meta_llama', plat: 'groq', extraPlats: ['together_ai', 'fireworks_ai'], family: 'Cairn', name: 'Cairn 4 Ranger 17B', slug: 'openherd/cairn-4-ranger', apiId: 'llama-4-scout-17b-16e', ver: '4.0', ctx: 10_000_000, maxOut: 32_768, inP: 0.11, cacheP: 0.03, outP: 0.34, rpm: 160, tpm: 2_000_000, spd: 97, code: 82, rsn: 80, wrt: 83, res: 89, vis: true },
  { id: 'meta/llama-4-maverick-17b', dev: 'meta_llama', plat: 'together_ai', extraPlats: ['fireworks_ai', 'aws_bedrock'], family: 'Cairn', name: 'Cairn 4 Pioneer 17B', slug: 'openherd/cairn-4-pioneer', apiId: 'llama-4-maverick-17b-128e', ver: '4.0', ctx: 1_000_000, maxOut: 32_768, inP: 0.27, cacheP: 0.08, outP: 0.85, rpm: 110, tpm: 1_400_000, spd: 89, code: 88, rsn: 87, wrt: 88, res: 88, vis: true },
  { id: 'meta/llama-3.1-405b', dev: 'meta_llama', plat: 'together_ai', extraPlats: ['aws_bedrock'], family: 'Cairn', name: 'Cairn 3.1 405B Instruct', slug: 'openherd/cairn-3.1-405b', apiId: 'llama-3.1-405b-instruct', ver: '3.1', ctx: 128_000, maxOut: 8_192, inP: 3.5, cacheP: null, outP: 3.5, rpm: 40, tpm: 400_000, spd: 66, code: 85, rsn: 84, wrt: 87, res: 85 },
  { id: 'meta/llama-3.2-11b-vision', dev: 'meta_llama', plat: 'local_ollama', extraPlats: ['together_ai'], family: 'Cairn', name: 'Cairn 3.2 11B Vision', slug: 'openherd/cairn-3.2-vision', apiId: 'llama-3.2-11b-vision-instruct', ver: '3.2', ctx: 128_000, maxOut: 8_192, inP: 0.08, cacheP: null, outP: 0.08, rpm: 140, tpm: 1_200_000, spd: 95, code: 66, rsn: 65, wrt: 72, res: 70, vis: true },

  // Tessera Logic (4)
  { id: 'cohere/command-a', dev: 'cohere', plat: 'cohere_api', family: 'Atlas', name: 'Atlas A', slug: 'tessera/atlas-a', apiId: 'command-a-03-2025', ver: '2025-03', ctx: 256_000, maxOut: 8_192, inP: 2.5, cacheP: null, outP: 10.0, rpm: 60, tpm: 600_000, spd: 82, code: 83, rsn: 84, wrt: 90, res: 93 },
  { id: 'cohere/command-a-vision', dev: 'cohere', plat: 'cohere_api', family: 'Atlas', name: 'Atlas A Vision', slug: 'tessera/atlas-a-vision', apiId: 'command-a-vision-07-2025', ver: '2025-07', ctx: 128_000, maxOut: 8_192, inP: 2.5, cacheP: null, outP: 10.0, rpm: 60, tpm: 500_000, spd: 80, code: 79, rsn: 82, wrt: 88, res: 90, vis: true },
  { id: 'cohere/command-r-plus', dev: 'cohere', plat: 'cohere_api', extraPlats: ['aws_bedrock'], family: 'Atlas', name: 'Atlas R+', slug: 'tessera/atlas-r-plus', apiId: 'command-r-plus-08-2024', ver: '2024-08', ctx: 128_000, maxOut: 4_096, inP: 2.5, cacheP: null, outP: 10.0, rpm: 60, tpm: 500_000, spd: 80, code: 76, rsn: 78, wrt: 86, res: 89 },
  { id: 'cohere/command-r7b', dev: 'cohere', plat: 'cohere_api', family: 'Atlas', name: 'Atlas R 7B', slug: 'tessera/atlas-r-7b', apiId: 'command-r7b-12-2024', ver: '7B', ctx: 128_000, maxOut: 4_096, inP: 0.0375, cacheP: null, outP: 0.15, rpm: 180, tpm: 1_800_000, spd: 97, code: 68, rsn: 68, wrt: 75, res: 79 },

  // Quartz Foundry (3)
  { id: 'microsoft/phi-4', dev: 'microsoft_phi', plat: 'azure_foundry', extraPlats: ['local_ollama'], family: 'Micro', name: 'Micro 4 14B', slug: 'quartz/micro-4-14b', apiId: 'phi-4', ver: '4.0', ctx: 16_384, maxOut: 4_096, inP: 0.07, cacheP: null, outP: 0.14, rpm: 180, tpm: 1_500_000, spd: 96, code: 78, rsn: 82, wrt: 74, res: 72 },
  { id: 'microsoft/phi-4-reasoning-plus', dev: 'microsoft_phi', plat: 'azure_foundry', family: 'Micro', name: 'Micro 4 Logic+', slug: 'quartz/micro-4-logic-plus', apiId: 'phi-4-reasoning-plus', ver: '4.0-R+', ctx: 32_768, maxOut: 16_384, inP: 0.1, cacheP: null, outP: 0.25, rpm: 140, tpm: 1_200_000, spd: 88, code: 83, rsn: 88, wrt: 74, res: 76 },
  { id: 'microsoft/phi-4-multimodal', dev: 'microsoft_phi', plat: 'azure_foundry', extraPlats: ['local_ollama'], family: 'Micro', name: 'Micro 4 Multimodal', slug: 'quartz/micro-4-mm', apiId: 'phi-4-multimodal-instruct', ver: '4.0-MM', ctx: 128_000, maxOut: 8_192, inP: 0.08, cacheP: null, outP: 0.2, rpm: 160, tpm: 1_200_000, spd: 95, code: 74, rsn: 75, wrt: 75, res: 74, vis: true, aud: true },

  // Stratos Cloud (5)
  { id: 'amazon/nova-pro', dev: 'amazon_nova', plat: 'aws_bedrock', family: 'Strata', name: 'Strata Pro', slug: 'stratos/strata-pro', apiId: 'amazon.nova-pro-v1:0', ver: '1.0', ctx: 300_000, maxOut: 8_192, inP: 0.8, cacheP: 0.2, outP: 3.2, rpm: 100, tpm: 1_000_000, spd: 88, code: 81, rsn: 81, wrt: 84, res: 85, vis: true },
  { id: 'amazon/nova-lite', dev: 'amazon_nova', plat: 'aws_bedrock', family: 'Strata', name: 'Strata Lite', slug: 'stratos/strata-lite', apiId: 'amazon.nova-lite-v1:0', ver: '1.0', ctx: 300_000, maxOut: 5_000, inP: 0.06, cacheP: 0.015, outP: 0.24, rpm: 180, tpm: 2_000_000, spd: 96, code: 72, rsn: 70, wrt: 76, res: 77, vis: true },
  { id: 'amazon/nova-micro', dev: 'amazon_nova', plat: 'aws_bedrock', family: 'Strata', name: 'Strata Micro', slug: 'stratos/strata-micro', apiId: 'amazon.nova-micro-v1:0', ver: '1.0', ctx: 128_000, maxOut: 5_000, inP: 0.035, cacheP: 0.00875, outP: 0.14, rpm: 240, tpm: 3_000_000, spd: 99, code: 66, rsn: 64, wrt: 70, res: 70 },
  { id: 'amazon/nova-premier', dev: 'amazon_nova', plat: 'aws_bedrock', family: 'Strata', name: 'Strata Premier', slug: 'stratos/strata-premier', apiId: 'amazon.nova-premier-v1:0', ver: '1.0', ctx: 1_000_000, maxOut: 16_384, inP: 2.5, cacheP: 0.625, outP: 12.5, rpm: 50, tpm: 500_000, spd: 75, code: 88, rsn: 90, wrt: 88, res: 91, vis: true },
  { id: 'amazon/nova-2-lite-preview', dev: 'amazon_nova', plat: 'aws_bedrock', family: 'Strata', name: 'Strata 2 Lite (Preview)', slug: 'stratos/strata-2-lite', apiId: 'amazon.nova-2-lite', ver: '2.0', ctx: 1_000_000, maxOut: 32_768, inP: null, cacheP: null, outP: null, rpm: 120, tpm: 1_200_000, spd: 92, code: 84, rsn: 84, wrt: 83, res: 85, vis: true, status: 'preview', pricingStatus: 'unknown' },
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
  /** Defaults to `'available'` (shows `active` + `deprecated`, hides `archived`). */
  lifecycleFilter?: 'available' | 'active' | 'deprecated' | 'archived' | 'all';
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

export function safeCompareStrings(a: unknown, b: unknown): number {
  return String(a ?? '').localeCompare(String(b ?? ''));
}

const DEVELOPER_DEFAULT_PLATFORM: Record<string, string> = {
  openai: 'openai_api',
  anthropic: 'anthropic_api',
  google: 'google_gemini_api',
  deepseek: 'deepseek_api',
  xai: 'xai_api',
  mistral: 'mistral_api',
  alibaba_qwen: 'dashscope_api',
  moonshot_kimi: 'moonshot_api',
  zhipu_glm: 'zhipu_api',
  minimax: 'minimax_api',
  cohere: 'cohere_api',
  meta_llama: 'openrouter',
  microsoft_phi: 'azure_foundry',
  amazon_nova: 'aws_bedrock',
};

function toFiniteNumber(val: unknown, fallback: number, min?: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return typeof min === 'number' ? Math.max(min, n) : n;
}

/**
 * Safely normalizes any persisted or newly generated model record into a valid `CoreModelSpec`.
 * Repairs legacy/corrupted records (such as malformed news-injected models missing `officialName`,
 * `servingPlatformId`, `pricing`, or `capabilities`) without throwing or wiping player accounts.
 */
export function normalizeCoreModelSpec(
  raw: unknown,
  fallbackId?: string
): CoreModelSpec | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const id = String(rec.id ?? fallbackId ?? '').trim();
  if (!id) return null;

  const devId = String(rec.developerId ?? rec.originId ?? rec.providerId ?? 'openai').trim() || 'openai';
  const defaultPlat = DEVELOPER_DEFAULT_PLATFORM[devId] ?? 'openrouter';
  const servingPlatformId =
    typeof rec.servingPlatformId === 'string' && rec.servingPlatformId.trim().length > 0
      ? rec.servingPlatformId.trim()
      : defaultPlat;

  const supportedServingPlatforms = Array.isArray(rec.supportedServingPlatforms) && rec.supportedServingPlatforms.length > 0
    ? Array.from(new Set(rec.supportedServingPlatforms.map((p) => String(p ?? '').trim()).filter(Boolean)))
    : Array.from(new Set([servingPlatformId, 'openrouter']));
  if (!supportedServingPlatforms.includes(servingPlatformId)) {
    supportedServingPlatforms.unshift(servingPlatformId);
  }

  const officialName =
    String(rec.officialName ?? rec.displayName ?? rec.name ?? rec.displaySlug ?? id).trim() || id;
  const family =
    String(rec.family ?? officialName.split(/\s+/)[0] ?? 'Model').trim() || 'Model';
  const slugBase = officialName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || id.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const displaySlug =
    typeof rec.displaySlug === 'string' && rec.displaySlug.trim().length > 0
      ? rec.displaySlug.trim()
      : `${devId}/${slugBase}`;
  const apiIdentifier =
    typeof rec.apiIdentifier === 'string' && rec.apiIdentifier.trim().length > 0
      ? rec.apiIdentifier.trim()
      : slugBase;
  const version =
    typeof rec.version === 'string' && rec.version.trim().length > 0
      ? rec.version.trim()
      : '1.0';

  const rawStatus = String(rec.lifecycleStatus ?? 'active');
  const lifecycleStatus: ModelLifecycleStatus =
    rawStatus === 'active' || rawStatus === 'preview' || rawStatus === 'deprecated' || rawStatus === 'unavailable'
      ? rawStatus
      : 'active';

  const rawCaps = (rec.capabilities && typeof rec.capabilities === 'object'
    ? (rec.capabilities as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const capabilities: CoreModelSpec['capabilities'] = {
    speed: toFiniteNumber(rawCaps.speed ?? rec.speed, 75, 1),
    coding: toFiniteNumber(rawCaps.coding ?? rec.codingCapability ?? rec.codingScore, 75, 1),
    reasoning: toFiniteNumber(rawCaps.reasoning ?? rec.reasoningCapability ?? rec.reasoningScore, 75, 1),
    writing: toFiniteNumber(rawCaps.writing ?? rec.designCapability ?? rec.designScore, 72, 1),
    research: toFiniteNumber(rawCaps.research ?? rec.reasoningCapability ?? rec.reasoningScore, 72, 1),
    vision: Boolean(rawCaps.vision ?? false),
    audio: Boolean(rawCaps.audio ?? false),
    toolCalling: rawCaps.toolCalling === undefined ? true : Boolean(rawCaps.toolCalling),
    structuredOutput: rawCaps.structuredOutput === undefined ? true : Boolean(rawCaps.structuredOutput),
  };

  const rawPricing = (rec.pricing && typeof rec.pricing === 'object'
    ? (rec.pricing as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const rawIn = rawPricing.standardInputPerMillion ?? rec.inputPricePer1M;
  const rawCache = rawPricing.cachedInputPerMillion ?? rec.cachedInputPricePer1M;
  const rawOut = rawPricing.outputPerMillion ?? rec.outputPricePer1M;
  const stdIn = typeof rawIn === 'number' && Number.isFinite(rawIn) ? rawIn : null;
  const cacheIn =
    typeof rawCache === 'number' && Number.isFinite(rawCache)
      ? rawCache
      : stdIn !== null
      ? Math.round(stdIn * 0.25 * 1000) / 1000
      : null;
  const outP = typeof rawOut === 'number' && Number.isFinite(rawOut) ? rawOut : null;
  const rawPricingStatus = String(rawPricing.pricingStatus ?? '');
  const pricingStatus: PricingStatus =
    rawPricingStatus === 'verified' || rawPricingStatus === 'simulated_reference' || rawPricingStatus === 'unknown'
      ? rawPricingStatus
      : stdIn === null || outP === null
      ? 'unknown'
      : 'simulated_reference';

  const pricing: CoreModelSpec['pricing'] = {
    pricingVersion:
      typeof rawPricing.pricingVersion === 'string' && rawPricing.pricingVersion.trim().length > 0
        ? rawPricing.pricingVersion.trim()
        : 'game-ref-2026-12',
    pricingStatus,
    currency: 'USD',
    standardInputPerMillion: stdIn,
    cachedInputPerMillion: cacheIn,
    cacheWritePerMillion:
      typeof rawPricing.cacheWritePerMillion === 'number' && Number.isFinite(rawPricing.cacheWritePerMillion)
        ? rawPricing.cacheWritePerMillion
        : stdIn !== null
        ? Math.round(stdIn * 1.25 * 1000) / 1000
        : null,
    outputPerMillion: outP,
    reasoningPerMillion:
      typeof rawPricing.reasoningPerMillion === 'number' && Number.isFinite(rawPricing.reasoningPerMillion)
        ? rawPricing.reasoningPerMillion
        : 0,
    perToolCallCharge: toFiniteNumber(rawPricing.perToolCallCharge, 0, 0),
    cachedIsSubsetOfInput:
      rawPricing.cachedIsSubsetOfInput === undefined ? true : Boolean(rawPricing.cachedIsSubsetOfInput),
    billReasoningSeparately: Boolean(rawPricing.billReasoningSeparately ?? false),
  };

  const rawCatalogLifecycle = String(rec.catalogLifecycle ?? '');
  const catalogLifecycle: ModelCatalogLifecycleState =
    rawCatalogLifecycle === 'active' ||
    rawCatalogLifecycle === 'deprecated' ||
    rawCatalogLifecycle === 'archived'
      ? rawCatalogLifecycle
      : lifecycleStatus === 'deprecated'
      ? 'deprecated'
      : 'active';

  return {
    id,
    originId: String(rec.originId ?? devId).trim() || devId,
    developerId: devId,
    servingPlatformId,
    supportedServingPlatforms,
    supportedEndpoints:
      Array.isArray(rec.supportedEndpoints) && rec.supportedEndpoints.length > 0
        ? rec.supportedEndpoints.map((e) => String(e)).filter(Boolean) as CoreModelSpec['supportedEndpoints']
        : ['chat', 'tools'],
    family,
    officialName,
    displaySlug,
    apiIdentifier,
    version,
    lifecycleStatus,
    catalogLifecycle,
    recommendedSuccessorId:
      typeof rec.recommendedSuccessorId === 'string' && rec.recommendedSuccessorId.trim().length > 0
        ? rec.recommendedSuccessorId.trim()
        : null,
    releaseDay:
      typeof rec.releaseDay === 'number' && Number.isFinite(rec.releaseDay)
        ? rec.releaseDay
        : null,
    archivedAtDay:
      typeof rec.archivedAtDay === 'number' && Number.isFinite(rec.archivedAtDay)
        ? rec.archivedAtDay
        : null,
    restoredAtDay:
      typeof rec.restoredAtDay === 'number' && Number.isFinite(rec.restoredAtDay)
        ? rec.restoredAtDay
        : null,
    archivalReasonEn:
      typeof rec.archivalReasonEn === 'string' ? rec.archivalReasonEn : undefined,
    archivalReasonVi:
      typeof rec.archivalReasonVi === 'string' ? rec.archivalReasonVi : undefined,
    contextWindow: Math.round(toFiniteNumber(rec.contextWindow, 128_000, 8_192)),
    maxOutputTokens: Math.round(toFiniteNumber(rec.maxOutputTokens, 16_384, 1_024)),
    available: rec.available === undefined ? (lifecycleStatus === 'active' || lifecycleStatus === 'preview') : Boolean(rec.available),
    rpmLimit: Math.round(toFiniteNumber(rec.rpmLimit, 60, 1)),
    tpmLimit: Math.round(toFiniteNumber(rec.tpmLimit, 250_000, 1_000)),
    capabilities,
    pricing,
    lastVerifiedDate:
      typeof rec.lastVerifiedDate === 'string' && rec.lastVerifiedDate.trim().length > 0
        ? rec.lastVerifiedDate.trim()
        : '2026-12-06',
    sourceReference:
      typeof rec.sourceReference === 'string' && rec.sourceReference.trim().length > 0
        ? rec.sourceReference.trim()
        : 'Vibe Code Simulator Reference Registry (Simulated Game Economy Model)',
  };
}

export function normalizeAiCoreModels(
  baseCatalog: Record<string, CoreModelSpec>,
  persistedModels: Record<string, unknown> | undefined,
  retiredIds: Set<string> = new Set()
): Record<string, CoreModelSpec> {
  const nextModels: Record<string, CoreModelSpec> = { ...baseCatalog };
  if (!persistedModels || typeof persistedModels !== 'object') return nextModels;
  for (const [mId, mSpec] of Object.entries(persistedModels)) {
    if (retiredIds.has(mId)) continue;
    if (nextModels[mId]) {
      // Preserve player-managed lifecycle metadata on base catalog models across save/load!
      if (mSpec && typeof mSpec === 'object') {
        const raw = mSpec as Record<string, unknown>;
        const lc = String(raw.catalogLifecycle ?? '');
        const validLc =
          lc === 'active' || lc === 'deprecated' || lc === 'archived'
            ? (lc as ModelCatalogLifecycleState)
            : nextModels[mId].catalogLifecycle;
        nextModels[mId] = {
          ...nextModels[mId],
          catalogLifecycle: validLc,
          recommendedSuccessorId:
            typeof raw.recommendedSuccessorId === 'string'
              ? raw.recommendedSuccessorId
              : nextModels[mId].recommendedSuccessorId ?? null,
          releaseDay:
            typeof raw.releaseDay === 'number' && Number.isFinite(raw.releaseDay)
              ? raw.releaseDay
              : nextModels[mId].releaseDay ?? null,
          archivedAtDay:
            typeof raw.archivedAtDay === 'number' && Number.isFinite(raw.archivedAtDay)
              ? raw.archivedAtDay
              : nextModels[mId].archivedAtDay ?? null,
          restoredAtDay:
            typeof raw.restoredAtDay === 'number' && Number.isFinite(raw.restoredAtDay)
              ? raw.restoredAtDay
              : nextModels[mId].restoredAtDay ?? null,
          archivalReasonEn:
            typeof raw.archivalReasonEn === 'string'
              ? raw.archivalReasonEn
              : nextModels[mId].archivalReasonEn,
          archivalReasonVi:
            typeof raw.archivalReasonVi === 'string'
              ? raw.archivalReasonVi
              : nextModels[mId].archivalReasonVi,
        };
      }
      continue;
    }
    const normalized = normalizeCoreModelSpec(mSpec, mId);
    if (normalized) {
      nextModels[mId] = normalized;
    } else {
      console.warn(`[ai-catalog] Skipped unrecoverable malformed model record: ${mId}`);
    }
  }
  return nextModels;
}

export function listCatalogModels(
  models: Record<string, CoreModelSpec>,
  filter: ModelCatalogFilter = {}
): CoreModelSpec[] {
  const q = filter.search?.trim().toLowerCase() ?? '';
  const lcFilter = filter.lifecycleFilter ?? 'available';
  const list = Object.values(models).filter((m) => {
    if (!m || typeof m !== 'object') return false;
    const dev = m.developerId ?? m.originId ?? '';
    const officialName = m.officialName ?? m.displaySlug ?? m.id ?? '';
    const family = m.family ?? '';
    const mLifecycle: ModelCatalogLifecycleState =
      m.catalogLifecycle ?? (m.lifecycleStatus === 'deprecated' ? 'deprecated' : 'active');
    if (lcFilter === 'available' && mLifecycle === 'archived') return false;
    if (lcFilter === 'active' && mLifecycle !== 'active') return false;
    if (lcFilter === 'deprecated' && mLifecycle !== 'deprecated') return false;
    if (lcFilter === 'archived' && mLifecycle !== 'archived') return false;
    if (filter.onlyAvailable && !m.available) return false;
    if (filter.developerId && filter.developerId !== 'all' && dev !== filter.developerId) {
      return false;
    }
    if (filter.family && filter.family !== 'all' && family !== filter.family) {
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
    if (filter.minContextWindow && (m.contextWindow ?? 0) < filter.minContextWindow) {
      return false;
    }
    if (q) {
      const devName = MODEL_DEVELOPERS[dev]?.name.toLowerCase() ?? '';
      const hay = `${officialName} ${m.displaySlug ?? ''} ${family} ${devName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filter.taskCategory) {
    return list.sort((a, b) => {
      const aArch = a.catalogLifecycle === 'deprecated' ? 1 : 0;
      const bArch = b.catalogLifecycle === 'deprecated' ? 1 : 0;
      if (aArch !== bArch) return aArch - bArch;
      return scoreModelForTask(b, filter.taskCategory!) - scoreModelForTask(a, filter.taskCategory!);
    });
  }
  return list.sort((a, b) =>
    safeCompareStrings(a.officialName || a.displaySlug || a.id, b.officialName || b.displaySlug || b.id)
  );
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
