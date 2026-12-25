import { isVietnameseLocale } from '../i18n/locales';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  FastForward,
  Layers,
  Lightbulb,
  Lock,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  GAME_CLOCK_TIMEZONE,
  PROVIDER_LIST,
  PROVIDER_REGISTRY,
  formatResetDiagnostics,
  getAccountCanonicalStatus,
  getAccountDisplayName,
  getAccountQuotaStatus,
  getAccountsByProvider,
  getActiveSubscriptions,
  getEffectiveQuotaClockMs,
  getModelDisplayName,
  getPlanDisplayName,
  getProviderDisplayName,
  getSelectableModelsForSubscription,
} from '../core/ai';
import {
  computeAcademyGameplayModifiers,
  evaluateGateOptionCompetency,
  evaluateProjectSetupCompetencies,
} from '../core/academy';
import { getCompetencyUiCopy } from '../i18n/competencyCopy';
import {
  resolvePlayerFacingError,
  sanitizeErrorForPlayer,
} from '../core/errors';
import {
  CORE_FEATURE_BY_ID,
  MAX_CORE_FEATURES,
  MAX_TOTAL_FEATURES,
  TARGET_AUDIENCE_BY_ID,
  TARGET_AUDIENCE_CATALOG,
  type CoreFeatureId,
  type FeaturePriority,
  type ProductStrategyConfig,
  computeFeatureWorkloadMultipliers,
  evaluateProductMarketFit,
  getCompatibleCoreFeatures,
  getRecommendedStrategyForCategory,
} from '../core/products';
import {
  ProjectAgentRole,
  ProjectAutonomyMode,
  ProjectMonetizationChoice,
  ProjectSetupConfig,
  STUDIO_IDEA_CATALOG,
  StudioIdeaCategory,
  StudioProject,
  computeProjectUsageBreakdown,
  evaluateProjectPreflight,
  getLocalizedHumanGate,
  getLocalizedIdeaTemplate,
  isProjectRouterAutomatic,
  partitionStudioProjects,
  resolveComplexityTier,
} from '../core/projects';
import { getCompanyOperationalCounters } from '../engine/simulation';
import type { ProjectComplexityTier } from '../config/balance';
import {
  DEMO_MAX_CONCURRENT_PROJECTS,
  DEMO_MAX_LAUNCHED_PRODUCTS,
  DEMO_UNAVAILABLE_LABEL,
  getDemoActiveProjectCount,
  getDemoLaunchesCompleted,
  getDemoLaunchesRemaining,
  isDemoCategoryAllowed,
  isDemoEdition,
  isDemoProviderAllowed,
} from '../core/demo';
import { formatCompactTokens, formatCurrency, formatUsdCost } from '../i18n/format';
import { getProviderRecoveryCopy } from '../i18n/providerRecoveryCopy';
import { GameState } from '../types/game';
import { CompactAiSelectionBar } from './CompactAiSelectionBar';
import { MarketResearchPanel } from './MarketResearchPanel';
import { evaluateProjectSetupGate } from '../core/economy';
import type { MarketResearchDepth } from '../core/economy/types';
import {
  ProjectCompletionHero,
  ProjectDevWorkspace,
  TenStagePipelineStepper,
} from './ProjectDevWorkspace';
import {
  AgentRoleAvatar,
  GameIcon,
  ProjectResultsVisual,
  ProviderEmblem,
  QuotaReservoir,
} from './visuals';
import { shortcutManager } from '../core/shortcuts';

interface StudioProjectsPanelProps {
  state: GameState;
  mode: 'studio_ideas' | 'studio_projects';
  focusedProjectId?: string | null;
  onFocusProject?: (projectId: string | null) => void;
  onLaunchProject: (setup: ProjectSetupConfig) => void;
  onSubmitHumanGate: (projectId: string, optionId: string) => void;
  onSwitchProjectAccount?: (
    projectId: string,
    targetAccountId: string,
    newModelId?: string
  ) => void;
  onCancelProject?: (projectId: string) => void;
  onWaitForQuotaReset?: (projectId: string) => void;
  onRefreshAiAccountStatus?: (accountId: string) => void;
  onTopUpApiCredits?: (accountId: string, amountUsd: number) => void;
  onUpdateApiBillingSettings?: (
    accountId: string,
    settings: {
      monthlyBudgetUsd?: number | null;
      creditOveragesEnabled?: boolean;
      autoRechargeEnabled?: boolean;
      autoRechargeThresholdUsd?: number;
      autoRechargeAmountUsd?: number;
    }
  ) => void;
  onFastForward: (simMinutes: number) => void;
  isTimeLapseActive?: boolean;
  onOpenAiWindow: () => void;
  onSwitchMode: (mode: 'studio_ideas' | 'studio_projects') => void;
  onOpenMyProducts?: () => void;
  onOpenAcademyConcept?: (conceptId: string) => void;
  onStartMarketResearch?: (params: {
    productCategoryId: StudioIdeaCategory;
    industryId: string;
    regionId: string;
    segmentId: string;
    depth: MarketResearchDepth;
    taxonomySelection?: import('../core/economy/types').MarketTaxonomySelection;
    gameComplexity?: import('../core/economy/types').GameComplexityAssessment;
  }) => void;
  onCancelMarketResearch?: (reportId: string) => void;
  onConfirmResearchProductName?: (reportId: string, productName: string) => void;
}

const CATEGORY_LABELS: Record<StudioIdeaCategory, { vi: string; en: string; accent: string }> = {
  website: { vi: 'Website', en: 'Website', accent: '#14b8a6' },
  mobile_app: { vi: 'App Di động', en: 'Mobile App', accent: '#0ea5e9' },
  desktop_software: { vi: 'Phần mềm Desktop', en: 'Desktop App', accent: '#3b82f6' },
  game: { vi: 'Game', en: 'Game', accent: '#a855f7' },
  automation_tool: { vi: 'Tự động hóa', en: 'Automation', accent: '#0ea5e9' },
  marketing_campaign: { vi: 'Marketing', en: 'Marketing', accent: '#8b5cf6' },
  content_system: { vi: 'Nội dung AI', en: 'Content System', accent: '#a855f7' },
  research_product: { vi: 'Nghiên cứu', en: 'Research', accent: '#3b82f6' },
  data_analysis: { vi: 'Phân tích Dữ liệu', en: 'Data Analytics', accent: '#14b8a6' },
  digital_product: { vi: 'Sản phẩm Số', en: 'Digital Product', accent: '#8b5cf6' },
};

const ALL_ROLES: Array<{ id: ProjectAgentRole; vi: string; en: string }> = [
  { id: 'planner', vi: 'Planner', en: 'Planner' },
  { id: 'researcher', vi: 'Researcher', en: 'Researcher' },
  { id: 'designer', vi: 'Designer', en: 'Designer' },
  { id: 'architect', vi: 'Architect', en: 'Architect' },
  { id: 'coder', vi: 'Coder (3 Sub-Agents)', en: 'Coder (3 Sub-Agents)' },
  { id: 'qa', vi: 'QA Engineer', en: 'QA Engineer' },
  { id: 'reviewer', vi: 'Reviewer', en: 'Reviewer' },
];

const STATE_LABELS: Record<string, { vi: string; en: string }> = {
  draft: { vi: 'Bản nháp', en: 'Draft' },
  planning: { vi: 'Đang lập kế hoạch', en: 'Planning' },
  requirements_review: { vi: 'Chờ duyệt Yêu cầu (HITL)', en: 'Requirements Review (HITL)' },
  research: { vi: 'Đang nghiên cứu thị trường', en: 'Researching' },
  design: { vi: 'Đang thiết kế UX/UI', en: 'Designing' },
  design_approval: { vi: 'Chờ duyệt Thiết kế (HITL)', en: 'Design Approval (HITL)' },
  architecture_review: { vi: 'Chờ duyệt Kiến trúc (HITL)', en: 'Architecture Review (HITL)' },
  implementation: { vi: 'Đang lập trình song song', en: 'Parallel Implementation' },
  milestone_review: { vi: 'Chờ duyệt Cột mốc (HITL)', en: 'Milestone Review (HITL)' },
  qa: { vi: 'Đang kiểm thử QA', en: 'QA Testing' },
  qa_review: { vi: 'Chờ duyệt QA (HITL)', en: 'QA Review (HITL)' },
  final_review: { vi: 'Chờ nghiệm thu Cuối (HITL)', en: 'Final Acceptance (HITL)' },
  revising: { vi: 'Đang chỉnh sửa theo phản hồi', en: 'Revising' },
  waiting_for_resources: { vi: 'Tạm dừng — Hết hạn mức AI', en: 'Paused — Quota Exhausted' },
  paused: { vi: 'Tạm dừng', en: 'Paused' },
  completed: { vi: 'Hoàn thành & Bàn giao', en: 'Completed' },
  failed: { vi: 'Thất bại', en: 'Failed' },
  cancelled: { vi: 'Đã hủy', en: 'Cancelled' },
};

