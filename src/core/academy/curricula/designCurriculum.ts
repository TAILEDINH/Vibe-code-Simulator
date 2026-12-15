import { VERIFIED_MEDIA_CATALOG } from '../mediaCatalog';
import { AcademyLesson, AcademyQuestion } from '../types';

export const DESIGN_LESSONS: AcademyLesson[] = [
  {
    id: 'lesson_design_m1_foundations',
    academyId: 'design',
    moduleNumber: 1,
    pathId: 'design_m1',
    level: 1,
    conceptId: 'design_foundations',
    linkedSkill: 'design',
    titleVi: 'Module 1 — Nền tảng Thiết kế: UI vs UX, Affordance & Phản hồi',
    titleEn: 'Module 1 — Design Foundations: UI vs UX, Affordances & Feedback',
    learningObjectivesVi: [
      'Phân biệt Giao diện người dùng (UI) và Trải nghiệm người dùng (UX)',
      'Nhận diện tín hiệu gợi ý thao tác (Affordance) và phản hồi hệ thống',
    ],
    learningObjectivesEn: [
      'Distinguish User Interface (UI) from overall User Experience (UX)',
      'Apply clear affordances, consistency, and immediate interaction feedback',
    ],
    familiarProblemVi:
      'Bạn từng mở một ứng dụng trông rất bóng bẩy nhưng bấm nút "Lưu" xong màn hình đứng im — bạn không biết dữ liệu đã lưu hay chưa nên bấm lại 3 lần.',
    familiarProblemEn:
      'You open a sleek app, click "Save", and nothing visibly reacts — leaving you unsure if it worked so you click three more times.',
    analogyVi:
      'Ví dụ đời thường: Một tay nắm cửa được thiết kế khéo tự nói cho bạn biết nên "Kéo" hay "Đẩy" mà không cần dán giấy hướng dẫn.',
    analogyEn:
      'Analogy: A well-shaped door handle signals whether to pull or push without a printed sign.',
    formalMechanismVi:
      'UI (User Interface) là lớp trình bày trực quan gồm nút bấm, chữ, màu và bố cục; UX (User Experience) là toàn bộ quy trình cảm nhận, hiệu quả và mức độ dễ hoàn thành mục tiêu. Affordance thể hiện khả năng tương tác của thành phần, còn Feedback xác nhận trạng thái sau thao tác (loading, thành công, lỗi).',
    formalMechanismEn:
      'UI is the visual presentation layer (typography, controls, colors, layout). UX spans the end-to-end flow, clarity, and efficiency of achieving a goal. Affordance signals what is interactive, while Feedback confirms state transitions.',
    visualType: 'ui_hierarchy',
    visualDemoType: 'ui_hierarchy_compare',
    visualCaptionVi:
      'So sánh trực tiếp màn hình thiếu phản hồi & phân cấp với giao diện có trạng thái nút rõ ràng.',
    visualCaptionEn:
      'Interactive before/after comparison showing clear affordance, visual hierarchy, and feedback.',
    transcriptVi:
      'Khi chuyển sang chế độ Chuẩn UX, nút hành động chính nổi bật, mỗi thẻ nhóm đúng 1 thông tin liên quan, và trạng thái phản hồi hiện rõ ràng thay vì để người dùng tự đoán.',
    transcriptEn:
      'Switching to the structured UX layout highlights one primary CTA, groups related telemetry, and displays explicit feedback states.',
    definitionVi:
      'UI đẹp chưa chắc có UX tốt: giao diện tốt giúp người dùng hoàn thành việc đúng ngay lần đầu mà không phải đoán mò.',
    definitionEn:
      'Polished visuals alone do not create good UX; usable design minimizes guesswork and confirms actions.',
    exampleVi:
      'Trong Vibe Studio, nút "Chạy Dự án" khóa lại trong lúc kiểm tra Quota và hiện nhãn rõ ràng lý do nếu tài khoản hết hạn mức 5h.',
    exampleEn:
      'In Vibe Studio, the "Launch Project" button disables clearly with a quota reason when the 5-hour pool is exhausted.',
    misconceptionVi:
      'Ngộ nhận: "Design chỉ là chọn màu đẹp và vẽ icon." Thực chất 70% giá trị thiết kế nằm ở luồng dùng dễ hiểu và tránh thao tác nhầm.',
    misconceptionEn:
      'Misconception: "Design is just picking nice colors." Clarity, flow, and error prevention drive real usability.',
    gameplayBenefitVi:
      'Giảm lỗi bố cục và vòng chỉnh sửa giao diện (UI rework) trong giai đoạn Thiết kế sản phẩm.',
    gameplayBenefitEn:
      'Reduces layout confusion and early UI revision loops during product development.',
    sourceReference: 'Nielsen Norman Group — 10 Usability Heuristics',
    externalReferences: [VERIFIED_MEDIA_CATALOG.nng_usability],
    lastReviewedDate: '2026-12-07',
  },
  {
    id: 'lesson_ui_hierarchy',
    academyId: 'design',
    moduleNumber: 2,
    pathId: 'path_7_uiux',
    level: 7,
    conceptId: 'ui_hierarchy',
    linkedSkill: 'design',
    titleVi: 'Module 2 — Phân cấp Thị giác (Visual Hierarchy) & Thứ tự Đọc',
    titleEn: 'Module 2 — Visual Hierarchy, Contrast, Spacing & Scanning Order',
    learningObjectivesVi: [
      'Phân tách thông tin chính, phụ và hành động ưu tiên (Primary vs Secondary CTA)',
      'Sử dụng khoảng cách (spacing), kích thước chữ và nhóm khối để giảm quá tải thị giác',
    ],
    learningObjectivesEn: [
      'Separate primary, secondary, and supporting information using scale and spacing',
      'Eliminate competing CTAs that slow down visual scanning',
    ],
    familiarProblemVi:
      'Khi mở một bảng điều khiển có 6 nút màu đỏ rực ngang hàng và 12 con số cùng cỡ chữ 12px, mắt bạn không biết nhìn vào đâu trước.',
    familiarProblemEn:
      'When a dashboard shows six bright red buttons and twelve identical 12px metrics, your eyes have no anchor.',
    analogyVi:
      'Ví dụ đời thường: Một trang báo dùng tiêu đề lớn, tiêu đề phụ vừa và đoạn chữ nhỏ giúp bạn nắm tin chính trong 2 giây.',
    analogyEn:
      'Analogy: A newspaper uses large headlines, medium subheads, and smaller body text so readers scan top news in 2 seconds.',
    formalMechanismVi:
      'Phân cấp thị giác điều khiển thứ tự quét mắt (F-pattern / Z-pattern) thông qua cỡ chữ, độ đậm (font weight), độ tương phản màu, nhóm lân cận (Proximity) và khoảng trắng chủ động.',
    formalMechanismEn:
      'Visual hierarchy directs attention flow using typography scale, weight, luminance contrast, whitespace grouping (Gestalt proximity), and a single primary CTA per region.',
    visualType: 'ui_hierarchy',
    visualDemoType: 'ui_hierarchy_compare',
    visualCaptionVi:
      'Chuyển đổi qua lại giữa "Dashboard Rối mắt" và "Dashboard Phân cấp Chuẩn" để quan sát sự khác biệt về độ tập trung.',
    visualCaptionEn:
      'Toggle between Cluttered vs Structured Dashboard views to observe scanning clarity.',
    transcriptVi:
      'Ở bản cải tiến, tiêu đề và chỉ số chính phóng lớn có hệ thống, các nút phụ chuyển sang viền nhẹ, chừa đúng 1 nút chính màu nổi.',
    transcriptEn:
      'The improved hierarchy promotes the hero KPI, tones down secondary actions to outlines, and retains one unmistakable primary action.',
    definitionVi:
      'Thị giác phân cấp dẫn mắt người dùng từ thông tin chính -> bối cảnh -> hành động ưu tiên bằng cỡ chữ, khoảng trắng và độ tương phản.',
    definitionEn:
      'Visual hierarchy guides attention via scale, whitespace, contrast, and structured grouping.',
    exampleVi:
      'Đặt 4 nút màu rực cạnh nhau với chữ nhỏ 10px khiến người dùng bấm nhầm; giữ 1 nút chính + khoảng thoáng 16px tăng tốc độ thao tác.',
    exampleEn:
      'Replacing four loud competing buttons with one primary CTA and 16px spacing eliminates misclicks.',
    misconceptionVi:
      'Ngộ nhận: "Nhồi nhiều màu sắc và huy hiệu nổi bật lên mọi nút sẽ dễ bấm hơn." Nếu cái gì cũng nổi, không có gì nổi bật cả.',
    misconceptionEn:
      'Misconception: "Highlighting everything helps users notice controls." When everything shouts, nothing stands out.',
    gameplayBenefitVi:
      'Tăng điểm UI/UX thực tế cho sản phẩm và giảm số lượt Agent phải thiết kế lại giao diện.',
    gameplayBenefitEn:
      'Boosts UI/UX product score and reduces design rework requests.',
    sourceReference: 'Nielsen Norman Group — Visual Hierarchy & Scanning',
    externalReferences: [VERIFIED_MEDIA_CATALOG.nng_usability],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['design_foundations'],
  },
  {
    id: 'lesson_ui_styles',
    academyId: 'design',
    moduleNumber: 3,
    pathId: 'path_7_uiux',
    level: 7,
    conceptId: 'ui_styles',
    linkedSkill: 'design',
    titleVi: 'Module 3 — Màu sắc, Typography & 12 Hệ thống Phong cách UI',
    titleEn: 'Module 3 — Color Semantics, Typography & 12 UI Design Systems',
    learningObjectivesVi: [
      'Chọn màu ngữ nghĩa (Thành công, Cảnh báo, Lỗi) và thang chữ dễ đọc',
      'Hiểu đánh đổi của 12 phong cách UI (Swiss Grid, Minimal, Glassmorphism, Neo-Brutalism...)',
    ],
    learningObjectivesEn: [
      'Apply semantic color roles and legible typographic scales',
      'Evaluate readability tradeoffs across 12 UI design systems',
    ],
    familiarProblemVi:
      'Bạn dùng hiệu ứng kính mờ (Glassmorphism) đặt chữ xám lên nền ảnh sặc sỡ — trông hợp thời trang trên màn hình lớn nhưng chữ gần như biến mất dưới nắng ngoài trời.',
    familiarProblemEn:
      'Placing light gray labels over translucent glass above a colorful photo looks trendy in screenshots but becomes unreadable in real daylight.',
    analogyVi:
      'Ví dụ đời thường: Biển báo giao thông chọn nền xanh/vàng tương phản gắt vì ưu tiên đọc lướt trong 0.5 giây, không dùng chữ mảnh trang trí.',
    analogyEn:
      'Analogy: Road signs use sharp high-contrast typography because instant legibility matters more than ornament.',
    formalMechanismVi:
      'Hệ thống màu tách biệt Neutral Surfaces (nền/viền), Brand Accent (nhấn thương hiệu) và Semantic Colors (Success/Warning/Danger). Typography dùng cặp 1–2 font với tỷ lệ cỡ chữ nhất quán và số dạng bảng (tabular-nums) cho số liệu.',
    formalMechanismEn:
      'Color systems separate neutral surfaces, brand accents, and semantic feedback tokens. Typography pairs disciplined weights with tabular numerals for financial and telemetry views.',
    visualType: 'ui_styles',
    visualDemoType: 'ui_hierarchy_compare',
    visualCaptionVi:
      'Thư viện đối chiếu 12 phong cách UI/UX cùng cảnh báo tương phản & ngữ cảnh phù hợp.',
    visualCaptionEn:
      'Reference gallery comparing visual UI systems, contrast behavior, and domain fit.',
    transcriptVi:
      'Swiss Grid và Clean Dashboard giữ độ tương phản cao cho bảng số liệu; Neumorphism và Glassmorphism cần kiểm soát kỹ nền sau để không mất khả năng đọc.',
    transcriptEn:
      'Swiss Grid and Clean Dashboard excel on dense data; Glassmorphism and Neumorphism demand strict contrast safeguards.',
    definitionVi:
      'Mỗi phong cách thị giác (Minimalism, Material, Glassmorphism, Swiss Grid...) mang một đánh đổi cụ thể giữa thẩm mỹ, mật độ dữ liệu và khả năng đọc.',
    definitionEn:
      'Every visual design system balances expressiveness, information density, and contrast legibility.',
    exampleVi:
      'Neumorphism mượt cho nút âm lượng nhưng kém rõ đường biên trong form nhập liệu tài chính; Swiss Grid tỏa sáng ở bảng phân tích P&L.',
    exampleEn:
      'Neumorphism breaks down on dense financial inputs where Swiss Grid provides crisp row alignment.',
    misconceptionVi:
      'Ngộ nhận: "Chỉ cần đổi màu chữ đỏ là người dùng biết ngay đó là lỗi." Khoảng 8% nam giới khó phân biệt đỏ/lục nếu thiếu icon hoặc chữ.',
    misconceptionEn:
      'Misconception: "Red text alone communicates errors clearly." Color-blind accessibility requires paired icons or labels.',
    gameplayBenefitVi:
      'Mở khóa đánh giá chuẩn xác Design Direction khi khởi tạo dự án Vibe Studio.',
    gameplayBenefitEn:
      'Improves visual design scores and UI aesthetic consistency across builds.',
    sourceReference: 'W3C WCAG & Design Systems Architecture',
    externalReferences: [VERIFIED_MEDIA_CATALOG.w3c_wcag],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['ui_hierarchy'],
  },
  {
    id: 'lesson_design_m4_components',
    academyId: 'design',
    moduleNumber: 4,
    pathId: 'design_m4',
    level: 4,
    conceptId: 'design_components',
    linkedSkill: 'design',
    titleVi: 'Module 4 — Bố cục Lưới (Grid), Container & Thành phần Tái sử dụng',
    titleEn: 'Module 4 — Grids, Spacing Systems, Forms & Reusable Components',
    learningObjectivesVi: [
      'Tổ chức giao diện bằng hệ lưới 8px/12 cột và thẻ (Card) gọn gàng',
      'Thiết kế Form, Bảng dữ liệu và Thành phần dùng lại nhất quán (Design System)',
    ],
    learningObjectivesEn: [
      'Structure interfaces with consistent spacing scales and grids',
      'Standardize cards, forms, tables, and navigation into a Design System',
    ],
    familiarProblemVi:
      'Mỗi màn hình trong ứng dụng lại tự chế kiểu nút bấm, độ bo góc và kích thước bảng khác nhau khiến người dùng cảm thấy như ghép 4 phần mềm rời rạc.',
    familiarProblemEn:
      'Each screen invents slightly different button padding, border radii, and form styles, making one app feel like four disjointed tools.',
    formalMechanismVi:
      'Design System chuẩn hóa Design Tokens (bước khoảng cách 4px/8px, bo góc, bóng đổ) và Component dùng lại (Button, Input, Card, Table) theo lưới CSS Grid/Flexbox thống nhất.',
    formalMechanismEn:
      'A Design System standardizes spacing tokens (4px/8px scale), grids, and reusable UI primitives (Cards, Tables, Form Controls) so engineering and design scale together.',
    visualType: 'ui_hierarchy',
    visualDemoType: 'responsive_breakpoints',
    visualCaptionVi:
      'Hệ lưới 12 cột và thanh khoảng cách co giãn đồng bộ trên các kích thước màn hình.',
    visualCaptionEn:
      '12-column grid and shared component spacing responding cleanly across containers.',
    transcriptVi:
      'Dùng chung thành phần Card, Button và bước đệm 8px giúp cả bảng danh sách lẫn trang cài đặt đồng bộ và giảm thời gian code frontend.',
    transcriptEn:
      'Shared spacing tokens and reusable component primitives ensure consistent density across cards, forms, and tables.',
    definitionVi:
      'Hệ thống thành phần (Design System) biến giao diện thành các khối lắp ghép chuẩn xác, đồng bộ hành vi và dễ bảo trì.',
    definitionEn:
      'Design Systems unify spacing, containers, and reusable UI components across every screen.',
    exampleVi:
      'Tách `CompactAiSelectionBar` dùng chung cho cả màn AI Agents và màn Tạo Dự án giúp người chơi chỉ cần học thao tác 1 lần.',
    exampleEn:
      'Reusing one horizontal selector bar across AI Agents and Project Creation gives consistent muscle memory.',
    misconceptionVi:
      'Ngộ nhận: "Làm Design System tốn công hơn tự vẽ từng trang." Về sau nó tiết kiệm hàng chục giờ sửa lỗi xô lệch giao diện.',
    misconceptionEn:
      'Misconception: "Reusable components slow early work down." Standardized components slash UI bugs and rework.',
    gameplayBenefitVi:
      'Giảm lỗi vỡ layout và cải thiện tốc độ hoàn thiện giao diện sản phẩm.',
    gameplayBenefitEn:
      'Prevents layout inconsistencies and trims UI rework cycles.',
    sourceReference: 'MDN CSS Grid Layout Guide',
    externalReferences: [VERIFIED_MEDIA_CATALOG.mdn_http_css],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['ui_hierarchy'],
  },
  {
    id: 'lesson_design_m5_flows',
    academyId: 'design',
    moduleNumber: 5,
    pathId: 'design_m5',
    level: 5,
    conceptId: 'ux_flows',
    linkedSkill: 'design',
    titleVi: 'Module 5 — Kiến trúc Thông tin, Onboarding & Luồng Người dùng',
    titleEn: 'Module 5 — UX Research, Information Architecture & User Flows',
    learningObjectivesVi: [
      'Sắp xếp cây điều hướng (Information Architecture) theo ngôn ngữ của người dùng',
      'Thiết kế Onboarding giúp người mới chạm được giá trị đầu tiên trong vài phút',
    ],
    learningObjectivesEn: [
      'Organize navigation menus around real user mental models',
      'Design onboarding flows that reach first value without overwhelming steps',
    ],
    familiarProblemVi:
      'Người dùng mới vừa mở app đã bị chặn bởi biểu mẫu 12 ô bắt buộc và thanh menu chứa toàn thuật ngữ nội bộ mà họ chưa từng nghe.',
    familiarProblemEn:
      'New users hit a 12-field registration wall and internal jargon labels before seeing why the product is useful.',
    formalMechanismVi:
      'User Flow mô tả chuỗi bước cụ thể từ điểm vào đến mục tiêu hoàn thành (bao gồm nhánh rẽ & trạng thái trống/lỗi). Onboarding tốt áp dụng Progressive Disclosure — chỉ hỏi thông tin cần thiết tại đúng thời điểm.',
    formalMechanismEn:
      'User Flows map every step, branch, empty state, and error recovery path toward an outcome. Effective onboarding uses progressive disclosure instead of front-loading complexity.',
    visualType: 'ui_hierarchy',
    visualDemoType: 'product_mvp_scope',
    visualCaptionVi:
      'Luồng từ Khám phá -> Onboarding -> Giá trị đầu tiên (Aha! Moment) với điểm rơi tỷ lệ bỏ cuộc.',
    visualCaptionEn:
      'Step-by-step onboarding journey highlighting drop-off risks vs progressive disclosure.',
    transcriptVi:
      'Thay vì đổ 20 khái niệm AI nâng cao ngay màn hình đầu tiên, Learning Hub chỉ hiện 5 Học viện rõ ràng và chỉ mở cây 8 cấp độ khi bạn bước vào AI Skills.',
    transcriptEn:
      'Instead of exposing an 8-level expert tree upfront, progressive disclosure reveals advanced levels inside AI Skills.',
    definitionVi:
      'Luồng người dùng (User Flow) tối ưu lộ trình đạt mục tiêu ngắn nhất, ít ma sát nhất và không bỏ rơi người dùng khi gặp trạng thái trống.',
    definitionEn:
      'User Flows minimize friction from entry to outcome, including clear onboarding and empty states.',
    exampleVi:
      'Màn Sản phẩm trống hiển thị hướng dẫn 1 bước tới Bảng Dự án thay vì một trang trắng trơn không có nút nào.',
    exampleEn:
      'An empty portfolio view offers a direct CTA to launch the first project instead of a blank screen.',
    misconceptionVi:
      'Ngộ nhận: "Bắt người dùng khai báo đầy đủ hồ sơ trước mới chuyên nghiệp." Ma sát càng sớm thì tỷ lệ rời bỏ càng cao.',
    misconceptionEn:
      'Misconception: "Collecting full profiles before showing value is professional." Early friction destroys activation.',
    gameplayBenefitVi:
      'Cải thiện điểm User Experience và tỷ lệ kích hoạt người dùng (Activation) sau phát hành.',
    gameplayBenefitEn:
      'Improves product User Experience score and post-launch activation.',
    sourceReference: 'Nielsen Norman Group — User Flows & Progressive Disclosure',
    externalReferences: [VERIFIED_MEDIA_CATALOG.nng_usability],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['design_foundations'],
  },
  {
    id: 'lesson_design_m6_responsive',
    academyId: 'design',
    moduleNumber: 6,
    pathId: 'design_m6',
    level: 6,
    conceptId: 'responsive_design',
    linkedSkill: 'design',
    titleVi: 'Module 6 — Thiết kế Thích ứng (Responsive Design) Desktop & Mobile',
    titleEn: 'Module 6 — Responsive Layouts, Breakpoints & Mobile Touch Targets',
    learningObjectivesVi: [
      'Thiết kế bố cục chuyển đổi mượt từ màn hình rộng (1280px) sang di động (390px)',
      'Đảm bảo vùng chạm ngón tay (>= 44px) và tránh thanh cuộn ngang vô ý',
    ],
    learningObjectivesEn: [
      'Adapt multi-column desktop grids cleanly down to 390px mobile viewports',
      'Preserve readable text and >=44px touch targets without awkward horizontal overflow',
    ],
    familiarProblemVi:
      'Trang web đẹp long lanh trên laptop, nhưng mở trên điện thoại thì bảng dữ liệu bị ép nát thành từng cột rộng 1 chữ hoặc chữ tràn ra ngoài mép phải.',
    familiarProblemEn:
      'A desktop 4-column table looks great on a laptop, then crushes labels into 1-letter vertical stacks on a 390px phone.',
    formalMechanismVi:
      'Responsive Design dùng Viewport Breakpoints (mobile < 640px, tablet, desktop) để tái ưu tiên thứ tự hiển thị, chuyển cột song song thành xếp chồng hoặc thanh trượt ngang chủ động (horizontal scroll container), đồng thời giữ kích thước nút chạm tối thiểu 44×44px.',
    formalMechanismEn:
      'Responsive design adapts layout structure across breakpoints, reflowing columns into clean vertical stacks or intentional horizontal scroll strips while keeping touch targets >=44px.',
    visualType: 'responsive_layout',
    visualDemoType: 'responsive_breakpoints',
    visualCaptionVi:
      'Bộ chuyển đổi trực tiếp giữa khung Desktop 1280px và Mobile 390px để quan sát cách bố cục tái sắp xếp.',
    visualCaptionEn:
      'Live Desktop (1280px) vs Mobile (390px) viewport previewer showing priority reflow.',
    transcriptVi:
      'Khi co xuống 390px, thanh Account giữ dạng dải cuộn ngang có nút mũi tên thay vì biến thành danh sách dọc cao ngất hoặc bị nén méo tên model.',
    transcriptEn:
      'On narrow viewports, account chips stay scrollable with explicit scroll affordances rather than squashing labels unreadably.',
    definitionVi:
      'Thiết kế thích ứng (Responsive Design) chủ động tái cấu trúc ưu tiên nội dung và điều hướng theo kích thước màn hình thay vì thu nhỏ máy móc.',
    definitionEn:
      'Responsive design re-prioritizes layout and navigation intentionally per viewport constraint.',
    exampleVi:
      'Trên mobile, giữ bộ lọc chính ở đầu màn hình và chuyển dải Model thành cuộn ngang gọn thay vì bảng 6 cột.',
    exampleEn:
      'Replacing a cramped 6-column desktop table with prioritized stacked cards on mobile.',
    misconceptionVi:
      'Ngộ nhận: "Chỉ cần thu nhỏ tỷ lệ chữ xuống 8px là vừa màn hình điện thoại." Thu nhỏ chữ làm người dùng không đọc và không bấm được.',
    misconceptionEn:
      'Misconception: "Shrinking everything to fit works for mobile." Tiny fonts and cramped buttons break touch usability.',
    gameplayBenefitVi:
      'Giảm lỗi Responsive Testing khi xuất bản sản phẩm Mobile & Web.',
    gameplayBenefitEn:
      'Reduces responsive UI bugs during QA and boosts Mobile usability scores.',
    sourceReference: 'MDN Responsive Design & Mobile Accessibility Guidelines',
    externalReferences: [VERIFIED_MEDIA_CATALOG.mdn_http_css],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['design_components'],
  },
  {
    id: 'lesson_design_m7_accessibility',
    academyId: 'design',
    moduleNumber: 7,
    pathId: 'design_m7',
    level: 7,
    conceptId: 'accessibility_ux',
    linkedSkill: 'design',
    titleVi: 'Module 7 — Trợ năng (Accessibility WCAG), Bàn phím & Phòng ngừa Lỗi',
    titleEn: 'Module 7 — Accessibility (WCAG), Keyboard Focus & Error Prevention',
    learningObjectivesVi: [
      'Đạt chuẩn tỷ lệ tương phản WCAG AA (>= 4.5:1) và cấu trúc HTML ngữ nghĩa',
      'Hỗ trợ điều hướng bàn phím (Tab/Focus ring), Screen Reader và xác nhận thao tác nguy hiểm',
    ],
    learningObjectivesEn: [
      'Apply WCAG contrast ratios, semantic landmarks, and visible keyboard focus states',
      'Prevent destructive user errors with confirmation and clear recovery hints',
    ],
    familiarProblemVi:
      'Bạn thử bấm phím Tab trên một ứng dụng web nhưng không hề thấy viền sáng cho biết con trỏ đang nằm ở nút nào — hoặc bấm nhầm nút Xóa dữ liệu mà không có bước hỏi lại.',
    familiarProblemEn:
      'Pressing Tab through a web form gives zero visible focus indicator, and clicking a mislabeled icon deletes an account without confirmation.',
    formalMechanismVi:
      'WCAG (POUR: Perceivable, Operable, Understandable, Robust) yêu cầu độ tương phản chữ >= 4.5:1, thẻ ngữ nghĩa (<button>, <nav>, aria-label), vòng Focus rõ ràng khi dùng bàn phím và cơ chế chống sai sót trước hành động khó hoàn tác.',
    formalMechanismEn:
      'WCAG standards ensure minimum 4.5:1 text contrast, semantic interactive elements with aria labels, visible keyboard focus outlines, and error-prevention safeguards.',
    visualType: 'ui_hierarchy',
    visualDemoType: 'ui_hierarchy_compare',
    visualCaptionVi:
      'Kiểm tra độ tương phản chữ, icon đi kèm màu sắc và vòng Focus bàn phím.',
    visualCaptionEn:
      'Visual check of contrast thresholds, icon-paired status pills, and focus rings.',
    transcriptVi:
      'Trạng thái lỗi luôn đi kèm cả màu, biểu tượng và mô tả văn bản để ai cũng nhận biết chính xác, kể cả người khiếm thị màu sắc.',
    transcriptEn:
      'Error states combine color, icon, and explicit text so keyboard and screen-reader users receive complete context.',
    definitionVi:
      'Accessibility (A11y) đảm bảo mọi người dùng — kể cả người khiếm thị, mù màu hoặc chỉ dùng bàn phím — đều sử dụng được sản phẩm trọn vẹn.',
    definitionEn:
      'Accessibility makes interfaces perceivable and operable for keyboard, low-vision, and assistive-tech users.',
    exampleVi:
      'Mọi nút chọn Provider/Account trong thanh ngang đều dùng thẻ `<button>` với `aria-selected` và viền Focus rõ nét.',
    exampleEn:
      'Interactive provider and account tabs use native buttons, focus indicators, and clear ARIA states.',
    misconceptionVi:
      'Ngộ nhận: "Accessibility chỉ dành cho số rất ít người nên làm sau cũng được." Làm từ đầu vừa rẻ hơn vừa tăng điểm chất lượng cho tất cả mọi người.',
    misconceptionEn:
      'Misconception: "Accessibility can be bolted on at the very end." Building accessible semantics early improves usability for everyone.',
    gameplayBenefitVi:
      'Giảm lỗi Accessibility Defect trong kiểm thử QA và nâng điểm đánh giá người dùng thật.',
    gameplayBenefitEn:
      'Prevents accessibility defects in QA and improves real user satisfaction.',
    sourceReference: 'W3C Web Content Accessibility Guidelines (WCAG)',
    externalReferences: [VERIFIED_MEDIA_CATALOG.w3c_wcag],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['ui_styles'],
  },
  {
    id: 'lesson_design_m8_evaluation',
    academyId: 'design',
    moduleNumber: 8,
    pathId: 'design_m8',
    level: 8,
    conceptId: 'design_evaluation',
    linkedSkill: 'design',
    titleVi: 'Module 8 — Đánh giá & Cải tạo Giao diện Thực tế (UI/UX Critique)',
    titleEn: 'Module 8 — Practical UI/UX Evaluation & Heuristic Critique',
    learningObjectivesVi: [
      'Tổng hợp các tiêu chí: Phân cấp, Tương phản, Luồng dùng, Responsive và A11y để soi lỗi màn hình',
      'So sánh hai phương án thiết kế dựa trên tốc độ hoàn thành tác vụ thay vì cảm tính',
    ],
    learningObjectivesEn: [
      'Audit real screens for hierarchy, spacing, mobile adaptation, and accessibility gaps',
      'Compare competing UI designs objectively using usability criteria',
    ],
    familiarProblemVi:
      'Hai bản thiết kế trông đều hiện đại, nhưng khi đưa người dùng thật dùng thử, một bản khiến 40% người dùng bỏ cuộc giữa chừng vì nút chính bị chôn dưới thanh bên.',
    familiarProblemEn:
      'Two mockups both look sleek, yet one causes 40% drop-off because the sidebar visually drowns out the primary action.',
    formalMechanismVi:
      'Đánh giá UI/UX bài bản kiểm tra 5 trục: (1) Hành động chính có nổi bật trong 2 giây không, (2) Thông tin có nhóm hợp lý không, (3) Có lỗi Responsive 390px không, (4) Trạng thái rỗng/lỗi có rõ không, (5) Tương phản & bàn phím có đạt chuẩn không.',
    formalMechanismEn:
      'Structured UI critique audits five axes: immediate primary CTA clarity, spacing/grouping, mobile breakpoint safety, state feedback, and contrast/keyboard compliance.',
    visualType: 'ui_hierarchy',
    visualDemoType: 'ui_hierarchy_compare',
    visualCaptionVi:
      'Bài tập tổng hợp: soi từng khuyết điểm của một Dashboard thực tế và kiểm chứng bản đã sửa.',
    visualCaptionEn:
      'Capstone UI critique highlighting layout flaws alongside the fixed hierarchy.',
    transcriptVi:
      'Khi đánh giá màn hình thật, hãy tìm ngay điểm nghẽn: thanh bên lấn át nội dung chính, khoảng cách lộn xộn và hành động chính bị chìm.',
    transcriptEn:
      'Critique focuses on concrete usability blockers: competing sidebars, inconsistent spacing, and buried CTAs.',
    definitionVi:
      'Đánh giá UI/UX thực chiến biến cảm nhận mơ hồ ("thấy hơi rối") thành danh sách lỗi đo được và phương án sửa cụ thể.',
    definitionEn:
      'Practical UI/UX critique converts vague impressions into specific layout fixes.',
    exampleVi:
      'Trước khi duyệt cổng UI Design Review trong dự án Studio, dùng checklist 5 điểm giúp bắt lỗi sớm trước khi Coder viết hàng trăm dòng code.',
    exampleEn:
      'Catching hierarchy and mobile flaws during Design Review avoids expensive frontend rework later.',
    misconceptionVi:
      'Ngộ nhận: "Chỉ cần khen đẹp hoặc chê xấu là đánh giá thiết kế." Critique chuyên nghiệp luôn chỉ rõ vấn đề ở đâu và tác động gì đến người dùng.',
    misconceptionEn:
      'Misconception: "Saying it feels messy is sufficient feedback." Actionable critique isolates specific hierarchy, spacing, or flow defects.',
    gameplayBenefitVi:
      'Tối đa hóa chất lượng Design Review và giảm mạnh vòng chỉnh sửa UI/UX.',
    gameplayBenefitEn:
      'Unlocks peak UI review accuracy and minimizes design rework.',
    sourceReference: 'Nielsen Norman Group — Heuristic Evaluation',
    externalReferences: [VERIFIED_MEDIA_CATALOG.nng_usability, VERIFIED_MEDIA_CATALOG.w3c_wcag],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['ux_flows', 'responsive_design', 'accessibility_ux'],
    unlocksCapabilityVi: 'Chuẩn UI/UX nâng cao khi phê duyệt Design Stage',
    unlocksCapabilityEn: 'Peak UI Review & Rework Protection',
  },
];

