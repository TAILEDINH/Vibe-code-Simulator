import { VERIFIED_MEDIA_CATALOG } from '../mediaCatalog';
import { AcademyLesson, AcademyQuestion } from '../types';

export const TECHNICAL_LESSONS: AcademyLesson[] = [
  {
    id: 'lesson_tech_m1_programming',
    academyId: 'technical',
    moduleNumber: 1,
    pathId: 'tech_m1',
    level: 1,
    conceptId: 'prog_foundations',
    linkedSkill: 'technical',
    titleVi: 'Module 1 — Nền tảng Lập trình: Biến, Điều kiện, Hàm & Xử lý Lỗi',
    titleEn: 'Module 1 — Programming Foundations: Variables, Functions & Error Guards',
    learningObjectivesVi: [
      'Hiểu biến, kiểu dữ liệu, điều kiện rẽ nhánh, vòng lặp, mảng và đối tượng',
      'Biết cách bảo vệ hàm khỏi giá trị rỗng hoặc chia cho 0 (Edge-case Guard)',
    ],
    learningObjectivesEn: [
      'Understand variables, conditions, loops, arrays, objects, and pure functions',
      'Protect functions against invalid inputs and zero/null edge cases',
    ],
    familiarProblemVi:
      'Một tính năng tính giá trung bình chạy ổn suốt cả tuần, đến khi có sản phẩm mới chưa có đơn hàng nào (số lượng = 0) thì cả ứng dụng đột ngột sập trắng trang vì phép chia cho 0.',
    familiarProblemEn:
      'An average-price calculator runs smoothly all week until a brand-new product has 0 orders — dividing by zero crashes the page.',
    analogyVi:
      'Ví dụ đời thường: Hàm giống như một máy pha tự động — nếu bạn không kiểm tra xem cốc có đặt sẵn bên dưới không (đầu vào hợp lệ), nước sẽ đổ tràn ra bàn.',
    analogyEn:
      'Analogy: A function acts like a coffee dispenser — without checking whether a cup is placed underneath (input guard), hot liquid spills everywhere.',
    formalMechanismVi:
      'Chương trình vận hành bằng biến lưu trạng thái, cấu trúc điều kiện (if/else) xử lý biên hợp lệ trước (early return), vòng lặp duyệt mảng (Array), đối tượng (Object) gom thuộc tính và khối try/catch hoặc kiểu kết quả an toàn để không làm sập luồng chính.',
    formalMechanismEn:
      'Programs store state in typed variables, enforce early-return guards on boundary inputs, iterate cleanly over arrays/objects, and isolate exceptions via explicit error handling.',
    visualType: 'api_backend',
    visualDemoType: 'http_api_flow',
    visualCaptionVi:
      'Minh họa đường đi dữ liệu qua hàm có kiểm tra điều kiện biên (Guard) vs hàm thiếu kiểm tra gây crash.',
    visualCaptionEn:
      'Trace how input validation guards prevent runtime crashes before processing logic.',
    transcriptVi:
      'Đặt câu lệnh kiểm tra `if (count <= 0) return 0;` ở đầu hàm giúp ngăn chặn toàn bộ lỗi NaN hoặc crash lan sang biểu đồ doanh thu.',
    transcriptEn:
      'Adding an early `if (count <= 0) return 0;` guard stops NaN corruption before it reaches billing views.',
    definitionVi:
      'Hàm an toàn luôn xác nhận kiểu và giới hạn dữ liệu đầu vào trước khi thực thi logic tính toán.',
    definitionEn:
      'Reliable functions validate edge cases early before computing transformations or mutations.',
    exampleVi:
      'Trong bộ tính Chi phí Token/1M của Vibe Studio, khi `effectiveWeeklyQuota === 0` phải trả về `null` thay vì chia cho 0.',
    exampleEn:
      'In the Vibe Studio plan economics calculator, zero quota returns null safely instead of Infinity.',
    misconceptionVi:
      'Ngộ nhận: "Chỉ lập trình viên chuyên sâu mới cần biết biến và lỗi biên." Người điều phối AI mà không nhận ra lỗi biên sẽ không biết vì sao Agent báo hỏng.',
    misconceptionEn:
      'Misconception: "Only senior engineers need to spot edge cases." Understanding functions helps you verify AI-generated patches instead of trusting blindly.',
    gameplayBenefitVi:
      'Giảm lỗi Logic & Functional Bug phát sinh khi Coder Agent sinh mã.',
    gameplayBenefitEn:
      'Reduces functional logic defects in generated implementations.',
    sourceReference: 'MDN JavaScript First Steps & Error Handling',
    externalReferences: [VERIFIED_MEDIA_CATALOG.mdn_http_css],
    lastReviewedDate: '2026-12-07',
  },
  {
    id: 'lesson_tech_m2_web',
    academyId: 'technical',
    moduleNumber: 2,
    pathId: 'tech_m2',
    level: 2,
    conceptId: 'web_dom_foundations',
    linkedSkill: 'technical',
    titleVi: 'Module 2 — Nền tảng Web: HTML, CSS, DOM & Sự kiện Trình duyệt',
    titleEn: 'Module 2 — Web Foundations: HTML Semantics, CSS, DOM & Events',
    learningObjectivesVi: [
      'Hiểu vai trò tách bạch của HTML (cấu trúc), CSS (trình bày) và JS (tương tác)',
      'Biết DOM là cây phần tử sống trong trình duyệt phản ứng với sự kiện click/input',
    ],
    learningObjectivesEn: [
      'Separate HTML structure, CSS layout styling, and JS DOM event logic',
      'Understand how browser events mutate rendered DOM nodes',
    ],
    familiarProblemVi:
      'Nút bấm trên web trông y hệt nút thật nhưng bấm mãi không có chuyện gì xảy ra — hóa ra lập trình viên dùng thẻ `<div>` thiếu sự kiện và quên chặn form tải lại toàn trang.',
    familiarProblemEn:
      'A sleek web button does nothing on click because a non-semantic element missed click wiring or a form reloaded the entire page.',
    formalMechanismVi:
      'Trình duyệt phân tích HTML thành cây DOM (Document Object Model), áp dụng quy tắc CSSOM để dựng khung hình, và gắn Event Listener vào node. Việc chọn đúng thẻ ngữ nghĩa (<button>, <form>) giúp trình duyệt xử lý Focus, Enter và Accessibility tự nhiên.',
    formalMechanismEn:
      'Browsers parse HTML into the live DOM tree, resolve CSS rules for layout/paint, and dispatch DOM events to handlers. Semantic HTML tags automatically provide keyboard and form semantics.',
    visualType: 'responsive_layout',
    visualDemoType: 'responsive_breakpoints',
    visualCaptionVi:
      'Cấu trúc HTML + CSS + DOM tương ứng trên màn hình trình duyệt.',
    visualCaptionEn:
      'How HTML, CSS, and DOM event handlers combine inside the live browser viewport.',
    transcriptVi:
      'HTML định nghĩa ý nghĩa nút/nhãn, CSS lo bố cục responsive, và JavaScript lắng nghe sự kiện cập nhật giao diện mà không tải lại trang.',
    transcriptEn:
      'HTML provides semantic structure, CSS handles responsive geometry, and JavaScript drives event-based state updates.',
    definitionVi:
      'DOM là cầu nối trực tiếp cho phép mã JavaScript đọc và cập nhật giao diện HTML/CSS ngay lập tức trong trình duyệt.',
    definitionEn:
      'The DOM bridges HTML structure and CSS layout with live JavaScript event handling.',
    exampleVi:
      'Khi bạn bấm lọc từng Học viện, React cập nhật Virtual DOM để đổi danh sách module trong vài mili-giây.',
    exampleEn:
      'Switching academies triggers reactive DOM updates in milliseconds without reloading the desktop app.',
    misconceptionVi:
      'Ngộ nhận: "Có thể nhồi tất cả style và logic vào một chuỗi HTML thô." Tách lớp rõ ràng giúp bảo trì và sửa lỗi nhanh gấp nhiều lần.',
    misconceptionEn:
      'Misconception: "Mixing inline HTML, styles, and scripts does not matter." Clean separation dramatically reduces UI bugs.',
    gameplayBenefitVi:
      'Nâng khả năng phát hiện lỗi giao diện và sự kiện ở Frontend.',
    gameplayBenefitEn:
      'Improves Frontend defect detection during project development.',
    sourceReference: 'MDN Introduction to the DOM',
    externalReferences: [VERIFIED_MEDIA_CATALOG.mdn_http_css],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['prog_foundations'],
  },
  {
    id: 'lesson_tech_m3_frontend',
    academyId: 'technical',
    moduleNumber: 3,
    pathId: 'tech_m3',
    level: 3,
    conceptId: 'frontend_state',
    linkedSkill: 'technical',
    titleVi: 'Module 3 — Frontend Hiện đại: Component, State, Routing & API Fetch',
    titleEn: 'Module 3 — Frontend Architecture: Components, State, Routing & Fetching',
    learningObjectivesVi: [
      'Hiểu luồng State -> Render và cách giữ Single Source of Truth trên Frontend',
      'Xử lý đầy đủ 3 trạng thái khi gọi API: Loading, Success và Error',
    ],
    learningObjectivesEn: [
      'Maintain a single source of truth across Frontend components and routes',
      'Handle Loading, Empty, Success, and Error UI states on async requests',
    ],
    familiarProblemVi:
      'Thanh tổng Quota ở góc trên màn hình báo còn 150k token, nhưng trong bảng chọn Model ngay bên dưới lại báo đã cạn 0 token vì hai nơi tự lưu bản sao dữ liệu riêng.',
    familiarProblemEn:
      'The top bar shows 150k tokens left while the project card below shows 0 tokens because two UI widgets copied stale state independently.',
    formalMechanismVi:
      'Frontend tách giao diện thành Component nhận dữ liệu từ nguồn trạng thái thống nhất (Single Source of Truth). Mọi thao tác bất đồng bộ (API fetch) phải quản lý rõ trạng thái chờ, lỗi mạng và đồng bộ lại nguồn chính.',
    formalMechanismEn:
      'Component-based UI derives views from a single authoritative state store. Asynchronous fetches explicitly model Loading, Success, Empty, and Error states.',
    visualType: 'api_backend',
    visualDemoType: 'http_api_flow',
    visualCaptionVi:
      'Sơ đồ dữ liệu một chiều từ State chuẩn -> Component con và vòng đời Loading/Success/Error.',
    visualCaptionEn:
      'Single source of truth state flow and async fetch lifecycle.',
    transcriptVi:
      'Khi mọi bảng cùng đọc trực tiếp từ `aiCore` và `SUBSCRIPTION_PLAN_REGISTRY`, không bao giờ xảy ra lệch số giữa Header, Cửa hàng và Dự án.',
    transcriptEn:
      'Reading Header, Store, and Project panels from one canonical state eliminates quota desyncs.',
    definitionVi:
      'Kiến trúc Frontend tốt giữ một nguồn sự thật duy nhất (Single Source of Truth) và xử lý đủ mọi trạng thái bất đồng bộ.',
    definitionEn:
      'Sound Frontend architecture derives UI from one canonical state and handles every async phase.',
    exampleVi:
      'Thanh chọn Provider -> Account -> Model đọc trực tiếp cùng nguồn quota nên đổi tài khoản là cập nhật đồng loạt mọi nơi.',
    exampleEn:
      'Selecting an account in the compact horizontal bar updates quota badges and allowed models consistently.',
    misconceptionVi:
      'Ngộ nhận: "Chỉ cần gọi API lấy được dữ liệu thành công là xong." Giao diện không có trạng thái Loading/Error rất dễ treo cứng khi mạng chậm.',
    misconceptionEn:
      'Misconception: "Handling the happy-path response is enough." Unhandled loading and failure states break real products.',
    gameplayBenefitVi:
      'Giảm lỗi đồng bộ trạng thái (State Sync Defect) giữa các màn hình sản phẩm.',
    gameplayBenefitEn:
      'Prevents frontend state-synchronization bugs.',
    sourceReference: 'MDN Client-side Frameworks & Fetch API',
    externalReferences: [VERIFIED_MEDIA_CATALOG.mdn_http_css],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['web_dom_foundations'],
  },
  {
    id: 'lesson_tech_m4_backend',
    academyId: 'technical',
    moduleNumber: 4,
    pathId: 'tech_m4',
    level: 4,
    conceptId: 'backend_apis',
    linkedSkill: 'technical',
    titleVi: 'Module 4 — Backend & API: Request/Response, Auth & Status Codes',
    titleEn: 'Module 4 — Backend Architecture, REST Endpoints, Auth & Error Handling',
    learningObjectivesVi: [
      'Phân biệt HTTP Methods (GET/POST/PUT/DELETE) và Status Codes (200, 400, 401, 403, 500)',
      'Tách biệt Authentication (đăng nhập xác thực là ai) với Authorization (quyền được làm gì)',
    ],
    learningObjectivesEn: [
      'Interpret HTTP methods and status codes (2xx, 4xx, 5xx) cleanly',
      'Separate Authentication (identity) from Authorization (permissions) in business logic',
    ],
    familiarProblemVi:
      'Khi API trả về mã `401 Unauthorized` hoặc `500 Internal Server Error`, một số giao diện lại hiện thông báo chung chung "Thành công!" hoặc sập vì cố đọc trường dữ liệu không tồn tại.',
    familiarProblemEn:
      'A server responds with HTTP 401 or 500, yet the UI either ignores the status or crashes trying to parse an unexpected error body.',
    formalMechanismVi:
      'Backend tiếp nhận HTTP Request (Method, Headers, Body), xác thực danh tính (Authentication -> 401 nếu thiếu/sai), kiểm tra quyền hạn (Authorization -> 403 nếu không có quyền), chạy nghiệp vụ và trả JSON Response kèm Status Code đúng ngữ nghĩa.',
    formalMechanismEn:
      'Backends authenticate credentials (401), authorize permissions (403), validate payloads (400), execute business rules, and return structured HTTP status responses.',
    visualType: 'api_backend',
    visualDemoType: 'http_api_flow',
    visualCaptionVi:
      'Hoạt ảnh từng bước Request từ Client -> Auth Gate -> Business Logic -> Database -> Response Code.',
    visualCaptionEn:
      'Animated step-by-step HTTP request flow across Client, Auth, Logic, and Database.',
    transcriptVi:
      'Client gửi Request mang token -> Server xác thực (401 nếu sai) -> kiểm tra quyền (403) -> truy vấn dữ liệu -> trả về JSON 200 OK.',
    transcriptEn:
      'Requests pass Authentication (401 guard), Authorization (403 guard), and business validation before touching data.',
    definitionVi:
      'Backend là nơi giữ luật nghiệp vụ, xác thực danh tính, phân quyền an toàn và bảo vệ dữ liệu khỏi thao tác trái phép từ phía trình duyệt.',
    definitionEn:
      'Backend services enforce authentication, authorization, validation, and transactional business rules.',
    exampleVi:
      'Preflight Validator của Vibe Studio kiểm tra trạng thái Subscription (Auth/Entitlement) và Budget Cap trước khi cho chạy Model.',
    exampleEn:
      'The AI Core preflight validator checks subscription entitlement and prepaid balance before reserving tokens.',
    misconceptionVi:
      'Ngộ nhận: "Kiểm tra quyền trên nút bấm Frontend là đủ an toàn rồi." Bất kỳ ai cũng có thể sửa code trình duyệt hoặc gọi thẳng API nếu Backend không kiểm tra lại.',
    misconceptionEn:
      'Misconception: "Hiding a button in the UI secures the feature." Backends must always re-verify auth and permissions.',
    gameplayBenefitVi:
      'Giảm lỗi tích hợp Frontend–Backend và lỗ hổng phân quyền.',
    gameplayBenefitEn:
      'Improves API integration reliability and auth correctness.',
    sourceReference: 'MDN Overview of HTTP',
    externalReferences: [VERIFIED_MEDIA_CATALOG.mdn_http_css],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['frontend_state'],
  },
  {
    id: 'lesson_tech_m5_database',
    academyId: 'technical',
    moduleNumber: 5,
    pathId: 'tech_m5',
    level: 5,
    conceptId: 'database_design',
    linkedSkill: 'technical',
    titleVi: 'Module 5 — Cơ sở Dữ liệu: Bảng, Khóa ngoại, Index & Migration',
    titleEn: 'Module 5 — Databases: Tables, Foreign Keys, Indexes & Migrations',
    learningObjectivesVi: [
      'Thiết kế quan hệ 1–Nhiều giữa Bảng bằng Khóa chính (PK) và Khóa ngoại (FK)',
      'Hiểu vì sao thiếu Index khiến truy vấn chậm và vì sao phải viết Database Migration an toàn',
    ],
    learningObjectivesEn: [
      'Model clean relational tables using Primary Keys and Foreign Keys',
      'Prevent duplicate data bloat, slow unindexed scans, and unsafe schema migrations',
    ],
    familiarProblemVi:
      'Bạn lưu nguyên tên gói cước và địa chỉ email khách hàng lặp lại vào 10.000 dòng hóa đơn; đến lúc khách đổi email, có dòng cập nhật, có dòng vẫn còn tên cũ gây sai sổ kế toán.',
    familiarProblemEn:
      'Storing duplicate customer profiles inside 10,000 invoice rows causes mismatched reports whenever a user updates their email.',
    formalMechanismVi:
      'Cơ sở dữ liệu quan hệ chuẩn hóa dữ liệu thành các bảng liên kết qua Khóa chính (Primary Key) và Khóa ngoại (Foreign Key). Index tăng tốc truy vấn tìm kiếm mà không phải quét toàn bảng, còn Migration nâng cấp cấu trúc bảng an toàn mà không làm mất dữ liệu cũ.',
    formalMechanismEn:
      'Relational databases normalize entities via Primary and Foreign Keys to prevent update anomalies, use Indexes to accelerate lookups, and evolve schemas cleanly with backward-safe Migrations.',
    visualType: 'database_schema',
    visualDemoType: 'db_relations',
    visualCaptionVi:
      'Sơ đồ liên kết bảng Providers -> Accounts -> Subscriptions -> UsageLedger và tác dụng của Index.',
    visualCaptionEn:
      'Relational diagram linking Accounts, Subscriptions, and Immutable Usage Ledger with Foreign Keys.',
    transcriptVi:
      'Thay vì copy giá gói cước vào 50 chỗ, bảng Accounts trỏ tới ID gói chuẩn và UsageLedger lưu mã `accountId` để truy vết chính xác.',
    transcriptEn:
      'Foreign keys link Accounts to canonical Plans and Usage records without duplicating mutable definitions.',
    definitionVi:
      'Thiết kế dữ liệu tốt loại bỏ trùng lặp thông tin mâu thuẫn, tăng tốc truy vấn qua Index và bảo toàn lịch sử khi nâng cấp phiên bản.',
    definitionEn:
      'Sound database design prevents anomalies with normalized keys, fast indexes, and non-destructive migrations.',
    exampleVi:
      'Save Migration của Vibe Studio bảo tồn nguyên số dư, tài khoản, sản phẩm và tiến độ học cũ khi game nâng cấp phiên bản.',
    exampleEn:
      'Non-destructive migrations preserve player accounts, wallets, and history across new game versions.',
    misconceptionVi:
      'Ngộ nhận: "Cứ đánh Index lên mọi cột là cơ sở dữ liệu chạy nhanh nhất." Quá nhiều Index làm thao tác ghi/thêm dữ liệu mới bị chậm và tốn bộ nhớ.',
    misconceptionEn:
      'Misconception: "Indexing every column makes everything faster." Indexes speed reads on query keys while adding write overhead.',
    gameplayBenefitVi:
      'Giảm lỗi Data Defect và tăng điểm Hiệu năng (Performance) khi lượng user sản phẩm tăng cao.',
    gameplayBenefitEn:
      'Reduces data corruption defects and scales product performance.',
    sourceReference: 'MDN Server-Side Data & Relational Basics',
    externalReferences: [VERIFIED_MEDIA_CATALOG.mdn_http_css],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['backend_apis'],
  },
  {
    id: 'lesson_tech_m6_architecture',
    academyId: 'technical',
    moduleNumber: 6,
    pathId: 'tech_m6',
    level: 6,
    conceptId: 'software_architecture',
    linkedSkill: 'technical',
    titleVi: 'Module 6 — Kiến trúc Module, Cân bằng Tải (Load Balancing) & Chịu lỗi',
    titleEn: 'Module 6 — Modular Architecture, Load Balancing & Fault Tolerance',
    learningObjectivesVi: [
      'Áp dụng Separation of Concerns: tách logic nghiệp vụ, dữ liệu cấu hình và giao diện UI',
      'Hiểu nguyên lý Load Balancer (Cân bằng tải), Health Checks và tự động chuyển hướng (Failover)',
    ],
    learningObjectivesEn: [
      'Separate core domain rules, canonical configuration, and React UI layers',
      'Design Load Balancing with `/health` probes to route traffic cleanly across healthy nodes',
    ],
    familiarProblemVi:
      'Ứng dụng vừa có 1 file code 3.000 dòng rối tung lại chạy trên 1 server đơn lẻ — khi lượng truy cập tăng vọt hoặc server bị treo, toàn bộ khách hàng bị mất kết nối cùng lúc.',
    familiarProblemEn:
      'Running 3,000 tangled lines of UI + billing math on a single backend node causes regressions on every edit and total outage whenever traffic spikes or one process crashes.',
    formalMechanismVi:
      'Kiến trúc Module tách bạch Config -> Core -> UI để cô lập rủi ro. Ở tầng hạ tầng, Load Balancer đứng trước nhiều Backend Server, liên tục kiểm tra Health Check để chia đều lưu lượng và rút ngay server lỗi khỏi vòng quay.',
    formalMechanismEn:
      'Modular architecture isolates Config, Core Domain, and UI layers. In infrastructure, a Load Balancer distributes requests across backend nodes while running continuous Health Checks to drain failing nodes automatically.',
    visualType: 'load_balancing',
    visualDemoType: 'load_balancing',
    visualCaptionVi:
      'Kiến trúc Load Balancer phân phối traffic và tự động chuyển hướng khi 1 Server Node mất Health Check.',
    visualCaptionEn:
      'Clients -> Load Balancer -> Health Check Probes -> Healthy Server Nodes with automatic failover.',
    transcriptVi:
      'Đưa cấu hình vào Registry duy nhất và đặt Load Balancer chia tải kèm Health Check giúp hệ thống vừa dễ bảo trì vừa chịu lỗi khi một server ngưng phản hồi.',
    transcriptEn:
      'Separating clean modules alongside Load Balancers with active Health Checks eliminates single points of failure.',
    keyTerms: [
      {
        term: 'Load Balancer',
        plainVi: 'Bộ điều phối nhận toàn bộ request và chia đều sang các server khỏe mạnh phía sau.',
        plainEn: 'Reverse proxy distributing traffic evenly across healthy backend servers.',
      },
      {
        term: 'Health Check',
        plainVi: 'Tín hiệu kiểm tra định kỳ `/health` giúp Load Balancer ngưng gửi khách tới server đang lỗi.',
        plainEn: 'Periodic `/health` probe detecting unresponsive servers before users fail.',
      },
      {
        term: 'Failover',
        plainVi: 'Tự động dồn tải sang các máy chủ còn sống ngay khi một node gặp sự cố.',
        plainEn: 'Routing traffic seamlessly to remaining healthy nodes during an outage.',
      },
    ],
    definitionVi:
      'Tách biệt trách nhiệm (Separation of Concerns) giữ mỗi module gọn gàng, kiểm thử độc lập được và dễ mở rộng lâu dài.',
    definitionEn:
      'Separation of concerns isolates responsibilities so modules stay testable and maintainable.',
    exampleVi:
      'Chuyển từ 1 file `curriculum.ts` khổng lồ sang 5 file theo từng Học viện giúp bảo trì từng chuyên ngành rõ ràng.',
    exampleEn:
      'Splitting five academies into clean dedicated curriculum modules improves clarity and testability.',
    misconceptionVi:
      'Ngộ nhận: "Nợ kỹ thuật không sao miễn giờ chạy được." Càng về sau nợ kỹ thuật làm thời gian thêm tính năng mới tăng gấp 3–4 lần.',
    misconceptionEn:
      'Misconception: "Technical debt only matters at enterprise scale." Tangled coupling multiplies bug risk even in small studios.',
    gameplayBenefitVi:
      'Cắt giảm Token lãng phí do sửa đi sửa lại khi kiến trúc sạch ngay từ đầu.',
    gameplayBenefitEn:
      'Cuts downstream architectural rework across medium and ambitious projects.',
    sourceReference: 'Software Architecture & Modularity Principles',
    externalReferences: [VERIFIED_MEDIA_CATALOG.mdn_http_css],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['database_design'],
  },
  {
    id: 'lesson_debugging_qa',
    academyId: 'technical',
    moduleNumber: 7,
    pathId: 'path_6_sdlc',
    level: 6,
    conceptId: 'debugging_qa',
    linkedSkill: 'testing',
    titleVi: 'Module 7 — Gỡ lỗi (Debugging), Kiểm thử & Chống Regression',
    titleEn: 'Module 7 — Root-Cause Debugging, Unit/Integration Tests & Regression QA',
    learningObjectivesVi: [
      'Đọc log lỗi, tái hiện đúng lỗi và truy nguyên nhân gốc rễ (Root Cause)',
      'Hiểu Unit Test, Integration Test và Regression Check sau mỗi bản vá',
    ],
    learningObjectivesEn: [
      'Reproduce defects reliably, inspect stack traces, and isolate root causes',
      'Use Unit, Integration, and Regression tests to verify patches safely',
    ],
    familiarProblemVi:
      'Bạn sửa xong lỗi tràn chữ trên điện thoại bằng cách xóa bỏ một lớp CSS chung, nhưng 2 ngày sau khách hàng phản ánh bảng báo cáo trên máy tính bị lệch toàn bộ cột.',
    familiarProblemEn:
      'Fixing a mobile label overflow by editing a shared style accidentally breaks column alignment on desktop reports two days later.',
    formalMechanismVi:
      'Quy trình Debugging chuẩn: Tái hiện lỗi (Reproduce) -> Đọc log/trạng thái xác định Root Cause -> Sửa tối thiểu đúng điểm hỏng -> Viết Unit/Integration Test khóa lỗi -> Chạy lại toàn bộ Regression Suite trước khi phát hành.',
    formalMechanismEn:
      'Structured debugging reproduces the defect, isolates root cause via logs/state, applies a targeted fix, locks in a unit/integration test, and runs regression checks.',
    visualType: 'qa_station',
    visualDemoType: 'http_api_flow',
    visualCaptionVi:
      'Vòng lặp Fix & Verify: Phát hiện lỗi -> Khoanh vùng Root Cause -> Vá -> Chạy Regression Suite.',
    visualCaptionEn:
      'Fix-and-retest QA pipeline preventing regressions from shipping.',
    transcriptVi:
      'Mỗi bản vá không kèm Regression Check đều tiềm ẩn nguy cơ phá hỏng tính năng đã từng chạy tốt.',
    transcriptEn:
      'Every code patch should run regression verification so existing working paths remain intact.',
    definitionVi:
      'Mỗi bản sửa lỗi cần kèm ngữ cảnh lỗi rõ ràng, xác định nguyên nhân gốc và chạy kiểm thử hồi quy (Regression Testing) để chắc chắn không hỏng tính năng cũ.',
    definitionEn:
      'Every bug fix targets root cause and triggers regression verification to ensure earlier behavior stays intact.',
    exampleVi:
      'Sửa CSS cho màn hình mobile phải chạy lại kiểm tra hiển thị trên desktop trước khi bàn giao vào My Products.',
    exampleEn:
      'Verifying desktop alongside mobile after a CSS fix catches cross-viewport regressions.',
    misconceptionVi:
      'Ngộ nhận: "Bỏ qua QA giúp ra mắt nhanh hơn mà không mất gì." Lỗi nghiêm trọng lọt ra ngoài sẽ trừ nặng điểm uy tín và gây sụt giảm người dùng thật.',
    misconceptionEn:
      'Misconception: "Skipping QA is free speed." Uncaught critical bugs destroy product ratings and user retention.',
    gameplayBenefitVi:
      'Giảm số lỗi phát sinh và hạ xác suất lỗi Hồi quy (Regression) khi sửa bug.',
    gameplayBenefitEn:
      'Reduces open defect count and fix-induced regression probability.',
    sourceReference: 'Software Quality & Regression Testing Practices',
    externalReferences: [VERIFIED_MEDIA_CATALOG.mdn_http_css],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['software_architecture'],
  },
  {
    id: 'lesson_tech_m8_security_deploy',
    academyId: 'technical',
    moduleNumber: 8,
    pathId: 'tech_m8',
    level: 8,
    conceptId: 'security_deployment',
    linkedSkill: 'technical',
    titleVi: 'Module 8 — Bảo mật Cơ bản, Đóng gói Build & Giám sát Vận hành',
    titleEn: 'Module 8 — Application Security, Input Validation, Builds & Monitoring',
    learningObjectivesVi: [
      'Nhận diện rủi ro lộ API Key ở Frontend, thiếu Validate dữ liệu và Injection',
      'Hiểu quy trình Build đóng gói production, biến môi trường (Env) và Monitoring lỗi',
    ],
    learningObjectivesEn: [
      'Spot exposed client-side secrets, missing input validation, and auth bypass flaws',
      'Manage production builds, environment separation, and post-release error monitoring',
    ],
    familiarProblemVi:
      'Một nhà phát triển mới gắn thẳng mã bí mật API Key (`sk-live-...`) vào code trình duyệt Frontend; chỉ sau 1 đêm, kẻ xấu trích xuất key và dùng hết hàng nghìn đô tiền tín dụng.',
    familiarProblemEn:
      'A rookie embeds a secret API key directly inside client-side JavaScript — overnight bots scrape it and burn thousands in prepaid credits.',
    formalMechanismVi:
      'Bảo mật ứng dụng yêu cầu: không bao giờ đặt Secret Key trong mã client, luôn kiểm tra/làm sạch dữ liệu đầu vào ở Backend, tách cấu hình Development/Production bằng biến môi trường, kiểm tra bản Build đóng gói thật và theo dõi log lỗi (Monitoring) sau khi phát hành.',
    formalMechanismEn:
      'App security forbids embedding secrets in frontend bundles, validates untrusted inputs server-side, isolates environment configs, verifies production build artifacts, and monitors live errors.',
    visualType: 'api_backend',
    visualDemoType: 'http_api_flow',
    visualCaptionVi:
      'Đặt API Key an toàn trên Backend Proxy & Kiểm tra luồng Đóng gói Production.',
    visualCaptionEn:
      'Keeping secrets server-side and verifying production build & monitoring pipelines.',
    transcriptVi:
      'Luôn giữ API Key ở phía server hoặc môi trường bảo mật, kiểm tra dữ liệu đầu vào trước khi lưu và chạy Smoke Test trên bản build đóng gói thật.',
    transcriptEn:
      'Keep secrets server-side, validate all inputs, and verify packaged production executables.',
    definitionVi:
      'Bảo mật và Triển khai an toàn bảo vệ người dùng, khóa bí mật và sự ổn định thực tế của phần mềm sau khi rời máy lập trình viên.',
    definitionEn:
      'Security & Deployment protect user data, API secrets, and runtime reliability in production.',
    exampleVi:
      'Khi đóng gói Windows EXE, ứng dụng chạy bản production tự chứa cục bộ thay vì phụ thuộc localhost dev server.',
    exampleEn:
      'Packaged desktop builds bundle static production assets and run standalone smoke tests offline.',
    misconceptionVi:
      'Ngộ nhận: "App nhỏ chưa nổi tiếng thì không ai tấn công đâu." Bot quét tự động kiểm tra lỗ hổng và lộ API key trên Internet liên tục 24/7.',
    misconceptionEn:
      'Misconception: "Small apps are too obscure to target." Automated scanners harvest leaked keys continuously.',
    gameplayBenefitVi:
      'Mở khóa khả năng vận hành Hạ tầng Server & Đánh giá An toàn AI ở các giai đoạn xưởng lớn.',
    gameplayBenefitEn:
      'Enables advanced technical prerequisites for Stage 5–7 Vibe Studio infrastructure.',
    sourceReference: 'MDN Website Security & Deployment Basics',
    externalReferences: [VERIFIED_MEDIA_CATALOG.mdn_http_css],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['debugging_qa'],
    unlocksCapabilityVi: 'Điều kiện mở Hạ tầng Máy chủ & Lab Kiểm thử Nâng cao',
    unlocksCapabilityEn: 'Unlocks Technical Prerequisite for Server & Eval Labs',
  },
];