export function StudioProjectsPanel({
  state,
  mode,
  focusedProjectId,
  onFocusProject,
  onLaunchProject,
  onSubmitHumanGate,
  onSwitchProjectAccount,
  onCancelProject,
  onWaitForQuotaReset,
  onRefreshAiAccountStatus,
  onTopUpApiCredits,
  onUpdateApiBillingSettings,
  onFastForward,
  isTimeLapseActive = false,
  onOpenAiWindow,
  onSwitchMode,
  onOpenMyProducts,
  onOpenAcademyConcept,
  onStartMarketResearch,
  onCancelMarketResearch,
  onConfirmResearchProductName,
}: StudioProjectsPanelProps) {
  const isVi = isVietnameseLocale(state.locale);
  const recoveryCopy = getProviderRecoveryCopy(state.locale);
  const _tz = GAME_CLOCK_TIMEZONE;
  void _tz;
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs
  );
  const activeSubs = useMemo(
    () => getActiveSubscriptions(state.aiCore),
    [state.aiCore]
  );
  const accountsByProvider = useMemo(
    () => getAccountsByProvider(state.aiCore),
    [state.aiCore]
  );

  const [expandedPanelsByProj, setExpandedPanelsByProj] = useState<
    Record<string, { review?: boolean; logs?: boolean; artifacts?: boolean }>
  >({});
  const [projectListTab, setProjectListTab] = useState<'active' | 'history'>('active');

  const toggleProjectSection = (
    projId: string,
    section: 'review' | 'logs' | 'artifacts',
    defaultVal = false
  ) => {
    setExpandedPanelsByProj((prev) => {
      const cur = prev[projId] ?? {};
      const nextVal = !(cur[section] ?? defaultVal);
      return {
        ...prev,
        [projId]: { ...cur, [section]: nextVal },
      };
    });
  };

  // Contextual Project Workflow shortcuts (active only while Development window is open)
  useEffect(() => {
    const { active: activeProjects } = partitionStudioProjects(state.studioProjects);
    const unsubs = [
      shortcutManager.registerHandler('project.tab_ideas', () => {
        onSwitchMode('studio_ideas');
        return true;
      }),
      shortcutManager.registerHandler('project.tab_active', () => {
        onSwitchMode('studio_projects');
        return true;
      }),
      shortcutManager.registerHandler('project.prev_project', () => {
        if (mode !== 'studio_projects' || activeProjects.length === 0) return false;
        const curIdx = activeProjects.findIndex((p) => p.id === focusedProjectId);
        const nextIdx =
          curIdx <= 0 ? activeProjects.length - 1 : curIdx - 1;
        onFocusProject?.(activeProjects[nextIdx].id);
        return true;
      }),
      shortcutManager.registerHandler('project.next_project', () => {
        if (mode !== 'studio_projects' || activeProjects.length === 0) return false;
        const curIdx = activeProjects.findIndex((p) => p.id === focusedProjectId);
        const nextIdx =
          curIdx < 0 || curIdx >= activeProjects.length - 1 ? 0 : curIdx + 1;
        onFocusProject?.(activeProjects[nextIdx].id);
        return true;
      }),
      shortcutManager.registerHandler('project.toggle_logs', () => {
        if (mode !== 'studio_projects' || activeProjects.length === 0) return false;
        const target =
          activeProjects.find((p) => p.id === focusedProjectId) ?? activeProjects[0];
        if (!target) return false;
        toggleProjectSection(target.id, 'logs', false);
        return true;
      }),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [mode, state.studioProjects, focusedProjectId, onFocusProject, onSwitchMode]);

  // Idea Board & 4-Step Project Setup state
  const [categoryFilter, setCategoryFilter] = useState<'all' | StudioIdeaCategory>('all');
  const [workspaceTab, setWorkspaceTab] = useState<'research' | 'setup'>('research');
  const [activeResearchScope, setActiveResearchScope] = useState<{
    productCategoryId: StudioIdeaCategory;
    marketId: string;
    taxonomyScopedKey?: string;
  } | null>(null);
  const [isCustomIdea, setIsCustomIdea] = useState(false);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string>(
    STUDIO_IDEA_CATALOG[0].id
  );
  const selectedTemplate = useMemo(
    () =>
      STUDIO_IDEA_CATALOG.find((i) => i.id === selectedIdeaId) ??
      STUDIO_IDEA_CATALOG[0],
    [selectedIdeaId]
  );
  const localizedSelectedTemplate = useMemo(
    () => getLocalizedIdeaTemplate(selectedTemplate, state.locale),
    [selectedTemplate, state.locale]
  );

  const [title, setTitle] = useState(() =>
    getLocalizedIdeaTemplate(selectedTemplate, state.locale).title
  );
  const [titleEditedByUser, setTitleEditedByUser] = useState(false);
  const [customCategory, setCustomCategory] = useState<StudioIdeaCategory>('website');
  const [vision, setVision] = useState(() =>
    getLocalizedIdeaTemplate(selectedTemplate, state.locale).concept
  );
  const [visionEditedByUser, setVisionEditedByUser] = useState(false);
  const [mainProblem, setMainProblem] = useState(() =>
    getLocalizedIdeaTemplate(selectedTemplate, state.locale).mainProblem
  );
  const [problemEditedByUser, setProblemEditedByUser] = useState(false);
  const [strategy, setStrategy] = useState<ProductStrategyConfig>(() =>
    getRecommendedStrategyForCategory(selectedTemplate.category)
  );
  const [customAudienceName, setCustomAudienceName] = useState('');
  const [customAudiencePain, setCustomAudiencePain] = useState('');
  const [customAudienceWtp, setCustomAudienceWtp] = useState(18);
  const [selectedDirectionId, setSelectedDirectionId] = useState<string>(
    selectedTemplate.designDirections[0]?.id ?? ''
  );

  // Sync untouched template defaults when switching VI <-> EN, never overwriting player-authored titles/copy
  useEffect(() => {
    if (isCustomIdea) {
      if (!titleEditedByUser) {
        setTitle(isVietnameseLocale(state.locale) ? 'Ý tưởng Dự án Tùy chỉnh' : 'Custom AI Product Concept');
      }
      return;
    }
    const loc = getLocalizedIdeaTemplate(selectedTemplate, state.locale);
    if (!titleEditedByUser) setTitle(loc.title);
    if (!visionEditedByUser) setVision(loc.concept);
    if (!problemEditedByUser) setMainProblem(loc.mainProblem);
  }, [
    state.locale,
    selectedTemplate,
    isCustomIdea,
    titleEditedByUser,
    visionEditedByUser,
    problemEditedByUser,
  ]);

  const visualDirection = useMemo(() => {
    const matched =
      localizedSelectedTemplate.designDirections.find((d) => d.id === selectedDirectionId) ??
      localizedSelectedTemplate.designDirections[0];
    return matched?.label ?? (isVi ? 'Tối giản Hiện đại' : 'Modern Minimalist');
  }, [localizedSelectedTemplate, selectedDirectionId, isVi]);

  const [priority, setPriority] = useState<'speed' | 'balanced' | 'quality'>('balanced');
  const [scope, setScope] = useState<'mvp' | 'standard' | 'ambitious'>('mvp');
  const [complexityTier, setComplexityTier] = useState<ProjectComplexityTier>(() =>
    resolveComplexityTier('mvp', selectedTemplate.category)
  );
  const [monetizationModel, setMonetizationModel] =
    useState<ProjectMonetizationChoice>('saas');
  const [autonomyMode, setAutonomyMode] = useState<ProjectAutonomyMode>('balanced');
  const [contextFocusMode, setContextFocusMode] = useState<'focused' | 'auto' | 'bloated'>('focused');
  const [qualityTarget, setQualityTarget] = useState(75);
  const [deadlineDays] = useState(4);
  const [teamRoles, setTeamRoles] = useState<ProjectAgentRole[]>([
    'planner',
    'researcher',
    'designer',
    'architect',
    'coder',
    'qa',
    'reviewer',
  ]);

  // Step 1 -> Step 2 -> Step 3 selection state
  const [selectedProviderId, setSelectedProviderId] = useState<string>(
    activeSubs[0]?.providerId ?? PROVIDER_LIST[0]?.id ?? 'google'
  );
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    activeSubs[0]?.accountId ?? ''
  );
  const [selectedModelId, setSelectedModelId] = useState<string>(
    activeSubs[0]?.selectedModelId ?? ''
  );
  const [expandedTimelineId, setExpandedTimelineId] = useState<string | null>(null);

  // Manual switching inline state per paused project
  const [switchOpenForProjId, setSwitchOpenForProjId] = useState<string | null>(null);
  const [switchTargetAcctId, setSwitchTargetAcctId] = useState<string>('');
  const [switchTargetModelId, setSwitchTargetModelId] = useState<string>('');
  const [cancelConfirmProjId, setCancelConfirmProjId] = useState<string | null>(null);

  // Keep Provider -> Account -> Model synchronized cleanly
  const providerAccounts = useMemo(
    () =>
      (accountsByProvider[selectedProviderId] ?? []).filter(
        (a) => a.subscriptionActive && a.status === 'active'
      ),
    [accountsByProvider, selectedProviderId]
  );

  useEffect(() => {
    const validAcct = providerAccounts.find((a) => a.id === selectedAccountId);
    const fallbackAcct = validAcct ?? providerAccounts[0];
    if (!fallbackAcct) {
      if (selectedAccountId !== '') setSelectedAccountId('');
      if (selectedModelId !== '') setSelectedModelId('');
      return;
    }
    if (fallbackAcct.id !== selectedAccountId) {
      setSelectedAccountId(fallbackAcct.id);
    }
    const sub = fallbackAcct.subscriptionInstanceId
      ? state.aiCore.subscriptions?.[fallbackAcct.subscriptionInstanceId]
      : undefined;
    const selectable = sub
      ? getSelectableModelsForSubscription(state.aiCore, sub.id)
      : [];
    if (
      selectable.length > 0 &&
      !selectable.some((m) => m.id === selectedModelId)
    ) {
      setSelectedModelId(sub?.selectedModelId ?? selectable[0].id);
    }
  }, [providerAccounts, selectedAccountId, selectedModelId, state.aiCore]);

  const activeCategory: StudioIdeaCategory = isCustomIdea
    ? customCategory
    : selectedTemplate.category;

  const compatibleFeatures = useMemo(
    () => getCompatibleCoreFeatures(activeCategory),
    [activeCategory]
  );

  const effectiveStrategy: ProductStrategyConfig = useMemo(() => {
    const validIds = new Set(compatibleFeatures.map((f) => f.id));
    const filteredSelected = strategy.selectedFeatures.filter((f) => validIds.has(f.featureId));
    return {
      configured: true,
      audienceId: strategy.audienceId,
      customAudience:
        strategy.audienceId === 'custom'
          ? {
              name: customAudienceName.trim() || (isVi ? 'Phân khúc Tùy chỉnh' : 'Custom Segment'),
              painPoint: customAudiencePain.trim() || mainProblem,
              priceSensitivity: customAudienceWtp <= 10 ? 'high' : customAudienceWtp <= 30 ? 'medium' : 'low',
              wtpMaxUsd: Math.max(5, customAudienceWtp),
              preferredChannels: ['mkt_community', 'mkt_content', 'mkt_social_ads'],
            }
          : undefined,
      selectedFeatures: filteredSelected,
      deliveredFeatureIds: [],
    };
  }, [
    compatibleFeatures,
    strategy,
    customAudienceName,
    customAudiencePain,
    customAudienceWtp,
    mainProblem,
    isVi,
  ]);

  const strategyWorkload = useMemo(
    () => computeFeatureWorkloadMultipliers(effectiveStrategy),
    [effectiveStrategy]
  );

  const previewDefaultPrice =
    monetizationModel === 'none' || monetizationModel === 'advertising'
      ? 0
      : monetizationModel === 'b2b_service'
      ? 99
      : monetizationModel === 'one_time'
      ? 29
      : 12;

  const pmfPreview = useMemo(
    () =>
      evaluateProductMarketFit({
        strategy: effectiveStrategy,
        pricingUsd: previewDefaultPrice,
        qualityScore: qualityTarget,
        usePlannedForPreview: true,
      }),
    [effectiveStrategy, previewDefaultPrice, qualityTarget]
  );

  const selectTemplate = (tplId: string, syncCategory = true) => {
    setIsCustomIdea(false);
    setSelectedIdeaId(tplId);
    const tpl =
      STUDIO_IDEA_CATALOG.find((i) => i.id === tplId) ?? STUDIO_IDEA_CATALOG[0];
    if (syncCategory) {
      setCategoryFilter(tpl.category);
    }
    if (!isDemoEdition() && onStartMarketResearch) {
      setWorkspaceTab('research');
    }
    const loc = getLocalizedIdeaTemplate(tpl, state.locale);
    setTitle(loc.title);
    setTitleEditedByUser(false);
    setVision(loc.concept);
    setVisionEditedByUser(false);
    setMainProblem(loc.mainProblem);
    setProblemEditedByUser(false);
    setStrategy(getRecommendedStrategyForCategory(tpl.category));
    setSelectedDirectionId(tpl.designDirections[0]?.id ?? '');
    setComplexityTier(resolveComplexityTier(scope, tpl.category));
  };

  const toggleStrategyFeature = (featureId: CoreFeatureId) => {
    setStrategy((prev) => {
      const exists = prev.selectedFeatures.find((f) => f.featureId === featureId);
      if (exists) {
        if (prev.selectedFeatures.length <= 1) return prev;
        return {
          ...prev,
          selectedFeatures: prev.selectedFeatures.filter((f) => f.featureId !== featureId),
        };
      }
      if (prev.selectedFeatures.length >= MAX_TOTAL_FEATURES) return prev;
      const coreCount = prev.selectedFeatures.filter((f) => f.priority === 'core').length;
      const defaultPriority: FeaturePriority = coreCount < 2 ? 'core' : 'supporting';
      return {
        ...prev,
        selectedFeatures: [...prev.selectedFeatures, { featureId, priority: defaultPriority }],
      };
    });
  };

  const setStrategyFeaturePriority = (featureId: CoreFeatureId, nextPriority: FeaturePriority) => {
    setStrategy((prev) => {
      if (nextPriority === 'core') {
        const otherCoreCount = prev.selectedFeatures.filter(
          (f) => f.featureId !== featureId && f.priority === 'core'
        ).length;
        if (otherCoreCount >= MAX_CORE_FEATURES) return prev;
      }
      return {
        ...prev,
        selectedFeatures: prev.selectedFeatures.map((f) =>
          f.featureId === featureId ? { ...f, priority: nextPriority } : f
        ),
      };
    });
  };

  const selectedAccount = providerAccounts.find((a) => a.id === selectedAccountId);
  const selectedSub = selectedAccount?.subscriptionInstanceId
    ? state.aiCore.subscriptions?.[selectedAccount.subscriptionInstanceId]
    : undefined;
  const selectableModels = useMemo(
    () =>
      selectedSub
        ? getSelectableModelsForSubscription(state.aiCore, selectedSub.id)
        : [],
    [state.aiCore, selectedSub]
  );
  const selectedAcctQuota = selectedAccount
    ? getAccountQuotaStatus(state.aiCore, selectedAccount.id, quotaNowMs)
    : null;
  const routerActive = Boolean(
    state.aiCore.router?.unlocked && state.aiCore.router?.enabled
  );

  const resolvedAudienceText =
    effectiveStrategy.audienceId === 'custom'
      ? effectiveStrategy.customAudience?.name ?? (isVi ? 'Đối tượng Tùy chỉnh' : 'Custom Audience')
      : isVi
      ? TARGET_AUDIENCE_BY_ID[effectiveStrategy.audienceId].nameVi
      : TARGET_AUDIENCE_BY_ID[effectiveStrategy.audienceId].nameEn;

  const resolvedCoreFeatureLabels = useMemo(
    () =>
      effectiveStrategy.selectedFeatures.map((sf) => {
        const spec = CORE_FEATURE_BY_ID[sf.featureId];
        return spec ? (isVi ? spec.nameVi : spec.nameEn) : sf.featureId;
      }),
    [effectiveStrategy.selectedFeatures, isVi]
  );

  const setupConfig: ProjectSetupConfig = useMemo(
    () => ({
      ideaId: isCustomIdea ? 'custom_concept' : selectedTemplate.id,
      title: title.trim() || localizedSelectedTemplate.title,
      category: activeCategory,
      vision: vision.trim() || localizedSelectedTemplate.concept,
      targetAudience: resolvedAudienceText,
      mainProblem: mainProblem.trim() || localizedSelectedTemplate.mainProblem,
      coreFeatures:
        resolvedCoreFeatureLabels.length > 0
          ? resolvedCoreFeatureLabels
          : localizedSelectedTemplate.defaultFeatures,
      productStrategy: effectiveStrategy,
      visualDirection,
      priority,
      scope,
      complexityTier,
      monetizationModel,
      qualityTarget,
      deadlineDays,
      budgetUsd: 0,
      providerId: selectedAccount?.providerId ?? selectedProviderId,
      accountId: selectedAccount?.id ?? '',
      subscriptionInstanceId: selectedSub?.id ?? '',
      mainModelId: selectedModelId,
      fallbackModelId: selectableModels[1]?.id ?? null,
      useRouterPolicy: routerActive,
      autonomyMode,
      teamRoles,
      contextFocusMode,
      skills: state.skills,
      academy: computeAcademyGameplayModifiers(state.academy, state.skills),
    }),
    [
      isCustomIdea,
      selectedTemplate,
      localizedSelectedTemplate,
      title,
      activeCategory,
      vision,
      resolvedAudienceText,
      mainProblem,
      resolvedCoreFeatureLabels,
      effectiveStrategy,
      visualDirection,
      priority,
      scope,
      complexityTier,
      monetizationModel,
      qualityTarget,
      deadlineDays,
      selectedAccount,
      selectedProviderId,
      selectedSub,
      selectedModelId,
      selectableModels,
      routerActive,
      autonomyMode,
      teamRoles,
      contextFocusMode,
      state.skills,
      state.academy,
    ]
  );

  const preflight = useMemo(
    () =>
      evaluateProjectPreflight(
        state.aiCore,
        setupConfig,
        state.studioProjects,
        quotaNowMs
      ),
    [state.aiCore, setupConfig, state.studioProjects, quotaNowMs]
  );

  const filteredCatalog = useMemo(
    () =>
      STUDIO_IDEA_CATALOG.filter(
        (i) => categoryFilter === 'all' || i.category === categoryFilter
      ),
    [categoryFilter]
  );

  const toggleRole = (role: ProjectAgentRole) => {
    setTeamRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  if (mode === 'studio_projects') {
    const { active: activeProjects, history: historyProjects } = partitionStudioProjects(
      state.studioProjects
    );
    const counters = getCompanyOperationalCounters(state);
    const displayedProjects =
      projectListTab === 'active' ? activeProjects : historyProjects;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          className="inset-panel"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong>
              {isVi ? 'Điều phối Phát triển AI:' : 'AI Development Orchestrator:'}
            </strong>
            <span className="pill pill-teal mono" style={{ fontSize: 10.5 }}>
              {isVi ? 'Đang chạy:' : 'Active Dev:'} {counters.activeDevProjects}
            </span>
            <span className="pill mono" style={{ fontSize: 10.5 }}>
              {isVi ? 'Lịch sử:' : 'History:'} {counters.completedProjects}
            </span>
            <span className="pill mono" style={{ fontSize: 10.5 }}>
              {isVi ? 'Sản phẩm:' : 'Products:'} {counters.productsCount}
            </span>
            {counters.activeOpsTeams > 0 && (
              <span className="pill pill-teal mono" style={{ fontSize: 10.5 }}>
                {isVi ? 'Vận hành AI:' : 'Ops Teams:'} {counters.activeOpsTeams}
              </span>
            )}
            {counters.runningMarketingCampaigns > 0 && (
              <span className="pill mono" style={{ fontSize: 10.5 }}>
                Mkt: {counters.runningMarketingCampaigns}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={isTimeLapseActive}
              onClick={() => onFastForward(60)}
            >
              <FastForward size={12} /> +1{isVi ? 'g' : 'h'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={isTimeLapseActive}
              onClick={() => onFastForward(120)}
            >
              <FastForward size={12} /> +2{isVi ? 'g' : 'h'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={isTimeLapseActive}
              onClick={() => onFastForward(300)}
            >
              <FastForward size={12} /> +5{isVi ? 'g' : 'h'}
            </button>
            <button
              type="button"
              className="btn-dev-primary btn-sm"
              onClick={() => onSwitchMode('studio_ideas')}
            >
              <Plus size={12} /> {isVi ? 'Khởi tạo Dự án mới' : 'New AI Project'}
            </button>
          </div>
        </div>

        {/* Clean Active Projects vs Completed/Archived Project History Switcher */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${projectListTab === 'active' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setProjectListTab('active')}
          >
            {isVi ? `Dự án AI Đang thực hiện (${activeProjects.length})` : `Active AI Projects (${activeProjects.length})`}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${projectListTab === 'history' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setProjectListTab('history')}
          >
            {isVi ? `Lịch sử & Đã bàn giao (${historyProjects.length})` : `Project History / Completed (${historyProjects.length})`}
          </button>
        </div>

        {displayedProjects.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 28 }}>
            <p style={{ margin: '0 0 12px', color: 'var(--ink-secondary)' }}>
              {projectListTab === 'active'
                ? isVi
                  ? 'Chưa có dự án đang chạy.'
                  : 'No active projects.'
                : isVi
                ? 'Chưa có lịch sử dự án.'
                : 'No project history yet.'}
            </p>
            {projectListTab === 'active' && (
              <button
                type="button"
                className="btn-dev-primary btn-md"
                onClick={() => onSwitchMode('studio_ideas')}
              >
                <Lightbulb size={15} />
                {isVi ? 'Mở Bảng Ý tưởng AI' : 'Open AI Idea Board'}
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {displayedProjects.map((proj: StudioProject) => {
              const provName =
                PROVIDER_REGISTRY[proj.providerId]?.name ?? proj.providerId;
              const liveQuota = proj.accountId
                ? getAccountQuotaStatus(state.aiCore, proj.accountId, quotaNowMs)
                : null;
              const reqPauseTokens = Math.max(1, proj.pauseInfo?.requiredTokens ?? 1);
              const pauseModel = state.aiCore.models[proj.mainModelId];
              const estPauseCostUsd = pauseModel
                ? Math.max(
                    0.001,
                    (reqPauseTokens / 1_000_000) *
                      ((pauseModel.pricing.standardInputPerMillion ?? 1) * 0.65 +
                        (pauseModel.pricing.outputPerMillion ?? 3) * 0.35)
                  )
                : 0.01;
              const canonicalAcct = proj.accountId
                ? getAccountCanonicalStatus(
                    state.aiCore,
                    proj.accountId,
                    quotaNowMs,
                    reqPauseTokens,
                    estPauseCostUsd
                  )
                : null;
              const projRouterAutomatic = isProjectRouterAutomatic(state.aiCore, proj);
              const liveTasks = state.gameClock.scheduledActivities.filter(
                (a) =>
                  a.payload?.studioProjectId === proj.id &&
                  a.status === 'in_progress'
              );
              const isExpanded = expandedTimelineId === proj.id;
              const assignedAcct = state.aiCore.accounts[proj.accountId];
              const isAssignedAcctRemoved = !assignedAcct || Boolean(assignedAcct.removedAt);
              const isAssignedAcctInactive = Boolean(
                assignedAcct &&
                  (!assignedAcct.subscriptionActive || assignedAcct.status !== 'active')
              );
              const isTerminalProj =
                proj.state === 'completed' ||
                proj.state === 'cancelled' ||
                proj.state === 'failed';
              const needsProviderRecovery =
                !isTerminalProj &&
                (proj.state === 'waiting_for_resources' ||
                  proj.state === 'paused' ||
                  proj.waitingReason === 'manual_account_selection' ||
                  isAssignedAcctRemoved ||
                  isAssignedAcctInactive ||
                  Boolean(proj.pauseInfo));

              const statusLabel =
                proj.pauseInfo?.reason === 'account_removed' ||
                proj.providerRecoveryReason === 'account_deleted'
                  ? recoveryCopy.statusAccountRemoved
                  : proj.pauseInfo?.reason === 'provider_reassignment_required' ||
                    (needsProviderRecovery && isAssignedAcctRemoved)
                  ? recoveryCopy.statusProviderRequired
                  : proj.pauseInfo?.reason === 'subscription_inactive'
                  ? recoveryCopy.statusSubscriptionExpired
                  : proj.pauseInfo?.reason === 'model_unavailable' ||
                    proj.pauseInfo?.reason === 'model_incompatible'
                  ? recoveryCopy.statusModelUnavailable
                  : proj.state === 'waiting_for_resources'
                  ? proj.pauseInfo?.reason === 'budget_exhausted'
                    ? recoveryCopy.statusBudgetExhausted
                    : proj.pauseInfo?.reason === 'rate_limited'
                    ? recoveryCopy.statusRateLimited
                    : STATE_LABELS[proj.state]?.[isVi ? 'vi' : 'en'] ?? proj.state
                  : STATE_LABELS[proj.state]?.[isVi ? 'vi' : 'en'] ?? proj.state;

              // Target account candidate setup for Manual Switching / Provider Recovery
              const switchCandidates = Object.values(state.aiCore.accounts).filter(
                (a) => a.id !== proj.accountId && !a.removedAt && a.subscriptionActive
              );
              const isSwitchOpen = switchOpenForProjId === proj.id;
              const chosenSwitchAcct = isSwitchOpen
                ? state.aiCore.accounts[switchTargetAcctId] ?? switchCandidates[0]
                : undefined;
              const chosenSwitchSub = chosenSwitchAcct?.subscriptionInstanceId
                ? state.aiCore.subscriptions?.[chosenSwitchAcct.subscriptionInstanceId]
                : undefined;
              const chosenSwitchModels = chosenSwitchSub
                ? getSelectableModelsForSubscription(state.aiCore, chosenSwitchSub.id)
                : [];
              const supportsCurrentModel = chosenSwitchModels.some(
                (m) => m.id === proj.mainModelId
              );
              const resolvedSwitchModel = supportsCurrentModel
                ? proj.mainModelId
                : chosenSwitchModels.some((m) => m.id === switchTargetModelId)
                ? switchTargetModelId
                : chosenSwitchModels[0]?.id ?? '';
              const chosenSwitchBlockReason: string | null = (() => {
                if (!chosenSwitchAcct) return null;
                if (isDemoEdition() && !isDemoProviderAllowed(chosenSwitchAcct.providerId)) {
                  return recoveryCopy.reasonDemoLocked;
                }
                const candSub = chosenSwitchAcct.subscriptionInstanceId
                  ? state.aiCore.subscriptions?.[chosenSwitchAcct.subscriptionInstanceId]
                  : undefined;
                if (
                  chosenSwitchAcct.removedAt ||
                  !chosenSwitchAcct.subscriptionActive ||
                  chosenSwitchAcct.status !== 'active' ||
                  !candSub ||
                  candSub.status !== 'active'
                ) {
                  return recoveryCopy.reasonInactive;
                }
                const candCanon = getAccountCanonicalStatus(
                  state.aiCore,
                  chosenSwitchAcct.id,
                  quotaNowMs,
                  1,
                  0.01,
                  state.money
                );
                if (candCanon.blockingReason === 'insufficient_prepaid_credits') {
                  return recoveryCopy.reasonCreditLow;
                }
                if (candCanon.blockingReason === 'insufficient_wallet_for_overage') {
                  return isVi
                    ? 'Ví tiền không đủ để chi vượt hạn mức tín dụng AI'
                    : 'Insufficient wallet balance for AI credit overages';
                }
                if (candCanon.blockingReason === 'monthly_spending_cap_reached') {
                  return recoveryCopy.reasonCapReached;
                }
                if (
                  candCanon.blockingReason === 'session_quota_exhausted' ||
                  candCanon.blockingReason === 'weekly_quota_exhausted'
                ) {
                  return recoveryCopy.reasonQuotaEmpty;
                }
                if (
                  candCanon.blockingReason === 'provider_overloaded' ||
                  candCanon.blockingReason === 'rpd_limit_exceeded'
                ) {
                  return recoveryCopy.reasonOverloaded;
                }
                if (chosenSwitchAcct.activeConcurrency >= chosenSwitchAcct.maxConcurrency) {
                  return recoveryCopy.reasonConcurrencyFull;
                }
                if (chosenSwitchModels.length === 0) {
                  return recoveryCopy.reasonIncompatibleModel;
                }
                return null;
              })();

              return (
                <div
                  key={proj.id}
                  className="card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    boxShadow:
                      focusedProjectId === proj.id
                        ? '0 0 0 2px var(--teal)'
                        : undefined,
                    borderColor:
                      focusedProjectId === proj.id
                        ? 'var(--teal)'
                        : proj.state === 'waiting_for_resources' || proj.activeGate
                        ? 'var(--amber-dark)'
                        : proj.state === 'completed'
                        ? 'var(--teal)'
                        : undefined,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <ProviderEmblem providerId={proj.providerId} size={28} title={provName} />
                        <strong style={{ fontSize: 15 }}>{proj.title}</strong>
                        <span
                          className={`pill ${
                            needsProviderRecovery || proj.activeGate
                              ? 'pill-amber'
                              : proj.state === 'completed'
                              ? 'pill-teal'
                              : ''
                          }`}
                          style={{ fontSize: 11 }}
                        >
                          {statusLabel}
                        </span>
                        {proj.waitingReason && (
                          <span className="pill" style={{ fontSize: 10 }}>
                            {proj.waitingReason === 'quota_reset'
                              ? recoveryCopy.statusQuotaExhausted
                              : proj.waitingReason === 'manual_account_selection'
                              ? recoveryCopy.statusProviderRequired
                              : proj.waitingReason === 'human_approval'
                              ? isVi
                                ? 'Chờ Phê duyệt'
                                : 'Awaiting Approval'
                              : proj.waitingReason === 'concurrency_availability'
                              ? isVi
                                ? 'Chờ Luồng Trống'
                                : 'Waiting for Slot'
                              : recoveryCopy.statusProviderUnavailable}
                          </span>
                        )}
                        {proj.state !== 'completed' && proj.state !== 'cancelled' && (
                          <span
                            className={`pill ${projRouterAutomatic ? 'pill-teal' : ''}`}
                            style={{ fontSize: 10 }}
                          >
                            {projRouterAutomatic
                              ? isVi
                                ? 'Auto Router'
                                : 'Auto Router'
                              : proj.manualAccountOverride
                              ? isVi
                                ? 'Khóa Thủ công'
                                : 'Manual Lock'
                              : isVi
                              ? 'Thủ công'
                              : 'Manual'}
                          </span>
                        )}
                        <span className="pill mono" style={{ fontSize: 10 }}>
                          {proj.complexityTier ?? proj.scope} • {proj.monetizationModel ?? 'saas'}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                        {CATEGORY_LABELS[proj.category]?.[isVi ? 'vi' : 'en']} •{' '}
                        <strong>{provName}</strong> →{' '}
                        <strong>{getAccountDisplayName(proj.accountId, state.aiCore.accounts)}</strong> (<span className="mono">{getModelDisplayName(proj.mainModelId, state.aiCore.models)}</span>)
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', fontSize: 12 }}>
                      <div>
                        {isVi ? 'Chất lượng:' : 'Quality:'}{' '}
                        <strong className="mono">{Math.round(proj.qualityScore)}/100</strong> •{' '}
                        {isVi ? 'Lỗi mở:' : 'Defects:'}{' '}
                        <strong className="mono">{proj.openDefects}</strong>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                        Token:{' '}
                        <strong className="mono">
                          {formatCompactTokens(proj.totalTokensUsed, state.locale)}
                        </strong>{' '}
                        • {formatUsdCost(proj.totalCostUsd, state.locale)}
                      </div>
                    </div>
                  </div>

                  {/* 1. Prominent Overall Project Completion Banner (Topmost Hierarchy) */}
                  <ProjectCompletionHero
                    project={proj}
                    liveTasks={liveTasks}
                    simEpochMs={state.gameClock.simEpochMs}
                    locale={state.locale}
                  />

                  {/* 2. 10-Stage Sequential Development Pipeline Underneath */}
                  <TenStagePipelineStepper project={proj} locale={state.locale} />

                  {/* Live Account Quota Tank OR Demo API Pay-As-You-Go Balance Status */}
                  {liveQuota && proj.state !== 'completed' && (
                    canonicalAcct?.credit.isPaygApi ? (
                      <div
                        className="card"
                        style={{
                          padding: '8px 10px',
                          background: 'var(--bg-soft)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                          fontSize: 11.5,
                        }}
                      >
                        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                          <span className="pill pill-teal" style={{ fontSize: 10.5 }}>
                            API Pay-As-You-Go
                          </span>
                          <span>
                            {isVi ? 'Số dư API:' : 'API Balance:'}{' '}
                            <strong className="mono">
                              {formatCurrency(canonicalAcct.credit.prepaidCreditBalanceUsd ?? 0, state.locale)}
                            </strong>
                          </span>
                          <span>
                            {isVi ? 'Đã chi kỳ này:' : 'Spent:'}{' '}
                            <strong className="mono">
                              {formatCurrency(canonicalAcct.restrictions.spentThisPeriodUsd, state.locale)}
                            </strong>
                          </span>
                          {canonicalAcct.restrictions.monthlySpendingCapUsd !== null && (
                            <span>
                              {isVi ? 'Trần tháng:' : 'Cap:'}{' '}
                              <strong className="mono">
                                {formatCurrency(canonicalAcct.restrictions.monthlySpendingCapUsd, state.locale)}
                              </strong>
                            </span>
                          )}
                        </div>
                        <span
                          className={`pill ${canonicalAcct.eligible ? 'pill-teal' : 'pill-amber'}`}
                          style={{ fontSize: 10.5 }}
                        >
                          {isVi ? canonicalAcct.statusBadgeVi : canonicalAcct.statusBadgeEn}
                        </span>
                      </div>
                    ) : (
                      <div className="grid-2" style={{ gap: 7 }}>
                        <QuotaReservoir
                          locale={state.locale}
                          label={isVi ? 'Hạn mức Model (5g)' : '5h Model Quota'}
                          usedTokens={liveQuota.fiveHour.quotaUsed}
                          reservedTokens={liveQuota.fiveHour.quotaReserved}
                          remainingTokens={liveQuota.fiveHour.quotaRemaining}
                          totalTokens={liveQuota.fiveHour.quotaTotal}
                          resetLabel={
                            liveQuota.fiveHour.resetAt && liveQuota.fiveHour.resetAt > quotaNowMs
                              ? (() => {
                                  const sd = formatResetDiagnostics(
                                    liveQuota.fiveHour.resetAt!,
                                    quotaNowMs,
                                    state.locale
                                  );
                                  return `${sd.clockOnlyLabel} (${sd.countdownLabel})`;
                                })()
                              : isVi
                              ? 'Chưa kích hoạt'
                              : 'Inactive'
                          }
                          windowKind="five_hour"
                          compact
                        />
                        <QuotaReservoir
                          locale={state.locale}
                          label={isVi ? 'Tuần (TK)' : 'Weekly Account Pool'}
                          usedTokens={liveQuota.weekly.quotaUsed}
                          reservedTokens={liveQuota.weekly.quotaReserved}
                          remainingTokens={liveQuota.weekly.quotaRemaining}
                          totalTokens={liveQuota.weekly.quotaTotal}
                          resetLabel={
                            liveQuota.weekly.resetAt && liveQuota.weekly.resetAt > quotaNowMs
                              ? (() => {
                                  const wd = formatResetDiagnostics(
                                    liveQuota.weekly.resetAt!,
                                    quotaNowMs,
                                    state.locale
                                  );
                                  return `${wd.nextResetLabel.split(',')[0]} (${wd.countdownLabel})`;
                                })()
                              : '--'
                          }
                          windowKind="weekly"
                          compact
                        />
                      </div>
                    )
                  )}

                  {/* Always-visible Gate / Blocker placement goes immediately after pipeline & resource tanks */}

                  {/* Paused / Provider Recovery — Always-Accessible Diagnostics & Change AI Provider Controls */}
                  {needsProviderRecovery && (() => {
                    const liveBlocker = canonicalAcct?.blockingReason ?? null;
                    const live5hRemaining =
                      canonicalAcct?.quota.sessionRemainingTokens ??
                      liveQuota?.fiveHour.quotaRemaining ??
                      proj.pauseInfo?.quotaRemaining ??
                      0;
                    const live5hTotal =
                      canonicalAcct?.quota.sessionTotalTokens ??
                      liveQuota?.fiveHour.quotaTotal ??
                      proj.pauseInfo?.quotaTotal ??
                      0;
                    const liveResetAt =
                      projRouterAutomatic && proj.pauseInfo?.resetAt && proj.pauseInfo.resetAt > quotaNowMs
                        ? proj.pauseInfo.resetAt
                        : liveBlocker === 'weekly_quota_exhausted'
                        ? canonicalAcct?.quota.weeklyResetAt ?? liveQuota?.weekly.resetAt ?? proj.pauseInfo?.resetAt ?? null
                        : liveBlocker === 'session_quota_exhausted'
                        ? canonicalAcct?.quota.sessionResetAt ?? liveQuota?.fiveHour.resetAt ?? proj.pauseInfo?.resetAt ?? null
                        : liveBlocker === 'cooldown_active'
                        ? canonicalAcct?.restrictions.cooldownUntilMs ?? proj.pauseInfo?.resetAt ?? null
                        : proj.pauseInfo?.resetAt ?? null;
                    const isAccountMissingOrDeleted =
                      isAssignedAcctRemoved ||
                      proj.pauseInfo?.reason === 'account_removed' ||
                      proj.pauseInfo?.reason === 'provider_reassignment_required' ||
                      proj.providerRecoveryReason === 'account_deleted' ||
                      proj.providerRecoveryReason === 'missing_reference';
                    const isCapReached = liveBlocker === 'monthly_spending_cap_reached';
                    const isCreditLow =
                      liveBlocker === 'insufficient_prepaid_credits' ||
                      liveBlocker === 'insufficient_wallet_for_overage';
                    const hasEnoughTokensForNextTurn =
                      Boolean(canonicalAcct?.credit.isPaygApi) ||
                      !proj.pauseInfo?.requiredTokens ||
                      live5hRemaining >= proj.pauseInfo.requiredTokens;
                    const isEligibleNow =
                      !isAccountMissingOrDeleted &&
                      !isAssignedAcctInactive &&
                      Boolean(canonicalAcct?.eligible && hasEnoughTokensForNextTurn);
                    const routerCheckedMultiple =
                      projRouterAutomatic && (proj.pauseInfo?.routerCheckedAccountsCount ?? 0) > 1;
                    const suggestedCap = isCapReached && canonicalAcct
                      ? Math.max(500, Math.ceil((canonicalAcct.restrictions.spentThisPeriodUsd + 150) / 100) * 100)
                      : 500;
                    const origSnap = proj.originalProviderSnapshot;
                    const origLabel = origSnap
                      ? `${origSnap.providerName} — ${origSnap.accountDisplayName}${origSnap.modelName ? ` (${origSnap.modelName})` : ''}`
                      : `${provName} — ${getAccountDisplayName(proj.accountId, state.aiCore.accounts)}`;

                    const pauseTitle = isAccountMissingOrDeleted
                      ? proj.pauseInfo?.reason === 'account_removed' ||
                        proj.providerRecoveryReason === 'account_deleted'
                        ? recoveryCopy.bannerTitleAccountRemoved
                        : recoveryCopy.bannerTitleProviderRequired
                      : isEligibleNow
                      ? recoveryCopy.statusReadyToResume
                      : routerCheckedMultiple
                      ? isVi
                        ? `Tất cả ${proj.pauseInfo?.routerCheckedAccountsCount} tài khoản khả dụng trong Router đang tạm hết tài nguyên`
                        : `All ${proj.pauseInfo?.routerCheckedAccountsCount} Eligible Router Accounts Currently Unavailable`
                      : isCapReached
                      ? isVi
                        ? 'Đã chạm Giới hạn Chi tiêu Tháng (Monthly Spending Cap)'
                        : 'Monthly Spending Cap Reached — Prepaid Credits Locked'
                      : isCreditLow
                      ? recoveryCopy.statusBudgetExhausted
                      : proj.pauseInfo?.reason === 'subscription_inactive' || isAssignedAcctInactive
                      ? recoveryCopy.statusSubscriptionExpired
                      : proj.pauseInfo?.reason === 'context_window_exceeded'
                      ? isVi
                        ? 'Vượt cửa sổ Ngữ cảnh Model — Dự án tạm dừng'
                        : 'Model Context Window Exceeded — Project paused'
                      : proj.pauseInfo?.reason === 'rate_limited'
                      ? recoveryCopy.statusRateLimited
                      : proj.pauseInfo?.reason === 'model_unavailable' || proj.pauseInfo?.reason === 'model_incompatible'
                      ? recoveryCopy.statusModelUnavailable
                      : proj.pauseInfo?.reason === 'account_unavailable' || proj.pauseInfo?.reason === 'account_inactive'
                      ? recoveryCopy.statusProviderUnavailable
                      : proj.pauseInfo?.reason === 'monthly_quota_exhausted'
                      ? recoveryCopy.statusQuotaExhausted
                      : proj.interruptedTask
                      ? recoveryCopy.statusInterruptedTask
                      : recoveryCopy.bannerTitleProviderRequired;

                    const pauseMessage = isAccountMissingOrDeleted
                      ? proj.pauseInfo?.reason === 'account_removed' ||
                        proj.providerRecoveryReason === 'account_deleted'
                        ? recoveryCopy.bannerDescAccountRemoved
                        : recoveryCopy.bannerDescProviderRequired
                      : routerCheckedMultiple && proj.pauseInfo
                      ? isVi
                        ? `Router đã kiểm tra ${proj.pauseInfo.routerCheckedAccountsCount} tài khoản và chưa có tài khoản nào đủ hạn mức/credit cho lượt tiếp theo. Dự án sẽ tự động tiếp tục ngay khi tài khoản đầu tiên hồi phục.`
                        : sanitizeErrorForPlayer(proj.pauseInfo.message, state.locale).fullMessage
                      : canonicalAcct && !isEligibleNow
                      ? isVi
                        ? canonicalAcct.summaryVi
                        : canonicalAcct.summaryEn
                      : proj.pauseInfo
                      ? sanitizeErrorForPlayer(proj.pauseInfo.message, state.locale).fullMessage
                      : recoveryCopy.bannerDescInterrupted;

                    const pauseHint = isAccountMissingOrDeleted
                      ? recoveryCopy.bannerPreservedNote
                      : routerCheckedMultiple && proj.pauseInfo?.routerAccountSummaries?.length
                      ? proj.pauseInfo.routerAccountSummaries.join(' • ')
                      : canonicalAcct
                      ? isVi
                        ? canonicalAcct.actionHintVi
                        : canonicalAcct.actionHintEn
                      : recoveryCopy.bannerPreservedNote;

                    return (
                    <div
                      className="card"
                      style={{
                        background: isEligibleNow
                          ? 'var(--status-success-bg)'
                          : isCapReached || isCreditLow
                          ? 'var(--status-danger-bg)'
                          : 'var(--status-warning-bg)',
                        border: isEligibleNow
                          ? '1.5px solid var(--status-success-border)'
                          : isCapReached || isCreditLow
                          ? '1.5px solid var(--status-danger-border)'
                          : '1.5px solid var(--status-warning-border)',
                        color: 'var(--text-primary)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 7,
                          fontWeight: 800,
                          fontSize: 13.5,
                          color: isEligibleNow
                            ? 'var(--status-success-text)'
                            : isCapReached || isCreditLow
                            ? 'var(--status-danger-text)'
                            : 'var(--status-warning-text)',
                        }}
                      >
                        <AlertTriangle
                          size={16}
                          color={
                            isEligibleNow
                              ? 'var(--status-success-text)'
                              : isCapReached || isCreditLow
                              ? 'var(--status-danger-text)'
                              : 'var(--status-warning-text)'
                          }
                        />
                        <span>{pauseTitle}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 600 }}>
                        {pauseMessage}
                      </div>
                      {pauseHint && (
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          {pauseHint}
                        </div>
                      )}
                      <div style={{ fontSize: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 6 }}>
                        <div>
                          <strong>{recoveryCopy.originalConfigLabel}:</strong> {origLabel}
                        </div>
                        <div>
                          <strong>{recoveryCopy.progressPreservedLabel}:</strong>{' '}
                          <span className="mono">{Math.round(proj.progressPct)}%</span> ({formatCompactTokens(proj.totalTokensUsed, state.locale)} • {formatUsdCost(proj.totalCostUsd, state.locale)})
                        </div>
                        <div>
                          <strong>{isVi ? 'Nhà cung cấp:' : 'Provider:'}</strong> {provName}
                        </div>
                        <div>
                          <strong>{isVi ? 'Tài khoản:' : 'Account:'}</strong>{' '}
                          {getAccountDisplayName(proj.pauseInfo?.accountId ?? proj.accountId, state.aiCore.accounts)}
                        </div>
                        <div>
                          <strong>Model:</strong> <span className="mono">{getModelDisplayName(proj.pauseInfo?.modelId ?? proj.mainModelId, state.aiCore.models)}</span>
                        </div>
                        <div>
                          <strong>{isVi ? 'Hạn mức 5g (Live):' : '5h Quota (Live):'}</strong>{' '}
                          <span className="mono">
                            {formatCompactTokens(live5hRemaining, state.locale)} /{' '}
                            {formatCompactTokens(live5hTotal, state.locale)}
                          </span>
                        </div>
                        {canonicalAcct?.credit.isPaygApi && (
                          <>
                            <div>
                              <strong>{isVi ? 'API Prepaid Credit:' : 'API Prepaid Credit:'}</strong>{' '}
                              <span
                                className="mono"
                                style={{
                                  color:
                                    (canonicalAcct.credit.availablePrepaidAfterReservationsUsd ?? 0) > 0
                                      ? 'var(--status-success-text)'
                                      : 'var(--status-danger-text)',
                                  fontWeight: 700,
                                }}
                              >
                                {formatCurrency(canonicalAcct.credit.prepaidCreditBalanceUsd ?? 0, state.locale)}
                              </span>
                              {canonicalAcct.reservations.reservedCostUsd > 0.001 && (
                                <span className="mono" style={{ color: 'var(--text-muted)', marginLeft: 4 }}>
                                  ({isVi ? 'giữ' : 'res.'} {formatUsdCost(canonicalAcct.reservations.reservedCostUsd, state.locale)})
                                </span>
                              )}
                            </div>
                            <div>
                              <strong>{isVi ? 'Chi tháng / Trần:' : 'Monthly Spend / Cap:'}</strong>{' '}
                              <span
                                className="mono"
                                style={{ color: isCapReached ? 'var(--status-danger-text)' : 'var(--text-primary)', fontWeight: isCapReached ? 800 : 600 }}
                              >
                                {formatCurrency(canonicalAcct.restrictions.spentThisPeriodUsd, state.locale)} /{' '}
                                {canonicalAcct.restrictions.monthlySpendingCapUsd !== null
                                  ? formatCurrency(canonicalAcct.restrictions.monthlySpendingCapUsd, state.locale)
                                  : isVi
                                  ? 'Không giới hạn'
                                  : 'Unlimited'}
                              </span>
                            </div>
                          </>
                        )}
                        {!isAccountMissingOrDeleted && (
                          <div>
                            <strong>{isVi ? 'Reset tiếp theo:' : 'Next reset:'}</strong>{' '}
                            <span className="mono">
                              {liveResetAt && liveResetAt > quotaNowMs
                                ? (() => {
                                    const pd = formatResetDiagnostics(
                                      liveResetAt,
                                      quotaNowMs,
                                      state.locale
                                    );
                                    return `${pd.nextResetLabel} (${isVi ? 'Còn' : 'in'} ${pd.countdownLabel})`;
                                  })()
                                : '--'}
                            </span>
                          </div>
                        )}
                        <div>
                          <strong>Checkpoint:</strong> {proj.pauseInfo?.checkpointTaskName ?? proj.interruptedTask?.taskName ?? proj.state}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {onRefreshAiAccountStatus && proj.accountId && !isAccountMissingOrDeleted && (
                          <button
                            type="button"
                            className={`btn btn-sm ${isEligibleNow ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => onRefreshAiAccountStatus(proj.accountId)}
                          >
                            <RefreshCw size={12} />
                            {isVi ? 'Làm mới & Tiếp tục' : 'Refresh Status & Resume'}
                          </button>
                        )}

                        {isCapReached && onUpdateApiBillingSettings && proj.accountId && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                onUpdateApiBillingSettings(proj.accountId, {
                                  monthlyBudgetUsd: suggestedCap,
                                })
                              }
                            >
                              <Sparkles size={12} />
                              {isVi
                                ? `Nâng trần lên ${formatCurrency(suggestedCap, state.locale)} & Tiếp tục`
                                : `Raise Cap to ${formatCurrency(suggestedCap, state.locale)} & Resume`}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() =>
                                onUpdateApiBillingSettings(proj.accountId, {
                                  monthlyBudgetUsd: null,
                                })
                              }
                            >
                              {isVi ? 'Bỏ giới hạn tháng & Tiếp tục' : 'Set Unlimited Cap & Resume'}
                            </button>
                          </>
                        )}

                        {isCreditLow && onTopUpApiCredits && proj.accountId && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={state.money < 100}
                            onClick={() => onTopUpApiCredits(proj.accountId, 100)}
                          >
                            <Plus size={12} />
                            {isVi
                              ? `Nạp +${formatCurrency(100, state.locale)} & Tiếp tục`
                              : `Top Up +${formatCurrency(100, state.locale)} & Resume`}
                          </button>
                        )}

                        <button
                          type="button"
                          data-testid={`change-ai-provider-btn-${proj.id}`}
                          className={`btn btn-sm ${isAccountMissingOrDeleted ? 'btn-primary' : 'btn-outline'}`}
                          onClick={() => {
                            if (isSwitchOpen) {
                              setSwitchOpenForProjId(null);
                            } else {
                              setSwitchOpenForProjId(proj.id);
                              const firstCand = switchCandidates[0];
                              setSwitchTargetAcctId(firstCand?.id ?? '');
                              setSwitchTargetModelId('');
                            }
                          }}
                        >
                          <RefreshCw size={12} />
                          {recoveryCopy.changeProviderAction}
                        </button>

                        {onWaitForQuotaReset &&
                          proj.pauseInfo &&
                          !proj.pauseInfo.waitingForReset &&
                          !isCapReached &&
                          !isCreditLow &&
                          !isAccountMissingOrDeleted &&
                          !isAssignedAcctInactive && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => onWaitForQuotaReset(proj.id)}
                          >
                            <Clock size={12} />
                            {isVi ? 'Chờ Reset Hạn mức' : 'Wait for Quota Reset'}
                          </button>
                        )}

                        {proj.pauseInfo?.waitingForReset && (
                          <span className="pill pill-teal" style={{ fontSize: 11.5 }}>
                            <Clock size={12} />{' '}
                            {isVi
                              ? 'Đang chờ Reset Hạn mức — sẽ tự động chạy tiếp'
                              : 'Waiting for quota reset — auto-resume armed'}
                          </span>
                        )}

                        {onCancelProject && (
                          <button
                            type="button"
                            data-testid={`cancel-project-btn-${proj.id}`}
                            className="btn btn-ghost btn-sm"
                            style={{ marginLeft: 'auto', color: 'var(--status-danger-text)' }}
                            onClick={() => setCancelConfirmProjId(proj.id)}
                          >
                            {recoveryCopy.cancelProjectAction}
                          </button>
                        )}
                      </div>

                      {cancelConfirmProjId === proj.id && onCancelProject && (
                        <div
                          className="inset-panel"
                          style={{
                            border: '1px solid var(--status-danger-border)',
                            background: 'var(--status-danger-bg)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            flexWrap: 'wrap',
                            fontSize: 12,
                          }}
                        >
                          <div>
                            <strong>{recoveryCopy.cancelProjectConfirmTitle}</strong>{' '}
                            <span>{recoveryCopy.cancelProjectConfirmBody}</span>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setCancelConfirmProjId(null)}
                            >
                              {recoveryCopy.cancelLabel}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                onCancelProject(proj.id);
                                setCancelConfirmProjId(null);
                              }}
                            >
                              {recoveryCopy.cancelProjectConfirmYes}
                            </button>
                          </div>
                        </div>
                      )}

                      {isSwitchOpen && (
                        <div
                          className="inset-panel"
                          style={{
                            background: 'var(--surface-panel)',
                            border: '1px solid var(--border-default)',
                            color: 'var(--text-primary)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          {switchCandidates.length === 0 ? (
                            <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span>{recoveryCopy.noCompatibleAccountNote}</span>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={onOpenAiWindow}
                              >
                                {recoveryCopy.openProviderStoreAction}
                              </button>
                            </div>
                          ) : (
                            <>
                              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
                                <strong>{recoveryCopy.selectTargetAccountLabel}</strong>
                                <select
                                  value={chosenSwitchAcct?.id ?? ''}
                                  onChange={(e) => {
                                    setSwitchTargetAcctId(e.target.value);
                                    setSwitchTargetModelId('');
                                  }}
                                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                                >
                                  {switchCandidates.map((cand) => {
                                    const q = getAccountQuotaStatus(state.aiCore, cand.id, quotaNowMs);
                                    const pName = PROVIDER_REGISTRY[cand.providerId]?.name ?? cand.providerId;
                                    const isCandPayg =
                                      cand.budget.billingModel === 'pay_as_you_go_api' ||
                                      typeof cand.budget.prepaidCreditBalanceUsd === 'number';
                                    return (
                                      <option key={cand.id} value={cand.id}>
                                        {isCandPayg
                                          ? `${pName} — ${cand.displayName} (API ${formatCurrency(cand.budget.prepaidCreditBalanceUsd ?? 0, state.locale)} credit)`
                                          : `${pName} — ${cand.displayName} (5h ${formatCompactTokens(q?.fiveHour.quotaRemaining ?? 0, state.locale)} · Wk ${formatCompactTokens(q?.weekly.quotaRemaining ?? 0, state.locale)})`}
                                      </option>
                                    );
                                  })}
                                </select>
                              </label>

                              {chosenSwitchBlockReason && (
                                <div style={{ fontSize: 11.5, color: 'var(--status-danger-text)', fontWeight: 700 }}>
                                  {chosenSwitchBlockReason}
                                </div>
                              )}

                              {chosenSwitchAcct && !supportsCurrentModel && (
                                <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
                                  <span style={{ color: 'var(--amber-dark)', fontWeight: 700 }}>
                                    {recoveryCopy.selectModelLabel} ({getProviderDisplayName(chosenSwitchAcct.providerId)})
                                  </span>
                                  <select
                                    value={resolvedSwitchModel}
                                    onChange={(e) => setSwitchTargetModelId(e.target.value)}
                                    style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                                  >
                                    {chosenSwitchModels.map((m) => (
                                      <option key={m.id} value={m.id}>
                                        {m.officialName}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              )}

                              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => setSwitchOpenForProjId(null)}
                                >
                                  {recoveryCopy.cancelLabel}
                                </button>
                                <button
                                  type="button"
                                  data-testid={`confirm-reassign-btn-${proj.id}`}
                                  className="btn-dev-primary btn-sm"
                                  disabled={
                                    !chosenSwitchAcct ||
                                    Boolean(chosenSwitchBlockReason) ||
                                    (!supportsCurrentModel && !resolvedSwitchModel)
                                  }
                                  onClick={() => {
                                    if (!chosenSwitchAcct || chosenSwitchBlockReason) return;
                                    onSwitchProjectAccount?.(
                                      proj.id,
                                      chosenSwitchAcct.id,
                                      supportsCurrentModel ? undefined : resolvedSwitchModel
                                    );
                                    setSwitchOpenForProjId(null);
                                  }}
                                >
                                  {proj.interruptedTask
                                    ? recoveryCopy.retryInterruptedAction
                                    : recoveryCopy.confirmReassignAction}
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    );
                  })()}

                  {/* Human-in-the-Loop Gate Review Box */}
                  {proj.activeGate && (() => {
                    const locGate = getLocalizedHumanGate(proj.activeGate, state.locale);
                    return (
                    <div
                      className="card"
                      style={{
                        background: 'var(--amber-soft)',
                        borderColor: 'var(--amber-dark)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 13.5 }}>
                        <ShieldAlert size={16} color="var(--amber-dark)" />
                        <span>{locGate.title}</span>
                      </div>
                      <div style={{ fontSize: 12.5 }}>{locGate.summary}</div>
                      {locGate.proposedFeatures &&
                        locGate.proposedFeatures.length > 0 && (
                          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                            {locGate.proposedFeatures.map((feat) => (
                              <span key={feat} className="pill" style={{ fontSize: 11 }}>
                                {feat}
                              </span>
                            ))}
                          </div>
                        )}
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                        {locGate.options.map((opt, idx) => {
                          const gateComp = isDemoEdition()
                            ? evaluateGateOptionCompetency(
                                proj.activeGate!.gateType,
                                opt.id,
                                state.academy,
                                state.skills
                              )
                            : null;
                          const isLocked = Boolean(gateComp && !gateComp.unlocked && gateComp.missing.length > 0);
                          const firstMiss = gateComp?.missing[0];
                          const compCopy = getCompetencyUiCopy(state.locale);
                          return (
                            <div
                              key={opt.id}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}
                            >
                              <button
                                type="button"
                                className={`btn btn-sm ${
                                  idx === 0 && !isLocked ? 'btn-dev-primary' : 'btn-outline'
                                }`}
                                disabled={isLocked}
                                onClick={() => onSubmitHumanGate(proj.id, opt.id)}
                                title={
                                  isLocked && firstMiss
                                    ? `${compCopy.requiresLesson}: ${isVi ? firstMiss.lessonTitleVi : firstMiss.lessonTitleEn}`
                                    : opt.impactSummary
                                }
                                style={isLocked ? { opacity: 0.65 } : undefined}
                              >
                                {isLocked ? '🔒 ' : ''}
                                {opt.label}
                              </button>
                              {isLocked && firstMiss && onOpenAcademyConcept && (
                                <button
                                  type="button"
                                  className="btn btn-xs btn-secondary"
                                  onClick={() => onOpenAcademyConcept(firstMiss.conceptId)}
                                  title={isVi ? firstMiss.lessonTitleVi : firstMiss.lessonTitleEn}
                                >
                                  {compCopy.learnInAcademy}: {isVi ? firstMiss.lessonTitleVi : firstMiss.lessonTitleEn}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    );
                  })()}

                  {/* Expandable Panel: Review & Quality Assessment (Collapsed by default unless intervention needed) */}
                  {(() => {
                    const projRecs = (state.academy?.recommendations ?? []).filter(
                      (r) => !r.dismissed && r.sourceProjectId === proj.id
                    );
                    const defectsList = proj.defects ?? [];
                    const hasUrgentQA = proj.openDefects > 0 || proj.qaStatus === 'failed';
                    const isReviewOpen =
                      expandedPanelsByProj[proj.id]?.review ?? hasUrgentQA;

                    return (
                      <div
                        style={{
                          borderRadius: 10,
                          border: `1px solid ${hasUrgentQA ? 'var(--status-warning-border)' : 'var(--border-subtle)'}`,
                          background: hasUrgentQA ? 'var(--status-warning-bg)' : 'var(--surface-secondary)',
                          color: 'var(--text-primary)',
                          overflow: 'hidden',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleProjectSection(proj.id, 'review', hasUrgentQA)}
                          style={{
                            width: '100%',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            padding: '8px 10px',
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            {isReviewOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            <ShieldCheck size={13} color={hasUrgentQA ? 'var(--amber-dark)' : 'var(--teal-dark)'} />
                            <strong style={{ fontSize: 12 }}>
                              {isVi ? 'Đánh giá & Kiểm định Chất lượng' : 'Review & Quality Assessment'}
                            </strong>
                            <span className="pill mono" style={{ fontSize: 10 }}>
                              AI {Math.round(proj.qualityScore)}/100 • {defectsList.length} {isVi ? 'lỗi ghi nhận' : 'issues'}
                            </span>
                            {hasUrgentQA && (
                              <span className="pill pill-amber" style={{ fontSize: 10 }}>
                                ⚠ {proj.openDefects} {isVi ? 'chưa sửa' : 'open'}
                              </span>
                            )}
                          </div>
                          {!isReviewOpen && (
                            <span style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                              {proj.openDefects > 0
                                ? isVi ? `${proj.openDefects} lỗi cần xử lý` : `${proj.openDefects} defect(s) flagged`
                                : `QA: ${proj.qaStatus ?? 'pending'}`}
                            </span>
                          )}
                        </button>

                        {isReviewOpen && (
                          <div
                            style={{
                              padding: '8px 10px 10px',
                              borderTop: '1px solid var(--border-soft)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 8,
                              fontSize: 11.5,
                            }}
                          >
                            {defectsList.length === 0 ? (
                              <div style={{ color: 'var(--ink-secondary)' }}>
                                {isVi
                                  ? `Chưa phát hiện lỗi nghiêm trọng (Đánh giá AI: ${Math.round(proj.qualityScore)}/100 • QA: ${proj.qaStatus ?? 'pending'}).`
                                  : `No open defects detected (AI Quality: ${Math.round(proj.qualityScore)}/100 • QA: ${proj.qaStatus ?? 'pending'}).`}
                              </div>
                            ) : (
                              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                {defectsList.map((def) => (
                                  <span
                                    key={def.id}
                                    className={`pill ${def.resolved ? 'pill-teal' : def.severity === 'critical' ? 'pill-amber' : ''}`}
                                    style={{ fontSize: 10.5 }}
                                  >
                                    {def.resolved ? '✓ ' : '⚠ '}
                                    [{def.severity}] {def.title}
                                  </span>
                                ))}
                              </div>
                            )}

                            {projRecs.map((rec) => (
                              <div
                                key={rec.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: 8,
                                  flexWrap: 'wrap',
                                  paddingTop: 4,
                                  borderTop: '1px dashed var(--border-soft)',
                                }}
                              >
                                <span>
                                  <strong>{isVi ? rec.titleVi : rec.titleEn}:</strong>{' '}
                                  {isVi ? rec.reasonVi : rec.reasonEn}
                                </span>
                                {onOpenAcademyConcept && (
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => onOpenAcademyConcept(rec.conceptId)}
                                  >
                                    {isVi ? 'Mở bài Học viện AI' : 'Open Lesson'}
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Expandable Panels: Agent Activity & Execution Logs + Development Artifacts */}
                  <ProjectDevWorkspace
                    project={proj}
                    liveTasks={liveTasks}
                    simEpochMs={state.gameClock.simEpochMs}
                    locale={state.locale}
                    logsExpanded={expandedPanelsByProj[proj.id]?.logs ?? false}
                    onToggleLogs={() => toggleProjectSection(proj.id, 'logs', false)}
                    artifactsExpanded={expandedPanelsByProj[proj.id]?.artifacts ?? false}
                    onToggleArtifacts={() => toggleProjectSection(proj.id, 'artifacts', false)}
                  />

                  {/* Usage Breakdown (Ledger-Verified by Stage, Model & Cached) */}
                  {(() => {
                    const usageBreakdown = computeProjectUsageBreakdown(
                      proj.requestIds ?? [],
                      state.aiCore.ledger
                    );
                    if (usageBreakdown.requestCount === 0) return null;
                    return (
                      <details className="disclosure-details" style={{ fontSize: 11.5 }}>
                        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
                          {isVi
                            ? `Phân tích Token Thực tế (${usageBreakdown.requestCount} lượt • ${formatCompactTokens(usageBreakdown.totalTokens, state.locale)} tok • ${formatUsdCost(usageBreakdown.totalCostUsd, state.locale)})`
                            : `Token Usage Breakdown (${usageBreakdown.requestCount} calls • ${formatCompactTokens(usageBreakdown.totalTokens, state.locale)} tok • ${formatUsdCost(usageBreakdown.totalCostUsd, state.locale)})`}
                        </summary>
                        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <span className="pill mono">
                              In: {formatCompactTokens(usageBreakdown.totalInputTokens, state.locale)}
                            </span>
                            <span className="pill mono">
                              Out: {formatCompactTokens(usageBreakdown.totalOutputTokens, state.locale)}
                            </span>
                            <span className="pill pill-teal mono">
                              Cached: {formatCompactTokens(usageBreakdown.totalCachedTokens, state.locale)}
                            </span>
                            <span className="pill mono">
                              Reasoning: {formatCompactTokens(usageBreakdown.totalReasoningTokens, state.locale)}
                            </span>
                            <span className="pill mono">
                              Tool: {formatCompactTokens(usageBreakdown.totalToolTokens, state.locale)}
                            </span>
                            <span className="pill mono">
                              Revisions: {formatCompactTokens(usageBreakdown.revisionTokens, state.locale)}
                            </span>
                            <span className="pill mono">
                              BugFix: {formatCompactTokens(usageBreakdown.bugFixTokens, state.locale)}
                            </span>
                            {usageBreakdown.wastedInefficiencyTokens > 0 && (
                              <span className="pill pill-amber mono">
                                Waste: {formatCompactTokens(usageBreakdown.wastedInefficiencyTokens, state.locale)}
                              </span>
                            )}
                            <span className="pill mono">
                              API Ref: {formatUsdCost(usageBreakdown.referenceApiCostUsd, state.locale)}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {Object.entries(usageBreakdown.byStage).map(([st, stats]) => (
                              <span key={st} className="pill" style={{ fontSize: 10.5 }}>
                                {st}: <strong className="mono">{formatCompactTokens(stats.tokens, state.locale)}</strong> ({stats.requests}x)
                              </span>
                            ))}
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {Object.entries(usageBreakdown.byModel).map(([mId, stats]) => (
                              <span key={mId} className="pill pill-teal" style={{ fontSize: 10.5 }}>
                                {mId}: <strong className="mono">{formatCompactTokens(stats.tokens, state.locale)}</strong> • {formatUsdCost(stats.costUsd, state.locale)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </details>
                    );
                  })()}

                  {/* Completed Visual Results Summary */}
                  {proj.state === 'completed' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <ProjectResultsVisual project={proj} locale={state.locale} />
                      {onOpenMyProducts && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn-dev-primary btn-sm"
                            onClick={onOpenMyProducts}
                          >
                            {isVi ? 'Xem trong Sản phẩm của tôi →' : 'Open in My Products →'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Timeline Toggle */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                    <span style={{ color: 'var(--ink-secondary)' }}>
                      {isVi ? 'Chỉnh sửa:' : 'Revisions:'} {proj.revisionCount} •{' '}
                      {isVi ? 'Nhật ký bước:' : 'Timeline steps:'} {proj.timeline.length}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        setExpandedTimelineId((cur) => (cur === proj.id ? null : proj.id))
                      }
                    >
                      {isExpanded
                        ? isVi
                          ? 'Thu gọn Nhật ký'
                          : 'Hide Timeline'
                        : isVi
                        ? 'Xem Nhật ký Thực thi'
                        : 'Execution Timeline'}
                    </button>
                  </div>

                  {isExpanded && proj.timeline.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5,
                        borderTop: '1px solid var(--border-soft)',
                        paddingTop: 8,
                        maxHeight: 220,
                        overflowY: 'auto',
                      }}
                    >
                      {proj.timeline.map((entry) => (
                        <div
                          key={entry.id}
                          className="inset-panel"
                          style={{ fontSize: 11.5, padding: '6px 8px' }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                            <strong>
                              [{entry.agentRole.toUpperCase()}
                              {entry.subAgentName ? ` · ${entry.subAgentName}` : ''}] {entry.taskName}
                            </strong>
                            <span className="mono">
                              {getAccountDisplayName(entry.accountId, state.aiCore.accounts)} → {getModelDisplayName(entry.modelId, state.aiCore.models)} •{' '}
                              {formatCompactTokens(entry.tokensUsed, state.locale)} •{' '}
                              {formatUsdCost(entry.costUsd, state.locale)}
                            </span>
                          </div>
                          <div style={{ color: 'var(--ink-secondary)', marginTop: 2 }}>
                            {entry.resultSummary}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW: AI IDEA BOARD & 4-STEP PROVIDER -> ACCOUNT -> MODEL -> SUMMARY FLOW
  // =========================================================================
  const isDemo = isDemoEdition();
  const demoLaunched = isDemo ? getDemoLaunchesCompleted(state) : 0;
  const demoLaunchesLeft = isDemo ? getDemoLaunchesRemaining(state) : Number.POSITIVE_INFINITY;
  const demoActiveCount = isDemo ? getDemoActiveProjectCount(state) : 0;
  const demoCompleted = isDemo && (Boolean(state.demoState?.demoCompleted) || demoLaunchesLeft <= 0);
  const demoCategoryBlocked = isDemo && !isDemoCategoryAllowed(activeCategory);
  const demoBusy = isDemo && demoActiveCount >= DEMO_MAX_CONCURRENT_PROJECTS;
  const demoLaunchBlocked =
    isDemo && (demoCompleted || demoLaunchesLeft <= 0 || demoBusy || demoCategoryBlocked);

  const activeResearchCategory: StudioIdeaCategory | null =
    isCustomIdea
      ? activeCategory
      : categoryFilter === 'all'
      ? null
      : categoryFilter;

  const researchGate = evaluateProjectSetupGate({
    reports: state.economy?.researchReports ?? [],
    activeCategory: activeResearchCategory,
    activeScope:
      activeResearchScope && activeResearchScope.productCategoryId === activeResearchCategory
        ? activeResearchScope
        : null,
    difficulty: state.difficulty ?? 'normal',
  });
  const unlockedResearchReport = !isDemo && researchGate.unlocked ? researchGate.matchingReport : null;
  const setupLockedByResearch = Boolean(!isDemo && onStartMarketResearch && !researchGate.unlocked);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {isDemo && (
        <div
          data-testid="demo-slots-banner"
          className="inset-panel"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            background: demoLaunchesLeft > 0 ? 'var(--status-info-bg)' : 'var(--amber-soft)',
            borderColor: demoLaunchesLeft > 0 ? 'var(--teal-dark)' : 'var(--amber-dark)',
          }}
        >
          <div style={{ fontSize: 12 }}>
            <strong>
              {isVi
                ? `Phiên bản Demo — Tiến độ Sản phẩm: ${demoLaunched}/${DEMO_MAX_LAUNCHED_PRODUCTS} đã phát hành (còn ${demoLaunchesLeft})`
                : `Demo Edition — Products Launched: ${demoLaunched}/${DEMO_MAX_LAUNCHED_PRODUCTS} (${demoLaunchesLeft} remaining)`}
            </strong>
            <div style={{ fontSize: 11, color: 'var(--ink-secondary)', marginTop: 2 }}>
              {isVi
                ? 'Chỉ mở Website & App Di động • Tối đa 1 dự án đang chạy cùng lúc • Dự án hủy/thất bại không tính vào lượt phát hành (tài nguyên đã chi vẫn giữ nguyên).'
                : 'Website & Mobile App only • 1 active project at a time • Failed or abandoned projects do not count as launches (spent tokens & funds remain spent).'}
            </div>
          </div>
          <span className="pill pill-teal mono" style={{ fontSize: 11, fontWeight: 800 }}>
            {demoCompleted ? 'DEMO COMPLETED (2/2)' : `${demoLaunched}/${DEMO_MAX_LAUNCHED_PRODUCTS} LAUNCHED`}
          </span>
        </div>
      )}

      {/* Top Category Filter & Custom Concept Switch — Vibrant Controlled Accents */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button"
          className={`btn btn-sm ${
            !isCustomIdea && categoryFilter === 'all' ? 'btn-dev-primary' : 'btn-outline'
          }`}
          onClick={() => {
            setIsCustomIdea(false);
            setCategoryFilter('all');
          }}
        >
          {isVi ? 'Tất cả' : 'All'} ({STUDIO_IDEA_CATALOG.length})
        </button>
        {(Object.keys(CATEGORY_LABELS) as StudioIdeaCategory[]).map((cat) => {
          const isActive = !isCustomIdea && categoryFilter === cat;
          const accent = CATEGORY_LABELS[cat].accent;
          const catLocked = isDemo && !isDemoCategoryAllowed(cat);
          return (
            <button
              key={cat}
              type="button"
              disabled={catLocked}
              data-testid={`cat-filter-${cat}`}
              className={`btn btn-sm ${isActive ? 'btn-dev-primary' : 'btn-outline'}`}
              style={
                catLocked
                  ? {
                      borderLeft: `3px solid ${accent}`,
                      opacity: 0.55,
                      filter: 'grayscale(0.6)',
                      cursor: 'not-allowed',
                    }
                  : !isActive
                  ? { borderLeft: `3px solid ${accent}` }
                  : undefined
              }
              title={catLocked ? DEMO_UNAVAILABLE_LABEL : undefined}
              onClick={() => {
                if (catLocked) return;
                setIsCustomIdea(false);
                setCategoryFilter(cat);
                if (!isDemo && onStartMarketResearch) setWorkspaceTab('research');
                const first = STUDIO_IDEA_CATALOG.find((i) => i.category === cat);
                if (first) selectTemplate(first.id);
              }}
            >
              {CATEGORY_LABELS[cat][isVi ? 'vi' : 'en']}
              {catLocked && (
                <span
                  className="pill mono"
                  style={{ fontSize: 9, marginLeft: 5, padding: '1px 5px', fontWeight: 800 }}
                >
                  {DEMO_UNAVAILABLE_LABEL}
                </span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          className="btn btn-sm"
          style={{
            background: isCustomIdea ? '#6D28D9' : '#F5F3FF',
            border: '1px solid #C4B5FD',
            borderBottom: '3px solid #5B21B6',
            color: isCustomIdea ? '#FFFFFF' : '#5B21B6',
            fontWeight: 800,
          }}
          onClick={() => {
            setIsCustomIdea(true);
            setTitleEditedByUser(false);
            setTitle(isVi ? 'Ý tưởng Dự án Tùy chỉnh' : 'Custom AI Product Concept');
          }}
        >
          <Sparkles size={12} />
          {isVi ? 'Tự tạo Ý tưởng' : 'Custom Concept'}
        </button>
      </div>

      <div className="master-detail">
        {/* Left Column: Clean Idea Catalog Templates */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
          {filteredCatalog.map((tpl) => {
            const locTpl = getLocalizedIdeaTemplate(tpl, state.locale);
            const selected = !isCustomIdea && selectedIdeaId === tpl.id;
            const catMeta = CATEGORY_LABELS[tpl.category];
            const tplLocked = isDemo && !isDemoCategoryAllowed(tpl.category);
            return (
              <button
                key={tpl.id}
                type="button"
                disabled={tplLocked}
                data-testid={`idea-card-${tpl.id}`}
                className={`selectable-card ${selected ? 'selected' : ''}`}
                style={{
                  borderLeft: `4px solid ${selected ? 'var(--primary-accent)' : catMeta.accent}`,
                  ...(tplLocked
                    ? { opacity: 0.52, filter: 'blur(0.4px) grayscale(0.55)', cursor: 'not-allowed' }
                    : undefined),
                }}
                title={tplLocked ? DEMO_UNAVAILABLE_LABEL : undefined}
                onClick={() => {
                  if (tplLocked) return;
                  selectTemplate(tpl.id);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'center' }}>
                  <strong style={{ fontSize: 13 }}>{locTpl.title}</strong>
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                    {tplLocked && (
                      <span className="pill pill-amber mono" style={{ fontSize: 9, fontWeight: 800 }}>
                        {DEMO_UNAVAILABLE_LABEL}
                      </span>
                    )}
                    <span
                      className="pill"
                      style={{
                        fontSize: 10,
                        borderColor: catMeta.accent,
                        background: `${catMeta.accent}18`,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {catMeta[isVi ? 'vi' : 'en']}
                    </span>
                  </div>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                  ~{tpl.estimatedHours}{isVi ? 'g' : 'h'} •{' '}
                  {formatCompactTokens(tpl.estimatedTokens, state.locale)} tokens •{' '}
                  <strong className="mono" style={{ color: 'var(--status-success-text)' }}>
                    {formatCurrency(tpl.baseReward, state.locale)}
                  </strong>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Workspace: Adjacent [ Market Research ] [ Project Setup ] Tabs */}
        <div className="project-setup-gate-wrap" style={{ minWidth: 0 }}>
          {!isDemo && onStartMarketResearch && (
            <div className="studio-workspace-tabs" role="tablist" data-testid="product-creation-tabs">
              <button
                type="button"
                role="tab"
                aria-selected={workspaceTab === 'research' || setupLockedByResearch}
                data-testid="tab-market-research"
                className={`studio-workspace-tab${workspaceTab === 'research' || setupLockedByResearch ? ' active' : ''}`}
                onClick={() => setWorkspaceTab('research')}
              >
                <Search size={14} />
                <span>{isVi ? 'Nghiên cứu Thị trường' : 'Market Research'}</span>
                {unlockedResearchReport && (
                  <CheckCircle2 size={13} color="var(--status-success-text)" />
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceTab === 'setup' && !setupLockedByResearch}
                disabled={setupLockedByResearch}
                data-testid="tab-project-setup"
                className={`studio-workspace-tab${workspaceTab === 'setup' && !setupLockedByResearch ? ' active' : ''}`}
                title={
                  setupLockedByResearch
                    ? isVi
                      ? 'Hoàn thành nghiên cứu và đặt tên sản phẩm để mở khóa'
                      : 'Complete Market Research and name your product to unlock'
                    : undefined
                }
                onClick={() => {
                  if (!setupLockedByResearch) setWorkspaceTab('setup');
                }}
              >
                {setupLockedByResearch ? <Lock size={13} /> : <Rocket size={13} />}
                <span>{isVi ? 'Thiết lập Dự án' : 'Project Setup'}</span>
              </button>
            </div>
          )}

          {!isDemo && onStartMarketResearch && (workspaceTab === 'research' || setupLockedByResearch) ? (
            <MarketResearchPanel
              state={state}
              productCategoryId={activeResearchCategory}
              onStartResearch={onStartMarketResearch}
              onCancelResearch={onCancelMarketResearch}
              onConfirmProductName={(reportId, productName) => {
                onConfirmResearchProductName?.(reportId, productName);
                setTitle(productName);
                setTitleEditedByUser(true);
              }}
              onProceedToSetup={() => setWorkspaceTab('setup')}
              onScopeChange={(scope) => setActiveResearchScope(scope)}
              onSelectCategory={(cat) => {
                const catLocked = isDemo && !isDemoCategoryAllowed(cat);
                if (catLocked) return;
                setIsCustomIdea(false);
                setCategoryFilter(cat);
                setWorkspaceTab('research');
                const first = STUDIO_IDEA_CATALOG.find((i) => i.category === cat);
                if (first) selectTemplate(first.id, true);
              }}
              availableCategories={(Object.keys(CATEGORY_LABELS) as StudioIdeaCategory[]).map((cat) => ({
                id: cat,
                labelEn: CATEGORY_LABELS[cat].en,
                labelVi: CATEGORY_LABELS[cat].vi,
                accent: CATEGORY_LABELS[cat].accent,
                locked: isDemo && !isDemoCategoryAllowed(cat),
              }))}
            />
          ) : (
          <div
            className="card"
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            {unlockedResearchReport && (
              <div
                className="inset-panel"
                data-testid="project-setup-research-summary"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  borderColor: 'var(--accent-teal)',
                  fontSize: 11.5,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <strong>
                    {isVi ? 'Báo cáo Nghiên cứu liên kết:' : 'Linked Research Report:'}{' '}
                    {unlockedResearchReport.confirmedProductName}
                  </strong>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {(isVi ? unlockedResearchReport.taxonomyPathVi : unlockedResearchReport.taxonomyPathEn) ||
                      unlockedResearchReport.industryId}{' '}
                    · {isVi ? 'Giá trung vị:' : 'Median price:'}{' '}
                    <strong className="mono">
                      {formatCurrency(unlockedResearchReport.pricingRangeUsd.median, state.locale)}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  data-testid="view-full-research-report-btn"
                  onClick={() => setWorkspaceTab('research')}
                >
                  <Search size={12} />
                  <span>{isVi ? 'Xem báo cáo đầy đủ' : 'View Full Report'}</span>
                </button>
              </div>
            )}
          <div className="visual-stage-strip">
            {[
              { icon: 'content' as const, label: isVi ? '1. Ý tưởng' : '1. Idea', done: true, active: false },
              { icon: 'workflow' as const, label: isVi ? '2. Blueprint' : '2. Blueprint', done: Boolean(title.trim()), active: false },
              { icon: 'provider' as const, label: '3. Provider', done: Boolean(selectedProviderId), active: false },
              { icon: 'account' as const, label: isVi ? '4. Tài khoản' : '4. Account', done: Boolean(selectedAccount), active: !selectedAccount },
              { icon: 'model' as const, label: '5. Model', done: Boolean(selectedModelId), active: Boolean(selectedAccount && !selectedModelId) },
              { icon: 'agent' as const, label: isVi ? '6. Đội Agent' : '6. Team', done: teamRoles.length > 0, active: false },
              { icon: 'launch' as const, label: isVi ? '7. Khởi chạy' : '7. Launch', done: false, active: preflight.ok },
            ].map((st) => (
              <div
                key={st.label}
                className={`visual-stage-node ${st.active ? 'active' : st.done ? 'done' : ''}`}
              >
                <GameIcon name={st.icon} size={14} />
                <span>{st.label}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
              {isCustomIdea
                ? isVi
                  ? 'Thiết lập Dự án Tự tạo'
                  : 'Custom Project Setup'
                : localizedSelectedTemplate.title}
            </h3>
            {state.studioProjects.some((p) => p.state !== 'completed' && p.state !== 'cancelled' && p.state !== 'failed') && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onSwitchMode('studio_projects')}
              >
                <Layers size={13} />
                {isVi ? 'Xem Dự án đang chạy' : 'View Running Projects'} ({state.studioProjects.filter((p) => p.state !== 'completed' && p.state !== 'cancelled' && p.state !== 'failed').length})
              </button>
            )}
          </div>

          {/* Core Brief Inputs */}
          <div className="grid-2" style={{ gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
              <strong>{isVi ? 'Tên Dự án' : 'Project Title'}</strong>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleEditedByUser(true);
                }}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              />
            </label>
            {isCustomIdea ? (
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
                <strong>{isVi ? 'Danh mục' : 'Category'}</strong>
                <select
                  value={customCategory}
                  onChange={(e) => {
                    const nextCat = e.target.value as StudioIdeaCategory;
                    setCustomCategory(nextCat);
                    setStrategy(getRecommendedStrategyForCategory(nextCat));
                  }}
                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                >
                  {(Object.keys(CATEGORY_LABELS) as StudioIdeaCategory[]).map((c) => {
                    const locked = isDemo && !isDemoCategoryAllowed(c);
                    return (
                      <option key={c} value={c} disabled={locked}>
                        {CATEGORY_LABELS[c][isVi ? 'vi' : 'en']}
                        {locked ? ` — ${DEMO_UNAVAILABLE_LABEL}` : ''}
                      </option>
                    );
                  })}
                </select>
              </label>
            ) : (
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
                <strong>{isVi ? 'Tầm nhìn & Giải pháp' : 'Vision & Solution'}</strong>
                <input
                  type="text"
                  value={vision}
                  onChange={(e) => {
                    setVision(e.target.value);
                    setVisionEditedByUser(true);
                  }}
                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                />
              </label>
            )}
          </div>

          {isCustomIdea && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
              <strong>{isVi ? 'Tầm nhìn & Giải pháp' : 'Vision & Solution'}</strong>
              <input
                type="text"
                value={vision}
                onChange={(e) => {
                  setVision(e.target.value);
                  setVisionEditedByUser(true);
                }}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              />
            </label>
          )}

          {/* Structured Target Audience Selector (Directly drives Market Fit, Channels, Pricing & Reviews) */}
          <div
            data-testid="target-audience-picker"
            style={{
              padding: '11px 12px',
              borderRadius: 11,
              background: 'var(--surface-secondary)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                {isVi ? 'Đối tượng Mục tiêu (Target Audience)' : 'Target Audience (Structured Segment)'}
              </strong>
              <span style={{ fontSize: 11, color: 'var(--status-info-text)', fontWeight: 600 }}>
                {isVi
                  ? 'Ảnh hưởng thật tới chuyển đổi, kênh marketing, mức giá & đánh giá'
                  : 'Directly drives channels, conversion, pricing tolerance & reviews'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 6 }}>
              {TARGET_AUDIENCE_CATALOG.map((aud) => {
                const active = strategy.audienceId === aud.id;
                return (
                  <button
                    key={aud.id}
                    type="button"
                    data-testid={`audience-opt-${aud.id}`}
                    onClick={() => setStrategy((prev) => ({ ...prev, audienceId: aud.id }))}
                    style={{
                      textAlign: 'left',
                      padding: '7px 9px',
                      borderRadius: 9,
                      cursor: 'pointer',
                      border: `1.5px solid ${active ? 'var(--primary-accent)' : 'var(--border-default)'}`,
                      background: active ? 'var(--status-success-bg)' : 'var(--surface-panel)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: active ? 'var(--status-success-text)' : 'var(--text-primary)' }}>
                      {isVi ? aud.nameVi : aud.nameEn}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 2 }}>
                      WTP: ${aud.wtpMinUsd}–${aud.wtpMaxUsd}/{isVi ? 'th' : 'mo'} •{' '}
                      {aud.priceSensitivity === 'high'
                        ? isVi
                          ? 'Nhạy giá'
                          : 'Price-sensitive'
                        : aud.priceSensitivity === 'low'
                        ? isVi
                          ? 'Chi cao'
                          : 'High-WTP'
                        : isVi
                        ? 'Cân bằng'
                        : 'Balanced'}
                    </div>
                  </button>
                );
              })}
              <button
                type="button"
                data-testid="audience-opt-custom"
                onClick={() => setStrategy((prev) => ({ ...prev, audienceId: 'custom' }))}
                style={{
                  textAlign: 'left',
                  padding: '7px 9px',
                  borderRadius: 9,
                  cursor: 'pointer',
                  border: `1.5px solid ${strategy.audienceId === 'custom' ? 'var(--accent-purple)' : 'var(--border-default)'}`,
                  background: strategy.audienceId === 'custom' ? '#F5F3FF' : 'var(--surface-panel)',
                  color: 'var(--text-primary)',
                }}
              >
                <div style={{ fontSize: 11.5, fontWeight: 800, color: strategy.audienceId === 'custom' ? 'var(--accent-purple)' : 'var(--text-primary)' }}>
                  + {isVi ? 'Tự định nghĩa phân khúc' : 'Custom Segment'}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {isVi ? 'Nhập tên, nỗi đau & trần giá' : 'Name, pain point & max WTP'}
                </div>
              </button>
            </div>

            {strategy.audienceId === 'custom' ? (
              <div className="grid-3" style={{ gap: 6 }}>
                <input
                  type="text"
                  value={customAudienceName}
                  onChange={(e) => setCustomAudienceName(e.target.value)}
                  placeholder={isVi ? 'Tên phân khúc (VD: Chủ tiệm thú cưng)' : 'Segment name'}
                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-default)', background: 'var(--surface-input)', color: 'var(--text-primary)', fontSize: 11.5 }}
                />
                <input
                  type="text"
                  value={customAudiencePain}
                  onChange={(e) => setCustomAudiencePain(e.target.value)}
                  placeholder={isVi ? 'Nỗi đau chính' : 'Primary pain point'}
                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-default)', background: 'var(--surface-input)', color: 'var(--text-primary)', fontSize: 11.5 }}
                />
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={customAudienceWtp}
                  onChange={(e) => setCustomAudienceWtp(Math.max(5, Number(e.target.value) || 15))}
                  title={isVi ? 'Trần giá sẵn sàng chi (USD/th)' : 'Max WTP (USD/mo)'}
                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-default)', background: 'var(--surface-input)', color: 'var(--text-primary)', fontSize: 11.5 }}
                />
              </div>
            ) : (
              (() => {
                const a = TARGET_AUDIENCE_BY_ID[strategy.audienceId];
                return (
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', background: 'var(--surface-panel)', border: '1px solid var(--border-subtle)', padding: '7px 10px', borderRadius: 8 }}>
                    <strong style={{ color: 'var(--text-primary)' }}>{isVi ? 'Kỳ vọng:' : 'Expectations:'}</strong>{' '}
                    {isVi ? a.expectationsVi : a.expectationsEn}
                  </div>
                );
              })()
            )}
          </div>

          {/* Structured Core Features Picker + Priority Tiers + Live PMF Preview */}
          <div
            data-testid="core-features-picker"
            style={{
              padding: '11px 12px',
              borderRadius: 11,
              background: 'var(--surface-secondary)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                {isVi ? 'Tính năng Cốt lõi & Phạm vi (Core Features)' : 'Core Features & Scope Priority'}
              </strong>
              <div style={{ display: 'flex', gap: 8, fontSize: 11, color: 'var(--text-secondary)' }}>
                <span className="mono">
                  Core: <strong style={{ color: 'var(--status-success-text)' }}>{strategyWorkload.coreCount}/{MAX_CORE_FEATURES}</strong>
                </span>
                <span className="mono">
                  {isVi ? 'Tổng:' : 'Total:'} <strong style={{ color: 'var(--text-primary)' }}>{strategyWorkload.totalCount}/{MAX_TOTAL_FEATURES}</strong>
                </span>
                <span className="mono">
                  {isVi ? 'Tải xây dựng:' : 'Build Load:'}{' '}
                  <strong style={{ color: 'var(--status-info-text)' }}>{strategyWorkload.tokenMultiplier.toFixed(2)}x</strong>
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 6 }}>
              {compatibleFeatures.map((feat) => {
                const picked = effectiveStrategy.selectedFeatures.find(
                  (f) => f.featureId === feat.id
                );
                const isEssentialForAudience =
                  strategy.audienceId !== 'custom' &&
                  TARGET_AUDIENCE_BY_ID[strategy.audienceId].essentialFeatureIds.includes(feat.id);

                return (
                  <div
                    key={feat.id}
                    style={{
                      padding: '7px 9px',
                      borderRadius: 9,
                      border: `1.5px solid ${picked ? 'var(--primary-accent)' : 'var(--border-default)'}`,
                      background: picked ? 'var(--status-success-bg)' : 'var(--surface-panel)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => toggleStrategyFeature(feat.id)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: picked ? 'var(--status-success-text)' : 'var(--text-primary)',
                          fontWeight: 800,
                          fontSize: 11.5,
                          textAlign: 'left',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                      >
                        {picked ? '☑ ' : '☐ '}
                        {isVi ? feat.nameVi : feat.nameEn}
                      </button>
                      {isEssentialForAudience && (
                        <span
                          style={{
                            fontSize: 9.5,
                            padding: '1px 5px',
                            borderRadius: 6,
                            background: 'var(--status-info-bg)',
                            color: 'var(--status-info-text)',
                            border: '1px solid var(--status-info-border)',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {isVi ? 'Thiết yếu' : 'Essential'}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', lineHeight: 1.3 }}>
                      {isVi ? feat.problemSolvedVi : feat.problemSolvedEn}
                    </div>
                    {picked && (
                      <div style={{ display: 'flex', gap: 4, marginTop: 2 }}>
                        {(['core', 'supporting', 'optional'] as FeaturePriority[]).map((pr) => (
                          <button
                            key={pr}
                            type="button"
                            onClick={() => setStrategyFeaturePriority(feat.id, pr)}
                            style={{
                              fontSize: 9.5,
                              padding: '2px 6px',
                              borderRadius: 6,
                              cursor: 'pointer',
                              border: `1px solid ${picked.priority === pr ? 'var(--primary)' : 'var(--border-default)'}`,
                              background: picked.priority === pr ? 'var(--primary)' : 'var(--surface-panel)',
                              color: picked.priority === pr ? '#FFFFFF' : 'var(--text-secondary)',
                              fontWeight: 700,
                            }}
                          >
                            {pr === 'core'
                              ? isVi
                                ? 'Cốt lõi'
                                : 'Core'
                              : pr === 'supporting'
                              ? isVi
                                ? 'Bổ trợ'
                                : 'Supporting'
                              : isVi
                              ? 'Tùy chọn'
                              : 'Optional'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Live Planned PMF Preview Banner */}
            <div
              style={{
                padding: '9px 11px',
                borderRadius: 9,
                background:
                  pmfPreview.tier === 'strong'
                    ? 'var(--status-success-bg)'
                    : pmfPreview.tier === 'moderate'
                    ? 'var(--status-warning-bg)'
                    : 'var(--status-danger-bg)',
                border: `1px solid ${
                  pmfPreview.tier === 'strong'
                    ? 'var(--status-success-border)'
                    : pmfPreview.tier === 'moderate'
                    ? 'var(--status-warning-border)'
                    : 'var(--status-danger-border)'
                }`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                fontSize: 11.5,
                color: 'var(--text-primary)',
              }}
            >
              <div>
                <strong>
                  {isVi ? 'Dự báo Độ phù hợp Thị trường (PMF):' : 'Planned PMF Preview:'}{' '}
                  <span
                    className="mono"
                    style={{
                      color:
                        pmfPreview.tier === 'strong'
                          ? 'var(--status-success-text)'
                          : pmfPreview.tier === 'moderate'
                          ? 'var(--status-warning-text)'
                          : 'var(--status-danger-text)',
                    }}
                  >
                    {pmfPreview.score}/100
                  </span>
                </strong>{' '}
                — {isVi ? pmfPreview.summaryVi : pmfPreview.summaryEn}
              </div>
              <span style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
                {isVi
                  ? 'Chỉ có hiệu lực sau khi lập trình & QA bàn giao'
                  : 'Takes effect only after build & QA delivery'}
              </span>
            </div>
          </div>

          {/* Design Direction & Scope/Autonomy */}
          {!isCustomIdea && localizedSelectedTemplate.designDirections.length > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
                {isVi ? 'Hướng Thiết kế (Design Direction):' : 'Design Direction:'}
              </div>
              <div className="grid-3" style={{ gap: 6 }}>
                {localizedSelectedTemplate.designDirections.map((dir) => (
                  <button
                    key={dir.id}
                    type="button"
                    className={`selectable-card ${
                      selectedDirectionId === dir.id ? 'selected' : ''
                    }`}
                    onClick={() => setSelectedDirectionId(dir.id)}
                  >
                    <strong style={{ fontSize: 12 }}>{dir.label}</strong>
                    <div style={{ fontSize: 11, color: 'var(--ink-secondary)', marginTop: 2 }}>
                      {dir.summary}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid-3" style={{ gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
              <strong>{isVi ? 'Độ phức tạp Dự án' : 'Complexity Tier'}</strong>
              <select
                value={complexityTier}
                onChange={(e) => setComplexityTier(e.target.value as ProjectComplexityTier)}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              >
                <option value="prototype">{isVi ? 'Nguyên mẫu (1M–3M tok)' : 'Prototype (1M–3M tok)'}</option>
                <option value="website">{isVi ? 'Website nhỏ (5M–15M tok)' : 'Small Website (5M–15M tok)'}</option>
                <option value="web_app">{isVi ? 'Web App / SaaS (15M–50M tok)' : 'Web App / SaaS (15M–50M tok)'}</option>
                <option value="medium_fullstack">{isVi ? 'Full-Stack Vừa (30M–80M tok)' : 'Medium Full-Stack (30M–80M tok)'}</option>
                <option value="complex_fullstack">{isVi ? 'Full-Stack Lớn (50M–150M+ tok)' : 'Complex Full-Stack (50M–150M+ tok)'}</option>
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
              <strong>{isVi ? 'Mô hình Kiếm tiền' : 'Monetization Model'}</strong>
              <select
                value={monetizationModel}
                onChange={(e) => setMonetizationModel(e.target.value as ProjectMonetizationChoice)}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              >
                <option value="none">{isVi ? 'Không thu phí (Demo)' : 'None (Free / Demo)'}</option>
                <option value="advertising">{isVi ? 'Quảng cáo (Ads)' : 'Advertising (Ads)'}</option>
                <option value="subscription">{isVi ? 'Thuê bao định kỳ' : 'Subscription'}</option>
                <option value="one_time">{isVi ? 'Bán một lần' : 'One-Time Purchase'}</option>
                <option value="saas">{isVi ? 'SaaS Định kỳ' : 'SaaS Recurring'}</option>
                <option value="b2b_service">{isVi ? 'Hợp đồng B2B' : 'B2B Client Service'}</option>
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
              <strong>{isVi ? 'Phạm vi (Scope)' : 'Scope'}</strong>
              <select
                value={scope}
                onChange={(e) => {
                  const nextScope = e.target.value as 'mvp' | 'standard' | 'ambitious';
                  setScope(nextScope);
                  setComplexityTier(
                    resolveComplexityTier(
                      nextScope,
                      isCustomIdea ? customCategory : selectedTemplate.category
                    )
                  );
                }}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              >
                <option value="mvp">{isVi ? 'MVP (Nhanh, gọn)' : 'MVP (Fast & Lean)'}</option>
                <option value="standard">{isVi ? 'Standard (Cân bằng)' : 'Standard (Balanced)'}</option>
                <option value="ambitious">{isVi ? 'Ambitious (Đầy đủ)' : 'Ambitious (Full Scope)'}</option>
              </select>
            </label>
          </div>

          <div className="grid-2" style={{ gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
              <strong>{isVi ? 'Chế độ Giám sát Con người (HITL)' : 'Human Supervision Mode'}</strong>
              <select
                value={autonomyMode}
                onChange={(e) => setAutonomyMode(e.target.value as ProjectAutonomyMode)}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              >
                <option value="manual">{isVi ? 'Kỹ lưỡng (6 Cổng duyệt)' : 'Manual (6 Gates)'}</option>
                <option value="balanced">{isVi ? 'Cân bằng (4 Cổng duyệt)' : 'Balanced (4 Gates)'}</option>
                <option value="autonomous">{isVi ? 'Tự chủ cao (1 Cổng cuối)' : 'Autonomous (Final Gate)'}</option>
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
              <strong>{isVi ? 'Ưu tiên & Mục tiêu Chất lượng' : 'Priority & Quality Target'}</strong>
              <div style={{ display: 'flex', gap: 4 }}>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'speed' | 'balanced' | 'quality')}
                  style={{ flex: 1, padding: '6px 6px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                >
                  <option value="speed">{isVi ? 'Tốc độ' : 'Speed'}</option>
                  <option value="balanced">{isVi ? 'Cân bằng' : 'Balanced'}</option>
                  <option value="quality">{isVi ? 'Chất lượng' : 'Quality'}</option>
                </select>
                <input
                  type="number"
                  min={50}
                  max={98}
                  value={qualityTarget}
                  onChange={(e) => setQualityTarget(Number(e.target.value) || 75)}
                  style={{ width: 54, padding: '6px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                />
              </div>
            </label>
          </div>

          {/* COMPACT HORIZONTAL EXECUTION SETUP: PROVIDER -> ACCOUNT -> MODEL */}
          <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Cpu size={14} color="var(--teal-dark)" />
                {isVi
                  ? 'Cấu hình Thực thi AI (Dạng Ngang Gọn: Provider → Account → Model)'
                  : 'Compact Horizontal AI Setup (Provider → Account → Model)'}
              </strong>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={onOpenAiWindow}
              >
                {isVi ? 'Mở Cửa hàng & Quản lý Tài khoản' : 'Open Provider Store & Accounts'}
              </button>
            </div>

            <CompactAiSelectionBar
              aiCore={state.aiCore}
              locale={state.locale}
              quotaNowMs={quotaNowMs}
              selectedProviderId={selectedProviderId}
              onSelectProvider={(pid) => setSelectedProviderId(pid)}
              selectedAccountId={selectedAccountId}
              onSelectAccount={(aid) => setSelectedAccountId(aid)}
              selectedModelId={selectedModelId}
              onSelectModel={(mid) => setSelectedModelId(mid)}
              onQuickAddAccount={() => onOpenAiWindow()}
            />

            {providerAccounts.length === 0 && (
              <div className="card" style={{ background: 'var(--amber-soft)', padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ fontSize: 12 }}>
                  <strong>
                    {PROVIDER_REGISTRY[selectedProviderId]?.name ?? selectedProviderId}:
                  </strong>{' '}
                  {isVi
                    ? 'Bạn chưa có tài khoản nào thuộc Nhà cung cấp này. Hãy ghé Cửa hàng Nhà cung cấp để mua tài khoản.'
                    : 'No active accounts owned for this Provider. Visit the Provider Store to purchase one.'}
                </div>
                <button
                  type="button"
                  className="btn-dev-primary btn-sm"
                  onClick={onOpenAiWindow}
                >
                  {isVi ? 'Đi tới Cửa hàng Nhà cung cấp' : 'Visit Provider Store'}
                </button>
              </div>
            )}
          </div>

          {/* Context Focus Strategy + Agent Team Composition */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Users size={13} />
              {isVi ? 'Đội ngũ Agent & Quản lý Ngữ cảnh:' : 'Assigned Agent Team & Context Discipline:'}
            </div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                {isVi ? 'Ngữ cảnh:' : 'Context:'}
              </span>
              {(['focused', 'auto', 'bloated'] as const).map((modeVal) => (
                <button
                  key={modeVal}
                  type="button"
                  className={`btn btn-sm ${contextFocusMode === modeVal ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setContextFocusMode(modeVal)}
                  style={{ padding: '3px 8px', fontSize: 11 }}
                >
                  {modeVal === 'focused'
                    ? isVi ? 'Tinh gọn' : 'Focused'
                    : modeVal === 'auto'
                    ? isVi ? 'Tự động' : 'Auto'
                    : isVi ? 'Đọc toàn bộ' : 'Broad'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {ALL_ROLES.map((r) => {
                const active = teamRoles.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={`btn btn-sm ${active ? 'btn-selected' : 'btn-outline'}`}
                    onClick={() => toggleRole(r.id)}
                  >
                    <AgentRoleAvatar role={r.id} size={20} status={active ? 'working' : undefined} />
                    <span>{r[isVi ? 'vi' : 'en']}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 4: Execution Summary & Preflight */}
          <div
            className="inset-panel"
            style={{
              background: preflight.ok ? 'var(--status-success-bg)' : 'var(--status-warning-bg)',
              border: `1.5px solid ${preflight.ok ? 'var(--status-success-border)' : 'var(--status-warning-border)'}`,
              color: 'var(--text-primary)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4, color: 'var(--text-secondary)' }}>
              <div style={{ fontWeight: 800, color: preflight.ok ? 'var(--status-success-text)' : 'var(--status-warning-text)', fontSize: 12.5 }}>
                {isVi ? 'Bước 4 — Xác nhận Cấu hình Thực thi:' : 'Step 4 — Execution Configuration Summary:'}
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>{getProviderDisplayName(selectedProviderId)}</strong> →{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{selectedAccount?.displayName ?? (isVi ? 'Chưa chọn TK' : 'No Account')}</strong> (
                {selectedSub
                  ? getPlanDisplayName(selectedSub.planId)
                  : '--'}
                ) → <strong className="mono" style={{ color: 'var(--status-info-text)' }}>{selectedModelId ? getModelDisplayName(selectedModelId, state.aiCore.models) : '--'}</strong> •{' '}
                <span className="pill" style={{ fontSize: 10.5 }}>
                  {routerActive
                    ? isVi
                      ? 'AI Router Tự động'
                      : 'Router Auto'
                    : isVi
                    ? 'Chế độ Thủ công'
                    : 'Manual Account Mode'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', color: 'var(--text-secondary)' }}>
                <Clock size={13} color="var(--status-success-text)" />
                <span>
                  {selectedAccount &&
                  (selectedAccount.budget.billingModel === 'pay_as_you_go_api' ||
                    typeof selectedAccount.budget.prepaidCreditBalanceUsd === 'number') ? (
                    <>
                      {isVi ? 'Số dư API:' : 'API Balance:'}{' '}
                      <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                        {formatCurrency(selectedAccount.budget.prepaidCreditBalanceUsd ?? 0, state.locale)}
                      </strong>
                    </>
                  ) : (
                    <>
                      {isVi ? 'Quota còn:' : 'Remaining:'}{' '}
                      <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                        {selectedAcctQuota
                          ? `${formatCompactTokens(selectedAcctQuota.weekly.quotaRemaining, state.locale)} Wk / ${formatCompactTokens(selectedAcctQuota.fiveHour.quotaRemaining, state.locale)} 5h`
                          : '0'}
                      </strong>
                    </>
                  )}{' '}
                  • <strong className="mono" style={{ color: 'var(--status-success-text)' }}>{formatUsdCost(preflight.estimatedCostUsd, state.locale)}</strong> •{' '}
                  {preflight.parallelTasksCount} Sub-Agents •{' '}
                  {preflight.requiredHumanGates.length} {isVi ? 'cổng HITL' : 'HITL gates'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                <span className="pill pill-teal mono" style={{ fontSize: 10.5 }}>
                  {isVi ? 'Tối ưu:' : 'Optimistic:'}{' '}
                  {formatCompactTokens(preflight.optimisticTokens ?? preflight.estimatedTokensMin, state.locale)}
                </span>
                <span className="pill mono" style={{ fontSize: 10.5 }}>
                  {isVi ? 'Dự kiến:' : 'Expected:'}{' '}
                  {formatCompactTokens(preflight.expectedTokens ?? preflight.estimatedTokensMin, state.locale)}
                </span>
                <span className="pill pill-amber mono" style={{ fontSize: 10.5 }}>
                  {isVi ? 'Sửa nhiều:' : 'High-Rework:'}{' '}
                  {formatCompactTokens(preflight.highReworkTokens ?? preflight.estimatedTokensMax, state.locale)}
                </span>
              </div>
              {!preflight.ok && (
                <div style={{ color: 'var(--status-warning-text)', fontWeight: 700, marginTop: 4, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {(preflight.issues.length > 0
                    ? preflight.issues.map((iss) => resolvePlayerFacingError(iss, state.locale))
                    : preflight.blockers.map((code) => resolvePlayerFacingError(code, state.locale))
                  ).map((err, idx) => (
                    <div key={`${err.code}_${idx}`} style={{ fontSize: 11.5, lineHeight: 1.4 }}>
                      <strong>{err.title}:</strong> {err.reason}{' '}
                      <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{err.resolution}</span>
                    </div>
                  ))}
                </div>
              )}
              {(() => {
                const setupComp = isDemoEdition()
                  ? evaluateProjectSetupCompetencies(
                      {
                        scope: setupConfig.scope,
                        priority: setupConfig.priority,
                        qualityTarget: setupConfig.qualityTarget,
                        monetizationModel: setupConfig.monetizationModel,
                        autonomyMode: setupConfig.autonomyMode,
                      },
                      state.academy,
                      state.skills
                    )
                  : null;
                if (!setupComp || setupComp.ok || setupComp.missing.length === 0) return null;
                const compCopy = getCompetencyUiCopy(state.locale);
                const firstMiss = setupComp.missing[0];
                return (
                  <div
                    data-testid="setup-competency-blocker"
                    style={{
                      marginTop: 6,
                      padding: '8px 10px',
                      borderRadius: 9,
                      background: 'var(--status-warning-bg)',
                      border: '1px solid var(--status-warning-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ fontSize: 11.5, color: 'var(--status-warning-text)' }}>
                      <strong>🔒 {compCopy.requiresLesson}:</strong>{' '}
                      {setupComp.missing
                        .map((m) => (isVi ? m.lessonTitleVi : m.lessonTitleEn))
                        .join(' • ')}
                    </div>
                    {onOpenAcademyConcept && (
                      <button
                        type="button"
                        className="btn btn-xs btn-secondary"
                        onClick={() => onOpenAcademyConcept(firstMiss.conceptId)}
                      >
                        {compCopy.learnInAcademy}
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>

            {(() => {
              const setupCompBlocked =
                isDemoEdition() &&
                !evaluateProjectSetupCompetencies(
                  {
                    scope: setupConfig.scope,
                    priority: setupConfig.priority,
                    qualityTarget: setupConfig.qualityTarget,
                    monetizationModel: setupConfig.monetizationModel,
                    autonomyMode: setupConfig.autonomyMode,
                  },
                  state.academy,
                  state.skills
                ).ok;
              return (
                <button
                  type="button"
                  data-testid="launch-studio-project-btn"
                  className="btn-dev-primary btn-md"
                  disabled={!preflight.ok || demoLaunchBlocked || setupCompBlocked || setupLockedByResearch}
                  onClick={() => {
                    if (demoLaunchBlocked || setupCompBlocked || setupLockedByResearch) return;
                    onLaunchProject({
                      ...setupConfig,
                      title: unlockedResearchReport?.confirmedProductName ?? setupConfig.title,
                      researchReportId: unlockedResearchReport?.id ?? null,
                      targetMarketId: unlockedResearchReport?.marketId ?? null,
                      targetIndustryId: unlockedResearchReport?.industryId ?? null,
                      targetRegionId: unlockedResearchReport?.regionId ?? null,
                      targetSegmentId: unlockedResearchReport?.segmentId ?? null,
                    });
                  }}
                >
                  <Rocket size={15} />
                  {demoCompleted
                    ? isVi
                      ? 'Demo đã hoàn thành (2/2)'
                      : 'Demo Completed (2/2)'
                    : demoBusy
                    ? isVi
                      ? 'Đang có 1 dự án chạy'
                      : '1 Active Project Running'
                    : demoCategoryBlocked
                    ? DEMO_UNAVAILABLE_LABEL
                    : setupCompBlocked
                    ? getCompetencyUiCopy(state.locale).requiresLesson
                    : isVi
                    ? 'Bắt đầu Dự án AI'
                    : 'Launch AI Project'}
                </button>
              );
            })()}
          </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
