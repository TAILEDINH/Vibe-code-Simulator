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
  summary: string;
  qualityDelta: number;
  uxDelta: number;
}

export interface StudioIdeaTemplate {
  id: string;
  title: string;
  category: StudioIdeaCategory;
  taskCategory: TaskCategory;
  concept: string;
  targetAudience: string;
  mainProblem: string;
  complexity: 1 | 2 | 3;
  baseReward: number;
  estimatedHours: number;
  estimatedTokens: number;
  requiredCapabilities: string[];
  requiredReputation: number;
  defaultFeatures: string[];
  designDirections: DesignDirectionOption[];
}

export const STUDIO_IDEA_CATALOG: StudioIdeaTemplate[] = [
  {
    id: 'idea_small_biz_website',
    title: 'Phát triển Website Doanh nghiệp Nhỏ',
    category: 'website',
    taskCategory: 'coding',
    concept: 'Trang giới thiệu dịch vụ kèm đặt lịch, bảng giá minh bạch và tối ưu SEO địa phương.',
    targetAudience: 'Chủ cửa hàng, phòng khám, studio dịch vụ địa phương',
    mainProblem: 'Khách hàng khó tìm thông tin dịch vụ và không thể đặt lịch trực tuyến nhanh.',
    complexity: 1,
    baseReward: 380,
    estimatedHours: 6,
    estimatedTokens: 18_000,
    requiredCapabilities: ['coding', 'writing'],
    requiredReputation: 0,
    defaultFeatures: ['Trang chủ chuyển đổi cao', 'Form đặt lịch & báo giá', 'Tương thích di động'],
    designDirections: [
      { id: 'dir_warm_trust', label: 'Ấm áp & Tin cậy', summary: 'Tông kem-gỗ, ảnh thực tế, CTA rõ ràng.', qualityDelta: 5, uxDelta: 6 },
      { id: 'dir_modern_saas', label: 'Tối giản Hiện đại', summary: 'Lưới sạch sẽ, tương phản cao, tốc độ tải cực nhanh.', qualityDelta: 6, uxDelta: 4 },
      { id: 'dir_editorial', label: 'Kể chuyện Thương hiệu', summary: 'Typography nổi bật, case study khách hàng.', qualityDelta: 4, uxDelta: 7 },
    ],
  },
  {
    id: 'idea_booking_mobile_app',
    title: 'Ứng dụng Đặt lịch & Chăm sóc Khách hàng Mobile',
    category: 'mobile_app',
    taskCategory: 'coding',
    concept: 'App đa nền tảng giúp nhắc lịch hẹn, tích điểm thành viên và chat hỗ trợ tự động.',
    targetAudience: 'Chuỗi salon, nha khoa và trung tâm thể thao',
    mainProblem: 'Tỷ lệ khách bỏ hẹn cao vì thiếu nhắc lịch tự động và theo dõi lịch sử.',
    complexity: 2,
    baseReward: 620,
    estimatedHours: 10,
    estimatedTokens: 32_000,
    requiredCapabilities: ['coding', 'reasoning'],
    requiredReputation: 2,
    defaultFeatures: ['Đặt lịch 3 chạm', 'Thông báo nhắc hẹn', 'Thẻ thành viên QR'],
    designDirections: [
      { id: 'dir_mobile_calm', label: 'Thẻ Bo Tròn Thân thiện', summary: 'Thao tác 1 tay, màu dịu mắt.', qualityDelta: 5, uxDelta: 7 },
      { id: 'dir_mobile_bold', label: 'Năng động Tương phản Cao', summary: 'Nút hành động nổi bật, badge trạng thái rõ.', qualityDelta: 6, uxDelta: 5 },
      { id: 'dir_mobile_compact', label: 'Tối ưu Tốc độ Nhập liệu', summary: 'Ít bước chuyển màn hình, lọc nhanh.', qualityDelta: 7, uxDelta: 4 },
    ],
  },
  {
    id: 'idea_desktop_notes_vault',
    title: 'Công cụ Quản lý Tri thức Desktop Offline',
    category: 'desktop_software',
    taskCategory: 'coding',
    concept: 'Ứng dụng ghi chú Markdown tốc độ cao lưu cục bộ kèm tìm kiếm ngữ nghĩa.',
    targetAudience: 'Kỹ sư phần mềm, nhà nghiên cứu và sinh viên',
    mainProblem: 'Tài liệu phân mảnh nhiều thư mục, tìm kiếm chậm khi làm việc ngoại tuyến.',
    complexity: 2,
    baseReward: 580,
    estimatedHours: 9,
    estimatedTokens: 28_000,
    requiredCapabilities: ['coding', 'reasoning'],
    requiredReputation: 2,
    defaultFeatures: ['Trình soạn Markdown tức thì', 'Tìm kiếm toàn văn', 'Liên kết hai chiều'],
    designDirections: [
      { id: 'dir_zen_editor', label: 'Tập trung Tuyệt đối (Zen)', summary: 'Thanh công cụ ẩn gọn, ưu tiên nội dung.', qualityDelta: 6, uxDelta: 6 },
      { id: 'dir_ide_pane', label: 'Đa khung Giống IDE', summary: 'Cây thư mục, xem trước song song, phím tắt.', qualityDelta: 7, uxDelta: 5 },
      { id: 'dir_warm_paper', label: 'Giấy Ấm Thư viện', summary: 'Tương phản dịu cho phiên đọc dài.', qualityDelta: 4, uxDelta: 7 },
    ],
  },
  {
    id: 'idea_cozy_cafe_sim',
    title: 'Game Mô phỏng Quán Cà Phê Cozy',
    category: 'game',
    taskCategory: 'vision',
    concept: 'Game quản lý quán cà phê nhỏ phong cách low-poly với nhân vật pha chế dễ thương.',
    targetAudience: 'Người chơi game giải trí nhẹ và sáng tạo không gian',
    mainProblem: 'Thiếu các game quản lý ngắn gọn, ấm áp có vòng lặp nâng cấp cân bằng.',
    complexity: 2,
    baseReward: 690,
    estimatedHours: 11,
    estimatedTokens: 34_000,
    requiredCapabilities: ['coding', 'vision', 'writing'],
    requiredReputation: 3,
    defaultFeatures: ['Pha chế theo đơn', 'Trang trí bàn ghế', 'Hệ thống khách quen'],
    designDirections: [
      { id: 'dir_pastel_wood', label: 'Gỗ Ấm & Pastel', summary: 'Ánh nắng buổi sáng, bo góc mềm.', qualityDelta: 6, uxDelta: 8 },
      { id: 'dir_isometric_crisp', label: 'Isometric Sắc nét', summary: 'HUD nhỏ gọn để lộ toàn cảnh 3D.', qualityDelta: 7, uxDelta: 6 },
      { id: 'dir_story_cozy', label: 'Thư tay Kể chuyện', summary: 'Nhật ký quán & hội thoại khách hàng.', qualityDelta: 5, uxDelta: 7 },
    ],
  },
  {
    id: 'idea_marketing_automation',
    title: 'Công cụ Tự động hóa Quy trình Marketing',
    category: 'automation_tool',
    taskCategory: 'coding',
    concept: 'Pipeline phân loại lead, soạn chuỗi email cá nhân hóa và theo dõi chuyển đổi.',
    targetAudience: 'Đội ngũ Growth tại startup SaaS B2B',
    mainProblem: 'Nhân sự tốn hàng giờ phân loại khách tiềm năng và gửi tin thủ công.',
    complexity: 2,
    baseReward: 640,
    estimatedHours: 9,
    estimatedTokens: 30_000,
    requiredCapabilities: ['coding', 'reasoning', 'writing'],
    requiredReputation: 2,
    defaultFeatures: ['Bộ lọc quy tắc Lead', 'Mẫu chuỗi Email A/B', 'Nhật ký gửi an toàn'],
    designDirections: [
      { id: 'dir_flow_canvas', label: 'Bảng Luồng Trực quan', summary: 'Các bước Kích hoạt → Hành động rõ ràng.', qualityDelta: 7, uxDelta: 6 },
      { id: 'dir_operator_table', label: 'Bảng Điều hành Gọn', summary: 'Tối ưu kiểm tra hàng loạt trước khi gửi.', qualityDelta: 6, uxDelta: 5 },
      { id: 'dir_guided_wizard', label: 'Trợ lý 3 Bước', summary: 'Dễ dùng cho marketer không rành kỹ thuật.', qualityDelta: 5, uxDelta: 7 },
    ],
  },
  {
    id: 'idea_b2b_launch_campaign',
    title: 'Chiến dịch Ra mắt Sản phẩm B2B Đa kênh',
    category: 'marketing_campaign',
    taskCategory: 'marketing',
    concept: 'Gói chiến dịch gồm định vị thông điệp, landing copy, kịch bản outreach và lịch đăng.',
    targetAudience: 'Nhà sáng lập startup sắp ra mắt bản v1.0',
    mainProblem: 'Sản phẩm tốt nhưng ra mắt không có thông điệp rõ ràng nên không có khách dùng thử.',
    complexity: 1,
    baseReward: 420,
    estimatedHours: 6,
    estimatedTokens: 20_000,
    requiredCapabilities: ['writing', 'research'],
    requiredReputation: 0,
    defaultFeatures: ['Tài liệu định vị ICP', 'Chuỗi 5 email lạnh', 'Bộ bài đăng cộng đồng'],
    designDirections: [
      { id: 'dir_proof_first', label: 'Lấy Số liệu Dẫn dắt', summary: 'Nhấn mạnh case study & ROI cụ thể.', qualityDelta: 7, uxDelta: 5 },
      { id: 'dir_founder_story', label: 'Góc nhìn Nhà sáng lập', summary: 'Chân thực, gần gũi với cộng đồng Indie.', qualityDelta: 5, uxDelta: 7 },
      { id: 'dir_problem_agitate', label: 'Giải quyết Điểm đau Trực diện', summary: 'Thông điệp ngắn, đánh thẳng vấn đề.', qualityDelta: 6, uxDelta: 6 },
    ],
  },
  {
    id: 'idea_content_prod_system',
    title: 'Hệ thống Sản xuất Nội dung Đa nền tảng',
    category: 'content_system',
    taskCategory: 'writing',
    concept: 'Quy trình chuyển 1 bài nghiên cứu gốc thành bài blog, bản tin email và kịch bản ngắn.',
    targetAudience: 'Đội nội dung và nhà sáng tạo chuyên môn',
    mainProblem: 'Chất lượng bài viết giảm mạnh khi phải tái xuất bản thủ công sang nhiều kênh.',
    complexity: 1,
    baseReward: 440,
    estimatedHours: 7,
    estimatedTokens: 22_000,
    requiredCapabilities: ['writing', 'research'],
    requiredReputation: 1,
    defaultFeatures: ['Chuẩn hóa Giọng văn', 'Biến thể 4 kênh', 'Checklist kiểm chứng sự thật'],
    designDirections: [
      { id: 'dir_editorial_hub', label: 'Tòa soạn Tinh gọn', summary: 'Luồng Nháp → Biên tập → Xuất bản.', qualityDelta: 6, uxDelta: 6 },
      { id: 'dir_creator_cards', label: 'Thẻ Kênh Song song', summary: 'Xem trước từng định dạng cạnh nhau.', qualityDelta: 5, uxDelta: 7 },
      { id: 'dir_brand_guard', label: 'Kiểm soát Giọng thương hiệu', summary: 'Ưu tiên nhất quán thuật ngữ.', qualityDelta: 7, uxDelta: 4 },
    ],
  },
  {
    id: 'idea_ai_market_research',
    title: 'Báo cáo Nghiên cứu Thị trường AI Chuyên sâu',
    category: 'research_product',
    taskCategory: 'research',
    concept: 'Tổng hợp hệ sinh thái nhà cung cấp, router, mô hình định giá và cơ hội ngách B2B.',
    targetAudience: 'Giám đốc sản phẩm & đội chiến lược công nghệ',
    mainProblem: 'Thông tin mô hình & giá thay đổi liên tục, dễ nhầm lẫn chính sách các hãng.',
    complexity: 2,
    baseReward: 560,
    estimatedHours: 8,
    estimatedTokens: 28_000,
    requiredCapabilities: ['research', 'reasoning'],
    requiredReputation: 1,
    defaultFeatures: ['Ma trận nhà cung cấp & giá', 'Phân tích Router & Hạn mức', 'Khuyến nghị lộ trình Q3–Q4'],
    designDirections: [
      { id: 'dir_exec_brief', label: 'Tóm tắt Điều hành (Executive)', summary: 'Bảng so sánh, kết luận rõ nguồn.', qualityDelta: 7, uxDelta: 6 },
      { id: 'dir_deep_matrix', label: 'Ma trận Kỹ thuật Chuyên sâu', summary: 'Chi tiết context, RPM/TPM & fallback.', qualityDelta: 8, uxDelta: 4 },
      { id: 'dir_visual_deck', label: 'Báo cáo Trực quan Hóa', summary: 'Ưu tiên biểu đồ & callout nổi bật.', qualityDelta: 5, uxDelta: 7 },
    ],
  },
  {
    id: 'idea_retention_analytics',
    title: 'Bảng Phân tích Dữ liệu Giữ chân Khách hàng',
    category: 'data_analysis',
    taskCategory: 'reasoning',
    concept: 'Phân tích cohort người dùng, điểm rơi onboarding và gợi ý cải tiến giữ chân 30 ngày.',
    targetAudience: 'Product Manager tại công ty SaaS vừa và nhỏ',
    mainProblem: 'Khách đăng ký mới nhưng rời bỏ trong 7 ngày đầu mà không rõ nguyên nhân.',
    complexity: 3,
    baseReward: 840,
    estimatedHours: 12,
    estimatedTokens: 40_000,
    requiredCapabilities: ['reasoning', 'coding', 'research'],
    requiredReputation: 4,
    defaultFeatures: ['Bảng Cohort D1–D30', 'Phát hiện điểm nghẽn phễu', 'Báo cáo thử nghiệm đề xuất'],
    designDirections: [
      { id: 'dir_kpi_focus', label: 'Tối giản KPI Trọng tâm', summary: '3 chỉ số sống còn nổi bật đầu trang.', qualityDelta: 7, uxDelta: 7 },
      { id: 'dir_analyst_drill', label: 'Khoan sâu Phân khúc', summary: 'Bộ lọc đa chiều & xuất CSV nhanh.', qualityDelta: 8, uxDelta: 5 },
      { id: 'dir_alert_story', label: 'Cảnh báo Bất thường Thông minh', summary: 'Gắn cờ tụt giữ chân kèm giải thích.', qualityDelta: 6, uxDelta: 6 },
    ],
  },
  {
    id: 'idea_ui_kit_digital_product',
    title: 'Bộ Mẫu UI & Tài nguyên Số cho Startup',
    category: 'digital_product',
    taskCategory: 'writing',
    concept: 'Bộ component giao diện, token màu và hướng dẫn triển khai nhanh cho đội indie.',
    targetAudience: 'Lập trình viên độc lập & nhà thiết kế sản phẩm',
    mainProblem: 'Mỗi dự án mới mất quá nhiều ngày dựng lại bộ nút, modal, bảng và form.',
    complexity: 1,
    baseReward: 460,
    estimatedHours: 7,
    estimatedTokens: 21_000,
    requiredCapabilities: ['coding', 'writing', 'vision'],
    requiredReputation: 0,
    defaultFeatures: ['32 Component Chuẩn A11y', 'Chủ đề Sáng/Cozy', 'Tài liệu Copy-Paste'],
    designDirections: [
      { id: 'dir_cozy_studio', label: 'Cozy Studio Warmth', summary: 'Bo góc mềm, viền nhẹ, dễ đọc.', qualityDelta: 6, uxDelta: 7 },
      { id: 'dir_sharp_system', label: 'Hệ thống Kỹ thuật Gọn', summary: 'Mật độ thông tin cao cho dashboard.', qualityDelta: 7, uxDelta: 5 },
      { id: 'dir_playful_indie', label: 'Indie Sáng tạo', summary: 'Nhấn màu ngọc & hổ phách thân thiện.', qualityDelta: 5, uxDelta: 7 },
    ],
  },
];
