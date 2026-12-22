import { isVietnameseLocale } from '../../i18n/locales';
import { ACADEMY_LESSONS, ACADEMY_QUESTIONS, getLessonsForAcademy } from '../academy/curriculum';
import type { AcademyLesson, AcademyTrackId, PlayerAcademyState } from '../academy/types';
import type {
  StudioProject,
  StudioProjectState,
} from '../projects/projectOrchestrator';
import type { UpgradeImprovementCategory } from '../products';
import { getDict } from '../../i18n';
import type { Locale } from '../../i18n/types';
import type {
  SkillId,
  SkillProgressionLedger,
  SkillState,
  SkillXpEvent,
  SkillXpSourceSystem,
} from '../../types/game';

export const SKILL_LEDGER_SCHEMA_VERSION = 2;
export const MAX_RECENT_SKILL_EVENTS = 120;
export const MAX_TRANSIENT_PROCESSED_IDS = 4000;

export const SKILL_IDS: SkillId[] = ['design', 'technical', 'product', 'business', 'ai'];

export const ACADEMY_LESSON_COMPLETION_XP: Record<AcademyTrackId, number> = {
  design: 80,
  technical: 80,
  product: 80,
  business: 80,
  ai: 65,
};

export const ACADEMY_TRACK_COMPLETION_BONUS_XP = 200;

/**
 * Authoritative single-source-of-truth XP requirement to advance from `level` to `level + 1`.
 * Smooth quadratic curve:
 * - Lv.10 -> 11: 88 XP
 * - Lv.20 -> 21: 162 XP
 * - Lv.40 -> 41: 358 XP
 * - Lv.60 -> 61: 618 XP
 * - Lv.80 -> 81: 942 XP
 * - Lv.100 -> 101: 1,330 XP
 */
export function xpRequiredForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(30 + safeLevel * 5 + safeLevel * safeLevel * 0.08);
}

export function createInitialSkillLedger(reconciledAtSimMs?: number): SkillProgressionLedger {
  return {
    schemaVersion: SKILL_LEDGER_SCHEMA_VERSION,
    processedEventIds: [],
    recentEvents: [],
    dailyCategoryXp: {},
    ...(typeof reconciledAtSimMs === 'number'
      ? { reconciledV2AtSimMs: reconciledAtSimMs }
      : {}),
  };
}

export function totalCumulativeXpForLevel(level: number): number {
  const target = Math.max(1, Math.floor(level));
  let total = 0;
  for (let lv = 1; lv < target; lv += 1) {
    total += xpRequiredForNextLevel(lv);
  }
  return total;
}

export function xpBetweenLevels(fromLevel: number, toLevel: number): number {
  const start = Math.max(1, Math.floor(fromLevel));
  const end = Math.max(start, Math.floor(toLevel));
  let total = 0;
  for (let lv = start; lv < end; lv += 1) {
    total += xpRequiredForNextLevel(lv);
  }
  return total;
}

export function getSkillProgressSnapshot(skill: SkillState): {
  level: number;
  currentXp: number;
  xpForNextLevel: number;
  progressPct: number;
  totalEarnedXp: number;
  totalXpFromProjects: number;
  totalXpFromCourses: number;
} {
  const normalized = normalizeOverflowingSkillState(skill);
  const xpForNextLevel = xpRequiredForNextLevel(normalized.level);
  const progressPct =
    xpForNextLevel > 0
      ? Math.max(0, Math.min(100, Math.round((normalized.xp / xpForNextLevel) * 100)))
      : 100;
  return {
    level: normalized.level,
    currentXp: normalized.xp,
    xpForNextLevel,
    progressPct,
    totalEarnedXp:
      Math.max(0, normalized.totalXpFromProjects) +
      Math.max(0, normalized.totalXpFromCourses),
    totalXpFromProjects: Math.max(0, normalized.totalXpFromProjects),
    totalXpFromCourses: Math.max(0, normalized.totalXpFromCourses),
  };
}

