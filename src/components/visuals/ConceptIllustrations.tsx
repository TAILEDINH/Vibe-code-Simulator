import { UpgradeId } from '../../types/game';
import { Locale } from '../../i18n/types';

export type ConceptKey =
  | 'llm_core'
  | 'tokens'
  | 'context_window'
  | 'prompt_blueprint'
  | 'provider_vs_model'
  | 'accounts_quota'
  | 'api_link'
  | 'agents_tools'
  | 'memory_archive'
  | 'orchestration'
  | 'router_node'
  | 'load_balancing'
  | 'hitl_gate'
  | 'qa_station'
  | 'agi_frontier';

export interface ConceptVisualMeta {
  key: ConceptKey;
  titleVi: string;
  titleEn: string;
  taglineVi: string;
  taglineEn: string;
}

export const CONCEPT_VISUAL_LIBRARY: ConceptVisualMeta[] = [
  {
    key: 'llm_core',
    titleVi: 'LLM / Lõi Mô hình AI',
    titleEn: 'LLM Processing Core',
    taglineVi: 'Mỗi dòng mô hình là một bộ xử lý chuyên biệt (Coding, Reasoning, Vision), không phải mọi AI đều giống nhau.',
    taglineEn: 'Specialized computational cores tailored for Coding, Reasoning, Speed, or Multimodal tasks.',
  },
  {
    key: 'tokens',
    titleVi: 'Tokens (Đơn vị Dữ liệu)',
    titleEn: 'Tokens (Data Units)',
    taglineVi: 'Prompt đầu vào và câu trả lời đầu ra đều được chia thành các gói Token chảy qua lõi xử lý.',
    taglineEn: 'Requests break into input tokens entering the model and output tokens flowing back.',
  },
  {
    key: 'context_window',
    titleVi: 'Context Window (Sức chứa Ngữ cảnh)',
    titleEn: 'Context Window',
    taglineVi: 'Khay bộ nhớ làm việc có giới hạn; nhồi quá nhiều tài liệu sẽ làm tràn thông tin cũ.',
    taglineEn: 'A bounded working workspace; exceeding capacity causes overflow or eviction.',
  },
  {
    key: 'prompt_blueprint',
    titleVi: 'Prompt Engineering',
    titleEn: 'Prompt Engineering',
    taglineVi: 'Bản thiết kế chỉ dẫn rõ ràng giúp mô hình giảm lỗi ngay từ lượt gọi đầu tiên.',
    taglineEn: 'Clear instruction blueprints directly improve output quality and reduce rework.',
  },
  {
    key: 'provider_vs_model',
    titleVi: 'Provider vs Model',
    titleEn: 'Provider vs Model',
    taglineVi: 'Provider là nhà cung cấp dịch vụ; Model là từng năng lực AI cụ thể bên trong gói của Provider đó.',
    taglineEn: 'Providers operate accounts & plans; Models are specific engines unlocked inside each plan.',
  },
  {
    key: 'accounts_quota',
    titleVi: 'Tài khoản & Hồ Quota 5h/Tuần',
    titleEn: 'Accounts & Quota Reservoirs',
    taglineVi: 'Mỗi tài khoản sở hữu hồ năng lượng 5 giờ & tuần riêng biệt, độc lập với Tiền và Tiến độ.',
    taglineEn: 'Each owned account holds separate 5-hour and weekly token pools independent of cash or clock.',
  },
  {
    key: 'api_link',
    titleVi: 'Kết nối API',
    titleEn: 'API Connection Link',
    taglineVi: 'Cổng giao tiếp truyền yêu cầu từ Studio tới đúng tài khoản và điểm cuối mô hình.',
    taglineEn: 'Standardized port bridging studio workflows to external provider endpoints.',
  },
  {
    key: 'agents_tools',
    titleVi: 'Agents & Bộ Công cụ',
    titleEn: 'Agents & Tools',
    taglineVi: 'Agent là nhân sự chuyên trách biết dùng công cụ (Search, Terminal, QA Runner) để hoàn thành mục tiêu.',
    taglineEn: 'Specialized AI workers equipped with real tools to research, code, and inspect builds.',
  },
  {
    key: 'memory_archive',
    titleVi: 'Memory & Knowledge Base',
    titleEn: 'Memory & Knowledge Base',
    taglineVi: 'Kho lưu trữ tài liệu, quyết định thiết kế và bài học giúp dự án không bị mất ngữ cảnh.',
    taglineEn: 'Structured studio archive retaining specs, context, and technical decisions.',
  },
  {
    key: 'orchestration',
    titleVi: 'Điều phối Quy trình (Orchestration)',
    titleEn: 'Agent Orchestration',
    taglineVi: 'Nối các bước tuần tự và phân nhánh song song cho nhiều Sub-Agent để rút ngắn thời gian build.',
    taglineEn: 'Connecting sequential dependencies and parallel sub-agent execution lanes.',
  },
  {
    key: 'router_node',
    titleVi: 'AI Router (Nút Định tuyến)',
    titleEn: 'AI Routing Hub',
    taglineVi: 'Trạm trung tâm điều hướng request qua tài khoản còn Quota thay vì dừng dự án thủ công.',
    taglineEn: 'Central routing switch automatically redirecting requests across eligible accounts.',
  },
  {
    key: 'load_balancing',
    titleVi: 'Cân bằng Tải & Health Checks',
    titleEn: 'Load Balancing & Failover',
    taglineVi: 'Load Balancer kiểm tra nhịp tim server (Health Check) và tự chuyển traffic khỏi node lỗi.',
    taglineEn: 'Load Balancers probe server health checks and automatically route traffic past downed nodes.',
  },
  {
    key: 'hitl_gate',
    titleVi: 'Human-in-the-Loop (HITL)',
    titleEn: 'Human Approval Gates',
    taglineVi: 'Điểm chốt kiểm tra nơi con người duyệt Yêu cầu, Thiết kế hoặc QA trước khi bước tiếp.',
    taglineEn: 'Visible quality checkpoints requiring founder judgment before advancing stages.',
  },
  {
    key: 'qa_station',
    titleVi: 'Kiểm thử & Đánh giá (QA/Eval)',
    titleEn: 'QA & Evaluation Bench',
    taglineVi: 'Trạm kiểm tra sản phẩm bắt bug trước khi phát hành; bỏ qua QA làm tăng rủi ro lỗi thực tế.',
    taglineEn: 'Dedicated evaluation bench catching defects prior to launch.',
  },
  {
    key: 'agi_frontier',
    titleVi: 'Nghiên cứu AGI (Biên giới Tương lai)',
    titleEn: 'AGI Frontier Research',
    taglineVi: 'Khái niệm nghiên cứu tổng quát dài hạn — khác hoàn toàn việc chạy nhiều Agent công việc cùng lúc.',
    taglineEn: 'Distinct theoretical frontier research — NOT simply orchestrating many narrow agents.',
  },
];

