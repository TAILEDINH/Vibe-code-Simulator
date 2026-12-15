import { AI_LESSONS, AI_QUESTIONS } from './curricula/aiCurriculum';
import { BUSINESS_LESSONS, BUSINESS_QUESTIONS } from './curricula/businessCurriculum';
import { DESIGN_LESSONS, DESIGN_QUESTIONS } from './curricula/designCurriculum';
import { PRODUCT_LESSONS, PRODUCT_QUESTIONS } from './curricula/productCurriculum';
import { TECHNICAL_LESSONS, TECHNICAL_QUESTIONS } from './curricula/technicalCurriculum';
import {
  AcademyLearningPath,
  AcademyLesson,
  AcademyQuestion,
  AcademyTrackId,
  AcademyTrackMeta,
} from './types';

export const ACADEMY_TRACKS: AcademyTrackMeta[] = [
  {
    id: 'design',
    titleVi: 'Học viện Thiết kế (Design Skills)',
    titleEn: 'Design Skills Academy',
    subtitleVi: 'Phân cấp Thị giác, Màu sắc, Bố cục & UX',
    subtitleEn: 'Visual Hierarchy, Typography, Flows & Accessibility',
    purposeVi: 'Thiết kế giao diện dễ hiểu, nhất quán, responsive trên mobile và đạt chuẩn trợ năng WCAG.',
    purposeEn: 'Design clear, accessible, responsive digital interfaces and user experiences.',
    accentHex: '#7c3aed',
    surfaceTint: '#f5f3ff',
    borderTint: '#ddd6fe',
    badgeClass: 'pill-violet',
    linkedSkill: 'design',
  },
  {
    id: 'technical',
    titleVi: 'Học viện Kỹ thuật (Technical Skills)',
    titleEn: 'Technical Skills Academy',
    subtitleVi: 'Lập trình, Web, API, Database, QA & Bảo mật',
    subtitleEn: 'Engineering, Web, APIs, Databases, Debugging & Security',
    purposeVi: 'Hiểu sản phẩm số vận hành thế nào để đọc lỗi, chặn regression và chọn kiến trúc bền.',
    purposeEn: 'Understand software systems, debug root causes, test regressions, and ship securely.',
    accentHex: '#2563eb',
    surfaceTint: '#eff6ff',
    borderTint: '#bfdbfe',
    badgeClass: 'pill-blue',
    linkedSkill: 'technical',
  },
  {
    id: 'product',
    titleVi: 'Học viện Sản phẩm (Product Skills)',
    titleEn: 'Product Skills Academy',
    subtitleVi: 'Khám phá Vấn đề, Đặc tả PRD, MVP & Analytics',
    subtitleEn: 'Discovery, Requirements, MVP Scope & Product Analytics',
    purposeVi: 'Tìm đúng nỗi đau khách hàng, viết Acceptance Criteria đo được và cắt phạm vi MVP thông minh.',
    purposeEn: 'Discover real problems, define clear specs, prioritize MVPs, and track retention.',
    accentHex: '#0d9488',
    surfaceTint: '#f0fdfa',
    borderTint: '#99f6e4',
    badgeClass: 'pill-teal',
    linkedSkill: 'product',
  },
  {
    id: 'business',
    titleVi: 'Học viện Kinh doanh (Business Skills)',
    titleEn: 'Business Skills Academy',
    subtitleVi: 'Định giá, Phễu, Unit Economics & Hòa vốn',
    subtitleEn: 'Monetization, Funnels, LTV:CAC & Break-Even Strategy',
    purposeVi: 'Vận hành doanh nghiệp số có lãi ròng, chọn đúng chiến lược giá và kiểm soát burn rate.',
    purposeEn: 'Build profitable digital businesses with sound pricing, marketing ROI, and cash flow.',
    accentHex: '#d97706',
    surfaceTint: '#fffbeb',
    borderTint: '#fde68a',
    badgeClass: 'pill-amber',
    linkedSkill: 'business',
  },
  {
    id: 'ai',
    titleVi: 'Học viện AI 8 Cấp độ (AI Skills)',
    titleEn: 'AI Skills Academy (8-Level Discovery)',
    subtitleVi: 'LLM, Prompt, Token/RAG, Agentic Workflows & Vận hành AI',
    subtitleEn: 'LLMs, Prompting, Tokens/RAG, Agents & Vibe Studio Operations',
    purposeVi: 'Khám phá từng bước 8 cấp độ vận hành AI chuyên sâu — mở khóa dần theo năng lực thực tế.',
    purposeEn: 'Discover 8 progressive AI engineering tiers unlocked as your practical mastery grows.',
    accentHex: '#4f46e5',
    surfaceTint: '#eef2ff',
    borderTint: '#c7d2fe',
    badgeClass: 'pill-indigo',
    linkedSkill: 'ai',
    progressiveDiscoveryTree: true,
  },
];

export const ACADEMY_TRACKS_BY_ID: Record<AcademyTrackId, AcademyTrackMeta> = Object.fromEntries(
  ACADEMY_TRACKS.map((t) => [t.id, t])
) as Record<AcademyTrackId, AcademyTrackMeta>;

/**
 * 8-Level AI Academy discovery map — strictly kept hidden on the main Learning Hub
 * and progressively revealed ONLY inside the AI Skills Academy.
 */
