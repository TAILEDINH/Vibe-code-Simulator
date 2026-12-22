import { isVietnameseLocale } from '../../i18n/locales';
import type { GameState } from '../../types/game';
import { formatCurrency } from '../../i18n/format';
import { getActiveSubscriptions, getSelectableModelsForSubscription } from '../ai';
import { getDailyResetDayKey } from '../clock';
import type { OperationalAgentRole, OperationalTask } from '../operations/productOperations';
import type { ProductRecord } from '../products/productRegistry';
import type { StudioProject } from '../projects/projectOrchestrator';
import { computePreflightTokenRanges } from '../projects/tokenEconomy';
import { resolvePlayerFacingError } from '../errors';
import {
  COMPANY_AGENT_DIRECTORY,
  getBossIdentity,
  getChatAgentById,
  getChatAgentByRole,
} from './agentDirectory';
import type {
  AgentProposal,
  BossInstructionScope,
  ChatClarificationOption,
  CompanyChatAwaySummary,
  CompanyChatBusinessReport,
  CompanyChatGroup,
  CompanyChatIssueItem,
  CompanyChatMessage,
  CompanyChatProductOverview,
  CompanyChatState,
  ProposalResourceEstimate,
} from './chatTypes';

const MAX_MESSAGES_PER_GROUP = 200;
const MAX_PROCESSED_EVENT_KEYS = 450;

export function createInitialCompanyChatState(): CompanyChatState {
  return {
    schemaVersion: 1,
    groups: {},
    messagesByGroup: {},
    proposalsByProduct: {},
    instructions: [],
    dismissedProposalKeys: [],
    processedEventKeys: [],
    ambientChatterEnabled: true,
    lastAmbientSimDayByGroup: {},
  };
}

export function normalizeCompanyChatState(raw: unknown): CompanyChatState {
  if (!raw || typeof raw !== 'object') {
    return createInitialCompanyChatState();
  }
  const obj = raw as Partial<CompanyChatState>;
  const messagesByGroup: Record<string, CompanyChatMessage[]> = {};
  if (obj.messagesByGroup && typeof obj.messagesByGroup === 'object') {
    for (const [gid, list] of Object.entries(obj.messagesByGroup)) {
      if (Array.isArray(list)) {
        messagesByGroup[gid] = list.slice(-MAX_MESSAGES_PER_GROUP);
      }
    }
  }
  return {
    schemaVersion: 1,
    groups: obj.groups && typeof obj.groups === 'object' ? { ...obj.groups } : {},
    messagesByGroup,
    proposalsByProduct:
      obj.proposalsByProduct && typeof obj.proposalsByProduct === 'object'
        ? { ...obj.proposalsByProduct }
        : {},
    instructions: Array.isArray(obj.instructions) ? obj.instructions.slice(-80) : [],
    dismissedProposalKeys: Array.isArray(obj.dismissedProposalKeys)
      ? obj.dismissedProposalKeys.slice(-120)
      : [],
    processedEventKeys: Array.isArray(obj.processedEventKeys)
      ? obj.processedEventKeys.slice(-MAX_PROCESSED_EVENT_KEYS)
      : [],
    ambientChatterEnabled:
      typeof obj.ambientChatterEnabled === 'boolean' ? obj.ambientChatterEnabled : true,
    lastAmbientSimDayByGroup:
      obj.lastAmbientSimDayByGroup && typeof obj.lastAmbientSimDayByGroup === 'object'
        ? { ...obj.lastAmbientSimDayByGroup }
        : {},
  };
}

export function getChatGroupIdForProduct(productId: string): string {
  return `chat_grp_${productId}`;
}

export function resolveStudioTargetEntities(
  state: GameState,
  productId: string
): {
  product: ProductRecord | null;
  project: StudioProject | null;
  allProductProjects: StudioProject[];
  opsTeam: NonNullable<GameState['productOperations']>['teams'][number] | null;
  opsTasks: OperationalTask[];
  displayTitle: string;
} {
  const product =
    (state.productRegistry ?? []).find((p) => p.productId === productId) ?? null;
  const allProductProjects = (state.studioProjects ?? []).filter(
    (p) =>
      p.id === productId ||
      p.targetProductId === productId ||
      p.upgradeMeta?.parentProductId === productId ||
      (product && p.id === product.sourceProjectId)
  );
  // Active project takes priority over previously finished ones
  const activeProj =
    allProductProjects.find(
      (p) => p.state !== 'completed' && p.state !== 'cancelled' && p.state !== 'failed'
    ) ??
    allProductProjects[allProductProjects.length - 1] ??
    null;

  const opsState = state.productOperations;
  const opsTeam = opsState?.teams.find((t) => t.productId === productId) ?? null;
  const opsTasks = opsState
    ? opsState.tasks.filter((t) => t.productId === productId)
    : [];

  const displayTitle =
    product?.title ??
    activeProj?.title ??
    (isVietnameseLocale(state.locale) ? 'Vibe Code Studio' : 'Vibe Code Studio');

  return {
    product,
    project: activeProj,
    allProductProjects,
    opsTeam,
    opsTasks,
    displayTitle,
  };
}

export function resolveMemberAgentIdsForProduct(
  state: GameState,
  productId: string
): string[] {
  const { product, project, opsTeam } = resolveStudioTargetEntities(state, productId);
  const memberSet = new Set<string>(['agent_planner', 'agent_designer', 'agent_coder', 'agent_qa']);
  if (project) {
    for (const r of project.teamRoles) {
      memberSet.add(getChatAgentByRole(r).agentId);
    }
  }
  if (product) {
    memberSet.add('agent_analyst');
  }
  if (opsTeam && opsTeam.status === 'active') {
    memberSet.add('agent_ops');
    memberSet.add('agent_marketing');
    memberSet.add('agent_analyst');
  }
  return Array.from(memberSet);
}

function appendChatMessageToState(
  chat: CompanyChatState,
  msg: CompanyChatMessage,
  markUnreadForBoss = true
): CompanyChatState {
  const existing = chat.messagesByGroup[msg.groupId] ?? [];
  const nextList = [...existing, msg].slice(-MAX_MESSAGES_PER_GROUP);
  const grp = chat.groups[msg.groupId];
  const nextGroups = grp
    ? {
        ...chat.groups,
        [msg.groupId]: {
          ...grp,
          lastActivityAt: msg.createdAt,
          unreadCount:
            markUnreadForBoss && msg.senderType !== 'boss'
              ? grp.unreadCount + 1
              : grp.unreadCount,
        },
      }
    : chat.groups;

  return {
    ...chat,
    groups: nextGroups,
    messagesByGroup: {
      ...chat.messagesByGroup,
      [msg.groupId]: nextList,
    },
  };
}

export function createAgentMessage(
  state: GameState,
  params: {
    groupId: string;
    agentId: string;
    messageType: CompanyChatMessage['messageType'];
    content: string;
    createdAt: number;
    suffix: string;
    relatedTaskId?: string | null;
    relatedProjectId?: string | null;
    relatedIssueId?: string | null;
    relatedProposalId?: string | null;
    status?: CompanyChatMessage['status'];
    clarificationOptions?: ChatClarificationOption[];
  }
): CompanyChatMessage {
  const agent = getChatAgentById(params.agentId);
  return {
    messageId: `msg_${params.groupId}_${params.createdAt}_${params.suffix}`,
    groupId: params.groupId,
    senderType: 'agent',
    senderId: agent.agentId,
    senderName: agent.name,
    senderRole: isVietnameseLocale(state.locale) ? agent.roleVi : agent.roleEn,
    senderDepartment: agent.departmentId,
    avatarIcon: agent.icon,
    messageType: params.messageType,
    content: params.content,
    createdAt: params.createdAt,
    relatedTaskId: params.relatedTaskId ?? null,
    relatedProjectId: params.relatedProjectId ?? null,
    relatedIssueId: params.relatedIssueId ?? null,
    relatedProposalId: params.relatedProposalId ?? null,
    status: params.status ?? 'info',
    clarificationOptions: params.clarificationOptions,
  };
}

