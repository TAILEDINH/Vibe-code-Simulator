import { describe, expect, it } from 'vitest';
import { createInitialWorldEconomy } from '../../economy/worldInit';
import { processDailyNewsTick } from '../../economy/newsEngine';
import { EXTENDED_CATALOG_MODELS, listCatalogModels, normalizeAiCoreModels } from '../modelCatalog';
import {
  archiveModelInCore,
  evaluateModelReplacementCandidate,
  evaluateReplacementsForNewRelease,
  getEffectiveModelLifecycleState,
  keepDeprecatedModelInCore,
  migrateModelLifecycleState,
  restoreModelInCore,
} from '../modelLifecycle';
import type { AiCoreState, CoreModelSpec } from '../types';

function makeModel(overrides: Partial<CoreModelSpec> & { id: string }): CoreModelSpec {
  return {
    originId: 'openai',
    developerId: 'openai',
    servingPlatformId: 'openai_api',
    family: 'Helix',
    officialName: overrides.id,
    apiIdentifier: overrides.id,
    version: '1.0',
    lifecycleStatus: 'active',
    catalogLifecycle: 'active',
    contextWindow: 128_000,
    maxOutputTokens: 16_384,
    available: true,
    rpmLimit: 60,
    tpmLimit: 500_000,
    capabilities: {
      speed: 80,
      coding: 70,
      reasoning: 70,
      writing: 70,
      research: 70,
      vision: true,
      audio: false,
      toolCalling: true,
      structuredOutput: true,
    },
    pricing: {
      pricingVersion: 'game-ref-2026-12',
      pricingStatus: 'simulated_reference',
      currency: 'USD',
      standardInputPerMillion: 2.0,
      cachedInputPerMillion: 0.5,
      cacheWritePerMillion: 2.5,
      outputPerMillion: 2.0,
      reasoningPerMillion: 0,
      perToolCallCharge: 0,
      cachedIsSubsetOfInput: true,
      billReasoningSeparately: false,
    },
    ...overrides,
  };
}

function makeCore(models: CoreModelSpec[]): AiCoreState {
  return {
    timeZone: 'UTC',
    accounts: {},
    sessionPools: {},
    weeklyPools: {},
    models: Object.fromEntries(models.map((m) => [m.id, m])),
    rateEvents: {},
    activeReservations: {},
    ledger: [],
    recordedRequestIds: [],
    nextRequestSeq: 1,
  };
}

