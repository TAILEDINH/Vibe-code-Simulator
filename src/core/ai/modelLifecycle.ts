import type {
  AiCoreState,
  CoreModelSpec,
  ModelCatalogLifecycleState,
  ModelLifecycleRecord,
  ModelReplacementComparison,
  ModelRetirementNotification,
} from './types';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Resolves the authoritative catalog lifecycle state (`active` | `deprecated` | `archived`),
 * strictly orthogonal to provider availability (`model.available`), account entitlements, and quotas.
 */
export function getEffectiveModelLifecycleState(
  aiCore: Pick<AiCoreState, 'models' | 'modelLifecycle'> | undefined,
  modelId: string
): ModelCatalogLifecycleState {
  const fromRec = aiCore?.modelLifecycle?.[modelId]?.state;
  if (fromRec === 'active' || fromRec === 'deprecated' || fromRec === 'archived') {
    return fromRec;
  }
  const model = aiCore?.models?.[modelId];
  if (
    model?.catalogLifecycle === 'active' ||
    model?.catalogLifecycle === 'deprecated' ||
    model?.catalogLifecycle === 'archived'
  ) {
    return model.catalogLifecycle;
  }
  // Default pre-migration models safely to 'active' unless explicitly marked deprecated in seed data.
  if (model?.lifecycleStatus === 'deprecated') {
    return 'deprecated';
  }
  return 'active';
}

export function computeBlendedPricePer1M(model: CoreModelSpec): number | null {
  const inP = model.pricing?.standardInputPerMillion;
  const outP = model.pricing?.outputPerMillion;
  if (typeof inP !== 'number' || !Number.isFinite(inP)) return null;
  if (typeof outP !== 'number' || !Number.isFinite(outP)) return null;
  return round2(inP * 0.6 + outP * 0.4);
}

/**
 * Evaluates whether `newModel` is a credible direct replacement for `oldModel`
 * without falsely obsoleting cheaper tiers (Scenario B) or specialists (Scenario C).
 */
