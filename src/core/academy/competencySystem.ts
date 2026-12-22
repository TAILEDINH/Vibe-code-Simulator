import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import type { SkillId, SkillState } from '../../types/game';
import { ACADEMY_LESSONS } from './curriculum';
import { isLessonCanonicallyCompleted } from './quizEngine';
import type { LearningRecommendation, PlayerAcademyState } from './types';

export type CapabilityTier = 'basic' | 'intermediate' | 'advanced';

export type CompetencyStatus = 'unlearned' | 'viewed' | 'competent' | 'applied';

export type CompetencyId =
  | 'comp_design_foundations'
  | 'comp_ui_hierarchy'
  | 'comp_tech_foundations'
  | 'comp_tech_web'
  | 'comp_prod_thinking'
  | 'comp_prod_research'
  | 'comp_biz_foundations'
  | 'comp_biz_monetization'
  | 'comp_ai_foundations'
  | 'comp_ai_models';

export type DevelopmentStageKey =
  | 'planning'
  | 'research'
  | 'design'
  | 'architecture'
  | 'implementation'
  | 'testing'
  | 'bug_fixing'
  | 'release'
  | 'marketing'
  | 'upgrade';

export interface CompetencyDefinition {
  id: CompetencyId;
  lessonId: string;
  conceptId: string;
  track: SkillId;
  tier: 'intermediate' | 'advanced';
  nameEn: string;
  nameVi: string;
  enablesEn: string;
  enablesVi: string;
  stagesImproved: DevelopmentStageKey[];
  weaknessesAddressed: string[];
  prerequisiteCompetencyId?: CompetencyId;
}

export const COMPETENCY_REGISTRY: readonly CompetencyDefinition[] = [
  {
    id: 'comp_design_foundations',
    lessonId: 'lesson_design_m1_foundations',
    conceptId: 'design_foundations',
    track: 'design',
    tier: 'intermediate',
    nameEn: 'UI/UX Foundations',
    nameVi: 'Nền tảng Thiết kế UI/UX',
    enablesEn: 'UX design revisions, UI/UX patch upgrades, and Quality-focused builds',
    enablesVi: 'Tinh chỉnh thiết kế UX, nâng cấp UI/UX cơ bản và ưu tiên Chất lượng',
    stagesImproved: ['design', 'implementation', 'upgrade'],
    weaknessesAddressed: ['onboarding_clarity', 'easeOfUse', 'userInterface'],
  },
  {
    id: 'comp_ui_hierarchy',
    lessonId: 'lesson_ui_hierarchy',
    conceptId: 'ui_hierarchy',
    track: 'design',
    tier: 'advanced',
    nameEn: 'Visual Hierarchy & Contrast',
    nameVi: 'Phân cấp Thị giác & Tương phản',
    enablesEn: 'Visual Hierarchy polish pass, Minor/Major UI/UX overhauls, and 5★ UX quality',
    enablesVi: 'Tinh chỉnh Phân cấp Thị giác, đại tu UI/UX v2.0 và chất lượng UX 5★',
    stagesImproved: ['design', 'release', 'upgrade'],
    weaknessesAddressed: ['mobile_navigation', 'accessibility_contrast', 'navigation', 'accessibility'],
    prerequisiteCompetencyId: 'comp_design_foundations',
  },
  {
    id: 'comp_tech_foundations',
    lessonId: 'lesson_tech_m1_programming',
    conceptId: 'prog_foundations',
    track: 'technical',
    tier: 'intermediate',
    nameEn: 'Programming & Error Guards',
    nameVi: 'Lập trình & Chống lỗi Biên',
    enablesEn: 'Architecture hardening, Performance upgrades, Quality priority & Ambitious scope',
    enablesVi: 'Tăng cường kiến trúc, nâng cấp Hiệu năng, ưu tiên Chất lượng & phạm vi Lớn',
    stagesImproved: ['architecture', 'implementation', 'testing', 'bug_fixing', 'upgrade'],
    weaknessesAddressed: ['bugs_reliability', 'slow_performance', 'reliability', 'performance'],
  },
  {
    id: 'comp_tech_web',
    lessonId: 'lesson_tech_m2_web',
    conceptId: 'web_dom_foundations',
    track: 'technical',
    tier: 'advanced',
    nameEn: 'Web Structure & DOM Engineering',
    nameVi: 'Cấu trúc Web, DOM & Tối ưu Mã',
    enablesEn: 'Structured code refactors, Deep QA Regression Audits, Security & Refactor upgrades',
    enablesVi: 'Tái cấu trúc mã nguồn, Kiểm thử hồi quy sâu QA, nâng cấp Bảo mật & Refactor',
    stagesImproved: ['architecture', 'implementation', 'testing', 'bug_fixing', 'upgrade'],
    weaknessesAddressed: ['bugs_reliability', 'slow_performance', 'reliability', 'performance'],
    prerequisiteCompetencyId: 'comp_tech_foundations',
  },
  {
    id: 'comp_prod_thinking',
    lessonId: 'lesson_prod_m1_thinking',
    conceptId: 'product_thinking',
    track: 'product',
    tier: 'intermediate',
    nameEn: 'Outcome-First Product Thinking',
    nameVi: 'Tư duy Sản phẩm Theo Giá trị',
    enablesEn: 'Structured stretch features, New Feature upgrades, and Ambitious scope',
    enablesVi: 'Mở rộng tính năng có định hướng, nâng cấp Tính năng mới & phạm vi Đầy đủ',
    stagesImproved: ['planning', 'research', 'release', 'upgrade'],
    weaknessesAddressed: ['missing_features', 'featureUsefulness', 'featureCompleteness'],
  },
  {
    id: 'comp_prod_research',
    lessonId: 'lesson_prod_m2_research',
    conceptId: 'user_research',
    track: 'product',
    tier: 'advanced',
    nameEn: 'Behavioral User Research',
    nameVi: 'Nghiên cứu Hành vi Người dùng',
    enablesEn: 'Minor/Major feature releases, validated PMF fit, and 5★ expectation alignment',
    enablesVi: 'Phát hành tính năng v2.0, chuẩn hóa PMF và khớp kỳ vọng người dùng 5★',
    stagesImproved: ['planning', 'research', 'upgrade'],
    weaknessesAddressed: ['expectationFit', 'content_clarity', 'missing_features'],
    prerequisiteCompetencyId: 'comp_prod_thinking',
  },
  {
    id: 'comp_biz_foundations',
    lessonId: 'lesson_biz_m1_foundations',
    conceptId: 'business_foundations',
    track: 'business',
    tier: 'intermediate',
    nameEn: 'Business & Cost Foundations',
    nameVi: 'Nền tảng Kinh doanh & Dòng tiền',
    enablesEn: 'Content/Business upgrades and SEO, Content, Email & Competitor Research campaigns',
    enablesVi: 'Nâng cấp Nội dung/Kinh doanh và chiến dịch SEO, Nội dung, Email, Nghiên cứu',
    stagesImproved: ['marketing', 'upgrade'],
    weaknessesAddressed: ['content_clarity', 'contentQuality', 'customerSupport'],
  },
  {
    id: 'comp_biz_monetization',
    lessonId: 'lesson_biz_m2_monetization',
    conceptId: 'monetization_models',
    track: 'business',
    tier: 'advanced',
    nameEn: 'Monetization & Value Pricing',
    nameVi: 'Mô hình Doanh thu & Định giá Giá trị',
    enablesEn: 'SaaS & B2B setup models, Launch/Ads/Creator/Landing campaigns & Major Business upgrades',
    enablesVi: 'Mô hình SaaS/B2B, chiến dịch Ra mắt/Quảng cáo/Creator/Landing & nâng cấp lớn',
    stagesImproved: ['planning', 'marketing', 'upgrade'],
    weaknessesAddressed: ['pricing_value', 'valueForMoney'],
    prerequisiteCompetencyId: 'comp_biz_foundations',
  },
  {
    id: 'comp_ai_foundations',
    lessonId: 'lesson_ai_l1_foundations',
    conceptId: 'ai_foundations',
    track: 'ai',
    tier: 'intermediate',
    nameEn: 'AI Systems & Prompt Foundations',
    nameVi: 'Nền tảng Hệ thống & Điều phối AI',
    enablesEn: 'Higher AI execution accuracy and foundation for Autonomous supervision',
    enablesVi: 'Tăng độ chính xác thực thi AI và nền tảng cho chế độ Tự chủ cao',
    stagesImproved: ['planning', 'implementation', 'testing'],
    weaknessesAddressed: ['weak_prompt', 'bloated_context'],
  },
  {
    id: 'comp_ai_models',
    lessonId: 'lesson_ai_l2_models',
    conceptId: 'understanding_models',
    track: 'ai',
    tier: 'advanced',
    nameEn: 'Model Selection & Optimization',
    nameVi: 'Chọn Model & Tối ưu Thực thi AI',
    enablesEn: 'Autonomous supervision, Final Release Polish pass, Major v2.0 upgrades & 5★ execution',
    enablesVi: 'Chế độ Tự chủ cao, Tinh chỉnh bàn giao cuối, nâng cấp v2.0 & chất lượng 5★',
    stagesImproved: ['architecture', 'implementation', 'release', 'upgrade'],
    weaknessesAddressed: ['bloated_context', 'weak_prompt', 'redundant_agents'],
    prerequisiteCompetencyId: 'comp_ai_foundations',
  },
] as const;