describe('Model Lifecycle & Legacy Model Archive (Tests A–G)', () => {
  it('Test A: new stronger model at same price marks old model deprecated with recommendation (no auto-archive)', () => {
    const oldM = makeModel({ id: 'aether/std-1', officialName: 'Standard 1.0' });
    const newM = makeModel({
      id: 'aether/std-2',
      officialName: 'Standard 2.0',
      version: '2.0',
      capabilities: {
        speed: 82,
        coding: 85,
        reasoning: 80,
        writing: 78,
        research: 78,
        vision: true,
        audio: false,
        toolCalling: true,
        structuredOutput: true,
      },
    });
    const core = evaluateReplacementsForNewRelease(makeCore([oldM, newM]), newM.id, 45);

    expect(getEffectiveModelLifecycleState(core, newM.id)).toBe('active');
    expect(getEffectiveModelLifecycleState(core, oldM.id)).toBe('deprecated');
    expect(core.modelLifecycle?.[oldM.id]?.recommendedSuccessorId).toBe(newM.id);
    expect(core.modelLifecycle?.[oldM.id]?.replacementComparison?.codingDelta).toBe(15);
    expect(core.retirementNotifications?.length).toBe(1);
    expect(core.retirementNotifications?.[0]?.status).toBe('pending');
  });

  it('Test B & C: manual archive hides from default selector, keeps metadata, and restores cleanly repeatedly', () => {
    const oldM = makeModel({ id: 'aether/std-1', officialName: 'Standard 1.0', releaseDay: 10 });
    const newM = makeModel({
      id: 'aether/std-2',
      officialName: 'Standard 2.0',
      version: '2.0',
      capabilities: {
        speed: 85,
        coding: 90,
        reasoning: 85,
        writing: 82,
        research: 82,
        vision: true,
        audio: false,
        toolCalling: true,
        structuredOutput: true,
      },
    });

    let core = evaluateReplacementsForNewRelease(makeCore([oldM, newM]), newM.id, 30);
    core = archiveModelInCore(core, oldM.id, 35, 'Superseded by Standard 2.0', 'Thay thế bởi Standard 2.0');

    // Hidden from default available selector, visible in Legacy Models (`archived`)
    const avail = listCatalogModels(core.models, { lifecycleFilter: 'available' });
    const legacy = listCatalogModels(core.models, { lifecycleFilter: 'archived' });
    expect(avail.map((m) => m.id)).toEqual([newM.id]);
    expect(legacy.map((m) => m.id)).toEqual([oldM.id]);
    expect(core.models[oldM.id].pricing.standardInputPerMillion).toBe(2.0);
    expect(core.modelLifecycle?.[oldM.id]?.archivedAtDay).toBe(35);

    // Restore repeatedly without losing identity or releaseDay
    core = restoreModelInCore(core, oldM.id, 50);
    expect(getEffectiveModelLifecycleState(core, oldM.id)).toBe('active');
    expect(core.models[oldM.id].id).toBe(oldM.id);
    expect(core.modelLifecycle?.[oldM.id]?.releaseDay).toBe(10);
    expect(core.modelLifecycle?.[oldM.id]?.restoredAtDay).toBe(50);

    core = archiveModelInCore(core, oldM.id, 60);
    core = restoreModelInCore(core, oldM.id, 65);
    expect(getEffectiveModelLifecycleState(core, oldM.id)).toBe('active');
    expect(core.models[oldM.id].pricing.outputPerMillion).toBe(2.0);
  });

  it('Test D: does NOT deprecate cheaper tier for 3x pricier flagship or specialize models', () => {
    const cheapStd = makeModel({ id: 'aether/cheap-1', officialName: 'Cheap 1.0' });
    const priceyFlagship = makeModel({
      id: 'aether/flagship-1',
      officialName: 'Flagship 1.0',
      capabilities: {
        speed: 85,
        coding: 96,
        reasoning: 96,
        writing: 95,
        research: 95,
        vision: true,
        audio: false,
        toolCalling: true,
        structuredOutput: true,
      },
      pricing: { ...cheapStd.pricing, standardInputPerMillion: 6.0, outputPerMillion: 6.0 },
    });
    expect(evaluateModelReplacementCandidate(cheapStd, priceyFlagship)).toBeNull();

    const speedSpecialist = makeModel({
      id: 'aether/speed-1',
      capabilities: {
        speed: 98,
        coding: 72,
        reasoning: 70,
        writing: 70,
        research: 70,
        vision: true,
        audio: false,
        toolCalling: true,
        structuredOutput: true,
      },
    });
    const slowerGeneral = makeModel({
      id: 'aether/gen-2',
      capabilities: {
        speed: 78,
        coding: 88,
        reasoning: 86,
        writing: 82,
        research: 82,
        vision: true,
        audio: false,
        toolCalling: true,
        structuredOutput: true,
      },
    });
    expect(evaluateModelReplacementCandidate(speedSpecialist, slowerGeneral)).toBeNull();
  });

  it('Test E: archiving a model preserves provider availability, original pricing, and historical references', () => {
    const model = makeModel({ id: 'aether/running-1', officialName: 'Running 1.0' });
    let core = makeCore([model]);
    core.ledger.push({
      requestId: 'req_1',
      timestamp: 1000,
      modelId: model.id,
      accountId: 'acc_1',
      providerId: 'openai',
      totalCostUsd: 1.25,
    } as unknown as AiCoreState['ledger'][number]);

    core = archiveModelInCore(core, model.id, 40);
    // Archival is strictly orthogonal to provider availability!
    expect(core.models[model.id].available).toBe(true);
    expect(core.ledger[0].modelId).toBe(model.id);
    expect((core.ledger[0] as unknown as { totalCostUsd: number }).totalCostUsd).toBe(1.25);

    core = keepDeprecatedModelInCore(core, model.id);
    expect(core.modelLifecycle?.[model.id]?.retirementPromptDismissed).toBe(true);
  });

  it('Test F: 3-year staggered simulation produces zero duplicate retirement notifications', () => {
    let econ = createInitialWorldEconomy('normal', 20260601);
    let core = makeCore(Object.values(EXTENDED_CATALOG_MODELS));

    for (let day = 1; day <= 1080; day++) {
      const res = processDailyNewsTick({
        economy: econ,
        aiCore: core,
        currentDay: day,
        simEpochMs: 1_700_000_000_000 + day * 86_400_000,
      });
      econ = res.nextEconomy;
      if (res.nextAiCore) core = res.nextAiCore;
    }

    const notifIds = (core.retirementNotifications ?? []).map((n) => n.id);
    expect(new Set(notifIds).size).toBe(notifIds.length);
  });

  it('Test G: save/load migration preserves archived/restored states & successor links idempotently', () => {
    const baseModels = Object.values(EXTENDED_CATALOG_MODELS).slice(0, 2);
    let core = makeCore(baseModels);
    const idA = baseModels[0].id;
    const idB = baseModels[1].id;

    core = archiveModelInCore(core, idA, 25, 'Manual archive', 'Lưu trữ thủ công');
    core = restoreModelInCore(core, idB, 30);

    const normalizedModels = normalizeAiCoreModels(EXTENDED_CATALOG_MODELS, core.models);
    expect(normalizedModels[idA].catalogLifecycle).toBe('archived');
    expect(normalizedModels[idA].archivedAtDay).toBe(25);
    expect(normalizedModels[idB].catalogLifecycle).toBe('active');

    const mig1 = migrateModelLifecycleState({ ...core, models: normalizedModels });
    const mig2 = migrateModelLifecycleState(mig1);
    expect(mig2.modelLifecycle?.[idA]?.state).toBe('archived');
    expect(mig2.modelLifecycle?.[idB]?.state).toBe('active');
    expect(mig2.retirementNotifications).toEqual(mig1.retirementNotifications);
  });
});
