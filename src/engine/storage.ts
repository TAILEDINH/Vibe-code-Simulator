import {
  normalizeDifficulty,
  normalizeWorldEconomyOnLoad,
} from '../core/economy';
import { BALANCE } from '../config/balance';
import {
  createInitialAcademyState,
  getUnlockedAiAcademyLevels,
} from '../core/academy';
import { createInitialAgentFactoryState } from '../core/agents';
import { reconcileSkillProgressionOnLoad } from '../core/skills';
import {
  getActiveProductStudio,
  migrateVirtualOfficeToV2,
  normalizeAiFactoryHierarchy,
} from '../core/office';
import {
  createInitialProductOperationsState,
  deduplicateBlockedOperationalTasks,
} from '../core/operations';
import { normalizeCompanyChatState } from '../core/chat';
import {
  normalizeFinancialDistressOnLoad,
  normalizeFinancialLedger,
} from '../core/finance';
import {
  backfillProductsFromCompletedProjects,
  ensureSubscriptionCohorts,
  getActiveMonetizationModels,
} from '../core/products';
import {
  SUBSCRIPTION_PLAN_REGISTRY,
  createDefaultAiCoreState,
  createDefaultRouterState,
  getEffectiveQuotaClockMs,
  migrateAndDeduplicateAiCore,
  sanitizeLegacyBrandText,
  syncAccountWithPlan,
} from '../core/ai';
import {
  migrateAndValidateProjectProviderReferences,
  reconcileAndRecoverPausedProjects,
} from '../core/projects';
import {
  createInitialGameClock,
  getDailyResetDayKey,
} from '../core/clock';
import { STARTER_IDEAS } from '../data/ideas';
import {
  VIRTUAL_STUDIO_STAGES_BY_ID,
  WORLD_STAGES_BY_ID,
  getWorldStageSpec,
  inferVirtualStageFromLegacySave,
  inferWorldStageFromLegacySave,
} from '../data/worldProgression';
import {
  DEFAULT_LOCALE,
  getDict,
  isDefaultStudioName,
  isVietnameseLocale,
  normalizeLocale,
} from '../i18n';
import {
  ActivePersonalProject,
  GameState,
  OfflineSummary,
  ProjectStage,
  SkillId,
} from '../types/game';
import { isDemoEdition, normalizeDemoStateOnLoad } from '../core/demo';
import {
  createInitialState,
  GAME_VERSION,
} from './simulation';

function getStorageKey(baseKey: string): string {
  return isDemoEdition() ? `demo_${baseKey}` : baseKey;
}

export const SAVE_STORAGE_KEY = 'ivcs_life_sim_save_v2';
export const LEGACY_SAVE_KEY = 'ivcs_prototype_save_v1';

export interface DesktopStorageBridge {
  readSave: () => string | null;
  writeSave: (json: string) => boolean;
  writeSaveAsync?: (json: string) => Promise<boolean>;
  clearSave: () => boolean;
  getSavePath?: () => string;
}

declare global {
  interface Window {
    desktopStorage?: DesktopStorageBridge;
    desktopInfo?: {
      isElectron: boolean;
      isTauri?: boolean;
      runtime?: 'electron' | 'tauri' | 'web';
      version: string;
      platform: string;
    };
  }
}

export const SAVE_BACKUP_KEY = 'ivcs_life_sim_save_v2_bak';

let pendingSaveTimer: number | null = null;
let pendingSaveState: GameState | null = null;
let lastSavedStateRef: GameState | null = null;
let asyncSaveInFlight = false;
let syncSaveWriteLock = false;

/**
 * Validates a serialized GameState JSON string before committing to storage.
 * Guarantees we NEVER overwrite a valid save with empty, truncated, or structurally invalid data.
 */
export function validateSerializedGameState(serialized: string): boolean {
  if (!serialized || serialized.length < 32) return false;
  try {
    const parsed = JSON.parse(serialized) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object') return false;
    if (typeof parsed.version !== 'number' || !Number.isFinite(parsed.version)) return false;
    if (typeof parsed.money !== 'number' || !Number.isFinite(parsed.money)) return false;
    if (!parsed.calendar || typeof parsed.calendar !== 'object') return false;
    if (!parsed.skills || typeof parsed.skills !== 'object') return false;
    return true;
  } catch {
    return false;
  }
}