export function ensureProductChatGroup(
  state: GameState,
  productId: string
): CompanyChatState {
  const chat = normalizeCompanyChatState(state.companyChat);
  const groupId = getChatGroupIdForProduct(productId);
  const { product, project, displayTitle } = resolveStudioTargetEntities(state, productId);
  const memberIds = resolveMemberAgentIdsForProduct(state, productId);
  const isVi = isVietnameseLocale(state.locale);
  const suffix = isVi ? 'Nhóm Chat Đội Ngũ' : 'Team Chat';
  const groupName = `${displayTitle} — ${suffix}`;
  const nowSim = state.gameClock.simEpochMs;

  const existingGroup = chat.groups[groupId];
  const updatedGroup: CompanyChatGroup = existingGroup
    ? {
        ...existingGroup,
        groupName,
        memberAgentIds: memberIds,
      }
    : {
        groupId,
        productId,
        studioId: productId,
        groupName,
        memberAgentIds: memberIds,
        createdAt: nowSim,
        lastActivityAt: nowSim,
        unreadCount: 0,
        lastReadAt: nowSim,
      };

  let nextChat: CompanyChatState = {
    ...chat,
    groups: {
      ...chat.groups,
      [groupId]: updatedGroup,
    },
  };

  const existingMsgs = nextChat.messagesByGroup[groupId] ?? [];
  if (existingMsgs.length === 0) {
    let welcomeText: string;
    if (project && project.state !== 'completed') {
      welcomeText = isVi
        ? `Chào Founder! Nhóm đang phụ trách "${displayTitle}" (giai đoạn hiện tại: ${project.state}, hoàn thành ${Math.round(project.progressPct ?? 0)}%). Mọi cập nhật tiến độ và lỗi thực tế sẽ được báo ngay tại đây.`
        : `Hi Founder — team channel for "${displayTitle}" is online (stage: ${project.state}, ${Math.round(project.progressPct ?? 0)}% complete). I'll keep progress updates, handoffs, and real blockers synced here.`;
    } else if (product) {
      welcomeText = isVi
        ? `Chào Founder! Kênh nhóm "${product.title}" (${product.version}) đã sẵn sàng. Chất lượng kỹ thuật hiện đạt ${Math.round(product.qualityScore)}/100 và hiện có ${product.knownIssues.length} vấn đề mở.`
        : `Hi Founder — team channel for "${product.title}" (${product.version}) is ready. Current technical quality is ${Math.round(product.qualityScore)}/100 with ${product.knownIssues.length} open issue(s).`;
    } else {
      welcomeText = isVi
        ? `Chào Founder! Đội Agent cho "${displayTitle}" đã sẵn sàng nhận chỉ thị hoặc đồng bộ khi có dự án mới.`
        : `Hi Founder — our Agent team for "${displayTitle}" is ready for your instructions or upcoming project milestones.`;
    }
    const welcomeMsg = createAgentMessage(state, {
      groupId,
      agentId: 'agent_planner',
      messageType: 'progress_update',
      content: welcomeText,
      createdAt: nowSim,
      suffix: 'welcome',
      relatedProjectId: project?.id ?? null,
    });
    nextChat = appendChatMessageToState(nextChat, welcomeMsg, false);
  }

  return nextChat;
}

export function deriveProductBusinessReport(
  state: GameState,
  productId: string
): CompanyChatBusinessReport {
  const { product } = resolveStudioTargetEntities(state, productId);
  const bm = product?.businessMetrics;
  if (!product || !bm) {
    return {
      hasLiveData: false,
      dailyRevenue: 0,
      dailyExpenses: 0,
      dailyNetProfit: 0,
      dailyVisitors: 0,
      activeUsers: 0,
      payingCustomers: 0,
      conversionRatePct: 0,
      publicUserRating: product?.publicUserRating ?? null,
      totalReviews: product?.totalReviewCount ?? 0,
      dailyMarketingSpend: 0,
      lifetimeRevenue: 0,
      lifetimeProfit: 0,
      revenueDeltaPct: null,
      visitorsDeltaPct: null,
      daysLive: 0,
    };
  }

  const dailyExpenses =
    Math.round(
      (bm.dailyHostingCost +
        bm.dailyInfraCost +
        bm.dailyMaintenanceCost +
        bm.dailyMarketingSpent) *
        100
    ) / 100;
  const hist = bm.dailyHistory ?? [];
  let revenueDeltaPct: number | null = null;
  let visitorsDeltaPct: number | null = null;
  if (hist.length >= 2) {
    const prev = hist[hist.length - 2]!;
    const curr = hist[hist.length - 1]!;
    if (prev.revenue > 0.01) {
      revenueDeltaPct = Math.round(((curr.revenue - prev.revenue) / prev.revenue) * 100);
    }
    if (prev.visitors > 0) {
      visitorsDeltaPct = Math.round(((curr.visitors - prev.visitors) / prev.visitors) * 100);
    }
  }

  return {
    hasLiveData: true,
    dailyRevenue: Math.round(bm.dailyRevenue * 100) / 100,
    dailyExpenses,
    dailyNetProfit: Math.round(bm.dailyNetProfit * 100) / 100,
    dailyVisitors: Math.round(bm.dailyVisitors),
    activeUsers: Math.round(bm.activeUsers),
    payingCustomers: Math.round(bm.payingCustomers),
    conversionRatePct: Math.round(bm.conversionRate * 1000) / 10,
    publicUserRating: product.publicUserRating,
    totalReviews: product.totalReviewCount,
    dailyMarketingSpend: Math.round(bm.dailyMarketingSpent * 100) / 100,
    lifetimeRevenue: Math.round(bm.lifetimeRevenue * 100) / 100,
    lifetimeProfit: Math.round(bm.netLifetimeProfit * 100) / 100,
    revenueDeltaPct,
    visitorsDeltaPct,
    daysLive: bm.daysLive,
  };
}

export function deriveProductOverview(
  state: GameState,
  productId: string
): CompanyChatProductOverview {
  const { product, project } = resolveStudioTargetEntities(state, productId);
  const activeUpgrade =
    project && project.state !== 'completed' && project.state !== 'cancelled'
      ? project
      : null;

  if (!product) {
    return {
      productId,
      title: project?.title ?? (isVietnameseLocale(state.locale) ? 'Dự án mới' : 'Studio Project'),
      version: project ? 'v0.9-dev' : 'v0.1-concept',
      releaseStatus: project ? project.state : 'draft',
      featureSummary: project?.coreFeatures ?? [],
      technicalQualityScore: Math.round(project?.qualityScore ?? 0),
      publicUserRating: null,
      totalReviewCount: 0,
      activeUpgradeTitle: activeUpgrade?.title ?? null,
      activeUpgradeProgressPct: activeUpgrade
        ? Math.round(activeUpgrade.progressPct ?? 0)
        : null,
      technologyStack: project ? [project.category, project.scope] : [],
      lastUpdatedSimMs: state.gameClock.simEpochMs,
      isPreLaunchProject: true,
    };
  }

  return {
    productId: product.productId,
    title: product.title,
    version: product.version,
    releaseStatus: product.currentStatus,
    featureSummary: product.featureSummary,
    technicalQualityScore: Math.round(
      product.technicalQualityScore ?? product.qualityScore
    ),
    publicUserRating: product.publicUserRating,
    totalReviewCount: product.totalReviewCount,
    activeUpgradeTitle: activeUpgrade ? activeUpgrade.title : null,
    activeUpgradeProgressPct: activeUpgrade
      ? Math.round(activeUpgrade.progressPct ?? 0)
      : null,
    technologyStack: product.technologyStack ?? [],
    lastUpdatedSimMs: product.updatedAt ?? product.deliveryDate,
    isPreLaunchProject: false,
  };
}

