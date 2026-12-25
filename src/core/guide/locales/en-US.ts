import { GUIDE_TOPICS } from '../guideCatalog';
import { GUIDED_WALKTHROUGHS } from '../walkthroughs';
import type {
  GuideLocaleBundle,
  GuideTopicId,
  LocalizedGuideTopicContent,
  LocalizedWalkthroughContent,
  LocalizedWalkthroughStepContent,
  WalkthroughId,
} from '../types';

const EN_TOPICS = GUIDE_TOPICS.reduce((acc, topic) => {
  acc[topic.id] = {
    category: topic.categoryEn,
    title: topic.titleEn,
    summary: topic.summaryEn,
    whatItDoes: topic.whatItDoesEn,
    whyItMatters: topic.whyItMattersEn,
    steps: topic.stepsEn,
    rules: topic.rulesEn,
    mistakes: topic.mistakesEn,
  };
  return acc;
}, {} as Record<GuideTopicId, LocalizedGuideTopicContent>);

const EN_WALKTHROUGHS = GUIDED_WALKTHROUGHS.reduce((acc, wt) => {
  const steps = wt.steps.reduce((stepAcc, step) => {
    stepAcc[step.id] = {
      title: step.titleEn,
      instruction: step.instructionEn,
      ...(step.tipEn ? { tip: step.tipEn } : {}),
    };
    return stepAcc;
  }, {} as Record<string, LocalizedWalkthroughStepContent>);
  acc[wt.id] = {
    title: wt.titleEn,
    steps,
  };
  return acc;
}, {} as Record<WalkthroughId, LocalizedWalkthroughContent>);

export const GUIDE_EN_US: GuideLocaleBundle = {
  ui: {
    modalAriaLabel: 'Guide Center',
    headerTitle: 'Guide Center & Interactive Walkthroughs',
    headerSubtitle: '{topics} studio operations topics · {completed}/{total} live walkthroughs completed',
    closeBtn: 'Close',
    searchPlaceholder: 'Search topics, tokens, studio...',
    emptySearch: 'No matching guide topics.',
    walkthroughCompletedTooltip: 'Live walkthrough completed',
    walkthroughAvailableTooltip: 'Interactive walkthrough available',
    startWalkthrough: 'Start Live Walkthrough',
    replayWalkthrough: 'Replay Live Walkthrough',
    watchConceptVideo: 'Watch Concept Video',
    whatItDoesHeading: 'What It Does',
    whyItMattersHeading: 'Why It Matters',
    stepsHeading: 'Step-by-Step Workflow',
    rulesHeading: 'Key Rules',
    mistakesHeading: 'Common Mistakes to Avoid',
    relatedTopicsHeading: 'Related Topics',
    walkthroughBadge: 'Live Walkthrough · Step {step}/{total}',
    walkthroughExitTooltip: 'Exit walkthrough (Esc)',
    walkthroughOpenTargetPanel: 'Open Target Panel',
    walkthroughBack: 'Back',
    walkthroughNext: 'Next',
    walkthroughFinish: 'Finish',
    hintGuideBtn: 'Guide',
    hintDismissTooltip: 'Dismiss tip',
    windowGuideBtn: 'Guide',
    windowGuideTooltip: 'Open contextual Guide for this panel',
    objectiveLabel: 'Objective',
    objectiveOpenGuideAria: 'Open objective guide',
    glossaryExplainerBadge: '16:9 Explainer Video',
    glossaryTakeawaysHeading: 'Key Engineering Takeaways',
  },
  windowHints: {
    work: 'Take shifts to build starting capital, then transition to scalable AI products.',
    development: 'Select a project scope and healthy AI account—your pipeline builds automatically across 10 stages.',
    products: 'Inspect public ratings and top customer complaints to plan high-ROI upgrades and marketing.',
    ai_agents: 'Track 5h quota, weekly pool, API prepaid credits, and monthly caps here—paused projects auto-resume once funded.',
    studio: 'Expand Physical Space, Virtual Studio pods, Hardware Upgrades, and Hosting capacity as user load grows.',
    academy: 'Combine hands-on studio XP with 6 interactive labs and 15 concept explainer videos.',
  },
  demoObjectives: {
    demoCompleteTitle: 'Demo Complete — 2/2 Products Launched',
    demoCompleteDetail: 'You built and launched two software products! Review your reports or wishlist the Full Game on Steam.',
    demoCompleteCta: 'Review Products & Reports',
    activeProduct1Title: 'Develop Product #1: {title}',
    activeProduct2Title: 'Build & launch Product #2: {title}',
    activeProductDetail: 'Guide planning, UI/UX, implementation, QA fixes, and release decisions to launch your product.',
    activeProductCta: 'Open Active Project',
    firstProductTitle: 'Create & launch your first Website or Mobile App',
    firstProductDetail: 'Pick a Website or Mobile App concept, select an AI account and model, and start building Product #1.',
    firstProductCta: 'Open Product Ideas',
    academyLessonDetail: 'Complete a curated Academy lesson to sharpen your Design, Technical, Product, Business, or AI skills before Product #2.',
    secondProductTitle: 'Build & launch your second Website or Mobile App',
    secondProductDetail: 'Apply what you learned from Product #1 to build and launch your second product and complete the Demo.',
  },
  academyNav: {
    tabHub: '5 Learning Academies',
    tabSkills: 'Skill Profile & XP',
    tabLabs: 'Interactive Labs (6)',
    tabGlossary: 'Visual Glossary Videos ({count})',
    lessonsCompleted: 'Lessons Completed',
    openPracticalAcademies: 'Open 5 Practical Academies',
  },
  topics: EN_TOPICS,
  walkthroughs: EN_WALKTHROUGHS,
};
