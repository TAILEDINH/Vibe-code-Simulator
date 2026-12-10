import { BALANCE } from '../config/balance';
import {
  completeAcademyLesson,
  computeAcademyGameplayModifiers,
  createInitialAcademyState,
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
  completeOperationalTask,
  createInitialProductOperationsState,
  dispatchReadyOperationalTasks,
  planOperationsWorkflowCycle,
  resetOperationsPeriodSpendIfNeeded,
  setOperationalAgentEnabled,
  updateProductOperationsConfig,
} from '../core/operations';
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
  getDefaultMonetizationForCategory,
  registerDeliveredProductFromProject,
  rollbackProductVersionInRegistry,
  simulateProductBusinessDay,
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
  getActiveSubscriptions,
  getEarliestUpcomingQuotaResetMs,
  getEarliestUpcomingSubscriptionBillingMs,
  getEffectiveQuotaClockMs,
  getSelectableModelsForSubscription,
  processApiAutoRecharges,
  processDueSubscriptionRenewals,
  purchaseProviderSubscription,
  reconcileAllPools,
  renameAiAccount,
  renewOrUpgradeSubscription,
  selectAndExecuteRoute,
  selectModelForSubscription,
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
  ProjectSetupConfig,
  createAndStartStudioProject,
  interruptActiveStreamsForProject,
  processCompletedProjectActivity,
  progressActiveProjectTokenStreams,
  resumeWaitingProjectsOnQuotaReset,
  setProjectWaitForQuotaReset,
  submitHumanGateDecisionOnProject,
  switchProjectAccount,
  syncLiveProjectWorkspaceActivity,
} from '../core/projects';
import {
  ScheduledActivity,
  computeRealDeltaSimMinutes,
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
  getWorldStageSpec,
} from '../data/worldProgression';
import { UPGRADES_BY_ID } from '../data/upgrades';
import { DEFAULT_LOCALE, getDict, interpolate } from '../i18n';
import {
  formatCurrency,
  formatHours,
  formatWeekday,
} from '../i18n/format';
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
  SkillState,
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

export const GAME_VERSION = 13;