export function deriveCurrentProductIssues(
  state: GameState,
  productId: string
): CompanyChatIssueItem[] {
  const isVi = isVietnameseLocale(state.locale);
  const { product, project, opsTasks } = resolveStudioTargetEntities(state, productId);
  const issues: CompanyChatIssueItem[] = [];

  // 1. Real unfixed project defects
  if (project && project.state !== 'completed' && project.state !== 'cancelled') {
    for (const def of project.defects ?? []) {
      if (def.resolved) continue;
      const isDesign =
        def.category === 'visual' ||
        def.category === 'responsive' ||
        def.category === 'accessibility';
      const owner = isDesign ? getChatAgentById('agent_designer') : getChatAgentById('agent_coder');
      issues.push({
        issueId: `issue_def_${def.id}`,
        title: def.title,
        detail: isVi
          ? `Lỗi ${def.severity.toUpperCase()} phát hiện bởi QA (${def.category}).`
          : `${def.severity.toUpperCase()} defect detected by QA (${def.category}).`,
        severity: def.severity === 'critical' ? 'critical' : def.severity === 'major' ? 'high' : 'medium',
        productArea: def.category,
        status: 'open',
        assignedAgentId: owner.agentId,
        assignedAgentName: owner.name,
        assignedDepartment: owner.departmentId,
        draftInstruction: isVi
          ? `Khắc phục dứt điểm lỗi "${def.title}" và chạy lại kiểm thử QA cho ${project.title}.`
          : `Fix defect "${def.title}" and verify with QA regression checks on ${project.title}.`,
        relatedProjectId: project.id,
      });
    }

    if (project.activeGate) {
      issues.push({
        issueId: `issue_gate_${project.id}_${project.activeGate.gateType}`,
        title: project.activeGate.title,
        detail: project.activeGate.summary,
        severity: 'high',
        productArea: 'review_gate',
        status: 'waiting_approval',
        assignedAgentId: 'agent_planner',
        assignedAgentName: 'Mia',
        assignedDepartment: 'planning',
        draftInstruction: isVi
          ? `Xem xét và phê duyệt cổng "${project.activeGate.title}" trong phòng Phát triển để nhóm tiếp tục.`
          : `Review and approve gate "${project.activeGate.title}" so the team can proceed.`,
        relatedProjectId: project.id,
      });
    }

    if (project.state === 'waiting_for_resources' && project.pauseInfo) {
      issues.push({
        issueId: `issue_quota_${project.id}`,
        title: isVi ? 'Tạm dừng vì thiếu Quota/Ngân sách AI' : 'Paused on AI Quota/Budget Limit',
        detail: project.pauseInfo.message,
        severity: 'critical',
        productArea: 'ai_infrastructure',
        status: 'blocked',
        assignedAgentId: 'agent_ops',
        assignedAgentName: 'Kai',
        assignedDepartment: 'operations',
        draftInstruction: isVi
          ? `Kiểm tra phân bổ gói AI hoặc chuyển tài khoản khả dụng để nối lại dự án ${project.title}.`
          : `Inspect AI account allocation or switch to an available account to resume ${project.title}.`,
        relatedProjectId: project.id,
      });
    }
  }

  // 2. Real product knownIssues (live shipped defects not yet resolved)
  if (product) {
    for (const ki of product.knownIssues ?? []) {
      if (ki.resolved) continue;
      const issueId = `issue_prod_${product.productId}_${ki.id}`;
      if (issues.some((x) => x.title === ki.title)) continue;
      const isUx =
        ki.category === 'visual' ||
        ki.category === 'responsive' ||
        ki.category === 'accessibility';
      const agent = isUx ? getChatAgentById('agent_designer') : getChatAgentById('agent_coder');
      issues.push({
        issueId,
        title: ki.title,
        detail: isVi
          ? `Lỗi tồn đọng trên bản phát hành ${product.version} (${ki.category}).`
          : `Known issue on live ${product.version} (${ki.category}).`,
        severity: ki.severity === 'critical' ? 'critical' : ki.severity === 'major' ? 'high' : 'medium',
        productArea: ki.category,
        status: 'open',
        assignedAgentId: agent.agentId,
        assignedAgentName: agent.name,
        assignedDepartment: agent.departmentId,
        draftInstruction: isVi
          ? `Ưu tiên sửa lỗi "${ki.title}" trên ${product.title} ${product.version} và phát hành bản vá.`
          : `Prioritize fixing "${ki.title}" in ${product.title} and ship a verified patch update.`,
      });
    }

    // 3. Real live operational & business alerts
    const bm = product.businessMetrics;
    if (bm && bm.dailyVisitors >= 25 && bm.conversionRate < 0.025) {
      issues.push({
        issueId: `issue_conv_${product.productId}`,
        title: isVi
          ? `Tỷ lệ chuyển đổi thấp (${(bm.conversionRate * 100).toFixed(1)}%)`
          : `Low Visitor Conversion (${(bm.conversionRate * 100).toFixed(1)}%)`,
        detail: isVi
          ? `${Math.round(bm.dailyVisitors)} lượt truy cập/ngày nhưng tỷ lệ chuyển đổi mới đạt ${(bm.conversionRate * 100).toFixed(1)}%.`
          : `${Math.round(bm.dailyVisitors)} daily visitors are arriving, but only ${(bm.conversionRate * 100).toFixed(1)}% convert.`,
        severity: 'high',
        productArea: 'onboarding_funnel',
        status: 'open',
        assignedAgentId: 'agent_analyst',
        assignedAgentName: 'Evan',
        assignedDepartment: 'operations',
        draftInstruction: isVi
          ? `Rà soát trang đích và quy trình onboarding của ${product.title} để tăng tỷ lệ chuyển đổi từ ${(bm.conversionRate * 100).toFixed(1)}%.`
          : `Review the landing page and simplify onboarding on ${product.title} to lift conversion above ${(bm.conversionRate * 100).toFixed(1)}%.`,
      });
    }

    if (product.publicUserRating !== null && product.publicUserRating < 3.6) {
      issues.push({
        issueId: `issue_rating_${product.productId}`,
        title: isVi
          ? `Điểm đánh giá người dùng giảm (${product.publicUserRating.toFixed(1)}★)`
          : `Declining Public User Rating (${product.publicUserRating.toFixed(1)}★)`,
        detail: isVi
          ? `Đánh giá công khai hiện ở mức ${product.publicUserRating.toFixed(1)}/5 qua ${product.totalReviewCount} nhận xét.`
          : `Public customer satisfaction stands at ${product.publicUserRating.toFixed(1)}/5 across ${product.totalReviewCount} reviews.`,
        severity: 'high',
        productArea: 'user_experience',
        status: 'open',
        assignedAgentId: 'agent_designer',
        assignedAgentName: 'Alex',
        assignedDepartment: 'design',
        draftInstruction: isVi
          ? `Phân tích phản hồi người dùng gần đây và nâng cấp UX/chất lượng cho ${product.title}.`
          : `Address recent user review pain points and polish UX quality on ${product.title}.`,
      });
    }

    if (bm && bm.daysLive >= 2 && bm.dailyNetProfit < 0) {
      const dailyCost =
        bm.dailyHostingCost +
        bm.dailyInfraCost +
        bm.dailyMaintenanceCost +
        bm.dailyMarketingSpent;
      issues.push({
        issueId: `issue_profit_${product.productId}`,
        title: isVi
          ? `Lỗ ròng hằng ngày (-${formatCurrency(Math.abs(bm.dailyNetProfit), state.locale)}/ngày)`
          : `Negative Daily Net (-${formatCurrency(Math.abs(bm.dailyNetProfit), state.locale)}/day)`,
        detail: isVi
          ? `Chi phí vận hành (${formatCurrency(dailyCost, state.locale)}) vượt doanh thu (${formatCurrency(bm.dailyRevenue, state.locale)}).`
          : `Daily operating cost (${formatCurrency(dailyCost, state.locale)}) exceeds revenue (${formatCurrency(bm.dailyRevenue, state.locale)}).`,
        severity: 'medium',
        productArea: 'unit_economics',
        status: 'open',
        assignedAgentId: 'agent_analyst',
        assignedAgentName: 'Evan',
        assignedDepartment: 'operations',
        draftInstruction: isVi
          ? `Đánh giá chi phí vận hành và tối ưu chiến dịch marketing để đưa ${product.title} có lãi.`
          : `Audit daily operating costs and marketing efficiency to bring ${product.title} to positive net profit.`,
      });
    }
  }

  // 4. Real Operational Tasks waiting for Founder approval or blocked
  for (const task of opsTasks) {
    if (task.status === 'waiting_approval' || task.status === 'blocked_budget' || task.status === 'blocked_quota') {
      const agent = getChatAgentByRole(task.role);
      const resolvedBlocker =
        task.blockerIssue || task.blockerReason
          ? resolvePlayerFacingError(
              task.blockerIssue ?? task.blockerReason!,
              state.locale
            ).fullMessage
          : isVi
          ? task.descriptionVi
          : task.descriptionEn;
      issues.push({
        issueId: `issue_opstask_${task.taskId}`,
        title: isVi ? task.titleVi : task.titleEn,
        detail: resolvedBlocker,
        severity: task.status === 'blocked_quota' ? 'high' : 'medium',
        productArea: task.costCategory,
        status: task.status === 'waiting_approval' ? 'waiting_approval' : 'blocked',
        assignedAgentId: agent.agentId,
        assignedAgentName: agent.name,
        assignedDepartment: agent.departmentId,
        draftInstruction: isVi
          ? `Xem xét và xử lý tác vụ vận hành "${task.titleVi}" cho ${product?.title ?? productId}.`
          : `Review and resolve operational task "${task.titleEn}" for ${product?.title ?? productId}.`,
        relatedTaskId: task.taskId,
      });
    }
  }

  return issues;
}