export const TECHNICAL_QUESTIONS: AcademyQuestion[] = [
  {
    questionId: 'q_tech_m1_1',
    lessonId: 'lesson_tech_m1_programming',
    conceptId: 'prog_foundations',
    kind: 'diagnose_bug',
    difficulty: 'foundational',
    visualPromptKind: 'code_bug',
    visualSnippet: 'function avgRevenue(totalUsd, customers) {\n  return totalUsd / customers.length;\n}',
    questionVi: 'Nhìn vào đoạn hàm tính doanh thu trung bình `avgRevenue(totalUsd, customers)` khi mảng `customers` rỗng (`[]`). Lỗi gì sẽ xảy ra và sửa thế nào?',
    questionEn: 'Inspect `avgRevenue(totalUsd, customers)` when `customers` is an empty array `[]`. What bug occurs and how should you fix it?',
    visualAsset: 'api_backend',
    options: [
      {
        id: 'a',
        labelVi: 'Chia cho 0 tạo ra NaN/Infinity; cần thêm guard `if (customers.length === 0) return 0;` ở đầu hàm',
        labelEn: 'Dividing by 0 yields NaN/Infinity; add `if (customers.length === 0) return 0;` at the top',
      },
      {
        id: 'b',
        labelVi: 'Không có lỗi gì vì JavaScript tự động chuyển phép chia cho 0 thành số 1',
        labelEn: 'No bug — JavaScript turns division by zero into 1 automatically',
        distractorExplanationVi: 'Trong JS, `0 / 0` cho ra `NaN` và `100 / 0` cho ra `Infinity`, làm hỏng toàn bộ hiển thị tiền tệ.',
        distractorExplanationEn: 'In JS, `0 / 0` yields `NaN` and breaks currency formatting.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Kiểm tra đầu vào biên (`length === 0`) giúp hàm trả về giá trị an toàn 0 thay vì `NaN` lan khắp giao diện.',
    explanationEn: 'Early boundary guards (`length === 0`) safely return 0 instead of propagating NaN across dashboards.',
    learningObjectiveVi: 'Sửa hàm bị lỗi chia cho 0.',
    learningObjectiveEn: 'Fix an edge-case division-by-zero bug.',
    gameplayTipVi: 'Đây là kiểu lỗi phổ biến nhất cần bắt khi review code của Coder Agent.',
    gameplayTipEn: 'Spotting missing edge guards catches functional bugs early.',
  },
  {
    questionId: 'q_tech_m2_1',
    lessonId: 'lesson_tech_m2_web',
    conceptId: 'web_dom_foundations',
    kind: 'single_choice',
    difficulty: 'foundational',
    questionVi: 'Trên trang đăng ký, người dùng bấm Enter trong ô nhập liệu nhưng lại làm trình duyệt tải lại trắng cả trang thay vì lưu dữ liệu tại chỗ. Nguyên nhân kỹ thuật phổ biến nhất là gì?',
    questionEn: 'Pressing Enter inside a web form reloads the entire page instead of saving asynchronously. What is the most common technical cause?',
    visualAsset: 'responsive_layout',
    options: [
      { id: 'a', labelVi: 'Hàm `onSubmit` quên gọi `event.preventDefault()` để chặn hành vi tải lại mặc định của thẻ `<form>`', labelEn: 'The submit handler forgot `event.preventDefault()`, triggering default browser form navigation' },
      { id: 'b', labelVi: 'Thiếu màu nền CSS trên nút bấm', labelEn: 'Missing CSS background color on the button', distractorExplanationVi: 'Màu CSS không quyết định hành vi gửi form của trình duyệt.', distractorExplanationEn: 'CSS color has no effect on default form submission.' },
    ],
    correctAnswer: 'a',
    explanationVi: 'Thẻ `<form>` mặc định gửi HTTP GET/POST và tải lại trang trừ khi JavaScript xử lý `event.preventDefault()`.',
    explanationEn: 'HTML `<form>` triggers full page navigation on submit unless intercepted cleanly with `preventDefault()`.',
    learningObjectiveVi: 'Hiểu cơ chế sự kiện DOM trên trình duyệt.',
    learningObjectiveEn: 'Understand browser form DOM events.',
    gameplayTipVi: 'Hiểu DOM giúp gỡ lỗi tương tác Frontend nhanh hơn.',
    gameplayTipEn: 'DOM event fluency catches UI interaction bugs cleanly.',
  },
  {
    questionId: 'q_tech_m3_1',
    lessonId: 'lesson_tech_m3_frontend',
    conceptId: 'frontend_state',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Thanh tiêu đề báo còn 100k token nhưng thẻ dự án vẫn hiện 200k token cũ vì 2 component tự giữ `useState` riêng cho quota. Kiến trúc đúng là gì?',
    questionEn: 'Top bar displays 100k tokens left while the Project card shows stale 200k because each component stores its own local copy. Proper fix?',
    visualAsset: 'api_backend',
    options: [
      { id: 'a', labelVi: 'Nâng state lên 1 nguồn chuẩn duy nhất (Single Source of Truth) và truyền xuống để mọi nơi luôn đồng bộ', labelEn: 'Lift state into one Single Source of Truth so every view derives identical values' },
      { id: 'b', labelVi: 'Đặt bộ đếm `setInterval` tải lại trang mỗi 5 giây', labelEn: 'Reload the entire page every 5 seconds with `setInterval`', distractorExplanationVi: 'Tải lại toàn trang làm mất trạng thái đang gõ và rất giật lag.', distractorExplanationEn: 'Full page reloads destroy active form state and feel broken.' },
    ],
    correctAnswer: 'a',
    explanationVi: 'Một nguồn sự thật duy nhất (Single Source of Truth) đảm bảo mọi thành phần hiển thị cùng số liệu tại cùng thời điểm.',
    explanationEn: 'Single Source of Truth eliminates UI drift between panels.',
    learningObjectiveVi: 'Áp dụng quản lý State Frontend chuẩn.',
    learningObjectiveEn: 'Apply Single Source of Truth state patterns.',
    gameplayTipVi: 'Đây cũng là nguyên tắc cho Quota Pool trong game.',
    gameplayTipEn: 'Your game core applies this exact single-registry rule.',
  },
  {
    questionId: 'q_tech_m4_1',
    lessonId: 'lesson_tech_m4_backend',
    conceptId: 'backend_apis',
    kind: 'spot_error',
    difficulty: 'applied',
    visualPromptKind: 'code_bug',
    visualSnippet: 'POST /api/billing/topup -> Status: 200 OK\nBody: { "error": "Insufficient funds", "ok": false }',
    questionVi: 'Nhìn vào phản hồi API trên: Lỗi thiết kế nằm ở đâu?',
    questionEn: 'Inspect this backend API response when a top-up fails due to insufficient funds. What is designed improperly?',
    visualAsset: 'api_backend',
    options: [
      {
        id: 'a',
        labelVi: 'Trả mã HTTP `200 OK` cho một giao dịch thất bại — lẽ ra phải dùng mã `400` / `402` / `422` để Client xử lý lỗi đúng chuẩn',
        labelEn: 'Returning HTTP `200 OK` on a failed transaction instead of a `4xx` client error status code',
      },
      {
        id: 'b',
        labelVi: 'API trả dữ liệu JSON thay vì file ảnh PNG',
        labelEn: 'Returning JSON instead of a PNG image',
        distractorExplanationVi: 'JSON là chuẩn chung cho REST API; vấn đề nằm ở mã HTTP 200 đánh lừa Client là thành công.',
        distractorExplanationEn: 'JSON is standard; returning 200 OK masks failure.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Status Code `2xx` chỉ dành cho kết quả thành công; lỗi dữ liệu hoặc từ chối nghiệp vụ cần mã `4xx` để frontend và monitoring bắt chính xác.',
    explanationEn: 'Semantic HTTP status codes (`4xx` vs `2xx`) let clients and monitoring distinguish failures reliably.',
    learningObjectiveVi: 'Nhận diện HTTP Status Code sai chuẩn.',
    learningObjectiveEn: 'Identify incorrect HTTP API status codes.',
    gameplayTipVi: 'Kiểm tra kỹ API response schema trong giai đoạn Backend Dev.',
    gameplayTipEn: 'Catching misleading API status codes stops silent UI failures.',
  },
  {
    questionId: 'q_tech_m5_1',
    lessonId: 'lesson_tech_m5_database',
    conceptId: 'database_design',
    kind: 'diagnose_bug',
    difficulty: 'applied',
    questionVi: 'Bảng `usage_records` chứa 2 triệu dòng, mỗi dòng copy trực tiếp cột `account_name` bằng chữ thay vì liên kết khóa ngoại `account_id`. Chuyện gì xảy ra khi người chơi đổi tên tài khoản?',
    questionEn: 'A `usage_records` table stores 2 million rows with raw `account_name` strings instead of an `account_id` Foreign Key. What goes wrong when renaming an account?',
    visualAsset: 'database_schema',
    options: [
      {
        id: 'a',
        labelVi: 'Dữ liệu bị phân mảnh: các dòng cũ vẫn mang tên cũ hoặc phải quét cập nhật 2 triệu dòng dễ gây lỗi',
        labelEn: 'Data fragments: historical rows drift out of sync or require expensive multi-million-row string rewrites',
      },
      {
        id: 'b',
        labelVi: 'Database tự động xóa toàn bộ bảng vì quá dài',
        labelEn: 'The database automatically deletes the table',
        distractorExplanationVi: 'Database không tự xóa bảng, nhưng dữ liệu quan hệ bị mất đồng bộ nghiêm trọng.',
        distractorExplanationEn: 'It causes update anomalies and fragmented reporting rather than auto-deletion.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Dùng Foreign Key `account_id` giúp đổi tên ở 1 nơi duy nhất trong bảng `accounts` mà toàn bộ lịch sử vẫn nhất quán.',
    explanationEn: 'Referencing a stable `account_id` foreign key avoids update anomalies across millions of rows.',
    learningObjectiveVi: 'Chẩn đoán lỗi thiết kế quan hệ Database.',
    learningObjectiveEn: 'Diagnose denormalized database relationship flaws.',
    gameplayTipVi: 'Sổ cái UsageLedger của bạn dùng `accountId` làm khóa liên kết bất biến.',
    gameplayTipEn: 'AI Core ledger records reference immutable `accountId` keys.',
  },
  {
    questionId: 'q_tech_m6_1',
    lessonId: 'lesson_tech_m6_architecture',
    conceptId: 'software_architecture',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Sản phẩm của bạn đang tăng nhanh tính năng mới. Kiến trúc nào giúp ít phát sinh Bug lan truyền nhất khi nhiều Agent cùng làm việc song song?',
    questionEn: 'Your product is growing quickly with multiple builders working in parallel. Which architecture reduces cross-feature regressions most?',
    visualAsset: 'api_backend',
    options: [
      { id: 'a', labelVi: 'Kiến trúc module tách lớp rõ (Domain Logic riêng, Config riêng, UI riêng) kèm giao diện hợp đồng rõ ràng', labelEn: 'Modular architecture separating canonical Config, pure Domain Logic, and UI views' },
      { id: 'b', labelVi: 'Gộp toàn bộ logic và UI vào 1 file duy nhất 5.000 dòng cho dễ tìm bằng Ctrl+F', labelEn: 'Merge every feature and component into one 5,000-line file', distractorExplanationVi: 'File khổng lồ gây xung đột code liên tục và làm Context Agent phình to.', distractorExplanationEn: 'Monolithic files bloat Agent context and maximize merge/regression conflicts.' },
    ],
    correctAnswer: 'a',
    explanationVi: 'Tách module rành mạch vừa giúp Context Agent gọn nhẹ vừa cô lập phạm vi ảnh hưởng của mỗi lần sửa code.',
    explanationEn: 'Modular boundaries keep AI context focused and isolate code changes.',
    learningObjectiveVi: 'Chọn kiến trúc phù hợp cho quy mô sản phẩm.',
    learningObjectiveEn: 'Select modular architecture for maintainability.',
    gameplayTipVi: 'Kiến trúc tách module giảm trực tiếp Token sửa lỗi lặp.',
    gameplayTipEn: 'Clean modularity slashes context bloat and bug-fix token burn.',
  },
  {
    questionId: 'q_tech_load_balancer_1',
    lessonId: 'lesson_tech_m6_architecture',
    conceptId: 'software_architecture',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Hệ thống có 3 Backend Server đứng sau một Load Balancer. Nếu Server C bất ngờ mất kết nối, điều gì giúp người dùng không bị văng lỗi?',
    questionEn: 'Three backend servers sit behind a Load Balancer. If Server C suddenly crashes, what keeps end users online without downtime?',
    visualAsset: 'api_backend',
    options: [
      {
        id: 'a',
        labelVi: 'Health Check phát hiện Server C lỗi và Load Balancer tự động chia 100% request sang Server A & B (Failover)',
        labelEn: 'Active Health Checks mark Server C unhealthy and the Load Balancer reroutes 100% of traffic cleanly to Servers A & B',
      },
      {
        id: 'b',
        labelVi: 'Khách hàng phải tự đoán IP của Server A để gõ lại trên trình duyệt',
        labelEn: 'Users must manually guess Server A’s IP address',
        distractorExplanationVi: 'Người dùng chỉ truy cập 1 tên miền / VIP của Load Balancer và không cần biết IP phía sau.',
        distractorExplanationEn: 'Clients always hit the single public Load Balancer endpoint cleanly.',
      },
      {
        id: 'c',
        labelVi: 'Xóa toàn bộ Database để reset kết nối',
        labelEn: 'Drop the database to reset active sockets',
        distractorExplanationVi: 'Xóa dữ liệu gây thảm họa mất dữ liệu thay vì xử lý điều phối traffic.',
        distractorExplanationEn: 'Destructive database wipes break user state instead of routing traffic.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Load Balancer kết hợp Health Checks định kỳ đảm bảo traffic chỉ đi tới các máy chủ đang trả HTTP 200 OK.',
    explanationEn: 'Load Balancers plus periodic Health Checks continuously steer traffic exclusively to healthy nodes.',
    learningObjectiveVi: 'Thiết kế Load Balancing & Failover tự động.',
    learningObjectiveEn: 'Understand Load Balancer health checks and traffic failover.',
    gameplayTipVi: 'Nguyên lý chia tải tương tự AI Router tự chuyển việc sang Account còn Quota.',
    gameplayTipEn: 'Just like Load Balancing across nodes, AI Routing shifts jobs away from exhausted accounts.',
  },
  {
    questionId: 'q_tech_m7_1',
    lessonId: 'lesson_debugging_qa',
    conceptId: 'debugging_qa',
    kind: 'diagnose_bug',
    difficulty: 'applied',
    visualPromptKind: 'code_bug',
    visualSnippet: 'Bug #41: Sau khi sửa CSS .card padding cho mobile, trang Dashboard Desktop bị tràn cột và gãy bảng tính.',
    questionVi: 'Quy trình xử lý nào chuẩn nhất để vá Bug #41 dứt điểm mà không tạo Regression mới?',
    questionEn: 'What is the disciplined root-cause process to patch Bug #41 without introducing desktop regressions?',
    visualAsset: 'qa_station',
    options: [
      {
        id: 'a',
        labelVi: 'Tái hiện lỗi -> Cô lập phạm vi selector/media query riêng cho mobile -> Thêm test/check cho cả mobile & desktop trước khi bàn giao',
        labelEn: 'Reproduce cleanly -> Scope the CSS fix with a targeted breakpoint/class -> Re-verify both desktop and mobile views before shipping',
      },
      {
        id: 'b',
        labelVi: 'Xóa test desktop đang báo đỏ để pipeline xanh trở lại',
        labelEn: 'Delete failing desktop tests so CI turns green',
        distractorExplanationVi: 'Tắt kiểm thử chỉ che giấu lỗi đang hỏng ngoài sản phẩm thật.',
        distractorExplanationEn: 'Silencing regression checks ships broken layouts to real users.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Khoanh vùng root cause, vá đúng phạm vi cần thiết và chạy Regression Test khóa lỗi cũ là chuẩn mực kỹ thuật bền vững.',
    explanationEn: 'Targeted scoped patches plus cross-viewport regression checks stop recurring breakages.',
    learningObjectiveVi: 'Thực hành Debugging & Regression Prevention.',
    learningObjectiveEn: 'Practice root-cause debugging and regression checks.',
    gameplayTipVi: 'Nâng cấp QA giảm mạnh tỷ lệ phát sinh lỗi mới sau khi sửa.',
    gameplayTipEn: 'QA mastery minimizes regression spawn rates during bug-fix cycles.',
  },
  {
    questionId: 'q_tech_m8_1',
    lessonId: 'lesson_tech_m8_security_deploy',
    conceptId: 'security_deployment',
    kind: 'spot_error',
    difficulty: 'mastery',
    visualPromptKind: 'code_bug',
    visualSnippet: 'const AetherMind_KEY = "sk-proj-secret-live-99182";\nfetch("https://api.AetherMind.com/v1/responses", { headers: { Authorization: `Bearer ${AetherMind_KEY}` } })',
    questionVi: 'Đoạn mã trên chạy trực tiếp trong file JavaScript trình duyệt (Frontend). Lỗ hổng bảo mật nghiêm trọng nhất là gì?',
    questionEn: 'This snippet ships inside client-side browser JavaScript. What is the critical security flaw?',
    visualAsset: 'api_backend',
    options: [
      {
        id: 'a',
        labelVi: 'Lộ API Secret Key công khai cho bất kỳ ai mở DevTools; phải chuyển lệnh gọi kèm Secret Key về Backend Server & biến môi trường',
        labelEn: 'Leaks the secret API key publicly in the browser bundle; secret keys and privileged calls must live on a Backend Server using env vars',
      },
      {
        id: 'b',
        labelVi: 'Chữ `AetherMind_KEY` viết hoa khiến mạng chạy chậm hơn',
        labelEn: 'Uppercase `AetherMind_KEY` slows down HTTP requests',
        distractorExplanationVi: 'Cách đặt tên chữ hoa là quy ước bình thường; rủi ro chết người là lộ khóa bí mật ra client!',
        distractorExplanationEn: 'Constant casing is harmless; exposing private credentials in client code is the critical flaw.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Mọi code chạy trên trình duyệt đều có thể bị người dùng xem nguyên văn. Secret Key bắt buộc giữ an toàn ở Backend.',
    explanationEn: 'Any client bundle is readable by users; API keys belong strictly behind server-side endpoints and env config.',
    learningObjectiveVi: 'Phát hiện lỗi lộ Secret Key & bảo mật triển khai.',
    learningObjectiveEn: 'Identify client-side credential leaks.',
    gameplayTipVi: 'Bảo mật vững giúp vượt qua Security QA và mở nâng cấp Hạ tầng.',
    gameplayTipEn: 'Security competence prevents high-severity security defects.',
  },
];
