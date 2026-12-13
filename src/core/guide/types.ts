import type { ConceptKey } from '../../components/visuals/ConceptIllustrations';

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