export function estimateBossTaskResources(
  state: GameState,
  productId: string,
  scope: BossInstructionScope
): ProposalResourceEstimate {
  const { product, project } = resolveStudioTargetEntities(state, productId);
  const subs = getActiveSubscriptions(state.aiCore);
  const preferredSub =
    subs.find((s) => s.id === project?.subscriptionInstanceId) ?? subs[0] ?? null;

  if (!preferredSub) {
    return {
      estimatedTokens: 0,
      estimatedCostUsd: 0,
      estimatedDurationMin: 0,
      modelId: 'none',
      accountId: null,
      accountLabel: isVietnameseLocale(state.locale) ? 'Chưa có gói AI hoạt động' : 'No active AI plan',
      quotaHealthy: false,
      blockingReason:
        isVietnameseLocale(state.locale)
          ? 'Cần ít nhất 1 gói AI đang hoạt động để giao việc.'
          : 'At least one active AI subscription is required.',
      requiresApproval: false,
    };
  }

  const models = getSelectableModelsForSubscription(state.aiCore, preferredSub.id);
  const modelId =
    (models.some((m) => m.id === project?.mainModelId) ? project?.mainModelId : models[0]?.id) ??
    preferredSub.selectedModelId ??
    'openai/gpt-4.1-mini';
  const account = state.aiCore.accounts[preferredSub.accountId];
  const accountLabel = account?.displayName ?? preferredSub.providerId;

  const isCodeProjectWork =
    scope === 'bug_fixes' || scope === 'ui_ux' || scope === 'feature_upgrade';
  const range = computePreflightTokenRanges({
    scope: scope === 'feature_upgrade' ? 'standard' : 'mvp',
    category: product?.category ?? project?.category ?? 'website',
    teamRolesCount: isCodeProjectWork ? 4 : 2,
    skills: state.skills,
  });

  const estTokens = isCodeProjectWork
    ? range.expectedTokens
    : Math.max(45_000, Math.round(range.optimisticTokens * 0.28));
  const estDurationMin = isCodeProjectWork ? 180 : 45;
  const isPayg = account?.budget?.billingModel === 'pay_as_you_go_api';
  const estCostUsd = isPayg
    ? Math.round((estTokens / 1_000_000) * 1.8 * 100) / 100
    : scope === 'marketing'
    ? 25
    : 0;

  const sessionPool = state.aiCore.sessionPools?.[preferredSub.sessionPoolId];
  const remaining = sessionPool ? Math.max(0, sessionPool.remainingTokens) : 1_000_000;
  const quotaHealthy = remaining > Math.min(25_000, estTokens * 0.1);
  const requiresApproval =
    scope === 'feature_upgrade' || scope === 'marketing' || estCostUsd >= 15;

  return {
    estimatedTokens: estTokens,
    estimatedCostUsd: estCostUsd,
    estimatedDurationMin: estDurationMin,
    modelId,
    accountId: preferredSub.accountId,
    accountLabel,
    quotaHealthy,
    blockingReason: quotaHealthy
      ? null
      : isVietnameseLocale(state.locale)
      ? 'Quota phiên của gói AI hiện tại gần cạn.'
      : 'Active AI plan quota is nearly depleted.',
    requiresApproval,
  };
}

