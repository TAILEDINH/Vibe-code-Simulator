import { VERIFIED_MEDIA_CATALOG } from '../mediaCatalog';
import { AcademyLesson, AcademyQuestion } from '../types';

export const PRODUCT_LESSONS: AcademyLesson[] = [
  {
    id: 'lesson_prod_m1_thinking',
    academyId: 'product',
    moduleNumber: 1,
    pathId: 'prod_m1',
    level: 1,
    conceptId: 'product_thinking',
    linkedSkill: 'product',
    titleVi: 'Module 1 — Tư duy Sản phẩm: Giải quyết Vấn đề vs Nhồi Tính năng',
    titleEn: 'Module 1 — Product Thinking: Solving User Problems vs Feature Lists',
    learningObjectivesVi: [
      'Phân biệt Sản phẩm mang lại kết quả thực (Outcome) với danh sách tính năng rời rạc (Output)',
      'Xác định tuyên bố giá trị cốt lõi (Value Proposition) cho đúng nhóm người dùng',
    ],
    learningObjectivesEn: [
      'Distinguish user outcomes from mere feature checklists',
      'Articulate a sharp value proposition tied to a painful user job',
    ],
    familiarProblemVi:
      'Một đội phát triển hào hứng xây dựng 18 tính năng AI lấp lánh, nhưng sau ngày ra mắt không ai dùng quá 2 phút vì sản phẩm không giải quyết xong trọn vẹn 1 nhu cầu rõ ràng nào.',
    familiarProblemEn:
      'A team ships 18 flashy AI buttons, yet users leave after 2 minutes because none of them cleanly finishes a painful real-world job.',
    analogyVi:
      'Ví dụ đời thường: Khách hàng mua máy khoan không phải vì họ thích mũi khoan quay, mà vì họ cần "một cái lỗ gọn trên tường để treo tranh".',
    analogyEn:
      'Analogy: Customers do not want a quarter-inch drill bit — they want a clean quarter-inch hole to hang their frame.',
    formalMechanismVi:
      'Product Thinking xuất phát từ Vấn đề người dùng (Pain Point) -> Kết quả mong muốn (Outcome) -> Đề xuất giá trị (Value Proposition), rồi mới chọn tính năng tối thiểu tạo ra giá trị đó.',
    formalMechanismEn:
      'Product Thinking anchors on User Problem -> Desired Outcome -> Value Proposition before selecting the minimal feature set that delivers it.',
    visualType: 'product_discovery',
    visualDemoType: 'product_mvp_scope',
    visualCaptionVi:
      'So sánh Sản phẩm chạy theo tính năng rời rạc vs Sản phẩm đi từ Vấn đề -> Giá trị.',
    visualCaptionEn:
      'Comparing feature-factory output vs problem-driven product outcomes.',
    transcriptVi:
      'Mỗi tính năng được chọn phải chứng minh nó giải quyết trực tiếp bước nghẽn nào của người dùng mục tiêu.',
    transcriptEn:
      'Every feature must prove which concrete user bottleneck it removes.',
    definitionVi:
      'Sản phẩm tốt được đo bằng giá trị thay đổi thực tế cho người dùng (Outcome), không phải tổng số nút bấm được lập trình (Output).',
    definitionEn:
      'A product is measured by user outcomes achieved, not raw feature volume shipped.',
    exampleVi:
      'Khi chọn Ý tưởng trên Idea Board, ý tưởng giải quyết đúng nỗi đau rõ ràng có `marketDemand` thực tế và giữ chân người dùng tốt hơn nhiều.',
    exampleEn:
      'Ideas solving acute pain points achieve higher retention and rating after launch.',
    misconceptionVi:
      'Ngộ nhận: "Thêm nhiều tính năng hơn đối thủ tự động khiến sản phẩm thắng." Quá nhiều tính năng thừa làm giao diện nặng và loãng giá trị cốt lõi.',
    misconceptionEn:
      'Misconception: "More features automatically beat competitors." Feature bloat buries core value and doubles maintenance cost.',
    gameplayBenefitVi:
      'Nâng chất lượng phân tích Market Fit và định vị sản phẩm ngay trên Bảng Ý tưởng.',
    gameplayBenefitEn:
      'Improves product clarity and early Market Fit ratings.',
    sourceReference: 'Y Combinator Startup School — Understanding User Problems',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
  },
  {
    id: 'lesson_prod_m2_research',
    academyId: 'product',
    moduleNumber: 2,
    pathId: 'prod_m2',
    level: 2,
    conceptId: 'user_research',
    linkedSkill: 'product',
    titleVi: 'Module 2 — Nghiên cứu Người dùng: Phỏng vấn, Quan sát & Tránh Thiên kiến',
    titleEn: 'Module 2 — User Research: Interviews, Behavioral Evidence & Research Bias',
    learningObjectivesVi: [
      'Đặt câu hỏi dựa trên hành vi quá khứ thay vì hỏi giả định tương lai ("Bạn có mua không?")',
      'Tránh Confirmation Bias khi đọc phản hồi và khảo sát khách hàng',
    ],
    learningObjectivesEn: [
      'Focus interviews on concrete past behavior rather than hypothetical future promises',
      'Guard against confirmation and leading-question biases in user research',
    ],
    familiarProblemVi:
      'Bạn hỏi 20 người quen: "Nếu mình làm app này bạn có dùng không?", ai cũng lịch sự đáp "Hay lắm, chắc chắn dùng!" — nhưng khi ra mắt chỉ có 1 người tải.',
    familiarProblemEn:
      'You ask 20 acquaintances "Would you buy my app?" and everyone politely says yes — then nobody pays at launch.',
    formalMechanismVi:
      'Nghiên cứu người dùng đáng tin cậy dựa trên bằng chứng hành vi thực tế (họ đã làm gì tuần qua, tốn bao nhiêu giờ/tiền khắc phục vấn đề?) kết hợp quan sát thực địa và kiểm chứng giả định.',
    formalMechanismEn:
      'Reliable research validates real behavior (past workarounds, time/money spent) and observational usability tests rather than leading hypothetical questions.',
    visualType: 'product_discovery',
    visualDemoType: 'product_mvp_scope',
    visualCaptionVi:
      'Đối chiếu câu hỏi dẫn dắt sai lệch vs câu hỏi hành vi chuẩn xác.',
    visualCaptionEn:
      'Contrasting biased hypothetical questions against behavior-grounded discovery.',
    transcriptVi:
      'Thay vì hỏi "Bạn có thích ý tưởng AI này không?", hãy hỏi "Lần gần nhất bạn làm báo cáo đó mất bao lâu và vướng ở bước nào?".',
    transcriptEn:
      'Ask how users handled the workflow last week and what broke, rather than asking for compliments on an idea.',
    definitionVi:
      'Nghiên cứu người dùng kiểm chứng nhu cầu thật bằng hành vi quá khứ và quan sát trực tiếp thay vì lời khen xã giao.',
    definitionEn:
      'User research uncovers real demand through observed behavior and past workarounds, avoiding confirmation bias.',
    exampleVi:
      'Nghiên cứu Ý tưởng (Discovery Research) trên Idea Board giúp lộ rõ nhu cầu thật và rủi ro ẩn trước khi tốn Token lập trình.',
    exampleEn:
      'Conducting Discovery Research uncovers true market demand and hidden risks before burning dev tokens.',
    misconceptionVi:
      'Ngộ nhận: "Nghiên cứu thị trường chỉ là gửi 1 bảng hỏi có/không." Khảo sát dẫn dắt chỉ xác nhận lại thành kiến sẵn có của người làm.',
    misconceptionEn:
      'Misconception: "A quick yes/no survey proves product-market demand." Leading surveys manufacture false confidence.',
    gameplayBenefitVi:
      'Tăng độ chính xác khi nghiên cứu ý tưởng sản phẩm mới.',
    gameplayBenefitEn:
      'Improves accuracy of Discovery Research on new product ideas.',
    sourceReference: 'Y Combinator — How to Talk to Users',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['product_thinking'],
  },
  {
    id: 'lesson_prod_m3_discovery',
    academyId: 'product',
    moduleNumber: 3,
    pathId: 'prod_m3',
    level: 3,
    conceptId: 'problem_discovery',
    linkedSkill: 'product',
    titleVi: 'Module 3 — Khám phá Vấn đề Gốc rễ (Root Cause) & Ưu tiên Nhu cầu',
    titleEn: 'Module 3 — Problem Discovery, Root Causes & Opportunity Prioritization',
    learningObjectivesVi: [
      'Phân biệt triệu chứng bề mặt ("Web khó dùng quá") với nguyên nhân gốc (điều hướng rối, thông tin mờ, hiệu năng chậm)',
      'Sắp xếp thứ tự vấn đề theo mức độ ảnh hưởng và tần suất gặp phải',
    ],
    learningObjectivesEn: [
      'Separate vague user symptoms from underlying navigation, clarity, or speed root causes',
      'Prioritize problems by frequency and impact severity',
    ],
    familiarProblemVi:
      'Khách hàng nhắn ngắn gọn: "Trang web của bạn khó hiểu quá!" Nếu bạn vội vàng thêm thêm 1 đoạn hướng dẫn chữ dài nữa, trang càng rối hơn vì nguyên nhân thật là thanh menu đặt tên sai và nút mua bị che.',
    familiarProblemEn:
      'Users complain "Your website is confusing!" Pasting a long help banner fails if the true root cause is broken navigation labels or slow loading.',
    formalMechanismVi:
      'Problem Discovery tách Triệu chứng (Symptom) khỏi Nguyên nhân gốc (Root Cause) thông qua phân tích hành trình (nơi người dùng dừng lại), thời gian phản hồi, tính rõ ràng thông tin và đối tượng mục tiêu.',
    formalMechanismEn:
      'Problem Discovery traces symptoms to root causes across navigation structure, missing capability, unclear copy, latency bottlenecks, or audience mismatch.',
    visualType: 'product_discovery',
    visualDemoType: 'product_mvp_scope',
    visualCaptionVi:
      'Cây phân tích Nguyên nhân gốc: từ lời phàn nàn chung -> 5 nhánh chẩn đoán thực tế.',
    visualCaptionEn:
      'Root-cause diagnostic tree mapping a vague complaint into five concrete product hypotheses.',
    transcriptVi:
      'Khi người dùng nói "khó hiểu", kiểm tra xem họ thoát ở bước tìm menu (navigation), bước đọc bảng giá (clarity) hay chờ tải quá lâu (performance).',
    transcriptEn:
      'Trace where users drop off to distinguish navigation friction, unclear value messaging, or latency.',
    definitionVi:
      'Chẩn đoán đúng nguyên nhân gốc đảm bảo đội phát triển sửa đúng bệnh thay vì chữa triệu chứng tốn kém.',
    definitionEn:
      'Accurate root-cause discovery ensures teams fix the real bottleneck rather than treating symptoms.',
    exampleVi:
      'Dựa trên User Review thật sau khi phát hành, xác định đúng sản phẩm đang yếu ở UI/Navigation hay Performance để ra bản nâng cấp v1.1 chuẩn xác.',
    exampleEn:
      'Reading live customer reviews reveals whether v1.1 should fix onboarding clarity or backend stability.',
    misconceptionVi:
      'Ngộ nhận: "Khách hàng yêu cầu nút gì thì làm đúng nút đó." Khách hàng mô tả nỗi đau rất chuẩn, nhưng việc tìm giải pháp gốc là trách nhiệm của Product.',
    misconceptionEn:
      'Misconception: "Just build whatever button a user asks for." Users excel at feeling pain; Product discovers the structural cause.',
    gameplayBenefitVi:
      'Giảm lãng phí nâng cấp sai hướng và tăng hiệu quả bản cập nhật sản phẩm.',
    gameplayBenefitEn:
      'Directs v1.1/v2.0 product upgrades toward real user satisfaction drivers.',
    sourceReference: 'Nielsen Norman Group & YC Discovery Guides',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library, VERIFIED_MEDIA_CATALOG.nng_usability],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['user_research'],
  },
  {
    id: 'lesson_prod_m4_requirements',
    academyId: 'product',
    moduleNumber: 4,
    pathId: 'prod_m4',
    level: 4,
    conceptId: 'product_requirements',
    linkedSkill: 'product',
    titleVi: 'Module 4 — Đặc tả Yêu cầu Sản phẩm (PRD), User Stories & Acceptance Criteria',
    titleEn: 'Module 4 — Requirements, Functional/Non-Functional Specs & Acceptance Criteria',
    learningObjectivesVi: [
      'Phân biệt Yêu cầu chức năng (làm được gì) và Phi chức năng (tốc độ, bảo mật, responsive)',
      'Viết Acceptance Criteria đo được để QA và Coder cùng nghiệm thu không mơ hồ',
    ],
    learningObjectivesEn: [
      'Specify functional behaviors alongside non-functional performance, security & responsive requirements',
      'Write testable Acceptance Criteria so Agents and QA agree on Done',
    ],
    familiarProblemVi:
      'Bạn giao cho Coding Agent yêu cầu "Làm chức năng tìm kiếm nhanh và đẹp". Agent làm ô tìm kiếm chạy xong nhưng mất 4 giây mỗi lần gõ, không tìm không dấu và vỡ khung trên điện thoại.',
    familiarProblemEn:
      'Asking an Agent for "a fast, nice search bar" results in a 4-second laggy search that breaks on 390px screens because Done was never defined.',
    formalMechanismVi:
      'Tài liệu Yêu cầu (PRD) xác định: Tầm nhìn -> Mục tiêu đo được -> User Stories ("Là [ai], tôi muốn [làm gì] để [đạt gì]") -> Yêu cầu phi chức năng (độ trễ <200ms, WCAG AA) -> Tiêu chí Nghiệm thu (Acceptance Criteria có thể kiểm thử Đạt/Trượt rõ ràng).',
    formalMechanismEn:
      'Effective Product Requirements pair Functional User Stories with Non-Functional constraints (latency, accessibility, quota safety) and verifiable Pass/Fail Acceptance Criteria.',
    visualType: 'prompt_blueprint',
    visualDemoType: 'product_mvp_scope',
    visualCaptionVi:
      'Cấu trúc chuẩn một thẻ Yêu cầu + Tiêu chí Nghiệm thu (Acceptance Criteria) đo được.',
    visualCaptionEn:
      'Anatomy of a well-formed User Story with measurable Acceptance Criteria.',
    transcriptVi:
      'Thay vì "Tìm kiếm nhanh", Acceptance Criteria ghi rõ: "Kết quả hiện trong <250ms, hỗ trợ lọc 5 học viện, không tràn ngang ở 390px."',
    transcriptEn:
      'Measurable criteria ("<250ms latency, 5-academy filter, zero 390px overflow") eliminate ambiguity for Agents and QA.',
    definitionVi:
      'Acceptance Criteria là bản hợp đồng nghiệm thu đo lường được giữa Product, Kỹ sư/Agent và QA.',
    definitionEn:
      'Acceptance Criteria turn vague wishes into objective verification checks for Engineering and QA.',
    exampleVi:
      'Chuẩn bị đầy đủ Requirements & Spec Clarity trước khi bấm Start Project giúp tăng điểm Clarity và cắt giảm mạnh tỷ lệ rework.',
    exampleEn:
      'Preparing explicit specs before launching a project directly boosts clarity and slashes rework.',
    misconceptionVi:
      'Ngộ nhận: "Viết Acceptance Criteria tốn thời gian, cứ bảo AI code trước rồi sửa dần." Spec mơ hồ khiến Agent đi sai hướng và đốt gấp 2–3 lần Token.',
    misconceptionEn:
      'Misconception: "Writing acceptance criteria slows kickoff down." Ambiguous specs cause expensive multi-round AI rework.',
    gameplayBenefitVi:
      'Tăng trực tiếp Requirements Clarity và giảm rework trong Project Planning.',
    gameplayBenefitEn:
      'Directly increases Requirements Clarity and lowers Planning rework.',
    sourceReference: 'Product Requirements & Specification Standards',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['problem_discovery'],
  },
  {
    id: 'lesson_prod_m5_mvp',
    academyId: 'product',
    moduleNumber: 5,
    pathId: 'prod_m5',
    level: 5,
    conceptId: 'mvp_scope',
    linkedSkill: 'product',
    titleVi: 'Module 5 — Quản trị Phạm vi MVP & Chống Phình Phạm vi (Feature Creep)',
    titleEn: 'Module 5 — MVP Scope Management, Prioritization & Preventing Feature Creep',
    learningObjectivesVi: [
      'Tách tính năng Thiết yếu (Must-have cho v1) khỏi tính năng Có thì tốt (Nice-to-have)',
      'Bảo vệ ngân sách Token & thời gian khỏi cạm bẫy ôm đồm Ambitious khi nguồn lực còn mỏng',
    ],
    learningObjectivesEn: [
      'Separate essential Must-Have capabilities from deferrable Nice-to-Haves',
      'Protect finite budget and AI token quotas by shipping lean MVPs first',
    ],
    familiarProblemVi:
      'Với gói Starter AI chỉ đủ xây một MVP gọn, bạn cố chọn phạm vi Ambitious Fullstack thêm cả Chat thời gian thực, Hệ thống huy hiệu và AI giọng nói — kết quả cạn sạch quota ở 40% và không có sản phẩm nào ra mắt.',
    familiarProblemEn:
      'On a Starter quota budget, picking an Ambitious fullstack scope with live chat, badges, and voice stalls at 40% completion with zero shipped product.',
    formalMechanismVi:
      'MVP (Minimum Viable Product) là phiên bản nhỏ nhất nhưng hoàn chỉnh về chất lượng cốt lõi để kiểm chứng giả định thị trường với người dùng thật. Prioritization (MoSCoW / Impact vs Effort) cắt bỏ tính năng phụ để ra mắt kịp thời và giữ vững chất lượng.',
    formalMechanismEn:
      'An MVP is the leanest reliable release that solves the primary user job cleanly, prioritizing high-impact essentials over low-urgency embellishments.',
    visualType: 'mvp_scope',
    visualDemoType: 'product_mvp_scope',
    visualCaptionVi:
      'Ma trận Scope MVP tương tác: thử chọn phạm vi vừa túi Token vs ôm đồm quá tải.',
    visualCaptionEn:
      'Interactive MVP prioritization matrix weighing user impact against token/time budget.',
    transcriptVi:
      'Giữ 3 tính năng cốt lõi chạy ổn định 90/100 tốt hơn hẳn 10 tính năng nửa vời đầy bug.',
    transcriptEn:
      'Three reliable core features outscore ten half-finished buggy ones every time.',
    definitionVi:
      'MVP không phải sản phẩm làm ẩu đầy lỗi, mà là phạm vi tập trung tối đa vào giá trị cốt lõi để ra mắt nhanh và học từ thị trường thật.',
    definitionEn:
      'An MVP concentrates strictly on must-have core value — lean in scope, never sloppy in reliability.',
    exampleVi:
      'Khi mới ở Giai đoạn Phòng trọ nhỏ & tài khoản Starter, chọn Scope Lean MVP giúp bàn giao hoàn chỉnh, kiếm doanh thu sớm để mở rộng.',
    exampleEn:
      'Early rented-room builders succeed fastest by shipping Lean MVPs cleanly before scaling scope.',
    misconceptionVi:
      'Ngộ nhận: "MVP nghĩa là sản phẩm sơ sài không cần QA." MVP cắt bớt tính năng phụ nhưng lõi sản phẩm vẫn phải chạy mượt và an toàn.',
    misconceptionEn:
      'Misconception: "MVP means shipping broken alpha code." MVP trims feature breadth, not engineering reliability.',
    gameplayBenefitVi:
      'Tối ưu tỷ lệ hoàn thành dự án trong giới hạn Quota và giảm rủi ro cạn tiền giữa chừng.',
    gameplayBenefitEn:
      'Improves scope sizing and protects quota budgets from stalls.',
    sourceReference: 'Y Combinator — How to Plan an MVP',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['product_requirements'],
  },
  {
    id: 'lesson_prod_m6_roadmap',
    academyId: 'product',
    moduleNumber: 6,
    pathId: 'prod_m6',
    level: 6,
    conceptId: 'product_roadmap',
    linkedSkill: 'product',
    titleVi: 'Module 6 — Lộ trình Sản phẩm (Roadmap), Cột mốc & Phụ thuộc Kỹ thuật',
    titleEn: 'Module 6 — Product Roadmaps, Milestones, Dependencies & Iteration',
    learningObjectivesVi: [
      'Xây dựng Roadmap theo mục tiêu phiên bản (v1.0 -> v1.1 -> v2.0) thay vì hứa ngày cứng vô lý',
      'Nhận diện phụ thuộc kỹ thuật (ví dụ: Auth & DB trước Phân quyền nâng cao)',
    ],
    learningObjectivesEn: [
      'Sequence releases by dependency order (v1.0 -> v1.1 -> v2.0)',
      'Coordinate technical constraints and iterative upgrades cleanly',
    ],
    familiarProblemVi:
      'Lộ trình đặt mục tiêu tuần 1 làm "Bảng phân tích hành vi VIP", trong khi hệ thống Tài khoản người dùng và Sổ ghi sự kiện đến tuần 3 mới bắt đầu viết.',
    familiarProblemEn:
      'A roadmap schedules "VIP Cohort Analytics" in Week 1 even though user accounts and event telemetry do not exist until Week 3.',
    formalMechanismVi:
      'Product Roadmap sắp xếp các cột mốc phát hành dựa trên phụ thuộc kỹ thuật (Dependencies), giá trị người dùng tăng dần và phản hồi thực tế sau mỗi phiên bản nâng cấp.',
    formalMechanismEn:
      'Product Roadmaps align milestones around technical dependencies, resource capacity, and post-launch learning.',
    visualType: 'orchestration',
    visualDemoType: 'agent_workflow',
    visualCaptionVi:
      'Chuỗi phụ thuộc v1.0 Nền tảng -> v1.1 Sửa điểm nghẽn -> v2.0 Mở rộng tính năng.',
    visualCaptionEn:
      'Dependency-aware release sequence from v1.0 foundation through versioned upgrades.',
    transcriptVi:
      'Mỗi bản nâng cấp phiên bản mới trong My Products tiếp nối dữ liệu lịch sử thay vì đập bỏ sản phẩm cũ.',
    transcriptEn:
      'Versioned product upgrades build coherently upon live product metrics and reviews.',
    definitionVi:
      'Roadmap là kế hoạch tiến hóa sản phẩm theo giai đoạn ưu tiên, tôn trọng phụ thuộc kỹ thuật và nguồn lực hiện có.',
    definitionEn:
      'A Product Roadmap sequences iterative releases respecting technical dependencies and capacity.',
    exampleVi:
      'Dùng tính năng "Nâng cấp Phiên bản (Upgrade Product)" sau khi v1.0 tích lũy đủ đánh giá thật giúp tăng điểm chất lượng mà không mất tệp user cũ.',
    exampleEn:
      'Upgrading existing live products into v1.1 retains users while resolving top review complaints.',
    misconceptionVi:
      'Ngộ nhận: "Roadmap viết một lần là cố định cả năm không đổi." Roadmap phải linh hoạt cập nhật theo dữ liệu người dùng thật.',
    misconceptionEn:
      'Misconception: "Roadmaps are rigid annual contracts." Great roadmaps adapt to real analytics and user feedback.',
    gameplayBenefitVi:
      'Tối ưu hiệu quả nâng cấp sản phẩm (v1.1 / v2.0) và điều phối đa dự án.',
    gameplayBenefitEn:
      'Improves versioned product upgrade planning and milestone sequencing.',
    sourceReference: 'Product Roadmapping & Release Sequencing',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['mvp_scope'],
  },
  {
    id: 'lesson_prod_m7_analytics',
    academyId: 'product',
    moduleNumber: 7,
    pathId: 'prod_m7',
    level: 7,
    conceptId: 'product_analytics',
    linkedSkill: 'product',
    titleVi: 'Module 7 — Phân tích Sản phẩm: Activation, Retention, Conversion & Churn',
    titleEn: 'Module 7 — Product Analytics: Activation, Retention, Conversion & Churn',
    learningObjectivesVi: [
      'Đọc các chỉ số phễu AARRR: Activation, Engagement, Retention, Conversion và Churn',
      'Hiểu vì sao "đổ quảng cáo vào chiếc xô thủng" (High Churn) gây lỗ nặng',
    ],
    learningObjectivesEn: [
      'Interpret Activation, Retention, Conversion, and Churn metrics cleanly',
      'Diagnose why scaling paid traffic into high churn destroys unit economics',
    ],
    familiarProblemVi:
      'Chiến dịch quảng cáo kéo về 1.000 người truy cập mới mỗi ngày, nhưng 92% bỏ đi ngay sau 48 giờ — bạn càng chạy quảng cáo càng lỗ.',
    familiarProblemEn:
      'Marketing pulls 1,000 daily visitors, yet 92% churn within 48 hours — spending more on ads only burns cash faster.',
    formalMechanismVi:
      'Product Analytics đo lường chất lượng từng bước phễu: Activation (% người dùng mới đạt trải nghiệm giá trị đầu tiên), Retention (% quay lại theo ngày/tuần), Churn (1 - Retention) và Conversion (% chuyển sang trả phí).',
    formalMechanismEn:
      'Product analytics tracks Activation (% reaching core value), Retention (returning cohort %), Churn (attrition), and Conversion (% paying). Fixing retention multiplies every acquisition dollar.',
    visualType: 'business_funnel',
    visualDemoType: 'business_funnel_breakeven',
    visualCaptionVi:
      'Phễu sản phẩm tương tác cho thấy điểm rò rỉ tại bước Activation hoặc Retention.',
    visualCaptionEn:
      'Interactive analytics funnel surfacing where visitors drop before converting.',
    transcriptVi:
      'Tăng Retention từ 60% lên 82% giúp doanh thu tích lũy tăng mạnh hơn nhiều so với tăng chi quảng cáo khi sản phẩm còn lỗi.',
    transcriptEn:
      'Lifting retention before scaling ads compounds lifetime revenue dramatically.',
    definitionVi:
      'Product Analytics cho biết người dùng thật sự làm gì và rời bỏ ở đâu, thay vì đoán mò qua lượt cài đặt ảo.',
    definitionEn:
      'Product Analytics reveals real activation, retention, and churn bottlenecks across the user journey.',
    exampleVi:
      'Trong Chi tiết Sản phẩm, theo dõi tỷ lệ Activation -> Paying Customers và Điểm hài lòng sao giúp bạn quyết định nên tiếp tục Marketing hay sửa lỗi trước.',
    exampleEn:
      'Inspecting funnel drop-off and public user ratings shows whether to fix bugs or scale campaigns.',
    misconceptionVi:
      'Ngộ nhận: "Tổng lượt đăng ký cộng dồn tăng là sản phẩm đang khỏe." Đó là Vanity Metric nếu Active Users và Retention đang tụt dốc.',
    misconceptionEn:
      'Misconception: "Cumulative signups prove product health." Cumulative totals are vanity metrics if retention collapses.',
    gameplayBenefitVi:
      'Nâng khả năng đọc chỉ số giữ chân và tối ưu phễu sản phẩm đang vận hành.',
    gameplayBenefitEn:
      'Improves funnel optimization and retention diagnostics on live products.',
    sourceReference: 'Y Combinator — Startup Metrics & Funnels',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['product_roadmap'],
  },
  {
    id: 'lesson_prod_m8_experiments',
    academyId: 'product',
    moduleNumber: 8,
    pathId: 'prod_m8',
    level: 8,
    conceptId: 'product_experiments',
    linkedSkill: 'product',
    titleVi: 'Module 8 — Thử nghiệm (A/B Testing) & Đạt Product-Market Fit',
    titleEn: 'Module 8 — Hypothesis Testing, A/B Experiments & Product-Market Fit',
    learningObjectivesVi: [
      'Đặt giả thuyết rõ ràng ("Nếu đổi X thì chỉ số Y tăng Z%") trước khi thử nghiệm',
      'Đo và diễn giải tín hiệu Product-Market Fit (giữ chân tự nhiên, đánh giá thật tích cực)',
    ],
    learningObjectivesEn: [
      'Formulate falsifiable hypotheses and controlled A/B experiments',
      'Evaluate authentic Product-Market Fit via retention stability and user reviews',
    ],
    familiarProblemVi:
      'Bạn sửa cùng lúc bảng giá, trang chủ và 3 tính năng mới trong 1 ngày; tuần sau doanh thu tăng 12% nhưng bạn hoàn toàn không biết thay đổi nào thực sự hiệu quả.',
    familiarProblemEn:
      'Changing pricing, onboarding copy, and three features on the same day leaves you guessing which change caused the 12% lift.',
    formalMechanismVi:
      'Thử nghiệm sản phẩm kiểm soát từng biến độc lập dựa trên giả thuyết đo được (A/B Testing), kết hợp phân tích phản hồi định tính (User Reviews) và giữ chân dài hạn để xác nhận Product-Market Fit.',
    formalMechanismEn:
      'Controlled experiments isolate single hypotheses against measurable metrics, pairing quantitative funnel shifts with qualitative user feedback to validate Product-Market Fit.',
    visualType: 'business_funnel',
    visualDemoType: 'business_funnel_breakeven',
    visualCaptionVi:
      'So sánh Nhóm A (Hiện tại) vs Nhóm B (Biến thử nghiệm đơn lẻ) trên cùng tập người dùng.',
    visualCaptionEn:
      'Controlled A/B split comparison isolating one clear product variable.',
    transcriptVi:
      'Thử nghiệm sạch chỉ đổi 1 giả thuyết chính mỗi vòng, đo đủ mẫu rồi mới nhân rộng cho toàn bộ người dùng.',
    transcriptEn:
      'Isolate one hypothesis per experiment cycle and ship winners backed by measured user evidence.',
    definitionVi:
      'A/B Testing biến cải tiến sản phẩm từ tranh luận cảm tính thành kiểm chứng khoa học trên hành vi người dùng thật.',
    definitionEn:
      'Hypothesis-driven experimentation replaces internal guesswork with measured user behavior.',
    exampleVi:
      'Thử điều chỉnh gói giá trên Business Simulator và theo dõi tỷ lệ chuyển đổi thực tế qua từng ngày sống.',
    exampleEn:
      'Adjusting monetization price points on the Business Simulator lets you test real conversion trade-offs.',
    misconceptionVi:
      'Ngộ nhận: "Thử nghiệm 10 người thấy 6 người bấm là chốt kết quả." Mẫu quá nhỏ dễ nhiễu ngẫu nhiên; cần kích thước mẫu đủ tin cậy.',
    misconceptionEn:
      'Misconception: "Declaring a winner after 10 clicks is reliable." Small samples suffer random noise; wait for meaningful signal.',
    gameplayBenefitVi:
      'Cộng hưởng với Kỹ năng Kinh doanh để mở khóa chiến lược tăng trưởng Product-Market Fit.',
    gameplayBenefitEn:
      'Boosts conversion & upgrade ROI across mature Vibe Studio products.',
    sourceReference: 'Y Combinator — Product-Market Fit & Experimentation',
    externalReferences: [VERIFIED_MEDIA_CATALOG.yc_startup_library],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['product_analytics'],
    unlocksCapabilityVi: 'Điều kiện mở Quản trị Product Portfolio quy mô lớn',
    unlocksCapabilityEn: 'Unlocks Product Prerequisite for Multi-Department Scaling',
  },
];

