import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  FastForward,
  Layers,
  Lightbulb,
  Plus,
  RefreshCw,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  GAME_CLOCK_TIMEZONE,
  PROVIDER_LIST,
  PROVIDER_REGISTRY,
  SUBSCRIPTION_PLAN_REGISTRY,
  formatResetDiagnostics,
  getAccountQuotaStatus,
  getAccountsByProvider,
  getActiveSubscriptions,
  getEffectiveQuotaClockMs,
  getSelectableModelsForSubscription,
} from '../core/ai';
import {
  computeAcademyGameplayModifiers,
} from '../core/academy';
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
  partitionStudioProjects,
  resolveComplexityTier,
} from '../core/projects';
import { getCompanyOperationalCounters } from '../engine/simulation';
import type { ProjectComplexityTier } from '../config/balance';
import { formatCompactTokens, formatCurrency, formatUsdCost } from '../i18n/format';
import { GameState } from '../types/game';
import { CompactAiSelectionBar } from './CompactAiSelectionBar';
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

interface StudioProjectsPanelProps {
  state: GameState;
  mode: 'studio_ideas' | 'studio_projects';
  focusedProjectId?: string | null;
  onLaunchProject: (setup: ProjectSetupConfig) => void;
  onSubmitHumanGate: (projectId: string, optionId: string) => void;
  onSwitchProjectAccount?: (
    projectId: string,
    targetAccountId: string,
    newModelId?: string
  ) => void;
  onWaitForQuotaReset?: (projectId: string) => void;
  onFastForward: (simMinutes: number) => void;
  onOpenAiWindow: () => void;
  onSwitchMode: (mode: 'studio_ideas' | 'studio_projects') => void;
  onOpenMyProducts?: () => void;
  onOpenAcademyConcept?: (conceptId: string) => void;
}

