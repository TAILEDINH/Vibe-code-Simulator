import { isVietnameseLocale } from '../i18n/locales';
import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Subtitles,
} from 'lucide-react';
import { ExternalMediaReference, VisualDemoType } from '../core/academy/types';
import { Locale } from '../i18n/types';

interface AcademyVisualDemoProps {
  demoType: VisualDemoType;
  locale: Locale;
  captionVi: string;
  captionEn: string;
  transcriptVi: string;
  transcriptEn: string;
  externalReferences: ExternalMediaReference[];
}

interface DemoStageStep {
  titleVi: string;
  titleEn: string;
  captionVi: string;
  captionEn: string;
}

const DEMO_STEPS: Record<VisualDemoType, DemoStageStep[]> = {
  token_splitter: [
    {
      titleVi: '1. Chuỗi văn bản thô',
      titleEn: '1. Raw Text Input',
      captionVi: 'Người dùng nhập câu lệnh; AI không đọc nguyên cả từ mà đưa vào Tokenizer.',
      captionEn: 'User enters text; the tokenizer prepares sub-word segmentation.',
    },
    {
      titleVi: '2. Tách thành mảnh Token',
      titleEn: '2. Sub-word Segmentation',
      captionVi: 'Từ dài, dấu câu, khoảng trắng và ký tự dấu chia thành từng mảnh Token riêng.',
      captionEn: 'Prefixes, stems, punctuation, and spaces map to integer token IDs.',
    },
    {
      titleVi: '3. Cộng gộp Ngữ cảnh + Cache',
      titleEn: '3. Context + Cached Subset',
      captionVi: 'Cached Input là phần tiền tố tái sử dụng nằm BÊN TRONG Input Tokens (giá USD thấp hơn).',
      captionEn: 'Cached Input sits strictly INSIDE Input Tokens at discounted billing.',
    },
  ],
  context_window: [
    {
      titleVi: '1. Prompt Ngắn + Ngữ cảnh Lặp',
      titleEn: '1. Short Prompt + Attached Context',
      captionVi: 'Mỗi API call stateless luôn đính kèm System Prompt + Spec + Mã nguồn.',
      captionEn: 'Stateless API requests re-attach System Rules + Specs + Active Files.',
    },
    {
      titleVi: '2. Nguy cơ Phình Ngữ cảnh',
      titleEn: '2. Context Bloat Risk',
      captionVi: 'Đính kèm log 5.000 dòng làm tràn sức chứa, tăng chi phí và làm model loãng tập trung.',
      captionEn: 'Pasting massive irrelevant logs crowds out key specs and burns quota.',
    },
    {
      titleVi: '3. Focused Context (Tối ưu)',
      titleEn: '3. Focused Context Savings',
      captionVi: 'Chỉ chọn file liên quan giúp Input gọn sạch và dành dư chỗ cho Output chất lượng.',
      captionEn: 'Targeted file selection preserves space and cuts token spend significantly.',
    },
  ],
  rag_pipeline: [
    {
      titleVi: 'Bước 1 — Câu hỏi Người dùng',
      titleEn: 'Step 1 — User Query',
      captionVi: 'Người dùng hoặc Agent đặt câu hỏi cần dữ liệu thực của dự án.',
      captionEn: 'A user or Agent asks a domain-specific question.',
    },
    {
      titleVi: 'Bước 2 — Tìm Kho Tri thức',
      titleEn: 'Step 2 — Knowledge Search',
      captionVi: 'Câu hỏi được biến thành Embedding để đối chiếu các đoạn tài liệu (Chunks) đã lập chỉ mục.',
      captionEn: 'The query searches indexed chunks via semantic/keyword similarity.',
    },
    {
      titleVi: 'Bước 3 — Truy xuất Top Chunks',
      titleEn: 'Step 3 — Retrieve Grounded Chunks',
      captionVi: 'Lấy ra 2–3 đoạn tài liệu khớp nhất thay vì nhồi cả kho dữ liệu 100 trang.',
      captionEn: 'Retrieve the top 2–3 relevant snippets instead of dumping 100 pages.',
    },
    {
      titleVi: 'Bước 4 — Chèn vào Context Window',
      titleEn: 'Step 4 — Augment Prompt Context',
      captionVi: 'Đính đoạn tài liệu gốc vừa tìm được vào Prompt kèm quy tắc trích dẫn.',
      captionEn: 'Insert retrieved source snippets into the prompt context.',
    },
    {
      titleVi: 'Bước 5 — Sinh Câu trả lời Có căn cứ',
      titleEn: 'Step 5 — Grounded Generation',
      captionVi: 'Mô hình trả lời bám sát dữ liệu thực, giảm mạnh hiện tượng Hallucination.',
      captionEn: 'Model synthesizes an accurate answer grounded in verified sources.',
    },
  ],
  agent_workflow: [
    {
      titleVi: '1. Tuần tự: Chốt Đặc tả & Kiến trúc',
      titleEn: '1. Sequential: Specs & Architecture',
      captionVi: 'Planner và Architect làm tuần tự để thống nhất yêu cầu trước khi viết code.',
      captionEn: 'Planner and Architect establish specs before builders start coding.',
    },
    {
      titleVi: '2. Cổng Duyệt HITL (Con người)',
      titleEn: '2. Human-in-the-Loop Gate',
      captionVi: 'Người chơi kiểm tra thiết kế/ngân sách trước khi kích hoạt đội Build.',
      captionEn: 'Player validates specs before unlocking expensive parallel execution.',
    },
    {
      titleVi: '3. Song song: 3x Build Workers',
      titleEn: '3. Parallel Build Wave',
      captionVi: 'UI, Logic và Integration chạy đồng thời — mỗi Agent gửi request & trừ quota thật.',
      captionEn: 'UI, Core, and Integration Agents run concurrently with separate token records.',
    },
    {
      titleVi: '4. QA & Kiểm thử Hồi quy',
      titleEn: '4. QA & Regression Gate',
      captionVi: 'Kiểm tra bug & chạy lại kiểm thử trước khi bàn giao vào My Products.',
      captionEn: 'Verify zero regressions before registering product into portfolio.',
    },
  ],
  ui_hierarchy_compare: [
    {
      titleVi: '1. Hiện trạng Lỗi: Quá tải Tín hiệu',
      titleEn: '1. Flawed UI: Competing Signals',
      captionVi: '5 nút rực giống nhau, Sidebar quá to, KPI bị đẩy xuống chữ nhỏ.',
      captionEn: 'Five loud identical buttons, oversized sidebar, buried primary metrics.',
    },
    {
      titleVi: '2. Cải tạo Phân cấp Thị giác',
      titleEn: '2. Clear Hierarchy Refactor',
      captionVi: '1 nút Primary nổi bật, KPI đưa lên vùng đầu, khoảng thoáng 8px/16px nhất quán.',
      captionEn: 'One clear Primary CTA, top-tier KPI cards, consistent 8px/16px whitespace.',
    },
    {
      titleVi: '3. Đạt chuẩn Tương phản & A11y',
      titleEn: '3. Contrast & Accessibility Check',
      captionVi: 'Trạng thái đi kèm Icon + Nhãn chữ + Độ tương phản >= 4.5:1.',
      captionEn: 'Paired color + icon + text labels with >=4.5:1 contrast and focus ring.',
    },
  ],
  responsive_breakpoints: [
    {
      titleVi: '1. Khung Desktop (1280px)',
      titleEn: '1. Desktop Viewport (1280px)',
      captionVi: 'Không gian rộng cho phép hiển thị lưới đa cột và thanh chọn ngang thoáng.',
      captionEn: 'Wide desktop displays multi-column layout and spacious horizontal strips.',
    },
    {
      titleVi: '2. Co giãn sang Mobile (390px)',
      titleEn: '2. Reflow on Mobile (390px)',
      captionVi: 'Thẻ chính xếp dọc gọn, dải tài khoản giữ cuộn ngang mượt thay vì nén bẹp chữ.',
      captionEn: 'Primary blocks stack cleanly while account chips use smooth horizontal overflow.',
    },
    {
      titleVi: '3. Kiểm tra Vùng chạm >= 44px',
      titleEn: '3. >=44px Touch Target Guard',
      captionVi: 'Nút bấm đủ cao để chạm ngón tay chính xác, không tràn thanh cuộn ngang trang.',
      captionEn: 'Comfortable tap targets prevent accidental misclicks on phones.',
    },
  ],
  http_api_flow: [
    {
      titleVi: '1. Client gửi HTTP Request',
      titleEn: '1. Client Sends HTTP Request',
      captionVi: 'Frontend đóng gói Method + Auth Token + JSON Payload gửi tới Backend Endpoint.',
      captionEn: 'Browser sends structured Method, Auth header, and payload to server.',
    },
    {
      titleVi: '2. Auth & Validation Gate (401/403/400)',
      titleEn: '2. Auth & Input Validation',
      captionVi: 'Server luôn kiểm tra danh tính, quyền hạn và kiểu dữ liệu trước khi chạm Database.',
      captionEn: 'Server verifies credentials, permissions, and input bounds before DB mutations.',
    },
    {
      titleVi: '3. Trả JSON Response Đúng Mã Trạng thái',
      titleEn: '3. Semantic Status Response',
      captionVi: 'Trả 200/201 khi thành công, 4xx khi lỗi dữ liệu/ngân sách, kèm Loading/Error UI.',
      captionEn: 'Returns 2xx on success or 4xx/5xx on failure so UI handles errors safely.',
    },
  ],
  db_relations: [
    {
      titleVi: '1. Bảng Chuẩn Hóa (Normalized Plans)',
      titleEn: '1. Canonical Plan Registry',
      captionVi: 'Giá và hạn mức lưu 1 bản duy nhất trong Registry, tránh sao chép mâu thuẫn.',
      captionEn: 'Plan prices and quotas live once in canonical registry to avoid anomalies.',
    },
    {
      titleVi: '2. Liên kết Khóa ngoại (Foreign Key)',
      titleEn: '2. Account -> Plan Foreign Key',
      captionVi: 'Bảng Accounts và UsageLedger tham chiếu `planId` / `accountId` bằng ID chuẩn.',
      captionEn: 'Accounts and immutable usage logs link via stable foreign keys.',
    },
    {
      titleVi: '3. Index & Migration An toàn',
      titleEn: '3. Indexed Lookup & Safe Migration',
      captionVi: 'Index tăng tốc truy vấn sổ cái; Migration giữ nguyên toàn bộ tài sản cũ khi nâng cấp.',
      captionEn: 'Indexes speed history queries while migrations preserve existing player data.',
    },
  ],
  product_mvp_scope: [
    {
      titleVi: '1. Xác định Nỗi đau Gốc',
      titleEn: '1. Isolate Core User Pain',
      captionVi: 'Chọn 1 vấn đề cấp bách thay vì liệt kê hàng tá tính năng mơ hồ.',
      captionEn: 'Anchor on one urgent painful job instead of vague wishlists.',
    },
    {
      titleVi: '2. Lọc Tính năng MVP Thiết yếu',
      titleEn: '2. Filter Must-Have Scope',
      captionVi: 'Chỉ giữ lại tính năng tạo ra giá trị lõi + Acceptance Criteria kiểm thử được.',
      captionEn: 'Keep essential core flows with verifiable acceptance criteria.',
    },
    {
      titleVi: '3. Ra mắt Sớm -> Học từ User thật',
      titleEn: '3. Ship Lean & Iterate',
      captionVi: 'Ra mắt bản v1.0 ổn định đúng hạn mức Quota rồi nâng cấp v1.1 từ đánh giá thật.',
      captionEn: 'Ship reliable v1.0 within quota, then refine v1.1 from live user reviews.',
    },
  ],
  business_funnel_breakeven: [
    {
      titleVi: '1. Thu hút & Kích hoạt (Visitors -> Trial)',
      titleEn: '1. Acquisition & Activation',
      captionVi: 'Lưu lượng từ SEO, Community và Ads dẫn vào trang giới thiệu giá trị rõ ràng.',
      captionEn: 'Traffic enters clear landing and onboarding steps.',
    },
    {
      titleVi: '2. Chuyển đổi & Giữ chân (Paid & Retention)',
      titleEn: '2. Paid Conversion & Retention',
      captionVi: 'Giá trị thật + ít bug giữ Retention cao, đẩy LTV vượt xa gấp 3 lần CAC.',
      captionEn: 'High product quality keeps retention strong so LTV exceeds 3x CAC.',
    },
    {
      titleVi: '3. Điểm Hòa Vốn (Break-Even Point)',
      titleEn: '3. Break-Even Payback',
      captionVi: 'Khi Lãi ròng tích lũy >= Chi phí AI & vận hành đã bỏ ra -> Sản phẩm sinh lời thật.',
      captionEn: 'Cumulative net profit surpasses development outlay to reach profitability.',
    },
  ],
  provider_quota_billing: [
    {
      titleVi: '1. Thuê bao Tháng (Subscription Tier)',
      titleEn: '1. Fixed Monthly Subscription',
      captionVi: 'Đóng phí cố định hàng tháng -> Nhận gói Model cụ thể + Hạn mức 5h & Tuần.',
      captionEn: 'Recurring monthly fee unlocks defined models under 5-hour & weekly pools.',
    },
    {
      titleVi: '2. API Pay-as-you-go (Nạp trước Prepaid)',
      titleEn: '2. Usage-Based API Prepaid Credits',
      captionVi: 'Không phải gói giá rẻ vô hạn! Trừ từng Token thật vào số dư Prepaid & Spending Cap.',
      captionEn: 'Not a cheap unlimited bundle — bills exact per-model token rates from prepaid credits.',
    },
    {
      titleVi: '3. Phối hợp Đa Tài khoản & Router',
      titleEn: '3. Multi-Account Balance & Failover',
      captionVi: 'Tách dự án qua nhiều tài khoản hoặc dùng Spending Cap để vừa nhanh vừa an toàn chi phí.',
      captionEn: 'Balance workloads across accounts with caps to prevent stalled sprints or cost shocks.',
    },
  ],
  load_balancing: [
    {
      titleVi: '1. Cổng Vào Load Balancer (VIP)',
      titleEn: '1. Client Requests Enter Load Balancer',
      captionVi: 'Traffic từ người dùng không đi thẳng vào 1 máy chủ đơn lẻ mà đi qua điểm điều phối Load Balancer.',
      captionEn: 'Incoming client traffic lands on a single virtual Load Balancer gateway instead of one brittle server.',
    },
    {
      titleVi: '2. Kiểm tra Sức khỏe (Health Checks)',
      titleEn: '2. Active Health Checks Probe Nodes',
      captionVi: 'Load Balancer liên tục ping endpoint `/health` của từng Server A, B, C để phát hiện node treo.',
      captionEn: 'The Load Balancer continuously probes `/health` across Server A, B, and C to spot unhealthy nodes.',
    },
    {
      titleVi: '3. Tự động Chuyển hướng (Failover)',
      titleEn: '3. Automatic Traffic Redistribution',
      captionVi: 'Nếu Server C bị sập, Load Balancer lập tức rút C khỏi vòng xoay và chia 50%/50% sang A & B không gián đoạn.',
      captionEn: 'When Server C fails health probes, traffic drains immediately to Server A & B (50%/50%) with zero downtime.',
    },
  ],
};