export function normalizeOverflowingSkillState(skill: SkillState): SkillState {
  let level = Math.max(1, Math.floor(skill?.level ?? 1));
  let xp = Math.max(0, Math.round(skill?.xp ?? 0));

  while (true) {
    const needed = xpRequiredForNextLevel(level);
    if (xp >= needed) {
      xp -= needed;
      level += 1;
    } else {
      break;
    }
  }

  return {
    level,
    xp,
    totalXpFromProjects: Math.max(0, Math.round(skill?.totalXpFromProjects ?? 0)),
    totalXpFromCourses: Math.max(0, Math.round(skill?.totalXpFromCourses ?? 0)),
  };
}

export function applyXpToSkillState(
  skill: SkillState,
  rawAmount: number,
  bucket: 'project' | 'course'
): { nextSkill: SkillState; levelsGained: number; xpAdded: number } {
  const base = normalizeOverflowingSkillState(skill);
  const xpAdded = Math.max(0, Math.round(rawAmount));
  if (xpAdded <= 0) {
    return { nextSkill: base, levelsGained: 0, xpAdded: 0 };
  }

  let level = base.level;
  let xp = base.xp + xpAdded;
  let levelsGained = 0;

  while (true) {
    const needed = xpRequiredForNextLevel(level);
    if (xp >= needed) {
      xp -= needed;
      level += 1;
      levelsGained += 1;
    } else {
      break;
    }
  }

  return {
    nextSkill: {
      level,
      xp,
      totalXpFromProjects:
        base.totalXpFromProjects + (bucket === 'project' ? xpAdded : 0),
      totalXpFromCourses:
        base.totalXpFromCourses + (bucket === 'course' ? xpAdded : 0),
    },
    levelsGained,
    xpAdded,
  };
}

function isPermanentEventId(id: string): boolean {
  return (
    id.startsWith('academy_') ||
    id.startsWith('proj_') ||
    id.startsWith('migrate_')
  );
}

function appendProcessedEventIds(existing: string[], added: string[]): string[] {
  if (added.length === 0) return existing;
  const seen = new Set(existing);
  const merged = [...existing];
  for (const id of added) {
    if (!seen.has(id)) {
      seen.add(id);
      merged.push(id);
    }
  }
  if (merged.length <= MAX_TRANSIENT_PROCESSED_IDS) {
    return merged;
  }
  const permanent = merged.filter(isPermanentEventId);
  const transient = merged.filter((id) => !isPermanentEventId(id));
  const transientKeep = Math.max(
    500,
    MAX_TRANSIENT_PROCESSED_IDS - permanent.length
  );
  return [...permanent, ...transient.slice(-transientKeep)];
}

export interface RecordSkillXpParams {
  skills: Record<SkillId, SkillState>;
  ledger?: SkillProgressionLedger;
  eventKeyPrefix: string;
  grants: Partial<Record<SkillId, number>>;
  bucket: 'project' | 'course';
  sourceSystem: SkillXpSourceSystem;
  sourceActivityId: string;
  simEpochMs: number;
  labelEn: string;
  labelVi: string;
  locale?: Locale;
  projectId?: string;
  productId?: string;
  completionStatus?: 'completed' | 'partial' | 'recovered';
  dailyCapKey?: string;
  dailyCapMaxXpPerSkill?: number;
}

