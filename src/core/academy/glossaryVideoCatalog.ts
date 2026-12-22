import type { LessonVideoAsset } from './types';
import type { ConceptKey } from '../../components/visuals/ConceptIllustrations';

export interface GlossaryVideoEntry {
  conceptKey: ConceptKey;
  slug: string;
  videoAsset: LessonVideoAsset;
  posterPath: string;
  transcriptEn: string;
  transcriptVi: string;
  keyTakeawaysEn: string[];
  keyTakeawaysVi: string[];
  categoryEn: string;
  categoryVi: string;
}

function makeGlossaryAsset(
  conceptKey: ConceptKey,
  slug: string,
  durationSec: number,
  titleEn: string,
  titleVi: string
): LessonVideoAsset {
  return {
    videoId: `vid_${slug}`,
    lessonId: `glossary_${conceptKey}`,
    mp4Path: `./academy/videos/${slug}.mp4`,
    metaPath: `./academy/videos/${slug}.meta.json`,
    aspectRatio: '16:9',
    contentVersion: 2,
    narrationLang: 'en',
    durationSec,
    titleEn,
    titleVi,
    subtitles: {
      en: `./academy/videos/${slug}.en.vtt`,
      vi: `./academy/videos/${slug}.vi.vtt`,
    },
    posterPlate: `./academy/glossary/${conceptKey}.png`,
    isDedicatedClip: true,
  };
}