function persistSerializedSaveSync(
  serialized: string,
  mirrorLocalStorage = true
): boolean {
  if (!validateSerializedGameState(serialized)) {
    return false;
  }
  if (syncSaveWriteLock) return false;
  syncSaveWriteLock = true;
  let wroteDesktop = false;
  let wroteLocal = false;
  try {
    try {
      if (window.desktopStorage) {
        wroteDesktop = Boolean(window.desktopStorage.writeSave(serialized));
      }
    } catch {
      // Fall through cleanly to localStorage fallback
    }
    if (!wroteDesktop || mirrorLocalStorage) {
      try {
        if (window.localStorage) {
          const prev = window.localStorage.getItem(getStorageKey(SAVE_STORAGE_KEY));
          if (prev && validateSerializedGameState(prev)) {
            window.localStorage.setItem(getStorageKey(SAVE_BACKUP_KEY), prev);
          }
          window.localStorage.setItem(getStorageKey(SAVE_STORAGE_KEY), serialized);
          wroteLocal = window.localStorage.getItem(getStorageKey(SAVE_STORAGE_KEY)) === serialized;
        }
      } catch {
        // Ignore storage quota or private-mode errors
      }
    }
  } finally {
    syncSaveWriteLock = false;
  }
  return wroteDesktop || wroteLocal;
}

export function saveGameState(state: GameState, now = Date.now()): boolean {
  if (typeof window === 'undefined') return false;
  if (pendingSaveTimer !== null) {
    window.clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
  }
  pendingSaveState = null;
  const payload: GameState = {
    ...state,
    lastSavedAt: now,
  };
  const serialized = JSON.stringify(payload);
  const ok = persistSerializedSaveSync(serialized);
  if (ok) {
    lastSavedStateRef = state;
  }
  return ok;
}

/**
 * Schedules a non-blocking debounced background save outside React's state updater.
 * Uses Electron's async IPC write queue when available so large saves never freeze UI.
 */
export function scheduleSaveGameState(state: GameState, delayMs = 3000): void {
  if (typeof window === 'undefined') return;
  if (state === lastSavedStateRef && pendingSaveTimer === null) return;
  pendingSaveState = state;
  if (pendingSaveTimer !== null) return;

  pendingSaveTimer = window.setTimeout(() => {
    pendingSaveTimer = null;
    const target = pendingSaveState;
    pendingSaveState = null;
    if (!target || target === lastSavedStateRef) return;
    if (asyncSaveInFlight || syncSaveWriteLock) {
      scheduleSaveGameState(target, 800);
      return;
    }
    const payload: GameState = {
      ...target,
      lastSavedAt: Date.now(),
    };
    const serialized = JSON.stringify(payload);
    if (!validateSerializedGameState(serialized)) return;
    lastSavedStateRef = target;
    if (window.desktopStorage?.writeSaveAsync) {
      asyncSaveInFlight = true;
      window.desktopStorage
        .writeSaveAsync(serialized)
        .catch(() => {
          persistSerializedSaveSync(serialized, true);
        })
        .finally(() => {
          asyncSaveInFlight = false;
        });
      return;
    }
    persistSerializedSaveSync(serialized, true);
  }, delayMs);
}

export function flushScheduledSaveGameState(): void {
  if (typeof window === 'undefined') return;
  if (pendingSaveState && pendingSaveState !== lastSavedStateRef) {
    saveGameState(pendingSaveState, Date.now());
  } else if (pendingSaveTimer !== null) {
    window.clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
  }
}

export function clearGameState(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.desktopStorage) {
      window.desktopStorage.clearSave();
    }
  } catch {
    // Ignore
  }
  try {
    if (window.localStorage) {
      window.localStorage.removeItem(getStorageKey(SAVE_STORAGE_KEY));
      window.localStorage.removeItem(getStorageKey(SAVE_BACKUP_KEY));
      window.localStorage.removeItem(getStorageKey(LEGACY_SAVE_KEY));
    }
  } catch {
    // Ignore
  }
}

