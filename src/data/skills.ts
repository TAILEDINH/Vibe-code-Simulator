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
    color: '#D97B54',
    bgTint: '#F8E7DF',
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
    color: '#758A85',
    bgTint: '#E4EBE9',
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
    color: '#55AEB5',
    bgTint: '#E2F2F4',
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
    color: '#E7A45B',
    bgTint: '#FBF0E1',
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
    color: '#333D4B',
    bgTint: '#E7EAEE',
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
