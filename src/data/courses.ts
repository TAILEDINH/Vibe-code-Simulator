import { CourseDef } from '../types/game';

export const COURSES: CourseDef[] = [
  // Design
  {
    id: 'course_design_1',
    skillId: 'design',
    tier: 1,
    title: 'UI Hierarchy & Visual Clarity',
    learningObjective:
      'Spot spacing inconsistencies, poor contrast, and cluttered screens in AI prototypes.',
    description:
      'Structured lessons plus a layout critique assignment. Boosts Visual Design & UX control.',
    requiredLevel: 0,
    cost: 75,
    modulesTotal: 3,
    hoursPerModule: 2,
    energyPerModule: 12,
    practicalAssignmentLabel: 'Redesign a cluttered landing hero layout',
    xpPerModule: 18,
    completionXpBonus: 26,
    unlockNote: 'Unlocks sharper UI critique & fewer visual drift incidents',
  },
  {
    id: 'course_design_2',
    skillId: 'design',
    tier: 2,
    title: 'User Flows & Retention UX',
    learningObjective:
      'Eliminate navigation dead-ends and craft onboarding that keeps new users active.',
    description:
      'Intermediate UX architecture with a multi-screen onboarding flow exercise.',
    requiredLevel: 20,
    cost: 185,
    modulesTotal: 4,
    hoursPerModule: 2,
    energyPerModule: 14,
    practicalAssignmentLabel: 'Audit & streamline a 3-step onboarding funnel',
    xpPerModule: 24,
    completionXpBonus: 36,
    unlockNote: 'Improves UX scores & live product daily retention',
  },

  // Technical
  {
    id: 'course_technical_1',
    skillId: 'technical',
    tier: 1,
    title: 'Debugging & Defensive Coding',
    learningObjective:
      'Diagnose state crashes, broken saves, and edge-case failures quickly.',
    description:
      'Practical troubleshooting modules culminating in a live bug-hunt lab.',
    requiredLevel: 0,
    cost: 80,
    modulesTotal: 3,
    hoursPerModule: 2,
    energyPerModule: 14,
    practicalAssignmentLabel: 'Trace & patch a broken local-storage sync bug',
    xpPerModule: 18,
    completionXpBonus: 26,
    unlockNote: 'Cuts defect rate & speeds up manual debugging',
  },
  {
    id: 'course_technical_2',
    skillId: 'technical',
    tier: 2,
    title: 'Architecture, QA & Performance',
    learningObjective:
      'Build resilient apps that survive real users and pass strict marketplace reviews.',
    description:
      'Deep dive into state isolation, automated checks, and render optimization.',
    requiredLevel: 22,
    cost: 210,
    modulesTotal: 4,
    hoursPerModule: 2,
    energyPerModule: 15,
    practicalAssignmentLabel: 'Refactor an unoptimized dashboard & add QA guards',
    xpPerModule: 25,
    completionXpBonus: 38,
    unlockNote: 'Prepares builds for AppHarbor Mobile Store & SaaS launches',
  },

  // Product
  {
    id: 'course_product_1',
    skillId: 'product',
    tier: 1,
    title: 'Product Research & MVP Scoping',
    learningObjective:
      'Validate market demand early and trim bloated scopes down to shippable MVPs.',
    description:
      'Learn how to spot crowded niches before spending an entire week building.',
    requiredLevel: 0,
    cost: 75,
    modulesTotal: 3,
    hoursPerModule: 2,
    energyPerModule: 12,
    practicalAssignmentLabel: 'Write a crisp 1-page MVP spec & risk register',
    xpPerModule: 18,
    completionXpBonus: 26,
    unlockNote: 'Reveals deeper Idea Research insights & boosts Requirements Clarity',
  },
  {
    id: 'course_product_2',
    skillId: 'product',
    tier: 2,
    title: 'Retention Loops & Product Strategy',
    learningObjective:
      'Turn one-time visitors into recurring users through high-value feature updates.',
    description:
      'Analyze churn metrics, prioritize v1.1/v2.0 roadmaps, and align features to buyers.',
    requiredLevel: 20,
    cost: 195,
    modulesTotal: 4,
    hoursPerModule: 2,
    energyPerModule: 14,
    practicalAssignmentLabel: 'Plan a v1.2 retention update from user feedback',
    xpPerModule: 24,
    completionXpBonus: 36,
    unlockNote: 'Strengthens Market Fit & update impact',
  },

  // Business
  {
    id: 'course_business_1',
    skillId: 'business',
    tier: 1,
    title: 'Distribution & First-100 Users',
    learningObjective:
      'Take a zero-user launch and attract real early adopters without wasting cash.',
    description:
      'Covers community launches, direct outreach, and honest positioning.',
    requiredLevel: 0,
    cost: 80,
    modulesTotal: 3,
    hoursPerModule: 2,
    energyPerModule: 12,
    practicalAssignmentLabel: 'Draft a launch story & run mock customer interviews',
    xpPerModule: 18,
    completionXpBonus: 26,
    unlockNote: 'Increases customer acquisition reach per campaign',
  },
  {
    id: 'course_business_2',
    skillId: 'business',
    tier: 2,
    title: 'Pricing, Monetization & Growth',
    learningObjective:
      'Optimize revenue per active user and scale sustainable marketing channels.',
    description:
      'Learn subscription tiers, conversion psychology, and channel unit economics.',
    requiredLevel: 20,
    cost: 200,
    modulesTotal: 4,
    hoursPerModule: 2,
    energyPerModule: 14,
    practicalAssignmentLabel: 'Design a 2-tier pricing page & CAC payback model',
    xpPerModule: 24,
    completionXpBonus: 36,
    unlockNote: 'Boosts daily product revenue & campaign efficiency',
  },

  // AI Skills
  {
    id: 'course_ai_1',
    skillId: 'ai',
    tier: 1,
    title: 'Prompt Precision & Quota Control',
    learningObjective:
      'Stop burning weekly AI quota on vague prompts and review AI code systematically.',
    description:
      'Structured prompting patterns that cut AI hallucinations and rework.',
    requiredLevel: 0,
    cost: 85,
    modulesTotal: 3,
    hoursPerModule: 2,
    energyPerModule: 12,
    practicalAssignmentLabel: 'Convert a vague prompt into a constraint-driven spec',
    xpPerModule: 18,
    completionXpBonus: 26,
    unlockNote: 'Improves AI output steering & lowers AI incident risk',
  },
  {
    id: 'course_ai_2',
    skillId: 'ai',
    tier: 2,
    title: 'Model Routing & QA Verification',
    learningObjective:
      'Pair specialist Designer/QA models with clean specs for studio-grade reliability.',
    description:
      'Master multi-stage verification gates before shipping AI-assisted software.',
    requiredLevel: 22,
    cost: 220,
    modulesTotal: 4,
    hoursPerModule: 2,
    energyPerModule: 14,
    practicalAssignmentLabel: 'Build a verification checklist for an AI-generated SaaS',
    xpPerModule: 25,
    completionXpBonus: 38,
    unlockNote: 'Unlocks higher AI steering & lower quota waste',
  },
];

export const COURSES_BY_ID: Record<string, CourseDef> = Object.fromEntries(
  COURSES.map((c) => [c.id, c])
);
