import type { StudioIdeaCategory } from '../projects/ideaCatalog';

export type TargetAudienceId =
  | 'students'
  | 'freelancers'
  | 'office_workers'
  | 'small_business'
  | 'content_creators'
  | 'developers'
  | 'enterprise_teams'
  | 'custom';

export type PriceSensitivity = 'high' | 'medium' | 'low';

export interface TargetAudienceSpec {
  id: Exclude<TargetAudienceId, 'custom'>;
  nameEn: string;
  nameVi: string;
  summaryEn: string;
  summaryVi: string;
  painPointsEn: string[];
  painPointsVi: string[];
  desiredOutcomesEn: string[];
  desiredOutcomesVi: string[];
  priceSensitivity: PriceSensitivity;
  wtpMinUsd: number;
  wtpMaxUsd: number;
  /** Marketing campaign IDs that convert best for this segment */
  preferredChannels: string[];
  /** Feature IDs this audience expects as baseline table-stakes */
  essentialFeatureIds: CoreFeatureId[];
  /** Feature IDs that delight this audience and raise PMF */
  highAffinityFeatureIds: CoreFeatureId[];
  expectationsEn: string;
  expectationsVi: string;
  accentHex: string;
}

export interface CustomTargetAudience {
  name: string;
  painPoint: string;
  priceSensitivity: PriceSensitivity;
  wtpMaxUsd: number;
  preferredChannels: string[];
}

export type FeaturePriority = 'core' | 'supporting' | 'optional';

export type CoreFeatureCategory =
  | 'productivity'
  | 'ai_capabilities'
  | 'collaboration'
  | 'analytics'
  | 'business'
  | 'developer';

export type CoreFeatureId =
  | 'feat_fast_onboarding'
  | 'feat_smart_templates'
  | 'feat_task_calendar_sync'
  | 'feat_ai_copilot'
  | 'feat_ai_automation_workflows'
  | 'feat_team_workspaces'
  | 'feat_client_portal'
  | 'feat_realtime_analytics'
  | 'feat_booking_billing'
  | 'feat_crm_pipeline'
  | 'feat_api_webhooks'
  | 'feat_cli_sdk_docs'
  | 'feat_sso_audit_security'
  | 'feat_mobile_offline'
  | 'feat_media_export_kit'
  | 'feat_community_sharing';

export interface CoreFeatureSpec {
  id: CoreFeatureId;
  category: CoreFeatureCategory;
  nameEn: string;
  nameVi: string;
  problemSolvedEn: string;
  problemSolvedVi: string;
  /** Compatible product categories (empty = universal) */
  compatibleProjectCategories: StudioIdeaCategory[];
  /** Audiences that strongly value this feature */
  audienceAffinity: Exclude<TargetAudienceId, 'custom'>[];
  /** Token workload multiplier delta when selected as Core (Supporting = 0.6x, Optional = 0.35x) */
  tokenWeight: number;
  /** Additional QA/implementation complexity weight (0.04..0.24) */
  complexityWeight: number;
  /** Optional prerequisite feature IDs */
  dependencies?: CoreFeatureId[];
}

export interface SelectedProductFeature {
  featureId: CoreFeatureId;
  priority: FeaturePriority;
}

export interface PmfFactorBreakdown {
  /** 0..100: How well delivered features address the target audience's pain points */
  audienceFeatureAlignment: number;
  /** 0..100: Clarity & focus of core vs supporting scope (penalizes bloated unfocused scope) */
  valuePropClarity: number;
  /** 0..100: Match between product price and audience willingness-to-pay */
  pricingFit: number;
  /** 0..100: Fraction of planned Core & Supporting features actually built & verified by QA */
  deliveryCompleteness: number;
}

export type PmfTier = 'strong' | 'moderate' | 'weak';

export interface PmfEvaluationResult {
  configured: boolean;
  score: number;
  tier: PmfTier;
  factors: PmfFactorBreakdown;
  /** Real gameplay multipliers applied by Business Economy & Reviews */
  visitorToSignupMult: number;
  signupToPaidMult: number;
  pricingAcceptanceMult: number;
  retentionDailyDelta: number;
  ratingBias: number;
  /** Channel effectiveness multiplier by campaignId */
  channelMultipliers: Record<string, number>;
  deliveredNeedsEn: string[];
  deliveredNeedsVi: string[];
  unmetNeedsEn: string[];
  unmetNeedsVi: string[];
  feedbackThemesEn: string[];
  feedbackThemesVi: string[];
  summaryEn: string;
  summaryVi: string;
}

export interface ProductStrategyConfig {
  configured: boolean;
  audienceId: TargetAudienceId;
  customAudience?: CustomTargetAudience;
  selectedFeatures: SelectedProductFeature[];
  /**
   * Feature IDs ONLY become delivered when implementation + QA actually complete.
   * Selecting a feature during planning NEVER grants gameplay bonuses until delivered!
   */
  deliveredFeatureIds: CoreFeatureId[];
  /** Snapshot computed at launch / latest upgrade / daily simulation */
  lastPmfEvaluation?: PmfEvaluationResult;
}

export const MAX_CORE_FEATURES = 4;
export const MAX_TOTAL_FEATURES = 8;

