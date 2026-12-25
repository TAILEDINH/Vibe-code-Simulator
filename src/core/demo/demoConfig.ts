import type {
  GameState,
  ProductCategory,
  WorldStageId,
} from '../../types/game';
import type { StudioIdeaCategory } from '../projects/ideaCatalog';

export type AppEdition = 'full' | 'demo';

export const DEMO_UNAVAILABLE_LABEL = 'UNAVAILABLE IN DEMO';
export const DEMO_MAX_LAUNCHED_PRODUCTS = 2;
export const DEMO_MAX_PRODUCT_SLOTS = DEMO_MAX_LAUNCHED_PRODUCTS;
export const DEMO_MAX_CONCURRENT_PROJECTS = 1;

export function resolveRuntimeAppEdition(
  env?: Record<string, string | undefined>,
  _isTestRuntime = false
): AppEdition {
  const explicit = env?.VITE_APP_EDITION?.trim().toLowerCase();
  if (explicit === 'demo') return 'demo';
  return 'full';
}

const IMPORT_META_ENV = (
  import.meta as { env?: Record<string, string | undefined> }
).env;
const IS_TEST_RUNTIME =
  IMPORT_META_ENV?.MODE === 'test' ||
  Boolean(IMPORT_META_ENV?.VITEST) ||
  Boolean(
    (globalThis as { process?: { env?: Record<string, string | undefined> } })
      .process?.env?.VITEST
  );

const BUILD_EDITION_RAW: AppEdition = resolveRuntimeAppEdition(
  IMPORT_META_ENV,
  IS_TEST_RUNTIME
);

export const DEMO_STEAM_STORE_URL: string = String(
  IMPORT_META_ENV?.VITE_STEAM_STORE_URL ?? ''
).trim();

let testDemoOverride: boolean | null = null;

export function setDemoEditionOverrideForTests(override: boolean | null): void {
  testDemoOverride = override;
}

export function isDemoEdition(): boolean {
  if (testDemoOverride !== null) return testDemoOverride;
  return BUILD_EDITION_RAW === 'demo';
}

export function getAppEdition(): AppEdition {
  return isDemoEdition() ? 'demo' : 'full';
}

export const DEMO_ALLOWED_CATEGORIES: readonly string[] = [
  'website',
  'mobile_app',
] as const;

export const DEMO_ALLOWED_IDEA_CATEGORIES: readonly StudioIdeaCategory[] = [
  'website',
  'mobile_app',
];

export const DEMO_ALLOWED_PRODUCT_CATEGORIES: readonly ProductCategory[] = [
  'website',
  'mobile_app',
];

export function isDemoCategoryAllowed(category: string): boolean {
  if (!isDemoEdition()) return true;
  return DEMO_ALLOWED_CATEGORIES.includes(category);
}

/**
 * Curated starter AI ecosystem for the Demo Edition:
 * - 3 playable providers (AetherMind Labs, Veridian Research, Solstice AI) covering fast, coding & reasoning tiers
 * - 4 locked teaser providers shown in the Provider Store with UNAVAILABLE IN DEMO
 * - 6 additional enterprise/specialty providers reserved for the Full Game teaser
 */
export const DEMO_ALLOWED_PROVIDER_IDS: readonly string[] = [
  'openai',
  'anthropic',
  'google',
];

export const DEMO_TEASER_LOCKED_PROVIDER_IDS: readonly string[] = [
  'deepseek',
  'xai',
  'mistral',
  'alibaba_qwen',
];

export function isDemoProviderAllowed(providerId: string): boolean {
  if (!isDemoEdition()) return true;
  return DEMO_ALLOWED_PROVIDER_IDS.includes(providerId);
}

export function isDemoProviderVisibleInStore(providerId: string): boolean {
  if (!isDemoEdition()) return true;
  return (
    DEMO_ALLOWED_PROVIDER_IDS.includes(providerId) ||
    DEMO_TEASER_LOCKED_PROVIDER_IDS.includes(providerId)
  );
}

export function isDemoPlanAllowed(providerId: string): boolean {
  return isDemoProviderAllowed(providerId);
}

export function isDemoModelAllowed(
  _modelId: string,
  providerId: string
): boolean {
  return isDemoProviderAllowed(providerId);
}

/**
 * Curated 10 lessons (2 per academy) with zero missing prerequisites:
 * Teaches core UI/UX, programming/web, product thinking/research, monetization, and AI model selection.
 */
