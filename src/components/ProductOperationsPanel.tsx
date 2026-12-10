import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import {
  PROVIDER_REGISTRY,
  getActiveSubscriptions,
  getSelectableModelsForSubscription,
} from '../core/ai';
import {
  type ActivateOperationsTeamConfig,
  OPERATIONAL_AGENT_ROLES,
  OPERATIONAL_OBJECTIVE_LABELS,
  type OperationalAgentRole,
  type OperationalAutonomyMode,
  type OperationalObjective,
  type ProductOperationsTeam,
  createInitialProductOperationsState,
} from '../core/operations';
import {
  type ProductRecord,
  type UpgradeImprovementCategory,
  summarizeProductReviews,
} from '../core/products';
import { formatCompactTokens } from '../i18n/format';
import { GameState } from '../types/game';

interface ProductOperationsPanelProps {
  state: GameState;
  product: ProductRecord;
  onActivateOperations: (config: ActivateOperationsTeamConfig) => void;
  onUpdateOperationsConfig: (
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
      >
    >
  ) => void;
  onToggleOperationalAgent: (
    teamId: string,
    role: OperationalAgentRole,
    enabled: boolean
  ) => void;
  onTriggerOperationsCycle: (teamId: string) => void;
  onApproveOperationalTask: (taskId: string) => void;
  onRejectOperationalTask: (taskId: string) => void;
  onCreateUpgradeFromOps: (
    categories: UpgradeImprovementCategory[],
    description: string
  ) => void;
  onGoToAiAgents?: () => void;
}

const ALL_OBJECTIVES = Object.keys(OPERATIONAL_OBJECTIVE_LABELS) as OperationalObjective[];