export interface ActionResult {
  state: GameState;
  toast?: ToastMessage;
  error?: string;
  needsModelSelection?: boolean;
  compatibleModels?: CoreModelSpec[];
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
  locale: Locale = DEFAULT_LOCALE
): GameState {
  const d = getDict(locale);
  const initLog =
    locale === 'vi'
      ? `Tuần 1, Thứ 2 (01/06/2026): Khởi đầu với ${formatCurrency(BALANCE.startingMoney, locale)}, chưa có gói AI và sắp đến hạn ${formatCurrency(235, locale)} chi phí tuần. Hãy làm việc thêm để đăng ký gói AI!`
      : `Week 1, Mon (01/06/2026): Started with ${formatCurrency(BALANCE.startingMoney, locale)}, no AI plan, and ${formatCurrency(235, locale)}/wk bills ahead. Work shifts to subscribe to AI!`;

    const gameClock = createInitialGameClock(now);
    const aiCore = createDefaultAiCoreState(gameClock.simEpochMs, 'none');
    const initialOffice = createInitialVirtualOfficeState(gameClock.simEpochMs);

    return {
    version: GAME_VERSION,
    locale,
    studioName: d.app.studioName,
    money: BALANCE.startingMoney,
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
    agentFactory: createInitialAgentFactoryState(),
    studioProjects: [],
    productRegistry: [],
    marketingCampaigns: [],
    productOperations: createInitialProductOperationsState(),
    companyChat: createInitialCompanyChatState(),
    academy: createInitialAcademyState(),
    skills: makeStarterSkills(),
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

function appendLog(
  state: GameState,
  text: string,
  tone: 'info' | 'success' | 'warning' = 'info',
  now = Date.now()
): GameState['activityLog'] {
  const entry = {
    id: `log_${now}_${state.nextIdCounter}`,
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
  const d = getDict(locale);
  return {
    ...state,
    locale,
    studioName: d.app.studioName,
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
  const pay = Math.round(job.basePay * tierBonus);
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
        state.locale === 'vi'
          ? `Nghỉ ngơi ${BALANCE.restHours} giờ (Năng lượng -> ${nextEnergy}/100).`
          : `Rested for ${BALANCE.restHours}h (Energy -> ${nextEnergy}/100).`,
        'info',
        now
      ),
    },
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

  if (hasActivePlayerActivity(state.gameClock)) {
    return {
      state,
      error:
        state.locale === 'vi'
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
  const sched = scheduleActivity(state.gameClock, {
    type: 'work_shift',
    lane: 'player',
    title: jobTitle,
    durationSimMinutes: Math.max(30, Math.round(job.hoursCost * 60)),
    payload: { jobId },
  });
  if (!sched.ok) {
    return { state, error: sched.reason };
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
      state.locale === 'vi'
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
  const pay = Math.round(job.basePay * tierBonus);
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
  const nextBase: GameState = {
    ...state,
    money: Math.round((state.money + pay) * 100) / 100,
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
        state.locale === 'vi'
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
    title: state.locale === 'vi' ? 'Nghỉ ngơi hồi sức' : 'Short Rest',
    durationSimMinutes: Math.max(30, Math.round(BALANCE.restHours * 60)),
    payload: { energyGain: BALANCE.restEnergyGain },
  });
  if (!sched.ok) return { state, error: sched.reason };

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
        state.locale === 'vi'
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
    state.locale === 'vi'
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
      title: state.locale === 'vi' ? 'Hồi phục năng lượng' : 'Energy Restored',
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
        state.locale === 'vi'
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
        state.locale === 'vi'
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

function settleSingleDayRollover(
  state: GameState,
  now: number,
  targetWeek?: number,
  targetDayOfWeek?: number,
  targetTotalDaysElapsed?: number,
  forceCrossedWeek?: boolean
): { nextState: GameState; toast: ToastMessage } {
  const d = getDict(state.locale);
  let nextMoney = state.money;
  let totalDailyNet = 0;
  let totalDailyGross = 0;

  const nextProducts: PublishedProduct[] = state.publishedProducts.map((product) => {
    const sim = simulateProductDay(
      product,
      state.skills,
      state.ownedUpgrades,
      state.studioTier
    );
    totalDailyGross += sim.dailyRevenue;
    totalDailyNet += sim.dailyNet;
    return sim.nextProduct;
  });

  const worldBonuses = getWorldGameplayBonuses(state);
  const stageRevenueScale = worldBonuses.revenueMultiplier;
  const stageHostingScale =
    worldBonuses.stageSpec.hostingCostMultiplier *
    (state.ownedUpgrades.includes('multi_region_mesh') ? 0.82 : 1);
  const ownsAutoscaler = state.ownedUpgrades.includes('cloud_autoscaler');
  const nextRegistry: ProductRecord[] = (state.productRegistry ?? []).map((prod, idx) => {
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
    const sim = simulateProductBusinessDay({
      metrics: baseMetrics,
      qualityScore: prod.qualityScore,
      knownIssuesCount: prod.knownIssues.filter((i) => !i.resolved).length,
      skills: state.skills,
      reputation: state.reputation,
      ownedAutoscaler: ownsAutoscaler,
      seed: state.nextIdCounter + idx * 31 + (targetTotalDaysElapsed ?? 1),
      publicUserRating: prod.publicUserRating ?? null,
      reviewCount: prod.totalReviewCount ?? prod.reviews?.length ?? 0,
    });
    const baseHosting = sim.nextMetrics.dailyHostingCost;
    const adjustedRevenue =
      stageRevenueScale !== 1
        ? Math.round(sim.dailyRevenue * stageRevenueScale * 100) / 100
        : sim.dailyRevenue;
    const adjustedHosting =
      stageHostingScale !== 1
        ? Math.round(baseHosting * stageHostingScale * 100) / 100
        : baseHosting;
    const netDelta =
      (adjustedRevenue - sim.dailyRevenue) + (baseHosting - adjustedHosting);
    const adjustedNetProfit = Math.round((sim.dailyNetProfit + netDelta) * 100) / 100;
    const adjustedMetrics =
      netDelta !== 0
        ? {
            ...sim.nextMetrics,
            dailyRevenue: adjustedRevenue,
            dailyHostingCost: adjustedHosting,
            dailyNetProfit: adjustedNetProfit,
            lifetimeRevenue:
              Math.round(
                (sim.nextMetrics.lifetimeRevenue + (adjustedRevenue - sim.dailyRevenue)) * 100
              ) / 100,
            netLifetimeProfit:
              Math.round((sim.nextMetrics.netLifetimeProfit + netDelta) * 100) / 100,
          }
        : sim.nextMetrics;
    totalDailyGross += adjustedRevenue;
    totalDailyNet += adjustedNetProfit;
    const withUpdatedMetrics: ProductRecord = {
      ...prod,
      activeUsers: adjustedMetrics.activeUsers,
      businessMetrics: adjustedMetrics,
    };
    return sim.nextMetrics.dailyVisitors >= 8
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
  });

  nextMoney = Math.round((nextMoney + totalDailyNet) * 100) / 100;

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
    const totalWeeklyBills = Math.round((bills.total + extraAccountsCost) * 100) / 100;

    if (nextMoney >= totalWeeklyBills) {
      nextMoney = Math.round((nextMoney - totalWeeklyBills) * 100) / 100;
      lastWeeklyExpensesPaid = totalWeeklyBills;
      weeklyQuotaRemaining = weeklyQuotaMax;
      weekSummaryText =
        state.locale === 'vi'
          ? `Bắt đầu Tuần ${week}! Đã thanh toán ${formatCurrency(totalWeeklyBills, state.locale)} chi phí tuần.`
          : `Week ${week} started! Paid ${formatCurrency(totalWeeklyBills, state.locale)} weekly bills.`;
    } else {
      const coreBills = bills.rent + bills.food + bills.internet + bills.equipment;
      nextMoney = Math.max(0, Math.round((nextMoney - coreBills) * 100) / 100);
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
          state.locale === 'vi'
            ? `Tuần ${week}: Số dư hạn hẹp nên gói AI tạm dừng sau khi trả ${formatCurrency(coreBills, state.locale)} sinh hoạt phí.`
            : `Week ${week}: Low funds paused your AI subscription after ${formatCurrency(coreBills, state.locale)} core bills.`;
      } else {
        weekSummaryText =
          state.locale === 'vi'
            ? `Tuần ${week}: Đã trả ${formatCurrency(coreBills, state.locale)} chi phí sinh hoạt.`
            : `Week ${week}: Paid ${formatCurrency(coreBills, state.locale)} living expenses.`;
      }
    }
  }

  // Daily Product Operations settlement: reset budget windows & trigger periodic/event cycles
  let nextProductOps = resetOperationsPeriodSpendIfNeeded(
    state.productOperations ?? createInitialProductOperationsState(),
    state.gameClock.simEpochMs
  );
  let opsClock = state.gameClock;
  let opsAiCore = nextAiCore;
  let opsMoney = Math.max(0, nextMoney);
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
    });
    nextProductOps = dispatched.opsState;
    opsAiCore = dispatched.aiCore;
    opsClock = dispatched.clock;
    opsMoney = dispatched.moneyUsd;
  }

  const nextStateBase: GameState = {
    ...state,
    money: Math.max(0, opsMoney),
    aiPlanId,
    weeklyQuotaMax,
    weeklyQuotaRemaining,
    lastWeeklyExpensesPaid,
    aiCore: opsAiCore,
    gameClock: opsClock,
    publishedProducts: nextProducts,
    productRegistry: nextRegistry,
    productOperations: nextProductOps,
    totalPassiveEarned:
      Math.round((state.totalPassiveEarned + Math.max(0, totalDailyGross)) * 100) /
      100,
    calendar: {
      ...state.calendar,
      week,
      dayOfWeek,
      totalDaysElapsed: targetTotalDaysElapsed ?? state.calendar.totalDaysElapsed + 1,
    },
    nextIdCounter: state.nextIdCounter + 1,
  };

  const studioTier = computeStudioTier(nextStateBase);
  const weekday = formatWeekday(dayOfWeek, state.locale);
  const totalProductCount = nextProducts.length + nextRegistry.length;
  const dailySummary =
    totalProductCount > 0
      ? state.locale === 'vi'
        ? ` Lợi nhuận sản phẩm: ${totalDailyNet >= 0 ? '+' : ''}${formatCurrency(totalDailyNet, state.locale)}.`
        : ` Product net: ${totalDailyNet >= 0 ? '+' : ''}${formatCurrency(totalDailyNet, state.locale)}.`
      : '';

  const logText =
    weekSummaryText ||
    (state.locale === 'vi'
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
    state.locale === 'vi'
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
  // Advance GameClock through tomorrow 08:00 so any in-progress scheduled tasks complete cleanly
  const curDate = new Date(state.gameClock.simEpochMs);
  const tomorrow0800Ms = Date.UTC(
    curDate.getUTCFullYear(),
    curDate.getUTCMonth(),
    curDate.getUTCDate() + 1,
    8,
    0,
    0,
    0
  );
  const deltaMin = Math.max(60, Math.round((tomorrow0800Ms - state.gameClock.simEpochMs) / 60_000));
  const ff = fastForwardGameSimulation(state, deltaMin, now);
  return {
    state: ff.state,
    toast: ff.toast,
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
        state.locale === 'vi'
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
      state.locale === 'vi'
        ? `Khởi tạo "${ideaTitle}" ở bước Lập kế hoạch sản phẩm.`
        : `Opened "${ideaTitle}" in Product Planning.`,
    ],
  };

  return {
    state: {
      ...state,
      activeProject: project,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        state.locale === 'vi'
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
          state.locale === 'vi'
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
      ? state.locale === 'vi'
        ? 'Đã xác định Yêu cầu dự án rõ ràng (+Độ rõ).'
        : 'Defined clear Project Requirements (+Clarity).'
      : state.locale === 'vi'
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
          state.locale === 'vi'
            ? `Chuyển sang Giai đoạn 2: Thiết kế UI/UX (${scopeName} với ${project.selectedModelId ?? 'Chế độ thủ công'}).`
            : `Entered Stage 2: UI/UX Design (${scopeName} with ${project.selectedModelId ?? 'Manual mode'}).`,
        ],
      },
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        state.locale === 'vi'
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
        state.locale === 'vi'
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
        state.locale === 'vi'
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
        state.locale === 'vi'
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
        state.locale === 'vi'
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
      state.locale === 'vi'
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
        state.locale === 'vi'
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
    state.locale === 'vi'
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
          state.locale === 'vi'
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

  const nextBase: GameState = {
    ...state,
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
        state.locale === 'vi'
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
        state.locale === 'vi'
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
  now = Date.now()
): ActionResult {
  const existing = (state.productRegistry ?? []).find((p) => p.productId === productId);
  if (!existing) {
    return {
      state,
      error: state.locale === 'vi' ? 'Không tìm thấy sản phẩm Studio.' : 'Product not found.',
    };
  }
  const def = getDefaultMonetizationForCategory(existing.category, monetizationModel);
  const pricingUsd =
    typeof customPricingUsd === 'number' && customPricingUsd >= 0
      ? Math.round(customPricingUsd * 100) / 100
      : def.pricingUsd;

  const baseMetrics =
    existing.businessMetrics ??
    (() => ({
      monetizationModel: def.model,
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
            monetizationModel,
            pricingUsd,
          },
        }
      : p
  );

  const msg =
    state.locale === 'vi'
      ? `Cập nhật mô hình doanh thu "${existing.title}": ${monetizationModel} ($${pricingUsd}).`
      : `Updated monetization for "${existing.title}": ${monetizationModel} ($${pricingUsd}).`;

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
      error: state.locale === 'vi' ? 'Không tìm thấy sản phẩm Studio.' : 'Product not found.',
    };
  }
  const baseRes = setProductMonetizationAction(
    state,
    productId,
    patch.monetizationModel,
    patch.pricingUsd,
    now
  );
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
  const msg =
    state.locale === 'vi'
      ? `Đã áp dụng Chiến lược Kinh doanh mới cho "${existing.title}": ${patch.monetizationModel} ($${patch.pricingUsd}).`
      : `Applied Business Strategy to "${existing.title}": ${patch.monetizationModel} ($${patch.pricingUsd}).`;

  return {
    state: {
      ...baseRes.state,
      productRegistry: nextRegistry,
      nextIdCounter: baseRes.state.nextIdCounter + 1,
      activityLog: appendLog(baseRes.state, msg, 'success', now),
    },
    toast: {
      id: `toast_bizstrat_${now}_${state.nextIdCounter}`,
      title: state.locale === 'vi' ? 'Đã áp dụng Chiến lược Kinh doanh' : 'Business Strategy Applied',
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
  now = Date.now()
): ActionResult & { campaignRecord?: MarketingCampaignRecord } {
  const d = getDict(state.locale);
  const studioProduct = (state.productRegistry ?? []).find(
    (p) => p.productId === productId
  );
  const legacyProduct = state.publishedProducts.find((p) => p.id === productId);
  if (!studioProduct && !legacyProduct) {
    return { state, error: d.errors.productNotFound };
  }
  const campaign = MARKETING_CAMPAIGNS_BY_ID[campaignId];
  if (!campaign) return { state, error: d.errors.campaignNotFound };

  const cap = getMarketingCapacitySummary(state);
  if (cap.availableSlots <= 0) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? `Đã đạt giới hạn chiến dịch song song (${cap.runningCount}/${cap.maxConcurrent}). Mở thêm gói AI hoặc chờ chiến dịch hiện tại xong.`
          : `Parallel marketing capacity reached (${cap.runningCount}/${cap.maxConcurrent} running). Add AI plans/staff capacity or wait for a running campaign.`,
    };
  }

  const alreadyRunningSame = (state.marketingCampaigns ?? []).some(
    (c) => c.productId === productId && c.defId === campaignId && c.status === 'running'
  );
  if (alreadyRunningSame) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? 'Chiến dịch này đang chạy trên sản phẩm rồi.'
          : 'This campaign type is already running for this product.',
    };
  }

  if (state.reputation < campaign.minReputation) {
    return {
      state,
      error: interpolate(d.errors.needRep, {
        rep: campaign.minReputation,
        cur: state.reputation,
      }),
    };
  }

  const hoursNeeded = aiAssisted
    ? Math.max(0.5, Math.round(campaign.hoursCost * 50) / 100)
    : campaign.hoursCost;
  const energyNeeded = aiAssisted
    ? Math.max(2, Math.round(campaign.energyCost * 0.35))
    : campaign.energyCost;

  if (!aiAssisted && state.calendar.hoursRemaining < hoursNeeded) {
    return {
      state,
      error: interpolate(d.errors.needHours, { h: hoursNeeded }),
    };
  }
  if (state.calendar.energy < energyNeeded) {
    return {
      state,
      error: interpolate(d.errors.needEnergy, {
        cur: state.calendar.energy,
        need: energyNeeded,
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

  const campTitle =
    d.catalogs.marketing[campaign.id as keyof typeof d.catalogs.marketing]?.title ??
    campaign.title;
  const targetTitle = studioProduct?.title ?? legacyProduct?.name ?? 'Product';
  const durationSimMin = Math.max(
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
    payload: { productId, campaignId, campaignRecordId: recordId, aiAssisted },
  });
  if (!sched.ok) return { state, error: sched.reason };

  const newRecord: MarketingCampaignRecord = {
    campaignId: recordId,
    defId: campaign.id,
    productId,
    campaignType: campaign.campaignType ?? campaign.id.replace(/^mkt_/, ''),
    acquisitionSource: campaign.acquisitionSource ?? 'organic',
    title: campTitle,
    targetAudience: studioProduct?.category ?? legacyProduct?.categoryLabel ?? 'General',
    campaignGoal: campaign.recommendedFor,
    assignedAgentLabel: aiAssisted ? 'AI Growth Agent' : 'Founder',
    aiAssisted,
    budget: campaign.moneyCost,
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
      acquisitionCostUsd: campaign.moneyCost,
      roiPct: 0,
    },
  };

  return {
    campaignRecord: newRecord,
    state: {
      ...state,
      money: Math.round((state.money - campaign.moneyCost) * 100) / 100,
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
        state.locale === 'vi'
          ? `Triển khai chiến dịch song song "${campTitle}" cho "${targetTitle}" (-${formatCurrency(campaign.moneyCost, state.locale)}).`
          : `Launched background marketing "${campTitle}" for "${targetTitle}" (-${formatCurrency(campaign.moneyCost, state.locale)}).`,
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
  const { nextSkills, levelUps } = grantSkills(
    state.skills,
    { business: 14, product: 6 },
    'project',
    state.locale
  );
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
    const mkt = applyMarketingCampaignToProduct({
      metrics: curMetrics,
      campaign,
      qualityScore: studioProd.qualityScore,
      knownIssuesCount: studioProd.knownIssues.filter((i) => !i.resolved).length,
      skills: nextSkills,
      reputation: state.reputation,
      seed: state.nextIdCounter + state.calendar.totalDaysElapsed * 17 + Math.round(activity.startedAtSimMs / 60_000),
      aiAssisted,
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
      state.locale === 'vi'
        ? `${campTitle} (${studioProd.title}): +${mkt.visitorsAdded} lượt truy cập, +${mkt.awarenessGain}% nhận diện (${mkt.outcomeRating})${lvNote}.`
        : `${campTitle} (${studioProd.title}): +${mkt.visitorsAdded} visitors, +${mkt.awarenessGain}% awareness (${mkt.outcomeRating})${lvNote}.`;
    return {
      nextState: {
        ...state,
        skills: nextSkills,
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
      label: state.locale === 'vi' ? 'Sửa lỗi & Tối ưu độ ổn định' : 'Bug Fixes & Stability',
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
      label: state.locale === 'vi' ? 'Bổ sung tính năng mới' : 'Feature Addition',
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
      label: state.locale === 'vi' ? 'Thiết kế lại & Nâng cấp lớn v2.0' : 'Major Redesign v2.0',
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
        state.locale === 'vi'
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
        state.locale === 'vi'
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
          state.locale === 'vi'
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
        state.locale === 'vi'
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
        state.locale === 'vi'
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
    ? `${courseTitle} (${state.locale === 'vi' ? 'Bài tập cuối' : 'Final'})`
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
    return { state, error: sched.reason };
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
        state.locale === 'vi'
          ? `Bắt đầu học (${formatHours(course.hoursPerModule, state.locale)}): ${label} — sẽ hoàn tất theo tiến trình đồng hồ.`
          : `Started study (${formatHours(course.hoursPerModule, state.locale)}): ${label} — progresses on GameClock.`,
        'info',
        now
      ),
    },
    toast: {
      id: `toast_study_start_${now}_${state.nextIdCounter}`,
      title: state.locale === 'vi' ? 'Đã lên lịch học tập' : 'Study Scheduled',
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
          state.locale === 'vi'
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
  const nextBase: GameState = {
    ...state,
    money: Math.round((state.money - upgrade.cost) * 100) / 100,
    ownedUpgrades,
    worldStage: nextWorldStage,
    nextIdCounter: state.nextIdCounter + 1,
  };
  const studioTier = computeStudioTier(nextBase);
  const locUpg = d.catalogs.upgrades[upgradeId];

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
  const evalRes = evaluateWorldStageUnlock(state, targetStageId);
  if (evalRes.alreadyUnlocked) {
    return {
      state,
      error: state.locale === 'vi' ? 'Đã mở khóa giai đoạn này.' : 'Stage already unlocked.',
    };
  }
  if (!evalRes.canUnlock) {
    const reasons =
      state.locale === 'vi' ? evalRes.unmetReasonsVi : evalRes.unmetReasonsEn;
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

  const title = state.locale === 'vi' ? targetSpec.nameVi : targetSpec.nameEn;
  const msg =
    state.locale === 'vi'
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
      error: state.locale === 'vi' ? 'Đã mở khóa giai đoạn Xưởng ảo này.' : 'Virtual stage already unlocked.',
    };
  }
  if (!evalRes.canUnlock) {
    const reasons =
      state.locale === 'vi' ? evalRes.unmetReasonsVi : evalRes.unmetReasonsEn;
    return {
      state,
      error: reasons[0] ?? 'Prerequisites not met.',
    };
  }
  const spec = getVirtualStageSpec(targetStageId);
  const title = state.locale === 'vi' ? spec.nameVi : spec.nameEn;
  const msg =
    state.locale === 'vi'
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
export function fastForwardGameSimulation(
  state: GameState,
  deltaSimMinutes: number,
  realNowMs = Date.now()
): ActionResult {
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
  let remainingMin = Math.max(0, deltaSimMinutes);
  let lastToast: ToastMessage | undefined;

  let safety = 0;
  while (remainingMin > 0.001 && safety < 400) {
    safety += 1;
    const prevView = simClockToCalendarView(cur.gameClock.simEpochMs);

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
    remainingMin = Math.max(0, remainingMin - chunkMin);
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
      aiCore: billingRes.nextCore,
      clock: resumedOnReset.nextClock,
      quotaNowMs: stepQuotaNow,
      skills: cur.skills,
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

    cur = {
      ...cur,
      money: Math.max(
        0,
        Math.round((billingRes.nextMoney - streamedStep.paygCostDeltaUsd) * 100) / 100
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
    for (const ev of billingRes.events) {
      const msg =
        ev.outcome === 'renewed'
          ? cur.locale === 'vi'
            ? `Gia hạn hàng tháng "${ev.accountName}" (-${formatCurrency(ev.amount, cur.locale)}).`
            : `Monthly subscription renewed: "${ev.accountName}" (-${formatCurrency(ev.amount, cur.locale)}).`
          : ev.outcome === 'expired_auto_renew_off'
          ? cur.locale === 'vi'
            ? `Gói tháng "${ev.accountName}" đã hết hạn (đã tắt tự động gia hạn).`
            : `Monthly subscription "${ev.accountName}" expired (auto-renew disabled).`
          : cur.locale === 'vi'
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
            ? cur.locale === 'vi'
              ? 'Gia hạn Gói AI Hàng tháng'
              : 'Monthly AI Plan Renewed'
            : cur.locale === 'vi'
            ? 'Gói AI Hết hạn / Cần Gia hạn'
            : 'AI Subscription Expired / Renewal Required',
        detail: msg,
        tone: ev.outcome === 'renewed' ? 'info' : 'warning',
      };
    }
    if (resumedOnReset.resumedProjectIds.length > 0) {
      const resumeMsg =
        cur.locale === 'vi'
          ? `${resumedOnReset.resumedProjectIds.length} dự án chờ hạn mức đã tự động tiếp tục từ checkpoint.`
          : `${resumedOnReset.resumedProjectIds.length} quota-paused project(s) automatically resumed from checkpoint.`;
      cur = {
        ...cur,
        nextIdCounter: cur.nextIdCounter + 1,
        activityLog: appendLog(cur, resumeMsg, 'info', realNowMs),
      };
      lastToast = {
        id: `toast_resume_${realNowMs}_${cur.nextIdCounter}`,
        title:
          cur.locale === 'vi'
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
        });
        cur = {
          ...cur,
          money: opsDone.moneyUsd,
          productOperations: opsDone.opsState,
          productRegistry: opsDone.products,
          aiCore: opsDone.aiCore,
          gameClock: opsDone.clock,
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
        // 1) Check if this activity belongs to a Multi-Project HITL Orchestrator project
        const projStep = processCompletedProjectActivity({
          projects: prevProjects,
          aiCore: cur.aiCore,
          clock: cur.gameClock,
          activity: act,
          quotaNowMs: stepQuotaNow,
          skills: cur.skills,
          academy: computeAcademyGameplayModifiers(cur.academy, cur.skills),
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

          cur = {
            ...cur,
            money: autoRecharged.nextMoney,
            studioProjects: projStep.nextProjects,
            aiCore: autoRecharged.nextCore,
            gameClock: projStep.nextClock,
            academy: nextAcademy,
          };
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
            const nextMoney = Math.round((cur.money + rew.rewardMoney) * 100) / 100;
            const summaryMsg =
              cur.locale === 'vi'
                ? `Hợp đồng AI "${rew.title}" hoàn tất! Doanh thu +${formatCurrency(rew.rewardMoney, cur.locale)}`
                : `AI Contract "${rew.title}" completed! Revenue +${formatCurrency(rew.rewardMoney, cur.locale)}`;
            cur = {
              ...cur,
              money: nextMoney,
              reputation: cur.reputation + 2,
              nextIdCounter: cur.nextIdCounter + 1,
              activityLog: appendLog(cur, summaryMsg, 'success', realNowMs),
            };
            lastToast = {
              id: `toast_contract_${realNowMs}_${cur.nextIdCounter}`,
              title: cur.locale === 'vi' ? 'Hoàn thành Hợp đồng AI Factory!' : 'AI Contract Delivered!',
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

  return { state: cur, toast: lastToast };
}

export function tickGameSimulation(
  state: GameState,
  realNowMs = Date.now()
): ActionResult {
  const deltaMin = computeRealDeltaSimMinutes(state.gameClock, realNowMs);
  if (deltaMin <= 0.01) {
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
      : { nextProjects: projects, nextClock: state.gameClock, resumedProjectIds: [] as string[] };

    const hasInProgress = resumed.nextClock.scheduledActivities.some(
      (a) => a.status === 'in_progress'
    );
    const synced =
      hasInProgress && resumed.nextProjects.length > 0
        ? syncLiveProjectWorkspaceActivity(resumed.nextProjects, resumed.nextClock)
        : resumed.nextProjects;

    return {
      state:
        billing.nextCore === state.aiCore &&
        billing.nextMoney === state.money &&
        resumed.resumedProjectIds.length === 0 &&
        synced === projects
          ? state
          : {
              ...state,
              money: billing.nextMoney,
              aiCore: billing.nextCore,
              studioProjects: synced,
              gameClock: { ...resumed.nextClock, lastRealTickMs: realNowMs },
            },
    };
  }
  return fastForwardGameSimulation(state, deltaMin, realNowMs);
}

export function setGameClockSpeed(
  state: GameState,
  speed: GameSpeedMultiplier,
  realNowMs = Date.now()
): GameState {
  return {
    ...state,
    gameClock: setClockSpeed(state.gameClock, speed, realNowMs),
  };
}

export function toggleGamePause(
  state: GameState,
  realNowMs = Date.now()
): GameState {
  return {
    ...state,
    gameClock: toggleClockPause(state.gameClock, realNowMs),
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
        state.locale === 'vi'
          ? 'Đã đạt số lượng khe tài khoản AI tối đa.'
          : 'Maximum AI account slots reached.',
    };
  }
  if (state.money < res.cost) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? `Cần ${formatCurrency(res.cost, state.locale)} để mở rộng lên ${res.newCapacity} khe tài khoản AI.`
          : `Need ${formatCurrency(res.cost, state.locale)} to expand to ${res.newCapacity} AI account slots.`,
    };
  }
  const msg =
    state.locale === 'vi'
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
      title: state.locale === 'vi' ? `Đã mở ${res.newCapacity} khe Tài khoản AI` : `${res.newCapacity} Account Slots Unlocked`,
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
          ? state.locale === 'vi'
            ? 'Hết khe chứa tài khoản AI! Hãy nâng cấp thêm khe trước.'
            : 'Account slot capacity full! Upgrade account slots first.'
          : attempt.reason,
    };
  }
  if (state.money < attempt.cost) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? `Cần ${formatCurrency(attempt.cost, state.locale)} để mua tài khoản này.`
          : `Need ${formatCurrency(attempt.cost, state.locale)} to purchase this AI account.`,
    };
  }
  const msg =
    state.locale === 'vi'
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

export function removeAiAccountAction(
  state: GameState,
  accountId: string,
  now = Date.now()
): ActionResult {
  if (accountId === DEFAULT_ACCOUNT_ID) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? 'Không thể xóa tài khoản gốc mặc định (chỉ có thể tắt định tuyến).'
          : 'Cannot delete primary studio account (disable routing instead).',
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
  options?: { manualAccountId?: string | null; manualModelId?: string | null }
): GameState {
  return {
    ...state,
    aiCore: setRoutingStrategy(state.aiCore, strategy, options),
  };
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
    state.locale === 'vi'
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
          ? state.locale === 'vi'
            ? 'Hết khe chứa tài khoản AI! Hãy nâng cấp thêm khe trước.'
            : 'Account slot capacity full! Upgrade account slots first.'
          : res.reason,
    };
  }
  if (state.money < res.cost) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? `Cần ${formatCurrency(res.cost, state.locale)} để đăng ký gói ${res.subscription.planId}.`
          : `Need ${formatCurrency(res.cost, state.locale)} to purchase ${res.subscription.planId}.`,
    };
  }
  const msg =
    state.locale === 'vi'
      ? `Đã kích hoạt gói "${res.account.displayName}" (-${formatCurrency(res.cost, state.locale)}).`
      : `Activated subscription "${res.account.displayName}" (-${formatCurrency(res.cost, state.locale)}).`;
  return {
    state: {
      ...state,
      money: Math.round((state.money - res.cost) * 100) / 100,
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
  const res = selectModelForSubscription(state.aiCore, subscriptionId, modelId);
  if (!res.ok) {
    return {
      state,
      error: res.reason,
    };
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
  const worldBonuses = getWorldGameplayBonuses(state);
  const activeCount = (state.studioProjects ?? []).filter(
    (p) => p.state !== 'completed' && p.state !== 'cancelled' && p.state !== 'failed'
  ).length;
  if (activeCount >= worldBonuses.maxConcurrentProjects) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? `Không gian hiện tại (${worldBonuses.stageSpec.nameVi}) tối đa ${worldBonuses.maxConcurrentProjects} dự án song song. Hãy nâng cấp phòng/bàn làm việc để mở thêm sức chứa!`
          : `Current space (${worldBonuses.stageSpec.nameEn}) allows up to ${worldBonuses.maxConcurrentProjects} concurrent projects. Expand your workspace to increase capacity!`,
    };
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
    },
    quotaNowMs,
  });

  if (!res.ok) {
    return {
      state,
      error: res.blockers.join(', '),
    };
  }

  const msg =
    state.locale === 'vi'
      ? `Khởi tạo dự án "${res.project.title}" qua ${res.project.providerId} (${res.project.mainModelId}).`
      : `Launched studio project "${res.project.title}" via ${res.project.providerId} (${res.project.mainModelId}).`;

  const syncedState = syncCompanyChatWithSimulation({
    ...state,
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
  const res = submitHumanGateDecisionOnProject({
    projects: state.studioProjects ?? [],
    clock: state.gameClock,
    projectId,
    decisionId,
  });

  if (!res.ok) {
    return { state, error: res.error };
  }

  let nextMoney = state.money;
  let nextRep = state.reputation;
  let nextRegistry = state.productRegistry ?? [];
  let nextAcademy = state.academy ?? createInitialAcademyState();
  let logText =
    state.locale === 'vi'
      ? `Đã phê duyệt cổng quyết định (${decisionId}) cho dự án.`
      : `Submitted human gate decision (${decisionId}).`;
  let toast: ToastMessage | undefined;

  if (res.completedProject) {
    const done = res.completedProject;
    const reg = registerDeliveredProductFromProject({
      registry: nextRegistry,
      project: done,
      ledger: state.aiCore.ledger,
      deliveredAtSimMs: res.nextClock.simEpochMs,
    });
    if (!reg.ok) {
      return {
        state,
        error: reg.error ?? 'qa_failed_blocking_delivery',
      };
    }
    nextRegistry = reg.nextRegistry;
    nextAcademy = recordPracticalConceptApplication(
      nextAcademy,
      [
        'prompt_engineering',
        'context_window',
        'debugging_qa',
        ...(done.scope === 'ambitious' ? ['agent_orchestration'] : []),
      ],
      res.nextClock.simEpochMs
    );
    nextMoney = Math.round((nextMoney + done.revenueEarned) * 100) / 100;
    nextRep += done.qualityScore >= 88 ? 4 : 2;
    logText =
      state.locale === 'vi'
        ? `Bàn giao "${done.title}" (${reg.product?.version ?? 'v1.0.0'}, +${formatCurrency(done.revenueEarned, state.locale)}, Chất lượng ${done.qualityScore}/100) vào Sản phẩm của tôi.`
        : `Delivered "${done.title}" (${reg.product?.version ?? 'v1.0.0'}, +${formatCurrency(done.revenueEarned, state.locale)}, Quality ${done.qualityScore}/100) to My Products.`;
    toast = {
      id: `toast_done_proj_${realNowMs}_${state.nextIdCounter}`,
      title: state.locale === 'vi' ? 'Hoàn thành & Bàn giao Dự án!' : 'Project Delivered!',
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
      });
      nextOpsState = dispatched.opsState;
      nextOpsAiCore = dispatched.aiCore;
      nextOpsClock = dispatched.clock;
      nextOpsMoney = dispatched.moneyUsd;
    }
  }

  return {
    state: syncCompanyChatWithSimulation({
      ...state,
      money: nextOpsMoney,
      reputation: nextRep,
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
      error: state.locale === 'vi' ? 'Số tiền nạp không hợp lệ.' : 'Invalid top-up amount.',
    };
  }
  if (state.money < amt) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? `Cần ${formatCurrency(amt, state.locale)} để nạp API Prepaid Credit.`
          : `Need ${formatCurrency(amt, state.locale)} to top up API Prepaid Credits.`,
    };
  }
  const topped = topUpApiAccountCredits(state.aiCore, accountId, amt);
  if (!topped.ok) {
    return { state, error: topped.reason ?? 'topup_failed' };
  }
  const acct = topped.nextCore.accounts[accountId];
  const newBal = acct?.budget.prepaidCreditBalanceUsd ?? amt;
  const msg =
    state.locale === 'vi'
      ? `Đã nạp +${formatCurrency(amt, state.locale)} vào ${acct?.displayName ?? accountId} (Số dư API: ${formatCurrency(newBal, state.locale)}).`
      : `Added +${formatCurrency(amt, state.locale)} prepaid API credits to ${acct?.displayName ?? accountId} (Balance: ${formatCurrency(newBal, state.locale)}).`;
  return {
    state: {
      ...state,
      money: Math.round((state.money - amt) * 100) / 100,
      aiCore: topped.nextCore,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', now),
    },
    toast: {
      id: `toast_topup_${now}_${state.nextIdCounter}`,
      title: state.locale === 'vi' ? 'Nạp tín dụng API thành công' : 'API Credits Added',
      detail: msg,
      tone: 'success',
    },
  };
}