export const GLOSSARY_VIDEO_CATALOG: Record<ConceptKey, GlossaryVideoEntry> = {
  llm_core: {
    conceptKey: 'llm_core',
    slug: 'ai_what_is_model',
    videoAsset: makeGlossaryAsset(
      'llm_core',
      'ai_what_is_model',
      22.46,
      'LLM Processing Core: Speed, Coding & Reasoning Engines',
      'LLM / Lõi Mô hình AI: Tốc độ, Lập trình & Suy luận'
    ),
    posterPath: './academy/glossary/llm_core.png',
    categoryEn: 'AI Foundations',
    categoryVi: 'Nền tảng AI',
    transcriptEn:
      'A provider hosts your account, while each model inside is a distinct engine tuned for speed, coding, or deep reasoning. Using a tiny model on complex logic triggers errors and rework, while the right model passes cleanly. Pair fast models with summaries, coder models with features, and reasoning models with hard plans.',
    transcriptVi:
      'Provider quản lý tài khoản của bạn, còn mỗi Model bên trong là một động cơ riêng tối ưu cho tốc độ, lập trình hoặc suy luận sâu. Dùng model quá nhẹ cho logic khó gây lỗi và sửa lặp, còn chọn đúng model sẽ đạt chuẩn ngay từ đầu.',
    keyTakeawaysEn: [
      'Fast models excel at summaries, routing, and low-risk drafts.',
      'Coding & reasoning models cut expensive defect rework on complex stages.',
    ],
    keyTakeawaysVi: [
      'Model nhanh phù hợp tóm tắt, phân loại và bản nháp nhẹ.',
      'Model lập trình và suy luận giúp giảm mạnh chi phí sửa lỗi ở giai đoạn khó.',
    ],
  },
  tokens: {
    conceptKey: 'tokens',
    slug: 'ai_tokens_context',
    videoAsset: makeGlossaryAsset(
      'tokens',
      'ai_tokens_context',
      25.67,
      'Tokens: How Text Splits Into Model Input & Output Units',
      'Tokens: Cách Văn bản Tách thành Đơn vị Input & Output'
    ),
    posterPath: './academy/glossary/tokens.png',
    categoryEn: 'AI Foundations',
    categoryVi: 'Nền tảng AI',
    transcriptEn:
      'Language models do not read whole words or letters—they slice prompts and code into sub-word tokens. Input tokens enter the model context, and output tokens stream back one step at a time. Every token consumed counts against both your context window and your billing quota.',
    transcriptVi:
      'Mô hình ngôn ngữ không đọc theo chữ cái mà tách câu lệnh và mã nguồn thành từng mảnh sub-word gọi là Token. Cả Input Token đầu vào lẫn Output Token đầu ra đều tính vào Context Window và hạn mức chi phí.',
    keyTakeawaysEn: [
      'Both input prompts and generated outputs consume token budgets.',
      'Concise, focused prompts lower cost and speed up every agent step.',
    ],
    keyTakeawaysVi: [
      'Cả prompt đầu vào lẫn kết quả sinh ra đều tiêu thụ ngân sách token.',
      'Ngữ cảnh gọn và đúng trọng tâm giúp giảm chi phí và tăng tốc độ phản hồi.',
    ],
  },
  context_window: {
    conceptKey: 'context_window',
    slug: 'ai_context_window',
    videoAsset: makeGlossaryAsset(
      'context_window',
      'ai_context_window',
      24.08,
      'Context Window: Working Memory Capacity & Eviction',
      'Context Window: Sức chứa Bộ nhớ Làm việc & Tràn Ngữ cảnh'
    ),
    posterPath: './academy/glossary/context_window.png',
    categoryEn: 'AI Foundations',
    categoryVi: 'Nền tảng AI',
    transcriptEn:
      'A context window is the model’s bounded working desk holding your system rules, conversation, and code files. Packing stale logs or unrelated files fills the desk until early instructions are evicted, causing drift and broken output.',
    transcriptVi:
      'Context Window là bàn làm việc có giới hạn chứa luật hệ thống, hội thoại và tệp mã nguồn. Khi nhồi quá nhiều dữ liệu cũ không liên quan, chỉ dẫn ban đầu bị đẩy tràn khiến AI quên quy tắc và sinh lỗi.',
    keyTakeawaysEn: [
      'Context capacity is finite; signal-to-noise matters as much as raw token size.',
      'Summarize completed phases cleanly to prevent instruction eviction.',
    ],
    keyTakeawaysVi: [
      'Sức chứa ngữ cảnh có giới hạn; mật độ thông tin sạch quan trọng không kém dung lượng.',
      'Tóm tắt gọn các giai đoạn đã xong để tránh đẩy tràn chỉ dẫn gốc.',
    ],
  },
  prompt_blueprint: {
    conceptKey: 'prompt_blueprint',
    slug: 'ai_prompt_engineering',
    videoAsset: makeGlossaryAsset(
      'prompt_blueprint',
      'ai_prompt_engineering',
      21.21,
      'Prompt Engineering: Structured Specs Over Vague Requests',
      'Prompt Engineering: Đặc tả Chuẩn thay cho Yêu cầu Mơ hồ'
    ),
    posterPath: './academy/glossary/prompt_blueprint.png',
    categoryEn: 'AI Craft',
    categoryVi: 'Kỹ thuật AI',
    transcriptEn:
      'Vague one-line prompts force the model to guess constraints, producing noisy output and expensive rework. A structured prompt blueprint defines role, context, hard constraints, and acceptance criteria so agents deliver reliable software on the first pass.',
    transcriptVi:
      'Prompt mơ hồ buộc AI phải tự đoán yêu cầu, tạo ra đầu ra nhiễu và tốn nhiều vòng sửa lại. Bản thiết kế prompt chuẩn nêu rõ vai trò, ngữ cảnh, ràng buộc và tiêu chí nghiệm thu để sản phẩm đạt chất lượng ngay lần chạy đầu.',
    keyTakeawaysEn: [
      'Always pair goals with concrete constraints and acceptance tests.',
      'Good blueprints directly lift first-pass quality and lower token waste.',
    ],
    keyTakeawaysVi: [
      'Luôn gắn mục tiêu với ràng buộc cụ thể và tiêu chí nghiệm thu.',
      'Prompt chuẩn nâng thẳng chất lượng đầu ra và giảm đáng kể token lãng phí.',
    ],
  },
  provider_vs_model: {
    conceptKey: 'provider_vs_model',
    slug: 'glossary_provider_vs_model',
    videoAsset: makeGlossaryAsset(
      'provider_vs_model',
      'glossary_provider_vs_model',
      39.21,
      'Provider vs. Model: Cloud Account Layer vs. Specialized Engines',
      'Provider vs. Model: Tài khoản Đám mây vs. Từng Lõi Xử lý'
    ),
    posterPath: './academy/glossary/provider_vs_model.png',
    categoryEn: 'AI Infrastructure',
    categoryVi: 'Hạ tầng AI',
    transcriptEn:
      'A Provider is the cloud platform managing your account, billing plan, and rate limits. Inside each provider live distinct Models tuned for speed, coding, or deep reasoning. Match fast models to lightweight drafts and reserve frontier engines for complex architecture.',
    transcriptVi:
      'Provider là nền tảng đám mây quản lý tài khoản, gói cước và hạn mức sử dụng của bạn. Bên trong mỗi Provider có nhiều Model chuyên biệt cho tốc độ, lập trình hoặc suy luận sâu. Phân biệt rõ hai lớp giúp studio làm chủ cả chi phí lẫn chất lượng.',
    keyTakeawaysEn: [
      'Providers own billing plans, keys, quotas, and concurrency caps.',
      'Models are swappable engines inside that provider tuned for specific tasks.',
    ],
    keyTakeawaysVi: [
      'Provider quản lý gói cước, khóa API, hạn mức quota và khe chạy đồng thời.',
      'Model là các lõi xử lý riêng biệt bên trong Provider cho từng loại tác vụ.',
    ],
  },
  accounts_quota: {
    conceptKey: 'accounts_quota',
    slug: 'glossary_accounts_quota',
    videoAsset: makeGlossaryAsset(
      'accounts_quota',
      'glossary_accounts_quota',
      43.04,
      'Accounts, Quotas & API Credits: Pools, Balances & Monthly Caps',
      'Tài khoản, Hồ Quota 5h/Tuần & Tín dụng API Trả theo Lượng'
    ),
    posterPath: './academy/glossary/accounts_quota.png',
    categoryEn: 'Capacity & Billing',
    categoryVi: 'Năng lực & Thanh toán',
    transcriptEn:
      'Every AI account tracks two independent token reservoirs: a 5-hour pool and a weekly pool. Pay-As-You-Go APIs also enforce two billing gates: prepaid credit balance and monthly spending cap. Always inspect quota, prepaid funds, active reservations, and spending cap separately so agents recover accurately.',
    transcriptVi:
      'Mỗi tài khoản AI theo dõi hai hồ token độc lập: cửa sổ 5 giờ và hạn mức tuần. API trả theo lượng còn kiểm tra thêm số dư credit nạp trước và trần chi tiêu tháng. Kiểm tra tách biệt từng lớp giúp gỡ đúng điểm nghẽn và khôi phục dự án chính xác.',
    keyTakeawaysEn: [
      '5h/weekly token pools, prepaid API credit, and monthly spend cap are distinct gates.',
      'Adding prepaid credit will not bypass an exceeded monthly spending cap until raised.',
    ],
    keyTakeawaysVi: [
      'Hồ quota 5h/tuần, số dư credit nạp trước và trần chi tiêu tháng là ba lớp kiểm soát riêng.',
      'Nạp thêm credit sẽ không mở khóa nếu trần chi tiêu tháng đã bị vượt cho đến khi nâng hạn mức.',
    ],
  },
  api_link: {
    conceptKey: 'api_link',
    slug: 'tech_api_flow',
    videoAsset: makeGlossaryAsset(
      'api_link',
      'tech_api_flow',
      25.5,
      'API Connection Link: Request Lifecycle, Auth & Structured Responses',
      'Kết nối API: Chu trình Request, Xác thực & Luồng Phản hồi'
    ),
    posterPath: './academy/glossary/api_link.png',
    categoryEn: 'Systems Engineering',
    categoryVi: 'Kỹ thuật Hệ thống',
    transcriptEn:
      'An API link bridges your studio pipeline to external provider endpoints over structured requests. Each call transmits authentication headers and a JSON payload, then streams validated results back while tracking latency, status codes, and token usage.',
    transcriptVi:
      'Cổng API kết nối trực tiếp quy trình studio tới điểm cuối của nhà cung cấp AI qua giao thức chuẩn hóa. Mỗi yêu cầu mang theo thông tin xác thực, payload JSON và nhận lại luồng phản hồi có kiểm soát.',
    keyTakeawaysEn: [
      'APIs standardize authentication, structured payloads, and error handling.',
      'Pay-as-you-go API links absorb demand spikes beyond fixed monthly plans.',
    ],
    keyTakeawaysVi: [
      'API chuẩn hóa xác thực, định dạng dữ liệu vào/ra và mã lỗi phản hồi.',
      'Kết nối API trả theo lượng giúp mở rộng linh hoạt vượt trần gói tháng cố định.',
    ],
  },
  agents_tools: {
    conceptKey: 'agents_tools',
    slug: 'ai_agents_tools',
    videoAsset: makeGlossaryAsset(
      'agents_tools',
      'ai_agents_tools',
      27.04,
      'Agents & Tools: Autonomous Reason -> Act -> Verify Loops',
      'Agents & Bộ Công cụ: Vòng lặp Suy luận -> Hành động -> Kiểm chứng'
    ),
    posterPath: './academy/glossary/agents_tools.png',
    categoryEn: 'Autonomous Agents',
    categoryVi: 'Agent Tự hành',
    transcriptEn:
      'Unlike plain chat models that only emit text, AI Agents invoke real tools—searching docs, editing files, running terminals, and executing QA tests. The Reason, Act, and Observe loop lets agents inspect real results and self-correct until acceptance criteria pass.',
    transcriptVi:
      'Khác với chatbot chỉ sinh văn bản, AI Agent có thể gọi công cụ thật như tra cứu tài liệu, chỉnh sửa tệp, chạy terminal và kiểm thử QA. Vòng lặp Suy luận -> Gọi công cụ -> Quan sát giúp Agent tự sửa lỗi đến khi đạt chuẩn.',
    keyTakeawaysEn: [
      'Tools ground agents in real code, docs, and test execution rather than guesses.',
      'Observing real tool output turns generation into verifiable engineering.',
    ],
    keyTakeawaysVi: [
      'Công cụ giúp Agent làm việc trên mã nguồn, tài liệu và kết quả test thật.',
      'Quan sát đầu ra công cụ biến việc sinh chữ thành quy trình kỹ thuật kiểm chứng được.',
    ],
  },
  memory_archive: {
    conceptKey: 'memory_archive',
    slug: 'ai_rag_systems',
    videoAsset: makeGlossaryAsset(
      'memory_archive',
      'ai_rag_systems',
      24.26,
      'Memory & Knowledge Base (RAG): Grounding Agents in Studio Truth',
      'Memory & Knowledge Base (RAG): Truy xuất Tri thức Chống Ảo giác'
    ),
    posterPath: './academy/glossary/memory_archive.png',
    categoryEn: 'Knowledge & RAG',
    categoryVi: 'Tri thức & RAG',
    transcriptEn:
      'Retrieval-Augmented Generation indexes your studio specs, architecture decisions, and past postmortems into searchable chunks. Before answering or coding, the agent retrieves only the relevant truth—eliminating hallucinations and slashing token cost on future upgrades.',
    transcriptVi:
      'Hệ thống RAG lập chỉ mục đặc tả, quyết định kiến trúc và bài học cũ của studio thành các mảnh tra cứu nhanh. Trước khi trả lời hoặc viết code, Agent chỉ nạp đúng phần sự thật liên quan để chống ảo giác và tiết kiệm token.',
    keyTakeawaysEn: [
      'Indexed studio memory prevents context amnesia across versions and teams.',
      'Targeted retrieval keeps v2+ feature updates lean and accurate.',
    ],
    keyTakeawaysVi: [
      'Kho tri thức có chỉ mục ngăn hiện tượng mất ngữ cảnh giữa các phiên bản.',
      'Truy xuất đúng đoạn giúp các bản nâng cấp v2+ gọn nhẹ và chính xác.',
    ],
  },
  orchestration: {
    conceptKey: 'orchestration',
    slug: 'glossary_orchestration',
    videoAsset: makeGlossaryAsset(
      'orchestration',
      'glossary_orchestration',
      39.96,
      'Agent Orchestration: Parallel Specialist Pods & Convergence',
      'Điều phối Quy trình Đa Agent (Orchestration)'
    ),
    posterPath: './academy/glossary/orchestration.png',
    categoryEn: 'Multi-Agent Systems',
    categoryVi: 'Hệ thống Đa Agent',
    transcriptEn:
      'Orchestration starts with a central planner breaking a product brief into concrete stages with clear specs. Independent workstreams fan out across parallel research, design, and engineering pods, then converge into a shared QA bay for concise Founder reporting.',
    transcriptVi:
      'Orchestration bắt đầu bằng bộ lập kế hoạch chia nhỏ yêu cầu thành các bước rõ ràng. Các nhánh độc lập chạy song song ở từng phòng nghiên cứu, thiết kế và lập trình, rồi hội tụ về trạm kiểm thử chung và báo cáo cô đọng cho Founder.',
    keyTakeawaysEn: [
      'Parallel sub-agent lanes compress build timelines without losing depth.',
      'Structured handoffs prevent conflicting edits across departments.',
    ],
    keyTakeawaysVi: [
      'Các nhánh sub-agent chạy song song giúp rút ngắn thời gian hoàn thiện sản phẩm.',
      'Bàn giao có cấu trúc tránh xung đột chỉnh sửa giữa các phòng ban.',
    ],
  },
  router_node: {
    conceptKey: 'router_node',
    slug: 'glossary_router_node',
    videoAsset: makeGlossaryAsset(
      'router_node',
      'glossary_router_node',
      40.29,
      'AI Routing Hub: Policy Gateway, Health Checks & Controlled Failover',
      'Trạm Định tuyến AI (AI Router): Điều phối & Chuyển hướng An toàn'
    ),
    posterPath: './academy/glossary/router_node.png',
    categoryEn: 'Traffic Intelligence',
    categoryVi: 'Điều phối Lưu lượng',
    transcriptEn:
      'An AI Routing Hub sits between your studio workflows and every connected provider account, inspecting quota health, concurrency slots, and credit limits live. When policy allows failover, it routes around saturated nodes—while strictly honoring manual account locks.',
    transcriptVi:
      'AI Router nằm giữa quy trình studio và toàn bộ tài khoản nhà cung cấp AI, kiểm tra trực tiếp quota, khe đồng thời và hạn mức tín dụng. Khi chính sách cho phép, trạm tự chuyển nhánh khỏi node quá tải nhưng luôn tôn trọng khóa tài khoản thủ công.',
    keyTakeawaysEn: [
      'Routes requests around rate-limited or depleted accounts when policy permits.',
      'Respects pinned account/model locks so projects never silently switch behind your back.',
    ],
    keyTakeawaysVi: [
      'Điều hướng lưu lượng khỏi tài khoản chạm trần khi chính sách failover được bật.',
      'Tôn trọng khóa tài khoản/model thủ công, không tự ý đổi nhà cung cấp ngầm.',
    ],
  },
  load_balancing: {
    conceptKey: 'load_balancing',
    slug: 'tech_load_balancing',
    videoAsset: makeGlossaryAsset(
      'load_balancing',
      'tech_load_balancing',
      26.0,
      'Load Balancing & Health Checks: High-Availability Production Servers',
      'Cân bằng Tải & Health Checks: Giữ Ổn định Hạ tầng Sản phẩm'
    ),
    posterPath: './academy/glossary/load_balancing.png',
    categoryEn: 'Production Ops',
    categoryVi: 'Vận hành Hạ tầng',
    transcriptEn:
      'Production Load Balancers distribute incoming user traffic across multiple backend nodes while continuously running health checks. If one server slows down or fails, traffic shifts automatically to healthy nodes so uptime, latency, and retention stay protected.',
    transcriptVi:
      'Load Balancer phân bổ lưu lượng người dùng đều qua nhiều máy chủ đồng thời liên tục kiểm tra nhịp tim (Health Check). Nếu một máy chủ gặp sự cố, toàn bộ truy cập lập tức chuyển sang các node khỏe để bảo vệ uptime và trải nghiệm khách hàng.',
    keyTakeawaysEn: [
      'Health probes isolate failing product servers before users experience outages.',
      'Essential for protecting Reliability ratings during viral traffic surges.',
    ],
    keyTakeawaysVi: [
      'Health Check cô lập máy chủ lỗi trước khi người dùng gặp gián đoạn.',
      'Yếu tố sống còn để giữ điểm Reliability khi lượng truy cập tăng đột biến.',
    ],
  },
  hitl_gate: {
    conceptKey: 'hitl_gate',
    slug: 'glossary_hitl_gate',
    videoAsset: makeGlossaryAsset(
      'hitl_gate',
      'glossary_hitl_gate',
      40.38,
      'Human Approval Gates (HITL): Founder Governance & Launch Clearance',
      'Chốt Kiểm duyệt Con người (HITL): Phê duyệt Chiến lược & Ngân sách'
    ),
    posterPath: './academy/glossary/hitl_gate.png',
    categoryEn: 'Governance & Safety',
    categoryVi: 'Quản trị & An toàn',
    transcriptEn:
      'Human-in-the-Loop gates insert deliberate Founder checkpoints inside autonomous pipelines for PRD sign-off, UI wireframes, and budgeted marketing. Catching flawed assumptions early saves millions of build tokens and guarantees financial spend requires explicit consent.',
    transcriptVi:
      'Chốt Human-in-the-Loop đặt điểm dừng kiểm duyệt của Founder ngay trong dây chuyền tự động tại các mốc PRD, giao diện và ngân sách marketing. Phát hiện sai lệch từ sớm giúp tiết kiệm hàng triệu token và đảm bảo mọi khoản chi đều có sự đồng ý rõ ràng.',
    keyTakeawaysEn: [
      'Focus human review on high-leverage checkpoints: specs, design, and budget.',
      'Pairs autonomous AI execution speed with explicit Founder accountability.',
    ],
    keyTakeawaysVi: [
      'Tập trung kiểm duyệt của con người vào các điểm đòn bẩy cao: đặc tả, thiết kế và ngân sách.',
      'Kết hợp tốc độ thực thi tự động của AI với quyền quyết định rõ ràng của Founder.',
    ],
  },
  qa_station: {
    conceptKey: 'qa_station',
    slug: 'glossary_qa_station',
    videoAsset: makeGlossaryAsset(
      'qa_station',
      'glossary_qa_station',
      43.83,
      'QA & Evaluation Bench: Automated Checks, Root-Cause Patches & Trust',
      'Trạm Kiểm thử & Đánh giá (QA/Eval): Bắt Bug Trước Khi Phát hành'
    ),
    posterPath: './academy/glossary/qa_station.png',
    categoryEn: 'Quality Engineering',
    categoryVi: 'Kỹ thuật Chất lượng',
    transcriptEn:
      'The QA and Evaluation Bench probes every feature for logic bugs, broken layouts, and edge-case crashes before shipping. Reproducing failures deterministically, patching root causes, and locking fixes with regression tests protects ratings and recurring profit.',
    transcriptVi:
      'Trạm QA và Đánh giá kiểm tra từng tính năng để phát hiện lỗi logic, vỡ bố cục và lỗi biên trước khi phát hành. Tái hiện ổn định, vá đúng gốc rễ và khóa bằng regression test giúp bảo vệ điểm sao và doanh thu bền vững.',
    keyTakeawaysEn: [
      'Plausible-looking AI code still needs deterministic automated verification.',
      'Catching defects before release protects public ratings and paying retention.',
    ],
    keyTakeawaysVi: [
      'Mã nguồn AI sinh ra trông hợp lý vẫn bắt buộc phải kiểm thử tự động.',
      'Chặn lỗi trước khi phát hành giúp bảo vệ điểm đánh giá và tỷ lệ giữ chân khách hàng.',
    ],
  },
  agi_frontier: {
    conceptKey: 'agi_frontier',
    slug: 'glossary_agi_frontier',
    videoAsset: makeGlossaryAsset(
      'agi_frontier',
      'glossary_agi_frontier',
      42.13,
      'AGI Frontier Research: Narrow Agent Swarms vs. General Intelligence',
      'Nghiên cứu Biên giới AGI: Agent Hẹp vs. Trí tuệ Tổng quát'
    ),
    posterPath: './academy/glossary/agi_frontier.png',
    categoryEn: 'Frontier R&D',
    categoryVi: 'Nghiên cứu Biên giới',
    transcriptEn:
      'Orchestrating dozens of specialized coding and design agents is powerful—but it is not AGI. Artificial General Intelligence pursues fluid cross-domain reasoning, continual learning, and safe alignment, representing a disciplined long-horizon R&D frontier.',
    transcriptVi:
      'Điều phối hàng chục agent chuyên biệt rất mạnh mẽ nhưng vẫn là hệ thống hẹp, không phải AGI. Trí tuệ Nhân tạo Tổng quát hướng tới suy luận linh hoạt xuyên lĩnh vực, tự học liên tục và an toàn căn chỉnh như một cột mốc nghiên cứu dài hạn.',
    keyTakeawaysEn: [
      'Stacking narrow workflow agents is automation, not general intelligence.',
      'Real studios fund long-horizon frontier R&D through reliable narrow products first.',
    ],
    keyTakeawaysVi: [
      'Ghép nhiều agent công việc hẹp là tự động hóa quy trình, không phải trí tuệ tổng quát.',
      'Studio thực tế dùng lợi nhuận từ sản phẩm AI ứng dụng để đầu tư cho R&D dài hạn.',
    ],
  },
};
