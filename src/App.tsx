import { isVietnameseLocale } from './i18n/locales';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Briefcase,
  Building2,
  GraduationCap,
  Laptop,
  Package,
} from 'lucide-react';
import { AiAgentsPanel } from './components/AiAgentsPanel';
import { BottomToolbar } from './components/BottomToolbar';
import { DevelopmentScreen } from './components/DevelopmentScreen';
import { GameWindowModal } from './components/GameWindowModal';
import { OfflineModal, ResetModal, ToastStack } from './components/Modals';
import { ObjectiveTracker } from './components/ObjectiveTracker';
import { ProductsScreen } from './components/ProductsScreen';
import { ProjectActivityCenter } from './components/ProjectActivityCenter';
import { SkillAcademy } from './components/SkillAcademy';
import { StudioCanvas } from './components/StudioCanvas';
import { StudioInfraPanel } from './components/StudioInfraPanel';
import { TimeStatusHud } from './components/TimeStatusHud';
import { TopBar } from './components/TopBar';
import { BreakingNewsBanner } from './components/BreakingNewsBanner';
import { EconomyNewsModal } from './components/EconomyNewsModal';
import { FinancialLedgerModal } from './components/FinancialLedgerModal';
import { MarketBriefingWidget } from './components/MarketBriefingWidget';
import { FinancialDistressModal } from './components/FinancialDistressModal';
import { SleepConfirmModal } from './components/SleepConfirmModal';
import { GuideCenterModal } from './components/GuideCenterModal';
import { GuidedWalkthroughOverlay } from './components/GuidedWalkthroughOverlay';
import { GlossaryVideoModal } from './components/GlossaryVideoModal';
import { ContextualOnboardingHint } from './components/ContextualOnboardingHint';
import type { ConceptKey } from './components/visuals/ConceptIllustrations';
import {
  WINDOW_TO_GUIDE_TOPIC,
  dismissOnboardingHint,
  getWindowOnboardingHint,
  loadGuideProgress,
  markGuideTopicViewed,
  markWalkthroughCompleted,
  type GuideProgressState,
  type GuideTopicId,
  type WalkthroughId,
} from './core/guide';
import {
  type SuggestedResolutionAction,
  sanitizeErrorForPlayer,
} from './core/errors';
import { getChatGroupIdForProduct } from './core/chat';
import {
  type ActiveProductRoute,
  type ProductNavigationDestination,
  createActiveProductRoute,
  logProductNavigationTrace,
  resolveProductDeepLink,
} from './core/navigation/productDeepLink';
import { formatCurrency, formatSignedCurrency } from './i18n/format';
import { getFinancialDistressCopy } from './i18n/financialDistressCopy';
import { shouldAutoShowFinancialDistressWarning } from './core/finance';
import { OfficeBuildToolbar } from './components/OfficeBuildToolbar';
import { type ProductPodOption } from './components/OfficeRoomInspector';
import { BuildStudioInspector } from './components/build/BuildStudioInspector';
import { CompanyChatDrawer } from './components/CompanyChatDrawer';
import { AiFactoryHierarchyView } from './components/AiFactoryHierarchyView';
import { VirtualOfficeCanvas25D } from './office25d/VirtualOfficeCanvas25D';
import { StudioSceneState, StudioZoneKey } from './office25d/physicalTypes';
import { OfficeBuilderToolState } from './office25d/spriteTypes';
import { WorkScreen } from './components/WorkScreen';
import { simulateProductDay } from './engine/formulas';
import {
  ActionResult,
  abandonActiveProject,
  activateProductOperationsAction,
  applyBusinessStrategyAction,
  applyForBankLoanAction,
  applyOfficeTemplateAction,
  approveOperationalTaskAction,
  assignProductToIndustryAction,
  assignProductWorkAreaAction,
  assignRoomFunctionAction,
  beginDevelopmentStage,
  buyAccountSlotUpgrade,
  archiveProductRecordAction,
  buyAiMarketplaceAccount,
  buyExtraQuota,
  buyProviderSubscriptionAction,
  buyUpgrade,
  changeAiCoreTimeZone,
  completeAcademyLessonWithResultAction,
  configureProjectScope,
  createFreeformRoomAction,
  createIndustryDivisionAction,
  createInitialState,
  demolishFreeformRoomAction,
  dismissAllNewsNotificationsAction,
  dismissDailySummaryAction,
  dismissFinancialDistressWarningAction,
  dismissLearningRecommendationAction,
  dismissNewsNotificationAction,
  dismissAgentProposalAction,
  enrollCourse,
  expandBuildablePlotAction,
  advanceGameTime,
  launchClientContract,
  launchStudioProjectAction,
  markAllNewsReadAction,
  markNewsEventReadAction,
  mergeFreeformRoomsAction,
  moveOrRotateOfficeObjectAction,
  openCompanyChatAction,
  openIndustryDivisionAction,
  openProductStudioAction,
  paintRoomFloorAction,
  placeOfficeObjectAction,
  prepareDeployment,
  prepareProjectSpec,
  publishPersonalProject,
  submitBossChatInstructionAction,
  toggleCompanyChatAmbientAction,
  redoVirtualOfficeAction,
  deleteAiAccountWithReassignmentAction,
  removeAiAccountAction,
  removeOfficeObjectAction,
  removeProductWorkAreaAction,
  renameAiAccountAction,
  renameIndustryDivisionAction,
  cancelMarketResearchAction,
  confirmResearchProductNameAction,
  repayBankLoanAction,
  setAutoTaxReserveAction,
  startMarketResearchAction,
  renewOrUpgradeSubscriptionAction,
  researchIdea,
  resizeFreeformRoomAction,
  resolveIncident,
  restyleFreeformRoomAction,
  retireProduct,
  rollbackProductVersionAction,
  selectAiPlan,
  selectSubscriptionModelAction,
  setAccountPriorityAction,
  setAccountRoutingAction,
  setAiFactoryViewAction,
  setAiRouterEnabledAction,
  setAiRouterFallbackOrderAction,
  setAiRouterStrategyAction,
  setDemoEndingModalDismissedAction,
  setGameClockSpeed,
  setLocale,
  setManualAgentRoomAction,
  setProductMonetizationAction,
  setViewingMapStageAction,
  setWallEdgeFeatureAction,
  shipProductUpdate,
  splitFreeformRoomAction,
  startMarketingActivityAction,
  startPersonalProject,
  startProductVersionProjectAction,
  startRestAction,
  startWorkShiftAction,
  studyCourseModule,
  saveAcademyLessonStepAction,
  submitAcademyQuizAnswerAction,
  submitProjectHumanGateAction,
  switchActiveSpaceAction,
  cancelStudioProjectAction,
  switchProjectAccountAction,
  tickGameSimulation,
  refreshAiAccountStatusAction,
  topUpApiAccountCreditsAction,
  rejectOperationalTaskAction,
  toggleGamePause,
  toggleOperationalAgentAction,
  toggleSubscriptionAutoRenewAction,
  triggerOperationsCycleAction,
  undoVirtualOfficeAction,
  unlockAiRouterAction,
  updateApiBillingSettingsAction,
  archiveAiModelAction,
  restoreAiModelAction,
  keepDeprecatedAiModelAction,
  updateProductOperationsAction,
  upgradeVirtualStudioStageAction,
  upgradeWorldStageAction,
  waitProjectForQuotaResetAction,
  workOnProject,
} from './engine/simulation';
import type { ProductUpgradeLaunchOptions } from './engine/simulation';
import type { RoutingStrategy } from './core/ai/types';
import {
  TIME_LAPSE_STEP_INTERVAL_MS,
  cancelTimeLapseSession,
  createTimeLapseSession,
  gameClockScheduler,
  inferTimeLapseKind,
  setClockSpeed,
  shouldCommitSmoothClockTick,
  stepTimeLapseSession,
  worldTimeBus,
  type TimeLapseKind,
  type TimeLapseSession,
} from './core/clock';
import {
  BuildToolCategory,
  FloorMaterialStyle,
  OFFICE_ITEM_CATALOG,
  VirtualDepartmentId,
  WallMaterialStyle,
  applyOfficeTemplate,
  auditRoomSemantics,
  createInitialVirtualOfficeState,
  deriveVirtualOfficeWorkforce,
  getActiveProductStudio,
  normalizeAiFactoryHierarchy,
} from './core/office';
import type { ProductMonetizationModel } from './core/products';
import type { ProjectSetupConfig } from './core/projects';
import { playCue } from './engine/sound';
import { audioManager } from './core/audio/audioManager';
import type { SfxAssetId } from './core/audio/audioManifest';
import {
  clearGameState,
  flushScheduledSaveGameState,
  saveGameState,
  scheduleSaveGameState,
} from './engine/storage';
import {
  AUTOSAVE_SLOT_ID,
  ensureLegacySaveMigrated,
  getActiveSlotId,
  getMostRecentValidSave,
  loadFromSlot,
  saveToSlot,
  type SaveLoadResult,
  type SaveSlotMetadata,
} from './engine/saveManager';
import {
  applyAppSettingsToDom,
  loadAppSettings,
  saveAppSettings,
  type AppSettings,
} from './core/settings/appSettings';
import { shortcutManager, type ShortcutScope } from './core/shortcuts';
import { demoRuntimeTiming, isDemoEdition } from './core/demo';
import { DemoEndingModal } from './components/DemoEndingModal';
import { MainMenuScreen } from './components/MainMenuScreen';
import { PauseMenuModal } from './components/PauseMenuModal';
import { SaveManagerModal } from './components/SaveManagerModal';
import { SettingsModal } from './components/SettingsModal';
import {
  getDict,
  getUi,
  normalizeLocale,
  setActiveCurrency,
  subscribeActiveCurrency,
} from './i18n';
import { Locale } from './i18n/types';
import {
  AIPlanId,
  DevView,
  DistributionChannelId,
  GameState,
  OfflineSummary,
  SimSpeed,
  SkillId,
  ToastMessage,
  UpgradeId,
  VirtualStudioStageId,
  WindowId,
  WorldStageId,
} from './types/game';