export function updateApiBillingSettingsAction(
  state: GameState,
  accountId: string,
  settings: {
    monthlyBudgetUsd?: number | null;
    autoRechargeEnabled?: boolean;
    autoRechargeThresholdUsd?: number;
    autoRechargeAmountUsd?: number;
  }
): GameState {
  return {
    ...state,
    aiCore: updateApiAccountBillingSettings(state.aiCore, accountId, settings),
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
    return { state, error: res.reason };
  }
  if (state.money < res.cost) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? `Cần ${formatCurrency(res.cost, state.locale)} để gia hạn/nâng cấp gói.`
          : `Need ${formatCurrency(res.cost, state.locale)} to renew or change plan.`,
    };
  }
  const msg =
    state.locale === 'vi'
      ? `Đã cập nhật gói ${newPlanId} (-${formatCurrency(res.cost, state.locale)}).`
      : `Updated subscription plan to ${newPlanId} (-${formatCurrency(res.cost, state.locale)}).`;
  return {
    state: {
      ...state,
      money: Math.round((state.money - res.cost) * 100) / 100,
      aiCore: res.nextCore,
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
  });

  if (!res.ok) {
    return {
      state: {
        ...state,
        aiCore: interrupted.nextAiCore,
      },
      error:
        res.error === 'model_incompatible_select_model'
          ? state.locale === 'vi'
            ? 'Tài khoản đích không hỗ trợ model hiện tại. Vui lòng chọn model tương thích.'
            : 'Target account does not support the current model. Please choose a compatible model.'
          : res.error,
      needsModelSelection: res.error === 'model_incompatible_select_model',
      compatibleModels: res.compatibleModels,
    };
  }

  const targetAcct = interrupted.nextAiCore.accounts[targetAccountId];
  const msg =
    state.locale === 'vi'
      ? `Đã chuyển dự án sang ${targetAcct?.displayName ?? targetAccountId} và tiếp tục chạy.`
      : `Switched project to ${targetAcct?.displayName ?? targetAccountId} and resumed execution.`;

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
      id: `toast_switch_acct_${realNowMs}_${state.nextIdCounter}`,
      title: targetAcct?.displayName ?? targetAccountId,
      detail: msg,
      tone: 'success',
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
    return { state, error: res.error };
  }
  const msg =
    state.locale === 'vi'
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
      title: state.locale === 'vi' ? 'Đang chờ Reset Quota' : 'Waiting for Quota Reset',
      detail: msg,
      tone: 'info',
    },
  };
}