const TOKEN_SAMPLES = [
  {
    id: 'vi',
    label: 'Tiếng Việt',
    chunks: ['Token', ' là', ' những', ' mảnh', ' nhỏ', ' của', ' văn', ' bản', '.'],
  },
  {
    id: 'en',
    label: 'English',
    chunks: ['Token', 'iz', 'ation', ' splits', ' long', ' words', '!'],
  },
  {
    id: 'code',
    label: 'Code',
    chunks: ['const', ' cost', ' =', ' tok', 'ens', ' *', ' price', ';'],
  },
];

export function AcademyVisualDemo({
  demoType,
  locale,
  captionVi,
  captionEn,
  transcriptVi,
  transcriptEn,
  externalReferences,
}: AcademyVisualDemoProps) {
  const isVi = isVietnameseLocale(locale);
  const steps = DEMO_STEPS[demoType] ?? DEMO_STEPS.token_splitter;

  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [showTranscript, setShowTranscript] = useState(false);

  // Interactive micro-states for hands-on visual learning
  const [tokenSampleId, setTokenSampleId] = useState<'vi' | 'en' | 'code'>('vi');
  const [cachedPrefixOn, setCachedPrefixOn] = useState(true);
  const [bloatLogsOn, setBloatLogsOn] = useState(true);
  const [uiCleanMode, setUiCleanMode] = useState(false);
  const [mobileViewport, setMobileViewport] = useState(false);
  const [monthlyPriceDemo, setMonthlyPriceDemo] = useState(12);
  const [serverCHealthy, setServerCHealthy] = useState(true);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [demoType]);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setStepIdx((cur) => {
        if (cur + 1 >= steps.length) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [playing, steps.length]);

  const currentStep = steps[Math.min(stepIdx, steps.length - 1)];

  const renderInteractiveCanvas = () => {
    if (demoType === 'token_splitter') {
      const sample = TOKEN_SAMPLES.find((s) => s.id === tokenSampleId) ?? TOKEN_SAMPLES[0];
      const chipPalette = ['#e0f2fe', '#ede9fe', '#dcfce7', '#fef3c7'];
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 5 }}>
              {TOKEN_SAMPLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`btn btn-sm ${tokenSampleId === s.id ? 'btn-primary' : 'btn-outline'}`}
                  style={{ fontSize: 11, padding: '3px 8px' }}
                  onClick={() => setTokenSampleId(s.id as 'vi' | 'en' | 'code')}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`btn btn-sm ${cachedPrefixOn ? 'btn-secondary' : 'btn-outline'}`}
              style={{ fontSize: 11, padding: '3px 8px' }}
              onClick={() => setCachedPrefixOn((v) => !v)}
            >
              {isVi ? `Cached Input Subset: ${cachedPrefixOn ? 'BẬT' : 'TẮT'}` : `Cached Input Subset: ${cachedPrefixOn ? 'ON' : 'OFF'}`}
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: 10, borderRadius: 8, background: 'var(--surface-secondary)', border: '1px solid var(--border-soft)' }}>
            {sample.chunks.map((chunk, i) => (
              <span
                key={`${chunk}_${i}`}
                className="mono"
                style={{
                  padding: '3px 7px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  background: chipPalette[i % chipPalette.length],
                  color: '#0F172A',
                  border: cachedPrefixOn && i < 3 ? '2px dashed #22C55E' : '1px solid rgba(0,0,0,0.12)',
                }}
              >
                {chunk.replace(/ /g, '␣')}
              </span>
            ))}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span>
              <strong>{sample.chunks.length}</strong> Tokens ({isVi ? 'khác nhau tùy Tokenizer' : 'tokenizer-dependent'})
            </span>
            <span className="mono">
              {cachedPrefixOn
                ? isVi
                  ? '3 Cached Tokens nằm TRONG tổng 9 Input Tokens (giảm giá USD)'
                  : '3 Cached Tokens inside total 9 Input Tokens (discounted)'
                : isVi
                ? '0 Cached Tokens (100% Standard Input)'
                : '0 Cached Tokens (100% Standard Input)'}
            </span>
          </div>
        </div>
      );
    }

    if (demoType === 'context_window') {
      const bloatTokens = bloatLogsOn ? 42_000 : 0;
      const totalUsed = 6_400 + bloatTokens;
      const pct = Math.min(100, Math.round((totalUsed / 64_000) * 100));
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 700 }}>
              {isVi ? 'Thử nghiệm cắt Log rác khỏi Context Window (64k):' : 'Toggle Raw Log Bloat inside 64k Context Window:'}
            </span>
            <button
              type="button"
              className={`btn btn-sm ${bloatLogsOn ? 'btn-outline' : 'btn-primary'}`}
              onClick={() => setBloatLogsOn((v) => !v)}
            >
              {bloatLogsOn
                ? isVi ? 'Cắt 5.000 dòng Log rác (-42k tok)' : 'Prune 5,000 Raw Log Lines (-42k)'
                : isVi ? 'Bật lại Log rác (+42k tok)' : 'Simulate Raw Log Bloat (+42k)'}
            </button>
          </div>
          <div className="progress-track" style={{ height: 14, background: '#e2e8f0' }}>
            <div
              className="progress-fill"
              style={{
                width: `${pct}%`,
                background: bloatLogsOn ? '#d97706' : '#0d9488',
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }} className="mono">
            <span>
              System + Spec + Code: <strong>6.4k tok</strong> {bloatLogsOn ? '+ Noise: 42k tok' : ''}
            </span>
            <strong style={{ color: bloatLogsOn ? '#b45309' : '#0f766e' }}>
              {pct}% ({Math.round(totalUsed / 1000)}k / 64k)
            </strong>
          </div>
        </div>
      );
    }

    if (demoType === 'ui_hierarchy_compare') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${!uiCleanMode ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setUiCleanMode(false)}
            >
              {isVi ? 'Bản Lỗi (Thiếu phân cấp)' : 'Flawed Layout'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${uiCleanMode ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setUiCleanMode(true)}
            >
              {isVi ? 'Bản Chuẩn (Phân cấp rõ)' : 'Structured Hierarchy'}
            </button>
          </div>
          {!uiCleanMode ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 6, padding: 10, borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca' }}>
              <div style={{ background: '#fee2e2', padding: 6, borderRadius: 6, fontSize: 10 }}>
                <div style={{ fontWeight: 700 }}>BIG SIDEBAR (43%)</div>
                <div>Menu A / Menu B / Menu C / Menu D / Settings / Logs / Legacy</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                  {['Action 1', 'Action 2', 'Action 3', 'Save', 'Delete'].map((b) => (
                    <span key={b} style={{ fontSize: 9.5, background: '#dc2626', color: '#fff', padding: '2px 5px', borderRadius: 3 }}>
                      {b}
                    </span>
                  ))}
                </div>
                <div style={{ fontSize: 9.5, color: '#991b1b' }}>
                  Rev: $1,240 (buried 9.5px KPI • low contrast • uneven spacing)
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '88px 1fr', gap: 10, padding: 10, borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
              <div style={{ background: '#fff', padding: 6, borderRadius: 6, fontSize: 10.5, border: '1px solid #d1fae5' }}>
                <div style={{ fontWeight: 700, color: '#065f46' }}>Nav</div>
                <div>Overview</div>
                <div>Projects</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 10, color: '#475569' }}>{isVi ? 'Doanh thu ròng' : 'Net Revenue'}</div>
                    <strong style={{ fontSize: 16, color: '#0f172a' }} className="mono">$1,240 / mo</strong>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, background: '#0d9488', color: '#fff', padding: '5px 10px', borderRadius: 6 }}>
                    {isVi ? 'Phát hành v1.1' : 'Launch v1.1'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (demoType === 'responsive_breakpoints') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${!mobileViewport ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setMobileViewport(false)}
            >
              Desktop 1280px
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mobileViewport ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setMobileViewport(true)}
            >
              Mobile 390px
            </button>
          </div>
          <div
            style={{
              width: mobileViewport ? 240 : '100%',
              margin: '0 auto',
              padding: 8,
              borderRadius: 8,
              background: 'var(--surface-secondary)',
              border: '1.5px solid var(--border-soft)',
              transition: 'width 180ms ease',
            }}
          >
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
              {['Acct #1', 'Acct #2', 'Acct #3', 'Acct #4'].map((a, idx) => (
                <span
                  key={a}
                  style={{
                    flex: '0 0 auto',
                    padding: '6px 10px',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    background: idx === 0 ? 'var(--action-primary-soft)' : 'var(--surface-elevated)',
                    border: idx === 0 ? '1px solid var(--action-primary-border)' : '1px solid var(--border-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {a}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 6, padding: 6, borderRadius: 6, background: 'var(--surface-panel)', color: 'var(--text-secondary)', fontSize: 11 }}>
              {mobileViewport
                ? isVi
                  ? '390px: Thẻ chi tiết xếp full chiều rộng dễ đọc, chip giữ nguyên 1 hàng cuộn ngang!'
                  : '390px: Detail pane spans full width cleanly while account chips stay single-row scrollable.'
                : isVi
                ? '1280px: Đủ không gian cho dải Account ngang + bảng Model gọn đẹp.'
                : '1280px: Spacious horizontal selector bars without crowding.'}
            </div>
          </div>
        </div>
      );
    }

    if (demoType === 'business_funnel_breakeven') {
      const conv = monthlyPriceDemo <= 10 ? 0.045 : monthlyPriceDemo <= 20 ? 0.032 : 0.008;
      const visitors = 2000;
      const customers = Math.round(visitors * conv);
      const tokenCostPerCustomer = 2.5;
      const monthlyProfit = Math.round(customers * (monthlyPriceDemo - tokenCostPerCustomer));
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 700 }}>
              {isVi ? 'Thử chỉnh Giá Thuê bao/tháng (Biến phí AI = $2.50/khách):' : 'Adjust Monthly Price ($2.50/user AI variable cost):'}
            </span>
            <div style={{ display: 'flex', gap: 5 }}>
              {[5, 12, 29, 79].map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`btn btn-sm ${monthlyPriceDemo === p ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '2px 8px', fontSize: 11 }}
                  onClick={() => setMonthlyPriceDemo(p)}
                >
                  ${p}/mo
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            <div className="inset-panel" style={{ padding: '6px 8px', fontSize: 11 }}>
              <div>{isVi ? 'Khách trả phí' : 'Paying Users'}</div>
              <strong className="mono">{customers} / 2k vis</strong>
            </div>
            <div className="inset-panel" style={{ padding: '6px 8px', fontSize: 11 }}>
              <div>{isVi ? 'Biên lãi / khách' : 'Margin / User'}</div>
              <strong className="mono">${(monthlyPriceDemo - tokenCostPerCustomer).toFixed(2)}</strong>
            </div>
            <div className="inset-panel" style={{ padding: '6px 8px', fontSize: 11 }}>
              <div>{isVi ? 'Lãi gộp tháng' : 'Monthly Gross'}</div>
              <strong className="mono" style={{ color: monthlyProfit >= 500 ? '#0f766e' : '#b45309' }}>
                ${monthlyProfit}
              </strong>
            </div>
          </div>
        </div>
      );
    }

    if (demoType === 'load_balancing') {
      const shareHealthy = serverCHealthy ? '33%' : '50%';
      const shareC = serverCHealthy ? '34%' : '0%';
      return (
        <div
          data-testid="interactive-load-balancing-demo"
          style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 700 }}>
              {isVi
                ? 'Mô phỏng Load Balancer & Health Check:'
                : 'Interactive Load Balancer & Health Check Failover:'}
            </span>
            <button
              type="button"
              data-testid="toggle-server-c-btn"
              className={`btn btn-sm ${serverCHealthy ? 'btn-outline' : 'btn-primary'}`}
              style={{ fontSize: 11 }}
              onClick={() => setServerCHealthy((h) => !h)}
            >
              {serverCHealthy
                ? isVi
                  ? 'Mô phỏng Server C sập (Simulate Outage)'
                  : 'Simulate Server C Outage'
                : isVi
                ? 'Khôi phục Server C (Recover Node)'
                : 'Recover Server C'}
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1.2fr', gap: 8, alignItems: 'center' }}>
            <div className="inset-panel" style={{ padding: 8, textAlign: 'center' }}>
              <div style={{ fontSize: 11.5, fontWeight: 800 }}>Clients (1,200 req/s)</div>
              <div style={{ fontSize: 10.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                {isVi ? 'Gửi tới VIP Endpoint' : 'Hits Load Balancer VIP'}
              </div>
            </div>
            <div
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                background: '#0f172a',
                color: '#5eead4',
                textAlign: 'center',
                fontSize: 11,
                fontWeight: 800,
                border: '1px solid #0d9488',
              }}
            >
              LOAD BALANCER
              <div style={{ fontSize: 9.5, color: '#cbd5e1', fontWeight: 500, marginTop: 2 }}>
                {serverCHealthy ? '3/3 Healthy' : '2/3 Healthy (Failover)'}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {[
                { name: 'Server A', share: shareHealthy, healthy: true },
                { name: 'Server B', share: shareHealthy, healthy: true },
                { name: 'Server C', share: shareC, healthy: serverCHealthy },
              ].map((srv) => (
                <div
                  key={srv.name}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '4px 8px',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    background: srv.healthy ? '#dcfce7' : '#fee2e2',
                    border: `1px solid ${srv.healthy ? '#86efac' : '#fca5a5'}`,
                    color: srv.healthy ? '#166534' : '#991b1b',
                  }}
                >
                  <span>{srv.name}</span>
                  <span className="mono">
                    {srv.healthy ? `200 OK • ${srv.share}` : '503 DOWN • 0%'}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <img
            src="./academy/plates/load_balancer_datacenter.png"
            alt={isVi ? 'Sơ đồ Load Balancer Data Center' : 'Load Balancer Architecture Reference'}
            style={{ width: '100%', maxHeight: 168, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-soft)' }}
          />
        </div>
      );
    }

    // Default animated step sequence visualization (RAG / Workflow / HTTP / DB / MVP / Provider Billing)
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        {steps.map((st, idx) => {
          const active = idx === stepIdx;
          const passed = idx < stepIdx;
          return (
            <button
              key={st.titleEn}
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx(idx);
              }}
              style={{
                flex: '1 1 130px',
                padding: '8px 10px',
                borderRadius: 8,
                textAlign: 'left',
                cursor: 'pointer',
                border: active
                  ? '2px solid var(--teal-dark)'
                  : passed
                  ? '1px solid #99f6e4'
                  : '1px solid var(--border-soft)',
                background: active ? '#f0fdfa' : passed ? '#f8fafc' : '#fff',
                transition: 'all 150ms ease',
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 800, color: active ? '#0f766e' : 'var(--ink-primary)' }}>
                {isVi ? st.titleVi : st.titleEn}
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--ink-secondary)', marginTop: 2, lineHeight: 1.35 }}>
                {isVi ? st.captionVi : st.captionEn}
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="card"
      style={{
        padding: 12,
        background: '#fafaf9',
        border: '1px solid var(--border-soft)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {/* Controls Bar: Play / Pause / Replay / Prev / Next / Captions / Transcript */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            aria-label={playing ? (isVi ? 'Tạm dừng' : 'Pause') : isVi ? 'Phát minh họa' : 'Play'}
            onClick={() => {
              if (!playing && stepIdx >= steps.length - 1) setStepIdx(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? <Pause size={12} /> : <Play size={12} />}
            {playing ? (isVi ? 'Tạm dừng' : 'Pause') : isVi ? 'Phát hoạt ảnh' : 'Play'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            aria-label={isVi ? 'Xem lại' : 'Replay'}
            onClick={() => {
              setStepIdx(0);
              setPlaying(true);
            }}
          >
            <RotateCcw size={12} />
            {isVi ? 'Xem lại' : 'Replay'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            disabled={stepIdx <= 0}
            aria-label="Previous visual step"
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.max(0, s - 1));
            }}
          >
            <ChevronLeft size={12} />
          </button>
          <span className="mono" style={{ fontSize: 11, fontWeight: 700 }}>
            {stepIdx + 1}/{steps.length}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            disabled={stepIdx >= steps.length - 1}
            aria-label="Next visual step"
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.min(steps.length - 1, s + 1));
            }}
          >
            <ChevronRight size={12} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
          <button
            type="button"
            className={`btn btn-sm ${showCaptions ? 'btn-secondary' : 'btn-outline'}`}
            style={{ fontSize: 11 }}
            onClick={() => setShowCaptions((c) => !c)}
          >
            <Subtitles size={12} />
            {isVi ? 'Phụ đề' : 'Captions'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${showTranscript ? 'btn-secondary' : 'btn-outline'}`}
            style={{ fontSize: 11 }}
            onClick={() => setShowTranscript((t) => !t)}
          >
            <FileText size={12} />
            {isVi ? 'Bản chép lời' : 'Transcript'}
          </button>
        </div>
      </div>

      {/* Interactive Stage */}
      {renderInteractiveCanvas()}

      {/* Captions */}
      {showCaptions && (
        <div
          style={{
            padding: '8px 11px',
            borderRadius: 8,
            background: 'var(--surface-secondary)',
            border: '1px solid var(--border-soft)',
            color: 'var(--text-primary)',
            fontSize: 12,
            lineHeight: 1.45,
          }}
        >
          <strong>{isVi ? currentStep.titleVi : currentStep.titleEn}:</strong>{' '}
          {isVi ? currentStep.captionVi : currentStep.captionEn}
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
            {isVi ? captionVi : captionEn}
          </div>
        </div>
      )}

      {/* Full Text Alternative / Transcript (Always accessible offline) */}
      {showTranscript && (
        <div
          style={{
            padding: '8px 11px',
            borderRadius: 8,
            background: 'var(--surface-input)',
            border: '1px solid var(--border-soft)',
            fontSize: 11.5,
            lineHeight: 1.5,
            color: 'var(--text-secondary)',
          }}
        >
          <strong style={{ color: 'var(--text-primary)' }}>{isVi ? 'Giải thích bằng văn bản (Offline):' : 'Offline Text Transcript:'}</strong>{' '}
          {isVi ? transcriptVi : transcriptEn}
        </div>
      )}

      {/* Attributed Reputable External Resources + Offline Safety */}
      {externalReferences.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, borderTop: '1px dashed var(--border-soft)', paddingTop: 6 }}>
          {externalReferences.map((ref) => (
            <div
              key={ref.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
                fontSize: 11,
                color: 'var(--ink-secondary)',
              }}
            >
              <div>
                <ShieldCheck size={11} style={{ verticalAlign: 'middle', marginRight: 4, color: '#0d9488' }} />
                <strong>{isVi ? ref.titleVi : ref.titleEn}</strong> • {ref.creatorOrPublisher} ({ref.dateReviewed})
                <span style={{ display: 'block', fontSize: 10.5, color: 'var(--ink-muted)' }}>
                  {ref.licenseOrUsageNote} • {isVi ? ref.offlineFallbackNoteVi : ref.offlineFallbackNoteEn}
                </span>
              </div>
              <a
                href={ref.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm btn-outline"
                style={{ fontSize: 10.5, padding: '2px 7px', textDecoration: 'none' }}
              >
                <ExternalLink size={11} />
                {isVi ? 'Nguồn tham khảo' : 'Reference'}
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