export const TARGET_AUDIENCE_CATALOG: TargetAudienceSpec[] = [
  {
    id: 'students',
    nameEn: 'Students & Learners',
    nameVi: 'Học sinh & Sinh viên',
    summaryEn: 'Budget-conscious learners needing fast onboarding, study templates, and mobile access.',
    summaryVi: 'Người học nhạy cảm về giá, cần làm quen nhanh, mẫu học tập sẵn và dùng mượt trên di động.',
    painPointsEn: ['Tight personal budget', 'Exam deadlines & disorganized notes'],
    painPointsVi: ['Ngân sách cá nhân hạn hẹp', 'Áp lực thi cử & ghi chú rời rạc'],
    desiredOutcomesEn: ['Learn faster for free or low cost', 'Share notes with classmates'],
    desiredOutcomesVi: ['Học nhanh hơn với chi phí thấp', 'Chia sẻ tài liệu dễ với bạn học'],
    priceSensitivity: 'high',
    wtpMinUsd: 0,
    wtpMaxUsd: 9,
    preferredChannels: ['mkt_community', 'mkt_content', 'mkt_viral_reel', 'mkt_social_ads'],
    essentialFeatureIds: ['feat_fast_onboarding', 'feat_smart_templates'],
    highAffinityFeatureIds: ['feat_ai_copilot', 'feat_mobile_offline', 'feat_community_sharing'],
    expectationsEn: 'Affordable pricing (≤$9/mo), zero-friction signup, ready-to-use templates.',
    expectationsVi: 'Giá mềm (≤$9/th), đăng ký cực nhanh, có sẵn nhiều mẫu dùng ngay.',
    accentHex: '#10b981',
  },
  {
    id: 'freelancers',
    nameEn: 'Freelancers & Solo Creators',
    nameVi: 'Freelancer & Cá nhân Tự do',
    summaryEn: 'Independent specialists juggling clients, invoices, and delivery speed.',
    summaryVi: 'Người làm việc độc lập quản lý nhiều khách hàng, hóa đơn và cần tăng tốc bàn giao.',
    painPointsEn: ['Manual admin work wastes billable hours', 'Scattered client feedback'],
    painPointsVi: ['Việc hành chính thủ công tốn giờ tính phí', 'Phản hồi khách hàng phân tán'],
    desiredOutcomesEn: ['Close clients faster & look professional', 'Automate repetitive tasks'],
    desiredOutcomesVi: ['Chốt khách chuyên nghiệp hơn', 'Tự động hóa đầu việc lặp lại'],
    priceSensitivity: 'medium',
    wtpMinUsd: 8,
    wtpMaxUsd: 24,
    preferredChannels: ['mkt_community', 'mkt_content', 'mkt_producthunt', 'mkt_creator_review'],
    essentialFeatureIds: ['feat_client_portal', 'feat_booking_billing'],
    highAffinityFeatureIds: ['feat_smart_templates', 'feat_ai_copilot', 'feat_ai_automation_workflows'],
    expectationsEn: 'Saves hours every week, clean client handoff, clear ROI at $9–$24/mo.',
    expectationsVi: 'Tiết kiệm nhiều giờ mỗi tuần, bàn giao khách gọn đẹp, đáng tiền ở mức $9–$24/th.',
    accentHex: '#8b5cf6',
  },
  {
    id: 'office_workers',
    nameEn: 'Office Workers & Professionals',
    nameVi: 'Nhân viên Văn phòng',
    summaryEn: 'Knowledge workers drowning in meetings, calendars, spreadsheets, and reports.',
    summaryVi: 'Nhân sự văn phòng bận rộn với lịch họp, bảng tính và báo cáo tiến độ hàng ngày.',
    painPointsEn: ['Context switching across calendars & docs', 'Slow status reporting'],
    painPointsVi: ['Chuyển đổi liên tục giữa lịch & tài liệu', 'Tổng hợp báo cáo chậm'],
    desiredOutcomesEn: ['Stay organized with zero extra friction', 'Finish daily work on time'],
    desiredOutcomesVi: ['Sắp xếp công việc gọn gàng', 'Hoàn thành đầu việc đúng giờ'],
    priceSensitivity: 'medium',
    wtpMinUsd: 6,
    wtpMaxUsd: 19,
    preferredChannels: ['mkt_content', 'mkt_seo', 'mkt_search_ads', 'mkt_email'],
    essentialFeatureIds: ['feat_task_calendar_sync', 'feat_fast_onboarding'],
    highAffinityFeatureIds: ['feat_ai_copilot', 'feat_team_workspaces', 'feat_realtime_analytics'],
    expectationsEn: 'Reliable daily workflow, clean UI, seamless calendar & team coordination.',
    expectationsVi: 'Vận hành ổn định mỗi ngày, giao diện sạch sẽ, đồng bộ lịch & nhóm mượt.',
    accentHex: '#3b82f6',
  },
  {
    id: 'small_business',
    nameEn: 'Small Business Owners (SMBs)',
    nameVi: 'Chủ Doanh nghiệp Nhỏ (SMB)',
    summaryEn: 'Local shops, clinics, and studios wanting bookings, billing, and customer retention.',
    summaryVi: 'Cửa hàng, phòng khám, studio cần đặt lịch, thu tiền và chăm sóc khách quay lại.',
    painPointsEn: ['Missed bookings & manual follow-ups', 'No clear view of daily revenue'],
    painPointsVi: ['Bỏ sót lịch hẹn & chăm sóc thủ công', 'Không nắm rõ doanh thu ngày'],
    desiredOutcomesEn: ['Increase repeat bookings & cash flow', 'Run operations with minimal staff'],
    desiredOutcomesVi: ['Tăng khách đặt lại & dòng tiền', 'Vận hành tinh gọn ít nhân sự'],
    priceSensitivity: 'medium',
    wtpMinUsd: 15,
    wtpMaxUsd: 49,
    preferredChannels: ['mkt_search_ads', 'mkt_seo', 'mkt_social_ads', 'mkt_email'],
    essentialFeatureIds: ['feat_booking_billing', 'feat_crm_pipeline'],
    highAffinityFeatureIds: ['feat_realtime_analytics', 'feat_client_portal', 'feat_ai_automation_workflows'],
    expectationsEn: 'Direct revenue impact, simple setup for non-tech staff, clear business reports.',
    expectationsVi: 'Tạo doanh thu rõ rệt, nhân viên không rành kỹ thuật vẫn dùng được, báo cáo rõ ràng.',
    accentHex: '#14b8a6',
  },
  {
    id: 'content_creators',
    nameEn: 'Content Creators & Marketers',
    nameVi: 'Nhà sáng tạo Nội dung & Marketer',
    summaryEn: 'Video creators, streamers, and social teams needing rapid creation and audience growth.',
    summaryVi: 'Creator, streamer và đội social cần sản xuất nội dung nhanh và tăng trưởng khán giả.',
    painPointsEn: ['Slow editing & multi-channel publishing', 'Inconsistent audience growth'],
    painPointsVi: ['Biên tập & đăng đa kênh mất thời gian', 'Tăng trưởng lượt xem không ổn định'],
    desiredOutcomesEn: ['Publish polished assets 3x faster', 'Track reach and conversion'],
    desiredOutcomesVi: ['Xuất bản nội dung đẹp nhanh gấp 3 lần', 'Đo hiệu quả tiếp cận rõ ràng'],
    priceSensitivity: 'medium',
    wtpMinUsd: 10,
    wtpMaxUsd: 35,
    preferredChannels: ['mkt_viral_reel', 'mkt_creator_review', 'mkt_social_ads', 'mkt_producthunt'],
    essentialFeatureIds: ['feat_media_export_kit', 'feat_smart_templates'],
    highAffinityFeatureIds: ['feat_ai_copilot', 'feat_community_sharing', 'feat_realtime_analytics'],
    expectationsEn: 'High visual polish, fast export/sharing, AI creative assistance.',
    expectationsVi: 'Thẩm mỹ cao, xuất tệp/chia sẻ nhanh, có trợ lý AI sáng tạo.',
    accentHex: '#ec4899',
  },
  {
    id: 'developers',
    nameEn: 'Developers & Engineering Teams',
    nameVi: 'Lập trình viên & Đội Kỹ thuật',
    summaryEn: 'Technical builders who demand APIs, webhooks, SDK docs, automation, and speed.',
    summaryVi: 'Đội ngũ kỹ thuật ưu tiên API, Webhook, tài liệu SDK rõ ràng, tự động hóa và tốc độ.',
    painPointsEn: ['Closed platforms with no API/CLI', 'Flaky integrations & poor documentation'],
    painPointsVi: ['Nền tảng đóng không có API/CLI', 'Tích hợp hay lỗi & thiếu tài liệu kỹ thuật'],
    desiredOutcomesEn: ['Integrate into CI/CD in minutes', 'Reliable programmable workflows'],
    desiredOutcomesVi: ['Tích hợp vào luồng CI/CD trong vài phút', 'Tự động hóa lập trình tin cậy'],
    priceSensitivity: 'low',
    wtpMinUsd: 15,
    wtpMaxUsd: 59,
    preferredChannels: ['mkt_producthunt', 'mkt_community', 'mkt_content', 'mkt_seo'],
    essentialFeatureIds: ['feat_api_webhooks', 'feat_cli_sdk_docs'],
    highAffinityFeatureIds: ['feat_ai_automation_workflows', 'feat_realtime_analytics', 'feat_team_workspaces'],
    expectationsEn: 'Must ship real API/Webhooks & CLI/SDK docs; hates fluff or sluggish UX.',
    expectationsVi: 'Bắt buộc có API/Webhooks và tài liệu CLI/SDK rõ; cực kỳ khắt khe với lỗi kỹ thuật.',
    accentHex: '#0ea5e9',
  },
  {
    id: 'enterprise_teams',
    nameEn: 'Enterprise & Scaling Teams',
    nameVi: 'Doanh nghiệp Lớn & Đội ngũ Quy mô',
    summaryEn: 'High-WTP organizations requiring SSO security, audit logs, workspaces, and analytics.',
    summaryVi: 'Tổ chức sẵn sàng chi cao nhưng bắt buộc phải có bảo mật SSO, phân quyền nhóm và báo cáo.',
    painPointsEn: ['Compliance & access control risks', 'Siloed departments without unified metrics'],
    painPointsVi: ['Rủi ro bảo mật & kiểm soát truy cập', 'Phòng ban rời rạc thiếu dữ liệu tập trung'],
    desiredOutcomesEn: ['Secure multi-team rollout', 'Executive-grade visibility & SLA reliability'],
    desiredOutcomesVi: ['Triển khai an toàn toàn công ty', 'Báo cáo quản trị & độ tin cậy chuẩn SLA'],
    priceSensitivity: 'low',
    wtpMinUsd: 39,
    wtpMaxUsd: 149,
    preferredChannels: ['mkt_b2b_outreach', 'mkt_search_ads', 'mkt_email', 'mkt_seo'],
    essentialFeatureIds: ['feat_sso_audit_security', 'feat_team_workspaces'],
    highAffinityFeatureIds: ['feat_realtime_analytics', 'feat_api_webhooks', 'feat_crm_pipeline'],
    expectationsEn: 'High willingness to pay ($39–$149/mo), strict security & multi-seat workspace standards.',
    expectationsVi: 'Sẵn sàng trả cao ($39–$149/th), yêu cầu khắt khe về bảo mật SSO và quản trị nhóm.',
    accentHex: '#6366f1',
  },
];

