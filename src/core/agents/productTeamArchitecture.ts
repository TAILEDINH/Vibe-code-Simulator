import { MARKETING_CAMPAIGNS } from '../../data/marketing';
import { GameState } from '../../types/game';
import { ProductRecord } from '../products';
import { StudioProject } from '../projects';
import { TOOL_REGISTRY, ToolDefinition } from './toolRegistry';

export type ProductDepartmentId =
  | 'product_planning'
  | 'ai_research'
  | 'ui_ux_design'
  | 'engineering_dev'
  | 'qa_testing'
  | 'marketing_growth'
  | 'security_infra'
  | 'customer_support_ops';

export interface ProductAgentSubagent {
  id: string;
  name: string;
  specialty: string;
  status: 'active' | 'standby';
}

export interface ProductAgentToolRef {
  toolId: string;
  name: string;
  category: string;
}

export interface ProductDepartmentAgent {
  agentId: string;
  name: string;
  roleTitleEn: string;
  roleTitleVi: string;
  providerId: string;
  accountId: string;
  modelId: string;
  subscriptionId: string;
  productId: string;
  studioId: string;
  departmentId: ProductDepartmentId;
  teamLeadId: string;
  isTeamLead: boolean;
  status: 'working' | 'idle' | 'paused';
  currentTaskEn: string;
  currentTaskVi: string;
  subagents: ProductAgentSubagent[];
  tools: ProductAgentToolRef[];
}

export interface ProductDepartmentTeam {
  departmentId: ProductDepartmentId;
  nameEn: string;
  nameVi: string;
  teamLeadId: string;
  agents: ProductDepartmentAgent[];
  targetHeadcount: number;
  authorizedToRun: boolean;
  scalingRationaleEn: string;
  scalingRationaleVi: string;
}

export interface ProductTeamArchitectureSummary {
  productId: string;
  productTitle: string;
  studioId: string;
  departments: ProductDepartmentTeam[];
  totalAgents: number;
  activeAgents: number;
  idleAgents: number;
}

const MARKETING_SPECIALIST_ROLES: Array<{
  campaignId: string;
  name: string;
  titleEn: string;
  titleVi: string;
}> = [
  { campaignId: 'organic_social', name: 'MKT-Social', titleEn: 'Organic Social Strategist', titleVi: 'Chuyên gia Mạng xã hội Tự nhiên' },
  { campaignId: 'community_launch', name: 'MKT-Community', titleEn: 'Community Launch Lead', titleVi: 'Điều phối Cộng đồng Ra mắt' },
  { campaignId: 'seo_content', name: 'MKT-SEO', titleEn: 'SEO & Content Architect', titleVi: 'Kiến trúc sư SEO & Nội dung' },
  { campaignId: 'paid_search', name: 'MKT-SEM', titleEn: 'Paid Search Buyer', titleVi: 'Chuyên gia Quảng cáo Tìm kiếm' },
  { campaignId: 'creator_sponsorship', name: 'MKT-Creator', titleEn: 'Creator Partnerships Manager', titleVi: 'Quản lý Hợp tác Creator' },
  { campaignId: 'product_hunt', name: 'MKT-Launch', titleEn: 'Product Hunt Launch Specialist', titleVi: 'Chuyên gia Ra mắt Product Hunt' },
  { campaignId: 'email_lifecycle', name: 'MKT-Lifecycle', titleEn: 'Email & CRM Lifecycle Agent', titleVi: 'Agent Email & Chăm sóc Vòng đời' },
  { campaignId: 'video_shortform', name: 'MKT-ShortVideo', titleEn: 'Short-Form Video Producer', titleVi: 'Sản xuất Video Ngắn' },
  { campaignId: 'pr_press', name: 'MKT-PR', titleEn: 'PR & Tech Media Specialist', titleVi: 'Chuyên gia Báo chí & PR' },
  { campaignId: 'referral_loop', name: 'MKT-Referral', titleEn: 'Referral & Viral Loop Engineer', titleVi: 'Kỹ sư Vòng lặp Giới thiệu' },
  { campaignId: 'enterprise_outbound', name: 'MKT-Outbound', titleEn: 'B2B Outbound & Partnerships Agent', titleVi: 'Agent Tiếp cận Doanh nghiệp B2B' },
];