export const LEARNING_PATHS: AcademyLearningPath[] = [
  {
    id: 'path_1_foundations',
    level: 1,
    titleVi: 'Cấp 1 — Nền tảng AI (AI, ML, LLM & Provider)',
    titleEn: 'Level 1 — AI Foundations (AI, ML, LLMs & Providers)',
    summaryVi: 'Phân biệt Model vs Provider vs Ứng dụng AI và bản chất LLM.',
    summaryEn: 'Understand LLMs, ML vs software, and Provider vs Model boundaries.',
    linkedSkill: 'aiPrompting',
  },
  {
    id: 'path_2_models',
    level: 2,
    titleVi: 'Cấp 2 — Hiểu & Chọn đúng Mô hình (Model Selection)',
    titleEn: 'Level 2 — Understanding & Selecting Models',
    summaryVi: 'So sánh tốc độ, suy luận, coding và chi phí để giao đúng việc cho đúng Model.',
    summaryEn: 'Match model speed, coding, reasoning, and cost to real tasks.',
    linkedSkill: 'aiPrompting',
  },
  {
    id: 'path_3_prompting',
    level: 3,
    titleVi: 'Cấp 3 — Prompt Engineering & Phân cấp Chỉ dẫn',
    titleEn: 'Level 3 — Prompt Engineering & Instruction Hierarchy',
    summaryVi: 'System/Developer/User Hierarchy, Few-shot, ràng buộc và đầu ra chuẩn cấu trúc.',
    summaryEn: 'Instruction hierarchy, constraints, few-shot examples, and schemas.',
    linkedSkill: 'aiPrompting',
  },
  {
    id: 'path_4_tokens_reliability',
    level: 4,
    titleVi: 'Cấp 4 — Tokens, Context Window & Chống Hallucination',
    titleEn: 'Level 4 — Tokens, Context Budget & Hallucination Reliability',
    summaryVi: 'Cách tách Token thực tế, Cached Input, sức chứa ngữ cảnh và kiểm chứng.',
    summaryEn: 'Token splitting, cached subsets, context budgets, and hallucination checks.',
    linkedSkill: 'aiPrompting',
  },
  {
    id: 'path_5_agents',
    level: 5,
    titleVi: 'Cấp 5 — AI Agents, Tools & Guardrails',
    titleEn: 'Level 5 — AI Agents, Function Calling & Guardrails',
    summaryVi: 'Trang bị công cụ, phân quyền, bộ nhớ và rào chắn an toàn cho Agent.',
    summaryEn: 'Equip Agents with scoped tools, memory, subagents, and safety guardrails.',
    linkedSkill: 'technical',
  },
  {
    id: 'path_6_rag',
    level: 6,
    titleVi: 'Cấp 6 — Tri thức & Truy xuất (Embeddings & RAG)',
    titleEn: 'Level 6 — Knowledge Bases, Embeddings & RAG',
    summaryVi: 'Chunking, Vector Search, Retrieval và Grounding tài liệu thật vào Prompt.',
    summaryEn: 'Chunking, semantic retrieval, and grounded generation workflows.',
    linkedSkill: 'technical',
  },
  {
    id: 'path_7_workflows',
    level: 7,
    titleVi: 'Cấp 7 — Điều phối Quy trình Đa Agent (Agentic Workflows)',
    titleEn: 'Level 7 — Agentic Workflows, Parallelism & HITL',
    summaryVi: 'Tuần tự vs Song song, phụ thuộc tác vụ, phục hồi lỗi và cổng duyệt con người.',
    summaryEn: 'Sequential vs parallel pipelines, handoffs, retries, and HITL gates.',
    linkedSkill: 'business',
  },
  {
    id: 'path_8_ops',
    level: 8,
    titleVi: 'Cấp 8 — Hệ thống AI, Quota, API Billing, Router & Quản trị',
    titleEn: 'Level 8 — AI Systems Operations, Quotas, Billing & Governance',
    summaryVi: 'Quota 5h/Tuần, API Prepaid vs Gói Tháng, Router fallback và quản trị đa dự án.',
    summaryEn: 'Quotas, API vs Subscription billing, rate limits, fallback routing & scaling.',
    linkedSkill: 'business',
  },
];

export const ACADEMY_LESSONS: AcademyLesson[] = [
  ...DESIGN_LESSONS,
  ...TECHNICAL_LESSONS,
  ...PRODUCT_LESSONS,
  ...BUSINESS_LESSONS,
  ...AI_LESSONS,
];

export const ACADEMY_QUESTIONS: AcademyQuestion[] = [
  ...DESIGN_QUESTIONS,
  ...TECHNICAL_QUESTIONS,
  ...PRODUCT_QUESTIONS,
  ...BUSINESS_QUESTIONS,
  ...AI_QUESTIONS,
];

export function getLessonsForAcademy(academyId: AcademyTrackId): AcademyLesson[] {
  return ACADEMY_LESSONS.filter((l) => l.academyId === academyId).sort(
    (a, b) => a.moduleNumber - b.moduleNumber
  );
}

export function getQuestionsForLesson(lessonId: string): AcademyQuestion[] {
  return ACADEMY_QUESTIONS.filter((q) => q.lessonId === lessonId);
}
