import { VERIFIED_MEDIA_CATALOG } from '../mediaCatalog';
import { AcademyLesson, AcademyQuestion } from '../types';

export const BUSINESS_LESSONS: AcademyLesson[] = [
  {
    id: 'lesson_biz_m1_foundations',
    academyId: 'business',
    moduleNumber: 1,
    pathId: 'biz_m1',
    level: 1,
    conceptId: 'business_foundations',
    linkedSkill: 'business',
    titleVi: 'Module 1 — Nền tảng Kinh doanh: Doanh thu, Chi phí, Lợi nhuận & Dòng tiền',
    titleEn: 'Module 1 — Business Foundations: Revenue, Fixed/Variable Costs & Cash Flow',
    learningObjectivesVi: [
      'Phân biệt Doanh thu (Revenue) với Lợi nhuận ròng (Net Profit) và Dòng tiền (Cash Flow)',
      'Tách Định phí (tiền thuê, gói AI cố định) và Biến phí (API/server theo lượt dùng)',
    ],
    learningObjectivesEn: [
      'Separate Gross Revenue, Net Profit, and real Cash Flow timing',
      'Distinguish Fixed overhead (rent, monthly plans) from Variable costs (API, server per user)',
    ],
    familiarProblemVi:
      'Một sản phẩm thu về 1.000$ doanh thu tháng này và tưởng mình đang lãi lớn, nhưng cộng tiền thuê nhà, gói AI tháng, API trả theo token và ngân sách quảng cáo lại ra -250$ dòng tiền âm.',
    familiarProblemEn:
      'A studio celebrates $1,000 in gross monthly sales, then realizes rent, AI plans, server bills, and ad spend left them -$250 net cash flow.',
    analogyVi:
      'Ví dụ đời thường: Doanh thu giống tổng tiền thu vào ngăn kéo bán hàng; Lợi nhuận mới là số tiền còn lại sau khi trả tiền hàng, tiền mặt bằng và điện nước.',
    analogyEn:
      'Analogy: Revenue is cash entering the register; Profit is what remains after paying suppliers, rent, and utilities.',
    formalMechanismVi:
      'Net Profit = Revenue - (Fixed Costs + Variable Costs). Trong kinh doanh số, Fixed Costs gồm tiền thuê xưởng và thuê bao tháng cố định; Variable Costs gồm server theo user và API token theo lượt chạy. Cash Flow âm kéo dài sẽ làm vỡ thanh khoản dù đơn hàng đang tăng.',
    formalMechanismEn:
      'Net Profit = Revenue - Fixed Costs - Variable Costs. Digital studios balance fixed rent/subscriptions against variable server/API spend while protecting cash runway.',
    visualType: 'unit_economics',
    visualDemoType: 'business_funnel_breakeven',
    visualCaptionVi:
      'Bảng tương tác Doanh thu vs Định phí + Biến phí giúp thấy ngay điểm hòa vốn.',
    visualCaptionEn:
      'Interactive Revenue vs Fixed + Variable Cost breakdown showing net cash flow.',
    transcriptVi:
      'Khi bạn tăng quy mô phòng làm việc hoặc mua thêm gói AI, Định phí tuần tăng lên — cần chắc chắn dòng thu từ sản phẩm hoặc việc làm bù đắp được.',
    transcriptEn:
      'Higher office tiers raise fixed weekly overhead, requiring sufficient recurring revenue to stay cash-flow positive.',
    definitionVi:
      'Doanh thu cao chưa chắc có lãi: một doanh nghiệp AI bền vững luôn kiểm soát Định phí, Biến phí Token/Server và giữ dòng tiền dương.',
    definitionEn:
      'Revenue is not profit: sustainable AI studios manage fixed overhead, variable compute costs, and cash runway.',
    exampleVi:
      'Chi phí sinh hoạt tuần + gói AI cố định luôn trừ cuối tuần; doanh thu ngày từ sản phẩm phải vượt chi phí server + bảo trì mới sinh lãi ròng.',
    exampleEn:
      'Weekly living/AI expenses must be covered by profitable products and contracts to grow cash reserves.',
    misconceptionVi:
      'Ngộ nhận: "Phần mềm không tốn vốn lưu kho nên cứ bán có tiền là có lãi." Chi phí token AI, hosting và chi phí thu hút khách hàng (CAC) rất dễ ăn mòn toàn bộ doanh thu.',
    misconceptionEn:
      'Misconception: "Software has zero marginal costs." AI tokens, cloud hosting, and acquisition spend quickly consume revenue if mispriced.',
    gameplayBenefitVi:
      'Hiểu báo cáo P&L trong Business Strategy Simulator và tránh phá sản vì mở rộng quá sớm.',
    gameplayBenefitEn:
      'Improves P&L planning and prevents premature over-expansion.',
    sourceReference: 'Y Combinator Startup School — Startup Financials',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
  },
  {
    id: 'lesson_biz_m2_monetization',
    academyId: 'business',
    moduleNumber: 2,
    pathId: 'biz_m2',
    level: 2,
    conceptId: 'monetization_models',
    linkedSkill: 'business',
    titleVi: 'Module 2 — Mô hình Kiếm tiền: SaaS Subscription, Freemium, One-Time & B2B',
    titleEn: 'Module 2 — Monetization Models: Subscription, Freemium, One-Time & B2B',
    learningObjectivesVi: [
      'Chọn mô hình thu tiền phù hợp từng loại sản phẩm (Website, SaaS, B2B, Game)',
      'Định giá theo Giá trị tạo ra (Value-based Pricing) thay vì đoán mò rẻ nhất',
    ],
    learningObjectivesEn: [
      'Match monetization model (SaaS, Freemium, One-time, Usage, B2B) to product value cadence',
      'Apply value-based pricing instead of underpricing purely to attract clicks',
    ],
    familiarProblemVi:
      'Bạn bán một công cụ SaaS tiết kiệm 15 giờ làm việc mỗi tháng cho doanh nghiệp với giá chỉ $2 một lần trọn đời — lượng mua nhiều nhưng chi phí AI hàng tháng cho mỗi khách hàng lên tới $4 khiến càng đông khách càng lỗ.',
    familiarProblemEn:
      'Selling an AI SaaS that burns $4/month in tokens per customer for a $2 one-time lifetime fee loses money on every new signup.',
    formalMechanismVi:
      'Subscription (thuê bao định kỳ) phù hợp sản phẩm dùng lặp lại có chi phí vận hành/AI liên tục. Freemium cần giới hạn chi phí user miễn phí để dẫn tới gói trả phí. One-time hợp công cụ dùng ít gọi API. B2B Pricing bán theo giá trị tiết kiệm/doanh thu mang lại cho doanh nghiệp.',
    formalMechanismEn:
      'Recurring subscriptions align ongoing value with ongoing AI/server costs. Freemium throttles unpaid compute, one-time fits static utilities, and B2B captures higher ACV from team ROI.',
    visualType: 'unit_economics',
    visualDemoType: 'business_funnel_breakeven',
    visualCaptionVi:
      'Mô phỏng 3 chiến lược giá (Quá rẻ vs Giá trị cân bằng vs Quá cao) tác động tới lợi nhuận ròng.',
    visualCaptionEn:
      'Comparing underpriced, balanced value-based, and overpriced tiers on conversion & profit.',
    transcriptVi:
      'Giá quá thấp làm biên lợi nhuận gộp âm; giá hợp lý vừa tạo tỷ lệ chuyển đổi khỏe vừa đủ bù biến phí API & Marketing.',
    transcriptEn:
      'Value-based pricing balances healthy conversion rates with positive contribution margin.',
    definitionVi:
      'Mô hình kiếm tiền và mức giá phải phù hợp tần suất giá trị sản phẩm mang lại và trang trải được biến phí vận hành dài hạn.',
    definitionEn:
      'Monetization models must align recurring value delivery with marginal operating and AI costs.',
    exampleVi:
      'Trong tab Business Strategy Simulator, đổi mô hình từ Ads sang Subscription/B2B làm thay đổi ARPU, conversion rate và ngày hòa vốn.',
    exampleEn:
      'Adjusting monetization and price in Product Business Strategy Simulator reshapes ARPU and break-even timeline.',
    misconceptionVi:
      'Ngộ nhận: "Bắt đầu cứ miễn phí 100% để kéo đông người dùng rồi tính sau." Không có kế hoạch thu tiền sớm dễ khiến bạn nuôi hàng nghìn user không trả xu nào trong khi hết sạch ngân sách.',
    misconceptionEn:
      'Misconception: "Give everything away free forever and monetize later." Charging early validates real willingness to pay.',
    gameplayBenefitVi:
      'Cải thiện quyết định chọn Price & Monetization Model trên Product Details.',
    gameplayBenefitEn:
      'Boosts pricing accuracy in the Business Strategy Simulator.',
    sourceReference: 'Y Combinator — Startup Pricing & Monetization',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['business_foundations'],
  },
  {
    id: 'lesson_biz_m3_funnels',
    academyId: 'business',
    moduleNumber: 3,
    pathId: 'biz_m3',
    level: 3,
    conceptId: 'business_funnels',
    linkedSkill: 'business',
    titleVi: 'Module 3 — Phễu Kinh doanh (Funnel): Traffic -> Leads -> Conversion -> Retention',
    titleEn: 'Module 3 — Business Funnels: Awareness, Acquisition, Conversion & Retention',
    learningObjectivesVi: [
      'Đọc từng tầng phễu: Reach -> Visitors -> Qualified Leads -> Paying Customers',
      'Xác định đúng điểm nghẽn (Bottleneck) thay vì đổ thêm tiền vào sai tầng',
    ],
    learningObjectivesEn: [
      'Track full funnel stages from Awareness through Qualified Leads to Paid Conversion',
      'Pinpoint the exact weakest funnel stage before spending more on ads',
    ],
    familiarProblemVi:
      'Sản phẩm của bạn đạt 5.000 lượt truy cập/ngày nhưng chỉ bán được 2 gói thuê bao/tuần. Bạn lại tiếp tục tăng ngân sách quảng cáo lên gấp 3 mà doanh số vẫn lẹt đẹt.',
    familiarProblemEn:
      'Your site attracts 5,000 daily visitors yet converts only 2 subscribers a week — tripling ad spend barely moves paid revenue.',
    formalMechanismVi:
      'Funnel là chuỗi tỷ lệ chuyển đổi nhân tiếp: Revenue = Visitors × Activation% × Trial/Lead% × Paid Conversion% × Retention. Khi Visitors cao mà Conversion thấp (<0.5%), nút thắt nằm ở thông điệp giá trị, chất lượng trang đích, độ tin cậy/review hoặc mức giá — không phải thiếu traffic.',
    formalMechanismEn:
      'Funnels multiply stage conversion rates sequentially. High traffic with tiny conversion flags an offer, UX trust, review, or pricing bottleneck — not a traffic shortage.',
    visualType: 'business_funnel',
    visualDemoType: 'business_funnel_breakeven',
    visualCaptionVi:
      'Biểu đồ Phễu Kinh doanh 5 tầng hiển thị tỷ lệ rơi rớt ở từng bước.',
    visualCaptionEn:
      '5-stage live Business Funnel highlighting conversion leakage per step.',
    transcriptVi:
      'Nếu Visitors = 2,000 nhưng Paying = 2, sửa trang giá/Onboarding để tăng Conversion gấp đôi hiệu quả ngang bằng kéo thêm 2,000 traffic hoàn toàn miễn phí.',
    transcriptEn:
      'Doubling conversion rate on existing traffic yields the same revenue lift as doubling ad spend at zero extra CAC.',
    definitionVi:
      'Phễu kinh doanh mô hình hóa hành trình biến người biết đến sản phẩm thành khách trả tiền và ở lại lâu dài.',
    definitionEn:
      'A Business Funnel models step-by-step progression from awareness to retained paying customers.',
    exampleVi:
      'Trong Product Details -> Business Funnel, bạn thấy rõ Visitors, Qualified Leads, Conversion Rate và Paying Customers theo ngày.',
    exampleEn:
      'Your Business Funnel panel exposes Visitors, Leads, Conversion Rate, and Paying Customers side by side.',
    misconceptionVi:
      'Ngộ nhận: "Doanh số thấp luôn do thiếu quảng cáo." Thực tế kéo thêm traffic vào phễu hỏng chỉ làm tăng chi phí quảng cáo vô ích.',
    misconceptionEn:
      'Misconception: "Low sales always mean we need more ads." Pouring traffic into a broken funnel wastes acquisition cash.',
    gameplayBenefitVi:
      'Giúp chọn đúng loại Marketing Campaign & nâng cao chuyển đổi chiến dịch.',
    gameplayBenefitEn:
      'Improves funnel conversion efficiency and campaign targeting.',
    sourceReference: 'YC Startup School — Conversion Funnels',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['monetization_models'],
  },
  {
    id: 'lesson_biz_m4_unit_economics',
    academyId: 'business',
    moduleNumber: 4,
    pathId: 'biz_m4',
    level: 4,
    conceptId: 'unit_economics',
    linkedSkill: 'business',
    titleVi: 'Module 4 — Kinh tế Đơn vị (Unit Economics): CAC, LTV, ARPU & Break-Even',
    titleEn: 'Module 4 — Unit Economics: CAC, LTV, ARPU, Gross Margin & Break-Even',
    learningObjectivesVi: [
      'Tính CAC (chi phí thu hút 1 khách), LTV (giá trị trọn đời) và tỷ lệ LTV:CAC chuẩn (>= 3:1)',
      'Tính chính xác Điểm Hòa vốn (Break-Even Point) từ Chi phí đầu tư + Định phí + Lãi gộp đơn vị',
    ],
    learningObjectivesEn: [
      'Compute CAC, LTV, ARPU, Gross Margin, and target >=3:1 LTV:CAC health',
      'Calculate Break-Even payback accurately from fixed/dev costs and contribution margin',
    ],
    familiarProblemVi:
      'Bạn chi $60 quảng cáo để có 1 khách mới trả $25/tháng, nhưng khách dùng trung bình 2 tháng rồi hủy (tổng thu $50, trừ chi phí server/AI $10 còn $40). Bạn tưởng đông khách là thắng, nhưng thật ra đang lỗ -$20 trên từng khách hàng mới!',
    familiarProblemEn:
      'Spending $60 CAC to acquire a $25/month user who churns after 2 months (net $40 gross profit) loses $20 on every single new customer.',
    formalMechanismVi:
      'CAC = Tổng chi phí Sales & Marketing / Số khách trả tiền mới. LTV = (ARPU × Gross Margin%) / Churn Rate%. Break-Even (số tháng hoặc đơn vị hòa vốn) = Chi phí ban đầu / Lợi nhuận ròng tạo ra mỗi kỳ (Contribution Margin - Fixed Costs). Mô hình SaaS khỏe mạnh thường nhắm LTV:CAC >= 3:1.',
    formalMechanismEn:
      'CAC = Acquisition Spend / New Paying Customers. LTV = (ARPU × Gross Margin) / Churn. Break-even = Upfront Cost / Monthly Net Profit. Healthy SaaS targets LTV:CAC >= 3:1.',
    visualType: 'unit_economics',
    visualDemoType: 'business_funnel_breakeven',
    visualCaptionVi:
      'Máy tính trực quan LTV vs CAC và đường hoàn vốn Break-Even theo tháng.',
    visualCaptionEn:
      'Interactive Unit Economics calculator showing LTV:CAC ratio and Break-Even horizon.',
    transcriptVi:
      'Nếu tổng chi phí làm sản phẩm là $600 và mỗi tháng lãi ròng $150, bạn cần đúng 600 / 150 = 4 tháng để hoàn vốn 100%.',
    transcriptEn:
      'With $600 development outlay and $150 monthly net contribution, Break-Even takes 600 / 150 = 4 months.',
    definitionVi:
      'Unit Economics kiểm tra xem trên MỖI 1 khách hàng đơn lẻ, mô hình kinh doanh có đang sinh lời trước khi bạn đổ vốn nhân rộng quy mô hay không.',
    definitionEn:
      'Unit Economics verifies whether acquiring and serving ONE customer yields net value before scaling spend.',
    exampleVi:
      'Thanh Break-Even Analysis trên trang Chi tiết Sản phẩm đối chiếu trực tiếp Tổng tiền AI đã bỏ ra với Lãi ròng tích lũy.',
    exampleEn:
      'The Product Break-Even tracker measures lifetime net profit against initial AI development outlay.',
    misconceptionVi:
      'Ngộ nhận: "Doanh thu/LTV lấy luôn giá bán mà quên trừ chi phí server/token và tỷ lệ rời bỏ (Churn)." Tính thiếu biến phí và churn làm ảo tưởng LTV cao gấp đôi thực tế.',
    misconceptionEn:
      'Misconception: "LTV equals headline price times 12 months." Ignoring gross margin and churn drastically overstates real LTV.',
    gameplayBenefitVi:
      'Cải thiện hiệu quả đầu tư Marketing & tính chính xác chiến lược hoàn vốn.',
    gameplayBenefitEn:
      'Sharpens pricing, CAC efficiency, and break-even execution.',
    sourceReference: 'Y Combinator — LTV, CAC & Break-Even Benchmarks',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['business_funnels'],
  },
  {
    id: 'lesson_biz_m5_marketing',
    academyId: 'business',
    moduleNumber: 5,
    pathId: 'biz_m5',
    level: 5,
    conceptId: 'marketing_channels',
    linkedSkill: 'business',
    titleVi: 'Module 5 — Marketing Thực chiến: Định vị, SEO, Content, Cộng đồng & Paid Ads',
    titleEn: 'Module 5 — Practical Marketing: Positioning, SEO, Content, Community & Ads',
    learningObjectivesVi: [
      'Phân biệt kênh kéo nhanh nhưng tốn tiền (Paid Ads) vs kênh tích lũy bền vững (SEO, Content, Community)',
      'Đọc hiệu quả chiến dịch qua ROI%, CAC và chất lượng giữ chân người dùng từng kênh',
    ],
    learningObjectivesEn: [
      'Balance fast-burn Paid Ads against compounding SEO, Content, and Community acquisition',
      'Evaluate campaign performance using ROI%, CAC, and cohort retention quality',
    ],
    familiarProblemVi:
      'Bạn đốt hết quỹ tiền vào chiến dịch Paid Ads ngay tuần đầu khi sản phẩm mới chỉ đạt 2.5 sao và chưa có review thật — khách bấm vào rồi thoát ngay, tiền hết mà user không ở lại.',
    familiarProblemEn:
      'Spending scarce cash on Paid Ads when a product is unpolished yields expensive one-day visitors who leave poor reviews.',
    formalMechanismVi:
      'Mỗi kênh Marketing có chi phí (CAC), tốc độ, rủi ro và tỷ lệ giữ chân khác nhau: Community & Direct Outreach tốn công nhưng user chất lượng cao (retention tốt); SEO & Content chậm hơn nhưng CAC giảm dần theo thời gian; Paid Ads chỉ hiệu quả khi Unit Economics và chất lượng sản phẩm đã vững.',
    formalMechanismEn:
      'Channels trade upfront spend against cohort retention: Community/Outreach build sticky early users, SEO/Content compound organically, and Paid Ads scale profitably only once product quality and LTV:CAC are proven.',
    visualType: 'business_funnel',
    visualDemoType: 'business_funnel_breakeven',
    visualCaptionVi:
      'So sánh ROI & Retention của Community, SEO/Content và Paid Ads qua các tuần.',
    visualCaptionEn:
      'Channel comparison tracking CAC vs retention quality across marketing campaigns.',
    transcriptVi:
      'Chạy song song các chiến dịch phù hợp giai đoạn (Community + Content khi mới ra mắt, mở rộng Ads khi sản phẩm đã trên 4 sao) giúp tối ưu ROI.',
    transcriptEn:
      'Start with high-signal community/content outreach, then layer paid ads once ratings and margins stabilize.',
    definitionVi:
      'Marketing hiệu quả đưa đúng khách hàng mục tiêu đến đúng kênh với CAC thấp hơn giá trị trọn đời họ mang lại.',
    definitionEn:
      'Effective marketing matches target users to sustainable channels where LTV cleanly exceeds CAC.',
    exampleVi:
      'Trong hệ thống Parallel Marketing, chạy 2–3 chiến dịch bổ trợ nhau giúp tăng Reach mà không phụ thuộc duy nhất vào Ads đắt đỏ.',
    exampleEn:
      'Running complementary parallel campaigns balances fast reach with sustainable organic retention.',
    misconceptionVi:
      'Ngộ nhận: "Chạy quảng cáo trả tiền lúc nào cũng tốt hơn xây cộng đồng." Với ngân sách nhỏ, Community & SEO thường đem lại ROI thực tế cao gấp nhiều lần.',
    misconceptionEn:
      'Misconception: "Paid ads always beat organic channels." Early-stage startups typically earn far higher ROI from targeted community and content.',
    gameplayBenefitVi:
      'Tăng hiệu suất Marketing Reach & ROI% cho mọi chiến dịch trong Vibe Studio.',
    gameplayBenefitEn:
      'Increases Marketing Campaign Reach & Conversion ROI% across products.',
    sourceReference: 'YC Startup School — How to Get Your First Customers',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['unit_economics'],
  },
  {
    id: 'lesson_biz_m6_competition',
    academyId: 'business',
    moduleNumber: 6,
    pathId: 'biz_m6',
    level: 6,
    conceptId: 'market_competition',
    linkedSkill: 'business',
    titleVi: 'Module 6 — Nghiên cứu Thị trường, Cạnh tranh & Định vị Khác biệt',
    titleEn: 'Module 6 — Market Demand, Competitor Analysis & Differentiation',
    learningObjectivesVi: [
      'Đánh giá áp lực cạnh tranh (Competitor Pressure) và khe hở thị trường (Niche)',
      'Tạo khác biệt rõ ràng thay vì sao chép nguyên si sản phẩm lớn đang thống trị',
    ],
    learningObjectivesEn: [
      'Evaluate market demand vs competitor pressure before investing heavy build quotas',
      'Carve defensible niche differentiation rather than cloning crowded incumbents',
    ],
    familiarProblemVi:
      'Bạn tung ra "Công cụ viết văn bản giống hệt sản phẩm hàng đầu, chỉ khác màu logo" vào thị trường bão hòa — người dùng không có lý do gì để chuyển sang dùng sản phẩm mới.',
    familiarProblemEn:
      'Launching a generic clone with a slightly different logo into a crowded market gives users zero reason to switch.',
    formalMechanismVi:
      'Phân tích thị trường kết hợp Market Demand (quy mô nỗi đau thật), Competitor Pressure (sức ép từ đối thủ lớn), Customer Segmentation (phân khúc cụ thể) và Differentiation (lợi thế khác biệt rõ về tốc độ, chuyên sâu ngách, hoặc chi phí).',
    formalMechanismEn:
      'Market strategy evaluates Demand intensity, Competitor pressure, crisp Segmentation, and meaningful Differentiation so a young product earns traction cleanly.',
    visualType: 'product_discovery',
    visualDemoType: 'product_mvp_scope',
    visualCaptionVi:
      'Ma trận Nhu cầu Thị trường vs Áp lực Cạnh tranh cho các phân khúc sản phẩm.',
    visualCaptionEn:
      'Demand vs Competitor Pressure positioning map showing defensible wedges.',
    transcriptVi:
      'Tìm phân khúc ngách có nhu cầu cao nhưng đối thủ lớn bỏ ngỏ giúp sản phẩm đầu tay dễ chiếm lĩnh trước khi mở rộng.',
    transcriptEn:
      'Focused high-demand niches beat head-on commodity battles during early growth.',
    definitionVi:
      'Định vị khác biệt trả lời rõ: "Sản phẩm này dành riêng cho ai và giải quyết tốt hơn lựa chọn hiện tại ở điểm nào?".',
    definitionEn:
      'Differentiation defines who your product serves and why it beats their existing alternative.',
    exampleVi:
      'Kiểm tra `competitorPressure` & `marketDemand` trên Ý tưởng sản phẩm trước khi bấm Build dự án đắt tiền.',
    exampleEn:
      'Evaluating `competitorPressure` and `marketDemand` prevents sinking quotas into low-demand ideas.',
    misconceptionVi:
      'Ngộ nhận: "Đối thủ chưa có ai làm nghĩa là ý tưởng chắc chắn thắng lớn." Đôi khi không có đối thủ vì thị trường không có nhu cầu trả tiền.',
    misconceptionEn:
      'Misconception: "Zero competitors means guaranteed success." Sometimes zero competitors signals zero willingness to pay.',
    gameplayBenefitVi:
      'Tối ưu lựa chọn thị trường và bảo vệ biên lợi nhuận khi cạnh tranh cao.',
    gameplayBenefitEn:
      'Helps select high-potential products with resilient market positioning.',
    sourceReference: 'Y Combinator — Evaluating Startup Ideas',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['marketing_channels'],
  },
  {
    id: 'lesson_biz_m7_finance',
    academyId: 'business',
    moduleNumber: 7,
    pathId: 'biz_m7',
    level: 7,
    conceptId: 'financial_planning',
    linkedSkill: 'business',
    titleVi: 'Module 7 — Hoạch định Tài chính: Ngân sách Tháng, Dự phòng Rủi ro & Burn Rate',
    titleEn: 'Module 7 — Financial Planning: Monthly Budgets, Cash Reserves & Risk',
    learningObjectivesVi: [
      'Tính Runway (số tháng trụ được với quỹ dự phòng hiện tại) và kiểm soát Burn Rate',
      'Đặt hạn mức chi tiêu API (Monthly Spending Cap) để tránh hóa đơn đột biến ngoài ý muốn',
    ],
    learningObjectivesEn: [
      'Manage Cash Reserves, Burn Rate, and safe Runway before major expansions',
      'Enforce API monthly spending caps and separate fixed vs variable budgets',
    ],
    familiarProblemVi:
      'Bạn còn đúng $350 tiền mặt, liền ký 2 gói AI đắt tiền + nâng cấp văn phòng lớn mà không giữ quỹ dự phòng — tuần sau chi phí cố định đến hạn, gói AI bị tạm ngưng giữa lúc dự án đang chạy.',
    familiarProblemEn:
      'With $350 cash left, committing to expensive subscriptions and higher office rent leaves zero reserve — weekly bills trigger sudden account suspension mid-project.',
    formalMechanismVi:
      'Hoạch định tài chính duy trì Quỹ Dự phòng (tối thiểu 2–4 tuần định phí + ngân sách API), phân bổ ngân sách theo ưu tiên ROI và dùng cơ chế bảo vệ như Spending Cap & Auto-Recharge có kiểm soát.',
    formalMechanismEn:
      'Financial planning preserves runway reserves, scales fixed commitments only after recurring revenue covers them, and protects API budgets with spending caps.',
    visualType: 'unit_economics',
    visualDemoType: 'provider_quota_billing',
    visualCaptionVi:
      'Mô phỏng Phân bổ Ngân sách tháng, Spending Cap API & Quỹ dự phòng an toàn.',
    visualCaptionEn:
      'Simulating Monthly Budget Cap, Prepaid API credits, and Runway protection.',
    transcriptVi:
      'Đặt Monthly Spending Cap giúp kiểm soát tối đa hóa đơn API Pay-as-you-go ngay cả khi Agent gặp vòng lặp bất thường.',
    transcriptEn:
      'API monthly spending caps prevent runaway bills if an agent loop consumes unexpected tokens.',
    definitionVi:
      'Quản trị tài chính lành mạnh giữ cân bằng giữa tốc độ đầu tư tăng trưởng và vùng an toàn thanh khoản.',
    definitionEn:
      'Disciplined financial planning balances growth investment with resilient cash reserves.',
    exampleVi:
      'Chỉ mở khóa Stage 2–4 văn phòng mới khi Doanh thu định kỳ hàng ngày đủ gánh tiền thuê tuần mới.',
    exampleEn:
      'Expanding facility stages only when recurring daily revenue covers upgraded weekly rent preserves healthy cash.',
    misconceptionVi:
      'Ngộ nhận: "API Pay-as-you-go $25 rẻ hơn gói tháng và dùng tẹt ga không giới hạn." API trả theo từng Token thật nên cần nạp Prepaid Credit và đặt Spending Cap chặt chẽ!',
    misconceptionEn:
      'Misconception: "Pay-as-you-go API is a cheap unlimited flat subscription." Real usage-based APIs bill every token from prepaid credits up to your spending cap.',
    gameplayBenefitVi:
      'Tối ưu ngân sách Provider Plan/API và mở khóa điều kiện tài chính nâng cấp Xưởng.',
    gameplayBenefitEn:
      'Improves Provider budget allocation and Business prerequisites for late-game expansion.',
    sourceReference: 'AetherMind Billing & YC Runway Management',
    externalReferences: [
      VERIFIED_MEDIA_CATALOG.openai_billing_separation,
      VERIFIED_MEDIA_CATALOG.yc_startup_library,
    ],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['unit_economics'],
  },
  {
    id: 'lesson_biz_m8_growth',
    academyId: 'business',
    moduleNumber: 8,
    pathId: 'biz_m8',
    level: 8,
    conceptId: 'sustainable_growth',
    linkedSkill: 'business',
    titleVi: 'Module 8 — Tăng trưởng Bền vững: Giữ chân, Mở rộng Doanh thu & Quy mô Vận hành',
    titleEn: 'Module 8 — Sustainable Growth, Expansion Revenue & Operational Scalability',
    learningObjectivesVi: [
      'Kết hợp Acquisition + Retention + Expansion (nâng cấp phiên bản/giá trị) thành động cơ tăng trưởng kép',
      'Mở rộng quy mô công ty dựa trên nền tảng hạ tầng và sản phẩm sinh lời ổn định',
    ],
    learningObjectivesEn: [
      'Combine retention, pricing experiments, and versioned expansion into compounding growth',
      'Scale multi-product operations profitably without exploding support or compute overhead',
    ],
    familiarProblemVi:
      'Một công ty mở cùng lúc 5 dự án khi chưa có sản phẩm nào hòa vốn, chi phí vận hành hàng tuần phình gấp 4 lần trong khi chất lượng đánh giá tụt xuống 2.8 sao.',
    familiarProblemEn:
      'Running five unpolished projects simultaneously quadruples weekly overhead while ratings slide down to 2.8 stars.',
    formalMechanismVi:
      'Tăng trưởng bền vững đi theo trình tự: Product-Market Fit vững trên sản phẩm lõi -> Tối ưu Unit Economics -> Tái đầu tư lợi nhuận mở rộng hạ tầng, nâng cấp sản phẩm kế tiếp và đa dạng nguồn thu.',
    formalMechanismEn:
      'Sustainable scaling compounds proven PMF products, positive unit economics, and disciplined infrastructure upgrades rather than blind expansion.',
    visualType: 'unit_economics',
    visualDemoType: 'business_funnel_breakeven',
    visualCaptionVi:
      'Vòng lặp tăng trưởng kép từ Sản phẩm tốt -> Lãi ròng -> Hạ tầng Xưởng -> Danh mục Đa sản phẩm.',
    visualCaptionEn:
      'Compounding growth flywheel linking product quality, net profit, and Vibe Studio scaling.',
    transcriptVi:
      'Đưa sản phẩm đầu tay đạt lãi ròng ổn định trước rồi tái đầu tư vào Nhà xưởng, nâng cấp Cloud Auto-Scaler và đội ngũ song song.',
    transcriptEn:
      'Reinvest net profits from profitable flagship products into higher factory stages and infra efficiency.',
    definitionVi:
      'Tăng trưởng bền vững là mở rộng quy mô doanh thu và số lượng sản phẩm trên nền lãi gộp dương, tỷ lệ giữ chân cao và hạ tầng tự động kiểm soát chi phí.',
    definitionEn:
      'Sustainable growth scales multi-product revenue upon high retention, healthy margins, and scalable infrastructure.',
    exampleVi:
      'Từ Phòng trọ nhỏ -> Startup Studio -> Vibe Studio Campus với danh mục 3+ sản phẩm đều có dòng tiền dương.',
    exampleEn:
      'Evolving from a tiny rented room to an Vibe Studio Campus powered by profitable live products.',
    misconceptionVi:
      'Ngộ nhận: "Tăng trưởng nhanh bằng mọi giá quan trọng hơn lợi nhuận đơn vị." Mô hình âm vốn trên mỗi khách hàng càng mở rộng càng sập nhanh.',
    misconceptionEn:
      'Misconception: "Growth at all costs always works out later." Scaling negative unit economics only accelerates insolvency.',
    gameplayBenefitVi:
      'Đáp ứng điều kiện Business cấp cao để mở các giai đoạn Vibe Studio Campus.',
    gameplayBenefitEn:
      'Satisfies Business skill prerequisites for late-game Vibe Studio expansion.',
    sourceReference: 'Y Combinator — Sustainable Startup Growth',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['financial_planning', 'market_competition'],
    unlocksCapabilityVi: 'Điều kiện Kinh doanh mở Tổ hợp Vibe Studio Campus',
    unlocksCapabilityEn: 'Business Prerequisite for Vibe Studio Campus',
  },
];

