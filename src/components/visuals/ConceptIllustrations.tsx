import { isVietnameseLocale } from '../../i18n/locales';
import { useState } from 'react';
import { UpgradeId } from '../../types/game';
import { Locale } from '../../i18n/types';
import { UPGRADE_VISUAL_ASSETS } from '../../data/upgradeAssets';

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
          <path d="M18 55H56M144 55H182" stroke="#38BDF8" strokeWidth="2.2" strokeDasharray="4 3" />
          <polygon points="100,18 136,36 136,74 100,92 64,74 64,36" fill="#1E2C3A" stroke="#38BDF8" strokeWidth="2" />
          <circle cx="100" cy="55" r="14" fill="#0F172A" stroke="#22C55E" strokeWidth="1.8" />
          <circle cx="100" cy="55" r="5" fill="#4ADE80" />
          <circle cx="32" cy="55" r="4" fill="#F59E0B" />
          <circle cx="168" cy="55" r="4" fill="#38BDF8" />
        </>
      );
    case 'tokens':
      return (
        <>
          <rect x="10" y="14" width="180" height="24" rx="5" fill="#1E293B" stroke="#475569" strokeWidth="1.4" />
          <text x="18" y="29" fontSize="9.5" fontWeight="700" fill="#E2E8F0">Input: &quot;Build RAG API!&quot;</text>
          <path d="M100 39V48" stroke="#38BDF8" strokeWidth="2" />
          <rect x="12" y="50" width="40" height="22" rx="5" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="1.4" />
          <text x="32" y="64" fontSize="8.5" fontWeight="800" fill="#BAE6FD" textAnchor="middle">Build</text>
          <rect x="57" y="50" width="38" height="22" rx="5" fill="#2E1065" stroke="#A78BFA" strokeWidth="1.4" />
          <text x="76" y="64" fontSize="8.5" fontWeight="800" fill="#DDD6FE" textAnchor="middle">_RAG</text>
          <rect x="100" y="50" width="38" height="22" rx="5" fill="#14532D" stroke="#22C55E" strokeWidth="1.4" />
          <text x="119" y="64" fontSize="8.5" fontWeight="800" fill="#BBF7D0" textAnchor="middle">_API</text>
          <rect x="143" y="50" width="44" height="22" rx="5" fill="#451A03" stroke="#F59E0B" strokeWidth="1.4" />
          <text x="165" y="64" fontSize="8.5" fontWeight="800" fill="#FDE68A" textAnchor="middle">!</text>
          <text x="100" y="92" fontSize="8" fontWeight="700" fill="#94A3B8" textAnchor="middle">4 Tokens -&gt; Context Window + Billing</text>
        </>
      );
    case 'context_window':
      return (
        <>
          <rect x="24" y="20" width="112" height="70" rx="9" fill="#1E293B" stroke="#475569" strokeWidth="2" />
          <rect x="32" y="28" width="46" height="16" rx="4" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="1.4" />
          <rect x="82" y="28" width="46" height="16" rx="4" fill="#451A03" stroke="#F59E0B" strokeWidth="1.4" />
          <rect x="32" y="49" width="70" height="16" rx="4" fill="#14532D" stroke="#22C55E" strokeWidth="1.4" />
          <rect x="32" y="70" width="96" height="12" rx="4" stroke="#64748B" strokeDasharray="3 3" strokeWidth="1.4" />
          <rect x="148" y="40" width="34" height="28" rx="7" fill="#450A0A" stroke="#F87171" strokeWidth="1.8" />
          <path d="M136 54H148" stroke="#F87171" strokeWidth="2" />
        </>
      );
    case 'prompt_blueprint':
      return (
        <>
          <rect x="28" y="22" width="64" height="66" rx="8" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
          <line x1="38" y1="36" x2="80" y2="36" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="48" x2="76" y2="48" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="60" x2="70" y2="60" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          <path d="M98 55H122" stroke="#38BDF8" strokeWidth="2.2" />
          <polygon points="154,28 176,55 154,82 132,55" fill="#14532D" stroke="#22C55E" strokeWidth="2" />
        </>
      );
    case 'provider_vs_model':
      return (
        <>
          <rect x="22" y="22" width="58" height="66" rx="9" fill="#1E293B" stroke="#F59E0B" strokeWidth="2" />
          <rect x="30" y="34" width="42" height="12" rx="4" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.3" />
          <rect x="30" y="52" width="42" height="12" rx="4" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.3" />
          <path d="M80 40H116M80 58H116" stroke="#38BDF8" strokeWidth="2" />
          <circle cx="144" cy="39" r="15" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="2" />
          <circle cx="144" cy="72" r="15" fill="#14532D" stroke="#22C55E" strokeWidth="2" />
        </>
      );
    case 'accounts_quota':
      return (
        <>
          <rect x="24" y="22" width="68" height="66" rx="9" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
          <rect x="34" y="38" width="48" height="10" rx="5" fill="#38BDF8" />
          <rect x="34" y="56" width="34" height="10" rx="5" fill="#22C55E" />
          <rect x="108" y="22" width="68" height="66" rx="9" fill="#1E293B" stroke="#F59E0B" strokeWidth="2" />
          <rect x="118" y="38" width="48" height="10" rx="5" fill="#F59E0B" />
          <rect x="118" y="56" width="18" height="10" rx="5" fill="#F87171" />
        </>
      );
    case 'api_link':
      return (
        <>
          <rect x="22" y="35" width="44" height="40" rx="8" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
          <rect x="134" y="35" width="44" height="40" rx="8" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="2" />
          <line x1="66" y1="55" x2="92" y2="55" stroke="#94A3B8" strokeWidth="3" />
          <line x1="108" y1="55" x2="134" y2="55" stroke="#38BDF8" strokeWidth="3" />
          <circle cx="100" cy="55" r="8" fill="#22C55E" stroke="#0F172A" strokeWidth="2" />
        </>
      );
    case 'agents_tools':
      return (
        <>
          <rect x="12" y="28" width="56" height="52" rx="7" fill="#0F172A" stroke="#22C55E" strokeWidth="1.8" />
          <text x="40" y="49" fontSize="9" fontWeight="800" fill="#4ADE80" textAnchor="middle">AI AGENT</text>
          <text x="40" y="63" fontSize="7.5" fill="#CBD5E1" textAnchor="middle">Plan -&gt; Act</text>
          <path d="M68 42H106M68 56H106M68 70H106" stroke="#F59E0B" strokeWidth="1.8" />
          <rect x="108" y="20" width="80" height="18" rx="4" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="1.4" />
          <text x="148" y="32" fontSize="8" fontWeight="800" fill="#BAE6FD" textAnchor="middle">Web / Docs Search</text>
          <rect x="108" y="45" width="80" height="18" rx="4" fill="#451A03" stroke="#F59E0B" strokeWidth="1.4" />
          <text x="148" y="57" fontSize="8" fontWeight="800" fill="#FDE68A" textAnchor="middle">Terminal / Code Exec</text>
          <rect x="108" y="70" width="80" height="18" rx="4" fill="#14532D" stroke="#22C55E" strokeWidth="1.4" />
          <text x="148" y="82" fontSize="8" fontWeight="800" fill="#BBF7D0" textAnchor="middle">QA Test Runner</text>
        </>
      );
    case 'memory_archive':
      return (
        <>
          <rect x="10" y="22" width="48" height="44" rx="5" fill="#1E293B" stroke="#64748B" strokeWidth="1.6" />
          <text x="34" y="41" fontSize="8" fontWeight="800" fill="#E2E8F0" textAnchor="middle">Docs</text>
          <text x="34" y="53" fontSize="7.5" fill="#94A3B8" textAnchor="middle">Chunks</text>
          <path d="M58 44H74" stroke="#38BDF8" strokeWidth="2" />
          <rect x="74" y="18" width="52" height="54" rx="6" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="100" y="40" fontSize="8.5" fontWeight="800" fill="#BAE6FD" textAnchor="middle">Vector</text>
          <text x="100" y="53" fontSize="8.5" fontWeight="800" fill="#BAE6FD" textAnchor="middle">Index</text>
          <path d="M126 44H142" stroke="#22C55E" strokeWidth="2" />
          <rect x="142" y="22" width="48" height="44" rx="5" fill="#14532D" stroke="#22C55E" strokeWidth="1.6" />
          <text x="166" y="41" fontSize="8" fontWeight="800" fill="#BBF7D0" textAnchor="middle">Prompt</text>
          <text x="166" y="53" fontSize="7.5" fill="#86EFAC" textAnchor="middle">Grounded</text>
          <text x="100" y="92" fontSize="7.8" fontWeight="700" fill="#94A3B8" textAnchor="middle">Retrieve Relevant Context -&gt; Reduce Hallucination</text>
        </>
      );
    case 'orchestration':
      return (
        <>
          <rect x="20" y="43" width="32" height="24" rx="6" fill="#1E293B" stroke="#A78BFA" strokeWidth="1.8" />
          <path d="M52 55L82 32M52 55L82 78" stroke="#38BDF8" strokeWidth="2" />
          <rect x="82" y="20" width="36" height="22" rx="6" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="1.8" />
          <rect x="82" y="68" width="36" height="22" rx="6" fill="#2E1065" stroke="#A78BFA" strokeWidth="1.8" />
          <path d="M118 32L148 55M118 78L148 55" stroke="#22C55E" strokeWidth="2" />
          <rect x="148" y="43" width="32" height="24" rx="6" fill="#14532D" stroke="#22C55E" strokeWidth="1.8" />
        </>
      );
    case 'router_node':
      return (
        <>
          <rect x="10" y="36" width="40" height="36" rx="6" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.6" />
          <text x="30" y="57" fontSize="7.5" fontWeight="800" fill="#E2E8F0" textAnchor="middle">STUDIO</text>
          <path d="M50 54H72" stroke="#38BDF8" strokeWidth="2.2" />
          <polygon points="96,26 122,54 96,82 70,54" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          <text x="96" y="57" fontSize="7.5" fontWeight="800" fill="#38BDF8" textAnchor="middle">ROUTER</text>
          <path d="M120 44L142 28M120 64L142 80" stroke="#22C55E" strokeWidth="2" />
          <rect x="142" y="16" width="48" height="24" rx="5" fill="#14532D" stroke="#22C55E" strokeWidth="1.5" />
          <text x="166" y="31" fontSize="7.5" fontWeight="800" fill="#BBF7D0" textAnchor="middle">Acct A OK</text>
          <rect x="142" y="68" width="48" height="24" rx="5" fill="#451A03" stroke="#F59E0B" strokeWidth="1.5" />
          <text x="166" y="83" fontSize="7.5" fontWeight="800" fill="#FDE68A" textAnchor="middle">Acct B Cap</text>
        </>
      );
    case 'load_balancing':
      return (
        <>
          <rect x="8" y="34" width="42" height="36" rx="5" fill="#1E293B" stroke="#64748B" strokeWidth="1.6" />
          <text x="29" y="50" fontSize="8" fontWeight="800" fill="#F8FAFC" textAnchor="middle">Clients</text>
          <text x="29" y="61" fontSize="7" fill="#94A3B8" textAnchor="middle">Traffic</text>
          <path d="M50 52H68" stroke="#38BDF8" strokeWidth="2.2" />
          <rect x="68" y="26" width="48" height="52" rx="6" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          <text x="92" y="47" fontSize="8" fontWeight="800" fill="#38BDF8" textAnchor="middle">LOAD</text>
          <text x="92" y="59" fontSize="7.5" fontWeight="700" fill="#E2E8F0" textAnchor="middle">BALANCER</text>
          <path d="M116 40L138 24M116 52L138 52M116 64L138 80" stroke="#22C55E" strokeWidth="1.8" />
          <rect x="138" y="13" width="52" height="20" rx="4" fill="#14532D" stroke="#22C55E" strokeWidth="1.5" />
          <text x="164" y="26" fontSize="7.5" fontWeight="800" fill="#BBF7D0" textAnchor="middle">Node A: UP</text>
          <rect x="138" y="42" width="52" height="20" rx="4" fill="#14532D" stroke="#22C55E" strokeWidth="1.5" />
          <text x="164" y="55" fontSize="7.5" fontWeight="800" fill="#BBF7D0" textAnchor="middle">Node B: UP</text>
          <rect x="138" y="71" width="52" height="20" rx="4" fill="#450A0A" stroke="#F87171" strokeWidth="1.5" />
          <text x="164" y="84" fontSize="7.5" fontWeight="800" fill="#FECACA" textAnchor="middle">Node C: 0%</text>
        </>
      );
    case 'hitl_gate':
      return (
        <>
          <line x1="20" y1="55" x2="76" y2="55" stroke="#38BDF8" strokeWidth="2.4" />
          <polygon points="100,24 128,55 100,86 72,55" fill="#14532D" stroke="#22C55E" strokeWidth="2.4" />
          <path d="M92 55L98 61L110 48" stroke="#4ADE80" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="128" y1="55" x2="180" y2="55" stroke="#22C55E" strokeWidth="2.4" />
        </>
      );
    case 'qa_station':
      return (
        <>
          <rect x="16" y="16" width="168" height="78" rx="8" fill="#1E293B" stroke="#475569" strokeWidth="1.8" />
          <rect x="24" y="24" width="66" height="44" rx="4" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
          <text x="57" y="42" fontSize="8" fontWeight="800" fill="#38BDF8" textAnchor="middle">QA TEST</text>
          <text x="57" y="54" fontSize="7.5" fill="#CBD5E1" textAnchor="middle">Desktop + Mob</text>
          <rect x="98" y="24" width="78" height="18" rx="4" fill="#14532D" stroke="#22C55E" strokeWidth="1.3" />
          <text x="137" y="36" fontSize="7.5" fontWeight="800" fill="#BBF7D0" textAnchor="middle">PASS: Unit Suite</text>
          <rect x="98" y="48" width="78" height="18" rx="4" fill="#450A0A" stroke="#F87171" strokeWidth="1.3" />
          <text x="137" y="60" fontSize="7.5" fontWeight="800" fill="#FECACA" textAnchor="middle">FAIL: Edge Bug</text>
          <text x="100" y="84" fontSize="7.5" fontWeight="700" fill="#94A3B8" textAnchor="middle">Reproduce -&gt; Patch -&gt; Regression Check</text>
        </>
      );
    case 'agi_frontier':
    default:
      return (
        <>
          <circle cx="100" cy="55" r="34" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="5 4" />
          <circle cx="100" cy="55" r="22" stroke="#F59E0B" strokeWidth="1.8" />
          <polygon points="100,24 106,45 127,51 106,57 100,78 94,57 73,51 94,45" fill="#1E3A5F" stroke="#FDE68A" strokeWidth="1.8" />
        </>
      );
  }
}

