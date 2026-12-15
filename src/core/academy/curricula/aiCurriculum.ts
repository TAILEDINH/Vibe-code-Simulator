import { VERIFIED_MEDIA_CATALOG } from '../mediaCatalog';
import { AcademyLesson, AcademyQuestion } from '../types';

export const AI_LESSONS: AcademyLesson[] = [
  {
    id: 'lesson_ai_l1_foundations',
    academyId: 'ai',
    moduleNumber: 1,
    pathId: 'path_1_foundations',
    level: 1,
    conceptId: 'ai_foundations',
    linkedSkill: 'aiPrompting',
    titleVi: 'Cấp 1 — Nền tảng AI: AI, Machine Learning, LLM, Model & Provider',
    titleEn: 'Level 1 — AI Foundations: AI, ML, Deep Learning, LLMs & Providers',
    learningObjectivesVi: [
      'Phân biệt AI, Machine Learning, Deep Learning, Generative AI và Large Language Model (LLM)',
      'Tách bạch rõ 3 khái niệm: Nhà cung cấp (Provider), Mô hình (Model) và Ứng dụng AI (App)',
    ],
    learningObjectivesEn: [
      'Trace the hierarchy AI -> Machine Learning -> Deep Learning -> Generative AI -> LLMs',
      'Separate Provider (platform & billing), Model (weights/intelligence), and AI Application',
    ],
    familiarProblemVi:
      'Nhiều người mới nhầm lẫn "AetherMind Chat là toàn bộ trí tuệ nhân tạo", hoặc tưởng cứ mở 1 tài khoản ở một hãng là chạy được mọi Model của các hãng khác miễn phí.',
    familiarProblemEn:
      'Beginners often confuse a chat app (an Application) with the underlying Model or assume one Provider account unlocks every developer’s Models.',
    analogyVi:
      'Ví dụ đời thường: Model giống động cơ phản lực; Provider là hãng phân phối & trạm tiếp nhiên liệu (AetherMind, Solstice, Veridian); còn AI Application là chiếc xe hoàn chỉnh bạn lái hàng ngày.',
    analogyEn:
      'Analogy: The Model is the engine, the Provider is the platform/billing operator supplying fuel/access, and the AI App is the full vehicle users interact with.',
    formalMechanismVi:
      'AI là lĩnh vực tổng quát; Machine Learning học quy luật từ dữ liệu; Deep Learning dùng mạng nơ-ron nhiều lớp; Generative AI & LLM dự đoán phân phối xác suất Token tiếp theo dựa trên ngữ cảnh. Provider cấp hạ tầng, gói cước, quota và API endpoint để gọi các Model cụ thể.',
    formalMechanismEn:
      'Machine Learning learns patterns from data; Deep Learning scales multi-layer neural networks; LLMs predict next-token probability distributions given context. Providers serve Models via distinct billing plans, rate limits, and APIs.',
    visualType: 'provider_vs_model',
    visualDemoType: 'provider_quota_billing',
    visualCaptionVi:
      'Phân tầng: Ứng dụng AI (Sản phẩm của bạn) -> Provider & Tài khoản -> Model được phép chạy.',
    visualCaptionEn:
      'Hierarchy linking AI App -> Provider Account & Plan -> Permitted Models.',
    transcriptVi:
      'Chọn Provider (AetherMind, Veridian, Solstice...) quyết định ví & hạn mức của bạn; chọn Model trong gói quyết định năng lực suy luận và giá token.',
    transcriptEn:
      'Providers own accounts and billing pools; Models live inside those accounts with distinct capabilities and token prices.',
    definitionVi:
      'LLM là một loại mô hình học sâu sinh ngôn ngữ theo xác suất; Provider là đơn vị cung cấp quyền truy cập, hạn mức và thanh toán cho một tập Model xác định.',
    definitionEn:
      'LLMs are neural sequence models served by Providers that enforce account quotas, pricing, and entitlements.',
    exampleVi:
      'Trong Vibe Studio, Solstice Prism Account không thể chạy Veridian Quill Model; bạn phải mua tài khoản tương ứng hoặc dùng Gateway hợp lệ.',
    exampleEn:
      'An Veridian Quill model cannot execute inside a Solstice account — entitlements follow the Provider plan.',
    misconceptionVi:
      'Ngộ nhận: "Mọi công cụ phần mềm tự động hóa đều là AI thông minh." Phần mềm truyền thống chạy theo luật if/else cố định, không phải mô hình học từ dữ liệu.',
    misconceptionEn:
      'Misconception: "Every automation script is AI." Deterministic if/else software is distinct from trained machine learning models.',
    gameplayBenefitVi:
      'Mở khóa Cấp 2 & Cấp 3 của Học viện AI và hiểu cấu trúc chọn Provider -> Account -> Model.',
    gameplayBenefitEn:
      'Unlocks deeper AI Academy tiers and clarifies Provider -> Account -> Model selection.',
    sourceReference: 'AetherMind Platform & Billing Architecture',
    externalReferences: [VERIFIED_MEDIA_CATALOG.openai_billing_separation],
    lastReviewedDate: '2026-12-07',
  },
  {
    id: 'lesson_ai_l2_models',
    academyId: 'ai',
    moduleNumber: 2,
    pathId: 'path_2_prompting',
    level: 2,
    conceptId: 'understanding_models',
    linkedSkill: 'aiPrompting',
    titleVi: 'Cấp 2 — Hiểu Mô hình: Năng lực, Tốc độ, Chi phí & Cách chọn Model',
    titleEn: 'Level 2 — Understanding Models: Capabilities, Speed & Model Selection',
    learningObjectivesVi: [
      'So sánh Model nhanh giá rẻ (Mini/Flash) với Model suy luận sâu (Reasoning / Flagship)',
      'Chọn đúng Model cho đúng việc: Phân loại/Tóm tắt vs Kiến trúc/Coding phức tạp',
    ],
    learningObjectivesEn: [
      'Contrast fast/lightweight models against deep reasoning and coding flagships',
      'Assign the right model tier per task instead of burning flagship quota on trivial sorting',
    ],
    familiarProblemVi:
      'Bạn dùng model suy luận đắt nhất và chậm nhất chỉ để phân loại 50 phản hồi khách hàng thành "Tốt/Xấu" — vừa hết sạch 5h Quota sớm vừa tốn tiền gấp 20 lần cần thiết.',
    familiarProblemEn:
      'Running the heaviest reasoning model just to classify 50 user reviews burns 20x more money and exhausts your 5-hour quota unnecessarily.',
    analogyVi:
      'Ví dụ đời thường: Không ai lái xe đầu kéo container chỉ để giao một cốc cà phê trong ngõ — việc nhỏ dùng xe máy nhanh, việc nặng mới cần xe tải lớn.',
    analogyEn:
      'Analogy: Use a nimble scooter for single coffee deliveries and reserve heavy freight trucks for complex structural cargo.',
    formalMechanismVi:
      'Mỗi Model có thông số khác biệt: Context Window, Output Ceiling, điểm Coding/Reasoning/Research, RPM/TPM và đơn giá $/1M token. Phân tầng tác vụ (Fast model cho Research/Classification đơn giản, Reasoning/Coding flagship cho Architecture & Complex Code) tối ưu đồng thời chất lượng và Quota.',
    formalMechanismEn:
      'Models trade context window, latency, reasoning depth, coding accuracy, and token cost. Matching lightweight models to simple routing/classification and flagships to architecture maximizes throughput per dollar.',
    visualType: 'llm_core',
    visualDemoType: 'provider_quota_billing',
    visualCaptionVi:
      'So sánh chi phí & tốc độ khi chọn Fast Model vs Reasoning Model theo từng loại tác vụ.',
    visualCaptionEn:
      'Task-to-model matching chart balancing capability, speed, and token cost.',
    transcriptVi:
      'Tác vụ phân loại đơn giản dùng Fast model giúp tiết kiệm chi phí hơn nhiều; thiết kế kiến trúc hệ thống khó nên chọn Reasoning/Coding model mạnh.',
    transcriptEn:
      'Lightweight models shine on classification and quick drafts, while flagship reasoning models handle architecture and hard debugging.',
    definitionVi:
      'Chọn đúng Model là cân bằng giữa độ khó tác vụ, kích thước ngữ cảnh cần thiết, tốc độ và chi phí/hạn mức còn lại.',
    definitionEn:
      'Effective model selection balances task complexity, context capacity, latency, and quota efficiency.',
    exampleVi:
      'Trong danh sách Model thu gọn, mỗi chip hiện rõ 1 nhãn năng lực chính (`Reasoning`, `Coding`, `Fast`, `Long Ctx`) để bạn chọn trong 2 giây.',
    exampleEn:
      'Compact model chips display one clear capability tag so you pick the right tier at a glance.',
    misconceptionVi:
      'Ngộ nhận: "Luôn chọn Model đắt nhất cho mọi bước sẽ ra sản phẩm rẻ và nhanh nhất." Thực tế chi phí tăng vọt và chạm giới hạn 5h rất nhanh.',
    misconceptionEn:
      'Misconception: "Always running the priciest flagship is best." Over-provisioning trivial tasks exhausts budgets and rate limits prematurely.',
    gameplayBenefitVi:
      'Mở khóa Cấp 3 Prompt Engineering và cải thiện quyết định chọn Model cho dự án.',
    gameplayBenefitEn:
      'Improves model allocation decisions and unlocks Prompt Engineering tier.',
    sourceReference: 'AetherMind & Veridian Model Capability Guides',
    externalReferences: [VERIFIED_MEDIA_CATALOG.openai_token_counting],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['ai_foundations'],
  },
  {
    id: 'lesson_prompt_eng',
    academyId: 'ai',
    moduleNumber: 3,
    pathId: 'path_2_prompting',
    level: 2,
    conceptId: 'prompt_engineering',
    linkedSkill: 'aiPrompting',
    titleVi: 'Cấp 3 — Prompt Engineering: Cấu trúc Chỉ dẫn, Ràng buộc & Few-Shot',
    titleEn: 'Level 3 — Prompt Engineering: Hierarchy, Constraints & Few-Shot Examples',
    learningObjectivesVi: [
      'Sắp xếp đúng thứ tự System -> Developer/Role -> User Task & Examples',
      'Dùng ràng buộc cụ thể, Few-shot mẫu và định dạng đầu ra có cấu trúc (JSON/Schema)',
    ],
    learningObjectivesEn: [
      'Structure System, Developer/Role, and User prompt layers cleanly',
      'Use explicit constraints, few-shot examples, and structured output schemas',
    ],
    familiarProblemVi:
      'Bạn gõ ngắn gọn: "Làm cho tôi trang bán hàng thật đẹp nhé." Kết quả Agent tạo ra trang màu sắc hỗn loạn, thiếu nút thanh toán trên di động và sai hoàn toàn đối tượng khách hàng.',
    familiarProblemEn:
      'Typing "Build me a cool store page" produces random colors, broken mobile checkout, and unusable placeholder flows.',
    analogyVi:
      'Ví dụ đời thường: Giao việc cho kiến trúc sư mà chỉ nói "Xây nhà đẹp" thay vì đưa diện tích đất, số phòng và ngân sách tối đa sẽ khiến bản vẽ phải sửa lại 5 lần.',
    analogyEn:
      'Analogy: Telling a builder "make a nice house" without lot size, room specs, or budget forces costly revisions.',
    formalMechanismVi:
      'Prompt Engineering tổ chức ngữ cảnh theo Instruction Hierarchy: System Rules (quy tắc an toàn toàn cục) -> Developer/Role Constraints (vai trò, chuẩn kỹ thuật, tiêu chí đầu ra) -> Few-shot Examples & User Task. Ràng buộc rõ giúp thu hẹp không gian đoán mò của LLM.',
    formalMechanismEn:
      'Instruction Hierarchy separates System policy, Developer role constraints, and User task payloads paired with few-shot examples and explicit output schemas to eliminate ambiguity.',
    visualType: 'prompt_blueprint',
    visualDemoType: 'context_window',
    visualCaptionVi:
      'So sánh Prompt Mơ hồ vs Prompt 3 tầng có Role + Constraints + Schema đầu ra.',
    visualCaptionEn:
      'Weak vague prompt vs structured 3-layer prompt with explicit acceptance constraints.',
    transcriptVi:
      'Nêu rõ vai trò, ràng buộc kỹ thuật và định dạng đầu ra giảm mạnh số lần Agent hiểu sai và phải chạy sửa lại.',
    transcriptEn:
      'Specifying role, constraints, and structured output slashes ambiguous revisions.',
    definitionVi:
      'Sắp xếp rõ System Rules, Role, Ngữ cảnh, Tiêu chí nghiệm thu (Constraints) và định dạng đầu ra để dẫn hướng mô hình chính xác.',
    definitionEn:
      'Structuring system rules, clear acceptance criteria, examples, and output schemas.',
    exampleVi:
      'Thay vì "Làm trang bán hàng đẹp", nêu rõ: "Role: Frontend TS Dev, 3 bước Checkout, mobile <=390px, validate email, xuất JSON schema."',
    exampleEn:
      'Instead of "Build a nice store", specify target users, layout sections, mobile breakpoints, and error states.',
    misconceptionVi:
      'Ngộ nhận: "Viết prompt thật dài là Prompt Engineering giỏi." Cấu trúc rành mạch và tiêu chí kiểm thử được quan trọng hơn viết dài dòng.',
    misconceptionEn:
      'Misconception: "Longer prose equals better prompting." Explicit structure beats vague prose.',
    gameplayBenefitVi:
      'Giảm tỷ lệ Agent hiểu nhầm và cắt giảm vòng chỉnh sửa (rework) tốn kém Token.',
    gameplayBenefitEn:
      'Lowers ambiguous requirement rework across planning and build stages.',
    sourceReference: 'Veridian Prompt Engineering Overview',
    externalReferences: [VERIFIED_MEDIA_CATALOG.anthropic_prompt_eng],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['understanding_models'],
  },
  {
    id: 'lesson_tokens_context',
    academyId: 'ai',
    moduleNumber: 4,
    pathId: 'path_1_foundations',
    level: 1,
    conceptId: 'tokens',
    linkedSkill: 'aiPrompting',
    titleVi: 'Cấp 4A — Tokens & Chi phí Tích lũy theo Ngữ cảnh',
    titleEn: 'Level 4A — Tokens, Sub-Word Splitting & Repeated Context Cost',
    learningObjectivesVi: [
      'Hiểu Token là mảnh nhỏ của văn bản (có thể là từ, một phần từ, dấu câu hoặc ký hiệu)',
      'Biết vì sao Cached Input là tập con được giảm giá nằm TRONG Input Tokens (không cộng gấp đôi)',
    ],
    learningObjectivesEn: [
      'Inspect how Tokenizers split words, punctuation, and Vietnamese/Unicode fragments into tokens',
      'Verify Cached Input as a discounted subset inside Input Tokens without double counting',
    ],
    familiarProblemVi:
      'Khi bạn gửi một câu cho AI, AI không đọc nguyên từng từ trọn vẹn như mắt người — và khi bạn nhắn tiếp 1 câu ngắn sửa nút bấm, hóa đơn token vẫn nhảy vọt vì toàn bộ hồ sơ dự án gửi kèm lại từ đầu.',
    familiarProblemEn:
      'When you send a sentence to an AI, it does not read one whole word at a time — and sending a tiny follow-up edit still resends specs and code as input tokens.',
    analogyVi:
      'Ví dụ trực quan: Hãy tưởng tượng AI đọc văn bản qua những mảnh ghép Lego chữ ngắn (token), và mỗi lần hỏi đáp trên API là một bức thư khép kín phải đính kèm lại tài liệu tham khảo.',
    analogyEn:
      'Analogy: AI reads text as sub-word puzzle pieces (tokens), and each stateless API turn re-attaches needed reference documents.',
    formalMechanismVi:
      'Token là những mảnh nhỏ của văn bản mà mô hình AI sử dụng để xử lý ngôn ngữ. Một token có thể là một từ, một phần của từ, dấu câu hoặc ký hiệu — và cách tách token khác nhau tùy từng Tokenizer và từng Model. Tổng Token lượt gọi = Input Tokens (gồm Standard + Cached Input) + Output Tokens (kèm Reasoning Tokens nếu model tính riêng).',
    formalMechanismEn:
      'Tokens are sub-word text chunks used by a model tokenizer (varying per model family). Stateless API calls bill Input Tokens (including any Cached Input prefix subset) plus Output/Reasoning Tokens.',
    visualType: 'tokens',
    visualDemoType: 'token_splitter',
    visualCaptionVi:
      'Trình tách Token tương tác: bấm chọn câu tiếng Việt / tiếng Anh / Code để xem cách câu bị chia thành từng mảnh Token.',
    visualCaptionEn:
      'Interactive Token Splitter: click sample sentences to inspect sub-word, punctuation, and code token chunks live.',
    transcriptVi:
      'Quan sát từng thẻ màu: dấu cách, dấu câu và từ dài thường bị tách thành nhiều mảnh Token riêng biệt; Cached Input nằm bên trong Input Tokens để giảm đơn giá USD.',
    transcriptEn:
      'Colored chips show sub-word chunks, punctuation, and whitespace; Cached Input sits strictly inside Input Tokens at lower cost.',
    definitionVi:
      'Token là những mảnh nhỏ của văn bản mà mô hình AI sử dụng để xử lý ngôn ngữ. Token không phải lúc nào cũng tương ứng với một từ hoàn chỉnh, và mỗi Tokenizer/Model tách khác nhau.',
    definitionEn:
      'Tokens are sub-word chunks read as input and generated as output by an LLM, varying by model tokenizer.',
    exampleVi:
      'Mỗi lần Agent sửa 1 file code, nó phải gửi lại System Prompt + Spec + Mã nguồn liên quan làm Input Tokens — không chỉ mỗi câu lệnh ngắn mới nhất.',
    exampleEn:
      'Every follow-up edit resends relevant specs, system instructions, and source code as input tokens.',
    misconceptionVi:
      'Ngộ nhận: "Nhắn một câu ngắn thì chỉ tốn 10 token." Thực tế ngữ cảnh đính kèm mới chiếm phần lớn Input Tokens.',
    misconceptionEn:
      'Misconception: "A short follow-up prompt only costs ~10 tokens." Attached context dominates input usage.',
    gameplayBenefitVi:
      'Hiểu Tokens giúp giảm Context dư thừa và chi phí USD khi chạy dự án nhiều vòng.',
    gameplayBenefitEn:
      'Mastering token accounting helps trim bloated context across project iterations.',
    sourceReference: 'AetherMind Tokenizer & Token Counting Docs',
    externalReferences: [
      VERIFIED_MEDIA_CATALOG.openai_tokenizer,
      VERIFIED_MEDIA_CATALOG.openai_token_counting,
    ],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['prompt_engineering'],
  },
  {
    id: 'lesson_context_window',
    academyId: 'ai',
    moduleNumber: 4,
    pathId: 'path_1_foundations',
    level: 1,
    conceptId: 'context_window',
    linkedSkill: 'aiPrompting',
    titleVi: 'Cấp 4B — Context Window & Độ tin cậy (Temperature / Grounding)',
    titleEn: 'Level 4B — Context Window Budgets, Temperature & Output Consistency',
    learningObjectivesVi: [
      'Quản lý ngân sách Context Window (System + Docs + History + Output) tránh tràn hoặc loãng',
      'Điều chỉnh Temperature phù hợp: thấp (0–0.3) cho Code/JSON, vừa cho Ý tưởng sáng tạo',
    ],
    learningObjectivesEn: [
      'Keep System + Docs + History + Output safely inside Context Window bounds',
      'Tune Temperature low for deterministic code/JSON and moderate for ideation',
    ],
    familiarProblemVi:
      'Bạn dán nguyên 5.000 dòng log lỗi cũ vào prompt khiến Agent bỏ sót dòng yêu cầu quan trọng nhất ở giữa tài liệu, đồng thời đốt sạch hạn mức 5 giờ.',
    familiarProblemEn:
      'Pasting 5,000 noisy log lines into the prompt buries key specs and triggers sudden 5-hour quota exhaustion.',
    formalMechanismVi:
      'Context Window là tổng số Token tối đa (Input + Output) một mô hình xử lý được trong 1 lượt gọi. Nhồi quá nhiều thông tin nhiễu làm tăng chi phí và suy giảm độ chú ý vào dữ liệu cốt lõi ("Lost in the Middle"). Temperature kiểm soát độ ngẫu nhiên khi chọn Token tiếp theo.',
    formalMechanismEn:
      'Context Window caps total Input + Output tokens per request. Bloated noisy context hurts attention and drains quota. Low Temperature enforces consistency for code/schemas.',
    visualType: 'context_window',
    visualDemoType: 'context_window',
    visualCaptionVi:
      'Thanh đo Context Window động: bật/tắt Log rác để thấy phần trăm sức chứa và chi phí thay đổi ngay lập tức.',
    visualCaptionEn:
      'Interactive Context Window gauge contrasting lean focused specs vs bloated raw logs.',
    transcriptVi:
      'Khi tắt tài liệu thừa, tổng Input Token giảm mạnh và chừa không gian rộng rãi cho Output chính xác.',
    transcriptEn:
      'Pruning unrelated artifacts shrinks input burn while leaving ample room for accurate output.',
    definitionVi:
      'Context Window là sức chứa ngữ cảnh tối đa trong 1 lượt gọi LLM; tập trung ngữ cảnh quan trọng giúp tiết kiệm quota và tăng độ chính xác.',
    definitionEn:
      'The Context Window bounds total tokens processed in a single turn; focused context saves quota and sharpens accuracy.',
    exampleVi:
      'Chọn chế độ Ngữ cảnh Tinh gọn (Focused Context) trong Dự án Studio giúp Coder chỉ đọc đúng file liên quan.',
    exampleEn:
      'Using Focused Context trims bloated repeated context across every build turn.',
    misconceptionVi:
      'Ngộ nhận: "Nhồi càng nhiều tài liệu vào prompt càng thông minh." Dữ liệu nhiễu vừa tốn tiền vừa làm model dễ sai lạc.',
    misconceptionEn:
      'Misconception: "More context is always better." Noisy context inflates cost and dilutes model attention.',
    gameplayBenefitVi:
      'Giảm hệ số phình ngữ cảnh (contextBloatFactor) khi chạy Coder & QA Agents.',
    gameplayBenefitEn:
      'Reduces context bloat factor during multi-stage Studio Projects.',
    sourceReference: 'AetherMind Token Counting & Solstice Prism Context Docs',
    externalReferences: [VERIFIED_MEDIA_CATALOG.openai_token_counting],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['tokens'],
  },
  {
    id: 'lesson_hallucination',
    academyId: 'ai',
    moduleNumber: 4,
    pathId: 'path_1_foundations',
    level: 1,
    conceptId: 'hallucination',
    linkedSkill: 'aiPrompting',
    titleVi: 'Cấp 4C — Hallucination & Kiểm chứng Độ tin cậy Đầu ra',
    titleEn: 'Level 4C — Hallucination Detection & Output Reliability',
    learningObjectivesVi: [
      'Nhận diện tình huống LLM bịa tên API, số liệu hoặc trích dẫn không có thật',
      'Thiết lập cổng kiểm chứng (Grounding + Review + QA) để ngăn sai sót lọt vào sản phẩm',
    ],
    learningObjectivesEn: [
      'Spot fabricated APIs, citations, or claims despite confident prose',
      'Prevent ungrounded claims from entering specifications or production code',
    ],
    familiarProblemVi:
      'Research Agent trả lời rất trôi chảy và trích dẫn 1 hàm thư viện nghe cực kỳ hợp lý — nhưng khi Coder chạy thử thì trình biên dịch báo hàm đó không hề tồn tại.',
    familiarProblemEn:
      'Your Research Agent confidently cites a slick helper method that does not exist anywhere in the library.',
    formalMechanismVi:
      'LLM sinh chữ dựa trên phân phối xác suất thống kê từ tập huấn luyện, không phải cơ sở dữ liệu sự thật tuyệt đối. Khi thiếu dữ liệu gốc trong Prompt, mô hình dễ lấp chỗ trống bằng giả định sai (Hallucination).',
    formalMechanismEn:
      'Because LLMs sample plausible continuations rather than querying verified truth tables, missing source context triggers fluent hallucinations.',
    visualType: 'hallucination',
    visualDemoType: 'rag_pipeline',
    visualCaptionVi:
      'Đối chiếu Câu trả lời "Đoán mò" không nguồn gốc vs Câu trả lời có đối chiếu Grounding.',
    visualCaptionEn:
      'Ungrounded guess vs evidence-grounded answer comparison.',
    transcriptVi:
      'Không bao giờ tin ngay chỉ vì văn phong tự tin; luôn đối chiếu tài liệu thực hoặc kiểm chứng bằng QA.',
    transcriptEn:
      'Never equate fluency with truth — verify claims against grounded sources and tests.',
    definitionVi:
      'Hallucination là hiện tượng mô hình sinh ra thông tin nghe rất tự tin nhưng sai sự thật hoặc không có căn cứ từ dữ liệu nguồn.',
    definitionEn:
      'Hallucination occurs when a model generates fluent claims unsupported by source evidence.',
    exampleVi:
      'Research Agent tự bịa tên thư viện API không tồn tại nếu không được cung cấp tài liệu thực hoặc RAG.',
    exampleEn:
      'A Research Agent fabricates non-existent API flags unless grounded with verified docs.',
    misconceptionVi:
      'Ngộ nhận: "Model lớn đắt tiền nhất thì không bao giờ bịa." Mọi LLM đều cần kiểm chứng ở khâu Review/QA.',
    misconceptionEn:
      'Misconception: "Frontier models never hallucinate." Every model requires verification gates.',
    gameplayBenefitVi:
      'Giảm rủi ro sai lệch đặc tả trong giai đoạn Discovery & Research.',
    gameplayBenefitEn:
      'Reduces specification mistakes during Discovery & Research.',
    sourceReference: 'Veridian & AetherMind Reliability Engineering',
    externalReferences: [VERIFIED_MEDIA_CATALOG.anthropic_prompt_eng],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['context_window'],
  },
  {
    id: 'lesson_rag_agents',
    academyId: 'ai',
    moduleNumber: 6,
    pathId: 'path_3_agents',
    level: 3,
    conceptId: 'rag_memory',
    linkedSkill: 'aiPrompting',
    titleVi: 'Cấp 5 & 6 — AI Agents, Tool Calling, Memory & Truy xuất Tri thức (RAG)',
    titleEn: 'Levels 5 & 6 — AI Agents, Function Calling, Memory & RAG Pipelines',
    learningObjectivesVi: [
      'Hiểu cách Agent kết hợp Mục tiêu (Goals) + Công cụ (Tool/Function Calling) + Guardrails',
      'Theo dõi trọn vẹn 5 bước RAG: Câu hỏi -> Embeddings -> Truy xuất (Retrieval) -> Chèn Context -> Sinh câu trả lời có căn cứ',
    ],
    learningObjectivesEn: [
      'Configure AI Agents with scoped tools, structured memory, and permission guardrails',
      'Trace the 5-stage RAG pipeline (Query -> Embed -> Retrieve Chunks -> Ground -> Generate)',
    ],
    familiarProblemVi:
      'Một Chatbot thông thường không biết giá sản phẩm mới cập nhật sáng nay của công ty bạn và cũng không tự đọc được file log lỗi nếu không được cấp công cụ và kho tri thức.',
    familiarProblemEn:
      'A standalone LLM knows nothing about your studio’s internal specs shipped this morning unless connected to retrieval tools and knowledge bases.',
    analogyVi:
      'Ví dụ đời thường: LLM thuần giống một chuyên gia làm bài thi đóng sách; RAG và Tools cho phép chuyên gia đó mở đúng trang mục lục trong thư viện công ty và tra số liệu trực tiếp trước khi trả lời.',
    analogyEn:
      'Analogy: A bare LLM takes a closed-book exam; RAG and Tool Calling give it an indexed open-book library to verify facts before answering.',
    formalMechanismVi:
      'Agent = LLM + Goal + Tools (Function Calling có kiểm soát quyền & Guardrails) + Memory. RAG (Retrieval-Augmented Generation) chia tài liệu thành các đoạn (Chunking), tạo Vector Embeddings để tìm kiếm ngữ nghĩa, truy xuất đúng đoạn liên quan nhất rồi đưa vào Prompt làm ngữ cảnh Grounding.',
    formalMechanismEn:
      'Agents pair LLMs with Goals, scoped Tool Calling, Memory, and Guardrails. RAG indexes chunked documents via embeddings, retrieves top matching passages, and grounds generation in verified snippets.',
    visualType: 'memory_archive',
    visualDemoType: 'rag_pipeline',
    visualCaptionVi:
      'Hoạt ảnh từng bước 5 giai đoạn RAG: 1. Câu hỏi -> 2. Kho tri thức -> 3. Truy xuất đoạn khớp -> 4. Gắn vào Context -> 5. Trả lời có dẫn chứng.',
    visualCaptionEn:
      '5-step animated RAG pipeline from user query through chunk retrieval to grounded generation.',
    transcriptVi:
      'Bước 1 người dùng đặt câu hỏi -> Bước 2 hệ thống tìm kiếm kho tri thức -> Bước 3 lấy ra 2 đoạn liên quan nhất -> Bước 4 gắn vào prompt -> Bước 5 AI trả lời bám sát dữ liệu vừa tìm.',
    transcriptEn:
      'Query -> Search Knowledge Base -> Retrieve top chunks -> Augment Prompt Context -> Generate grounded output.',
    definitionVi:
      'Agent tự thực thi chuỗi hành động qua Công cụ có phân quyền; RAG truy xuất đúng đoạn tri thức liên quan trước khi sinh câu trả lời để giảm bịa đặt.',
    definitionEn:
      'Agents execute bounded actions with Tools & Guardrails; RAG retrieves grounded document chunks before generation.',
    exampleVi:
      'Agent đọc 2 đoạn Spec liên quan thay vì nhồi toàn bộ kho tài liệu 100 trang vào mỗi lượt gọi API.',
    exampleEn:
      'Retrieving two relevant schema snippets beats pasting a 100-page repository into every turn.',
    misconceptionVi:
      'Ngộ nhận: "Embeddings là bản đồ vạn năng hiểu mọi ngữ nghĩa." Nó chỉ là biểu diễn tương đồng thống kê hỗ trợ bước tìm kiếm; vẫn phải kiểm tra chất lượng đoạn truy xuất.',
    misconceptionEn:
      'Misconception: "Embeddings guarantee semantic truth." They support approximate similarity search and require retrieval evaluation.',
    gameplayBenefitVi:
      'Cải thiện độ chính xác kỹ thuật cho Architect & Coder Agents và mở khóa cấp Orchestration.',
    gameplayBenefitEn:
      'Boosts technical precision for Research, Architect & Coder Agents.',
    sourceReference: 'Solstice Prism RAG & Veridian Tool Use Docs',
    externalReferences: [VERIFIED_MEDIA_CATALOG.google_gemini_rag],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['hallucination'],
  },
  {
    id: 'lesson_orchestration',
    academyId: 'ai',
    moduleNumber: 7,
    pathId: 'path_4_workflows',
    level: 4,
    conceptId: 'agent_orchestration',
    linkedSkill: 'aiPrompting',
    titleVi: 'Cấp 7 — Quy trình Đa Agent (Agentic Workflows): Song song, Phụ thuộc & HITL',
    titleEn: 'Level 7 — Agentic Workflows: Parallelism, Dependencies, Retries & HITL',
    learningObjectivesVi: [
      'Phân biệt tác vụ phụ thuộc chạy Tuần tự vs module độc lập chạy Song song',
      'Đặt Checkpoint & cổng duyệt con người (HITL) trước khâu tốn nhiều Token và cơ chế Retry/Recovery',
    ],
    learningObjectivesEn: [
      'Separate sequential dependencies from safe parallel waves',
      'Use Human-in-the-Loop checkpoints, retries, and failure recovery cleanly',
    ],
    familiarProblemVi:
      'Bạn bật tất cả 7 Agent cùng chạy đồng thời ngay giây đầu tiên — Coder bắt đầu viết code trong khi Planner và Designer còn chưa thống nhất xong tính năng, khiến mọi Agent phải làm lại từ đầu.',
    familiarProblemEn:
      'Launching all 7 Agents simultaneously before specs are approved forces UI and Backend builders to throw away work and restart.',
    formalMechanismVi:
      'Orchestration điều phối đồ thị tác vụ có phụ thuộc (DAG): Discovery -> Planning -> HITL Gate -> Design -> Parallel Build Waves -> QA & Regression Gate -> Handover. Mỗi Sub-Agent tạo lượt gọi API và tiêu hao Quota độc lập.',
    formalMechanismEn:
      'Agentic orchestration manages task DAGs: sequential planning gates protect parallel build waves, while checkpoints, retries, and QA evaluation prevent cascading defects.',
    visualType: 'orchestration',
    visualDemoType: 'agent_workflow',
    visualCaptionVi:
      'Sơ đồ luồng thực thi tương tác: chạy tuần tự Planning -> HITL -> Song song 3x Build -> QA.',
    visualCaptionEn:
      'Interactive DAG execution flow from Sequential Specs & HITL to Parallel Build Waves & QA.',
    transcriptVi:
      'Chỉ mở chạy song song sau khi cổng HITL chốt xong Thiết kế & Kiến trúc để không Agent nào làm việc thừa.',
    transcriptEn:
      'Human-in-the-loop gates verify design and architecture before dispatching parallel builders.',
    definitionVi:
      'Phân tách các tác vụ độc lập chạy song song để tăng tốc, nhưng giữ cổng duyệt HITL tại các mốc quyết định rủi ro và chốt phụ thuộc trước khi chia nhánh.',
    definitionEn:
      'Run independent tasks in parallel for speed while keeping HITL gates before costly downstream work.',
    exampleVi:
      'UI Builder, Core Logic Builder và Integration Builder chạy song song sau khi chốt Kiến trúc; mỗi Agent đều gửi request riêng và tính quota thật.',
    exampleEn:
      'UI, Core Logic, and Integration sub-agents run concurrently after Architecture approval.',
    misconceptionVi:
      'Ngộ nhận: "Thêm nhiều Agent song song là miễn phí hoặc tự động chất lượng cao hơn." Nhiều Agent trùng việc chỉ làm đội chi phí token.',
    misconceptionEn:
      'Misconception: "More parallel agents are free or always better." Redundant agents multiply token spend.',
    gameplayBenefitVi:
      'Giảm công việc trùng lặp khi điều phối đội Agent đa vai trò trong Studio Project.',
    gameplayBenefitEn:
      'Reduces redundant Agent rework and sharpens project scheduling.',
    sourceReference: 'Multi-Agent Workflow Engineering Principles',
    externalReferences: [VERIFIED_MEDIA_CATALOG.anthropic_prompt_eng],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['rag_memory'],
  },
  {
    id: 'lesson_router_ops',
    academyId: 'ai',
    moduleNumber: 5,
    pathId: 'path_5_ops',
    level: 5,
    conceptId: 'router_ops',
    linkedSkill: 'aiPrompting',
    titleVi: 'Cấp 8A — Hệ thống & Vận hành AI: Quota 5h/Tuần, Rate Limit, Router & Fallback',
    titleEn: 'Level 8A — AI Systems Operations: Quotas, API Billing, Rate Limits & Router',
    learningObjectivesVi: [
      'Phân biệt Chu kỳ Quota 5h, Hạn mức Tuần, RPM/TPM Rate Limit, Concurrency và Hóa đơn Tháng/Prepaid API',
      'Hiểu nguyên tắc Manual Account Switch vs Automated Router Fallback & Monitoring',
    ],
    learningObjectivesEn: [
      'Coordinate 5-hour session pools, weekly caps, RPM/TPM rate limits, concurrency, and API prepaid credits',
      'Operate manual account switching safely vs automated Router fallback & cost monitoring',
    ],
    familiarProblemVi:
      'Một dự án lớn đang chạy tới 72% thì đột ngột báo chạm hạn mức 5 giờ của Account #1, trong khi Account #2 của bạn vẫn còn đầy quota.',
    familiarProblemEn:
      'A major build stalls at 72% after hitting Account #1’s 5-hour quota pool while Account #2 sits idle with full capacity.',
    formalMechanismVi:
      'Tầng vận hành AI kiểm soát 6 lớp ràng buộc: Account Entitlements -> Concurrency -> RPM/TPM Rolling Window -> 5h Session Pool -> Weekly Pool -> Monthly Spending Cap / Prepaid Credit Balance. Trong Manual Mode, dự án tạm dừng sạch để người chơi tự đổi tài khoản hoặc chờ reset; khi mở khóa Router, hệ thống định tuyến dự phòng có kiểm soát.',
    formalMechanismEn:
      'AI Ops enforces strict preflight checks: Entitlements -> Concurrency -> RPM/TPM -> 5h Session -> Weekly Quota -> Spending Cap / Prepaid Credits, with clean manual pause/switch or Router failover.',
    visualType: 'router_node',
    visualDemoType: 'provider_quota_billing',
    visualCaptionVi:
      'Mô phỏng 6 cửa kiểm tra Preflight & So sánh Tài khoản Subscription vs API Prepaid Credit.',
    visualCaptionEn:
      'Interactive 6-gate Preflight Validator comparing fixed Subscriptions vs Prepaid API accounts.',
    transcriptVi:
      'Mỗi request hợp lệ đi qua cả bộ lọc 5 giờ, Tuần và ví Prepaid Credit trước khi phân bổ Concurrency thực thi.',
    transcriptEn:
      'Requests verify entitlements, concurrency, rate limits, 5h/weekly pools, and prepaid credits cleanly before execution.',
    definitionVi:
      'Provider quản lý Tài khoản, Quyền Model & Ví/Quota; Hệ thống Vận hành điều phối tải qua Router, Fallback, Giám sát Ledger và Kiểm soát Chi phí.',
    definitionEn:
      'Providers own accounts & quota/billing pools; AI Ops governs concurrency, Router fallback, ledger auditing, and cost governance.',
    exampleVi:
      'Trước khi mở Router, nếu Account #1 cạn quota, dự án tạm dừng để bạn chọn Account #2 thủ công (chọn Model tương thích) hoặc chờ Reset.',
    exampleEn:
      'In Manual Mode, exhausted Account #1 pauses cleanly until you switch to an eligible Account #2 or wait for reset.',
    misconceptionVi:
      'Ngộ nhận: "Đổi sang model đắt tiền hơn tự động làm tăng gấp 10 số token tiêu thụ." Giá $/1M thay đổi Monetary Cost, còn Token phụ thuộc kích thước ngữ cảnh & phản hồi.',
    misconceptionEn:
      'Misconception: "More expensive models multiply token counts." Token volume comes from text size; pricing governs USD cost.',
    gameplayBenefitVi:
      'Giảm gián đoạn dự án và tận dụng hiệu quả danh mục đa tài khoản AI.',
    gameplayBenefitEn:
      'Minimizes quota deadlocks and optimizes multi-provider resource allocation.',
    sourceReference: 'AetherMind Billing & Prism Rate Limits Architecture',
    externalReferences: [VERIFIED_MEDIA_CATALOG.openai_billing_separation],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['agent_orchestration'],
  },
  {
    id: 'lesson_factory_mgmt',
    academyId: 'ai',
    moduleNumber: 8,
    pathId: 'path_8_factory',
    level: 8,
    conceptId: 'factory_management',
    linkedSkill: 'aiPrompting',
    titleVi: 'Cấp 8B — Quản trị Vibe Studio Đa Dự án, Bảo mật & Đánh giá Quy mô',
    titleEn: 'Level 8B — Vibe Studio Governance, Security & Multi-Project Scaling',
    learningObjectivesVi: [
      'Cân bằng nhiều dự án song song trên nhiều tài khoản & mô hình không làm nghẽn Quota',
      'Thực hiện Giám sát Ledger, Đánh giá An toàn AI (Governance) và tách biệt Vibe Studio với khái niệm AGI',
    ],
    learningObjectivesEn: [
      'Allocate limited quotas across simultaneous projects without starving critical releases',
      'Enforce governance, evaluation telemetry, and security boundaries across scaling operations',
    ],
    familiarProblemVi:
      'Bạn dồn cả 4 dự án lớn vào cùng 1 tài khoản duy nhất dùng Model nặng nhất — cả 4 dự án tranh nhau 4 slot concurrency, đụng trần RPM liên tục và cạn sạch hạn mức tuần chỉ trong 1 ngày.',
    familiarProblemEn:
      'Routing four concurrent builds onto a single account causes concurrency bottlenecks, RPM throttling, and total weekly exhaustion in one day.',
    formalMechanismVi:
      'Quản trị Vibe Studio phân bổ tải dựa trên ưu tiên sản phẩm, tách tài khoản cho các dự án song song, kết hợp model tiết kiệm ở khâu nháp/nghiên cứu với model mạnh ở khâu kiến trúc/QA, đồng thời ghi sổ cái kiểm toán toàn diện.',
    formalMechanismEn:
      'Enterprise AI operations balance workload scheduling across accounts, match model tiers per stage, monitor immutable ledgers, and enforce security/governance reviews.',
    visualType: 'agi_frontier',
    visualDemoType: 'agent_workflow',
    visualCaptionVi:
      'Bảng điều phối Thử thách Cấp 8: phân bổ 2 dự án + 3 Agent trên 2 tài khoản giới hạn quota.',
    visualCaptionEn:
      'Level 8 Capstone simulation allocating concurrent projects across quota-capped accounts.',
    transcriptVi:
      'Chia dự án theo tài khoản riêng và dùng Model nhẹ cho tác vụ nghiên cứu sơ bộ giúp tổng năng suất tăng gấp đôi trong cùng ngân sách.',
    transcriptEn:
      'Separating workloads across accounts and matching model weight to task complexity doubles delivery throughput safely.',
    definitionVi:
      'Vận hành Vibe Studio đa dự án đòi hỏi phân bổ tài khoản thông minh, giám sát sổ cái chi phí, đánh giá đầu ra liên tục và quản trị rủi ro an toàn.',
    definitionEn:
      'Scaling an Vibe Studio means orchestrating accounts, quotas, ledger audits, quality evaluation, and governance cleanly.',
    exampleVi:
      'Chia 2 dự án lớn chạy trên Solstice & Veridian riêng biệt giúp tránh nghẽn 5h Pool và luôn giữ dự phòng cho bản sửa lỗi khẩn cấp.',
    exampleEn:
      'Splitting active projects across separate Solstice and Veridian accounts avoids pool exhaustion.',
    misconceptionVi:
      'Ngộ nhận: "Chạy nhiều Agent cùng lúc chính là tạo ra AGI." Điều phối Vibe Studio là hệ thống kỹ thuật chuyên biệt có kiểm soát chặt chẽ, khác biệt hoàn toàn với nghiên cứu AGI.',
    misconceptionEn:
      'Misconception: "Running many agents equals AGI." Multi-agent orchestration is specialized systems engineering, distinct from AGI.',
    gameplayBenefitVi:
      'Mở khóa năng lực quản trị Tổ hợp Vibe Studio Campus đa dự án bền vững.',
    gameplayBenefitEn:
      'Maximizes multi-project throughput and governance reliability.',
    sourceReference: 'AI Systems Operations & Governance Best Practices',
    externalReferences: [
      VERIFIED_MEDIA_CATALOG.openai_billing_separation,
      VERIFIED_MEDIA_CATALOG.anthropic_prompt_eng,
    ],
    lastReviewedDate: '2026-12-07',
    prerequisites: ['router_ops'],
    unlocksCapabilityVi: 'Hoàn thiện Học viện AI 8 Cấp độ',
    unlocksCapabilityEn: 'Completes the 8-Level AI Systems Mastery Track',
  },
];