export const COMPETENCY_BY_ID: Record<CompetencyId, CompetencyDefinition> = Object.fromEntries(
  COMPETENCY_REGISTRY.map((c) => [c.id, c])
) as Record<CompetencyId, CompetencyDefinition>;

export const COMPETENCY_BY_LESSON_ID: Record<string, CompetencyDefinition> = Object.fromEntries(
  COMPETENCY_REGISTRY.map((c) => [c.lessonId, c])
);

export const COMPETENCY_BY_CONCEPT_ID: Record<string, CompetencyDefinition> = Object.fromEntries(
  COMPETENCY_REGISTRY.map((c) => [c.conceptId, c])
);

export interface EvaluatedCompetencyState {
  def: CompetencyDefinition;
  status: CompetencyStatus;
  acquired: boolean;
  applied: boolean;
  practicalApplications: number;
  bestScorePct: number;
}

export interface PlayerCompetencySnapshot {
  byId: Record<CompetencyId, EvaluatedCompetencyState>;
  acquiredIds: CompetencyId[];
  appliedIds: CompetencyId[];
  trackTiers: Record<SkillId, CapabilityTier>;
  trackAcquiredCount: Record<SkillId, number>;
  trackAppliedCount: Record<SkillId, number>;
  dimensionCaps: {
    productClarity: number;
    designUx: number;
    technicalStability: number;
    testingReliability: number;
    aiExecution: number;
  };
}

export interface MissingCompetencyDetail {
  competencyId: CompetencyId;
  lessonId: string;
  conceptId: string;
  track: SkillId;
  nameEn: string;
  nameVi: string;
  lessonTitleEn: string;
  lessonTitleVi: string;
  reasonEn: string;
  reasonVi: string;
}

export interface ProjectQualityBreakdown {
  productClarity: number;
  designUx: number;
  technicalStability: number;
  testingReliability: number;
  aiExecution: number;
  overallScore: number;
  achievableCeiling: number;
  maxExpectedStars: number;
  strongestDimension: keyof Pick<
    ProjectQualityBreakdown,
    'productClarity' | 'designUx' | 'technicalStability' | 'testingReliability' | 'aiExecution'
  >;
  weakestDimension: keyof Pick<
    ProjectQualityBreakdown,
    'productClarity' | 'designUx' | 'technicalStability' | 'testingReliability' | 'aiExecution'
  >;
  appliedCompetencies: CompetencyId[];
}

export function getLessonTitleById(lessonId: string): { en: string; vi: string } {
  const found = ACADEMY_LESSONS.find((l) => l.id === lessonId);
  if (found) {
    return { en: found.titleEn, vi: found.titleVi };
  }
  const comp = COMPETENCY_BY_LESSON_ID[lessonId];
  return comp
    ? { en: comp.nameEn, vi: comp.nameVi }
    : { en: lessonId, vi: lessonId };
}

/**
 * Evaluates a player's real acquired & applied competencies strictly from
 * existing Academy progress, Concept mastery, and practical application counters.
 */
export function evaluatePlayerCompetencies(
  academy: PlayerAcademyState | undefined | null,
  skills?: Record<SkillId, SkillState>
): PlayerCompetencySnapshot {
  const byId = {} as Record<CompetencyId, EvaluatedCompetencyState>;
  const acquiredIds: CompetencyId[] = [];
  const appliedIds: CompetencyId[] = [];
  const trackAcquiredCount: Record<SkillId, number> = {
    design: 0,
    technical: 0,
    product: 0,
    business: 0,
    ai: 0,
  };
  const trackAppliedCount: Record<SkillId, number> = {
    design: 0,
    technical: 0,
    product: 0,
    business: 0,
    ai: 0,
  };

  for (const def of COMPETENCY_REGISTRY) {
    const prog = academy?.lessonProgress?.[def.lessonId];
    const mastery = academy?.conceptMastery?.[def.conceptId];
    const completed = isLessonCanonicallyCompleted(academy, def.lessonId, def.conceptId);
    const practicalApps = mastery?.practicalApplications ?? 0;

    let status: CompetencyStatus = 'unlearned';
    if (completed && practicalApps >= 1) {
      status = 'applied';
    } else if (completed) {
      status = 'competent';
    } else if (prog?.viewedAtSimMs != null || (mastery && mastery.attempts > 0)) {
      status = 'viewed';
    }

    const acquired = status === 'competent' || status === 'applied';
    const applied = status === 'applied';

    byId[def.id] = {
      def,
      status,
      acquired,
      applied,
      practicalApplications: practicalApps,
      bestScorePct: prog?.bestScorePct ?? 0,
    };

    if (acquired) {
      acquiredIds.push(def.id);
      trackAcquiredCount[def.track] += 1;
    }
    if (applied) {
      appliedIds.push(def.id);
      trackAppliedCount[def.track] += 1;
    }
  }

  const computeTier = (track: SkillId): CapabilityTier => {
    const count = trackAcquiredCount[track];
    if (count >= 2) return 'advanced';
    if (count >= 1) return 'intermediate';
    return 'basic';
  };

  const trackTiers: Record<SkillId, CapabilityTier> = {
    design: computeTier('design'),
    technical: computeTier('technical'),
    product: computeTier('product'),
    business: computeTier('business'),
    ai: computeTier('ai'),
  };

  // Grounded quality dimension ceilings:
  // - 0 lessons in track -> ~72-74 max (Basic functioning MVP, ~3★)
  // - 1 lesson in track  -> ~84-86 max (Intermediate quality, ~4★)
  // - 2 lessons in track -> ~93-95 max (Advanced quality, ~4.6★)
  // - 2 lessons + practical application + skill growth -> up to 98-100 (5★)
  const capForTrack = (track: SkillId): number => {
    const acq = trackAcquiredCount[track];
    const app = trackAppliedCount[track];
    const skillLvl = skills?.[track]?.level ?? 5;
    const skillBonus = Math.min(3, Math.max(0, Math.floor((skillLvl - 5) / 4)));
    if (acq === 0) return Math.min(75, 72 + Math.min(2, skillBonus));
    if (acq === 1) return Math.min(88, 83 + (app >= 1 ? 2 : 0) + skillBonus);
    return Math.min(99, 93 + (app >= 1 ? 3 : 0) + (app >= 2 ? 1 : 0) + skillBonus);
  };

  const techCap = capForTrack('technical');
  const aiCap = capForTrack('ai');

  return {
    byId,
    acquiredIds,
    appliedIds,
    trackTiers,
    trackAcquiredCount,
    trackAppliedCount,
    dimensionCaps: {
      productClarity: capForTrack('product'),
      designUx: capForTrack('design'),
      technicalStability: techCap,
      testingReliability: Math.min(99, Math.round(techCap * 0.8 + aiCap * 0.2)),
      aiExecution: aiCap,
    },
  };
}