export function ConceptIllustration({
  conceptKey,
  width = 320,
  height = 180,
}: {
  conceptKey: ConceptKey;
  width?: number;
  height?: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const posterSrc = `./academy/glossary/${conceptKey}.png`;

  if (!imgFailed) {
    return (
      <div
        style={{
          width: '100%',
          maxWidth: width,
          aspectRatio: '16 / 9',
          borderRadius: 10,
          overflow: 'hidden',
          background: '#0F172A',
          border: '1px solid rgba(148, 163, 184, 0.24)',
          display: 'block',
        }}
      >
        <img
          src={posterSrc}
          alt={conceptKey}
          loading="lazy"
          onError={() => setImgFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </div>
    );
  }

  return (
    <svg
      width="100%"
      viewBox="0 0 200 110"
      style={{
        maxWidth: width,
        height: 'auto',
        aspectRatio: `${width}/${height}`,
        display: 'block',
        borderRadius: 10,
        background: '#0F172A',
        border: '1px solid rgba(148, 163, 184, 0.24)',
      }}
      fill="none"
    >
      {renderConceptSvg(conceptKey)}
    </svg>
  );
}

/** Research-based 2.5D isometric upgrade preview showing authentic hardware/facility artwork. */
export function UpgradePreviewIllustration({
  upgradeId,
  locale,
}: {
  upgradeId: UpgradeId;
  locale: Locale;
}) {
  const isVi = isVietnameseLocale(locale);
  const asset = UPGRADE_VISUAL_ASSETS[upgradeId];
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '16 / 9',
        borderRadius: 10,
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 48%, #1e2d3f 0%, #162230 68%, #111a26 100%)',
        border: '1px solid rgba(148, 163, 184, 0.2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {!imgFailed && asset ? (
        <img
          src={asset.imagePath}
          alt={isVi ? asset.altVi : asset.altEn}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            padding: 12,
            textAlign: 'center',
            color: '#cbd5e1',
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: `1.5px solid ${asset?.accentHex ?? '#38bdf8'}`,
              background: 'rgba(15, 23, 42, 0.7)',
            }}
          />
          <span style={{ fontSize: 11, fontWeight: 600 }}>
            {isVi ? asset?.altVi ?? upgradeId : asset?.altEn ?? upgradeId}
          </span>
        </div>
      )}
    </div>
  );
}
