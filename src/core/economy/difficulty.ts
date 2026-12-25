import profilesData from '../../../game-data/difficulty/profiles.json';
import { isLessonCanonicallyCompleted } from '../academy/quizEngine';
import type { PlayerAcademyState } from '../academy/types';
import type {
  DifficultyId,
  DifficultyProfile,
  HardModeActionKey,
  MarketResearchDepth,
} from './types';

export const DIFFICULTY_PROFILES: Record<DifficultyId, DifficultyProfile> = Object.fromEntries(
  (profilesData.profiles as DifficultyProfile[]).map((p) => [p.id, p])
) as Record<DifficultyId, DifficultyProfile>;

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ['easy', 'normal', 'hard'] as const;

export const RESEARCH_DEPTH_RANK: Record<MarketResearchDepth, number> = {
  quick: 1,
  standard: 2,
  deep: 3,
};

export function normalizeDifficulty(raw: unknown): DifficultyId {
  if (raw === 'easy' || raw === 'normal' || raw === 'hard') return raw;
  return 'normal';
}

export function getDifficultyProfile(difficulty?: DifficultyId): DifficultyProfile {
  return DIFFICULTY_PROFILES[normalizeDifficulty(difficulty)];
}

export function getMinimumResearchDepth(difficulty?: DifficultyId): MarketResearchDepth {
  return getDifficultyProfile(difficulty).minResearchDepth;
}

export function meetsResearchDepthRequirement(
  completedDepth: MarketResearchDepth,
  difficulty?: DifficultyId
): boolean {
  return RESEARCH_DEPTH_RANK[completedDepth] >= RESEARCH_DEPTH_RANK[getMinimumResearchDepth(difficulty)];
}

export function getEffectiveDifficultyStartingMoney(
  baseUsd: number,
  difficulty?: DifficultyId
): number {
  const id = normalizeDifficulty(difficulty);
  if (id === 'normal') return baseUsd;
  return DIFFICULTY_PROFILES[id].startingCashUsd;
}

export function getEffectiveDifficultyWeeklyExpenses(
  baseUsd: number,
  difficulty?: DifficultyId
): number {
  return Math.round(baseUsd * getDifficultyProfile(difficulty).livingCostMult * 100) / 100;
}

export function getEffectiveDifficultyJobPay(
  baseUsd: number,
  difficulty?: DifficultyId
): number {
  return Math.round(baseUsd * getDifficultyProfile(difficulty).jobIncomeMult * 100) / 100;
}

export interface HardModeCurriculumRequirement {
  actionKey: HardModeActionKey;
  labelEn: string;
  labelVi: string;
  requiredLessonIds: string[];
  requiredGlossaryConceptKeys: string[];
  requiresVideoCompletion: boolean;
}

/**
 * Formal Hard Mode mandatory curriculum mapped directly to existing Academy lessons
 * across all 5 tracks (Design, Technical, Product, Business, AI) and Glossary videos.
 * Clicking a lesson never unlocks an action — real completion (video + assessment) is required.
 */
export const HARD_MODE_MANDATORY_CURRICULUM: readonly HardModeCurriculumRequirement[] = [
  {
    actionKey: 'deep_research_interpretation',
    labelEn: 'Market Research & Product Discovery',
    labelVi: 'Nghiên cứu Thị trường & Khám phá Sản phẩm',
    requiredLessonIds: ['lesson_prod_m1_thinking', 'lesson_prod_m2_research'],
    requiredGlossaryConceptKeys: ['mvp_scope'],
    requiresVideoCompletion: true,
  },
  {
    actionKey: 'advanced_scope',
    labelEn: 'Product Planning & Business Economics',
    labelVi: 'Hoạch định Sản phẩm & Kinh tế Doanh nghiệp',
    requiredLessonIds: ['lesson_biz_m1_foundations', 'lesson_biz_m2_monetization'],
    requiredGlossaryConceptKeys: ['business_funnel'],
    requiresVideoCompletion: true,
  },
  {
    actionKey: 'advanced_design',
    labelEn: 'UI/UX Foundations & Visual Hierarchy',
    labelVi: 'Nền tảng UI/UX & Phân cấp Thị giác',
    requiredLessonIds: ['lesson_design_m1_foundations', 'lesson_ui_hierarchy'],
    requiredGlossaryConceptKeys: ['ui_hierarchy'],
    requiresVideoCompletion: true,
  },
  {
    actionKey: 'advanced_implementation',
    labelEn: 'Technical Foundations & AI Workflows',
    labelVi: 'Nền tảng Kỹ thuật & Quy trình AI',
    requiredLessonIds: ['lesson_tech_m1_programming', 'lesson_ai_m1_models'],
    requiredGlossaryConceptKeys: ['llm_core', 'tokens'],
    requiresVideoCompletion: true,
  },
  {
    actionKey: 'advanced_qa_security',
    labelEn: 'Web Engineering, QA & Security',
    labelVi: 'Kỹ thuật Web, QA & Bảo mật',
    requiredLessonIds: ['lesson_tech_m2_web'],
    requiredGlossaryConceptKeys: ['context_window'],
    requiresVideoCompletion: true,
  },
] as const;