export function generateProductAgentProposals(
  state: GameState,
  productId: string
): AgentProposal[] {
  const isVi = isVietnameseLocale(state.locale);
  const { product, project, opsTeam, displayTitle } = resolveStudioTargetEntities(state, productId);
  const chat = normalizeCompanyChatState(state.companyChat);
  const dismissed = new Set(chat.dismissedProposalKeys);
  const issues = deriveCurrentProductIssues(state, productId);
  const proposals: AgentProposal[] = [];
  const nowSim = state.gameClock.simEpochMs;

  const pushIfOpen = (p: AgentProposal) => {
    if (!dismissed.has(p.dedupKey)) {
      proposals.push(p);
    }
  };

  // 1. Defect / Bug-fix proposal when real issues or defects exist
  const bugIssue = issues.find((i) => i.productArea !== 'ai_infrastructure' && i.status === 'open');
  if (bugIssue) {
    const isUx = bugIssue.productArea === 'ui_ux' || bugIssue.productArea === 'user_experience';
    const srcAgent = getChatAgentById(isUx ? 'agent_designer' : 'agent_qa');
    pushIfOpen({
      proposalId: `prop_${productId}_${isUx ? 'ux' : 'bugs'}`,
      dedupKey: `${productId}:${isUx ? 'ux' : 'bugs'}:${bugIssue.issueId}`,
      productId,
      studioId: productId,
      sourceAgentId: srcAgent.agentId,
      sourceAgentName: srcAgent.name,
      sourceRoleLabel: isVi ? srcAgent.roleVi : srcAgent.roleEn,
      proposalType: isUx ? 'improve_ux' : 'fix_bugs',
      title: isVi
        ? isUx
          ? 'Cải thiện Giao diện & Trải nghiệm Di động'
          : 'Khắc phục Lỗi Tồn Đọng & Kiểm thử Hồi quy'
        : isUx
        ? 'Improve UI & Mobile Navigation'
        : 'Resolve Open QA Issues & Stabilize Build',
      reason: bugIssue.detail,
      recommendedAction: isVi
        ? 'Giao nhóm Thiết kế + Kỹ thuật xử lý gọn phạm vi và chạy lại toàn bộ QA test.'
        : 'Scope a targeted update with Design & Engineering and run full QA verification.',
      draftBossMessage: isVi
        ? `Cả nhóm hãy ưu tiên xử lý "${bugIssue.title}" trên ${displayTitle}. Giữ phạm vi tập trung vào sửa triệt để và chạy kiểm thử QA đầy đủ trước khi bàn giao.`
        : `Team, please prioritize "${bugIssue.title}" on ${displayTitle}. Keep the scope focused on diagnosing the root cause, applying the fix, and passing all QA checks.`,
      affectedArea: bugIssue.productArea,
      expectedResult: isVi
        ? 'Giảm lỗi phát sinh, nâng điểm chất lượng kỹ thuật & đánh giá người dùng.'
        : 'Clears open defect count and strengthens product quality & user reviews.',
      requiredAgents: isUx
        ? ['Alex', 'Codey', 'Nova']
        : ['Codey', 'Nova'],
      estimatedResources: estimateBossTaskResources(
        state,
        productId,
        isUx ? 'ui_ux' : 'bug_fixes'
      ),
      priority: bugIssue.severity === 'critical' || bugIssue.severity === 'high' ? 'high' : 'medium',
      status: 'open',
      createdAt: nowSim,
      relatedIssueId: bugIssue.issueId,
    });
  }

  // 2. Business & Conversion / Experience Dimension Proposals for delivered products
  if (product) {
    const bm = product.businessMetrics;
    const exp = product.experienceDimensions;
    const onboardingScore = Math.round(((exp?.easeOfUse ?? 70) + (exp?.navigation ?? 70)) * 0.5);
    if (bm && (bm.conversionRate < 0.032 || onboardingScore < 68)) {
      const analyst = getChatAgentById('agent_analyst');
      pushIfOpen({
        proposalId: `prop_${productId}_conversion`,
        dedupKey: `${productId}:conversion`,
        productId,
        studioId: productId,
        sourceAgentId: analyst.agentId,
        sourceAgentName: analyst.name,
        sourceRoleLabel: isVi ? analyst.roleVi : analyst.roleEn,
        proposalType: 'improve_conversion',
        title: isVi ? 'Tối ưu Tỷ lệ Chuyển đổi Trang đích' : 'Improve Landing Page & Onboarding Conversion',
        reason: isVi
          ? `Độ rõ ràng Onboarding đang ở mức ${onboardingScore}/100 và tỷ lệ chuyển đổi đạt ${(bm.conversionRate * 100).toFixed(1)}%.`
          : `Onboarding & navigation clarity sits at ${onboardingScore}/100 with visitor conversion at ${(bm.conversionRate * 100).toFixed(1)}%.`,
        recommendedAction: isVi
          ? 'Tinh giản CTA chính, rút gọn bước đăng ký và kiểm chứng qua A/B funnel.'
          : 'Streamline the primary call-to-action, simplify signup steps, and validate funnel lift.',
        draftBossMessage: isVi
          ? `Evan và Alex hãy rà soát trang đích và luồng onboarding của ${product.title} để nâng tỷ lệ chuyển đổi khách truy cập thành khách hàng.`
          : `Team, please review the landing page CTA and simplify onboarding for ${product.title} to improve signup conversion.`,
        affectedArea: 'onboarding_conversion',
        expectedResult: isVi
          ? 'Tăng chuyển đổi khách trả phí và cải thiện điểm đánh giá UX.'
          : 'Higher signup conversion rate and stronger first-impression ratings.',
        requiredAgents: ['Evan', 'Alex', 'Codey'],
        estimatedResources: estimateBossTaskResources(state, productId, 'conversion'),
        priority: bm.conversionRate < 0.025 ? 'high' : 'medium',
        status: 'open',
        createdAt: nowSim,
      });
    }

    if (bm && bm.dailyVisitors < 120) {
      const mkt = getChatAgentById('agent_marketing');
      pushIfOpen({
        proposalId: `prop_${productId}_traffic`,
        dedupKey: `${productId}:traffic`,
        productId,
        studioId: productId,
        sourceAgentId: mkt.agentId,
        sourceAgentName: mkt.name,
        sourceRoleLabel: isVi ? mkt.roleVi : mkt.roleEn,
        proposalType: 'grow_traffic',
        title: isVi ? 'Đẩy Lưu lượng SEO & Chiến dịch Tăng trưởng' : 'Grow Organic SEO & Qualified Traffic',
        reason: isVi
          ? `Sản phẩm mới đón khoảng ${Math.round(bm.dailyVisitors)} lượt/ngày (Điểm nhận diện ${Math.round(bm.awarenessScore)}/100).`
          : `Product is averaging ${Math.round(bm.dailyVisitors)} daily visitors (awareness ${Math.round(bm.awarenessScore)}/100).`,
        recommendedAction: isVi
          ? 'Khởi chạy nghiên cứu từ khóa SEO và nội dung thu hút người dùng mục tiêu.'
          : 'Run SEO keyword research and publish targeted growth content.',
        draftBossMessage: isVi
          ? `Riley hãy triển khai chiến dịch SEO và phân phối nội dung tăng lượng truy cập chất lượng cho ${product.title} trong ngân sách cho phép.`
          : `Riley, please run an SEO keyword and growth campaign within approved budget to scale qualified traffic for ${product.title}.`,
        affectedArea: 'marketing_growth',
        expectedResult: isVi
          ? 'Tăng lượng truy cập tự nhiên và người dùng hoạt động hằng ngày.'
          : 'Higher organic discovery and daily active user growth.',
        requiredAgents: ['Riley', 'Alex', 'Kai'],
        estimatedResources: estimateBossTaskResources(state, productId, 'marketing'),
        priority: 'medium',
        status: 'open',
        createdAt: nowSim,
      });
    }

    // Operations team proposal if launched product has no active ops team yet
    if (!opsTeam) {
      const kai = getChatAgentById('agent_ops');
      pushIfOpen({
        proposalId: `prop_${productId}_launch_ops`,
        dedupKey: `${productId}:launch_ops`,
        productId,
        studioId: productId,
        sourceAgentId: kai.agentId,
        sourceAgentName: kai.name,
        sourceRoleLabel: isVi ? kai.roleVi : kai.roleEn,
        proposalType: 'launch_ops',
        title: isVi ? 'Kích hoạt Đội Vận hành Tự động Sau Ra Mắt' : 'Activate Post-Launch Product Operations Team',
        reason: isVi
          ? `${product.title} đã phát hành (${product.version}) nhưng chưa có chu kỳ phân tích & giám sát tự động.`
          : `${product.title} (${product.version}) is live without an active recurring Operations cycle.`,
        recommendedAction: isVi
          ? 'Bật Đội Vận hành ở chế độ Approval-Based để theo dõi chỉ số, SEO và phản hồi.'
          : 'Enable an approval-based Operations Team to monitor metrics, SEO, and customer feedback.',
        draftBossMessage: isVi
          ? `Kai hãy khởi động chu kỳ Vận hành AI (chế độ cần Founder duyệt) để theo dõi doanh thu, độ ổn định và phản hồi người dùng cho ${product.title}.`
          : `Kai, please initialize an approval-based Operations cycle to monitor revenue, stability, and customer feedback for ${product.title}.`,
        affectedArea: 'product_operations',
        expectedResult: isVi
          ? 'Báo cáo kinh doanh định kỳ và phát hiện sớm biến động chất lượng.'
          : 'Consistent daily operational telemetry and early anomaly alerts.',
        requiredAgents: ['Kai', 'Evan', 'Riley'],
        estimatedResources: estimateBossTaskResources(state, productId, 'ops_cycle'),
        priority: 'medium',
        status: 'open',
        createdAt: nowSim,
      });
    }
  }

  // 3. AI Cost Optimization proposal when wasted inefficiency tokens > 0 or multi-account usage high
  const wasted =
    project?.wastedInefficiencyTokens ??
    product?.usageBreakdown?.wastedInefficiencyTokens ??
    0;
  if (wasted > 25_000 || (product && product.totalEstimatedCost >= 5)) {
    const evan = getChatAgentById('agent_analyst');
    pushIfOpen({
      proposalId: `prop_${productId}_cost`,
      dedupKey: `${productId}:cost_opt`,
      productId,
      studioId: productId,
      sourceAgentId: evan.agentId,
      sourceAgentName: evan.name,
      sourceRoleLabel: isVi ? evan.roleVi : evan.roleEn,
      proposalType: 'optimize_cost',
      title: isVi ? 'Tối ưu Tiêu thụ Token & Chi phí AI' : 'Reduce Unnecessary AI Token Spending',
      reason: isVi
        ? `Ghi nhận ${wasted.toLocaleString()} token lãng phí/ngữ cảnh thừa hoặc tổng chi phí AI đạt $${(product?.totalEstimatedCost ?? 0).toFixed(2)}.`
        : `Observed ${wasted.toLocaleString()} inefficient/context-bloat tokens ($${(product?.totalEstimatedCost ?? 0).toFixed(2)} reference spend).`,
      recommendedAction: isVi
        ? 'Rà soát trùng lặp ngữ cảnh, tinh gọn prompt và điều phối sang model nhẹ hơn cho tác vụ phụ.'
        : 'Trim duplicated prompt context and route lightweight subtasks cleanly.',
      draftBossMessage: isVi
        ? `Evan và Codey hãy kiểm tra lại lượng token tiêu hao của ${displayTitle}, loại bỏ tác vụ lặp thừa để tiết kiệm quota AI.`
        : `Evan and Codey, audit AI token spending on ${displayTitle} and optimize prompt context to eliminate unnecessary quota usage.`,
      affectedArea: 'ai_cost_efficiency',
      expectedResult: isVi
        ? 'Giảm tiêu hao token trên mỗi lần cập nhật mà không ảnh hưởng chất lượng.'
        : 'Lower token burn per iteration while preserving output quality.',
      requiredAgents: ['Evan', 'Codey'],
      estimatedResources: estimateBossTaskResources(state, productId, 'cost_optimization'),
      priority: 'low',
      status: 'open',
      createdAt: nowSim,
    });
  }

  // Merge preserved status if an open proposal matches
  const existingProps = chat.proposalsByProduct[productId] ?? [];
  const merged = proposals.map((p) => {
    const prev = existingProps.find((x) => x.dedupKey === p.dedupKey);
    if (prev && prev.status === 'sent') {
      return { ...p, status: prev.status };
    }
    return p;
  });

  return merged;
}