export const DESIGN_QUESTIONS: AcademyQuestion[] = [
  {
    questionId: 'q_des_m1_1',
    lessonId: 'lesson_design_m1_foundations',
    conceptId: 'design_foundations',
    kind: 'single_choice',
    difficulty: 'foundational',
    questionVi: 'Người dùng bấm nút "Tạo Báo cáo" nhưng giao diện không xoay loading, không đổi chữ và không báo gì suốt 4 giây khiến họ bấm liên tiếp 3 lần. Hệ thống đang thiếu nguyên tắc nào?',
    questionEn: 'A user clicks "Generate Report", sees zero spinner or status update for 4 seconds, and clicks three extra times. Which core principle is missing?',
    visualAsset: 'ui_hierarchy',
    options: [
      { id: 'a', labelVi: 'Feedback (Phản hồi trạng thái tương tác tức thì)', labelEn: 'Feedback (immediate system state communication)' },
      { id: 'b', labelVi: 'Gradient màu nền cầu kỳ hơn', labelEn: 'More decorative background gradients', distractorExplanationVi: 'Trang trí màu nền không cho người dùng biết nút đang xử lý hay đã nhận lệnh.', distractorExplanationEn: 'Decorative gradients do not inform the user whether the action started.' },
      { id: 'c', labelVi: 'Thêm 5 font chữ khác nhau', labelEn: 'Adding five extra font families', distractorExplanationVi: 'Nhiều font chỉ gây nhiễu hơn, vấn đề là thiếu tín hiệu phản hồi.', distractorExplanationEn: 'Extra fonts worsen clutter without confirming state transitions.' },
    ],
    correctAnswer: 'a',
    explanationVi: 'Mỗi thao tác đều cần phản hồi rõ ràng (loading, disable chống double-click hoặc thông báo đã lưu) để người dùng yên tâm.',
    explanationEn: 'Immediate feedback (loading spinner, disabled state, confirmation) prevents uncertainty and accidental duplicate clicks.',
    learningObjectiveVi: 'Nhận diện vai trò của Feedback trong UX.',
    learningObjectiveEn: 'Identify missing interaction feedback.',
    gameplayTipVi: 'Kỹ năng Design vững giúp phát hiện thiếu trạng thái loading ngay từ khâu Design Review.',
    gameplayTipEn: 'Design mastery catches missing loading/error states early.',
  },
  {
    questionId: 'q_des_m1_2',
    lessonId: 'lesson_design_m1_foundations',
    conceptId: 'design_foundations',
    kind: 'match_concept',
    difficulty: 'applied',
    questionVi: 'Ghép đúng mỗi khái niệm Thiết kế với ý nghĩa thực tế của nó:',
    questionEn: 'Match each foundational Design concept to its practical role:',
    visualAsset: 'ui_hierarchy',
    matchPairs: [
      { leftId: 'ui', leftVi: 'UI (User Interface)', leftEn: 'UI (User Interface)', rightId: 'r_ui', rightVi: 'Thành phần trực quan: nút, màu, chữ, khoảng cách', rightEn: 'Visual controls, colors, typography & spacing' },
      { leftId: 'ux', leftVi: 'UX (User Experience)', leftEn: 'UX (User Experience)', rightId: 'r_ux', rightVi: 'Toàn bộ cảm nhận và hiệu quả hoàn thành mục tiêu', rightEn: 'End-to-end flow, clarity & goal completion ease' },
      { leftId: 'aff', leftVi: 'Affordance', leftEn: 'Affordance', rightId: 'r_aff', rightVi: 'Dấu hiệu hình dáng cho biết phần tử có thể bấm/kéo', rightEn: 'Visual cue signaling an element is interactive' },
    ],
    options: [],
    correctAnswer: ['ui:r_ui', 'ux:r_ux', 'aff:r_aff'],
    explanationVi: 'UI là bề mặt trực quan, UX là hành trình sử dụng tổng thể, còn Affordance giúp nhận ra ngay điều gì tương tác được.',
    explanationEn: 'UI covers visual surfaces, UX covers end-to-end ease of use, and Affordance signals interactivity.',
    learningObjectiveVi: 'Phân biệt chính xác UI, UX và Affordance.',
    learningObjectiveEn: 'Distinguish UI, UX, and Affordance accurately.',
    gameplayTipVi: 'Cần phối hợp cả UI lẫn UX thay vì chỉ làm đẹp bề mặt.',
    gameplayTipEn: 'Strong products combine UI polish with clear UX affordances.',
  },
  {
    questionId: 'q_des_m4_1',
    lessonId: 'lesson_design_m4_components',
    conceptId: 'design_components',
    kind: 'multiple_select',
    difficulty: 'applied',
    questionVi: 'Chọn TẤT CẢ lợi ích thực tế của việc xây dựng Design System và Component tái sử dụng:',
    questionEn: 'Select ALL practical benefits of using reusable components and a shared spacing system:',
    visualAsset: 'ui_hierarchy',
    options: [
      { id: 'a', labelVi: 'Giao diện đồng nhất giữa các màn hình, người dùng học thao tác nhanh hơn', labelEn: 'Consistent patterns across screens reduce user learning time' },
      { id: 'b', labelVi: 'Giảm lỗi lệch padding/bo góc khi nhiều Agent hoặc lập trình viên cùng code', labelEn: 'Prevents spacing & styling drift across multiple builders' },
      { id: 'c', labelVi: 'Tự động loại bỏ nhu cầu kiểm thử responsive', labelEn: 'Automatically eliminates responsive testing', distractorExplanationVi: 'Vẫn phải kiểm thử ở nhiều kích thước màn hình dù có Design System.', distractorExplanationEn: 'Responsive testing is still required across viewports.' },
    ],
    correctAnswer: ['a', 'b'],
    explanationVi: 'Design System tạo ngôn ngữ thống nhất cho cả người dùng lẫn đội phát triển, giảm lỗi vặt giao diện.',
    explanationEn: 'Shared Design Systems ensure consistency for users and reduce frontend styling drift.',
    learningObjectiveVi: 'Hiểu giá trị vận hành của Design System.',
    learningObjectiveEn: 'Understand operational benefits of Design Systems.',
    gameplayTipVi: 'Component đồng bộ giúp giảm lỗi Visual trong giai đoạn QA.',
    gameplayTipEn: 'Unified components cut visual defects in QA.',
  },
  {
    questionId: 'q_des_m5_1',
    lessonId: 'lesson_design_m5_flows',
    conceptId: 'ux_flows',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Ứng dụng ghi chú của bạn bắt người mới điền 9 thông tin cá nhân và xem 6 màn giới thiệu trước khi cho tạo ghi chú đầu tiên. Tỷ lệ rời bỏ ở bước 1 lên tới 68%. Nên sửa thế nào?',
    questionEn: 'Your notes app forces new signups through a 9-field survey and 6 intro slides before creating their first note, causing 68% drop-off. Best fix?',
    visualAsset: 'ui_hierarchy',
    options: [
      { id: 'a', labelVi: 'Đưa người dùng vào thẳng mẫu ghi chú tương tác ngay lập tức (Progressive Disclosure), hỏi cài đặt phụ sau', labelEn: 'Bring users straight to an interactive starter note and defer optional settings' },
      { id: 'b', labelVi: 'Khóa nút Bỏ qua để ép mọi người đọc đủ 6 màn giới thiệu', labelEn: 'Hide the Skip button so everyone reads all 6 slides', distractorExplanationVi: 'Ép đọc dài chỉ làm tăng mạnh tỷ lệ thoát ứng dụng.', distractorExplanationEn: 'Forcing mandatory slides worsens early abandonment.' },
    ],
    correctAnswer: 'a',
    explanationVi: 'Onboarding hiệu quả rút ngắn thời gian chạm giá trị đầu tiên (Time-to-Value) và mở dần tùy chọn nâng cao khi cần.',
    explanationEn: 'Great onboarding minimizes Time-to-Value and uses progressive disclosure for secondary setup.',
    learningObjectiveVi: 'Tối ưu luồng Onboarding.',
    learningObjectiveEn: 'Optimize user onboarding flows.',
    gameplayTipVi: 'UX flow mượt giúp tăng tỷ lệ chuyển đổi trong phễu sản phẩm.',
    gameplayTipEn: 'Low-friction onboarding directly lifts product activation metrics.',
  },
  {
    questionId: 'q_des_m6_1',
    lessonId: 'lesson_design_m6_responsive',
    conceptId: 'responsive_design',
    kind: 'compare_designs',
    difficulty: 'applied',
    visualPromptKind: 'mobile_layout',
    questionVi: 'Thử thách "Design for Mobile" (390px): Bạn có 1 thanh 4 tài khoản AI và 1 bảng chi tiết. Cách sắp xếp nào tốt nhất cho màn hình di động 390px?',
    questionEn: 'Mobile Design Challenge (390px): You must fit 4 AI Accounts plus the active account summary on a narrow phone viewport. Which redesign works best?',
    visualAsset: 'responsive_layout',
    visualSnippet: 'Desktop: 4 columns | Mobile 390px: Option A horizontal scroll strip + summary below vs Option B 4 squeezed 90px columns',
    options: [
      {
        id: 'a',
        labelVi: 'Giữ dải Tài khoản cuộn ngang gọn 1 hàng có nút mũi tên/chạm >=44px, đặt phần Chi tiết ngay bên dưới tràn đủ chiều rộng',
        labelEn: 'Keep Accounts in a single horizontally scrollable strip with >=44px tap targets and stack the detail panel full-width below',
      },
      {
        id: 'b',
        labelVi: 'Ép cả 4 cột Account đứng cạnh nhau trên 390px (mỗi cột rộng ~85px) với chữ 8px',
        labelEn: 'Force all 4 columns side-by-side at ~85px width with 8px text',
        distractorExplanationVi: '85px không đủ hiển thị nhãn hay nút bấm; chữ 8px không đọc được trên điện thoại.',
        distractorExplanationEn: '85px columns crush labels and violate minimum touch and legibility thresholds.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Dải cuộn ngang giữ đúng mật độ dễ đọc mà không kéo dài màn hình thành hàng chục thẻ lặp lại, phần chi tiết xếp xuống dưới rộng rãi.',
    explanationEn: 'Intentional horizontal scroll strips prevent vertical bloat while preserving readable chip widths and full-width detail views.',
    learningObjectiveVi: 'Áp dụng chiến lược Responsive trên viewport hẹp.',
    learningObjectiveEn: 'Design usable mobile layouts under 390px constraints.',
    gameplayTipVi: 'Đây chính là nguyên tắc của thanh chọn Provider/Account ngang mới trong Vibe Studio.',
    gameplayTipEn: 'This exact pattern powers the new compact horizontal selector.',
  },
  {
    questionId: 'q_des_m7_1',
    lessonId: 'lesson_design_m7_accessibility',
    conceptId: 'accessibility_ux',
    kind: 'true_false',
    difficulty: 'foundational',
    questionVi: 'Đúng hay Sai: Theo chuẩn WCAG AA, chữ nội dung thông thường cần tỷ lệ tương phản tối thiểu khoảng 4.5:1 và mọi nút chức năng cần điều khiển được bằng bàn phím.',
    questionEn: 'True or False: WCAG AA requires around 4.5:1 contrast for normal body text and keyboard operability across interactive controls.',
    visualAsset: 'ui_hierarchy',
    options: [
      { id: 'true', labelVi: 'Đúng — Đây là ngưỡng cơ bản để đảm bảo khả năng đọc & tiếp cận', labelEn: 'True — Core baseline for legibility and keyboard operability' },
      { id: 'false', labelVi: 'Sai — Chỉ cần màu xám nhạt 1.5:1 trên nền trắng cho nhẹ nhàng', labelEn: 'False — Subtle 1.5:1 light gray on white is fine', distractorExplanationVi: 'Tương phản 1.5:1 khiến phần lớn người dùng ngoài trời hoặc mắt yếu không thể đọc nổi chữ.', distractorExplanationEn: '1.5:1 contrast is nearly invisible in daylight or for low-vision users.' },
    ],
    correctAnswer: 'true',
    explanationVi: 'Tỷ lệ tương phản >= 4.5:1 (AA) và hỗ trợ Tab/Enter bảo vệ trải nghiệm cho mọi người dùng trong mọi điều kiện ánh sáng.',
    explanationEn: 'WCAG AA contrast (>=4.5:1) and keyboard access benefit every user across real devices and lighting.',
    learningObjectiveVi: 'Nắm chuẩn tương phản và điều hướng bàn phím WCAG.',
    learningObjectiveEn: 'Apply WCAG AA contrast and keyboard standards.',
    gameplayTipVi: 'Tránh tạo bug Accessibility khiến sản phẩm bị trừ điểm khi phát hành.',
    gameplayTipEn: 'Meets accessibility QA checks without extra fix cycles.',
  },
  {
    questionId: 'q_ui_1',
    lessonId: 'lesson_ui_hierarchy',
    conceptId: 'ui_hierarchy',
    kind: 'compare_designs',
    difficulty: 'applied',
    visualPromptKind: 'dashboard_flaw',
    questionVi: 'Một thẻ dự án có 6 số liệu đều cùng cỡ chữ 16px in đậm và 4 nút hành động cùng màu xanh rực. Giải pháp Visual Hierarchy chuẩn nhất là gì?',
    questionEn: 'A project card shows 6 metrics all at 16px bold with 4 bright blue CTAs. What fixes visual hierarchy?',
    visualAsset: 'ui_hierarchy',
    options: [
      {
        id: 'a',
        labelVi: 'Phóng to KPI chính làm Hero, nhóm thông tin phụ bằng chữ nhỏ/nhạt hơn và giữ duy nhất 1 Primary Button',
        labelEn: 'Elevate the primary KPI cleanly, de-emphasize secondary metadata, and isolate 1 Primary CTA',
      },
      {
        id: 'b',
        labelVi: 'Đóng khung dày và thêm nền màu neon khác nhau cho cả 6 số liệu',
        labelEn: 'Give every metric a thick neon box of its own',
        distractorExplanationVi: 'Tạo nhiều điểm nhấn ngang nhau khiến mắt người dùng không biết đọc gì trước.',
        distractorExplanationEn: 'Six competing neon boxes destroy scanning priority.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Phân cấp thị giác (Focal Point, Contrast, Grouping & Whitespace) dẫn mắt đi đúng thứ tự: Hero -> Chi tiết phụ -> 1 hành động chính.',
    explanationEn: 'Hierarchy establishes a crisp reading path: primary KPI -> supporting details -> single primary CTA.',
    learningObjectiveVi: 'Phân tách chính/phụ trong bố cục UI.',
    learningObjectiveEn: 'Prioritize focal hierarchy cleanly.',
    gameplayTipVi: 'Tinh thông UI Hierarchy tăng trực tiếp điểm UI Quality khi phát hành.',
    gameplayTipEn: 'UI Hierarchy mastery increases UI quality and trims design rework.',
  },
  {
    questionId: 'q_ui_2',
    lessonId: 'lesson_ui_hierarchy',
    conceptId: 'ui_hierarchy',
    kind: 'true_false',
    difficulty: 'foundational',
    questionVi: 'Đúng hay Sai: Khoảng trắng (Whitespace) quanh các khối nội dung giúp tách nhóm logic rõ ràng và giảm cảm giác rối mắt mà không cần thêm đường kẻ.',
    questionEn: 'True or False: Purposeful whitespace groups related controls cleanly and reduces clutter without extra heavy borders.',
    visualAsset: 'ui_hierarchy',
    options: [
      { id: 'true', labelVi: 'Đúng — Whitespace là công cụ phân nhóm & tạo nhịp thở thị giác hiệu quả', labelEn: 'True — Whitespace establishes visual grouping and scannability' },
      { id: 'false', labelVi: 'Sai — Khoảng trắng là lãng phí diện tích, phải nhồi kín 100% khung hình', labelEn: 'False — Empty space wastes screen area', distractorExplanationVi: 'Mật độ dày đặc không khoảng thở làm người dùng bỏ lỡ nút bấm quan trọng.', distractorExplanationEn: 'Over-packed walls of controls overwhelm attention and cause misclicks.' },
    ],
    correctAnswer: 'true',
    explanationVi: 'Proximity + Whitespace tách nhóm tự nhiên hơn đường viền dày, giúp màn hình chuyên nghiệp và dễ đọc.',
    explanationEn: 'Proximity paired with clean spacing groups related elements gracefully.',
    learningObjectiveVi: 'Sử dụng Whitespace đúng nguyên tắc Proximity.',
    learningObjectiveEn: 'Use spacing intentionally for grouping.',
    gameplayTipVi: 'Áp dụng khoảng đệm chuẩn giúp giảm bug chồng chéo UI.',
    gameplayTipEn: 'Clean spacing guards against layout overlap bugs.',
  },
  {
    questionId: 'q_ui_styles_1',
    lessonId: 'lesson_ui_styles',
    conceptId: 'ui_styles',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Khách hàng đặt làm công cụ phân tích tài chính doanh nghiệp dùng hàng ngày (Data-Heavy SaaS). Phong cách nào phù hợp nhất?',
    questionEn: 'A client needs a daily B2B Financial Analytics SaaS packed with tables and filters. Which style direction fits best?',
    visualAsset: 'ui_styles',
    options: [
      {
        id: 'a',
        labelVi: 'Swiss Grid / Enterprise Bento sáng gọn: bảng rõ nét, màu trạng thái tiết chế, tương phản cao',
        labelEn: 'Crisp Swiss Grid / Enterprise Bento with restrained status color and high-contrast tabular numbers',
      },
      {
        id: 'b',
        labelVi: 'Y2K Chrome & chữ nghệ thuật phát sáng nhấp nháy ở mọi hàng bảng',
        labelEn: 'Animated Y2K neon chrome glow across every table row',
        distractorExplanationVi: 'Hiệu ứng nhấp nháy gây mỏi mắt nghiêm trọng khi phân tích số liệu hàng giờ.',
        distractorExplanationEn: 'Heavy neon glows cause eye fatigue during long data workflows.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Hệ thống tài chính ưu tiên khả năng quét số chính xác, bố cục lưới chặt chẽ và tín hiệu màu ngữ nghĩa tiết chế.',
    explanationEn: 'Financial tools require structured grids, tabular clarity, and restrained semantic color cues.',
    learningObjectiveVi: 'Chọn Style UI theo đúng ngữ cảnh sản phẩm.',
    learningObjectiveEn: 'Match aesthetic system to product domain.',
    gameplayTipVi: 'Chọn đúng hướng thiết kế nâng điểm Market Fit ngay lúc launch.',
    gameplayTipEn: 'Domain-aligned UI direction boosts Market Fit and user ratings.',
  },
  {
    questionId: 'q_des_m8_1',
    lessonId: 'lesson_design_m8_evaluation',
    conceptId: 'design_evaluation',
    kind: 'spot_error',
    difficulty: 'mastery',
    visualPromptKind: 'dashboard_flaw',
    questionVi: 'Thử thách "Cải tạo Dashboard Rối": Trên màn hình mẫu, cả 5 nút đều màu xanh rực giống hệt nhau, Sidebar chiếm 42% chiều ngang và số Doanh thu nằm ở dòng 11px dưới cùng. Cần sửa ưu tiên điều gì?',
    questionEn: 'Challenge "Improve a Confusing Dashboard": 5 identical bright buttons, a 42%-wide sidebar competing for attention, and core KPIs buried in 11px footer text. Best fix?',
    visualAsset: 'ui_hierarchy',
    visualSnippet: 'Sidebar 42% | 5 identical loud CTAs | Core KPI buried in 11px footer | Inconsistent 4px/22px/7px gaps',
    options: [
      {
        id: 'a',
        labelVi: 'Thu gọn Sidebar (~220px), đưa KPI chính lên vùng nổi bật trên cùng, giữ 1 nút Primary và thống nhất bước đệm 8px/16px',
        labelEn: 'Compact the sidebar, elevate core KPIs into the hero zone, keep 1 Primary CTA, and unify 8px/16px spacing',
      },
      {
        id: 'b',
        labelVi: 'Giữ nguyên bố cục nhưng tô viền cầu vồng cho cả 5 nút để đỡ đơn điệu',
        labelEn: 'Keep the exact layout and add rainbow outlines to all 5 buttons',
        distractorExplanationVi: 'Thêm viền màu chỉ tăng nhiễu thị giác mà không sửa việc thiếu phân cấp và thông tin quan trọng bị chôn vùi.',
        distractorExplanationEn: 'More decoration worsens visual noise without restoring hierarchy or surfacing buried KPIs.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Thu gọn điều hướng phụ, ưu tiên thông tin quan trọng và chỉ định 1 hành động chính giúp người vận hành nắm tình hình trong 2 giây.',
    explanationEn: 'Shrinking competing chrome, surfacing key KPIs, and isolating one primary action restores immediate scanability.',
    learningObjectiveVi: 'Chẩn đoán và tái cấu trúc Dashboard thực tế.',
    learningObjectiveEn: 'Diagnose and restructure cluttered dashboards.',
    gameplayTipVi: 'Tinh thông đánh giá UI/UX giảm đáng kể chi phí sửa giao diện ở mọi dự án lớn.',
    gameplayTipEn: 'Mastery unlocks peak Design Rework Reduction across Studio Projects.',
  },
];