export const CORE_FEATURE_CATALOG: CoreFeatureSpec[] = [
  {
    id: 'feat_fast_onboarding',
    category: 'productivity',
    nameEn: 'Guided 60s Onboarding',
    nameVi: 'Hướng dẫn làm quen 60 giây',
    problemSolvedEn: 'Eliminates drop-off on first visit with interactive setup.',
    problemSolvedVi: 'Giảm mạnh tỷ lệ thoát ngay lần đầu nhờ thiết lập tương tác.',
    compatibleProjectCategories: [],
    audienceAffinity: ['students', 'office_workers', 'small_business', 'content_creators'],
    tokenWeight: 0.08,
    complexityWeight: 0.06,
  },
  {
    id: 'feat_smart_templates',
    category: 'productivity',
    nameEn: 'Ready-to-Use Smart Templates',
    nameVi: 'Kho Mẫu Thông minh Dùng ngay',
    problemSolvedEn: 'Removes blank-page friction with domain templates.',
    problemSolvedVi: 'Xóa rào cản trang trắng bằng bộ mẫu thực chiến theo ngành.',
    compatibleProjectCategories: [],
    audienceAffinity: ['students', 'freelancers', 'content_creators', 'office_workers'],
    tokenWeight: 0.1,
    complexityWeight: 0.07,
  },
  {
    id: 'feat_task_calendar_sync',
    category: 'productivity',
    nameEn: 'Task & Calendar Two-Way Sync',
    nameVi: 'Đồng bộ Lịch & Công việc 2 chiều',
    problemSolvedEn: 'Unifies meetings, deadlines, and reminders in one timeline.',
    problemSolvedVi: 'Hợp nhất lịch họp, deadline và nhắc việc trên cùng một dòng thời gian.',
    compatibleProjectCategories: ['website', 'mobile_app', 'desktop_software', 'automation_tool', 'content_system', 'digital_product'],
    audienceAffinity: ['office_workers', 'freelancers', 'students'],
    tokenWeight: 0.12,
    complexityWeight: 0.1,
  },
  {
    id: 'feat_ai_copilot',
    category: 'ai_capabilities',
    nameEn: 'Context-Aware AI Copilot',
    nameVi: 'Trợ lý AI Hiểu Ngữ cảnh',
    problemSolvedEn: 'Drafts, summarizes, and automates routine cognitive work.',
    problemSolvedVi: 'Soạn thảo, tóm tắt và gợi ý hành động thông minh theo dữ liệu người dùng.',
    compatibleProjectCategories: [],
    audienceAffinity: ['students', 'freelancers', 'office_workers', 'content_creators', 'developers'],
    tokenWeight: 0.18,
    complexityWeight: 0.15,
  },
  {
    id: 'feat_ai_automation_workflows',
    category: 'ai_capabilities',
    nameEn: 'Trigger-Based AI Workflows',
    nameVi: 'Chuỗi Tự động hóa AI theo Sự kiện',
    problemSolvedEn: 'Runs multi-step background automations without manual clicks.',
    problemSolvedVi: 'Tự động xử lý tác vụ nhiều bước trong nền mà không cần thao tác tay.',
    compatibleProjectCategories: ['website', 'automation_tool', 'desktop_software', 'marketing_campaign', 'data_analysis'],
    audienceAffinity: ['freelancers', 'small_business', 'developers', 'enterprise_teams'],
    tokenWeight: 0.2,
    complexityWeight: 0.18,
  },
  {
    id: 'feat_team_workspaces',
    category: 'collaboration',
    nameEn: 'Shared Team Workspaces & Roles',
    nameVi: 'Không gian Nhóm & Phân quyền',
    problemSolvedEn: 'Enables multi-seat collaboration with granular permissions.',
    problemSolvedVi: 'Cho phép nhiều thành viên làm việc chung với phân quyền rõ ràng.',
    compatibleProjectCategories: ['website', 'mobile_app', 'desktop_software', 'automation_tool', 'content_system', 'research_product', 'data_analysis'],
    audienceAffinity: ['office_workers', 'enterprise_teams', 'developers'],
    tokenWeight: 0.16,
    complexityWeight: 0.14,
  },
  {
    id: 'feat_client_portal',
    category: 'collaboration',
    nameEn: 'Branded Client Portal & Approvals',
    nameVi: 'Cổng Khách hàng & Phê duyệt',
    problemSolvedEn: 'Centralizes deliverables, reviews, and sign-offs for clients.',
    problemSolvedVi: 'Tập trung bàn giao, góp ý và nghiệm thu dự án gọn gàng với khách hàng.',
    compatibleProjectCategories: ['website', 'marketing_campaign', 'content_system', 'digital_product', 'research_product'],
    audienceAffinity: ['freelancers', 'small_business'],
    tokenWeight: 0.14,
    complexityWeight: 0.11,
  },
  {
    id: 'feat_realtime_analytics',
    category: 'analytics',
    nameEn: 'Real-Time Analytics & Exports',
    nameVi: 'Bảng phân tích Thời gian thực & Xuất báo cáo',
    problemSolvedEn: 'Turns raw usage into actionable KPI charts and CSV/PDF reports.',
    problemSolvedVi: 'Biến dữ liệu vận hành thành biểu đồ KPI và báo cáo CSV/PDF rõ ràng.',
    compatibleProjectCategories: [],
    audienceAffinity: ['small_business', 'office_workers', 'content_creators', 'developers', 'enterprise_teams'],
    tokenWeight: 0.15,
    complexityWeight: 0.13,
  },
  {
    id: 'feat_booking_billing',
    category: 'business',
    nameEn: 'Online Booking & Automated Billing',
    nameVi: 'Đặt lịch Trực tuyến & Thanh toán Tự động',
    problemSolvedEn: 'Converts leads into paid bookings and invoices automatically.',
    problemSolvedVi: 'Biến khách quan tâm thành lịch hẹn trả phí và xuất hóa đơn tự động.',
    compatibleProjectCategories: ['website', 'mobile_app', 'digital_product', 'content_system', 'marketing_campaign'],
    audienceAffinity: ['small_business', 'freelancers'],
    tokenWeight: 0.16,
    complexityWeight: 0.14,
  },
  {
    id: 'feat_crm_pipeline',
    category: 'business',
    nameEn: 'Customer CRM & Retention Follow-ups',
    nameVi: 'CRM Khách hàng & Nhắc chăm sóc',
    problemSolvedEn: 'Tracks repeat customers, follow-up reminders, and deal stages.',
    problemSolvedVi: 'Lưu lịch sử khách hàng, nhắc lịch chăm sóc và theo dõi tiến độ chốt đơn.',
    compatibleProjectCategories: ['website', 'automation_tool', 'marketing_campaign', 'data_analysis', 'digital_product'],
    audienceAffinity: ['small_business', 'enterprise_teams', 'freelancers'],
    tokenWeight: 0.15,
    complexityWeight: 0.13,
  },
  {
    id: 'feat_api_webhooks',
    category: 'developer',
    nameEn: 'REST API & Real-Time Webhooks',
    nameVi: 'REST API & Webhooks Thời gian thực',
    problemSolvedEn: 'Lets engineering teams integrate data pipelines programmatically.',
    problemSolvedVi: 'Cho phép lập trình viên kết nối hệ thống và đồng bộ dữ liệu bằng API.',
    compatibleProjectCategories: ['website', 'automation_tool', 'desktop_software', 'data_analysis', 'research_product'],
    audienceAffinity: ['developers', 'enterprise_teams'],
    tokenWeight: 0.17,
    complexityWeight: 0.16,
  },
  {
    id: 'feat_cli_sdk_docs',
    category: 'developer',
    nameEn: 'CLI Tooling & Interactive SDK Docs',
    nameVi: 'Công cụ CLI & Tài liệu SDK Tương tác',
    problemSolvedEn: 'Cuts developer integration time from days to 10 minutes.',
    problemSolvedVi: 'Rút ngắn thời gian tích hợp của lập trình viên từ vài ngày xuống 10 phút.',
    compatibleProjectCategories: ['automation_tool', 'desktop_software', 'data_analysis', 'research_product', 'digital_product'],
    audienceAffinity: ['developers'],
    tokenWeight: 0.15,
    complexityWeight: 0.13,
    dependencies: ['feat_api_webhooks'],
  },
  {
    id: 'feat_sso_audit_security',
    category: 'developer',
    nameEn: 'Enterprise SSO & Audit Logs',
    nameVi: 'Bảo mật SSO & Nhật ký Kiểm toán',
    problemSolvedEn: 'Meets strict IT procurement, compliance, and access governance.',
    problemSolvedVi: 'Đáp ứng tiêu chuẩn bảo mật doanh nghiệp, kiểm toán và quản trị truy cập.',
    compatibleProjectCategories: ['website', 'desktop_software', 'automation_tool', 'data_analysis', 'research_product'],
    audienceAffinity: ['enterprise_teams', 'developers'],
    tokenWeight: 0.2,
    complexityWeight: 0.19,
    dependencies: ['feat_team_workspaces'],
  },
  {
    id: 'feat_mobile_offline',
    category: 'productivity',
    nameEn: 'Mobile Companion & Offline Mode',
    nameVi: 'Ứng dụng Di động & Chế độ Ngoại tuyến',
    problemSolvedEn: 'Lets users work anywhere even with unstable connections.',
    problemSolvedVi: 'Dùng mượt trên điện thoại ngay cả khi mạng chập chờn hoặc ngoại tuyến.',
    compatibleProjectCategories: ['mobile_app', 'website', 'game', 'digital_product', 'content_system'],
    audienceAffinity: ['students', 'content_creators', 'office_workers'],
    tokenWeight: 0.16,
    complexityWeight: 0.14,
  },
  {
    id: 'feat_media_export_kit',
    category: 'productivity',
    nameEn: 'One-Click Visual Export & Brand Kit',
    nameVi: 'Xuất nội dung 1 chạm & Bộ nhận diện',
    problemSolvedEn: 'Exports crisp social formats, reels, or assets with brand styling.',
    problemSolvedVi: 'Xuất ảnh/video/tài sản chuẩn kích thước mạng xã hội theo bộ nhận diện.',
    compatibleProjectCategories: ['website', 'mobile_app', 'desktop_software', 'game', 'marketing_campaign', 'content_system', 'digital_product'],
    audienceAffinity: ['content_creators', 'freelancers', 'small_business'],
    tokenWeight: 0.14,
    complexityWeight: 0.11,
  },
  {
    id: 'feat_community_sharing',
    category: 'collaboration',
    nameEn: 'Public Showcase & Viral Sharing Links',
    nameVi: 'Chia sẻ Công khai & Liên kết Lan truyền',
    problemSolvedEn: 'Turns user outputs into organic referral loops.',
    problemSolvedVi: 'Biến thành quả của người dùng thành liên kết giới thiệu tăng trưởng tự nhiên.',
    compatibleProjectCategories: [],
    audienceAffinity: ['students', 'content_creators', 'freelancers'],
    tokenWeight: 0.1,
    complexityWeight: 0.08,
  },
];