export function evaluateModelReplacementCandidate(
  oldModel: CoreModelSpec,
  newModel: CoreModelSpec
): ModelReplacementComparison | null {
  if (!oldModel || !newModel || oldModel.id === newModel.id) return null;

  const oldDev = oldModel.developerId ?? oldModel.originId;
  const newDev = newModel.developerId ?? newModel.originId;
  if (oldDev !== newDev) return null;

  if (!newModel.available) return null;
  if (newModel.catalogLifecycle === 'archived' || newModel.catalogLifecycle === 'deprecated') {
    return null;
  }

  const oldIn = oldModel.pricing?.standardInputPerMillion;
  const newIn = newModel.pricing?.standardInputPerMillion;
  const oldOut = oldModel.pricing?.outputPerMillion;
  const newOut = newModel.pricing?.outputPerMillion;

  const oldBlended = computeBlendedPricePer1M(oldModel);
  const newBlended = computeBlendedPricePer1M(newModel);
  const blendedPriceRatio =
    oldBlended !== null && oldBlended > 0 && newBlended !== null
      ? round2(newBlended / oldBlended)
      : null;

  // Scenario B — Pricing segment protection: never deprecate a cheaper model solely for a much pricier tier.
  if (blendedPriceRatio !== null && blendedPriceRatio > 1.35) {
    return null;
  }

  const oldCaps = oldModel.capabilities ?? {
    speed: 75,
    coding: 75,
    reasoning: 75,
    writing: 72,
    research: 72,
    vision: false,
    audio: false,
    toolCalling: true,
    structuredOutput: true,
  };
  const newCaps = newModel.capabilities ?? {
    speed: 75,
    coding: 75,
    reasoning: 75,
    writing: 72,
    research: 72,
    vision: false,
    audio: false,
    toolCalling: true,
    structuredOutput: true,
  };

  // Scenario C — Specialization & modality protection
  if (oldCaps.vision && !newCaps.vision) return null;
  if (oldCaps.audio && !newCaps.audio) return null;
  if (oldCaps.speed >= 90 && oldCaps.speed - newCaps.speed >= 10) return null;
  if (oldModel.contextWindow >= newModel.contextWindow * 2) return null;

  const codingDelta = newCaps.coding - oldCaps.coding;
  const reasoningDelta = newCaps.reasoning - oldCaps.reasoning;
  const speedDelta = newCaps.speed - oldCaps.speed;
  const writingDelta = newCaps.writing - oldCaps.writing;
  const researchDelta = newCaps.research - oldCaps.research;
  const contextWindowDelta = newModel.contextWindow - oldModel.contextWindow;

  if (codingDelta <= -6 || reasoningDelta <= -6) return null;

  const avgCapDelta = (codingDelta + reasoningDelta + writingDelta + researchDelta) / 4;
  const isStrongUpgrade =
    codingDelta >= -2 &&
    reasoningDelta >= -2 &&
    (avgCapDelta >= 4 ||
      codingDelta >= 6 ||
      reasoningDelta >= 6 ||
      (avgCapDelta >= 1 && blendedPriceRatio !== null && blendedPriceRatio <= 0.75));

  if (!isStrongUpgrade) return null;

  const inputPriceDeltaPer1M =
    typeof oldIn === 'number' && typeof newIn === 'number' ? round2(newIn - oldIn) : null;
  const outputPriceDeltaPer1M =
    typeof oldOut === 'number' && typeof newOut === 'number' ? round2(newOut - oldOut) : null;

  const reasonsEn: string[] = [];
  const reasonsVi: string[] = [];
  if (codingDelta > 0) {
    reasonsEn.push(`coding +${codingDelta}`);
    reasonsVi.push(`lập trình +${codingDelta}`);
  }
  if (reasoningDelta > 0) {
    reasonsEn.push(`reasoning +${reasoningDelta}`);
    reasonsVi.push(`suy luận +${reasoningDelta}`);
  }
  if (contextWindowDelta > 0) {
    reasonsEn.push(`context +${Math.round(contextWindowDelta / 1000)}K`);
    reasonsVi.push(`ngữ cảnh +${Math.round(contextWindowDelta / 1000)}K`);
  }
  if (blendedPriceRatio !== null && blendedPriceRatio <= 0.9) {
    reasonsEn.push(`${Math.round((1 - blendedPriceRatio) * 100)}% lower blended cost`);
    reasonsVi.push(`chi phí giảm ${Math.round((1 - blendedPriceRatio) * 100)}%`);
  } else if (blendedPriceRatio !== null && blendedPriceRatio <= 1.05) {
    reasonsEn.push('similar token pricing');
    reasonsVi.push('giá token tương đương');
  }

  const summaryEn =
    reasonsEn.length > 0
      ? `${newModel.officialName} offers ${reasonsEn.join(', ')} compared with ${oldModel.officialName}.`
      : `${newModel.officialName} provides a credible generation upgrade over ${oldModel.officialName}.`;
  const summaryVi =
    reasonsVi.length > 0
      ? `${newModel.officialName} cải thiện ${reasonsVi.join(', ')} so với ${oldModel.officialName}.`
      : `${newModel.officialName} là bản nâng cấp hợp lý thay thế ${oldModel.officialName}.`;

  return {
    oldModelId: oldModel.id,
    successorModelId: newModel.id,
    codingDelta,
    reasoningDelta,
    speedDelta,
    contextWindowDelta,
    inputPriceDeltaPer1M,
    outputPriceDeltaPer1M,
    blendedPriceRatio,
    reasonEn: summaryEn,
    reasonVi: summaryVi,
  };
}

/**
 * Evaluates older Active models from the same provider when a new model is released.
 * Marks credible replacement candidates as `deprecated` and generates deduplicated
 * pending retirement recommendations. NEVER auto-archives any model.
 */