export function unlockAiRouterAction(
  state: GameState,
  now = Date.now()
): ActionResult {
  if (state.aiCore.router?.unlocked) {
    return { state };
  }
  if (state.money < ROUTER_UNLOCK_COST) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? `Cần ${formatCurrency(ROUTER_UNLOCK_COST, state.locale)} để mở khóa AI Router tự động.`
          : `Need ${formatCurrency(ROUTER_UNLOCK_COST, state.locale)} to unlock AI Router automation.`,
    };
  }
  const msg =
    state.locale === 'vi'
      ? `Đã mở khóa Bộ định tuyến AI Router (-${formatCurrency(ROUTER_UNLOCK_COST, state.locale)}).`
      : `Unlocked Automatic AI Router (-${formatCurrency(ROUTER_UNLOCK_COST, state.locale)}).`;
  return {
    state: {
      ...state,
      money: Math.round((state.money - ROUTER_UNLOCK_COST) * 100) / 100,
      aiCore: unlockRouter(state.aiCore),
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', now),
    },
    toast: {
      id: `toast_unlock_router_${now}_${state.nextIdCounter}`,
      title: 'AI Router Unlocked',
      detail: msg,
      tone: 'success',
    },
  };
}

export function setAiRouterEnabledAction(
  state: GameState,
  enabled: boolean
): GameState {
  return {
    ...state,
    aiCore: setRouterEnabled(state.aiCore, enabled),
  };
}

