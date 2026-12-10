import { AcademyLesson, LessonVideoAsset } from './types';

function makeAsset(
  lessonId: string,
  slug: string,
  durationSec: number,
  titleEn: string,
  titleVi: string,
  posterPlate: string,
  isDedicatedClip: boolean
): LessonVideoAsset {
  return {
    videoId: `vid_${slug}`,
    lessonId,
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
    posterPlate: `./academy/plates/${posterPlate}`,
    isDedicatedClip,
  };
}

export const ANCHOR_LESSON_VIDEOS: Record<string, LessonVideoAsset> = {
  lesson_ai_l1_foundations: makeAsset(
    'lesson_ai_l1_foundations',
    'ai_what_is_ai',
    23.3,
    'What Is AI? How AI Learns Patterns Instead of Rigid Rules',
    'AI là gì? Cách AI Học Quy luật thay cho Luật Cứng',
    'ai_agent_tools_desk.png',
    true
  ),
  lesson_ai_l2_models: makeAsset(
    'lesson_ai_l2_models',
    'ai_what_is_model',
    22.46,
    'What Is an AI Model? Speed, Reasoning & Right-Sizing',
    'AI Model là gì? Tốc độ, Suy luận & Chọn đúng Công cụ',
    'ai_agent_tools_desk.png',
    true
  ),
  lesson_tokens_context: makeAsset(
    'lesson_tokens_context',
    'ai_tokens_context',
    25.67,
    'What Is a Token? Watching Text Split Into Model Input & Output',
    'Token là gì? Trực quan Tách Từ, Input & Output của Mô hình',
    'ai_agent_tools_desk.png',
    true
  ),
  lesson_context_window: makeAsset(
    'lesson_context_window',
    'ai_context_window',
    24.08,
    'What Is a Context Window? Memory Capacity & Eviction in Action',
    'Context Window là gì? Sức chứa Bộ nhớ & Tràn Ngữ cảnh',
    'rag_knowledge_system.png',
    true
  ),
  lesson_prompt_eng: makeAsset(
    'lesson_prompt_eng',
    'ai_prompt_engineering',
    21.21,
    'Prompt Engineering: Turning Vague Prompts Into Reliable Specs',
    'Prompt Engineering: Biến Câu lệnh Mơ hồ thành Đặc tả Chuẩn',
    'ai_agent_tools_desk.png',
    true
  ),
  lesson_rag_agents: makeAsset(
    'lesson_rag_agents',
    'ai_agents_tools',
    27.04,
    'What Is an AI Agent? Autonomous Tool Loops in Real Projects',
    'AI Agent là gì? Vòng lặp Công cụ & Kiểm thử Thực tế',
    'ai_agent_tools_desk.png',
    true
  ),
  lesson_hallucination: makeAsset(
    'lesson_hallucination',
    'ai_rag_systems',
    24.26,
    'What Is RAG? Live Document Retrieval Stopping Hallucinations',
    'RAG là gì? Truy xuất Tài liệu Thật để Chống Ảo giác',
    'rag_knowledge_system.png',
    true
  ),
  lesson_design_m1_foundations: makeAsset(
    'lesson_design_m1_foundations',
    'design_ui_hierarchy',
    28.27,
    'UI vs UX: Before/After Transformation & Hierarchy in Motion',
    'UI vs UX: Chuyển đổi Trước/Sau & Phân cấp Thị giác Trực tiếp',
    'ui_design_studio.png',
    true
  ),
  lesson_ui_hierarchy: makeAsset(
    'lesson_ui_hierarchy',
    'design_ui_hierarchy',
    28.27,
    'Visual Hierarchy, Contrast & Fixing Cluttered Checkout UX',
    'Phân cấp Thị giác, Tương phản & Sửa Lỗi Trải nghiệm Người dùng',
    'ui_design_studio.png',
    true
  ),
  lesson_design_m6_responsive: makeAsset(
    'lesson_design_m6_responsive',
    'design_responsive_a11y',
    29.08,
    'Responsive Design in Motion: Desktop -> Tablet -> Mobile',
    'Responsive Design Chuyển động: Desktop -> Tablet -> Mobile',
    'ui_design_studio.png',
    true
  ),
  lesson_tech_m1_programming: makeAsset(
    'lesson_tech_m1_programming',
    'tech_what_is_code',
    24.08,
    'What Is Code? Watching One Code Change Transform a Live Button',
    'Code là gì? Xem Một Thay đổi Mã Lệnh Biến đổi Nút Bấm Thực tế',
    'testing_qa_lab.png',
    true
  ),
  lesson_tech_m2_web: makeAsset(
    'lesson_tech_m2_web',
    'tech_what_is_file',
    30.71,
    'What Is a File? Source Code, Assets & Config Inside a Project',
    'File là gì? Mã nguồn, Tài nguyên & Cấu hình trong Thư mục Dự án',
    'testing_qa_lab.png',
    true
  ),
  lesson_tech_m4_backend: makeAsset(
    'lesson_tech_m4_backend',
    'tech_api_flow',
    25.83,
    'What Is an API? Tracking a Live Request from Click to Database',
    'API là gì? Theo dõi Một Yêu cầu từ Cú Click tới Máy chủ',
    'testing_qa_lab.png',
    true
  ),
  lesson_tech_m6_architecture: makeAsset(
    'lesson_tech_m6_architecture',
    'tech_load_balancing',
    29.46,
    'Load Balancing & Failover: Keeping Apps Alive When Nodes Crash',
    'Cân bằng Tải (Load Balancing): Tự động Chuyển hướng Khi Server Sập',
    'load_balancer_datacenter.png',
    true
  ),
  lesson_prod_m5_mvp: makeAsset(
    'lesson_prod_m5_mvp',
    'product_mvp_discovery',
    24.21,
    'MVP Scope & Discovery: Cutting 18 Features Down to Real Value',
    'Phạm vi MVP: Lọc 18 Tính năng Thành Sản phẩm Giải quyết Đúng Nỗi đau',
    'ui_design_studio.png',
    true
  ),
  lesson_biz_m4_unit_economics: makeAsset(
    'lesson_biz_m4_unit_economics',
    'business_unit_economics',
    29.59,
    'Unit Economics in Motion: Funnel, LTV, CAC & Break-Even Profit',
    'Kinh tế Đơn vị: Phễu Khách hàng, LTV, CAC & Đường Hòa vốn',
    'business_startup_boardroom.png',
    true
  ),
};

