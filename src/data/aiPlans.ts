import { AIPlanDef, AIPlanId } from '../types/game';

export const AI_PLANS: Record<AIPlanId, AIPlanDef> = {
  none: {
    id: 'none',
    name: 'No AI Plan',
    weeklyCost: 0,
    weeklyQuotaHours: 0,
    quotaEfficiency: 1.0,
    unlockedModels: [],
    tagline: 'Pure manual survival. Earn money from shifts before subscribing to AI.',
  },
  starter: {
    id: 'starter',
    name: 'Starter Indie Plan',
    weeklyCost: 40,
    weeklyQuotaHours: 5,
    quotaEfficiency: 1.0,
    unlockedModels: ['sparky_basic'],
    tagline: '5 hours/week AI quota + Sparky v1 Basic Builder. Essential first milestone.',
  },
  pro: {
    id: 'pro',
    name: 'Builder Pro Plan',
    weeklyCost: 110,
    weeklyQuotaHours: 12,
    quotaEfficiency: 1.0,
    unlockedModels: ['sparky_basic', 'muse_design', 'sentinel_qa', 'nova_advanced'],
    tagline: '12 hours/week quota & unlocks Designer, QA, and Advanced Builder models.',
  },
  studio: {
    id: 'studio',
    name: 'Studio Scale Plan',
    weeklyCost: 240,
    weeklyQuotaHours: 25,
    quotaEfficiency: 0.85, // 15% lower quota burn
    unlockedModels: ['sparky_basic', 'muse_design', 'sentinel_qa', 'nova_advanced'],
    tagline: '25 hours/week quota, all models unlocked, and 15% lower quota burn.',
  },
};

export const AI_PLAN_LIST: AIPlanDef[] = [
  AI_PLANS.none,
  AI_PLANS.starter,
  AI_PLANS.pro,
  AI_PLANS.studio,
];