function buildMissingDetail(
  compId: CompetencyId,
  reasonEn: string,
  reasonVi: string
): MissingCompetencyDetail {
  const def = COMPETENCY_BY_ID[compId];
  const titles = getLessonTitleById(def.lessonId);
  return {
    competencyId: compId,
    lessonId: def.lessonId,
    conceptId: def.conceptId,
    track: def.track,
    nameEn: def.nameEn,
    nameVi: def.nameVi,
    lessonTitleEn: titles.en,
    lessonTitleVi: titles.vi,
    reasonEn,
    reasonVi,
  };
}

/**
 * Evaluates whether a Project Setup configuration's advanced options are unlocked
 * by the player's acquired competencies.
 * Basic Website / Mobile App development (mvp/standard, balanced/speed, qualityTarget <= 80,
 * basic monetization) ALWAYS passes with 0 required lessons.
 */
export function evaluateProjectSetupCompetencies(
  setup: {
    scope: 'mvp' | 'standard' | 'ambitious';
    priority: 'speed' | 'balanced' | 'quality';
    qualityTarget: number;
    monetizationModel?: string;
    autonomyMode?: 'manual' | 'balanced' | 'autonomous';
  },
  academy: PlayerAcademyState | undefined | null,
  skills?: Record<SkillId, SkillState>
): {
  ok: boolean;
  missing: MissingCompetencyDetail[];
  appliedCompetencies: CompetencyId[];
} {
  const snap = evaluatePlayerCompetencies(academy, skills);
  const missingMap = new Map<CompetencyId, MissingCompetencyDetail>();
  const requireComp = (compId: CompetencyId, reasonEn: string, reasonVi: string) => {
    if (!snap.byId[compId].acquired && !missingMap.has(compId)) {
      missingMap.set(compId, buildMissingDetail(compId, reasonEn, reasonVi));
    }
  };

  if (setup.scope === 'ambitious') {
    requireComp(
      'comp_prod_thinking',
      'Full-Scope (Ambitious) planning requires Product Thinking fundamentals.',
      'Phạm vi Đầy đủ (Ambitious) yêu cầu nắm vững Tư duy Sản phẩm.'
    );
    requireComp(
      'comp_tech_foundations',
      'Full-Scope (Ambitious) engineering requires Programming & Error Guard fundamentals.',
      'Phạm vi Đầy đủ (Ambitious) yêu cầu kiến thức Nền tảng Lập trình.'
    );
  }

  if (setup.priority === 'quality' || setup.qualityTarget >= 85) {
    requireComp(
      'comp_design_foundations',
      'Quality-focused builds (85+ target) require UI/UX Design Foundations.',
      'Chế độ ưu tiên Chất lượng (mục tiêu ≥85) yêu cầu Nền tảng Thiết kế UI/UX.'
    );
    requireComp(
      'comp_tech_foundations',
      'Quality-focused builds (85+ target) require Programming & Error Guard Foundations.',
      'Chế độ ưu tiên Chất lượng (mục tiêu ≥85) yêu cầu Nền tảng Lập trình & Xử lý lỗi.'
    );
  }

  if (setup.qualityTarget >= 92) {
    requireComp(
      'comp_ui_hierarchy',
      '5★ Quality targets (92+) require Visual Hierarchy & Contrast mastery.',
      'Mục tiêu Chất lượng 5★ (≥92) yêu cầu nắm vững Phân cấp Thị giác.'
    );
    requireComp(
      'comp_tech_web',
      '5★ Quality targets (92+) require Web Structure & DOM Engineering mastery.',
      'Mục tiêu Chất lượng 5★ (≥92) yêu cầu nắm vững Nền tảng Web & Cấu trúc DOM.'
    );
    requireComp(
      'comp_ai_models',
      '5★ Quality targets (92+) require Understanding AI Models & Optimization.',
      'Mục tiêu Chất lượng 5★ (≥92) yêu cầu nắm vững Hiểu Mô hình & Chọn Model AI.'
    );
  }

  if (setup.monetizationModel === 'saas' || setup.monetizationModel === 'b2b_service') {
    requireComp(
      'comp_biz_monetization',
      'SaaS & B2B monetization models require Business Monetization & Pricing knowledge.',
      'Mô hình SaaS & B2B yêu cầu hoàn thành bài học Mô hình Kiếm tiền & Định giá.'
    );
  }

  if (setup.autonomyMode === 'autonomous') {
    requireComp(
      'comp_ai_foundations',
      'High-Autonomy AI supervision requires AI Foundations.',
      'Chế độ Tự chủ cao (Autonomous) yêu cầu Nền tảng AI.'
    );
    requireComp(
      'comp_ai_models',
      'High-Autonomy AI supervision requires Understanding AI Models.',
      'Chế độ Tự chủ cao (Autonomous) yêu cầu bài học Hiểu Mô hình AI.'
    );
  }

  return {
    ok: missingMap.size === 0,
    missing: Array.from(missingMap.values()),
    appliedCompetencies: snap.acquiredIds,
  };
}

/**
 * Evaluates whether a specific Human-in-the-Loop (HITL) decision option is unlocked.
 * Basic approve / mandatory fix / ship decisions are ALWAYS unlocked to prevent soft-locks.
 */