function renderConceptSvg(key: ConceptKey) {
  switch (key) {
    case 'llm_core':
      return (
        <>
          <path d="M18 55H56M144 55H182" stroke="#55aeb5" strokeWidth="2.4" strokeDasharray="4 3" />
          <polygon points="100,18 136,36 136,74 100,92 64,74 64,36" fill="#e2f2f4" stroke="#347d83" strokeWidth="2.2" />
          <circle cx="100" cy="55" r="14" fill="#333d4b" />
          <circle cx="100" cy="55" r="5" fill="#f2bf7d" />
          <circle cx="32" cy="55" r="4" fill="#e7a45b" />
          <circle cx="168" cy="55" r="4" fill="#347d83" />
        </>
      );
    case 'tokens':
      return (
        <>
          <rect x="10" y="14" width="180" height="24" rx="5" fill="#fff" stroke="#cbd5e1" strokeWidth="1.4" />
          <text x="18" y="29" fontSize="9.5" fontWeight="700" fill="#334155">Input: &quot;Build RAG API!&quot;</text>
          <path d="M100 39V48" stroke="#0d9488" strokeWidth="2" />
          <rect x="12" y="50" width="40" height="22" rx="5" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.4" />
          <text x="32" y="64" fontSize="8.5" fontWeight="800" fill="#1e40af" textAnchor="middle">Build</text>
          <rect x="57" y="50" width="38" height="22" rx="5" fill="#ede9fe" stroke="#7c3aed" strokeWidth="1.4" />
          <text x="76" y="64" fontSize="8.5" fontWeight="800" fill="#5b21b6" textAnchor="middle">_RAG</text>
          <rect x="100" y="50" width="38" height="22" rx="5" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.4" />
          <text x="119" y="64" fontSize="8.5" fontWeight="800" fill="#166534" textAnchor="middle">_API</text>
          <rect x="143" y="50" width="44" height="22" rx="5" fill="#fef3c7" stroke="#d97706" strokeWidth="1.4" />
          <text x="165" y="64" fontSize="8.5" fontWeight="800" fill="#92400e" textAnchor="middle">!</text>
          <text x="100" y="92" fontSize="8" fontWeight="700" fill="#475569" textAnchor="middle">4 Tokens -&gt; Context Window + Billing</text>
        </>
      );
    case 'context_window':
      return (
        <>
          <rect x="24" y="20" width="112" height="70" rx="9" fill="#fcfaf5" stroke="#333d4b" strokeWidth="2" />
          <rect x="32" y="28" width="46" height="16" rx="4" fill="#e2f2f4" stroke="#347d83" strokeWidth="1.4" />
          <rect x="82" y="28" width="46" height="16" rx="4" fill="#fbf0e1" stroke="#a66926" strokeWidth="1.4" />
          <rect x="32" y="49" width="70" height="16" rx="4" fill="#e4ebe9" stroke="#4f635e" strokeWidth="1.4" />
          <rect x="32" y="70" width="96" height="12" rx="4" stroke="#c3b7a3" strokeDasharray="3 3" strokeWidth="1.4" />
          <rect x="148" y="40" width="34" height="28" rx="7" fill="#fbe9e7" stroke="#c44536" strokeWidth="1.8" />
          <path d="M136 54H148" stroke="#c44536" strokeWidth="2" />
        </>
      );
    case 'prompt_blueprint':
      return (
        <>
          <rect x="28" y="22" width="64" height="66" rx="8" fill="#e6effc" stroke="#2457a6" strokeWidth="2" />
          <line x1="38" y1="36" x2="80" y2="36" stroke="#2457a6" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="48" x2="76" y2="48" stroke="#55aeb5" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="60" x2="70" y2="60" stroke="#e7a45b" strokeWidth="2" strokeLinecap="round" />
          <path d="M98 55H122" stroke="#347d83" strokeWidth="2.2" />
          <polygon points="154,28 176,55 154,82 132,55" fill="#e2f2f4" stroke="#347d83" strokeWidth="2" />
        </>
      );
    case 'provider_vs_model':
      return (
        <>
          <rect x="22" y="22" width="58" height="66" rx="9" fill="#fbf0e1" stroke="#a66926" strokeWidth="2" />
          <rect x="30" y="34" width="42" height="12" rx="4" fill="#fcfaf5" stroke="#a66926" strokeWidth="1.3" />
          <rect x="30" y="52" width="42" height="12" rx="4" fill="#fcfaf5" stroke="#a66926" strokeWidth="1.3" />
          <path d="M80 40H116M80 58H116" stroke="#55aeb5" strokeWidth="2" />
          <circle cx="144" cy="39" r="15" fill="#e2f2f4" stroke="#347d83" strokeWidth="2" />
          <circle cx="144" cy="72" r="15" fill="#e4ebe9" stroke="#4f635e" strokeWidth="2" />
        </>
      );
    case 'accounts_quota':
      return (
        <>
          <rect x="26" y="24" width="66" height="62" rx="9" fill="#e2f2f4" stroke="#347d83" strokeWidth="2" />
          <rect x="36" y="38" width="46" height="10" rx="5" fill="#347d83" />
          <rect x="36" y="56" width="32" height="10" rx="5" fill="#e7a45b" />
          <rect x="108" y="24" width="66" height="62" rx="9" fill="#fbf0e1" stroke="#a66926" strokeWidth="2" />
          <rect x="118" y="38" width="46" height="10" rx="5" fill="#a66926" />
          <rect x="118" y="56" width="12" height="10" rx="5" fill="#c44536" />
        </>
      );
    case 'api_link':
      return (
        <>
          <rect x="22" y="35" width="44" height="40" rx="8" fill="#fcfaf5" stroke="#333d4b" strokeWidth="2" />
          <rect x="134" y="35" width="44" height="40" rx="8" fill="#e2f2f4" stroke="#347d83" strokeWidth="2" />
          <line x1="66" y1="55" x2="92" y2="55" stroke="#333d4b" strokeWidth="3" />
          <line x1="108" y1="55" x2="134" y2="55" stroke="#347d83" strokeWidth="3" />
          <circle cx="100" cy="55" r="8" fill="#e7a45b" stroke="#333d4b" strokeWidth="2" />
        </>
      );
    case 'agents_tools':
      return (
        <>
          <rect x="12" y="28" width="56" height="52" rx="7" fill="#0f172a" stroke="#0d9488" strokeWidth="1.8" />
          <text x="40" y="49" fontSize="9" fontWeight="800" fill="#5eead4" textAnchor="middle">AI AGENT</text>
          <text x="40" y="63" fontSize="7.5" fill="#cbd5e1" textAnchor="middle">Plan -&gt; Act</text>
          <path d="M68 42H106M68 56H106M68 70H106" stroke="#d97706" strokeWidth="1.8" />
          <rect x="108" y="20" width="80" height="18" rx="4" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.4" />
          <text x="148" y="32" fontSize="8" fontWeight="800" fill="#1e40af" textAnchor="middle">Web / Docs Search</text>
          <rect x="108" y="45" width="80" height="18" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1.4" />
          <text x="148" y="57" fontSize="8" fontWeight="800" fill="#92400e" textAnchor="middle">Terminal / Code Exec</text>
          <rect x="108" y="70" width="80" height="18" rx="4" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.4" />
          <text x="148" y="82" fontSize="8" fontWeight="800" fill="#166534" textAnchor="middle">QA Test Runner</text>
        </>
      );
    case 'memory_archive':
      return (
        <>
          <rect x="10" y="22" width="48" height="44" rx="5" fill="#fff" stroke="#64748b" strokeWidth="1.6" />
          <text x="34" y="41" fontSize="8" fontWeight="800" fill="#334155" textAnchor="middle">Docs</text>
          <text x="34" y="53" fontSize="7.5" fill="#64748b" textAnchor="middle">Chunks</text>
          <path d="M58 44H74" stroke="#0d9488" strokeWidth="2" />
          <rect x="74" y="18" width="52" height="54" rx="6" fill="#e2f2f4" stroke="#0d9488" strokeWidth="1.8" />
          <text x="100" y="40" fontSize="8.5" fontWeight="800" fill="#0f766e" textAnchor="middle">Vector</text>
          <text x="100" y="53" fontSize="8.5" fontWeight="800" fill="#0f766e" textAnchor="middle">Index</text>
          <path d="M126 44H142" stroke="#0d9488" strokeWidth="2" />
          <rect x="142" y="22" width="48" height="44" rx="5" fill="#fef3c7" stroke="#d97706" strokeWidth="1.6" />
          <text x="166" y="41" fontSize="8" fontWeight="800" fill="#92400e" textAnchor="middle">Prompt</text>
          <text x="166" y="53" fontSize="7.5" fill="#b45309" textAnchor="middle">Grounded</text>
          <text x="100" y="92" fontSize="7.8" fontWeight="700" fill="#475569" textAnchor="middle">Retrieve Relevant Context -&gt; Reduce Hallucination</text>
        </>
      );
    case 'orchestration':
      return (
        <>
          <rect x="20" y="43" width="32" height="24" rx="6" fill="#e4ebe9" stroke="#4f635e" strokeWidth="1.8" />
          <path d="M52 55L82 32M52 55L82 78" stroke="#55aeb5" strokeWidth="2" />
          <rect x="82" y="20" width="36" height="22" rx="6" fill="#e2f2f4" stroke="#347d83" strokeWidth="1.8" />
          <rect x="82" y="68" width="36" height="22" rx="6" fill="#fbf0e1" stroke="#a66926" strokeWidth="1.8" />
          <path d="M118 32L148 55M118 78L148 55" stroke="#55aeb5" strokeWidth="2" />
          <rect x="148" y="43" width="32" height="24" rx="6" fill="#347d83" />
        </>
      );
    case 'router_node':
    case 'load_balancing':
      return (
        <>
          <rect x="8" y="34" width="42" height="36" rx="5" fill="#fff" stroke="#334155" strokeWidth="1.6" />
          <text x="29" y="50" fontSize="8" fontWeight="800" fill="#0f172a" textAnchor="middle">Clients</text>
          <text x="29" y="61" fontSize="7" fill="#64748b" textAnchor="middle">Traffic</text>
          <path d="M50 52H68" stroke="#0d9488" strokeWidth="2.2" />
          <rect x="68" y="26" width="48" height="52" rx="6" fill="#0f172a" stroke="#0d9488" strokeWidth="2" />
          <text x="92" y="47" fontSize="8" fontWeight="800" fill="#5eead4" textAnchor="middle">LOAD</text>
          <text x="92" y="59" fontSize="7.5" fontWeight="700" fill="#e2e8f0" textAnchor="middle">BALANCER</text>
          <path d="M116 40L138 24M116 52L138 52M116 64L138 80" stroke="#0d9488" strokeWidth="1.8" />
          <rect x="138" y="13" width="52" height="20" rx="4" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.5" />
          <text x="164" y="26" fontSize="7.5" fontWeight="800" fill="#166534" textAnchor="middle">Node A: UP</text>
          <rect x="138" y="42" width="52" height="20" rx="4" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.5" />
          <text x="164" y="55" fontSize="7.5" fontWeight="800" fill="#166534" textAnchor="middle">Node B: UP</text>
          <rect x="138" y="71" width="52" height="20" rx="4" fill="#fee2e2" stroke="#dc2626" strokeWidth="1.5" />
          <text x="164" y="84" fontSize="7.5" fontWeight="800" fill="#991b1b" textAnchor="middle">Node C: 0%</text>
        </>
      );
    case 'hitl_gate':
      return (
        <>
          <line x1="20" y1="55" x2="76" y2="55" stroke="#55aeb5" strokeWidth="2.4" />
          <polygon points="100,24 128,55 100,86 72,55" fill="#fbf0e1" stroke="#a66926" strokeWidth="2.4" />
          <path d="M92 55L98 61L110 48" stroke="#347d83" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="128" y1="55" x2="180" y2="55" stroke="#347d83" strokeWidth="2.4" />
        </>
      );
    case 'qa_station':
      return (
        <>
          <rect x="16" y="16" width="168" height="78" rx="8" fill="#ffffff" stroke="#334155" strokeWidth="1.8" />
          <rect x="24" y="24" width="66" height="44" rx="4" fill="#0f172a" stroke="#0d9488" strokeWidth="1.5" />
          <text x="57" y="42" fontSize="8" fontWeight="800" fill="#5eead4" textAnchor="middle">QA TEST</text>
          <text x="57" y="54" fontSize="7.5" fill="#cbd5e1" textAnchor="middle">Desktop + Mob</text>
          <rect x="98" y="24" width="78" height="18" rx="4" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.3" />
          <text x="137" y="36" fontSize="7.5" fontWeight="800" fill="#166534" textAnchor="middle">PASS: Unit Suite</text>
          <rect x="98" y="48" width="78" height="18" rx="4" fill="#fee2e2" stroke="#dc2626" strokeWidth="1.3" />
          <text x="137" y="60" fontSize="7.5" fontWeight="800" fill="#991b1b" textAnchor="middle">FAIL: Edge Bug</text>
          <text x="100" y="84" fontSize="7.5" fontWeight="700" fill="#475569" textAnchor="middle">Reproduce -&gt; Patch -&gt; Regression Check</text>
        </>
      );
    case 'agi_frontier':
    default:
      return (
        <>
          <circle cx="100" cy="55" r="34" stroke="#347d83" strokeWidth="1.8" strokeDasharray="5 4" />
          <circle cx="100" cy="55" r="22" stroke="#e7a45b" strokeWidth="1.8" />
          <polygon points="100,24 106,45 127,51 106,57 100,78 94,57 73,51 94,45" fill="#e2f2f4" stroke="#333d4b" strokeWidth="2" />
        </>
      );
  }
}