export const BUSINESS_QUESTIONS: AcademyQuestion[] = [
  {
    questionId: 'q_biz_m2_1',
    lessonId: 'lesson_biz_m2_monetization',
    conceptId: 'monetization_models',
    kind: 'business_strategy',
    difficulty: 'applied',
    questionVi: 'Thử thách "Chọn Chiến lược Giá tốt hơn": App AI của bạn tốn trung bình $2.50 chi phí token/tháng cho mỗi user trả phí. So sánh 3 phương án:\n• A: Thu $5 một lần trọn đời (1.200 người mua)\n• B: Thu $12/tháng (500 khách thuê bao, giữ chân trung bình 6 tháng)\n• C: Thu $99/tháng cho cá nhân (12 khách mua).\nPhương án nào sinh tổng lợi nhuận kỳ vọng bền vững cao nhất?',
    questionEn: 'Challenge "Choose Better Pricing Strategy": Your AI app incurs $2.50/month token cost per active user. Compare:\n• A: $5 one-time lifetime (1,200 buyers)\n• B: $12/month subscription (500 subscribers, avg 6-month lifetime)\n• C: $99/month consumer hobby plan (12 subscribers).\nWhich maximizes sustainable profit?',
    visualAsset: 'unit_economics',
    options: [
      {
        id: 'b',
        labelVi: 'Phương án B ($12/tháng) — Biên lãi ~$9.50/tháng/khách × 6 tháng = ~$57/khách => +$28,500 lợi nhuận gộp dương ổn định',
        labelEn: 'Option B ($12/mo) — +$9.50/mo margin × 6 months = $57 gross profit/user ($28,500 total)',
      },
      {
        id: 'a',
        labelVi: 'Phương án A ($5 trọn đời) vì có tận 1.200 người mua đông nhất',
        labelEn: 'Option A ($5 lifetime) because 1,200 buyers is largest',
        distractorExplanationVi: 'Bẫy chí mạng! Sau 6 tháng, mỗi khách dùng tốn $15 tiền token mà chỉ trả $5 => càng bán càng lỗ -$12,000!',
        distractorExplanationEn: 'Marginal token costs ($15 over 6 months) dwarf the $5 one-time fee, causing heavy losses.',
      },
      {
        id: 'c',
        labelVi: 'Phương án C ($99/tháng) để lấy doanh thu cao trên từng người',
        labelEn: 'Option C ($99/mo consumer) for maximum ARPU',
        distractorExplanationVi: 'Mức $99 quá cao với khách cá nhân nên tổng quy mô lợi nhuận ($96.5 × 6 × 12 ≈ $6,948) thấp hơn nhiều so với B.',
        distractorExplanationEn: 'Volume collapses to 12 users, yielding ~4x lower gross profit than Option B.',
      },
    ],
    correctAnswer: 'b',
    explanationVi: 'Thuê bao $12/tháng vừa khớp với chi phí AI phát sinh hàng tháng vừa giữ chuyển đổi tốt (500 khách), tạo lợi nhuận vượt trội cả A (lỗ biến phí) lẫn C (quá đắt).',
    explanationEn: 'Option B aligns recurring pricing with recurring AI compute costs while converting 500 users sustainably.',
    learningObjectiveVi: 'So sánh lợi nhuận kỳ vọng giữa các mô hình giá.',
    learningObjectiveEn: 'Compare net unit economics across pricing options.',
    gameplayTipVi: 'Áp dụng bài toán này khi chỉnh giá trong Product Business Strategy Simulator!',
    gameplayTipEn: 'Apply this exact margin check inside your Product Business Simulator.',
  },
  {
    questionId: 'q_biz_m3_1',
    lessonId: 'lesson_biz_m3_funnels',
    conceptId: 'business_funnels',
    kind: 'diagnose_bug',
    difficulty: 'applied',
    visualPromptKind: 'funnel_bottleneck',
    visualSnippet: 'Daily Visitors: 4,200 (↑ +40%)\nActivated Trial: 1,100 (26%)\nPaid Subscriptions: 6 (0.14% overall)',
    questionVi: 'Thử thách "Chẩn đoán Phễu Hỏng": Lưu lượng truy cập rất cao (4.200/ngày) và có 1.100 người vào dùng thử, nhưng chỉ có 6 khách nâng cấp trả tiền (tỷ lệ chuyển đổi trả phí từ dùng thử chỉ 0.5%). Nút thắt ở đâu và thí nghiệm tiếp theo là gì?',
    questionEn: 'Challenge "Diagnose a Broken Funnel": Traffic is strong (4,200/day, 1,100 trials), yet only 6 convert to paid (0.5% trial-to-paid). What is the primary bottleneck and next experiment?',
    visualAsset: 'business_funnel',
    options: [
      {
        id: 'a',
        labelVi: 'Nút thắt nằm ở Bước Chuyển đổi Trả phí & Đề xuất Giá trị sau Trial; cần thí nghiệm lại Onboarding/Paywall & lý do nâng cấp thay vì mua thêm Ads',
        labelEn: 'Bottleneck is Trial-to-Paid Conversion & Value Proposition; run onboarding/pricing clarity experiments instead of buying more ads',
      },
      {
        id: 'b',
        labelVi: 'Thiếu khách truy cập — phải vay tiền đốt thêm 3x ngân sách quảng cáo ngay',
        labelEn: 'Traffic shortage — triple Paid Ads spend immediately',
        distractorExplanationVi: '4.200 lượt truy cập mỗi ngày không hề thiếu; tăng quảng cáo chỉ làm tốn thêm CAC trên phễu chưa chuyển đổi được.',
        distractorExplanationEn: '4,200 daily visitors proves awareness works; scaling ads before fixing 0.5% trial conversion burns cash.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Khi Visitor -> Trial ổn nhưng Trial -> Paid gần bằng 0, hãy kiểm tra trải nghiệm trong Trial, bảng giá và review người dùng thật trước khi đẩy thêm lưu lượng.',
    explanationEn: 'Strong top-of-funnel plus weak trial-to-paid conversion isolates an offer/pricing/value gap inside the product.',
    learningObjectiveVi: 'Chẩn đoán đúng điểm nghẽn trên Business Funnel.',
    learningObjectiveEn: 'Isolate conversion bottlenecks in live funnels.',
    gameplayTipVi: 'Xem ngay biểu đồ Funnel và User Review trong tab Product Details để tìm lỗi tương tự.',
    gameplayTipEn: 'Inspect Conversion & User Reviews inside Product Details before scaling ad spend.',
  },
  {
    questionId: 'q_biz_m4_1',
    lessonId: 'lesson_biz_m4_unit_economics',
    conceptId: 'unit_economics',
    kind: 'short_answer',
    difficulty: 'mastery',
    questionVi: 'Thử thách "Tính Điểm Hòa Vốn (Break-Even)": Chi phí phát triển sản phẩm AI ban đầu là $1,200. Sau khi ra mắt, sản phẩm mang lại doanh thu $450/tháng, chi phí server & bảo trì là $150/tháng (tức lãi ròng $300/tháng). Cần bao nhiêu THÁNG để sản phẩm hòa vốn? (Nhập số tháng)',
    questionEn: 'Challenge "Calculate Break-Even": Upfront AI product development cost is $1,200. Monthly revenue is $450 while server & maintenance cost $150/mo (yielding $300/mo net profit). How many MONTHS to break even? (Enter number)',
    visualAsset: 'unit_economics',
    options: [],
    numericTarget: { value: 4, tolerance: 0.05 },
    acceptedKeywords: ['4', '4 thang', '4 months'],
    correctAnswer: '4',
    explanationVi: 'Lợi nhuận ròng hàng tháng = $450 - $150 = $300/tháng. Thời gian hòa vốn = Chi phí ban đầu ($1,200) / Lãi ròng mỗi tháng ($300) = đúng 4 tháng.',
    explanationEn: 'Monthly net contribution = $450 - $150 = $300/mo. Break-Even = $1,200 / $300 = 4 months.',
    learningObjectiveVi: 'Tính toán chính xác Break-Even từ dữ liệu tài chính thực tế.',
    learningObjectiveEn: 'Compute Break-Even payback duration accurately.',
    gameplayTipVi: 'Đây chính là công thức hệ thống dùng cho thanh Break-Even % của mọi sản phẩm trong Xưởng.',
    gameplayTipEn: 'Your portfolio Break-Even progress bar computes net lifetime return against development cost.',
  },
  {
    questionId: 'q_biz_m4_2',
    lessonId: 'lesson_biz_m4_unit_economics',
    conceptId: 'unit_economics',
    kind: 'single_choice',
    difficulty: 'applied',
    questionVi: 'Một công cụ SaaS có ARPU $30/tháng, Biên lợi nhuận gộp 80% ($24 lãi gộp/tháng), tỷ lệ rời bỏ Churn 10%/tháng (tuổi thọ trung bình 10 tháng -> LTV = $240). Mức chi phí thu hút khách CAC tối đa bao nhiêu để giữ tỷ lệ chuẩn LTV:CAC >= 3:1?',
    questionEn: 'A SaaS product has LTV = $240 ($30 ARPU, 80% gross margin, 10% monthly churn). What is the maximum CAC to maintain a healthy 3:1 LTV:CAC benchmark?',
    visualAsset: 'unit_economics',
    options: [
      { id: 'a', labelVi: '$80 trở xuống (vì 240 / 3 = $80)', labelEn: '$80 or less ($240 / 3 = $80)' },
      { id: 'b', labelVi: '$240 — miễn hòa vốn ngay ở CAC là được', labelEn: '$240 — breaking even on LTV:CAC 1:1 is enough', distractorExplanationVi: 'Tỷ lệ 1:1 không đủ bù chi phí cố định (lương, thuê nhà, R&D) và rủi ro churn tăng.', distractorExplanationEn: '1:1 LTV:CAC leaves zero margin for fixed overhead and R&D.' },
      { id: 'c', labelVi: '$300 — lỗ trước chút rồi tính sau', labelEn: '$300 — acquire now regardless of margin', distractorExplanationVi: 'CAC lớn hơn LTV khiến bạn mất $60 cho mỗi khách hàng mới!', distractorExplanationEn: 'CAC above LTV loses $60 on every acquired user.' },
    ],
    correctAnswer: 'a',
    explanationVi: 'LTV = $240 chia cho ngưỡng 3:1 cho giới hạn CAC tối đa = $80, vừa có lãi tái đầu tư vừa có vùng đệm an toàn.',
    explanationEn: '$240 LTV divided by 3 yields an $80 maximum CAC target.',
    learningObjectiveVi: 'Áp dụng chuẩn LTV:CAC >= 3:1 vào quyết định ngân sách Marketing.',
    learningObjectiveEn: 'Apply the 3:1 LTV:CAC threshold to marketing budget decisions.',
    gameplayTipVi: 'Giữ CAC Marketing thấp hơn 1/3 LTV giúp Xưởng tăng trưởng tiền mặt đều đặn.',
    gameplayTipEn: 'Keeping Marketing CAC below one-third of LTV builds healthy cash reserves.',
  },
  {
    questionId: 'q_biz_m1_1',
    lessonId: 'lesson_biz_m1_foundations',
    conceptId: 'business_foundations',
    kind: 'single_choice',
    difficulty: 'foundational',
    questionVi: 'Một công cụ AI thu về $1,000 doanh thu tháng này, nhưng tốn $700 tiền Token/API, $250 quảng cáo và $300 tiền thuê văn phòng. Lợi nhuận ròng thực sự là bao nhiêu?',
    questionEn: 'An AI tool generates $1,000 monthly revenue, while spending $700 on AI compute, $250 on ads, and $300 on office overhead. What is the real net profit?',
    visualAsset: 'unit_economics',
    options: [
      { id: 'a', labelVi: 'Lỗ ròng -$250 — cần giảm chi phí AI/quảng cáo hoặc tăng ARPU ngay', labelEn: '-$250 net loss — unit cost or pricing must improve immediately' },
      { id: 'b', labelVi: 'Lãi +$1,000 vì cứ có người trả tiền là lời', labelEn: '+$1,000 profit because revenue arrived', distractorExplanationVi: 'Nhầm giữa Doanh thu gộp (Revenue) và Lợi nhuận ròng (Net Profit = Revenue - Costs).', distractorExplanationEn: 'Confuses top-line revenue with bottom-line profit after real costs.' },
    ],
    correctAnswer: 'a',
    explanationVi: '$1,000 - ($700 + $250 + $300) = -$250. Doanh nghiệp chỉ sống được nhờ Lợi nhuận ròng và dòng tiền dương.',
    explanationEn: '$1,000 minus $1,250 total cost equals -$250 net loss.',
    learningObjectiveVi: 'Phân biệt Revenue vs Net Profit.',
    learningObjectiveEn: 'Distinguish top-line revenue from net profit.',
    gameplayTipVi: 'Luôn theo dõi Net Daily Profit trong bảng tài chính Sản phẩm.',
    gameplayTipEn: 'Watch Net Daily Profit rather than gross revenue alone.',
  },
  {
    questionId: 'q_biz_m5_1',
    lessonId: 'lesson_biz_m5_marketing',
    conceptId: 'marketing_channels',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Sản phẩm của bạn vừa sửa xong 2 lỗi nghiêm trọng và có ngân sách marketing nhỏ ($40). Chiến lược tiếp cận đầu tiên hợp lý nhất là gì?',
    questionEn: 'Your newly shipped B2B tool fixed its critical bugs and has a lean $40 launch budget. Best initial acquisition channel?',
    visualAsset: 'business_funnel',
    options: [
      { id: 'a', labelVi: 'Kết hợp Outreach trực tiếp tới tệp khách hàng mục tiêu + Content hữu ích hướng dẫn đúng nỗi đau', labelEn: 'Targeted founder outreach plus pain-focused educational content' },
      { id: 'b', labelVi: 'Đốt hết $40 chạy quảng cáo đại trà cho mọi độ tuổi không nhắm mục tiêu', labelEn: 'Blast un-targeted broad display ads everywhere', distractorExplanationVi: 'Quảng cáo đại trà không nhắm tệp khiến CAC vọt cao và conversion cực thấp.', distractorExplanationEn: 'Untargeted ad blasts burn lean budgets with dismal conversion.' },
    ],
    correctAnswer: 'a',
    explanationVi: 'Khi vốn còn mỏng, tiếp cận đúng ngách và nội dung giải quyết nỗi đau mang lại người dùng chất lượng và giữ chân cao.',
    explanationEn: 'Targeted outreach and helpful pain-point content acquire high-intent early users cost-effectively.',
    learningObjectiveVi: 'Chọn kênh Marketing theo quy mô ngân sách.',
    learningObjectiveEn: 'Select capital-efficient marketing channels.',
    gameplayTipVi: 'Chạy song song các chiến dịch phù hợp trên sản phẩm ổn định để tối đa ROI.',
    gameplayTipEn: 'Pair healthy products with targeted multi-channel campaigns.',
  },
  {
    questionId: 'q_biz_m6_1',
    lessonId: 'lesson_biz_m6_competition',
    conceptId: 'competitive_strategy',
    kind: 'single_choice',
    difficulty: 'applied',
    questionVi: 'Khi đứng trước đối thủ lớn nhiều tính năng, sản phẩm mới của studio nhỏ thắng bằng cách nào?',
    questionEn: 'Facing a bloated incumbent with 10x budget, how does a small AI studio win a wedge cleanly?',
    visualAsset: 'product_discovery',
    options: [
      { id: 'a', labelVi: 'Đánh vào phân khúc ngách cụ thể với quy trình nhanh gấp 3 lần và UX tập trung đúng việc đó', labelEn: 'Win a focused niche with 3x faster workflow and opinionated simplicity' },
      { id: 'b', labelVi: 'Cố sao chép toàn bộ 100 tính năng của họ ngay trong v1.0', labelEn: 'Clone all 100 enterprise features inside v1.0', distractorExplanationVi: 'Cố chạy đua 100 tính năng làm cạn token và chất lượng đều tầm thường.', distractorExplanationEn: 'Cloning bloated feature checklists spreads quota thin and dilutes quality.' },
    ],
    correctAnswer: 'a',
    explanationVi: 'Sự chuyên sâu vào ngách bỏ ngỏ và tốc độ trải nghiệm vượt trội là lợi thế bất đối xứng của studio nhỏ.',
    explanationEn: 'Niche specialization and crisp focused UX give lean studios an asymmetric advantage.',
    learningObjectiveVi: 'Định vị lợi thế cạnh tranh cho sản phẩm ngách.',
    learningObjectiveEn: 'Position focused niche advantages.',
    gameplayTipVi: 'Ưu tiên ý tưởng có Demand cao và Focus rõ khi khởi nghiệp.',
    gameplayTipEn: 'Prioritize crisp high-demand niches in Product Ideas.',
  },
  {
    questionId: 'q_biz_m8_1',
    lessonId: 'lesson_biz_m8_growth',
    conceptId: 'sustainable_growth',
    kind: 'business_strategy',
    difficulty: 'mastery',
    questionVi: 'Danh mục của bạn đã có 3 sản phẩm ổn định với lãi ròng dương. Bước mở rộng bền vững tiếp theo là gì?',
    questionEn: 'Your portfolio now has 3 profitable live products. What is the healthiest sustainable growth move?',
    visualAsset: 'unit_economics',
    options: [
      { id: 'a', labelVi: 'Tái đầu tư lãi ròng mở rộng Facility Stage + nâng cấp hạ tầng giảm chi phí Hosting & mở rộng slot AI song song', labelEn: 'Reinvest recurring profits into higher Facility Stages, hosting optimization, and parallel AI capacity' },
      { id: 'b', labelVi: 'Dừng mọi nâng cấp, chỉ ngồi bấm nút nhận tiền và bỏ mặc lỗi phát sinh', labelEn: 'Freeze all upgrades and neglect incoming customer issues', distractorExplanationVi: 'Bỏ mặc bảo trì và chất lượng khiến rating tụt dốc và khách rời bỏ dần.', distractorExplanationEn: 'Neglecting product health erodes ratings and shrinks recurring revenue.' },
    ],
    correctAnswer: 'a',
    explanationVi: 'Tái đầu tư vào hạ tầng giảm chi phí đơn vị (Hosting/QA/Rework) và năng lực song song tạo vòng xoáy tăng trưởng kép.',
    explanationEn: 'Reinvesting profit into unit-cost reductions and parallel capacity builds compounding factory scale.',
    learningObjectiveVi: 'Kết hợp tăng trưởng sản phẩm và mở rộng hạ tầng.',
    learningObjectiveEn: 'Connect portfolio profits to facility scaling.',
    gameplayTipVi: 'Đây là con đường chuẩn lên Stage 4–7 Vibe Studio Campus.',
    gameplayTipEn: 'Drives healthy progression through Facility Stages 4–7.',
  },
  {
    questionId: 'q_biz_m7_1',
    lessonId: 'lesson_biz_m7_finance',
    conceptId: 'financial_planning',
    kind: 'true_false',
    difficulty: 'applied',
    questionVi: 'Đúng hay Sai: Tài khoản API Pay-as-you-go khác với Gói thuê bao tháng ở chỗ bạn nạp Prepaid Credit, trả tiền thật theo từng Token Model sử dụng và nên đặt Monthly Spending Cap để tránh vượt ngân sách.',
    questionEn: 'True or False: API Pay-as-you-go differs from a fixed monthly subscription by billing actual per-model token costs from prepaid credits under a monthly spending cap.',
    visualAsset: 'accounts_quota',
    options: [
      { id: 'true', labelVi: 'Đúng — API PAYG tính tiền theo mức dùng thực tế từ quỹ nạp trước + giới hạn chi tiêu tháng', labelEn: 'True — Usage-based API bills real token spend against prepaid credits and a spending cap' },
      { id: 'false', labelVi: 'Sai — API PAYG là gói $25/tháng cho chạy miễn phí 120 triệu token', labelEn: 'False — API PAYG is a $25 flat plan granting 120M free tokens', distractorExplanationVi: 'Đó chính là lỗi kinh tế cũ! Thực tế API luôn tính tiền từng token vào số dư Prepaid Credit.', distractorExplanationEn: 'Real API billing deducts per-model token rates from prepaid credits.' },
    ],
    correctAnswer: 'true',
    explanationVi: 'Nhà cung cấp AI tách biệt rạch ròi Thuê bao tháng (giới hạn 5h/tuần theo gói) và API Pay-as-you-go (trả tiền từng 1M token thực tế bằng Prepaid Credit + Spending Cap).',
    explanationEn: 'Providers cleanly separate fixed subscription quota tiers from usage-based API prepaid credits and monthly caps.',
    learningObjectiveVi: 'Phân biệt chính xác mô hình tính phí Subscription vs API Pay-as-you-go.',
    learningObjectiveEn: 'Separate Subscription billing from usage-based API Prepaid Credits.',
    gameplayTipVi: 'Quản lý API Prepaid Balance + Auto-Recharge giúp đội Agent chạy mượt mà không vỡ ngân sách.',
    gameplayTipEn: 'Monitor prepaid balances and monthly caps in the AI Agents panel.',
  },
];