export function ProductOperationsPanel({
  state,
  product,
  onActivateOperations,
  onUpdateOperationsConfig,
  onToggleOperationalAgent,
  onTriggerOperationsCycle,
  onApproveOperationalTask,
  onRejectOperationalTask,
  onCreateUpgradeFromOps,
  onGoToAiAgents,
}: ProductOperationsPanelProps) {
  const isVi = state.locale === 'vi';
  const opsState = state.productOperations ?? createInitialProductOperationsState();
  const team = opsState.teams.find((t) => t.productId === product.productId) ?? null;

  const activeSubs = getActiveSubscriptions(state.aiCore);
  const [selectedSubId, setSelectedSubId] = useState<string>(activeSubs[0]?.id ?? '');
  const chosenSub =
    activeSubs.find((s) => s.id === selectedSubId) ?? activeSubs[0] ?? null;
  const selectableModels = chosenSub
    ? getSelectableModelsForSubscription(state.aiCore, chosenSub.id)
    : [];
  const [selectedModelId, setSelectedModelId] = useState<string>(
    chosenSub?.selectedModelId ?? selectableModels[0]?.id ?? ''
  );
  const effectiveModelId = selectableModels.some((m) => m.id === selectedModelId)
    ? selectedModelId
    : chosenSub?.selectedModelId ?? selectableModels[0]?.id ?? '';

  const [autonomyMode, setAutonomyMode] = useState<OperationalAutonomyMode>('approval_based');
  const [objectives, setObjectives] = useState<OperationalObjective[]>([
    'grow_mau',
    'improve_conversion',
    'improve_user_rating',
  ]);
  const [enabledRoles, setEnabledRoles] = useState<OperationalAgentRole[]>(
    OPERATIONAL_AGENT_ROLES.filter((r) => r.defaultEnabledOnStart).map((r) => r.role)
  );
  const [dailyBudget, setDailyBudget] = useState(40);
  const [monthlyBudget, setMonthlyBudget] = useState(450);
  const [maxAiMonthlyUsd, setMaxAiMonthlyUsd] = useState(120);
  const [maxMarketingMonthlyUsd, setMaxMarketingMonthlyUsd] = useState(280);
  const [maxPerCampaignUsd, setMaxPerCampaignUsd] = useState(65);
  const [emergencyReserveUsd, setEmergencyReserveUsd] = useState(60);

  // Dashboard expand/collapse states
  const [expandedAgentRole, setExpandedAgentRole] = useState<OperationalAgentRole | null>(null);
  const [rosterExpanded, setRosterExpanded] = useState(false);
  const [campaignsExpanded, setCampaignsExpanded] = useState(true);
  const [reportsExpanded, setReportsExpanded] = useState(true);
  const [budgetEditOpen, setBudgetEditOpen] = useState(false);

  const toggleObjective = (obj: OperationalObjective) => {
    setObjectives((prev) =>
      prev.includes(obj) ? prev.filter((x) => x !== obj) : [...prev, obj].slice(0, 4)
    );
  };

  const toggleStarterRole = (role: OperationalAgentRole) => {
    if (role === 'ops_manager') return;
    setEnabledRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  if (!team) {
    return (
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Bot size={16} color="var(--teal-dark)" />
              {isVi ? 'Thiết lập Đội Vận hành Sản phẩm AI' : 'Set Up AI Product Operations Team'}
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--ink-secondary)' }}>
              {isVi
                ? 'Tách biệt hoàn toàn với Dự án Phát triển. Đội Operations tự động phân tích số liệu, chạy SEO, sáng tạo nội dung, chăm sóc cộng đồng và đề xuất nâng cấp sau bàn giao.'
                : 'Independent from Product Development. Your AI Operations Team continuously markets, monitors, gathers user feedback, and coordinates improvements post-delivery.'}
            </p>
          </div>
          <span className="pill pill-teal mono">{product.version}</span>
        </div>

        {activeSubs.length === 0 ? (
          <div className="inset-panel" style={{ background: '#fff5eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12 }}>
              {isVi
                ? 'Cần ít nhất 1 Gói AI Provider đang hoạt động để cấp hạn mức & mô hình cho Đội Vận hành.'
                : 'At least 1 active AI Provider subscription is required to power Operations Agents.'}
            </span>
            {onGoToAiAgents && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onGoToAiAgents}>
                <Cpu size={13} />
                {isVi ? 'Mở AI Agents & Gói' : 'Open AI Providers'}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid-3" style={{ gap: 8 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Tài khoản & Gói AI' : 'AI Provider Account'}</strong>
                <select
                  value={chosenSub?.id ?? ''}
                  onChange={(e) => setSelectedSubId(e.target.value)}
                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                >
                  {activeSubs.map((s) => {
                    const acct = state.aiCore.accounts[s.accountId];
                    const prov = PROVIDER_REGISTRY[s.providerId]?.name ?? s.providerId;
                    return (
                      <option key={s.id} value={s.id}>
                        {prov} — {acct?.displayName ?? s.accountId}
                      </option>
                    );
                  })}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Mô hình AI được cấp phép' : 'Permitted AI Model'}</strong>
                <select
                  value={effectiveModelId}
                  onChange={(e) => setSelectedModelId(e.target.value)}
                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                >
                  {selectableModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.officialName} ({m.id})
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Cơ chế Tự chủ' : 'Autonomy Level'}</strong>
                <select
                  value={autonomyMode}
                  onChange={(e) => setAutonomyMode(e.target.value as OperationalAutonomyMode)}
                  style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                >
                  <option value="manual">
                    {isVi ? 'Thủ công (Đề xuất → Chờ duyệt từng việc)' : 'Manual (Player approves all tasks)'}
                  </option>
                  <option value="approval_based">
                    {isVi ? 'Duyệt cổng (Tự nghiên cứu → Duyệt xuất bản/chi)' : 'Approval-Based (Auto research, gated publish)'}
                  </option>
                  <option value="autonomous">
                    {isVi ? 'Tự chủ có hạn mức (Tự chạy trong ngân sách)' : 'Autonomous (Executes within caps)'}
                  </option>
                </select>
              </label>
            </div>

            <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <strong style={{ fontSize: 12 }}>
                {isVi ? 'Mục tiêu Vận hành Ưu tiên' : 'Operating Objectives'}
              </strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {ALL_OBJECTIVES.map((obj) => {
                  const sel = objectives.includes(obj);
                  return (
                    <button
                      key={obj}
                      type="button"
                      className={`btn btn-sm ${sel ? 'btn-secondary' : 'btn-outline'}`}
                      onClick={() => toggleObjective(obj)}
                    >
                      {OPERATIONAL_OBJECTIVE_LABELS[obj][isVi ? 'vi' : 'en']}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <strong style={{ fontSize: 12 }}>
                {isVi ? 'Thành phần Đội Vận hành (có thể mở rộng thêm sau)' : 'Operational Agent Roster (Scalable)'}
              </strong>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 6 }}>
                {OPERATIONAL_AGENT_ROLES.map((meta) => {
                  const active = enabledRoles.includes(meta.role);
                  return (
                    <label
                      key={meta.role}
                      style={{
                        display: 'flex',
                        gap: 6,
                        alignItems: 'flex-start',
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: `1px solid ${active ? 'var(--teal)' : 'var(--border-soft)'}`,
                        background: active ? 'rgba(240,250,248,0.85)' : '#fff',
                        cursor: meta.role === 'ops_manager' ? 'default' : 'pointer',
                        fontSize: 11,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        disabled={meta.role === 'ops_manager'}
                        onChange={() => toggleStarterRole(meta.role)}
                      />
                      <div>
                        <strong>{isVi ? meta.nameVi : meta.nameEn}</strong>
                        <div style={{ color: 'var(--ink-muted)', fontSize: 10 }}>
                          {isVi ? meta.descVi : meta.descEn}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid-3" style={{ gap: 8 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Ngân sách Ngày ($)' : 'Daily Budget ($)'}</strong>
                <input
                  type="number"
                  min={5}
                  value={dailyBudget}
                  onChange={(e) => setDailyBudget(Math.max(5, Number(e.target.value) || 10))}
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Ngân sách Tháng ($)' : 'Monthly Budget ($)'}</strong>
                <input
                  type="number"
                  min={25}
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(Math.max(25, Number(e.target.value) || 50))}
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Quỹ Dự phòng Tối thiểu ($)' : 'Emergency Reserve ($)'}</strong>
                <input
                  type="number"
                  min={0}
                  value={emergencyReserveUsd}
                  onChange={(e) => setEmergencyReserveUsd(Math.max(0, Number(e.target.value) || 0))}
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Giới hạn AI / Tháng ($)' : 'Max AI / Month ($)'}</strong>
                <input
                  type="number"
                  min={5}
                  value={maxAiMonthlyUsd}
                  onChange={(e) => setMaxAiMonthlyUsd(Math.max(5, Number(e.target.value) || 10))}
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Giới hạn Marketing / Tháng ($)' : 'Max Marketing / Month ($)'}</strong>
                <input
                  type="number"
                  min={10}
                  value={maxMarketingMonthlyUsd}
                  onChange={(e) => setMaxMarketingMonthlyUsd(Math.max(10, Number(e.target.value) || 20))}
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Trần mỗi Chiến dịch ($)' : 'Per-Campaign Limit ($)'}</strong>
                <input
                  type="number"
                  min={5}
                  value={maxPerCampaignUsd}
                  onChange={(e) => setMaxPerCampaignUsd(Math.max(5, Number(e.target.value) || 10))}
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!chosenSub || !effectiveModelId}
                onClick={() => {
                  if (!chosenSub || !effectiveModelId) return;
                  onActivateOperations({
                    productId: product.productId,
                    providerId: chosenSub.providerId,
                    accountId: chosenSub.accountId,
                    subscriptionInstanceId: chosenSub.id,
                    modelId: effectiveModelId,
                    autonomyMode,
                    operatingObjectives: objectives,
                    dailyBudget,
                    monthlyBudget,
                    spendingLimits: {
                      maxAiMonthlyUsd,
                      maxMarketingMonthlyUsd,
                      maxPerCampaignUsd,
                      emergencyReserveUsd,
                    },
                    enabledRoles,
                  });
                }}
              >
                <Sparkles size={14} />
                {isVi ? 'Kích hoạt Đội Vận hành Sản phẩm AI' : 'Activate AI Operations Team'}
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  // Active Product Operations Center Dashboard
  const teamAssignments = opsState.assignments.filter(
    (a) => a.operationsTeamId === team.operationsTeamId
  );
  const teamTasks = opsState.tasks.filter(
    (t) => t.operationsTeamId === team.operationsTeamId
  );
  const teamCampaigns = opsState.campaigns.filter(
    (c) => c.operationsTeamId === team.operationsTeamId
  );
  const teamReports = opsState.reports.filter(
    (r) => r.operationsTeamId === team.operationsTeamId
  );

  const pendingApprovals = teamTasks.filter((t) => t.status === 'waiting_approval');
  const blockedTasks = teamTasks.filter(
    (t) => t.status === 'blocked_budget' || t.status === 'blocked_quota'
  );
  const revSummary = summarizeProductReviews(product.reviews, product.experienceDimensions);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Header & Controls */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: 15 }}>
                {isVi ? 'Trung tâm Vận hành Sản phẩm AI' : 'Product Operations Center'}
              </strong>
              <span className={`pill ${team.status === 'active' ? 'pill-teal' : 'pill-amber'} mono`}>
                {team.status === 'active'
                  ? isVi ? 'Đang vận hành' : 'Active'
                  : isVi ? 'Đã tạm dừng' : 'Paused'}
              </span>
              <span className="pill mono">{team.autonomyMode}</span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
              {PROVIDER_REGISTRY[team.providerId]?.name ?? team.providerId} •{' '}
              <span className="mono">{team.modelId}</span> •{' '}
              {formatCompactTokens(team.tokensUsedTotal, state.locale)} {isVi ? 'tokens đã dùng' : 'tokens used'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                onUpdateOperationsConfig(team.operationsTeamId, {
                  status: team.status === 'active' ? 'paused' : 'active',
                })
              }
            >
              {team.status === 'active' ? <PauseCircle size={13} /> : <PlayCircle size={13} />}
              {team.status === 'active'
                ? isVi ? 'Tạm dừng Vận hành' : 'Pause Operations'
                : isVi ? 'Tiếp tục Vận hành' : 'Resume Operations'}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={team.status !== 'active'}
              onClick={() => onTriggerOperationsCycle(team.operationsTeamId)}
            >
              <RefreshCw size={13} />
              {isVi ? 'Chạy Chu kỳ Mới' : 'Run Ops Cycle'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setBudgetEditOpen((v) => !v)}
            >
              <Sliders size={13} />
              {isVi ? 'Ngân sách & Tự chủ' : 'Budgets & Mode'}
            </button>
          </div>
        </div>

        {/* Metrics & Budget Overview */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
          <div className="inset-panel">
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>{isVi ? 'Chi Hôm nay / Ngày' : 'Daily Spend / Cap'}</div>
            <div className="mono" style={{ fontWeight: 800 }}>${team.spentTodayUsd} / ${team.dailyBudget}</div>
          </div>
          <div className="inset-panel">
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>{isVi ? 'Chi Tháng / Trần Tháng' : 'Monthly Spend / Cap'}</div>
            <div className="mono" style={{ fontWeight: 800 }}>${team.spentThisMonthUsd} / ${team.monthlyBudget}</div>
          </div>
          <div className="inset-panel">
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>{isVi ? 'Lưu lượng & Người dùng' : 'Users & Revenue/d'}</div>
            <div className="mono" style={{ fontWeight: 800 }}>
              {product.businessMetrics?.activeUsers ?? 0} {isVi ? 'ND' : 'u'} • ${product.businessMetrics?.dailyRevenue ?? 0}/d
            </div>
          </div>
          <div className="inset-panel">
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>{isVi ? 'Đánh giá Người dùng' : 'User Rating'}</div>
            <div className="mono" style={{ fontWeight: 800 }}>
              {revSummary.rawAverageRating !== null
                ? `${revSummary.rawAverageRating.toFixed(1)}/5 (${revSummary.totalReviewCount})`
                : isVi ? 'Chưa có' : 'No reviews'}
            </div>
          </div>
        </div>

        {budgetEditOpen && (
          <div className="inset-panel" style={{ background: '#f8faf9', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <label style={{ fontSize: 11 }}>
              <strong>{isVi ? 'Tự chủ' : 'Autonomy'}</strong>
              <select
                value={team.autonomyMode}
                onChange={(e) =>
                  onUpdateOperationsConfig(team.operationsTeamId, {
                    autonomyMode: e.target.value as OperationalAutonomyMode,
                  })
                }
                style={{ display: 'block', padding: '4px 6px', borderRadius: 6, marginTop: 2 }}
              >
                <option value="manual">{isVi ? 'Thủ công' : 'Manual'}</option>
                <option value="approval_based">{isVi ? 'Duyệt cổng' : 'Approval-Based'}</option>
                <option value="autonomous">{isVi ? 'Tự chủ' : 'Autonomous'}</option>
              </select>
            </label>
            <label style={{ fontSize: 11 }}>
              <strong>{isVi ? 'Trần Ngày ($)' : 'Daily Cap ($)'}</strong>
              <input
                type="number"
                value={team.dailyBudget}
                onChange={(e) =>
                  onUpdateOperationsConfig(team.operationsTeamId, {
                    dailyBudget: Math.max(5, Number(e.target.value) || 5),
                  })
                }
                style={{ display: 'block', width: 90, padding: '4px 6px', borderRadius: 6, marginTop: 2 }}
              />
            </label>
            <label style={{ fontSize: 11 }}>
              <strong>{isVi ? 'Trần Tháng ($)' : 'Monthly Cap ($)'}</strong>
              <input
                type="number"
                value={team.monthlyBudget}
                onChange={(e) =>
                  onUpdateOperationsConfig(team.operationsTeamId, {
                    monthlyBudget: Math.max(20, Number(e.target.value) || 20),
                  })
                }
                style={{ display: 'block', width: 95, padding: '4px 6px', borderRadius: 6, marginTop: 2 }}
              />
            </label>
          </div>
        )}
      </div>

      {/* Always-Visible Approvals & Blocker Alerts */}
      {(pendingApprovals.length > 0 || blockedTasks.length > 0) && (
        <div className="card" style={{ borderColor: 'var(--amber-dark)', background: '#fffaf0', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 12.5, color: '#9a3412' }}>
            <AlertTriangle size={15} />
            <span>
              {isVi
                ? `Cần chú ý Vận hành: ${pendingApprovals.length} chờ duyệt • ${blockedTasks.length} bị chặn tài nguyên`
                : `Operational Attention Needed: ${pendingApprovals.length} awaiting approval • ${blockedTasks.length} blocked`}
            </span>
          </div>

          {pendingApprovals.map((task) => (
            <div
              key={task.taskId}
              className="inset-panel"
              style={{ background: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
            >
              <div style={{ fontSize: 11.5 }}>
                <strong>{isVi ? task.titleVi : task.titleEn}</strong>{' '}
                <span className="pill mono" style={{ fontSize: 10 }}>
                  {task.role} • ${task.moneyCostUsd}
                </span>
                <div style={{ color: 'var(--ink-secondary)', fontSize: 11 }}>
                  {isVi ? task.descriptionVi : task.descriptionEn}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {task.taskType === 'upgrade_proposal' && task.proposedUpgradeCategories && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      onApproveOperationalTask(task.taskId);
                      onCreateUpgradeFromOps(
                        task.proposedUpgradeCategories!,
                        task.proposedUpgradeDescription ?? ''
                      );
                    }}
                  >
                    <Sparkles size={12} />
                    {isVi ? 'Mở Nâng cấp Sản phẩm' : 'Create Upgrade Project'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onApproveOperationalTask(task.taskId)}
                >
                  <CheckCircle2 size={12} />
                  {isVi ? 'Phê duyệt' : 'Approve'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onRejectOperationalTask(task.taskId)}
                >
                  <XCircle size={12} />
                  {isVi ? 'Từ chối' : 'Reject'}
                </button>
              </div>
            </div>
          ))}

          {blockedTasks.map((task) => (
            <div key={task.taskId} style={{ fontSize: 11.5, color: '#9a3412' }}>
              • <strong>{isVi ? task.titleVi : task.titleEn}:</strong> {task.blockerReason}
            </div>
          ))}
        </div>
      )}

      {/* Compact Expandable Agent Operational Task Board */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 13 }}>
            {isVi ? 'Bảng Tác vụ Đội Agent Vận hành' : 'Operational Agent Task Board'}
          </strong>
          <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
            {isVi ? 'Nhấn vào từng Agent để xem chi tiết & phụ thuộc' : 'Click an Agent row to inspect dependencies & history'}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {teamAssignments
            .filter((a) => a.enabled)
            .map((asgn) => {
              const meta = OPERATIONAL_AGENT_ROLES.find((m) => m.role === asgn.role)!;
              const agentTasks = teamTasks.filter((t) => t.role === asgn.role);
              const activeTask =
                agentTasks.find((t) => t.status === 'running') ??
                agentTasks.find((t) => t.status === 'waiting_approval') ??
                agentTasks.find((t) => t.status === 'blocked_budget' || t.status === 'blocked_quota') ??
                agentTasks.find((t) => t.status === 'queued') ??
                agentTasks[agentTasks.length - 1];
              const isOpen = expandedAgentRole === asgn.role;
              const depBlocked =
                activeTask?.status === 'queued' &&
                activeTask.dependencies.some(
                  (depId) => teamTasks.find((d) => d.taskId === depId)?.status !== 'completed'
                );

              const badgeText = !activeTask
                ? isVi ? 'Sẵn sàng' : 'Idle'
                : depBlocked
                ? isVi ? 'Chờ dữ liệu đầu vào' : 'Waiting for assets'
                : activeTask.status === 'running'
                ? isVi ? 'Đang chạy' : 'Working'
                : activeTask.status === 'waiting_approval'
                ? isVi ? 'Chờ duyệt' : 'Approval'
                : activeTask.status === 'completed'
                ? isVi ? 'Hoàn thành' : 'Completed'
                : isVi ? 'Bị chặn' : 'Blocked';

              return (
                <div
                  key={asgn.assignmentId}
                  style={{
                    border: '1px solid var(--border-soft)',
                    borderRadius: 9,
                    background: '#fff',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedAgentRole(isOpen ? null : asgn.role)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 10px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, flex: 1 }}>
                      {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      <strong style={{ fontSize: 12 }}>{isVi ? meta.nameVi : meta.nameEn}</strong>
                      <span style={{ fontSize: 11.5, color: 'var(--ink-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {activeTask ? (isVi ? activeTask.titleVi : activeTask.titleEn) : isVi ? 'Chưa có việc mới' : 'Awaiting next cycle'}
                      </span>
                    </div>
                    <span
                      className={`pill mono ${
                        activeTask?.status === 'running' || activeTask?.status === 'completed'
                          ? 'pill-teal'
                          : activeTask?.status === 'waiting_approval' || activeTask?.status === 'blocked_budget' || activeTask?.status === 'blocked_quota'
                          ? 'pill-amber'
                          : ''
                      }`}
                      style={{ fontSize: 10 }}
                    >
                      {badgeText}
                    </span>
                  </button>

                  {isOpen && (
                    <div style={{ padding: '8px 12px', borderTop: '1px solid var(--border-soft)', background: '#fafbfa', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11.5 }}>
                      <div style={{ color: 'var(--ink-secondary)' }}>
                        {isVi ? meta.descVi : meta.descEn}
                      </div>
                      {agentTasks.length === 0 ? (
                        <div style={{ color: 'var(--ink-muted)' }}>{isVi ? 'Chưa có lịch sử tác vụ.' : 'No task history yet.'}</div>
                      ) : (
                        agentTasks.slice(-6).reverse().map((t) => (
                          <div key={t.taskId} className="inset-panel" style={{ background: '#fff', fontSize: 11 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                              <span>{isVi ? t.titleVi : t.titleEn}</span>
                              <span className="mono">{t.status} • {t.resourceUsage.tokensUsed} tok</span>
                            </div>
                            {t.dependencies.length > 0 && (
                              <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>
                                {isVi ? 'Phụ thuộc:' : 'Depends on:'} {t.dependencies.join(', ')}
                              </div>
                            )}
                            {(isVi ? t.outputSummaryVi : t.outputSummaryEn) && (
                              <div style={{ color: 'var(--teal-dark)', marginTop: 2 }}>
                                → {isVi ? t.outputSummaryVi : t.outputSummaryEn}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>

      {/* Expandable Team Scaling Roster */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <button
          type="button"
          onClick={() => setRosterExpanded((v) => !v)}
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '9px 12px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 12.5 }}>
            {rosterExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            <Users size={13} />
            {isVi
              ? `Mở rộng Nhân sự Vận hành (${teamAssignments.filter((a) => a.enabled).length}/${teamAssignments.length} vai trò đang bật)`
              : `Scale Agent Team (${teamAssignments.filter((a) => a.enabled).length}/${teamAssignments.length} roles active)`}
          </span>
        </button>
        {rosterExpanded && (
          <div style={{ padding: '8px 12px 12px', borderTop: '1px solid var(--border-soft)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 6 }}>
            {teamAssignments.map((a) => {
              const meta = OPERATIONAL_AGENT_ROLES.find((m) => m.role === a.role)!;
              return (
                <label
                  key={a.assignmentId}
                  style={{
                    display: 'flex',
                    gap: 6,
                    alignItems: 'center',
                    padding: '5px 8px',
                    borderRadius: 7,
                    border: '1px solid var(--border-soft)',
                    fontSize: 11.5,
                    cursor: a.role === 'ops_manager' ? 'default' : 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={a.enabled}
                    disabled={a.role === 'ops_manager'}
                    onChange={(e) => onToggleOperationalAgent(team.operationsTeamId, a.role, e.target.checked)}
                  />
                  <span>{isVi ? meta.nameVi : meta.nameEn}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Expandable Campaigns & Operational Reports */}
      <div className="grid-2" style={{ gap: 10 }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <button
            type="button"
            onClick={() => setCampaignsExpanded((v) => !v)}
            style={{ width: '100%', padding: '9px 12px', border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}
          >
            {campaignsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            <Activity size={13} />
            {isVi ? `Chiến dịch Vận hành (${teamCampaigns.length})` : `Operational Campaigns (${teamCampaigns.length})`}
          </button>
          {campaignsExpanded && (
            <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {teamCampaigns.length === 0 ? (
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{isVi ? 'Chưa có chiến dịch.' : 'No campaigns yet.'}</div>
              ) : (
                teamCampaigns.slice(-6).reverse().map((c) => (
                  <div key={c.campaignId} className="inset-panel" style={{ fontSize: 11 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                      <span>{c.campaignType.toUpperCase()} (${c.budget})</span>
                      <span className="pill mono" style={{ fontSize: 10 }}>{c.status}</span>
                    </div>
                    <div className="mono" style={{ color: 'var(--ink-secondary)' }}>
                      {c.performanceMetrics.impressions} imp • {c.performanceMetrics.visitors} vis • {c.performanceMetrics.conversions} conv • ROI {c.performanceMetrics.roiPct}%
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <button
            type="button"
            onClick={() => setReportsExpanded((v) => !v)}
            style={{ width: '100%', padding: '9px 12px', border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}
          >
            {reportsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            <ShieldCheck size={13} />
            {isVi ? `Báo cáo Vận hành (${teamReports.length})` : `Operational Reports (${teamReports.length})`}
          </button>
          {reportsExpanded && (
            <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {teamReports.length === 0 ? (
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{isVi ? 'Báo cáo đầu tiên sẽ xuất hiện khi chu kỳ đầu hoàn tất.' : 'First report publishes when initial cycle completes.'}</div>
              ) : (
                teamReports.slice(0, 4).map((rep) => (
                  <div key={rep.reportId} className="inset-panel" style={{ fontSize: 11 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                      <span>{rep.reportingPeriod}</span>
                      <span className="mono">{rep.tokenUsage} tok</span>
                    </div>
                    <ul style={{ margin: '4px 0', paddingLeft: 16 }}>
                      {(isVi ? rep.findingsVi : rep.findingsEn).map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                    <div style={{ color: 'var(--teal-dark)', fontWeight: 600 }}>
                      {(isVi ? rep.recommendationsVi : rep.recommendationsEn)[0]}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
