import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ACCOUNT_ID,
  EXTENDED_CATALOG_MODELS,
  FULL_DEFAULT_MODEL_CATALOG,
  MODEL_DEVELOPERS,
  SERVING_PLATFORMS,
  compareModels,
  createDefaultAiCoreState,
  executeSimulatedAiRequest,
  listCatalogModels,
  registerCatalogModel,
  scoreModelForTask,
} from '../index';

describe('Broad Data-Driven AI Model Catalog (Section 6.6 Acceptance Tests)', () => {
  it('contains >= 60 unique individual model/version entries across >= 12 developers and separate serving platforms', () => {
    const entries = Object.values(FULL_DEFAULT_MODEL_CATALOG);
    expect(entries.length).toBeGreaterThanOrEqual(60);

    const uniqueIds = new Set(entries.map((m) => m.id));
    expect(uniqueIds.size).toBe(entries.length);

    const uniqueDevs = new Set(entries.map((m) => m.developerId ?? m.originId));
    expect(uniqueDevs.size).toBeGreaterThanOrEqual(12);
    expect(Object.keys(MODEL_DEVELOPERS).length).toBeGreaterThanOrEqual(12);
    expect(Object.keys(SERVING_PLATFORMS).length).toBeGreaterThanOrEqual(10);

    // Spot check separation: Open-weight Llama served on Groq/Together, Meta is developer
    const llama = EXTENDED_CATALOG_MODELS['meta/llama-3.3-70b'];
    expect(llama.developerId).toBe('meta_llama');
    expect(llama.servingPlatformId).toBe('groq');
  });

  it('supports search, developer/vision/availability filters, side-by-side comparison, and task suitability scoring', () => {
    const anthropicModels = listCatalogModels(FULL_DEFAULT_MODEL_CATALOG, {
      developerId: 'anthropic',
      onlyAvailable: true,
    });
    expect(anthropicModels.length).toBeGreaterThanOrEqual(5);
    expect(anthropicModels.every((m) => !m.id.includes('2.1-legacy'))).toBe(true);

    const visionModels = listCatalogModels(FULL_DEFAULT_MODEL_CATALOG, {
      requiresVision: true,
    });
    expect(visionModels.length).toBeGreaterThanOrEqual(15);
    expect(visionModels.every((m) => m.capabilities?.vision === true)).toBe(true);

    const searched = listCatalogModels(FULL_DEFAULT_MODEL_CATALOG, { search: 'deepseek' });
    expect(searched.length).toBeGreaterThanOrEqual(5);

    const compared = compareModels(FULL_DEFAULT_MODEL_CATALOG, [
      'openai/gpt-5',
      'anthropic/claude-sonnet-4.5',
      'deepseek/deepseek-r1',
    ]);
    expect(compared).toHaveLength(3);

    // Task difference matters: Opus/Sonnet/GPT-5 score higher for coding than ultra-small nano
    expect(
      scoreModelForTask(EXTENDED_CATALOG_MODELS['anthropic/claude-sonnet-4.5'], 'coding')
    ).toBeGreaterThan(
      scoreModelForTask(EXTENDED_CATALOG_MODELS['openai/gpt-4.1-nano'], 'coding')
    );
  });

  it('guards unavailable/deprecated models and supports adding a new model cleanly without UI changes', () => {
    const now = Date.UTC(2026, 5, 1, 10, 0, 0);
    let core = createDefaultAiCoreState(now, 'studio', 'UTC');
    core = {
      ...core,
      accounts: {
        ...core.accounts,
        [DEFAULT_ACCOUNT_ID]: {
          ...core.accounts[DEFAULT_ACCOUNT_ID],
          allowedModelIds: [...Object.keys(core.models), 'custom/acme-coder-v1'],
        },
      },
    };

    // Retired/unavailable model is rejected
    const retired = executeSimulatedAiRequest(
      core,
      {
        accountId: DEFAULT_ACCOUNT_ID,
        modelId: 'anthropic/claude-2.1-legacy',
        requestType: 'test',
        payload: { userPrompt: 'Try retired model' },
        desiredOutputTokens: 200,
      },
      now
    );
    expect(retired.accepted).toBe(false);
    expect(retired.rejectionReason).toBe('model_unavailable');

    // Dynamic registry insertion works cleanly
    const extendedRegistry = registerCatalogModel(core.models, {
      ...EXTENDED_CATALOG_MODELS['deepseek/deepseek-v4-pro'],
      id: 'custom/acme-coder-v1',
      officialName: 'Acme Coder v1',
    });
    expect(listCatalogModels(extendedRegistry, { search: 'Acme Coder' })).toHaveLength(1);
  });
});