export function recordSkillXpRewards(params: RecordSkillXpParams): {
  nextSkills: Record<SkillId, SkillState>;
  nextLedger: SkillProgressionLedger;
  grantedBySkill: Partial<Record<SkillId, number>>;
  totalGranted: number;
  levelUps: string[];
  newlyProcessed: boolean;
} {
  const baseLedger = params.ledger ?? createInitialSkillLedger();
  const processedSet = new Set(baseLedger.processedEventIds ?? []);
  const nextSkills: Record<SkillId, SkillState> = { ...params.skills };
  const nextDailyCap = { ...(baseLedger.dailyCategoryXp ?? {}) };
  const grantedBySkill: Partial<Record<SkillId, number>> = {};
  const newEvents: SkillXpEvent[] = [];
  const addedEventIds: string[] = [];
  const levelUps: string[] = [];
  const d = getDict(params.locale ?? 'en');
  let totalGranted = 0;

  for (const skillId of SKILL_IDS) {
    const rawAmt = Math.max(0, Math.round(params.grants[skillId] ?? 0));
    if (rawAmt <= 0) continue;

    const eventId = `${params.eventKeyPrefix}:${skillId}`;
    if (processedSet.has(eventId)) continue;

    let finalAmt = rawAmt;
    if (
      params.dailyCapKey &&
      typeof params.dailyCapMaxXpPerSkill === 'number' &&
      params.dailyCapMaxXpPerSkill > 0
    ) {
      const capSlot = `${params.dailyCapKey}:${skillId}`;
      const usedToday = nextDailyCap[capSlot] ?? 0;
      const remaining = Math.max(0, params.dailyCapMaxXpPerSkill - usedToday);
      finalAmt = Math.min(rawAmt, remaining);
      if (finalAmt <= 0) {
        addedEventIds.push(eventId);
        processedSet.add(eventId);
        continue;
      }
      nextDailyCap[capSlot] = usedToday + finalAmt;
    }

    const applied = applyXpToSkillState(nextSkills[skillId], finalAmt, params.bucket);
    nextSkills[skillId] = applied.nextSkill;
    if (applied.levelsGained > 0) {
      levelUps.push(`${d.skills[skillId].shortName} Lv.${applied.nextSkill.level}`);
    }

    grantedBySkill[skillId] = applied.xpAdded;
    totalGranted += applied.xpAdded;
    addedEventIds.push(eventId);
    processedSet.add(eventId);

    newEvents.push({
      eventId,
      sourceSystem: params.sourceSystem,
      sourceActivityId: params.sourceActivityId,
      ...(params.projectId ? { projectId: params.projectId } : {}),
      ...(params.productId ? { productId: params.productId } : {}),
      skillId,
      xpAwarded: applied.xpAdded,
      completionStatus: params.completionStatus ?? 'completed',
      timestampSimMs: params.simEpochMs,
      processed: true,
      labelEn: params.labelEn,
      labelVi: params.labelVi,
    });
  }

  const nextLedger: SkillProgressionLedger = {
    schemaVersion: SKILL_LEDGER_SCHEMA_VERSION,
    processedEventIds: appendProcessedEventIds(
      baseLedger.processedEventIds ?? [],
      addedEventIds
    ),
    recentEvents: [...newEvents, ...(baseLedger.recentEvents ?? [])].slice(
      0,
      MAX_RECENT_SKILL_EVENTS
    ),
    dailyCategoryXp: nextDailyCap,
    ...(typeof baseLedger.reconciledV2AtSimMs === 'number'
      ? { reconciledV2AtSimMs: baseLedger.reconciledV2AtSimMs }
      : {}),
  };

  return {
    nextSkills,
    nextLedger,
    grantedBySkill,
    totalGranted,
    levelUps,
    newlyProcessed: newEvents.length > 0,
  };
}

export function formatSkillXpSummary(
  grantedBySkill: Partial<Record<SkillId, number>>,
  locale: Locale = 'en'
): string {
  const labelsVi: Record<SkillId, string> = {
    design: 'THIẾT KẾ',
    technical: 'KỸ THUẬT',
    product: 'SẢN PHẨM',
    business: 'KINH DOANH',
    ai: 'ĐIỀU PHỐI AI',
  };
  const labelsEn: Record<SkillId, string> = {
    design: 'DESIGN',
    technical: 'TECHNICAL',
    product: 'PRODUCT',
    business: 'BUSINESS',
    ai: 'AI',
  };
  const parts: string[] = [];
  for (const sk of SKILL_IDS) {
    const amt = grantedBySkill[sk] ?? 0;
    if (amt > 0) {
      const label = isVietnameseLocale(locale) ? labelsVi[sk] : labelsEn[sk];
      parts.push(`${label} +${amt} XP`);
    }
  }
  return parts.join(' • ');
}

const MIXED_ACADEMY_LESSON_WEIGHTS: Record<string, Partial<Record<SkillId, number>>> = {
  lesson_rag_agents: { ai: 0.75, technical: 0.25 },
  lesson_orchestration: { ai: 0.75, product: 0.25 },
  lesson_router_ops: { ai: 0.75, technical: 0.25 },
  lesson_factory_mgmt: { ai: 0.70, business: 0.30 },
  lesson_design_m5_flows: { design: 0.80, product: 0.20 },
  lesson_prod_m7_analytics: { product: 0.80, business: 0.20 },
  lesson_biz_m3_funnels: { business: 0.80, product: 0.20 },
};

