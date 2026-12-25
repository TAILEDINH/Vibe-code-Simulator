import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import type { TaskCategory } from '../ai/types';

export type StudioIdeaCategory =
  | 'website'
  | 'mobile_app'
  | 'desktop_software'
  | 'game'
  | 'automation_tool'
  | 'marketing_campaign'
  | 'content_system'
  | 'research_product'
  | 'data_analysis'
  | 'digital_product';

export interface DesignDirectionOption {
  id: string;
  label: string;
  labelEn: string;
  summary: string;
  summaryEn: string;
  qualityDelta: number;
  uxDelta: number;
}

export interface StudioIdeaTemplate {
  id: string;
  title: string;
  titleEn: string;
  category: StudioIdeaCategory;
  taskCategory: TaskCategory;
  concept: string;
  conceptEn: string;
  targetAudience: string;
  targetAudienceEn: string;
  mainProblem: string;
  mainProblemEn: string;
  complexity: 1 | 2 | 3;
  baseReward: number;
  estimatedHours: number;
  estimatedTokens: number;
  requiredCapabilities: string[];
  requiredReputation: number;
  defaultFeatures: string[];
  defaultFeaturesEn: string[];
  designDirections: DesignDirectionOption[];
}

export interface LocalizedDesignDirection {
  id: string;
  label: string;
  summary: string;
  qualityDelta: number;
  uxDelta: number;
}

export interface LocalizedIdeaTemplate {
  id: string;
  title: string;
  concept: string;
  targetAudience: string;
  mainProblem: string;
  defaultFeatures: string[];
  designDirections: LocalizedDesignDirection[];
}

export function getLocalizedDesignDirection(
  dir: DesignDirectionOption,
  locale: Locale
): LocalizedDesignDirection {
  const isVi = isVietnameseLocale(locale);
  return {
    id: dir.id,
    label: isVi ? dir.label : dir.labelEn,
    summary: isVi ? dir.summary : dir.summaryEn,
    qualityDelta: dir.qualityDelta,
    uxDelta: dir.uxDelta,
  };
}

export function getLocalizedIdeaTemplate(
  template: StudioIdeaTemplate,
  locale: Locale
): LocalizedIdeaTemplate {
  const isVi = isVietnameseLocale(locale);
  return {
    id: template.id,
    title: isVi ? template.title : template.titleEn,
    concept: isVi ? template.concept : template.conceptEn,
    targetAudience: isVi ? template.targetAudience : template.targetAudienceEn,
    mainProblem: isVi ? template.mainProblem : template.mainProblemEn,
    defaultFeatures: isVi ? template.defaultFeatures : template.defaultFeaturesEn,
    designDirections: template.designDirections.map((dir) =>
      getLocalizedDesignDirection(dir, locale)
    ),
  };
}