export function evaluateReplacementsForNewRelease(
  aiCore: AiCoreState,
  newModelId: string,
  currentDay: number
): AiCoreState {
  const newModel = aiCore.models[newModelId];
  if (!newModel) return aiCore;

  const nextLifecycle: Record<string, ModelLifecycleRecord> = {
    ...(aiCore.modelLifecycle ?? {}),
  };
  const nextModels: Record<string, CoreModelSpec> = { ...aiCore.models };
  const nextNotifs: ModelRetirementNotification[] = Array.isArray(aiCore.retirementNotifications)
    ? [...aiCore.retirementNotifications]
    : [];
  const notifIds = new Set(nextNotifs.map((n) => n.id));

  let changed = false;

  for (const oldModel of Object.values(aiCore.models)) {
    if (oldModel.id === newModelId) continue;
    const oldState = getEffectiveModelLifecycleState(
      { models: nextModels, modelLifecycle: nextLifecycle },
      oldModel.id
    );
    // Never touch already archived models
    if (oldState === 'archived') continue;

    const comparison = evaluateModelReplacementCandidate(oldModel, newModel);
    if (!comparison) continue;

    changed = true;
    const prevRec = nextLifecycle[oldModel.id];
    nextLifecycle[oldModel.id] = {
      modelId: oldModel.id,
      state: 'deprecated',
      releaseDay: prevRec?.releaseDay ?? oldModel.releaseDay ?? null,
      deprecatedAtDay: prevRec?.deprecatedAtDay ?? currentDay,
      archivedAtDay: prevRec?.archivedAtDay ?? null,
      restoredAtDay: prevRec?.restoredAtDay ?? null,
      archivalReasonEn: prevRec?.archivalReasonEn,
      archivalReasonVi: prevRec?.archivalReasonVi,
      recommendedSuccessorId: newModelId,
      replacementComparison: comparison,
      retirementPromptDismissed: false,
    };

    nextModels[oldModel.id] = {
      ...oldModel,
      catalogLifecycle: 'deprecated',
      recommendedSuccessorId: newModelId,
    };

    const notifId = `retire_${oldModel.id}_by_${newModelId}`;
    if (!notifIds.has(notifId)) {
      notifIds.add(notifId);
      nextNotifs.push({
        id: notifId,
        oldModelId: oldModel.id,
        successorModelId: newModelId,
        createdAtDay: currentDay,
        comparison,
        status: 'pending',
      });
    }
  }

  if (!changed) return aiCore;

  return {
    ...aiCore,
    models: nextModels,
    modelLifecycle: nextLifecycle,
    retirementNotifications: nextNotifs.slice(-60),
  };
}

/**
 * Manually archives a model into Legacy Models.
 * Strictly preserves `model.available`, `pricing`, `capabilities`, `id`, and historical records.
 */
export function archiveModelInCore(
  aiCore: AiCoreState,
  modelId: string,
  currentDay: number,
  reasonEn?: string,
  reasonVi?: string
): AiCoreState {
  const model = aiCore.models[modelId];
  if (!model) return aiCore;

  const prevRec = aiCore.modelLifecycle?.[modelId];
  const finalReasonEn =
    reasonEn ?? prevRec?.replacementComparison?.reasonEn ?? 'Archived manually by player.';
  const finalReasonVi =
    reasonVi ?? prevRec?.replacementComparison?.reasonVi ?? 'Được lưu trữ thủ công bởi người chơi.';

  const nextRec: ModelLifecycleRecord = {
    modelId,
    state: 'archived',
    releaseDay: prevRec?.releaseDay ?? model.releaseDay ?? null,
    deprecatedAtDay: prevRec?.deprecatedAtDay ?? null,
    archivedAtDay: currentDay,
    restoredAtDay: prevRec?.restoredAtDay ?? null,
    archivalReasonEn: finalReasonEn,
    archivalReasonVi: finalReasonVi,
    recommendedSuccessorId: prevRec?.recommendedSuccessorId ?? model.recommendedSuccessorId ?? null,
    replacementComparison: prevRec?.replacementComparison ?? null,
    retirementPromptDismissed: true,
  };

  const nextNotifs = (aiCore.retirementNotifications ?? []).map((n) =>
    n.oldModelId === modelId ? { ...n, status: 'archived' as const } : n
  );

  return {
    ...aiCore,
    models: {
      ...aiCore.models,
      [modelId]: {
        ...model,
        catalogLifecycle: 'archived',
        archivedAtDay: currentDay,
        archivalReasonEn: finalReasonEn,
        archivalReasonVi: finalReasonVi,
      },
    },
    modelLifecycle: {
      ...(aiCore.modelLifecycle ?? {}),
      [modelId]: nextRec,
    },
    retirementNotifications: nextNotifs,
  };
}

/**
 * Restores an archived model back to Active availability without losing any metadata or history.
 */
export function restoreModelInCore(
  aiCore: AiCoreState,
  modelId: string,
  currentDay: number
): AiCoreState {
  const model = aiCore.models[modelId];
  if (!model) return aiCore;

  const prevRec = aiCore.modelLifecycle?.[modelId];
  const nextRec: ModelLifecycleRecord = {
    modelId,
    state: 'active',
    releaseDay: prevRec?.releaseDay ?? model.releaseDay ?? null,
    deprecatedAtDay: prevRec?.deprecatedAtDay ?? null,
    archivedAtDay: prevRec?.archivedAtDay ?? null,
    restoredAtDay: currentDay,
    archivalReasonEn: prevRec?.archivalReasonEn,
    archivalReasonVi: prevRec?.archivalReasonVi,
    recommendedSuccessorId: prevRec?.recommendedSuccessorId ?? model.recommendedSuccessorId ?? null,
    replacementComparison: prevRec?.replacementComparison ?? null,
    retirementPromptDismissed: true,
  };

  return {
    ...aiCore,
    models: {
      ...aiCore.models,
      [modelId]: {
        ...model,
        catalogLifecycle: 'active',
        restoredAtDay: currentDay,
      },
    },
    modelLifecycle: {
      ...(aiCore.modelLifecycle ?? {}),
      [modelId]: nextRec,
    },
  };
}