export function resolveVideoForLesson(lesson: AcademyLesson): LessonVideoAsset {
  if (lesson.videoAsset) return lesson.videoAsset;
  const anchor = ANCHOR_LESSON_VIDEOS[lesson.id];
  if (anchor) return anchor;

  if (lesson.academyId === 'design') {
    const base =
      lesson.moduleNumber >= 6
        ? ANCHOR_LESSON_VIDEOS.lesson_design_m6_responsive
        : ANCHOR_LESSON_VIDEOS.lesson_ui_hierarchy;
    return { ...base, lessonId: lesson.id, isDedicatedClip: false };
  }
  if (lesson.academyId === 'technical') {
    let base = ANCHOR_LESSON_VIDEOS.lesson_tech_m4_backend;
    if (lesson.moduleNumber === 1) base = ANCHOR_LESSON_VIDEOS.lesson_tech_m1_programming;
    else if (lesson.moduleNumber === 2) base = ANCHOR_LESSON_VIDEOS.lesson_tech_m2_web;
    else if (lesson.moduleNumber === 3) base = ANCHOR_LESSON_VIDEOS.lesson_tech_m1_programming;
    else if (lesson.moduleNumber >= 6) base = ANCHOR_LESSON_VIDEOS.lesson_tech_m6_architecture;
    return { ...base, lessonId: lesson.id, isDedicatedClip: false };
  }
  if (lesson.academyId === 'product') {
    return {
      ...ANCHOR_LESSON_VIDEOS.lesson_prod_m5_mvp,
      lessonId: lesson.id,
      isDedicatedClip: false,
    };
  }
  if (lesson.academyId === 'business') {
    return {
      ...ANCHOR_LESSON_VIDEOS.lesson_biz_m4_unit_economics,
      lessonId: lesson.id,
      isDedicatedClip: false,
    };
  }

  // AI Academy fallback mapping
  if (lesson.id === 'lesson_orchestration' || lesson.id === 'lesson_router_ops') {
    return {
      ...ANCHOR_LESSON_VIDEOS.lesson_rag_agents,
      lessonId: lesson.id,
      isDedicatedClip: false,
    };
  }
  if (lesson.id === 'lesson_factory_mgmt') {
    return {
      ...ANCHOR_LESSON_VIDEOS.lesson_hallucination,
      lessonId: lesson.id,
      isDedicatedClip: false,
    };
  }
  return {
    ...ANCHOR_LESSON_VIDEOS.lesson_ai_l1_foundations,
    lessonId: lesson.id,
    isDedicatedClip: false,
  };
}
