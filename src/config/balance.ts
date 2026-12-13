/**
 * Centralized tunable game balance configuration for AI Factory Simulator.
 * Covers clock speeds, daily 08:00 recovery, project complexity durations,
 * multi-stage AI token calibration, operating expenses, and business revenue funnels.
 */
export const BALANCE = {
  // Starting state (limited resources, no customers, no AI plan)
  startingMoney: 120,
  startingReputation: 2,
  startingSkillLevel: 10,

  // Calendar, Daily 08:00 Reset & Energy
  hoursPerDay: 16,
  daysPerWeek: 7,
  dailyResetHour: 8, // 08:00 game time daily recovery
  maxEnergy: 100,
  restHours: 2,
  restEnergyGain: 32,

  // Authoritative GameClock Speeds (sim-minutes advanced per 1 real-time second)
  // Canonical 1x base rule: 1 real-world second = 1 in-game minute (1 sim hour = 60 real sec)
  clockSpeeds: {
    0: 0,
    0.25: 0.25, // Very Slow+: 1 sim hour = 240 real sec
    0.5: 0.5, // Very Slow:  1 sim hour = 120 real sec
    1: 1.0, // Standard:   1 real sec = 1 sim min (1 sim hour = 60 real sec)
    2: 2.0, // Fast:       1 real sec = 2 sim min
    4: 4.0, // Ultra:      1 real sec = 4 sim min
  } as const,

  // Weekly recurring personal living expenses
  weeklyExpenses: {
    rent: 140,
    food: 55,
    internet: 25,
    equipment: 15,
  },

  // Weekly AI Quota top-ups (legacy compat)
  quotaTopUpHours: 2,
  quotaTopUpCost: 30,

  // Research & Marketing Time/Cost
  researchHours: 2,
  researchEnergyCost: 12,
  researchDeskCost: 15,
  researchAiQuotaCost: 0.5,
  marketingEnergyCost: 10,
  marketingDurationSimMinutes: 90,

  // Legacy Development Sprints (kept balanced for save/unit compatibility)
  sprintHours: 2,
  sprintEnergyCost: 18,
  manualSprintSpeedFactor: 0.55,
  specHours: 1,
  specEnergyCost: 6,

  // Defect / Incident probability tuning
  defectBaseRate: 0.62,
  skillDefectReduction: 0.0055,
  clarityDefectReduction: 0.0035,

  // Skill XP balance target: ~75-85% from practical work, ~15-25% from courses
  practicalXpMultiplier: 1.0,
  courseXpMultiplier: 1.0,

  // Project Complexity Calibration & Durations (target realistic token bands & multi-minute pacing)
  // At Very Slow+ (0.75 sim-min/s):
  //   - A 120–180 sim-min feature wave takes ~2.7–4.0 real minutes
  //   - A small polished website (~750–1,000 sim-min total) takes ~17–22 real minutes
  projectComplexity: {
    prototype: {
      targetTokensMin: 1_000_000,
      targetTokensMax: 3_000_000,
      contextScale: 1.0,
      subAgentWaves: 2,
      subAgentsPerWave: 3,
      turnsPerStep: 5,
      stageDurationScale: 0.75,
      baseHandoverFee: 180,
    },
    website: {
      targetTokensMin: 5_000_000,
      targetTokensMax: 15_000_000,
      contextScale: 2.35,
      subAgentWaves: 3,
      subAgentsPerWave: 5,
      turnsPerStep: 6,
      stageDurationScale: 1.25,
      baseHandoverFee: 320,
    },
    web_app: {
      targetTokensMin: 15_000_000,
      targetTokensMax: 50_000_000,
      contextScale: 4.5,
      subAgentWaves: 4,
      subAgentsPerWave: 6,
      turnsPerStep: 8,
      stageDurationScale: 1.8,
      baseHandoverFee: 480,
    },
    medium_fullstack: {
      targetTokensMin: 30_000_000,
      targetTokensMax: 80_000_000,
      contextScale: 6.4,
      subAgentWaves: 5,
      subAgentsPerWave: 7,
      turnsPerStep: 11,
      stageDurationScale: 2.35,
      baseHandoverFee: 680,
    },
    complex_fullstack: {
      targetTokensMin: 120_000_000,
      targetTokensMax: 450_000_000, // Unbounded in dynamic feature calculator; reference band only
      contextScale: 9.2,
      subAgentWaves: 6,
      subAgentsPerWave: 8,
      turnsPerStep: 13,
      stageDurationScale: 3.1,
      baseHandoverFee: 920,
    },
  },

  // Dynamic Feature-Driven Token Economy & Technical Debt Multipliers (No 150M hard cap)
  featureTokenModel: {
    coreFeatureMinTokens: 50_000_000,
    coreFeatureMaxTokens: 150_000_000,
    standardFeatureMinTokens: 25_000_000,
    standardFeatureMaxTokens: 50_000_000,
    architectureOverheadRate: 0.14,
    databaseOverheadRate: 0.08,
    securityTestingOverheadRate: 0.12,
    healthyUpdateMultiplier: 0.1,
    breakingRewriteMultiplier: 1.5,
  },

  // Base stage durations in simulation minutes (multiplied by stageDurationScale)
  stageDurationsSimMinutes: {
    planning: 45,
    research: 50,
    design: 65,
    architecture: 55,
    implementationTask: 75,
    codeReview: 40,
    qa: 60,
    revising: 55,
    packaging: 35,
  },

  // Customer Acquisition & Business Funnel Economics
  businessEconomy: {
    awarenessDailyDecay: 0.91,
    organicDiscoveryRate: 0.045,
    adEcpmUsd: 3.2,
    adPagesPerUser: 4.2,
    adFillRate: 0.72,
    defaultSubPriceMonthlyUsd: 12,
    defaultOneTimePriceUsd: 24,
    defaultSaasArpuMonthlyUsd: 29,
    defaultB2bContractUsd: 320,
    baseHostingDailyUsd: 0.65,
    baseDbDailyUsd: 0.45,
    domainAmortizedDailyUsd: 0.08,
    supportDailyPer100UsersUsd: 0.9,
  },

  // Legacy Live Product Daily Economics (toned cleanly so products start slow)
  marketingEfficiency: 1.0,
  revenuePerActiveUserPerDay: 0.14,
  serverCostPer100UsersPerDay: 1.6,
  baseMaintenancePerDay: 2.2,

  // Progressive AI token stream UI refresh interval (ms, strictly presentation / GameClock driven)
  tokenStreamUiIntervalMs: 1000,

  // Offline simulation cap (in days)
  offlineMaxDaysBase: 3,
  offlineMaxDaysAutoscaler: 7,
} as const;

export type ProjectComplexityTier = keyof typeof BALANCE.projectComplexity;