/**
 * Marks a deprecated model as intentionally kept available and dismisses its pending prompt.
 */
export function keepDeprecatedModelInCore(
  aiCore: AiCoreState,
  modelId: string
): AiCoreState {
  const model = aiCore.models[modelId];
  if (!model) return aiCore;
  const prevRec = aiCore.modelLifecycle?.[modelId];
  const curState = getEffectiveModelLifecycleState(aiCore, modelId);

  const nextNotifs = (aiCore.retirementNotifications ?? []).map((n) =>
    n.oldModelId === modelId && n.status === 'pending' ? { ...n, status: 'kept' as const } : n
  );

  return {
    ...aiCore,
    modelLifecycle: {
      ...(aiCore.modelLifecycle ?? {}),
      [modelId]: {
        modelId,
        state: curState,
        releaseDay: prevRec?.releaseDay ?? model.releaseDay ?? null,
        deprecatedAtDay: prevRec?.deprecatedAtDay ?? null,
        archivedAtDay: prevRec?.archivedAtDay ?? null,
        restoredAtDay: prevRec?.restoredAtDay ?? null,
        archivalReasonEn: prevRec?.archivalReasonEn,
        archivalReasonVi: prevRec?.archivalReasonVi,
        recommendedSuccessorId: prevRec?.recommendedSuccessorId ?? model.recommendedSuccessorId ?? null,
        replacementComparison: prevRec?.replacementComparison ?? null,
        retirementPromptDismissed: true,
      },
    },
    retirementNotifications: nextNotifs,
  };
}

/**
 * Idempotent migration ensuring every model has a lifecycle record on load.
 * Defaults legacy models safely to `active` (never auto-archiving!).
 */
export function migrateModelLifecycleState(aiCore: AiCoreState): AiCoreState {
  const nextLifecycle: Record<string, ModelLifecycleRecord> = {
    ...(aiCore.modelLifecycle ?? {}),
  };
  const nextModels: Record<string, CoreModelSpec> = { ...aiCore.models };
  let mutated = false;

  for (const [mId, model] of Object.entries(aiCore.models)) {
    const existing = nextLifecycle[mId];
    const resolvedState = existing?.state ?? getEffectiveModelLifecycleState(aiCore, mId);
    if (!existing) {
      mutated = true;
      nextLifecycle[mId] = {
        modelId: mId,
        state: resolvedState,
        releaseDay: model.releaseDay ?? null,
        deprecatedAtDay: null,
        archivedAtDay: model.archivedAtDay ?? null,
        restoredAtDay: model.restoredAtDay ?? null,
        archivalReasonEn: model.archivalReasonEn,
        archivalReasonVi: model.archivalReasonVi,
        recommendedSuccessorId: model.recommendedSuccessorId ?? null,
        replacementComparison: null,
        retirementPromptDismissed: false,
      };
    }
    if (model.catalogLifecycle !== resolvedState) {
      mutated = true;
      nextModels[mId] = {
        ...model,
        catalogLifecycle: resolvedState,
        recommendedSuccessorId:
          nextLifecycle[mId].recommendedSuccessorId ?? model.recommendedSuccessorId ?? null,
        archivedAtDay: nextLifecycle[mId].archivedAtDay ?? model.archivedAtDay ?? null,
        restoredAtDay: nextLifecycle[mId].restoredAtDay ?? model.restoredAtDay ?? null,
        archivalReasonEn: nextLifecycle[mId].archivalReasonEn ?? model.archivalReasonEn,
        archivalReasonVi: nextLifecycle[mId].archivalReasonVi ?? model.archivalReasonVi,
      };
    }
  }

  const seenNotifIds = new Set<string>();
  const dedupedNotifs: ModelRetirementNotification[] = [];
  for (const n of aiCore.retirementNotifications ?? []) {
    if (!n || typeof n.id !== 'string' || seenNotifIds.has(n.id)) {
      mutated = true;
      continue;
    }
    seenNotifIds.add(n.id);
    dedupedNotifs.push(n);
  }

  if (!mutated && aiCore.modelLifecycle) return aiCore;

  return {
    ...aiCore,
    models: nextModels,
    modelLifecycle: nextLifecycle,
    retirementNotifications: dedupedNotifs,
  };
}