export function migrateLegacyV1Save(
  legacyRaw: string,
  now = Date.now()
): GameState | null {
  try {
    const parsed = JSON.parse(legacyRaw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || !parsed.skills) return null;

    const fresh = createInitialState(now, DEFAULT_LOCALE);
    const oldSkills = parsed.skills as Partial<Record<SkillId, { level?: number }>>;
    const migratedSkills = { ...fresh.skills };

    (['design', 'technical', 'product', 'business', 'ai'] as SkillId[]).forEach((id) => {
      const oldLv = oldSkills[id]?.level;
      if (typeof oldLv === 'number' && oldLv > migratedSkills[id].level) {
        migratedSkills[id] = {
          ...migratedSkills[id],
          level: Math.min(100, Math.round(oldLv)),
        };
      }
    });

    const ownedUpgrades = Array.isArray(parsed.ownedUpgrades)
      ? (parsed.ownedUpgrades as GameState['ownedUpgrades'])
      : [];

    return {
      ...fresh,
      money:
        typeof parsed.money === 'number'
          ? Math.max(BALANCE.startingMoney, Math.min(600, Math.round(parsed.money)))
          : fresh.money,
      reputation:
        typeof parsed.reputation === 'number'
          ? Math.max(2, Math.round(parsed.reputation))
          : fresh.reputation,
      skills: migratedSkills,
      ownedUpgrades,
      activityLog: [
        {
          id: `log_migrated_${now}`,
          timestamp: now,
          text:
            isVietnameseLocale(DEFAULT_LOCALE)
              ? 'Đã chuyển dữ liệu kỹ năng & nâng cấp sang phiên bản tiếng Việt thử nghiệm.'
              : 'Migrated studio skills & upgrades to v0.2.',
          tone: 'info',
        },
      ],
    };
  } catch {
    return null;
  }
}

function normalizeActiveProject(
  proj: ActivePersonalProject | null | undefined
): ActivePersonalProject | null {
  if (!proj || !proj.idea) return null;
  const legacyStage = proj.stage as string;
  let stage: ProjectStage = proj.stage;
  if (legacyStage === 'integration') stage = 'development';
  else if (legacyStage === 'qa_debug') stage = 'testing_debug';

  const retired = new Set([
    'sparky_basic',
    'muse_design',
    'sentinel_qa',
    'nova_advanced',
  ]);
  const cleanedModelId =
    proj.selectedModelId && !retired.has(proj.selectedModelId)
      ? proj.selectedModelId
      : null;

  return {
    ...proj,
    stage,
    selectedModelId: cleanedModelId,
    uiUxDone: typeof proj.uiUxDone === 'boolean' ? proj.uiUxDone : stage !== 'scope',
    deploymentPrepped:
      typeof proj.deploymentPrepped === 'boolean'
        ? proj.deploymentPrepped
        : Boolean(proj.report),
  };
}