export function evaluateGateOptionCompetency(
  gateType: string,
  optionId: string,
  academy: PlayerAcademyState | undefined | null,
  skills?: Record<SkillId, SkillState>
): {
  unlocked: boolean;
  missing: MissingCompetencyDetail[];
  appliedCompetencyIds: CompetencyId[];
} {
  const snap = evaluatePlayerCompetencies(academy, skills);
  const missing: MissingCompetencyDetail[] = [];
  const applied: CompetencyId[] = [];

  const check = (compId: CompetencyId, reasonEn: string, reasonVi: string) => {
    if (snap.byId[compId].acquired) {
      applied.push(compId);
    } else {
      missing.push(buildMissingDetail(compId, reasonEn, reasonVi));
    }
  };

  if (gateType === 'requirements_review' && optionId === 'add_feature') {
    check(
      'comp_prod_thinking',
      'Adding a structured stretch feature requires Product Thinking.',
      'Thêm tính năng mở rộng có cấu trúc yêu cầu bài học Tư duy Sản phẩm.'
    );
  } else if (gateType === 'design_approval' && optionId === 'revise_design') {
    check(
      'comp_design_foundations',
      'Running a targeted UX refinement pass requires UI/UX Design Foundations.',
      'Yêu cầu tinh chỉnh UX có định hướng cần hoàn thành Nền tảng Thiết kế UI/UX.'
    );
  } else if (gateType === 'design_approval' && optionId === 'polish_hierarchy') {
    check(
      'comp_ui_hierarchy',
      'Visual Hierarchy & Contrast polish requires Visual Hierarchy mastery.',
      'Tối ưu Phân cấp Thị giác & Tương phản yêu cầu bài học Phân cấp Thị giác.'
    );
  } else if (gateType === 'architecture_review' && optionId === 'harden_arch') {
    check(
      'comp_tech_foundations',
      'Hardening architecture reliability requires Programming & Error Guard Foundations.',
      'Tăng cường độ ổn định kiến trúc yêu cầu Nền tảng Lập trình & Xử lý lỗi.'
    );
  } else if (gateType === 'milestone_review' && optionId === 'refactor_code') {
    check(
      'comp_tech_web',
      'Structured code refactoring requires Web Structure & DOM Engineering.',
      'Tái cấu trúc mã nguồn bài bản yêu cầu bài học Nền tảng Web & DOM.'
    );
  } else if (gateType === 'qa_review' && optionId === 'deep_qa_audit') {
    check(
      'comp_tech_foundations',
      'Deep QA Regression Audit requires Programming & Error Guard Foundations.',
      'Kiểm thử hồi quy sâu yêu cầu Nền tảng Lập trình & Xử lý lỗi.'
    );
    check(
      'comp_tech_web',
      'Deep QA Regression Audit requires Web Structure & DOM Engineering.',
      'Kiểm thử hồi quy sâu yêu cầu bài học Nền tảng Web & DOM.'
    );
  } else if (gateType === 'final_review' && optionId === 'final_polish') {
    check(
      'comp_ai_models',
      'Final Release Optimization requires Understanding AI Models.',
      'Tối ưu & tinh chỉnh phát hành cuối yêu cầu bài học Hiểu Mô hình AI.'
    );
  }

  return {
    unlocked: missing.length === 0,
    missing,
    appliedCompetencyIds: applied,
  };
}

/**
 * Evaluates Academy competency prerequisites for Product Upgrades (V1.x / V2.0 / V3.0).
 * Basic bug-fix MVP patch stays accessible, while UX overhauls, feature expansions,
 * performance/refactor/security hardening, business upgrades, and Minor/Major releases
 * require relevant learned competencies.
 */
export function evaluateUpgradeCompetencies(
  params: {
    categories: string[];
    scope: 'mvp' | 'standard' | 'ambitious';
    qualityTarget?: number;
  },
  academy: PlayerAcademyState | undefined | null,
  skills?: Record<SkillId, SkillState>
): {
  ok: boolean;
  isBasicBugFixPatch: boolean;
  requiredLessonIds: string[];
  missing: MissingCompetencyDetail[];
  satisfiedCompetencies: CompetencyDefinition[];
} {
  const snap = evaluatePlayerCompetencies(academy, skills);
  const cats = params.categories.length > 0 ? params.categories : ['bug_fixes'];
  const qTarget = params.qualityTarget ?? 80;

  const requiredMap = new Map<CompetencyId, { reasonEn: string; reasonVi: string }>();
  const addReq = (compId: CompetencyId, reasonEn: string, reasonVi: string) => {
    if (!requiredMap.has(compId)) {
      requiredMap.set(compId, { reasonEn, reasonVi });
    }
  };

  if (cats.includes('ui_ux')) {
    addReq(
      'comp_design_foundations',
      'UI/UX improvements require UI/UX Design Foundations.',
      'Nâng cấp giao diện UI/UX yêu cầu hoàn thành Nền tảng Thiết kế UI/UX.'
    );
    if (params.scope !== 'mvp') {
      addReq(
        'comp_ui_hierarchy',
        'Minor/Major UI/UX overhauls require Visual Hierarchy mastery.',
        'Đại tu UI/UX ở quy mô Chuẩn/Đột phá yêu cầu bài học Phân cấp Thị giác.'
      );
    }
  }

  if (cats.includes('new_features')) {
    addReq(
      'comp_prod_thinking',
      'Shipping new product features requires Outcome-First Product Thinking.',
      'Bổ sung tính năng mới yêu cầu hoàn thành bài học Tư duy Sản phẩm.'
    );
    if (params.scope !== 'mvp') {
      addReq(
        'comp_prod_research',
        'Minor/Major feature expansions require Behavioral User Research.',
        'Mở rộng tính năng quy mô Chuẩn/Đột phá yêu cầu bài học Nghiên cứu Người dùng.'
      );
    }
  }

  if (cats.includes('performance')) {
    addReq(
      'comp_tech_foundations',
      'Performance optimization requires Programming & Error Guard Foundations.',
      'Tối ưu hiệu năng yêu cầu hoàn thành Nền tảng Lập trình.'
    );
  }

  if (cats.includes('refactoring') || cats.includes('security_reliability')) {
    addReq(
      'comp_tech_foundations',
      'Refactoring & Reliability hardening require Programming Foundations.',
      'Tái cấu trúc & Bảo mật yêu cầu Nền tảng Lập trình.'
    );
    addReq(
      'comp_tech_web',
      'Refactoring & Reliability hardening require Web Structure & DOM Engineering.',
      'Tái cấu trúc & Bảo mật yêu cầu bài học Nền tảng Web & Cấu trúc DOM.'
    );
  }

  if (cats.includes('content_business')) {
    addReq(
      'comp_biz_foundations',
      'Content & Business upgrades require Business Foundations.',
      'Nâng cấp Nội dung & Kinh doanh yêu cầu Nền tảng Kinh doanh.'
    );
    if (params.scope !== 'mvp') {
      addReq(
        'comp_biz_monetization',
        'Minor/Major monetization upgrades require Monetization Models mastery.',
        'Nâng cấp mô hình doanh thu quy mô lớn yêu cầu bài học Mô hình Kiếm tiền.'
      );
    }
  }

  if (params.scope === 'standard' && requiredMap.size === 0) {
    addReq(
      'comp_tech_foundations',
      'Minor Releases (v1.1 / v2.0) require Programming Foundations.',
      'Bản phát hành Chuẩn (Minor Release) yêu cầu Nền tảng Lập trình.'
    );
  }

  if (params.scope === 'ambitious') {
    addReq(
      'comp_ui_hierarchy',
      'Major Upgrades (v2.0 / v3.0) require Visual Hierarchy & Contrast mastery.',
      'Nâng cấp Đột phá (Major v2.0/v3.0) yêu cầu bài học Phân cấp Thị giác.'
    );
    addReq(
      'comp_tech_web',
      'Major Upgrades (v2.0 / v3.0) require Web Structure & DOM Engineering.',
      'Nâng cấp Đột phá (Major v2.0/v3.0) yêu cầu bài học Nền tảng Web & DOM.'
    );
    addReq(
      'comp_prod_research',
      'Major Upgrades (v2.0 / v3.0) require Behavioral User Research.',
      'Nâng cấp Đột phá (Major v2.0/v3.0) yêu cầu bài học Nghiên cứu Người dùng.'
    );
    addReq(
      'comp_ai_models',
      'Major Upgrades (v2.0 / v3.0) require Understanding AI Models.',
      'Nâng cấp Đột phá (Major v2.0/v3.0) yêu cầu bài học Hiểu Mô hình AI.'
    );
  }

  if (qTarget >= 86) {
    addReq(
      'comp_design_foundations',
      'Targeting 86+ quality requires UI/UX Design Foundations.',
      'Mục tiêu chất lượng ≥86 yêu cầu Nền tảng Thiết kế UI/UX.'
    );
    addReq(
      'comp_tech_foundations',
      'Targeting 86+ quality requires Programming Foundations.',
      'Mục tiêu chất lượng ≥86 yêu cầu Nền tảng Lập trình.'
    );
  }

  if (qTarget >= 92) {
    addReq(
      'comp_ui_hierarchy',
      'Targeting 5★ quality (92+) requires Visual Hierarchy mastery.',
      'Mục tiêu chất lượng 5★ (≥92) yêu cầu bài học Phân cấp Thị giác.'
    );
    addReq(
      'comp_tech_web',
      'Targeting 5★ quality (92+) requires Web Structure & DOM Engineering.',
      'Mục tiêu chất lượng 5★ (≥92) yêu cầu bài học Nền tảng Web & DOM.'
    );
    addReq(
      'comp_ai_models',
      'Targeting 5★ quality (92+) requires Understanding AI Models.',
      'Mục tiêu chất lượng 5★ (≥92) yêu cầu bài học Hiểu Mô hình AI.'
    );
  }

  const isBasicBugFixPatch = requiredMap.size === 0;
  const requiredLessonIds: string[] = [];
  const missing: MissingCompetencyDetail[] = [];
  const satisfiedCompetencies: CompetencyDefinition[] = [];

  for (const [compId, reason] of requiredMap.entries()) {
    const def = COMPETENCY_BY_ID[compId];
    requiredLessonIds.push(def.lessonId);
    if (snap.byId[compId].acquired) {
      satisfiedCompetencies.push(def);
    } else {
      missing.push(buildMissingDetail(compId, reason.reasonEn, reason.reasonVi));
    }
  }

  return {
    ok: missing.length === 0,
    isBasicBugFixPatch,
    requiredLessonIds,
    missing,
    satisfiedCompetencies,
  };
}