export function syncCompanyChatWithSimulation(state: GameState): GameState {
  let chat = normalizeCompanyChatState(state.companyChat);
  const processed = new Set(chat.processedEventKeys);
  const isVi = isVietnameseLocale(state.locale);
  const simMs = state.gameClock.simEpochMs;
  let mutated = false;

  const ensureGroupFor = (productId: string): string => {
    const groupId = getChatGroupIdForProduct(productId);
    if (!chat.groups[groupId]) {
      const nextState: GameState = { ...state, companyChat: chat };
      chat = ensureProductChatGroup(nextState, productId);
      mutated = true;
    }
    return groupId;
  };

  // 1. Sync StudioProjects timeline stages, defects, active gates, quota blocks & completions
  for (const proj of state.studioProjects ?? []) {
    const targetProductId = proj.upgradeMeta?.parentProductId ?? proj.targetProductId ?? proj.id;
    const groupId = ensureGroupFor(targetProductId);

    // 1a. Completed timeline milestones (grouped cleanly per completed timeline stage, never tiny ticks)
    for (let idx = 0; idx < (proj.timeline ?? []).length; idx++) {
      const entry = proj.timeline[idx]!;
      const evKey = `tl:${proj.id}:${entry.id}`;
      if (processed.has(evKey)) continue;
      processed.add(evKey);
      mutated = true;

      const agent = getChatAgentByRole(entry.agentRole);
      const nextRoleHint =
        entry.stage === 'planning'
          ? isVi ? 'chuyển sang đội Nghiên cứu/Thiết kế.' : 'handing off to Research & Design.'
          : entry.stage === 'design'
          ? isVi ? 'chuyển giao cho Codey triển khai kỹ thuật.' : 'handing off to Engineering for implementation.'
          : entry.stage === 'implementation'
          ? isVi ? 'bàn giao sang Nova chạy kiểm thử QA.' : 'sending over to Nova for QA verification.'
          : entry.stage === 'qa'
          ? isVi ? 'hoàn tất bước kiểm thử.' : 'finished test verification.'
          : isVi ? 'cập nhật tiến độ.' : 'completed step.';

      const msgType =
        entry.stage === 'design' || entry.stage === 'planning' || entry.stage === 'implementation'
          ? 'task_handoff'
          : 'progress_update';

      const text = isVi
        ? `[${proj.title}] ${entry.resultSummary} — ${nextRoleHint}`
        : `[${proj.title}] ${entry.resultSummary} — ${nextRoleHint}`;

      chat = appendChatMessageToState(
        chat,
        createAgentMessage(state, {
          groupId,
          agentId: agent.agentId,
          messageType: msgType,
          content: text,
          createdAt: entry.completedAtSimMs || simMs,
          suffix: `tl_${idx}`,
          relatedProjectId: proj.id,
          relatedTaskId: entry.id,
        })
      );
    }

    // 1b. Detected QA defects -> Nova reports problem
    for (const def of proj.defects ?? []) {
      if (def.resolved) continue;
      const evKey = `def:${proj.id}:${def.id}`;
      if (processed.has(evKey)) continue;
      processed.add(evKey);
      mutated = true;

      chat = appendChatMessageToState(
        chat,
        createAgentMessage(state, {
          groupId,
          agentId: 'agent_qa',
          messageType: 'problem_report',
          content: isVi
            ? `Phát hiện lỗi trên "${proj.title}": ${def.title} (${def.severity.toUpperCase()}). Đã chuyển lại cho Thiết kế & Kỹ thuật xử lý.`
            : `Found a ${def.severity} issue on "${proj.title}": ${def.title}. Sent back to Design and Engineering to resolve.`,
          createdAt: simMs,
          suffix: `def_${def.id}`,
          relatedProjectId: proj.id,
          relatedIssueId: `issue_def_${def.id}`,
          status: 'pending',
        })
      );
    }

    // 1c. Human Gate Approval Request
    if (proj.activeGate) {
      const evKey = `gate:${proj.id}:${proj.activeGate.gateType}`;
      if (!processed.has(evKey)) {
        processed.add(evKey);
        mutated = true;
        const gateAgentId =
          proj.activeGate.gateType === 'design_approval'
            ? 'agent_designer'
            : proj.activeGate.gateType === 'qa_review'
            ? 'agent_qa'
            : 'agent_planner';
        chat = appendChatMessageToState(
          chat,
          createAgentMessage(state, {
            groupId,
            agentId: gateAgentId,
            messageType: 'approval_request',
            content: isVi
              ? `Cần Founder duyệt "${proj.activeGate.title}" cho ${proj.title}: ${proj.activeGate.summary}`
              : `Ready for your review — "${proj.activeGate.title}" on ${proj.title}: ${proj.activeGate.summary}`,
            createdAt: simMs,
            suffix: `gate_${proj.activeGate.gateType}`,
            relatedProjectId: proj.id,
            status: 'pending',
          })
        );
      }
    }

    // 1d. Quota / Resource Pause Alert
    if (proj.state === 'waiting_for_resources' && proj.pauseInfo) {
      const evKey = `pause:${proj.id}:${proj.pauseInfo.pausedAtSimMs}`;
      if (!processed.has(evKey)) {
        processed.add(evKey);
        mutated = true;
        chat = appendChatMessageToState(
          chat,
          createAgentMessage(state, {
            groupId,
            agentId: 'agent_ops',
            messageType: 'problem_report',
            content: isVi
              ? `Dự án "${proj.title}" tạm dừng do thiếu tài nguyên AI: ${proj.pauseInfo.message}`
              : `"${proj.title}" paused waiting for AI resources: ${proj.pauseInfo.message}`,
            createdAt: simMs,
            suffix: 'pause',
            relatedProjectId: proj.id,
            status: 'blocked',
          })
        );
      }
    }

    // 1e. Completion Report
    if (proj.state === 'completed') {
      const evKey = `done:${proj.id}`;
      if (!processed.has(evKey)) {
        processed.add(evKey);
        mutated = true;
        chat = appendChatMessageToState(
          chat,
          createAgentMessage(state, {
            groupId,
            agentId: 'agent_coder',
            messageType: 'completion_report',
            content: isVi
              ? `Hoàn tất & bàn giao "${proj.title}"! Chất lượng kỹ thuật đạt ${Math.round(proj.qualityScore)}/100 và toàn bộ kiểm thử bắt buộc đã vượt qua.`
              : `Completed & packaged "${proj.title}"! Technical quality reached ${Math.round(proj.qualityScore)}/100 and all required checks passed.`,
            createdAt: proj.completedAtSimMs ?? simMs,
            suffix: 'done',
            relatedProjectId: proj.id,
            status: 'resolved',
          })
        );
        // Mark any BossInstruction tracking this project as completed
        chat = {
          ...chat,
          instructions: chat.instructions.map((inst) =>
            inst.relatedProjectId === proj.id || inst.productId === targetProductId
              ? { ...inst, executionStatus: 'completed', completedAt: proj.completedAtSimMs ?? simMs }
              : inst
          ),
        };
      }
    }
  }

  // 2. Sync ProductOperations Tasks (completions & approval requests)
  for (const task of state.productOperations?.tasks ?? []) {
    const groupId = ensureGroupFor(task.productId);
    if (task.status === 'completed') {
      const evKey = `opdone:${task.taskId}`;
      if (processed.has(evKey)) continue;
      processed.add(evKey);
      mutated = true;
      const agent = getChatAgentByRole(task.role);
      const summary = isVi
        ? task.outputSummaryVi ?? task.titleVi
        : task.outputSummaryEn ?? task.titleEn;
      chat = appendChatMessageToState(
        chat,
        createAgentMessage(state, {
          groupId,
          agentId: agent.agentId,
          messageType: 'completion_report',
          content: summary,
          createdAt: task.completedAt ?? simMs,
          suffix: `op_${task.taskId}`,
          relatedTaskId: task.taskId,
          status: 'resolved',
        })
      );
      chat = {
        ...chat,
        instructions: chat.instructions.map((inst) =>
          inst.generatedTaskIds.includes(task.taskId)
            ? { ...inst, executionStatus: 'completed', completedAt: task.completedAt ?? simMs }
            : inst
        ),
      };
    } else if (task.status === 'waiting_approval') {
      const evKey = `opwait:${task.taskId}`;
      if (processed.has(evKey)) continue;
      processed.add(evKey);
      mutated = true;
      const agent = getChatAgentByRole(task.role);
      chat = appendChatMessageToState(
        chat,
        createAgentMessage(state, {
          groupId,
          agentId: agent.agentId,
          messageType: 'approval_request',
          content: isVi
            ? `Đề xuất cần Founder phê duyệt: ${task.titleVi} ($${task.moneyCostUsd.toFixed(2)}).`
            : `Action awaiting Founder approval: ${task.titleEn} ($${task.moneyCostUsd.toFixed(2)}).`,
          createdAt: simMs,
          suffix: `opw_${task.taskId}`,
          relatedTaskId: task.taskId,
          status: 'pending',
        })
      );
    }
  }

  // 3. Optional rate-limited grounded team check-in (max 1/sim-day when active work exists)
  if (chat.ambientChatterEnabled) {
    const simDay = String(getDailyResetDayKey(simMs));
    for (const grp of Object.values(chat.groups)) {
      const prevDay = chat.lastAmbientSimDayByGroup[grp.groupId];
      if (prevDay === simDay) continue;
      const { project, product } = resolveStudioTargetEntities(state, grp.productId);
      if (project && project.state !== 'completed' && project.state !== 'cancelled') {
        const key = `amb:${grp.groupId}:${simDay}`;
        if (!processed.has(key)) {
          processed.add(key);
          mutated = true;
          chat = appendChatMessageToState(
            chat,
            createAgentMessage(state, {
              groupId: grp.groupId,
              agentId: 'agent_designer',
              messageType: 'progress_update',
              content: isVi
                ? `Cập nhật nhanh cho nhóm: mình đang kiểm tra bố cục & luồng thao tác của "${project.title}" để khớp với phần Codey đang dựng.`
                : `Quick team sync: verifying layout spacing and interaction states on "${project.title}" so engineering stays aligned.`,
              createdAt: simMs,
              suffix: `amb_${simDay}`,
              relatedProjectId: project.id,
            }),
            false
          );
          chat = {
            ...chat,
            lastAmbientSimDayByGroup: {
              ...chat.lastAmbientSimDayByGroup,
              [grp.groupId]: simDay,
            },
          };
        }
      } else if (product && product.businessMetrics && product.businessMetrics.daysLive >= 1) {
        chat = {
          ...chat,
          lastAmbientSimDayByGroup: {
            ...chat.lastAmbientSimDayByGroup,
            [grp.groupId]: simDay,
          },
        };
      }
    }
  }

  // Refresh open proposals for known product groups when mutated
  if (mutated) {
    const nextProps = { ...chat.proposalsByProduct };
    const stateWithChat: GameState = { ...state, companyChat: chat };
    for (const grp of Object.values(chat.groups)) {
      nextProps[grp.productId] = generateProductAgentProposals(stateWithChat, grp.productId);
    }
    chat = {
      ...chat,
      proposalsByProduct: nextProps,
      processedEventKeys: Array.from(processed).slice(-MAX_PROCESSED_EVENT_KEYS),
    };
    return {
      ...state,
      companyChat: chat,
    };
  }

  return state;
}