export function getAcademyLessonSkillWeights(
  lesson: Pick<AcademyLesson, 'id' | 'academyId'> | undefined
): Partial<Record<SkillId, number>> {
  if (!lesson) return { ai: 1 };
  const custom = MIXED_ACADEMY_LESSON_WEIGHTS[lesson.id];
  if (custom) return custom;
  return { [lesson.academyId]: 1 };
}

export function distributeXpByWeights(
  totalXp: number,
  weights: Partial<Record<SkillId, number>>,
  primaryFallback: SkillId
): Partial<Record<SkillId, number>> {
  const entries = SKILL_IDS.map((sk) => [sk, weights[sk] ?? 0] as const).filter(
    ([, w]) => w > 0
  );
  if (entries.length === 0) {
    return { [primaryFallback]: Math.max(0, Math.round(totalXp)) };
  }
  const sumW = entries.reduce((s, [, w]) => s + w, 0);
  const out: Partial<Record<SkillId, number>> = {};
  let allocated = 0;
  entries.forEach(([sk, w], idx) => {
    if (idx === entries.length - 1) {
      out[sk] = Math.max(0, Math.round(totalXp) - allocated);
    } else {
      const amt = Math.round((totalXp * w) / sumW);
      out[sk] = amt;
      allocated += amt;
    }
  });
  return out;
}

const COMPLEXITY_XP_SCALE: Record<string, number> = {
  prototype: 1.0,
  website: 1.35,
  web_app: 1.75,
  medium_fullstack: 2.25,
  complex_fullstack: 3.0,
};

const SCOPE_XP_SCALE: Record<string, number> = {
  mvp: 0.9,
  standard: 1.0,
  ambitious: 1.25,
};

function getQualityXpScale(qualityScore: number): number {
  if (qualityScore >= 95) return 1.25;
  if (qualityScore >= 85) return 1.15;
  if (qualityScore >= 70) return 1.0;
  return 0.85;
}

function getUpgradeCategoryGrants(
  categories: UpgradeImprovementCategory[]
): Partial<Record<SkillId, number>> {
  const cats: UpgradeImprovementCategory[] =
    categories.length > 0 ? categories : ['ui_ux'];
  const raw: Partial<Record<SkillId, number>> = {};
  const add = (sk: SkillId, val: number) => {
    raw[sk] = (raw[sk] ?? 0) + val;
  };

  for (const cat of cats) {
    if (cat === 'ui_ux') {
      add('design', 85);
      add('product', 25);
      add('ai', 15);
    } else if (cat === 'new_features') {
      add('technical', 70);
      add('product', 55);
      add('design', 25);
      add('ai', 25);
    } else if (cat === 'bug_fixes') {
      add('technical', 65);
      add('ai', 20);
    } else if (cat === 'refactoring') {
      add('technical', 80);
      add('ai', 25);
    } else if (cat === 'performance') {
      add('technical', 70);
      add('ai', 20);
    } else if (cat === 'security_reliability') {
      add('technical', 75);
      add('product', 15);
      add('ai', 20);
    } else if (cat === 'content_business') {
      add('business', 75);
      add('product', 50);
      add('design', 15);
    }
  }

  // Smooth diminishing bundle factor so selecting all 7 categories yields ~3x a single category
  // rather than a linear 7x exploit.
  const bundleNorm = 1 / (1 + (cats.length - 1) * 0.22);
  const out: Partial<Record<SkillId, number>> = {};
  for (const sk of SKILL_IDS) {
    const val = raw[sk] ?? 0;
    if (val > 0) {
      out[sk] = Math.round(val * bundleNorm);
    }
  }
  return out;
}

