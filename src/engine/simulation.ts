import {
  archiveModelInCore,
  keepDeprecatedModelInCore,
  restoreModelInCore,
} from '../core/ai/modelLifecycle';
import {
  DEMO_MAX_CONCURRENT_PROJECTS,
  DEMO_MAX_LAUNCHED_PRODUCTS,
  DEMO_UNAVAILABLE_LABEL,
  createInitialDemoState,
  getDemoActiveProjectCount,
  getDemoLaunchesCompleted,
  getEffectiveJobBasePay,
  getEffectiveStartingMoney,
  getEffectiveWeeklyExpenses,
  isDemoCategoryAllowed,
  isDemoEdition,
  isDemoLessonAllowed,
  isDemoModelAllowed,
  isDemoProviderAllowed,
  isDemoWorldStageAllowed,
} from '../core/demo';
import {
  type BankTierId,
  type DifficultyId,
  type InterestRateType,
  type LoanProductType,
  type MarketResearchDepth,
  buildCompletedMarketResearchReport,
  calculateResearchCostAndDuration,
  createInitialWorldEconomy,
  ensureOrFindMarketCell,
  evaluateHardModeGate,
  evaluateLoanUnderwriting,
  getEffectiveDifficultyStartingMoney,
  investInMarketDevelopment,
  makeMarketId,
  meetsResearchDepthRequirement,
  normalizeDifficulty,
  normalizeWorldEconomyOnLoad,
  originateLoan,
  processDailyBankingTick,
  processDailyNewsTick,
  processDailyTaxTick,
  recordMarketShareHistorySnapshot,
  repayLoanPrincipal,
  resolveDefaultMarketForCategory,
  resolveTaxonomyMarketModifiers,
  simulateDailyMarketTick,
  validateResearchReportIntegrity,
} from '../core/economy';
import { BALANCE } from '../config/balance';
import {
  ACADEMY_LESSONS,
  ACADEMY_QUESTIONS,
  COMPETENCY_BY_ID,
  completeAcademyLesson,
  computeAcademyGameplayModifiers,
  createInitialAcademyState,
  evaluateMarketingCampaignCompetency,
  evaluatePlayerCompetencies,
  evaluateProjectSetupCompetencies,
  evaluateUpgradeCompetencies,
  recommendLessonForMistake,
  recordPracticalConceptApplication,
  saveLessonDraftProgress,
  submitAcademyAnswer,
} from '../core/academy';
import type {
  LearningRecommendation,
  QuizSubmissionEvaluation,
} from '../core/academy/types';
import {
  type PlayerFacingErrorMessage,
  type StructuredValidationIssue,
  resolvePlayerFacingError,
  sanitizeErrorForPlayer,
} from '../core/errors';
import {
  createInitialAgentFactoryState,
  processCompletedDelegationActivity,
  startDelegationContract,
} from '../core/agents';
import {
  type AiFactoryHierarchyState,
  type AiFactoryViewLevel,
  DEPARTMENT_REQUIREMENTS_BY_ID,
  type FloorMaterialStyle,
  OFFICE_ITEMS_BY_ID,
  type VirtualDepartmentId,
  type VirtualOfficeState,
  type WallEdgeKind,
  type WallEdgeOrientation,
  type WallMaterialStyle,
  applyOfficeTemplate,
  assignProductWorkArea,
  assignRoomFunction,
  createCustomIndustryDivision,
  createFreeformRoom,
  createInitialAiFactoryHierarchy,
  createInitialVirtualOfficeState,
  demolishFreeformRoom,
  expandBuildablePlot,
  getActiveProductStudio,
  getOrCreateProductStudio,
  mergeFreeformRooms,
  moveOrRotateOfficeObject,
  normalizeAiFactoryHierarchy,
  normalizeVirtualOfficeState,
  paintRoomFloor,
  placeOfficeObject,
  promoteProjectStudioToProduct,
  reassignProductToIndustry,
  redoVirtualOffice,
  removeOfficeObject,
  removeProductWorkArea,
  renameCustomIndustryDivision,
  resizeFreeformRoom,
  restyleFreeformRoom,
  setWallEdgeFeature,
  splitFreeformRoom,
  undoVirtualOffice,
  updateStudioOfficeInHierarchy,
} from '../core/office';
import {
  type ActivateOperationsTeamConfig,
  type OperationalAgentRole,
  type ProductOperationsState,
  type ProductOperationsTeam,
  activateProductOperationsTeam,
  applyProductMarketingSpendDeltas,
  completeOperationalTask,
  createInitialProductOperationsState,
  dispatchReadyOperationalTasks,
  planOperationsWorkflowCycle,
  resetOperationsPeriodSpendIfNeeded,
  setOperationalAgentEnabled,
  updateProductOperationsConfig,
} from '../core/operations';
import {
  createInitialFinancialDistressState,
  dismissFinancialDistressWarningForToday,
  normalizeFinancialLedger,
  reconcileFinancialDistress,
  recordCanonicalFinancialEvent,
  roundUsd,
  summarizeDayTransactions,
} from '../core/finance';
import {
  type BossInstruction,
  appendMessagesToChatGroup,
  buildBossAckMessages,
  createAgentMessage,
  createBossChatMessage,
  createInitialCompanyChatState,
  ensureProductChatGroup,
  generateProductAgentProposals,
  getChatGroupIdForProduct,
  interpretBossInstruction,
  normalizeCompanyChatState,
  resolveStudioTargetEntities,
  syncCompanyChatWithSimulation,
} from '../core/chat';
import {
  applyMarketingCampaignToProduct,
  applyUserCohortReviewsToProduct,
  archiveProductInRegistry,
  evaluateRedundantUpgradeGuard,
  getDefaultMonetizationForCategory,
  getEffectiveVersionReviewRating,
  registerDeliveredProductFromProject,
  rollbackProductVersionInRegistry,
  simulateProductBusinessDay,
  validateMonetizationCombination,
} from '../core/products';
import type {
  ProductBusinessStrategyPatch,
  ProductMonetizationModel,
  ProductRecord,
  UpgradeImprovementCategory,
} from '../core/products';
import {
  DEFAULT_ACCOUNT_ID,
  ROUTER_UNLOCK_COST,
  addBonusWeeklyTokens,
  addPurchasedAccount,
  computeExtraAccountsWeeklyCost,
  createDefaultAiCoreState,
  deactivateAndRemoveAccount,
  getAccountCanonicalStatus,
  getAccountDisplayName,
  getActiveSubscriptions,
  getEarliestUpcomingQuotaResetMs,
  getEarliestUpcomingSubscriptionBillingMs,
  getEffectiveQuotaClockMs,
  getModelDisplayName,
  getPlanDisplayName,
  getProviderDisplayName,
  getSelectableModelsForSubscription,
  isRouterAutomatic,
  processApiAutoRecharges,
  processDueSubscriptionRenewals,
  purchaseProviderSubscription,
  reconcileAllPools,
  refreshAndReconcileAccountState,
  renameAiAccount,
  renewOrUpgradeSubscription,
  selectAndExecuteRoute,
  selectModelForSubscription,
  splitCreditAndOverage,
  SUBSCRIPTION_PLAN_REGISTRY,
  setAccountPriority,
  setAccountRoutingEnabled,
  setAiCoreTimeZone,
  setRouterEnabled,
  setRouterFallbackOrder,
  setRouterPreferSameProvider,
  setRoutingStrategy,
  setSubscriptionAutoRenew,
  syncAccountWithPlan,
  topUpApiAccountCredits,
  unlockRouter,
  updateApiAccountBillingSettings,
  upgradeAccountSlotCapacity,
} from '../core/ai';
import type {
  AiCoreState,
  CoreModelSpec,
  PromptPayload,
  RoutingStrategy,
  TaskCategory,
} from '../core/ai/types';
import {
  type ProjectPreflightResult,
  type RouterSwitchEvent,
  ProjectSetupConfig,
  buildFallbackPauseInfoForProject,
  cancelStudioProject,
  computeUpgradeEstimatePreview,
  createAndStartStudioProject,
  createProviderAssignmentSnapshot,
  evaluateProjectPreflight,
  interruptActiveStreamsForProject,
  processCompletedProjectActivity,
  progressActiveProjectTokenStreams,
  reconcileAndRecoverPausedProjects,
  resumeWaitingProjectsOnQuotaReset,
  setProjectWaitForQuotaReset,
  submitHumanGateDecisionOnProject,
  switchProjectAccount,
  syncLiveProjectWorkspaceActivity,
} from '../core/projects';
import { getProviderRecoveryCopy } from '../i18n/providerRecoveryCopy';
import {
  ONE_MINUTE_MS,
  ScheduledActivity,
  computeRealDeltaSimMs,
  createInitialGameClock,
  getDailyResetDayKey,
  getNextDailyResetMs,
  hasActivePlayerActivity,
  scheduleActivity,
  setClockSpeed,
  simClockToCalendarView,
  stepGameClockChronologically,
  toggleClockPause,
} from '../core/clock';
import type { GameSpeedMultiplier } from '../core/clock';
import { AI_AGENTS } from '../data/agents';
import { AI_PLANS } from '../data/aiPlans';
import { DEV_APPROACHES } from '../data/approaches';
import { DISTRIBUTION_CHANNELS } from '../data/channels';
import { COURSES_BY_ID } from '../data/courses';
import { MVP_SCOPES, STARTER_IDEAS } from '../data/ideas';
import { INCIDENT_TEMPLATES } from '../data/incidents';
import { JOBS_BY_ID } from '../data/jobs';
import { MARKETING_CAMPAIGNS_BY_ID } from '../data/marketing';
import { SKILL_ORDER } from '../data/skills';
import {
  evaluateVirtualStageUnlock,
  evaluateWorldStageUnlock,
  getVirtualStageSpec,
  getWorldGameplayBonuses,
  WORLD_STAGES,
  getWorldStageSpec,
} from '../data/worldProgression';
import { UPGRADES_BY_ID } from '../data/upgrades';
import {
  DEFAULT_LOCALE,
  getDict,
  interpolate,
  isDefaultStudioName,
  isVietnameseLocale,
  normalizeLocale,
} from '../i18n';
import {
  formatCurrency,
  formatHours,
  formatWeekday,
} from '../i18n/format';
import {
  computeStudioProjectDeliveryXp,
  computeStudioProjectStageXp,
  createInitialSkillLedger,
  formatSkillXpSummary,
  recordSkillXpRewards,
} from '../core/skills';
import { Locale } from '../i18n/types';
import {
  AIPlanId,
  ActivePersonalProject,
  ActiveSpaceMode,
  AgentId,
  ApproachId,
  DevIncident,
  DistributionChannelId,
  GameState,
  MarketingCampaignRecord,
  MvpScopeId,
  ProjectStage,
  PublishedProduct,
  SkillId,
  SkillProgressionLedger,
  SkillState,
  SkillXpSourceSystem,
  StudioTier,
  ToastMessage,
  UpgradeId,
  VirtualStudioStageId,
  WorldStageId,
} from '../types/game';
import {
  addSkillXp,
  clamp,
  computeIncidentProbability,
  computeMarketingAcquisition,
  computeQuotaBurnPerSprint,
  computeRequirementsClarity,
  computeWeeklyLivingExpenses,
  evaluateProductQuality,
  getStageRequiredHours,
  simulateProductDay,
} from './formulas';

export const GAME_VERSION = 15;

export interface ActionResult {
  state: GameState;
  toast?: ToastMessage;
  error?: string;
  errorCode?: string;
  validationIssue?: StructuredValidationIssue;
  validationIssues?: StructuredValidationIssue[];
  errorDetails?: PlayerFacingErrorMessage;
  needsModelSelection?: boolean;
  compatibleModels?: CoreModelSpec[];
}

function failAction(
  state: GameState,
  input: string | StructuredValidationIssue | StructuredValidationIssue[],
  extra?: Partial<Omit<ActionResult, 'state'>>
): ActionResult {
  const issues = Array.isArray(input)
    ? input
    : typeof input === 'string'
    ? undefined
    : [input];
  const primary: string | StructuredValidationIssue | undefined =
    typeof input === 'string' ? input : issues?.[0];
  const details =
    typeof primary === 'string'
      ? sanitizeErrorForPlayer(primary, state.locale)
      : primary
      ? resolvePlayerFacingError(primary, state.locale)
      : sanitizeErrorForPlayer('unknown_error', state.locale);
  return {
    state,
    error: details.fullMessage,
    errorCode: details.code,
    validationIssue: issues?.[0] ?? details.issue,
    validationIssues: issues,
    errorDetails: details,
    ...extra,
  };
}

function runGameAiRequest(
  state: GameState,
  params: {
    accountId?: string | null;
    modelId: string;
    taskCategory?: TaskCategory;
    requestType: string;
    projectId?: string | null;
    agentId?: string | null;
    payload: PromptPayload;
    desiredOutputTokens: number;
    cachedFraction?: number;
    durationMs?: number;
  },
  now: number
): { ok: true; nextCore: AiCoreState } | { ok: false; error: string } {
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  const routerActive = Boolean(
    state.aiCore.router?.unlocked && state.aiCore.router?.enabled
  );
  const res = selectAndExecuteRoute(
    state.aiCore,
    {
      modelOrAlias: params.modelId,
      preferredAccountId: params.accountId ?? undefined,
      strictAccountLock: Boolean(params.accountId && !routerActive),
      taskCategory: params.taskCategory ?? 'general',
      requestType: params.requestType,
      projectId: params.projectId ?? null,
      agentId: params.agentId ?? null,
      payload: params.payload,
      desiredOutputTokens: params.desiredOutputTokens,
      cachedFraction: params.cachedFraction ?? 0.25,
      durationMs: params.durationMs ?? 600,
    },
    quotaNowMs
  );

  if (!res.accepted) {
    const d = getDict(state.locale);
    const reason = res.rejectionReason ?? 'subscription_inactive';
    return {
      ok: false,
      error: (d.aiCore.rejections as Record<string, string>)[reason] ?? d.errors.needStarterPlanFirst,
    };
  }
  return { ok: true, nextCore: res.core };
}

export function tickAiCoreQuotas(state: GameState, now = Date.now()): GameState {
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  const nextCore = reconcileAllPools(state.aiCore, quotaNowMs);
  return { ...state, aiCore: nextCore };
}

export function changeAiCoreTimeZone(
  state: GameState,
  timeZone: string,
  now = Date.now()
): GameState {
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  return {
    ...state,
    aiCore: setAiCoreTimeZone(state.aiCore, timeZone, quotaNowMs),
  };
}

function makeStarterSkills(): Record<SkillId, SkillState> {
  const lv = BALANCE.startingSkillLevel;
  return {
    design: { level: lv, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
    technical: { level: lv, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
    product: { level: lv, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
    business: { level: lv, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
    ai: { level: lv, xp: 0, totalXpFromProjects: 0, totalXpFromCourses: 0 },
  };
}

export function createInitialState(
  now = Date.now(),
  locale: Locale = DEFAULT_LOCALE,
  difficulty: DifficultyId = 'normal'
): GameState {
  const normDifficulty = normalizeDifficulty(difficulty);
  const d = getDict(locale);
  const startMoney = isDemoEdition()
    ? getEffectiveStartingMoney()
    : getEffectiveDifficultyStartingMoney(getEffectiveStartingMoney(), normDifficulty);
  const weeklyExp = getEffectiveWeeklyExpenses();
  const weeklyTotal =
    weeklyExp.rent + weeklyExp.food + weeklyExp.internet + weeklyExp.equipment;
  const initLog =
    isVietnameseLocale(locale)
      ? `Tuần 1, Thứ 2 (01/06/2026): Khởi đầu với ${formatCurrency(startMoney, locale)}, chưa có gói AI và sắp đến hạn ${formatCurrency(weeklyTotal, locale)} chi phí tuần. Hãy làm việc thêm để đăng ký gói AI!`
      : `Week 1, Mon (01/06/2026): Started with ${formatCurrency(startMoney, locale)}, no AI plan, and ${formatCurrency(weeklyTotal, locale)}/wk bills ahead. Work shifts to subscribe to AI!`;

    const gameClock = createInitialGameClock(now);
    const aiCore = createDefaultAiCoreState(gameClock.simEpochMs, 'none');
    const initialOffice = createInitialVirtualOfficeState(gameClock.simEpochMs);

    return {
    version: GAME_VERSION,
    difficulty: normDifficulty,
    economy: createInitialWorldEconomy(normDifficulty),
    locale,
    studioName: d.app.studioName,
    money: startMoney,
    reputation: BALANCE.startingReputation,
    studioTier: 'struggling_indie',
    worldStage: 'stage_0_rented_room',
    activeSpace: 'physical',
    virtualStudioStage: 'virtual_stage_0_command_pod',
    viewingPhysicalStage: null,
    viewingVirtualStage: null,
    virtualOffice: initialOffice,
    aiFactory: createInitialAiFactoryHierarchy(gameClock.simEpochMs, initialOffice),
    calendar: {
      week: 1,
      dayOfWeek: 1,
      hoursRemaining: BALANCE.hoursPerDay,
      energy: BALANCE.maxEnergy,
      totalDaysElapsed: 0,
      lastDailyResetDayKey: getDailyResetDayKey(
        gameClock.simEpochMs,
        BALANCE.dailyResetHour
      ),
      dailyActivityCounts: {},
    },
    aiPlanId: 'none',
    weeklyQuotaRemaining: 0,
    weeklyQuotaMax: 0,
    aiCore,
    gameClock,
    ...(isDemoEdition() ? { demoState: createInitialDemoState() } : {}),
    agentFactory: createInitialAgentFactoryState(),
    studioProjects: [],
    productRegistry: [],
    marketingCampaigns: [],
    productOperations: createInitialProductOperationsState(),
    companyChat: createInitialCompanyChatState(),
    financialDistress: createInitialFinancialDistressState(),
    academy: createInitialAcademyState(),
    skills: makeStarterSkills(),
    skillLedger: createInitialSkillLedger(gameClock.simEpochMs),
    ideas: STARTER_IDEAS.map((i) => ({ ...i })),
    activeProject: null,
    activeCourse: null,
    publishedProducts: [],
    completedProjects: [],
    ownedUpgrades: [],
    completedCourseIds: [],
    soundEnabled: true,
    totalJobsCompleted: 0,
    totalDaysWorked: 0,
    totalPassiveEarned: 0,
    lastWeeklyExpensesPaid: 0,
    lastSavedAt: now,
    activityLog: [
      {
        id: 'log_init',
        timestamp: now,
        text: initLog,
        tone: 'info',
      },
    ],
    nextIdCounter: 100,
  };
}

let activityLogSeq = 0;

function appendLog(
  state: GameState,
  text: string,
  tone: 'info' | 'success' | 'warning' = 'info',
  now = Date.now()
): GameState['activityLog'] {
  activityLogSeq += 1;
  const existingIds = new Set(state.activityLog.map((e) => e.id));
  let id = `log_${now}_${state.nextIdCounter}_${activityLogSeq}`;
  while (existingIds.has(id)) {
    activityLogSeq += 1;
    id = `log_${now}_${state.nextIdCounter}_${activityLogSeq}`;
  }
  const entry = {
    id,
    timestamp: now,
    text,
    tone,
  };
  return [entry, ...state.activityLog].slice(0, 30);
}

function grantSkills(
  skills: Record<SkillId, SkillState>,
  grants: Partial<Record<SkillId, number>>,
  source: 'project' | 'course',
  locale: Locale
): { nextSkills: Record<SkillId, SkillState>; levelUps: string[] } {
  const d = getDict(locale);
  const nextSkills = { ...skills };
  const levelUps: string[] = [];

  for (const skillId of SKILL_ORDER) {
    const amount = grants[skillId];
    if (amount && amount > 0) {
      const { nextSkill, levelsGained } = addSkillXp(nextSkills[skillId], amount, source);
      nextSkills[skillId] = nextSkill;
      if (levelsGained > 0) {
        levelUps.push(`${d.skills[skillId].shortName} Lv.${nextSkill.level}`);
      }
    }
  }
  return { nextSkills, levelUps };
}

function grantSkillRewardsWithLedger(
  state: GameState,
  params: {
    eventKeyPrefix: string;
    grants: Partial<Record<SkillId, number>>;
    bucket: 'project' | 'course';
    sourceSystem: SkillXpSourceSystem;
    sourceActivityId: string;
    labelEn: string;
    labelVi: string;
    projectId?: string;
    productId?: string;
    dailyCapKey?: string;
    dailyCapMaxXpPerSkill?: number;
  }
): {
  nextSkills: Record<SkillId, SkillState>;
  nextLedger: SkillProgressionLedger;
  grantedBySkill: Partial<Record<SkillId, number>>;
  totalGranted: number;
  levelUps: string[];
} {
  return recordSkillXpRewards({
    skills: state.skills,
    ledger: state.skillLedger,
    eventKeyPrefix: params.eventKeyPrefix,
    grants: params.grants,
    bucket: params.bucket,
    sourceSystem: params.sourceSystem,
    sourceActivityId: params.sourceActivityId,
    simEpochMs: state.gameClock.simEpochMs,
    labelEn: params.labelEn,
    labelVi: params.labelVi,
    locale: state.locale,
    projectId: params.projectId,
    productId: params.productId,
    dailyCapKey: params.dailyCapKey,
    dailyCapMaxXpPerSkill: params.dailyCapMaxXpPerSkill,
  });
}

function computeStudioTier(state: GameState): StudioTier {
  if (state.ownedUpgrades.includes('micro_studio')) return 'micro_studio';
  if (state.publishedProducts.length >= 1 && state.reputation >= 8) {
    return 'indie_maker';
  }
  if (state.reputation >= 5 || state.totalJobsCompleted >= 3) {
    return 'freelance_dev';
  }
  return 'struggling_indie';
}

export function setLocale(state: GameState, locale: Locale): GameState {
  const normalized = normalizeLocale(locale);
  const d = getDict(normalized);
  return {
    ...state,
    locale: normalized,
    studioName: isDefaultStudioName(state.studioName) ? d.app.studioName : state.studioName,
  };
}

// ---------------------------------------------------------------------------
// 1. LIFE SIMULATION: JOBS, REST, CALENDAR, WEEKLY BILLS & AI PLANS
// ---------------------------------------------------------------------------

export function doJob(state: GameState, jobId: string, now = Date.now()): ActionResult {
  const d = getDict(state.locale);
  const job = JOBS_BY_ID[jobId];
  if (!job) return { state, error: d.errors.jobNotFound };

  if (job.requiredReputation && state.reputation < job.requiredReputation) {
    return {
      state,
      error: interpolate(d.errors.needRep, {
        rep: job.requiredReputation,
        cur: state.reputation,
      }),
    };
  }
  if (job.requiredSkills) {
    for (const [sk, reqLv] of Object.entries(job.requiredSkills)) {
      const id = sk as SkillId;
      if (state.skills[id].level < (reqLv ?? 0)) {
        return {
          state,
          error: interpolate(d.errors.needSkill, {
            skill: d.skills[id].shortName,
            lv: reqLv ?? 0,
          }),
        };
      }
    }
  }
  if (state.calendar.hoursRemaining < job.hoursCost) {
    return {
      state,
      error: interpolate(d.errors.needHours, { h: job.hoursCost }),
    };
  }
  if (state.calendar.energy < job.energyCost) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: job.energyCost,
      }),
    };
  }

  const tierBonus =
    state.studioTier === 'micro_studio' && job.category === 'freelance' ? 1.15 : 1.0;
  const pay = Math.round(getEffectiveJobBasePay(job.basePay) * tierBonus);
  const jobTitle =
    d.catalogs.jobs[job.id as keyof typeof d.catalogs.jobs]?.title ?? job.title;

  const { nextSkills, levelUps } = grantSkills(
    state.skills,
    job.xpGrants,
    'project',
    state.locale
  );
  const nextStateBase: GameState = {
    ...state,
    money: Math.round((state.money + pay) * 100) / 100,
    reputation: state.reputation + job.reputationGain,
    skills: nextSkills,
    totalJobsCompleted: state.totalJobsCompleted + 1,
    totalDaysWorked: state.totalDaysWorked + 1,
    calendar: {
      ...state.calendar,
      hoursRemaining: state.calendar.hoursRemaining - job.hoursCost,
      energy: Math.max(0, state.calendar.energy - job.energyCost),
    },
    nextIdCounter: state.nextIdCounter + 1,
  };

  const studioTier = computeStudioTier(nextStateBase);
  const lvNote = levelUps.length > 0 ? ` (${levelUps.join(', ')})` : '';
  const payFmt = formatCurrency(pay, state.locale);

  return {
    state: {
      ...nextStateBase,
      studioTier,
      activityLog: appendLog(
        nextStateBase,
        `${jobTitle} (-${formatHours(job.hoursCost, state.locale)}) -> +${payFmt}${lvNote}`,
        'success',
        now
      ),
    },
    toast: {
      id: `toast_job_${now}_${state.nextIdCounter}`,
      title: interpolate(d.toasts.jobEarnedTitle, { pay: payFmt }),
      detail: `${jobTitle}${lvNote}`,
      tone: 'success',
    },
  };
}

export function restShort(state: GameState, now = Date.now()): ActionResult {
  const d = getDict(state.locale);
  if (state.calendar.hoursRemaining < BALANCE.restHours) {
    return {
      state,
      error: interpolate(d.errors.needHours, { h: BALANCE.restHours }),
    };
  }
  if (state.calendar.energy >= BALANCE.maxEnergy) {
    return { state, error: d.errors.alreadyFullEnergy };
  }

  const nextEnergy = Math.min(
    BALANCE.maxEnergy,
    state.calendar.energy + BALANCE.restEnergyGain
  );
  return {
    state: {
      ...state,
      calendar: {
        ...state.calendar,
        hoursRemaining: state.calendar.hoursRemaining - BALANCE.restHours,
        energy: nextEnergy,
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Nghỉ ngơi ${BALANCE.restHours} giờ (Năng lượng -> ${nextEnergy}/100).`
          : `Rested for ${BALANCE.restHours}h (Energy -> ${nextEnergy}/100).`,
        'info',
        now
      ),
    },
  };
}

/**
 * Authoritative working-hours check driven strictly by GameClock (`simEpochMs`).
 * New jobs can be accepted from 06:00 through 21:59; starting at 22:00 (10:00 PM) and later,
 * new shifts are blocked until morning. Active shifts started before 22:00 continue normally.
 */
export function isWorkAcceptanceOpenAt(simEpochMs: number): {
  open: boolean;
  hour: number;
  minute: number;
  cutoffHour: number;
  openHour: number;
  reasonVi: string;
  reasonEn: string;
} {
  const cal = simClockToCalendarView(simEpochMs);
  const open = cal.hourOfDay >= 6 && cal.hourOfDay < 22;
  return {
    open,
    hour: cal.hourOfDay,
    minute: cal.minuteOfHour,
    cutoffHour: 22,
    openHour: 6,
    reasonVi:
      'Đã quá 22:00 — không thể nhận công việc mới sau 22:00. Hãy đi ngủ để hồi phục năng lượng và làm việc từ 06:00 sáng mai.',
    reasonEn:
      'After 22:00 — new jobs cannot be accepted at or after 22:00. Sleep to recover and resume accepting shifts from 06:00 AM.',
  };
}

/**
 * Starts a timed work shift on the authoritative GameClock.
 * Hours & energy are reserved immediately; wages/XP settle chronologically when the shift completes.
 */
export function startWorkShiftAction(
  state: GameState,
  jobId: string,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  const job = JOBS_BY_ID[jobId];
  if (!job) return { state, error: d.errors.jobNotFound };

  const workHours = isWorkAcceptanceOpenAt(state.gameClock.simEpochMs);
  if (!workHours.open) {
    return {
      state,
      error: isVietnameseLocale(state.locale) ? workHours.reasonVi : workHours.reasonEn,
    };
  }

  if (hasActivePlayerActivity(state.gameClock)) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? 'Bạn đang bận một hoạt động khác. Chờ hoàn tất trước khi nhận ca mới.'
          : 'Another player activity is already running on the clock.',
    };
  }
  if (job.requiredReputation && state.reputation < job.requiredReputation) {
    return {
      state,
      error: interpolate(d.errors.needRep, {
        rep: job.requiredReputation,
        cur: state.reputation,
      }),
    };
  }
  if (state.calendar.hoursRemaining < job.hoursCost) {
    return {
      state,
      error: interpolate(d.errors.needHours, { h: job.hoursCost }),
    };
  }
  if (state.calendar.energy < job.energyCost) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: job.energyCost,
      }),
    };
  }

  const jobTitle =
    d.catalogs.jobs[job.id as keyof typeof d.catalogs.jobs]?.title ?? job.title;
  const locationMode = job.locationMode ?? 'home';
  const sched = scheduleActivity(state.gameClock, {
    type: 'work_shift',
    lane: 'player',
    title: jobTitle,
    durationSimMinutes: Math.max(30, Math.round(job.hoursCost * 60)),
    payload: { jobId, locationMode },
  });
  if (!sched.ok) {
    return failAction(state, sched.reason);
  }

  const nextState: GameState = {
    ...state,
    gameClock: sched.clock,
    calendar: {
      ...state.calendar,
      hoursRemaining: Math.max(
        0,
        Math.round((state.calendar.hoursRemaining - job.hoursCost) * 100) / 100
      ),
      energy: Math.max(0, state.calendar.energy - job.energyCost),
    },
    nextIdCounter: state.nextIdCounter + 1,
    activityLog: appendLog(
      state,
      isVietnameseLocale(state.locale)
        ? `Bắt đầu ca làm "${jobTitle}" (${formatHours(job.hoursCost, state.locale)} trên đồng hồ).`
        : `Started shift "${jobTitle}" (${formatHours(job.hoursCost, state.locale)} on clock).`,
      'info',
      now
    ),
  };
  return { state: nextState };
}

function completeWorkShiftActivity(
  state: GameState,
  activity: ScheduledActivity,
  now: number
): { nextState: GameState; toast?: ToastMessage } {
  const jobId = String(activity.payload.jobId ?? '');
  const job = JOBS_BY_ID[jobId];
  if (!job) return { nextState: state };
  const d = getDict(state.locale);
  const tierBonus =
    state.studioTier === 'micro_studio' && job.category === 'freelance' ? 1.15 : 1.0;
  const pay = Math.round(getEffectiveJobBasePay(job.basePay) * tierBonus);
  const jobTitle =
    d.catalogs.jobs[job.id as keyof typeof d.catalogs.jobs]?.title ?? job.title;
  const { nextSkills, levelUps } = grantSkills(
    state.skills,
    job.xpGrants,
    'project',
    state.locale
  );
  const lvNote = levelUps.length > 0 ? ` (${levelUps.join(', ')})` : '';
  const payFmt = formatCurrency(pay, state.locale);
  const workCharge = recordCanonicalFinancialEvent({
    moneyUsd: state.money,
    ledger: state.financialLedger,
    eventKey: `work_${activity.id}`,
    timestampSimMs: state.gameClock.simEpochMs,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
    type: 'income',
    category: 'work_income',
    amountUsd: pay,
    descriptionEn: `Completed job: ${job.title}`,
    descriptionVi: `Hoàn thành công việc: ${jobTitle}`,
    source: 'manual',
    accountingClass: 'actual',
  });
  const nextBase: GameState = {
    ...state,
    money: workCharge.nextMoneyUsd,
    financialLedger: workCharge.nextLedger,
    financialDistress: reconcileFinancialDistress(
      state.financialDistress,
      workCharge.nextMoneyUsd,
      state.gameClock.simEpochMs
    ),
    reputation: state.reputation + job.reputationGain,
    skills: nextSkills,
    totalJobsCompleted: state.totalJobsCompleted + 1,
    totalDaysWorked: state.totalDaysWorked + 1,
    nextIdCounter: state.nextIdCounter + 1,
  };
  const studioTier = computeStudioTier(nextBase);
  return {
    nextState: {
      ...nextBase,
      studioTier,
      activityLog: appendLog(
        nextBase,
        `${jobTitle} -> +${payFmt}${lvNote}`,
        'success',
        now
      ),
    },
    toast: {
      id: `toast_job_${now}_${state.nextIdCounter}`,
      title: interpolate(d.toasts.jobEarnedTitle, { pay: payFmt }),
      detail: `${jobTitle}${lvNote}`,
      tone: 'success',
    },
  };
}

/**
 * Starts a timed rest session on GameClock, restoring energy when complete.
 */
export function startRestAction(state: GameState, now = Date.now()): ActionResult {
  const d = getDict(state.locale);
  if (hasActivePlayerActivity(state.gameClock)) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? 'Đang có hoạt động chạy trên đồng hồ.'
          : 'Another player activity is currently in progress.',
    };
  }
  if (state.calendar.hoursRemaining < BALANCE.restHours) {
    return {
      state,
      error: interpolate(d.errors.needHours, { h: BALANCE.restHours }),
    };
  }
  if (state.calendar.energy >= BALANCE.maxEnergy) {
    return { state, error: d.errors.alreadyFullEnergy };
  }
  const sched = scheduleActivity(state.gameClock, {
    type: 'rest',
    lane: 'player',
    title: isVietnameseLocale(state.locale) ? 'Nghỉ ngơi hồi sức' : 'Short Rest',
    durationSimMinutes: Math.max(30, Math.round(BALANCE.restHours * 60)),
    payload: { energyGain: BALANCE.restEnergyGain },
  });
  if (!sched.ok) return failAction(state, sched.reason);

  return {
    state: {
      ...state,
      gameClock: sched.clock,
      calendar: {
        ...state.calendar,
        hoursRemaining: Math.max(
          0,
          Math.round((state.calendar.hoursRemaining - BALANCE.restHours) * 100) / 100
        ),
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Bắt đầu nghỉ ngơi ${BALANCE.restHours} giờ...`
          : `Started resting for ${BALANCE.restHours}h...`,
        'info',
        now
      ),
    },
  };
}

function completeRestActivity(
  state: GameState,
  now: number
): { nextState: GameState; toast?: ToastMessage } {
  const nextEnergy = Math.min(
    BALANCE.maxEnergy,
    state.calendar.energy + BALANCE.restEnergyGain
  );
  const msg =
    isVietnameseLocale(state.locale)
      ? `Nghỉ ngơi xong (Năng lượng -> ${nextEnergy}/100).`
      : `Finished resting (Energy -> ${nextEnergy}/100).`;
  return {
    nextState: {
      ...state,
      calendar: {
        ...state.calendar,
        energy: nextEnergy,
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'info', now),
    },
    toast: {
      id: `toast_rest_${now}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Hồi phục năng lượng' : 'Energy Restored',
      detail: msg,
      tone: 'info',
    },
  };
}

export function selectAiPlan(
  state: GameState,
  planId: AIPlanId,
  now = Date.now()
): ActionResult {
  if (state.aiPlanId === planId) return { state };
  const d = getDict(state.locale);
  const plan = AI_PLANS[planId];
  const planName = d.catalogs.aiPlans[planId].name;

  const isUpgrade =
    plan.weeklyQuotaHours > AI_PLANS[state.aiPlanId].weeklyQuotaHours;
  const upfrontCost = isUpgrade ? plan.weeklyCost : 0;

  if (state.money < upfrontCost) {
    return {
      state,
      error: interpolate(d.errors.needMoneyForPlan, {
        cost: formatCurrency(upfrontCost, state.locale),
        plan: planName,
      }),
    };
  }

  const quotaGain = isUpgrade
    ? Math.max(0, plan.weeklyQuotaHours - state.weeklyQuotaMax)
    : 0;
  const nextQuotaRemaining =
    planId === 'none'
      ? 0
      : Math.min(plan.weeklyQuotaHours, state.weeklyQuotaRemaining + quotaGain);

  let nextProject = state.activeProject;
  if (
    nextProject &&
    plan.unlockedModels.length > 0 &&
    !plan.unlockedModels.includes(nextProject.selectedAgentId)
  ) {
    nextProject = {
      ...nextProject,
      selectedAgentId: plan.unlockedModels[0],
    };
  }

  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  const nextAiCore = syncAccountWithPlan(state.aiCore, planId, quotaNowMs);

  return {
    state: {
      ...state,
      money: Math.round((state.money - upfrontCost) * 100) / 100,
      aiPlanId: planId,
      weeklyQuotaMax: plan.weeklyQuotaHours,
      weeklyQuotaRemaining: Math.round(nextQuotaRemaining * 100) / 100,
      aiCore: nextAiCore,
      activeProject: nextProject,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Đăng ký ${planName} (-${formatCurrency(upfrontCost, state.locale)}): ${plan.weeklyQuotaHours} giờ hạn mức tuần.`
          : `Subscribed to ${planName} (-${formatCurrency(upfrontCost, state.locale)}): ${plan.weeklyQuotaHours}h weekly quota.`,
        'success',
        now
      ),
    },
    toast: {
      id: `toast_plan_${now}_${state.nextIdCounter}`,
      title: interpolate(d.toasts.planActiveTitle, { plan: planName }),
      detail: interpolate(d.toasts.planActiveDetail, {
        quota: plan.weeklyQuotaHours,
      }),
      tone: 'success',
    },
  };
}

export function buyExtraQuota(state: GameState, now = Date.now()): ActionResult {
  const d = getDict(state.locale);
  if (state.aiPlanId === 'none' && getActiveSubscriptions(state.aiCore).length === 0) {
    return { state, error: d.errors.needStarterPlanFirst };
  }
  if (state.money < BALANCE.quotaTopUpCost) {
    return {
      state,
      error: interpolate(d.errors.needMoneyForQuota, {
        cost: formatCurrency(BALANCE.quotaTopUpCost, state.locale),
        h: BALANCE.quotaTopUpHours,
      }),
    };
  }

  const nextRem =
    Math.round((state.weeklyQuotaRemaining + BALANCE.quotaTopUpHours) * 100) / 100;
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  const nextAiCore = addBonusWeeklyTokens(state.aiCore, 250_000, quotaNowMs);

  return {
    state: {
      ...state,
      money: Math.round((state.money - BALANCE.quotaTopUpCost) * 100) / 100,
      weeklyQuotaRemaining: nextRem,
      aiCore: nextAiCore,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Mua thêm +${BALANCE.quotaTopUpHours} giờ Hạn mức sử dụng AI (-${formatCurrency(BALANCE.quotaTopUpCost, state.locale)}).`
          : `Purchased +${BALANCE.quotaTopUpHours}h AI Quota (-${formatCurrency(BALANCE.quotaTopUpCost, state.locale)}).`,
        'info',
        now
      ),
    },
    toast: {
      id: `toast_quota_${now}_${state.nextIdCounter}`,
      title: interpolate(d.toasts.quotaAddedTitle, { h: BALANCE.quotaTopUpHours }),
      detail: interpolate(d.toasts.quotaAddedDetail, { rem: nextRem.toFixed(1) }),
      tone: 'info',
    },
  };
}

function getSimDayKey(simEpochMs: number): string {
  const dt = new Date(simEpochMs);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

export function appendFinancialTransaction(
  ledger: GameState['financialLedger'],
  tx: Omit<import('../types/game').FinancialTransaction, 'id'>,
  idSeq: number
): NonNullable<GameState['financialLedger']> {
  const existing = normalizeFinancialLedger(ledger, 0);
  if (!Number.isFinite(tx.amountUsd) || tx.amountUsd <= 0.005) {
    return existing;
  }
  const entry: import('../types/game').FinancialTransaction = {
    ...tx,
    id: `tx_${tx.dayKey}_${idSeq}_${existing.transactions.length + 1}`,
    amountUsd: roundUsd(tx.amountUsd),
    accountingClass: tx.accountingClass ?? 'actual',
    status: tx.status ?? 'completed',
  };
  return {
    ...existing,
    transactions: [entry, ...existing.transactions].slice(0, 1200),
  };
}

function settleSingleDayRollover(
  state: GameState,
  now: number,
  targetWeek?: number,
  targetDayOfWeek?: number,
  targetTotalDaysElapsed?: number,
  forceCrossedWeek?: boolean
): { nextState: GameState; toast: ToastMessage } {
  const d = getDict(state.locale);
  const rolloverDayKey = getSimDayKey(state.gameClock.simEpochMs);
  const openingBalanceUsd = roundUsd(state.money);
  let nextMoney = openingBalanceUsd;
  let totalDailyNet = 0;
  let totalDailyGross = 0;
  let totalCashCollectedToday = 0;
  let totalMrrUsd = 0;
  let totalDailyRecognizedRevUsd = 0;
  let totalActiveUsers = 0;
  let nextLedger = normalizeFinancialLedger(state.financialLedger, openingBalanceUsd);
  let txCounter = state.nextIdCounter;
  const dailyEvents: import('../types/game').DailyFinancialSummaryEvent[] = [];

  const nextProducts: PublishedProduct[] = state.publishedProducts.map((product) => {
    const sim = simulateProductDay(
      product,
      state.skills,
      state.ownedUpgrades,
      state.studioTier
    );
    const prodOpCost = Math.max(0, roundUsd(sim.dailyRevenue - sim.dailyNet));
    totalDailyGross += sim.dailyRevenue;
    totalDailyNet += sim.dailyNet;
    totalCashCollectedToday += sim.dailyRevenue;
    totalActiveUsers += sim.nextProduct.activeUsers;
    if (sim.dailyRevenue > 0.005) {
      const revEv = recordCanonicalFinancialEvent({
        moneyUsd: nextMoney,
        ledger: nextLedger,
        eventKey: `rollover_pub_rev_${rolloverDayKey}_${product.id}`,
        timestampSimMs: state.gameClock.simEpochMs,
        dayKey: rolloverDayKey,
        type: 'income',
        category: 'product_revenue',
        amountUsd: sim.dailyRevenue,
        descriptionEn: `${product.name} daily revenue`,
        descriptionVi: `Doanh thu ngày từ ${product.name}`,
        productId: product.id,
        source: 'system_billing',
      });
      nextMoney = revEv.nextMoneyUsd;
      nextLedger = revEv.nextLedger;
      ++txCounter;
    }
    if (prodOpCost > 0.005) {
      const opEv = recordCanonicalFinancialEvent({
        moneyUsd: nextMoney,
        ledger: nextLedger,
        eventKey: `rollover_pub_op_${rolloverDayKey}_${product.id}`,
        timestampSimMs: state.gameClock.simEpochMs,
        dayKey: rolloverDayKey,
        type: 'expense',
        category: 'hosting_infra',
        amountUsd: prodOpCost,
        descriptionEn: `${product.name} daily hosting & maintenance`,
        descriptionVi: `Chi phí máy chủ & bảo trì ${product.name}`,
        productId: product.id,
        source: 'system_billing',
        allowOverdraft: true,
      });
      nextMoney = opEv.nextMoneyUsd;
      nextLedger = opEv.nextLedger;
      ++txCounter;
    }
    return sim.nextProduct;
  });

  const worldBonuses = getWorldGameplayBonuses(state);
  const stageRevenueScale = worldBonuses.revenueMultiplier;
  const stageHostingScale =
    worldBonuses.stageSpec.hostingCostMultiplier *
    (state.ownedUpgrades.includes('multi_region_mesh') ? 0.82 : 1);
  const ownsAutoscaler = state.ownedUpgrades.includes('cloud_autoscaler');
  let nextRegistry: ProductRecord[] = (state.productRegistry ?? []).map((prod, idx) => {
    if (prod.currentStatus === 'archived') return prod;
    const baseMetrics =
      prod.businessMetrics ??
      (() => {
        const def = getDefaultMonetizationForCategory(prod.category);
        return {
          monetizationModel: def.model,
          pricingUsd: def.pricingUsd,
          awarenessScore: 0,
          dailyVisitors: 0,
          activeUsers: 0,
          payingCustomers: 0,
          leads: 0,
          qualifiedLeads: 0,
          conversionRate: 0,
          retentionRate: 0.8,
          churnRate: 0.2,
          dailyRevenue: 0,
          dailyHostingCost: 0,
          dailyInfraCost: 0,
          dailyMaintenanceCost: 0,
          dailyMarketingSpent: 0,
          dailyNetProfit: 0,
          developmentAiCost: prod.totalEstimatedCost,
          lifetimeRevenue: 0,
          lifetimeOperatingCost: 0,
          lifetimeMarketingCost: 0,
          netLifetimeProfit: -prod.totalEstimatedCost,
          breakEvenPct: 0,
          daysLive: 0,
          dailyHistory: [],
        };
      })();

    const unresolvedBugs = prod.knownIssues.filter((i) => !i.resolved).length;
    const effectiveReview = getEffectiveVersionReviewRating(prod);
    const sim = simulateProductBusinessDay({
      metrics: baseMetrics,
      qualityScore: prod.qualityScore,
      knownIssuesCount: unresolvedBugs,
      skills: state.skills,
      reputation: state.reputation,
      ownedAutoscaler: ownsAutoscaler,
      seed: state.nextIdCounter + idx * 31 + (targetTotalDaysElapsed ?? 1),
      publicUserRating: effectiveReview.rating ?? prod.publicUserRating ?? null,
      reviewCount: prod.totalReviewCount ?? prod.reviews?.length ?? 0,
      productStrategy: prod.productStrategy,
      nonRecurringRevenueScale: stageRevenueScale,
    });

    // Progressive Bug Impact: unresolved bugs steadily erode rating, retention & active users overnight
    let nextPublicRating = prod.publicUserRating ?? 4.2;
    let bugAdjustedActiveUsers = sim.nextMetrics.activeUsers;
    let bugAdjustedRetention = sim.nextMetrics.retentionRate;
    if (unresolvedBugs > 0) {
      const severitySteps = Math.min(5, unresolvedBugs);
      nextPublicRating = Math.max(
        1.5,
        Math.round((nextPublicRating - 0.06 * severitySteps) * 100) / 100
      );
      bugAdjustedRetention = Math.max(
        0.25,
        Math.round((bugAdjustedRetention - 0.025 * severitySteps) * 1000) / 1000
      );
      bugAdjustedActiveUsers = Math.max(
        0,
        Math.round(bugAdjustedActiveUsers * (1 - 0.02 * severitySteps))
      );
      dailyEvents.push({
        titleEn: `${prod.title}: ${unresolvedBugs} unresolved bug(s) hurt user rating (${nextPublicRating.toFixed(2)}★) & retention overnight.`,
        titleVi: `${prod.title}: ${unresolvedBugs} lỗi chưa sửa làm giảm đánh giá (${nextPublicRating.toFixed(2)}★) & tỷ lệ giữ chân qua đêm.`,
        tone: 'warning',
      });
    }

    // State-driven dynamic business events grounded in actual telemetry
    if (sim.nextMetrics.dailyVisitors >= 150 && unresolvedBugs === 0) {
      dailyEvents.push({
        titleEn: `${prod.title} gained strong organic momentum (+${sim.nextMetrics.dailyVisitors} visitors).`,
        titleVi: `${prod.title} tăng trưởng tự nhiên mạnh mẽ (+${sim.nextMetrics.dailyVisitors} lượt truy cập).`,
        tone: 'success',
      });
    }
    if (bugAdjustedActiveUsers >= 500 && !ownsAutoscaler) {
      dailyEvents.push({
        titleEn: `${prod.title} hit high server load (${bugAdjustedActiveUsers} active users) — consider Cloud Autoscaler.`,
        titleVi: `${prod.title} đạt tải máy chủ cao (${bugAdjustedActiveUsers} người dùng) — nên nâng cấp Cloud Autoscaler.`,
        tone: 'warning',
      });
    }

    // Subscription cash & MRR are preserved at exact cohort prices (no silent post-hoc scaling!)
    const baseHosting = sim.nextMetrics.dailyHostingCost;
    const adjustedHosting =
      stageHostingScale !== 1
        ? roundUsd(baseHosting * stageHostingScale)
        : baseHosting;
    const hostingSavings = roundUsd(baseHosting - adjustedHosting);
    const adjustedRevenue = roundUsd(sim.dailyRevenue);
    const adjustedOpCost = roundUsd(
      adjustedHosting + sim.nextMetrics.dailyInfraCost + sim.nextMetrics.dailyMaintenanceCost
    );
    const adjustedNetProfit = roundUsd(adjustedRevenue - adjustedOpCost);

    const updatedHistory =
      hostingSavings !== 0 && sim.nextMetrics.dailyHistory.length > 0
        ? sim.nextMetrics.dailyHistory.map((pt, hIdx, arr) =>
            hIdx === arr.length - 1
              ? { ...pt, operatingCost: adjustedOpCost, netProfit: adjustedNetProfit }
              : pt
          )
        : sim.nextMetrics.dailyHistory;

    const adjustedMetrics = {
      ...sim.nextMetrics,
      activeUsers: bugAdjustedActiveUsers,
      retentionRate: bugAdjustedRetention,
      churnRate: Math.round((1 - bugAdjustedRetention) * 1000) / 1000,
      dailyRevenue: adjustedRevenue,
      cashCollectedTodayUsd: adjustedRevenue,
      dailyHostingCost: adjustedHosting,
      dailyNetProfit: adjustedNetProfit,
      lifetimeOperatingCost:
        hostingSavings !== 0
          ? Math.max(0, roundUsd(sim.nextMetrics.lifetimeOperatingCost - hostingSavings))
          : sim.nextMetrics.lifetimeOperatingCost,
      netLifetimeProfit:
        hostingSavings !== 0
          ? roundUsd(sim.nextMetrics.netLifetimeProfit + hostingSavings)
          : sim.nextMetrics.netLifetimeProfit,
      dailyHistory: updatedHistory,
    };

    totalDailyGross += adjustedRevenue;
    totalCashCollectedToday += adjustedRevenue;
    totalDailyNet += adjustedNetProfit;
    totalMrrUsd += adjustedMetrics.mrrUsd ?? 0;
    totalDailyRecognizedRevUsd += adjustedMetrics.dailyRecognizedRevenueUsd ?? 0;
    totalActiveUsers += bugAdjustedActiveUsers;

    if (adjustedRevenue > 0.005) {
      const isSub = (adjustedMetrics.monetizationModels ?? [adjustedMetrics.monetizationModel]).includes('subscription');
      const revEv = recordCanonicalFinancialEvent({
        moneyUsd: nextMoney,
        ledger: nextLedger,
        eventKey: `rollover_rev_${rolloverDayKey}_${prod.productId}`,
        timestampSimMs: state.gameClock.simEpochMs,
        dayKey: rolloverDayKey,
        type: 'income',
        category: isSub ? 'subscription_cash' : 'product_revenue',
        amountUsd: adjustedRevenue,
        descriptionEn: `${prod.title} cash collected (${isSub ? 'subscription billing' : 'product sales'})`,
        descriptionVi: `Thu tiền thực từ ${prod.title} (${isSub ? 'chu kỳ gói định kỳ' : 'doanh thu sản phẩm'})`,
        productId: prod.productId,
        source: 'system_billing',
      });
      nextMoney = revEv.nextMoneyUsd;
      nextLedger = revEv.nextLedger;
      ++txCounter;
    }
    if (adjustedOpCost > 0.005) {
      const opEv = recordCanonicalFinancialEvent({
        moneyUsd: nextMoney,
        ledger: nextLedger,
        eventKey: `rollover_op_${rolloverDayKey}_${prod.productId}`,
        timestampSimMs: state.gameClock.simEpochMs,
        dayKey: rolloverDayKey,
        type: 'expense',
        category: 'hosting_infra',
        amountUsd: adjustedOpCost,
        descriptionEn: `${prod.title} daily hosting & infra`,
        descriptionVi: `Chi phí máy chủ & vận hành ${prod.title}`,
        productId: prod.productId,
        source: 'system_billing',
        allowOverdraft: true,
      });
      nextMoney = opEv.nextMoneyUsd;
      nextLedger = opEv.nextLedger;
      ++txCounter;
    }

    const withUpdatedMetrics: ProductRecord = {
      ...prod,
      activeUsers: bugAdjustedActiveUsers,
      publicUserRating: unresolvedBugs > 0 ? nextPublicRating : prod.publicUserRating,
      businessMetrics: adjustedMetrics,
    };
    const afterReviews =
      sim.nextMetrics.dailyVisitors >= 8
        ? applyUserCohortReviewsToProduct({
            product: withUpdatedMetrics,
            cohortSize: Math.min(20, Math.round(sim.nextMetrics.dailyVisitors * 0.25)),
            acquisitionSource: 'organic',
            simEpochMs: state.gameClock.simEpochMs,
            seed: state.nextIdCounter + idx * 41 + (targetTotalDaysElapsed ?? 1),
            locale: state.locale,
            maxToGenerate: 2,
          })
        : withUpdatedMetrics;
    return unresolvedBugs > 0
      ? {
          ...afterReviews,
          publicUserRating: Math.min(
            afterReviews.publicUserRating ?? nextPublicRating,
            nextPublicRating
          ),
        }
      : afterReviews;
  });

  let week = targetWeek ?? state.calendar.week;
  let dayOfWeek = targetDayOfWeek ?? state.calendar.dayOfWeek + 1;
  let crossedWeek = Boolean(forceCrossedWeek);
  if (dayOfWeek > BALANCE.daysPerWeek) {
    week += 1;
    dayOfWeek = 1;
    crossedWeek = true;
  } else if (forceCrossedWeek === undefined && targetWeek !== undefined && targetWeek > state.calendar.week) {
    crossedWeek = true;
  }

  let weeklyQuotaRemaining = state.weeklyQuotaRemaining;
  let lastWeeklyExpensesPaid = state.lastWeeklyExpensesPaid;
  let aiPlanId = state.aiPlanId;
  let weeklyQuotaMax = state.weeklyQuotaMax;
  let nextAiCore = state.aiCore;
  let weekSummaryText = '';

  if (crossedWeek) {
    const bills = computeWeeklyLivingExpenses(aiPlanId, nextProducts, state.worldStage);
    const extraAccountsCost = computeExtraAccountsWeeklyCost(nextAiCore, DEFAULT_ACCOUNT_ID);
    const totalWeeklyBills = roundUsd(bills.total + extraAccountsCost);

    if (nextMoney >= totalWeeklyBills) {
      const billEv = recordCanonicalFinancialEvent({
        moneyUsd: nextMoney,
        ledger: nextLedger,
        eventKey: `weekly_bills_w${week}_${rolloverDayKey}`,
        timestampSimMs: state.gameClock.simEpochMs,
        dayKey: rolloverDayKey,
        type: 'expense',
        category: 'living_expenses',
        amountUsd: totalWeeklyBills,
        descriptionEn: `Week ${week} living expenses & AI plans`,
        descriptionVi: `Chi phí sinh hoạt & gói AI Tuần ${week}`,
        source: 'system_billing',
        allowOverdraft: true,
      });
      nextMoney = billEv.nextMoneyUsd;
      nextLedger = billEv.nextLedger;
      ++txCounter;
      lastWeeklyExpensesPaid = totalWeeklyBills;
      weeklyQuotaRemaining = weeklyQuotaMax;
      weekSummaryText =
        isVietnameseLocale(state.locale)
          ? `Bắt đầu Tuần ${week}! Đã thanh toán ${formatCurrency(totalWeeklyBills, state.locale)} chi phí tuần.`
          : `Week ${week} started! Paid ${formatCurrency(totalWeeklyBills, state.locale)} weekly bills.`;
    } else {
      const coreBills = roundUsd(bills.rent + bills.food + bills.internet + bills.equipment);
      if (coreBills > 0.005) {
        const coreEv = recordCanonicalFinancialEvent({
          moneyUsd: nextMoney,
          ledger: nextLedger,
          eventKey: `weekly_core_bills_w${week}_${rolloverDayKey}`,
          timestampSimMs: state.gameClock.simEpochMs,
          dayKey: rolloverDayKey,
          type: 'expense',
          category: 'living_expenses',
          amountUsd: coreBills,
          descriptionEn: `Week ${week} core living expenses`,
          descriptionVi: `Sinh hoạt phí cơ bản Tuần ${week}`,
          source: 'system_billing',
          allowOverdraft: true,
        });
        nextMoney = coreEv.nextMoneyUsd;
        nextLedger = coreEv.nextLedger;
        ++txCounter;
      }
      lastWeeklyExpensesPaid = coreBills;
      if (bills.aiPlan > 0) {
        aiPlanId = 'none';
        weeklyQuotaMax = 0;
        weeklyQuotaRemaining = 0;
        nextAiCore = syncAccountWithPlan(
          nextAiCore,
          'none',
          getEffectiveQuotaClockMs(nextAiCore, state.gameClock.simEpochMs, now)
        );
        weekSummaryText =
          isVietnameseLocale(state.locale)
            ? `Tuần ${week}: Số dư hạn hẹp nên gói AI tạm dừng sau khi ghi nhận ${formatCurrency(coreBills, state.locale)} sinh hoạt phí.`
            : `Week ${week}: Low funds paused your AI subscription after charging ${formatCurrency(coreBills, state.locale)} core bills.`;
      } else {
        weekSummaryText =
          isVietnameseLocale(state.locale)
            ? `Tuần ${week}: Đã ghi nhận ${formatCurrency(coreBills, state.locale)} chi phí sinh hoạt.`
            : `Week ${week}: Charged ${formatCurrency(coreBills, state.locale)} living expenses.`;
      }
    }
    dailyEvents.push({
      titleEn: `Week ${week} billing cycle settled.`,
      titleVi: `Đã chốt hóa đơn tuần mới (Tuần ${week}).`,
      tone: 'info',
    });
  }

  // Daily Product Operations settlement: reset budget windows & trigger periodic/event cycles
  let nextProductOps = resetOperationsPeriodSpendIfNeeded(
    state.productOperations ?? createInitialProductOperationsState(),
    state.gameClock.simEpochMs
  );
  let opsClock = state.gameClock;
  let opsAiCore = nextAiCore;
  let opsMoney = roundUsd(nextMoney);
  const currentOpsDay = Math.floor(state.gameClock.simEpochMs / 86_400_000);
  for (const team of nextProductOps.teams) {
    if (team.status !== 'active') continue;
    const prod = nextRegistry.find((p) => p.productId === team.productId);
    if (!prod || prod.currentStatus === 'archived') continue;
    if (currentOpsDay > team.lastCycleDayKey) {
      const planned = planOperationsWorkflowCycle({
        opsState: nextProductOps,
        teamId: team.operationsTeamId,
        product: prod,
        triggerReason: crossedWeek ? 'weekly_review' : 'daily_routine',
        simEpochMs: state.gameClock.simEpochMs,
      });
      nextProductOps = planned.opsState;
    }
  }
  if (nextProductOps.teams.some((t) => t.status === 'active')) {
    const dispatched = dispatchReadyOperationalTasks({
      opsState: nextProductOps,
      products: nextRegistry,
      aiCore: opsAiCore,
      clock: opsClock,
      moneyUsd: opsMoney,
      simEpochMs: state.gameClock.simEpochMs,
      quotaNowMs: getEffectiveQuotaClockMs(opsAiCore, state.gameClock.simEpochMs, now),
      locale: state.locale,
      financialLedger: nextLedger,
      dayKey: rolloverDayKey,
    });
    nextProductOps = dispatched.opsState;
    opsAiCore = dispatched.aiCore;
    opsClock = dispatched.clock;
    opsMoney = dispatched.moneyUsd;
    nextLedger = dispatched.financialLedger;
    nextRegistry = applyProductMarketingSpendDeltas(
      nextRegistry,
      dispatched.productMarketingSpendByProductId
    );
  }

  // Connected Dynamic Economy Tick (News -> Finite Markets -> Banking -> Taxation)
  const dayNumber = targetTotalDaysElapsed ?? state.calendar.totalDaysElapsed + 1;
  const activeDiff = normalizeDifficulty(state.difficulty);
  let nextEconomy = normalizeWorldEconomyOnLoad(
    state.economy,
    activeDiff,
    Math.max(0, dayNumber - 1)
  );
  if (dayNumber > nextEconomy.lastProcessedDay) {
    // 1. News & Economic Events (catch up day-by-day on multi-day Sleep/Fast-Forward jumps up to 10 years)
    const startNewsDay = Math.max(nextEconomy.lastProcessedDay + 1, dayNumber - 3650);
    const msPerDay = 86_400_000;
    for (let simDay = startNewsDay; simDay <= dayNumber; simDay++) {
      const daysAgo = dayNumber - simDay;
      const newsRes = processDailyNewsTick({
        economy: nextEconomy,
        aiCore: opsAiCore,
        currentDay: simDay,
        simEpochMs: state.gameClock.simEpochMs - daysAgo * msPerDay,
      });
      nextEconomy = newsRes.nextEconomy;
      if (newsRes.nextAiCore) opsAiCore = newsRes.nextAiCore;
      for (const ev of newsRes.publishedEvents) {
        dailyEvents.push({
          titleEn: `[News] ${ev.headlineEn}`,
          titleVi: `[Tin tức] ${ev.headlineVi}`,
          tone: ev.severity === 'major' ? 'warning' : 'info',
        });
      }
    }

    // 2. Finite Market Pools & Competitor Allocation
    const marketInputs = nextRegistry
      .filter((p) => p.currentStatus !== 'archived' && p.businessMetrics)
      .map((p) => {
        const defM = resolveDefaultMarketForCategory(p.category || p.productType);
        const marketId = p.targetMarketId || defM.marketId;
        if (!nextEconomy.markets[marketId]) {
          const indId = p.targetIndustryId || defM.industryId;
          const regId = p.targetRegionId || defM.regionId;
          const segId = p.targetSegmentId || defM.segmentId;
          const createdCell = ensureOrFindMarketCell(nextEconomy, indId, regId, segId);
          nextEconomy = {
            ...nextEconomy,
            markets: {
              ...nextEconomy.markets,
              [marketId]: { ...createdCell, marketId },
            },
          };
        }
        return {
          productId: p.productId,
          marketId,
          qualityScore: p.qualityScore,
          pricingUsd: p.businessMetrics!.pricingUsd,
          reputation: state.reputation,
          awarenessScore: p.businessMetrics!.awarenessScore,
          retentionRate: p.businessMetrics!.retentionRate,
          marketingPressure: p.businessMetrics!.dailyMarketingSpent,
        };
      });
    const mktRes = simulateDailyMarketTick({
      economy: nextEconomy,
      products: marketInputs,
      difficulty: activeDiff,
      currentDay: dayNumber,
    });
    nextEconomy = mktRes.nextEconomy;

    // Enforce finite market pool ceiling on each non-archived product's activeUsers
    nextRegistry = nextRegistry.map((p) => {
      if (p.currentStatus === 'archived' || !p.businessMetrics) return p;
      const defM = resolveDefaultMarketForCategory(p.category || p.productType);
      const marketId = p.targetMarketId || defM.marketId;
      const cell = nextEconomy.markets[marketId];
      if (!cell || p.businessMetrics.activeUsers <= cell.totalPotentialCustomers) return p;
      return {
        ...p,
        businessMetrics: {
          ...p.businessMetrics,
          activeUsers: cell.totalPotentialCustomers,
        },
      };
    });

    // Record deduplicated Market Share History observation (first active day & every 30 days)
    const hasUnrecordedMarket = nextRegistry.some((p) => {
      if (p.currentStatus === 'archived' || !p.businessMetrics) return false;
      const defM = resolveDefaultMarketForCategory(p.category || p.productType);
      const mId = p.targetMarketId || defM.marketId;
      return !(nextEconomy.marketShareHistory ?? []).some((h) => h.marketId === mId);
    });
    if (hasUnrecordedMarket || (dayNumber > 0 && dayNumber % 30 === 0)) {
      nextEconomy = recordMarketShareHistorySnapshot({
        state: { ...state, productRegistry: nextRegistry, financialLedger: nextLedger },
        economy: nextEconomy,
        dayNumber,
        dayKey: rolloverDayKey,
      });
    }

    // 3. Banking (daily interest accrual, floating rate resets, monthly installments)
    const bankRes = processDailyBankingTick({
      banking: nextEconomy.banking,
      moneyUsd: opsMoney,
      ledger: nextLedger,
      currentDay: dayNumber,
      simEpochMs: state.gameClock.simEpochMs,
      dayKey: rolloverDayKey,
    });
    opsMoney = bankRes.nextMoneyUsd;
    nextLedger = bankRes.nextLedger ?? nextLedger;
    nextEconomy = { ...nextEconomy, banking: bankRes.nextBanking };

    // 4. Corporate Taxation (ledger accrual, automatic reserve sync, quarterly settlement)
    const taxRes = processDailyTaxTick({
      taxState: nextEconomy.tax,
      moneyUsd: opsMoney,
      ledger: nextLedger,
      currentDay: dayNumber,
      simEpochMs: state.gameClock.simEpochMs,
      dayKey: rolloverDayKey,
    });
    opsMoney = taxRes.nextMoneyUsd;
    nextLedger = taxRes.nextLedger ?? nextLedger;
    nextEconomy = { ...nextEconomy, tax: taxRes.nextTaxState, lastProcessedDay: dayNumber };
    if (taxRes.settledRecord) {
      dailyEvents.push({
        titleEn: `Quarterly Tax Settled: $${taxRes.settledRecord.totalTaxUsd.toLocaleString()} (Profit $${taxRes.settledRecord.taxableProfitUsd.toLocaleString()})`,
        titleVi: `Quyết toán Thuế quý: $${taxRes.settledRecord.totalTaxUsd.toLocaleString()} (Lợi nhuận $${taxRes.settledRecord.taxableProfitUsd.toLocaleString()})`,
        tone: 'info',
      });
    }
  }

  // Strictly deduplicated DailyFinancialSummary derived from the canonical ledger (includes ALL manual + automated spend!)
  const alreadyHasSummary = nextLedger.dailySummaries.some(
    (s) => s.dayKey === rolloverDayKey
  );
  let pendingSummary = state.pendingDailySummary ?? null;
  if (!alreadyHasSummary) {
    const dayTotals = summarizeDayTransactions(nextLedger, rolloverDayKey);
    const summary: import('../types/game').DailyFinancialSummary = {
      dayKey: rolloverDayKey,
      dayNumber,
      totalIncomeUsd: dayTotals.totalIncomeUsd,
      totalExpenseUsd: dayTotals.totalExpenseUsd,
      netProfitUsd: roundUsd(dayTotals.totalIncomeUsd - dayTotals.totalExpenseUsd),
      cashCollectedUsd: roundUsd(totalCashCollectedToday),
      mrrUsd: roundUsd(totalMrrUsd),
      dailyRecognizedRevenueUsd: roundUsd(totalDailyRecognizedRevUsd),
      activeUsersTotal: totalActiveUsers,
      openingBalanceUsd,
      closingBalanceUsd: roundUsd(opsMoney),
      manualMarketingSpentUsd: dayTotals.manualMarketingSpentUsd,
      automatedMarketingSpentUsd: dayTotals.automatedMarketingSpentUsd,
      aiOperatingCostUsd: dayTotals.aiOperatingCostUsd,
      aiMemoPrepaidUsageUsd: dayTotals.aiMemoPrepaidUsageUsd,
      events: dailyEvents.slice(0, 4),
    };
    nextLedger = {
      ...nextLedger,
      dailySummaries: [...nextLedger.dailySummaries, summary].slice(-90),
    };
    pendingSummary = summary;
  }

  const finalRolloverMoney = roundUsd(opsMoney);
  const nextDistress = reconcileFinancialDistress(
    state.financialDistress,
    finalRolloverMoney,
    opsClock.simEpochMs
  );

  const nextStateBase: GameState = {
    ...state,
    money: finalRolloverMoney,
    aiPlanId,
    weeklyQuotaMax,
    weeklyQuotaRemaining,
    lastWeeklyExpensesPaid,
    aiCore: opsAiCore,
    gameClock: opsClock,
    publishedProducts: nextProducts,
    productRegistry: nextRegistry,
    productOperations: nextProductOps,
    financialLedger: nextLedger,
    financialDistress: nextDistress,
    economy: nextEconomy,
    pendingDailySummary: pendingSummary,
    totalPassiveEarned:
      roundUsd(state.totalPassiveEarned + Math.max(0, totalDailyGross)),
    calendar: {
      ...state.calendar,
      week,
      dayOfWeek,
      totalDaysElapsed: dayNumber,
    },
    nextIdCounter: txCounter + 1,
  };

  const studioTier = computeStudioTier(nextStateBase);
  const weekday = formatWeekday(dayOfWeek, state.locale);
  const totalProductCount = nextProducts.length + nextRegistry.length;
  const dailySummary =
    totalProductCount > 0
      ? isVietnameseLocale(state.locale)
        ? ` Lợi nhuận sản phẩm: ${totalDailyNet >= 0 ? '+' : ''}${formatCurrency(totalDailyNet, state.locale)}.`
        : ` Product net: ${totalDailyNet >= 0 ? '+' : ''}${formatCurrency(totalDailyNet, state.locale)}.`
      : '';

  const logText =
    weekSummaryText ||
    (isVietnameseLocale(state.locale)
      ? `Sang ngày mới Tuần ${week}, ${weekday}.${dailySummary}`
      : `Midnight rollover — Week ${week}, ${weekday}.${dailySummary}`);

  const nextState: GameState = {
    ...nextStateBase,
    studioTier,
    activityLog: appendLog(
      nextStateBase,
      logText,
      totalDailyNet > 0 ? 'success' : 'info',
      now
    ),
  };

  return {
    nextState,
    toast: {
      id: `toast_day_${now}_${state.nextIdCounter}`,
      title: weekSummaryText
        ? interpolate(d.toasts.newWeekTitle, { week })
        : interpolate(d.toasts.newDayTitle, { week, weekday }),
      detail: weekSummaryText || `${d.toasts.newDayDetail}${dailySummary}`,
      tone: weekSummaryText ? 'warning' : 'info',
    },
  };
}

/**
 * Idempotent daily 08:00 AM recovery.
 * Restores daily work hours to 16h and energy to 100 exactly once per calendar day key.
 */
export function applyDailyMorningRecovery(
  state: GameState,
  resetDayKey: string,
  now = Date.now()
): { nextState: GameState; recovered: boolean; toast?: ToastMessage } {
  if (state.calendar.lastDailyResetDayKey === resetDayKey) {
    return { nextState: state, recovered: false };
  }

  const d = getDict(state.locale);
  const weekday = formatWeekday(state.calendar.dayOfWeek, state.locale);
  const msg =
    isVietnameseLocale(state.locale)
      ? `08:00 sáng (${weekday}, ${resetDayKey}): Hồi đầy ${BALANCE.hoursPerDay} giờ làm việc & ${BALANCE.maxEnergy} Năng lượng.`
      : `08:00 AM (${weekday}, ${resetDayKey}): Restored ${BALANCE.hoursPerDay}h work hours & ${BALANCE.maxEnergy} Energy.`;

  const nextState: GameState = {
    ...state,
    calendar: {
      ...state.calendar,
      hoursRemaining: BALANCE.hoursPerDay,
      energy: BALANCE.maxEnergy,
      lastDailyResetDayKey: resetDayKey,
      dailyActivityCounts: {},
    },
    nextIdCounter: state.nextIdCounter + 1,
    activityLog: appendLog(state, msg, 'success', now),
  };

  return {
    nextState,
    recovered: true,
    toast: {
      id: `toast_reset0800_${resetDayKey}_${state.nextIdCounter}`,
      title: interpolate(d.toasts.newDayTitle, {
        week: state.calendar.week,
        weekday,
      }),
      detail: msg,
      tone: 'success',
    },
  };
}

export function advanceDay(state: GameState, now = Date.now()): ActionResult {
  // Advance GameClock to the next 08:00 AM strictly later than simEpochMs
  // (today 08:00 if currently between 00:00 and 07:59; tomorrow 08:00 if >= 08:00)
  const nextMorning0800Ms = getNextDailyResetMs(
    state.gameClock.simEpochMs,
    BALANCE.dailyResetHour
  );
  const deltaMin = Math.max(
    1,
    (nextMorning0800Ms - state.gameClock.simEpochMs) / 60_000
  );
  const ff = advanceGameTime(state, deltaMin, 'sleep', now);
  return {
    state: ff.state,
    toast: ff.toast,
  };
}

/**
 * Intentional Sleep-based day advancement triggered via Bed or Sleep Confirm Modal.
 * Advances clock cleanly to 08:00 next morning, settles overnight revenue/bugs, and restores full Energy.
 */
export function sleepAndAdvanceDayAction(state: GameState, now = Date.now()): ActionResult {
  const res = advanceDay(state, now);
  return {
    ...res,
    state: {
      ...res.state,
      calendar: {
        ...res.state.calendar,
        energy: BALANCE.maxEnergy,
        hoursRemaining: Math.max(res.state.calendar.hoursRemaining, BALANCE.hoursPerDay),
      },
    },
  };
}

export function dismissDailySummaryAction(state: GameState): GameState {
  if (!state.pendingDailySummary) return state;
  return {
    ...state,
    pendingDailySummary: null,
  };
}

// ---------------------------------------------------------------------------
// 2. IDEA DISCOVERY & MARKET RESEARCH
// ---------------------------------------------------------------------------

export function researchIdea(
  state: GameState,
  ideaId: string,
  useAi: boolean,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  const idea = state.ideas.find((i) => i.id === ideaId);
  if (!idea) return { state, error: d.errors.ideaNotFound };
  if (idea.researchLevel >= 2) return { state, error: d.errors.researchDone };
  if (state.calendar.hoursRemaining < BALANCE.researchHours) {
    return {
      state,
      error: interpolate(d.errors.needHours, { h: BALANCE.researchHours }),
    };
  }
  if (state.calendar.energy < BALANCE.researchEnergyCost) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: BALANCE.researchEnergyCost,
      }),
    };
  }

  let moneyCost = 0;
  let quotaCost = 0;
  let nextAiCore = reconcileAllPools(
    state.aiCore,
    getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs, now)
  );

  if (useAi) {
    const activeSubs = getActiveSubscriptions(nextAiCore);
    const activeSub = activeSubs[0];
    const researchModel =
      activeSub?.selectedModelId ??
      activeSub?.entitlements.allowedModelIds[0] ??
      'openai/gpt-4o-mini';
    const aiRes = runGameAiRequest(
      state,
      {
        accountId: activeSub?.accountId ?? null,
        modelId: researchModel,
        taskCategory: 'research',
        requestType: 'market_research',
        projectId: ideaId,
        agentId: researchModel,
        payload: {
          systemInstructions:
            'You are a startup market researcher. Analyze demand, competitors, and monetization risks.',
          userPrompt: `Evaluate "${idea.title}" (${idea.categoryLabel}) for audience: ${idea.targetAudience}.`,
        },
        desiredOutputTokens: 1_200,
        cachedFraction: 0.2,
      },
      now
    );
    if (!aiRes.ok) {
      return { state, error: aiRes.error };
    }
    nextAiCore = aiRes.nextCore;
    quotaCost = BALANCE.researchAiQuotaCost;
  } else {
    moneyCost = BALANCE.researchDeskCost;
    if (state.money < moneyCost) {
      return {
        state,
        error: interpolate(d.errors.needMoneyResearch, {
          cost: formatCurrency(moneyCost, state.locale),
        }),
      };
    }
  }

  const nextResearchLevel = (idea.researchLevel + 1) as 1 | 2;
  const nextIdeas = state.ideas.map((i) =>
    i.id === ideaId ? { ...i, researchLevel: nextResearchLevel } : i
  );
  const nextActiveProject =
    state.activeProject && state.activeProject.idea.id === ideaId
      ? {
          ...state.activeProject,
          idea: { ...state.activeProject.idea, researchLevel: nextResearchLevel },
        }
      : state.activeProject;

  const { nextSkills, levelUps } = grantSkills(
    state.skills,
    { product: 14, business: 8, ai: useAi ? 6 : 0 },
    'project',
    state.locale
  );
  const lvNote = levelUps.length > 0 ? ` (${levelUps.join(', ')})` : '';
  const ideaTitle =
    d.catalogs.ideas[idea.id as keyof typeof d.catalogs.ideas]?.title ?? idea.title;

  return {
    state: {
      ...state,
      money: Math.round((state.money - moneyCost) * 100) / 100,
      weeklyQuotaRemaining:
        Math.round((state.weeklyQuotaRemaining - quotaCost) * 100) / 100,
      aiCore: nextAiCore,
      skills: nextSkills,
      ideas: nextIdeas,
      activeProject: nextActiveProject,
      calendar: {
        ...state.calendar,
        hoursRemaining: state.calendar.hoursRemaining - BALANCE.researchHours,
        energy: Math.max(0, state.calendar.energy - BALANCE.researchEnergyCost),
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Nghiên cứu thị trường "${ideaTitle}" (${nextResearchLevel}/2).${lvNote}`
          : `Researched "${ideaTitle}" (${nextResearchLevel}/2).${lvNote}`,
        'info',
        now
      ),
    },
    toast: {
      id: `toast_res_${now}_${state.nextIdCounter}`,
      title: interpolate(d.toasts.researchTitle, { lv: nextResearchLevel }),
      detail:
        nextResearchLevel === 1
          ? d.toasts.researchDetail1
          : d.toasts.researchDetail2,
      tone: 'success',
    },
  };
}

// ---------------------------------------------------------------------------
// 3. MULTI-STAGE VIBE CODING WORKFLOW
// ---------------------------------------------------------------------------

export function startPersonalProject(
  state: GameState,
  ideaId: string,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  if (state.activeProject) return { state, error: d.errors.workspaceBusy };
  const idea = state.ideas.find((i) => i.id === ideaId);
  if (!idea) return { state, error: d.errors.ideaNotFound };
  if (isDemoEdition()) {
    if (
      state.demoState?.demoCompleted ||
      getDemoLaunchesCompleted(state) >= DEMO_MAX_LAUNCHED_PRODUCTS
    ) {
      return {
        state,
        error:
          isVietnameseLocale(state.locale)
            ? `Bản Demo đã hoàn thành (${DEMO_MAX_LAUNCHED_PRODUCTS}/${DEMO_MAX_LAUNCHED_PRODUCTS} sản phẩm phát hành) — ${DEMO_UNAVAILABLE_LABEL}.`
            : `Demo completed (${DEMO_MAX_LAUNCHED_PRODUCTS}/${DEMO_MAX_LAUNCHED_PRODUCTS} products launched) — ${DEMO_UNAVAILABLE_LABEL}.`,
      };
    }
    if (!isDemoCategoryAllowed(idea.category)) {
      return {
        state,
        error: `${idea.categoryLabel}: ${DEMO_UNAVAILABLE_LABEL}`,
      };
    }
    if (getDemoActiveProjectCount(state) >= DEMO_MAX_CONCURRENT_PROJECTS) {
      return {
        state,
        error:
          isVietnameseLocale(state.locale)
            ? 'Bản Demo chỉ cho phép 1 dự án đang phát triển tại một thời điểm.'
            : 'Demo Edition allows 1 active development project at a time.',
      };
    }
  }

  const activeSubs = getActiveSubscriptions(state.aiCore);
  const starterSub = activeSubs[0];
  const defaultAgent: AgentId = 'sparky_basic';
  const defaultApproach: ApproachId = 'structured';
  const defaultScope: MvpScopeId = 'lean_mvp';
  const ideaTitle =
    d.catalogs.ideas[idea.id as keyof typeof d.catalogs.ideas]?.title ?? idea.title;

  const project: ActivePersonalProject = {
    id: `proj_${state.nextIdCounter}`,
    idea,
    stage: 'scope',
    scopeId: defaultScope,
    selectedAgentId: defaultAgent,
    selectedProviderId: starterSub?.providerId ?? null,
    selectedAccountId: starterSub?.accountId ?? null,
    selectedSubscriptionId: starterSub?.id ?? null,
    selectedModelId:
      starterSub?.selectedModelId ??
      starterSub?.entitlements.allowedModelIds[0] ??
      null,
    selectedApproachId: defaultApproach,
    requirementsDefined: false,
    promptPrepared: false,
    uiUxDone: false,
    deploymentPrepped: false,
    stageHoursDone: 0,
    stageHoursRequired: getStageRequiredHours(
      idea,
      defaultScope,
      'ui_ux',
      AI_AGENTS[defaultAgent],
      DEV_APPROACHES[defaultApproach],
      state.ownedUpgrades
    ),
    totalHoursSpent: 0,
    totalAiQuotaSpent: 0,
    totalMoneySpent: 0,
    incidents: [],
    knownLimitationsCount: 0,
    report: null,
    buildLog: [
      isVietnameseLocale(state.locale)
        ? `Khởi tạo "${ideaTitle}" ở bước Lập kế hoạch sản phẩm.`
        : `Opened "${ideaTitle}" in Product Planning.`,
    ],
  };

  const prevDemo = state.demoState ?? createInitialDemoState();
  const nextDemoState = isDemoEdition()
    ? {
        ...prevDemo,
        consumedProjectIds: Array.from(new Set([...prevDemo.consumedProjectIds, project.id])),
      }
    : state.demoState;

  return {
    state: {
      ...state,
      ...(nextDemoState ? { demoState: nextDemoState } : {}),
      activeProject: project,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Bắt đầu lập kế hoạch dự án: ${ideaTitle}.`
          : `Started planning project: ${ideaTitle}.`,
        'info',
        now
      ),
    },
    toast: {
      id: `toast_proj_${now}_${state.nextIdCounter}`,
      title: d.toasts.projectInitTitle,
      detail: interpolate(d.toasts.projectInitDetail, { title: ideaTitle }),
      tone: 'info',
    },
  };
}

export function configureProjectScope(
  state: GameState,
  config: {
    scopeId?: MvpScopeId;
    agentId?: AgentId;
    approachId?: ApproachId;
    providerId?: string | null;
    accountId?: string | null;
    subscriptionId?: string | null;
    modelId?: string | null;
  }
): ActionResult {
  const d = getDict(state.locale);
  const project = state.activeProject;
  if (!project) return { state };
  if (project.stage !== 'scope') {
    return { state, error: d.errors.notScopeStage };
  }

  const nextAgentId = config.agentId ?? project.selectedAgentId;
  const agent = AI_AGENTS[nextAgentId];
  if (config.agentId && state.reputation < agent.unlockReputation) {
    return {
      state,
      error: interpolate(d.errors.modelNeedRep, {
        name: agent.name,
        rep: agent.unlockReputation,
      }),
    };
  }

  const nextAccountId =
    config.accountId !== undefined ? config.accountId : project.selectedAccountId;
  const acct = nextAccountId ? state.aiCore.accounts[nextAccountId] : undefined;
  const sub = acct?.subscriptionInstanceId
    ? state.aiCore.subscriptions?.[acct.subscriptionInstanceId]
    : config.subscriptionId
    ? state.aiCore.subscriptions?.[config.subscriptionId]
    : undefined;

  let nextModelId =
    config.modelId !== undefined ? config.modelId : project.selectedModelId;
  if (sub) {
    const permitted = getSelectableModelsForSubscription(state.aiCore, sub.id);
    if (nextModelId && !permitted.some((m) => m.id === nextModelId)) {
      return {
        state,
        error:
          isVietnameseLocale(state.locale)
            ? 'Mô hình không được hỗ trợ bởi gói đăng ký của tài khoản đã chọn.'
            : 'Selected model is not permitted by the chosen account subscription.',
      };
    }
    if (!nextModelId && permitted.length > 0) {
      nextModelId = sub.selectedModelId ?? permitted[0].id;
    }
  }

  const nextScope = config.scopeId ?? project.scopeId;
  const nextApproach = config.approachId ?? project.selectedApproachId;

  return {
    state: {
      ...state,
      activeProject: {
        ...project,
        scopeId: nextScope,
        selectedAgentId: nextAgentId,
        selectedProviderId:
          config.providerId !== undefined
            ? config.providerId
            : acct?.providerId ?? project.selectedProviderId,
        selectedAccountId: acct?.id ?? nextAccountId ?? null,
        selectedSubscriptionId: sub?.id ?? project.selectedSubscriptionId ?? null,
        selectedModelId: nextModelId ?? null,
        selectedApproachId: nextApproach,
        stageHoursRequired: getStageRequiredHours(
          project.idea,
          nextScope,
          'ui_ux',
          agent,
          DEV_APPROACHES[nextApproach],
          state.ownedUpgrades
        ),
      },
    },
  };
}

export function prepareProjectSpec(
  state: GameState,
  step: 'requirements' | 'prompt',
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  const project = state.activeProject;
  if (!project || project.stage !== 'scope') {
    return { state, error: d.errors.notScopeStage };
  }
  if (step === 'requirements' && project.requirementsDefined) return { state };
  if (step === 'prompt' && project.promptPrepared) return { state };

  if (state.calendar.hoursRemaining < BALANCE.specHours) {
    return {
      state,
      error: interpolate(d.errors.needHours, { h: BALANCE.specHours }),
    };
  }
  if (state.calendar.energy < BALANCE.specEnergyCost) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: BALANCE.specEnergyCost,
      }),
    };
  }

  const requirementsDefined =
    step === 'requirements' ? true : project.requirementsDefined;
  const promptPrepared = step === 'prompt' ? true : project.promptPrepared;

  const xpGrant: Partial<Record<SkillId, number>> =
    step === 'requirements' ? { product: 10 } : { ai: 10 };
  const { nextSkills } = grantSkills(
    state.skills,
    xpGrant,
    'project',
    state.locale
  );

  const logMsg =
    step === 'requirements'
      ? isVietnameseLocale(state.locale)
        ? 'Đã xác định Yêu cầu dự án rõ ràng (+Độ rõ).'
        : 'Defined clear Project Requirements (+Clarity).'
      : isVietnameseLocale(state.locale)
      ? 'Đã chuẩn bị Prompt và ràng buộc cho AI (+Kiểm soát AI).'
      : 'Prepared structured AI Prompt (+AI Control).';

  return {
    state: {
      ...state,
      skills: nextSkills,
      calendar: {
        ...state.calendar,
        hoursRemaining: state.calendar.hoursRemaining - BALANCE.specHours,
        energy: Math.max(0, state.calendar.energy - BALANCE.specEnergyCost),
      },
      activeProject: {
        ...project,
        requirementsDefined,
        promptPrepared,
        totalHoursSpent: project.totalHoursSpent + BALANCE.specHours,
        buildLog: [...project.buildLog, logMsg],
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, logMsg, 'info', now),
    },
  };
}

export function beginDevelopmentStage(
  state: GameState,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  const project = state.activeProject;
  if (!project || project.stage !== 'scope') {
    return { state, error: d.errors.notScopeStage };
  }
  const uiUxHours = getStageRequiredHours(
    project.idea,
    project.scopeId,
    'ui_ux',
    AI_AGENTS[project.selectedAgentId],
    DEV_APPROACHES[project.selectedApproachId],
    state.ownedUpgrades
  );
  const scopeName =
    d.catalogs.scopes[project.scopeId].name;

  return {
    state: {
      ...state,
      activeProject: {
        ...project,
        stage: 'ui_ux',
        stageHoursDone: 0,
        stageHoursRequired: uiUxHours,
        buildLog: [
          ...project.buildLog,
          isVietnameseLocale(state.locale)
            ? `Chuyển sang Giai đoạn 2: Thiết kế UI/UX (${scopeName} với ${project.selectedModelId ? getModelDisplayName(project.selectedModelId) : 'Chế độ thủ công'}).`
            : `Entered Stage 2: UI/UX Design (${scopeName} with ${project.selectedModelId ? getModelDisplayName(project.selectedModelId) : 'Manual mode'}).`,
        ],
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Bắt đầu Thiết kế UI/UX cho dự án "${d.catalogs.ideas[project.idea.id as keyof typeof d.catalogs.ideas]?.title ?? project.idea.title}".`
          : `Started UI/UX Design for "${project.idea.title}".`,
        'info',
        now
      ),
    },
  };
}

function pickIncidentForStage(
  project: ActivePersonalProject,
  stage: Extract<ProjectStage, 'ui_ux' | 'development' | 'testing_debug'>,
  seed: number
): DevIncident | null {
  const existingTypes = new Set(project.incidents.map((i) => i.type));
  const pool = INCIDENT_TEMPLATES.filter(
    (t) => t.stageFound === stage && !existingTypes.has(t.type)
  );
  if (pool.length === 0) return null;
  const tpl = pool[Math.abs(seed) % pool.length];
  return {
    id: `inc_${project.id}_${stage}_${project.incidents.length + 1}`,
    type: tpl.type,
    title: tpl.title,
    description: tpl.description,
    stageFound: tpl.stageFound,
    severity: tpl.severity,
    affectedMetric: tpl.affectedMetric,
    penalty: tpl.penalty,
    resolved: false,
    recommendedSkill: tpl.recommendedSkill,
    manualFixHours: tpl.manualFixHours,
    manualFixEnergy: tpl.manualFixEnergy,
    aiFixHours: tpl.aiFixHours,
    aiFixQuota: tpl.aiFixQuota,
    hireCost: tpl.hireCost,
  };
}

export function workOnProject(
  state: GameState,
  mode: 'ai_sprint' | 'manual_sprint',
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  const project = state.activeProject;
  if (!project) return { state, error: d.errors.noActiveProject };
  if (
    project.stage !== 'ui_ux' &&
    project.stage !== 'development' &&
    project.stage !== 'testing_debug'
  ) {
    return { state, error: d.errors.wrongStageSprint };
  }

  if (state.calendar.hoursRemaining < BALANCE.sprintHours) {
    return {
      state,
      error: interpolate(d.errors.needHours, { h: BALANCE.sprintHours }),
    };
  }
  if (state.calendar.energy < BALANCE.sprintEnergyCost) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: BALANCE.sprintEnergyCost,
      }),
    };
  }

  const agent = AI_AGENTS[project.selectedAgentId];
  const approach = DEV_APPROACHES[project.selectedApproachId];

  let quotaCost = 0;
  let progressAdded = BALANCE.sprintHours * BALANCE.manualSprintSpeedFactor;
  let nextAiCore = reconcileAllPools(
    state.aiCore,
    getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs, now)
  );

  if (mode === 'ai_sprint') {
    quotaCost = computeQuotaBurnPerSprint(agent, state.aiPlanId, state.ownedUpgrades);
    const cachedFrac =
      (project.promptPrepared ? 0.35 : 0.12) +
      (state.ownedUpgrades.includes('prompt_playbook') ? 0.15 : 0);
    const activeSubs = getActiveSubscriptions(nextAiCore);
    const chosenAcctId = project.selectedAccountId ?? activeSubs[0]?.accountId ?? null;
    const chosenSub = chosenAcctId
      ? nextAiCore.accounts[chosenAcctId]?.subscriptionInstanceId
        ? nextAiCore.subscriptions?.[nextAiCore.accounts[chosenAcctId].subscriptionInstanceId!]
        : activeSubs[0]
      : activeSubs[0];
    const resolvedModelId =
      project.selectedModelId ??
      chosenSub?.selectedModelId ??
      chosenSub?.entitlements.allowedModelIds[0] ??
      'openai/gpt-4o-mini';

    const aiRes = runGameAiRequest(
      state,
      {
        accountId: chosenAcctId,
        modelId: resolvedModelId,
        taskCategory: project.stage === 'ui_ux' ? 'writing' : 'coding',
        requestType: `sprint_${project.stage}`,
        projectId: project.id,
        agentId: resolvedModelId,
        payload: {
          systemInstructions: `Role: ${agent.roleTitle}. Approach: ${approach.name}.`,
          developerInstructions: project.requirementsDefined
            ? 'Follow structured acceptance criteria and guard edge cases.'
            : 'Draft implementation from brief.',
          userPrompt: `Execute ${project.stage} sprint for "${project.idea.title}" (${project.scopeId}).`,
          contextDocuments: project.idea.primarySkills.map(
            (s) => `Skill context ${s} Lv.${state.skills[s].level}`
          ),
        },
        desiredOutputTokens: 4_400,
        cachedFraction: cachedFrac,
      },
      now
    );
    if (!aiRes.ok) {
      return { state, error: aiRes.error };
    }
    nextAiCore = aiRes.nextCore;
    progressAdded = BALANCE.sprintHours;
  }

  const nextHoursDone = Math.min(
    project.stageHoursRequired,
    Math.round((project.stageHoursDone + progressAdded) * 100) / 100
  );

  // Stage-specific practical XP rewards
  const sprintXp: Partial<Record<SkillId, number>> = {
    ai: mode === 'ai_sprint' ? 11 : 2,
  };
  if (project.stage === 'ui_ux') {
    sprintXp.design = 16;
    sprintXp.product = 10;
  } else if (project.stage === 'development') {
    for (const sk of project.idea.primarySkills) {
      sprintXp[sk] = (sprintXp[sk] ?? 0) + 14;
    }
    sprintXp.technical = (sprintXp.technical ?? 0) + 8;
  } else if (project.stage === 'testing_debug') {
    sprintXp.technical = 16;
    sprintXp.product = 8;
  }

  const { nextSkills, levelUps } = grantSkills(
    state.skills,
    sprintXp,
    'project',
    state.locale
  );

  const clarity = computeRequirementsClarity({
    skills: nextSkills,
    approach,
    idea: project.idea,
    requirementsDefined: project.requirementsDefined,
    promptPrepared: project.promptPrepared,
  });
  const incidentProb = computeIncidentProbability({
    idea: project.idea,
    approach,
    skills: nextSkills,
    clarity,
    ownedUpgrades: state.ownedUpgrades,
  });

  const stageSeed =
    state.calendar.totalDaysElapsed * 19 +
    Math.round(project.totalHoursSpent * 7) +
    project.incidents.length * 23;
  const roll = ((stageSeed * 37) % 100) / 100;

  // Guarantee 1 meaningful incident on first project during development/testing
  const forceFirstProjectIncident =
    state.completedProjects.length === 0 &&
    project.incidents.length === 0 &&
    (project.stage === 'development' || project.stage === 'testing_debug');

  const nextIncidents = [...project.incidents];
  const nextLog = [...project.buildLog];
  let toast: ToastMessage | undefined;

  if (
    nextIncidents.length < 3 &&
    (forceFirstProjectIncident || roll < incidentProb * 0.65)
  ) {
    const newInc = pickIncidentForStage(project, project.stage, stageSeed);
    if (newInc) {
      nextIncidents.push(newInc);
      const locTitle =
        d.catalogs.incidents[newInc.type as keyof typeof d.catalogs.incidents]?.title ??
        newInc.title;
      const locSeverity = d.workspace.severities[newInc.severity];
      nextLog.push(
        isVietnameseLocale(state.locale)
          ? `Phát hiện sự cố (${locSeverity}): ${locTitle}.`
          : `Incident detected (${locSeverity}): ${locTitle}.`
      );
      toast = {
        id: `toast_inc_${now}_${state.nextIdCounter}`,
        title: interpolate(d.toasts.incidentFoundTitle, { title: locTitle }),
        detail: d.toasts.incidentFoundDetail,
        tone: 'warning',
      };
    }
  }

  let nextStage: ProjectStage = project.stage;
  let uiUxDone = project.uiUxDone;
  let finalStageHoursDone = nextHoursDone;
  let finalStageHoursReq = project.stageHoursRequired;

  if (nextHoursDone >= project.stageHoursRequired) {
    if (project.stage === 'ui_ux') {
      uiUxDone = true;
      nextStage = 'development';
      finalStageHoursDone = 0;
      finalStageHoursReq = getStageRequiredHours(
        project.idea,
        project.scopeId,
        'development',
        agent,
        approach,
        state.ownedUpgrades
      );
      nextLog.push(
        isVietnameseLocale(state.locale)
          ? 'Hoàn tất Thiết kế UI/UX! Chuyển sang Giai đoạn 3: Phát triển.'
          : 'UI/UX Design complete! Entered Stage 3: Development.'
      );
      if (!toast) {
        toast = {
          id: `toast_stg_${now}_${state.nextIdCounter}`,
          title: interpolate(d.toasts.stageAdvancedTitle, {
            stage: d.workspace.stages.development,
          }),
          tone: 'success',
        };
      }
    } else if (project.stage === 'development') {
      nextStage = 'testing_debug';
      finalStageHoursDone = 0;
      finalStageHoursReq = getStageRequiredHours(
        project.idea,
        project.scopeId,
        'testing_debug',
        agent,
        approach,
        state.ownedUpgrades
      );
      nextLog.push(
        isVietnameseLocale(state.locale)
          ? 'Hoàn tất Phát triển tính năng! Chuyển sang Giai đoạn 4: Kiểm thử & Sửa lỗi.'
          : 'Development complete! Entered Stage 4: Testing & Debugging.'
      );
      if (!toast) {
        toast = {
          id: `toast_stg_${now}_${state.nextIdCounter}`,
          title: interpolate(d.toasts.stageAdvancedTitle, {
            stage: d.workspace.stages.testing_debug,
          }),
          tone: 'success',
        };
      }
    } else if (project.stage === 'testing_debug') {
      nextStage = 'deployment';
      finalStageHoursDone = 1;
      finalStageHoursReq = 1;
      nextLog.push(
        isVietnameseLocale(state.locale)
          ? 'Kiểm thử hoàn tất! Hãy thực hiện Chuẩn bị triển khai (1 giờ) để xem Báo cáo Chất lượng.'
          : 'Testing complete! Run Deployment Prep (1h) to generate your Quality Report.'
      );
      if (!toast) {
        toast = {
          id: `toast_stg_${now}_${state.nextIdCounter}`,
          title: interpolate(d.toasts.stageAdvancedTitle, {
            stage: d.workspace.stages.deployment,
          }),
          tone: 'success',
        };
      }
    }
  } else {
    nextLog.push(
      isVietnameseLocale(state.locale)
        ? `${mode === 'ai_sprint' ? `Phiên AI (${agent.name})` : 'Tự làm thủ công'} (-2 giờ${quotaCost > 0 ? `, -${quotaCost} giờ hạn mức` : ''}): ${finalStageHoursDone}/${finalStageHoursReq} giờ.`
        : `${mode === 'ai_sprint' ? `AI Sprint (${agent.name})` : 'Manual Work'} (-2h${quotaCost > 0 ? `, -${quotaCost}h quota` : ''}): ${finalStageHoursDone}/${finalStageHoursReq}h.`
    );
  }

  const lvNote = levelUps.length > 0 ? ` (${levelUps.join(', ')})` : '';
  const ideaTitle =
    d.catalogs.ideas[project.idea.id as keyof typeof d.catalogs.ideas]?.title ??
    project.idea.title;

  return {
    state: {
      ...state,
      weeklyQuotaRemaining:
        Math.round((state.weeklyQuotaRemaining - quotaCost) * 100) / 100,
      aiCore: nextAiCore,
      skills: nextSkills,
      calendar: {
        ...state.calendar,
        hoursRemaining: state.calendar.hoursRemaining - BALANCE.sprintHours,
        energy: Math.max(0, state.calendar.energy - BALANCE.sprintEnergyCost),
      },
      activeProject: {
        ...project,
        stage: nextStage,
        uiUxDone,
        stageHoursDone: finalStageHoursDone,
        stageHoursRequired: finalStageHoursReq,
        totalHoursSpent: project.totalHoursSpent + BALANCE.sprintHours,
        totalAiQuotaSpent:
          Math.round((project.totalAiQuotaSpent + quotaCost) * 100) / 100,
        incidents: nextIncidents,
        buildLog: nextLog,
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Làm việc trên "${ideaTitle}"${lvNote}`
          : `Worked on "${ideaTitle}"${lvNote}`,
        'info',
        now
      ),
    },
    toast,
  };
}

export function resolveIncident(
  state: GameState,
  incidentId: string,
  method: 'manual' | 'ai' | 'hire' | 'ship_known',
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  const project = state.activeProject;
  if (!project) return { state, error: d.errors.noActiveProject };
  const inc = project.incidents.find((i) => i.id === incidentId);
  if (!inc || inc.resolved) return { state, error: d.errors.incidentMissing };

  let hoursCost = 0;
  let energyCost = 0;
  let quotaCost = 0;
  let moneyCost = 0;
  let xpGrants: Partial<Record<SkillId, number>> = {};

  if (method === 'manual') {
    hoursCost = inc.manualFixHours;
    energyCost = inc.manualFixEnergy;
    xpGrants = { [inc.recommendedSkill]: 18, technical: 12 };
  } else if (method === 'ai') {
    hoursCost = inc.aiFixHours;
    energyCost = 8;
    quotaCost = inc.aiFixQuota;
    xpGrants = { [inc.recommendedSkill]: 10, ai: 12 };
  } else if (method === 'hire') {
    hoursCost = 1;
    energyCost = 4;
    moneyCost = inc.hireCost;
    xpGrants = { product: 6 };
  }

  if (state.calendar.hoursRemaining < hoursCost) {
    return { state, error: interpolate(d.errors.needHours, { h: hoursCost }) };
  }
  if (state.calendar.energy < energyCost) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: energyCost,
      }),
    };
  }
  if (state.money < moneyCost) {
    return {
      state,
      error: interpolate(d.errors.needMoneyHire, {
        cost: formatCurrency(moneyCost, state.locale),
      }),
    };
  }

  let nextAiCore = reconcileAllPools(
    state.aiCore,
    getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs, now)
  );
  if (method === 'ai') {
    const activeSubs = getActiveSubscriptions(nextAiCore);
    const chosenAcctId = project.selectedAccountId ?? activeSubs[0]?.accountId ?? null;
    const fixModel =
      project.selectedModelId ??
      activeSubs[0]?.selectedModelId ??
      activeSubs[0]?.entitlements.allowedModelIds[0] ??
      'openai/gpt-4o-mini';
    const aiRes = runGameAiRequest(
      state,
      {
        accountId: chosenAcctId,
        modelId: fixModel,
        requestType: 'incident_patch',
        projectId: project.id,
        agentId: fixModel,
        payload: {
          systemInstructions:
            'Inspect bug report and produce a safe regression-free patch.',
          userPrompt: `Fix "${inc.title}" (${inc.severity}) affecting ${inc.affectedMetric}.`,
        },
        desiredOutputTokens: 1_800,
        cachedFraction: 0.25,
      },
      now
    );
    if (!aiRes.ok) {
      return { state, error: aiRes.error };
    }
    nextAiCore = aiRes.nextCore;
  }

  const nextIncidents = project.incidents.map((i) =>
    i.id === incidentId ? { ...i, resolved: true, resolutionMethod: method } : i
  );
  const knownLimitationsCount =
    project.knownLimitationsCount + (method === 'ship_known' ? 1 : 0);

  const { nextSkills, levelUps } = grantSkills(
    state.skills,
    xpGrants,
    'project',
    state.locale
  );

  const nextReport =
    project.deploymentPrepped
      ? evaluateProductQuality({
          idea: project.idea,
          scopeId: project.scopeId,
          agent: AI_AGENTS[project.selectedAgentId],
          approach: DEV_APPROACHES[project.selectedApproachId],
          skills: nextSkills,
          ownedUpgrades: state.ownedUpgrades,
          requirementsDefined: project.requirementsDefined,
          promptPrepared: project.promptPrepared,
          uiUxDone: project.uiUxDone,
          incidents: nextIncidents,
          seed: project.id,
          locale: state.locale,
        })
      : project.report;

  const incTitle =
    d.catalogs.incidents[inc.type as keyof typeof d.catalogs.incidents]?.title ??
    inc.title;
  const lvNote = levelUps.length > 0 ? ` (${levelUps.join(', ')})` : '';

  const logText =
    isVietnameseLocale(state.locale)
      ? `Xử lý sự cố "${incTitle}" (${method === 'manual' ? 'Tự sửa lỗi' : method === 'ai' ? 'Sửa bằng AI' : method === 'hire' ? 'Thuê sửa' : 'Giữ lại lỗi đã biết'}).${lvNote}`
      : `Resolved "${incTitle}" (${method}).${lvNote}`;

  return {
    state: {
      ...state,
      money: Math.round((state.money - moneyCost) * 100) / 100,
      weeklyQuotaRemaining:
        Math.round((state.weeklyQuotaRemaining - quotaCost) * 100) / 100,
      aiCore: nextAiCore,
      skills: nextSkills,
      calendar: {
        ...state.calendar,
        hoursRemaining: state.calendar.hoursRemaining - hoursCost,
        energy: Math.max(0, state.calendar.energy - energyCost),
      },
      activeProject: {
        ...project,
        totalHoursSpent: project.totalHoursSpent + hoursCost,
        totalAiQuotaSpent:
          Math.round((project.totalAiQuotaSpent + quotaCost) * 100) / 100,
        totalMoneySpent: project.totalMoneySpent + moneyCost,
        incidents: nextIncidents,
        knownLimitationsCount,
        report: nextReport,
        buildLog: [...project.buildLog, logText],
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        logText,
        method === 'ship_known' ? 'warning' : 'success',
        now
      ),
    },
    toast: {
      id: `toast_fix_${now}_${state.nextIdCounter}`,
      title:
        method === 'ship_known'
          ? d.toasts.incidentKnownTitle
          : d.toasts.incidentFixedTitle,
      detail: `${incTitle}${lvNote}`,
      tone: method === 'ship_known' ? 'warning' : 'success',
    },
  };
}

export function prepareDeployment(
  state: GameState,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  const project = state.activeProject;
  if (!project || project.stage !== 'deployment') {
    return { state, error: d.errors.finishTestingFirst };
  }
  if (project.deploymentPrepped && project.report) return { state };

  if (state.calendar.hoursRemaining < 1) {
    return { state, error: interpolate(d.errors.needHours, { h: 1 }) };
  }
  if (state.calendar.energy < 8) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: 8,
      }),
    };
  }

  const report = evaluateProductQuality({
    idea: project.idea,
    scopeId: project.scopeId,
    agent: AI_AGENTS[project.selectedAgentId],
    approach: DEV_APPROACHES[project.selectedApproachId],
    skills: state.skills,
    ownedUpgrades: state.ownedUpgrades,
    requirementsDefined: project.requirementsDefined,
    promptPrepared: project.promptPrepared,
    uiUxDone: project.uiUxDone,
    incidents: project.incidents,
    seed: project.id,
    locale: state.locale,
  });

  const { nextSkills } = grantSkills(
    state.skills,
    { technical: 6, product: 6 },
    'project',
    state.locale
  );

  return {
    state: {
      ...state,
      skills: nextSkills,
      calendar: {
        ...state.calendar,
        hoursRemaining: state.calendar.hoursRemaining - 1,
        energy: Math.max(0, state.calendar.energy - 8),
      },
      activeProject: {
        ...project,
        deploymentPrepped: true,
        totalHoursSpent: project.totalHoursSpent + 1,
        report,
        buildLog: [
          ...project.buildLog,
          isVietnameseLocale(state.locale)
            ? `Đã chuẩn bị triển khai: Chất lượng sản phẩm ${report.overallScore}/100 (${report.grade}).`
            : `Deployment prepared: Quality ${report.overallScore}/100 (${report.grade}).`,
        ],
      },
      nextIdCounter: state.nextIdCounter + 1,
    },
    toast: {
      id: `toast_ready_${now}_${state.nextIdCounter}`,
      title: d.toasts.deployReadyTitle,
      detail: interpolate(d.toasts.deployReadyDetail, {
        score: report.overallScore,
        grade: report.grade,
      }),
      tone: 'success',
    },
  };
}

export function publishPersonalProject(
  state: GameState,
  channelId: DistributionChannelId,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  const project = state.activeProject;
  if (!project || project.stage !== 'deployment') {
    return { state, error: d.errors.finishTestingFirst };
  }
  if (!project.deploymentPrepped || !project.report) {
    return { state, error: d.errors.needPrepDeploy };
  }

  const channel = DISTRIBUTION_CHANNELS[channelId];
  const channelName = d.catalogs.channels[channelId].name;

  if (state.money < channel.launchCost) {
    return {
      state,
      error: interpolate(d.errors.needMoneyLaunch, {
        cost: formatCurrency(channel.launchCost, state.locale),
        channel: channelName,
      }),
    };
  }
  if (project.report.overallScore < channel.minQualityScore) {
    return {
      state,
      error: interpolate(d.errors.channelMinQuality, {
        channel: channelName,
        q: channel.minQualityScore,
        cur: project.report.overallScore,
      }),
    };
  }
  if (project.report.metrics.stability < channel.minStabilityScore) {
    return {
      state,
      error: interpolate(d.errors.channelMinStability, {
        channel: channelName,
        s: channel.minStabilityScore,
        cur: project.report.metrics.stability,
      }),
    };
  }

  const initialUsers =
    channel.initialUsersMax === 0
      ? 0
      : channel.initialUsersMin +
        (state.nextIdCounter %
          (channel.initialUsersMax - channel.initialUsersMin + 1));

  const scope = MVP_SCOPES[project.scopeId];
  const repGain =
    project.report.overallScore >= 68
      ? 4
      : project.report.overallScore >= 50
      ? 2
      : 1;

  const completionXp: Partial<Record<SkillId, number>> = {
    business: 14,
    ai: 8,
  };
  for (const sk of project.idea.primarySkills) {
    completionXp[sk] = 16;
  }
  const { nextSkills, levelUps } = grantSkills(
    state.skills,
    completionXp,
    'project',
    state.locale
  );

  const locIdea = d.catalogs.ideas[project.idea.id as keyof typeof d.catalogs.ideas];
  const prodName = locIdea?.title ?? project.idea.title;
  const prodCat = locIdea?.cat ?? project.idea.categoryLabel;

  const newProduct: PublishedProduct = {
    id: `prod_${state.nextIdCounter}`,
    name: prodName,
    category: project.idea.category,
    categoryLabel: prodCat,
    version: 'v1.0',
    channelId,
    publishedDay: state.calendar.totalDaysElapsed + 1,
    report: project.report,
    marketDemand: Math.min(
      100,
      Math.round(project.idea.trueMarketDemand * (1 + scope.demandReachBonus))
    ),
    monetizationPotential: project.idea.monetizationPotential,
    competitorPressure: project.idea.competitorPressure,
    totalUsers: initialUsers,
    activeUsers: initialUsers,
    newUsersLastDay: initialUsers,
    retentionRate: 0.72,
    churnRate: 0.28,
    rating: Math.round((1.8 + (project.report.overallScore / 100) * 2.8) * 10) / 10,
    dailyRevenue: 0,
    dailyServerCost: 0,
    dailyMaintenanceCost: 0,
    stability: project.report.metrics.stability,
    demandMultiplier: 1.0,
    demandTrend: 'steady',
    knownBugs: project.knownLimitationsCount,
    daysLive: 0,
    lifetimeRevenue: 0,
    lifetimeExpenses: channel.launchCost,
    updateHistory: [
      {
        version: 'v1.0',
        summary: `${channelName} (${project.report.overallScore}/100 ${project.report.grade}).`,
        day: state.calendar.totalDaysElapsed + 1,
      },
    ],
  };

  const completedRecord = {
    id: `done_${state.nextIdCounter}`,
    title: prodName,
    category: project.idea.category,
    categoryLabel: prodCat,
    agentId: project.selectedAgentId,
    approachId: project.selectedApproachId,
    scopeId: project.scopeId,
    channelId,
    report: project.report,
    totalHoursSpent: project.totalHoursSpent,
    totalAiQuotaSpent: project.totalAiQuotaSpent,
    incidentsResolved: project.incidents.filter(
      (i) => i.resolved && i.resolutionMethod !== 'ship_known'
    ).length,
    knownLimitationsCount: project.knownLimitationsCount,
    completedDay: state.calendar.totalDaysElapsed + 1,
  };

  const prevDemo = state.demoState ?? createInitialDemoState();
  const nextLaunchedIds = isDemoEdition()
    ? Array.from(new Set([...prevDemo.launchedProductIds, newProduct.id]))
    : prevDemo.launchedProductIds;
  const reachedDemoEnd =
    isDemoEdition() && nextLaunchedIds.length >= DEMO_MAX_LAUNCHED_PRODUCTS;
  const nextDemoState = isDemoEdition()
    ? {
        ...prevDemo,
        slotsConsumed: Math.max(prevDemo.slotsConsumed, nextLaunchedIds.length),
        launchedProductIds: nextLaunchedIds,
        demoCompleted: prevDemo.demoCompleted || reachedDemoEnd,
        completedAtSimMs:
          prevDemo.completedAtSimMs ??
          (reachedDemoEnd ? state.gameClock.simEpochMs : null),
        endingModalDismissed:
          reachedDemoEnd && !prevDemo.demoCompleted
            ? false
            : prevDemo.endingModalDismissed,
      }
    : state.demoState;

  const nextBase: GameState = {
    ...state,
    ...(nextDemoState ? { demoState: nextDemoState } : {}),
    money: Math.round((state.money - channel.launchCost) * 100) / 100,
    reputation: state.reputation + repGain,
    skills: nextSkills,
    activeProject: null,
    publishedProducts: [newProduct, ...state.publishedProducts],
    completedProjects: [completedRecord, ...state.completedProjects],
    nextIdCounter: state.nextIdCounter + 1,
  };

  const studioTier = computeStudioTier(nextBase);
  const lvNote = levelUps.length > 0 ? ` (${levelUps.join(', ')})` : '';

  return {
    state: {
      ...nextBase,
      studioTier,
      activityLog: appendLog(
        nextBase,
        isVietnameseLocale(state.locale)
          ? `Đã phát hành "${prodName}" v1.0 trên ${channelName} (${initialUsers} người dùng ban đầu).${lvNote}`
          : `Published "${prodName}" v1.0 on ${channelName} (${initialUsers} initial users).${lvNote}`,
        'success',
        now
      ),
    },
    toast: {
      id: `toast_pub_${now}_${state.nextIdCounter}`,
      title: interpolate(d.toasts.publishedTitle, { name: prodName }),
      detail: interpolate(d.toasts.publishedDetail, {
        users: initialUsers,
        channel: channelName,
      }),
      tone: 'success',
    },
  };
}

export function abandonActiveProject(
  state: GameState,
  now = Date.now()
): ActionResult {
  if (!state.activeProject) return { state };
  const d = getDict(state.locale);
  const title =
    d.catalogs.ideas[state.activeProject.idea.id as keyof typeof d.catalogs.ideas]
      ?.title ?? state.activeProject.idea.title;
  return {
    state: {
      ...state,
      activeProject: null,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Đã tạm gác dự án "${title}".`
          : `Shelved project "${title}".`,
        'warning',
        now
      ),
    },
  };
}

// ---------------------------------------------------------------------------
// 4. CUSTOMER ACQUISITION & LIVE PRODUCT UPDATES
// ---------------------------------------------------------------------------

export function runMarketingCampaign(
  state: GameState,
  productId: string,
  campaignId: string,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  const product = state.publishedProducts.find((p) => p.id === productId);
  if (!product) return { state, error: d.errors.productNotFound };
  const campaign = MARKETING_CAMPAIGNS_BY_ID[campaignId];
  if (!campaign) return { state, error: d.errors.campaignNotFound };

  if (state.reputation < campaign.minReputation) {
    return {
      state,
      error: interpolate(d.errors.needRep, {
        rep: campaign.minReputation,
        cur: state.reputation,
      }),
    };
  }
  if (state.calendar.hoursRemaining < campaign.hoursCost) {
    return {
      state,
      error: interpolate(d.errors.needHours, { h: campaign.hoursCost }),
    };
  }
  if (state.calendar.energy < campaign.energyCost) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: campaign.energyCost,
      }),
    };
  }
  if (state.money < campaign.moneyCost) {
    return {
      state,
      error: interpolate(d.errors.needMoneyCampaign, {
        cost: formatCurrency(campaign.moneyCost, state.locale),
      }),
    };
  }

  const { newUsers, retentionShift } = computeMarketingAcquisition(
    campaign,
    product,
    state.skills,
    state.nextIdCounter
  );

  const nextProducts = state.publishedProducts.map((p) => {
    if (p.id !== productId) return p;
    return {
      ...p,
      totalUsers: p.totalUsers + newUsers,
      activeUsers: p.activeUsers + newUsers,
      newUsersLastDay: p.newUsersLastDay + newUsers,
      retentionRate: clamp(
        Math.round((p.retentionRate + retentionShift) * 100) / 100,
        0.35,
        0.96
      ),
      lifetimeExpenses:
        Math.round((p.lifetimeExpenses + campaign.moneyCost) * 100) / 100,
    };
  });

  const { nextSkills, levelUps } = grantSkills(
    state.skills,
    { business: 14, product: 6 },
    'project',
    state.locale
  );
  const lvNote = levelUps.length > 0 ? ` (${levelUps.join(', ')})` : '';
  const campTitle =
    d.catalogs.marketing[campaign.id as keyof typeof d.catalogs.marketing]?.title ??
    campaign.title;

  return {
    state: {
      ...state,
      money: Math.round((state.money - campaign.moneyCost) * 100) / 100,
      skills: nextSkills,
      publishedProducts: nextProducts,
      calendar: {
        ...state.calendar,
        hoursRemaining: state.calendar.hoursRemaining - campaign.hoursCost,
        energy: Math.max(0, state.calendar.energy - campaign.energyCost),
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        `${campTitle} (${product.name}): +${newUsers}${lvNote}`,
        'success',
        now
      ),
    },
    toast: {
      id: `toast_mkt_${now}_${state.nextIdCounter}`,
      title: interpolate(d.toasts.marketingTitle, { users: newUsers }),
      detail: `${campTitle} — ${product.name}`,
      tone: 'success',
    },
  };
}

/**
 * Configures the monetization model & pricing on a delivered Studio Product (`ProductRecord`).
 */
export function setProductMonetizationAction(
  state: GameState,
  productId: string,
  monetizationModel: ProductMonetizationModel,
  customPricingUsd?: number,
  now = Date.now(),
  monetizationModels?: ProductMonetizationModel[]
): ActionResult {
  const existing = (state.productRegistry ?? []).find((p) => p.productId === productId);
  if (!existing) {
    return {
      state,
      error: isVietnameseLocale(state.locale) ? 'Không tìm thấy sản phẩm Studio.' : 'Product not found.',
    };
  }
  const requestedModels =
    monetizationModels && monetizationModels.length > 0
      ? monetizationModels
      : [monetizationModel];
  const validation = validateMonetizationCombination(requestedModels);
  if (!validation.valid) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? validation.conflictsVi[0]
          : validation.conflictsEn[0],
    };
  }
  const primaryModel = validation.models[0] ?? monetizationModel;
  const def = getDefaultMonetizationForCategory(existing.category, primaryModel);
  const pricingUsd =
    typeof customPricingUsd === 'number' && customPricingUsd >= 0
      ? Math.round(customPricingUsd * 100) / 100
      : def.pricingUsd;

  const baseMetrics =
    existing.businessMetrics ??
    (() => ({
      monetizationModel: def.model,
      monetizationModels: validation.models,
      pricingUsd,
      awarenessScore: 0,
      dailyVisitors: 0,
      activeUsers: 0,
      payingCustomers: 0,
      leads: 0,
      qualifiedLeads: 0,
      conversionRate: 0,
      retentionRate: 0.8,
      churnRate: 0.2,
      dailyRevenue: 0,
      dailyHostingCost: 0,
      dailyInfraCost: 0,
      dailyMaintenanceCost: 0,
      dailyMarketingSpent: 0,
      dailyNetProfit: 0,
      developmentAiCost: existing.totalEstimatedCost,
      lifetimeRevenue: 0,
      lifetimeOperatingCost: 0,
      lifetimeMarketingCost: 0,
      netLifetimeProfit: -existing.totalEstimatedCost,
      breakEvenPct: 0,
      daysLive: 0,
      dailyHistory: [],
    }))();

  const nextRegistry = (state.productRegistry ?? []).map((p) =>
    p.productId === productId
      ? {
          ...p,
          businessMetrics: {
            ...baseMetrics,
            monetizationModel: primaryModel,
            monetizationModels: validation.models,
            pricingUsd,
          },
        }
      : p
  );

  const msg =
    isVietnameseLocale(state.locale)
      ? `Cập nhật mô hình doanh thu "${existing.title}": ${validation.models.join(' + ')} (${formatCurrency(pricingUsd, state.locale)}).`
      : `Updated monetization for "${existing.title}": ${validation.models.join(' + ')} (${formatCurrency(pricingUsd, state.locale)}).`;

  return {
    state: {
      ...state,
      productRegistry: nextRegistry,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'info', now),
    },
  };
}

export function applyBusinessStrategyAction(
  state: GameState,
  productId: string,
  patch: ProductBusinessStrategyPatch,
  now = Date.now()
): ActionResult {
  const existing = (state.productRegistry ?? []).find((p) => p.productId === productId);
  if (!existing) {
    return {
      state,
      error: isVietnameseLocale(state.locale) ? 'Không tìm thấy sản phẩm Studio.' : 'Product not found.',
    };
  }
  const baseRes = setProductMonetizationAction(
    state,
    productId,
    patch.monetizationModel,
    patch.pricingUsd,
    now,
    patch.monetizationModels
  );
  if (baseRes.error) return baseRes;
  const nextRegistry = (baseRes.state.productRegistry ?? []).map((p) =>
    p.productId === productId && p.businessMetrics
      ? {
          ...p,
          businessMetrics: {
            ...p.businessMetrics,
            pricingTiersCount: patch.pricingTiersCount,
            freeFeatureRatio: patch.freeFeatureRatio,
            trialDays: patch.trialDays,
            targetMonthlyMarketingBudgetUsd: patch.targetMonthlyMarketingBudgetUsd,
            refundRatePct: patch.refundRatePct,
            customMonthlyOtherOpexUsd: patch.customMonthlyOtherOpexUsd,
          },
        }
      : p
  );
  const bizDayKey = getSimDayKey(state.gameClock.simEpochMs);
  const bizStratXp = grantSkillRewardsWithLedger(baseRes.state, {
    eventKeyPrefix: `biz_strategy_${productId}_${bizDayKey}`,
    grants: { business: 18, product: 12 },
    bucket: 'project',
    sourceSystem: 'business_strategy',
    sourceActivityId: productId,
    productId,
    labelEn: `Business Strategy updated: ${existing.title}`,
    labelVi: `Chiến lược kinh doanh: ${existing.title}`,
  });
  const xpNote = formatSkillXpSummary(bizStratXp.grantedBySkill, state.locale);
  const msg =
    isVietnameseLocale(state.locale)
      ? `Đã áp dụng Chiến lược Kinh doanh mới cho "${existing.title}": ${patch.monetizationModel} (${formatCurrency(patch.pricingUsd, state.locale)})${xpNote ? ` • ${xpNote}` : ''}.`
      : `Applied Business Strategy to "${existing.title}": ${patch.monetizationModel} (${formatCurrency(patch.pricingUsd, state.locale)})${xpNote ? ` • ${xpNote}` : ''}.`;

  return {
    state: {
      ...baseRes.state,
      skills: bizStratXp.nextSkills,
      skillLedger: bizStratXp.nextLedger,
      productRegistry: nextRegistry,
      nextIdCounter: baseRes.state.nextIdCounter + 1,
      activityLog: appendLog(baseRes.state, msg, 'success', now),
    },
    toast: {
      id: `toast_bizstrat_${now}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Đã áp dụng Chiến lược Kinh doanh' : 'Business Strategy Applied',
      detail: msg,
      tone: 'success',
    },
  };
}

export function getMarketingCapacitySummary(state: GameState): {
  maxConcurrent: number;
  runningCount: number;
  availableSlots: number;
  activeAiSubscriptions: number;
} {
  const activeAiSubscriptions = getActiveSubscriptions(state.aiCore).length;
  const upgradeBonus =
    (state.ownedUpgrades.includes('micro_studio') ? 1 : 0) +
    (state.ownedUpgrades.includes('prompt_playbook') ? 1 : 0);
  const repBonus = state.reputation >= 8 ? 1 : 0;
  // Solo founder can run 1 manual campaign; each active AI plan adds +2 delegated campaign slots!
  const maxConcurrent = Math.min(
    8,
    1 + activeAiSubscriptions * 2 + upgradeBonus + repBonus
  );
  const runningCount = (state.marketingCampaigns ?? []).filter(
    (c) => c.status === 'running'
  ).length;
  return {
    maxConcurrent,
    runningCount,
    availableSlots: Math.max(0, maxConcurrent - runningCount),
    activeAiSubscriptions,
  };
}

/**
 * Starts a concurrent background Marketing Campaign on the GameClock targeting a ProductRecord or PublishedProduct.
 * Multiple unrelated campaigns can run in parallel up to company workforce / AI agent capacity.
 */
export function startMarketingActivityAction(
  state: GameState,
  productId: string,
  campaignId: string,
  aiAssisted = false,
  now = Date.now(),
  customOptions?: { budgetUsd?: number; durationSimMinutes?: number }
): ActionResult & { campaignRecord?: MarketingCampaignRecord } {
  const d = getDict(state.locale);
  const studioProduct = (state.productRegistry ?? []).find(
    (p) => p.productId === productId
  );
  const legacyProduct = state.publishedProducts.find((p) => p.id === productId);
  if (!studioProduct && !legacyProduct) {
    return failAction(state, 'product_not_found');
  }
  const campaign = MARKETING_CAMPAIGNS_BY_ID[campaignId];
  if (!campaign) {
    return failAction(state, {
      code: 'campaign_not_found',
      owningSystem: 'marketing',
      resourceCategory: 'system',
      budgetCategory: 'none',
      entityId: campaignId,
      retryable: false,
      suggestedAction: 'open_marketing_management',
      severity: 'error',
    });
  }

  const campTitle =
    d.catalogs.marketing[campaign.id as keyof typeof d.catalogs.marketing]?.title ??
    campaign.title;
  const targetTitle = studioProduct?.title ?? legacyProduct?.name ?? 'Product';

  const mktComp = isDemoEdition()
    ? evaluateMarketingCampaignCompetency(campaign.id, state.academy, state.skills)
    : null;
  if (mktComp && !mktComp.unlocked && mktComp.missing.length > 0) {
    const firstMiss = mktComp.missing[0];
    return failAction(state, {
      code: 'academy_prerequisite_incomplete',
      owningSystem: 'academy',
      resourceCategory: 'academy_prerequisite',
      budgetCategory: 'none',
      entityId: firstMiss.lessonId,
      entityLabel: isVietnameseLocale(state.locale)
        ? firstMiss.lessonTitleVi
        : firstMiss.lessonTitleEn,
      params: {
        conceptId: firstMiss.conceptId,
        lessonId: firstMiss.lessonId,
        campaignId: campaign.id,
      },
      retryable: true,
      suggestedAction: 'open_academy',
      severity: 'error',
    });
  }

  const cap = getMarketingCapacitySummary(state);
  if (cap.availableSlots <= 0) {
    return failAction(state, {
      code: 'marketing_capacity_reached',
      owningSystem: 'marketing',
      resourceCategory: 'agent_capacity',
      budgetCategory: 'none',
      entityId: campaign.id,
      entityLabel: campTitle,
      requiredAmount: cap.runningCount + 1,
      availableAmount: cap.maxConcurrent,
      shortfall: 1,
      unit: 'slots',
      retryable: true,
      suggestedAction: 'open_marketing_management',
      severity: 'warning',
    });
  }

  const alreadyRunningSame = (state.marketingCampaigns ?? []).some(
    (c) => c.productId === productId && c.defId === campaignId && c.status === 'running'
  );
  if (alreadyRunningSame) {
    return failAction(state, {
      code: 'campaign_already_running',
      owningSystem: 'marketing',
      resourceCategory: 'schedule',
      budgetCategory: 'none',
      entityId: campaign.id,
      entityLabel: campTitle,
      retryable: true,
      suggestedAction: 'open_marketing_management',
      severity: 'info',
    });
  }

  if (state.reputation < campaign.minReputation) {
    return failAction(state, {
      code: 'insufficient_reputation',
      owningSystem: 'marketing',
      resourceCategory: 'system',
      budgetCategory: 'none',
      entityId: campaign.id,
      entityLabel: campTitle,
      requiredAmount: campaign.minReputation,
      availableAmount: state.reputation,
      shortfall: Math.max(0, campaign.minReputation - state.reputation),
      unit: 'reputation',
      retryable: true,
      suggestedAction: 'open_products',
      severity: 'warning',
    });
  }

  const effectiveBudgetUsd =
    typeof customOptions?.budgetUsd === 'number' && customOptions.budgetUsd > 0
      ? Math.round(customOptions.budgetUsd * 100) / 100
      : campaign.moneyCost;

  const hoursNeeded = aiAssisted
    ? Math.max(0.5, Math.round(campaign.hoursCost * 50) / 100)
    : campaign.hoursCost;
  const energyNeeded = aiAssisted
    ? Math.max(2, Math.round(campaign.energyCost * 0.35))
    : campaign.energyCost;

  if (!aiAssisted && state.calendar.hoursRemaining < hoursNeeded) {
    return failAction(state, {
      code: 'insufficient_hours',
      owningSystem: 'marketing',
      resourceCategory: 'schedule',
      budgetCategory: 'none',
      entityId: campaign.id,
      entityLabel: campTitle,
      requiredAmount: hoursNeeded,
      availableAmount: Math.max(0, state.calendar.hoursRemaining),
      shortfall: Math.max(0, Math.round((hoursNeeded - state.calendar.hoursRemaining) * 100) / 100),
      unit: 'hours',
      retryable: true,
      suggestedAction: 'none',
      severity: 'warning',
    });
  }
  if (state.calendar.energy < energyNeeded) {
    return failAction(state, {
      code: 'insufficient_energy',
      owningSystem: 'marketing',
      resourceCategory: 'schedule',
      budgetCategory: 'none',
      entityId: campaign.id,
      entityLabel: campTitle,
      requiredAmount: energyNeeded,
      availableAmount: Math.max(0, state.calendar.energy),
      shortfall: Math.max(0, energyNeeded - state.calendar.energy),
      unit: 'energy',
      retryable: true,
      suggestedAction: 'none',
      severity: 'warning',
    });
  }
  if (state.money < effectiveBudgetUsd) {
    const availCash = Math.max(0, Math.round(state.money * 100) / 100);
    return failAction(state, {
      code: 'not_enough_budget_for_marketing',
      owningSystem: 'marketing',
      resourceCategory: 'company_cash',
      budgetCategory: 'company_cash',
      entityId: campaign.id,
      entityLabel: campTitle,
      requiredAmount: effectiveBudgetUsd,
      availableAmount: availCash,
      shortfall: Math.max(0, Math.round((effectiveBudgetUsd - availCash) * 100) / 100),
      unit: 'usd',
      retryable: true,
      suggestedAction: 'adjust_marketing_budget',
      severity: 'error',
    });
  }
  const durationSimMin =
    typeof customOptions?.durationSimMinutes === 'number' &&
    customOptions.durationSimMinutes >= 15
      ? Math.round(customOptions.durationSimMinutes)
      : Math.max(
          45,
          Math.min(BALANCE.marketingDurationSimMinutes, Math.round(hoursNeeded * 60))
        );
  const recordId = `cmp_${campaign.id}_${state.gameClock.simEpochMs}_${state.nextIdCounter}`;

  const sched = scheduleActivity(state.gameClock, {
    id: recordId,
    type: 'marketing',
    lane: 'background',
    title: `${campTitle} — ${targetTitle}`,
    durationSimMinutes: durationSimMin,
    payload: {
      productId,
      campaignId,
      campaignRecordId: recordId,
      aiAssisted,
      customBudgetUsd: effectiveBudgetUsd,
    },
  });
  if (!sched.ok) return failAction(state, sched.reason);

  const newRecord: MarketingCampaignRecord = {
    campaignId: recordId,
    defId: campaign.id,
    productId,
    campaignType: campaign.campaignType ?? campaign.id.replace(/^mkt_/, ''),
    acquisitionSource: campaign.acquisitionSource ?? 'organic',
    title: campTitle,
    targetAudience: studioProduct?.category ?? legacyProduct?.categoryLabel ?? 'General',
    campaignGoal: campaign.recommendedFor,
    assignedAgentLabel: aiAssisted ? `AI ${campTitle} Agent` : 'Founder',
    aiAssisted,
    budget: effectiveBudgetUsd,
    energyCost: energyNeeded,
    estimatedDurationMinutes: durationSimMin,
    actualDurationMinutes: durationSimMin,
    startedAtSimMs: state.gameClock.simEpochMs,
    completesAtSimMs: state.gameClock.simEpochMs + durationSimMin * 60_000,
    status: 'running',
    progress: 0,
    metrics: {
      reach: 0,
      impressions: 0,
      clicks: 0,
      visitors: 0,
      leads: 0,
      qualifiedLeads: 0,
      engagementRate: 0,
      conversions: 0,
      acquisitionCostUsd: effectiveBudgetUsd,
      roiPct: 0,
    },
  };

  const mktCharge = recordCanonicalFinancialEvent({
    moneyUsd: state.money,
    ledger: state.financialLedger,
    eventKey: `mkt_manual_${recordId}`,
    timestampSimMs: state.gameClock.simEpochMs,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
    type: 'expense',
    category: 'marketing_campaign',
    amountUsd: effectiveBudgetUsd,
    descriptionEn: `[Manual Campaign • ${targetTitle}] ${campTitle}`,
    descriptionVi: `[Chiến dịch thủ công • ${targetTitle}] ${campTitle}`,
    productId,
    campaignId: recordId,
    source: 'manual',
    accountingClass: 'actual',
    allowOverdraft: false,
  });
  if (!mktCharge.ok) {
    return failAction(state, {
      code: 'insufficient_company_cash',
      owningSystem: 'marketing',
      resourceCategory: 'company_cash',
      budgetCategory: 'company_cash',
      entityId: productId,
      entityLabel: campTitle,
      requiredAmount: effectiveBudgetUsd,
      availableAmount: state.money,
      shortfall: mktCharge.shortfallUsd ?? Math.max(0, roundUsd(effectiveBudgetUsd - state.money)),
      unit: 'usd',
      retryable: true,
      suggestedAction: 'adjust_marketing_budget',
      severity: 'warning',
    });
  }

  const nextProductRegistry =
    studioProduct && effectiveBudgetUsd > 0
      ? applyProductMarketingSpendDeltas(state.productRegistry ?? [], {
          [productId]: effectiveBudgetUsd,
        })
      : state.productRegistry ?? [];

  const nextAcademyAfterMkt =
    mktComp && mktComp.unlocked && mktComp.appliedCompetencyId
      ? recordPracticalConceptApplication(
          state.academy ?? createInitialAcademyState(),
          [COMPETENCY_BY_ID[mktComp.appliedCompetencyId].conceptId],
          state.gameClock.simEpochMs
        )
      : state.academy;

  return {
    campaignRecord: newRecord,
    state: {
      ...state,
      ...(nextAcademyAfterMkt ? { academy: nextAcademyAfterMkt } : {}),
      money: mktCharge.nextMoneyUsd,
      financialLedger: mktCharge.nextLedger,
      productRegistry: nextProductRegistry,
      gameClock: sched.clock,
      marketingCampaigns: [newRecord, ...(state.marketingCampaigns ?? [])].slice(0, 40),
      calendar: {
        ...state.calendar,
        hoursRemaining: aiAssisted
          ? state.calendar.hoursRemaining
          : Math.max(
              0,
              Math.round((state.calendar.hoursRemaining - hoursNeeded) * 100) / 100
            ),
        energy: Math.max(0, state.calendar.energy - energyNeeded),
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Triển khai chiến dịch song song "${campTitle}" cho "${targetTitle}" (-${formatCurrency(effectiveBudgetUsd, state.locale)}, ${Math.round((durationSimMin / 60) * 10) / 10}g).`
          : `Launched background marketing "${campTitle}" for "${targetTitle}" (-${formatCurrency(effectiveBudgetUsd, state.locale)}, ${Math.round((durationSimMin / 60) * 10) / 10}h).`,
        'info',
        now
      ),
    },
  };
}

function completeMarketingActivity(
  state: GameState,
  activity: ScheduledActivity,
  now: number
): { nextState: GameState; toast?: ToastMessage } {
  const productId = String(activity.payload.productId ?? '');
  const campaignId = String(activity.payload.campaignId ?? '');
  const campaignRecordId = String(activity.payload.campaignRecordId ?? activity.id);
  const aiAssisted = Boolean(activity.payload.aiAssisted);
  const campaign = MARKETING_CAMPAIGNS_BY_ID[campaignId];
  if (!campaign) return { nextState: state };

  const d = getDict(state.locale);
  const campTitle =
    d.catalogs.marketing[campaign.id as keyof typeof d.catalogs.marketing]?.title ??
    campaign.title;
  const mktDayKey = getSimDayKey(state.gameClock.simEpochMs);
  const mktCountKey = `mkt_count_${mktDayKey}`;
  const prevMktCountToday = state.skillLedger?.dailyCategoryXp?.[mktCountKey] ?? 0;
  const mktScale = prevMktCountToday < 3 ? 1.0 : prevMktCountToday < 6 ? 0.5 : 0.2;
  const mktXpRes = grantSkillRewardsWithLedger(state, {
    eventKeyPrefix: `mkt_complete_${campaignRecordId}`,
    grants: {
      business: Math.max(2, Math.round(16 * mktScale)),
      product: Math.max(1, Math.round(8 * mktScale)),
      ...(aiAssisted ? { ai: Math.max(1, Math.round(8 * mktScale)) } : {}),
    },
    bucket: 'project',
    sourceSystem: 'marketing',
    sourceActivityId: campaignRecordId,
    productId,
    labelEn: `Marketing campaign: ${campTitle}`,
    labelVi: `Chiến dịch Marketing: ${campTitle}`,
  });
  const nextSkills = mktXpRes.nextSkills;
  const nextSkillLedger: SkillProgressionLedger = {
    ...mktXpRes.nextLedger,
    dailyCategoryXp: {
      ...(mktXpRes.nextLedger.dailyCategoryXp ?? {}),
      [mktCountKey]: prevMktCountToday + 1,
    },
  };
  const levelUps = mktXpRes.levelUps;
  const lvNote = levelUps.length > 0 ? ` (${levelUps.join(', ')})` : '';

  const studioProd = (state.productRegistry ?? []).find(
    (p) => p.productId === productId
  );
  if (studioProd) {
    const def = getDefaultMonetizationForCategory(studioProd.category);
    const curMetrics =
      studioProd.businessMetrics ??
      ({
        monetizationModel: def.model,
        pricingUsd: def.pricingUsd,
        awarenessScore: 0,
        dailyVisitors: 0,
        activeUsers: 0,
        payingCustomers: 0,
        leads: 0,
        qualifiedLeads: 0,
        conversionRate: 0,
        retentionRate: 0.8,
        churnRate: 0.2,
        dailyRevenue: 0,
        dailyHostingCost: 0,
        dailyInfraCost: 0,
        dailyMaintenanceCost: 0,
        dailyMarketingSpent: 0,
        dailyNetProfit: 0,
        developmentAiCost: studioProd.totalEstimatedCost,
        lifetimeRevenue: 0,
        lifetimeOperatingCost: 0,
        lifetimeMarketingCost: 0,
        netLifetimeProfit: -studioProd.totalEstimatedCost,
        breakEvenPct: 0,
        daysLive: 0,
        dailyHistory: [],
      });
    const customBudgetUsd =
      typeof activity.payload.customBudgetUsd === 'number' && activity.payload.customBudgetUsd > 0
        ? activity.payload.customBudgetUsd
        : undefined;
    const mkt = applyMarketingCampaignToProduct({
      metrics: curMetrics,
      campaign,
      qualityScore: studioProd.qualityScore,
      knownIssuesCount: studioProd.knownIssues.filter((i) => !i.resolved).length,
      skills: nextSkills,
      reputation: state.reputation,
      seed: state.nextIdCounter + state.calendar.totalDaysElapsed * 17 + Math.round(activity.startedAtSimMs / 60_000),
      aiAssisted,
      customBudgetUsd,
      productStrategy: studioProd.productStrategy,
      alreadyAccountedSpend: true,
    });

    const impressions = Math.max(
      mkt.visitorsAdded * 14,
      Math.round(mkt.visitorsAdded * (12 + (studioProd.publicUserRating ?? 3.5) * 3))
    );
    const clicks = Math.max(mkt.visitorsAdded, Math.round(impressions * 0.085));
    const engagementRate = Math.round((clicks / Math.max(1, impressions)) * 1000) / 1000;
    const estConversions = Math.max(
      0,
      Math.round(
        mkt.visitorsAdded *
          (studioProd.qualityScore >= 82 && (studioProd.publicUserRating ?? 3.8) >= 3.5
            ? 0.06
            : 0.02)
      )
    );
    const estValue = estConversions * Math.max(8, curMetrics.pricingUsd || 15);
    const roiPct =
      campaign.moneyCost > 0
        ? Math.round(((estValue - campaign.moneyCost) / campaign.moneyCost) * 100)
        : 100;

    const updatedProdBase: ProductRecord = {
      ...studioProd,
      activeUsers: mkt.nextMetrics.activeUsers,
      businessMetrics: mkt.nextMetrics,
    };
    const updatedWithReviews = applyUserCohortReviewsToProduct({
      product: updatedProdBase,
      cohortSize: Math.max(6, Math.round(mkt.visitorsAdded * 0.55)),
      acquisitionSource: campaign.acquisitionSource ?? 'organic',
      simEpochMs: state.gameClock.simEpochMs,
      seed: state.nextIdCounter + state.calendar.totalDaysElapsed * 29 + Math.round(activity.completesAtSimMs / 1000),
      locale: state.locale,
      maxToGenerate: 3,
    });

    const nextRegistry = (state.productRegistry ?? []).map((p) =>
      p.productId === productId ? updatedWithReviews : p
    );
    const nextCampaigns: MarketingCampaignRecord[] = (state.marketingCampaigns ?? []).map((c) =>
      c.campaignId === campaignRecordId
        ? {
            ...c,
            status: 'completed' as const,
            progress: 1,
            outcomeRating: mkt.outcomeRating,
            summaryNote: `${mkt.visitorsAdded} visitors • +${mkt.awarenessGain}% awareness (${mkt.outcomeRating})`,
            metrics: {
              reach: mkt.visitorsAdded * 6,
              impressions,
              clicks,
              visitors: mkt.visitorsAdded,
              leads: mkt.leadsAdded,
              qualifiedLeads: Math.round(mkt.leadsAdded * 0.4),
              engagementRate,
              conversions: estConversions,
              acquisitionCostUsd:
                mkt.visitorsAdded > 0
                  ? Math.round((campaign.moneyCost / mkt.visitorsAdded) * 100) / 100
                  : campaign.moneyCost,
              roiPct,
            },
          }
        : c
    );
    const summaryMsg =
      isVietnameseLocale(state.locale)
        ? `${campTitle} (${studioProd.title}): +${mkt.visitorsAdded} lượt truy cập, +${mkt.awarenessGain}% nhận diện (${mkt.outcomeRating})${lvNote}.`
        : `${campTitle} (${studioProd.title}): +${mkt.visitorsAdded} visitors, +${mkt.awarenessGain}% awareness (${mkt.outcomeRating})${lvNote}.`;
    return {
      nextState: {
        ...state,
        skills: nextSkills,
        skillLedger: nextSkillLedger,
        productRegistry: nextRegistry,
        marketingCampaigns: nextCampaigns,
        nextIdCounter: state.nextIdCounter + 1,
        activityLog: appendLog(state, summaryMsg, 'success', now),
      },
      toast: {
        id: `toast_mkt_${now}_${state.nextIdCounter}`,
        title: `${campTitle}: +${mkt.visitorsAdded} visitors`,
        detail: summaryMsg,
        tone: mkt.outcomeRating === 'sluggish' ? 'info' : 'success',
      },
    };
  }

  const legacyProd = state.publishedProducts.find((p) => p.id === productId);
  if (!legacyProd) return { nextState: state };
  const { newUsers, retentionShift } = computeMarketingAcquisition(
    campaign,
    legacyProd,
    nextSkills,
    state.nextIdCounter
  );
  const nextProducts = state.publishedProducts.map((p) =>
    p.id !== productId
      ? p
      : {
          ...p,
          totalUsers: p.totalUsers + newUsers,
          activeUsers: p.activeUsers + newUsers,
          newUsersLastDay: p.newUsersLastDay + newUsers,
          retentionRate: clamp(
            Math.round((p.retentionRate + retentionShift) * 100) / 100,
            0.35,
            0.96
          ),
          lifetimeExpenses:
            Math.round((p.lifetimeExpenses + campaign.moneyCost) * 100) / 100,
        }
  );
  const nextCampaignsLegacy: MarketingCampaignRecord[] = (state.marketingCampaigns ?? []).map((c) =>
    c.campaignId === campaignRecordId
      ? {
          ...c,
          status: 'completed' as const,
          progress: 1,
          outcomeRating: 'solid',
          metrics: {
            ...c.metrics,
            reach: newUsers * 5,
            impressions: newUsers * 12,
            clicks: newUsers,
            visitors: newUsers,
            conversions: Math.round(newUsers * 0.05),
          },
        }
      : c
  );
  return {
    nextState: {
      ...state,
      skills: nextSkills,
      skillLedger: nextSkillLedger,
      publishedProducts: nextProducts,
      marketingCampaigns: nextCampaignsLegacy,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        `${campTitle} (${legacyProd.name}): +${newUsers}${lvNote}`,
        'success',
        now
      ),
    },
    toast: {
      id: `toast_mkt_${now}_${state.nextIdCounter}`,
      title: interpolate(d.toasts.marketingTitle, { users: newUsers }),
      detail: `${campTitle} — ${legacyProd.name}`,
      tone: 'success',
    },
  };
}

export function shipProductUpdate(
  state: GameState,
  productId: string,
  updateType: 'v1_1_fix' | 'v1_2_feature' | 'v2_0_redesign',
  useAi: boolean,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  const product = state.publishedProducts.find((p) => p.id === productId);
  if (!product) return { state, error: d.errors.productNotFound };

  const specs = {
    v1_1_fix: {
      version: 'v1.1',
      hours: 3,
      energy: 18,
      money: 25,
      quota: 0.75,
      stabilityBoost: 10,
      uxBoost: 3,
      fitBoost: 2,
      bugClear: 2,
      label: isVietnameseLocale(state.locale) ? 'Sửa lỗi & Tối ưu độ ổn định' : 'Bug Fixes & Stability',
    },
    v1_2_feature: {
      version: 'v1.2',
      hours: 4,
      energy: 24,
      money: 55,
      quota: 1.25,
      stabilityBoost: 2,
      uxBoost: 6,
      fitBoost: 7,
      bugClear: 0,
      label: isVietnameseLocale(state.locale) ? 'Bổ sung tính năng mới' : 'Feature Addition',
    },
    v2_0_redesign: {
      version: 'v2.0',
      hours: 6,
      energy: 32,
      money: 120,
      quota: 2.0,
      stabilityBoost: 8,
      uxBoost: 12,
      fitBoost: 11,
      bugClear: 3,
      label: isVietnameseLocale(state.locale) ? 'Thiết kế lại & Nâng cấp lớn v2.0' : 'Major Redesign v2.0',
    },
  }[updateType];

  const quotaCost = useAi ? specs.quota : 0;
  if (state.calendar.hoursRemaining < specs.hours) {
    return { state, error: interpolate(d.errors.needHours, { h: specs.hours }) };
  }
  if (state.calendar.energy < specs.energy) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: specs.energy,
      }),
    };
  }
  if (state.money < specs.money) {
    return {
      state,
      error: interpolate(d.errors.needMoneyUpdate, {
        cost: formatCurrency(specs.money, state.locale),
      }),
    };
  }

  let nextAiCore = reconcileAllPools(
    state.aiCore,
    getEffectiveQuotaClockMs(state.aiCore, state.gameClock.simEpochMs, now)
  );
  if (useAi) {
    const activeSubs = getActiveSubscriptions(nextAiCore);
    const activeSub = activeSubs[0];
    const updModel =
      activeSub?.selectedModelId ??
      activeSub?.entitlements.allowedModelIds[0] ??
      'openai/gpt-4o-mini';
    const aiRes = runGameAiRequest(
      state,
      {
        accountId: activeSub?.accountId ?? null,
        modelId: updModel,
        requestType: `product_update_${updateType}`,
        projectId: product.id,
        agentId: updModel,
        payload: {
          systemInstructions: 'Deliver clean post-launch product improvements.',
          userPrompt: `Ship ${specs.version} update (${specs.label}) for "${product.name}".`,
        },
        desiredOutputTokens: 2_600,
        cachedFraction: 0.3,
      },
      now
    );
    if (!aiRes.ok) {
      return { state, error: aiRes.error };
    }
    nextAiCore = aiRes.nextCore;
  }

  const nextProducts = state.publishedProducts.map((p) => {
    if (p.id !== productId) return p;
    const nextStability = Math.min(100, p.stability + specs.stabilityBoost);
    const nextUx = Math.min(100, p.report.metrics.userExperience + specs.uxBoost);
    const nextFit = Math.min(100, p.report.metrics.marketFit + specs.fitBoost);
    const nextOverall = Math.min(
      100,
      Math.round(
        p.report.overallScore +
          (specs.stabilityBoost + specs.uxBoost + specs.fitBoost) * 0.28
      )
    );
    const nextKnownBugs = Math.max(0, p.knownBugs - specs.bugClear);

    return {
      ...p,
      version: specs.version,
      stability: nextStability,
      knownBugs: nextKnownBugs,
      demandMultiplier: clamp(
        Math.round((p.demandMultiplier + 0.08) * 100) / 100,
        0.7,
        1.35
      ),
      report: {
        ...p.report,
        overallScore: nextOverall,
        metrics: {
          ...p.report.metrics,
          stability: nextStability,
          userExperience: nextUx,
          marketFit: nextFit,
        },
      },
      updateHistory: [
        {
          version: specs.version,
          summary: specs.label,
          day: state.calendar.totalDaysElapsed + 1,
        },
        ...p.updateHistory,
      ],
    };
  });

  const { nextSkills } = grantSkills(
    state.skills,
    { technical: 14, design: 10, product: 10, ai: useAi ? 8 : 0 },
    'project',
    state.locale
  );

  return {
    state: {
      ...state,
      money: Math.round((state.money - specs.money) * 100) / 100,
      weeklyQuotaRemaining:
        Math.round((state.weeklyQuotaRemaining - quotaCost) * 100) / 100,
      aiCore: nextAiCore,
      skills: nextSkills,
      publishedProducts: nextProducts,
      calendar: {
        ...state.calendar,
        hoursRemaining: state.calendar.hoursRemaining - specs.hours,
        energy: Math.max(0, state.calendar.energy - specs.energy),
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        `${specs.version} (${product.name}): ${specs.label}.`,
        'success',
        now
      ),
    },
    toast: {
      id: `toast_upd_${now}_${state.nextIdCounter}`,
      title: interpolate(d.toasts.updateTitle, { ver: specs.version }),
      detail: `${product.name}: ${specs.label}`,
      tone: 'success',
    },
  };
}

export function retireProduct(
  state: GameState,
  productId: string,
  now = Date.now()
): ActionResult {
  const product = state.publishedProducts.find((p) => p.id === productId);
  if (!product) return { state };
  return {
    state: {
      ...state,
      publishedProducts: state.publishedProducts.filter((p) => p.id !== productId),
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Đã ngừng vận hành "${product.name}".`
          : `Retired "${product.name}".`,
        'info',
        now
      ),
    },
  };
}

// ---------------------------------------------------------------------------
// 5. SKILL ACADEMY
// ---------------------------------------------------------------------------

export function enrollCourse(
  state: GameState,
  courseId: string,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  if (state.activeCourse) return { state, error: d.errors.activeCourseExists };
  const course = COURSES_BY_ID[courseId];
  if (!course) return { state, error: d.errors.courseNotFound };
  if (state.skills[course.skillId].level < course.requiredLevel) {
    return {
      state,
      error: interpolate(d.errors.needSkill, {
        skill: d.skills[course.skillId].shortName,
        lv: course.requiredLevel,
      }),
    };
  }
  if (state.money < course.cost) {
    return {
      state,
      error: interpolate(d.errors.needTuition, {
        cost: formatCurrency(course.cost, state.locale),
      }),
    };
  }

  const courseTitle =
    d.catalogs.courses[course.id as keyof typeof d.catalogs.courses]?.title ??
    course.title;

  return {
    state: {
      ...state,
      money: Math.round((state.money - course.cost) * 100) / 100,
      activeCourse: {
        courseId,
        modulesCompleted: 0,
        modulesTotal: course.modulesTotal,
        assignmentDone: false,
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Đăng ký khóa học "${courseTitle}" (-${formatCurrency(course.cost, state.locale)}).`
          : `Enrolled in "${courseTitle}" (-${formatCurrency(course.cost, state.locale)}).`,
        'info',
        now
      ),
    },
    toast: {
      id: `toast_enr_${now}_${state.nextIdCounter}`,
      title: d.toasts.enrolledTitle,
      detail: courseTitle,
      tone: 'info',
    },
  };
}

function completeStudyActivity(
  state: GameState,
  activity: ScheduledActivity,
  now: number
): { nextState: GameState; toast?: ToastMessage } {
  if (!state.activeCourse) return { nextState: state };
  const courseId = String(activity.payload.courseId ?? state.activeCourse.courseId);
  if (state.activeCourse.courseId !== courseId) return { nextState: state };
  const course = COURSES_BY_ID[courseId];
  if (!course) return { nextState: state };

  const d = getDict(state.locale);
  const courseXpMult = state.ownedUpgrades.includes('learning_corner') ? 1.15 : 1.0;
  const locCourse =
    d.catalogs.courses[course.id as keyof typeof d.catalogs.courses];
  const courseTitle = locCourse?.title ?? course.title;
  const isFinalAssignment =
    Boolean(activity.payload.isFinalAssignment) ||
    state.activeCourse.modulesCompleted >= state.activeCourse.modulesTotal;

  if (!isFinalAssignment) {
    const nextModules = state.activeCourse.modulesCompleted + 1;
    const { nextSkills, levelUps } = grantSkills(
      state.skills,
      { [course.skillId]: Math.round(course.xpPerModule * courseXpMult) },
      'course',
      state.locale
    );
    const lvNote = levelUps.length > 0 ? ` (${levelUps.join(', ')})` : '';
    const nextBase: GameState = {
      ...state,
      skills: nextSkills,
      activeCourse: {
        ...state.activeCourse,
        modulesCompleted: nextModules,
      },
      nextIdCounter: state.nextIdCounter + 1,
    };
    return {
      nextState: {
        ...nextBase,
        activityLog: appendLog(
          nextBase,
          isVietnameseLocale(state.locale)
            ? `Học xong học phần ${nextModules}/${course.modulesTotal} — ${courseTitle}.${lvNote}`
            : `Completed module ${nextModules}/${course.modulesTotal} — ${courseTitle}.${lvNote}`,
          'info',
          now
        ),
      },
      toast: {
        id: `toast_mod_${now}_${state.nextIdCounter}`,
        title: interpolate(d.toasts.moduleDoneTitle, {
          done: nextModules,
          total: course.modulesTotal,
        }),
        detail: courseTitle,
        tone: 'info',
      },
    };
  }

  const { nextSkills, levelUps } = grantSkills(
    state.skills,
    { [course.skillId]: Math.round(course.completionXpBonus * courseXpMult) },
    'course',
    state.locale
  );
  const completedCourseIds = state.completedCourseIds.includes(course.id)
    ? state.completedCourseIds
    : [...state.completedCourseIds, course.id];
  const lvNote = levelUps.length > 0 ? ` (${levelUps.join(', ')})` : '';
  const nextBase: GameState = {
    ...state,
    skills: nextSkills,
    activeCourse: null,
    completedCourseIds,
    nextIdCounter: state.nextIdCounter + 1,
  };

  return {
    nextState: {
      ...nextBase,
      activityLog: appendLog(
        nextBase,
        isVietnameseLocale(state.locale)
          ? `Tốt nghiệp khóa "${courseTitle}"!${lvNote}`
          : `Graduated "${courseTitle}"!${lvNote}`,
        'success',
        now
      ),
    },
    toast: {
      id: `toast_grad_${now}_${state.nextIdCounter}`,
      title: d.toasts.courseDoneTitle,
      detail: `${courseTitle}${lvNote}`,
      tone: 'success',
    },
  };
}

/**
 * Schedules studying the next course module/assignment on the authoritative `GameClock`.
 * Does NOT advance game time immediately.
 */
export function studyCourseModule(
  state: GameState,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  if (!state.activeCourse) return { state, error: d.errors.noActiveCourse };
  const course = COURSES_BY_ID[state.activeCourse.courseId];
  if (!course) return { state, error: d.errors.courseNotFound };

  if (hasActivePlayerActivity(state.gameClock)) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? 'Bạn đang có một hoạt động học tập đang diễn ra trên đồng hồ mô phỏng.'
          : 'A scheduled study activity is already in progress on GameClock.',
    };
  }

  const energyMult = state.ownedUpgrades.includes('learning_corner') ? 0.75 : 1.0;
  const energyCost = Math.round(course.energyPerModule * energyMult);

  if (state.calendar.energy < energyCost) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: energyCost,
      }),
    };
  }

  const locCourse =
    d.catalogs.courses[course.id as keyof typeof d.catalogs.courses];
  const courseTitle = locCourse?.title ?? course.title;
  const isFinalAssignment =
    state.activeCourse.modulesCompleted >= state.activeCourse.modulesTotal;
  const label = isFinalAssignment
    ? `${courseTitle} (${isVietnameseLocale(state.locale) ? 'Bài tập cuối' : 'Final'})`
    : `${courseTitle} (${state.activeCourse.modulesCompleted + 1}/${course.modulesTotal})`;

  const sched = scheduleActivity(state.gameClock, {
    type: 'study',
    lane: 'player',
    title: label,
    durationSimMinutes: course.hoursPerModule * 60,
    payload: {
      courseId: course.id,
      isFinalAssignment,
      summary: label,
    },
  });

  if (!sched.ok) {
    return failAction(state, sched.reason);
  }

  return {
    state: {
      ...state,
      gameClock: sched.clock,
      calendar: {
        ...state.calendar,
        energy: Math.max(0, state.calendar.energy - energyCost),
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Bắt đầu học (${formatHours(course.hoursPerModule, state.locale)}): ${label} — sẽ hoàn tất theo tiến trình đồng hồ.`
          : `Started study (${formatHours(course.hoursPerModule, state.locale)}): ${label} — progresses on GameClock.`,
        'info',
        now
      ),
    },
    toast: {
      id: `toast_study_start_${now}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Đã lên lịch học tập' : 'Study Scheduled',
      detail: `${label} (${formatHours(course.hoursPerModule, state.locale)})`,
      tone: 'info',
    },
  };
}

// ---------------------------------------------------------------------------
// 6. STUDIO UPGRADES
// ---------------------------------------------------------------------------

export function buyUpgrade(
  state: GameState,
  upgradeId: UpgradeId,
  now = Date.now()
): ActionResult {
  const d = getDict(state.locale);
  if (state.ownedUpgrades.includes(upgradeId)) {
    return { state, error: d.errors.upgradeOwned };
  }
  const upgrade = UPGRADES_BY_ID[upgradeId];
  if (!upgrade) return { state, error: d.errors.upgradeNotFound };

  if (upgrade.requiresReputation && state.reputation < upgrade.requiresReputation) {
    return {
      state,
      error: interpolate(d.errors.needRep, {
        rep: upgrade.requiresReputation,
        cur: state.reputation,
      }),
    };
  }
  if (
    upgrade.requiresPublished &&
    state.publishedProducts.length < upgrade.requiresPublished
  ) {
    return {
      state,
      error: interpolate(d.errors.needPublishedCount, {
        count: upgrade.requiresPublished,
      }),
    };
  }
  if (upgrade.stageRequired) {
    const curStage = getWorldStageSpec(state.worldStage);
    const reqStage = getWorldStageSpec(upgrade.stageRequired);
    if (curStage.index < reqStage.index) {
      return {
        state,
        error:
          isVietnameseLocale(state.locale)
            ? `Cần mở rộng quy mô lên "${reqStage.nameVi}" trước khi mua nâng cấp này.`
            : `Requires expanding workspace to "${reqStage.nameEn}" first.`,
      };
    }
  }
  if (upgrade.requiresSkills) {
    for (const [sk, reqLv] of Object.entries(upgrade.requiresSkills)) {
      const id = sk as SkillId;
      if ((state.skills[id]?.level ?? 0) < (reqLv ?? 0)) {
        return {
          state,
          error: interpolate(d.errors.needSkill, {
            skill: d.skills[id].shortName,
            lv: reqLv ?? 0,
          }),
        };
      }
    }
  }
  if (state.money < upgrade.cost) {
    return {
      state,
      error: interpolate(d.errors.needMoneyUpgrade, {
        cost: formatCurrency(upgrade.cost, state.locale),
      }),
    };
  }

  const ownedUpgrades = [...state.ownedUpgrades, upgradeId];
  const curStageSpec = getWorldStageSpec(state.worldStage);
  const nextWorldStage =
    upgradeId === 'micro_studio' && curStageSpec.index < 3
      ? ('stage_3_startup_studio' as WorldStageId)
      : state.worldStage ?? 'stage_0_rented_room';
  const locUpg = d.catalogs.upgrades[upgradeId];
  const upgCharge = recordCanonicalFinancialEvent({
    moneyUsd: state.money,
    ledger: state.financialLedger,
    eventKey: `upgrade_${upgradeId}`,
    timestampSimMs: state.gameClock.simEpochMs,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
    type: 'expense',
    category: 'upgrade_purchase',
    amountUsd: upgrade.cost,
    descriptionEn: `Studio upgrade: ${upgrade.name}`,
    descriptionVi: `Nâng cấp Studio: ${locUpg.name}`,
    source: 'manual',
    accountingClass: 'actual',
    allowOverdraft: false,
  });
  const nextBase: GameState = {
    ...state,
    money: upgCharge.nextMoneyUsd,
    financialLedger: upgCharge.nextLedger,
    ownedUpgrades,
    worldStage: nextWorldStage,
    nextIdCounter: state.nextIdCounter + 1,
  };
  const studioTier = computeStudioTier(nextBase);

  return {
    state: {
      ...nextBase,
      studioTier,
      activityLog: appendLog(
        nextBase,
        `${locUpg.name}: ${locUpg.effect}`,
        'success',
        now
      ),
    },
    toast: {
      id: `toast_upg_${now}_${state.nextIdCounter}`,
      title: d.toasts.upgradeTitle,
      detail: `${locUpg.name}: ${locUpg.effect}`,
      tone: 'success',
    },
  };
}

export function upgradeWorldStageAction(
  state: GameState,
  targetStageId: WorldStageId,
  now = Date.now()
): ActionResult {
  if (isDemoEdition() && !isDemoWorldStageAllowed(targetStageId)) {
    return {
      state,
      error: `${targetStageId}: ${DEMO_UNAVAILABLE_LABEL}`,
    };
  }
  const evalRes = evaluateWorldStageUnlock(state, targetStageId);
  if (evalRes.alreadyUnlocked) {
    return {
      state,
      error: isVietnameseLocale(state.locale) ? 'Đã mở khóa giai đoạn này.' : 'Stage already unlocked.',
    };
  }
  if (!evalRes.canUnlock) {
    const reasons =
      isVietnameseLocale(state.locale) ? evalRes.unmetReasonsVi : evalRes.unmetReasonsEn;
    return {
      state,
      error: reasons[0] ?? 'Prerequisites not met.',
    };
  }

  const prevSpec = getWorldStageSpec(state.worldStage);
  const targetSpec = getWorldStageSpec(targetStageId);
  const slotDelta = Math.max(
    0,
    targetSpec.bonusAccountSlots - prevSpec.bonusAccountSlots
  );
  const prevSlots = state.aiCore.accountSlots ?? { currentCapacity: 1, upgradeTier: 0 };
  const nextAiCore: AiCoreState =
    slotDelta > 0
      ? {
          ...state.aiCore,
          accountSlots: {
            ...prevSlots,
            currentCapacity: prevSlots.currentCapacity + slotDelta,
          },
        }
      : state.aiCore;

  const title = isVietnameseLocale(state.locale) ? targetSpec.nameVi : targetSpec.nameEn;
  const msg =
    isVietnameseLocale(state.locale)
      ? `Mở rộng cơ sở lên ${targetSpec.nameVi} (Tối đa ${targetSpec.maxConcurrentProjects} dự án song song, +${slotDelta} slot tài khoản AI).`
      : `Expanded facility to ${targetSpec.nameEn} (up to ${targetSpec.maxConcurrentProjects} concurrent projects, +${slotDelta} AI account slots).`;

  const nextStateBase: GameState = {
    ...state,
    money: Math.round((state.money - targetSpec.unlockCost) * 100) / 100,
    worldStage: targetStageId,
    studioTier: targetSpec.legacyStudioTier,
    aiCore: nextAiCore,
    nextIdCounter: state.nextIdCounter + 1,
  };

  return {
    state: {
      ...nextStateBase,
      viewingPhysicalStage: null,
      activityLog: appendLog(nextStateBase, msg, 'success', now),
    },
    toast: {
      id: `toast_wstage_${now}_${state.nextIdCounter}`,
      title,
      detail: msg,
      tone: 'success',
    },
  };
}

export function switchActiveSpaceAction(
  state: GameState,
  activeSpace: ActiveSpaceMode
): GameState {
  if (activeSpace === 'virtual') {
    const prevFactory = state.aiFactory;
    return {
      ...state,
      activeSpace: 'virtual',
      aiFactory: prevFactory
        ? {
            ...prevFactory,
            activeView: 'root',
            activeIndustryId: null,
            activeProductId: null,
          }
        : prevFactory,
    };
  }
  return {
    ...state,
    activeSpace,
  };
}

export function setViewingMapStageAction(
  state: GameState,
  space: ActiveSpaceMode,
  stageId: WorldStageId | VirtualStudioStageId | null
): GameState {
  if (space === 'physical') {
    if (!stageId) return { ...state, viewingPhysicalStage: null };
    const maxIdx = getWorldStageSpec(state.worldStage).index;
    const targetIdx = getWorldStageSpec(stageId as WorldStageId).index;
    if (targetIdx > maxIdx) return state;
    return {
      ...state,
      activeSpace: 'physical',
      viewingPhysicalStage: stageId as WorldStageId,
    };
  }
  if (!stageId) return { ...state, viewingVirtualStage: null };
  const maxIdx = getVirtualStageSpec(state.virtualStudioStage).index;
  const targetIdx = getVirtualStageSpec(stageId as VirtualStudioStageId).index;
  if (targetIdx > maxIdx) return state;
  return {
    ...state,
    activeSpace: 'virtual',
    viewingVirtualStage: stageId as VirtualStudioStageId,
  };
}

export function upgradeVirtualStudioStageAction(
  state: GameState,
  targetStageId: VirtualStudioStageId,
  now = Date.now()
): ActionResult {
  const evalRes = evaluateVirtualStageUnlock(state, targetStageId);
  if (evalRes.alreadyUnlocked) {
    return {
      state,
      error: isVietnameseLocale(state.locale) ? 'Đã mở khóa giai đoạn Xưởng ảo này.' : 'Virtual stage already unlocked.',
    };
  }
  if (!evalRes.canUnlock) {
    const reasons =
      isVietnameseLocale(state.locale) ? evalRes.unmetReasonsVi : evalRes.unmetReasonsEn;
    return {
      state,
      error: reasons[0] ?? 'Prerequisites not met.',
    };
  }
  const spec = getVirtualStageSpec(targetStageId);
  const title = isVietnameseLocale(state.locale) ? spec.nameVi : spec.nameEn;
  const msg =
    isVietnameseLocale(state.locale)
      ? `Mở rộng Xưởng Ảo AI lên ${spec.nameVi} (${spec.departments.length} phân khu tổ chức).`
      : `Expanded Virtual Studio to ${spec.nameEn} (${spec.departments.length} active org departments).`;

  const nextStateBase: GameState = {
    ...state,
    money: Math.round((state.money - spec.unlockCost) * 100) / 100,
    virtualStudioStage: targetStageId,
    viewingVirtualStage: null,
    activeSpace: 'virtual',
    nextIdCounter: state.nextIdCounter + 1,
  };
  return {
    state: {
      ...nextStateBase,
      activityLog: appendLog(nextStateBase, msg, 'success', now),
    },
    toast: {
      id: `toast_vstage_${now}_${state.nextIdCounter}`,
      title,
      detail: msg,
      tone: 'success',
    },
  };
}

// ---------------------------------------------------------------------------
// 7. AUTHORITATIVE GAMECLOCK LOOP, ACCOUNTS, ROUTER & SUB-AGENT FACTORY
// ---------------------------------------------------------------------------

/**
 * Explicitly fast-forwards simulation time by `deltaSimMinutes`, processing every
 * intermediate scheduled completion, day rollover, and week rollover in chronological
 * order. NEVER alters real-world 5h or weekly AI quota timers (reconciled only vs `realNowMs`).
 */
export type GameTimeAdvanceReason = 'tick' | 'fast_forward' | 'sleep';

/**
 * Single authoritative simulation time-advancement entrypoint (`tick`, `fast_forward`, `sleep`).
 * Advances `simEpochMs` chronologically across all intermediate scheduled completions,
 * 00:00 day rollovers, 08:00 daily morning recoveries, subscription billing renewals,
 * and quota reset boundaries, using an exact `targetSimEpochMs` to avoid sub-chunk drift.
 */
export function advanceGameTime(
  state: GameState,
  simulatedMinutes: number,
  _reason: GameTimeAdvanceReason = 'fast_forward',
  realNowMs = Date.now()
): ActionResult {
  if (!Number.isFinite(simulatedMinutes) || simulatedMinutes <= 0) {
    return { state };
  }
  const startQuotaNow = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    realNowMs
  );
  const reconciledAiCore = reconcileAllPools(state.aiCore, startQuotaNow);
  let cur: GameState = {
    ...state,
    aiCore: reconciledAiCore,
  };
  const targetSimEpochMs =
    state.gameClock.simEpochMs + Math.round(simulatedMinutes * 60_000);
  let lastToast: ToastMessage | undefined;

  let safety = 0;
  while (cur.gameClock.simEpochMs < targetSimEpochMs && safety < 400) {
    safety += 1;
    const prevView = simClockToCalendarView(cur.gameClock.simEpochMs);
    const remainingMin = Math.max(
      0,
      (targetSimEpochMs - cur.gameClock.simEpochMs) / 60_000
    );
    if (remainingMin <= 0.0001) break;

    let chunkMin = remainingMin;
    for (const act of cur.gameClock.scheduledActivities) {
      if (act.status === 'in_progress') {
        const untilAct = Math.max(
          0,
          (act.completesAtSimMs - cur.gameClock.simEpochMs) / 60_000
        );
        if (untilAct > 0.0001 && untilAct < chunkMin) {
          chunkMin = untilAct;
        }
      }
    }

    const nextMorningResetMs = getNextDailyResetMs(
      cur.gameClock.simEpochMs,
      BALANCE.dailyResetHour
    );
    const untilMorning = Math.max(
      0,
      (nextMorningResetMs - cur.gameClock.simEpochMs) / 60_000
    );
    if (untilMorning > 0.0001 && untilMorning < chunkMin) {
      chunkMin = untilMorning;
    }

    const nextResetMs = getEarliestUpcomingQuotaResetMs(
      cur.aiCore,
      cur.gameClock.simEpochMs
    );
    if (nextResetMs !== null) {
      const untilReset = Math.max(
        0,
        (nextResetMs - cur.gameClock.simEpochMs) / 60_000
      );
      if (untilReset > 0.0001 && untilReset < chunkMin) {
        chunkMin = untilReset;
      }
    }

    const nextBillMs = getEarliestUpcomingSubscriptionBillingMs(
      cur.aiCore,
      cur.gameClock.simEpochMs
    );
    if (nextBillMs !== null) {
      const untilBill = Math.max(
        0,
        (nextBillMs - cur.gameClock.simEpochMs) / 60_000
      );
      if (untilBill > 0.0001 && untilBill < chunkMin) {
        chunkMin = untilBill;
      }
    }

    const step = stepGameClockChronologically(cur.gameClock, chunkMin, realNowMs);
    const nextView = simClockToCalendarView(step.nextClock.simEpochMs);
    const stepQuotaNow = step.nextClock.simEpochMs;
    const reconciledStepCore = reconcileAllPools(cur.aiCore, stepQuotaNow);
    const billingRes = processDueSubscriptionRenewals(
      reconciledStepCore,
      cur.money,
      stepQuotaNow
    );
    const resumedOnReset = resumeWaitingProjectsOnQuotaReset({
      projects: cur.studioProjects ?? [],
      aiCore: billingRes.nextCore,
      clock: step.nextClock,
      quotaNowMs: stepQuotaNow,
    });
    const streamedStep = progressActiveProjectTokenStreams({
      projects: resumedOnReset.nextProjects,
      aiCore: resumedOnReset.nextAiCore,
      clock: resumedOnReset.nextClock,
      quotaNowMs: stepQuotaNow,
      skills: cur.skills,
      walletBalanceUsd: roundUsd(cur.money),
    });
    const syncedLiveProjects = syncLiveProjectWorkspaceActivity(
      streamedStep.nextProjects,
      streamedStep.nextClock
    );
    const updatedCampaigns = (cur.marketingCampaigns ?? []).map((camp) => {
      if (camp.status !== 'running') return camp;
      const matchingAct = streamedStep.nextClock.scheduledActivities.find(
        (a) => a.id === camp.campaignId && a.status === 'in_progress'
      );
      if (!matchingAct) return camp;
      const p = matchingAct.progress;
      return {
        ...camp,
        progress: p,
        metrics: {
          ...camp.metrics,
          reach: Math.max(camp.metrics.reach, Math.round(p * 120)),
          impressions: Math.max(camp.metrics.impressions, Math.round(p * 340)),
          clicks: Math.max(camp.metrics.clicks, Math.round(p * 28)),
        },
      };
    });

    let stepMoney = roundUsd(cur.money);
    let stepLedger = cur.financialLedger;
    const stepDayKey = getSimDayKey(step.nextClock.simEpochMs);
    const renewalDeltaUsd = roundUsd(cur.money - billingRes.nextMoney);
    if (renewalDeltaUsd > 0.005) {
      const renewEv = recordCanonicalFinancialEvent({
        moneyUsd: stepMoney,
        ledger: stepLedger,
        eventKey: `ai_sub_renew_${stepDayKey}_${Math.floor(stepQuotaNow / 60_000)}`,
        timestampSimMs: step.nextClock.simEpochMs,
        dayKey: stepDayKey,
        type: 'expense',
        category: 'ai_subscription',
        amountUsd: renewalDeltaUsd,
        descriptionEn: 'AI provider monthly subscription renewal',
        descriptionVi: 'Gia hạn gói đăng ký nhà cung cấp AI hàng tháng',
        source: 'system_billing',
        allowOverdraft: true,
      });
      stepMoney = renewEv.nextMoneyUsd;
      stepLedger = renewEv.nextLedger;
    }
    // CRITICAL FIX: NEVER double-charge purchased AI credit consumption against the player wallet!
    // Only the overage portion strictly exceeding purchased credits (when Enable AI credit overages is ON)
    // may be charged to the player's designated wallet.
    const overageDeltaUsd = roundUsd(streamedStep.overageCostDeltaUsd ?? 0);
    if (overageDeltaUsd > 0.005) {
      const overageEv = recordCanonicalFinancialEvent({
        moneyUsd: stepMoney,
        ledger: stepLedger,
        eventKey: `ai_credit_overage_${stepDayKey}_${Math.floor(stepQuotaNow / 1000)}`,
        timestampSimMs: step.nextClock.simEpochMs,
        dayKey: stepDayKey,
        type: 'expense',
        category: 'ai_api_usage',
        amountUsd: overageDeltaUsd,
        descriptionEn: 'AI credit overage charge (wallet)',
        descriptionVi: 'Phí vượt mức tín dụng AI (trừ ví)',
        source: 'system_billing',
        allowOverdraft: false,
      });
      stepMoney = overageEv.nextMoneyUsd;
      stepLedger = overageEv.nextLedger;
    }

    cur = {
      ...cur,
      money: roundUsd(stepMoney),
      financialLedger: stepLedger,
      financialDistress: reconcileFinancialDistress(
        cur.financialDistress,
        roundUsd(stepMoney),
        streamedStep.nextClock.simEpochMs
      ),
      gameClock: streamedStep.nextClock,
      studioProjects: syncedLiveProjects,
      marketingCampaigns: updatedCampaigns,
      aiCore: streamedStep.nextAiCore,
      calendar: {
        ...cur.calendar,
        week: nextView.week,
        dayOfWeek: nextView.dayOfWeek,
        totalDaysElapsed: nextView.totalDaysElapsed,
      },
    };
    const stepRouterSwitches: RouterSwitchEvent[] = [
      ...resumedOnReset.routerSwitchEvents,
      ...streamedStep.routerSwitchEvents,
    ];
    for (const sw of stepRouterSwitches) {
      const msg = isVietnameseLocale(cur.locale) ? sw.messageVi : sw.messageEn;
      cur = {
        ...cur,
        nextIdCounter: cur.nextIdCounter + 1,
        activityLog: appendLog(cur, msg, 'info', realNowMs),
      };
      if (!lastToast) {
        lastToast = {
          id: `toast_router_switch_${realNowMs}_${cur.nextIdCounter}`,
          title:
            isVietnameseLocale(cur.locale)
              ? 'Router đã tự động chuyển tài khoản'
              : 'Router Switched Account',
          detail: msg,
          tone: 'info',
        };
      }
    }
    for (const ev of billingRes.events) {
      const msg =
        ev.outcome === 'renewed'
          ? isVietnameseLocale(cur.locale)
            ? `Gia hạn hàng tháng "${ev.accountName}" (-${formatCurrency(ev.amount, cur.locale)}).`
            : `Monthly subscription renewed: "${ev.accountName}" (-${formatCurrency(ev.amount, cur.locale)}).`
          : ev.outcome === 'expired_auto_renew_off'
          ? isVietnameseLocale(cur.locale)
            ? `Gói tháng "${ev.accountName}" đã hết hạn (đã tắt tự động gia hạn).`
            : `Monthly subscription "${ev.accountName}" expired (auto-renew disabled).`
          : isVietnameseLocale(cur.locale)
          ? `Gia hạn tháng "${ev.accountName}" thất bại — không đủ ${formatCurrency(ev.amount, cur.locale)}. Gói đã chuyển sang trạng thái Cần gia hạn.`
          : `Monthly renewal failed for "${ev.accountName}" — insufficient funds (${formatCurrency(ev.amount, cur.locale)}). Plan requires renewal.`;
      cur = {
        ...cur,
        nextIdCounter: cur.nextIdCounter + 1,
        activityLog: appendLog(
          cur,
          msg,
          ev.outcome === 'renewed' ? 'info' : 'warning',
          realNowMs
        ),
      };
      lastToast = {
        id: `toast_subbill_${stepQuotaNow}_${ev.subscriptionId}`,
        title:
          ev.outcome === 'renewed'
            ? isVietnameseLocale(cur.locale)
              ? 'Gia hạn Gói AI Hàng tháng'
              : 'Monthly AI Plan Renewed'
            : isVietnameseLocale(cur.locale)
            ? 'Gói AI Hết hạn / Cần Gia hạn'
            : 'AI Subscription Expired / Renewal Required',
        detail: msg,
        tone: ev.outcome === 'renewed' ? 'info' : 'warning',
      };
    }
    if (resumedOnReset.resumedProjectIds.length > 0) {
      const resumeMsg =
        isVietnameseLocale(cur.locale)
          ? `${resumedOnReset.resumedProjectIds.length} dự án chờ hạn mức đã tự động tiếp tục từ checkpoint.`
          : `${resumedOnReset.resumedProjectIds.length} quota-paused project(s) automatically resumed from checkpoint.`;
      const dedupeKey = [...resumedOnReset.resumedProjectIds].sort().join(',');
      const simMinuteBucket = Math.floor(stepQuotaNow / (5 * 60_000));
      cur = {
        ...cur,
        nextIdCounter: cur.nextIdCounter + 1,
        activityLog: appendLog(cur, resumeMsg, 'info', realNowMs),
      };
      lastToast = {
        id: `toast_resume_${dedupeKey}_${simMinuteBucket}`,
        title:
          isVietnameseLocale(cur.locale)
            ? 'Đã hồi Hạn mức AI — Tiếp tục Dự án!'
            : 'AI Quota Reset — Project Resumed!',
        detail: resumeMsg,
        tone: 'success',
      };
    }

    // Process day rollovers chronologically (00:00 midnight business settlement)
    for (let dIdx = 0; dIdx < step.daysCrossed; dIdx += 1) {
      const rolloverDay = prevView.totalDaysElapsed + dIdx + 1;
      const rolloverWeek = Math.floor(rolloverDay / 7) + 1;
      const rolloverDow = (rolloverDay % 7) + 1;
      const rolled = settleSingleDayRollover(
        cur,
        realNowMs,
        rolloverWeek,
        rolloverDow,
        rolloverDay,
        rolloverDow === 1
      );
      cur = rolled.nextState;
      lastToast = rolled.toast;
    }

    // Process 08:00 AM daily work-hour & energy recovery chronologically
    for (const resetKey of step.dailyResetsCrossed) {
      const rec = applyDailyMorningRecovery(cur, resetKey, realNowMs);
      cur = rec.nextState;
      if (rec.recovered && rec.toast) {
        lastToast = rec.toast;
      }
    }

    // Process every completed activity chronologically
    for (const act of step.completedActivities) {
      if (act.type === 'study') {
        const studied = completeStudyActivity(cur, act, realNowMs);
        cur = studied.nextState;
        if (studied.toast) lastToast = studied.toast;
      } else if (act.type === 'work_shift') {
        const worked = completeWorkShiftActivity(cur, act, realNowMs);
        cur = worked.nextState;
        if (worked.toast) lastToast = worked.toast;
      } else if (act.type === 'rest') {
        const rested = completeRestActivity(cur, realNowMs);
        cur = rested.nextState;
        if (rested.toast) lastToast = rested.toast;
      } else if (act.type === 'marketing') {
        const marketed = completeMarketingActivity(cur, act, realNowMs);
        cur = marketed.nextState;
        if (marketed.toast) lastToast = marketed.toast;
      } else if (act.type === 'research' && act.payload?.reportId) {
        const econ = normalizeWorldEconomyOnLoad(
          cur.economy,
          normalizeDifficulty(cur.difficulty),
          cur.calendar.totalDaysElapsed
        );
        const reportId = String(act.payload.reportId);
        const existingRec = econ.researchReports.find((r) => r.id === reportId);
        if (existingRec?.status === 'cancelled') {
          continue;
        }
        const productCategoryId = String(
          act.payload.productCategoryId ?? existingRec?.productCategoryId ?? 'website'
        ) as import('../core/projects/ideaCatalog').StudioIdeaCategory;
        const industryId = String(act.payload.industryId ?? 'website_dev_services');
        const regionId = String(act.payload.regionId ?? 'local_area');
        const segmentId = String(act.payload.segmentId ?? 'small_businesses');
        const depth = (String(act.payload.depth ?? 'standard') as MarketResearchDepth);
        const costUsd = Number(act.payload.costUsd ?? 0);
        const activeDiff = normalizeDifficulty(cur.difficulty);
        let report: import('../core/economy/types').MarketResearchReport;
        let validation: { valid: boolean; reasons: string[] };
        try {
          report = buildCompletedMarketResearchReport({
            id: reportId,
            economy: econ,
            productCategoryId,
            industryId,
            regionId,
            segmentId,
            depth,
            difficulty: activeDiff,
            startedAtSimMs: act.startedAtSimMs,
            completedAtSimMs: act.completesAtSimMs,
            costUsd,
            durationSimMinutes: act.durationSimMinutes,
            reputation: cur.reputation,
            taxonomySelection: act.payload?.taxonomySelection as import('../core/economy/types').MarketTaxonomySelection | undefined,
            gameComplexity: act.payload?.gameComplexity as import('../core/economy/types').GameComplexityAssessment | undefined,
          });
          validation = validateResearchReportIntegrity(report, activeDiff, undefined, {
            requireDifficultyDepth: false,
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          const failedRec: import('../core/economy/types').MarketResearchReport = {
            ...(existingRec ?? {
              id: reportId,
              productCategoryId,
              industryId,
              regionId,
              segmentId,
              marketId: makeMarketId(industryId, regionId, segmentId),
              depth,
              startedAtSimMs: act.startedAtSimMs,
              costUsd,
              durationSimMinutes: act.durationSimMinutes,
              tam: 0,
              sam: 0,
              estimatedSom: 0,
              activeDemandIndex: 0,
              growthTrend: 0,
              competitorSummary: [],
              pricingRangeUsd: { min: 0, median: 0, max: 0 },
              requirementsEn: [],
              requirementsVi: [],
              barriersEn: [],
              barriersVi: [],
              risksEn: [],
              risksVi: [],
              confidencePct: 0,
              economicEventVersion: econ.news.economicEventVersion,
              stale: false,
              estimatedPmfScore: 0,
            }),
            status: 'failed',
            completedAtSimMs: act.completesAtSimMs,
            failureReasonEn: `Report generation failed: ${msg}`,
            failureReasonVi: `Tạo báo cáo thất bại: ${msg}`,
          };
          cur = {
            ...cur,
            economy: {
              ...econ,
              researchReports: [failedRec, ...econ.researchReports.filter((r) => r.id !== reportId)],
            },
          };
          continue;
        }
        if (!validation.valid) {
          report = {
            ...report,
            status: 'failed',
            failureReasonEn: `Report validation failed: ${validation.reasons.join(', ')}`,
            failureReasonVi: `Xác thực báo cáo thất bại: ${validation.reasons.join(', ')}`,
          };
        }
        const nextReports = [
          report,
          ...econ.researchReports.filter((r) => r.id !== reportId),
        ];
        const meetsObj3 = validation.valid && meetsResearchDepthRequirement(report.depth, activeDiff);
        cur = {
          ...cur,
          economy: {
            ...econ,
            researchReports: nextReports,
            objective3CompletedAtSimMs:
              econ.objective3CompletedAtSimMs ?? (meetsObj3 ? act.completesAtSimMs : null),
          },
          nextIdCounter: cur.nextIdCounter + 1,
          activityLog: appendLog(
            cur,
            isVietnameseLocale(cur.locale)
              ? `Hoàn thành báo cáo Nghiên cứu thị trường (${depth}) — Ước tính PMF: ${report.estimatedPmfScore}/100.`
              : `Completed ${depth} Market Research report — Est. PMF: ${report.estimatedPmfScore}/100.`,
            'success',
            realNowMs
          ),
        };
        lastToast = {
          id: `toast_research_${reportId}`,
          title: isVietnameseLocale(cur.locale)
            ? 'Hoàn thành Nghiên cứu thị trường'
            : 'Market Research Complete',
          detail: isVietnameseLocale(cur.locale)
            ? `TAM: ${report.tam.toLocaleString()} · PMF ước tính: ${report.estimatedPmfScore}/100`
            : `TAM: ${report.tam.toLocaleString()} · Est. PMF: ${report.estimatedPmfScore}/100`,
          tone: 'success',
        };
      } else if (act.type === 'ops_task' && act.payload?.opsTaskId) {
        const opsDone = completeOperationalTask({
          opsState: cur.productOperations ?? createInitialProductOperationsState(),
          products: cur.productRegistry ?? [],
          aiCore: cur.aiCore,
          clock: cur.gameClock,
          moneyUsd: cur.money,
          skills: cur.skills,
          reputation: cur.reputation,
          opsTaskId: String(act.payload.opsTaskId),
          simEpochMs: act.completesAtSimMs,
          quotaNowMs: stepQuotaNow,
          locale: cur.locale,
          financialLedger: cur.financialLedger,
          dayKey: getSimDayKey(act.completesAtSimMs),
        });
        const opsDayKey = getSimDayKey(act.completesAtSimMs);
        const opsRole = String(act.payload?.role ?? act.payload?.agentRole ?? '');
        const opsRoleGrants: Partial<Record<SkillId, number>> =
          opsRole === 'marketing_agent' || opsRole === 'business_agent'
            ? { business: 3, product: 2 }
            : opsRole === 'design_agent'
            ? { design: 3, product: 2 }
            : opsRole === 'qa_agent' || opsRole === 'support_agent'
            ? { technical: 3, product: 2 }
            : { business: 2, technical: 2, ai: 2 };
        const opsXp = grantSkillRewardsWithLedger(cur, {
          eventKeyPrefix: `ops_task_xp_${act.id}`,
          grants: opsRoleGrants,
          bucket: 'project',
          sourceSystem: 'product_ops',
          sourceActivityId: String(act.payload.opsTaskId),
          labelEn: `Product Operations task: ${act.title ?? act.payload.opsTaskId}`,
          labelVi: `Tác vụ Vận hành Sản phẩm: ${act.title ?? act.payload.opsTaskId}`,
          dailyCapKey: `ops_${opsDayKey}`,
          dailyCapMaxXpPerSkill: 36,
        });
        cur = {
          ...cur,
          money: opsDone.moneyUsd,
          financialLedger: opsDone.financialLedger,
          productOperations: opsDone.opsState,
          productRegistry: opsDone.products,
          aiCore: opsDone.aiCore,
          gameClock: opsDone.clock,
          skills: opsXp.nextSkills,
          skillLedger: opsXp.nextLedger,
        };
        for (const n of opsDone.notifications) {
          cur = {
            ...cur,
            nextIdCounter: cur.nextIdCounter + 1,
            activityLog: appendLog(cur, `${n.title} — ${n.detail}`, n.tone, realNowMs),
          };
          lastToast = {
            id: `toast_ops_${realNowMs}_${cur.nextIdCounter}`,
            title: n.title,
            detail: n.detail,
            tone: n.tone,
          };
        }
      } else if (act.type === 'agent_task' || act.type === 'subagent_task') {
        const prevProjects = cur.studioProjects ?? [];
        const prevHintsByProj = new Map(
          prevProjects.map((p) => [p.id, (p.learningHintsTriggered ?? []).length])
        );
        const prevStateByProj = new Map(
          prevProjects.map((p) => [p.id, p.state])
        );
        // 1) Check if this activity belongs to a Multi-Project HITL Orchestrator project
        const projStep = processCompletedProjectActivity({
          projects: prevProjects,
          aiCore: cur.aiCore,
          clock: cur.gameClock,
          activity: act,
          quotaNowMs: stepQuotaNow,
          skills: cur.skills,
          academy: computeAcademyGameplayModifiers(cur.academy, cur.skills),
          academyState: cur.academy,
        });
        if (projStep.handled) {
          let nextAcademy = cur.academy ?? createInitialAcademyState();
          for (const proj of projStep.nextProjects) {
            const prevLen = prevHintsByProj.get(proj.id) ?? 0;
            const hints = proj.learningHintsTriggered ?? [];
            if (hints.length > prevLen) {
              for (const rawHint of hints.slice(prevLen)) {
                nextAcademy = recommendLessonForMistake(
                  nextAcademy,
                  rawHint as LearningRecommendation['mistakeType'],
                  proj.id,
                  projStep.nextClock.simEpochMs
                );
              }
            }
          }
          const autoRecharged = processApiAutoRecharges(projStep.nextAiCore, cur.money);
          let nextProjectsAfterRecharge = projStep.nextProjects;
          let nextAiCoreAfterRecharge = autoRecharged.nextCore;
          let nextClockAfterRecharge = projStep.nextClock;
          let rechargeMoney = cur.money;
          let rechargeLedger = cur.financialLedger;
          const autoRechargeSpent = roundUsd(cur.money - autoRecharged.nextMoney);
          if (autoRechargeSpent > 0.005) {
            const rcEv = recordCanonicalFinancialEvent({
              moneyUsd: cur.money,
              ledger: cur.financialLedger,
              eventKey: `api_autorecharge_${act.id}_${Math.floor(stepQuotaNow / 1000)}`,
              timestampSimMs: projStep.nextClock.simEpochMs,
              dayKey: getSimDayKey(projStep.nextClock.simEpochMs),
              type: 'expense',
              category: 'ai_prepaid_credit',
              amountUsd: autoRechargeSpent,
              descriptionEn: 'Automatic API prepaid credit recharge',
              descriptionVi: 'Tự động nạp tín dụng API trả trước',
              source: 'system_billing',
              allowOverdraft: true,
            });
            rechargeMoney = rcEv.nextMoneyUsd;
            rechargeLedger = rcEv.nextLedger;
            const recovered = reconcileAndRecoverPausedProjects({
              projects: nextProjectsAfterRecharge,
              aiCore: nextAiCoreAfterRecharge,
              clock: nextClockAfterRecharge,
              quotaNowMs: stepQuotaNow,
              autoResumeEligible: true,
            });
            nextProjectsAfterRecharge = recovered.nextProjects;
            nextAiCoreAfterRecharge = recovered.nextAiCore;
            nextClockAfterRecharge = recovered.nextClock;
          }

          cur = {
            ...cur,
            money: rechargeMoney,
            financialLedger: rechargeLedger,
            studioProjects: nextProjectsAfterRecharge,
            aiCore: nextAiCoreAfterRecharge,
            gameClock: nextClockAfterRecharge,
            academy: nextAcademy,
          };

          // Award stage-milestone XP when a project advances cleanly out of an active discipline stage
          const STAGE_XP_ELIGIBLE = new Set([
            'planning',
            'research',
            'design',
            'architecture',
            'implementation',
            'qa',
          ]);
          for (const proj of nextProjectsAfterRecharge) {
            const prevStage = prevStateByProj.get(proj.id);
            if (
              prevStage &&
              prevStage !== proj.state &&
              STAGE_XP_ELIGIBLE.has(prevStage) &&
              proj.state !== 'failed' &&
              proj.state !== 'cancelled' &&
              proj.state !== 'waiting_for_resources' &&
              proj.state !== 'paused'
            ) {
              const stageGrants = computeStudioProjectStageXp(proj, prevStage);
              const stageXp = grantSkillRewardsWithLedger(cur, {
                eventKeyPrefix: `proj_stage_${proj.id}_${prevStage}`,
                grants: stageGrants,
                bucket: 'project',
                sourceSystem: 'studio_project_stage',
                sourceActivityId: `${proj.id}:${prevStage}`,
                projectId: proj.id,
                ...(proj.targetProductId ? { productId: proj.targetProductId } : {}),
                labelEn: `${proj.title} — ${prevStage} stage completed`,
                labelVi: `${proj.title} — hoàn tất giai đoạn ${prevStage}`,
              });
              cur = {
                ...cur,
                skills: stageXp.nextSkills,
                skillLedger: stageXp.nextLedger,
              };
            }
          }
          for (const sw of projStep.routerSwitchEvents ?? []) {
            const msg = isVietnameseLocale(cur.locale) ? sw.messageVi : sw.messageEn;
            cur = {
              ...cur,
              nextIdCounter: cur.nextIdCounter + 1,
              activityLog: appendLog(cur, msg, 'info', realNowMs),
            };
            if (!lastToast) {
              lastToast = {
                id: `toast_router_switch_${realNowMs}_${cur.nextIdCounter}`,
                title:
                  isVietnameseLocale(cur.locale)
                    ? 'Router đã tự động chuyển tài khoản'
                    : 'Router Switched Account',
                detail: msg,
                tone: 'info',
              };
            }
          }
          if (projStep.gateTriggeredProject) {
            const gProj = projStep.gateTriggeredProject;
            lastToast = {
              id: `toast_gate_${realNowMs}_${cur.nextIdCounter}`,
              title: `${gProj.title}`,
              detail: gProj.activeGate?.title ?? 'Human Review Gate waiting for approval',
              tone: 'warning',
            };
          }
          continue;
        }

        // 2) Otherwise delegate to AgentFactory client contract runs
        const del = processCompletedDelegationActivity({
          factory: cur.agentFactory,
          clock: cur.gameClock,
          aiCore: cur.aiCore,
          activity: act,
          realNowMs: stepQuotaNow,
        });
        if (del.handled) {
          cur = {
            ...cur,
            agentFactory: del.nextFactory,
            gameClock: del.nextClock,
            aiCore: del.nextAiCore,
          };
          if (del.completedRunReward) {
            const rew = del.completedRunReward;
            const rewEv = recordCanonicalFinancialEvent({
              moneyUsd: cur.money,
              ledger: cur.financialLedger,
              eventKey: `contract_reward_${act.id}`,
              timestampSimMs: cur.gameClock.simEpochMs,
              dayKey: getSimDayKey(cur.gameClock.simEpochMs),
              type: 'income',
              category: 'work_income',
              amountUsd: rew.rewardMoney,
              descriptionEn: `AI Contract delivered: ${rew.title}`,
              descriptionVi: `Hoàn tất hợp đồng AI: ${rew.title}`,
              source: 'agent_auto',
            });
            const contractXp = grantSkillRewardsWithLedger(cur, {
              eventKeyPrefix: `contract_xp_${act.id}`,
              grants: { ai: 40, technical: 30, business: 25, product: 15 },
              bucket: 'project',
              sourceSystem: 'ai_contract',
              sourceActivityId: act.id,
              labelEn: `AI Contract delivered: ${rew.title}`,
              labelVi: `Hoàn tất hợp đồng AI: ${rew.title}`,
            });
            const contractXpNote = formatSkillXpSummary(
              contractXp.grantedBySkill,
              cur.locale
            );
            const summaryMsg =
              isVietnameseLocale(cur.locale)
                ? `Hợp đồng AI "${rew.title}" hoàn tất! Doanh thu +${formatCurrency(rew.rewardMoney, cur.locale)}${contractXpNote ? ` • ${contractXpNote}` : ''}`
                : `AI Contract "${rew.title}" completed! Revenue +${formatCurrency(rew.rewardMoney, cur.locale)}${contractXpNote ? ` • ${contractXpNote}` : ''}`;
            cur = {
              ...cur,
              skills: contractXp.nextSkills,
              skillLedger: contractXp.nextLedger,
              money: rewEv.nextMoneyUsd,
              financialLedger: rewEv.nextLedger,
              reputation: cur.reputation + 2,
              nextIdCounter: cur.nextIdCounter + 1,
              activityLog: appendLog(cur, summaryMsg, 'success', realNowMs),
            };
            lastToast = {
              id: `toast_contract_${realNowMs}_${cur.nextIdCounter}`,
              title: isVietnameseLocale(cur.locale) ? 'Hoàn thành Hợp đồng Vibe Studio!' : 'AI Contract Delivered!',
              detail: summaryMsg,
              tone: 'success',
            };
          }
        }
      }
    }
  }

  if (
    cur.studioProjects !== state.studioProjects ||
    cur.productOperations !== state.productOperations ||
    cur.productRegistry !== state.productRegistry
  ) {
    cur = syncCompanyChatWithSimulation(cur);
  }

  const reconciledDistress = reconcileFinancialDistress(
    cur.financialDistress,
    cur.money,
    cur.gameClock.simEpochMs
  );
  if (reconciledDistress !== cur.financialDistress) {
    cur = {
      ...cur,
      financialDistress: reconciledDistress,
    };
  }

  return { state: cur, toast: lastToast };
}

export function dismissFinancialDistressWarningAction(state: GameState): GameState {
  return {
    ...state,
    financialDistress: dismissFinancialDistressWarningForToday(
      state.financialDistress,
      state.gameClock.simEpochMs
    ),
  };
}

/**
 * Compatibility alias delegating directly to the authoritative `advanceGameTime` engine.
 */
export function fastForwardGameSimulation(
  state: GameState,
  deltaSimMinutes: number,
  realNowMs = Date.now()
): ActionResult {
  return advanceGameTime(state, deltaSimMinutes, 'fast_forward', realNowMs);
}

export function tickGameSimulation(
  state: GameState,
  realNowMs = Date.now()
): ActionResult {
  const deltaSimMs = computeRealDeltaSimMs(state.gameClock, realNowMs);
  if (deltaSimMs <= 0) {
    if (state.gameClock.paused) {
      return { state };
    }
    const quotaNowMs = state.gameClock.simEpochMs;
    const nextResetDue = getEarliestUpcomingQuotaResetMs(state.aiCore, quotaNowMs);
    const nextAi =
      nextResetDue !== null && nextResetDue <= quotaNowMs
        ? reconcileAllPools(state.aiCore, quotaNowMs)
        : state.aiCore;

    const nextBillDue = getEarliestUpcomingSubscriptionBillingMs(nextAi, quotaNowMs);
    const billing =
      nextBillDue !== null && nextBillDue <= quotaNowMs
        ? processDueSubscriptionRenewals(nextAi, state.money, quotaNowMs)
        : { nextCore: nextAi, nextMoney: state.money };

    const projects = state.studioProjects ?? [];
    const hasWaiting = projects.some((p) => p.state === 'waiting_for_resources');
    const resumed = hasWaiting
      ? resumeWaitingProjectsOnQuotaReset({
          projects,
          aiCore: billing.nextCore,
          clock: state.gameClock,
          quotaNowMs,
        })
      : {
          nextProjects: projects,
          nextAiCore: billing.nextCore,
          nextClock: state.gameClock,
          resumedProjectIds: [] as string[],
          routerSwitchEvents: [] as RouterSwitchEvent[],
        };

    const hasInProgress = resumed.nextClock.scheduledActivities.some(
      (a) => a.status === 'in_progress'
    );
    const synced =
      hasInProgress && resumed.nextProjects.length > 0
        ? syncLiveProjectWorkspaceActivity(resumed.nextProjects, resumed.nextClock)
        : resumed.nextProjects;

    const unchanged =
      resumed.nextAiCore === state.aiCore &&
      billing.nextMoney === state.money &&
      resumed.resumedProjectIds.length === 0 &&
      resumed.routerSwitchEvents.length === 0 &&
      synced === projects;

    if (unchanged) {
      return { state };
    }

    let tickMoney = billing.nextMoney;
    let tickLedger = state.financialLedger;
    const tickRenewDelta = roundUsd(state.money - billing.nextMoney);
    if (tickRenewDelta > 0.005) {
      const tickDayKey = getSimDayKey(resumed.nextClock.simEpochMs);
      const tickRenewEv = recordCanonicalFinancialEvent({
        moneyUsd: state.money,
        ledger: state.financialLedger,
        eventKey: `ai_sub_tick_renew_${tickDayKey}_${Math.floor(quotaNowMs / 60_000)}`,
        timestampSimMs: resumed.nextClock.simEpochMs,
        dayKey: tickDayKey,
        type: 'expense',
        category: 'ai_subscription',
        amountUsd: tickRenewDelta,
        descriptionEn: 'AI provider monthly subscription renewal',
        descriptionVi: 'Gia hạn gói đăng ký nhà cung cấp AI hàng tháng',
        source: 'system_billing',
        allowOverdraft: true,
      });
      tickMoney = tickRenewEv.nextMoneyUsd;
      tickLedger = tickRenewEv.nextLedger;
    }

    let nextState: GameState = {
      ...state,
      money: tickMoney,
      financialLedger: tickLedger,
      aiCore: resumed.nextAiCore,
      studioProjects: synced,
      gameClock: { ...resumed.nextClock, lastRealTickMs: realNowMs },
    };
    let switchToast: ToastMessage | undefined;
    for (const sw of resumed.routerSwitchEvents) {
      const msg = isVietnameseLocale(nextState.locale) ? sw.messageVi : sw.messageEn;
      nextState = {
        ...nextState,
        nextIdCounter: nextState.nextIdCounter + 1,
        activityLog: appendLog(nextState, msg, 'info', realNowMs),
      };
      switchToast = {
        id: `toast_router_switch_${realNowMs}_${nextState.nextIdCounter}`,
        title:
          isVietnameseLocale(nextState.locale)
            ? 'Router đã tự động chuyển tài khoản'
            : 'Router Switched Account',
        detail: msg,
        tone: 'info',
      };
    }

    return {
      state: nextState,
      toast: switchToast,
    };
  }
  return advanceGameTime(state, deltaSimMs / ONE_MINUTE_MS, 'tick', realNowMs);
}

export function setGameClockSpeed(
  state: GameState,
  speed: GameSpeedMultiplier,
  realNowMs = Date.now()
): GameState {
  // Flush accumulated elapsed simulated time at the previous speed before switching,
  // preserving fractional simulated time with zero discontinuities.
  const flushed =
    !state.gameClock.paused &&
    state.gameClock.speedMultiplier > 0 &&
    realNowMs > state.gameClock.lastRealTickMs
      ? tickGameSimulation(state, realNowMs).state
      : state;
  return {
    ...flushed,
    gameClock: setClockSpeed(flushed.gameClock, speed, realNowMs),
  };
}

export function toggleGamePause(
  state: GameState,
  realNowMs = Date.now()
): GameState {
  const isCurrentlyPaused = state.gameClock.paused || state.gameClock.speedMultiplier === 0;
  // Flush elapsed simulated time up to the exact pause instant so zero fractional time is lost.
  const flushed =
    !isCurrentlyPaused && realNowMs > state.gameClock.lastRealTickMs
      ? tickGameSimulation(state, realNowMs).state
      : state;
  return {
    ...flushed,
    gameClock: toggleClockPause(flushed.gameClock, realNowMs),
  };
}

export function buyAccountSlotUpgrade(
  state: GameState,
  now = Date.now()
): ActionResult {
  const res = upgradeAccountSlotCapacity(state.aiCore);
  if (!res.ok) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? 'Đã đạt số lượng khe tài khoản AI tối đa.'
          : 'Maximum AI account slots reached.',
    };
  }
  if (state.money < res.cost) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? `Cần ${formatCurrency(res.cost, state.locale)} để mở rộng lên ${res.newCapacity} khe tài khoản AI.`
          : `Need ${formatCurrency(res.cost, state.locale)} to expand to ${res.newCapacity} AI account slots.`,
    };
  }
  const msg =
    isVietnameseLocale(state.locale)
      ? `Mở rộng sức chứa Quản lý tài khoản AI lên ${res.newCapacity} tài khoản (-${formatCurrency(res.cost, state.locale)}).`
      : `Expanded AI Account Manager capacity to ${res.newCapacity} accounts (-${formatCurrency(res.cost, state.locale)}).`;
  return {
    state: {
      ...state,
      money: Math.round((state.money - res.cost) * 100) / 100,
      aiCore: res.nextCore,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', now),
    },
    toast: {
      id: `toast_slots_${now}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? `Đã mở ${res.newCapacity} khe Tài khoản AI` : `${res.newCapacity} Account Slots Unlocked`,
      detail: msg,
      tone: 'success',
    },
  };
}

export function buyAiMarketplaceAccount(
  state: GameState,
  planKey: string,
  options?: {
    accountId?: string;
    displayName?: string;
    sharedWithAccountId?: string;
    priority?: number;
  },
  now = Date.now()
): ActionResult {
  if (isDemoEdition()) {
    const planDef = SUBSCRIPTION_PLAN_REGISTRY[planKey];
    const providerId = planDef?.providerId ?? planKey.split('_')[0] ?? '';
    if (providerId && !isDemoProviderAllowed(providerId)) {
      return {
        state,
        error: `${providerId}: ${DEMO_UNAVAILABLE_LABEL}`,
      };
    }
  }
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  const attempt = addPurchasedAccount(state.aiCore, planKey, quotaNowMs, options);
  if (!attempt.ok) {
    return {
      state,
      error:
        attempt.reason === 'account_capacity_full'
          ? isVietnameseLocale(state.locale)
            ? 'Hết khe chứa tài khoản AI! Hãy nâng cấp thêm khe trước.'
            : 'Account slot capacity full! Upgrade account slots first.'
          : attempt.reason,
    };
  }
  if (state.money < attempt.cost) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? `Cần ${formatCurrency(attempt.cost, state.locale)} để mua tài khoản này.`
          : `Need ${formatCurrency(attempt.cost, state.locale)} to purchase this AI account.`,
    };
  }
  const msg =
    isVietnameseLocale(state.locale)
      ? `Đã kết nối tài khoản mới: ${attempt.account.displayName} (-${formatCurrency(attempt.cost, state.locale)}).`
      : `Connected new AI account: ${attempt.account.displayName} (-${formatCurrency(attempt.cost, state.locale)}).`;
  return {
    state: {
      ...state,
      money: Math.round((state.money - attempt.cost) * 100) / 100,
      aiCore: attempt.nextCore,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', now),
    },
    toast: {
      id: `toast_acct_${now}_${state.nextIdCounter}`,
      title: attempt.account.displayName,
      detail: msg,
      tone: 'success',
    },
  };
}

export function setAccountRoutingAction(
  state: GameState,
  accountId: string,
  enabled: boolean
): GameState {
  return {
    ...state,
    aiCore: setAccountRoutingEnabled(state.aiCore, accountId, enabled),
  };
}

export function setAccountPriorityAction(
  state: GameState,
  accountId: string,
  priority: number
): GameState {
  return {
    ...state,
    aiCore: setAccountPriority(state.aiCore, accountId, priority),
  };
}

export interface AccountDependencyReport {
  accountId: string;
  hasDependencies: boolean;
  activeProjects: Array<{ id: string; title: string; state: string }>;
  opsTeams: Array<{ teamId: string; productId: string; productName: string }>;
  runningActivities: Array<{ id: string; title: string; type: string }>;
  hasActiveSubscription: boolean;
  eligibleTargetAccounts: Array<{
    accountId: string;
    displayName: string;
    providerId: string;
    subscriptionId: string;
    defaultModelId: string;
  }>;
}

export type AccountDeletionResolution =
  | { mode: 'transfer'; targetAccountId: string; targetModelId?: string }
  | { mode: 'pause_and_delete' };

/**
 * Inspects every live project, operations team, and active scheduled task depending on
 * an AI account so deletion NEVER silently orphans or corrupts running workloads.
 */
export function inspectAccountDependencies(
  state: GameState,
  accountId: string
): AccountDependencyReport {
  const acct = state.aiCore.accounts[accountId];
  const subId = acct?.subscriptionInstanceId ?? null;
  const activeProjects = (state.studioProjects ?? [])
    .filter(
      (p) =>
        (p.accountId === accountId || (subId && p.subscriptionInstanceId === subId)) &&
        p.state !== 'completed' &&
        p.state !== 'cancelled' &&
        p.state !== 'failed'
    )
    .map((p) => ({ id: p.id, title: p.title, state: p.state }));

  const opsTeams = (state.productOperations?.teams ?? [])
    .filter(
      (t) =>
        t.status === 'active' &&
        (t.accountId === accountId || (subId && t.subscriptionInstanceId === subId))
    )
    .map((t) => {
      const prod = state.productRegistry.find((p) => p.productId === t.productId);
      return {
        teamId: t.operationsTeamId,
        productId: t.productId,
        productName: prod?.title ?? t.productId,
      };
    });

  const runningActivities = (state.gameClock?.scheduledActivities ?? [])
    .filter(
      (a) =>
        a.status === 'in_progress' &&
        (String(a.payload?.accountId ?? '') === accountId ||
          (subId && String(a.payload?.subscriptionInstanceId ?? '') === subId))
    )
    .map((a) => ({ id: a.id, title: a.title, type: a.type }));

  const activeSubs = getActiveSubscriptions(state.aiCore);
  const eligibleTargetAccounts = activeSubs
    .filter((s) => s.accountId !== accountId)
    .map((s) => {
      const targetAcct = state.aiCore.accounts[s.accountId];
      const models = getSelectableModelsForSubscription(state.aiCore, s.id);
      return {
        accountId: s.accountId,
        displayName: targetAcct?.displayName ?? s.accountId,
        providerId: s.providerId,
        subscriptionId: s.id,
        defaultModelId: s.selectedModelId ?? models[0]?.id ?? '',
      };
    })
    .filter((t) => Boolean(t.defaultModelId));

  const subRecord = subId ? state.aiCore.subscriptions?.[subId] : undefined;
  const hasActiveSubscription = Boolean(
    subRecord && (subRecord.status === 'active' || subRecord.subscriptionStatus === 'active')
  );

  return {
    accountId,
    hasDependencies:
      activeProjects.length > 0 ||
      opsTeams.length > 0 ||
      runningActivities.length > 0,
    activeProjects,
    opsTeams,
    runningActivities,
    hasActiveSubscription,
    eligibleTargetAccounts,
  };
}

/**
 * Safely deletes an AI account by either transferring all active projects & operations teams
 * to an eligible active account OR gracefully pausing dependent workloads first.
 * Historical `aiCore.ledger` token/cost usage records are strictly preserved!
 */
export function deleteAiAccountWithReassignmentAction(
  state: GameState,
  accountId: string,
  resolution: AccountDeletionResolution,
  now = Date.now()
): ActionResult {
  const isVi = isVietnameseLocale(state.locale);
  const acct = state.aiCore.accounts[accountId];
  if (!acct || acct.removedAt) {
    return {
      state,
      error: isVi ? 'Tài khoản không tồn tại hoặc đã được gỡ.' : 'Account not found or already removed.',
    };
  }
  if (accountId === DEFAULT_ACCOUNT_ID) {
    return {
      state,
      error: isVi
        ? 'Không thể xóa tài khoản gốc mặc định (chỉ có thể tắt định tuyến).'
        : 'Cannot delete primary studio account (disable routing instead).',
    };
  }

  const subId = acct.subscriptionInstanceId ?? null;
  let nextStudioProjects = state.studioProjects;
  let nextProductOperations = state.productOperations;
  let nextClock = state.gameClock;
  let nextAiCoreForAbort = state.aiCore;

  // Cancel any in-flight scheduled activities tied to the removed account so phantom completions never fire
  const affectedProjectIds = new Set(
    state.studioProjects
      .filter(
        (p) =>
          (p.accountId === accountId || (subId && p.subscriptionInstanceId === subId)) &&
          p.state !== 'completed' &&
          p.state !== 'cancelled' &&
          p.state !== 'failed'
      )
      .map((p) => p.id)
  );
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  for (const pid of affectedProjectIds) {
    const interrupted = interruptActiveStreamsForProject({
      projects: nextStudioProjects,
      aiCore: nextAiCoreForAbort,
      clock: nextClock,
      projectId: pid,
      quotaNowMs,
    });
    nextStudioProjects = interrupted.nextProjects;
    nextAiCoreForAbort = interrupted.nextAiCore;
  }

  if (resolution.mode === 'transfer') {
    const targetAcct = nextAiCoreForAbort.accounts[resolution.targetAccountId];
    const targetSub = targetAcct?.subscriptionInstanceId
      ? nextAiCoreForAbort.subscriptions?.[targetAcct.subscriptionInstanceId]
      : undefined;
    if (
      !targetAcct ||
      targetAcct.removedAt ||
      !targetAcct.subscriptionActive ||
      !targetSub ||
      targetSub.status !== 'active'
    ) {
      return {
        state,
        error: isVi
          ? 'Tài khoản đích không hợp lệ hoặc đã ngừng hoạt động.'
          : 'Selected replacement account is not active.',
      };
    }
    if (isDemoEdition() && !isDemoProviderAllowed(targetAcct.providerId)) {
      return {
        state,
        error: `${targetAcct.providerId}: ${DEMO_UNAVAILABLE_LABEL}`,
      };
    }
    const targetModels = getSelectableModelsForSubscription(nextAiCoreForAbort, targetSub.id);
    const resolvedModelId =
      resolution.targetModelId &&
      targetModels.some((m) => m.id === resolution.targetModelId)
        ? resolution.targetModelId
        : targetSub.selectedModelId ?? targetModels[0]?.id ?? '';

    if (!resolvedModelId) {
      return {
        state,
        error: isVi
          ? 'Tài khoản đích chưa có mô hình AI khả dụng.'
          : 'Replacement account has no selectable AI model.',
      };
    }

    // Cancel stale in-flight activities on the old account before switching each project cleanly
    nextClock = {
      ...nextClock,
      scheduledActivities: nextClock.scheduledActivities.map((a) =>
        a.status === 'in_progress' &&
        (String(a.payload?.accountId ?? '') === accountId ||
          (subId && String(a.payload?.subscriptionInstanceId ?? '') === subId) ||
          affectedProjectIds.has(String(a.payload?.studioProjectId ?? '')))
          ? { ...a, status: 'cancelled' as const }
          : a
      ),
    };

    for (const pid of affectedProjectIds) {
      const switched = switchProjectAccount({
        projects: nextStudioProjects,
        aiCore: nextAiCoreForAbort,
        clock: nextClock,
        projectId: pid,
        targetAccountId: targetAcct.id,
        newModelId: resolvedModelId,
        quotaNowMs,
      });
      if (switched.ok) {
        nextStudioProjects = switched.nextProjects;
        nextClock = switched.nextClock;
      } else {
        // Fallback: reassign reference safely while keeping project recoverable
        const proj = nextStudioProjects.find((p) => p.id === pid);
        if (proj) {
          const prevSnap = createProviderAssignmentSnapshot(
            nextAiCoreForAbort,
            proj,
            quotaNowMs,
            'detached_deleted'
          );
          const nextProj = {
            ...proj,
            providerId: targetSub.providerId,
            accountId: targetAcct.id,
            subscriptionInstanceId: targetSub.id,
            mainModelId: resolvedModelId,
            originalProviderSnapshot: proj.originalProviderSnapshot ?? prevSnap,
            providerHistory: [...(proj.providerHistory ?? []), prevSnap].slice(-20),
            providerRecoveryReason: null,
            waitingReason: 'manual_account_selection' as const,
            pauseInfo: buildFallbackPauseInfoForProject(
              {
                ...proj,
                providerId: targetSub.providerId,
                accountId: targetAcct.id,
                subscriptionInstanceId: targetSub.id,
                mainModelId: resolvedModelId,
              },
              nextAiCoreForAbort,
              nextClock.simEpochMs,
              'provider_reassignment_required',
              'Transferred to replacement account. Review and resume when ready.'
            ),
          };
          nextStudioProjects = nextStudioProjects.map((p) => (p.id === pid ? nextProj : p));
        }
      }
    }

    if (state.productOperations) {
      nextProductOperations = {
        ...state.productOperations,
        teams: state.productOperations.teams.map((t) => {
          const isMatch =
            t.accountId === accountId || (subId && t.subscriptionInstanceId === subId);
          if (!isMatch) return t;
          return {
            ...t,
            providerId: targetSub.providerId,
            accountId: targetAcct.id,
            subscriptionInstanceId: targetSub.id,
            modelId: resolvedModelId,
          };
        }),
      };
    }
  } else {
    // Safe pause_and_delete: preserve historical provider snapshot, checkpoint, tokens & cost,
    // and transition affected projects into recoverable `waiting_for_resources` + `account_removed` state.
    nextClock = {
      ...nextClock,
      scheduledActivities: nextClock.scheduledActivities.map((a) =>
        a.status === 'in_progress' &&
        (String(a.payload?.accountId ?? '') === accountId ||
          (subId && String(a.payload?.subscriptionInstanceId ?? '') === subId) ||
          affectedProjectIds.has(String(a.payload?.studioProjectId ?? '')))
          ? { ...a, status: 'cancelled' as const }
          : a
      ),
    };

    nextStudioProjects = nextStudioProjects.map((p) => {
      if (!affectedProjectIds.has(p.id)) return p;
      const oldSnapshot = createProviderAssignmentSnapshot(
        nextAiCoreForAbort,
        p,
        nextClock.simEpochMs,
        'detached_deleted'
      );
      const originalSnapshot = p.originalProviderSnapshot ?? oldSnapshot;
      const pauseInfo = buildFallbackPauseInfoForProject(
        p,
        nextAiCoreForAbort,
        nextClock.simEpochMs,
        'account_removed',
        `AI package "${acct.displayName}" was deleted. Completed progress and billing history are preserved — choose Change AI Provider to resume.`
      );
      return {
        ...p,
        state: p.activeGate ? p.state : ('waiting_for_resources' as const),
        waitingReason: p.activeGate ? p.waitingReason : ('manual_account_selection' as const),
        providerRecoveryReason: 'account_deleted' as const,
        pauseInfo: p.activeGate ? p.pauseInfo : pauseInfo,
        interruptedTask: p.interruptedTask ?? {
          stage: pauseInfo.checkpointStage,
          taskName: pauseInfo.checkpointTaskName,
          agentRole: pauseInfo.checkpointAgentRole,
          durationSimMinutes: pauseInfo.checkpointDurationSimMinutes,
          remainingTurns: pauseInfo.checkpointRemainingTurns,
          subtaskRemainingTurns: pauseInfo.checkpointSubtaskRemainingTurns,
          isRevision: pauseInfo.checkpointIsRevision,
          fixDefects: pauseInfo.checkpointFixDefects,
          isRefactor: pauseInfo.checkpointIsRefactor,
          isRetest: pauseInfo.checkpointIsRetest,
          interruptedAtSimMs: nextClock.simEpochMs,
          reason: 'account_removed',
        },
        originalProviderSnapshot: {
          ...originalSnapshot,
          status: 'detached_deleted' as const,
        },
        providerHistory: [...(p.providerHistory ?? []), oldSnapshot].slice(-20),
        lastAutoResumeAttemptAtSimMs: null,
        consecutiveImmediatePauses: 0,
      };
    });

    if (state.productOperations) {
      nextProductOperations = {
        ...state.productOperations,
        teams: state.productOperations.teams.map((t) => {
          const isMatch =
            t.accountId === accountId || (subId && t.subscriptionInstanceId === subId);
          if (!isMatch) return t;
          return {
            ...t,
            status: 'paused',
          };
        }),
      };
    }
  }

  const nextCore = deactivateAndRemoveAccount(nextAiCoreForAbort, accountId, now);
  const summaryMsg =
    resolution.mode === 'transfer'
      ? isVi
        ? `Đã chuyển toàn bộ dự án & đội vận hành sang ${getAccountDisplayName(resolution.targetAccountId, nextAiCoreForAbort.accounts)} và gỡ tài khoản ${acct.displayName}. Lịch sử token vẫn được bảo toàn.`
        : `Transferred all dependent projects & ops teams to ${getAccountDisplayName(resolution.targetAccountId, nextAiCoreForAbort.accounts)} and removed ${acct.displayName}. Historical usage ledger preserved.`
      : isVi
      ? `Đã tạm dừng an toàn các dự án/vận hành phụ thuộc (trạng thái Cần Nhà cung cấp AI) và gỡ tài khoản ${acct.displayName}. Lịch sử token vẫn được bảo toàn.`
      : `Safely paused dependent workloads (AI Provider Required state) and removed ${acct.displayName}. Historical usage ledger preserved.`;

  return {
    state: {
      ...state,
      aiCore: nextCore,
      gameClock: nextClock,
      studioProjects: nextStudioProjects,
      productOperations: nextProductOperations,
      activityLog: appendLog(state, summaryMsg, 'info', now),
    },
  };
}

export function removeAiAccountAction(
  state: GameState,
  accountId: string,
  now = Date.now()
): ActionResult {
  if (accountId === DEFAULT_ACCOUNT_ID) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? 'Không thể xóa tài khoản gốc mặc định (chỉ có thể tắt định tuyến).'
          : 'Cannot delete primary studio account (disable routing instead).',
    };
  }
  const deps = inspectAccountDependencies(state, accountId);
  if (deps.hasDependencies) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? `Tài khoản đang gắn với ${deps.activeProjects.length} dự án & ${deps.opsTeams.length} đội vận hành. Hãy chuyển tài khoản thay thế hoặc tạm dừng an toàn trước khi xóa.`
          : `Account has ${deps.activeProjects.length} active project(s) & ${deps.opsTeams.length} ops team(s). Reassign or pause workloads before deleting.`,
    };
  }
  return {
    state: {
      ...state,
      aiCore: deactivateAndRemoveAccount(state.aiCore, accountId, now),
    },
  };
}

export function setAiRouterStrategyAction(
  state: GameState,
  strategy: RoutingStrategy,
  options?: { manualAccountId?: string | null; manualModelId?: string | null },
  now = Date.now()
): GameState {
  if (isDemoEdition()) return state;
  const nextAiCore = setRoutingStrategy(state.aiCore, strategy, options);
  return applyRouterStateAndRecoverProjects(state, nextAiCore, now).state;
}

export function launchClientContract(
  state: GameState,
  contractId: string,
  now = Date.now()
): ActionResult {
  const res = startDelegationContract({
    factory: state.agentFactory,
    clock: state.gameClock,
    contractId,
  });
  const msg =
    isVietnameseLocale(state.locale)
      ? `Khởi chạy Hợp đồng AI "${res.run.title}" với Sub-Agent & Router đa tài khoản!`
      : `Launched AI Contract "${res.run.title}" with Sub-Agents & Multi-Account Router!`;
  return {
    state: {
      ...state,
      agentFactory: res.nextFactory,
      gameClock: res.nextClock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'info', now),
    },
    toast: {
      id: `toast_run_${now}_${state.nextIdCounter}`,
      title: res.run.title,
      detail: msg,
      tone: 'info',
    },
  };
}

export function buyProviderSubscriptionAction(
  state: GameState,
  planId: string,
  options?: {
    accountId?: string;
    subscriptionId?: string;
    displayName?: string;
    sharedWithSubscriptionId?: string;
    sharedWithAccountId?: string;
    priority?: number;
  },
  now = Date.now()
): ActionResult {
  if (isDemoEdition()) {
    const planDef = SUBSCRIPTION_PLAN_REGISTRY[planId];
    if (planDef && !isDemoProviderAllowed(planDef.providerId)) {
      return {
        state,
        error: `${planDef.providerId}: ${DEMO_UNAVAILABLE_LABEL}`,
      };
    }
  }
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  const res = purchaseProviderSubscription(state.aiCore, planId, quotaNowMs, options);
  if (!res.ok) {
    return {
      state,
      error:
        res.reason === 'account_capacity_full'
          ? isVietnameseLocale(state.locale)
            ? 'Hết khe chứa tài khoản AI! Hãy nâng cấp thêm khe trước.'
            : 'Account slot capacity full! Upgrade account slots first.'
          : res.reason,
    };
  }
  if (state.money < res.cost) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? `Cần ${formatCurrency(res.cost, state.locale)} để đăng ký gói ${getPlanDisplayName(res.subscription.planId)}.`
          : `Need ${formatCurrency(res.cost, state.locale)} to purchase ${getPlanDisplayName(res.subscription.planId)}.`,
    };
  }
  const isPaygInitialCredit =
    res.account.budget?.billingModel === 'pay_as_you_go_api';
  const subCharge = recordCanonicalFinancialEvent({
    moneyUsd: state.money,
    ledger: state.financialLedger,
    eventKey: `buy_sub_${res.subscription.id}_${state.nextIdCounter}`,
    timestampSimMs: state.gameClock.simEpochMs,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
    type: 'expense',
    category: isPaygInitialCredit ? 'ai_prepaid_credit' : 'ai_subscription',
    amountUsd: res.cost,
    descriptionEn: isPaygInitialCredit
      ? `API Prepaid Credit initial deposit: ${res.account.displayName}`
      : `AI Subscription activated: ${res.account.displayName}`,
    descriptionVi: isPaygInitialCredit
      ? `Nạp tín dụng API trả trước ban đầu: ${res.account.displayName}`
      : `Đăng ký gói AI: ${res.account.displayName}`,
    accountId: res.account.id,
    source: 'manual',
    allowOverdraft: false,
  });
  const msg =
    isVietnameseLocale(state.locale)
      ? `Đã kích hoạt gói "${res.account.displayName}" (-${formatCurrency(res.cost, state.locale)}).`
      : `Activated subscription "${res.account.displayName}" (-${formatCurrency(res.cost, state.locale)}).`;
  return {
    state: {
      ...state,
      money: subCharge.nextMoneyUsd,
      financialLedger: subCharge.nextLedger,
      aiCore: res.nextCore,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', now),
    },
    toast: {
      id: `toast_sub_${now}_${state.nextIdCounter}`,
      title: res.account.displayName,
      detail: msg,
      tone: 'success',
    },
  };
}

export function selectSubscriptionModelAction(
  state: GameState,
  subscriptionId: string,
  modelId: string
): ActionResult {
  if (isDemoEdition()) {
    const sub = state.aiCore.subscriptions?.[subscriptionId];
    const modelSpec = state.aiCore.models[modelId];
    const modelProviderId =
      modelSpec?.developerId ?? modelSpec?.originId ?? sub?.providerId ?? '';
    if (
      (sub && !isDemoProviderAllowed(sub.providerId)) ||
      (modelProviderId && !isDemoModelAllowed(modelId, modelProviderId))
    ) {
      return {
        state,
        error: `${modelId}: ${DEMO_UNAVAILABLE_LABEL}`,
      };
    }
  }
  const res = selectModelForSubscription(state.aiCore, subscriptionId, modelId);
  if (!res.ok) {
    return failAction(state, res.reason);
  }
  return {
    state: {
      ...state,
      aiCore: res.nextCore,
    },
  };
}

export function toggleSubscriptionAutoRenewAction(
  state: GameState,
  subscriptionId: string
): GameState {
  const prev = state.aiCore.subscriptions?.[subscriptionId];
  if (!prev) return state;
  const nextEnabled = !(prev.autoRenewEnabled ?? true);
  return {
    ...state,
    aiCore: setSubscriptionAutoRenew(state.aiCore, subscriptionId, nextEnabled),
  };
}

export function launchStudioProjectAction(
  state: GameState,
  setup: ProjectSetupConfig,
  realNowMs = Date.now()
): ActionResult {
  if (isDemoEdition()) {
    const launched = getDemoLaunchesCompleted(state);
    if (state.demoState?.demoCompleted || launched >= DEMO_MAX_LAUNCHED_PRODUCTS) {
      return failAction(state, {
        code: 'demo_completed',
        owningSystem: 'demo_edition',
        resourceCategory: 'agent_capacity',
        budgetCategory: 'none',
        entityLabel: DEMO_UNAVAILABLE_LABEL,
        retryable: false,
        suggestedAction: 'open_products',
        severity: 'warning',
      });
    }
    if (!isDemoCategoryAllowed(setup.category)) {
      return failAction(state, {
        code: 'demo_category_locked',
        owningSystem: 'demo_edition',
        resourceCategory: 'model_capability',
        budgetCategory: 'none',
        entityLabel: `${setup.category} (${DEMO_UNAVAILABLE_LABEL})`,
        retryable: false,
        suggestedAction: 'open_development',
        severity: 'error',
      });
    }
    if (
      !isDemoProviderAllowed(setup.providerId) ||
      !isDemoModelAllowed(setup.mainModelId, setup.providerId)
    ) {
      return failAction(state, {
        code: 'demo_provider_locked',
        owningSystem: 'demo_edition',
        resourceCategory: 'provider_account',
        budgetCategory: 'none',
        entityLabel: `${setup.providerId} (${DEMO_UNAVAILABLE_LABEL})`,
        retryable: false,
        suggestedAction: 'switch_ai_account',
        severity: 'error',
      });
    }
    if (getDemoActiveProjectCount(state) >= DEMO_MAX_CONCURRENT_PROJECTS) {
      return failAction(state, {
        code: 'max_concurrent_projects_reached',
        owningSystem: 'demo_edition',
        resourceCategory: 'agent_capacity',
        budgetCategory: 'none',
        entityLabel: 'Demo (1 active project)',
        requiredAmount: 2,
        availableAmount: DEMO_MAX_CONCURRENT_PROJECTS,
        shortfall: 1,
        unit: 'slots',
        retryable: true,
        suggestedAction: 'open_development',
        severity: 'warning',
      });
    }
  }

  const worldBonuses = getWorldGameplayBonuses(state);
  const activeCount = (state.studioProjects ?? []).filter(
    (p) => p.state !== 'completed' && p.state !== 'cancelled' && p.state !== 'failed'
  ).length;
  if (activeCount >= worldBonuses.maxConcurrentProjects) {
    return failAction(state, {
      code: 'max_concurrent_projects_reached',
      owningSystem: 'studio_capacity',
      resourceCategory: 'agent_capacity',
      budgetCategory: 'none',
      entityLabel:
        isVietnameseLocale(state.locale)
          ? worldBonuses.stageSpec.nameVi
          : worldBonuses.stageSpec.nameEn,
      requiredAmount: activeCount + 1,
      availableAmount: worldBonuses.maxConcurrentProjects,
      shortfall: 1,
      unit: 'slots',
      retryable: true,
      suggestedAction: 'open_development',
      severity: 'warning',
    });
  }
  if (isDemoEdition() && !setup.upgradeMeta) {
    const setupComp = evaluateProjectSetupCompetencies(
      {
        scope: setup.scope,
        priority: setup.priority,
        qualityTarget: setup.qualityTarget,
        monetizationModel: setup.monetizationModel,
        autonomyMode: setup.autonomyMode,
      },
      state.academy,
      state.skills
    );
    if (!setupComp.ok && setupComp.missing.length > 0) {
      const firstMiss = setupComp.missing[0];
      return failAction(state, {
        code: 'academy_prerequisite_incomplete',
        owningSystem: 'academy',
        resourceCategory: 'academy_prerequisite',
        budgetCategory: 'none',
        entityId: firstMiss.lessonId,
        entityLabel: isVietnameseLocale(state.locale)
          ? firstMiss.lessonTitleVi
          : firstMiss.lessonTitleEn,
        params: {
          conceptId: firstMiss.conceptId,
          lessonId: firstMiss.lessonId,
        },
        retryable: true,
        suggestedAction: 'open_academy',
        severity: 'error',
      });
    }
  }
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    realNowMs
  );
  const res = createAndStartStudioProject({
    projects: state.studioProjects ?? [],
    aiCore: state.aiCore,
    clock: state.gameClock,
    setup: {
      ...setup,
      skills: setup.skills ?? state.skills,
      academy: setup.academy ?? computeAcademyGameplayModifiers(state.academy, state.skills),
      academyState: setup.academyState ?? state.academy,
    },
    quotaNowMs,
  });

  if (!res.ok) {
    return failAction(
      state,
      res.issues.length > 0 ? res.issues : res.blockers[0] ?? 'unknown_error'
    );
  }

  const msg =
    isVietnameseLocale(state.locale)
      ? `Khởi tạo dự án "${res.project.title}" qua ${getProviderDisplayName(res.project.providerId)} (${getModelDisplayName(res.project.mainModelId, state.aiCore.models)}).`
      : `Launched studio project "${res.project.title}" via ${getProviderDisplayName(res.project.providerId)} (${getModelDisplayName(res.project.mainModelId, state.aiCore.models)}).`;

  const prevDemo = state.demoState ?? createInitialDemoState();
  const nextDemoState =
    isDemoEdition() && !setup.upgradeMeta
      ? {
          ...prevDemo,
          consumedProjectIds: Array.from(new Set([...prevDemo.consumedProjectIds, res.project.id])),
        }
      : state.demoState;

  const syncedState = syncCompanyChatWithSimulation({
    ...state,
    ...(nextDemoState ? { demoState: nextDemoState } : {}),
    studioProjects: res.nextProjects,
    gameClock: res.nextClock,
    nextIdCounter: state.nextIdCounter + 1,
    activityLog: appendLog(state, msg, 'info', realNowMs),
  });

  return {
    state: syncedState,
    toast: {
      id: `toast_sproj_${realNowMs}_${state.nextIdCounter}`,
      title: res.project.title,
      detail: msg,
      tone: 'info',
    },
  };
}

export function submitProjectHumanGateAction(
  state: GameState,
  projectId: string,
  decisionId: string,
  realNowMs = Date.now()
): ActionResult {
  const targetProj = (state.studioProjects ?? []).find((p) => p.id === projectId);
  const modelCapScore = targetProj
    ? state.aiCore.models[targetProj.mainModelId]?.capabilities?.coding ?? 82
    : 82;
  const res = submitHumanGateDecisionOnProject({
    projects: state.studioProjects ?? [],
    clock: state.gameClock,
    projectId,
    decisionId,
    academyState: state.academy,
    skills: state.skills,
    modelCapabilityScore: modelCapScore,
  });

  if (!res.ok) {
    if (res.error === 'academy_prerequisite_incomplete' && res.missingCompetency) {
      return failAction(state, {
        code: 'academy_prerequisite_incomplete',
        owningSystem: 'academy',
        resourceCategory: 'academy_prerequisite',
        budgetCategory: 'none',
        entityId: res.missingCompetency.lessonId,
        entityLabel: isVietnameseLocale(state.locale)
          ? res.missingCompetency.titleVi
          : res.missingCompetency.titleEn,
        params: {
          conceptId: res.missingCompetency.conceptId,
          lessonId: res.missingCompetency.lessonId,
        },
        retryable: true,
        suggestedAction: 'open_academy',
        severity: 'error',
      });
    }
    return failAction(state, res.error ?? 'unknown_error');
  }

  let nextMoney = state.money;
  let nextLedger = state.financialLedger;
  let nextRep = state.reputation;
  let nextRegistry = state.productRegistry ?? [];
  let nextAcademy = state.academy ?? createInitialAcademyState();
  let nextSkills = state.skills;
  let nextSkillLedger = state.skillLedger;
  let logText =
    isVietnameseLocale(state.locale)
      ? `Đã phê duyệt cổng quyết định (${decisionId}) cho dự án.`
      : `Submitted human gate decision (${decisionId}).`;
  let toast: ToastMessage | undefined;

  if (res.completedProject && res.completedProject.state === 'completed') {
    const done = res.completedProject;
    const prevProductBeforeDelivery =
      (done.targetProductId
        ? nextRegistry.find((p) => p.productId === done.targetProductId)
        : undefined) ??
      (done.upgradeMeta?.parentProductId
        ? nextRegistry.find((p) => p.productId === done.upgradeMeta!.parentProductId)
        : undefined);
    const reg = registerDeliveredProductFromProject({
      registry: nextRegistry,
      project: done,
      ledger: state.aiCore.ledger,
      deliveredAtSimMs: res.nextClock.simEpochMs,
      skills: nextSkills,
    });
    if (!reg.ok) {
      return failAction(state, reg.error ?? 'qa_failed_blocking_delivery');
    }
    nextRegistry = reg.nextRegistry;
    const appliedConcepts: string[] = isDemoEdition()
      ? []
      : [
          'prompt_engineering',
          'context_window',
          'debugging_qa',
          ...(done.scope === 'ambitious' ? ['agent_orchestration'] : []),
        ];
    const compSnap = evaluatePlayerCompetencies(nextAcademy, nextSkills);
    const appliedDecisionsSet = new Set(done.appliedDecisions ?? []);
    const upgradeCatsSet = new Set(done.upgradeMeta?.improvementCategories ?? []);
    if (
      compSnap.byId.comp_design_foundations.acquired &&
      (appliedDecisionsSet.has('design_selected') ||
        appliedDecisionsSet.has('revise_design') ||
        upgradeCatsSet.has('ui_ux') ||
        done.priority === 'quality')
    ) {
      appliedConcepts.push('design_foundations');
    }
    if (
      compSnap.byId.comp_ui_hierarchy.acquired &&
      (appliedDecisionsSet.has('polish_hierarchy') ||
        (upgradeCatsSet.has('ui_ux') && done.scope !== 'mvp'))
    ) {
      appliedConcepts.push('ui_hierarchy');
    }
    if (
      compSnap.byId.comp_tech_foundations.acquired &&
      (done.openDefects === 0 ||
        appliedDecisionsSet.has('harden_arch') ||
        upgradeCatsSet.has('performance') ||
        done.priority === 'quality')
    ) {
      appliedConcepts.push('prog_foundations');
    }
    if (
      compSnap.byId.comp_tech_web.acquired &&
      (appliedDecisionsSet.has('refactor_code') ||
        appliedDecisionsSet.has('deep_qa_audit') ||
        upgradeCatsSet.has('refactoring') ||
        upgradeCatsSet.has('security_reliability'))
    ) {
      appliedConcepts.push('web_dom_foundations');
    }
    if (
      compSnap.byId.comp_prod_thinking.acquired &&
      (appliedDecisionsSet.has('add_feature') ||
        upgradeCatsSet.has('new_features') ||
        done.scope !== 'mvp')
    ) {
      appliedConcepts.push('product_thinking');
    }
    if (
      compSnap.byId.comp_prod_research.acquired &&
      (done.productStrategy?.configured ||
        (upgradeCatsSet.has('new_features') && done.scope !== 'mvp') ||
        done.scope === 'ambitious')
    ) {
      appliedConcepts.push('user_research');
    }
    if (
      compSnap.byId.comp_biz_foundations.acquired &&
      (upgradeCatsSet.has('content_business') ||
        (done.monetizationModel && done.monetizationModel !== 'none'))
    ) {
      appliedConcepts.push('business_foundations');
    }
    if (
      compSnap.byId.comp_biz_monetization.acquired &&
      (done.monetizationModel === 'saas' ||
        done.monetizationModel === 'b2b_service' ||
        (upgradeCatsSet.has('content_business') && done.scope === 'ambitious'))
    ) {
      appliedConcepts.push('monetization_models');
    }
    if (compSnap.byId.comp_ai_foundations.acquired) {
      appliedConcepts.push('ai_foundations');
    }
    if (
      compSnap.byId.comp_ai_models.acquired &&
      (appliedDecisionsSet.has('final_polish') ||
        done.autonomyMode === 'autonomous' ||
        done.scope === 'ambitious')
    ) {
      appliedConcepts.push('understanding_models');
    }
    if (appliedConcepts.length > 0) {
      nextAcademy = recordPracticalConceptApplication(
        nextAcademy,
        Array.from(new Set(appliedConcepts)),
        res.nextClock.simEpochMs
      );
    }

    const isUpgrade = Boolean(done.upgradeMeta || done.targetProductId);
    const prevQualityScore = prevProductBeforeDelivery?.qualityScore ?? 0;
    const prevOpenBugs = (prevProductBeforeDelivery?.knownIssues ?? []).filter(
      (d) => !d.resolved
    ).length;
    const nextOpenBugs = (reg.product?.knownIssues ?? []).filter((d) => !d.resolved).length;
    const netBugsResolved = Math.max(0, prevOpenBugs - nextOpenBugs);
    const addedFeaturesCount = Math.max(
      0,
      (reg.product?.featureSummary?.length ?? 0) -
        (prevProductBeforeDelivery?.featureSummary?.length ?? 0)
    );
    const hadMeaningfulUpgradeChange =
      !isUpgrade ||
      done.qualityScore - prevQualityScore > 0 ||
      netBugsResolved > 0 ||
      addedFeaturesCount > 0;

    let deliveryXpNote = '';
    if (hadMeaningfulUpgradeChange) {
      const deliveryGrants = computeStudioProjectDeliveryXp(done);
      const deliveryXp = recordSkillXpRewards({
        skills: nextSkills,
        ledger: nextSkillLedger,
        eventKeyPrefix: `proj_deliver_${done.id}`,
        grants: deliveryGrants,
        bucket: 'project',
        sourceSystem: isUpgrade ? 'product_upgrade' : 'studio_project_delivery',
        sourceActivityId: done.id,
        projectId: done.id,
        ...(reg.product?.productId ? { productId: reg.product.productId } : {}),
        simEpochMs: res.nextClock.simEpochMs,
        labelEn: isUpgrade
          ? `Product Upgrade delivered: ${done.title} (${reg.product?.version ?? ''})`
          : `Product delivered: ${done.title} (${reg.product?.version ?? 'v1.0.0'})`,
        labelVi: isUpgrade
          ? `Hoàn tất Nâng cấp Sản phẩm: ${done.title} (${reg.product?.version ?? ''})`
          : `Bàn giao Sản phẩm mới: ${done.title} (${reg.product?.version ?? 'v1.0.0'})`,
        locale: state.locale,
      });
      nextSkills = deliveryXp.nextSkills;
      nextSkillLedger = deliveryXp.nextLedger;
      deliveryXpNote = formatSkillXpSummary(deliveryXp.grantedBySkill, state.locale);
    }

    const effectiveDeliveryCash = hadMeaningfulUpgradeChange ? done.revenueEarned : 0;
    if (effectiveDeliveryCash > 0.005) {
      const delEv = recordCanonicalFinancialEvent({
        moneyUsd: nextMoney,
        ledger: nextLedger,
        eventKey: `proj_delivery_${done.id}`,
        timestampSimMs: res.nextClock.simEpochMs,
        dayKey: getSimDayKey(res.nextClock.simEpochMs),
        type: 'income',
        category: 'product_revenue',
        amountUsd: effectiveDeliveryCash,
        descriptionEn: `Project delivery milestone: ${done.title}`,
        descriptionVi: `Thưởng bàn giao dự án: ${done.title}`,
        projectId: done.id,
        productId: reg.product?.productId,
        source: 'system_billing',
      });
      nextMoney = delEv.nextMoneyUsd;
      nextLedger = delEv.nextLedger;
    }
    if (hadMeaningfulUpgradeChange) {
      nextRep += done.qualityScore >= 88 ? 4 : 2;
    }
    logText =
      isVietnameseLocale(state.locale)
        ? `Bàn giao "${done.title}" (${reg.product?.version ?? 'v1.0.0'}${effectiveDeliveryCash > 0.005 ? `, +${formatCurrency(effectiveDeliveryCash, state.locale)}` : ''}, Chất lượng ${done.qualityScore}/100)${deliveryXpNote ? ` • ${deliveryXpNote}` : ''}.`
        : `Delivered "${done.title}" (${reg.product?.version ?? 'v1.0.0'}${effectiveDeliveryCash > 0.005 ? `, +${formatCurrency(effectiveDeliveryCash, state.locale)}` : ''}, Quality ${done.qualityScore}/100)${deliveryXpNote ? ` • ${deliveryXpNote}` : ''}.`;
    toast = {
      id: `toast_done_proj_${realNowMs}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Hoàn thành & Bàn giao Dự án!' : 'Project Delivered!',
      detail: logText,
      tone: 'success',
    };
  }

  let nextOpsState = state.productOperations ?? createInitialProductOperationsState();
  let nextOpsClock = res.nextClock;
  let nextOpsAiCore = state.aiCore;
  let nextOpsMoney = nextMoney;

  if (res.completedProject && nextRegistry.length > 0) {
    const deliveredProd = nextRegistry.find(
      (p) =>
        p.sourceProjectId === res.completedProject!.id ||
        p.productId === res.completedProject!.targetProductId
    );
    const activeTeam = deliveredProd
      ? nextOpsState.teams.find((t) => t.productId === deliveredProd.productId && t.status === 'active')
      : undefined;
    if (deliveredProd && activeTeam) {
      const planned = planOperationsWorkflowCycle({
        opsState: nextOpsState,
        teamId: activeTeam.operationsTeamId,
        product: deliveredProd,
        triggerReason: 'new_version_release',
        simEpochMs: res.nextClock.simEpochMs,
      });
      const dispatched = dispatchReadyOperationalTasks({
        opsState: planned.opsState,
        products: nextRegistry,
        aiCore: nextOpsAiCore,
        clock: nextOpsClock,
        moneyUsd: nextOpsMoney,
        simEpochMs: res.nextClock.simEpochMs,
        quotaNowMs: getEffectiveQuotaClockMs(nextOpsAiCore, res.nextClock.simEpochMs, realNowMs),
        locale: state.locale,
        financialLedger: nextLedger,
        dayKey: getSimDayKey(res.nextClock.simEpochMs),
      });
      nextOpsState = dispatched.opsState;
      nextOpsAiCore = dispatched.aiCore;
      nextOpsClock = dispatched.clock;
      nextOpsMoney = dispatched.moneyUsd;
      nextLedger = dispatched.financialLedger;
      nextRegistry = applyProductMarketingSpendDeltas(
        nextRegistry,
        dispatched.productMarketingSpendByProductId
      );
    }
  }

  let nextDemoState = state.demoState;
  if (
    isDemoEdition() &&
    res.completedProject &&
    res.completedProject.state === 'completed' &&
    !res.completedProject.upgradeMeta &&
    !res.completedProject.targetProductId
  ) {
    const deliveredProd = nextRegistry.find(
      (p) => p.sourceProjectId === res.completedProject!.id
    );
    if (deliveredProd) {
      const prevDemo = nextDemoState ?? createInitialDemoState();
      const launchedProductIds = Array.from(
        new Set([...prevDemo.launchedProductIds, deliveredProd.productId])
      );
      const reachedDemoEnd = launchedProductIds.length >= DEMO_MAX_LAUNCHED_PRODUCTS;
      nextDemoState = {
        ...prevDemo,
        slotsConsumed: Math.max(prevDemo.slotsConsumed, launchedProductIds.length),
        launchedProductIds,
        demoCompleted: prevDemo.demoCompleted || reachedDemoEnd,
        completedAtSimMs:
          prevDemo.completedAtSimMs ??
          (reachedDemoEnd ? res.nextClock.simEpochMs : null),
        endingModalDismissed:
          reachedDemoEnd && !prevDemo.demoCompleted
            ? false
            : prevDemo.endingModalDismissed,
      };
    }
  }

  return {
    state: syncCompanyChatWithSimulation({
      ...state,
      ...(nextDemoState ? { demoState: nextDemoState } : {}),
      money: nextOpsMoney,
      financialLedger: nextLedger,
      reputation: nextRep,
      skills: nextSkills,
      skillLedger: nextSkillLedger,
      studioProjects: res.nextProjects,
      productRegistry: nextRegistry,
      aiFactory:
        res.completedProject && nextRegistry.length > 0
          ? promoteProjectStudioToProduct(
              state.aiFactory,
              res.completedProject.id,
              nextRegistry.find(
                (p) =>
                  p.sourceProjectId === res.completedProject!.id ||
                  p.productId === res.completedProject!.targetProductId
              )?.productId ?? res.completedProject.id,
              res.completedProject.category
            )
          : state.aiFactory,
      productOperations: nextOpsState,
      aiCore: nextOpsAiCore,
      academy: nextAcademy,
      gameClock: nextOpsClock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        logText,
        res.completedProject ? 'success' : 'info',
        realNowMs
      ),
    }),
    toast,
  };
}

export function renameAiAccountAction(
  state: GameState,
  accountId: string,
  newDisplayName: string
): GameState {
  return {
    ...state,
    aiCore: renameAiAccount(state.aiCore, accountId, newDisplayName),
  };
}

export function topUpApiAccountCreditsAction(
  state: GameState,
  accountId: string,
  amountUsd: number,
  now = Date.now()
): ActionResult {
  const amt = Math.max(0, Math.round(amountUsd * 100) / 100);
  if (amt <= 0) {
    return {
      state,
      error: isVietnameseLocale(state.locale) ? 'Số tiền nạp không hợp lệ.' : 'Invalid top-up amount.',
    };
  }
  if (state.money < amt) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? `Cần ${formatCurrency(amt, state.locale)} để nạp API Prepaid Credit.`
          : `Need ${formatCurrency(amt, state.locale)} to top up API Prepaid Credits.`,
    };
  }
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  const topped = topUpApiAccountCredits(state.aiCore, accountId, amt, quotaNowMs);
  if (!topped.ok) {
    return failAction(state, topped.reason ?? 'topup_failed');
  }

  // Immediately re-evaluate & recover any paused projects on this account (never silently switching accounts)
  const recovered = reconcileAndRecoverPausedProjects({
    projects: state.studioProjects ?? [],
    aiCore: topped.nextCore,
    clock: state.gameClock,
    quotaNowMs,
    targetAccountId: accountId,
    autoResumeEligible: true,
  });

  const acct = recovered.nextAiCore.accounts[accountId];
  const canonical = getAccountCanonicalStatus(recovered.nextAiCore, accountId, quotaNowMs);
  const newBal = acct?.budget.prepaidCreditBalanceUsd ?? amt;
  const resumedNote =
    recovered.resumedProjectIds.length > 0
      ? isVietnameseLocale(state.locale)
        ? ` Đã tự động tiếp tục ${recovered.resumedProjectIds.length} dự án đang chờ.`
        : ` Automatically resumed ${recovered.resumedProjectIds.length} paused project(s).`
      : canonical.blockingReason === 'monthly_spending_cap_reached'
      ? isVietnameseLocale(state.locale)
        ? ` Lưu ý: Tài khoản vẫn đang chạm Trần chi tiêu tháng (${formatCurrency(canonical.restrictions.spentThisPeriodUsd, state.locale)}/${formatCurrency(canonical.restrictions.monthlySpendingCapUsd ?? 0, state.locale)}) — hãy nâng hoặc bỏ trần chi tiêu để tiếp tục.`
        : ` Note: Monthly Spending Cap is still reached (${formatCurrency(canonical.restrictions.spentThisPeriodUsd, state.locale)}/${formatCurrency(canonical.restrictions.monthlySpendingCapUsd ?? 0, state.locale)}) — raise or remove cap to resume.`
      : '';

  const topupCharge = recordCanonicalFinancialEvent({
    moneyUsd: state.money,
    ledger: state.financialLedger,
    eventKey: `api_topup_${accountId}_${state.nextIdCounter}_${Math.floor(state.gameClock.simEpochMs / 1000)}`,
    timestampSimMs: state.gameClock.simEpochMs,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
    type: 'expense',
    category: 'ai_prepaid_credit',
    amountUsd: amt,
    descriptionEn: `API Prepaid Credit top-up: ${getAccountDisplayName(accountId, state.aiCore.accounts)}`,
    descriptionVi: `Nạp tín dụng API trả trước: ${getAccountDisplayName(accountId, state.aiCore.accounts)}`,
    accountId,
    source: 'manual',
    allowOverdraft: false,
  });

  const netCredited = topped.netCreditsUsd ?? topped.addedUsd;
  const feeUsd = topped.feeUsd ?? 0;
  const feeNote =
    feeUsd > 0
      ? isVietnameseLocale(state.locale)
        ? ` (phí nền tảng ${formatCurrency(feeUsd, state.locale)})`
        : ` (platform fee ${formatCurrency(feeUsd, state.locale)})`
      : '';
  const msg =
    isVietnameseLocale(state.locale)
      ? `Đã nạp +${formatCurrency(netCredited, state.locale)}${feeNote} vào ${getAccountDisplayName(accountId, state.aiCore.accounts)} (Số dư API: ${formatCurrency(newBal, state.locale)}).${resumedNote}`
      : `Added +${formatCurrency(netCredited, state.locale)}${feeNote} API credits to ${getAccountDisplayName(accountId, state.aiCore.accounts)} (Balance: ${formatCurrency(newBal, state.locale)}).${resumedNote}`;
  return {
    state: {
      ...state,
      money: topupCharge.nextMoneyUsd,
      financialLedger: topupCharge.nextLedger,
      aiCore: recovered.nextAiCore,
      studioProjects: recovered.nextProjects,
      gameClock: recovered.nextClock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', now),
    },
    toast: {
      id: `toast_topup_${now}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Nạp tín dụng API thành công' : 'API Credits Added',
      detail: msg,
      tone: canonical.blockingReason === 'monthly_spending_cap_reached' ? 'warning' : 'success',
    },
  };
}

/**
 * Idempotent two-source settlement for a single API operation:
 * 1) Consumes purchased AI credits first (NO wallet debit).
 * 2) Charges only the excess beyond remaining credits to `state.money` when `creditOveragesEnabled === true`.
 * 3) Rejects duplicate `operationId` settlement (prevents double billing on retries/reloads).
 */
export function settleApiOperationWithOverageAction(
  state: GameState,
  accountId: string,
  operationId: string,
  costUsd: number,
  options?: { modelId?: string; nowMs?: number }
): ActionResult & { creditUsedUsd: number; overageUsd: number; duplicate?: boolean } {
  const nowMs = options?.nowMs ?? Date.now();
  const acct = state.aiCore.accounts[accountId];
  if (!acct) {
    return { state, error: 'account_not_found', creditUsedUsd: 0, overageUsd: 0 };
  }
  const opId = operationId.trim();
  if (!opId) {
    return { state, error: 'invalid_operation_id', creditUsedUsd: 0, overageUsd: 0 };
  }
  // Idempotency guard: already settled operation ID must never charge again
  if (state.aiCore.recordedRequestIds.includes(opId)) {
    return { state, creditUsedUsd: 0, overageUsd: 0, duplicate: true };
  }

  const split = splitCreditAndOverage({
    costUsd,
    prepaidCreditBalanceUsd: acct.budget.prepaidCreditBalanceUsd ?? 0,
    creditOveragesEnabled: Boolean(acct.budget.creditOveragesEnabled),
    walletBalanceUsd: state.money,
  });

  if (!split.authorized) {
    return {
      state,
      error: split.reason ?? 'insufficient_prepaid_credits',
      creditUsedUsd: 0,
      overageUsd: 0,
    };
  }

  const clockMs = state.gameClock.simEpochMs;
  const prevTx = acct.billingTransactions ?? [];
  const addedTxs = [];
  if (split.creditUsedUsd > 0) {
    addedTxs.push({
      id: `tx_usage_${opId}`,
      timestampSimMs: clockMs,
      type: 'api_usage_charge' as const,
      accountId,
      providerId: acct.providerId,
      requestId: opId,
      modelId: options?.modelId ?? null,
      amountUsd: split.creditUsedUsd,
      balanceAfterUsd: split.creditBalanceAfterUsd,
      noteEn: `Purchased credit usage ($${split.creditUsedUsd.toFixed(2)})`,
      noteVi: `Tiêu thụ tín dụng đã mua ($${split.creditUsedUsd.toFixed(2)})`,
    });
  }
  if (split.overageUsd > 0) {
    addedTxs.push({
      id: `tx_overage_${opId}`,
      timestampSimMs: clockMs,
      type: 'api_credit_overage' as const,
      accountId,
      providerId: acct.providerId,
      requestId: opId,
      modelId: options?.modelId ?? null,
      amountUsd: split.overageUsd,
      balanceAfterUsd: split.creditBalanceAfterUsd,
      noteEn: `AI credit overage billed to wallet ($${split.overageUsd.toFixed(2)})`,
      noteVi: `Phí vượt mức tín dụng AI trừ ví ($${split.overageUsd.toFixed(2)})`,
    });
  }

  let nextMoney = state.money;
  let nextLedger = state.financialLedger;
  if (split.overageUsd > 0) {
    const overageEv = recordCanonicalFinancialEvent({
      moneyUsd: state.money,
      ledger: state.financialLedger,
      eventKey: `ai_credit_overage_op_${accountId}_${opId}`,
      timestampSimMs: clockMs,
      dayKey: getSimDayKey(clockMs),
      type: 'expense',
      category: 'ai_api_usage',
      amountUsd: split.overageUsd,
      descriptionEn: `AI credit overage charge: ${acct.displayName} (${opId})`,
      descriptionVi: `Phí vượt mức tín dụng AI: ${acct.displayName} (${opId})`,
      accountId,
      source: 'system_billing',
      allowOverdraft: false,
    });
    nextMoney = overageEv.nextMoneyUsd;
    nextLedger = overageEv.nextLedger;
  }

  const nextCore: AiCoreState = {
    ...state.aiCore,
    recordedRequestIds: [...state.aiCore.recordedRequestIds, opId].slice(-600),
    accounts: {
      ...state.aiCore.accounts,
      [accountId]: {
        ...acct,
        billingTransactions: [...addedTxs, ...prevTx].slice(0, 120),
        budget: {
          ...acct.budget,
          prepaidCreditBalanceUsd: split.creditBalanceAfterUsd,
          spentThisPeriodUsd:
            Math.round((acct.budget.spentThisPeriodUsd + split.creditUsedUsd + split.overageUsd) * 1_000_000) /
            1_000_000,
          totalApiSpendUsd:
            Math.round(((acct.budget.totalApiSpendUsd ?? 0) + split.creditUsedUsd + split.overageUsd) * 1_000_000) /
            1_000_000,
          totalOverageSpendUsd:
            Math.round(((acct.budget.totalOverageSpendUsd ?? 0) + split.overageUsd) * 1_000_000) /
            1_000_000,
        },
      },
    },
  };

  return {
    state: {
      ...state,
      money: nextMoney,
      financialLedger: nextLedger,
      aiCore: nextCore,
      lastSavedAt: nowMs,
    },
    creditUsedUsd: split.creditUsedUsd,
    overageUsd: split.overageUsd,
  };
}

export function updateApiBillingSettingsAction(
  state: GameState,
  accountId: string,
  settings: {
    monthlyBudgetUsd?: number | null;
    creditOveragesEnabled?: boolean;
    autoRechargeEnabled?: boolean;
    autoRechargeThresholdUsd?: number;
    autoRechargeAmountUsd?: number;
  },
  now = Date.now()
): GameState {
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  const updatedCore = updateApiAccountBillingSettings(
    state.aiCore,
    accountId,
    settings,
    quotaNowMs
  );
  const recovered = reconcileAndRecoverPausedProjects({
    projects: state.studioProjects ?? [],
    aiCore: updatedCore,
    clock: state.gameClock,
    quotaNowMs,
    targetAccountId: accountId,
    autoResumeEligible: true,
  });
  return {
    ...state,
    aiCore: recovered.nextAiCore,
    studioProjects: recovered.nextProjects,
    gameClock: recovered.nextClock,
  };
}

/**
 * Explicit user-triggered account status verification & reconciliation.
 * Refreshes 5h/weekly quota pools, releases orphaned reservations, verifies prepaid
 * credits & monthly spending cap, and resumes eligible paused projects on this account
 * without ever silently switching Provider, Account, or Model.
 */
export function refreshAiAccountStatusAction(
  state: GameState,
  accountId: string,
  now = Date.now()
): ActionResult {
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  const rec = refreshAndReconcileAccountState(state.aiCore, accountId, quotaNowMs);
  const recovered = reconcileAndRecoverPausedProjects({
    projects: state.studioProjects ?? [],
    aiCore: rec.core,
    clock: state.gameClock,
    quotaNowMs,
    targetAccountId: accountId,
    autoResumeEligible: true,
  });
  const canonical = getAccountCanonicalStatus(recovered.nextAiCore, accountId, quotaNowMs);
  const isVi = isVietnameseLocale(state.locale);

  const summary =
    recovered.resumedProjectIds.length > 0
      ? isVi
        ? `${canonical.displayName}: Đã xác minh & tiếp tục ${recovered.resumedProjectIds.length} dự án bị tạm dừng.`
        : `${canonical.displayName}: Verified & resumed ${recovered.resumedProjectIds.length} paused project(s).`
      : canonical.eligible
      ? isVi
        ? `${canonical.displayName}: Đã đồng bộ trạng thái — ${canonical.summaryVi}`
        : `${canonical.displayName}: Account verified — ${canonical.summaryEn}`
      : isVi
      ? `${canonical.displayName}: ${canonical.summaryVi}`
      : `${canonical.displayName}: ${canonical.summaryEn}`;

  return {
    state: {
      ...state,
      aiCore: recovered.nextAiCore,
      studioProjects: recovered.nextProjects,
      gameClock: recovered.nextClock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        summary,
        canonical.eligible ? 'success' : 'warning',
        now
      ),
    },
    toast: {
      id: `toast_refresh_acct_${now}_${state.nextIdCounter}`,
      title: isVi
        ? `Trạng thái TK: ${canonical.statusBadgeVi}`
        : `Account Status: ${canonical.statusBadgeEn}`,
      detail: summary,
      tone: canonical.eligible ? 'success' : 'warning',
    },
  };
}

export function renewOrUpgradeSubscriptionAction(
  state: GameState,
  subscriptionId: string,
  newPlanId: string,
  now = Date.now()
): ActionResult {
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    now
  );
  const res = renewOrUpgradeSubscription(
    state.aiCore,
    subscriptionId,
    newPlanId,
    quotaNowMs
  );
  if (!res.ok) {
    return failAction(state, res.reason);
  }
  if (state.money < res.cost) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? `Cần ${formatCurrency(res.cost, state.locale)} để gia hạn/nâng cấp gói.`
          : `Need ${formatCurrency(res.cost, state.locale)} to renew or change plan.`,
    };
  }
  const subAccountId = res.nextCore.subscriptions?.[subscriptionId]?.accountId;
  const recovered = reconcileAndRecoverPausedProjects({
    projects: state.studioProjects ?? [],
    aiCore: res.nextCore,
    clock: state.gameClock,
    quotaNowMs,
    targetAccountId: subAccountId,
    autoResumeEligible: true,
  });
  const msg =
    isVietnameseLocale(state.locale)
      ? `Đã cập nhật gói ${getPlanDisplayName(newPlanId)} (-${formatCurrency(res.cost, state.locale)}).`
      : `Updated subscription plan to ${getPlanDisplayName(newPlanId)} (-${formatCurrency(res.cost, state.locale)}).`;
  return {
    state: {
      ...state,
      money: Math.round((state.money - res.cost) * 100) / 100,
      aiCore: recovered.nextAiCore,
      studioProjects: recovered.nextProjects,
      gameClock: recovered.nextClock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', now),
    },
    toast: {
      id: `toast_renew_${now}_${state.nextIdCounter}`,
      title: msg,
      detail: msg,
      tone: 'success',
    },
  };
}

export function switchProjectAccountAction(
  state: GameState,
  projectId: string,
  targetAccountId: string,
  newModelId?: string,
  realNowMs = Date.now()
): ActionResult {
  if (isDemoEdition()) {
    const targetAcctCheck = state.aiCore.accounts[targetAccountId];
    if (
      targetAcctCheck &&
      (!isDemoProviderAllowed(targetAcctCheck.providerId) ||
        (newModelId && !isDemoModelAllowed(newModelId, targetAcctCheck.providerId)))
    ) {
      return {
        state,
        error: `${targetAcctCheck.providerId}: ${DEMO_UNAVAILABLE_LABEL}`,
      };
    }
  }
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    realNowMs
  );
  const interrupted = interruptActiveStreamsForProject({
    projects: state.studioProjects ?? [],
    aiCore: state.aiCore,
    clock: state.gameClock,
    projectId,
    quotaNowMs,
  });
  const res = switchProjectAccount({
    projects: interrupted.nextProjects,
    aiCore: interrupted.nextAiCore,
    clock: state.gameClock,
    projectId,
    targetAccountId,
    newModelId,
    quotaNowMs,
    walletBalanceUsd: state.money,
  });

  if (!res.ok) {
    return failAction(
      {
        ...state,
        aiCore: interrupted.nextAiCore,
      },
      res.error ?? 'unknown_error',
      {
        needsModelSelection: res.error === 'model_incompatible_select_model',
        compatibleModels: res.compatibleModels,
      }
    );
  }

  const copy = getProviderRecoveryCopy(state.locale);
  const switchedProj = res.nextProjects.find((p) => p.id === projectId);
  const acctLabel = getAccountDisplayName(targetAccountId, state.aiCore.accounts);
  const msg = copy.toastReassignedDetail
    .replace('{title}', switchedProj?.title ?? '')
    .replace('{account}', acctLabel);

  return {
    state: {
      ...state,
      aiCore: interrupted.nextAiCore,
      studioProjects: res.nextProjects,
      gameClock: res.nextClock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', realNowMs),
    },
    toast: {
      id: `toast_switch_${projectId}_${targetAccountId}`,
      title: copy.toastReassignedTitle,
      detail: msg,
      tone: 'success',
    },
  };
}

export function cancelStudioProjectAction(
  state: GameState,
  projectId: string,
  realNowMs = Date.now()
): ActionResult {
  const copy = getProviderRecoveryCopy(state.locale);
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    realNowMs
  );
  const interrupted = interruptActiveStreamsForProject({
    projects: state.studioProjects ?? [],
    aiCore: state.aiCore,
    clock: state.gameClock,
    projectId,
    quotaNowMs,
  });
  const res = cancelStudioProject(
    interrupted.nextProjects,
    state.gameClock,
    projectId,
    copy.toastCancelledDetail.replace(
      '{title}',
      state.studioProjects.find((p) => p.id === projectId)?.title ?? ''
    )
  );
  if (!res.ok) {
    return { state, error: 'project_not_cancellable' };
  }
  const msg = copy.toastCancelledDetail.replace(
    '{title}',
    res.cancelledProject?.title ?? ''
  );
  return {
    state: {
      ...state,
      aiCore: interrupted.nextAiCore,
      studioProjects: res.nextProjects,
      gameClock: res.nextClock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'info', realNowMs),
    },
    toast: {
      id: `toast_cancel_${projectId}`,
      title: copy.toastCancelledTitle,
      detail: msg,
      tone: 'info',
    },
  };
}

export function waitProjectForQuotaResetAction(
  state: GameState,
  projectId: string,
  realNowMs = Date.now()
): ActionResult {
  const res = setProjectWaitForQuotaReset({
    projects: state.studioProjects ?? [],
    projectId,
  });
  if (!res.ok) {
    return failAction(state, res.error ?? 'unknown_error');
  }
  const msg =
    isVietnameseLocale(state.locale)
      ? 'Dự án giữ nguyên tài khoản hiện tại và sẽ tự động tiếp tục khi hạn mức reset.'
      : 'Project will wait on its assigned account and resume automatically at quota reset.';
  return {
    state: {
      ...state,
      studioProjects: res.nextProjects,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'info', realNowMs),
    },
    toast: {
      id: `toast_wait_reset_${realNowMs}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Đang chờ Reset Quota' : 'Waiting for Quota Reset',
      detail: msg,
      tone: 'info',
    },
  };
}

function applyRouterStateAndRecoverProjects(
  state: GameState,
  nextAiCore: AiCoreState,
  now = Date.now()
): { state: GameState; routerSwitchEvents: RouterSwitchEvent[] } {
  const routerAutomatic = isRouterAutomatic(nextAiCore);
  let nextProjects = (state.studioProjects ?? []).map((p) => {
    if (
      p.state === 'completed' ||
      p.state === 'cancelled' ||
      p.state === 'failed'
    ) {
      return p;
    }
    if (routerAutomatic && !p.manualAccountOverride && !p.useRouterPolicy) {
      return { ...p, useRouterPolicy: true };
    }
    return p;
  });

  const nextOps = state.productOperations
    ? {
        ...state.productOperations,
        teams: state.productOperations.teams.map((t) =>
          routerAutomatic && !t.manualAccountOverride && !t.useRouterPolicy
            ? { ...t, useRouterPolicy: true }
            : t
        ),
      }
    : state.productOperations;

  let coreNow = nextAiCore;
  let clockNow = state.gameClock;
  const routerSwitchEvents: RouterSwitchEvent[] = [];

  if (routerAutomatic && nextProjects.some((p) => p.state === 'waiting_for_resources')) {
    const quotaNowMs = getEffectiveQuotaClockMs(coreNow, clockNow.simEpochMs, now);
    const recovered = reconcileAndRecoverPausedProjects({
      projects: nextProjects,
      aiCore: coreNow,
      clock: clockNow,
      quotaNowMs,
      autoResumeEligible: true,
    });
    nextProjects = recovered.nextProjects;
    coreNow = recovered.nextAiCore;
    clockNow = recovered.nextClock;
    routerSwitchEvents.push(...recovered.routerSwitchEvents);

    const resumed = resumeWaitingProjectsOnQuotaReset({
      projects: nextProjects,
      aiCore: coreNow,
      clock: clockNow,
      quotaNowMs,
    });
    nextProjects = resumed.nextProjects;
    coreNow = resumed.nextAiCore;
    clockNow = resumed.nextClock;
    routerSwitchEvents.push(...resumed.routerSwitchEvents);
  }

  let outState: GameState = {
    ...state,
    aiCore: coreNow,
    studioProjects: nextProjects,
    productOperations: nextOps,
    gameClock: clockNow,
  };

  for (const sw of routerSwitchEvents) {
    const msg = isVietnameseLocale(outState.locale) ? sw.messageVi : sw.messageEn;
    outState = {
      ...outState,
      nextIdCounter: outState.nextIdCounter + 1,
      activityLog: appendLog(outState, msg, 'info', now),
    };
  }

  return { state: outState, routerSwitchEvents };
}

export function setProjectManualAccountOverrideAction(
  state: GameState,
  projectId: string,
  manualOverride: boolean,
  now = Date.now()
): ActionResult {
  const target = (state.studioProjects ?? []).find((p) => p.id === projectId);
  if (!target) {
    return { state };
  }
  const updatedProjects = (state.studioProjects ?? []).map((p) =>
    p.id === projectId
      ? {
          ...p,
          manualAccountOverride: manualOverride,
          useRouterPolicy: manualOverride ? false : isRouterAutomatic(state.aiCore),
        }
      : p
  );
  const baseState: GameState = {
    ...state,
    studioProjects: updatedProjects,
  };
  const recovered = !manualOverride
    ? applyRouterStateAndRecoverProjects(baseState, baseState.aiCore, now).state
    : baseState;
  const msg = manualOverride
    ? isVietnameseLocale(state.locale)
      ? `Đã khóa thủ công tài khoản cho "${target.title}" (tắt tự động chuyển Router cho dự án này).`
      : `Enabled manual account lock for "${target.title}" (Router failover disabled for this project).`
    : isVietnameseLocale(state.locale)
    ? `Đã bật lại tự động chuyển tài khoản AI Router cho "${target.title}".`
    : `Enabled automatic AI Router failover for "${target.title}".`;
  return {
    state: {
      ...recovered,
      nextIdCounter: recovered.nextIdCounter + 1,
      activityLog: appendLog(recovered, msg, 'info', now),
    },
    toast: {
      id: `toast_proj_router_override_${now}_${recovered.nextIdCounter}`,
      title: manualOverride
        ? isVietnameseLocale(state.locale)
          ? 'Khóa Tài khoản Thủ công'
          : 'Manual Account Lock'
        : isVietnameseLocale(state.locale)
        ? 'AI Router Tự động'
        : 'AI Router Automatic',
      detail: msg,
      tone: 'info',
    },
  };
}

export function unlockAiRouterAction(
  state: GameState,
  now = Date.now()
): ActionResult {
  if (isDemoEdition()) {
    return {
      state,
      error: `AI Router: ${DEMO_UNAVAILABLE_LABEL}`,
    };
  }
  if (state.aiCore.router?.unlocked) {
    return { state };
  }
  if (state.money < ROUTER_UNLOCK_COST) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? `Cần ${formatCurrency(ROUTER_UNLOCK_COST, state.locale)} để mở khóa AI Router tự động.`
          : `Need ${formatCurrency(ROUTER_UNLOCK_COST, state.locale)} to unlock AI Router automation.`,
    };
  }
  const routerCharge = recordCanonicalFinancialEvent({
    moneyUsd: state.money,
    ledger: state.financialLedger,
    eventKey: 'unlock_ai_router',
    timestampSimMs: state.gameClock.simEpochMs,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
    type: 'expense',
    category: 'upgrade_purchase',
    amountUsd: ROUTER_UNLOCK_COST,
    descriptionEn: 'Unlocked Automatic AI Router',
    descriptionVi: 'Mở khóa Bộ định tuyến AI Router tự động',
    source: 'manual',
    allowOverdraft: false,
  });
  const msg =
    isVietnameseLocale(state.locale)
      ? `Đã mở khóa Bộ định tuyến AI Router (-${formatCurrency(ROUTER_UNLOCK_COST, state.locale)}).`
      : `Unlocked Automatic AI Router (-${formatCurrency(ROUTER_UNLOCK_COST, state.locale)}).`;
  const unlockedCore = unlockRouter(state.aiCore);
  const baseState: GameState = {
    ...state,
    money: routerCharge.nextMoneyUsd,
    financialLedger: routerCharge.nextLedger,
    aiCore: unlockedCore,
    nextIdCounter: state.nextIdCounter + 1,
    activityLog: appendLog(state, msg, 'success', now),
  };
  const applied = applyRouterStateAndRecoverProjects(baseState, unlockedCore, now);
  return {
    state: applied.state,
    toast: {
      id: `toast_unlock_router_${now}_${state.nextIdCounter}`,
      title: 'AI Router Unlocked',
      detail:
        applied.routerSwitchEvents.length > 0
          ? isVietnameseLocale(state.locale)
            ? `${msg} Tự động chuyển ${applied.routerSwitchEvents.length} dự án sang tài khoản khả dụng.`
            : `${msg} Automatically switched ${applied.routerSwitchEvents.length} paused project(s) to available accounts.`
          : msg,
      tone: 'success',
    },
  };
}

export function setAiRouterEnabledAction(
  state: GameState,
  enabled: boolean,
  now = Date.now()
): GameState {
  if (isDemoEdition()) return state;
  const nextAiCore = setRouterEnabled(state.aiCore, enabled);
  return applyRouterStateAndRecoverProjects(state, nextAiCore, now).state;
}

export function setAiRouterFallbackOrderAction(
  state: GameState,
  fallbackOrder: string[],
  now = Date.now()
): GameState {
  if (isDemoEdition()) return state;
  const nextAiCore = setRouterFallbackOrder(state.aiCore, fallbackOrder);
  return applyRouterStateAndRecoverProjects(state, nextAiCore, now).state;
}

export function setAiRouterPreferSameProviderAction(
  state: GameState,
  prefer: boolean,
  now = Date.now()
): GameState {
  if (isDemoEdition()) return state;
  const nextAiCore = setRouterPreferSameProvider(state.aiCore, prefer);
  return applyRouterStateAndRecoverProjects(state, nextAiCore, now).state;
}

export interface ProductUpgradeLaunchOptions {
  improvementCategories: UpgradeImprovementCategory[];
  improvementDescription: string;
  scope?: 'mvp' | 'standard' | 'ambitious';
  priority?: 'speed' | 'balanced' | 'quality';
  qualityTarget?: number;
  deadlineDays?: number;
  /** Optional explicit Development Project Budget cap (0 = no artificial cap; governed by Provider account). */
  budgetUsd?: number;
  /** Optional explicit mandatory development funding requirement (separate from token workload estimates). */
  requiredDevelopmentBudgetUsd?: number;
  /** Optional explicit Academy lesson/course prerequisites for specialized upgrades. */
  requiredLessonIds?: string[];
  accountId?: string;
  subscriptionInstanceId?: string;
  mainModelId?: string;
  autonomyMode?: 'manual' | 'balanced' | 'autonomous';
  newFeaturesToAdd?: string[];
}

export type UpgradeChecklistStatus = 'ready' | 'not_required' | 'blocked' | 'warning';

export interface UpgradeEligibilityCheckItem {
  id:
    | 'product_available'
    | 'academy_prerequisites'
    | 'meaningful_change'
    | 'development_capacity'
    | 'provider_account'
    | 'api_credit'
    | 'model_quota'
    | 'project_funding';
  status: UpgradeChecklistStatus;
  labelEn: string;
  labelVi: string;
  detailEn: string;
  detailVi: string;
  issue?: StructuredValidationIssue;
}

export interface ProductUpgradeEligibilityResult {
  eligible: boolean;
  checks: UpgradeEligibilityCheckItem[];
  issues: StructuredValidationIssue[];
  setup: ProjectSetupConfig | null;
  preflight: ProjectPreflightResult | null;
  estimate: {
    targetVersion: string;
    workflowStages: string[];
    estimatedTokensMin: number;
    estimatedTokensMax: number;
    estimatedCostUsd: number;
    estimatedSimHours: number;
    isPaygAccount: boolean;
    availablePrepaidCreditUsd: number | null;
  } | null;
}

/**
 * Authoritative pre-launch Product Upgrade eligibility validator.
 * Strictly separates Product Development Project Budget, API Prepaid Credit, Model Token Quota,
 * Academy prerequisites, Development capacity, and Product state — and NEVER blocks upgrades due to
 * Marketing Budget or Operating Budget.
 */
export function evaluateProductUpgradeEligibility(
  state: GameState,
  productId: string,
  setupOverrides: Partial<ProjectSetupConfig> & Partial<ProductUpgradeLaunchOptions> = {},
  realNowMs = Date.now()
): ProductUpgradeEligibilityResult {
  const issues: StructuredValidationIssue[] = [];
  const checks: UpgradeEligibilityCheckItem[] = [];

  const product = (state.productRegistry ?? []).find((p) => p.productId === productId);
  if (!product) {
    const issue: StructuredValidationIssue = {
      code: 'product_not_found',
      owningSystem: 'product_registry',
      resourceCategory: 'product_state',
      budgetCategory: 'none',
      entityId: productId,
      retryable: false,
      suggestedAction: 'open_products',
      severity: 'error',
    };
    return {
      eligible: false,
      issues: [issue],
      checks: [
        {
          id: 'product_available',
          status: 'blocked',
          labelEn: 'Product available for upgrade',
          labelVi: 'Sản phẩm sẵn sàng nâng cấp',
          detailEn: 'Product was not found in the Product Registry.',
          detailVi: 'Không tìm thấy sản phẩm trong danh bạ Sản phẩm.',
          issue,
        },
      ],
      setup: null,
      preflight: null,
      estimate: null,
    };
  }

  // 1. Product availability & duplicate active upgrade guard
  const activeUpgradeForProduct = (state.studioProjects ?? []).find(
    (p) =>
      (p.targetProductId === productId || p.upgradeMeta?.parentProductId === productId) &&
      p.state !== 'completed' &&
      p.state !== 'cancelled' &&
      p.state !== 'failed'
  );
  if (product.currentStatus === 'archived') {
    const issue: StructuredValidationIssue = {
      code: 'product_archived_cannot_upgrade',
      owningSystem: 'product_registry',
      resourceCategory: 'product_state',
      budgetCategory: 'none',
      entityId: product.productId,
      entityLabel: product.title,
      retryable: false,
      suggestedAction: 'open_products',
      severity: 'error',
    };
    issues.push(issue);
    checks.push({
      id: 'product_available',
      status: 'blocked',
      labelEn: 'Product available for upgrade',
      labelVi: 'Sản phẩm sẵn sàng nâng cấp',
      detailEn: `"${product.title}" is archived and cannot be upgraded.`,
      detailVi: `"${product.title}" đã được lưu trữ nên không thể nâng cấp.`,
      issue,
    });
  } else if (activeUpgradeForProduct) {
    const issue: StructuredValidationIssue = {
      code: 'upgrade_already_in_progress',
      owningSystem: 'project_orchestrator',
      resourceCategory: 'product_state',
      budgetCategory: 'none',
      entityId: product.productId,
      entityLabel: product.title,
      retryable: true,
      suggestedAction: 'open_development',
      severity: 'warning',
    };
    issues.push(issue);
    checks.push({
      id: 'product_available',
      status: 'blocked',
      labelEn: 'Product available for upgrade',
      labelVi: 'Sản phẩm sẵn sàng nâng cấp',
      detailEn: `An upgrade project is already in progress for "${product.title}".`,
      detailVi: `Đã có một dự án nâng cấp đang chạy cho "${product.title}".`,
      issue,
    });
  } else {
    checks.push({
      id: 'product_available',
      status: 'ready',
      labelEn: 'Product available for upgrade',
      labelVi: 'Sản phẩm sẵn sàng nâng cấp',
      detailEn: `${product.title} (${product.version}) is eligible for a new version.`,
      detailVi: `${product.title} (${product.version}) sẵn sàng nâng cấp phiên bản mới.`,
    });
  }

  const improvementCategories: UpgradeImprovementCategory[] =
    setupOverrides.improvementCategories && setupOverrides.improvementCategories.length > 0
      ? setupOverrides.improvementCategories
      : product.knownIssues.length > 0
      ? ['bug_fixes']
      : ['new_features', 'ui_ux'];
  const scope = setupOverrides.scope ?? 'mvp';
  const isBasicBugFixOnly =
    improvementCategories.length === 1 &&
    improvementCategories[0] === 'bug_fixes' &&
    scope === 'mvp';
  const effectiveQualityTarget =
    setupOverrides.qualityTarget ??
    (isBasicBugFixOnly
      ? Math.min(82, Math.max(75, product.qualityScore + 4))
      : Math.min(98, Math.max(82, product.qualityScore + 5)));

  // 2. Academy & Competency prerequisites
  const demoUpgradeComp = isDemoEdition()
    ? evaluateUpgradeCompetencies(
        {
          categories: improvementCategories,
          scope,
          qualityTarget: effectiveQualityTarget,
        },
        state.academy,
        state.skills
      )
    : null;
  const requiredLessons = Array.from(
    new Set([
      ...(setupOverrides.requiredLessonIds ?? []),
      ...(demoUpgradeComp ? demoUpgradeComp.requiredLessonIds : []),
    ])
  );
  if (requiredLessons.length === 0) {
    checks.push({
      id: 'academy_prerequisites',
      status: isDemoEdition() ? 'ready' : 'not_required',
      labelEn: 'Skills / Academy competencies',
      labelVi: 'Năng lực / Học viện AI',
      detailEn: isDemoEdition()
        ? 'Basic Bug-Fix Patch unlocked — complete Design, Technical, or Product lessons to unlock UI/UX, Feature, Performance & Major v2.0 upgrades.'
        : 'No mandatory Academy lessons required for this upgrade.',
      detailVi: isDemoEdition()
        ? 'Đã mở khóa Bản vá lỗi cơ bản — hoàn thành bài học Thiết kế, Kỹ thuật hoặc Sản phẩm để mở nâng cấp UI/UX, Tính năng, Hiệu năng & v2.0.'
        : 'Bản nâng cấp này không bắt buộc hoàn thành bài học Học viện.',
    });
  } else {
    const missingLessonIds = requiredLessons.filter((lessonId) => {
      const doneInAcademy = Boolean(state.academy?.lessonProgress?.[lessonId]?.completedAtSimMs);
      const doneInLegacy = (state.completedCourseIds ?? []).includes(lessonId);
      return !doneInAcademy && !doneInLegacy;
    });
    if (missingLessonIds.length > 0) {
      const firstId = missingLessonIds[0];
      const academyLesson = ACADEMY_LESSONS.find((l) => l.id === firstId);
      const legacyCourse = COURSES_BY_ID[firstId];
      const lessonLabel =
        isVietnameseLocale(state.locale)
          ? academyLesson?.titleVi ?? legacyCourse?.title ?? firstId
          : academyLesson?.titleEn ?? legacyCourse?.title ?? firstId;
      const issue: StructuredValidationIssue = {
        code: 'academy_prerequisite_incomplete',
        owningSystem: 'academy',
        resourceCategory: 'academy_prerequisite',
        budgetCategory: 'none',
        entityId: firstId,
        entityLabel: lessonLabel,
        params: {
          conceptId: academyLesson?.conceptId ?? '',
          lessonId: firstId,
          missingCount: missingLessonIds.length,
        },
        retryable: true,
        suggestedAction: 'open_academy',
        severity: 'error',
      };
      issues.push(issue);
      checks.push({
        id: 'academy_prerequisites',
        status: 'blocked',
        labelEn: 'Skills / Academy competencies',
        labelVi: 'Năng lực / Học viện AI',
        detailEn:
          missingLessonIds.length > 1
            ? `Missing ${missingLessonIds.length} required lessons (start with: ${lessonLabel}).`
            : `Required lesson not completed: ${lessonLabel}.`,
        detailVi:
          missingLessonIds.length > 1
            ? `Thiếu ${missingLessonIds.length} bài học bắt buộc (bắt đầu với: ${lessonLabel}).`
            : `Chưa hoàn thành bài học bắt buộc: ${lessonLabel}.`,
        issue,
      });
    } else {
      checks.push({
        id: 'academy_prerequisites',
        status: 'ready',
        labelEn: 'Skills / Academy competencies',
        labelVi: 'Năng lực / Học viện AI',
        detailEn: `All ${requiredLessons.length} required Academy competencies verified.`,
        detailVi: `Đã xác nhận đầy đủ ${requiredLessons.length} năng lực Học viện bắt buộc.`,
      });
    }
  }

  // 2b. Meaningful change guard (blocks empty repeat upgrade farming)
  const redundantCheck = evaluateRedundantUpgradeGuard({
    product,
    improvementCategories,
    scope,
    newFeaturesToAdd: setupOverrides.newFeaturesToAdd,
    academy: state.academy,
    skills: state.skills,
  });
  if (redundantCheck.redundant) {
    const redundantIssue: StructuredValidationIssue = {
      code: 'redundant_upgrade_no_change',
      owningSystem: 'products.upgrade',
      resourceCategory: 'product_state',
      budgetCategory: 'none',
      entityId: product.productId,
      entityLabel: product.title,
      retryable: true,
      suggestedAction: 'review_upgrade_scope',
      severity: 'error',
    };
    issues.push(redundantIssue);
    checks.push({
      id: 'meaningful_change',
      status: 'blocked',
      labelEn: 'Meaningful product improvement',
      labelVi: 'Cải tiến sản phẩm thực tế',
      detailEn:
        redundantCheck.reasonEn ??
        'Select a new improvement area, add a feature, or learn a new Academy skill before updating again.',
      detailVi:
        redundantCheck.reasonVi ??
        'Chọn hạng mục cải tiến khác, thêm tính năng mới hoặc học bài học mới trước khi cập nhật lại.',
      issue: redundantIssue,
    });
  }

  const prevProject = (state.studioProjects ?? []).find(
    (p) => p.id === product.sourceProjectId
  );
  const activeSubs = getActiveSubscriptions(state.aiCore);
  const targetSub =
    activeSubs.find((s) => s.id === setupOverrides.subscriptionInstanceId) ??
    activeSubs.find((s) => s.accountId === setupOverrides.accountId) ??
    activeSubs.find((s) => s.id === prevProject?.subscriptionInstanceId) ??
    activeSubs[0];

  const improvementDescription =
    setupOverrides.improvementDescription?.trim() ||
    setupOverrides.mainProblem ||
    (product.knownIssues.length > 0
      ? `Resolve known issues (${product.knownIssues.map((d) => d.title).join(', ')})`
      : 'Deliver next minor improvement and polish');

  const mergedFeatures = Array.from(
    new Set([
      ...(setupOverrides.coreFeatures ?? product.featureSummary),
      ...(setupOverrides.newFeaturesToAdd ?? []),
    ])
  );

  const teamRoles =
    setupOverrides.teamRoles ??
    prevProject?.teamRoles ?? ['planner', 'designer', 'coder', 'qa'];
  const academyMods =
    setupOverrides.academy ?? computeAcademyGameplayModifiers(state.academy, state.skills);
  const preview = computeUpgradeEstimatePreview({
    currentVersion: product.version,
    category: setupOverrides.category ?? product.category,
    categories: improvementCategories,
    scope,
    teamRolesCount: teamRoles.length,
    skills: state.skills,
    academy: academyMods,
  });

  // 3. Development capacity (Studio concurrent project slots + assigned agents)
  const worldBonuses = getWorldGameplayBonuses(state);
  const activeProjectsCount = (state.studioProjects ?? []).filter(
    (p) => p.state !== 'completed' && p.state !== 'cancelled' && p.state !== 'failed'
  ).length;
  let devCapIssue: StructuredValidationIssue | undefined;
  if (activeProjectsCount >= worldBonuses.maxConcurrentProjects) {
    devCapIssue = {
      code: 'max_concurrent_projects_reached',
      owningSystem: 'studio_capacity',
      resourceCategory: 'agent_capacity',
      budgetCategory: 'none',
      entityLabel:
        isVietnameseLocale(state.locale)
          ? worldBonuses.stageSpec.nameVi
          : worldBonuses.stageSpec.nameEn,
      requiredAmount: activeProjectsCount + 1,
      availableAmount: worldBonuses.maxConcurrentProjects,
      shortfall: 1,
      unit: 'slots',
      retryable: true,
      suggestedAction: 'open_development',
      severity: 'warning',
    };
    issues.push(devCapIssue);
  }

  if (!targetSub) {
    const noSubIssue: StructuredValidationIssue = {
      code: 'no_active_ai_subscription',
      owningSystem: 'ai_provider_billing',
      resourceCategory: 'provider_account',
      budgetCategory: 'none',
      retryable: true,
      suggestedAction: 'open_ai_billing',
      severity: 'error',
    };
    issues.push(noSubIssue);
    checks.push(
      {
        id: 'development_capacity',
        status: devCapIssue ? 'blocked' : 'ready',
        labelEn: 'Development capacity',
        labelVi: 'Sức chứa phát triển',
        detailEn: devCapIssue
          ? `Concurrent project slots full (${activeProjectsCount}/${worldBonuses.maxConcurrentProjects}).`
          : `${activeProjectsCount}/${worldBonuses.maxConcurrentProjects} project slots in use.`,
        detailVi: devCapIssue
          ? `Đã đầy khe dự án song song (${activeProjectsCount}/${worldBonuses.maxConcurrentProjects}).`
          : `Đang dùng ${activeProjectsCount}/${worldBonuses.maxConcurrentProjects} khe dự án.`,
        issue: devCapIssue,
      },
      {
        id: 'provider_account',
        status: 'blocked',
        labelEn: 'AI Provider account',
        labelVi: 'Tài khoản Nhà cung cấp AI',
        detailEn: 'No active AI subscription or API account configured.',
        detailVi: 'Chưa có gói AI hoặc tài khoản API nào đang hoạt động.',
        issue: noSubIssue,
      },
      {
        id: 'api_credit',
        status: 'blocked',
        labelEn: 'API Prepaid Credit',
        labelVi: 'Số dư API Prepaid Credit',
        detailEn: 'Select an active Provider account to verify credit.',
        detailVi: 'Chọn tài khoản Nhà cung cấp AI đang hoạt động để kiểm tra số dư.',
      },
      {
        id: 'model_quota',
        status: 'blocked',
        labelEn: 'Model token quota',
        labelVi: 'Hạn mức token của Model',
        detailEn: 'Select an active Provider account to verify token quota.',
        detailVi: 'Chọn tài khoản Nhà cung cấp AI đang hoạt động để kiểm tra hạn mức token.',
      },
      {
        id: 'project_funding',
        status: 'not_required',
        labelEn: 'Development Project Budget',
        labelVi: 'Ngân sách Dự án Phát triển',
        detailEn: 'No separate project budget cap required unless explicitly set.',
        detailVi: 'Không bắt buộc giới hạn ngân sách dự án riêng trừ khi bạn tự đặt.',
      }
    );
    return {
      eligible: false,
      checks,
      issues,
      setup: null,
      preflight: null,
      estimate: {
        targetVersion: preview.targetVersion,
        workflowStages: preview.workflowStages,
        estimatedTokensMin: preview.estimatedTokensMin,
        estimatedTokensMax: preview.estimatedTokensMax,
        estimatedCostUsd: 0,
        estimatedSimHours: preview.estimatedSimHours,
        isPaygAccount: false,
        availablePrepaidCreditUsd: null,
      },
    };
  }

  const selectable = getSelectableModelsForSubscription(state.aiCore, targetSub.id);
  const chosenModel =
    setupOverrides.mainModelId ??
    ((selectable.some((m) => m.id === prevProject?.mainModelId)
      ? prevProject?.mainModelId
      : selectable[0]?.id) ??
      targetSub.selectedModelId ??
      'openai/gpt-4.1-mini');

  // CRITICAL FIX: Default budgetUsd to 0 (no artificial hidden $6 cap).
  // Development Project Budget is only enforced when explicitly required or explicitly capped > 0.
  const setup: ProjectSetupConfig = {
    ideaId: setupOverrides.ideaId ?? prevProject?.ideaId ?? 'custom_update',
    title: setupOverrides.title ?? product.title,
    category: setupOverrides.category ?? product.category,
    vision: setupOverrides.vision ?? product.description,
    targetAudience:
      setupOverrides.targetAudience ??
      prevProject?.targetAudience ??
      'Existing product users & studio clients',
    mainProblem: improvementDescription,
    coreFeatures: mergedFeatures,
    visualDirection: setupOverrides.visualDirection ?? product.visualDirection,
    priority: setupOverrides.priority ?? 'balanced',
    scope,
    qualityTarget: effectiveQualityTarget,
    deadlineDays: setupOverrides.deadlineDays ?? 6,
    budgetUsd: setupOverrides.budgetUsd ?? 0,
    requiredDevelopmentBudgetUsd: setupOverrides.requiredDevelopmentBudgetUsd,
    providerId: setupOverrides.providerId ?? targetSub.providerId,
    accountId: setupOverrides.accountId ?? targetSub.accountId,
    subscriptionInstanceId: targetSub.id,
    mainModelId: chosenModel,
    useRouterPolicy:
      setupOverrides.useRouterPolicy ??
      Boolean(state.aiCore.router?.unlocked && state.aiCore.router?.enabled),
    autonomyMode: setupOverrides.autonomyMode ?? prevProject?.autonomyMode ?? 'balanced',
    teamRoles,
    targetProductId: product.productId,
    upgradeMeta: {
      parentProductId: product.productId,
      sourceProjectId: product.sourceProjectId,
      parentVersionId: product.currentVersionId ?? `${product.productId}_${product.version}`,
      parentVersionNumber: product.version,
      improvementCategories,
      improvementDescription,
      existingFilesSnapshot: [...product.relatedArtifacts],
    },
    contextFocusMode: setupOverrides.contextFocusMode ?? 'focused',
    skills: state.skills,
    academy: academyMods,
    academyState: state.academy,
    previousQualityScore: product.qualityScore,
  };

  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    realNowMs
  );
  const preflight = evaluateProjectPreflight(
    state.aiCore,
    setup,
    state.studioProjects ?? [],
    quotaNowMs
  );

  for (const preIssue of preflight.issues) {
    if (!issues.some((x) => x.code === preIssue.code)) {
      issues.push(preIssue);
    }
  }

  const acct = state.aiCore.accounts[setup.accountId];
  const acctLabel = acct?.displayName ?? setup.providerId;
  const capacityBlocker =
    devCapIssue ??
    preflight.issues.find(
      (i) => i.code === 'no_agents_assigned' || i.code === 'account_concurrency_saturated'
    );
  checks.push({
    id: 'development_capacity',
    status: capacityBlocker ? 'blocked' : 'ready',
    labelEn: 'Development capacity',
    labelVi: 'Sức chứa phát triển',
    detailEn: capacityBlocker
      ? resolvePlayerFacingError(capacityBlocker, 'en').reason
      : `${activeProjectsCount}/${worldBonuses.maxConcurrentProjects} project slots used • ${teamRoles.length} agents assigned.`,
    detailVi: capacityBlocker
      ? resolvePlayerFacingError(capacityBlocker, 'vi').reason
      : `Đang dùng ${activeProjectsCount}/${worldBonuses.maxConcurrentProjects} khe dự án • ${teamRoles.length} Agent tham gia.`,
    issue: capacityBlocker,
  });

  const providerBlocker = preflight.issues.find(
    (i) =>
      i.resourceCategory === 'provider_account' || i.resourceCategory === 'model_capability'
  );
  checks.push({
    id: 'provider_account',
    status: providerBlocker ? 'blocked' : 'ready',
    labelEn: 'AI Provider account',
    labelVi: 'Tài khoản Nhà cung cấp AI',
    detailEn: providerBlocker
      ? resolvePlayerFacingError(providerBlocker, 'en').reason
      : `${acctLabel} • Model ${chosenModel} verified.`,
    detailVi: providerBlocker
      ? resolvePlayerFacingError(providerBlocker, 'vi').reason
      : `${acctLabel} • Model ${chosenModel} hợp lệ.`,
    issue: providerBlocker,
  });

  const creditBlocker = preflight.issues.find(
    (i) => i.resourceCategory === 'api_prepaid_credit'
  );
  if (preflight.isPaygAccount) {
    const bal = preflight.availablePrepaidCreditUsd ?? 0;
    checks.push({
      id: 'api_credit',
      status: creditBlocker ? 'blocked' : 'ready',
      labelEn: 'API Prepaid Credit',
      labelVi: 'Số dư API Prepaid Credit',
      detailEn: creditBlocker
        ? resolvePlayerFacingError(creditBlocker, state.locale).reason
        : `Verified ${formatCurrency(bal, state.locale, { preserveCents: true })} available on ${acctLabel} (est. ${formatCurrency(preflight.estimatedCostUsd, state.locale, { preserveCents: true })}).`,
      detailVi: creditBlocker
        ? resolvePlayerFacingError(creditBlocker, state.locale).reason
        : `Đã xác minh ${formatCurrency(bal, state.locale, { preserveCents: true })} trên ${acctLabel} (ước tính ${formatCurrency(preflight.estimatedCostUsd, state.locale, { preserveCents: true })}).`,
      issue: creditBlocker,
    });
  } else {
    checks.push({
      id: 'api_credit',
      status: 'not_required',
      labelEn: 'API Prepaid Credit',
      labelVi: 'Số dư API Prepaid Credit',
      detailEn: `Covered by subscription plan on ${acctLabel} (no separate PAYG credit required).`,
      detailVi: `Nằm trong gói đăng ký trên ${acctLabel} (không cần nạp API Credit riêng).`,
    });
  }

  const quotaBlocker = preflight.issues.find(
    (i) => i.resourceCategory === 'model_token_quota'
  );
  checks.push({
    id: 'model_quota',
    status: quotaBlocker ? 'blocked' : 'ready',
    labelEn: 'Model token quota',
    labelVi: 'Hạn mức token của Model',
    detailEn: quotaBlocker
      ? resolvePlayerFacingError(quotaBlocker, 'en').reason
      : `Token quota verified for ${chosenModel} (est. ${Math.round(preflight.estimatedTokensMin / 1000)}k–${Math.round(preflight.estimatedTokensMax / 1000)}k tokens).`,
    detailVi: quotaBlocker
      ? resolvePlayerFacingError(quotaBlocker, 'vi').reason
      : `Đủ hạn mức token cho ${chosenModel} (ước tính ${Math.round(preflight.estimatedTokensMin / 1000)}k–${Math.round(preflight.estimatedTokensMax / 1000)}k tokens).`,
    issue: quotaBlocker,
  });

  const fundingBlocker = preflight.issues.find(
    (i) => i.resourceCategory === 'development_budget'
  );
  const hasExplicitBudgetReq =
    (typeof setup.requiredDevelopmentBudgetUsd === 'number' &&
      setup.requiredDevelopmentBudgetUsd > 0) ||
    (Boolean(preflight.isPaygAccount) && setup.budgetUsd > 0);
  checks.push({
    id: 'project_funding',
    status: fundingBlocker ? 'blocked' : hasExplicitBudgetReq ? 'ready' : 'not_required',
    labelEn: 'Development Project Budget',
    labelVi: 'Ngân sách Dự án Phát triển',
    detailEn: fundingBlocker
      ? resolvePlayerFacingError(fundingBlocker, 'en').reason
      : hasExplicitBudgetReq
      ? `Allocated $${setup.budgetUsd.toFixed(2)} covers estimated $${(setup.requiredDevelopmentBudgetUsd ?? preflight.estimatedCostUsd).toFixed(2)}.`
      : 'No separate project budget cap required (Marketing & Operating budgets remain independent).',
    detailVi: fundingBlocker
      ? resolvePlayerFacingError(fundingBlocker, 'vi').reason
      : hasExplicitBudgetReq
      ? `Đã phân bổ $${setup.budgetUsd.toFixed(2)} đáp ứng mức $${(setup.requiredDevelopmentBudgetUsd ?? preflight.estimatedCostUsd).toFixed(2)}.`
      : 'Không yêu cầu giới hạn ngân sách dự án riêng (Ngân sách Marketing & Vận hành hoàn toàn tách biệt).',
    issue: fundingBlocker,
  });

  return {
    eligible: issues.length === 0,
    checks,
    issues,
    setup,
    preflight,
    estimate: {
      targetVersion: preview.targetVersion,
      workflowStages: preview.workflowStages,
      estimatedTokensMin: preflight.estimatedTokensMin,
      estimatedTokensMax: preflight.estimatedTokensMax,
      estimatedCostUsd: preflight.estimatedCostUsd,
      estimatedSimHours: preflight.estimatedSimHours,
      isPaygAccount: Boolean(preflight.isPaygAccount),
      availablePrepaidCreditUsd: preflight.availablePrepaidCreditUsd ?? null,
    },
  };
}

export function startProductVersionProjectAction(
  state: GameState,
  productId: string,
  setupOverrides: Partial<ProjectSetupConfig> & Partial<ProductUpgradeLaunchOptions> = {},
  realNowMs = Date.now()
): ActionResult & { product?: ProductRecord } {
  if (isDemoEdition() && state.demoState?.demoCompleted) {
    return failAction(state, {
      code: 'demo_completed',
      owningSystem: 'demo_edition',
      resourceCategory: 'agent_capacity',
      budgetCategory: 'none',
      entityLabel: DEMO_UNAVAILABLE_LABEL,
      retryable: false,
      suggestedAction: 'open_products',
      severity: 'warning',
    });
  }
  const eligibility = evaluateProductUpgradeEligibility(
    state,
    productId,
    setupOverrides,
    realNowMs
  );
  if (!eligibility.eligible || !eligibility.setup) {
    return failAction(
      state,
      eligibility.issues.length > 0 ? eligibility.issues : 'unknown_error'
    );
  }

  const product = (state.productRegistry ?? []).find((p) => p.productId === productId)!;
  const launchRes = launchStudioProjectAction(state, eligibility.setup, realNowMs);
  if (launchRes.error) {
    return launchRes;
  }

  const nextRegistry = (launchRes.state.productRegistry ?? []).map((rec) =>
    rec.productId === productId
      ? { ...rec, currentStatus: 'updating' as const }
      : rec
  );

  return {
    ...launchRes,
    product,
    state: syncCompanyChatWithSimulation({
      ...launchRes.state,
      productRegistry: nextRegistry,
    }),
  };
}

export function rollbackProductVersionAction(
  state: GameState,
  productId: string,
  targetVersionId: string,
  realNowMs = Date.now()
): ActionResult {
  const res = rollbackProductVersionInRegistry(
    state.productRegistry ?? [],
    productId,
    targetVersionId,
    state.gameClock.simEpochMs
  );
  if (!res.ok) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? 'Không tìm thấy phiên bản cần khôi phục.'
          : 'Target version snapshot not found for rollback.',
    };
  }
  const prod = res.nextRegistry.find((p) => p.productId === productId);
  const msg =
    isVietnameseLocale(state.locale)
      ? `Đã khôi phục "${prod?.title ?? productId}" về phiên bản ${res.targetVersion}.`
      : `Rolled back "${prod?.title ?? productId}" to version ${res.targetVersion}.`;
  return {
    state: {
      ...state,
      productRegistry: res.nextRegistry,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'info', realNowMs),
    },
    toast: {
      id: `toast_rb_${realNowMs}_${state.nextIdCounter}`,
      title: msg,
      detail: msg,
      tone: 'info',
    },
  };
}

export function archiveProductRecordAction(
  state: GameState,
  productId: string,
  realNowMs = Date.now()
): ActionResult {
  const nextRegistry = archiveProductInRegistry(state.productRegistry ?? [], productId);
  const target = nextRegistry.find((p) => p.productId === productId);
  const msg =
    isVietnameseLocale(state.locale)
      ? `Đã lưu trữ sản phẩm "${target?.title ?? productId}".`
      : `Archived product "${target?.title ?? productId}".`;
  return {
    state: {
      ...state,
      productRegistry: nextRegistry,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'info', realNowMs),
    },
    toast: {
      id: `toast_arch_${realNowMs}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Đã lưu trữ sản phẩm' : 'Product Archived',
      detail: msg,
      tone: 'info',
    },
  };
}

export function submitAcademyQuizAnswerAction(
  state: GameState,
  questionId: string,
  submittedAnswer: string | string[],
  realNowMs = Date.now()
): ActionResult & {
  evaluation: QuizSubmissionEvaluation;
  xpAwarded: number;
  lessonJustCompleted?: boolean;
  trackJustCompleted?: boolean;
} {
  if (isDemoEdition()) {
    const q = ACADEMY_QUESTIONS.find((item) => item.questionId === questionId);
    if (q && !isDemoLessonAllowed(q.lessonId)) {
      return {
        state,
        error: `${q.lessonId}: ${DEMO_UNAVAILABLE_LABEL}`,
        evaluation: {
          questionId,
          isCorrect: false,
          correctAnswer: q.correctAnswer,
          explanationVi: DEMO_UNAVAILABLE_LABEL,
          explanationEn: DEMO_UNAVAILABLE_LABEL,
          gameplayTipVi: '',
          gameplayTipEn: '',
          alternativeQuestionId: null,
        },
        xpAwarded: 0,
      };
    }
  }
  const res = submitAcademyAnswer({
    academy: state.academy ?? createInitialAcademyState(),
    skills: state.skills,
    skillLedger: state.skillLedger,
    locale: state.locale,
    questionId,
    submittedAnswer,
    simEpochMs: state.gameClock.simEpochMs,
  });

  const xpBreakdown = formatSkillXpSummary(res.grantedBySkill, state.locale);
  const xpDisplay = xpBreakdown || `+${res.xpAwarded} XP`;

  const msg = res.trackJustCompleted
    ? isVietnameseLocale(state.locale)
      ? `Chúc mừng! Bạn đã hoàn thành 100% khóa học và nhận Chứng nhận (${xpDisplay}).`
      : `Congratulations! Course 100% completed & Certificate awarded (${xpDisplay}).`
    : res.lessonJustCompleted
    ? isVietnameseLocale(state.locale)
      ? `Hoàn thành bài học & nhận thưởng kỹ năng (${xpDisplay})!`
      : `Lesson completed & skill reward granted (${xpDisplay})!`
    : res.evaluation.isCorrect
    ? isVietnameseLocale(state.locale)
      ? res.xpAwarded > 0
        ? `Trả lời đúng câu hỏi Học viện (${xpDisplay}).`
        : 'Trả lời đúng! (Đã ghi nhận thưởng trước đó).'
      : res.xpAwarded > 0
      ? `Answered Academy challenge correctly (${xpDisplay}).`
      : 'Correct! (Reward already claimed previously).'
    : isVietnameseLocale(state.locale)
    ? res.xpAwarded > 0
      ? `Chưa chính xác (+${res.xpAwarded} XP ôn tập). Xem giải thích và thử lại nhé!`
      : 'Chưa chính xác. Xem giải thích và thử lại nhé!'
    : res.xpAwarded > 0
    ? `Not quite right (+${res.xpAwarded} review XP). Check feedback and try again!`
    : 'Not quite right. Check feedback and try again!';

  return {
    state: {
      ...state,
      academy: res.nextAcademy,
      skills: res.nextSkills,
      skillLedger: res.nextSkillLedger,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        msg,
        res.evaluation.isCorrect ? 'success' : 'info',
        realNowMs
      ),
    },
    evaluation: res.evaluation,
    xpAwarded: res.xpAwarded,
    lessonJustCompleted: res.lessonJustCompleted,
    trackJustCompleted: res.trackJustCompleted,
    toast: {
      id: `toast_acad_${realNowMs}_${state.nextIdCounter}`,
      title: res.trackJustCompleted
        ? isVietnameseLocale(state.locale)
          ? 'Cấp Chứng nhận Khóa học!'
          : 'Course Certificate Awarded!'
        : res.lessonJustCompleted
        ? isVietnameseLocale(state.locale)
          ? 'Hoàn thành Bài học!'
          : 'Lesson Completed!'
        : res.evaluation.isCorrect
        ? isVietnameseLocale(state.locale)
          ? 'Chính xác!'
          : 'Correct!'
        : isVietnameseLocale(state.locale)
        ? 'Chưa đúng — Thử lại nhé'
        : 'Try Again',
      detail: msg,
      tone: res.evaluation.isCorrect ? 'success' : 'warning',
    },
  };
}

export function dismissLearningRecommendationAction(
  state: GameState,
  recommendationId: string
): GameState {
  const curAcademy = state.academy ?? createInitialAcademyState();
  return {
    ...state,
    academy: {
      ...curAcademy,
      recommendations: curAcademy.recommendations.map((r) =>
        r.id === recommendationId ? { ...r, dismissed: true } : r
      ),
    },
  };
}

export function saveAcademyLessonStepAction(
  state: GameState,
  lessonId: string,
  step: number
): GameState {
  if (isDemoEdition() && !isDemoLessonAllowed(lessonId)) {
    return state;
  }
  const curAcademy = state.academy ?? createInitialAcademyState();
  return {
    ...state,
    academy: saveLessonDraftProgress(
      curAcademy,
      lessonId,
      step,
      state.gameClock.simEpochMs
    ),
  };
}

export function completeAcademyLessonWithResultAction(
  state: GameState,
  lessonId: string,
  realNowMs = Date.now()
): ActionResult {
  if (isDemoEdition() && !isDemoLessonAllowed(lessonId)) {
    return {
      state,
      error: `${lessonId}: ${DEMO_UNAVAILABLE_LABEL}`,
    };
  }
  const curAcademy = state.academy ?? createInitialAcademyState();
  const res = completeAcademyLesson(
    curAcademy,
    lessonId,
    state.gameClock.simEpochMs,
    state.skills,
    state.skillLedger,
    state.locale
  );
  if (
    !res.newlyCompleted &&
    res.nextAcademy === curAcademy &&
    res.xpAwarded === 0
  ) {
    return { state };
  }
  const xpSummary = formatSkillXpSummary(res.grantedBySkill, state.locale);
  const nextState: GameState = {
    ...state,
    academy: res.nextAcademy,
    ...(res.nextSkills ? { skills: res.nextSkills } : {}),
    ...(res.nextSkillLedger ? { skillLedger: res.nextSkillLedger } : {}),
    ...(res.xpAwarded > 0
      ? {
          nextIdCounter: state.nextIdCounter + 1,
          activityLog: appendLog(
            state,
            isVietnameseLocale(state.locale)
              ? `Hoàn thành bài học Học viện${xpSummary ? ` (${xpSummary})` : ''}.`
              : `Completed Academy lesson${xpSummary ? ` (${xpSummary})` : ''}.`,
            'success',
            realNowMs
          ),
        }
      : {}),
  };
  return {
    state: nextState,
    ...(res.xpAwarded > 0
      ? {
          toast: {
            id: `toast_acad_done_${realNowMs}_${state.nextIdCounter}`,
            title: res.trackJustCompleted
              ? isVietnameseLocale(state.locale)
                ? 'Hoàn thành 100% Học viện!'
                : 'Academy Track Completed!'
              : isVietnameseLocale(state.locale)
              ? 'Hoàn thành Bài học!'
              : 'Lesson Completed!',
            detail: xpSummary || `+${res.xpAwarded} XP`,
            tone: 'success',
          },
        }
      : {}),
  };
}

export function completeAcademyLessonAction(
  state: GameState,
  lessonId: string
): GameState {
  return completeAcademyLessonWithResultAction(state, lessonId).state;
}

export function getCompanyOperationalCounters(state: GameState): {
  activeDevProjects: number;
  completedProjects: number;
  productsCount: number;
  activeOpsTeams: number;
  runningMarketingCampaigns: number;
} {
  const studioProjects = state.studioProjects ?? [];
  const activeDevProjects = studioProjects.filter(
    (p) => p.state !== 'completed' && p.state !== 'cancelled' && p.state !== 'failed'
  ).length;
  const completedProjects = studioProjects.length - activeDevProjects;
  const productsCount = (state.productRegistry ?? []).filter(
    (p) => p.currentStatus !== 'archived'
  ).length;
  const ops = state.productOperations ?? createInitialProductOperationsState();
  const activeOpsTeams = ops.teams.filter((t) => t.status === 'active').length;
  const runningMarketingCampaigns =
    (state.marketingCampaigns ?? []).filter((c) => c.status === 'running').length +
    ops.campaigns.filter((c) => c.status === 'running').length;

  return {
    activeDevProjects,
    completedProjects,
    productsCount,
    activeOpsTeams,
    runningMarketingCampaigns,
  };
}

export function activateProductOperationsAction(
  state: GameState,
  config: ActivateOperationsTeamConfig,
  realNowMs = Date.now()
): ActionResult {
  if (isDemoEdition()) {
    return {
      state,
      error: `Product Operations Center: ${DEMO_UNAVAILABLE_LABEL}`,
    };
  }
  const product = (state.productRegistry ?? []).find((p) => p.productId === config.productId);
  const act = activateProductOperationsTeam({
    opsState: state.productOperations ?? createInitialProductOperationsState(),
    product,
    aiCore: state.aiCore,
    config,
    simEpochMs: state.gameClock.simEpochMs,
  });
  if (!act.ok) {
    return failAction(state, act.reason);
  }

  const planned = planOperationsWorkflowCycle({
    opsState: act.opsState,
    teamId: act.team.operationsTeamId,
    product: product!,
    triggerReason: 'activation',
    simEpochMs: state.gameClock.simEpochMs,
  });

  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    realNowMs
  );
  const dispatched = dispatchReadyOperationalTasks({
    opsState: planned.opsState,
    products: state.productRegistry ?? [],
    aiCore: state.aiCore,
    clock: state.gameClock,
    moneyUsd: state.money,
    simEpochMs: state.gameClock.simEpochMs,
    quotaNowMs,
    locale: state.locale,
    financialLedger: state.financialLedger,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
  });
  const syncedRegistry = applyProductMarketingSpendDeltas(
    state.productRegistry ?? [],
    dispatched.productMarketingSpendByProductId
  );

  const msg =
    isVietnameseLocale(state.locale)
      ? `Đã kích hoạt Đội Vận hành AI cho "${product!.title}" (${config.autonomyMode}).`
      : `Activated AI Operations Team for "${product!.title}" (${config.autonomyMode}).`;

  return {
    state: {
      ...state,
      money: dispatched.moneyUsd,
      financialLedger: dispatched.financialLedger,
      productRegistry: syncedRegistry,
      productOperations: dispatched.opsState,
      aiCore: dispatched.aiCore,
      gameClock: dispatched.clock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', realNowMs),
    },
    toast: {
      id: `toast_ops_init_${realNowMs}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Đã bật Vận hành Sản phẩm AI' : 'Product Operations Active',
      detail: msg,
      tone: 'success',
    },
  };
}

export function updateProductOperationsAction(
  state: GameState,
  teamId: string,
  patch: Partial<
    Pick<
      ProductOperationsTeam,
      | 'status'
      | 'autonomyMode'
      | 'operatingObjectives'
      | 'dailyBudget'
      | 'monthlyBudget'
      | 'spendingLimits'
      | 'providerId'
      | 'accountId'
      | 'subscriptionInstanceId'
      | 'modelId'
      | 'useRouterPolicy'
    >
  >,
  realNowMs = Date.now()
): ActionResult {
  if (isDemoEdition()) {
    return {
      state,
      error: `Product Operations Center: ${DEMO_UNAVAILABLE_LABEL}`,
    };
  }
  const curOps = state.productOperations ?? createInitialProductOperationsState();
  const nextOps = updateProductOperationsConfig(curOps, teamId, patch);
  const team = nextOps.teams.find((t) => t.operationsTeamId === teamId);
  if (!team) return { state };

  let nextMoney = state.money;
  let nextLedger = state.financialLedger;
  let nextRegistry = state.productRegistry ?? [];
  let nextClock = state.gameClock;
  let nextAiCore = state.aiCore;
  let dispatchedOps = nextOps;

  if (team.status === 'active') {
    const quotaNowMs = getEffectiveQuotaClockMs(nextAiCore, nextClock.simEpochMs, realNowMs);
    const dispatched = dispatchReadyOperationalTasks({
      opsState: nextOps,
      products: nextRegistry,
      aiCore: nextAiCore,
      clock: nextClock,
      moneyUsd: nextMoney,
      simEpochMs: nextClock.simEpochMs,
      quotaNowMs,
      locale: state.locale,
      financialLedger: nextLedger,
      dayKey: getSimDayKey(nextClock.simEpochMs),
    });
    dispatchedOps = dispatched.opsState;
    nextAiCore = dispatched.aiCore;
    nextClock = dispatched.clock;
    nextMoney = dispatched.moneyUsd;
    nextLedger = dispatched.financialLedger;
    nextRegistry = applyProductMarketingSpendDeltas(
      nextRegistry,
      dispatched.productMarketingSpendByProductId
    );
  }

  return {
    state: {
      ...state,
      money: nextMoney,
      financialLedger: nextLedger,
      productRegistry: nextRegistry,
      productOperations: dispatchedOps,
      aiCore: nextAiCore,
      gameClock: nextClock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Cập nhật cấu hình Vận hành AI (${team.status}, ${team.autonomyMode}).`
          : `Updated Product Operations config (${team.status}, ${team.autonomyMode}).`,
        'info',
        realNowMs
      ),
    },
  };
}

export function toggleOperationalAgentAction(
  state: GameState,
  teamId: string,
  role: OperationalAgentRole,
  enabled: boolean
): ActionResult {
  const curOps = state.productOperations ?? createInitialProductOperationsState();
  const nextOps = setOperationalAgentEnabled(curOps, teamId, role, enabled);
  return {
    state: {
      ...state,
      productOperations: nextOps,
    },
  };
}

export function triggerOperationsCycleAction(
  state: GameState,
  teamId: string,
  triggerReason:
    | 'activation'
    | 'daily_routine'
    | 'weekly_review'
    | 'traffic_decline'
    | 'low_rating_alert'
    | 'new_version_release'
    | 'manual_trigger' = 'manual_trigger',
  realNowMs = Date.now()
): ActionResult {
  if (isDemoEdition()) {
    return {
      state,
      error: `Product Operations Center: ${DEMO_UNAVAILABLE_LABEL}`,
    };
  }
  const curOps = state.productOperations ?? createInitialProductOperationsState();
  const team = curOps.teams.find((t) => t.operationsTeamId === teamId);
  if (!team) return failAction(state, 'operations_team_not_found');
  const product = (state.productRegistry ?? []).find((p) => p.productId === team.productId);
  if (!product) return failAction(state, 'product_not_found');

  const planned = planOperationsWorkflowCycle({
    opsState: curOps,
    teamId,
    product,
    triggerReason,
    simEpochMs: state.gameClock.simEpochMs,
  });
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    realNowMs
  );
  const dispatched = dispatchReadyOperationalTasks({
    opsState: planned.opsState,
    products: state.productRegistry ?? [],
    aiCore: state.aiCore,
    clock: state.gameClock,
    moneyUsd: state.money,
    simEpochMs: state.gameClock.simEpochMs,
    quotaNowMs,
    locale: state.locale,
    financialLedger: state.financialLedger,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
  });
  const syncedRegistry = applyProductMarketingSpendDeltas(
    state.productRegistry ?? [],
    dispatched.productMarketingSpendByProductId
  );

  return {
    state: syncCompanyChatWithSimulation({
      ...state,
      money: dispatched.moneyUsd,
      financialLedger: dispatched.financialLedger,
      productRegistry: syncedRegistry,
      productOperations: dispatched.opsState,
      aiCore: dispatched.aiCore,
      gameClock: dispatched.clock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Operations Manager đã lập kế hoạch chu kỳ mới cho "${product.title}" (${planned.plannedTaskIds.length} tác vụ).`
          : `Operations Manager planned cycle for "${product.title}" (${planned.plannedTaskIds.length} tasks).`,
        'info',
        realNowMs
      ),
    }),
  };
}

export function approveOperationalTaskAction(
  state: GameState,
  taskId: string,
  realNowMs = Date.now()
): ActionResult {
  if (isDemoEdition()) {
    return {
      state,
      error: `Product Operations Center: ${DEMO_UNAVAILABLE_LABEL}`,
    };
  }
  const curOps = state.productOperations ?? createInitialProductOperationsState();
  const target = curOps.tasks.find((t) => t.taskId === taskId);
  if (!target) return failAction(state, 'ops_task_not_found');

  const requeued: ProductOperationsState = {
    ...curOps,
    tasks: curOps.tasks.map((t) =>
      t.taskId === taskId
        ? {
            ...t,
            status: 'queued' as const,
            blockerReason: undefined,
            blockerIssue: undefined,
            blockedSnapshotKey: undefined,
          }
        : t
    ),
  };

  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs,
    realNowMs
  );
  const dispatched = dispatchReadyOperationalTasks({
    opsState: requeued,
    products: state.productRegistry ?? [],
    aiCore: state.aiCore,
    clock: state.gameClock,
    moneyUsd: state.money,
    simEpochMs: state.gameClock.simEpochMs,
    quotaNowMs,
    approvedTaskIds: new Set([taskId]),
    locale: state.locale,
    financialLedger: state.financialLedger,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
  });
  const syncedRegistry = applyProductMarketingSpendDeltas(
    state.productRegistry ?? [],
    dispatched.productMarketingSpendByProductId
  );

  const updatedTask = dispatched.opsState.tasks.find((t) => t.taskId === taskId);
  if (
    updatedTask?.status === 'blocked_budget' ||
    updatedTask?.status === 'blocked_quota'
  ) {
    const formatted = resolvePlayerFacingError(
      updatedTask.blockerIssue ?? updatedTask.blockerReason ?? 'unknown_error',
      state.locale
    );
    const taskTitle = isVietnameseLocale(state.locale) ? target.titleVi : target.titleEn;
    return failAction(
      {
        ...state,
        productOperations: dispatched.opsState,
        activityLog: appendLog(
          state,
          isVietnameseLocale(state.locale)
            ? `Tác vụ "${taskTitle}" bị tạm dừng: ${formatted.fullMessage}`
            : `Approved task "${taskTitle}" paused: ${formatted.fullMessage}`,
          'warning',
          realNowMs
        ),
      },
      updatedTask.blockerIssue ?? updatedTask.blockerReason ?? 'unknown_error'
    );
  }

  return {
    state: syncCompanyChatWithSimulation({
      ...state,
      money: dispatched.moneyUsd,
      financialLedger: dispatched.financialLedger,
      productRegistry: syncedRegistry,
      productOperations: dispatched.opsState,
      aiCore: dispatched.aiCore,
      gameClock: dispatched.clock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Đã phê duyệt tác vụ Vận hành: "${target.titleVi}".`
          : `Approved Operations task: "${target.titleEn}".`,
        'success',
        realNowMs
      ),
    }),
  };
}

export function rejectOperationalTaskAction(
  state: GameState,
  taskId: string,
  realNowMs = Date.now()
): ActionResult {
  if (isDemoEdition()) {
    return {
      state,
      error: `Product Operations Center: ${DEMO_UNAVAILABLE_LABEL}`,
    };
  }
  const curOps = state.productOperations ?? createInitialProductOperationsState();
  const target = curOps.tasks.find((t) => t.taskId === taskId);
  if (!target) return { state };

  return {
    state: syncCompanyChatWithSimulation({
      ...state,
      productOperations: {
        ...curOps,
        tasks: curOps.tasks.map((t) =>
          t.taskId === taskId ? { ...t, status: 'rejected' as const } : t
        ),
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Đã từ chối đề xuất Vận hành: "${target.titleVi}".`
          : `Rejected Operations proposal: "${target.titleEn}".`,
        'info',
        realNowMs
      ),
    }),
  };
}

// ---------------------------------------------------------------------------
// 8. VIRTUAL OFFICE HQ FREEFORM CONSTRUCTION & ORGANIZATION ACTIONS
// ---------------------------------------------------------------------------

function translateOfficeError(error: string, locale: Locale): string {
  const isVi = isVietnameseLocale(locale);
  const map: Record<string, string> = {
    min_room_size_3x3: isVi ? 'Phòng tối thiểu phải rộng từ 3×3 ô.' : 'Minimum room size is 3×3 tiles.',
    outside_unlocked_plot: isVi ? 'Vượt ra ngoài phạm vi đất đã mở khóa.' : 'Outside unlocked buildable plot.',
    room_collision: isVi ? 'Khu vực bị chồng lấn lên phòng hiện có.' : 'Target area overlaps an existing room.',
    insufficient_money: isVi ? 'Không đủ ngân sách để thực hiện.' : 'Insufficient funds for construction.',
    shrink_would_invalidate_furniture: isVi ? 'Thu hẹp sẽ làm mất chỗ đặt đồ hiện có. Hãy di chuyển đồ trước.' : 'Shrinking would orphan furniture inside the room.',
    furniture_blocks_doorway: isVi ? 'Không thể đặt cửa tại vị trí bị nội thất chắn ngang.' : 'Furniture blocks that doorway.',
    split_leaves_room_too_small: isVi ? 'Chia phòng làm một nửa nhỏ hơn kích thước tối thiểu 3×3.' : 'Splitting would make a half smaller than 3×3.',
    rooms_must_share_full_aligned_edge: isVi ? 'Hai phòng phải chung trọn vẹn một cạnh tiếp giáp để gộp.' : 'Rooms must share a full aligned edge to merge.',
    cannot_demolish_last_room: isVi ? 'Không thể phá hủy phòng cuối cùng của trụ sở.' : 'Cannot demolish the final remaining room.',
    must_place_inside_room: isVi ? 'Phải đặt vật dụng bên trong một phòng đã xây.' : 'Object must be placed inside a built room.',
    crosses_room_boundary: isVi ? 'Vật dụng không được đè xuyên qua tường phòng.' : 'Object crosses a room wall boundary.',
    desktop_item_requires_desk: isVi ? 'Máy tính/Sách phải đặt lên mặt bàn hoặc kệ hỗ trợ.' : 'Computers & desk accessories must sit on a valid support surface.',
    requires_desk_surface: isVi ? 'Phụ kiện để bàn phải đặt lên mặt bàn hoặc kệ sách hợp lệ.' : 'Object must rest on a valid desk or shelf support surface.',
    invalid_rotation: isVi ? 'Góc xoay này không được hỗ trợ cho vật dụng này.' : 'Unsupported rotation angle for this asset.',
    desktop_slot_occupied: isVi ? 'Vị trí trên mặt bàn đã có thiết bị khác.' : 'That desk tile already holds a device.',
    wall_item_must_hug_wall: isVi ? 'Đồ gắn tường phải đặt sát tường phòng.' : 'Wall-mounted items must sit along a room wall.',
    wall_slot_occupied: isVi ? 'Vị trí tường này đã có đồ khác.' : 'That wall tile already has an item.',
    item_collision: isVi ? 'Vị trí đặt bị trùng với đồ đạc khác.' : 'Placement overlaps an existing item.',
    cannot_block_doorway: isVi ? 'Không được đặt đồ chắn ngay lối cửa ra vào.' : 'Cannot block a doorway tile.',
    cannot_block_window: isVi ? 'Không đặt tủ kệ cao chắn ngang cửa sổ.' : 'Tall shelves or racks cannot block a window.',
    incompatible_room_function: isVi ? 'Vật dụng này không phù hợp với chức năng phòng hiện tại.' : 'This item does not fit this room function.',
    missing_access_clearance: isVi ? 'Thiếu ô trống tiếp cận để Agent sử dụng thiết bị này.' : 'Requires an open access tile beside this workstation.',
    max_grid_reached: isVi ? 'Đã mở rộng tối đa cạnh này của khuôn viên 24×18.' : 'Reached maximum 24×18 campus edge.',
    nothing_to_undo: isVi ? 'Không có thao tác nào để hoàn tác.' : 'Nothing to undo.',
    nothing_to_redo: isVi ? 'Không có thao tác nào để làm lại.' : 'Nothing to redo.',
  };
  return map[error] ?? sanitizeErrorForPlayer(error, locale).fullMessage;
}

function getTargetOffice(state: GameState): VirtualOfficeState {
  const simMs = state.gameClock.simEpochMs;
  const active = getActiveProductStudio(state.aiFactory);
  return normalizeVirtualOfficeState(active?.office ?? state.virtualOffice, simMs);
}

function syncOfficeStatePatch(
  state: GameState,
  nextOffice: VirtualOfficeState
): { virtualOffice: VirtualOfficeState; aiFactory: AiFactoryHierarchyState | undefined } {
  const baseHierarchy = normalizeAiFactoryHierarchy(state.aiFactory, {
    simEpochMs: state.gameClock.simEpochMs,
    fallbackOffice: nextOffice,
    productRegistry: state.productRegistry,
    studioProjects: state.studioProjects,
  });
  return {
    virtualOffice: nextOffice,
    aiFactory: updateStudioOfficeInHierarchy(
      baseHierarchy,
      baseHierarchy.activeProductId,
      nextOffice,
      state.gameClock.simEpochMs
    ),
  };
}

export function setAiFactoryViewAction(
  state: GameState,
  view: AiFactoryViewLevel
): GameState {
  const cur = normalizeAiFactoryHierarchy(state.aiFactory, {
    simEpochMs: state.gameClock.simEpochMs,
    fallbackOffice: state.virtualOffice,
    productRegistry: state.productRegistry,
    studioProjects: state.studioProjects,
  });
  return {
    ...state,
    activeSpace: 'virtual',
    aiFactory: { ...cur, activeView: view },
  };
}

export function openIndustryDivisionAction(
  state: GameState,
  industryId: string
): GameState {
  const cur = normalizeAiFactoryHierarchy(state.aiFactory, {
    simEpochMs: state.gameClock.simEpochMs,
    fallbackOffice: state.virtualOffice,
    productRegistry: state.productRegistry,
    studioProjects: state.studioProjects,
  });
  return {
    ...state,
    activeSpace: 'virtual',
    aiFactory: {
      ...cur,
      activeView: 'industry',
      activeIndustryId: industryId,
    },
  };
}

export function openProductStudioAction(
  state: GameState,
  params: {
    productId: string;
    sourceType: 'product' | 'project';
    industryId?: string;
    category?: string;
  }
): GameState {
  const cur = normalizeAiFactoryHierarchy(state.aiFactory, {
    simEpochMs: state.gameClock.simEpochMs,
    fallbackOffice: state.virtualOffice,
    productRegistry: state.productRegistry,
    studioProjects: state.studioProjects,
  });
  const opened = getOrCreateProductStudio(cur, {
    ...params,
    simEpochMs: state.gameClock.simEpochMs,
  });
  return {
    ...state,
    activeSpace: 'virtual',
    virtualOffice: opened.studio.office,
    aiFactory: opened.nextHierarchy,
  };
}

export function createIndustryDivisionAction(
  state: GameState,
  params: { nameEn: string; nameVi?: string; descriptionEn?: string; accentColor?: string; icon?: string }
): ActionResult {
  const cur = normalizeAiFactoryHierarchy(state.aiFactory, {
    simEpochMs: state.gameClock.simEpochMs,
    fallbackOffice: state.virtualOffice,
    productRegistry: state.productRegistry,
    studioProjects: state.studioProjects,
  });
  const created = createCustomIndustryDivision(cur, {
    ...params,
    simEpochMs: state.gameClock.simEpochMs,
  });
  if (!created.ok) return failAction(state, created.error);
  return {
    state: {
      ...state,
      aiFactory: {
        ...created.nextHierarchy,
        activeView: 'industry',
        activeIndustryId: created.division.id,
      },
    },
  };
}

export function renameIndustryDivisionAction(
  state: GameState,
  industryId: string,
  name: string
): GameState {
  const cur = normalizeAiFactoryHierarchy(state.aiFactory, {
    simEpochMs: state.gameClock.simEpochMs,
    fallbackOffice: state.virtualOffice,
    productRegistry: state.productRegistry,
    studioProjects: state.studioProjects,
  });
  return {
    ...state,
    aiFactory: renameCustomIndustryDivision(cur, industryId, name),
  };
}

export function assignProductToIndustryAction(
  state: GameState,
  productId: string,
  industryId: string
): GameState {
  const cur = normalizeAiFactoryHierarchy(state.aiFactory, {
    simEpochMs: state.gameClock.simEpochMs,
    fallbackOffice: state.virtualOffice,
    productRegistry: state.productRegistry,
    studioProjects: state.studioProjects,
  });
  return {
    ...state,
    aiFactory: reassignProductToIndustry(cur, productId, industryId),
  };
}

export function createFreeformRoomAction(
  state: GameState,
  params: {
    x: number;
    y: number;
    width: number;
    height: number;
    departmentId?: VirtualDepartmentId;
    floorStyle?: FloorMaterialStyle;
    wallStyle?: WallMaterialStyle;
    customName?: string;
  },
  now = Date.now()
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = createFreeformRoom(curOffice, {
    ...params,
    money: state.money,
    simEpochMs: state.gameClock.simEpochMs,
  });
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };

  const req = DEPARTMENT_REQUIREMENTS_BY_ID[res.room.departmentId];
  const deptName = isVietnameseLocale(state.locale) ? req?.nameVi : req?.nameEn;
  const msg =
    isVietnameseLocale(state.locale)
      ? `Xây phòng mới (${res.room.width}×${res.room.height} • ${deptName ?? res.room.departmentId}) (-$${res.costPaid}).`
      : `Built new ${res.room.width}×${res.room.height} room (${deptName ?? res.room.departmentId}) (-$${res.costPaid}).`;

  return {
    state: {
      ...state,
      money: Math.round((state.money - res.costPaid) * 100) / 100,
      activeSpace: 'virtual',
      ...syncOfficeStatePatch(state, res.nextOffice),
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', now),
    },
    toast: {
      id: `toast_vroom_${now}_${state.nextIdCounter}`,
      title: deptName ?? 'New Room',
      detail: msg,
      tone: 'success',
    },
  };
}

export function resizeFreeformRoomAction(
  state: GameState,
  roomId: string,
  nextRect: { x: number; y: number; width: number; height: number },
  now = Date.now()
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = resizeFreeformRoom(curOffice, roomId, nextRect, state.money);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      money: Math.round((state.money - res.costPaid + res.refundUsd) * 100) / 100,
      ...syncOfficeStatePatch(state, res.nextOffice),
      nextIdCounter: state.nextIdCounter + 1,
    },
    toast: {
      id: `toast_rresize_${now}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Đã chỉnh kích thước phòng' : 'Room Resized',
      detail: `${nextRect.width}×${nextRect.height}`,
      tone: 'info',
    },
  };
}

export function splitFreeformRoomAction(
  state: GameState,
  roomId: string,
  axis: 'vertical' | 'horizontal',
  offset: number
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = splitFreeformRoom(curOffice, roomId, axis, offset, state.money);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      money: Math.round((state.money - res.costPaid) * 100) / 100,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function mergeFreeformRoomsAction(
  state: GameState,
  roomAId: string,
  roomBId: string
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = mergeFreeformRooms(curOffice, roomAId, roomBId);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function demolishFreeformRoomAction(
  state: GameState,
  roomId: string
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = demolishFreeformRoom(curOffice, roomId);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      money: Math.round((state.money + res.refundUsd) * 100) / 100,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function setWallEdgeFeatureAction(
  state: GameState,
  edge: { orientation: WallEdgeOrientation; x: number; y: number },
  kind: WallEdgeKind
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = setWallEdgeFeature(curOffice, edge, kind, state.money);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      money: Math.round((state.money - res.costPaid) * 100) / 100,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function paintRoomFloorAction(
  state: GameState,
  roomId: string,
  floorStyle: FloorMaterialStyle
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = paintRoomFloor(curOffice, roomId, floorStyle, state.money);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      money: Math.round((state.money - res.costPaid) * 100) / 100,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function restyleFreeformRoomAction(
  state: GameState,
  roomId: string,
  patch: {
    floorStyle?: FloorMaterialStyle;
    wallStyle?: WallMaterialStyle;
    accentColor?: string;
    customName?: string;
  }
): GameState {
  const curOffice = getTargetOffice(state);
  const nextOffice = restyleFreeformRoom(curOffice, roomId, patch);
  return {
    ...state,
    ...syncOfficeStatePatch(state, nextOffice),
  };
}

export function assignRoomFunctionAction(
  state: GameState,
  roomId: string,
  departmentId: VirtualDepartmentId
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = assignRoomFunction(curOffice, roomId, departmentId);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function placeOfficeObjectAction(
  state: GameState,
  params: {
    itemId: string;
    gridX: number;
    gridY: number;
    rotationDeg?: 0 | 90 | 180 | 270;
  },
  now = Date.now()
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = placeOfficeObject(curOffice, {
    ...params,
    money: state.money,
    simEpochMs: state.gameClock.simEpochMs,
  });
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };

  const spec = OFFICE_ITEMS_BY_ID[params.itemId];
  const itemName = spec ? (isVietnameseLocale(state.locale) ? spec.nameVi : spec.nameEn) : params.itemId;
  const msg =
    isVietnameseLocale(state.locale)
      ? `Đã đặt "${itemName}" tại (${params.gridX},${params.gridY}) (-$${res.costPaid}).`
      : `Placed "${itemName}" at (${params.gridX},${params.gridY}) (-$${res.costPaid}).`;

  return {
    state: {
      ...state,
      money: Math.round((state.money - res.costPaid) * 100) / 100,
      ...syncOfficeStatePatch(state, res.nextOffice),
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'info', now),
    },
  };
}

export function moveOrRotateOfficeObjectAction(
  state: GameState,
  instanceId: string,
  patch: { gridX?: number; gridY?: number; rotationDeg?: 0 | 90 | 180 | 270 }
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = moveOrRotateOfficeObject(curOffice, instanceId, patch);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function removeOfficeObjectAction(
  state: GameState,
  instanceId: string
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = removeOfficeObject(curOffice, instanceId);
  return {
    state: {
      ...state,
      money: Math.round((state.money + res.refundUsd) * 100) / 100,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function applyOfficeTemplateAction(
  state: GameState,
  params: { templateId: string; x: number; y: number },
  now = Date.now()
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = applyOfficeTemplate(curOffice, {
    ...params,
    money: state.money,
    simEpochMs: state.gameClock.simEpochMs,
  });
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      money: Math.round((state.money - res.costPaid) * 100) / 100,
      activeSpace: 'virtual',
      ...syncOfficeStatePatch(state, res.nextOffice),
      nextIdCounter: state.nextIdCounter + 1,
    },
    toast: {
      id: `toast_tpl_${now}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Đã dựng mẫu phòng' : 'Room Template Built',
      detail: `${res.room.width}×${res.room.height} (-$${res.costPaid})`,
      tone: 'success',
    },
  };
}

export function expandBuildablePlotAction(
  state: GameState,
  direction: 'north' | 'south' | 'east' | 'west',
  now = Date.now()
): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = expandBuildablePlot(curOffice, direction, state.money);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      money: Math.round((state.money - res.costPaid) * 100) / 100,
      ...syncOfficeStatePatch(state, res.nextOffice),
      nextIdCounter: state.nextIdCounter + 1,
    },
    toast: {
      id: `toast_plot_${now}_${state.nextIdCounter}`,
      title: isVietnameseLocale(state.locale) ? 'Mở rộng khuôn viên HQ' : 'HQ Plot Expanded',
      detail: `-$${res.costPaid}`,
      tone: 'success',
    },
  };
}

export function undoVirtualOfficeAction(state: GameState): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = undoVirtualOffice(curOffice, state.money);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      money: res.nextMoney,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function redoVirtualOfficeAction(state: GameState): ActionResult {
  const curOffice = getTargetOffice(state);
  const res = redoVirtualOffice(curOffice, state.money);
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      money: res.nextMoney,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function setManualAgentRoomAction(
  state: GameState,
  agentKey: string,
  roomId: string | null
): GameState {
  const curOffice = getTargetOffice(state);
  const nextManual = { ...curOffice.manualAgentAssignments };
  if (!roomId) delete nextManual[agentKey];
  else nextManual[agentKey] = roomId;
  const nextOffice: VirtualOfficeState = {
    ...curOffice,
    manualAgentAssignments: nextManual,
    structureVersion: curOffice.structureVersion + 1,
  };
  return {
    ...state,
    ...syncOfficeStatePatch(state, nextOffice),
  };
}

export function assignProductWorkAreaAction(
  state: GameState,
  params: {
    sourceType: 'product' | 'project';
    targetId: string;
    roomId: string;
    customLabel?: string;
  }
): ActionResult {
  const curOffice = getTargetOffice(state);
  const canonicalTitle =
    params.sourceType === 'product'
      ? state.productRegistry.find((p) => p.productId === params.targetId)?.title
      : state.studioProjects.find((p) => p.id === params.targetId)?.title;
  if (!canonicalTitle) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? 'Không tìm thấy Sản phẩm hoặc Dự án hợp lệ để gắn khu làm việc.'
          : 'Canonical product or project not found.',
    };
  }
  const res = assignProductWorkArea(curOffice, {
    ...params,
    title: canonicalTitle,
    simEpochMs: state.gameClock.simEpochMs,
  });
  if (!res.ok) return { state, error: translateOfficeError(res.error, state.locale) };
  return {
    state: {
      ...state,
      ...syncOfficeStatePatch(state, res.nextOffice),
    },
  };
}

export function removeProductWorkAreaAction(
  state: GameState,
  areaId: string
): GameState {
  const curOffice = getTargetOffice(state);
  const nextOffice = removeProductWorkArea(curOffice, areaId);
  return {
    ...state,
    ...syncOfficeStatePatch(state, nextOffice),
  };
}

// ---------------------------------------------------------------------------
// 9. AI COMPANY GROUP CHAT, PROPOSALS & BOSS INSTRUCTION EXECUTION ACTIONS
// ---------------------------------------------------------------------------

export function openCompanyChatAction(state: GameState, productId: string): GameState {
  const synced = syncCompanyChatWithSimulation(state);
  let chat = ensureProductChatGroup(synced, productId);
  const groupId = getChatGroupIdForProduct(productId);
  const grp = chat.groups[groupId];
  const refreshedProposals = generateProductAgentProposals(
    { ...synced, companyChat: chat },
    productId
  );

  if (grp) {
    chat = {
      ...chat,
      groups: {
        ...chat.groups,
        [groupId]: {
          ...grp,
          unreadCount: 0,
          lastReadAt: synced.gameClock.simEpochMs,
        },
      },
      proposalsByProduct: {
        ...chat.proposalsByProduct,
        [productId]: refreshedProposals,
      },
    };
  }
  return {
    ...synced,
    companyChat: chat,
  };
}

export function toggleCompanyChatAmbientAction(
  state: GameState,
  enabled: boolean
): GameState {
  const chat = normalizeCompanyChatState(state.companyChat);
  return {
    ...state,
    companyChat: {
      ...chat,
      ambientChatterEnabled: enabled,
    },
  };
}

export function dismissAgentProposalAction(
  state: GameState,
  productId: string,
  proposalId: string
): GameState {
  const chat = normalizeCompanyChatState(state.companyChat);
  const curList = chat.proposalsByProduct[productId] ?? [];
  const target = curList.find((p) => p.proposalId === proposalId);
  if (!target) return state;
  return {
    ...state,
    companyChat: {
      ...chat,
      dismissedProposalKeys: Array.from(
        new Set([...chat.dismissedProposalKeys, target.dedupKey])
      ).slice(-120),
      proposalsByProduct: {
        ...chat.proposalsByProduct,
        [productId]: curList.filter((p) => p.proposalId !== proposalId),
      },
    },
  };
}

export function submitBossChatInstructionAction(
  state: GameState,
  params: {
    productId: string;
    text: string;
    linkedProposalId?: string | null;
    confirmed?: boolean;
  },
  realNowMs = Date.now()
): ActionResult & {
  pendingConfirmation?: BossInstruction;
  needsClarification?: boolean;
} {
  const cleanText = params.text.trim();
  if (!cleanText) {
    return {
      state,
      error:
        isVietnameseLocale(state.locale)
          ? 'Hãy nhập chỉ thị trước khi gửi cho đội ngũ.'
          : 'Please enter an instruction before sending.',
    };
  }

  let curState: GameState = {
    ...state,
    companyChat: ensureProductChatGroup(state, params.productId),
  };
  const simMs = curState.gameClock.simEpochMs;
  const groupId = getChatGroupIdForProduct(params.productId);
  const isVi = isVietnameseLocale(curState.locale);

  const bossMsg = createBossChatMessage(
    curState,
    groupId,
    cleanText,
    simMs,
    params.linkedProposalId
  );
  curState = {
    ...curState,
    nextIdCounter: curState.nextIdCounter + 1,
    companyChat: appendMessagesToChatGroup(curState, groupId, [bossMsg], false),
  };

  const interp = interpretBossInstruction(
    curState,
    params.productId,
    cleanText,
    params.linkedProposalId
  );

  // 1. Ambiguous prompt -> Mia asks concise clarification with clickable options
  if (interp.needsClarification) {
    const clarifyMsg = createAgentMessage(curState, {
      groupId,
      agentId: 'agent_planner',
      messageType: 'question',
      content: isVi
        ? 'Founder muốn nhóm ưu tiên hướng nào trước: điều hướng mobile, sửa lỗi QA hay tối ưu chuyển đổi trang đích?'
        : 'Which area should we prioritize first: mobile navigation, QA stability fixes, or landing page conversion?',
      createdAt: simMs + 1,
      suffix: `clar_${curState.nextIdCounter}`,
      status: 'pending',
      clarificationOptions: interp.clarificationOptions,
    });
    return {
      state: {
        ...curState,
        nextIdCounter: curState.nextIdCounter + 1,
        companyChat: appendMessagesToChatGroup(curState, groupId, [clarifyMsg], false),
      },
      needsClarification: true,
    };
  }

  // 2. Resource / Quota / Account / Budget Check (never fake work!)
  const subs = getActiveSubscriptions(curState.aiCore);
  if (subs.length === 0 || !interp.estimate.quotaHealthy) {
    const reason =
      interp.estimate.blockingReason ??
      (isVi
        ? 'Chưa có gói AI hoặc quota phiên khả dụng để giao việc này.'
        : 'No active AI subscription or available session quota to execute this task.');
    const blockedInst: BossInstruction = {
      instructionId: `inst_${curState.nextIdCounter}`,
      groupId,
      productId: params.productId,
      playerMessageId: bossMsg.messageId,
      objective: cleanText,
      scope: interp.scope,
      assignedAgents: interp.targetAgents,
      generatedTaskIds: [],
      relatedProjectId: null,
      estimatedResources: interp.estimate,
      approvalState: 'blocked_resources',
      executionStatus: 'blocked',
      createdAt: simMs,
    };
    const blockerMsg = createAgentMessage(curState, {
      groupId,
      agentId: 'agent_ops',
      messageType: 'problem_report',
      content: isVi
        ? `Chưa thể khởi chạy tác vụ: ${reason}`
        : `Cannot dispatch task yet: ${reason}`,
      createdAt: simMs + 1,
      suffix: `blk_${curState.nextIdCounter}`,
      status: 'blocked',
    });
    const chatNow = appendMessagesToChatGroup(curState, groupId, [blockerMsg], false);
    return {
      state: {
        ...curState,
        nextIdCounter: curState.nextIdCounter + 1,
        companyChat: {
          ...chatNow,
          instructions: [...chatNow.instructions, blockedInst],
        },
      },
      error: reason,
    };
  }

  // 3. Expensive / Sensitive action confirmation check (marketing budget, major upgrades)
  if (interp.estimate.requiresApproval && !params.confirmed) {
    const pendingInst: BossInstruction = {
      instructionId: `inst_${curState.nextIdCounter}`,
      groupId,
      productId: params.productId,
      playerMessageId: bossMsg.messageId,
      objective: cleanText,
      scope: interp.scope,
      assignedAgents: interp.targetAgents,
      generatedTaskIds: [],
      relatedProjectId: null,
      estimatedResources: interp.estimate,
      approvalState: 'pending_confirmation',
      executionStatus: 'waiting_approval',
      createdAt: simMs,
    };
    const estCostText =
      interp.estimate.estimatedCostUsd > 0
        ? `~$${interp.estimate.estimatedCostUsd.toFixed(2)}`
        : isVi ? 'Trong hạn mức gói' : 'Included in plan';
    const confirmAsk = createAgentMessage(curState, {
      groupId,
      agentId: 'agent_planner',
      messageType: 'approval_request',
      content: isVi
        ? `Tác vụ này dự kiến dùng ~${Math.round(interp.estimate.estimatedTokens / 1000)}k tokens (${estCostText}) qua ${getModelDisplayName(interp.estimate.modelId, state.aiCore.models)}. Founder hãy xác nhận để nhóm thực thi.`
        : `This work will use ~${Math.round(interp.estimate.estimatedTokens / 1000)}k tokens (${estCostText}) on ${getModelDisplayName(interp.estimate.modelId, state.aiCore.models)}. Please confirm to launch execution.`,
      createdAt: simMs + 1,
      suffix: `conf_${curState.nextIdCounter}`,
      status: 'pending',
    });
    const chatNow = appendMessagesToChatGroup(curState, groupId, [confirmAsk], false);
    return {
      state: {
        ...curState,
        nextIdCounter: curState.nextIdCounter + 1,
        companyChat: {
          ...chatNow,
          instructions: [...chatNow.instructions, pendingInst],
        },
      },
      pendingConfirmation: pendingInst,
    };
  }

  // 4. Real Orchestrator Dispatch
  const { product, project, opsTeam } = resolveStudioTargetEntities(curState, params.productId);
  let relatedProjectId: string | null = project?.id ?? null;
  const generatedTaskIds: string[] = [];

  const isDevProjectScope =
    interp.scope === 'bug_fixes' ||
    interp.scope === 'ui_ux' ||
    interp.scope === 'feature_upgrade' ||
    interp.scope === 'research';

  if (isDevProjectScope) {
    // If product has no active dev project running and is delivered -> launch real Product Version Project!
    const hasRunningProject =
      project &&
      project.state !== 'completed' &&
      project.state !== 'cancelled' &&
      project.state !== 'failed';

    if (hasRunningProject) {
      // Attach directly to live scheduled activity/project without duplicating projects
      generatedTaskIds.push(`proj_focus_${project.id}_${curState.nextIdCounter}`);
      relatedProjectId = project.id;
    } else if (product) {
      const cat: UpgradeImprovementCategory[] =
        interp.scope === 'bug_fixes'
          ? ['bug_fixes']
          : interp.scope === 'ui_ux'
          ? ['ui_ux']
          : ['new_features', 'ui_ux'];
      const verRes = startProductVersionProjectAction(
        curState,
        product.productId,
        {
          scope: interp.scope === 'feature_upgrade' ? 'standard' : 'mvp',
          improvementCategories: cat,
          improvementDescription: cleanText,
          mainProblem: cleanText,
          autonomyMode: 'autonomous',
        },
        realNowMs
      );
      if (verRes.error) {
        const failMsg = createAgentMessage(curState, {
          groupId,
          agentId: 'agent_ops',
          messageType: 'problem_report',
          content: isVi
            ? `Không thể tạo bản cập nhật qua Orchestrator: ${verRes.error}`
            : `Could not launch project update via Orchestrator: ${verRes.error}`,
          createdAt: simMs + 1,
          suffix: `vererr_${curState.nextIdCounter}`,
          status: 'blocked',
        });
        return {
          state: {
            ...curState,
            companyChat: appendMessagesToChatGroup(curState, groupId, [failMsg], false),
          },
          error: verRes.error,
        };
      }
      curState = verRes.state;
      const latestProj = (curState.studioProjects ?? [])[0];
      if (latestProj) {
        relatedProjectId = latestProj.id;
        generatedTaskIds.push(latestProj.id);
      }
    } else {
      // Pre-launch studio without product or active project -> launch real MVP StudioProject
      const sub = subs[0]!;
      const modelId = interp.estimate.modelId || sub.selectedModelId || 'openai/gpt-4.1-mini';
      const launchRes = launchStudioProjectAction(
        curState,
        {
          ideaId: 'boss_chat_directive',
          title: cleanText.slice(0, 44),
          category: 'website',
          vision: cleanText,
          targetAudience: 'Studio target customers',
          mainProblem: cleanText,
          coreFeatures: [cleanText.slice(0, 60)],
          visualDirection: 'Modern clean workspace',
          priority: 'balanced',
          scope: 'mvp',
          qualityTarget: 78,
          deadlineDays: 5,
          budgetUsd: 0,
          providerId: sub.providerId,
          accountId: sub.accountId,
          subscriptionInstanceId: sub.id,
          mainModelId: modelId,
          useRouterPolicy: false,
          autonomyMode: 'autonomous',
          teamRoles: ['planner', 'designer', 'coder', 'qa'],
        },
        realNowMs
      );
      if (launchRes.error) {
        const failMsg = createAgentMessage(curState, {
          groupId,
          agentId: 'agent_ops',
          messageType: 'problem_report',
          content: isVi
            ? `Không thể khởi chạy dự án: ${launchRes.error}`
            : `Cannot start studio project: ${launchRes.error}`,
          createdAt: simMs + 1,
          suffix: `lncherr_${curState.nextIdCounter}`,
          status: 'blocked',
        });
        return {
          state: {
            ...curState,
            companyChat: appendMessagesToChatGroup(curState, groupId, [failMsg], false),
          },
          error: launchRes.error,
        };
      }
      curState = launchRes.state;
      const launchedProj = (curState.studioProjects ?? [])[0];
      if (launchedProj) {
        relatedProjectId = launchedProj.id;
        generatedTaskIds.push(launchedProj.id);
      }
    }
  } else if (product) {
    // Operational / Marketing / Conversion / Cost Audit work -> route through real ProductOperations
    if (!opsTeam) {
      const sub = subs[0]!;
      const actOps = activateProductOperationsAction(
        curState,
        {
          productId: product.productId,
          providerId: sub.providerId,
          accountId: sub.accountId,
          subscriptionInstanceId: sub.id,
          modelId: interp.estimate.modelId || sub.selectedModelId || 'openai/gpt-4.1-mini',
          autonomyMode: interp.scope === 'marketing' ? 'approval_based' : 'autonomous',
          operatingObjectives:
            interp.scope === 'marketing'
              ? ['grow_mau', 'grow_organic_traffic']
              : interp.scope === 'conversion'
              ? ['improve_conversion', 'improve_user_rating']
              : ['reduce_opex', 'improve_user_rating'],
          dailyBudget: 15,
          monthlyBudget: 180,
          spendingLimits: {
            maxAiMonthlyUsd: 60,
            maxMarketingMonthlyUsd: 90,
            maxPerCampaignUsd: 30,
            emergencyReserveUsd: 40,
          },
          enabledRoles: ['ops_manager', 'business_analytics', 'marketing_strategy', 'seo_growth', 'product_monitoring'],
        },
        realNowMs
      );
      if (!actOps.error) {
        curState = actOps.state;
        const createdTasks = (curState.productOperations?.tasks ?? []).filter(
          (t) => t.productId === product.productId
        );
        for (const t of createdTasks) generatedTaskIds.push(t.taskId);
      }
    } else {
      const cyc = triggerOperationsCycleAction(
        curState,
        opsTeam.operationsTeamId,
        'manual_trigger',
        realNowMs
      );
      if (!cyc.error) {
        curState = cyc.state;
        const recentTasks = (curState.productOperations?.tasks ?? []).filter(
          (t) => t.productId === product.productId && (t.status === 'running' || t.status === 'queued' || t.status === 'waiting_approval')
        );
        for (const t of recentTasks) generatedTaskIds.push(t.taskId);
      }
    }
  } else {
    // Operational audit requested before product launch -> Evan notes live readiness check
    generatedTaskIds.push(`prep_audit_${curState.nextIdCounter}`);
  }

  const inst: BossInstruction = {
    instructionId: `inst_${curState.nextIdCounter}`,
    groupId,
    productId: params.productId,
    playerMessageId: bossMsg.messageId,
    objective: cleanText,
    scope: interp.scope,
    assignedAgents: interp.targetAgents,
    generatedTaskIds,
    relatedProjectId,
    estimatedResources: interp.estimate,
    approvalState: params.confirmed ? 'approved' : 'auto_approved',
    executionStatus: 'running',
    createdAt: simMs,
  };

  const ackMsgs = buildBossAckMessages(curState, {
    groupId,
    productId: params.productId,
    scope: interp.scope,
    objective: cleanText,
    targetAgents: interp.targetAgents,
    createdAt: simMs,
    relatedProjectId,
    relatedTaskId: generatedTaskIds[0] ?? null,
  });

  const chatAfterAcks = appendMessagesToChatGroup(curState, groupId, ackMsgs, false);
  const nextProposals = (chatAfterAcks.proposalsByProduct[params.productId] ?? []).map((p) =>
    p.proposalId === params.linkedProposalId ? { ...p, status: 'sent' as const } : p
  );

  const finalState: GameState = syncCompanyChatWithSimulation({
    ...curState,
    nextIdCounter: curState.nextIdCounter + 1,
    companyChat: {
      ...chatAfterAcks,
      proposalsByProduct: {
        ...chatAfterAcks.proposalsByProduct,
        [params.productId]: nextProposals,
      },
      instructions: [...chatAfterAcks.instructions, inst],
    },
    activityLog: appendLog(
      curState,
      isVi
        ? `Founder gửi chỉ thị nhóm chat: "${cleanText.slice(0, 60)}"`
        : `Founder sent chat directive: "${cleanText.slice(0, 60)}"`,
      'info',
      realNowMs
    ),
  });

  return {
    state: finalState,
    toast: {
      id: `toast_boss_chat_${realNowMs}_${curState.nextIdCounter}`,
      title: isVi ? 'Đội ngũ đã nhận chỉ thị' : 'Team Received Instruction',
      detail: cleanText.slice(0, 72),
      tone: 'success',
    },
  };
}

export function setDemoEndingModalDismissedAction(
  state: GameState,
  dismissed: boolean
): GameState {
  if (!isDemoEdition()) return state;
  const prev = state.demoState ?? createInitialDemoState();
  return {
    ...state,
    demoState: {
      ...prev,
      endingModalDismissed: dismissed,
    },
  };
}

// ============================================================================
// DYNAMIC ECONOMY, MARKET RESEARCH, TAXATION, BANKING & HARD-MODE ACADEMY ACTIONS
// ============================================================================

export function startMarketResearchAction(
  state: GameState,
  params: {
    productCategoryId?: import('../core/projects/ideaCatalog').StudioIdeaCategory;
    industryId: string;
    regionId: string;
    segmentId: string;
    depth: MarketResearchDepth;
    taxonomySelection?: import('../core/economy/types').MarketTaxonomySelection;
    gameComplexity?: import('../core/economy/types').GameComplexityAssessment;
  },
  realNowMs = Date.now()
): { state: GameState; ok: boolean; error?: string; reportId?: string } {
  const diff = normalizeDifficulty(state.difficulty);
  if (diff === 'hard' && params.depth === 'deep') {
    const gate = evaluateHardModeGate(diff, state.academy, 'deep_research_interpretation');
    if (!gate.allowed) {
      return { state, ok: false, error: 'hard_academy_prerequisite_unmet' };
    }
  }
  const econ = normalizeWorldEconomyOnLoad(
    state.economy,
    diff,
    state.calendar.totalDaysElapsed
  );
  const categoryId = params.productCategoryId ?? 'website';
  const quote = calculateResearchCostAndDuration({
    industryId: params.industryId,
    regionId: params.regionId,
    segmentId: params.segmentId,
    depth: params.depth,
    difficulty: diff,
    economy: econ,
  });

  const payRes = recordCanonicalFinancialEvent({
    moneyUsd: state.money,
    ledger: state.financialLedger,
    timestampSimMs: state.gameClock.simEpochMs,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
    type: 'expense',
    category: 'market_research',
    amountUsd: quote.costUsd,
    descriptionEn: `Market Research (${categoryId} · ${params.depth}): ${params.industryId} / ${params.regionId}`,
    descriptionVi: `Nghiên cứu thị trường (${categoryId} · ${params.depth}): ${params.industryId} / ${params.regionId}`,
    source: 'manual',
    accountingClass: 'actual',
  });
  if (!payRes.ok) {
    return { state, ok: false, error: payRes.error ?? 'insufficient_funds' };
  }

  const reportId = `res_${econ.nextReportSeq}_${categoryId}_${params.industryId}_${params.regionId}`;
  const sched = scheduleActivity(state.gameClock, {
    id: `act_research_${reportId}`,
    type: 'research',
    lane: 'background',
    title: `Market Research (${categoryId} · ${params.depth})`,
    durationSimMinutes: quote.durationSimMinutes,
    payload: {
      reportId,
      productCategoryId: categoryId,
      industryId: params.industryId,
      regionId: params.regionId,
      segmentId: params.segmentId,
      depth: params.depth,
      costUsd: quote.costUsd,
      taxonomySelection: params.taxonomySelection,
      gameComplexity: params.gameComplexity,
    },
  });
  if (!sched.ok) {
    return { state, ok: false, error: sched.reason };
  }

  const marketId = makeMarketId(params.industryId, params.regionId, params.segmentId);
  const taxMods = resolveTaxonomyMarketModifiers(categoryId, params.taxonomySelection);
  const pendingReport = {
    id: reportId,
    productCategoryId: categoryId,
    industryId: params.industryId,
    regionId: params.regionId,
    segmentId: params.segmentId,
    marketId,
    depth: params.depth,
    status: 'in_progress' as const,
    startedAtSimMs: state.gameClock.simEpochMs,
    completedAtSimMs: null,
    costUsd: quote.costUsd,
    durationSimMinutes: quote.durationSimMinutes,
    tam: 0,
    sam: 0,
    estimatedSom: 0,
    activeDemandIndex: 0,
    growthTrend: 0,
    competitorSummary: [],
    pricingRangeUsd: { min: 0, median: 0, max: 0 },
    requirementsEn: [],
    requirementsVi: [],
    barriersEn: [],
    barriersVi: [],
    risksEn: [],
    risksVi: [],
    confidencePct: quote.confidencePct,
    economicEventVersion: econ.news.economicEventVersion,
    stale: false,
    estimatedPmfScore: 0,
    taxonomySelection: params.taxonomySelection,
    taxonomyScopedKey: taxMods.scopedKey,
    taxonomyPathEn: taxMods.pathEn || undefined,
    taxonomyPathVi: taxMods.pathVi || undefined,
    gameComplexity: params.gameComplexity,
  };

  return {
    ok: true,
    reportId,
    state: {
      ...state,
      money: payRes.nextMoneyUsd,
      financialLedger: payRes.nextLedger,
      gameClock: sched.clock,
      economy: {
        ...econ,
        nextReportSeq: econ.nextReportSeq + 1,
        researchReports: [pendingReport, ...econ.researchReports],
      },
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Bắt đầu nghiên cứu thị trường (${categoryId} · ${params.depth}) — Chi phí $${quote.costUsd}.`
          : `Started ${params.depth} Market Research (${categoryId}) — Cost $${quote.costUsd}.`,
        'info',
        realNowMs
      ),
    },
  };
}

export function cancelMarketResearchAction(
  state: GameState,
  reportId: string,
  realNowMs = Date.now()
): GameState {
  if (!state.economy) return state;
  const target = state.economy.researchReports.find((r) => r.id === reportId);
  if (!target || target.status !== 'in_progress') return state;
  return {
    ...state,
    gameClock: {
      ...state.gameClock,
      scheduledActivities: state.gameClock.scheduledActivities.filter(
        (a) => !(a.type === 'research' && String(a.payload?.reportId ?? '') === reportId)
      ),
    },
    economy: {
      ...state.economy,
      researchReports: state.economy.researchReports.map((r) =>
        r.id === reportId ? { ...r, status: 'cancelled' as const } : r
      ),
    },
    activityLog: appendLog(
      state,
      isVietnameseLocale(state.locale)
        ? 'Đã hủy nghiên cứu thị trường đang chạy.'
        : 'Cancelled active Market Research operation.',
      'warning',
      realNowMs
    ),
  };
}

export function confirmResearchProductNameAction(
  state: GameState,
  reportId: string,
  productName: string
): { state: GameState; ok: boolean; error?: string } {
  if (!state.economy) return { state, ok: false, error: 'no_economy' };
  const clean = productName.trim();
  if (!clean) return { state, ok: false, error: 'empty_product_name' };
  const target = state.economy.researchReports.find((r) => r.id === reportId);
  if (!target || target.status !== 'completed') {
    return { state, ok: false, error: 'report_not_completed' };
  }
  return {
    ok: true,
    state: {
      ...state,
      economy: {
        ...state.economy,
        researchReports: state.economy.researchReports.map((r) =>
          r.id === reportId ? { ...r, confirmedProductName: clean } : r
        ),
      },
    },
  };
}

export function investInMarketDevelopmentAction(
  state: GameState,
  marketId: string,
  budgetUsd: number,
  realNowMs = Date.now()
): { state: GameState; ok: boolean; error?: string; addedPotentialCustomers: number } {
  const econ = normalizeWorldEconomyOnLoad(
    state.economy,
    normalizeDifficulty(state.difficulty),
    state.calendar.totalDaysElapsed
  );
  const payRes = recordCanonicalFinancialEvent({
    moneyUsd: state.money,
    ledger: state.financialLedger,
    timestampSimMs: state.gameClock.simEpochMs,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
    type: 'expense',
    category: 'market_development',
    amountUsd: budgetUsd,
    descriptionEn: `Market development investment (${marketId})`,
    descriptionVi: `Đầu tư phát triển thị trường (${marketId})`,
    source: 'manual',
    accountingClass: 'actual',
  });
  if (!payRes.ok) {
    return {
      state,
      ok: false,
      error: payRes.error ?? 'insufficient_funds',
      addedPotentialCustomers: 0,
    };
  }
  const devRes = investInMarketDevelopment({
    economy: econ,
    marketId,
    budgetUsd,
    currentDay: state.calendar.totalDaysElapsed,
  });
  if (!devRes.ok) {
    return {
      state,
      ok: false,
      error: devRes.error,
      addedPotentialCustomers: 0,
    };
  }
  return {
    ok: true,
    addedPotentialCustomers: devRes.addedPotentialCustomers,
    state: {
      ...state,
      money: payRes.nextMoneyUsd,
      financialLedger: payRes.nextLedger,
      economy: devRes.nextEconomy,
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Đầu tư phát triển thị trường (+${devRes.addedPotentialCustomers.toLocaleString()} khách tiềm năng).`
          : `Invested in market development (+${devRes.addedPotentialCustomers.toLocaleString()} potential buyers).`,
        'success',
        realNowMs
      ),
    },
  };
}

export function setAutoTaxReserveAction(state: GameState, enabled: boolean): GameState {
  const econ = normalizeWorldEconomyOnLoad(
    state.economy,
    normalizeDifficulty(state.difficulty),
    state.calendar.totalDaysElapsed
  );
  return {
    ...state,
    economy: {
      ...econ,
      tax: {
        ...econ.tax,
        autoReserveEnabled: Boolean(enabled),
      },
    },
  };
}

export function applyForBankLoanAction(
  state: GameState,
  params: {
    bankId: BankTierId;
    productType: LoanProductType;
    principalUsd: number;
    rateType: InterestRateType;
    termMonths: number;
    collateralAssetIds?: string[];
  },
  realNowMs = Date.now()
): { state: GameState; ok: boolean; reasonEn: string; reasonVi: string; loanId?: string } {
  const diff = normalizeDifficulty(state.difficulty);
  const econ = normalizeWorldEconomyOnLoad(
    state.economy,
    diff,
    state.calendar.totalDaysElapsed
  );
  const worldStageIndex = WORLD_STAGES.findIndex((s) => s.id === state.worldStage);
  const monthlyRevenueUsd = (state.productRegistry ?? []).reduce(
    (sum, p) => sum + (p.businessMetrics?.mrrUsd ?? (p.businessMetrics?.dailyRevenue ?? 0) * 30),
    0
  );
  const decision = evaluateLoanUnderwriting({
    banking: econ.banking,
    bankId: params.bankId,
    productType: params.productType,
    requestedPrincipalUsd: params.principalUsd,
    rateType: params.rateType,
    difficulty: diff,
    worldStageIndex: Math.max(0, worldStageIndex),
    reputation: state.reputation,
    moneyUsd: state.money,
    monthlyRevenueUsd,
    taxArrearsUsd: econ.tax.outstandingTaxPayableUsd,
    collateralAssetIds: params.collateralAssetIds,
    products: state.productRegistry,
    currentDay: state.calendar.totalDaysElapsed,
  });

  if (!decision.approved) {
    return {
      state,
      ok: false,
      reasonEn: decision.reasonEn,
      reasonVi: decision.reasonVi,
    };
  }

  const orig = originateLoan({
    banking: econ.banking,
    moneyUsd: state.money,
    ledger: state.financialLedger,
    bankId: params.bankId,
    productType: params.productType,
    principalUsd: params.principalUsd,
    rateType: params.rateType,
    termMonths: params.termMonths,
    annualInterestRate: decision.offeredAnnualRate,
    bankSpreadBps: decision.bankSpreadBps,
    borrowerRiskPremiumBps: decision.borrowerRiskPremiumBps,
    collateralAssetIds: params.collateralAssetIds,
    products: state.productRegistry,
    currentDay: state.calendar.totalDaysElapsed,
    simEpochMs: state.gameClock.simEpochMs,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
  });

  if (!orig.ok || !orig.loan) {
    return {
      state,
      ok: false,
      reasonEn: decision.reasonEn,
      reasonVi: decision.reasonVi,
    };
  }

  return {
    ok: true,
    loanId: orig.loan.id,
    reasonEn: decision.reasonEn,
    reasonVi: decision.reasonVi,
    state: {
      ...state,
      money: orig.nextMoneyUsd,
      financialLedger: orig.nextLedger,
      economy: { ...econ, banking: orig.nextBanking },
      activityLog: appendLog(
        state,
        isVietnameseLocale(state.locale)
          ? `Giải ngân khoản vay $${params.principalUsd.toLocaleString()} (${params.rateType}).`
          : `Loan disbursed: $${params.principalUsd.toLocaleString()} (${params.rateType}).`,
        'success',
        realNowMs
      ),
    },
  };
}

export function repayBankLoanAction(
  state: GameState,
  loanId: string,
  paymentAmountUsd: number
): { state: GameState; ok: boolean; error?: string } {
  const econ = normalizeWorldEconomyOnLoad(
    state.economy,
    normalizeDifficulty(state.difficulty),
    state.calendar.totalDaysElapsed
  );
  const res = repayLoanPrincipal({
    banking: econ.banking,
    moneyUsd: state.money,
    ledger: state.financialLedger,
    loanId,
    paymentAmountUsd,
    currentDay: state.calendar.totalDaysElapsed,
    simEpochMs: state.gameClock.simEpochMs,
    dayKey: getSimDayKey(state.gameClock.simEpochMs),
  });
  if (!res.ok) {
    return { state, ok: false, error: res.error };
  }
  return {
    ok: true,
    state: {
      ...state,
      money: res.nextMoneyUsd,
      financialLedger: res.nextLedger,
      economy: { ...econ, banking: res.nextBanking },
    },
  };
}

export function recordAcademyVideoProgressAction(
  state: GameState,
  lessonId: string,
  watchedPct: number,
  completed: boolean
): GameState {
  const prev = state.academy.lessonProgress[lessonId];
  const clamped = Math.max(0, Math.min(1, watchedPct));
  const nextPct = Math.max(prev?.videoWatchedPct ?? 0, clamped);
  const isNowDone = completed || nextPct >= 0.85 || prev?.videoCompletedAtSimMs != null;
  return {
    ...state,
    academy: {
      ...state.academy,
      lessonProgress: {
        ...state.academy.lessonProgress,
        [lessonId]: {
          lessonId,
          viewedAtSimMs: prev?.viewedAtSimMs ?? state.gameClock.simEpochMs,
          completedAtSimMs: prev?.completedAtSimMs ?? null,
          bestScorePct: prev?.bestScorePct ?? 0,
          videoWatchedPct: nextPct,
          videoCompletedAtSimMs:
            prev?.videoCompletedAtSimMs ?? (isNowDone ? state.gameClock.simEpochMs : null),
        },
      },
    },
  };
}

export function recordGlossaryVideoWatchedAction(
  state: GameState,
  conceptKey: string
): GameState {
  const prev = state.academy.watchedGlossaryVideoIds ?? [];
  if (prev.includes(conceptKey)) return state;
  return {
    ...state,
    academy: {
      ...state.academy,
      watchedGlossaryVideoIds: [...prev, conceptKey],
    },
  };
}

export function markNewsEventReadAction(state: GameState, eventId: string): GameState {
  if (!state.economy) return state;
  const prev = state.economy.news.readEventIds ?? [];
  if (prev.includes(eventId)) return state;
  return {
    ...state,
    economy: {
      ...state.economy,
      news: {
        ...state.economy.news,
        readEventIds: [...prev, eventId],
        lastViewedNewsCenterAtSimMs: state.gameClock.simEpochMs,
      },
    },
  };
}

export function markAllNewsReadAction(state: GameState): GameState {
  if (!state.economy) return state;
  const allIds = state.economy.news.publishedEvents.map((e) => e.id);
  const merged = Array.from(new Set([...(state.economy.news.readEventIds ?? []), ...allIds]));
  return {
    ...state,
    economy: {
      ...state.economy,
      news: {
        ...state.economy.news,
        readEventIds: merged,
        lastViewedNewsCenterAtSimMs: state.gameClock.simEpochMs,
      },
    },
  };
}

export function dismissNewsNotificationAction(state: GameState, eventId: string): GameState {
  if (!state.economy) return state;
  const prev = state.economy.news.dismissedNotificationIds ?? [];
  if (prev.includes(eventId)) return state;
  return {
    ...state,
    economy: {
      ...state.economy,
      news: {
        ...state.economy.news,
        dismissedNotificationIds: [...prev, eventId],
      },
    },
  };
}

export function dismissAllNewsNotificationsAction(state: GameState): GameState {
  if (!state.economy) return state;
  const allIds = state.economy.news.publishedEvents.map((e) => e.id);
  const merged = Array.from(
    new Set([...(state.economy.news.dismissedNotificationIds ?? []), ...allIds])
  );
  return {
    ...state,
    economy: {
      ...state.economy,
      news: {
        ...state.economy.news,
        dismissedNotificationIds: merged,
      },
    },
  };
}

export function archiveAiModelAction(
  state: GameState,
  modelId: string,
  reasonEn?: string,
  reasonVi?: string
): GameState {
  if (!state.aiCore?.models?.[modelId]) return state;
  return {
    ...state,
    aiCore: archiveModelInCore(
      state.aiCore,
      modelId,
      state.calendar?.totalDaysElapsed ?? 0,
      reasonEn,
      reasonVi
    ),
  };
}

export function restoreAiModelAction(state: GameState, modelId: string): GameState {
  if (!state.aiCore?.models?.[modelId]) return state;
  return {
    ...state,
    aiCore: restoreModelInCore(state.aiCore, modelId, state.calendar?.totalDaysElapsed ?? 0),
  };
}

export function keepDeprecatedAiModelAction(state: GameState, modelId: string): GameState {
  if (!state.aiCore?.models?.[modelId]) return state;
  return {
    ...state,
    aiCore: keepDeprecatedModelInCore(state.aiCore, modelId),
  };
}