export function interpretBossInstruction(
  state: GameState,
  productId: string,
  rawText: string,
  linkedProposalId?: string | null
): {
  scope: BossInstructionScope;
  needsClarification: boolean;
  clarificationOptions: ChatClarificationOption[];
  targetAgents: string[];
  estimate: ProposalResourceEstimate;
  suggestedOperationalTaskType?: OperationalAgentRole;
} {
  const clean = rawText.trim().toLowerCase();
  const isVi = isVietnameseLocale(state.locale);

  const makeOptions = (): ChatClarificationOption[] => [
    {
      id: 'opt_mobile_ux',
      labelEn: 'Mobile Navigation & UI Polish',
      labelVi: 'Sửa Điều hướng Mobile & UI/UX',
      instructionEn:
        'Please prioritize the mobile navigation layout, fix responsive overlaps, and run QA responsive tests.',
      instructionVi:
        'Hãy ưu tiên cải thiện điều hướng mobile, sửa lỗi lệch giao diện và chạy kiểm thử responsive.',
    },
    {
      id: 'opt_qa_bugs',
      labelEn: 'Fix Current QA & Stability Issues',
      labelVi: 'Sửa toàn bộ Lỗi QA Hiện tại',
      instructionEn:
        'Fix the current open QA issues and stabilize the build with full regression testing.',
      instructionVi:
        'Khắc phục các lỗi QA đang mở và kiểm thử hồi quy toàn bộ hệ thống.',
    },
    {
      id: 'opt_conversion',
      labelEn: 'Improve Landing Page & Conversion',
      labelVi: 'Tối ưu Trang đích & Chuyển đổi',
      instructionEn:
        'Review the landing page conversion funnel, simplify onboarding, and audit marketing ROI.',
      instructionVi:
        'Rà soát trang đích, đơn giản hóa quy trình onboarding và tối ưu hiệu quả chuyển đổi.',
    },
  ];

  // If clicked from a specific proposal, resolve unambiguously
  if (linkedProposalId) {
    const props = state.companyChat?.proposalsByProduct[productId] ?? [];
    const prop = props.find((p) => p.proposalId === linkedProposalId);
    if (prop) {
      const scope: BossInstructionScope =
        prop.proposalType === 'fix_bugs'
          ? 'bug_fixes'
          : prop.proposalType === 'improve_ux'
          ? 'ui_ux'
          : prop.proposalType === 'improve_conversion'
          ? 'conversion'
          : prop.proposalType === 'grow_traffic'
          ? 'marketing'
          : prop.proposalType === 'optimize_cost'
          ? 'cost_optimization'
          : prop.proposalType === 'launch_ops'
          ? 'ops_cycle'
          : 'feature_upgrade';
      return {
        scope,
        needsClarification: false,
        clarificationOptions: [],
        targetAgents:
          scope === 'marketing'
            ? ['agent_marketing', 'agent_ops']
            : scope === 'cost_optimization' || scope === 'ops_cycle'
            ? ['agent_analyst', 'agent_ops']
            : scope === 'conversion'
            ? ['agent_analyst', 'agent_designer', 'agent_coder']
            : ['agent_planner', 'agent_designer', 'agent_coder', 'agent_qa'],
        estimate: estimateBossTaskResources(state, productId, scope),
      };
    }
  }

  // Classify clear vs vague Boss prompts
  const hasKeyword = (words: string[]) => words.some((w) => clean.includes(w));

  let scope: BossInstructionScope = 'clarification_needed';
  let targetAgents: string[] = ['agent_planner'];

  if (
    hasKeyword([
      'bug',
      'qa',
      'error',
      'defect',
      'crash',
      'broken',
      'lỗi',
      'sửa lỗi',
      'kiểm thử',
    ])
  ) {
    scope = 'bug_fixes';
    targetAgents = ['agent_coder', 'agent_qa'];
  } else if (
    hasKeyword([
      'mobile',
      'navigation',
      'nav',
      'ui',
      'ux',
      'layout',
      'design',
      'responsive',
      'giao diện',
      'điều hướng',
      'di động',
      'thiết kế',
    ])
  ) {
    scope = 'ui_ux';
    targetAgents = ['agent_planner', 'agent_designer', 'agent_coder', 'agent_qa'];
  } else if (
    hasKeyword([
      'conversion',
      'landing',
      'onboarding',
      'signup',
      'pricing',
      'funnel',
      'chuyển đổi',
      'trang đích',
      'đăng ký',
    ])
  ) {
    scope = 'conversion';
    targetAgents = ['agent_analyst', 'agent_designer', 'agent_coder'];
  } else if (
    hasKeyword([
      'marketing',
      'seo',
      'traffic',
      'campaign',
      'growth',
      'social',
      'chiến dịch',
      'lưu lượng',
      'quảng cáo',
    ])
  ) {
    scope = 'marketing';
    targetAgents = ['agent_marketing', 'agent_ops'];
  } else if (
    hasKeyword([
      'cost',
      'spend',
      'spending',
      'token',
      'quota',
      'budget',
      'chi phí',
      'tiết kiệm',
      'ngân sách',
    ])
  ) {
    scope = 'cost_optimization';
    targetAgents = ['agent_analyst', 'agent_ops'];
  } else if (
    hasKeyword([
      'research',
      'competitor',
      'market',
      'study',
      'nghiên cứu',
      'đối thủ',
      'thị trường',
    ])
  ) {
    scope = 'research';
    targetAgents = ['agent_research', 'agent_planner'];
  } else if (
    hasKeyword([
      'operations',
      'ops',
      'monitor',
      'report',
      'audit',
      'vận hành',
      'báo cáo',
    ])
  ) {
    scope = 'ops_cycle';
    targetAgents = ['agent_ops', 'agent_analyst'];
  } else if (
    hasKeyword([
      'feature',
      'upgrade',
      'new version',
      'proposal',
      'build',
      'tính năng',
      'nâng cấp',
      'phiên bản mới',
      'đề xuất',
    ])
  ) {
    scope = 'feature_upgrade';
    targetAgents = ['agent_planner', 'agent_designer', 'agent_coder', 'agent_qa'];
  }

  // Detect short/ambiguous instructions like "improve", "improve the website", "fix", "cải thiện web"
  const wordCount = clean.split(/\s+/).filter(Boolean).length;
  const isVagueImprove =
    scope === 'clarification_needed' ||
    (wordCount <= 4 &&
      (clean === 'improve the website' ||
        clean === 'improve website' ||
        clean === 'cải thiện website' ||
        clean === 'cải thiện web' ||
        clean === 'nâng cấp web'));

  if (isVagueImprove) {
    void isVi;
    return {
      scope: 'clarification_needed',
      needsClarification: true,
      clarificationOptions: makeOptions(),
      targetAgents: ['agent_planner'],
      estimate: estimateBossTaskResources(state, productId, 'ui_ux'),
    };
  }

  return {
    scope,
    needsClarification: false,
    clarificationOptions: [],
    targetAgents,
    estimate: estimateBossTaskResources(state, productId, scope),
  };
}