export function parseAndApplyOffline(
  rawJson: string | null,
  now = Date.now()
): { state: GameState; offlineSummary: OfflineSummary | null } {
  if (!rawJson) {
    return { state: createInitialState(now, DEFAULT_LOCALE), offlineSummary: null };
  }

  try {
    const parsed = JSON.parse(rawJson) as Partial<GameState>;
    const validVersion =
      typeof parsed?.version === 'number' &&
      Number.isInteger(parsed.version) &&
      parsed.version >= 2 &&
      parsed.version <= GAME_VERSION;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !validVersion ||
      typeof parsed.money !== 'number' ||
      !parsed.calendar ||
      !parsed.skills
    ) {
      return { state: createInitialState(now, DEFAULT_LOCALE), offlineSummary: null };
    }

    const locale = normalizeLocale(parsed.locale, DEFAULT_LOCALE);
    const base = createInitialState(now, locale);
    const planId = parsed.aiPlanId ?? base.aiPlanId;

    // Preserve a recoverable copy of raw save data before running schema-version migrations
    if (
      typeof parsed.version === 'number' &&
      parsed.version < GAME_VERSION &&
      typeof localStorage !== 'undefined'
    ) {
      try {
        const bakKey = `vibe_code_save_pre_migration_v${parsed.version}`;
        if (!localStorage.getItem(bakKey)) {
          localStorage.setItem(bakKey, rawJson);
        }
      } catch {
        // Non-fatal if storage quota is constrained
      }
    }

    const hydratedClock = parsed.gameClock
      ? {
          ...createInitialGameClock(now),
          ...parsed.gameClock,
          scheduledActivities: Array.isArray(parsed.gameClock.scheduledActivities)
            ? parsed.gameClock.scheduledActivities
            : [],
          completedHistory: Array.isArray(parsed.gameClock.completedHistory)
            ? parsed.gameClock.completedHistory
            : [],
          processedActivityIds: Array.isArray(parsed.gameClock.processedActivityIds)
            ? parsed.gameClock.processedActivityIds
            : [],
        }
      : createInitialGameClock(now);

    let hydratedAiCore = parsed.aiCore
      ? {
          ...base.aiCore,
          ...parsed.aiCore,
          quotaClockMode: 'simulated_game_clock' as const,
          accountSlots: parsed.aiCore.accountSlots ?? base.aiCore.accountSlots,
          subscriptions: {
            ...base.aiCore.subscriptions,
            ...(parsed.aiCore.subscriptions ?? {}),
          },
          accounts: { ...base.aiCore.accounts, ...(parsed.aiCore.accounts ?? {}) },
          sessionPools: {
            ...base.aiCore.sessionPools,
            ...(parsed.aiCore.sessionPools ?? {}),
          },
          weeklyPools: {
            ...base.aiCore.weeklyPools,
            ...(parsed.aiCore.weeklyPools ?? {}),
          },
          models: { ...base.aiCore.models, ...(parsed.aiCore.models ?? {}) },
          router: parsed.aiCore.router
            ? { ...createDefaultRouterState(), ...parsed.aiCore.router }
            : createDefaultRouterState(),
          ledger: Array.isArray(parsed.aiCore.ledger) ? parsed.aiCore.ledger : [],
          recordedRequestIds: Array.isArray(parsed.aiCore.recordedRequestIds)
            ? parsed.aiCore.recordedRequestIds
            : [],
          rateEvents: parsed.aiCore.rateEvents ?? {},
          activeReservations: parsed.aiCore.activeReservations ?? {},
        }
      : syncAccountWithPlan(
          createDefaultAiCoreState(hydratedClock.simEpochMs, 'none'),
          planId,
          hydratedClock.simEpochMs
        );

    const anchorRealNowMs =
      typeof parsed.lastSavedAt === 'number' && Number.isFinite(parsed.lastSavedAt)
        ? parsed.lastSavedAt
        : now;

    // Safely migrate legacy saves (including old Real-Time mode saves) onto GameClock-only
    // WITHOUT refilling or wiping consumed quota or altering GameClock time.
    hydratedAiCore = migrateAndDeduplicateAiCore(
      hydratedAiCore,
      hydratedClock.simEpochMs,
      anchorRealNowMs
    );

    // Non-destructively migrate legacy API Pay-as-you-go accounts onto explicit prepaid balance tracking.
    const migratedAccounts = { ...hydratedAiCore.accounts };
    const migratedSubscriptions = { ...(hydratedAiCore.subscriptions ?? {}) };
    let accountsMigrated = false;
    for (const [accId, acc] of Object.entries(migratedAccounts)) {
      const sub = acc.subscriptionInstanceId
        ? migratedSubscriptions[acc.subscriptionInstanceId]
        : undefined;
      const planKey = sub?.planId ?? acc.planKey ?? acc.planId;
      const planDef = SUBSCRIPTION_PLAN_REGISTRY[planKey];
      if (planDef && planDef.billingModel === 'pay_as_you_go_api') {
        const defaultCredit = planDef.initialPrepaidCreditUsd ?? 150;
        const cap =
          planDef.defaultMonthlySpendingCapUsd ??
          acc.budget.monthlyBudgetUsd ??
          350;
        if (
          acc.budget.billingModel !== 'pay_as_you_go_api' ||
          typeof acc.budget.prepaidCreditBalanceUsd !== 'number'
        ) {
          migratedAccounts[accId] = {
            ...acc,
            budget: {
              ...acc.budget,
              billingModel: 'pay_as_you_go_api',
              monthlyBudgetUsd: cap,
              prepaidCreditBalanceUsd:
                typeof acc.budget.prepaidCreditBalanceUsd === 'number'
                  ? acc.budget.prepaidCreditBalanceUsd
                  : defaultCredit,
              totalPrepaidDepositedUsd:
                typeof acc.budget.totalPrepaidDepositedUsd === 'number'
                  ? acc.budget.totalPrepaidDepositedUsd
                  : defaultCredit,
              totalApiSpendUsd:
                typeof acc.budget.totalApiSpendUsd === 'number'
                  ? acc.budget.totalApiSpendUsd
                  : Math.round((acc.budget.spentThisPeriodUsd ?? 0) * 1000) / 1000,
              creditOveragesEnabled: Boolean(acc.budget.creditOveragesEnabled),
              totalOverageSpendUsd:
                typeof acc.budget.totalOverageSpendUsd === 'number'
                  ? acc.budget.totalOverageSpendUsd
                  : 0,
              autoRechargeEnabled: acc.budget.autoRechargeEnabled ?? false,
              autoRechargeThresholdUsd: acc.budget.autoRechargeThresholdUsd ?? 25,
              autoRechargeAmountUsd: acc.budget.autoRechargeAmountUsd ?? 100,
            },
          };
          accountsMigrated = true;
        }
        if (sub && sub.monthlyPrice !== planDef.monthlyPrice) {
          migratedSubscriptions[sub.id] = {
            ...sub,
            monthlyPrice: planDef.monthlyPrice,
          };
          accountsMigrated = true;
        }
      }
    }
    const ownedUpgrades = Array.isArray(parsed.ownedUpgrades)
      ? parsed.ownedUpgrades
      : [];
    const hydratedWorldStage =
      parsed.worldStage && WORLD_STAGES_BY_ID[parsed.worldStage]
        ? parsed.worldStage
        : inferWorldStageFromLegacySave(parsed.studioTier, ownedUpgrades);
    const hydratedStageSpec = getWorldStageSpec(hydratedWorldStage);
    const minWorldSlotCapacity = 1 + hydratedStageSpec.bonusAccountSlots;
    const baseSlots = hydratedAiCore.accountSlots ?? {
      currentCapacity: 1,
      upgradeTier: 0,
    };
    if (
      accountsMigrated ||
      (!parsed.worldStage && baseSlots.currentCapacity < minWorldSlotCapacity)
    ) {
      hydratedAiCore = {
        ...hydratedAiCore,
        accounts: migratedAccounts,
        subscriptions: migratedSubscriptions,
        accountSlots: {
          upgradeTier: baseSlots.upgradeTier,
          currentCapacity: parsed.worldStage
            ? baseSlots.currentCapacity
            : Math.max(baseSlots.currentCapacity, minWorldSlotCapacity),
        },
      };
    }

    const hydratedFactory = parsed.agentFactory
      ? {
          ...createInitialAgentFactoryState(),
          ...parsed.agentFactory,
          runs: Array.isArray(parsed.agentFactory.runs)
            ? parsed.agentFactory.runs
            : [],
        }
      : createInitialAgentFactoryState();

    const rawHydratedStudioProjects = Array.isArray(parsed.studioProjects)
      ? parsed.studioProjects.map((proj) => {
          const isGateWait = proj.activeGate !== null;
          const isAutoResetPause =
            proj.state === 'waiting_for_resources' &&
            Boolean(proj.pauseInfo) &&
            proj.waitingReason !== 'manual_account_selection' &&
            (proj.pauseInfo!.reason === 'quota_exhausted' ||
              proj.pauseInfo!.reason === 'monthly_quota_exhausted' ||
              proj.pauseInfo!.reason === 'insufficient_remaining_quota' ||
              proj.pauseInfo!.reason === 'rate_limited' ||
              proj.pauseInfo!.reason === 'concurrency_limit') &&
            (proj.consecutiveImmediatePauses ?? 0) < 2;
          return {
            ...proj,
            executionMode: 'guided' as const,
            waitingReason:
              proj.waitingReason ??
              (isAutoResetPause
                ? ('quota_reset' as const)
                : isGateWait
                ? ('human_approval' as const)
                : proj.pauseInfo
                ? ('manual_account_selection' as const)
                : null),
            pauseInfo: proj.pauseInfo
              ? {
                  ...proj.pauseInfo,
                  waitingForReset: isAutoResetPause
                    ? Boolean(proj.pauseInfo.waitingForReset)
                    : false,
                }
              : null,
          };
        })
      : [];

    // Deterministic, idempotent provider/account/plan/model migration & recovery check
    const providerValidated = migrateAndValidateProjectProviderReferences(
      rawHydratedStudioProjects,
      hydratedAiCore,
      hydratedClock.simEpochMs
    );

    // Reconcile orphaned reservations & stale pauseInfo numbers/blockers on load without silently switching accounts
    const loadQuotaNowMs = getEffectiveQuotaClockMs(
      hydratedAiCore,
      hydratedClock.simEpochMs
    );
    const loadReconciled = reconcileAndRecoverPausedProjects({
      projects: providerValidated.nextProjects,
      aiCore: hydratedAiCore,
      clock: hydratedClock,
      quotaNowMs: loadQuotaNowMs,
      autoResumeEligible: false,
    });
    hydratedAiCore = loadReconciled.nextAiCore;
    const hydratedStudioProjects = loadReconciled.nextProjects.map((proj) => ({
      ...proj,
      deliverableSummary: proj.deliverableSummary
        ? sanitizeLegacyBrandText(proj.deliverableSummary)
        : proj.deliverableSummary,
      timeline: Array.isArray(proj.timeline)
        ? proj.timeline.map((e) => ({
            ...e,
            resultSummary: e.resultSummary
              ? sanitizeLegacyBrandText(e.resultSummary)
              : e.resultSummary,
          }))
        : proj.timeline,
    }));
    const rawProductRegistry = Array.isArray(parsed.productRegistry)
      ? parsed.productRegistry
      : [];
    const hydratedProductRegistry = backfillProductsFromCompletedProjects(
      rawProductRegistry,
      hydratedStudioProjects,
      hydratedAiCore.ledger
    ).map((prod) => {
      const sanitizedVersions = Array.isArray(prod.versions)
        ? prod.versions.map((vh) => ({
            ...vh,
            deliveryNotes: vh.deliveryNotes
              ? sanitizeLegacyBrandText(vh.deliveryNotes)
              : vh.deliveryNotes,
          }))
        : prod.versions;
      const sanitizedStack = Array.isArray(prod.technologyStack)
        ? prod.technologyStack.map((s) => sanitizeLegacyBrandText(s))
        : prod.technologyStack;
      if (!prod.businessMetrics) {
        return {
          ...prod,
          versions: sanitizedVersions,
          technologyStack: sanitizedStack,
        };
      }
      const models = getActiveMonetizationModels(prod.businessMetrics);
      const cohorts = ensureSubscriptionCohorts(
        prod.businessMetrics,
        Math.max(1, prod.businessMetrics.daysLive || 1)
      );
      return {
        ...prod,
        versions: sanitizedVersions,
        technologyStack: sanitizedStack,
        businessMetrics: {
          ...prod.businessMetrics,
          monetizationModels: models,
          subscriptionCohorts: cohorts,
        },
      };
    });
    const rawDrafts = { ...(parsed.academy?.lessonDrafts ?? {}) };
    const rawProgress = parsed.academy?.lessonProgress ?? {};
    for (const [lid, prog] of Object.entries(rawProgress)) {
      if (prog && prog.completedAtSimMs != null) {
        delete rawDrafts[lid];
      }
    }
    const baseAcademy = createInitialAcademyState();
    const rawAcademy = parsed.academy
      ? {
          ...baseAcademy,
          ...parsed.academy,
          conceptMastery: parsed.academy.conceptMastery ?? {},
          lessonProgress: rawProgress,
          lessonDrafts: rawDrafts,
          recommendations: Array.isArray(parsed.academy.recommendations)
            ? parsed.academy.recommendations
            : [],
        }
      : baseAcademy;
    const hydratedAcademy = {
      ...rawAcademy,
      unlockedAiLevels: getUnlockedAiAcademyLevels(rawAcademy),
    };

    const hydratedVirtualStudioStage =
      parsed.virtualStudioStage && VIRTUAL_STUDIO_STAGES_BY_ID[parsed.virtualStudioStage]
        ? parsed.virtualStudioStage
        : inferVirtualStageFromLegacySave({
            worldStage: hydratedWorldStage,
            aiCore: hydratedAiCore,
            publishedProducts: Array.isArray(parsed.publishedProducts)
              ? parsed.publishedProducts
              : [],
            productRegistry: hydratedProductRegistry,
            reputation:
              typeof parsed.reputation === 'number'
                ? parsed.reputation
                : base.reputation,
          });

    const voMigrated = migrateVirtualOfficeToV2(
      parsed.virtualOffice,
      hydratedClock.simEpochMs
    );
    const rawAiFactory =
      typeof parsed.version === 'number' && parsed.version >= 13
        ? parsed.aiFactory
        : undefined;
    const hydratedAiFactory = normalizeAiFactoryHierarchy(rawAiFactory, {
      simEpochMs: hydratedClock.simEpochMs,
      fallbackOffice: voMigrated.office,
      productRegistry: hydratedProductRegistry,
      studioProjects: hydratedStudioProjects,
    });
    const activeStudioOffice =
      getActiveProductStudio(hydratedAiFactory)?.office ?? voMigrated.office;

    const hydratedMoney =
      typeof parsed.money === 'number'
        ? Math.round((parsed.money + voMigrated.creditCompensationUsd) * 100) / 100
        : base.money;

    const reconciledSkills = reconcileSkillProgressionOnLoad({
      skills: {
        ...base.skills,
        ...parsed.skills,
      },
      ledger: parsed.skillLedger,
      academy: hydratedAcademy,
      studioProjects: hydratedStudioProjects,
      simEpochMs: hydratedClock.simEpochMs,
      locale,
    });

    const migratedDifficulty = normalizeDifficulty(parsed.difficulty);
    const hydratedTotalDays =
      typeof parsed.calendar?.totalDaysElapsed === 'number'
        ? parsed.calendar.totalDaysElapsed
        : 0;
    const hydratedEconomy = normalizeWorldEconomyOnLoad(
      parsed.economy,
      migratedDifficulty,
      hydratedTotalDays
    );

    let hydrated: GameState = {
      ...base,
      ...parsed,
      version: GAME_VERSION,
      difficulty: migratedDifficulty,
      economy: hydratedEconomy,
      money: hydratedMoney,
      locale,
      studioName:
        typeof parsed.studioName === 'string' &&
        parsed.studioName.trim().length > 0 &&
        !isDefaultStudioName(parsed.studioName)
          ? parsed.studioName.trim()
          : getDict(locale).app.studioName,
      worldStage: hydratedWorldStage,
      activeSpace: parsed.activeSpace === 'virtual' ? 'virtual' : 'physical',
      virtualStudioStage: hydratedVirtualStudioStage,
      viewingPhysicalStage: parsed.viewingPhysicalStage ?? null,
      viewingVirtualStage: parsed.viewingVirtualStage ?? null,
      virtualOffice: activeStudioOffice,
      aiFactory: hydratedAiFactory,
      studioTier: parsed.studioTier ?? hydratedStageSpec.legacyStudioTier,
      aiCore: hydratedAiCore,
      gameClock: hydratedClock,
      agentFactory: hydratedFactory,
      studioProjects: hydratedStudioProjects,
      productRegistry: hydratedProductRegistry,
      marketingCampaigns: Array.isArray(parsed.marketingCampaigns)
        ? parsed.marketingCampaigns
        : [],
      productOperations: parsed.productOperations
        ? deduplicateBlockedOperationalTasks({
            ...createInitialProductOperationsState(),
            ...parsed.productOperations,
            teams: Array.isArray(parsed.productOperations.teams)
              ? parsed.productOperations.teams
              : [],
            assignments: Array.isArray(parsed.productOperations.assignments)
              ? parsed.productOperations.assignments
              : [],
            tasks: Array.isArray(parsed.productOperations.tasks)
              ? parsed.productOperations.tasks
              : [],
            campaigns: Array.isArray(parsed.productOperations.campaigns)
              ? parsed.productOperations.campaigns
              : [],
            reports: Array.isArray(parsed.productOperations.reports)
              ? parsed.productOperations.reports
              : [],
            nextSeq:
              typeof parsed.productOperations.nextSeq === 'number'
                ? parsed.productOperations.nextSeq
                : 1,
          })
        : createInitialProductOperationsState(),
      companyChat: normalizeCompanyChatState(parsed.companyChat),
      financialLedger: normalizeFinancialLedger(parsed.financialLedger, hydratedMoney),
      financialDistress: normalizeFinancialDistressOnLoad(
        parsed.financialDistress,
        hydratedMoney,
        hydratedClock.simEpochMs
      ),
      pendingDailySummary: parsed.pendingDailySummary ?? null,
      academy: hydratedAcademy,
      calendar: {
        ...base.calendar,
        ...parsed.calendar,
        lastDailyResetDayKey:
          parsed.calendar.lastDailyResetDayKey ??
          getDailyResetDayKey(hydratedClock.simEpochMs, BALANCE.dailyResetHour),
        dailyActivityCounts: parsed.calendar.dailyActivityCounts ?? {},
      },
      skills: reconciledSkills.nextSkills,
      skillLedger: reconciledSkills.nextLedger,
      ideas:
        Array.isArray(parsed.ideas) && parsed.ideas.length > 0
          ? parsed.ideas
          : STARTER_IDEAS.map((i) => ({ ...i })),
      activeProject: normalizeActiveProject(parsed.activeProject),
      publishedProducts: Array.isArray(parsed.publishedProducts)
        ? parsed.publishedProducts
        : [],
      completedProjects: Array.isArray(parsed.completedProjects)
        ? parsed.completedProjects
        : [],
      ownedUpgrades: Array.isArray(parsed.ownedUpgrades)
        ? parsed.ownedUpgrades
        : [],
      completedCourseIds: Array.isArray(parsed.completedCourseIds)
        ? parsed.completedCourseIds
        : [],
      activityLog: Array.isArray(parsed.activityLog)
        ? (() => {
            const seen = new Set<string>();
            return parsed.activityLog.map((entry, idx) => {
              const baseId =
                typeof entry?.id === 'string' && entry.id.length > 0
                  ? entry.id
                  : `log_${entry?.timestamp ?? now}_${idx}`;
              let uniqueId = baseId;
              let suffix = 1;
              while (seen.has(uniqueId)) {
                uniqueId = `${baseId}_${suffix++}`;
              }
              seen.add(uniqueId);
              return uniqueId === entry.id ? entry : { ...entry, id: uniqueId };
            });
          })()
        : base.activityLog,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    };

    // GameClock-only persistence: DO NOT silently advance GameClock or alter quota/energy
    // based on computer wall-clock elapsed time across restarts.
    hydrated = {
      ...hydrated,
      lastSavedAt: now,
      gameClock: {
        ...hydrated.gameClock,
        lastRealTickMs: now,
      },
    };
    hydrated = normalizeDemoStateOnLoad(hydrated);

    return {
      state: hydrated,
      offlineSummary: null,
    };
  } catch {
    return { state: createInitialState(now, DEFAULT_LOCALE), offlineSummary: null };
  }
}