export const DEMO_ALLOWED_LESSON_IDS: readonly string[] = [
  'lesson_design_m1_foundations',
  'lesson_ui_hierarchy',
  'lesson_tech_m1_programming',
  'lesson_tech_m2_web',
  'lesson_prod_m1_thinking',
  'lesson_prod_m2_research',
  'lesson_biz_m1_foundations',
  'lesson_biz_m2_monetization',
  'lesson_ai_l1_foundations',
  'lesson_ai_l2_models',
];

export function isDemoLessonAllowed(lessonId: string): boolean {
  if (!isDemoEdition()) return true;
  return DEMO_ALLOWED_LESSON_IDS.includes(lessonId);
}

/**
 * Demo allows Stage 0 (Tiny Rented Room) and Stage 1 (Improved Workspace).
 * Stages 2–7 remain locked with UNAVAILABLE IN DEMO.
 */
export const DEMO_ALLOWED_WORLD_STAGES: readonly WorldStageId[] = [
  'stage_0_rented_room',
  'stage_1_improved_workspace',
];

export function isDemoWorldStageAllowed(stageId: WorldStageId): boolean {
  if (!isDemoEdition()) return true;
  return DEMO_ALLOWED_WORLD_STAGES.includes(stageId);
}

export interface DemoProgressState {
  slotsConsumed: number;
  consumedProjectIds: string[];
  launchedProductIds: string[];
  demoCompleted: boolean;
  completedAtSimMs: number | null;
  endingModalDismissed: boolean;
}

export function createInitialDemoState(): DemoProgressState {
  return {
    slotsConsumed: 0,
    consumedProjectIds: [],
    launchedProductIds: [],
    demoCompleted: false,
    completedAtSimMs: null,
    endingModalDismissed: false,
  };
}

export function getDemoLaunchesCompleted(state: GameState): number {
  const recorded = state.demoState?.launchedProductIds?.length ?? 0;
  const deliveredIds = new Set([
    ...(state.productRegistry ?? []).map((p) => p.productId),
    ...(state.publishedProducts ?? []).map((p) => p.id),
  ]);
  return Math.max(recorded, deliveredIds.size);
}

export function getDemoLaunchesRemaining(state: GameState): number {
  if (!isDemoEdition()) return Number.POSITIVE_INFINITY;
  return Math.max(0, DEMO_MAX_LAUNCHED_PRODUCTS - getDemoLaunchesCompleted(state));
}

export function getDemoActiveProjectCount(state: GameState): number {
  const activeStudio = (state.studioProjects ?? []).filter(
    (p) =>
      p.state !== 'completed' &&
      p.state !== 'cancelled' &&
      p.state !== 'failed'
  ).length;
  const activePersonal = state.activeProject ? 1 : 0;
  return activeStudio + activePersonal;
}

export function getDemoSlotsConsumed(state: GameState): number {
  return getDemoLaunchesCompleted(state);
}

export function getDemoSlotsRemaining(state: GameState): number {
  return getDemoLaunchesRemaining(state);
}

export function normalizeDemoStateOnLoad(state: GameState): GameState {
  if (!isDemoEdition()) {
    return state;
  }

  const prev = state.demoState ?? createInitialDemoState();

  const deliveredIds = [
    ...(state.productRegistry ?? []).map((p) => p.productId),
    ...(state.publishedProducts ?? []).map((p) => p.id),
  ];
  const launchedProductIds = Array.from(
    new Set([...(prev.launchedProductIds ?? []), ...deliveredIds])
  );

  const demoCompleted =
    Boolean(prev.demoCompleted) ||
    launchedProductIds.length >= DEMO_MAX_LAUNCHED_PRODUCTS;

  const nextDemoState: DemoProgressState = {
    slotsConsumed: launchedProductIds.length,
    consumedProjectIds: [...(prev.consumedProjectIds ?? [])],
    launchedProductIds,
    demoCompleted,
    completedAtSimMs:
      prev.completedAtSimMs ??
      (demoCompleted ? state.gameClock?.simEpochMs ?? Date.now() : null),
    endingModalDismissed: Boolean(prev.endingModalDismissed),
  };

  // Enforce AI Router locked & disabled in Demo Edition even if an edited save sets it true
  const router = state.aiCore?.router
    ? {
        ...state.aiCore.router,
        unlocked: false,
        enabled: false,
      }
    : state.aiCore?.router;

  return {
    ...state,
    demoState: nextDemoState,
    aiCore: router ? { ...state.aiCore, router } : state.aiCore,
  };
}