export const AI_QUESTIONS: AcademyQuestion[] = [
  // --- LEVEL 1 ---
  {
    questionId: 'q_ai_l1_1',
    lessonId: 'lesson_ai_l1_foundations',
    conceptId: 'ai_foundations',
    kind: 'match_concept',
    difficulty: 'foundational',
    questionVi: 'Thử thách Cấp 1: Ghép đúng mỗi công nghệ sau với phân loại chính xác (AI Model vs AI Application vs Phần mềm thường):',
    questionEn: 'Level 1 Challenge: Match each item cleanly to its accurate category (AI Model, AI Application, or Ordinary Software):',
    visualAsset: 'provider_vs_model',
    matchPairs: [
      { leftId: 'm', leftVi: 'Helix 5 / Quill 4.5 / Prism 2.5', leftEn: 'Helix 5 / Quill 4.5 / Prism 2.5', rightId: 'r_m', rightVi: 'AI Model (mô hình học sâu sinh văn bản)', rightEn: 'AI Model (underlying trained weights)' },
      { leftId: 'app', leftVi: 'Trợ lý viết code IDE tích hợp giao diện', leftEn: 'Interactive IDE Coding Assistant App', rightId: 'r_app', rightVi: 'AI Application (ứng dụng gọi Model + UI)', rightEn: 'AI Application (UI + workflow calling Models)' },
      { leftId: 'calc', leftVi: 'Hàm cộng thuế VAT 10% cố định', leftEn: 'Deterministic 10% VAT Invoice Formula', rightId: 'r_calc', rightVi: 'Phần mềm truyền thống (luật cố định)', rightEn: 'Ordinary Deterministic Software' },
    ],
    options: [],
    correctAnswer: ['m:r_m', 'app:r_app', 'calc:r_calc'],
    explanationVi: 'Phân biệt đúng Model (trí tuệ lõi), Application (sản phẩm hoàn chỉnh) và Phần mềm truyền thống (công thức cố định) là nền tảng để thiết kế Vibe Studio.',
    explanationEn: 'Distinguishing underlying Models, user-facing AI Applications, and deterministic software anchors all AI engineering.',
    learningObjectiveVi: 'Phân biệt AI Model, AI App và phần mềm thường.',
    learningObjectiveEn: 'Classify AI Models, AI Applications, and ordinary software.',
    gameplayTipVi: 'Bạn đang xây dựng AI Applications bằng cách điều phối nhiều Models qua các Providers.',
    gameplayTipEn: 'You build AI Applications by orchestrating Provider Models safely.',
  },
  // --- LEVEL 2 ---
  {
    questionId: 'q_ai_l2_1',
    lessonId: 'lesson_ai_l2_models',
    conceptId: 'understanding_models',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Thử thách Cấp 2 — Chọn Model: Bạn cần phân loại 1.000 phản hồi người dùng thành 3 nhóm ("Lỗi", "Khen", "Đề xuất") với ngân sách eo hẹp, sau đó thiết kế kiến trúc hệ thống thanh toán phức tạp. Lựa chọn hợp lý nhất là gì?',
    questionEn: 'Level 2 Challenge — Model Selection: You must classify 1,000 user reviews on a tight budget, then design a complex payment state machine. Best model strategy?',
    visualAsset: 'llm_core',
    options: [
      {
        id: 'a',
        labelVi: 'Dùng Fast/Mini model chi phí thấp cho bước phân loại 1.000 review, và chỉ định Reasoning/Coding Flagship cho bước thiết kế kiến trúc thanh toán',
        labelEn: 'Use a fast low-cost model to classify the 1,000 reviews, and reserve a strong Reasoning/Coding model for payment architecture',
      },
      {
        id: 'b',
        labelVi: 'Dùng Reasoning Flagship đắt nhất cho tất cả 1.000 câu phân loại đơn giản lẫn kiến trúc',
        labelEn: 'Run the priciest heavy reasoning flagship on every simple classification row',
        distractorExplanationVi: 'Lãng phí cực lớn Quota 5h và chi phí USD cho tác vụ phân loại mà Fast Model làm tốt với giá rẻ hơn 10x.',
        distractorExplanationEn: 'Overkill model allocation drains budgets 10x faster on routine classification.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Định tuyến đúng kích thước Model theo độ khó tác vụ giúp tiết kiệm tiền & Quota trong khi giữ chất lượng cao ở khâu quyết định.',
    explanationEn: 'Matching lightweight models to classification and reasoning flagships to architecture preserves both quality and budget.',
    learningObjectiveVi: 'Chọn đúng Model cho tác vụ phân loại, nghiên cứu hoặc lập trình.',
    learningObjectiveEn: 'Assign appropriate models across classification, research, and architecture.',
    gameplayTipVi: 'Đừng quên xem nhãn năng lực ngắn gọn trên thanh chọn Model trước khi khởi chạy Dự án!',
    gameplayTipEn: 'Check each compact Model badge before assigning expensive workloads.',
  },
  // --- LEVEL 3: Prompt Engineering (preserves q_pmt_1, q_pmt_2) ---
  {
    questionId: 'q_pmt_1',
    lessonId: 'lesson_prompt_eng',
    conceptId: 'prompt_engineering',
    kind: 'single_choice',
    difficulty: 'applied',
    questionVi: 'Trong các Prompt sau, Prompt nào giúp Coder Agent ít phải sửa lại nhất?',
    questionEn: 'Which prompt minimizes misunderstandings and costly revision loops?',
    visualAsset: 'prompt_blueprint',
    options: [
      {
        id: 'a',
        labelVi: 'Vai trò: Frontend TS Dev. Tạo Checkout 3 bước, mobile <= 390px, validate email, xuất JSON schema.',
        labelEn: 'Role: TS Dev. Build a 3-step Checkout supporting 390px mobile, email validation & strict error states.',
      },
      {
        id: 'b',
        labelVi: 'Làm trang thanh toán thật xịn và ấn tượng nhất có thể nhé.',
        labelEn: 'Make a super awesome and impressive checkout page please.',
        distractorExplanationVi: 'Prompt mơ hồ không có tiêu chí nghiệm thu làm Agent đoán mò và dễ sai bố cục/logic.',
        distractorExplanationEn: 'Vague adjectives force guessing and rework.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Nêu rõ vai trò, ràng buộc kỹ thuật, tiêu chí đầu ra giúp Agent đạt chất lượng ngay lượt đầu.',
    explanationEn: 'Explicit roles, acceptance criteria, and constraints prevent costly redesign loops.',
    learningObjectiveVi: 'Viết đặc tả có ràng buộc và tiêu chí rõ ràng.',
    learningObjectiveEn: 'Specify clear roles, constraints, and acceptance criteria.',
    gameplayTipVi: 'Làm chủ Prompt Engineering giúp giảm đáng kể Token lãng phí trong game.',
    gameplayTipEn: 'Prompt mastery directly reduces project rework tokens.',
  },
  {
    questionId: 'q_pmt_2',
    lessonId: 'lesson_prompt_eng',
    conceptId: 'prompt_engineering',
    kind: 'order_steps',
    difficulty: 'mastery',
    questionVi: 'Sắp xếp thứ tự chuẩn của một Prompt hoàn chỉnh theo Instruction Hierarchy (từ cao xuống thấp):',
    questionEn: 'Order the Instruction Hierarchy layers from highest authority to immediate task input:',
    visualAsset: 'prompt_blueprint',
    options: [
      { id: 'sys', labelVi: '1. System Rules & Guardrails', labelEn: 'System Rules & Guardrails' },
      { id: 'dev', labelVi: '2. Role & Developer Constraints', labelEn: 'Role & Developer Constraints' },
      { id: 'usr', labelVi: '3. User Task & Examples', labelEn: 'User Task & Examples' },
    ],
    correctAnswer: ['sys', 'dev', 'usr'],
    explanationVi: 'System Rules đặt ranh giới toàn cục, tiếp theo là Developer/Role instructions, cuối cùng là yêu cầu cụ thể của User.',
    explanationEn: 'System policy governs safety, Developer defines role rules, and User supplies task specifics.',
    learningObjectiveVi: 'Nắm vững Instruction Hierarchy.',
    learningObjectiveEn: 'Apply instruction hierarchy cleanly.',
    gameplayTipVi: 'Hệ thống Studio của bạn áp dụng đúng cấu trúc 3 tầng này trong mọi Project request.',
    gameplayTipEn: 'Your Studio project engine structures every API payload using this exact hierarchy.',
  },
  // --- LEVEL 4: Tokens, Context Window & Hallucination (preserves q_tok_1..q_hal_2) ---
  {
    questionId: 'q_tok_1',
    lessonId: 'lesson_tokens_context',
    conceptId: 'tokens',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Bạn yêu cầu Coder Agent chỉ đổi 1 nút bấm, nhưng dự án đã có Spec, Design Brief và 4 file code. Vì sao Input Tokens vẫn cao?',
    questionEn: 'You ask the Coder Agent for a small button change in an active repo. Why are Input Tokens still large?',
    visualAsset: 'tokens',
    options: [
      {
        id: 'a',
        labelVi: 'Agent phải gửi kèm System Prompt, Spec và file code hiện có để hiểu ngữ cảnh sửa đổi',
        labelEn: 'The request includes accumulated specs, system instructions, and existing files as context',
      },
      {
        id: 'b',
        labelVi: 'Nhà cung cấp tự nhân đôi token mỗi ngày trong tuần',
        labelEn: 'Providers double token counts automatically each day',
        distractorExplanationVi: 'Nhà cung cấp không nhân đôi ngẫu nhiên; token tăng do ngữ cảnh đầu vào được truyền lại.',
        distractorExplanationEn: 'Providers do not arbitrarily multiply tokens; repeated context increases input size.',
      },
      {
        id: 'c',
        labelVi: 'Token chỉ phụ thuộc vào độ dài câu lệnh mới nhất của bạn',
        labelEn: 'Tokens depend only on the length of your latest short instruction',
        distractorExplanationVi: 'LLM không có trí nhớ dài hạn tự nhiên giữa các API call stateless; mọi context cần thiết phải nằm trong Input.',
        distractorExplanationEn: 'Stateless API requests must resend needed context in every call.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Mỗi lời gọi API LLM đều stateless: hệ thống phải gửi kèm Spec, Architecture, mã nguồn và ghi chú review vào Input Tokens để Agent sửa chính xác.',
    explanationEn: 'LLM calls are stateless: specs, architecture, and relevant code must travel in Input Tokens on follow-up iterations.',
    learningObjectiveVi: 'Hiểu chi phí ngữ cảnh lặp lại trong quá trình phát triển lặp.',
    learningObjectiveEn: 'Understand repeated context cost across development iterations.',
    gameplayTipVi: 'Trong game, đặt phạm vi gọn gàng và nâng cấp kỹ năng Prompting giúp giảm token lặp.',
    gameplayTipEn: 'Focused context in Studio Projects cuts recurring input token drain.',
  },
  {
    questionId: 'q_tok_2',
    lessonId: 'lesson_tokens_context',
    conceptId: 'tokens',
    kind: 'true_false',
    difficulty: 'foundational',
    questionVi: 'Đúng hay Sai: Cached Input Tokens được cộng thêm bên ngoài Input Tokens để tính tổng tiêu thụ gấp đôi?',
    questionEn: 'True or False: Cached Input Tokens are added on top of total Input Tokens, counting the same text twice.',
    visualAsset: 'tokens',
    options: [
      {
        id: 'true',
        labelVi: 'Đúng — Cached Tokens cộng thêm vào Input Tokens',
        labelEn: 'True — Cached tokens are added on top of input tokens',
        distractorExplanationVi: 'Sai! Theo chuẩn kế toán hiện đại, Cached Input là MỘT PHẦN NẰM TRONG Input Tokens (được giảm giá), không cộng thêm để tránh double-count.',
        distractorExplanationEn: 'Cached input is a discounted subset INSIDE inputTokens — never added twice.',
      },
      {
        id: 'false',
        labelVi: 'Sai — Cached Input là một tập con nằm trong Input Tokens',
        labelEn: 'False — Cached Input is a subset already inside Input Tokens',
      },
    ],
    correctAnswer: 'false',
    explanationVi: 'Cached Input là phần tiền tố Input được dùng lại từ bộ nhớ đệm với đơn giá USD thấp hơn, luôn <= Input Tokens.',
    explanationEn: 'Cached input represents reused prompt prefixes billed at a lower rate and is strictly <= inputTokens.',
    learningObjectiveVi: 'Phân biệt chính xác Input Tokens vs Cached Input Tokens.',
    learningObjectiveEn: 'Accurately distinguish Cached Input as a subset of Input Tokens.',
    gameplayTipVi: 'Prompt ổn định ở phần đầu giúp tỷ lệ Cache Hit tăng và tiết kiệm chi phí USD.',
    gameplayTipEn: 'Stable system & spec prefixes maximize cache hit savings.',
  },
  {
    questionId: 'q_ctx_1',
    lessonId: 'lesson_context_window',
    conceptId: 'context_window',
    kind: 'single_choice',
    difficulty: 'applied',
    questionVi: 'Điều gì xảy ra khi bạn đính kèm quá nhiều tài liệu không liên quan khiến vượt quá Context Window?',
    questionEn: 'What happens when bloated irrelevant documents push a request past the Context Window?',
    visualAsset: 'context_window',
    options: [
      {
        id: 'a',
        labelVi: 'Yêu cầu bị từ chối (context_window_exceeded) hoặc phải cắt bỏ ngữ cảnh quan trọng',
        labelEn: 'Request fails with context_window_exceeded or forces critical context truncation',
      },
      {
        id: 'b',
        labelVi: 'Model tự động tạo miễn phí một Context Window mới không giới hạn',
        labelEn: 'The model automatically grants unlimited free context memory',
        distractorExplanationVi: 'Mỗi model có giới hạn Context Window vật lý/cấu hình rõ ràng.',
        distractorExplanationEn: 'Every model enforces a strict finite context window ceiling.',
      },
      {
        id: 'c',
        labelVi: 'Tốc độ xử lý nhanh gấp đôi',
        labelEn: 'Processing becomes twice as fast',
        distractorExplanationVi: 'Context càng phình to càng tốn thêm chi phí & tăng nguy cơ nhiễu thông tin.',
        distractorExplanationEn: 'Bloated context increases token burn and degrades focus.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Context Window là sức chứa hữu hạn. Giữ ngữ cảnh tập trung vào đúng module đang sửa giúp tránh vượt ngưỡng và tiết kiệm Quota.',
    explanationEn: 'Context windows are finite containers; focused context avoids rejection errors and saves quota.',
    learningObjectiveVi: 'Quản lý kích thước ngữ cảnh gọn nhẹ.',
    learningObjectiveEn: 'Practice focused context selection.',
    gameplayTipVi: 'Chế độ Focused Context giúp tiết kiệm hàng chục nghìn token trên mỗi dự án.',
    gameplayTipEn: 'Using focused context saves tens of thousands of tokens per project.',
  },
  {
    questionId: 'q_ctx_2',
    lessonId: 'lesson_context_window',
    conceptId: 'context_window',
    kind: 'multiple_select',
    difficulty: 'applied',
    questionVi: 'Chọn CÁC cách hiệu quả để giảm lãng phí Context Window khi chạy Coding Agent:',
    questionEn: 'Select ALL effective strategies to prevent Context Window bloat during Coding tasks:',
    visualAsset: 'context_window',
    options: [
      { id: 'a', labelVi: 'Chỉ đính kèm các file mã nguồn liên quan trực tiếp đến tác vụ', labelEn: 'Include only source files directly relevant to the task' },
      { id: 'b', labelVi: 'Tóm tắt kết quả các giai đoạn cũ thay vì dán toàn bộ log dài', labelEn: 'Summarize prior milestones instead of pasting full raw transcripts' },
      { id: 'c', labelVi: 'Nhét toàn bộ ảnh dự án và log debug 5000 dòng vào mọi lượt gọi', labelEn: 'Attach 5,000 lines of unrelated logs to every request', distractorExplanationVi: 'Đính log thừa là nguyên nhân trực tiếp gây bloated_context.', distractorExplanationEn: 'Unrelated logs directly cause context bloat.' },
    ],
    correctAnswer: ['a', 'b'],
    explanationVi: 'Chọn lọc file mục tiêu và tóm tắt biên bản cũ giúp Agent tập trung chính xác với mức Input Tokens thấp.',
    explanationEn: 'Selecting relevant files and concise summaries keeps input usage lean and sharp.',
    learningObjectiveVi: 'Áp dụng kỹ thuật cắt tỉa ngữ cảnh.',
    learningObjectiveEn: 'Apply context pruning strategies.',
    gameplayTipVi: 'Cần chọn đủ đáp án đúng (1 và 2) để làm chủ kỹ năng quản lý ngữ cảnh.',
    gameplayTipEn: 'Focused context lowers your project contextBloatFactor.',
  },
  {
    questionId: 'q_hal_1',
    lessonId: 'lesson_hallucination',
    conceptId: 'hallucination',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Research Agent tự tin trích dẫn một thông số API chưa hề có trong tài liệu dự án. Hành động đúng nhất là gì?',
    questionEn: 'Your Research Agent cites an undocumented API endpoint not found in any source docs. Best response?',
    visualAsset: 'hallucination',
    options: [
      {
        id: 'a',
        labelVi: 'Đánh dấu rủi ro Hallucination và yêu cầu kiểm chứng/truy xuất tài liệu thực trước khi Build',
        labelEn: 'Flag potential hallucination and verify against grounded documentation before coding',
      },
      {
        id: 'b',
        labelVi: 'Tin tưởng ngay vì câu văn viết rất trôi chảy và chuyên nghiệp',
        labelEn: 'Accept it immediately because the phrasing sounds confident',
        distractorExplanationVi: 'Văn phong tự tin không đồng nghĩa với độ chính xác sự thật — đây là bẫy kinh điển của Hallucination.',
        distractorExplanationEn: 'Fluent phrasing never guarantees factual grounding.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Hallucination thường rất thuyết phục về hình thức. Luôn dùng RAG hoặc cổng duyệt con người để đối chiếu nguồn.',
    explanationEn: 'Verify claims against grounded docs or RAG before committing architecture/implementation.',
    learningObjectiveVi: 'Nhận diện và ngăn chặn Hallucination.',
    learningObjectiveEn: 'Detect and mitigate hallucinations.',
    gameplayTipVi: 'Cổng duyệt Requirements Review chính là lúc bạn chặn các giả định thiếu căn cứ.',
    gameplayTipEn: 'Requirements Review is your primary guard against ungrounded claims.',
  },
  {
    questionId: 'q_hal_2',
    lessonId: 'lesson_hallucination',
    conceptId: 'hallucination',
    kind: 'true_false',
    difficulty: 'foundational',
    questionVi: 'Đúng hay Sai: Tăng mô hình lên kích thước lớn nhất sẽ triệt tiêu hoàn toàn hiện tượng Hallucination mà không cần kiểm chứng.',
    questionEn: 'True or False: Using the largest available model eliminates all hallucinations without any verification needed.',
    visualAsset: 'hallucination',
    options: [
      { id: 'true', labelVi: 'Đúng', labelEn: 'True', distractorExplanationVi: 'Mô hình lớn hơn giảm xác suất sai nhưng vẫn có thể bịa thông tin khi thiếu ngữ cảnh.', distractorExplanationEn: 'Larger models still hallucinate without grounded context.' },
      { id: 'false', labelVi: 'Sai — Vẫn cần tài liệu gốc và kiểm thử QA', labelEn: 'False — Grounding & QA remain essential' },
    ],
    correctAnswer: 'false',
    explanationVi: 'Ngay cả các mô hình tiên tiến vẫn cần RAG, ràng buộc rõ ràng và kiểm chứng thực tế.',
    explanationEn: 'Even frontier models need grounded references and verification checks.',
    learningObjectiveVi: 'Hiểu giới hạn cố hữu của LLM.',
    learningObjectiveEn: 'Understand structural LLM limitations.',
    gameplayTipVi: 'Luôn kiểm tra kỹ số liệu trước khi nhấn Duyệt.',
    gameplayTipEn: 'Check evidence before approving deliverables.',
  },
  // --- LEVELS 5 & 6: AGENTS & RAG (preserves q_rag_1, q_rag_2) ---
  {
    questionId: 'q_rag_1',
    lessonId: 'lesson_rag_agents',
    conceptId: 'rag_memory',
    kind: 'match_concept',
    difficulty: 'applied',
    questionVi: 'Khái niệm nào mô tả chính xác việc tìm các đoạn tài liệu liên quan nhất trong kho kiến thức rồi chèn vào Prompt để giảm bịa đặt?',
    questionEn: 'Which pattern retrieves relevant chunks from an external knowledge base before generating a grounded answer?',
    visualAsset: 'memory_archive',
    options: [
      { id: 'rag', labelVi: 'RAG (Retrieval-Augmented Generation)', labelEn: 'RAG (Retrieval-Augmented Generation)' },
      { id: 'temp', labelVi: 'Tăng Temperature lên tối đa', labelEn: 'Setting Temperature to maximum', distractorExplanationVi: 'Tăng Temperature làm câu trả lời ngẫu nhiên hơn chứ không truy xuất tài liệu.', distractorExplanationEn: 'Higher temperature increases sampling diversity, not factual lookup.' },
    ],
    correctAnswer: 'rag',
    explanationVi: 'RAG kết hợp bước Retrieval (tìm đoạn tài liệu phù hợp) với Generation (sinh câu trả lời dựa trên tài liệu đó).',
    explanationEn: 'RAG pairs targeted retrieval with grounded generation.',
    learningObjectiveVi: 'Phân biệt RAG với tham số sampling.',
    learningObjectiveEn: 'Understand RAG retrieval + generation.',
    gameplayTipVi: 'Cung cấp đúng ContextDocuments trong dự án mô phỏng chính là nguyên lý của RAG.',
    gameplayTipEn: 'Targeted context documents mirror RAG grounding.',
  },
  {
    questionId: 'q_rag_2',
    lessonId: 'lesson_rag_agents',
    conceptId: 'rag_memory',
    kind: 'true_false',
    difficulty: 'foundational',
    questionVi: 'Đúng hay Sai: Bảng vector Embeddings là bản đồ tuyệt đối mọi ý nghĩa triết học của ngôn ngữ loài người.',
    questionEn: 'True or False: An embedding space is a literal, complete map of all human meaning.',
    visualAsset: 'memory_archive',
    options: [
      { id: 'true', labelVi: 'Đúng', labelEn: 'True', distractorExplanationVi: 'Embeddings chỉ biểu diễn tương quan ngữ nghĩa thống kê trong mô hình cụ thể — một công cụ tìm kiếm xấp xỉ.', distractorExplanationEn: 'Embeddings provide statistical similarity approximations for search, not absolute meaning.' },
      { id: 'false', labelVi: 'Sai — Đây chỉ là biểu diễn không gian ngữ nghĩa xấp xỉ cho việc tìm kiếm', labelEn: 'False — It is an approximate semantic representation for similarity retrieval' },
    ],
    correctAnswer: 'false',
    explanationVi: 'Embeddings là trực quan hóa không gian ngữ nghĩa phục vụ truy xuất tương đồng, có giới hạn theo tập dữ liệu huấn luyện.',
    explanationEn: 'Embeddings approximate semantic proximity for retrieval rather than capturing absolute truth.',
    learningObjectiveVi: 'Tránh thần thánh hóa Embeddings.',
    learningObjectiveEn: 'Maintain technical accuracy on embeddings.',
    gameplayTipVi: 'Luôn kiểm tra nội dung đoạn text được truy xuất thay vì tin mù quáng vào điểm tương đồng.',
    gameplayTipEn: 'Always verify retrieved snippets.',
  },
  // --- LEVEL 7: ORCHESTRATION (preserves q_orc_1, q_orc_2) ---
  {
    questionId: 'q_orc_1',
    lessonId: 'lesson_orchestration',
    conceptId: 'agent_orchestration',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Bạn thêm cả 7 vai trò Agent vào một MVP Website cực nhỏ. Điều gì sẽ xảy ra với chi phí Token và hiệu quả?',
    questionEn: 'You assign all 7 Agent roles to a tiny MVP landing page. What is the real impact?',
    visualAsset: 'orchestration',
    options: [
      {
        id: 'a',
        labelVi: 'Tăng số lượt gọi API và tiêu tốn thêm Quota, có thể dư thừa nhân lực không cần thiết',
        labelEn: 'Increases request overhead and quota burn without proportional quality gains',
      },
      {
        id: 'b',
        labelVi: 'Chạy song song miễn phí, không tốn thêm token nào của các Agent phụ',
        labelEn: 'Parallel sub-agents share tokens for free without extra charges',
        distractorExplanationVi: 'Mỗi Agent & Sub-Agent đều phát sinh UsageRecord riêng và trừ Quota thật.',
        distractorExplanationEn: 'Every Agent & Sub-Agent creates an individual request billed to quota.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Đội Agent phải tương xứng với độ phức tạp dự án; chạy dư Agent tốn thêm Quota mà không tự động tạo sản phẩm tốt hơn.',
    explanationEn: 'Match team size to scope; redundant agents inflate token spend.',
    learningObjectiveVi: 'Cân bằng quy mô đội Agent.',
    learningObjectiveEn: 'Right-size Agent teams for project scope.',
    gameplayTipVi: 'Với MVP nhỏ, 3–4 vai trò cốt lõi (Planner, Designer, Coder, QA) tiết kiệm quota hơn.',
    gameplayTipEn: 'Use lean 3–4 role teams on MVPs to save weekly quota.',
  },
  {
    questionId: 'q_orc_2',
    lessonId: 'lesson_orchestration',
    conceptId: 'agent_orchestration',
    kind: 'order_steps',
    difficulty: 'applied',
    questionVi: 'Sắp xếp luồng phát triển chuẩn để tránh sửa đi sửa lại tốn kém:',
    questionEn: 'Order the canonical software & AI development stages to minimize rework:',
    visualAsset: 'orchestration',
    options: [
      { id: 'disc', labelVi: '1. Discovery & Requirements', labelEn: 'Discovery & Requirements' },
      { id: 'des', labelVi: '2. UI/UX Design & Architecture', labelEn: 'UI/UX Design & Architecture' },
      { id: 'imp', labelVi: '3. Implementation & QA Verification', labelEn: 'Implementation & QA Verification' },
    ],
    correctAnswer: ['disc', 'des', 'imp'],
    explanationVi: 'Chốt Yêu cầu -> Thiết kế & Kiến trúc -> Lập trình & QA giúp phát hiện mâu thuẫn sớm trước khi viết hàng loạt code.',
    explanationEn: 'Validating requirements and architecture before coding prevents costly rewrites.',
    learningObjectiveVi: 'Tuân thủ thứ tự quy trình sản xuất phần mềm.',
    learningObjectiveEn: 'Follow staged lifecycle sequencing.',
    gameplayTipVi: 'Cổng HITL giúp bạn kiểm tra từng bước đúng lúc.',
    gameplayTipEn: 'HITL checkpoints guard each transition.',
  },
  // --- LEVEL 8: OPS & FACTORY MANAGEMENT (preserves q_ops_1..q_fac_1) ---
  {
    questionId: 'q_ops_1',
    lessonId: 'lesson_router_ops',
    conceptId: 'router_ops',
    kind: 'scenario_decision',
    difficulty: 'applied',
    questionVi: 'Trong Chế độ Thủ công (Router chưa mở khóa), Account Solstice #1 vừa cạn 5h Quota giữa chừng dù bạn có Account AetherMind #2. Game sẽ xử lý thế nào?',
    questionEn: 'In Manual Mode (Router locked), Solstice Account #1 exhausts its 5h quota mid-project while AetherMind #2 has quota. What happens?',
    visualAsset: 'router_node',
    options: [
      {
        id: 'a',
        labelVi: 'Dự án tạm dừng (waiting_for_resources) — bạn phải chọn Đổi Tài khoản Thủ công (chọn model tương thích) hoặc Chờ Reset',
        labelEn: 'Only that project pauses cleanly so you can Switch Account Manually (picking a compatible model) or Wait for Reset',
      },
      {
        id: 'b',
        labelVi: 'Tự động âm thầm trừ tiền từ AetherMind #2 mà không báo cho bạn',
        labelEn: 'Silently switches to AetherMind #2 without telling you',
        distractorExplanationVi: 'Chế độ Thủ công nghiêm cấm tự ý chuyển ngầm tài khoản; phải mở khóa Router cho tính năng tự động.',
        distractorExplanationEn: 'Manual Mode strictly locks the project account until explicit switch or Router unlock.',
      },
    ],
    correctAnswer: 'a',
    explanationVi: 'Manual Mode tôn trọng quyền kiểm soát tài khoản của bạn; chuyển sang Provider khác luôn cần chọn model được hỗ trợ trên gói đích.',
    explanationEn: 'Manual mode never silently switches accounts; cross-provider switches enforce target plan model compatibility.',
    learningObjectiveVi: 'Phân biệt Manual Switching vs Unlocked Router.',
    learningObjectiveEn: 'Operate multi-account manual switching accurately.',
    gameplayTipVi: 'Chuẩn bị sẵn 2 tài khoản cùng hoặc khác Provider giúp không bị kẹt tiến độ.',
    gameplayTipEn: 'Owning backup accounts prevents quota deadlocks.',
  },
  {
    questionId: 'q_ops_2',
    lessonId: 'lesson_router_ops',
    conceptId: 'router_ops',
    kind: 'true_false',
    difficulty: 'foundational',
    questionVi: 'Đúng hay Sai: Gói AI Provider khác nhau có danh sách model được phép và quy tắc giới hạn riêng; không thể gán model Quill cho tài khoản Solstice.',
    questionEn: 'True or False: Each Provider plan unlocks specific permitted models; you cannot run an Veridian Quill model inside a Solstice account.',
    visualAsset: 'provider_vs_model',
    options: [
      { id: 'true', labelVi: 'Đúng — Model phải thuộc quyền hạn của gói Tài khoản đó', labelEn: 'True — Models must match Account subscription entitlements' },
      { id: 'false', labelVi: 'Sai — Tài khoản nào cũng chạy được mọi model', labelEn: 'False — Any account runs any model', distractorExplanationVi: 'Cần chọn đúng Model nằm trong danh mục hỗ trợ của Tài khoản.', distractorExplanationEn: 'Accounts strictly enforce their subscription plan entitlements.' },
    ],
    correctAnswer: 'true',
    explanationVi: 'Provider -> Account -> Subscription -> Model là phân cấp chuẩn trong hệ sinh thái AI.',
    explanationEn: 'Provider -> Account -> Subscription -> Model entitlements prevent invalid execution.',
    learningObjectiveVi: 'Hiểu ranh giới Provider/Subscription/Model.',
    learningObjectiveEn: 'Understand subscription model entitlements.',
    gameplayTipVi: 'Khi đổi tài khoản khác Provider, hệ thống sẽ yêu cầu chọn Model tương thích.',
    gameplayTipEn: 'Cross-provider account switches require selecting a supported model.',
  },
  {
    questionId: 'q_fac_1',
    lessonId: 'lesson_factory_mgmt',
    conceptId: 'factory_management',
    kind: 'true_false',
    difficulty: 'foundational',
    questionVi: 'Đúng hay Sai: Kết nối nhiều Coding/QA Agents chạy cùng lúc trên bảng Workflow nghĩa là doanh nghiệp của bạn đã tạo ra AGI.',
    questionEn: 'True or False: Orchestrating multiple Coding and QA Agents simultaneously means you have created Artificial General Intelligence (AGI).',
    visualAsset: 'agi_frontier',
    options: [
      { id: 'true', labelVi: 'Đúng', labelEn: 'True', distractorExplanationVi: 'Không! Multi-Agent Factory là tự động hóa các tác vụ chuyên biệt (narrow tool/workflow), hoàn toàn khác với khái niệm AGI.', distractorExplanationEn: 'Narrow multi-agent orchestration is NOT AGI; AGI refers to general cross-domain intelligence research.' },
      { id: 'false', labelVi: 'Sai — Điều phối nhiều Agent là hệ thống tác vụ chuyên biệt, khác biệt hoàn toàn với AGI', labelEn: 'False — Multi-agent workflows are specialized automation, distinct from AGI research' },
    ],
    correctAnswer: 'false',
    explanationVi: 'AGI là lĩnh vực nghiên cứu dài hạn về trí tuệ tổng quát đa lĩnh vực, không phải số lượng Agent chạy song song trong xưởng phần mềm.',
    explanationEn: 'AI Factories automate bounded specialized pipelines; AGI remains a separate frontier research topic.',
    learningObjectiveVi: 'Phân biệt chính xác Agent Factory với AGI.',
    learningObjectiveEn: 'Distinguish narrow multi-agent systems from AGI.',
    gameplayTipVi: 'Quản trị Vibe Studio giỏi tập trung vào chi phí, chất lượng, quota và tính ổn định thực tế.',
    gameplayTipEn: 'Effective factory management optimizes real quotas, costs, and product quality.',
  },
];