export const TARGET_AUDIENCE_BY_ID: Record<Exclude<TargetAudienceId, 'custom'>, TargetAudienceSpec> =
  Object.fromEntries(TARGET_AUDIENCE_CATALOG.map((a) => [a.id, a])) as Record<
    Exclude<TargetAudienceId, 'custom'>,
    TargetAudienceSpec
  >;

export const CORE_FEATURE_BY_ID: Record<CoreFeatureId, CoreFeatureSpec> = Object.fromEntries(
  CORE_FEATURE_CATALOG.map((f) => [f.id, f])
) as Record<CoreFeatureId, CoreFeatureSpec>;

export function getCompatibleCoreFeatures(category: StudioIdeaCategory): CoreFeatureSpec[] {
  return CORE_FEATURE_CATALOG.filter(
    (f) =>
      f.compatibleProjectCategories.length === 0 ||
      f.compatibleProjectCategories.includes(category)
  );
}

/** Suggests sensible default audience + starter features for a given project category when creating a new project. */
export function getRecommendedStrategyForCategory(
  category: StudioIdeaCategory
): ProductStrategyConfig {
  const audienceByCat: Record<StudioIdeaCategory, Exclude<TargetAudienceId, 'custom'>> = {
    website: 'small_business',
    mobile_app: 'students',
    desktop_software: 'developers',
    game: 'students',
    automation_tool: 'developers',
    marketing_campaign: 'content_creators',
    content_system: 'content_creators',
    research_product: 'office_workers',
    data_analysis: 'enterprise_teams',
    digital_product: 'freelancers',
  };
  const audienceId = audienceByCat[category] ?? 'office_workers';
  const aud = TARGET_AUDIENCE_BY_ID[audienceId];
  const compatIds = new Set(getCompatibleCoreFeatures(category).map((f) => f.id));

  const selected: SelectedProductFeature[] = [];
  for (const id of aud.essentialFeatureIds) {
    if (compatIds.has(id) && selected.length < 2) {
      selected.push({ featureId: id, priority: 'core' });
    }
  }
  for (const id of aud.highAffinityFeatureIds) {
    if (
      compatIds.has(id) &&
      !selected.some((s) => s.featureId === id) &&
      selected.length < 3
    ) {
      selected.push({ featureId: id, priority: 'supporting' });
    }
  }
  if (selected.length === 0) {
    selected.push({ featureId: 'feat_fast_onboarding', priority: 'core' });
  }

  return {
    configured: true,
    audienceId,
    selectedFeatures: selected,
    deliveredFeatureIds: [],
  };
}

