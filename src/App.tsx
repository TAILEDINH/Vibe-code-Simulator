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
import { OfficeBuildToolbar } from './components/OfficeBuildToolbar';
import { OfficeRoomInspector, ProductPodOption } from './components/OfficeRoomInspector';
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
  advanceDay,
  applyBusinessStrategyAction,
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
  completeAcademyLessonAction,
  configureProjectScope,
  createFreeformRoomAction,
  createIndustryDivisionAction,
  createInitialState,
  demolishFreeformRoomAction,
  dismissLearningRecommendationAction,
  dismissAgentProposalAction,
  enrollCourse,
  expandBuildablePlotAction,
  fastForwardGameSimulation,
  launchClientContract,
  launchStudioProjectAction,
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
  removeAiAccountAction,
  removeOfficeObjectAction,
  removeProductWorkAreaAction,
  renameAiAccountAction,
  renameIndustryDivisionAction,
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
  switchProjectAccountAction,
  tickGameSimulation,
  topUpApiAccountCreditsAction,
  rejectOperationalTaskAction,
  toggleOperationalAgentAction,
  toggleSubscriptionAutoRenewAction,
  triggerOperationsCycleAction,
  undoVirtualOfficeAction,
  unlockAiRouterAction,
  updateApiBillingSettingsAction,
  updateProductOperationsAction,
  upgradeVirtualStudioStageAction,
  upgradeWorldStageAction,
  waitProjectForQuotaResetAction,
  workOnProject,
} from './engine/simulation';
import type { ProductUpgradeLaunchOptions } from './engine/simulation';
import type { RoutingStrategy } from './core/ai/types';
import { gameClockScheduler } from './core/clock';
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
import {
  clearGameState,
  flushScheduledSaveGameState,
  loadGameState,
  saveGameState,
  scheduleSaveGameState,
} from './engine/storage';
import { getDict } from './i18n';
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
  const initialLoad = useMemo(() => loadGameState(), []);
  const [state, setState] = useState<GameState>(initialLoad.state);
  const [offlineSummary, setOfflineSummary] = useState<OfflineSummary | null>(
    initialLoad.offlineSummary
  );
  const [activeWindow, setActiveWindow] = useState<WindowId | null>(null);
  const [devView, setDevView] = useState<DevView>('studio_ideas');
  const [academyFilter, setAcademyFilter] = useState<SkillId | 'all'>('all');
  const [academyConceptId, setAcademyConceptId] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedHudAccountId, setSelectedHudAccountId] = useState<string | null>(null);
  const [focusedProjectId, setFocusedProjectId] = useState<string | null>(null);
  const [officeBuildMode, setOfficeBuildMode] = useState(false);
  const [roomDebugOverlay, setRoomDebugOverlay] = useState(false);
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
  const [resetOpen, setResetOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [celebrationNonce, setCelebrationNonce] = useState(0);

  const stateRef = useRef(state);
  stateRef.current = state;
  const d = getDict(state.locale);

  const pushToast = useCallback((toast: ToastMessage) => {
    setToasts((prev) => {
      if (prev.some((item) => item.id === toast.id)) return prev;
      return [...prev.slice(-1), toast];
    });
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== toast.id));
    }, 3600);
  }, []);

  const applyActionResult = useCallback(
    (
      result: ActionResult,
      soundOnSuccess?: 'click' | 'complete' | 'levelup' | 'publish',
      celebrate = false
    ) => {
      if (result.error) {
        pushToast({
          id: `err_${Date.now()}`,
          title: getDict(result.state.locale).toasts.actionUnavailable,
          detail: result.error,
          tone: 'warning',
        });
        return false;
      }
      stateRef.current = result.state;
      setState(result.state);
      scheduleSaveGameState(result.state, 400);
      if (result.toast) pushToast(result.toast);
      if (soundOnSuccess) playCue(soundOnSuccess, result.state.soundEnabled);
      if (celebrate) setCelebrationNonce((n) => n + 1);
      return true;
    },
    [pushToast]
  );

  useEffect(() => {
    document.documentElement.lang = state.locale;
  }, [state.locale]);

  const didMountSaveRef = useRef(false);
  useEffect(() => {
    if (!didMountSaveRef.current) {
      didMountSaveRef.current = true;
      return;
    }
    scheduleSaveGameState(state);
  }, [state]);

  useEffect(() => {
    const onUnload = () => {
      flushScheduledSaveGameState();
      saveGameState(stateRef.current);
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  useEffect(() => {
    return gameClockScheduler.subscribe((now) => {
      setState((prev) => {
        const res = tickGameSimulation(prev, now);
        if (res.toast) {
          window.setTimeout(() => pushToast(res.toast!), 0);
        }
        return res.state;
      });
    });
  }, [pushToast]);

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
      rev += sp.businessMetrics.dailyRevenue;
      exp +=
        sp.businessMetrics.dailyHostingCost +
        sp.businessMetrics.dailyInfraCost +
        sp.businessMetrics.dailyMaintenanceCost;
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
      activeStudioProjectsCount: activeStudio.length,
      activeAgentRoles: Array.from(activeRoleSet),
      hasPendingHitlGate,
      hasPausedQuotaProject,
      routerUnlocked: Boolean(state.aiCore.router?.unlocked),
      routerEnabled: Boolean(state.aiCore.router?.enabled),
      ownedAccountsCount,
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
  ]);

  const openWindow = useCallback(
    (win: WindowId, targetDevView?: DevView, toggleIfSame = false) => {
      if (toggleIfSame && activeWindow === win) {
        setActiveWindow(null);
        return;
      }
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
      }
      if (win === 'products') {
        setSelectedProductId(null);
      }
      setOfficeBuildMode(false);
      setActiveWindow(win);
    },
    [activeWindow]
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search.includes('roomAudit=1')) {
      return;
    }
    const driver = {
      setPhysicalStage: (stageId: WorldStageId, debug: boolean) => {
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
          unlockedBounds: { minX: 0, minY: 0, maxX: 24, maxY: 18 },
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
          unlockedBounds: { minX: 6, minY: 4, maxX: 18, maxY: 14 },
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
      return state.locale === 'vi' ? 'AI Factory Tổng' : 'AI Factory Root';
    }
    if (effectiveHierarchy.activeView === 'industry') {
      const ind = effectiveHierarchy.industries.find(
        (i) => i.id === effectiveHierarchy.activeIndustryId
      );
      return `${ind?.icon ?? '🏢'} ${
        state.locale === 'vi'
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
      (state.locale === 'vi' ? 'Product Studio 2.5D' : 'Product Studio 2.5D');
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
    (res: ActionResult, sound: 'click' | 'complete' | 'levelup' = 'click') => {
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

  const handleSelectBuildCategory = useCallback((cat: BuildToolCategory) => {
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

  return (
    <div className="game-world-root">
      {/* FULL-SCREEN 2.5D STUDIO WORLD */}
      <StudioCanvas
        locale={state.locale}
        sceneState={sceneState}
        onSelectZone={handleZoneClick}
        modalOpen={activeWindow !== null}
        debugOverlay={roomDebugOverlay}
        officeBuildMode={officeBuildMode}
        showBuildButton={
          state.activeSpace === 'virtual' &&
          effectiveHierarchy.activeView === 'product_studio'
        }
        virtualBadgeLabel={virtualBadgeLabel}
        onToggleOfficeBuildMode={() => {
          const nextOpen = !officeBuildMode;
          setOfficeBuildMode(nextOpen);
          if (nextOpen) {
            setActiveWindow(null);
            if (state.activeSpace !== 'virtual') {
              setState((prev) => switchActiveSpaceAction(prev, 'virtual'));
            }
          }
        }}
        onSwitchSpace={(space) => {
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
                toolState={syncedOfficeToolState}
                onSelectRoom={(roomId) => {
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
                  setRoomInspectorOpen(Boolean(roomId));
                }}
            onCreateRoom={(rect) =>
              runOfficeAction(createFreeformRoomAction(stateRef.current, rect), 'complete')
            }
            onToggleWallEdge={(edge, kind) =>
              runOfficeAction(setWallEdgeFeatureAction(stateRef.current, edge, kind))
            }
            onPaintRoomFloor={(roomId) =>
              runOfficeAction(
                paintRoomFloorAction(
                  stateRef.current,
                  roomId,
                  officeToolState.selectedFloorStyle
                )
              )
            }
            onPlaceObject={(params) =>
              runOfficeAction(placeOfficeObjectAction(stateRef.current, params))
            }
            onMoveObject={(instanceId, patch) =>
              runOfficeAction(
                moveOrRotateOfficeObjectAction(stateRef.current, instanceId, patch)
              )
            }
            onRemoveObject={(instanceId) =>
              runOfficeAction(removeOfficeObjectAction(stateRef.current, instanceId))
            }
            onDemolishRoom={(roomId) =>
              runOfficeAction(demolishFreeformRoomAction(stateRef.current, roomId))
            }
            onApplyTemplate={(params) =>
              runOfficeAction(
                applyOfficeTemplateAction(stateRef.current, params),
                'levelup'
              )
            }
            onRotatePreview={() =>
              setOfficeToolState((prev) => ({
                ...prev,
                previewRotationDeg: ((prev.previewRotationDeg + 90) % 360) as
                  | 0
                  | 90
                  | 180
                  | 270,
              }))
            }
            onSelectObject={(instanceId) =>
              setOfficeToolState((prev) => ({ ...prev, selectedObjectId: instanceId }))
            }
            onSelectAgent={(agentKey) =>
              setOfficeToolState((prev) => ({ ...prev, selectedAgentKey: agentKey }))
            }
            onAssignAgentRoom={(agentKey, roomId) =>
              setState((prev) => setManualAgentRoomAction(prev, agentKey, roomId))
            }
            onUndo={() => runOfficeAction(undoVirtualOfficeAction(stateRef.current))}
            onRedo={() => runOfficeAction(redoVirtualOfficeAction(stateRef.current))}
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
                pushToast({
                  id: `err_${Date.now()}`,
                  title: getDict(res.state.locale).toasts.actionUnavailable,
                  detail: res.error,
                  tone: 'warning',
                });
              } else {
                if (res.toast) pushToast(res.toast);
                playCue('complete', res.state.soundEnabled);
              }
            }}
            onCancelConfirmation={() => setPendingBossConfirm(null)}
            onOpenProductAnalytics={(pid) => {
              setCompanyChatOpen(false);
              setSelectedProductId(pid);
              openWindow('products');
            }}
            onOpenProductRegistry={(pid) => {
              setCompanyChatOpen(false);
              setSelectedProductId(pid);
              openWindow('products');
            }}
            onOpenProjectWorkspace={(projId) => {
              setCompanyChatOpen(false);
              setFocusedProjectId(projId);
              openWindow('development', 'project');
            }}
          />
        )}

      {officeBuildMode &&
        state.activeSpace === 'virtual' &&
        effectiveHierarchy.activeView === 'product_studio' && (
        <div
          style={{
            position: 'fixed',
            bottom: 68,
            left: 16,
            right: 16,
            zIndex: 24,
            pointerEvents: 'none',
          }}
        >
          <OfficeBuildToolbar
            office={effectiveVirtualOffice}
            workforce={virtualWorkforce}
            money={state.money}
            language={state.locale}
            toolState={syncedOfficeToolState}
            statusMessage={officeStatusMsg}
            onSelectCategory={handleSelectBuildCategory}
            onSelectItem={(itemId) =>
              setOfficeToolState((prev) => ({
                ...prev,
                activeTool: 'place_item',
                selectedItemId: itemId,
                selectedObjectId: null,
              }))
            }
            onSelectTemplate={(templateId) =>
              setOfficeToolState((prev) => ({
                ...prev,
                activeTool: 'apply_template',
                selectedTemplateId: templateId,
              }))
            }
            onSelectFloorStyle={(style: FloorMaterialStyle) =>
              setOfficeToolState((prev) => ({
                ...prev,
                activeTool: 'flooring',
                selectedFloorStyle: style,
              }))
            }
            onRotate={() =>
              setOfficeToolState((prev) => ({
                ...prev,
                previewRotationDeg: ((prev.previewRotationDeg + 90) % 360) as
                  | 0
                  | 90
                  | 180
                  | 270,
              }))
            }
            onUndo={() => runOfficeAction(undoVirtualOfficeAction(stateRef.current))}
            onRedo={() => runOfficeAction(redoVirtualOfficeAction(stateRef.current))}
            onExpandPlot={(dir) =>
              runOfficeAction(
                expandBuildablePlotAction(stateRef.current, dir),
                'levelup'
              )
            }
            debugOverlay={roomDebugOverlay}
            onToggleDebugOverlay={() => setRoomDebugOverlay((v) => !v)}
            onCloseBuildMode={() => setOfficeBuildMode(false)}
          />
        </div>
      )}

      {roomInspectorOpen &&
        selectedRoom &&
        state.activeSpace === 'virtual' &&
        effectiveHierarchy.activeView === 'product_studio' &&
        activeWindow === null && (
          <div
            style={{
              position: 'fixed',
              top: 112,
              right: 16,
              zIndex: 25,
              pointerEvents: 'none',
            }}
          >
            <OfficeRoomInspector
              office={effectiveVirtualOffice}
              room={selectedRoom}
              workforce={virtualWorkforce}
              productOptions={productPodOptions}
              language={state.locale}
              onClose={() => setRoomInspectorOpen(false)}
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
        onToggleSound={() =>
          setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
        }
        onToggleLocale={(loc: Locale) =>
          setState((prev) => setLocale(prev, loc))
        }
        onRequestReset={() => setResetOpen(true)}
        onOpenAiQuota={() => openWindow('ai_agents')}
      />

      <ProjectActivityCenter
        state={state}
        onFocusProject={(projId) => {
          setFocusedProjectId(projId ?? null);
          openWindow('development', 'studio_projects');
        }}
      />

      {!(state.activeSpace === 'virtual' && effectiveHierarchy.activeView !== 'product_studio') && (
        <ObjectiveTracker
          state={state}
          onNavigate={(win, subDev) => openWindow(win, subDev)}
        />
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
        onChangeSpeed={(speed) =>
          setState((prev) => setGameClockSpeed(prev, speed))
        }
        onFastForward={(simMinutes) =>
          applyActionResult(fastForwardGameSimulation(state, simMinutes), 'complete', true)
        }
        onEndDay={() => applyActionResult(advanceDay(state), 'click')}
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
        onClose={() => setActiveWindow(null)}
      >
        {activeWindow === 'work' && (
          <WorkScreen
            state={state}
            onDoJob={(jobId) =>
              applyActionResult(startWorkShiftAction(state, jobId), 'click')
            }
            onRest={() => applyActionResult(startRestAction(state), 'click')}
            onEndDay={() => applyActionResult(advanceDay(state), 'click')}
          />
        )}

        {activeWindow === 'development' && (
          <DevelopmentScreen
            state={state}
            activeView={devView}
            focusedProjectId={focusedProjectId}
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
            onEndDay={() => applyActionResult(advanceDay(state), 'click')}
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
            onWaitForQuotaReset={(projectId) =>
              applyActionResult(
                waitProjectForQuotaResetAction(state, projectId),
                'click'
              )
            }
            onFastForward={(simMin) =>
              applyActionResult(
                fastForwardGameSimulation(state, simMin),
                'complete',
                true
              )
            }
            onOpenMyProducts={() => openWindow('products')}
            onOpenAcademyConcept={(conceptId) => {
              setAcademyConceptId(conceptId);
              setAcademyFilter('all');
              setActiveWindow('academy');
            }}
          />
        )}

        {activeWindow === 'academy' && (
          <SkillAcademy
            key={`${academyFilter}_${academyConceptId ?? 'default'}`}
            state={state}
            initialSkillFilter={academyFilter}
            initialConceptId={academyConceptId}
            onEnrollCourse={(courseId) =>
              applyActionResult(enrollCourse(state, courseId), 'click')
            }
            onStudyModule={() =>
              applyActionResult(studyCourseModule(state), 'levelup', true)
            }
            onSubmitAcademyAnswer={(qId, ans) => {
              const res = submitAcademyQuizAnswerAction(state, qId, ans);
              applyActionResult(res, res.evaluation.isCorrect ? 'levelup' : 'click', res.evaluation.isCorrect);
              return { evaluation: res.evaluation, xpAwarded: res.xpAwarded };
            }}
            onDismissAcademyRecommendation={(recId) =>
              setState((prev) => dismissLearningRecommendationAction(prev, recId))
            }
            onSaveLessonStep={(lessonId, step) =>
              setState((prev) => saveAcademyLessonStepAction(prev, lessonId, step))
            }
            onCompleteLesson={(lessonId) =>
              setState((prev) => completeAcademyLessonAction(prev, lessonId))
            }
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
            onLaunchStudioMarketing={(productId, campaignId, aiAssisted) =>
              applyActionResult(
                startMarketingActivityAction(state, productId, campaignId, Boolean(aiAssisted)),
                'click'
              )
            }
            onUpdateMonetization={(productId, model: ProductMonetizationModel, pricingUsd) =>
              applyActionResult(
                setProductMonetizationAction(state, productId, model, pricingUsd),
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
            onFastForward={(simMin) =>
              applyActionResult(fastForwardGameSimulation(state, simMin), 'complete', true)
            }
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
            onUpdateApiBillingSettings={(accountId, settings) =>
              setState((prev) => {
                const updated = updateApiBillingSettingsAction(prev, accountId, settings);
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
              applyActionResult(buyUpgrade(state, id), 'levelup', true)
            }
            onUpgradeWorldStage={(stageId: WorldStageId) =>
              applyActionResult(upgradeWorldStageAction(state, stageId), 'levelup', true)
            }
            onUpgradeVirtualStage={(vStageId: VirtualStudioStageId) =>
              applyActionResult(
                upgradeVirtualStudioStageAction(state, vStageId),
                'levelup',
                true
              )
            }
            onSwitchSpace={(space) => {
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
      />

      <OfflineModal
        locale={state.locale}
        summary={offlineSummary}
        onClose={() => setOfflineSummary(null)}
      />

      <ResetModal
        open={resetOpen}
        locale={state.locale}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          clearGameState();
          const fresh = createInitialState();
          fresh.locale = state.locale;
          saveGameState(fresh);
          setState(fresh);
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