export const STUDIO_IDEA_CATALOG: StudioIdeaTemplate[] = [
  {
    id: 'idea_small_biz_website',
    title: 'Phát triển Website Doanh nghiệp Nhỏ',
    titleEn: 'Small Business Service Website',
    category: 'website',
    taskCategory: 'coding',
    concept: 'Trang giới thiệu dịch vụ kèm đặt lịch, bảng giá minh bạch và tối ưu SEO địa phương.',
    conceptEn: 'Service showcase site with online booking, transparent pricing, and local SEO optimization.',
    targetAudience: 'Chủ cửa hàng, phòng khám, studio dịch vụ địa phương',
    targetAudienceEn: 'Local shop owners, clinics, and independent service studios',
    mainProblem: 'Khách hàng khó tìm thông tin dịch vụ và không thể đặt lịch trực tuyến nhanh.',
    mainProblemEn: 'Customers struggle to find service details and cannot book appointments online quickly.',
    complexity: 1,
    baseReward: 380,
    estimatedHours: 6,
    estimatedTokens: 18_000,
    requiredCapabilities: ['coding', 'writing'],
    requiredReputation: 0,
    defaultFeatures: ['Trang chủ chuyển đổi cao', 'Form đặt lịch & báo giá', 'Tương thích di động'],
    defaultFeaturesEn: ['High-conversion landing page', 'Booking & quote request form', 'Mobile-responsive layout'],
    designDirections: [
      {
        id: 'dir_warm_trust',
        label: 'Ấm áp & Tin cậy',
        labelEn: 'Warm & Trustworthy',
        summary: 'Tông kem-gỗ, ảnh thực tế, CTA rõ ràng.',
        summaryEn: 'Warm natural tones, authentic photography, and clear calls to action.',
        qualityDelta: 5,
        uxDelta: 6,
      },
      {
        id: 'dir_modern_saas',
        label: 'Tối giản Hiện đại',
        labelEn: 'Modern Minimalist',
        summary: 'Lưới sạch sẽ, tương phản cao, tốc độ tải cực nhanh.',
        summaryEn: 'Clean grid layout, sharp contrast, and ultra-fast page load.',
        qualityDelta: 6,
        uxDelta: 4,
      },
      {
        id: 'dir_editorial',
        label: 'Kể chuyện Thương hiệu',
        labelEn: 'Brand Storytelling',
        summary: 'Typography nổi bật, case study khách hàng.',
        summaryEn: 'Expressive typography paired with customer case studies.',
        qualityDelta: 4,
        uxDelta: 7,
      },
    ],
  },
  {
    id: 'idea_booking_mobile_app',
    title: 'Ứng dụng Đặt lịch & Chăm sóc Khách hàng Mobile',
    titleEn: 'Mobile Booking & Loyalty App',
    category: 'mobile_app',
    taskCategory: 'coding',
    concept: 'App đa nền tảng giúp nhắc lịch hẹn, tích điểm thành viên và chat hỗ trợ tự động.',
    conceptEn: 'Cross-platform mobile app for appointment reminders, member loyalty points, and automated support chat.',
    targetAudience: 'Chuỗi salon, nha khoa và trung tâm thể thao',
    targetAudienceEn: 'Salon chains, dental clinics, and fitness studios',
    mainProblem: 'Tỷ lệ khách bỏ hẹn cao vì thiếu nhắc lịch tự động và theo dõi lịch sử.',
    mainProblemEn: 'High no-show rates caused by missing automated reminders and visit history tracking.',
    complexity: 2,
    baseReward: 620,
    estimatedHours: 10,
    estimatedTokens: 32_000,
    requiredCapabilities: ['coding', 'reasoning'],
    requiredReputation: 2,
    defaultFeatures: ['Đặt lịch 3 chạm', 'Thông báo nhắc hẹn', 'Thẻ thành viên QR'],
    defaultFeaturesEn: ['3-tap appointment booking', 'Automated reminder alerts', 'QR membership card'],
    designDirections: [
      {
        id: 'dir_mobile_calm',
        label: 'Thẻ Bo Tròn Thân thiện',
        labelEn: 'Friendly Rounded Cards',
        summary: 'Thao tác 1 tay, màu dịu mắt.',
        summaryEn: 'One-handed ergonomics with soft, calming colors.',
        qualityDelta: 5,
        uxDelta: 7,
      },
      {
        id: 'dir_mobile_bold',
        label: 'Năng động Tương phản Cao',
        labelEn: 'Bold High-Contrast',
        summary: 'Nút hành động nổi bật, badge trạng thái rõ.',
        summaryEn: 'Prominent primary actions with crisp status indicators.',
        qualityDelta: 6,
        uxDelta: 5,
      },
      {
        id: 'dir_mobile_compact',
        label: 'Tối ưu Tốc độ Nhập liệu',
        labelEn: 'Speed-First Utility',
        summary: 'Ít bước chuyển màn hình, lọc nhanh.',
        summaryEn: 'Minimal screen transitions and instant quick filtering.',
        qualityDelta: 7,
        uxDelta: 4,
      },
    ],
  },
  {
    id: 'idea_desktop_notes_vault',
    title: 'Công cụ Quản lý Tri thức Desktop Offline',
    titleEn: 'Offline Desktop Knowledge Vault',
    category: 'desktop_software',
    taskCategory: 'coding',
    concept: 'Ứng dụng ghi chú Markdown tốc độ cao lưu cục bộ kèm tìm kiếm ngữ nghĩa.',
    conceptEn: 'Local-first Markdown note-taking desktop app with instant full-text and semantic search.',
    targetAudience: 'Kỹ sư phần mềm, nhà nghiên cứu và sinh viên',
    targetAudienceEn: 'Software engineers, researchers, and university students',
    mainProblem: 'Tài liệu phân mảnh nhiều thư mục, tìm kiếm chậm khi làm việc ngoại tuyến.',
    mainProblemEn: 'Notes are scattered across folders and slow to search when working offline.',
    complexity: 2,
    baseReward: 580,
    estimatedHours: 9,
    estimatedTokens: 28_000,
    requiredCapabilities: ['coding', 'reasoning'],
    requiredReputation: 2,
    defaultFeatures: ['Trình soạn Markdown tức thì', 'Tìm kiếm toàn văn', 'Liên kết hai chiều'],
    defaultFeaturesEn: ['Instant Markdown editor', 'Full-text offline search', 'Bidirectional backlinks'],
    designDirections: [
      {
        id: 'dir_zen_editor',
        label: 'Tập trung Tuyệt đối (Zen)',
        labelEn: 'Distraction-Free Zen',
        summary: 'Thanh công cụ ẩn gọn, ưu tiên nội dung.',
        summaryEn: 'Collapsible toolbars that keep focus strictly on writing.',
        qualityDelta: 6,
        uxDelta: 6,
      },
      {
        id: 'dir_ide_pane',
        label: 'Đa khung Giống IDE',
        labelEn: 'IDE Multi-Pane Workspace',
        summary: 'Cây thư mục, xem trước song song, phím tắt.',
        summaryEn: 'File tree, split live preview, and keyboard-first shortcuts.',
        qualityDelta: 7,
        uxDelta: 5,
      },
      {
        id: 'dir_warm_paper',
        label: 'Giấy Ấm Thư viện',
        labelEn: 'Warm Library Paper',
        summary: 'Tương phản dịu cho phiên đọc dài.',
        summaryEn: 'Gentle low-glare contrast tuned for long reading sessions.',
        qualityDelta: 4,
        uxDelta: 7,
      },
    ],
  },
  {
    id: 'idea_cozy_cafe_sim',
    title: 'Game Mô phỏng Quán Cà Phê Cozy',
    titleEn: 'Cozy Café Management Sim',
    category: 'game',
    taskCategory: 'vision',
    concept: 'Game quản lý quán cà phê nhỏ phong cách low-poly với nhân vật pha chế dễ thương.',
    conceptEn: 'Low-poly café management game featuring charming baristas and relaxing upgrade loops.',
    targetAudience: 'Người chơi game giải trí nhẹ và sáng tạo không gian',
    targetAudienceEn: 'Casual sim players and cozy interior decoration fans',
    mainProblem: 'Thiếu các game quản lý ngắn gọn, ấm áp có vòng lặp nâng cấp cân bằng.',
    mainProblemEn: 'Few bite-sized, relaxing management sims offer a well-paced progression loop.',
    complexity: 2,
    baseReward: 690,
    estimatedHours: 11,
    estimatedTokens: 34_000,
    requiredCapabilities: ['coding', 'vision', 'writing'],
    requiredReputation: 3,
    defaultFeatures: ['Pha chế theo đơn', 'Trang trí bàn ghế', 'Hệ thống khách quen'],
    defaultFeaturesEn: ['Made-to-order brewing', 'Furniture & café decor', 'Regular customer stories'],
    designDirections: [
      {
        id: 'dir_pastel_wood',
        label: 'Gỗ Ấm & Pastel',
        labelEn: 'Warm Wood & Pastel',
        summary: 'Ánh nắng buổi sáng, bo góc mềm.',
        summaryEn: 'Morning sunlight palette with soft rounded silhouettes.',
        qualityDelta: 6,
        uxDelta: 8,
      },
      {
        id: 'dir_isometric_crisp',
        label: 'Isometric Sắc nét',
        labelEn: 'Crisp Isometric Diorama',
        summary: 'HUD nhỏ gọn để lộ toàn cảnh 3D.',
        summaryEn: 'Minimal HUD framing a crisp unobstructed isometric view.',
        qualityDelta: 7,
        uxDelta: 6,
      },
      {
        id: 'dir_story_cozy',
        label: 'Thư tay Kể chuyện',
        labelEn: 'Handwritten Storybook',
        summary: 'Nhật ký quán & hội thoại khách hàng.',
        summaryEn: 'Illustrated café journal with warm customer dialogue.',
        qualityDelta: 5,
        uxDelta: 7,
      },
    ],
  },
  {
    id: 'idea_marketing_automation',
    title: 'Công cụ Tự động hóa Quy trình Marketing',
    titleEn: 'Marketing Workflow Automation Suite',
    category: 'automation_tool',
    taskCategory: 'coding',
    concept: 'Pipeline phân loại lead, soạn chuỗi email cá nhân hóa và theo dõi chuyển đổi.',
    conceptEn: 'Automated pipeline for lead scoring, personalized email sequences, and conversion tracking.',
    targetAudience: 'Đội ngũ Growth tại startup SaaS B2B',
    targetAudienceEn: 'Growth teams at B2B SaaS startups',
    mainProblem: 'Nhân sự tốn hàng giờ phân loại khách tiềm năng và gửi tin thủ công.',
    mainProblemEn: 'Teams waste hours manually qualifying leads and sending repetitive outreach.',
    complexity: 2,
    baseReward: 640,
    estimatedHours: 9,
    estimatedTokens: 30_000,
    requiredCapabilities: ['coding', 'reasoning', 'writing'],
    requiredReputation: 2,
    defaultFeatures: ['Bộ lọc quy tắc Lead', 'Mẫu chuỗi Email A/B', 'Nhật ký gửi an toàn'],
    defaultFeaturesEn: ['Rule-based lead routing', 'A/B email sequence templates', 'Safe delivery audit log'],
    designDirections: [
      {
        id: 'dir_flow_canvas',
        label: 'Bảng Luồng Trực quan',
        labelEn: 'Visual Flow Canvas',
        summary: 'Các bước Kích hoạt → Hành động rõ ràng.',
        summaryEn: 'Clear node-based Trigger → Action workflow steps.',
        qualityDelta: 7,
        uxDelta: 6,
      },
      {
        id: 'dir_operator_table',
        label: 'Bảng Điều hành Gọn',
        labelEn: 'Compact Operator Table',
        summary: 'Tối ưu kiểm tra hàng loạt trước khi gửi.',
        summaryEn: 'Built for fast bulk review and verification before launch.',
        qualityDelta: 6,
        uxDelta: 5,
      },
      {
        id: 'dir_guided_wizard',
        label: 'Trợ lý 3 Bước',
        labelEn: 'Guided 3-Step Wizard',
        summary: 'Dễ dùng cho marketer không rành kỹ thuật.',
        summaryEn: 'Approachable guided setup for non-technical marketers.',
        qualityDelta: 5,
        uxDelta: 7,
      },
    ],
  },
  {
    id: 'idea_b2b_launch_campaign',
    title: 'Chiến dịch Ra mắt Sản phẩm B2B Đa kênh',
    titleEn: 'Omnichannel B2B Launch Campaign',
    category: 'marketing_campaign',
    taskCategory: 'marketing',
    concept: 'Gói chiến dịch gồm định vị thông điệp, landing copy, kịch bản outreach và lịch đăng.',
    conceptEn: 'End-to-end launch kit covering positioning, landing copy, outreach scripts, and publishing schedule.',
    targetAudience: 'Nhà sáng lập startup sắp ra mắt bản v1.0',
    targetAudienceEn: 'Startup founders preparing for a v1.0 product launch',
    mainProblem: 'Sản phẩm tốt nhưng ra mắt không có thông điệp rõ ràng nên không có khách dùng thử.',
    mainProblemEn: 'Strong products launch without sharp messaging and fail to attract early trials.',
    complexity: 1,
    baseReward: 420,
    estimatedHours: 6,
    estimatedTokens: 20_000,
    requiredCapabilities: ['writing', 'research'],
    requiredReputation: 0,
    defaultFeatures: ['Tài liệu định vị ICP', 'Chuỗi 5 email lạnh', 'Bộ bài đăng cộng đồng'],
    defaultFeaturesEn: ['ICP positioning brief', '5-part cold outreach sequence', 'Community launch post kit'],
    designDirections: [
      {
        id: 'dir_proof_first',
        label: 'Lấy Số liệu Dẫn dắt',
        labelEn: 'Proof & ROI First',
        summary: 'Nhấn mạnh case study & ROI cụ thể.',
        summaryEn: 'Leads with concrete benchmarks, case studies, and ROI.',
        qualityDelta: 7,
        uxDelta: 5,
      },
      {
        id: 'dir_founder_story',
        label: 'Góc nhìn Nhà sáng lập',
        labelEn: 'Founder Narrative',
        summary: 'Chân thực, gần gũi với cộng đồng Indie.',
        summaryEn: 'Authentic behind-the-scenes voice tailored for indie communities.',
        qualityDelta: 5,
        uxDelta: 7,
      },
      {
        id: 'dir_problem_agitate',
        label: 'Giải quyết Điểm đau Trực diện',
        labelEn: 'Direct Pain-Point Hook',
        summary: 'Thông điệp ngắn, đánh thẳng vấn đề.',
        summaryEn: 'Punchy copy that targets the core customer pain immediately.',
        qualityDelta: 6,
        uxDelta: 6,
      },
    ],
  },
  {
    id: 'idea_content_prod_system',
    title: 'Hệ thống Sản xuất Nội dung Đa nền tảng',
    titleEn: 'Multi-Platform Content Production System',
    category: 'content_system',
    taskCategory: 'writing',
    concept: 'Quy trình chuyển 1 bài nghiên cứu gốc thành bài blog, bản tin email và kịch bản ngắn.',
    conceptEn: 'Editorial pipeline turning one core research piece into blog posts, newsletters, and short scripts.',
    targetAudience: 'Đội nội dung và nhà sáng tạo chuyên môn',
    targetAudienceEn: 'Content teams and subject-matter creators',
    mainProblem: 'Chất lượng bài viết giảm mạnh khi phải tái xuất bản thủ công sang nhiều kênh.',
    mainProblemEn: 'Content quality drops sharply when manually repurposing articles across channels.',
    complexity: 1,
    baseReward: 440,
    estimatedHours: 7,
    estimatedTokens: 22_000,
    requiredCapabilities: ['writing', 'research'],
    requiredReputation: 1,
    defaultFeatures: ['Chuẩn hóa Giọng văn', 'Biến thể 4 kênh', 'Checklist kiểm chứng sự thật'],
    defaultFeaturesEn: ['Brand voice guidelines', '4-channel format variants', 'Fact-check verification list'],
    designDirections: [
      {
        id: 'dir_editorial_hub',
        label: 'Tòa soạn Tinh gọn',
        labelEn: 'Lean Editorial Newsroom',
        summary: 'Luồng Nháp → Biên tập → Xuất bản.',
        summaryEn: 'Structured Draft → Edit → Publish workflow.',
        qualityDelta: 6,
        uxDelta: 6,
      },
      {
        id: 'dir_creator_cards',
        label: 'Thẻ Kênh Song song',
        labelEn: 'Side-by-Side Channel Cards',
        summary: 'Xem trước từng định dạng cạnh nhau.',
        summaryEn: 'Preview every channel adaptation side by side.',
        qualityDelta: 5,
        uxDelta: 7,
      },
      {
        id: 'dir_brand_guard',
        label: 'Kiểm soát Giọng thương hiệu',
        labelEn: 'Strict Brand Guardrails',
        summary: 'Ưu tiên nhất quán thuật ngữ.',
        summaryEn: 'Prioritizes terminology and tone consistency at scale.',
        qualityDelta: 7,
        uxDelta: 4,
      },
    ],
  },
  {
    id: 'idea_ai_market_research',
    title: 'Báo cáo Nghiên cứu Thị trường AI Chuyên sâu',
    titleEn: 'Deep-Dive AI Market Intelligence Report',
    category: 'research_product',
    taskCategory: 'research',
    concept: 'Tổng hợp hệ sinh thái nhà cung cấp, router, mô hình định giá và cơ hội ngách B2B.',
    conceptEn: 'Comprehensive analysis of AI providers, routing layers, pricing models, and B2B niche opportunities.',
    targetAudience: 'Giám đốc sản phẩm & đội chiến lược công nghệ',
    targetAudienceEn: 'Product leaders and technology strategy teams',
    mainProblem: 'Thông tin mô hình & giá thay đổi liên tục, dễ nhầm lẫn chính sách các hãng.',
    mainProblemEn: 'Model specs and pricing shift weekly, making vendor comparisons hard to keep accurate.',
    complexity: 2,
    baseReward: 560,
    estimatedHours: 8,
    estimatedTokens: 28_000,
    requiredCapabilities: ['research', 'reasoning'],
    requiredReputation: 1,
    defaultFeatures: ['Ma trận nhà cung cấp & giá', 'Phân tích Router & Hạn mức', 'Khuyến nghị lộ trình Q3–Q4'],
    defaultFeaturesEn: ['Provider & pricing matrix', 'Router & quota benchmark', 'Q3–Q4 roadmap recommendations'],
    designDirections: [
      {
        id: 'dir_exec_brief',
        label: 'Tóm tắt Điều hành (Executive)',
        labelEn: 'Executive Summary Brief',
        summary: 'Bảng so sánh, kết luận rõ nguồn.',
        summaryEn: 'Comparison tables with clear sourced takeaways.',
        qualityDelta: 7,
        uxDelta: 6,
      },
      {
        id: 'dir_deep_matrix',
        label: 'Ma trận Kỹ thuật Chuyên sâu',
        labelEn: 'Technical Spec Matrix',
        summary: 'Chi tiết context, RPM/TPM & fallback.',
        summaryEn: 'Detailed context windows, RPM/TPM limits, and failover profiles.',
        qualityDelta: 8,
        uxDelta: 4,
      },
      {
        id: 'dir_visual_deck',
        label: 'Báo cáo Trực quan Hóa',
        labelEn: 'Visual Insights Deck',
        summary: 'Ưu tiên biểu đồ & callout nổi bật.',
        summaryEn: 'Chart-first presentation with high-impact metric callouts.',
        qualityDelta: 5,
        uxDelta: 7,
      },
    ],
  },
  {
    id: 'idea_retention_analytics',
    title: 'Bảng Phân tích Dữ liệu Giữ chân Khách hàng',
    titleEn: 'Customer Retention & Cohort Analytics',
    category: 'data_analysis',
    taskCategory: 'reasoning',
    concept: 'Phân tích cohort người dùng, điểm rơi onboarding và gợi ý cải tiến giữ chân 30 ngày.',
    conceptEn: 'User cohort diagnostics, onboarding drop-off mapping, and actionable 30-day retention experiments.',
    targetAudience: 'Product Manager tại công ty SaaS vừa và nhỏ',
    targetAudienceEn: 'Product managers at growing SMB SaaS companies',
    mainProblem: 'Khách đăng ký mới nhưng rời bỏ trong 7 ngày đầu mà không rõ nguyên nhân.',
    mainProblemEn: 'New sign-ups churn within the first 7 days with no clear visibility into root causes.',
    complexity: 3,
    baseReward: 840,
    estimatedHours: 12,
    estimatedTokens: 40_000,
    requiredCapabilities: ['reasoning', 'coding', 'research'],
    requiredReputation: 4,
    defaultFeatures: ['Bảng Cohort D1–D30', 'Phát hiện điểm nghẽn phễu', 'Báo cáo thử nghiệm đề xuất'],
    defaultFeaturesEn: ['D1–D30 cohort retention matrix', 'Funnel drop-off detector', 'Prioritized experiment backlog'],
    designDirections: [
      {
        id: 'dir_kpi_focus',
        label: 'Tối giản KPI Trọng tâm',
        labelEn: 'Core KPI Focus',
        summary: '3 chỉ số sống còn nổi bật đầu trang.',
        summaryEn: 'Surfaces the 3 vital retention metrics right at the top.',
        qualityDelta: 7,
        uxDelta: 7,
      },
      {
        id: 'dir_analyst_drill',
        label: 'Khoan sâu Phân khúc',
        labelEn: 'Analyst Segment Drilldown',
        summary: 'Bộ lọc đa chiều & xuất CSV nhanh.',
        summaryEn: 'Multi-dimensional filters with instant CSV export.',
        qualityDelta: 8,
        uxDelta: 5,
      },
      {
        id: 'dir_alert_story',
        label: 'Cảnh báo Bất thường Thông minh',
        labelEn: 'Smart Anomaly Alerts',
        summary: 'Gắn cờ tụt giữ chân kèm giải thích.',
        summaryEn: 'Flags retention dips automatically with plain-English explanations.',
        qualityDelta: 6,
        uxDelta: 6,
      },
    ],
  },
  {
    id: 'idea_ui_kit_digital_product',
    title: 'Bộ Mẫu UI & Tài nguyên Số cho Startup',
    titleEn: 'Startup UI Kit & Digital Asset Pack',
    category: 'digital_product',
    taskCategory: 'writing',
    concept: 'Bộ component giao diện, token màu và hướng dẫn triển khai nhanh cho đội indie.',
    conceptEn: 'Production-ready UI components, design tokens, and copy-paste implementation guides for indie teams.',
    targetAudience: 'Lập trình viên độc lập & nhà thiết kế sản phẩm',
    targetAudienceEn: 'Indie developers and product designers',
    mainProblem: 'Mỗi dự án mới mất quá nhiều ngày dựng lại bộ nút, modal, bảng và form.',
    mainProblemEn: 'Every new project wastes days rebuilding buttons, modals, tables, and form controls from scratch.',
    complexity: 1,
    baseReward: 460,
    estimatedHours: 7,
    estimatedTokens: 21_000,
    requiredCapabilities: ['coding', 'writing', 'vision'],
    requiredReputation: 0,
    defaultFeatures: ['32 Component Chuẩn A11y', 'Chủ đề Sáng/Cozy', 'Tài liệu Copy-Paste'],
    defaultFeaturesEn: ['32 Accessible UI components', 'Light & dark theme tokens', 'Copy-paste usage docs'],
    designDirections: [
      {
        id: 'dir_cozy_studio',
        label: 'Cozy Studio Warmth',
        labelEn: 'Cozy Studio Warmth',
        summary: 'Bo góc mềm, viền nhẹ, dễ đọc.',
        summaryEn: 'Soft corners, subtle borders, and effortless readability.',
        qualityDelta: 6,
        uxDelta: 7,
      },
      {
        id: 'dir_sharp_system',
        label: 'Hệ thống Kỹ thuật Gọn',
        labelEn: 'Crisp Technical System',
        summary: 'Mật độ thông tin cao cho dashboard.',
        summaryEn: 'High information density engineered for complex dashboards.',
        qualityDelta: 7,
        uxDelta: 5,
      },
      {
        id: 'dir_playful_indie',
        label: 'Indie Sáng tạo',
        labelEn: 'Creative Indie Craft',
        summary: 'Nhấn màu ngọc & hổ phách thân thiện.',
        summaryEn: 'Friendly emerald and amber accents with tactile polish.',
        qualityDelta: 5,
        uxDelta: 7,
      },
    ],
  },
];