/** Calculates real development token & QA complexity multipliers from planned features. */
export function computeFeatureWorkloadMultipliers(
  strategy?: ProductStrategyConfig
): { tokenMultiplier: number; qaComplexityMultiplier: number; coreCount: number; totalCount: number } {
  if (!strategy || !strategy.configured || strategy.selectedFeatures.length === 0) {
    return { tokenMultiplier: 1, qaComplexityMultiplier: 1, coreCount: 0, totalCount: 0 };
  }
  const priorityScale: Record<FeaturePriority, number> = {
    core: 1.0,
    supporting: 0.6,
    optional: 0.35,
  };
  let tokenDelta = 0;
  let qaDelta = 0;
  let coreCount = 0;

  for (const item of strategy.selectedFeatures) {
    const spec = CORE_FEATURE_BY_ID[item.featureId];
    if (!spec) continue;
    const scale = priorityScale[item.priority];
    tokenDelta += spec.tokenWeight * scale;
    qaDelta += spec.complexityWeight * scale;
    if (item.priority === 'core') coreCount += 1;
  }

  // Scope creep penalty if player selects >4 total features or >3 core features
  const scopeCreepExtra = Math.max(0, strategy.selectedFeatures.length - 4) * 0.07;

  return {
    tokenMultiplier: Math.round((1 + tokenDelta + scopeCreepExtra) * 100) / 100,
    qaComplexityMultiplier: Math.round((1 + qaDelta + scopeCreepExtra * 0.8) * 100) / 100,
    coreCount,
    totalCount: strategy.selectedFeatures.length,
  };
}