const CATEGORY_LABELS: Record<StudioIdeaCategory, { vi: string; en: string }> = {
  website: { vi: 'Website', en: 'Website' },
  mobile_app: { vi: 'App Di động', en: 'Mobile App' },
  desktop_software: { vi: 'Phần mềm Desktop', en: 'Desktop App' },
  game: { vi: 'Game', en: 'Game' },
  automation_tool: { vi: 'Tự động hóa', en: 'Automation' },
  marketing_campaign: { vi: 'Marketing', en: 'Marketing' },
  content_system: { vi: 'Nội dung AI', en: 'Content System' },
  research_product: { vi: 'Nghiên cứu', en: 'Research' },
  data_analysis: { vi: 'Phân tích Dữ liệu', en: 'Data Analytics' },
  digital_product: { vi: 'Sản phẩm Số', en: 'Digital Product' },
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
  onLaunchProject,
  onSubmitHumanGate,
  onSwitchProjectAccount,
  onWaitForQuotaReset,
  onFastForward,
  onOpenAiWindow,
  onSwitchMode,
  onOpenMyProducts,
  onOpenAcademyConcept,
}: StudioProjectsPanelProps) {
  const isVi = state.locale === 'vi';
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

  // Idea Board & 4-Step Project Setup state
  const [categoryFilter, setCategoryFilter] = useState<'all' | StudioIdeaCategory>('all');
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

  const [title, setTitle] = useState(selectedTemplate.title);
  const [customCategory, setCustomCategory] = useState<StudioIdeaCategory>('website');
  const [vision, setVision] = useState(selectedTemplate.concept);
  const [targetAudience, setTargetAudience] = useState(selectedTemplate.targetAudience);
  const [mainProblem, setMainProblem] = useState(selectedTemplate.mainProblem);
  const [featuresText, setFeaturesText] = useState(
    selectedTemplate.defaultFeatures.join(', ')
  );
  const [visualDirection, setVisualDirection] = useState(
    selectedTemplate.designDirections[0]?.label ?? 'Tối giản Hiện đại'
  );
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

  const selectTemplate = (tplId: string) => {
    setIsCustomIdea(false);
    setSelectedIdeaId(tplId);
    const tpl =
      STUDIO_IDEA_CATALOG.find((i) => i.id === tplId) ?? STUDIO_IDEA_CATALOG[0];
    setTitle(tpl.title);
    setVision(tpl.concept);
    setTargetAudience(tpl.targetAudience);
    setMainProblem(tpl.mainProblem);
    setFeaturesText(tpl.defaultFeatures.join(', '));
    setVisualDirection(tpl.designDirections[0]?.label ?? '');
    setComplexityTier(resolveComplexityTier(scope, tpl.category));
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

  const setupConfig: ProjectSetupConfig = useMemo(
    () => ({
      ideaId: isCustomIdea ? 'custom_concept' : selectedTemplate.id,
      title: title.trim() || selectedTemplate.title,
      category: isCustomIdea ? customCategory : selectedTemplate.category,
      vision: vision.trim() || selectedTemplate.concept,
      targetAudience: targetAudience.trim() || selectedTemplate.targetAudience,
      mainProblem: mainProblem.trim() || selectedTemplate.mainProblem,
      coreFeatures: featuresText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      visualDirection,
      priority,
      scope,
      complexityTier,
      monetizationModel,
      qualityTarget,
      deadlineDays,
      budgetUsd: 50,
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
      title,
      customCategory,
      vision,
      targetAudience,
      mainProblem,
      featuresText,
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
              onClick={() => onFastForward(60)}
            >
              <FastForward size={12} /> +1{isVi ? 'g' : 'h'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onFastForward(120)}
            >
              <FastForward size={12} /> +2{isVi ? 'g' : 'h'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onFastForward(300)}
            >
              <FastForward size={12} /> +5{isVi ? 'g' : 'h'}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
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
                  ? 'Không có dự án phát triển nào đang chạy. Các dự án đã bàn giao đã được chuyển sang Lịch sử & Sản phẩm của tôi.'
                  : 'No active AI development projects right now. Delivered projects are archived under Project History and registered in My Products.'
                : isVi
                ? 'Chưa có dự án nào trong Lịch sử.'
                : 'No completed, failed, or cancelled projects in history yet.'}
            </p>
            {projectListTab === 'active' && (
              <button
                type="button"
                className="btn btn-primary"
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
              const acctObj = state.aiCore.accounts[proj.accountId];
              const liveQuota = proj.accountId
                ? getAccountQuotaStatus(state.aiCore, proj.accountId, quotaNowMs)
                : null;
              const liveTasks = state.gameClock.scheduledActivities.filter(
                (a) =>
                  a.payload?.studioProjectId === proj.id &&
                  a.status === 'in_progress'
              );
              const isExpanded = expandedTimelineId === proj.id;
              const statusLabel =
                STATE_LABELS[proj.state]?.[isVi ? 'vi' : 'en'] ?? proj.state;

              // Target account candidate setup for Manual Switching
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
                            proj.state === 'waiting_for_resources' || proj.activeGate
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
                          <span className="pill mono" style={{ fontSize: 10 }}>
                            wait:{proj.waitingReason}
                          </span>
                        )}
                        <span className="pill mono" style={{ fontSize: 10 }}>
                          {proj.complexityTier ?? proj.scope} • {proj.monetizationModel ?? 'saas'}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                        {CATEGORY_LABELS[proj.category]?.[isVi ? 'vi' : 'en']} •{' '}
                        <strong>{provName}</strong> →{' '}
                        <strong>{acctObj?.displayName ?? proj.accountId}</strong> (<span className="mono">{proj.mainModelId}</span>)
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

                  {/* Live Account Quota Tank (progressive streaming & separate reserved tokens) */}
                  {liveQuota && proj.state !== 'completed' && (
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
                  )}

                  {/* Always-visible Gate / Blocker placement goes immediately after pipeline & resource tanks */}

                  {/* Paused — Manual Account Switching OR Wait for Reset Box (Section 5) */}
                  {proj.state === 'waiting_for_resources' && proj.pauseInfo && (
                    <div
                      className="card"
                      style={{
                        background: '#fff7e6',
                        borderColor: 'var(--amber-dark)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 13.5, color: '#8a5300' }}>
                        <AlertTriangle size={16} />
                        <span>
                          {proj.pauseInfo.reason === 'subscription_inactive'
                            ? isVi
                              ? 'Gói đăng ký tháng đã hết hạn — Dự án tạm dừng'
                              : 'Monthly subscription expired — Project paused'
                            : isVi
                            ? 'Tạm dừng — Không đủ hạn mức cho yêu cầu tiếp theo'
                            : 'Project paused — Insufficient quota for next request'}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#6b3e00', fontWeight: 600 }}>
                        {proj.pauseInfo.reason === 'quota_exhausted' &&
                        (proj.pauseInfo.requiredTokens ?? 0) > 0
                          ? isVi
                            ? `Tạm dừng: Yêu cầu AI tiếp theo dự kiến cần ${proj.pauseInfo.requiredTokens!.toLocaleString()} token, nhưng tài khoản này chỉ còn ${(proj.pauseInfo.availableTokens ?? proj.pauseInfo.quotaRemaining).toLocaleString()} token khả dụng.`
                            : proj.pauseInfo.message
                          : proj.pauseInfo.message}
                      </div>
                      <div style={{ fontSize: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 6 }}>
                        <div>
                          <strong>{isVi ? 'Nhà cung cấp:' : 'Provider:'}</strong> {provName}
                        </div>
                        <div>
                          <strong>{isVi ? 'Tài khoản:' : 'Account:'}</strong>{' '}
                          {acctObj?.displayName ?? proj.pauseInfo.accountId}
                        </div>
                        <div>
                          <strong>Model:</strong> <span className="mono">{proj.pauseInfo.modelId}</span>
                        </div>
                        <div>
                          <strong>{isVi ? 'Hạn mức:' : 'Quota:'}</strong>{' '}
                          <span className="mono">
                            {formatCompactTokens(proj.pauseInfo.quotaRemaining, state.locale)} /{' '}
                            {formatCompactTokens(proj.pauseInfo.quotaTotal, state.locale)} (used{' '}
                            {formatCompactTokens(proj.pauseInfo.quotaUsed, state.locale)})
                          </span>
                        </div>
                        <div>
                          <strong>{isVi ? 'Reset tiếp theo:' : 'Next reset:'}</strong>{' '}
                          <span className="mono">
                            {proj.pauseInfo.resetAt
                              ? (() => {
                                  const pd = formatResetDiagnostics(
                                    proj.pauseInfo.resetAt!,
                                    quotaNowMs,
                                    state.locale
                                  );
                                  return `${pd.nextResetLabel} (${isVi ? 'Còn' : 'in'} ${pd.countdownLabel})`;
                                })()
                              : '--'}
                          </span>
                        </div>
                        <div>
                          <strong>Checkpoint:</strong> {proj.pauseInfo.checkpointTaskName}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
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
                          {isVi ? 'Đổi Tài khoản Thủ công' : 'Switch Account Manually'}
                        </button>

                        {onWaitForQuotaReset && !proj.pauseInfo.waitingForReset && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => onWaitForQuotaReset(proj.id)}
                          >
                            <Clock size={12} />
                            {isVi ? 'Chờ Reset Hạn mức' : 'Wait for Quota Reset'}
                          </button>
                        )}

                        {proj.pauseInfo.waitingForReset && (
                          <span className="pill pill-teal" style={{ fontSize: 11.5 }}>
                            <Clock size={12} />{' '}
                            {isVi
                              ? 'Đang chờ Reset Hạn mức — sẽ tự động chạy tiếp'
                              : 'Waiting for quota reset — auto-resume armed'}
                          </span>
                        )}
                      </div>

                      {isSwitchOpen && (
                        <div className="inset-panel" style={{ background: 'white', display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {switchCandidates.length === 0 ? (
                            <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span>
                                {isVi
                                  ? 'Chưa có tài khoản thay thế. Hãy mua thêm tài khoản ở Cửa hàng Nhà cung cấp.'
                                  : 'No alternative account owned yet. Purchase one in the Provider Store.'}
                              </span>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={onOpenAiWindow}
                              >
                                {isVi ? 'Mở Cửa hàng Nhà cung cấp' : 'Open Provider Store'}
                              </button>
                            </div>
                          ) : (
                            <>
                              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
                                <strong>{isVi ? 'Chọn Tài khoản đích (cùng hoặc khác Nhà cung cấp):' : 'Select Target Account:'}</strong>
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
                                    return (
                                      <option key={cand.id} value={cand.id}>
                                        {pName} — {cand.displayName} (5h {formatCompactTokens(q?.fiveHour.quotaRemaining ?? 0, state.locale)} · Wk {formatCompactTokens(q?.weekly.quotaRemaining ?? 0, state.locale)})
                                      </option>
                                    );
                                  })}
                                </select>
                              </label>

                              {chosenSwitchAcct && !supportsCurrentModel && (
                                <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
                                  <span style={{ color: 'var(--amber-dark)', fontWeight: 700 }}>
                                    {isVi
                                      ? `Tài khoản đích (${PROVIDER_REGISTRY[chosenSwitchAcct.providerId]?.name ?? chosenSwitchAcct.providerId}) không hỗ trợ ${proj.mainModelId}. Vui lòng chọn model tương thích:`
                                      : `Target account does not support ${proj.mainModelId}. Choose a compatible model:`}
                                  </span>
                                  <select
                                    value={resolvedSwitchModel}
                                    onChange={(e) => setSwitchTargetModelId(e.target.value)}
                                    style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                                  >
                                    {chosenSwitchModels.map((m) => (
                                      <option key={m.id} value={m.id}>
                                        {m.officialName} ({m.id})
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
                                  {isVi ? 'Hủy' : 'Cancel'}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={
                                    !chosenSwitchAcct ||
                                    (!supportsCurrentModel && !resolvedSwitchModel)
                                  }
                                  onClick={() => {
                                    if (!chosenSwitchAcct) return;
                                    onSwitchProjectAccount?.(
                                      proj.id,
                                      chosenSwitchAcct.id,
                                      supportsCurrentModel ? undefined : resolvedSwitchModel
                                    );
                                    setSwitchOpenForProjId(null);
                                  }}
                                >
                                  {supportsCurrentModel
                                    ? isVi
                                      ? `Chuyển sang ${chosenSwitchAcct?.displayName} & Tiếp tục (Giữ ${proj.mainModelId})`
                                      : `Switch & Resume (${proj.mainModelId})`
                                    : isVi
                                    ? `Chuyển & Tiếp tục với ${resolvedSwitchModel}`
                                    : `Switch & Resume with ${resolvedSwitchModel}`}
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Human-in-the-Loop Gate Review Box */}
                  {proj.activeGate && (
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
                        <span>{proj.activeGate.title}</span>
                      </div>
                      <div style={{ fontSize: 12.5 }}>{proj.activeGate.summary}</div>
                      {proj.activeGate.proposedFeatures &&
                        proj.activeGate.proposedFeatures.length > 0 && (
                          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                            {proj.activeGate.proposedFeatures.map((feat) => (
                              <span key={feat} className="pill" style={{ fontSize: 11 }}>
                                {feat}
                              </span>
                            ))}
                          </div>
                        )}
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                        {proj.activeGate.options.map((opt, idx) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`btn btn-sm ${
                              idx === 0 ? 'btn-primary' : 'btn-outline'
                            }`}
                            onClick={() => onSubmitHumanGate(proj.id, opt.id)}
                            title={opt.impactSummary}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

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
                          border: `1px solid ${hasUrgentQA ? 'var(--amber-dark)' : 'var(--border-soft)'}`,
                          background: hasUrgentQA ? '#fffaf0' : 'rgba(255,255,255,0.9)',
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
                            className="btn btn-primary btn-sm"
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
                              {entry.accountId} → {entry.modelId} •{' '}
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
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Top Category Filter & Custom Concept Switch */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button"
          className={`btn btn-sm ${
            !isCustomIdea && categoryFilter === 'all' ? 'btn-primary' : 'btn-outline'
          }`}
          onClick={() => {
            setIsCustomIdea(false);
            setCategoryFilter('all');
          }}
        >
          {isVi ? 'Tất cả' : 'All'} ({STUDIO_IDEA_CATALOG.length})
        </button>
        {(Object.keys(CATEGORY_LABELS) as StudioIdeaCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            className={`btn btn-sm ${
              !isCustomIdea && categoryFilter === cat ? 'btn-primary' : 'btn-outline'
            }`}
            onClick={() => {
              setIsCustomIdea(false);
              setCategoryFilter(cat);
              const first = STUDIO_IDEA_CATALOG.find((i) => i.category === cat);
              if (first) selectTemplate(first.id);
            }}
          >
            {CATEGORY_LABELS[cat][isVi ? 'vi' : 'en']}
          </button>
        ))}
        <button
          type="button"
          className={`btn btn-sm ${isCustomIdea ? 'btn-secondary' : 'btn-outline'}`}
          onClick={() => {
            setIsCustomIdea(true);
            setTitle(isVi ? 'Ý tưởng Dự án Tùy chỉnh' : 'Custom AI Product Concept');
          }}
        >
          <Sparkles size={12} />
          {isVi ? 'Tự tạo Ý tưởng' : 'Custom Concept'}
        </button>
      </div>

      <div className="master-detail">
        {/* Left List: Catalog Templates */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filteredCatalog.map((tpl) => {
            const selected = !isCustomIdea && selectedIdeaId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                className={`selectable-card ${selected ? 'selected' : ''}`}
                onClick={() => selectTemplate(tpl.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <strong style={{ fontSize: 13 }}>{tpl.title}</strong>
                  <span className="pill" style={{ fontSize: 10 }}>
                    {CATEGORY_LABELS[tpl.category][isVi ? 'vi' : 'en']}
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                  ~{tpl.estimatedHours}{isVi ? 'g' : 'h'} •{' '}
                  {formatCompactTokens(tpl.estimatedTokens, state.locale)} tokens •{' '}
                  <strong className="mono">{formatCurrency(tpl.baseReward, state.locale)}</strong>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Wizard: Visual 7-Stage Progress -> Execution Config -> Preflight */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
                : selectedTemplate.title}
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
                onChange={(e) => setTitle(e.target.value)}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              />
            </label>
            {isCustomIdea ? (
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
                <strong>{isVi ? 'Danh mục' : 'Category'}</strong>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as StudioIdeaCategory)}
                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                >
                  {(Object.keys(CATEGORY_LABELS) as StudioIdeaCategory[]).map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c][isVi ? 'vi' : 'en']}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
                <strong>{isVi ? 'Đối tượng Mục tiêu' : 'Target Audience'}</strong>
                <input
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                />
              </label>
            )}
          </div>

          <div className="grid-2" style={{ gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
              <strong>{isVi ? 'Tầm nhìn & Giải pháp' : 'Vision & Solution'}</strong>
              <input
                type="text"
                value={vision}
                onChange={(e) => setVision(e.target.value)}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
              <strong>{isVi ? 'Tính năng Cốt lõi (phân cách dấu phẩy)' : 'Core Features'}</strong>
              <input
                type="text"
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              />
            </label>
          </div>

          {/* Design Direction & Scope/Autonomy */}
          {!isCustomIdea && selectedTemplate.designDirections.length > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
                {isVi ? 'Hướng Thiết kế (Design Direction):' : 'Design Direction:'}
              </div>
              <div className="grid-3" style={{ gap: 6 }}>
                {selectedTemplate.designDirections.map((dir) => (
                  <button
                    key={dir.id}
                    type="button"
                    className={`selectable-card ${
                      visualDirection === dir.label ? 'selected' : ''
                    }`}
                    onClick={() => setVisualDirection(dir.label)}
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
                <option value="prototype">Prototype (1M–3M tok)</option>
                <option value="website">Small Website (5M–15M tok)</option>
                <option value="web_app">Web App / SaaS (15M–50M tok)</option>
                <option value="medium_fullstack">Medium Full-Stack (30M–80M tok)</option>
                <option value="complex_fullstack">Complex Full-Stack (50M–150M+ tok)</option>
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
                <option value="saas">SaaS Recurring</option>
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
                <option value="mvp">MVP (Nhanh, gọn)</option>
                <option value="standard">Standard (Cân bằng)</option>
                <option value="ambitious">Ambitious (Đầy đủ)</option>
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
                  className="btn btn-primary btn-sm"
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
                  className={`btn btn-sm ${contextFocusMode === modeVal ? 'btn-primary' : 'btn-outline'}`}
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
                    className={`btn btn-sm ${active ? 'btn-secondary' : 'btn-outline'}`}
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
              background: preflight.ok ? '#f3fbfc' : 'var(--amber-soft)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{ fontWeight: 800 }}>
                {isVi ? 'Bước 4 — Xác nhận Cấu hình Thực thi:' : 'Step 4 — Execution Configuration Summary:'}
              </div>
              <div>
                <strong>{PROVIDER_REGISTRY[selectedProviderId]?.name ?? selectedProviderId}</strong> →{' '}
                <strong>{selectedAccount?.displayName ?? (isVi ? 'Chưa chọn TK' : 'No Account')}</strong> (
                {selectedSub
                  ? SUBSCRIPTION_PLAN_REGISTRY[selectedSub.planId]?.name ?? selectedSub.planId
                  : '--'}
                ) → <strong className="mono">{selectedModelId || '--'}</strong> •{' '}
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Clock size={13} />
                <span>
                  {isVi ? 'Quota còn:' : 'Remaining:'}{' '}
                  <strong className="mono">
                    {selectedAcctQuota
                      ? `${formatCompactTokens(selectedAcctQuota.weekly.quotaRemaining, state.locale)} Wk / ${formatCompactTokens(selectedAcctQuota.fiveHour.quotaRemaining, state.locale)} 5h`
                      : '0'}
                  </strong>{' '}
                  • <strong className="mono">{formatUsdCost(preflight.estimatedCostUsd, state.locale)}</strong> •{' '}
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
              {preflight.riskFactors && preflight.riskFactors.length > 0 && (
                <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                  {preflight.riskFactors.join(' • ')}
                </div>
              )}
              {!preflight.ok && (
                <div style={{ color: 'var(--amber-dark)', fontWeight: 700, marginTop: 2 }}>
                  {isVi ? 'Chặn tiền kiểm:' : 'Preflight blockers:'} {preflight.blockers.join(', ')}
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={!preflight.ok}
              onClick={() => onLaunchProject(setupConfig)}
            >
              <Rocket size={15} />
              {isVi ? 'Bắt đầu Dự án AI' : 'Launch AI Project'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
