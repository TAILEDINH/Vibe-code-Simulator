import { BALANCE, ProjectComplexityTier } from '../../config/balance';
import type { SubscriptionPlanDefinition } from '../ai/providers';
import { isDemoEdition } from './demoConfig';

export interface DemoComplexityOverride {
  targetTokensMin: number;
  targetTokensMax: number;
  contextScale: number;
  subAgentWaves: number;
  subAgentsPerWave: number;
  turnsPerStep: number;
  stageDurationScale: number;
  baseHandoverFee: number;
}

export interface DemoPlanOverride {
  purchaseCost: number;
  fiveHourTokenAllowance: number;
  weeklyTokenAllowance: number;
  initialPrepaidCreditUsd?: number;
  description: string;
}

export const DEMO_BALANCE = {
  startingMoney: 55,
  weeklyExpenses: {
    rent: 95,
    food: 35,
    internet: 20,
    equipment: 10,
  },
  jobPayMultiplier: 1.0,
  marketingReachMultiplier: 1.45,
  earlyConversionMultiplier: 1.35,
  projectComplexity: {
    prototype: {
      targetTokensMin: 900_000,
      targetTokensMax: 2_000_000,
      contextScale: 0.9,
      subAgentWaves: 2,
      subAgentsPerWave: 3,
      turnsPerStep: 4,
      stageDurationScale: 1.55,
      baseHandoverFee: 180,
    },
    website: {
      targetTokensMin: 2_200_000,
      targetTokensMax: 4_500_000,
      contextScale: 1.25,
      subAgentWaves: 3,
      subAgentsPerWave: 4,
      turnsPerStep: 4,
      stageDurationScale: 1.45,
      baseHandoverFee: 320,
    },
    web_app: {
      targetTokensMin: 3_000_000,
      targetTokensMax: 6_000_000,
      contextScale: 1.55,
      subAgentWaves: 3,
      subAgentsPerWave: 5,
      turnsPerStep: 4,
      stageDurationScale: 1.65,
      baseHandoverFee: 480,
    },
  } as Partial<Record<ProjectComplexityTier, DemoComplexityOverride>>,
  planOverrides: {
    openai_starter: {
      purchaseCost: 45,
      fiveHourTokenAllowance: 750_000,
      weeklyTokenAllowance: 7_500_000,
      description:
        'Helix 4 Compact, Helix 4.1 Lite/Micro & Helix 5 Lite • 750k/5h • 7.5M/wk • Concurrency 2',
    },
    openai_pro: {
      purchaseCost: 95,
      fiveHourTokenAllowance: 2_200_000,
      weeklyTokenAllowance: 20_000_000,
      description:
        'All Helix 4/4.1/5, Cortex R3 & Forge Code models • 2.2M/5h • 20M/wk • Concurrency 4',
    },
    anthropic_starter: {
      purchaseCost: 48,
      fiveHourTokenAllowance: 750_000,
      weeklyTokenAllowance: 7_500_000,
      description:
        'Quill 3.5 & 4.5 Swift fast models • 750k/5h • 7.5M/wk • Concurrency 2',
    },
    anthropic_pro: {
      purchaseCost: 105,
      fiveHourTokenAllowance: 2_400_000,
      weeklyTokenAllowance: 22_000_000,
      description:
        'All active Quill Swift, Verse & Crown models • 2.4M/5h • 22M/wk • Concurrency 4',
    },
    google_starter: {
      purchaseCost: 38,
      fiveHourTokenAllowance: 700_000,
      weeklyTokenAllowance: 7_500_000,
      description:
        'Prism 2.5/3 Pulse & Breeze • 700k/5h • 7.5M/wk • Concurrency 2',
    },
    google_pro: {
      purchaseCost: 85,
      fiveHourTokenAllowance: 2_000_000,
      weeklyTokenAllowance: 20_000_000,
      description:
        'All active Prism 2.5/3 Pro, Pulse & Pebble models • 2.0M/5h • 20M/wk • Concurrency 5',
    },
    openai_api_payg: {
      purchaseCost: 120,
      initialPrepaidCreditUsd: 120,
      fiveHourTokenAllowance: 4_000_000,
      weeklyTokenAllowance: 60_000_000,
      description:
        '$120 Prepaid API Credits • Pay real per-model $/1M token usage ($350 monthly cap)',
    },
    google_api_payg: {
      purchaseCost: 110,
      initialPrepaidCreditUsd: 110,
      fiveHourTokenAllowance: 5_000_000,
      weeklyTokenAllowance: 70_000_000,
      description:
        '$110 Prepaid API Credits • Usage-based Solstice $/1M token billing ($350 monthly cap)',
    },
    anthropic_api_payg: {
      purchaseCost: 130,
      initialPrepaidCreditUsd: 130,
      fiveHourTokenAllowance: 4_000_000,
      weeklyTokenAllowance: 60_000_000,
      description:
        '$130 Prepaid API Credits • Usage-based Quill $/1M token billing ($400 monthly cap)',
    },
  } as Record<string, DemoPlanOverride>,
} as const;

export function getEffectiveStartingMoney(): number {
  return isDemoEdition() ? DEMO_BALANCE.startingMoney : BALANCE.startingMoney;
}

export function getEffectiveWeeklyExpenses(): {
  rent: number;
  food: number;
  internet: number;
  equipment: number;
} {
  return isDemoEdition()
    ? DEMO_BALANCE.weeklyExpenses
    : BALANCE.weeklyExpenses;
}

export function getEffectiveJobBasePay(basePay: number): number {
  if (!isDemoEdition()) return basePay;
  return Math.round(basePay * DEMO_BALANCE.jobPayMultiplier);
}

export function getEffectiveMarketingReachMultiplier(): number {
  return isDemoEdition() ? DEMO_BALANCE.marketingReachMultiplier : 1.0;
}

export function getEffectiveEarlyConversionMultiplier(): number {
  return isDemoEdition() ? DEMO_BALANCE.earlyConversionMultiplier : 1.0;
}

export function getEffectiveProjectComplexity(
  tier: ProjectComplexityTier
): DemoComplexityOverride {
  if (isDemoEdition()) {
    const override = DEMO_BALANCE.projectComplexity[tier];
    if (override) return override;
  }
  return BALANCE.projectComplexity[tier];
}

export function applyDemoPlanOverride(
  plan: SubscriptionPlanDefinition
): SubscriptionPlanDefinition {
  if (!isDemoEdition()) return plan;
  const ov = DEMO_BALANCE.planOverrides[plan.id];
  if (!ov) return plan;
  const isPayg = plan.billingModel === 'pay_as_you_go_api';
  return {
    ...plan,
    purchaseCost: ov.purchaseCost,
    recurringCost: isPayg ? 0 : ov.purchaseCost,
    monthlyPrice: isPayg ? 0 : ov.purchaseCost,
    initialPrepaidCreditUsd:
      ov.initialPrepaidCreditUsd ?? plan.initialPrepaidCreditUsd,
    fiveHourTokenAllowance: ov.fiveHourTokenAllowance,
    weeklyTokenAllowance: ov.weeklyTokenAllowance,
    spendingAllowanceUsd: isPayg
      ? plan.spendingAllowanceUsd
      : ov.purchaseCost,
    description: ov.description,
  };
}