function pickToolsForDepartment(dept: ProductDepartmentId): ProductAgentToolRef[] {
  const all = Object.values(TOOL_REGISTRY).map((t: ToolDefinition) => ({
    toolId: t.id,
    name: t.name,
    category: t.requiredPermission,
  }));
  const findByMatch = (keywords: string[]) => {
    const matched = all.filter((t) =>
      keywords.some(
        (kw) =>
          t.toolId.toLowerCase().includes(kw) ||
          t.category.toLowerCase().includes(kw) ||
          t.name.toLowerCase().includes(kw)
      )
    );
    return matched.length > 0 ? matched.slice(0, 3) : all.slice(0, 2);
  };

  switch (dept) {
    case 'product_planning':
      return findByMatch(['spec', 'doc', 'plan', 'search', 'research']);
    case 'ai_research':
      return findByMatch(['research', 'search', 'web', 'data', 'analyt']);
    case 'ui_ux_design':
      return findByMatch(['design', 'ui', 'figma', 'preview', 'browser']);
    case 'engineering_dev':
      return findByMatch(['code', 'repo', 'terminal', 'git', 'build']);
    case 'qa_testing':
      return findByMatch(['test', 'qa', 'browser', 'debug', 'lint']);
    case 'marketing_growth':
      return findByMatch(['search', 'analyt', 'content', 'web', 'social']);
    case 'security_infra':
      return findByMatch(['security', 'audit', 'deploy', 'monitor', 'terminal']);
    case 'customer_support_ops':
      return findByMatch(['analyt', 'monitor', 'doc', 'feedback', 'search']);
  }
}

/**
 * Computes Customer Support & Operations team headcount directly from live user base:
 * - < 1,000 users: 1 agent
 * - 1,000 – 9,999 users: 2–3 agents
 * - 10,000+ users: scales dynamically up to cap of 15 agents
 */
export function computeSupportTeamHeadcount(activeUsers: number): number {
  const users = Math.max(0, Math.round(activeUsers));
  if (users < 1_000) return 1;
  if (users < 5_000) return 2;
  if (users < 10_000) return 3;
  // 10,000+ users: 4 agents at 10k, scaling smoothly up to cap 15
  const scaled = 4 + Math.floor((users - 10_000) / 12_500);
  return Math.max(4, Math.min(15, scaled));
}

/**
 * Computes UI/UX Design team headcount (2–10 agents) dynamically from screen/flow/feature count.
 */
export function computeDesignTeamHeadcount(params: {
  featureCount: number;
  scope: 'mvp' | 'standard' | 'ambitious';
  category: string;
}): number {
  const baseScreens =
    Math.max(2, params.featureCount) +
    (params.scope === 'ambitious' ? 4 : params.scope === 'standard' ? 2 : 0) +
    (params.category === 'game' || params.category === 'mobile_app' ? 2 : 0);
  return Math.max(2, Math.min(10, Math.round(baseScreens * 0.75)));
}

/**
 * Computes scalable Engineering & Development pool bounded by account concurrency,
 * coordination overhead, and quota.
 */
export function computeEngineeringTeamHeadcount(params: {
  featureCount: number;
  scope: 'mvp' | 'standard' | 'ambitious';
  accountMaxConcurrency: number;
}): number {
  const desired =
    Math.max(2, Math.ceil(params.featureCount * 0.9)) +
    (params.scope === 'ambitious' ? 4 : params.scope === 'standard' ? 2 : 1);
  const concurrencyCap = Math.max(3, Math.min(12, params.accountMaxConcurrency * 2 + 2));
  return Math.max(2, Math.min(concurrencyCap, desired));
}

/**
 * Builds the canonical 8-department Product-Specific AI Team Architecture for any
 * Product or active StudioProject, including full ownership metadata and embedded
 * Subagents & Tools (Phase 6 & Phase 17).
 */