/**
 * Transparent, deterministic Product-Market Fit (PMF) Engine.
 *
 * CRITICAL REALISM RULE:
 * - When `usePlannedForPreview` is false (live published product / business simulation),
 *   ONLY `strategy.deliveredFeatureIds` contribute value! Unbuilt features grant ZERO bonus.
 * - Legacy saves without `strategy?.configured` return `configured: false` with 1.0x neutral multipliers.
 */
export function evaluateProductMarketFit(params: {
  strategy?: ProductStrategyConfig;
  pricingUsd: number;
  qualityScore?: number;
  usePlannedForPreview?: boolean;
}): PmfEvaluationResult {
  const { strategy, pricingUsd, qualityScore = 75, usePlannedForPreview = false } = params;

  if (!strategy || !strategy.configured) {
    return {
      configured: false,
      score: 0,
      tier: 'moderate',
      factors: {
        audienceFeatureAlignment: 0,
        valuePropClarity: 0,
        pricingFit: 0,
        deliveryCompleteness: 0,
      },
      visitorToSignupMult: 1,
      signupToPaidMult: 1,
      pricingAcceptanceMult: 1,
      retentionDailyDelta: 0,
      ratingBias: 0,
      channelMultipliers: {},
      deliveredNeedsEn: [],
      deliveredNeedsVi: [],
      unmetNeedsEn: ['Target audience & core features not configured yet'],
      unmetNeedsVi: ['Chưa cấu hình Đối tượng Mục tiêu & Tính năng Cốt lõi'],
      feedbackThemesEn: [],
      feedbackThemesVi: [],
      summaryEn: 'Not Configured — operating with baseline market assumptions.',
      summaryVi: 'Chưa cấu hình — đang vận hành theo giả định thị trường cơ bản.',
    };
  }

  const isCustom = strategy.audienceId === 'custom';
  const preset =
    strategy.audienceId !== 'custom'
      ? TARGET_AUDIENCE_BY_ID[strategy.audienceId]
      : null;
  const priceSensitivity: PriceSensitivity = isCustom
    ? strategy.customAudience?.priceSensitivity ?? 'medium'
    : preset?.priceSensitivity ?? 'medium';
  const wtpMaxUsd = isCustom
    ? Math.max(5, strategy.customAudience?.wtpMaxUsd ?? 20)
    : preset?.wtpMaxUsd ?? 20;
  const wtpMinUsd = isCustom ? 0 : preset?.wtpMinUsd ?? 0;
  const preferredChannels = isCustom
    ? strategy.customAudience?.preferredChannels ?? ['mkt_community', 'mkt_content']
    : preset?.preferredChannels ?? [];

  const plannedIds = strategy.selectedFeatures.map((f) => f.featureId);
  const activeFeatureIds = usePlannedForPreview
    ? plannedIds
    : strategy.deliveredFeatureIds.filter((id) => plannedIds.includes(id));
  const activeSet = new Set<CoreFeatureId>(activeFeatureIds);

  // 1. Delivery Completeness (0..100)
  const weightedPlanned = strategy.selectedFeatures.reduce(
    (s, f) => s + (f.priority === 'core' ? 1.0 : f.priority === 'supporting' ? 0.6 : 0.35),
    0
  );
  const weightedDelivered = strategy.selectedFeatures.reduce((s, f) => {
    if (!activeSet.has(f.featureId)) return s;
    return s + (f.priority === 'core' ? 1.0 : f.priority === 'supporting' ? 0.6 : 0.35);
  }, 0);
  const deliveryCompleteness =
    weightedPlanned > 0 ? Math.round((weightedDelivered / weightedPlanned) * 100) : 0;

  // 2. Audience–Feature Alignment (0..100)
  const deliveredNeedsEn: string[] = [];
  const deliveredNeedsVi: string[] = [];
  const unmetNeedsEn: string[] = [];
  const unmetNeedsVi: string[] = [];

  let alignmentScore = 40;
  if (preset) {
    let essentialHit = 0;
    for (const reqId of preset.essentialFeatureIds) {
      const f = CORE_FEATURE_BY_ID[reqId];
      if (activeSet.has(reqId)) {
        essentialHit += 1;
        deliveredNeedsEn.push(`${f.nameEn} (Essential)`);
        deliveredNeedsVi.push(`${f.nameVi} (Thiết yếu)`);
      } else {
        unmetNeedsEn.push(`Missing essential: ${f.nameEn}`);
        unmetNeedsVi.push(`Thiếu tính năng thiết yếu: ${f.nameVi}`);
      }
    }
    let affinityHit = 0;
    for (const affId of preset.highAffinityFeatureIds) {
      const f = CORE_FEATURE_BY_ID[affId];
      if (activeSet.has(affId)) {
        affinityHit += 1;
        deliveredNeedsEn.push(f.nameEn);
        deliveredNeedsVi.push(f.nameVi);
      }
    }
    const offTargetCount = activeFeatureIds.filter((id) => {
      const f = CORE_FEATURE_BY_ID[id];
      return f && !f.audienceAffinity.includes(preset.id);
    }).length;

    const essentialRatio =
      preset.essentialFeatureIds.length > 0
        ? essentialHit / preset.essentialFeatureIds.length
        : 1;
    const affinityRatio =
      preset.highAffinityFeatureIds.length > 0
        ? Math.min(1, affinityHit / 2)
        : 0.5;

    alignmentScore = Math.round(
      Math.max(
        8,
        Math.min(
          100,
          18 + essentialRatio * 54 + affinityRatio * 28 - offTargetCount * 6
        )
      )
    );
  } else {
    // Validated custom audience: reward concrete delivered features & focused pain-point coverage
    for (const id of activeFeatureIds) {
      const f = CORE_FEATURE_BY_ID[id];
      if (f) {
        deliveredNeedsEn.push(f.nameEn);
        deliveredNeedsVi.push(f.nameVi);
      }
    }
    if (activeFeatureIds.length === 0) {
      unmetNeedsEn.push('No features delivered yet');
      unmetNeedsVi.push('Chưa bàn giao tính năng nào');
    }
    alignmentScore = Math.round(
      Math.max(15, Math.min(92, 24 + Math.min(4, activeFeatureIds.length) * 17))
    );
  }

  // 3. Value Proposition Clarity (0..100) — focused Core (1..3 core) scores highest; unfocused bloat penalized
  const coreCount = strategy.selectedFeatures.filter((f) => f.priority === 'core').length;
  const totalCount = strategy.selectedFeatures.length;
  let valuePropClarity = 88;
  if (coreCount === 0) {
    valuePropClarity = 36;
    unmetNeedsEn.push('No Core feature prioritized');
    unmetNeedsVi.push('Chưa chọn Tính năng Cốt lõi ưu tiên');
  } else if (coreCount > MAX_CORE_FEATURES) {
    valuePropClarity = 54;
  } else if (totalCount > 6) {
    valuePropClarity = 68;
  } else if (coreCount >= 1 && coreCount <= 3 && totalCount >= 2 && totalCount <= 5) {
    valuePropClarity = 94;
  }
  if (!usePlannedForPreview && activeFeatureIds.length === 0) {
    valuePropClarity = Math.min(valuePropClarity, 25);
  }

  // 4. Pricing Fit vs Audience Willingness-to-Pay (0..100)
  let pricingFit = 85;
  const safePrice = Math.max(0, pricingUsd);
  if (safePrice === 0) {
    pricingFit = priceSensitivity === 'high' ? 96 : 80;
  } else if (safePrice <= wtpMaxUsd) {
    const sweetSpot = Math.max(wtpMinUsd, wtpMaxUsd * 0.72);
    const dist = Math.abs(safePrice - sweetSpot) / Math.max(6, wtpMaxUsd);
    pricingFit = Math.round(Math.max(72, Math.min(100, 98 - dist * 22)));
  } else {
    const overRatio = (safePrice - wtpMaxUsd) / Math.max(5, wtpMaxUsd);
    const sensitivityPenalty =
      priceSensitivity === 'high' ? 68 : priceSensitivity === 'medium' ? 46 : 26;
    pricingFit = Math.round(Math.max(10, 82 - overRatio * sensitivityPenalty));
    if (pricingFit < 60) {
      unmetNeedsEn.push(
        `Price ($${safePrice}/mo) exceeds ${preset?.nameEn ?? 'audience'} comfort ceiling (~$${wtpMaxUsd}/mo)`
      );
      unmetNeedsVi.push(
        `Giá ($${safePrice}/th) vượt trần sẵn sàng chi của ${preset?.nameVi ?? 'khách hàng'} (~$${wtpMaxUsd}/th)`
      );
    }
  }

  // Composite PMF Score (0..100), weighted transparently + quality floor
  const qualityFactor = Math.max(0.75, Math.min(1.08, 0.75 + (qualityScore / 100) * 0.33));
  const rawScore =
    alignmentScore * 0.42 +
    pricingFit * 0.24 +
    valuePropClarity * 0.16 +
    deliveryCompleteness * 0.18;
  const score = Math.round(Math.max(0, Math.min(100, rawScore * qualityFactor)));

  const tier: PmfTier = score >= 74 ? 'strong' : score >= 48 ? 'moderate' : 'weak';

  // Concrete Gameplay Multipliers (applied ONLY from delivered features in live sim)
  const norm = (score - 55) / 45; // roughly -1.2 .. +1.0
  const visitorToSignupMult = Math.round(Math.max(0.62, Math.min(1.42, 1 + norm * 0.32)) * 100) / 100;
  const pricingAcceptanceMult =
    Math.round(Math.max(0.35, Math.min(1.32, 0.45 + (pricingFit / 100) * 0.85)) * 100) / 100;
  const signupToPaidMult =
    Math.round(
      Math.max(0.42, Math.min(1.55, (0.72 + (alignmentScore / 100) * 0.56) * pricingAcceptanceMult)) *
        100
    ) / 100;
  const retentionDailyDelta = Math.round(Math.max(-0.024, Math.min(0.014, norm * 0.015)) * 10000) / 10000;
  const ratingBias = Math.round(Math.max(-0.85, Math.min(0.45, norm * 0.5)) * 100) / 100;

  // Channel effectiveness multipliers
  const channelMultipliers: Record<string, number> = {};
  const allChannels = [
    'mkt_community',
    'mkt_content',
    'mkt_seo',
    'mkt_social_ads',
    'mkt_search_ads',
    'mkt_producthunt',
    'mkt_email',
    'mkt_b2b_outreach',
    'mkt_viral_reel',
    'mkt_creator_review',
  ];
  for (const ch of allChannels) {
    const isPreferred = preferredChannels.includes(ch);
    const baseChannelMult = isPreferred ? 1.24 : 0.84;
    const pmfTilt = 0.86 + (score / 100) * 0.28;
    channelMultipliers[ch] = Math.round(baseChannelMult * pmfTilt * 100) / 100;
  }

  // Contextual Customer Feedback Themes
  const feedbackThemesEn: string[] = [];
  const feedbackThemesVi: string[] = [];
  if (tier === 'strong') {
    feedbackThemesEn.push('Customers praise how cleanly the core features fit their daily workflow.');
    feedbackThemesVi.push('Khách hàng khen các tính năng cốt lõi giải quyết đúng nỗi đau hàng ngày.');
  }
  if (pricingFit < 55) {
    feedbackThemesEn.push('Users say the subscription price feels too steep for their budget.');
    feedbackThemesVi.push('Người dùng phàn nàn mức giá thuê bao quá cao so với ngân sách của họ.');
  }
  if (alignmentScore < 55 && preset) {
    feedbackThemesEn.push(
      `${preset.nameEn} are asking for missing table-stakes capabilities (${preset.essentialFeatureIds
        .filter((id) => !activeSet.has(id))
        .map((id) => CORE_FEATURE_BY_ID[id].nameEn)
        .join(', ') || 'core workflow'}).`
    );
    feedbackThemesVi.push(
      `Nhóm ${preset.nameVi} góp ý sản phẩm còn thiếu tính năng thiết yếu (${preset.essentialFeatureIds
        .filter((id) => !activeSet.has(id))
        .map((id) => CORE_FEATURE_BY_ID[id].nameVi)
        .join(', ') || 'luồng chính'}).`
    );
  }
  if (!usePlannedForPreview && deliveryCompleteness < 85) {
    feedbackThemesEn.push('Some promised roadmap features have not been delivered yet.');
    feedbackThemesVi.push('Một số tính năng cốt lõi trong kế hoạch chưa được hoàn thiện.');
  }

  const audienceLabelEn = isCustom
    ? strategy.customAudience?.name || 'Custom Audience'
    : preset?.nameEn ?? 'Target Audience';
  const audienceLabelVi = isCustom
    ? strategy.customAudience?.name || 'Đối tượng Tùy chỉnh'
    : preset?.nameVi ?? 'Đối tượng Mục tiêu';

  const summaryEn =
    tier === 'strong'
      ? `Strong PMF (${score}/100) for ${audienceLabelEn}: high conversion & organic word-of-mouth.`
      : tier === 'moderate'
      ? `Moderate PMF (${score}/100) for ${audienceLabelEn}: workable traction, room to tighten features or pricing.`
      : `Weak PMF (${score}/100) for ${audienceLabelEn}: conversion & retention drag until missing needs or pricing mismatch are fixed.`;

  const summaryVi =
    tier === 'strong'
      ? `PMF Mạnh (${score}/100) với ${audienceLabelVi}: chuyển đổi tốt, giữ chân cao & truyền miệng tích cực.`
      : tier === 'moderate'
      ? `PMF Trung bình (${score}/100) với ${audienceLabelVi}: có lực kéo ổn nhưng vẫn nên tối ưu tính năng hoặc giá.`
      : `PMF Yếu (${score}/100) với ${audienceLabelVi}: tỷ lệ chuyển đổi và giữ chân bị kéo giảm do lệch tính năng hoặc giá.`;

  return {
    configured: true,
    score,
    tier,
    factors: {
      audienceFeatureAlignment: alignmentScore,
      valuePropClarity,
      pricingFit,
      deliveryCompleteness,
    },
    visitorToSignupMult,
    signupToPaidMult,
    pricingAcceptanceMult,
    retentionDailyDelta,
    ratingBias,
    channelMultipliers,
    deliveredNeedsEn,
    deliveredNeedsVi,
    unmetNeedsEn,
    unmetNeedsVi,
    feedbackThemesEn,
    feedbackThemesVi,
    summaryEn,
    summaryVi,
  };
}