export function computeStudioProjectStageXp(
  project: Pick<
    StudioProject,
    'complexityTier' | 'scope' | 'upgradeMeta' | 'targetProductId'
  >,
  completedStage: StudioProjectState
): Partial<Record<SkillId, number>> {
  const tierScale = COMPLEXITY_XP_SCALE[project.complexityTier ?? 'prototype'] ?? 1.0;
  const isUpgrade = Boolean(project.upgradeMeta || project.targetProductId);
  const cats = project.upgradeMeta?.improvementCategories ?? [];
  const mult = isUpgrade ? Math.max(0.7, tierScale * 0.65) : tierScale;

  const grants: Partial<Record<SkillId, number>> = {};
  if (completedStage === 'planning' || completedStage === 'research') {
    grants.product = Math.round(16 * mult);
    grants.business = Math.round(8 * mult);
    grants.ai = Math.round(8 * mult);
  } else if (completedStage === 'design') {
    const uiBonus = isUpgrade && cats.includes('ui_ux') ? 1.35 : 1.0;
    grants.design = Math.round(28 * mult * uiBonus);
    grants.product = Math.round(10 * mult);
    grants.ai = Math.round(10 * mult);
  } else if (completedStage === 'architecture') {
    grants.technical = Math.round(26 * mult);
    grants.ai = Math.round(14 * mult);
    grants.product = Math.round(8 * mult);
  } else if (completedStage === 'implementation') {
    grants.technical = Math.round(32 * mult);
    grants.ai = Math.round(20 * mult);
    if (!isUpgrade || cats.includes('ui_ux') || cats.includes('new_features')) {
      grants.design = Math.round(12 * mult);
    }
  } else if (completedStage === 'qa') {
    grants.technical = Math.round(22 * mult);
    grants.product = Math.round(12 * mult);
    grants.ai = Math.round(10 * mult);
  }

  return grants;
}

export function computeStudioProjectDeliveryXp(
  project: Pick<
    StudioProject,
    'complexityTier' | 'scope' | 'qualityScore' | 'category' | 'upgradeMeta' | 'targetProductId'
  >
): Partial<Record<SkillId, number>> {
  const tierScale = COMPLEXITY_XP_SCALE[project.complexityTier ?? 'prototype'] ?? 1.0;
  const scopeScale = SCOPE_XP_SCALE[project.scope ?? 'standard'] ?? 1.0;
  const qualityScale = getQualityXpScale(project.qualityScore ?? 80);
  const isUpgrade = Boolean(project.upgradeMeta || project.targetProductId);

  if (isUpgrade) {
    const cats = project.upgradeMeta?.improvementCategories ?? [];
    const base = getUpgradeCategoryGrants(cats);
    const out: Partial<Record<SkillId, number>> = {};
    for (const sk of SKILL_IDS) {
      const v = base[sk] ?? 0;
      if (v > 0) {
        out[sk] = Math.max(8, Math.round(v * tierScale * qualityScale * 0.85));
      }
    }
    return out;
  }

  const baseNew: Record<SkillId, number> = {
    design: 65,
    technical: 80,
    product: 70,
    business: 55,
    ai: 70,
  };

  // Subtle discipline tilt by product category (+25%)
  const cat = String(project.category ?? '').toLowerCase();
  if (cat.includes('game') || cat.includes('design') || cat.includes('website')) {
    baseNew.design = Math.round(baseNew.design * 1.25);
  } else if (cat.includes('ai') || cat.includes('automation')) {
    baseNew.ai = Math.round(baseNew.ai * 1.25);
  } else if (cat.includes('saas') || cat.includes('ecommerce') || cat.includes('marketing')) {
    baseNew.business = Math.round(baseNew.business * 1.25);
  } else if (cat.includes('data') || cat.includes('developer')) {
    baseNew.technical = Math.round(baseNew.technical * 1.25);
  }

  const out: Partial<Record<SkillId, number>> = {};
  for (const sk of SKILL_IDS) {
    out[sk] = Math.max(
      15,
      Math.round(baseNew[sk] * tierScale * scopeScale * qualityScale)
    );
  }
  return out;
}