export default function App() {
  const [appSettings, setAppSettings] = useState<AppSettings>(() => {
    const loaded = loadAppSettings();
    setActiveCurrency(loaded.currency);
    applyAppSettingsToDom(loaded);
    return loaded;
  });
  const [, setCurrencyVersion] = useState(0);
  useEffect(() => subscribeActiveCurrency(() => setCurrencyVersion((v) => v + 1)), []);

  // Ensure any pre-existing legacy save is non-destructively registered in multi-slot manager
  const [latestSave, setLatestSave] = useState<SaveSlotMetadata | null>(() => {
    ensureLegacySaveMigrated();
    return getMostRecentValidSave();
  });
  const [activeSlotId, setActiveSlotId] = useState<string | null>(() => getActiveSlotId());
  const [appScreen, setAppScreen] = useState<'main_menu' | 'playing'>('main_menu');
  const [menuExternalModal, setMenuExternalModal] = useState<
    'none' | 'new_game' | 'load' | 'settings' | 'credits'
  >('none');

  // In-game Pause / Save / Settings overlays
  const [pauseMenuOpen, setPauseMenuOpen] = useState(false);
  const [inGameSaveMode, setInGameSaveMode] = useState<'save' | 'load' | null>(null);
  const [inGameSettingsOpen, setInGameSettingsOpen] = useState(false);
  const [playtimeSec, setPlaytimeSec] = useState(0);

  const [state, setState] = useState<GameState>(() => {
    const base = createInitialState();
    base.locale = loadAppSettings().locale;
    base.soundEnabled = !loadAppSettings().muted;
    return base;
  });
  const [offlineSummary, setOfflineSummary] = useState<OfflineSummary | null>(null);
  const [activeWindow, setActiveWindow] = useState<WindowId | null>(null);
  const [devView, setDevView] = useState<DevView>('studio_ideas');
  const [academyFilter, setAcademyFilter] = useState<SkillId | 'all'>('all');
  const [academyConceptId, setAcademyConceptId] = useState<string | null>(null);
  const [academyOpenSeq, setAcademyOpenSeq] = useState<number>(0);
  const [academyReturnContext, setAcademyReturnContext] = useState<{
    window: 'development' | 'products';
    devView?: DevView;
    productId?: string | null;
    targetConceptId?: string | null;
  } | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [activeProductRoute, setActiveProductRoute] = useState<ActiveProductRoute | null>(null);
  const [selectedHudAccountId, setSelectedHudAccountId] = useState<string | null>(null);
  const [focusedProjectId, setFocusedProjectId] = useState<string | null>(null);
  const [officeBuildMode, setOfficeBuildMode] = useState(false);
  const [roomDebugOverlay, setRoomDebugOverlay] = useState(false);
  const [gridDebugOverlay, setGridDebugOverlay] = useState(false);
  const [urbanDebugMode, setUrbanDebugMode] = useState<'off' | 'spatial_topdown' | 'elevation'>('off');
  const [physicalOutdoorDebugMode, setPhysicalOutdoorDebugMode] = useState<'off' | 'spatial_zones' | 'grounding_collision'>('off');
  const [roomInspectorOpen, setRoomInspectorOpen] = useState(false);
  const [companyChatOpen, setCompanyChatOpen] = useState(false);
  const [pendingBossConfirm, setPendingBossConfirm] = useState<
    import('./core/chat').BossInstruction | null
  >(null);
  const [officeStatusMsg, setOfficeStatusMsg] = useState<string | null>(null);
  const [officeToolState, setOfficeToolState] = useState<OfficeBuilderToolState>({
    buildMode: false,
    activeTool: 'room',
    selectedItemId: 'desk_simple',
    selectedTemplateId: null,
    selectedFloorStyle: 'warm_oak',
    selectedWallStyle: 'glass_partition',
    previewRotationDeg: 0,
    selectedObjectId: null,
    selectedAgentKey: null,
  });
  const simSpeed: SimSpeed = state.gameClock.speedMultiplier;
  const [timeLapseSession, setTimeLapseSession] = useState<TimeLapseSession | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [economyNewsOpen, setEconomyNewsOpen] = useState(false);
  const [focusedNewsEventId, setFocusedNewsEventId] = useState<string | null>(null);
  const [manualDistressOpen, setManualDistressOpen] = useState(false);
  const [sleepModalOpen, setSleepModalOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideTopicId, setGuideTopicId] = useState<GuideTopicId>('getting_started');
  const [activeWalkthroughId, setActiveWalkthroughId] = useState<WalkthroughId | null>(null);
  const [guideProgress, setGuideProgress] = useState<GuideProgressState>(() =>
    loadGuideProgress()
  );
  const [guideVideoConcept, setGuideVideoConcept] = useState<ConceptKey | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [celebrationNonce, setCelebrationNonce] = useState(0);
  const [dailyToastFading, setDailyToastFading] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;
  const timeLapseRef = useRef<TimeLapseSession | null>(timeLapseSession);
  timeLapseRef.current = timeLapseSession;
  const handleCancelTimeLapseRef = useRef<(overrideSpeed?: SimSpeed) => void>(() => {});
  const appScreenRef = useRef(appScreen);
  appScreenRef.current = appScreen;
  const pauseMenuOpenRef = useRef(pauseMenuOpen);
  pauseMenuOpenRef.current = pauseMenuOpen;
  const inGameSaveModeRef = useRef(inGameSaveMode);
  inGameSaveModeRef.current = inGameSaveMode;
  const inGameSettingsOpenRef = useRef(inGameSettingsOpen);
  inGameSettingsOpenRef.current = inGameSettingsOpen;
  const activeWindowRef = useRef(activeWindow);
  activeWindowRef.current = activeWindow;
  const playtimeSecRef = useRef(playtimeSec);
  const activeSlotIdRef = useRef(activeSlotId);
  activeSlotIdRef.current = activeSlotId;
  const appSettingsRef = useRef(appSettings);
  appSettingsRef.current = appSettings;
  const resetOpenRef = useRef(resetOpen);
  resetOpenRef.current = resetOpen;
  const sleepModalOpenRef = useRef(sleepModalOpen);
  sleepModalOpenRef.current = sleepModalOpen;
  const guideOpenRef = useRef(guideOpen);
  guideOpenRef.current = guideOpen;
  const guideVideoConceptRef = useRef(guideVideoConcept);
  guideVideoConceptRef.current = guideVideoConcept;
  const companyChatOpenRef = useRef(companyChatOpen);
  companyChatOpenRef.current = companyChatOpen;
  const ledgerOpenRef = useRef(ledgerOpen);
  ledgerOpenRef.current = ledgerOpen;
  const officeBuildModeRef = useRef(officeBuildMode);
  officeBuildModeRef.current = officeBuildMode;
  const roomInspectorOpenRef = useRef(roomInspectorOpen);
  roomInspectorOpenRef.current = roomInspectorOpen;
  const officeToolStateRef = useRef(officeToolState);
  officeToolStateRef.current = officeToolState;
  const activeWalkthroughIdRef = useRef(activeWalkthroughId);
  activeWalkthroughIdRef.current = activeWalkthroughId;
  const offlineSummaryRef = useRef(offlineSummary);
  offlineSummaryRef.current = offlineSummary;
  const effectiveHierarchyViewRef = useRef<string>('product_studio');
  const openWindowRef = useRef<
    (win: WindowId, targetDevView?: DevView, toggleIfSame?: boolean) => void
  >(() => undefined);
  const handleOpenGuideRef = useRef<(topicId?: GuideTopicId) => void>(() => undefined);

  const d = getDict(state.locale);

  const refreshSaveSummary = useCallback(() => {
    setLatestSave(getMostRecentValidSave());
    setActiveSlotId(getActiveSlotId());
  }, []);

  const performAutosave = useCallback(
    (targetState: GameState) => {
      const targetUi = getUi(targetState.locale);
      const slot = saveToSlot(targetState, {
        slotId: AUTOSAVE_SLOT_ID,
        name: `${targetUi.common.autosavePrefix} — ${targetState.studioName}`,
        kind: 'autosave',
        playtimeSec: playtimeSecRef.current,
        mirrorLegacy: true,
      });
      setLatestSave(getMostRecentValidSave());
      setActiveSlotId(slot.id);
    },
    []
  );

  const pushToast = useCallback((toast: ToastMessage) => {
    setToasts((prev) => {
      if (
        prev.some(
          (item) =>
            item.id === toast.id ||
            (item.title === toast.title && item.detail === toast.detail)
        )
      ) {
        return prev;
      }
      return [...prev.slice(-1), toast];
    });
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== toast.id));
    }, 3600);
  }, []);

  const handleOpenGuide = useCallback(
    (topicId?: GuideTopicId) => {
      audioManager.playUi('ui_panel_open');
      setGuideTopicId(
        topicId ?? (activeWindow ? WINDOW_TO_GUIDE_TOPIC[activeWindow] : 'getting_started')
      );
      setGuideOpen(true);
    },
    [activeWindow]
  );
  handleOpenGuideRef.current = handleOpenGuide;

  const handleGuideTopicViewed = useCallback((topicId: GuideTopicId) => {
    setGuideProgress((prev) => markGuideTopicViewed(prev, topicId));
  }, []);

  const handleDismissOnboardingHint = useCallback((topicId: GuideTopicId) => {
    setGuideProgress((prev) => dismissOnboardingHint(prev, topicId));
  }, []);

  const handleStartWalkthrough = useCallback((wtId: WalkthroughId) => {
    setGuideOpen(false);
    setPauseMenuOpen(false);
    if (appScreenRef.current === 'main_menu') return;
    audioManager.playUi('ui_confirm');
    setActiveWalkthroughId(wtId);
  }, []);

  const handleCompleteWalkthrough = useCallback(
    (wtId: WalkthroughId) => {
      setActiveWalkthroughId(null);
      setGuideProgress((prev) => markWalkthroughCompleted(prev, wtId));
      audioManager.playUi('ui_confirm');
      const ui = getUi(stateRef.current.locale);
      pushToast({
        id: `wt_done_${Date.now()}`,
        title: ui.common.walkthroughDoneTitle,
        detail: ui.common.walkthroughDoneDetail,
        tone: 'success',
      });
    },
    [pushToast]
  );

  const applyActionResult = useCallback(
    (
      result: ActionResult,
      soundOnSuccess?: 'click' | 'complete' | 'levelup' | 'publish' | SfxAssetId,
      celebrate = false
    ) => {
      if (result.error) {
        audioManager.playUi('ui_error');
        const formatted =
          result.errorDetails ??
          sanitizeErrorForPlayer(result.error, result.state.locale);
        pushToast({
          id: `err_${Date.now()}`,
          title: formatted.title,
          detail: formatted.reason,
          resolution: formatted.resolution,
          actionLabel: formatted.actionLabel,
          suggestedAction: formatted.suggestedAction,
          tone: 'warning',
        });
        return false;
      }
      stateRef.current = result.state;
      setState(result.state);
      if (appScreenRef.current === 'playing') {
        scheduleSaveGameState(result.state, 400);
      }
      if (result.toast) pushToast(result.toast);
      if (soundOnSuccess && result.state.soundEnabled) {
        if (
          soundOnSuccess === 'click' ||
          soundOnSuccess === 'complete' ||
          soundOnSuccess === 'levelup' ||
          soundOnSuccess === 'publish'
        ) {
          playCue(soundOnSuccess, true);
        } else {
          audioManager.playSfx(soundOnSuccess);
        }
      }
      if (celebrate) setCelebrationNonce((n) => n + 1);
      return true;
    },
    [pushToast]
  );

  useEffect(() => {
    applyAppSettingsToDom(appSettings);
  }, [appSettings]);

  const handleQuickThemeToggle = useCallback(() => {
    audioManager.playUi('ui_click');
    const nextTheme = appSettingsRef.current.uiTheme === 'dark' ? 'light' : 'dark';
    const nextSettings = saveAppSettings({
      ...appSettingsRef.current,
      uiTheme: nextTheme,
    });
    setAppSettings(nextSettings);
  }, []);

  // Preload core menu & UI buffers once on startup
  useEffect(() => {
    audioManager.preloadCoreAudio();
  }, []);

  // Centralized scene music & ambient soundscape state machine (independent of GameClock speed)
  useEffect(() => {
    audioManager.setSceneAudio({
      screen: appScreen,
      activeSpace: state.activeSpace ?? 'physical',
      inAcademy: activeWindow === 'academy',
      paused:
        pauseMenuOpen ||
        inGameSaveMode !== null ||
        inGameSettingsOpen ||
        state.gameClock.paused,
    });
  }, [
    appScreen,
    state.activeSpace,
    activeWindow,
    pauseMenuOpen,
    inGameSaveMode,
    inGameSettingsOpen,
    state.gameClock.paused,
  ]);

  // Keep legacy mirror save updated only during active gameplay (never overwrite on Main Menu!)
  useEffect(() => {
    if (appScreen !== 'playing') return;
    scheduleSaveGameState(state);
  }, [state, appScreen]);

  // Track active playtime per second in ref (avoids 1-Hz full-App re-renders during live gameplay)
  useEffect(() => {
    if (
      appScreen !== 'playing' ||
      pauseMenuOpen ||
      inGameSaveMode !== null ||
      inGameSettingsOpen ||
      state.gameClock.paused
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      playtimeSecRef.current += 1;
    }, 1000);
    return () => window.clearInterval(timer);
  }, [appScreen, pauseMenuOpen, inGameSaveMode, inGameSettingsOpen, state.gameClock.paused]);

  // Sync displayed playtime state only when Pause Menu or Save Manager opens
  useEffect(() => {
    if (pauseMenuOpen || inGameSaveMode !== null) {
      setPlaytimeSec(playtimeSecRef.current);
    }
  }, [pauseMenuOpen, inGameSaveMode]);

  // Periodic multi-slot autosave respecting user Settings interval
  useEffect(() => {
    if (appScreen !== 'playing' || appSettings.autosaveIntervalSec <= 0) return;
    const timer = window.setInterval(() => {
      if (appScreenRef.current !== 'playing') return;
      performAutosave(stateRef.current);
    }, appSettings.autosaveIntervalSec * 1000);
    return () => window.clearInterval(timer);
  }, [appScreen, appSettings.autosaveIntervalSec, performAutosave]);

  // Durable checkpoint autosave on major milestones (day rollover, new product delivery, stage upgrade, job/project change)
  const milestoneKey = `${state.calendar.totalDaysElapsed}:${state.productRegistry.length}:${state.publishedProducts.length}:${state.studioProjects.length}:${state.worldStage}`;
  const lastMilestoneKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (appScreen !== 'playing') {
      lastMilestoneKeyRef.current = null;
      return;
    }
    if (lastMilestoneKeyRef.current === null) {
      lastMilestoneKeyRef.current = milestoneKey;
      return;
    }
    if (lastMilestoneKeyRef.current !== milestoneKey) {
      lastMilestoneKeyRef.current = milestoneKey;
      performAutosave(stateRef.current);
    }
  }, [milestoneKey, appScreen, performAutosave]);

  // Auto-dismiss day-change summary toast after ~4.5 seconds with smooth fade
  const dailySummaryKey = state.pendingDailySummary
    ? `${state.pendingDailySummary.dayNumber}_${state.pendingDailySummary.dayKey}`
    : null;
  useEffect(() => {
    if (!dailySummaryKey) {
      setDailyToastFading(false);
      return;
    }
    setDailyToastFading(false);
    const fadeTimer = window.setTimeout(() => {
      setDailyToastFading(true);
    }, 4100);
    const clearTimer = window.setTimeout(() => {
      setState((prev) => dismissDailySummaryAction(prev));
      setDailyToastFading(false);
    }, 4550);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(clearTimer);
    };
  }, [dailySummaryKey]);

  useEffect(() => {
    const flushNow = () => {
      if (appScreenRef.current !== 'playing') return;
      flushScheduledSaveGameState();
      performAutosave(stateRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushNow();
      }
    };
    window.addEventListener('beforeunload', flushNow);
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushNow);
      window.removeEventListener('pagehide', flushNow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [performAutosave]);

  // Single authoritative high-resolution GameClock subscription — smoothly commits each minute boundary
  // (~1000ms at 1x, ~500ms at 2x, ~250ms at 4x) without jumping +2m/+4m or wasting idle renders.
  useEffect(() => {
    return gameClockScheduler.subscribe((now) => {
      if (
        appScreenRef.current !== 'playing' ||
        pauseMenuOpenRef.current ||
        inGameSaveModeRef.current !== null ||
        inGameSettingsOpenRef.current ||
        timeLapseRef.current !== null
      ) {
        return;
      }
      const current = stateRef.current;
      const hasActiveProgress = current.gameClock.scheduledActivities.some(
        (a) => a.status === 'in_progress'
      );
      if (
        !shouldCommitSmoothClockTick(current.gameClock, now, {
          hasActiveProgress,
          minActiveProgressCommitMs: 250,
        })
      ) {
        return;
      }
      setState((prev) => {
        const res = tickGameSimulation(prev, now);
        stateRef.current = res.state;
        if (isDemoEdition()) {
          const activeProjs = (res.state.studioProjects ?? []).filter(
            (p) =>
              p.state !== 'completed' &&
              p.state !== 'cancelled' &&
              p.state !== 'failed'
          );
          const scheduled = res.state.gameClock.scheduledActivities;
          demoRuntimeTiming.syncTick({
            simEpochMs: res.state.gameClock.simEpochMs,
            speedMultiplier: res.state.gameClock.speedMultiplier,
            paused: res.state.gameClock.paused,
            flags: {
              playerInteracting: activeWindowRef.current !== null,
              jobRunning: scheduled.some(
                (a) => a.type === 'work_shift' && a.status === 'in_progress'
              ),
              aiExecuting: activeProjs.some(
                (p) =>
                  p.state !== 'waiting_for_resources' && p.activeGate === null
              ),
              quotaWaiting: activeProjs.some(
                (p) => p.state === 'waiting_for_resources'
              ),
              marketingRunning: scheduled.some(
                (a) => a.type === 'marketing' && a.status === 'in_progress'
              ),
              academyActive: activeWindowRef.current === 'academy',
            },
          });
        }
        if (res.toast) {
          window.setTimeout(() => pushToast(res.toast!), 0);
        }
        return res.state;
      });
    });
  }, [pushToast]);

  // Keep the centralized 60fps World Time Bus synchronized with authoritative GameClock & acceleration sessions
  useEffect(() => {
    const blockedByUiPause =
      appScreen !== 'playing' ||
      pauseMenuOpen ||
      inGameSaveMode !== null ||
      inGameSettingsOpen;
    worldTimeBus.sync({
      gameClock: {
        simEpochMs: state.gameClock.simEpochMs,
        paused: blockedByUiPause ? true : state.gameClock.paused,
        speedMultiplier: blockedByUiPause ? 0 : state.gameClock.speedMultiplier,
      },
      activeSession: blockedByUiPause ? null : timeLapseSession,
    });
  }, [
    appScreen,
    pauseMenuOpen,
    inGameSaveMode,
    inGameSettingsOpen,
    state.gameClock.simEpochMs,
    state.gameClock.paused,
    state.gameClock.speedMultiplier,
    timeLapseSession,
  ]);

  // Dedicated incremental Global World Acceleration loop (strictly transient runtime state; never persisted in GameState)
  const isTimeLapseRunning = timeLapseSession !== null;
  useEffect(() => {
    if (!isTimeLapseRunning) return;
    if (
      appScreen !== 'playing' ||
      pauseMenuOpen ||
      inGameSaveMode !== null ||
      inGameSettingsOpen
    ) {
      handleCancelTimeLapseRef.current();
      return;
    }

    let deferredCompletionToast: ToastMessage | undefined;

    const timerId = window.setInterval(() => {
      const active = timeLapseRef.current;
      if (!active) return;
      const now = Date.now();
      const latest = stateRef.current;
      const stepped = stepTimeLapseSession(latest, active, now, advanceGameTime);
      stateRef.current = stepped.nextState;
      worldTimeBus.sync({
        gameClock: stepped.nextState.gameClock,
        activeSession: stepped.completed ? null : stepped.nextSession,
      });
      setState(stepped.nextState);
      if (stepped.toast) {
        deferredCompletionToast = stepped.toast;
      }

      if (stepped.completed) {
        timeLapseRef.current = null;
        setTimeLapseSession(null);
        demoRuntimeTiming.recordInstantJump(
          active.kind === 'sleep' ? 'sleep_advance_day' : 'fast_forward',
          active.startSimEpochMs,
          stepped.nextState.gameClock.simEpochMs,
          active.kind === 'sleep'
            ? 'sleep_0800'
            : `+${Math.round(active.totalSimMinutes)}m`
        );
        if (deferredCompletionToast) {
          pushToast(deferredCompletionToast);
          deferredCompletionToast = undefined;
        }
        if (stepped.nextState.soundEnabled) {
          playCue('complete');
        }
        scheduleSaveGameState(stepped.nextState);
        if (active.kind === 'sleep') {
          performAutosave(stepped.nextState);
        }
      } else {
        timeLapseRef.current = stepped.nextSession;
        setTimeLapseSession(stepped.nextSession);
      }
    }, TIME_LAPSE_STEP_INTERVAL_MS);

    return () => {
      window.clearInterval(timerId);
    };
  }, [
    isTimeLapseRunning,
    appScreen,
    pauseMenuOpen,
    inGameSaveMode,
    inGameSettingsOpen,
    pushToast,
    performAutosave,
  ]);

  // Sync custom shortcut overrides from AppSettings into centralized shortcut manager
  useEffect(() => {
    shortcutManager.setOverrides(appSettings.keyboardShortcuts);
  }, [appSettings.keyboardShortcuts]);

  // Centralized keyboard shortcut architecture: context provider, Escape stack, and core handlers
  useEffect(() => {
    const uninstall = shortcutManager.install();

    const clearContext = shortcutManager.setContextProvider(() => {
      const scopes = new Set<ShortcutScope>(['global']);
      const curState = stateRef.current;

      if (guideOpenRef.current && !guideVideoConceptRef.current) {
        scopes.add('searchable_panel');
      }

      const demoEndingActive =
        isDemoEdition() &&
        Boolean(curState.demoState?.demoCompleted) &&
        !curState.demoState?.endingModalDismissed;

      const blockedByModal =
        pauseMenuOpenRef.current ||
        inGameSaveModeRef.current !== null ||
        inGameSettingsOpenRef.current ||
        resetOpenRef.current ||
        sleepModalOpenRef.current ||
        guideOpenRef.current ||
        guideVideoConceptRef.current !== null ||
        offlineSummaryRef.current !== null ||
        demoEndingActive;

      if (appScreenRef.current === 'playing' && !blockedByModal) {
        scopes.add('gameplay');

        const win = activeWindowRef.current;
        const overlaysClear =
          win === null &&
          !ledgerOpenRef.current &&
          !companyChatOpenRef.current &&
          !activeWalkthroughIdRef.current;

        if (overlaysClear) {
          scopes.add('world_viewport');
          if (
            (curState.activeSpace ?? 'physical') === 'virtual' &&
            officeBuildModeRef.current &&
            effectiveHierarchyViewRef.current === 'product_studio'
          ) {
            scopes.add('virtual_build');
            scopes.add('searchable_panel');
          }
        }

        if (win === 'development' && !ledgerOpenRef.current && !companyChatOpenRef.current) {
          scopes.add('project_workspace');
        }

        if (win === 'ai_agents' && !ledgerOpenRef.current && !companyChatOpenRef.current) {
          scopes.add('ai_panel');
          scopes.add('searchable_panel');
        }
      }

      return { activeScopes: scopes };
    });

    const unregisterEscape = shortcutManager.registerEscapeLayer('app_gameplay_stack', 200, () => {
      if (appScreenRef.current !== 'playing') return false;
      if (inGameSettingsOpenRef.current) return false; // SettingsModal owns Escape at priority 400
      if (inGameSaveModeRef.current !== null) {
        setInGameSaveMode(null);
        return true;
      }
      if (resetOpenRef.current) {
        setResetOpen(false);
        return true;
      }
      if (sleepModalOpenRef.current) {
        setSleepModalOpen(false);
        return true;
      }
      if (timeLapseRef.current !== null) {
        handleCancelTimeLapseRef.current();
        return true;
      }
      if (offlineSummaryRef.current !== null) {
        setOfflineSummary(null);
        return true;
      }
      if (companyChatOpenRef.current) {
        setCompanyChatOpen(false);
        return true;
      }
      if (ledgerOpenRef.current) {
        setLedgerOpen(false);
        return true;
      }
      if (activeWindowRef.current !== null) {
        setActiveProductRoute(null);
        setActiveWindow(null);
        return true;
      }
      if (officeBuildModeRef.current) {
        const tool = officeToolStateRef.current;
        if (
          tool.selectedObjectId ||
          roomInspectorOpenRef.current ||
          tool.activeTool === 'place_item' ||
          tool.activeTool === 'apply_template'
        ) {
          setRoomInspectorOpen(false);
          setOfficeToolState((prev) => ({
            ...prev,
            activeTool: 'inspect_move',
            selectedObjectId: null,
            selectedItemId: null,
          }));
          return true;
        }
        setOfficeBuildMode(false);
        return true;
      }
      setPauseMenuOpen((prev) => !prev);
      return true;
    });

    const cleanups: Array<() => void> = [
      shortcutManager.registerHandler('nav.guide', () => {
        if (inGameSettingsOpenRef.current || inGameSaveModeRef.current !== null) return false;
        if (guideVideoConceptRef.current) {
          setGuideVideoConcept(null);
          return true;
        }
        if (guideOpenRef.current) {
          audioManager.playUi('ui_panel_close');
          setGuideOpen(false);
          return true;
        }
        handleOpenGuideRef.current();
        return true;
      }),
      shortcutManager.registerHandler('nav.settings', () => {
        if (appScreenRef.current !== 'playing') return false;
        if (inGameSettingsOpenRef.current) return false;
        audioManager.playUi('ui_panel_open');
        setPauseMenuOpen(false);
        setInGameSettingsOpen(true);
        return true;
      }),
      shortcutManager.registerHandler('nav.finance', () => {
        audioManager.playUi(ledgerOpenRef.current ? 'ui_panel_close' : 'ui_panel_open');
        setLedgerOpen((prev) => !prev);
        return true;
      }),
      shortcutManager.registerHandler('nav.open_jobs', () => {
        setLedgerOpen(false);
        setCompanyChatOpen(false);
        openWindowRef.current('work', undefined, true);
        return true;
      }),
      shortcutManager.registerHandler('nav.open_development', () => {
        setLedgerOpen(false);
        setCompanyChatOpen(false);
        openWindowRef.current('development', undefined, true);
        return true;
      }),
      shortcutManager.registerHandler('nav.open_products', () => {
        setLedgerOpen(false);
        setCompanyChatOpen(false);
        openWindowRef.current('products', undefined, true);
        return true;
      }),
      shortcutManager.registerHandler('nav.open_ai', () => {
        setLedgerOpen(false);
        setCompanyChatOpen(false);
        openWindowRef.current('ai_agents', undefined, true);
        return true;
      }),
      shortcutManager.registerHandler('nav.open_studio', () => {
        setLedgerOpen(false);
        setCompanyChatOpen(false);
        openWindowRef.current('studio', undefined, true);
        return true;
      }),
      shortcutManager.registerHandler('nav.open_academy', () => {
        setLedgerOpen(false);
        setCompanyChatOpen(false);
        openWindowRef.current('academy', undefined, true);
        return true;
      }),
      shortcutManager.registerHandler('clock.toggle_pause', () => {
        audioManager.playUi('ui_click');
        if (timeLapseRef.current !== null) {
          handleCancelTimeLapseRef.current(0);
          return true;
        }
        setState((prev) => toggleGamePause(prev));
        return true;
      }),
      shortcutManager.registerHandler('clock.speed_1x', () => {
        audioManager.playUi('ui_click');
        if (timeLapseRef.current !== null) {
          handleCancelTimeLapseRef.current(1);
          return true;
        }
        setState((prev) => setGameClockSpeed(prev, 1));
        return true;
      }),
      shortcutManager.registerHandler('clock.speed_2x', () => {
        audioManager.playUi('ui_click');
        if (timeLapseRef.current !== null) {
          handleCancelTimeLapseRef.current(2);
          return true;
        }
        setState((prev) => setGameClockSpeed(prev, 2));
        return true;
      }),
      shortcutManager.registerHandler('clock.speed_4x', () => {
        audioManager.playUi('ui_click');
        if (timeLapseRef.current !== null) {
          handleCancelTimeLapseRef.current(4);
          return true;
        }
        setState((prev) => setGameClockSpeed(prev, 4));
        return true;
      }),
      shortcutManager.registerHandler('clock.speed_slow', () => {
        audioManager.playUi('ui_click');
        if (timeLapseRef.current !== null) {
          handleCancelTimeLapseRef.current(0.5);
          return true;
        }
        setState((prev) => setGameClockSpeed(prev, 0.5));
        return true;
      }),
      shortcutManager.registerHandler('world.switch_space', () => {
        const nextSpace =
          (stateRef.current.activeSpace ?? 'physical') === 'physical' ? 'virtual' : 'physical';
        audioManager.playSfx('office_door');
        setState((prev) => switchActiveSpaceAction(prev, nextSpace));
        if (nextSpace === 'physical') {
          setOfficeBuildMode(false);
          setRoomInspectorOpen(false);
        }
        return true;
      }),
      shortcutManager.registerHandler('world.toggle_build', () => {
        if (
          (stateRef.current.activeSpace ?? 'physical') !== 'virtual' ||
          effectiveHierarchyViewRef.current !== 'product_studio'
        ) {
          return false;
        }
        const nextOpen = !officeBuildModeRef.current;
        audioManager.playUi(nextOpen ? 'ui_panel_open' : 'ui_panel_close');
        setOfficeBuildMode(nextOpen);
        if (!nextOpen) {
          setRoomInspectorOpen(false);
        }
        return true;
      }),
    ];

    return () => {
      cleanups.forEach((fn) => fn());
      unregisterEscape();
      clearContext();
      uninstall();
    };
  }, []);

  const enterLoadedSave = useCallback(
    (result: SaveLoadResult) => {
      if (!result.ok || !result.state) {
        pushToast({
          id: `load_err_${Date.now()}`,
          title: getUi(appSettingsRef.current.locale).common.saveLoadErrorTitle,
          detail: result.error || 'Could not load save.',
          tone: 'warning',
        });
        return;
      }
      const nextState: GameState = {
        ...result.state,
        locale: appSettingsRef.current.locale,
        soundEnabled: !appSettingsRef.current.muted,
      };
      stateRef.current = nextState;
      setState(nextState);
      const loadedPlaytime = result.slot?.playtimeSec ?? 0;
      playtimeSecRef.current = loadedPlaytime;
      setPlaytimeSec(loadedPlaytime);
      setActiveSlotId(result.slot?.id ?? null);
      setOfflineSummary(null);
      setActiveWindow(null);
      setOfficeBuildMode(false);
      setRoomInspectorOpen(false);
      setPauseMenuOpen(false);
      setInGameSaveMode(null);
      setInGameSettingsOpen(false);
      setAppScreen('playing');

      if (result.recoveredFromBackup) {
        pushToast({
          id: `bak_rec_${Date.now()}`,
          title:
            isVietnameseLocale(nextState.locale)
              ? 'Đã khôi phục từ bản dự phòng'
              : 'Recovered from Backup',
          detail:
            isVietnameseLocale(nextState.locale)
              ? 'Tệp chính bị lỗi nên trò chơi đã tự động khôi phục từ bản sao lưu an toàn.'
              : 'Primary save was damaged; your progress was restored from automatic backup.',
          tone: 'info',
        });
      } else if (result.migratedFromVersion) {
        pushToast({
          id: `mig_${Date.now()}`,
          title:
            isVietnameseLocale(nextState.locale)
              ? 'Đã nâng cấp bản lưu cũ'
              : 'Legacy Save Migrated',
          detail:
            isVietnameseLocale(nextState.locale)
              ? `Tiến trình v${result.migratedFromVersion} đã được chuyển đổi tương thích hoàn toàn.`
              : `Your v${result.migratedFromVersion} save was safely migrated to the latest format.`,
          tone: 'success',
        });
      }
    },
    [pushToast]
  );

  const handleContinueFromMenu = useCallback(() => {
    const latest = getMostRecentValidSave();
    if (!latest) return;
    const loaded = loadFromSlot(latest.id);
    enterLoadedSave(loaded);
  }, [enterLoadedSave]);

  const handleStartNewGame = useCallback(
    (opts: {
      studioName: string;
      slotName: string;
      startingSpeed: 0.5 | 1 | 2;
      difficulty?: 'easy' | 'normal' | 'hard';
    }) => {
      const fresh = createInitialState(
        Date.now(),
        appSettingsRef.current.locale,
        opts.difficulty ?? 'normal'
      );
      fresh.studioName = opts.studioName;
      fresh.locale = appSettingsRef.current.locale;
      fresh.soundEnabled = !appSettingsRef.current.muted;
      fresh.gameClock = setClockSpeed(fresh.gameClock, opts.startingSpeed, Date.now());
      demoRuntimeTiming.resetAndStart(
        fresh.gameClock.simEpochMs,
        fresh.gameClock.speedMultiplier
      );

      // Save into a brand-new manual slot (existing saves are preserved!)
      const createdSlot = saveToSlot(fresh, {
        name: opts.slotName,
        kind: 'manual',
        playtimeSec: 0,
        mirrorLegacy: true,
      });

      stateRef.current = fresh;
      setState(fresh);
      playtimeSecRef.current = 0;
      setPlaytimeSec(0);
      setActiveSlotId(createdSlot.id);
      setLatestSave(getMostRecentValidSave());
      setOfflineSummary(null);
      setActiveWindow(null);
      setOfficeBuildMode(false);
      setRoomInspectorOpen(false);
      setPauseMenuOpen(false);
      setInGameSaveMode(null);
      setInGameSettingsOpen(false);
      setAppScreen('playing');
    },
    []
  );

  const handleSettingsApplied = useCallback((next: AppSettings) => {
    setActiveCurrency(next.currency);
    setAppSettings(next);
    setState((prev) => ({
      ...setLocale(prev, next.locale),
      soundEnabled: !next.muted,
    }));
  }, []);

  const handleQuickLocaleToggle = useCallback((loc: Locale) => {
    const normalized = normalizeLocale(loc);
    const current = appSettingsRef.current;
    const next = saveAppSettings({
      ...current,
      locale: normalized,
      localeManuallySelected: true,
    });
    setActiveCurrency(next.currency);
    setAppSettings(next);
    setState((prev) => setLocale(prev, normalized));
  }, []);

  const handleReturnToMainMenu = useCallback(
    (saveFirst: boolean) => {
      if (saveFirst) {
        performAutosave(stateRef.current);
      }
      setPauseMenuOpen(false);
      setInGameSaveMode(null);
      setInGameSettingsOpen(false);
      setActiveWindow(null);
      setOfficeBuildMode(false);
      setRoomInspectorOpen(false);
      setCompanyChatOpen(false);
      setLedgerOpen(false);
      setManualDistressOpen(false);
      setSleepModalOpen(false);
      setResetOpen(false);
      refreshSaveSummary();
      setAppScreen('main_menu');
    },
    [performAutosave, refreshSaveSummary]
  );

  const handleExitFromPause = useCallback(
    (saveFirst: boolean) => {
      if (saveFirst) {
        performAutosave(stateRef.current);
      }
      if (typeof window !== 'undefined' && window.desktopSettings?.quitApp) {
        window.desktopSettings.quitApp();
        return;
      }
      handleReturnToMainMenu(false);
    },
    [performAutosave, handleReturnToMainMenu]
  );

  const { dailyRevenueTotal, dailyExpensesTotal } = useMemo(() => {
    let rev = 0;
    let exp = 0;
    for (const p of state.publishedProducts) {
      const sim = simulateProductDay(
        p,
        state.skills,
        state.ownedUpgrades,
        state.studioTier
      );
      rev += sim.dailyRevenue;
      exp += sim.dailyExpenses;
    }
    for (const sp of state.productRegistry ?? []) {
      if (sp.currentStatus === 'archived' || !sp.businessMetrics) continue;
      const bm = sp.businessMetrics;
      const models = bm.monetizationModels ?? [bm.monetizationModel];
      const hasRecurring =
        models.includes('subscription') ||
        models.includes('saas') ||
        models.includes('freemium');
      if (hasRecurring) {
        const recognized =
          typeof bm.dailyRecognizedRevenueUsd === 'number'
            ? bm.dailyRecognizedRevenueUsd
            : Math.round(((bm.mrrUsd ?? 0) / 30) * 100) / 100;
        const nonRecurringCash =
          (bm.adRevenueTodayUsd ?? 0) +
          (bm.oneTimeRevenueTodayUsd ?? 0) +
          (bm.b2bRevenueTodayUsd ?? 0);
        rev += recognized + nonRecurringCash;
      } else {
        rev += bm.cashCollectedTodayUsd ?? bm.dailyRevenue;
      }
      exp +=
        bm.dailyHostingCost +
        bm.dailyInfraCost +
        bm.dailyMaintenanceCost;
    }
    return {
      dailyRevenueTotal: Math.round(rev * 100) / 100,
      dailyExpensesTotal: Math.round(exp * 100) / 100,
    };
  }, [
    state.publishedProducts,
    state.productRegistry,
    state.skills,
    state.ownedUpgrades,
    state.studioTier,
  ]);

  const dailyNetEst = dailyRevenueTotal - dailyExpensesTotal;

  const lastCompletedAgent =
    state.completedProjects.length > 0
      ? state.completedProjects[0].agentId
      : 'sparky_basic';

  const ownedAccountsCount = useMemo(
    () =>
      Object.values(state.aiCore.accounts).filter(
        (a) => a.removedAt === null || a.removedAt === undefined
      ).length,
    [state.aiCore.accounts]
  );

  const effectiveHierarchy = useMemo(
    () =>
      normalizeAiFactoryHierarchy(state.aiFactory, {
        simEpochMs: state.gameClock.simEpochMs,
        fallbackOffice: state.virtualOffice,
        productRegistry: state.productRegistry,
        studioProjects: state.studioProjects,
      }),
    [
      state.aiFactory,
      state.virtualOffice,
      state.gameClock.simEpochMs,
      state.productRegistry,
      state.studioProjects,
    ]
  );
  effectiveHierarchyViewRef.current = effectiveHierarchy.activeView;

  const activeStudioRecord = useMemo(
    () => getActiveProductStudio(effectiveHierarchy),
    [effectiveHierarchy]
  );

  const effectiveVirtualOffice = useMemo(
    () =>
      activeStudioRecord?.office ??
      state.virtualOffice ??
      createInitialVirtualOfficeState(state.gameClock.simEpochMs),
    [activeStudioRecord, state.virtualOffice, state.gameClock.simEpochMs]
  );

  const virtualWorkforce = useMemo(
    () =>
      deriveVirtualOfficeWorkforce({
        office: effectiveVirtualOffice,
        studioProjects: state.studioProjects ?? [],
        scheduledActivities: state.gameClock.scheduledActivities,
        productOperations: state.productOperations,
        scopeProductId: effectiveHierarchy.activeProductId ?? undefined,
        locale: state.locale,
      }),
    [
      effectiveVirtualOffice,
      state.studioProjects,
      state.gameClock.scheduledActivities,
      state.productOperations,
      effectiveHierarchy.activeProductId,
      state.locale,
    ]
  );

  const sceneState: StudioSceneState = useMemo(() => {
    const proj = state.activeProject;
    const activeStudio = (state.studioProjects ?? []).filter(
      (p) => p.state !== 'completed' && p.state !== 'failed' && p.state !== 'cancelled'
    );
    const hasPendingHitlGate = activeStudio.some((p) => Boolean(p.activeGate));
    const hasPausedQuotaProject = activeStudio.some(
      (p) => p.state === 'waiting_for_resources'
    );
    const activeRoleSet = new Set<string>();
    activeStudio.forEach((p) => {
      if (p.state === 'planning' || p.state === 'requirements_review') activeRoleSet.add('planner');
      else if (p.state === 'research') activeRoleSet.add('researcher');
      else if (p.state === 'design' || p.state === 'design_approval') activeRoleSet.add('designer');
      else if (p.state === 'architecture_review') activeRoleSet.add('architect');
      else if (p.state === 'implementation' || p.state === 'revising' || p.state === 'milestone_review') activeRoleSet.add('coder');
      else if (p.state === 'qa' || p.state === 'qa_review') activeRoleSet.add('qa');
      else if (p.state === 'final_review') activeRoleSet.add('reviewer');
    });

    const isActivelyBuilding =
      (Boolean(proj) &&
        (proj?.stage === 'ui_ux' ||
          proj?.stage === 'development' ||
          proj?.stage === 'testing_debug')) ||
      (activeStudio.length > 0 && !hasPausedQuotaProject);

    const buildStage: StudioSceneState['buildStage'] = proj
      ? proj.stage === 'deployment'
        ? 'review'
        : isActivelyBuilding
        ? 'building'
        : 'planning'
      : activeStudio.length > 0
      ? hasPendingHitlGate
        ? 'review'
        : 'building'
      : 'idle';

    const buildProgress = proj
      ? proj.stageHoursRequired > 0
        ? proj.stageHoursDone / proj.stageHoursRequired
        : 0
      : activeStudio[0]
      ? activeStudio[0].progressPct / 100
      : 0;

    const activeShiftAct = state.gameClock.scheduledActivities.find(
      (a) => a.type === 'work_shift' && a.status === 'in_progress'
    );
    const activeWorkShift = activeShiftAct
      ? (() => {
          const jobId = String(activeShiftAct.payload?.jobId ?? '');
          const rawMode = activeShiftAct.payload?.locationMode;
          const locationMode: 'home' | 'cafe' | 'delivery' =
            rawMode === 'cafe' || rawMode === 'delivery' || rawMode === 'home'
              ? rawMode
              : jobId === 'job_cafe'
              ? 'cafe'
              : jobId === 'job_courier'
              ? 'delivery'
              : 'home';
          const span = Math.max(
            1,
            activeShiftAct.completesAtSimMs - activeShiftAct.startedAtSimMs
          );
          const progress = Math.max(
            0,
            Math.min(
              1,
              (state.gameClock.simEpochMs - activeShiftAct.startedAtSimMs) / span
            )
          );
          return {
            activityId: activeShiftAct.id,
            jobId,
            locationMode,
            title: activeShiftAct.title,
            progress,
          };
        })()
      : null;

    return {
      locale: state.locale,
      ownedUpgrades: state.ownedUpgrades,
      studioTier: state.studioTier,
      worldStage: state.worldStage ?? 'stage_0_rented_room',
      activeSpace: state.activeSpace ?? 'physical',
      virtualStudioStage: state.virtualStudioStage ?? 'virtual_stage_0_command_pod',
      viewingPhysicalStage: state.viewingPhysicalStage ?? null,
      viewingVirtualStage: state.viewingVirtualStage ?? null,
      virtualOffice: effectiveVirtualOffice,
      virtualEmployees:
        state.activeSpace === 'virtual' ? virtualWorkforce.employees : undefined,
      isBuilding: isActivelyBuilding,
      buildStage,
      buildProgress,
      isTraining: Boolean(state.activeCourse),
      activeAgentId: proj ? proj.selectedAgentId : lastCompletedAgent,
      publishedCount: state.publishedProducts.length,
      celebrationNonce,
      simSpeed,
      isPaused:
        state.gameClock.paused ||
        pauseMenuOpen ||
        inGameSaveMode !== null ||
        inGameSettingsOpen,
      activeStudioProjectsCount: activeStudio.length,
      activeAgentRoles: Array.from(activeRoleSet),
      hasPendingHitlGate,
      hasPausedQuotaProject,
      routerUnlocked: Boolean(state.aiCore.router?.unlocked),
      routerEnabled: Boolean(state.aiCore.router?.enabled),
      ownedAccountsCount,
      simEpochMs: state.gameClock.simEpochMs,
      isAccelerating: timeLapseSession !== null,
      isSleeping: timeLapseSession?.kind === 'sleep',
      activeWorkShift,
    };
  }, [
    state.locale,
    state.ownedUpgrades,
    state.studioTier,
    state.worldStage,
    state.activeSpace,
    state.virtualStudioStage,
    state.viewingPhysicalStage,
    state.viewingVirtualStage,
    effectiveVirtualOffice,
    virtualWorkforce,
    state.activeProject,
    state.studioProjects,
    state.activeCourse,
    state.publishedProducts.length,
    state.aiCore.router?.unlocked,
    state.aiCore.router?.enabled,
    ownedAccountsCount,
    lastCompletedAgent,
    celebrationNonce,
    simSpeed,
    state.gameClock.paused,
    state.gameClock.simEpochMs,
    state.gameClock.scheduledActivities,
    pauseMenuOpen,
    inGameSaveMode,
    inGameSettingsOpen,
    timeLapseSession,
  ]);

  const openWindow = useCallback(
    (win: WindowId, targetDevView?: DevView, toggleIfSame = false) => {
      if (toggleIfSame && activeWindow === win) {
        audioManager.playUi('ui_panel_close');
        setActiveWindow(null);
        return;
      }
      audioManager.playUi('ui_panel_open');
      if (win === 'development') {
        if (targetDevView) {
          setDevView(
            targetDevView === 'ideas'
              ? 'studio_ideas'
              : targetDevView === 'project'
              ? 'studio_projects'
              : targetDevView
          );
        } else {
          const hasStudioRunning = (stateRef.current.studioProjects ?? []).some(
            (p) => p.state !== 'completed' && p.state !== 'failed' && p.state !== 'cancelled'
          );
          setDevView(hasStudioRunning ? 'studio_projects' : 'studio_ideas');
        }
      }
      if (win === 'academy') {
        setAcademyFilter('all');
        setAcademyConceptId(null);
        setAcademyOpenSeq((n) => n + 1);
      }
      if (win === 'products') {
        setSelectedProductId(null);
      }
      setActiveProductRoute(null);
      setOfficeBuildMode(false);
      setActiveWindow(win);
    },
    [activeWindow]
  );
  openWindowRef.current = openWindow;

  const navigateToProductFromChat = useCallback(
    (destination: ProductNavigationDestination, requestedProductId: string) => {
      const currentState = stateRef.current;
      const groupChatId = getChatGroupIdForProduct(requestedProductId);
      const resolved = resolveProductDeepLink(currentState, {
        destination,
        productId: requestedProductId,
        origin: {
          source: 'group_chat',
          groupChatId,
          originProductId: requestedProductId,
        },
      });

      logProductNavigationTrace({
        groupChatId,
        associatedProductId: requestedProductId,
        clickedAction: destination,
        requestedDestination: destination,
        resolved,
        openedPanel: resolved.ok
          ? destination === 'business_report'
            ? 'BusinessReportModal'
            : 'ProductOverviewScreen'
          : 'none',
      });

      if (!resolved.ok || !resolved.canonicalProductId) {
        audioManager.playUi('ui_error');
        pushToast({
          id: `nav_err_${Date.now()}`,
          title: getDict(currentState.locale).toasts.actionUnavailable,
          detail:
            isVietnameseLocale(currentState.locale)
              ? resolved.errorMessageVi ??
                'Không thể mở trang sản phẩm được yêu cầu.'
              : resolved.errorMessageEn ??
                'Unable to open the requested product view.',
          tone: 'warning',
        });
        return;
      }

      audioManager.playUi('ui_panel_open');
      setCompanyChatOpen(false);
      setPendingBossConfirm(null);
      setOfficeBuildMode(false);
      setActiveProductRoute((prev) =>
        createActiveProductRoute(resolved, prev?.nonce ?? 0)
      );
      setSelectedProductId(
        resolved.productKind === 'published_legacy'
          ? resolved.canonicalProductId
          : null
      );
      setActiveWindow('products');
    },
    [pushToast]
  );

  const returnToOriginGroupChat = useCallback((originProductId: string) => {
    audioManager.playUi('ui_panel_close');
    setActiveWindow(null);
    setActiveProductRoute(null);
    setSelectedProductId(null);
    setOfficeBuildMode(false);
    setState((prev) => {
      let next = prev;
      const currentActiveProd = prev.aiFactory?.activeProductId;
      const inProductStudio =
        prev.activeSpace === 'virtual' &&
        prev.aiFactory?.activeView === 'product_studio' &&
        currentActiveProd === originProductId;

      if (!inProductStudio && originProductId && originProductId !== 'studio_flagship_hq') {
        const regProd = (prev.productRegistry ?? []).find(
          (p) => p.productId === originProductId
        );
        const proj = (prev.studioProjects ?? []).find(
          (p) => p.id === originProductId
        );
        if (regProd || proj) {
          next = openProductStudioAction(next, {
            productId: originProductId,
            sourceType: regProd ? 'product' : 'project',
            category: regProd?.productType ?? proj?.category,
          });
        }
      }
      return openCompanyChatAction(next, originProductId);
    });
    setCompanyChatOpen(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search.includes('roomAudit=1')) {
      return;
    }
    const driver = {
      openMainMenu: (modal: 'none' | 'new_game' | 'load' | 'settings' | 'credits' = 'none') => {
        setPauseMenuOpen(false);
        setInGameSaveMode(null);
        setInGameSettingsOpen(false);
        setActiveWindow(null);
        refreshSaveSummary();
        setAppScreen('main_menu');
        setMenuExternalModal(modal);
        return { ok: true, modal };
      },
      enterGameplay: () => {
        setPauseMenuOpen(false);
        setInGameSaveMode(null);
        setInGameSettingsOpen(false);
        setAppScreen('playing');
        return { ok: true };
      },
      openPauseMenu: () => {
        setAppScreen('playing');
        setActiveWindow(null);
        setInGameSaveMode(null);
        setInGameSettingsOpen(false);
        setPauseMenuOpen(true);
        return { ok: true };
      },
      openInGameSaveManager: (mode: 'save' | 'load' = 'save') => {
        setAppScreen('playing');
        setPauseMenuOpen(false);
        setInGameSettingsOpen(false);
        setInGameSaveMode(mode);
        return { ok: true, mode };
      },
      openInGameSettings: () => {
        setAppScreen('playing');
        setPauseMenuOpen(false);
        setInGameSaveMode(null);
        setInGameSettingsOpen(true);
        return { ok: true };
      },
      setFounderPose: (
        pose: { mode: string; facing?: string; gx?: number; gy?: number; seated?: boolean } | null
      ) => {
        window.dispatchEvent(new CustomEvent('physical-space-founder-pose', { detail: pose }));
        return { ok: true, pose };
      },
      setPhysicalStage: (stageId: WorldStageId, debug: boolean) => {
        setAppScreen('playing');
        setPauseMenuOpen(false);
        setRoomDebugOverlay(debug);
        setOfficeBuildMode(false);
        setActiveWindow(null);
        setState((prev) => ({
          ...prev,
          activeSpace: 'physical',
          worldStage: stageId,
          viewingPhysicalStage: null,
        }));
        return { ok: true, stageId, debug };
      },
      showStarterStudio: (debug: boolean) => {
        setAppScreen('playing');
        setPauseMenuOpen(false);
        const cur = stateRef.current;
        const starter = createInitialVirtualOfficeState(cur.gameClock.simEpochMs);
        const h = normalizeAiFactoryHierarchy(cur.aiFactory, {
          simEpochMs: cur.gameClock.simEpochMs,
          fallbackOffice: starter,
          productRegistry: cur.productRegistry,
          studioProjects: cur.studioProjects,
        });
        const activeId = h.activeProductId;
        const nextStudios = { ...h.productStudios };
        if (activeId && nextStudios[activeId]) {
          nextStudios[activeId] = { ...nextStudios[activeId]!, office: starter };
        }
        setRoomDebugOverlay(debug);
        setOfficeBuildMode(false);
        setActiveWindow(null);
        setState((prev) => ({
          ...prev,
          activeSpace: 'virtual',
          aiFactory: { ...h, activeView: 'product_studio', productStudios: nextStudios },
          virtualOffice: starter,
        }));
        const report = auditRoomSemantics(starter, starter.rooms[0]!);
        return {
          ok: true,
          roomId: report.roomId,
          roomFunction: report.roomFunction,
          isValid: report.isValid,
          score: report.score,
          workstations: report.workstations.length,
          violations: report.violations,
        };
      },
      showcaseTemplate: (templateId: string, debug: boolean) => {
        const cur = stateRef.current;
        const base = createInitialVirtualOfficeState(cur.gameClock.simEpochMs);
        const clean = {
          ...base,
          unlockedBounds: { minX: 0, minY: 0, maxX: 32, maxY: 32 },
          rooms: [],
          wallEdges: {},
          placedObjects: [],
        };
        const applied = applyOfficeTemplate(clean, {
          templateId,
          x: 9,
          y: 6,
          money: 100_000,
          simEpochMs: cur.gameClock.simEpochMs,
        });
        if (!applied.ok) {
          return { ok: false, error: applied.error };
        }
        const h = normalizeAiFactoryHierarchy(cur.aiFactory, {
          simEpochMs: cur.gameClock.simEpochMs,
          fallbackOffice: applied.nextOffice,
          productRegistry: cur.productRegistry,
          studioProjects: cur.studioProjects,
        });
        const activeId = h.activeProductId;
        const nextStudios = { ...h.productStudios };
        if (activeId && nextStudios[activeId]) {
          nextStudios[activeId] = { ...nextStudios[activeId]!, office: applied.nextOffice };
        }
        setRoomDebugOverlay(debug);
        setOfficeBuildMode(false);
        setActiveWindow(null);
        setState((prev) => ({
          ...prev,
          activeSpace: 'virtual',
          aiFactory: { ...h, activeView: 'product_studio', productStudios: nextStudios },
          virtualOffice: applied.nextOffice,
        }));
        const report = auditRoomSemantics(applied.nextOffice, applied.room);
        return {
          ok: true,
          templateId,
          roomId: report.roomId,
          roomFunction: report.roomFunction,
          isValid: report.isValid,
          score: report.score,
          workstations: report.workstations.length,
          violations: report.violations,
        };
      },
      showcaseSpatialAllOrientations: (debug: boolean) => {
        const cur = stateRef.current;
        const simMs = cur.gameClock.simEpochMs;
        const base = createInitialVirtualOfficeState(simMs);
        const room = {
          id: 'room_spatial_showcase',
          departmentId: 'general' as const,
          customName: 'Spatial Calibration Showcase',
          x: 8,
          y: 5,
          width: 8,
          height: 6,
          floorStyle: 'warm_oak' as const,
          wallStyle: 'glass_partition' as const,
          accentColor: '#0f766e',
          unlockedAtSimMs: simMs,
        };
        const wallEdges: Record<string, 'wall' | 'window' | 'door' | 'open'> = {};
        for (let x = room.x; x < room.x + room.width; x++) {
          wallEdges[`H:${x},${room.y}`] = x === 9 || x === 13 ? 'window' : 'wall';
          wallEdges[`H:${x},${room.y + room.height}`] = x === 12 ? 'door' : 'wall';
        }
        for (let y = room.y; y < room.y + room.height; y++) {
          wallEdges[`V:${room.x},${y}`] = 'wall';
          wallEdges[`V:${room.x + room.width},${y}`] = 'wall';
        }
        const placedObjects = [
          // 1. Chair in front of North desk (desk rot 90 -> chair rot 270)
          { instanceId: 'sp_d1', itemId: 'desk_simple', roomId: room.id, gridX: 9, gridY: 5, width: 1, height: 1, rotationDeg: 90 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_m1', itemId: 'pc_desktop', roomId: room.id, gridX: 9, gridY: 5, width: 1, height: 1, rotationDeg: 90 as const, placementLayer: 'desk_top' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_c1', itemId: 'chair_ergonomic', roomId: room.id, gridX: 9, gridY: 6, width: 1, height: 1, rotationDeg: 270 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          // 2. Chair behind desk (chair at (11,5) rot 90 facing SW -> desk at (11,6) rot 270 facing NE)
          { instanceId: 'sp_c2', itemId: 'chair_executive', roomId: room.id, gridX: 11, gridY: 5, width: 1, height: 1, rotationDeg: 90 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_d2', itemId: 'desk_simple', roomId: room.id, gridX: 11, gridY: 6, width: 1, height: 1, rotationDeg: 270 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_m2', itemId: 'pc_desktop', roomId: room.id, gridX: 11, gridY: 6, width: 1, height: 1, rotationDeg: 270 as const, placementLayer: 'desk_top' as const, placedAtSimMs: simMs },
          // 3. Chair left/right of 2x1 executive desk + books + ultrawide monitor
          { instanceId: 'sp_d3', itemId: 'desk_executive', roomId: room.id, gridX: 13, gridY: 5, width: 2, height: 1, rotationDeg: 0 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_m3', itemId: 'monitor_ultrawide', roomId: room.id, gridX: 13, gridY: 5, width: 1, height: 1, rotationDeg: 90 as const, placementLayer: 'desk_top' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_b3', itemId: 'desk_books', roomId: room.id, gridX: 14, gridY: 5, width: 1, height: 1, rotationDeg: 90 as const, placementLayer: 'desk_top' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_c3', itemId: 'chair_ergonomic', roomId: room.id, gridX: 13, gridY: 6, width: 1, height: 1, rotationDeg: 270 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          // 4. Bookshelf with grounded reference books on West wall
          { instanceId: 'sp_sh1', itemId: 'bookshelf_oak', roomId: room.id, gridX: 8, gridY: 6, width: 1, height: 1, rotationDeg: 0 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_bsh', itemId: 'desk_books', roomId: room.id, gridX: 8, gridY: 6, width: 1, height: 1, rotationDeg: 0 as const, placementLayer: 'desk_top' as const, placedAtSimMs: simMs },
          // 5. Sofa + Coffee table on rug (SW zone)
          { instanceId: 'sp_rug', itemId: 'rug_geometric', roomId: room.id, gridX: 9, gridY: 8, width: 2, height: 2, rotationDeg: 0 as const, placementLayer: 'rug' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_sofa', itemId: 'sofa_studio', roomId: room.id, gridX: 8, gridY: 8, width: 1, height: 2, rotationDeg: 0 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_ct', itemId: 'coffee_table', roomId: room.id, gridX: 9, gridY: 8, width: 1, height: 1, rotationDeg: 0 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          // 6. Meeting table + 4 inward chairs (SE zone)
          { instanceId: 'sp_mt', itemId: 'table_meeting', roomId: room.id, gridX: 13, gridY: 8, width: 2, height: 2, rotationDeg: 0 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_mc1', itemId: 'chair_meeting', roomId: room.id, gridX: 12, gridY: 8, width: 1, height: 1, rotationDeg: 0 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_mc2', itemId: 'chair_meeting', roomId: room.id, gridX: 12, gridY: 9, width: 1, height: 1, rotationDeg: 0 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_mc3', itemId: 'chair_meeting', roomId: room.id, gridX: 15, gridY: 8, width: 1, height: 1, rotationDeg: 180 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          { instanceId: 'sp_mc4', itemId: 'chair_meeting', roomId: room.id, gridX: 15, gridY: 9, width: 1, height: 1, rotationDeg: 180 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
          // 7. Grounded plant next to corner wall
          { instanceId: 'sp_pl', itemId: 'plant_monstera', roomId: room.id, gridX: 15, gridY: 5, width: 1, height: 1, rotationDeg: 0 as const, placementLayer: 'floor' as const, placedAtSimMs: simMs },
        ];
        const nextOffice = {
          ...base,
          unlockedBounds: { minX: 6, minY: 4, maxX: 22, maxY: 18 },
          rooms: [room],
          wallEdges,
          placedObjects,
          structureVersion: base.structureVersion + 1,
        };
        const h = normalizeAiFactoryHierarchy(cur.aiFactory, {
          simEpochMs: simMs,
          fallbackOffice: nextOffice,
          productRegistry: cur.productRegistry,
          studioProjects: cur.studioProjects,
        });
        const activeId = h.activeProductId;
        const nextStudios = { ...h.productStudios };
        if (activeId && nextStudios[activeId]) {
          nextStudios[activeId] = { ...nextStudios[activeId]!, office: nextOffice };
        }
        setRoomDebugOverlay(debug);
        setOfficeBuildMode(false);
        setActiveWindow(null);
        setState((prev) => ({
          ...prev,
          activeSpace: 'virtual',
          aiFactory: { ...h, activeView: 'product_studio', productStudios: nextStudios },
          virtualOffice: nextOffice,
        }));
        const report = auditRoomSemantics(nextOffice, room);
        return {
          ok: true,
          roomId: report.roomId,
          roomFunction: report.roomFunction,
          isValid: report.isValid,
          score: report.score,
          workstations: report.workstations.length,
          violations: report.violations,
        };
      },
      setGridDebug: (enabled: boolean) => {
        setGridDebugOverlay(Boolean(enabled));
        return { ok: true, gridDebugOverlay: Boolean(enabled) };
      },
      setUrbanDebugMode: (mode: 'off' | 'spatial_topdown' | 'elevation') => {
        setUrbanDebugMode(mode);
        return { ok: true, urbanDebugMode: mode };
      },
      setPhysicalOutdoorDebugMode: (mode: 'off' | 'spatial_zones' | 'grounding_collision') => {
        setPhysicalOutdoorDebugMode(mode);
        return { ok: true, physicalOutdoorDebugMode: mode };
      },
      setBuildMode: (enabled: boolean) => {
        setOfficeBuildMode(Boolean(enabled));
        return { ok: true, buildMode: Boolean(enabled) };
      },
      setVirtualCamera: (cam: { panX?: number; panY?: number; zoom?: number }) => {
        window.dispatchEvent(new CustomEvent('virtual-office-set-camera', { detail: cam }));
        return { ok: true, cam };
      },
      setPhysicalCamera: (cam: { panX?: number; panY?: number; zoom?: number }) => {
        window.dispatchEvent(new CustomEvent('physical-space-set-camera', { detail: cam }));
        return { ok: true, cam };
      },
      setClockSpeedForAudit: (speed: 0 | 0.25 | 0.5 | 1 | 2 | 4) => {
        setState((prev) => ({
          ...prev,
          gameClock: setClockSpeed(prev.gameClock, speed, Date.now()),
        }));
        return { ok: true, speed };
      },
      openWindowForAudit: (win: WindowId | null) => {
        setAppScreen('playing');
        setPauseMenuOpen(false);
        setActiveWindow(win);
        return { ok: true, win };
      },
      getAudioState: () => audioManager.getDebugState(),
    };
    (window as unknown as Record<string, unknown>).__roomAuditDriver = driver;
    return () => {
      delete (window as unknown as Record<string, unknown>).__roomAuditDriver;
    };
  }, []);

  const handleZoneClick = (zone: StudioZoneKey) => {
    if (zone === 'computer') {
      openWindow('development', state.activeProject ? 'project' : 'ideas');
    } else if (zone === 'notice_board') {
      openWindow('work');
    } else if (zone === 'academy') {
      openWindow('academy');
    } else if (zone === 'ai_agents') {
      openWindow('ai_agents');
    } else if (zone === 'server_rack') {
      openWindow('studio');
    } else if (zone === 'products') {
      openWindow('products');
    } else if (zone === 'bed') {
      setSleepModalOpen(true);
    }
  };

  const windowMeta: Record<
    WindowId,
    { title: string; subtitle: string; icon: React.ReactNode }
  > = {
    work: {
      title: d.life.workHeaderTitle,
      subtitle: d.windows.workSubtitle,
      icon: <Briefcase size={17} />,
    },
    development: {
      title: state.activeProject ? d.subtabs.workspace : d.subtabs.ideas,
      subtitle: d.windows.developmentSubtitle,
      icon: <Laptop size={17} />,
    },
    academy: {
      title: d.subtabs.academy,
      subtitle: d.windows.academySubtitle,
      icon: <GraduationCap size={17} />,
    },
    products: {
      title: d.nav.products,
      subtitle: d.windows.productsSubtitle,
      icon: <Package size={17} />,
    },
    ai_agents: {
      title: d.subtabs.aiModels,
      subtitle: d.windows.aiAgentsSubtitle,
      icon: <Bot size={17} />,
    },
    studio: {
      title: d.windows.studioTitle,
      subtitle: d.windows.studioSubtitle,
      icon: <Building2 size={17} />,
    },
  };

  const selectedRoom = useMemo(
    () =>
      effectiveVirtualOffice.rooms.find(
        (r) => r.id === effectiveVirtualOffice.selectedRoomId
      ) ?? null,
    [effectiveVirtualOffice.rooms, effectiveVirtualOffice.selectedRoomId]
  );

  const virtualBadgeLabel = useMemo(() => {
    if (effectiveHierarchy.activeView === 'root') {
      return isVietnameseLocale(state.locale) ? 'Tổng quan Vibe Studio' : 'Vibe Studio Root';
    }
    if (effectiveHierarchy.activeView === 'industry') {
      const ind = effectiveHierarchy.industries.find(
        (i) => i.id === effectiveHierarchy.activeIndustryId
      );
      return `${ind?.icon ?? '🏢'} ${
        isVietnameseLocale(state.locale)
          ? ind?.nameVi ?? 'Ngành hàng'
          : ind?.nameEn ?? 'Industry Division'
      }`;
    }
    const studioTitle =
      state.productRegistry.find((p) => p.productId === activeStudioRecord?.productId)
        ?.title ??
      state.studioProjects.find(
        (p) =>
          p.id === activeStudioRecord?.productId ||
          p.targetProductId === activeStudioRecord?.productId
      )?.title ??
      (isVietnameseLocale(state.locale) ? 'Product Studio 2.5D' : 'Product Studio 2.5D');
    return `🚀 ${studioTitle} (${effectiveVirtualOffice.rooms.length})`;
  }, [
    effectiveHierarchy,
    activeStudioRecord,
    state.productRegistry,
    state.studioProjects,
    effectiveVirtualOffice.rooms.length,
    state.locale,
  ]);

  const productPodOptions = useMemo<ProductPodOption[]>(() => {
    const out: ProductPodOption[] = [];
    for (const proj of state.studioProjects ?? []) {
      if (proj.state === 'completed' || proj.state === 'cancelled') continue;
      out.push({
        sourceType: 'project',
        targetId: proj.id,
        title: proj.title,
        departmentId: 'engineering',
      });
    }
    for (const prod of state.productRegistry ?? []) {
      if (prod.currentStatus === 'archived') continue;
      out.push({
        sourceType: 'product',
        targetId: prod.productId,
        title: prod.title,
        departmentId: 'operations',
      });
    }
    return out;
  }, [state.studioProjects, state.productRegistry]);

  const syncedOfficeToolState = useMemo<OfficeBuilderToolState>(
    () => ({ ...officeToolState, buildMode: officeBuildMode }),
    [officeToolState, officeBuildMode]
  );

  const runOfficeAction = useCallback(
    (
      res: ActionResult,
      sound: 'click' | 'complete' | 'levelup' | SfxAssetId = 'build_place_furniture'
    ) => {
      if (res.error) {
        setOfficeStatusMsg(res.error);
        window.setTimeout(() => setOfficeStatusMsg(null), 2600);
      } else {
        setOfficeStatusMsg(null);
      }
      return applyActionResult(res, sound);
    },
    [applyActionResult]
  );

  const handleSelectOfficeRoom = useCallback(
    (roomId: string | null) => {
      setState((prev) => {
        const nextOffice = {
          ...effectiveVirtualOffice,
          selectedRoomId: roomId,
        };
        const h = normalizeAiFactoryHierarchy(prev.aiFactory, {
          simEpochMs: prev.gameClock.simEpochMs,
          fallbackOffice: nextOffice,
          productRegistry: prev.productRegistry,
          studioProjects: prev.studioProjects,
        });
        const activeId = h.activeProductId;
        const nextStudios = { ...h.productStudios };
        if (activeId && nextStudios[activeId]) {
          nextStudios[activeId] = {
            ...nextStudios[activeId]!,
            office: nextOffice,
          };
        }
        return {
          ...prev,
          virtualOffice: nextOffice,
          aiFactory: { ...h, productStudios: nextStudios },
        };
      });
      if (roomId) {
        setOfficeToolState((prev) => ({
          ...prev,
          selectedObjectId: null,
        }));
      }
      setRoomInspectorOpen(Boolean(roomId));
    },
    [effectiveVirtualOffice]
  );

  const handleCancelTimeLapse = useCallback((overrideSpeed?: SimSpeed) => {
    const active = timeLapseRef.current;
    if (!active) return;
    const now = Date.now();
    const latest = stateRef.current;
    timeLapseRef.current = null;
    setTimeLapseSession(null);

    const cancelled = cancelTimeLapseSession(latest, active, now, overrideSpeed);
    stateRef.current = cancelled.nextState;
    worldTimeBus.sync({
      gameClock: cancelled.nextState.gameClock,
      activeSession: null,
    });
    setState(cancelled.nextState);
    if (cancelled.advancedSimMinutes > 0) {
      demoRuntimeTiming.recordInstantJump(
        active.kind === 'sleep' ? 'sleep_advance_day' : 'fast_forward',
        active.startSimEpochMs,
        cancelled.nextState.gameClock.simEpochMs,
        `${active.kind}_cancelled_${Math.round(cancelled.advancedSimMinutes)}m`
      );
    }
    scheduleSaveGameState(cancelled.nextState);
  }, []);
  handleCancelTimeLapseRef.current = handleCancelTimeLapse;

  const startTimeLapse = useCallback(
    (kind: TimeLapseKind, customSimMinutes?: number) => {
      // Prevent overlapping Time-Lapse requests cleanly
      if (timeLapseRef.current !== null) return;
      const now = Date.now();
      let latest = stateRef.current;
      // Flush any accumulated normal-speed fractional elapsed time before entering acceleration
      if (
        !latest.gameClock.paused &&
        latest.gameClock.speedMultiplier > 0 &&
        now > latest.gameClock.lastRealTickMs
      ) {
        const flushed = tickGameSimulation(latest, now);
        latest = flushed.state;
        stateRef.current = latest;
        setState(latest);
        if (flushed.toast) {
          window.setTimeout(() => pushToast(flushed.toast!), 0);
        }
      }
      const session = createTimeLapseSession(
        latest,
        kind,
        now,
        customSimMinutes
      );
      if (!session) return;
      audioManager.playUi('ui_click');
      timeLapseRef.current = session;
      worldTimeBus.sync({
        gameClock: latest.gameClock,
        activeSession: session,
      });
      setTimeLapseSession(session);
    },
    [pushToast]
  );

  const handleChangeSpeed = useCallback(
    (speed: SimSpeed) => {
      if (timeLapseRef.current !== null) {
        handleCancelTimeLapse(speed);
        return;
      }
      setState((prev) => setGameClockSpeed(prev, speed));
    },
    [handleCancelTimeLapse]
  );

  const handleFastForward = useCallback(
    (simMinutes: number) => {
      startTimeLapse(inferTimeLapseKind(simMinutes), simMinutes);
    },
    [startTimeLapse]
  );

  const handleConfirmSleep = useCallback(() => {
    setSleepModalOpen(false);
    setActiveWindow(null);
    startTimeLapse('sleep');
  }, [startTimeLapse]);

  const handleSelectBuildCategory = useCallback((cat: BuildToolCategory) => {
    audioManager.playSfx('build_select');
    setRoomInspectorOpen(false);
    setOfficeToolState((prev) => {
      if (
        cat === 'furniture' ||
        cat === 'workstations' ||
        cat === 'equipment' ||
        cat === 'plants_decor' ||
        cat === 'lighting' ||
        cat === 'utilities'
      ) {
        const firstInCat =
          OFFICE_ITEM_CATALOG.find((item) => item.category === cat)?.id ??
          prev.selectedItemId;
        return {
          ...prev,
          activeTool: 'place_item',
          selectedItemId: firstInCat,
          selectedObjectId: null,
        };
      }
      return {
        ...prev,
        activeTool: cat,
        selectedObjectId: null,
      };
    });
  }, []);

  const activeMeta = activeWindow ? windowMeta[activeWindow] : null;

  if (appScreen === 'main_menu') {
    return (
      <>
        <MainMenuScreen
          settings={appSettings}
          latestSave={latestSave}
          activeSlotId={activeSlotId}
          externalModal={menuExternalModal}
          onExternalModalHandled={() => setMenuExternalModal('none')}
          onContinue={handleContinueFromMenu}
          onStartNewGame={handleStartNewGame}
          onLoadedSave={enterLoadedSave}
          onSettingsApplied={handleSettingsApplied}
          onToggleLocaleQuick={handleQuickLocaleToggle}
          onSlotsChanged={refreshSaveSummary}
          onOpenGuide={() => handleOpenGuide('getting_started')}
        />
        <GuideCenterModal
          open={guideOpen}
          locale={appSettings.locale}
          initialTopicId={guideTopicId}
          progress={guideProgress}
          onClose={() => setGuideOpen(false)}
          onTopicViewed={handleGuideTopicViewed}
          onStartWalkthrough={(wtId) => {
            setGuideOpen(false);
            if (latestSave) {
              handleContinueFromMenu();
              window.setTimeout(() => setActiveWalkthroughId(wtId), 150);
            }
          }}
          onOpenGlossaryVideo={(conceptKey) => setGuideVideoConcept(conceptKey)}
        />
        <GlossaryVideoModal
          conceptKey={guideVideoConcept}
          locale={appSettings.locale}
          onClose={() => setGuideVideoConcept(null)}
        />
      </>
    );
  }

  return (
    <div className="game-world-root">
      {/* FULL-SCREEN 2.5D STUDIO WORLD */}
      <StudioCanvas
        locale={state.locale}
        sceneState={sceneState}
        onSelectZone={handleZoneClick}
        modalOpen={activeWindow !== null}
        debugOverlay={roomDebugOverlay}
        physicalOutdoorDebugMode={physicalOutdoorDebugMode}
        officeBuildMode={officeBuildMode}
        showBuildButton={
          state.activeSpace === 'virtual' &&
          effectiveHierarchy.activeView === 'product_studio'
        }
        virtualBadgeLabel={virtualBadgeLabel}
        onToggleOfficeBuildMode={() => {
          const nextOpen = !officeBuildMode;
          audioManager.playUi(nextOpen ? 'ui_panel_open' : 'ui_panel_close');
          setOfficeBuildMode(nextOpen);
          if (nextOpen) {
            setActiveWindow(null);
            if (state.activeSpace !== 'virtual') {
              setState((prev) => switchActiveSpaceAction(prev, 'virtual'));
            }
          }
        }}
        onSwitchSpace={(space) => {
          audioManager.playSfx('office_door');
          setState((prev) => switchActiveSpaceAction(prev, space));
          if (space === 'physical') {
            setOfficeBuildMode(false);
            setRoomInspectorOpen(false);
          }
        }}
        onViewStage={(space, stageId) =>
          setState((prev) => setViewingMapStageAction(prev, space, stageId))
        }
        onOpenWorldRoadmap={() => openWindow('studio')}
        virtualOfficeView={
          <AiFactoryHierarchyView
            hierarchy={effectiveHierarchy}
            productRegistry={state.productRegistry}
            studioProjects={state.studioProjects}
            productOperations={state.productOperations}
            activeStudioOffice={effectiveVirtualOffice}
            locale={state.locale}
            ownedAccountsCount={ownedAccountsCount}
            dailyNetEst={dailyNetEst}
            money={state.money}
            onSetView={(view) => {
              if (view !== 'product_studio') {
                setOfficeBuildMode(false);
                setRoomInspectorOpen(false);
              }
              setState((prev) => setAiFactoryViewAction(prev, view));
            }}
            onOpenIndustry={(industryId) => {
              setOfficeBuildMode(false);
              setRoomInspectorOpen(false);
              setState((prev) => openIndustryDivisionAction(prev, industryId));
            }}
            onOpenProductStudio={(params) =>
              setState((prev) => openProductStudioAction(prev, params))
            }
            onCreateIndustry={(nameEn) =>
              runOfficeAction(
                createIndustryDivisionAction(stateRef.current, { nameEn }),
                'complete'
              )
            }
            onRenameIndustry={(industryId, name) =>
              setState((prev) =>
                renameIndustryDivisionAction(prev, industryId, name)
              )
            }
            onAssignProductIndustry={(productId, industryId) =>
              setState((prev) =>
                assignProductToIndustryAction(prev, productId, industryId)
              )
            }
            chatOpen={companyChatOpen}
            buildMode={officeBuildMode}
            chatUnreadCount={
              activeStudioRecord
                ? state.companyChat?.groups[`chat_grp_${activeStudioRecord.productId}`]
                    ?.unreadCount ?? 0
                : 0
            }
            onToggleCompanyChat={() => {
              const targetId = activeStudioRecord?.productId ?? 'studio_flagship_hq';
              setCompanyChatOpen((prevOpen) => {
                const next = !prevOpen;
                if (next) {
                  setOfficeBuildMode(false);
                  setState((prev) => openCompanyChatAction(prev, targetId));
                }
                return next;
              });
            }}
            productStudioCanvas={
              <VirtualOfficeCanvas25D
                office={effectiveVirtualOffice}
                workforce={virtualWorkforce}
                money={state.money}
                language={state.locale}
                modalOpen={activeWindow !== null}
                debugOverlay={roomDebugOverlay}
                gridDebugOverlay={gridDebugOverlay}
                urbanDebugMode={urbanDebugMode}
                toolState={syncedOfficeToolState}
                onSelectRoom={handleSelectOfficeRoom}
            onCreateRoom={(rect) =>
              runOfficeAction(createFreeformRoomAction(stateRef.current, rect), 'build_wall_door')
            }
            onToggleWallEdge={(edge, kind) =>
              runOfficeAction(setWallEdgeFeatureAction(stateRef.current, edge, kind), 'build_wall_door')
            }
            onPaintRoomFloor={(roomId) =>
              runOfficeAction(
                paintRoomFloorAction(
                  stateRef.current,
                  roomId,
                  officeToolState.selectedFloorStyle
                ),
                'build_place_furniture'
              )
            }
            onPlaceObject={(params) =>
              runOfficeAction(placeOfficeObjectAction(stateRef.current, params), 'build_place_furniture')
            }
            onMoveObject={(instanceId, patch) =>
              runOfficeAction(
                moveOrRotateOfficeObjectAction(stateRef.current, instanceId, patch),
                patch.rotationDeg !== undefined ? 'build_rotate' : 'build_place_furniture'
              )
            }
            onRemoveObject={(instanceId) =>
              runOfficeAction(removeOfficeObjectAction(stateRef.current, instanceId), 'build_remove')
            }
            onDemolishRoom={(roomId) =>
              runOfficeAction(demolishFreeformRoomAction(stateRef.current, roomId), 'build_remove')
            }
            onApplyTemplate={(params) =>
              runOfficeAction(
                applyOfficeTemplateAction(stateRef.current, params),
                'milestone_launch'
              )
            }
            onRotatePreview={() => {
              audioManager.playSfx('build_rotate');
              setOfficeToolState((prev) => ({
                ...prev,
                previewRotationDeg: ((prev.previewRotationDeg + 90) % 360) as
                  | 0
                  | 90
                  | 180
                  | 270,
              }));
            }}
            onSelectObject={(instanceId) => {
              if (instanceId) {
                audioManager.playSfx('build_select');
                setRoomInspectorOpen(false);
              }
              setOfficeToolState((prev) => ({ ...prev, selectedObjectId: instanceId }));
            }}
            onSelectAgent={(agentKey) => {
              if (agentKey) audioManager.playUi('ui_click');
              setOfficeToolState((prev) => ({ ...prev, selectedAgentKey: agentKey }));
            }}
            onAssignAgentRoom={(agentKey, roomId) => {
              audioManager.playSfx('agent_assign');
              setState((prev) => setManualAgentRoomAction(prev, agentKey, roomId));
            }}
            onUndo={() => runOfficeAction(undoVirtualOfficeAction(stateRef.current), 'ui_click')}
            onRedo={() => runOfficeAction(redoVirtualOfficeAction(stateRef.current), 'ui_click')}
            onCancelTool={() =>
              setOfficeToolState((prev) => ({
                ...prev,
                selectedObjectId: null,
                selectedAgentKey: null,
              }))
            }
              />
            }
          />
        }
      />

      {companyChatOpen &&
        state.activeSpace === 'virtual' &&
        effectiveHierarchy.activeView === 'product_studio' && (
          <CompanyChatDrawer
            state={state}
            productId={activeStudioRecord?.productId ?? 'studio_flagship_hq'}
            pendingConfirmation={pendingBossConfirm}
            onClose={() => {
              setCompanyChatOpen(false);
              setPendingBossConfirm(null);
            }}
            onToggleAmbient={(enabled) =>
              setState((prev) => toggleCompanyChatAmbientAction(prev, enabled))
            }
            onDismissProposal={(proposalId) => {
              const pid = activeStudioRecord?.productId ?? 'studio_flagship_hq';
              setState((prev) => dismissAgentProposalAction(prev, pid, proposalId));
            }}
            onSubmitInstruction={(params) => {
              const pid = activeStudioRecord?.productId ?? 'studio_flagship_hq';
              const res = submitBossChatInstructionAction(stateRef.current, {
                productId: pid,
                text: params.text,
                linkedProposalId: params.linkedProposalId,
                confirmed: params.confirmed,
              });
              if (res.pendingConfirmation) {
                setPendingBossConfirm(res.pendingConfirmation);
              } else {
                setPendingBossConfirm(null);
              }
              if (res.state !== stateRef.current) {
                stateRef.current = res.state;
                setState(res.state);
                scheduleSaveGameState(res.state, 400);
              }
              if (res.error) {
                audioManager.playUi('ui_error');
                pushToast({
                  id: `err_${Date.now()}`,
                  title: getDict(res.state.locale).toasts.actionUnavailable,
                  detail: res.error,
                  tone: 'warning',
                });
              } else {
                if (res.toast) pushToast(res.toast);
                audioManager.playUi('chat_message');
              }
            }}
            onCancelConfirmation={() => setPendingBossConfirm(null)}
            onOpenProductAnalytics={(pid) => {
              navigateToProductFromChat('business_report', pid);
            }}
            onOpenProductRegistry={(pid) => {
              navigateToProductFromChat('product_overview', pid);
            }}
            onOpenProjectWorkspace={(projId) => {
              setCompanyChatOpen(false);
              setActiveProductRoute(null);
              setFocusedProjectId(projId);
              openWindow('development', 'project');
            }}
          />
        )}

      {officeBuildMode &&
        state.activeSpace === 'virtual' &&
        effectiveHierarchy.activeView === 'product_studio' &&
        activeWindow === null && (
          <OfficeBuildToolbar
            office={effectiveVirtualOffice}
            workforce={virtualWorkforce}
            money={state.money}
            language={state.locale}
            toolState={syncedOfficeToolState}
            statusMessage={officeStatusMsg}
            onSelectCategory={handleSelectBuildCategory}
            onSelectItem={(itemId) => {
              audioManager.playSfx('build_select');
              setRoomInspectorOpen(false);
              setOfficeToolState((prev) => ({
                ...prev,
                activeTool: 'place_item',
                selectedItemId: itemId,
                selectedObjectId: null,
              }));
            }}
            onSelectTemplate={(templateId) => {
              audioManager.playSfx('build_select');
              setRoomInspectorOpen(false);
              setOfficeToolState((prev) => ({
                ...prev,
                activeTool: 'apply_template',
                selectedTemplateId: templateId,
                selectedObjectId: null,
              }));
            }}
            onSelectFloorStyle={(style: FloorMaterialStyle) => {
              audioManager.playSfx('build_select');
              setRoomInspectorOpen(false);
              setOfficeToolState((prev) => ({
                ...prev,
                activeTool: 'flooring',
                selectedFloorStyle: style,
                selectedObjectId: null,
              }));
            }}
            onSelectRoom={(roomId) => handleSelectOfficeRoom(roomId)}
            onRotate={() => {
              audioManager.playSfx('build_rotate');
              setOfficeToolState((prev) => ({
                ...prev,
                previewRotationDeg: ((prev.previewRotationDeg + 90) % 360) as
                  | 0
                  | 90
                  | 180
                  | 270,
              }));
            }}
            onUndo={() => runOfficeAction(undoVirtualOfficeAction(stateRef.current), 'ui_click')}
            onRedo={() => runOfficeAction(redoVirtualOfficeAction(stateRef.current), 'ui_click')}
            onExpandPlot={(dir) =>
              runOfficeAction(
                expandBuildablePlotAction(stateRef.current, dir),
                'milestone_launch'
              )
            }
            debugOverlay={roomDebugOverlay}
            onToggleDebugOverlay={() => setRoomDebugOverlay((v) => !v)}
            onOpenBuildGuide={() => handleOpenGuide('build_studio')}
            onCloseBuildMode={() => {
              audioManager.playUi('ui_panel_close');
              setOfficeBuildMode(false);
              setOfficeToolState((prev) => ({ ...prev, selectedObjectId: null }));
            }}
          />
        )}

      {state.activeSpace === 'virtual' &&
        effectiveHierarchy.activeView === 'product_studio' &&
        activeWindow === null &&
        (officeBuildMode || (roomInspectorOpen && selectedRoom)) && (
          <div className="build-right-inspector-dock">
            <BuildStudioInspector
              office={effectiveVirtualOffice}
              workforce={virtualWorkforce}
              money={state.money}
              language={state.locale}
              toolState={syncedOfficeToolState}
              selectedRoom={selectedRoom}
              roomInspectorOpen={roomInspectorOpen}
              productOptions={productPodOptions}
              onStartPlaceItem={(itemId) => {
                audioManager.playSfx('build_select');
                setRoomInspectorOpen(false);
                setOfficeToolState((prev) => ({
                  ...prev,
                  activeTool: 'place_item',
                  selectedItemId: itemId,
                  selectedObjectId: null,
                }));
              }}
              onStopPlacing={() => {
                setOfficeToolState((prev) => ({
                  ...prev,
                  activeTool: 'inspect_move',
                  selectedItemId: null,
                }));
              }}
              onRotatePreview={() => {
                audioManager.playSfx('build_rotate');
                setOfficeToolState((prev) => ({
                  ...prev,
                  previewRotationDeg: ((prev.previewRotationDeg + 90) % 360) as
                    | 0
                    | 90
                    | 180
                    | 270,
                }));
              }}
              onRotatePlacedObject={(instanceId, nextRot) =>
                runOfficeAction(
                  moveOrRotateOfficeObjectAction(stateRef.current, instanceId, {
                    rotationDeg: nextRot,
                  }),
                  'build_rotate'
                )
              }
              onStartMovePlacedObject={(instanceId) => {
                setOfficeToolState((prev) => ({
                  ...prev,
                  activeTool: 'inspect_move',
                  selectedObjectId: instanceId,
                }));
                setOfficeStatusMsg(
                  isVietnameseLocale(state.locale)
                    ? 'Nhấn vào ô trống trên sàn 32×32 để dời vật thể tới vị trí mới'
                    : 'Click an open tile on the 32×32 grid to move this object'
                );
                window.setTimeout(() => setOfficeStatusMsg(null), 3200);
              }}
              onSellPlacedObject={(instanceId) =>
                runOfficeAction(
                  removeOfficeObjectAction(stateRef.current, instanceId),
                  'build_remove'
                )
              }
              onClearSelectedObject={() =>
                setOfficeToolState((prev) => ({ ...prev, selectedObjectId: null }))
              }
              onCloseRoomInspector={() => setRoomInspectorOpen(false)}
              onAssignDepartment={(roomId, deptId: VirtualDepartmentId) =>
                runOfficeAction(
                  assignRoomFunctionAction(stateRef.current, roomId, deptId),
                  'complete'
                )
              }
              onRenameRoom={(roomId, name) =>
                setState((prev) =>
                  restyleFreeformRoomAction(prev, roomId, { customName: name })
                )
              }
              onPaintFloor={(roomId, floorStyle: FloorMaterialStyle) =>
                runOfficeAction(
                  paintRoomFloorAction(stateRef.current, roomId, floorStyle)
                )
              }
              onChangeWallStyle={(roomId, wallStyle: WallMaterialStyle) =>
                setState((prev) =>
                  restyleFreeformRoomAction(prev, roomId, { wallStyle })
                )
              }
              onResizeRoom={(roomId, nextRect) =>
                runOfficeAction(
                  resizeFreeformRoomAction(stateRef.current, roomId, nextRect)
                )
              }
              onSplitRoom={(roomId, axis, offset) =>
                runOfficeAction(
                  splitFreeformRoomAction(stateRef.current, roomId, axis, offset),
                  'complete'
                )
              }
              onMergeRooms={(roomAId, roomBId) =>
                runOfficeAction(
                  mergeFreeformRoomsAction(stateRef.current, roomAId, roomBId),
                  'complete'
                )
              }
              onDemolishRoom={(roomId) => {
                if (runOfficeAction(demolishFreeformRoomAction(stateRef.current, roomId))) {
                  setRoomInspectorOpen(false);
                }
              }}
              onAssignProductPod={(opt, roomId) =>
                runOfficeAction(
                  assignProductWorkAreaAction(stateRef.current, {
                    sourceType: opt.sourceType,
                    targetId: opt.targetId,
                    roomId,
                  }),
                  'complete'
                )
              }
              onRemoveProductPod={(areaId) =>
                setState((prev) => removeProductWorkAreaAction(prev, areaId))
              }
              onSelectAgent={(agentKey) =>
                setOfficeToolState((prev) => ({ ...prev, selectedAgentKey: agentKey }))
              }
            />
          </div>
        )}

      {/* COMPACT EDGE HUD OVERLAYS */}
      <TopBar
        state={state}
        selectedAccountId={selectedHudAccountId}
        onSelectAccount={setSelectedHudAccountId}
        onToggleSound={() => {
          const nextMuted = state.soundEnabled;
          const nextSettings = saveAppSettings({ ...appSettingsRef.current, muted: nextMuted });
          setAppSettings(nextSettings);
          setState((prev) => ({ ...prev, soundEnabled: !nextMuted }));
        }}
        onToggleLocale={(loc: Locale) => handleQuickLocaleToggle(loc)}
        onRequestReset={() => setResetOpen(true)}
        onOpenAiQuota={() => openWindow('ai_agents')}
        onOpenFinancialLedger={() => setLedgerOpen(true)}
        onOpenEconomyNews={() => {
          setFocusedNewsEventId(null);
          setEconomyNewsOpen(true);
        }}
        newsOpen={economyNewsOpen}
        onOpenFinancialDistress={() => setManualDistressOpen(true)}
        onOpenGuide={(topicId) => handleOpenGuide(topicId)}
        onReopenDemoEnding={() =>
          setState((prev) => setDemoEndingModalDismissedAction(prev, false))
        }
        uiTheme={appSettings.uiTheme}
        onToggleTheme={handleQuickThemeToggle}
        onOpenPauseMenu={() => {
          audioManager.playUi('ui_panel_open');
          setPauseMenuOpen(true);
        }}
      />

      {state.pendingDailySummary && (
        <div
          className={`daily-summary-banner hud-glass ${dailyToastFading ? 'is-fading' : ''}`}
          data-testid="daily-summary-banner"
          role="status"
          aria-live="polite"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <strong style={{ fontSize: 13 }}>
              {isVietnameseLocale(state.locale)
                ? `Tổng kết Ngày ${state.pendingDailySummary.dayNumber} (${state.pendingDailySummary.dayKey})`
                : `Day ${state.pendingDailySummary.dayNumber} Statement (${state.pendingDailySummary.dayKey})`}
            </strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ fontSize: 11, padding: '2px 8px' }}
                onClick={() => {
                  setLedgerOpen(true);
                  setState((prev) => dismissDailySummaryAction(prev));
                }}
              >
                {getUi(state.locale).dailySummary.openLedger}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ fontSize: 11, padding: '2px 7px' }}
                onClick={() => setState((prev) => dismissDailySummaryAction(prev))}
                aria-label={getUi(state.locale).dailySummary.dismissAria}
              >
                ✕
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12, marginTop: 5 }}>
            <span>
              {getUi(state.locale).dailySummary.incomeShort}{' '}
              <strong className="mono" style={{ color: 'var(--emerald)' }}>
                +{formatCurrency(state.pendingDailySummary.totalIncomeUsd, state.locale)}
              </strong>
            </span>
            <span>
              {getUi(state.locale).dailySummary.expenseShort}{' '}
              <strong className="mono" style={{ color: 'var(--danger)' }}>
                -{formatCurrency(state.pendingDailySummary.totalExpenseUsd, state.locale)}
              </strong>
            </span>
            <span>
              {getUi(state.locale).dailySummary.netShort}{' '}
              <strong
                className="mono"
                style={{
                  color:
                    state.pendingDailySummary.netProfitUsd >= 0
                      ? 'var(--emerald)'
                      : 'var(--danger)',
                }}
              >
                {formatSignedCurrency(state.pendingDailySummary.netProfitUsd, state.locale)}
              </strong>
            </span>
            <span>
              MRR:{' '}
              <strong className="mono" style={{ color: 'var(--cyan)' }}>
                {formatCurrency(state.pendingDailySummary.mrrUsd, state.locale)}
              </strong>
            </span>
          </div>
          {state.pendingDailySummary.events.length > 0 && (
            <div style={{ marginTop: 4, fontSize: 11.5, color: 'var(--ink-secondary)' }}>
              {state.pendingDailySummary.events.slice(0, 2).map((ev, idx) => (
                <div key={idx}>• {isVietnameseLocale(state.locale) ? ev.titleVi : ev.titleEn}</div>
              ))}
            </div>
          )}
        </div>
      )}

      <ProjectActivityCenter
        state={state}
        onFocusProject={(projId) => {
          setFocusedProjectId(projId ?? null);
          openWindow('development', 'studio_projects');
        }}
      />

      <BreakingNewsBanner
        state={state}
        suppressed={
          activeWindow === 'academy' ||
          timeLapseSession !== null ||
          economyNewsOpen
        }
        onInspectEvent={(eventId) => {
          setFocusedNewsEventId(eventId);
          setEconomyNewsOpen(true);
          setState((prev) => markNewsEventReadAction(prev, eventId));
        }}
        onDismissEvent={(eventId) => {
          setState((prev) => dismissNewsNotificationAction(prev, eventId));
        }}
        onDismissAll={() => {
          setState((prev) => dismissAllNewsNotificationsAction(prev));
        }}
      />

      {!(state.activeSpace === 'virtual' && effectiveHierarchy.activeView !== 'product_studio') && (
        <div className="hud-right-stack">
          <ObjectiveTracker
            state={state}
            onNavigate={(win, subDev) => openWindow(win, subDev)}
            onOpenGuide={(topicId) => handleOpenGuide(topicId)}
          />
          <MarketBriefingWidget
            state={state}
            onOpenNewsEvent={(eventId) => {
              setFocusedNewsEventId(eventId);
              setEconomyNewsOpen(true);
              if (eventId) {
                setState((prev) => markNewsEventReadAction(prev, eventId));
              }
            }}
            onDismissEvent={(eventId) => {
              setState((prev) => dismissNewsNotificationAction(prev, eventId));
            }}
          />
        </div>
      )}

      <BottomToolbar
        activeWindow={activeWindow}
        onSelectWindow={(win) => openWindow(win, undefined, true)}
        state={state}
      />

      <TimeStatusHud
        state={state}
        dailyNetEst={dailyNetEst}
        simSpeed={simSpeed}
        timeLapseSession={timeLapseSession}
        onChangeSpeed={handleChangeSpeed}
        onFastForward={handleFastForward}
        onCancelTimeLapse={() => handleCancelTimeLapse()}
        onEndDay={() => {
          if (timeLapseRef.current !== null) return;
          setSleepModalOpen(true);
        }}
        onZoomIn={() =>
          window.dispatchEvent(new CustomEvent('studio25d:zoom', { detail: 0.14 }))
        }
        onZoomOut={() =>
          window.dispatchEvent(new CustomEvent('studio25d:zoom', { detail: -0.14 }))
        }
        onResetCamera={() =>
          window.dispatchEvent(new CustomEvent('studio25d:reset'))
        }
      />

      {/* TEMPORARY FLOATING MANAGEMENT WINDOW OVER VISIBLE STUDIO */}
      <GameWindowModal
        open={activeWindow !== null}
        locale={state.locale}
        icon={activeMeta?.icon}
        title={activeMeta?.title ?? ''}
        subtitle={activeMeta?.subtitle}
        wide={activeWindow === 'academy'}
        guideTopicId={activeWindow ? WINDOW_TO_GUIDE_TOPIC[activeWindow] : undefined}
        onOpenGuide={(topicId) => handleOpenGuide(topicId)}
        onClose={() => {
          audioManager.playUi('ui_panel_close');
          if (activeWindow === 'academy') {
            setAcademyFilter('all');
            setAcademyConceptId(null);
          }
          setActiveProductRoute(null);
          setActiveWindow(null);
        }}
      >
        {activeWindow && (
          <ContextualOnboardingHint
            topicId={WINDOW_TO_GUIDE_TOPIC[activeWindow]}
            locale={state.locale}
            dismissed={guideProgress.dismissedHints.includes(
              WINDOW_TO_GUIDE_TOPIC[activeWindow]
            )}
            text={getWindowOnboardingHint(activeWindow, state.locale)}
            onDismiss={handleDismissOnboardingHint}
            onOpenGuide={handleOpenGuide}
          />
        )}
        {activeWindow === 'work' && (
          <WorkScreen
            state={state}
            onDoJob={(jobId) =>
              applyActionResult(startWorkShiftAction(state, jobId), 'click')
            }
            onRest={() => applyActionResult(startRestAction(state), 'click')}
            onEndDay={() => setSleepModalOpen(true)}
          />
        )}

        {activeWindow === 'development' && (
          <DevelopmentScreen
            state={state}
            activeView={devView}
            focusedProjectId={focusedProjectId}
            onFocusProject={(projId) => setFocusedProjectId(projId)}
            onChangeView={setDevView}
            onResearchIdea={(ideaId, useAi) =>
              applyActionResult(researchIdea(state, ideaId, useAi), 'click')
            }
            onStartProject={(ideaId) => {
              const ok = applyActionResult(
                startPersonalProject(state, ideaId),
                'click'
              );
              if (ok) setDevView('project');
            }}
            onConfigureProject={(cfg) =>
              applyActionResult(configureProjectScope(state, cfg))
            }
            onPrepareSpec={(step) =>
              applyActionResult(prepareProjectSpec(state, step), 'click')
            }
            onBeginDev={() =>
              applyActionResult(beginDevelopmentStage(state), 'click')
            }
            onWorkSprint={(mode) =>
              applyActionResult(
                workOnProject(state, mode),
                'click',
                mode === 'ai_sprint'
              )
            }
            onResolveIncident={(incidentId, method) =>
              applyActionResult(
                resolveIncident(state, incidentId, method),
                method === 'ship_known' ? 'click' : 'complete'
              )
            }
            onPrepareDeploy={() =>
              applyActionResult(prepareDeployment(state), 'complete', true)
            }
            onPublish={(channelId: DistributionChannelId) => {
              const res = publishPersonalProject(state, channelId);
              const ok = applyActionResult(res, 'publish', true);
              if (ok) {
                const newest = res.state.publishedProducts[0]?.id ?? null;
                setSelectedProductId(newest);
                setActiveWindow('products');
              }
            }}
            onShelveProject={() => {
              applyActionResult(abandonActiveProject(state));
              setDevView('ideas');
            }}
            onEndDay={() => setSleepModalOpen(true)}
            onOpenAiWindow={() => openWindow('ai_agents')}
            onTrainSkillJump={(skillId) => {
              setAcademyFilter(skillId);
              setActiveWindow('academy');
            }}
            onLaunchStudioProject={(setup: ProjectSetupConfig) => {
              const ok = applyActionResult(
                launchStudioProjectAction(state, setup),
                'complete',
                true
              );
              if (ok) setDevView('studio_projects');
            }}
            onSubmitHumanGate={(projectId, optionId) =>
              applyActionResult(
                submitProjectHumanGateAction(state, projectId, optionId),
                'complete',
                true
              )
            }
            onSwitchProjectAccount={(projectId, targetAccountId, newModelId) =>
              applyActionResult(
                switchProjectAccountAction(
                  state,
                  projectId,
                  targetAccountId,
                  newModelId
                ),
                'complete',
                true
              )
            }
            onCancelStudioProject={(projectId) =>
              applyActionResult(
                cancelStudioProjectAction(state, projectId),
                'click',
                true
              )
            }
            onWaitForQuotaReset={(projectId) =>
              applyActionResult(
                waitProjectForQuotaResetAction(state, projectId),
                'click'
              )
            }
            onRefreshAiAccountStatus={(accountId) =>
              applyActionResult(
                refreshAiAccountStatusAction(state, accountId),
                'click'
              )
            }
            onTopUpApiCredits={(accountId, amountUsd) =>
              applyActionResult(
                topUpApiAccountCreditsAction(state, accountId, amountUsd),
                'click'
              )
            }
            onUpdateApiBillingSettings={(accountId, settings) =>
              setState((prev) => {
                const updated = updateApiBillingSettingsAction(prev, accountId, settings);
                saveGameState(updated);
                return updated;
              })
            }
            onFastForward={handleFastForward}
            isTimeLapseActive={timeLapseSession !== null}
            onOpenMyProducts={() => openWindow('products')}
            onStartMarketResearch={(params) => {
              const res = startMarketResearchAction(state, params);
              if (res.ok) {
                setState(res.state);
                audioManager.playUi('ui_confirm');
              }
            }}
            onCancelMarketResearch={(reportId) => {
              setState((prev) => cancelMarketResearchAction(prev, reportId));
              audioManager.playUi('ui_cancel');
            }}
            onConfirmResearchProductName={(reportId, productName) => {
              const res = confirmResearchProductNameAction(state, reportId, productName);
              if (res.ok) {
                setState(res.state);
                audioManager.playUi('ui_confirm');
              }
            }}
            onOpenAcademyConcept={(conceptId) => {
              setAcademyConceptId(conceptId);
              setAcademyFilter('all');
              setAcademyReturnContext({
                window: 'development',
                devView: devView,
                targetConceptId: conceptId,
              });
              setActiveWindow('academy');
            }}
          />
        )}

        {activeWindow === 'academy' && (
          <SkillAcademy
            key={`${academyOpenSeq}_${academyFilter}_${academyConceptId ?? 'overview'}`}
            state={state}
            initialSkillFilter={academyFilter}
            initialConceptId={academyConceptId}
            returnContext={academyReturnContext}
            onReturnToContext={() => {
              if (!academyReturnContext) return;
              const ctx = academyReturnContext;
              setAcademyReturnContext(null);
              if (ctx.window === 'products') {
                if (ctx.productId) setSelectedProductId(ctx.productId);
                openWindow('products');
              } else {
                openWindow('development', ctx.devView ?? 'studio_projects');
              }
            }}
            onEnrollCourse={(courseId) =>
              applyActionResult(enrollCourse(state, courseId), 'click')
            }
            onStudyModule={() =>
              applyActionResult(studyCourseModule(state), 'levelup', true)
            }
            onSubmitAcademyAnswer={(qId, ans) => {
              const res = submitAcademyQuizAnswerAction(state, qId, ans);
              applyActionResult(
                res,
                res.evaluation.isCorrect ? 'agent_task_done' : 'ui_error',
                res.evaluation.isCorrect
              );
              return {
                evaluation: res.evaluation,
                xpAwarded: res.xpAwarded,
                lessonJustCompleted: res.lessonJustCompleted,
                trackJustCompleted: res.trackJustCompleted,
              };
            }}
            onDismissAcademyRecommendation={(recId) =>
              setState((prev) => dismissLearningRecommendationAction(prev, recId))
            }
            onSaveLessonStep={(lessonId, step) =>
              setState((prev) => saveAcademyLessonStepAction(prev, lessonId, step))
            }
            onCompleteLesson={(lessonId) => {
              audioManager.playSfx('milestone_launch');
              applyActionResult(
                completeAcademyLessonWithResultAction(state, lessonId),
                'levelup',
                true
              );
            }}
          />
        )}

        {activeWindow === 'products' && (
          <ProductsScreen
            state={state}
            selectedProductId={selectedProductId}
            onSelectProduct={setSelectedProductId}
            dailyRevenueTotal={dailyRevenueTotal}
            dailyExpensesTotal={dailyExpensesTotal}
            onRunMarketing={(productId, campaignId) =>
              applyActionResult(
                startMarketingActivityAction(state, productId, campaignId, false),
                'publish',
                true
              )
            }
            onLaunchStudioMarketing={(productId, campaignId, aiAssisted, customOptions) =>
              applyActionResult(
                startMarketingActivityAction(
                  state,
                  productId,
                  campaignId,
                  Boolean(aiAssisted),
                  Date.now(),
                  customOptions
                ),
                'click'
              )
            }
            onUpdateMonetization={(
              productId,
              model: ProductMonetizationModel,
              pricingUsd,
              monetizationModels
            ) =>
              applyActionResult(
                setProductMonetizationAction(
                  state,
                  productId,
                  model,
                  pricingUsd,
                  Date.now(),
                  monetizationModels
                ),
                'click'
              )
            }
            onShipUpdate={(productId, updateType, useAi) =>
              applyActionResult(
                shipProductUpdate(state, productId, updateType, useAi),
                'complete',
                true
              )
            }
            onRetireProduct={(productId) =>
              applyActionResult(retireProduct(state, productId), 'click')
            }
            onGoToDevelopment={() => openWindow('development', 'studio_ideas')}
            onGoToAcademy={() => {
              setAcademyReturnContext({
                window: 'products',
                productId: selectedProductId,
              });
              openWindow('academy');
            }}
            onOpenAcademyConcept={(conceptId, productId) => {
              setAcademyConceptId(conceptId);
              setAcademyFilter('all');
              setAcademyReturnContext({
                window: 'products',
                productId: productId ?? selectedProductId,
                targetConceptId: conceptId,
              });
              setActiveWindow('academy');
            }}
            onStartProductVersion={(
              productId,
              upgradeOptions?: ProductUpgradeLaunchOptions
            ) => {
              const ok = applyActionResult(
                startProductVersionProjectAction(state, productId, upgradeOptions ?? {}),
                'complete',
                true
              );
              if (ok) {
                openWindow('development', 'studio_projects');
              }
              return ok;
            }}
            onRollbackProductVersion={(productId, targetVersionId) =>
              applyActionResult(
                rollbackProductVersionAction(state, productId, targetVersionId),
                'click'
              )
            }
            onArchiveStudioProduct={(productId) =>
              applyActionResult(archiveProductRecordAction(state, productId), 'click')
            }
            onApplyBusinessStrategy={(productId, patch) =>
              applyActionResult(applyBusinessStrategyAction(state, productId, patch), 'click')
            }
            onActivateOperations={(config) =>
              applyActionResult(activateProductOperationsAction(state, config), 'levelup', true)
            }
            onUpdateOperationsConfig={(teamId, patch) =>
              applyActionResult(updateProductOperationsAction(state, teamId, patch), 'click')
            }
            onToggleOperationalAgent={(teamId, role, enabled) =>
              applyActionResult(toggleOperationalAgentAction(state, teamId, role, enabled), 'click')
            }
            onTriggerOperationsCycle={(teamId) =>
              applyActionResult(triggerOperationsCycleAction(state, teamId), 'click')
            }
            onApproveOperationalTask={(taskId) =>
              applyActionResult(approveOperationalTaskAction(state, taskId), 'levelup', true)
            }
            onRejectOperationalTask={(taskId) =>
              applyActionResult(rejectOperationalTaskAction(state, taskId), 'click')
            }
            onGoToAiAgents={() => openWindow('ai_agents')}
            productRoute={activeProductRoute}
            onReturnToGroupChat={returnToOriginGroupChat}
            onTransitionProductRoute={(destination, productId) =>
              setActiveProductRoute((prev) =>
                prev
                  ? {
                      ...prev,
                      productId,
                      destination,
                      nonce: prev.nonce + 1,
                    }
                  : null
              )
            }
            onClearProductRoute={() => setActiveProductRoute(null)}
          />
        )}

        {activeWindow === 'ai_agents' && (
          <AiAgentsPanel
            state={state}
            onSelectAiPlan={(planId: AIPlanId) =>
              applyActionResult(selectAiPlan(state, planId), 'levelup', true)
            }
            onBuyExtraQuota={() => applyActionResult(buyExtraQuota(state), 'click')}
            onChangeTimeZone={(tz) =>
              setState((prev) => {
                const updated = changeAiCoreTimeZone(prev, tz);
                saveGameState(updated);
                return updated;
              })
            }
            onUpgradeAccountSlots={() =>
              applyActionResult(buyAccountSlotUpgrade(state), 'levelup', true)
            }
            onBuyMarketplaceAccount={(planKey, options) =>
              applyActionResult(buyAiMarketplaceAccount(state, planKey, options), 'levelup', true)
            }
            onToggleAccountRouting={(accountId, enabled) =>
              setState((prev) => {
                const updated = setAccountRoutingAction(prev, accountId, enabled);
                saveGameState(updated);
                return updated;
              })
            }
            onChangeAccountPriority={(accountId, priority) =>
              setState((prev) => {
                const updated = setAccountPriorityAction(prev, accountId, priority);
                saveGameState(updated);
                return updated;
              })
            }
            onRemoveAiAccount={(accountId) =>
              applyActionResult(removeAiAccountAction(state, accountId), 'click')
            }
            onDeleteAiAccountWithResolution={(accountId, resolution) =>
              applyActionResult(
                deleteAiAccountWithReassignmentAction(state, accountId, resolution),
                'complete',
                true
              )
            }
            onChangeRouterStrategy={(strategy: RoutingStrategy, opts) =>
              setState((prev) => {
                const updated = setAiRouterStrategyAction(prev, strategy, opts);
                saveGameState(updated);
                return updated;
              })
            }
            onLaunchContract={(contractId) =>
              applyActionResult(launchClientContract(state, contractId), 'click')
            }
            onFastForward={handleFastForward}
            onBuyProviderSubscription={(planId, options) =>
              applyActionResult(
                buyProviderSubscriptionAction(state, planId, options),
                'levelup',
                true
              )
            }
            onSelectSubscriptionModel={(subscriptionId, modelId) =>
              applyActionResult(
                selectSubscriptionModelAction(state, subscriptionId, modelId),
                'click'
              )
            }
            onToggleSubscriptionAutoRenew={(subscriptionId) =>
              setState((prev) => {
                const updated = toggleSubscriptionAutoRenewAction(prev, subscriptionId);
                saveGameState(updated);
                return updated;
              })
            }
            onRenameAccount={(accountId, newDisplayName) =>
              setState((prev) => {
                const updated = renameAiAccountAction(prev, accountId, newDisplayName);
                saveGameState(updated);
                return updated;
              })
            }
            onRenewSubscription={(subscriptionId, newPlanId) =>
              applyActionResult(
                renewOrUpgradeSubscriptionAction(state, subscriptionId, newPlanId),
                'levelup',
                true
              )
            }
            onUnlockRouter={() =>
              applyActionResult(unlockAiRouterAction(state), 'levelup', true)
            }
            onToggleRouterEnabled={(enabled) =>
              setState((prev) => {
                const updated = setAiRouterEnabledAction(prev, enabled);
                saveGameState(updated);
                return updated;
              })
            }
            onChangeFallbackOrder={(fallbackOrder) =>
              setState((prev) => {
                const updated = setAiRouterFallbackOrderAction(prev, fallbackOrder);
                saveGameState(updated);
                return updated;
              })
            }
            onTopUpApiCredits={(accountId, amountUsd) =>
              applyActionResult(topUpApiAccountCreditsAction(state, accountId, amountUsd), 'click')
            }
            onRefreshAiAccountStatus={(accountId) =>
              applyActionResult(refreshAiAccountStatusAction(state, accountId), 'click')
            }
            onUpdateApiBillingSettings={(accountId, settings) =>
              setState((prev) => {
                const updated = updateApiBillingSettingsAction(prev, accountId, settings);
                saveGameState(updated);
                return updated;
              })
            }
            onArchiveModel={(modelId) =>
              setState((prev) => {
                const updated = archiveAiModelAction(prev, modelId);
                saveGameState(updated);
                return updated;
              })
            }
            onRestoreModel={(modelId) =>
              setState((prev) => {
                const updated = restoreAiModelAction(prev, modelId);
                saveGameState(updated);
                return updated;
              })
            }
            onKeepDeprecatedModel={(modelId) =>
              setState((prev) => {
                const updated = keepDeprecatedAiModelAction(prev, modelId);
                saveGameState(updated);
                return updated;
              })
            }
          />
        )}

        {activeWindow === 'studio' && (
          <StudioInfraPanel
            state={state}
            onBuyUpgrade={(id: UpgradeId) =>
              applyActionResult(buyUpgrade(state, id), 'cash_register', true)
            }
            onUpgradeWorldStage={(stageId: WorldStageId) =>
              applyActionResult(upgradeWorldStageAction(state, stageId), 'milestone_launch', true)
            }
            onUpgradeVirtualStage={(vStageId: VirtualStudioStageId) =>
              applyActionResult(
                upgradeVirtualStudioStageAction(state, vStageId),
                'milestone_launch',
                true
              )
            }
            onSwitchSpace={(space) => {
              audioManager.playSfx('office_door');
              setState((prev) => switchActiveSpaceAction(prev, space));
              setActiveWindow(null);
            }}
            onOpenAiPlans={() => openWindow('ai_agents')}
            onOpenProducts={() => openWindow('products')}
          />
        )}
      </GameWindowModal>

      <ToastStack
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((item) => item.id !== id))
        }
        onAction={(action: SuggestedResolutionAction) => {
          if (
            action === 'open_ai_billing' ||
            action === 'switch_ai_account' ||
            action === 'wait_quota_reset'
          ) {
            openWindow('ai_agents');
          } else if (action === 'open_academy') {
            openWindow('academy');
          } else if (
            action === 'open_development' ||
            action === 'review_team_assignments' ||
            action === 'adjust_development_budget' ||
            action === 'review_upgrade_scope'
          ) {
            openWindow('development', 'studio_projects');
          } else if (
            action === 'adjust_marketing_budget' ||
            action === 'open_marketing_management' ||
            action === 'adjust_operating_budget' ||
            action === 'open_products'
          ) {
            openWindow('products');
          }
        }}
      />

      <OfflineModal
        locale={state.locale}
        summary={offlineSummary}
        onClose={() => setOfflineSummary(null)}
      />

      <FinancialLedgerModal
        open={ledgerOpen}
        state={state}
        onClose={() => setLedgerOpen(false)}
        onOpenFinancialDistress={() => setManualDistressOpen(true)}
        onToggleAutoTaxReserve={(enabled) => {
          setState((prev) => setAutoTaxReserveAction(prev, enabled));
        }}
        onApplyBankLoan={(params) => {
          const res = applyForBankLoanAction(state, params);
          if (res.ok) {
            setState(res.state);
            audioManager.playUi('ui_confirm');
          }
        }}
        onRepayBankLoan={(loanId, amountUsd) => {
          const res = repayBankLoanAction(state, loanId, amountUsd);
          if (res.ok) {
            setState(res.state);
            audioManager.playUi('ui_confirm');
          }
        }}
        onOpenGuide={() => {
          setLedgerOpen(false);
          handleOpenGuide('finance_ledger');
        }}
      />

      <EconomyNewsModal
        open={economyNewsOpen}
        state={state}
        initialEventId={focusedNewsEventId}
        onClose={() => {
          setEconomyNewsOpen(false);
          setFocusedNewsEventId(null);
        }}
        onMarkRead={(eventId) => {
          setState((prev) => markNewsEventReadAction(prev, eventId));
        }}
        onMarkAllRead={() => {
          setState((prev) => markAllNewsReadAction(prev));
        }}
      />

      <FinancialDistressModal
        open={
          !timeLapseSession &&
          state.money < 0 &&
          (manualDistressOpen ||
            shouldAutoShowFinancialDistressWarning(
              state.financialDistress,
              state.money,
              state.gameClock.simEpochMs
            ))
        }
        state={state}
        onDismissForToday={() => {
          setManualDistressOpen(false);
          setState((prev) => dismissFinancialDistressWarningAction(prev));
        }}
        onOpenWork={() => {
          setManualDistressOpen(false);
          setState((prev) => dismissFinancialDistressWarningAction(prev));
          openWindow('work');
        }}
        onConfirmBankruptcy={() => {
          setManualDistressOpen(false);
          clearGameState();
          const fresh = createInitialState();
          fresh.locale = appSettingsRef.current.locale;
          fresh.soundEnabled = !appSettingsRef.current.muted;
          fresh.gameClock = setClockSpeed(
            fresh.gameClock,
            appSettingsRef.current.defaultSimSpeed,
            Date.now()
          );
          demoRuntimeTiming.resetAndStart(
            fresh.gameClock.simEpochMs,
            fresh.gameClock.speedMultiplier
          );
          saveGameState(fresh);
          performAutosave(fresh);
          stateRef.current = fresh;
          setState(fresh);
          playtimeSecRef.current = 0;
          setPlaytimeSec(0);
          setOfflineSummary(null);
          setActiveWindow(null);
          setLedgerOpen(false);
          setOfficeBuildMode(false);
          setRoomInspectorOpen(false);
          setDevView('studio_ideas');
          setSelectedProductId(null);
          const distressCopy = getFinancialDistressCopy(fresh.locale);
          pushToast({
            id: `bankruptcy_${Date.now()}`,
            title: distressCopy.bankruptcyToastTitle,
            detail: distressCopy.bankruptcyToastDetail,
            tone: 'warning',
          });
        }}
      />

      <SleepConfirmModal
        open={sleepModalOpen}
        state={state}
        onCancel={() => setSleepModalOpen(false)}
        onConfirmSleep={handleConfirmSleep}
      />

      <PauseMenuModal
        open={pauseMenuOpen}
        state={state}
        playtimeSec={playtimeSec}
        onResume={() => setPauseMenuOpen(false)}
        onOpenSave={() => {
          setPauseMenuOpen(false);
          setInGameSaveMode('save');
        }}
        onOpenLoad={() => {
          setPauseMenuOpen(false);
          setInGameSaveMode('load');
        }}
        onOpenGuide={() => {
          setPauseMenuOpen(false);
          handleOpenGuide();
        }}
        onOpenSettings={() => {
          setPauseMenuOpen(false);
          setInGameSettingsOpen(true);
        }}
        onRequestReset={() => {
          setPauseMenuOpen(false);
          setResetOpen(true);
        }}
        onReturnToMainMenu={handleReturnToMainMenu}
        onExitGame={handleExitFromPause}
      />

      <GuideCenterModal
        open={guideOpen}
        locale={state.locale}
        initialTopicId={guideTopicId}
        progress={guideProgress}
        onClose={() => setGuideOpen(false)}
        onTopicViewed={handleGuideTopicViewed}
        onStartWalkthrough={handleStartWalkthrough}
        onOpenGlossaryVideo={(conceptKey) => setGuideVideoConcept(conceptKey)}
      />

      <GuidedWalkthroughOverlay
        walkthroughId={activeWalkthroughId}
        locale={state.locale}
        activeWindow={activeWindow}
        onEnsureWindow={(win) => {
          if (win === null) setActiveWindow(null);
          else openWindow(win);
        }}
        onComplete={handleCompleteWalkthrough}
        onSkip={() => setActiveWalkthroughId(null)}
      />

      <GlossaryVideoModal
        conceptKey={guideVideoConcept}
        locale={state.locale}
        onClose={() => setGuideVideoConcept(null)}
      />

      {isDemoEdition() &&
        state.demoState?.demoCompleted &&
        !state.demoState?.endingModalDismissed && (
          <DemoEndingModal
            state={state}
            onReviewProducts={() => {
              setState((prev) => setDemoEndingModalDismissedAction(prev, true));
              openWindow('products');
            }}
            onReturnToMainMenu={() => {
              setState((prev) => setDemoEndingModalDismissedAction(prev, true));
              handleReturnToMainMenu(true);
            }}
          />
        )}

      <SaveManagerModal
        open={inGameSaveMode !== null}
        mode={inGameSaveMode ?? 'load'}
        locale={state.locale}
        activeSlotId={activeSlotId}
        currentState={state}
        currentPlaytimeSec={playtimeSec}
        onClose={() => setInGameSaveMode(null)}
        onLoaded={enterLoadedSave}
        onSaved={(slot) => {
          setActiveSlotId(slot.id);
          refreshSaveSummary();
          pushToast({
            id: `saved_${Date.now()}`,
            title: isVietnameseLocale(state.locale) ? 'Đã lưu trò chơi' : 'Game Saved',
            detail: slot.name,
            tone: 'success',
          });
        }}
        onSlotsChanged={refreshSaveSummary}
      />

      <SettingsModal
        open={inGameSettingsOpen}
        settings={appSettings}
        onClose={() => setInGameSettingsOpen(false)}
        onApplied={handleSettingsApplied}
      />

      <ResetModal
        open={resetOpen}
        locale={state.locale}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          clearGameState();
          const fresh = createInitialState();
          fresh.locale = state.locale;
          fresh.soundEnabled = state.soundEnabled;
          saveGameState(fresh);
          performAutosave(fresh);
          setState(fresh);
          setPlaytimeSec(0);
          setOfflineSummary(null);
          setActiveWindow(null);
          setDevView('ideas');
          setSelectedProductId(null);
          setResetOpen(false);
          const freshDict = getDict(fresh.locale);
          pushToast({
            id: `reset_${Date.now()}`,
            title: freshDict.modals.resetToastTitle,
            detail: freshDict.modals.resetToastDetail,
            tone: 'info',
          });
        }}
      />
    </div>
  );
}
