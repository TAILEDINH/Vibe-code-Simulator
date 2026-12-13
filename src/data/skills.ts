import { QualityMetricId, SkillDomainDef, SkillId } from '../types/game';

export const SKILL_ORDER: SkillId[] = [
  'design',
  'technical',
  'product',
  'business',
  'ai',
];

export const SKILL_DEFINITIONS: Record<SkillId, SkillDomainDef> = {
  design: {
    id: 'design',
    name: 'Design Skills',
    shortName: 'Design',
    color: '#F472B6',
    bgTint: 'rgba(244, 114, 182, 0.12)',
    subSkills: [
      'UI Design',
      'UX Design',
      'Visual Quality',
      'Interaction Design',
    ],
    gameplayImpact:
      'Drives Visual Design & User Experience scores and unlocks stronger UI/UX polish passes.',
  },
  technical: {
    id: 'technical',
    name: 'Technical Skills',
    shortName: 'Technical',
    color: '#38BDF8',
    bgTint: 'rgba(56, 189, 248, 0.12)',
    subSkills: [
      'Programming Fundamentals',
      'Software Architecture',
      'Debugging',
      'Testing & QA',
    ],
    gameplayImpact:
      'Elevates Functionality, Stability, and Performance; cuts post-launch bugs and maintenance decay.',
  },
  product: {
    id: 'product',
    name: 'Product Skills',
    shortName: 'Product',
    color: '#34D399',
    bgTint: 'rgba(52, 211, 153, 0.12)',
    subSkills: [
      'Product Research',
      'Requirement Analysis',
      'Prototyping',
      'Product Management',
    ],
    gameplayImpact:
      'Sharpens Requirements Clarity, User Experience, and Market Fit across complex builds.',
  },
  business: {
    id: 'business',
    name: 'Business Skills',
    shortName: 'Business',
    color: '#FBBF24',
    bgTint: 'rgba(251, 191, 36, 0.12)',
    subSkills: [
      'Marketing',
      'Market Analysis',
      'Pricing',
      'Customer Management',
    ],
    gameplayImpact:
      'Boosts Market Fit, contract payouts, and recurring revenue from your published portfolio.',
  },
  ai: {
    id: 'ai',
    name: 'AI Skills',
    shortName: 'AI Craft',
    color: '#A78BFA',
    bgTint: 'rgba(167, 139, 250, 0.13)',
    subSkills: [
      'Prompt Engineering',
      'AI Agent Management',
      'Workflow Automation',
      'AI Model Selection',
    ],
    gameplayImpact:
      'Increases how reliably you steer AI Agents, trimming rework, errors, and build duration.',
  },
};

export const QUALITY_METRIC_LABELS: Record<QualityMetricId, string> = {
  visualDesign: 'Visual Design',
  userExperience: 'User Experience',
  functionality: 'Functionality',
  stability: 'Stability',
  performance: 'Performance',
  marketFit: 'Market Fit',
};

export const QUALITY_METRIC_ORDER: QualityMetricId[] = [
  'visualDesign',
  'userExperience',
  'functionality',
  'stability',
  'performance',
  'marketFit',
];

export function getSkillRankLabel(level: number): string {
  if (level >= 80) return 'Studio Lead';
  if (level >= 60) return 'Specialist';
  if (level >= 40) return 'Practitioner';
  if (level >= 20) return 'Apprentice';
  return 'Novice';
}