export function computeStudioProjectTotalHistoricalXp(
  project: Pick<
    StudioProject,
    'complexityTier' | 'scope' | 'qualityScore' | 'category' | 'upgradeMeta' | 'targetProductId'
  >
): Partial<Record<SkillId, number>> {
  const total: Partial<Record<SkillId, number>> = {};
  const addAll = (part: Partial<Record<SkillId, number>>) => {
    for (const sk of SKILL_IDS) {
      const v = part[sk] ?? 0;
      if (v > 0) total[sk] = (total[sk] ?? 0) + v;
    }
  };
  const stages: StudioProjectState[] = [
    'planning',
    'design',
    'architecture',
    'implementation',
    'qa',
  ];
  for (const st of stages) {
    addAll(computeStudioProjectStageXp(project, st));
  }
  addAll(computeStudioProjectDeliveryXp(project));
  return total;
}

export function reconcileSkillProgressionOnLoad(params: {
  skills: Record<SkillId, SkillState>;
  ledger?: SkillProgressionLedger;
  academy?: PlayerAcademyState;
  studioProjects?: StudioProject[];
  simEpochMs: number;
  locale?: Locale;
}): {
  nextSkills: Record<SkillId, SkillState>;
  nextLedger: SkillProgressionLedger;
  reconciledNow: boolean;
} {
  let nextSkills: Record<SkillId, SkillState> = {
    design: normalizeOverflowingSkillState(params.skills.design),
    technical: normalizeOverflowingSkillState(params.skills.technical),
    product: normalizeOverflowingSkillState(params.skills.product),
    business: normalizeOverflowingSkillState(params.skills.business),
    ai: normalizeOverflowingSkillState(params.skills.ai),
  };
  let nextLedger: SkillProgressionLedger = params.ledger
    ? {
        schemaVersion: SKILL_LEDGER_SCHEMA_VERSION,
        processedEventIds: [...(params.ledger.processedEventIds ?? [])],
        recentEvents: [...(params.ledger.recentEvents ?? [])],
        dailyCategoryXp: { ...(params.ledger.dailyCategoryXp ?? {}) },
        ...(typeof params.ledger.reconciledV2AtSimMs === 'number'
          ? { reconciledV2AtSimMs: params.ledger.reconciledV2AtSimMs }
          : {}),
      }
    : createInitialSkillLedger();

  if (typeof nextLedger.reconciledV2AtSimMs === 'number') {
    return {
      nextSkills,
      nextLedger,
      reconciledNow: false,
    };
  }

  // 1. Recover verifiable Academy XP from completed lessons, solved questions, and completed tracks
  const academy = params.academy;
  const expectedCourseXp: Record<SkillId, number> = {
    design: 0,
    technical: 0,
    product: 0,
    business: 0,
    ai: 0,
  };
  const alreadyProcessedAcademyIds: string[] = [];

  if (academy) {
    // Question-level solved XP
    for (const q of ACADEMY_QUESTIONS) {
      const m = academy.conceptMastery?.[q.conceptId];
      const solved =
        Boolean(m?.answeredQuestionIds?.includes(q.questionId)) &&
        !m?.incorrectQuestionIds?.includes(q.questionId);
      if (solved) {
        const lesson = ACADEMY_LESSONS.find((l) => l.id === q.lessonId);
        const primary = lesson?.academyId ?? 'ai';
        expectedCourseXp[primary] += 18;
        alreadyProcessedAcademyIds.push(`academy_q_${q.questionId}_correct:${primary}`);
      }
    }

    // Lesson completion XP
    for (const lesson of ACADEMY_LESSONS) {
      const prog = academy.lessonProgress?.[lesson.id];
      const m = academy.conceptMastery?.[lesson.conceptId];
      const completed =
        prog?.completedAtSimMs != null ||
        m?.status === 'competent' ||
        m?.status === 'mastered';
      if (completed) {
        const weights = getAcademyLessonSkillWeights(lesson);
        const dist = distributeXpByWeights(
          ACADEMY_LESSON_COMPLETION_XP[lesson.academyId],
          weights,
          lesson.academyId
        );
        for (const sk of SKILL_IDS) {
          const amt = dist[sk] ?? 0;
          if (amt > 0) {
            expectedCourseXp[sk] += amt;
            alreadyProcessedAcademyIds.push(`academy_lesson_${lesson.id}:${sk}`);
          }
        }
      }
    }

    // Full track completion bonus XP
    for (const trackId of SKILL_IDS as AcademyTrackId[]) {
      const trackLessons = getLessonsForAcademy(trackId);
      const allDone =
        trackLessons.length > 0 &&
        trackLessons.every((l) => {
          const prog = academy.lessonProgress?.[l.id];
          const m = academy.conceptMastery?.[l.conceptId];
          return (
            prog?.completedAtSimMs != null ||
            m?.status === 'competent' ||
            m?.status === 'mastered'
          );
        });
      if (allDone) {
        expectedCourseXp[trackId] += ACADEMY_TRACK_COMPLETION_BONUS_XP;
        alreadyProcessedAcademyIds.push(`academy_track_${trackId}:${trackId}`);
      }
    }
  }

  const academyMissingGrants: Partial<Record<SkillId, number>> = {};
  for (const sk of SKILL_IDS) {
    const missing = Math.max(
      0,
      expectedCourseXp[sk] - nextSkills[sk].totalXpFromCourses
    );
    if (missing > 0) {
      academyMissingGrants[sk] = missing;
    }
  }

  if (Object.keys(academyMissingGrants).length > 0) {
    const recAcad = recordSkillXpRewards({
      skills: nextSkills,
      ledger: nextLedger,
      eventKeyPrefix: 'migrate_v2_academy_recovery',
      grants: academyMissingGrants,
      bucket: 'course',
      sourceSystem: 'migration_recovery',
      sourceActivityId: 'academy_v2_recovery',
      simEpochMs: params.simEpochMs,
      labelEn: 'Recovered Academy lesson & track completion XP',
      labelVi: 'Khôi phục XP hoàn thành bài học & khóa Học viện',
      locale: params.locale,
      completionStatus: 'recovered',
    });
    nextSkills = recAcad.nextSkills;
    nextLedger = recAcad.nextLedger;
  }

  // Mark existing completed Academy events as processed so revisiting never grants duplicates
  nextLedger = {
    ...nextLedger,
    processedEventIds: appendProcessedEventIds(
      nextLedger.processedEventIds,
      alreadyProcessedAcademyIds
    ),
  };

  // 2. Recover verifiable XP for already-completed Studio Projects & Product Upgrades
  const completedProjects = (params.studioProjects ?? []).filter(
    (p) => p.state === 'completed'
  );
  const projectDeliveryIdsToMark: string[] = [];

  for (const proj of completedProjects) {
    const histGrants = computeStudioProjectTotalHistoricalXp(proj);
    const isUpgrade = Boolean(proj.upgradeMeta || proj.targetProductId);
    const recProj = recordSkillXpRewards({
      skills: nextSkills,
      ledger: nextLedger,
      eventKeyPrefix: `migrate_v2_studio_proj_${proj.id}`,
      grants: histGrants,
      bucket: 'project',
      sourceSystem: 'migration_recovery',
      sourceActivityId: proj.id,
      projectId: proj.id,
      ...(proj.targetProductId ? { productId: proj.targetProductId } : {}),
      simEpochMs: proj.completedAtSimMs ?? params.simEpochMs,
      labelEn: isUpgrade
        ? `Recovered Product Upgrade XP: ${proj.title}`
        : `Recovered Product Creation XP: ${proj.title}`,
      labelVi: isUpgrade
        ? `Khôi phục XP Nâng cấp Sản phẩm: ${proj.title}`
        : `Khôi phục XP Tạo Sản phẩm: ${proj.title}`,
      locale: params.locale,
      completionStatus: 'recovered',
    });
    nextSkills = recProj.nextSkills;
    nextLedger = recProj.nextLedger;

    for (const sk of SKILL_IDS) {
      if ((histGrants[sk] ?? 0) > 0) {
        projectDeliveryIdsToMark.push(`proj_deliver_${proj.id}:${sk}`);
      }
    }
  }

  nextLedger = {
    ...nextLedger,
    processedEventIds: appendProcessedEventIds(
      nextLedger.processedEventIds,
      projectDeliveryIdsToMark
    ),
    reconciledV2AtSimMs: params.simEpochMs,
  };

  return {
    nextSkills,
    nextLedger,
    reconciledNow: true,
  };
}
