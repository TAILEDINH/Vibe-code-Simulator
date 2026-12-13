import type { GuidedWalkthrough, WalkthroughId } from './types';

export const GUIDED_WALKTHROUGHS: GuidedWalkthrough[] = [
  {
    id: 'walkthrough_first_job',
    topicId: 'jobs_daily_life',
    titleEn: 'Your First Shift & Core HUD',
    titleVi: 'Ca làm Đầu tiên & Làm quen HUD',
    estimatedSec: 45,
    steps: [
      {
        id: 'fj_top_hud',
        targetSelector: '[data-testid="hud-top-bar"]',
        ensureWindow: null,
        titleEn: 'Read Your 3 Core Studio Indicators',
        titleVi: 'Đọc 3 Chỉ số Cốt lõi của Studio',
        instructionEn:
          'The top bar tracks Cash Balance, AI Capacity, and Personal Energy at a glance. Keep an eye on Energy when working shifts.',
        instructionVi:
          'Thanh trên cùng hiển thị nhanh Tiền mặt, Năng lực AI và Năng lượng cá nhân. Hãy chú ý Năng lượng khi làm ca.',
        tipEn: 'Click Cash anytime to open your Financial Ledger.',
        tipVi: 'Nhấn Tiền mặt bất cứ lúc nào để mở Sổ cái Tài chính.',
      },
      {
        id: 'fj_open_jobs',
        targetSelector: '[data-testid="nav-dock-work"]',
        ensureWindow: null,
        titleEn: 'Open the Jobs Panel',
        titleVi: 'Mở bảng Việc làm',
        instructionEn:
          'Click Jobs on the bottom navigation dock to view part-time shifts and freelance contracts that generate starting capital.',
        instructionVi:
          'Nhấn Việc làm ở thanh điều hướng dưới cùng để xem các ca bán thời gian và hợp đồng tự do giúp kiếm vốn khởi đầu.',
        advanceOnTargetClick: true,
      },
      {
        id: 'fj_time_sleep',
        targetSelector: '[data-testid="hud-time-cluster"]',
        ensureWindow: 'work',
        titleEn: 'Control Simulation Speed & Sleep',
        titleVi: 'Điều chỉnh Tốc độ & Ngủ hồi Năng lượng',
        instructionEn:
          'Use the bottom-right clock cluster to pause, speed up time (up to 4x), or click Sleep when your Energy gets low.',
        instructionVi:
          'Dùng cụm đồng hồ góc dưới phải để tạm dừng, tăng tốc thời gian (tới 4x) hoặc nhấn Ngủ khi Năng lượng xuống thấp.',
        tipEn: 'You can reopen this walkthrough anytime from the Guide button in the top bar.',
        tipVi: 'Bạn có thể mở lại hướng dẫn này bất cứ lúc nào từ nút Hướng dẫn trên thanh HUD.',
      },
    ],
  },
  {
    id: 'walkthrough_workshop_upgrade',
    topicId: 'workshops_upgrades',
    titleEn: 'Upgrade Studio, Hardware & Virtual Pods',
    titleVi: 'Nâng cấp Studio, Phần cứng & Cụm Ảo',
    estimatedSec: 45,
    steps: [
      {
        id: 'wu_open_studio',
        targetSelector: '[data-testid="nav-dock-studio"]',
        ensureWindow: null,
        titleEn: 'Open the Studio Command Window',
        titleVi: 'Mở Cửa sổ Quản lý Studio',
        instructionEn:
          'Click Studio in the bottom dock to manage Physical Space, Virtual Studio stages, Hardware Upgrades, and Server Hosting.',
        instructionVi:
          'Nhấn Studio ở thanh dưới cùng để quản lý Không gian Vật lý, các tầng Studio Ảo, Nâng cấp Phần cứng và Máy chủ.',
        advanceOnTargetClick: true,
      },
      {
        id: 'wu_review_studio_window',
        targetSelector: '[data-testid="window-guide-btn-workshops_upgrades"]',
        ensureWindow: 'studio',
        titleEn: 'Contextual Help Inside Every Panel',
        titleVi: 'Trợ giúp Ngữ cảnh ngay trong Từng Cửa sổ',
        instructionEn:
          'Every main window has a ? Guide button in its header that jumps directly to the matching operational guide.',
        instructionVi:
          'Mỗi cửa sổ chính đều có nút ? Hướng dẫn ở thanh tiêu đề, mở thẳng tới đúng mục hướng dẫn tương ứng.',
        tipEn: 'Upgrade QA and Workstation gear early to lift every future project score.',
        tipVi: 'Nâng cấp sớm Trạm QA và Máy làm việc để tăng chất lượng cho mọi dự án sau này.',
      },
      {
        id: 'wu_check_cash',
        targetSelector: '[data-testid="hud-balance-btn"]',
        ensureWindow: 'studio',
        titleEn: 'Balance Upgrades Against Cash Flow',
        titleVi: 'Cân đối Nâng cấp với Dòng tiền',
        instructionEn:
          'Before buying larger offices or server tiers, click Cash Balance to verify your recurring monthly costs stay sustainable.',
        instructionVi:
          'Trước khi mua văn phòng lớn hoặc gói máy chủ cao, nhấn Số dư Tiền mặt để chắc chắn định phí hằng tháng vẫn an toàn.',
      },
    ],
  },
  {
    id: 'walkthrough_create_product',
    topicId: 'product_development',
    titleEn: 'Start & Ship Your First AI Product',
    titleVi: 'Khởi tạo & Xuất xưởng Sản phẩm AI Đầu tiên',
    estimatedSec: 60,
    steps: [
      {
        id: 'cp_check_ai',
        targetSelector: '[data-testid="hud-ai-capacity-btn"]',
        ensureWindow: null,
        titleEn: 'Verify Your AI Capacity First',
        titleVi: 'Kiểm tra Năng lực AI trước khi Xây dựng',
        instructionEn:
          'Check the AI Capacity indicator in the top bar. If it shows No Plan or a red blocker, click it to activate or top up an AI account.',
        instructionVi:
          'Kiểm tra chỉ số Năng lực AI trên thanh trên cùng. Nếu hiển thị Chưa kích hoạt hoặc cảnh báo đỏ, hãy nhấn vào để mở hoặc nạp thêm.',
      },
      {
        id: 'cp_open_build',
        targetSelector: '[data-testid="nav-dock-development"]',
        ensureWindow: null,
        titleEn: 'Open Build (Product Pipeline)',
        titleVi: 'Mở Dự án (Dây chuyền Sản phẩm)',
        instructionEn:
          'Click Build on the bottom dock to start a new software project and watch it progress across 10 engineering stages.',
        instructionVi:
          'Nhấn Dự án ở thanh dưới cùng để khởi tạo dự án phần mềm mới và theo dõi tiến độ qua 10 giai đoạn kỹ thuật.',
        advanceOnTargetClick: true,
      },
      {
        id: 'cp_open_products',
        targetSelector: '[data-testid="nav-dock-products"]',
        ensureWindow: 'development',
        titleEn: 'Manage Live Releases in Products',
        titleVi: 'Quản lý Bản phát hành tại Sản phẩm',
        instructionEn:
          'Once a project finishes Delivery, click Products to inspect public star ratings, customer complaints, marketing, and v2.0 upgrades.',
        instructionVi:
          'Khi dự án hoàn tất Bàn giao, nhấn Sản phẩm để xem điểm đánh giá công khai, phàn nàn khách hàng, marketing và nâng cấp v2.0.',
      },
    ],
  },
  {
    id: 'walkthrough_ai_accounts',
    topicId: 'tokens_api_credit',
    titleEn: 'Manage AI Accounts, API Credits & Recovery',
    titleVi: 'Quản lý Tài khoản AI, Credit API & Khôi phục',
    estimatedSec: 50,
    steps: [
      {
        id: 'ai_hud_chip',
        targetSelector: '[data-testid="hud-ai-capacity-btn"]',
        ensureWindow: null,
        titleEn: 'Live AI Status & Blocker Indicator',
        titleVi: 'Chỉ báo Trạng thái & Chặn AI Trực tiếp',
        instructionEn:
          'Hover over AI Capacity to see 5h quota, weekly pool, prepaid credit, and monthly cap. Click it or AI & Ops to manage accounts.',
        instructionVi:
          'Di chuột vào Năng lực AI để xem hạn mức 5h, quỹ tuần, credit trả trước và trần tháng. Nhấn vào đây hoặc AI & Ops để quản lý.',
        advanceOnTargetClick: true,
      },
      {
        id: 'ai_dock_ops',
        targetSelector: '[data-testid="nav-dock-ai_agents"]',
        ensureWindow: 'ai_agents',
        titleEn: 'AI & Ops Control Center',
        titleVi: 'Trung tâm Điều phối AI & Ops',
        instructionEn:
          'Inside AI & Ops, configure Subscription accounts, Pay-As-You-Go API Prepaid Credit, Monthly Spending Caps, and Priority failover.',
        instructionVi:
          'Trong AI & Ops, cấu hình tài khoản Thuê bao, Credit API Trả trước, Trần chi tiêu tháng và thứ tự ưu tiên dự phòng.',
        tipEn: 'If a project pauses due to API credit or monthly cap, topping up or raising the cap resumes it automatically.',
        tipVi: 'Nếu dự án tạm dừng vì hết credit hoặc chạm trần tháng, nạp thêm hoặc tăng trần sẽ tự động chạy tiếp.',
      },
      {
        id: 'ai_academy_videos',
        targetSelector: '[data-testid="nav-dock-academy"]',
        ensureWindow: 'ai_agents',
        titleEn: 'Master Tokens & Routing in Academy',
        titleVi: 'Làm chủ Token & Định tuyến tại Học viện',
        instructionEn:
          'Visit Academy anytime for 6 interactive labs and 15 bilingual explainer videos covering Tokens, Context Windows, and Load Balancing.',
        instructionVi:
          'Ghé Học viện bất cứ lúc nào để trải nghiệm 6 phòng lab tương tác và 15 video giải thích song ngữ về Token, Context Window và Cân bằng tải.',
      },
    ],
  },
  {
    id: 'walkthrough_finance_business',
    topicId: 'finance_ledger',
    titleEn: 'Track Cash Flow, Reviews & Growth',
    titleVi: 'Theo dõi Dòng tiền, Đánh giá & Tăng trưởng',
    estimatedSec: 45,
    steps: [
      {
        id: 'fb_ledger',
        targetSelector: '[data-testid="hud-balance-btn"]',
        ensureWindow: null,
        titleEn: 'Inspect Your Financial Ledger',
        titleVi: 'Kiểm tra Sổ cái Tài chính',
        instructionEn:
          'Click Cash Balance in the top HUD to audit daily income, AI API bills, rent, server fees, and net studio profit.',
        instructionVi:
          'Nhấn Số dư Tiền mặt trên HUD để kiểm toán doanh thu hằng ngày, hóa đơn API AI, tiền thuê, phí máy chủ và lợi nhuận ròng.',
      },
      {
        id: 'fb_products',
        targetSelector: '[data-testid="nav-dock-products"]',
        ensureWindow: null,
        titleEn: 'Grow Revenue Inside Products',
        titleVi: 'Tăng doanh thu trong Sản phẩm',
        instructionEn:
          'Click Products to open Business & Marketing campaigns, check User Reviews, and turn customer feedback into higher-paying upgrades.',
        instructionVi:
          'Nhấn Sản phẩm để chạy chiến dịch Kinh doanh & Marketing, đọc Đánh giá Người dùng và biến phản hồi thành bản nâng cấp sinh lời cao.',
        advanceOnTargetClick: true,
      },
      {
        id: 'fb_guide_btn',
        targetSelector: '[data-testid="hud-guide-btn"]',
        ensureWindow: 'products',
        titleEn: 'Return to Guide Center Anytime',
        titleVi: 'Mở lại Trung tâm Hướng dẫn Mọi lúc',
        instructionEn:
          'Use the Guide button in the top-right bar whenever you want structured instructions, glossary videos, or another live walkthrough.',
        instructionVi:
          'Dùng nút Hướng dẫn ở góc trên phải bất cứ khi nào bạn cần tra cứu quy trình, xem video thuật ngữ hoặc chạy hướng dẫn trực tiếp.',
      },
    ],
  },
];

export const WALKTHROUGH_MAP: Record<WalkthroughId, GuidedWalkthrough> =
  GUIDED_WALKTHROUGHS.reduce((acc, wt) => {
    acc[wt.id] = wt;
    return acc;
  }, {} as Record<WalkthroughId, GuidedWalkthrough>);
