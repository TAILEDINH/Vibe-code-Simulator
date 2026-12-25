import type { WindowId } from '../../types/game';
import type { GuideProgressState, GuideTopic, GuideTopicId, WalkthroughId } from './types';

export const GUIDE_PROGRESS_STORAGE_KEY = 'aifs_guide_progress_v1';

export const GUIDE_TOPICS: GuideTopic[] = [
  {
    id: 'getting_started',
    categoryEn: 'Core Loop',
    categoryVi: 'Vòng lặp Cơ bản',
    titleEn: 'Getting Started & Core Loop',
    titleVi: 'Bắt đầu & Vòng lặp Trò chơi',
    summaryEn: 'Understand how daily jobs, studio upgrades, AI capacity, and product launches connect into a sustainable AI startup.',
    summaryVi: 'Hiểu cách việc làm hằng ngày, nâng cấp studio, năng lực AI và phát hành sản phẩm kết nối thành một công ty AI bền vững.',
    whatItDoesEn: 'Vibe Code Simulator models an entire journey from a solo freelancer working part-time shifts to an automated multi-agent AI product studio.',
    whatItDoesVi: 'Vibe Code Simulator mô phỏng trọn vẹn hành trình từ người làm tự do đi làm thêm cho tới studio sản phẩm AI đa tác tử tự động.',
    whyItMattersEn: 'Early cash flow funds your first AI plan and workshop upgrades, which unlock autonomous product development and recurring user revenue.',
    whyItMattersVi: 'Dòng tiền sớm giúp bạn mua gói AI đầu tiên và nâng cấp xưởng, từ đó mở khóa phát triển sản phẩm tự động và doanh thu định kỳ.',
    stepsEn: [
      'Take shifts in Jobs to earn starting cash while managing your personal energy.',
      'Activate an AI subscription or API account in AI & Ops so projects can run.',
      'Start your first software project in Build and deliver it to Products.',
      'Monitor cash flow in the Financial Ledger and reinvest profit into Studio upgrades and marketing.',
    ],
    stepsVi: [
      'Nhận ca làm trong Việc làm để kiếm vốn ban đầu và chú ý năng lượng cá nhân.',
      'Kích hoạt gói AI hoặc tài khoản API trong AI & Ops để các dự án có thể chạy.',
      'Khởi tạo dự án phần mềm đầu tiên trong Dự án và xuất xưởng sang Sản phẩm.',
      'Theo dõi dòng tiền ở Sổ cái Tài chính và tái đầu tư lợi nhuận vào nâng cấp Studio và marketing.',
    ],
    rulesEn: [
      'Personal Energy drops during manual work and restores when you rest or sleep via the clock panel.',
      'Projects progress continuously while simulation speed is active (0.5x to 4x) and AI capacity is available.',
      'Always keep an eye on the top HUD: Cash, AI Capacity, and Energy summarize studio health.',
    ],
    rulesVi: [
      'Năng lượng cá nhân giảm khi làm việc tay chân và hồi phục khi bạn nghỉ ngơi hoặc ngủ qua cụm đồng hồ.',
      'Dự án tiến triển liên tục khi tốc độ mô phỏng đang chạy (0.5x đến 4x) và còn hạn mức AI.',
      'Luôn quan sát thanh HUD trên cùng: Tiền mặt, Năng lực AI và Năng lượng tóm tắt sức khỏe studio.',
    ],
    mistakesEn: [
      'Leaving simulation paused while expecting projects or user revenue to progress.',
      'Launching a product without checking QA defects or marketing reach.',
    ],
    mistakesVi: [
      'Để mô phỏng ở trạng thái tạm dừng nhưng lại chờ dự án hoặc doanh thu tự tăng.',
      'Phát hành sản phẩm mà không kiểm tra lỗi QA hoặc chưa kéo người dùng bằng marketing.',
    ],
    relatedTopics: ['jobs_daily_life', 'product_development', 'tokens_api_credit'],
    relatedGlossaryConcept: 'llm_core',
    walkthroughId: 'walkthrough_first_job',
  },
  {
    id: 'physical_space',
    categoryEn: 'World & Studio',
    categoryVi: 'Thế giới & Studio',
    titleEn: 'Physical Space & Studio Map',
    titleVi: 'Không gian Vật lý & Bản đồ Studio',
    summaryEn: 'Your 2.5D studio floor grows from a cramped bedroom desk into a full campus as you expand physical spaces.',
    summaryVi: 'Mặt bằng studio 2.5D phát triển từ chiếc bàn phòng ngủ nhỏ lên toàn bộ trụ sở khi bạn mở rộng không gian vật lý.',
    whatItDoesEn: 'Physical spaces determine your studio tier, workstation capacity, and visual environment on the main map.',
    whatItDoesVi: 'Không gian vật lý quyết định cấp bậc studio, sức chứa trạm làm việc và khung cảnh hiển thị trên bản đồ chính.',
    whyItMattersEn: 'Upgrading physical space removes hardware bottlenecks, raises studio prestige, and unlocks larger workshops and infrastructure.',
    whyItMattersVi: 'Nâng cấp không gian vật lý gỡ bỏ nút thắt hạ tầng, tăng uy tín studio và mở khóa xưởng quy mô lớn hơn.',
    stepsEn: [
      'Open Studio from the bottom dock and select the Physical Space tab.',
      'Check cash and milestone requirements for the next real-estate tier.',
      'Click Upgrade when ready—your 2.5D studio world updates immediately.',
    ],
    stepsVi: [
      'Mở Studio ở thanh điều hướng dưới cùng và chọn tab Không gian Vật lý.',
      'Kiểm tra yêu cầu tiền mặt và cột mốc của hạng mặt bằng tiếp theo.',
      'Nhấn Nâng cấp khi sẵn sàng—thế giới 2.5D của bạn sẽ cập nhật ngay lập tức.',
    ],
    rulesEn: [
      'Higher physical spaces increase monthly fixed rent in the Financial Ledger.',
      'You can pan and zoom the 2.5D map freely when windows are closed.',
    ],
    rulesVi: [
      'Không gian vật lý lớn hơn sẽ làm tăng tiền thuê mặt bằng cố định hằng tháng trong Sổ cái.',
      'Bạn có thể kéo và phóng to/thu nhỏ bản đồ 2.5D tự do khi đóng các cửa sổ.',
    ],
    mistakesEn: [
      'Upgrading to an expensive office before recurring product revenue can cover monthly rent.',
    ],
    mistakesVi: [
      'Nâng cấp lên văn phòng đắt tiền trước khi doanh thu sản phẩm đủ trang trải tiền thuê hằng tháng.',
    ],
    relatedTopics: ['workshops_upgrades', 'virtual_studio', 'finance_ledger'],
    walkthroughId: 'walkthrough_workshop_upgrade',
  },
  {
    id: 'jobs_daily_life',
    categoryEn: 'Core Loop',
    categoryVi: 'Vòng lặp Cơ bản',
    titleEn: 'Jobs, Energy & Daily Life',
    titleVi: 'Việc làm, Năng lượng & Đời sống',
    summaryEn: 'Earn reliable early capital through part-time jobs, freelance gigs, and daily energy management.',
    summaryVi: 'Kiếm nguồn vốn ban đầu ổn định qua công việc bán thời gian, dự án tự do và quản lý năng lượng hằng ngày.',
    whatItDoesEn: 'The Jobs panel provides immediate paid work that converts founder time and energy into cash and early XP.',
    whatItDoesVi: 'Bảng Việc làm cung cấp công việc trả tiền ngay lập tức, chuyển đổi thời gian và năng lượng của nhà sáng lập thành tiền mặt và XP.',
    whyItMattersEn: 'When your studio has no live revenue yet—or if cash dips low—jobs prevent bankruptcy without taking risky loans.',
    whyItMattersVi: 'Khi studio chưa có doanh thu định kỳ—hoặc tiền mặt xuống thấp—việc làm giúp bạn tránh cạn vốn một cách an toàn.',
    stepsEn: [
      'Open Jobs from the bottom dock.',
      'Choose a shift or freelance contract matching your current energy and skills.',
      'Monitor your Energy meter in the top bar and use Sleep when energy runs low.',
    ],
    stepsVi: [
      'Mở Việc làm từ thanh điều hướng dưới cùng.',
      'Chọn ca làm hoặc hợp đồng tự do phù hợp với năng lượng và kỹ năng hiện tại.',
      'Theo dõi thanh Năng lượng trên HUD và nhấn Ngủ khi năng lượng xuống thấp.',
    ],
    rulesEn: [
      'Manual jobs consume Energy; sleeping advances to the next morning and restores Energy.',
      'Higher-tier freelance contracts unlock as your skills and reputation grow.',
    ],
    rulesVi: [
      'Công việc thủ công tiêu hao Năng lượng; ngủ sẽ sang sáng hôm sau và hồi đầy Năng lượng.',
      'Các hợp đồng tự do trả cao hơn sẽ mở khóa khi kỹ năng và uy tín của bạn tăng.',
    ],
    mistakesEn: [
      'Working only manual jobs forever instead of transitioning to scalable AI products.',
    ],
    mistakesVi: [
      'Chỉ làm việc thủ công mãi mà không chuyển sang xây sản phẩm AI có khả năng nhân rộng.',
    ],
    relatedTopics: ['getting_started', 'finance_ledger', 'academy'],
    walkthroughId: 'walkthrough_first_job',
  },
  {
    id: 'ai_factory_hq',
    categoryEn: 'World & Studio',
    categoryVi: 'Thế giới & Studio',
    titleEn: 'Vibe Studio HQ & Organization',
    titleVi: 'Trụ sở Vibe Studio & Tổ chức',
    summaryEn: 'Scale from a single founder desk to coordinated AI departments with specialized roles and oversight.',
    summaryVi: 'Mở rộng từ bàn làm việc cá nhân thành các phòng ban AI phối hợp với vai trò chuyên biệt và cơ chế giám sát.',
    whatItDoesEn: 'Vibe Studio HQ combines physical hardware, virtual department pods, and orchestrated AI agents into one production pipeline.',
    whatItDoesVi: 'Trụ sở Vibe Studio kết hợp phần cứng vật lý, cụm phòng ban ảo và đội ngũ tác tử AI thành một dây chuyền sản xuất thống nhất.',
    whyItMattersEn: 'Coordinated departments build higher-quality products faster and run post-launch AI operations with fewer defects.',
    whyItMattersVi: 'Các phòng ban phối hợp giúp xây sản phẩm chất lượng cao nhanh hơn và vận hành AI sau phát hành ít lỗi hơn.',
    stepsEn: [
      'Grow your Physical Space and Virtual Studio stages in the Studio window.',
      'Assign agents and routing policies inside AI & Ops.',
      'Use Human Approval Gates on critical milestones to protect release quality.',
    ],
    stepsVi: [
      'Nâng cấp Không gian Vật lý và các tầng Studio Ảo trong cửa sổ Studio.',
      'Phân công tác tử và chính sách điều phối trong AI & Ops.',
      'Sử dụng Cổng phê duyệt của con người ở các mốc quan trọng để giữ chất lượng phát hành.',
    ],
    rulesEn: [
      'Department throughput depends on both agent roles and active AI account capacity.',
      'Inspect the Virtual Map from Studio to visualize your active organizational layout.',
    ],
    rulesVi: [
      'Năng suất phòng ban phụ thuộc vào cả vai trò tác tử lẫn hạn mức tài khoản AI đang hoạt động.',
      'Mở Bản đồ Ảo trong Studio để quan sát sơ đồ tổ chức đang vận hành.',
    ],
    mistakesEn: [
      'Enabling too many concurrent agents on a single small quota account without failover.',
    ],
    mistakesVi: [
      'Bật quá nhiều tác tử chạy song song trên một tài khoản hạn mức nhỏ mà không có dự phòng.',
    ],
    relatedTopics: ['virtual_studio', 'ai_agents', 'workshops_upgrades'],
    relatedGlossaryConcept: 'orchestration',
  },
  {
    id: 'virtual_studio',
    categoryEn: 'World & Studio',
    categoryVi: 'Thế giới & Studio',
    titleEn: 'Virtual Studio & Department Pods',
    titleVi: 'Studio Ảo & Cụm Phòng ban',
    summaryEn: 'Unlock virtual department floors that organize Development, Design, Research, QA, Marketing, and Strategy agents.',
    summaryVi: 'Mở khóa các tầng phòng ban ảo giúp tổ chức nhóm Phát triển, Thiết kế, Nghiên cứu, QA, Marketing và Chiến lược.',
    whatItDoesEn: 'Virtual Studio stages expand your AI organization hierarchy from a compact command pod to a 6-department AI headquarters.',
    whatItDoesVi: 'Các tầng Studio Ảo mở rộng cấu trúc tổ chức AI từ cụm chỉ huy gọn nhẹ lên trụ sở AI 6 phòng ban đầy đủ.',
    whyItMattersEn: 'Each virtual stage unlocks dedicated department coordination bonuses and cleaner multi-agent collaboration.',
    whyItMattersVi: 'Mỗi tầng ảo mở khóa thưởng phối hợp chuyên sâu theo phòng ban và tăng hiệu quả làm việc đa tác tử.',
    stepsEn: [
      'Open Studio and click the Virtual Studio tab.',
      'Review the next Virtual Stage cost and department pods unlocked.',
      'Unlock stages sequentially and click Inspect Virtual Map to view live agent pods.',
    ],
    stepsVi: [
      'Mở Studio và chọn tab Studio Ảo.',
      'Xem chi phí tầng ảo tiếp theo và các cụm phòng ban được mở khóa.',
      'Mở khóa theo thứ tự và nhấn Xem Bản đồ Ảo để quan sát các cụm tác tử trực tiếp.',
    ],
    rulesEn: [
      'Virtual Stages unlock sequentially (Stage 0 -> Stage 1 -> Stage 2 -> Stage 3).',
      'Virtual Studio upgrades are one-time investments that stay permanent in your save.',
    ],
    rulesVi: [
      'Các tầng Studio Ảo mở khóa tuần tự (Tầng 0 -> Tầng 1 -> Tầng 2 -> Tầng 3).',
      'Nâng cấp Studio Ảo là khoản đầu tư một lần và được lưu vĩnh viễn.',
    ],
    mistakesEn: [
      'Forgetting to pair Virtual Studio pods with active AI agents in AI & Ops.',
    ],
    mistakesVi: [
      'Quên phân bổ tác tử AI trong AI & Ops sau khi mở khóa các cụm phòng ban ảo.',
    ],
    relatedTopics: ['physical_space', 'ai_factory_hq', 'build_studio', 'ai_agents'],
    relatedGlossaryConcept: 'agents_tools',
    walkthroughId: 'walkthrough_workshop_upgrade',
  },
  {
    id: 'build_studio',
    categoryEn: 'World & Studio',
    categoryVi: 'Thế giới & Studio',
    titleEn: 'Build Studio: 32×32 Isometric Construction',
    titleVi: 'Build Studio: Xây dựng Văn phòng 32×32',
    summaryEn: 'Design rooms, place doors and windows, furnish workstations, and assign AI departments across the 32×32 virtual office grid.',
    summaryVi: 'Vẽ phòng, đặt cửa và cửa sổ, bố trí bàn làm việc và phân công phòng ban AI trên lưới văn phòng 32×32.',
    whatItDoesEn: 'Build Studio gives you a 3-zone construction workspace: a Top Toolstrip for structural actions, a Left 6-category Isometric Catalog with Function & Department filters, and a Right Contextual Inspector for selected items, placed objects, and rooms.',
    whatItDoesVi: 'Build Studio cung cấp không gian xây dựng 3 vùng: Thanh Công cụ Trên cùng cho thao tác kiến trúc, Danh mục 6 nhóm bên Trái với bộ lọc Chức năng & Phòng ban, và Bảng Chi tiết Ngữ cảnh bên Phải cho vật phẩm, vật thể đã đặt và phòng.',
    whyItMattersEn: 'AI agents need accessible doors, properly assigned rooms, and clear workstation seats to work at full efficiency without getting stuck or idle.',
    whyItMattersVi: 'Tác tử AI cần cửa ra vào thông thoáng, phòng được gán đúng chức năng và đủ trạm làm việc để đạt hiệu suất tối đa mà không bị nghẽn đường đi.',
    stepsEn: [
      'Use the Top Toolstrip (Room, Wall, Door, Window, Floor) or the Left Structure tab to draw enclosed rooms and open doorways on the 32×32 lot.',
      'Browse Furniture, Work Tech, Utilities, or Decor in the Left Catalog—filter by All / Functional / Decor or by Department, then click an item to preview it on the grid.',
      'Press R (or click Rotate) to orient furniture cleanly. Green tiles confirm valid placement; red tiles warn of overlap, out-of-bounds, or blocked wall edges.',
      'Switch to Select to click any placed object (Move, Rotate 90°, or Sell for 70% refund) or any room (assign Department, restyle floor/walls, resize, split, or merge) in the Right Inspector.',
    ],
    stepsVi: [
      'Dùng Thanh Công cụ Trên (Phòng, Tường, Cửa, Cửa sổ, Sàn) hoặc mục Kiến trúc bên Trái để vẽ phòng khép kín và đặt cửa ra vào trên sàn 32×32.',
      'Duyệt Nội thất, Thiết bị, Tiện ích hoặc Trang trí ở Danh mục Trái—lọc theo Tất cả / Chức năng / Trang trí hoặc Phòng ban, rồi chọn vật phẩm để xem trước trên lưới.',
      'Nhấn R (hoặc nút Xoay) để đổi hướng đặt. Ô màu xanh báo hợp lệ; ô màu đỏ cảnh báo chồng lấn, ngoài phạm vi lô đất hoặc cạnh tường không phù hợp.',
      'Chuyển sang công cụ Chọn để nhấn vào vật thể đã đặt (Di chuyển, Xoay 90°, hoặc Bán hoàn 70%) hoặc nhấn vào phòng (gán Phòng ban, đổi sàn/tường, đổi kích thước, tách/gộp) ở Bảng Chi tiết bên Phải.',
    ],
    rulesEn: [
      'Placement layers matter: Floor items need open floor tiles, Desk Top monitors/laptops snap onto desks, Wall items attach along room walls, and Rugs lie underneath floor furniture.',
      'Selling any placed object refunds 70% of its purchase price immediately, and Undo / Redo (Ctrl+Z / Ctrl+Y) lets you safely experiment with layouts.',
      'Press Esc once to cancel the active placement or selection, and Esc again (or click Done) to exit Build Studio.',
    ],
    rulesVi: [
      'Lớp đặt rất quan trọng: Vật thể Sàn cần ô sàn trống, Thiết bị trên bàn đặt lên bàn làm việc, Vật thể Tường gắn dọc theo tường phòng, và Thảm nằm dưới đồ nội thất.',
      'Bán vật thể đã đặt hoàn lại ngay 70% giá mua; Hoàn tác / Làm lại (Ctrl+Z / Ctrl+Y) giúp bạn thử bố cục an toàn.',
      'Nhấn Esc lần đầu để hủy vật phẩm/vùng chọn đang bật, nhấn Esc lần hai (hoặc Xong) để thoát Build Studio.',
    ],
    mistakesEn: [
      'Building a room without placing at least one Door on its wall—agents cannot enter enclosed rooms with no entrance.',
      'Placing desks tight against doorways and blocking the walkable access tile in front of a workstation.',
    ],
    mistakesVi: [
      'Vẽ phòng khép kín nhưng quên đặt ít nhất một Cửa trên tường—tác tử AI sẽ không thể đi vào phòng.',
      'Đặt bàn quá sát cửa ra vào làm chắn ô lối đi phía trước trạm làm việc.',
    ],
    relatedTopics: ['virtual_studio', 'ai_factory_hq', 'ai_agents'],
    relatedGlossaryConcept: 'agents_tools',
  },
  {
    id: 'workshops_upgrades',
    categoryEn: 'World & Studio',
    categoryVi: 'Thế giới & Studio',
    titleEn: 'Workshops, Hardware & Hosting',
    titleVi: 'Xưởng nâng cấp, Phần cứng & Máy chủ',
    summaryEn: 'Invest in hardware upgrades and server hosting to boost build quality, speed, and active user capacity.',
    summaryVi: 'Đầu tư nâng cấp phần cứng và hạ tầng máy chủ để tăng chất lượng xây dựng, tốc độ và sức chứa người dùng.',
    whatItDoesEn: 'Studio Upgrades provide permanent engineering boosts (QA benches, dev rigs, memory racks), while Servers & Hosting support live product traffic.',
    whatItDoesVi: 'Nâng cấp Studio mang lại hiệu ứng kỹ thuật vĩnh viễn (trạm QA, máy lập trình, bộ nhớ), còn Máy chủ & Hosting phục vụ lưu lượng người dùng thật.',
    whyItMattersEn: 'Without adequate hosting capacity, viral products suffer outages and bad reviews; hardware upgrades multiply every project you build.',
    whyItMattersVi: 'Nếu thiếu sức chứa máy chủ, sản phẩm đông người dùng sẽ gặp sự cố và bị đánh giá xấu; nâng cấp phần cứng giúp mọi dự án sau tốt hơn.',
    stepsEn: [
      'Open Studio and switch between Studio Upgrades and Servers & Hosting.',
      'Buy high-impact early upgrades like QA and Workstation gear as cash allows.',
      'Monitor server load vs. active users whenever you run marketing campaigns.',
    ],
    stepsVi: [
      'Mở Studio và chuyển qua lại giữa Nâng cấp Studio và Máy chủ & Hosting.',
      'Mua sớm các nâng cấp giá trị cao như trạm QA và máy làm việc khi đủ vốn.',
      'Theo dõi tải máy chủ so với người dùng hoạt động mỗi khi chạy chiến dịch marketing.',
    ],
    rulesEn: [
      'Each upgrade permanently improves its listed studio stat (quality, speed, reliability, or capacity).',
      'Higher server tiers carry recurring operating expenses tracked in the Financial Ledger.',
    ],
    rulesVi: [
      'Mỗi nâng cấp cải thiện vĩnh viễn chỉ số studio tương ứng (chất lượng, tốc độ, độ ổn định hoặc sức chứa).',
      'Gói máy chủ cao hơn có chi phí vận hành định kỳ được ghi nhận trong Sổ cái Tài chính.',
    ],
    mistakesEn: [
      'Running heavy marketing campaigns while server capacity is nearly full.',
    ],
    mistakesVi: [
      'Chạy chiến dịch marketing mạnh khi sức chứa máy chủ đã gần chạm ngưỡng.',
    ],
    relatedTopics: ['physical_space', 'product_business', 'finance_ledger'],
    relatedGlossaryConcept: 'load_balancing',
    walkthroughId: 'walkthrough_workshop_upgrade',
  },
  {
    id: 'product_development',
    categoryEn: 'Build & Ship',
    categoryVi: 'Xây dựng & Phát hành',
    titleEn: 'Product Development Pipeline',
    titleVi: 'Quy trình Phát triển Sản phẩm',
    summaryEn: 'Guide software projects through 10 realistic engineering stages from Requirements and Architecture to QA and Delivery.',
    summaryVi: 'Dẫn dắt dự án phần mềm qua 10 giai đoạn kỹ thuật thực tế từ Yêu cầu, Kiến trúc đến Kiểm thử QA và Bàn giao.',
    whatItDoesEn: 'The Build window runs active software pipelines where AI models execute each phase, accumulate quality score, and catch defects before release.',
    whatItDoesVi: 'Cửa sổ Dự án vận hành dây chuyền phần mềm nơi mô hình AI thực thi từng giai đoạn, tích lũy điểm chất lượng và bắt lỗi trước khi phát hành.',
    whyItMattersEn: 'Higher internal quality and zero open defects directly drive 4.5★–5.0★ public reviews, user retention, and paid conversions.',
    whyItMattersVi: 'Chất lượng nội bộ cao và ít lỗi tồn đọng quyết định trực tiếp đánh giá 4.5★–5.0★, tỷ lệ giữ chân và chuyển đổi trả phí.',
    stepsEn: [
      'Open Build from the bottom dock and start a new project or upgrade an existing product.',
      'Pick product type, target audience, feature scope, and an eligible AI model/account.',
      'Monitor the 10-stage pipeline; if quota runs out, switch account or top up credits to resume.',
      'Complete Delivery to publish the release into your Products portfolio.',
    ],
    stepsVi: [
      'Mở Dự án từ thanh dưới cùng và tạo dự án mới hoặc nâng cấp sản phẩm hiện có.',
      'Chọn loại sản phẩm, nhóm người dùng, bộ tính năng và tài khoản/mô hình AI khả dụng.',
      'Theo dõi tiến trình 10 giai đoạn; nếu cạn hạn mức, đổi tài khoản hoặc nạp credit để tiếp tục.',
      'Hoàn tất Bàn giao để đưa phiên bản lên danh mục Sản phẩm.',
    ],
    rulesEn: [
      'Coding and Reasoning models produce higher quality and fewer bugs during Implementation and Bug Fixing.',
      'Every project version keeps its own token cost, quality assessment, and defect history.',
    ],
    rulesVi: [
      'Các mô hình Lập trình và Suy luận tạo chất lượng cao hơn và ít lỗi hơn ở bước Lập trình và Sửa lỗi.',
      'Mỗi phiên bản dự án đều lưu lịch sử chi phí token, điểm chất lượng và lỗi riêng.',
    ],
    mistakesEn: [
      'Choosing an ultra-cheap fast model for complex architecture and then paying extra tokens in bug-fixing rework.',
    ],
    mistakesVi: [
      'Chọn mô hình giá rẻ quá yếu cho kiến trúc phức tạp khiến tốn thêm nhiều token sửa lỗi về sau.',
    ],
    relatedTopics: ['audience_features', 'providers_models', 'product_business'],
    relatedGlossaryConcept: 'qa_station',
    walkthroughId: 'walkthrough_create_product',
  },
  {
    id: 'audience_features',
    categoryEn: 'Build & Ship',
    categoryVi: 'Xây dựng & Phát hành',
    titleEn: 'Audience Fit & Feature Scope',
    titleVi: 'Đối tượng Người dùng & Phạm vi Tính năng',
    summaryEn: 'Match your product category, visual style, and feature list to what your target users actually value.',
    summaryVi: 'Kết hợp đúng loại sản phẩm, phong cách thiết kế và bộ tính năng theo nhu cầu thực tế của nhóm người dùng mục tiêu.',
    whatItDoesEn: 'During project setup and upgrades, your choices shape expected user satisfaction, build token cost, and monetization potential.',
    whatItDoesVi: 'Khi thiết lập dự án hoặc nâng cấp phiên bản, lựa chọn của bạn quyết định độ hài lòng kỳ vọng, chi phí token và tiềm năng doanh thu.',
    whyItMattersEn: 'Over-scoping early drains cash and quota; targeted upgrades directly resolve customer complaints from User Reviews.',
    whyItMattersVi: 'Ôm đồm quá nhiều tính năng sớm sẽ đốt nhanh tiền và hạn mức; nâng cấp đúng trọng tâm giúp xóa phàn nàn từ Đánh giá Người dùng.',
    stepsEn: [
      'Start with focused MVP features on v1.0 so you ship quickly and start learning.',
      'After launch, inspect User Reviews and Actionable Customer Complaints inside Products.',
      'Use Create Upgrade on top complaints to ship v2.0+ with visibly higher ratings.',
    ],
    stepsVi: [
      'Bắt đầu với bộ tính năng MVP gọn gàng ở v1.0 để ra mắt nhanh và thu phản hồi sớm.',
      'Sau khi phát hành, xem Đánh giá Người dùng và Phàn nàn cần xử lý trong Sản phẩm.',
      'Nhấn Tạo bản nâng cấp từ các phàn nàn nổi bật để xuất bản v2.0+ có điểm đánh giá cao hơn.',
    ],
    rulesEn: [
      'More features increase token consumption and engineering complexity across all 10 stages.',
      'Addressing repeated customer complaints lifts both star rating and retention.',
    ],
    rulesVi: [
      'Càng nhiều tính năng thì lượng token tiêu thụ và độ phức tạp kỹ thuật qua 10 giai đoạn càng tăng.',
      'Xử lý dứt điểm các phàn nàn lặp lại giúp tăng đồng thời số sao và tỷ lệ giữ chân.',
    ],
    mistakesEn: [
      'Ignoring customer complaints while spending heavily on marketing—dissatisfied users churn fast.',
    ],
    mistakesVi: [
      'Bỏ qua phàn nàn người dùng nhưng lại chi đậm marketing—khách hàng không hài lòng sẽ rời bỏ rất nhanh.',
    ],
    relatedTopics: ['product_development', 'product_business', 'marketing'],
    relatedGlossaryConcept: 'prompt_blueprint',
  },
  {
    id: 'ai_agents',
    categoryEn: 'AI Infrastructure',
    categoryVi: 'Hạ tầng AI',
    titleEn: 'AI Agents & Orchestration',
    titleVi: 'Tác tử AI & Điều phối Đa tác tử',
    summaryEn: 'Configure specialized AI agents, routing hubs, and post-launch AI operations to automate studio output.',
    summaryVi: 'Cấu hình các tác tử AI chuyên biệt, bộ định tuyến và vận hành AI sau phát hành để tự động hóa sản lượng studio.',
    whatItDoesEn: 'AI & Ops lets you manage AI workers, assign model routing priorities, and connect live product operations.',
    whatItDoesVi: 'AI & Ops cho phép bạn quản lý đội ngũ tác tử AI, thiết lập thứ tự ưu tiên mô hình và kết nối vận hành tự động cho sản phẩm.',
    whyItMattersEn: 'Proper orchestration prevents bottlenecks when one account hits its 5-hour quota by routing work smoothly to backup accounts.',
    whyItMattersVi: 'Điều phối hợp lý giúp tránh tắc nghẽn khi một tài khoản chạm giới hạn 5 giờ bằng cách chuyển sang tài khoản dự phòng.',
    stepsEn: [
      'Open AI & Ops from the bottom dock.',
      'Review active accounts, priority order, and failover switches.',
      'Assign appropriate models for coding, review, and live product operations.',
    ],
    stepsVi: [
      'Mở AI & Ops từ thanh dưới cùng.',
      'Kiểm tra danh sách tài khoản đang hoạt động, thứ tự ưu tiên và cơ chế dự phòng.',
      'Phân bổ mô hình phù hợp cho lập trình, kiểm duyệt và vận hành sản phẩm trực tiếp.',
    ],
    rulesEn: [
      'Priority #1 accounts handle traffic first; backup accounts take over when failover is enabled.',
      'Active AI Operations on live products consume ongoing tokens in exchange for automated quality & support.',
    ],
    rulesVi: [
      'Tài khoản Priority #1 xử lý lưu lượng trước; tài khoản dự phòng tiếp nhận khi bật dự phòng.',
      'Vận hành AI trên sản phẩm đang chạy sẽ tiêu thụ token định kỳ để đổi lấy chất lượng và hỗ trợ tự động.',
    ],
    mistakesEn: [
      'Leaving a blocked account disabled without checking why it stopped (quota vs. API credit vs. monthly cap).',
    ],
    mistakesVi: [
      'Để mặc tài khoản bị chặn mà không kiểm tra nguyên nhân (hạn mức, số dư API hay trần chi tiêu tháng).',
    ],
    relatedTopics: ['providers_models', 'tokens_api_credit', 'ai_factory_hq'],
    relatedGlossaryConcept: 'router_node',
    walkthroughId: 'walkthrough_ai_accounts',
  },
  {
    id: 'providers_models',
    categoryEn: 'AI Infrastructure',
    categoryVi: 'Hạ tầng AI',
    titleEn: 'Providers, Plans & AI Models',
    titleVi: 'Nhà cung cấp, Gói cước & Mô hình AI',
    summaryEn: 'Understand the difference between AI providers, subscription vs. Pay-As-You-Go API plans, and specialized models.',
    summaryVi: 'Phân biệt rõ nhà cung cấp AI, gói thuê bao so với API trả theo lượt dùng và các dòng mô hình chuyên biệt.',
    whatItDoesEn: 'Providers host your accounts and billing plans; each plan unlocks specific model engines (Fast, Coding, Reasoning, Multimodal).',
    whatItDoesVi: 'Nhà cung cấp quản lý tài khoản và gói thanh toán; mỗi gói mở khóa các dòng mô hình cụ thể (Nhanh, Lập trình, Suy luận, Đa phương thức).',
    whyItMattersEn: 'Matching model strength to project complexity maximizes profit margin—fast models save money on simple jobs, strong coders excel on flagship products.',
    whyItMattersVi: 'Chọn đúng sức mạnh mô hình theo độ khó dự án giúp tối ưu biên lợi nhuận—mô hình nhanh tiết kiệm chi phí, mô hình lập trình mạnh tỏa sáng ở sản phẩm chủ lực.',
    stepsEn: [
      'Open AI & Ops and inspect the Provider & Accounts catalog.',
      'Compare fixed-fee Subscription plans (predictable 5h + weekly pools) against Pay-As-You-Go API plans (flexible prepaid credit).',
      'Use the Model selector bar to compare speed, coding strength, and token pricing.',
    ],
    stepsVi: [
      'Mở AI & Ops và xem danh mục Nhà cung cấp & Tài khoản.',
      'So sánh gói Thuê bao cố định (hạn mức 5 giờ + tuần dễ dự đoán) với gói API Trả theo lượt dùng (nạp credit linh hoạt).',
      'Dùng thanh chọn Mô hình để đối chiếu tốc độ, năng lực lập trình và giá token.',
    ],
    rulesEn: [
      'Subscription accounts recharge on fixed 5-hour session and 7-day weekly cycles.',
      'Pay-As-You-Go API accounts deduct directly from Prepaid Credit Balance and respect your Monthly Spending Cap.',
    ],
    rulesVi: [
      'Tài khoản Thuê bao tự hồi theo chu kỳ phiên 5 giờ và chu kỳ tuần 7 ngày.',
      'Tài khoản API Trả theo lượt dùng trừ trực tiếp vào Số dư Credit Trả trước và tuân thủ Trần chi tiêu tháng.',
    ],
    mistakesEn: [
      'Assuming a Pay-As-You-Go API account can keep spending after hitting its Monthly Spending Cap.',
    ],
    mistakesVi: [
      'Tưởng rằng tài khoản API Trả theo lượt dùng vẫn chạy được khi đã chạm Trần chi tiêu tháng.',
    ],
    relatedTopics: ['tokens_api_credit', 'ai_agents', 'product_development'],
    relatedGlossaryConcept: 'provider_vs_model',
    walkthroughId: 'walkthrough_ai_accounts',
  },
  {
    id: 'tokens_api_credit',
    categoryEn: 'AI Infrastructure',
    categoryVi: 'Hạ tầng AI',
    titleEn: 'Tokens, Quotas, API Credit & Recovery',
    titleVi: 'Token, Hạn mức, Credit API & Khôi phục',
    summaryEn: 'Master 5h quotas, weekly pools, prepaid API credit, monthly spending caps, and instant paused-project recovery.',
    summaryVi: 'Làm chủ hạn mức 5 giờ, quỹ tuần, số dư credit API trả trước, trần chi tiêu tháng và cách khôi phục dự án bị tạm dừng ngay lập tức.',
    whatItDoesEn: 'Every AI request consumes input + output tokens. The studio tracks exact token usage, billing eligibility, and pause reasons in real time.',
    whatItDoesVi: 'Mỗi yêu cầu AI tiêu thụ token đầu vào + đầu ra. Studio theo dõi chính xác lượng token, điều kiện thanh toán và lý do tạm dừng theo thời gian thực.',
    whyItMattersEn: 'Understanding why a project paused lets you fix the exact blocker in one click—Top Up, Raise Monthly Cap, or Switch Account—without wasting time.',
    whyItMattersVi: 'Hiểu đúng lý do dự án tạm dừng giúp bạn xử lý dứt điểm chỉ bằng một cú nhấn—Nạp Credit, Tăng Trần Tháng hoặc Đổi Tài khoản—không mất thời gian chờ đợi.',
    stepsEn: [
      'Choose a Subscription (fixed monthly quota) or Pay-As-You-Go API account (prepaid credit balance).',
      'Purchased AI credits are consumed first — your wallet is never charged while credits remain.',
      'Turn Enable AI credit overages ON only to bill excess usage to your wallet (e.g., 80,000 credits + 40,000 wallet = 120,000 total).',
      'If a project pauses (credits empty, cap hit, or package deleted), click Change AI Provider or raise limits to resume.',
    ],
    stepsVi: [
      'Chọn Gói Thuê bao tháng (quota 5h/tuần) hoặc tài khoản API Trả theo lượt (số dư credit trả trước).',
      'Tín dụng AI đã mua luôn được trừ trước — ví tiền chính không bị trừ khi còn tín dụng.',
      'Chỉ bật chi vượt hạn mức tín dụng AI để trừ phần dư vào ví (VD: 80.000 tín dụng + 40.000 ví = 120.000).',
      'Nếu dự án tạm dừng (hết tín dụng, chạm trần hoặc xóa gói), bấm Đổi Nhà cung cấp AI hoặc tăng giới hạn để tiếp tục.',
    ],
    rulesEn: [
      'Purchased AI credit usage never double-charges your wallet; overages only bill the excess when enabled.',
      'When Overages are OFF usage pauses at $0 credits; when ON wallet overdraft is blocked if funds are insufficient.',
      'Switching or deleting a package preserves completed project progress, tokens, and billing history.',
    ],
    rulesVi: [
      'Tiêu thụ tín dụng đã mua không trừ trùng vào ví; chỉ phần vượt mức mới trừ ví khi đã bật.',
      'TẮT chi vượt mức sẽ tạm dừng khi hết credit; BẬT sẽ không trừ âm ví nếu không đủ tiền.',
      'Đổi hoặc xóa gói AI luôn bảo toàn tiến độ dự án, lịch sử token và sổ cái tài chính.',
    ],
    mistakesEn: [
      'Topping up prepaid credit while forgetting Spent This Month hit the Monthly Cap, or leaving Enable AI credit overages OFF at $0 credits.',
    ],
    mistakesVi: [
      'Nạp thêm credit trả trước nhưng quên Chi tiêu tháng đã chạm Trần chi tiêu, hoặc để TẮT chi vượt hạn mức khi hết credit.',
    ],
    relatedTopics: ['providers_models', 'ai_agents', 'finance_ledger'],
    relatedGlossaryConcept: 'accounts_quota',
    walkthroughId: 'walkthrough_ai_accounts',
  },
  {
    id: 'product_business',
    categoryEn: 'Growth & Finance',
    categoryVi: 'Tăng trưởng & Tài chính',
    titleEn: 'Products, Versions, Reviews & Operations',
    titleVi: 'Sản phẩm, Phiên bản, Đánh giá & Vận hành',
    summaryEn: 'Manage your live product portfolio, inspect public ratings, ship upgrades, rollback versions, and run AI operations.',
    summaryVi: 'Quản lý danh mục sản phẩm đang chạy, xem đánh giá công khai, phát hành bản nâng cấp, khôi phục phiên bản và vận hành AI.',
    whatItDoesEn: 'The Products window is your command deck for every delivered release—tracking active users, paying customers, reviews, and lifetime token ROI.',
    whatItDoesVi: 'Cửa sổ Sản phẩm là bảng điều khiển mọi phiên bản đã xuất xưởng—theo dõi người dùng hoạt động, khách trả phí, đánh giá và hiệu quả token.',
    whyItMattersEn: 'Great studios don’t stop at v1.0: iterating on real user complaints turns modest launches into high-margin flagship apps.',
    whyItMattersVi: 'Studio mạnh không dừng ở v1.0: cải tiến dựa trên phàn nàn người dùng thực tế biến bản ra mắt nhỏ thành ứng dụng chủ lực sinh lời cao.',
    stepsEn: [
      'Open Products from the bottom dock and select any live product.',
      'Inspect the 4 summary KPIs: AI Quality, Public Rating, Active Users, and Tokens & Cost.',
      'Review Actionable Customer Complaints and click Create Upgrade to fix top issues.',
      'Use Versions & Rollback if a release needs comparison or restoration.',
    ],
    stepsVi: [
      'Mở Sản phẩm từ thanh dưới cùng và chọn một sản phẩm đang hoạt động.',
      'Xem nhanh 4 chỉ số tổng quan: Chất lượng AI, Đánh giá công khai, Người dùng hoạt động và Token & Chi phí.',
      'Kiểm tra mục Phàn nàn người dùng cần xử lý và nhấn Tạo bản nâng cấp để khắc phục.',
      'Dùng mục Phiên bản & Khôi phục khi cần đối chiếu hoặc quay lại bản cũ.',
    ],
    rulesEn: [
      'Internal AI Quality Assessment and Public User Rating are distinct metrics—both matter for long-term growth.',
      'Archiving retires a product cleanly without deleting its historical records.',
    ],
    rulesVi: [
      'Điểm Chất lượng AI nội bộ và Đánh giá Người dùng công khai là hai chỉ số tách biệt—cả hai đều ảnh hưởng tăng trưởng.',
      'Lưu trữ (Archive) giúp ngừng vận hành sản phẩm gọn gàng mà không xóa lịch sử doanh thu.',
    ],
    mistakesEn: [
      'Launching 10 unmaintained v1.0 apps instead of polishing 2–3 high-rating flagship products.',
    ],
    mistakesVi: [
      'Ra mắt 10 ứng dụng v1.0 bỏ mặc thay vì chăm chút 2–3 sản phẩm chủ lực đạt điểm đánh giá cao.',
    ],
    relatedTopics: ['audience_features', 'marketing', 'finance_ledger'],
    walkthroughId: 'walkthrough_finance_business',
  },
  {
    id: 'finance_ledger',
    categoryEn: 'Growth & Finance',
    categoryVi: 'Tăng trưởng & Tài chính',
    titleEn: 'Financial Ledger & Cash Flow',
    titleVi: 'Sổ cái Tài chính & Dòng tiền',
    summaryEn: 'Audit every dollar earned and spent across job payouts, product subscriptions, AI billing, hosting, and upgrades.',
    summaryVi: 'Kiểm toán từng đồng thu và chi từ tiền công, doanh thu sản phẩm, hóa đơn AI, máy chủ và các khoản nâng cấp.',
    whatItDoesEn: 'Clicking the Cash Balance chip in the top HUD opens the Financial Ledger with category breakdowns, net profit trends, and transaction logs.',
    whatItDoesVi: 'Nhấn vào ô Số dư Tiền mặt trên HUD trên cùng để mở Sổ cái Tài chính với phân tích hạng mục, lợi nhuận ròng và nhật ký giao dịch.',
    whyItMattersEn: 'Seeing whether AI API spend or server hosting is outpacing product revenue lets you rebalance before cash runs dry.',
    whyItMattersVi: 'Nhìn rõ chi phí API AI hay máy chủ có đang vượt doanh thu sản phẩm hay không giúp bạn điều chỉnh trước khi cạn vốn.',
    stepsEn: [
      'Click your Cash Balance in the top HUD anytime to open the Financial Ledger.',
      'Filter income vs. expenses and inspect recurring fixed costs (rent, subscriptions, hosting).',
      'Compare net daily cash flow against upcoming upgrade costs before spending.',
    ],
    stepsVi: [
      'Nhấn vào Số dư Tiền mặt trên HUD bất cứ lúc nào để mở Sổ cái Tài chính.',
      'Lọc các khoản thu so với chi và kiểm tra định phí hằng tháng (thuê mặt bằng, gói AI, hosting).',
      'So sánh dòng tiền ròng hằng ngày với giá nâng cấp trước khi quyết định đầu tư.',
    ],
    rulesEn: [
      'Every transaction—including API credit top-ups and auto-recharges—is recorded with exact timestamps.',
      'Positive recurring product profit is the key milestone to leave manual jobs behind.',
    ],
    rulesVi: [
      'Mọi giao dịch—bao gồm nạp credit API và tự động nạp lại—đều được ghi nhận đầy đủ theo thời gian.',
      'Lợi nhuận định kỳ dương từ sản phẩm là cột mốc quan trọng để bạn ngừng phải làm việc tay chân.',
    ],
    mistakesEn: [
      'Spending all liquid cash on an upgrade right before recurring AI subscription or rent bills hit.',
    ],
    mistakesVi: [
      'Tiêu sạch tiền mặt vào một nâng cấp ngay trước kỳ thanh toán gói AI hoặc tiền thuê mặt bằng.',
    ],
    relatedTopics: ['product_business', 'tokens_api_credit', 'marketing'],
    walkthroughId: 'walkthrough_finance_business',
  },
  {
    id: 'marketing',
    categoryEn: 'Growth & Finance',
    categoryVi: 'Tăng trưởng & Tài chính',
    titleEn: 'Marketing & User Acquisition',
    titleVi: 'Marketing & Tăng trưởng Người dùng',
    summaryEn: 'Run targeted campaigns inside each product to grow active users, paying conversions, and studio reputation.',
    summaryVi: 'Chạy các chiến dịch mục tiêu trong từng sản phẩm để tăng người dùng hoạt động, tỷ lệ trả phí và uy tín studio.',
    whatItDoesEn: 'Inside each live product’s Business & Marketing tab, you can launch growth campaigns scaled to your budget and product maturity.',
    whatItDoesVi: 'Bên trong tab Kinh doanh & Marketing của mỗi sản phẩm đang chạy, bạn có thể khởi chạy chiến dịch phù hợp ngân sách và chất lượng sản phẩm.',
    whyItMattersEn: 'Even a 99/100 product grows slowly without visibility—smart marketing multiplies ROI on high-rated releases.',
    whyItMattersVi: 'Ngay cả sản phẩm 99/100 điểm cũng tăng trưởng chậm nếu thiếu độ phủ—marketing hợp lý nhân rộng lợi nhuận trên các bản phát hành chất lượng cao.',
    stepsEn: [
      'Open Products, select a polished live product, and open Business & Marketing.',
      'Verify server capacity in Studio -> Servers & Hosting before launching large campaigns.',
      'Start a campaign and watch Active Users and Paying Users climb.',
    ],
    stepsVi: [
      'Mở Sản phẩm, chọn một sản phẩm chất lượng tốt và vào tab Kinh doanh & Marketing.',
      'Kiểm tra sức chứa máy chủ tại Studio -> Máy chủ & Hosting trước khi chạy chiến dịch lớn.',
      'Khởi chạy chiến dịch và theo dõi lượng Người dùng hoạt động và Khách trả phí tăng lên.',
    ],
    rulesEn: [
      'Higher public star ratings amplify marketing conversion rates.',
      'Campaign costs are deducted upfront and tracked in the Financial Ledger.',
    ],
    rulesVi: [
      'Số sao đánh giá công khai càng cao thì hiệu suất chuyển đổi marketing càng tốt.',
      'Chi phí chiến dịch được khấu trừ trước và ghi nhận vào Sổ cái Tài chính.',
    ],
    mistakesEn: [
      'Marketing a buggy low-rating product—new users leave negative reviews and hurt studio reputation.',
    ],
    mistakesVi: [
      'Quảng bá sản phẩm còn nhiều lỗi và điểm thấp—người dùng mới sẽ để lại đánh giá xấu làm giảm uy tín studio.',
    ],
    relatedTopics: ['product_business', 'workshops_upgrades', 'finance_ledger'],
    walkthroughId: 'walkthrough_finance_business',
  },
  {
    id: 'academy',
    categoryEn: 'Mastery & System',
    categoryVi: 'Học tập & Hệ thống',
    titleEn: 'Skill Academy, Labs & Glossary Videos',
    titleVi: 'Học viện Kỹ năng, Phòng Lab & Video Thuật ngữ',
    summaryEn: 'Build practical AI engineering skills through 5 academies, 6 interactive visual labs, and 15 explainer videos.',
    summaryVi: 'Rèn luyện kỹ năng kỹ thuật AI thực tiễn qua 5 học viện, 6 phòng thí nghiệm trực quan và 15 video giải thích thuật ngữ.',
    whatItDoesEn: 'The Academy pairs hands-on studio XP with structured courses, interactive token/router simulations, and short bilingual concept videos.',
    whatItDoesVi: 'Học viện kết hợp kinh nghiệm thực chiến tại studio với khóa học bài bản, phòng lab mô phỏng token/router và video thuật ngữ song ngữ ngắn gọn.',
    whyItMattersEn: 'Higher founder skills (Design, Technical, Product, Business, AI Craft) directly boost project quality, speed, and unlock advanced capabilities.',
    whyItMattersVi: 'Kỹ năng nhà sáng lập cao hơn (Thiết kế, Kỹ thuật, Sản phẩm, Kinh doanh, AI Craft) trực tiếp tăng chất lượng, tốc độ dự án và mở khóa năng lực cao cấp.',
    stepsEn: [
      'Open Academy from the bottom dock.',
      'Switch between 5 Learning Academies, Skill Profile & XP, Interactive Labs, and Visual Glossary Videos.',
      'Watch any 16:9 concept video with synced Vietnamese or English subtitles to master real-world AI architecture.',
    ],
    stepsVi: [
      'Mở Học viện từ thanh dưới cùng.',
      'Chuyển giữa 5 Học viện, Hồ sơ Kỹ năng & XP, Phòng Lab Tương tác và Video Thuật ngữ Trực quan.',
      'Xem bất kỳ video 16:9 nào kèm phụ đề tiếng Việt hoặc tiếng Anh đồng bộ để nắm chắc kiến trúc AI thực tế.',
    ],
    rulesEn: [
      'Practice drives mastery: shipping real products awards practical XP alongside Academy lessons.',
      'You can also launch related Glossary Videos directly from topics inside this Guide Center.',
    ],
    rulesVi: [
      'Thực hành tạo nên thành thạo: xuất xưởng sản phẩm thật mang lại XP thực tế song song với bài học.',
      'Bạn cũng có thể mở trực tiếp Video Thuật ngữ liên quan ngay từ các chủ đề trong Trung tâm Hướng dẫn này.',
    ],
    mistakesEn: [
      'Skipping the Interactive Labs when first learning how Tokens, Context Windows, and Routing work.',
    ],
    mistakesVi: [
      'Bỏ qua Phòng Lab Tương tác khi mới tìm hiểu cách hoạt động của Token, Context Window và Bộ định tuyến.',
    ],
    relatedTopics: ['providers_models', 'tokens_api_credit', 'ai_agents'],
    relatedGlossaryConcept: 'tokens',
  },
  {
    id: 'saves_settings',
    categoryEn: 'Mastery & System',
    categoryVi: 'Học tập & Hệ thống',
    titleEn: 'Saves, Time Speed, Language & Settings',
    titleVi: 'Lưu game, Tốc độ Thời gian, Ngôn ngữ & Cài đặt',
    summaryEn: 'Control simulation speed, switch among 15 supported languages and 23 display currencies anytime, manage save slots, and safely reset when starting fresh.',
    summaryVi: 'Điều chỉnh tốc độ mô phỏng, chuyển đổi giữa 15 ngôn ngữ và 23 đơn vị tiền tệ mọi lúc, quản lý ô lưu game và khởi động lại an toàn khi cần.',
    whatItDoesEn: 'The top HUD, bottom-right clock cluster, and Pause Menu (Esc) keep all system controls organized without cluttering gameplay.',
    whatItDoesVi: 'Thanh HUD trên cùng, cụm đồng hồ góc dưới phải và Menu Tạm dừng (Esc) gom gọn mọi điều khiển hệ thống mà không làm rối màn hình chơi.',
    stepsEn: [
      'Use the bottom-right clock cluster to pause, adjust simulation speed (0.5x–4x), or Sleep to restore Energy.',
      'Press Esc or click the Menu icon in the top-right corner to Save, Load, open Guide Center, or Reset Game.',
      'Switch language or Mute Sound instantly from the top-right utility bar, or open Settings to pick an independent display currency.',
    ],
    stepsVi: [
      'Dùng cụm đồng hồ góc dưới phải để tạm dừng, chỉnh tốc độ mô phỏng (0.5x–4x) hoặc Ngủ để hồi Năng lượng.',
      'Nhấn Esc hoặc biểu tượng Menu góc trên phải để Lưu, Tải game, mở Trung tâm Hướng dẫn hoặc Chơi lại từ đầu.',
      'Chuyển ngôn ngữ hoặc Tắt/Bật âm thanh ngay tại thanh tiện ích góc trên phải, hoặc mở Cài đặt để chọn đơn vị tiền tệ hiển thị độc lập.',
    ],
    whyItMattersEn: 'Clean separation of system controls prevents accidental resets and lets you experiment freely with save slots.',
    whyItMattersVi: 'Tách biệt gọn các nút hệ thống giúp tránh nhấn nhầm nút xóa dữ liệu và cho phép bạn thử nghiệm chiến lược thoải mái với nhiều ô lưu.',
    rulesEn: [
      'Autosave runs periodically, and you can also create manual save slots in the Pause Menu.',
      'Press Esc to close open modals or open the Pause Menu.',
    ],
    rulesVi: [
      'Game tự động lưu định kỳ và bạn có thể tạo thêm các ô lưu thủ công trong Menu Tạm dừng.',
      'Nhấn Esc để đóng hộp thoại đang mở hoặc mở Menu Tạm dừng.',
    ],
    mistakesEn: [
      'Forgetting to save a manual backup slot before testing an aggressive expansion strategy.',
    ],
    mistakesVi: [
      'Quên lưu thủ công một ô dự phòng trước khi thử nghiệm chiến lược mở rộng mạo hiểm.',
    ],
    relatedTopics: ['getting_started', 'finance_ledger'],
  },
];