export const PRODUCT_QUESTIONS: AcademyQuestion[] = [
  {
    questionId: 'q_prod_m1_1',
    lessonId: 'lesson_prod_m1_thinking',
    conceptId: 'product_thinking',
    kind: 'true_false',
    difficulty: 'foundational',
    questionVi: 'Đúng hay Sai: Một sản phẩm có 25 tính năng luôn mang lại giá trị tốt hơn một sản phẩm có 3 tính năng nhưng giải quyết trọn vẹn nỗi đau cốt lõi của người dùng.',
    questionEn: 'True or False: A product with 25 features always outperforms a focused 3-feature product that cleanly solves the core user pain point.',
    visualAsset: 'product_discovery',
    options: [
      { id: 'true', labelVi: 'Đúng', labelEn: 'True', distractorExplanationVi: 'Sai! Thêm quá nhiều tính năng nửa vời gây rối giao diện, tốn chi phí bảo trì và giảm chất lượng trải nghiệm.', distractorExplanationEn: 'Feature bloat adds friction and bugs while diluting core value.' },
      { id: 'false', labelVi: 'Sai — Giá trị sản phẩm đo bằng Outcome (kết quả thực tế cho người dùng), không phải số lượng nút bấm', labelEn: 'False — Products win on user Outcomes, not raw feature count' },
    ],
    correctAnswer: 'false',
    explanationVi: 'Tập trung giải quyết sâu 1 vấn đề thật hiệu quả giúp sản phẩm đạt Retention và điểm Market Fit cao hơn hẳn.',
    explanationEn: 'Solving one critical pain point thoroughly beats sprawling half-baked feature checklists.',
    learningObjectiveVi: 'Phân biệt Outcome vs Output.',
    learningObjectiveEn: 'Distinguish user Outcomes from feature Outputs.',
    gameplayTipVi: 'Giúp bạn tránh bẫy chọn scope quá lớn khi mới mở xưởng.',
    gameplayTipEn: 'Protects early projects from unfocused feature sprawl.',
  },
  {
    questionId: 'q_prod_m3_1',
    lessonId: 'lesson_prod_m3_discovery',
    conceptId: 'problem_discovery',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Thử thách "Tìm Vấn đề Thật sự": Người dùng phản hồi trang web bán gói AI của bạn "khó hiểu lắm". Dữ liệu cho thấy 75% khách dừng ở trang chủ nhìn 4 menu tên viết tắt nội bộ và không biết gói nào hợp với mình. Nguyên nhân gốc là gì?',
    questionEn: 'Challenge "Find the Actual Problem": Users say your site is "confusing". Analytics show 75% stall on the homepage staring at 4 internal jargon links with unclear plan comparison. Root cause?',
    visualAsset: 'product_discovery',
    options: [
      {
        id: 'a',
        labelVi: 'Điều hướng khó hiểu & Thông tin định vị giá trị mơ hồ (Poor Navigation & Unclear Information)',
        labelEn: 'Poor Navigation & Unclear Value/Information Architecture',
      },
      {
        id: 'b',
        labelVi: 'Cần thêm hiệu ứng pháo hoa 3D nặng 12MB khi mở trang',
        labelEn: 'Needs a heavy 12MB 3D fireworks intro animation',
        distractorExplanationVi: 'Hiệu ứng nặng làm trang chậm hơn chứ không làm thông tin gói cước rõ ràng hơn.',
        distractorExplanationEn: 'Heavy media worsens latency without clarifying jargon navigation.',
      },
      {
        id: 'c',
        labelVi: 'Thiếu nút đổi 20 màu nền cho người dùng tự chỉnh',
        labelEn: 'Missing a 20-color custom theme picker',
        distractorExplanationVi: 'Người dùng chưa hiểu sản phẩm giải quyết gì cho họ — tùy biến màu là việc phụ.',
        distractorExplanationEn: 'Theme options do not solve unclear navigation or messaging.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Triệu chứng "khó hiểu" ở trang đầu xuất phát trực tiếp từ nhãn điều hướng dùng từ chuyên môn nội bộ và thiếu thông tin so sánh dễ hiểu.',
    explanationEn: 'Homepage confusion stems directly from jargon-heavy navigation and unclear plan information.',
    learningObjectiveVi: 'Chẩn đoán đúng nguyên nhân gốc từ phản hồi mơ hồ.',
    learningObjectiveEn: 'Diagnose real root causes behind vague user complaints.',
    gameplayTipVi: 'Nghiên cứu kỹ ý tưởng giúp giảm rủi ro Market Fit ngay từ đầu.',
    gameplayTipEn: 'Good Discovery lowers hidden market mismatch risks.',
  },
  {
    questionId: 'q_prod_m4_1',
    lessonId: 'lesson_prod_m4_requirements',
    conceptId: 'product_requirements',
    kind: 'single_choice',
    difficulty: 'applied',
    questionVi: 'Thử thách "Viết Tiêu chí Nghiệm thu": Tính năng được yêu cầu là "Xuất báo cáo chi phí AI". Acceptance Criteria nào ĐẠT CHUẨN để bàn giao cho Coding & QA Agent?',
    questionEn: 'Challenge "Write Acceptance Criteria": For "Export AI Cost Report", which criterion gives Engineering and QA an objective Pass/Fail check?',
    visualAsset: 'prompt_blueprint',
    options: [
      {
        id: 'a',
        labelVi: 'Bấm Xuất CSV tải về file đủ cột (Thời gian, Provider, Account, Model, Tokens, Cost USD), hoạt động cả khi bảng trống với thông báo rõ',
        labelEn: 'Clicking Export downloads CSV with Date, Provider, Account, Model, Tokens & USD Cost; empty ledger displays clear notice cleanly',
      },
      {
        id: 'b',
        labelVi: 'Báo cáo trông chuyên nghiệp, sang trọng và nhanh nhất có thể',
        labelEn: 'Report looks sleek, modern, and as fast as possible',
        distractorExplanationVi: '"Sang trọng, nhanh nhất" là từ cảm tính, QA không có tiêu chí đo cụ thể để chấm Đạt hay Trượt.',
        distractorExplanationEn: 'Subjective adjectives cannot be verified objectively by QA tests.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Acceptance Criteria chuẩn nêu rõ đầu vào, hành vi, cấu trúc đầu ra chính xác và xử lý trạng thái biên (bảng trống).',
    explanationEn: 'Strong Acceptance Criteria specify exact inputs, output columns, and empty-state edge handling.',
    learningObjectiveVi: 'Viết Acceptance Criteria kiểm thử được.',
    learningObjectiveEn: 'Author testable acceptance criteria.',
    gameplayTipVi: 'Chuẩn hóa Acceptance Criteria tăng trực tiếp clarity trong Project Planning.',
    gameplayTipEn: 'Clear acceptance specs reduce revision rounds dramatically.',
  },
  {
    questionId: 'q_prod_m5_1',
    lessonId: 'lesson_prod_m5_mvp',
    conceptId: 'mvp_scope',
    kind: 'multiple_select',
    difficulty: 'applied',
    questionVi: 'Thử thách "Định nghĩa MVP": Bạn chỉ có đủ Token & giờ làm cho 2 tuần để ra mắt Công cụ Quản lý Chi tiêu Cá nhân đầu tiên. Chọn CÁC tính năng THIẾT YẾU nhất cho v1.0:',
    questionEn: 'Challenge "Define an MVP": With 2 weeks of limited quota for a Personal Expense Tracker v1.0, select the ESSENTIAL Must-Have scope:',
    visualAsset: 'mvp_scope',
    options: [
      { id: 'a', labelVi: 'Thêm nhanh khoản thu/chi + phân nhóm danh mục', labelEn: 'Fast income/expense entry with basic categories' },
      { id: 'b', labelVi: 'Tổng hợp số dư tháng hiện tại & cảnh báo vượt ngân sách', labelEn: 'Monthly spending summary & simple budget alert' },
      { id: 'c', labelVi: 'Mạng xã hội chia sẻ ảnh hóa đơn + Avatar 3D nhảy múa', labelEn: 'Social feed for receipts + dancing 3D avatars', distractorExplanationVi: 'Tính năng phụ rườm rà gây phình phạm vi và đốt cạn Quota trước khi xong v1.0.', distractorExplanationEn: 'Low-priority bloat consumes scarce quota without validating core value.' },
    ],
    correctAnswer: ['a', 'b'],
    explanationVi: 'Ghi chép nhanh và tổng hợp tháng giải quyết 90% nỗi đau cốt lõi; mạng xã hội và 3D để sau khi v1.0 có người dùng thật.',
    explanationEn: 'Core tracking and monthly summary solve the painful job within budget; social gimmicks can wait.',
    learningObjectiveVi: 'Ưu tiên phạm vi MVP dưới ràng buộc nguồn lực.',
    learningObjectiveEn: 'Prioritize MVP scope under strict resource limits.',
    gameplayTipVi: 'Giữ MVP tinh gọn ở Giai đoạn đầu giúp bạn ra mắt sản phẩm đầu tay suôn sẻ.',
    gameplayTipEn: 'Lean MVPs ship reliably on early quotas.',
  },
  {
    questionId: 'q_prod_m2_1',
    lessonId: 'lesson_prod_m2_research',
    conceptId: 'user_research',
    kind: 'single_choice',
    difficulty: 'foundational',
    questionVi: 'Khi phỏng vấn khách hàng để kiểm chứng ý tưởng, câu hỏi nào mang lại dữ liệu THẬT thay vì lời khen xã giao?',
    questionEn: 'Which interview question uncovers real customer behavior instead of polite compliments?',
    visualAsset: 'product_discovery',
    options: [
      { id: 'a', labelVi: '"Tuần rồi anh/chị xử lý vấn đề này bằng cách nào và đoạn nào tốn thời gian nhất?"', labelEn: '"Walk me through the last time you handled this workflow and where it broke down."' },
      { id: 'b', labelVi: '"Bạn có thấy ý tưởng AI tuyệt vời này hay không?"', labelEn: '"Do you think this cool AI app idea is awesome?"', distractorExplanationVi: 'Câu hỏi dẫn dắt luôn nhận câu trả lời xã giao "hay lắm" nhưng không ai chịu mua.', distractorExplanationEn: 'Leading hypothetical pitches trigger polite lies instead of honest behavior.' },
    ],
    correctAnswer: 'a',
    explanationVi: 'Hỏi về hành vi trong quá khứ (The Mom Test) cho thấy nỗi đau thật, công cụ thay thế và mức độ sẵn sàng trả tiền.',
    explanationEn: 'Past-behavior questions reveal actual pain points, workarounds, and willingness to pay.',
    learningObjectiveVi: 'Đặt câu hỏi phỏng vấn không dẫn dắt.',
    learningObjectiveEn: 'Conduct unbiased user discovery interviews.',
    gameplayTipVi: 'User Research chuẩn giảm nguy cơ làm sản phẩm sai nhu cầu thị trường.',
    gameplayTipEn: 'Research rigor improves initial Market Fit.',
  },
  {
    questionId: 'q_prod_m6_1',
    lessonId: 'lesson_prod_m6_roadmap',
    conceptId: 'product_roadmap',
    kind: 'order_steps',
    difficulty: 'applied',
    questionVi: 'Sắp xếp thứ tự lộ trình phát hành sản phẩm hợp lý nhất (từ sớm đến mở rộng):',
    questionEn: 'Order the healthiest Product Roadmap release cadence from v1.0 to expansion:',
    visualAsset: 'orchestration',
    options: [
      { id: 's1', labelVi: '1. Ra mắt MVP v1.0 giải quyết 1 nỗi đau cốt lõi & gắn đo lường cơ bản', labelEn: '1. Ship lean v1.0 MVP solving one core pain with telemetry' },
      { id: 's2', labelVi: '2. Đọc Đánh giá Người dùng & vá nút thắt Activation/Lỗi chính trong v1.1', labelEn: '2. Review real user feedback and resolve v1.1 retention/bug bottlenecks' },
      { id: 's3', labelVi: '3. Mở rộng tính năng nâng cao & gói doanh nghiệp ở v2.0', labelEn: '3. Expand advanced workflows & pro tiers in v2.0' },
    ],
    correctAnswer: ['s1', 's2', 's3'],
    explanationVi: 'Ra mắt sớm -> học từ dữ liệu thật & ổn định nền tảng -> rồi mới mở rộng quy mô ở v2.0 giúp tránh lãng phí token.',
    explanationEn: 'Ship core MVP, stabilize from real usage signals, then expand in versioned upgrades.',
    learningObjectiveVi: 'Hoạch định lộ trình theo phản hồi thực tế.',
    learningObjectiveEn: 'Sequence roadmap releases by evidence.',
    gameplayTipVi: 'Đây chính là vòng lặp Nâng cấp Phiên bản trong tab Sản phẩm.',
    gameplayTipEn: 'Mirrors the v1.0 -> v1.1 -> v2.0 Product Upgrade loop.',
  },
  {
    questionId: 'q_prod_m8_1',
    lessonId: 'lesson_prod_m8_experiments',
    conceptId: 'product_experiments',
    kind: 'true_false',
    difficulty: 'applied',
    questionVi: 'Đúng hay Sai: Thử nghiệm A/B có giá trị khi ta định nghĩa rõ giả thuyết thay đổi gì, đo chỉ số nào và giữ nhóm đối chứng chạy cùng khoảng thời gian.',
    questionEn: 'True or False: Valid A/B experiments define a clear metric hypothesis and compare variants over matching timeframes.',
    visualAsset: 'business_funnel',
    options: [
      { id: 'true', labelVi: 'Đúng — Có giả thuyết đo được và nhóm so sánh công bằng', labelEn: 'True — Requires clear metric hypothesis and fair comparison' },
      { id: 'false', labelVi: 'Sai — Chỉ cần đổi 10 thứ cùng lúc rồi đoán bằng cảm tính', labelEn: 'False — Change 10 variables at once and guess intuitively', distractorExplanationVi: 'Đổi 10 biến cùng lúc khiến không thể biết thay đổi nào tạo kết quả.', distractorExplanationEn: 'Changing 10 things simultaneously destroys causal attribution.' },
    ],
    correctAnswer: 'true',
    explanationVi: 'Thử nghiệm có kiểm soát biến chứng minh hiệu quả thật trước khi tung thay đổi cho 100% khách hàng.',
    explanationEn: 'Controlled hypothesis experiments prove impact before rolling changes out broadly.',
    learningObjectiveVi: 'Thiết kế thử nghiệm sản phẩm có kiểm chứng.',
    learningObjectiveEn: 'Design controlled product experiments.',
    gameplayTipVi: 'Hỗ trợ ra quyết định nâng cấp sản phẩm tự tin hơn.',
    gameplayTipEn: 'Supports data-backed product upgrades.',
  },
  {
    questionId: 'q_prod_m7_1',
    lessonId: 'lesson_prod_m7_analytics',
    conceptId: 'product_analytics',
    kind: 'match_concept',
    difficulty: 'applied',
    questionVi: 'Ghép đúng các chỉ số Product Analytics với ý nghĩa vận hành của chúng:',
    questionEn: 'Match each Product Analytics metric to what it measures:',
    visualAsset: 'business_funnel',
    matchPairs: [
      { leftId: 'act', leftVi: 'Activation', leftEn: 'Activation', rightId: 'r_act', rightVi: '% người mới đạt trải nghiệm giá trị đầu tiên', rightEn: '% of signups reaching first core value' },
      { leftId: 'ret', leftVi: 'Retention', leftEn: 'Retention', rightId: 'r_ret', rightVi: '% người dùng quay lại tiếp tục sử dụng', rightEn: '% of active users returning over time' },
      { leftId: 'churn', leftVi: 'Churn', leftEn: 'Churn', rightId: 'r_churn', rightVi: '% khách hàng rời bỏ / hủy dùng sản phẩm', rightEn: '% of users/customers who stop using or cancel' },
    ],
    options: [],
    correctAnswer: ['act:r_act', 'ret:r_ret', 'churn:r_churn'],
    explanationVi: 'Activation đo ấn tượng ban đầu, Retention đo giá trị lặp lại, còn Churn cảnh báo tốc độ thất thoát khách hàng.',
    explanationEn: 'Activation tracks first value, Retention tracks ongoing stickiness, and Churn tracks user attrition.',
    learningObjectiveVi: 'Đọc đúng các chỉ số phễu sản phẩm.',
    learningObjectiveEn: 'Read core product funnel metrics accurately.',
    gameplayTipVi: 'Tăng chất lượng & ổn định để giữ Churn thấp trước khi chạy Marketing lớn.',
    gameplayTipEn: 'Fix churn drivers before scaling marketing budgets.',
  },
];