export function getAllHardModeMandatoryLessonIds(): string[] {
  const ids = new Set<string>();
  for (const req of HARD_MODE_MANDATORY_CURRICULUM) {
    for (const lid of req.requiredLessonIds) ids.add(lid);
  }
  return Array.from(ids);
}

export interface HardModeGateEvaluation {
  allowed: boolean;
  actionKey: HardModeActionKey;
  missingLessonIds: string[];
  missingVideoLessonIds: string[];
  missingGlossaryKeys: string[];
  completedCount: number;
  totalRequiredCount: number;
  reasonEn?: string;
  reasonVi?: string;
}

export function isLessonVideoActuallyCompleted(
  academy: PlayerAcademyState | undefined,
  lessonId: string
): boolean {
  const prog = academy?.lessonProgress?.[lessonId];
  if (!prog) return false;
  if (prog.videoCompletedAtSimMs != null) return true;
  if (typeof prog.videoWatchedPct === 'number' && prog.videoWatchedPct >= 0.85) return true;
  // Backward compatibility: canonically completed lessons with no video tracking recorded yet
  return false;
}

export function evaluateHardModeGate(
  difficulty: DifficultyId | undefined,
  academy: PlayerAcademyState | undefined,
  actionKey: HardModeActionKey
): HardModeGateEvaluation {
  const profile = getDifficultyProfile(difficulty);
  const req = HARD_MODE_MANDATORY_CURRICULUM.find((r) => r.actionKey === actionKey);
  if (!profile.hardAcademyGating || !req) {
    return {
      allowed: true,
      actionKey,
      missingLessonIds: [],
      missingVideoLessonIds: [],
      missingGlossaryKeys: [],
      completedCount: req?.requiredLessonIds.length ?? 0,
      totalRequiredCount: req?.requiredLessonIds.length ?? 0,
    };
  }

  const missingLessonIds: string[] = [];
  const missingVideoLessonIds: string[] = [];
  const missingGlossaryKeys: string[] = [];
  const watchedGlossary = new Set(academy?.watchedGlossaryVideoIds ?? []);

  for (const lessonId of req.requiredLessonIds) {
    const done = Boolean(academy && isLessonCanonicallyCompleted(academy, lessonId));
    if (!done) {
      missingLessonIds.push(lessonId);
    }
    if (req.requiresVideoCompletion && !isLessonVideoActuallyCompleted(academy, lessonId)) {
      missingVideoLessonIds.push(lessonId);
    }
  }

  for (const conceptKey of req.requiredGlossaryConceptKeys) {
    if (!watchedGlossary.has(conceptKey)) {
      missingGlossaryKeys.push(conceptKey);
    }
  }

  const totalRequiredCount = req.requiredLessonIds.length + req.requiredGlossaryConceptKeys.length;
  const missingUnique = new Set([...missingLessonIds, ...missingVideoLessonIds]);
  const completedCount =
    totalRequiredCount - missingUnique.size - missingGlossaryKeys.length;

  const allowed =
    missingLessonIds.length === 0 &&
    missingVideoLessonIds.length === 0 &&
    missingGlossaryKeys.length === 0;

  return {
    allowed,
    actionKey,
    missingLessonIds,
    missingVideoLessonIds,
    missingGlossaryKeys,
    completedCount: Math.max(0, completedCount),
    totalRequiredCount,
    reasonEn: allowed
      ? undefined
      : `Hard Mode requires completing "${req.labelEn}" (${Math.max(0, completedCount)}/${totalRequiredCount}).`,
    reasonVi: allowed
      ? undefined
      : `Chế độ Khó yêu cầu hoàn thành "${req.labelVi}" (${Math.max(0, completedCount)}/${totalRequiredCount}).`,
  };
}