export function loadGameState(now = Date.now()): {
  state: GameState;
  offlineSummary: OfflineSummary | null;
} {
  if (typeof window === 'undefined') {
    return { state: createInitialState(now, DEFAULT_LOCALE), offlineSummary: null };
  }
  try {
    // 1. Prefer durable Windows AppData file storage when running inside Electron Desktop
    if (window.desktopStorage) {
      const desktopRaw = window.desktopStorage.readSave();
      if (desktopRaw && validateSerializedGameState(desktopRaw)) {
        return parseAndApplyOffline(desktopRaw, now);
      }
    }

    if (window.localStorage) {
      const rawV2 = window.localStorage.getItem(getStorageKey(SAVE_STORAGE_KEY));
      if (rawV2 && validateSerializedGameState(rawV2)) {
        const res = parseAndApplyOffline(rawV2, now);
        // Migrate existing localStorage save cleanly into durable AppData storage
        if (window.desktopStorage) {
          saveGameState(res.state, now);
        }
        return res;
      }

      // Automatic backup recovery if primary save was missing or corrupted
      const rawBak = window.localStorage.getItem(getStorageKey(SAVE_BACKUP_KEY));
      if (rawBak && validateSerializedGameState(rawBak)) {
        const res = parseAndApplyOffline(rawBak, now);
        // Heal primary storage atomically with validated backup
        try {
          window.localStorage.setItem(getStorageKey(SAVE_STORAGE_KEY), rawBak);
        } catch {
          // Ignore quota error
        }
        if (window.desktopStorage) {
          saveGameState(res.state, now);
        }
        return res;
      }

      const rawV1 = window.localStorage.getItem(getStorageKey(LEGACY_SAVE_KEY));
      if (rawV1) {
        const migrated = migrateLegacyV1Save(rawV1, now);
        if (migrated) {
          saveGameState(migrated, now);
          return { state: migrated, offlineSummary: null };
        }
      }
    }
    return { state: createInitialState(now, DEFAULT_LOCALE), offlineSummary: null };
  } catch {
    return { state: createInitialState(now, DEFAULT_LOCALE), offlineSummary: null };
  }
}