export function setAiRouterFallbackOrderAction(
  state: GameState,
  fallbackOrder: string[]
): GameState {
  return {
    ...state,
    aiCore: setRouterFallbackOrder(state.aiCore, fallbackOrder),
  };
}

export function setAiRouterPreferSameProviderAction(
  state: GameState,
  prefer: boolean
): GameState {
  return {
    ...state,
    aiCore: setRouterPreferSameProvider(state.aiCore, prefer),
  };
}

export interface ProductUpgradeLaunchOptions {
  improvementCategories: UpgradeImprovementCategory[];
  improvementDescription: string;
  scope?: 'mvp' | 'standard' | 'ambitious';
  priority?: 'speed' | 'balanced' | 'quality';
  qualityTarget?: number;
  deadlineDays?: number;
  budgetUsd?: number;
  accountId?: string;
  subscriptionInstanceId?: string;
  mainModelId?: string;
  autonomyMode?: 'manual' | 'balanced' | 'autonomous';
  newFeaturesToAdd?: string[];
}

export function startProductVersionProjectAction(
  state: GameState,
  productId: string,
  setupOverrides: Partial<ProjectSetupConfig> & Partial<ProductUpgradeLaunchOptions> = {},
  realNowMs = Date.now()
): ActionResult & { product?: ProductRecord } {
  const product = (state.productRegistry ?? []).find((p) => p.productId === productId);
  if (!product) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? 'Không tìm thấy sản phẩm trong danh bạ Sản phẩm.'
          : 'Product not found in Product Registry.',
    };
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

  if (!targetSub) {
    return {
      state,
      error:
        state.locale === 'vi'
          ? 'Cần có ít nhất 1 gói AI đang hoạt động để phát hành bản cập nhật mới.'
          : 'Need an active AI subscription to build a product update.',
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

  const improvementCategories: UpgradeImprovementCategory[] =
    setupOverrides.improvementCategories && setupOverrides.improvementCategories.length > 0
      ? setupOverrides.improvementCategories
      : product.knownIssues.length > 0
      ? ['bug_fixes']
      : ['new_features', 'ui_ux'];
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
    scope: setupOverrides.scope ?? 'mvp',
    qualityTarget:
      setupOverrides.qualityTarget ?? Math.min(98, Math.max(82, product.qualityScore + 5)),
    deadlineDays: setupOverrides.deadlineDays ?? 6,
    budgetUsd: setupOverrides.budgetUsd ?? 6,
    providerId: setupOverrides.providerId ?? targetSub.providerId,
    accountId: setupOverrides.accountId ?? targetSub.accountId,
    subscriptionInstanceId: targetSub.id,
    mainModelId: chosenModel,
    useRouterPolicy:
      setupOverrides.useRouterPolicy ??
      Boolean(state.aiCore.router?.unlocked && state.aiCore.router?.enabled),
    autonomyMode: setupOverrides.autonomyMode ?? prevProject?.autonomyMode ?? 'balanced',
    teamRoles: setupOverrides.teamRoles ??
      prevProject?.teamRoles ?? ['planner', 'designer', 'coder', 'qa'],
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
    academy: computeAcademyGameplayModifiers(state.academy, state.skills),
  };

  const launchRes = launchStudioProjectAction(state, setup, realNowMs);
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
        state.locale === 'vi'
          ? 'Không tìm thấy phiên bản cần khôi phục.'
          : 'Target version snapshot not found for rollback.',
    };
  }
  const prod = res.nextRegistry.find((p) => p.productId === productId);
  const msg =
    state.locale === 'vi'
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
    state.locale === 'vi'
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
      title: state.locale === 'vi' ? 'Đã lưu trữ sản phẩm' : 'Product Archived',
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
} {
  const res = submitAcademyAnswer({
    academy: state.academy ?? createInitialAcademyState(),
    skills: state.skills,
    questionId,
    submittedAnswer,
    simEpochMs: state.gameClock.simEpochMs,
  });

  const msg = res.evaluation.isCorrect
    ? state.locale === 'vi'
      ? `Trả lời đúng bài tập Học viện AI (+${res.xpAwarded} XP).`
      : `Answered AI Academy challenge correctly (+${res.xpAwarded} XP).`
    : state.locale === 'vi'
    ? `Hoàn thành câu luyện tập Học viện AI (+${res.xpAwarded} XP). Xem phân tích để ôn lại!`
    : `Reviewed AI Academy question (+${res.xpAwarded} XP). Check feedback to reinforce!`;

  return {
    state: {
      ...state,
      academy: res.nextAcademy,
      skills: res.nextSkills,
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
    toast: {
      id: `toast_acad_${realNowMs}_${state.nextIdCounter}`,
      title: res.evaluation.isCorrect
        ? state.locale === 'vi'
          ? 'Chính xác!'
          : 'Correct!'
        : state.locale === 'vi'
        ? 'Cần ôn lại thêm'
        : 'Needs Review',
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

export function completeAcademyLessonAction(
  state: GameState,
  lessonId: string
): GameState {
  const curAcademy = state.academy ?? createInitialAcademyState();
  const res = completeAcademyLesson(
    curAcademy,
    lessonId,
    state.gameClock.simEpochMs
  );
  if (!res.newlyCompleted) return state;
  return {
    ...state,
    academy: res.nextAcademy,
  };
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
  const product = (state.productRegistry ?? []).find((p) => p.productId === config.productId);
  const act = activateProductOperationsTeam({
    opsState: state.productOperations ?? createInitialProductOperationsState(),
    product,
    aiCore: state.aiCore,
    config,
    simEpochMs: state.gameClock.simEpochMs,
  });
  if (!act.ok) {
    return { state, error: act.reason };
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
  });

  const msg =
    state.locale === 'vi'
      ? `Đã kích hoạt Đội Vận hành AI cho "${product!.title}" (${config.autonomyMode}).`
      : `Activated AI Operations Team for "${product!.title}" (${config.autonomyMode}).`;

  return {
    state: {
      ...state,
      money: dispatched.moneyUsd,
      productOperations: dispatched.opsState,
      aiCore: dispatched.aiCore,
      gameClock: dispatched.clock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(state, msg, 'success', realNowMs),
    },
    toast: {
      id: `toast_ops_init_${realNowMs}_${state.nextIdCounter}`,
      title: state.locale === 'vi' ? 'Đã bật Vận hành Sản phẩm AI' : 'Product Operations Active',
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
  const curOps = state.productOperations ?? createInitialProductOperationsState();
  const nextOps = updateProductOperationsConfig(curOps, teamId, patch);
  const team = nextOps.teams.find((t) => t.operationsTeamId === teamId);
  if (!team) return { state };

  let nextMoney = state.money;
  let nextClock = state.gameClock;
  let nextAiCore = state.aiCore;
  let dispatchedOps = nextOps;

  if (team.status === 'active') {
    const quotaNowMs = getEffectiveQuotaClockMs(nextAiCore, nextClock.simEpochMs, realNowMs);
    const dispatched = dispatchReadyOperationalTasks({
      opsState: nextOps,
      products: state.productRegistry ?? [],
      aiCore: nextAiCore,
      clock: nextClock,
      moneyUsd: nextMoney,
      simEpochMs: nextClock.simEpochMs,
      quotaNowMs,
    });
    dispatchedOps = dispatched.opsState;
    nextAiCore = dispatched.aiCore;
    nextClock = dispatched.clock;
    nextMoney = dispatched.moneyUsd;
  }

  return {
    state: {
      ...state,
      money: nextMoney,
      productOperations: dispatchedOps,
      aiCore: nextAiCore,
      gameClock: nextClock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        state.locale === 'vi'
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
  const curOps = state.productOperations ?? createInitialProductOperationsState();
  const team = curOps.teams.find((t) => t.operationsTeamId === teamId);
  if (!team) return { state, error: 'operations_team_not_found' };
  const product = (state.productRegistry ?? []).find((p) => p.productId === team.productId);
  if (!product) return { state, error: 'product_not_found' };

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
  });

  return {
    state: syncCompanyChatWithSimulation({
      ...state,
      money: dispatched.moneyUsd,
      productOperations: dispatched.opsState,
      aiCore: dispatched.aiCore,
      gameClock: dispatched.clock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        state.locale === 'vi'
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
  const curOps = state.productOperations ?? createInitialProductOperationsState();
  const target = curOps.tasks.find((t) => t.taskId === taskId);
  if (!target) return { state, error: 'ops_task_not_found' };

  const requeued: ProductOperationsState = {
    ...curOps,
    tasks: curOps.tasks.map((t) =>
      t.taskId === taskId ? { ...t, status: 'queued' as const, blockerReason: undefined } : t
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
  });

  const updatedTask = dispatched.opsState.tasks.find((t) => t.taskId === taskId);
  if (
    updatedTask?.status === 'blocked_budget' ||
    updatedTask?.status === 'blocked_quota'
  ) {
    return {
      state: {
        ...state,
        productOperations: dispatched.opsState,
        activityLog: appendLog(
          state,
          `Approved task "${target.titleEn}" blocked: ${updatedTask.blockerReason}`,
          'warning',
          realNowMs
        ),
      },
      error: updatedTask.blockerReason,
    };
  }

  return {
    state: syncCompanyChatWithSimulation({
      ...state,
      money: dispatched.moneyUsd,
      productOperations: dispatched.opsState,
      aiCore: dispatched.aiCore,
      gameClock: dispatched.clock,
      nextIdCounter: state.nextIdCounter + 1,
      activityLog: appendLog(
        state,
        state.locale === 'vi'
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
        state.locale === 'vi'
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
  const isVi = locale === 'vi';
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
  return map[error] ?? error;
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
  if (!created.ok) return { state, error: created.error };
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
  const deptName = state.locale === 'vi' ? req?.nameVi : req?.nameEn;
  const msg =
    state.locale === 'vi'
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
      title: state.locale === 'vi' ? 'Đã chỉnh kích thước phòng' : 'Room Resized',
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
  const itemName = spec ? (state.locale === 'vi' ? spec.nameVi : spec.nameEn) : params.itemId;
  const msg =
    state.locale === 'vi'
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
      title: state.locale === 'vi' ? 'Đã dựng mẫu phòng' : 'Room Template Built',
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
      title: state.locale === 'vi' ? 'Mở rộng khuôn viên HQ' : 'HQ Plot Expanded',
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
        state.locale === 'vi'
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
        state.locale === 'vi'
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
  const isVi = curState.locale === 'vi';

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
        ? `Tác vụ này dự kiến dùng ~${Math.round(interp.estimate.estimatedTokens / 1000)}k tokens (${estCostText}) qua ${interp.estimate.modelId}. Founder hãy xác nhận để nhóm thực thi.`
        : `This work will use ~${Math.round(interp.estimate.estimatedTokens / 1000)}k tokens (${estCostText}) on ${interp.estimate.modelId}. Please confirm to launch execution.`,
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
          budgetUsd: 50,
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


