import { ApproachId, DevApproachDef } from '../types/game';

export const DEV_APPROACHES: Record<ApproachId, DevApproachDef> = {
  quick_vibe: {
    id: 'quick_vibe',
    name: 'Quick Vibe',
    subtitle: 'Fast & Scrappy',
    description:
      'Prompt rapidly and move fast. Cuts active hours and cost, but leaves brittle edges and triggers more bugs.',
    timeMult: 0.72,
    costMult: 0.8,
    clarityBonus: -10,
    skillLeverage: 0.85,
    defectRiskMult: 1.35,
    metricMods: {
      visualDesign: -6,
      userExperience: -6,
      functionality: 0,
      stability: -12,
      performance: -6,
      marketFit: -4,
    },
    tradeoffNote: '-28% dev hours, -12 Stability & 1.35x incident risk',
  },
  structured: {
    id: 'structured',
    name: 'Structured Dev',
    subtitle: 'Balanced Process',
    description:
      'Clear specs, step-by-step integration, and intentional QA checks. Rewards Product and Technical skills.',
    timeMult: 1.0,
    costMult: 1.0,
    clarityBonus: 8,
    skillLeverage: 1.0,
    defectRiskMult: 1.0,
    metricMods: {
      visualDesign: 4,
      userExperience: 5,
      functionality: 5,
      stability: 5,
      performance: 4,
      marketFit: 4,
    },
    tradeoffNote: 'Balanced hours & quota, +4 to +5 across all metrics',
  },
  quality_focused: {
    id: 'quality_focused',
    name: 'Quality Focused',
    subtitle: 'Craft & Verification',
    description:
      'Thorough design critique, defensive architecture, and deep QA passes. Takes longer, maximizes quality & retention.',
    timeMult: 1.35,
    costMult: 1.25,
    clarityBonus: 18,
    skillLeverage: 1.12,
    defectRiskMult: 0.68,
    metricMods: {
      visualDesign: 10,
      userExperience: 10,
      functionality: 9,
      stability: 13,
      performance: 9,
      marketFit: 8,
    },
    tradeoffNote: '+35% hours, lower defect rate & peak Skill Leverage',
  },
};

export const DEV_APPROACH_LIST: DevApproachDef[] = [
  DEV_APPROACHES.quick_vibe,
  DEV_APPROACHES.structured,
  DEV_APPROACHES.quality_focused,
];
