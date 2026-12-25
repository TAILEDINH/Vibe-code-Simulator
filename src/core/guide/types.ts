import type { ConceptKey } from '../../components/visuals/ConceptIllustrations';
import type { WindowId } from '../../types/game';

export type GuideTopicId =
  | 'getting_started'
  | 'physical_space'
  | 'jobs_daily_life'
  | 'ai_factory_hq'
  | 'virtual_studio'
  | 'build_studio'
  | 'workshops_upgrades'
  | 'product_development'
  | 'audience_features'
  | 'ai_agents'
  | 'providers_models'
  | 'tokens_api_credit'
  | 'product_business'
  | 'finance_ledger'
  | 'marketing'
  | 'academy'
  | 'saves_settings';

export type WalkthroughId =
  | 'walkthrough_first_job'
  | 'walkthrough_workshop_upgrade'
  | 'walkthrough_create_product'
  | 'walkthrough_ai_accounts'
  | 'walkthrough_finance_business';

export type GuideCategoryId =
  | 'core_loop'
  | 'world_studio'
  | 'build_ship'
  | 'ai_infrastructure'
  | 'growth_finance'
  | 'mastery_system';

export interface GuideTopic {
  id: GuideTopicId;
  categoryEn: string;
  categoryVi: string;
  titleEn: string;
  titleVi: string;
  summaryEn: string;
  summaryVi: string;
  whatItDoesEn: string;
  whatItDoesVi: string;
  whyItMattersEn: string;
  whyItMattersVi: string;
  stepsEn: string[];
  stepsVi: string[];
  rulesEn: string[];
  rulesVi: string[];
  mistakesEn: string[];
  mistakesVi: string[];
  relatedTopics: GuideTopicId[];
  relatedGlossaryConcept?: ConceptKey;
  walkthroughId?: WalkthroughId;
}

export interface WalkthroughStep {
  id: string;
  /** Live DOM element selector (prefer data-testid) to spotlight on screen. */
  targetSelector: string;
  /** Optional window/tab auto-open hint when user clicks "Go there" or starts step. */
  ensureWindow?: 'work' | 'development' | 'academy' | 'products' | 'ai_agents' | 'studio' | null;
  titleEn: string;
  titleVi: string;
  instructionEn: string;
  instructionVi: string;
  tipEn?: string;
  tipVi?: string;
  /** If true, clicking the highlighted real DOM target automatically advances to the next step. */
  advanceOnTargetClick?: boolean;
}

export interface GuidedWalkthrough {
  id: WalkthroughId;
  topicId: GuideTopicId;
  titleEn: string;
  titleVi: string;
  estimatedSec: number;
  steps: WalkthroughStep[];
}

export interface GuideProgressState {
  completedWalkthroughs: WalkthroughId[];
  dismissedHints: GuideTopicId[];
  viewedTopics: GuideTopicId[];
}

export interface LocalizedGuideTopicContent {
  category: string;
  title: string;
  summary: string;
  whatItDoes: string;
  whyItMatters: string;
  steps: string[];
  rules: string[];
  mistakes: string[];
}

export interface LocalizedWalkthroughStepContent {
  title: string;
  instruction: string;
  tip?: string;
}

export interface LocalizedWalkthroughContent {
  title: string;
  steps: Record<string, LocalizedWalkthroughStepContent>;
}

export interface GuideUiStrings {
  modalAriaLabel: string;
  headerTitle: string;
  headerSubtitle: string; // Supports {topics}, {completed}, {total}
  closeBtn: string;
  searchPlaceholder: string;
  emptySearch: string;
  walkthroughCompletedTooltip: string;
  walkthroughAvailableTooltip: string;
  startWalkthrough: string;
  replayWalkthrough: string;
  watchConceptVideo: string;
  whatItDoesHeading: string;
  whyItMattersHeading: string;
  stepsHeading: string;
  rulesHeading: string;
  mistakesHeading: string;
  relatedTopicsHeading: string;
  // Live walkthrough overlay
  walkthroughBadge: string; // Supports {step}, {total}
  walkthroughExitTooltip: string;
  walkthroughOpenTargetPanel: string;
  walkthroughBack: string;
  walkthroughNext: string;
  walkthroughFinish: string;
  // Contextual hint & window modal guide buttons
  hintGuideBtn: string;
  hintDismissTooltip: string;
  windowGuideBtn: string;
  windowGuideTooltip: string;
  // Objective tracker labels
  objectiveLabel: string;
  objectiveOpenGuideAria: string;
  // Glossary video modal chrome
  glossaryExplainerBadge: string;
  glossaryTakeawaysHeading: string;
}

export interface DemoObjectiveStrings {
  demoCompleteTitle: string;
  demoCompleteDetail: string;
  demoCompleteCta: string;
  activeProduct1Title: string; // Supports {title}
  activeProduct2Title: string; // Supports {title}
  activeProductDetail: string;
  activeProductCta: string;
  firstProductTitle: string;
  firstProductDetail: string;
  firstProductCta: string;
  academyLessonDetail: string;
  secondProductTitle: string;
  secondProductDetail: string;
}

export interface AcademyNavStrings {
  tabHub: string;
  tabSkills: string;
  tabLabs: string;
  tabGlossary: string; // Supports {count}
  lessonsCompleted: string;
  openPracticalAcademies: string;
}

export interface GuideLocaleBundle {
  ui: GuideUiStrings;
  windowHints: Record<WindowId, string>;
  demoObjectives: DemoObjectiveStrings;
  academyNav: AcademyNavStrings;
  topics: Record<GuideTopicId, LocalizedGuideTopicContent>;
  walkthroughs: Record<WalkthroughId, LocalizedWalkthroughContent>;
}

export interface ResolvedGuideTopic extends LocalizedGuideTopicContent {
  id: GuideTopicId;
  relatedTopics: GuideTopicId[];
  relatedGlossaryConcept?: ConceptKey;
  walkthroughId?: WalkthroughId;
}

export interface ResolvedWalkthroughStep extends LocalizedWalkthroughStepContent {
  id: string;
  targetSelector: string;
  ensureWindow?: 'work' | 'development' | 'academy' | 'products' | 'ai_agents' | 'studio' | null;
  advanceOnTargetClick?: boolean;
}

export interface ResolvedGuidedWalkthrough {
  id: WalkthroughId;
  topicId: GuideTopicId;
  title: string;
  estimatedSec: number;
  steps: ResolvedWalkthroughStep[];
}