/**
 * Evaluates Business Academy competency gating for Marketing Campaigns.
 * Basic launch traction (`mkt_community`, `mkt_social`, `mkt_outreach`) stays open;
 * Growth & Scaling campaigns unlock with Business Foundations and Monetization Models.
 */
export function evaluateMarketingCampaignCompetency(
  campaignId: string,
  academy: PlayerAcademyState | undefined | null,
  skills?: Record<SkillId, SkillState>
): {
  unlocked: boolean;
  tier: CapabilityTier;
  missing: MissingCompetencyDetail[];
  appliedCompetencyId?: CompetencyId;
} {
  const snap = evaluatePlayerCompetencies(academy, skills);
  const growthIds = new Set(['mkt_seo', 'mkt_content', 'mkt_email', 'mkt_research']);
  const scalingIds = new Set(['mkt_landing', 'mkt_launch', 'mkt_ads', 'mkt_creator']);

  if (scalingIds.has(campaignId)) {
    const acquired = snap.byId.comp_biz_monetization.acquired;
    return {
      unlocked: acquired,
      tier: 'advanced',
      appliedCompetencyId: acquired ? 'comp_biz_monetization' : undefined,
      missing: acquired
        ? []
        : [
            buildMissingDetail(
              'comp_biz_monetization',
              'Scaling campaigns (Launch, Ads, Creator, Landing CRO) require Monetization & Pricing knowledge.',
              'Chiến dịch tăng trưởng mạnh (Ra mắt, Quảng cáo, Creator, Landing) yêu cầu bài học Mô hình Kiếm tiền.'
            ),
          ],
    };
  }

  if (growthIds.has(campaignId)) {
    const acquired = snap.byId.comp_biz_foundations.acquired;
    return {
      unlocked: acquired,
      tier: 'intermediate',
      appliedCompetencyId: acquired ? 'comp_biz_foundations' : undefined,
      missing: acquired
        ? []
        : [
            buildMissingDetail(
              'comp_biz_foundations',
              'Structured growth campaigns (SEO, Content, Email, Research) require Business Foundations.',
              'Chiến dịch tăng trưởng bài bản (SEO, Nội dung, Email, Nghiên cứu) yêu cầu Nền tảng Kinh doanh.'
            ),
          ],
    };
  }

  return {
    unlocked: true,
    tier: 'basic',
    missing: [],
  };
}

/**
 * Grounded 5-dimension quality model for Demo Edition.
 * Prevents arbitrary 5★ inflation from clicking options or completing unrelated lessons.
 * Rewards genuine alignment between learned competencies, applied development decisions,
 * clean QA execution, and product focus.
 */