export function createBossChatMessage(
  state: GameState,
  groupId: string,
  content: string,
  createdAt: number,
  relatedProposalId?: string | null
): CompanyChatMessage {
  const boss = getBossIdentity(state.locale);
  return {
    messageId: `msg_boss_${groupId}_${createdAt}_${state.nextIdCounter}`,
    groupId,
    senderType: 'boss',
    senderId: boss.senderId,
    senderName: boss.senderName,
    senderRole: boss.senderRole,
    senderDepartment: boss.senderDepartment,
    avatarIcon: boss.avatarIcon,
    messageType: 'boss_instruction',
    content: content.trim(),
    createdAt,
    relatedProposalId: relatedProposalId ?? null,
    status: 'info',
  };
}

export function buildAwaySummary(
  state: GameState,
  productId: string
): CompanyChatAwaySummary {
  const chat = normalizeCompanyChatState(state.companyChat);
  const groupId = getChatGroupIdForProduct(productId);
  const grp = chat.groups[groupId];
  const msgs = chat.messagesByGroup[groupId] ?? [];
  const since = grp?.lastReadAt ?? 0;
  const recent = msgs.filter((m) => m.createdAt >= since && m.senderType === 'agent');
  const { project } = resolveStudioTargetEntities(state, productId);
  const issues = deriveCurrentProductIssues(state, productId);
  const proposals = chat.proposalsByProduct[productId] ?? generateProductAgentProposals(state, productId);

  const completedCount = recent.filter((m) => m.messageType === 'completion_report').length;
  const runningCount =
    project && project.state !== 'completed' && project.state !== 'cancelled' && project.state !== 'waiting_for_resources'
      ? 1
      : (state.productOperations?.tasks ?? []).filter(
          (t) => t.productId === productId && t.status === 'running'
        ).length;
  const blockedCount = issues.filter((i) => i.status === 'blocked').length;
  const approvalCount = issues.filter((i) => i.status === 'waiting_approval').length;
  const highlights = recent
    .filter((m) => m.messageType === 'completion_report' || m.messageType === 'problem_report' || m.messageType === 'approval_request')
    .slice(-3)
    .map((m) => `${m.senderName}: ${m.content}`);

  const topProp = proposals.find((p) => p.status === 'open') ?? null;

  return {
    completedCount,
    runningCount,
    blockedCount,
    approvalCount,
    highlights,
    topProposalTitle: topProp?.title ?? null,
  };
}

export function appendMessagesToChatGroup(
  state: GameState,
  _groupId: string,
  messages: CompanyChatMessage[],
  markUnreadForBoss = false
): CompanyChatState {
  let chat = normalizeCompanyChatState(state.companyChat);
  for (const m of messages) {
    chat = appendChatMessageToState(chat, m, markUnreadForBoss);
  }
  return chat;
}

export function buildBossAckMessages(
  state: GameState,
  params: {
    groupId: string;
    productId: string;
    scope: BossInstructionScope;
    objective: string;
    targetAgents: string[];
    createdAt: number;
    relatedProjectId?: string | null;
    relatedTaskId?: string | null;
  }
): CompanyChatMessage[] {
  const isVi = isVietnameseLocale(state.locale);
  const out: CompanyChatMessage[] = [];
  const { product, project, displayTitle } = resolveStudioTargetEntities(
    state,
    params.productId
  );
  const liveUsers = product?.businessMetrics?.activeUsers ?? 0;
  const liveBugs =
    (product?.knownIssues ?? []).filter((i) => !i.resolved).length ||
    (project?.openDefects ?? 0);

  // Enforce explicit hierarchy: Specialist Agents inspect & hand off -> Team Lead synthesizes -> reports back to Founder
  if (params.scope === 'ui_ux' || params.scope === 'bug_fixes' || params.scope === 'feature_upgrade') {
    out.push(
      createAgentMessage(state, {
        groupId: params.groupId,
        agentId: params.scope === 'bug_fixes' ? 'agent_coder' : 'agent_designer',
        messageType: 'task_handoff',
        content: isVi
          ? params.scope === 'bug_fixes'
            ? `[Báo cáo Trưởng nhóm] Mình đang rà soát ${liveBugs} lỗi mở trên "${displayTitle}" và lập nhánh vá để gửi QA xác minh.`
            : `[Báo cáo Trưởng nhóm] Mình đã kiểm tra bố cục hiện tại của "${displayTitle}" và đang dựng phương án UX cải tiến.`
          : params.scope === 'bug_fixes'
          ? `[To Team Lead] Diagnosing ${liveBugs} open issue(s) on "${displayTitle}" and preparing the patch for QA verification.`
          : `[To Team Lead] Auditing current layout flows on "${displayTitle}" and drafting the updated UX proposal.`,
        createdAt: params.createdAt + 1,
        suffix: 'ack_exec',
        relatedProjectId: params.relatedProjectId,
      }),
      createAgentMessage(state, {
        groupId: params.groupId,
        agentId: 'agent_qa',
        messageType: 'progress_update',
        content: isVi
          ? `[Báo cáo Trưởng nhóm] Bộ kiểm thử hồi quy cho "${displayTitle}" đã sẵn sàng để kiểm định ngay khi hoàn tất bản sửa.`
          : `[To Team Lead] Regression & responsiveness verification suite for "${displayTitle}" is staged and ready once the fix lands.`,
        createdAt: params.createdAt + 2,
        suffix: 'ack_qa',
        relatedProjectId: params.relatedProjectId,
      }),
      createAgentMessage(state, {
        groupId: params.groupId,
        agentId: 'agent_planner',
        messageType: 'progress_update',
        content: isVi
          ? `[Trưởng nhóm → Founder] Đã tiếp nhận chỉ thị cho "${displayTitle}" và phân công đội Kỹ thuật/Thiết kế/QA phối hợp (${liveUsers.toLocaleString()} người dùng hoạt động). Mình sẽ tổng hợp kết quả báo lại Founder ngay khi đạt mốc.`
          : `[Team Lead → Founder] Synthesized your directive for "${displayTitle}" and dispatched Engineering/Design/QA (${liveUsers.toLocaleString()} active users). I'll consolidate their findings and report back at the milestone.`,
        createdAt: params.createdAt + 3,
        suffix: 'ack_plan',
        relatedProjectId: params.relatedProjectId,
      })
    );
  } else {
    const leadId = params.targetAgents[0] ?? 'agent_ops';
    const secondId = params.targetAgents[1];
    if (secondId && secondId !== leadId && COMPANY_AGENT_DIRECTORY[secondId]) {
      out.push(
        createAgentMessage(state, {
          groupId: params.groupId,
          agentId: secondId,
          messageType: 'progress_update',
          content: isVi
            ? `[Báo cáo Trưởng nhóm] Đang kiểm tra dữ liệu thực tế (${liveUsers.toLocaleString()} ND, ngân sách AI khả dụng) cho "${displayTitle}" trước khi tổng hợp.`
            : `[To Team Lead] Checking live telemetry (${liveUsers.toLocaleString()} users, available AI budget) for "${displayTitle}" before synthesis.`,
          createdAt: params.createdAt + 1,
          suffix: 'ack_ops2',
          relatedTaskId: params.relatedTaskId,
        })
      );
    }
    out.push(
      createAgentMessage(state, {
        groupId: params.groupId,
        agentId: leadId,
        messageType: 'progress_update',
        content: isVi
          ? `[Trưởng nhóm → Founder] Đã nhận lệnh cho "${displayTitle}". Các chuyên viên đã vào hàng đợi thực thi; mình sẽ gom số liệu thực tế báo cáo lại Founder.`
          : `[Team Lead → Founder] Directive received for "${displayTitle}". Specialists are queued and I'll report consolidated real metrics back here.`,
        createdAt: params.createdAt + 2,
        suffix: 'ack_ops1',
        relatedTaskId: params.relatedTaskId,
        relatedProjectId: params.relatedProjectId,
      })
    );
  }
  return out;
}