export function buildProductTeamsForProduct(params: {
  product?: ProductRecord | null;
  project?: StudioProject | null;
  state: GameState;
}): ProductTeamArchitectureSummary {
  const { product, project, state } = params;
  const productId = product?.productId ?? project?.targetProductId ?? project?.id ?? 'product_default';
  const productTitle = product?.title ?? project?.title ?? 'AI Product';
  const studioId =
    Object.values(state.aiFactory?.productStudios ?? {}).find(
      (s) => s.productId === productId
    )?.productId ?? `studio_${productId}`;

  const opsTeam = state.productOperations?.teams.find((t) => t.productId === productId) ?? null;
  const firstActiveSub = Object.values(state.aiCore.subscriptions ?? {}).find(
    (s) => s.status === 'active'
  );
  const subscriptionId =
    opsTeam?.subscriptionInstanceId ??
    project?.subscriptionInstanceId ??
    firstActiveSub?.id ??
    'sub_unassigned';
  const subRecord = state.aiCore.subscriptions?.[subscriptionId] ?? firstActiveSub;
  const accountId =
    opsTeam?.accountId ?? project?.accountId ?? subRecord?.accountId ?? 'acct_default';
  const providerId =
    opsTeam?.providerId ?? project?.providerId ?? subRecord?.providerId ?? 'openai';
  const modelId =
    opsTeam?.modelId ?? project?.mainModelId ?? subRecord?.selectedModelId ?? 'gpt-5-mini';
  const account = state.aiCore.accounts?.[accountId];
  const accountMaxConcurrency = account?.maxConcurrency ?? 3;

  const featureCount = Math.max(
    2,
    project?.coreFeatures.length ?? (product?.category === 'game' ? 6 : 4)
  );
  const scope: 'mvp' | 'standard' | 'ambitious' =
    project?.scope ?? (product && (product.versions?.length ?? 0) >= 2 ? 'ambitious' : 'standard');
  const category = product?.category ?? project?.category ?? 'web_app';
  const activeUsers = product?.businessMetrics?.activeUsers ?? 0;

  // Marketing agents stay strictly IDLE unless player authorized campaigns or active ops marketing
  const runningMarketingActs = (state.gameClock?.scheduledActivities ?? []).filter(
    (a) =>
      a.status === 'in_progress' &&
      a.type === 'marketing' &&
      String(a.payload?.productId ?? '') === productId
  );
  const activeOpsMarketing =
    opsTeam?.status === 'active' &&
    (state.productOperations?.assignments ?? []).some(
      (a) =>
        a.operationsTeamId === opsTeam.operationsTeamId &&
        a.enabled &&
        (a.role === 'marketing_strategy' ||
          a.role === 'seo_growth' ||
          a.role === 'social_media' ||
          a.role === 'content_creative')
    );
  const marketingAuthorized = runningMarketingActs.length > 0 || Boolean(activeOpsMarketing);

  const isDevRunning =
    Boolean(project) &&
    project!.state !== 'completed' &&
    project!.state !== 'cancelled' &&
    project!.state !== 'failed' &&
    project!.state !== 'paused' &&
    project!.state !== 'waiting_for_resources';

  const makeAgents = (
    dept: ProductDepartmentId,
    specs: Array<{
      suffix: string;
      name: string;
      titleEn: string;
      titleVi: string;
      taskEn: string;
      taskVi: string;
      working: boolean;
      subagentSpecialty: string;
    }>
  ): { teamLeadId: string; agents: ProductDepartmentAgent[] } => {
    const leadId = `agent_${productId}_${dept}_${specs[0]?.suffix ?? 'lead'}`;
    const deptTools = pickToolsForDepartment(dept);
    const agents: ProductDepartmentAgent[] = specs.map((sp, idx) => {
      const agentId = `agent_${productId}_${dept}_${sp.suffix}`;
      return {
        agentId,
        name: sp.name,
        roleTitleEn: sp.titleEn,
        roleTitleVi: sp.titleVi,
        providerId,
        accountId,
        modelId,
        subscriptionId,
        productId,
        studioId,
        departmentId: dept,
        teamLeadId: leadId,
        isTeamLead: idx === 0,
        status: sp.working ? 'working' : 'idle',
        currentTaskEn: sp.taskEn,
        currentTaskVi: sp.taskVi,
        subagents: [
          {
            id: `sub_${agentId}_1`,
            name: `${sp.name}-Sub1`,
            specialty: sp.subagentSpecialty,
            status: sp.working ? 'active' : 'standby',
          },
          {
            id: `sub_${agentId}_2`,
            name: `${sp.name}-Sub2`,
            specialty: `${sp.subagentSpecialty} Verification`,
            status: sp.working ? 'active' : 'standby',
          },
        ],
        tools: deptTools,
      };
    });
    return { teamLeadId: leadId, agents };
  };

  // 1. Product Planning (2-3)
  const planningCount = scope === 'mvp' ? 2 : 3;
  const planningSpecs = [
    {
      suffix: 'lead',
      name: 'PM-Lead',
      titleEn: 'Product Planning Lead',
      titleVi: 'Trưởng nhóm Hoạch định Sản phẩm',
      taskEn: `Roadmap & feature specs for ${productTitle}`,
      taskVi: `Lộ trình & đặc tả tính năng cho ${productTitle}`,
      working: isDevRunning || Boolean(opsTeam?.status === 'active'),
      subagentSpecialty: 'Requirement Decomposition',
    },
    {
      suffix: 'scope',
      name: 'Scope-Analyst',
      titleEn: 'Scope & Prioritization Planner',
      titleVi: 'Chuyên viên Phạm vi & Ưu tiên',
      taskEn: 'Balancing core vs standard feature dependencies',
      taskVi: 'Cân bằng phụ thuộc giữa tính năng cốt lõi & tiêu chuẩn',
      working: isDevRunning,
      subagentSpecialty: 'Dependency Mapping',
    },
    {
      suffix: 'metrics',
      name: 'KPI-Planner',
      titleEn: 'Product KPI & Release Strategist',
      titleVi: 'Chiến lược gia KPI & Phát hành',
      taskEn: 'Tracking release readiness & retention goals',
      taskVi: 'Theo dõi độ sẵn sàng phát hành & mục tiêu giữ chân',
      working: Boolean(opsTeam?.status === 'active'),
      subagentSpecialty: 'Acceptance Criteria Audit',
    },
  ].slice(0, planningCount);
  const planningBuilt = makeAgents('product_planning', planningSpecs);

  // 2. AI Research (2-3)
  const researchCount = scope === 'mvp' ? 2 : 3;
  const researchSpecs = [
    {
      suffix: 'lead',
      name: 'RES-Lead',
      titleEn: 'AI Research Lead',
      titleVi: 'Trưởng nhóm Nghiên cứu AI',
      taskEn: `Product-specific domain & competitor research for ${productTitle}`,
      taskVi: `Nghiên cứu thị trường & công nghệ riêng cho ${productTitle}`,
      working: isDevRunning || Boolean(opsTeam?.status === 'active'),
      subagentSpecialty: 'Competitive Intelligence',
    },
    {
      suffix: 'model',
      name: 'RES-Models',
      titleEn: 'Model & Prompt Efficiency Researcher',
      titleVi: 'Nghiên cứu Tối ưu Mô hình & Prompt',
      taskEn: 'Benchmarking context compression & latency trade-offs',
      taskVi: 'Đánh giá nén ngữ cảnh & tối ưu chi phí token',
      working: isDevRunning,
      subagentSpecialty: 'Context Optimization',
    },
    {
      suffix: 'user',
      name: 'RES-Discovery',
      titleEn: 'User Behavior & Segment Researcher',
      titleVi: 'Nghiên cứu Hành vi & Phân khúc Người dùng',
      taskEn: 'Synthesizing user review themes & pricing willingness',
      taskVi: 'Tổng hợp chủ đề đánh giá & mức sẵn sàng chi trả',
      working: Boolean(opsTeam?.status === 'active'),
      subagentSpecialty: 'Cohort Discovery',
    },
  ].slice(0, researchCount);
  const researchBuilt = makeAgents('ai_research', researchSpecs);

  // 3. UI/UX Design (2-10 dynamically scaled)
  const designCount = computeDesignTeamHeadcount({ featureCount, scope, category });
  const designSpecs = Array.from({ length: designCount }, (_, i) => ({
    suffix: i === 0 ? 'lead' : `ux_${i}`,
    name: i === 0 ? 'UX-Lead' : `UX-Designer-${i}`,
    titleEn:
      i === 0
        ? 'Principal UI/UX Design Lead'
        : i % 2 === 1
        ? `Screen & Flow Designer #${i}`
        : `Design System & Interaction Designer #${i}`,
    titleVi:
      i === 0
        ? 'Trưởng nhóm Thiết kế UI/UX'
        : i % 2 === 1
        ? `Thiết kế Màn hình & Luồng #${i}`
        : `Thiết kế Hệ thống & Tương tác #${i}`,
    taskEn: `Designing screens, flows & component specs (${featureCount} features)`,
    taskVi: `Thiết kế màn hình, luồng & component (${featureCount} tính năng)`,
    working: isDevRunning && (project?.state === 'design' || project?.state === 'implementation'),
    subagentSpecialty: 'Component & Layout Spec',
  }));
  const designBuilt = makeAgents('ui_ux_design', designSpecs);

  // 4. Engineering & Development (scalable pool bounded by concurrency/quota)
  const engCount = computeEngineeringTeamHeadcount({
    featureCount,
    scope,
    accountMaxConcurrency,
  });
  const engSpecs = Array.from({ length: engCount }, (_, i) => ({
    suffix: i === 0 ? 'lead' : `eng_${i}`,
    name: i === 0 ? 'ENG-Lead' : i === 1 ? 'ENG-Architect' : `ENG-Coder-${i - 1}`,
    titleEn:
      i === 0
        ? 'Engineering Lead'
        : i === 1
        ? 'Systems & Database Architect'
        : `Full-Stack Feature Engineer #${i - 1}`,
    titleVi:
      i === 0
        ? 'Trưởng nhóm Kỹ thuật'
        : i === 1
        ? 'Kiến trúc sư Hệ thống & CSDL'
        : `Kỹ sư Tính năng Full-Stack #${i - 1}`,
    taskEn: isDevRunning
      ? `Building ${project?.title ?? productTitle} (${project?.state ?? 'active'})`
      : `Maintaining codebase & reducing technical debt`,
    taskVi: isDevRunning
      ? `Triển khai ${project?.title ?? productTitle} (${project?.state ?? 'đang chạy'})`
      : `Bảo trì mã nguồn & kiểm soát nợ kỹ thuật`,
    working: isDevRunning,
    subagentSpecialty: i === 1 ? 'Schema & API Contract' : 'Feature Implementation',
  }));
  const engBuilt = makeAgents('engineering_dev', engSpecs);

  // 5. QA Testing (2-3)
  const openBugsCount = (product?.knownIssues ?? []).filter((i) => !i.resolved).length;
  const qaCount = scope === 'mvp' ? 2 : 3;
  const qaSpecs = [
    {
      suffix: 'lead',
      name: 'QA-Lead',
      titleEn: 'QA & Release Verification Lead',
      titleVi: 'Trưởng nhóm Kiểm thử QA',
      taskEn: 'Verifying core features & blocking severe regressions',
      taskVi: 'Kiểm định tính năng cốt lõi & chặn lỗi hồi quy nghiêm trọng',
      working: isDevRunning || openBugsCount > 0,
      subagentSpecialty: 'Regression Suite',
    },
    {
      suffix: 'auto',
      name: 'QA-Automation',
      titleEn: 'Automated E2E & Perf Tester',
      titleVi: 'Kỹ sư Kiểm thử Tự động E2E',
      taskEn: 'Validating responsiveness, edge cases & load times',
      taskVi: 'Kiểm tra độ phản hồi, trường hợp biên & hiệu năng',
      working: isDevRunning,
      subagentSpecialty: 'Automated Test Runner',
    },
    {
      suffix: 'ux',
      name: 'QA-Usability',
      titleEn: 'Usability & Compatibility Auditor',
      titleVi: 'Kiểm định Trải nghiệm & Tương thích',
      taskEn: 'Auditing user flows & post-release defect impact',
      taskVi: 'Đánh giá luồng người dùng & tác động lỗi sau phát hành',
      working: openBugsCount > 0,
      subagentSpecialty: 'Usability Heuristics',
    },
  ].slice(0, qaCount);
  const qaBuilt = makeAgents('qa_testing', qaSpecs);

  // 6. Marketing & Growth (11 specialized agents, IDLE until explicitly authorized)
  const runningCampaignIds = new Set(
    runningMarketingActs.map((a) => String(a.payload?.campaignId ?? ''))
  );
  const marketingSpecs = MARKETING_SPECIALIST_ROLES.map((r, idx) => {
    const campaignDef = MARKETING_CAMPAIGNS.find((c) => c.id === r.campaignId);
    const activeForChannel =
      runningCampaignIds.has(r.campaignId) ||
      (activeOpsMarketing && idx < 4);
    return {
      suffix: r.campaignId,
      name: r.name,
      titleEn: r.titleEn,
      titleVi: r.titleVi,
      taskEn: activeForChannel
        ? `Executing authorized ${campaignDef?.title ?? r.titleEn}`
        : `Standby — idle until Founder authorizes ${campaignDef?.title ?? r.titleEn}`,
      taskVi: activeForChannel
        ? `Đang chạy chiến dịch đã cấp phép: ${campaignDef?.title ?? r.titleVi}`
        : `Đang chờ lệnh — chỉ hoạt động khi Founder duyệt chiến dịch`,
      working: activeForChannel,
      subagentSpecialty: campaignDef?.title ?? r.titleEn,
    };
  });
  const marketingBuilt = makeAgents('marketing_growth', marketingSpecs);

  // 7. Security & Infrastructure (2)
  const secSpecs = [
    {
      suffix: 'lead',
      name: 'SEC-Lead',
      titleEn: 'Security & Compliance Lead',
      titleVi: 'Trưởng nhóm Bảo mật & Tuân thủ',
      taskEn: 'Hardening auth, payments, API permissions & data safety',
      taskVi: 'Tăng cường xác thực, thanh toán & bảo vệ dữ liệu',
      working: isDevRunning || activeUsers > 0,
      subagentSpecialty: 'Static & Runtime Security Audit',
    },
    {
      suffix: 'infra',
      name: 'INFRA-SRE',
      titleEn: 'Cloud Infrastructure & SRE Agent',
      titleVi: 'Kỹ sư Hạ tầng Đám mây & SRE',
      taskEn: 'Monitoring uptime, latency, hosting scale & DB load',
      taskVi: 'Giám sát uptime, độ trễ, tải máy chủ & cơ sở dữ liệu',
      working: activeUsers > 0,
      subagentSpecialty: 'Autoscaling & Telemetry',
    },
  ];
  const secBuilt = makeAgents('security_infra', secSpecs);

  // 8. Customer Support & Operations (scaled by user base: <1k => 1, 1k-9,999 => 2-3, 10k+ => up to 15)
  const supportCount = computeSupportTeamHeadcount(activeUsers);
  const supportSpecs = Array.from({ length: supportCount }, (_, i) => ({
    suffix: i === 0 ? 'lead' : `sup_${i}`,
    name: i === 0 ? 'SUP-Lead' : `SUP-Agent-${i}`,
    titleEn: i === 0 ? 'Customer Support & Ops Lead' : `Customer Support Specialist #${i}`,
    titleVi: i === 0 ? 'Trưởng nhóm CSKH & Vận hành' : `Chuyên viên Hỗ trợ Khách hàng #${i}`,
    taskEn:
      activeUsers > 0
        ? `Handling tickets, reviews & retention for ${activeUsers.toLocaleString()} users`
        : 'Preparing help docs & onboarding playbooks',
    taskVi:
      activeUsers > 0
        ? `Xử lý phản hồi, đánh giá & giữ chân ${activeUsers.toLocaleString()} người dùng`
        : 'Chuẩn bị tài liệu hướng dẫn & kịch bản hỗ trợ',
    working: activeUsers > 0 || Boolean(opsTeam?.status === 'active'),
    subagentSpecialty: 'Ticket Triage & Feedback Synthesis',
  }));
  const supportBuilt = makeAgents('customer_support_ops', supportSpecs);

  const departments: ProductDepartmentTeam[] = [
    {
      departmentId: 'product_planning',
      nameEn: '1. Product Planning',
      nameVi: '1. Hoạch định Sản phẩm (Product Planning)',
      teamLeadId: planningBuilt.teamLeadId,
      agents: planningBuilt.agents,
      targetHeadcount: planningCount,
      authorizedToRun: true,
      scalingRationaleEn: `${planningCount} agents (2–3 standard range based on ${scope} scope)`,
      scalingRationaleVi: `${planningCount} agent (chuẩn 2–3 theo phạm vi ${scope})`,
    },
    {
      departmentId: 'ai_research',
      nameEn: '2. AI Research',
      nameVi: '2. Nghiên cứu AI (AI Research)',
      teamLeadId: researchBuilt.teamLeadId,
      agents: researchBuilt.agents,
      targetHeadcount: researchCount,
      authorizedToRun: true,
      scalingRationaleEn: `${researchCount} product-specific researchers for ${productTitle}`,
      scalingRationaleVi: `${researchCount} agent nghiên cứu chuyên biệt cho ${productTitle}`,
    },
    {
      departmentId: 'ui_ux_design',
      nameEn: '3. UI/UX Design',
      nameVi: '3. Thiết kế UI/UX (UI/UX Design)',
      teamLeadId: designBuilt.teamLeadId,
      agents: designBuilt.agents,
      targetHeadcount: designCount,
      authorizedToRun: true,
      scalingRationaleEn: `${designCount} designers (2–10 dynamic scale for ${featureCount} features & ${scope} screens)`,
      scalingRationaleVi: `${designCount} designer (tự co giãn 2–10 theo ${featureCount} tính năng & màn hình)`,
    },
    {
      departmentId: 'engineering_dev',
      nameEn: '4. Engineering & Development',
      nameVi: '4. Kỹ thuật & Phát triển (Engineering)',
      teamLeadId: engBuilt.teamLeadId,
      agents: engBuilt.agents,
      targetHeadcount: engCount,
      authorizedToRun: true,
      scalingRationaleEn: `${engCount} engineers (bounded by concurrency ${accountMaxConcurrency} & quota)`,
      scalingRationaleVi: `${engCount} kỹ sư (giới hạn theo đồng thời ${accountMaxConcurrency} & quota)`,
    },
    {
      departmentId: 'qa_testing',
      nameEn: '5. QA Testing',
      nameVi: '5. Kiểm thử Chất lượng (QA Testing)',
      teamLeadId: qaBuilt.teamLeadId,
      agents: qaBuilt.agents,
      targetHeadcount: qaCount,
      authorizedToRun: true,
      scalingRationaleEn: `${qaCount} QA testers (2–3 range verifying features & regressions)`,
      scalingRationaleVi: `${qaCount} kiểm thử viên QA (chuẩn 2–3 kiểm định tính năng)`,
    },
    {
      departmentId: 'marketing_growth',
      nameEn: '6. Marketing & Growth',
      nameVi: '6. Marketing & Tăng trưởng (11 Kênh)',
      teamLeadId: marketingBuilt.teamLeadId,
      agents: marketingBuilt.agents,
      targetHeadcount: 11,
      authorizedToRun: marketingAuthorized,
      scalingRationaleEn: marketingAuthorized
        ? '11 channel specialists — active for authorized campaigns only'
        : '11 channel specialists — strictly IDLE until Founder authorizes campaigns',
      scalingRationaleVi: marketingAuthorized
        ? '11 chuyên viên kênh — đang chạy các chiến dịch đã cấp phép'
        : '11 chuyên viên kênh — TẠM NGHỈ cho đến khi Founder cấp phép chiến dịch',
    },
    {
      departmentId: 'security_infra',
      nameEn: '7. Security & Infrastructure',
      nameVi: '7. Bảo mật & Hạ tầng (Security & Infra)',
      teamLeadId: secBuilt.teamLeadId,
      agents: secBuilt.agents,
      targetHeadcount: 2,
      authorizedToRun: true,
      scalingRationaleEn: '2 dedicated specialists (AppSec + Cloud SRE)',
      scalingRationaleVi: '2 chuyên gia chuyên trách (Bảo mật + Hạ tầng SRE)',
    },
    {
      departmentId: 'customer_support_ops',
      nameEn: '8. Customer Support & Operations',
      nameVi: '8. Hỗ trợ Khách hàng & Vận hành (Support)',
      teamLeadId: supportBuilt.teamLeadId,
      agents: supportBuilt.agents,
      targetHeadcount: supportCount,
      authorizedToRun: true,
      scalingRationaleEn: `${supportCount} support agent(s) scaled for ${activeUsers.toLocaleString()} active users (cap 15)`,
      scalingRationaleVi: `${supportCount} agent CSKH co giãn theo ${activeUsers.toLocaleString()} người dùng (trần 15)`,
    },
  ];

  const allAgents = departments.flatMap((d) => d.agents);
  const activeAgents = allAgents.filter((a) => a.status === 'working').length;

  return {
    productId,
    productTitle,
    studioId,
    departments,
    totalAgents: allAgents.length,
    activeAgents,
    idleAgents: allAgents.length - activeAgents,
  };
}