export function evaluateGroundedProjectQuality(params: {
  academy: PlayerAcademyState | undefined | null;
  skills?: Record<SkillId, SkillState>;
  scope: 'mvp' | 'standard' | 'ambitious';
  priority: 'speed' | 'balanced' | 'quality';
  contextFocusMode?: 'focused' | 'auto' | 'bloated';
  modelCapabilityScore: number;
  openDefects: number;
  criticalDefects?: number;
  knownLimitations: number;
  appliedDecisions: string[];
  pmfScore?: number;
  isUpgrade?: boolean;
  upgradeCategories?: string[];
  previousQualityScore?: number;
}): ProjectQualityBreakdown {
  const snap = evaluatePlayerCompetencies(params.academy, params.skills);
  const caps = snap.dimensionCaps;
  const decisions = new Set(params.appliedDecisions);
  const modelNorm = Math.max(0, Math.min(1, (params.modelCapabilityScore - 70) / 26));
  const priorityBonus = params.priority === 'quality' ? 4 : params.priority === 'speed' ? -2 : 1;
  const upgradeCats = new Set(params.upgradeCategories ?? []);

  // 1. Product Clarity & Fit (20%)
  const prodBase =
    60 +
    (snap.trackAcquiredCount.product >= 1 ? 11 : 0) +
    (snap.trackAcquiredCount.product >= 2 ? 9 : 0) +
    (snap.trackAppliedCount.product >= 1 ? 4 : 0) +
    (decisions.has('add_feature') ? 4 : 0) +
    (params.scope === 'ambitious' ? 3 : params.scope === 'standard' ? 2 : 0) +
    (typeof params.pmfScore === 'number' ? Math.round((params.pmfScore - 60) * 0.14) : 2) +
    (params.isUpgrade && upgradeCats.has('new_features') ? 5 : 0);
  const productClarity = Math.max(48, Math.min(caps.productClarity, Math.round(prodBase)));

  // 2. Design & UX Craft (25%)
  const designBase =
    59 +
    (snap.trackAcquiredCount.design >= 1 ? 12 : 0) +
    (snap.trackAcquiredCount.design >= 2 ? 10 : 0) +
    (snap.trackAppliedCount.design >= 1 ? 4 : 0) +
    (decisions.has('revise_design') ? 5 : 0) +
    (decisions.has('polish_hierarchy') ? 6 : 0) +
    (decisions.has('design_selected') ? 3 : 0) +
    priorityBonus +
    (params.isUpgrade && upgradeCats.has('ui_ux') ? 6 : 0);
  const designUx = Math.max(48, Math.min(caps.designUx, Math.round(designBase)));

  // 3. Technical & Architecture Stability (25%)
  const techBase =
    59 +
    Math.round(modelNorm * 7) +
    (snap.trackAcquiredCount.technical >= 1 ? 11 : 0) +
    (snap.trackAcquiredCount.technical >= 2 ? 10 : 0) +
    (snap.trackAppliedCount.technical >= 1 ? 4 : 0) +
    (decisions.has('harden_arch') ? 5 : 0) +
    (decisions.has('refactor_code') ? 5 : 0) +
    priorityBonus +
    (params.isUpgrade &&
    (upgradeCats.has('performance') ||
      upgradeCats.has('refactoring') ||
      upgradeCats.has('security_reliability'))
      ? 6
      : 0);
  const technicalStability = Math.max(48, Math.min(caps.technicalStability, Math.round(techBase)));

  // 4. Testing & Reliability (15%)
  const defectPenalty =
    params.openDefects * 8 +
    (params.criticalDefects ?? 0) * 14 +
    params.knownLimitations * 7;
  const qaBase =
    63 +
    (snap.trackAcquiredCount.technical >= 1 ? 10 : 0) +
    (snap.trackAcquiredCount.technical >= 2 ? 9 : 0) +
    (decisions.has('request_fixes') ? 4 : 0) +
    (decisions.has('deep_qa_audit') ? 7 : 0) +
    (params.openDefects === 0 && params.knownLimitations === 0 ? 4 : 0) +
    (params.isUpgrade && (upgradeCats.has('bug_fixes') || upgradeCats.has('security_reliability'))
      ? 5
      : 0) -
    defectPenalty;
  const testingReliability = Math.max(
    35,
    Math.min(
      params.openDefects > 0 ? Math.min(72, caps.testingReliability) : caps.testingReliability,
      Math.round(qaBase)
    )
  );

  // 5. AI Execution Efficiency (15%)
  const ctxAdj =
    params.contextFocusMode === 'focused'
      ? 3
      : params.contextFocusMode === 'bloated'
      ? -6
      : 0;
  const aiBase =
    60 +
    Math.round(modelNorm * 6) +
    (snap.trackAcquiredCount.ai >= 1 ? 11 : 0) +
    (snap.trackAcquiredCount.ai >= 2 ? 10 : 0) +
    (snap.trackAppliedCount.ai >= 1 ? 4 : 0) +
    (decisions.has('final_polish') ? 5 : 0) +
    ctxAdj;
  const aiExecution = Math.max(46, Math.min(caps.aiExecution, Math.round(aiBase)));

  const rawWeighted =
    productClarity * 0.2 +
    designUx * 0.25 +
    technicalStability * 0.25 +
    testingReliability * 0.15 +
    aiExecution * 0.15;

  const achievableCeiling = Math.round(
    caps.productClarity * 0.2 +
      caps.designUx * 0.25 +
      caps.technicalStability * 0.25 +
      caps.testingReliability * 0.15 +
      caps.aiExecution * 0.15
  );

  let overallScore = Math.round(Math.min(achievableCeiling, rawWeighted));

  // Hard defect & limitation integrity caps (even mastered founders cannot get 5★ with open bugs)
  if ((params.criticalDefects ?? 0) > 0) {
    overallScore = Math.min(overallScore, 64);
  } else if (params.openDefects > 0) {
    overallScore = Math.min(overallScore, 75);
  } else if (params.knownLimitations > 0) {
    overallScore = Math.min(overallScore, 80);
  }

  // Ensure an upgrade with genuinely higher applied competencies never regresses unexpectedly
  if (
    params.isUpgrade &&
    typeof params.previousQualityScore === 'number' &&
    params.openDefects === 0 &&
    params.knownLimitations === 0
  ) {
    const floorUpgrade = Math.min(achievableCeiling, params.previousQualityScore);
    overallScore = Math.max(overallScore, floorUpgrade);
  }

  overallScore = Math.max(45, Math.min(98, overallScore));

  // Map grounded quality score -> honest maximum expected star band
  const maxExpectedStars =
    overallScore >= 90
      ? 5.0
      : overallScore >= 80
      ? 4.4
      : overallScore >= 74
      ? 3.8
      : 3.4;

  const dims: Array<{
    key: ProjectQualityBreakdown['strongestDimension'];
    val: number;
  }> = [
    { key: 'productClarity', val: productClarity },
    { key: 'designUx', val: designUx },
    { key: 'technicalStability', val: technicalStability },
    { key: 'testingReliability', val: testingReliability },
    { key: 'aiExecution', val: aiExecution },
  ];
  dims.sort((a, b) => a.val - b.val);

  return {
    productClarity,
    designUx,
    technicalStability,
    testingReliability,
    aiExecution,
    overallScore,
    achievableCeiling,
    maxExpectedStars,
    weakestDimension: dims[0].key,
    strongestDimension: dims[dims.length - 1].key,
    appliedCompetencies: snap.acquiredIds,
  };
}

/**
 * Maps runtime project mistakes strictly to playable Demo-curated concepts when
 * running in Demo Edition, preventing dead-end links to locked Full Game lessons.
 */