export const GUIDE_TOPIC_MAP: Record<GuideTopicId, GuideTopic> = GUIDE_TOPICS.reduce(
  (acc, topic) => {
    acc[topic.id] = topic;
    return acc;
  },
  {} as Record<GuideTopicId, GuideTopic>
);

export const WINDOW_TO_GUIDE_TOPIC: Record<WindowId, GuideTopicId> = {
  work: 'jobs_daily_life',
  development: 'product_development',
  products: 'product_business',
  ai_agents: 'tokens_api_credit',
  studio: 'workshops_upgrades',
  academy: 'academy',
};

export const DEFAULT_GUIDE_PROGRESS: GuideProgressState = {
  completedWalkthroughs: [],
  dismissedHints: [],
  viewedTopics: [],
};

export function loadGuideProgress(): GuideProgressState {
  if (typeof window === 'undefined') return { ...DEFAULT_GUIDE_PROGRESS };
  try {
    const raw = window.localStorage.getItem(GUIDE_PROGRESS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GUIDE_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<GuideProgressState>;
    return {
      completedWalkthroughs: Array.isArray(parsed.completedWalkthroughs)
        ? (parsed.completedWalkthroughs as WalkthroughId[])
        : [],
      dismissedHints: Array.isArray(parsed.dismissedHints)
        ? (parsed.dismissedHints as GuideTopicId[])
        : [],
      viewedTopics: Array.isArray(parsed.viewedTopics)
        ? (parsed.viewedTopics as GuideTopicId[])
        : [],
    };
  } catch {
    return { ...DEFAULT_GUIDE_PROGRESS };
  }
}

export function saveGuideProgress(progress: GuideProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUIDE_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in private browsing modes.
  }
}

export function markGuideTopicViewed(
  progress: GuideProgressState,
  topicId: GuideTopicId
): GuideProgressState {
  if (progress.viewedTopics.includes(topicId)) return progress;
  const next: GuideProgressState = {
    ...progress,
    viewedTopics: [...progress.viewedTopics, topicId],
  };
  saveGuideProgress(next);
  return next;
}

export function markWalkthroughCompleted(
  progress: GuideProgressState,
  walkthroughId: WalkthroughId
): GuideProgressState {
  if (progress.completedWalkthroughs.includes(walkthroughId)) return progress;
  const next: GuideProgressState = {
    ...progress,
    completedWalkthroughs: [...progress.completedWalkthroughs, walkthroughId],
  };
  saveGuideProgress(next);
  return next;
}

export function dismissOnboardingHint(
  progress: GuideProgressState,
  topicId: GuideTopicId
): GuideProgressState {
  if (progress.dismissedHints.includes(topicId)) return progress;
  const next: GuideProgressState = {
    ...progress,
    dismissedHints: [...progress.dismissedHints, topicId],
  };
  saveGuideProgress(next);
  return next;
}
