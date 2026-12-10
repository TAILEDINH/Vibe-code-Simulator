import { ProjectStage, QualityMetricId, SkillId } from '../types/game';

export interface IncidentTemplate {
  type: string;
  title: string;
  description: string;
  stageFound: Extract<ProjectStage, 'ui_ux' | 'development' | 'testing_debug'>;
  severity: 'minor' | 'major' | 'critical';
  affectedMetric: QualityMetricId;
  penalty: number;
  recommendedSkill: SkillId;
  manualFixHours: number;
  manualFixEnergy: number;
  aiFixHours: number;
  aiFixQuota: number;
  hireCost: number;
}

export const INCIDENT_TEMPLATES: IncidentTemplate[] = [
  {
    type: 'ui_inconsistency',
    title: 'UI Spacing & Hierarchy Drift',
    description:
      'AI-generated sections use mismatched padding, unreadable button contrast, and crowded mobile cards.',
    stageFound: 'ui_ux',
    severity: 'minor',
    affectedMetric: 'visualDesign',
    penalty: 10,
    recommendedSkill: 'design',
    manualFixHours: 2,
    manualFixEnergy: 14,
    aiFixHours: 1,
    aiFixQuota: 0.5,
    hireCost: 45,
  },
  {
    type: 'broken_nav',
    title: 'Broken Primary Navigation Flow',
    description:
      'Users get stuck on a secondary screen with no obvious path back to the core action.',
    stageFound: 'ui_ux',
    severity: 'major',
    affectedMetric: 'userExperience',
    penalty: 14,
    recommendedSkill: 'design',
    manualFixHours: 2,
    manualFixEnergy: 16,
    aiFixHours: 1,
    aiFixQuota: 0.75,
    hireCost: 55,
  },
  {
    type: 'missing_feature',
    title: 'Half-Wired Core Requirement',
    description:
      'The AI scaffolded a convincing button, but clicking Save only logs to memory instead of updating state.',
    stageFound: 'development',
    severity: 'major',
    affectedMetric: 'functionality',
    penalty: 15,
    recommendedSkill: 'product',
    manualFixHours: 3,
    manualFixEnergy: 18,
    aiFixHours: 1,
    aiFixQuota: 1.0,
    hireCost: 65,
  },
  {
    type: 'integration_failure',
    title: 'Module State Integration Mismatch',
    description:
      'Two generated components expect incompatible data shapes, causing blank renders on refresh.',
    stageFound: 'development',
    severity: 'major',
    affectedMetric: 'functionality',
    penalty: 16,
    recommendedSkill: 'technical',
    manualFixHours: 3,
    manualFixEnergy: 20,
    aiFixHours: 1,
    aiFixQuota: 1.0,
    hireCost: 70,
  },
  {
    type: 'data_loss_bug',
    title: 'Local Persistence Overwrite Bug',
    description:
      'Switching tabs resets unsaved user entries unless storage serialization is properly guarded.',
    stageFound: 'development',
    severity: 'critical',
    affectedMetric: 'stability',
    penalty: 18,
    recommendedSkill: 'technical',
    manualFixHours: 3,
    manualFixEnergy: 22,
    aiFixHours: 1,
    aiFixQuota: 1.0,
    hireCost: 80,
  },
  {
    type: 'unexpected_bug',
    title: 'Edge-Case Input Crash',
    description:
      'Empty inputs or rapid double-clicks throw an unhandled runtime exception during testing.',
    stageFound: 'testing_debug',
    severity: 'major',
    affectedMetric: 'stability',
    penalty: 15,
    recommendedSkill: 'technical',
    manualFixHours: 2,
    manualFixEnergy: 16,
    aiFixHours: 1,
    aiFixQuota: 0.75,
    hireCost: 60,
  },
  {
    type: 'perf_bottleneck',
    title: 'Render Loop Performance Lag',
    description:
      'Unmemoized list re-renders cause noticeable input lag as records grow past 50 items.',
    stageFound: 'testing_debug',
    severity: 'minor',
    affectedMetric: 'performance',
    penalty: 12,
    recommendedSkill: 'technical',
    manualFixHours: 2,
    manualFixEnergy: 16,
    aiFixHours: 1,
    aiFixQuota: 0.75,
    hireCost: 60,
  },
  {
    type: 'browser_compat',
    title: 'Narrow Viewport Layout Overflow',
    description:
      'Everything looked fine on desktop, but tablet & mobile viewports clip the action bar.',
    stageFound: 'testing_debug',
    severity: 'minor',
    affectedMetric: 'userExperience',
    penalty: 11,
    recommendedSkill: 'design',
    manualFixHours: 2,
    manualFixEnergy: 14,
    aiFixHours: 1,
    aiFixQuota: 0.5,
    hireCost: 50,
  },
  {
    type: 'security_hole',
    title: 'Unsafe Public Input Sanitization',
    description:
      'User-submitted titles and webhooks lack validation, exposing the build to malformed payloads.',
    stageFound: 'testing_debug',
    severity: 'critical',
    affectedMetric: 'stability',
    penalty: 17,
    recommendedSkill: 'technical',
    manualFixHours: 3,
    manualFixEnergy: 20,
    aiFixHours: 1,
    aiFixQuota: 1.0,
    hireCost: 85,
  },
  {
    type: 'failed_build',
    title: 'Deployment Bundle & Asset Path Failure',
    description:
      'Strict TypeScript/build checks fail on broken asset imports right before deployment.',
    stageFound: 'testing_debug',
    severity: 'major',
    affectedMetric: 'performance',
    penalty: 13,
    recommendedSkill: 'ai',
    manualFixHours: 2,
    manualFixEnergy: 16,
    aiFixHours: 1,
    aiFixQuota: 0.75,
    hireCost: 60,
  },
];