export function resolveDemoSafeConceptForMistake(
  mistakeType: LearningRecommendation['mistakeType']
): {
  lessonId: string;
  conceptId: string;
  titleEn: string;
  titleVi: string;
  reasonEn: string;
  reasonVi: string;
} {
  switch (mistakeType) {
    case 'poor_ui_hierarchy':
      return {
        lessonId: 'lesson_ui_hierarchy',
        conceptId: 'ui_hierarchy',
        titleEn: 'Recommended: Visual Hierarchy & UI/UX Polish',
        titleVi: 'Khuyến nghị: Phân cấp Thị giác & Tối ưu UI/UX',
        reasonEn: 'Visual hierarchy & layout clarity limited this build’s UX score.',
        reasonVi: 'Phân cấp thị giác và bố cục đang giới hạn điểm trải nghiệm UI/UX.',
      };
    case 'bug_regression':
      return {
        lessonId: 'lesson_tech_m1_programming',
        conceptId: 'prog_foundations',
        titleEn: 'Recommended: Programming Foundations & Error Guards',
        titleVi: 'Khuyến nghị: Nền tảng Lập trình & Chống lỗi Biên',
        reasonEn: 'Defects surfaced during QA — learn error guards to prevent regressions.',
        reasonVi: 'Phát sinh lỗi ở bước QA — học cơ chế bảo vệ hàm để giảm lỗi hồi quy.',
      };
    case 'weak_scope':
    case 'hallucination_claim':
      return {
        lessonId: 'lesson_prod_m1_thinking',
        conceptId: 'product_thinking',
        titleEn: 'Recommended: Outcome-First Product Thinking',
        titleVi: 'Khuyến nghị: Tư duy Sản phẩm Theo Giá trị',
        reasonEn: 'Sharpen problem-outcome clarity before expanding product scope.',
        reasonVi: 'Làm rõ vấn đề cốt lõi và kết quả người dùng trước khi mở rộng phạm vi.',
      };
    case 'poor_unit_economics':
      return {
        lessonId: 'lesson_biz_m2_monetization',
        conceptId: 'monetization_models',
        titleEn: 'Recommended: Monetization Models & Value Pricing',
        titleVi: 'Khuyến nghị: Mô hình Kiếm tiền & Định giá Giá trị',
        reasonEn: 'Align pricing model with delivered value to strengthen product revenue.',
        reasonVi: 'Chọn mô hình doanh thu tương xứng giá trị để cải thiện biên lợi nhuận.',
      };
    case 'bloated_context':
    case 'redundant_agents':
      return {
        lessonId: 'lesson_ai_l2_models',
        conceptId: 'understanding_models',
        titleEn: 'Recommended: Understanding AI Models & Cost Trade-offs',
        titleVi: 'Khuyến nghị: Hiểu Mô hình AI & Tối ưu Chi phí',
        reasonEn: 'Match model tier & context discipline to reduce wasted tokens.',
        reasonVi: 'Chọn đúng hạng Model và ngữ cảnh gọn để giảm lãng phí token.',
      };
    case 'weak_prompt':
    default:
      return {
        lessonId: 'lesson_ai_l1_foundations',
        conceptId: 'ai_foundations',
        titleEn: 'Recommended: AI Foundations & Clear Direction',
        titleVi: 'Khuyến nghị: Nền tảng AI & Định hướng Rõ ràng',
        reasonEn: 'Clearer AI workflow foundations improve implementation precision.',
        reasonVi: 'Nắm vững nền tảng AI giúp Agent thực thi chính xác và ít phải sửa lại.',
      };
  }
}

export interface ProductCoachingRecommendation {
  lessonId: string;
  conceptId: string;
  track: SkillId;
  competencyId: CompetencyId;
  lessonTitleEn: string;
  lessonTitleVi: string;
  weaknessEn: string;
  weaknessVi: string;
  impactEn: string;
  impactVi: string;
}

export interface PostReleaseProductCoaching {
  productId: string;
  qualityScore: number;
  estimatedStarBand: string;
  strongestAreaEn: string;
  strongestAreaVi: string;
  weakestAreaEn: string;
  weakestAreaVi: string;
  summaryEn: string;
  summaryVi: string;
  recommendations: ProductCoachingRecommendation[];
  allCoreCompetenciesLearned: boolean;
}

const DIM_LABELS: Record<
  ProjectQualityBreakdown['strongestDimension'],
  { en: string; vi: string }
> = {
  productClarity: { en: 'Product Clarity & Fit', vi: 'Định vị & Giá trị Sản phẩm' },
  designUx: { en: 'Design & UI/UX Craft', vi: 'Thiết kế & Trải nghiệm UI/UX' },
  technicalStability: { en: 'Technical & Architecture', vi: 'Kỹ thuật & Kiến trúc' },
  testingReliability: { en: 'QA & Reliability', vi: 'Kiểm thử & Độ ổn định' },
  aiExecution: { en: 'AI Execution Efficiency', vi: 'Hiệu quả Điều phối AI' },
};

/**
 * Generates concise, metric-backed post-release feedback for a launched product
 * pointing directly to the exact Demo Academy lessons that will improve V2.0 or Product 2.
 */