export function ConceptIllustration({
  conceptKey,
  width = 200,
  height = 110,
}: {
  conceptKey: ConceptKey;
  width?: number;
  height?: number;
}) {
  return (
    <svg
      width="100%"
      viewBox="0 0 200 110"
      style={{ maxWidth: width, height: 'auto', aspectRatio: `${width}/${height}`, display: 'block', borderRadius: 10, background: '#f6f2ea' }}
      fill="none"
    >
      {renderConceptSvg(conceptKey)}
    </svg>
  );
}

/** Visual cozy-isometric upgrade preview showing how each upgrade changes the workspace. */
export function UpgradePreviewIllustration({
  upgradeId,
  locale,
}: {
  upgradeId: UpgradeId;
  locale: Locale;
}) {
  const isVi = locale === 'vi';
  return (
    <svg
      width="100%"
      viewBox="0 0 220 92"
      style={{ borderRadius: 10, background: '#f6f2ea', border: '1px solid var(--border-soft)', display: 'block' }}
      fill="none"
    >
      {/* Cozy studio floor tile backdrop */}
      <polygon points="110,12 204,46 110,80 16,46" fill="#ebe4d7" stroke="#d7cebe" strokeWidth="1.4" />
      {upgradeId === 'dual_monitors' && (
        <>
          <rect x="64" y="34" width="92" height="16" rx="3" fill="#c99c6e" />
          <rect x="74" y="16" width="32" height="22" rx="3" fill="#26313d" stroke="#55aeb5" strokeWidth="1.8" />
          <rect x="112" y="16" width="32" height="22" rx="3" fill="#26313d" stroke="#e7a45b" strokeWidth="1.8" />
        </>
      )}
      {upgradeId === 'learning_corner' && (
        <>
          <rect x="62" y="20" width="42" height="44" rx="4" fill="#8e6644" />
          <rect x="68" y="27" width="12" height="10" fill="#55aeb5" />
          <rect x="84" y="27" width="12" height="10" fill="#e7a45b" />
          <circle cx="136" cy="50" r="14" fill="#c99c6e" />
          <rect x="129" y="34" width="14" height="14" rx="3" fill="#333d4b" />
        </>
      )}
      {upgradeId === 'qa_sandbox' && (
        <>
          <rect x="70" y="38" width="80" height="18" rx="4" fill="#c99c6e" />
          <rect x="82" y="18" width="28" height="22" rx="3" fill="#e2f2f4" stroke="#347d83" strokeWidth="2" />
          <path d="M90 29L95 34L103 24" stroke="#347d83" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="118" y="26" width="20" height="15" rx="3" fill="#fcfaf5" stroke="#333d4b" strokeWidth="1.6" />
        </>
      )}
      {upgradeId === 'prompt_playbook' && (
        <>
          <rect x="78" y="24" width="64" height="42" rx="5" fill="#fbf0e1" stroke="#a66926" strokeWidth="2" />
          <rect x="86" y="32" width="48" height="8" rx="2" fill="#e7a45b" />
          <rect x="86" y="44" width="36" height="8" rx="2" fill="#55aeb5" />
        </>
      )}
      {upgradeId === 'cloud_autoscaler' && (
        <>
          <rect x="52" y="14" width="48" height="56" rx="4" fill="#1e293b" stroke="#0d9488" strokeWidth="1.6" />
          <rect x="58" y="20" width="36" height="8" rx="2" fill="#0f172a" />
          <circle cx="64" cy="24" r="2" fill="#22c55e" />
          <rect x="58" y="32" width="36" height="8" rx="2" fill="#0f172a" />
          <circle cx="64" cy="36" r="2" fill="#22c55e" />
          <rect x="58" y="44" width="36" height="8" rx="2" fill="#0f172a" />
          <text x="76" y="64" fontSize="7" fontWeight="700" fill="#5eead4" textAnchor="middle">RACK A</text>
          <path d="M100 42H120" stroke="#0d9488" strokeWidth="2" />
          <rect x="120" y="14" width="48" height="56" rx="4" fill="#1e293b" stroke="#2563eb" strokeWidth="1.6" />
          <rect x="126" y="20" width="36" height="8" rx="2" fill="#0f172a" />
          <circle cx="132" cy="24" r="2" fill="#38bdf8" />
          <rect x="126" y="32" width="36" height="8" rx="2" fill="#0f172a" />
          <text x="144" y="64" fontSize="7" fontWeight="700" fill="#93c5fd" textAnchor="middle">RACK B</text>
        </>
      )}
      {upgradeId === 'micro_studio' && (
        <>
          <polygon points="110,16 186,44 110,72 34,44" fill="#f6f2ea" stroke="#347d83" strokeWidth="2" />
          <rect x="72" y="34" width="38" height="18" rx="4" fill="#55aeb5" />
          <rect x="122" y="32" width="26" height="22" rx="4" fill="#c99c6e" />
          <circle cx="156" cy="44" r="9" fill="#5d8d76" />
        </>
      )}
      {(upgradeId === 'ergonomic_workstation' || upgradeId === 'design_system_suite') && (
        <>
          <rect x="54" y="38" width="112" height="14" rx="4" fill="#b48a62" />
          <rect x="66" y="16" width="88" height="20" rx="4" fill="#1e293b" stroke="#7c3aed" strokeWidth="2" />
          <rect x="74" y="21" width="34" height="10" rx="2" fill="#a78bfa" />
          <rect x="114" y="21" width="32" height="10" rx="2" fill="#38bdf8" />
        </>
      )}
      {(upgradeId === 'fiber_gateway' || upgradeId === 'multi_region_mesh' || upgradeId === 'autonomous_compute_cluster') && (
        <>
          <rect x="28" y="28" width="54" height="32" rx="4" fill="#0f172a" stroke="#2563eb" strokeWidth="1.6" />
          <text x="55" y="47" fontSize="7.5" fontWeight="800" fill="#93c5fd" textAnchor="middle">GATEWAY</text>
          <path d="M82 44H100" stroke="#0d9488" strokeWidth="2" />
          <rect x="100" y="20" width="44" height="46" rx="4" fill="#0f172a" stroke="#0d9488" strokeWidth="1.8" />
          <text x="122" y="42" fontSize="7" fontWeight="800" fill="#5eead4" textAnchor="middle">SWITCH</text>
          <text x="122" y="53" fontSize="6.5" fill="#cbd5e1" textAnchor="middle">MESH</text>
          <path d="M144 35H160M144 52H160" stroke="#6366f1" strokeWidth="1.8" />
          <rect x="160" y="24" width="34" height="18" rx="3" fill="#4f46e5" />
          <rect x="160" y="46" width="34" height="18" rx="3" fill="#0d9488" />
        </>
      )}
      {(upgradeId === 'ci_cd_pipeline' || upgradeId === 'dedicated_qa_lab' || upgradeId === 'ai_safety_eval_lab') && (
        <>
          <rect x="34" y="18" width="44" height="44" rx="4" fill="#0f172a" stroke="#0d9488" strokeWidth="1.6" />
          <text x="56" y="38" fontSize="7.5" fontWeight="800" fill="#5eead4" textAnchor="middle">BUILD</text>
          <text x="56" y="49" fontSize="6.5" fill="#cbd5e1" textAnchor="middle">RUNNER</text>
          <path d="M78 40H90" stroke="#2563eb" strokeWidth="2" />
          <rect x="90" y="18" width="44" height="44" rx="4" fill="#0f172a" stroke="#2563eb" strokeWidth="1.6" />
          <text x="112" y="38" fontSize="7.5" fontWeight="800" fill="#93c5fd" textAnchor="middle">QA LAB</text>
          <text x="112" y="49" fontSize="6.5" fill="#cbd5e1" textAnchor="middle">CHECKS</text>
          <path d="M134 40H146" stroke="#16a34a" strokeWidth="2" />
          <rect x="146" y="18" width="44" height="44" rx="4" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.6" />
          <text x="168" y="43" fontSize="8" fontWeight="800" fill="#166534" textAnchor="middle">DEPLOY</text>
        </>
      )}
      {(upgradeId === 'analytics_telemetry' || upgradeId === 'local_inference_rack') && (
        <>
          <rect x="44" y="16" width="132" height="52" rx="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
          <rect x="56" y="42" width="16" height="18" rx="2" fill="#d97706" />
          <rect x="80" y="34" width="16" height="26" rx="2" fill="#0d9488" />
          <rect x="104" y="26" width="16" height="34" rx="2" fill="#2563eb" />
          <rect x="128" y="22" width="36" height="16" rx="2" fill="#1e293b" stroke="#5eead4" strokeWidth="1" />
          <text x="146" y="33" fontSize="7" fontWeight="800" fill="#5eead4" textAnchor="middle">99.9%</text>
        </>
      )}
      <text x="14" y="84" fontSize="9.5" fontWeight="700" fill="#546070">
        {isVi ? 'Xem trước nâng cấp Xưởng' : 'Workspace Visual Preview'}
      </text>
    </svg>
  );
}