export function buildPostReleaseProductCoaching(params: {
  productId: string;
  qualityScore: number;
  knownIssuesCount: number;
  publicUserRating: number | null;
  monetizationModel?: string;
  qualityBreakdown?: ProjectQualityBreakdown;
  academy: PlayerAcademyState | undefined | null;
  skills?: Record<SkillId, SkillState>;
  locale?: Locale;
}): PostReleaseProductCoaching {
  const snap = evaluatePlayerCompetencies(params.academy, params.skills);
  const breakdown =
    params.qualityBreakdown ??
    evaluateGroundedProjectQuality({
      academy: params.academy,
      skills: params.skills,
      scope: 'mvp',
      priority: 'balanced',
      modelCapabilityScore: 84,
      openDefects: params.knownIssuesCount,
      knownLimitations: params.knownIssuesCount,
      appliedDecisions: [],
    });

  const recs: ProductCoachingRecommendation[] = [];
  const pushComp = (
    compId: CompetencyId,
    weaknessEn: string,
    weaknessVi: string,
    impactEn: string,
    impactVi: string
  ) => {
    if (recs.some((r) => r.competencyId === compId)) return;
    if (snap.byId[compId].acquired) return;
    const def = COMPETENCY_BY_ID[compId];
    const titles = getLessonTitleById(def.lessonId);
    recs.push({
      lessonId: def.lessonId,
      conceptId: def.conceptId,
      track: def.track,
      competencyId: compId,
      lessonTitleEn: titles.en,
      lessonTitleVi: titles.vi,
      weaknessEn,
      weaknessVi,
      impactEn,
      impactVi,
    });
  };

  // Prioritize weaknesses strictly grounded in actual metrics & quality dimensions
  if (breakdown.designUx < 82) {
    if (!snap.byId.comp_design_foundations.acquired) {
      pushComp(
        'comp_design_foundations',
        `Design & UX scored ${breakdown.designUx}/100 (Basic tier cap).`,
        `Thiết kế & UX đạt ${breakdown.designUx}/100 (đang chạm trần Cơ bản).`,
        'Unlocks UI/UX upgrades, UX refinement passes, and raises Design ceiling to 85+.',
        'Mở khóa nâng cấp UI/UX, tinh chỉnh thiết kế và nâng trần Thiết kế lên 85+.'
      );
    } else if (!snap.byId.comp_ui_hierarchy.acquired) {
      pushComp(
        'comp_ui_hierarchy',
        `Design & UX scored ${breakdown.designUx}/100 — Visual Hierarchy needed for 5★ UX.`,
        `Thiết kế & UX đạt ${breakdown.designUx}/100 — cần Phân cấp Thị giác để đạt UX 5★.`,
        'Unlocks Visual Hierarchy polish & Major UI/UX v2.0 upgrades.',
        'Mở khóa tinh chỉnh Phân cấp Thị giác & đại tu UI/UX v2.0.'
      );
    }
  }

  if (breakdown.technicalStability < 82 || params.knownIssuesCount > 0) {
    if (!snap.byId.comp_tech_foundations.acquired) {
      pushComp(
        'comp_tech_foundations',
        params.knownIssuesCount > 0
          ? `${params.knownIssuesCount} open issue(s) & Technical scored ${breakdown.technicalStability}/100.`
          : `Technical stability scored ${breakdown.technicalStability}/100 (Basic tier cap).`,
        params.knownIssuesCount > 0
          ? `Còn ${params.knownIssuesCount} lỗi mở & Kỹ thuật đạt ${breakdown.technicalStability}/100.`
          : `Độ ổn định Kỹ thuật đạt ${breakdown.technicalStability}/100 (trần Cơ bản).`,
        'Unlocks Architecture Hardening, Performance upgrades & lowers QA defect risk.',
        'Mở khóa Tăng cường Kiến trúc, nâng cấp Hiệu năng & giảm rủi ro lỗi QA.'
      );
    } else if (!snap.byId.comp_tech_web.acquired) {
      pushComp(
        'comp_tech_web',
        `Technical scored ${breakdown.technicalStability}/100 — deeper DOM/Web structure unlocks 5★ stability.`,
        `Kỹ thuật đạt ${breakdown.technicalStability}/100 — học Cấu trúc Web để đạt độ ổn định 5★.`,
        'Unlocks Deep QA Audits, Refactoring & Security upgrades.',
        'Mở khóa Kiểm thử hồi quy sâu QA, Tái cấu trúc & Bảo mật.'
      );
    }
  }

  if (breakdown.productClarity < 82) {
    if (!snap.byId.comp_prod_thinking.acquired) {
      pushComp(
        'comp_prod_thinking',
        `Product Clarity scored ${breakdown.productClarity}/100.`,
        `Định vị Sản phẩm đạt ${breakdown.productClarity}/100.`,
        'Unlocks New Feature upgrades & structured stretch scoping.',
        'Mở khóa nâng cấp Tính năng mới & mở rộng phạm vi chuẩn xác.'
      );
    } else if (!snap.byId.comp_prod_research.acquired) {
      pushComp(
        'comp_prod_research',
        `Product Clarity scored ${breakdown.productClarity}/100 — user research lifts PMF & ratings.`,
        `Định vị Sản phẩm đạt ${breakdown.productClarity}/100 — nghiên cứu người dùng giúp tăng PMF.`,
        'Unlocks Minor/Major Feature releases & improves customer expectation fit.',
        'Mở khóa phát hành tính năng v2.0 & khớp kỳ vọng người dùng.'
      );
    }
  }

  if (!snap.byId.comp_biz_foundations.acquired) {
    pushComp(
      'comp_biz_foundations',
      'Only basic launch marketing is unlocked — structured growth channels require Business Foundations.',
      'Hiện chỉ mở Marketing cơ bản — kênh tăng trưởng bài bản cần Nền tảng Kinh doanh.',
      'Unlocks SEO, Content, Email & Competitor Research campaigns.',
      'Mở khóa chiến dịch SEO, Nội dung, Email & Nghiên cứu thị trường.'
    );
  } else if (!snap.byId.comp_biz_monetization.acquired) {
    pushComp(
      'comp_biz_monetization',
      'Advanced monetization (SaaS/B2B) & scaling launch campaigns remain locked.',
      'Mô hình SaaS/B2B và chiến dịch tăng trưởng mạnh chưa được mở khóa.',
      'Unlocks SaaS/B2B pricing models & Launch/Ads/Creator growth campaigns.',
      'Mở khóa mô hình SaaS/B2B & chiến dịch Ra mắt/Quảng cáo/Creator.'
    );
  }

  if (breakdown.aiExecution < 84) {
    if (!snap.byId.comp_ai_foundations.acquired) {
      pushComp(
        'comp_ai_foundations',
        `AI Execution Efficiency scored ${breakdown.aiExecution}/100.`,
        `Hiệu quả Điều phối AI đạt ${breakdown.aiExecution}/100.`,
        'Improves prompt accuracy and lays the foundation for Autonomous execution.',
        'Tăng độ chính xác prompt và đặt nền tảng cho chế độ Tự chủ cao.'
      );
    } else if (!snap.byId.comp_ai_models.acquired) {
      pushComp(
        'comp_ai_models',
        `AI Execution scored ${breakdown.aiExecution}/100 — model selection unlocks Final Polish & 5★ releases.`,
        `Hiệu quả AI đạt ${breakdown.aiExecution}/100 — chọn đúng Model mở khóa Tinh chỉnh cuối 5★.`,
        'Unlocks Final Release Polish, Autonomous mode & Major v2.0 upgrades.',
        'Mở khóa Tinh chỉnh bàn giao cuối, chế độ Tự chủ & nâng cấp v2.0.'
      );
    }
  }

  const strongLbl = DIM_LABELS[breakdown.strongestDimension];
  const weakLbl = DIM_LABELS[breakdown.weakestDimension];
  const estimatedStarBand =
    params.qualityScore >= 90
      ? '4.6★–5.0★'
      : params.qualityScore >= 80
      ? '4.0★–4.5★'
      : params.qualityScore >= 73
      ? '3.4★–3.9★'
      : '2.8★–3.4★';

  const summaryEn =
    recs.length === 0
      ? `Strong multi-track mastery (${params.qualityScore}/100). Apply upgrades and clean QA to sustain 5★ quality.`
      : `Current quality is ${params.qualityScore}/100 (${estimatedStarBand} potential). Complete targeted Academy lessons below to unlock higher-tier methods for V2.0 or your next product.`;

  const summaryVi =
    recs.length === 0
      ? `Năng lực đa kỹ năng rất vững (${params.qualityScore}/100). Duy trì QA sạch và nâng cấp để giữ vững chuẩn 5★.`
      : `Chất lượng hiện đạt ${params.qualityScore}/100 (tiềm năng ${estimatedStarBand}). Hoàn thành các bài Học viện gợi ý bên dưới để mở khóa phương pháp nâng cao cho V2.0 hoặc sản phẩm tiếp theo.`;

  void isVietnameseLocale(params.locale ?? 'en');

  return {
    productId: params.productId,
    qualityScore: params.qualityScore,
    estimatedStarBand,
    strongestAreaEn: `${strongLbl.en} (${breakdown[breakdown.strongestDimension]}/100)`,
    strongestAreaVi: `${strongLbl.vi} (${breakdown[breakdown.strongestDimension]}/100)`,
    weakestAreaEn: `${weakLbl.en} (${breakdown[breakdown.weakestDimension]}/100)`,
    weakestAreaVi: `${weakLbl.vi} (${breakdown[breakdown.weakestDimension]}/100)`,
    summaryEn,
    summaryVi,
    recommendations: recs.slice(0, 3),
    allCoreCompetenciesLearned: snap.acquiredIds.length >= COMPETENCY_REGISTRY.length,
  };
}
